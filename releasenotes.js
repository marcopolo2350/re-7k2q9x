/* Release notes shown once in "What's new" after an update installs, and in Settings → Release history.
   To announce a future release: add one entry at the TOP with the same version as release.js (tools/release.py release vX).
   Plain language only, and only things that really shipped. `explore` names what "Explore what's new" opens:
   "new" (recipes added in that release), "occasions", "search", or nothing. icon is a name from nav.js ICONS. */
const RELEASE_NOTES = [
  {
    v: "5.24.0", date: "2026-12-06", explore: "new",
    items: [
      ["star", "More sweet treats", "@NEWCOUNT@ new desserts, most of them cookies, plus cakes, pies, brownies, cheesecakes, pastries, puddings and Middle Eastern sweets. Each one names the published recipe it is based on."],
      ["cal", "Holidays & occasions", "Browse recipes for Christmas, Thanksgiving, Easter, Coptic Christmas and Easter, Ramadan, the Eids, birthdays, game day and more. Home shows the next holiday automatically."],
      ["search", "Better recipe discovery", "Search results now have photos, cooking times and what you already have. Tap a group like Cookies or Grilled to narrow them, or open Filters and Sort for more."],
      ["bookmark", "Pick up where you left off", "Open a recipe from your results and go back: you return to the same search, filters and spot in the list."],
      ["book", "A cookbook you can read straight through", "Swipe from the cover through the Contents to the last page. The book offers to continue where you stopped, and the ribbon on each recipe page bookmarks it."],
      ["play", "TikTok on every recipe", "Every recipe has a TikTok button: Find on TikTok searches for that dish, and a video you save on a recipe becomes Watch on TikTok."],
      ["check", "Automatic updates", "The cookbook now updates itself in the background at a quiet moment. You don't need to visit Settings any more."]
    ]
  }
];
