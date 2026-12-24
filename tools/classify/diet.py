"""Gluten, dairy, egg and nuts: does a recipe contain it? yes / may / no.

The same idea as rules.py, for four things a person may want to leave out. It reads the ingredient lines with their notes,
the steps, and the title. The answer is one of three:
    2  contains it: a line or a step names it, or names a product that is made with it
    1  may contain it: a product whose content varies, a line nobody can read, a serving suggestion, or only the title names it
    0  nothing in the recipe's text names it
0 means exactly that. It is not an allergy check: traces, shared equipment and what a brand puts in its product are unknown.
Only 0 may ever be shown to someone who asked to leave the thing out. The decisions on products are listed in README.md.

own.js applies these patterns to the user's own recipes (gen_own.py copies them); test_own.py compares the two on every recipe.
"""
import re
from rules import norm, unreadable

KEYS = ["g", "d", "e", "n"]                      # gluten, dairy, egg, nuts (tree nuts, peanuts, chestnuts, pine nuts; not coconut or nutmeg)
NAMES = {"g": "gluten", "d": "dairy", "e": "eggs", "n": "nuts"}

def alt(s): return "|".join(x.strip() for x in s.strip().strip("|").split("|") if x.strip())
def W(*parts): return r"\b(?:" + "|".join(alt(p) for p in parts) + r")\b"

# words for "made without it": the product named after them is the free kind
NOT_G = r"(?:gluten|wheat)[- ]?free"
NOT_D = r"(?:dairy|lactose|milk|butter)[- ]?free|non[- ]?dairy|vegan|plant[- ]based|veggie"
NOT_E = r"(?:egg)[- ]?(?:free|less)|vegan|plant[- ]based"
NOT_N = r"(?:nut|peanut)[- ]?free"

# ------------------------------------------------------------------------------------------------ phrases that are free
# free in all four classes
FREE_ALL = [
  r"\b(?:cake|pastry|biscuit|bread|cookie)(?=(?: \([^)]*\))?(?: \w+-purpose| self-rising)? flour)|\bpastry(?= \(or all-purpose\) flour)",
  r"\b(?:cakes?|block) (?:of )?(?:(?:fresh|compressed|baker'?s|dry|active) ){0,2}(?:yeast|ragi|tapai|tofu|tempeh|bean ?curd)\b|\blocust bean cakes?\b|\brice cakes?\b|\b(?:clear|red) cake glaze(?: mix)?\b|\bcake (?:glaze|emulsifier)\b",
  r"\b(?:pie|pastry|cake|cake and pastry|tart) fillings?\b(?! enhancer)|\bpie filling enhancer\b|\b(?:gingerbread|speculaas|speculoos|lebkuchen|pumpkin pie|apple pie|pie|cake|cookie|bread)[- ](?:spices?|seasoning)(?: mix)?\b|\bbread and cake enhancer\b",
  r"\bgranola(?=,? (?:or )?(?:laura|quarta|linda))|\brock candy(?: sugar)?\b|\bcaramel colou?r(?:ing)?\b|\bpalm sugar caramel\b|\bcandy (?:thermometer|melts wax)\b|\bsausage casings?\b|\bhog casings?\b|\bvinaigrette dressing\b",
]
FREE = {
 "g": [
  NOT_G + r"(?: (?!or\b|and\b)[\w/:&'-]+){0,3}? (?:flour(?: blend| mix)?|baking mix|bread ?crumbs?|breads?|pastas?|spaghetti|noodles?|crackers?|soy sauce|tamari|oats|oatmeal|tortillas?|beers?|crusts?|pastry|cookies|biscuits|tofu)",
  r"(?:flour|oats|oatmeal|soy sauce|tamari|bread ?crumbs|bread|pasta|noodles|baking powder),? \(?(?<!or )" + NOT_G,
  # flours and starches of other plants. Corn flour, gram flour... and "x or y flour" lists read from the right
  r"\b(?:almond|nut|hazelnut|walnut|pecan|pistachio|peanut|rice|corn|maize|masa|chick ?pea|garbanzo|gram|besan|bean|lentil|pea|lupin|tapioca|cassava|manioc|yuca|potato|sweet potato|coconut|soya?|soybean|sorghum|millet|teff|ragi|quinoa|amaranth|buckwheat|arrowroot|plantain|banana|sago|yam|okpa|baobab leaf|guinea corn|jowar|bajra|flax|flaxseed|chestnut|tigernut|konjac|mochiko|glutinous|sticky|carob|acorn|poha|urad|moong|water chestnut)(?: dal)?(?:\)|/starch|/gram)? ?(?:/ ?)?(?:flours?|mehl)\b(?:/starch)?",
  r"\bcornflour\b|\bpotato starch or flour\b|\bfor (?:about )?\d+ ?g flour\b|\bflour for \d+ ?g\b",
  r"\b(?:rice|glass|cellophane|bean thread|mung bean|bean|sweet potato(?: starch)?|starch|kelp|shirataki|konjac|zucchini|courgette|spaghetti squash|cucumber|vegetable|tofu)(?: (?:stick|vermicelli|flat))? ?(?:noodles?|vermicelli|sticks?|spaghetti|pasta)\b",
  r"\bbuckwheat(?! noodles)\b|\bwheat ?grass\b|\bcorn/(?=wheat)|\bcorn tortillas?(?: chips?)?\b|\bcorn ?bread mix\b(?=.*" + NOT_G + r")",
  r"\b(?:root|ginger) (?:beer|ale)\b|\bbread ?(?:fruit|nut)s?\b|\bbread(?:[- ]and[- ]butter) pickles?\b|\bbread and cake enhancer\b",
  r"\b(?:pasta|spaghetti|pizza|noodle)(?:'s)? (?:sauce|water|cooking water|cooking liquid|seasoning|cheese|stone|pan|peel|cutter|tray|squash|machine|maker|pot|roller|spoon|server|tongs|bowls?|plates?)\b",
  r"\b(?:everything )?bagel seasoning\b|\b(?:gingerbread|speculaas|lebkuchen|pumpkin pie|apple pie|pie|cake|cookie)[- ]spices?(?: mix)?\b",
  r"\b(?:pie|tart|cake|flan|quiche|bread|loaf|muffin|cupcake|cookie|biscuit|pastry|baking)[- ](?:dish(?:es)?|plates?|pans?|tins?|weights?|beans|tester|rack|ring|stand|board|knife|machine|maker|sheets?|cutters?|scoops?|trays?|cups?|cases?|liners?|papers?|brush(?:es)?|bags?|blender|wheel|mou?lds?|box|fillings?|pumpkin|apples?|glaze(?: mix)?|emulsifier|decorations?)\b",
  r"\b(?:semi-?sweet|bitter-?sweet)\b[^;]*?\bwafers\b|\b(?:pecan|almond|nut|walnut) crumbs\b|\bporridge rice\b",
  r"\b(?:niter|nit'?e?r) kibbeh\b|\bgluten-free version\b|\bpretzel salt\b|\bgoat cheese cakes\b",
  r"\brye whiske?y\b|\bmalt whiske?y\b|\bsingle malt\b|\bbarley malt whisky\b|\bwheat vodka\b",
  r"\b(?:rice|corn|coconut|cassava|potato|seaweed|lentil|almond|nut) (?:cakes?|chips|bread|malt)\b(?! mix)",
  r"\btart(?= (?:baking |cooking |green |red |crisp )?(?:apples?|cherr\w+|plums?|berr\w+|fruit))|\bapples?, tart\b|\bwafers(?= or (?:bars|chopped))",
  r"\bfish ?cakes? \(tteok\)|\bpan ?cake syrup\b|\bcream ?of ?tartar\b",
 ],
 "d": [
  r"(?:" + NOT_D + r")(?: (?!or\b|and\b)[\w/:&'-]+){0,3}? (?:milks?|creams?|butter|cheeses?|yogh?urts?|chocolate(?: chips?)?|margarine|spread|sour cream|ice cream|mozzarella|parmesan|cheddar|feta|eggnog|ghee|buttermilk)",
  r"\b(?:dairy[- ]free|vegan|plant[- ]based) (?:whipped )?(?:toppings?|creamer)\b|\bparve(?: \w+){1,3}|\b(?:beef|pork|meat)\b[^;]*\bhalf and half\b|\bmarshmallow (?:cr[eè]me|cream|fluff|spread)\b",
  r"\b(?:coconut|almond|soya?|oat|rice|cashew|peanut|cocoa|cacao|shea|nut|hazelnut|walnut|pecan|pistachio|macadamia|sesame|sunflower|pumpkin|hemp|flax|pea|tiger ?nut|apple|plum|pear|peach|banana|fruit|seed|body|mango)(?: ?seed)?[ -](?:milks?|butter|cream(?:er)?|yogh?urts?|cheese|kefir)\b",
  r"\b(?:soy dream|silk nog|soy cuisine)(?:[- ]brand)?(?: vanilla)?(?: ice cream| cream)?(?: substitute)?\b",
  r"\bcream(?:s|ed)? (?:of )?(?:tartar|coconut|soda|sherry)\b|\bcream crackers?\b|\bcream of (?:wheat|rice|tartar)\b|\bcreamed (?:coconut|corn|horseradish)\b|\bcream[- ]style corn\b|\bcoconut (?:milk or )?cream\b|\bcream (?:whipper|stabili[sz]er)s?\b|\bcream flour\b",
  r"\bcr[eèé]me de (?:menthe|cassis|cacao|noyaux?|violette|banane?|m[uû]re|framboise|marrons)\b",
  r"\bbutter[- ]?(?:beans?|nuts?(?: squash(?:es)?)?|cups?|lettuce|heads?(?: lettuce)?|fish|fly|flied|flying|leaf|knife|dish)\b|\bbutternut\b|\bbutterhead\b|\bheads? (?:of )?butter lettuce\b",
  r"\b(?:sheep|goat|cow|calf|lamb|pig|milk)[- ]?(?:fish|thistle)\b|\bmilk ?fish\b|\bmilk (?:tins?|cans?|cartons?|bottles?|pan)(?= \(| of (?:processed|rice|beans)| rice| beans)",
  r"\bhead ?cheese\b|\bcheese ?cloths?\b|\bcheese (?:grater|slicer|knife|board)\b|\bleberk[aä]se\b|\bnut cheese\b|\bcheese fruit\b",
  r"\b(?:soya?|bean|tofu) ?curds?\b|\bcurds?(?= \(tofu)|\bfermented (?:red |white )?bean curd\b",
  r"\bswiss (?:chard|steak)\b|\bchard\b|\bjack ?(?:fruit|daniel'?s?)\b|\bapple ?jack\b|\bcatalan cream\b(?=x)|\bcocoa butter\b|\bmilk of magnesia\b|\bcoconut-milk\b",
  r"\bromano (?:beans?|peppers?)\b|\bricotta salata pan\b|\bunsweetened chocolate\b|\bpudding rice\b|\brice pudding rice\b|\bblack pudding\b|\bcustard (?:powder|apples?)\b|\bpudding powder\b",
  r"\bhalf and half(?=, or ground)|\bswiss(?=/austrian| type)|\b(?:cream|caramel|milk)(?=(?:, \w+)*(?: or \w+)? flavou?rs?\b)|\bbutter extract\b",
  r"\b(?:baking |dutch[- ]process(?:ed)? |unsweetened |natural |pure )?cocoa powder\b|\bicing sugar\b|\b(?:filo|phyllo|fillo|kataifi) (?:pastry|dough)\b|\bmatzoh? cake meal\b",
  r"\bpanela (?:sugar|block)\b|\bcrema di balsamico\b|\bbalsamic cream\b|\bice[- ]cream (?:maker|machine|cones?|scoop|sticks?)\b",
 ],
 "e": [
  r"(?:" + NOT_E + r")(?: (?!or\b|and\b)[\w/:&'-]+){0,2}? (?:mayonnaise|mayo|eggs?|noodles?|pasta|eggnog|custard|meringues?|cookies?|tortellini|ravioli|gnocchi|sausages?|burgers?)",
  r"\begg[- ]?plants?\b|\bgarden eggs?(?: leaves)?\b|\begg (?:replacers?|substitutes?)\b(?! with lecithin)|\b(?:flax|chia|flaxseed|linseed)(?: ?seed)?[- ]?eggs?\b|\begg[- ]free\b|\beggless\b",
  r"\b(?:chocolate|candy|easter|sugar|marzipan) eggs?\b|\b(?:fish|salmon|trout|lumpfish|cod|herring) eggs\b|\begg fruit\b",
  r"\begg[- ]?(?:sized?|shaped|beaters?|rings?|cups?|cartons?|slicers?|timers?|whisks?|poachers?|cooker|box(?:es)?|coloured|colored)\b|\bsize of (?:an?|a small|a large) (?:\w+(?:'s)? )?eggs?\b|\b(?:cream ?of ?)custard apples?\b",
  r"\bcustard (?:powder|apples?|cups?|dish(?:es)?)\b",
  r"\bicing sugar\b|\bsugar icing\b|\bicing made from\b|\bcoleslaw mix\b|\b(?:filo|phyllo|fillo|kataifi) (?:pastry|dough)\b|\bmatzoh? cake meal\b|\bgoat cheese cakes\b",
  r"\b(?:lasagna|lasagne|spaghetti|macaroni|soba|dry udon|udon|rice(?: stick)?|(?:vermicelli|hokkien-style) rice|glass|cellophane|shirataki|sweet potato(?: starch)?|bean thread|kelp|zucchini) noodles?\b|\bvermicelli\b[^;]*?noodles?|\brice noodles?\b|\(short, fine wheat noodles\)",
  r"\b(?:semi-?sweet|bitter-?sweet)\b[^;]*?\bwafers\b",
 ],
 "n": [
  r"(?:" + NOT_N + r")(?: (?!or\b|and\b)[\w/:&'-]+){0,2}? (?:butter|spread|granola|muesli|pesto|chocolate|cookies?)",
  r"\bnut ?megs?\b|\bnutmeats? scale\b|\bcoco ?nuts?\b|\bcoco-?nuts?\b|\bdough ?nuts?\b|\bdonuts?\b|\bbutter ?nut(?:s| squash(?:es)?)?\b|\bvanilla[- ]butternut\b",
  r"\bwater ?chest ?nuts?\b|\b(?:tiger|soy|corn|betel|areca|kola|cola|palm|ginger|sweetened) ?nuts?\b(?! butter)|\bginger ?nuts?(?: biscuits?| cookies?)?\b|\bgrape[- ]?nuts?(?: cereal)?\b|\bpalm (?:nut|kernel)s?\b",
  r"\bpine (?:needles?|cones?)\b|\bacorn squash(?:es)?\b|\bchestnut mushrooms?\b|\bnut(?:ritional)? yeast\b|\bnut (?:milk )?(?:bag|cracker|grinder|mill)\b",
  r"\bhickory(?:[- ](?:smoked?|wood|chips?|flavou?red|smoked barbecue|smoked bbq))\b|\b(?:pecan|almond|walnut|hickory|chestnut) (?:wood|chips for smoking|smoke)\b",
  r"\b(?:the )?size of (?:an?|a small|a large|small|large)? ?(?:walnut|hazelnut|almond|peanut|chestnut|nut|pistachio|pecan|macadamia)s?\b|\b(?:walnut|hazelnut|almond|peanut|chestnut|nut)s?[- ](?:sized?|shaped|brown|like)\b|\bnutty\b",
  r"\bacorn(?=[^;]*squash)|\balmond(?= or \w+ flavou?rs?\b)",
 ],
}

# Products whose name holds a "contains" word but whose content is open: they count as "may".
OPEN = {
 "g": [r"(?:japanese )?rice crackers?|(?:seed|flax|corn|nut|almond) crackers?|corn ?breads?|corn muffins?|corn ?dogs?|buckwheat noodles|gluten-free \w+(?= or)|pastry cream(?: mix)?|cr[eè]me p[aâ]tissi[eè]re|pain au chocolat"],
 "d": [r"butter crackers?|cream crackers?|butterscotch (?:chips|morsels|candies|candy)|fudge (?:filling|sauce)|vegetable ghee|butter[- ]flavou?r(?:ed|ing)?(?: \w+)?|non[- ]?dairy (?:whipped )?(?:toppings?|creamer)|vegetable mill?k"],
 "e": [r"egg[- ]roll wrappers?"],
 "n": [r"peanut[- ]flavou?red \w+"],
}
# --------------------------------------------------------------------------------------- it is in there / it may be in there
BREADS = r"bread|breads|flatbreads?|crispbreads?|gingerbreads?|shortbreads?|breadsticks?|breadcrumbs?|bread-?crumbs?|baguettes?|ciabattas?|focaccia|brioches?|challah|naans?|pit(?:t)?as?|pita bread|roti|rotis|chapatt?is?|parathas?|puris?|poori|lavash|bagels?|croissants?|crumpets?|croutons?|cro[uû]tons?|panko|pumpernickel|schwarzbrot|graubrot|tramezzini|aish|eish|baladi bread|injera and wheat|matzos?|matzahs?|matzoh?|zwieback|melba|rusks?|pretzels?|sourdough|stuffing mix|ladi-pav|pav|pa de pag[eè]s|yufka|barbari|sangak|bolillos?|telera|english muffins?|flammkuchen|semmelbr[oö]sel|semmeln?"
PASTAS = r"pastas?|bow-?tie noodles?|shanghai noodles?|pastina|spaghettini|spaghetti|macaroni|macaroon-?i|penne|linguine|linguini|fettuccini|fettuccine|fettucine|lasagna|lasagne|lasagnas|rigatoni|ziti|farfalle|fusilli|rotini|rotelle|bucatini|cannelloni|manicotti|casarecce|mostaccioli|orecchiette|orzo|ditalini|acini di pepe|conchiglie|cavatelli|cavatappi|tagliatelle|tagliolini|pappardelle|paccheri|vermicelli pasta|capellini|gemelli|campanelle|fregola|ravioli|raviolis|tortellini|tortelloni|agnolotti|cappelletti|gnocchi|schupfnudeln|sp[aä]tzle|spaetzle|knoephla|kn[oö]pfle|maultaschen|mant[ıi]|manti|fideua|fideos?|reshteh|trahana|tarhana|egg noodles?|udon|ramen|yakisoba|lo mein|chow mein|mie|mi goreng noodles?|wheat noodles?|chinese noodles?|instant noodles?|ribbon noodles?|soup noodles?|lasagn[ae] sheets?|sevaiiya|shaereya|she'?reya"
GRAINS = r"wheat|whole[- ]?wheat|gluten|seitan|semolina|semovita|farina|durum|spelt|farro|emmer|einkorn|kamut|triticale|gr[uü]nkern\w*|freekeh|frik|freek|bulgh?[ua]r|burghul|couscous|cous cous|barley|rye|graham|atta|maida|mida|suji|sooji|rava|rawa|flour|flours|farine|harina de trigo|wondra|mehl|semolino|kishk|kibbeh|kibbe|kibbutz bread"
PASTRY = r"pastry|pastries|puff pastry|shortcrust|short crust|phyllo|filo|fillo|kataifi|kadaifi|kadayif|kunafa|konafa|knafeh|strudel dough|strudel|vol-au-vents?|pie (?:crusts?|shells?|dough|cases?)|tart (?:shells?|crusts?|cases?|dough)|crumb crusts?|(?:cracker|cookie) crusts?|crust dough|pizza (?:dough|bases?|crusts?|shells?)|biscuit dough|crescent (?:rolls?|dough)|croissant(?: roll)? dough|cinnamon rolls?|egg rolls?|won ?ton(?:s| wrappers?| skins?| noodles?| sheets?)?|(?:dumpling|gyoza|pot ?sticker|egg roll|samosa) (?:wrappers?|skins?|sheets?)|dumplings?|gyoza|samosas?|samboosak|empanada (?:discs?|wrappers?|dough)|flour (?:burrito skins?|tortillas?)|wheat tortillas?|burrito skins?"
CAKES = r"cakes?|cupcakes?|cookies?|biscuits?|digestives?|wafers?|oblaten|backoblaten|ladyfingers?|lady fingers?|sponge fingers?|savoiardi|gingersnaps?|ginger snaps?|gingernuts?|gingernut|oreos?|speculaas|speculoos|graham crackers?|(?:soda|saltine|ritz|cream|butter|oyster|water|raw|wheat|sesame) crackers?|crackers?|saltines?|brownies?|cake mix(?:es)?|brownie mix|pancake mix|baking mix|biscuit mix|bisquick|bread mix|muffins?|muffin mix|pancakes?|cr[eê]pes?|waffles?|doughnuts?|donuts?|yorkshire puddings?|christmas pudding|swiss rolls?|cream puffs?|[eé]clairs?|panettone|stollen|scones?|bitterkoekjes|cantuccini|biscotti|cannoli shells?|cannoli|bulla|hot cross buns?|goat cheese cakes(?=x)"
BUNS = r"buns?|(?:bread|dinner|kaiser|hard|hoagie|sub|crusty|soft|hamburger|sandwich|hot ?dog|crescent|stale|day-old|burger|milk|portuguese|onion|white|french|ciabatta|baguette|whole-grain|wholegrain|wholemeal|yeast|parker house|hawaiian|vienna|party) rolls?|hoagies?|sandwich(?:es)?(?= bread| rolls?| loaf)|loaf of bread|(?:french|italian|crusty|round|white|unsliced|cuban) loaf|loaves?|round loaf|toasts?|toasted bread|sandwich thins"
BEERS = r"beers?|ale|ales|stouts?|lagers?|guinness|budweiser|ipa|pilsner|porter beer|altbier|braunbier|schwarzbier|weissbier|barley wine|malt|malted|malts|malt extract|marmite|vegemite|ovaltine|ovomaltine|milo|horlicks"
SOYS = r"soy sauces?|soya sauces?|shoyu|teriyaki|kecap manis|ketjap|hoisin|char[- ]siu sauce|ponzu|tonkatsu sauce|doubanjiang|doenjang and wheat|maggi (?:liquid )?seasoning|maggi sauce|liquid maggi|liquid seasoning|seasoning sauce"

YES = {
 "g": [BREADS, PASTAS, GRAINS, PASTRY, CAKES, BUNS, BEERS, SOYS,
       r"roux|beurre mani[eé]|b[eé]chamels?|white sauce mix|espagnole(?: sauce)?|sauce espagnole|brown gravy mix|cream of (?:chicken|mushroom|celery|onion) soup|condensed cream|cream of wheat|tempura(?: batter| flour| mix)?|fish batter|breaded|fish (?:fingers|sticks)|flour dumplings?|wheat ?chex|cheerios|golden grahams|grape[- ]?nuts?|bran flakes|weetabix|shredded wheat|wheat (?:germ|bran|berries|starch|flakes|cereal)|kit ?kat|twix|big mac sauce(?=x)|cookie dough|graham cracker"],
 "d": [r"milks?|millk|buttermilk|buttermilk powder|milk ?(?:fat|solids)|butter|butters|buttered|buttercream|butterfat|creams?|cr[eèéê]me|crema|cheeses?|cheesy|cheeselets|cheesecakes?|yogh?urts?|yoghourt|joghurt|ghee|samna|samneh|smen|ashta|qishta|kishta|hard sauce|clarified butter|beurre|whey|curds?|casein|caseinate|lactose|dairy|half[- ]and[- ]half|half ?& ?half|ice[- ]?creams?|gelato|cr[eè]me fra[iî]che|fra[iî]che|dulce de leche|leche|cajeta|condensada|kefir|labneh|labnah|lebne|labaneh|laban|ayran|skyr|quark|sahnequark|topfen|fromage(?: frais| blanc)?|schichtk[aä]se|sahnejoghurt|sahne|schmand|smetana|kaymak|kajmak|clotted|dahi|raita|lassi|paneer|chenna|khoa|khoya|khova|mawa|malai|rabri|shrikhand|niter kibbeh|nit'?e?r (?:kibbeh|kibe|qibe)|ayib|tzatziki|tatziki|qimiq|cremefine|kaffeesahne",
       r"cheddar|mozzarella|mozarella|bocconcini|burrata|parmesan|parmigiano|parmiggiano|parmeggiano|reggiano|grana(?: padano)?|padano|pecorino|romano|ricotta|mascarpone|feta|halloumi|haloumi|akkawi|ackawi|nabulsi|domiati|roumy|areesh|karish|kashkaval|kashk|kasseri|kefalotyri|graviera|mizithra|gruy[eèê]re|emmental|emmentaler|emmenthaler|emmenthal|comt[eé]|bergk[aä]se|bergbaron|allg[aä]u(?:er)?|appenzeller|raclette|reblochon|fontina|taleggio|provolone|asiago|gorgonzola|roquefort|stilton|blue cheese|brie|camemberts?|boursin|neufch[aâ]tel|philadelphia|chavroux|picandou|crottin|ch[eè]vre|bryndza|gouda|edam|leerdammer|jarlsberg|havarti|munster|muenster|colby|monterr?ey(?: jack)?|pepper ?jack|jack cheese|colby jack|manchego|cotija|queso|queijo|oaxaca|velveeta|american cheese|swiss|sbrinz|gr[aä]dost|v[aä]sterbottensost|nagelkaas|romadur|limburger|tilsiter|tilsit|wensleydale|double gloucester|red leicester|cream cheese",
       r"b[eé]chamels?|alfredo|hollandaise|b[eé]arnaise|ranch(?: dressing| seasoning| mix)?|caesar dressing|cr[eè]me p[aâ]tissi[eè]re|pastry cream|pastry cream mix|custards?|vanilla sauce|lemon curd|irish cream|baileys|eggnog|cream liqueur|beurre mani[eé]|white chocolate|milk chocolate|white chips|fudge|fudge topping|toffees?|butterscotch sauce|shortbreads?|butter cookies|cheese(?:- and garlic-flavored)? croutons|mars bar|milky way|dove(?= milk)|dairy milk|cream of (?:chicken|mushroom|celery|onion|broccoli) soup|condensed cream|malted milk|milk powder|buttermilk (?:pancake|baking) mix|pesto|brioches?|sherbets?|au gratin|cheesecake|croissants?|leche flan|yorkshire puddings?|horlicks|caramel(?= sauce| ice cream topping)"],
 "e": [r"eggs?|egg[- ]?(?:whites?|yolks?|wash|noodles?|products?|biscuits)|yolks?|eggnog|egg nog|eierlik[oö]r|advocaat|egg liqueur|eierpl[aä]tzchen|albumen|mayonnaise|mayo|kewpie|a[iï]oli|meringues?|meringue powder|marshmallow (?:cr[eè]me?|cream|fluff|spread)|hollandaise|b[eé]arnaise|r[eé]moulade|tartare? sauce|sauce tartare|thousand island(?: dressing)?|salad cream|custards?|cr[eè]me p[aâ]tissi[eè]re|cr[eè]me anglaise|zabaglione|sabayon|lemon curd|curd(?= or melted chocolate)|omelettes?|omelets?|frittatas?|quiches?|leche flan|flan(?= cubes)|french toast|brioches?|challah|panettone|ladyfingers?|lady fingers?|sponge fingers?|savoiardi|sponge cakes?|swiss rolls?|angel food cake|pound cake|cr[eê]pes?|waffles?|yorkshire puddings?|sp[aä]tzle|spaetzle|mie \(asian egg\)|amaretti|macarons?|nougatine(?=x)|torrone|royal icing|egg rolls?|coconut macaroons?|macaroons?|christmas pudding"],
 "n": [r"nuts?|nutmeats?|almonds?|marzipan|rohmarzipan|frangipane|walnuts?|hazelnuts?|hazlenuts?|filberts?|pecans?|cashews?|pistachios?|pistachio|macadamias?|macadamia|brazil nuts?|pine ?nuts?|pine kernels?|pignolis?|pinoli|pinenuts?|chestnuts?|hickory nuts?|candle ?nuts?|kemiri|ki?miri|kukui|acorns?|peanuts?|groundnuts?|ground nuts?|monkey nuts?|goobers?|satay|gado[- ]gado|nutella|gianduja|giotto|pralines?|nougats?|nougatine|torrone|turr[oó]n|baklava|dukkah|duqqa|amaretti|macarons?|bitterkoekjes|cantuccini|frangelico|orgeat|chocolate[- ]hazelnut|trail mix|mixed nuts|kernel paste|pesto|badam|kaju|nocciola|noisettes?"],
}
MAY = {
 "g": [r"oats?|oatmeal|oat (?:bran|flour|flakes)|porridge|granola|muesli|bran|cereals?|corn ?flakes|rice krispies|krispies|puffed rice cereal|chex|nestum|crackers|tortillas?|tortilla chips|taco shells?|nachos|arepas?|injera|corn ?breads?|noodles?|soba|vermicelli|(?:spring roll|lumpia|rice) (?:wrappers?|pastry|skins?)|lumpia|wrappers?|spring rolls?|wraps|dough|doughs|batter|crusts?|rolls|sandwich(?:es)?|crumbs|stuffing|pie|pies|tarts?|pudding mix",
       r"stock cubes?|(?:broth|stock) from (?:a )?cubes?|chicken powder|(?:rice )?pilaf mix|rice mix|liver (?:spread|sauce|sausage|p[aâ]t[eé])|p[aâ]t[eé]|broth cubes?|soup cubes?|seasoning cubes?|bouillon|boullion|bouillons?|(?:soup|gravy|stock|broth) (?:powder|granules|mix|base|cubes?|seasoning)|maggi|knorr|gravy|gravies|vegetable soup mix|onion soup mix|soup mix|(?:canned |condensed |french )?(?:onion|tomato|cheddar cheese|cheese|chicken) soup|clear soup|worcestershire(?: sauce)?|steak sauce|hp sauce|brown sauce|oyster sauce|oyster-flavou?red sauce|(?:barbe[cq]ue|bbq)(?: sauce)?|barbeque|enchilada sauce|plum sauce|duck sauce|black bean (?:sauce|and garlic sauce|paste)|chill?i bean (?:paste|sauce)|bean sauce|gochujang|miso|tamari|liquid aminos|yaki ?soba sauce|curry (?:paste|roux|sauce|cubes?|blocks?)|(?:thai|massaman|panang|tikka|madras|tandoori|korma|vindaloo|balti|red|green|yellow) (?:curry )?paste|curry ketchup|shaoxing(?: wine)?|sauce thickener|gravy thickener|saucenbinder|thickener",
       r"sausages?|sausage ?meat|\w*wurst|\w*w[uü]rstchen|bratwurst\w*|hot ?dogs?|frankfurters?|wieners?|chorizos?|chouri[cç]o|linguica|andouille|kielbasa|kabanos|salami|salamis|pepperoni|longganisa|sucuk|mettenden|black pudding|blood pudding|morcilla|haggis|leberk[aä]se|bologna|meat ?balls?|meatloaf|falafels?|falafel mix|veggie (?:burgers?|sausages?|mince)|vegetarian (?:sausages?|burgers?|.?chicken.?)|vegan (?:sausages?|burgers?|bread|chicken|mince)|(?:imitation|mock) (?:crab|crab ?meat|duck|chicken|bacon bits)|surimi|crab ?sticks?|fish ?cakes?|fish ?balls?|fish meatballs|bacos?|hash browns(?=x)|schnitzels?|cordon bleu|nuggets?",
       r"asafo?etida|hing|heengh|perungayum|(?:taco|fajita|chicken|gyros?|all-purpose|liquid|ranch|meat|fish|grill|steak|adobo|mexican) (?:seasoning|mix|spice mix)(?: packet| mix)?|(?:barbecue|bbq|chop|rib|steak|spice|firecracker) rub|salsa lizano|seasoning packets?|seasoning mix|candy bars?|candies|candy|chocolate[- ]coated \w+|m&ms?|kerupuk|krupuk|(?:prawn|shrimp|rice) (?:crackers?|chips)|popcorn(?=x)|salad dressing|(?:italian|ranch|caesar|blue cheese|honey[- ]?mustard|honey dijon) (?:salad )?dressing|dressing|cr[eè]me br[uû]l[eé]e mix|marshmallow treats?|ice[- ]cream cones?|croquettes?|quorn\w*|instant mashed potato(?:es)?(?: flakes)?(?=x)|gr[uü]tze(?: powder)?|toppings|pierogi|pasties|quiches?|frangipane|trifle|grains? of choice|mixed grains?|other grain|multigrain|brewer'?s yeast|filling mix|chicken fried"],
 "d": [r"chocolates?|chocolate chips|couverture|cocoa candy|hot chocolate(?: powder| mix)?|(?:cocoa|chocolate)(?:[- ]flavored)? (?:drink|dessert|shake|syrup|sauce|glaze|spread|powder)(?: mix| sauce)?|drinking chocolate|ganache|kisses|candy bars?|candies|candy|m&ms?|nutella|gianduja|nougats?|nougatine|pralines?|giotto|caramels?|butterscotch(?: chips| morsels| candies)?|toffee|brittle|nut cream|chocolate[- ]hazelnut|frosting|icing(?= mix)|margarine|shortening or butter|vegetable spread|baking spread|spread(?= for)|solid fat|whipped topping|cool whip|dream whip|creamer|vegetable ghee|vanaspati|dalda|puff pastry|(?:pie|pastry|tart|crumb|cracker|cookie) (?:crusts?|shells?|cases?|dough)|pastry|shortcrust|phyllo(?=x)|crescent (?:rolls?|dough)|biscuit dough|refrigerated biscuits|cinnamon rolls?|cakes?|cake mix(?:es)?|brownie mix|brownies?|pancake mix|baking mix|biscuit mix|bisquick|muffins?|pancakes?|cr[eê]pes?|waffles?|pudding mix|instant pudding|puddings?|cookies?|biscuits?|digestives?|wafers?|wafer balls|ladyfingers?|lady fingers?|graham crackers?|gingersnaps?|ginger snaps?|gingernuts?|speculaas|speculoos|oreos?|amaretti|cantuccini|crackers?(?= crumbs| crust)|(?:ritz|cream|butter) crackers?|naans?|(?:hamburger|burger|hot ?dog|potato|toasted|hot cross) buns?|buns?|dinner rolls|crescent rolls|milk bread|garlic bread|bread mix|corn ?breads?|(?:italian(?:[- ]style)?|seasoned|italian seasoned) (?:dry )?bread ?crumbs|stuffing|garlic-flavored croutons|croutons|ravioli|tortellini|agnolotti|cappelletti|gnocchi|gyoza(?=x)|pierogi|maultaschen|mant[ıi]|knoephla",
       r"gravy|gravies|gravy (?:mix|granules|powder|base)|(?:cheddar|cheese|onion|vegetable|tomato|mushroom|bean|clear|chicken) soup(?: mix| powder| base)|soup mix|(?:french|canned|condensed) (?:\w+ ){0,3}soup|clear soup|stock cubes?|(?:broth|stock) from (?:a )?cubes?|broth cubes?|soup cubes?|seasoning(?:/stock)? cubes?|bouillon|boullion|bouillons|(?:stock|broth) (?:powder|granules|base|seasoning)|chicken powder|maggi|knorr|instant (?:ramen|noodles)|buffalo sauce|(?:pasta|spaghetti) sauce|roux|velout[eé]|espagnole|pain au chocolat|^(?:frying )?fat(?=,|$| for frying)|italian (?:salad )?dressing|creamy (?:soup|dressing|sauce)|blue cheese dressing|(?:italian|honey[- ]?mustard|honey dijon) (?:salad )?dressing(?=x)|salad dressing|coleslaw dressing|curry sauce|(?:tikka|korma) (?:masala )?(?:paste|sauce)|mashed potato(?:es)?(?= flakes| mix)|instant mash(?:ed)?|potato mash|sausages?|sausage ?meat|\w*wurst|\w*w[uü]rstchen|bratwurst\w*|hot ?dogs?|frankfurters?|wieners?|bologna|black pudding|meat ?balls?|haggis|quorn\w*|veggie (?:burgers?|sausages?|butter)|cream substitute|granola|muesli|cereals?(?= bar)|granola bars?|milo|ovaltine|ovomaltine|protein powder|toppings|(?:ranch|taco) (?:seasoning|mix)(?=x)|breaded|fish batter|schnitzels?|nuggets?|croquettes?|christmas pudding|trifle|chocolate[- ]coated \w+|schokok[uü]sse|falafel mix(?=x)|kunafa(?=x)|cannoli|empanadas?|samosas?(?=x)|quiches?|pasties|pie|pies|toast(?=x)|fat \(e\.g|yufka(?=x)|sugar cookie dough|cookie dough|pizza(?=x)"],
 "e": [r"quorn\w*|won ?ton(?:s| noodles?| wrappers?| skins?| sheets?)?|(?:dumpling|gyoza|pot ?sticker|egg roll|samosa(?=x)) (?:wrappers?|skins?|sheets?)|gyoza|dumplings?|chinese noodles?|instant noodles?(?=x)|chow mein noodles?|chow mein|lo mein(?: noodles?)?|ramen(?: noodles?)?|shanghai noodles?|yakisoba noodles?|ribbon noodles?|soup noodles?|noodles?|fresh (?:pasta|fettuccine|tagliatelle|lasagn[ae]|linguine)|tagliatelle|pappardelle|fettuccine|fettuccini|ravioli|raviolis|tortellini|tortelloni|agnolotti|cappelletti|gnocchi|schupfnudeln|knoephla|maultaschen|mant[ıi]|pierogi",
       r"cakes?|cake mix(?:es)?|brownie mix|brownies?|pancake mix|baking mix|biscuit mix|bisquick|muffins?|pancakes?|pudding mix|instant pudding|cookies?|biscuits?|wafers?|oreos?|gingersnaps?|ginger snaps?|gingernuts?|gingerbread|speculaas|speculoos|digestives?|bitterkoekjes|cantuccini|macaroon|cannoli(?: shells?)?|doughnuts?|donuts?|puff pastry|(?:pie|pastry|tart|crumb|cookie) (?:crusts?|shells?|cases?|dough)|pie (?:crusts?|shells?|dough)|pastry|shortcrust|crescent (?:rolls?|dough)|biscuit dough|refrigerated biscuits|cinnamon rolls?|cookie dough|egg substitutes?|(?:hamburger|burger|hot ?dog|potato|toasted|hot cross) buns?|buns?|croissants?|corn ?breads?|bread mix|french toast|marzipan|marzipan paste|nougats?|nougat|schokok[uü]sse|chocolate-coated marshmallow treats|icing|royal icing|frosting|buttercream|ice[- ]?creams?|gelato|ranch(?: dressing| seasoning)?|caesar dressing|creamy dressing|blue cheese dressing|coleslaw|coleslaw dressing|salad dressing|honey[- ]?mustard(?: salad)? dressing|honey dijon salad dressing|surimi|(?:imitation|mock) (?:crab|crab ?meat)|crab ?sticks?|fish ?cakes?|fish ?balls?|fish meatballs|meat ?balls?|meatloaf|breaded|schnitzels?|nuggets?|croquettes?|fish batter|tempura(?: batter| mix)?|veggie (?:burgers?|sausages?|mince)|vegetarian (?:sausages?|burgers?|.?chicken.?)|sherbets?|trifle|christmas pudding|quiches?|pasties|pie|pies|empanadas?|toppings|stuffing(?: mix)?|malted chocolate mix|ovaltine|ovomaltine|nut cream|pastry cream mix|mashed potato mix(?=x)"],
 "n": [r"granola|muesli|granola bars?|cereal bars?|chocolate spread|dark spread|candy bars?|candies|candy|m&ms?|curry (?:paste|sauce)|(?:massaman|panang|penang|madras|tandoori|korma|tikka(?: masala)?) (?:curry )?paste|curry pastes?|amaretto|almond liqueur|nut cream|brittle|assorted chocolates?|medium-sized chocolates|chocolate bar|mole(?: paste| sauce)|biscotti|christmas pudding|fruit ?cakes?|toppings|chinese sesame sauce(?=x)|vegetable cream(?=x)|chocolate drag[eé]es|drag[eé]es|energy balls?|trifle(?=x)|rocky road|torte|turkish delight|lokum|halva|halwa|dessert (?:sauce|toppings?)|mixed kernels|panettone|stollen|fruit and nut|apricot kernels|noyaux?"],
}

# ------------------------------------------------------------------------------------------------ the steps
# Before the steps are read: tools, comparisons and verbs that use a food word but put nothing in the dish.
COMPARE = r"\b(?:resembl\w+|similar to|consistency (?:of|similar to)|texture (?:of|similar to)|looks? like|looking like|thickness of|smaller than|larger than|bigger than|size of|(?:as )?(?:big|large|small|thick|thin) as|shape of|colou?r of|treatment of|when cooking|like(?= (?:an?|the)\b)|like(?= [\w-]+ing\b))(?: (?!and\b|then\b|or\b)[\w'-]+){1,4}|\b[\w-]+[- ]like\b|\b[\w-]+[- ]colou?red\b"
STEP_NOT = {
 "g": r"(?:form(?:s|ing)?|into|to|until|becomes?|fine|coarse) (?:[\w-]+,? ){0,3}?(?:bread ?)?crumbs|(?:bread ?)?crumb(?:s|ly)?[- ](?:consistency|texture|stage|mixture)|\bmake crumbs\b|\b\w+ (?:dough )?consistency\b|\bnut ?crackers?\b|\bsandwich bags?\b|\btortilla (?:mix|mixture)\b|\btortilla espa[nñ]ola\b",
 "d": r"\bcream(?:ing|ed)?(?=,? (?:the|together|until|well|with an?|sugar|in|your|margarine|butter|shortening|both|softened|up|by|first|room|lard|1|2|one|half|½|¼|¾|and sugar|or beat)\b)(?! and)|\bto (?:cream|butter)(?= )|(?:thick(?:ness)?|consistency|texture|colou?r|into|to|form(?:s)?|until|becomes?|smooth|thin|light)(?: (?:as|like|of|a|an|the|nice|thick|thin|heavy|double|single|smooth|soft|light|fluffy|pourable|whipped|whole|homogeneous|pale|fine|white|uniform|clotted|sour))* (?:creams?|yogh?urt|milk|buttermilk|custard)(?! (?:cheese|and|or|mixture to|into))\b|\bcream(?:s|ed)? (?:well|it)\b|\bmilk[- ]?white\b",
 "e": r"(?:thick|smooth|becomes?|into)(?: (?:a|an|the|thick|smooth|light))* custard\b|\bice[- ]?cream (?:maker|machine|canister|scoop)\b",
 "n": r"\bnut[- ]brown\b",
}
# "serve with X", "spread over a cake", "to fill pierogi": X is eaten with the dish but is not on a line. "over the cake" is the dish itself.
def SIDE(words):
    x = r"(?:(?!(?:the|this|your|each|these|those|its|shaping|forming|form|make|making|removing|before|of)\b)[\w'-]+ ){0,4}?(?:" + alt(words) + r")(?! (?:sheets?|pans?|trays?|scoops?|dish(?:es)?|plates?|cutters?|tins?|racks?|batter|dough))"
    return (r"(?:serv(?:e|ed|es|ing)|great|good|goes|go|enjoy|eat(?:en)?|spread|dip|dipping|spoon|pour|drizzled?|accompany|accompanied|surrounded|ladle|tossed|sides?)\b[^.;]*?(?:\b(?:with|on|onto|over|inside|alongside|atop|by|ideally|and|or|plus)|,) "
            + x + r"|(?:fill|soak|frost|ice|top|decorate|glaze) (?:an? )?(?:(?!(?:the|this|your|each|these|those|its|of)\b)\w+ )?(?:" + alt(words) + r")(?! (?:sheets?|pans?|trays?|scoops?|dish(?:es)?|plates?|cutters?|tins?|racks?|batter|dough))(?=[ ,.;)]|$)")
BAKED = r"cakes?|cupcakes?|brownies?|cookies?|biscuits?|pancakes?|waffles?|cr[eê]pes?|muffins?|scones?|croissants?|pies?|tarts?|pierogi|quiches?|christmas pudding|dumplings"
STEP_YES = {
 "g": [r"flour|floured|flours|flatbreads?|sourdough bread|wheat|maida|atta|rava|sooji|suji|semolina|couscous|bulgur|barley|rye|seitan|bread|breads|breaded|baguettes?|ciabatta|focaccia|brioche|naans?|pitas?|pita bread|chapatt?is?|rotis?|parathas?|bread ?crumbs?|panko|croutons?|crackers?|saltines?|matzoh?|pumpernickel|toast(?= points| triangles| slices)|sandwich bread|burger buns?|hamburger buns?|buns|pretzels?|beer|ale|lager|stout|malt|soy sauce|soya sauce|shoyu|hoisin|teriyaki|kecap manis|filo|phyllo|puff pastry|shortcrust|pie crusts?|pie shells?|egg noodles?|udon|ramen|roux|b[eé]chamel|ladyfingers?|gnocchi",
       PASTAS],
 "d": [r"milk|butter|buttered|buttering|buttercream|buttermilk|cream|cr[eè]me fra[iî]che|creme fraiche|cheeses?|yogh?urts?|ghee|half[- ]and[- ]half|ice[- ]?cream|whey|paneer|cheddar|mozzarella|parmesan|pecorino|romano|ricotta|mascarpone|feta|halloumi|gruy[eè]re|emmental|provolone|gouda|b[eé]chamel|labneh|quark|sour cream|dulce de leche|brie|gorgonzola|roquefort|stilton|manchego|cotija|queso fresco|tzatziki|raita|hollandaise|alfredo|white chocolate|milk chocolate"],
 "e": [r"eggs?|egg[- ]?(?:whites?|yolks?|wash)|yolks?|mayonnaise|mayo|a[iï]oli|meringues?|omelettes?|omelets?|egg noodles?|hollandaise|ladyfingers?"],
 "n": [r"nuts?|almonds?|walnuts?|hazelnuts?|pecans?|cashews?|cashewnuts?|pistachios?|macadamias?|pine ?nuts?|chestnuts?|candlenuts?|peanuts?|groundnuts?|marzipan|satay|nutella|pralines?|frangipane"],
}
STEP_MAY = {
 "g": [r"pizza (?:dough|bases?|crusts?|recipe)|oats?|oatmeal|granola|noodles?|vermicelli|tortillas?|tortilla chips|taco shells?|pastry|oreos?|(?:oreo|crushed|crumbled) (?:cookies|biscuits|crackers)|rusks?|stock cubes?|seasoning cubes?|maggi|knorr|bouillon|worcestershire|oyster sauce|(?:barbe[cq]ue|bbq) sauce|(?:the|italian|smoked|pork|beef|chicken|sliced|cooked) sausages?(?! mix| meat| shape)|chorizo|(?:on|with|buttered|over|of) toast|spring rolls?|sandwiches|cornbread|asafoetida|miso|injera|cereal|gravy (?:granules|powder|mix)|seasoning packets?|flavou?r(?:ing)? packets?|broth powder|stock powder|quorn|challah|brown sauce|baking mix|(?:whisk|add|stir in|mix|can of|canned|condensed) tomato soup|crescent (?:rolls?|dough)", SIDE(BAKED + r"|falafel|salami|stuffing|gravy|sausages|fish ?cakes|blue cheese dressing|honey mustard dressing|salad dressing|schnitzels?|meat ?balls|(?:crusty|dinner|hard|soft|fresh|warm|buttered) rolls")],
 "d": [r"milk|smetana|crema|kaymak|labaneh|laban|burrata|skyr|b[eé]arnaise|broth powder|stock powder|seasoning packets?|croutons|brioche|croissants?|garlic bread|fudge|toffee|baking mix|(?:whisk|add|stir in|mix|can of|canned|condensed) tomato soup|crescent (?:rolls?|dough)|(?:halve|toast(?:ed)?|hamburger|burger|hot ?dog|split) buns?|quorn|custard|curds|chocolate|margarine|whipped topping|caramel sauce|puff pastry|(?:the|italian|smoked|pork|beef|chicken|sliced|cooked) sausages?(?! mix| meat| shape)|naans?|stock cubes?|seasoning cubes?|maggi|knorr|bouillon", SIDE(BAKED + r"|mashed potato(?:es)?|potato mash|creamed \w+|coleslaw|mince pies|gravy|sausages|schnitzels?|pesto|caramel|ranch")],
 "e": [r"custard|challah|brioche|quorn|(?:cook|add|boil|drain|with|the) noodles?|tortellini|ravioli|marzipan|puff pastry|natef|b[eé]arnaise|ribbon noodles|tagliatelle|fettuccine|pappardelle|spaetzle|sp[aä]tzle|(?:blue cheese|ranch|caesar|honey mustard|salad) dressing|coleslaw|croissants?|(?:halve|toast(?:ed)?|hamburger|burger|hot ?dog|split) buns?|macaroons?|baking mix|crescent (?:rolls?|dough)", SIDE(BAKED + r"|(?:vanilla )?ice[- ]cream|noodles|potato salad|russian salad|schnitzels?|meat ?balls|mince pies|buns")],
 "n": [r"granola|amaretto|chocolate spread|pesto|baklava|nougat|dukkah|duqqa|amaretti", SIDE(r"christmas pudding|mince pies|fruit ?cakes?|biscotti|mole")],
}
# "no flour", "without butter": says it is not there
NEGATED = re.compile(r"\b(?:no|not|without|omit(?:ting)?|never|don'?t (?:use|add)|do not (?:use|add)|instead of|skip(?: the)?|leave out(?: the)?|rather than|free of|unlike)(?: (?:any|the|using|adding|added|with|a|an|more|extra))? (?=[a-z])")
# a sentence that offers something to eat beside the dish, or a choice: the thing may not be in it
SERVE = re.compile(r"\b(?:serv(?:e|ed|es|ing)|accompan\w*|alongside|go(?:es)? (?:well|great|nicely) with|optional(?:ly)?|if (?:desired|you like|you wish|you prefer|using|liked|you want|preferred|necessary|needed)|or|enjoy with|eat(?:en)? with|(?:best|good|great|well|ideal|goes) with|ideal|dip|spread on|top with|as a (?:side|topping)|substitut\w*|you can|could|may|might|such as|e\.g\.?|variation|alternatively|instead)\b")
SENTENCE = re.compile(r"(?<=[.!?;])\s+")
# head words a free product shares with the real one ("rice flour ... add the flour" means the rice flour)
HEADS = {
 "g": ["flour", "baking mix", "noodles", "noodle", "vermicelli", "pasta", "spaghetti", "bread", "breads", "breadcrumbs", "tortillas", "tortilla", "soy sauce", "beer", "oats", "crackers", "cookies", "crust"],
 "d": ["milk", "butter", "cream", "yogurt", "yoghurt", "cheese", "chocolate", "margarine", "buttermilk", "ice cream", "whipped topping", "curd", "curds"],
 "e": ["egg", "eggs", "mayonnaise", "mayo", "noodles", "noodle", "custard"],
 "n": ["nuts", "nut", "chestnuts", "chestnut"],
}
# the dish's own name in its steps ("the bread is done") says nothing new: the title rule below decides
OWN_NAME = {"g": ["bread", "roti", "rotis", "tortilla", "injera", "noodles"], "d": ["custard", "cheese"], "e": ["custard", "noodles"], "n": []}
TITLE_NOT = {
 "g": r"\b(?:flour|wheat|gluten|bread)[- ]?(?:less|free)\b|\bno[- ]flour\b|\bmock\b.*",
 "d": r"\b(?:dairy|milk|butter|cream|cheese)[- ]?(?:less|free)\b|\bvegan\b.*|\bmock\b.*",
 "e": r"\begg[- ]?(?:less|free)\b|\bvegan\b.*|\bmock\b.*",
 "n": r"\bnut[- ]?(?:less|free)\b|\bmock\b.*",
}
TITLE_YES = {
 "g": [r"noodles?|pasta|spaghetti|macaroni|lasagn[ae]|linguine|fettuccine|penne|ravioli|gnocchi|dumplings?|bread|breaded|toast|sandwich(?:es)?|burgers?|pizza|cookies|biscuits|cake|pancakes?|waffles?|couscous|beer|teriyaki|soy|pie|tart|pastry|crackers|bread rolls?|buns?|muffins?|scones?|pretzels?|cr[eê]pes?|quesadillas?|burritos?|tempura|strudel|brownies?|cobbler|crumble|dough"],
 "d": [r"butter|buttered|buttermilk|cheese|cheesy|cheeseburger|cream|milk|yogh?urt|feta|parmesan|mozzarella|ricotta|cheddar|alfredo|quesadillas?|custard|pizza|lasagn[ae]|milkshakes?|au gratin|gratin|cheesecake|paneer|raita|tzatziki|chocolate"],
 "e": [r"eggs?|omelettes?|omelets?|frittata|quiche|meringues?|custard|mayonnaise|aioli|huevos|scrambled|benedict|souffl[eé]s?"],
 "n": [r"nuts?|nutty|almonds?|walnuts?|hazelnuts?|pecans?|cashews?|pistachios?|peanuts?|groundnuts?|chestnuts?|satay|praline|marzipan|pesto|nutella|amaretti"],
}

NEGWORD = "\u0001" + r"[\w-]+(?: or [\w-]+)?"
def negated(t): return re.sub(NEGWORD, " ", NEGATED.sub("\u0001", t))

def rx(parts): return re.compile(W(*parts))
OPEN_RX = {k: rx(v) for k, v in OPEN.items()}
FREE_RX = {k: re.compile("|".join(FREE_ALL + v)) for k, v in FREE.items()}
YES_RX = {k: rx(v) for k, v in YES.items()}; MAY_RX = {k: rx(v) for k, v in MAY.items()}
STEPNOT_RX = {k: re.compile(COMPARE + "|" + v) for k, v in STEP_NOT.items()}
STEPYES_RX = {k: rx(v) for k, v in STEP_YES.items()}; STEPMAY_RX = {k: rx(v) for k, v in STEP_MAY.items()}
TITLENOT_RX = {k: re.compile(v) for k, v in TITLE_NOT.items()}; TITLEYES_RX = {k: rx(v) for k, v in TITLE_YES.items()}

# A note often only says which part of the dish the line belongs to ("Batter: about 7 oz", "for the cake", "white dough").
PARTS = r"(?:dough|batter|crusts?|shortcrust|pastry|cakes?|cupcakes|muffins|pancakes?|cr[eê]pes?|waffles?|dumplings?|sp[aä]tzle|pasta|pasta and \w+|croquettes?|croquette mixture|meatballs?|meatloaf|dressing|frosting|icing|fillings?|toppings?|gravy|glaze|sauce|soup|clusters|porridge|panettone|ciabatta|ham sandwich with fried egg|strudel|cookies?|biscuits?|pie|tart|custard|hollandaise|b[eé]chamel|cream|curds|meringue|pudding|streusel|bread|rolls?|bread roll|base|marinade|salad|buns)"
NOTE_LABEL = re.compile(r"^(?!or |such |like |with |plus |e\.g|see )(?:[\w&'/-]+ ){0,4}" + PARTS + r"(?::|$|(?=, (?:about|probably|unit missing)))")
NOTE_SEG = re.compile(r"(^|, )(?!or |such |like |with |plus |e\.g|see )(?:[\w'-]+ ){0,2}(?:dough|batter|crust|frosting|filling|dressing)(?=,|$)")
NOTE_FOR = re.compile(r"\bfor (?:(?!\bwith\b|\bor\b|\bplus\b|\bif\b)[^,(:])*")
NOTE_THE = re.compile(r"\b(?:the|your|per) (?:[\w-]+ ){0,3}" + PARTS + r"\b")

def note_text(note):
    t = NOTE_LABEL.sub(" ", norm(note)); t = NOTE_SEG.sub(r"\1", t); t = NOTE_FOR.sub(" ", t); return NOTE_THE.sub(" ", t)

def line_text(item, note=""):
    """The item and what its note adds; "not", "without" and their word are taken out."""
    n = note_text(note) if note else ""
    return negated(norm(item) + (", " + n if n.strip() else ""))

def line_state(k, text):
    """0, 1 or 2 for one ingredient line (already normalised)."""
    t = FREE_RX[k].sub(" ", text); o = OPEN_RX[k].sub(" ", t)
    return 2 if YES_RX[k].search(o) else 1 if o != t or MAY_RX[k].search(o) else 0

def heads(k, texts):
    """Head words that a free product on an ingredient line uses."""
    out = set()
    for t in texts:
        for m in FREE_RX[k].finditer(t):
            for h in HEADS[k]:
                if re.search(r"\b" + h + r"\b", m.group(0)): out.add(h)
    return sorted(out, key=lambda h: (-len(h), h))

# a dish that makes its own plant milk ("squeeze out the milk") and one whose "flour" is a meal of another plant
PLANT_MILK = re.compile(r"\b(?:coconuts?|almonds?|peanuts?|groundnuts?|tiger ?nuts?|soy ?beans?|oats|cashews?|sesame seeds)\b")
PLANT_FLOUR = re.compile(r"\b(?:masarepa|masa(?: harina)?|corn ?meal|polenta|grits|besan|teff|ragi|(?:rice|corn|cassava|yam|millet|maize) (?:powder|meal)|garri|fufu)\b")

def step_heads(k, lines, title):
    hs = heads(k, lines)
    if k == "g" and "flour" not in hs and any(PLANT_FLOUR.search(t) for t in lines): hs = hs + ["flour"]
    return hs + [h for h in OWN_NAME[k] if h not in hs and re.search(r"\b" + h + r"\b", title)]

def step_state(k, steps, hs=(), lines=()):
    best = 0; plant = k == "d" and "milk" not in hs and any(PLANT_MILK.search(t) for t in lines); hx = re.compile(r"\b(?:" + "|".join(hs) + r")\b") if hs else None
    for st in steps:
        t = FREE_RX[k].sub(" ", norm(st)); t = STEPNOT_RX[k].sub(" ", t)
        if hx: t = hx.sub(" ", t)
        for s in SENTENCE.split(t):
            s2 = negated(s)
            if plant: s3 = re.sub(r"\bmilk\b", " ", s2); best = max(best, 1 if s3 != s2 else 0); s2 = s3
            if STEPYES_RX[k].search(s2):
                if not SERVE.search(s2): return 2
                best = 1
            elif STEPMAY_RX[k].search(s2): best = 1
    return best

def states(r):
    """{'g': 0|1|2, 'd':..., 'e':..., 'n':...} for a recipe {n, i:[[q,u,item,note]], st}."""
    lines = [line_text(re.sub(r"^\s*goats\s*$", "goat cheese", i[2], flags=re.I), i[3] or "") for i in r["i"]]      # "goats" alone is a truncated "goats cheese" (import)
    blind = any(unreadable(i[2]) for i in r["i"]) or not lines
    title = norm(r["n"]); out = {}
    for k in KEYS:
        v = max([line_state(k, t) for t in lines] or [0])
        if v < 2: v = max(v, step_state(k, r.get("st") or [], step_heads(k, lines, title), lines))
        if v == 0 and (blind or TITLEYES_RX[k].search(FREE_RX[k].sub(" ", TITLENOT_RX[k].sub(" ", title)))): v = 1
        out[k] = v
    return out

# ---- the compact table: one character per recipe, in id order. 81 combinations fit in one printable character.
CODE0 = 40   # "(" ... "x"; no quote, no backslash problem except one, moved to "~"
def encode(st):
    c = chr(CODE0 + st["g"] * 27 + st["d"] * 9 + st["e"] * 3 + st["n"])
    return "~" if c == "\\" else c
def decode(c):
    v = (ord("\\") if c == "~" else ord(c)) - CODE0
    return {"g": v // 27, "d": v // 9 % 3, "e": v // 3 % 3, "n": v % 3}
