// 靈猴獻桃: two monkeys hold out a cloth. Tap the peach on the tree: it drops, they toss it up, and it opens in the morning light with the name on it.
import { playCard, clamp, mix } from '/birthday/engine.js';
import { TXT } from './words.js';

const P = {}, { sin, cos, abs, exp, max, min, PI } = Math, FOOT = 156 / 158, HAND = [52, -78]; // where a monkey's hand is, from its feet
const sky = { day: 0 }, cloth = { sag: 26, v: 0, rest: 26, o: 1 }; let leaps = [0, 0, 0], taps = 0, seat = [0, 0, 1];

playCard({
  name: 'monkeys', music: 'monkeys', bar: '#bfe0cf', colours: ['#ffd277', '#fffaf0', '#e0627a', '#f98a9b'], drift: { kind: 'petal', n: 16, colours: ['#ffb9bf', '#f98a9b', '#fffaf0'] },
  fonts: [['60px Brush', '福壽安康'], ['900 60px Oleo', (c, L) => c.to + c.from + L.hello], ['900 60px "Serif HK"', c => c.to + c.from + '送份生日賀卡畀你敬賀']],
  make(C) {
    P.early = C.layer('early', 'back'); P.day = C.layer('day', 'back'); P.rays = document.createElement('div'); P.rays.className = 'rays'; P.rays.style.cssText = 'position:absolute;inset:0'; P.day.append(P.rays);
    P.sun = C.part(null, 108, 108, .5, .5, { cls: 'sun', where: 'back' }); P.h0 = C.part('hills-early', 402, 394, 0, 0, { cls: 'hills', where: 'back' }); P.h1 = C.part('hills-day', 402, 394, 0, 0, { cls: 'hills', where: 'back' });
    P.clouds = [0, 1].map(() => C.part('cloud', 152, 82)); P.bough = C.part('bough', 402, 470, 0, 0, { cls: 'bough' }); P.twig = C.part('twig', 180, 70, .5, .2, { cls: 'twig' }); P.fruit = C.part('peach', 200, 206, .5, .087, { cls: 'fruit' });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'thing cloth'); svg.innerHTML = '<path fill="#d8322f"/><path fill="none" stroke="#a31c25" stroke-width="3" stroke-linecap="round"/><path fill="none" stroke="#f5bd48" stroke-width="4.500" stroke-linecap="round"/>'; C.$('things').append(svg); P.cloth = svg; P.lines = [...svg.children];
    P.m = [C.part(['monkey-hold', 'monkey-cheer'], 132, 158, .5, FOOT, { cls: 'monkey' }), C.part(['monkey-hold', 'monkey-cheer'], 132, 158, .5, FOOT, { cls: 'monkey' }), C.part(['monkey-sit', 'monkey-tray'], 132, 158, .5, FOOT, { cls: 'monkey front' })];
    P.tray = C.part('tray', 100, 90, .5, 1, { cls: 'tray' }); P.leaves = C.part('leaves', 340, 130, .5, 0, { cls: 'leaves' }); P.peach = C.part('name-peach', 312, 258, .5, 138 / 258, { cls: 'front' }); P.corners = [0, 1].map(() => C.part('corner', 122, 112, 0, 0, { cls: 'corner' }));
    P.paper = C.layer('paper'); P.flowers = [...Array(4)].map(() => C.part('blossom', 26, 26, .5, .5, { cls: 'front' }));
  },
  place(C) {
    const { W, H, st, sr, sb, sl, wide, X, Y, S } = C, B = H - sb * .7; let kb, bx, by, f0, km, px, py, kp, box;
    const hillsTop = wide ? H * .38 : Y(366); for (const h of [P.h0, P.h1]) { h.w = W; h.h = H - hillsTop + 2; h.at(0, hillsTop, 1); }
    if (wide) { // the words on the left, the orchard on the right
      const mx = W * .745, half = W - sr - W * .5; kb = half / 402 * 1.02; bx = W * .5; by = 16 - 88 * kb + st; km = min(half / 402 * .9, H / 430); f0 = H * .955 - sb * .4; const kf = min(H / 560, half / 402);
      C.peachK = kf; P.fruit.at(bx + 201 * kb, by + 140 * kb, kf); P.twig.at(bx + 201 * kb, by + 128 * kb, kf);
      P.spots = [[mx - 117 * km, f0 - 6], [mx + 117 * km, f0 - 6], [mx, f0]]; P.holds = [mx - 135 * km, mx + 135 * km]; P.kh = km * .96;
      const l = max(W * .03, sl + 70), w = W * .5 - l - 8; C.introAt = [l, st + H * .16, w, H * .4]; C.cueAt = [l, st + H * .6, w, 34]; kp = min(H * .47 / 234, w / 312); px = l + w / 2; py = st + 50 + 126 * kp; box = [l, py + 120 * kp + 4, w, H - sb - (py + 120 * kp) - 12]; C.helloAt = [l, st + 6, w, 44]; C.hintAt = [W * .5, st + 8, half - 8, 40]; P.corners.forEach(c => c.at(-400, 0, .1));
      P.sun.at(W * .88, H * .35, S); P.clouds[0].at(W * .1, H * .78, S * 1.1); P.clouds[1].at(W * .4, H * .7, S * .8);
      C.trayTop = f0 - 300;
    } else {
      const edge = max(16, sl, sr); kb = W / 402; bx = 0; by = Y(100); km = S; f0 = Y(690); P.holds = [X(66), X(336)]; P.kh = km * 1.06;
      P.fruit.at(bx + 201 * kb, by + 142 * kb, min(kb, S * 1.07)); P.twig.at(bx + 201 * kb, by + 128 * kb, min(kb, S * 1.07)); C.peachK = P.fruit.k;
      P.spots = [[X(84), Y(672)], [X(318), Y(672)], [X(201), f0]]; C.introAt = [edge, st + 12 * S, W - edge * 2, by - 3 * kb - st - 12 * S]; C.hintAt = null; C.cueAt = [edge, max(Y(480), P.fruit.y + 196 * P.fruit.k), W - edge * 2, 32];
      P.sun.at(X(318), Y(300), S); P.clouds[0].at(X(66), Y(432), S * .8); P.clouds[1].at(X(344), Y(452), S * .66); P.corners.forEach((c, i) => c.at(i ? W + 4 : -4, st * .5, S));
      kp = S; px = W / 2; C.helloAt = [W / 2 - (C.zh ? 110 : 98) * S, st + 8, (C.zh ? 220 : 196) * S, 50 * S];
    }
    P.bough.at(bx, by, kb);
    // the greeting: when the message is long, the peach and the monkeys make room for it
    for (const q of [1, .92, .85, .78, .7, .62]) {
      const k3 = km * 1.1 * (wide ? .92 : q), top = P.spots[2][1] - 224 * k3; if (wide) { const l = box[0], w = box[2], K = kp * q; py = st + 50 + 126 * K; box = [l, py + 120 * K + 4, w, H - sb - (py + 120 * K) - 12]; } else { py = st + 60 * S + 134 * kp * q; const y0 = py + 117 * kp * q + 10; box = [max(18, sl + 14), y0, W - 2 * max(18, sl + 14), top - y0 - 6]; }
      P.m.forEach((m, i) => m.at(...P.spots[i], i === 2 ? k3 : km * .98 * (wide ? 1 : min(1, q * 1.05)))); P.tray.at(P.spots[2][0], P.spots[2][1] - 138 * k3, k3); const Kp = kp * q; P.peach.at(px, py, Kp); P.leaves.at(px, py + 20 * Kp, Kp);
      const size = C.para(box, { max: wide ? 21 : 23 * max(1, S) * C.big, v: .45 }); if (size >= 16) break;
    }
    Object.assign(P.paper.style, { display: wide ? '' : 'none', left: box[0] - 8 + 'px', width: box[2] + 16 + 'px', top: parseFloat(C.$('msg').style.top) - 8 + 'px', height: C.end - parseFloat(C.$('msg').style.top) + 14 + 'px' });
    const k = P.peach.k; C.fit(C.$('name'), C.card.to, [px - 122 * k, py - 46 * k, 244 * k, 124 * k], { max: 108 * k, lines: 3, lead: 1.08, v: .5 }); C.fit(C.$('hello'), C.L.hello, C.helloAt, { max: 58, lines: 1 });
    C.tapAt = [P.fruit.x, P.fruit.y + 88 * P.fruit.k, 112 * P.fruit.k]; C.$('stage').style.setProperty('--px', px + 'px'); C.$('stage').style.setProperty('--py', py + 'px');
    P.flowers.forEach((f, i) => f.at(wide ? W * [.56, .965, .6, .93][i] : X([20, 384, 142, 262][i]), wide ? H * [.78, .74, .96, .6][i] : Y([590, 584, 604, 600][i]), S));
    // at first the third monkey sits on the bough
    const m = P.m[2], sit = wide ? [bx - 18 * km, f0 + 2, .8 * km] : [bx + 52 * kb, by + 90 * kb, .6 * kb]; seat = [sit[0] - m.x, sit[1] - m.y, sit[2] / m.k]; if (C.phase === 'idle') early(C);
  },
  reset(C) { Object.assign(sky, { day: 0 }); Object.assign(cloth, { sag: 26, v: 0, rest: 26, o: 1 }); leaps = [0, 0, 0]; taps = 0; P.peach.o = P.leaves.o = P.tray.o = 0; for (const c of [...P.corners, ...P.flowers]) c.o = 0; P.corners[1].sx = -1; P.m[1].sx = -1; P.held = false; },
  begin(C) {
    const { M } = C, f = P.fruit; M.sound('snap', .5); M.monkey(2, -.5); P.shaking = true; C.later(.3, () => M.monkey(0, -.3)); C.later(.45, () => M.sound('snap', .5)); C.to(f, { r: 9 }, .12); C.to(f, { r: -9 }, .2, 'both', .12); C.to(f, { r: 7 }, .2, 'both', .32); C.to(f, { r: 0 }, .12, 'both', .52);
    C.later(.68, () => { P.shaking = false; M.sound('snap', .8); M.sound('fall', .34); C.petals(f.x, f.y, 14, 150); const [hx, hy] = hands(C); P.land = hy + 84 * C.S - f.y - 180 * f.k; C.to(f, { dy: P.land, dx: (hx - f.x) }, .46, 'in'); });
    C.later(1.14, () => { cloth.v = 620; cloth.rest = 46; P.held = true; M.sound('boing', .55); M.sound('drum', .5); });
    C.later(1.62, () => { // up it goes, and turns into the peach with the name
      cloth.v = -900; cloth.rest = 26; P.held = false; M.sound('whoosh', .5); M.gliss(.3); M.monkey(1, .4, true); const p = P.peach, s = f.k * 90 / (146 * p.k); Object.assign(p, { dx: f.x + f.dx - p.x, dy: f.y + f.dy + 80 * f.k - p.y, s, r: 180, o: 1 }); f.o = 0;
      C.to(p, { dx: 0, dy: 0 }, .95, 'out'); C.to(p, { s: 1 }, .95, 'pop'); C.to(p, { r: 360 }, .8, 'out'); C.to(sky, { day: 1 }, 1.1); C.to(P.bough, { dy: -C.H * .25, o: 0 }, .8, 'in'); C.to(P.twig, { dy: -C.H * .25, o: 0 }, .6, 'in');
      const m = P.m[2]; C.to(m, { dx: 0, s: 1 }, .8, 'even'); P.jump = 0;
    });
    C.later(2.1, () => { C.to(cloth, { o: 0 }, .3); P.m.slice(0, 2).forEach((m, i) => { m.face(1); leaps[i] = 1; C.to(m, { dx: 0, dy: 0, s: 1 }, .4); }); });
    C.later(2.42, () => { const m = P.m[2]; m.face(1); m.dx = m.dy = 0; m.s = 1; P.jump = undefined; C.stars(m.x, m.y - 140 * m.k, 10); C.to(Object.assign(P.tray, { o: 1, s: 0 }), { s: 1 }, .5, 'pop'); M.sound('block', .5); });
    C.later(2.6, () => { P.peach.r = 0; C.to(Object.assign(P.leaves, { o: 1, s: .3 }), { s: 1 }, .6, 'pop'); P.corners.forEach((c, i) => { c.o = 1; c.dx = (i ? 1 : -1) * 130 * c.k; C.to(c, { dx: 0 }, .9, 'out'); }); P.flowers.forEach((f, i) => { f.o = 1; f.s = 0; C.to(f, { s: 1 }, .5, 'pop', .3 + i * .15); }); C.petals(P.peach.x, P.peach.y, 30, 330); C.stars(P.peach.x, P.peach.y, 24, 380); M.sound('gong', .4); C.greet(.12, '#ffe9b4'); });
  },
  step(C, dt) {
    const { T, S } = C, idle = C.phase === 'idle', b = C.M.beat(), [l, r, t] = P.m;
    P.day.style.opacity = P.h1.o = P.paper.style.opacity = sky.day; P.sun.o = 1 - sky.day; P.clouds.forEach((c, i) => { c.dx = C.calm ? 0 : sin(T * .25 + i * 2) * 14 * S; c.o = mix(1, .0, sky.day); });
    if (idle && !C.calm) { P.fruit.r = sin(T * 1.3) * 2.4; P.m.forEach((m, i) => { m.sy = 1 + .016 * sin(T * 2.2 + i * 2); }); }
    // the cloth is a spring between two hands
    cloth.v += ((cloth.rest - cloth.sag) * 190 - cloth.v * 9) * dt; cloth.sag += cloth.v * dt;
    if (P.held) P.fruit.dy = P.land + (cloth.sag - 46) * 1.35 * S;
    const [x0, y0, x1, y1] = ends(C), g = cloth.sag * S, d = 40 * S, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, n = v => v.toFixed(1); P.cloth.style.opacity = cloth.o;
    if (cloth.o > 0) { P.lines[0].setAttribute('d', `M${n(x0)} ${n(y0)}Q${n(mx)} ${n(my + g * 2)} ${n(x1)} ${n(y1)}Q${n(x1 - 6 * S)} ${n(my + d + g * .6)} ${n(mx)} ${n(my + d * .9 + g * 1.35)}Q${n(x0 + 6 * S)} ${n(my + d + g * .6)} ${n(x0)} ${n(y0)}z`); P.lines[1].setAttribute('d', `M${n(x0 + 10 * S)} ${n(y0 + 18 * S)}Q${n(mx)} ${n(my + g * 2 + 14 * S)} ${n(x1 - 10 * S)} ${n(y1 + 18 * S)}`); P.lines[2].setAttribute('d', `M${n(x0)} ${n(y0)}Q${n(mx)} ${n(my + g * 2)} ${n(x1)} ${n(y1)}`); }
    if (P.jump !== undefined) { P.jump += dt / .8; t.dy = mix(seat[1], 0, min(1, P.jump) ** 2) - sin(min(1, P.jump) * PI) * 46 * S; }
    // in the greeting they hop in turn to the music
    if (C.phase === 'lit') P.m.forEach((m, i) => { leaps[i] = max(0, leaps[i] - dt * 2); const big = sin(PI * (1 - leaps[i])) * (leaps[i] > 0 ? 44 : 0) * m.k, q = b === null || C.calm ? 0 : (b + [0, 1, .5][i]) % 2, hop = q > 0 && q < 1 ? sin(q * PI) * (i === 2 ? 5 : 11) * m.k : 0, land = q >= 1 ? exp(-(q - 1) * 9) : 0; m.dy = -max(big, hop); m.sy = 1 - .06 * land; m.r = i === 2 ? 0 : (i ? 1 : -1) * 4 + sin(T * 3 + i) * 2; });
    else if (leaps[0]) leaps = leaps.map(v => max(0, v - dt * 2));
    P.tray.dy = t.dy; P.tray.r = C.calm ? 0 : sin(T * 2.4) * 1.6; if (C.phase === 'lit') P.peach.s = 1 + .018 * C.beat + (P.bump = (P.bump || 0) * exp(-dt * 6)) * .1;
    P.flowers.forEach((f, i) => { f.r = sin(T + i) * 10; });
  },
  tap(C, x, y) {
    const { M } = C; for (const i of [2, 0, 1]) { const m = P.m[i]; if (m.has(x, y, .46, .5)) { if (leaps[i] > .4) return; leaps[i] = 1; M.monkey(i, C.pan(m.x), ++taps % 2 === 0); C.stars(m.x, m.y - 100 * m.k, 9); return; } }
    if (P.tray.has(x, y, .6)) { M.tinkle(++taps, C.pan(x)); C.to(P.tray, { s: 1.15 }, .12); C.to(P.tray, { s: 1 }, .4, 'pop', .12); return C.stars(x, y, 14); }
    if (P.peach.has(x, y)) { P.bump = 1; M.gliss(); return C.petals(P.peach.x, P.peach.y, 24, 320); }
    M.tinkle(++taps, C.pan(x)); C.petals(x, y, 14);
  },
  progress: C => C.phase === 'lit' ? 1 : 0,
  state: C => ({ inside: { name: P.peach.box(.44, .46) }, solid: [...(C.phase === 'idle' ? [P.fruit, P.m[0], P.m[1], P.m[2]] : [P.peach, P.tray, P.m[2]]).map(m => m.box(m === P.peach ? .47 : .42, .45)), ...(C.wide && C.phase !== 'idle' ? [P.m[0].box(.42)] : [])], own: 'name', things: [...P.m, P.peach, P.tray].map(m => m.mid.map(Math.round)) }),
}, TXT);
function early(C) { const t = P.m[2]; [t.dx, t.dy, t.s] = seat; P.m.slice(0, 2).forEach((m, i) => { m.dx = P.holds[i] - m.x; m.dy = 0; m.s = P.kh / m.k; }); }
const ends = C => [0, 1].flatMap(i => { const m = P.m[i], k = m.k * m.s; return [m.x + m.dx + (i ? -1 : 1) * HAND[0] * k, m.y + m.dy + HAND[1] * k]; });
const hands = C => { const [x0, y0, x1, y1] = ends(C); return [(x0 + x1) / 2, (y0 + y1) / 2]; };
