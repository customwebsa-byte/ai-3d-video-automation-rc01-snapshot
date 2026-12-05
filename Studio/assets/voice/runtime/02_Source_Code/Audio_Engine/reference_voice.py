"""Generate an original take with a pinned local Qwen reference and decoder."""

import hashlib
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel, Qwen3TTSTokenizer


def verify(file, expected):
    with file.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != expected:
            raise RuntimeError(f"Voice dependency changed: {file}")


def main():
    root = Path(__file__).resolve().parents[2]
    profile_path, request_path, output_path = map(Path, sys.argv[1:])
    profile = json.loads(profile_path.read_text(encoding="utf-8"))
    request = json.loads(request_path.read_text(encoding="utf-8"))
    paths = json.loads((root / "03_Configuration/Path_Registry/paths.json").read_text(encoding="utf-8"))
    model_path = Path(paths["sharedVoiceRoot"]) / "AI_Models/Qwen3TTS_1.7B_Base"
    reference = profile["reference"]
    reference_path = root / reference["path"]
    decoder_path = root / profile["decoder"]["path"]
    verify(reference_path, reference["sha256"])
    verify(decoder_path / "model.safetensors", profile["decoder"]["weightsSha256"])
    model_manifest = profile["model"]["manifestSha256"]
    verify(model_path / "manifest.json", model_manifest)
    for file in json.loads((model_path / "manifest.json").read_text(encoding="utf-8"))["files"]:
        verify(model_path / file["path"], file["sha256"])

    generation = profile["generation"]
    torch.set_num_threads(generation["threads"])
    audio, sample_rate = sf.read(reference_path, dtype="float32")
    if audio.ndim != 1 or sample_rate != reference["sampleRateHz"]:
        raise RuntimeError("Reference signal format changed")
    model = Qwen3TTSModel.from_pretrained(
        str(model_path), device_map=generation["device"], dtype=getattr(torch, generation["dtype"]),
        attn_implementation="eager", local_files_only=True,
    )
    tokenizer = model.model.speech_tokenizer
    captured = []
    with torch.inference_mode():
        prompt = model.create_voice_clone_prompt(
            ref_audio=(audio, sample_rate), ref_text=reference["transcript"], x_vector_only_mode=False,
        )
        prefix = prompt[0].ref_code.shape[0]

        def capture_generated(items):
            for item in items:
                captured.append(item["audio_codes"][prefix:].detach().cpu())
            # The library trims a reference prefix from its returned waveform.
            # Only the generated tokens are retained and decoded below.
            return [np.zeros(1, dtype=np.float32) for _ in items], 48000

        tokenizer.decode = capture_generated
        for segment in request["segments"]:
            torch.manual_seed(generation["seed"])
            model.generate_voice_clone(
                text=segment["text"], language="English", voice_clone_prompt=prompt,
                non_streaming_mode=True, max_new_tokens=generation["maxNewTokens"],
            )
    del model, tokenizer, prompt
    if torch.cuda.is_available():
        torch.cuda.empty_cache()
    if len(captured) != len(request["segments"]):
        raise RuntimeError("Missing generated token sequence")
    decoder = Qwen3TTSTokenizer.from_pretrained(str(decoder_path), device_map="cpu", local_files_only=True)
    with torch.inference_mode():
        for segment, codes in zip(request["segments"], captured, strict=True):
            output, rate = decoder.decode([{"audio_codes": codes}])
            if rate != profile["decoder"]["sampleRateHz"] or len(output) != 1:
                raise RuntimeError("Unexpected decoder output")
            wave = np.asarray(output[0], dtype=np.float32)
            peak = float(np.max(np.abs(wave)))
            if not np.isfinite(wave).all() or not 0 < peak:
                raise RuntimeError("Missing or invalid generated signal")
            # Uniform attenuation only, preserving relative dynamics and timing.
            sf.write(output_path / (segment["id"] + ".wav"), wave * min(1.0, .98 / peak),
                     rate, subtype="PCM_16")


if __name__ == "__main__":
    main()
