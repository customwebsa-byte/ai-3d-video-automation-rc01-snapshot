"""Propose word timing from the actual WAV with the studio's offline Whisper Small English model."""
import hashlib
import json
import sys
import wave
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel


sys.path.insert(0, str(Path(__file__).resolve().parent))
from voice_transcript import recognize, tokens
from voice_quality import inspect_pacing


model_dir, request_path, audio, output = map(Path, sys.argv[1:5])
pacing = json.loads(sys.argv[5]) if len(sys.argv) > 5 else None
request = json.loads(request_path.read_text(encoding="utf-8-sig"))
expected = " ".join(segment["text"].strip() for segment in request["segments"])
source_hash = hashlib.sha256(audio.read_bytes()).hexdigest()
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
audit = {"sourceSha256": source_hash, "expected": expected, "recognized": recognized,
         "normalizedWordsMatch": match, "validTimes": valid_times, "words": words}
(output / "speech-audit.json").write_text(json.dumps(audit, indent=2) + "\n", encoding="utf-8")
if pacing is not None:
    receipt = json.loads((output / "narration.json").read_text(encoding="utf-8"))
    if receipt.get("audioSha256") != source_hash:
        raise RuntimeError("Pacing requires the placement receipt for the current WAV")
    pace = inspect_pacing(voice, 48000, words, pacing, receipt, receipt["request"])
    (output / "pacing-audit.json").write_text(
        json.dumps({"sourceSha256": source_hash, **pace}, indent=2) + "\n", encoding="utf-8")
    print(f"Pacing review: {len(pace['quietGapsForReview'])} long quiet gaps and "
          f"{len(pace['voicedPulsesForReview'])} detached voiced pulses to inspect")
if not match or not valid_times:
    raise RuntimeError("Review speech-audit.json and correct timing against the recording")
with (output / "words.json").open("x", encoding="utf-8") as file:
    json.dump([{k: word[k] for k in ("w", "s", "e")} for word in words], file, indent=2)
    file.write("\n")
