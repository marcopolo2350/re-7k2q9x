# Release v5.10-stabilized (2026-11-28)

Stabilization of the v5.9 feature-complete candidate. No new features, no recipe changes. Not an owner acceptance.

## Cookbook performance (bookwindow.js)

The animated book now builds only the front matter, the current spread and 24 pages either side, and rebuilds that
window when the reader nears its edge (after the turn finishes). Same page-flip engine, animation, swipe and corner-drag.
`pf` keeps whole-book page numbers, so contents, picker, chapter/recipe jumps, bookmarks, Continue reading and personal
cookbooks are unchanged.

Measured in headless Edge, iPhone viewport 390x844, CPU throttled 4x, local server:

| | before (v5.9) | after |
|---|---|---|
| Cold open | 2,797 ms | 597 ms |
| Warm open (close, reopen) | 1,503 ms | 279 ms |
| Pages in the DOM | 3,180 | 25 (at most ~60) |
| Elements in the book | 147,847 | 1,567 |
| JS heap after the session | 51 MB | 28 MB |
| Page turn (until the page index changes; includes the 900 ms animation) | 919–935 ms | 572–649 ms |
| Chapter jump / recipe jump | 3 ms / 3 ms | 44 ms / 37 ms (the window is rebuilt at the target) |

## Intermittent test failures: cause and fix

- Egyptian suite: every test loader started on a fixed 1.5 s timer from its own script. egypt.js is script 4 of 37,
  so on slow loads the suite ran before org.js/search.js existed, threw, and never reported (or reported search failures).
  Reproduced with a simulated slow connection (600 ms latency, 200 KB/s): no result. Fixed with an app readiness signal
  (`APP_READY` / `app-ready` event, set by the last script); all seven loaders wait for it. Same slow connection: 35/35.
- "service worker active": checked once, immediately; on a brand-new profile the worker may still be installing.
  Now waits for `navigator.serviceWorker.ready` (up to 20 s) and still requires an active worker.
- The tab bar, header buttons and screens stay hidden until the app is ready (6 s fallback so a failed script can never
  leave a blank screen), so nothing half-initialised can be tapped.

## Organization

- "Beef & Lamb" is now "Meat & Game": beef steaks & roasts; ground beef, meatballs & kofta; beef stews, braises & curries;
  beef stir-fries, grills & skillets; lamb & goat; sausages, ham & bacon; pork chops, roasts & braises; meat pies & pastries.
  The library has no venison, rabbit, boar or veal dishes, so the game section does not appear.
- The three large vegetable sections were split where real groupings exist (potato salads, cabbage slaws, cucumber & tomato
  salads; eggs & cheese, cured meats & boards, fried vegetable bites; creamed & gratin vegetables; bean dishes moved to
  Beans & legumes). Three misfits moved (breadfruit tacos, keto banitsa, Southern tomato pie). 1,587 recipes, each placed once.

## Turning back on iPhone (pre-existing bug, fixed)

On a portrait screen the page-flip library aimed its "previous page" turn at 10 px from the left of the stage, which is
outside the centred single page. The book's back button and the swipe-to-previous-page gesture therefore did nothing on
iPhone-sized screens; only dragging the page corner went back. Confirmed on the tagged v5.9 build (a right swipe stayed on
page 803). The library now aims inside the page; with real touch events a right swipe goes 803 to 802 and a left swipe
returns to 803. The inline library's CSP hash was updated, and `tools/release.py check` now fails if any inline script is
not allowed by its exact CSP hash.

## Visual fixes found at iPhone size

- Cooking Mode panels ("While you wait", "Coming up next", overview) used the class `cf`, which is also the confetti class
  (position: fixed, falling animation). On longer steps they could drift off screen. Renamed; a test now checks they stay
  in the step area.
- Header title no longer wraps when the cart count shows; Cooking Mode header no longer shows text above it.
- Print: no blank page after a recipe that exactly fills its page; no screen borders in print.

## Release safety (tools/release.py)

Replaces hand-written version bumps. `bump` changes only `?v=` numbers in index.html and sw.js and refuses to write if
anything else would change; `add` inserts a new script; `check` validates asset references, the precache list against the
loaded versions, HTML integrity, UTF-8 (no BOM, no garbled text) and `node --check` on every script; `build` runs the
check and regenerates the service-worker VERSION. All writes are byte-exact UTF-8.

## Verified (headless Edge, isolated profiles and an isolated test copy; not a physical iPhone)

- Passcode: in a test copy whose gate uses a test PIN (2468; CSP hash updated to match), tapping a wrong code shows
  "Wrong code" and keeps the gate; the right code opens the app; after reload the gate stays away. Your real code was
  not used.
- Offline (browser set offline): app, 1,587 recipes + personal recipe, book jump to recipe 1,200, search; household data
  byte-for-byte identical.
- Update now on the new build: newer build detected and loaded; household data byte-for-byte identical.
- PDF generated by the browser's print engine from a three-chapter personal cookbook with photographs, a 12-step recipe
  and a family recipe: 14 pages in chapter order, cover, dedication, contents with 6 working internal links to the right
  pages, chapter pages, photographs embedded, long recipe flows across pages, no blank pages.
- Not verified: a physical iPhone, including Print to PDF in iOS Safari.
