"""Permanent regression tests for the protein classification (Stage 1).

    python tools/classify/test_classify.py

Part A tests the rules on single ingredient lines. Part B tests the generated table (classes.js) by recipe id.
Part C checks that the table is complete, consistent and, when the recipe export is present, identical to a fresh rebuild.
Part D checks the committed table against manifest.json using committed files only, so it runs on a clean checkout.
Every case here is a mistake that was really found by a hand check, or one of the agreed decisions.
"""
import json, os, re, sys, hashlib, unittest
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import rules, roles, build

def table():
    js = open(os.path.join(HERE, "classes.js"), encoding="utf8").read()
    head = json.loads(re.search(r'window\.RCLASS=(\{"version".*?),"r":\{', js, re.S).group(1) + "}")
    rows = {int(m.group(1)): json.loads(m.group(2)) for m in re.finditer(r"^(\d+):(\{.*\}),?$", js, re.M)}
    return head, rows
HEAD, T = table()
NAMES = {}   # recipe names, only when the export is present (used by one extra cross-check)
if os.path.exists(os.path.join(HERE, ".input", "recipes.json")):
    with open(os.path.join(HERE, ".input", "recipes.json"), encoding="utf8") as _f: NAMES = {r["id"]: r["n"].lower() for r in json.load(_f)}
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

class E_Closeout(unittest.TestCase):
    """Defects found by the 2026-12-16 closeout validation, and the two policy decisions made that day."""
    def c(self, i): return T[i]
    def dairy(self, line): return ("dairy", "dairy") in rules.line_hits(line)[0]
    # --- confirmed defects
    def test_goat_dairy_is_dairy(self):
        for line in ("goat cheese", "goat's cheese", "goats cheese", "goat milk", "goat's milk yogurt", "buffalo mozzarella", "sheep's cheese", "camel milk"):
            self.assertTrue(self.dairy(line), line); self.assertEqual(groups(line), set(), line)
        for i in (200073, 200904, 201625, 210172, 210253, 210337, 210495, 210581, 53267, 53273, 210891):
            self.assertEqual(self.c(i).get("d"), 1, i); self.assertNotIn("vegan", self.c(i), i); self.assertEqual(self.c(i).get("veg"), 1, i)
        self.assertEqual(self.c(201009).get("veg"), 1, "Hlib Tmer: camel milk is dairy, not game")
    def test_hondashi_is_fish(self):
        self.assertEqual(flav("hondashi (japanese dehydrated broth)"), {"fish"})
        c = self.c(200011); self.assertNotIn("veg", c, "Acevichada Sauce"); self.assertIn("fish", c["f"])
    def test_mincemeat_depends_on_context(self):
        c = self.c(53223); self.assertEqual(c.get("m"), ["unspecified meat"], "Mutabbaq: savoury, so mincemeat is minced meat"); self.assertNotIn("veg", c)
        c = self.c(52991); self.assertFalse(c.get("m") or c.get("n"), "Mince Pies: sweet mincemeat is not meat")
        self.assertIn("mincemeat", c.get("flag", ""), "Mince Pies: jarred mincemeat may contain suet, so it is held"); self.assertNotIn("veg", c)
        self.assertEqual(self.c(201416)["m"], ["beef"], "Mincemeat made from stew beef")
    def test_nut_meats_are_nuts(self):
        for line in ("walnut meats", "pecan meats", "nutmeats", "hickory nut meats", "coconut meat"): self.assertEqual(groups(line), set(), line)
        self.assertNotIn("unspecified meat", self.c(201866).get("m", []) + self.c(201866).get("n", []), "Rocky Road Confectionery I")
    def test_eggs_named_by_their_bird_are_eggs(self):
        for line in ("chicken eggs", "duck eggs", "quail eggs", "duck egg yolks"):
            self.assertEqual(groups(line), set(), line); self.assertIn(("eggs", "eggs"), rules.line_hits(line)[0], line)
        for i in (200208, 202266, 202415, 202299, 201776): self.assertEqual(self.c(i).get("veg"), 1, i); self.assertEqual(self.c(i).get("e"), 1, i)
    def test_serve_with_items_are_not_mains(self):
        c = self.c(200158)   # Barbecue Fried Rice: minced pork is the dish; beef steak and shrimp crackers come with it
        self.assertEqual(c["m"], ["pork"]); self.assertEqual(c["n"], ["beef"]); self.assertEqual(c["f"], ["shellfish"])
        self.assertEqual(self.c(200356)["m"], ["chicken"], "Cantonese Crispy Fried Chicken: prawn crackers are not a main")
        self.assertEqual(flav("prawn crackers/shrimp chips"), {"shellfish"})
    def test_unknown_amount_is_not_promoted_over_a_known_main(self):
        for i, main, minor in ((200954, ["fish", "lamb & goat"], "shellfish"), (52884, ["lamb & goat"], "game & other meat"), (210737, ["beef", "lamb & goat", "pork"], "game & other meat")):
            self.assertEqual(self.c(i)["m"], main, i); self.assertIn(minor, self.c(i)["n"], i)
        for i in (201550, 202379, 200454): self.assertEqual(self.c(i).get("n"), ["shellfish"], i); self.assertNotIn("m", self.c(i), i)   # a spoon or two of ground crayfish
        self.assertEqual(self.c(201423)["m"], ["beef"], "Mishkaki: the only protein stays the main even with no amount")
        for g in rules.FLESH: self.assertEqual(roles.classify({"n": "x", "s": 4, "i": [[1, "lb", "minced pork", ""], [None, "", "beef steak", ""]]})[0]["beef"]["role"], "minor")
    def test_seasonings_are_not_meat(self):
        for line in ("poultry shake", "paul prudhomme's seafood magic"): self.assertEqual(groups(line), set(), line)
        for i in (200444, 200627, 201040, 202218): self.assertEqual(self.c(i)["m"], ["chicken"], i)
    def test_sliced_sausage_is_weighed_as_slices(self):
        self.assertLess(roles.grams(12, "", "thin slices of sucuk (turkish sausage)"), 200)
        self.assertEqual(roles.grams(None, "3-4 lb", "stew beef"), 3.5 * 453.6); self.assertEqual(roles.grams(None, "½ lb", "cod fillet"), 226.8)
        self.assertEqual(roles.grams(1.5, "", "kilo pork head") is None, True)   # no guess when the unit is inside the name
        c = self.c(202111); self.assertEqual(c["m"], ["fish"], "Spicy Miso Udon: the tin of sardines is the protein"); self.assertEqual(c["n"], ["beef"])
    def test_split_stock_lines_are_flavour(self):
        self.assertEqual(flav("fowl (poultry) stock"), {"duck & other poultry"}); self.assertEqual(flav("glass blond of veal"), {"beef"})
        self.assertEqual({rules.flav_group(w) for w in rules.line_hits("chicken", "950 ml, veal, or beef stock")[1]}, {"chicken", "beef"})
        for i in (200422, 200570): self.assertFalse(self.c(i).get("m"), i); self.assertIn("chicken", self.c(i)["f"], i)
        self.assertTrue(self.dairy("lobster butter")); self.assertEqual(flav("lobster butter"), {"shellfish"})
    # --- policy 1: gelatin marshmallows are not vegetarian
    def test_marshmallows_are_not_vegetarian(self):
        for line in ("miniature marshmallows", "large marshmallows", "marshmallow"): self.assertEqual(flav(line), {"other animal product"}, line)
        for line in ("vegan marshmallows", "gelatin-free marshmallows"): self.assertEqual(flav(line), set(), line)
        for i in (3559, 52786, 52787, 220113, 200049, 200349, 200563, 200841, 201345, 201813, 201866, 201867):     # 210323 (chocolate-coated treats) moved to review on 2026-12-18, see F_Corrections
            self.assertNotIn("veg", self.c(i), i); self.assertNotIn("vegan", self.c(i), i); self.assertIn("other animal product", self.c(i)["f"], i)
        self.assertNotIn("veg", self.c(202349), "Trifle: Jell-O is gelatin")
    def test_marshmallow_creme_is_held_for_review(self):
        for i in (3562, 3568, 200502, 200608, 220147):
            self.assertIn("marshmallow creme", self.c(i).get("flag", ""), i); self.assertNotIn("veg", self.c(i), i)
    # --- policy 2: packaged products are never assumed
    def test_branded_products_are_withheld_until_the_label_is_checked(self):
        for line in ("nutella or other chocolate spread", "malted chocolate mix or ovaltine"): self.assertFalse(self.dairy(line), line + ": milk is not asserted from the brand name")
        for i in (200517, 201052):   # Chocolate and Banana Bread (Nutella), Hot Cocoa (Ovaltine)
            c = self.c(i); self.assertTrue(c.get("vq"), i); self.assertEqual(c.get("veg"), 1, i); self.assertNotIn("vegan", c, i); self.assertNotIn("d", c, i)
    def test_unknown_products_withhold_vegan_only(self):
        for i, what in ((220111, "butterscotch chips"), (201791, "Quorn"), (201890, "cookies, wafers or biscuits")):
            c = self.c(i); self.assertIn(what, c.get("vq", []), i); self.assertEqual(c.get("veg"), 1, i); self.assertNotIn("vegan", c, i)
        # 200525 Chow Mein was the wonton example; since 2026-12-18 it is held for review (its steps name oyster sauce), so the rule is tested directly
        self.assertIn("wonton or dumpling wrappers", rules.packaged({"n": "x", "i": [[1, "", "dry wonton noodles", ""]]})[1])
        self.assertNotIn("veg", self.c(200525)); self.assertNotIn("vegan", self.c(200525))
        c = self.c(210454); self.assertNotIn("vegan", c, "Vegan Tortellini One-Pot: the title does not settle what is in bought tortellini"); self.assertTrue(c.get("vq"))
        self.assertEqual(self.c(201802).get("vegan"), 1, "a crust made in the recipe is not a bought product")
    def test_products_that_may_hide_meat_are_held(self):
        for i in (112, 3066, 3433, 200182, 53208, 202290):
            self.assertIn("packaged product", self.c(i).get("flag", ""), i); self.assertNotIn("veg", self.c(i), i)
    # --- policy 3: animal-rennet cheeses
    def test_rennet_cheeses_withhold_vegetarian(self):
        r = lambda items, name="x": build.finish(build.classify_recipe({"id": 0, "n": name, "s": 4, "st": [], "i": [[1, "cup", it, ""] for it in items]}))
        for cheese in ("parmesan", "grated parmigiano reggiano", "pecorino romano", "grana padano", "gruyère", "gorgonzola"):
            c = r(["flour", cheese]); self.assertFalse(c["veg"], cheese); self.assertIn("rennet", c["flag"], cheese); self.assertTrue(c["d"], cheese)
        for cheese in ("vegetarian parmesan", "mozzarella", "cheddar"): self.assertTrue(r(["flour", cheese])["veg"], cheese)
        self.assertNotIn("rennet", r(["chicken breast", "parmesan"])["flag"], "no need to hold a dish that already has meat")
        held = [i for i, c in T.items() if "rennet" in c.get("flag", "")]
        self.assertGreater(len(held), 90); self.assertFalse(any(T[i].get("veg") for i in held))
    # --- policy 4: what a recipe says about itself never beats its ingredients
    def test_a_vegan_claim_does_not_override_ingredients(self):
        r = lambda name, items: build.finish(build.classify_recipe({"id": 0, "n": name, "s": 4, "st": [], "i": [[1, "cup", it, ""] for it in items]}))
        for bad in ("butter", "milk", "eggs", "honey", "gelatin", "chicken stock", "marshmallows"):
            self.assertFalse(r("Vegan Cake", ["flour", bad])["vegan"], bad)
        self.assertFalse(r("Vegan Cake", ["flour", "gelatin"])["veg"]); self.assertFalse(r("Vegan Stew", ["beans", "bacon"])["veg"])
        self.assertFalse(r("Vegan Brownies", ["flour", "chocolate chips"])["vegan"], "an unverified packaged product stays withheld whatever the title says")
        self.assertTrue(r("Brownies", ["flour", "vegan chocolate chips"])["vegan"], "'vegan chocolate' names a different product")
        self.assertFalse(r("Brownies", ["flour", "vegan chocolate chips", "butter"])["vegan"], "a vegan line does not excuse the other lines")
        for i, c in T.items():
            if re.search(r"\bvegan\b", NAMES.get(i, "")) and (c.get("e") or c.get("d") or c.get("h") or c.get("m") or c.get("n") or c.get("f")): self.assertNotIn("vegan", c, i)
    def test_flax_eggs_are_not_eggs(self):
        for line in ("flax eggs", "chia egg"): self.assertNotIn(("eggs", "eggs"), rules.line_hits(line)[0], line)
        self.assertEqual(self.c(52794).get("vegan"), 1, "Vegan Chocolate Cake: vegan by its ingredients (flax eggs, almond milk), not by its title")
    def test_no_vegan_row_has_an_open_question(self):
        for i, c in T.items():
            if c.get("vegan"): self.assertFalse(c.get("vq") or c.get("flag") or c.get("d") or c.get("e") or c.get("h"), i)
            if c.get("vq"): self.assertEqual(c.get("veg"), 1, i)

class F_Corrections(unittest.TestCase):
    """The six defects recorded after Stage 1 closed, corrected on 2026-12-18 (Stage 3a). Each fix is narrow; these keep it that way."""
    def dairy(self, line): return ("dairy", "dairy") in rules.line_hits(line)[0]
    def test_niter_kibbeh_is_dairy(self):
        for line in ["niter kibbeh", "niter kibbeh (spiced clarified butter)", "olive oil or niter kibbeh"]: self.assertTrue(self.dairy(line), line)
        self.assertFalse(self.dairy("kibbeh"), "kibbeh alone is the meat dish, not butter")
        for i in (200801, 201186, 202456): self.assertTrue(T[i].get("d")); self.assertTrue(T[i].get("veg")); self.assertFalse(T[i].get("vegan"), i)
        self.assertTrue(T[202486].get("d"))
    def test_black_honey_is_molasses(self):
        self.assertFalse(T[7222].get("h")); self.assertTrue(T[7222].get("vegan"))
        self.assertTrue(any(c.get("h") for c in T.values()))
    def test_tripe_and_cow_skin_are_offal(self):
        for line in ["shaki", "kpomo", "ponmo/kanda (cow skin)", "assorted meat (beef, shaki, goat meat, ponmo)"]:
            self.assertIn(("game & other meat", "offal"), subs(line), line)
        for i in (201546, 201508, 201516, 200018, 200106, 201481): self.assertTrue(has_any(T[i], "game & other meat"), i)
    def test_four_dairy_terms(self):
        for line in ["monterey jack", "monterrey jack", "fromage frais", "tzatziki", "corn arepa filled with mozarella"]: self.assertTrue(self.dairy(line), line)
        for i in (52765, 52839, 53334, 210347): self.assertTrue(T[i].get("d"), i)
    def test_marshmallow_treats_are_held_not_asserted(self):
        c = T[210323]
        self.assertNotIn("other animal product", c.get("f", [])); self.assertIn("marshmallow treats", c.get("flag", "")); self.assertFalse(c.get("veg"))
        self.assertIn("other animal product", flav("mini marshmallows"))       # ordinary marshmallows are still gelatin
    def test_step_flavourings_are_nouns_only(self):
        f = lambda s: [g for _, g in rules.step_flavour(s)]
        self.assertEqual(f("or 200ml dashi and 200ml water"), ["fish"])
        self.assertEqual(f("use chicken or beef broth"), ["chicken"])
        self.assertEqual(f("sprinkle gelatin over cold water"), ["other animal product"])
        self.assertEqual(f("add shortening or lard and mix"), ["pork"])
        for s in ["put it, still dripping wet, in a bowl", "to catch drippings", "reserve the eggplant drippings", "a little cooking oil (not lard)",
                  "larding needle", "vegetarian oyster sauce", "vegan fish sauce", "gelatin-free", "add the vegetable stock"]:
            self.assertEqual(f(s), [], s)
    def test_step_flavourings_hold_for_review(self):
        """All 17 were read by hand on 2026-12-18. None is asserted to contain the product: each is held (never vegetarian or vegan)."""
        held = {52784: "fish", 52815: "chicken", 52873: "fish", 53033: "fish", 53034: "fish", 53057: "pork", 53124: "beef", 53298: "pork", 53439: "chicken",
                53563: "pork", 53570: "other animal product", 200126: "beef", 200525: "shellfish", 200870: "chicken", 201149: "fish", 201346: "other animal product", 201709: "beef"}
        for i, g in held.items():
            c = T[i]
            self.assertIn("steps name", c.get("flag", ""), i); self.assertIn(g, c.get("fg", []), i); self.assertFalse(c.get("veg"), i)
            self.assertNotIn(g, c.get("m", []) + c.get("n", []) + c.get("f", []), i)      # held, not asserted
        self.assertEqual(sum(1 for c in T.values() if "steps name" in c.get("flag", "")), 17)
        for i in (53337, 220076, 201204, 201313, 210181, 210459, 210572): self.assertNotIn("steps name", T[i].get("flag", ""), i)   # "dripping" as a verb
        for i in (201128, 201572): self.assertNotIn("steps name", T[i].get("flag", ""), i)                                          # "(not lard)"

class G_BlindSample(unittest.TestCase):
    """The 2026-12-18 blind sample (AI reviewers, scored once). The table may get better against it, never worse."""
    V = json.load(open(os.path.join(HERE, "validation-2026-12-18.json"), encoding="utf8"))
    def test_sample_is_frozen(self):
        self.assertEqual(len(set(self.V["ids"])), 150); self.assertEqual(set(map(int, self.V["rows"])), set(self.V["ids"]))
        self.assertEqual(hashlib.sha256(",".join(map(str, self.V["ids"])).encode()).hexdigest()[:16], "1ce6b26280f1fa88")
    def test_floor(self):
        sea = {"fish", "shellfish"}; right = vegbad = veganbad = miss = 0
        for i in self.V["ids"]:
            c = T[i]; a, b = self.V["rows"][str(i)]
            if not c.get("flag") and set(c.get("m", [])) in (set(a["main"]), set(b["main"])): right += 1
            if c.get("veg") and "no" in (a["vegetarian"], b["vegetarian"]): vegbad += 1
            if c.get("vegan") and "no" in (a["vegan"], b["vegan"]): veganbad += 1
            if all(sea & set(r["main"] + r["minor"] + r["flavour"] + r["steps_only"]) for r in (a, b)) and not any(has_any(c, g) for g in sea): miss += 1
        self.assertGreaterEqual(right, self.V["result"]["main_right"]); self.assertEqual((vegbad, veganbad, miss), (0, 0, 0))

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
