// The Clawgic demo: one small puzzle that teaches the tickets, then a short round with the claw.
// The rules come from site/engine.js, the drawings from site/plush.js and the sounds from site/sound.js.
{
const HEAD = 2.6, GOAL = 18, PAR = 8, calm = matchMedia('(prefers-reduced-motion:reduce)').matches; // PAR: drops for three stars, checked by tools/test-clip.js
Sound.tone = (f, to, len, { type = 'triangle', vol = .16, at = 0 } = {}) => native.tone(f, to, len, type, vol, at);
const SAMPLE = { cols: ['10', '3031', '00', '1331', '02', '23'], seed: 11 }; // the pile that waits under the claw
let W = 0, H = 0, S = 40, OX = 0, OY = 0, clock = 0, last = 0, G = null, look = new Map(), bits = [], later = [], shown = '', shoutAt = -9, shoutText = '', lastEnd = null;
const after = (t, f) => later.push({ t, f });
const plushies = (text, id) => (text.match(/../g) || []).map(q => ({ c: +q[0], a: +q[1], id: id() }));
const ids = () => { let n = 1; return () => n++; };

function start(stage, guided, seed) {
  later = []; bits = []; look.clear();
  const id = ids(), from = stage ? SAMPLE : PUZZLES[0];
  G = { stage, guided, phase: stage ? 'fall' : 'think', cols: from.cols.map(c => plushies(c, id)), hand: [], dying: [], cleared: 0, drops: 0, big: 0, combo: 0, tip: '', moved: 0, turned: 0, played: 0, used: 0 };
  if (stage) {
    G.id = 1000; G.rand = E.rng(seed || SAMPLE.seed);
    for (let i = 0; i < 3; i++) G.hand.push({ ...E.ticket(G.rand, 2, G.hand), z: 0 });
    next();
  } else G.hand = PUZZLES[0].hand.map(r => ({ ...r, z: 0 }));
  G.cols.forEach((col, x) => col.forEach((p, y) => look.set(p.id, { x, y: calm ? y : y + 7 + x * .3, v: 0, sq: 0 })));
  tell();
}
function next() { G.load = E.load(G.rand, G.id); G.id += 3; G.x = G.vx = 2; G.y = E.ROWS + .15; G.phase = 'fall'; G.fast = false; }
const floorAt = (x, load = G.load) => E.floor(G.cols, load, x), playing = () => G.stage && G.phase === 'fall' && !G.fast;
const ready = t => !t.used && !t.z && E.groups(G.cols, t).length > 0;
const best = () => { const left = G.hand.map((_, i) => i).filter(i => !G.hand[i].used), w = E.solve(G.cols, left.map(i => G.hand[i]), 1)[0]; return w ? left[w[0]] : -1; };

function move(x) {
  if (!playing()) return;
  x = Math.max(0, Math.min(E.COLS - E.width(G.load), x));
  while (G.x !== x) { const n = G.x + Math.sign(x - G.x); if (floorAt(n) > G.y) break; G.x = n; Sound.move(); G.moved = 1; }
  tell();
}
function turn() {
  if (!playing()) return;
  const t = E.turn(G.load);
  for (const x of [G.x, G.x - 1]) if (x >= 0 && x + E.width(t) <= E.COLS && floorAt(x, t) <= G.y) { G.load = t; G.x = x; Sound.turn(); G.turned = 1; return tell(); }
  Sound.no();
}
function drop() { if (playing()) { G.fast = true; G.dropped = 1; } }
function release() {
  const { load, x, y } = G;
  for (const k of load) look.set(k.p.id, { x: x + k.dx, y: y + k.dy, v: G.fast ? 14 : 2, sq: 0 });
  G.cols = E.drop(G.cols, load, x); G.load = null; G.phase = 'settle'; G.combo = 0; G.drops++;
  G.hand.forEach(t => t.z && t.z--); if (G.hand.some(ready)) Sound.ready();
  after(.3, settled); tell();
}
function settled() {
  if (E.over(G.cols)) { if (!G.hand.some(ready)) return finish(false); G.phase = 'jam'; } else next();
  tell();
}
function play(i) {
  const t = G.hand[i];
  if (!t || t.used || !(G.phase === 'think' || G.phase === 'jam' || playing())) return;
  if (!ready(t)) { Sound.no(); t.no = clock; if (!t.z) G.tip = `No group of ${t.min} or more fits that ticket.`; return tell(); }
  if (!G.stage && G.guided && i !== best()) { Sound.no(); t.no = clock; G.tip = 'Start with the ticket that is raised.'; return tell(); }
  const back = G.phase, { steps } = E.play(G.cols, t); let cols = G.cols;
  G.combo++; G.played++; G.tip = ''; G.phase = 'clear'; if (!G.stage) t.used = true;
  steps.forEach((cells, k) => {
    const was = cols, gone = E.remove(cols, cells); cols = gone;
    after(k * .62, () => {
      Sound.pop(cells.length, k + G.combo - 1); native.buzz('heavy'); G.cleared += cells.length; G.big = Math.max(G.big, cells.length);
      for (const [c, r] of cells) { look.get(was[c][r].id).pop = .001; G.dying.push(was[c][r].id); }
      const [c, r] = cells[cells.length >> 1]; bits.push({ text: '+' + cells.length, x: c, y: r, t: 0 });
      if (k) shout('Chain!'); else if (G.combo > 1) shout(G.combo === 2 ? 'Double!' : 'Triple!');
      tell();
    });
    after(k * .62 + .24, () => { G.dying = []; G.cols = gone; for (const [c, r] of cells) { look.delete(was[c][r].id); burst(c, r, 3, was[c][r].c); } });
  });
  after(steps.length * .62 - .1, () => {
    if (!G.stage) {
      G.phase = 'think';
      if (!G.cols.some(c => c.length)) { G.phase = 'won'; Sound.win(); burst(3, 4, 60); shout('Empty!'); after(1.2, () => start(1, false)); }
      else if (best() < 0) finish(false);
      return tell();
    }
    if (G.cleared >= GOAL) return finish(true);
    G.hand[i] = { ...E.ticket(G.rand, 2, G.hand.filter((_, j) => j !== i)), z: E.SLEEP };
    G.phase = back; if (back === 'jam') { G.phase = 'settle'; settled(); } tell();
  });
}
function finish(won) {
  G.phase = 'over'; won ? Sound.win() : Sound.lose(); if (won) { burst(3, 4, 60); shout('You did it!'); }
  after(1, () => { G.end = won ? 'won' : 'lost'; tell(); });
}
function shout(t) { shoutText = t; shoutAt = clock; }
function burst(c, r, n, colour) { if (!calm) for (let i = 0; i < n; i++) bits.push({ x: c, y: r, vx: (Math.random() - .5) * 7, vy: Math.random() * 6 + 1, t: 0, c: colour ?? i % 4 }); }

// ---- what the screen around the machine says
function advice() {
  if (G.tip) return G.tip;
  if (!G.stage) return G.phase === 'won' ? 'That’s it. Now you work the claw.' : G.guided ? (G.played > 1 ? '' : G.played ? 'One left. Tap it.' : 'Each ticket is a rule. Tap one to clear every plush group that fits.') : 'Empty the machine. The order matters.';
  if (G.phase === 'jam') return 'Too high! Tap a yellow ticket to keep going.';
  if (!G.moved) return 'Drag sideways to steer the claw.';
  if (!G.turned) return 'Tap the machine to turn the plushies.';
  if (!G.dropped) return 'Swipe down to drop them.';
  if (G.hand.some(ready)) return G.hand.filter(ready).length > 1 ? 'Two tickets are ready. Play both before you drop.' : 'A ticket is ready. Tap it to clear every group that fits.';
  return 'Pile up plushies that fit the tickets below.';
}
function tell() {
  const n = G.cols.flat().length, s = { left: G.stage ? String(Math.max(0, GOAL - G.cleared)) : String(n), leftText: G.stage ? 'to clear' : n === 1 ? 'plushy left' : 'plushies left', right: G.stage ? `${G.drops} drops` : 'Warm-up', tip: advice() };
  s.buttons = G.hand.map((t, i) => ({ t, i })).filter(q => !q.t.used).map(({ t, i }) => ({ id: 'ticket-' + i, label: `${E.label(t)}, ${t.min} or more touching${t.z ? ', asleep' : ready(t) ? ', ready' : ''}`, ...spot(i) }));
  if (G.stage) { const w = W / 4, y = 10, h = OY - 10; ['Left', 'Turn', 'Drop', 'Right'].forEach((q, i) => s.buttons.push({ id: q.toLowerCase(), label: q, x: i * w, y, w, h })); }
  if (G.end) {
    const stars = G.drops <= PAR ? 3 : G.drops <= PAR + 3 ? 2 : 1;
    s.end = G.end === 'won' ? { title: 'Prize won!', stars, line: `${G.cleared} plushies in ${G.drops} drops. Your biggest grab was ${G.big}.`, pitch: 'The full game has 30 puzzles, a new one every day and an endless machine with trickier tickets.', share: `I won ${G.cleared} plushies in ${G.drops} drops. Can you beat that?` }
      : G.stage ? { title: 'Machine full', line: 'Match the plushies to the tickets as you stack them.' } : { title: 'So close', line: 'No ticket fits what is left. Try the other order.', help: true };
  }
  const text = JSON.stringify(s); if (text !== shown) native.ui(shown = text);
}

// ---- drawing
const spot = i => { const w = (W - 16) / 3, n = G.hand.length; return { x: (W - n * (w + 8) + 8) / 2 + i * (w + 8), y: H - 116, w, h: 112 }; };
const px = x => OX + (x + .5) * S, py = y => OY - (y + .5) * S;
function resize(w, h) {
  W = w; H = h; const low = H - 140;
  S = Math.min((W - 28) / E.COLS, (low - 24) / (E.ROWS + HEAD)); OX = (W - S * E.COLS) / 2; OY = low;
  if (G) tell();
}
function step(dt) {
  clock += dt;
  for (const l of later) l.t -= dt;
  for (let due; (due = later.findIndex(l => l.t <= 0)) >= 0;) later.splice(due, 1)[0].f();
  G.cols.forEach((col, x) => col.forEach((p, y) => {
    let l = look.get(p.id); if (!l) look.set(p.id, l = { x, y, v: 0, sq: 0 });
    if (G.dying.includes(p.id)) { l.pop += dt; return; }
    l.x = x;
    if (l.y > y || l.v < 0) { l.v += 55 * dt; l.y -= l.v * dt; if (l.y <= y) { l.y = y; if (l.v > 5) { l.sq = Math.min(.28, l.v * .016); if (!l.heard) Sound.land(); l.heard = 1; } l.v = 0; } } else { l.y = y; l.heard = 0; }
    l.sq *= Math.exp(-9 * dt);
  }));
  for (const b of bits) { b.t += dt; if (!b.text) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 16 * dt; } }
  bits = bits.filter(b => b.t < .8);
  if (G.stage && G.phase === 'fall') {
    G.vx += (G.x - G.vx) * Math.min(1, dt * 22);
    G.y -= dt * (G.fast ? 30 : G.drops ? .7 : .35); const f = floorAt(G.x); // the first load waits longer
    if (G.y <= f) { G.y = f; release(); }
  }
}
function words(g, text, x, y, size, fill = '#fff') { g.font = `400 ${size}px Chango`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = size * .2; g.lineJoin = 'round'; g.strokeStyle = '#2b1742'; g.fillStyle = fill; g.strokeText(text, x, y); g.fillText(text, x, y); }
function draw(g) {
  const top = 6, left = OX - 10, wide = S * E.COLS + 20;
  g.fillStyle = '#2b1742'; g.beginPath(); g.roundRect(left - 4, top - 4, wide + 8, OY + 12 - top, 24); g.fill();
  g.fillStyle = '#4a2d6e'; g.beginPath(); g.roundRect(left, top, wide, OY - top + 6, 20); g.fill();
  g.save(); g.clip();
  g.fillStyle = '#553580'; for (const [a, b] of [[.12, .2], [.38, .06]]) { g.beginPath(); g.moveTo(left + wide * a + 60, top); g.lineTo(left + wide * (a + b) + 60, top); g.lineTo(left + wide * (a + b) - 60, OY + 6); g.lineTo(left + wide * a - 60, OY + 6); g.fill(); }
  g.restore();
  g.fillStyle = '#ffd23c'; g.beginPath(); g.roundRect(left - 4, OY + 1, wide + 8, 14, [0, 0, 14, 14]); g.fill();
  g.fillStyle = '#d9cdea'; g.fillRect(left, top + 12, wide, 7);
  if (G.stage) { // height limit
    g.strokeStyle = G.phase === 'jam' || G.cols.some(c => c.length >= E.ROWS - 1) ? '#ff86ab' : '#8d72b3'; g.lineWidth = 3; g.setLineDash([9, 9]); g.beginPath(); g.moveTo(left + 6, OY - E.ROWS * S); g.lineTo(left + wide - 6, OY - E.ROWS * S); g.stroke(); g.setLineDash([]);
    if (G.load) {
      const w = E.width(G.load), tall = Math.max(...G.load.map(k => k.dy)), lamp = py(G.y + tall) - S * .5;
      g.fillStyle = '#ffffff1c'; g.fillRect(px(G.vx) - S * .5, lamp, w * S, OY - lamp);
      for (const k of G.load) plush(g, k.p.c, k.p.a, px(G.vx + k.dx), py(G.y + k.dy), S * .97, { mood: G.fast ? 'happy' : 'open' });
      claw(g, px(G.vx + (w - 1) / 2), top + 16, py(G.y + tall) - S * .42, w * S * .8, S, 0);
    } else claw(g, px(2.5), top + 16, top + S * .85, S, S, 1);
  } else claw(g, px(2.5) + (calm ? 0 : Math.sin(clock * .8) * S * 1.6), top + 16, top + S * .85, S, S, 1);
  const point = !G.stage && G.guided && G.phase === 'think' ? best() : -1, glow = point >= 0 ? new Set(E.groups(G.cols, G.hand[point]).flat().map(([c, r]) => G.cols[c][r].id)) : null;
  G.cols.forEach(col => col.forEach(p => {
    const l = look.get(p.id); if (!l) return;
    const pop = l.pop ? Math.min(1, l.pop / .24) : 0, in_ = glow?.has(p.id), blink = Math.sin(clock * .9 + p.id * 2.3) > .993, bob = in_ && !calm ? Math.abs(Math.sin(clock * 5)) * .07 : 0, k = 1 + (pop < .5 ? pop * .5 : (1 - pop) * .5 - .25 * (pop > .9));
    if (in_) { g.fillStyle = '#ffffff45'; g.beginPath(); g.roundRect(px(l.x) - S / 2 + 1, py(l.y) - S / 2 + 1, S - 2, S - 2, S * .24); g.fill(); }
    plush(g, p.c, p.a, px(l.x), py(l.y + bob), S * .97 * Math.max(.1, k), { mood: pop || in_ ? 'happy' : blink ? 'shut' : 'open', sx: 1 + l.sq * .7, sy: 1 - l.sq });
  }));
  G.hand.forEach((t, i) => { if (!t.used) ticket(g, t, i, point); });
  for (const b of bits) {
    const f = 1 - b.t / .8; g.globalAlpha = Math.min(1, f * 2);
    if (b.text) words(g, b.text, Math.max(OX + S, Math.min(OX + S * 5, px(b.x))), py(b.y + b.t * 1.4), S * .62);
    else { g.fillStyle = FUR[b.c][2]; g.beginPath(); g.arc(px(b.x), py(b.y), S * .11 * f + 1, 0, 7); g.fill(); }
  }
  const age = (clock - shoutAt) / .9;
  if (age < 1) { g.globalAlpha = Math.min(1, (1 - age) * 3); const k = calm ? 1 : age < .2 ? .5 + age * 3 : Math.max(1, 1.1 - (age - .2) * .5); words(g, shoutText, W / 2, H * .34, 44 * k, '#ffd23c'); }
  g.globalAlpha = 1;
}
function ticket(g, t, i, point) {
  const { x, y, w, h } = spot(i), lit = ready(t), raise = i === point || (G.stage && lit), age = clock - (t.no ?? -9);
  g.save(); g.translate(x + (age < .3 && !calm ? Math.sin(age * 42) * 6 : 0), y - (raise && !calm ? 3 + Math.sin(clock * 5) * 3 : 0));
  g.fillStyle = t.z ? '#f3b3c8' : lit ? '#ffd23c' : '#fff7f1'; g.beginPath(); g.roundRect(0, 0, w, h, 12); g.fill();
  if (i === point) { g.strokeStyle = '#2b1742'; g.lineWidth = 4; g.beginPath(); g.roundRect(2, 2, w - 4, h - 4, 10); g.stroke(); }
  g.fillStyle = '#ff86ab'; for (const a of [0, w]) { g.beginPath(); g.arc(a, h * .6, 8, 0, 7); g.fill(); }
  g.globalAlpha = t.z ? .55 : 1; g.save(); g.translate(6, 9); ruleArt(g, t, w - 12, 42); g.restore();
  g.fillStyle = '#2b1742'; g.textAlign = 'center'; g.textBaseline = 'middle'; const text = E.label(t); let size = 15; g.font = `800 ${size}px Albert Sans`;
  while (size > 11 && g.measureText(text).width > w - 28) g.font = `800 ${--size}px Albert Sans`;
  g.fillText(text, w / 2, h * .67); g.globalAlpha = 1; g.font = '500 13px Albert Sans'; g.fillText(t.z ? `Ready in ${t.z}` : `${t.min}+ touching`, w / 2, h * .86);
  g.restore();
}

// ---- touch
let drag = null;
function touch(phase, id, x, y) {
  if (phase === 'down') {
    const i = G.hand.findIndex((t, i) => { const s = spot(i); return !t.used && x >= s.x && x <= s.x + s.w && y >= s.y - 6 && y <= s.y + s.h; });
    if (i >= 0) return play(i);
    if (!drag && y < OY + 14) drag = { id, x, y, t: clock, from: G.x, load: G.load, trail: [[clock, y]] };
  }
  if (!drag || drag.id !== id) return;
  const same = drag.load && drag.load[0].p === G.load?.[0].p;
  if (phase === 'move' && same) {
    const dx = x - drag.x, dy = y - drag.y;
    if (!drag.kind && Math.hypot(dx, dy) > 12) drag.kind = dy > Math.abs(dx) * 1.3 ? 'down' : 'side';
    if (drag.kind === 'side') move(drag.from + Math.round(dx / S));
    drag.trail.push([clock, y]); while (drag.trail[0][0] < clock - .12) drag.trail.shift();
    if (drag.kind === 'down' && dy > 36 || drag.kind === 'side' && y - drag.trail[0][1] > 60) { drop(); drag.kind = 'done'; }
  }
  if (phase === 'up' || phase === 'cancel') { const d = drag; drag = null; if (phase === 'up' && !d.kind && clock - d.t < .4 && same) turn(); }
}
function act(id) {
  const n = id.match(/^ticket-(\d)$/); if (n) return play(+n[1]);
  ({ left: () => move(G.x - 1), right: () => move(G.x + 1), turn, drop, again: () => start(1, false, 1 + Math.floor(Math.random() * 1e9)), retry: () => start(G.stage, false, G.stage && 1 + Math.floor(Math.random() * 1e9)), help: () => start(0, true) })[id]?.();
}
globalThis.Clip = {
  resize(w, h) { resize(w, h); if (!G) start(0, true); },
  frame(now) { const dt = Math.min(.05, Math.max(0, now - last)); last = now; step(dt); return record(W, H, draw); },
  touch, act, draw, step, get G() { return G; }, start, test: { best, floorAt, ready, play, move, turn, drop }
};
}
