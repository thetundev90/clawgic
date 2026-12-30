// Rules of the game. No drawing here, so tools/ can run it in Node.
// A plush is {c: colour 0-3, a: animal 0-3, id}. The pile is 6 columns, each an array from the floor up.
const E = {
  COLS: 6, ROWS: 8,
  COLOURS: ['red', 'yellow', 'blue', 'white'],
  ANIMALS: ['cats', 'bears', 'bunnies', 'frogs'],
  // How many must touch before a ticket clears them. Tuned with tools/sim.js.
  EASY: { is: 3, or: 5, xor: 4, but: 3, not: 10 }, // levels 1-2 and puzzles
  HARD: { is: 4, or: 6, xor: 5, but: 3, not: 12 }, // from level 3
  SLEEP: 2,   // drops before a new ticket can be used
  LEVEL: 40,  // plushies cleared per level
  speed: level => Math.min(2.6, .5 + .16 * (level - 1)), // rows per second

  rng(seed) { // mulberry32
    let s = seed >>> 0;
    const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    f.int = n => Math.floor(f() * n);
    f.state = () => s;
    return f;
  },

  // A trait is 'c0'..'c3' or 'a0'..'a3'. A rule is {op, x, y}.
  has: (p, trait) => p[trait[0]] === +trait[1],
  fits(rule, p) {
    const x = E.has(p, rule.x), y = rule.y ? E.has(p, rule.y) : false;
    switch (rule.op) {
      case 'is': return x;
      case 'or': return x || y;
      case 'xor': return x !== y;
      case 'but': return x && !y;
      case 'not': return !x;
    }
  },
  word: t => (t[0] === 'c' ? E.COLOURS : E.ANIMALS)[t[1]],
  label(r) {
    const x = E.word(r.x), y = r.y && E.word(r.y), cap = s => s[0].toUpperCase() + s.slice(1);
    return { is: () => cap(x), or: () => `${cap(x)} or ${y}`, xor: () => `${cap(x)} or ${y}, not both`, but: () => `${cap(x)}, but not ${y}`, not: () => `Not ${x}` }[r.op]();
  },
  same: (r, q) => r.op === q.op && (r.x === q.x && r.y === q.y || (r.op === 'or' || r.op === 'xor') && r.x === q.y && r.y === q.x),

  ops: level => ['is', 'or', 'not', 'xor', 'but'].slice(0, Math.min(5, level)),
  ticket(rand, level, hand = []) {
    const weight = { is: 4, or: 4, not: 1.5, xor: 3, but: 2 };
    const ops = E.ops(level).filter(o => o !== 'not' || !hand.some(h => h.op === 'not'));
    for (;;) {
      let n = rand() * ops.reduce((s, o) => s + weight[o], 0), op = ops[0];
      for (const o of ops) { if ((n -= weight[o]) < 0) { op = o; break; } }
      const x = (rand() < .5 ? 'c' : 'a') + rand.int(4), r = { op, x, min: (level < 3 ? E.EASY : E.HARD)[op] };
      if (op !== 'is' && op !== 'not') r.y = (op === 'or' && rand() < .25 ? x[0] : x[0] === 'c' ? 'a' : 'c') + rand.int(4);
      if (r.y === r.x || hand.some(h => E.same(h, r))) continue;
      return r;
    }
  },

  // All touching groups big enough to clear, as arrays of [col,row].
  groups(cols, rule) {
    const seen = new Set(), out = [];
    cols.forEach((col, c) => col.forEach((p, r) => {
      if (seen.has(c * 99 + r) || !E.fits(rule, p)) return;
      const g = [], todo = [[c, r]]; seen.add(c * 99 + r);
      while (todo.length) {
        const [i, j] = todo.pop(); g.push([i, j]);
        for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
          const q = cols[a]?.[b];
          if (q && !seen.has(a * 99 + b) && E.fits(rule, q)) { seen.add(a * 99 + b); todo.push([a, b]); }
        }
      }
      if (g.length >= rule.min) out.push(g);
    }));
    return out;
  },
  remove(cols, cells) {
    const gone = new Set(cells.map(([c, r]) => c * 99 + r));
    return cols.map((col, c) => col.filter((_, r) => !gone.has(c * 99 + r)));
  },
  // Plays a ticket to the end of its chain.
  play(cols, rule) {
    const steps = [];
    for (;;) {
      const cells = E.groups(cols, rule).flat();
      if (!cells.length) return { cols, steps };
      cols = E.remove(cols, cells); steps.push(cells);
    }
  },
  points: (n, min, chain) => (n * 10 + (n - min) * 10) * chain,

  // A load is up to 3 plushies in a 2x2 box: cells {dx, dy, p}.
  load(rand, id) {
    const p = i => ({ c: rand.int(4), a: rand.int(4), id: id + i });
    const cells = [{ dx: 0, dy: 0, p: p(0) }, { dx: 1, dy: 0, p: p(1) }];
    if (rand() < .4) cells.push({ dx: 0, dy: 1, p: p(2) });
    return cells;
  },
  turn(load) { // quarter turn clockwise, then settle against the left and bottom of the box
    let t = load.map(k => ({ dx: k.dy, dy: 1 - k.dx, p: k.p }));
    const mx = Math.min(...t.map(k => k.dx)), my = Math.min(...t.map(k => k.dy));
    return t.map(k => ({ dx: k.dx - mx, dy: k.dy - my, p: k.p }));
  },
  width: load => 1 + Math.max(...load.map(k => k.dx)),
  floor: (cols, load, x) => Math.max(...load.map(k => cols[x + k.dx].length - k.dy)),
  drop(cols, load, x) {
    const out = cols.map(c => c.slice());
    [...load].sort((a, b) => a.dy - b.dy).forEach(k => out[x + k.dx].push(k.p));
    return out;
  },
  over: cols => cols.some(c => c.length > E.ROWS),

  // Puzzles: which orders of the tickets empty the machine?
  solve(cols, hand, stopAt = Infinity) {
    const wins = [];
    (function go(cols, left, path) {
      if (wins.length >= stopAt) return;
      if (!cols.some(c => c.length)) return void wins.push(path);
      for (const i of left) {
        const r = E.play(cols, hand[i]);
        if (r.steps.length) go(r.cols, left.filter(j => j !== i), [...path, i]);
      }
    })(cols, hand.map((_, i) => i), []);
    return wins;
  },
  // Builds a puzzle backwards: each ticket, last one first, slips a fitting group into the pile.
  puzzle(rand, { tickets, level, size }) {
    for (let tries = 0; ; tries++) {
      let cols = Array.from({ length: E.COLS }, () => []), hand = [], ok = true, id = 1;
      for (let t = 0; t < tickets && ok; t++) {
        const rule = { ...E.ticket(rand, level, hand) }; rule.min = E.EASY[rule.op];
        const want = rule.min + rand.int(size);
        ok = false;
        for (let k = 0; k < 40 && !ok; k++) {
          // grow a random touching shape resting on or inside the pile
          const c0 = rand.int(E.COLS), cells = [[c0, rand.int(cols[c0].length + 1)]];
          for (let g = 0; g < 200 && cells.length < want; g++) {
            const [c, r] = cells[rand.int(cells.length)], [dc, dr] = [[1, 0], [-1, 0], [0, 1], [0, -1]][rand.int(4)], n = [c + dc, r + dr];
            if (n[0] < 0 || n[0] >= E.COLS || n[1] < 0 || n[1] >= E.ROWS || cells.some(q => q[0] === n[0] && q[1] === n[1])) continue;
            cells.push(n);
          }
          if (cells.length < want) continue;
          const next = cols.map(c => c.slice()); let good = true;
          for (const [c, r] of [...cells].sort((a, b) => a[1] - b[1])) {
            if (r > next[c].length) { good = false; break; }
            let p; do p = { c: rand.int(4), a: rand.int(4), id: id++ }; while (!E.fits(rule, p));
            next[c].splice(r, 0, p);
          }
          if (!good || next.some(c => c.length > E.ROWS)) continue;
          const back = E.play(next, rule);
          if (JSON.stringify(back.cols) !== JSON.stringify(cols)) continue;
          cols = next; ok = true;
        }
        hand.push(rule);
      }
      if (!ok) continue;
      const wins = E.solve(cols, hand);
      if (!wins.length || wins.some(w => w.length < tickets)) continue; // every ticket must matter
      const orders = [1, 1, 2, 6, 24, 120, 720][tickets];
      if (wins.length > Math.max(1, orders / (tickets < 4 ? 2 : 8)) && tries < 400) continue;
      hand = hand.map(r => [rand(), r]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
      return { cols, hand, ways: wins.length };
    }
  },
};
if (typeof module !== 'undefined') module.exports = E;
