"""Prepare synchronized audio auditions and a phone-size contact sheet of an encoded episode."""
import argparse
import hashlib
import json
import io
from fractions import Fraction
import math
import tempfile
import os
from pathlib import Path
import shutil
import subprocess

import numpy as np
from PIL import Image, ImageDraw
import soundfile as sf

import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from voice_quality import click_candidates
from episode_scope import managed_episode, output_in


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("episode", type=Path)
    parser.add_argument("video", type=Path, help="Path to the exact encoded MP4")
    parser.add_argument("output", type=Path, help="New directory for this review")
    parser.add_argument("--at", type=float, action="append", default=[], help="Extra listening time in seconds")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    episode = managed_episode(root, args.episode)
    output = output_in(episode, args.output)
    if output.exists():
        raise ValueError("Choose a fresh output directory for this review")
    voice_dir = episode / "voice"
    receipt = json.loads((voice_dir / "narration.json").read_text(encoding="utf-8"))
    if digest(voice_dir / "voice.wav") != receipt["audioSha256"] or digest(voice_dir / "premaster.wav") != receipt["premasterSha256"]:
        raise ValueError("Select the dry voice and premaster that match this placement receipt")
    bundled = root / "assets/remotion-starter/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe"
    ffmpeg = str(bundled) if bundled.is_file() else shutil.which("ffmpeg")
    if not ffmpeg:
        raise ValueError("Install the starter dependencies or make ffmpeg available")
    def decode(*args, seek=None):
        prefix = [] if seek is None else ["-ss", str(seek)]
        return subprocess.check_output([ffmpeg, "-v", "error", *prefix, "-i", str(video), *args])
    video = args.video.resolve(strict=True)
    dry, rate = sf.read(voice_dir / "voice.wav")
    pre, rate_pre = sf.read(voice_dir / "premaster.wav")
    if rate != 48000 or rate_pre != rate or len(dry) != len(pre):
        raise ValueError("Auditions require aligned 48 kHz narration stems")
    mixed, _ = sf.read(io.BytesIO(decode("-vn", "-ac", "1", "-ar", str(rate), "-c:a", "pcm_s24le", "-f", "wav", "-")))
    video_sha = digest(video)
    export_receipt = video.with_suffix(".export-qa.json")
    picture_seconds = min(len(mixed), len(dry)) / rate
    end_frame_time = None
    if export_receipt.is_file():
        delivery = json.loads(export_receipt.read_text(encoding="utf-8"))
        if delivery.get("artifactSha256") != video_sha:
            raise ValueError("The selected MP4 differs from its export receipt")
        if len(mixed) != round(delivery["decodedAudioSeconds"] * rate):
            raise ValueError("Decoded soundtrack length differs from its export receipt")
        metadata = delivery["video"]
        fps = Fraction(metadata["r_frame_rate"])
        frames = int(metadata["nb_read_packets"])
        picture_seconds = float(frames / fps)
        # Seek just before the final frame's timestamp so FFmpeg includes that frame.
        end_frame_time = max(0, float((frames - 1) / fps) - 0.000001)
    elif abs(len(mixed)-len(dry)) > rate * .15:
        raise ValueError("Use the verified export and receipt to review a picture or music release after narration")
    placements = receipt["placements"]
    points = [(p["id"], p["startSample"]/rate) for p in placements[1:]]
    clicks = click_candidates(dry, rate)
    # Screen the whole read. Rank listening work by location, leaving all candidates in the receipt.
    combined = sorted(set(clicks + args.at))
    for t in combined:
        if not 0 <= t < len(dry)/rate:
            raise ValueError(f"Listening position outside narration: {t}")
        if any(abs(t-q) < .45 for _, q in points):
            continue
        points.append((f"at-{t:.3f}", t))
    points.append(("ending", len(dry)/rate))
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as work:
        staged = Path(work)/"review"
        staged.mkdir()
        reviews = []
        for i,(name,t) in enumerate(points):
            lo = max(0, int((t-(4 if name=="ending" else .85))*rate))
            hi = min(len(dry), int((t+.85)*rate))
            filename = f"listen-{i+1:02d}.wav"
            # Sequential A/B/C with short gaps, identical gain and source time.
            gap = np.zeros(rate//3)
            sf.write(staged / filename, np.concatenate((pre[lo:hi], gap, dry[lo:hi], gap, mixed[lo:hi])), rate, subtype="FLOAT")
            reviews.append(dict(file=filename, cue=name, at=t, start=lo/rate, end=hi/rate))
        if picture_seconds - len(dry)/rate > .15:
            tail_start = len(dry)
            tail_end = min(round(picture_seconds * rate), len(mixed))
            if tail_end > tail_start:
                filename = "listen-release.wav"
                sf.write(staged/filename, mixed[tail_start:tail_end], rate, subtype="FLOAT")
                reviews.append(dict(file=filename, cue="post-narration encoded release", at=tail_start/rate,
                                    start=tail_start/rate, end=tail_end/rate))
        frame_times = list(range(0, math.ceil(picture_seconds), 2))
        if end_frame_time is not None and end_frame_time > frame_times[-1]:
            frame_times.append(end_frame_time)
        sheet = Image.new("RGB", (135*6, 262*((len(frame_times)+5)//6)), "white")
        draw = ImageDraw.Draw(sheet)
        for i, t in enumerate(frame_times):
            data = decode("-an", "-frames:v", "1", "-vf", "scale=135:240", "-c:v", "png", "-f", "image2pipe", "-", seek=t)
            x,y=i%6*135,i//6*262
            sheet.paste(Image.open(io.BytesIO(data)), (x,y))
            draw.text((x+5,y+241),f"{t:g}s",fill="black")
        sheet.save(staged / "picture.jpg", quality=90)
        report = dict(videoSha256=video_sha, voiceSha256=receipt["audioSha256"], clickCandidatesSeconds=clicks,
                      listeningOrder=["premaster", "dry mastered voice", "encoded mono fold-down"],
                      review=reviews, samplesEverySeconds=2, listeningPerformed=False)
        (staged / "review.json").write_text(json.dumps(report, indent=2)+"\n", encoding="utf-8")
        os.rename(staged, output)
    print(f"{len(frame_times)} frames sampled, {len(reviews)} listening windows, {len(clicks)} candidate transients")


if __name__ == "__main__":
    main()
