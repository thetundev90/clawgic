# Clawgic

A falling-piece logic game for phones. Open `site/index.html` to play. There is no build step.

- `site/engine.js`: rules, scoring, difficulty numbers, puzzle maker and solver (no drawing)
- `site/puzzles.js`: 30 puzzles, made by `tools/make-puzzles.js`
- `site/plush.js`: draws the plushies, ticket icons and claw; `site/sound.js` makes the sounds
- `site/game.js`, `site/style.css`, `site/index.html`: the game and its screens
- `npm test`: plays it in phone-sized browsers (needs Playwright); `tools/sim.js` checks difficulty

## iPhone app
`npm run sync` copies the game into `ios/` with its fonts, so it works offline. `site/phone.js` saves progress on the phone and adds vibration. `node tools/set-app.js "New Name"` renames the app everywhere, and `node tools/make-icon.js` redraws the launch screen.

Each push to `main` runs `.github/workflows/iphone.yml`: it plays the game in a test browser, builds the app on a GitHub Mac, and sends it to TestFlight.

To switch TestFlight on:
1. Run the workflow once with the Apple key saved (step 3). It registers the bundle id in `capacitor.config.json` with Apple.
2. Add a new iOS app with that bundle id in [App Store Connect](https://appstoreconnect.apple.com/apps).
3. In this repository's Settings, Environments, `prod`, add `ASC_KEY_P8` (the full text of an Admin team key file), `ASC_KEY_ID` and `ASC_ISSUER_ID` as secrets, and `APPLE_TEAM_ID` as a variable.

Never commit the key file.

## Before the public App Store release
- Search the App Store and trademark registers for the name.
- Prepare the store text, screenshots, privacy page, privacy answers and age rating.
- Run the workflow by hand with the mode `public`.

## Kept different on purpose
No four-square pieces, no line clearing, no landing outline, no next-piece preview, a 6 by 8 board. Keep it that way: a US court treated those features as part of Tetris's protected look (Tetris Holding v. Xio, 2012).

## Ads and purchases (iPhone app only)
- `ads.json`: the AdMob ids. Test and TestFlight builds always use Google's test ids. Only a `public` build uses the real ones, and it stops if they are missing.
- `site/ads.js`: a banner on the start screen, a full-screen ad after every third finished round at most (and 2 minutes apart), optional videos, the consent message and the "Privacy and ads" window.
- `site/shop.js` and `site/shop-items.js`: Apple in-app purchases. Every item id is a product in App Store Connect, such as `com.samirovsky.clawgic.plus`.
- `tools/mock-ads.js`: stands in for AdMob and Apple in the tests.

A `public` build also shows up in TestFlight. Don't tap its ads: Google closes accounts for that. Never ask or reward players for tapping an ad; rewarding a watched video is allowed. `@capacitor-community/admob` is held at 8.3.0 because later versions add a library that uses a private Apple API by default, which Apple can reject.

## App Clip
`ios/App/Clip` is a small demo that iPhones open without installing the game: a small puzzle, then a short round with the claw, then an invitation to get the full game. It has no ads, purchases or data collection.

- [Apple's guidelines](https://developer.apple.com/design/human-interface-guidelines/app-clips) tell App Clips not to use web views. So `Stage.swift` runs the game's own files from `site/` in JavaScriptCore, `canvas.js` turns their drawing into numbers, and SwiftUI draws those. `clip.js` is the demo.
- `tools/check-clip.sh play` plays it in a simulator and compares it with pictures from a browser. `tools/check-clip.sh build` checks its size and identity. GitHub runs both on pull requests.
- After changing the drawings on purpose, run `tools/clip-scenes.js` to make new pictures.
- The clip travels inside the app, so `tools/build-ios.sh` sends both to Apple. To let testers open it, run the App Store page workflow with `clip` and the build number.
- `store/clip-card.png` and `store/clip-card.md` are for the App Clip section in App Store Connect.
- Its fonts are under the SIL Open Font Licence, see `ios/App/Clip/Fonts`.
