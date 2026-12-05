"""Screen local Qwen audition takes with the pinned unprompted speech recognizer."""

import hashlib
import json
import sys
from pathlib import Path

import av
import numpy as np
from faster_whisper import WhisperModel

sys.path.insert(0, str(Path(__file__).resolve().parent))
from voice_transcript import recognize, tokens
from voice_quality import inspect_pacing


def load_take(folder, info):
    file = (folder / info["file"]).resolve()
    if file.parent != folder.resolve() or hashlib.sha256(file.read_bytes()).hexdigest() != info["sha256"]:
        raise ValueError("Audition take failed its hash or path check")
    rate = info["sampleRate"]
    with av.open(str(file)) as container:
        stream = container.streams.audio[0]
        if stream.codec_context.channels != 1 or stream.codec_context.sample_rate != rate:
            raise ValueError("Unexpected audition audio layout")
        resampler = av.AudioResampler(format="fltp", layout="mono", rate=rate)
        signal = np.concatenate([out.to_ndarray()[0] for frame in container.decode(stream)
                                 for out in resampler.resample(frame)])
    if len(signal) != info["frames"] or not np.isfinite(signal).all():
        raise ValueError("Unexpected audition audio samples")
    return signal, rate


def main():
    model_dir, folder = map(Path, sys.argv[1:3])
    job = json.loads((folder / "job.json").read_text(encoding="utf-8"))
    lines = {segment["id"]: segment["text"] for segment in job["request"]["segments"]}
    settings = json.loads(sys.argv[3]) if len(sys.argv) > 3 else None
    takes = json.loads((folder / "takes.json").read_text(encoding="utf-8"))
    model = WhisperModel(str(model_dir), device="cpu", compute_type="int8", cpu_threads=6, local_files_only=True)
    review = []
    for candidate in takes:
        for decoder, info in candidate["audio"].items():
            signal, rate = load_take(folder, info)
            words = recognize(model, signal, rate)
            text = " ".join(word["w"] for word in words)
            expected = lines[candidate["id"]]
            match = bool(words) and tokens(expected) == tokens(text)
            gaps = [round(b["s"]-a["e"], 3) for a, b in zip(words, words[1:]) if b["s"]-a["e"] > .5]
            signal_review = {"pacing": inspect_pacing(signal, rate, words, settings)} if settings else {}
            review.append({**signal_review, "id": candidate["id"], "seed": candidate["seed"], "decoder": decoder,
                           "file": info["file"], "sha256": info["sha256"], "expected": expected,
                           "recognized": text, "normalizedWordsMatch": match, "words": words,
                           "wordGapsOverHalfSecond": gaps, "duration": len(signal)/rate,
                           "peak": float(np.max(np.abs(signal)))})
    path = folder / "review.json"
    path.write_text(json.dumps(review, indent=2)+"\n", encoding="utf-8")
    print(f"{sum(row['normalizedWordsMatch'] for row in review)}/{len(review)} decoder/take combinations matched. {path}")


if __name__ == "__main__":
    main()
