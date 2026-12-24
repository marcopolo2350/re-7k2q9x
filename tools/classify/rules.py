"""Rose's EATS protein classification rules (Stage 1). Reads ingredient lines only.
Nothing here changes recipes: build.py writes a separate table keyed by recipe id."""
import re, json


ANIMALS = r"chicken|beef|veal|pork|turkey|lamb|fish|seafood|shrimp|prawn|clam|lobster|crab|ham|duck|oxtail|meat|bone|shellfish|mussel|mutton|goat|game|poultry|hen|rabbit|venison|pheasant"
FLAVOR = re.compile(r"\b(" + ANIMALS + r")s?('s)?[ -]+(or (vegetable|chicken|beef) )?(bone )?(broth|stock|bouillon|consomm[eé]|base|gravy|soup|flavou?r(ing|ed)?|seasoning|fat|dripping|drippings|demi[- ]?glace|granules|powder|jus|cube|cubes|extract|essence|juice|fond|liquor|stock ?cubes?|schmaltz|grease|spice|rub|masala)\b")
FLAVOR2 = re.compile(r"\b(fish sauce|oyster sauce|shrimp paste|prawn paste|anchovy paste|anchovy essence|worcestershire|clam juice|bonito|dashi|katsuobushi|nam pla|nuoc mam|belacan|bagoong|terasi|trassi|bouillon|stock cube|gelatine?(?![- ]free)|lard|suet|tallow|schmaltz|dripping|drippings|bacon (fat|grease|drippings)|rennet|isinglass|hon[- ]?dashi|kidney fat|(?:lobster|crayfish|crab|shrimp|prawn|anchovy) butter|(?:shrimp|prawn) (?:crackers?|chips)|k[e]?rupuk|jell-?o|jelly (?:crystals|powder)|(?<!vegan )(?<!vegetarian )(?<!gelatin-free )(?<!gelatine-free )(?<!chocolate-coated )(?<!chocolate coated )marshmallows?(?! (?:cr[eè]me?|cream|fluff|spread))|fish stock|meat stock|bone broth|bones?|carcass|giblets?|duck fat|goose fat)\b")
NOTMEAT = re.compile(r"\b(oyster mushrooms?|beef tomato(es)?|serrano (chil\w+|peppers?)|(chil\w+|peppers?) serranos?|fish batter|fish ?slice|chicken[- ]of[- ]the[- ]woods|beefsteak tomato(es)?|hamburger buns?|hot ?dog buns?|burger buns?|duck sauce|crab ?apples?|lamb'?s lettuce|poultry shake|seafood magic|kidney beans?|lady ?fingers?|fish ?(mint|fragrant)|sea ?bass[- ]?wood|monk ?fruit|cod liver oil|ham hock seasoning|turkey red|turkish \w+|jerusalem artichokes?|steak (sauce|seasoning|spice|rub|fries|knives?)|sausage (seasoning|casings?)|poultry seasoning|seafood seasoning|crab boil|fish spice|meat (tenderi[sz]er|thermometer|mallet)|chicken (wire|salt)|egg ?plants?|eggnog|egg (replacer|substitute)|(flax|chia)(seed)? ?eggs?|scotch bonnet|buffalo sauce|mock \w+|vegan \w+( \w+)?|vegetarian \w+( \w+)?|veggie \w+|meatless \w+|plant[- ]based \w+( \w+)?|imitation \w+( \w+)?|soy(a)? (chicken|beef|mince|chunks)|quorn\w*|beyond \w+|impossible \w+|tofurky|pepper ?steak seasoning|bass ale|clam shell|dragon ?fruit|star ?fruit|sweet ?breads? flour|coconut meat|\w*nut ?meats?|(pecan|almond|kernel) meats?|green beans?|string beans?|runner beans?|french beans?|wax beans?|snap beans?|vanilla (beans?|pods?)|coffee beans?|cocoa beans?|cacao beans?|bean sprouts?|jelly beans?|locust bean|tonka beans?|cr[eè]me de \w+|mince ?pies?)\b")

# (group, subtype, regex). First match per ingredient line wins within a group; a line can hit several groups.
RULES = [
 ("chicken","breast", r"chicken (breasts?|cutlets?|tenders?|tenderloins?|fillets?|strips?|escalopes?)|breasts? of chicken|chicken,? breasts?"),
 ("chicken","thigh/leg", r"chicken (thighs?|legs?|drumsticks?|quarters?|leg quarters?)|drumsticks?"),
 ("chicken","wings", r"chicken wings?|wingettes?|drumettes?|(?<!turkey )(?<!duck )\bwings\b"),
 ("chicken","ground", r"(ground|minced) chicken|chicken mince"),
 ("chicken","whole/pieces", r"\b(chicken|chickens|hen|hens|poussins?|cornish (game )?hens?|capon|broiler|fryer|rotisserie chicken|pollo|fowl|h[aä]hnchen)\b"),
 ("turkey","turkey", r"\bturkey\b"),
 ("duck & other poultry","unspecified poultry", r"\bpoultry\b"),
 ("duck & other poultry","duck", r"\b(duck|ducks|duckling|goose|quails?|pheasants?|guinea fowl|pigeons?|squab|partridges?|ostrich)\b"),
 ("beef","ground beef", r"(ground|minced|lean ground|extra[- ]lean ground|lean minced) (beef|chuck|round|sirloin|steak)|beef mince|steak mince|minced beef|hamburger( meat)?|beef patt(y|ies)|burger patt(y|ies)"),
 ("beef","steak", r"\b(steaks?|rib[- ]?eye|sirloin|strip loin|new york strip|flank|skirt|filets? mignons?|fillet steak|beef tenderloin|tenderloin of beef|t[- ]bone|porterhouse|rump steak|round steak|minute steak|flat iron|tri[- ]tip|hanger|entrec[oô]te|tournedos|beef fillet|fillet of beef|bavette|picanha|rouladen?)\b"),
 ("beef","roast/brisket", r"\b(chuck roast|rump roast|pot roast|roast beef|beef roast|brisket|topside|silverside|rib roast|prime rib|standing rib|beef joint|eye of round|bottom round|top round|sauerbraten|round roast|eye round|rump roast|sirloin roast|roast of beef|tafelspitz)\b"),
 ("beef","stew/braise cuts", r"\b(stew(ing)? (beef|meat|steak)|beef (stew meat|chuck|shin|shank|cheeks?|cubes?|chunks)|braising (beef|steak)|chuck|oxtails?|ox cheeks?|beef for stew|gulasch|goulash (beef|meat)|beef shanks?)\b"),
 ("beef","ribs", r"\b(short ?ribs?|beef ribs?|back ribs of beef)\b"),
 ("beef","veal", r"\b(veal|kalb\w*)\b"),
 ("beef","cured/corned", r"\b(corned beef|pastrami|bresaola|beef jerky|salt beef|dried beef|chipped beef|biltong|beef bacon|beef sausages?|basturma|pastirma|sujuk|sucuk)\b"),
 ("beef","other beef", r"\b(beef|ox|rindfleisch)\b"),
 ("pork","bacon/pancetta", r"\b(bacon|pancetta|guanciale|lardons?|speck|streaky|rashers?|bacon bits|salt pork|fatback|pork belly|belly pork)\b"),
 ("pork","ham/cured", r"\b(ham|hams|prosciutto|serrano|gammon|ham hocks?|parma|jam[oó]n|capicola|coppa|mortadella|spam|ham steak|schinken|kassler|ham bone)\b"),
 ("pork","sausage", r"\b(sausages?|chorizos?|salamis?|pepperoni|bratwursts?|frikadelle\w*|kielbasa|andouille|hot ?dogs?|frankfurters?|wieners?|wurst\w*|\w*wurst|linguica|merguez|nduja|black pudding|blood sausage|sausage ?meat|italian sausage|breakfast sausage|chipolatas?|bangers|soppressata|bologna|baloney|longaniza|lap cheong)\b"),
 ("pork","chops/loin", r"pork (chops?|loin|tenderloin|fillet|cutlets?|steaks?|medallions?|escalopes?|schnitzel)|schweine(schnitzel|filet|kotelett)\w*"),
 ("pork","shoulder/pulled", r"pork (shoulder|butt)|boston butt|pulled pork|pork roast|picnic (roast|shoulder)|carnitas"),
 ("pork","ribs", r"(pork|spare|baby back|country[- ]style) ?ribs?|spareribs?|rack of ribs|riblets?"),
 ("pork","ground pork", r"(ground|minced) pork|pork mince"),
 ("pork","other pork", r"\b(pork|pig|piglet|suckling|trotters?|pigs?'? (feet|ears?|trotters?)|schwein\w*|char siu|crackling|chicharr[oó]n\w*)\b"),
 ("lamb & goat","lamb", r"\b(lamb|mutton|hogget|lamm\w*)\b"),
 ("lamb & goat","goat", r"\b(goat|kid goat|chevon)\b"),
 ("game & other meat","game", r"\b(bison|buffalo meat|venison|rabbit|hare|wild boar|boar|deer|elk|moose|reindeer|kangaroo|alligator|iguanas?|frog'?s? legs?|snails?|escargots?|horse|camel)\b"),
 ("game & other meat","offal", r"\b(liver|livers|kidneys|(lamb|veal|ox|pork|calf|pig|beef)'?s? kidney|tripe|shaki|ponmo|kpomo|cow ?skin|tongue|gizzards?|sweetbreads?|brains?|marrow bones?|bone marrow|trotters)\b"),
 ("unspecified meat","ground/minced meat", r"\b(ground meat|minced meat|mince|mincemeat for savou?ry|hackfleisch|gehacktes|keema|kofta meat|meatballs?|mett)\b"),
 ("unspecified meat","meat", r"\b(meat|meats|chil[ei] con carne|cold cuts|deli meat|luncheon meat|doner|gyro meat|shawarma meat|fleisch)\b"),
 ("fish","salmon", r"\b(salmons?|lox|gravlax)\b"),
 ("fish","tuna", r"\b(tunas?|ahi|bonito flakes?|tunny)\b"),
 ("fish","cod & white fish", r"\b(cod|haddock|halibut|pollock|pollack|sole|flounder|sea ?bass|bass|snapper|perch|pike|hake|whiting|catfish|tilapia|plaice|zander|pikeperch|grouper|bream|mahi[- ]mahi|white ?fish|monkfish|turbot|basa|swai|coley|saithe|john dory|barramundi|bacalao|bacalhau|salt ?cod|stockfish|klippfisk|mullet|bolti|walleye|orange roughy|skate|swordfish|carp)\b"),
 ("fish","trout", r"\b(trout|arctic char)\b"),
 ("fish","oily & small fish", r"\b(mackerels?|sardines?|herrings?|anchov(y|ies)|sprats?|eels?|kippers?|pilchards?|smelts?|whitebait|matjes|rollmops?|bloaters?|shad|bluefish)\b"),
 ("fish","roe", r"\b(roe|caviar|tobiko|masago|ikura|tarama|bottarga|batarekh)\b"),
 ("fish","other/unspecified fish", r"\b(fish|fishes|(?!shell|cray|craw|cuttle|star|jelly)\w+fish|flathead|fillets? of fish|smoked fish|fisch\w*|surimi|fish ?cakes?|fish ?balls?|fish fingers?|fish sticks?)\b"),
 ("shellfish","shrimp & prawns", r"\b(shrimps?|prawns?|scampi|langoustines?|krill|gambas?|camarones)\b"),
 ("shellfish","crab", r"\b(crab|crabs|crab ?meat|crabmeat|crabsticks?)\b"),
 ("shellfish","lobster & crayfish", r"\b(lobsters?|crawfish|crayfish|crawdads?|yabbies)\b"),
 ("shellfish","scallops", r"\b(scallops?)\b"),
 ("shellfish","mussels, clams & oysters", r"\b(mussels?|clams?|oysters?|cockles?|periwinkles?|whelks?|abalone|conchs?|geoduck)\b"),
 ("shellfish","squid & octopus", r"\b(squids?|calamari|octopus|cuttlefish)\b"),
 ("shellfish","mixed seafood", r"\b(seafood|shellfish|frutti di mare|sea ?food mix|marinara mix)\b"),
 ("eggs","eggs", r"\b(eggs?|egg yolks?|egg whites?|yolks?|omelette?s?|meringue powder|mayonnaise|mayo|aioli)\b"),
 ("dairy","dairy", r"\b(niter kibbeh|nit'?e?r (?:kibbeh|kibe|qibe)|monterr?ey jack|fromage frais|tzatziki|mozarella|milk|butter|buttermilk|cream|creme|crème|cheese|cheeses|yogh?urt|ghee|whey|curd|curds|paneer|ricotta|mozzarella|parmesan|parmigiano|cheddar|feta|halloumi|mascarpone|quark|kefir|custard|half[- ]and[- ]half|sour cream|cr[eè]me fra[iî]che|condensed milk|evaporated milk|ice cream|gruy[eè]re|gouda|brie|camembert|pecorino|provolone|emmental\w*|labneh|kashk|skyr|k[aä]se\w*|sahne|schmand|milch|butterfat|casein|dulce de leche|khoya|mawa|malai|romano|asiago|gorgonzola|roquefort|stilton|manchego|queso|cotija|fontina|taleggio|burrata|velveeta|grana padano|grana|kaymak|clotted cream|white chocolate|milk chocolate)\b"),
 ("plant protein","tofu & soy", r"\b(tofu|tempeh|seitan|edamame|tvp|textured vegetable protein|soy(a)? (mince|chunks|protein|curls)|bean curd)\b"),
 ("plant protein","beans & lentils", r"\b(beans?|lentils?|chick ?peas?|garbanzos?|dals?|dhal|split peas?|black[- ]eyed peas?|fava|ful|foul|cannellini|borlotti|pinto|adzuki|mung|urad|toor|chana|rajma|hummus|falafel)\b"),
]
RULES = [(g, s, re.compile(rx)) for g, s, rx in RULES]
NONDAIRY = re.compile(r"\b(coconut|almond|soy|soya|oat|rice|cashew|peanut|cocoa|shea|nut|apple|pumpkin|sunflower|seed|vegan|plant|non[- ]dairy|dairy[- ]free|hazelnut|pistachio|sesame|macadamia|hemp|body) (milk|butter|cream|yogh?urt|cheese)\b|\b(cream of tartar|butter ?(beans?|nut|nut squash|lettuce|cup)|butternut|buttercup|cream ?(soda|sherry|crackers?)|milk ?(thistle)|peanut butter|nut butter|cocoa butter|creamed coconut|coconut cream|cream of coconut|cream(ed)? corn|cream style corn|head ?cheese|cheese ?cloth|cheesecloth|lemon curd|bean curd|cream of wheat|ice cream cones?|ice-cream cones?)\b")
MEATGROUPS = ["chicken","turkey","duck & other poultry","beef","pork","lamb & goat","game & other meat","unspecified meat"]
SEAGROUPS = ["fish","shellfish"]
OTHERFLESH = {"chicken","turkey","duck & other poultry","pork","lamb & goat","game & other meat","fish","shellfish"}
FLESH = MEATGROUPS + SEAGROUPS

def norm(s):
    return re.sub(r"\s+", " ", s.lower().replace("’", "'")).strip()

LISTBROTH = re.compile(r"^(low[- ]sodium |reduced[- ]sodium |hot |good |strong |clear |homemade |rich |light )*((" + ANIMALS + r"|vegetable|mushroom)s?(,| or| and|/| &)\s*)+.{0,40}\b(broth|stock|bouillon|consomm[eé])\b")
STEAKOF = re.compile(r"\b(bison|buffalo|elk|deer|kangaroo|ostrich|duck|goat|shark|marlin|tuna|salmon|swordfish|halibut|cod|fish|pork|ham|gammon|lamb|venison|turkey|cauliflower|cabbage|tofu|mushroom|portobello|eggplant|aubergine|shark|veal|chicken|celeriac|seitan|tempeh|watermelon|bacon|mutton) (steaks?|fillet steaks?)\b")

# Phrases that name an animal but mean something else. Rewritten (not deleted) so the real ingredient is still read:
# "chicken eggs" are eggs, "goat cheese" is cheese, "liver sausage" is sausage.
REWRITE = [(re.compile(rx), to) for rx, to in [
 (r"\b(chicken|hen|duck|quail|goose|turkey)'?s? (eggs?)\b", r"\2"),
 (r"\b(goat|sheep|ewe|camel|buffalo|mare)'?s?[ -](cheese|milk|yogh?urt|butter|curd|mozzarella)", r"\2"),
 (r"\bgoats cheese\b", "cheese"), (r"^goats$", "cheese"),           # "goats" alone is a truncated "goats cheese" (import)
 (r"\bliver ?(sausage|wurst)\b", "sausage"),
 (r"\bfowl \(poultry\) stock\b", "poultry stock"), (r"\bblond of veal\b", "veal stock"),
]]
# "turkey bacon", "lamb sausages", "chicken hot dogs" on an ingredient line are turkey, lamb and chicken; the second word alone reads as pork.
# Only on ingredient lines: a title such as "Chicken Bacon Ranch Wraps" names two meats.
CURED = re.compile(r"\b(chicken|turkey|beef|lamb|mutton|veal|goat|duck|venison) (?:cured )?(?:sausages?|bacon|hams?|salami|pepperoni|chorizo|bologna|hot ?dogs?|frankfurters?|franks?|kielbasa|bratwursts?)\b")
CUREDWORD = re.compile(r"\b(?:sausages?|bacon|hams?|salami|pepperoni|chorizo|bologna|hot ?dogs?|frankfurters?|franks?|kielbasa|bratwursts?)\b")
def uncured(item): return CURED.sub(r"\1 cured", norm(item))
def no_pork_cured(r):
    """True when the recipe's only sausage, bacon or ham is of another animal: then those words in its title and steps mean that one."""
    return any(CURED.search(norm(i[2])) for i in r["i"]) and not any(g == "pork" for i in r["i"] for g, _ in line_hits(uncured(i[2]), i[3])[0])
STOCKWORD = re.compile(r"\b(stock|broth|bouillon|consomm[eé])\b")
SAVOURY = re.compile(r"\b(garlic|onions?|cumin|tomato(es)?|ginger|paprika|turmeric|chil\w+|curry)\b")
def savoury(r):
    """True when the other ingredients are savoury, so 'mincemeat' means minced meat and not the sweet fruit filling."""
    return sum(1 for i in r["i"] if SAVOURY.search(norm(i[2])) and "mincemeat" not in norm(i[2])) >= 2

def line_hits(item, note="", meat_mince=False):
    """Return (set of (group, sub) for real ingredients, set of flavour-only animal words).
    meat_mince: the recipe is savoury, so "mincemeat" is minced meat (see savoury())."""
    t = norm(item)
    for rx, to in REWRITE: t = rx.sub(to, t)
    t = re.sub(r"\bmince ?meat\b", "minced meat" if meat_mince else " ", t) if not re.search(r"mince ?pies?", t) else t
    # "chicken | 950 ml, veal, or beef stock": the import split a stock line; the note says it is stock
    if note and STOCKWORD.search(norm(note)) and re.fullmatch(r"(" + ANIMALS + r")s?", t): t = t + ", " + norm(note)
    flav = set()
    for m in FLAVOR.finditer(t): flav.add(m.group(1))
    for m in FLAVOR2.finditer(t): flav.add(m.group(1))
    if LISTBROTH.search(t):
        for m in re.finditer(r"\b(" + ANIMALS + r")\b", t): flav.add(m.group(1))
        t = "broth"
    t2 = FLAVOR.sub(" ", t); t2 = FLAVOR2.sub(" ", t2); t2 = NOTMEAT.sub(" ", t2)
    t2 = STEAKOF.sub(lambda m: m.group(1), t2)
    t3 = NONDAIRY.sub(" ", t2)
    hits = set(); seen = set(); beefword = None
    for g, s, rx in RULES:
        if g in seen: continue
        src = t3 if g == "dairy" else t2
        m = rx.search(src)
        if m:
            hits.add((g, s)); seen.add(g)
            if g == "beef": beefword = m.group(0)
    if re.search(r"\b(lobster|crayfish|crab|shrimp|prawn|anchovy) butter\b", t): hits.add(("dairy", "dairy"))   # a flavoured butter is still butter
    groups = {g for g, _ in hits}
    # "steaks" beside another animal ("venison loin steaks") is that animal's steak, not beef
    if ("beef", "steak") in hits and re.fullmatch(r"steaks?", beefword or "") and (groups & OTHERFLESH) and not re.search(r"\b(beef|ox)\b", t2):
        hits.discard(("beef", "steak"))
    # "minced veal meat" is veal, not veal plus unspecified meat
    if "unspecified meat" in groups and (groups & (set(MEATGROUPS) | set(SEAGROUPS)) - {"unspecified meat"}):
        hits = {h for h in hits if h[0] != "unspecified meat"}
    return hits, flav

def classify(r):
    hits = {}; flav = set()
    mm = savoury(r)
    for q, u, item, note in r["i"]:
        h, f = line_hits(uncured(item), note, mm); flav |= f
        for g, s in h: hits.setdefault(g, set()).add(s)
    return hits, flav

def name_hits(r):
    h, f = line_hits(CUREDWORD.sub(" ", norm(r["n"])) if no_pork_cured(r) else r["n"]); d = {}
    for g, s in h: d.setdefault(g, set()).add(s)
    return d


# Which group a flavour-only word belongs to (used by exclude filters, vegetarian and vegan).
FLAVGROUP = {
 "chicken": "chicken", "hen": "chicken", "poultry": "duck & other poultry", "turkey": "turkey", "duck": "duck & other poultry", "duck fat": "duck & other poultry", "goose fat": "duck & other poultry",
 "beef": "beef", "veal": "beef", "oxtail": "beef", "suet": "beef", "tallow": "beef",
 "pork": "pork", "ham": "pork", "lard": "pork", "bacon fat": "pork", "bacon grease": "pork", "bacon drippings": "pork",
 "lamb": "lamb & goat", "mutton": "lamb & goat", "goat": "lamb & goat", "game": "game & other meat",
 "fish": "fish", "fish sauce": "fish", "anchovy paste": "fish", "anchovy essence": "fish", "worcestershire": "fish", "bonito": "fish", "dashi": "fish",
 "katsuobushi": "fish", "nam pla": "fish", "nuoc mam": "fish", "fish stock": "fish", "isinglass": "fish",
 "seafood": "shellfish", "shellfish": "shellfish", "shrimp": "shellfish", "prawn": "shellfish", "clam": "shellfish", "lobster": "shellfish", "crab": "shellfish", "mussel": "shellfish",
 "hondashi": "fish", "hon-dashi": "fish", "hon dashi": "fish", "anchovy butter": "fish", "rabbit": "game & other meat", "venison": "game & other meat", "pheasant": "duck & other poultry",
 "lobster butter": "shellfish", "crayfish butter": "shellfish", "crab butter": "shellfish", "shrimp butter": "shellfish", "prawn butter": "shellfish",
 "shrimp crackers": "shellfish", "shrimp cracker": "shellfish", "prawn crackers": "shellfish", "prawn cracker": "shellfish", "shrimp chips": "shellfish", "prawn chips": "shellfish", "krupuk": "shellfish", "kerupuk": "shellfish",
 "kidney fat": "beef",
 "oyster sauce": "shellfish", "shrimp paste": "shellfish", "prawn paste": "shellfish", "clam juice": "shellfish", "belacan": "shellfish", "bagoong": "shellfish", "terasi": "shellfish", "trassi": "shellfish",
 "schmaltz": "chicken",
}
def flav_group(word):
    return FLAVGROUP.get(word, "other animal product")   # bouillon, stock cube, gelatin, rennet, bones, dripping, meat stock...

# ---- Animal flavourings named only in the steps (correction 2026-12-18). Nouns only: "dripping wet" and "(not lard)" do not count.
# A hit never asserts the ingredient: build.py holds the recipe for review.
STEP_STOCK = re.compile(r"\b(" + ANIMALS + r")s?('s)?[ -]+(or (vegetable|chicken|beef) )?(bone )?(broth|stock|bouillon|consomm[eé]|stock ?cubes?|drippings?|fat)\b")
STEP_FLAV = re.compile(r"(?<!not )(?<!no )(?<!without )\b(fish sauce|oyster sauce|shrimp paste|prawn paste|anchovy paste|worcestershire|bonito|dashi|hon[- ]?dashi|katsuobushi|nam pla|nuoc mam|gelatine?(?![- ]free)|lard|suet|tallow|schmaltz)\b(?!ed|ing)")
def step_flavour(step):
    """Animal flavourings a step names: list of (word, group)."""
    t = norm(step); t = NOTMEAT.sub(" ", t); out = []
    for m in STEP_STOCK.finditer(t): out.append((m.group(0), flav_group(m.group(1))))
    for m in STEP_FLAV.finditer(STEP_STOCK.sub(" ", t)): out.append((m.group(1), flav_group(m.group(1))))
    return out

UNSPEC_STOCK = re.compile(r"\b(broth|stock|bouillon|consomm[eé])\b")
STOCK_SOURCE = re.compile(r"vegetable|veggie|vegan|mushroom|kombu|miso|" + ANIMALS.replace("|game", "") + r"|dashi|bonito")
DESCRIPTOR = re.compile(r"\b(ea\.?|each|live|fresh|freshly|large|small|medium|whole|chopped|dried|ground|sliced|diced|cooked|raw|frozen|boneless|skinless|dozen|about|approx\w*|of|a|an|the|or|and|ounces?|oz|pounds?|lbs?|g|kg|ml|l|cups?|inch(es)?|cm|pieces?|thick|thin|fine|finely|coarse|good|ripe|firm|peeled|trimmed|cleaned|shucked)\b")
def unreadable(item):
    """True when the import left no ingredient name on the line ('live', 'dozen (24 ea.) raw')."""
    t = norm(item); t = re.sub(r"\(.*?\)", " ", t); t = re.sub(r"[\d.,/\-–½¼¾]+", " ", t); t = DESCRIPTOR.sub(" ", t)
    return len(re.sub(r"[^a-zà-ÿ]", "", t)) < 3


# ---- Packaged products (policy, 2026-12-16): classify from what the product is known to contain, never from its name alone.
# Products that may hide gelatin, lard, suet or shrimp: the recipe is held for review (never vegetarian or vegan).
NOTVEGGUARD = r"(?<!vegan )(?<!vegetarian )(?<!gelatin-free )(?<!meatless )"
PACK_VEG = [(re.compile(NOTVEGGUARD + rx), name) for rx, name in [
 (r"marshmallow (cr[eè]me?|cream|fluff|spread)", "marshmallow creme (some brands use gelatin)"),
 (r"chocolate[- ]coated marshmallow treats?|\bschokok[uü]sse\b", "chocolate-coated marshmallow treats (egg-white foam or gelatin, not stated)"),
 (r"\bmince ?meat\b", "jarred mincemeat (may contain suet)"),
 (r"\brefried beans\b", "refried beans (often made with lard)"),
 (r"\b(thai |red |green |yellow |massaman |panang |tom yum )+curry paste\b|\btom yum paste\b", "curry paste (often contains shrimp paste)"),
 # Policy 2026-12-16: cheeses traditionally set with animal rennet. Unknown source = vegetarian withheld. None is verified either way yet.
 (r"\b(parmesan|parmigiano|grana padano|pecorino|gruy[eè]re|gorgonzola)\b", "cheese traditionally made with animal rennet, source not stated"),
]]
# Products that often contain milk or egg: the recipe can still be vegetarian, but vegan is withheld until someone checks the product.
PACK_VEGAN = [(re.compile(r"(?<!vegan )(?<!dairy-free )(?<!egg-free )(?<!eggless )" + rx), name) for rx, name in [
 (r"\bbutterscotch (chips|morsels|candies|pieces)\b", "butterscotch chips"), (r"\b(nutella|ovaltine|ovomaltine)\b", "branded spread or drink mix (label not checked)"), (r"\bwon ?ton (noodles|wrappers|skins|sheets)\b|\begg ?roll wrappers\b|\bdumpling wrappers\b", "wonton or dumpling wrappers"),
 (r"\bquorn\w*", "Quorn"), (r"\bwafers?\b|\b(cookies?|biscuits?|graham crackers?|digestives?|shortbread|ladyfingers?|lady fingers?|sponge fingers?|amaretti|oreos?)\b", "cookies, wafers or biscuits"),
 (r"\bpuff pastry\b|\b(pie|pastry|tart) (crust|shell|case|dough)s?\b|\bshortcrust\b|\bcrescent (roll|dough)\w*", "ready-made pastry"),
 (r"\bcake mix\b|\b(sponge|pound|angel food) cake\b|\bbrownie mix\b|\bpancake mix\b|\bbisquick\b|\bpudding mix\b|\binstant pudding\b", "cake or pudding mix"),
 (r"\bchocolate\b(?! (liqueur|bitters|extract|mint))|\bcocoa candy\b|\bsprinkles\b|\bcandy\b|\bcand(y|ies) bars?\b", "chocolate or candy"),
 (r"\bmargarine\b|\bwhipped topping\b|\bcool whip\b|\bnon-dairy creamer\b|\bcoffee creamer\b", "margarine or whipped topping"),
 (r"\bcaramels?\b(?! colou?r)|\btoffees?\b|\bfudge\b|\bdulce\b", "caramel, toffee or fudge"),
 (r"\b(tortellini|ravioli|gnocchi|fresh pasta|fresh noodles|naan|brioche|croissants?|challah|doughnuts?|donuts?)\b", "filled or enriched pasta and bread"),
 (r"\bpesto\b|\b(ranch|caesar) dressing\b|\bcoleslaw dressing\b|\bsalad cream\b", "pesto or creamy dressing"),
]]
def packaged(r):
    """(products that put vegetarian in doubt, products that put only vegan in doubt) for one recipe."""
    vegq = set(); veganq = set(); sweet = not savoury(r)
    # Evidence order (policy 2026-12-16): ingredients first, then a verified product, then what the recipe says about
    # itself. A title that says "vegan" settles nothing here. "vegan chocolate" on a line names a different product,
    # so that product is not questioned (the guards in the patterns), but every other line is still read.
    for i in r["i"]:
        t = norm(i[2])
        if re.search(r"\bsee above\b|\brecipe\b|\bhomemade\b(?! or)", t): continue   # made in this recipe, not bought
        for rx, name in PACK_VEG:
            if rx.search(t) and (not name.startswith("jarred mincemeat") or sweet): vegq.add(name)
        for rx, name in PACK_VEGAN:
            if rx.search(t): veganq.add(name)
    return sorted(vegq), sorted(veganq)
