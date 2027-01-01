// The sound of the four birthday cards. Every instrument is made here, there are no audio files.
// The tune is the traditional birthday song (1893, in the public domain). The four arrangements and the tunes in between are written for these cards.

const { sin, cos, min, max, abs, pow, exp, floor, random, PI } = Math, TAU = PI * 2;
const SR = 44100;
let ac = null, out, wet, echo, vol, song = null, muted = false, S = null;
const bufs = new Map(), hz = m => 440 * pow(2, (m - 69) / 12);

/* ---------- instruments ---------- */
function ring(f, secs, list, knock = 0) { // struck metal and wood: [times the pitch, strength, seconds]
  const n = floor(SR * secs), d = new Float32Array(n);
  for (const [r, a, tau] of list) {
    const w = TAU * f * r / SR; if (w > 2.6) continue;
    const q = exp(-1 / (tau * SR)), k = 2 * q * cos(w), q2 = q * q; let y1 = 0, y2 = -a * sin(w) / q;
    for (let i = 0; i < n; i++) { const y = k * y1 - q2 * y2; y2 = y1; y1 = y; d[i] += y; }
  }
  if (knock) { let lp = 0; for (let i = 0; i < 600; i++) { lp += .45 * (random() * 2 - 1 - lp); d[i] += lp * knock * exp(-i / 100); } }
  for (let i = 0; i < 40; i++) d[i] *= i / 40;
  for (let i = 0, e = floor(SR * .05); i < e; i++) d[n - 1 - i] *= i / e;
  return d;
}
function string(f, secs, bright = .5, damp = 1) { // a plucked string
  const n = floor(SR * secs), d = new Float32Array(n), N = SR / f - .5, I = floor(N), fr = N - I, c = (1 - fr) / (1 + fr), b = new Float32Array(I), q = pow(.001, 1 / (f * secs * 1.1 * damp));
  let lp = 0; for (let p = 0; p < 3; p++) for (let i = 0; i < I; i++) { lp += bright * (random() * 2 - 1 - lp); b[i] = lp; }
  let mean = 0, pk = 0; for (const v of b) mean += v / I; for (let i = 0; i < I; i++) { b[i] -= mean; pk = max(pk, abs(b[i])); }
  let j = 0, last = 0, ax = 0, ay = 0;
  for (let i = 0; i < n; i++) { const v = b[j], s = q * .5 * (v + last); last = v; ay = c * (s - ay) + ax; ax = s; b[j] = ay; d[i] = v / pk; j = j + 1 === I ? 0 : j + 1; }
  for (let i = 0; i < 30; i++) d[i] *= i / 30; for (let i = 0, e = floor(SR * .08); i < e; i++) d[n - 1 - i] *= i / e;
  return d;
}
const noise = (secs, f) => { const n = floor(SR * secs), d = new Float32Array(n), s = { a: 0, b: 0, p: 0 }; for (let i = 0; i < n; i++) d[i] = f(i / SR, random() * 2 - 1, s, i / n); return d; };
const fade = (t, u, a = 200) => min(1, t * a) * min(1, (1 - u) * 20);
// a voice: a buzzing tone through two moving hollows, [moment 0..1, pitch, first hollow, second hollow, loudness]
function voice(secs, path, buzzy = 1) {
  const n = floor(SR * secs), d = new Float32Array(n), at = u => { let i = 1; while (i < path.length - 1 && path[i][0] < u) i++; const a = path[i - 1], b = path[i], t = min(1, max(0, (u - a[0]) / (b[0] - a[0]))); return a.map((v, k) => v + (b[k] - v) * t); };
  const hollow = () => { let y1 = 0, y2 = 0; return (x, fc, bw) => { const r = exp(-PI * bw / SR), y = x * (1 - r) + 2 * r * cos(TAU * fc / SR) * y1 - r * r * y2; y2 = y1; y1 = y; return y; }; }, h1 = hollow(), h2 = hollow(); let p = 0, lp = 0, pk = 1e-6, v = path[0];
  for (let i = 0; i < n; i++) { if (i % 32 === 0) v = at(i / n); p = (p + v[1] / SR) % 1; const x = (p < .4 ? sin(PI * p / .4) : 0) * 2 - .5; lp += .5 * buzzy * (x - lp); d[i] = (h1(lp, v[2], 110) * 1.2 + h2(lp, v[3], 160) * .6 + lp * .06 + sin(TAU * p) * .12) * v[4]; pk = max(pk, abs(d[i])); }
  for (let i = 0; i < n; i++) d[i] *= .8 / pk; return d;
}
const MAKE = {
  // the Chinese band
  yang(f) { const k = pow(392 / f, .45); return ring(f, 1.7, [[1, .5, .5 * k], [1.0035, .42, .46 * k], [2.002, .32, .32 * k], [3.006, .24, .22 * k], [4.012, .15, .14 * k], [5.02, .1, .09 * k], [6.03, .07, .06 * k], [8.05, .05, .04 * k]], .7); },
  pipa(f) { return string(f, 1.1, .75); },
  low(f) { return string(f, 1.8, .34); },
  drum() { return noise(.55, (t, x, s) => { s.p += TAU * (92 + 90 * exp(-t * 32)) / SR; s.a += .12 * (x - s.a); return sin(s.p) * .85 * exp(-t * 9) + s.a * .9 * exp(-t * 34); }); },
  gong() { return noise(1.9, (t, x, s) => { const f = 330 * (1 + .16 * (1 - exp(-t * 7))); let y = 0; for (const [r, a, k] of [[1, .5, 1.9], [1.51, .3, 2.4], [2.02, .25, 3.2], [2.76, .2, 4.5], [3.9, .14, 7], [5.3, .1, 11]]) { const q = 'p' + r; s[q] = (s[q] || 0) + TAU * f * r / SR; y += a * sin(s[q]) * exp(-t * k); } return y * .62 * min(1, t * 260); }); },
  clash() { return noise(1.1, (t, x, s) => { s.a += .35 * (x - s.a); const h = x - s.a; let y = 0; for (const f of [3170, 4230, 5390, 6740, 8120]) y += sin(TAU * f * t + 2 * sin(TAU * f * .37 * t)); return (h * .34 + y * .05) * exp(-t * 5.2) * min(1, t * 500); }); },
  block() { return ring(880, .16, [[1, .6, .022], [1.52, .35, .016], [2.6, .15, .008]], .35); },
  // the music box
  box(f) { const k = pow(700 / f, .5); return ring(f, 2.2, [[1, .5, .85 * k], [2.001, .1, .5 * k], [4.08, .2, .22 * k], [6.35, .1, .1 * k], [10.2, .05, .04]], .12); },
  bell(f) { return ring(f, 2.4, [[1, .5, .9], [2.01, .2, .6], [3.01, .26, .45], [4.2, .1, .25], [5.9, .06, .12]], .15); },
  pizz(f) { return string(f, .7, .3, .55); },
  shaker() { return noise(.1, (t, x, s, u) => { s.a += .5 * (x - s.a); return (x - s.a) * sin(PI * pow(u, .5)) * .5; }); },
  // the 1980s
  kick() { return noise(.4, (t, x, s) => { s.p += TAU * (48 + 120 * exp(-t * 38)) / SR; return (sin(s.p) * exp(-t * 8) + x * .25 * exp(-t * 300)) * min(1, t * 900); }); },
  snare() { return noise(.34, (t, x, s, u) => { s.p += TAU * (185 + 60 * exp(-t * 40)) / SR; s.a += .6 * (x - s.a); const gate = t < .2 ? .62 : .62 * exp(-(t - .2) * 60); return (sin(s.p) * .5 * exp(-t * 20) + s.a * (exp(-t * 16) * .7 + gate * .42)) * min(1, t * 900); }); },
  hat() { return noise(.07, (t, x, s) => { s.a += .25 * (x - s.a); return (x - s.a) * .5 * exp(-t * 70); }); },
  synth(f) { return noise(.42, (t, x, s, u) => { s.p = (s.p + f / SR) % 1; s.q = ((s.q || .3) + f * 1.006 / SR) % 1; const w = (s.p * 2 - 1) * .6 + (s.q < .5 ? .5 : -.5), k = .05 + .42 * exp(-t * 11); s.a += k * (w - s.a); s.b += k * (s.a - s.b); return s.b * 1.1 * exp(-t * 3.4) * fade(t, u, 400); }); },
  keys(f) { return noise(1.5, (t, x, s, u) => { const a = TAU * f * t; return (sin(a + 1.5 * exp(-t * 5) * sin(a)) * .55 + sin(a * 2.004 + .5 * sin(a * 14) * exp(-t * 16)) * .16) * exp(-t * 2.3) * fade(t, u, 300); }); },
  // the street band of the sparrow
  xylo(f) { return ring(f, .7, [[1, .62, .13], [3.01, .3, .05], [6.1, .14, .025]], .5); },
  tuba(f) { return noise(.5, (t, x, s, u) => { const a = TAU * f * t; let y = 0; for (let h = 1; h < 8; h++) y += sin(a * h) / pow(h, 1.25) * (h < 3 ? 1 : exp(-t * 3 * h)); return y * .42 * min(1, t * 55) * exp(-t * 2.6) * min(1, (1 - u) * 9); }); },
  banjo(f) { return string(f, .5, .9, .5); },
  clack() { return ring(1480, .12, [[1, .5, .012], [1.71, .45, .01], [2.9, .3, .007], [4.3, .15, .004]], .9); },
  // noises
  boom() { return noise(1.3, (t, x, s) => { s.a += (.02 + .16 * exp(-t * 9)) * (x - s.a); s.p += TAU * (46 + 70 * exp(-t * 14)) / SR; return sin(s.p) * .6 * exp(-t * 5) + s.a * 1.5 * exp(-t * 3.6); }); },
  crackers() { const n = floor(SR * 1.5), d = new Float32Array(n); for (let k = 0; k < 46; k++) { const s = floor(pow(k / 46, .85) * n * .9 + random() * 900), a = .35 + .5 * random(), w = 26 + random() * 60; let lp = 0; for (let i = 0; i < 700 && s + i < n; i++) { lp += .5 * (random() * 2 - 1 - lp); d[s + i] += lp * a * exp(-i / w) * (1 - .6 * k / 46); } } return d; },
  whoosh() { return noise(.8, (t, x, s, u) => { const w = .03 + .16 * u; s.a += w * (x - s.a); s.b += w * .5 * (s.a - s.b); return (s.a - s.b) * sin(PI * pow(u, .7)) * .9; }); },
  puff() { return noise(.26, (t, x, s, u) => { s.a += .22 * (x - s.a); return s.a * sin(PI * pow(u, .5)) * .8; }); },
  fall() { return noise(.5, (t, x, s, u) => { s.p += TAU * (1250 * exp(-t * 2.6)) / SR; return (sin(s.p) + .15 * sin(2 * s.p)) * .4 * fade(t, u, 60); }); },
  boing() { return noise(.75, (t, x, s, u) => { s.p += TAU * (150 + 230 * u + 34 * sin(TAU * 13 * t) * (1 - u)) / SR; return (sin(s.p) + .4 * sin(2 * s.p) + .25 * sin(3 * s.p)) * .5 * exp(-t * 3.4) * fade(t, u, 200); }); },
  snap() { return ring(620, .14, [[1, .5, .02], [2.3, .4, .012]], 1.3); },
  buzz() { return noise(.5, (t, x, s, u) => { const on = sin(TAU * 21 * t * (1 + u)) > -.2 || u > .55 ? 1 : 0; let y = 0; for (const h of [1, 2, 3, 5, 7, 9]) y += sin(TAU * 100 * h * t) / h; return (y * .5 + x * .1) * on * .5 * (1 - u * .7) * fade(t, u, 300); }); },
  ding(f) { return ring(f, 1.5, [[1, .5, .5], [2.76, .35, .25], [5.4, .2, .09], [1.005, .3, .45]], .5); },
  chirp(f) { return noise(.13, (t, x, s, u) => { s.p += TAU * (f * (1.35 - .5 * abs(u - .35) * 2)) / SR; return (sin(s.p) * .6 + sin(2 * s.p) * .08) * sin(PI * pow(u, .7)); }); },
  hoo(f) { return voice(.17, [[0, f, 420, 900, 0], [.15, f * 1.2, 520, 1000, 1], [.6, f * 1.55, 760, 1250, 1], [1, f * 1.3, 500, 900, 0]], 1.4); },
  aah(f) { return voice(.3, [[0, f * .9, 600, 1200, 0], [.12, f * 1.5, 950, 1700, 1], [.7, f * 1.25, 880, 1550, .8], [1, f * .95, 650, 1200, 0]], 1.6); },
  meow(f) { return voice(.62, [[0, f * .9, 300, 1400, 0], [.12, f * 1.05, 380, 2400, .7], [.4, f * 1.32, 900, 1900, 1], [.72, f * 1.1, 700, 1100, .8], [1, f * .8, 380, 800, 0]], 1.5); },
};
function sample(kind, m = 0) { const key = kind + m; let b = bufs.get(key); if (!b) { const d = MAKE[kind](hz(m)); b = new AudioBuffer({ length: d.length, sampleRate: SR, numberOfChannels: 1 }); b.copyToChannel(d, 0); bufs.set(key, b); } return b; }
const SEND = { yang: .2, pipa: .16, low: .06, drum: .12, gong: .34, clash: .26, block: .14, box: .42, bell: .4, pizz: .2, shaker: .1, kick: .05, snare: .34, hat: .08, synth: .04, keys: .22, xylo: .2, tuba: .08, banjo: .12, clack: .16, boom: .45, crackers: .22, whoosh: .3, puff: .1, fall: .2, boing: .18, snap: .2, buzz: .12, ding: .34, chirp: .24, hoo: .2, aah: .2, meow: .24 };
function play(kind, m, t, v = .5, pan = 0) {
  if (!ac) return;
  const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(), w = ac.createGain();
  s.buffer = sample(kind, m); g.gain.value = v; p.pan.value = pan; w.gain.value = SEND[kind]; s.connect(g).connect(p); p.connect(out); p.connect(w).connect(wet); s.start(max(t, ac.currentTime));
}
// held notes: [times the pitch, strength, shape] for each part of the tone
function hold(m, t, len, v, { parts, rise = .035, slide = -70, shake = 12, pan = .15, send = .34, late = .3, top = 0, delay = 0 }) {
  const g = ac.createGain(), p = ac.createStereoPanner(), w = ac.createGain(), lfo = ac.createOscillator(), depth = ac.createGain(), f = hz(m), end = t + len; p.pan.value = pan; w.gain.value = send;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + rise); g.gain.setValueAtTime(v * .86, max(t + rise + .005, end - .05)); g.gain.linearRampToValueAtTime(0, end + .05);
  lfo.frequency.value = 5.6; depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(len > .4 ? shake : shake * .2, t + late); lfo.connect(depth);
  let into = g; if (top) { into = ac.createBiquadFilter(); into.type = 'lowpass'; into.Q.value = 1.4; into.frequency.setValueAtTime(top, t); into.frequency.exponentialRampToValueAtTime(top * .45, t + max(.1, len)); into.connect(g); }
  for (const [r, a, type, off = 0] of parts) { const o = ac.createOscillator(), q = ac.createGain(); o.type = type; o.frequency.value = f * r; if (slide) { o.detune.setValueAtTime(slide + off, t); o.detune.linearRampToValueAtTime(off, t + .045); } else o.detune.value = off; depth.connect(o.detune); q.gain.value = a; o.connect(q).connect(into); o.start(t); o.stop(end + .07); }
  lfo.start(t); lfo.stop(end + .07); g.connect(p); p.connect(out); p.connect(w).connect(wet); if (delay) { const e = ac.createGain(); e.gain.value = delay; p.connect(e).connect(echo); }
}
const FLUTE = { parts: [[1, .62, 'sine'], [2, .3, 'sine'], [3, .13, 'triangle'], [5, .035, 'triangle']], shake: 14 };
const LEAD = { parts: [[1, .3, 'sawtooth', -7], [1, .3, 'sawtooth', 7], [.5, .16, 'square']], rise: .02, slide: -45, shake: 11, pan: 0, top: 3600, send: .26, delay: .3 };
const PAD = { parts: [[1, .3, 'sawtooth', -9], [1, .3, 'sawtooth', 9]], rise: .25, slide: 0, shake: 4, top: 1100, send: .4 };
const BOWED = { parts: [[1, .3, 'sawtooth', -6], [1, .3, 'sawtooth', 6]], rise: .3, slide: 0, shake: 8, top: 1400, send: .5 };
const WHISTLE = { parts: [[1, .8, 'sine'], [2, .05, 'sine']], rise: .03, slide: -130, shake: 22, late: .22, send: .36, pan: -.1 };

/* ---------- the tune ---------- */
// [beat, length, note], with C as the home note; each arrangement moves it to its own key
const FOUR = [ // four beats to a bar
  [[0, .5, 67], [.5, .5, 67], [1, 1, 69], [2, 1, 67], [3, 1, 72]], [[0, 3, 71]],
  [[0, .5, 67], [.5, .5, 67], [1, 1, 69], [2, 1, 67], [3, 1, 74]], [[0, 3, 72]],
  [[0, .5, 67], [.5, .5, 67], [1, 1, 79], [2, 1, 76], [3, 1, 72]], [[0, 2, 71], [2, 2, 69]],
  [[0, .5, 77], [.5, .5, 77], [1, 1, 76], [2, 1, 72], [3, 1, 74]], [[0, 3, 72]]];
const FOUR_UNDER = ['C C C C', 'G G G G', 'G G G G', 'C C C C', 'C C C C', 'F F F F', 'F C C G', 'C C C C'];
const LIFT = [[2, .75, 67], [2.75, .25, 67]]; // the upbeat, when there are three beats to a bar
const THREE = [[[0, 1, 69], [1, 1, 67], [2, 1, 72]], [[0, 2, 71], ...LIFT], [[0, 1, 69], [1, 1, 67], [2, 1, 74]], [[0, 2, 72], ...LIFT], [[0, 1, 79], [1, 1, 76], [2, 1, 72]], [[0, 1, 71], [1, 1, 69], [2, .75, 77], [2.75, .25, 77]], [[0, 1, 76], [1, 1, 72], [2, 1, 74]], [[0, 2, 72], ...LIFT]];
const THREE_UNDER = ['C C C', 'G G G', 'G G G', 'C C C', 'C C C', 'F F F', 'C C G', 'C C C'];
const CHORD = { C: [48, 64, 67, 72], G: [43, 62, 67, 71], F: [41, 65, 69, 72], Am: [45, 64, 69, 72], Dm: [50, 65, 69, 74], Em: [40, 64, 67, 71], E7: [40, 62, 68, 71], A7: [45, 64, 67, 73], D7: [50, 66, 69, 72] };
// between the rounds of the song, each card has eight bars of its own: "beat length note" for every bar
const own = (tune, under) => ({ tune: tune.split('|').map(b => { let at = 0; return b.trim().split(' ').map(w => { const [n, l] = w.split(':').map(Number), x = [at, l, n]; at += l; return x; }).filter(x => x[2]); }), under: under.split('|').map(s => s.trim()) });
const BETWEEN = {
  monkeys: own('76:.5 79:.5 76:.5 74:.5 72:1 74:1|76:1 74:.5 72:.5 69:2|69:.5 72:.5 74:.5 76:.5 79:1 76:1|74:3 0:1|79:.5 81:.5 79:.5 76:.5 74:1 76:1|72:1 69:.5 72:.5 74:2|69:.5 72:.5 69:.5 67:.5 64:.5 67:.5 69:.5 72:.5|67:3 0:1', 'Am Am C C|C C F F|F F C C|G G G G|C C Am Am|F F G G|F F C G|G G G G'),
  cake: own('76:1.5 77:.5 76:1|74:1 72:1 69:1|74:1.5 76:.5 74:1|71:3|72:1.5 74:.5 76:1|77:1 76:1 69:1|71:1 74:1 72:1|71:2 67:.75 67:.25', 'Am Am Am|F F F|Dm Dm Dm|G G G|Am Am Am|F F Dm|G G G|G G G'),
  neon: own('76:1.5 74:.5 72:1 74:1|76:1 79:2 0:1|77:1.5 76:.5 74:1 72:1|74:3 0:1|76:1.5 77:.5 79:1 81:1|79:1.5 76:.5 72:2|69:.5 72:.5 74:1 76:.5 74:1.5|74:3 0:1', 'Am Am Am Am|F F F F|Dm Dm Dm Dm|G G G G|Am Am Am Am|C C C C|F F F F|G G G G'),
  mahjong: own('72:.5 72:.5 75:.5 76:1.5 0:1|67:.5 69:.5 72:.5 69:1.5 0:1|74:.5 74:.5 77:.5 78:1.5 0:1|79:.5 76:.5 72:.5 74:1.5 0:1|76:.5 75:.5 76:.5 79:1 76:.5 72:1|69:.5 72:.5 69:.5 67:1.5 0:1|74:.5 72:.5 69:.5 72:.5 74:1 78:1|79:3 0:1', 'C C C C|A7 A7 A7 A7|D7 D7 D7 D7|G G G G|C C E7 E7|Am Am A7 A7|D7 D7 D7 D7|G G G G'),
};

/* ---------- the four arrangements ---------- */
// bar(round of eight bars, bar in it, the notes, the harmony beat by beat, P = play here). Each round adds something.
const STYLES = {
  monkeys: { bpm: 116, beats: 4, key: -5, form: 'TTOT', vol: .67, // hammered strings, lute, bamboo flute, drums
    bar(n, b, tune, under, P, own) {
      const flute = own || n % 4 === 1 || n % 4 === 3, both = n % 4 === 3;
      for (const [at, len, m] of tune) {
        P('yang', m, at, flute && !both ? .28 : .5, -.15); if (len >= 1) { P('yang', m, at + .5, .2, -.25); if (n) P('yang', m + 12, at + .75, .1, -.3); } if (len >= 2) { P('yang', m, at + 1, .16, -.2); P('yang', m + (own ? 0 : 12), at + 1.5, .12, -.3); }
        if (flute) P.hold(m + 12, at, len * .94, .2, FLUTE);
      }
      for (let q = 0; q < 4; q++) { const [root, a, c, e] = under[q]; if (q % 2 === 0) P('low', root + (q ? 7 : 0), q, .5); else { P('pipa', a, q, .2, .3); P('pipa', e, q + .02, .18, .35); } if (n) P('pipa', c, q + .5, .12, .3); P('block', 0, q + .5, q % 2 ? .13 : .18, .4); }
      P('drum', 0, 0, .42); P('drum', 0, 2, .24); if (b % 4 === 3) { P('drum', 0, 3, .24); P('drum', 0, 3.5, .32); } if (b === 0) { P('gong', 0, 0, .3, .2); P('clash', 0, 0, .18, -.2); } else if (b % 4 === 0) P('clash', 0, 0, .1, -.2);
    } },
  cake: { bpm: 138, beats: 3, key: 5, form: 'TTOT', vol: .56, // a music box, then strings
    bar(n, b, tune, under, P, own) {
      for (const [at, len, m] of tune) { P('box', m, at, .5, -.05); if (n % 4 === 1 || n % 4 === 3) P('bell', m + 12, at, .12, .3); if (own && len > 1) P('box', m - 5 + (m % 2), at + 1, .12, .2); }
      for (let q = 0; q < 3; q++) { const [root, a, c, e] = under[q]; if (!q) { P('pizz', root, 0, .5); P('pizz', root + 12, 0, .36); } else { P('box', a, q, .13, -.3); P('box', c, q + .01, .12, .25); if (n) P('pizz', e, q, .13, .2); } if (n % 4 > 0) P('box', [a, c, e][(q + b) % 3] + 12, q + .5, .07, .4); }
      if (n) { P.hold(under[0][1], 0, 2.9, .07, { ...BOWED, pan: -.4 }); P.hold(under[0][3], 0, 2.9, .06, { ...BOWED, pan: .4 }); if (n % 4 === 3) for (const [at, len, m] of tune) P.hold(m, at, len * .96, .1, { ...BOWED, rise: .06, pan: .05 }); }
      if (n) P('shaker', 0, 1, .09, .4), P('shaker', 0, 2, .09, .4);
    } },
  neon: { bpm: 112, beats: 4, key: -3, form: 'TOTT', lift: 2, vol: .8, // the sound of a Hong Kong radio hit from the 1980s, up a step at the end
    bar(n, b, tune, under, P, own) {
      for (const [at, len, m] of tune) { P.hold(m + 12, at, len * .92, own ? .27 : .31, LEAD); if (n % 4 === 3) P.hold(m + (m % 12 === 0 || m % 12 === 7 ? 9 : 8), at, len * .92, .06, { ...LEAD, pan: .35 }); if (len >= 2) P('keys', m + 12, at + 1.5, .12, .3); }
      for (let h = 0; h < 8; h++) { const [root, a, c, e] = under[h >> 1]; P('synth', root + (root < 43 ? 12 : 0), h / 2, h % 2 ? .2 : .27, 0); P('hat', 0, h / 2, h % 2 ? .24 : .14, .3); if (n && (own || n % 4 > 1)) P('keys', [a, c, e, c][h % 4] + 12, h / 2 + .25, .1, h % 2 ? .5 : -.5); }
      for (const q of [0, 1.5, 2.5]) for (const m of under[floor(q)].slice(1)) P('keys', m, q, q ? .18 : .26, -.2);
      for (let c = 1; c < 4; c++) P.hold(under[0][c] + 0, 0, under[2] === under[0] ? 3.9 : 1.95, .06, { ...PAD, pan: (c - 2) * .5 });
      P('kick', 0, 0, .26); P('kick', 0, 2, .23); P('kick', 0, 2.5, .15); P('snare', 0, 1, .44); P('snare', 0, 3, .44); if (b % 8 === 7) { P('snare', 0, 3.25, .26); P('snare', 0, 3.5, .34); P('snare', 0, 3.75, .42); }
    } },
  mahjong: { bpm: 138, beats: 4, key: -2, swing: 1, form: 'TTOT', vol: 1, // tuba, banjo, xylophone, a whistle, and tiles for a drum
    bar(n, b, tune, under, P, own) {
      const whistle = n % 4 === 1 || n % 4 === 3;
      for (const [at, len, m] of tune) { if (!whistle || n % 4 === 3) { P('xylo', m + 12, at, .5, -.1); if (len >= 2) { P('xylo', m + 7, at + 1, .22, -.2); P('xylo', m + 12, at + 1.5, .26, -.1); } } if (whistle) P.hold(m + 12, at, len * .9, .17, WHISTLE); }
      for (let q = 0; q < 4; q++) { const [root, a, c, e] = under[q], lo = root > 47 ? root - 12 : root; if (q % 2 === 0) P('tuba', lo + (q ? (lo > 41 ? -5 : 7) : 0), q, .44); else { P('banjo', a, q, .26, .25); P('banjo', c, q + .015, .24, .3); P('banjo', e, q + .03, .22, .35); } P('clack', 0, q, q % 2 ? .34 : .16, q % 2 ? .4 : -.4); if (q % 2 || own) P('clack', 0, q + .5, .2, .1); }
      if (b % 4 === 3) { P('clack', 0, 2.5, .3, -.3); P('clack', 0, 3.25, .26, .3); P('clack', 0, 3.5, .36, -.1); P('tuba', under[3][0] - (under[3][0] > 47 ? 10 : -2), 3, .4); } if (own && b % 2) { P('chirp', 103, 3, .2, .5); P('chirp', 106, 3.5, .22, .5); }
    } },
};
export const use = name => { S = STYLES[name]; S.name = name; S.beat = 60 / S.bpm; S.tune = S.beats === 3 ? THREE : FOUR; S.under = S.beats === 3 ? THREE_UNDER : FOUR_UNDER; };
const swung = b => { if (!S.swing) return b; const w = floor(b), x = b - w; return w + (x < .5 ? x * 4 / 3 : 2 / 3 + (x - .5) * 2 / 3); };
function bar(i, t) {
  const n = floor(i / 8), b = i % 8, mine = S.form[n % S.form.length] === 'O', up = S.key + (S.lift && n % S.form.length === S.form.length - 1 ? S.lift : 0), { tune, under } = mine ? BETWEEN[S.name] : S, at = b => t + swung(b) * S.beat;
  const DRUMS = /^(drum|gong|clash|block|shaker|kick|snare|hat|clack|chirp)$/, P = (k, m, b, v, pan) => play(k, DRUMS.test(k) ? m : m + up, at(b) + random() * .004, v, pan);
  P.hold = (m, b, len, v, o) => hold(m + up, at(b), at(b + len) - at(b), v, o);
  for (const [q, len, m] of tune[b]) if (len >= .5) song.seen.push([at(q), m]);
  S.bar(n, b, tune[b], under[b].split(' ').map(c => CHORD[c]), P, mine);
}
function conduct() {
  if (!ac || !song || ac.state !== 'running') return;
  while (song.next < ac.currentTime - .2) song.next += S.beat * S.beats; // after the phone was locked, don't rush to catch up
  while (song.next < ac.currentTime + .4) { bar(song.i++, song.next); song.next += S.beat * S.beats; }
}
setInterval(conduct, 80);

/* ---------- for the cards ---------- */
export function open() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  ac = new AC({ latencyHint: 'interactive' }); ac.resume?.();
  const comp = ac.createDynamicsCompressor(), lim = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = .005; comp.release.value = .18; lim.threshold.value = -5; lim.knee.value = 2; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .1;
  vol = ac.createGain(); vol.gain.value = muted ? 0 : S.vol; out = ac.createGain(); out.gain.value = .8; out.connect(comp).connect(lim).connect(vol).connect(ac.destination);
  const conv = ac.createConvolver(), n = floor(ac.sampleRate * 1.7), ir = ac.createBuffer(2, n, ac.sampleRate), hp = ac.createBiquadFilter();
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const u = i / n; lp += (.8 - .6 * u) * (random() * 2 - 1 - lp); d[i] = lp * pow(1 - u, 3) * (i < 500 ? i / 500 : 1); } }
  conv.buffer = ir; hp.type = 'highpass'; hp.frequency.value = 220; wet = ac.createGain(); wet.connect(hp).connect(conv).connect(out);
  echo = ac.createGain(); const d = ac.createDelay(1), back = ac.createGain(), soft = ac.createBiquadFilter(); d.delayTime.value = S.beat * .75; back.gain.value = .32; soft.type = 'lowpass'; soft.frequency.value = 2400; echo.connect(d).connect(soft).connect(out); soft.connect(back).connect(d);
}
// The song comes in after that many seconds; with three beats to a bar its upbeat sounds just before
export function start(after = .1) {
  if (!ac) return; const t = ac.currentTime + after; song = { i: 0, next: t, t0: t, seen: [] };
  if (S.beats === 3) LIFT.forEach(([b, , m]) => play('box', m + S.key, t + (b - 3) * S.beat, .5));
}
export function stop() { if (!ac) return; const old = ac, v = vol; ac = null; song = null; line = 0; try { v.gain.linearRampToValueAtTime(0, old.currentTime + .12); setTimeout(() => old.close(), 200); } catch {} }
export const mute = on => { muted = on; if (ac) vol.gain.setTargetAtTime(on ? 0 : S.vol, ac.currentTime, .04); };
export const sleep = on => { if (ac) on ? ac.suspend() : ac.resume(); };
export const now = () => ac ? ac.currentTime : 0, state = () => ac ? ac.state : 'none', playing = () => !!song;
export const heard = () => { const got = []; while (song && ac && song.seen.length && song.seen[0][0] <= ac.currentTime) got.push(song.seen.shift()[1]); return got; }; // notes that have just sounded
export const beat = () => song && ac && ac.currentTime > song.t0 ? (ac.currentTime - song.t0) / S.beat : null;

/* ---------- touches: always in the key of the song, and on its beat ---------- */
const at = (s = 0) => ac.currentTime + s, if_ = f => (...a) => { if (ac) f(...a); }, FIVE = [67, 69, 72, 74, 76, 79, 81, 84, 86, 88];
const later = n => { const g = S.beat / 2, t = ac.currentTime; if (!song || t < song.t0) return t + n * .11; const x = (t - song.t0) % g; return t + (g - x < .05 ? 2 * g - x : g - x) + (n - 1) * g; };
const OWN = { monkeys: 'yang', cake: 'box', neon: 'keys', mahjong: 'xylo' };
export const tinkle = if_((i, pan = 0) => { const k = OWN[S.name], up = S.key + (S.key < 0 ? 12 : 0); play(k, FIVE[i % 6] + up, at(), .36, pan); [2, 4, 3].forEach((d, n) => play(k, FIVE[i % 6 + d] + up, later(n + 1), .26 - .04 * n, pan)); });
export const note = if_((i, pan = 0, v = .4) => play(OWN[S.name], FIVE[i % 10] + S.key + (S.key < 0 ? 12 : 0), at(), v, pan));
export const gliss = if_((v = .3) => FIVE.forEach((m, i) => play(OWN[S.name], m + S.key + (S.key < 0 ? 12 : 0), at(i * .05), v, i * .1 - .45)));
export const sound = if_((kind, v = .5, pan = 0, s = 0, m = 0) => play(kind, m, at(s), v, pan));
export const monkey = if_((i, pan = 0, glad = false) => { const f = 74 + i * 3; play('hoo', f, at(), .34, pan); play('hoo', f + 1, at(.15), .36, pan); play(glad ? 'aah' : 'hoo', f + 2, at(.3), .36, pan); });
export const ding = if_((n = 2, pan = 0, v = .3) => { for (let i = 0; i < n; i++) { play('ding', 85, at(i * .24), v, pan); } });
export const meow = if_((pan = 0, v = .42) => play('meow', 73 + floor(random() * 3), at(), v, pan));
export const chirp = if_((pan = 0, v = .3) => { const n = 2 + floor(random() * 3); for (let i = 0; i < n; i++) play('chirp', 101 + floor(random() * 3) * 2, at(i * .13), v, pan); });
export const clack = if_((v = .6, pan = 0, s = 0) => play('clack', 0, at(s), v, pan));
export const shuffle = if_((n = 14, secs = .7) => { for (let i = 0; i < n; i++) play('clack', 0, at(i / n * secs + random() * .03), .2 + random() * .3, random() * 1.2 - .6); });
export const firework = if_((after, loud, pan) => { play('whoosh', 0, at(), .32 * loud, pan); play('boom', 0, at(after), .46 * loud, pan); [7, 8, 9].forEach((i, n) => play(OWN[S.name], FIVE[i] + S.key, at(after + n * .07), .2 * loud, pan)); play('crackers', 0, at(after + .2), .13 * loud, pan); });
// The cake: every candle sings the next part of the song. If the candles are lit faster than it can sing, the part before is cut short.
const PARTS = [[...LIFT.map(([b, l, m]) => [b - 3, l, m]), ...THREE[0], THREE[1][0]], [...LIFT.map(([b, l, m]) => [b - 3, l, m]), ...THREE[2], THREE[3][0]], [...LIFT.map(([b, l, m]) => [b - 3, l, m]), ...THREE[4], THREE[5][0], THREE[5][1]], [...THREE[5].slice(2).map(([b, l, m]) => [b - 3, l, m]), ...THREE[6], THREE[7][0]]];
let line = 0, singing = [];
export const sing = if_(n => {
  for (const [t, g] of singing) if (t > ac.currentTime) g.gain.value = 0; singing = [];
  if (n >= 4) return [72, 76, 79, 84, 88].forEach((m, i) => play('box', m + S.key, at(i * .07), .42));
  let bars = 0, last = -9; for (const [b, , m] of PARTS[n]) { if (b < last) bars += 3; last = b; const t = at(.04 + (b + bars + 1) * S.beat * .72), s = ac.createBufferSource(), g = ac.createGain(), w = ac.createGain(); s.buffer = sample('box', m + S.key); g.gain.value = .5; w.gain.value = SEND.box; s.connect(g); g.connect(out); g.connect(w).connect(wet); s.start(t); singing.push([t, g]); }
});
// Make the sounds ahead of time, a few at a time, so that nothing stutters
export function warmUp() {
  const list = [], up = S.key, add = (k, ms, o = 0) => ms.forEach(m => list.push([k, m + up + o])), T = [67, 69, 71, 72, 74, 76, 77, 79], plain = ks => ks.forEach(k => list.push([k, 0]));
  if (S.name === 'monkeys') { plain(['drum', 'block', 'gong', 'clash', 'snap', 'fall', 'boing']); add('yang', T); add('yang', T, 12); add('low', [48, 55, 43, 50, 41, 45, 52]); add('pipa', [62, 64, 65, 67, 69, 71, 72]); [74, 75, 76, 77, 78, 80].forEach(m => list.push(['hoo', m])); }
  if (S.name === 'cake') { plain(['puff', 'shaker', 'crackers']); add('box', T); add('box', [62, 64, 65]); add('pizz', [60, 55, 53, 57, 62, 72, 71]); add('bell', T, 12); add('box', T, 12); }
  if (S.name === 'neon') { plain(['kick', 'snare', 'hat', 'buzz', 'snap', 'whoosh', 'boom']); add('synth', [43, 45, 48, 50, 53]); add('keys', [64, 67, 72, 62, 71, 65, 69, 74]); add('keys', [64, 67, 72, 62, 71, 65, 69, 74], 12); list.push(['ding', 85]); [73, 74, 75].forEach(m => list.push(['meow', m])); }
  if (S.name === 'mahjong') { plain(['clack', 'gong', 'crackers', 'clash']); add('xylo', T, 12); add('xylo', T, 7); add('tuba', [36, 43, 45, 41, 48, 38, 50]); add('banjo', [64, 67, 72, 62, 71, 65, 69, 66, 73]); [101, 103, 105, 106].forEach(m => list.push(['chirp', m])); }
  const go = () => { const t = performance.now(); while (list.length && performance.now() - t < 9) sample(...list.shift()); if (list.length) setTimeout(go, 24); }; setTimeout(go, 400);
}
