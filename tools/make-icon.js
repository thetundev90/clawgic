// Draws the app icon and launch screen with the game's own artwork. node tools/make-icon.js
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), A = path.join(__dirname, '../ios/App/App/Assets.xcassets');
  await p.goto('about:blank'); await p.addScriptTag({ path: path.join(__dirname, '../site/plush.js') });
  const draw = async (size, icon, files) => {
    await p.setViewportSize({ width: size, height: size });
    await p.evaluate(([n, icon]) => {
      document.body.innerHTML = `<canvas width=${n} height=${n} style="position:fixed;inset:0"></canvas>`; const g = document.querySelector('canvas').getContext('2d');
      g.fillStyle = '#ff86ab'; g.fillRect(0, 0, n, n);
      if (!icon) return plush(g, 0, 0, n / 2, n / 2, n * .13);
      g.fillStyle = '#4a2d6e'; g.beginPath(); g.arc(n / 2, n * .56, n * .43, 0, 7); g.fill();
      plush(g, 0, 0, n / 2, n * .59, n * .6); claw(g, n / 2, -20, n * .3, n * .56, n * .5, 0);
    }, [size, icon]);
    for (const f of files) await p.screenshot({ path: path.join(A, f) });
  };
  await draw(1024, true, ['AppIcon.appiconset/AppIcon-512@2x.png']);
  await draw(2732, false, ['', '-1', '-2'].map(s => `Splash.imageset/splash-2732x2732${s}.png`));
  await b.close();
})();
