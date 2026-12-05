"""Exercise manual queue cleanup in a new, isolated copy of the current production entry."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import stat
import subprocess
import sys


def digest(path):
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


def protected_files(stage):
    return {p.relative_to(stage).as_posix(): digest(p) for name in
            ("assets", "scripts", "exports", "references", "AGENTS.md", "SKILL.md")
            for p in ([stage / name] if (stage / name).is_file() else (stage / name).rglob("*"))
            if p.is_file()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--destination", type=Path, required=True)
    parser.add_argument("--verified-export", type=Path, required=True)
    args = parser.parse_args()
    root, stage = args.root.resolve(), args.destination.resolve()
    if stage.is_relative_to(root) or stage.exists():
        raise ValueError("Choose a fresh staging folder outside the installation")
    video = args.verified_export.resolve(strict=True)
    receipt = video.with_suffix(".export-qa.json")
    if video.parent != (root / "exports").resolve() or digest(video) != json.loads(receipt.read_text())["artifactSha256"]:
        raise ValueError("Choose a verified durable export with its matching receipt")
    stage.mkdir(parents=True)
    queue = stage / "projects"
    queue.mkdir()
    for name in ("AGENTS.md", "SKILL.md", "scripts/create-episode.py", "references/production.md",
                 "references/audio-direction.md", "references/fast-narration-tutorial.md"):
        target = stage / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(root / name, target)
    ignore = shutil.ignore_patterns("node_modules", "out", "render-temp", ".cache", ".remotion", "__pycache__")
    shutil.copytree(root / "assets/remotion-starter", stage / "assets/remotion-starter", ignore=ignore)
    shutil.copytree(root / "assets/audio", stage / "assets/audio")
    (stage / "exports").mkdir()
    for source in (receipt, video):
        shutil.copy2(source, stage / "exports" / source.name)
    before = protected_files(stage)
    episode = queue / "queue-check"
    command = [sys.executable, "-B", str(stage / "scripts/create-episode.py"), str(episode), "--id", "QueueCheck"]
    subprocess.run(command, check=True, capture_output=True)
    if json.loads((episode / "src/episode.json").read_text())["id"] != "QueueCheck":
        raise RuntimeError("Episode initialization failed")
    if queue.resolve() != stage / "projects" or episode.resolve() != stage / "projects/queue-check":
        raise ValueError("Staging queue changed its physical location")
    for directory, children, files in os.walk(episode, followlinks=False):
        for name in children + files:
            path = Path(directory) / name
            if path.is_symlink() or getattr(path.lstat(), "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT:
                raise ValueError("Unexpected reparse point in the disposable test")
    shutil.rmtree(episode)
    after = protected_files(stage)
    if list(queue.iterdir()) or before != after:
        raise RuntimeError("Queue cleanup affected durable files")
    print(json.dumps({"stage": str(stage), "createdAndCleared": True, "protectedFileCount": len(before),
                      "exportSha256": digest(stage / "exports" / video.name), "protectedHashesMatch": True,
                      "scope": "Staged manual cleanup of a generated episode, current starter, audio library and actual verified export."}, indent=2))


if __name__ == "__main__":
    main()
