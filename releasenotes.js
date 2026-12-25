/* Release notes: one list used by the automatic "What's new" popup and by Settings → What's New — Update History.
   To announce a future release: add one entry at the TOP with the same version as release.js (tools/release.py release vX).
   It then appears once in the popup after the update installs, and permanently in the history (newest first).
   Plain language only, and only things that really shipped.
   Fields: v (version), date (YYYY-MM-DD), title (one-line summary), items [[icon, heading, text, kind]].
   kind groups the history: "new" (new features), "recipes", "photos", "better" (improvements), "fixed" (fixes).
   explore: what "Explore what's new" opens: "new" (recipes added in that release), "occasions", "search", "history", or nothing.
   popup:false = history only. Releases before 5.24.0 are history only (they predate the popup), written from the release
   notes, tag messages and docs/RELEASE-*.md of the time. Pre-release test builds (v5.0, v5.1) and the internal v5.4.1
   service-worker change are left out; nothing undocumented is described.
   icon is a name from nav.js ICONS. */
const RELEASE_NOTES = [
  {
    popup: false, v: "5.30.1", date: "2026-12-25", title: "Eleven source warnings added, and one more recipe paused",
    items: [
      ["shield", "Citrus Energy Drink is paused for safety", "Its original page has a serious warning about caffeine, and the app showed only the first line. The full warning is there now, and the steps are hidden until a qualified person has checked them. Nothing was deleted.", "fixed"],
      ["shield", "More warnings from the original recipes", "Ten other recipes now show the full caution from their original page: OpenCola, Cola I, Pepper Soda, Brown Rice with Other Starches and Vegetables, Instant Pot Beans, Carbonara Pasta, Holiday Soda, Violet Lemonade, Homemade Peanut Butter and Coconut Orange Ice Cream.", "fixed"]
    ]
  },
  {
    v: "5.30.0", date: "2026-12-24", title: "Safer recipes, honest numbers, and saves you can rely on",
    items: [
      ["shield", "Nine recipes are paused for safety", "The pages they came from carry serious warnings that this app was missing. The warnings are back, and the steps are hidden until a qualified person has checked them. Nothing was deleted.", "fixed"],
      ["bowl", "Change the servings and every amount follows", "Second amounts in brackets, ranges, fractions and amounts inside the steps now change too: 8 tablespoons (113 g) becomes 16 tablespoons (226 g). Times, temperatures and package sizes stay as they are.", "fixed"],
      ["search", "Leaving something out really leaves it out", "Search for gluten free cake, no dairy or eggless, and recipes that contain it are gone. The ones we can't be sure about are left out too, and counted. Gluten and nuts are new under Leave out. This is not an allergy check: always read the labels.", "fixed"],
      ["timer", "See where times and servings come from", "Each recipe says if its time and servings come from the original recipe, were estimated, or were written for this app. Estimates say about.", "new"],
      ["jar", "Ready to cook means ready", "A recipe counts as ready only when you have everything it needs. Small missing things and swaps are listed apart, by name.", "fixed"],
      ["check", "Your changes stay saved", "If the app is open twice, changes made in both are kept. And a backup you cancel no longer counts as a backup.", "fixed"],
      ["cal", "Easier every day", "Meals show their full names and today comes first. Removed something by mistake? Tap Undo. Timers no longer cover Back and Next while you cook.", "better"],
      ["globe", "Arabic cooking mode, complete", "Every cooking screen is now in Arabic, with amounts in the right order.", "fixed"]
    ]
  },
  {
    v: "5.29.0", date: "2026-12-20", title: "Find recipes by dish type, protein and diet",
    items: [
      ["bowl", "Browse by dish type", "On the Recipes tab, choose Main, Side, Soup, Salad, Appetizer, Dessert, Snack, Drink, Bread, Sauces & dips or Basics. Each choice shows how many recipes it has, and you can pick more than one.", "new"],
      ["check", "Choose a protein or a diet", "Pick chicken, beef, steak, pork, lamb, fish, shellfish and more, or Vegetarian or Vegan. A recipe counts only when that protein is a main part of the dish, not a splash of stock.", "new"],
      ["shield", "Leave out what you don't eat", "Leave out seafood, fish, shellfish, chicken, beef, pork, lamb, eggs, dairy and more. This removes every recipe that has it anywhere, even in a stock or a sauce.", "new"],
      ["pot", "Breakfast dishes and stews", "Two switches show only breakfast dishes, or only stews and curries.", "new"],
      ["cal", "The same choices when you plan", "When you add a meal on the Plan tab, the same dish type, protein, diet and leave-out choices are there, next to Suits breakfast and the time chips. They start fresh each time you open it.", "new"],
      ["search", "Exact recipe names come first", "Search for a recipe's full name and that recipe is at the top. Names such as No-Bake Cheesecake are now found as written.", "better"],
      ["help", "Sorted automatically, nothing hidden", "Dish type and protein come from an automatic reading of each recipe, so a few may be off. Recipes not sorted yet are never hidden: they stay in search and are offered under Show them. For your own recipes, protein and diet are read from their ingredients.", "better"]
    ]
  },
  {
    popup: false, v: "5.28.3", date: "2026-12-15", title: "Half-star ratings and a grocery list fix",
    items: [
      ["star", "Half stars for in-between ratings", "A rating saved on the old 1 to 10 scale now shows exactly: a 7 is three and a half stars, not four. Nothing saved was changed.", "fixed"],
      ["cart", "Groceries keep a selected recipe when its leftovers are planned", "A recipe ticked for shopping was dropped from the list if leftovers of the same dish were on the plan. It now stays on the list.", "fixed"]
    ]
  },
  {
    v: "5.28.2", date: "2026-12-15", title: "Cook right now, and automatic dark mode",
    items: [
      ["pot", "What can I cook right now?", "A new button at the top of Home gives three ideas for this time of day, starting with what your pantry already covers, then your favorites and best-rated dishes. There are no filters to set, and Show three others brings more.", "new"],
      ["gear", "Dark mode follows your phone", "The app now switches between light and dark with your phone. In Settings, Appearance lets you choose Automatic, Light or Dark. If you had night mode on, it stays on.", "new"],
      ["check", "Dark mode is easier to read", "Filter chips and a few labels were hard to read in the dark look. They are fixed on every screen.", "fixed"]
    ]
  },
  {
    v: "5.28.1", date: "2026-12-15", title: "Simpler groceries and pantry",
    items: [
      ["cart", "Your grocery list comes first", "The Groceries page now opens on the list. Where the list comes from, the two switches, aisle order, quick-add items, Copy and Clear are together under one Options row.", "better"],
      ["cart", "Share the grocery list", "Share list opens your phone's share sheet so the list goes straight to Messages, WhatsApp or anywhere else. If sharing is not available, it copies the list instead.", "new"],
      ["star", "Five stars everywhere", "Ratings are now five stars on the recipe page too, the same as the cooked screen. Your earlier ratings are kept exactly as saved and simply shown as stars.", "better"],
      ["jar", "A calmer pantry list", "Pantry rows no longer carry an Edit button. Amounts and dates are still there behind the small ⋯ button if you ever want them.", "better"]
    ]
  },
  {
    v: "5.28.0", date: "2026-12-15", title: "Easier meal planning",
    items: [
      ["cal", "Swap a planned meal in one tap", "The ⇄ button on a planned meal now replaces it with a similar recipe straight away. Tap Another for the next idea, Undo to put it back, or Choose to pick one yourself.", "new"],
      ["star", "Fill empty days chooses better", "Fill empty days now picks your favorites and what your pantry covers first, keeps the week varied, and skips hidden recipes and anything you cooked in the last two weeks. You can fill breakfast and lunch as well as dinner, and Undo takes it all back.", "better"],
      ["jar", "Leftovers become tomorrow's lunch", "After you save leftovers on the cooked screen, one more tap puts them on tomorrow's plan as lunch. Leftover meals add nothing to the grocery list.", "new"]
    ]
  },
  {
    v: "5.27.0", date: "2026-12-14", title: "Less work: one-tap rating, an easier pantry, fewer popups",
    items: [
      ["star", "Rate a dish with one tap", "When you finish cooking, the cooked screen now has five stars: tap one and it is rated. Saving leftovers is one button on the same screen instead of a separate question, and notes or a photo are optional.", "new"],
      ["cal", "The planner starts on the right meal", "Adding a meal now starts on the next meal that suits the time of day and is not planned yet, instead of always Dinner.", "better"],
      ["jar", "Pantry in one tap", "After shopping, Add to pantry is now one tap with an Undo, with no checklist to confirm. A nearly empty pantry also shows the ingredients recipes use most, so you can tap what you keep at home.", "new"],
      ["check", "Fewer popups", "Small fixes no longer open this announcement; it now appears for real new features. Everything is still in Settings, in the Update History.", "better"]
    ]
  },
  {
    v: "5.26.1", date: "2026-12-14", title: "A smarter planner",
    items: [
      ["cal", "A smarter Add to the planner", "Choosing a meal now shows the recipes that suit it: pick Dinner and you see dinners, pick Breakfast and you see breakfasts, with a switch for All recipes. You can limit the time to 30 minutes or an hour, and sort by best match (favorites and what your pantry already has first), quickest, pantry match, favorites or A to Z. The list shows 30 at a time with Show more instead of stopping at 40, and picking a recipe keeps your meal unless it does not fit.", "new"],
      ["check", "Each day in meal order", "In the week plan, every day now lists its meals in order: breakfast, lunch, dinner, then snacks.", "better"]
    ]
  },
  {
    v: "5.26.0", date: "2026-12-14", title: "Filter by meal and taste, and more ways to sort",
    items: [
      ["book", "Filter by meal and taste", "The Recipes tab and Favorites now have Breakfast, Lunch, Dinner, Snacks and Desserts, plus Sweet and Savory. Each shows how many recipes it would give, and they combine with search, categories and every other filter, so you can ask for savory snacks or sweet breakfasts. The recipe sources do not say which meal a dish is for, so this is worked out from the dish itself (its type, name and cooking time), and a dish can suit more than one meal.", "new"],
      ["star", "More ways to sort", "Sort recipes by fewest steps, highest rated by you, most cooked, or Z to A. Favorites can now sort by quickest first, highest rated by you, or Z to A as well.", "new"]
    ]
  },
  {
    v: "5.25.6", date: "2026-12-09", title: "Correct chapter counts in the Cookbook tab, and a better knife icon",
    items: [
      ["book", "Correct counts in the Cookbook tab", "The Cookbook tab listed old parts of the book with wrong counts, such as 21 recipes for Rose's originals. It now lists the book's real 16 chapters, from Breakfast & Brunch to Drinks & Beverages, each with its true recipe count, and they add up to the whole book. Tapping a chapter shows its recipes.", "fixed"],
      ["check", "A better knife icon", "The Techniques tile in the Cook tab now shows a proper chef's knife.", "fixed"]
    ]
  },
  {
    popup: false, v: "5.25.5", date: "2026-12-09", title: "Refined Cook tab icons and a line explaining each tool",
    items: [
      ["pot", "Refined icons and short explanations", "The Cook tab tools now have a matching set of fine line icons instead of emoji, and each tool says in one line what it is for. Tips & tricks and Reading voice, which had no icon on some phones, now show theirs.", "better"]
    ]
  },
  {
    v: "5.25.4", date: "2026-12-09", title: "A cleaner Cook tab",
    items: [
      ["pot", "A cleaner Cook tab", "The Cook tab is redesigned: a big card for what you are cooking now (with a progress bar, Resume and Stop), today's planned meals as swipeable cards, and your kitchen tools as a tidy grid of tiles: timers, kitchen help, techniques, tips and tricks, prep plan and reading voice. Stop cooking stays at the top.", "better"]
    ]
  },
  {
    popup: false, v: "5.25.3", date: "2026-12-09", title: "Stop cooking is always in the Cook tab",
    items: [
      ["pot", "Stop cooking is always there", "The Cook tab now has a Stop cooking button at the top, whether or not a recipe is in progress. It asks first, then clears your place in the recipe and any running timers. If nothing is being cooked, it tells you so.", "fixed"]
    ]
  },
  {
    v: "5.25.2", date: "2026-12-09", title: "Stop cooking, more techniques, tips and tricks, and a more natural reading voice",
    items: [
      ["pot", "Stop cooking", "The Cook tab now has a Stop cooking button next to Resume cooking, and cook mode has one at the bottom of every step. It asks first, then clears your place in that recipe. Your timers, saved recipes and notes are not touched.", "new"],
      ["book", "More techniques", "The technique guide grew from 22 to 50 techniques, grouped into knife skills, heat and browning, sauces and flavor, baking and dough, and doneness and safety. Each one has the common mistake to avoid. Everything is in English and Arabic.", "new"],
      ["star", "Tips & tricks", "A new collection of kitchen tips in the Cook tab: flavor, prep, heat, rescuing a dish that went wrong, and food safety. The Cook tab also shows a tip of the day.", "new"],
      ["check", "A more natural reading voice", "Read-aloud now picks the most natural voice your phone has, speaks one sentence at a time with natural pauses, and says quantities the way you would: one and a half cups, 350 degrees Fahrenheit, 3 to 5 minutes. Reading voice in the Cook tab lets you choose the voice and a slower or faster pace. The quality depends on the voices installed on your phone.", "better"]
    ]
  },
  {
    v: "5.25.1", date: "2026-12-08", title: "Recipe numbers, a way back to your place, working Browse buttons, and a fuller What's New",
    items: [
      ["book", "Recipe numbers and a way back", "Every recipe in the Recipes tab now has a number, so you always know where you are in the list. Once you scroll past the search box, a button at the bottom shows your place, for example recipe 214 of 5306, and takes you to the top to search or open TikTok. At the top the same button becomes Back to recipe 214 and returns you to exactly where you were.", "new"],
      ["check", "Browse recipes buttons work", "On the Favorites screen with nothing saved, the Browse recipes button did nothing. It now opens the Recipes tab, and an empty week in the Plan tab has a Browse recipes button too.", "fixed"],
      ["star", "A fuller What's New", "The announcement now groups changes by version in pull-down lists: what is new for you is open and marked NEW, and earlier versions from 5.24 on are one tap away, so nothing is hidden. The button now reads Got it, let me know about the next update; Remind me later works as before.", "better"]
    ]
  },
  {
    v: "5.25.0", date: "2026-12-07", title: "A Recipes tab, TikTok links that open, and English or Arabic",
    items: [
      ["book", "A Recipes tab", "The whole library has its own tab, right after Home: large photos or a list, search, categories and dish types, and filters for cuisine, holidays, main ingredient, cooking time and your pantry that work together. There is a Recently added row, and you can sort by relevance, A to Z, cooking time, newest or best pantry match. Coming back from a recipe keeps your search, filters, loaded results and place. The animated Cookbook stays as it was.", "new"],
      ["check", "TikTok links that open", "Every recipe now shows a TikTok button on its page, in the book and in Cook mode. On the recipe page it had been folded away under More options, and the app tried to open TikTok in a way iPhone blocks. Now it is an ordinary link that opens TikTok in its own window, in the app when it is installed, and your recipe stays where you were. A saved video shows Watch on TikTok with a search link underneath, and you can save, replace or remove your video. If TikTok will not open, Copy the search words gives you the phrase to paste into TikTok's own search.", "fixed"],
      ["globe", "English and Arabic", "Settings now has a Language section. Arabic switches the whole app at once, right to left: every screen and every recipe, including ingredients, directions, chef's tips, substitutions, food safety and variations, with amounts, temperatures and times exactly as in English. Search works in Arabic and English whichever language is shown. Your own recipes and notes stay as you wrote them, and nothing you saved changes.", "new"],
      ["check", "Load more stays put", "Results no longer jump away just as you reach the Load more button: it waits for your tap.", "fixed"],
      ["heart", "The Enchanted Rose, now 3.5 seconds", "Saving a recipe now plays the Enchanted Rose in three and a half seconds instead of eight, with every stage kept: the heartbeat and golden rings, the golden vine and roses, the crystal ruby heart, its flight to Favorites, and the golden wreath with falling petals. Saving is still instant, and you can keep scrolling and tapping while it plays. Removing a favorite now has its own short reverse: a small ruby heart leaves the Favorites tab and dissolves at the heart you tapped. The animation now plays every time, including on the Recipes tab, where a saved recipe no longer jumps to the top of the list.", "better"],
      ["check", "Check before cooking", "When a recipe's source has an amount that looks wrong, such as a garbled number, a size with no number, or °F and °C that do not match, the recipe page shows a Check before cooking box with the amount exactly as published. Servings scaling now also doubles amounts like 1 large egg and 1½ cups, and gives the same amounts in English and Arabic.", "fixed"],
      ["star", "New Since Your Last Visit", "Announcements now cover everything added since you last tapped Got it on this device, in one summary: new additions, new features, and fixes and improvements. Remind me later keeps it for your next visit, and Settings still keeps every release in the Update History.", "new"]
    ]
  },
  {
    v: "5.24.2", date: "2026-12-07", title: "The Enchanted Rose, red Favorites heart, hearts fully visible, iPad layouts, Got it / Remind me later",
    items: [
      ["heart", "The Enchanted Rose", "Saving a recipe now plays an eight-second story: the heart beats ruby red inside spreading rings of gold, a long golden vine grows across the screen and roses bloom along it, the great central rose opens to reveal a large crystal ruby heart, the heart sweeps across the screen to Favorites, and the tab becomes a ruby jewel in a golden wreath as rose petals fall. The recipe is saved straight away, and you can keep scrolling and tapping while it plays. With Reduce Motion on, only the heart changes.", "new"],
      ["heart", "A red heart for your Favorites", "The Favorites tab shows a solid ruby heart whenever you have saved recipes, on every screen, and an outline when the collection is empty.", "new"],
      ["heart", "Hearts fully visible", "The hearts on small recipe photos, such as Recommended for you, were cut off by the photo's rounded corners. On those cards the heart now has its own corner, and every heart shows in full and is easier to tap.", "fixed"],
      ["book", "Made for iPad", "On iPad and other wide screens, recipes open wider with the ingredients beside the directions, search shows three columns, and the week plan, pantry, grocery aisles and recommendations sit side by side.", "better"],
      ["check", "Got it or Remind me later", "Announcements like this one end with two choices: Got it — Don't show again, or Remind me later, which shows it again the next time you open the app. Closing with the X also means later.", "new"]
    ]
  },
  {
    v: "5.24.1", date: "2026-12-07", explore: "history", title: "Update history, Favorites hearts and a save animation",
    items: [
      ["star", "What's New — Update History", "Settings now keeps every release announcement, newest first. Tap a release to see what it brought. It works offline, and reading it never brings back an announcement you already closed.", "new"],
      ["heart", "A signature save animation", "Saving a recipe fills its heart ruby red with a little heartbeat, a few rose hearts and gold sparkles, and a heart that floats to the Favorites tab. Removing one is a quiet return to the outline. With Reduce Motion on, only the heart changes.", "new"],
      ["heart", "Favorites hearts", "A saved recipe now shows a solid red heart everywhere: Home, holiday collections, search, the recipe page, the cookbook and Favorites. Before, some saved recipes showed an empty heart.", "fixed"],
      ["heart", "Hearts stay in step", "Saving or removing a favorite updates every heart for that recipe at once, on every screen.", "fixed"],
      ["home", "Your place on Home", "Saving a favorite from a sideways list on Home no longer jumps the list back to its first card.", "fixed"],
      ["check", "The full v5.24.0 announcement", "If you missed or closed the v5.24.0 announcement, the complete list of what v5.24.0 brought is in the history.", "better"]
    ],
    /* the popup for this release: one combined announcement for everything since 5.23.0 (v5.24.0 + v5.24.1), shown once
       even to people who already closed the v5.24.0 popup; the dated entries above stay in the Settings history */
    announce: {
      since: "5.23.0", title: "What's New in Rose's EATS",
      sections: [
        ["New Additions", [
          ["star", "@NEWCOUNT@ new dessert recipes, including 90 new cookie recipes"],
          ["book", "5,306 recipes now available"],
          ["star", "118 new dessert photographs"],
          ["cal", "20 holiday and occasion collections"],
          ["bowl", "New dessert subcategories, including cookies, cakes, pies, brownies, cheesecakes and pastries"]
        ]],
        ["New Features", [
          ["cal", "Holidays & Occasions", "Discover recipes for holidays, celebrations and special gatherings."],
          ["search", "Improved Recipe Search", "Browse photographs, subcategories, filters and sorting options."],
          ["book", "Animated Cookbook", "Swipe continuously from the front cover to the back cover."],
          ["book", "Expanded Table of Contents", "Browse chapters, subchapters, recipe thumbnails and page numbers."],
          ["bookmark", "Continue Reading", "Pick up exactly where you left off in the cookbook."],
          ["bookmark", "Cookbook Bookmarks", "Save your favorite pages and return to them easily."],
          ["play", "TikTok Recipe Videos", "Watch or search for cooking demonstrations directly from every recipe."],
          ["heart", "Signature Favorites Animation", "Saving a recipe fills its heart ruby red with a heartbeat, rose hearts and gold sparkles, and sends a heart to your Favorites tab."],
          ["check", "Automatic Updates", "Receive improvements automatically without visiting Settings."],
          ["star", "What's New Notifications", "See a one-time announcement whenever the app is updated."],
          ["gear", "Permanent Update History", "Revisit previous announcements anytime in Settings."]
        ]],
        ["Bug Fixes & Improvements", [
          ["check", "Corrected unrelated recipes appearing in search results and dessert categories"],
          ["search", "Removed search result limits so every matching recipe is accessible"],
          ["bookmark", "Fixed Back navigation to restore your exact search results and scrolling position"],
          ["book", "Fixed cookbook swiping through the Table of Contents and between chapters"],
          ["check", "Checked every screen on small iPhones so buttons and navigation controls never overlap"],
          ["shield", "Improved automatic update reliability and offline protection"],
          ["heart", "Fixed Favorites hearts so saved recipes display a solid red heart throughout the app"],
          ["heart", "Improved Favorites synchronization across recipe collections and screens"]
        ]]
      ]
    }
  },
  {
    v: "5.24.0", date: "2026-12-07", explore: "new", title: "Desserts, holidays, smarter search, a continuous cookbook, TikTok and automatic updates",
    items: [
      ["star", "More sweet treats", "@NEWCOUNT@ new desserts, most of them cookies, plus cakes, brownies and bars, pies, cheesecakes, pastries, puddings and Middle Eastern sweets. Each one names the published recipe it is based on, and 118 have openly licensed photos.", "recipes"],
      ["cal", "Holidays & occasions", "Browse recipes for Christmas, Thanksgiving, Halloween, Easter, Coptic Christmas and Easter, Ramadan, the Eids, Valentine's Day, New Year's Eve, birthdays, game day, BBQs and more, grouped by course and dish. Movable dates are worked out each year.", "new"],
      ["home", "Seasonal collection on Home", "Home shows recipes for the next holiday automatically, with a link to every occasion.", "new"],
      ["search", "Search results with photos", "Each result shows its photo, name, type of dish, cooking time, what you already have and a heart. Tap anywhere on a result to open it.", "new"],
      ["signal", "Groups, filters and sorting", "Tap a group like Cookies or Grilled to narrow the results. Filters covers cuisine, dish type, main ingredient, cooking method, time, pantry match, holiday and Favorites, and Sort orders by best match, A to Z, quickest, fewest ingredients or best pantry match.", "new"],
      ["down", "Every result is reachable", "More results load as you scroll, with a Load more button, and the counter shows how many of the total you are seeing. Searches are no longer cut off at 200.", "fixed"],
      ["check", "Recipes in the right group", "Search groups now come from each recipe's own dish type, so a Christmas pork loin is under Christmas and Main dishes, not Cookies.", "fixed"],
      ["bookmark", "Pick up where you left off", "Open a recipe from your results and go back: you return to the same search, filters and spot in the list. The tabs keep their place too.", "better"],
      ["book", "Swipe through the whole cookbook", "Swiping now works everywhere in the book, from the cover through the Contents to the last page. Before, swipes that started on a link or button did nothing.", "fixed"],
      ["book", "A rebuilt Contents", "Desserts has its own sections, like Cookies, Cakes and Pies. Every recipe shows a small photo and its page number, plus sections for Continue reading, your bookmarks and holidays.", "better"],
      ["play", "Continue reading and bookmarks", "The book offers to continue exactly where you stopped. The ribbon on each recipe page bookmarks it, separately from your Favorites.", "new"],
      ["play", "TikTok on every recipe", "Every recipe has a TikTok button on its page, in the book and in Cook mode. Find on TikTok searches for that dish, and a video you save on a recipe becomes Watch on TikTok.", "new"],
      ["check", "Automatic updates", "The cookbook updates itself in the background and switches over at a quiet moment, never while you cook, run a timer or type. Every file is checked first, so a broken download is never used.", "better"],
      ["gear", "What's new, once", "After an update, a short announcement appears once. The Update button in Settings is gone because you no longer need it.", "new"]
    ]
  },
  {
    v: "5.23.0", date: "2026-12-05", popup: false, title: "Every recipe reviewed, clearer screens, Remove recipe",
    items: [
      ["check", "All 5,088 recipes reviewed", "The remaining recipes were reviewed in context, with a second reviewer checking every correction. 80 recipes were re-checked against their original sources: 4 corrected, 76 keep a visible warning.", "recipes"],
      ["shield", "More food-safety notes", "Safety notes now also cover fish, shellfish, raw dishes, raw eggs, organ meats, whole cuts and leftovers.", "better"],
      ["edit", "Units follow through", "Choosing a unit for an ingredient converts the same ingredient in the directions too.", "better"],
      ["gear", "Clearer screens", "Panels have a proper header row, buttons are easier to tap, and the tab bar and Cook header fit narrow screens and large text.", "better"],
      ["trash", "Remove recipe", "You can remove a recipe you don't want, and bring it back from Settings → Removed recipes.", "new"],
      ["warn", "Mismatched photos hidden", "64 photos that didn't show their dish are hidden.", "photos"]
    ]
  },
  {
    v: "5.22.0", date: "2026-12-04", popup: false, title: "Recipe accuracy audit",
    items: [
      ["check", "Accuracy audit of all 5,088 recipes", "Amounts in the ingredients and directions were checked against each other. Corrections were checked against the original sources, and cook notes were added where a source is unclear.", "recipes"],
      ["edit", "Directions scale too", "Changing servings now also scales amounts in the reader and in shared recipe text.", "fixed"],
      ["edit", "Exact metric amounts", "Metric amounts show as exact numbers instead of fractions.", "fixed"]
    ]
  },
  {
    v: "5.21.0", date: "2026-12-04", popup: false, title: "Your own Always on hand list",
    items: [["jar", "Always on hand", "In Pantry you can now choose which staples always count as on hand, and add your own.", "new"]]
  },
  {
    v: "5.20.3", date: "2026-12-04", popup: false, title: "Flour and butter always on hand",
    items: [["jar", "Flour and butter", "Flour and butter count as always on hand.", "better"]]
  },
  {
    v: "5.20.2", date: "2026-12-04", popup: false, title: "Everyday staples count as on hand",
    items: [["jar", "Staples are never missing", "Tap water, ice, salt, black pepper, everyday oil and plain sugar count as always on hand: never shown as missing and never added to the grocery list.", "better"]]
  },
  {
    v: "5.20.1", date: "2026-12-03", popup: false, title: "Remembered conversions and recipe sharing",
    items: [
      ["edit", "Conversions are remembered", "A unit you choose on a recipe is remembered, and kept in backups.", "better"],
      ["globe", "Share a recipe", "Recipes can be shared with a direct link.", "new"],
      ["check", "Back and Close", "Back and Close stay clear of the iPhone's notch and home bar.", "fixed"]
    ]
  },
  {
    v: "5.20.0", date: "2026-12-03", popup: false, title: "Tap a measurement to convert it",
    items: [["edit", "Unit conversion", "Tap any measurement to convert it: °F and °C, gas mark, US and metric volume, weight, length, and cups to grams by ingredient.", "new"]]
  },
  {
    v: "5.19.0", date: "2026-12-03", popup: false, title: "More recipe photos",
    items: [["star", "8 more photos", "8 openly licensed photos, licences checked at the source. 4,849 of 5,088 recipes now have a photo.", "photos"]]
  },
  {
    v: "5.18.0", date: "2026-12-03", popup: false, title: "More recipe photos",
    items: [["star", "32 more photos", "4,841 of 5,088 recipes now have a photo, including 193 of the 225 Egyptian recipes.", "photos"]]
  },
  {
    v: "5.17.0", date: "2026-12-02", popup: false, title: "More recipe photos",
    items: [["star", "54 more photos", "4,809 of 5,088 recipes now have a photo, including 187 of the 225 Egyptian recipes.", "photos"]]
  },
  {
    v: "5.16.0", date: "2026-12-02", popup: false, title: "More recipe photos",
    items: [["star", "93 more photos", "4,755 of 5,088 recipes now have a photo.", "photos"]]
  },
  {
    v: "5.15.0", date: "2026-12-02", popup: false, title: "My Pantry and Add Groceries",
    items: [
      ["jar", "My Pantry", "Pantry opens on just what you have, with search, a category filter, sorting, Edit and Remove.", "new"],
      ["cart", "Add Groceries", "Adding groceries is its own view: search, filter by aisle, and tap to add or remove.", "new"],
      ["star", "241 more photos", "4,662 of 5,088 recipes now have a photo.", "photos"]
    ]
  },
  {
    v: "5.14.2", date: "2026-12-01", popup: false, title: "Photo correction",
    items: [["star", "Corrected photo", "A recipe now shows its replacement photo, which had been left out of the previous release.", "fixed"]]
  },
  {
    v: "5.14.1", date: "2026-12-01", popup: false, title: "677 more photos",
    items: [["star", "677 more photos", "4,172 of 5,088 recipes now have a photo, each reviewed and credited to its photographer.", "photos"]]
  },
  {
    v: "5.14.0", date: "2026-12-01", popup: false, title: "A Favorites screen",
    items: [["heart", "Favorites", "A Favorites tab and a Favorites button on Home open every saved recipe with its photo, with search, a category filter and sorting. Tap the heart to remove one.", "new"]]
  },
  {
    v: "5.13.8", date: "2026-12-01", popup: false, title: "More recipe photos",
    items: [["star", "19 more photos", "From Openverse, each credited to its photographer.", "photos"]]
  },
  {
    v: "5.13.7", date: "2026-12-01", popup: false, title: "More recipe photos",
    items: [["star", "7 more photos", "From Pexels, each credited to its photographer.", "photos"]]
  },
  {
    v: "5.13.6", date: "2026-11-30", popup: false, title: "More Egyptian photos",
    items: [["star", "8 Egyptian photos", "Found by searching Arabic dish names, licences checked at the source. 100 of the 225 Egyptian recipes now have a photo.", "photos"]]
  },
  {
    v: "5.13.5", date: "2026-11-30", popup: false, title: "Shared photos for the same dish",
    items: [["star", "7 more photos", "Dishes that are the same under another spelling now share a photo.", "photos"]]
  },
  {
    v: "5.13.4", date: "2026-11-30", popup: false, title: "More recipe photos",
    items: [["star", "20 more photos", "Found with a search in several languages.", "photos"]]
  },
  {
    v: "5.13.3", date: "2026-11-30", popup: false, title: "More recipe photos",
    items: [["star", "9 more photos", "Found with a search in several languages.", "photos"]]
  },
  {
    v: "5.13.2", date: "2026-11-30", popup: false, title: "Egyptian photos",
    items: [["star", "5 Egyptian photos", "Aish Shamsi, Meshabek, Termes, Shorbet Ful Nabet and Farasheeh now have photos.", "photos"]]
  },
  {
    v: "5.13.1", date: "2026-11-30", popup: false, title: "More recipe photos",
    items: [["star", "49 more photos", "Mostly for the recipes translated from KochWiki.", "photos"]]
  },
  {
    v: "5.13", date: "2026-11-30", popup: false, title: "5,088 recipes",
    items: [
      ["globe", "896 recipes from KochWiki", "Translated and adapted from the German KochWiki, credited per page, with US measures and Fahrenheit added.", "recipes"],
      ["globe", "41 more Egyptian recipes", "Researched Egyptian recipes with their sources listed, bringing the Egyptian collection to 225. They are marked AI-assisted and not kitchen-tested.", "recipes"],
      ["star", "Photo replacements", "319 photos whose rights could not be confirmed were replaced by openly licensed photos.", "photos"]
    ]
  },
  {
    v: "5.12.4", date: "2026-11-30", popup: false, title: "Photos added and corrected",
    items: [["star", "28 more photos, 9 corrected", "9 recipes whose photo showed a different dish now show the right one.", "photos"]]
  },
  {
    v: "5.12.3", date: "2026-11-30", popup: false, title: "342 more photos and a smoother book",
    items: [
      ["star", "342 more photos", "Including new, matching photos for 21 recipes whose photo had been hidden.", "photos"],
      ["book", "Smoother page turns", "The book does less work on each page turn.", "better"]
    ]
  },
  {
    v: "5.12.2", date: "2026-11-29", popup: false, title: "506 more photos",
    items: [["star", "506 more photos", "For the recipes added in 5.12, each viewed next to its recipe before use.", "photos"]]
  },
  {
    v: "5.12.1", date: "2026-11-29", popup: false, title: "More photos for the new recipes",
    items: [["star", "79 more photos", "For the recipes added in 5.12.", "photos"]]
  },
  {
    v: "5.12", date: "2026-11-29", popup: false, title: "4,151 recipes",
    items: [
      ["book", "2,493 recipes from the Wikibooks Cookbook", "Each credited to its source page, with kitchen guidance and food-safety notes.", "recipes"],
      ["globe", "71 more Egyptian recipes", "The Egyptian collection grew from 110 to 184.", "recipes"],
      ["book", "Better chapters", "Recipes are placed in chapters by name, source and main ingredient, and large sections are split by region.", "better"]
    ]
  },
  {
    v: "5.11.4", date: "2026-11-29", popup: false, title: "343 more photos",
    items: [["star", "343 more photos", "Openly licensed and checked against each recipe.", "photos"]]
  },
  {
    v: "5.11.3", date: "2026-11-29", popup: false, title: "104 more photos",
    items: [["star", "104 more photos", "Openly licensed and checked against each recipe.", "photos"]]
  },
  {
    v: "5.11.2", date: "2026-11-29", popup: false, title: "Original photos restored",
    items: [["star", "Original photos back", "The original photos for the world recipes were reviewed and restored, credited on each recipe.", "photos"]]
  },
  {
    v: "5.11.1", date: "2026-11-29", popup: false, title: "Safer sharing, reset and updates",
    items: [
      ["shield", "Sharing codes only add", "Importing a sharing code merges it in and never erases anything, with a preview and Undo.", "fixed"],
      ["gear", "Reset everything", "Reset now starts exactly like a fresh install.", "fixed"],
      ["check", "Update now", "Update now waited for the new version and checked it before switching.", "fixed"]
    ]
  },
  {
    v: "5.11", date: "2026-11-28", popup: false, title: "Tidier chapters and recipe screen",
    items: [
      ["book", "Chapter corrections", "Pork is split into four sections, and recipes in the wrong chapter were moved.", "better"],
      ["pot", "Cooking Mode returns to the recipe", "Closing Cooking Mode takes you back to the recipe you started from.", "fixed"],
      ["plate", "Clearer recipe screen", "The dish, its facts and Start cooking come first, then Favorite, Plan, Shop and Book.", "better"]
    ]
  },
  {
    v: "5.10", date: "2026-11-28", popup: false, title: "Smoother cookbook and fixes",
    items: [
      ["book", "Turning back on iPhone", "Turning back a page in the book works on iPhone.", "fixed"],
      ["book", "Meat & Game", "\"Beef & Lamb\" became Meat & Game, and large vegetable sections were split.", "better"],
      ["pot", "Cooking Mode and print fixes", "Cooking Mode panels, the header and printing were tidied.", "fixed"]
    ]
  },
  {
    v: "5.9", date: "2026-11-28", popup: false, title: "16 chapters, personal cookbooks and the recipe importer",
    items: [
      ["book", "16 chapters and a printed-style Contents", "The cookbook is organised in 16 chapters with a Contents page like a printed book.", "new"],
      ["edit", "Recipe importer", "Paste a recipe's text to add it as your own, with your own photo.", "new"],
      ["book", "Personal cookbooks", "Make your own cookbooks with a title, cover, chapters and notes, and save them as a PDF.", "new"],
      ["search", "Search quick actions", "Search results had Book, Cook, Favorite, Bookmark, Plan and Shop buttons.", "new"]
    ]
  },
  {
    v: "5.7", date: "2026-11-27", popup: false, title: "The animated cookbook is back",
    items: [
      ["book", "One-tap Cookbook and Pantry", "The page-turn Cookbook and Pantry tabs are back, with doors on Home.", "fixed"],
      ["gear", "A warmer look", "Drawn icons replace emojis, with a warm theme, and the release number shows in Settings.", "better"]
    ]
  },
  {
    v: "5.6", date: "2026-11-27", popup: false, title: "Continue reading",
    items: [["bookmark", "Continue reading", "Continue reading, bookmarks and recently viewed lists, which survive restarting the app, and swiping between recipes.", "new"]]
  },
  {
    v: "5.5", date: "2026-11-27", popup: false, title: "Reader navigation",
    items: [["book", "Previous and next", "Move to the previous or next recipe and chapter, with bookmarks and recently viewed.", "new"]]
  },
  {
    v: "5.4", date: "2026-11-27", popup: false, title: "36 Egyptian recipes",
    items: [["globe", "Egyptian batch 1", "36 Egyptian recipes, bringing the collection to 110.", "recipes"]]
  },
  {
    v: "5.3", date: "2026-11-27", popup: false, title: "Search and Contents",
    items: [
      ["search", "Search everywhere", "One search for recipes, chapters, cuisines, pantry and the grocery list.", "new"],
      ["book", "Contents by chapter", "Chapters with expandable sections and recipe counts, plus an Egyptian collection.", "new"]
    ]
  },
  {
    v: "5.2", date: "2026-11-27", popup: false, title: "Household sharing",
    items: [["shield", "Household sharing", "Share the household's cookbook data between phones using files, set up with a 12-word code and a 4-digit check number. No account and no internet service involved.", "new"]]
  },
  {
    v: "5.0.1", date: "2026-11-27", popup: false, title: "Settings fix",
    items: [["gear", "Settings after a restore", "Settings no longer crashes after restoring an older backup.", "fixed"]]
  },
  {
    v: "3.1", date: "2026-11-26", popup: false, title: "Unverified photos removed",
    items: [["star", "Photo clean-up", "Photos that could not be verified were removed, and those recipes show an illustration instead.", "photos"]]
  },
  {
    v: "3.0", date: "2026-11-26", popup: false, title: "Your cooking history and kitchen",
    items: [
      ["edit", "Cooking history", "Cooking history with photos, recipe versions you can compare, and collections.", "new"],
      ["dice", "Pick for me", "Suggestions, Use What We Have, and leftovers with storage advice.", "new"],
      ["jar", "Pantry and planning", "Pantry amounts, aisle order, prep plans and a more flexible planner.", "new"],
      ["box", "Safer backups", "Backups are checked, previewed and can be undone, and include photos.", "better"]
    ]
  },
  {
    v: "2.0", date: "2026-11-26", popup: false, title: "Kitchen assistant",
    items: [
      ["help", "Kitchen guidance", "Storage, reheating, make-ahead, doneness and common mistakes for each recipe, and \"Help! My dish went wrong\".", "new"],
      ["pot", "Cooking mode and timers", "Step-by-step cooking mode with progress and read-aloud, and timers you can pause, adjust and name.", "new"],
      ["timer", "Meal timeline", "Plan several dishes together on one timeline.", "new"]
    ]
  },
  {
    v: "1.0", date: "2026-11-26", popup: false, title: "Chef notes and smarter pantry",
    items: [
      ["knife", "Chef notes", "Which ingredients matter, swaps and tips for every recipe.", "new"],
      ["cart", "Smarter grocery list", "The grocery list is split into must buy, recommended and optional.", "new"],
      ["timer", "Alarms", "Timer alarms repeat until you stop them.", "better"]
    ]
  }
];
