# v5.30.0: Trust & Reliability upgrade (2026-12-24)

Previous production release and rollback point: v5.29.0, commit `56e0523`.

## What was corrected

| Area | In v5.29.0 | Now |
|---|---|---|
| Recipe safety | Nine recipes lacked serious warnings their source pages carry | The source's warning is shown word for word with its reference; steps, cooking mode, serving changes and suggestions are off until a qualified review. Other source cautions were restored as notes. See `SAFETY-CORRECTIONS.md` |
| Scaling | Second amounts, ranges, "or" amounts, bare numbers and totals inside directions did not change with the servings; many halves were rounded to a wrong fraction | One module (`scale.js`) decides for every number. Package, pan and piece sizes, times, temperatures and rates stay. What can't be decided stays and is marked "(original recipe)" |
| Leaving things out | "gluten free cake", "no dairy", "eggless", Arabic queries and the diet buttons returned recipes that contain the thing | One module (`contains.js`) answers yes, no or unknown from ingredient lines, notes and steps. Yes and unknown are left out, and counted on screen. Gluten and nuts were added to Leave out. Everyday food names in English and Arabic are understood, and a word that is not is said on screen |
| Saved data | A second open window overwrote the first one's changes | Changes from several windows are merged; unreadable data is kept aside, never overwritten |
| Backup | A cancelled share counted as a backup | Only a file that was handed over counts |
| Times and servings | Estimates looked like source values | Five origins are told apart (source, estimate, written for this app, yours, not given); estimates say "about"; the source's own value is shown where it differs. No value was replaced. See `TIME-AND-SERVINGS.md` |
| Ready to cook | Recipes counted as ready with things missing | Ready means everything needed is at home; small gaps and swaps are listed by name |
| Cooking, plan, Arabic | Timers covered Back and Next; meal names were cut; parts of cooking mode and of the Cookbook were in English; in Arabic the Cookbook's two arrows pointed inward; the page-turn hint covered text and buttons on some phones | Corrected |
| Known issues | KI-1 (page turn on portrait tablets), KI-2 (sideways scrolling with enlarged text) | Fixed, see `tools/KNOWN-ISSUES.md` |

## What was not changed

The 5,306 library recipes and their photos are stored exactly as before. So are the Arabic recipe texts, except one phrase used by recipes 53102, 53105, 53202 and 53547, which said "lemon" where the English says "juice of 1" or "zest of 1". Corrections are worked out when a recipe is shown, or live in separate files (`safety.js`, `provenance.js`, `tools/classify/`).

## What is not verified

- No person qualified in food safety has reviewed the nine paused recipes or any other recipe (KI-6).
- Nothing was tested on a physical iPhone or iPad: `IPHONE-CHECKLIST.md`, N1 to N13.
- All reading, sampling and reviewing was done by AI. No person has checked the diet answers, the scaling exceptions or the new Arabic text (KI-7, KI-9, KI-10).

## Going back to v5.29.0

Publish commit `56e0523` again. Saved data stays readable by v5.29.0; a note longer than 1,200 characters would be cut if it is edited there.
