"""Offline speech audit helpers shared by alignment and audition."""

import re
import unicodedata

import numpy as np


def tokens(text):
    text = unicodedata.normalize("NFKC", text).replace("’", "'").casefold()
    return re.findall(r"[^\W_]+(?:'[^\W_]+)?", text)


def recognize(model, voice, rate):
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
