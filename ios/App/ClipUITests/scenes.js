// What the tests play. ScenesTests.swift runs this on the iPhone and tools/clip-scenes.js runs it in a browser, and the pictures must match.
// A scene with "end" is only played, to see that the demo can be finished.
var SIZE = [370, 610], T = 0, ops, luck = 7;
Math.random = () => (luck = luck * 16807 % 2147483647) / 2147483647;      // the same "chance" everywhere
var go = (seconds, bot) => { for (let i = 0; i < seconds * 60; i++) { T += 1 / 60; if (bot) bot(); ops = Clip.frame(T); } };
var until = (done, bot, most = 120) => { for (let i = 0; i < most * 60 && !done(); i++) go(1 / 60, bot); };
var play = i => { if (!i) Clip.resize(...SIZE); luck = 7; scenes[i].run(); return ops; };
var bot = () => { // plays every ready ticket and drops the plushies where they help most
  const G = Clip.G, t = Clip.test; if (!G.stage || !['fall', 'jam'].includes(G.phase) || G.fast) return;
  const i = G.hand.findIndex(t.ready); if (i >= 0) return t.play(i); if (G.phase !== 'fall') return;
  let b = -1e9, bx = 0, br = 0, load = G.load;
  for (let r = 0; r < 4; r++) {
    for (let x = 0; x <= E.COLS - E.width(load); x++) {
      const c = E.drop(G.cols, load, x); let s = -Math.max(...c.map(q => q.length)) * 1.5;
      for (const h of G.hand) s += Math.min(h.min, Math.max(0, ...E.groups(c, { ...h, min: 1 }).map(q => q.length))) / h.min * 6;
      if (s > b) { b = s; bx = x; br = r; }
    }
    load = E.turn(load);
  }
  for (let r = 0; r < br; r++) t.turn(); t.move(bx); t.drop();
};
var scenes = [
  { name: 'The tickets', run() { go(1.5); } },
  { name: 'Clearing', run() { Clip.act('ticket-' + Clip.test.best()); go(2); } },
  { name: 'The claw', run() { Clip.act('ticket-' + Clip.test.best()); until(() => Clip.G.stage); go(1.6); } },
  { name: 'The whole round', end: 'Prize won!', run() { until(() => UI.end, bot); } },
  { name: 'Losing', end: 'Machine full', run() { Clip.act('again'); until(() => UI.end, () => { const i = Clip.G.phase === 'jam' ? Clip.G.hand.findIndex(Clip.test.ready) : -1; if (i >= 0) Clip.act('ticket-' + i); else Clip.act('drop'); }); } },
];
