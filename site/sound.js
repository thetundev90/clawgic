// All sounds are made here; there are no audio files.
const Sound = {
  on: true, ctx: null,
  wake() { try { this.ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state !== 'running') this.ctx.resume(); } catch {} },
  tone(f, to, len, { type = 'triangle', vol = .16, at = 0 } = {}) {
    if (!this.on || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + len + .02);
  },
  move() { this.tone(190, 210, .04, { type: 'square', vol: .03 }); },
  turn() { this.tone(420, 620, .07, { vol: .08 }); },
  land() { this.tone(240, 90, .13, { type: 'sine', vol: .22 }); this.tone(900, 1300, .06, { vol: .03, at: .02 }); },
  pop(n, step) { // squeaks climbing a five-note scale
    const scale = [0, 2, 4, 7, 9];
    for (let i = 0; i < Math.min(n, 10); i++) { const k = i + step * 2, f = 392 * 2 ** ((scale[k % 5] + 12 * Math.floor(k / 5)) / 12); this.tone(f, f * 1.5, .12, { vol: .1, at: i * .045 }); }
  },
  no() { this.tone(180, 130, .16, { type: 'square', vol: .06 }); },
  ready() { this.tone(988, 988, .09, { vol: .06 }); this.tone(1319, 1319, .14, { vol: .06, at: .08 }); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, f, .22, { vol: .13, at: i * .1 })); },
  lose() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, f * .97, .26, { vol: .13, at: i * .16 })); },
};
