# iPhone test checklist (Rose and Marco)

Use Safari on each iPhone with https://marcopolo2350.github.io/re-7k2q9x/. Tick each item only after you have actually tried it, and note the iPhone model and iOS version.

Before you start: on each phone, open the app's Settings and tap **Export full backup**.

| # | Test | What should happen | Pass? |
|---|---|---|---|
| 1 | **Install:** in Safari tap Share, then **Add to Home Screen**, then open the app from the icon | Opens full screen with the Rose's EATS icon; the passcode works | |
| 2 | **Read-only check:** open the link with `?diag=1` at the end | A list of checks, all green; your data is untouched | |
| 3 | **Layout:** visit each tab: For You, Cookbook, Kitchen, Plan, Shop, Cook | Nothing cut off or overlapping; buttons are easy to tap | |
| 4 | **Cooking mode:** open a recipe and tap **Start cooking**; go through a few steps | Big text; the step's quantities shown; Back and Next work; ✓ marks done steps | |
| 5 | **Screen stays on:** in cooking mode, wait 2 minutes without touching | The top of the screen says "Screen stays on" and the screen doesn't dim. If it dims, note it. | |
| 6 | **Read-aloud:** in cooking mode tap 🔊, then "Read this step" | The step is spoken. If nothing happens, check the mute switch and note it. | |
| 7 | **Timer with the app open:** start a 1-minute timer and keep the app open | Alarm rings and repeats until you tap **Stop**; **Snooze** gives 1 more minute | |
| 8 | **Timer with the screen locked:** start a 1-minute timer, lock the phone, wait 2 minutes, unlock | **Expected limit:** it won't ring while locked. It should ring when you reopen the app. Use the Clock app or Siri for locked-screen alarms. | |
| 9 | **Offline:** turn on Airplane Mode, reopen the app, and browse, plan and use cooking mode | Everything works; only photos you saved for offline show | |
| 10 | **Updates:** after a new release, close the app fully and reopen it twice | The new version appears; favorites, plans and pantry are still there | |
| 11 | **TikTok:** on a recipe tap "Search it on TikTok" (with the TikTok app installed) | Opens the TikTok app, or TikTok in Safari if the app isn't installed | |
| 12 | **Your photo:** after cooking, add a cooking note with a photo from the camera or library | The photo appears on the recipe's "Rose's Kitchen Notes" | |
| 13 | **Backup:** Settings, then **Export full backup** | The share sheet opens; save to Files | |
| 14 | **Restore:** Settings, then **Restore from file**, choosing the saved backup | A preview of counts; after confirming, everything is the same; "Undo last import" appears | |
| 15 | **Leftovers:** Kitchen, What we have, then add a leftover marked "Not sure how it was cooled" | It shows the "can't say it's safe" warning and no recipe ideas | |

Report back: the item numbers that failed and what you saw, with screenshots if possible.

## New in v5.30.0 (about 15 minutes)

These were tested in a desktop browser at phone and tablet sizes, not on a real iPhone or iPad. Please try them on yours.

| # | Test | What should happen | Pass? |
|---|---|---|---|
| N1 | **Update keeps everything:** note how many favorites and planned meals you have, close the app fully, reopen it twice | What's New appears once. The same favorites, plan, pantry, notes and photos are there | |
| N2 | **Backup, cancelled:** Settings, **Export full backup**, then close the share sheet without saving | It does not say a backup was made | |
| N3 | **Backup, saved:** do it again and choose **Save to Files** | It says the backup was made, and the file is in Files | |
| N4 | **Timers while cooking:** start two timers in cooking mode | They sit above **Back** and **Done, next**, and never cover them | |
| N5 | **Undo:** on Plan tap **Remove** on a meal, then **Undo** | The meal comes back on the same day | |
| N6 | **Paused recipe:** search for **Chili Oil** and open it | A red box with the source's warning. The steps are hidden, and there is no way to start cooking it | |
| N7 | **Doubling:** open any recipe, change servings from 4 to 8 | Both amounts on a line double, for example 8 tablespoons (113 g) becomes 16 tablespoons (226 g). Oven temperatures and times stay the same | |
| N8 | **Large text:** iPhone Settings, Accessibility, Display & Text Size, Larger Text, then open the app | Nothing is cut off, and pages do not slide sideways | |
| N9 | **VoiceOver:** turn it on and open a recipe, then cooking mode | Buttons are read by name, and the step is read when you move on | |
| N10 | **iPad, upright:** open the Cookbook and turn about 30 pages forward, then back | Every swipe turns one page | |
| N11 | **Arabic:** Settings, Arabic, then cook a recipe | Everything is in Arabic, and amounts read correctly from right to left | |
| N12 | **Leaving things out:** in Recipes search **no olives**, then **gluten free cake** | A line says what was left out and how many could not be checked. It says this is not an allergy check | |
| N13 | **Grocery amounts:** plan a recipe for 3 times its servings and open Groceries | The amounts match the recipe page at those servings | |

## Household sharing (both phones)

You need both iPhones next to each other. It takes about 20 minutes. Write down anything that looks wrong, even small things.

**Before you start:** on each phone, open **Settings** in the app and tap **Export full backup**. Keep that file. If anything goes badly, it puts the phone back exactly as it was.

**Remember:** sharing is not automatic. A phone only gets the other phone's changes when it opens a file the other phone sent.

| # | Try this | You should see | OK? |
|---|---|---|---|
| S1 | **Sharing is off at first.** On both phones open **Settings** and scroll to **Household sharing** | It says sharing is off and "not automatic syncing", with **Start** and **Join** buttons | |
| S2 | **Create the household.** On Marco's phone tap **Start household sharing**, tap **Marco**, then **Create household code** | 12 words and a 4-digit **check number**. Write the words on paper. It then asks for two of them back | |
| S3 | **Join.** On Rose's phone tap **Join with a code**, tap **Rose**, type the 12 words with spaces, tap **Join** | It says "Joined" and shows a 4-digit check number | |
| S4 | **Compare the check numbers.** Look at both screens (on Marco's phone: Settings, Household sharing) | **The same 4 digits on both phones.** If they differ, a word was mistyped: on Rose's phone open Sharing settings, tap **Turn off household sharing**, and join again | |
| S5 | **First file.** On Marco's phone tap **Send my changes**, then **Create the file and share**. Pick **AirDrop**, then Rose's iPhone | Rose's phone asks to accept the file. Accept it, and choose **Save to Files** if it offers | |
| S6 | **Open it.** On Rose's phone: Settings, Household sharing, **Open a household file**. Pick the file in Files (look in Downloads or Recents) | A preview says **From Marco** and lists what will change. Tap **Open and merge**. Marco's grocery list and pantry now show on Rose's phone | |
| S7 | **Cancel is safe.** Send another file from Marco and open it on Rose's phone, but tap **Cancel** at the preview | "Nothing was changed." The lists are the same as before | |
| S8 | **Send a grocery list.** On Rose's phone add "test lemons" to the grocery list. Tap **Share grocery list**, then **As an encrypted household file**, and send it by **AirDrop** | Marco opens it (as in S6). "test lemons" appears on his list | |
| S9 | **Messages and Files.** Repeat S8, but pick **Messages**. On Marco's phone, press and hold the file in Messages, tap **Save to Files**, then open it from the app | The preview appears and it merges. A file can't be opened straight from Messages, so saving it to Files first is expected | |
| S10 | **Plain text.** Tap **Share grocery list**, then **As plain text**, and send it in Messages | A readable list arrives. It is **not encrypted** and doesn't change the other phone's list. That's expected | |
| S11 | **The same file twice.** Open the file from S8 again on Marco's phone | It says you've opened this file before, and **Nothing new**. Nothing is doubled | |
| S12 | **Eggs at the same time.** On Rose's phone: Kitchen, pantry, tap eggs, type **10** in "How much" and tap **Correct the amount**. Send a file and open it on Marco's phone so both show 10. Now, without sending anything: Rose types **3** and taps **Used**; Marco types **2** and taps **Used**. Then each sends a file and the other opens it | **Both phones show 5 eggs** (not 7 or 8) | |
| S13 | **A recipe and photo.** On Rose's phone add your own photo to a recipe. Tap **Share recipes**, open **Photos**, switch that recipe on, then share by AirDrop | On Marco's phone, after opening it: **Shared with me** shows Rose's photo. Marco's own photo for that recipe (if he has one) is unchanged | |
| S14 | **Offline.** Turn on **Airplane Mode** on one phone. Close the app fully and open it again. Look at recipes, the grocery list, and Settings, Household sharing | Everything works. Sharing doesn't need the internet. AirDrop still works in Airplane Mode if you switch Wi-Fi and Bluetooth back on | |
| S15 | **Turn sharing off.** On one phone: Settings, Household sharing, **Sharing settings**, **Turn off household sharing** | Your recipes, lists, pantry and photos are all still there. Only the items under **Shared with me** go away | |

**Please note** your iPhone model and iOS version. For any step that failed, note what you saw; a screenshot helps.

**The 12 words are private.** Don't post them, put a photo of them in a shared album, or send them along with a file. The 4-digit check number isn't secret; it only catches typing mistakes.
