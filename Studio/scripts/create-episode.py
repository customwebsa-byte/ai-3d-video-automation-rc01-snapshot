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
    starter = root / "assets/remotion-starter"
    ignore_workspace_files = shutil.ignore_patterns(
        "node_modules", "out", "render-temp", ".remotion", ".cache", "__pycache__",
        "DIRECTING.md", "direction.example.json", "direction.story.example.json",
    )

    def ignore_starter_examples(folder, names):
        ignored = set(ignore_workspace_files(folder, names))
        if Path(folder) == starter:
            # The Studio mixer loads its pinned audio code from the shared starter.
            ignored.add("audio")
        return ignored

    shutil.copytree(starter, destination, ignore=ignore_starter_examples)
    (destination / "audio").mkdir()
    config = destination / "src/episode.json"
    data = json.loads(config.read_text(encoding="utf-8")); data["id"] = composition_id
    data["productionProfile"] = "story-short-v1"
    layout_files = ["src/studio/episode-set.ts", "src/studio/set-layout.ts", "src/studio/EpisodeScene.tsx"]
    data["layoutExampleHashes"] = {
        name: hashlib.sha256((destination / name).read_bytes()).hexdigest() for name in layout_files
    }
    config.write_text(json.dumps(data, indent=2)+"\n", encoding="utf-8")
    plan = {"topic": "", "fps": 30, "cameraMode": "inspection-v2", "events": {}, "beats": [],
            "actions": [], "audio": {"cues": [], "music": []}}
    (destination / "direction.json").write_text(json.dumps(plan, indent=2)+"\n", encoding="utf-8")
    brief = (starter / "DIRECTING.md").read_text(encoding="utf-8")
    (destination / "SCRIPT.md").write_text("# " + composition_id + "\n\n" + brief, encoding="utf-8")
    print(json.dumps({"episode": str(destination), "composition": composition_id,
                      "next": ["Open SCRIPT.md and plan the story and its visual changes",
                               "Author the episode's direction.json and src/studio/episode-set.ts",
                               "Use the Studio workflow to align the voice, lock, render and review"]}, indent=2))

if __name__ == "__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("destination", type=Path);p.add_argument("--id",required=True)
    p.add_argument("--root",type=Path,default=Path(__file__).resolve().parents[1]);a=p.parse_args()
    create(a.root,a.destination,a.id)
