# Release v5.25.0 (2026-12-07)

The three upgrades the owner authorised after v5.24.2:
1. TikTok links that open.
2. A dedicated Recipes tab.
3. Complete English / العربية support.

The tests also gained a real-tap check for Load more. Everything from v5.24.2 stays: the Enchanted Rose, the Favorites corrections, the iPad and device optimisations, What's New and the update history. GitHub Pages hosting stays free: no backend, accounts, keys or paid services.

## 1. TikTok (`v525.js` §1)

### Why recipes had no working TikTok button
- **Hidden:** since the v5.13 recipe-page layout (`finish.js`), the TikTok button was moved into the folded **More options** section on every recipe page.
- **Blocked:** a tap ran script that first sent the page to TikTok's private app address (`snssdk1233://…`), then 1.8 s later replaced the whole app with the TikTok website.
  - When TikTok is not installed, iPhone Safari shows "address is invalid".
  - The installed Home-Screen app silently ignores such addresses.
  - The late replacement is blocked or takes the app away from the recipe.
  - A saved video first waited for a network check, which removes the tap's permission to open a window.

### Why the earlier verification passed
- `selftest.js` checked only that every recipe had a TikTok *address* and that the HTML of **one** recipe page contained the button.
- It never checked that the button was visible, and never tapped it.

### Now
- Every TikTok control is an ordinary link (`<a href target="_blank" rel="noopener">`):
  - on the recipe page, next to the main actions, never folded;
  - on every book page;
  - in Cook mode;
  - in Home's "Search TikTok" and the search "Can't find it?" links.
- The app never navigates away, so the recipe and its scroll position stay unchanged.
- **Addresses:**
  - a saved video opens that video;
  - otherwise `https://www.tiktok.com/discover/<dish-words>`.
- **Why discover addresses:** TikTok's own app-link file (`tiktok.com/.well-known/apple-app-site-association`, read 2026-12-07) lists `/discover/*` and `/@*/video/*` (and not `/search`). On an iPhone with TikTok installed, these links can open the TikTok app; otherwise Safari opens TikTok's page.
  - For dishes without a TikTok topic page, TikTok forwards the discover address to its search for exactly those words.
  - This was checked for English and Arabic phrases.
- **Dish names:**
  - The native name is used for titles like "Barazek (Syrian Sesame Cookies)".
  - Egyptian dishes use their Arabic name.
  - With the Arabic interface, the Arabic dish name is used ("طريقة عمل …").
  - The other language's name is offered as a second link ("Also search …").
- **Saved videos:** a saved video shows **Watch on TikTok**, with a dish-search link always underneath. TikTok's public oEmbed answers the same for deleted and existing videos (checked 2026-12-07), so a deleted video cannot be detected without an account or key.
  - A saved link that TikTok rejects (400/404) switches to the search automatically.
  - Save, replace and remove are on the recipe page.
- Personal recipes get the same links.

## 2. The Recipes tab (`v525.js` §3, `design.css`)

### Navigation
Home · **Recipes** · Cookbook · Favorites · Pantry · Plan · Shop · Cook.
- From 360 px, eight equal tabs (at least 45 px each, measured 49 × 52 on a 390-px iPhone).
- Below 360 px (iPhone SE 1st generation, Slide Over), two rows of four, so no tab shrinks below 44 px or loses its label.
- The animated Cookbook is unchanged and keeps its own tab.

### The page
- **The whole library:** 5,306 recipes plus your own.
- **Layout:** large photos (2 to 5 columns by width) or a list.
- **Search:** the existing search engine.
- **Categories and subcategories:** dish types with counts, then the existing contextual chips.
- **Filters:** cuisine, dish type, main ingredient, cooking method, cooking time, pantry, holiday or occasion, favorites, cookbook part, "only what my kitchen can make" and "recently added". They combine.
- **Recently added:** a row (the v5.24.0 collection) with "See all".
- **Sorting:** relevance, A to Z, cooking time, newest additions, best pantry match and fewest ingredients.
  - "Newest additions" uses what the app records about when recipes joined:
    1. your own recipes;
    2. the v5.24.0 collection;
    3. the v5.13 KochWiki translations;
    4. the v5.12 Wikibooks library;
    5. the original collection.
- **Counts:** accurate.
- **Loading:** results load by themselves, with a visible Load more button.
- **Hearts:** 44 × 44, with the Enchanted Rose.
- **Keeping your place:** the query, filters, loaded results and scroll position are kept when you open a recipe or switch tabs.
- **No duplicate library:** everything reuses the existing library, search engine (`SEARCH`), classification (`tagsOf`/`DTAG`), filters (`applyFilters`), sorting (`sortL`), cards and favourites.
- **What it replaces:** the old "The Menu" list, which was reachable only from the Cookbook screen. Its features moved here:
  - the selected-for-groceries banner;
  - Add a recipe;
  - Search TikTok;
  - Collections;
  - "Only what my kitchen can make";
  - the cookbook-part filter.

### Load more stays tappable (search panel and Recipes tab)
- **Before:** results loaded automatically the moment the button touched the screen, so it jumped down under the finger. v5.24.2's test pressed it from script, which hid this.
- **Now:**
  - Results load automatically only while the button is still below the screen (600 px early).
  - Once the button is on screen it waits for a tap. It loads by itself only after 1.2 s on screen with no finger down.
- **Tests:** real touch taps in WebKit and real taps in the Edge journeys.

## 3. English / العربية (`i18n.js`, `i18n-app.js`, `ar/`, `tools/i18n_build.py`)

### Switching
- **Settings → Language · اللغة** offers English and العربية — Arabic.
- Switching is immediate: no reinstall, restart or data change.
- The choice is a per-device preference (`localStorage re-lang`), not part of your recipe data or backups.

### How it works
- The app keeps building every screen in English from the same data and identifiers.
- A display layer shows the Arabic:
  - interface text from `ar/ui.*.js`;
  - recipe text from `ar/c*.*.js`, looked up by a fingerprint of the exact English sentence.
- Favorites, pantry, grocery lists, meal plans, bookmarks and cooking history use the same identifiers in both languages, so switching never creates duplicates or changes them. The tests confirm this byte for byte.

### What is translated
- **The whole library:** every recipe name, description, "good for" line, ingredient, note, direction, chef's tip, "why it matters" note, substitution, storage and food-safety guide, allergen/risk note and variation. 114,513 distinct English texts.
- **Every screen, panel, dialog, message and announcement:**
  - navigation and Home;
  - categories, holidays and occasions;
  - the cookbook chapters and Contents;
  - Pantry, groceries, the plan, Favorites and bookmarks;
  - Cook mode and timers (read-aloud speaks Arabic);
  - Settings and notifications;
  - What's New and the full Update History;
  - shared recipe text and dialogs.

### Accuracy rules, checked by machine for every recipe sentence
- **Numbers:** every number and fraction is kept exactly as written, in Western digits.
- **Temperatures:** keep `°F` / `°C`.
- **Units:** use one fixed Arabic word each:

  | English | Arabic |
  |---|---|
  | cup | كوب |
  | tbsp | ملعقة كبيرة |
  | tsp | ملعقة صغيرة |
  | g | جرام |
  | oz | أونصة |
  | lb | رطل |
  | ml | مل |
  | l | لتر |
  | inch | بوصة |
  | cm | سم |
- **Meaning is fixed:** no step is merged, split, softened or added, and every safety instruction is kept.
- **Validation:** each batch passed `tr/validate.py` (numbers, temperatures, unit words, no Eastern digits, no leftover English, length sanity) before it was accepted.
- **Second check in the app:** `selftest-v525.js` compares every translated number and temperature in the app itself against the English.

### Amounts, scaling and conversions in Arabic
- Ingredient lines are rebuilt as amount + Arabic unit + Arabic ingredient.
- Directions are translated before the servings scaler sees them, and the scaler understands the Arabic unit words.
- The unit converter (`units.js`) also understands the Arabic unit words, so conversions (including weight ↔ volume for the common ingredients) still work.

### Right-to-left
- The layout mirrors.
- Amounts stay in left-to-right order inside Arabic sentences.
- Arabic text uses the system Arabic fonts (SF Arabic / Geeza Pro on iPhone), with no letter-spacing or slanted text that would break Arabic letter joining.
- **The animated book opens like an Arabic book:**
  - pages turn right to left;
  - swipe right for the next page;
  - the Next arrow is on the left.
  - The engine's own corner drag is off in Arabic (it would run backwards); swipes and the arrows turn the pages.

### Search
- Search works in Arabic and English whichever language is shown.
- **Arabic spelling variants are unified:** أ/إ/آ/ا, ة/ه, ى/ي, ؤ/و, ئ/ي, short vowels and tatweel.
- **Leading ال is ignored.**
- **Common Egyptian and standard synonyms match each other**, for example:

  | One word | Matches |
  |---|---|
  | فراخ | دجاج |
  | رز | أرز |
  | طعمية | فلافل |
  | مكرونة | معكرونة |
  | عيش | خبز |
  | بطاطس | بطاطا |
  | كوسة | كوسا |
  | بتنجان | باذنجان |
  | قشطة | كريمة |

### Your own content
- Your own recipes and notes are never translated; they stay exactly as typed.
- Source credits and original titles stay as published.

### Offline
- All Arabic files are bundled and precached by the service worker.
- File names carry a content hash, so updates download only what changed.

### Future releases
- New recipes and announcements need Arabic text before release.
- `selftest-v525.js` fails if any library text or What's New entry lacks Arabic.

## 4. New Since Your Last Visit (`whatsnew.js`)
Replaces the version-by-version popup with one announcement per device.
- **Per-device record:** each device keeps its own record (`<data key>-wnack` in that device's storage).
  - It is never part of the recipe data, so backups, restoring a backup and household sharing never move it to another device.
  - Automatic updates keep it.
- **Change identifiers:** every change in the release notes has a stable identifier (version + heading).
- **What the popup collects:** every change from an installed release that this device has not acknowledged, in one popup. Nothing newer than the installed app is ever announced.
- **Sections:** New Additions, New Features, and Bug Fixes & Improvements; only sections with something in them are shown.
- **Header:** the date range; version numbers are secondary.
- **Merging:** changes to the same feature appear once, as the newest description, for example:
  - the save animation → The Enchanted Rose;
  - TikTok;
  - announcements;
  - the update history;
  - Favorites hearts.
- **Got it — Don't show again:** acknowledges exactly the changes shown, on this device.
- **Remind me later (and the X):** keeps them for the next app session.
- **Opening the app never marks anything as read.** An update that arrives before Got it joins the same popup.
- **No interruptions:** never over cooking, a running timer, typing, a form or the passcode screen.
- **No empty popups:** there is no popup when nothing new is waiting.
- **Languages:** English and Arabic (right to left). Works offline.
- **Settings → What's New — Update History** still lists every release on its own, dated.

## 5. Corrections made before release (after the owner's review of the draft report)
- **Servings scaling is now identical in English and Arabic.** The English scaler skipped amounts with a word between the number and the unit ("1 large egg", "2 more cups", "1 beaten egg") and misread "1½" as 1.
  - **Fix:** the English scaler (`kitchen.js`) itself was corrected. It now scales those amounts and ignores the second half of a fraction written with a space ("1 /4 tsp").
  - **Arabic follows the English:** `i18n-app.js` finds the same amounts in the Arabic sentence and replaces them with the same scaled value.
  - **Test, not weakened:** `tools/parity.js` compares the scaled amounts of every direction of all 5,306 recipes at double and half servings. 78,340 comparisons, 0 differences.
  - **Where it applies:** directions, Cook mode and the book use the same scaler; the grocery list, shared text and the recipe page use the same amounts.
- **Garbled or contradictory source amounts are flagged on the recipe page** (`amountcheck.js`, English and Arabic: "Check before cooking"). The source text itself is never changed, and nothing is guessed. Checks:
  - digits run together with a letter ("2ß0 g");
  - a size without a number ("-inch piece");
  - a fraction broken by a space ("1 /4 tsp");
  - °F and °C that do not agree;
  - a gas mark that does not match °F.
  - A recipe whose directions contradict its ingredient list has a cook note (one such recipe surfaced by the scaler fix: 53563, 3 cups against 3½ cups of water; the note says to start with 3 and add the extra half cup only if the dough is too stiff).
- **TikTok:** every link now also has a "Copy the search words" button, so the search phrase can be pasted into TikTok if it will not open from a link.
- **Arabic ingredient lines:** 52,208 ingredient lines in the whole library were checked for amount, unit and leftover English. 79 unusual lines ("Two 8-ounce packages…", "sheet gelatin", "1 splash…") were translated by hand. A size such as "5 -inch piece" now keeps its number with the inch.
- **Independent translation review:** a separate reviewer read a sample of 400 translated texts (160 food-safety, allergen and temperature texts, 160 directions, 80 short ones):
  - 0 safety errors;
  - 1 accuracy error (an American "biscuits" ingredient that would read as sweet cookies; corrected);
  - 22 minor wording points;
  - fluency 4 of 5. The main remaining weakness is awkward number-plus-noun phrasing such as "2 ساعة", about 34 items in the sample.

## 6. Late corrections found during final verification
- **The Enchanted Rose now runs 3.5 s (was 8.3 s).**
  - Each stage keeps every effect and is compressed into its own window of the new timeline: heartbeat and rings 0–0.4 s, vine and roses 0.4–1.2 s, crystal heart and ribbons 1.2–2.0 s, flight to Favorites 2.0–2.9 s, wreath, wave and petals 2.9–3.5 s.
  - Measured in WebKit: the stages start at 0.40, 1.21, 2.09 and 2.91 s, and everything is gone at 3.53 s.
  - Saving is still instant; there is no text or sound; reduced motion shows only the heart change.
- **The animation sometimes did not play (a real defect).**
  - On the new Recipes tab the default order put saved recipes first, and the whole page was rebuilt on every tap. The tapped heart jumped to the top of the page, and the animation, which looks for that heart, silently skipped. It failed on 18 of 20 saves in a WebKit test.
  - Browsing order no longer depends on what is saved, and the page changes in place. The animation also plays from where the heart was tapped if the heart has moved. All saves now play it on Home, the Recipes tab, search results and the recipe page.
- **New: removing a favorite plays the reverse.**
  - A small ruby heart leaves the Favorites tab, arcs up to the heart that was tapped and dissolves there as the heart turns to an outline, with a gold ring, a few motes and petals.
  - About 1.3 s from the tab. Under a panel that covers the tab bar (the recipe page, search), it is released at the tapped heart (about 0.65 s).
  - It never blocks touches, respects reduced motion and cleans up completely.
- **Favorites tab heart:** the icon now repaints whenever its state flips, with a quick recheck, so Safari cannot keep a stale red fill. The red outline seen with the Favorites screen open and nothing saved is the selected-tab colour and is by design.
- **The cookbook could not turn pages on iPad in portrait (a real defect, already in v5.24.x).**
  - From about 600 px wide in portrait, the page-flip engine ignores a turn that starts at the top corner. The turn is now repeated from the bottom corner, and the animated curl is still the default wherever the engine supports it.
  - On the largest portrait screens (about 1000 px and wider) the engine lays the page out taller than the screen, so neither corner can be reached. The page then turns **without the curl**, immediately. See the known limitations.
  - Tested at 390, 744, 820, 1024 and 1280 px: forward, back and the arrow all work, and the TikTok link is reachable.
- **Cook notes under the directions now have Arabic.** These are the food-safety notes and the notes about a source's contradictions. 1,353 of 1,358 had none; 327 distinct notes were translated and pass the same accuracy checks. A bilingual audit now covers them.
- **Recipe 53563 (Dominica mastiff bread).**
  - The source contradicts itself: the ingredient list gives 3 cups of water, and step 16 says 3½ cups for the yeast mixture. The note says exactly that.
  - The note's advice (start with 3 cups and add the extra half cup only if the dough is too stiff) is explicitly labelled as a suggestion, not a correction supported by the source.

## Known limitations
- **Cookbook page turns on the largest iPad portrait screens (about 1000 px and wider, such as iPad Pro 13")** happen immediately, without the animated curl. Every page, recipe and TikTok link is reachable. The curl plays on iPhone, on iPad mini, Air and Pro 11" in portrait, and in landscape spreads. A proper fix needs a change to the page-flip layout and is left for maintenance.
- **Arabic fluency:** about 34 sampled items use awkward number-plus-noun wording ("2 ساعة" instead of "ساعتين"), and the dressing/icing terminology is not fully consistent. Both are in the maintenance backlog.
- **Source errors kept as published:** for example 350°F given as gas mark 6 in one source recipe. The Check before cooking box now flags gas-mark mismatches.
- **Physical devices:** nothing was tested on a physical iPhone or iPad; TikTok's own app behaviour is outside the app's control, and the copyable search phrase is the fallback.

## Verification status (what was and was not proven)
Proven by automated tests (details in `verification-v5.25.0/SUMMARY.txt`):
- **All 5,306 recipes translated:** 114,509 texts, with every number, fraction and temperature identical to the English.
- **Same amounts in both languages:** servings scaling gives the same amounts at double and half servings (78,340 comparisons).
- **Ingredient lines:** all 52,208 carry the same amounts in Arabic.
- **Real taps:** TikTok links in WebKit open a TikTok window at the link's address while the app stays on the same recipe and scroll position.
- **Recipes tab:** full library, filters, sorting and browsing position.
- **New Since Your Last Visit:** per-device record, consolidated popup, Got it / Remind me later.
- **Personal data:** saved data is byte-identical after an update and after switching language.
- **Layouts:** English and Arabic layout checks at 24 sizes.

Not proven, and not claimed:
- **No physical iPhone or iPad was used.** Safari's real behaviour, the installed Home-Screen app's hand-off to the TikTok app, the TikTok app itself, real animation smoothness, and the on-screen keyboard are not covered.
- **Arabic fluency is not machine-provable.** Every text passed the automatic accuracy checks, and a separate reviewer read a sample of 400; a native Arabic speaker has not reviewed all 114,509.
- **TikTok cannot tell whether a saved video has been deleted** (no account or key); the search link under it is the fallback.


## Not verified
- Physical iPhone or iPad hardware, including the installed Home-Screen app's hand-off to TikTok and the TikTok app itself. Tests ran in WebKit (Safari's engine) and Microsoft Edge with iPhone and iPad sizes and real touch taps; a separate window opening at TikTok's address was confirmed, but not the TikTok app opening.
- A native Arabic speaker's review of all 114,513 translated texts. Every text passed the automatic accuracy checks and samples were reviewed, but fluency is not machine-provable.
