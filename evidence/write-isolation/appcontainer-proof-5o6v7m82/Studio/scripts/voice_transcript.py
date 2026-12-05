"""Offline speech audit helpers shared by alignment, audition and direction."""

import json
import re
import unicodedata


def tokens(text):
    text = unicodedata.normalize("NFKC", text).replace("’", "'").casefold()
    return re.findall(r"[^\W_]+(?:'[^\W_]+)?", text)


def request_text(path):
    request = json.loads(path.read_text(encoding="utf-8-sig"))
    return " ".join(segment["text"].strip() for segment in request["segments"])


def check_current_request(episode, audit=None):
    if audit is None:
        audit_path = episode / "voice/speech-audit.json"
        audit = json.loads(audit_path.read_text(encoding="utf-8-sig")) if audit_path.is_file() else {}
    request_name = audit.get("requestPath")
    request_path = episode / (request_name or "voice-request.json")
    if not request_path.is_file():
        if request_name:
            raise ValueError("The aligned narration request is missing. Restore it or align the intended request.")
        return
    if not audit:
        raise ValueError("Align the narration against the current request first.")
    if tokens(request_text(request_path)) != tokens(audit["expected"]):
        raise ValueError("The narration script changed since alignment. Review the recording and align the intended passage.")


def recognize(model, voice, rate):
    import numpy as np

    taps = np.arange(-32, 33, dtype=np.float32)
    kernel = np.sinc((14400/rate)*taps) * np.hamming(len(taps))
    filtered = np.convolve(voice, (kernel/kernel.sum()).astype(np.float32), mode="same")
    if rate == 48000:
        downsampled = filtered[::3].copy()
    elif rate == 24000:
        positions = np.arange(round(len(voice)*2/3))*1.5
        downsampled = np.interp(positions, np.arange(len(filtered)), filtered).astype(np.float32)
    else:
        raise ValueError("Speech audit expects 24 kHz or 48 kHz audio")
    segments, _ = model.transcribe(downsampled, language="en", beam_size=5, word_timestamps=True,
                                   condition_on_previous_text=False, vad_filter=True)
    return [{"w": word.word.strip(), "s": word.start, "e": word.end, "probability": word.probability}
            for segment in segments for word in (segment.words or []) if word.word.strip()]
