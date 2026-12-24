#!/usr/bin/env python3
"""Rose's EATS release tool. The only supported way to change asset versions and the service-worker version.

  python tools/release.py bump nav.js design.css   # raise ?v= for these files in index.html and sw.js, nothing else
  python tools/release.py add bookwindow.js --after finish.js   # add a new script to index.html and the precache list
  python tools/release.py release v5.13.2           # set the displayed release number in release.js and bump its ?v=
  python tools/release.py check                     # validate everything; exits 1 on any problem
  python tools/release.py build                     # check, then regenerate sw.js VERSION from the precached files

Every write is byte-exact UTF-8 (no BOM, no newline translation). After each edit the tool verifies that the only
difference from the original text is the intended version numbers, so a version change can never touch other content.
"""
import hashlib, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda f: os.path.join(ROOT, f)
MOJIBAKE = re.compile("Ã.|â€|ðŸ|Â[·»«©®°]|ï¸")


def read(f):
    with open(P(f), "rb") as h:
        b = h.read()
    if b.startswith(b"\xef\xbb\xbf"):
        raise SystemExit(f"{f}: has a byte-order mark")
    return b.decode("utf-8")


def write(f, s):
    with open(P(f), "wb") as h:
        h.write(s.encode("utf-8"))


def only_versions_changed(old, new):
    norm = lambda s: re.sub(r"\?v=\d+", "?v=#", s)
    return norm(old) == norm(new)


def bump(files):
    for f in ("index.html", "sw.js"):
        old = read(f)
        new = old
        for name in files:
            rx = re.compile(r"(?<![\w.-])" + re.escape(name) + r"\?v=(\d+)")
            if f == "index.html" and not rx.search(new):
                raise SystemExit(f"{name} has no ?v= reference in index.html")
            new = rx.sub(lambda m: f"{name}?v={int(m.group(1)) + 1}", new)
        if not only_versions_changed(old, new):
            raise SystemExit(f"refusing to write {f}: something other than version numbers would change")
        if new != old:
            write(f, new)
    for name in files:
        m = re.search(re.escape(name) + r"\?v=(\d+)", read("index.html"))
        print(f"{name} -> v={m.group(1)}")


def add(name, after):
    if not os.path.exists(P(name)):
        raise SystemExit(f"{name} does not exist")
    idx = read("index.html")
    if re.search(r'src="' + re.escape(name) + r"\?v=", idx):
        raise SystemExit(f"{name} is already in index.html")
    m = re.search(r'<script src="' + re.escape(after) + r'\?v=\d+"></script>', idx)
    if not m:
        raise SystemExit(f"{after} not found in index.html")
    idx2 = idx[: m.end()] + f'\n<script src="{name}?v=1"></script>' + idx[m.end():]
    sw = read("sw.js")
    m2 = re.search(r"'" + re.escape(after) + r"\?v=\d+'", sw)
    if not m2:
        raise SystemExit(f"{after} not found in sw.js PRECACHE")
    sw2 = sw[: m2.end()] + f", '{name}?v=1'" + sw[m2.end():]
    write("index.html", idx2)
    write("sw.js", sw2)
    print(f"added {name}?v=1 after {after}")


def refs():
    idx = read("index.html")
    scripts = re.findall(r'<script src="([^"]+)"', idx)
    styles = re.findall(r'<link rel="stylesheet" href="([^"]+)"', idx)
    m = re.search(r"const PRECACHE=\[(.*?)\];", read("sw.js"), re.S)
    pre = re.findall(r"'([^']+)'", m.group(1)) if m else []
    return idx, scripts, styles, pre


def check():
    problems = []
    idx, scripts, styles, pre = refs()
    if not pre:
        problems.append("sw.js: PRECACHE list not found")
    # every referenced asset exists, and the precache list names the same versions the page loads
    for u in scripts + styles:
        f = u.split("?")[0]
        if not os.path.exists(P(f)):
            problems.append(f"index.html references missing file {f}")
        if "?v=" in u and u not in pre and f not in ("selftest.js",):
            problems.append(f"index.html loads {u} but sw.js precaches a different version or none")
    for u in pre:
        f = u.split("?")[0]
        if f not in ("./",) and not os.path.exists(P(f)):
            problems.append(f"sw.js precaches missing file {f}")
        if f.endswith((".js", ".css")) and "?v=" in u and u not in scripts + styles and f != "sw.js":
            problems.append(f"sw.js precaches {u} but index.html does not load that version")
    # HTML integrity
    for tag in ("html", "head", "body"):
        if len(re.findall(rf"<{tag}[\s>]", idx)) != 1 or idx.count(f"</{tag}>") != 1:
            problems.append(f"index.html: <{tag}> is not opened and closed exactly once")
    if idx.count("<script") != idx.count("</script>"):
        problems.append("index.html: unbalanced <script> tags")
    # every inline script must be allowed by its exact hash in the Content-Security-Policy, or the browser blocks it
    import base64
    csp = re.search(r'Content-Security-Policy" content="([^"]+)"', idx)
    for js in re.findall(r"<script>(.*?)</script>", idx, re.S):
        h = "'sha256-" + base64.b64encode(hashlib.sha256(js.encode("utf-8")).digest()).decode() + "'"
        if not csp or h not in csp.group(1):
            problems.append(f"index.html: an inline script ({len(js)} chars) is not allowed by the CSP hash list; it would be blocked")
    if "Content-Security-Policy" not in idx:
        problems.append("index.html: Content-Security-Policy missing")
    # text encoding and JavaScript syntax
    files = sorted(set([u.split("?")[0] for u in scripts + styles + pre if u != "./"] + [f for f in os.listdir(ROOT) if f.endswith(".js")]))
    for f in files:
        if not os.path.exists(P(f)) or not f.endswith((".js", ".css", ".html", ".json", ".webmanifest")):
            continue
        try:
            s = read(f)
        except (UnicodeDecodeError, SystemExit) as e:
            problems.append(f"{f}: not clean UTF-8 ({e})")
            continue
        ctl = re.search(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", s)
        if ctl:
            problems.append(f"{f}: invisible control character {ctl.group()!r} near {s[max(0, ctl.start() - 30):ctl.end() + 10]!r}")
        hit = MOJIBAKE.search(s)
        if hit:
            problems.append(f"{f}: garbled text near {s[max(0, hit.start() - 30):hit.end() + 30]!r}")
        if f.endswith(".js"):
            r = subprocess.run(["node", "--check", P(f)], capture_output=True, text=True)
            if r.returncode:
                problems.append(f"{f}: JavaScript syntax error: {r.stderr.strip().splitlines()[-1] if r.stderr.strip() else ''}")
    for p in problems:
        print("PROBLEM:", p)
    print(f"check: {len(scripts)} scripts, {len(styles)} stylesheets, {len(pre)} precached entries, {len(files)} files scanned, {len(problems)} problems")
    return not problems


def line_endings():
    """Precached files whose line endings on disk differ from what git publishes. Their fingerprint in sw.js would not match the
    published file, and the service worker would then refuse the whole update (found in review, 2026-12-24)."""
    try:
        out = subprocess.run(["git", "ls-files", "--eol"], cwd=P("."), capture_output=True, text=True, encoding="utf-8", check=True).stdout
    except (OSError, subprocess.CalledProcessError):
        return []
    pre = {u.split("?")[0] for u in refs()[3]}
    bad = []
    for l in out.splitlines():
        info, f = l.split("\t", 1)
        if f in pre and "eol=lf" in info and "w/crlf" in info:
            bad.append(f)
    return bad


def build():
    if not check():
        raise SystemExit(1)
    bad = line_endings()
    if bad:
        raise SystemExit("these files must have LF line endings on disk, as git publishes them: " + ", ".join(bad))
    sw = read("sw.js")
    _, _, _, pre = refs()
    h = hashlib.sha256()
    for u in pre:
        f = u.split("?")[0]
        if f == "./":
            continue
        h.update((f + "\n").encode("utf-8"))
        with open(P(f), "rb") as fh:
            h.update(fh.read())
    v = h.hexdigest()[:10]
    # per-file SHA-256 so the service worker can verify every downloaded file before switching versions
    hashes = {}
    for u in pre:
        f = u.split("?")[0]
        if f == "./":
            continue
        with open(P(f), "rb") as fh:
            hashes[u] = hashlib.sha256(fh.read()).hexdigest()
    hj = json.dumps(hashes, separators=(",", ":"))
    new = re.sub(r'const VERSION="[^"]*";', f'const VERSION="{v}";', sw, count=1)
    if "const HASH=" in new:
        new = re.sub(r"const HASH=\{[^\n]*\};", lambda m: f"const HASH={hj};", new, count=1)
    strip = lambda t: re.sub(r"const HASH=\{[^\n]*\};", "", re.sub(r'const VERSION="[^"]*";', "", t))
    if strip(new) != strip(sw):
        raise SystemExit("refusing to write sw.js: more than VERSION and HASH would change")
    if new != sw:
        write("sw.js", new)
    print(f"VERSION={v}")


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a:
        raise SystemExit(__doc__)
    if a[0] == "bump":
        bump(a[1:])
    elif a[0] == "add":
        add(a[1], a[a.index("--after") + 1])
    elif a[0] == "release":
        if not re.fullmatch(r"v\d+(\.\d+)+", a[1]):
            raise SystemExit("release number must look like v5.13.2")
        old = read("release.js"); new = re.sub(r'const RELEASE = "v[\d.]+";', f'const RELEASE = "{a[1]}";', old)
        if new.count("const RELEASE") != 1:
            raise SystemExit("release.js: RELEASE line not found")
        write("release.js", new); bump(["release.js"]); print("release.js ->", a[1])
    elif a[0] == "check":
        sys.exit(0 if check() else 1)
    elif a[0] == "build":
        build()
    else:
        raise SystemExit(__doc__)
