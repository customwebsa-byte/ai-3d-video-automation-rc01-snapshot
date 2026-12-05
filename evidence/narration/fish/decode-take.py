"""Decode a hash-verified S2 experiment checkpoint with its original model."""
import argparse
import hashlib
import json
import msvcrt
import os
from pathlib import Path
import subprocess
import tempfile
import time

import soundfile as sf


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def write(path, value):
    pending = path.with_suffix(".tmp")
    pending.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    pending.replace(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("trial_id")
    parser.add_argument("--timeout", type=float, default=7200)
    args = parser.parse_args()
    lab = Path(__file__).resolve().parent / "native-takes"
    trial = (lab / args.trial_id).resolve()
    if trial.parent != lab or trial.name != args.trial_id or not args.trial_id.replace("-", "").isalnum():
        parser.error("Choose a recorded local trial ID")
    with (trial / "decode.lock").open("a+b") as lock:
        lock.seek(0)
        msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
        record_path = trial / "run.json"
        run = json.loads(record_path.read_text(encoding="utf-8"))
        if run["state"] != "checkpoint ready":
            parser.error("This trial needs a completed acoustic checkpoint")
        checkpoint = run["acousticCheckpoint"]
        acoustic = (trial / checkpoint["path"]).resolve()
        if acoustic.parent != trial or acoustic.name != "acoustic.s2c" or digest(acoustic) != checkpoint["sha256"]:
            parser.error("Acoustic checkpoint does not match the generation receipt")
        model = Path(run["checkpoint"]["path"])
        if model.stat().st_size != run["checkpoint"]["size"]:
            parser.error("The original recorded model is incomplete")
        native = trial / "native.wav"
        if native.exists():
            parser.error("This trial already has a native recording")
        executable = Path(run["command"][0])
        if digest(executable) != run["engineSha256"]:
            parser.error("The original recorded engine differs")
        env = {**os.environ, "PATH": run["childRuntimePath"] + os.pathsep + os.environ["PATH"]}
        start = time.monotonic()
        with tempfile.TemporaryDirectory(prefix="decode-scratch-", dir=trial) as scratch:
            output = Path(scratch) / "decoded.wav"
            command = [str(executable), "--model", str(model), "--decode-acoustic-codes", str(acoustic),
                       "--codec-cpu", "--threads", "4", "--no-trim-silence", "--no-dynamic-normalize",
                       "--no-normalize", "--output", str(output)]
            receipt = trial / "decode.json"
            details = {"state": "starting", "command": command, "acousticSha256": checkpoint["sha256"]}
            with (trial / "decode.log").open("w", encoding="utf-8") as log:
                with subprocess.Popen(command, env=env, cwd=executable.parent,
                                      stdout=log, stderr=subprocess.STDOUT) as process:
                    details.update(state="decoding", pid=process.pid)
                    write(receipt, details)
                    try:
                        code = process.wait(timeout=args.timeout)
                    except subprocess.TimeoutExpired:
                        process.kill()
                        process.wait()
                        details.update(state="timeout", wallSeconds=round(time.monotonic()-start, 3))
                        write(receipt, details)
                        raise
            details.update(exitCode=code, wallSeconds=round(time.monotonic()-start, 3))
            if code or not output.is_file():
                details["state"] = "failed"
                write(receipt, details)
                return 1
            info = sf.info(output)
            if info.channels != 1 or info.samplerate != 44100 or info.frames <= 0:
                raise RuntimeError("Decoded S2 waveform has an unexpected layout")
            details.update(state="passed process", nativeSha256=digest(output), nativeBytes=output.stat().st_size,
                           sampleRate=info.samplerate, samples=info.frames)
            output.rename(native)
            write(receipt, details)
        run.update(state="passed process", decodeReceipt=receipt.name, codecWallSeconds=details["wallSeconds"],
                   nativeSha256=details["nativeSha256"], nativeBytes=details["nativeBytes"])
        write(record_path, run)
        print(json.dumps(details))
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
