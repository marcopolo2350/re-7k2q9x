# Release v5.12.1 (photo batch 5, 2026-11-29)

## Photos

79 more recipes from the v5.12 expansion now show a real photo. The photos come from Wikimedia Commons under CC0,
public domain, CC BY or CC BY-SA. Each is credited on its recipe page and in `photo-manifest.json`.

- **How they were found.** Commons was searched by dish name, and the dish's main image on Wikidata was checked when
  one exists. A candidate was shown for review only when the dish noun appears in the file name.
- **How they were chosen.** Every candidate was viewed next to the recipe name. A photo was accepted only when it
  clearly shows that dish, looks appetizing and is well shot.
  - Rejected: packaging, raw ingredients, people, buildings, landscapes, a different dish, and dull or murky shots.
  - Of the 140 recipes reviewed with candidates, 77 were accepted. Two more had already been approved in an earlier
    review: Salsa and Tarbes Salad.
- **No photo is reused.** None of the 79 photos appears on any other recipe.
- **Egyptian.** Two are Egyptian: Mombar and Fakhfakhina. Most Egyptian home dishes have no openly licensed
  photograph. The searches mostly turned up unrelated places and people, and those were rejected.

| | With a photo | Total | Coverage |
|---|---|---|---|
| Original library | 1,400 | 1,587 | 88.2% (unchanged) |
| v5.12 additions | 474 | 2,564 | 18.5% (was 395) |
| Whole library | 1,874 | 4,151 | 45.1% (was 43.2%) |

The search continues for the other 2,090 new recipes and will be released in further batches.

## Tests

- `selftest-nav.js`: the coverage floor rises from 845 to 1,874. This is stricter: losing a single photo now fails
  the check.

## Verified locally (before deploy)

See the commit message for the exact results. Nothing was tested on a physical iPhone.
