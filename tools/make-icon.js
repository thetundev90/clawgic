// Draws the launch screen with the game's own artwork. The app icon is a finished picture and is not made here. node tools/make-icon.js
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), A = path.join(__dirname, '../ios/App/App/Assets.xcassets');
  await p.goto('about:blank'); await p.addScriptTag({ path: path.join(__dirname, '../site/plush.js') });
  const draw = async (size, files) => {
    await p.setViewportSize({ width: size, height: size });
    await p.evaluate((n) => {
      document.body.innerHTML = `<canvas width=${n} height=${n} style="position:fixed;inset:0"></canvas>`; const g = document.querySelector('canvas').getContext('2d');
      g.fillStyle = '#ff86ab'; g.fillRect(0, 0, n, n);
      plush(g, 0, 0, n / 2, n / 2, n * .13);
    }, size);
    for (const f of files) await p.screenshot({ path: path.join(A, f) });
  };
  await draw(2732, ['', '-1', '-2'].map(s => `Splash.imageset/splash-2732x2732${s}.png`));
  await b.close();
})();
