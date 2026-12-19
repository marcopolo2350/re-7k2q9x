# Findings from the 2026-12-18 blind sample (not fixed)

Found when the frozen table was scored. The rules were not changed afterwards: these wait for a separately approved correction.

| # | Finding | Effect | Recipes known |
|---|---|---|---|
| 1 | "serrano" not followed by "chile" or "pepper" is read as serrano ham | Minor pork on a meatless dish: wrongly denied vegetarian, wrongly removed by "exclude pork" | Black Bean Soup with Tomato-Tomatillo Salsa (200231), 3499 |
| 2 | "bechamel" is not read as dairy | Dairy mark missing on a chicken dish | Neapolitan Soup (201487) |
| 3 | An alternative offered only in an ingredient's note is not read | "exclude fish" misses a fish-stock option; a fish option is held instead of read | Shrimp Risotto (210142), Gambian Superkanja Soup (200859, already held) |
| 4 | Main versus minor differs from the reviewers | Include filter: one extra main, two missing | Roast Turkey with Stuffing (201855, chicken listed as a main), Neapolitan Soup (201487, chicken minor), Sizzling Sisig (202017, offal minor) |

Still open from before: an unspecified "stock cube" offered in the steps of Vegan Lasagna (52775).

## Found in Stage 3b (the app's own search). FIXED in Stage 3c, branch `stage3c-recipes-tab`, not released

Fixed on 2026-12-18 in `search.js` and `discover.js`: a recipe is always the first result for its own full title, and the leave-out words keep working. `tab_check.py` searches every title and compares a sample of queries with the search as it was. The live app (v5.28.3) still has the fault until this branch is released. The original record follows.

The app's search reads "no X", "without X" and "X-free" as "leave X out". Typing the exact full title of 21 recipes therefore does not list that recipe (for example "No-Bake Cheesecake", "No-Churn Vanilla Ice Cream", "Wheat-Free Baking Mix", "Cookies and Cream Ice Cream", "Fairy Cakes"). Each of the 21 is found by a single word of its title. None is lost. The ids are in `filter-parity.json`. This is how live v5.28.3 behaves; the search code was not touched.

