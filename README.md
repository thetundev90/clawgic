# Clawgic

A falling-piece logic game for phones. Open `site/index.html` to play. There is no build step.

- `site/engine.js`: rules, scoring, difficulty numbers, puzzle maker and solver (no drawing)
- `site/puzzles.js`: 30 puzzles, made by `tools/make-puzzles.js`
- `site/plush.js`: draws the plushies, ticket icons and claw; `site/sound.js` makes the sounds
- `site/game.js`, `site/style.css`, `site/index.html`: the game and its screens
- `npm test`: plays it in phone-sized browsers (needs Playwright); `tools/sim.js` checks difficulty

## iPhone app
`npm run sync` copies the game into `ios/` with its fonts, so it works offline. `site/phone.js` saves progress on the phone and adds vibration. `node tools/set-app.js "New Name"` renames the app everywhere, and `node tools/make-icon.js` redraws the icon.

Each push to `main` runs `.github/workflows/iphone.yml`: it plays the game in a test browser, builds the app on a GitHub Mac, and sends it to TestFlight.

To switch TestFlight on:
1. Register the bundle id in `capacitor.config.json` in [Certificates, Identifiers & Profiles](https://developer.apple.com/account/resources/identifiers/list).
2. Add a new iOS app with that bundle id in [App Store Connect](https://appstoreconnect.apple.com/apps).
3. In this repository's Settings, Secrets and variables, Actions, add `ASC_KEY_P8` (the full text of an Admin team key file), `ASC_KEY_ID` and `ASC_ISSUER_ID` as secrets, and `APPLE_TEAM_ID` as a variable.

Never commit the key file.

## Before the public App Store release
- Search the App Store and trademark registers for the name.
- Prepare the store text, screenshots, privacy page, privacy answers and age rating.
- Run the workflow by hand with the mode `public`.

## Kept different on purpose
No four-square pieces, no line clearing, no landing outline, no next-piece preview, a 6 by 8 board. Keep it that way: a US court treated those features as part of Tetris's protected look (Tetris Holding v. Xio, 2012).
