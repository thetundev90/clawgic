{
const $ = id => document.getElementById(id), app = $('app'), sheet = $('sheet'), cv = $('glass'), g = cv.getContext('2d');
const HEAD = 2.95; // cells of claw room above the pile
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const pad = n => String(n).padStart(2, '0'), today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

// ---- saved on this phone
const save = Object.assign({ best: 0, solved: [], daily: '', sound: true, seen: {}, run: null, shop: {} }, (() => { try { return JSON.parse(localStorage.clawgic); } catch {} })());
const store = () => { const s = JSON.stringify(save); try { localStorage.clawgic = s; } catch {} return Promise.resolve(window.Phone?.save(s)); }; // Phone: site/phone.js, in the app only
const ads = window.Ads, shop = window.Shop; // in the app only, see ads.js and shop.js
const onward = f => ads && G?.phase === 'over' ? ads.next(f) : f(); // leaving a finished game
const buzz = () => { if (window.Phone) Phone.buzz(); else try { navigator.vibrate?.(20); } catch {} };

// ---- state
let G = null;           // the current game
let look = new Map();   // plush id -> where it is drawn {x,y,v,sq,pop}
let show = null;        // rule being held down
let W = 0, H = 0, S = 40, OX = 0, OY = 0, clock = 0;
let bits = [], tipText = '';
const empty = () => Array.from({ length: E.COLS }, () => []);

const later = []; // small timer queue that stops with the game
const after = (t, f) => later.push({ t, f });

// ---- endless game
function startDrop(run) {
  later.length = 0; bits = []; show = null;
  if (run) { G = { ...run, mode: 'drop', phase: 'fall' }; G.rand = E.rng(run.seed); }
  else {
    const seed = Date.now() % 2 ** 31;
    G = { mode: 'drop', phase: 'fall', rand: E.rng(seed), cols: empty(), hand: [], score: 0, shown: 0, cleared: 0, level: 1, combo: 0, id: 1, drops: 0, y: 0 };
    for (let i = 0; i < 3; i++) G.hand.push({ ...E.ticket(G.rand, 1, G.hand), z: 0 });
    nextLoad();
  }
  G.shown = G.score; G.vx = G.x; G.lit = [];
  view('drop'); snap(); drawHand(); coach();
}
function pack() { // what a paused run needs; the random stream carries on from its state
  if (!G || G.mode !== 'drop' || G.phase === 'over') return null;
  const { cols, hand, score, cleared, level, combo, id, drops, x, y, load, rescued } = G;
  return { cols, hand, score, cleared, level, combo, id, drops, x, y, load, rescued, seed: G.rand.state() };
}
function nextLoad() {
  G.load = E.load(G.rand, G.id); G.id += 3; G.x = 2; G.vx = 2; G.y = E.ROWS + .15; G.phase = 'fall'; G.fast = false;
}
function floorAt(x, load = G.load) { return E.floor(G.cols, load, x); }
function moveTo(x) {
  if (!playing()) return;
  x = Math.max(0, Math.min(E.COLS - E.width(G.load), x));
  while (G.x !== x) { const n = G.x + Math.sign(x - G.x); if (floorAt(n) > G.y) break; G.x = n; Sound.move(); save.seen.move = 1; }
}
function turn() {
  if (!playing()) return;
  const t = E.turn(G.load);
  for (const x of [G.x, G.x - 1]) if (x >= 0 && x + E.width(t) <= E.COLS && floorAt(x, t) <= G.y) { G.load = t; G.x = x; Sound.turn(); save.seen.turn = 1; coach(); return; }
  Sound.no();
}
const playing = () => G && G.mode === 'drop' && G.phase === 'fall' && !sheet.open && !G.fast;
function release() {
  const { load, x, y } = G;
  for (const k of load) look.set(k.p.id, { x: x + k.dx, y: y + k.dy, v: G.fast ? 14 : 2, sq: 0 });
  G.cols = E.drop(G.cols, load, x); G.load = null; G.phase = 'settle'; G.combo = 0; G.drops++;
  G.hand.forEach(t => t.z && t.z--); drawHand();
  after(.3, settled);
}
function settled() { // after a drop, or after a ticket played while too high
  if (E.over(G.cols)) {
    if (G.hand.some(t => !t.z && ready(t))) { G.phase = 'jam'; coach(); return; }
    return gameOver();
  }
  nextLoad(); coach(); save.run = pack(); store();
}
function gameOver() {
  G.phase = 'over'; save.run = null; const best = G.score > save.best; if (best) save.best = G.score; store();
  Sound.lose(); coach(); ads?.roundOver(); const mine = G;
  after(.9, () => { open(`<h2>${best ? 'New best score' : 'Machine full'}</h2><p>The pile went over the line and no ticket could clear it.</p>
    <p><b>${G.score.toLocaleString()} points</b><br>${G.cleared} plushies cleared, level ${G.level}${best ? '' : `<br>Best: ${save.best.toLocaleString()}`}</p>
    <div id="help"></div><button class="big" data-do="new">Play again</button><button data-do="home">Home</button>`);
    if (shop && !mine.rescued) shop.offer($('help'), 'Clear the top and play on', rescue); });
}

function rescue() { // in the app: once per game, the top half of the pile goes and play continues
  G.rescued = true; G.cols = G.cols.map(c => c.slice(0, E.ROWS / 2)); close(); G.phase = 'settle'; shout('Rescued!'); drawHand(); settled();
}

// ---- puzzles
function startPuzzle(p, n) { // n is a number, or 'daily'
  later.length = 0; bits = []; show = null; let id = 1;
  G = { mode: 'puzzle', n, from: p, phase: 'think', cols: p.cols.map(c => c.match(/../g)?.map(q => ({ c: +q[0], a: +q[1], id: id++ })) || []), hand: p.hand.map(r => ({ ...r, z: 0 })), past: [], score: 0, lit: [] };
  view('puzzle'); snap(true); drawHand(); coach();
}
function daily() {
  const [y, m, d] = today().split('-').map(Number), r = E.rng(y * 372 + m * 31 + d), p = E.puzzle(r, { tickets: 5, level: 5, size: 3 });
  startPuzzle({ cols: p.cols.map(c => c.map(q => '' + q.c + q.a).join('')), hand: p.hand }, 'daily');
}
function undo() {
  if (G.mode !== 'puzzle' || G.phase !== 'think' || !G.past.length) return;
  const b = G.past.pop(); G.cols = b.cols; G.hand = b.hand; tipText = ''; snap(); drawHand(); coach();
}
function hint() {
  if (G.phase !== 'think') return;
  const left = G.hand.map((t, i) => i).filter(i => !G.hand[i].used), w = E.solve(G.cols, left.map(i => G.hand[i]), 1)[0];
  if (!w) { tipText = G.past.length ? 'It can’t be emptied from here. Undo a ticket.' : ''; return coach(); }
  $('hand').children[left[w[0]]].classList.add('hinted'); tipText = `Try “${E.label(G.hand[left[w[0]]])}” next.`; coach();
}
function solved() {
  G.phase = 'over'; Sound.win(); burst(3, 4, 60);
  if (G.n === 'daily') save.daily = today(); else if (!save.solved.includes(G.n)) save.solved.push(G.n);
  store(); coach(); ads?.roundOver();
  const next = G.n !== 'daily' && G.n + 1 < PUZZLES.length;
  after(.9, () => open(`<h2>Machine empty</h2><p>${G.n === 'daily' ? 'That’s today’s puzzle done. A new one arrives tomorrow.' : next ? `${save.solved.length} of ${PUZZLES.length} puzzles solved.` : 'That was the last puzzle.'}</p>
    ${next ? '<button class="big" data-do="nextPuzzle">Next puzzle</button>' : ''}<button data-do="home">Home</button>`));
}

// ---- tickets
const ready = t => !t.used && E.groups(G.cols, t).length > 0;
const canPlay = () => G && !sheet.open && (G.mode === 'puzzle' ? G.phase === 'think' : G.phase === 'fall' && !G.fast || G.phase === 'jam');
function playTicket(i) {
  const t = G.hand[i], el = $('hand').children[i];
  if (!canPlay() || t.used) return;
  if (t.z || !ready(t)) { Sound.no(); el.classList.remove('no'); void el.offsetWidth; el.classList.add('no');
    if (!t.z) { tipText = `No group of ${t.min} or more fits that ticket.`; coach(); } return; }
  const back = G.phase, res = E.play(G.cols, t);
  if (G.mode === 'puzzle') { G.past.push({ cols: G.cols, hand: G.hand.map(h => ({ ...h })) }); t.used = true; }
  else { G.combo++; const rest = G.hand.filter((_, j) => j !== i); G.hand[i] = { ...E.ticket(G.rand, G.level, rest), z: E.SLEEP }; save.seen.ticket = (save.seen.ticket || 0) + 1; }
  G.phase = 'clear'; tipText = ''; drawHand(); coach();
  let cols = G.cols;
  res.steps.forEach((cells, k) => {
    const at = k * .62, was = cols; cols = E.remove(cols, cells); const next = cols;
    after(at, () => {
      Sound.pop(cells.length, k + (G.combo || 1) - 1); buzz();
      for (const [c, r] of cells) { const p = was[c][r]; look.get(p.id).pop = 0.001; G.dying = [...(G.dying || []), p]; }
      if (G.mode === 'drop') {
        const pts = E.points(cells.length, t.min, k + 1) * G.combo; G.score += pts; G.cleared += cells.length;
        const [c, r] = cells[cells.length >> 1]; bits.push({ text: '+' + pts, x: c, y: r, t: 0 });
        if (k) shout('Chain!'); else if (G.combo > 1) shout(G.combo === 2 ? 'Double!' : G.combo === 3 ? 'Triple!' : `${G.combo} in a row!`);
      }
    });
    after(at + .24, () => { G.dying = []; G.cols = next; for (const [c, r] of cells) { look.delete(was[c][r].id); burst(c, r, 3, was[c][r].c); } });
  });
  after(res.steps.length * .62 - .1, () => {
    if (G.mode === 'puzzle') { G.phase = 'think'; drawHand(); if (!G.cols.some(c => c.length)) return solved(); return coach(); }
    const lv = 1 + Math.floor(G.cleared / E.LEVEL);
    if (lv > G.level) { G.level = lv; shout('Level ' + lv); Sound.ready(); }
    G.phase = back; drawHand();
    if (back === 'jam') { G.phase = 'settle'; settled(); } else { coach(); save.run = pack(); store(); }
  });
}
function drawHand() {
  const box = $('hand'); box.className = G.hand.length > 3 ? 'six' : '';
  while (box.children.length > G.hand.length) box.lastChild.remove();
  let woke = false;
  G.hand.forEach((t, i) => {
    let el = box.children[i];
    if (!el) { el = document.createElement('button'); el.innerHTML = '<canvas></canvas><span></span><small></small>'; box.append(el); }
    const lit = !t.z && ready(t), name = E.label(t);
    if (lit && !G.lit[i]) woke = true; G.lit[i] = lit;
    el.className = `ticket${t.used ? ' used' : ''}${t.z ? ' asleep' : lit ? ' lit' : ''}`;
    el.children[1].textContent = name;
    el.children[2].textContent = t.z ? `Ready in ${t.z} drop${t.z > 1 ? 's' : ''}` : `${t.min}+ touching`;
    const c = el.firstChild, w = c.clientWidth, h = c.clientHeight, q = window.devicePixelRatio || 1;
    c.width = w * q; c.height = h * q; const k = c.getContext('2d'); k.scale(q, q); if (w) ruleArt(k, t, w, h);
  });
  if (woke && G.mode === 'drop' && G.phase !== 'clear') Sound.ready();
  $('undo').disabled = !G.past?.length;
}

// ---- one line of help, always about what matters now
const NEW = { or: '“Or” takes either kind. A plush that is both counts too.', not: '“Not” takes everything except that kind.', xor: '“Not both” leaves out plushies that match both sides.', but: '“But not” takes the first kind, minus the second.' };
function coach() {
  let t = tipText;
  if (!t && G) {
    const op = G.hand.find(h => NEW[h.op] && (save.seen[h.op] || 0) < 3 && !h.used)?.op, s = save.seen;
    if (G.mode === 'puzzle') {
      const left = G.hand.some(h => !h.used);
      t = G.phase === 'over' ? 'Solved.' : G.n === 0 && !G.past.length ? 'Empty the machine. Press and hold a ticket to see what fits it.' : left && !G.hand.some(ready) || !left ? 'No ticket fits now. Undo and try another order.' : op ? NEW[op] : 'Empty the machine using every ticket.';
    } else if (G.phase === 'over') t = 'The machine is full.';
    else if (G.phase === 'jam') t = 'Too high! Play a lit ticket to keep going.';
    else if (!s.move) t = 'Drag sideways to steer the claw.';
    else if (!s.turn) t = 'Tap the machine to turn the plushies.';
    else if (!s.fast) t = 'Swipe down to drop them.';
    else if (!s.ticket) t = G.lit.some(Boolean) ? 'A ticket lit up. Tap it to clear every group that fits.' : 'Pile up plushies that fit the tickets below.';
    else if (op) { t = NEW[op]; if (G.phase === 'fall') s[op] = (s[op] || 0) + 1; }
    else if (s.ticket < 6) t = 'Use lit tickets back to back, with no drop between, for double points.';
    else t = G.lit.filter(Boolean).length > 1 ? 'Two tickets lit. Play both for double points.' : '';
    tipText = '';
  }
  $('tip').textContent = t || '';
}
let shoutTimer;
function shout(t) { const e = $('shout'); e.textContent = t; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); clearTimeout(shoutTimer); shoutTimer = setTimeout(() => e.classList.remove('go'), 900); }
function burst(c, r, n, colour) { if (calm) return; for (let i = 0; i < n; i++) bits.push({ x: c, y: r, vx: (Math.random() - .5) * 7, vy: Math.random() * 6 + 1, t: 0, c: colour ?? i % 4 }); }

// ---- screens
function view(v) {
  app.dataset.view = v; ads?.home(v === 'home'); $('menu').setAttribute('aria-label', v === 'puzzle' ? 'Menu' : 'Pause'); size();
  if (v === 'home') {
    later.length = 0; bits = []; show = null; tipText = ''; G = null;
    $('goPlay').innerHTML = save.run ? `Continue<small>${save.run.score.toLocaleString()} points so far</small>` : `Play${save.best ? `<small>Best: ${save.best.toLocaleString()}</small>` : ''}`;
    $('goPuzzles').innerHTML = `Puzzles<small>${save.solved.length} of ${PUZZLES.length} solved</small>`;
    $('goDaily').innerHTML = `Daily puzzle<small>${save.daily === today() ? 'Solved today' : 'New today'}</small>`;
    demo();
  }
}
let demoCols = empty();
function demo() { const r = E.rng(77); let id = 1e6; demoCols = [3, 2, 4, 2, 3, 4].map(n => Array.from({ length: n }, () => ({ c: r.int(4), a: r.int(4), id: id++ }))); look.clear(); snap(); }
function open(html) { show = null; ads?.home(false); sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); }
const close = () => sheet.open && sheet.close();
function pause() {
  if (!G || G.phase === 'over') return;
  open(G.mode === 'drop' ? `<h2>Paused</h2><button class="big" data-do="close">Keep playing</button><button data-do="how">How to play</button><button data-do="new">Start a new game</button><button data-do="home">Save and go home</button>`
    : `<h2>${G.n === 'daily' ? 'Daily puzzle' : 'Puzzle ' + (G.n + 1)}</h2><button class="big" data-do="close">Keep playing</button><button data-do="picks">All puzzles</button><button data-do="how">How to play</button><button data-do="home">Home</button>`);
}
function picks() {
  const top = save.solved.length + 3; // always three unsolved ones to choose from
  open(`<h2>Puzzles</h2><p>Empty the machine. Every ticket works once, so the order matters.</p><div id="picks">${PUZZLES.map((_, i) => `<button class="pick${save.solved.includes(i) ? ' done' : ''}" data-n="${i}"${i < top || save.solved.includes(i) ? '' : ' disabled'} aria-label="Puzzle ${i + 1}${save.solved.includes(i) ? ', solved' : ''}">${i + 1}</button>`).join('')}</div><button data-do="close">Close</button>`);
}
function how() {
  open(`<h2>How to play</h2><div class="how">
    <canvas data-art="load"></canvas><span>Drag to steer the claw, tap to turn, swipe down to drop.</span>
    <canvas data-art="group"></canvas><span>Each ticket is a rule. It clears touching groups that fit, if the group is big enough.</span>
    <canvas data-art="or"></canvas><span>“Red or cats” takes red plushies, cats, and red cats.</span>
    <canvas data-art="not"></canvas><span>“Not blue” takes everything that isn’t blue.</span></div>
    <p>A ticket lights up when it can clear something. Hold it to see what fits. Play several between drops to double and triple your points.</p>
    <p>If the pile goes over the dashed line and no ticket can help, the game ends.</p><button class="big" data-do="close">Got it</button>`);
  sheet.querySelectorAll('[data-art]').forEach(c => {
    c.width = 252; c.height = 168; const k = c.getContext('2d'); k.scale(3, 3);
    ({ load() { claw(k, 42, 0, 15, 40, 26, 0); plush(k, 1, 2, 28, 34, 27); plush(k, 0, 1, 55, 34, 27); },
      group() { plush(k, 2, 0, 17, 28, 25); plush(k, 2, 3, 42, 28, 25); plush(k, 2, 1, 67, 28, 25); },
      or() { plush(k, 0, 1, 17, 28, 25); plush(k, 1, 0, 42, 28, 25); plush(k, 0, 0, 67, 28, 25); },
      not() { ruleArt(k, { op: 'not', x: 'c2' }, 84, 56); } })[c.dataset.art]();
  });
}
const DO = { close, how, picks, pause, new() { close(); save.run = null; startDrop(); }, home() { save.run = pack() ?? save.run; store(); close(); view('home'); }, nextPuzzle() { close(); startPuzzle(PUZZLES[G.n + 1], G.n + 1); } };
sheet.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Sound.wake(); if (b.dataset.n) { close(); startPuzzle(PUZZLES[b.dataset.n], +b.dataset.n); } else if (DO[b.dataset.do]) onward(DO[b.dataset.do]); });
sheet.addEventListener('close', () => ads?.home(app.dataset.view === 'home' && !sheet.open));

// ---- drawing
function size() {
  const b = $('machine').getBoundingClientRect(), q = Math.min(3, window.devicePixelRatio || 1);
  if (!b.width || !b.height) return;
  W = b.width; H = b.height; cv.width = W * q; cv.height = H * q; g.setTransform(q, 0, 0, q, 0, 0);
  const rows = app.dataset.view === 'home' ? 7 : E.ROWS + (app.dataset.view === 'puzzle' ? 1.2 : HEAD);
  S = Math.min((W - 28) / E.COLS, (H - 24) / rows); OX = (W - S * E.COLS) / 2; OY = H - 14; // OY is the floor
  if (G) drawHand();
}
const px = x => OX + (x + .5) * S, py = y => OY - (y + .5) * S;
const pile = () => G ? G.cols : demoCols;
function snap(fall) { // put every plush where it belongs, or let them all fall in
  pile().forEach((col, x) => col.forEach((p, y) => look.set(p.id, { x, y: fall && !calm ? y + 7 + x * .3 : y, v: 0, sq: 0 })));
}
function step(dt) {
  clock += dt;
  for (let i = 0; i < later.length; i++) later[i].t -= dt;
  for (let due; (due = later.findIndex(l => l.t <= 0)) >= 0;) later.splice(due, 1)[0].f();
  const dying = new Set((G?.dying || []).map(p => p.id));
  pile().forEach((col, x) => col.forEach((p, y) => {
    let l = look.get(p.id); if (!l) look.set(p.id, l = { x, y, v: 0, sq: 0 });
    if (dying.has(p.id)) { l.pop += dt; return; }
    l.x = x;
    if (l.y > y || l.v < 0) { l.v += 55 * dt; l.y -= l.v * dt; if (l.y <= y) { l.y = y; if (l.v > 5) { l.sq = Math.min(.28, l.v * .016); if (!l.heard) Sound.land(); l.heard = 1; } l.v = 0; } }
    else { l.y = y; l.heard = 0; }
    l.sq *= Math.exp(-9 * dt);
  }));
  for (const b of bits) { b.t += dt; if (!b.text) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 16 * dt; } }
  bits = bits.filter(b => b.t < .8);
  if (!G) return;
  if (G.mode === 'drop') {
    if (G.shown !== G.score) G.shown += Math.ceil((G.score - G.shown) * Math.min(1, dt * 12));
    if (G.phase === 'fall' && !sheet.open) {
      G.vx += (G.x - G.vx) * Math.min(1, dt * 22);
      if (!show) {
        G.y -= dt * (G.fast ? 30 : E.speed(G.level)); const f = floorAt(G.x);
        if (G.y <= f) { G.y = f; release(); }
      }
    }
  }
}
function draw() {
  g.clearRect(0, 0, W, H);
  // the glass box
  const top = 6, left = OX - 10, wide = S * E.COLS + 20;
  g.fillStyle = '#2b1742'; g.beginPath(); g.roundRect(left - 4, top - 4, wide + 8, H - top + 2, 24); g.fill();
  g.fillStyle = '#4a2d6e'; g.beginPath(); g.roundRect(left, top, wide, OY - top + 6, 20); g.fill();
  g.save(); g.clip();
  g.fillStyle = '#553580'; for (const [a, b] of [[.12, .2], [.38, .06]]) { g.beginPath(); g.moveTo(left + wide * a + 60, top); g.lineTo(left + wide * (a + b) + 60, top); g.lineTo(left + wide * (a + b) - 60, OY + 6); g.lineTo(left + wide * a - 60, OY + 6); g.fill(); }
  g.restore();
  g.fillStyle = '#ffd23c'; g.beginPath(); g.roundRect(left - 4, OY + 1, wide + 8, H - OY - 3, [0, 0, 20, 20]); g.fill();
  g.fillStyle = '#d9cdea'; g.fillRect(left, top + 12, wide, 7);
  if (G?.mode === 'drop') { // height limit
    g.strokeStyle = G.phase === 'jam' || G.cols.some(c => c.length >= E.ROWS - 1) ? '#ff86ab' : '#8d72b3'; g.lineWidth = 3; g.setLineDash([9, 9]); g.beginPath(); g.moveTo(left + 6, OY - E.ROWS * S); g.lineTo(left + wide - 6, OY - E.ROWS * S); g.stroke(); g.setLineDash([]);
  }
  // claw and load
  const cx = !G ? 2.5 + (calm ? 0 : Math.sin(clock * .8) * 1.7) : 2.5;
  if (G?.mode === 'drop') {
    if (G.load) {
      const w = E.width(G.load), tall = Math.max(...G.load.map(k => k.dy)), mid = px(G.vx + (w - 1) / 2);
      g.fillStyle = '#ffffff1c'; g.beginPath(); const lamp = py(G.y + tall) - S * .5; // the claw's lamp shows the columns below
      g.moveTo(px(G.vx) - S * .5, lamp); g.lineTo(px(G.vx + w - 1) + S * .5, lamp); g.lineTo(px(G.vx + w - 1) + S * .5, OY); g.lineTo(px(G.vx) - S * .5, OY); g.fill();
      for (const k of G.load) plush(g, k.p.c, k.p.a, px(G.vx + k.dx), py(G.y + k.dy), S * .97, { mood: G.fast ? 'happy' : 'open' });
      claw(g, mid, top + 16, py(G.y + tall) - S * .42, w * S * .8, S, 0);
    } else claw(g, px(2.5), top + 16, top + S * .85, S, S, 1);
  } else if (!G) { claw(g, px(cx), top + 16, py(5.5) - S * .42, S * .8, S, 0); plush(g, 0, 0, px(cx), py(5.5), S * 1.1); }
  // the pile
  const inGroup = show && new Set(E.groups(pile(), show).flat().map(([c, r]) => pile()[c][r].id));
  pile().forEach(col => col.forEach(p => {
    const l = look.get(p.id); if (!l) return;
    const pop = l.pop ? Math.min(1, l.pop / .24) : 0, in_ = inGroup?.has(p.id), fit = show && E.fits(show, p);
    g.globalAlpha = show && !fit ? .2 : show && !in_ ? .75 : 1;
    const blink = Math.sin(clock * .9 + p.id * 2.3) > .993, bob = in_ && !calm ? Math.abs(Math.sin(clock * 9)) * .07 : 0, k = 1 + (pop < .5 ? pop * .5 : (1 - pop) * .5 - .25 * (pop > .9));
    if (in_) { g.fillStyle = '#ffffff45'; g.beginPath(); g.roundRect(px(l.x) - S / 2 + 1, py(l.y) - S / 2 + 1, S - 2, S - 2, S * .24); g.fill(); }
    plush(g, p.c, p.a, px(l.x), py(l.y + bob), S * .97 * Math.max(.1, k), { mood: pop || in_ ? 'happy' : blink ? 'shut' : 'open', sx: 1 + l.sq * .7, sy: 1 - l.sq });
  }));
  g.globalAlpha = 1;
  for (const b of bits) {
    const f = 1 - b.t / .8; g.globalAlpha = Math.min(1, f * 2);
    if (b.text) { g.font = `400 ${S * .62}px Chango,"Arial Black",sans-serif`; g.textAlign = 'center'; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#2b1742'; g.fillStyle = '#fff'; const x = Math.max(OX + S, Math.min(OX + S * 5, px(b.x))), y = py(b.y + b.t * 1.4); g.strokeText(b.text, x, y); g.fillText(b.text, x, y); }
    else { g.fillStyle = FUR[b.c][2]; g.beginPath(); g.arc(px(b.x), py(b.y), S * .11 * f + 1, 0, 7); g.fill(); }
  }
  g.globalAlpha = 1;
  if (G) {
    $('points').textContent = G.mode === 'drop' ? G.shown.toLocaleString() : G.n === 'daily' ? 'Daily' : 'Puzzle ' + (G.n + 1);
    $('sub').textContent = G.mode === 'drop' ? `Level ${G.level}, ${E.LEVEL - G.cleared % E.LEVEL} to go` : `${G.cols.flat().length} plushies left`;
  }
}

// ---- touch, mouse and keys
let drag = null;
cv.addEventListener('pointerdown', e => { Sound.wake(); if (!G || G.mode !== 'drop' || drag) return; try { cv.setPointerCapture(e.pointerId); } catch {} drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, from: G.x, load: G.load, trail: [[e.timeStamp, e.clientY]] }; });
cv.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id || drag.load?.[0].p !== G?.load?.[0].p) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.kind && Math.hypot(dx, dy) > 12) drag.kind = dy > Math.abs(dx) * 1.3 ? 'down' : 'side';
  if (drag.kind === 'side') moveTo(drag.from + Math.round(dx / S));
  drag.trail.push([e.timeStamp, e.clientY]); while (drag.trail[0][0] < e.timeStamp - 120) drag.trail.shift();
  const quick = e.clientY - drag.trail[0][1];
  if (drag.kind === 'down' && dy > 36 || drag.kind === 'side' && quick > 60) { fastDrop(); drag.kind = 'done'; }
});
const lift = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (e.type === 'pointerup' && !d.kind && e.timeStamp - d.t < 400 && d.load?.[0].p === G?.load?.[0].p) turn(); coach(); };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
function fastDrop() { if (playing()) { G.fast = true; save.seen.fast = 1; } }

let press = null;
$('hand').addEventListener('pointerdown', e => {
  const el = e.target.closest('.ticket'); if (!el || !G || press) return; Sound.wake();
  const i = [...el.parentNode.children].indexOf(el); press = { id: e.pointerId, el, i };
  if (!G.hand[i].used && ['fall', 'jam', 'think'].includes(G.phase) && !G.fast) show = G.hand[i];
});
addEventListener('pointerup', e => { if (!press || e.pointerId !== press.id) return; const p = press; press = null; show = null; const b = p.el.getBoundingClientRect(); if (G && e.clientX > b.left && e.clientX < b.right && e.clientY > b.top && e.clientY < b.bottom) playTicket(p.i); });
addEventListener('pointercancel', e => { if (press?.id === e.pointerId) { press = null; show = null; } });
$('hand').addEventListener('click', e => { if (e.detail === 0) { const el = e.target.closest('.ticket'); if (el && G) playTicket([...el.parentNode.children].indexOf(el)); } }); // keyboard and screen readers
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (sheet.open || !G || e.ctrlKey || e.metaKey) return;
  const k = e.key, f = { ArrowLeft: () => moveTo(G.x - 1), ArrowRight: () => moveTo(G.x + 1), ArrowUp: turn, ArrowDown: fastDrop, Escape: pause, p: pause, z: undo }[k];
  if (f) { e.preventDefault(); Sound.wake(); f(); coach(); } else if (/^[1-6]$/.test(k) && G.hand[k - 1]) { Sound.wake(); playTicket(k - 1); }
});
const tap = (id, f) => $(id).addEventListener('click', () => { Sound.wake(); f(); });
tap('goPlay', () => startDrop(save.run)); tap('goPuzzles', picks); tap('goDaily', daily); tap('goHow', how);
tap('menu', pause); tap('undo', undo); tap('hint', hint); tap('again', () => G.phase === 'think' && startPuzzle(G.from, G.n));
const mute = () => { app.classList.toggle('mute', !save.sound); Sound.on = save.sound; $('sound').setAttribute('aria-pressed', save.sound); };
tap('sound', () => { save.sound = !save.sound; mute(); store(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G?.mode === 'drop' && G.phase === 'fall') { save.run = pack(); store(); } if (G?.mode === 'drop' && !sheet.open) pause(); } });

const ro = new ResizeObserver(size); ro.observe($('machine'));
document.fonts?.ready.then(() => G && drawHand());
let last = 0;
const frame = t => { const dt = Math.min(.05, (t - last) / 1000); last = t; step(dt); draw(); requestAnimationFrame(frame); };
shop?.start({ state: save.shop, keep: store });
mute(); view('home'); requestAnimationFrame(frame);

// a new version of the page puts a running game back
const hot = window.claude?.hot;
hot?.snapshot(() => ({ run: pack() }));
hot?.ready?.(d => { if (d?.run) { save.run = d.run; startDrop(d.run); pause(); } });
window.test = { get G() { return G; }, save, startDrop, startPuzzle, playTicket, gameOver };
}
