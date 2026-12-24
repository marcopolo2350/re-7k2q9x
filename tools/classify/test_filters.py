"""Permanent regression tests for the stand-alone filter engine (Stage 3b).

    python tools/classify/test_filters.py        (after tools/classify/export.py; needs Node)

A: the engine (filters.js, run by Node) and the reference (filter_reference.py) must return the same recipe ids for every case.
B: fixed rules, checked on the reference: held recipes, own recipes, exclusions, duplicates, nothing lost.
C: the recorded browser run (filter-parity.json, written by filter_parity.py) must still describe these tables and this engine.
Expected results are computed from the tables every time. No count is written into a test.
"""
import hashlib, json, os, subprocess, sys, unittest
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import build_dish, filter_reference as FR
P = build_dish.P
PROT = build_dish.load_protein(); DISH = build_dish.load_dishes()
if not os.path.exists(P(".input/recipes.json")): sys.exit("tools/classify/.input/recipes.json is missing: run tools/classify/export.py first (no test is skipped)")
RECS = [{"id": r["id"], "n": r["n"], "t": r["t"], "tags": r["tags"]} for r in json.load(open(P(".input/recipes.json"), encoding="utf8"))]
IDS = [r["id"] for r in RECS]

# Stand-ins for recipes the user added (ids from 1001, as the app numbers them): one per "Type", then the cases that matter for
# reading their ingredients. i = [amount, unit, item, note], the shape the app keeps.
_OWN = [("soup", "Own chicken soup", [[1, "lb", "chicken thighs", ""], [2, "", "carrots", ""]]),
        ("comfort", "Own beef bake", [[1, "lb", "ground beef", ""], [1, "cup", "cheddar cheese", ""]]),
        ("light", "Own shrimp plate", [[1, "lb", "shrimp", ""], [1, "", "lemon", ""]]),
        ("lunch", "Own tomato sandwich", [[2, "slice", "bread", ""], [1, "", "tomato", ""], [1, "tbsp", "olive oil", ""]]),
        ("quick", "Own steak", [[2, "", "ribeye steaks", ""], [1, "tbsp", "butter", ""]]),
        ("prep", "Own pork rice", [[1, "lb", "pork shoulder", ""], [2, "cup", "rice", ""]]),
        ("breakfast", "Own oats", [[1, "cup", "oats", ""], [1, "cup", "milk", ""]]),
        ("treats", "Own cookies", [[2, "cup", "flour", ""], [1, "cup", "sugar", ""], [2, "", "eggs", ""], [1, "cup", "butter", ""]]),
        ("not-a-type", "Own lamb", [[2, "lb", "lamb shoulder", ""]]),
        ("comfort", "Own nothing written", []),                                                     # no ingredient lines: nothing can be read
        ("soup", "Own pot", [[4, "cup", "stock", ""], [2, "", "potatoes", ""]]),                     # stock with no source: in doubt
        ("comfort", "Own noodles", [[8, "oz", "rice noodles", ""], [2, "tbsp", "fish sauce", ""]]),  # fish as a flavouring only
        ("treats", "Own brownies", [[1, "cup", "flour", ""], [1, "cup", "chocolate", ""], [1, "cup", "sugar", ""]]),   # vegan withheld
        ("light", "Own chicken salad", [[2, "", "lettuce", ""], [1, "", "cucumber", ""]]),           # title names chicken, no line has it
        ("light", "Own pasta", [[8, "oz", "spaghetti", ""], [1, "cup", "parmesan", ""]])]            # rennet cheese: vegetarian withheld
OWN = [{"id": 1001 + k, "n": n, "mine": True, "c": c, "t": 20 + 5 * k, "s": 4, "tags": [], "i": i, "st": ["Cook it."]} for k, (c, n, i) in enumerate(_OWN)]
import build
OWNROWS = {o["id"]: (build.own_row(o) if o["i"] else None) for o in OWN}   # the Python rules themselves
STRAY = [{"id": 999999, "n": "Not in the tables", "t": 10, "tags": []}]     # cannot happen today; must never be shown under a claim
FAV = IDS[::37][:60] + [1002, 1008]
ALL = RECS + OWN + STRAY + RECS[:25]                                         # the last part repeats 25 recipes on purpose
TAGS = sorted({t for r in RECS for t in r["tags"]})
CASES = FR.cases(TAGS)
REF = FR.Reference(ALL, PROT, DISH, FAV, OWNROWS)
EXPECT = FR.run_all(REF, CASES)

def run_engine():
    os.makedirs(P(".input"), exist_ok=True)
    json.dump({"recipes": ALL, "cases": CASES, "fav": FAV}, open(P(".input/filter-in.json"), "w", encoding="utf8"), ensure_ascii=False)
    p = subprocess.run(["node", P("filter_run.mjs"), P(".input/filter-in.json"), P(".input/filter-out.json")], capture_output=True, text=True, timeout=600)
    if p.returncode: raise SystemExit("node could not run the engine: " + p.stderr[-800:])
    return json.load(open(P(".input/filter-out.json"), encoding="utf8"))
GOT = run_engine()
run = lambda sel, **kw: REF.run(sel, kw.get("x"), kw.get("pf", False))
sha = build_dish.sha

class A_EngineMatchesReference(unittest.TestCase):
    def test_every_case_by_recipe_id(self):
        self.assertEqual(len(GOT), len(CASES)); self.assertGreater(len(CASES), 10000)
        bad = [(c, {k: (len(e[k]), len(g[k])) for k in "lhug" if e[k] != g[k]}) for c, e, g in zip(CASES, EXPECT, GOT) if e != g]
        self.assertEqual(bad[:5], [], "%d of %d cases differ" % (len(bad), len(CASES)))
    def test_the_cases_are_not_trivial(self):
        nonempty = sum(1 for e in EXPECT if e["l"]); held = sum(1 for e in EXPECT if e["h"]); unch = sum(1 for e in EXPECT if e["u"])
        self.assertGreater(nonempty, 3000); self.assertGreater(held, 1000); self.assertGreater(unch, 500)
        self.assertGreater(sum(1 for e in EXPECT if not e["l"]), 100)

class B_Rules(unittest.TestCase):
    def test_no_filter_returns_every_recipe_once(self):
        r = run({}); self.assertEqual(sorted(r["l"]), sorted(IDS + [o["id"] for o in OWN] + [999999]))
        self.assertEqual(len(set(IDS)), 5306); self.assertEqual((r["h"], r["u"]), ([], []))
    def test_no_id_twice_anywhere(self):
        for e in GOT:
            for k in "lhu": self.assertEqual(len(e[k]), len(set(e[k])))
            self.assertFalse(set(e["l"]) & set(e["h"]) or set(e["l"]) & set(e["u"]) or set(e["h"]) & set(e["u"]))
    def test_held_never_under_a_role_or_attribute(self):
        held = {i for i, d in DISH.items() if d.get("rev")}; self.assertEqual(len(held), build_dish.totals(DISH)["review"])
        for c, e in zip(CASES, GOT):
            t = FR.Reference.tidy(c["sel"])[0]; dish_on = any(t[k] for k in ("roles", "bk", "stew") if c.get("x") != k)
            if dish_on: self.assertFalse(held & set(e["l"]), c)
            self.assertTrue(set(e["h"]) <= held, c)
    def test_held_stay_in_every_list_without_a_dish_choice(self):
        held = {i for i, d in DISH.items() if d.get("rev")}
        self.assertTrue(held <= set(run({})["l"]))
        for sel in ({"protein": ["chicken"]}, {"diet": ["vegetarian"]}, {"exclude": ["seafood"]}, {"time": 30}):
            with_role = run(dict(sel, roles=list(FR.ROLES))); without = run(sel)
            # choosing every role at once hides exactly the held recipes, and the held list hands exactly those back
            self.assertEqual(set(without["l"]) - set(with_role["l"]), set(with_role["h"]) | ({999999} & set(without["l"])), sel)
            self.assertTrue(set(with_role["h"]) <= held)
    def test_held_notice_respects_the_other_choices(self):
        r = run({"protein": ["chicken"], "roles": ["main"], "time": 30}); held = set(r["h"])
        self.assertTrue(held); self.assertLess(len(held), 510)
        t = {x["id"]: x["t"] for x in RECS}
        for i in held:
            self.assertIn("chicken", PROT[i].get("m", [])); self.assertLessEqual(t[i], 30); self.assertTrue(DISH[i].get("rev"))
        want = {i for i in IDS if DISH[i].get("rev") and "chicken" in PROT[i].get("m", []) and t[i] and t[i] <= 30}
        self.assertEqual(held, want)
    def test_second_roles_listed_once(self):
        two = [i for i, d in DISH.items() if not d.get("rev") and "main" in d.get("a", []) and d["p"] == "soup"]
        self.assertTrue(two)
        r = run({"roles": ["soup", "main"]}); self.assertEqual(len(r["l"]), len(set(r["l"])))
        for i in two[:20]: self.assertEqual(r["l"].count(i), 1); self.assertIn(i, run({"roles": ["main"]})["l"]); self.assertIn(i, run({"roles": ["soup"]})["l"])
        pf = run({"roles": ["main"]}, pf=True)["l"]; prim = [DISH[i]["p"] == "main" if i in DISH else True for i in pf]
        self.assertEqual(prim, sorted(prim, reverse=True)); self.assertEqual(sorted(pf), sorted(run({"roles": ["main"]})["l"]))
    def test_include_is_main_protein_and_exclude_is_any_role(self):
        broth = [i for i, p in PROT.items() if "chicken" in p.get("f", []) and "chicken" not in p.get("m", [])]
        self.assertTrue(broth)
        inc = set(run({"protein": ["chicken"]})["l"]); exc = set(run({"exclude": ["chicken"]})["l"])
        self.assertFalse(inc & set(broth)); self.assertFalse(exc & set(broth))
        for tok in FR.PROTEINS + ["seafood"]:
            left = set(run({"exclude": [tok]})["l"]); names = ["fish", "shellfish"] if tok == "seafood" else [tok]
            for i in left & set(PROT):
                self.assertFalse(any(n in PROT[i].get(k, []) for n in names for k in ("m", "n", "f", "fg")), (tok, i))
    def test_identity_not_protein_decides_the_role(self):
        names = {r["id"]: r["n"] for r in RECS}
        dips = [i for i in IDS if names[i].lower().endswith(" dip") and not DISH[i].get("rev") and PROT[i].get("m")]
        self.assertTrue(dips); mains = set(run({"roles": ["main"]})["l"])
        for i in dips:
            if "main" not in [DISH[i]["p"]] + DISH[i].get("a", []): self.assertNotIn(i, mains)
    def test_vegetarian_and_vegan_never_show_flagged_or_withheld(self):
        own = {o["id"] for o in OWN}                                # own recipes are not in the table; they have their own tests below
        veg = set(run({"diet": ["vegetarian"]})["l"]) - own; vegan = set(run({"diet": ["vegan"]})["l"]) - own
        self.assertTrue(vegan <= veg)
        for i in veg: self.assertFalse(PROT[i].get("flag")); self.assertFalse(PROT[i].get("m") or PROT[i].get("n") or PROT[i].get("f"))
        for i in vegan: self.assertFalse(PROT[i].get("vq") or PROT[i].get("e") or PROT[i].get("d") or PROT[i].get("h"))
        self.assertEqual(len(veg), sum(1 for p in PROT.values() if p.get("veg"))); self.assertEqual(len(vegan), sum(1 for p in PROT.values() if p.get("vegan")))
    def test_own_recipes_use_the_type_the_user_chose(self):
        own = {}
        for o in OWN: own.setdefault(o["c"], o["id"])
        soup = run({"roles": ["soup"]})["l"]; main = run({"roles": ["main"]})["l"]; des = run({"roles": ["dessert"]})["l"]; snack = run({"roles": ["snack"]})["l"]
        self.assertIn(own["soup"], soup); self.assertNotIn(own["soup"], main)
        for c in ("comfort", "light", "lunch", "quick", "prep", "breakfast", "not-a-type"): self.assertIn(own[c], main)
        self.assertIn(own["treats"], des); self.assertIn(own["treats"], snack)
        self.assertIn(own["breakfast"], run({"bk": True})["l"]); self.assertNotIn(own["lunch"], run({"bk": True})["l"])
        self.assertIn(own["comfort"], run({"fav": True})["l"])
        for e in EXPECT: self.assertFalse(set(e["h"]) & {o["id"] for o in OWN})          # an own recipe is never "held"
    def test_own_recipes_are_read_from_their_ingredients(self):
        I = {o["n"]: o["id"] for o in OWN}; L = lambda sel: run(sel)["l"]; U = lambda sel: run(sel)["u"]
        self.assertIn(I["Own chicken soup"], L({"protein": ["chicken"]})); self.assertIn(I["Own beef bake"], L({"protein": ["beef"], "roles": ["main"]}))
        self.assertIn(I["Own shrimp plate"], L({"protein": ["seafood"]})); self.assertIn(I["Own steak"], L({"protein": ["beef:steak"]}))
        self.assertNotIn(I["Own beef bake"], L({"protein": ["chicken"]})); self.assertNotIn(I["Own beef bake"], U({"protein": ["chicken"]}))
        veg = L({"diet": ["vegetarian"]}); vegan = L({"diet": ["vegan"]})
        for n in ("Own tomato sandwich", "Own oats", "Own cookies", "Own brownies"): self.assertIn(I[n], veg, n)
        self.assertIn(I["Own tomato sandwich"], vegan)
        for n in ("Own oats", "Own cookies"): self.assertNotIn(I[n], vegan, n); self.assertNotIn(I[n], U({"diet": ["vegan"]}), n)      # milk, eggs: settled, not vegan
        for n in ("Own chicken soup", "Own beef bake", "Own shrimp plate", "Own noodles"):                                             # an animal product was read
            self.assertNotIn(I[n], veg, n); self.assertNotIn(I[n], U({"diet": ["vegetarian"]}), n)
        self.assertNotIn(I["Own noodles"], L({"exclude": ["seafood"]})); self.assertNotIn(I["Own noodles"], U({"exclude": ["seafood"]}))   # fish sauce counts
        self.assertIn(I["Own beef bake"], L({"exclude": ["seafood"]})); self.assertNotIn(I["Own beef bake"], L({"exclude": ["dairy"]}))
        self.assertIn(I["Own tomato sandwich"], L({"exclude": ["eggs"], "roles": ["main"]}))
    def test_an_own_recipe_that_cannot_be_settled_is_never_assumed(self):
        I = {o["n"]: o["id"] for o in OWN}
        open_ = [I[n] for n in ("Own nothing written", "Own pot", "Own chicken salad", "Own pasta")]
        self.assertIsNone(OWNROWS[I["Own nothing written"]])
        for n in ("Own pot", "Own chicken salad", "Own pasta"): self.assertTrue(OWNROWS[I[n]].get("flag"), n)
        for sel in ({"diet": ["vegetarian"]}, {"diet": ["vegan"]}, {"diet": ["vegetarian", "vegan"], "exclude": ["pork"]}):       # diet: any doubt leaves it open
            r = run(sel)
            for i in open_:
                self.assertNotIn(i, r["l"], (sel, i))
                if not all(REF.own_diet(i, d) == "no" for d in sel["diet"]): self.assertIn(i, r["u"], (sel, i))
        # leave out: open only when an ingredient cannot be identified (nothing written, a stock with no source)
        r = run({"exclude": ["seafood"]})
        for n in ("Own nothing written", "Own pot"): self.assertIn(I[n], r["u"], n); self.assertNotIn(I[n], r["l"], n)
        for n in ("Own chicken salad", "Own pasta"): self.assertIn(I[n], r["l"], n)             # a doubt about rennet or a title says nothing about seafood
        self.assertNotIn(I["Own chicken salad"], run({"exclude": ["chicken"]})["l"]); self.assertNotIn(I["Own chicken salad"], run({"exclude": ["chicken"]})["u"])   # the title names it: left out
        # protein: open only when nothing was read, or the title names it and no line has it
        r = run({"protein": ["chicken"]})
        for n in ("Own nothing written", "Own chicken salad"): self.assertIn(I[n], r["u"], n); self.assertNotIn(I[n], r["l"], n)
        for n in ("Own pot", "Own pasta"): self.assertNotIn(I[n], r["u"], n); self.assertNotIn(I[n], r["l"], n)
        self.assertEqual(run({"protein": ["beef"]})["u"], [I["Own nothing written"]])
        self.assertIn(I["Own brownies"], run({"diet": ["vegan"]})["u"]); self.assertNotIn(I["Own brownies"], run({"diet": ["vegan"]})["l"])     # chocolate: label not known
        self.assertNotIn(I["Own pasta"], run({"exclude": ["dairy"]})["u"])                                                                 # parmesan is dairy: settled
        u = run({"roles": ["soup"], "exclude": ["eggs"]})["u"]                             # own recipes: only the pot. Library recipes here are the ones that may contain eggs (since 2026-12-24)
        self.assertEqual([i for i in u if 1001 <= i < 2000], [I["Own pot"]])
        codes = FR.load_codes(PROT); self.assertTrue([i for i in u if i in codes])
        for i in u:
            if i in codes: self.assertEqual(codes[i]["eggs"], "may", i)
        for e, c in zip(EXPECT, CASES):                                                   # nothing is "not yet checked" unless a protein, diet or exclude choice is on
            if not (c["sel"].get("protein") or c["sel"].get("diet") or c["sel"].get("exclude")): self.assertEqual(e["u"], [], c)
    def test_a_recipe_missing_from_the_tables_is_never_shown_under_a_claim(self):
        self.assertIn(999999, run({})["l"]); self.assertIn(999999, run({"time": 15})["l"])
        for sel in ({"roles": ["main"]}, {"bk": True}, {"protein": ["chicken"]}, {"diet": ["vegetarian"]}, {"exclude": ["fish"]}):
            self.assertNotIn(999999, run(sel)["l"], sel)
    def test_empty_results_are_empty_not_errors(self):
        for sel in ({"protein": ["chicken"], "exclude": ["chicken"]}, {"protein": ["chicken"], "diet": ["vegan"]}, {"roles": ["drink"], "protein": ["beef"], "stew": True}):
            r = run(sel); self.assertEqual(r["l"], [], sel)
    def test_unknown_saved_values_are_ignored_and_reported(self):
        r = run({"roles": ["brunch"], "protein": ["tofu"], "diet": ["keto"], "exclude": ["wheat"], "course": "mains", "mn": "chicken"})
        self.assertEqual(r["l"], run({})["l"]); self.assertEqual(sorted(r["g"]), ["diet:keto", "exclude:wheat", "protein:tofu", "roles:brunch"])
    def test_named_examples_follow_from_the_tables(self):
        t = {x["id"]: x["t"] for x in RECS}
        role = lambda i, x: not DISH[i].get("rev") and (DISH[i]["p"] == x or x in DISH[i].get("a", []))
        anyp = lambda i, names: any(n in PROT[i].get(k, []) for n in names for k in ("m", "n", "f", "fg"))
        want = {"chicken mains": [i for i in IDS if role(i, "main") and "chicken" in PROT[i].get("m", [])],
                "steak mains": [i for i in IDS if role(i, "main") and "beef" in PROT[i].get("m", []) and "steak" in PROT[i].get("s", {}).get("beef", [])],
                "seafood mains": [i for i in IDS if role(i, "main") and ({"fish", "shellfish"} & set(PROT[i].get("m", [])))],
                "vegetarian mains": [i for i in IDS if role(i, "main") and PROT[i].get("veg")],
                "mains, exclude seafood": [i for i in IDS if role(i, "main") and not anyp(i, ["fish", "shellfish"]) and i not in REF.may["seafood"]],     # its words may leave fish open: counted apart
                "chicken or beef mains, 30 minutes or less": [i for i in IDS if role(i, "main") and ({"chicken", "beef"} & set(PROT[i].get("m", []))) and t[i] and t[i] <= 30]}
        own = {o["id"] for o in OWN}
        for name, ids in want.items():
            self.assertEqual([i for i in run(FR.NAMED[name])["l"] if i not in own], ids, name); self.assertTrue(ids, name)

def source_times():
    """What each recipe's source says about its time (provenance.js), as the app uses it for "30 minutes or less"."""
    src = open(P("../../provenance.js"), encoding="utf8").read(); a = src.index("const PROV="); z = src.index("\n};", a) + 3
    js = src[a:z] + "\nprocess.stdout.write(JSON.stringify(Object.fromEntries(Object.entries(PROV).filter(([, p]) => p.t).map(([i, p]) => [i, p.t[0]]))))"
    return json.loads(subprocess.run(["node", "-"], input=js, capture_output=True, text=True, encoding="utf8", check=True).stdout)

class C_BrowserRunStillCurrent(unittest.TestCase):
    """filter_parity.py runs the same engine inside the real app in a browser and records what it compared. This fails if the
    tables or the engine changed after that run, so a stale browser result cannot pass unnoticed."""
    def test_recorded_browser_run_matches_these_files(self):
        self.assertTrue(os.path.exists(P("filter-parity.json")), "run tools/classify/filter_parity.py")
        rec = json.load(open(P("filter-parity.json"), encoding="utf8"))
        for name in ("filters.js", "classes.js", "dishes.js", "filter_reference.py", "own.js", "ownrules.js"): self.assertEqual(rec["files"][name], sha(P(name)), name + " changed since the browser run")
        self.assertEqual(rec["differences"], 0); self.assertEqual(rec["existing_filter_differences"], 0)
        self.assertGreater(rec["cases"], 10000); self.assertEqual(rec["recipes"], 5306)
        self.assertEqual(rec["cases_compared"], rec["cases"])
    def test_every_recipe_was_still_found_by_search(self):
        rec = json.load(open(P("filter-parity.json"), encoding="utf8")); t = rec["title_search"]; held = {i for i, d in DISH.items() if d.get("rev")}
        self.assertGreaterEqual(t["recipes_searched"], 5306); self.assertEqual(t["not_found_at_all"], [])
        self.assertEqual(t["not_found_by_the_full_title"], [])                      # Stage 3c fix: a title always finds its own recipe
        self.assertEqual(rec["own_rows_differing_from_the_python_rules"], [])
        self.assertEqual(rec["held"]["recipes"], len(held)); self.assertEqual(rec["held"]["not_found_by_any_ingredient"], []); self.assertEqual(rec["held"]["shown_with_a_role"], 0)
    def test_recorded_counts_are_what_the_tables_give_now(self):
        rec = json.load(open(P("filter-parity.json"), encoding="utf8")); said = source_times()
        self.assertGreater(len(said), 1000); plain = FR.Reference([{**r, "pt": said.get(str(r["id"]))} for r in RECS], PROT, DISH)
        for name, sel in FR.NAMED.items():
            r = plain.run(sel); self.assertEqual(rec["named"][name], {"recipes": len(r["l"]), "held": len(r["h"])}, name)

if __name__ == "__main__":
    unittest.main(verbosity=1)
