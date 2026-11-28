# Release v5.11-premium-audit (2026-11-28)

Owner request: split the pork section, audit every photo for match and appeal, test every feature and workflow for a
premium cookbook. Not an owner acceptance.

## Organization

- Pork is now four sections: pork chops & cutlets (9), roast, barbecue & grilled pork (9), Asian pork stir-fries & curries
  (11), sausages, ham & bacon (15). Pork meatballs and cabbage rolls join "Ground meat, meatballs & kofta".
- Recipes that were not pork mains moved to their chapters: molasses baked beans (sides), pork rib borscht and fabada
  (soups, now "Meat soups & stews"), barbecue pork buns, rice paper dumplings, prahok ktis, tomato bread with jamón
  (small plates), arroz al horno and red beans & rice (rice), pork tamales and zapiekanki (sandwiches), bryndzové halušky
  (pasta), tourtière (meat pies). Osso buco and blanquette de veau are under "Veal & game"; "roast aubergine with goat's
  cheese" left lamb. No Meat & Game section is larger than 30.

## Photos

All 103 displayed photos were viewed again next to the recipe name and ingredients. All 103 match their dish. 14 were
hidden for appearance (appliance/brand in frame, cafeteria trays, takeaway boxes, blurry or dark phone photos); 89 remain.
Reasons per photo are in `photo-audit.js`; files stay in the repository. No photo was replaced or sourced.

## Workflow fixes found by tapping through the app

- Closing Cooking Mode now returns to the recipe it was started from (it used to drop you on the screen underneath).
- Recipe screen: the dish, its facts, Start cooking, then four everyday actions (Favorite, Plan, Shop, Book); versions,
  Save to, Help, Build a meal, Save offline, Mark cooked, TikTok and chapter navigation/bookmark are under "More options".
  Before, about 15 controls of equal weight sat between the title and the recipe.
- Search shows cuisines with their proper capitals; personal cookbook covers say "1 recipe", not "1 recipes".

## Hidden defects found by the new release check

`tools/release.py check` now rejects invisible control characters. It found:
- org.js: four `\b` word boundaries had been written as backspace characters in v5.10 (pie, game and pot patterns).
- app.js: one in the grocery-aisle rule since 22 Nov (`wings?\b`).
- selftest-org.js: a literal NUL inside a test regex (harmless, now written as an escape).
Cause: the shell used for scripted edits turns `\\` into `\`; scripted edits now avoid backslash escapes.

## Tap-through journeys (tools/journeys.mjs, every step a real tap, swipe or typed text; iPhone size)

35 checks across 11 journeys: book from the home door, contents, chapter, arrows, swipe back, exit; search from the header,
results, recipe, back to results, open in book; Cooking Mode checklist, steps, timer, close returns to recipe, resume at the
same step; pantry marking and "What can I make?"; recipe to planner, Plan screen, grocery list, ticking an item; paste-import
to saved, searchable recipe; personal cookbook create, add, open in book, print; bookmark; settings version; "What are we
eating?"; Egyptian collection.

## Not verified

A physical iPhone (Safari or the installed app), including iOS Print to PDF.
