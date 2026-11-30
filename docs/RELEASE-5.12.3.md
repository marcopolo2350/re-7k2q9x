# Release v5.12.3 (photo batch 7 and a page-turn fix, 2026-11-30)

## Photos

342 more recipes now show a real photo. Coverage rises from 2,380 to 2,722 of 4,151 recipes.

**New searches.** This batch covers the 1,771 recipes that had no photo after v5.12.2, using sources earlier passes did not:

- **Wikimedia Commons (all 1,771 recipes).** The search now checks four places:
  - the dish's Commons category, found through Wikidata or a category search;
  - the lead image of the dish's English Wikipedia article;
  - Wikidata entries matched more loosely than before;
  - a full-text search of Commons.
- **Openverse (438 recipes so far).** This is mostly Flickr photos under open licences. It covered:
  - the 228 original and Egyptian recipes still without a photo;
  - the first 210 v5.12 recipes still without one.

  Openverse allows about 1,000 searches a day without an account, so the other v5.12 recipes have not been searched there yet.

The search skipped two kinds of file:

- files already shown in the app;
- files already viewed and rejected for the same recipe.

**Review.** The bar is the same as in v5.12.1 and v5.12.2:

- Every candidate was viewed next to the recipe name.
- A photo was accepted only when it clearly shows that dish, looks appetizing and is well shot.
- Rejected candidates included:
  - packaging, bottles and supermarket shelves;
  - raw ingredients;
  - people, bands, buildings, buses, landscapes and maps;
  - old prints, adverts and recipe cards;
  - a different dish;
  - dark, blurred or unappealing shots.

| | Recipes |
|---|---|
| Searched on Wikimedia | 1,771 |
| With at least one Wikimedia candidate | 676 |
| Wikimedia photo accepted | 246 |
| Searched on Openverse | 438 |
| With at least one Openverse candidate | 264 (207 reviewed in this release; the other 57 are still to be reviewed) |
| Openverse photo accepted | 96 |
| Released | 342 (254 from Wikimedia Commons, 88 from Flickr) |

**Licences of the 342:**

- 107 CC BY 2.0
- 86 CC BY-SA 4.0
- 67 CC BY-SA 2.0
- 30 CC0
- 26 CC BY-SA 3.0
- 10 public domain
- 7 CC BY 4.0
- 4 CC BY 3.0
- 3 CC BY-SA 2.5
- 2 CC BY-SA ported (3.0 Italy, 2.0 Korea)

Every photo is credited on its recipe page and in `photo-manifest.json`, with the creator, licence and source page.

**Replaced photos from the 2026-11-27 audit.** 21 recipes had a photo hidden by that audit because it did not show the dish. They now show a new photo that does, saved as `img/p<ID>r.jpg`. The hidden files stay in the repository, and `photo-audit.js` lists the recipes affected.

**No reuse.** Two checks found no photo in this batch that is shown on another recipe:

- a check of source pages;
- a check comparing the image content of all 1,966 displayed local photos.

One accepted photo turned out to be the Flickr original of a Commons file already used for Creamy Sausage Tortellini Soup. Tomato Tortellini Soup now uses its other matching candidate instead. The 14 photo pairs from v5.11.x reported in v5.12.2 are unchanged, because removing them needs the owner's approval.

### Coverage

| | With a photo | Total | Coverage |
|---|---|---|---|
| Original library | 1,475 | 1,587 | 92.9% (was 88.2%) |
| v5.12 additions | 1,247 | 2,564 | 48.6% (was 38.2%) |
| Whole library | 2,722 | 4,151 | 65.6% (was 57.3%) |

Still without a photo: 1,429 recipes. These are:

- 112 from the original library;
- 1,317 of the v5.12 additions, including 66 of the 71 Egyptian recipes written for v5.12.

Egyptian recipes with a photo now include Lobia, Kofta Dawood Basha and Zarb. For most of the rest, neither Wikimedia nor Openverse had a photo that shows the dish.

The 1,089 v5.12 recipes not yet searched on Openverse are the next step.

## Page-turn fix

The desktop test "turning back past the start of the window works the same way" failed now and then: 2 of 7 runs on the live site at 1280×900, and some runs in earlier releases. While investigating it, logging showed the following:

- The page-turning engine reports two or three page changes for one turn.
- Each report queued its own rebuild of the page window.
- So a single turn near the window edge rebuilt the window up to three times in a row.
- Each rebuild replaces the engine the reader is turning.
- A turn that arrived during that burst could be lost.

`bookwindow.js` now allows only one pending shift. Later reports join it, and the shift checks again, on the page it will centre on, that the window still needs to move. With the fix, each shift rebuilds the window once.

The check itself is unchanged. Its failure message now lists every page reached and how many times the window was rebuilt, so a future failure shows which turn went wrong.

The original failure did not reproduce in 52 instrumented runs before the fix (10 full runs of the `finish` suite on the live site, and 42 isolated backward-turn sequences). So there is no failing run that the fix is proven against. What the fix does remove is the triple rebuild, which the logs showed in every run.

## Tests

- `selftest-nav.js`: the photo coverage floor rises from 2,380 to 2,722, so losing any photo fails the check.
- `selftest-finish.js`: the page-turn checks report the page sequence and the rebuild count.

## Verified locally (before deploy)

See the commit message. Nothing was tested on a physical iPhone.
