"""Stage 3b: the reference answer for the recipe filters, written separately from filters.js.

filters.js walks the recipes one at a time and asks "does this one match?". This file works the other way round: it builds
sets of recipe ids from the two tables and combines them. Two different routes to the same answer, so a mistake in one shows
up as a difference. test_filters.py and filter_parity.py compare the two by recipe id for every case from cases().

Nothing here is loaded by the app. It reads classes.js, dishes.js and a list of recipe facts ({id, t, tags, cu, ...}).
"""
import itertools, json, os, re, unicodedata
import build_dish

ROLES = ["main", "side", "appetizer", "soup", "salad", "dessert", "bread", "snack", "drink", "condiment", "component"]
PROTEINS = ["chicken", "turkey", "duck & other poultry", "beef", "pork", "lamb & goat", "game & other meat", "fish", "shellfish",
            "unspecified meat", "other animal product"]
MARKS = {"honey": "h"}
# Gluten, dairy, eggs and nuts are kept as one character per recipe (classes.js "a", in ascending id order; an own row's "a").
# Every character is spelled out here once: no = nothing names it, may = may contain it, yes = contains it.
CLASSES = ["gluten", "dairy", "eggs", "nuts"]
CODES = {("~" if chr(40 + n) == chr(92) else chr(40 + n)): dict(zip(CLASSES, words)) for n, words in enumerate(itertools.product(("no", "may", "yes"), repeat=4))}
UNREAD = dict.fromkeys(CLASSES, "may")                     # no code: nothing is known, so nothing is claimed


def load_codes(P):
    js = open(build_dish.P("classes.js"), encoding="utf8").read()
    s = json.loads(re.search(r'"a":("(?:[^"\\]|\\.)*")', js).group(1))
    if len(s) != len(P): raise SystemExit("classes.js: %d class codes for %d recipes" % (len(s), len(P)))
    return {i: CODES[ch] for i, ch in zip(sorted(P), s)}
# The user's own recipes are not in the tables. The "Type" chosen when the recipe was added gives the role (decision 2026-12-18).
OWN_ROLES = {"soup": ["soup"], "comfort": ["main"], "light": ["main"], "lunch": ["main"], "quick": ["main"], "prep": ["main"],
             "breakfast": ["main"], "treats": ["dessert", "snack"]}
# Their protein and diet come from their own ingredient lines, read with the Stage 1 rules (decision 2026-12-18, Stage 3c).
# own_rows: {id: row or None}, rows as build.py writes them (flag = the reasons in words). None = not read.


def as_list(v):
    if v is None or v == "" or v is False: return []
    return list(v) if isinstance(v, (list, tuple)) else [v]


def minutes(r):
    """Minutes a recipe needs, for "30 minutes or less" (v5.30.0): its own time, or its source's when that is longer.
    pt is the source's statement as stored in provenance.js: [least, most] minutes, or words ("60+ minutes", "overnight")."""
    own, says = r.get("t") or 0, r.get("pt")
    if says is None: return own
    if isinstance(says, (int, float)): return max(own, says)
    if isinstance(says, list): return max(own, says[0])
    low = says.lower()
    if any(w in low for w in ("night", "week", "several hours")) or re.search(r"\bdays?\b", low): return max(own, 24 * 60)
    total, seen = 0, set()
    for n, unit in re.findall(r"(\d+)\+? ?(hour|min)", low):
        if unit not in seen: seen.add(unit); total += int(n) * (60 if unit == "hour" else 1)
    return max(own, total)


# "Leave out: pork" must not list a recipe whose own words leave pork open (v5.30.0). Read here from the recipe text itself:
# an ingredient nobody can identify, a stock with no source, a product that is often made with meat, an unnamed meat, or this
# meat or fish named anywhere as an alternative or at serving, unless the text says to leave it away or uses it as a comparison.
SAID = {"chicken": ["chicken(?! eggs?)"], "turkey": ["turkey"], "duck & other poultry": ["duck(?! eggs?)(?! sauce)", "goose", "quail(?! eggs?)", "poultry"],
         "beef": ["beef(?! tomatoes)", "veal", "a steak", "or steak"], "pork": ["pork", "bacon", "ham", "lard", "prosciutto", "pancetta", "chorizo"],
         "lamb & goat": ["lamb(?!'s)", "mutton", "goat(?!'?s? ?(?:milk|cheese|'s))"],
         "fish": ["fish(?! slice)", "salmon", "tuna", "cod", "anchov(?:y|ies)", "catfish", "tilapia", "haddock", "halibut", "trout", "mackerel", "sardines?", "smelts?", "dashi", "bonito"],
         "shellfish": ["shellfish", "shrimps?", "prawns?", "crabs?", "lobsters?", "clams?", "mussels?", "scallops?", "oysters?(?! mushrooms?)", "squid", "octopus", "calamari"],
         "game & other meat": ["game", "venison", "rabbit", "boar", "organ meats?"], "unspecified meat": ["(?:assorted|mixed|other) meats?"]}
NOT_THERE = re.compile(r"\b(?:no|not|without|omit(?:ting)?|never|instead of|leave out(?: the)?|skip(?: the)?|free of)(?: (?:any|the|using|adding|added|more|extra))? [\w'-]+"
                       r"|\b[\w']+[- ]free\b|\b\w+less\b", re.A)
COMPARED = re.compile(r"\b(?:size of|shape of|as big as|as thick as|consistency of|colou?r of|texture of)(?: an?| the)? [\w'-]+|\blike an? [\w'-]+|\b[\w']+-(?:sized?|shaped|colou?red|like)\b", re.A)
OPEN_FLAG = ("no source named", "curry paste", "refried", "mincemeat")


def fold(s):
    s = str(s or "").lower()
    if s.isascii(): return s
    return "".join(c for c in unicodedata.normalize("NFD", s) if not 0x300 <= ord(c) <= 0x36f).replace("\u2019", "'").replace("`", "'")


def texts(r):
    """Every line, note and step of a recipe, folded."""
    out = []
    for x in r.get("i") or []:
        x = [x.get("q"), x.get("u"), x.get("item"), x.get("note")] if isinstance(x, dict) else x
        out.append(fold(x[2]))
        if len(x) > 3 and x[3]: out.append(fold(x[3]))
    return out + [fold(s) for s in r.get("st") or []]


_TEXT = {}
def library_texts():
    if not _TEXT:
        for r in json.load(open(build_dish.P(".input/recipes.json"), encoding="utf8")): _TEXT[r["id"]] = [COMPARED.sub(" ", NOT_THERE.sub(" ", s)) for s in texts(r)]
    return _TEXT


class Reference:
    def __init__(self, recipes, protein=None, dish=None, fav=(), own_rows=None, codes=None):
        P = build_dish.load_protein() if protein is None else protein
        D = build_dish.load_dishes() if dish is None else dish
        C = load_codes(P) if codes is None else codes
        self.order = []; seen = set()
        for r in recipes:                      # each id once, first position wins
            if r["id"] not in seen: seen.add(r["id"]); self.order.append(r["id"])
        self.rec = {}
        for r in recipes: self.rec.setdefault(r["id"], r)
        ids = set(self.order)
        self.own = {i for i in ids if self.rec[i].get("mine")}
        self.tabled = {i for i in ids if i in P and i in D} - self.own
        self.held = {i for i in self.tabled if D[i].get("rev")}
        sorted_ = self.tabled - self.held
        self.role = {x: {i for i in sorted_ if D[i]["p"] == x or x in D[i].get("a", [])} for x in ROLES}
        self.primary = {i: D[i]["p"] for i in sorted_}
        self.bk = {i for i in sorted_ if D[i].get("bk")}
        self.stew = {i for i in sorted_ if D[i].get("stew")}
        for i in self.own:
            roles = OWN_ROLES.get(self.rec[i].get("c"), ["main"])
            for x in roles: self.role[x].add(i)
            self.primary[i] = roles[0]
            if self.rec[i].get("c") == "breakfast": self.bk.add(i)
        self.main = {p: {i for i in self.tabled if p in P[i].get("m", [])} for p in PROTEINS}
        self.anyrole = {p: {i for i in self.tabled if any(p in P[i].get(k, []) for k in ("m", "n", "f", "fg"))} for p in PROTEINS}
        self.sub = {}
        for i in self.tabled:
            for g, subs in P[i].get("s", {}).items():
                if g in P[i].get("m", []):
                    for s in subs: self.sub.setdefault(g + ":" + s, set()).add(i)
        self.mark = {name: {i for i in self.tabled if P[i].get(k)} for name, k in MARKS.items()}
        for x in CLASSES: self.mark[x] = {i for i in self.tabled if C[i][x] == "yes"}
        self.may = {x: {i for i in self.tabled if C[i][x] == "may"} for x in CLASSES}
        self.veg = {i for i in self.tabled if P[i].get("veg") and not P[i].get("flag")}
        self.vegan = {i for i in self.tabled if P[i].get("vegan") and not P[i].get("flag") and not P[i].get("vq")}
        # meat and fish the words of a library recipe leave open
        lib, row_all = library_texts(), lambda i: [p for k in ("m", "n", "f", "fg") for p in P[i].get(k, [])]
        for tok in PROTEINS + ["seafood"]:
            groups = ["fish", "shellfish"] if tok == "seafood" else [tok]
            words = re.compile(r"\b(?:" + "|".join(w for g in groups for w in SAID.get(g, [])) + r")\b", re.A) if any(g in SAID for g in groups) else None
            land = tok not in ("fish", "shellfish", "seafood"); s = self.may[tok] = set()
            for i in self.tabled:
                fl, have = P[i].get("flag") or "", row_all(i)
                if any(g in have for g in groups): continue
                if "unreadable ingredient" in fl or any(w in fl for w in OPEN_FLAG) or (land and ("unspecified meat" in have or "other animal product" in have)) \
                   or (words and any(words.search(t) for t in lib.get(i, []))): s.add(i)
        self.words_of = lambda tok: [w for g in (["fish", "shellfish"] if tok == "seafood" else [tok]) for w in SAID.get(g, [])]
        rows = own_rows or {}
        self.orow = {i: (rows.get(i) or rows.get(str(i)) or None) for i in self.own}
        # an ingredient nobody can identify: the two flag reasons build.py words this way
        blind = lambda o: any(w in (o.get("flag") or "") for w in ("unreadable ingredient line", "broth or stock with no source named"))
        self.own_blind = {i for i in self.own if self.orow[i] is None or blind(self.orow[i])}
        self.fav = set(fav)

    # ---- own recipes, one question at a time: "yes", "no" or "unknown"
    def own_main_yes(self, i, tok):
        o = self.orow[i]
        if o is None: return False
        m = o.get("m", [])
        if tok == "seafood": return "fish" in m or "shellfish" in m
        if ":" in tok:
            g, sub = tok.split(":", 1); return g in m and sub in o.get("s", {}).get(g, [])
        return tok in m

    def own_named(self, i, tok):
        """The title or steps name this protein, no ingredient line has it."""
        fg = self.orow[i].get("fg", []); g = tok.split(":", 1)[0]
        return ("fish" in fg or "shellfish" in fg) if g == "seafood" else g in fg

    def own_diet(self, i, d):
        o = self.orow[i]
        if o is None: return "unknown"
        animal = bool(o.get("m") or o.get("n") or o.get("f")); flag = bool(o.get("flag"))
        if d == "vegan":
            if o.get("vegan") and not flag and not o.get("vq"): return "yes"
            return "no" if (animal or o.get("e") or o.get("d") or o.get("h")) else "unknown"
        if o.get("veg") and not flag: return "yes"
        return "no" if animal else "unknown"

    def own_has(self, i, tok):
        o = self.orow[i]
        if o is None: return False
        if tok in CLASSES: return CODES[o["a"]][tok] == "yes"
        if tok in MARKS: return bool(o.get(MARKS[tok]))
        anyrole = [p for k in ("m", "n", "f", "fg") for p in o.get(k, [])]
        return ("fish" in anyrole or "shellfish" in anyrole) if tok == "seafood" else tok in anyrole

    def own_may(self, i, tok):
        o = self.orow[i]
        if tok in CLASSES: return (UNREAD if o is None else CODES[o["a"]])[tok] == "may"
        if tok in MARKS or self.own_has(i, tok): return False
        if o is None or i in self.own_blind or any(w in (o.get("flag") or "") for w in OPEN_FLAG): return True
        have = [p for k in ("m", "n", "f", "fg") for p in o.get(k, [])]
        if tok not in ("fish", "shellfish", "seafood") and ("unspecified meat" in have or "other animal product" in have): return True
        words = self.words_of(tok); rx = re.compile(r"\b(?:" + "|".join(words) + r")\b", re.A) if words else None
        return bool(rx) and any(rx.search(COMPARED.sub(" ", NOT_THERE.sub(" ", t))) for t in texts(self.rec[i]))

    # ---- one set per choice value
    def main_set(self, tok):
        if tok == "seafood": return self.main["fish"] | self.main["shellfish"]
        if ":" in tok: return self.sub.get(tok, set())
        return self.main[tok]

    def any_set(self, tok):
        if tok in self.mark: return self.mark[tok]
        if tok == "seafood": return self.anyrole["fish"] | self.anyrole["shellfish"]
        return self.anyrole[tok]

    @staticmethod
    def tidy(sel):
        ignored = []
        def keep(field, ok):
            out = []
            for v in as_list(sel.get(field)):
                if ok(v): out.append(v)
                else: ignored.append("%s:%s" % (field, v))
            return out
        prot = lambda v: v in PROTEINS or v == "seafood"
        def prot_or_sub(v):
            v = str(v)
            if ":" not in v: return prot(v)
            g, s = v.split(":", 1); return g in PROTEINS and len(s) > 0
        t = sel.get("time") or 0
        try: t = float(t)
        except (TypeError, ValueError): t = 0
        s = {"roles": keep("roles", lambda v: v in ROLES), "bk": bool(sel.get("bk")), "stew": bool(sel.get("stew")),
             "protein": keep("protein", prot_or_sub), "diet": keep("diet", lambda v: v in ("vegetarian", "vegan")),
             "exclude": keep("exclude", lambda v: prot(v) or v in MARKS or v in CLASSES), "time": t if t > 0 else 0,
             "cu": as_list(sel.get("cu")), "method": as_list(sel.get("method")), "occ": as_list(sel.get("occ")), "chips": as_list(sel.get("chips")),
             "fav": bool(sel.get("fav")), "nu": bool(sel.get("nu"))}
        return s, ignored

    def run(self, sel, except_=None, primary_first=False):
        s, ignored = self.tidy(sel)
        if except_ in ("roles", "protein", "diet", "exclude", "cu", "method", "occ", "chips"): s[except_] = []
        elif except_ in ("bk", "stew", "fav"): s[except_] = False
        elif except_ == "time": s["time"] = 0
        rec = self.rec
        tags = lambda i: rec[i].get("tags") or []
        base = set(self.order)
        for k in s["chips"]: base = {i for i in base if k in tags(i)}
        if s["cu"]: base = {i for i in base if (rec[i].get("cu") or "") in s["cu"]}
        if s["method"]: base = {i for i in base if any(k in tags(i) for k in s["method"])}
        if s["occ"]: base = {i for i in base if any(k in tags(i) for k in s["occ"])}
        if s["time"]: base = {i for i in base if rec[i].get("t") and minutes(rec[i]) <= s["time"]}
        if s["fav"]: base &= self.fav
        if s["nu"]: base = {i for i in base if rec[i].get("isNew")}
        # the user's own recipes take a separate road: each question is settled from their own ingredient lines or left open
        mine = base & self.own; base -= self.own; open_ = set()
        if s["protein"]:
            yes = {i for i in mine if any(self.own_main_yes(i, t) for t in s["protein"])}
            maybe = {i for i in mine - yes if self.orow[i] is None or any(self.own_named(i, t) for t in s["protein"])}
            mine = yes | maybe; open_ |= maybe
        if s["diet"]:
            ans = {i: [self.own_diet(i, d) for d in s["diet"]] for i in mine}
            mine = {i for i in mine if "yes" in ans[i] or "unknown" in ans[i]}
            open_ |= {i for i in mine if "yes" not in ans[i]}
        if s["exclude"]:
            mine = {i for i in mine if not any(self.own_has(i, t) for t in s["exclude"])}
            open_ |= mine & self.own_blind
            open_ |= {i for i in mine if any(self.own_may(i, t) for t in s["exclude"])}
        open_ &= mine
        if s["protein"]: base &= set().union(*(self.main_set(t) for t in s["protein"]))
        unchecked = set()
        if s["diet"] or s["exclude"]:
            unchecked = base - self.tabled
            base &= self.tabled
            if s["diet"]: base &= set().union(*(self.vegan if d == "vegan" else self.veg for d in s["diet"]))
            for t in s["exclude"]: base -= self.any_set(t)
            maybe = set().union(*(self.may.get(t, set()) for t in s["exclude"])) & base      # may contain it: never listed, handed back apart
            base -= maybe; unchecked |= maybe
        base |= mine - open_; unchecked |= open_
        held = set()
        if s["roles"] or s["bk"] or s["stew"]:
            held = base & self.held
            sorted_ = self.tabled - self.held
            base &= sorted_ | self.own
            waiting = unchecked & self.held; unchecked &= sorted_ | self.own      # held as well: stays under "may contain", not under "held"
            for group in (base, unchecked):
                if s["roles"]: group &= set().union(*(self.role[x] for x in s["roles"]))
                if s["bk"]: group &= self.bk
                if s["stew"]: group &= self.stew
            unchecked |= waiting
        inorder = lambda ids: [i for i in self.order if i in ids]
        lst = inorder(base)
        if primary_first and s["roles"]:
            lst = [i for i in lst if self.primary.get(i) in s["roles"]] + [i for i in lst if self.primary.get(i) not in s["roles"]]
        return {"l": lst, "h": inorder(held), "u": inorder(unchecked), "g": ignored}


# ---- the cases both implementations are run on
PD = [None] + [("protein", p) for p in ("chicken", "beef", "pork", "lamb & goat", "turkey", "duck & other poultry", "game & other meat",
                                         "fish", "shellfish", "seafood", "beef:steak")] + [("diet", "vegetarian"), ("diet", "vegan")]
EX = [None] + PROTEINS + ["seafood", "eggs", "dairy", "gluten", "nuts", "honey"]
NAMED = {
    "chicken mains": {"protein": ["chicken"], "roles": ["main"]},
    "beef mains": {"protein": ["beef"], "roles": ["main"]},
    "steak mains": {"protein": ["beef:steak"], "roles": ["main"]},
    "seafood mains": {"protein": ["seafood"], "roles": ["main"]},
    "vegetarian mains": {"diet": ["vegetarian"], "roles": ["main"]},
    "vegan mains": {"diet": ["vegan"], "roles": ["main"]},
    "mains, exclude seafood": {"roles": ["main"], "exclude": ["seafood"]},
    "vegetarian, exclude eggs": {"diet": ["vegetarian"], "exclude": ["eggs"]},
    "chicken or beef mains, 30 minutes or less": {"protein": ["chicken", "beef"], "roles": ["main"], "time": 30},
    "seafood, exclude shellfish": {"protein": ["seafood"], "exclude": ["shellfish"]},
    "no filters": {},
}


def cases(tags=(), cuisines=()):
    """Every case as {"sel": choices, "x": except (optional), "pf": primary-first (optional)}. Deterministic."""
    out = []
    add = lambda sel, **kw: out.append(dict({"sel": sel}, **kw))
    for name in NAMED: add(NAMED[name])
    # the full grid: role x (protein or diet) x one exclusion x the two attributes
    for role, pd, ex, bk, stew in itertools.product([None] + ROLES, PD, EX, (False, True), (False, True)):
        sel = {}
        if role: sel["roles"] = [role]
        if pd: sel[pd[0]] = [pd[1]]
        if ex: sel["exclude"] = [ex]
        if bk: sel["bk"] = True
        if stew: sel["stew"] = True
        add(sel)
    # several choices in one group
    for a, b in itertools.combinations(ROLES, 2):
        for pd in (None, ("protein", "chicken"), ("diet", "vegetarian")):
            sel = {"roles": [a, b]}
            if pd: sel[pd[0]] = [pd[1]]
            add(sel); add(sel, pf=True)
    add({"roles": list(ROLES)}); add({"roles": ["main", "main"]}); add({"roles": ["soup", "main", "side"], "time": 45}, pf=True)
    prots = ["chicken", "beef", "pork", "lamb & goat", "turkey", "fish", "shellfish", "seafood", "beef:steak", "pork:sausage", "chicken:wings"]
    for a, b in itertools.combinations(prots, 2):
        add({"protein": [a, b]}); add({"protein": [a, b], "roles": ["main"]}); add({"protein": [a, b], "roles": ["main"], "time": 30})
    add({"diet": ["vegetarian", "vegan"]}); add({"diet": ["vegetarian", "vegan"], "roles": ["dessert"]})
    for a, b in itertools.combinations(EX[1:], 2):
        add({"exclude": [a, b]}); add({"exclude": [a, b], "roles": ["main"]})
    add({"diet": ["vegetarian"], "exclude": ["eggs", "dairy", "honey"]}); add({"exclude": EX[1:]})
    add({"protein": ["chicken"], "exclude": ["chicken"]})           # always empty
    add({"protein": ["chicken"], "diet": ["vegan"]})                # always empty
    add({"roles": ["drink"], "protein": ["beef"], "stew": True})    # empty
    # time, with and without the other groups
    for t in (10, 15, 20, 30, 45, 60, 120):
        add({"time": t})
        for role in ROLES: add({"time": t, "roles": [role]})
        for pd in PD[1:]: add({"time": t, pd[0]: [pd[1]], "roles": ["main"]})
        add({"time": t, "bk": True}); add({"time": t, "stew": True, "exclude": ["dairy"]})
    # the tag and cuisine filters the app already has
    for k in tags:
        add({"chips": [k]}); add({"method": [k]}); add({"occ": [k], "roles": ["main"]}); add({"chips": [k], "roles": ["dessert"], "diet": ["vegetarian"]})
    for a, b in itertools.combinations(list(tags)[:12], 2):
        add({"chips": [a, b]}); add({"method": [a, b]}); add({"occ": [a, b], "protein": ["chicken", "beef"]})
    for c in cuisines:
        add({"cu": [c]}); add({"cu": [c], "roles": ["main"]}); add({"cu": [c], "roles": ["main"], "exclude": ["seafood"]}); add({"cu": [c], "diet": ["vegetarian"], "roles": ["soup", "salad"]})
    for a, b in itertools.combinations(list(cuisines)[:8], 2): add({"cu": [a, b], "protein": ["chicken"]})
    for sel in ({"fav": True}, {"fav": True, "roles": ["main"]}, {"fav": True, "exclude": ["seafood"]}, {"fav": True, "diet": ["vegetarian"], "roles": ["dessert"]},
                {"nu": True}, {"nu": True, "roles": ["main"]}):
        add(sel)
    # values the engine does not know are skipped and reported
    add({"roles": ["brunch"], "protein": ["tofu"], "diet": ["keto"], "exclude": ["wheat"], "course": "mains", "mn": "chicken"})
    add({"roles": ["brunch", "soup"], "protein": ["chicken", "beef:"], "exclude": ["wheat", "seafood"]})
    add({"exclude": ["gluten", "dairy", "eggs", "nuts"]}); add({"exclude": ["gluten"], "roles": ["dessert"], "time": 45})
    add({"roles": "main", "protein": "chicken", "time": "30"})      # single values and a number typed as text
    add({"time": -5}); add({"time": "abc", "roles": ["salad"]})
    # leaving one group out (the interface uses this to count what a choice would give)
    full = {"roles": ["main"], "protein": ["chicken", "beef"], "diet": ["vegetarian"], "exclude": ["dairy"], "time": 45, "bk": True, "stew": True}
    for x in ("roles", "protein", "diet", "exclude", "time", "bk", "stew"):
        add(full, x=x); add({"roles": ["main"], "protein": ["chicken"], "exclude": ["seafood"], "time": 30}, x=x)
    if tags:
        k = list(tags)[0]
        for x in ("chips", "method", "occ", "fav"): add({"chips": [k], "method": [k], "occ": [k], "fav": True, "roles": ["main"]}, x=x)
    if cuisines: add({"cu": [list(cuisines)[0]], "roles": ["main"]}, x="cu")
    return out


def run_all(ref, cs):
    return [ref.run(c["sel"], c.get("x"), c.get("pf", False)) for c in cs]


if __name__ == "__main__":
    recs = json.load(open(build_dish.P(".input/recipes.json"), encoding="utf8"))
    ref = Reference(recs)
    for name, sel in NAMED.items():
        r = ref.run(sel); print("%-45s %5d  held %d" % (name, len(r["l"]), len(r["h"])))
