"""Permanent regression tests for Stage 3c: own recipes read in the app, and the recorded Recipes-tab run.

    python tools/classify/test_own.py        (after tools/classify/export.py; needs Node)

A: ownrules.js is exactly what rules.py / roles.py / build.py produce, and own.js (the reader the app uses for recipes the
   user typed in) gives the same row as the Python rules for every one of the 5,306 library recipes, field for field.
B: what own.js says about typed-in recipes that cannot be settled.
C: the recorded browser run of the Recipes tab (tab-check.json, written by tab_check.py) still describes these files and passed.
D: the same for the Plan tab's recipe picker (plan-check.json, written by plan_check.py, Stage 3d).
No test is skipped.
"""
import json, os, subprocess, sys, unittest
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.dirname(os.path.dirname(HERE)); sys.path.insert(0, HERE)
import build, build_dish, diet, gen_own
P = build_dish.P
if not os.path.exists(P(".input/recipes.json")): sys.exit("tools/classify/.input/recipes.json is missing: run tools/classify/export.py first (no test is skipped)")
RECS = json.load(open(P(".input/recipes.json"), encoding="utf8"))
EXTRA = [{"id": 900001, "n": "Typed chicken soup", "s": 4, "i": [{"q": 1, "u": "lb", "item": "chicken thighs"}, {"q": 2, "u": "", "item": "carrots"}], "st": ["Simmer."]},   # the app keeps typed lines as objects
         {"id": 900002, "n": "Typed nothing", "s": 4, "i": [], "st": []},
         {"id": 900003, "n": "Typed placeholder", "s": 4, "i": [[None, "", "(no ingredients)", ""]], "st": []},
         {"id": 900004, "n": "Typed pot", "s": 4, "i": [[4, "cup", "stock", ""], [2, "", "potatoes", ""]], "st": ["Boil."]},
         {"id": 900005, "n": "Typed toast", "s": 2, "i": [[2, "slice", "bread", ""], [1, "", "tomato", ""]], "st": ["Toast."]},
         {"id": 900006, "n": "Typed consommé", "s": 2, "i": [[2, "cup", "beef consommé", ""], [1, "", "onion", ""]], "st": ["Heat."]}]

def run_own():
    os.makedirs(P(".input"), exist_ok=True)
    json.dump(RECS + EXTRA, open(P(".input/own-in.json"), "w", encoding="utf8"), ensure_ascii=False)
    p = subprocess.run(["node", P("own_run.mjs"), P(".input/own-in.json"), P(".input/own-out.json")], capture_output=True, text=True, timeout=600)
    if p.returncode: raise SystemExit("node could not run own.js: " + p.stderr[-800:])
    return json.load(open(P(".input/own-out.json"), encoding="utf8"))
JS = run_own()

def python_row(r):
    c = build.compact(build.finish(build.classify_recipe(r))); c.pop("rev", None)
    c["a"] = diet.encode(diet.states(r))
    if c.get("flag"): c["flag"] = "1"
    return c

class A_SameAsThePythonRules(unittest.TestCase):
    def test_ownrules_js_is_generated_from_the_current_rules(self):
        self.assertEqual(open(P("ownrules.js"), encoding="utf8", newline="").read(), gen_own.text(), "run python tools/classify/gen_own.py")
    def test_every_library_recipe_gets_the_same_row(self):
        self.assertEqual(len(RECS), 5306); bad = []
        for r in RECS:
            want = python_row(r); got = JS[str(r["id"])]
            unk = bool(got.pop("u", 0)) if got else False
            blind = any(w in build.classify_recipe(r)["flag"] for w in ("unreadable ingredient line", "broth or stock with no source named"))
            if got != want or unk != blind: bad.append((r["id"], r["n"], want, got, unk, blind))
        self.assertEqual(bad[:3], [], "%d of %d recipes differ" % (len(bad), len(RECS)))
    def test_the_comparison_is_not_trivial(self):
        rows = [JS[str(r["id"])] for r in RECS]
        self.assertGreater(sum(1 for x in rows if x.get("m")), 1500); self.assertGreater(sum(1 for x in rows if x.get("veg")), 1500)
        self.assertGreater(sum(1 for x in rows if x.get("flag")), 100); self.assertGreater(sum(1 for x in rows if x.get("vq")), 10)
        self.assertGreater(sum(1 for x in rows if x.get("n")), 200); self.assertGreater(sum(1 for x in rows if x.get("f")), 200)

class A2_FastLetterClass(unittest.TestCase):
    def test_the_european_letter_class_is_exact(self):
        """own.js reads text with accents and fractions through a short list of letters; it must agree with all of Unicode there."""
        js = r'''require(process.argv[1]+"/ownrules.js");const O=require(process.argv[1]+"/own.js");const a=new RegExp("["+O.LW+"]"),u=/[\p{L}\p{N}_]/u,bad=[];
          for(let c=0;c<=0x2189;c++){const ok=c<=0x24f||(c>=0x2010&&c<=0x2027)||(c>=0x2030&&c<=0x205e)||c>=0x2150;if(!ok)continue;const s=String.fromCharCode(c);if(a.test(s)!==u.test(s))bad.push(c.toString(16))}
          console.log(JSON.stringify(bad))'''
        out = subprocess.run(["node", "-e", js, HERE], capture_output=True, text=True, timeout=60)
        self.assertEqual(out.stdout.strip(), "[]", out.stderr[-400:])

class B_TypedRecipes(unittest.TestCase):
    def test_lines_kept_as_objects_are_read(self):
        self.assertEqual(JS["900001"].get("m"), ["chicken"]); self.assertNotIn("veg", JS["900001"])
    def test_no_ingredient_lines_means_not_read(self):
        self.assertIsNone(JS["900002"]); self.assertIsNone(JS["900003"])
    def test_a_doubtful_recipe_is_flagged_and_never_vegetarian(self):
        self.assertTrue(JS["900004"].get("flag")); self.assertNotIn("veg", JS["900004"]); self.assertNotIn("vegan", JS["900004"])
        self.assertEqual(JS["900004"].get("u"), 1)                                   # a stock with no source: "contains no X" stays open
    def test_a_plain_plant_recipe_is_vegetarian_and_vegan(self):
        self.assertEqual((JS["900005"].get("veg"), JS["900005"].get("vegan")), (1, 1)); self.assertNotIn("flag", JS["900005"])
    def test_accented_words_are_read_as_python_reads_them(self):
        self.assertEqual({k: v for k, v in JS["900006"].items() if k != "u"}, python_row({**EXTRA[5]})); self.assertIn("beef", JS["900006"].get("f", []))

class C_RecipesTabRunStillCurrent(unittest.TestCase):
    """tab_check.py drives the real Recipes tab in a browser. This fails if the app files changed after that run."""
    def setUp(self):
        self.assertTrue(os.path.exists(P("tab-check.json")), "run tools/classify/tab_check.py"); self.rec = json.load(open(P("tab-check.json"), encoding="utf8"))
    def test_recorded_run_matches_these_files(self):
        for name, h in self.rec["files"].items(): self.assertEqual(h, build_dish.sha(os.path.join(APP, name)), name + " changed since the Recipes tab run")
    def test_recorded_run_passed(self):
        r = self.rec
        self.assertEqual(r["recipes"], 5306); self.assertEqual(r["differences"], 0); self.assertEqual(r["lists_with_a_recipe_twice"], 0)
        self.assertEqual(r["combinations_compared"], r["combinations"]); self.assertGreater(r["combinations"], 600)
        self.assertGreater(r["combinations_with_held"], 100); self.assertGreater(r["combinations_with_not_yet_checked"], 100)
        self.assertEqual(r["checks_failed"], []); self.assertGreaterEqual(len(r["checks"]), 55); self.assertTrue(all(r["checks"].values()))
    def test_recorded_search_results(self):
        s = self.rec["search"]
        self.assertGreaterEqual(s["titles_searched"], 5306); self.assertEqual(s["title_not_first_or_missing"], []); self.assertEqual(s["tab_title_not_first_or_missing"], [])
        self.assertGreater(s["queries_compared_with_the_search_before"], 400); self.assertEqual(s["queries_that_otherwise_differ"], [])

class D_PlanPickerRunStillCurrent(unittest.TestCase):
    """Stage 3d: plan_check.py drives the Plan tab's recipe picker in a browser. This fails if the files changed after that run."""
    def setUp(self):
        self.assertTrue(os.path.exists(P("plan-check.json")), "run tools/classify/plan_check.py"); self.rec = json.load(open(P("plan-check.json"), encoding="utf8"))
    def test_recorded_run_matches_these_files(self):
        for name, h in self.rec["files"].items(): self.assertEqual(h, build_dish.sha(os.path.join(APP, name)), name + " changed since the Plan picker run")
    def test_recorded_run_passed(self):
        r = self.rec
        self.assertEqual(r["recipes"], 5306); self.assertEqual(r["differences"], 0); self.assertEqual(r["lists_with_a_recipe_twice"], 0)
        self.assertEqual(r["combinations_compared"], r["combinations"]); self.assertGreater(r["combinations"], 1000)
        self.assertEqual(r["combinations_where_no_choice_gives_the_picker_list_unchanged"], r["combinations"])
        self.assertGreater(r["combinations_with_held"], 100); self.assertGreater(r["combinations_with_not_yet_checked"], 100)
        self.assertGreater(r["combinations_with_a_switch"], 200)
        self.assertEqual(r["checks_failed"], []); self.assertGreaterEqual(len(r["checks"]), 60); self.assertTrue(all(r["checks"].values()))

if __name__ == "__main__":
    unittest.main(verbosity=1)
