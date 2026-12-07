# Release v5.24.2 (2026-12-07)

A targeted release after the owner tested v5.24.1 on an iPhone. Five parts:
- The Enchanted Rose;
- hearts fully visible;
- What's New: Got it / Remind me later;
- iPad and wide-screen layouts;
- an Apple device audit.

Nothing else changed.

## What the iPhone test showed, and why the earlier tests missed it
- **"No red heart and no animation":** the phone was still running v5.24.0 at that moment.
  - Updates install in the background and switch over at a quiet moment, so a phone in active use can keep the previous version for a while.
  - The owner's next test on the same phone showed the animation working, without any action.
  - A WebKit (Safari engine) run against the live v5.24.1 also drew the red heart and played the animation.
  - The updater was not changed.
- **"Too fast" and "clipped hearts":** both reported correctly.
- **Second report** (Recommended heart still clipped; animation too fast): the phone was running v5.24.1, because v5.24.2 had not been deployed yet. The owner's further corrections (the heart in its own corner, an 8-second Enchanted Rose with a larger centrepiece, the red Favorites tab heart) were added to v5.24.2 before release.
- **Why the tests passed:** earlier checks ran only in Microsoft Edge with mouse clicks and checked state, not what is drawn. Tap-target size and clipping were never measured on small thumbnails.
- **New permanent WebKit test (`tools/webkit-hearts.mjs`):** real touch taps at any screen size (VW/VH), measuring:
  - the red pixels inside each heart's circle;
  - each animation stage, recorded the moment it appears;
  - clipping and 44 × 44 tap targets on every tab, in light and dark mode;
  - the What's New footer across a reload and new sessions.

## 1. The Enchanted Rose (`nav.js` favFx, `design.css`)
The owner's design replaces the earlier particle animation. After the owner's iPhone test of v5.24.1 asked for more drama, it lasts about 8 s, with a larger centrepiece. It is drawn in one screen-level SVG layer that ignores touches.

**The five stages:**

| Stage | Time | What happens |
|---|---|---|
| Heartbeat | 0–1 s | The heart beats ruby red twice. Three golden rings, each with a soft glow, spread across the screen. A ripple crosses the recipe photo and a gold light traces the card. |
| Enchanted Bloom | 1–3 s | A long golden vine draws itself across the screen (its sideways sweep follows the screen width), with five curled tendrils and twelve leaves. Three roses bloom along it, growing in size, then the large central rose opens fully. Petals drift away. |
| Crystal Heart | 3–4.5 s | The central rose opens to reveal a large faceted ruby heart with a gold rim and highlight. It floats and turns, light sweeps across it, and two ribbons of light rotate slowly around it. Petals float out and points of light shimmer. |
| Magical Journey | 4.5–6.5 s | The heart sweeps across the screen on a wide S-curve to the Favorites tab, shrinking to icon size. The vine dissolves into 140 points of stardust. Petals, small ruby hearts, gold motes and a ribbon of light follow. |
| Grand Finale | 6.5–8.3 s | The Favorites icon becomes a ruby jewel in a large golden wreath of sixteen leaves and eight small roses. A ring of light spreads from the tab, a gold wave crosses the tab bar, and 24 large rose petals fall slowly. The wreath dissolves and the tab is left showing its solid red heart. |

**Sizes:**
- The central rose and the crystal heart are about 42% of the screen's shorter side: about 164 px on a 390-px iPhone, capped at 360 px so they stay a centrepiece on iPad.
- Decoration scales between 0.9× and 1.6×.
- Every path uses the real screen size and element positions.
- **Checked in WebKit** at 390 × 844, 844 × 390, 744 × 1133 and 1366 × 1024: the central rose was fully on screen and at least that size every time. Recorded at full speed: `verification-v5.24.2/animation/`.

**Performance:**
- Transform, opacity and stroke-dashoffset only, with no blur filters on large shapes.
- At 13″ iPad size, a 280-ms stall at the 3-second mark dropped to about 70 ms once the blurs were replaced with wide translucent strokes.
- Up to about 450 SVG nodes at the busiest moment, removed as each stage ends.

**Behaviour:**
- The favorite is saved before anything plays.
- A new tap, removing the favorite, or moving to another screen, panel or the book fades a running animation out.
- If the tab bar is covered, the heart rises and dissolves into stardust and petals instead of the finale.
- Reduce Motion shows only the heart change.
- No text, toast or sound: saving no longer shows "Saved to favorites" ("Removed from favorites" stays).

## 1b. The Favorites tab heart (`nav.js` favTab, `design.css`)
- Solid ruby red (the owner's #ed4562 → #a50930 gradient) whenever Favorites holds a recipe, on every screen.
- An outline when the collection is empty. It updates the moment the last favorite is removed.
- The selected-tab styling stays separate, and the tab returns to solid red after the animation.

## 2. Hearts fully visible (`nav.js` heartify, `design.css`)
- **Cause:** the heart button sat inside the 54-px rounded thumbnail (`.mini.lg`, `overflow:hidden`), which cut off its circle. It was also only 28 × 28.
- **Fix:**
  - On small-thumbnail cards (Recommended for you and others), the heart has its own 44 × 44 space in the card's upper-right corner, and the card's text keeps clear of it.
  - Large photos keep their overlay heart, now also with a 44 × 44 touch target.
  - Dark mode uses a dark circle.

## 3. What's New: Got it / Remind me later (`discover.js`, `design.css`)
- **Sticky footer, clear of the home indicator:**
  - **Got it — Don't show again:** acknowledges the release for good (`S.seenRelease`, kept through restarts, offline use, backups and updates).
  - **Remind me later:** hides it until the app is next opened (sessionStorage).
  - The note "You can always revisit updates in Settings → What's New."
- **The X** counts as Remind me later. **Explore** no longer acknowledges.
- **Each new release** needs its own acknowledgement. Someone who never acknowledged v5.24.1 sees one popup: the v5.24.2 notes above the combined v5.24.0 + v5.24.1 announcement.

## 4. iPad and wide screens (`cookbook.js` detailCols, `design.css`)
Phones are unchanged. From 900 px (iPad portrait and up, and wide Split View windows):
- **Recipe, search, holiday and Contents panels** widen to 1,120 px. Settings and forms stay narrow.
- **The recipe page** puts the ingredients (kept in view) beside the directions. The directions get a 17-px reading size, and the photo is larger.
- **Search** shows two columns, or three from 1,180 px.
- **Two columns for:** plan days, pantry items, grocery aisles and the Recommended for you cards.
- **Home's holiday strips** use larger 196-px cards.
- **From 1,180 px** the main column widens to 1,160 px, and Favorites cards grow.
- **The cookbook:** the existing page-turn book already shows a two-page spread on wide landscape screens. It is unchanged.

## 5. Apple device audit (headless Microsoft Edge and Playwright WebKit with emulated sizes; not physical devices)
- **`tools/layout.mjs` now covers 24 sizes:**
  - iPhone: 320, 375, 390, 430 and 440 portrait, SE 375 × 667 and 568 × 320, 667 and 844 landscape (island left and right), and 130% text;
  - iPad: mini, iPad/Air, Pro 11 and Pro 13 in both orientations, and 130% text on iPad;
  - multitasking: Slide Over 320 and Split View 507, 678 and 981.
- **New checks per screen:** no sideways page scrolling; photo hearts whole and 44 × 44.
- **Found and fixed by the audit:**
  - At 320 px with large text, Home's row of counts (recipes, favorites, selected, in pantry) pushed the page 8 px sideways. The row now wraps.
  - On wide screens the search panel's three columns mean 30 results no longer fill it, so the next results load at once. The counter stays accurate. The large-search journey was updated to expect this and to let loading settle before tapping Load more.
- **Screens covered** at every size:
  - Home, Cookbook, Favorites, Pantry, Plan and Groceries;
  - Settings and Update History;
  - the recipe page (top and scrolled), the remove dialog and the unit menu;
  - Search, search results and filters, Holidays and a holiday;
  - Contents;
  - What's New;
  - Cook mode (two steps);
  - the book: cover, recipe page and the Continue popup.
- **Not verified:**
  - **Physical iPhone or iPad hardware:** Safari's real rendering speed and memory on older devices, and the on-screen keyboard covering controls, which can't be emulated.
  - **"iPhone Duo":** no Apple device by that name could be identified, so no size was added for it.
  - **Performance:** startup, image loading and caching were not changed in this release. The existing lazy loading, cache-first worker and 30-at-a-time result loading still apply.

Results, frames and videos are in `verification-v5.24.2/`. The test summary is in `SUMMARY.txt`.
