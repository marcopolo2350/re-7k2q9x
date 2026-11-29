# Release v5.11.1 (corrective, 2026-11-28)

Owner authorization: fix the three defects found in the v5.11 preservation checks; nothing else. Not an owner acceptance.
v5.11-premium-audit remains tagged for rollback.

## 1. Sharing codes never delete or overwrite (release blocker)

Before: "Import pasted code" and "Import .json file" in Settings replaced the phone's data with only the fields the
code's whitelist carries, without an undo copy. Cooking history, recipe versions, collections, pantry amounts and dates,
equipment, preferences and other fields were erased.

Now (`safeimport.js`):
- A sharing code (ROSESEATS1) only adds. A field the code does not contain is not touched. An empty field in the code
  removes nothing. Fields a sharing code does not carry (history, versions, collections, pantry amounts and dates,
  equipment, preferences, offline recipes, personal photos stored on the phone) are always kept.
- Records are merged one by one: favorites, pantry and similar lists are united; notes, ratings, links, photos and
  grocery records are added only where the phone has none; planned meals by their id (and not duplicated when the same
  dish is already planned for that meal); own recipes and cookbooks by number. A record that differs from the phone's is
  listed and the phone's version is kept unless the person ticks "Use the code's version".
- An own recipe or cookbook from the other phone that has the same number as a different one here is added under a new
  number, and the code's favorites, plans, notes and cookbook chapters that point at it follow the new number.
- The preview says "Sharing code" and "not a complete backup", and lists what will be added, how many items are already
  identical, what differs, and what is kept. Importing the same code twice: "Nothing will change".
- Confirming goes through the existing protected restore (undo copy, interrupted-restore guard), so Undo import works.
- A complete backup file still replaces what it contains, and now keeps any field the file does not contain.
- Older codes are read with the same validation rules as before.

## 2. Reset everything

Before: the reset state lacked schema fields (`S.inv` and others); Home failed until the app was reopened.
Now the reset uses exactly the initialization of a fresh installation (`freshInstall()`: defaults plus the full
migration), and the screen re-renders at once. The confirmation dialog is unchanged.

## 3. Update now

Before: Update now asked for an update and reloaded immediately; after an outage the reload could still run the old build.
Now (nav.js, sw.js):
- The service worker reports its build when asked; the running build is the worker that served the page.
- Update now downloads the new worker, waits until it is active and controls the page (up to 45 s), then reloads once.
  After the reload the running build is compared with the expected one and the result is shown.
- If the download or activation cannot complete, nothing reloads; Settings says which build is still running, that data
  is unchanged, and offers Try again. Repeated taps run a single update.
- Installing a new version is all-or-nothing: if any file fails to download, the new worker is discarded and the running
  build keeps its complete cache (only a partial new cache is removed).

- Settings and the update notice now agree. In v5.11 the "running build" was read from the newest downloaded cache, so
  after a background download Settings said "up to date" and hid Update now while the old files were still running.
  The running build now comes from the worker that controls the page. The notice names the place:
  "Settings → About this app (at the bottom) → Update now".

Wording in Settings: "Copy sharing code"; the card says a sharing code only adds and that a complete copy is Export full
backup.

## Tests

`selftest-safe.js` (?testenv=1&selftest=safe): 45 checks for the three defects (including the Settings button when a newer build exists). Preservation run on an isolated copy with
real taps, real server outages, an interrupted update and closing the app during an update.

Journey J1 (desktop): the Contents check now verifies that the contents page is actually visible on screen instead of
assuming portrait page numbers (a two-page spread reports page 1). It failed the same way on v5.11 production.

## Not verified

A physical iPhone (Safari or the installed app).
