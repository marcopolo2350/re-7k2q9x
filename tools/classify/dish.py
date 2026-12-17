"""Stage 2: dish-type rules. One primary role, legitimate second roles, attributes, and an explicit review status.

Evidence order: what the dish is called > what the recipe says about serving > the Stage 1 protein table > the app's
old course tag (a weak hint only, never used alone against other evidence). Nothing here changes a recipe.
Roles: main side appetizer soup salad dessert snack drink condiment bread | component (a preparation, not a finished dish).
Attributes: bk (breakfast), stew (stew, braise or curry). rev = why a person should look at it ("" when sure).
"""
import re

ROLES = ["main", "side", "appetizer", "soup", "salad", "dessert", "snack", "drink", "condiment", "bread", "component"]
FINISHED = ROLES[:-1]

def norm(s):
    s = (s or "").lower().replace("’", "'")
    return re.sub(r"\s+", " ", s).strip()

def W(words): return re.compile(r"\b(" + words + r")\b")

SOUP = W(r"soups?|chowder|bisque|consomm[eé]|gazpacho|minestrone|borsc?ht?|pho|laksa|shorba|chorba|sopa|soupe|suppe|supa|zuppa|potage|ramen|rasam|egusi|pozole|menudo|caldo|sancocho|ajiaco|velout[eé]|vichyssoise|salmorejo|avgolemono|harira|mulligatawny|pepperpot|tom (yum|kha)\w*|miyan|ofe|soppa|zupa|[cç]orba|ros[oó][lł]|leves|juha|soep|miso soup|hot pot|cawl|cullen skink|bouillabaisse|cioppino|juk|congee")
SALAD = W(r"salads?|slaw|coleslaw|tabbouleh|tabouli|fattoush|panzanella|caprese|kachumbar\w*|som tam|raita salad|insalata|salade|salat|salata")
CONDI = r"sauces?|dips?|dressings?|marinades?|rubs?|chutneys?|relish(es)?|pickles?|jams?|jell(y|ies)|marmalades?|syrups?|salsas?|grav(y|ies)|pesto|aioli|mayonnaise|mayo|vinaigrettes?|ketchup|catsup|mustard|seasonings?|spice (mix|blend|rub|paste)|spice mix|masala (powder|paste)|curry (powder|paste)|spreads?|frosting|icing|glaze|compote|coulis|paste|harissa|zhug|chimichurri|sambal|tzatziki|raita|guacamole|hummus|houmous|tapenade|preserves?|conserve|confiture|butter|ghee|cr[eè]me fra[iî]che|sour cream|toum|tahini|mojo|romesco|remoulade|chermoula|duqqa|dukkah|za'?atar|baharat|berbere|garam masala|ras el hanout|adobo seasoning|sofrito|ajvar|baba g?h?anou(sh|j)|muhammara|labneh|bechamel|béchamel|hollandaise|beurre blanc|beurre mont[eé]|custard sauce|caramel sauce|ganache|lemon curd|curd|nuoc cham|ponzu|teriyaki sauce|bbq sauce|hot sauce|chili oil|chilli oil|infused oil|flavou?red oil|croutons?|breadcrumbs?|sprinkles|topping|pico de gallo|kimchi|sauerkraut|achar|atchara|torshi|giardiniera|escabeche|pat[eé]|oil|spices?|condiment|powder|blend|salt|vinegar|extract|charoset|haroset|obatzda|chhundo|achaar|mostarda|bagna cauda|gremolata|tarator|skordalia|taramasalata|tirokafteri|liptauer|rillettes"
CONDI_END = re.compile(r"\b(" + CONDI + r")( [ivx]+| \d+)?$")
PICKLED = re.compile(r"^(quick[- ])?(pickled|preserved|candied|fermented|marinated) ")
DRINK = W(r"smoothies?|lemonade|limeade|limonana|iced tea|tea|chai|coffee|latte|cappuccino|frapp[eé]|cocktail|punch|juice|milkshake|shake|sahlab|salep|karkade\w*|sobia|horchata|lassi|kombucha|ayran|doogh|mojito|margarita|sangria|eggnog|hot chocolate|hot cocoa|cocoa|mocktail|spritzer|cooler|agua fresca|atole|champurrado|cider|mulled wine|gl[uü]hwein|liqueur|toddy|daiquiri|martini|soda|float|kvass|tonic|cordial|squash drink|nectar|infusion|tisane|bubble tea|boba|kefir|buttermilk|drink|beverage|milk|wine|beer|brew|sharbat|sherbet drink|jallab|tamr hindi|qamar el[- ]din|bissap|zobo|kunu|sorrel drink")
DRINK_NOT = W(r"cakes?|bread|braised|chicken|salad|eggs?|pork|beef|lamb|veal|goose|glazed|sauce|soup|loaf|cookies?|biscuits?|muffins?|scallops?|pie|tart|pudding|rice|ribs|ham|stew|sorbet|ice cream|granita|fudge|jelly|battered|poached|marinated|infused|smoked|roast\w*|steamed|fish|prawns?|shrimp|mussels|clams|sausages?|brisket|pancakes?|scones?|buns?|rolls?|truffles|brownies|cupcakes?|frosting|syrup|jam|curd|toast|chops?|meatloaf|cheese|risotto|pasta|noodles?")
DESSERT = W(r"cakes?|cheesecakes?|cupcakes?|cookies?|brownies?|blondies?|puddings?|ice cream|gelato|sorbet|sherbet|granita|fudge|cand(y|ies)|toffee|brittle|truffles?|macaroons?|macarons?|meringues?|pavlova|trifle|mousse|parfait|custard|flan|cr[eè]me br[uû]l[eé]e|cr[eè]me caramel|panna cotta|tiramisu|baklava|baklawa|halva|halwa|kheer|payasam|gulab jamun|jalebi|zalabia|basbousa|kunafa|konafa|knafeh|qatayef|churros|donuts?|doughnuts?|beignets?|eclairs?|profiteroles?|cannoli|strudel|cobbler|crumble|crisp|sundae|popsicles?|ice pops?|lollies|marshmallows?|pralines?|bonbons?|turnovers?|sweets?|dessert|shortcake|sponge|gateau|g[aâ]teau|torte|clafoutis|souffl[eé] glac[eé]|rice pudding|bread pudding|sticky toffee|lamingtons?|madeleines?|biscotti|shortbread|snickerdoodles?|gingerbread|gingersnaps?|whoopie pies?|cake pops?|chocolate bark|caramels?|nougat|turkish delight|lokum|mochi|dango|kuih|kueh|ladoo|laddu|barfi|burfi|mithai|rasgulla|rasmalai|sheera|firni|phirni|malva|koeksisters?|pasteis de nata|custard tarts?|fruit salad|ambrosia|compote|poached pears?|baked apples?|candied|bars|squares|slice|kolaches?|kuchen|stollen|panettone|babka|rugelach|hamantaschen|sufganiyot|loukoumades|galaktoboureko|kataifi|ma'?amoul|ghraybeh|om ali|umm ali|muhallab\w*|mahalab\w*|sahlab pudding|roz bel laban|sweet (rolls?|buns?|bread|dumplings?|soup|pie|pastr\w+)|cinnamon rolls?|sticky buns?|danish|franzbr[oö]tchen|pain au chocolat|tarte tatin")
SWEETPIE = W(r"pies?|tarts?|tartlets?|galette|crostata|pastr(y|ies)|crepes?|cr[eê]pes?|pancakes?|waffles?|fritters?|dumplings?|buns?|rolls?|bread|loaf|muffins?|scones?|puffs?")
BREAD = W(r"bread|breads|rolls|buns|naan|focaccia|bagels?|flatbreads?|tortillas|pita|pitta|chapati|chapatti|roti|paratha|baguettes?|loaf|loaves|biscuits|scones?|muffins?|cornbread|challah|brioche|ciabatta|sourdough|lavash|injera|arepas?|bannock|damper|crumpets?|pretzel rolls|popovers|yorkshire puddings?|johnnycakes?|hushpuppies|breadsticks|grissini|bolillos?|puri|poori|bhatura|kulcha|appam|dosa|idli|aish baladi|eish|khobz|msemen|simit|pogaca|fougasse|soda bread|toast")
BREAD_NOT = W(r"meatloaf|meat loaf|sandwich(es)?|pudding|sauce|salad|soup|cabbage rolls|spring rolls|egg rolls|summer rolls|sausage rolls|lobster rolls?|sushi|pizza|stuffed|filled|with (chicken|beef|pork|ham|bacon|egg|eggs|cheese and)|french toast|avocado toast|toast with|on toast")
SNACK = W(r"chips|crisps|popcorn|crackers|pretzels?|trail mix|granola bars?|energy (bites|balls|bars)|protein (bites|balls|bars)|jerky|(spiced|roasted|candied|glazed|toasted|salted) (nuts|almonds|pecans|cashews|peanuts|walnuts|chickpeas|pumpkin seeds|seeds)|party mix|snack mix|chex mix|nuts and bolts|puppy chow|kale chips|plantain chips|tortilla chips|pita chips|cheese (straws|crisps|puffs)|rice cakes|murukku|chakli|sev|chivda|bhel|namkeen|nimki|mathri|chin chin|lupini|termes|edamame|snack")
COMPONENT = re.compile(r"\b(stock|bone broth|dough|pastry|pie crust|pie shell|tart shell|crust|batter|filling|roux|starter|puff pastry|shortcrust|pasta dough|pizza dough|pizza base|fresh pasta|homemade pasta|egg noodles|breading|brine|court bouillon|fumet|demi[- ]glace|clarified butter|simple syrup|base|mix)( [ivx]+| \d+)?$")
APPET = W(r"wings|dumplings?|potstickers?|gyoza|wontons?|spring rolls?|egg rolls?|summer rolls?|lumpia|cha gio|croquettes?|croquetas|bruschetta|crostini|canap[eé]s?|tapas?|nachos|bites|poppers|samosas?|sambousek|sambusa\w*|pakoras?|bhaji\w*|ceviche|tartare|carpaccio|devill?ed eggs|crab cakes?|rangoon|satay|arancini|fritters?|pinwheels|roll[- ]?ups|rollups|sliders|kebab bites|bacon[- ]wrapped|stuffed mushrooms|stuffed dates|stuffed olives|olive all'ascolana|d[aá]tiles|shrimp toast|prawn toast|cups|finger sandwiches|cucumber sandwiches|mozzarella in carrozza|cheese balls|mozzarella sticks|cheese (ball|balls|sticks|triangles)|baked brie|brie|antipast\w+|mezze|meze|hors d'oeuvres?|appetizers?|starter|finger food|blinis?|vol[- ]au[- ]vents?|tartlets?|gougeres|goug[eè]res|falafel|kibbeh|kofta bites|empanadillas|pigs in (a )?blankets?|cocktail (sausages|meatballs)|(shrimp|prawn|crab|lobster|seafood|oyster) cocktail|oysters|escargots?|calamari|tempura|spanakopita triangles|borek|b[oö]rek|fatayer|gambas al ajillo|patatas bravas|olives|edamame")
MAINFORM = W(r"pasta|spaghetti|linguine|fettucc?ine|penne|rigatoni|tagliatelle|macaroni|mac and cheese|lasagn[ae]|ravioli|tortellini|gnocchi|orzo|noodles?|lo mein|chow mein|pad thai|ramen noodles|udon|soba|pizza|calzone|stromboli|sandwich(es)?|burgers?|cheeseburgers?|tacos?|burritos?|enchiladas?|quesadillas?|fajitas?|tostadas?|wraps?|gyros?|shawarma|kebabs?|kabobs?|casserole|hotdish|pot ?pie|shepherd'?s pie|cottage pie|quiche|frittata|omelett?e|tortilla espa[nñ]ola|risotto|paella|biryani|jambalaya|fried rice|pilaf|pilau|pulao|plov|stir[- ]?fry|stir[- ]?fried|curry|stew|tagine|tajine|goulash|ragout|rago[uû]t|chili|chilli|braised|braise|pot roast|roast|meatloaf|meatballs|schnitzel|cutlets?|chops?|steaks?|fillets?|filets?|kofta|kafta|moussaka|mesaka'?a|parmigiana|parmesan$|bake|gratin dauphinois|strata|hash|bowl|bowls|platter|dinner|supper|pie|tart|wat|wot|tibs|shiro|dal|dhal|daal|tadka|masala|korma|vindaloo|tikka|paneer|bharta|kadhi|sambar|chana|rajma|falafel wrap|pierogi|gozleme|g[oö]zleme|poutine|fondue|souffl[eé]|shakshuka|huevos|eggs benedict|pancakes?|waffles?|french toast|oatmeal|porridge|granola|muesli|congee|grits|crepes?|galettes?|burek|pastitsio|kushari|koshari|fatta|fattah|molokhia|mahshi|dolma\w*|stuffed (peppers?|cabbage|zucchini|eggplants?|aubergines?|tomatoes|squash|vine leaves|grape leaves)|cabbage rolls|rice bowl|donburi|bibimbap|sushi|poke|katsu|teriyaki|adobo|sinigang|rendang|nasi goreng|mee goreng|jollof|fufu|ugali|couscous|tofu")
STEW = W(r"stews?|curry|curries|tagine|tajine|goulash|ragout|rago[uû]t|chili|chilli con carne|braised|braise|casserole de|daube|bourguignon|coq au vin|cassoulet|korma|vindaloo|rendang|masala|wat|wot|wet|tsebhi|zigni|maafe|mafe|domoda|yassa|gumbo|fricass[eé]e|blanquette|pot[- ]au[- ]feu|carbonnade|stroganoff|paprikash|pörkölt|adobo|sinigang|kare[- ]kare|caldereta|mechado|feijoada|moqueca|ropa vieja|birria|pozole rojo|khoresh\w*|ghormeh|fesenjan|tikka masala|butter chicken|dal makhani|saag|palak|karahi|rogan josh|nihari|haleem|dopiaza|jalfrezi|bhuna|madras|kadai|salan|thoran|molee|hotpot")
BREAKFAST = W(r"breakfast|brunch|pancakes?|waffles?|french toast|omelett?es?|scrambled eggs?|fried eggs?|poached eggs?|eggs benedict|benedict|oatmeal|porridge|granola|muesli|overnight oats|baked oatmeal|hash browns?|breakfast hash|shakshuka|huevos rancheros|bagel|egg muffins?|frittata|crepes?|cereal|grits|congee|toast|smoothie bowl|a[cç]a[ií] bowl|chilaquiles|migas|full english|egg sandwich")
SIDE = W(r"mashed potato(es)?|mash|roast(ed)? (potatoes|vegetables|veg|carrots|broccoli|cauliflower|asparagus|brussels sprouts|sprouts|beets?|parsnips|squash|peppers|garlic|tomatoes|corn|cabbage|onions|mushrooms|fennel|sweet potatoes|green beans|zucchini|courgettes?|eggplant|aubergine)|(steamed|saut[eé]ed|sauteed|glazed|creamed|grilled|braised|buttered|fried|stewed|charred|blistered|stir[- ]fried) (potatoes|vegetables|veg|greens|carrots|broccoli|cauliflower|asparagus|sprouts|spinach|kale|cabbage|corn|peas|green beans|beans|mushrooms|onions|leeks|zucchini|courgettes?|okra|plantains?|chard|bok choy|pak choi|shallots|radishes|fennel|rice|eggplant|aubergine|beets?|turnips|collards?|peppers|tomatoes|squash|sweet potatoes|yams?|cassava)|fries|french fries|chips and|wedges|potato gratin|gratin|scalloped potatoes|dauphinoise|hasselback|baked potato(es)?|jacket potato(es)?|potato(es)?|rice|pilaf|pilau|couscous|polenta|grits|quinoa|bulgur|freekeh|stuffing|dressing|baked beans|refried beans|black beans|corn on the cob|creamed (spinach|corn)|succotash|ratatouille|collard greens|greens|coleslaw|sauerkraut|kimchi|plantains?|tostones|maduros|yuca|cassava|fufu|ugali|sadza|nshima|pap|banku|kenkey|spaetzle|sp[aä]tzle|kn[oö]del|dumplings|yorkshire pudding|onion rings|hush ?puppies|vegetables?|veggies|veg|side dish|side|accompaniment|carrots|broccoli|cauliflower|asparagus|brussels sprouts|spinach|kale|cabbage|peas|green beans|mushrooms|zucchini|courgettes?|eggplant|aubergine|okra|beets?|beetroot|turnips|parsnips|squash|pumpkin|corn|leeks|artichokes?|fennel|chard|celeriac|kohlrabi|radishes|sweet potato(es)?|yams?")

BK_ALWAYS = W(r"french toast|bagels?|english muffins?|croissants?|scrambled eggs?|(egg|tofu) scramble|fried eggs?|poached eggs?|eggs benedict|benedict|overnight oats|granola|muesli|hash browns?|shakshuka|shakshouka|chakchouka|huevos rancheros|ful medames|full english|egg muffins?|egg sandwich|smoothie bowl|chilaquiles|migas|upma")
SERVE_SIDE = re.compile(r"\b(as a side( dish)?|side dish|as an accompaniment|accompaniment to|serve (alongside|with (grilled|roast\w*|your (main|favou?rite (meat|protein|main))|meat|fish|chicken|steak|any main)))\b")
SERVE_APP = re.compile(r"\b(as an? (appetizer|appetiser|starter|hors d'oeuvre|canap[eé])|appetizers?|appetisers?|hors d'oeuvres?|finger food|party (food|snack|platter)|with toothpicks|cocktail sticks)\b")
SERVE_SNACK = re.compile(r"\b(as a snack|snack(s|ing)?|tea[- ]time|munch)\b")
SERVE_DIP = re.compile(r"\b(for dipping|as a dip|dipping sauce|serve with (crackers|crudit[eé]s|pita chips|tortilla chips|chips|bread sticks)|spread (it )?on (bread|toast|crackers)|drizzle over|spoon over|pour over|as a (sauce|condiment|topping|marinade|spread|relish)|store in (a |an )?(sterili[sz]ed |airtight |clean )?(jars?|bottles?)|into (sterili[sz]ed )?jars)\b")
SERVE_MAIN = re.compile(r"\b(as a main( course| dish)?|main course|main dish|serve (over|with|on) (rice|noodles|pasta|mashed potatoes|couscous|injera|fufu|ugali|polenta|naan|chapati|roti|tortillas|steamed rice|bread)|for (dinner|lunch|supper))\b")
SWEET_ING = re.compile(r"\b(sugar|honey|maple syrup|chocolate|cocoa|condensed milk|icing|caramel|jam|molasses|treacle|golden syrup|vanilla|marshmallow\w*|candy|sprinkles|jaggery|dates?|custard|jello|jell-o)\b")
SAVOURY_ING = re.compile(r"\b(garlic|onions?|shallots?|cumin|paprika|turmeric|chil\w+|pepper|mustard|soy sauce|stock|broth|vinegar|parsley|cilantro|coriander|thyme|oregano|rosemary|tomato(es)?|cheddar|parmesan|olive oil)\b")

# bread or dessert is decided by the dough, not by one word in the name (2026-12-17)
LEAVEN_YEAST = re.compile(r"\b(yeast|sourdough|bread flour|starter|levain)\b")
LEAVEN_CHEM = re.compile(r"\b(baking powder|baking soda|bicarbonate|bicarb|self[- ]?rais\w+|self[- ]?ris\w+)\b")
FLOUR = re.compile(r"\b(flour|cornmeal|maize meal|polenta|semolina|masa|oats|bran|bisquick|baking mix)\b")
STRONG_SWEET = re.compile(r"\b(chocolate|cocoa|jam|icing|frosting|powdered sugar|confectioners'? sugar|icing sugar|caramel|sprinkles|marshmallow\w*|condensed milk|custard|nutella|candy|marzipan|nougat)\b")
SWEET_NAME = re.compile(r"\b(sweet|chocolate|cinnamon|sugar|jam|marzipan|nougat|streusel|frosted|iced|glazed|sticky|honey|caramel|custard|filled|chelsea|hot cross|monkey|cream|syrup|dessert)\b")
BREAD_SHAPE = re.compile(r"\b(rolls|buns|loaf|loaves|muffins?)$")
BREAD_PLAIN = re.compile(r"\b(scones?|biscuits|cornbread|corn bread|soda bread)\b")
# a role word that only describes the dish, followed by what the dish actually is
BREAD_TAIL = re.compile(r"\b(omelett?e|bake|casserole|stuffing|dressing|strata|salad|soup|crumbs?|sauce|dumplings|balls|sticks|bowl|pizza)\b")
SALAD_TAIL = re.compile(r"\b(toasts?|wraps?|sandwich(es)?|panini|paninis|rolls?|skewers|kebabs?|bowls?|pizza|pasta|burgers?|tacos?|pitas?|bagels?|crostini|bruschetta|melts?|sliders?|quesadillas?|boats|cups|bites|baguettes?|subs?|tartines?)\b")
DESSERT_ADJ = re.compile(r"\b(sweet|danish)\b(?=\s+\S)")

HEADSPLIT = re.compile(r"\s+(with|in|on|over|for|and its|served|topped|stuffed with|filled with|w/|au|aux|à la|a la|alla|al|con|en|mit|bil|bel)\s+")

def parts(name):
    """Name without the bracketed gloss, the gloss, and the head (what the dish is, before 'with/in/on …')."""
    n = norm(name)
    gloss = " ".join(re.findall(r"\(([^)]*)\)", n))
    plain = re.sub(r"\([^)]*\)", " ", n)
    plain = re.sub(r"[,:;–—-]+\s", " , ", plain)
    plain = re.sub(r"\s+", " ", plain).strip(" ,")
    plain = re.sub(r"^(classic|easy|quick|simple|homemade|home-made|best|perfect|traditional|authentic|basic|my|mom's|grandma's|our|the|a|an|ultimate|super|really|very|one[- ]pot|slow[- ]cooker|instant pot|air[- ]fryer|microwave|no[- ]bake|vegan|vegetarian|gluten[- ]free|low[- ]carb|keto|healthy|spicy|creamy|crispy|cheesy|\d+[- ]ingredient|\d+[- ]minute)\s+", "", plain)
    plain = re.sub(r"\s+(i|ii|iii|iv|v|vi|\d+)$", "", plain)
    head = HEADSPLIT.split(plain)[0].split(" , ")[0].strip()
    ghead = HEADSPLIT.split(gloss)[0].strip() if gloss else ""
    return plain, gloss, head, ghead

def classify_dish(r, c):
    """r = exported recipe, c = its Stage 1 protein row. Returns {p, a, bk, stew, rev, why}."""
    plain, gloss, head, ghead = parts(r["n"])
    both = (plain + " " + gloss).strip()
    heads = (head + " | " + ghead).strip(" |")
    steps = norm(" ".join(r.get("st") or []))
    ings = norm(" ; ".join(str(i[2]) for i in r.get("i") or []))
    tags = set(r.get("tags") or [])
    mainp = bool(c.get("m")); minorp = bool(c.get("n")); eggs = bool(c.get("e"))
    sweet = len(SWEET_ING.findall(ings)); sav = len(SAVOURY_ING.findall(ings))
    is_sweet = sweet >= 1 and sav <= 1 and not mainp and not minorp
    also = []; rev = ""; why = ""
    dhead = DESSERT_ADJ.sub(" ", head); dheads = (dhead + " | " + DESSERT_ADJ.sub(" ", ghead)).strip(" |")
    yeast = bool(LEAVEN_YEAST.search(ings)); strong = len(set(STRONG_SWEET.findall(ings)))

    def bread_or_dessert():
        """For a name that ends in a bread word. None = not a bread at all (a loaf or roll with no dough, or the bread is only an ingredient)."""
        h = head if BREAD.search(head) else ghead
        ms = list(BREAD.finditer(h))
        if not ms or mainp or BREAD_NOT.search(both): return None
        tail = h[ms[-1].end():]
        if DESSERT.search(tail) or BREAD_TAIL.search(tail): return None
        last = ms[-1].group(0)
        if re.search(r"toasts?$", last): return "bread" if (sav >= 1 or sweet == 0) else None
        if BREAD_SHAPE.search(last) and not (FLOUR.search(ings) and (yeast or LEAVEN_CHEM.search(ings))):
            return "dessert-only" if (strong >= 1 or sweet >= 3) and sav <= 1 else None      # a loaf or muffin with no dough
        if (sav >= 3 and sweet <= 1) or re.search(r"\b(cornbread|corn bread)\b", h): return "bread"
        if yeast:
            rich = re.search(r"\b(filled|sticky|chelsea|hot cross|monkey|iced|frosted|glazed|marzipan|nougat|chocolate|custard|cream|jam)\b", both)
            bunsweet = re.search(r"\b(cinnamon|sweet|sugar|honey)\b", both) and re.search(r"\b(rolls|buns)$", last)
            return "dessert" if sweet >= 1 and (rich or bunsweet or (strong >= 1 and sweet >= 2)) else "bread"
        named_sweet = bool(SWEET_NAME.search(both)) or bool(DESSERT.search(DESSERT_ADJ.sub(" ", h[:ms[-1].start()])))
        if BREAD_PLAIN.search(h): return "dessert" if sweet >= 1 and ("desserts" in tags or (strong >= 1 and sweet >= 2 and named_sweet)) else "bread"
        return "dessert" if strong >= 1 or sweet >= 3 or (named_sweet and sweet >= 1) or ("desserts" in tags and sweet >= 1) else "bread"

    def out(p, w):
        nonlocal why
        why = w; return p

    def primary():
        nonlocal rev
        # 1. the head of the name says what the dish is
        cond_head = CONDI_END.search(head) or re.search(r"\bsalsa (verde|roja|macha|criolla|cruda|fresca)$", head) or (ghead and CONDI_END.search(ghead)) or PICKLED.search(head)
        if cond_head and not re.search(r"\b(peanut butter|apple butter) (cookies?|cake|pie|bars?|fudge|cups?)", both):
            if mainp:   # identity decides, not the protein: Crab Dip is party food, Bolognese Sauce is a sauce
                if re.search(r"\b(dips?|spreads?|pat[eé]|rillettes|taramasalata)$", head) or (ghead and re.search(r"\b(dips?|spreads?|pat[eé])$", ghead)):
                    also.append("condiment"); return out("appetizer", "dip or spread with meat or seafood")
                if re.search(r"\b(sauces?|grav(y|ies)|salsas?|dressings?|relish(es)?|chutneys?|pesto|paste|sambal|marinades?|vinaigrettes?|butter|pickles?|preserves?)( verde| roja)?( [ivx]+| \d+)?$", head): return out("condiment", "sauce or relish that contains meat or seafood")
                rev = "named like a condiment but has a main protein"
                return out("main", "condiment name with a main protein")
            if not DESSERT.search(head) or re.search(r"sauce|syrup|frosting|icing|glaze|curd|jam|compote", head):
                return out("condiment", "name head is a condiment")
        if COMPONENT.search(head) and not SOUP.search(head) and not re.search(r"\b(trail|snack|party|chex|cake|muffin|pancake|brownie|cookie) mix$", head):
            return out("component", "name head is a preparation")
        if SOUP.search(heads) and not re.search(r"\bsoup (dumplings|mix)\b", both):
            if re.search(r"^sweet\b|\bdessert\b", both) and is_sweet: also.append("dessert")
            return out("soup", "name says soup")
        sm = SALAD.search(head)
        if SALAD.search(heads) and not re.search(r"salad (dressing|sandwich|cream)", both) and not (sm and SALAD_TAIL.search(head[sm.end():])):
            if re.search(r"\b(fruit|ambrosia)\b", heads) and is_sweet: return out("dessert", "fruit salad")
            return out("salad", "name says salad")
        if SNACK.search(heads) and not re.search(r"fish (and|&|'?n'?) chips|chips (and|with) (gravy|cheese|curry)|chocolate chips|chip cookies|nachos", both):
            return out("snack", "name says snack")
        dk = DRINK.search(head) or (ghead and DRINK.search(ghead))
        if dk and re.search(r"\b(smoothies?|milkshakes?|shakes?|lattes?|frapp[eé]s?)$", head) and not mainp: return out("drink", "name says drink")
        if dk and not DRINK_NOT.search(both) and not mainp and not (dk.group(0) in ("milk", "wine", "beer", "cocoa", "cider", "tonic", "float", "nectar", "soda", "punch", "tea", "coffee", "kefir", "buttermilk", "brew") and not re.search(dk.group(0) + r"( [ivx]+)?$", head + "|" + ghead)):
            return out("drink", "name says drink")
        bd = bread_or_dessert() if BREAD.search(heads) else ""
        if bd == "dessert-only": return out("dessert", "sweet bake named like a bread")
        if bd == "bread":
            if SWEET_NAME.search(both) and sweet >= 1 and sav <= 1 and not re.search(r"\b(cornbread|corn bread)\b", both): also.append("dessert")
            if not rev and re.search(r"\b(and|&)\b", head): rev = "bread served with something: could be a meal"
            elif not rev and plain != head and re.search(r"\b(cheese|mozzarella|feta|pesto|tomato(es)?|onions?|ham|bacon|eggs?|meat|chicken|beef|sausage|olives|marmalade|curry|beans|tuna|anchov\w+|mushrooms?|peppers?|spinach)\b", plain[len(head):]): rev = "bread with a topping or filling: could be a meal"
            elif not rev and not yeast and not BREAD_PLAIN.search(heads) and not re.search(r"\bcorn\b", heads) and ((sweet >= 1 and re.search(r"\bmuffins?\b", heads)) or (re.search(r"\b(loaf|loaves|bread)\b", heads) and (sweet >= 2 or (sweet >= 1 and re.search(r"\b(banana|pumpkin|zucchini|courgette|raisin|apple|cranberry|berry|blueberry|fruit|date|carrot|lemon|orange)\b", both))))): rev = "sweet quick bread: bread or dessert is a judgment call"
            return out("bread", "name says bread")
        if bd == "dessert":
            if yeast: also.append("bread")
            return out("dessert", "sweet bake named like a bread")
        if DESSERT.search(dheads) and not mainp and not re.search(r"\b(crab|fish|salmon|potato|corn|rice|zucchini|onion|cheese|meat|lentil|vegetable|savou?ry|polenta|tuna|shrimp|prawn|chickpea|bean) (cakes?|puddings?|fritters?|custard|mousse|bars)\b|yorkshire pudding|black pudding|blood pudding|pease pudding|pancakes?|johnny ?cakes?|rice cakes|hoe ?cakes?|fish ?cakes?|griddle ?cakes?|oat ?cakes?", both) and not (sav >= 3 and sweet == 0) and not ("desserts" not in tags and re.search(r"\b(sweet potato(es)?|sweet corn|sweetcorn|sweet peppers?|sweet onions?|sweetbreads?|sweet and sour|sweet chil\w+|cornbread|corn bread)\b", both)):
            return out("dessert", "name says dessert")
        if re.search(r"\bsweet\b", heads) and not re.search(r"\bsweet (potato(es)?|corn|peppers?|onions?|and sour|chil\w+|plantains?|peas|mustard|pickles?|relish)\b|sweetcorn|sweetbreads?", both) and is_sweet and sweet >= 2 and not SIDE.search(heads) and not CONDI_END.search(head):
            return out("dessert", "name says dessert")
        if "desserts" in tags and not mainp and not minorp and sweet >= 1 and not re.search(r"\b(cornbread|corn bread)\b", both):
            return out("dessert", "sweet dish (old dessert label agrees with its ingredients)")
        if SWEETPIE.search(heads) and is_sweet and sweet >= 2 and "desserts" in tags:
            if re.search(r"pancakes?|waffles?|crepes?|cr[eê]pes?", heads): also.append("main")
            return out("dessert", "sweet baked item")
        if re.search(r"pancakes?|waffles?|french toast|oatmeal|porridge|granola|muesli|overnight oats|crepes?|cr[eê]pes?|congee|grits", heads):
            return out("main", "breakfast dish eaten as the meal")
        # 2. appetizer needs positive evidence
        app = APPET.search(heads)
        if app or (SERVE_APP.search(steps) and not STEW.search(both)):
            if not app and mainp and MAINFORM.search(heads): pass
            else:
                return out("appetizer", "named or served as an appetizer")
        # 3. a main protein, or a main-dish form
        if mainp:
            if re.search(r"\b(spread|p[aâ]t[eé]|rillettes|mousse|terrine)\b", both): return out("appetizer", "meat or fish spread")
            return out("main", "has a main protein")
        weakform = re.search(r"\b(casserole|bake|braised|braise|hash|gratin|roast|stir[- ]?fry|stir[- ]?fried|masala|bowl|tart|pie)\b", heads) and not re.search(r"\b(pasta|pizza|sandwich|burger|taco|burrito|curry|stew|quiche|omelett?e|frittata|lasagn\w+|noodles?|pot ?pie|rice bowl)\b", heads)
        veg_only = not (eggs or minorp or re.search(r"\b(beans?|lentils?|chickpeas?|tofu|paneer|tempeh|seitan|quorn|eggs?|pasta|noodles?)\b", ings))
        if weakform and veg_only and ("sides" in tags or SERVE_SIDE.search(steps)) and not SERVE_MAIN.search(steps):
            also.append("main"); return out("side", "vegetable dish with no protein")
        if MAINFORM.search(heads) or STEW.search(heads):
            if re.search(r"\b(rice|pilaf|pilau|pulao|couscous|gratin|hash|bake)\b", head) and not (eggs or minorp or re.search(r"\b(beans?|lentils?|chickpeas?|tofu|paneer|cheese|eggs?)\b", ings)) and not SERVE_MAIN.search(steps):
                also.append("main"); return out("side", "plain grain or vegetable dish")
            if SERVE_SIDE.search(steps) and not SERVE_MAIN.search(steps) and not re.search(r"\b(pasta|pizza|sandwich|burger|taco|burrito|curry|stew|casserole|quiche|omelett?e|frittata|lasagn\w+|noodles?)\b", heads):
                also.append("main"); return out("side", "recipe serves it as a side")
            return out("main", "main-dish form")
        # 4. what the recipe says about serving
        if SERVE_DIP.search(steps) and not SERVE_MAIN.search(steps) and ("sauces" in tags or re.search(r"\b(blend|process|pur[eé]e|whisk|jar)\w*\b", steps)) and not SIDE.search(heads):
            return out("condiment", "recipe uses it as a sauce, dip or spread")
        if SERVE_SIDE.search(steps): return out("side", "recipe serves it as a side")
        if SERVE_SNACK.search(steps) and "snacks" in tags: return out("snack", "recipe calls it a snack")
        if SIDE.search(heads) or SIDE.search(both):
            if SERVE_MAIN.search(steps) or re.search(r"\b(beans?|lentils?|chickpeas?|tofu|paneer)\b", ings) and "mains" in tags: also.append("main")
            return out("side", "vegetable, potato or grain dish with no main protein")
        # 5. weak hints: old course tag, only when nothing contradicts it
        if is_sweet and sweet >= 2 and ("desserts" in tags or not sav): return out("dessert", "sweet ingredients, no savoury ones")
        hint = [t for t in ("soups", "salads", "drinks", "sauces", "breads", "snacks", "appetizers", "sides", "stews", "mains") if t in tags]
        MAP = {"mains": "main", "stews": "main", "sides": "side", "appetizers": "appetizer", "soups": "soup", "salads": "salad", "snacks": "snack", "sauces": "condiment", "breads": "bread", "drinks": "drink"}
        if hint:
            rev = "no decisive evidence; placed by the app's old label"
            return out(MAP[hint[0]], "old label only")
        rev = "no decisive evidence"
        return out("main" if (eggs or minorp or re.search(r"\b(beans?|lentils?|chickpeas?|tofu|paneer|cheese)\b", ings)) else "side", "guess")

    p = primary()
    # the rules never place a main-protein dish as a side (a reviewed correction may); sauces and dips are judged by what they are
    if mainp and p == "side":
        rev = rev or "rule placed a main-protein dish as " + p; p = "main"
    # a placement that rests on weak evidence and contradicts every old label is held for a reviewer
    WEAK = ("has a main protein", "main-dish form", "name says bread", "vegetable, potato or grain dish with no main protein", "named or served as an appetizer", "plain grain or vegetable dish", "vegetable dish with no protein", "recipe serves it as a side", "breakfast dish eaten as the meal", "sweet ingredients, no savoury ones", "recipe uses it as a sauce, dip or spread")
    _M = {"mains": "main", "stews": "main", "sides": "side", "appetizers": "appetizer", "soups": "soup", "salads": "salad", "desserts": "dessert", "snacks": "snack", "sauces": "condiment", "breads": "bread", "drinks": "drink"}
    old = {_M[t] for t in tags if t in _M}
    if why == "name says bread" and "dessert" in also and "dessert" in old: old = old | {"bread"}      # sweet bread: either label is a fair reading
    if not rev and why in WEAK and p not in old and not (why == "has a main protein" and not old): rev = "rule and the app's old label disagree"
    # stew or curry: the dish itself, not chili as a seasoning or a stew word that only describes a casserole or noodle soup
    sm = STEW.search(head) or STEW.search(ghead) or STEW.search(both)
    stew = bool(sm) and p in ("main", "soup", "side")
    if stew and re.search(r"\b(with|and|&)( \w+){0,3} chil(i|li|ies|lies|e)\b|\bchil(i|li) (mac|cornbread|dogs?|fries|cheese|oil|sauce|paste|powder|garlic|lime|crisp)\b|\b(curry|curried|masala) (noodle soup|powder|paste|leaves|rice|mayo\w*|fries|puffs?|dosa)\b|\bmasala (dosa|chai|tea)\b", both): stew = False
    # breakfast: named as one, or a dish the reviews consistently called breakfast (2026-12-17). The app's old breakfast tag is not evidence.
    explicit = bool(re.search(r"\b(breakfast|brunch)\b", both))
    bk = explicit or bool(BK_ALWAYS.search(both)) \
        or (bool(re.search(r"\b(pancakes?|waffles?)\b", both)) and sav <= 1 and not mainp) \
        or (bool(re.search(r"\b(oatmeal|porridge|oats)\b", both)) and sav <= 1 and not mainp and not re.search(r"\b(cookies?|bars?|bread|cake|crumble|crisp)\b", both)) \
        or (bool(re.search(r"\bmuffins?\b", both)) and p == "bread") \
        or (bool(re.search(r"\b(omelett?es?|omelets?|scrambles?)\b", both)) and not re.search(r"\b(spanish|potato|frittata|tortilla|rolls?|noodles?|rice)\b", both))
    if p in ("condiment", "drink", "soup", "salad", "snack", "component", "dessert", "appetizer") and not explicit: bk = False
    # legitimate second roles, on positive evidence only
    if p == "soup" and (mainp and (SERVE_MAIN.search(steps) or re.search(r"\b(noodles?|rice|pasta|dumplings?|potatoes|beans?|lentils?|barley|fufu|swallow)\b", ings))): also.append("main")
    if p == "salad" and mainp: also.append("main")
    if p == "salad" and not mainp and re.search(r"\b(potato(es)?|slaw|coleslaw|corn|macaroni|beans?)\b", both): also.append("side")
    if p == "main" and (APPET.search(both) or re.search(r"\b(quesadillas?|empanadas?)\b", heads)) and "appetizer" not in also: also.append("appetizer")
    if p == "side" and SERVE_APP.search(steps): also.append("appetizer")
    if p == "condiment" and re.search(r"\b(hummus|houmous|guacamole|baba g?h?anou\w+|muhammara|pat[eé]|tapenade|labneh)\b", both): also.append("appetizer")
    if p == "bread" and SNACK.search(both): also.append("snack")
    also = [a for i, a in enumerate(also) if a != p and a not in also[:i]]
    if mainp: also = [a for a in also if a != "side"]
    return {"p": p, "a": also, "bk": bk, "stew": stew, "rev": rev, "why": why}
