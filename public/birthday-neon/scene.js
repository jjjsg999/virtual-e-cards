// 霓虹燈: one switch lights a whole old Hong Kong street, sign by sign, with the name on the largest. Then a tram brings the sender's name, and the cat gets a ride.
import { playCard, clamp, mix } from '/birthday/engine.js';
import { TXT } from './words.js';

const P = {}, { sin, max, min, PI, random, abs } = Math, sky = { night: 0 }, ride = { u: 0 }; let taps = 0, hop = 0, last = 0, more = 0;
const stars = [...Array(34)].map(() => [random(), random() * random(), .7 + random(), random() * 7]);
const on = (el, yes = true) => { el.classList.toggle('on', yes); el.classList.remove('flick'); if (yes) { void el.offsetWidth; el.classList.add('flick'); } };
const zap = els => els.forEach(el => { el.classList.remove('flick'); void el.offsetWidth; el.classList.add('flick'); });

playCard({
  name: 'neon', music: 'neon', bar: '#4b3a72', colours: ['#ff5c8a', '#ffd25a', '#36d7ff', '#7dffcf', '#fff3dc'],
  fonts: [['500 60px "Round HK"', (c, L) => c.to + c.from + L.intro('', '') + L.sign('') + '生日快樂'], ['900 30px Oleo', 'Happy Birthday'], ['700 20px Alegreya', 'a']],
  make(C) {
    const road = '<div class="road"><div class="rail"></div><div class="rail"></div></div>'; P.dusk = C.layer('dusk', 'back'); P.night = C.layer('night', 'back'); for (const [l, n] of [[P.dusk, 'dusk'], [P.night, 'night']]) { l.innerHTML = road; const p = C.part('street-' + n, 900, 574, 0, 0, { cls: 'street', where: 'back' }); l.prepend(p.el); P['s' + n] = p; }
    const r = P.night.querySelector('.road'); r.innerHTML += [['4%', '24%', '#ff2f6d88'], ['38%', '46%', '#ff8a1f66'], ['78%', '18%', '#36b7ff88'], ['28%', '20%', '#19d3a255']].map(([l, w, c]) => `<div class="pool" style="left:${l};width:${w};background:${c}"></div>`).join(''); P.rails = [...P.dusk.querySelectorAll('.rail'), ...P.night.querySelectorAll('.rail')];
    const h = C.$('hello'); h.innerHTML = '<i></i>' + [...'生日快樂'].map(c => `<span>${c}</span>`).join(''); P.hello = C.part(null, 84, 340, .5, .5, { el: h }); P.letters = [...h.querySelectorAll('span')]; P.edge = h.querySelector('i');
    const b = document.createElement('div'); b.innerHTML = '<i class="f1"></i><i class="f2"></i><div class="dots">' + '<b></b>'.repeat(7) + '</div><p class="script">Happy Birthday</p><u></u>'; C.$('things').append(b); P.board = C.part(null, 268, 216, .5, .5, { el: b, cls: 'sign-board' }); P.tubes = [...b.querySelectorAll('i,b,.script,u')];
    P.cake = C.part(['cake-off', 'cake-on'], 146, 146, .5, .5, { cls: 'neon-cake' }); P.sw = C.part(['switch-off', 'switch-on'], 80, 116, .5, .5, { cls: 'switch' }); P.tram = C.part('tram', 380, 246, 0, 1, { cls: 'tram' }); P.cat = C.part(['cat', 'cat-happy'], 100, 118, .46, .95, { cls: 'cat' });
  },
  place(C) {
    const { W, H, st, sr, sb, sl, wide, X, Y, S } = C; let road, kt, box, tx, ty, kn, kb;
    if (wide) {
      road = H * .8; const l = sl + 12, space = W * .5 - l - 12; kb = min(space / 366, (road - st - 18) / 340); kn = kb; P.hello.at(l + 42 * kb, st + 10 + 170 * kb, kb); P.board.at(l + 84 * kb + 14 + 134 * kb, st + 10 + 108 * kb + 20 * kb, kb);
      const r0 = W * .5 + 6, r1 = W - sr - 10, rw = r1 - r0; kt = min(H / 452, (rw - 60) / 330); tx = r0 + 8; ty = H - 12 - sb * .5; const roof = ty - 178 * kt; box = [r0, st + 8, rw, roof - 104 * kt - st - 8]; P.cake.at(r1 - 40 * kt, ty - 140 * kt, kt * .9);
      C.introAt = [r0, st + 8, rw, H * .36]; C.cueAt = [r0 + rw * .06, H * .84, rw * .5, 30]; C.hintAt = [sl + 66, H - sb * .6 - 36, W * .5 - sl - 66, 30]; const sx = r0 + rw * .31; P.sw.at(sx, H * .62, kt * 1.02); C.tapAt = [sx, H * .62, min(66 * kt, H * .2)]; P.cat.at(r0 + rw * .69, road + 26 * kt, kt);
    } else {
      road = Y(592); kb = S; kn = S; kt = min(S, W / 402); const e = max(18, sl + 14), head = st + 10; P.hello.at(X(60), Y(312), S); P.board.at(X(252), Y(274), S); P.cake.at(X(335), Y(444) + 3 * S, S); tx = X(48); ty = Y(672); box = [e, head, W - 2 * e, Y(312) - 170 * S - head - 6];
      C.introAt = [e, head, W - 2 * e, Y(312) - 170 * S - head - 6]; C.cueAt = [X(60), Y(612), X(290) - X(60), 34]; C.hintAt = null; P.sw.at(X(184), Y(478), S); C.tapAt = [X(184), Y(478), 66 * S]; P.cat.at(X(330), Y(624), S);
    }
    C.$('stage').style.setProperty('--road', road + 'px'); C.$('stage').style.setProperty('--k', kb); P.road = road; const rails = [ty - 8 * kt, ty + 5 * kt]; P.rails.forEach((r, i) => r.style.top = rails[i % 2] - road + 'px');
    for (const s of [P.sdusk, P.snight]) { const t = wide ? 0 : Y(40); s.w = W; s.h = road - t + 1; s.at(0, t, 1); }
    P.tram.at(tx - 4 * kt, ty + 3 * kt, kt); C.para(box, { max: wide ? 22 : 23 * max(1, S) * C.big, sign: false, v: wide ? .35 : .4 }); const b = P.board; C.fit(C.$('name'), C.card.to, [b.x - 110 * kn, b.y - 108 * kn + 52 * kn, 220 * kn, 126 * kn], { max: 110 * kn, lines: 3, lead: 1.06 });
    const t = P.tram, left = t.x + 12 * kt, top = t.y - 246 * kt + 122 * kt; C.fit(C.$('sign'), C.L.sign(C.card.from), [left + 8 * kt, top, 268 * kt, 46 * kt], { max: 26 * kt, lines: 2, lead: 1.06, keep: .95 }); P.gone = t.x + 380 * kt;
    P.roof = [t.x + (4 + 106) * kt, t.y - (246 - 64) * kt]; if (C.phase === 'lit' && ride.u >= 1) P.tram.dx = 0;
  },
  reset(C) { Object.assign(sky, { night: 0 }); ride.u = 0; taps = hop = last = more = 0; C.$('stage').classList.remove('lights'); for (const el of [P.edge, ...P.letters, ...P.tubes, C.$('name')]) el.classList.remove('on', 'flick'); P.cake.el.classList.remove('flick'); P.tram.dx = -3000; },
  begin(C) {
    const { M } = C; M.sound('snap', .9); P.sw.face(1); C.to(P.sw, { s: .92 }, .08); C.to(P.sw, { s: 1 }, .2, 'pop', .1); C.to(sky, { night: 1 }, 1.5, 'both', .25);
    C.later(.3, () => { C.$('stage').classList.add('lights'); M.sound('buzz', .3, -.4); on(P.edge); });
    P.letters.forEach((l, i) => C.later(.5 + i * .3, () => { on(l); M.note(i * 2, -.4, .5); M.sound('buzz', .14, -.4); C.stars(P.hello.x, P.hello.y + (i - 1.5) * 73 * P.hello.k, 8, 190, ['#ff5c8a', '#ffe3ec']); }));
    C.later(1.1, () => C.to(P.sw, { o: 0, dy: 24 }, .4)); const [f1, f2, ...rest] = P.tubes; C.later(1.75, () => { on(f1); M.sound('buzz', .3, .3); }); C.later(1.95, () => on(f2)); rest.forEach((t, i) => C.later(2.05 + i * .05, () => on(t)));
    C.later(2.35, () => { on(C.$('name')); M.sound('buzz', .4, .2); M.gliss(.34); C.stars(P.board.x, P.board.y, 34, 420); C.greet(.3, '#160a2e'); });
    C.later(2.9, () => { P.cake.face(1); zap([P.cake.el]); M.sound('buzz', .16, .5); });
    C.later(3.1, () => { M.ding(2, -.6); C.to(ride, { u: 1 }, 2.3, 'out'); }); C.later(5.1, () => M.ding(1, 0, .2));
    C.later(5.35, () => { P.jump = 0; M.meow(.3); });
    if (!C.calm) { C.later(4.2, () => C.firework(C.W * (C.wide ? .9 : .5), C.H * .1, .25, P.road)); more = C.T + 13; }
  },
  step(C, dt) {
    const { T, S } = C; P.night.style.opacity = sky.night; P.sdusk.o = P.snight.o = 1; if (C.phase !== 'idle') P.tram.dx = -(1 - ride.u) * (P.gone + 30); C.$('sign').style.transform = `translate(${P.tram.dx.toFixed(1)}px,${(P.tram.dy || 0).toFixed(1)}px)`;
    const moving = ride.u > 0 && ride.u < .97; P.tram.dy = C.calm ? 0 : moving ? sin(T * 31) * .9 : -abs(sin(T * 14)) * 7 * S * (P.ring = (P.ring || 0) * Math.exp(-dt * 3)); const c = P.cat; hop = max(0, hop - dt * 2);
    if (P.jump !== undefined) { P.jump = min(1, P.jump + dt / .7); const u = P.jump, k = P.tram.k * .84 / c.k; c.dx = mix(0, P.roof[0] - c.x, u); c.dy = mix(0, P.roof[1] - c.y, u) - sin(u * PI) * 70 * S; c.s = mix(1, k, u); if (u >= 1) { P.jump = undefined; P.up = true; c.face(1); C.M.sound('snap', .3); } }
    else if (P.up && C.phase === 'lit') { c.dx = P.roof[0] - c.x; c.s = P.tram.k * .84 / c.k; c.dy = P.roof[1] - c.y + P.tram.dy - sin(hop * PI) * 40 * S; } if (C.phase === 'idle') P.up = false;
    if (!C.calm) { const b = C.M.beat(), q = b === null ? 0 : b % 2; c.r = C.phase === 'lit' && P.up ? sin(q * PI) * 5 * (Math.floor(b / 2) % 2 ? 1 : -1) : sin(T * 1.5) * 2; c.sy = 1 + .02 * sin(T * 2.4); }
    if (more && C.phase === 'lit' && T > more) { more = T + 9 + random() * 8; C.firework(C.W * (C.wide ? mix(.55, .95, random()) : mix(.1, .9, random())), C.H * mix(.06, .2, random()), .2, P.road); }
  },
  draw(C, g) { if (sky.night <= 0) return; g.fillStyle = '#fff'; for (const [x, y, r, p] of stars) { g.globalAlpha = sky.night * (.45 + .4 * sin(C.T * 1.6 + p)); g.beginPath(); g.arc(x * C.W, y * P.road * .42, r, 0, 7); g.fill(); } g.globalAlpha = 1; },
  tap(C, x, y) {
    const { M } = C; if (P.cat.has(x, y, .55, .55)) { if (hop < .3) { hop = 1; M.meow(C.pan(x)); C.stars(...P.cat.mid, 9); } return; }
    const t = P.tram, l = t.x + t.dx, k = t.k; if (ride.u >= 1 && x > l && x < l + 306 * k && y > t.y - 184 * k && y < t.y) { P.ring = 1; return M.ding(2, C.pan(x)); }
    if (P.cake.has(x, y, .4)) { zap([P.cake.el]); M.sound('buzz', .18, .4); M.tinkle(++taps, .4); return C.confetti(P.cake.x, P.cake.y, 20, 260); }
    if (P.hello.has(x, y, .6, .52)) { const i = clamp(Math.floor((y - P.hello.y) / (73 * P.hello.k) + 2), 0, 3); zap([P.letters[i], P.edge]); M.sound('buzz', .16, -.4); M.note(i * 2, -.4, .45); return C.stars(x, y, 12, 220, ['#ff5c8a', '#ffe3ec']); }
    if (P.board.has(x, y, .56, .6)) { zap([...P.tubes, C.$('name')]); M.sound('buzz', .2, .2); M.gliss(.26); return C.stars(x, y, 16, 260, ['#ffd25a', '#fff3cf', '#7dffcf']); }
    if (y < P.road) return C.firework(x, y, .7, P.road); M.tinkle(++taps, C.pan(x)); C.stars(x, y, 14, 220);
  },
  progress: C => C.phase === 'lit' ? 1 : 0,
  state: C => { const b = P.board, k = b.k, t = P.tram, rd = Math.round, tram = [t.x + t.dx + 4 * t.k, t.y - 184 * t.k, t.x + t.dx + 304 * t.k, t.y]; return { inside: { name: [b.x - 122 * k, b.y - 70 * k, b.x + 122 * k, b.y + 84 * k], sign: [tram[0] + 6 * t.k, t.y - 130 * t.k, tram[2] - 6 * t.k, t.y - 72 * t.k] }, solid: [P.hello.box(), b.box(), P.cake.box(.36), P.cat.box(.4, .45), ...(C.phase === 'idle' ? [P.sw.box()] : [tram.map(rd)])], own: 'name sign hello', things: [P.hello, P.board, P.cake, P.cat].map(p => p.mid.map(rd)).concat([[rd(tram[0] + 150 * t.k), rd(t.y - 100 * t.k)]]) }; },
}, TXT);
