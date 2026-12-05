"""Record reusable candidate sources and retained evidence without changing a historical manifest."""
import hashlib
import json
import os
from pathlib import Path

root = Path(__file__).resolve().parents[1]
output = root / "assets/verification/reconstruction/release-manifest.json"
ignored = {"node_modules", "out", "render-temp", ".cache", "__pycache__"}
sources = {".py", ".ps1", ".ts", ".tsx", ".mjs", ".cjs", ".md"}
paths = set()
for top in ("AGENTS.md", "SKILL.md", "references", "scripts", "assets", "fixtures"):
    start = root / top
    if start.is_file():
        paths.add(start)
        continue
    for base, dirs, files in os.walk(start, followlinks=False):
        folder = Path(base)
        dirs[:] = [d for d in dirs if d not in ignored
                   and folder / d != root / "assets/voice/runtime/10_Temporary"
                   and not (folder / d).is_junction() and not (folder / d).is_symlink()]
        for name in files:
            path = folder / name
            if path != output and path.suffix not in {".pyc", ".tmp"} and not path.is_symlink():
                paths.add(path)
# Archived fixture exports are addressed by the existing relocation receipt.
relocated = root / "assets/verification/production-handoff-2026-11-22/fixture-relocation.json"
for entry in json.loads(relocated.read_text(encoding="utf-8"))["files"]:
    paths.add(root / entry["to"])

rows = []
for path in sorted(paths, key=lambda p: p.relative_to(root).as_posix()):
    with path.open("rb") as src:
        digest = hashlib.file_digest(src, "sha256").hexdigest()
    rows.append({"path": path.relative_to(root).as_posix(), "sha256": digest,
                 "kind": "source" if path.suffix in sources else "artifacts"})

revision = hashlib.sha256(json.dumps(rows, sort_keys=True).encode()).hexdigest()[:12]
manifest = {"revision": revision, "baseline": "3a60cf89903c", "files": rows,
            "acceptance": {"state": "candidate pending evidence and owner review",
                           "scope": "Reusable source, configuration, assets and retained fixtures. Runtime and model installation checks are separate."}}
output.parent.mkdir(parents=True, exist_ok=True)
temporary = output.with_suffix(".tmp")
temporary.write_text(json.dumps(manifest, indent=2) + chr(10), encoding="utf-8")
temporary.replace(output)
print(json.dumps({"revision": revision, "files": len(rows), "manifest": str(output)}))
