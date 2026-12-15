# Rose's EATS: outstanding defects

Defects that are known, reproduced and not yet fixed. Each stays here until a targeted fix ships with regression tests.

## KI-1: Cookbook page turn is swallowed at the edge of the page window (tablet portrait)

- **Status:** open. First recorded 2026-12-15. Present in v5.27.0, v5.28.2 and v5.28.3; not caused by the v5.28 changes. Earliest affected version not yet identified.
- **Where:** the animated page-turn Cookbook (main book), `bookwindow.js`.
- **What happens:** the book keeps only a window of about 50 pages loaded. On a portrait tablet-sized screen, the page turn that crosses the edge of that window rebuilds the window but does not move the page. The reader stays on the same page; the next turn works normally. Turns in the middle of a window are fine.
- **Failing checks:** `finish` suite, two of 55:
  - "turning past the end of the window keeps going, page by page, showing the right recipe" (pages 22 > 22 > 23 > 24 > 25)
  - "turning back past the start of the window works the same way" (pages 783 > 783 > 782 > 781 > 780)
- **Reproduces at** (headless Edge, with and without touch emulation): 768x1024, 820x1180, 1024x1366. All portrait, one page shown at a time.
- **Does not reproduce at:** 390x844 (phone portrait, 55/55), 1180x820 (tablet landscape, two-page spread, 55/55), 1280x800 (desktop).
- **Steps:** open the Cookbook at one of the sizes above; go to three pages before the end of the loaded window (`pf.turnToPage(__bookwin.b - 3)`, page 22 on first open); turn forward once. Expected page 23, actual page 22 while `__bookwin.builds` goes up by one. Backward: go to recipe 400, then `pf.turnToPage(__bookwin.a + 4)` and turn back once.
- **Run the checks:** `index.html?testenv=1&selftest=finish` at 820x1180.
- **Impact:** about one turn in 25 needs a second swipe on a portrait iPad-sized screen. No data is affected and the right recipe is always shown.
- **Not verified:** reproduced with programmatic turns in headless Edge only; not confirmed with a finger swipe on a physical iPad.
- **Rule for the fix:** change only the window-edge handling in `bookwindow.js`; the two checks above must pass at 768x1024, 820x1180 and 1024x1366, and the whole `finish`, `nav` and `reader` suites must still pass at 390x844 and 1280x800.
