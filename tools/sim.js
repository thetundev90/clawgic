// Plays endless games with two made-up players to check the difficulty. node tools/sim.js
const E = require('../site/engine.js');
function run(seed, skill, SLEEP = 2, cap = 400) {
  const R = E.rng(seed), P = E.rng(seed + 9e5); let cols = Array.from({ length: 6 }, () => []), hand = [], loads = 0, cleared = 0, score = 0, chains = 0, plays = 0, ops = {}, id = 1;
  const lvl = () => 1 + Math.floor(cleared / 40);
  for (let i = 0; i < 3; i++) hand.push({ ...E.ticket(R, 1, hand), z: 0 });
  const use = i => { const r = E.play(cols, hand[i]); if (!r.steps.length) return false; plays++; ops[hand[i].op] = (ops[hand[i].op] || 0) + 1; r.steps.forEach((s, k) => { cleared += s.length; score += E.points(s.length, hand[i].min, k + 1); }); chains += r.steps.length > 1; cols = r.cols; const rest = hand.filter((_, j) => j !== i); hand[i] = { ...E.ticket(R, lvl(), rest), z: SLEEP }; return true; };
  const val = (cs, h) => { let v = 0; for (const t of h) { const g = E.groups(cs, t).flat().length; v += g ? 6 + g : 0; // near groups
      } for (let c = 0; c < 6; c++) for (let r = 0; r < cs[c].length; r++) for (const q of [cs[c + 1]?.[r], cs[c][r + 1]]) if (q) for (const t of h) if (t.op !== 'not' && E.fits(t, cs[c][r]) && E.fits(t, q)) v += .5; return v - Math.max(...cs.map(c => c.length)) ** 2 * .15; };
  while (loads < cap) {
    let load = E.load(R, id); id += 3; loads++;
    let best = null, bv = -1e9;
    for (let t = 0; t < 4; t++) { for (let x = 0; x + E.width(load) <= 6; x++) { const n = E.drop(cols, load, x); let v = val(n, hand) * skill + P() * 6; v -= n.some(c => c.length > 7) ? 20 : 0; if (v > bv) { bv = v; best = n; } } load = E.turn(load); }
    cols = best; hand.forEach(h => h.z && h.z--);
    const high = () => Math.max(...cols.map(c => c.length));
    for (let i = 0; i < 3; i++) if (!hand[i].z) { const n = E.play(cols, hand[i]).steps.flat().length; if (n && (n >= hand[i].min + 1 || high() > 5)) use(i); }
    while (E.over(cols)) { let i = hand.findIndex(h => !h.z && E.groups(cols, h).length); if (i < 0) return { loads, cleared, score, chains, plays, ops }; use(i); }
  }
  return { loads, cleared, score, chains, plays, ops };
}
for (const sleep of [2, 3]) for (const [n, s] of [['clumsy', .1], ['casual', .5], ['good', 2]]) {
  const g = Array.from({ length: 21 }, (_, i) => run(i + 1, s, sleep)), med = k => g.map(x => x[k]).sort((a, b) => a - b)[10];
  const ops = {}; g.forEach(x => Object.entries(x.ops).forEach(([k, v]) => ops[k] = (ops[k] || 0) + v));
  console.log("sleep", sleep, n, 'median loads', med('loads'), 'plays', med('plays'), 'chains', med('chains'), 'score', med('score'), JSON.stringify(ops));
}
