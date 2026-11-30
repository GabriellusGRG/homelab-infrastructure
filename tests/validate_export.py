"""Verify the public allowlist, data-only PNG chunks and optional Git index."""

import argparse
import binascii
from pathlib import Path, PurePosixPath
import re
import struct
import subprocess

ROOT = Path(__file__).resolve().parents[1]
BINARY_SUFFIXES = {".png"}
TEXT_SUFFIXES = {".md", ".txt", ".js", ".mjs", ".css", ".html", ".json", ".py",
                 ".yaml", ".zone", ".caddyfile", ".service", ".timer"}
HIDDEN = {".gitignore", ".nojekyll"}
PNG_CHUNKS = {b"IHDR", b"IDAT", b"IEND", b"PLTE", b"tRNS", b"sRGB", b"gAMA", b"cHRM"}
PUBLIC_FORBIDDEN = re.compile(
    rb"\b[\w.-]+\.(?:ts\.net|home\.arpa)\b|/(?:Volumes|Users|srv|mnt)/|"
    rb"\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b|"
    rb"\b(?:192\.168|10\.\d{1,3}|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.\d{1,3}\.\d{1,3}\b", re.I)


def check_png(data):
    if not data.startswith(b"\x89PNG\r\n\x1a\n"):
        return False
    offset = 8
    chunks = []
    while offset + 12 <= len(data):
        length = struct.unpack_from(">I", data, offset)[0]
        kind = data[offset + 4:offset + 8]
        end = offset + 8 + length
        if end + 4 > len(data) or kind not in PNG_CHUNKS:
            return False
        crc = binascii.crc32(data[offset+4:end]) & 0xffffffff
        if crc != struct.unpack_from(">I", data, end)[0]:
            return False
        chunks.append(kind)
        offset = end + 4
        if kind == b"IEND":
            return offset == len(data) and chunks[0] == b"IHDR" and b"IDAT" in chunks
    return False


def validate(name, data):
    path = PurePosixPath(name)
    if str(path) != name or path.is_absolute() or ".." in path.parts or "\x00" in name:
        raise SystemExit("Invalid public path")
    if any(part.startswith(".") and part not in HIDDEN for part in path.parts):
        raise SystemExit("Unexpected hidden path: " + name)
    if path.suffix in BINARY_SUFFIXES:
        if path.parts[:2] != ("docs", "screenshots") or not check_png(data):
            raise SystemExit("Unexpected image or metadata: " + name)
    else:
        if path.suffix not in TEXT_SUFFIXES and path.name not in HIDDEN | {"Corefile"}:
            raise SystemExit("Unexpected file type: " + name)
        try:
            data.decode("utf-8")
        except UnicodeError:
            raise SystemExit("Unexpected binary content: " + name) from None
        # The validator's privacy patterns are source code and contain no live value.
        if name != "tests/validate_export.py" and (PUBLIC_FORBIDDEN.search(data) or PUBLIC_FORBIDDEN.search(name.encode())):
            raise SystemExit("Private identifier pattern in " + name)


def git(*args):
    return subprocess.check_output(["git", "-C", str(ROOT), *args])


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument("--check-index", action="store_true")
    cli.add_argument("--expected-remote", help="Approved exact fetch and push URL for origin")
    args = cli.parse_args()
    allowlist = (ROOT / "export-allowlist.txt").read_text().splitlines()
    if sorted(set(allowlist)) != allowlist:
        raise SystemExit("Allowlist must be sorted and unique")
    actual = {}
    for path in ROOT.rglob("*"):
        relative = path.relative_to(ROOT)
        if relative.parts[0] == ".git":
            continue
        if path.is_symlink() or path.name == ".git":
            raise SystemExit("Unexpected link or nested Git root")
        if path.is_file():
            actual[relative.as_posix()] = path.read_bytes()
    if set(allowlist) != set(actual):
        raise SystemExit("Working tree does not match the export allowlist")
    for name in allowlist:
        validate(name, actual[name])
    if args.check_index:
        indexed = set()
        for item in git("ls-files", "--stage", "-z").split(b"\x00"):
            if not item:
                continue
            fields, name = item.decode().split("\t", 1)
            mode, _, stage = fields.split()
            if mode not in ("100644", "100755") or stage != "0":
                raise SystemExit("Unexpected mode or stage in the Git index")
            if name not in actual or git("show", ":" + name) != actual[name]:
                raise SystemExit("Index contents do not match the verified working tree")
            indexed.add(name)
        if indexed != set(actual):
            raise SystemExit("Git index does not match the allowlist")
        configured = git("remote").splitlines()
        expected = args.expected_remote
        correct = not configured if expected is None else (
            configured == [b"origin"] and
            git("remote", "get-url", "--all", "origin").splitlines() == [expected.encode()] and
            git("remote", "get-url", "--push", "--all", "origin").splitlines() == [expected.encode()]
        )
        if not correct:
            raise SystemExit("Remote differs from the explicitly approved destination")
    print(f"Verified {len(actual)} allowlisted paths including the synthetic PNG assets.")


if __name__ == "__main__":
    main()
