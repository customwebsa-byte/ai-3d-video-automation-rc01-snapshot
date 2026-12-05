"""Assemble selected speech takes at 48 kHz and apply optional narration mastering."""

import hashlib
import json
import math
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, lfilter, resample_poly, sosfilt

RATE = 48000
GUARD = round(.012 * RATE)
FADE = round(.004 * RATE)


def sha(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def samples(ms):
    return round(ms * RATE / 1000)


def read_take(info):
    file = Path(info["file"])
    if sha(file) != info["sha256"]:
        raise ValueError(f"Take failed its audio hash check: {file}")
    audio, rate = sf.read(file, dtype="float64")
    if (rate != info["sampleRate"] or len(audio) != info["frames"] or audio.ndim != 1
            or rate not in (24000, RATE) or not np.isfinite(audio).all()):
        raise ValueError(f"Invalid mono speech take: {file}")
    return audio if rate == RATE else resample_poly(audio, 2, 1)


def prepare(audio, trim):
    if not trim:
        return audio, 0, 0, (0, len(audio))
    # A low threshold and guard margins protect quiet consonants and real breaths.
    hop = samples(5)
    blocks = np.pad(audio, (0, -len(audio) % hop)).reshape(-1, hop)
    activity = np.flatnonzero(np.sqrt(np.mean(blocks**2, axis=1)) >= 10**(-54/20))
    if not len(activity):
        raise ValueError("Speech take has no measurable activity")
    first = int(activity[0]) * hop
    last = min(len(audio), (int(activity[-1]) + 1) * hop)
    start, end = max(0, first-GUARD), min(len(audio), last+GUARD)
    # Only fade inside the guard margin, never active audio.
    cut = audio[start:end].copy()
    for edge, guard in ((cut, first-start), (cut[::-1], end-last)):
        fade = min(FADE, guard)
        if fade:
            edge[:fade] *= np.linspace(0, 1, fade)
    return cut, first-start, end-last, (start, end)


def assemble(job):
    pieces = []
    placed = []
    cursor = 0
    previous_tail = 0
    request = job["request"]
    segments = request["segments"]
    for index, (segment, info) in enumerate(zip(segments, job["takes"], strict=True)):
        audio = read_take(info)
        clip, lead, tail, (start, end) = prepare(audio, len(segments) > 1)
        gap = 0
        if index:
            intended = samples(segments[index-1]["pauseAfterMs"])
            gap = max(0, intended-previous_tail-lead)
        pieces.extend((np.zeros(gap), clip))
        placed.append({
            **info, "id": segment["id"], "seed": segment["takeSeed"],
            "sourceStartSampleAt48k": start, "sourceEndSampleAt48k": end,
            "startSample": cursor+gap, "endSample": cursor+gap+len(clip),
            "activityStartSample": cursor+gap+lead, "activityEndSample": cursor+gap+len(clip)-tail,
            "measuredGapBeforeMs": (gap+previous_tail+lead)*1000/RATE if index else None,
        })
        cursor += gap+len(clip)
        previous_tail = tail
    if cursor > math.floor(request["maxAudioSeconds"]*RATE):
        raise ValueError(f"Assembled narration lasts {cursor/RATE:.3f}s. Select shorter takes or edit the script.")
    # Reserve the missing release after the last active block. A single untrimmed
    # take can already contain its own room. Keep deliberate exact durations.
    room = samples(request.get("endingRoomMs", 0))
    if room and len(segments) == 1:
        _, _, guard, (_, end) = prepare(clip, True)
        previous_tail = len(clip) - end + guard
    minimum_hold = max(0, room - previous_tail)
    end_hold = minimum_hold
    if "outputSeconds" in request:
        target = math.floor(request["outputSeconds"]*RATE + .5)
        end_hold = target - cursor
        if end_hold < minimum_hold:
            raise ValueError("Exact output leaves too little room for the closing release; shorten the read or extend the output")
    elif cursor + end_hold > math.floor(request["maxAudioSeconds"] * RATE):
        raise ValueError("Reserve the requested closing release inside the duration budget; shorten the read")
    if end_hold < 0:
        raise ValueError("The selected performance exceeds the requested output length")
    return np.concatenate([*pieces, np.zeros(end_hold)]), placed, end_hold


def eq(audio, hz, db, shelf=False):
    # RBJ biquad for one broad presence/mud band or a gentle high shelf.
    a = 10**(db/40)
    w = 2*np.pi*hz/RATE
    c = np.cos(w)
    if shelf:
        beta = np.sqrt(2*a)*np.sin(w)
        b = a*np.array([a+1+(a-1)*c+beta, -2*(a-1+(a+1)*c), a+1+(a-1)*c-beta])
        d = [a+1-(a-1)*c+beta, 2*(a-1-(a+1)*c), a+1-(a-1)*c-beta]
    else:
        alpha = np.sin(w)/2
        b = [1+alpha*a, -2*c, 1-alpha*a]
        d = [1+alpha/a, -2*c, 1-alpha/a]
    return lfilter(b, d, audio)


def rms_envelope(audio, ms):
    return np.sqrt(np.maximum(1e-12, uniform_filter1d(audio**2, samples(ms))))


def master(audio, settings):
    signal = audio.copy()
    if settings.get("highPassHz"):
        signal = sosfilt(butter(2, settings["highPassHz"], fs=RATE, btype="highpass", output="sos"), signal)
    for key, hz, sign, shelf in (("mudCutDb", 330, -1, False), ("presenceDb", 3900, 1, False),
                                  ("airDb", 9300, 1, True)):
        if settings.get(key):
            signal = eq(signal, hz, sign * settings[key], shelf)
    reduction = {}
    if settings.get("compression"):
        envelope = 20*np.log10(rms_envelope(signal, 24))
        active = envelope[envelope > -42]
        if len(active):
            threshold = float(np.percentile(active, 75)-1)
            gain_db = -np.minimum(4, np.maximum(0, (envelope-threshold)*(1-1/2.3)))
            gain_db = uniform_filter1d(gain_db, samples(48))
            signal *= 10**(gain_db/20)
            reduction["compressionMaxDb"] = float(-np.min(gain_db))
    if settings.get("deEss"):
        band = sosfilt(butter(2, [5000, 9000], fs=RATE, btype="bandpass", output="sos"), signal)
        band_rms = rms_envelope(band, 12)
        ratio = band_rms/np.maximum(rms_envelope(signal, 12), .003)
        gain_db = -np.clip((ratio-.40)*8, 0, 3) * (band_rms > .008)
        gain_db = uniform_filter1d(gain_db, samples(20))
        signal += band*(10**(gain_db/20)-1)
        reduction["deEssBandMaxDb"] = float(-np.min(gain_db))
    # Keep peaks below the chosen ceiling by uniform attenuation. A dry take
    # retains its dynamics, and the final stereo mix has its own loudness target.
    true_peak = float(np.max(np.abs(resample_poly(signal, 4, 1))))
    ceiling_db = settings.get("ceilingDb", -1.5)
    gain = min(1, 10**(ceiling_db/20)/max(true_peak, 1e-12))
    return gain*signal, {**reduction, "peakSafetyGainDb": float(20*np.log10(gain))}


def main():
    job_path, out = map(Path, sys.argv[1:])
    job = json.loads(job_path.read_text(encoding="utf-8"))
    signal, placed, hold = assemble(job)
    sf.write(out / "premaster.wav", signal, RATE, subtype="FLOAT")
    mastered, measurements = master(signal, job["request"].get("master", {}))
    sf.write(out / "voice.wav", mastered, RATE, subtype="PCM_16")
    receipt = {"sampleRate": RATE, "frames": len(mastered), "endHoldSamples": hold,
               "placements": placed, "masterMeasurements": measurements,
               "premasterSha256": sha(out / "premaster.wav"), "audioSha256": sha(out / "voice.wav")}
    (out / "edit.json").write_text(json.dumps(receipt, indent=2)+"\n", encoding="utf-8")


if __name__ == "__main__":
    main()
