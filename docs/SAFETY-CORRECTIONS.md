# Safety corrections, Trust & Reliability release

**Review status of everything on this page: not reviewed by a person qualified in food safety.** The comparison with the sources was done by an AI assistant (Claude) on 2026-12-24. That is not a food-safety approval of any recipe.

**Updated 2026-12-25 (v5.30.1).** The check for v5.30.0 had looked for warning sections and marked warnings only, and missed cautions written in the introduction or the notes. A search with a wider word list found eleven recipes whose source caution was missing or cut short. 200540 is now paused too, the warning of 201561 is complete, and the other nine are at the end of section 2.

No library recipe was changed. The imported ingredients, steps, times and servings are stored exactly as before; the notes live in `safety.js` and are added when a recipe is shown.

## 1. Ten recipes whose steps are hidden

Their source page has a serious warning that our copy had left out. The app shows the warning in the source's words, keeps the ingredients visible, hides the steps, and turns off cooking mode, serving changes and suggestions. **To bring one back after a qualified review:** remove its number from `SAFE_HOLD` in `app.js` and `hold:1` from its line in `safety.js`, and record the reviewer's name, qualification, date and decision here.

### 200465 Chili Oil

- Source: [Wikibooks, revision 4523943](https://en.wikibooks.org/w/index.php?oldid=4523943), CC BY-SA 4.0
- Fingerprint of the imported record: `6049e053c71830b41b910e1d3b0bc4e1b572e4b281cfeceec32b1f00791e80f5`
- Editorial change: links and wiki formatting removed; no wording changed
- Reviewed by: nobody yet

Source text, with its markup:

```text
*It is important to note that, contrary to popular belief, oil is not a preservative. The seasoned oils commonly available at markets have been treated with preservatives to allow them to remain stable for a prolonged period of time. The product should be kept in the fridge (where it will keep for months) or else used within a few days and kept covered. This is particularly important if one has used fresh garlic in the oil, as harmful pathogens found in the soil garlic grows in may grow and produce toxins in the oxygen-free environment created by the oil. Leaving the oil out at room temperature also increases the likelihood that the oil itself will go rancid, though this generally takes weeks.
```

Shown in the app:

> It is important to note that, contrary to popular belief, oil is not a preservative. The seasoned oils commonly available at markets have been treated with preservatives to allow them to remain stable for a prolonged period of time. The product should be kept in the fridge (where it will keep for months) or else used within a few days and kept covered. This is particularly important if one has used fresh garlic in the oil, as harmful pathogens found in the soil garlic grows in may grow and produce toxins in the oxygen-free environment created by the oil. Leaving the oil out at room temperature also increases the likelihood that the oil itself will go rancid, though this generally takes weeks. Open a window or turn on a fan; if you burn the chili peppers the smoke will trigger a rather unpleasant coughing fit.

### 200467 Chili con Bambi

- Source: [Wikibooks, revision 4534241](https://en.wikibooks.org/w/index.php?oldid=4534241), CC BY-SA 4.0
- Fingerprint of the imported record: `d79538525fa999f20086f0366cfc152eed41693715e2d55800e7ba373ab52501`
- Editorial change: links and wiki formatting removed; no wording changed
- Reviewed by: nobody yet

Source text, with its markup:

```text
* Dried kidney beans are so indigestible as to be considered poisonous unless they are boiled briskly (a slow cooker will not do) for at least twenty minutes to destroy the indigestible phytohaemagglutinin that they contain. If you do use dried kidney beans they must be soaked overnight and then boiled by themselves for at least 20 minutes. They are then added to the chili early enough to cook for at least 2 hours. All this is tedious—it is therefore much better to use tinned ones as suggested in this recipe.
```

Shown in the app:

> Dried kidney beans are so indigestible as to be considered poisonous unless they are boiled briskly (a slow cooker will not do) for at least twenty minutes to destroy the indigestible phytohaemagglutinin that they contain. If you do use dried kidney beans they must be soaked overnight and then boiled by themselves for at least 20 minutes. They are then added to the chili early enough to cook for at least 2 hours. All this is tedious—it is therefore much better to use tinned ones as suggested in this recipe.

### 200537 Cinnamon Glazed Apples

- Source: [Wikibooks, revision 4516852](https://en.wikibooks.org/w/index.php?oldid=4516852), CC BY-SA 4.0
- Fingerprint of the imported record: `48e3929ea4404afad0e022135c4fbd126551e822211b6efac107bfbe4d683f7e`
- Editorial change: links and wiki formatting removed; no wording changed
- Reviewed by: nobody yet

Source text, with its markup:

```text
* Do not add the liquor directly from the bottle—if it catches, this can result in an explosion within the bottle.
```

Shown in the app:

> Do not add the liquor directly from the bottle—if it catches, this can result in an explosion within the bottle.

### 200540 Citrus Energy Drink

- Source: [Wikibooks, revision 4601587](https://en.wikibooks.org/w/index.php?oldid=4601587), CC BY-SA 4.0
- Added in v5.30.1. In v5.30.0 the app showed only the first sentence, in the description, and the recipe could be cooked
- Editorial change: none
- Reviewed by: nobody yet

Source text, with its markup:

```text
Note that consuming high levels of caffeine can be very dangerous. If you are scaling the recipe up or down, make sure you scale the caffeine accordingly so that the per-serving caffeine amount stays the same or is lower. Absolutely do not use more than the listed proportion of caffeine; this will result in hospitalization or even death.
```

Shown in the app:

> Note that consuming high levels of caffeine can be very dangerous. If you are scaling the recipe up or down, make sure you scale the caffeine accordingly so that the per-serving caffeine amount stays the same or is lower. Absolutely do not use more than the listed proportion of caffeine; this will result in hospitalization or even death.

### 200993 Herbal Energy Drink

- Source: [Wikibooks, revision 4601583](https://en.wikibooks.org/w/index.php?oldid=4601583), CC BY-SA 4.0
- Fingerprint of the imported record: `68a8d3d1d37150257df1c20794f5dc090161a347ede2f1246ab4380d0f57bbc2`
- Editorial change: links and wiki formatting removed; no wording changed
- Reviewed by: nobody yet

Source text, with its markup:

```text
Note that consuming high levels of caffeine can be very dangerous. If you are scaling the recipe up or down, make sure you scale the caffeine accordingly so that the per-serving caffeine amount stays the same or is lower. Absolutely do not use more than the listed proportion of caffeine; this will result in hospitalization or even death.
```

Shown in the app:

> Note that consuming high levels of caffeine can be very dangerous. If you are scaling the recipe up or down, make sure you scale the caffeine accordingly so that the per-serving caffeine amount stays the same or is lower. Absolutely do not use more than the listed proportion of caffeine; this will result in hospitalization or even death.

### 201001 Hickory BBQ Pork Loin

- Source: [Wikibooks, revision 4516597](https://en.wikibooks.org/w/index.php?oldid=4516597), CC BY-SA 4.0
- Fingerprint of the imported record: `ea8ca83b3d34866342259709d0d82aeceac79c0d52b7bf789f31767e6ee4917e`
- Editorial change: links and wiki formatting removed; no wording changed
- Reviewed by: nobody yet

Source text, with its markup:

```text
{{Warning|This recipe will generate sufficient carbon monoxide to poison you. Ensure the work space is safely ventilated.}}
```

Shown in the app:

> Warning: This recipe will generate sufficient carbon monoxide to poison you. Ensure the work space is safely ventilated.

### 201025 Homemade Hominy

- Source: [Wikibooks, revision 4505438](https://en.wikibooks.org/w/index.php?oldid=4505438), CC BY-SA 4.0
- Fingerprint of the imported record: `d492f349cdad6c1fe0504e0825a93af32b720f7c445e9b3aaaed4f1029da0ab5`
- Editorial change: links and wiki formatting removed; no wording changed
- Reviewed by: nobody yet

Source text, with its markup:

```text
Lye is caustic and must be handled with care! Lye may cause serious burns. Before using lye, please read the article on [[wikipedia:Sodium hydroxide|Sodium Hydroxide]]. If you decide to use lye, add it gradually to the bulk of the water while stirring to dissipate the heat of solution. See also [https://web.archive.org/web/20210724135513/https://nchfp.uga.edu/publications/uga/hominy_without_lye.html Hominy without Lye].
```

Shown in the app:

> Lye is caustic and must be handled with care! Lye may cause serious burns. Before using lye, please read the article on Sodium Hydroxide. If you decide to use lye, add it gradually to the bulk of the water while stirring to dissipate the heat of solution. See also Hominy without Lye.

### 201418 Minestra

- Source: [Wikibooks, revision 4518655](https://en.wikibooks.org/w/index.php?oldid=4518655), CC BY-SA 4.0
- Fingerprint of the imported record: `e802a75fa65db318a0a77714add541f3b40ec4899e3f4b2186e42d307df53c8c`
- Editorial change: links and wiki formatting removed; no wording changed
- Reviewed by: nobody yet

Source text, with its markup:

```text
* Dried kidney beans will cause nausea, vomiting and diarrhea unless they have been boiled briskly (a slow cooker is not sufficient) for at least 20 minutes to destroy the very indigestible [[W:Phytohaemagglutinin|phytohaemagglutinin]] that they contain. They will then need another 60–90 minutes at a slow simmer to be tender. Tinned kidney beans are quite safe and do not need pre-cooking as their preparation involves sufficient heat to destroy the toxin.
```

Shown in the app:

> Dried kidney beans will cause nausea, vomiting and diarrhea unless they have been boiled briskly (a slow cooker is not sufficient) for at least 20 minutes to destroy the very indigestible phytohaemagglutinin that they contain. They will then need another 60–90 minutes at a slow simmer to be tender. Tinned kidney beans are quite safe and do not need pre-cooking as their preparation involves sufficient heat to destroy the toxin.

### 201561 OpenCola

- Source: [Wikibooks, revision 4620571](https://en.wikibooks.org/w/index.php?oldid=4620571), CC BY-SA 4.0
- Fingerprint of the imported record: `441c3d912eb7f544614b2193ac78c1b5f00864c073681dc88b9afbb83f40c48f`
- Editorial change: links and wiki formatting removed; no wording changed. v5.30.0 had left out the points about gum arabic and phosphoric acid; v5.30.1 shows them
- Reviewed by: nobody yet

Source text, with its markup:

```text
* Use only food-grade flavoring oils. Note that these oils can cause skin irritation. Wear food-prep or surgical gloves. If oils come in contact with skin, wash with soap and water.
* It is very important that you get only food-grade gum arabic, as art-grade can be toxic.
* 75% phosphoric acid is corrosive to the eyes and skin. Handle with gloved hands, and use extreme caution. If comes in contact with the eyes or skin, immediately flush with plenty of water for at least 15 minutes. Get medical attention. Rinse any spills on clothing or other surfaces thoroughly. Store in a secure area. Do not store more than 50.0 ml.
* Caffeine can kill people in relatively small doses. The median lethal dose for an adult human is around 10 grams, or approximately ⅓ ounce. You can find out more by looking up the material safety data sheet (MSDS) for caffeine. Don't yield to the temptation to create a "Super-Jolt" by adding tons and tons of the white stuff to your cola, or you'll be in a world of hurt. It's best not to store caffeine in any amount. If stored, store in a secure area away from children. Absolutely do not put more than three times the amount of caffeine here (when scaling up or down if you are upscaling or downscaling the recipe).
```

Shown in the app:

> Use only food-grade flavoring oils. Note that these oils can cause skin irritation. Wear food-prep or surgical gloves. If oils come in contact with skin, wash with soap and water. It is very important that you get only food-grade gum arabic, as art-grade can be toxic. 75% phosphoric acid is corrosive to the eyes and skin. Handle with gloved hands, and use extreme caution. If comes in contact with the eyes or skin, immediately flush with plenty of water for at least 15 minutes. Get medical attention. Rinse any spills on clothing or other surfaces thoroughly. Store in a secure area. Do not store more than 50.0 ml. Caffeine can kill people in relatively small doses. The median lethal dose for an adult human is around 10 grams, or approximately ⅓ ounce. You can find out more by looking up the material safety data sheet (MSDS) for caffeine. Don't yield to the temptation to create a "Super-Jolt" by adding tons and tons of the white stuff to your cola, or you'll be in a world of hurt. It's best not to store caffeine in any amount. If stored, store in a secure area away from children. Absolutely do not put more than three times the amount of caffeine here (when scaling up or down if you are upscaling or downscaling the recipe).

### 201895 Russian-style Waffle Cake

- Source: [Wikibooks, revision 4587148](https://en.wikibooks.org/w/index.php?oldid=4587148), CC BY-SA 4.0
- Fingerprint of the imported record: `59b473ac142e4ea62365329e22c28a2e211fdf801a0a1566843ed624f05c40fc`
- Editorial change: links and wiki formatting removed; no wording changed
- Reviewed by: nobody yet

Source text, with its markup:

```text
* Be careful when boiling the sealed cans of sweetened condensed milk. If the water level gets low and the cans are allowed to overheat, they can explode. Never try to open a hot can.
```

Shown in the app:

> Be careful when boiling the sealed cans of sweetened condensed milk. If the water level gets low and the cans are allowed to overheat, they can explode. Never try to open a hot can.

## 2. Notes added to other recipes

These recipes stay usable. Wikibooks and KochWiki text is quoted (KochWiki in translation, with the German original one tap away). Publishers' pages are copyrighted, so those are short paraphrases with a link. "Leaves out" notes only state what is missing; they give no instructions of our own.

| Recipe | Kind | Shown in the app | Source |
|---|---|---|---|
| 52807 Baingan Bharta | What the original publisher says, in our words | The original page says to handle the charcoal with tongs or a rack, and calls foil around the burners dangerous. | [Veg Recipes of India](http://www.vegrecipesofindia.com/baingan-bharta-recipe-punjabi-baingan-bharta-recipe/) |
| 52828 Vietnamese Grilled Pork (bun-thit-nuong) | What the original publisher says, in our words | The original recipe gives 145°F as the lowest inside temperature for the cooked pork. | [Hungry Huy](http://www.hungryhuy.com/bun-thit-nuong-recipe-vietnamese-grilled-bbq-pork-with-rice-vermicelli-vegetables/) |
| 52828 Vietnamese Grilled Pork (bun-thit-nuong) | What our recipe leaves out | The recipe marinates raw pork, up to overnight, and doesn't say to keep it in the fridge. | our own steps |
| 52847 Pork Cassoulet | What the original publisher says, in our words | The original recipe uses canned beans. Our ingredient list doesn't say so. | [BBC Good Food](https://www.bbcgoodfood.com/recipes/jacks-pork-cassoulet) |
| 52848 Bean & Sausage Hotpot | What the original publisher says, in our words | The original recipe uses canned beans. Our ingredient list doesn't say so. | [BBC Good Food](https://www.bbcgoodfood.com/recipes/339607/bean-and-sausage-hotpot) |
| 52868 Kidney Bean Curry | What the original publisher says, in our words | The original recipe uses a can of kidney beans in water. Our ingredient list doesn't say so. | [BBC Good Food](https://www.bbcgoodfood.com/recipes/kidney-bean-curry) |
| 52909 Tarte Tatin | What our recipe leaves out | The recipe stirs cold butter into smoking-hot caramel and doesn't warn about splashing or burns. | our own steps |
| 52911 Summer Pistou | What the original publisher says, in our words | The original recipe uses canned beans. Our ingredient list doesn't say so. | [BBC Good Food](https://www.bbcgoodfood.com/recipes/summer-pistou) |
| 52916 Pear Tarte Tatin | What the original publisher says, in our words | The original recipe warns that the hot pan and the melted sauce can burn you when you pour off the juice. | [BBC Good Food](https://www.bbcgoodfood.com/recipes/4778/pear-tarte-tatin) |
| 52916 Pear Tarte Tatin | What our recipe leaves out | The recipe sets brandy alight and gives no fire safety advice. | our own steps |
| 52935 Steak Diane | What the original publisher says, in our words | The original recipe says to light the cognac carefully, with a long match or a lighter. | [Saveur](https://www.saveur.com/article/Recipes/Classic-Steak-Diane) |
| 52937 Jerk chicken with rice & peas | What the original publisher says, in our words | The original recipe uses two cans of kidney beans, drained. Our ingredient list doesn't say so. | [BBC Good Food](https://www.bbcgoodfood.com/recipes/2369635/jerk-chicken-with-rice-and-peas) |
| 52988 Classic Christmas pudding | What our recipe leaves out | The recipe sets warm brandy alight and gives no fire safety advice. | our own steps |
| 53016 Chick-Fil-A Sandwich | What the original publisher says, in our words | The original page says not to use peanut oil if anyone eating has a peanut allergy. | [hilahcooking.com](https://hilahcooking.com/chick-fil-a-copycat/) |
| 53023 Sledz w Oleju (Polish Herrings) | What the original publisher says, in our words | The original page explains that the herring for this dish is heavily salted, which is why it is soaked. Our ingredient list only says herring, and the fish is never cooked. | [The Spruce Eats](https://www.thespruceeats.com/polish-herrings-in-oil-recipe-1135618) |
| 53028 Shawarma | What our recipe leaves out | The recipe marinates raw chicken for up to 24 hours and doesn't say to keep it in the fridge. | our own steps |
| 53045 Portuguese fish stew (Caldeirada de peixe) | What our recipe leaves out | The recipe doesn't say what to do with mussels and clams that are open before cooking or stay closed after it. | our own steps |
| 53061 Fresh sardines | What our recipe leaves out | The fish is washed and then goes into hot oil. The recipe doesn't say to dry it first or warn about hot oil. | our own steps |
| 53069 Bistek | What our recipe leaves out | The recipe marinates raw beef overnight and doesn't say to keep it in the fridge. | our own steps |
| 53109 Mini chilli beef pies | What the original publisher says, in our words | The original recipe says the kidney beans are drained and rinsed. Our ingredient list doesn't say so, and the steps only heat them for 5 minutes. | [BBC Good Food](https://www.bbcgoodfood.com/recipes/mini-chilli-beef-pies) |
| 53143 Easy Spanish chicken | What the original publisher says, in our words | The original recipe uses canned beans. Our ingredient list doesn't say so. | [BBC Good Food](https://www.bbcgoodfood.com/recipes/easy-spanish-chicken) |
| 53151 Paella | What our recipe leaves out | The recipe doesn't say what to do with mussels that are open before cooking or stay closed after it. It also puts a tea towel over a pan on high heat without a fire warning. | our own steps |
| 53154 Clam, chorizo & white bean stew | What the original publisher says, in our words | The original recipe uses canned beans. Our ingredient list doesn't say so. | [BBC Good Food](https://www.bbcgoodfood.com/recipes/clam-chorizo-white-bean-stew) |
| 53156 Arroz al horno (baked rice) | What the original publisher says, in our words | The original recipe uses half a 400 g can of white beans, drained. Our ingredient list says dried beans, which is not what the original says, and the steps don't cook dried beans long enough to soften them. | [BBC Good Food](https://www.bbcgoodfood.com/recipes/arroz-al-horno-baked-rice) |
| 53175 Spanish-style slow-cooked lamb shoulder & beans | What the original publisher says, in our words | The original recipe uses canned beans. Our ingredient list doesn't say so. | [BBC Good Food](https://www.bbcgoodfood.com/recipes/spanish-style-slow-cooked-lamb-shoulder-beans) |
| 53298 Polish doughnuts (Pączki) | What the original publisher says, in our words | The original page says to be careful when deep-frying, and that a deep-fat fryer is safer than a pan of oil. | [BBC Good Food](https://www.bbcgoodfood.com/recipes/polish-doughnuts) |
| 53311 Borsch | What the original publisher says, in our words | The original recipe uses a can of red kidney beans, drained and rinsed. Our ingredient list doesn't say so. | [BBC Good Food](https://www.bbcgoodfood.com/recipes/borsch) |
| 53324 Chocolate empanadas | What the original publisher says, in our words | The author's page about boiling the can says it may explode if it is opened before it has cooled, and to keep it covered with water. Our steps don't give this warning. | [jennyisbaking.com](https://jennyisbaking.com/2019/05/21/how-to-make-homemade-dulce-de-leche/) |
| 53352 Jamaican Instant Pot Rice and Beans | What the original publisher says, in our words | The original recipe uses a can of dark red kidney beans, not drained. Our ingredient list doesn't say so. | [My Forking Life](https://www.myforkinglife.com/jamaican-instant-pot-rice-and-beans/) |
| 53354 Jamaican Curry Goat | What our recipe leaves out | The recipe marinates raw goat and doesn't say to keep it in the fridge. | our own steps |
| 53357 Jamaican Rice and Peas | What the original publisher says, in our words | The original recipe uses a can of kidney beans, not drained. Our ingredient list doesn't say so. | [My Forking Life](https://www.myforkinglife.com/jamaican-rice-and-peas/) |
| 53459 Chicken and Potato Roti | What our recipe leaves out | The recipe adds raw chicken to hot caramelized sugar and doesn't warn about splashing or burns. | our own steps |
| 53465 Frog Legs in Garlic Butter | What the original publisher says, in our words | The original page says that some kinds of frog are poisonous, and to check before using frogs caught in the wild. | [junedarville.com](https://junedarville.com/frog-legs-recipe.html) |
| 53482 Black bean & meat stew - feijoada | What the original publisher says, in our words | The original recipe uses dried black beans, soaked overnight and then drained. Our ingredient list doesn't say so. | [BBC Good Food](https://www.bbcgoodfood.com/recipes/black-bean-meat-stew-feijoada) |
| 53523 Colombian Buñuelos | What the original publisher says, in our words | The original page says the balls can open or burst in the oil if it is too hot or the dough is cracked. | [My Colombian Recipes](https://www.mycolombianrecipes.com/bunuelos-colombianos-colombian-bunuelos/) |
| 53541 Gallo pinto | What our recipe leaves out | The black beans cook for only about 5 minutes. The recipe doesn't say they must already be cooked. | our own steps |
| 200097 Au Jus Sandwich | Source's own note about the result (not a safety matter), restored | Always follow the instructions for your slow cooker or crock pot. | [revision 4518226](https://en.wikibooks.org/w/index.php?oldid=4518226) |
| 200156 Banoffee Pie | Source's own warning, restored | If there are children present, it is practically impossible to keep them from licking the contents of the condensed milk tin! Be careful of the edges. | [revision 4587318](https://en.wikibooks.org/w/index.php?oldid=4587318) |
| 200161 Barbecue Sauce | Source's own warning, restored | Keep refrigerated Add to meat near end or after cooking to avoid burning sauce because of sugar content. | [revision 4613696](https://en.wikibooks.org/w/index.php?oldid=4613696) |
| 200201 Beef and Barley Stew | Source's own warning, restored | Always follow safe handling guidelines when using raw meat. | [revision 4535144](https://en.wikibooks.org/w/index.php?oldid=4535144) |
| 200226 Bison Meatballs Baked in Hoisin Sauce | Source's own warning, restored | Always follow safe handling guidelines when using raw meat. | [revision 4523910](https://en.wikibooks.org/w/index.php?oldid=4523910) |
| 200349 Campfire S'mores | Source's own warning, restored | Be careful; when the marshmallows are ready they are very hot and can catch fire. Don't burn yourself! | [revision 4516788](https://en.wikibooks.org/w/index.php?oldid=4516788) |
| 200362 Caramel Sauce II | Source's own warning, restored | Adding liquid to sugar that is over 300°F is dangerous! Some of the liquid will immediately flash to super-hot steam. To avoid steam burns, stay back from the pot and pour liquids at arms length. Use an oven mitt for your hand. When you add your liquid to the hot sugar it will boil violently. To avoid messy and dangerous boil-overs, a 2.5 quart heavy bottomed sauce pan or pot is the minimum, but 3-4 quarts is recommended Use a heat proof spatula or spoon such as wood or silicone. | [revision 4587135](https://en.wikibooks.org/w/index.php?oldid=4587135) |
| 200510 Chocolate Pear Bake | Source's own note about the result (not a safety matter), restored | Overmixing after the egg whites have been added to the batter can result in the bake being too dense. | [revision 4587251](https://en.wikibooks.org/w/index.php?oldid=4587251) |
| 200533 Chuu Chee Fish | Source's own warning, restored | Always wash your hands after handling chili peppers. Be especially careful not to touch your eyes, your kids, or pets. | [revision 4523461](https://en.wikibooks.org/w/index.php?oldid=4523461) |
| 200592 Corom Chatni | Source's own warning, restored | Wear rubber gloves when working with chilli peppers and take care not to touch your eyes or face while handling them. | [revision 4531812](https://en.wikibooks.org/w/index.php?oldid=4531812) |
| 200672 Deep Dish Pizza | Source's own warning, restored | Pizza from the oven is hot. Warn the diners when served. Any meats added to the toppings must be cooked before baking. Raw meat or fish will not adequately cook in the pizza. | [revision 4614747](https://en.wikibooks.org/w/index.php?oldid=4614747) |
| 200731 Easy Onion Chicken | Source's own warning, restored | Uncooked chicken should always be considered contaminated with Salmonella. Handle uncooked chicken as late as possible in preparation, and wash your hands for 30 seconds afterwards. By the same token, chicken should be cooked thoroughly, to an internal temperature of 165°F, or until the center is dry and all the pink is gone. | [revision 4524729](https://en.wikibooks.org/w/index.php?oldid=4524729) |
| 200749 Eggplant Pasta | Source's own warning, restored | Always wash your hands after handling chili peppers. Be especially careful not to touch your eyes. | [revision 4523455](https://en.wikibooks.org/w/index.php?oldid=4523455) |
| 200775 Eärgon Salsa | Source's own warning, restored | Be very careful not to touch your eyes, nose, or mouth after chopping or handling the chili peppers—the pain can be intense. Wash your hands thoroughly after handling. | [revision 4518824](https://en.wikibooks.org/w/index.php?oldid=4518824) |
| 200817 French Dressing | Source's own warning, restored | Keep refrigerated | [revision 4516382](https://en.wikibooks.org/w/index.php?oldid=4516382) |
| 200828 Fried Eggs | Source's own warning, restored | Many people prefer their eggs only partially cooked. Please see the egg ingredient page for possible health concerns of eating raw eggs. | [revision 4629097](https://en.wikibooks.org/w/index.php?oldid=4629097) |
| 200848 Fudge Frosting | Source's own note about the result (not a safety matter), restored | Steaming hot cake will release moisture which may collect under a frosting. Cold cake may cause a frosting to stiffen prematurely. Thus, you should use a warm cake. | [revision 4517717](https://en.wikibooks.org/w/index.php?oldid=4517717) |
| 201056 Hot Pepper Sauce | Source's own warning, restored | Always wear latex or household gloves when handling the peppers and avoid touching your eyes. Chilli peppers are an irritant and even a tiny amount in your eyes can cause extreme pain. | [revision 4519045](https://en.wikibooks.org/w/index.php?oldid=4519045) |
| 201134 Jamaican Jerk Chicken | Source's own warning, restored | See the chili pepper warnings. | [revision 4613388](https://en.wikibooks.org/w/index.php?oldid=4613388) |
| 201143 Kal Kals | Source's own warning, restored | When deep frying, be careful not to splash hot oil on yourself. | [revision 4587250](https://en.wikibooks.org/w/index.php?oldid=4587250) |
| 201220 Lady Finger Cookies | Source's own note about the result (not a safety matter), restored | Savoiardi absorb liquid very quickly. If too much liquid is absorbed then the cookie breaks and falls apart. | [revision 4515289](https://en.wikibooks.org/w/index.php?oldid=4515289) |
| 201335 Maple Planked Chicken Breasts | Source's own warning, restored | Use untreated wood. I don't think any of you would like to be eating pentachloraethylne, creosote, and/or arsenic! If you would not like to eat this stuff, remember to purchase untreated wood that is furniture grade and kiln-dried. | [revision 4507531](https://en.wikibooks.org/w/index.php?oldid=4507531) |
| 201400 Microwave Chocolate Pudding | Source's own warning, restored | Keep a close watch on the pudding during the actual cooking, as it can easily boil over. | [revision 4587295](https://en.wikibooks.org/w/index.php?oldid=4587295) |
| 201410 Midwestern Chicken Wings | Source's own warning, restored | Ensure a clean kitchen environment (hands, surfaces, etc), since this recipe requires marinating. Never serve the marinade without first heating it to a boil. | [revision 4509256](https://en.wikibooks.org/w/index.php?oldid=4509256) |
| 201641 Peanut Brittle | Source's own warning, restored | Be very careful while working with boiling sugar mixtures, as they can cause severe burns. | [revision 4517489](https://en.wikibooks.org/w/index.php?oldid=4517489) |
| 201654 Pecan Pie | Source's own warning, restored | Filling will be extremely hot immediately after the pie is taken from the oven and is continuing to cook to doneness as it cools, so let it cool for at least an hour before you cut into it. | [revision 4603932](https://en.wikibooks.org/w/index.php?oldid=4603932) |
| 201666 Peppercorn Strip Steaks with Cognac Cream Sauce | Source's own warning, restored | When you make this dish and ignite it, you are essentially playing with fire, something that your mom didn't recommend. Always remember to keep a fire extinguisher around, and if you have a gas stove, turn off the heat. | [revision 4518995](https://en.wikibooks.org/w/index.php?oldid=4518995) |
| 201782 Quick Sourdough Starter | Source's own warning, restored | Always keep sourdough starters and raw yeast dough away from pets. Eating living, growing yeast can cause vomiting, diarrhea, and other digestive problems in dogs and cats. | [revision 4620885](https://en.wikibooks.org/w/index.php?oldid=4620885) |
| 201812 Red Chile Sauce | Source's own warning, restored | Use caution when handling chili peppers. Wearing rubber gloves is recommended, and be sure to wash the gloves, and your hands, thoroughly after handling the chili peppers. If rubber gloves are not available, rub some oil onto your hands before handling the chilies. The capsaicin in the chili peppers, the chemical that makes them hot, will burn the eyes, nose, or mouth on contact, and exposed skin if left for long. Use caution when pureeing hot liquids in a blender. The hot liquid can spill out the top of the blender. Either allow the sauce to cool first, or hold the lid in place during blending, using a towel or oven glove to protect your hand. Only fill the blender half full, do multiple batches if required. | [revision 4519003](https://en.wikibooks.org/w/index.php?oldid=4519003) |
| 201832 Rice an' Peas | Source's own warning, restored | It is important to soak and pre-cook dried kidney beans. Dried kidney beans will cause nausea, vomiting and diarrhea unless they have been boiled briskly for at least twenty minutes to destroy the very indigestible phytohaemagglutinin that they contain—a slow cooker is not enough and can even make things worse. They will then need another 60–90 minutes at a slow simmer to become tender. Tinned kidney beans are quite safe and do not need pre-cooking as their preparation involves sufficient heat to destroy the toxin. | [revision 4533870](https://en.wikibooks.org/w/index.php?oldid=4533870) |
| 201914 Salsa | Source's own warning, restored | When handling hot chilis, use gloves or take extra care to keep your hands away from eyes and other sensitive areas even after washing them. | [revision 4514118](https://en.wikibooks.org/w/index.php?oldid=4514118) |
| 201924 San Francisco style Scallop Ceviche | Source's own warning, restored | Eating raw seafood can cause illness if it is not fresh. | [revision 4630376](https://en.wikibooks.org/w/index.php?oldid=4630376) |
| 201943 Scotch Bonnet Pepper Poppers | Source's own warning, restored | Persons with sensitive skin may need culinary gloves. Take care to protect eyes when handling peppers. | [revision 4515015](https://en.wikibooks.org/w/index.php?oldid=4515015) |
| 202006 Simple Tarragon Quiche | Source's own note about the result (not a safety matter), restored | The quiche mixture may drip over the edge of the pie crust while cooking; place it on a cookie sheet or place foil on the oven rack below it. The quiche will continue to cook after it is removed from the oven; be careful not to overcook it or cut it before it has had a chance to set. Half-and-half (cream with approximately 12% fat) can be substituted for regular cream to make this dish less fattening; however, be cautious of using milk because low-fat dairy products curdle more easily. | [revision 4536098](https://en.wikibooks.org/w/index.php?oldid=4536098) |
| 202252 Tangy Lemon Mousse | Source's own warning, restored | You can use regular unpasteurized eggs, but they carry a risk of contracting a food-borne illness. | [revision 4587398](https://en.wikibooks.org/w/index.php?oldid=4587398) |
| 202300 Thousand Island Dressing | Source's own warning, restored | Keep refrigerated. | [revision 4636109](https://en.wikibooks.org/w/index.php?oldid=4636109) |
| 202321 Tom Kha Kai | Source's own warning, restored | Always wash your hands with soap immediately after you are done cutting chili peppers. | [revision 4610527](https://en.wikibooks.org/w/index.php?oldid=4610527) |
| 202347 Traditional Pilau Rice | Source's own warning, restored | Do not store the cooked rice at room temperature—this can cause food poisoning. | [revision 4525562](https://en.wikibooks.org/w/index.php?oldid=4525562) |
| 202367 Turkish Delight | Source's own warning, restored | There is a potential danger in adding the water/cornstarch mix into the hot sugar mix in phase 3 of the recipe. Adding a cold liquid to hot sugar can cause rapid vaporization of the water which can lead to the pan boiling over almost explosively, possibly causing serious burns. This can be avoided by heating the water/cornstarch mix and mixing it slowly while it's hot. Never add cold liquids into boiling sugar mixtures! | [revision 4587329](https://en.wikibooks.org/w/index.php?oldid=4587329) |
| 202381 Ukrainian Cornmeal Stuffing | Source's own note about the result (not a safety matter), restored | Do not add the egg mixture to the cornmeal. Some of the eggs will cook on impact resulting in streaks of cooked eggs and a heavier Nachynka. | [revision 4518729](https://en.wikibooks.org/w/index.php?oldid=4518729) |
| 202443 Wiejska | Source's own warning, restored | While this sausage is typically prepared in a cured form, the above recipe is for fresh sausage. As such it must be fully cooked before eating in order to prevent food poisoning. Alternatively, this sausage can be prepared as a cured product. | [revision 4615150](https://en.wikibooks.org/w/index.php?oldid=4615150) |
| 210004 Poolish Baguettes | Source's own warning, translated from German by AI | (For baking in a covered roasting pan:) Now quickly put a little water in the roasting pan, put the lid on and bake as usual. Careful: the clouds of steam are not harmless, you can quickly scald your nose! | [revision 407903](https://www.kochwiki.org/w/index.php?oldid=407903) |
| 210015 Laugenbrezeln (Lye Pretzels) | Source's own warning, translated from German by AI | Lye must not be confused with ordinary baking soda. A pharmacy can make up the 5% lye (sodium hydroxide, NaOH) for you. If you bake pretzels often, you can also buy sodium hydroxide pellets at a pharmacy (pack of 100 pellets of 1 g each) and mix the lye at home. But never dissolve the pellets in hot water. In general, take the utmost care when handling caustic sodium hydroxide. Be sure to ask the pharmacy for detailed safety instructions. | [revision 422878](https://www.kochwiki.org/w/index.php?oldid=422878) |
| 210556 Glazed Baby Carrots | Source's own warning, translated from German by AI | Heated, melted sugar (or heated honey) can get very, very hot and reach temperatures of over 160 °C (320 °F): danger of splashes and burns! | [revision 425758](https://www.kochwiki.org/w/index.php?oldid=425758) |
| 210877 Hollerröster (Austrian Elderberry Compote) | Source's own warning, translated from German by AI | Made from the dark blue berries of the elder, which are poisonous when eaten raw because they contain the cyanogenic glycoside sambunigrin. Cooked, however, this is a fine compote, traditional and popular in Upper Austria, served with various sweet and savory dishes or on its own for dessert. | [revision 414189](https://www.kochwiki.org/w/index.php?oldid=414189) |
| 220085 Pepparkakor (Swedish Ginger Thins) | What our recipe leaves out | The icing uses raw egg white and is kept at room temperature for up to four weeks. The recipe gives no advice about raw eggs. | our own steps |
| 220103 Salted Caramel Brownies | What our recipe leaves out | The recipe adds butter and cream to melted sugar and doesn't warn about splashing or burns. | our own steps |
| 220167 Basque Burnt Cheesecake | What the original publisher says, in our words | The original page says that the edges of the parchment paper can char above 450°F, and to watch the oven closely. | [King Arthur Baking](https://www.kingarthurbaking.com/recipes/basque-cheesecake-tarta-de-queso-recipe) |
| 220196 Pistachio Semifreddo | What the original publisher says, in our words | The original page says that eating raw or undercooked eggs may raise the risk of illness from food. The 12 egg yolks in this recipe are never heated. | [Food Network](https://www.foodnetwork.com/recipes/semifreddo-recipe-1942905) |
| 220222 Ma'akaron (Lebanese Anise Fritters in Syrup) | What our recipe leaves out | Frozen dough goes into hot oil. The recipe doesn't warn about hot oil. | our own steps |
| 200293 Brown Rice with Other Starches and Vegetables | Warning on the source page (v5.30.1) | The beans must be either pre-soaked for at least 8 hours and boiled briskly for 20 minutes (preferred) or from a can. It is important to soak and pre-cook dried beans. Dried kidney beans will cause nausea, vomiting and diarrhea unless they have been boiled briskly for at least 20 minutes to destroy the very indigestible phytohaemagglutinin that they contain (the slow cooker will not do and can even make things worse). They will then need another 60–90 minutes at a slow simmer to be tender. Tinned kidney beans are quite safe and do not need pre-cooking, as their preparation involves sufficient heat to destroy the toxin. | [Wikibooks, revision 4629917](https://en.wikibooks.org/w/index.php?oldid=4629917) |
| 200367 Carbonara Pasta | Warning on the source page (v5.30.1) | It uses raw eggs, which are not to everyone's taste and should be avoided by pregnant women. | [Wikibooks, revision 4627110](https://en.wikibooks.org/w/index.php?oldid=4627110) |
| 200564 Cola I | Warning on the source page (v5.30.1) | Note that consuming high levels of caffeine can be very dangerous. If you are scaling the recipe up or down, make sure you scale the caffeine accordingly so that the per-serving caffeine amount stays the same or is lower. Absolutely do not use more than triple the listed proportion of caffeine. | [Wikibooks, revision 4636429](https://en.wikibooks.org/w/index.php?oldid=4636429) |
| 201013 Holiday Soda | Warning on the source page (v5.30.1) | Make sure that you use a species of edible pine; some species are toxic. | [Wikibooks, revision 4637709](https://en.wikibooks.org/w/index.php?oldid=4637709) |
| 201028 Homemade Peanut Butter | Warning on the source page (v5.30.1) | For people with peanut allergies, the intense concentration of peanuts in peanut butter can cause fatal anaphylactic shock. Peanut butter is often contaminated with aflatoxin. | [Wikibooks, revision 4636426](https://en.wikibooks.org/w/index.php?oldid=4636426) |
| 201101 Instant Pot Beans | Warning on the source page (v5.30.1) | Be sure any beans containing the toxin phytohaemagglutinin (e.g. kidney beans) are thoroughly cooked to prevent toxicity. | [Wikibooks, revision 4513290](https://en.wikibooks.org/w/index.php?oldid=4513290) |
| 201663 Pepper Soda | Warning on the source page (v5.30.1) | Note that consuming high levels of caffeine can be very dangerous. If you are scaling the recipe up or down, make sure you scale the caffeine accordingly so that the per-serving caffeine amount stays the same or is lower. Absolutely do not use more than triple the listed proportion of caffeine. | [Wikibooks, revision 4601588](https://en.wikibooks.org/w/index.php?oldid=4601588) |
| 202416 Violet Lemonade | Warning on the source page (v5.30.1) | Rinse the flowers. Make sure they are clean, and never pick from somewhere that may treat their lawns with substances toxic to human health. | [Wikibooks, revision 4519083](https://en.wikibooks.org/w/index.php?oldid=4519083) |
| 210271 Coconut Orange Ice Cream | Warning on the source page, our translation (v5.30.1) | Because fresh eggs are used, please eat the ice cream on the day it is made. (German: Da frische Eier verwendet werden, bitte das Eis am gleichen Tag der Herstellung verbrauchen.) | [KochWiki, revision 371921](https://www.kochwiki.org/w/index.php?oldid=371921) |

## 3. Findings without a new note

The source check listed these, but no note was added: either the recipe page already carries the same advice in its food-safety box, or the publisher's advice conflicts with it, or the point concerns cooking results only.

| Recipe | Severity given by the check | Finding |
|---|---|---|
| 53333 Passion fruit mousse | serious | Six raw egg whites, folded into a cooled mixture and chilled; never heated. No caution. |
| 53506 Rice and Beans | serious | Quantity is half a bag of kidney beans; dried or canned not stated. No soaking, boiling time or temperature stated. |
| 52840 Clam chowder | moderate | No line on discarding open or unopened clams. |
| 52982 Spaghetti alla Carbonara | moderate | Eggs are added off the heat; no temperature or caution. |
| 53039 Piri-piri chicken and slaw | moderate | Raw 1.5 kg chicken. No cooked-through check either. |
| 53050 Ayam Percik | moderate | Raw chicken; refrigeration not stated. |
| 53146 Locro | moderate | Soaked dried white beans; simmered, no boil stated. |
| 53152 Pan-fried hake, white bean & chorizo broth | moderate | Soaked dried white beans; simmered 30 minutes, no boil stated. |
| 53307 Beetroot & red cabbage sauerkraut | moderate | About 770 g vegetables with 1 tsp salt, up to five weeks at room temperature; no spoilage check stated. |
| 53358 Chicken Mandi | moderate | Burning charcoal with fat in a covered pot; nothing said about ventilation. |
| 53359 Beef Mandi | moderate | Burning charcoal with fat in a covered pot; nothing said about ventilation. |
| 53403 Muraba-E-Kadu (Pumpkin Jam) | moderate | Pumpkin preserve in jars; no storage place, shelf life or sealing method stated. Contains orange juice and 750 g sugar. |
| 53508 Cassava Cake | moderate | Cassava with no peeling, grating or preparation step. Baked 2-3 hours. |
| 53511 Salt Beef and Beans | moderate | Kidney beans; dried or canned not stated. Reaches a boil, but the boiling time is not stated and no soaking is mentioned. |
| 53527 Achiote Oil (Aceite Achiotado) | moderate | Home-infused oil (annatto seeds) kept at room temperature. No garlic involved. |
| 53537 Pan De Yucca | moderate | Shredded cassava, baked 45-55 minutes. TheMealDB lists it as "Raw Yucca"; ours dropped "raw". No text on cassava type or preparation. |
| 53565 Chicken Lollipop | moderate | Washed chicken, drained but no drying stated, into about 5 inches of oil. |
| 52864 Mushroom & Chestnut Rotolo | minor | Text does not say foraged; no identification or sourcing note. |
| 53110 Sticky Chicken | minor | Raw chicken; fridge offered as the alternative. |
| 53145 Jamon & wild garlic croquetas | minor | Text does not say foraged; no identification or sourcing note. |
| 53422 Num E (Sticky Rice Balls in Sugar Syrup and Coconut Cream) | minor | Taro is listed but no step uses or cooks it. |
| 220037 Cream Cheese-Stuffed Red Velvet Cookies | minor | Cream-cheese filling, baked, kept at room temperature up to 2 days. |
| 220116 Cream Cheese Swirl Brownies | minor | Cream-cheese layer, baked, kept at room temperature up to 2 days. |
| 52831 Chicken Karaage | minor | Present on the original page TheMealDB links to, already missing from TheMealDB text; our import did not drop it. Ours says cooked through, with no temperature. |
| 53077 Cabbage Soup (Shchi) | minor | Present on the original page TheMealDB links to, already missing from TheMealDB text; our import did not drop it. Ours has no storage or reheating text at all. |
| 53129 Norwegian Krumkake | minor | Present on the original page TheMealDB links to, already missing from TheMealDB text; our import did not drop it.  |
| 53306 Pork rib bortsch | minor | Present on the original page TheMealDB links to, already missing from TheMealDB text; our import did not drop it. Only 1 tablespoon of beans; the pot is boiled several times. |
| 53349 Jamaican Pepper Shrimp | minor | Present on the original page TheMealDB links to, already missing from TheMealDB text; our import did not drop it. Chilli burn to skin/eyes. |
| 220007 Supersized, Super-Soft Chocolate Chip Cookies | minor |  |
| 220156 French Silk Pie | minor | Our step keeps the 160 F target; only the reason is missing. |

## 4. What was and was not checked

- Wikibooks: all 2,493 imported pages searched at the imported revision for warning, caution and safety sections, and on 2026-12-25 again with a wider list of danger words anywhere in the text.
- KochWiki: the 896 imported pages searched for warnings, and on 2026-12-25 again with a wider word list; 210495 needs no note because its own step already has the caution.
- TheMealDB: all 780 records compared word for word with our copy; no caution was lost in our import. Original pages behind them: no source link 37; video or social link not opened 4; checked 653; answered with a blank page 9; answered with a home page or general page 16; blocked by robots txt 8; refused or error 34; not found 19.
- Published-recipe-based desserts: all 218 source pages searched, and on 2026-12-25 again with a wider word list, as were the 653 pages behind TheMealDB records.
- 127 original pages behind TheMealDB records were not read, so a warning there would be unknown to us. (v5.30.0 said 102: 25 blank or wrong pages had been counted as checked.)
- The searches used key words. A hazard described without any of those words can have been missed.
- Our original recipes and the Egyptian recipes have no outside source page to compare with.

## 5. Generic food-safety boxes that were wrong

Many imported recipes carry food-safety lines chosen by keyword. Two of the rules matched the wrong words: "minced garlic" counted as minced meat, and "licorice" as rice. The ground-meat line was shown on 324 recipes and is now shown on 205; the rice line no longer appears on the two licorice drinks. The stored data is unchanged; `guideSafety()` in `kitchen.js` filters what is shown. Food-safety boxes now stand before the steps instead of after them.

## 6. For the qualified reviewer

Please start with the ten recipes in section 1, then these three, which stay usable but deserve an early look: 210015 Lye Pretzels (hot lye bath), 53324 Chocolate empanadas (boiling a sealed can), 53506 Rice and Beans (dried kidney beans). Then 200564 Cola I and 201663 Pepper Soda (added caffeine), which are not paused. After that, the recipes marked "not verified" in the app and the "leaves out" rows in section 2.
