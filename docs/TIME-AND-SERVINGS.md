# Where times and servings come from (Trust & Reliability release)

**No stored time or serving count was changed.** All 5,306 are identical to v5.29.0 (checked by `tools/provenance_check.js`). What changed is what the app says about them.

| Origin | Times | Servings | What the app shows |
|---|---:|---:|---|
| Stated by the source recipe | 1,266 | 1,491 | the number |
| Our own estimate | 3,111 | 2,894 | "about 15 min", "our estimate" |
| Our copy differs from the source | 10 | 2 | "our copy may be wrong", with the source's value |
| Written for this app | 919 | 919 | "written for this app, not independently tested" |
| Entered by you | yours | yours | "entered by you" |
| Checked by a named person | 0 | 0 | nothing is marked as checked |

- 86 times and 211 servings moved from "estimate" to "source", because the source page states a value that includes ours.
- Where the source states another value (780 times, 775 servings), the recipe page shows both. The full list, with the text on the source page, is `time-servings-review.csv`. **Replacing our estimates with those values is a decision for the owner; it was not done.**
- "30 minutes or less" and the other time limits leave out a recipe if its own source says it takes longer.
- Source values were read from the exact imported page version by two separately written programs. One value on which they disagreed was read by eye (200206). KochWiki words were translated by AI. No person has reviewed the values.
- TheMealDB has no fields for time or servings; 12 recipes state servings inside their steps, and those are shown.
- To record a correction or a person's check, use `CHECKED` in `provenance.js`; the original stays in the library file.
