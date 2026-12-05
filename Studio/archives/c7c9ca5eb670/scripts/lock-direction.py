"""Resolve an episode's picture, action and audio plan against its actual narration."""
import argparse
import hashlib
import importlib.util
import json
import math
from pathlib import Path
import re
import unicodedata
import wave


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def tokens(text):
    return re.findall(r"[^\W_]+(?:'[^\W_]+)?", unicodedata.normalize("NFKC", text).casefold().replace("’", "'"))


def lock(episode, preview=False):
    source = read(episode / "direction.json")
    words_path = episode / ("voice/speech-audit.json" if preview else "voice/words.json")
    word_source = read(words_path)
    words = word_source["words"] if preview else word_source
    voice_path = episode / "voice/voice.wav"
    if preview and (word_source.get("sourceSha256") != hashlib.sha256(voice_path.read_bytes()).hexdigest() or word_source.get("validTimes") is not True):
        raise ValueError("Preview requires valid recognized timings for this exact recording")
    with wave.open(str(voice_path)) as stream:
        if (stream.getframerate(), stream.getnchannels(), stream.getsampwidth()) != (48000, 1, 2):
            raise ValueError("Use the approved 48 kHz mono PCM16 narration")
        duration = stream.getnframes() / 48000
    fps = source.get("fps", 30)
    if type(fps) is not int or fps <= 0 or not 50 <= duration <= 70:
        raise ValueError("Narration must run 50–70 seconds with a positive integer frame rate")
    total = math.ceil(duration * fps)
    observed, starts = [], []
    previous = -1
    for word in words:
        if not 0 <= word["s"] <= word["e"] <= duration + .05 or word["s"] < previous:
            raise ValueError("Word timings must be ordered and fit the narration")
        previous = word["s"]
        for token in tokens(word["w"]):
            observed.append(token); starts.append(word["s"])

    def anchor(item):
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
        if type(frame) is not int or type(offset) is not int or not 0 <= frame + offset < total:
            raise ValueError("Frame anchor outside narration")
        return frame + offset

    events = {name: anchor(item) for name, item in source["events"].items()}
    beats = []
    for item in source["beats"]:
        if not item.get("purpose") or not item.get("narration"):
            raise ValueError("Every beat needs a purpose and the actual spoken thought")
        camera = item.get("camera", {})
        for name in ("world", "worldStart"):
            if name not in camera:
                continue
            pose = camera[name]
            if any(not isinstance(pose.get(key), list) or len(pose[key]) != 3 for key in ("pos", "look")):
                raise ValueError("World camera positions and look targets need three coordinates")
            values = pose["pos"] + pose["look"] + [pose.get("fov"), pose.get("roll")]
            if any(type(value) not in (int, float) or not math.isfinite(value) for value in values) or not 0 < pose["fov"] < 180:
                raise ValueError("World camera pose contains invalid coordinates or lens values")
            if pose["pos"] == pose["look"]:
                raise ValueError("World camera cannot occupy its look target")
        for name in ("travelFrames", "openingArrivalFrames", "delayFrames"):
            if name in camera and (type(camera[name]) is not int or camera[name] < (0 if name == "delayFrames" else 1)):
                raise ValueError("World camera durations must be valid frame counts")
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
        if beat.get("camera", {}).get("followActor") and beat["camera"]["followActor"] not in moving_actors:
            raise ValueError("Camera follows an actor without authored world motion")
        if any(box.get("actor") and box["actor"] not in moving_actors for box in beat.get("worldBoxes", [])):
            raise ValueError("World staging box follows an actor without authored motion")
    audio = {**source.get("audio", {"cues": [], "music": []}), "fps": fps}
    audio["music"] = [dict(section) for section in audio.get("music", [])]
    for section in audio["music"]:
        if section.get("endFrame") is None:
            section["endFrame"] = total
    for cue in audio["cues"]:
        if cue["priority"] and cue.get("event") not in events:
            raise ValueError("Audio cue names an absent picture event")
    caption_spec = importlib.util.spec_from_file_location("build_captions", Path(__file__).with_name("build-captions.py"))
    caption_module = importlib.util.module_from_spec(caption_spec)
    caption_spec.loader.exec_module(caption_module)
    groups = caption_module.partition([word["w"].strip() for word in words])
    captions = []
    for index, (start, stop) in enumerate(groups):
        next_start = words[groups[index + 1][0]]["s"] if index + 1 < len(groups) else duration
        captions.append({"s": words[start]["s"], "e": min(next_start, words[stop - 1]["e"] + .07),
                         "text": " ".join(word["w"].strip() for word in words[start:stop])})
    packet = {"preview": preview, "timingReview": "provisional ASR" if preview else "checked words file",
              "wordTimingsPath": words_path.relative_to(episode).as_posix(),
              "timing": {"total": total, "fps": fps, "events": events, "actions": source.get("actions", [])},
              "audio": audio, "plan": {"topic": source["topic"], "fps": fps, "total": total, "beats": beats},
              "captions": captions, "captionY": source.get("captionY", 1248),
              "shots": [{"id": i + 1, "a": b["start"], "b": b["end"]} for i, b in enumerate(beats)],
              "voiceSha256": hashlib.sha256(voice_path.read_bytes()).hexdigest(),
              "wordsSha256": hashlib.sha256(words_path.read_bytes()).hexdigest(),
              "directionSha256": hashlib.sha256((episode / "direction.json").read_bytes()).hexdigest()}
    specification = importlib.util.spec_from_file_location("audio_library", Path(__file__).with_name("audio-library.py"))
    library = importlib.util.module_from_spec(specification)
    specification.loader.exec_module(library)
    output = episode / ("src/direction-preview.json" if preview else "src/direction.json")
    library.write(output, packet)
    print(output)
    return packet


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("episode", type=Path)
    parser.add_argument("--preview", action="store_true", help="Use provisional recognized words and write a separate preview packet")
    args = parser.parse_args()
    lock(args.episode.resolve(), args.preview)
