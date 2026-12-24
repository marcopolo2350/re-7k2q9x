"""Main / minor role for each animal protein in a recipe (Stage 1)."""
import re
import rules
from rules import line_hits, norm, FLESH

GARNISH_SUBS = {("pork", "bacon/pancetta"), ("pork", "ham/cured"), ("pork", "sausage"), ("fish", "oily & small fish"), ("fish", "roe"), ("beef", "cured/corned")}
FISH_GARNISH = re.compile(r"anchov|\broe\b|caviar|bottarga|tobiko|masago|tarama")   # a tin of sardines or a herring is a portion, not a garnish
OPTIONAL = re.compile(r"\b(optional|for garnish|to garnish|garnish|for serving|to serve|for topping|as topping|if desired|if you like)\b")
G_PER = {"g": 1, "gram": 1, "grams": 1, "kilo": 1000, "kilos": 1000, "kilogram": 1000, "kilograms": 1000, "tbsp": 15, "tablespoon": 15, "tablespoons": 15, "tsp": 5, "teaspoon": 5, "teaspoons": 5, "kg": 1000, "lb": 453.6, "lbs": 453.6, "pound": 453.6, "pounds": 453.6, "oz": 28.35, "ounce": 28.35, "ounces": 28.35}
INLINE = re.compile(r"(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:[.,]\d+)?))?\s*(kg|grams?|g|lbs?|pounds?|oz|ounces?)\b")
SLICED = re.compile(r"^(thin |thick )?slices? (of )?|\bsliced\b")
VULGAR = {"½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125}
def unit_amount(u):
    """Amounts the import left inside the unit field: '3-4 lb', '½ lb', '300–400 g', '1½ tbsp'. Returns (number, unit) or None."""
    m = re.fullmatch(r"\s*(\d+(?:[.,]\d+)?)?\s*([½¼¾⅓⅔⅛])?(?:\s*(?:-|–|to)\s*(\d+(?:[.,]\d+)?)\s*([½¼¾⅓⅔⅛])?)?\s*([a-z]+)\.?\s*", u)
    if not m or not (m.group(1) or m.group(2)): return None
    a = float((m.group(1) or "0").replace(",", ".")) + VULGAR.get(m.group(2), 0)
    b = (float((m.group(3) or "0").replace(",", ".")) + VULGAR.get(m.group(4), 0)) if (m.group(3) or m.group(4)) else a
    return (a + b) / 2, m.group(5)
PIECE = [(r"\bslabs?\b", 1000), (r"whole (chicken|hen)|roasting chicken|broiler|fryer|\bchickens?$", 1500), (r"turkey$|whole turkey", 5000), (r"duck(ling)?$|whole duck|goose", 2000),
         (r"breast", 170), (r"thigh", 115), (r"drumstick|\blegs?\b|quarter", 130), (r"wing", 45), (r"steak", 225), (r"chop", 170), (r"cutlet|escalope|schnitzel|medallion", 120),
         (r"fillet|filet", 150), (r"rack", 800), (r"\bribs?\b", 150), (r"bacon|rasher|pancetta|streaky", 15), (r"ham|prosciutto", 25), (r"sausage|wurst|chorizo|hot ?dog|frankfurter|link", 85),
         (r"shrimp|prawn", 12), (r"scallop", 25), (r"mussel|clam|oyster", 15), (r"lobster", 500), (r"crab", 200), (r"squid|calamari|octopus", 150), (r"anchov", 4), (r"sardine|sprat", 20),
         (r"meatball", 30), (r"patt(y|ies)|burger", 115), (r"shank|hock|knuckle", 400), (r"tenderloin|loin|roast|shoulder|brisket|joint", 900), (r"fish|trout|bass|bream|snapper|mackerel|herring|tilapia|sole|perch", 250), (r"\b(pieces?|chunks?) (of )?(\w+ )?(meat|beef|mutton|lamb|goat|pork|chicken)\b", 60)]
PIECE = [(re.compile(rx), g) for rx, g in PIECE]

def grams(q, u, item, note=""):
    t = norm(item); u = (u or "").lower().strip()
    if q is None and u:
        ua = unit_amount(u)
        if ua: q, u = ua
    m = INLINE.search(t)
    if m:  # a weight written inside the text, e.g. "ea. (24-32 ounces) new york strip steaks"
        a = float(m.group(1).replace(",", ".")); b = float(m.group(2).replace(",", ".")) if m.group(2) else a
        w = (a + b) / 2 * G_PER[m.group(3)]
        each = re.search(r"\bea\.|\beach\b", t)
        return w * (q if (each and q) else 1)
    if q is None: return None
    u0 = u.split()[0] if u else ""
    if u0 in G_PER: return q * G_PER[u0]
    if u0 in ("cup", "cups"): return q * 140
    if u0 in ("can", "tin", "jar"): return q * 140
    if u0 in ("package", "packet", "pack"): return q * 340
    if u0 in ("slice", "slices", "strip", "strips", "rasher", "rashers"):
        return q * (15 if re.search(r"bacon|pancetta|streaky", t) else 25 if re.search(r"ham|prosciutto|salami", t) else 30)
    if u0 in ("", "piece", "pieces", "large", "small", "medium", "whole"):
        if SLICED.search(t) and re.search(r"sausage|sucuk|chorizo|salami|pepperoni|kielbasa|wurst", t): return q * 10   # slices, not whole sausages
        if SLICED.search(t) and re.search(r"\bslices? ", t): return q * (15 if re.search(r"bacon|pancetta", t) else 25)
        for src in (t, norm(note or "")):       # "veal | meaty shanks": the cut can be in the note
            for rx, g in PIECE:
                if src and rx.search(src): return q * g
    return None

def classify(r):
    """Returns dict group -> {subs, role, grams, why}, plus flavour-only set."""
    per = {}; flav = set(); mm = rules.savoury(r)
    for q, u, item, note in r["i"]:
        hits, f = line_hits(rules.uncured(item), note, mm); flav |= f
        opt = bool(OPTIONAL.search(re.sub(r"\(optional:[^)]*\)", " ", norm(item + " " + (note or "")))))   # "(optional: tripe, liver)" lists extras; the line itself is not optional
        for g, s in hits:
            d = per.setdefault(g, {"subs": set(), "g": 0.0, "known": False, "allopt": True, "lines": 0, "garn": True})
            if (g, s) not in GARNISH_SUBS or (g == "fish" and not FISH_GARNISH.search(norm(item))): d["garn"] = False
            d["subs"].add(s); d["lines"] += 1
            if not opt: d["allopt"] = False
            if g in FLESH:
                w = grams(q, u, item, note)
                if w is not None: d["g"] += w; d["known"] = True
    named = rules.name_hits(r)
    serv = r.get("s") or 4
    for g, d in per.items():
        if g not in FLESH: d["role"] = "present"; continue
        garn = d["garn"]
        intitle = g in named
        if d["allopt"]: d["role"], d["why"] = "minor", "optional or garnish"
        elif intitle: d["role"], d["why"] = "main", "named in title"
        elif d["known"] and (d["g"] >= 225 or d["g"] / serv >= 55): d["role"], d["why"] = "main", "amount"
        elif d["known"] and d["g"] < 115 and d["g"] / serv < 30: d["role"], d["why"] = "minor", "small amount"
        elif garn: d["role"], d["why"] = "minor", "cured or garnish type, not in title"
        else: d["role"], d["why"] = "main", ("amount unknown" if not d["known"] else "middling amount")
    # An amount that is not given proves nothing. If another protein is established as the main (by the title or by its
    # amount), the unmeasured one is a side item ("shrimp crackers", "beef steak" to serve). If it is the only meat or fish
    # in the dish it stays the main, and says why.
    solid = any(d.get("role") == "main" and d.get("why") in ("named in title", "amount", "middling amount") for g, d in per.items() if g in FLESH)
    for g, d in per.items():
        if g in FLESH and d.get("why") == "amount unknown":
            if solid: d["role"], d["why"] = "minor", "amount not given, another protein is the main"
            else: d["why"] = "amount not given, only protein in the dish"
    return per, flav

