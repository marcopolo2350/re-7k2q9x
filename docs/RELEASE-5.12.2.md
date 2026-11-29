# Release v5.12.2 (photo batch 6, 2026-11-29)

## Photos

506 more recipes from the v5.12 expansion now show a real photo. This completes the search over all 2,169 new recipes
that had no photo after v5.12. The method and the bar are the same as in v5.12.1:

- **Sources.** Each photo comes from Wikimedia Commons and is credited on its recipe page and in
  `photo-manifest.json`.
- **Licences of the 506:** 168 CC BY-SA 4.0, 118 CC BY 2.0, 83 CC BY-SA 2.0, 47 CC BY-SA 3.0, 41 CC0, 20 public domain,
  10 CC BY 4.0, 9 CC BY 3.0, 7 CC BY-SA 2.5 and 3 CC BY 2.5.
- **Visual review.** Every candidate was viewed next to the recipe name. A photo was accepted only when it clearly shows
  that dish, looks appetizing and is well shot.
- **Rejected candidates.** These included:
  - packaging and bottles;
  - raw ingredients, and spices still in the jar;
  - people, bands, buildings, landscapes and maps;
  - old print adverts and recipe scans;
  - a different dish;
  - dark, blurred or unappealing shots.

  Recipes with no acceptable candidate keep their cover.
- **No photo in this batch is shared with another recipe.** 22 accepted photos were dropped before release:
  - 20 were already shown on another recipe in the app, including Corn Chowder I and Coleslaw I;
  - 2 were the same file chosen for two new recipes: Bua Loi and Thai Rice Balls in Coconut Milk, and Biscuit Cake and
    No-Bake Chocolate Cake. The photo stays on one recipe of each pair.
- **Integration fix.** Fifteen recipes appeared in two candidate lists. The integration script now prefers the list that
  was actually reviewed. All fifteen were checked after download and show the right dish. So did a random sample of 15
  others.

### Search totals for the 2,169 new recipes (v5.12.1 and v5.12.2 together)

| | Recipes |
|---|---|
| Searched | 2,169 |
| No openly licensed candidate whose file name names the dish | 1,029 |
| Candidates viewed | 1,140 |
| Photo accepted and released | 585 (79 in v5.12.1, 506 here) |
| Viewed but no candidate good enough, or the photo was already in use | 555 |

### Coverage

| | With a photo | Total | Coverage |
|---|---|---|---|
| Original library | 1,400 | 1,587 | 88.2% (unchanged) |
| v5.12 additions | 980 | 2,564 | 38.2% (was 18.5%) |
| Whole library | 2,380 | 4,151 | 57.3% (was 45.1%) |

Still without a photo: 1,584 of the v5.12 recipes and 187 of the original library. This includes every Egyptian recipe
written for v5.12 except Mombar and Fakhfakhina: free-licence photographs of those home dishes were not found. The search
used Wikimedia Commons and Wikidata only.

## Found, not changed

14 pairs of recipes from earlier releases (v5.11.x) show the same photo. Most pairs are near-identical dishes, such as
Egyptian Kofta and Kebab Mashwi, or Creamy Rice Pudding and Roz Bel Laban. These were left unchanged because removing
photos needs the owner's approval.

## Tests

- `selftest-nav.js`: the coverage floor rises from 1,874 to 2,380, so losing any photo fails the check.

## Verified locally (before deploy)

See the commit message. Nothing was tested on a physical iPhone.
