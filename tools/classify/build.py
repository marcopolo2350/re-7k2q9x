"""Build the protein classification table (Stage 1).

    python tools/classify/build.py            reads tools/classify/.input/recipes.json (see README), writes classes.js + review-list.md
    python tools/classify/build.py --stats    also prints the counts

The table is keyed by recipe id. It is a separate file: no recipe, photo, translation or saved data is read for writing or changed.
"""
import json, os, re, sys, hashlib, collections
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import rules, roles, diet
from rules import FLESH, line_hits, flav_group, unreadable, norm

SEAFOOD = ["fish", "shellfish"]
NOFLAG = {"unspecified meat", "game & other meat"}   # too vague to cross-check against titles and steps

def classify_recipe(r):
    per, flav = roles.classify(r)
    main = sorted(g for g in FLESH if g in per and per[g]["role"] == "main")
    minor = sorted(g for g in FLESH if g in per and per[g]["role"] == "minor")
    fl = sorted({flav_group(w) for w in flav} - set(main) - set(minor))
    subs = {g: sorted(per[g]["subs"]) for g in main + minor}
    why = {g: per[g]["why"] for g in main + minor}
    a = diet.states(r)                       # gluten, dairy, eggs, nuts: 0 not named, 1 may contain, 2 contains
    honey = any(re.search(r"\bhoney\b", norm(i[2])) and not re.search(r"honeydew|honeycomb candy|black honey|asal eswed", norm(i[2])) for i in r["i"])
    # safety checks: never trust an ingredient list that contradicts the title or the steps
    present = set(main) | set(minor) | set(fl)
    named = [g for g in rules.name_hits(r) if g in FLESH and g not in NOFLAG and g not in present]
    stepg = set(); notpork = rules.no_pork_cured(r)
    for st in r.get("st") or []:
        if main: st = re.sub(r"(?<!beef )\bsteaks?\b", " ", st, flags=re.I)   # "turn the steaks" refers to the recipe's own protein
        if notpork: st = rules.CUREDWORD.sub(" ", norm(st))
        h, _ = line_hits(st, "", rules.savoury(r)); stepg |= {g for g, _ in h if g in FLESH}
    stepg = sorted(stepg - present - NOFLAG)
    # a flavouring the steps name (dashi, fish sauce, gelatin, lard, a meat stock) that no ingredient line has: held for review, not asserted
    stepf = {}
    for st in r.get("st") or []:
        for w, g in rules.step_flavour(st):
            if g in present or g in stepg: continue
            if g == "other animal product" and present: continue      # gelatin in a dish that already has meat changes no label
            stepf.setdefault(g, w)
    bad = [i[2] for i in r["i"] if unreadable(i[2])]
    stock = any(rules.UNSPEC_STOCK.search(norm(i[2])) and not rules.STOCK_SOURCE.search(norm(i[2])) for i in r["i"])
    flags = []
    if named: flags.append("title names " + ", ".join(named) + " but no ingredient line has it")
    if stepg: flags.append("steps mention " + ", ".join(stepg) + " but no ingredient line has it")
    if stepf: flags.append("steps name " + ", ".join(sorted(set(stepf.values()))) + " but no ingredient line has it")
    if bad: flags.append("unreadable ingredient line: " + "; ".join(repr(b) for b in bad[:3]))
    if stock and not (main or minor): flags.append("broth or stock with no source named")
    vegq, veganq = rules.packaged(r)
    if vegq and not (main or minor or fl): flags.append("packaged product, contents not known: " + "; ".join(vegq))
    out = {"m": main, "n": minor, "f": fl, "s": subs, "w": why, "a": a, "e": False, "d": False, "h": honey,
           "fg": sorted(set(named) | set(stepg) | set(stepf)), "flag": " | ".join(flags), "vq": veganq}
    return out

def finish(c):
    """Vegetarian and vegan are derived last, so corrections flow through them."""
    animal = c["m"] or c["n"] or c["f"]
    c["e"] = c["a"]["e"] == 2; c["d"] = c["a"]["d"] == 2
    milkegg = c["a"]["d"] or c["a"]["e"]     # "may contain" withholds vegan too
    c["veg"] = bool(not animal and not c["flag"])
    c["vegan"] = bool(c["veg"] and not milkegg and not c["h"] and not c.get("vq"))
    if not (c["veg"] and not c["e"] and not c["d"] and not c["h"]): c["vq"] = []     # only recorded where it is what withholds vegan
    return c

def apply_corrections(table, corr):
    for rid, fix in corr.get("recipes", {}).items():
        c = table[int(rid)]
        for k in ("m", "n", "f", "s", "h", "fg", "vq"):
            if k in fix: c[k] = fix[k]
        for k in ("e", "d"):
            if k in fix: c["a"][k] = 2 if fix[k] else 0
        for k, v in fix.get("a", {}).items():
            if k not in diet.KEYS or v not in (0, 1, 2): raise SystemExit(f"correction {rid}: a.{k} must be 0, 1 or 2")
            c["a"][k] = v
        if not fix.get("by") or not fix.get("evidence"): raise SystemExit(f"correction {rid}: needs 'by' and 'evidence'")
        if fix.get("reviewed"): c["flag"] = ""; c["fg"] = fix.get("fg", [])
        if fix.get("flag"): c["flag"] = fix["flag"]          # what the text leaves open: never vegetarian or vegan until settled
        c["rev"] = fix.get("status", "ai-reviewed")

def compact(c):
    o = {}
    for k in ("m", "n", "f", "fg"):
        if c[k]: o[k] = c[k]
    if c["s"]: o["s"] = c["s"]
    for k in ("e", "d", "h", "veg", "vegan"):
        if c[k]: o[k] = 1
    if c["flag"]: o["flag"] = c["flag"]
    if c.get("vq"): o["vq"] = c["vq"]
    if c.get("rev"): o["rev"] = c["rev"]
    return o

def own_row(r):
    """The row of one recipe the person typed in, as own.js makes it in the app: a table row plus its class code."""
    c = finish(classify_recipe(r)); o = compact(c); o["a"] = diet.encode(c["a"]); return o

def build(recipes, corr):
    table = {r["id"]: classify_recipe(r) for r in recipes}
    apply_corrections(table, corr)
    for c in table.values(): finish(c)
    return table

RULE_FILES = ["rules.py", "roles.py", "diet.py", "build.py", "corrections.json"]

def file_sha(name):
    """sha256 of a file in this folder, with line endings normalised so a Windows checkout gives the same answer."""
    return hashlib.sha256(open(os.path.join(HERE, name), "rb").read().replace(b"\r\n", b"\n")).hexdigest()

def recipe_fingerprint(r):
    """Fingerprint of the fields of one recipe that the classification reads. A hash only: no recipe text is stored."""
    ing = [[x[0], x[1], x[2], x[3]] for x in r["i"]]
    blob = json.dumps([r["id"], r["n"], r.get("s"), r.get("t"), ing, r.get("st")], ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(blob.encode("utf8")).hexdigest()[:12]

def input_fingerprint(recipes):
    per = {str(r["id"]): recipe_fingerprint(r) for r in sorted(recipes, key=lambda r: r["id"])}
    return hashlib.sha256(json.dumps(per, separators=(",", ":")).encode()).hexdigest(), per

def totals(rows):
    """Headline counts from compact table rows (the form stored in classes.js)."""
    rows = list(rows)
    t = {"recipes": len(rows), "vegetarian": sum(1 for c in rows if c.get("veg")), "vegan": sum(1 for c in rows if c.get("vegan")),
         "flagged": sum(1 for c in rows if c.get("flag")), "vegan_withheld": sum(1 for c in rows if c.get("vq")), "with_main": sum(1 for c in rows if c.get("m")),
         "any_flesh": sum(1 for c in rows if c.get("m") or c.get("n")),
         "flavour_only": sum(1 for c in rows if c.get("f") and not c.get("m") and not c.get("n")),
         "eggs": sum(1 for c in rows if c.get("e")), "dairy": sum(1 for c in rows if c.get("d")), "honey": sum(1 for c in rows if c.get("h"))}
    for k, name in (("m", "main"), ("n", "minor"), ("f", "flavour"), ("fg", "named_only")):
        t[name] = {g: sum(1 for c in rows if g in c.get(k, [])) for g in FLESH + ["other animal product"]}
    return t

def allergen_totals(table):
    return {diet.NAMES[k]: {"contains": sum(1 for c in table.values() if c["a"][k] == 2), "may_contain": sum(1 for c in table.values() if c["a"][k] == 1),
                            "not_named": sum(1 for c in table.values() if c["a"][k] == 0)} for k in diet.KEYS}

def write_manifest(recipes, table):
    insha, per = input_fingerprint(recipes)
    ver = ""
    try: ver = re.search(r'VERSION *= *"([^"]+)"', open(os.path.join(HERE, "..", "..", "sw.js"), encoding="utf8").read()).group(1)
    except Exception: pass
    man = {"about": "Fingerprints that let the committed table be checked without the recipe export. Generated by build.py; do not edit by hand.",
           "table_sha256": file_sha("classes.js"),
           "rules_sha256": {f: file_sha(f) for f in RULE_FILES},
           "totals": totals(json.loads(json.dumps(compact(c))) for c in table.values()), "allergens": allergen_totals(table),
           "input": {"how": "python tools/classify/export.py (recipe list as built by the running app, fresh browser profile)",
                     "fields": ["id", "n", "s", "t", "i", "st"], "app_build": ver, "count": len(per), "sha256": insha, "recipes": per}}
    open(os.path.join(HERE, "manifest.json"), "w", encoding="utf8", newline="\n").write(json.dumps(man, ensure_ascii=False, indent=1) + "\n")

def main():
    src = os.path.join(HERE, ".input", "recipes.json")
    if not os.path.exists(src): sys.exit("No recipe export. Run: python tools/classify/export.py")
    recipes = json.load(open(src, encoding="utf8"))
    corr = json.load(open(os.path.join(HERE, "corrections.json"), encoding="utf8"))
    table = build(recipes, corr)
    ids = sorted(table)
    body = ",\n".join(f'{i}:{json.dumps(compact(table[i]), ensure_ascii=False, separators=(",", ":"))}' for i in ids)
    idhash = hashlib.sha256(",".join(map(str, ids)).encode()).hexdigest()[:16]
    head = ("/* Rose's EATS protein classification, Stage 1. GENERATED by tools/classify/build.py - do not edit by hand.\n"
            "   Keyed by recipe id. m = main proteins, n = minor, f = flavour only (stock, fish sauce, gelatin...), s = sub-types,\n"
            "   e/d/h = eggs/dairy/honey, veg/vegan, flag = needs human review (never veg or vegan), fg = proteins the title or steps name,\n"
            "   vq = packaged products that may contain milk or egg (vegetarian, but vegan is withheld until checked).\n"
            "   Include a protein: it is in m. Exclude a protein: it is in m, n, f or fg.\n"
            "   a = one character per recipe, in ascending id order, for gluten, dairy, eggs and nuts (diet.py): code - 40 in base 3, digits g d e n,\n"
            "   0 not named in the recipe, 1 may contain, 2 contains; \"~\" stands for code 92. 0 is not an allergy check. */\n")
    codes = json.dumps("".join(diet.encode(table[i]["a"]) for i in ids))
    js = head + f'window.RCLASS={{"version":1,"count":{len(ids)},"ids":"{idhash}","a":{codes},"r":{{\n{body}\n}}}};\n'
    open(os.path.join(HERE, "classes.js"), "w", encoding="utf8", newline="\n").write(js)
    by = {r["id"]: r for r in recipes}
    fl = [i for i in ids if table[i]["flag"]]
    lines = ["# Recipes needing human review (generated)", "", f"{len(fl)} of {len(ids)} recipes. None of these is labelled vegetarian or vegan until reviewed.",
             "To settle one, add it to corrections.json with what it really contains and \"reviewed\": true, then rebuild.", "", "| id | Recipe | Why | Read so far | Ingredients (start) |", "|---|---|---|---|---|"]
    for i in fl:
        c = table[i]; r = by[i]
        got = "; ".join(x for x in ["main " + ", ".join(c["m"]) if c["m"] else "", "minor " + ", ".join(c["n"]) if c["n"] else "", "flavour " + ", ".join(c["f"]) if c["f"] else ""] if x) or "no animal protein"
        ing = ", ".join(x[2] for x in r["i"][:7]).replace("|", "/")
        lines.append(f'| {i} | {r["n"].replace("|", "/")} | {c["flag"].replace("|", ";")} | {got} | {ing[:160]} |')
    vq = [i for i in ids if table[i].get("vq")]
    lines += ["", "# Vegetarian recipes where vegan is withheld (generated)", "", f"{len(vq)} recipes use a packaged product that often contains milk or egg. They stay vegetarian; none is labelled vegan until the product is checked.",
              "To settle one, add it to corrections.json with \"vq\": [] (and \"d\" or \"e\": true if the product does contain milk or egg), then rebuild.", "", "| id | Recipe | Product |", "|---|---|---|"]
    lines += [f'| {i} | {by[i]["n"].replace("|", "/")} | {"; ".join(table[i]["vq"])} |' for i in vq]
    open(os.path.join(HERE, "review-list.md"), "w", encoding="utf8", newline="\n").write("\n".join(lines) + "\n")
    print("classes.js:", len(ids), "recipes,", len(js) // 1024, "KB; flagged for review:", len(fl))
    write_manifest(recipes, table)
    if "--stats" in sys.argv:
        C = collections.Counter
        print("group | main | minor | flavour only | named by title/steps only")
        for g in FLESH + ["other animal product"]:
            print(f'{g:24s}{sum(g in c["m"] for c in table.values()):6d}{sum(g in c["n"] for c in table.values()):6d}{sum(g in c["f"] for c in table.values()):6d}{sum(g in c["fg"] for c in table.values()):6d}')
        T = list(table.values())
        fleshy = [c for c in T if c["m"] or c["n"]]
        print("any flesh (main or minor):", len(fleshy), "| with a main:", sum(bool(c["m"]) for c in T), "| minor only:", sum(bool(c["n"]) and not c["m"] for c in T))
        print("flavour only, no flesh:", sum(bool(c["f"]) and not c["m"] and not c["n"] for c in T))
        print("vegetarian:", sum(c["veg"] for c in T), "| vegan:", sum(c["vegan"] for c in T), "| vegan withheld (packaged):", sum(bool(c.get("vq")) for c in T), "| flagged:", len(fl), "| flagged with no animal read:", sum(bool(c["flag"]) and not (c["m"] or c["n"] or c["f"]) for c in T))
        print("flag reasons:", C(re.split(r" [a-z&, ]+ but| line:| with no", p)[0] for c in T if c["flag"] for p in c["flag"].split(" | ")).most_common())
        print("allergens:", json.dumps(allergen_totals(table)))
        print("eggs:", sum(c["e"] for c in T), "dairy:", sum(c["d"] for c in T), "honey:", sum(c["h"] for c in T))
        sub = C((g, s) for c in T for g in c["m"] for s in c["s"].get(g, []))
        for g in ["beef", "chicken", "pork", "fish", "shellfish"]:
            print(" ", g, "main sub-types:", ", ".join(f"{s} {n}" for (gg, s), n in sorted(sub.items(), key=lambda x: -x[1]) if gg == g))
        print("why main:", C(c["w"].get(g, "correction") for c in T for g in c["m"]).most_common()); print("why minor:", C(c["w"].get(g, "correction") for c in T for g in c["n"]).most_common())

if __name__ == "__main__":
    main()
