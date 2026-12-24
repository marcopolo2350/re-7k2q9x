"""Permanent tests for gluten, dairy, eggs and nuts (diet.py) and for the module that answers "does it contain ..." (contains.js).

    python tools/classify/test_diet.py        (after tools/classify/export.py; needs Node)

A: the rules on single lines and steps: look-alikes, compound products, words in the steps.
B: the committed table: codes, reviewed corrections, the labels that were wrong.
C: contains.js under Node: own recipes, the words of a search in English and Arabic, what is left out, the three Tonight choices.
   What is left out is checked with short word lists written here, not with the module's own.
These are tests of a program that reads ingredient lists. They do not make any recipe safe for an allergy. No test is skipped.
"""
import json, os, re, subprocess, sys, unittest
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import build, diet
P = lambda f: os.path.join(HERE, f)
if not os.path.exists(P(".input/recipes.json")): sys.exit("tools/classify/.input/recipes.json is missing: run tools/classify/export.py first (no test is skipped)")
RECS = json.load(open(P(".input/recipes.json"), encoding="utf8")); BY = {r["id"]: r for r in RECS}

def rec(i, *lines, st=(), n="Dish"):
    return {"id": i, "n": n, "s": 4, "i": [[1, "", *(x if isinstance(x, tuple) else (x, ""))] for x in lines], "st": list(st)}
def level(k, *lines, **kw): return diet.states(rec(1, *lines, **kw))[k]

class A_Rules(unittest.TestCase):
    def table(self, k, want, items):
        for x in items: self.assertEqual(level(k, x), want, (k, x))
    def test_lookalikes_do_not_count(self):
        self.table("d", 0, ["coconut milk", "peanut butter", "cocoa butter", "cream of tartar", "butter beans", "butternut squash", "butter lettuce", "almond milk"])
        self.table("n", 0, ["nutmeg", "water chestnuts", "coconut", "butternut squash", "coconut milk"])
        self.table("e", 0, ["eggplant", "aubergine"])
        self.table("g", 0, ["buckwheat flour", "rice flour", "gluten-free flour", "cornstarch", "almond flour", "coconut flour", "tamari (gluten-free)"])
    def test_products_that_contain_it(self):
        self.table("g", 2, ["flour", "soy sauce", "breadcrumbs", "puff pastry", "couscous", "beer", "egg noodles", "panko", "filo pastry"])
        self.table("d", 2, ["buttermilk", "ghee", "butter", "parmesan", "milk chocolate", "white chocolate", "greek yogurt"])
        self.table("e", 2, ["mayonnaise", "egg noodles", "egg whites", "meringue", "aioli"])
        self.table("n", 2, ["peanut butter", "almond extract", "marzipan", "pesto", "nutella", "pine nuts", "peanut oil"])
    def test_products_that_vary_are_not_called_free(self):
        self.table("g", 1, ["oats", "stock cube", "curry paste", "worcestershire sauce", "sausages", "oyster sauce", "miso"])
        self.table("d", 1, ["dark chocolate", "margarine", "puff pastry", "sausages", "stock cube"])
        self.table("e", 1, ["puff pastry", "fresh pasta", "marzipan", "wonton wrappers"])
    def test_a_step_can_name_what_no_line_has(self):
        self.assertEqual(level("d", "potatoes", st=["Mash with butter."]), 2); self.assertEqual(level("e", "potatoes", st=["Brush with beaten egg."]), 2)
        self.assertEqual(level("g", "chicken", st=["Dredge in flour."]), 2)
    def test_a_serving_suggestion_is_not_free_and_not_asserted(self):
        self.assertEqual(level("g", "lentils", st=["Serve with crusty bread."]), 1); self.assertEqual(level("d", "beans", st=["Serve with sour cream."]), 1)
    def test_said_to_be_absent(self):
        self.assertEqual(level("d", "olive oil", st=["Do not use butter."]), 0); self.assertEqual(level("g", ("bread", "gluten-free")), 0)
    def test_steps_of_a_rice_flour_recipe_mean_the_rice_flour(self):
        self.assertEqual(level("g", "rice flour", "water", st=["Whisk the flour with the water."]), 0)
    def test_only_the_title_names_it(self):
        self.assertEqual(level("n", "sugar", "water", n="Almond Syrup"), 1)
    def test_code_and_back(self):
        for n in range(81):
            s = {k: n // 3 ** i % 3 for i, k in enumerate(diet.KEYS)}
            self.assertEqual(diet.decode(diet.encode(s)), s)

def js_table():
    src = "const w={};globalThis.window=w;require(%s);const R=globalThis.RCLASS||w.RCLASS||module.exports;process.stdout.write(JSON.stringify(R))" % json.dumps(P("classes.js"))
    return json.loads(subprocess.run(["node", "-e", src], capture_output=True, text=True, encoding="utf8", check=True).stdout)
TAB = js_table()

# terse lines a person types: the answer stays open instead of "does not contain it" (second review, D5)
TERSE = [("self-raising", "gluten"), ("wholemeal", "gluten"), ("elbows", "gluten"), ("shells", "gluten"), ("angel hair", "gluten"), ("bow ties", "gluten"), ("kecap", "gluten"), ("satay sauce", "gluten"), ("semi skimmed", "dairy"), ("greek yog", "dairy"), ("laughing cow", "dairy"),
         ("thighs", "vegetarian"), ("ribs", "vegetarian"), ("Knorr cube", "vegetarian"), ("jelly", "vegetarian"), ("caesar dressing", "vegetarian"), ("demi glace", "vegetarian"), ("pate", "vegetarian"), ("kimchi", "vegetarian"), ("marshmallows", "eggs"), ("caesar", "eggs")]
OWN = [rec(9001, "the usual stuff", st=["Cook."], n="Family dish"), rec(9002, n="Nothing written"), rec(9003, "rice", "tomatoes", "olive oil", st=["Simmer."], n="Tomato rice"),
       *[rec(9101 + k, t, "carrots", st=["Cook."], n="Typed") for k, (t, _) in enumerate(TERSE)],
       rec(9004, "flour", "butter", "eggs", "walnuts", st=["Bake."], n="Cake"), rec(9005, "beef sausage", "onion", st=["Fry."], n="Sausages")]
ASK = ["gluten", "dairy", "eggs", "nuts", "vegetarian", "vegan", "pork", "flour", "salt", "butter", "onion"]
EN = ["no dairy", "without egg", "gluten free cake", "gluten-free cake", "eggless cake", "dairy free cake", "vegan dessert", "vegetarian dinner", "no eggs or nuts", "no bake cheesecake", "no churn ice cream", "chicken soup", "free range chicken", "without flour", "no salt", "no butter", "no onion", "nut free cookies"]
AR = ["بدون بيض", "كيك بدون بيض", "بدون مكسرات", "من غير لبن", "خالي من الجلوتين", "نباتي", "شوربة دجاج"]
# second review (2026-12-24): what is typed -> what is left out; and words that must not stay in an ingredient line of the results
REVIEW2 = {"no lentils": ("lentils", r"\b(?:lentils?|dal)\b"), "no coffee": ("coffee", r"\b(?:coffee|espresso)\b"), "no chickpeas": ("chickpeas", r"\b(?:chickpeas?|garbanzos?|hummus)\b"), "no potatoes": ("potatoes", r"\bpotato(?:es)?\b|\bfries\b"),
           "no raisins": ("raisins", r"\b(?:raisins?|sultanas?)\b"), "no peppers": ("peppers", r"\b(?:jalapenos?|bell peppers?)\b"), "no celery": ("celery", r"\bceler(?:y|iac)\b"), "no red meat": ("redmeat", r"\b(?:ground beef|pork|bacon)\b"),
           "no garlic powder": ("garlic", r"\bgarlic\b"), "leave out onion": ("onions", r"\bonions?\b"), "hold the onions": ("onions", r"\bonions?\b"), "i don't like onions": ("onions", r"\bonions?\b"), "allergic to nuts": ("nuts", r"\bwalnuts?\b"),
           "nut allergy": ("nuts", r"\bwalnuts?\b"), "no egs": ("eggs", r"^eggs?$"), "no buter": ("butter", r"^(?:unsalted )?butter$"), "celiac": ("gluten", r"all-purpose flour"),
           "بدون رز": ("rice", r"\b(?:white|basmati|cooked|long-grain|arborio) rice\b|^rice\b"), "بدون نقانق": ("sausage", r"\bsausages?\b"), "بدون بسلة": ("peas", r"^(?:frozen |green )?peas\b"), "بدون بطاطا": ("potatoes", r"\bpotato(?:es)?\b"), "بدون كابوريا": ("crab", r"\bcrab"),
           "بدون موزة": ("w:banana", r"\bbananas?\b"), "بدون نعناع": ("w:mint", r"\bmint\b"), "بدون زيتون": ("olives", r"\bolives\b"), "مش عايز بصل": ("onions", r"\bonions?\b"), "ما بحب البصل": ("onions", r"\bonions?\b"), "لا يحتوي على بيض": ("eggs", r"^eggs?$"), "حساسية المكسرات": ("nuts", r"\bwalnuts?\b")}
FILTER = ["no dairy", "without egg", "gluten free", "nut free", "vegetarian", "without flour", "no butter", "no onion", "بدون بيض", "بدون مكسرات", "no olives"] + [q for q in REVIEW2]
def run_has():
    json.dump({"recipes": RECS, "own": OWN, "ask": ASK, "parse": EN + AR + list(REVIEW2) + ["not quite eggs benedict", "no xyzzy"], "filter": FILTER}, open(P(".input/has-in.json"), "w", encoding="utf8"), ensure_ascii=False)
    p = subprocess.run(["node", P("has_run.mjs"), P(".input/has-in.json"), P(".input/has-out.json")], capture_output=True, text=True, encoding="utf8", timeout=900)
    if p.returncode: raise SystemExit("node could not run contains.js: " + p.stderr[-1200:])
    return json.load(open(P(".input/has-out.json"), encoding="utf8"))
JS = run_has(); PARSED = dict(zip(EN + AR + list(REVIEW2) + ["not quite eggs benedict", "no xyzzy"], JS["parse"])); LEFT = dict(zip(FILTER, JS["filter"]))
says = lambda x, i: JS["contains"][x][str(i)]

class B_Table(unittest.TestCase):
    def test_one_code_for_every_recipe(self):
        fix = json.load(open(P("corrections.json"), encoding="utf8"))["recipes"]
        for x, k in (("gluten", "g"), ("dairy", "d"), ("eggs", "e"), ("nuts", "n")):
            for r in RECS[::7]:
                if str(r["id"]) in fix: continue
                self.assertEqual(says(x, r["id"]), ("no", "unknown", "yes")[diet.states(r)[k]], (x, r["id"]))
    def test_corrections_name_who_and_why(self):
        for i, c in json.load(open(P("corrections.json"), encoding="utf8"))["recipes"].items():
            self.assertTrue(c.get("evidence") and c.get("by"), i); self.assertIn(c.get("status"), ("ai-reviewed", "human-verified"), i)
            if "AI" in c["by"]: self.assertEqual(c["status"], "ai-reviewed", i)
    def test_labels_that_were_wrong(self):
        for i in (200134, 201079, 201850, 201075, 210636): self.assertNotEqual(says("vegetarian", i), "yes", i); self.assertNotEqual(says("vegan", i), "yes", i)
    def test_beef_turkey_and_lamb_sausage_is_not_pork(self):
        for i in (3294, 3316, 200732, 201224): self.assertNotIn("pork", json.dumps(TAB["r"][str(i)]), i)
        self.assertIn("pork", json.dumps(TAB["r"]["53330"]))         # its other sausage is chorizo

WORDS = {"no dairy": r"butter|milk|cream|cheese|yogurt|parmesan|mozzarella|cheddar", "without egg": r"eggs?|egg yolks?|mayonnaise", "gluten free": r"all-purpose flour|plain flour|wheat flour|breadcrumbs|spaghetti|macaroni|soy sauce|flour tortillas",
         "nut free": r"almonds?|walnuts?|peanuts?|pecans?|cashews?|hazelnuts?|pistachios?", "without flour": r"all-purpose flour|plain flour|wheat flour", "no butter": r"butter|unsalted butter", "no onion": r"onions?|shallots?|scallions?",
         "بدون بيض": r"eggs?|egg yolks?|mayonnaise", "بدون مكسرات": r"almonds?|walnuts?|peanuts?|pecans?|cashews?|hazelnuts?|pistachios?", "vegetarian": r"chicken|chicken breasts?|ground beef|bacon|salmon|shrimp|ham|gelatin|anchovies"}

class C_Module(unittest.TestCase):
    def test_a_recipe_nobody_can_read_is_unknown_everywhere(self):
        for i in (9001, 9002):
            for x in ASK: self.assertEqual(says(x, i), "unknown", (x, i))
    def test_own_recipes_are_read(self):
        self.assertEqual([says(x, 9003) for x in ("gluten", "dairy", "eggs", "nuts", "vegetarian", "vegan")], ["no"] * 4 + ["yes"] * 2)
        self.assertEqual([says(x, 9004) for x in ("gluten", "dairy", "eggs", "nuts")], ["yes"] * 4)
        self.assertEqual(says("vegetarian", 9005), "no"); self.assertEqual(says("pork", 9005), "no")
    def test_what_a_search_asks_for(self):
        want = {"no dairy": (["dairy"], [], ""), "without egg": (["eggs"], [], ""), "gluten free cake": (["gluten"], [], "cake"), "gluten-free cake": (["gluten"], [], "cake"), "eggless cake": (["eggs"], [], "cake"), "dairy free cake": (["dairy"], [], "cake"),
                "vegan dessert": ([], ["vegan"], "dessert"), "vegetarian dinner": ([], ["vegetarian"], "dinner"), "no eggs or nuts": (["eggs", "nuts"], [], ""), "without flour": (["flour"], [], ""), "no salt": (["salt"], [], ""), "no butter": (["butter"], [], ""), "no onion": (["onions"], [], ""), "nut free cookies": (["nuts"], [], "cookies")}
        for q, w in want.items(): p = PARSED[q]; self.assertEqual((p["out"], p["diet"], p["rest"]), w, q)
    def test_short_typed_lines_stay_open(self):
        for k, (t, x) in enumerate(TERSE): self.assertEqual(says(x, 9101 + k), "unknown", t)
    def test_second_review_queries(self):
        for q, (k, w) in REVIEW2.items():
            self.assertIsNotNone(PARSED[q], q); self.assertEqual((PARSED[q]["out"], PARSED[q]["rest"]), ([k], ""), q)
            rx = re.compile(w, re.I); self.assertGreater(LEFT[q]["yes"], 5, q)
            left = [(i, x[2]) for i in LEFT[q]["list"] if i in BY for x in BY[i]["i"] if rx.search(x[2]) and not re.search(r"riced cauliflower|flax eggs|lamb's|beefsteak", x[2], re.I)]
            self.assertEqual(left[:5], [], q)
        self.assertIsNone(PARSED["not quite eggs benedict"]); self.assertIsNone(PARSED["no xyzzy"])
    def test_no_olives_keeps_recipes_that_only_use_the_oil(self):
        shown = set(LEFT["no olives"]["list"]); oil = [r["id"] for r in RECS if any(x[2].lower().strip() == "olive oil" for x in r["i"])]
        self.assertGreater(sum(1 for i in oil if i in shown), 0.8 * len(oil))
    def test_meat_named_in_the_text_is_not_vegetarian(self):
        for i in (53225, 3126, 201654, 210713, 210915, 53445, 52816): self.assertNotEqual(says("vegetarian", i), "yes", i)
    def test_searches_that_leave_nothing_out(self):
        for q in ("no bake cheesecake", "no churn ice cream", "chicken soup", "free range chicken", "شوربة دجاج"): self.assertIsNone(PARSED[q], q)
    def test_the_same_in_arabic(self):
        for q, k in (("بدون بيض", "eggs"), ("كيك بدون بيض", "eggs"), ("بدون مكسرات", "nuts"), ("خالي من الجلوتين", "gluten")): self.assertEqual(PARSED[q]["out"], [k], q)
        self.assertEqual(PARSED["من غير لبن"]["out"], ["milk"]); self.assertEqual(PARSED["نباتي"]["diet"], ["vegetarian"]); self.assertEqual(PARSED["كيك بدون بيض"]["rest"], "كيك")
    def test_no_result_has_an_ingredient_line_with_the_thing(self):
        for q, w in WORDS.items():
            rx = re.compile(r"^(?:%s)$" % w); self.assertGreater(len(LEFT[q]["list"]), 100, q)
            for i in LEFT[q]["list"]:
                if i in BY:
                    for x in BY[i]["i"]: self.assertIsNone(rx.match(x[2].lower().strip()), (q, i, x[2]))
    def test_everything_is_counted(self):
        for q in FILTER: f = LEFT[q]; self.assertEqual(len(f["list"]) + f["yes"] + f["unknown"], len(RECS) + len(OWN), q)
    def test_the_line_above_the_results(self):
        for q in FILTER: n = LEFT[q]["note"]; self.assertIn("could not be checked", n, q); self.assertIn("not an allergy check", n, q); self.assertNotRegex(n.lower(), r"allergy[- ]safe|\bsafe\b")
    def test_tonight_uses_the_same_answers(self):
        ask = {"veg": ("vegetarian", "yes"), "dairyfree": ("dairy", "no"), "glutenfree": ("gluten", "no")}
        for d in JS["choices"]: x, w = ask[d]; self.assertEqual(sorted(JS["tonight"][d]), sorted(int(i) for i, v in JS["contains"][x].items() if v == w), d)

if __name__ == "__main__": unittest.main(verbosity=1)
