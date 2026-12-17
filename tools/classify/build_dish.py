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

STATUSES = ("rule", "ai-reviewed", "human-verified")

def apply_corrections(table, prot):
    """dish-corrections.json: {"<id>": {"p": role, "a": [...], "bk": bool, "stew": bool, "status": "ai-reviewed" | "human-verified",
    "by": who decided, "evidence": what in the recipe supports it}}.
    A correction wins over the rules and clears the hold. Its status is kept in the table: an AI review is never shown as a person's check."""
    fixes = {k: v for k, v in json.load(open(P("dish-corrections.json"), encoding="utf8")).items() if k.isdigit()}
    for k, f in fixes.items():
        c = table[int(k)]
        if f.get("status") not in STATUSES[1:]: raise SystemExit(f"correction {k}: status must be ai-reviewed or human-verified")
        if not f.get("by") or not f.get("evidence"): raise SystemExit(f"correction {k}: needs 'by' and 'evidence'")
        if f["p"] not in dish.ROLES: raise SystemExit(f"correction {k}: unknown role {f['p']}")
        c["p"] = f["p"]; c["a"] = [a for a in f.get("a", []) if a != f["p"]]; c["bk"] = bool(f.get("bk")); c["stew"] = bool(f.get("stew"))
        c["rev"] = ""; c["st"] = f["status"]; c["why"] = "correction"
    return len(fixes)

def compact(c):
    o = {"p": c["p"]}
    if c["a"]: o["a"] = c["a"]
    if c["bk"]: o["bk"] = 1
    if c["stew"]: o["stew"] = 1
    if c.get("st", "rule") != "rule": o["st"] = c["st"]
    if c["rev"]: o["rev"] = c["rev"]
    return o

def totals(table):
    t = {"primary": dict(collections.Counter(c["p"] for c in table.values())),
         "with_second_role": sum(1 for c in table.values() if c.get("a")),
         "browse": {r: sum(1 for c in table.values() if c["p"] == r or r in c.get("a", [])) for r in dish.ROLES},
         "breakfast": sum(1 for c in table.values() if c.get("bk")), "stew_or_curry": sum(1 for c in table.values() if c.get("stew")),
         "review": sum(1 for c in table.values() if c.get("rev")),
         "status": {"rule-classified": sum(1 for c in table.values() if c.get("st", "rule") == "rule" and not c.get("rev")),
                    "ai-reviewed": sum(1 for c in table.values() if c.get("st") == "ai-reviewed"),
                    "human-verified": sum(1 for c in table.values() if c.get("st") == "human-verified"),
                    "held": sum(1 for c in table.values() if c.get("rev"))}}
    return t

def input_fingerprint(recs):
    """What the dish rules read from the export: name, ingredients, steps and the app's course tags. Tags load late in the app, so an export taken too early has none."""
    rows = [[r["id"], r["n"], r.get("i"), r.get("st"), sorted(r.get("tags") or [])] for r in sorted(recs, key=lambda r: r["id"])]
    return hashlib.sha256(json.dumps(rows, ensure_ascii=False, separators=(",", ":")).encode("utf8")).hexdigest()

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
                "   st = how it was decided: absent = rule-classified, 'ai-reviewed' = AI reviewers (not checked by a person), 'human-verified'.\n"
                "   rev = held for review (reason): keep it findable by search, but do not list it under a role. component = a preparation. Not loaded by the app. */\n")
        f.write('window.RDISH={"version":1,"count":%d,"r":{\n' % len(out))
        f.write(",\n".join("%d:%s" % (i, json.dumps(c, ensure_ascii=False, separators=(",", ":"))) for i, c in out.items()))
        f.write("\n}};\n")
    rev = [(i, c) for i, c in sorted(table.items()) if c["rev"]]
    with open(P("dish-review-list.md"), "w", encoding="utf8", newline="\n") as f:
        f.write("# Dish types held for review\n\nBuilt by build_dish.py. %d recipes. The table carries a tentative placement for each, but it must not be shown under a role until someone decides.\nThey stay findable by title and ingredients. Decide in dish-corrections.json.\n\n| id | recipe | placed as | why held |\n|---|---|---|---|\n" % len(rev))
        for i, c in rev: f.write("| %d | %s | %s | %s |\n" % (i, names[i].replace("|", "/"), c["p"], c["rev"]))
    man = {"table_sha256": sha(P("dishes.js")), "rules_sha256": sha(P("dish.py")), "corrections_sha256": sha(P("dish-corrections.json")),
           "protein_table_sha256": sha(P("classes.js")), "input_sha256": input_fingerprint(recs), "count": len(out), "corrections": nfix, "totals": totals(out)}
    json.dump(man, open(P("dish-manifest.json"), "w", encoding="utf8", newline="\n"), indent=1, sort_keys=True)
    if "--stats" in sys.argv: print(json.dumps(man["totals"], indent=1))
    print("wrote dishes.js:", len(out), "recipes;", len(rev), "held for review;", nfix, "corrections")

if __name__ == "__main__": main()
