"""Measure quiet gaps and flag detached voiced pulses without editing the audio."""

import numpy as np


def runs(mask):
    return np.flatnonzero(np.diff(np.r_[False, mask, False])).reshape(-1, 2)


def word_context(words, start, end):
    before = next((w["w"] for w in reversed(words) if w["e"] <= start), None)
    after = next((w["w"] for w in words if w["s"] >= end), None)
    overlaps = [w["w"] for w in words if w["s"] < end and w["e"] > start]
    return {"wordBefore": before, "wordAfter": after, "overlappingWords": overlaps}


def click_candidates(audio, rate):
    """Find short, isolated high-frequency transients for listening, including within takes."""
    hop = max(1, round(rate * .001))
    curvature = np.abs(np.diff(audio.astype(float), n=2, prepend=[0., 0.]))
    padded = np.pad(curvature, (0, -len(curvature) % hop))
    peaks = padded.reshape(-1, hop).max(axis=1)
    if len(peaks) < 25:
        return []
    windows = np.lib.stride_tricks.sliding_window_view(np.pad(peaks, (12, 12), mode="edge"), 25)
    surroundings = np.concatenate((windows[:, :10], windows[:, 15:]), axis=1)
    floor = np.quantile(surroundings, .8, axis=1)
    mask = (peaks > .035) & (peaks > 7 * np.maximum(floor, .002))
    found = []
    for start, stop in runs(mask):
        if stop - start <= 3:
            index = int(start + np.argmax(peaks[start:stop]))
            sample = index * hop + int(np.argmax(curvature[index*hop:(index+1)*hop]))
            found.append(round(sample / rate, 5))
    return found


def inspect_pacing(audio, rate, words, settings, receipt=None, request=None):
    # The same 5 ms RMS measurement used to diagnose the Whale Fall pause.
    hop = round(rate * .005)
    step = hop / rate
    blocks = np.pad(audio, (0, -len(audio) % hop)).reshape(-1, hop)
    rms = np.sqrt(np.mean(blocks**2, axis=1))
    quiet_db = settings["quietThresholdDbfs"]
    threshold = settings["reviewGapMs"]
    active = runs(rms >= 10**(quiet_db / 20))
    quiet = [(int(left[1])*step, int(right[0])*step) for left, right in zip(active, active[1:])]
    duration_ms = lambda t: round(1000 * t)
    joins = []
    placements = receipt.get("placements", []) if receipt else []
    for i, (left, right) in enumerate(zip(placements, placements[1:])):
        end, start = left["endSample"] / rate, right["startSample"] / rate
        boundary = (end + start) / 2
        nearby = next(((a, b) for a, b in quiet if a <= boundary < b), None)
        segment = request["segments"][i]
        joins.append({"afterSegment": left["id"], "beforeSegment": right["id"],
                      "joinSeconds": round(boundary, 4), "requestedPauseMs": segment.get("pauseAfterMs", 0),
                      "insertedSilenceMs": duration_ms(start-end),
                      "measuredQuietMs": duration_ms(nearby[1]-nearby[0]) if nearby else 0,
                      "reason": segment.get("pauseReason")})
    flags = []
    for a, b in quiet:
        length = duration_ms(b-a)
        if length >= threshold:
            joins_in_gap = [row for row in joins if a <= row["joinSeconds"] < b]
            flags.append({"startSeconds": round(a, 4), "endSeconds": round(b, 4), "quietMs": length,
                          "type": "join" if joins_in_gap else "withinTake", "joins": joins_in_gap,
                          **word_context(words, a, b)})
    pulses = []
    for i, (left, right) in enumerate(active):
        if i == 0 or i == len(active)-1 or not 4 <= right-left <= 22:
            continue
        if min(left-active[i-1, 1], active[i+1, 0]-right)*step < .020 or rms[left:right].max() < .01:
            continue
        frame = audio[left*hop:right*hop]
        power = np.abs(np.fft.rfft(frame * np.hanning(len(frame)), n=max(4096, len(frame))))**2
        hz = np.fft.rfftfreq(max(4096, len(frame)), 1/rate)
        ratio = float(power[(hz >= 80) & (hz <= 360)].sum() / max(power.sum(), 1e-15))
        if ratio >= .60:
            a, b = left*step, right*step
            pulses.append({"startSeconds": round(a, 4), "endSeconds": round(b, 4),
                           "peakRmsDbfs": round(float(20*np.log10(rms[left:right].max())), 2),
                           **word_context(words, a, b)})
    clicks = [{"seconds": t, **word_context(words, t-.003, t+.003),
               "nearestJoinMs": min((round(1000*abs(t-j["joinSeconds"])) for j in joins), default=None)}
              for t in click_candidates(audio, rate)]
    return {"clickCandidatesForListening": clicks, "quietThresholdDbfs": quiet_db, "reviewGapMs": threshold,
            "longestInternalQuietMs": max((duration_ms(b-a) for a, b in quiet), default=0),
            "leadingQuietMs": duration_ms(int(active[0, 0])*step) if len(active) else None,
            "trailingQuietMs": max(0, duration_ms(len(audio)/rate-int(active[-1, 1])*step)) if len(active) else None,
            "editorialEndHoldMs": duration_ms(receipt.get("endHoldSamples", 0)/rate) if receipt else None,
            "joins": joins, "quietGapsForReview": flags, "voicedPulsesForReview": pulses}
