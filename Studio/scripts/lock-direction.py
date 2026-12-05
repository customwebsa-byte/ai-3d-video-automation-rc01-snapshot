"""Resolve an episode's picture, action and audio plan against its actual narration."""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import sys
import wave
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from voice_transcript import check_current_request, tokens
from episode_scope import managed_episode, output_in


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def validate_shadow(value, label, projection):
    fields = {"mapSize", "filterRadius", projection}
    if not isinstance(value, dict) or not value.keys() <= fields:
        raise ValueError(f"{label} accepts {projection}, mapSize and filterRadius")
    if "mapSize" in value and (type(value["mapSize"]) is not int or value["mapSize"] < 1):
        raise ValueError(f"{label}.mapSize must be a positive integer")
    for key in (projection, "filterRadius"):
        if key in value and (type(value[key]) not in (int, float) or not math.isfinite(value[key]) or value[key] <= 0):
            raise ValueError(f"{label}.{key} must be positive and finite")
    if projection == "focus" and value.get("focus", 1) > 1:
        raise ValueError(f"{label}.focus cannot exceed the beam's full coverage")


def resolve_score_section(section, events, total):
    resolved = dict(section)
    event_bounds = False
    for field, frame_field in (("startAt", "startFrame"), ("endAt", "endFrame")):
        if field not in resolved:
            continue
        at = resolved.pop(field)
        if frame_field in resolved:
            raise ValueError(f"Use {field} or {frame_field} for a score boundary")
        if not isinstance(at, dict) or not at.keys() <= {"event", "offsetFrames"}:
            raise ValueError(f"Score {field} needs a named event and optional offsetFrames")
        event = at.get("event")
        offset = at.get("offsetFrames", 0)
        if not isinstance(event, str) or event not in events or type(offset) is not int:
            raise ValueError(f"Score {field} needs a known event and integer offsetFrames")
        resolved[frame_field] = events[event] + offset
        event_bounds = True
    if resolved.get("endFrame") is None:
        resolved["endFrame"] = total
    if event_bounds:
        start = resolved.get("startFrame")
        end = resolved["endFrame"]
        if type(start) is not int or type(end) is not int or not 0 <= start < end <= total:
            raise ValueError("Score event window must be a nonempty frame range inside the locked episode")
    return resolved


def validate_fog_range(value):
    if (not isinstance(value, list) or len(value) != 2 or
        any(type(distance) not in (int, float) or not math.isfinite(distance) for distance in value) or
        not 0 <= value[0] < value[1]):
        raise ValueError("fogRange needs [near, far] distances in metres with 0 <= near < far")


def validate_focus_target(target, poses, moving_actors, follows_actor):
    if not isinstance(target, dict):
        raise ValueError("A focal target needs a world point or an actor")
    if target.keys() == {"world"}:
        point = target["world"]
    elif target.keys() in ({"actor"}, {"actor", "offset"}):
        actor = target["actor"]
        if not isinstance(actor, str) or actor not in moving_actors:
            raise ValueError("A focal actor needs an authored motion track")
        point = target.get("offset", [0, 0, 0])
    else:
        raise ValueError("A focal target needs world coordinates or an actor with an optional offset")
    if (not isinstance(point, list) or len(point) != 3
            or any(type(v) not in (int, float) or not math.isfinite(v) for v in point)):
        raise ValueError("Focal coordinates must be three finite numbers")
    if "world" in target and not follows_actor:
        for pose in poses:
            forward_depth = sum((value - eye) * (look - eye)
                                for value, eye, look in zip(point, pose["pos"], pose["look"]))
            if forward_depth <= 0:
                raise ValueError("The focal point must be in front of the camera")


def validate_staging(source, beats, events):
    if source.get("cameraMode") not in ("inspection-v1", "inspection-v2"):
        raise ValueError("Use an authored inspection camera for production")
    for index, beat in enumerate(beats, 1):
        stage = beat.get("stage", {})
        if not isinstance(stage, dict):
            raise ValueError(f"Beat {index}: stage must describe a playing area and visible action")
        for field in ("zone", "move", "change", "handoff"):
            if not isinstance(stage.get(field), str) or not stage[field].strip():
                raise ValueError(f"Beat {index}: describe stage.{field} (see the episode plan in SCRIPT.md)")
        frames = [beat["start"]]
        for cue in stage.get("changes", []):
            event = events.get(cue["event"])
            if event is None or not frames[-1] < event < beat["end"] or not isinstance(cue.get("visible"), str) or not cue["visible"].strip():
                raise ValueError(f"Beat {index}: name an ordered in-shot event and its visible result")
            frames.append(event)

def lock(episode, preview=False):
    episode = Path(os.path.abspath(episode))
    name = "direction-preview.json" if preview else "direction.json"
    output = output_in(episode, episode / "src" / name)
    source = read(episode / "direction.json")
    words_path = episode / ("voice/speech-audit.json" if preview else "voice/words.json")
    word_source = read(words_path)
    words = word_source["words"] if preview else word_source
    voice_path = episode / "voice/voice.wav"
    audio_hash = hashlib.sha256(voice_path.read_bytes()).hexdigest()
    audit_path = episode / "voice/speech-audit.json"
    if audit_path.exists() or (episode / "src/episode.json").exists():
        audit = word_source if preview else read(audit_path)
        if audit.get("sourceSha256") != audio_hash or (preview and not audit.get("validTimes")):
            raise ValueError("Align the current recording before locking its word times")
        check_current_request(episode, audit)
        if not preview and tokens(" ".join(w["w"] for w in words)) != tokens(audit["expected"]):
            raise ValueError("Checked transcript differs from the current narration request")
    with wave.open(str(voice_path)) as stream:
        if (stream.getframerate(), stream.getnchannels(), stream.getsampwidth()) != (48000, 1, 2):
            raise ValueError("Use the approved 48 kHz mono PCM16 narration")
        duration = stream.getnframes() / 48000
    fps = source.get("fps", 30)
    if type(fps) is not int or fps <= 0 or duration <= 0:
        raise ValueError("Narration and frame rate must be positive")
    total = math.ceil(duration * fps)
    observed, starts = [], []
    previous = -1
    for word in words:
        if not 0 <= word["s"] <= word["e"] <= duration + .05 or word["s"] < previous:
            raise ValueError("Word timings must be ordered and fit the narration")
        previous = word["s"]
        for token in tokens(word["w"]):
            observed.append(token); starts.append(word["s"])

    def anchor(item, *, resolve_ending=False):
        if ("frame" in item) == ("phrase" in item):
            raise ValueError("Use exactly one frame or phrase anchor")
        if "frame" in item:
            frame = item["frame"]
        else:
            phrase = tokens(item["phrase"])
            hits = [i for i in range(len(observed)) if phrase and observed[i:i + len(phrase)] == phrase]
            occurrence = item.get("occurrence")
            if occurrence is None and len(hits) != 1:
                raise ValueError(f"Missing or ambiguous anchor {item['phrase']}")
            occurrence = 1 if occurrence is None else occurrence
            if type(occurrence) is not int or not 1 <= occurrence <= len(hits):
                raise ValueError("Invalid phrase occurrence")
            frame = math.floor(starts[hits[occurrence - 1]] * fps)
        offset = item.get("offsetFrames", 0)
        if type(frame) is not int or type(offset) is not int or frame + offset < 0:
            raise ValueError("Frame anchor must resolve to a nonnegative integer")
        if not resolve_ending and frame + offset >= total:
            raise ValueError("Frame anchor outside the locked episode")
        return frame + offset

    if "endEvent" in source:
        final_event = source["endEvent"]
        if not isinstance(final_event, str) or final_event not in source["events"]:
            raise ValueError("endEvent must name an authored event")
        last_required_frame = anchor(source["events"][final_event], resolve_ending=True)
        total = max(total, last_required_frame + 1)

    events = {name: anchor(item) for name, item in source["events"].items()}
    beats = []
    for beat_number, item in enumerate(source["beats"], 1):
        if not item.get("purpose") or not item.get("narration"):
            raise ValueError("Every beat needs a purpose and the actual spoken thought")
        camera = item.get("camera", {})
        poses = [camera[name] for name in ("world", "worldStart") if name in camera]
        if "departure" in camera:
            poses.append(camera["departure"].get("pose", {}))
        for pose in poses:
            if any(not isinstance(pose.get(key), list) or len(pose[key]) != 3 for key in ("pos", "look")):
                raise ValueError(f"Camera beat {beat_number}: positions and look targets need three coordinates")
            values = pose["pos"] + pose["look"] + [pose.get("fov"), pose.get("roll")]
            if any(type(value) not in (int, float) or not math.isfinite(value) for value in values) or not 0 < pose["fov"] < 180:
                raise ValueError(f"Camera beat {beat_number}: invalid coordinates or lens values")
            if pose["pos"] == pose["look"]:
                raise ValueError("World camera cannot occupy its look target")
        for name in ("travelFrames", "openingArrivalFrames", "delayFrames"):
            if name in camera and (type(camera[name]) is not int or camera[name] < (0 if name == "delayFrames" else 1)):
                raise ValueError("World camera durations must be valid frame counts")
        if "farBlurPx" in camera and (type(camera["farBlurPx"]) not in (int, float) or not 0 <= camera["farBlurPx"] <= 24):
            raise ValueError("Use a finite farBlurPx from 0 to the 24-pixel lens cap")
        if "inspectionPath" in camera and (source.get("cameraMode") not in ("inspection-v1", "inspection-v2") or camera["inspectionPath"] != "orbit"):
            raise ValueError("Use inspectionPath orbit with an inspection plan")
        for box in item.get("worldBoxes", []):
            if not box.get("label") or any(not isinstance(box.get(key), list) or len(box[key]) != 3 for key in ("center", "size")):
                raise ValueError("World staging boxes need a label, center and size")
            if any(type(v) not in (int, float) or not math.isfinite(v) for v in box["center"] + box["size"]) or any(v <= 0 for v in box["size"]):
                raise ValueError("World staging box has invalid coordinates or dimensions")
        beats.append({**item, "start": anchor(item)})
    boundaries = [item["start"] for item in beats]
    if not boundaries or boundaries[0] != 0 or boundaries != sorted(set(boundaries)):
        raise ValueError("Beats must begin at zero and increase strictly")
    if any("world" in beat.get("camera", {}) for beat in beats) and not all("world" in beat.get("camera", {}) for beat in beats):
        raise ValueError("Every beat in a world camera plan needs its authored pose")
    if beats[0].get("camera", {}).get("worldStart"):
        arrival = beats[0]["camera"].get("openingArrivalFrames", 27)
        if arrival >= (boundaries[1] if len(boundaries) > 1 else total):
            raise ValueError("Opening world-camera arrival must precede the next beat")
    for index, beat in enumerate(beats):
        beat["end"] = boundaries[index + 1] if index + 1 < len(beats) else total
    registration = episode / "src/episode.json"
    if registration.exists() and read(registration).get("productionProfile") == "story-short-v1":
        if not preview and source["topic"] in ("Worked baggage example - replace the story and geometry", "Lever layout example - replace with sourced topic"):
            raise ValueError("Replace the example with the episode story, world and aligned beats before a production lock")
        validate_staging(source, beats, events)
    camera_mode = source.get("cameraMode")
    if camera_mode not in (None, "inspection-v1", "inspection-v2"):
        raise ValueError("Unsupported cameraMode")
    if camera_mode is None and any("departure" in b.get("camera", {}) for b in beats):
        raise ValueError("Departure fields require an inspection camera mode")
    if camera_mode is not None:
        for index, beat in enumerate(beats):
            camera = beat["camera"]
            try:
                if "world" not in camera or not isinstance(camera.get("inspectionTarget"), str) or not camera["inspectionTarget"].strip():
                    raise ValueError("Name a world pose and inspectionTarget")
                if index > 0 and "worldStart" in camera:
                    raise ValueError("worldStart belongs to the opening beat only")
                departure = camera["departure"]
                when = departure["at"]
                if "event" in when:
                    if "frame" in when or "phrase" in when:
                        raise ValueError("Departure uses one event or frame/phrase anchor")
                    offset = when.get("offsetFrames", 0)
                    if type(offset) is not int:
                        raise ValueError("Departure offsetFrames must be an integer")
                    departure_frame = events[when["event"]] + offset
                elif when.get("end") is True:
                    if set(when) != {"end"} or index != len(beats)-1:
                        raise ValueError("End anchor belongs to the final departure only")
                    departure_frame = total-1
                else:
                    departure_frame = anchor(when)
                arrival = camera.get("openingArrivalFrames", 27) if index == 0 and camera.get("worldStart") else beat["start"]
                if not arrival < departure_frame < beat["end"]:
                    raise ValueError("Require arrival < departure < next arrival")
                if index == len(beats)-1 and departure_frame != total-1:
                    raise ValueError("Final departure must reach total-1; use at: {end: true}")
                if camera["world"] == departure["pose"] and (not isinstance(camera.get("holdReason"), str) or not camera["holdReason"].strip()):
                    raise ValueError("Identical inspection poses need a holdReason")
                camera["departure"] = {"frame": departure_frame, "pose": departure["pose"]}
                if "focusTarget" in departure:
                    camera["departure"]["focusTarget"] = departure["focusTarget"]
                if "cut" in camera and type(camera["cut"]) is not bool:
                    raise ValueError("cut must be a boolean")
            except (KeyError, TypeError, ValueError) as exc:
                raise ValueError(f"Camera beat {index+1} ({beat['purpose']}): {exc}") from exc
    for action in source.get("actions", []):
        frames = [events[action[key]] for key in ("start", "contact", "effect", "end")]
        initially_held = action.get("initialState") == "holding" and frames[0] == frames[1] == 0 and frames[1] < frames[2] < frames[3]
        if not (initially_held or frames == sorted(set(frames))) or not all(action.get(key) for key in ("actor", "target", "purpose")):
            raise ValueError("Character action needs identity, purpose and ordered event landmarks")
        if "motion" in action:
            motion = action["motion"]
            if motion.get("kind") not in ("linear", "jump") or any(not isinstance(motion.get(key), list) or len(motion[key]) != 3 for key in ("from", "to")):
                raise ValueError("World motion needs a supported curve and two 3D endpoints")
            values = motion["from"] + motion["to"] + [motion.get(key, 0) for key in ("arcHeight", "fromYaw", "toYaw")]
            if any(type(v) not in (int, float) or not math.isfinite(v) for v in values) or motion.get("arcHeight", 0) < 0:
                raise ValueError("World motion contains invalid coordinates")
            if "turnFrames" in motion and (type(motion["turnFrames"]) is not int or motion["turnFrames"] < 1):
                raise ValueError("World motion turn duration must be a positive frame count")
    moving_actors = {a["actor"] for a in source.get("actions", []) if "motion" in a}
    for beat in beats:
        camera = beat.get("camera", {})
        departure = camera.get("departure", {})
        if "focusTarget" in camera or "focusTarget" in departure:
            if camera_mode is None:
                raise ValueError("Independent focus requires an inspection camera")
            if "focusTarget" in camera:
                poses = [camera[key] for key in ("world", "worldStart") if key in camera]
                if "focusTarget" not in departure:
                    poses.append(departure["pose"])
                validate_focus_target(camera["focusTarget"], poses, moving_actors, camera.get("followActor"))
            if "focusTarget" in departure:
                validate_focus_target(departure["focusTarget"], [departure["pose"]], moving_actors, camera.get("followActor"))
        if beat.get("camera", {}).get("followActor") and beat["camera"]["followActor"] not in moving_actors:
            raise ValueError("Camera follows an actor without authored world motion")
        if any(box.get("actor") and box["actor"] not in moving_actors for box in beat.get("worldBoxes", [])):
            raise ValueError("World staging box follows an actor without authored motion")
    audio = {**source.get("audio", {"cues": [], "music": []}), "fps": fps}
    audio["music"] = [resolve_score_section(section, events, total) for section in audio.get("music", [])]
    for cue in audio["cues"]:
        if cue["priority"] and cue.get("event") not in events:
            raise ValueError("Audio cue names an absent picture event")
    packet = {"preview": preview, "timingReview": "provisional ASR" if preview else "checked words file",
              "wordTimingsPath": words_path.relative_to(episode).as_posix(),
              "timing": {"total": total, "fps": fps, "events": events, "actions": source.get("actions", [])},
              "audio": audio, "plan": {"topic": source["topic"], "fps": fps, "total": total, "beats": beats},
              "shots": [{"id": i + 1, "a": b["start"], "b": b["end"]} for i, b in enumerate(beats)],
              "voiceSha256": audio_hash,
              "wordsSha256": hashlib.sha256(words_path.read_bytes()).hexdigest(),
              "directionSha256": hashlib.sha256((episode / "direction.json").read_bytes()).hexdigest()}
    if source.get("cast"):
        cast = source["cast"]
        if not isinstance(cast, dict) or not set(cast).issubset(moving_actors):
            raise ValueError("Each cast identity needs an authored motion track")
        for identity in cast.values():
            if not isinstance(identity, dict) or type(identity.get("castShadow", False)) is not bool:
                raise ValueError("Use a cast identity with an optional boolean castShadow")
            if type(identity.get("seed")) is not int or not all(
                isinstance(identity.get("outfit", {}).get(k), str) for k in ("jacket", "pants", "boots")
            ):
                raise ValueError("Cast identities need a stable integer seed and outfit colors")
            if "reaction" in identity:
                reaction = identity["reaction"]
                start, peak, end = (events[reaction[k]] for k in ("start", "peak", "end"))
                if not start < peak < end:
                    raise ValueError("Order the onset, peak and release of a facial reaction")
                if "kind" in reaction and (reaction["kind"] not in ("surprise", "relief") or
                                             identity.get("expression", "neutral") != "neutral"):
                    raise ValueError("A surprise or relief morph starts from a neutral expression")
            if "reach" in identity:
                authored = identity["reach"]
                reaches = authored if isinstance(authored, list) else [authored]
                if not reaches:
                    raise ValueError("A reach sequence needs at least one reach")
                previous_end = -1
                for reach in reaches:
                    if not isinstance(reach, dict):
                        raise ValueError("Each reach needs a world target, hand side and event names")
                    side, point = reach.get("side"), reach.get("target")
                    names = [reach.get(key) for key in ("start", "contact", "release", "end")]
                    if (type(side) is not int or side not in (-1, 1) or
                        not isinstance(point, list) or len(point) != 3 or
                        any(type(v) not in (int, float) or not math.isfinite(v) for v in point) or
                        any(not isinstance(name, str) or name not in events for name in names)):
                        raise ValueError("Reach needs a finite world target, hand side and known events")
                    start, contact, release, end = (events[name] for name in names)
                    if not previous_end <= start < contact <= release < end:
                        raise ValueError("Reach windows must be ordered and cannot overlap on one actor")
                    waypoints = reach.get("waypoints", [])
                    if not isinstance(waypoints, list):
                        raise ValueError("Reach waypoints must be a list")
                    previous_target = contact
                    previous_point = point
                    for waypoint in waypoints:
                        at = waypoint.get("at") if isinstance(waypoint, dict) else None
                        target = waypoint.get("target") if at is not None else None
                        if (not isinstance(at, str) or at not in events or
                            not previous_target < events[at] <= release or
                            not isinstance(target, list) or len(target) != 3 or
                            any(type(v) not in (int, float) or not math.isfinite(v) for v in target)):
                            raise ValueError("A reach waypoint needs a finite world target and a later event through release")
                        if "pivot" in waypoint:
                            pivot = waypoint["pivot"]
                            if (not isinstance(pivot, list) or len(pivot) != 3 or
                                any(type(v) not in (int, float) or not math.isfinite(v) for v in pivot)):
                                raise ValueError("A reach pivot needs a finite world center")
                            first_radius, radius = math.dist(previous_point, pivot), math.dist(target, pivot)
                            if (not math.isfinite(radius) or not math.isfinite(first_radius) or
                                min(first_radius, radius) <= 1e-6 or
                                not math.isclose(first_radius, radius, rel_tol=1e-6, abs_tol=1e-7)):
                                raise ValueError("A reach pivot needs two endpoints at the same nonzero radius")
                            ax, ay, az = ((value - center) / first_radius for value, center in zip(previous_point, pivot))
                            bx, by, bz = ((value - center) / radius for value, center in zip(target, pivot))
                            if math.hypot(ay*bz-az*by, az*bx-ax*bz, ax*by-ay*bx) <= 1e-6:
                                raise ValueError("A reach pivot needs endpoints defining an arc below 180 degrees")
                        previous_target = events[at]
                        previous_point = target
                    previous_end = end
        packet["cast"] = cast
    if "supportMotion" in source:
        support = source["supportMotion"]
        if (not isinstance(support, dict) or not support.keys() <= {"actor", "riders"} or
            not isinstance(support.get("actor"), str) or support["actor"] not in moving_actors):
            raise ValueError("supportMotion needs an actor with an authored motion track")
        if any(action["actor"] == support["actor"] and
               any(action["motion"].get(key, 0) != 0 for key in ("fromYaw", "toYaw"))
               for action in packet["timing"]["actions"] if "motion" in action):
            raise ValueError("supportMotion uses translation with a world-aligned deck")
        riders = support.get("riders", [])
        if (not isinstance(riders, list) or
            any(not isinstance(rider, str) or rider not in packet.get("cast", {}) or
                rider == support["actor"] for rider in riders) or len(set(riders)) != len(riders)):
            raise ValueError("supportMotion riders must be distinct cast members on the support")
        packet["supportMotion"] = support
    if source.get("lighting"):
        light = source["lighting"]
        if light.get("preset", "day") not in ("day", "golden"):
            raise ValueError("Choose a supported lighting preset")
        if light.get("environmentInk", "subtle") not in ("subtle", "strong", "none"):
            raise ValueError("Choose subtle, strong or none for lighting.environmentInk")
        if "sunShadow" in light:
            validate_shadow(light["sunShadow"], "sunShadow", "span")
        for key in ("gradeAmount", "characterPracticalResponse"):
            level = light.get(key, 0)
            if type(level) not in (int, float) or not 0 <= level <= 1:
                raise ValueError(f"lighting.{key} must be between zero and one")
        for key in ("sunPosition", "target"):
            if key in light and (len(light[key]) != 3 or any(type(v) not in (int,float) or not math.isfinite(v) for v in light[key])):
                raise ValueError("Lighting coordinates must be finite triples")
        if "fogRange" in light:
            validate_fog_range(light["fogRange"])
        light_levels = {"keyIntensity", "fillIntensity", "characterExposure", "bloom"}
        for key in sorted(light_levels):
            if key in light and (type(light[key]) not in (int,float) or not math.isfinite(light[key]) or light[key] < 0):
                raise ValueError("Light intensities must be finite and nonnegative")
        for key in ("keyColor", "fillColor", "groundColor", "characterTint"):
            if key in light and not re.fullmatch(r"#[0-9a-fA-F]{6}", str(light[key])):
                raise ValueError(f"{key} needs a six-digit RGB color")
        for name, fixture in light.get("practicals", {}).items():
            level = fixture.get("intensity")
            if not name.strip() or type(level) not in (float,int) or not math.isfinite(level) or level < 0:
                raise ValueError("Give each practical light its set name and a finite nonnegative intensity")
            if "color" in fixture and not re.fullmatch(r"#[0-9a-fA-F]{6}", str(fixture["color"])):
                raise ValueError("A practical light color needs six hex digits")
            if "shadow" in fixture:
                validate_shadow(fixture["shadow"], f"practicals.{name}.shadow", "focus")
        previous_end = -1
        for change in light.get("changes", []):
            start, end = (events[change[k]] for k in ("start", "end"))
            fields = set(change) - {"start", "end"}
            if start < previous_end or end <= start or not fields or not fields <= light_levels | {"fogRange"}:
                raise ValueError("Lighting changes need ordered event windows and supported controls")
            if any(type(change[k]) not in (int,float) or not math.isfinite(change[k]) or change[k]<0
                   for k in fields & light_levels):
                raise ValueError("A lighting change needs finite nonnegative levels")
            if "fogRange" in fields:
                validate_fog_range(change["fogRange"])
            previous_end = end
        packet["lighting"] = light
    if camera_mode:
        packet["plan"]["cameraMode"] = camera_mode
        packet["planned"] = [[beat["start"], beat["start"]] for beat in beats if beat["camera"].get("cut")]
    # Locking timing needs only the standard library, independently of synthesis/DSP packages.
    output.parent.mkdir(parents=True, exist_ok=True)
    handle, temporary = tempfile.mkstemp(dir=output.parent, suffix=".json.tmp")
    try:
        with os.fdopen(handle, "w", encoding="utf-8") as stream:
            json.dump(packet, stream, indent=2, ensure_ascii=False)
            stream.write("\n")
        os.replace(temporary, output)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)
    print(output)
    return packet


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("episode", type=Path)
    options = parser.add_mutually_exclusive_group()
    options.add_argument("--preview", action="store_true", help="Use provisional recognized words and write a separate preview packet")
    options.add_argument("--check-request", action="store_true", help="Verify that the aligned request still has the same spoken text")
    args = parser.parse_args()
    if args.check_request:
        check_current_request(args.episode.resolve())
    else:
        studio = Path(__file__).resolve().parents[1]
        lock(managed_episode(studio, args.episode), args.preview)
