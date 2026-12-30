// Runs the iPhone copy of the game (www/) with stand-ins for the phone's own services. node tools/test-app.js [folder for screenshots]
const { chromium } = require('playwright'), path = require('path'), out = process.argv[2];
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const mock = `window.calls = []; window.capacitorExports = { registerPlugin: n => ({ Preferences: { async get({ key }) { return { value: sessionStorage['p-' + key] ?? null }; }, async set({ key, value }) { sessionStorage['p-' + key] = value; } }, Haptics: { async impact() { calls.push('buzz'); } } })[n] };`;
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage(), web = [];
  p.setDefaultTimeout(5000); p.on('pageerror', e => ok(false, 'page error ' + e.message)); p.on('request', r => { if (!r.url().startsWith('file:')) web.push(r.url()); });
  await p.route('**/capacitor.js', r => r.fulfill({ contentType: 'text/javascript', body: mock }));
  await p.goto('file://' + path.resolve(__dirname, '../www/index.html')); await p.waitForTimeout(500); if (out) await p.screenshot({ path: out + '/app-home.png' });
  ok(await p.evaluate(() => document.fonts.check('20px Chango') && [...document.fonts].some(f => f.family.includes('Chango') && f.status === 'loaded')), 'fonts come from inside the app');
  await p.tap('#goPuzzles'); await p.tap('[data-n="0"]'); await p.waitForTimeout(800);
  for (const i of await p.evaluate(() => E.solve(test.G.cols, test.G.hand, 1)[0])) { const r = await p.locator('.ticket').nth(i).boundingBox(); await p.touchscreen.tap(r.x + 50, r.y + 50); await p.waitForFunction(() => test.G.phase !== 'clear'); }
  await p.waitForSelector('#sheet[open]'); ok(await p.evaluate(() => calls.includes('buzz')), 'clearing plushies buzzes the phone');
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  ok((await p.innerText('#goPuzzles')).includes('1 of 30'), 'progress survives iOS emptying web storage'); ok(!web.length, 'loads nothing from the internet');
  await b.close();
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
