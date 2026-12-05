"""Propose word timing from the actual WAV with the studio's offline Whisper Small English model."""
import hashlib
import json
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel


sys.path.insert(0, str(Path(__file__).resolve().parent))
from voice_transcript import recognize, request_text, tokens
from voice_quality import inspect_pacing


model_dir, request_path, audio, output = map(Path, sys.argv[1:5])
pacing = json.loads(sys.argv[5]) if len(sys.argv) > 5 else None
request_path = request_path.resolve()
episode = output.parent.resolve()
request_name = request_path.relative_to(episode).as_posix() if request_path.is_relative_to(episode) else str(request_path)
expected = request_text(request_path)
source_hash = hashlib.sha256(audio.read_bytes()).hexdigest()
words_path = output / "words.json"
audit_path = output / "speech-audit.json"


def save_audit(value):
    pending = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=output, suffix=".json.tmp", delete=False) as stream:
            pending = Path(stream.name)
            json.dump(value, stream, indent=2)
            stream.write("\n")
        pending.replace(audit_path)
    finally:
        if pending is not None:
            pending.unlink(missing_ok=True)


if words_path.exists():
    previous = json.loads(audit_path.read_text(encoding="utf-8")) if audit_path.exists() else {}
    if previous.get("sourceSha256") != source_hash or tokens(previous.get("expected", "")) != tokens(expected):
        raise RuntimeError("Existing word times belong to another recording or request. Archive the entire voice folder and align the new take separately.")
    if previous.get("requestPath") != request_name:
        previous["requestPath"] = request_name
        save_audit(previous)
    print("Existing word timing retained for the same recorded passage.")
    raise SystemExit(0)

with wave.open(str(audio), "rb") as source:
    if (source.getframerate(), source.getnchannels(), source.getsampwidth()) != (48000, 1, 2):
        raise ValueError("Expected mono PCM16 narration at 48 kHz")
    duration = source.getnframes() / source.getframerate()
    voice = np.frombuffer(source.readframes(source.getnframes()), dtype="<i2").astype(np.float32) / 32768
model = WhisperModel(str(model_dir), device="cpu", compute_type="int8", cpu_threads=6, local_files_only=True)
words = recognize(model, voice, 48000)
recognized = " ".join(word["w"] for word in words)
match = tokens(expected) == tokens(recognized) and bool(words)
valid_times = all(0 <= word["s"] <= word["e"] <= duration + .03
                  and (i == 0 or words[i-1]["e"] <= word["s"] + 1e-6)
                  for i, word in enumerate(words))
if hashlib.sha256(audio.read_bytes()).hexdigest() != source_hash:
    raise RuntimeError("Audio changed during transcription")
audit = {"sourceSha256": source_hash, "requestPath": request_name, "expected": expected, "recognized": recognized,
         "normalizedWordsMatch": match, "validTimes": valid_times, "words": words}
if pacing is not None:
    receipt = json.loads((output / "narration.json").read_text(encoding="utf-8"))
    if receipt.get("audioSha256") != source_hash:
        raise RuntimeError("Pacing requires the placement receipt for the current WAV")
    pace = inspect_pacing(voice, 48000, words, pacing, receipt, receipt["request"])
    (output / "pacing-audit.json").write_text(
        json.dumps({"sourceSha256": source_hash, **pace}, indent=2) + "\n", encoding="utf-8")
    print(f"Pacing review: {len(pace['quietGapsForReview'])} long quiet gaps and "
          f"{len(pace['voicedPulsesForReview'])} detached voiced pulses to inspect")
if hashlib.sha256(audio.read_bytes()).hexdigest() != source_hash:
    raise RuntimeError("Narration changed during alignment")
if tokens(request_text(request_path)) != tokens(expected):
    raise RuntimeError("The narration script changed during alignment")
save_audit(audit)
if not match or not valid_times:
    raise RuntimeError("Review speech-audit.json and correct timing against the recording")
with (output / "words.json").open("x", encoding="utf-8") as file:
    json.dump([{k: word[k] for k in ("w", "s", "e")} for word in words], file, indent=2)
    file.write("\n")
