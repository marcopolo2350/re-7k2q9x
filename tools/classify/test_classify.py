"""Permanent regression tests for the protein classification (Stage 1).

    python tools/classify/test_classify.py

Part A tests the rules on single ingredient lines. Part B tests the generated table (classes.js) by recipe id.
Part C checks that the table is complete, consistent and, when the recipe export is present, identical to a fresh rebuild.
Part D checks the committed table against manifest.json using committed files only, so it runs on a clean checkout.
Every case here is a mistake that was really found by a hand check, or one of the agreed decisions.
"""
import json, os, re, sys, hashlib, unittest
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import rules, build

def table():
    js = open(os.path.join(HERE, "classes.js"), encoding="utf8").read()
    head = json.loads(re.search(r'window\.RCLASS=(\{"version".*?),"r":\{', js, re.S).group(1) + "}")
    rows = {int(m.group(1)): json.loads(m.group(2)) for m in re.finditer(r"^(\d+):(\{.*\}),?$", js, re.M)}
    return head, rows
HEAD, T = table()
def groups(line): return {g for g, _ in rules.line_hits(line)[0] if g in rules.FLESH}
def subs(line): return {(g, s) for g, s in rules.line_hits(line)[0] if g in rules.FLESH}
def flav(line): return {rules.flav_group(w) for w in rules.line_hits(line)[1]}
def has_any(c, g): return g in c.get("m", []) or g in c.get("n", []) or g in c.get("f", []) or g in c.get("fg", [])

class A_Lines(unittest.TestCase):
    def test_lookalikes_are_not_meat(self):
        for line in ["serrano chile", "beef tomatoes", "beefsteak tomatoes", "goat cheese", "lamb's lettuce", "kidney beans", "hamburger buns",
                     "graham cracker crumbs", "fish batter", "oyster mushrooms", "poultry seasoning", "eggplant", "scotch bonnet", "vegan worcestershire sauce"]:
            self.assertEqual(groups(line), set(), line)
    def test_broth_and_sauces_are_flavour_only(self):
        for line, g in [("chicken broth", "chicken"), ("beef broth", "beef"), ("beef, vegetable or bouillon broth", "beef"), ("fish sauce", "fish"),
                        ("oyster sauce", "shellfish"), ("shrimp paste", "shellfish"), ("worcestershire sauce", "fish"), ("lamb stock", "lamb & goat"),
                        ("anchovy paste", "fish"), ("lard", "pork"), ("fish stock cube", "fish")]:
            self.assertEqual(groups(line), set(), line); self.assertIn(g, flav(line), line)
        self.assertIn("other animal product", flav("5 sheet white gelatin"))
    def test_real_ingredients(self):
        for line, g in [("filet mignons", "beef"), ("turkey wings", "turkey"), ("conchs", "shellfish"), ("shucked large oysters", "shellfish"),
                        ("matjes herring fillets", "fish"), ("chicken thighs", "chicken"), ("smoked ham", "pork"), ("goat meat", "lamb & goat"),
                        ("mackerels", "fish"), ("chorizos", "pork"), ("poultry liver", "duck & other poultry")]:
            self.assertIn(g, groups(line), line)
        self.assertNotIn("chicken", groups("turkey wings"))
    def test_steak_takes_its_animal(self):
        self.assertEqual(groups("venison (red deer) loin steaks"), {"game & other meat"})
        self.assertEqual(groups("bison steak or roast"), {"game & other meat"})
        self.assertEqual(groups("5 ea. 3-ounce salmon steaks"), {"fish"})
        self.assertEqual(groups("tuna steaks"), {"fish"})
        self.assertEqual(groups("cauliflower steaks"), set())
        self.assertIn(("beef", "steak"), subs("2 ribeye steaks"))
        self.assertIn(("beef", "steak"), subs("flank steak"))
    def test_ground_beats_steak(self):
        for line in ["lean minced steak", "ground sirloin", "ground chuck", "minced beef", "hamburger meat"]:
            self.assertEqual(subs(line), {("beef", "ground beef")}, line)
    def test_no_double_count(self):
        self.assertEqual(subs("minced veal meat"), {("beef", "veal")})
    def test_alternatives_keep_both(self):
        self.assertEqual(groups("ground turkey or beef"), {"turkey", "beef"})
    def test_unreadable_lines(self):
        for line in ["live", "dozen (24 ea.) raw", "fresh", "ea."]: self.assertTrue(rules.unreadable(line), line)
        for line in ["egg", "oil", "ham", "ea. (24 ounces) skinless wild salmon fillets", "salt"]: self.assertFalse(rules.unreadable(line), line)
    def test_dairy_lookalikes(self):
        for line in ["coconut milk", "peanut butter", "cocoa butter", "cream of tartar", "almond milk", "butternut squash"]:
            self.assertNotIn("dairy", {g for g, _ in rules.line_hits(line)[0]}, line)

class B_Recipes(unittest.TestCase):
    # id, name, checks
    def c(self, rid): self.assertIn(rid, T); return T[rid]
    def test_missing_seafood_is_never_vegetarian(self):
        # the main ingredient is lost in the import; the title and steps still name it
        for rid, name in [(200469, "Chilli Crab"), (202147, "Stewed Oysters I")]:
            c = self.c(rid)
            self.assertTrue(c.get("flag"), name); self.assertNotIn("veg", c, name); self.assertNotIn("vegan", c, name)
            self.assertTrue(has_any(c, "shellfish"), name + " must be removed by 'exclude shellfish'")
    def test_conch_is_shellfish(self):
        for rid, name in [(53512, "Conch Stew"), (53505, "Conch Fritters")]:
            c = self.c(rid); self.assertIn("shellfish", c.get("m", []), name); self.assertNotIn("veg", c, name)
    def test_false_positives_removed(self):
        for rid, name in [(202094, "Spicy Carrot Aioli"), (200617, "Creamy Aioli Salsa")]:
            c = self.c(rid); self.assertFalse(has_any(c, "pork"), name); self.assertEqual(c.get("vegan"), 1, name)
        self.assertFalse(has_any(self.c(53185), "beef"), "Chorizo & tomato salad: beef tomatoes")
        self.assertIn("pork", self.c(53185)["m"], "Chorizo & tomato salad: chorizo named in title is a main")
        for rid, name in [(210615, "Pan-Fried Venison Loin Steaks"), (200227, "Bison à la Grecque")]:
            c = self.c(rid); self.assertNotIn("beef", c.get("m", []) + c.get("n", []), name); self.assertIn("game & other meat", c["m"], name)
        self.assertNotIn("fish", self.c(201105).get("m", []) + self.c(201105).get("n", []), "Irish Pastie: fish batter")
        self.assertNotIn("unspecified meat", self.c(201117).get("m", []), "Italian Meatballs")
        self.assertEqual(self.c(53099)["s"]["beef"], ["ground beef"], "Aussie Burgers")
        self.assertEqual(self.c(201597)["m"], ["beef"], "Pan-Seared Filet Mignon")
        self.assertEqual(self.c(201510)["m"], ["turkey"], "Nigerian Peppered Turkey Wings")
        self.assertNotIn("game & other meat", self.c(202236).get("m", []), "Taco Soup: kidney beans")
        self.assertEqual(self.c(210600).get("m", []), [], "Vegetable Noodle Soup: broth list")
    def test_flavour_only_is_not_a_main_but_blocks_vegetarian(self):
        for rid, name, g in [(202140, "Steakhouse Marinade", "beef"), (202208, "Sweet Potato Soup", "chicken"), (210665, "Errötende Jungfrau", "other animal product")]:
            c = self.c(rid); self.assertEqual(c.get("m", []) + c.get("n", []), [], name); self.assertIn(g, c["f"], name); self.assertNotIn("veg", c, name)
    def test_exclude_seafood_means_any_role(self):
        c = self.c(3197)   # Thai Garlic Pepper Pork: fish sauce and oyster sauce
        self.assertEqual(c["m"], ["pork"]); self.assertTrue(has_any(c, "fish")); self.assertTrue(has_any(c, "shellfish"))
        self.assertTrue(has_any(self.c(201105), "fish"), "Irish Pastie: Worcestershire")
    def test_main_and_minor_are_kept_apart(self):
        c = self.c(202035)   # Smore: beef shank; spam and chicken hot dogs optional
        self.assertEqual(c["m"], ["beef"]); self.assertEqual(c["n"], ["chicken", "pork"])
        c = self.c(53143)    # Easy Spanish chicken: 8 thighs, 150 g chorizo
        self.assertEqual(c["m"], ["chicken"]); self.assertEqual(c["n"], ["pork"])
        self.assertEqual(self.c(201602)["m"], ["pork"], "Pancetta Fusilli: a cured meat can be the main")
        self.assertEqual(self.c(201882)["m"], ["fish"], "Rosemary Grilled Salmon Steaks")
    def test_vegetarian_and_vegan(self):
        self.assertEqual(self.c(201385).get("vegan"), 1, "Mesir Wat")
        c = self.c(202304); self.assertEqual(c.get("veg"), 1, "Thumbprint Jam Cookies"); self.assertNotIn("vegan", c)

class C_Table(unittest.TestCase):
    def test_every_recipe_is_present(self):
        self.assertEqual(len(T), 5306); self.assertEqual(HEAD["count"], 5306)
        self.assertEqual(hashlib.sha256(",".join(map(str, sorted(T))).encode()).hexdigest()[:16], HEAD["ids"])
    def test_consistency(self):
        for rid, c in T.items():
            animal = c.get("m") or c.get("n") or c.get("f")
            if c.get("vegan"): self.assertTrue(c.get("veg"), rid); self.assertFalse(c.get("e") or c.get("d") or c.get("h"), rid)
            if c.get("veg"): self.assertFalse(animal, rid); self.assertFalse(c.get("flag"), rid)
            if c.get("flag"): self.assertNotIn("veg", c, rid); self.assertNotIn("vegan", c, rid)
            self.assertFalse(set(c.get("m", [])) & set(c.get("n", [])), rid)
            self.assertFalse((set(c.get("m", [])) | set(c.get("n", []))) & set(c.get("f", [])), rid)
            for g in c.get("s", {}): self.assertIn(g, c.get("m", []) + c.get("n", []), rid)
            for g in c.get("m", []) + c.get("n", []): self.assertIn(g, rules.FLESH, rid)
    def test_table_matches_the_rules(self):
        src = os.path.join(HERE, ".input", "recipes.json")
        if not os.path.exists(src): self.skipTest("full rebuild needs the recipe export: python tools/classify/export.py (class D checks the committed table without it)")
        recipes = json.load(open(src, encoding="utf8"))
        corr = json.load(open(os.path.join(HERE, "corrections.json"), encoding="utf8"))
        fresh = {i: json.loads(json.dumps(build.compact(c))) for i, c in build.build(recipes, corr).items()}
        self.assertEqual(sorted(fresh), sorted(T)); diff = [i for i in fresh if fresh[i] != T[i]]
        self.assertEqual(diff, [], "classes.js is stale: rebuild it")

class D_Reproducible(unittest.TestCase):
    """Checks that need only committed files, so they run on a clean checkout with no recipe export.
    manifest.json holds fingerprints (hashes), not recipe text."""
    @classmethod
    def setUpClass(cls):
        cls.man = json.load(open(os.path.join(HERE, "manifest.json"), encoding="utf8"))
    def test_table_is_the_one_that_was_built(self):
        self.assertEqual(build.file_sha("classes.js"), self.man["table_sha256"], "classes.js differs from the table build.py wrote (edited by hand, or manifest.json not committed with it)")
    def test_table_was_built_by_these_rules(self):
        for f in build.RULE_FILES:
            self.assertEqual(build.file_sha(f), self.man["rules_sha256"][f], f + " changed since classes.js was built: run export.py and build.py")
    def test_manifest_covers_every_recipe(self):
        self.assertEqual(sorted(map(int, self.man["input"]["recipes"])), sorted(T))
        self.assertEqual(self.man["input"]["count"], 5306)
        self.assertEqual(hashlib.sha256(json.dumps(self.man["input"]["recipes"], separators=(",", ":")).encode()).hexdigest(), self.man["input"]["sha256"])
    def test_totals_match_the_table(self):
        self.assertEqual(build.totals(T.values()), self.man["totals"])
    def test_export_is_the_recorded_input(self):
        src = os.path.join(HERE, ".input", "recipes.json")
        if not os.path.exists(src): self.skipTest("no recipe export here; run python tools/classify/export.py to check it")
        sha, per = build.input_fingerprint(json.load(open(src, encoding="utf8")))
        changed = [i for i in per if per[i] != self.man["input"]["recipes"].get(i)]
        self.assertEqual((changed[:10], sorted(set(self.man["input"]["recipes"]) - set(per))[:10]), ([], []), "the recipes differ from the ones the table was built from")
        self.assertEqual(sha, self.man["input"]["sha256"])

if __name__ == "__main__":
    unittest.main(verbosity=1)
