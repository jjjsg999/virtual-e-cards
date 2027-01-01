// 生日蛋糕: every touch lights a candle, and each candle sings the next part of the birthday song. With the fifth the room goes dim and the name is piped on the cake.
import { playCard, clamp, mix } from '/birthday/engine.js';
import { TXT } from './words.js';

const P = {}, { sin, cos, max, min, exp, abs, PI, random } = Math, CANDLES = [[97, 402, 62, 1], [149, 394, 70, 2], [201, 391, 76, 3], [253, 394, 70, 2], [305, 402, 62, 1]]; // where they stand on the drawing, how tall, which picture
const room = { dim: 0, pipe: 0 }, flames = CANDLES.map(() => ({ on: 0, jump: 0, at: 0 })); let lit = 0, last = 0, taps = 0, flags = [], bump = 0;
const ROWS = { zh: [{ s: ['*', ...'生日快樂', '*'], y: .1, sag: .17, w: 58, h: 76 }], en: [{ s: [...'HAPPY'], y: .06, sag: .1, w: 44, h: 52, in: .2 }, { s: [...'BIRTHDAY'], y: .3, sag: .14, w: 41, h: 50, in: 0 }] }, COLOURS = ['#e8425a', '#3f9a84', '#f0a52a'];
// a soft round glow, drawn once
const glow = document.createElement('canvas'); glow.width = glow.height = 128; { const g = glow.getContext('2d'), r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, '#fff6cf'); r.addColorStop(.3, '#ffd772cc'); r.addColorStop(1, '#ffb04000'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }

const wick = i => [P.candles[i].x + P.candles[i].dx, P.candles[i].y + P.cake.dy - (CANDLES[i][2] + 8) * P.candles[i].k];
function light(C, i) {
  if (flames[i].on) return; flames[i].on = .01; flames[i].at = C.T; C.to(flames[i], { on: 1 }, .35, 'pop'); last = C.T; const n = lit++; C.M.sing(n); C.M.sound('puff', .5, C.pan(P.candles[i].x)); C.stars(...wick(i), 12, 190, ['#ffd76a', '#fff6cf', '#ff9d2e']);
  C.to(room, { dim: [.05, .1, .15, .2, 1][n] }, n === 4 ? 1.3 : .6); if (lit === 1) C.say(C.L.more); if (lit < 5) return aim(C); P.next.o = 0; C.say(null);
  C.later(.55, () => C.M.sound('crackers', .22)); C.later(.8, () => { flags.forEach((f, j) => { f.dy = -f.y - 110 * f.k; f.swing = (j % 2 ? 1 : -1) * 22; C.to(f, { dy: 0 }, .8, 'drop', .05 * j); }); C.to(room, { pipe: 1 }, 1.15, 'both', .15); for (const x of [.12, .88]) C.confetti(C.W * x, C.H * .42, 34, 420); C.greet(.95, '#8a2338'); });
}
const unlit = () => flames.findIndex(f => !f.on), aim = C => { const i = unlit(); if (i < 0) return; const [x, y] = wick(i); P.next.at(x, y - 6 * C.S, C.S); P.next.o = 1; };

playCard({
  name: 'cake', music: 'cake', bar: '#fff1ea', colours: ['#ffd76a', '#ff8a8f', '#7fd1b9', '#fffaf0'], drift: { kind: 'paper', n: 14, colours: ['#ffd76a', '#ff8a8f', '#7fd1b9', '#fffaf0'] },
  fonts: [['500 60px "Round HK"', (c, L) => c.to + c.from + L.intro('', '') + L.sign('') + '生日快樂HAPYBIRTD'], ['700 20px Alegreya', 'a']],
  make(C) {
    P.room = C.layer('room', 'back'); P.room.innerHTML = '<div class="wall"></div>'; P.evening = C.layer('evening', 'back'); P.evening.innerHTML = '<div class="wall"></div>'; P.t0 = C.part('table-day', 402, 156, 0, 0, { cls: 'table', where: 'back' }); P.t1 = C.part('table-dim', 402, 156, 0, 0, { cls: 'table', where: 'back' });
    P.cake = C.part('cake', 386, 390, .5, 1, { cls: 'cake' }); P.candles = CANDLES.map(([, , h, n]) => C.part('candle-' + n, 16, h + 9, .5, 1, { cls: 'candle' })); P.top = C.part('top', 386, 390, .5, 1, { cls: 'top' }); P.next = C.part(null, 54, 54, .5, .5, { cls: 'next' });
    P.sets = Object.fromEntries(Object.entries(ROWS).map(([lang, rows]) => [lang, rows.flatMap((r, n) => r.s.map((ch, i) => { const el = document.createElement('span'); el.className = 'flag'; el.style.setProperty('--c', COLOURS[(i + n) % 3]); if (ch === '*') { const q = new Image(); q.src = '/birthday-cake/strawberry.svg'; q.alt = ''; el.append(q); } else { const q = document.createElement('b'); q.textContent = ch; el.append(q); } return Object.assign(C.part(null, r.w, r.h, .5, 0, { el }), { row: r, i, n, swing: 0, v: 0 }); }))]));
    P.line = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); P.line.setAttribute('class', 'line');
  },
  place(C) {
    const { W, H, st, sr, sb, sl, wide, S } = C; let k, cx, foot, x0 = 0, x1 = W, box, hh; flags = P.sets[C.card.lang]; C.$('hello').replaceChildren(P.line, ...flags.map(f => f.el)); C.$('stage').style.setProperty('--s', S);
    if (wide) { cx = W * .74; k = min((H - 16) / 412, (W * .5 - sr - 6) / 390); foot = H - 8 - sb * .4; x1 = W * .5; x0 = sl * .6; } else { cx = W / 2; foot = H - max(16, sb + 6) - 52; k = min(W / 402, H / 760 * 1.04) * 1; }
    const fk = wide ? min((x1 - x0) / 402, H / 430) : min(W / 402, H / 760 * 1.1), rows = ROWS[C.card.lang], len = x1 - x0, fy = st * .9 + 4;
    // a line of flags hangs in a curve
    P.line.innerHTML = rows.map(r => { const a = x0 + len * (r.in || -.02), b = x1 - len * (r.in || -.02), y = fy + r.y * 190 * fk - (r.in ? 4 : 0); r.q = [a, b, y, r.sag * 340 * fk]; return `<path d="M${a} ${y}Q${(a + b) / 2} ${y + r.q[3] * 2 * .5} ${b} ${y}" fill="none" stroke="#fff6e3" stroke-width="${3 * fk}"/>`; }).join('');
    for (const f of flags) { const [a, b, y, sag] = f.row.q, n = f.row.s.length, x = (a + b) / 2 + (f.i - (n - 1) / 2) * (f.row.w + (n > 6 ? 5 : 6)) * fk, t = (x - a) / (b - a); f.at(x, y + sag * 2 * t * (1 - t) * 1, fk); f.tilt = Math.atan2(sag * 2 * (1 - 2 * t), b - a) * 180 / PI; f.el.style.fontSize = (n > 6 || f.row.in ? 31 : 40) * fk + 'px'; hh = y + sag * .5 + f.row.h * fk; }
    const low = q => foot - (676 - 262) * k * q; // above the flames
    if (wide) { const l = max(W * .03, sl + 70), w = W * .5 - l - 4; box = [l, hh + 8, w, H - sb - 44 - hh - 8]; C.hintAt = [l, H - sb * .6 - 38, w, 30]; C.introAt = [l, st + H * .14, w, H * .42]; C.cueAt = [l, st + H * .62, w, 34]; C.sayBox = [l, st + H * .26, w, H * .42]; }
    else { const e = max(18, sl + 14); box = [e, hh + 6, W - 2 * e, 0]; C.hintAt = null; const t = st + 16 * S, b = low(1) - 8; C.introAt = [e, t, W - 2 * e, (b - t) * .58]; C.cueAt = [e, t + (b - t) * .68, W - 2 * e, 34]; C.sayBox = [e, t + (b - t) * .2, W - 2 * e, (b - t) * .56]; }
    for (const q of wide ? [1] : [1, .94, .88, .82]) { if (!wide) box[3] = low(q) - box[1]; const s = C.para(box, { max: wide ? 23 : 24 * max(1, S) * C.big, v: wide ? .4 : .42 }); P.k = k * q; if (s >= 17) break; }
    const K = P.k; P.cake.at(cx, foot, K); P.top.at(cx, foot, K); P.candles.forEach((c, i) => c.at(cx + (CANDLES[i][0] - 201) * K, foot + (CANDLES[i][1] - 676) * K, K));
    for (const t of [P.t0, P.t1]) { t.w = W; t.h = H - foot + 62 * K + 2; t.at(0, foot - 62 * K, 1); } C.fit(C.$('name'), C.card.to, [cx - 138 * K, foot - 222 * K, 276 * K, 96 * K], { max: 92 * K, lines: 3, lead: 1.06 });
    C.$('stage').style.setProperty('--cx', cx + 'px'); C.$('stage').style.setProperty('--cy', foot - 350 * K + 'px'); const [x, y] = wick(0); C.tapAt = [x, y - 6 * S, 30 * S]; if (C.phase === 'play') aim(C);
  },
  reset(C) { lit = 0; bump = 0; taps = 0; last = -9; Object.assign(room, { dim: 0, pipe: 0 }); flames.forEach(f => Object.assign(f, { on: 0, jump: 0 })); P.next.o = 0; flags.forEach(f => { f.swing = f.v = 0; }); },
  begin(C) { light(C, 0); },
  touch(C, x, y) { if (lit >= 5 || C.T - last < .16) return; const near = flames.map((f, i) => [f.on ? 1e9 : Math.hypot(wick(i)[0] - x, (wick(i)[1] - y) * .4), i]).sort((a, b) => a[0] - b[0])[0]; light(C, near[0] < 22 * C.S ? near[1] : unlit()); },
  help(C) { if (lit < 5) light(C, unlit()); },
  note(C, m) { const f = flames[m % 5]; f.jump = max(f.jump, .5); },
  step(C, dt) {
    const { T, $ } = C; P.evening.style.opacity = P.t1.o = room.dim; bump *= exp(-dt * 5); const hop = C.calm ? 0 : bump; P.cake.sy = P.top.sy = 1 - .05 * hop * abs(cos(T * 18)); P.next.s = 1 + .12 * sin(T * 6);
    flames.forEach(f => { f.jump *= exp(-dt * 4); });
    for (const f of flags) { f.v += (-f.swing * 30 - f.v * 2.2) * dt; f.swing += f.v * dt; f.r = f.tilt + f.swing + (C.calm ? 0 : sin(T * 1.4 + f.i * .8) * 2); }
    $('name').style.clipPath = room.pipe >= 1 ? '' : `inset(-20% ${(100 - 100 * room.pipe).toFixed(1)}% -20% 0)`; if (room.pipe > 0 && room.pipe < 1 && random() < .5) { const b = $('name'), w = Math.max(...[...b.children].map(s => s.offsetWidth)), x = b.offsetLeft + b.offsetWidth * room.pipe; if (abs(x - P.cake.x) < w / 2) C.stars(x, b.offsetTop + b.offsetHeight * random(), 1, 60, ['#ffd76a', '#fff6cf']); }
  },
  draw(C, g) {
    flames.forEach((f, i) => { if (!f.on) return; const [x, y] = wick(i), k = P.cake.k, h = f.on * (1 + .35 * f.jump), sway = C.calm ? 0 : sin(C.T * 7 + i * 2) * 1.6 + sin(C.T * 11.3 + i) * .9, w = 1 + (C.calm ? 0 : .05 * sin(C.T * 13 + i * 3));
      g.globalAlpha = (.35 + .55 * room.dim) * min(1, h); const r = 46 * k * (.9 + .12 * sin(C.T * 5 + i) + .3 * f.jump); g.drawImage(glow, x - r, y - 14 * k - r, r * 2, r * 2); g.globalAlpha = 1;
      g.save(); g.translate(x, y + 2 * k); g.scale(k * w, k * h); g.fillStyle = '#ff9d2e'; g.beginPath(); g.moveTo(sway, -33); g.bezierCurveTo(11 + sway * .5, -16, 9, 0, 0, 0); g.bezierCurveTo(-9, 0, -11 + sway * .5, -16, sway, -33); g.fill(); g.fillStyle = '#fff3b0'; g.beginPath(); g.moveTo(sway * .6, -21); g.bezierCurveTo(6, -10, 5, -1, 0, -1); g.bezierCurveTo(-5, -1, -6, -10, sway * .6, -21); g.fill(); g.restore(); });
  },
  tap(C, x, y) {
    const { M } = C, near = flames.map((f, i) => [Math.hypot(wick(i)[0] - x, (wick(i)[1] - 4 * C.S - y) * .55), i]).sort((a, b) => a[0] - b[0])[0]; if (near[0] < 26 * max(1, C.S)) { const i = near[1]; flames[i].jump = 1.6; M.note([0, 2, 4, 6, 7][i], C.pan(x), .5); return C.stars(...wick(i), 12, 200, ['#ffd76a', '#fff6cf', '#ff9d2e']); }
    const f = flags.find(f => f.has(x, y, .62, .6)); if (f) { f.v += 190 * (f.i % 2 ? 1 : -1); M.note(f.i + (f.n ? 2 : 0), C.pan(x), .5); return C.stars(x, y, 8, 170); }
    if (P.cake.has(x, y, .44, .4) && y > P.cake.y - 290 * P.cake.k) { bump = 1; M.tinkle(++taps, C.pan(x)); M.sound('puff', .5); return C.confetti(P.cake.x, P.cake.y - 280 * P.cake.k, 30, 380); }
    M.tinkle(++taps, C.pan(x)); C.confetti(x, y, 16, 220);
  },
  progress: () => lit / 5,
  state: C => { const c = P.cake, k = c.k, [x, y] = wick(2); return { inside: { name: [c.x - 148 * k, c.y - 236 * k, c.x + 148 * k, c.y - 108 * k] }, solid: [[c.x - 112 * k, y - (lit ? 26 : 2) * k, c.x + 112 * k, c.y - 250 * k], [c.x - 160 * k, c.y - 290 * k, c.x + 160 * k, c.y - 100 * k], ...(C.phase === 'lit' ? flags.map(f => f.box(.4, .36)) : [])].map(b => b.map(Math.round)), own: 'name hello', things: flames.map((f, i) => wick(i).map(Math.round)).concat([[c.x, c.y - 180 * k].map(Math.round), ...flags.map(f => f.mid.map(Math.round))]) }; },
}, TXT);
