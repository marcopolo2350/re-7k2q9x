# Release v5.11.2 (photo restoration, batch 1, 2026-11-29)

Owner directive: restore the original photography; do not remove more photos.

## What was recovered

The original 1,551-recipe release (commit 743f392, before the removal in 5150ef3) was extracted to a local recovery
folder outside the repository: 778 local image files, `photos.js` (recipe-to-photo mapping) and `world.js` (773
TheMealDB recipes with their photo URLs). Nothing in Git history was changed.

## What is restored in this release

- **TheMealDB photos for the around-the-world recipes.** Every one of the 780 TheMealDB photos was viewed on contact
  sheets next to its recipe name: each shows the named dish and is a real, appetizing food photo. They are loaded from
  TheMealDB as its API provides them (the original 2026 behaviour), credited on each recipe as "Photo: TheMealDB
  (themealdb.com)". Large pages use the 700 px original; small list pictures use TheMealDB's small size.
- Where a world recipe already had a displayed, verified Commons photo, that photo stays. Where its Commons photo was
  hidden by the audit, the recipe now shows its own TheMealDB photo instead of a cover.
- No photo was removed.

Library photo coverage: 89 → 845 of 1,587 recipes (756 TheMealDB, 89 Commons).

## Reuse basis and limits

TheMealDB's terms allow using data and artwork returned by its official API, ask for credit, forbid scraping the
website and require a paid key for app-store releases. This app is a private, non-commercial household web app, not an
app-store release. TheMealDB's agent guidance also says publicly released production apps should obtain production
access; that is a judgment call the owner may want to revisit. The images are not copied into the repository.

The 776 other original photos came from web image search (527 different sites: recipe blogs, Pinterest, news sites).
No reuse permission could be found for any of them, so they are kept in the private recovery folder and are not
published. Replacements are being sourced from openly licensed Commons/Openverse photos.

## Tests

`selftest-nav.js`: the audit check now asserts that a hidden library photo is never displayed and that a world recipe
falls back to its own TheMealDB photo. All other checks unchanged.

## v5.11.3 (photo batch 2, 2026-11-29)

104 openly licensed photos (Wikimedia Commons, and Flickr via Openverse; CC0, public domain, CC BY, CC BY-SA) added for
recipes that had no photo. Candidates were found automatically by dish name, then every candidate was viewed on a review
sheet next to the recipe name; only photos that clearly show the named dish were accepted (110 of 136 recipes reviewed;
6 accepted recipes whose earlier photo had been hidden by the audit were left unchanged). Each photo is resized to at most
900 px and re-encoded (removes camera metadata), credited on the recipe and listed in `photo-manifest.json`.
Coverage: 949 of 1,587. New checks in `selftest-nav.js`: coverage floor, every displayed photo credited, every local
photo file exists.

## v5.11.4 (photo batch 3, 2026-11-29)

343 more openly licensed photos, reviewed the same way (each candidate viewed next to the recipe name; rejected: wrong
dish, people or places with the same name, packaging, raw ingredients instead of the dish, unappetizing shots). Includes
Egyptian dishes matched from the Wikimedia Commons "Cuisine of Egypt" category tree (1,914 files scanned), and a second
search with shortened dish names for recipes the first search missed.

Measured in the app: 1,292 of 1,587 recipes (81.4%) show a real photo: 756 TheMealDB, 536 openly licensed local photos.

## Photo accounting since the owner's restoration directive

- Original inventory recovered from Git history (commit 743f392): 778 local files + 773 TheMealDB links = 1,551.
- Restored: 756 TheMealDB photos (the 773 links cover 780 recipes; 24 world recipes keep a verified Commons photo).
- Not restorable: 776 local files from web image search. Each came from a recipe blog, Pinterest or a news site
  (527 sites); none carried a licence permitting reuse, so they stay in the private recovery folder, unpublished.
- Replaced with openly licensed photos: 447 recipes in v5.11.3 and v5.11.4 (Commons, Flickr via Openverse).
- Still without a photo: 295 recipes (66 Egyptian). For 70 the searches found no openly licensed candidate at all;
  for the rest every candidate was rejected on review. They keep the cover until a matching licensed photo exists.
