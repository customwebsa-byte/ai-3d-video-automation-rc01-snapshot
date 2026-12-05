"""Use the Studio’s existing offline speech reviewer for a completed Fish take."""
import argparse
from math import gcd
from pathlib import Path
import hashlib
import json
import os
import subprocess
import sys

import numpy as np
from scipy.signal import resample_poly
import soundfile as sf


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, data):
    pending = path.with_suffix(".tmp")
    pending.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    pending.replace(path)


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def speech_input(trial, native, native_sha):
    audio, rate = sf.read(native, dtype="float32")
    if audio.ndim != 1 or not len(audio) or rate <= 0 or not np.isfinite(audio).all():
        raise ValueError("Expected a finite mono recording")
    if rate in (24000, 48000):
        return native, native_sha, rate, len(audio)

    analysis = trial / "speech-review-48k.wav"
    metadata = trial / "asr-resample.json"
    if analysis.exists():
        saved = read(metadata)
        analysis_sha = digest(analysis)
        if saved["nativePreserved"] != native_sha or saved["analysisPCM"] != analysis_sha:
            raise ValueError("Existing speech-review WAV belongs to another take")
        return analysis, analysis_sha, 48000, int(saved["analysisSamples"])

    common = gcd(rate, 48000)
    up, down = 48000 // common, rate // common
    converted = resample_poly(audio, up, down, window=("kaiser", 8.6))
    with analysis.open("xb") as output:
        sf.write(output, converted, 48000, format="WAV", subtype="FLOAT")
    analysis_sha = digest(analysis)
    write(metadata, {
        "nativePreserved": native_sha,
        "analysisPCM": analysis_sha,
        "analysisSamples": len(converted),
        "method": f"SciPy resample_poly {up}/{down}, Kaiser beta 8.6 and float32 WAV",
        "scope": "ASR input only. Fixed resampling with native recording preserved.",
    })
    return analysis, analysis_sha, 48000, len(converted)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("trial_id")
    args = parser.parse_args()
    folder = Path(__file__).resolve().parent
    trials = folder / "native-takes"
    if not args.trial_id.isascii() or not args.trial_id.replace("-", "").isalnum():
        parser.error("Choose a recorded trial ID")
    trial = (trials / args.trial_id).resolve()
    if trial.parent != trials or trial.name != args.trial_id:
        parser.error("Trial must be in the local experiment folder")
    run = read(trial / "run.json")
    if run["state"] != "passed process":
        parser.error("The trial has no completed recording")
    native = trial / "native.wav"
    native_sha = digest(native)
    if native_sha != run["nativeSha256"]:
        parser.error("Native waveform differs from the generation receipt")

    result = trial / "review.json"
    saved = read(result) if result.exists() else []
    if isinstance(saved, dict):
        if saved.get("nativeSha256") != native_sha or saved.get("expected") != run["script"]:
            parser.error("Earlier review belongs to a different recording or script")
        print(json.dumps({"result": str(result), "reused": True, "duration": saved["native"]["seconds"],
                          "asrWords": saved["wordCount"], "normalizedWordsMatch": saved["matchesExactly"]}))
        return

    audio, audio_sha, rate, count = speech_input(trial, native, native_sha)
    reused = bool(saved and saved[0]["sha256"] == audio_sha and saved[0]["expected"] == run["script"])
    if saved and not reused:
        parser.error("Earlier review belongs to a different recording or script")
    if not reused:
        command = run["command"]
        seed = int(command[command.index("--seed")+1]) if "--seed" in command else None
        write(trial / "job.json", {"request": {"segments": [{"id": run["passage"], "text": run["script"]}]}})
        write(trial / "takes.json", [{
            "id": run["passage"], "seed": seed,
            "audio": {"inputForASR": {"file": audio.name, "sha256": audio_sha,
                                     "sampleRate": rate, "frames": count}},
        }])
        studio = folder.parents[2] / "Studio"
        locks = read(studio / "assets/voice/model-lock.json")
        model = (studio / locks["whisper"]["local"]).resolve()
        if not model.is_dir() or not model.is_relative_to(studio):
            raise RuntimeError("The recorded Studio-owned transcription model is unavailable")
        profile = read(studio / "assets/voice/sampleaudio-fast-short.json")
        env = {**os.environ, "HF_HUB_OFFLINE": "1", "TRANSFORMERS_OFFLINE": "1"}
        with (trial / "speech-review.log").open("w", encoding="utf-8") as log:
            subprocess.run(
                [sys.executable, "-B", studio / "scripts/voice-review.py", model, trial, json.dumps(profile["pacing"])],
                cwd=studio, env=env, stdout=log, stderr=subprocess.STDOUT, check=True,
            )
    row = read(result)[0]
    print(json.dumps({"result": str(result), "reused": reused, "duration": row["duration"],
                      "asrWords": len(row["words"]), "normalizedWordsMatch": row["normalizedWordsMatch"]}))


if __name__ == "__main__":
    main()
