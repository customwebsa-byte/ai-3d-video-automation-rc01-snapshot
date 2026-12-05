"""Create an independent directed episode from the locked starter (never overwrite)."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil

def create(root, destination, composition_id):
    root, destination = root.resolve(), destination.resolve()
    if not re.fullmatch(r"[A-Za-z][A-Za-z0-9-]*", composition_id) or composition_id == "BridgeShort":
        raise ValueError("Choose an episode ID beginning with a letter, distinct from BridgeShort")
    if destination.exists():
        raise ValueError("Episode destination already exists; choose a fresh directory")
    queue = root / "projects"
    if queue.resolve() != queue or destination.parent != queue:
        raise ValueError("Create an episode directly inside the Studio projects folder")
    shutil.copytree(root / "assets/remotion-starter", destination,
                    ignore=shutil.ignore_patterns("node_modules", "out", "render-temp", ".remotion", ".cache", "__pycache__"))
    config = destination / "src/episode.json"
    data = json.loads(config.read_text(encoding="utf-8")); data["id"] = composition_id
    data["productionProfile"] = "story-short-v1"
    layout_files = ["src/studio/episode-set.ts", "src/studio/set-layout.ts", "src/studio/EpisodeScene.tsx"]
    data["layoutExampleHashes"] = {
        name: hashlib.sha256((destination / name).read_bytes()).hexdigest() for name in layout_files
    }
    config.write_text(json.dumps(data, indent=2)+"\n", encoding="utf-8")
    shutil.copy2(destination / "direction.story.example.json", destination / "direction.json")
    brief = (destination / "DIRECTING.md").read_text(encoding="utf-8")
    (destination / "SCRIPT.md").write_text("# " + composition_id + "\n\n" + brief, encoding="utf-8")
    print(json.dumps({"episode": str(destination), "composition": composition_id,
                      "next": ["npm.cmd run typecheck", "npx.cmd --no-install remotion compositions src/index.ts",
                               "Read SCRIPT.md, author the topic set in src/studio/episode-set.ts, align voice, then run lock-direction.py from the KB root",
                               "Pass src/direction.json with --props to the episode composition"]}, indent=2))

if __name__ == "__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("destination", type=Path);p.add_argument("--id",required=True)
    p.add_argument("--root",type=Path,default=Path(__file__).resolve().parents[1]);a=p.parse_args()
    create(a.root,a.destination,a.id)
