"""Stage 2: build the dish-type table (dishes.js) from the exported recipes and the Stage 1 protein table.
Usage: python build_dish.py [--stats]. Reads .input/recipes.json (see README) and classes.js. Changes no recipe.
The app does not load dishes.js."""
import json, re, os, sys, hashlib, collections
import dish

HERE = os.path.dirname(os.path.abspath(__file__))
P = lambda n: os.path.join(HERE, n)

def load_protein():
    js = open(P("classes.js"), encoding="utf8").read()
    return {int(m.group(1)): json.loads(m.group(2)) for m in re.finditer(r"^(\d+):(\{.*\}),?$", js, re.M)}

def load_dishes(path=None):
    js = open(path or P("dishes.js"), encoding="utf8").read()
    return {int(m.group(1)): json.loads(m.group(2)) for m in re.finditer(r"^(\d+):(\{.*\}),?$", js, re.M)}

def sha(path):
    return hashlib.sha256(open(path, "rb").read().replace(b"\r\n", b"\n")).hexdigest()

def apply_corrections(table, prot):
    """dish-corrections.json: {"<id>": {"p": role, "a": [...], "bk": bool, "stew": bool, "reviewed": true, "by": "...", "note": "..."}}.
    A correction is a person's decision and wins over the rules; it also clears the review status."""
    fixes = {k: v for k, v in json.load(open(P("dish-corrections.json"), encoding="utf8")).items() if k.isdigit()}
    for k, f in fixes.items():
        c = table[int(k)]
        for key in ("p", "a", "bk", "stew"):
            if key in f: c[key] = f[key]
        if f.get("reviewed"): c["rev"] = ""
        c["why"] = "corrected by review"
        if prot[int(k)].get("m") and c["p"] in ("side", "condiment") and not f.get("allow_protein"):
            raise SystemExit(f"correction {k}: a main-protein recipe cannot be a {c['p']}")
    return len(fixes)

def compact(c):
    o = {"p": c["p"]}
    if c["a"]: o["a"] = c["a"]
    if c["bk"]: o["bk"] = 1
    if c["stew"]: o["stew"] = 1
    if c["rev"]: o["rev"] = c["rev"]
    return o

def totals(table):
    t = {"primary": dict(collections.Counter(c["p"] for c in table.values())),
         "with_second_role": sum(1 for c in table.values() if c.get("a")),
         "browse": {r: sum(1 for c in table.values() if c["p"] == r or r in c.get("a", [])) for r in dish.ROLES},
         "breakfast": sum(1 for c in table.values() if c.get("bk")), "stew_or_curry": sum(1 for c in table.values() if c.get("stew")),
         "review": sum(1 for c in table.values() if c.get("rev"))}
    return t

def main():
    recs = json.load(open(P(".input/recipes.json"), encoding="utf8"))
    prot = load_protein()
    table = {r["id"]: dish.classify_dish(r, prot[r["id"]]) for r in recs}
    nfix = apply_corrections(table, prot)
    names = {r["id"]: r["n"] for r in recs}
    out = {i: compact(c) for i, c in sorted(table.items())}
    with open(P("dishes.js"), "w", encoding="utf8", newline="\n") as f:
        f.write("/* Stage 2 dish-type table. Built by tools/classify/build_dish.py; do not edit by hand (use dish-corrections.json).\n"
                "   p = primary role, a = other legitimate roles (browse under p and a; show a recipe once), bk = breakfast, stew = stew/braise/curry,\n"
                "   rev = needs a person to look (reason). component = a preparation, not a finished dish. Not loaded by the app. */\n")
        f.write('window.RDISH={"version":1,"count":%d,"r":{\n' % len(out))
        f.write(",\n".join("%d:%s" % (i, json.dumps(c, ensure_ascii=False, separators=(",", ":"))) for i, c in out.items()))
        f.write("\n}};\n")
    rev = [(i, c) for i, c in sorted(table.items()) if c["rev"]]
    with open(P("dish-review-list.md"), "w", encoding="utf8", newline="\n") as f:
        f.write("# Dish types held for review\n\nBuilt by build_dish.py. %d recipes. Each has a placement, but the evidence was weak or contradictory.\nDecide in dish-corrections.json.\n\n| id | recipe | placed as | why held |\n|---|---|---|---|\n" % len(rev))
        for i, c in rev: f.write("| %d | %s | %s | %s |\n" % (i, names[i].replace("|", "/"), c["p"], c["rev"]))
    man = {"table_sha256": sha(P("dishes.js")), "rules_sha256": sha(P("dish.py")), "corrections_sha256": sha(P("dish-corrections.json")),
           "protein_table_sha256": sha(P("classes.js")), "count": len(out), "corrections": nfix, "totals": totals(out)}
    json.dump(man, open(P("dish-manifest.json"), "w", encoding="utf8", newline="\n"), indent=1, sort_keys=True)
    if "--stats" in sys.argv: print(json.dumps(man["totals"], indent=1))
    print("wrote dishes.js:", len(out), "recipes;", len(rev), "held for review;", nfix, "corrections")

if __name__ == "__main__": main()
