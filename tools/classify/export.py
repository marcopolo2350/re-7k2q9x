"""Export the recipes the classification is built from (Stage 1).

    python tools/classify/export.py

Opens the app from this checkout in a throwaway headless browser (fresh profile, so no saved user data and no personal
recipes), reads the recipe list the app itself builds, and writes tools/classify/.input/recipes.json. That file is the
only input build.py reads. It is not kept in git; this command recreates it, and build.py / test_classify.py check it
against the fingerprints in manifest.json.

Needs: Python 3, Node, Microsoft Edge (used by tools/cdp.mjs). Nothing is uploaded and nothing in the app is changed.
"""
import json, os, socket, subprocess, sys, time, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.dirname(os.path.dirname(HERE))

def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0)); return s.getsockname()[1]

def main():
    # Always start our own server on a free port, so the app that is read is the one in THIS checkout
    # (never another copy that happens to be running on a fixed port).
    port = free_port(); url = f"http://localhost:{port}/index.html"
    def up():
        try: urllib.request.urlopen(url, timeout=3).read(64); return True
        except Exception: return False
    server = subprocess.Popen([sys.executable, os.path.join("tools", "serve.py"), str(port)], cwd=APP, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(40):
            if up(): break
            time.sleep(0.5)
        else: sys.exit("could not start tools/serve.py on port %d" % port)
        os.makedirs(os.path.join(HERE, ".input"), exist_ok=True)
        steps = open(os.path.join(HERE, "export-steps.json"), encoding="utf8").read().replace("localhost:8792", f"localhost:{port}")
        run = os.path.join(HERE, ".input", "export-run.json")
        with open(run, "w", encoding="utf8") as f: f.write(steps)
        out = subprocess.run(["node", os.path.join("tools", "cdp.mjs"), run], cwd=APP, capture_output=True, timeout=300).stdout.decode("utf8", "replace")
    finally:
        server.terminate()
    recipes = None
    for line in out.splitlines():
        if line.startswith('{"recipes"'):
            recipes = json.loads(json.loads(line)["recipes"])
    if not recipes: sys.exit("the app did not return its recipe list; output began: " + out[:300])
    if sum(1 for r in recipes if r.get("tags")) < 5000: sys.exit("the export has no course tags (the app had not finished loading); nothing written")
    os.makedirs(os.path.join(HERE, ".input"), exist_ok=True)
    json.dump(recipes, open(os.path.join(HERE, ".input", "recipes.json"), "w", encoding="utf8"), ensure_ascii=False)
    sys.path.insert(0, HERE)
    import build
    print("exported", len(recipes), "recipes; input fingerprint", build.input_fingerprint(recipes)[0])

if __name__ == "__main__":
    main()
