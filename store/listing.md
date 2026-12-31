# App Store page

The **App Store page** workflow on GitHub reads this file and `app-store.json`, and fills in App Store Connect. It never submits the app.

- **Name (30 max):** Clawgic
- **Subtitle (30 max):** Stack plushies, solve the rule
- **Second category:** Entertainment
- **Category:** Games, with Puzzle and Casual
- **Keywords (100 bytes max):** logic,claw,plush,brain,stack,cats,rules,daily,offline,think,tickets,animals,match,cute,drop
- **Promotional text (170 max):** Drop plushies with the claw, then clear every group that fits your ticket. Each ticket is a small logic puzzle, and one well-placed bear can clear half the machine.
- **Price:** free, in every country except mainland China and Vietnam, which want a local licence for games
- **Copyright:** the year and the owner's name, in `app-store.json`
- **Links:** in `app-store.json`
- **Screenshots:** `store/screenshots/6.9-inch` and `6.3-inch`. Show the game being played

## Description
Steer the claw, drop the plushies, then play a ticket like "Cats" or "Blue or bears, not both". Every touching group that fits is cleared.

Each ticket is a small piece of logic. The same pile can be a mess for one ticket and just right for the next.

- An endless game that gets harder as you go
- 30 puzzles. Play your tickets in the right order to empty the machine
- A new puzzle every day
- Hold a ticket to see what it would clear
- Hints and undo in every puzzle

Free to play, with ads. Optional purchases: Clawgic Plus removes the banner and full-screen ads and gives a free rescue every game. You can also buy rescues, which clear the top half of a full machine. Your progress stays on your iPhone.

## Notes for App Review
No account is needed. Progress is stored on the device.

How to see the main idea: press Play. Drag to steer the claw, tap to turn the plushies, swipe down to drop. A ticket at the bottom lights up when a touching group of plushies fits its rule. Tap it to clear them. Puzzles, on the home screen, gives you a full machine and a few tickets to play in the right order.

The claw machine is only the setting. There is no betting, and there are no prizes to win.

Ads: a banner on the start screen only, and a full-screen ad between rounds, never during play. An optional video gives one rescue, which clears the top half of a full machine. "Privacy and ads" in the game has the privacy policy, the ad choices and a way to report an ad.

Purchases: press Shop on the start screen. Clawgic Plus is a one-time purchase: no banner or full-screen ads and a free rescue every game. Packs of 5 or 20 rescues clear the top half of a full machine, once per game. Tries at the claw are never sold. Nothing bought is random. New players start with 3 rescues. "Restore purchases" is at the bottom of the shop.

## Before this is sent
- Check that the ads and purchases above match the finished build.
- If anything bought has a random result, change `lootBox` in the age rating to true.

## Age rating
The answers are in `app-store.json`, and are sent only once `ageRatingConfirmed` is true. Nobody gets hurt, so violence is "none". The claw machine takes no bets and gives no prizes, so gambling and simulated gambling are "no" and "none". Advertising is "yes". Everything else is "none" or "no".

## App privacy answers
Apple has no API for these, so they are entered by hand in App Store Connect, under App Privacy. The game itself collects nothing. These are for the version with AdMob ads and come from [Google's list](https://developers.google.com/admob/ios/privacy/data-disclosure).

- **Do you collect data?** Yes
- **Data types:** Coarse Location, Device ID, Product Interaction, Advertising Data, Crash Data, Performance Data
- **Used for:** Third-Party Advertising and Analytics, for each of them
- **Linked to the user:** Crash Data no, the others yes
- **Used to track the user:** No, if ads are non-personalised and the app never asks for tracking permission. Before answering, compare this with the privacy report Xcode makes for the finished build.
