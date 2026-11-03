'use strict';
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = a => a[Math.floor(Math.random() * a.length)];
const TAU = Math.PI * 2;

/* =========================================================
   ARMAZENAMENTO (opcional, sobrevive a falhas)
   ========================================================= */
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
let coll = store.get('pescaria_colecao', {});

/* =========================================================
   SONS SINTÉTICOS (Web Audio API)
   ========================================================= */
let AC = null, master = null, noiseBuf = null, muted = false;
function audio() {
  if (!AC) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    AC = new C();
    master = AC.createGain(); master.gain.value = 0.7; master.connect(AC.destination);
  }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(f, dur, opts = {}) {
  const ac = audio(); if (!ac || muted) return;
  const { type = 'sine', vol = .25, to = null, delay = 0, vib = 0, vibF = 8, attack = .01, lp = 0 } = opts;
  const t0 = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  if (vib) {
    const l = ac.createOscillator(), lg = ac.createGain();
    l.frequency.value = vibF; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency);
    l.start(t0); l.stop(t0 + dur + .05);
  }
  g.gain.setValueAtTime(.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  if (lp) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); fl.connect(g); }
  else o.connect(g);
  g.connect(master); o.start(t0); o.stop(t0 + dur + .05);
}
function noise(dur, opts = {}) {
  const ac = audio(); if (!ac || muted) return;
  const { type = 'bandpass', f = 1000, to = null, q = 1, vol = .3, delay = 0, attack = .01 } = opts;
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t0 = ac.currentTime + delay;
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const fl = ac.createBiquadFilter(); fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t0);
  if (to) fl.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  s.connect(fl); fl.connect(g); g.connect(master);
  s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + .05);
}
function melody(seq, opts = {}) {
  let d = opts.delay || 0;
  for (const [f, l] of seq) {
    if (f) tone(f, l * .92, { ...opts, delay: d, vib: l >= .45 ? (opts.vib || 0) : 0 });
    d += l;
  }
  return d;
}
const sfx = {
  splash(big) {
    noise(big ? .8 : .4, { type: 'lowpass', f: big ? 2600 : 3500, to: 250, vol: big ? .5 : .3 });
    tone(big ? 320 : 520, .2, { to: 110, vol: .25 });
  },
  cast() {
    noise(.35, { type: 'bandpass', f: 700, to: 3800, q: 1.5, vol: .2 });
    tone(260, .3, { to: 820, type: 'triangle', vol: .12 });
  },
  bite() {
    tone(988, .09, { type: 'square', vol: .12 });
    tone(1319, .14, { type: 'square', vol: .12, delay: .1 });
  },
  drumroll(d) {
    const n = Math.floor(d / .045);
    for (let i = 0; i < n; i++) noise(.04, { type: 'bandpass', f: 200, q: .8, vol: .1 + i * .005, delay: i * .045 });
    noise(.6, { type: 'highpass', f: 5000, vol: .22, delay: d });
  },
  tug() {
    tone(170, .2, { to: 440, type: 'triangle', vol: .3 });
    noise(.18, { type: 'lowpass', f: 2200, to: 400, vol: .18 });
  },
  tick() { tone(1900, .02, { type: 'square', vol: .035 }); },
  victory(delay = 0) {
    const s = [[523, .12], [659, .12], [784, .12], [1047, .5]];
    melody(s, { type: 'square', vol: .09, delay, vib: 10 });
    melody(s.map(([f, l]) => [f / 2, l]), { type: 'triangle', vol: .14, delay });
  },
  fanfare(delay = 0) {
    const s = [[392, .1], [392, .1], [392, .1], [523, .45], [0, .05], [466, .12], [523, .7]];
    melody(s, { type: 'sawtooth', vol: .09, lp: 2200, delay, vib: 7 });
    melody(s.map(([f, l]) => [f * 1.5, l]), { type: 'square', vol: .04, delay });
  },
  fart(delay = 0) {
    tone(105, .85, { type: 'sawtooth', to: 52, vib: 30, vibF: 24, vol: .4, lp: 650, delay });
    noise(.7, { type: 'lowpass', f: 300, vol: .15, delay });
  },
  ew(delay = 0) { tone(520, .6, { type: 'square', to: 190, vol: .06, vib: 25, vibF: 9, delay }); },
  inflate() { tone(180, 1.15, { type: 'triangle', to: 950, vol: .18, vib: 15, vibF: 10 }); },
  tire() {
    noise(1.5, { type: 'highpass', f: 3500, to: 500, vol: .35, attack: .02 });
    tone(1300, 1.4, { type: 'sawtooth', to: 260, vol: .05, vib: 90, vibF: 34, lp: 3000 });
  },
  boing(delay = 0) { tone(120, .55, { to: 520, vib: 60, vibF: 14, vol: .3, delay }); },
  squeak(delay = 0) {
    tone(700, .35, { type: 'sawtooth', to: 1450, vol: .1, vib: 120, vibF: 30, lp: 2600, delay });
    tone(1350, .45, { type: 'sawtooth', to: 480, vol: .1, vib: 120, vibF: 30, lp: 2600, delay: delay + .38 });
  },
  bells() {
    const s = [[659, .18], [659, .18], [659, .36], [659, .18], [659, .18], [659, .36], [659, .18], [784, .18], [523, .27], [587, .09], [659, .6]];
    melody(s, { type: 'triangle', vol: .17 });
    melody(s.map(([f, l]) => [f * 2, l]), { type: 'sine', vol: .05 });
  },
  flush() {
    noise(1.3, { type: 'bandpass', f: 300, to: 1800, q: 3, vol: .45 });
    noise(1.0, { type: 'lowpass', f: 900, to: 200, vol: .3, delay: .4 });
    tone(420, 1, { to: 120, vol: .08, vib: 40, vibF: 12, delay: .2 });
  },
  pop(delay = 0) { tone(rand(350, 600), .08, { to: 80, vol: .28, delay }); },
  bubbles(delay = 0) {
    for (let i = 0; i < 14; i++) tone(rand(400, 1000), .08, { to: rand(1200, 2100), vol: .08, delay: delay + i * .07 });
  },
  cool() {
    melody([[110, .15], [0, .05], [165, .15], [147, .15], [110, .45]], { type: 'sawtooth', vol: .16, lp: 900, vib: 6 });
    tone(220, .5, { type: 'sawtooth', to: 330, vol: .1, lp: 1200, delay: .55 });
  },
  giant() { tone(62, .8, { type: 'sawtooth', to: 38, vol: .35, lp: 400 }); },
  sad() { melody([[392, .4], [370, .4], [349, .4], [330, 1.1]], { type: 'sawtooth', vol: .1, lp: 1200, vib: 9 }); },
  hehe() { melody([[700, .1], [0, .05], [820, .1], [0, .05], [940, .14]], { type: 'triangle', vol: .2 }); }
};

/* =========================================================
   DESENHO: utilidades
   ========================================================= */
const OUT = '#1d2b53';
function fs(c, fill, lw = 3) {
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = OUT; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
}
function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(.1, r), 0, TAU); }
function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, TAU); }
function rrect(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function eye(c, x, y, r, t) {
  circ(c, x, y, r); fs(c, '#fff', 2.5);
  if ((t % 4) > 3.85) { c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke(); return; }
  circ(c, x + r * .25, y, r * .55); c.fillStyle = OUT; c.fill();
  circ(c, x + r * .4, y - r * .25, r * .2); c.fillStyle = '#fff'; c.fill();
}
function sparkle(c, x, y, r, col = '#fff') {
  c.beginPath();
  c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r);
  c.fillStyle = col; c.fill();
}
function gold(c, a = -30, b = 30) {
  const g = c.createLinearGradient(a, a, b, b);
  g.addColorStop(0, '#fff6a5'); g.addColorStop(.5, '#ffd700'); g.addColorStop(1, '#e0a100');
  return g;
}
function fishBody(c, t, col, belly, opt = {}) {
  c.save(); c.translate(-30, 0); c.rotate(Math.sin(t * 10) * .25);
  c.beginPath(); c.moveTo(4, 0); c.lineTo(-22, -18); c.quadraticCurveTo(-14, 0, -22, 18); c.closePath();
  fs(c, opt.tail || col); c.restore();
  c.beginPath(); c.moveTo(-14, -18); c.quadraticCurveTo(-2, -38, 14, -19); c.closePath(); fs(c, opt.fin || col);
  ell(c, 0, 0, 36, 23); fs(c, col, 0);
  c.save(); ell(c, 0, 0, 36, 23); c.clip(); ell(c, 4, 15, 32, 12); c.fillStyle = belly; c.fill(); c.restore();
  ell(c, 0, 0, 36, 23); fs(c, null);
  c.save(); c.translate(-2, 7); c.rotate(Math.sin(t * 8) * .35);
  ell(c, -6, 0, 10, 5, .5); fs(c, opt.fin || col); c.restore();
}

/* =========================================================
   ITENS PESCÁVEIS
   ========================================================= */
const ITEMS = [
  {
    id: 'sorriso', name: 'Peixinho Sorridente', fish: true, w: 10, d: 0, react: 'happy', color: '#ff8a3d',
    big: 'Que fofo!', msgs: ['Ele mandou um beijinho! 😘', 'O peixe mais simpático do mar!'],
    emo: ['🐟', '💖', '✨', '😘'], sound() { sfx.victory(); },
    draw(c, t) {
      fishBody(c, t, '#ff8a3d', '#ffd29a');
      eye(c, 14, -6, 7, t);
      c.beginPath(); c.arc(27, 4, 6, .1, Math.PI * .9); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
      ell(c, 18, 9, 4, 2.5); c.fillStyle = 'rgba(255,80,120,.5)'; c.fill();
    }
  },
  {
    id: 'oculos', name: 'Peixe de Óculos Escuros', fish: true, w: 7, d: .1, react: 'cool', acc: 'oculos', color: '#3db7ff',
    big: 'Que estiloso! 😎', msgs: ['O peixe mais descolado do mar!', 'Ele até te emprestou os óculos!'],
    emo: ['😎', '🕶️', '✨', '🎸'], sound() { sfx.cool(); sfx.victory(.9); },
    draw(c, t) {
      fishBody(c, t, '#3db7ff', '#c4ecff');
      c.beginPath(); c.moveTo(4, -10); c.lineTo(-10, -7); c.lineWidth = 2.5; c.strokeStyle = '#111'; c.stroke();
      rrect(c, 3, -16, 17, 12, 4); fs(c, '#111', 2);
      rrect(c, 23, -15, 11, 11, 4); fs(c, '#111', 2);
      c.beginPath(); c.moveTo(20, -11); c.lineTo(23, -11); c.stroke();
      c.beginPath(); c.moveTo(7, -7); c.lineTo(12, -14); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke();
      c.beginPath(); c.moveTo(21, 8); c.quadraticCurveTo(28, 11, 33, 3); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
    }
  },
  {
    id: 'balao', name: 'Peixe-Balão', fish: true, w: 7, d: .2, react: 'laugh', color: '#ffd43b',
    big: 'Tá inflando...', msgs: ['Encheu igual balão e... PFFFFF!', 'Ele murchou igual pneu furado!'],
    emo: ['🎈', '💨', '😂', '🤣'],
    sound() {
      sfx.inflate();
      setTimeout(() => { sfx.tire(); bigText('PFFFFFFF! 💨', '#ffd43b'); }, 1200);
    },
    draw(c, t, o) {
      const s = (o && o.inflate) || 1 + Math.sin(t * 3) * .04;
      c.save(); c.scale(s, s);
      c.save(); c.translate(-26, 0); c.rotate(Math.sin(t * 10) * .3);
      c.beginPath(); c.moveTo(2, 0); c.lineTo(-14, -11); c.lineTo(-14, 11); c.closePath(); fs(c, '#ffb703'); c.restore();
      c.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * TAU;
        c.moveTo(Math.cos(a - .14) * 25, Math.sin(a - .14) * 25);
        c.lineTo(Math.cos(a) * 35, Math.sin(a) * 35);
        c.lineTo(Math.cos(a + .14) * 25, Math.sin(a + .14) * 25);
      }
      fs(c, '#fff3b0', 2);
      circ(c, 0, 0, 27); fs(c, '#ffd43b');
      c.save(); circ(c, 0, 0, 27); c.clip(); ell(c, 2, 16, 26, 12); c.fillStyle = '#fff3b0'; c.fill(); c.restore();
      circ(c, 0, 0, 27); fs(c, null);
      for (const [x, y] of [[-12, -12], [-16, 4], [-4, -18], [-6, 2]]) { circ(c, x, y, 2.5); c.fillStyle = '#f08c00'; c.fill(); }
      eye(c, 7, -9, 8, t); eye(c, 19, -6, 6.5, t + .3);
      circ(c, 23, 9, 4); fs(c, '#ff6b6b', 2);
      c.restore();
    }
  },
  {
    id: 'peruca', name: 'Peixe de Peruca', fish: true, w: 6, d: .1, react: 'laugh', acc: 'peruca', color: '#ff7eb6',
    big: 'Que cabelo é esse?!', msgs: ['Peixe pronto pra festa! 💇', 'Ele te emprestou a peruca!'],
    emo: ['💇', '🌈', '😂', '💅'], sound() { sfx.boing(); sfx.boing(.45); sfx.victory(.9); },
    draw(c, t) {
      fishBody(c, t, '#ff7eb6', '#ffd1e6');
      const cols = ['#ff4757', '#ffa502', '#ffd32a', '#2ed573', '#1e90ff', '#a55eea'];
      for (let i = 0; i < 10; i++) {
        const a = Math.PI * (1.08 + i * .085);
        const r = 26 + (i % 2) * 6;
        circ(c, 2 + Math.cos(a) * r, -4 + Math.sin(a) * r + Math.sin(t * 6 + i) * 1.5, 8);
        fs(c, cols[i % cols.length], 2);
      }
      eye(c, 15, -4, 7, t);
      c.beginPath();
      for (let i = 0; i < 3; i++) { c.moveTo(11 + i * 4, -11); c.lineTo(9 + i * 5, -16); }
      c.lineWidth = 2; c.strokeStyle = OUT; c.stroke();
      ell(c, 33, 6, 4, 3.4); fs(c, '#e8114a', 2);
    }
  },
  {
    id: 'lanterna', name: 'Peixe-Lanterna Pisca-Pisca', fish: true, w: 5, d: .5, react: 'wow', color: '#5c6bc0',
    big: 'Pisca-pisca!', msgs: ['Feliz Natal no fundo do mar! 🎄', 'Ele é a árvore de Natal do oceano!'],
    emo: ['🎄', '💡', '✨', '🎅'], sound() { sfx.bells(); },
    draw(c, t) {
      c.beginPath(); c.moveTo(16, -18); c.quadraticCurveTo(28, -52, 46, -38); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
      fishBody(c, t, '#3949ab', '#7986cb', { fin: '#5c6bc0' });
      c.beginPath(); c.moveTo(37, -2); c.lineTo(18, 7); c.lineTo(34, 15); c.closePath(); fs(c, '#1a1a40', 2);
      c.beginPath();
      for (let i = 0; i < 3; i++) { c.moveTo(22 + i * 5, 7 + i); c.lineTo(24 + i * 5, 11 + i); c.lineTo(26 + i * 5, 7 + i); }
      c.fillStyle = '#fff'; c.fill();
      eye(c, 11, -8, 6, t);
      const pulse = .6 + Math.sin(t * 6) * .4;
      const g = c.createRadialGradient(46, -38, 1, 46, -38, 18);
      g.addColorStop(0, `rgba(255,245,120,${pulse})`); g.addColorStop(1, 'rgba(255,245,120,0)');
      c.fillStyle = g; c.fillRect(26, -58, 40, 40);
      circ(c, 46, -38, 6); fs(c, '#fff176', 2);
      c.beginPath();
      for (let x = -30; x <= 26; x += 2) { const y = 6 + Math.sin(x * .15) * 4; x === -30 ? c.moveTo(x, y) : c.lineTo(x, y); }
      c.lineWidth = 1.5; c.strokeStyle = '#2e7d32'; c.stroke();
      const lc = ['#ff1744', '#ffea00', '#00e676', '#2979ff', '#ff9100', '#d500f9'];
      for (let i = 0; i < 7; i++) {
        const x = -27 + i * 8.5, y = 9 + Math.sin(x * .15) * 4;
        const on = (Math.floor(t * 5) + i) % 2 === 0;
        if (on) { circ(c, x, y, 6); c.fillStyle = lc[i % 6] + '55'; c.fill(); }
        ell(c, x, y, 2.6, 3.6); fs(c, on ? lc[i % 6] : '#555', 1.2);
      }
    }
  },
  {
    id: 'bota', name: 'Bota Velha Furada', fish: false, fit: .72, w: 8, d: .3, react: 'gross', color: '#8d5a2b',
    big: 'Nossa, que fedor! 🤢', msgs: ['Uma bota com chulé!', 'Tem até uma meia furada dentro!'],
    emo: ['🤢', '💨', '🧦', '🪰', '👃'], sound() { sfx.fart(); sfx.ew(.9); },
    draw(c, t) {
      c.save(); c.translate(-10, 18);
      c.save(); c.translate(-2, -40); c.rotate(Math.sin(t * 3) * .25);
      rrect(c, -10, -26, 20, 30, 6); fs(c, '#fff', 0);
      c.save(); rrect(c, -10, -26, 20, 30, 6); c.clip(); c.fillStyle = '#ff4757';
      for (let k = 0; k < 4; k++) c.fillRect(-10, -24 + k * 8, 20, 4);
      c.restore(); rrect(c, -10, -26, 20, 30, 6); fs(c, null);
      circ(c, 3, -18, 2.5); c.fillStyle = '#ffcf9e'; c.fill();
      c.restore();
      c.beginPath(); c.moveTo(-18, -40); c.lineTo(14, -40); c.lineTo(14, 0);
      c.quadraticCurveTo(42, 0, 44, 18); c.lineTo(44, 26); c.lineTo(-18, 26); c.closePath(); fs(c, '#8d5a2b');
      rrect(c, -21, -45, 38, 9, 3); fs(c, '#a1693a');
      rrect(c, -21, 22, 67, 9, 3); fs(c, '#4e342e');
      rrect(c, -10, -24, 15, 12, 2); fs(c, '#c49a6c', 2);
      ell(c, 34, 14, 6, 5); fs(c, '#2b1b12', 2);
      c.beginPath(); c.moveTo(14, -6); c.lineTo(24, 2); c.moveTo(14, 2); c.lineTo(22, -4);
      c.lineWidth = 2; c.strokeStyle = '#ffe0b2'; c.stroke();
      c.globalAlpha = .85;
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        for (let y = 0; y <= 28; y += 2) {
          const x = -14 + i * 14 + Math.sin(y * .25 + t * 6 + i) * 4, yy = -72 - y - Math.sin(t * 2 + i) * 3;
          y === 0 ? c.moveTo(x, yy) : c.lineTo(x, yy);
        }
        c.lineWidth = 3; c.strokeStyle = '#7bed9f'; c.stroke();
      }
      c.globalAlpha = 1;
      const fx = Math.cos(t * 5) * 34 + 8, fy = -60 + Math.sin(t * 7) * 14;
      ell(c, fx - 2, fy - 4, 4, 2.5, -.5); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill();
      ell(c, fx + 2, fy - 4, 4, 2.5, .5); c.fill();
      circ(c, fx, fy, 3); c.fillStyle = '#111'; c.fill();
      c.restore();
    }
  },
  {
    id: 'galinha', name: 'Galinha de Borracha', fish: false, w: 6, d: .15, react: 'laugh', color: '#ffe066',
    big: 'Uma galinha no mar?!', msgs: ['CÓ-CÓ-CÓ... SQUEEEEAK!', 'Ela veio nadando de onde?!'],
    emo: ['🐔', '🥚', '😂', '❓'], sound() { sfx.squeak(); sfx.squeak(1); },
    draw(c, t) {
      c.save(); c.translate(-4, 2);
      c.beginPath(); c.moveTo(-6, 22); c.lineTo(-8, 38); c.lineTo(-14, 42); c.moveTo(-8, 38); c.lineTo(-2, 42);
      c.moveTo(6, 22); c.lineTo(8, 38); c.lineTo(2, 42); c.moveTo(8, 38); c.lineTo(14, 42);
      c.lineWidth = 3; c.strokeStyle = '#f08c00'; c.stroke();
      for (let i = 0; i < 3; i++) { ell(c, -26, -2 + i * 7, 8, 4, -.6 + i * .4); fs(c, '#ffe066', 2); }
      ell(c, 0, 10, 26, 18); fs(c, '#ffe066');
      ell(c, -4, 9, 12, 8, -.3); fs(c, '#ffd23f', 2);
      const sw = Math.sin(t * 4) * 3;
      c.beginPath(); c.moveTo(12, 2); c.quadraticCurveTo(28, -8, 22 + sw, -26);
      c.lineWidth = 15; c.strokeStyle = OUT; c.stroke(); c.lineWidth = 10; c.strokeStyle = '#ffe066'; c.stroke();
      for (const [x, y] of [[16, -42], [22, -45], [28, -42]]) { circ(c, x + sw, y, 5); fs(c, '#ff4757', 2); }
      circ(c, 22 + sw, -31, 11); fs(c, '#ffe066');
      const open = 2 + Math.abs(Math.sin(t * 5)) * 5;
      c.beginPath(); c.moveTo(31 + sw, -35); c.lineTo(45 + sw, -33); c.lineTo(31 + sw, -31); c.closePath(); fs(c, '#ff922b', 2);
      c.beginPath(); c.moveTo(31 + sw, -29); c.lineTo(43 + sw, -29 + open); c.lineTo(30 + sw, -26); c.closePath(); fs(c, '#ff922b', 2);
      ell(c, 30 + sw, -21, 3, 5); fs(c, '#ff4757', 1.5);
      c.beginPath(); c.moveTo(21 + sw, -38); c.lineTo(27 + sw, -32); c.moveTo(27 + sw, -38); c.lineTo(21 + sw, -32);
      c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
      c.restore();
    }
  },
  {
    id: 'chiclete', name: 'Monstro de Chiclete', fish: false, w: 5, d: .35, react: 'gross', color: '#ff8fd0',
    big: 'ECA! Grudou! 😝', msgs: ['Ele é mastigado e grudento!', 'Monstrinho de chiclete de morango!'],
    emo: ['🍬', '👾', '🫧', '😝'],
    sound() { for (let i = 0; i < 6; i++) sfx.pop(i * .17 + Math.random() * .05); sfx.boing(1.1); },
    draw(c, t) {
      c.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = i / 48 * TAU, r = 30 + Math.sin(a * 5 + t * 3) * 3;
        const x = Math.cos(a) * r, y = Math.sin(a) * r * .9;
        i === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
      }
      c.closePath(); fs(c, '#ff8fd0');
      for (const [x, k] of [[-14, 0], [2, 1.3], [16, 2.6]]) {
        const l = 8 + Math.sin(t * 2 + k) * 5;
        rrect(c, x - 3.5, 20, 7, l + 6, 3.5); fs(c, '#ff8fd0', 2);
      }
      ell(c, -12, -16, 7, 4, -.5); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill();
      eye(c, -10, -8, 7, t); eye(c, 7, -13, 9, t + .5); eye(c, 18, 2, 5, t + 1);
      c.beginPath(); c.arc(-1, 6, 11, .15, Math.PI - .15); c.closePath(); fs(c, '#7a1f4f', 2);
      ell(c, -1, 13, 5, 3); c.fillStyle = '#ff4fa3'; c.fill();
      const ph = (t * .6) % 1, br = 3 + ph * 16;
      circ(c, 30 + br * .7, 4, br); c.fillStyle = 'rgba(255,170,220,.55)'; c.fill();
      c.lineWidth = 2; c.strokeStyle = '#ff4fa3'; c.stroke();
    }
  },
  {
    id: 'vaso', name: 'Vaso Sanitário Dourado', fish: false, w: 3, d: .55, react: 'laugh', color: '#ffd700',
    big: 'Um trono de OURO?! 🚽', msgs: ['Que privada chique!', 'Só falta a descarga dourada!'],
    emo: ['🚽', '✨', '💰', '😂', '🧻'], sound() { sfx.flush(); sfx.fanfare(1.25); },
    draw(c, t) {
      const g = gold(c);
      rrect(c, -36, -42, 22, 44, 4); fs(c, g);
      rrect(c, -39, -47, 28, 7, 3); fs(c, g);
      rrect(c, -18, -36, 7, 4, 2); fs(c, '#fff6a5', 2);
      c.beginPath(); c.moveTo(-2, 20); c.lineTo(18, 20); c.lineTo(23, 34); c.lineTo(-7, 34); c.closePath(); fs(c, g);
      c.beginPath(); c.moveTo(-16, -6); c.lineTo(34, -6); c.quadraticCurveTo(34, 18, 14, 22); c.lineTo(-6, 22);
      c.quadraticCurveTo(-16, 14, -16, -6); fs(c, g);
      ell(c, 9, -8, 26, 6.5); fs(c, g);
      ell(c, 11, -8, 17, 3.5); fs(c, '#4fc3f7', 2);
      for (let i = 0; i < 4; i++) {
        const s = 3 + Math.abs(Math.sin(t * 4 + i * 1.7)) * 5;
        sparkle(c, [-30, 30, 40, -10][i], [-52, -24, 20, 30][i], s, '#fff');
      }
    }
  },
  {
    id: 'bau', name: 'Baú do Tesouro Pum-Pum', fish: false, w: 3, d: .6, react: 'laugh', color: '#a0522d',
    big: 'Pum de bolhas! 💨', msgs: ['Tesouro... com cheirinho!', 'O baú soltou um PUM de bolhas!'],
    emo: ['💰', '🫧', '💨', '😂', '💎'], sound() { sfx.fart(); sfx.bubbles(.6); sfx.fanfare(1.5); },
    draw(c, t) {
      const open = .35 + Math.sin(t * 4) * .15;
      for (let i = 0; i < 6; i++) {
        const ph = (t * .8 + i / 6) % 1;
        circ(c, -12 + i * 6 + Math.sin(t * 3 + i) * 6, -12 - ph * 52, 3 + ph * 5);
        c.fillStyle = `rgba(200,240,255,${.7 - ph * .5})`; c.fill();
        c.lineWidth = 1.5; c.strokeStyle = `rgba(41,121,255,${.8 - ph * .6})`; c.stroke();
      }
      for (let i = 0; i < 6; i++) { circ(c, -22 + i * 9, -8, 5); fs(c, '#ffd700', 1.5); }
      rrect(c, -34, -6, 68, 34, 5); fs(c, '#a0522d');
      for (const x of [-26, 18]) { c.beginPath(); c.rect(x, -6, 8, 34); fs(c, '#ffc107', 2); }
      c.save(); c.translate(-34, -6); c.rotate(-open);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(68, 0); c.lineTo(68, -14); c.quadraticCurveTo(34, -30, 0, -14); c.closePath();
      fs(c, '#b5652f');
      for (const x of [8, 52]) { c.beginPath(); c.rect(x, -22, 8, 22); fs(c, '#ffc107', 2); }
      c.restore();
      rrect(c, -7, -2, 14, 13, 3); fs(c, '#ffc107', 2);
      circ(c, 0, 3, 2); c.fillStyle = OUT; c.fill();
      c.fillRect(-1, 3, 2, 5);
    }
  },
  {
    id: 'coroa', name: 'Coroa de Rei', fish: false, w: 2, d: .7, react: 'wow', acc: 'coroa', heavy: true, color: '#ffd700',
    big: 'VIVA O REI! 👑', msgs: ['Agora você é o REI DO MAR!', 'Vida longa ao rei pescador!'],
    emo: ['👑', '💎', '✨', '🎺', '🏰'], sound() { sfx.fanfare(); sfx.victory(1.5); },
    draw(c, t) {
      const g = gold(c);
      c.beginPath(); c.moveTo(-32, 14); c.lineTo(-32, -14); c.lineTo(-16, 2); c.lineTo(0, -24); c.lineTo(16, 2);
      c.lineTo(32, -14); c.lineTo(32, 14); c.closePath(); fs(c, g);
      rrect(c, -34, 6, 68, 13, 3); fs(c, '#ffb300');
      for (const [x, y, r] of [[-32, -18, 4.5], [0, -28, 5.5], [32, -18, 4.5]]) { circ(c, x, y, r); fs(c, '#fff176', 2); }
      circ(c, 0, 12, 4.5); fs(c, '#e91e63', 2);
      circ(c, -19, 12, 3.5); fs(c, '#2196f3', 2);
      circ(c, 19, 12, 3.5); fs(c, '#4caf50', 2);
      for (let i = 0; i < 3; i++) sparkle(c, [-24, 26, 6][i], [-28, -30, -4][i], 2 + Math.abs(Math.sin(t * 4 + i * 2)) * 5);
    }
  },
  {
    id: 'gigante', name: 'PEIXE GIGANTE', fish: true, w: 2, d: .6, react: 'wow', heavy: true, color: '#2ecc71', size: 1.35,
    big: 'PEIXE GIGANTE!!!', msgs: ['QUE PEIXÃO ENORME!', 'Ele é maior que o barco!'],
    emo: ['🐋', '💪', '🏆', '😱', '🎉'], sound() { sfx.giant(); sfx.fanfare(.6); sfx.victory(2.2); },
    draw(c, t) {
      c.save(); c.scale(1.25, 1.25);
      fishBody(c, t, '#2ecc71', '#d5f5e3', { fin: '#27ae60', tail: '#27ae60' });
      c.lineWidth = 1.5; c.strokeStyle = 'rgba(29,43,83,.35)';
      for (let x = -18; x <= 6; x += 8) for (let y = -10; y <= 4; y += 8) { c.beginPath(); c.arc(x, y, 4, .3, Math.PI - .3); c.stroke(); }
      eye(c, 15, -8, 7, t);
      c.beginPath(); c.moveTo(8, -18); c.lineTo(22, -14); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
      c.beginPath(); c.moveTo(18, 4); c.quadraticCurveTo(27, 16, 36, 2); c.closePath(); fs(c, '#7b1d1d', 2);
      c.beginPath();
      for (let i = 0; i < 4; i++) { c.moveTo(20 + i * 4, 5); c.lineTo(22 + i * 4, 9); c.lineTo(24 + i * 4, 5); }
      c.fillStyle = '#fff'; c.fill();
      c.restore();
    }
  }
];
const ITEM = Object.fromEntries(ITEMS.map(it => [it.id, it]));

/* =========================================================
   CENA / ESTADO
   ========================================================= */
const cv = $('cv'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, U = 1, waterY = 200, T = 0;
const boat = { x: 200, tx: 200, facing: 1, angle: 0, kick: 0 };
const G = {
  state: 'idle', t: 0, hook: { x: 0, y: 0 }, tgt: { x: 0, y: 0 }, vy: 0, hooked: null,
  attractAt: 0, attractor: null, pulls: 0, need: 3, pullY: 0, react: null, acc: null,
  next: null, revealT: 0, tickT: 0, wasUnder: false, hintLock: 0
};
let creatures = [], bubbles = [], drops = [], confetti = [], puffs = [], ripples = [];
let clouds = [], weeds = [], bgFish = [], birds = [], decor = [];
const sun = { x: 0, y: 0, r: 40, laugh: 0 };
let photoCanvas = null;

function waveY(x) { return waterY + Math.sin(x * .018 + T * 2) * 4 * U + Math.sin(x * .041 - T * 1.4) * 2.5 * U; }
function depthRange() { const top = waterY + 55 * U, bot = Math.max(top + 30, H - 80 * U); return [top, bot]; }

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  U = clamp(Math.min(W / 760, H / 640), .6, 1.35);
  waterY = Math.max(H * .33, 76 + 150 * U);
  sun.r = 38 * U; sun.x = W - sun.r - 30 * U; sun.y = Math.max(64 + sun.r, waterY * .45);
  weeds = []; for (let x = 20; x < W; x += rand(50, 110) * U) weeds.push({ x, h: rand(50, 120) * U, ph: rand(0, 6), c: pick(['#2ecc71', '#27ae60', '#45d17d']) });
  decor = []; for (let i = 0; i < Math.max(2, W / 260); i++) decor.push({ x: rand(30, W - 30), k: pick(['star', 'shell']), r: rand(.8, 1.2) });
  boat.x = clamp(boat.x || W * .35, 90 * U, W - 90 * U); boat.tx = boat.x;
  const [top, bot] = depthRange();
  for (const k of creatures) k.baseY = clamp(k.baseY, top, bot);
}

function init() {
  resize();
  boat.x = boat.tx = W * .35;
  for (let i = 0; i < 4; i++) clouds.push({ x: rand(0, W), y: rand(.15, .55), s: rand(.7, 1.3), v: rand(8, 20) });
  for (let i = 0; i < 2; i++) birds.push({ x: rand(0, W), y: rand(.2, .5), v: rand(25, 45), ph: rand(0, 6) });
  for (let i = 0; i < 6; i++) bgFish.push(newBgFish(true));
  const n = Math.round(clamp(W * H / 95000, 5, 9));
  for (let i = 0; i < n; i++) creatures.push(spawnCreature(true));
  const saved = store.get('pescaria_foto', null);
  if (saved) { const img = new Image(); img.onload = () => { photoCanvas = toCanvas(img); }; img.src = saved; }
  updateAlbumCount();
  setState('idle');
}

function newBgFish(initial) {
  const dir = Math.random() < .5 ? 1 : -1;
  const [top, bot] = depthRange();
  return { x: initial ? rand(0, W) : (dir > 0 ? -30 : W + 30), y: rand(top, bot), dir, v: rand(20, 45), s: rand(.4, .7), c: pick(['#ffffff', '#b3e5fc', '#80deea']) };
}

function pickType() {
  let tot = 0;
  const ws = ITEMS.map(it => { const w = it.w * (coll[it.id] ? 1 : 2.2); tot += w; return w; });
  let r = Math.random() * tot;
  for (let i = 0; i < ITEMS.length; i++) { r -= ws[i]; if (r <= 0) return ITEMS[i]; }
  return ITEMS[0];
}
function spawnCreature(initial) {
  const it = pickType(), dir = Math.random() < .5 ? 1 : -1;
  const [top, bot] = depthRange();
  const y = top + (bot - top) * (it.d + Math.random() * (1 - it.d) * .95);
  return {
    type: it.id, dir, y, baseY: y, ph: rand(0, 10), mode: 'swim',
    x: initial ? rand(40, W - 40) : (dir > 0 ? -90 * U : W + 90 * U),
    vx: (it.fish ? rand(35, 70) : rand(16, 30)) * U, s: .85 * (it.size || 1)
  };
}

/* ---------- Barco ---------- */
function boatPoint(lx, ly) {
  const bx = boat.x, by = waveY(boat.x) - 4 * U, a = boat.angle, px = lx * U, py = ly * U;
  return { x: bx + px * Math.cos(a) - py * Math.sin(a), y: by + px * Math.sin(a) + py * Math.cos(a) };
}
const rodTip = () => boatPoint(boat.facing * 95, -125);

/* =========================================================
   ESTADOS / LÓGICA
   ========================================================= */
const HINTS = {
  idle: '👆 Toque na água para jogar o anzol!',
  moving: '🚤 Vruuuum!',
  casting: '🎣 Lá vai o anzol!',
  waiting: '🤫 Shhh... espera um peixe morder!',
  suspense: '😱 ALGUMA COISA MORDEU!',
  tug: '', reeling: '🎣 Puxando...', retract: '🎣 Recolhendo...', reveal: ''
};
const hintEl = $('hint'), pux = $('puxar'), pbar = $('pbar').firstElementChild;
function setHint(txt, lockMs = 0) {
  if (!lockMs && performance.now() < G.hintLock) return;
  if (lockMs) G.hintLock = performance.now() + lockMs;
  if (hintEl.textContent !== txt) hintEl.textContent = txt;
}
function setState(s) {
  G.state = s; G.t = 0;
  if (s === 'tug') setHint(`💪 Aperta PUXAR! (${G.pulls}/${G.need})`);
  else setHint(HINTS[s] || '');
  pux.classList.toggle('urgent', s === 'suspense' || s === 'tug');
  pux.classList.toggle('dim', s === 'moving' || s === 'reveal' || s === 'reeling' || s === 'retract');
  pbar.style.width = (s === 'tug' ? G.pulls / G.need * 100 : 0) + '%';
}

function planCast(x, y) {
  const f = x < boat.x - 20 * U ? -1 : x > boat.x + 20 * U ? 1 : boat.facing;
  boat.facing = f;
  boat.tx = clamp(x - f * 95 * U, 80 * U, W - 80 * U);
  G.tgt = { x, y };
  setState('moving');
}
function startCast() {
  const tip = rodTip();
  G.hook.x = tip.x; G.hook.y = tip.y + 40 * U; G.vy = -260 * U;
  setState('casting'); sfx.cast();
}
function hangHook(dt) {
  const tip = rodTip();
  G.hook.x += (tip.x + Math.sin(T * 2) * 3 * U - G.hook.x) * Math.min(1, dt * 12);
  G.hook.y += (tip.y + 42 * U - G.hook.y) * Math.min(1, dt * 12);
}
function releaseAttract() { for (const k of creatures) if (k.mode === 'attract') { k.mode = 'swim'; k.baseY = k.y; } G.attractor = null; }

function tapWater(x, y) {
  const [top, bot] = depthRange();
  y = clamp(y, top - 10 * U, bot + 20 * U);
  ripples.push({ x, y: waveY(x), r: 4, life: 1 });
  sfx.splash(false);
  if (G.state === 'idle') planCast(x, y);
  else if (G.state === 'waiting' || G.state === 'casting') { G.next = { x, y }; releaseAttract(); setState('retract'); }
  else if (G.state === 'moving') { planCast(x, y); }
}

function bite(k) {
  creatures.splice(creatures.indexOf(k), 1);
  creatures.push(spawnCreature(false));
  G.attractor = null; releaseAttract();
  G.hooked = k; k.mode = 'hooked';
  const it = ITEM[k.type];
  G.need = it.heavy ? 5 : 3; G.pulls = 0;
  setState('suspense');
  sfx.bite(); sfx.drumroll(1.4);
  bigText('O QUE SERÁ?!', '#ffd43b');
  floatEmojis(['❓', '❗', '😱', '❓'], G.hook.x, waveY(G.hook.x), 5);
}

function pull() {
  const ac = audio(); void ac;
  if (G.state === 'idle') {
    const tip = rodTip(), [top, bot] = depthRange();
    G.tgt = { x: tip.x, y: rand(top, bot) };
    startCast(); return;
  }
  if (G.state === 'waiting' || G.state === 'casting') {
    let best = null, bd = 150 * U;
    for (const k of creatures) { const d = Math.hypot(k.x - G.hook.x, k.y - G.hook.y); if (d < bd) { bd = d; best = k; } }
    if (best && G.state === 'waiting') { bite(best); return; }
    releaseAttract(); G.hooked = null; setState('reeling'); sfx.tug(); return;
  }
  if (G.state === 'suspense' || G.state === 'tug') {
    if (G.state === 'suspense') setState('tug');
    G.pulls++; G.t = 0;
    boat.kick = .14 * boat.facing;
    sfx.tug();
    const tip = rodTip();
    G.pullY = Math.max(tip.y + 60 * U, G.hook.y - (G.hook.y - waterY) / Math.max(1, G.need - G.pulls + 1) * .6);
    splashAt(G.hook.x, false, 6);
    pbar.style.width = (G.pulls / G.need * 100) + '%';
    setHint(`💪 PUXA! PUXA! (${G.pulls}/${G.need})`);
    if (G.pulls >= G.need) { setState('reeling'); bigText(pick(['VAAAAI!', 'FORÇA!', 'UPAAA!']), '#7bed9f'); }
  }
}

function finishReel() {
  if (G.hooked) catchIt();
  else {
    sfx.sad();
    bigText('Nada! Só água 💧', '#4cc9f0');
    G.react = { type: 'worried', t: 0, dur: 1.8 };
    setState('idle');
    setHint('😉 Dica: espere algo morder antes de puxar!', 3500);
  }
}

function catchIt() {
  const k = G.hooked, it = ITEM[k.type];
  setState('reveal'); G.revealT = 0;
  const isNew = !coll[it.id];
  coll[it.id] = (coll[it.id] || 0) + 1; store.set('pescaria_colecao', coll); updateAlbumCount();
  it.sound();
  const msg = pick(it.msgs);
  bigText(it.big, it.color);
  G.react = { type: it.react, t: 0, dur: it.id === 'balao' ? 3.2 : 2.8 };
  if (it.acc) G.acc = it.acc;
  const hp = boatPoint(0, -92);
  floatEmojis(it.emo, hp.x, hp.y, 12);
  confettiBurst(it.heavy ? 120 : 60);
  if (it.id === 'bau') for (let i = 0; i < 30; i++) bubbles.push({ x: G.hook.x + rand(-20, 20) * U, y: G.hook.y + 20 * U, r: rand(3, 9) * U, vy: rand(60, 160) * U, ph: rand(0, 6), air: true });
  setTimeout(() => openCard(it, msg, isNew), it.id === 'balao' ? 3100 : 1300);
}

/* =========================================================
   PARTÍCULAS / EFEITOS
   ========================================================= */
function splashAt(x, big, n) {
  n = n || (big ? 24 : 10);
  const y = waveY(x);
  for (let i = 0; i < n; i++) drops.push({ x, y, vx: rand(-170, 170) * U, vy: -rand(150, big ? 420 : 260) * U, r: rand(2, 5) * U, life: 1 });
  ripples.push({ x, y, r: 6, life: 1 });
}
function confettiBurst(n) {
  const cols = ['#ff4757', '#ffd43b', '#7bed9f', '#4cc9f0', '#a55eea', '#ff9f1a'];
  for (let i = 0; i < n; i++) confetti.push({ x: rand(0, W), y: rand(-80, -10), vx: rand(-40, 40), vy: rand(80, 220), rot: rand(0, 6), vr: rand(-8, 8), c: pick(cols), w: rand(6, 12), life: rand(2.5, 4) });
}
const fx = $('fx');
function floatEmojis(list, x, y, n = 8) {
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    s.className = 'fl'; s.textContent = list[i % list.length];
    s.style.left = x + 'px'; s.style.top = y + 'px';
    s.style.setProperty('--dx', rand(-170, 170) + 'px');
    s.style.setProperty('--dy', -rand(120, 320) + 'px');
    s.style.setProperty('--r', rand(-50, 50) + 'deg');
    s.style.animationDelay = (i * .07) + 's';
    s.style.fontSize = rand(28, 56) + 'px';
    fx.appendChild(s);
    setTimeout(() => s.remove(), 2600 + i * 70);
  }
}
const bigEl = $('big');
function bigText(txt, color = '#fff') {
  bigEl.textContent = txt; bigEl.style.color = color;
  bigEl.classList.remove('show'); void bigEl.offsetWidth; bigEl.classList.add('show');
}

/* =========================================================
   UPDATE
   ========================================================= */
function update(dt) {
  const tip = rodTip();
  switch (G.state) {
    case 'idle': case 'reveal': hangHook(dt); break;
    case 'moving': {
      const dx = boat.tx - boat.x, st = 300 * U * dt;
      if (Math.abs(dx) <= st) { boat.x = boat.tx; startCast(); }
      else {
        boat.x += Math.sign(dx) * st;
        if (Math.random() < .5) bubbles.push({ x: boat.x - Math.sign(dx) * 80 * U, y: waterY + 12 * U, r: rand(2, 5) * U, vy: rand(20, 60) * U, ph: rand(0, 6) });
      }
      hangHook(dt); break;
    }
    case 'casting': {
      G.vy += 1500 * U * dt;
      if (G.hook.y > waveY(G.hook.x)) G.vy = Math.min(G.vy, 420 * U);
      G.hook.y += G.vy * dt;
      G.hook.x += (tip.x - G.hook.x) * Math.min(1, dt * 8);
      if (G.hook.y >= G.tgt.y && G.vy > 0) {
        G.hook.y = G.tgt.y; setState('waiting');
        G.attractAt = rand(1.2, 3.2); G.attractor = null;
      }
      break;
    }
    case 'waiting': {
      G.t += dt;
      G.hook.x += (tip.x + Math.sin(T * 1.3) * 3 * U - G.hook.x) * Math.min(1, dt * 4);
      G.hook.y = G.tgt.y + Math.sin(T * 2) * 3 * U;
      if (!G.attractor && G.t > G.attractAt && creatures.length) {
        let best = creatures[0], bd = Infinity;
        for (const k of creatures) { const d = Math.hypot(k.x - G.hook.x, k.y - G.hook.y); if (d < bd) { bd = d; best = k; } }
        best.mode = 'attract'; G.attractor = best;
        setHint('👀 Olha! Tem alguém chegando...');
      }
      break;
    }
    case 'suspense': {
      G.t += dt;
      G.hook.x = tip.x + Math.sin(T * 40) * 4 * U;
      if (G.t > 1.5) { setState('tug'); bigText('PUXA! PUXA!', '#ff4757'); }
      break;
    }
    case 'tug': {
      G.t += dt;
      G.hook.x = tip.x + Math.sin(T * 35) * 5 * U;
      if (G.pullY) G.hook.y += (G.pullY - G.hook.y) * Math.min(1, dt * 8);
      if (G.t > 5 && G.t - dt <= 5) setHint('👉 Aperta o botão vermelho PUXAR!');
      if (G.t > 9) { setState('reeling'); bigText('UFA!', '#7bed9f'); }
      break;
    }
    case 'reeling': {
      G.hook.y -= 680 * U * dt;
      G.hook.x += (tip.x - G.hook.x) * Math.min(1, dt * 10);
      G.tickT += dt; if (G.tickT > .06) { G.tickT = 0; sfx.tick(); }
      if (G.hook.y <= tip.y + 45 * U) { G.hook.y = tip.y + 45 * U; finishReel(); }
      break;
    }
    case 'retract': {
      G.hook.y -= 950 * U * dt;
      G.hook.x += (tip.x - G.hook.x) * Math.min(1, dt * 10);
      if (G.hook.y <= tip.y + 42 * U) {
        const n = G.next; G.next = null; setState('idle');
        if (n) planCast(n.x, n.y);
      }
      break;
    }
  }
  if (G.state === 'reveal') G.revealT += dt;

  // entrada e saída da água
  const under = G.hook.y > waveY(G.hook.x) + 2;
  if (under !== G.wasUnder) {
    const big = G.state === 'reeling' && !!G.hooked;
    splashAt(G.hook.x, big);
    if (G.state !== 'idle' && G.state !== 'moving') sfx.splash(big);
  }
  G.wasUnder = under;

  // barco
  const slope = Math.atan2(waveY(boat.x + 25) - waveY(boat.x - 25), 50);
  let rock = 0;
  if (G.react && ['gross', 'laugh', 'wow'].includes(G.react.type)) {
    const dec = 1 - G.react.t / G.react.dur;
    rock = Math.sin(G.react.t * 9) * .16 * dec;
  }
  if (G.state === 'suspense' || G.state === 'tug') rock += Math.sin(T * 22) * .03 + boat.facing * .06;
  boat.kick *= Math.pow(.02, dt);
  boat.angle = Math.sin(T * 1.6) * .035 + slope * .6 + rock - boat.kick;
  if (G.react) { G.react.t += dt; if (G.react.t > G.react.dur) G.react = null; }
  if (sun.laugh > 0) sun.laugh -= dt;

  // criaturas
  const [top, bot] = depthRange();
  for (let i = creatures.length - 1; i >= 0; i--) {
    const k = creatures[i], it = ITEM[k.type];
    const mx = k.x + k.dir * 30 * k.s * U, dH = Math.hypot(mx - G.hook.x, k.y - G.hook.y);
    if (k.mode === 'attract' && G.state === 'waiting') {
      const tx = G.hook.x - k.dir * 30 * k.s * U, dx = tx - k.x, dy = G.hook.y - k.y, d = Math.hypot(dx, dy) || 1;
      if (Math.abs(G.hook.x - k.x) > 12 * U) k.dir = G.hook.x > k.x ? 1 : -1;
      const sp = Math.max(120 * U, d * .9);
      k.x += dx / d * sp * dt; k.y += dy / d * sp * dt; k.baseY = k.y;
    } else {
      if (k.mode === 'attract') k.mode = 'swim';
      k.x += k.dir * k.vx * dt;
      k.baseY = clamp(k.baseY, top, bot);
      k.y = k.baseY + Math.sin(T * 1.5 + k.ph) * 8 * U;
      if ((k.dir > 0 && k.x > W + 100 * U) || (k.dir < 0 && k.x < -100 * U)) { creatures[i] = spawnCreature(false); continue; }
    }
    if (G.state === 'waiting' && dH < 24 * U) { bite(k); break; }
    if (it.fish && Math.random() < dt * .3) bubbles.push({ x: mx, y: k.y - 6 * U, r: rand(2, 4) * U, vy: rand(30, 60) * U, ph: rand(0, 6) });
  }
  for (const f of bgFish) { f.x += f.dir * f.v * U * dt; }
  bgFish = bgFish.map(f => (f.x < -40 || f.x > W + 40) ? newBgFish(false) : f);

  // bolhas
  if (Math.random() < dt * 4) bubbles.push({ x: rand(0, W), y: H - 20 * U, r: rand(2, 6) * U, vy: rand(25, 70) * U, ph: rand(0, 6) });
  for (const b of bubbles) { b.y -= b.vy * dt; b.x += Math.sin(T * 3 + b.ph) * 18 * U * dt; }
  bubbles = bubbles.filter(b => {
    if (b.y < waveY(b.x) + 2) { if (b.r > 5 * U) ripples.push({ x: b.x, y: waveY(b.x), r: 2, life: .6 }); return false; }
    return true;
  });
  for (const d of drops) { d.vy += 900 * U * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt * 1.2; }
  drops = drops.filter(d => d.life > 0 && d.y < waveY(d.x) + 8 || d.vy < 0);
  for (const c of confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; c.life -= dt; c.vx += Math.sin(T * 4 + c.rot) * 30 * dt; }
  confetti = confetti.filter(c => c.life > 0 && c.y < H + 20);
  for (const p of puffs) { p.r += 30 * U * dt; p.life -= dt * 1.5; }
  puffs = puffs.filter(p => p.life > 0);
  for (const r of ripples) { r.r += 60 * U * dt; r.life -= dt * 1.4; }
  ripples = ripples.filter(r => r.life > 0);
  for (const c of clouds) { c.x += c.v * U * dt; if (c.x > W + 150 * U) c.x = -150 * U; }
  for (const b of birds) { b.x += b.v * U * dt; if (b.x > W + 40) b.x = -40; }
}

/* =========================================================
   DESENHO DA CENA
   ========================================================= */
function drawSky() {
  const g = ctx.createLinearGradient(0, 0, 0, waterY);
  g.addColorStop(0, '#5ec8ff'); g.addColorStop(1, '#c8f1ff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, waterY + 20 * U);
  // sol sorridente
  const s = sun, lg = s.laugh > 0, shake = lg ? Math.sin(T * 40) * 3 : 0;
  ctx.save(); ctx.translate(s.x + shake, s.y);
  ctx.save(); ctx.rotate(T * .4);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(TAU / 12);
    ctx.beginPath(); ctx.moveTo(-7 * U, -s.r - 4 * U); ctx.lineTo(0, -s.r - (18 + Math.sin(T * 3 + i) * 5) * U); ctx.lineTo(7 * U, -s.r - 4 * U);
    ctx.closePath(); fs(ctx, '#ffb703', 2.5);
  }
  ctx.restore();
  circ(ctx, 0, 0, s.r); fs(ctx, '#ffd60a', 3);
  const r = s.r;
  if (lg) {
    ctx.beginPath(); ctx.arc(-r * .35, -r * .15, r * .14, Math.PI * 1.1, Math.PI * 1.9);
    ctx.moveTo(r * .49, -r * .15); ctx.arc(r * .35, -r * .15, r * .14, Math.PI * 1.1, Math.PI * 1.9);
    ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * .4, r * .1); ctx.quadraticCurveTo(0, r * .9, r * .4, r * .1); ctx.closePath(); fs(ctx, '#7a1f2b', 3);
  } else {
    const bl = (T % 3.5) > 3.35;
    if (bl) { ctx.beginPath(); ctx.moveTo(-r * .48, -r * .15); ctx.lineTo(-r * .22, -r * .15); ctx.moveTo(r * .22, -r * .15); ctx.lineTo(r * .48, -r * .15); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke(); }
    else { circ(ctx, -r * .35, -r * .15, r * .1); ctx.fillStyle = OUT; ctx.fill(); circ(ctx, r * .35, -r * .15, r * .1); ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, r * .1, r * .42, .15 * Math.PI, .85 * Math.PI); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
  }
  ell(ctx, -r * .58, r * .2, r * .16, r * .1); ctx.fillStyle = 'rgba(255,90,90,.45)'; ctx.fill();
  ell(ctx, r * .58, r * .2, r * .16, r * .1); ctx.fill();
  ctx.restore();
  // nuvens
  for (const c of clouds) {
    const x = c.x, y = c.y * waterY, s2 = c.s * U;
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    for (const [dx, dy, rr] of [[0, 0, 22], [24, -10, 26], [50, 0, 20], [24, 8, 22]]) { circ(ctx, x + dx * s2, y + dy * s2, rr * s2); ctx.fill(); }
  }
  // gaivotas
  ctx.lineWidth = 2.5 * U; ctx.strokeStyle = OUT;
  for (const b of birds) {
    const y = b.y * waterY, f = Math.sin(T * 8 + b.ph) * 5 * U;
    ctx.beginPath(); ctx.moveTo(b.x - 12 * U, y - f); ctx.quadraticCurveTo(b.x - 5 * U, y - 8 * U, b.x, y);
    ctx.quadraticCurveTo(b.x + 5 * U, y - 8 * U, b.x + 12 * U, y - f); ctx.stroke();
  }
}

function drawWater() {
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, waveY(x));
  ctx.lineTo(W, H); ctx.closePath();
  const g = ctx.createLinearGradient(0, waterY, 0, H);
  g.addColorStop(0, '#4dd0ff'); g.addColorStop(.45, '#1e88e5'); g.addColorStop(1, '#0d47a1');
  ctx.fillStyle = g; ctx.fill();
  // raios de luz
  ctx.save(); ctx.globalAlpha = .08; ctx.fillStyle = '#fff';
  for (let i = 0; i < 5; i++) {
    const x = (i + .5) * W / 5 + Math.sin(T * .5 + i) * 30 * U;
    ctx.beginPath(); ctx.moveTo(x - 20 * U, waterY); ctx.lineTo(x + 20 * U, waterY);
    ctx.lineTo(x + 90 * U, H); ctx.lineTo(x - 10 * U, H); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // peixinhos do fundo
  for (const f of bgFish) {
    ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.dir * f.s * U, f.s * U); ctx.globalAlpha = .3;
    ctx.fillStyle = f.c; ell(ctx, 0, 0, 22, 11); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-32, -10 + Math.sin(T * 9) * 2); ctx.lineTo(-32, 10 + Math.sin(T * 9) * 2); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // areia
  const sy = H - 28 * U;
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W + 10; x += 12) ctx.lineTo(x, sy + Math.sin(x * .02) * 6 * U);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fillStyle = '#ffe29a'; ctx.fill();
  // algas
  ctx.lineCap = 'round';
  for (const w of weeds) {
    const sw = Math.sin(T * 1.2 + w.ph) * 14 * U;
    ctx.beginPath(); ctx.moveTo(w.x, H); ctx.quadraticCurveTo(w.x + sw, H - w.h * .5, w.x + sw * 1.6, H - w.h);
    ctx.lineWidth = 12 * U; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.lineWidth = 8 * U; ctx.strokeStyle = w.c; ctx.stroke();
  }
  for (const d of decor) {
    ctx.save(); ctx.translate(d.x, H - 16 * U); ctx.scale(U * d.r, U * d.r);
    if (d.k === 'star') {
      ctx.rotate(.2); ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? 6 : 14; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); fs(ctx, '#ff7f50', 2);
    } else {
      ctx.beginPath(); ctx.moveTo(-12, 4); ctx.quadraticCurveTo(0, -20, 12, 4); ctx.closePath(); fs(ctx, '#ffc0cb', 2);
    }
    ctx.restore();
  }
}

function drawCreature(k) {
  const it = ITEM[k.type], s = k.s * U;
  ctx.save(); ctx.translate(k.x, k.y);
  ctx.scale(s * k.dir, s);
  if (!it.fish) ctx.rotate(Math.sin(T * 1.5 + k.ph) * .15);
  it.draw(ctx, T + k.ph);
  ctx.restore();
}

function drawHooked() {
  const k = G.hooked; if (!k) return;
  const it = ITEM[k.type], s = k.s * U, h = G.hook;
  const under = h.y > waveY(h.x) + 5;
  ctx.save(); ctx.translate(h.x, h.y);
  let opts;
  if (G.state === 'reveal' && it.id === 'balao') {
    const rt = G.revealT;
    if (rt < 1.2) opts = { inflate: 1 + rt / 1.2 * 1.4 };
    else if (rt < 2.9) {
      const p = (rt - 1.2) / 1.7;
      const ox = Math.sin(p * 19) * W * .3 * (1 - p * .4), oy = -70 * U + Math.sin(p * 27) * 70 * U * (1 - p);
      ctx.translate(ox * Math.sin(p * Math.PI), oy * Math.sin(p * Math.PI));
      ctx.rotate(p * 30);
      opts = { inflate: 2.4 - p * 1.4 };
      if (Math.random() < .6) puffs.push({ x: h.x + ox * Math.sin(p * Math.PI), y: h.y + oy * Math.sin(p * Math.PI), r: 6 * U, life: 1 });
    }
  }
  if (it.fish) {
    if (under && G.state !== 'reveal') {
      ctx.rotate(Math.sin(T * 25) * .25);
      ctx.scale(s * k.dir, s); ctx.translate(-34, 0);
    } else {
      ctx.rotate(Math.sin(T * 3) * .2);
      ctx.scale(s, s); ctx.rotate(-Math.PI / 2); ctx.translate(-34, 0);
    }
  } else {
    ctx.rotate(Math.sin(T * (under ? 18 : 3)) * (under ? .15 : .2));
    ctx.scale(s, s); ctx.translate(0, 40);
  }
  it.draw(ctx, T + k.ph, opts);
  ctx.restore();
}

function drawLineAndHook() {
  const tip = rodTip(), h = G.hook, sy = waveY(h.x);
  ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(29,43,83,.85)';
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  const inWater = h.y > sy + 6 && G.state !== 'reveal';
  if (inWater) {
    let by = sy - 2 * U;
    if (G.state === 'suspense' || G.state === 'tug') by += 7 * U + Math.sin(T * 30) * 5 * U;
    ctx.quadraticCurveTo(tip.x + (h.x - tip.x) * .5, tip.y + (by - tip.y) * .9, h.x, by);
    ctx.lineTo(h.x, h.y); ctx.stroke();
    ctx.save(); ctx.translate(h.x, by);
    circ(ctx, 0, 0, 8 * U); fs(ctx, '#fff', 2);
    ctx.save(); circ(ctx, 0, 0, 8 * U); ctx.clip(); ctx.fillStyle = '#ff4757'; ctx.fillRect(-9 * U, -9 * U, 18 * U, 9 * U); ctx.restore();
    circ(ctx, 0, 0, 8 * U); fs(ctx, null, 2);
    ctx.restore();
  } else {
    ctx.quadraticCurveTo((tip.x + h.x) / 2, Math.max(tip.y, h.y) + 8 * U, h.x, h.y); ctx.stroke();
  }
  ctx.save(); ctx.translate(h.x, h.y);
  ctx.beginPath(); ctx.moveTo(0, -4 * U); ctx.lineTo(0, 8 * U); ctx.arc(-5 * U, 8 * U, 5 * U, 0, Math.PI * .9);
  ctx.lineWidth = 2.5 * U; ctx.strokeStyle = '#90a4ae'; ctx.stroke();
  ctx.restore();
}

/* ---------- Pescador ---------- */
function curExpr() {
  if (G.react) return G.react.type;
  if (G.state === 'suspense' || G.state === 'tug') return 'worried';
  return 'happy';
}
const EXPR_EMOJI = { happy: '😄', cool: '😎', laugh: '🤣', wow: '😲', gross: '🤢', worried: '😰' };

function drawFace(c, R, expr) {
  circ(c, 0, 0, R); fs(c, '#ffcf9e', 3);
  c.beginPath(); c.arc(-R * .55, -R * .45, R * .28, Math.PI, TAU); c.arc(R * .55, -R * .45, R * .28, Math.PI, TAU);
  c.fillStyle = '#6d4c41'; c.fill();
  ell(c, -R * .6, R * .25, R * .17, R * .1); c.fillStyle = 'rgba(255,90,110,.5)'; c.fill();
  ell(c, R * .6, R * .25, R * .17, R * .1); c.fill();
  const ex = R * .36, ey = -R * .08;
  c.lineWidth = 3; c.strokeStyle = OUT; c.fillStyle = OUT;
  if (expr === 'happy' || expr === 'cool') {
    if ((T % 4) > 3.85) { c.beginPath(); c.moveTo(-ex - 4, ey); c.lineTo(-ex + 4, ey); c.moveTo(ex - 4, ey); c.lineTo(ex + 4, ey); c.stroke(); }
    else { circ(c, -ex, ey, R * .11); c.fill(); circ(c, ex, ey, R * .11); c.fill(); }
    c.beginPath();
    if (expr === 'cool') { c.moveTo(-R * .3, R * .38); c.quadraticCurveTo(R * .1, R * .5, R * .4, R * .22); }
    else c.arc(0, R * .12, R * .42, .15 * Math.PI, .85 * Math.PI);
    c.stroke();
  } else if (expr === 'laugh') {
    c.beginPath(); c.arc(-ex, ey + 3, R * .14, Math.PI * 1.1, Math.PI * 1.9);
    c.moveTo(ex + R * .14 * Math.cos(Math.PI * 1.1), ey + 3 + R * .14 * Math.sin(Math.PI * 1.1));
    c.arc(ex, ey + 3, R * .14, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
    c.beginPath(); c.moveTo(-R * .45, R * .12); c.quadraticCurveTo(0, R * 1.0, R * .45, R * .12); c.closePath(); fs(c, '#7a1f2b', 3);
    ell(c, 0, R * .5, R * .17, R * .1); c.fillStyle = '#ff6b81'; c.fill();
  } else if (expr === 'wow' || expr === 'worried') {
    circ(c, -ex, ey, R * .2); fs(c, '#fff', 2.5); circ(c, ex, ey, R * .2); fs(c, '#fff', 2.5);
    circ(c, -ex, ey + 1, R * .1); c.fillStyle = OUT; c.fill(); circ(c, ex, ey + 1, R * .1); c.fill();
    if (expr === 'wow') { ell(c, 0, R * .45, R * .15, R * .2); fs(c, '#7a1f2b', 3); }
    else {
      c.beginPath(); c.moveTo(-R * .3, R * .45); c.quadraticCurveTo(-R * .15, R * .32, 0, R * .45); c.quadraticCurveTo(R * .15, R * .58, R * .3, R * .45); c.stroke();
      c.beginPath(); c.moveTo(-ex - 8, ey - R * .32); c.lineTo(-ex + 6, ey - R * .42); c.moveTo(ex + 8, ey - R * .32); c.lineTo(ex - 6, ey - R * .42); c.stroke();
    }
  } else if (expr === 'gross') {
    c.beginPath(); c.moveTo(-ex - 6, ey - 5); c.lineTo(-ex + 4, ey); c.lineTo(-ex - 6, ey + 5);
    c.moveTo(ex + 6, ey - 5); c.lineTo(ex - 4, ey); c.lineTo(ex + 6, ey + 5); c.stroke();
    c.beginPath(); c.moveTo(-R * .35, R * .38);
    for (let i = 1; i <= 4; i++) c.lineTo(-R * .35 + i * R * .175, R * (i % 2 ? .3 : .38));
    c.stroke();
    ell(c, R * .15, R * .52, R * .12, R * .16, -.3); fs(c, '#9be15d', 2);
    circ(c, 0, 0, R); c.fillStyle = 'rgba(120,200,60,.3)'; c.fill();
  }
}

function drawAccessories(c, R, top) {
  const acc = G.acc;
  if (acc === 'oculos') {
    c.save(); c.translate(0, -R * .1);
    c.beginPath(); c.moveTo(-R * .95, -R * .05); c.lineTo(R * .95, -R * .05); c.lineWidth = 3; c.strokeStyle = '#111'; c.stroke();
    rrect(c, -R * .78, -R * .2, R * .66, R * .42, R * .14); fs(c, '#111', 2);
    rrect(c, R * .12, -R * .2, R * .66, R * .42, R * .14); fs(c, '#111', 2);
    c.beginPath(); c.moveTo(-R * .6, R * .1); c.lineTo(-R * .4, -R * .12); c.moveTo(R * .3, R * .1); c.lineTo(R * .5, -R * .12);
    c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,255,255,.8)'; c.stroke();
    c.restore();
  }
  if (acc === 'coroa') {
    c.save(); c.translate(0, -R * 1.02); c.scale(R / 38, R / 38); ITEM.coroa.draw(c, T); c.restore();
  } else drawHat(c, R, top);
}
function drawWigBack(c, R) {
  const cols = ['#ff4757', '#ffa502', '#ffd32a', '#2ed573', '#1e90ff', '#a55eea'];
  for (let i = 0; i < 13; i++) {
    const a = Math.PI * (.85 + i * .11);
    circ(c, Math.cos(a) * R * .95, Math.sin(a) * R * .9 - R * .1 + Math.sin(T * 6 + i) * 1.5, R * .36);
    fs(c, cols[i % cols.length], 2.5);
  }
}
function drawHat(c, R, top) {
  c.save(); c.translate(0, -R * top - (G.acc === 'peruca' ? R * .35 : 0));
  ell(c, 0, 0, R * 1.3, R * .27); fs(c, '#ffb703', 3);
  c.beginPath(); c.moveTo(-R * .8, 0); c.quadraticCurveTo(-R * .78, -R * .78, 0, -R * .8); c.quadraticCurveTo(R * .78, -R * .78, R * .8, 0);
  c.closePath(); fs(c, '#ffc93c', 3);
  c.beginPath(); c.moveTo(-R * .79, -R * .08); c.lineTo(R * .79, -R * .08); c.lineTo(R * .77, -R * .26); c.lineTo(-R * .77, -R * .26); c.closePath();
  c.fillStyle = '#e63946'; c.fill();
  c.save(); c.translate(R * .45, -R * .17); c.scale(R / 120, R / 120); c.rotate(-.3);
  ell(c, 0, 0, 26, 12); fs(c, '#4cc9f0', 6); c.restore();
  c.restore();
}

function drawFisher() {
  const by = waveY(boat.x) - 4 * U, f = boat.facing, c = ctx;
  c.save(); c.translate(boat.x, by); c.rotate(boat.angle); c.scale(U, U);

  // corpo (capa de chuva)
  rrect(c, -21, -68, 42, 50, 15); fs(c, '#ffd43b');
  circ(c, 0, -46, 2.5); c.fillStyle = OUT; c.fill(); circ(c, 0, -36, 2.5); c.fill();
  // vara de pescar
  c.beginPath(); c.moveTo(f * -12, -22); c.lineTo(f * 95, -125); c.lineWidth = 7; c.strokeStyle = OUT; c.stroke();
  c.lineWidth = 4; c.strokeStyle = '#a1693a'; c.stroke();
  circ(c, f * 6, -36, 6); fs(c, '#b0bec5', 2.5);
  // braços
  for (const sx of [-15, 15]) {
    c.beginPath(); c.moveTo(sx, -56); c.lineTo(f * 18, -42);
    c.lineWidth = 11; c.strokeStyle = OUT; c.stroke(); c.lineWidth = 7; c.strokeStyle = '#ffd43b'; c.stroke();
  }
  circ(c, f * 18, -42, 6); fs(c, '#ffcf9e', 2.5);
  // casco do barco
  c.beginPath(); c.moveTo(-90, -22); c.lineTo(90, -22); c.quadraticCurveTo(86, 8, 62, 18); c.lineTo(-62, 18); c.quadraticCurveTo(-86, 8, -90, -22); c.closePath();
  fs(c, '#ff5e57', 0);
  c.save(); c.clip(); c.fillStyle = '#fff'; c.fillRect(-95, -13, 190, 8); c.fillStyle = '#e84141'; c.fillRect(-95, 8, 190, 14); c.restore();
  c.beginPath(); c.moveTo(-90, -22); c.lineTo(90, -22); c.quadraticCurveTo(86, 8, 62, 18); c.lineTo(-62, 18); c.quadraticCurveTo(-86, 8, -90, -22); c.closePath();
  fs(c, null);
  rrect(c, -94, -27, 188, 8, 4); fs(c, '#ffd166', 3);
  c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = OUT; c.fillText('⚓ S.S. RISADA', 0, 3);

  // cabeça
  const expr = curExpr();
  let jump = 0, sq = 0;
  if (G.react) {
    const rt = G.react.t, dec = 1 - rt / G.react.dur;
    if (G.react.type === 'wow') { jump = rt < .5 ? -Math.sin(rt / .5 * Math.PI) * 34 : -Math.abs(Math.sin(rt * 7)) * 8 * dec; }
    else if (G.react.type === 'laugh') jump = -Math.abs(Math.sin(rt * 14)) * 12 * dec;
    else jump = -Math.abs(Math.sin(rt * 8)) * 16 * dec;
    sq = Math.sin(rt * 16) * .08 * dec;
  } else if (expr === 'worried') { jump = Math.sin(T * 30) * 1.5; }
  else jump = Math.sin(T * 2.5) * 1.2;

  const R = photoCanvas ? 33 : 30;
  c.save(); c.translate(0, -95 + jump); c.scale(1 + sq, 1 - sq);
  if (G.acc === 'peruca') drawWigBack(c, R);
  if (photoCanvas) {
    c.save(); circ(c, 0, 0, R); c.clip();
    c.drawImage(photoCanvas, -R, -R, R * 2, R * 2);
    if (expr === 'gross') { c.fillStyle = 'rgba(120,200,60,.32)'; c.fillRect(-R, -R, R * 2, R * 2); }
    c.restore();
    circ(c, 0, 0, R + 2); c.lineWidth = 7; c.strokeStyle = '#ff9f1a'; c.stroke();
    circ(c, 0, 0, R + 5.5); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
    circ(c, 0, 0, R - 1.5); c.lineWidth = 2; c.stroke();
  } else drawFace(c, R, expr);
  drawAccessories(c, R, photoCanvas ? .78 : .62);
  if (expr === 'worried') {
    for (let i = 0; i < 2; i++) {
      const p = (T * 1.5 + i * .5) % 1;
      c.save(); c.translate((i ? -1 : 1) * (R + 4), -R * .2 + p * 22); c.globalAlpha = 1 - p;
      c.beginPath(); c.moveTo(0, -7); c.quadraticCurveTo(5, 0, 0, 4); c.quadraticCurveTo(-5, 0, 0, -7); fs(c, '#4fc3f7', 1.5);
      c.restore();
    }
  }
  if (expr === 'gross') {
    c.globalAlpha = .8; c.lineWidth = 3; c.strokeStyle = '#7bed9f';
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      for (let y = 0; y <= 20; y += 2) { const x = -R - 14 + i * 6 + Math.sin(y * .3 + T * 7 + i) * 3; y ? c.lineTo(x, -y) : c.moveTo(x, 0); }
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  c.restore();

  // balãozinho com emoji
  if (G.react || expr === 'worried') {
    const bx = R + 26, byy = -95 - R - 2 + jump;
    ell(c, bx, byy, 22, 19); fs(c, '#fff', 2.5);
    c.beginPath(); c.moveTo(bx - 14, byy + 12); c.lineTo(bx - 24, byy + 24); c.lineTo(bx - 4, byy + 17); c.fillStyle = '#fff'; c.fill();
    c.font = '26px sans-serif'; c.fillText(EXPR_EMOJI[expr] || '😄', bx, byy + 2);
  }
  if (G.state === 'suspense') {
    c.font = 'bold 34px sans-serif'; c.fillStyle = '#ff4757'; c.lineWidth = 4; c.strokeStyle = OUT;
    const yy = -95 - R - 52 + Math.sin(T * 20) * 4;
    c.strokeText('!?', -R - 10, yy); c.fillText('!?', -R - 10, yy);
  }
  c.restore();
}

function drawParticles() {
  for (const b of bubbles) {
    circ(ctx, b.x, b.y, b.r); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.stroke();
    circ(ctx, b.x - b.r * .35, b.y - b.r * .35, b.r * .25); ctx.fillStyle = '#fff'; ctx.fill();
  }
  for (const r of ripples) {
    ell(ctx, r.x, r.y, r.r, r.r * .3); ctx.lineWidth = 2.5; ctx.strokeStyle = `rgba(255,255,255,${r.life * .8})`; ctx.stroke();
  }
  for (const d of drops) { circ(ctx, d.x, d.y, d.r); ctx.fillStyle = `rgba(200,240,255,${Math.max(0, d.life)})`; ctx.fill(); }
  for (const p of puffs) { circ(ctx, p.x, p.y, p.r); ctx.fillStyle = `rgba(255,255,255,${p.life * .6})`; ctx.fill(); }
  for (const c of confetti) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.fillStyle = c.c;
    ctx.fillRect(-c.w / 2, -c.w / 4, c.w, c.w / 2); ctx.restore();
  }
}

function draw() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawSky();
  drawWater();
  for (const k of creatures) drawCreature(k);
  drawFisher();
  // espuma da superfície
  ctx.beginPath();
  for (let x = 0; x <= W + 10; x += 10) x ? ctx.lineTo(x, waveY(x)) : ctx.moveTo(x, waveY(x));
  ctx.lineWidth = 3 * U; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke();
  drawLineAndHook();
  drawHooked();
  drawParticles();
}

/* =========================================================
   CARTÃO DE CAPTURA
   ========================================================= */
const card = $('card'), ccv = $('ccv'), cctx = ccv.getContext('2d');
let cardItem = null, cardT = 0;
function stars(it) { return it.w >= 8 ? 1 : it.w >= 5 ? 2 : it.w >= 3 ? 3 : 4; }
function openCard(it, msg, isNew) {
  cardItem = it; cardT = 0;
  $('cname').textContent = it.name; $('cname').style.color = OUT;
  $('cmsg').textContent = msg;
  const n = stars(it);
  $('cstars').textContent = '⭐'.repeat(n) + (n >= 4 ? ' SUPER RARO!' : n === 3 ? ' Raro!' : '') + `  •  pescado ${coll[it.id]}x`;
  $('cnew').classList.toggle('hidden', !isNew);
  card.classList.remove('hidden');
  pux.classList.add('hidden');
  const r = ccv.getBoundingClientRect();
  ccv.width = Math.round(r.width * DPR); ccv.height = Math.round(r.height * DPR);
}
function closeCard() {
  card.classList.add('hidden'); pux.classList.remove('hidden');
  cardItem = null; G.hooked = null;
  setState('idle');
  const got = ITEMS.filter(i => coll[i.id]).length;
  if (got === ITEMS.length && !store.get('pescaria_completa', false)) {
    store.set('pescaria_completa', true);
    bigText('COLEÇÃO COMPLETA! 🏆', '#ffd43b'); confettiBurst(200); sfx.fanfare(); sfx.victory(1.4);
  }
}
function drawCard(dt) {
  if (!cardItem) return;
  cardT += dt;
  const c = cctx, w = ccv.width / DPR, h = ccv.height / DPR;
  c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, w, h);
  c.save(); c.translate(w / 2, h / 2); c.rotate(cardT * .5);
  for (let i = 0; i < 12; i++) {
    c.rotate(TAU / 12); c.beginPath(); c.moveTo(0, 0); c.lineTo(-18, -w); c.lineTo(18, -w); c.closePath();
    c.fillStyle = i % 2 ? 'rgba(255,212,59,.28)' : 'rgba(76,201,240,.18)'; c.fill();
  }
  c.restore();
  const it = cardItem, s = Math.min(w, h) / 105 * (it.id === 'gigante' ? .8 : 1) * (it.fit || 1);
  c.save(); c.translate(w / 2, h / 2 + 6 + Math.sin(cardT * 3) * 4);
  c.rotate(Math.sin(cardT * 2) * .08);
  const pop = Math.min(1, cardT * 3); c.scale(s * (.5 + pop * .5), s * (.5 + pop * .5));
  it.draw(c, cardT, it.id === 'balao' ? { inflate: 1.3 + Math.sin(cardT * 2) * .3 } : undefined);
  c.restore();
}

/* =========================================================
   ÁLBUM
   ========================================================= */
function updateAlbumCount() {
  $('albCount').textContent = `${ITEMS.filter(i => coll[i.id]).length}/${ITEMS.length}`;
}
function openAlbum() {
  const grid = $('agrid'); grid.innerHTML = '';
  const got = ITEMS.filter(i => coll[i.id]).length;
  $('aprog').textContent = got === ITEMS.length ? '🏆 Você achou TUDO! Parabéns!' : `Você já achou ${got} de ${ITEMS.length} coisas malucas!`;
  $('ameter').style.width = (got / ITEMS.length * 100) + '%';
  for (const it of ITEMS) {
    const n = coll[it.id] || 0;
    const cell = document.createElement('div'); cell.className = 'acell' + (n ? '' : ' no');
    const cn = document.createElement('canvas'); cell.appendChild(cn);
    const b = document.createElement('b'); b.textContent = n ? it.name : '???'; cell.appendChild(b);
    if (n) { const ct = document.createElement('span'); ct.className = 'cnt'; ct.textContent = 'x' + n; cell.appendChild(ct); }
    cell.title = n ? it.name : 'Ainda não pescado';
    grid.appendChild(cell);
    requestAnimationFrame(() => {
      const r = cn.getBoundingClientRect(), d = DPR;
      cn.width = Math.round(r.width * d); cn.height = Math.round(r.height * d);
      const c = cn.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
      const s = Math.min(r.width, r.height) / 105 * (it.id === 'gigante' ? .8 : 1) * (it.fit || 1);
      c.translate(r.width / 2, r.height / 2 + 4); c.scale(s, s);
      it.draw(c, 0.5);
      if (!n) {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#5b6b94'; c.fillRect(0, 0, cn.width, cn.height);
        c.globalCompositeOperation = 'source-over';
        c.font = `bold ${34 * d}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
        c.fillText('?', cn.width / 2, cn.height / 2);
      }
    });
  }
  $('album').classList.remove('hidden');
}

/* =========================================================
   FOTO DO PESCADOR
   ========================================================= */
const fileIn = $('fileIn'), prev = $('prev'), pctx = prev.getContext('2d'), zoomEl = $('zoom');
let photoImg = null; const pz = { ox: 0, oy: 0, zoom: 1 };
function toCanvas(img) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  c.getContext('2d').drawImage(img, 0, 0, 256, 256); return c;
}
function prevSize() { return prev.getBoundingClientRect().width || 260; }
function drawPhotoTo(c, size) {
  const img = photoImg, base = size / Math.min(img.width, img.height), sc = base * pz.zoom;
  const k = size / prevSize();
  c.drawImage(img, size / 2 - img.width * sc / 2 + pz.ox * k, size / 2 - img.height * sc / 2 + pz.oy * k, img.width * sc, img.height * sc);
}
function drawPrev() {
  if (!photoImg) return;
  const S = prevSize(), d = DPR;
  prev.width = Math.round(S * d); prev.height = Math.round(S * d);
  pctx.setTransform(d, 0, 0, d, 0, 0); pctx.clearRect(0, 0, S, S);
  drawPhotoTo(pctx, S);
  pctx.beginPath(); pctx.rect(0, 0, S, S); pctx.arc(S / 2, S / 2, S * .42, 0, TAU, true);
  pctx.fillStyle = 'rgba(29,43,83,.6)'; pctx.fill();
  circ(pctx, S / 2, S / 2, S * .42); pctx.lineWidth = 5; pctx.strokeStyle = '#ff9f1a'; pctx.stroke();
}
fileIn.addEventListener('change', () => {
  const f = fileIn.files && fileIn.files[0]; if (!f) return;
  const url = URL.createObjectURL(f), img = new Image();
  img.onload = () => {
    photoImg = img; pz.ox = 0; pz.oy = 0; pz.zoom = 1; zoomEl.value = 1;
    $('fotoModal').classList.remove('hidden');
    requestAnimationFrame(drawPrev);
  };
  img.onerror = () => alert('Ops! Não consegui abrir essa imagem. Tente outra foto.');
  img.src = url; fileIn.value = '';
});
let drag = null;
prev.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, ox: pz.ox, oy: pz.oy }; prev.setPointerCapture(e.pointerId); });
prev.addEventListener('pointermove', e => { if (!drag) return; pz.ox = drag.ox + e.clientX - drag.x; pz.oy = drag.oy + e.clientY - drag.y; drawPrev(); });
prev.addEventListener('pointerup', () => { drag = null; });
prev.addEventListener('pointercancel', () => { drag = null; });
zoomEl.addEventListener('input', () => { pz.zoom = parseFloat(zoomEl.value); drawPrev(); });
$('fotoOk').onclick = () => {
  const S = prevSize(), out = document.createElement('canvas'); out.width = out.height = 256;
  const oc = out.getContext('2d');
  // recorta só a área do círculo (84% do quadro)
  const big = document.createElement('canvas'); big.width = big.height = Math.round(256 / .84);
  drawPhotoTo(big.getContext('2d'), big.width);
  const off = (big.width - 256) / 2;
  oc.drawImage(big, off, off, 256, 256, 0, 0, 256, 256);
  photoCanvas = out; void S;
  try { store.set('pescaria_foto', out.toDataURL('image/jpeg', .85)); } catch (e) {}
  $('fotoModal').classList.add('hidden');
  G.react = { type: 'wow', t: 0, dur: 2 };
  const hp = boatPoint(0, -95); floatEmojis(['⭐', '😄', '🎉', '✨'], hp.x, hp.y, 10);
  bigText('Olha o pescador!', '#ffd43b'); sfx.victory();
};
$('fotoOutra').onclick = () => fileIn.click();
$('fotoRemover').onclick = () => { photoCanvas = null; store.del('pescaria_foto'); $('fotoModal').classList.add('hidden'); };
$('fotoCancel').onclick = () => $('fotoModal').classList.add('hidden');

/* =========================================================
   CONTROLES
   ========================================================= */
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); audio();
  if (G.state === 'reveal') return;
  const x = e.clientX, y = e.clientY;
  if (Math.hypot(x - sun.x, y - sun.y) < sun.r * 1.4) {
    sun.laugh = 1.2; sfx.hehe(); floatEmojis(['😆', '☀️', '😂'], sun.x, sun.y, 4); return;
  }
  const hp = boatPoint(0, -95);
  if (Math.hypot(x - hp.x, y - hp.y) < 42 * U) {
    G.react = { type: 'laugh', t: 0, dur: 1.3 }; sfx.squeak(); floatEmojis(['😆', '🤪', '💥'], hp.x, hp.y, 4); return;
  }
  if (y < waterY - 10) return;
  tapWater(x, y);
});
pux.addEventListener('pointerdown', e => {
  e.preventDefault(); audio();
  pux.classList.add('press'); setTimeout(() => pux.classList.remove('press'), 120);
  pull();
});
$('cbtn').onclick = () => { sfx.splash(false); closeCard(); };
$('btnFoto').onclick = () => { audio(); fileIn.click(); };
$('btnAlbum').onclick = () => { audio(); sfx.boing(); openAlbum(); };
$('aclose').onclick = () => $('album').classList.add('hidden');
$('btnSom').onclick = () => { muted = !muted; $('btnSom').textContent = muted ? '🔇' : '🔊'; if (!muted) sfx.bite(); };
$('startGo').onclick = () => { audio(); $('start').classList.add('hidden'); sfx.victory(); };
$('startFoto').onclick = () => { audio(); $('start').classList.add('hidden'); fileIn.click(); };
document.addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); audio(); pull(); } });
document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('resize', resize);

/* =========================================================
   LOOP
   ========================================================= */
let last = performance.now();
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
  update(dt); draw(); drawCard(dt);
  requestAnimationFrame(loop);
}
init();
requestAnimationFrame(loop);
