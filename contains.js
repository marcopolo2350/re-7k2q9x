/* Rose's EATS: does a recipe contain something? One place that answers it, for the search, the "Leave out" choices,
   "What can I cook right now?" and your own recipes.

   HAS.contains(recipe, "gluten") -> "yes" | "no" | "unknown"
     yes      an ingredient line, a note or a step names it, or names a product that is made with it
     no       nothing in the recipe's text names it. It is not an allergy check: brands, traces and shared equipment are not known.
     unknown  a product whose contents vary, a serving suggestion, a line nobody can read, or only the title names it
   Only "no" may be shown to someone who asked to leave the thing out. "unknown" is left out too, and counted on the screen.

   Where the answers come from:
     gluten, dairy, eggs, nuts    the code of each recipe in tools/classify/classes.js (rules: tools/classify/diet.py), or, for
                                  a recipe you typed in, the same rules run by own.js
     meat, fish, vegetarian...    the protein rows of the same table
     anything else ("no onion")   the words of the ingredient lines, their notes and the steps, read here
   Load after tools/classify/own.js and before rfilters.js. Other files call it when they run, not when they load. */
"use strict";
const HAS = (function () {
  /* The diet choices offered in "What can I cook right now?". Take one out of this list and its button is gone.
     A choice belongs here only while an independent check finds no recipe shown that contains the thing. */
  const TONIGHT_DIETS = ["veg", "dairyfree", "glutenfree"];

  const AR = () => typeof LANG !== "undefined" && LANG.cur() === "ar";
  const T = (en, ar) => AR() ? ar : en;
  const plain = s => { s = String(s == null ? "" : s).toLowerCase(); return /[^\x00-\x7f]/.test(s) ? s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’`]/g, "'") : s; };
  const W = src => new RegExp("\\b(?:" + src + ")\\b");
  const eng = () => (typeof RF !== "undefined" ? RF.eng() : null);
  /* the original steps, also when a recipe's steps are hidden until reviewed: hiding them must not hide an ingredient */
  const STEPS = r => r.stHeld || r.st || [];
  const line = g => Array.isArray(g) ? g : [g.q, g.u, g.item, g.note];

  /* ---------- 1. the things a person can leave out ---------- */
  /* a: a class of the table. g: protein groups. y: words that say it is there; x: phrases to take out first; m: products that may hold it;
     c: the class it belongs to (a recipe that may contain the class may contain this). */
  const PLANT = "peanut|groundnut|almond|cashew|hazelnut|walnut|pecan|pistachio|nut|seed|sunflower(?: seed)?|sesame|cocoa|cacao|coconut|apple|pumpkin|soy|soya|oat|rice|hemp|vegan|plant(?:[- ]based)?|dairy[- ]free|non[- ]?dairy|tiger ?nut|shea";
  const THINGS = {
    gluten: { a: "gluten", en: "gluten", ar: "الغلوتين" }, dairy: { a: "dairy", en: "dairy", ar: "الألبان" }, eggs: { a: "eggs", en: "eggs", ar: "البيض" }, nuts: { a: "nuts", en: "nuts", ar: "المكسرات" },
    wheat: { a: "gluten", en: "wheat and other gluten", ar: "القمح والغلوتين" }, milk: { a: "dairy", en: "milk and other dairy", ar: "الحليب والألبان" },
    meat: { g: ["chicken", "turkey", "duck & other poultry", "beef", "pork", "lamb & goat", "game & other meat", "unspecified meat"], en: "meat or poultry", ar: "اللحوم والدواجن" },
    poultry: { g: ["chicken", "turkey", "duck & other poultry"], en: "poultry", ar: "الدواجن" }, chicken: { g: ["chicken"], en: "chicken", ar: "الدجاج" }, turkey: { g: ["turkey"], en: "turkey", ar: "الديك الرومي" },
    duck: { g: ["duck & other poultry"], en: "duck or other poultry", ar: "البط والطيور الأخرى" }, beef: { g: ["beef"], en: "beef", ar: "اللحم البقري" }, pork: { g: ["pork"], en: "pork", ar: "لحم الخنزير" }, lamb: { g: ["lamb & goat"], en: "lamb or goat", ar: "الضأن والماعز" },
    seafood: { g: ["fish", "shellfish"], en: "seafood", ar: "المأكولات البحرية" }, fish: { g: ["fish"], en: "fish", ar: "السمك" }, shellfish: { g: ["shellfish"], en: "shellfish", ar: "القشريات والمحار" },
    shrimp: { y: "shrimps?|prawns?|krill|scampi|belacan|bagoong|terasi|trassi", m: "seafood|shellfish|krupuk|kerupuk|curry paste", en: "shrimp", ar: "الجمبري" },
    sausage: { y: "\\w*sausages?|\\w*wurst|chorizos?|salami|pepperoni|andouille|kielbasa|merguez|hot ?dogs?|frankfurters?|wieners?|sucuk|sujuk|longaniza|black pudding|bologna|mortadella", en: "sausage", ar: "النقانق" }, ham: { y: "hams?|prosciutto|serrano ham|jamon|gammon|parma ham", m: "speck|cold cuts", en: "ham", ar: "لحم الخنزير المقدد" },
    bacon: { y: "bacon|pancetta|lardons?|guanciale|speck", en: "bacon", ar: "البيكون" }, gelatin: { y: "gelatine?|jell-?o|jello", m: "marshmallows?|jelly|gummy|gummies", en: "gelatin", ar: "الجيلاتين" },
    flour: { y: "flours?|floured|flouring", c: "gluten", all: 1, en: "flour", ar: "الدقيق" },
    bread: { y: "breads?|bread-?crumbs?|baguettes?|ciabattas?|focaccia|brioches?|challah|naans?|pit(?:t)?as?|rotis?|chapatt?is?|bagels?|buns?|croutons?|panko|toast|loaf|lavash|pumpernickel|aish|eish", x: "bread ?fruit|sweet ?breads?|bread flour|bread machine|bread knife|gingerbread spice", en: "bread", ar: "الخبز" },
    pasta: { y: "pastas?|noodles?|spaghetti|macaroni|penne|linguine|fettuccin[ei]|lasagn[ae]|rigatoni|ziti|farfalle|fusilli|rotini|bucatini|cannelloni|manicotti|orecchiette|orzo|ditalini|tagliatelle|pappardelle|vermicelli|ravioli|tortellini|gnocchi|udon|ramen|soba|couscous|conchiglie|cavatelli|cavatappi|casarecce|spatzle|shells(?= pasta)", en: "pasta", ar: "المكرونة" },
    butter: { y: "butter(?:s|ed|ing|cream|fat)?|ghee|samna|samneh|smen|niter kibbeh|beurre", x: "(?:" + PLANT + ") butters?|butter[- ]?(?:beans?|lettuce|nuts?|nut squash)|butter knife|butterflied|butterfly", c: "dairy", m: "shortbreads?|croissants?|puff pastry|pie crusts?|brioches?|butterscotch|hollandaise|bearnaise", en: "butter", ar: "الزبدة" },
    cream: { y: "creams?|creme|crema|ashta|qishta|kishta|ice ?creams?|gelato|half[- ]and[- ]half|smetana|schmand|quark|mascarpone|kaymak", x: "cream of (?:tartar|coconut|wheat|rice)|(?:coconut|" + PLANT + ") creams?|cream crackers?|shaving cream|creamed (?:corn|coconut)|cream(?:ed|ing)? (?:the|together|until)", c: "dairy", m: "alfredo|vodka sauce|bisque", en: "cream", ar: "الكريمة" },
    cheese: { y: "cheeses?|cheesy|cheesecakes?|cheddar|mozzarella|bocconcini|burrata|parmesan|parmigiano|reggiano|grana padano|pecorino|romano|ricotta|mascarpone|feta|halloumi|haloumi|akkawi|kashkaval|gruyere|emmental(?:er)?|comte|raclette|fontina|taleggio|provolone|asiago|gorgonzola|roquefort|stilton|brie|camembert|boursin|neufchatel|gouda|edam|jarlsberg|havarti|munster|colby|monterey jack|pepper ?jack|manchego|cotija|queso|velveeta|paneer|quark|labneh|roumy|areesh", x: "cheese ?cloth|(?:vegan|cashew|dairy[- ]free) cheeses?|(?:head|damson) cheese", c: "dairy", m: "pesto|alfredo|ravioli|tortellini", en: "cheese", ar: "الجبن" },
    yogurt: { y: "yogh?urts?|yoghourt|labneh|labaneh|laban|kefir|skyr|ayran|raita|tzatziki|dahi|curds?|lassi", x: "(?:" + PLANT + ") yogh?urts?|bean curds?|lemon curd|tofu curds?", c: "dairy", en: "yogurt", ar: "الزبادي" },
    peanuts: { y: "peanuts?|groundnuts?|goobers?|satay|monkey nuts?", c: "nuts", m: "nuts", en: "peanuts", ar: "الفول السوداني" },
    almonds: { y: "almonds?|marzipan|frangipane|amaretti|amaretto|orgeat|macarons?", c: "nuts", m: "nuts", en: "almonds", ar: "اللوز" },
    walnuts: { y: "walnuts?", c: "nuts", m: "nuts", en: "walnuts", ar: "الجوز" }, hazelnuts: { y: "hazelnuts?|filberts?|nutella|gianduja|pralines?|frangelico", c: "nuts", m: "nuts", en: "hazelnuts", ar: "البندق" },
    cashews: { y: "cashews?|cashewnuts?", c: "nuts", m: "nuts", en: "cashews", ar: "الكاجو" }, pistachios: { y: "pistachios?", c: "nuts", m: "nuts", en: "pistachios", ar: "الفستق" }, pecans: { y: "pecans?", c: "nuts", m: "nuts", en: "pecans", ar: "البيكان" },
    onions: { y: "onions?|scallions?|shallots?|spring onions?", m: "PROD", en: "onions", ar: "البصل" },
    garlic: { y: "garlic|garlicky|aioli", m: "PROD|pesto|hummus|houmous|kimchi|sausages?|chorizo|pepperoni|salami", en: "garlic", ar: "الثوم" },
    salt: { y: "salt|salts|salted|salty|sea ?salt", x: "saltpet(?:er|re)|epsom salt|unsalted(?: \\w+)?", m: "PROD|soy(?:a)? sauce|fish sauce|oyster sauce|hoisin|teriyaki|worcestershire|miso|ketchup|mustard|bacon|ham|sausages?|chorizo|salami|pepperoni|prosciutto|pancetta|anchov(?:y|ies)|capers?|olives|pickles?|cheeses?|feta|parmesan|cheddar|mozzarella|bread|breadcrumbs?|crackers?|tortillas?|stock|broth|canned|mayonnaise|butter|margarine", en: "salt", ar: "الملح" },
    sugar: { y: "sugars?|sugared|sugary", x: "sugar ?snaps?(?: peas?)?|sugar pumpkin|sugar[- ]?free", m: "honey|syrup|molasses|treacle|jams?|jelly|marmalade|preserves|chocolates?|condensed milk|dulce de leche|caramel|cand(?:y|ies)|marshmallows?|cookies?|biscuits?|cakes?|ketchup|hoisin|teriyaki|barbe[cq]ue sauce|bbq sauce|jell-?o|pudding mix|soda|cola|lemonade|sprinkles|icing|frosting|ice cream|sweet chill?i sauce|nutella|agave|jaggery|piloncillo|panela|dextrose|glucose|fructose", en: "sugar", ar: "السكر" },
    oil: { y: "oils?|oiled|oiling", x: "oil(?:ed)? (?:paper|cloth)", m: "mayonnaise|mayo|pesto|dressing|vinaigrette|margarine|shortening|cooking spray", en: "oil", ar: "الزيت" },
    pepper: { y: "pepper|peppercorns?|peppers", en: "pepper", ar: "الفلفل" },
    chili: { y: "chil(?:i|e|li|lie|ie)s?|jalapenos?|serranos?|habaneros?|cayenne|sriracha|harissa|gochujang|gochugaru|sambal|tabasco|hot sauce|red pepper flakes|scotch bonnets?|chipotles?|anchos?|guajillos?|poblanos?|shatta", m: "curry (?:paste|powder)|taco seasoning|salsa|paprika|kimchi", en: "chili", ar: "الفلفل الحار" },
    soy: { y: "soy|soya|soybeans?|soja|shoyu|tamari|tofu|tempeh|edamame|miso|natto|hoisin|teriyaki|doenjang|gochujang|kecap manis|ketjap", m: "PROD|worcestershire|oyster sauce|vegetable oil|margarine|chocolates?|lecithin|vegan \\w+|imitation \\w+|black bean sauce|ponzu|tvp|breadcrumbs?", en: "soy", ar: "الصويا" },
    soysauce: { y: "(?:soy|soya) sauces?|shoyu|tamari|teriyaki|hoisin|kecap manis|ketjap manis|ponzu", m: "PROD|worcestershire|liquid (?:aminos|seasoning)|stir[- ]fry sauce", en: "soy sauce", ar: "صوص الصويا" },
    sesame: { y: "sesame|tahini|tahina|tahineh|hummus|houmous|halva|halwa|gomasio|benne|zaatar|za'atar|dukkah|duqqa|furikake", m: "hamburger buns?|burger buns?|bagels?|simit|everything seasoning", en: "sesame", ar: "السمسم" },
    mustard: { y: "mustards?|dijon", m: "mayonnaise|curry (?:powder|paste)|dressing|vinaigrette|piccalilli", en: "mustard", ar: "الخردل" },
    tomatoes: { y: "tomato(?:es)?|passata|marinara|ketchup|salsa|pomodoro|arrabbiata|rotel|pizza sauce|pasta sauce|spaghetti sauce", x: "salsa verde", m: "enchilada sauce|barbe[cq]ue sauce|bbq sauce|baked beans|tikka masala", en: "tomatoes", ar: "الطماطم" },
    eggplant: { y: "eggplants?|aubergines?|brinjals?|baba ?gan(?:o|ou)sh|baingan", en: "eggplant", ar: "الباذنجان" }, zucchini: { y: "zucchinis?|courgettes?|calabacitas?", en: "zucchini", ar: "الكوسة" },
    cilantro: { y: "cilantro|coriander", m: "curry (?:paste|powder)|garam masala|salsa|chutney|dukkah|baharat", en: "cilantro or coriander", ar: "الكزبرة" }, mayonnaise: { y: "mayonnaise|mayo|aioli|remoulade|kewpie", m: "tartare? sauce|coleslaw|thousand island|ranch", en: "mayonnaise", ar: "المايونيز" },
    chocolate: { y: "chocolates?|cocoa|cacao|nutella|couverture|ganache|oreos?|brownies?", x: "cocoa butter", en: "chocolate", ar: "الشوكولاتة" }, corn: { y: "corn|corns|maize|sweetcorn|corn(?:starch|meal|bread|flour|flakes)|hominy|masa|masarepa|polenta|grits|popcorn|tortilla chips|tostadas?|nachos", x: "peppercorns?|corned beef", m: "tortillas?|taco shells?|cereal|baking powder", en: "corn", ar: "الذرة" },
    beans: { y: "beans?|lentils?|chick[- ]?peas?|garbanzos?|hummus|houmous|falafels?|ful|edamame|dals?|daals?|dahls?|dhals?|masoor|black[- ]?eyed peas?|split peas?", x: "vanilla beans?|coffee beans?|cocoa beans?|cacao beans?|jelly beans?", m: "chil[ei] con carne|besan", en: "beans", ar: "البقوليات" },
    honey: { y: "honey|honeyed", x: "honeydew(?: melon)?", en: "honey", ar: "العسل" }, yeast: { y: "yeasts?|sourdough|starter", en: "yeast", ar: "الخميرة" }, coconut: { y: "coconuts?|copra|desiccated", m: "curry paste", en: "coconut", ar: "جوز الهند" }, mushrooms: { y: "mushrooms?|shiitakes?|portobellos?|portabellas?|cremini|porcini|chanterelles?|enoki|morels?|truffles?(?= oil| mushroom)", m: "cream soup|soup mix", en: "mushrooms", ar: "الفطر" },
    alcohol: { y: "alcohol|wines?|beers?|rum|brandy|vodka|whisk(?:e)?y|bourbon|scotch(?! bonnet)|liqueurs?|sherry|port|sake|mirin|kirsch|kirschwasser|cognac|gin|tequila|mezcal|champagne|prosecco|sekt|stout|ale|lager|guinness|marsala|madeira|vermouth|amaretto|cointreau|triple sec|curacao|grand marnier|schnapps|baileys|irish cream|kahlua|advocaat|eierlikor|calvados|armagnac|ouzo|arak|raki|pastis|pernod|sambuca|limoncello|frangelico|aperol|campari|absinthe|shaoxing|burgundy|riesling|cider", x: "(?:red |white |rice |sherry |champagne |port |cider |apple cider )*(?:wine |cider |sherry |champagne |rice )vinegars?|(?:ginger|root) (?:ale|beer)|non[- ]?alcoholic(?: \\w+)?|alcohol[- ]free(?: \\w+)?|scotch bonnets?", m: "extract|christmas pudding|fruit ?cake|trifle", en: "alcohol", ar: "الكحول" },
    redmeat: { g: ["beef", "pork", "lamb & goat", "game & other meat", "unspecified meat"], en: "red meat", ar: "اللحوم الحمراء" },
    rice: { y: "rice|risotto|arborio|carnaroli|basmati|paella|biryani|congee|mochi|mochiko", x: "rice cookers?|cauliflower rice|riced cauliflower", m: "sushi|dolmas?", en: "rice", ar: "الأرز" },
    potatoes: { y: "potato(?:es)?|fries|hash[- ]?browns?|tater tots?|oven chips|gnocchi", x: "(?:air|stir|pan)[- ]fries", m: "crisps", en: "potatoes", ar: "البطاطس" },
    peas: { y: "peas?|petits pois|mange ?tout", x: "chick[- ]peas?|black[- ]?eyed peas?|pigeon peas?", en: "peas", ar: "البسلة" },
    chickpeas: { y: "chick[- ]?peas?|garbanzos?|hummus|houmous|falafels?|gram flour|besan", en: "chickpeas", ar: "الحمص" },
    lentils: { y: "lentils?|dals?|daals?|dahls?|dhals?|masoor|toor|urad", en: "lentils", ar: "العدس" },
    olives: { y: "olives?|tapenade", x: "olive[- ]oils?|oils? of olives?|olive(?= (?:or|and|&) [\\w ]*oils?)|(?:extra[- ])?virgin olive|olive[- ](?:green|colou?red)", en: "olives", ar: "الزيتون" },
    coffee: { y: "coffees?|espressos?|cappuccinos?|mochas?|kahlua|nescafe", x: "coffee (?:cups?|mugs?|grinders?|filters?)", m: "tiramisu", en: "coffee", ar: "القهوة" },
    raisins: { y: "raisins?|sultanas?|currants?", x: "(?:red|black|white|fresh)[- ]?currants?|currant jelly", m: "mincemeat|fruit ?cakes?|mixed (?:dried )?fruits?|trail mix|muesli|granola|panettone", en: "raisins", ar: "الزبيب" },
    celery: { y: "celery|celeriac", m: "stock cubes?|bouillon", en: "celery", ar: "الكرفس" },
    peppers: { y: "peppers|(?:bell|sweet|red|green|yellow|orange|chil[ei]|chill?i|hot|banana|roasted|stuffed) pepper|capsicums?|pimientos?|pimentos?|peperoncin[oi]s?|pepperoncin[oi]s?|jalapenos?|poblanos?|serranos?|habaneros?|scotch bonnets?|chil(?:i|e|li)es|chillis|chilis", x: "(?:red|chil[ei]|chill?i|hot) pepper (?:flakes|powder|sauce|paste)|(?:crushed|ground|dried) (?:red|hot) pepper|serrano ham", en: "peppers (sweet or hot)", ar: "الفليفلة والفلفل الحار" },
    crab: { y: "crabs?|crab ?sticks?|crabmeat|surimi", m: "seafood|shellfish", en: "crab", ar: "الكابوريا" },
    cloves: { y: "cloves?", x: "garlic[^.;]{0,25}cloves?|cloves?(?: of)?(?: [\\w-]+)? garlic", m: "garam masala|pumpkin (?:pie )?spice|mixed spice|five[- ]spice", en: "cloves", ar: "القرنفل" }
  };
  /* the ways each one is asked for */
  const ALSO = { gluten: "coeliac,celiac", milk: "milks", dairy: "lactose", eggs: "egg,egg yolk,egg yolks,egg white,egg whites,yolk,yolks", nuts: "nut,tree nut,tree nuts,mixed nuts", meat: "meats", chicken: "chickens,chicken breast,chicken breasts,chicken stock,chicken broth", duck: "ducks",
    lamb: "goat,mutton", beef: "steak,steaks,veal,ground beef,minced beef,beef stock,beef broth", fish: "fishes,fish sauce", sausage: "sausages", ham: "hams", shrimp: "shrimps,prawn,prawns", gelatin: "gelatine,jello", flour: "flours,white flour,plain flour,all purpose flour,wheat flour", bread: "breads,bread crumbs,breadcrumbs",
    pasta: "pastas,noodle,noodles,spaghetti,macaroni", butter: "butters,ghee", cream: "creams,heavy cream,whipping cream,sour cream,ice cream", cheese: "cheeses,cream cheese", yogurt: "yogurts,yoghurt,yoghurts", peanuts: "peanut,peanut butter,groundnut,groundnuts", almonds: "almond,almond milk,almond flour", walnuts: "walnut", hazelnuts: "hazelnut", cashews: "cashew", pistachios: "pistachio", pecans: "pecan",
    onions: "onion,onion powder,scallion,scallions,shallot,shallots,spring onion,spring onions,green onion,green onions", salt: "sodium,salted,added salt", sugar: "sugars,white sugar,refined sugar,added sugar", oil: "oils,cooking oil,vegetable oil", pepper: "black pepper,white pepper,ground pepper", chili: "chile,chilli,chilies,chiles,chillies,hot pepper,hot peppers",
    soy: "soya,soybean,soybeans,tofu,soy milk", soysauce: "soy sauce,soya sauce", sesame: "tahini,sesame seed,sesame seeds,sesame oil", tomatoes: "tomato,tomato sauce", eggplant: "eggplants,aubergine,aubergines", zucchini: "courgette,courgettes", cilantro: "coriander", mayonnaise: "mayo", chocolate: "cocoa", corn: "maize", beans: "bean,legume,legumes", mushrooms: "mushroom", alcohol: "wine,beer,liquor,booze", coconut: "coconuts,coconut milk", redmeat: "red meat,red meats", garlic: "garlics,garlic powder,garlic clove,garlic cloves", potatoes: "potato,french fries,fries", peas: "pea,green peas", chickpeas: "chickpea,chick peas,garbanzo,garbanzos,hummus", lentils: "lentil,dal,daal", olives: "olive,black olives,green olives", coffee: "espresso", raisins: "raisin,sultanas,sultana,currants",
    celery: "celeriac", peppers: "bell pepper,bell peppers,sweet pepper,sweet peppers,capsicum,capsicums,red pepper,red peppers,green pepper,green peppers", crab: "crabs,crab meat", cloves: "clove", rice: "white rice,brown rice" };
  const NAME = new Map(); for (const k in THINGS) { NAME.set(k, k); (ALSO[k] || "").split(",").forEach(x => { if (x) NAME.set(x, k); }); }
  const PROD = "stock cubes?|bouillon|(?:soup|stock|gravy|dip) (?:mix|powder|base|granules)|curry (?:paste|powder)|(?:taco|fajita|cajun|creole|italian|all-purpose|seasoned|poultry|ranch) (?:seasoning|mix)|seasoning mix|seasoned (?:salt|breadcrumbs|bread crumbs)|gravy|salsa|marinara|(?:pasta|spaghetti|pizza|enchilada|barbe[cq]ue|bbq) sauce|marinade|ready-?made \\w+|cream of \\w+ soup|canned soup|ranch|dressing|stuffing";
  for (const k in THINGS) { const t = THINGS[k]; t.key = k; if (t.y) { t.yr = W(t.y); t.xr = t.x ? new RegExp("\\b(?:" + t.x + ")\\b", "g") : null; t.mr = t.m ? W(t.m.replace("PROD", PROD)) : null; } }

  /* ---------- 2. reading a recipe's words ---------- */
  /* "without butter", "butter-free", "no onion": the word is there to say the thing is not */
  const NEG = /\b(?:no|not|without|omit(?:ting)?|never|instead of|leave out(?: the)?|skip(?: the)?|free of)(?: (?:any|the|using|adding|added|more|extra))? [\w'-]+|\b[\w']+[- ]free\b|\b\w+less\b/g;
  const MENTION = /\b(?:serv(?:e|ed|es|ing)|accompan\w*|alongside|optional(?:ly)?|if (?:desired|you like|you wish|you prefer|using)|or|such as|may|might|can|could|variation|alternatively)\b/;
  const LIKE = /\b(?:size of|shape of|as big as|as thick as|consistency of|colou?r of|texture of)(?: an?| the)? [\w'-]+|\blike an? [\w'-]+|\b[\w']+-(?:sized?|shaped|colou?red|like)\b/g;
  function wordState(r, t) {
    const clean = s => { if (/\b(?:no|not|without|omit|never|instead|leave|skip|free)\b|less\b/.test(s)) s = s.replace(NEG, " "); return t.xr ? s.replace(t.xr, " ") : s; };
    let may = false;
    for (const g of r.i || []) {
      const x = line(g), s = plain(x[2]) + (x[3] ? ", " + plain(x[3]) : ""); if (!t.yr.test(s) && !(t.mr && t.mr.test(s))) continue;
      const c = clean(s); if (t.yr.test(c)) return 2; if (t.mr && t.mr.test(c)) may = true;
    }
    for (const st of STEPS(r)) {
      const s = plain(st); if (!t.yr.test(s)) continue;
      for (const p of s.match(/[^.!?;]+/g) || []) { if (!t.yr.test(p)) continue; const c = clean(p.replace(LIKE, " ")); if (t.yr.test(c)) { if (!MENTION.test(c)) return 2; may = true; } }
    }
    if (!may && t.yr.test(plain(r.n)) && t.yr.test(clean(plain(r.n)))) may = true;
    return may ? 1 : 0;
  }

  /* ---------- 3. the answer ---------- */
  const row = r => r.mine ? (typeof RF !== "undefined" ? RF.ownRow(r) : null) : (typeof RCLASS !== "undefined" ? RCLASS.r[r.id] : null) || null;
  /* a line nobody could read, or a stock with no source: anything may be in it */
  const blind = (r, o) => !o || (r.mine ? !!o.u : /unreadable ingredient/.test(o.flag || ""));
  /* "beef | goat, or assorted meat": the table counts the first one; another meat or fish named anywhere in the lines or steps ("or chicken broth", "serve with a steak") may be on the plate, so it is not settled */
  const ALT = { chicken: "chicken(?! eggs?)", turkey: "turkey", "duck & other poultry": "duck(?! eggs?| sauce)|goose|quail(?! eggs?)|poultry", beef: "beef(?! tomatoes)|veal|a steak|or steak", pork: "pork|bacon|ham|lard|prosciutto|pancetta|chorizo", "lamb & goat": "lamb(?!'s)|mutton|goat(?!'?s? ?(?:milk|cheese|'s))", "game & other meat": "game|venison|rabbit|boar|organ meats?", "unspecified meat": "(?:assorted|mixed|other) meats?",
    fish: "fish(?! slice)|salmon|tuna|cod|anchov(?:y|ies)|catfish|tilapia|haddock|halibut|trout|mackerel|sardines?|smelts?|dashi|bonito", shellfish: "shellfish|shrimps?|prawns?|crabs?|lobsters?|clams?|mussels?|scallops?|oysters?(?! mushrooms?)|squid|octopus|calamari" };
  function altNamed(r, t) {
    if (t.alt === undefined) { const p = t.g.map(g => ALT[g]).filter(Boolean).join("|"); t.alt = p ? W(p) : null; }
    const has = s => { s = plain(s); return t.alt.test(s) && t.alt.test(s.replace(NEG, " ").replace(LIKE, " ")); };
    return !!t.alt && ((r.i || []).some(g => { const x = line(g); return has(x[2]) || (x[3] && has(x[3])); }) || STEPS(r).some(has));
  }
  function state(r, t) {
    const e = eng(), o = row(r); if (!e || !o) return 1;
    if (t.w) return arState(r, t);
    if (t.a) return e.level(r, t.a);
    if (t.g) {
      const f = e.facts(r); if (t.g.some(g => f.any.includes(g))) return 2;
      if (blind(r, o) || /no source named|curry paste|refried|mincemeat/.test(o.flag || "")) return 1;
      const land = t.g.some(g => g !== "fish" && g !== "shellfish");
      return land && (f.any.includes("unspecified meat") || f.any.includes("other animal product")) || altNamed(r, t) ? 1 : 0;
    }
    const w = wordState(r, t); if (w === 2) return 2;
    if (w === 1 || blind(r, o)) return 1;
    if (t.c) { const l = e.level(r, t.c); if (l === 1 || (l === 2 && t.all)) return 1; }
    return 0;
  }
  function dietState(r, d) {                    /* 0 it is, 2 it is not, 1 not settled */
    const e = eng(); if (!e) return 1; const f = e.facts(r);
    if (d === "vegan" ? f.vegan : f.veg) return 0;
    if (f.kind === "none" || (f.kind === "own" && !f.checked)) return 1;
    const o = row(r) || {}, flesh = [].concat(o.m || [], o.n || [], o.f || []).length;
    return flesh || (d === "vegan" && (f.e || f.d || f.h)) ? 2 : 1;
  }
  /* answers for library recipes never change while the app runs */
  const MEMO = new Map();
  function answer(r, t, isDiet) {
    if (r.mine) return isDiet ? dietState(r, t) : state(r, t);
    if (!eng()) return 1;
    const k = isDiet ? "diet:" + t : t.key; let m = MEMO.get(k); if (!m) { m = new Map(); MEMO.set(k, m); }
    let v = m.get(r.id); if (v === undefined) { v = isDiet ? dietState(r, t) : state(r, t); m.set(r.id, v); } return v;
  }
  const WORD = ["no", "unknown", "yes"];
  /* ---------- 4. words of the library's ingredients ---------- */
  const stem = w => w.length > 3 && /ies$/.test(w) ? w.slice(0, -3) + "y" : w.length > 3 && /(oes|ches|shes|xes)$/.test(w) ? w.slice(0, -2) : w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w;
  /* words that name no food by themselves: "the usual stuff" says nothing about what is in the dish */
  const VAGUE = new Set(("the a an and or of for to in with from by at on as if is it any all some more extra other others another your my our mine his her their mum mom mums moms mother grandma grandmas teta tetas dad dads family secret special usual stuff thing things something anything everything nothing mix mixes mixture mixed blend blended sauce sauces filling fillings topping toppings seasoning seasonings dough batter marinade dressing base layer coating glaze garnish decoration ingredient ingredients rest remaining remainder leftover leftovers choice favorite favourite kind type style brand recipe recipes homemade home made store bought ready prepared quality good best better new old plain regular normal basic simple quick instant easy optional desired needed needs need taste serve serving servings use used using about approx approximately plus each per half quarter whole part parts piece pieces slice slices sliced chunk chunks cube cubes cubed strip strips stick sticks chopped diced minced ground grated shredded crushed crumbled melted softened cooked uncooked raw dried dry fresh freshly frozen canned tinned thawed drained rinsed washed peeled cut trimmed halved toasted roasted boiled baked fried hot cold warm cool room temperature large small medium big little tiny huge thick thin fine finely coarse coarsely long short round flat soft hard firm ripe young white red green black brown yellow orange purple pink golden dark light bright cup cups tbsp tsp tablespoon tablespoons teaspoon teaspoons ounce ounces oz pound pounds lb lbs gram grams g kg ml l liter litre pinch dash handful bunch bag box can tin jar packet pack package bottle carton container tub tube block head bowl pan pot plate inch inches cm size sized day days minute minutes hour hours first second third one two three four five six seven eight nine ten liquid powder powdered paste solid sweet sour spicy savory savoury super only just very well like same too see note notes above below not no none without free low high reduced lean assorted various different several few many").split(" "));
  let VOC = null;
  function voc() {
    const n = typeof RECIPES !== "undefined" ? RECIPES.length : 0; if (VOC && VOC.n === n) return VOC;
    const words = new Set(), items = new Set();
    for (const r of RECIPES) if (!r.mine) for (const g of r.i || []) items.add(plain(line(g)[2]).replace(/[^a-z0-9]+/g, " ").trim());
    for (const s of items) for (const w of s.split(" ")) if (w.length > 2 && !VAGUE.has(w)) words.add(stem(w));
    return VOC = { n, words, text: " " + [...items].map(s => s.split(" ").map(stem).join(" ")).join(" | ") + " " };
  }
  if (typeof ROWN !== "undefined") ROWN.known = item => { const V = voc().words; if (!V.size) return true; return plain(item).replace(/[^a-z0-9]+/g, " ").split(" ").some(w => w.length > 2 && !VAGUE.has(w) && V.has(stem(w))); };

  /* ---------- 5. understanding a query ---------- */
  const NOTFOOD = new Set("bake baking baked churn churning knead kneading cook cooking cooker cooked fry frying fried fuss oven stove heat grill grilling boil boiling blender mixer machine rise rising rolling roll peel stir stirring wait waiting mess waste stress time crust spicy spice fat fats carb carbs calorie calories cholesterol bowl pan pot foil thaw soak chill chilling refrigeration range form standing vegan vegans vegetarian vegetarians allergen allergens allergy problem name more less one other".split(" "));
  const DISH = new Set("soup soups cake cakes bread cookie cookies pie pies salad salads sandwich sandwiches stew stews curry curries pasta sauce sauces noodle noodles rice pancake pancakes muffin muffins brownie brownies pizza pudding puddings dessert desserts casserole casseroles dinner lunch breakfast snack snacks dish dishes meal meals recipe recipes ice cream".split(" "));
  const FILL = /^(?:any|the|a|an|added|using|use|of|all|some|with|from)$/;
  const GEN = new Map();
  function generic(phrase) {          /* any other ingredient: its own words, one or many */
    const ws = phrase.split(" ").map(stem), key = "w:" + ws.join(" "); let t = GEN.get(key);
    if (!t) { const last = ws.pop(), p = ws.map(w => w + "(?:e?s)?[ -]").join("") + (/y$/.test(last) ? last.slice(0, -1) + "(?:y|ies)" : last + "(?:e?s)?"); t = { key, en: phrase, ar: "", y: p, yr: W(p), xr: null, mr: null }; GEN.set(key, t); }
    return t;
  }
  /* the longest name of a food that starts at ws[i]; [thing, words used] */
  function food(ws, i) {
    for (let n = 3; n > 0; n--) {
      if (i + n > ws.length) continue; const p = ws.slice(i, i + n), s = p.join(" ");
      if (NAME.has(s)) return [THINGS[NAME.get(s)], n];
      if (p.some(w => !/^[a-z]+$/.test(w) || NOTFOOD.has(w)) || (n > 1 && DISH.has(p[n - 1])) || VAGUE.has(p[n - 1])) continue;
      const V = voc(), st = p.map(stem);
      if (n > 1 ? st.every(w => w.length > 2) && V.text.includes(" " + st.join(" ") + " ") && !p.some(w => /^(?:and|or|with|no|without|free|vegan|vegetarian)$/.test(w)) : V.words.has(st[0])) {
        for (let j = 0; n > 1 && j < n; j++) { const k = NAME.get(p[j]); if (k && THINGS[k].g) return [THINGS[k], n]; }
        return [generic(s), n];
      }
    }
    return null;
  }
  const BACK = new Set(["gluten", "wheat", "dairy", "milk", "eggs", "nuts", "peanuts", "soy", "sesame", "sugar", "shellfish", "fish"]);
  const LESS = { eggless: "eggs", flourless: "flour", meatless: "meat", dairyless: "dairy", milkless: "milk", butterless: "butter", sugarless: "sugar", nutless: "nuts", glutenless: "gluten", wheatless: "wheat", onionless: "onions", garlicless: "garlic", saltless: "salt", oilless: "oil", cheeseless: "cheese", creamless: "cream" };
  const GATE = /\b(?:leave out|skip|hold the|dont|don['’]t|do not|cant|can['’]t|cannot|hate|dislike|allerg(?:ic|y|ies)|intoleran(?:t|ce)|c(?:o)?eliacs?|no|not|non|nondairy|w\/o|without|minus|except|excluding|exclude|avoid|free|less|vegans?|vegetarians?|plant)\b|less\b|[a-z]free\b/i;
  let LOST = "";
  const oneOff = (a, b) => { if (a === b) return true; if (a.length < b.length) [a, b] = [b, a]; let i = 0; while (i < b.length && a[i] === b[i]) i++; return a.length === b.length ? a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)) : a.slice(i + 1) === b.slice(i); };
  const HAS_AR = /[؀-ۿ]/;
  function parseEn(q) {
    if (!GATE.test(q)) return null;
    const s = plain(q).replace(/\bw\/o\b/g, " without ").replace(/'/g, "").replace(/&/g, " and ").replace(/[,;\/+]/g, " , ").replace(/\bnon[- ]?dairy\b/g, "dairy free").replace(/\b(gluten|dairy|sugar|egg|nut|lactose|wheat|meat|soy)free\b/g, "$1 free").replace(/\bplant[- ]based\b/g, "vegan").replace(/[^a-z0-9, ]+/g, " ").replace(/\s+/g, " ").trim();
    const ws = s.split(" "), used = new Array(ws.length).fill(false), out = [], diet = [];
    let lost = "";                    /* "no xyz": a word that names no food we know */
    const near = w => {               /* "no egs", "no buter": one letter off a name in the lists, and not a word of the library itself */
      if (!w || w.length < 3 || !/^[a-z]+$/.test(w) || NOTFOOD.has(w) || DISH.has(w) || VAGUE.has(w) || FILL.test(w) || voc().words.has(stem(w))) return null;
      for (const k of NAME.keys()) if (k[0] === w[0] && Math.abs(k.length - w.length) < 2 && !k.includes(" ") && oneOff(k, w)) return THINGS[NAME.get(k)];
      return null;
    };
    const add = (t, i, n) => { if (!out.some(x => x.key === t.key)) out.push(t); for (let k = i; k < i + n; k++) used[k] = true; };
    const list = i => {               /* ws[i] is where the names start: "eggs", "eggs or nuts", "eggs, nuts and milk" */
      let any = 0;
      for (;;) {
        let j = i; while (j < ws.length && FILL.test(ws[j])) j++;
        const f = food(ws, j); if (!f) break;
        for (let k = i; k < j; k++) used[k] = true; add(f[0], j, f[1]); any++; i = j + f[1];
        let c = i; while (c < ws.length && /^(?:,|and|or|nor)$/.test(ws[c])) c++;
        if (c === i) break;
        const nx = food(ws, c); if (!nx) break;
        const word = ws.slice(i, c).some(w => w !== ","), after = c + nx[1];
        if (!word && after < ws.length && !/^(?:,|and|or)$/.test(ws[after])) break;     /* "no dairy, chicken soup": the soup is wanted */
        for (let k = i; k < c; k++) used[k] = true; i = c;
      }
      return any;
    };
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i]; if (used[i]) continue;
      if (/^(?:vegans?|vegetarians?)$/.test(w)) { if (i && /^(?:non|not|no)$/.test(ws[i - 1])) continue; const d = w[4] === "n" ? "vegan" : "vegetarian"; if (!diet.includes(d)) diet.push(d); used[i] = true; continue; }
      if (LESS[w]) { add(THINGS[LESS[w]], i, 1); continue; }
      /* "leave out onion", "hold the onions", "I don't like onions", "allergic to nuts", "nut allergy", "celiac" */
      if (/^c(?:o)?eliacs?$/.test(w)) { add(THINGS.gluten, i, 1); if (/^(?:disease|friendly|safe)$/.test(ws[i + 1] || "")) used[i + 1] = true; continue; }
      { const p2 = w + " " + (ws[i + 1] || ""), p3 = p2 + " " + (ws[i + 2] || ""); let n = 0;
        if (/^(?:dont|cant|cannot) (?:like|want|eat|have|love|use)$/.test(p2) || p2 === "leave out" || p2 === "hold the" || /^(?:allergic|intolerant) to$/.test(p2)) n = 2;
        else if (/^do not (?:like|want|eat|have|love|use)$/.test(p3)) n = 3;
        else if (/^(?:skip|hate|dislike)$/.test(w)) n = 1;
        if (n) { if (list(i + n)) { for (let k = i; k < i + n; k++) used[k] = true; if (i && ws[i - 1] === "i") used[i - 1] = true; if (i && /^(?:am|im)$/.test(ws[i - 1])) { used[i - 1] = true; if (ws[i - 2] === "i") used[i - 2] = true; } } continue; }
        if (/^(?:allergy|allergies|intolerance|intolerant|allergic)$/.test(w) && i && !used[i - 1]) { const g = NAME.get(ws[i - 1]); if (g) { add(THINGS[g], i - 1, 2); continue; } } }
      if (w === "not" && /^(?:quite|just|only|so)$/.test(ws[i + 1] || "")) continue;     /* "not quite eggs benedict" is a name */
      if (/^(?:no|not|without|minus|except|excluding|exclude|avoid)$/.test(w)) { if (list(i + 1)) used[i] = true; else if (w !== "not") { let j = i + 1; while (j < ws.length && FILL.test(ws[j])) j++; const t = near(ws[j]); if (t) { for (let k = i; k < j; k++) used[k] = true; add(t, j, 1); } else if (/^[a-z]{3,}$/.test(ws[j] || "") && !NOTFOOD.has(ws[j]) && !DISH.has(ws[j]) && !VAGUE.has(ws[j]) && !voc().words.has(stem(ws[j]))) lost = ws[j]; } continue; }
      if (w === "free" && /^(?:of|from)$/.test(ws[i + 1] || "") && list(i + 2)) { used[i] = used[i + 1] = true; continue; }
      if ((w === "free" || (w === "less" && ws[i + 1] !== "than" && !/^\d/.test(ws[i + 1] || ""))) && i && !/^(?:range|form)$/.test(ws[i + 1] || "")) {
        let f = null, n = 0;
        for (n = 3; n > 0 && !f; n--) if (i - n >= 0 && !used[i - n]) { const p = ws.slice(i - n, i).join(" "); if (NAME.has(p)) f = [THINGS[NAME.get(p)], n]; else if (n === 1) { const g = food(ws.slice(0, i), i - 1); if (g && g[1] === 1) f = g; } }
        if (!f) continue;
        let j = i - f[1]; add(f[0], j, f[1]); used[i] = true;
        /* "gluten and dairy free", "egg, nut and dairy free" */
        for (;;) { let c = j; while (c > 0 && /^(?:,|and|or)$/.test(ws[c - 1])) c--; const k = c > 0 && !used[c - 1] ? NAME.get(ws[c - 1]) : null; if (!k || !BACK.has(k) || (c === j && !/^(?:gluten|dairy|lactose|wheat)$/.test(ws[c - 1]))) break; for (let x = c; x < j; x++) used[x] = true; add(THINGS[k], c - 1, 1); j = c - 1; }
      }
    }
    LOST = lost; if (!out.length && !diet.length) return null;
    return { out, diet, rest: ws.filter((w, i) => !used[i] && w !== ",").join(" ").replace(/^(?:and|or|with|but|that is|that are|is|are) |(?: (?:and|or|with|but|is|are|that|which))+$/g, "").trim() };
  }

  /* ---------- 6. the same in Arabic ---------- */
  const anorm = s => String(s || "").replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/[،,؛;\/+]/g, " , ").replace(/[^ء-يa-z0-9, ]+/gi, " ").replace(/\s+/g, " ").trim().toLowerCase();
  const ARN = "gluten:جلوتين,غلوتين,جلوتن,غلوتن,الغلوتين,سيلياك|wheat:قمح|milk:حليب,لبن|dairy:البان,منتجات البان,منتجات الالبان,مشتقات البان,مشتقات الالبان,لاكتوز|eggs:بيض,بيضه,بيضات,صفار البيض,بياض البيض|nuts:مكسرات,مكسر,مكسره|almonds:لوز|walnuts:جوز,عين جمل,عين الجمل|hazelnuts:بندق|cashews:كاجو|pistachios:فستق,فستق حلبي|pecans:بيكان|peanuts:فول سوداني,سوداني,زبده الفول السوداني,زبده فول سوداني|butter:زبده,زبد,سمن,سمنه|cream:كريمه,قشطه,كريما|cheese:جبن,جبنه,اجبان|yogurt:زبادي,يوغورت,روب|flour:دقيق,طحين|bread:خبز,عيش|pasta:مكرونه,معكرونه,باستا,نودلز,شعريه|sugar:سكر|salt:ملح|oil:زيت,زيوت|onions:بصل,بصله,بصل اخضر|garlic:ثوم,توم|tomatoes:طماطم,بندوره,صلصه طماطم|pepper:فلفل,فلفل اسود,فلفل رومي|chili:شطه,فلفل حار,فلفل حراق,شطة|cilantro:كزبره,كسبره|eggplant:باذنجان,بتنجان,بدنجان|zucchini:كوسه,كوسا|meat:لحم,لحمه,لحوم|beef:لحم بقري,لحم بقر,بقري|pork:خنزير,لحم خنزير,لحم الخنزير|lamb:ضان,ضاني,خروف,لحم ضان,لحم ضاني,لحم غنم,ماعز|chicken:دجاج,فراخ,دجاجه,فرخه|turkey:ديك رومي|duck:بط,بطه|poultry:دواجن,طيور|fish:سمك,اسماك,سمكه|seafood:ماكولات بحريه,ماكولات البحر,فواكه البحر,اكل بحري|shellfish:محار,قشريات|shrimp:جمبري,روبيان,قريدس|soy:صويا,فول الصويا,فول صويا,توفو|soysauce:صوص الصويا,صوص صويا,صلصه الصويا|sesame:سمسم,طحينه|mustard:خردل,مسطرده,مستارده|mayonnaise:مايونيز|chocolate:شوكولاته,شيكولاته,شوكولا,كاكاو|corn:ذره|beans:بقوليات,فاصوليا|honey:عسل|yeast:خميره|coconut:جوز هند,جوز الهند|mushrooms:فطر,مشروم,عيش غراب|alcohol:كحول,خمر,خمور,نبيذ,بيره|gelatin:جيلاتين,جلاتين" +
    "|redmeat:لحم احمر,لحوم حمراء,اللحوم الحمراء,اللحم الاحمر|sausage:نقانق,سجق,مقانق,هوت دوج,هوت دوغ,سوسيس|ham:جامبون|bacon:بيكون|rice:ارز,رز|potatoes:بطاطس,بطاطا,بطاطا حلوه,بطاطس حلوه,بطاطه|peas:بسله,بازلاء,بازلا,بسلا,بازيلا|chickpeas:حمص|lentils:عدس|beans:لوبيا,فول|olives:زيتون|coffee:قهوه,نسكافيه|raisins:زبيب|celery:كرفس|peppers:فلفل حلو,فلفل الوان,فليفله,فليفله حلوه|chili:هريسه|crab:كابوريا,كابوري,سلطعون,سرطان البحر|cloves:قرنفل|butter:سمن بلدي|cheese:موتزاريلا,موزاريلا,بارميزان,فيتا|cream:ايس كريم" +
    "|carrot:جزر,جزره|cucumber:خيار,خياره|mint:نعناع,نعنع|parsley:بقدونس,معدنوس|dill:شبت|spinach:سبانخ|cabbage:كرنب,ملفوف|cauliflower:قرنبيط|broccoli:بروكلي|lettuce:خس|okra:باميه|lemon:ليمون,ليمونه|orange:برتقال,برتقاله|apple:تفاح,تفاحه|banana:موز,موزه|strawberry:فراوله,فريز|mango:مانجو,مانجا,منجا|pineapple:اناناس|date:تمر,بلح|grape:عنب|pomegranate:رمان|fig:تين|cinnamon:قرفه|cumin:كمون|ginger:زنجبيل,جنزبيل|turmeric:كركم|cardamom:هيل,حبهان|vanilla:فانيليا,فانيلا|vinegar:خل|ketchup:كاتشب|pumpkin:قرع,يقطين|beet:شمندر,بنجر|radish:فجل|leek:كرات|artichoke:خرشوف|turnip:لفت|avocado:افوكادو,افوكاتو|molokhia:ملوخيه|freekeh:فريك|bulgur:برغل|semolina:سميد|saffron:زعفران|thyme:زعتر|basil:ريحان,حبق|peach:خوخ,دراق|pear:كمثري,اجاص|apricot:مشمش|cherry:كرز|watermelon:بطيخ|oat:شوفان|quinoa:كينوا";
  /* a thing from the lists, or any other food by its English name, shown with the Arabic word that was typed */
  const arName = (k, w) => { if (THINGS[k]) return THINGS[k]; const t = generic(k); if (!t.ar) t.ar = w; return t; };
  const ARM = new Map(); ARN.split("|").forEach(g => { const i = g.indexOf(":"); g.slice(i + 1).split(",").forEach(w => ARM.set(anorm(w), g.slice(0, i))); });
  const bare = w => w.length > 3 && w.startsWith("ال") ? w.slice(2) : w.length > 3 && w.startsWith("لل") ? w.slice(2) : w;
  const noPrefix = w => w.length > 3 && /^(?:وال|بال|كال|فال)/.test(w) ? w.slice(3) : bare(w);
  function arThing(word) {             /* not in the list above: look for the word itself in the Arabic text of the recipes */
    const key = "ar:" + word; let t = GEN.get(key);
    /* the word as it may be written: with or without hamza, taa marbuta or vowel marks. Only to skip texts that cannot hold it. */
    if (!t) { t = { key, en: word, ar: word, w: word, wr: new RegExp([...word].map(c => ({ "ا": "[اأإآٱ]", "ه": "[هة]", "ي": "[يىئ]", "و": "[وؤ]" })[c] || c.replace(/[^ء-يa-z0-9]/g, "")).join("[ً-ٰٟـ]*")) }; GEN.set(key, t); }
    return t;
  }
  function arState(r, t) {
    const w = t.w;
    /* the same word, one of it or several: موز، موزة، موزات */
    const one = v => v.length > 3 ? v.replace(/(?:ات|ه)$/, "") : v, fits = b => b === w || (b.length > 2 && one(b) === one(w)) || (w.length > 3 && b.startsWith(w));
    const tx = s => r.mine ? s : (LANG.content(s) || null); let gap = false;
    const hit = s => { const a = tx(s); if (a == null) { if (/[a-z]/i.test(s || "")) gap = true; return false; } return t.wr.test(a) && anorm(a).split(" ").some(x => { const b = noPrefix(x); return fits(b) || (x[0] === "و" && x.length > 3 && fits(bare(x.slice(1)))); }); };
    for (const g of r.i || []) { const x = line(g); if (hit(x[2]) || (x[3] && hit(x[3]))) return 2; }
    const lineGap = gap; for (const s of STEPS(r)) if (hit(s)) return 2;
    return lineGap || blind(r, row(r)) || hit(r.n) ? 1 : 0;
  }
  function parseAr(q) {
    const ws = anorm(q).split(" ").filter(Boolean), used = new Array(ws.length).fill(false), out = [], diet = [];
    const name = (i, first) => {       /* the longest known name at i; the first word may carry "و" (and), "ال" or "لل" */
      for (let n = 3; n > 0; n--) {
        if (i + n > ws.length) continue; const p = ws.slice(i, i + n), a = [p[0], bare(p[0])]; if (!first && p[0][0] === "و" && p[0].length > 2) a.push(p[0].slice(1), noPrefix(p[0]));
        for (const h of a) for (const s of [[h, ...p.slice(1)], [h, ...p.slice(1).map(bare)]]) { const k = ARM.get(s.join(" ")); if (k) return [arName(k, s.join(" ")), n]; }
      }
      return null;
    };
    const add = t => { if (!out.some(x => x.key === t.key)) out.push(t); };
    for (let i = 0; i < ws.length; i++) {
      if (used[i]) continue; const w = ws[i]; let n = 0;
      if (/^(?:بدون|بلا|دون|بغير|ماعدا|عدا)$/.test(w)) n = 1;
      else if (w === "من" && /^(?:غير|دون)$/.test(ws[i + 1] || "")) n = 2;
      else { const p2 = w + " " + (ws[i + 1] || ""), p3 = p2 + " " + (ws[i + 2] || "");      /* "مش عايز بصل", "ما بحب البصل", "لا يحتوي على بيض", "حساسية من المكسرات" */
        if (/^(?:لا|ما) (?:يحتوي|تحتوي|بيحتوي) (?:علي)$/.test(p3)) n = 3;
        else if (/^(?:مش|مو) (?:عايز|عايزه|عاوز|عاوزه|بحب)$|^(?:ما|لا) (?:بحب|احب|بدي|اريد|ابغي|اكل|باكل|فيه|فيها)$|^(?:عندي|لدي) حساسيه$|^حساسيه (?:من|ضد)$/.test(p2)) n = /حساسيه$/.test(p2) && /^(?:من|ضد)$/.test(ws[i + 2] || "") ? 3 : 2;
        else if (/^(?:مبحبش|مابحبش|ماحبش|حساسيه)$/.test(w)) n = 1; }
      if (/حساسيه/.test(ws.slice(i, i + n).join(" ")) && !ws[i + n]) n = 0;
      else if (/^(?:ال)?(?:خالي|خاليه|خال)$/.test(w)) n = ws[i + 1] === "من" ? 2 : 0;
      if (n) {
        let j = i + n; while (/^(?:اي|استخدام|اضافه|من)$/.test(ws[j] || "")) j++;
        let f = name(j, true);
        if (!f) { if (!ws[j] || /^[a-z]/.test(ws[j])) { const e = ws[j] && food(ws, j); if (!e) continue; f = e; } else if (/^(?:فرن|الفرن|خبز|طبخ|عجن|تعب|بوتاجاز)$/.test(ws[j])) continue; else f = [arThing(bare(ws[j])), 1]; }
        for (let k = i; k < j + f[1]; k++) used[k] = true; add(f[0]); j += f[1];
        for (;;) {                      /* "بدون بيض وحليب", "بدون بيض أو مكسرات", "بدون بيض ولا لبن" */
          let c = j; while (/^(?:,|او|ولا|و|وبدون|وخالي|من|وبلا|غير)$/.test(ws[c] || "")) c++;
          if (c === j && !((ws[c] || "")[0] === "و")) break;
          const g = name(c, false); if (!g) break;
          for (let k = j; k < c + g[1]; k++) used[k] = true; add(g[0]); j = c + g[1];
        }
        continue;
      }
      const v = bare(w);
      if (/^(?:فيجن|فيغان|فيجان)$/.test(v)) { diet.push("vegan"); used[i] = true; }
      else if (/^نباتي(?:ه|ين|ات)?$/.test(v) && !/^(?:زيت|زيوت|سمن|سمنه|زبده|زبد|دهن|حليب|لبن|كريمه)$/.test(bare(ws[i - 1] || ""))) {
        if (ws[i - 1] === "غير") continue;
        used[i] = true; const nx = ws[i + 1] || "";
        if (/^(?:صرف|صرفه|خالص|خالصه|بالكامل|تماما|كامل|كامله)$/.test(nx)) { diet.push("vegan"); used[i + 1] = true; } else diet.push("vegetarian");
      }
    }
    if (!out.length && !diet.length) return null;
    return { out, diet: [...new Set(diet)], rest: ws.filter((w, i) => !used[i] && w !== ",").join(" ").trim() };
  }
  /* null when the query asks for nothing to be left out: the search then runs exactly as it always did */
  let LASTQ = [null, null, ""];
  function parse(q) {
    q = String(q || ""); if (LASTQ[0] === q) return LASTQ[1];
    LOST = ""; let c = null; try { c = HAS_AR.test(q) ? parseAr(q) : parseEn(q); } catch (e) { c = null; }
    if (c && !String(c.rest).replace(/\b(?:recipes?|foods?|meals?|dish(?:es)?|ideas|something|for|to|the|a|an|and|with|make|i|can|what|options?|only)\b|(?:^| )(?:وصفات|وصفه|اكل|اكلات|اطباق|طبق|طعام|حاجه|شيء|في|مع)(?= |$)/g, " ").trim()) c.rest = "";
    LASTQ = [q, c, c ? "" : LOST]; return c;
  }
  /* the line above the results; when "no xyz" named nothing we know, say that nothing was left out */
  function line2(o, q) {
    if (o) return note(o);
    parse(q); const w = LASTQ[0] === String(q || "") ? LASTQ[2] : ""; if (!w) return "";
    const t = String(w).replace(/[^\p{L}\p{N} -]/gu, "");
    return `<p class="rf-note has-note" data-noi18n role="status">${T(`<b>Nothing was left out.</b> We do not know “${t}” as a food. Check the spelling or try another word.`, `<b>لم يُستبعد شيء.</b> لا نعرف «${t}» كاسم طعام. راجع الإملاء أو جرّب كلمة أخرى.`)}</p>`;
  }

  /* ---------- 7. applying it ---------- */
  /* 0 fits, 1 cannot be settled, 2 has something that was to be left out */
  function check(r, c) { let v = 0; for (const t of c.out) { v = Math.max(v, answer(r, t)); if (v === 2) return 2; } for (const d of c.diet) { v = Math.max(v, answer(r, d, true)); if (v === 2) return 2; } return v; }
  function filter(list, c) { const out = { list: [], yes: 0, unknown: 0 }; for (const r of list) { const v = check(r, c); if (!v) out.list.push(r); else if (v === 2) out.yes++; else out.unknown++; } return out; }
  const num = n => Number(n).toLocaleString("en-US");
  const label = t => AR() ? (t.ar || (typeof LANG !== "undefined" && LANG.content(t.en)) || t.en) : t.en;
  /* the line above the results. o = { c: what was asked, yes, unknown, title: a recipe with exactly this title is shown although it does not fit } */
  function note(o) {
    if (!o || !o.c) return "";
    if (!o.yes && !o.c.diet.length && o.c.out.length === 1 && o.c.out[0].w) return `<p class="rf-note has-note" data-noi18n role="status">${T(`<b>No recipe names “${String(o.c.out[0].w).replace(/[<>&"]/g, "")}”.</b> Check the spelling or try another word.`, `<b>لا توجد وصفة تذكر «${String(o.c.out[0].w).replace(/[<>&"]/g, "")}».</b> راجع الإملاء أو جرّب كلمة أخرى.`)}</p>`;
    const c = o.c, u = o.unknown, y = o.yes, e = x => String(x).replace(/[&<>"]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
    const names = c.out.map(label), dn = c.diet.map(d => d === "vegan" ? T("vegan", "نباتي صِرف") : T("vegetarian", "نباتي"));
    const what = [dn.join(T(", ", "، ")), names.length ? T("without ", "بدون ") + names.join(T(" or ", " أو ")) : ""].filter(Boolean).join(T(", ", "، "));
    const Wh = what.charAt(0).toUpperCase() + what.slice(1);
    const why = c.out.length && !c.diet.length ? T(`${y === 1 ? "contains" : "contain"} ${names.join(" or ")}`, "تحتوي على " + names.join(" أو ")) : T(`${y === 1 ? "does" : "do"} not fit`, "لا تناسب اختيارك");
    const en = `<b>${e(Wh)}.</b> Left out: ${num(y)} recipe${y === 1 ? "" : "s"} that ${why}, and ${num(u)} that could not be checked.${o.title ? " The recipe with exactly this title is shown first, whatever it contains." : ""} Based on the ingredient lists and steps only.${c.out.some(t => t.a === "gluten") ? " Shop-bought broth is not counted, and some has gluten." : ""} This is not an allergy check: read the labels.`;
    const ar = `<b>${e(Wh)}.</b> استُبعدت ${num(y)} وصفة ${why}، و${num(u)} وصفة تعذّر التحقق منها.${o.title ? " الوصفة التي تحمل هذا العنوان بالضبط تظهر أولًا مهما كانت مكوّناتها." : ""} يعتمد هذا على قوائم المكوّنات والخطوات فقط.${c.out.some(t => t.a === "gluten") ? " المرق الجاهز غير محسوب، وبعضه يحتوي على الغلوتين." : ""} وهذا ليس فحصًا للحساسية: اقرأ الملصقات.`;
    return `<p class="rf-note has-note" data-noi18n role="status">${T(en, ar)}</p>`;
  }

  /* ---------- 8. "What can I cook right now?" ---------- */
  const TONIGHT = { veg: [[], "vegetarian"], dairyfree: ["dairy"], glutenfree: ["gluten"] };
  const tonight = (r, diet) => { if (!diet) return true; if (!TONIGHT_DIETS.includes(diet)) return false; return diet === "veg" ? answer(r, "vegetarian", true) === 0 : answer(r, THINGS[TONIGHT[diet][0]]) === 0; };

  if (typeof LANG !== "undefined" && LANG.addUI) LANG.addUI({
    "Vegetarian*": "نباتي*",
    "no gluten in the ingredient list (not verified; check labels)": "لا يوجد غلوتين في قائمة المكوّنات (غير مؤكَّد، راجع الملصقات)",
    "Shop-bought broth is not counted, and some has gluten.": "المرق الجاهز غير محسوب، وبعضه يحتوي على الغلوتين.",
    "*Goes by the ingredient list and steps only. This is not an allergy check: read the labels. Recipes that may contain it, or that could not be read, are not suggested.": "*يعتمد على قائمة المكوّنات والخطوات فقط، وليس فحصًا للحساسية: اقرأ الملصقات. الوصفات التي قد تحتوي عليه أو تعذّرت قراءتها لا تُقترح."
  });

  /* the names of the "Leave out" buttons */
  const GROUPS = {}; ["game & other meat", "unspecified meat", "other animal product"].forEach(g => { GROUPS[g] = { key: "g:" + g, g: [g] }; });
  const TOKEN = { "duck & other poultry": "duck", "lamb & goat": "lamb" };
  function resolve(x) { x = plain(x).trim(); if (NAME.has(x)) return THINGS[NAME.get(x)]; return generic(x); }
  return { TONIGHT_DIETS, contains: (r, x) => x === "vegetarian" || x === "vegan" ? ["yes", "unknown", "no"][answer(r, x, true)] : WORD[answer(r, resolve(x))], parse, check, filter, note, line: line2, tonight, may: (r, k) => { const t = THINGS[TOKEN[k] || k] || GROUPS[k]; return !!(t && t.g) && answer(r, t) === 1; }, isVeg: r => answer(r, "vegetarian", true) === 0, things: () => Object.keys(THINGS) };
})();
