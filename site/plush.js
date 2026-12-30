// Draws the plushies, the icons on tickets, and the claw. Units: 100 = one cell.
const INK = '#2b1742';
const FUR = [ // body, shade, light
  ['#f2403f', '#a3182e', '#ff9a8a'], ['#ffc927', '#b87400', '#ffeda3'],
  ['#3d9bff', '#1450ad', '#b0dcff'], ['#fffaf3', '#a48fb0', '#ffd9e5'], ['#b7a6cc', '#6f5b8c', '#d9cdea'],
];
function plush(g, c, a, x, y, s, { mood = 'open', sx = 1, sy = 1 } = {}) {
  const [body, shade, light] = FUR[c];
  const dot = (x, y, r, f, ry = r) => { g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fillStyle = f; g.fill(); };
  const blob = (x, y, rx, ry, f = body, t = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, t, 0, 7); g.fillStyle = f; g.fill(); g.stroke(); };
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.translate(0, 48); g.scale(sx, sy); g.translate(0, -48);
  g.lineWidth = 5; g.strokeStyle = shade; g.lineJoin = g.lineCap = 'round';
  let ey = 4, ex = 17;
  if (a === 0) { // cat
    for (const d of [-1, 1]) {
      g.beginPath(); g.moveTo(d * 41, 4); g.lineTo(d * 36, -44); g.lineTo(d * 6, -24); g.closePath(); g.fillStyle = body; g.fill(); g.stroke();
      g.beginPath(); g.moveTo(d * 34, -14); g.lineTo(d * 32, -32); g.lineTo(d * 19, -22); g.closePath(); g.fillStyle = light; g.fill();
    }
    blob(0, 13, 44, 33);
  } else if (a === 1) { // bear
    for (const d of [-1, 1]) { blob(d * 31, -26, 16, 16); dot(d * 31, -26, 8, light); }
    blob(0, 9, 44, 38);
  } else if (a === 2) { // bunny
    for (const d of [-1, 1]) { blob(d * 17, -23, 12, 25, body, d * .14); g.save(); g.translate(d * 17, -23); g.rotate(d * .14); dot(0, 0, 5, light, 17); g.restore(); }
    blob(0, 20, 40, 27); ey = 13;
  } else { // frog
    for (const d of [-1, 1]) blob(d * 24, -22, 18, 18);
    blob(0, 16, 46, 30); ey = -21; ex = 24;
    for (const d of [-1, 1]) dot(d * 24, -21, 13, '#fff');
  }
  // face
  if (a !== 3) dot(0, ey + 15, a === 1 ? 19 : 15, light, a === 1 ? 14 : 10);
  g.strokeStyle = INK; g.lineWidth = 4;
  for (const d of [-1, 1]) {
    if (mood === 'open') { dot(d * ex, ey, a === 3 ? 7 : 6.5, INK); dot(d * ex + 2, ey - 2.5, 2.3, '#fff'); }
    else { g.beginPath(); mood === 'happy' ? g.arc(d * ex, ey + 3, 6, Math.PI, 0) : (g.moveTo(d * ex - 6, ey), g.lineTo(d * ex + 6, ey)); g.stroke(); }
  }
  if (a === 3) { g.beginPath(); g.arc(0, 4, 26, .35, Math.PI - .35); g.stroke(); dot(-33, 16, 5, light); dot(33, 16, 5, light); }
  else {
    dot(0, ey + 10, 5, INK, 4); g.lineWidth = 3;
    g.beginPath(); g.arc(-5, ey + 15, 5, 0, Math.PI * .9); g.moveTo(10, ey + 15); g.arc(5, ey + 15, 5, 0, Math.PI * .9); g.stroke();
    if (a === 0) { g.strokeStyle = shade; g.beginPath(); for (const d of [-1, 1]) for (const k of [0, 7]) { g.moveTo(d * 24, ey + 12 + k); g.lineTo(d * 37, ey + 10 + k * 1.4); } g.stroke(); }
    if (a === 2) { g.fillStyle = '#fff'; g.fillRect(-4, ey + 19, 8, 6); }
  }
  g.restore();
}
// A colour is shown as a ball of fluff, an animal as a grey-lilac head.
function trait(g, t, x, y, s) {
  if (t[0] === 'a') return plush(g, 4, +t[1], x, y, s);
  const [body, shade, light] = FUR[t[1]], r = s * .36;
  g.beginPath(); for (let i = 0; i <= 24; i++) { const k = i / 24 * Math.PI * 2, q = r * (i % 2 ? 1 : 1.16); g.lineTo(x + Math.cos(k) * q, y + Math.sin(k) * q); }
  g.fillStyle = body; g.strokeStyle = shade; g.lineWidth = s * .05; g.lineJoin = 'round'; g.fill(); g.stroke();
  g.beginPath(); g.arc(x, y, r * .6, 3.4, 4.6); g.strokeStyle = light; g.lineCap = 'round'; g.lineWidth = s * .08; g.stroke();
}
function ruleArt(g, rule, w, h) {
  const s = Math.min(h, w * .42), mid = h / 2, cross = x => { g.beginPath(); g.moveTo(x - s * .4, mid + s * .4); g.lineTo(x + s * .4, mid - s * .4); g.lineCap = 'round'; g.strokeStyle = '#fff'; g.lineWidth = s * .24; g.stroke(); g.strokeStyle = INK; g.lineWidth = s * .12; g.stroke(); };
  if (!rule.y) { trait(g, rule.x, w / 2, mid, s); if (rule.op === 'not') cross(w / 2); return; }
  const gap = rule.op === 'but' ? s * .55 : s * .72;
  trait(g, rule.x, w / 2 - gap, mid, s); trait(g, rule.y, w / 2 + gap, mid, s);
  if (rule.op === 'but') return cross(w / 2 + gap);
  g.fillStyle = INK; g.font = `800 ${s * .36}px "Albert Sans",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('or', w / 2, mid);
}
function claw(g, x, top, y, w, s, open) { // hangs from top, palm at y, reaching over width w
  g.save(); g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#d9cdea'; g.lineWidth = s * .09; g.beginPath(); g.moveTo(x, top); g.lineTo(x, y - s * .2); g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = s * .13;
  const half = w / 2 + s * (.02 + open * .22);
  g.beginPath(); for (const d of [-1, 1]) { g.moveTo(x, y - s * .12); g.lineTo(x + d * half, y + s * .12); g.lineTo(x + d * (half + s * .02), y + s * .5); g.lineTo(x + d * (half - s * .16 * (1 - open)), y + s * .74); } g.stroke();
  g.fillStyle = '#ffd23c'; g.beginPath(); g.roundRect(x - s * .27, y - s * .34, s * .54, s * .34, s * .1); g.fill();
  g.restore();
}
