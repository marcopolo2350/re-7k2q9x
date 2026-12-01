#!/usr/bin/env python3
"""Rose's EATS content-update check: validates photos before a photo-only (content) release.

  python tools/content_check.py                    # files, mappings, licences, credits and reuse
  python tools/content_check.py --images           # also compare image content (needs Pillow), catching re-encoded copies
  python tools/content_check.py --scope v5.12.3    # also prove the release since that tag/commit is content-only

Exits 1 on any problem. What it checks:
  * every displayed photo (PHOTO entry not hidden by PHOTO_HIDE) is a readable JPEG of at least 400 px on its long side;
  * it has a manifest entry for the same recipe and file, marked verified, with an accepted licence
    (CC0, public domain, CC BY, CC BY-SA) and a matching SHA-256, and a credit line in PHOTO_SRC;
  * TheMealDB photos (hotlinked, never stored) are reported separately, on the owner-approved basis recorded in the manifest;
  * no file of a photo removed as unverified is present in img/;
  * one photo shown on several recipes is allowed only when tools/photo-equivalence.json lists those recipes as the same
    dish ("equivalent"); groups listed under "flagged" are reported as known problems awaiting a replacement photo;
  * --scope: the only files changed are photos, the manifest, photo-audit.js, docs, and version numbers in index.html,
    sw.js, nav.js (RELEASE) and selftest-nav.js (coverage floor). Recipe data and application code must be unchanged.
"""
import hashlib, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda f: os.path.join(ROOT, f)
# Pexels License and Pixabay Content License: free use without attribution, no account needed to download from the
# public sites; added 2026-12-01 at the owner's direction after checking their terms (photographer credited anyway).
LIC_OK = re.compile(r"^(CC0|PDM|Public domain|CC BY(-SA)? \d\.\d( [a-z]{2})?|Pexels License|Pixabay Content License)$")
problems, notes = [], []
bad = problems.append


def js_object(text, name):
    i = text.index("const " + name + "=") + len("const " + name + "=")
    return json.JSONDecoder().raw_decode(text[i:])[0]


def jpeg_size(path):
    """(width, height) from the JPEG frame header, or None if the file is not a readable JPEG."""
    with open(path, "rb") as h:
        b = h.read()
    if b[:2] != b"\xff\xd8":
        return None
    i = 2
    while i + 9 < len(b):
        if b[i] != 0xFF:
            return None
        m = b[i + 1]
        if m in (0xD8, 0x01) or 0xD0 <= m <= 0xD7:
            i += 2; continue
        seg = int.from_bytes(b[i + 2:i + 4], "big")
        if 0xC0 <= m <= 0xCF and m not in (0xC4, 0xC8, 0xCC):
            return int.from_bytes(b[i + 7:i + 9], "big"), int.from_bytes(b[i + 5:i + 7], "big")
        i += 2 + seg
    return None


def main():
    args = sys.argv[1:]
    pj = open(P("photos.js"), encoding="utf-8").read()
    PHOTO, SRC = js_object(pj, "PHOTO"), js_object(pj, "PHOTO_SRC")
    HIDE = set(re.findall(r"^\s*\[(\d+), \"", open(P("photo-audit.js"), encoding="utf-8").read(), re.M))
    man = json.load(open(P("photo-manifest.json"), encoding="utf-8"))
    eq = json.load(open(P("tools/photo-equivalence.json"), encoding="utf-8"))
    by = {}
    for e in man["images"]:
        if e.get("local_file"):
            by.setdefault((str(e["recipe_id"]), e["local_file"]), e)

    shown = {}
    for rid, f in PHOTO.items():
        if not f.startswith("img/"):
            bad(f"{rid}: PHOTO points outside img/: {f}"); continue
        if not os.path.exists(P(f)):
            bad(f"{rid}: missing file {f}"); continue
        if rid in HIDE:
            continue
        sz = jpeg_size(P(f))
        if not sz:
            bad(f"{rid}: {f} is not a readable JPEG"); continue
        if max(sz) < 400:
            bad(f"{rid}: {f} is only {sz[0]}x{sz[1]}")
        e = by.get((rid, f))
        if not e:
            bad(f"{rid}: {f} has no manifest entry"); continue
        if not e.get("status", "").startswith("verified"):
            bad(f"{rid}: {f} manifest status is not verified: {e.get('status', '')[:60]}")
        if not LIC_OK.match(e.get("license", "")):
            bad(f"{rid}: {f} licence not accepted: {e.get('license')}")
        if hashlib.sha256(open(P(f), "rb").read()).hexdigest() != e.get("sha256"):
            bad(f"{rid}: {f} does not match its manifest SHA-256")
        if not SRC.get(rid):
            bad(f"{rid}: {f} has no credit line in PHOTO_SRC")
        shown[rid] = e

    removed = {e["local_file"] for e in man["images"] if e.get("status", "").startswith("removed") and e.get("local_file")}
    for f in removed:
        if os.path.exists(P(f)):
            bad(f"removed (unverified) photo file is present: {f}")
    mealdb = sum(1 for e in man["images"] if e.get("status", "").startswith("displayed since") and not e.get("local_file"))

    # reuse: same file content or same source page on several recipes
    groups = {}
    for rid, e in shown.items():
        groups.setdefault("sha:" + e["sha256"], set()).add(rid)
        sp = (e.get("source_page") or "").strip().lower()
        if sp:
            groups.setdefault("page:" + sp, set()).add(rid)
    if "--images" in args:
        try:
            from PIL import Image
        except ImportError:
            bad("--images needs Pillow (pip install pillow)"); Image = None
        if Image:
            def dh(f):
                im = Image.open(P(f)).convert("L").resize((9, 8)); px = list(im.getdata())
                return sum(1 << i for i in range(64) if px[(i // 8) * 9 + i % 8] > px[(i // 8) * 9 + i % 8 + 1])
            hs = sorted((dh(PHOTO[r]), r) for r in shown)
            ids = [r for _, r in hs]; vals = [h for h, _ in hs]
            for i in range(len(vals)):
                for j in range(i + 1, len(vals)):
                    if bin(vals[i] ^ vals[j]).count("1") <= 2:
                        groups.setdefault("img:" + ids[i], set()).update({ids[i], ids[j]})
    known_eq = [set(map(str, g["ids"])) for g in eq.get("equivalent", [])]
    known_bad = [set(map(str, g["ids"])) for g in eq.get("flagged", [])]
    seen = set()
    for k, g in groups.items():
        if len(g) < 2 or frozenset(g) in seen:
            continue
        seen.add(frozenset(g))
        if any(g <= s for s in known_eq):
            continue
        if any(g <= s for s in known_bad):
            notes.append(f"known misleading shared photo, to be replaced when an accurate photo is found: recipes {sorted(g, key=int)}"); continue
        bad(f"one photo shown on several recipes not listed as the same dish in tools/photo-equivalence.json: {sorted(g, key=int)} ({k[:80]})")

    if "--scope" in args:
        base = args[args.index("--scope") + 1]
        changed = subprocess.run(["git", "diff", "--name-only", base], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split()
        changed += subprocess.run(["git", "ls-files", "--others", "--exclude-standard"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split()
        free = re.compile(r"^(img/[\w.-]+\.jpg|release\.js|photos\.js|photo-manifest\.json|photo-audit\.js|docs/.+\.md|tools/photo-equivalence\.json)$")
        # in these files only version numbers may change: after blanking them, removed and added lines must be identical
        norm = [(re.compile(r"\?v=\d+"), "?v=#"), (re.compile(r'VERSION\s*=\s*"[0-9a-f]+"'), 'VERSION="#"'),
                (re.compile(r'RELEASE = "v[\d.]+"'), 'RELEASE = "#"'),
                (re.compile(r"photo coverage: at least [\d,]+ library recipes show a real photo\", shown\.length >= \d+"),
                 'photo coverage: at least # library recipes show a real photo", shown.length >= #')]
        def blank(s):
            for rx, rep in norm:
                s = rx.sub(rep, s)
            return s
        for f in sorted(set(changed)):
            if free.match(f):
                continue
            if f in ("index.html", "sw.js", "nav.js", "selftest-nav.js"):
                d = subprocess.run(["git", "diff", "-U0", base, "--", f], cwd=ROOT, capture_output=True, text=True, encoding="utf-8").stdout
                rem = sorted(blank(l[1:]) for l in d.splitlines() if l.startswith("-") and not l.startswith("---"))
                add = sorted(blank(l[1:]) for l in d.splitlines() if l.startswith("+") and not l.startswith("+++"))
                if rem != add:
                    bad(f"content release changes more than version numbers in {f}")
                continue
            bad(f"content release changes a file outside photos/docs/versions: {f}")
        notes.append(f"scope since {base}: {len(set(changed))} files changed")

    print(f"content check: {len(shown)} displayed local photos, {len(HIDE)} hidden, {mealdb} TheMealDB (hotlinked, owner-approved basis)")
    for n in notes:
        print("note: " + n)
    for p in problems:
        print("PROBLEM: " + p)
    print(f"{len(problems)} problems")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
