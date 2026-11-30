# Release v5.12.4 (photos and corrected photos, 2026-11-30)

This is a photo-only release. No application code changed. `tools/content_check.py --scope` confirms that the app change touches only photos, the manifest, credits, docs and version numbers. The test infrastructure was fixed in the commit just before it (see "Test infrastructure").

## Photos

Coverage rises from 2,722 to 2,750 of 4,151 recipes.

### 21 new photos from the Openverse review

v5.12.3 left 77 recipes whose Openverse candidates had not been reviewed yet. All 77 were reviewed:

- Every candidate was viewed next to the recipe name.
- Where the match was unclear, it was also checked against the recipe's ingredients and method.
- 22 were accepted.
- One was then removed again: the image-content check showed that the Boiled Yellow Split Peas photo is the Flickr original of the Commons photo already shown on Yellow Split Pea Soup.

Rejected candidates included:

- **A different dish:**
  - an Indian carrot halwa for a baked American carrot pudding;
  - pineapple cakes for broiled pineapple;
  - an Indian curry for Cape Malay grilled chicken;
  - a chicken burger for a beef Cajun burger.
- **A different main ingredient:** venison for chicken, broccoli for chicken.
- **Not good enough to show:** dark or messy shots, or a child in the frame.
- **No food at all:** signs, parks, buildings and portraits.

The 21 photos are:

- Breaded Fried Oysters
- Breakfast Casserole
- Breakfast Waffles
- Broccoli Burgers
- Buffalo Chicken Sandwich
- Butterbeer
- California Fusion Peach Salsa
- Campfire S'mores
- Campfire Trout
- Carquinyoli
- Carrot and Raisin Salad
- Central Texan Pinto Beans
- Char Sui
- Char-Broiled Sirloin Steak with Cabernet Butter Sauce
- Cheese Filling for Peynirli Börek
- Chicken Bacon Broccoli Alfredo Spaghetti
- Chicken Marinade
- Chicken Wings Asian Style
- Chicken and Andouille Sausage Gumbo
- Chicken and Pasta Alfredo
- Chikanda

### 7 new photos from Wikimedia Commons (category walk and USDA photos)

Two Commons sources that title searches had missed:

- the "Cuisine of Egypt" category tree (88 categories, about 1,700 files), where many files have generic names;
- 766 USDA recipe photos imported from USDA's Flickr, which are U.S. Government Works and therefore public domain.

69 recipes had candidates, and 7 were accepted after viewing:

- Manti
- Kromb bil Zeit (cabbage cooked in olive oil)
- Salatet Gebna bil Tamatem (white cheese and tomato salad)
- Torshi Mashkal (Egyptian mixed pickles)
- Hummus el Sham (the Alexandrian *halabessa* drink)
- Ahwa Mazbout (Egyptian coffee)
- Three Sisters Soup (USDA, public domain)

Most USDA matches were wrong. For example, "Spicy Chicken Stew" matched an Ethiopian doro wat, but the recipe is a Thai-style curry. Many other matches were school-lunch scenes with people.

### Corrected photos: one photo on two different dishes

Shared photos were reviewed under the owner's policy:

- One photo may stay on several recipes if they make visually the same dish.
- If a recipe's photo shows a different dish, the photo is replaced. Recipes are not left without a photo while waiting for a replacement.

| Shared photo | Decision |
|---|---|
| Burritos; rice pudding and Roz Bel Laban; the two orzo soups; the two loaded potato soups; beef barley and vegetable beef soup; the two meat fattas | Same dish. Kept. |
| Roasted Vegetable & Feta Pasta | Replaced. The old photo is baked feta. |
| Labneh with Za'atar | Replaced. The old photo is a za'atar flatbread. |
| Jalapeño Popper Deviled Eggs | Replaced. The old photo is plain deviled eggs. |
| Lebanese Cabbage Salad and Salatet Malfouf | Replaced. The old source file is a jellyfish and cabbage salad. Both recipes now share one cabbage-and-carrot salad photo, because they are the same dish. |
| Avocado Egg Salad Toast | Replaced. The old photo is a poached egg. |
| Egg Salad Lettuce Wraps | Replaced. The old photo is meat wraps. |
| Kebab Mashwi | Replaced. The old photo is kofta. |
| Picadillo (Mexican, with potatoes) | Replaced. The old photo is Cuban picadillo. Recipe 201677 got it in v5.12.2, and that release's reuse check missed it. |
| Creamy Cajun Chicken Noodle Soup; Crispy Tofu Lettuce Wraps | Not changed yet. Commons has no accurate photo. They keep their current photo until a replacement is found. |

How the replacements are stored:

- Replacements are new files, `img/p<ID>x.jpg`.
- Every old file stays in `img/`.
- `tools/photo-equivalence.json` records each old mapping under "replaced".
- Each new manifest entry says what it replaces.

### Licences and credits

Every new photo is CC0, public domain, CC BY or CC BY-SA. Each is credited on its recipe and in `photo-manifest.json` with the creator, licence and source page.

### Coverage

Egyptian recipes are counted by cuisine here, so the group totals differ slightly from earlier notes.

| | With a photo | Total |
|---|---|---|
| Whole library | 2,750 (66.2%) | 4,151 |
| Egyptian recipes | 86 | 184 |
| Other original recipes | 1,402 | 1,477 |
| Wikibooks recipes | 1,262 | 2,490 |

Still without a photo: 1,401 recipes. These are 98 Egyptian, 75 other original and 1,228 Wikibooks recipes.

`selftest-nav.js` raises its coverage floor to 2,750.

### TheMealDB photos

756 recipes show a TheMealDB photo, on the basis the owner approved earlier. A per-meal audit of all 782 TheMealDB meals found the following:

- The Creative Commons flag and the image-source field are empty on every meal.
- TheMealDB's terms allow artwork to be used in projects only on the paid tier. They also say most artwork is created by its users, without naming the photographers.

So these photos are shown, but their rights are not verified. They are not counted as licensed, and they are the next priority for replacement whenever an openly licensed photo of the same dish is found.

## Test infrastructure (previous commit, no app code)

The phone journeys had dropped to 18 of 35. The same failures happened on the unchanged v5.12.3 code, and the cause was in the test setup.

- **Hidden test tab.**
  - Headless Edge on Windows sometimes marked the tab hidden partway through a run. In one test this happened after about 7 page loads.
  - A hidden page gets no animation frames. The book was never built and page turns never finished.
  - `tools/cdp.mjs` now keeps the tab in front. It also reports any moment the page was hidden as a harness fault, so it can't look like an app failure.
- **Test server.**
  - `python -m http.server` accepts only 5 waiting connections. Test bursts overflowed it, so photos "did not respond" and a script once failed to load ("migrate is not defined").
  - `tools/serve.py` replaces it: the same standard-library file server, with a deep connection queue, listening on both IPv6 and IPv4.
  - It answered 2,030 parallel requests with no failures.
- **Photo response checks** (`selftest.js`, `selftest-nav.js`):
  - They now send at most 6 requests at a time.
  - An HTTP error (missing file) and no response at all are reported separately.
  - A request with no response is retried once, and the number of retries is always shown.
  - Both kinds of failure still fail the check.
- **New `tools/resilience.mjs`.** It really hides the app's tab, as when switching apps or locking the phone, and freezes it, as iOS does. It checks that:
  - a cookbook opened in the background is built and drawn when the app returns;
  - a page turn interrupted mid-animation completes;
  - turning back and forward still works;
  - a turn at the edge of the built pages rebuilds the window correctly;
  - closing and reopening the book in the background works.
  
  The current app passed all 10 checks at both screen sizes with no code change.
- **New `tools/content_check.py`.** Before a photo release it checks:
  - every displayed photo's file, JPEG validity and size;
  - its manifest entry, licence, checksum and credit;
  - reuse across recipes against `tools/photo-equivalence.json`;
  - with `--scope`, that the release changes nothing but photos, docs and version numbers.

## Verified locally (before deploy)

See the commit message. Nothing was tested on a physical iPhone.
