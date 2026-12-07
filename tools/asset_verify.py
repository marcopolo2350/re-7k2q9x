#!/usr/bin/env python3
"""Bulk asset-integrity verification (no browser).

  python tools/asset_verify.py local        # every referenced photo: exists, non-empty, valid JPEG/PNG/WebP, decodes, credited
  python tools/asset_verify.py production   # every referenced photo and every precached release file: deployed bytes equal local bytes

Photos are discovered automatically, so new recipe modules are covered without editing this tool:
  * every script that index.html loads is read in load order;
  * every photo map in it is collected: `const PHOTO=`, `const LIB3_PHOTO=`, or any future `const <NAME>_PHOTO=` /
    `const <NAME>PHOTO=` object, with its matching `..._SRC` credit map;
  * any other "img/....jpg|jpeg|png|webp" literal in a loaded script is checked too, so a module that references photos
    another way still cannot point at a missing file.
Every photo in a photo map must have a credit line in the matching credit map.
Production checks compare SHA-256 of the deployed bytes with the local file (bounded concurrency, 8 workers); the release
files are the precache list recorded in sw.js (HASH), plus sw.js itself. Exit code 1 on any problem.
Navigation and UI behaviour are NOT tested here; see selftest*.js for that.
"""
import concurrent.futures as cf, hashlib, json, os, re, sys, urllib.request
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://marcopolo2350.github.io/re-7k2q9x/"
MAP_RE = re.compile(r"\bconst\s+([A-Z0-9_]*PHOTO)\s*=\s*\{")
IMG_RE = re.compile(r"""["'](img/[^"'\s]+?\.(?:jpe?g|png|webp))["']""", re.I)


def read(rel):
    return open(os.path.join(ROOT, rel), encoding="utf-8").read()


def obj_at(s, name):
    a = s.index("const " + name + "=") if ("const " + name + "=") in s else None
    if a is None:
        m = re.search(r"\bconst\s+" + re.escape(name) + r"\s*=\s*", s)
        a = m.end()
    else:
        a += len("const " + name + "=")
    return json.JSONDecoder().raw_decode(s[a:].lstrip())[0]


def scripts():
    html = read("index.html")
    out = []
    for src in re.findall(r"<script[^>]*\bsrc=\"([^\"]+)\"", html):
        rel = src.split("?")[0]
        if not re.match(r"^[a-z]+://", rel) and os.path.isfile(os.path.join(ROOT, rel)):
            out.append(rel)
    return out


def collect():
    """Returns (photos {path: [modules]}, credits_missing [(module, id)], per_module counts)."""
    photos, missing_credit, counts = {}, [], {}
    for rel in scripts():
        s = read(rel)
        names = MAP_RE.findall(s)
        for name in names:
            P = obj_at(s, name)
            try:
                SRC = obj_at(s, name + "_SRC")
            except Exception:
                SRC = None
            counts[f"{rel}:{name}"] = len(P)
            for k, v in P.items():
                photos.setdefault(v, []).append(rel)
                if SRC is None or not str(SRC.get(k, "")).strip():
                    missing_credit.append((f"{rel}:{name}", k))
        extra = [p for p in IMG_RE.findall(s) if p not in photos]
        for p in extra:
            photos.setdefault(p, []).append(rel)
        if extra and not names:
            counts[f"{rel}:literals"] = len(set(extra))
    return photos, missing_credit, counts


def release_files():
    s = read("sw.js")
    H = obj_at(s, "HASH")
    return sorted(set(k.split("?")[0] for k in H)) + ["sw.js"]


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
        with urllib.request.urlopen(urllib.request.Request(BASE + rel, headers={"User-Agent": "RecipePhotoMatcher/1.0 (non-commercial recipe app)", "Cache-Control": "no-cache"}), timeout=60) as r:
            data = r.read()
    except Exception as ex:
        return rel, "fetch failed: " + str(ex)[:80]
    if not os.path.isfile(local):
        return rel, "missing locally"
    if sha(data) != sha(local):
        return rel, "differs from local"
    return rel, "ok"


def main(mode):
    photos, missing_credit, counts = collect()
    files = sorted(photos)
    for k, n in counts.items():
        print(f"  {k}: {n}")
    print(f"referenced photos: {len(files)}")
    problems = [(f"{m} id {k}", "no photo credit") for m, k in missing_credit]
    if mode == "local":
        with cf.ThreadPoolExecutor(max_workers=8) as ex:
            res = list(ex.map(check_local, files))
        problems += [(r, s) for r, s in res if s != "ok"]
        checked = len(files)
    elif mode == "production":
        targets = files + [f for f in release_files() if f not in photos]
        with cf.ThreadPoolExecutor(max_workers=8) as ex:
            res = list(ex.map(check_prod, targets))
        problems += [(r, s) for r, s in res if s != "ok"]
        checked = len(targets)
        print(f"production files checked: {checked}")
    else:
        raise SystemExit(__doc__)
    for r, s in problems[:50]:
        print("PROBLEM", r, s)
    print(f"{mode}: {checked} checked, {len(problems)} problems")
    return 0 if not problems else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else ""))
