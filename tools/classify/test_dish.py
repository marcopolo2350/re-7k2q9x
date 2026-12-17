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
    def test_bread_or_dessert_is_decided_by_the_dough(self):
        """2026-12-17: one word in the name does not decide. Yeast and little sugar = bread; a sweet, unyeasted or filled bake = dessert."""
        dough = ["flour", "yeast", "salt", "water"]
        self.assertEqual(d("Country Rye Bread", ings=dough + ["sugar"], tags=["breads"])["p"], "bread")
        self.assertEqual(d("Danish Country Bread", ings=dough, tags=["breads"])["p"], "bread")                      # 'Danish' is where it is from
        self.assertEqual(d("Sesame Bread Rings", ings=dough + ["sugar", "sesame seeds"], tags=["breads"])["p"], "bread")
        r = d("Cinnamon Raisin Bread", ings=dough + ["sugar", "cinnamon"], tags=["breads"]); self.assertEqual((r["p"], r["a"]), ("bread", ["dessert"]))
        r = d("Sticky Buns", ings=dough + ["sugar", "caramel"], tags=["breads"]); self.assertEqual((r["p"], r["a"]), ("dessert", ["bread"]))
        quick = ["flour", "baking powder", "egg", "milk"]
        r = d("Chocolate Chip Muffins", ings=quick + ["sugar", "chocolate chips"], tags=["breads"]); self.assertEqual((r["p"], r["a"]), ("dessert", []))
        self.assertTrue(d("Banana Muffins", ings=quick + ["sugar", "banana"], tags=["breads"])["rev"])                # reviewers split on these: held, not guessed
        self.assertTrue(d("Focaccia with Onion and Blue Cheese", ings=dough, tags=["breads"])["rev"])                 # topped bread may be a meal
        self.assertFalse(d("Garlic Naan", ings=dough + ["garlic"], tags=["breads"])["rev"])
        self.assertEqual(d("Jam Rolls", ings=quick + ["sugar", "jam", "powdered sugar"], tags=["breads"])["p"], "dessert")
        self.assertEqual(d("Cheese Muffins", ings=quick + ["cheddar"], tags=["breads"])["p"], "bread")
        self.assertEqual(d("Sweet Cornbread", ings=["cornmeal", "flour", "baking powder", "sugar", "honey"], tags=["breads"])["p"], "bread")
        self.assertEqual(d("Bread Pudding", ings=["bread", "sugar", "milk", "eggs"])["p"], "dessert")
    def test_a_loaf_or_roll_with_no_dough_is_not_bread(self):
        self.assertNotEqual(d("Lentil Rice Loaf", ings=["lentils", "rice", "onion"], tags=["breads"])["p"], "bread")
        self.assertNotEqual(d("Eggplant and Mozzarella Rolls", ings=["eggplant", "mozzarella"], tags=["breads"])["p"], "bread")
        self.assertNotEqual(d("Bread Omelette", ings=["bread", "eggs"], tags=["breads"])["p"], "bread")
    def test_a_describing_word_is_not_the_dish(self):
        self.assertNotEqual(d("Danish Braised Cabbage", ings=["cabbage", "butter", "sugar"])["p"], "dessert")
        self.assertNotEqual(d("Glazed Sweet Potatoes", ings=["sweet potatoes", "sugar", "butter"])["p"], "dessert")
        self.assertNotEqual(d("Tuna Salad Wraps", {"m": ["fish"]}, tags=["salads"])["p"], "salad")
        r = d("Egg Salad Toast", tags=["salads"]); self.assertTrue(r["p"] != "salad" or r["rev"])      # only the old label is left: held
        self.assertEqual(d("Tuna Pasta Salad", {"m": ["fish"]}, tags=["salads"])["p"], "salad")
        self.assertEqual(d("Carrot Cake Smoothie", ings=["carrot", "milk", "banana"])["p"], "drink")
        self.assertEqual(d("Cheese Danish", ings=["flour", "sugar", "cream cheese"], tags=["desserts"])["p"], "dessert")
    def test_breakfast_needs_a_breakfast_dish_not_the_old_tag(self):
        self.assertTrue(d("Buttermilk Pancakes", ings=["flour", "sugar", "milk"])["bk"]); self.assertTrue(d("Cheese Omelette", tags=["mains"])["bk"])
        self.assertTrue(d("Plain Bagels", ings=["flour", "yeast"], tags=["breads"])["bk"])
        self.assertFalse(d("Spanish Potato Omelette", tags=["breakfast"])["bk"]); self.assertFalse(d("Oatmeal Raisin Cookies", ings=["sugar", "oats"], tags=["desserts", "breakfast"])["bk"])
        self.assertFalse(d("Zucchini Potato Pancakes", ings=["onion", "garlic", "pepper"], tags=["breakfast"])["bk"]); self.assertFalse(d("Sesame Shrimp Toast", {"m": ["shellfish"]}, tags=["breakfast"])["bk"])
    def test_stew_is_the_dish_not_a_seasoning(self):
        self.assertTrue(d("Beef Stew", {"m": ["beef"]})["stew"]); self.assertTrue(d("Chickpea Curry")["stew"])
        self.assertFalse(d("Sauteed Greens with Garlic and Chili", tags=["sides"])["stew"]); self.assertFalse(d("One-Pot Chili Mac", {"m": ["beef"]})["stew"])
    def test_second_roles_the_reviews_did_not_support_are_not_given(self):
        self.assertEqual(d("Crab Canapes", {"m": ["shellfish"]})["a"], [])                     # an appetizer with meat is not also a main
        self.assertEqual(d("Tomato Mozzarella Salad", tags=["salads"])["a"], []); self.assertEqual(d("Potato Salad", tags=["salads"])["a"], ["side"])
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
        ex = {str(i) for i in VAL["exam"]["ids"]}
        self.assertFalse(ex & set(VAL["tuning"]["rows"])); self.assertFalse(ex & set(VAL["consumed_exam_2"]["rows"])); self.assertFalse(ex & set(VAL["consumed_exam_3"]["rows"]))
        self.assertFalse(set(VAL["consumed_exam_2"]["rows"]) & set(VAL["tuning"]["rows"]))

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
    def test_export_is_the_one_the_table_was_built_from(self):
        self.assertGreater(sum(1 for r in RECS.values() if r.get("tags")), 5000, "the export has no course tags: it was taken before the app finished loading")
        self.assertEqual(build_dish.input_fingerprint(list(RECS.values())), MAN["input_sha256"])
    def test_table_is_what_the_rules_and_corrections_build(self):
        table = {i: dish.classify_dish(r, PROT[i]) for i, r in RECS.items()}
        build_dish.apply_corrections(table, PROT)
        for i in table: self.assertEqual(build_dish.compact(table[i]), D[i], i)

class C_Scores(unittest.TestCase):
    """Floors so later changes cannot quietly make it worse. The acceptance bar is 90% right and at most 5% wrong among classified recipes."""
    def test_exam_floor_classified(self):
        self.assertTrue(VAL["exam"]["rows"], "the current exam has not been graded")
        r, w, n = score(VAL["exam"]["rows"], True); f = VAL["exam"]["floor"]
        self.assertEqual(n, f["classified"]); self.assertGreaterEqual(r, f["right"], (r, w, n)); self.assertLessEqual(w, f["wrong"], (r, w, n))
    def test_exam_ids_are_frozen(self):
        self.assertEqual(len(VAL["exam"]["ids"]), 150)
        self.assertEqual(sorted(int(k) for k in VAL["exam"]["rows"]), sorted(VAL["exam"]["ids"]))
    def test_tuning_floor(self):
        r, w, n = score(VAL["tuning"]["rows"]); self.assertGreaterEqual(r / n, 0.84, (r, w, n))

if __name__ == "__main__": unittest.main(verbosity=1)
