"""Write and classify a synthetic host sample with a bounded JSON schema."""

import argparse
import json
import math
import os
from pathlib import Path
import tempfile
import time

MAX_BYTES = 1024
STALE_AFTER = 60
EXPIRE_AFTER = 120


def decode(payload):
    if len(payload) > MAX_BYTES:
        raise ValueError("sample exceeds size limit")
    sample = json.loads(payload)
    if not isinstance(sample, dict) or set(sample) != {"schema", "host", "time", "queue"}:
        raise ValueError("sample does not match its schema")
    if type(sample["schema"]) is not int or sample["schema"] != 1:
        raise ValueError("unknown sample schema")
    if sample["host"] not in ("atlas", "boreal"):
        raise ValueError("unknown synthetic host")
    if type(sample["time"]) not in (int, float) or not math.isfinite(sample["time"]) or sample["time"] < 0:
        raise ValueError("invalid timestamp")
    count = sample["queue"]
    if count is not None and (type(count) is not int or count < 0):
        raise ValueError("invalid queue value")
    return sample


def write_sample(path, sample):
    payload = (json.dumps(sample, allow_nan=False) + "\n").encode()
    decode(payload)
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as pending:
        try:
            pending.write(payload)
            pending.flush()
            os.fsync(pending.fileno())
            os.replace(pending.name, path)
        finally:
            Path(pending.name).unlink(missing_ok=True)


def observe(path, now):
    try:
        with path.open("rb") as file:
            sample = decode(file.read(MAX_BYTES + 1))
    except (OSError, ValueError):
        return "missing", None
    age = now - sample["time"]
    if age < -5 or sample["queue"] is None:
        return "missing", None
    if age >= EXPIRE_AFTER:
        return "expired", None
    return ("stale" if age >= STALE_AFTER else "fresh"), sample["queue"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--host", choices=("atlas", "boreal"), default="atlas")
    parser.add_argument("--queue", type=int, default=0)
    args = parser.parse_args()
    write_sample(args.output, {"host": args.host, "queue": args.queue, "time": time.time(), "schema": 1})


if __name__ == "__main__":
    main()
