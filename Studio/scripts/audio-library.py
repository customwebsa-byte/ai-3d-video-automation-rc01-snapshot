"""Import, inspect, search and promote reusable audio with explicit provenance."""
import argparse
from contextlib import contextmanager
from datetime import date
import hashlib
import json
from math import gcd
import os
from pathlib import Path
import re
import shutil
import sys
import tempfile
from urllib.parse import urlparse
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
LIBRARY = ROOT / "assets/audio"
PROVIDERS = {"opengameart.org", "kenney.nl", "freesound.org", "sonniss.com", "pixabay.com"}
FIELDS = ("provider", "creator", "sourceUrl", "license", "licenseVerifiedOn",
          "commercialUse", "attribution", "redistributionRestrictions", "usageConditions",
          "category", "tags", "description", "perspective")


def read(path, default=None):
    return json.loads(path.read_text(encoding="utf-8-sig")) if path.exists() else default


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    handle, name = tempfile.mkstemp(dir=path.parent, suffix=".json.tmp")
    try:
        with os.fdopen(handle, "w", encoding="utf-8") as stream:
            json.dump(value, stream, indent=2, ensure_ascii=False)
            stream.write("\n")
        os.replace(name, path)
    finally:
        if os.path.exists(name):
            os.unlink(name)


@contextmanager
def lock():
    LIBRARY.mkdir(parents=True, exist_ok=True)
    path = LIBRARY / ".registry.lock"
    try:
        handle = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
    except FileExistsError:
        raise RuntimeError("Audio registry is busy; retry after the active operation completes")
    try:
        os.write(handle, str(os.getpid()).encode())
        yield
    finally:
        os.close(handle)
        path.unlink()


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def register_wave(staged, target, registry_path, registry, item):
    """Publish a complete WAV and preserve an earlier file on failed registration."""
    new_file = not target.exists()
    if new_file:
        os.replace(staged, target)
    elif not target.is_file() or digest(target) != item["sha256"]:
        raise ValueError(f"Existing audio differs from the recording being registered: {target.name}")
    registry[item["id"]] = item
    try:
        write(registry_path, registry)
    except Exception:
        if new_file:
            target.unlink()
        raise


def fetch(url, target):
    parsed = urlparse(url)
    if parsed.scheme != "https" or parsed.hostname not in PROVIDERS:
        raise ValueError("Use an approved HTTPS provider or import a licensed local file")
    with urlopen(url, timeout=40) as response:
        final = urlparse(response.url)
        if final.scheme != "https" or final.hostname not in PROVIDERS:
            raise ValueError("Download redirected outside approved providers")
        with target.open("wb") as stream:
            size = 0
            while chunk := response.read(1024 * 1024):
                size += len(chunk)
                if size > 128 * 1024 * 1024:
                    raise ValueError("Audio exceeds 128 MiB; inspect and import locally")
                stream.write(chunk)


def ingest(source, metadata):
    import numpy as np
    import soundfile as sf
    from scipy.signal import resample_poly

    missing = [key for key in FIELDS if key not in metadata]
    if missing or metadata["commercialUse"] is not True:
        raise ValueError(f"Verify commercial rights and metadata before import; missing {missing}")
    if not isinstance(metadata["tags"], list):
        raise ValueError("tags must be a list")
    LIBRARY.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=LIBRARY) as scratch:
        raw = Path(scratch) / "source"
        if source.startswith("https://"):
            fetch(source, raw)
        else:
            shutil.copyfile(source, raw)
        original_sha = digest(raw)
        samples, rate = sf.read(raw, dtype="float64", always_2d=True)
        if samples.shape[1] not in (1, 2) or not len(samples) or not np.isfinite(samples).all():
            raise ValueError("Expected finite mono or stereo audio")
        if np.max(np.abs(samples)) <= 0:
            raise ValueError("Silent asset")
        divisor = gcd(rate, 48000)
        if rate != 48000:
            samples = resample_poly(samples, 48000 // divisor, rate // divisor, axis=0)
        if np.max(np.abs(samples)) >= 1:
            raise ValueError("Conversion reaches full scale; inspect source headroom")
        converted = Path(scratch) / "audio.wav"
        sf.write(converted, samples, 48000, subtype="PCM_24")
        sha = digest(converted)
        asset_id = "audio-" + sha[:20]
        with lock():
            candidates = read(LIBRARY / "candidates.json", {})
            approved = read(LIBRARY / "registry.json", {})
            for existing in (*candidates.values(), *approved.values()):
                if sha == existing["sha256"]:
                    print(json.dumps({"duplicate": existing["id"]}))
                    return existing["id"]
            target = LIBRARY / "candidates" / (asset_id + ".wav")
            target.parent.mkdir(exist_ok=True)
            item = {**metadata, "id": asset_id, "status": "candidate", "path": target.relative_to(ROOT).as_posix(),
                    "sha256": sha, "originalSha256": original_sha,
                    "originalFilename": Path(urlparse(source).path).name,
                    "downloadedOn": date.today().isoformat(), "sampleRate": 48000,
                    "duration": len(samples) / 48000, "channels": samples.shape[1],
                    "peak": float(np.max(np.abs(samples))), "qualityStatus": "pending listening"}
            register_wave(converted, target, LIBRARY / "candidates.json", candidates, item)
        print(json.dumps(item))
        return asset_id


def promote(asset_id, review):
    if not isinstance(review, dict) or review.get("accepted") is not True or not all(
        review.get(key) for key in ("reviewer", "method", "notes", "useCases")
    ):
        raise ValueError("Promotion needs an accepted listening review and use cases")
    approval = review.get("ownerApproval")
    if not isinstance(approval, dict) or approval.get("assetId") != asset_id or not (
        isinstance(approval.get("record"), str) and approval["record"].strip()
    ):
        raise ValueError("Record the explicit owner approval for this asset and cite the decision")
    with lock():
        candidates = read(LIBRARY / "candidates.json", {})
        item = candidates[asset_id]
        if approval.get("sha256") != item["sha256"]:
            raise ValueError("Owner approval must identify the exact candidate WAV SHA-256")
        registry_path = LIBRARY / "registry.json"
        registry = read(registry_path, {})
        if asset_id in registry:
            return
        if item.get("commercialUse") is not True or any(key not in item for key in FIELDS):
            raise ValueError("Verify candidate rights and provenance before promotion")
        source = ROOT / item["path"]
        target = LIBRARY / "approved" / (asset_id + ".wav")
        target.parent.mkdir(exist_ok=True)
        approved_item = {**item, "status": "approved", "qualityStatus": "accepted",
                         "qualityReview": review, "path": target.relative_to(ROOT).as_posix()}
        with tempfile.TemporaryDirectory(dir=LIBRARY) as scratch:
            staged = Path(scratch) / "audio.wav"
            shutil.copyfile(source, staged)
            if digest(staged) != item["sha256"]:
                raise ValueError("Candidate hash changed")
            register_wave(staged, target, registry_path, registry, approved_item)
        # Keep candidate provenance for recovery and duplicate detection.


def search(query):
    terms = set(re.findall(r"\w+", query.casefold()))
    groups = {"water": {"splash", "liquid", "entry", "wave"}, "metal": {"steel", "clank", "ring"},
              "impact": {"hit", "collision", "strike"}, "machine": {"mechanical", "motor", "gear"}}
    for root, synonyms in groups.items():
        if terms & ({root} | synonyms):
            terms |= {root} | synonyms
    result = []
    for item in read(LIBRARY / "registry.json", {}).values():
        text = " ".join(str(item.get(k, "")) for k in ("description", "tags", "category", "perspective")).casefold()
        score = sum(term in text for term in terms)
        if score and item.get("status") == "approved":
            result.append({"id": item["id"], "score": score, "description": item["description"], "path": item["path"]})
    return sorted(result, key=lambda item: (-item["score"], item["id"]))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    add = commands.add_parser("ingest", help="Studio engineering: register a pending candidate")
    add.add_argument("source")
    add.add_argument("metadata", type=Path)
    approve = commands.add_parser("approve", help="Studio engineering: publish an owner-approved recording")
    approve.add_argument("id")
    approve.add_argument("review", type=Path, help="Listening review and ownerApproval with assetId, sha256 and decision record")
    find = commands.add_parser("search", help="Read-only search of approved shared recordings")
    find.add_argument("query")
    args = parser.parse_args()
    if args.command == "ingest":
        ingest(args.source, read(args.metadata))
    elif args.command == "approve":
        promote(args.id, read(args.review))
    else:
        print(json.dumps(search(args.query), indent=2))
