"""Generate local Qwen narration takes and retain the speech codes for decoder comparisons."""

import hashlib
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel, Qwen3TTSTokenizer


def sha(file):
    with file.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def natural_direction(request, segment):
    notes = []
    if request["engine"] == "voiceDesign":
        notes.append(request["voiceDescription"].rstrip(".") + ".")
    notes.append(
        "Conversational English science storytelling. Clear close-miked voice, warm tone, "
        "crisp consonants and complete word endings. Keep the voice dry and consistent. "
        "Express the meaning with restrained, natural pitch and energy."
    )
    if segment.get("delivery"):
        notes.append(segment["delivery"])
    if segment.get("emphasis"):
        notes.append("Gently stress " + ", ".join(segment["emphasis"]) + ".")
    if segment.get("pronunciation"):
        notes.append("Pronunciation guidance: " + segment["pronunciation"])
    return " ".join(notes)


def capture_codes(job, out):
    request = job["request"]
    settings = job["generation"]
    engine = request["engine"]
    model = Qwen3TTSModel.from_pretrained(
        job["modelPath"], device_map=settings["device"], dtype=getattr(torch, settings["dtype"]),
        attn_implementation="eager", local_files_only=True,
    )
    prompt = None
    prefix_length = 0
    if engine == "base":
        ref = job["reference"]
        reference = Path(ref["path"])
        if sha(reference) != ref["sha256"]:
            raise ValueError("The conditioning reference failed its hash check")
        signal, rate = sf.read(reference, dtype="float32")
        if signal.ndim != 1 or rate != ref["sampleRateHz"]:
            raise ValueError("Unexpected conditioning reference format")
        prompt = model.create_voice_clone_prompt(
            ref_audio=(signal, rate), ref_text=ref["transcript"], x_vector_only_mode=False,
        )
        prefix_length = int(prompt[0].ref_code.shape[0])

    captured = []
    def capture(items):
        for item in items:
            codes = item["audio_codes"][prefix_length:].detach().cpu()
            if not len(codes):
                raise ValueError("Qwen returned no generated speech codes")
            captured.append(codes)
        # The clone API trims a reference prefix in its return value. We keep
        # the generated codes only and decode them in the separate CPU step.
        return [np.zeros(1, dtype=np.float32) for _ in items], 48000

    model.model.speech_tokenizer.decode = capture
    takes = []
    for segment in request["segments"]:
        for seed in segment["seeds"]:
            torch.manual_seed(seed)
            args = {
                "text": segment["text"], "language": "English",
                "non_streaming_mode": True, "max_new_tokens": settings["maxNewTokens"],
            }
            captured.clear()
            if engine == "base":
                model.generate_voice_clone(**args, voice_clone_prompt=prompt)
            elif engine == "customVoice":
                model.generate_custom_voice(**args, speaker=request["speaker"],
                                            instruct=natural_direction(request, segment))
            else:
                model.generate_voice_design(**args, instruct=natural_direction(request, segment))
            if len(captured) != 1:
                raise ValueError("Expected one sequence for each take")
            name = f"{segment['id']}-{seed}"
            code_file = out / f"{name}.npy"
            np.save(code_file, captured[0].numpy(), allow_pickle=False)
            takes.append({"id": segment["id"], "seed": seed, "codes": code_file.name,
                          "codesSha256": sha(code_file), "name": name, "audio": {}})
            print(f"Generated {name}", flush=True)
    return takes


def decode_takes(job, out, takes):
    for decoder_name, decoder_path in job["decoders"].items():
        decoder = Qwen3TTSTokenizer.from_pretrained(
            decoder_path, device_map="cpu", local_files_only=True,
        )
        expected_rate = 24000 if decoder_name == "native" else 48000
        for take in takes:
            codes = np.load(out / take["codes"], allow_pickle=False)
            wavs, rate = decoder.decode([{"audio_codes": torch.from_numpy(codes)}])
            if len(wavs) != 1 or rate != expected_rate:
                raise ValueError("Unexpected decoder output")
            signal = np.asarray(wavs[0], dtype=np.float32)
            if signal.ndim != 1 or not np.isfinite(signal).all() or not np.any(signal):
                raise ValueError("Missing or invalid speech waveform")
            name = f"{take['name']}-{decoder_name}.wav"
            sf.write(out / name, signal, rate, subtype="FLOAT")
            take["audio"][decoder_name] = {
                "file": name, "sha256": sha(out / name), "sampleRate": rate, "frames": len(signal),
            }
            print(f"Decoded {name} ({len(signal) / rate:.2f}s)", flush=True)
        del decoder


def main():
    job_file, out = map(Path, sys.argv[1:])
    with job_file.open(encoding="utf-8") as stream:
        job = json.load(stream)
    torch.set_num_threads(job["generation"]["threads"])
    with torch.inference_mode():
        takes = capture_codes(job, out)
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
        decode_takes(job, out, takes)
    (out / "takes.json").write_text(json.dumps(takes, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
