// The sound of the card. Every instrument is made here, there are no audio files.
// The tune is the traditional Cantonese piece 旱天雷 (in print since 1921). The accompaniment is written for this card.

const { sin, cos, min, max, abs, pow, exp, floor, random } = Math, TAU = Math.PI * 2;
export const BPM = 126, BEAT = 60 / BPM;
const SR = 44100, VOL = .45; // as loud as the Christmas card
let ac = null, out, wet, vol, song = null, muted = false;
const bufs = new Map(), hz = m => 440 * pow(2, (m - 69) / 12);

/* ---------- instruments ---------- */
function ring(f, secs, list, knock = 0) { // struck or bowed metal and wood: [times the pitch, strength, seconds]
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
function string(f, secs, bright = .5) { // a plucked string
  const n = floor(SR * secs), d = new Float32Array(n), N = SR / f - .5, I = floor(N), fr = N - I, c = (1 - fr) / (1 + fr), b = new Float32Array(I), q = pow(.001, 1 / (f * secs * 1.1));
  let lp = 0; for (let p = 0; p < 3; p++) for (let i = 0; i < I; i++) { lp += bright * (random() * 2 - 1 - lp); b[i] = lp; }
  let mean = 0, pk = 0; for (const v of b) mean += v / I; for (let i = 0; i < I; i++) { b[i] -= mean; pk = max(pk, abs(b[i])); }
  let j = 0, last = 0, ax = 0, ay = 0;
  for (let i = 0; i < n; i++) { const v = b[j], s = q * .5 * (v + last); last = v; ay = c * (s - ay) + ax; ax = s; b[j] = ay; d[i] = v / pk; j = j + 1 === I ? 0 : j + 1; }
  for (let i = 0; i < 30; i++) d[i] *= i / 30; for (let i = 0, e = floor(SR * .08); i < e; i++) d[n - 1 - i] *= i / e;
  return d;
}
const noise = (secs, f) => { const n = floor(SR * secs), d = new Float32Array(n), s = { a: 0, b: 0 }; for (let i = 0; i < n; i++) d[i] = f(i / SR, random() * 2 - 1, s, i / n); return d; };
const MAKE = {
  // yangqin: two strings a hair apart under a bamboo hammer
  yang(f) { const k = pow(392 / f, .45); return ring(f, 1.7, [[1, .5, .5 * k], [1.0035, .42, .46 * k], [2.002, .32, .32 * k], [3.006, .24, .22 * k], [4.012, .15, .14 * k], [5.02, .1, .09 * k], [6.03, .07, .06 * k], [8.05, .05, .04 * k]], .7); },
  pipa(f) { return string(f, 1.1, .75); },
  low(f) { return string(f, 1.8, .34); },
  bell(f) { return ring(f, 2.4, [[1, .5, .9], [2.01, .2, .6], [3.01, .26, .45], [4.2, .1, .25], [5.9, .06, .12]], .15); },
  jingle() { const d = new Float32Array(floor(SR * .3)); for (const f of [4630, 5480, 6150, 7220]) { const p = ring(f, .3, [[1, .14, .05 + random() * .04]]); for (let i = 0; i < d.length; i++) d[i] += p[i] * (1 + .7 * sin(i / SR * TAU * 27)); } return d; },
  block() { return ring(880, .16, [[1, .6, .022], [1.52, .35, .016], [2.6, .15, .008]], .35); },
  drum() { return noise(.55, (t, x, s) => { s.p = (s.p || 0) + TAU * (92 + 90 * exp(-t * 32)) / SR; s.a += .12 * (x - s.a); return sin(s.p) * .85 * exp(-t * 9) + s.a * .9 * exp(-t * 34); }); },
  gong() { return noise(1.9, (t, x, s) => { const f = 330 * (1 + .16 * (1 - exp(-t * 7))); let y = 0; for (const [r, a, k] of [[1, .5, 1.9], [1.51, .3, 2.4], [2.02, .25, 3.2], [2.76, .2, 4.5], [3.9, .14, 7], [5.3, .1, 11]]) { const q = 'p' + r; s[q] = (s[q] || 0) + TAU * f * r / SR; y += a * sin(s[q]) * exp(-t * k); } return y * .62 * min(1, t * 260); }); },
  clash() { return noise(1.1, (t, x, s) => { s.a += .35 * (x - s.a); const h = x - s.a; let y = 0; for (const f of [3170, 4230, 5390, 6740, 8120]) y += sin(TAU * f * t + 2 * sin(TAU * f * .37 * t)); return (h * .34 + y * .05) * exp(-t * 5.2) * min(1, t * 500); }); },
  boom() { return noise(1.3, (t, x, s) => { s.a += (.02 + .16 * exp(-t * 9)) * (x - s.a); s.p = (s.p || 0) + TAU * (46 + 70 * exp(-t * 14)) / SR; return sin(s.p) * .6 * exp(-t * 5) + s.a * 1.5 * exp(-t * 3.6); }); },
  crackers() { const n = floor(SR * 1.5), d = new Float32Array(n); for (let k = 0; k < 46; k++) { const s = floor(pow(k / 46, .85) * n * .9 + random() * 900), a = .35 + .5 * random(), w = 26 + random() * 60; let lp = 0; for (let i = 0; i < 700 && s + i < n; i++) { lp += .5 * (random() * 2 - 1 - lp); d[s + i] += lp * a * exp(-i / w) * (1 - .6 * k / 46); } } return d; },
  whoosh() { return noise(.8, (t, x, s, u) => { const w = .03 + .16 * u; s.a += w * (x - s.a); s.b += w * .5 * (s.a - s.b); return (s.a - s.b) * sin(Math.PI * pow(u, .7)) * .9; }); },
  puff() { return noise(.22, (t, x, s, u) => { s.a += .22 * (x - s.a); return s.a * sin(Math.PI * pow(u, .5)) * .8; }); },
  // a sheep: a buzzing voice that trembles, through the two hollows of an open mouth
  baa(f) {
    const n = floor(SR * .72), d = new Float32Array(n), hollow = (fc, bw) => { const r = exp(-Math.PI * bw / SR), a = 2 * r * cos(TAU * fc / SR), b = r * r; let y1 = 0, y2 = 0; return x => { const y = x * (1 - r) + a * y1 - b * y2; y2 = y1; y1 = y; return y; }; };
    const h1 = hollow(780, 120), h2 = hollow(1650, 170), h3 = hollow(2700, 260); let p = 0, lp = 0, pk = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR, u = i / n, shake = sin(TAU * 9.5 * t), fr = f * (1 + .035 * shake + .05 * sin(Math.PI * min(1, u * 1.5)) - .07 * max(0, u - .6)); p = (p + fr / SR) % 1;
      const buzz = (p < .42 ? sin(Math.PI * p / .42) : 0) * 2 - .55 + (random() * 2 - 1) * .1; lp += .6 * (buzz - lp);
      const open = min(1, t / .07), y = (h1(lp) * 1.1 + h2(lp) * (.35 + .5 * open) + h3(lp) * .3 + lp * .05) * (.72 + .28 * shake) * min(1, t * 22) * pow(1 - u, .55); d[i] = y; pk = max(pk, abs(y));
    }
    for (let i = 0; i < n; i++) d[i] *= .8 / pk; return d;
  },
};
function sample(kind, m = 0) { const key = kind + m; let b = bufs.get(key); if (!b) { const d = MAKE[kind](hz(m)); b = new AudioBuffer({ length: d.length, sampleRate: SR, numberOfChannels: 1 }); b.copyToChannel(d, 0); bufs.set(key, b); } return b; }

const SEND = { yang: .2, pipa: .16, low: .06, bell: .4, jingle: .18, block: .14, drum: .12, gong: .34, clash: .26, boom: .45, crackers: .22, whoosh: .3, puff: .1, baa: .16 };
export function play(kind, m, t, v = .5, pan = 0) {
  if (!ac) return;
  const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(), w = ac.createGain();
  s.buffer = sample(kind, m); g.gain.value = v; p.pan.value = pan; w.gain.value = SEND[kind]; s.connect(g).connect(p); p.connect(out); p.connect(w).connect(wet); s.start(max(t, ac.currentTime));
}
function flute(m, t, len, v, pan = .15) { // dizi: breath, a little slide into the note, then a slow shake
  const g = ac.createGain(), p = ac.createStereoPanner(), w = ac.createGain(), shake = ac.createOscillator(), depth = ac.createGain(), f = hz(m), end = t + len; p.pan.value = pan; w.gain.value = .34;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .035); g.gain.setValueAtTime(v * .86, max(t + .04, end - .05)); g.gain.linearRampToValueAtTime(0, end + .03);
  shake.frequency.value = 5.6; depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(len > .4 ? 14 : 3, t + .3); shake.connect(depth);
  for (const [r, a, type] of [[1, .62, 'sine'], [2, .3, 'sine'], [3, .13, 'triangle'], [5, .035, 'triangle']]) { const o = ac.createOscillator(), q = ac.createGain(); o.type = type; o.frequency.value = f * r; o.detune.setValueAtTime(-70, t); o.detune.linearRampToValueAtTime(0, t + .045); depth.connect(o.detune); q.gain.value = a; o.connect(q).connect(g); o.start(t); o.stop(end + .05); }
  shake.start(t); shake.stop(end + .05); g.connect(p); p.connect(out); p.connect(w).connect(wet);
}
const warm = []; for (const m of [59, 62, 64, 66, 67, 69, 71, 72, 74, 76, 78, 79, 81, 86]) warm.push(['yang', m]); for (const m of [43, 45, 47, 50, 52, 54, 55]) warm.push(['low', m]); for (const m of [55, 59, 62, 64, 67, 69, 71, 74]) warm.push(['pipa', m]); for (const m of [62, 67, 71]) warm.push(['baa', m]); for (const k of ['jingle', 'block', 'drum', 'gong', 'clash', 'boom', 'crackers', 'whoosh', 'puff']) warm.push([k, 0]);
const warmUp = () => { const t = performance.now(); while (warm.length && performance.now() - t < 9) sample(...warm.shift()); if (warm.length) setTimeout(warmUp, 24); };
setTimeout(warmUp, 400);

/* ---------- the tune ---------- */
/* 旱天雷, 1 = G, four beats to a bar. 5, is low and 1' is high. s e d q t: a quarter, a half, three quarters, one and three beats. */
const PICKUP = '6s 5s 3s 5s', TUNE = `5,q 5q 5,q 6s 5s 3s 5s|2q 2'q 2q 6s 5s 3s 5s|5,e 5e 5,e 2e 7,e 2e 7,e 6,e|5,q 5,d 6,s 5,e 5,q 2e|7,e 2e 7,e 6,e 5,e 1e 3,e 5,e|6,q 6,d 7,s 6,e 6,q 5,e|1q 1q 1d 2s 5e 3e|2q 2q 2q 6s 5s 3s 5s|1e 5e 1e 5e 5,e 1e 3e 5e|2q 2d 3s 2e 2q 3e|5q 1'd 6s 5e 5q 3e|2e 5e 4e 5e 3e 5e 5,e 5e|6,d 1s 2e 3e 7,e 2e 6,e 1e|5,t 7e 6e|5q 1'q 6s 1's 6s 5s 4e 3e|5q 5d 6s 5e 5q 1'e|6e 1'e 6s 1's 6s 5s 3e 5e 6s 5s 6s 1's|5q 5d 6s 5e 5q 1'e|6e 1'e 6s 1's 6s 1's 5e 6e 5s 6s 5s 6s|4e 5e 4s 5s 4s 5s 3e 5e 3s 5s 3s 5s|2e 2s 3s 1e 6,e 2e 3s 5s 6e 5e|3q 3q 3q 6s 5s 3s 5s|2s 3s 4s 5s 3s 2s 7,s 2s 6,s 1s 2s 3s 5,s 7,s 6,s 5,s|1q 1q 1q 5q|6,e 5e 6,e 5e 5,e 5e 5,e 5e|3e 5e 3e 5e 5,e 5e 5,e 5e|6,d 1s 2e 3e 7,e 2e 6,e 1e|5,t 6s 5s 3s 5s`;
const LONG = { s: .25, e: .5, d: .75, q: 1, t: 3 }, STEP = [0, 67, 69, 71, 72, 74, 76, 78];
const notes = text => { let b = 0; return text.split(' ').map(w => { const [, n, oct, l] = /^(\d)([,']?)(\w)$/.exec(w), at = b; b += LONG[l]; return [at, LONG[l], STEP[n] + (oct === ',' ? -12 : oct ? 12 : 0)]; }); };
export const BARS = TUNE.split('|').map(notes);
const BASS = [1, 5, 5, 5, 1, 6, 1, 5, 1, 5, 1, 5, 6, 5, 1, 1, 6, 1, 6, 5, 5, 1, 5, 1, 6, 1, 6, 5].map(n => ({ 1: [43, 50, 59, 62, 67], 5: [50, 45, 57, 62, 69], 6: [52, 47, 59, 64, 67] })[n]);

const mark = (t, m) => song.seen.push([t, m]);
function bar(i, t) { // the band grows: hammered strings first, then the flute, then everybody
  const k = i % 28, round = floor(i / 28), second = k >= 14, tune = BARS[k], [root, fifth, ...chord] = BASS[k], fluteLeads = round % 2 === 1 && !second;
  for (const [b, len, m] of tune) {
    const at = t + b * BEAT + random() * .004; if (len >= .5) mark(at, m);
    play('yang', m, at, fluteLeads ? .32 : .5, -.15);
    if (len >= 1) { play('yang', m, at + BEAT * .5, fluteLeads ? .14 : .2, -.25); if (round || second) play('yang', m + (m < 74 ? 12 : 0), at + BEAT * .75, .12, -.3); } // the hammer's answering stroke
    if (second || fluteLeads || round > 1) flute(m < 66 ? m + 12 : m, at, len * BEAT * .92, fluteLeads ? .24 : .11);
  }
  for (const b of [0, 2]) { play('low', b ? fifth : root, t + b * BEAT, .5); play('pipa', chord[0], t + (b + 1) * BEAT, .2, .3); play('pipa', chord[b ? 2 : 1], t + (b + 1) * BEAT + .012, .18, .35); if (round || second) play('pipa', chord[1], t + (b + 1.5) * BEAT, .13, .3); }
  for (let b = 0; b < 4; b++) { play('block', 0, t + (b + .5) * BEAT, b % 2 ? .13 : .18, .4); if (round || second) play('jingle', 0, t + b * BEAT, b % 2 ? .1 : .05, -.4); }
  play('drum', 0, t, .42); play('drum', 0, t + 2 * BEAT, .24); if (k % 4 === 3) { play('drum', 0, t + 3 * BEAT, .24); play('drum', 0, t + 3.5 * BEAT, .32); }
  if (k === 0 || k === 14) { play('gong', 0, t, .3, .2); play('clash', 0, t, .2, -.2); } else if (k % 4 === 0) play('clash', 0, t, .1, -.2);
}
// Under a game: only drum and woodblock, until the tune comes in on their beat
let pulse = null;
export const beatOn = () => { open(); if (ac) pulse = { i: 0, next: ac.currentTime + .1 }; };
function tick() {
  while (pulse && ac && ac.state === 'running' && pulse.next < ac.currentTime + .25) { const { i, next: t } = pulse; pulse.next += BEAT; pulse.i++; if (t < ac.currentTime - .1) continue; play('drum', 0, t, i % 2 ? .2 : .36); play('block', 0, t + BEAT / 2, .16, .4); if (i % 4 === 3) play('block', 0, t + BEAT * .75, .14, .4); play('low', i % 4 < 2 ? 43 : 50, t, .34); }
}
function conduct() {
  tick();
  if (!ac || !song || ac.state !== 'running') return;
  while (song.next < ac.currentTime - .2) song.next += BEAT * 4; // after the phone was locked, don't rush to catch up
  while (song.next < ac.currentTime + .4) { bar(song.i++, song.next); song.next += BEAT * 4; }
}
setInterval(conduct, 80);

/* ---------- for the card ---------- */
export function open() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  ac = new AC({ latencyHint: 'interactive' }); ac.resume?.();
  const comp = ac.createDynamicsCompressor(), lim = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = .005; comp.release.value = .18; lim.threshold.value = -5; lim.knee.value = 2; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .1;
  vol = ac.createGain(); vol.gain.value = muted ? 0 : VOL; out = ac.createGain(); out.gain.value = .8; out.connect(comp).connect(lim).connect(vol).connect(ac.destination);
  const conv = ac.createConvolver(), n = floor(ac.sampleRate * 1.7), ir = ac.createBuffer(2, n, ac.sampleRate), hp = ac.createBiquadFilter();
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const u = i / n; lp += (.8 - .6 * u) * (random() * 2 - 1 - lp); d[i] = lp * pow(1 - u, 3) * (i < 500 ? i / 500 : 1); } }
  conv.buffer = ir; hp.type = 'highpass'; hp.frequency.value = 220; wet = ac.createGain(); wet.connect(hp).connect(conv).connect(out);
}
const BAA = [67, 71, 62]; // the left sheep, the right one and the one in front
// The sunrise takes `beats` beats; the tune comes in with it
export function start(beats) {
  open(); if (!ac) return;
  const t = pulse ? max(ac.currentTime + .03, pulse.next) : ac.currentTime + .06; pulse = null; song = { i: 0, next: t + beats * BEAT, t0: t, seen: [] };
  play('baa', BAA[2], t, .5); play('jingle', 0, t + .05, .3);
  for (let b = 1; b < beats - 1; b += .5) play('drum', 0, t + b * BEAT, .14 + .05 * b);
  notes(PICKUP).forEach(([b, , m]) => play('yang', m, t + (beats - 1 + b) * BEAT, .45, -.15));
}
export function stop() { if (!ac) return; const old = ac, v = vol; ac = null; song = pulse = null; try { v.gain.linearRampToValueAtTime(0, old.currentTime + .12); setTimeout(() => old.close(), 200); } catch {} }
export const mute = on => { muted = on; if (ac) vol.gain.setTargetAtTime(on ? 0 : VOL, ac.currentTime, .04); };
export const sleep = on => { if (ac) on ? ac.suspend() : ac.resume(); };
export const now = () => ac ? ac.currentTime : 0;
export const state = () => ac ? ac.state : 'none';
export const heard = () => { const got = []; while (song && ac && song.seen.length && song.seen[0][0] <= ac.currentTime) got.push(song.seen.shift()[1]); return got; }; // notes that have just sounded
export const beat = () => song && ac && ac.currentTime > song.t0 ? (ac.currentTime - song.t0) / BEAT : null;
// A few notes that always fit: the first at once, the others on the beat
const FIVE = [67, 69, 71, 74, 76, 79, 81, 83, 86, 88];
export function tinkle(i, pan = 0, kind = 'bell') {
  if (!ac) return; const t = ac.currentTime, step = BEAT / 4, g = song ? t + step - ((t - song.t0) % step) + (step - ((t - song.t0) % step) < .06 ? step : 0) : t + step;
  play(kind, FIVE[i % 6], t, .36, pan); [2, 4, 3].forEach((d, n) => play(kind === 'bell' ? 'yang' : kind, FIVE[(i % 6) + d], g + n * step, .3 - .04 * n, pan));
}
export const baa = (i, pan) => { if (ac) { play('baa', BAA[i], ac.currentTime, .6, pan); play('jingle', 0, ac.currentTime + .03, .34, pan); } };
export const landed = pan => { if (ac) { play('drum', 0, ac.currentTime, .26, pan); play('jingle', 0, ac.currentTime, .22, pan); } };
export const gliss = () => { if (ac) { [67, 69, 71, 74, 76, 79, 81, 86].forEach((m, i) => play('yang', m, ac.currentTime + i * .05, .3, i * .1 - .35)); play('gong', 0, ac.currentTime + .4, .22); } };
export const crackers = (after, v) => { if (ac) play('crackers', 0, ac.currentTime + after, v); };
export const rustle = pan => { if (ac) { play('puff', 0, ac.currentTime, .5, pan); play('jingle', 0, ac.currentTime, .16, pan); } };
export function firework(after, loud, pan) { // the whistle now, the burst after that many seconds
  if (!ac) return; const t = ac.currentTime; play('whoosh', 0, t, .32 * loud, pan); play('boom', 0, t + after, .46 * loud, pan);
  [79, 81, 86].forEach((m, i) => play('yang', m, t + after + i * .07, .22 * loud, pan)); play('crackers', 0, t + after + .2, .13 * loud, pan);
}
// For the games
const at = (s = 0) => ac.currentTime + s;
export const growl = (s, v = .7) => { if (ac) { play('baa', 36, at(s), v); play('gong', 0, at(s), .3); play('drum', 0, at(s), .5); } };
export const lamp = () => { if (ac) { [74, 79, 83, 86].forEach((m, i) => play('bell', m, at(i * .05), .26, -.4)); } };
export const bang = () => { if (ac) { play('crackers', 0, at(), .55, .3); play('clash', 0, at(), .2, .3); } };
export const yelp = n => { if (ac) { play('baa', 40 + n * 3, at(.06), .5); play('drum', 0, at(), .6); play('clash', 0, at(), .16); } };
export const free = () => { if (ac) { play('gong', 0, at(), .34); [67, 71, 74, 79, 83, 86].forEach((m, i) => play('yang', m, at(.05 + i * .05), .34)); } };
export const munch = () => { if (ac) { play('puff', 0, at(), .6); play('baa', 45, at(.08), .45); play('puff', 0, at(.3), .5); } };
export const snip = n => { if (ac) { play('block', 0, at(), .2); play('puff', 0, at(), .4); } };
export const puffIn = n => { if (ac) play('yang', FIVE[min(9, floor(n / 2.4))], at(), .26, (n % 5 - 2) * .2); };
export const shiver = () => { if (ac) for (let i = 0; i < 9; i++) play('block', 0, at(.1 + i * .085), .2 + .1 * (i % 2)); };
export const dressed = () => { if (ac) { play('baa', 62, at(.05), .5); play('jingle', 0, at(), .45); [67, 74, 79, 86].forEach((m, i) => play('bell', m, at(i * .05), .26)); } };
