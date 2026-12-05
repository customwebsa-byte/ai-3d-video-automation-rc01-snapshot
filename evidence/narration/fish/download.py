"""Resume a named experiment group. Publish each file after its pinned digest matches."""
import datetime
import hashlib
import json
import msvcrt
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time

root = Path(__file__).resolve().parent
group = sys.argv[1]
rows = [row for row in json.loads((root / "downloads.json").read_text()) if row["group"] == group]
if not rows:
    raise SystemExit("Unknown download group")
lock = (root / (group + ".lock")).open("a+b")
lock.seek(0)
msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
def record(state, row, detail=""):
    line = dict(time=datetime.datetime.now(datetime.timezone.utc).isoformat(), pid=os.getpid(),
                state=state, path=row["path"], detail=detail)
    with (root / (group + ".jsonl")).open("a", encoding="utf-8") as stream:
        stream.write(json.dumps(line) + chr(10))
def verify(path, row):
    if not path.is_file() or path.stat().st_size != row["size"]:
        return False
    with path.open("rb") as stream:
        if row.get("sha256"):
            return hashlib.file_digest(stream, "sha256").hexdigest() == row["sha256"]
        h = hashlib.sha1(b"blob " + str(row["size"]).encode() + bytes([0]))
        while data := stream.read(1048576):
            h.update(data)
        return h.hexdigest() == row["gitBlob"]
for row in rows:
    path = Path(row["path"])
    path.parent.mkdir(parents=True, exist_ok=True)
    if verify(path, row):
        record("verified existing", row)
        continue
    temp = path.with_suffix(path.suffix + ".part")
    for attempt in range(6):
        offset = temp.stat().st_size if temp.is_file() else 0
        if offset == row["size"]:
            break
        if shutil.disk_usage(path.parent).free < row["size"] - offset + 10 * 1024**3:
            record("insufficient space", row, offset)
            raise SystemExit(2)
        record("transferring", row, offset)
        url = row["url"] + "?download=1&attempt=" + str(int(time.time()))
        result = subprocess.run(["curl.exe", "-fLsS", "--connect-timeout", "30", "--speed-time", "90",
            "--speed-limit", "4096", "-C", "-", "--output", str(temp), url], capture_output=True)
        if result.returncode == 0:
            break
        record("interrupted", row, result.stderr.decode(errors="replace")[-400:])
        time.sleep(min(30, 2 ** attempt))
    if not verify(temp, row):
        record("incomplete or integrity failure", row, temp.stat().st_size if temp.exists() else 0)
        raise SystemExit(1)
    temp.replace(path)
    record("verified", row, row.get("sha256") or row["gitBlob"])
