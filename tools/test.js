// Plays the game in phone-sized browsers. node tools/test.js part [screenshot folder]
// Parts, which can run side by side: play, rescue, puzzles (with a folder and a start number), daily, sizes
const { chromium } = require('playwright'), path = require('path'), part = process.argv[2], out = process.argv[3];
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch();
  const open = async (width, height, extra = {}) => { const p = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ...extra })).newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('file://' + path.resolve(__dirname, '../site/index.html')); await p.waitForTimeout(500); return p; };
  const shot = (p, n) => out && p.screenshot({ path: `${out}/${n}.png` });
  const p = await open(390, 844), state = f => p.evaluate(f);
  const ticket = async n => { const r = await p.locator('.ticket').nth(n).boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); }; // lit tickets bob, so tap by position
  if (part === 'play') {
  await shot(p, 'home');
  await p.tap('#goPlay'); await p.waitForTimeout(300); await shot(p, 'start');
  // real touches through the browser's input pipeline
  const cdp = await p.context().newCDPSession(p), box = await p.locator('#glass').boundingBox();
  const touch = async (x0, y0, x1, y1, n = 6) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] }); for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / n, y: y0 + (y1 - y0) * i / n }] }); await p.waitForTimeout(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  const mx = box.x + box.width / 2, my = box.y + box.height / 2;
  await touch(mx, my, mx - 150, my); ok(await state(() => test.G.x) === 0, 'drag steers the claw to the left wall');
  const before = await state(() => JSON.stringify(test.G.load)); await p.touchscreen.tap(mx, my); ok(before !== await state(() => JSON.stringify(test.G.load)), 'tap turns the load');
  await touch(mx, my, mx, my + 120); await p.waitForTimeout(700); ok(await state(() => test.G.drops) === 1, 'swipe down drops the load');
  // play on with a simple strategy
  let most = 0, shotMid = false;
  for (let i = 0; i < 45; i++) {
    const plan = await state(() => { const G = test.G; if (G.phase !== 'fall') return null; let best = null, bv = -1e9, load = G.load; for (let t = 0; t < 4; t++) { for (let x = 0; x + E.width(load) <= 6; x++) { const n = E.drop(G.cols, load, x); let v = -.3 * Math.max(...n.map(c => c.length)) ** 2; for (const h of G.hand) v += E.groups(n, h).flat().length * 1.5; if (v > bv) { bv = v; best = { t, x }; } } load = E.turn(load); } return best; });
    if (plan) { for (let t = 0; t < plan.t; t++) await p.keyboard.press('ArrowUp'); for (let k = 0; k < 6; k++) { const x = await state(() => test.G.x); if (x === plan.x) break; await p.keyboard.press(x < plan.x ? 'ArrowRight' : 'ArrowLeft'); } await p.keyboard.press('ArrowDown'); }
    await p.waitForTimeout(650);
    if (i > 14 && !shotMid) { shotMid = true; await p.evaluate(() => 0); await shot(p, 'mid'); const h = await p.locator('.ticket').first().boundingBox(); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: h.x + 40, y: h.y + 40 }] }); await p.waitForTimeout(150); await shot(p, 'hold'); await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); }
    if (i > 6) for (const n of [0, 1, 2]) if (await state(`test.G.lit[${n}] && ['fall','jam'].includes(test.G.phase)`)) { await ticket(n); await p.waitForTimeout(120); if (i > 15) await shot(p, 'pop'); await p.waitForTimeout(800); }
    if (await state(() => test.G.phase) === 'over') break;
  }
  const end = await state(() => ({ s: test.G.score, c: test.G.cleared, d: test.G.drops, l: test.G.level, ids: new Set(test.G.cols.flat().map(q => q.id)).size === test.G.cols.flat().length }));
  console.log('     ', JSON.stringify(end)); ok(end.s > 0 && end.ids, 'tickets clear groups and score');
  await p.tap('#menu'); await shot(p, 'pause'); await p.tap('[data-do=home]'); await p.reload(); await p.waitForTimeout(400);
  if (await state(() => !!test.save.run)) { await p.tap('#goPlay'); ok(await state(() => test.G.score) === end.s, 'a paused game continues after a reload'); }
  }
  if (part === 'rescue') {
  await p.tap('#goPlay');
  // jam rescue and game over, with a fixed pile
  await state(() => { const G = test.G; let id = 5e5; G.cols = [9, 0, 0, 0, 0, 0].map((n, c) => Array.from({ length: n }, (_, r) => ({ c: 0, a: r % 4, id: id++ }))); G.hand = [{ op: 'is', x: 'c0', min: 3, z: 0 }, { op: 'is', x: 'c1', min: 3, z: 0 }, { op: 'is', x: 'c2', min: 3, z: 0 }]; test.startDrop({ ...G }); test.G.x = 4; }); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(700);
  ok(await state(() => test.G.phase) === 'jam', 'over the line with a usable ticket gives a rescue'); await shot(p, 'jam');
  await ticket(0); await p.waitForTimeout(1200); ok(await state(() => test.G.phase) === 'fall', 'the rescue ticket lets play go on');
  await state(() => { let id = 6e5; test.G.cols[0] = Array.from({ length: 9 }, (_, r) => ({ c: r % 2, a: r % 4, id: id++ })); test.G.hand = test.G.hand.map(() => ({ op: 'not', x: 'c0', min: 99, z: 0 })); test.G.x = 4; test.G.y = 8; }); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(1900);
  ok(await p.locator('#sheet[open]').count() === 1, 'game over shows the result'); await shot(p, 'over'); await p.tap('[data-do=home]');
  }
  if (part === 'puzzles') {
  // every puzzle can be solved by tapping
  const from = +process.argv[4], to = from + 6; let done = 0;
  await p.tap('#goPuzzles'); await p.waitForTimeout(100); if (!from) await shot(p, 'picks'); await p.tap('[data-n="0"]');
  for (let n = from; n < to; n++) {
    await state(`test.startPuzzle(PUZZLES[${n}], ${n})`); await p.waitForTimeout(500); if (n === 25) await shot(p, 'puzzle');
    const w = await state(() => E.solve(test.G.cols, test.G.hand, 1)[0]);
    for (const i of w) { await ticket(i); await p.waitForFunction(() => test.G.phase !== 'clear', null, { timeout: 9000 }); }
    await p.waitForSelector('#sheet[open]'); if (await state(`test.save.solved.includes(${n})`)) done++; await p.tap('[data-do=home]');
  } ok(done === 6, `puzzles ${from + 1}-${to}: ${done} of 6 solved by touch`);
  }
  if (part === 'daily') {
  await p.tap('#goDaily'); await p.waitForTimeout(700); await p.tap('#hint'); await p.waitForTimeout(100); await shot(p, 'daily');
  const first = await state(() => [...document.querySelectorAll('.ticket')].findIndex(e => e.classList.contains('hinted'))); await ticket(first); await p.waitForTimeout(1500); await p.tap('#undo'); ok(await state(() => test.G.past.length === 0 && test.G.hand.every(h => !h.used)), 'hint and undo work');
  await p.tap('#menu'); await p.tap('[data-do=how]'); await p.waitForTimeout(100); await shot(p, 'how');
  }
  ok(!p.errs.length, 'no script errors ' + p.errs.join('; '));
  if (part === 'sizes') for (const [w, h] of [[320, 568], [375, 667], [430, 932], [820, 1180]]) { const q = await open(w, h); await shot(q, `home-${w}`); await q.evaluate(() => test.startPuzzle(PUZZLES[28], 28)); await q.waitForTimeout(900); await shot(q, `puzzle-${w}`);
    const fit = await q.evaluate(() => ({ over: document.documentElement.scrollWidth > innerWidth, low: Math.max(...[...document.querySelectorAll('#tools button')].map(e => e.getBoundingClientRect().bottom)) <= innerHeight, clip: [...document.querySelectorAll('.ticket')].some(e => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1) })); ok(!fit.over && fit.low && !fit.clip && !q.errs.length, `${w}x${h} fits ${JSON.stringify(fit)}`); }
  await b.close();
})();
