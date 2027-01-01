// Two cards use this: three sheep asleep at dusk. Wake them, play a very short game (games.js), and the sun comes up over the new year.
import { TXT } from './words.js';
import * as M from './music.js';
import * as GAMES from './games.js';
import { readCard } from '/shared/link.js';

const $ = i => document.getElementById(i), TAU = Math.PI * 2, { sin, cos, min, max, abs, pow, exp, round, floor, hypot, random } = Math;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const PLAY = GAMES[document.documentElement.dataset.game], WOOL = PLAY === GAMES.wool; // the game before the greeting: each card's index.html names its own
const RISE = calm ? 2 : 4, DAWN = RISE * M.BEAT; // beats and seconds that the sunrise takes

let card = readCard(), L = TXT[card.lang];
const stage = $('stage'), fx = $('fx'), words = $('words'), nameEl = $('name'), helloEl = $('hello'), big = $('big'), wool = $('wool'), sunEl = $('sun');
const pic = (src, cls = '') => { const i = new Image(); i.src = '/chinese-new-year/' + src + '.svg'; i.alt = ''; i.className = cls; i.draggable = false; return i; };
const thing = (cls, ...inside) => { const d = document.createElement('div'); d.className = 'thing ' + cls; d.append(...inside); $('things').append(d); return d; };
let game = null, lit = null; // the game being played, and the sheep that glows

/* ---------- the things on the stage ---------- */
// sheep: 0 left, 1 right, 2 in front. up = height above the ground, v = speed, hit = squash
const sheep = [0, 1, 2].map(i => ({ i, shade: thing('shade'), el: thing('sheep', pic('sheep-asleep', 'down'), pic('sheep', 'up')), up: 0, v: 0, hit: 0, roll: 0, spin: 0, awake: false, taps: 0, zoom: 1, ox: 0, shake: 0, dash: null }));
const lanterns = [0, 1, 2].map(i => { const word = document.createElement('b'), paper = document.createElement('em'); return { i, el: thing('lantern', document.createElement('i'), pic('lantern'), word, paper), word, paper, sw: 0, v: 0, lit: false, until: 0 }; });
const flowers = [...Array(8)].map((_, i) => ({ i, el: thing('flower', pic('blossom')), size: 1, back: 0, bump: 0, turn: i * 31 }));
let told = 0; // how many blessings have been shown

/* ---------- layout ---------- */
let midX = 0, wordsEnd = 0, W = 0, H = 0, D = 1, Q = 1, wide = false, LV = 1, SV = 1, B = 0, low = 0, room = 0, sun = { x: 0, y: 0, r: 1, from: 0 }, painted = '';
const Y = y => B - (760 - y) * LV; // from the height on the drawing (402 by 760) to the height on this screen
const spans = (el, ls) => { if ([...el.children].map(x => x.textContent).join('\n') !== ls.join('\n')) el.replaceChildren(...ls.map(s => { const x = document.createElement('span'); x.textContent = s; return x; })); };
/* Sizes come from the letters as they stand on the page, never from a guess: the lettering may still be loading. */
const widest = el => { el.style.fontSize = '100px'; return max(1, ...[...el.children].map(x => x.offsetWidth)) / 100; };
function twoLines(s) {
  const ch = [...s], mid = ch.length / 2; let best = -1, d = 1e9;
  ch.forEach((c, i) => { if (/[\s、，,&＆及同和]/.test(c) && i && i < ch.length - 1 && abs(i + .5 - mid) < d) { d = abs(i + .5 - mid); best = i; } });
  if (best < 0 && /[\u3000-\u9fff]/.test(s) && ch.length > 5) best = Math.ceil(mid) - 1;
  return best > 0 ? [ch.slice(0, best + 1).join('').trim(), ch.slice(best + 1).join('').trim()] : [s];
}
// one line if that stays large enough, otherwise two; returns the widest line at 1px
function lay(el, text, width, enough) { spans(el, [text]); let one = widest(el); if (width / one < enough && twoLines(text)[1]) { spans(el, twoLines(text)); one = widest(el); } return one; }
const put = (el, x, y, w, h) => { const s = el.style; s.width = w + 'px'; s.height = h + 'px'; el.at = [x, y]; };

function place() {
  const sf = getComputedStyle($('safe')), [st, sr, sb, sl] = ['Top', 'Right', 'Bottom', 'Left'].map(x => parseFloat(sf['padding' + x]) || 0), w = words.style;
  W = stage.clientWidth; H = stage.clientHeight; D = min(window.devicePixelRatio || 1, 2); wide = W / H > 1.15;
  let top, left, cx, feet, size;
  if (wide) {
    B = H; LV = H * .31 / 276; SV = clamp(min(H / 470, W * .5 / 430), .45, 2.4); cx = W * .735; top = st + max(8, H * .03); left = max(W * .05, sl + 14); room = W * .46 - left;
    feet = [[cx - 118 * SV, H * .835], [cx + 116 * SV, H * .82], [cx - 12 * SV, H * .93 - sb * .55]]; low = H - 268 * LV;
    sun = { x: cx, y: H * .43, r: H * .21 }; size = min(W * .1, H * .24, 150);
    [[W * .53, .6, 46], [W * .945 - sr * .4, .64, 54], [W * .6, .4, 30]].forEach(([x, k, y], i) => Object.assign(lanterns[i], { k: k * max(SV, .8), day: [x, st + y * max(SV, .8) + 4], night: [x, st + y * max(SV, .8) + 4] }));
  } else {
    B = H - sb * .7; LV = SV = clamp(min(W / 402 * 1.06, H / 760), .6, 1.9); cx = W / 2; top = st + max(12, H * .022); left = max(14, sl + 12, sr + 12); room = W - left * 2;
    feet = [[W * .195, Y(608)], [W * .79, Y(600)], [W * .465, Y(684)]]; low = Y(600) - 164 * .8 * SV - 16 * SV;
    sun = { x: cx, y: Y(462), r: 98 * SV }; size = min(W * .24, H * .125, 150);
    const k = min(SV, W / 402);
    [[40, 58, 48, 98, .64, .74], [362, 64, 352, 122, .68, .88], [300, -110, 296, 58, .5, .5]].forEach(([x, y, x0, y0, dk, nk], i) => Object.assign(lanterns[i], { k: nk * k, dk: dk / nk, day: [W * x / 402, st + y * k], night: [W * x0 / 402, st + y0 * k] }));
  }
  midX = cx; sun.from = Y(486) + sun.r * 1.05;
  sheep.forEach((s, i) => { s.k = (i === 2 ? 1.06 : .8) * SV; s.flip = i === 1 ? -1 : 1; [s.x, s.foot] = feet[i]; s.Z = i === 2 && WOOL ? 1.55 : 1; put(s.el, s.x - 105 * s.k * s.Z, s.foot - 164 * s.k * s.Z, 230 * s.k * s.Z, 164 * s.k * s.Z); put(s.shade, s.x - 58 * s.k, s.foot - 9 * s.k, 124 * s.k, 15 * s.k); });
  lanterns.forEach(l => { put(l.el, 0, 0, 92 * l.k, 120 * l.k); l.el.firstChild.style.height = l.night[1] + 'px'; l.word.style.fontSize = 47 * l.k + 'px'; });
  const beds = wide ? [[.1, .785, 11], [.2, .77, 10], [.315, .785, 12], [.415, .77, 10], [.485, .9, 13], [.545, .965, 11], [.865, .94, 13], [.965, .76, 10]].map(([x, y, r]) => [W * x, H * y, r * max(SV, .9)])
    : [[24, 606, 12], [58, 654, 15], [26, 676, 13], [338, 650, 15], [380, 612, 12], [376, 678, 14], [306, 688, 12], [100, 690, 12]].map(([x, y, r]) => [W * x / 402, Y(y), r * LV]);
  flowers.forEach((f, i) => { const [x, y, r] = beds[i]; f.x = x; f.y = y; f.r = r; put(f.el, x - r * 1.1, y - r * 1.1, r * 2.2, r * 2.2); });
  Object.assign(sunEl.style, { width: sun.r * 2 + 'px', height: sun.r * 2 + 'px' });

  /* the words: title, name on its cloud of wool, message, sender */
  w.left = left + 'px'; w.width = room + 'px'; w.top = top + 'px';
  const gap = wide ? room : min(room, lanterns[1].day[0] - lanterns[0].day[0] - 92 * lanterns[1].k * .8 - 30), hs = min(wide ? H * .125 : H * .062, W * .125, 84);
  const h1 = lay(helloEl, L.hello, gap, hs * .62), r0 = clamp(size * .2, 9, 26), n1 = lay(nameEl, card.to || L.hello, room - r0 * 3.4, size * .6);
  let end = 0;
  for (const k of [1, .92, .85, .78, .7, .62, .55, .48, .4, .32, .25]) {
    const r = r0 * mix(1, k, .8); w.setProperty('--k', k); helloEl.style.fontSize = min(hs * mix(1, k, .7), gap / h1) + 'px'; nameEl.style.fontSize = min(size * k, (room - r * 3.4) / n1) + 'px';
    big.style.padding = `${r * 1.35}px ${r * 1.65}px ${r * 1.05}px`; big.style.margin = `${r * .2}px auto ${r * .35}px`; big.r = r; end = words.offsetTop + words.offsetHeight; if (end <= low - 4) break;
  }
  if (wide) w.top = max(top, (low + top - words.offsetHeight) / 2) + 'px';
  else w.top = top + clamp((low - end) * .16, 0, H * .035) + 'px';
  cloud(); wordsEnd = words.offsetTop + words.offsetHeight;
  { const y0 = wide ? top : WOOL ? words.offsetTop + big.offsetTop + big.offsetHeight + 8 : top, y1 = wide ? low : WOOL ? Y(684) - 164 * 1.06 * 1.55 * SV : Y(190), gx = wide || WOOL ? room : gap, q = $('say').style; q.left = left + (room - gx) / 2 + 'px'; q.width = gx + 'px'; let px = clamp(W * (wide ? .036 : .072), 24, 40); $('say').style.whiteSpace = card.lang === 'zh' ? 'nowrap' : ''; do q.fontSize = px + 'px'; while (($('say').offsetHeight > y1 - y0 || $('say').scrollWidth > gx + 1) && (px -= 1) > 17);/* one line of Chinese stays one line */ q.top = wide ? (WOOL ? y1 - $('say').offsetHeight : (y0 + y1 - $('say').offsetHeight) / 2) + 'px' : y0 + max(0, (y1 - y0 - $('say').offsetHeight) * .4) + 'px'; }

  /* before the sheep wake */
  const b = $('before').style, it = $('intro').style, t0 = wide ? top : lanterns[1].night[1] + 82 * lanterns[1].k, t1 = wide ? low : Y(466);
  b.left = left + 'px'; b.width = room + 'px'; it.fontSize = ''; const bh = () => $('before').offsetHeight;
  for (let px = parseFloat(getComputedStyle($('intro')).fontSize); bh() > t1 - t0 && px > 16; px -= 1.5) it.fontSize = px + 'px';
  b.top = t0 + max(0, (t1 - t0 - bh()) * (wide ? .5 : .4)) + 'px';
  const s = sheep[2], t = $('tap').style, R = 92 * s.k; t.width = t.height = R * 2 + 'px'; t.left = s.x + 10 * s.k - R + 'px'; t.top = s.foot - 74 * s.k - R + 'px';
  const ht = $('hint').style; if (wide) { ht.left = left + 56 + 'px'; ht.width = room - 56 + 'px'; ht.bottom = max(8, sb) + 'px'; } else { ht.left = max(72, sl + 64) + 'px'; ht.width = W - 2 * max(72, sl + 64) + 'px'; ht.bottom = max(16, sb + 6) + 'px'; }
  const now = [W, H, D, B, LV].join(); if (now !== painted) { painted = now; paint(); } sizeFx();
}
const sizeFx = () => { const w = round(W * D * Q), h = round(H * D * Q); if (fx.width !== w || fx.height !== h) { fx.width = w; fx.height = h; } };

function cloud() { // a cloud of wool around the name, whatever its length
  const w = big.offsetWidth, h = big.offsetHeight, r = big.r, a = w / 2 - r, b = h / 2 - r, pts = [], N = 400, P = i => { const t = i / N * TAU, c = cos(t), s = sin(t), q = pow(pow(abs(c), 3) + pow(abs(s), 3), -1 / 3); return [w / 2 + a * c * q, h / 2 + b * s * q]; };
  let len = 0; for (let i = 0; i < N; i++) len += hypot(P(i + 1)[0] - P(i)[0], P(i + 1)[1] - P(i)[1]);
  const count = max(10, round(len / (r * 1.28) / 2) * 2), step = len / count; let go = 0; for (let i = 0; i < N && pts.length < count; i++) { if (go <= 0) { pts.push(P(i)); go += step; } go -= hypot(P(i + 1)[0] - P(i)[0], P(i + 1)[1] - P(i)[1]); }
  const puff = (dx, dy, c, o = 1) => `<g fill="${c}" opacity="${o}">` + pts.map(([x, y], i) => `<circle cx="${(x + dx).toFixed(1)}" cy="${(y + dy).toFixed(1)}" r="${(r * (i % 2 ? .84 : 1)).toFixed(1)}"/>`).join('') + '</g>';
  const inner = `<path d="M${pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}z" fill="#fffaf0"/>`, q = r * .42;
  const curl = (x, y) => `<path d="M${x - q} ${y}a${q} ${q} 0 1 1 ${q} ${q}a${q * .55} ${q * .55} 0 1 1 ${q * .1} ${-q * 1.05}" fill="none" stroke="#ecc9b8" stroke-width="${q * .3}" stroke-linecap="round"/>`;
  wool.setAttribute('viewBox', `0 0 ${w} ${h}`); Object.assign(wool.style, { left: 0, top: 0, width: w + 'px', height: h + 'px' });
  wool.innerHTML = puff(r * .05, r * .42, '#c9452f', .4) + puff(r * .05, r * .22, '#f0cdb8') + puff(0, 0, '#fffaf0') + inner + curl(r * 1.1, h * .42) + curl(w - r * 1.05, h * .6) + curl(r * 1.9, h - r * .8) + curl(w - r * 1.9, r * .95);
}

/* ---------- the painted scene, once at dusk and once in the morning ---------- */
const HILLS = ['M-9 524L0 520C60 470 120 500 190 484S330 440 402 486L411 490V1200H-9z', 'M-9 596L0 590C70 540 130 556 201 552S340 536 402 574L411 580V1200H-9z', 'M-9 688L0 684C90 636 170 652 240 660S350 664 402 640L411 636V1200H-9z'].map(d => new Path2D(d));
function paint() {
  const open = id => { const c = $(id); c.width = round(W * D); c.height = round(H * D); const g = c.getContext('2d'); g.scale(D, D); return g; };
  const down = (g, y0, y1, ...s) => { const l = g.createLinearGradient(0, y0, 0, y1); s.forEach(([o, c]) => l.addColorStop(o, c)); return l; };
  let g = open('sky0'); g.fillStyle = down(g, 0, H, [0, '#3c1130'], [.55, '#8c2b45'], [1, '#e2705a']); g.fillRect(0, 0, W, H);
  const R = seeded(2); for (let i = 0, n = wide ? 110 : 70; i < n; i++) { g.globalAlpha = .4 + .6 * R(); g.fillStyle = '#ffe2cf'; g.beginPath(); g.arc(R() * W, pow(R(), 1.2) * Y(440), .7 + R() * 1.1, 0, TAU); g.fill(); } g.globalAlpha = 1;
  const r = g.createRadialGradient(sun.x, Y(520), 4, sun.x, Y(520), 170 * SV); r.addColorStop(0, '#ffb07a'); r.addColorStop(.4, '#ff9a5f88'); r.addColorStop(1, '#ff9a5f00'); g.fillStyle = r; g.fillRect(0, 0, W, H);
  g = open('sky1'); g.fillStyle = down(g, 0, H, [0, '#f2604d'], [.5, '#ff9a5f'], [1, '#ffd98f']); g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffe9b8'; g.globalAlpha = .22; const far = hypot(W, H) * 1.1; for (let a = 0; a < 30; a++) { const q = a * TAU / 30; g.beginPath(); g.moveTo(sun.x, sun.y); g.lineTo(sun.x + cos(q) * far, sun.y + sin(q) * far); g.lineTo(sun.x + cos(q + TAU / 60) * far, sun.y + sin(q + TAU / 60) * far); g.fill(); } g.globalAlpha = 1;
  const roofs = wide ? [[196, 503, 1], [221, 497, .8], [381, 482, .9]] : [[54, 506, 1], [104, 496, .8], [330, 470, .9], [376, 484, .75]];
  const tufts = [[40, 650], [150, 636], [372, 604], [330, 700], [250, 640], [200, 716], [84, 728], [290, 606], [120, 600]];
  for (const [id, hills, wall, roof, window, grass] of [['land0', ['#7a2742', '#5b1c3a', '#431330'], '#4a1733', '#2f0d24', '#ffc46b', '#7c2b4c'], ['land1', ['#3f9a84', '#2b7f6c', '#1d6a5b'], '#fff1df', '#b5301f', '#ffb13d', '#57b598']]) {
    g = open(id); HILLS.forEach((p, i) => { g.save(); g.transform(W / 402, 0, 0, LV, 0, B - 760 * LV); g.fillStyle = hills[i]; g.fill(p); g.restore();
      if (!i) for (const [x, y, k] of roofs) { g.save(); g.translate(W * x / 402, Y(y)); g.scale(k * (wide ? SV : LV), k * (wide ? SV : LV)); g.fillStyle = wall; g.fillRect(-20, -16, 40, 26); g.fillStyle = roof; g.fill(new Path2D('M-32-12C-20-16-12-26 0-30C12-26 20-16 32-12L26-10H-26z')); g.fillStyle = window; g.fillRect(-9, -9, 6, 8); g.fillRect(4, -9, 6, 8); g.restore(); } });
    g.strokeStyle = grass; g.lineWidth = 2.5 * (wide ? SV : LV); g.lineCap = 'round'; for (const [x, y] of tufts) { g.save(); g.translate(W * x / 402, Y(y)); const k = wide ? SV : LV; g.scale(k, k); g.lineWidth = 2.5; g.stroke(new Path2D('M0 0q-3-9-8-12M0 0q0-10 1-15M0 0q4-8 9-11')); g.restore(); }
  }
}

/* ---------- petals, sparks and fireworks ---------- */
const g2 = fx.getContext('2d'), PETAL = new Path2D('M0 1C-1 .2 -.5-1 0-.75C.5-1 1 .2 0 1z');
const CREAM = '#fffaf0', GOLD = '#ffe08a', WINE = '#8a1420', JADE = '#0f5a4e', PINK = '#ffc2c4', RED = '#d9281c', SETS = [[CREAM, GOLD, WINE], [GOLD, CREAM, JADE], [PINK, CREAM, WINE], [CREAM, JADE, GOLD]];
const sparks = [], petals = [], rockets = [], plan = [], drift = [...Array(calm ? 0 : 18)].map((_, i) => ({ x: random(), y: random(), r: 4 + random() * 4, a: random() * TAU, p: random() * TAU, z: .5 + random() * .7, c: [PINK, CREAM, RED, GOLD][i % 4] }));
let phase = 'idle', T = 0, ft = 0, day = 0, beat = 0, bounce = 0;
const later = (s, f) => plan.push([T + s, f]);
const spark = (x, y, vx, vy, life, w, c, gr = 60, drag = 2.2) => { if (sparks.length < 620) sparks.push({ x, y, vx, vy, t: 0, life, w, c, gr, drag }); };
const scatter = (x, y, n, speed, colours) => { for (let i = 0; i < n; i++) { const a = random() * TAU, v = speed * (.35 + random() * .65); petals.push({ x, y, vx: cos(a) * v, vy: sin(a) * v - speed * .5, a: random() * TAU, s: (random() - .5) * 9, r: 4 + random() * 4.5, t: 0, life: 1.5 + random() * 1.1, c: colours[i % colours.length] }); } };
function burst(x, y, size, kind) {
  const c = SETS[floor(random() * SETS.length)], k = size * 2.35;
  const rays = (n, r, col, w, turn = 0) => { for (let i = 0; i < n; i++) { const a = (i + turn) / n * TAU; spark(x, y, cos(a) * r * k, sin(a) * r * k, 1.25 + random() * .35, w, col, kind === 1 ? 95 : 34); } };
  if (kind === 2) for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, r = .45 + .55 * abs(cos(a * 2.5)); spark(x, y, sin(a) * r * k, -cos(a) * r * k, 1.3 + random() * .3, 3.4, i % 12 > 9 || i % 12 < 2 ? c[1] : c[0], 30); } // a blossom
  else { rays(26, 1, c[0], 3.6); rays(18, .68, c[1], 3.4, .5); }
  rays(10, .34, c[2], 3.8, .25); spark(x, y, 0, 0, .28, size * .5, CREAM, 0, 0);
}
function firework(x, y, loud = 1) { const d = .66; rockets.push({ x0: mix(x, sun.x, .15), y0: Y(500), x, y, t: 0, d, kind: floor(random() * 3), size: min(W, H) * (.15 + random() * .05) * (loud < 1 ? .85 : 1) }); M.firework(d, loud, clamp(x / W * 2 - 1, -.8, .8)); }

/* ---------- the show ---------- */
const breaks = s => s.replace(/[，。、！？；：]/g, '$&\u200b'); // Chinese lines may break after a comma, never inside a phrase
const show = (i, on) => $(i).classList.toggle('off', !on), panOf = x => clamp(x / W * 2 - 1, -.7, .7), bar = c => document.querySelector('meta[name=theme-color]').content = c;
function jump(s, v = 1) { s.v = sqrtJump(s, v); s.up = max(s.up, .01); s.spin = 0; }
const sqrtJump = (s, v) => Math.sqrt(2 * 900 * SV * 92 * s.k * v); // speed for a jump of about one sheep
function wake(s, v) { if (s.awake) return; s.awake = true; s.el.classList.add('awake'); if (!calm) jump(s, v); }
function begin() {
  if (phase !== 'idle' || !card.ok) return; $('tap').hidden = true; $('before').style.opacity = 0;
  phase = 'game'; ft = 0; M.beatOn(); game = PLAY(stageFor()); say(L[game.say]); place(); game.begin();
}
// the game is over, however it went: the sun comes up and the greeting follows
function win() {
  if (phase !== 'game') return; phase = 'rise'; ft = 0; played = T - started; say(null); glowOn(null); M.start(RISE); stage.classList.add('sunny'); bar('#f2604d'); later(.25, () => wake(sheep[1], .5)); later(.6, () => wake(sheep[0], .5));
}
let started = 0, played = 0;
const say = lines => { show('say', !!lines); if (lines) $('say').replaceChildren(...lines.map(t => { const x = document.createElement('span'); x.textContent = breaks(t); return x; })); };
const glowOn = s => { lit = s; $('glow').hidden = !s; };
// what a game may use
function stageFor() {
  started = T;
  return { M, sheep, words, big, pic, calm, later, wake, win, say, glow: glowOn, stars, get SV() { return SV; }, get W() { return W; }, get H() { return H; }, get wide() { return wide; }, get cx() { return midX; }, get end() { return wordsEnd; }, Y,
    thing(cls, where, ...inside) { const d = thing(cls, ...inside); if (where === 'back') $('behind').append(d); return d; }, hop: (s, v) => { if (!calm) jump(s, v); },
    move(el, x, y, w, h, ax, ay, rest = '') { const s = el.style; s.width = w + 'px'; s.height = h + 'px'; s.transformOrigin = `${ax * 100}% ${ay * 100}%`; s.transform = `translate(${(x - w * ax).toFixed(1)}px,${(y - h * ay).toFixed(1)}px) ${rest}`; },
    sheepAt: (x, y) => sheep.slice().reverse().find(s => hypot((x - s.x - 6 * s.k * s.flip) / (100 * s.k), (y - s.foot + 78 * s.k) / (90 * s.k)) < 1),
    bang(x, y) { for (let i = 0; i < 9; i++) { const a = random() * TAU, v = (90 + random() * 190) * SV; spark(x, y, cos(a) * v, sin(a) * v, .35 + random() * .25, 4, [GOLD, CREAM, RED][i % 3], 60); } },
    nameIn(on) { big.classList.add('woolly'); wool.style.transition = on ? 'none' : ''; if (on) show('name', 1); }, nameOut() { wool.style.transform = ''; wool.style.transition = ''; show('name', 1); },
    cloudAt(u, gust) { wool.style.transition = 'none'; wool.style.transform = `scale(${(u ? mix(.22, 1, pow(u, .7)) + gust * .05 : 0).toFixed(3)})`; },
    hand(g, x, y, k) { g.save(); g.translate(x, y); g.scale(k, k); g.rotate(-.35); g.fillStyle = '#fbd0b4'; g.strokeStyle = '#8a1420'; g.lineWidth = 3; g.lineJoin = 'round'; const p = new Path2D('M-8 2C-8-9 8-9 8 2V28C12 22 22 24 22 32C27 29 34 32 34 39C39 37 45 41 44 48C44 70 36 84 14 84C-6 84-12 74-24 54C-30 44-18 38-8 50z'); g.fill(p); g.stroke(p); g.restore(); } };
}
function stars(x, y, n) { for (let i = 0; i < n; i++) { const a = random() * TAU, v = (110 + random() * 260) * SV; spark(x, y, cos(a) * v, sin(a) * v, .45 + random() * .4, 4.5, [GOLD, CREAM, RED][i % 3], 120); } }
function arrive() {
  phase = 'lit'; M.crackers(0, .2);
  if (!calm) { firework(W * (wide ? .62 : .2), H * (wide ? .25 : .46), .4); later(.45, () => firework(W * (wide ? .88 : .82), H * (wide ? .22 : .5), .4)); scatter(sun.x, sun.y, 40, 330, [PINK, CREAM, RED, GOLD]); }
  show('hello', 1); later(1, () => show('msg', 1)); later(1.8, () => show('sign', 1));
  later(3.2, () => { $('again').hidden = false; show('hint', 1); }); later(17, () => show('hint', 0));
  let n = 0; const more = () => { if (calm || n++ > 14) return; firework(W * (wide ? mix(.55, .95, random()) : random() < .5 ? mix(.08, .24, random()) : mix(.76, .92, random())), wide ? H * mix(.12, .4, random()) : mix(low * .8, low, random()), .2); later(8 + random() * 7, more); }; later(9, more);
}
function reset() {
  M.stop(); game?.end(); game = null; say(null); glowOn(null); wool.style.transform = wool.style.transition = ''; phase = 'idle'; ft = day = beat = bounce = aside = 0; told = 0; plan.length = sparks.length = petals.length = rockets.length = 0; document.documentElement.lang = card.lang === 'zh' ? 'zh-Hant-HK' : 'en'; words.lang = card.lang === 'zh' ? 'zh-Hant-HK' : 'en'; bar('#3c1130');
  for (const s of sheep) { Object.assign(s, { up: 0, v: 0, hit: 0, roll: 0, spin: 0, awake: false, taps: 0 }); s.el.classList.remove('awake'); }
  for (const l of lanterns) { l.lit = false; l.until = 0; l.el.classList.remove('lit', 'told'); } for (const f of flowers) { f.size = 1; f.back = 0; }
  $('intro').textContent = breaks(card.ok ? L.intro(card.to, card.from) : L.lost); $('cue').textContent = card.ok ? L.tap : ''; $('tap').setAttribute('aria-label', L.tap); $('msg').textContent = breaks(card.msg || L.msg); $('sign').textContent = L.sign(card.from); $('hint').textContent = breaks(L.hint);
  stage.classList.remove('sunny'); big.classList.remove('woolly'); for (const i of ['hello', 'name', 'msg', 'sign', 'hint']) show(i, 0); $('before').style.opacity = 1; $('tap').hidden = !card.ok; $('again').hidden = true; place();
}

function step(dt) {
  T += dt; for (let i = plan.length - 1; i >= 0; i--) if (plan[i][0] <= T) plan.splice(i, 1)[0][1]();
  if (phase === 'rise') { ft += dt; day = max(day, mix(.55, 1, smooth(0, 1, ft / DAWN))); if (ft >= DAWN) arrive(); }
  else if (phase === 'game') day += (game.progress() * .55 - day) * min(1, dt * 3); else if (phase === 'lit') day = 1;
  game?.step(dt, phase);
  for (const m of M.heard()) { beat = 1; const f = flowers[m % flowers.length]; f.bump = 1; } // the flowers nod to the tune
  beat *= exp(-dt * 4); bounce *= exp(-dt * 3);
  for (const s of sheep) {
    if (s.up > 0 || s.v > 0) { s.v -= 900 * SV * dt; s.up += s.v * dt; s.roll += s.spin * dt; if (s.up <= 0) { s.up = s.v = s.roll = s.spin = 0; s.hit = 1; M.landed(panOf(s.x)); if (phase === 'lit') scatter(s.x, s.foot, 5, 70, [PINK, CREAM]); } }
    s.hit *= exp(-dt * 8);
  }
  for (const l of lanterns) { l.v += (-26 * l.sw - 1.5 * l.v) * dt; l.sw += l.v * dt; if (l.until && T > l.until) { l.until = 0; l.el.classList.remove('told'); } }
  for (const f of flowers) { f.bump *= exp(-dt * 5); if (f.back && T > f.back) { f.size = min(1, f.size + dt * 2.2); if (f.size >= 1) f.back = 0; } }
  for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; if ((s.t += dt) > s.life) { sparks[i] = sparks[sparks.length - 1]; sparks.pop(); continue; } const q = exp(-s.drag * dt); s.vx *= q; s.vy = s.vy * q + s.gr * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
  for (let i = petals.length - 1; i >= 0; i--) { const p = petals[i]; if ((p.t += dt) > p.life) { petals.splice(i, 1); continue; } const q = exp(-2.4 * dt); p.vx = p.vx * q + sin(T * 5 + p.a) * 60 * dt; p.vy = p.vy * q + 190 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.s * dt; }
  for (let i = rockets.length - 1; i >= 0; i--) { const r = rockets[i]; r.t += dt; const u = min(1, r.t / r.d), e = 1 - pow(1 - u, 2.2), x = mix(r.x0, r.x, e), y = mix(r.y0, r.y, e); spark(x, y, (random() - .5) * 30, 40 + random() * 30, .4, 3, CREAM, 40); if (u >= 1) { rockets.splice(i, 1); burst(r.x, r.y, r.size, r.kind); } }
}

let shown = -1, aside = 0;
const move = (el, x = 0, y = 0, rest = '') => { el.style.transform = `translate(${(el.at[0] + x).toFixed(1)}px,${(el.at[1] + y).toFixed(1)}px) ${rest}`; };
function scene() {
  const b = M.beat(), song = phase === 'lit' && b !== null && !calm, sy = mix(sun.from, sun.y, day), ss = mix(.9, 1, day) * (1 + .025 * beat + .12 * bounce);
  if (shown !== day) { shown = day; $('sky1').style.opacity = $('land1').style.opacity = smooth(0, .9, day); }
  sunEl.style.transform = `translate(${(sun.x - sun.r).toFixed(1)}px,${(sy - sun.r).toFixed(1)}px) scale(${ss.toFixed(3)})`; sun.now = sy;
  for (const s of sheep) { // asleep they breathe; awake they hop in turn to the music
    let up = s.up, sx = 1, k = 1;
    if (!s.awake) { const q = calm ? 0 : sin(T * 1.5 + s.i * 1.9); k = 1 + .02 * q; sx = 1 - .008 * q; }
    else if (up > 0) { const q = clamp(abs(s.v) / (700 * SV)); k = 1 + .09 * q; sx = 1 - .06 * q; }
    else { if (song) { const h = (b + [0, .5, 1][s.i]) % 2; if (h < 1) up = sin(h * Math.PI) * 13 * s.k; else { const q = exp(-(h - 1) * 9); k -= .07 * q; sx += .05 * q; } } k -= .16 * s.hit; sx += .1 * s.hit; }
    s.now = up; const z = s.zoom / s.Z, [hx, hy, turn] = s.dash || [0, 0, 0]; move(s.el, s.ox + s.shake + hx, hy - up, (turn ? `rotate(${turn.toFixed(1)}deg) ` : '') + `scale(${(sx * s.flip * z).toFixed(3)},${(k * z).toFixed(3)})` + (s.roll ? ` translate(0,${(-82 * s.k).toFixed(1)}px) rotate(${s.roll.toFixed(1)}deg) translate(0,${(82 * s.k).toFixed(1)}px)` : ''));
    const d = 1 - .5 * clamp(up / (110 * s.k)); move(s.shade, s.ox, 0, `scale(${(d * s.zoom * (s.dash ? .7 : 1)).toFixed(3)})`);
  }
  if (lit) { const r = 100 * lit.k * (1 + .07 * sin(T * 6)), g = $('glow').style; g.width = g.height = r * 2 + 'px'; g.transform = `translate(${(lit.x + 8 * lit.k * lit.flip - r).toFixed(1)}px,${(lit.foot - 76 * lit.k - r).toFixed(1)}px)`; }
  aside += ((game || day ? 1 : 0) - aside) * .06; // the lanterns make room for the words of a game
  for (const l of lanterns) { const d = max(day, aside), x = mix(l.night[0], l.day[0], d), y = mix(l.night[1], l.day[1], d), k = mix(1, l.dk || 1, d), a = (calm ? 0 : sin(T * .9 + l.i * 2) * 2.4) + l.sw * 57; l.x = x; l.y = y; l.now = k * l.k; l.el.style.transform = `translate(${(x - 46 * l.k).toFixed(1)}px,${(y - 40 * l.k * k).toFixed(1)}px) scale(${k.toFixed(3)}) rotate(${a.toFixed(2)}deg)`; l.el.style.transformOrigin = '50% 0'; }
  for (const f of flowers) move(f.el, 0, -f.bump * 5, `scale(${(f.size * (1 + .22 * f.bump)).toFixed(3)}) rotate(${(f.turn + (calm ? 0 : sin(T * 1.1 + f.i) * 6)).toFixed(1)}deg)`);

  g2.setTransform(D * Q, 0, 0, D * Q, 0, 0); g2.clearRect(0, 0, W, H);
  if (phase === 'idle' && card.ok) { const s = sheep[2]; g2.fillStyle = '#ffd9b0'; for (let i = 0; i < 3; i++) { const u = calm ? (i + 1) / 3.6 : (T * .28 + i / 3) % 1; g2.globalAlpha = sin(u * Math.PI); g2.font = `italic 900 ${mix(17, 42, u) * s.k}px Oleo,"Serif HK",serif`; g2.fillText('z', s.x + (u * 44 + (calm ? 0 : sin(u * 7) * 6)) * s.k, s.foot - (132 + u * 74) * s.k); } }
  const leaf = (p, x, y, r, a, flat, o) => { g2.save(); g2.globalAlpha = o; g2.translate(x, y); g2.rotate(a); g2.scale(r * flat, r); g2.fillStyle = p.c; g2.fill(PETAL); g2.restore(); };
  if (day > 0) for (const p of drift) leaf(p, ((p.x + T * .012 * p.z + sin(T * .7 + p.p) * .02) % 1.1 - .05) * W, ((p.y + T * .045 * p.z) % 1.1 - .05) * H, p.r * min(1.5, SV), p.a + T * p.z, .55 + .45 * cos(T * 1.6 * p.z + p.p), day * .95);
  for (const p of petals) leaf(p, p.x, p.y, p.r * min(1.5, SV), p.a, .5 + .5 * abs(cos(p.t * 5 + p.a)), min(1, (p.life - p.t) * 2.5));
  game?.draw(g2);
  g2.lineCap = 'round'; for (const s of sparks) { const u = s.t / s.life; g2.globalAlpha = min(1, (1 - u) * 2.2); g2.strokeStyle = s.c; g2.lineWidth = s.w * (1 - u * .55); const l = s.gr ? .085 : 0; g2.beginPath(); g2.moveTo(s.x - s.vx * l, s.y - s.vy * l); g2.lineTo(s.x + .01, s.y); g2.stroke(); } g2.globalAlpha = 1;
}
let last = 0, lag = .016;
function frame(t) { requestAnimationFrame(frame); const raw = (t - last) / 1000 || .016, dt = min(.1, raw); last = t; if (raw < .3 && T > 2) { lag = mix(lag, raw, .03); if (lag > .03 && Q > .6) { Q = Q > .9 ? .75 : .6; lag = .016; sizeFx(); } } step(dt); scene(); } // Q drops on phones that cannot keep up

/* ---------- touch ---------- */
function light(l) { // the next blessing: one word on the lantern, the rest on red paper below it
  const [word, rest] = L.bless[told++ % L.bless.length]; l.word.textContent = word; l.paper.textContent = rest; l.paper.lang = card.lang === 'zh' ? 'zh-Hant-HK' : 'en'; l.lit = true; l.el.classList.add('lit', 'told'); l.until = T + 3.6; l.v += (l.x < W / 2 ? 1 : -1) * 1.5;
  M.tinkle(told + 1, panOf(l.x)); for (let i = 0; i < 14; i++) { const a = random() * TAU, v = 60 + random() * 110; spark(l.x, l.y, cos(a) * v, sin(a) * v, .5 + random() * .4, 2.6, i % 2 ? GOLD : CREAM, 90); }
}
function touch(x, y) {
  if (game?.tap(x, y)) return;
  const near = (list, d) => list.map(o => [d(o), o]).sort((a, b) => a[0] - b[0])[0];
  const l = near(lanterns.filter(l => l.y > 0), l => hypot(l.x - x, l.y - y) / max(30, 46 * l.now)); if (l && l[0] < 1) return light(l[1]);
  const f = near(flowers.filter(f => f.size > .6), f => hypot(f.x - x, f.y - y) / max(21, f.r * 1.5)), s = near(sheep.slice().reverse(), s => hypot((x - s.x - 6 * s.k * s.flip) / (92 * s.k), (y - s.foot + s.now + 78 * s.k) / (80 * s.k)));
  if (f && f[0] < 1 && f[0] < s[0]) { const q = f[1]; q.size = 0; q.back = T + 2.2; scatter(q.x, q.y, 16, 210, [PINK, PINK, CREAM, RED]); return M.tinkle(q.i, panOf(q.x)); }
  if (s[0] < 1) { const q = s[1]; M.baa(q.i, panOf(q.x)); if (calm) q.hit = 1; else { jump(q, mix(.75, 1.1, random())); if (++q.taps % 3 === 0) q.spin = 360 / (2 * q.v / (900 * SV)); } return; }
  if (hypot(x - sun.x, y - sun.y) < sun.r * .8) { bounce = 1; M.gliss(); return scatter(sun.x, sun.y, 26, 300, [GOLD, CREAM, RED]); }
  if (y > Y(wide ? 500 : 520)) { scatter(x, y, 7, 110, [PINK, CREAM, '#57b598']); return M.rustle(panOf(x)); }
  firework(x, y);
}
let down = null;
stage.addEventListener('pointerdown', e => { down = e.target.closest('#bar') ? null : { x: e.clientX, y: e.clientY }; if (down && phase === 'game') { M.open(); playAt(e, false); } });
// in a game every touch counts from the moment the finger lands, and while it moves
const playAt = (e, moved) => { const r = stage.getBoundingClientRect(); game?.touch(e.clientX - r.left, e.clientY - r.top, moved); };
stage.addEventListener('pointermove', e => { if (phase === 'game' && down) for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) playAt(q, true); });
addEventListener('pointerup', e => { const d = down; down = null; if (!d || hypot(e.clientX - d.x, e.clientY - d.y) > 9 || e.target.closest?.('#bar') || phase !== 'lit') return; M.open(); const r = stage.getBoundingClientRect(); touch(e.clientX - r.left, e.clientY - r.top); });
addEventListener('pointercancel', () => down = null);
stage.addEventListener('click', e => { if (!e.target.closest('#bar')) begin(); if (M.state() !== 'none') M.sleep(false); });
$('again').addEventListener('click', () => { reset(); begin(); });
let quiet = false; $('mute').addEventListener('click', () => { quiet = !quiet; $('mute').setAttribute('aria-pressed', quiet); M.mute(quiet); });
document.addEventListener('visibilitychange', () => M.sleep(document.hidden));

/* ---------- start ---------- */
addEventListener('hashchange', () => { card = readCard(); L = TXT[card.lang]; reset(); loadLetters(); });
/* Fit again whenever the screen or the lettering changes: Safari's bars slide, phones turn, fonts arrive late. */
let wait; const refit = () => { clearTimeout(wait); wait = setTimeout(place, 60); };
new ResizeObserver(() => { if (stage.clientWidth !== W || stage.clientHeight !== H) refit(); }).observe(stage);
const lettering = new ResizeObserver(() => { for (const el of [nameEl, helloEl]) for (const s of el.children) if (s.offsetWidth > room + 1) return refit(); if (words.offsetTop + words.offsetHeight > low + 1) refit(); }); for (const el of [words, nameEl, helloEl]) lettering.observe(el);
document.fonts.addEventListener?.('loadingdone', refit);
const loadLetters = () => Promise.all([document.fonts.load('60px Brush', '三羊開泰'), document.fonts.load('900 60px Oleo', card.to + card.from + L.hello), document.fonts.load('900 60px "Serif HK"', card.to + card.from)]).then(refit, () => {});
reset(); loadLetters(); addEventListener('load', () => { loadLetters(); refit(); }); requestAnimationFrame(frame);
/* for the tests */
window.card = { state: () => ({ phase, T, W, H, wide, low, day, sparks: sparks.length, petals: petals.length, sheep: sheep.map(s => [round(s.x), round(s.foot - 78 * s.k), round(s.now), s.awake]), lanterns: lanterns.map(l => [round(l.x), round(l.y), l.lit, l.word.textContent, round(46 * l.now)]), flowers: flowers.map(f => [round(f.x), round(f.y), f.size]), sun: [round(sun.x), round(sun.now), round(sun.r)], told, game: game?.say || '', progress: game ? game.progress() : 0, played, sound: M.state(), time: M.now() }) };
