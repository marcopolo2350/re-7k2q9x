/* Photo audit, 2026-11-27: every one of the 124 displayed library photographs was looked at next to its recipe name.
   These did not clearly show the named dish, so they are no longer displayed; the recipe gets its typographic cover.
   Image files and attribution stay in the repository untouched, so a hidden photo can be restored by deleting its line.
   A photo the user added themselves is always shown. Details: docs/PHOTO-AUDIT.md */
/* v5.12.3: recipes 3043, 3088, 3099, 3100, 3103, 3135, 3144, 3156, 3158, 3163, 3177, 3186, 3299, 3502, 3505, 3517, 3526 now show a new, matching photo (img/p<ID>r.jpg); their hidden files are kept. */
/* v5.12.3: recipes 7, 30, 108, 3047 now show a new, matching photo (img/p<ID>r.jpg); their hidden files are kept. */
const PHOTO_HIDE = new Map([
  [9, "a soup, while the recipe is a creamy skillet dish"],
  [52808, "dark restaurant photo, dish not identifiable"],
  [52847, "tomato stew without the beans of a cassoulet"],
  [52850, "dish not identifiable as chicken couscous"],
  [53036, "fry-up plate; no boxty visible"],
  /* Second audit, 2026-11-28: these show the right dish but are not appetizing enough for the cookbook */
  [52769, "appearance: foil takeaway tray"],
  [52770, "appearance: pile of shredded cheese, hands and phone in frame"],
  [52820, "appearance: cafeteria tray"],
  [52881, "appearance: dark, unclear pot"],
  [52935, "appearance: blurry phone photo"],
  [52949, "appearance: takeaway box"],
  [52998, "appearance: takeaway box"],
  [53000, "appearance: blurry, unclear"],
  [53021, "appearance: plastic plate and cutlery, flat light"]
]);
