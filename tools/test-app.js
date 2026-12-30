// Runs the iPhone copy of the game (www/) with stand-ins for the phone's own services. node tools/test-app.js [folder for screenshots]
const { chromium } = require('playwright'), path = require('path'), mocks = require('./mock-ads'), out = process.argv[2];
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const mock = `window.calls = []; window.capacitorExports = { registerPlugin: n => ({ Preferences: { async get({ key }) { return { value: sessionStorage['p-' + key] ?? null }; }, async set({ key, value }) { sessionStorage['p-' + key] = value; } }, Haptics: { async impact() { calls.push('buzz'); } }, AdMob: ${mocks.ads}, NativePurchases: ${mocks.store} })[n] };`;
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
  const ev = (f, a) => p.evaluate(f, a), log = s => ev(s => AD.log.some(l => l.startsWith(s)), s), last = () => ev(() => AD.log.at(-1)), shot = async n => out && p.screenshot({ path: path.join(out, n + '.png') });
  // Ads and the shop
  await p.waitForTimeout(300); await shot('home'); ok(await log('banner ca-app-pub-3940256099942544/2934735716 test=true npa=true'), 'a test banner on the start screen');
  await p.tap('#goHow'); ok(await last() === 'hide', 'no banner under a window'); await p.tap('[data-do=close]'); await p.waitForTimeout(100); ok(await last() === 'resume', 'it comes back');
  await p.tap('#goPlay'); await p.waitForTimeout(100); ok(await last() === 'hide', 'no banner in a game');
  const full = () => ev(() => { let id = 5000; test.G.cols = test.G.cols.map(() => Array.from({ length: 9 }, (_, i) => ({ c: i % 4, a: i % 4, id: id++ }))); test.G.score = 40; test.gameOver(); });
  await full(); await p.waitForSelector('#help button'); await shot('over'); ok(/3 left/.test(await p.innerText('#help')), 'a full machine offers a rescue');
  await p.locator('#help button').first().tap(); await p.waitForFunction(() => test.G.phase === 'fall'); ok(await ev(() => test.G.score === 40 && test.G.cols.every(c => c.length <= 4) && Shop.state.n === 2 && !!test.save.run.rescued), 'it clears the top, keeps the score and is used up');
  await full(); await p.waitForSelector('[data-do=new]'); ok(!await p.locator('#help button').count(), 'only one per game');
  await ev(() => { const d = Date.now; Date.now = () => d() + 180000; Ads.roundOver(); }); await p.tap('[data-do=new]'); await p.waitForFunction(() => test.G.phase === 'fall'); ok(await log('full screen'), 'a full-screen ad between games, then a new game');
  await ev(() => { Shop.state.n = 0; }); await full(); await p.waitForSelector('#help button'); await p.locator('#help button', { hasText: 'Watch a video' }).tap(); await p.waitForFunction(() => test.G.phase === 'fall'); ok(await log('video'), 'a video gives a rescue too');
  await p.tap('#menu'); await p.tap('[data-do=home]'); await p.waitForTimeout(100); ok(await last() === 'resume', 'the banner is back on the start screen');
  await p.tap('#shopBtn'); await shot('shop'); ok(await last() === 'hide' && /1,99 €/.test(await p.innerText('.app-window')), 'the shop hides the banner and shows Apple prices');
  await ev(() => { Shop.state.n = 0; }); await p.tap('[data-buy=five]'); await p.waitForTimeout(100); ok(await ev(() => Shop.state.n) === 5, 'a pack is added once although Apple reports it twice');
  await p.tap('[data-buy=plus]'); await p.waitForTimeout(100); await p.tap('[data-close]'); await p.reload(); await p.waitForTimeout(600); ok(await ev(() => Shop.state.plus && Shop.state.n === 5 && !AD.log.some(l => l.startsWith('banner'))), 'purchases survive a restart, and Plus removes the banner');
  await p.tap('#adInfo'); ok(/Report an ad/.test(await p.innerText('.app-window')), 'privacy policy and ad report are in the app'); await p.tap('[data-close]');
  ok(!web.length, 'still nothing from the internet');
  await b.close();
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
