"""Restore the manifest-covered Studio files into a fresh directory."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import zipfile


def member(root, name):
    path = (root / name).resolve()
    if not path.is_relative_to(root):
        raise ValueError(f"Path leaves the selected directory: {name}")
    return path


def copy_verified(destination, row, stream):
    with stream as source:
        target = member(destination, row["path"])
        target.parent.mkdir(parents=True, exist_ok=True)
        with target.open("xb") as output:
            shutil.copyfileobj(source, output, length=1024*1024)
    with target.open("rb") as recovered:
        if hashlib.file_digest(recovered, "sha256").hexdigest() != row["sha256"]:
            raise ValueError(f"Recovered content differs: {target}")


def restore_history(baseline, destination):
    # The camera regression loads its historical source directly from this archive.
    archive = "archives/c7c9ca5eb670"
    manifest_name = "assets/verification/2026-11-22/release-manifest.json"
    source = member(baseline, archive)
    archived = member(destination, archive)
    manifest_bytes = member(source, manifest_name).read_bytes()
    if hashlib.sha256(manifest_bytes).hexdigest() != "52c6519716467156ed2aa254f8e63840879cb817509d9ddf7790d644d70cdd7d":
        raise ValueError("The historical manifest differs from the verified baseline")
    manifest = json.loads(manifest_bytes)
    archived.mkdir(exist_ok=False, parents=True)
    for row in manifest["files"]:
        copy_verified(archived, row, member(source, row["path"]).open("rb"))
    receipt = member(archived, manifest_name)
    receipt.parent.mkdir(parents=True, exist_ok=True)
    receipt.write_bytes(manifest_bytes)
    return {"revision": manifest["revision"], "files": len(manifest["files"])}


def restore(baseline, bundle, destination):
    manifest_name = "assets/verification/reconstruction/release-manifest.json"
    baseline = baseline.resolve(strict=True)
    destination = destination.resolve()
    if destination.is_relative_to(baseline):
        raise ValueError("Choose a fresh directory outside the baseline")
    with zipfile.ZipFile(bundle) as package:
        manifest_bytes = package.read(manifest_name)
        manifest = json.loads(manifest_bytes)
        fingerprint = hashlib.sha256(json.dumps(manifest["files"], sort_keys=True).encode()).hexdigest()[:12]
        if fingerprint != manifest["revision"]:
            raise ValueError("The manifest revision and file list disagree")
        destination.mkdir(exist_ok=False, parents=True)
        packed = set(package.namelist())
        from_bundle = 0
        for row in manifest["files"]:
            name = row["path"]
            stream = package.open(name) if name in packed else member(baseline, name).open("rb")
            copy_verified(destination, row, stream)
            from_bundle += int(name in packed)
        receipt = member(destination, manifest_name)
        receipt.parent.mkdir(parents=True, exist_ok=True)
        receipt.write_bytes(manifest_bytes)
    return {"revision": fingerprint, "restored": len(manifest["files"]), "fromBundle": from_bundle,
            "fromBaseline": len(manifest["files"]) - from_bundle, "destination": str(destination),
            "historical": restore_history(baseline, destination)}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("baseline", "bundle", "destination"):
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    print(json.dumps(restore(args.baseline, args.bundle, args.destination), indent=2))
