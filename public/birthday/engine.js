// What the four birthday cards share: the names, the letters that always fit, the first tap, the wait, the sparks and the order of events.
// Each card is a scene of its own (birthday-<name>/scene.js) that is played here.
//   idle: waiting for the first tap   play: what that tap sets off   lit: the greeting stands, everything can be touched
import * as M from './music.js';
import { readCard } from '/shared/link.js';

const { sin, cos, min, max, abs, pow, exp, round, floor, hypot, random, PI } = Math, TAU = PI * 2, $ = i => document.getElementById(i);
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
export const EASE = { out: u => 1 - pow(1 - u, 3), in: u => u * u, both: u => u * u * (3 - 2 * u), pop: u => 1 + 2.7 * pow(u - 1, 3) + 1.7 * pow(u - 1, 2), even: u => u, drop: u => { const n = 7.5625, d = 2.75; return u < 1 / d ? n * u * u : u < 2 / d ? n * (u -= 1.5 / d) * u + .75 : u < 2.5 / d ? n * (u -= 2.25 / d) * u + .9375 : n * (u -= 2.625 / d) * u + .984375; } };
const WAIT = 30; // seconds without a touch before the card goes on by itself, as the owner asked
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- words ---------- */
export const breaks = s => s.replace(/[，。、！？；：]/g, '$&\u200b'); // Chinese lines may break after a comma, never inside a phrase
const CJK = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/, wide1 = c => CJK.test(c) ? 1 : /[\s.,'’il|!:;]/.test(c) ? .3 : /[MWmw@]/.test(c) ? .85 : /[A-Z]/.test(c) ? .66 : .53;
// The best way to cut a text into n lines: as even as possible, and where a reader would pause. Null if it cannot be cut so often.
export function split(text, n) {
  const ch = [...text]; if (n === 1) return [text.replace(/\u200b/g, '')]; const N = ch.length, w = [0], cut = ch.map((c, i) => { const d = ch[i + 1]; if (!d || /[，。、！？；：）」』]/.test(d)) return 1e9; if (c === '\u200b' || /[，。、！？；：]/.test(c)) return 0; if (/\s/.test(c)) return 1; if (/[-&＆]/.test(c)) return 2.5; return CJK.test(c) && CJK.test(d) ? 3.5 : 1e9; });
  ch.forEach((c, i) => w.push(w[i] + (c === '\u200b' ? 0 : wide1(c)))); const mean = w[N] / n; let best = [[0, 0, null]];
  for (let k = 1; k <= n; k++) { const next = []; for (let j = k; j <= N; j++) { if (k < n && (j === N || cut[j - 1] > 99)) continue; if (k === n && j < N) continue; let m = null; best.forEach((b, i) => { if (!b || i >= j) return; const v = b[1] + pow(w[j] - w[i] - mean, 2) + (k < n ? pow(cut[j - 1], 2) : 0); if (!m || v < m[1]) m = [j, v, [b, i]]; }); next[j] = m; } best = next; }
  let b = best[N]; if (!b) return null; const out = []; for (let j = N; b && b[2]; [b, j] = [b[2][0], b[2][1]]) out.unshift(ch.slice(b[2][1], j).join('').replace(/\u200b/g, '').trim()); return out.every(Boolean) ? out : null;
}

export function playCard(scene, TXT) {
  M.use(scene.music); M.warmUp();
  let card = readCard(), L = TXT[card.lang], phase = 'idle', T = 0, still = 0, started = 0, played = 0, glad = 0, beat = 0, alone = false;
  const stage = $('stage'), fx = $('fx'), g2 = fx.getContext('2d'), parts = [], plan = [], tweens = [];
  const show = (i, on) => $(i).classList.toggle('off', !on), bar = c => document.querySelector('meta[name=theme-color]').content = c;

  /* ---------- the things on the stage ---------- */
  class Part { // a picture that stands on a point of its own: (ax, ay) from its left top corner, 0 to 1
    constructor(el, w, h, ax, ay) { Object.assign(this, { el, w, h, ax, ay, k: 1, x: 0, y: 0, was: '' }); el.style.transformOrigin = `${ax * 100}% ${ay * 100}%`; parts.push(this); this.home(); }
    home() { Object.assign(this, { dx: 0, dy: 0, s: 1, sx: 1, sy: 1, r: 0, o: 1 }); this.face?.(0); return this; }
    at(x, y, k = this.k) { Object.assign(this, { x, y, k }); this.el.style.width = this.w * k + 'px'; this.el.style.height = this.h * k + 'px'; return this; }
    face(i) { if (this.faces) this.faces.forEach((f, j) => f.style.visibility = i === j ? '' : 'hidden'); }
    draw() { const { k, s } = this, t = `translate(${(this.x + this.dx - this.w * k * this.ax).toFixed(1)}px,${(this.y + this.dy - this.h * k * this.ay).toFixed(1)}px) rotate(${this.r.toFixed(2)}deg) scale(${(s * this.sx).toFixed(3)},${(s * this.sy).toFixed(3)})`; if (t !== this.was) this.el.style.transform = this.was = t; if (this.o !== this.oo) this.el.style.opacity = this.oo = this.o; }
    get mid() { return [this.x + this.dx + this.w * this.k * (.5 - this.ax) * this.s, this.y + this.dy + this.h * this.k * (.5 - this.ay) * this.s]; }
    box(rx = .5, ry = rx) { const [a, b] = this.mid, w = this.w * this.k * this.s * rx, h = this.h * this.k * this.s * ry; return this.o < .3 ? null : [a - w, b - h, a + w, b + h].map(round); } // the part of the picture that words must leave free
    has(x, y, rx = .5, ry = rx) { const [a, b] = this.mid; return this.o > .3 && hypot((x - a) / (this.w * this.k * rx * this.s), (y - b) / (this.h * this.k * ry * this.s)) < 1; }
  }
  const C = {
    $, M, calm, parts, sin, cos, get T() { return T; }, get L() { return L; }, get card() { return card; }, get zh() { return card.lang === 'zh'; }, get phase() { return phase; }, get beat() { return beat; }, get glad() { return glad; }, get alone() { return alone; },
    layer(cls, where = 'things') { const d = document.createElement('div'); d.className = cls; $(where).append(d); return d; },
    // names: one picture, or several that take turns (face)
    part(names, w, h, ax = .5, ay = .5, { cls = '', where = 'things', el } = {}) {
      const d = el || document.createElement('div'); d.classList.add('thing', ...cls.split(' ').filter(Boolean)); const faces = [names].flat().filter(Boolean).map(n => { const i = new Image(); i.src = `/birthday-${scene.name}/${n}.svg`; i.alt = ''; i.draggable = false; d.append(i); return i; }); if (!el) $(where).append(d);
      const p = new Part(d, w, h, ax, ay); if (faces.length > 1) { p.faces = faces; p.face(0); } return p;
    },
    later: (s, f) => plan.push([T + s, f]),
    to(o, goal, secs, ease = 'both', wait = 0) { for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].o === o && !wait) for (const k in goal) delete tweens[i].goal[k]; tweens.push({ o, goal: { ...goal }, from: null, t: -wait, secs: calm ? min(secs, .25) : secs, ease: EASE[calm ? 'both' : ease] }); },
    show, fit, para, confetti, stars, petals, firework, puff, greet, pan: x => clamp(x / C.W * 2 - 1, -.7, .7),
    say(text) { show('say', !!text); if (text) { C.said = text; $('say').textContent = ''; C.sayBox && fit($('say'), text, C.sayBox, { max: 40, lines: 3, lead: 1.25 }); } },
  };

  /* Sizes come from the letters as they stand on the page, never from a guess: the lettering may still be loading. */
  const fitted = new Map();
  const spans = (el, ls) => { if ([...el.children].map(x => x.textContent).join('\n') !== ls.join('\n') || !el.children.length) el.replaceChildren(...ls.map(s => { const x = document.createElement('span'); x.textContent = s; return x; })); };
  const widest = el => { el.style.fontSize = '100px'; return max(1, ...[...el.children].map(x => x.offsetWidth)) / 100; };
  // puts a text in a box as large as it can be, on as many lines as look best. box: left, top, width, height
  function fit(el, text, [x, y, w, h], { max: most = 200, from = 1, lines = 2, lead = 1.14, v = .5, keep = .88 } = {}) {
    let best = null; for (let n = from; n <= lines; n++) { const ls = split(text, n); if (!ls) continue; spans(el, ls); const size = min(most, w / widest(el), h / (n * lead)); if (!best || size * keep > best.size) best = { ls, size }; }
    if (!best) return fit(el, text, [x, y, w, h], { max: most, lines, lead, v, keep });
    spans(el, best.ls); const s = el.style; s.fontSize = best.size + 'px'; s.lineHeight = lead; s.left = x + 'px'; s.width = w + 'px'; s.top = y + (h - best.size * lead * best.ls.length) * v + 'px'; fitted.set(el, w); return best.size;
  }
  // the message with the sender under it, in one box. Returns the size of its letters.
  function para([x, y, w, h], { max: most = 22, sign = true, v = .5, least = 15 } = {}) {
    const a = $('msg'), b = $('sign'); a.style.left = x + 'px'; a.style.width = w + 'px'; let k = most, one = 0, sh = 0, size = 0; const [name] = sign ? (spans(b, [L.sign(card.from)]), [widest(b)]) : [0];
    for (; ; k -= .5) { a.style.fontSize = k + 'px'; one = a.offsetHeight; if (sign) { size = min(max(20, k * 1.22), 34); sh = size > w / name ? 2 * min(size * .9, 1.7 * w / name) * 1.14 : size * 1.16; if (size > w / name && !split(breaks(L.sign(card.from)), 2)) sh = w / name * 1.16; } if (one + sh + k * .3 <= h || k <= least) break; }
    const top = y + max(0, h - one - sh - (sign ? k * .3 : 0)) * v; a.style.top = top + 'px'; if (sign) fit(b, L.sign(card.from), [x, top + one + k * .3, w, sh], { max: size, lines: 2, v: 0, keep: 1.08 }); C.end = top + one + (sign ? k * .3 + sh : 0); return one + sh > h + 2 ? k - 3 : k;
  }

  /* ---------- layout ---------- */
  let Q = 1, tapBox = null;
  function place() {
    const sf = getComputedStyle($('safe')), [st, sr, sb, sl] = ['Top', 'Right', 'Bottom', 'Left'].map(x => parseFloat(sf['padding' + x]) || 0), W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
    Object.assign(C, { W, H, st, sr, sb, sl, D: min(window.devicePixelRatio || 1, 2), wide: W / H > 1.15 });
    // upright, the picture is 402 by 760: X and Y turn a place on it into a place on this screen, S is the size of things
    C.S = C.wide ? clamp(min(H / 400, W / 900), .5, 2.4) : clamp(min(W / 402, H / 760 * 1.04), .6, 1.9); const spread = min(W / 402, C.S * 1.3), low = H - sb * .7; C.X = x => W / 2 + (x - 201) * spread; C.Y = y => st * .8 * (1 - y / 760) + (low - st * .0) * y / 760;
    C.big = C.wide ? 1 : clamp(H / W / 1.72, 1, 1.18); // longer screens have room for larger letters
    stage.classList.toggle('wide', C.wide); tapBox = null; scene.place(C);
    if (C.cueAt) fit($('cue'), L.cue, C.cueAt, { max: 24 * max(1, C.S * .95), lines: 2, lead: 1.25 }); fit($('intro'), card.ok ? L.intro(card.to, card.from) : breaks(L.lost), C.introAt, { max: (C.wide ? 34 : 30) * max(1, C.S * .95), from: 2, lines: 5, lead: 1.32, keep: .93 });
    if (C.said && C.sayBox) fit($('say'), C.said, C.sayBox, { max: 40, lines: 3, lead: 1.25 });
    const a = max(74, max(sl, sr) + 66), hb = C.hintAt || [a, H - max(16, sb + 6) - 47, W - 2 * a, 46]; fit($('hint'), breaks(alone && !M.playing() ? L.sound : L.hint), hb, { max: 17, lines: 2, lead: 1.25 });
    if (C.tapAt) { const [x, y, r] = C.tapAt, s = $('tap').style; s.width = s.height = r * 2 + 'px'; s.left = x - r + 'px'; s.top = y - r + 'px'; }
    size(); parts.forEach(p => p.draw());
  }
  const size = () => { const w = round(C.W * C.D * Q), h = round(C.H * C.D * Q); if (fx.width !== w || fx.height !== h) { fx.width = w; fx.height = h; } };

  /* ---------- confetti, petals, sparks and fireworks ---------- */
  const PETAL = new Path2D('M0 1C-1 .2 -.5-1 0-.75C.5-1 1 .2 0 1z'), bits = [], sparks = [], rockets = [], drift = [...Array(calm ? 0 : scene.drift?.n || 0)].map((_, i) => ({ x: random(), y: random(), r: 4 + random() * 4, a: random() * TAU, p: random() * TAU, z: .5 + random() * .7, kind: scene.drift.kind, c: scene.drift.colours[i % scene.drift.colours.length] }));
  const fling = (kind, x, y, n, speed, colours, up = .55) => { for (let i = 0; i < n && bits.length < 260; i++) { const a = random() * TAU, v = speed * (.35 + random() * .65); bits.push({ kind, x, y, vx: cos(a) * v, vy: sin(a) * v - speed * up, a: random() * TAU, s: (random() - .5) * 11, r: 4 + random() * 4, t: 0, life: 1.6 + random() * 1.4, c: colours[i % colours.length] }); } };
  function confetti(x, y, n = 40, speed = 330) { fling('paper', x, y, n, speed * C.S, scene.colours); }
  function petals(x, y, n = 16, speed = 210, colours = scene.drift.colours) { fling('petal', x, y, n, speed * C.S, colours); }
  const spark = (x, y, vx, vy, life, w, c, gr = 60, drag = 2.2) => { if (sparks.length < 560) sparks.push({ x, y, vx, vy, t: 0, life, w, c, gr, drag }); };
  function stars(x, y, n = 12, speed = 230, colours = scene.colours) { for (let i = 0; i < n; i++) { const a = random() * TAU, v = (.4 + random() * .6) * speed * C.S; spark(x, y, cos(a) * v, sin(a) * v, .45 + random() * .4, 4, colours[i % colours.length], 110); } }
  function puff(x, y, n = 6, c = '#ffffff') { for (let i = 0; i < n; i++) bits.push({ kind: 'puff', x: x + (random() - .5) * 20, y, vx: (random() - .5) * 60, vy: -40 - random() * 50, a: 0, s: 0, r: 6 + random() * 8, t: 0, life: .7 + random() * .5, c }); }
  function firework(x, y, loud = 1, from = C.H * .8) { rockets.push({ x0: mix(x, C.W / 2, .15), y0: from, x, y, t: 0, size: min(C.W, C.H) * (.15 + random() * .05), kind: floor(random() * 3) }); M.firework(.66, loud, C.pan(x)); }
  function burst({ x, y, size, kind }) {
    const c = scene.colours, n = floor(random() * c.length), k = size * 2.35, hue = i => c[(n + i) % c.length], rays = (n, r, col, w, turn = 0) => { for (let i = 0; i < n; i++) { const a = (i + turn) / n * TAU; spark(x, y, cos(a) * r * k, sin(a) * r * k, 1.25 + random() * .35, w, col, kind === 1 ? 95 : 34); } };
    if (kind === 2) for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, r = .45 + .55 * abs(cos(a * 2.5)); spark(x, y, sin(a) * r * k, -cos(a) * r * k, 1.3 + random() * .3, 3.4, hue(i % 12 > 9 || i % 12 < 2 ? 1 : 0), 30); } else { rays(26, 1, hue(0), 3.6); rays(18, .68, hue(1), 3.4, .5); }
    rays(10, .34, hue(2), 3.8, .25);
  }
  const SHAPE = {
    petal(p, flat, k) { g2.scale(p.r * flat * k, p.r * k); g2.fill(PETAL); },
    paper(p, flat, k) { const r = p.r * k; g2.scale(1, .25 + .75 * flat); if (p.r > 7) { g2.beginPath(); g2.arc(0, 0, r * .55, 0, TAU); g2.fill(); } else g2.fillRect(-r * .55, -r * .9, r * 1.1, r * 1.8); },
    puff(p) { const u = p.t / p.life; g2.globalAlpha *= .5; g2.beginPath(); g2.arc(0, 0, p.r * (1 + u * 1.6) * C.S, 0, TAU); g2.fill(); },
  };
  function draw() {
    g2.setTransform(C.D * Q, 0, 0, C.D * Q, 0, 0); g2.globalAlpha = 1; g2.clearRect(0, 0, C.W, C.H); scene.draw?.(C, g2); const k = min(1.5, C.S);
    const one = (p, x, y, a, flat, o) => { g2.save(); g2.globalAlpha = o; g2.fillStyle = p.c; g2.translate(x, y); g2.rotate(a); SHAPE[p.kind](p, flat, k); g2.restore(); };
    if (glad > 0) for (const p of drift) one(p, ((p.x + T * .012 * p.z + sin(T * .7 + p.p) * .02) % 1.1 - .05) * C.W, ((p.y + T * .045 * p.z) % 1.1 - .05) * C.H, p.a + T * p.z, .55 + .45 * cos(T * 1.6 * p.z + p.p), glad * .9);
    for (const p of bits) one(p, p.x, p.y, p.a, .5 + .5 * abs(cos(p.t * 5 + p.a)), min(1, (p.life - p.t) * 2.5));
    g2.lineCap = 'round'; for (const s of sparks) { const u = s.t / s.life; g2.globalAlpha = min(1, (1 - u) * 2.2); g2.strokeStyle = s.c; g2.lineWidth = s.w * (1 - u * .55); g2.beginPath(); g2.moveTo(s.x - s.vx * .085, s.y - s.vy * .085); g2.lineTo(s.x + .01, s.y); g2.stroke(); } g2.globalAlpha = 1;
  }

  /* ---------- the order of events ---------- */
  function begin(byItself) {
    if (phase !== 'idle' || !card.ok) return; alone = byItself; $('tap').hidden = true; show('intro', 0); show('cue', 0); phase = 'play'; started = T; still = byItself ? WAIT - 1.1 : 0; if (!alone) M.open(); scene.begin(C);
  }
  // the greeting: the song starts and the words come in. after: seconds until the song's first note
  function greet(after = .1, colour) {
    if (phase !== 'play') return; phase = 'lit'; played = T - started; C.say(null); if (colour) bar(colour); if (!alone) M.start(after); else place(); stage.classList.add('lit'); C.to(mood, { glad: 1 }, 2);
    show('hello', 1); show('name', 1); C.later(.8, () => show('msg', 1)); C.later(1.5, () => show('sign', 1)); C.later(3, () => { $('again').hidden = false; show('hint', 1); }); C.later(17, () => { if (!alone) show('hint', 0); });
  }
  // nobody had touched the card, so it played without sound: a phone allows that only after a tap. The first tap brings the song.
  function wakeSound() { if (!alone || phase !== 'lit') return false; M.open(); M.start(.1); alone = false; place(); C.later(12, () => show('hint', 0)); return true; }
  const mood = { get glad() { return glad; }, set glad(v) { glad = v; } };
  function reset() {
    M.stop(); phase = 'idle'; glad = beat = still = 0; alone = false; C.said = null; plan.length = tweens.length = bits.length = sparks.length = rockets.length = 0; stage.classList.remove('lit'); stage.lang = document.documentElement.lang = card.lang === 'zh' ? 'zh-Hant-HK' : 'en'; stage.classList.toggle('en', card.lang !== 'zh'); bar(scene.bar);
    for (const p of parts) p.home(); $('msg').textContent = breaks(card.msg || L.msg); $('tap').setAttribute('aria-label', L.cue.replace(/\u200b/g, '')); for (const i of ['hello', 'name', 'msg', 'sign', 'hint', 'say']) show(i, 0); show('intro', 1); show('cue', card.ok); $('tap').hidden = !card.ok; $('again').hidden = true; scene.reset(C); place();
  }
  function step(dt) {
    T += dt; for (let i = plan.length - 1; i >= 0; i--) if (plan[i] && plan[i][0] <= T) plan.splice(i, 1)[0][1]();
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; if (!w) continue; w.t += dt; if (w.t < 0) continue; if (!w.from) { w.from = {}; for (const k in w.goal) w.from[k] = w.o[k]; } const u = clamp(w.t / w.secs), e = w.ease(u); for (const k in w.goal) w.o[k] = u >= 1 ? w.goal[k] : mix(w.from[k], w.goal[k], e); if (u >= 1) tweens.splice(i, 1); }
    still += dt; if (still > WAIT) { if (phase === 'idle') begin(true); else if (phase === 'play') { still = WAIT - 1.1; scene.help?.(C); } }
    for (const m of M.heard()) { beat = 1; scene.note?.(C, m); } beat *= exp(-dt * 4); scene.step(C, dt);
    for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; if ((s.t += dt) > s.life) { sparks[i] = sparks[sparks.length - 1]; sparks.pop(); continue; } const q = exp(-s.drag * dt); s.vx *= q; s.vy = s.vy * q + s.gr * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    for (let i = bits.length - 1; i >= 0; i--) { const p = bits[i]; if ((p.t += dt) > p.life) { bits.splice(i, 1); continue; } const q = exp(-2.4 * dt); p.vx = p.vx * q + sin(T * 5 + p.a) * 60 * dt; p.vy = p.vy * q + (p.kind === 'puff' ? 0 : 190 * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.s * dt; }
    for (let i = rockets.length - 1; i >= 0; i--) { const r = rockets[i]; r.t += dt; const u = min(1, r.t / .66), e = 1 - pow(1 - u, 2.2); spark(mix(r.x0, r.x, e), mix(r.y0, r.y, e), (random() - .5) * 30, 40 + random() * 30, .4, 3, scene.colours[0], 40); if (u >= 1) { rockets.splice(i, 1); burst(r); } }
  }
  let last = 0, lag = .016;
  function frame(t) { requestAnimationFrame(frame); if (!C.W) return place(); const raw = (t - last) / 1000 || .016; last = t; if (raw < .3 && T > 2) { lag = mix(lag, raw, .03); if (lag > .03 && Q > .6) { Q = Q > .9 ? .75 : .6; lag = .016; size(); } } step(min(.1, raw)); for (const p of parts) p.draw(); draw(); } // Q drops on phones that cannot keep up

  /* ---------- touch ---------- */
  const spot = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; let down = null;
  stage.addEventListener('pointerdown', e => { down = e.target.closest('#bar') ? null : [e.clientX, e.clientY]; if (!down) return; still = 0; if (phase === 'play') { if (!alone) M.open(); scene.touch?.(C, ...spot(e)); } });
  addEventListener('pointerup', e => { const d = down; down = null; if (!d || hypot(e.clientX - d[0], e.clientY - d[1]) > 12 || phase !== 'lit' || T - started < played + .25) return; if (wakeSound()) return; M.open(); scene.tap(C, ...spot(e)); });
  addEventListener('pointercancel', () => down = null);
  stage.addEventListener('click', e => { still = 0; if (!e.target.closest('#bar')) { if (phase === 'idle') begin(false); else if (alone && phase === 'play') { alone = false; M.open(); } } if (M.state() !== 'none') M.sleep(false); });
  $('again').addEventListener('click', () => { reset(); begin(false); });
  let quiet = false; $('mute').addEventListener('click', () => { quiet = !quiet; $('mute').setAttribute('aria-pressed', quiet); M.mute(quiet); });
  document.addEventListener('visibilitychange', () => M.sleep(document.hidden));

  /* ---------- start ---------- */
  /* Fit again whenever the screen or the lettering changes: Safari's bars slide, phones turn, fonts arrive late. */
  let wait; const refit = () => { clearTimeout(wait); wait = setTimeout(place, 60); };
  const letters = () => Promise.all(scene.fonts.map(([font, text]) => document.fonts.load(font, typeof text === 'function' ? text(card, L) : text))).then(refit, () => {});
  scene.make(C); addEventListener('hashchange', () => { card = readCard(); L = TXT[card.lang]; reset(); letters(); });
  new ResizeObserver(() => { if (stage.clientWidth !== C.W || stage.clientHeight !== C.H) refit(); }).observe(stage);
  const lettering = new ResizeObserver(() => { for (const [el, w] of fitted) for (const s of el.children) if (s.offsetWidth > w + 1) return refit(); }); for (const i of ['intro', 'hello', 'name', 'msg', 'sign', 'cue', 'hint']) lettering.observe($(i));
  document.fonts.addEventListener?.('loadingdone', refit);
  reset(); letters(); addEventListener('load', () => { letters(); refit(); }); requestAnimationFrame(frame);
  /* for the tests */
  window.card = { state: () => ({ kind: 'birthday', phase, T, W: C.W, H: C.H, wide: C.wide, still, alone, played, sparks: sparks.length, bits: bits.length, progress: scene.progress?.(C) ?? (phase === 'idle' ? 0 : phase === 'play' ? .5 : 1), sound: M.state(), playing: M.playing(), time: M.now(), ...scene.state?.(C) }) };
}
