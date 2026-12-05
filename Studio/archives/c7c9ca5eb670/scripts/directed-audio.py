"""Render an episode's authored audio cues using the preserved studio DSP."""
import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "assets/remotion-starter/audio"))
import dsp
import sfx_gen
import instruments


def score(recipe, timing, fps):
    """Arrange a small coherent palette with event-driven vertical layering."""
    tempo = recipe.get("tempo", 100)
    tonic = recipe.get("tonicMidi", 48)
    if not 50 <= tempo <= 180 or type(tonic) is not int or not 36 <= tonic <= 60:
        raise ValueError("Score tempo or tonic outside supported range")
    mode = recipe.get("mode", "minor")
    if mode not in ("minor", "major"):
        raise ValueError("Score mode must be major or minor")
    duration = timing["total"] / fps
    count = round(duration * dsp.SR)
    output = np.zeros((2, count))
    curve = recipe["intensity"]
    points = [(timing["events"][row["event"]] / fps, row["value"]) for row in curve]
    if not points or points != sorted(points) or any(not 0 <= time < duration or not 0 <= value <= 1 for time, value in points):
        raise ValueError("Music intensity needs ordered in-range events and values")
    random = dsp.rng(recipe.get("seed", 41))
    quarter = 60 / tempo
    harmony = [(0, 3, 7), (8, 12, 15), (5, 8, 12), (7, 11, 14)] if mode == "minor" else [(0, 4, 7), (5, 9, 12), (7, 11, 14), (0, 4, 7)]
    times, values = zip(*points)
    bars = int(np.ceil(duration / (quarter * 4)))
    for bar in range(bars):
        start = bar * quarter * 4
        energy = float(np.interp(start, times, values))
        chord = harmony[(bar // 2) % len(harmony)]
        frequencies = [instruments.m2f(tonic + degree) for degree in chord]
        pad = instruments.pad(frequencies, min(quarter * 4, duration - start), vel=.14,
                              r=random, att=.15, rel=.25, warm=800)
        dsp.place(output, pad, start, gain=.3 + .35 * energy)
        for beat in range(4):
            at = start + beat * quarter
            if at >= duration:
                break
            note = chord[(beat + bar // 4) % 3]
            pluck = instruments.pluck(instruments.m2f(tonic + 12 + note), vel=.17,
                                      r=random, dur=min(.8, duration - at), bright=.35)
            dsp.place(output, dsp.pan(pluck, -.2 if beat % 2 else .2), at, gain=.25 + energy * .4)
            if energy > .55 and beat in (0, 2):
                drum = instruments.brush(vel=.1, r=random, dur=.2)
                dsp.place(output, dsp.st(drum), at, gain=energy * .3)
    # Resolve the final phrase without interrupting narration.
    output = dsp.fades(output, .12, min(1.5, duration / 8))
    peak = np.max(np.abs(output))
    return output * (dsp.dbg(recipe.get("peakDBFS", -25)) / max(peak, 1e-12))


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def asset(entry, registry):
    item = registry[entry["asset"]]
    required = ("provider", "creator", "sourceUrl", "license", "licenseVerifiedOn",
                "attribution", "usageConditions", "sha256")
    if item.get("status") != "approved" or item.get("commercialUse") is not True:
        raise ValueError("Asset must be approved for commercial use")
    if any(key not in item for key in required):
        raise ValueError("Asset provenance is incomplete")
    path = ROOT / item["path"]
    if hashlib.sha256(path.read_bytes()).hexdigest() != item["sha256"]:
        raise ValueError("Asset hash disagrees with registry")
    samples, rate = dsp.read_wav(str(path))
    if rate != dsp.SR:
        raise ValueError("Convert asset to 48 kHz before approval")
    return dsp.st(samples), item["attribution"]


def source(entry, registry, duration):
    if "asset" in entry:
        return asset(entry, registry)
    recipe = entry["recipe"]
    kind = recipe["kind"]
    seed = recipe.get("seed", 1)
    if entry.get("realism") == "realistic":
        raise ValueError("Realistic cues require an approved recording")
    if kind == "ding":
        t = dsp.tt(duration)
        frequency = recipe.get("frequency", 880)
        brightness = recipe.get("brightness", 0.3)
        decay = recipe.get("decay", 8)
        samples = (np.sin(dsp.TAU * frequency * t) + brightness *
                   np.sin(dsp.TAU * frequency * 2.76 * t)) * np.exp(-decay * t)
        samples *= np.minimum(t / 0.005, 1)
        return dsp.pan(samples, entry.get("pan", 0)), ""
    if kind in ("bolt_snap", "splash_big"):
        # Retained MIT generators, approved by the user in the history audition.
        generator = {"bolt_snap": sfx_gen.bolt_snap, "splash_big": sfx_gen.splash_big}[kind]
        return dsp.st(generator(dsp.rng(seed))), ""
    if kind == "whoosh":
        return dsp.st(sfx_gen.whoosh(duration, dsp.rng(seed))), ""
    if kind == "bubbles":
        return dsp.st(sfx_gen.bubbles(duration, dsp.rng(seed), recipe.get("rate", 8))), ""
    raise ValueError(f"Unsupported recipe {kind}; use an existing generator or approved asset")


def render(episode, preview=False):
    packet_path = episode / ("src/direction-preview.json" if preview else "src/direction.json")
    if preview and not packet_path.exists():
        raise ValueError("Lock a preview direction packet first")
    if packet_path.exists():
        packet = load(packet_path)
        if hashlib.sha256((episode / "voice/voice.wav").read_bytes()).hexdigest() != packet["voiceSha256"]:
            raise ValueError("Direction lock belongs to a different narration take")
        for name, field in (("direction.json", "directionSha256"), (packet.get("wordTimingsPath", "voice/words.json"), "wordsSha256")):
            if hashlib.sha256((episode / name).read_bytes()).hexdigest() != packet[field]:
                raise ValueError("Direction or word timings changed; lock the episode again")
        plan, timing = packet["audio"], packet["timing"]
        plan_inputs = [packet_path]
    else:
        plan = load(episode / "audio-plan.json")
        timing = load(episode / "src/timing.json")
        plan_inputs = [episode / "audio-plan.json", episode / "src/timing.json"]
    fps, total = plan["fps"], timing["total"]
    if type(fps) is not int or fps <= 0 or type(total) is not int:
        raise ValueError("Frame rate and total frames must be positive integers")
    if not 50 <= total / fps <= 70:
        raise ValueError("Directed production must run 50–70 seconds")
    count = round(total / fps * dsp.SR)
    registry_path = ROOT / "assets/audio/registry.json"
    registry = load(registry_path) if registry_path.exists() else {}
    voice, rate = dsp.read_wav(str(episode / "voice/voice.wav"))
    voice = dsp.st(voice)
    if rate != dsp.SR or voice.shape[-1] > count:
        raise ValueError("Voice must be 48 kHz and fit the locked timeline")
    voice = np.pad(voice, ((0, 0), (0, count - voice.shape[-1])))
    effects = np.zeros_like(voice)
    music = np.zeros_like(voice)
    duck = np.ones(count)
    rows, attribution, seen = [], set(), set()
    for cue in plan["cues"]:
        if cue["id"] in seen:
            raise ValueError("Duplicate audio cue ID")
        seen.add(cue["id"])
        priority = cue["priority"]
        if type(priority) is not int or priority not in range(4):
            raise ValueError("Priority must be 0–3")
        if not cue.get("purpose"):
            raise ValueError("Every cue needs a narrative purpose, including omissions")
        if priority == 0:
            rows.append({"id": cue["id"], "omitted": True, "purpose": cue["purpose"]})
            continue
        frame = timing["events"][cue["event"]] + cue.get("offsetFrames", 0)
        duration = cue["duration"]
        if type(frame) is not int or frame < 0 or duration <= 0 or frame / fps + duration > total / fps:
            raise ValueError("Audio cue outside timeline")
        if not -80 <= cue["peakDBFS"] <= 0 or not -24 <= cue.get("musicDuckDB", -4) <= 0:
            raise ValueError("Invalid cue gain or music duck amount")
        sound, credit = source(cue, registry, duration)
        if credit:
            attribution.add(credit)
        sound = sound[:, :round(duration * dsp.SR)]
        if sound.shape[-1] == 0:
            raise ValueError("Effect duration rounds to zero samples")
        peak = np.max(np.abs(sound))
        if not np.isfinite(sound).all() or peak <= 0:
            raise ValueError("Invalid or silent effect")
        sound *= dsp.dbg(cue["peakDBFS"]) / peak
        # These generators author their own attack; preserve the approved impact transient.
        attack = 0 if cue.get("recipe", {}).get("kind") in ("bolt_snap", "splash_big") else 0.005
        sound = dsp.fades(sound, attack, 0.025)
        start = round(frame / fps * dsp.SR)
        effects[:, start:start + sound.shape[-1]] += sound
        if priority == 3:
            end = min(count, start + sound.shape[-1])
            envelope = dsp.fades(np.ones((2, end - start)), 0.02, 0.12)[0]
            duck[start:end] = np.minimum(duck[start:end],
                                       1 - envelope * (1 - dsp.dbg(cue.get("musicDuckDB", -4))))
        voice_rms = np.sqrt(np.mean(voice[:, start:start + sound.shape[-1]] ** 2))
        rows.append({"id": cue["id"], "frame": frame, "priority": priority,
                     "purpose": cue["purpose"], "effectPeakDBFS": float(dsp.true_peak(sound)),
                     "localVoiceRMS": float(voice_rms), "listeningReview": "required"})
    for section in plan.get("music", []):
        if not section.get("purpose") or not section.get("identity"):
            raise ValueError("Music sections need a purpose and shared musical identity")
        if "recipe" in section:
            if section["recipe"].get("kind") != "score":
                raise ValueError("Unknown music recipe")
            sound, credit = score(section["recipe"], timing, fps), ""
        else:
            sound, credit = asset(section, registry)
        if credit:
            attribution.add(credit)
        start = round(section["startFrame"] / fps * dsp.SR)
        end = round(section["endFrame"] / fps * dsp.SR)
        # A generated score uses the picture's absolute event clock. Starting a later
        # section must not silently restart its harmony and intensity at time zero.
        default_offset = section["startFrame"] / fps if "recipe" in section else 0
        offset = round(section.get("sourceOffset", default_offset) * dsp.SR)
        if not 0 <= start < end <= count or offset < 0 or offset + end - start > sound.shape[-1]:
            raise ValueError("Music section exceeds source or timeline")
        sound = dsp.fades(sound[:, offset:offset + end - start], 0.15, 0.3)
        music[:, start:end] += sound * dsp.dbg(section["gainDB"])
    # Measured voice envelope reduces competing music without inserting speech pauses.
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    active = maximum_filter1d(np.max(np.abs(voice), axis=0), size=4801) > 0.015
    speech_duck = uniform_filter1d(active.astype(float), size=9601)
    music *= duck * (1 - speech_duck * (1 - dsp.dbg(-4)))
    mix = voice + effects + music
    measured = float(dsp.integrated(mix))
    target = plan.get("targetLUFS", -16)
    if not np.isfinite(measured) or not -24 <= target <= -12:
        raise ValueError("Mix must contain measurable audio and a supported loudness target")
    gain = min(dsp.dbg(target - measured), dsp.dbg(-2 - dsp.true_peak(mix)))
    out = episode / ("out/directed-audio-preview" if preview else "out/directed-audio")
    out.mkdir(parents=True, exist_ok=True)
    report = {"preview": preview, "seconds": total / fps, "masterGain": gain,
              "integratedLUFS": float(dsp.integrated(mix * gain)),
              "truePeakDBTP": float(dsp.true_peak(mix * gain)), "cues": rows,
              "attribution": sorted(attribution), "artisticReview": "pending listening",
              "monoPeakDBFS": float(20 * np.log10(np.max(np.abs(mix.mean(axis=0) * gain)) + 1e-30))}
    identity = hashlib.sha256()
    for path in (*plan_inputs, episode / "voice/voice.wav",
                 Path(__file__), Path(dsp.__file__), Path(sfx_gen.__file__), Path(instruments.__file__)):
        identity.update(hashlib.sha256(path.read_bytes()).digest())
    identity.update(json.dumps(registry, sort_keys=True).encode())
    run_id = identity.hexdigest()
    runs = out / "runs"
    runs.mkdir(exist_ok=True)
    destination = runs / run_id
    stage = Path(tempfile.mkdtemp(dir=runs, prefix="pending-"))
    assert stage.resolve().is_relative_to(runs.resolve())
    try:
        hashes = {}
        for name, samples in (("voice", voice), ("effects", effects), ("music", music), ("mix", mix)):
            path = stage / (name + ".wav")
            dsp.write_wav(str(path), samples * gain)
            hashes[path.name] = hashlib.sha256(path.read_bytes()).hexdigest()
        report.update({"runId": run_id, "files": hashes})
        (stage / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        if destination.exists():
            previous = load(destination / "report.json")
            if previous["files"] != hashes or any(hashlib.sha256((destination / name).read_bytes()).hexdigest() != sha for name, sha in hashes.items()):
                raise ValueError("Existing render disagrees with its content identity")
        else:
            try:
                os.rename(stage, destination)
            except FileExistsError:
                previous = load(destination / "report.json")
                if previous["files"] != hashes:
                    raise ValueError("Concurrent render produced different output")
        # Publish only after a complete, immutable render is present.
        from importlib.util import spec_from_file_location, module_from_spec
        specification = spec_from_file_location("audio_library", ROOT / "scripts/audio-library.py")
        library = module_from_spec(specification)
        specification.loader.exec_module(library)
        library.write(out / "current.json", {"runId": run_id, "directory": "runs/" + run_id})
    finally:
        if stage.exists():
            for file in stage.iterdir():
                file.unlink()
            stage.rmdir()
    print(destination)
    return destination


def export_picture(picture, mix, output):
    output = output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    lock = output.with_suffix(output.suffix + ".lock")
    token = os.urandom(16).hex()
    try:
        fd = os.open(lock, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError:
        raise ValueError("Export is busy or has a stale lock; verify its recorded owner before recovery")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump({"pid": os.getpid(), "token": token}, handle)
        return _export_picture(picture, mix, output)
    finally:
        if lock.exists() and load(lock).get("token") == token:
            lock.unlink()


def _export_picture(picture, mix, output):
    """Verify the encoded soundtrack, correcting codec peak overshoot before publication."""
    picture, mix, output = picture.resolve(), mix.resolve(), output.resolve()
    if output in (picture, mix) or output.suffix.lower() != ".mp4":
        raise ValueError("Export needs a separate MP4 output path")
    bundled = ROOT / "assets/remotion-starter/node_modules/@remotion/compositor-win32-x64-msvc"
    ffmpeg = str(bundled / "ffmpeg.exe") if (bundled / "ffmpeg.exe").exists() else shutil.which("ffmpeg")
    ffprobe = str(bundled / "ffprobe.exe") if (bundled / "ffprobe.exe").exists() else shutil.which("ffprobe")
    if not ffmpeg or not ffprobe:
        raise ValueError("Export requires FFmpeg and ffprobe")

    def run(args):
        result = subprocess.run(args, capture_output=True, text=True,
                                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        if result.returncode:
            raise ValueError("Export check failed: " + result.stderr[-1500:])
        return result.stdout

    def metadata(path):
        return json.loads(run([ffprobe, "-v", "error", "-count_packets", "-show_entries",
            "stream=codec_type,width,height,r_frame_rate,nb_read_packets,duration", "-of", "json", str(path)]))["streams"]

    source_video = next((s for s in metadata(picture) if s["codec_type"] == "video"), None)
    if source_video is None:
        raise ValueError("Picture input has no video stream")
    samples, rate = dsp.read_wav(str(mix))
    if rate != dsp.SR or not np.isfinite(samples).all():
        raise ValueError("Export mix must be finite 48 kHz PCM")
    numerator, denominator = map(float, source_video["r_frame_rate"].split("/"))
    fps = numerator / denominator
    picture_seconds = float(source_video["duration"])
    if fps <= 0 or abs(samples.shape[-1] / rate - picture_seconds) > 1 / fps:
        raise ValueError("Picture and mix durations disagree by more than one video frame")
    output.parent.mkdir(parents=True, exist_ok=True)
    attempts, gain_db, ceiling = [], 0.0, -2.0
    with tempfile.TemporaryDirectory(dir=output.parent, prefix="encoded-review-") as scratch:
        scratch = Path(scratch)
        staged, prepared, decoded = scratch / "export.mp4", scratch / "mix.wav", scratch / "decoded.wav"
        for attempt in range(3):
            dsp.write_wav(str(prepared), samples * dsp.dbg(gain_db))
            run([ffmpeg, "-v", "error", "-y", "-i", str(picture), "-i", str(prepared),
                 "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k",
                 "-movflags", "+faststart", str(staged)])
            run([ffmpeg, "-v", "error", "-y", "-i", str(staged), "-map", "0:a:0", "-c:a", "pcm_s24le", str(decoded)])
            encoded, encoded_rate = dsp.read_wav(str(decoded))
            if encoded_rate != dsp.SR or not np.isfinite(encoded).all():
                raise ValueError("Encoded audio failed decoding")
            peak = float(dsp.true_peak(encoded))
            loudness = float(dsp.integrated(encoded))
            if not np.isfinite(peak) or not np.isfinite(loudness):
                raise ValueError("Encoded audio is silent or unmeasurable")
            if abs(encoded.shape[-1] / encoded_rate - picture_seconds) > 1 / fps + 1024 / dsp.SR:
                raise ValueError("Encoded audio duration exceeds video-frame and AAC-padding tolerance")
            attempts.append({"gainDB": gain_db, "truePeakDBTP": peak, "integratedLUFS": loudness})
            if peak <= ceiling:
                break
            gain_db += ceiling - peak - .15
        else:
            raise ValueError("Encoded audio still exceeds its peak ceiling; previous export preserved")
        streams = metadata(staged)
        video = next(s for s in streams if s["codec_type"] == "video")
        for field in ("width", "height", "r_frame_rate", "nb_read_packets"):
            if video.get(field) != source_video.get(field):
                raise ValueError("Export changed picture " + field)
        run([ffmpeg, "-v", "error", "-xerror", "-i", str(staged), "-an", "-c:v", "rawvideo", "-f", "null", "-"])
        report = {"artifactSha256": hashlib.sha256(staged.read_bytes()).hexdigest(),
                  "exporterSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
                  "pictureSha256": hashlib.sha256(picture.read_bytes()).hexdigest(),
                  "mixSha256": hashlib.sha256(mix.read_bytes()).hexdigest(),
                  "encodedPeakCeilingDBTP": ceiling, "encodedPeakPass": True,
                  "exportGainDB": gain_db, "attempts": attempts, "video": video,
                  "decodedAudioSeconds": encoded.shape[-1] / encoded_rate,
                  "decodedAudioVideoDifferenceSeconds": encoded.shape[-1] / encoded_rate - picture_seconds,
                  "artisticReview": "pending listening", "narratorSettingsChanged": False}
        report_file = scratch / "export-qa.json"
        report_file.write_text(json.dumps(report, indent=2), encoding="utf-8")
        os.replace(staged, output)
        os.replace(report_file, output.with_suffix(".export-qa.json"))
    print(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("episode", type=Path)
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--picture", type=Path, help="Locked picture to mux and verify after mixing")
    parser.add_argument("--export", type=Path, help="Separate MP4 output; requires --picture")
    args = parser.parse_args()
    if bool(args.picture) != bool(args.export):
        parser.error("Use --picture and --export together")
    result = render(args.episode.resolve(), args.preview)
    if args.picture:
        export_picture(args.picture, result / "mix.wav", args.export)
