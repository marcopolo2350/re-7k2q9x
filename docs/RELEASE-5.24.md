# Release v5.24.0 (5,306 recipes, 2026-12-06)

## Summary

| | v5.23.0 | v5.24.0 |
|---|---|---|
| Recipes | 5,088 | **5,306** (+218 desserts) |
| Recipes showing a photo | 4,788 | 4,906 (the 4,788 earlier photos unchanged, plus 118 new dessert photos) |
| New desserts without a photo | – | 100 (no openly licensed photo cleared the bar) |
| Recipe audit register rows | 5,088 | 5,306 |

Every existing recipe id, photo, audit warning and personal record is unchanged. The new desserts use ids 220001–220230. Gaps in that range are the 12 drafts that were rejected.

## 1. Discovery (discover.js)
- **Search results:** each result is a card with a thumbnail, name, subcategory, time, what you already have and a Favorites heart. The whole card is tappable.
  - Thumbnails load lazily as you scroll.
  - Recipes without a photo show a plain tinted square, never an emoji or an unrelated photo.
- **Subcategories:** every recipe is classified on the phone from its own title, ingredients, directions and existing data.
  - A recipe can belong to several groups: course, dish type, cooking method, style, and holiday or occasion.
  - Dish types come from the title and core metadata, never from incidental words in a description or serving suggestion.
  - Holiday tags are separate from dish types. A Christmas pork loin is under Christmas and Main dishes, not Cookies.
- **Chips:** the chips above the results show only groups that actually split the current results, with counts.
- **Queries that name a group:** "desserts", "cookies" and "christmas cookies" filter by those tags.
- **Filters and sorting:**
  - Filters: cuisine, dish type, main ingredient, cooking method, cooking time, pantry match, holiday or occasion, and Favorites only.
  - Sorting: relevance, A to Z, quickest, fewest ingredients and best pantry match.
- **All results reachable:**
  - Results load 30 at a time, automatically as you scroll, with a visible "Load more recipes" button as a fallback.
  - The counter reads "Showing X of N recipes".
  - The old 200-result cap in the search engine is removed for recipe results.
- **Where you left off:** opening a recipe from search, a holiday or occasion, or the Contents, then pressing Close or Back, returns to the same list. The query, chips, filters, sort, loaded rows, scroll position and card are all kept, and the card is briefly highlighted.
  - The Menu, Favorites, Pantry and Selected tabs keep their scroll position when you switch tabs.

## 2. Holidays & Occasions
- **Occasions covered:**
  - Holidays: Christmas, Thanksgiving, Halloween, Easter, Coptic Christmas, Coptic Easter, Ramadan, Eid al-Fitr, Eid al-Adha, Valentine's Day, New Year's Eve, Fourth of July, Mother's Day and Father's Day.
  - Occasions: birthdays, Super Bowl and game day, summer BBQs, family gatherings, dinner parties and potlucks.
- **Grouping:** each holiday groups its recipes by course and then by dish type, for example Christmas → Desserts → Cookies. Cuisine and the other filters still apply.
- **Movable dates are calculated each year:**
  - Western Easter: Gregorian computus.
  - Coptic Easter: Julian computus converted to Gregorian.
  - Thanksgiving, Mother's Day (US), Father's Day and the Super Bowl: nth weekday of the month.
  - Ramadan and the Eids: the phone's Umm al-Qura calendar. The day can differ by one where the moon is sighted locally, and the app says so.
- **Home:** shows a seasonal collection for the next holiday within 60 days, plus a link to every occasion.

## 3. 218 new desserts (desserts.js)
**What's in the batch:**

| Group | Recipes |
|---|---:|
| Cookies | 90 |
| Cakes | 30 |
| Brownies and bars | 25 |
| Puddings and frozen desserts | 19 |
| Middle Eastern sweets | 17 |
| Pies and tarts | 13 |
| Pastries | 13 |
| Cheesecakes | 11 |

**Sourcing basis (chosen by the owner):**
- Each recipe is based on one named published recipe, credited on the recipe.
- Ingredient amounts, temperatures, times, pan sizes and yields are as published. Descriptions and directions are written in new words.
- The recipes are not kitchen-tested.

**Independent check:**
- A second reviewer reopened every source page and compared every amount, temperature, time and yield.
- Results: 170 confirmed, 50 corrected, 12 rejected. The rejected ones were 10 near-duplicates of existing recipes, plus 2 whose source omits a needed sub-recipe or amount.
- 42 recipes show the cook a note where the source itself is inconsistent, for example two different bake times.
- Limitation: the reviewer's page reader returns a processed version of the page, so word-for-word copying could only be checked approximately.

**Consistency audit:** the existing recipe audit flagged 8 new recipes. All 8 were checked by hand and are not errors: the step uses part of a larger amount, or the second listing of an ingredient.

**Photos:**
- 118 photos from Wikimedia Commons, licensed CC0, public domain, CC BY or CC BY-SA, credited per recipe.
- Every photo was viewed before it was accepted, and loose matches were removed on a final visual review.
- No photo is reused from the existing library.
- 100 new desserts have no photo.

**Kitchen guidance:** importance, swaps, tips, storage, fix-its and safety are generated by the same rules as the v5.12 library.

## 4. Animated cookbook (cookbook.js, org.js)
**Swipe cause, found in the code.**
- The page-flip engine ignores any touch that starts on a button or link (`clickEventForward`). The Contents page and recipe pages are mostly buttons and links, so swipes there did nothing.
- Slow swipes were also ignored, because they fell outside the engine's swipe window.
- Fix: a listener now turns the page on any clearly horizontal swipe the engine didn't handle. Vertical movement, such as scrolling a recipe, never turns a page.
- The previous and next arrows are unchanged.

**Contents:**
- Generated from the library, so additions, corrections and removals update it automatically.
- Desserts has its own sections: Cookies; Brownies & bars; Cakes & cupcakes; Cheesecakes; Pies, tarts & cobblers; Pastries & doughnuts; Puddings; Ice cream; Candy; Middle Eastern & Egyptian sweets; and more.
- Every recipe row shows a thumbnail and its page number, which opens that page in the book.
- New sections: Continue reading, Bookmarks (with remove buttons) and Holidays & occasions.

**Reading position:**
- What's saved: recipe (by stable id), page, side, chapter and scroll position, stored in the household data.
- When the book is opened, it asks "Continue where you left off?" with three choices: Continue reading, Start from the beginning, or Open the Contents.
- It doesn't ask again if the book was closed less than a minute ago, and never asks for personal cookbooks.
- If the saved recipe was removed, the book opens at the nearest page.

**Bookmarks:**
- A ribbon on every recipe page toggles a bookmark.
- Bookmarks stay separate from Favorites and from the reading position.

## 5. TikTok
- **Every recipe, including personal ones,** has a labelled TikTok button on the recipe page, in the book and in Cook mode:
  - **Find on TikTok:** a dish-specific search. Recipes titled "Native name (English description)" search the native name, and Egyptian recipes with an Arabic name search in Arabic.
  - **Watch on TikTok:** a video link saved on that recipe.
- **Saved links:** saving and replacing a link works as before (`S.tk`, kept in backups). A saved link TikTok reports as gone falls back to the search.
- **What's shipped:** no curated video links. Nothing was invented, and no API key or account is used.

## 6. Automatic updates and What's New
**Service worker:**
- Every precached file is downloaded fresh and checked against the SHA-256 recorded at release, all or nothing.
- A failed or interrupted update leaves the current version running, and it is retried at the next check.
- The app's files are served from one version's verified cache, so old and new files never mix.

**Checks and installs:**
- Updates are checked on open, on return to the app, when the connection comes back, and every 30 minutes while it's visible.
- The app reloads into the new version only at a safe moment: right after launch, after a minute without input, or when backgrounded.
- It never reloads during Cook mode, a running timer, typing or an open form. Where you were is restored afterwards, with a small "Updated" message.

**Settings:** the manual Update section is removed. A quiet version line and Release history remain.

**What's New:**
- Shown once per installed release from `releasenotes.js`. Missed releases are combined into one announcement.
- "Explore what's new" opens the recipes added in that release.
- The acknowledged release is saved in the household data (`seenRelease`). Restoring an older backup never brings an announcement back.

## 7. Verification (local, headless Microsoft Edge with iPhone-size emulation; not a physical iPhone)

| Check | Result |
|---|---|
| Self-test suites (8) at 390×844 mobile and at 1280×900 | 457/457 at each size |
| Real-interaction journeys | 57/57 at each size |
| Background/foreground resilience | 10/10 at each size |
| Layout: 23 screens × 9 cases (320, 375, 390 and 430 portrait; 320 and 390 at 130% text; 667 and 844 landscape, island on either side) | 936/936 |
| Upgrade test (one browser session) | 15/15 |
| `tools/release.py check` | 0 problems |

**What the journeys cover:** search → scroll → open recipe → Back, with every result reachable and no duplicates or gaps (J12). Swiping the book from the cover through the Contents into the first chapter, with a vertical drag not turning the page (J13).

**What the upgrade test covers:**
- v5.23.0 → v5.24.0 installs with no Settings action, with personal data intact.
- What's New appears once and never again.
- A corrupted v5.24.x update is refused by its checksum, and the working version keeps running.
- The app opens offline before and after the upgrade.
- An update that arrives during Cook mode waits, then installs at a quiet moment and restores the open search.

**Defects found and fixed during verification:**
- Leftover form markup in a closed panel would have blocked automatic updates for the rest of a session.
- The ready signal fired before the new modules loaded.
- The Continue popup stayed open after the book's own controls were used.
- The popup overlapped the top bar in landscape.

Results and screenshots are in `verification-v5.24.0/` next to the app folder.
