#!/usr/bin/env python3
"""Bulk asset-integrity verification (no browser).

  python tools/asset_verify.py local        # every referenced photo: exists, non-empty, valid JPEG/PNG/WebP, decodes
  python tools/asset_verify.py production   # every referenced photo and the release files: deployed bytes equal local bytes

The photo list is read from photos.js (the PHOTO map that the app itself uses). Production checks use bounded
concurrency (8 workers) and compare SHA-256 of the deployed bytes with the local file. Exit code 1 on any problem.
Navigation and UI behaviour are NOT tested here; see selftest*.js for that.
"""
import concurrent.futures as cf, hashlib, json, os, re, sys, urllib.request
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://marcopolo2350.github.io/re-7k2q9x/"
RELEASE_FILES = ["index.html", "sw.js", "photos.js", "photo-manifest.json", "release.js", "app.js", "nav.js"]


def photo_paths():
    s = open(os.path.join(ROOT, "photos.js"), encoding="utf-8").read()
    a = s.index("const PHOTO=") + len("const PHOTO=")
    P, _ = json.JSONDecoder().raw_decode(s[a:])
    return sorted(set(P.values()))


def sha(path_or_bytes):
    h = hashlib.sha256()
    if isinstance(path_or_bytes, bytes):
        h.update(path_or_bytes)
    else:
        with open(path_or_bytes, "rb") as f:
            for chunk in iter(lambda: f.read(1 << 16), b""):
                h.update(chunk)
    return h.hexdigest()


def check_local(rel):
    p = os.path.join(ROOT, rel)
    if not os.path.isfile(p):
        return rel, "missing"
    if os.path.getsize(p) == 0:
        return rel, "empty"
    try:
        with Image.open(p) as im:
            im.verify()
        with Image.open(p) as im:
            im.load()
            if im.format not in ("JPEG", "PNG", "WEBP"):
                return rel, "format " + str(im.format)
    except Exception as ex:
        return rel, "invalid image: " + str(ex)[:80]
    return rel, "ok"


def check_prod(rel):
    local = os.path.join(ROOT, rel)
    try:
        with urllib.request.urlopen(urllib.request.Request(BASE + rel, headers={"User-Agent": "RecipePhotoMatcher/1.0 (https://github.com/marcopolo2350/re-7k2q9x; non-commercial recipe app)"}), timeout=60) as r:
            data = r.read()
    except Exception as ex:
        return rel, "fetch failed: " + str(ex)[:80]
    if sha(data) != sha(local):
        return rel, "differs from local"
    return rel, "ok"


def main(mode):
    files = photo_paths()
    print(f"referenced photos: {len(files)}")
    problems = []
    if mode == "local":
        with cf.ThreadPoolExecutor(max_workers=8) as ex:
            res = list(ex.map(check_local, files))
        problems = [(r, s) for r, s in res if s != "ok"]
    elif mode == "production":
        targets = files + RELEASE_FILES
        with cf.ThreadPoolExecutor(max_workers=8) as ex:
            res = list(ex.map(check_prod, targets))
        problems = [(r, s) for r, s in res if s != "ok"]
        print(f"production files checked: {len(targets)}")
    else:
        raise SystemExit(__doc__)
    for r, s in problems[:50]:
        print("PROBLEM", r, s)
    print(f"{mode}: {len(files) if mode == 'local' else len(files) + len(RELEASE_FILES)} checked, {len(problems)} problems")
    return 0 if not problems else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else ""))
