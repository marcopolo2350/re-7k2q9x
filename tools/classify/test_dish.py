"""Permanent regression tests for the dish-type classification (Stage 2).

    python tools/classify/test_dish.py

A: rules on single names. B: the committed table (dishes.js) against the protein table and its manifest; runs on a clean checkout.
C: scores against dish-validation.json when the recipe export is present. The exam rows are frozen: never tune rules on them.
"""
import json, os, sys, unittest
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import dish, build_dish
P = build_dish.P
D = build_dish.load_dishes(); PROT = build_dish.load_protein()
MAN = json.load(open(P("dish-manifest.json"), encoding="utf8"))
VAL = json.load(open(P("dish-validation.json"), encoding="utf8"))
HAVE = os.path.exists(P(".input/recipes.json"))
CORR = json.load(open(P("dish-corrections.json"), encoding="utf8"))
RECS = {r["id"]: r for r in json.load(open(P(".input/recipes.json"), encoding="utf8"))} if HAVE else {}

def d(name, prot=None, ings=(), steps=(), tags=()):
    return dish.classify_dish({"n": name, "i": [["", "", x, ""] for x in ings], "st": list(steps), "tags": list(tags)}, prot or {})
MEAT = {"m": ["chicken"]}

class A_Rules(unittest.TestCase):
    def test_name_head_decides(self):
        self.assertEqual(d("Peanut Sambal")["p"], "condiment")
        self.assertEqual(d("Chicken in Orange Sauce", MEAT)["p"], "main")
        self.assertEqual(d("Pork Chops with Garlic Cream Sauce", {"m": ["pork"]}, tags=["sides"])["p"], "main")
        self.assertEqual(d("Tomato Soup")["p"], "soup"); self.assertEqual(d("Greek Salad")["p"], "salad")
        self.assertEqual(d("Honey Mustard Salad Dressing")["p"], "condiment")
        self.assertEqual(d("Chocolate Cake", ings=["sugar", "flour", "cocoa"])["p"], "dessert")
        self.assertEqual(d("Pizza Dough")["p"], "component"); self.assertEqual(d("Chicken Stock", {"f": ["chicken"]})["p"], "component")
    def test_identity_decides_not_the_protein(self):
        """2026-12-17 decision: a main protein does not make a dish a main. The rules still never call a main-protein dish a side."""
        self.assertEqual(d("Crab Dip", {"m": ["shellfish"]})["p"], "appetizer")
        self.assertEqual(d("Buffalo Chicken Dip", MEAT)["p"], "appetizer")
        self.assertEqual(d("Shrimp Cocktail", {"m": ["shellfish"]})["p"], "appetizer")
        self.assertEqual(d("Bolognese Sauce", {"m": ["beef"]})["p"], "condiment")
        self.assertEqual(d("Chicken Noodle Soup", MEAT)["p"], "soup")
        self.assertEqual(d("Beef Stew", {"m": ["beef"]})["p"], "main"); self.assertEqual(d("Pork Chops", {"m": ["pork"]})["p"], "main")
        for name, tags in (("Chipotle Fried Chicken", ["sides"]), ("Roasted Vegetables with Chicken", ["sides"])):
            self.assertEqual(d(name, MEAT, tags=tags)["p"], "main", name)
    def test_weak_evidence_against_the_old_label_is_held(self):
        self.assertTrue(d("Chipotle Fried Chicken", MEAT, tags=["sides"])["rev"])
        self.assertFalse(d("Chipotle Fried Chicken", MEAT, tags=["mains"])["rev"])
    def test_old_label_is_only_a_weak_hint(self):
        self.assertEqual(d("Classic Meatloaf", {"m": ["beef"]}, tags=["drinks"])["p"], "main")
        self.assertEqual(d("Zhug", tags=["sides"])["p"], "condiment")
        self.assertTrue(d("Xyzzy", tags=["sides"])["rev"], "placed by the old label alone = held for review")
    def test_breakfast_and_stew_are_attributes(self):
        c = d("Breakfast Casserole", {"m": ["pork"]}); self.assertEqual((c["p"], c["bk"]), ("main", True))
        c = d("Beef Stew", {"m": ["beef"]}); self.assertEqual((c["p"], c["stew"]), ("main", True))
        self.assertEqual(d("Fluffy Pancakes", ings=["flour", "eggs", "milk"])["bk"], True)
    def test_second_roles_need_evidence(self):
        self.assertEqual(d("Tomato Soup")["a"], [])
        self.assertIn("main", d("Chicken Noodle Soup", MEAT, ings=["chicken", "egg noodles"])["a"])
        self.assertIn("main", d("Chicken Caesar Salad", MEAT)["a"])
        for c in D.values(): self.assertNotIn(c["p"], c.get("a", []))

class B_Table(unittest.TestCase):
    def test_every_recipe_has_one_valid_primary(self):
        self.assertEqual(set(D), set(PROT)); self.assertEqual(len(D), 5306)
        for i, c in D.items():
            self.assertIn(c["p"], dish.ROLES, i)
            for a in c.get("a", []): self.assertIn(a, dish.ROLES, i)
    def test_rules_never_place_a_main_protein_recipe_as_a_side(self):
        bad = [i for i, c in D.items() if PROT[i].get("m") and not c.get("st") and (c["p"] == "side" or "side" in c.get("a", []))]
        self.assertEqual(bad, [])
    def test_status_is_honest(self):
        """Three statuses. An AI review is never recorded as a person's check, and a held recipe carries no decided status."""
        fixes = {int(k): v for k, v in CORR.items() if k.isdigit()}
        for i, f in fixes.items():
            self.assertIn(f["status"], ("ai-reviewed", "human-verified"), i); self.assertTrue(f["by"] and f["evidence"], i)
            if f["status"] == "human-verified": self.assertNotIn("AI", f["by"], i)
            self.assertEqual(D[i].get("st"), f["status"], i); self.assertEqual(D[i]["p"], f["p"], i); self.assertNotIn("rev", D[i], i)
        for i, c in D.items():
            if "st" in c: self.assertIn(i, fixes, i)
            if c.get("rev"): self.assertNotIn("st", c, i)
        self.assertEqual(MAN["totals"]["status"]["human-verified"], sum(1 for f in fixes.values() if f["status"] == "human-verified"))
    def test_every_recipe_is_accounted_for(self):
        st = MAN["totals"]["status"]; self.assertEqual(st["rule-classified"] + st["ai-reviewed"] + st["human-verified"] + st["held"], 5306)
    def test_manifest_matches_committed_files(self):
        self.assertEqual(MAN["table_sha256"], build_dish.sha(P("dishes.js")))
        self.assertEqual(MAN["rules_sha256"], build_dish.sha(P("dish.py")))
        self.assertEqual(MAN["corrections_sha256"], build_dish.sha(P("dish-corrections.json")))
        self.assertEqual(MAN["protein_table_sha256"], build_dish.sha(P("classes.js")), "dish table was built on this protein table")
        self.assertEqual(MAN["totals"], build_dish.totals(D))
    def test_exam_and_tuning_sets_do_not_overlap(self):
        self.assertEqual(len(VAL["exam"]["rows"]), 150); self.assertFalse(set(VAL["exam"]["rows"]) & set(VAL["tuning"]["rows"]))

def score(rows, classified_only=False):
    r = w = n = 0
    for k, t in rows.items():
        c = D[int(k)]
        if classified_only and c.get("rev"): continue
        n += 1
        if c["p"] in t["p"]: r += 1
        elif c["p"] not in t["a"]: w += 1
    return r, w, n

@unittest.skipUnless(HAVE, "recipe export not present (see README)")
class C_Rebuild(unittest.TestCase):
    def test_table_is_what_the_rules_and_corrections_build(self):
        table = {i: dish.classify_dish(r, PROT[i]) for i, r in RECS.items()}
        build_dish.apply_corrections(table, PROT)
        for i in table: self.assertEqual(build_dish.compact(table[i]), D[i], i)

class C_Scores(unittest.TestCase):
    """Floors recorded on 2026-12-17 so later changes cannot quietly make it worse. The acceptance bar is 90% right and 5% wrong."""
    def test_exam2_floor_classified(self):
        r, w, n = score(VAL["exam"]["rows"], True); self.assertEqual(n, 135); self.assertGreaterEqual(r, 123, (r, w, n)); self.assertLessEqual(w, 9, (r, w, n))
    def test_tuning_floor(self):
        r, w, n = score(VAL["tuning"]["rows"]); self.assertGreaterEqual(r / n, 0.84, (r, w, n))

if __name__ == "__main__": unittest.main(verbosity=1)
