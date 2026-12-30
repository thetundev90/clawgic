// Writes site/puzzles.js: 30 puzzles, easy to hard. node tools/make-puzzles.js
const E = require('../site/engine.js'), fs = require('fs');
const list = [];
for (let i = 0; i < 30; i++) {
  const tickets = i < 4 ? 2 : i < 11 ? 3 : i < 20 ? 4 : i < 26 ? 5 : 6;
  const level = i < 4 ? 1 : i < 8 ? 2 : i < 13 ? 3 : i < 17 ? 4 : 5;
  const p = E.puzzle(E.rng(500 + i * 31), { tickets, level, size: 3 });
  list.push({ cols: p.cols.map(c => c.map(q => '' + q.c + q.a).join('')), hand: p.hand, ways: p.ways });
}
fs.writeFileSync(__dirname + '/../site/puzzles.js', '// Made by tools/make-puzzles.js. Each column is a floor-up string of colour+animal digits.\nconst PUZZLES = ' + JSON.stringify(list).replace(/\{"cols"/g, '\n{"cols"') + ';\nif (typeof module !== "undefined") module.exports = PUZZLES;\n');
console.log(list.map(p => p.hand.length + ':' + p.ways).join(' '));
