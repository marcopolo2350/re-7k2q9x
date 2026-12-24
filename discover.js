/* v5.24 discovery: subcategories, occasions, thumbnail search results, filters, sorting and "where you left off".
   Loaded after every other app script (before auditnote.js is fine; it only wraps existing functions).
   Everything is computed on the phone from each recipe's own title, ingredients, directions and existing metadata;
   nothing is fetched. A recipe can carry any number of tags. */
"use strict";

/* ============ 1. classification ============ */
const DTAG = {
  /* course */
  desserts: ["course", "Desserts"], breads: ["course", "Breads"], breakfast: ["course", "Breakfast"], soups: ["course", "Soups"],
  stews: ["course", "Stews & curries"], salads: ["course", "Salads"], mains: ["course", "Main dishes"], sides: ["course", "Sides"],
  appetizers: ["course", "Appetizers"], drinks: ["course", "Drinks"], sauces: ["course", "Sauces & dips"], snacks: ["course", "Snacks"],
  /* dessert types */
  cookies: ["type", "Cookies"], cakes: ["type", "Cakes"], cupcakes: ["type", "Cupcakes"], pies: ["type", "Pies & tarts"], brownies: ["type", "Brownies & bars"],
  cheesecakes: ["type", "Cheesecakes"], pastries: ["type", "Pastries"], puddings: ["type", "Puddings & custards"], frozen: ["type", "Ice cream & frozen"],
  nobake: ["type", "No-bake"], candy: ["type", "Candy & confections"], fruitdess: ["type", "Fruit desserts"], tradsweets: ["type", "Traditional sweets"],
  friedsweets: ["type", "Doughnuts & fried sweets"], chocolate: ["type", "Chocolate"],
  /* bread types */
  flatbread: ["type", "Flatbreads"], rolls: ["type", "Rolls & buns"], sourdough: ["type", "Sourdough"], quickbread: ["type", "Quick breads"],
  yeastbread: ["type", "Yeast loaves"], tradbread: ["type", "Traditional breads"],
  /* breakfast types */
  eggs: ["type", "Eggs"], pancakes: ["type", "Pancakes & crepes"], waffles: ["type", "Waffles"], bsand: ["type", "Breakfast sandwiches"],
  oats: ["type", "Oats & porridge"], bpastry: ["type", "Breakfast pastries"], frenchtoast: ["type", "French toast"],
  /* savoury types */
  pasta: ["type", "Pasta & noodles"], rice: ["type", "Rice dishes"], casseroles: ["type", "Casseroles & bakes"], stirfry: ["type", "Stir-fries"],
  sandwiches: ["type", "Sandwiches & wraps"], burgers: ["type", "Burgers"], tacos: ["type", "Tacos & burritos"], skewers: ["type", "Kebabs & skewers"],
  pizza: ["type", "Pizza"], dumplings: ["type", "Dumplings"], streetfood: ["type", "Street food"], curries: ["type", "Curries"], chili: ["type", "Chili"],
  /* method */
  grilled: ["method", "Grilled"], roasted: ["method", "Roasted"], baked: ["method", "Baked"], fried: ["method", "Fried"], airfryer: ["method", "Air fryer"],
  slowcooker: ["method", "Slow cooker"], pressure: ["method", "Pressure cooker"], stirfried: ["method", "Stir-fried"], braised: ["method", "Braised & stewed"],
  steamed: ["method", "Steamed"], smoked: ["method", "Smoked"], nocook: ["method", "No-cook"],
  /* style */
  creamy: ["style", "Creamy"], tomato: ["style", "Tomato-based"], seafood: ["style", "Seafood"], vegetarian: ["style", "Vegetarian"], spicy: ["style", "Spicy"]
};
const OCC = [
  ["christmas", "Christmas"], ["thanksgiving", "Thanksgiving"], ["halloween", "Halloween"], ["easter", "Easter"], ["coptic-christmas", "Coptic Christmas"],
  ["coptic-easter", "Coptic Easter"], ["ramadan", "Ramadan"], ["eid-al-fitr", "Eid al-Fitr"], ["eid-al-adha", "Eid al-Adha"], ["valentines", "Valentine's Day"],
  ["new-years-eve", "New Year's Eve"], ["fourth-of-july", "Fourth of July"], ["mothers-day", "Mother's Day"], ["fathers-day", "Father's Day"],
  ["birthdays", "Birthdays"], ["game-day", "Super Bowl & game day"], ["summer-bbq", "Summer BBQs"], ["family-gatherings", "Family gatherings"],
  ["dinner-parties", "Dinner parties"], ["potlucks", "Potlucks"]];
OCC.forEach(([k, n]) => { DTAG[k] = ["occasion", n]; });
const OCCN = Object.fromEntries(OCC);
/* words a search can use for a tag */
const DSYN = {
  desserts: "dessert desserts sweets sweet treats", cookies: "cookie cookies biscuits", cakes: "cake cakes", cupcakes: "cupcake cupcakes", pies: "pie pies tart tarts",
  brownies: "brownie brownies bars blondies", cheesecakes: "cheesecake cheesecakes", pastries: "pastry pastries", puddings: "pudding puddings custard custards",
  frozen: "ice cream frozen desserts", breads: "bread breads", breakfast: "breakfast brunch", soups: "soup soups", salads: "salad salads", drinks: "drink drinks beverages",
  appetizers: "appetizer appetizers starters", sides: "side sides side dishes", pasta: "pasta noodles", mains: "main dishes mains dinner",
  christmas: "christmas xmas", thanksgiving: "thanksgiving", halloween: "halloween", easter: "easter", "coptic-christmas": "coptic christmas",
  "coptic-easter": "coptic easter sham el nessim", ramadan: "ramadan iftar suhoor", "eid-al-fitr": "eid al fitr eid el fitr eid", "eid-al-adha": "eid al adha eid el adha",
  valentines: "valentine valentines valentine's day", "new-years-eve": "new year's eve new years eve new year", "fourth-of-july": "fourth of july 4th of july july 4th",
  "mothers-day": "mother's day mothers day", "fathers-day": "father's day fathers day", birthdays: "birthday birthdays", "game-day": "super bowl game day",
  "summer-bbq": "bbq barbecue summer bbq cookout", "family-gatherings": "family gathering family gatherings", "dinner-parties": "dinner party dinner parties", potlucks: "potluck potlucks"
};
const X = (re, s) => re.test(s);
const R1 = {
  cookie: /cookie|biscotti|snickerdoodle|shortbread|\bmacarons?\b|madeleine|amaretti|gingersnap|spritz|pizzelle|rugelach|kourabie|polvoron|crinkle|whoopie|alfajor|speculaas|lebkuchen|pfeffern|kipferl|zimtstern|nankhatai|petit ?fours?|betefour|barazek|karabij|kurabiye|melomakarona|stroopwafel|anzac|\bkahk\b|ka'?ak\b|ghorayeba|ghoriba|ghraybeh|ma'?amoul|thumbprint|florentine|tuile|ladyfinger|langue de chat|snowball|biscuits?\b/,
  cake: /cake|torte|gateau|gâteau|sponge|bundt|roulade|basbousa|namoura|harissa|kuchen|babka|financier|lamington|gugelhupf|kugelhopf|panettone|stollen/,
  notcake: /cheesecake|pancake|crab ?cake|fish ?cake|rice ?cake|potato ?cake|hoe ?cake|johnny ?cake|corn ?cake|salmon ?cake|griddle ?cake|oat ?cake|tuna ?cake/,
  pie: /\bpies?\b|\btarts?\b|galette|tartlet|crostata|tatin|frangipane|clafoutis|bakewell/, notpie: /pot pie|shepherd|cottage pie|pork pie|meat pie|chicken pie|fish pie|steak.*pie|pie crust|pizza pie|tamale pie|cheese pie|spinach pie|tourti|onion tart|tomato tart|savou?ry/,
  bar: /brownie|blondie|\bbars?\b|squares?\b|\bslices?\b|krispie|scotcheroo|millionaire|flapjack/,
  pastry: /pastry|pastries|croissant|danish|turnover|cream puff|puffs\b|eclair|éclair|palmier|strudel|cinnamon (roll|bun|swirl)|sticky bun|kouign|choux|profiterole|bear claw|doughnut|donut|churro|beignet|baklava|pain au|morning bun|kolach|sfogliatell|cannoli|feteer|apfeltasche|schnecke/,
  pudding: /pudding|custard|cr[eè]me br[uû]l[eé]e|brulee|\bflan\b|panna cotta|mousse|mahalab|muhallab|roz bel laban|rice pudding|om ali|umm? ali|trifle|tiramisu|posset|zabaglione|syllabub|cr[eè]me caramel|aish el saraya|ashta|layali|sahlab|salep|kheer|pots? de cr[eè]me|blancmange|bavarian|quark/,
  frozen: /ice cream|gelato|sorbet|sherbet|semifreddo|frozen|popsicle|granita|kulfi|ice pops?|parfait|affogato|ice[- ]cream/,
  candy: /candy|candies|fudge|toffee|brittle|caramels|truffles?\b|marshmallow|halva|halawa|halwa|turkish delight|lokum|praline|nougat|bonbon|buckeye|bark\b|lollipop|marzipan|bliss balls|energy balls|peanut butter balls|rum balls|meringue kisses|chocolate[- ]covered/,
  fruitd: /cobbler|\bcrisp\b|crumble|compote|poached (pear|peach|apple|fruit)|baked apples?|fruit salad|eton mess|pavlova|clafoutis|buckle|\bgrunt\b|brown betty|shortcake|fool\b|baked pears?|stewed|grilled (peach|pineapple|fruit)|khoshaf|fruit cocktail/,
  trads: /kona?fa|kunafa|kanafeh|kunafeh|knafeh|qatayef|atayef|basbousa|zalabya|zalabia|luqaimat|loukoumades|balah el sham|meshabek|baklava|halawet|aish el saraya|ashta|layali|sahlab|gulab|jalebi|halwa|halva|kheer|mahalab|muhallab|roz bel laban|om ali|umm? ali|kahk|ka'?ak|ghorayeba|ghoriba|ma'?amoul|harissa|namoura|sobia|feteer|ladoo|laddu|barfi|burfi|maamoul|qurs|kunafa|belila|meghli|moghli|asabe|warbat|katayef|halawa|lokum|turkish delight|baklawa|mutabbaq|kanafa|rice pudding with/,
  fried: /doughnut|donut|churro|beignet|fritter|zalabya|zalabia|loukoumades|funnel cake|sopapilla|balah el sham|luqaimat|meshabek|jalebi|gulab|bomboloni|malasada|krapfen|berliner|oliebol|zeppol|struffoli|chiacchiere|rosette|crullers?|sufganiy|awamat/,
  flat: /flatbread|\bpitas?\b|\bnaan\b|tortillas?\b|lavash|focaccia|\bbaladi\b|\baish\b|chapati|\broti\b|paratha|piadina|bazlama|matnakash|injera|\barepas?\b|pupusa|lepinja|pide\b|manakish|man'?oushe|za'?atar bread|socca|farinata|bannock|puri\b|bhatura|kulcha|\bfeteer\b|\bfatir\b|shamsi|lahmacun|flammkuchen|frybread|fry bread/,
  rolls: /\brolls?\b|\bbuns?\b|brioche|bagels?|kaiser|pretzels?|br[oö]tchen|semmel|baps?\b|pandesal|parker house|crescent|hot cross|kolache|bialys?/, notrolls: /spring roll|egg roll|cinnamon roll|sushi|cabbage roll|roll[- ]?ups?|swiss roll|jelly roll|lobster roll|sausage roll|rolled/,
  sour: /sourdough|levain|sauerteig/,
  quick: /quick bread|banana bread|zucchini bread|soda bread|cornbread|corn bread|muffins?|scones?|biscuits?\b|pumpkin bread|beer bread|damper|date (loaf|bread)|tea loaf|spoon bread|hush ?pupp|popovers?|irish brown/,
  tradb: /challah|baguette|ciabatta|pumpernickel|stollen|panettone|kulich|tsoureki|babka|injera|\bbaladi\b|\bfino\b|shamsi|simit|\bzopf\b|br[oö]tchen|bauernbrot|\brye\b|roggen|\bpane\b|pan de|cozonac|chorek|\bkaak\b|ka'?ak|pogaca|po[gğ]a[cç]a|pain de|vollkorn|dinkel|weckerl|brezel|fougasse|limpa|lavash|naan|paratha|\broti\b|focaccia|bazlama|barbari|sangak|pita|matzo|hallah|koulouri|kifli|pulla|vetekrans|bolillo|conchas?|pandesal|ensa[iy]mada|pão|broa|kalach|korovai|mantou|bao\b|pinca|colomba|pirozh|khachapuri|tortilla|arepa/,
  egg: /\beggs?\b|omelet|omelette|frittata|shakshuka|shakshouka|benedict|scrambl|quiche|huevos|eggah|ejjeh|kuku|tortilla espa|tamagoyaki|oeufs|eier/,
  pancake: /pancake|cr[eê]pes?\b|hotcake|blini|blintz|dutch baby|kaiserschmarrn|palatsch|pfannkuchen|flapjacks? \(us|crumpet|qatayef|atayef|dosa|injera/,
  waffle: /waffle|gaufre|waffel/, bsand: /breakfast (sandwich|burrito|taco|wrap|quesadilla|bowl)|egg (sandwich|muffin|mcmuffin)|bagel sandwich|bacon,? egg/,
  oats: /\boats?\b|oatmeal|porridge|granola|muesli|chia pudding|congee|grits|overnight oats|semolina porridge|cream of wheat|bircher|polenta porridge|belila|hasty pudding/,
  ft: /french toast|pain perdu|arme ritter|eggy bread|torrija/,
  pasta: /pasta|spaghetti|penne|lasagn|macaroni|mac (and|&|n) cheese|fettuccine|fettucine|linguine|rigatoni|ravioli|tortellini|gnocchi|noodles?|orzo|\bziti\b|carbonara|alfredo|bolognese|koshari|kushari|lo mein|chow mein|pad thai|ramen|udon|soba|pho\b|tagliatelle|pappardelle|farfalle|fusilli|orecchiette|bucatini|cannelloni|manicotti|vermicelli|spätzle|spaetzle|maultasche|cavatelli|conchiglie|shells|tortelloni|capellini|angel hair|kugel|japchae|laksa|makarona|macarona|bechamel pasta|ditalini|stroganoff/,
  rice: /\brice\b|risotto|pilaf|pilau|paella|biryani|fried rice|jambalaya|kabsa|\bmandi\b|maqluba|maqlooba|fatta|fattah|kedgeree|arancini|congee|bibimbap|donburi|\bdon\b|onigiri|sushi|nasi|jollof|arroz|dirty rice|gumbo|ruz|roz\b|mujaddara|mujadara|koshari|kushari|kitchari|khichdi|pulao|polow|tahdig|dolma|mahshi|stuffed peppers|risi|congee/, notrice: /rice pudding|rice noodle|rice paper|rice krispie|rice flour|rice vinegar|roz bel laban/,
  cass: /casserole|\bbakes?\b|gratin|lasagn|moussaka|hot ?dish|pot pie|shepherd|cottage pie|tray ?bake|sheet[- ]pan|baked ziti|baked pasta|enchilada bake|strata|tian|pastitsio|bechamel|béchamel|makarona|macarona|kugel|au gratin|scalloped|cobbler|tetrazzini|spanakopita|börek|borek|burek|goulash bake|auflauf|gratin|fatta/,
  stir: /stir[- ]?fr|\bwok\b|lo mein|chow mein|kung pao|pad (thai|see ew|kra pao)|general tso|orange chicken|teriyaki stir|chop suey|fried rice|bulgogi|mongolian/,
  sand: /sandwich|\bwraps?\b|panini|\bsubs?\b|hoagie|gyros?|shawarma|po'? ?boy|sloppy|\bmelts?\b|toastie|banh mi|bánh mì|croque|club\b|pita pocket|\bblt\b|reuben|cheesesteak|muffuletta|lobster roll|torta|bocadillo|sabich|hawawshi|kebda sandwich|falafel (sandwich|wrap|pita)|calzone|pasty|pasties|empanada|quesadilla|grilled cheese|tea sandwich|smørrebrød|bao/,
  burger: /\bburgers?\b|\bsliders?\b|patty melt|smash burger/,
  taco: /tacos?\b|burritos?|quesadilla|enchilada|fajita|chimichanga|tostada|taquito|flauta|chalupa|nachos|tamales?|gordita|sope/,
  skew: /kebab|kabob|kabab|skewer|kofta|kufta|kefta|shish|satay|sate\b|souvlaki|yakitori|brochette|anticucho|spiedini|shashlik|seekh|adana|cevapi|ćevapi|tikka/,
  pizza: /pizza|calzone|flatbread pizza|stromboli|lahmacun|pide|manakish|man'?oushe|flammkuchen|tarte flamb|focaccia pizza|pizzette/,
  dump: /dumpling|gyoza|wonton|won ton|pierog|potsticker|\bbao\b|mandu|momo|empanad|samosa|sambousek|sambusa|knödel|knoedel|kn[oö]del|maultasch|pelmeni|vareniki|xiao long|shumai|siu mai|dim sum|ravioli|tortellini|manti|khinkali|kreplach|matzo ball|gnocchi|spätzle|spaetzle|fatayer|ha gow|jiaozi|har gow|kibbeh|kubba|kubbeh/,
  street: /street|koshari|kushari|ta'?ameya|taameya|falafel|hawawshi|shawarma|ful medames|\bfoul\b|\bful\b|tacos?\b|bánh mì|banh mi|arepa|empanada|samosa|kofta|gyros?|hot dogs?|elote|sabich|kebda|sogo'?o?k|sujuk|feteer|corn dogs?|pad thai|bao\b|currywurst|döner|doner|churro|crepe|pretzel|pupusa|satay|pakora|bhaji|pani puri|chaat|vada pav|dosa|okonomiyaki|takoyaki|jianbing|roti canai|lahmacun|simit|balah el sham|meshabek|zalabya|fries|frites|poutine|quesadilla|burrito|torta|tamale|kati roll|chapli|bunny chow|frankie|kumpir|halloumi fries|batata harra|bel-?leban|hummus ful|kibda|mombar|feseekh|fesikh|lupini|termes/,
  curry: /curry|curries|korma|masala|vindaloo|tikka masala|dal\b|dahl|daal|rendang|massaman|panang|jalfrezi|madras|bhuna|saag|palak|rogan josh|biryani|tandoori|kari|katsu curry|keema|chana|aloo gobi|dopiaza|balti|phaal|xacuti|green curry|red curry|yellow curry|khoresh|khoresht/,
  chili: /\bchil(i|e|li) (con|verde|colorado|blanco)|\bchili\b|chilli\b|white chicken chili|turkey chili|vegetarian chili|cincinnati chili/,
  soup: /soup|chowder|bisque|\bbroth\b|shorba|shorbet|potage|consomm|gazpacho|\bpho\b|ramen|minestrone|vichyssoise|borscht|bouillabaisse|gumbo|harira|mulukhiyah|molokhia|mloukhieh|avgolemono|caldo|sopa|suppe|velout|zuppa|ribollita|tom yum|tom kha|laksa|miso|egg drop|wonton soup|hot and sour|lentil soup|pozole|menudo|cock-a-leekie|bouillon|cullen skink|bortsch|solyanka|shchi|okroshka|eintopf|potée|garbure/,
  stew: /stew|tagine|tajine|goulash|gulasch|ragout|ragù|daube|bourguignon|cassoulet|chili|\bcurry\b|curries|fasolia|fasoulia|bamia|okra|mulukhiyah|molokhia|tas kebab|stifado|feijoada|cholent|hotpot|hot pot|navarin|blanquette|fricassee|carbonnade|pörkölt|paprikash|ossobuco|osso buco|braise|braised|pot roast|irish stew|lamb shank|tas kabab|guvec|güveç|khoresh|khoresht|chakchouka|potjie|sancocho|picadillo|ropa vieja|birria|adobo|mafe|maafe|jjigae|nihari|haleem|abgoosht|dizi|mansaf|tharid|thareed|kawareh|torly|turli|ghiveci|lecso|lecsó|ratatouille|caponata|cacciatore|coq au vin|stroganoff|bigos|chakapuli|chanakhi|tagine|daal|dal\b|dahl/,
  salad: /salad|slaw|tabbouleh|tabouli|fattoush|caprese|niçoise|nicoise|panzanella|ceviche|poke bowl|larb|som tam|raita|tzatziki|kachumber|horiatiki|chopped|waldorf|cobb|coleslaw|krautsalat|salata|insalata|ensalada|salade|salat/,
  drink: /drinks?\b|smoothie|lemonade|limonana|\btea\b|iced tea|\bchai\b|coffee\b|latte|cocktail|\bpunch\b|juice|milkshake|\bshake\b|sahlab|salep|karkade|karkadeh|hibiscus|sobia|sobya|tamr hindi|qamar el din|amar el din|cider|eggnog|hot chocolate|hot cocoa|mocktail|sangria|horchata|lassi|kombucha|ayran|doogh|mint tea|mojito|margarita|spritzer|soda\b|cordial|syrup drink|glühwein|gluhwein|mulled|frappe|frappé|cold brew|chocolate milk|agua fresca|limeade|switchel|shrub\b|kvass|toddy|wassail|bowle|tisane|infusion|cooler\b|daiquiri|sharbat|sherbet drink|jallab|qamardeen/,
  sauce: /sauce|dressing|\bdips?\b|salsa|pesto|gravy|chutney|relish|aioli|mayonnaise|\bmayo\b|vinaigrette|tahini|\btahina\b|marinade|\bspread\b|\bjam\b|jelly|marmalade|preserves|ketchup|mustard|hummus|houmous|baba ghanou?j|baba ganoush|muhammara|tzatziki|guacamole|tapenade|chimichurri|harissa paste|harissa sauce|dukkah|duqqa|za'?atar mix|spice (mix|blend|rub)|rub\b|seasoning|compound butter|curd\b|coulis|ganache|frosting|icing|glaze|syrup|butter\b$|ranch|remoulade|tartar|béarnaise|bearnaise|hollandaise|béchamel sauce|velouté|demi|jus\b|labneh|labna|raita|toum|skordalia|romesco|mojo|sofrito|soffritto|mirepoix|stock\b|broth\b|dashi|ghee|clarified/,
  app: /appetizers?|\bdips?\b|hummus|baba gh|bruschetta|crostini|\bbites\b|wings\b|deviled eggs?|devilled|nachos|spring rolls?|egg rolls?|sliders?\b|poppers|canap|tapenade|guacamole|cheese ball|pinwheels?|stuffed mushrooms?|samosas?|sambousek|cocktail meatballs|swedish meatballs|party meatballs|croquettes?|arancini|pakoras?|bhajis?|tempura|calamari|shrimp cocktail|potato skins|mozzarella sticks|pigs in (a )?blanket|antipasto|mezze|meze|dolmades|dolma|warak enab|wara'? ?enab|falafel|ta'?ameya|kibbeh|fatayer|empanadillas?|tapas|gougères|gougeres|blini|crudit|cheese straws|cheese board|bruschette|caponata|vol[- ]au[- ]vent|rillettes|terrine|p[aâ]t[eé]\b|gravlax|carpaccio|tartare|ceviche|satay|yakitori|edamame|gyoza|wontons?|potstickers?|quesadillas?|taquitos?|flautas?|jalape|queso|7[- ]layer|seven[- ]layer|spinach.*dip|artichoke dip|crab dip|crab cakes?|fish cakes?|devils on horseback|angels on horseback|scotch eggs?|sausage rolls?|cheese puffs?|crackers?\b/,
  snack: /snack|popcorn|chips\b|crisps\b|trail mix|granola bars?|energy (balls|bites)|roasted (nuts|chickpeas|almonds|seeds)|spiced nuts|candied nuts|crackers|pretzels?|jerky|roasted pumpkin seeds|termes|lupini/,
  grill: /grill|\bbbq\b|barbecue|barbeque|charcoal|kebab|kabob|kabab|skewer|shish|kofta on|souvlaki|yakitori|satay|chargrill|char-grill|plancha|asado|braai|tandoori|seekh/,
  roast: /roast|rôti|broast/, bake: /\bbaked\b|\bbake\b|oven[- ]baked|al forno|au gratin|gratin/,
  fry: /fried|\bfry\b|fries|fritters?|crispy|tempura|schnitzel|katsu|chicken[- ]fried|falafel|ta'?ameya|taameya|pakora|bhaji|tostones|croquette|beignet|doughnut|donut|churro|frites|panfried|pan[- ]fried|deep[- ]fried|sautéed|sauteed|samosa|spring roll|egg roll|chips\b|empanadas? fritas|zalabya|luqaimat|balah el sham|meshabek|wiener|piccata/,
  air: /air[- ]?fr/, slow: /slow[- ]?cook|crock ?pot/, press: /instant pot|pressure[- ]cook|multicooker/, steam: /steam|dim sum|bao\b|tamales?|idli|xiao long|dumplings? \(steamed/, smoke: /smoked|smoker|smoky ribs/,
  braise: /braise|braised|stew|tagine|tajine|pot roast|osso buco|ossobuco|daube|bourguignon|coq au vin|carnitas|birria|adobo|ragu|ragù|cacciatore|short ribs|lamb shank|goulash|gulasch|cassoulet|confit|beef cheeks|oxtail|kawareh|mansaf/,
  creamy: /cream|creamy|alfredo|carbonara|cheese sauce|mascarpone|b[eé]chamel|mac (and|&) cheese|macaroni and cheese|vodka sauce|stroganoff|tuscan|bechamel|velvety|four cheese|quattro formaggi|gorgonzola|boursin|cacio e pepe|beurre blanc|blanquette|korma|butter chicken|tikka masala|chowder|bisque/,
  tomato: /tomato|marinara|bolognese|arrabbiata|arrabiata|puttanesca|\bragu\b|ragù|pomodoro|vodka sauce|amatriciana|red sauce|napoli|norma|sugo|passata|shakshuka|shakshouka|chakchouka|cacciatore|tikka masala|makhani|parmigiana|parmesan chicken|chicken parm|eggplant parm|lasagn|baked ziti|pizza|salsa roja|ranchero|menemen|gazpacho|minestrone|koshari|kushari|bamia|fasolia|mesaka|moussaka|maqluba|kofta in tomato|sauce tomate|tomatoes/,
  spicy: /spicy|hot sauce|buffalo|jalape|chipotle|harissa|sriracha|gochujang|kimchi|vindaloo|szechuan|sichuan|kung pao|nashville hot|diavolo|arrabbiata|arrabiata|piri[- ]?piri|peri[- ]?peri|jerk|cajun|chili|chilli|fiery|habanero|sambal|zhoug|chile|mala\b|phaal|madras|scotch bonnet|calabrian|nduja|'nduja|tabasco|firecracker|dynamite/
};
const MEATK = /chicken|beef|steak|rib[- ]?eye|sirloin|brisket|\bribs?\b|pastrami|basterma|bastirma|kofta|mince|ground (beef|lamb|pork|turkey)|pork|lamb|mutton|veal|bacon|ham\b|sausage|turkey|duck|goose|prosciutto|pancetta|salami|chorizo|pepperoni|anchov|tuna|salmon|shrimp|prawn|crab|lobster|fish|cod|tilapia|clam|mussel|oyster|scallop|squid|octopus|calamari|gelatin|lard|suet|liver|kidney|oxtail|goat|venison|rabbit|quail|pigeon|hamachi|mackerel|sardine|herring|trout|halibut|snapper|bass\b|catfish|mahi|swordfish|bone broth|chicken (broth|stock)|beef (broth|stock)|fish sauce|worcestershire|kebda|kawareh|mombar|bresaola|speck|mortadella|guanciale|lardons|meat/;
function heatSteps(S) { return /oven|bake|baking|roast|boil|simmer|fry|frying|sauté|saute|grill|broil|toast|steam|microwave|heat\b|heat the|heated|stove|skillet|pan over|cook (for|until|the)|brown the|melt|poach|sear|scald|warm the|bring to|caramel/.test(S); }
const SAVORY = /chicken|\bham\b|leek|zucchini|courgette|spinach|cheese(?!cake)|meat|beef|pork|fish|onion|mushroom|vegetable|potato|tomato|\beggs?\b|bacon|sausage|salmon|tuna|turkey|lamb|goat|feta|chard|herb|pigeon|kidney|steak|venison|asparagus|broccoli|cabbage|lentil|bean|\bpeas?\b|\bcorn\b|quiche/;
const TAGS = new Map();
function rtext(r) { return { T: (r.n || "").toLowerCase(), K: (r.keys || []).join(" | ").toLowerCase(), S: stepsOf(r).join(" ").toLowerCase(), D: (r.d || "").toLowerCase() }; }
const LIB3_TYPE = { cookies: "cookies", cakes: "cakes", "brownies-bars": "brownies", "pies-tarts": "pies", cheesecakes: "cheesecakes", pastries: "pastries" };
function classify(r) {
  const { T, K, S, D } = rtext(r); const t = new Set(); const mn = r.mn || []; const c = r.c, cu = (r.cu || "").toLowerCase();
  const TK = T + " " + K;
  /* ---- course ---- */
  const drink = X(R1.drink, T) && !X(/cake|cookie|pie|bread|chicken|pudding|ice cream|cupcake|brownie|tart|roast|soup/, T);
  const sauce = !drink && X(R1.sauce, T) && !X(/with|chicken|beef|pork|lamb|fish|shrimp|pasta|spaghetti|noodle|rice|meatball|steak|wings|ribs|cake|cookie|pie|bread|tofu|eggs?\b|potato|salad|sandwich|burger|tacos?|pizza|soup|stew/, T);
  let dessert = !drink && !sauce && (mn.includes("dessert") || X(R1.cookie, T) && !X(/buttermilk biscuit|cheddar|gravy|savou?ry|cheese biscuit|drop biscuit|dog biscuit|sausage/, T) || X(R1.trads, T) && !X(/harissa (chicken|paste|sauce|lamb|roast|carrot|potato|spice)|ful\b|foul|feteer meshaltet$/, T) || X(R1.pudding, T) && !X(/pease|yorkshire|black pudding|blood|corn pudding|savou?ry|bread pudding with (bacon|cheese)|steak.*pudding|kidney/, T) || X(R1.frozen, T) && !X(/frozen (vegetable|pea|spinach|shrimp|pizza|chicken|fish|meal|burrito)|freezer/, T) || X(/cheesecake|brownie|blondie|cupcake|fudge|truffle|meringue|\bmacarons?\b|pavlova|cobbler|crumble|tiramisu|baklava|kona?fa|kunafa|basbousa|qatayef|sweets|candy|caramel|dessert|toffee|praline|frosting/, T) && !X(/sweet potato|sweet and sour|sweet chili|sweet ?corn|sweetbread|sweet pepper|sweet onion|sweet heat/, T) || (X(R1.cake, T) && !X(R1.notcake, T) && !X(/crab|fish|potato|salmon|savou?ry|cheese and|goat cheese|zucchini cake|corn cake|rice cake|omelet/, T)) || (X(R1.pie, T) && !X(R1.notpie, T) && !X(SAVORY, T) && (X(/sugar|honey|syrup|chocolate|fruit|apple|berry|cherry|peach|lemon|lime|pumpkin|pecan|custard|cream|caramel/, TK))));
  if (dessert && X(/\b(chicken|lamb|beef|pork|veal|fish|salmon|tuna|shrimp|prawns?|onions?|aubergine|eggplant|lettuce|mushrooms?|garlic|zwiebel\w*|vegetables?|sausages?|bacon|ham|turkey|duck|cod|anchov\w*|crab|spinach|leeks?|cabbage)\b/, T) && !X(/sweet potato|candied|chocolate[- ]covered|marzipan|pumpkin pie/, T)) dessert = false;
  if (dessert && c !== "treats" && c !== "baking" && !mn.includes("dessert") && !X(/cake|cookie|pie|tart|pudding|sweet|dessert|ice cream|candy|brownie|fudge|cheesecake|truffle|mousse|custard|baklava|kona?fa|basbousa|qatayef|meringue|crumble|cobbler/, T)) dessert = false;
  if (dessert) t.add("desserts");
  const bread = !dessert && (c === "baking" || X(/bread|loaf|rolls?\b|buns?\b|bagel|baguette|brioche|focaccia|ciabatta|naan|pita|tortilla|flatbread|biscuits?\b|scones?|muffins?|challah|sourdough|cornbread|pretzel|crackers?|lavash|chapati|roti|paratha|\baish\b|baladi|feteer|fatir|simit|ka'?ak|kaak|injera|arepa|crumpet|english muffin|br[oö]tchen|semmel|zopf|stollen|panettone|babka|kulich|tsoureki/, T)) && !X(/stuffing|bison|meat ?loaf|egg muffins|toasted flatbread|with .*flatbread|spanish tortilla|tortilla espa|salt cod tortilla|potato tortilla|tortilla with|spiced tortilla|bun (bo|cha|rieu)|spiralized|rice paper|summer rolls|fresh rolls|pumpkin roll|cake roll|bread pudding|breaded|breadcrumb|bread salad|bread sauce|egg rolls?|spring rolls?|cabbage rolls?|roll[- ]?ups?|sushi|meatloaf|french toast|bread soup|sandwich|pizza|cinnamon roll|sticky bun|sweet rolls?/, T) && (c === "baking" || !X(/chicken|beef|pork|lamb|fish|shrimp|salmon|tuna|meat|soup|stew/, T));
  if (bread) t.add("breads");
  const bfast = !(dessert && !X(/pancake|waffle|french toast|cr[eê]pe|porridge/, T)) && (c === "breakfast" || X(/breakfast|brunch|pancake|waffle|french toast|omelet|omelette|frittata|oatmeal|porridge|granola|shakshuka|eggs benedict|crepe|crêpe|muesli|overnight oats|hash brown|huevos|ful medames|\bfoul\b|\bful\b/, T));
  if (bfast) t.add("breakfast");
  if (drink) t.add("drinks");
  if (sauce) t.add("sauces");
  const soup = !dessert && !drink && (c === "soup" && X(R1.soup, T) || X(R1.soup, T) && !X(/soup mix|dumplings? soup$|soup dumpling|soupy/, T));
  if (soup) t.add("soups");
  const stew = !dessert && !drink && !soup && X(R1.stew, T);
  if (stew) t.add("stews");
  const salad = !dessert && !drink && X(R1.salad, T) && !X(/salad dressing|dressing for/, T);
  if (salad) t.add("salads");
  const app = !dessert && !drink && !sauce && (X(R1.app, T) || c === "sides" && X(/dip|bites|wings|rolls|balls|stuffed|toast|crostini|bruschetta|fritters|cakes|skewers|cups|poppers|chips|sliders/, T));
  if (app) t.add("appetizers");
  const snack = !dessert && !drink && X(R1.snack, T) && !X(/crisp(y|ed)? (chicken|pork|tofu|potato|duck|fish|skin)|fish and chips|chips and|chocolate chips?/, T);
  if (snack) t.add("snacks");
  const side = !dessert && !drink && !sauce && !soup && !stew && !app && (c === "sides" || X(/side dish|\bsides?\b|mashed|roasted (vegetables|potatoes|carrots|broccoli|cauliflower|brussels|squash|beets|asparagus|green beans|sweet potatoes)|steamed (vegetables|broccoli|green beans|rice)|pilaf|coleslaw|potato salad|green beans|glazed carrots|scalloped|au gratin|creamed spinach|corn on the cob|baked beans|fries\b|french fries|wedges|hash browns?|stuffing|dressing\b|rice and peas|refried beans|sauteed|sautéed|braised (greens|cabbage|kale|red cabbage)|collard|cornbread|dinner rolls|yorkshire|polenta|couscous|tabbouleh|vermicelli rice|roz bel shareya|potatoes\b|vegetables\b|slaw/, T) && !X(/chicken|beef|pork|lamb|steak|salmon|shrimp|fish|sausage|turkey|meatball|burger|tofu (steak|bowl)/, T));
  if (side) t.add("sides");
  if (!dessert && !bread && !drink && !sauce && !soup && !salad && !side && !app && !snack && !(bfast && c === "breakfast") && (stew || ["comfort", "light", "quick", "prep", "lunch", "wraps"].includes(c) || X(/chicken|beef|pork|lamb|steak|salmon|shrimp|fish|sausage|turkey|meatball|burger|tofu|curry|pasta|casserole|roast|ribs|chops|fillet|filet|stew|tagine|kebab|kofta|lasagn|biryani|paella|risotto|taco|burrito|enchilada|pizza|noodle|mahshi|fatta|koshari|moussaka|goulash/, T))) t.add("mains");
  if (!dessert && !drink && !sauce && X(R1.street, T)) t.add("streetfood");
  /* ---- dessert types ---- */
  if (dessert) {
    if (X(R1.cookie, T) && !X(/cookie (pie|cake|bars?|dough dip|crust|crumb|butter)|cookies and cream|cookies 'n cream|ice cream sandwich|cookie dough (ice cream|brownies|cheesecake)|biscuit (cake|pudding)|tiramisu/, T)) t.add("cookies");
    if (X(/cupcake|cup cake|fairy cake/, T)) t.add("cupcakes");
    else if (X(R1.cake, T) && !X(R1.notcake, T) && !X(/cake (pops|balls|bars)|shortcake|cupcake|cake mix cookies|cookie|cheese ?cake/, T)) t.add("cakes");
    if (X(R1.pie, T) && !X(R1.notpie, T) && !X(/whoopie|moon ?pie|pie bars?|eskimo|piece/, T)) t.add("pies");
    if (X(R1.bar, T) && !X(/candy bars?|snickers bar|chocolate bars? (cookie|cake)|granola bar|bar cookies? \(|crossbar/, T) || X(/brownie|blondie/, T)) t.add("brownies");
    if (X(/cheesecake|käsekuchen|kasekuchen|quarkkuchen|basque burnt/, T)) t.add("cheesecakes");
    if (X(R1.pastry, T) && !X(/pastry cream$|puff pastry pizza|shortcrust$|pie crust|pastry dough$/, T)) t.add("pastries");
    if (X(R1.pudding, T)) t.add("puddings");
    if (X(R1.frozen, T) && !X(/frozen (fruit|berries|banana|yogurt bark)|freezer|frosting|from frozen/, T) || X(/ice cream|gelato|sorbet|semifreddo|popsicle|granita|kulfi/, T)) t.add("frozen");
    if (X(R1.candy, T)) t.add("candy");
    if (X(R1.fruitd, T) || X(/^(apple|pear|peach|plum|cherry|berry|strawberr|banana|mango|fig|orange|apricot|pineapple|grape|melon|watermelon|date|quince|rhubarb)\w* (crisp|crumble|cobbler|compote|fool|salad|sorbet|granita|parfait|tart|galette)/, T)) t.add("fruitdess");
    if (X(R1.trads, T) || /egyptian|lebanese|syrian|turkish|middle eastern|palestinian|jordanian|iraqi|persian|iranian|moroccan|tunisian|algerian|saudi|emirati|yemeni|kuwaiti|bahraini|qatari|omani|levantine|indian|pakistani|bangladeshi|greek|armenian/.test(cu)) t.add("tradsweets");
    if (X(R1.fried, T) || X(/deep[- ]fr|hot oil|fry (in|the) (batches|dough)|frying/, S) && X(/doughnut|donut|fritter|ball|dough|bites|puff|churro|zalab|luqaim|balls/, T)) t.add("friedsweets");
    if (X(/no[- ]bake|no[- ]cook|unbaked|icebox|refrigerator cake|fridge cake|chocolate salami|rocky road/, T) || !X(/oven|bake|baking|°f|°c|fry|frying|deep[- ]fr/, S) && !t.has("frozen") && X(/chill|refrigerat|set in the fridge|freez|set|firm/, S) && !X(/boil|simmer|stove|cook (over|on|until|for)|heat|saucepan|caramel/, S)) t.add("nobake");
    if (X(/chocolate|cocoa|brownie|fudge|ganache|nutella|mocha|truffle|oreo|s'?mores|devil'?s food|black forest|sachertorte|german chocolate|dark choc|white choc|milk choc|choc chip|chocolate chip|choc\b/, T)) t.add("chocolate");
  }
  /* ---- bread types ---- */
  if (bread) {
    if (X(R1.flat, T)) t.add("flatbread");
    if (X(R1.rolls, T) && !X(R1.notrolls, T)) t.add("rolls");
    if (X(R1.sour, T) || X(/sourdough starter|levain|starter\b/, K)) t.add("sourdough");
    const yeast = /yeast|levain|sourdough|starter/.test(K) || X(/yeast/, S);
    if (X(R1.quick, T) || !yeast && X(/bread|loaf/, T) && X(/baking (powder|soda)|bicarbonate|self[- ]raising|self[- ]rising/, K)) t.add("quickbread");
    if (yeast && !t.has("flatbread") && !t.has("rolls") && X(/bread|loaf|challah|brioche|baguette|ciabatta|\brye\b|pumpernickel|boule|batard|zopf|stollen|panettone|babka|kulich|tsoureki|bauernbrot|vollkorn|dinkel|roggen|brot\b/, T)) t.add("yeastbread");
    if (X(R1.tradb, T) || cu && !/american|british|english|canadian|australian|^$/.test(cu) && (t.has("flatbread") || t.has("yeastbread") || t.has("rolls"))) t.add("tradbread");
  }
  /* ---- breakfast types ---- */
  if (bfast) {
    if (X(R1.egg, T) && !X(/egg ?noodle|eggplant|egg ?roll|egg ?drop|egg ?wash|eggless|egg-free|egg ?white cookies|egg tart|egg bread|egg custard pie|nog/, T)) t.add("eggs");
    if (X(R1.pancake, T)) t.add("pancakes");
    if (X(R1.waffle, T)) t.add("waffles");
    if (X(R1.bsand, T) || c === "breakfast" && X(/sandwich|burrito|wrap|bagel|biscuit sandwich|english muffin|quesadilla|taco/, T) && !X(/french toast/, T)) t.add("bsand");
    if (X(R1.oats, T)) t.add("oats");
    if (X(/muffin|scone|croissant|danish|cinnamon (roll|bun)|coffee cake|pastry|pastries|sticky bun|kolach|turnover|biscuits?\b|bun\b|banana bread|quick bread|doughnut|donut|pain au|morning bun|babka|brioche/, T)) t.add("bpastry");
    if (X(R1.ft, T)) t.add("frenchtoast");
  }
  /* ---- savoury types ---- */
  if (!dessert && !drink) {
    if ((mn.includes("pasta") || X(R1.pasta, T)) && !X(/pasta sauce$|noodle soup$|egg noodles? \(homemade\)$/, T)) t.add("pasta");
    if ((mn.includes("rice") || X(R1.rice, T)) && !X(R1.notrice, T)) t.add("rice");
    if (X(R1.cass, T) && !X(/baked (beans|potato|apples?|eggs?|oatmeal|brie|camembert|feta)|cheesecake|bake ?sale|bakery|baker'?s/, T)) t.add("casseroles");
    if (X(R1.stir, T) || X(/stir[- ]fry|stir[- ]fried|in a wok|toss in the wok/, S)) t.add("stirfry");
    if (X(R1.sand, T) && !X(/ice cream sandwich|sandwich cookie|cookie sandwich|club soda|sub ?bars?/, T)) t.add("sandwiches");
    if (X(R1.burger, T)) t.add("burgers");
    if (X(R1.taco, T)) t.add("tacos");
    if (X(R1.skew, T)) t.add("skewers");
    if (X(R1.pizza, T)) t.add("pizza");
    if (X(R1.dump, T)) t.add("dumplings");
    if (X(R1.curry, T)) t.add("curries");
    if (X(R1.chili, T) && !X(/\bwith\b[^()]*chil|and chil|chil+i,|chil+i (chicken|prawns?|shrimp|beef|pork|tofu|paneer|garlic|lime|crab|salt|jam|flakes|powder)/, T) && !X(/chili (oil|sauce|paste|crisp|flakes|powder|lime|garlic|crab|chicken wings|prawns|shrimp|chocolate)|sweet chili/, T)) t.add("chili");
  }
  /* ---- method ---- */
  if (X(R1.air, T + " " + S)) t.add("airfryer");
  if (X(R1.slow, T) || X(/slow cooker|crock ?pot|slow-cooker/, S) && !X(/or (in )?(a |the )?(slow cooker|crock)/, S)) t.add("slowcooker");
  if (X(R1.press, T) || X(/instant pot|pressure cooker|pressure cook|high pressure|release the pressure|natural release/, S)) t.add("pressure");
  if ((!dessert || X(/grill/, T)) && !t.has("sauces")) { if (X(R1.grill, T) || X(/on the grill|preheat (the |a )?grill|grill (over|on|for|until|the)|grill pan|on a barbecue|over (hot )?coals|charcoal/, S)) t.add("grilled"); }
  if (!dessert && (X(R1.roast, T) || X(/\broast (in|for|at|until)|roasting (pan|tin|tray)|\broasted? .* oven|oven.*\broast/, S) && !X(/roasted (red )?peppers? \(jar|roast(ed)? (garlic|nuts|seeds|sesame|cumin|spices|almonds|pine nuts|peanuts)|toast/, T + " " + S.slice(0, 0)))) t.add("roasted");
  if (X(R1.bake, T) || (!t.has("roasted") && !t.has("grilled") && X(/\bbake (for|at|until|in|uncovered|covered|about|\d)|\bbaking (dish|pan|tray|sheet)|preheat (the )?oven|in the oven|into the oven|oven to \d|\d+ ?°[fc]? oven/, S))) t.add("baked");
  if (X(R1.fry, T) && !X(/stir[- ]?fr|air[- ]?fr|fried rice|sautéed|sauteed|refried/, T) || X(/deep[- ]fr|shallow[- ]fr|deep fat|hot oil|frying oil|oil (for|to) (deep[- ])?fry|fry (in batches|until golden|the (patties|balls|fritters|pieces|chicken|fish))|until golden (brown )?(and crisp|on both sides).*oil|heat .* oil to \d{3}/, S)) t.add("fried");
  if (t.has("stirfry") || X(/stir[- ]?fr/, T)) t.add("stirfried");
  if (!dessert && !t.has("sauces") && (X(R1.braise, T) || (MEATK.test(K) || X(/bean|chickpea|lentil/, K)) && X(/\bbraise|braising|cover and (simmer|cook) (gently )?(for )?(about )?(1|2|3|4|one|two|three)\b.*hour|simmer.*(1|2|3|one|two|three)\b.*hours?|low heat for (1|2|3) hours|until (the meat is )?(fork[- ])?tender.*hour/, S))) t.add("braised");
  if (X(R1.steam, T) || X(/steamer|steam (for|until|over)|steaming basket|bamboo steamer/, S)) t.add("steamed");
  if (X(R1.smoke, T) || X(/\bsmoker\b|wood chips|smoke (for|at|until)/, S)) t.add("smoked");
  if (!heatSteps(S) && !X(/baked|roast|fried|grill|toast|cooked|stew|soup|pie|cake|bread|cookie|brownie|muffin/, T) && stepsOf(r).length) t.add("nocook");
  /* ---- style ---- */
  if (X(R1.creamy, T) || !dessert && X(/heavy cream|double cream|whipping cream|cream cheese|mascarpone|crème fraîche|creme fraiche|sour cream|evaporated milk|half[- ]and[- ]half|cheese sauce|bechamel|béchamel/, K) && (t.has("pasta") || t.has("soups") || t.has("casseroles") || t.has("curries") || t.has("rice"))) { if (!dessert) t.add("creamy"); }
  if (!dessert && (X(R1.tomato, T) || X(/crushed tomatoes|tomato sauce|passata|tomato puree|tomato purée|diced tomatoes|canned tomatoes|tinned tomatoes|whole tomatoes|tomato paste|marinara|san marzano|chopped tomatoes/, K) && (t.has("pasta") || t.has("soups") || t.has("stews") || t.has("casseroles") || t.has("curries") || t.has("chili") || t.has("rice") || t.has("pizza")))) t.add("tomato");
  if (mn.includes("seafood") || X(/shrimp|prawn|salmon|tuna|crab|lobster|fish|cod\b|tilapia|clam|mussel|oyster|scallop|squid|octopus|calamari|halibut|trout|mackerel|sardine|anchov|seafood|haddock|sole\b|snapper|bass\b|catfish|mahi|swordfish|herring|feseekh|fesikh|renga|ringa|bouri|sayadeya/, T)) t.add("seafood");
  if (!dessert && !drink && (mn.includes("veg") || !MEATK.test(K + " " + T))) t.add("vegetarian");
  if (!dessert && !drink && X(R1.spicy, T)) t.add("spicy");
  /* ---- occasions ---- */
  occasions(r, t, { T, K, S, D, cu, dessert, bread, bfast, drink, app, side, soup, salad });
  /* explicit holiday tags carried by recipes added for v5.24 */
  if (Array.isArray(r.occ)) r.occ.forEach(o => { if (DTAG[o]) t.add(o); });
  /* v5.24.1: the new desserts carry the dish type their source recipe was filed under (LIB3_GROUP in desserts.js). It wins
     over the title rules, which missed cookies such as Peanut Butter Blossoms and filed two chocolate-dipped cookies as dips */
  const grp = typeof LIB3_GROUP !== "undefined" && LIB3_GROUP[r.id];
  if (grp) {
    ["breads", "breakfast", "drinks", "sauces", "soups", "mains", "sides", "appetizers", "snacks", "salads", "stews", "vegetarian", "spicy", "creamy", "tomato"].forEach(k => t.delete(k));
    t.add("desserts");
    const k = LIB3_TYPE[grp];
    if (k) { ["cookies", "cakes", "cupcakes", "brownies", "pies", "cheesecakes", "pastries"].forEach(x => { if (x !== k) t.delete(x); }); t.add(k); }
  }
  return t;
}
function occasions(r, t, z) {
  const { T, K, cu, dessert, drink } = z; const eg = /egyptian/.test(cu);
  const me = /egyptian|lebanese|syrian|palestinian|jordanian|iraqi|saudi|emirati|yemeni|kuwaiti|gulf|middle eastern|levantine|moroccan|tunisian|algerian|libyan|sudanese|turkish|persian|iranian/.test(cu);
  const add = k => t.add(k);
  if (X(/christmas|xmas|gingerbread|yule|eggnog|egg nog|stollen|panettone|fruit ?cake|candy cane|peppermint bark|snowball|kourabie|melomakarona|lebkuchen|pfeffern|spritz|b[uû]che de no[eë]l|wassail|mince ?pies?|mincemeat|figgy|roast goose|prime rib|glazed ham|honey[- ]glazed ham|christmas ham|beef wellington|russian tea|linzer|vanillekipferl|zimtstern|speculaas|tamales|panettone|plätzchen|platzchen|stollen|bredele|turr[oó]n|polvor[oó]n|struffoli|panforte|julekake|pepparkak|kringle|thumbprint|cut[- ]?out|sugar cookies|rum balls|bourbon balls|peppermint|cranberry (orange|bread|sauce)|mulled|gl[uü]hwein|roast turkey|turkey roast|stuffed turkey|chestnut/, T)) add("christmas");
  if (X(/thanksgiving|roast turkey|turkey (roast|breast|crown|gravy)|whole turkey|stuffing|cornbread dressing|sage dressing|cranberr|pumpkin pie|sweet potato (casserole|pie|souffl)|candied (yams|sweet potato)|pecan pie|green bean casserole|mashed potato|gravy|apple pie|dinner rolls|parker house|butternut|pumpkin (bread|roll|soup)|maple[- ]glazed carrots|brussels sprouts|succotash|squash casserole|corn pudding|turkey pot pie|leftover turkey/, T)) add("thanksgiving");
  if (X(/halloween|pumpkin|candy corn|caramel apples?|candy apples?|toffee apples?|spider|monster|mumm(y|ies)|ghosts?|\bwitch(es|'s)?\b|spooky|\bbats?\b|graveyard|popcorn balls|jack[- ]o|eyeball|zombie|vampire|pumpkin seeds|apple cider donut|cider doughnut/, T)) add("halloween");
  if (X(/easter|hot cross|leg of lamb|roast lamb|lamb (roast|leg|crown|rack)|rack of lamb|glazed ham|honey ham|baked ham|deviled eggs?|devilled eggs?|carrot cake|kulich|paska|pashka|tsoureki|colomba|simnel|bunny|egg bread|pastiera|torta pasqualina|babka|mazurek|lamb cake|hot cross|ma'?amoul|kahk|ka'?ak|coconut nests?|bird'?s nest|\bchicks?\b/, T)) add("easter");
  if (eg && X(/fatta|fattah|kahk|ka'?ak|ghorayeba|ghoriba|betefour|petit ?four|biscuit|roast|stuffed (duck|pigeon|turkey)|mahshi|bechamel|b[eé]chamel|macarona|makarona|roz|rice pudding|molokhia|mulukhiyah|qolqas|kolkas|taro|feteer|ashta|om ali|umm? ali/, T) || X(/qolqas|kolkas|taro and (swiss )?chard|eid el ghitas|coptic christmas|fatta|fattah/, T) && (eg || me)) add("coptic-christmas");
  if (eg && X(/kahk|ka'?ak|feseekh|fesikh|renga|ringa|sardine|smoked herring|colou?red eggs|green onion|lettuce|termes|lupin|melouha|fish|sham el|spring|fava|ful\b|foul|ta'?ameya|taameya|falafel|fatta|mahshi|stuffed vine|stuffed grape|warak enab|biscuit|ghorayeba|betefour|petit ?four|koshari|kushari/, T) || X(/sham el nessim|coptic easter/, T)) add("coptic-easter");
  if (X(/ramadan|iftar|suhoor|sohour|sohoor|qatayef|atayef|katayef|kona?fa|kunafa|kanafeh|kunafeh|knafeh|luqaimat|qamar ?el ?din|amar ?el ?din|qamardeen|khoshaf|sobia|sobya|tamr hindi|tamarind (drink|juice)|karkade|hibiscus|jallab|harira|fattoush|sambousek|sambusa|samosa|basbousa|zalabya|zalabia|om ali|umm? ali|ful medames|\bfoul\b|ta'?ameya|taameya|lentil soup|shorbet ads|shorbat adas|adas soup|dates|date (balls|bars|shake|ma'?amoul)|stuffed dates|mahalabia|muhallabia|roz bel laban|harees|haleem|thareed|tharid|vimto|rooh afza|sahlab|qatayef|mahshi|molokhia|mulukhiyah|fatta|kabsa|\bmandi\b|jallab|lgaimat|belila/, T)) add("ramadan");
  if (X(/\beid\b|kahk|ka'?ak|ghorayeba|ghoriba|ghraybeh|betefour|petit ?four|ma'?amoul|maamoul|biscuits? \((egyptian|eid)|egyptian biscuit|feseekh|fesikh|renga|ringa|ka'?ak el eid|barazek|karabij|baklava|kleicha|klaicha|sheer khurma|seviyan|sawaya|basbousa|kunafa|kona?fa|mamoul|date cookies|semolina cookies/, T) && (me || /indian|pakistani|bangladeshi|indonesian|malaysian/.test(cu) || X(/kahk|ka'?ak|ghorayeba|ghoriba|ma'?amoul|maamoul|\beid\b|baklava|barazek|karabij|feseekh|fesikh/, T))) add("eid-al-fitr");
  if (X(/eid al[- ]adha|fatta|fattah|kawareh|kaware'?|trotters|mombar|kebda|liver|lamb|mutton|kofta|kufta|kebab|kabab|kabob|shish|\bmandi\b|kabsa|ouzi|quzi|mansaf|tharid|haneeth|madfoon|biryani|nihari|haleem|maqluba|maqlooba|roz bel lahma|sharkasiya|mixed grill/, T) && (me || /indian|pakistani|bangladeshi|indonesian|malaysian|afghan/.test(cu) || X(/fatta|fattah|\beid\b|mansaf|kabsa|\bmandi\b|ouzi/, T))) add("eid-al-adha");
  if (X(/valentine|heart|lava|molten|chocolate (truffle|mousse|fondue|souffl|covered strawberr|dipped strawberr|cake)|red velvet|chocolate[- ]dipped strawberr|chocolate[- ]covered strawberr|champagne|filet mignon|beef tenderloin|lobster|cr[eè]me br[uû]l[eé]e|brulee|tiramisu|rose\b|rosewater|raspberry (chocolate|tart|mousse|souffl)|for two|steak au poivre|scallops?|surf and turf|oysters|macarons|pavlova|chocolate fondant|pots? de cr[eè]me|strawberr(y|ies) (shortcake|tart|mousse)|panna cotta|souffl/, T)) add("valentines");
  if (X(/new year|champagne|shrimp cocktail|prawn cocktail|black[- ]eyed peas|hoppin'? john|cheese ball|fondue|sliders|crostini|bruschetta|deviled eggs|devilled eggs|oysters|caviar|blini|pigs in (a )?blankets?|punch\b|cocktail|vasilopita|lentils|collard greens|grapes|mochi|soba|ozoni|tamales|sausage rolls|meatballs|crab dip|spinach dip|artichoke dip|spanakopita|baked brie|stuffed mushrooms|gravlax|smoked salmon|beef wellington|prime rib|herring|oliebol|berliner|krapfen|tteokguk|dumplings|jiaozi|king cake/, T)) add("new-years-eve");
  if (X(/fourth of july|4th of july|july 4|independence|patriotic|red,? white|flag cake|burgers?|hot dogs?|potato salad|cole ?slaw|baked beans|corn on the cob|grilled corn|elote|ribs|bbq|barbecue|apple pie|watermelon|s'?mores|lemonade|deviled eggs|macaroni salad|pasta salad|berry (pie|trifle|cobbler|shortcake|crisp|tart)|strawberry shortcake|blueberry (pie|cobbler|crisp|cake)|grilled chicken|bratwurst|brats|pulled pork|corn salad|three bean salad|frozen lemonade|ice cream|popsicle|cherry pie|key lime|sliders|wings/, T)) add("fourth-of-july");
  if (t.has("grilled") && !dessert || X(/\bbbq\b|barbecue|barbeque|burgers?|hot dogs?|ribs|brisket|pulled pork|kebab|kabob|kabab|skewer|grilled|potato salad|cole ?slaw|pasta salad|corn on the cob|watermelon|lemonade|baked beans|elote|macaroni salad|kofta|kufta|shish|bratwurst|brats|corn salad|three bean|smoked|cookout|picnic|iced tea|sangria|grilled (peach|pineapple|corn|vegetables)|chimichurri|halloumi|souvlaki|satay|tandoori|chicken wings|sliders/, T)) add("summer-bbq");
  if (X(/brunch|quiche|frittata|mimosa|scones?|french toast|pancakes?|waffles?|eggs benedict|cr[eê]pes?|lemon (cake|bars|tart|drizzle|loaf|blueberry)|strawberr(y|ies) (shortcake|cake|tart|salad)|tea sandwich|finger sandwich|cinnamon rolls?|fruit tart|pavlova|rose\b|lavender|earl grey|victoria sponge|angel food|chiffon|coffee cake|dutch baby|smoked salmon|shakshuka|eggs (royale|florentine)|crab cakes|asparagus|spring salad|berry salad|parfait|madeleines|financiers|petit ?fours?|macarons|tea cake|teacake|lemon curd|biscuits and gravy|monkey bread|danish|croissant|strata/, T)) add("mothers-day");
  if (X(/steak|rib[- ]?eye|ribeye|sirloin|t-bone|porterhouse|tomahawk|strip steak|ribs|brisket|burgers?|\bbbq\b|barbecue|grilled|smoked|wings|pulled pork|chili|chilli|meatloaf|pot roast|prime rib|beer|bacon|cheesesteak|sliders|tri[- ]tip|bratwurst|brats|sausages?|jerky|carne asada|fajitas|nachos|loaded (fries|potato)|mixed grill|kofta|kebab|shawarma|lamb chops|pork chops|chicken[- ]fried|fried chicken|wings|pecan pie|chocolate (cake|pie)|bourbon|whiskey|stout|old fashioned/, T) && !X(/salad dressing|tofu|vegan/, T)) add("fathers-day");
  if (X(/birthday|celebration|funfetti|sprinkles?|confetti|layer cake|cupcakes?|ice cream cake|chocolate (cake|cupcakes?)|vanilla (cake|cupcakes?)|yellow cake|smash cake|party|sheet cake|cake pops|piñata|pinata|rainbow cake|red velvet (cake|cupcakes)|black forest|boston cream|tres leches|german chocolate|carrot cake|coconut cake|strawberry cake|lemon cake|marble cake|white cake|angel food|ice cream sandwich|cookie cake|brownies|fruit punch|pizza|chicken (nuggets|tenders|fingers)|sliders|mac and cheese/, T)) add("birthdays");
  if (X(/game[- ]?day|super bowl|tailgate|wings|nachos|chili|chilli|dip\b|queso|sliders|pigs in (a )?blankets?|meatballs|pizza|potato skins|jalape(n|ñ)o poppers|loaded (fries|potato|tots|nachos)|pretzels?|buffalo|quesadillas?|taquitos?|hot dogs?|pulled pork|7[- ]layer|seven[- ]layer|cheese ball|mozzarella sticks|guacamole|salsa|cheesesteak|calzone|stromboli|wings|chicken tenders|popcorn chicken|egg rolls|spring rolls|bratwurst|beer cheese|crab dip|spinach dip|artichoke dip|french fries|onion rings|tater tots|totchos|chicken fingers|sloppy joes?|burgers?|bean dip|corn dip|pinwheels|sausage balls|party mix|chex mix|snack mix|brownies|cookie bars|rice krispie|scotcheroos?|puppy chow|muddy buddies/, T)) add("game-day");
  const big = (+r.s || 0) >= 8;
  if (X(/casserole|lasagn|roast chicken|whole chicken|pot roast|meatloaf|baked ziti|mac(aroni)? (and|&) cheese|fried chicken|pot pie|brisket|\bham\b|biryani|fatta|fattah|mahshi|stuffed (grape|vine) leaves|warak enab|koshari|kushari|tray ?bake|sheet[- ]pan|sheet cake|cobbler|banana pudding|pulled pork|enchiladas?|paella|\broast\b|roasted (chicken|lamb|pork|beef|turkey)|maqluba|maqlooba|kabsa|mansaf|moussaka|macarona b[eé]chamel|makarona|pastitsio|chili|chilli|gumbo|jambalaya|jollof|tamales|pozole|stew|tagine|curry|feast|family|sunday|potato salad|cornbread|dinner rolls|garlic bread|bread pudding|apple crisp|peach cobbler|pound cake|carrot cake|baklava|basbousa|kunafa|kona?fa|rice pudding|om ali|umm? ali|meatballs|spaghetti and meatballs|shepherd|cottage pie|cabbage rolls|pierogi|dumplings|goulash/, T) && (big || !dessert)) add("family-gatherings");
  if (X(/wellington|risotto|bourguignon|coq au vin|\bduck\b|confit|rack of lamb|lamb rack|crown roast|scallops?|lobster|salmon en|en croûte|en croute|osso buco|ossobuco|short ribs|tarte tatin|tart tatin|souffl|cr[eè]me br[uû]l[eé]e|brulee|panna cotta|tiramisu|chocolate mousse|pavlova|filet mignon|beef tenderloin|chateaubriand|beurre blanc|gratin dauphinois|dauphinoise|carpaccio|terrine|tartare|bouillabaisse|paella|galette|frangipane|ratatouille|cassoulet|poached pear|pear tart|lemon tart|chocolate tart|ganache tart|fruit tart|opera cake|mille[- ]?feuille|profiteroles|croquembouche|eclairs?|éclairs?|macarons|madeleines|financiers|cheese souffl|french onion soup|vichyssoise|bisque|gazpacho|ceviche|crudo|burrata|arancini|gnocchi|ravioli|tortellini|saltimbocca|piccata|marsala|veal|venison|quail|cornish hen|pheasant|branzino|sea bass|halibut|cod en papillote|en papillote|steak au poivre|steak diane|duck breast|beef stroganoff|lamb shanks|braised lamb|tagine|mansaf|kibbeh|stuffed pigeon|hamam mahshi|mezze|meze|sachertorte|black forest|baked alaska|cherries jubilee|bananas foster|crêpes suzette|crepes suzette|zabaglione|affogato|semifreddo|charlotte|bavarois|trifle|tres leches|basque cheesecake|new york cheesecake/, T)) add("dinner-parties");
  if (X(/casserole|pasta salad|potato salad|cole ?slaw|baked beans|mac(aroni)? (and|&) cheese|baked ziti|lasagn|chili|chilli|deviled eggs|devilled eggs|brownies|blondies|bars\b|cookies|sheet cake|banana pudding|dump cake|cobbler|meatballs|pulled pork|enchiladas?|dip\b|cornbread|slow[- ]cooker|crock ?pot|7[- ]layer|seven[- ]layer|pinwheels|rolls\b|corn casserole|green bean casserole|broccoli salad|macaroni salad|three bean|bean salad|tortellini salad|orzo salad|couscous salad|quinoa salad|tabbouleh|fattoush|hummus|fruit salad|ambrosia|jello|jell-o|trifle|poke cake|texas sheet cake|sheet cake|rice krispie|scotcheroos?|lemon bars|magic bars|seven layer bars|cupcakes|muffins|banana bread|zucchini bread|pound cake|bundt|coffee cake|deviled|meatloaf|sloppy joes?|sliders|chicken salad|egg salad|tuna salad|spinach dip|buffalo chicken dip|queso|salsa|guacamole|baked beans|mac salad|tater tot|hashbrown casserole|funeral potatoes|cheesy potatoes|scalloped potatoes|stuffed shells|manicotti|koshari|kushari|macarona b[eé]chamel|makarona|basbousa|kunafa|kona?fa|ma'?amoul|baklava|ghorayeba|kahk|sambousek|samosas|spring rolls|egg rolls|empanadas|fatayer|kibbeh|falafel|ta'?ameya|mahshi|stuffed vine|warak enab/, T) && !t.has("dinner-parties")) add("potlucks");
}
function tagsOf(r) { let s = TAGS.get(r.id); if (!s || s.__n !== r.n) { s = classify(r); s.__n = r.n; TAGS.set(r.id, s); } return s; }
const hasTag = (r, k) => tagsOf(r).has(k);
/* the one subcategory shown on a result card: the most specific tag */
const CARD_ORDER = ["cheesecakes", "cupcakes", "brownies", "cookies", "pies", "cakes", "pastries", "frozen", "puddings", "candy", "fruitdess", "tradsweets", "nobake", "friedsweets",
  "pancakes", "waffles", "frenchtoast", "eggs", "bsand", "oats", "bpastry", "sourdough", "flatbread", "rolls", "quickbread", "yeastbread", "tradbread",
  "burgers", "pizza", "tacos", "skewers", "dumplings", "sandwiches", "curries", "chili", "stirfry", "pasta", "rice", "casseroles",
  "soups", "stews", "salads", "appetizers", "sides", "sauces", "drinks", "snacks", "streetfood", "desserts", "breads", "breakfast", "mains"];
function subOf(r) { const s = tagsOf(r); for (const k of CARD_ORDER) if (s.has(k)) return DTAG[k][1]; return CATS[r.c] ? CATS[r.c].n : ""; }

/* ============ 2. occasion dates (movable feasts computed, never a fixed calendar day) ============ */
function easterW(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), dy = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, dy); }
/* Orthodox (Coptic) Easter: Julian computus, then converted to the Gregorian calendar (+13 days for 1900-2099) */
function easterO(y) { const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7, mo = Math.floor((d + e + 114) / 31), dy = ((d + e + 114) % 31) + 1; const j = new Date(y, mo - 1, dy); j.setDate(j.getDate() + 13); return j; }
function nthDow(y, m, dow, n) { const d = new Date(y, m, 1); const off = (dow - d.getDay() + 7) % 7; return new Date(y, m, 1 + off + 7 * (n - 1)); }
/* Islamic dates from the phone's own Umm al-Qura calendar (Intl); the exact day can differ by one with local moon sighting */
let HFMT = null; try { HFMT = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric" }); if (!/\d/.test(HFMT.format(new Date()))) HFMT = null; } catch (e) { HFMT = null; }
function hijri(d) { if (!HFMT) return null; const p = HFMT.formatToParts(d); const g = t => +((p.find(x => x.type === t) || {}).value || 0); return { m: g("month"), d: g("day") }; }
function findHijri(y, hm, hd) { if (!HFMT) return null; const d = new Date(y, 0, 1); for (let i = 0; i < 366; i++) { const h = hijri(d); if (h && h.m === hm && h.d === hd) return new Date(d); d.setDate(d.getDate() + 1); } return null; }
function occDate(k, y) {
  switch (k) {
    case "christmas": return new Date(y, 11, 25); case "new-years-eve": return new Date(y, 11, 31); case "halloween": return new Date(y, 9, 31);
    case "valentines": return new Date(y, 1, 14); case "fourth-of-july": return new Date(y, 6, 4); case "coptic-christmas": return new Date(y, 0, 7);
    case "thanksgiving": return nthDow(y, 10, 4, 4); case "mothers-day": return nthDow(y, 4, 0, 2); case "fathers-day": return nthDow(y, 5, 0, 3);
    case "game-day": return nthDow(y, 1, 0, 2); case "easter": return easterW(y); case "coptic-easter": return easterO(y);
    case "ramadan": return findHijri(y, 9, 1); case "eid-al-fitr": return findHijri(y, 10, 1); case "eid-al-adha": return findHijri(y, 12, 10);
    default: return null;
  }
}
function nextOcc(k, from) { const f = new Date(from.getFullYear(), from.getMonth(), from.getDate()); for (let y = f.getFullYear(); y <= f.getFullYear() + 1; y++) { const d = occDate(k, y); if (d && d >= f) return d; } return null; }
function upcoming(from) { from = from || new Date(); return OCC.map(([k]) => ({ k, d: nextOcc(k, from) })).filter(x => x.d).sort((a, b) => a.d - b.d); }
const fmtD = d => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });

/* ============ 3. discovery state (survives opening a recipe, switching tabs and an automatic update) ============ */
const DS_KEY = "re-disc-v1";
let DS = { q: "", chips: [], f: { cu: "", course: "", mn: "", method: "", time: 0, pantry: "", occ: "", fav: false }, sort: "rel", lim: 30, scroll: 0, anchor: 0, kind: "search" };
try { const s = JSON.parse(sessionStorage.getItem(DS_KEY) || "null"); if (s && s.f) DS = Object.assign(DS, s, { f: Object.assign(DS.f, s.f) }); } catch (e) {}
function dsSave() { try { sessionStorage.setItem(DS_KEY, JSON.stringify(DS)); } catch (e) {} }
const activeFilters = () => Object.entries(DS.f).filter(([k, v]) => v && k !== "nu" && !(k === "time" && !+v)).length;

/* ============ 4. the result set ============ */
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, "'").replace(/\s+/g, " ").trim();
let SYNIDX = null;
function synIdx() { if (SYNIDX) return SYNIDX; SYNIDX = []; for (const [k, v] of Object.entries(DSYN)) { const lab = DTAG[k] ? DTAG[k][1].toLowerCase() : ""; const words = new Set(v.split(/ (?=[a-z])/).concat([lab])); /* phrases */ const ph = new Set([lab, ...v.match(/[a-z'0-9]+(?: [a-z'0-9]+)*/g)]); ph.forEach(p => p && SYNIDX.push([p, k])); } SYNIDX.sort((a, b) => b[0].length - a[0].length); return SYNIDX; }
/* split a query into tags it names ("christmas cookies" -> christmas + cookies) and the remaining words */
function parseQ(q) {
  let s = " " + norm(q).replace(/[^a-z0-9' ]/g, " ") + " "; const tags = [];
  for (const [p, k] of synIdx()) { const re = new RegExp(" " + p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " "); if (re.test(s)) { if (!tags.includes(k)) tags.push(k); s = s.replace(re, " "); } }
  const rest = s.replace(/\b(recipes?|ideas|for|the|a|an|and|to|make|some|easy|best|food|dishes|dish)\b/g, " ").replace(/\s+/g, " ").trim();
  return { tags, rest };
}
function fullPool() { return RECIPES; }
/* the library's "vegetarian" tag is only the absence of a known meat word; what is shown as vegetarian goes by contains.js */
const vegOk = (r, k) => k !== "vegetarian" && k !== "veg" || typeof HAS === "undefined" || HAS.isVeg(r);
/* a query that leaves something out ("gluten free cake", "vegan soup"): the other words are searched as always, then what
   contains it, or may contain it, is taken out and counted (contains.js). lead: a recipe with exactly this title comes first. */
function leaveOut(q, c, find) {
  const b = c.rest ? find(c.rest) : { list: fullPool().slice(), tags: [], tagOnly: true };
  const f = HAS.filter(b.list, c); let own = [], named = [];
  try { own = SEARCH.exact(q); if (c.rest) { const p = " " + SEARCH.norm(q) + " "; named = f.list.filter(r => p.length > 4 && (" " + SEARCH.norm(r.n) + " ").includes(p)); } } catch (e) {}
  const top = [...new Set(own.concat(named))], ids = new Set(top.map(r => r.id));
  return Object.assign({}, b, { list: top.concat(f.list.filter(r => !ids.has(r.id))), own: top, diet: { c, yes: f.yes, unknown: f.unknown, title: own.some(r => HAS.check(r, c)) } });
}
function baseResults(q) {
  const qq = norm(q);
  if (!qq) return { list: fullPool().slice(), tags: [] };
  const c = typeof HAS !== "undefined" ? HAS.parse(q) : null;
  if (c) return leaveOut(q, c, baseResults);
  const { tags, rest } = parseQ(qq);
  /* Stage 3c fix: a recipe whose whole title is the query is always in the results, first, whatever dish words or
     leave-out words the query also contains ("No-Bake Cheesecake", "Wheat-Free Baking Mix") */
  let own = []; try { own = SEARCH.exact ? SEARCH.exact(q) : []; } catch (e) { own = []; }
  const lead = L => { if (!own.length) return L; const ids = new Set(own.map(r => r.id)); return own.concat(L.filter(r => !ids.has(r.id))); };
  if (tags.length && !rest) { const L = fullPool().filter(r => tags.every(k => hasTag(r, k))); return { list: lead(L), tags, tagOnly: true, own }; }
  let L = [];
  try { const res = SEARCH.run(tags.length ? rest : q, "recipes", true); L = (res.recipes || []).map(x => x.e && x.e.r || x.r || x).filter(r => r && r.id != null); } catch (e) { L = []; }
  if (tags.length) { const L2 = L.filter(r => tags.every(k => hasTag(r, k))); if (L2.length) L = L2; }
  return { list: lead(L), tags };
}
let PSTAT = new WeakMap();
function pstat(r) { const s = stats(r); let v = PSTAT.get(s); /* kept exactly as long as the pantry count it is made from */ if (!v) { try { v = { have: s.have, tot: s.tot, buy: s.need, rec: s.rec.length, tier: s.tier, pct: s.pct }; } catch (e) { v = { have: 0, tot: (r.keys || []).length, buy: 99, tier: "almost", pct: 0 }; } PSTAT.set(s, v); } return v; }
function applyFilters(L, except) {
  const f = DS.f;
  return L.filter(r => {
    if (except !== "chips") for (const k of DS.chips) if (!hasTag(r, k) || !vegOk(r, k)) return false;
    if (f.cu && except !== "cu" && (r.cu || "") !== f.cu) return false;
    if (f.course && except !== "course" && !hasTag(r, f.course)) return false;
    if (f.mn && except !== "mn" && !((r.mn || []).includes(f.mn) && vegOk(r, f.mn))) return false;
    if (f.method && except !== "method" && !hasTag(r, f.method)) return false;
    if (f.occ && except !== "occ" && !hasTag(r, f.occ)) return false;
    if (+f.time && except !== "time" && !tFits(r, +f.time)) return false;
    if (f.fav && except !== "fav" && !isFav(r.id)) return false;
    if (f.nu && !r.isNew) return false;
    if (f.pantry && except !== "pantry") { const p = pstat(r); if (f.pantry === "ready" && p.tier !== "ready" && p.tier !== "subs") return false; if (f.pantry === "near" && p.buy > 2) return false; }
    return true;
  });
}
function sortL(L, base) {
  const s = DS.sort;
  if (s === "alpha") return L.slice().sort((a, b) => a.n.localeCompare(b.n));
  if (s === "quick") return L.slice().sort((a, b) => (a.t || 9999) - (b.t || 9999) || a.n.localeCompare(b.n));
  if (s === "fewest") return L.slice().sort((a, b) => (a.keys || []).length - (b.keys || []).length || a.n.localeCompare(b.n));
  if (s === "pantry") return L.slice().sort((a, b) => pstat(a).buy - pstat(b).buy || pstat(b).pct - pstat(a).pct || a.n.localeCompare(b.n));
  /* relevance: search order; for browsing (no words), photographed and favourite recipes first, then name */
  if (base && !base.tagOnly && norm(DS.q)) return L;
  const top = new Set(((base && base.own) || []).map(r => r.id));   /* a recipe whose whole title was typed stays first */
  return L.slice().sort((a, b) => (top.has(b.id) - top.has(a.id)) || (isFav(b.id) - isFav(a.id)) || ((!!realImg(b)) - (!!realImg(a))) || a.n.localeCompare(b.n));
}
let LAST = null;
function compute() {
  const base = baseResults(DS.q);
  const L = sortL(applyFilters(base.list), base);
  LAST = { base, L };
  return LAST;
}
/* contextual chips: only tags that actually split the current results, most useful first */
function chipList(base) {
  const pool = applyFilters(base.list, "chips").filter(r => DS.chips.every(k => hasTag(r, k) && vegOk(r, k)));
  const n = pool.length; if (!n) return [];
  const cnt = {}; for (const r of pool) for (const k of tagsOf(r)) { if (k === "__n" || !vegOk(r, k)) continue; cnt[k] = (cnt[k] || 0) + 1; }
  const named = new Set([...(base.tags || []), ...DS.chips, DS.f.occ, DS.f.course, DS.f.method].filter(Boolean));
  const courseOn = DS.chips.some(k => DTAG[k][0] === "course") || (base.tags || []).some(k => DTAG[k] && DTAG[k][0] === "course") || DS.f.course;
  /* with a holiday open and no course chosen yet, the courses come first (Christmas -> Desserts -> Cookies); otherwise the
     most specific groups lead: dish types and methods mixed by size, then courses that still split the list */
  const occFirst = !!DS.f.occ && !courseOn;
  const rank = k => { const f = DTAG[k][0]; if (f === "occasion") return 5; if (f === "course") return occFirst ? 0 : (courseOn ? 4 : 2); if (f === "style") return 2; return 1; };
  const bakedGoods = ((cnt.desserts || 0) + (cnt.breads || 0)) > n * 0.5;
  let C = Object.entries(cnt).filter(([k, c]) => !(bakedGoods && (k === "baked" || k === "nocook")) && DTAG[k] && !named.has(k) && c >= Math.min(2, n) && c < n * (DTAG[k][0] === "course" && !occFirst ? 0.8 : 0.97) && (DTAG[k][0] !== "occasion" || n < 60 || DS.f.occ) && !(k === "stirfried" && cnt.stirfry) && !(k === "vegetarian" && n > 40 && c > n * 0.6));
  C.sort((a, b) => rank(a[0]) - rank(b[0]) || b[1] - a[1]);
  return C.slice(0, 16).map(([k, c]) => [k, c]);
}

/* ============ 5. rendering ============ */
function thumb(r) { const u = realImg(r); return u ? `<img class="dt-img" src="${u}" alt="" loading="lazy" decoding="async" width="88" height="88">` : `<span class="dt-img dt-none" aria-hidden="true"></span>`; }
function avail(r) { const p = pstat(r); if (!p.tot) return ""; const cls = p.tier === "ready" || p.tier === "subs" ? "ok" : p.buy <= 2 ? "near" : ""; return `<span class="dt-av ${cls}">${p.tier === "ready" ? "Ready to cook" : p.tier === "subs" ? "Ready with a swap" : "Have " + p.have + " of " + p.tot}</span>`; }
const tmin = m => !m ? "" : fmtT(m);
function rcard(r) {
  const f = isFav(r.id);
  return `<div class="dt-card" data-a="dOpen" data-id="${r.id}" role="button" tabindex="0" aria-label="${esc(r.n)}">${thumb(r)}<div class="dt-b"><b class="dt-n">${esc(r.n)}</b><span class="dt-m">${esc(subOf(r))}${r.cu ? " · " + esc(r.cu) : ""}${r.t ? " · " + tShort(r) : ""}</span>${avail(r)}</div><button class="dt-h${f ? " on" : ""}" data-a="dFav" data-id="${r.id}" aria-pressed="${f}" aria-label="${f ? "Remove from favorites" : "Save to favorites"}">${ic("heart")}</button></div>`;
}
function opt(v, cur, label) { return `<option value="${esc(v)}"${String(cur) === String(v) ? " selected" : ""}>${esc(label)}</option>`; }
function filtersPanel(base) {
  const f = DS.f;
  const count = (key, val, test) => applyFilters(base.list, key).filter(test).length;
  const cus = {}; applyFilters(base.list, "cu").forEach(r => { if (r.cu) cus[r.cu] = (cus[r.cu] || 0) + 1; });
  const facet = (fac, key) => { const c = {}; applyFilters(base.list, key).forEach(r => tagsOf(r).forEach(k => { if (DTAG[k] && DTAG[k][0] === fac) c[k] = (c[k] || 0) + 1; })); return Object.entries(c).sort((a, b) => b[1] - a[1]); };
  const mns = {}; applyFilters(base.list, "mn").forEach(r => (r.mn || []).forEach(m => { if (vegOk(r, m)) mns[m] = (mns[m] || 0) + 1; }));
  return `<div class="dt-filt" id="dtFilt">
<label>Cuisine<select class="inp" data-ch="dF" data-k="cu">${opt("", f.cu, "Any cuisine")}${Object.entries(cus).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c, n]) => opt(c, f.cu, c + " (" + n + ")")).join("")}</select></label>
<label>Dish type<select class="inp" data-ch="dF" data-k="course">${opt("", f.course, "Any dish type")}${facet("course", "course").map(([k, n]) => opt(k, f.course, DTAG[k][1] + " (" + n + ")")).join("")}</select></label>
<label>Main ingredient<select class="inp" data-ch="dF" data-k="mn">${opt("", f.mn, "Any main ingredient")}${MAINS.filter(([k]) => mns[k]).map(([k, n]) => opt(k, f.mn, stripLab(n) + " (" + mns[k] + ")")).join("")}</select></label>
<label>Cooking method<select class="inp" data-ch="dF" data-k="method">${opt("", f.method, "Any method")}${facet("method", "method").map(([k, n]) => opt(k, f.method, DTAG[k][1] + " (" + n + ")")).join("")}</select></label>
<label>Cooking time<select class="inp" data-ch="dF" data-k="time">${opt(0, f.time, "Any time")}${[15, 30, 45, 60, 90].map(t => opt(t, f.time, t + " min or less (" + count("time", t, r => tFits(r, t)) + ")")).join("")}</select></label>
<label>Pantry<select class="inp" data-ch="dF" data-k="pantry">${opt("", f.pantry, "Any")}${opt("ready", f.pantry, "Ready to cook now")}${opt("near", f.pantry, "Missing 2 or fewer")}</select></label>
<label>Holiday or occasion<select class="inp" data-ch="dF" data-k="occ">${opt("", f.occ, "Any occasion")}${facet("occasion", "occ").map(([k, n]) => opt(k, f.occ, DTAG[k][1] + " (" + n + ")")).join("")}</select></label>
<label class="toggle" style="padding:0"><span class="sw"><input type="checkbox" data-ch="dFav" ${f.fav ? "checked" : ""}><span></span></span>Favorites only</label>
<div class="row g8" style="margin-top:6px"><button class="btn sm" data-a="dFiltClose">Show results</button><button class="link" data-a="dFiltReset">Clear filters</button></div></div>`;
}
const stripLab = s => String(s).replace(/^[^A-Za-z]+/, "");
let FOPEN = false;
function resultsHTML() {
  const { base, L } = compute();
  const chips = chipList(base);
  const n = L.length, shown = Math.min(n, DS.lim);
  const af = activeFilters();
  const occ = DS.f.occ;
  const selected = DS.chips.map(k => `<button class="chip on" data-a="dChip" data-k="${k}" aria-pressed="true">${esc(DTAG[k][1])} ✕</button>`).join("");
  const chipsH = chips.map(([k, c]) => `<button class="chip" data-a="dChip" data-k="${k}" aria-pressed="false">${esc(DTAG[k][1])} <span class="dt-c">${c}</span></button>`).join("");
  const head = DS.f.nu ? `<div class="dt-occh">New in ${esc(RELEASE)} <button class="link small" data-a="dNewOff">Show everything</button></div>` : occ ? `<div class="dt-occh">${esc(OCCN[occ] || "")}${(() => { const d = nextOcc(occ, new Date()); return d ? ` <small>${fmtD(d)}</small>` : ""; })()}</div>` : "";
  return `${head}${selected || chipsH ? `<div class="dt-chips" role="group" aria-label="Narrow the results">${selected}${chipsH}</div>` : ""}
<div class="dt-bar"><button class="btn sm ghost dt-fb" data-a="dFilt" aria-expanded="${FOPEN}">Filters${af ? ` <b class="dt-badge">${af}</b>` : ""}</button>
<label class="dt-sort"><span class="sr">Sort</span><select class="inp" data-ch="dSort" aria-label="Sort results">${opt("rel", DS.sort, "Most relevant")}${opt("alpha", DS.sort, "A to Z")}${opt("quick", DS.sort, "Quickest")}${opt("fewest", DS.sort, "Fewest ingredients")}${opt("pantry", DS.sort, "Best pantry match")}</select></label></div>
${FOPEN ? filtersPanel(base) : ""}
<p class="mut small dt-count" aria-live="polite">${n > shown ? `Showing ${shown} of ${n} recipes` : `${n} recipe${n === 1 ? "" : "s"}`}</p>${typeof HAS !== "undefined" ? HAS.line(base.diet, DS.q) : ""}
<div class="dt-list" id="dtList">${L.slice(0, shown).map(rcard).join("")}</div>
${n > shown ? `<button class="btn ghost full dt-more" data-a="dMore" id="dtMore">Load more recipes<small>${n - shown} more recipe${n - shown === 1 ? "" : "s"} available</small></button>` : ""}
${!n ? `<div class="empty">Nothing matches all of these. <button class="link" data-a="dFiltReset">Clear filters</button></div>` : ""}`;
}

/* ============ 6. the search sheet uses the new results ============ */
const _gHTML_d = gHTML;
gHTML = function (qs, filt) {
  if (gFilt !== "all") { gFilt = "all"; filt = "all"; }
  const h = _gHTML_d(qs, filt);
  const isQ = SEARCH.isQuery(qs);
  DS.q = qs || "";
  if (!isQ && !DS.f.occ && !DS.f.nu && !DS.chips.length && !activeFilters()) return h.replace('<h2 class="d-t">Search everything</h2>', '<h2 class="d-t">Find your next favorite</h2>').replace("<h3>Try</h3>", occStrip() + "<h3>Try</h3>");
  /* keep the non-recipe sections (chapters, pantry, plans, history, own recipes) and replace the recipe list */
  let out = h.replace('<h2 class="d-t">Search everything</h2>', '<h2 class="d-t">Find your next favorite</h2>');
  out = out.replace(/<h3>Recipes<\/h3>[\s\S]*?(?=<h3>|<p class="mut small">\* Dietary|<\/div>$)/, "");
  out = out.replace(/<p class="mut small" aria-live="polite">[^<]*<\/p>/, "");
  const res = `<section class="dt-res" id="dtRes">${resultsHTML()}</section>`;
  /* the old All / Recipes / Chapters… row is replaced by the recipe chips and Filters; chapter, pantry and plan matches stay below the recipes */
  const at = out.indexOf('<div class="row g8 wrap" style="margin:6px 0">');
  if (at >= 0) { const end = out.indexOf("</div>", at) + 6; const rest = out.slice(end).replace(/<\/div>$/, ""); out = out.slice(0, at) + res + (rest.trim() ? `<div class="dt-also">${rest}</div>` : "") + "</div>"; }
  else out = out.replace(/(data-ch="gq">)/, "$1" + res);
  return out;
};
function occStrip() {
  const up = upcoming().slice(0, 3);
  return `<h3>Holidays & occasions</h3><div class="dt-occs">${up.map(x => `<button class="chip" data-a="dOcc" data-k="${x.k}">${esc(OCCN[x.k])} <span class="dt-c">${fmtD(x.d)}</span></button>`).join("")}<button class="chip" data-a="occAll">All occasions</button></div>`;
}
function refreshRes(keepScroll) {
  const box = $("#dtRes");
  if (!box || sheetKind !== "search") { if (sheetKind === "search") { const v = DS.q; sheet(gHTML(v, gFilt), "search"); const i = $("#gq"); if (i) i.value = v; } return; }
  const sc = $("#sheet").scrollTop; box.innerHTML = resultsHTML(); if (keepScroll) $("#sheet").scrollTop = sc; dsSave(); watchMore();
}
A.dChip = el => { const k = el.dataset.k; const i = DS.chips.indexOf(k); if (i >= 0) DS.chips.splice(i, 1); else DS.chips.push(k); DS.lim = 30; refreshRes(true); };
A.dFilt = () => { FOPEN = !FOPEN; refreshRes(true); };
A.dFiltClose = () => { FOPEN = false; refreshRes(true); const l = $("#dtRes"); if (l) l.scrollIntoView({ block: "start" }); };
A.dFiltReset = () => { DS.f = { cu: "", course: "", mn: "", method: "", time: 0, pantry: "", occ: "", fav: false, nu: false }; DS.chips = []; DS.lim = 30; refreshRes(true); };
A.dNewOff = () => { DS.f.nu = false; DS.lim = 30; refreshRes(true); };
A.dMore = () => {
  const list = $("#dtList"); if (!list || !LAST) { DS.lim += 30; refreshRes(true); return; }
  const have = list.querySelectorAll(".dt-card").length, n = LAST.L.length, add = LAST.L.slice(have, have + 30);
  list.insertAdjacentHTML("beforeend", add.map(rcard).join("")); DS.lim = have + add.length; dsSave();
  const shown = DS.lim, c = document.querySelector("#dtRes .dt-count"); if (c) c.textContent = n > shown ? `Showing ${shown} of ${n} recipes` : `${n} recipe${n === 1 ? "" : "s"}`;
  const m = $("#dtMore"); if (m) { if (n > shown) m.innerHTML = `Load more recipes<small>${n - shown} more recipe${n - shown === 1 ? "" : "s"} available</small>`; else m.remove(); }
  watchMore();
};
A.dFav = el => { const id = +el.dataset.id; if (A.fav) A.fav(el); else { const i = S.fav.indexOf(id); if (i >= 0) S.fav.splice(i, 1); else S.fav.push(id); save(); } const on = isFav(id); document.querySelectorAll(`.dt-h[data-id="${id}"]`).forEach(b => { b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", on ? "Remove from favorites" : "Save to favorites"); }); };
A.dOcc = el => { DS.f.occ = el.dataset.k; DS.chips = []; DS.lim = 30; DS.q = ""; gQ = ""; openDisc(); };
document.addEventListener("change", e => {
  const el = e.target; if (!el || !el.dataset) return;
  if (el.dataset.ch === "dF") { const k = el.dataset.k; DS.f[k] = k === "time" ? +el.value : el.value; DS.lim = 30; refreshRes(true); }
  else if (el.dataset.ch === "dFav") { DS.f.fav = el.checked; DS.lim = 30; refreshRes(true); }
  else if (el.dataset.ch === "dSort") { DS.sort = el.value; DS.lim = 30; refreshRes(true); }
});
/* load the next results automatically when the end of the list scrolls into view */
let IO = null;
function watchMore() { try { if (IO) IO.disconnect(); const m = $("#dtMore"); if (!m || !("IntersectionObserver" in window)) return; IO = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting) && $("#dtMore")) { IO.disconnect(); A.dMore(); } }, { root: $("#sheet"), rootMargin: "600px 0px" }); IO.observe(m); } catch (e) {} }
/* the search box: a new query resets the narrowing chips and the list length, not the filters */
document.addEventListener("input", e => { if (e.target && e.target.id === "gq") { const v = e.target.value; if (norm(v) !== norm(DS.q)) { DS.chips = []; DS.lim = 30; } DS.q = v; dsSave(); setTimeout(watchMore, 300); } }, true);
/* open the discovery sheet in its saved state */
function openDisc() { const v = DS.q; gQ = v; sheet(gHTML(v, gFilt), "search"); const i = $("#gq"); if (i) i.value = v; $("#sheet").scrollTop = 0; dsSave(); watchMore(); }
/* the search button reopens the last search exactly where it was */
const _gSearch_d = A.gSearch;
A.gSearch = () => { if (norm(DS.q) || DS.f.occ || DS.f.nu || DS.chips.length || activeFilters()) { openDisc(); restoreScroll(DS.scroll, DS.anchor); } else { _gSearch_d(); watchMore(); } };

/* ============ 7. "where you left off": a stack of sheets under the open recipe ============ */
const STACK = [];
let RESTORING = false;
function snapSheet() {
  const sh = $("#sheet"); const k = sheetKind; if (!k || k === "detail") return null;
  const snap = { kind: k, scroll: sh ? sh.scrollTop : 0 };
  if (k === "search") { const i = $("#gq"); DS.q = i ? i.value : DS.q; DS.scroll = snap.scroll; dsSave(); }
  else snap.html = $("#sheetIn").innerHTML;
  return snap;
}
function restoreScroll(y, anchor) {
  const sh = $("#sheet"); if (!sh) return;
  const go = () => {
    /* if the list needs more rows to reach the old position, they are already rendered (DS.lim is kept) */
    sh.scrollTop = y;
    const card = anchor && sh.querySelector(`[data-a="dOpen"][data-id="${anchor}"], [data-a="gOpen"][data-id="${anchor}"], [data-a="open"][data-id="${anchor}"]`);
    if (card) { const b = card.getBoundingClientRect(), v = sh.getBoundingClientRect(); if (b.top < v.top + 40 || b.bottom > v.bottom) card.scrollIntoView({ block: "center" }); card.classList.add("dt-last"); setTimeout(() => card.classList.remove("dt-last"), 1600); }
  };
  go(); requestAnimationFrame(go); setTimeout(go, 120);
}
function popSheet() {
  const s = STACK.pop(); if (!s) return false;
  RESTORING = true;
  try {
    if (s.kind === "search") { const v = DS.q; gQ = v; sheet(gHTML(v, gFilt), "search"); const i = $("#gq"); if (i) i.value = v; watchMore(); restoreScroll(s.scroll, s.anchor); }
    else { sheet(s.html, s.kind); if (s.kind === "occasions") $("#sheetIn").innerHTML = occHTML(); restoreScroll(s.scroll, s.anchor); }
  } finally { RESTORING = false; }
  if (typeof fromSearch !== "undefined") fromSearch = false;
  return true;
}
const _openDetail_d = openDetail;
openDetail = function (id) {
  const open = $("#shw") && $("#shw").classList.contains("open");
  if (open && sheetKind && sheetKind !== "detail") { const s = snapSheet(); if (s) { s.anchor = +id; if (s.kind === "search") DS.anchor = +id; dsSave(); STACK.push(s); if (STACK.length > 8) STACK.shift(); } }
  else if (!open) { STACK.length = 0; PAGE_ANCHOR = { tab, y: window.scrollY, id: +id }; }
  if (typeof fromSearch !== "undefined") fromSearch = !!(STACK.length && STACK[STACK.length - 1].kind === "search");
  const r = _openDetail_d.apply(this, arguments);
  if (STACK.length && fromSearch === false) { /* a back bar for the other lists */ const top = STACK[STACK.length - 1]; const lab = top.kind === "occasions" ? "Back to occasions" : top.kind === "pmake" || /pantry/.test(top.kind) ? "Back to the list" : "Back"; const bar = document.createElement("button"); bar.className = "backres"; bar.dataset.a = "gBack"; bar.innerHTML = ic("up") + "<span>" + esc(lab) + "</span>"; const host = $("#sheetIn"); if (host && !host.querySelector(".backres")) host.prepend(bar); }
  return r;
};
let PAGE_ANCHOR = null;
/* Close and Back both return to the list the recipe was opened from */
A.gBack = () => { if (!popSheet()) A.closeSheet(); };
const _closeA_d = A.closeSheet;
A.closeSheet = (el, e) => { if (sheetKind === "detail" && STACK.length) { popSheet(); return; } STACK.length = 0; const pa = PAGE_ANCHOR; PAGE_ANCHOR = null; const r = _closeA_d ? _closeA_d(el, e) : closeSheet(); if (pa && pa.tab === tab && !$("#book").classList.contains("open")) { window.scrollTo(0, pa.y); requestAnimationFrame(() => window.scrollTo(0, pa.y)); const c = document.querySelector(`#view [data-a="open"][data-id="${pa.id}"]`); if (c) { const b = c.getBoundingClientRect(); if (b.bottom < 60 || b.top > innerHeight - 80) c.scrollIntoView({ block: "center" }); const card = c.closest(".rc") || c; card.classList.add("dt-last"); setTimeout(() => card.classList.remove("dt-last"), 1600); } } return r; };
/* any other sheet opened over the recipe (plan, timers, settings…) ends the trail, so Close never jumps somewhere unexpected */
const _sheet_d = sheet;
sheet = function (html, kind) { if (!RESTORING && kind !== "detail" && STACK.length && sheetKind === "detail") STACK.length = 0; return _sheet_d.apply(this, arguments); };
A.dOpen = el => { openDetail(+el.dataset.id); };

/* the list pages (Menu, Favorites, Pantry, Selected) keep their scroll position when you switch tabs and come back */
const TABY = {};
const _go_d = go;
go = function (t) { if (t !== tab) TABY[tab] = window.scrollY; const back = t !== tab && ["recipes", "favorites", "pantry", "selected"].includes(t) && TABY[t] != null; const r = _go_d.apply(this, arguments); if (back) { const y = TABY[t]; window.scrollTo(0, y); requestAnimationFrame(() => window.scrollTo(0, y)); } return r; };

/* ============ 8. Holidays & Occasions ============ */
function occCount(k) { let n = 0; for (const r of RECIPES) if (hasTag(r, k)) n++; return n; }
function occCover(k) { let best = null; for (const r of RECIPES) if (hasTag(r, k) && realImg(r)) { if (!best || (isFav(r.id) && !isFav(best.id))) best = r; if (isFav(r.id)) break; } return best; }
let OCC_CACHE = null;
function occHTML() {
  if (!OCC_CACHE) OCC_CACHE = OCC.map(([k, n]) => ({ k, n, c: occCount(k), cov: occCover(k) }));
  const up = upcoming(); const when = Object.fromEntries(up.map(x => [x.k, x.d]));
  const ord = OCC_CACHE.slice().sort((a, b) => (when[a.k] ? 0 : 1) - (when[b.k] ? 0 : 1) || (when[a.k] && when[b.k] ? when[a.k] - when[b.k] : 0));
  return `<div class="d-body" style="padding-top:22px"><h2 class="d-t">Holidays & occasions</h2><p class="mut small">Soonest first. Movable dates such as Easter, Coptic Easter, Thanksgiving, Ramadan and the Eids are calculated for each year; Islamic dates follow the Umm al-Qura calendar and can differ by a day where the moon is sighted locally.</p>
<div class="dt-occgrid">${ord.map(o => `<button class="dt-occ" data-a="dOcc" data-k="${o.k}">${o.cov ? `<img src="${realImg(o.cov)}" alt="" loading="lazy" decoding="async">` : `<span class="dt-none"></span>`}<b>${esc(o.n)}</b><small>${o.c} recipe${o.c === 1 ? "" : "s"}${when[o.k] ? " · " + fmtD(when[o.k]) : ""}</small></button>`).join("")}</div></div>`;
}
A.occAll = () => { sheet(occHTML(), "occasions"); $("#sheet").scrollTop = 0; };

/* ============ 9. Home: a seasonal collection for the next holiday ============ */
function seasonal() {
  const today = new Date(); const up = upcoming(today).filter(x => (x.d - today) / 864e5 <= 60);
  const m = today.getMonth(); let k = up.length ? up[0].k : (m >= 5 && m <= 7 ? "summer-bbq" : "family-gatherings");
  const d = up.length ? up[0].d : null;
  const L = RECIPES.filter(r => hasTag(r, k) && realImg(r));
  const day = Math.floor(Date.now() / 864e5);
  /* a balanced handful: one or two from each course, rotating daily */
  const by = {}; L.forEach(r => { const c = ["mains", "desserts", "sides", "appetizers", "breads", "breakfast", "drinks", "soups", "salads"].find(x => hasTag(r, x)) || "other"; (by[c] = by[c] || []).push(r); });
  const pick = []; const keys = Object.keys(by); let i = 0; while (pick.length < 10 && keys.some(c => by[c].length)) { const c = keys[i++ % keys.length]; const a = by[c]; if (a.length) pick.push(a.splice((day + i * 7) % a.length, 1)[0]); }
  if (!pick.length) return "";
  const days = d ? Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5) : null;
  const sub = d ? (days === 0 ? "Today" : days === 1 ? "Tomorrow" : fmtD(d) + " · in " + days + " days") : "This season";
  return `<section class="dt-season" aria-label="Seasonal collection"><div class="h2 sb"><span>${esc(OCCN[k])} <small class="mut">${sub}</small></span><button class="link" data-a="dOcc" data-k="${k}">See all</button></div>
<div class="strip">${pick.map(card).join("")}</div><button class="btn ghost full" data-a="occAll" style="margin-top:6px">Browse every holiday & occasion</button></section>`;
}
const _vHome_d = V.home;
V.home = function () { const h = _vHome_d(); let s = ""; try { s = seasonal(); } catch (e) { s = ""; } if (!s) return h; const at = h.indexOf('<div class="h2 sb">Tonight, keep it easy'); return at >= 0 ? h.slice(0, at) + s + h.slice(at) : h + s; };

/* ============ 10. automatic updates ============
   The service worker downloads and checks the whole new version in the background (see sw.js). When it has taken over,
   the page reloads itself at a safe moment only: never during Cook mode, a running timer, an open form or while typing.
   Before reloading, where you are (tab, scroll, the open search and the open recipe) is saved and restored afterwards. */
const UPD = { pending: false, checking: 0, last: 0 };
const UPD_STATE = "re-upd-state";
function busy() {
  try {
    if (typeof ck !== "undefined" && ck) return "cooking";
    if (document.querySelector("#ckw.open, .ck.open, #cook.open")) return "cooking";
    if (typeof S !== "undefined" && Array.isArray(S.timers) && S.timers.some(t => t && !t.done && t.end && t.end > Date.now())) return "timer";
    if (typeof TIMERS !== "undefined" && Array.isArray(TIMERS) && TIMERS.some(t => t && t.end > Date.now() && !t.done)) return "timer";
    const a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.id !== "gq") return "typing";
    const sheetOpen = $("#shw") && $("#shw").classList.contains("open");
    if (sheetOpen && sheetKind && !["detail", "search", "occasions", "settings", "toc"].includes(sheetKind)) return "form";
    if (sheetOpen && document.querySelector("#sheetIn form, #sheetIn textarea")) return "form";
  } catch (e) {}
  return "";
}
function saveUiState() {
  const s = { tab, y: window.scrollY, sheet: sheetKind, det: sheetKind === "detail" && typeof det !== "undefined" && det ? det.id : 0, stack: STACK.map(x => ({ kind: x.kind, scroll: x.scroll, anchor: x.anchor })).filter(x => x.kind === "search"), sy: $("#sheet") ? $("#sheet").scrollTop : 0, F: typeof F !== "undefined" ? F : null };
  try { sessionStorage.setItem(UPD_STATE, JSON.stringify(s)); localStorage.setItem(UPD_STATE, JSON.stringify(s)); } catch (e) {}
}
function restoreUiState() {
  let s = null; try { s = JSON.parse(sessionStorage.getItem(UPD_STATE) || localStorage.getItem(UPD_STATE) || "null"); sessionStorage.removeItem(UPD_STATE); localStorage.removeItem(UPD_STATE); } catch (e) {}
  if (!s) return false;
  try {
    if (s.F && typeof F !== "undefined") Object.assign(F, s.F);
    if (s.tab && V[s.tab]) go(s.tab);
    window.scrollTo(0, s.y || 0); requestAnimationFrame(() => window.scrollTo(0, s.y || 0));
    if (s.stack && s.stack.length) { openDisc(); const top = s.stack[s.stack.length - 1]; if (s.det) { STACK.push({ kind: "search", scroll: top.scroll, anchor: top.anchor }); _openDetail_d(s.det); fromSearch = true; } else restoreScroll(top.scroll, top.anchor); }
    else if (s.sheet === "search") { openDisc(); restoreScroll(s.sy, DS.anchor); }
    else if (s.det && RID[s.det]) { _openDetail_d(s.det); $("#sheet").scrollTop = s.sy || 0; }
  } catch (e) {}
  return true;
}
function applyUpdate(why) {
  if (!UPD.pending) return;
  if (busy()) return; /* try again at the next safe moment */
  UPD.pending = false; saveUiState();
  try { sessionStorage.setItem("re-upd-done", "1"); } catch (e) {}
  location.reload();
}
async function checkUpdate() {
  if (!("serviceWorker" in navigator) || !navigator.onLine) return;
  const now = Date.now(); if (now - UPD.last < 60000) return; UPD.last = now;
  try { const reg = await navigator.serviceWorker.getRegistration(); if (reg) await reg.update(); } catch (e) {}
}
if ("serviceWorker" in navigator) {
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    /* the first controller after a fresh install is not an update */
    if (!had) { had = true; return; }
    UPD.pending = true;
    if (document.visibilityState === "hidden") applyUpdate("hidden");
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") applyUpdate("hidden"); else { applyUpdate("visible"); checkUpdate(); } });
  window.addEventListener("online", () => checkUpdate());
  setInterval(() => { if (document.visibilityState === "visible") { checkUpdate(); applyUpdate("idle"); } }, 30 * 60000);
  /* safe moments while the app is open: right after launch before anything was touched, or after a minute without
     any tap or typing (never while cooking, a timer runs, a form is open or text is being typed) */
  const T0 = Date.now(); let lastInput = 0;
  ["pointerdown", "keydown", "touchstart", "scroll"].forEach(ev => window.addEventListener(ev, () => { lastInput = Date.now(); }, { capture: true, passive: true }));
  setInterval(() => { if (!UPD.pending || document.visibilityState !== "visible") return; if (!lastInput && Date.now() - T0 < 15000) applyUpdate("launch"); else if (lastInput && Date.now() - lastInput > 60000) applyUpdate("idle"); else if (!lastInput && Date.now() - T0 > 60000) applyUpdate("idle"); }, 2000);
  window.addEventListener("load", () => setTimeout(checkUpdate, 4000));
}
(() => { let done = false; try { done = !!sessionStorage.getItem("re-upd-done"); sessionStorage.removeItem("re-upd-done"); } catch (e) {} if (done) { setTimeout(() => { restoreUiState(); toast("Updated"); }, 300); } })();
/* the older "a newer version is ready… Settings" nag is no longer needed: updates install themselves */
try { sessionStorage.setItem("upd", "1"); } catch (e) {}


/* ============ 11. What's new (once per installed release) and Settings ============ */
const vnum = v => String(v || "0").replace(/^v/, "").split(".").map(n => +n || 0);
const vcmp = (a, b) => { const x = vnum(a), y = vnum(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
const NEWCOUNT = () => RECIPES.filter(r => r.isNew).length;
const noteText = t => String(t).replace("@NEWCOUNT@", NEWCOUNT());
/* the popup announces only releases made for it (popup !== false); older releases live in the Settings history only */
function notesSince(seen) { const cur = typeof RELEASE !== "undefined" ? RELEASE : "0"; return (typeof RELEASE_NOTES !== "undefined" ? RELEASE_NOTES : []).filter(n => n.popup !== false && vcmp(n.v, seen || "0") > 0 && vcmp(n.v, cur) <= 0); }
function wnItems(list) { return list.map(n => `${list.length > 1 ? `<p class="wn-v">Version ${esc(n.v)} · ${esc(fmtLong(n.date))}</p>` : ""}${n.items.map(([i, t, d]) => `<div class="wn-it">${ic(i)}<div><b>${esc(t)}</b><p>${esc(noteText(d))}</p></div></div>`).join("")}`).join(""); }
const fmtLong = d => { try { return new Date(d + "T12:00:00").toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }); } catch (e) { return d; } };
/* a release can carry one combined announcement (`announce`) covering every release after `since`. The newest unseen
   release that has one is used when it covers every older unseen release; anything newer than it is shown above it, so
   people always get one popup, never two in a row. */
function wnAnnounce(list) { const k = list.findIndex(n => n.announce); if (k < 0) return null; const an = list[k].announce; return list.slice(k).every(n => vcmp(n.v, an.since) > 0) ? an : null; }
function wnParts(list) { const k = list.findIndex(n => n.announce); const an = wnAnnounce(list); return an ? { an, base: list[k], newer: list.slice(0, k) } : { an: null, base: null, newer: list }; }
const WN_LATER = "re-wn-later";
const exploreLabel = x => x === "new" ? "Explore the new recipes" : x === "history" ? "See the full update history" : x === "occasions" ? "Browse holidays & occasions" : "Explore what's new";
/* v5.24.2: every announcement ends in a sticky footer: "Got it — Don't show again" acknowledges this release for good
   (S.seenRelease, kept through restarts, offline use, backups and updates); "Remind me later" and the X only hide it until
   the app is next opened (sessionStorage). A newer release needs its own acknowledgement. */
function wnShow(list) {
  if (!list.length || document.getElementById("wnW")) return;
  const { an, base, newer } = wnParts(list), top = list[0];
  const one = n => `${newer.length > 1 || an ? `<h3 class="wn-h">Version ${esc(n.v)} · ${esc(fmtLong(n.date))}</h3>` : ""}${n.items.map(([i, t, d]) => `<div class="wn-it">${ic(i)}<div><b>${esc(t)}</b><p>${esc(noteText(d))}</p></div></div>`).join("")}`;
  const anHTML = an ? `${newer.length ? `<h3 class="wn-h wn-big">Everything since version ${esc(an.since)}</h3>` : ""}${an.sections.map(([h, its]) => `<h3 class="wn-h">${esc(h)}</h3>${its.map(([i, t, d]) => `<div class="wn-it${d ? "" : " wn-one"}">${ic(i)}<div><b>${esc(noteText(t))}</b>${d ? `<p>${esc(noteText(d))}</p>` : ""}</div></div>`).join("")}`).join("")}` : "";
  const ex = (an ? base.explore && "new" : "") || (list.find(n => n.explore) || {}).explore || "";
  const w = document.createElement("div"); w.className = "wn-w"; w.id = "wnW";
  w.innerHTML = `<div class="wn" role="dialog" aria-modal="true" aria-labelledby="wnT"><div class="wn-top"><b id="wnT">${esc(an ? an.title : "What's New in Rose's EATS")}</b><button class="wn-x" data-a="wnLater" aria-label="Close for now (remind me later)">${ic("x")}</button></div>
<div class="wn-body"><p class="wn-v">Version ${esc(top.v)} · ${esc(fmtLong(top.date))}${an ? ` · everything since version ${esc(an.since)}` : list.length > 1 ? ` · includes ${list.length} updates` : ""}</p>${newer.map(one).join("")}${anHTML}${ex ? `<p class="wn-more"><button class="link" data-a="wnExplore" data-x="${esc(ex)}">${esc(exploreLabel(ex))}</button></p>` : ""}</div>
<div class="wn-act"><button class="btn gold full" data-a="wnAck">Got it — Don't show again</button><button class="btn ghost full" data-a="wnLater">Remind me later</button><p class="wn-note">You can always revisit updates in Settings → What's New.</p></div></div>`;
  document.body.appendChild(w);
  setTimeout(() => { const b = w.querySelector(".wn-act .btn"); if (b) b.focus({ preventScroll: true }); }, 50);
}
function wnAck() { const w = document.getElementById("wnW"); if (w) w.remove(); S.seenRelease = typeof RELEASE !== "undefined" ? RELEASE : S.seenRelease; save(); try { sessionStorage.removeItem(WN_LATER); } catch (e) {} }
function wnLater() { const w = document.getElementById("wnW"); if (w) w.remove(); try { sessionStorage.setItem(WN_LATER, typeof RELEASE !== "undefined" ? RELEASE : ""); } catch (e) {} }
A.wnAck = () => wnAck();
A.wnLater = () => wnLater();
A.wnClose = () => wnLater();
A.wnExplore = el => { const x = el.dataset.x; wnLater(); /* only "Got it" acknowledges for good */ if (x === "new") { DS.q = ""; DS.chips = []; DS.f = { cu: "", course: "", mn: "", method: "", time: 0, pantry: "", occ: "", fav: false, nu: true }; DS.lim = 30; openDisc(); } else if (x === "occasions") A.occAll(); else if (x === "search") A.gSearch(); else if (x === "history") A.relHist(); };
/* Settings → What's New — Update History: every announcement in RELEASE_NOTES, newest first. Read-only: it never changes
   S.seenRelease, so it can't bring back a popup that was closed. Ships in the precache, so it works offline. */
const UH_KIND = [["new", "New features"], ["recipes", "Recipes"], ["photos", "Photos"], ["better", "Improvements"], ["fixed", "Fixes"]];
function histList() { const cur = typeof RELEASE !== "undefined" ? RELEASE : "0"; return (typeof RELEASE_NOTES !== "undefined" ? RELEASE_NOTES : []).filter(n => vcmp(n.v, cur) <= 0).slice().sort((a, b) => vcmp(b.v, a.v) || String(b.date).localeCompare(String(a.date))); }
function histHTML() {
  const L = histList();
  const one = (n, i) => {
    const by = UH_KIND.map(([k, lab]) => [lab, n.items.filter(it => (it[3] || "new") === k)]).filter(([, a]) => a.length);
    const body = by.map(([lab, a]) => `<p class="uh-k">${esc(lab)}</p>${a.map(([ico, t, d]) => `<div class="wn-it">${ic(ico)}<div><b>${esc(t)}</b><p>${esc(noteText(d))}</p></div></div>`).join("")}`).join("");
    return `<details class="uh-r"${i === 0 ? " open" : ""}><summary><span class="uh-h"><span class="uh-l1"><b>Version ${esc(n.v)}</b>${i === 0 ? `<span class="uh-badge">Latest Update</span>` : ""}</span><span class="uh-d">${esc(fmtLong(n.date))}</span>${n.title ? `<span class="uh-t">${esc(n.title)}</span>` : ""}</span></summary><div class="uh-b">${body}</div></details>`;
  };
  return `<section class="uh" id="uhist" aria-labelledby="uhT"><h3 id="uhT">What's New — Update History</h3><p class="mut small">Every release, newest first. Tap a release to open or close it. Updates install by themselves; this list is just for reading.</p>${L.map(one).join("")}</section>`;
}
A.relHist = () => { if (sheetKind !== "settings" || !document.getElementById("uhist")) settings(); setTimeout(() => { const e = document.getElementById("uhist"); if (e) e.scrollIntoView({ block: "start" }); }, 250); };
function wnMaybe() {
  if (typeof S === "undefined" || document.getElementById("wnW")) return false;
  { const g = document.getElementById("gate"); if (g) { const cs = getComputedStyle(g); if (cs.display !== "none" && cs.visibility !== "hidden") return false; } } /* wait for the passcode */
  if (busy() || ($("#shw") && $("#shw").classList.contains("open") && sheetKind !== "search")) return false;
  if (S.seenRelease && vcmp(S.seenRelease, typeof RELEASE !== "undefined" ? RELEASE : "0") >= 0) return true;
  try { if (sessionStorage.getItem(WN_LATER) === RELEASE) return true; } catch (e) {} /* "Remind me later": not again until the app is next opened */
  const list = notesSince(S.seenRelease); if (!list.length) { S.seenRelease = RELEASE; save(); return true; }
  wnShow(list, false); return true;
}
/* not in the isolated test copy (?testenv=1): tests call wnMaybe/wnShow themselves so the popup never covers a screen under test */
if (!(typeof TESTENV !== "undefined" && TESTENV)) (() => { let n = 0; const t = setInterval(() => { if (wnMaybe() || ++n > 900) clearInterval(t); }, 1500); })();
/* Settings: the manual update controls are gone (updates install themselves); a quiet version line and release history stay */
const _settings_d = settings;
settings = function () {
  const r = _settings_d.apply(this, arguments);
  const box = document.querySelector("#sheetIn .verbox");
  if (box) box.outerHTML = `<section class="verbox" aria-label="App version" style="border:0;padding:6px 0;text-align:center"><div class="mut small">Rose's EATS ${esc(RELEASE)} · ${RECIPES.length} recipes · updates install automatically</div></section>${histHTML()}`;
  return r;
};

/* restoring a backup keeps this phone's "already seen" release, so an old backup never brings back an announcement */
if (typeof cleanImport === "function") { const _ci_d = cleanImport; cleanImport = function () { const n = _ci_d.apply(this, arguments); if (n && typeof n === "object") { const a = S.seenRelease || "", b = n.seenRelease || ""; n.seenRelease = vcmp(a, b) >= 0 ? a : b; } return n; }; }

/* cook notes from the source check of the v5.24 desserts appear with the other recipe notes */
/* v5.24 desserts the consistency audit flagged, each checked against its source: the step uses part of a larger amount or
   the second listing of an ingredient (dough honey vs syrup honey, filling water, "cinnamon sugar"), so nothing is wrong */
if (typeof AUDITFIX !== "undefined") [220125, 220185, 220229, 220074, 220190, 220039, 220079, 220080].forEach(k => { if (!AUDITFIX[k]) AUDITFIX[k] = { ok: 1, reviewed: "v5.24 source check" }; });
if (typeof LIB3_NOTE !== "undefined" && typeof AUDITFIX !== "undefined") for (const [k, n] of Object.entries(LIB3_NOTE)) if (!AUDITFIX[k]) AUDITFIX[k] = { ok: 1, note: n };
/* expose for tests */
window.DISC = { wnMaybe, wnShow, wnAnnounce, wnAck, wnLater, WN_LATER, notesSince, histList, histHTML, vcmp, classify, tagsOf, hasTag, subOf, DTAG, OCC, occDate, nextOcc, upcoming, easterW, easterO, parseQ, compute: () => compute(), DS: () => DS, STACK, busy, applyUpdate, UPD, seasonal, chipList: () => chipList(compute().base) };
/* Home was drawn before this file loaded: draw it again so the seasonal collection appears */
try { if (typeof tab !== "undefined" && tab === "home" && !(typeof ck !== "undefined" && ck)) render(true); } catch (e) {}
