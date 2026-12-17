#!/usr/bin/env python3
"""Assemble the static site for GitHub Pages: installer at the root, song converter in converter/.

Reuses tools/web_converter/build_poc.py (from erigold/gh3-ns, unchanged) for the converter. The installer pages are
copied with the license notices. The public site excludes release/builds/, which contains private test binaries
derived from the game (docs/RELEASES.md).

  python3 tools/build_site.py --out out/site            # release candidate site, no NRO
  python3 tools/build_site.py --out out/site --with-builds   # local testing only: includes release/builds/
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import shutil
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools" / "web_converter"))

from build_poc import build_poc  # noqa: E402

INSTALLER_FILES = ("index.html", "app.js", "worker.js", "sw.js", "styles.css")
INSTALLER_DIRS = ("lib",)
LICENSE_FILES = ("LICENSE", "NOTICES.md", "docs/licenses/COPYING.LGPLv2.1")


def build_site(out: Path, *, with_builds: bool = False, verify: bool = True) -> dict[str, int]:
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)

    for name in INSTALLER_FILES:
        shutil.copy2(ROOT / name, out / name)
    for name in INSTALLER_DIRS:
        shutil.copytree(ROOT / name, out / name)
    for name in LICENSE_FILES:
        destination = out / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / name, destination)

    release = out / "release"
    shutil.copytree(ROOT / "release", release, ignore=shutil.ignore_patterns("builds") if not with_builds else None)

    build_poc(out / "converter", verify=verify)
    (out / ".nojekyll").write_text("", encoding="utf-8")

    sizes = {str(p.relative_to(out)): p.stat().st_size for p in sorted(out.rglob("*")) if p.is_file()}
    forbidden = [n for n in sizes if n.lower().endswith((".nro", ".xex", ".iso", ".xen"))]
    if forbidden and not with_builds:
        raise AssertionError(f"binary content in the public site: {forbidden}")
    return sizes


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", type=Path, default=ROOT / "out" / "site")
    ap.add_argument("--with-builds", action="store_true", help="include release/builds/ (local testing only)")
    ap.add_argument("--no-verify", action="store_true")
    args = ap.parse_args()
    sizes = build_site(args.out, with_builds=args.with_builds, verify=not args.no_verify)
    total = sum(sizes.values())
    print(f"Built site in {args.out}: {len(sizes)} files, {total} bytes")
    digest = hashlib.sha256(json.dumps(sizes, sort_keys=True).encode()).hexdigest()[:12]
    print(f"file list digest {digest}")


if __name__ == "__main__":
    main()
