"""Build ASS phrase captions from the final placed narration."""
import argparse
import hashlib
import json
import math
import re
from pathlib import Path


PRESET = Path(__file__).resolve().parents[1] / "assets/captions/vertical-shorts.ass"
ANCHOR = r"{\pos(540,1248)}"
WORD = re.compile(r"[\w]+(?:['’][\w]+)*", re.UNICODE)
BAD_END = {"a", "an", "the", "of", "to", "in", "on", "at", "and", "or", "with", "from", "its", "their"}
BAD_START = {"of", "and", "or"}


def key(text):
    return text.replace("’", "'").casefold()


def matched_spans(tokens, observed):
    """Map the studio's known recognizer spellings to the production script."""
    index = 0
    spans = []
    for token in tokens:
        if index >= len(observed):
            raise ValueError(f"Missing timing for {token!r}")
        actual, start, end = observed[index]
        wanted = key(token)
        if wanted == "seafloor" and [w[0] for w in observed[index:index + 2]] == ["sea", "floor"]:
            end = observed[index + 1][2]
            index += 1
        elif wanted != actual and (wanted, actual) != ("osedax", "ocedax"):
            raise ValueError(f"Review word {index + 1}: expected {token!r}, heard {actual!r}")
        spans.append((start, end))
        index += 1
    if index != len(observed):
        raise ValueError("The alignment contains extra words")
    return spans


def partition(words):
    """Choose readable phrase breaks with the source preset's 34-character and seven-word caps."""
    options = [(math.inf, []) for _ in range(len(words) + 1)]
    options[-1] = (0, [])
    for i in range(len(words) - 1, -1, -1):
        for j in range(i + 1, min(i + 7, len(words)) + 1):
            text = " ".join(words[i:j])
            if len(text) > 34:
                break
            cost = 6 + (34 - len(text)) ** 2 * .012
            if j - i == 1 and len(words) > 1:
                cost += 27
            if j < len(words):
                if key(words[j - 1].strip(",.;:!?")) in BAD_END:
                    cost += 11
                if key(words[j].strip(",.;:!?")) in BAD_START:
                    cost += 3
                if words[j - 1].endswith((",", ";", ":")):
                    cost -= 4
            rest_cost, rest = options[j]
            candidate = cost + rest_cost
            if candidate < options[i][0]:
                options[i] = (candidate, [(i, j)] + rest)
    if not math.isfinite(options[0][0]):
        raise ValueError(f"Cannot fit the 34-character preset: {' '.join(words)}")
    return options[0][1]


def stamp(value):
    ticks = round(value * 100)
    return f"{ticks // 360000}:{ticks // 6000 % 60:02}:{ticks // 100 % 60:02}.{ticks % 100:02}"


def build(episode, output, breaks):
    read = lambda p: json.loads((episode / p).read_text(encoding="utf-8-sig"))
    request = read("voice-request.json")
    text = " ".join(segment["text"] for segment in request["segments"])
    audit = read("voice/speech-audit.json")
    with (episode / "voice/voice.wav").open("rb") as audio:
        if hashlib.file_digest(audio, "sha256").hexdigest() != audit["sourceSha256"]:
            raise ValueError("The word timings belong to a different narration edit")
    if not audit["validTimes"] or audit["expected"] != text:
        raise ValueError("Review the speech audit before making captions")
    if any(symbol in text for symbol in "{}\\"):
        raise ValueError("Caption text contains ASS control characters")
    words = text.split()
    tokens = [WORD.findall(word) for word in words]
    if any(not items or (len(items) > 1 and "-".join(items) not in word)
           for word, items in zip(words, tokens)):
        raise ValueError("Resolve punctuation inside compound tokens before timing")
    observed = [
        (key(token), item["s"], item["e"])
        for item in audit["words"]
        for token in WORD.findall(item["w"])
    ]
    token_spans = iter(matched_spans([token for items in tokens for token in items], observed))
    spans = []
    for items in tokens:
        pieces = [next(token_spans) for _ in items]
        spans.append((pieces[0][0], pieces[-1][1]))
    boundaries = sorted({n for n, word in enumerate(words, 1) if word.endswith((".", "?", "!"))}
                        | set(breaks) | {len(words)})
    if any(n <= 0 or n > len(words) for n in boundaries):
        raise ValueError("Caption break lies outside narration")
    groups = []
    first = 0
    for end in boundaries:
        groups.extend((first + i, first + j) for i, j in partition(words[first:end]))
        first = end
    end_of_film = read("src/timing.json")["total"] / 30
    cues = []
    for k, (start, stop) in enumerate(groups):
        onset = spans[start][0]
        end = min(end_of_film, spans[stop - 1][1] + (.07 if k + 1 < len(groups) else .18))
        if k + 1 < len(groups):
            end = min(spans[groups[k + 1][0]][0], max(end, onset + .2))
        if stamp(end) <= stamp(onset):
            raise ValueError(f"Caption has no display time: {' '.join(words[start:stop])}")
        cues.append(f"Dialogue: 0,{stamp(onset)},{stamp(end)},Default,,0,0,0,,{ANCHOR}"
                    + " ".join(words[start:stop]))
    output.write_text(PRESET.read_text(encoding="utf-8").rstrip() + "\n" + "\n".join(cues) + "\n",
                      encoding="utf-8")
    print(f"{len(cues)} checked cues covering {len(words)} words in {output}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("episode", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--break-after", type=int, action="append", default=[])
    args = parser.parse_args()
    build(args.episode, args.output, args.break_after)
