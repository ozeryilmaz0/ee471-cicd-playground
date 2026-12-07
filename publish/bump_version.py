"""Write a semantic version to the VERSION file at the repository root.

Called by @semantic-release/exec in the "prepare" step:

    python publish/bump_version.py ${nextRelease.version}
"""

import argparse
import re
import sys
from pathlib import Path

# Official semver 2.0.0 regular expression (https://semver.org).
SEMVER_RE = re.compile(
    r"^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)"
    r"(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)"
    r"(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?"
    r"(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$"
)

# publish/bump_version.py -> repository root is one level above this folder.
REPO_ROOT = Path(__file__).resolve().parent.parent
VERSION_FILE = REPO_ROOT / "VERSION"


def parse_args(argv=None):
    parser = argparse.ArgumentParser(description="Write a new semantic version to VERSION.")
    parser.add_argument("version", help="new version, e.g. 1.2.3 (a leading 'v' is accepted)")
    parser.add_argument(
        "--file",
        type=Path,
        default=VERSION_FILE,
        help=f"target file (default: {VERSION_FILE})",
    )
    return parser.parse_args(argv)


def bump(version: str, version_file: Path = VERSION_FILE) -> str:
    """Validate ``version`` and write it to ``version_file``; return the written version."""
    version = version.strip()
    if version.startswith("v"):
        version = version[1:]
    if not SEMVER_RE.match(version):
        raise ValueError(f"not a valid semantic version: {version!r}")
    version_file.write_text(version + "\n", encoding="utf-8", newline="\n")
    return version


def main(argv=None) -> int:
    args = parse_args(argv)
    old = args.file.read_text(encoding="utf-8").strip() if args.file.exists() else "none"
    try:
        new = bump(args.version, args.file)
    except ValueError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    print(f"VERSION: {old} -> {new} ({args.file})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
