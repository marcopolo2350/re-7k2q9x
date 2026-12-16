"""Main / minor role for each animal protein in a recipe (Stage 1)."""
import re
import rules
from rules import line_hits, norm, FLESH

GARNISH_SUBS = {("pork", "bacon/pancetta"), ("pork", "ham/cured"), ("pork", "sausage"), ("fish", "oily & small fish"), ("fish", "roe"), ("beef", "cured/corned")}
OPTIONAL = re.compile(r"\b(optional|for garnish|to garnish|garnish|for serving|to serve|for topping|as topping|if desired|if you like)\b")
G_PER = {"g": 1, "kg": 1000, "lb": 453.6, "lbs": 453.6, "pound": 453.6, "pounds": 453.6, "oz": 28.35, "ounce": 28.35, "ounces": 28.35}
INLINE = re.compile(r"(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:[.,]\d+)?))?\s*(kg|g|lbs?|pounds?|oz|ounces?)\b")
PIECE = [(r"whole (chicken|hen)|roasting chicken|broiler|fryer|\bchickens?$", 1500), (r"turkey$|whole turkey", 5000), (r"duck(ling)?$|whole duck|goose", 2000),
         (r"breast", 170), (r"thigh", 115), (r"drumstick|\blegs?\b|quarter", 130), (r"wing", 45), (r"steak", 225), (r"chop", 170), (r"cutlet|escalope|schnitzel|medallion", 120),
         (r"fillet|filet", 150), (r"rack", 800), (r"\bribs?\b", 150), (r"bacon|rasher|pancetta|streaky", 15), (r"ham|prosciutto", 25), (r"sausage|wurst|chorizo|hot ?dog|frankfurter|link", 85),
         (r"shrimp|prawn", 12), (r"scallop", 25), (r"mussel|clam|oyster", 15), (r"lobster", 500), (r"crab", 200), (r"squid|calamari|octopus", 150), (r"anchov", 4), (r"sardine|sprat", 20),
         (r"meatball", 30), (r"patt(y|ies)|burger", 115), (r"shank|hock|knuckle", 400), (r"tenderloin|loin|roast|shoulder|brisket|joint", 900), (r"fish|trout|bass|bream|snapper|mackerel|herring|tilapia|sole|perch", 250)]
PIECE = [(re.compile(rx), g) for rx, g in PIECE]

def grams(q, u, item):
    t = norm(item); u = (u or "").lower().strip()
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
        for rx, g in PIECE:
            if rx.search(t): return q * g
    return None

def classify(r):
    """Returns dict group -> {subs, role, grams, why}, plus flavour-only set."""
    per = {}; flav = set()
    for q, u, item, note in r["i"]:
        hits, f = line_hits(item, note); flav |= f
        opt = bool(OPTIONAL.search(norm(item + " " + (note or ""))))
        for g, s in hits:
            d = per.setdefault(g, {"subs": set(), "g": 0.0, "known": False, "allopt": True, "lines": 0})
            d["subs"].add(s); d["lines"] += 1
            if not opt: d["allopt"] = False
            if g in FLESH:
                w = grams(q, u, item)
                if w is not None: d["g"] += w; d["known"] = True
    named = rules.name_hits(r)
    serv = r.get("s") or 4
    for g, d in per.items():
        if g not in FLESH: d["role"] = "present"; continue
        garn = all((g, s) in GARNISH_SUBS for s in d["subs"])
        intitle = g in named
        if d["allopt"]: d["role"], d["why"] = "minor", "optional or garnish"
        elif intitle: d["role"], d["why"] = "main", "named in title"
        elif d["known"] and (d["g"] >= 225 or d["g"] / serv >= 55): d["role"], d["why"] = "main", "amount"
        elif d["known"] and d["g"] < 115 and d["g"] / serv < 30: d["role"], d["why"] = "minor", "small amount"
        elif garn: d["role"], d["why"] = "minor", "cured or garnish type, not in title"
        else: d["role"], d["why"] = "main", ("amount unknown" if not d["known"] else "middling amount")
    return per, flav

