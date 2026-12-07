# Release v5.24.1 (2026-12-07)

A targeted release with five parts:
- What's New — Update History in Settings;
- one combined What's New announcement;
- correct Favorites hearts everywhere;
- a signature save animation;
- dish types for the new desserts.

Automatic updates, personal data and all other features are unchanged.

## 1. Settings → What's New — Update History (`discover.js`, `design.css`)
- **Placement:** replaces the "Release history" link. The quiet version line stays.
- **Contents:** every release announcement, newest first. Each shows its version, date and a one-line summary.
  - Tap a release to open or close it.
  - Its notes are grouped: New features, Recipes, Photos, Improvements, Fixes.
- **Latest release:** has a Latest Update badge and starts open.
- **Informational only:** reading it never changes `S.seenRelease`, so an announcement that was closed never comes back.
- **Offline:** `releasenotes.js` is in the service worker's checked precache.

## 2. Release notes data (`releasenotes.js`): one source for the popup and the history
- **New fields:**
  - `title`: the one-line summary.
  - A group on each item: `new`, `recipes`, `photos`, `better` or `fixed`.
  - `popup:false`: shown in the history only.
  - `announce`: a combined announcement.
- **Popup rule:**
  - Releases marked `popup:false` never pop up. That covers all 47 historical releases, v1.0 to v5.23.0.
  - When the newest unseen release has an `announce` covering every unseen release, that one announcement is shown instead of a list.
- **History entries:**
  - **v5.24.0** is complete (14 items) and dated 2026-12-07 at the owner's request. The deploy finished at 04:09 UTC on December 7 (11:09 pm US Eastern on December 6), and `docs/RELEASE-5.24.md` keeps the commit date.
  - **Historical releases** are written only from the tag and commit messages and `docs/RELEASE-*.md` of the time.
  - **Left out:** the pre-release test builds v5.0 and v5.1, and the internal v5.4.1.
- **The v5.24.1 popup** is one combined "What's New in Rose's EATS" announcement for everything since 5.23.0, in the owner's three sections: New Additions, New Features, Bug Fixes & Improvements.
  - It is shown once to everyone receiving v5.24.1, including people who closed the v5.24.0 popup. There are never two popups in a row.
  - Close is the main button; "Explore the new recipes" is secondary.
  - Claims checked against the app:
    - 218 desserts, 90 of them cookies (after part 5), 5,306 recipes, 118 dessert photos, 20 occasions.
    - One line was reworded to what was verified: "Checked every screen on small iPhones so buttons and navigation controls never overlap". The layout audit covers 320–430 px, large text and landscape.

## 3. Favorites hearts (`nav.js` favSync, `design.css`)
- **Cause:** screens drew hearts as the text characters "♥" (saved) and "♡" (not saved). The app's emoji-to-icon pass (`iconify`) turned "♥" into the outline heart icon, and "♡" stayed a text outline. So a saved recipe looked unsaved on Home, in holiday collections, on cookbook pages and on the recipe page. Only the v5.24 search cards had their own fill rule.
- **Fix:**
  - `favSync()` finds every favorite control (`data-a="fav"` or `"dFav"` with `data-id`) and replaces any glyph with one heart icon.
  - It sets `fav-on` and `aria-pressed` from `isFav()`, which reads `S.fav`, the one Favorites list.
  - One CSS rule fills the heart in ruby red only when `fav-on` is set. Dark mode uses a brighter red.
  - It runs on every render and DOM change, and straight after every toggle, so all copies of a recipe's heart change together.
- **Home strips:** saving from a sideways strip on Home redrew the screen and jumped the strip back to its first card (an older issue). Redraws of the same tab now keep each strip's scroll position.

## 4. Signature save animation (`nav.js` favFx, `design.css`)
- **Saving (about 0.8 s):**
  - The heart fills ruby red with a heartbeat and spring bounce.
  - Six small rose hearts and five champagne-gold sparkles burst out.
  - A heart floats to the Favorites tab, if the tab bar is visible and uncovered, and the tab pulses.
  - The toast reads "Saved to Favorites" with a filled heart.
- **Removing:** a quiet shrink back to the outline.
- **How it's built:** CSS, inline SVG and the browser's Web Animations, with no library, emoji, sound or confetti. It runs in a layer that ignores touches.
- **Only on taps:** started only from the favorite action, never from rendering, so loading existing favorites never animates. A new tap cancels the previous run.
- **Reduce Motion:** only the heart's state changes.
- **Vibration:** used only where the browser supports it. iPhone Safari does not.

## 5. Dish types for the new desserts (`desserts.js` LIB3_GROUP, `discover.js`)
- **Problem:** the title rules missed 13 of the 90 new cookies. Peanut Butter Blossoms showed as plain "Desserts", and two chocolate-dipped cookies were under "Sauces & dips".
- **Fix:**
  - The dessert build now records each recipe's source dish type (`LIB3_GROUP`). The classifier uses it over the title rules.
  - The recipe data itself is unchanged.
  - The rebuilt `desserts.js` differs from v5.24.0 only by the added `LIB3_GROUP` line. It was rebuilt from the archive.
- **Result:**
  - All 90 cookies, 30 cakes, 25 brownies and bars, 13 pies and tarts, 11 cheesecakes and 13 pastries show their type.
  - All 218 new recipes are desserts.
  - A "cookies" search now finds 197 recipes, up from 186.

## Verification (local headless Microsoft Edge with iPhone-size emulation; not a physical iPhone)
Results and screenshots are in `verification-v5.24.1/` next to the app folder.
- **Self-test suites:** new permanent checks:
  - Update History: order, badge, open and close, dates, the v5.24.0 entry, the popup rule, offline precache.
  - The combined announcement for people who last saw v5.24.0 and v5.23.0.
  - Every new dessert's type.
  - Hearts:
    - Home, the recipe page and search all match `S.fav`.
    - A toggle updates every copy at once.
    - The state is stored in the Favorites list.
    - Redraws never animate.
- **Layout:** the history (open and with an older release expanded) and the combined announcement, at every size, text size and orientation.
- **Upgrade test, v5.24.0 → v5.24.1 in one session:**
  - The update installs itself, and personal data is intact.
  - One combined announcement appears, even after closing v5.24.0.
  - Hearts are correct after the update and offline.
  - After Close the popup never returns, including after reading the history.
  - Offline, the app and the full history open.
