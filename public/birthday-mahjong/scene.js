// 食糊: turn over one tile. It is the first of the receiver's name; the rest of the winning hand follows with a clatter, and a fat little sparrow celebrates.
import { playCard, clamp, mix, split } from '/birthday/engine.js';
import { TXT } from './words.js';

const P = {}, { sin, cos, max, min, abs, PI, random, exp, ceil, hypot } = Math, sky = { won: 0 }; let names = [], rows = [], taps = 0, hop = 0, shownAs = '';
const letters = s => typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter('zh', { granularity: 'grapheme' }).segment(s)].map(x => x.segment) : [...s];
// one tile for each letter while that stays easy to read; a longer name gets one long tile
function deal(name) {
  const ch = letters(name.trim()), solid = ch.filter(c => c.trim()), cjk = /[\u2e80-\u9fff]/.test(name), one = cjk ? 5 : 7;
  if (solid.length <= one) return [solid]; if (solid.length <= (cjk ? 8 : 14)) { const two = split(name, 2)?.map(l => letters(l).filter(c => c.trim())); if (two && two.every(r => r.length <= (cjk ? 5 : 8))) return two; } return null;
}
function tile(C, text, w, h, cls = '', to = 'things') { const el = document.createElement('span'); el.className = 'tile ' + cls; el.innerHTML = '<span class="turn"><span class="face"><b class="ink"></b></span><span class="back"></span></span>'; el.querySelector('b').textContent = text; const p = C.part(null, w, h, .5, .5, { el }); C.$(to).append(el); p.turn = el.firstChild; p.flip = 180; return p; }

playCard({
  name: 'mahjong', music: 'mahjong', bar: '#1d7a50', colours: ['#ffd76a', '#ff8a8f', '#fff6e6', '#ff5a6a', '#9be8c6'], drift: { kind: 'paper', n: 14, colours: ['#ffd76a', '#ff8a8f', '#fff6e6', '#9be8c6'] },
  fonts: [['60px Brush', '食糊！'], ['900 60px Oleo', (c, L) => c.to + c.from + L.win], ['900 60px "Serif HK"', c => c.to + c.from + '送份生日賀卡畀你敬賀快樂']],
  make(C) {
    C.layer('felt', 'back'); P.rays = C.layer('rays', 'back'); P.walls = [0, 1].map(() => C.part('wall', 402, 92, 0, 0, { cls: 'wall' })); P.dice = C.part('dice', 86, 76, .5, .5, { cls: 'dice' }); P.halo = C.part(null, 300, 300, .5, .5, { cls: 'halo' });
    P.extra = ['plum', 'dots', 'fa', 'bamboo'].map(n => C.part('tile-' + n, 74, 106, .49, .415, { cls: 'extra' })); P.hello = [...'生日快樂'].map(c => tile(C, c, 78, 100, '', 'hello')); P.bird = C.part('sparrow', 142, 134, 84 / 142, 1, { cls: 'bird' }); P.party = C.part('sparrow-party', 172, 206, 84 / 172, 1, { cls: 'bird' });
    const r = document.createElement('div'); r.innerHTML = '<svg viewBox="-116 -40 232 86"><path d="M-112-34H112L98 0L112 34H-112L-98 0z" fill="#8f0f22" transform="translate(0 6)"/><path d="M-112-34H112L98 0L112 34H-112L-98 0z" fill="#d8243f"/><path d="M-104-28H104M-104 28H104" stroke="#f5bd48" stroke-width="2.600"/></svg><p></p>'; C.$('things').append(r); P.ribbon = C.part(null, 232, 86, .5, .47, { el: r, cls: 'ribbon' });
  },
  place(C) {
    const { W, H, st, sr, sb, sl, wide, X, Y, S } = C, key = C.card.to || '？'; if (shownAs !== key) { shownAs = key; names.forEach(n => { n.el.remove(); C.parts.splice(C.parts.indexOf(n), 1); }); rows = deal(key); names = (rows ? rows.flat() : [key]).map(c => tile(C, c, 124, 154, rows ? '' : 'wide', 'name')); if (C.phase === 'idle') names.forEach((n, i) => { n.o = i ? 0 : 1; }); }
    let nx, top, room, high, box, kb, foot, kh, mid; // the name: middle, top, width and height that it may take
    if (wide) { // the hand on the right, the words on the left
      const l = max(W * .03, sl + 70), lw = W * .5 - l - 6, r0 = W * .5, half = W - sr - r0; kh = min(lw / 366, H * .24 / 100); P.hello.forEach((t, i) => t.at(l + lw / 2 + (i - 1.5) * 90 * kh, st + 12 + 50 * kh, kh)); box = [l, st + 12 + 116 * kh, lw, H - sb - 40 - st - 12 - 116 * kh];
      const rk = min(H / 400, 1); P.ribbon.at(r0 + half / 2, st + 10 + 38 * rk, rk * .9); nx = r0 + half / 2; top = st + 14 + 78 * rk; kb = min(H / 560, half / 410); foot = H - 8 - sb * .5; high = foot - 186 * kb - top; room = half - 30; mid = [r0 + half * .5, H * .5, H / 400];
      C.introAt = [l, st + H * .16, lw, H * .42]; C.cueAt = [l, st + H * .62, lw, 34]; C.hintAt = [l, H - sb * .6 - 36, lw, 30]; const wk = half / 402 * 1.02; P.walls.forEach((w, i) => w.at(r0 + 4, i ? H - 62 * wk : -28 * wk, wk)); P.dice.at(r0 + half * .16, H * .58, mid[2]); P.bird.at(r0 + half * .82, H * .82, mid[2] * .95);
    } else {
      const e = max(14, sl + 10); kh = S; P.ribbon.at(W / 2, st + Y(58) * (1 - st / H), S); P.hello.forEach((t, i) => t.at(W / 2 + (i - 1.5) * 90 * S, Y(162) + (i % 3 ? 0 : 3 * S), S)); nx = W / 2; top = Y(162) + 68 * S; room = W - 2 * e; kb = S * .82; foot = H - max(16, sb + 6) - 50; high = 0; mid = [W / 2, Y(386), S];
      C.introAt = [e, st + Y(28), W - 2 * e, Y(168) - st - Y(28)]; C.hintAt = null; const wk = W / 402, low = min(Y(548), H - max(16, sb + 6) - 50 - 92 * wk - 34); C.cueAt = [e, low + 92 * wk + 2, W - 2 * e, 32]; P.walls.forEach((w, i) => w.at(0, i ? low : Y(178), wk)); P.dice.at(X(82), Y(486), S); P.bird.at(X(322), low + 10 * S, S * .95); box = [max(18, e), 0, W - 2 * max(18, e), 0];
    }
    P.kh = kh; const size = q => { // how large the tiles of the name can be
      const h0 = wide ? high : 160 * S * q; if (!rows) return [min(room, (wide ? 1.9 : 2.5) * h0), h0]; const most = max(...rows.map(r => r.length)); return [min(124 * S * (wide ? 1.2 : 1) * q, (room - (most - 1) * 6) / most - 2, (h0 - 14 * (rows.length - 1)) / rows.length / 1.36)]; };
    // upright, a long message makes the tiles and the sparrow a little smaller
    let q = 1, tw, th, end; for (; ; q -= .07) { [tw, th] = size(q); const all = rows ? rows.length * tw * 1.24 + (rows.length - 1) * tw * .17 : th; if (wide) { end = top + (high - all) / 2; } else { box[1] = top + all + 16 * S; box[3] = foot - 194 * kb * q - 8 * S - box[1]; end = top; } const s = C.para(box, { max: wide ? 21 : 23 * max(1, S) * C.big, v: .4 }); if (s >= 16 || wide || q < .74) break; }
    const kq = wide ? kb : kb * q; let n = 0; if (rows) rows.forEach((r, j) => { const gap = tw * (r.length > 3 ? 1.07 : 1.1); r.forEach((c, i) => { const t = names[n++]; t.w = 124; t.h = 154; t.at(nx + (i - (r.length - 1) / 2) * gap, end + tw * .62 + j * tw * 1.41, tw / 124); t.lean = r.length < 4 ? (i - (r.length - 1) / 2) * 2.4 : 0; t.el.style.fontSize = tw + 'px'; const b = t.el.querySelector('b'); b.style.fontSize = '.82em'; const w = b.offsetWidth; if (w > tw * .88) b.style.fontSize = .82 * tw * .88 / w + 'em'; }); });
    else { const t = names[0], h = th; t.w = tw; t.h = h; t.at(nx, end + h / 2, 1); t.lean = -1; t.el.style.fontSize = min(tw / 2.4, 110 * S) + 'px'; C.fit(t.el.querySelector('b'), key, [tw * .05, h * .08, tw * .9, h * .84], { max: 74 * S, lines: 3, lead: 1.14 }); t.wide = true; }
    P.hello.forEach(t => { t.el.style.fontSize = 78 * kh + 'px'; }); P.halo.at(nx, end + (rows ? rows.length * tw * .7 : th / 2), max(.6, (rows ? tw * max(...rows.map(r => r.length)) : tw) / 190)); C.$('stage').style.setProperty('--px', nx + 'px'); C.$('stage').style.setProperty('--py', end + tw * .5 + 'px');
    const cx = wide ? nx : W / 2; P.extra.forEach((t, i) => t.at(cx + [-155, -89, 90, 155][i] * (wide ? kb * 1.05 : S), foot - [84, 58, 58, 84][i] * kq, kq * .98)); P.bird.home2 = [cx, foot]; P.party.at(cx, foot, kq); P.foot = foot;
    const rb = P.ribbon, p = rb.el.querySelector('p'), zh = C.zh; p.textContent = C.L.win; const fs = (zh ? 56 : 27) * rb.k; p.style.fontSize = fs + 'px'; p.style.left = (rb.w * rb.k - p.offsetWidth) / 2 + 'px'; p.style.top = (rb.h * rb.k * .93 - p.offsetHeight) / 2 - 1 * rb.k + 'px';
    // the tile to turn over lies in the middle of the table: it is the first one of the name
    P.mid = mid; C.tapAt = [mid[0], mid[1] + 2 * S, (wide ? .36 * H : 114 * S)]; if (C.phase === 'idle') table(C);
  },
  reset(C) { sky.won = 0; taps = hop = 0; P.hello.forEach(t => { t.flip = 180; t.o = 0; }); names.forEach((t, i) => { t.flip = 180; t.o = i ? 0 : 1; }); P.extra.forEach(t => t.o = 0); P.party.o = P.ribbon.o = P.halo.o = 0; P.over = false; },
  begin(C) {
    const { M } = C, t = names[0], [mx, my, mk] = P.mid; M.clack(.9); M.chirp(.4, .3); C.to(t, { dy: my - t.y - 40 * mk, s: t.big * 1.06 }, .2, 'out'); C.to(t, { flip: 0 }, .5, 'both', .1); C.to(t, { dy: my - t.y }, .2, 'in', .5); C.later(.68, () => { M.clack(.9); M.note(4, 0, .6); C.stars(mx, my, 22, 330); hop = 1; });
    C.later(.95, () => { M.shuffle(18, .8); C.to(P.walls[0], { dy: -C.H * .6 }, .6, 'in'); C.to(P.walls[1], { dy: C.H * .6 }, .6, 'in'); C.to(P.dice, { dx: -C.W * .6, r: -300 }, .6, 'in'); C.to(sky, { won: 1 }, 1); });
    C.later(1.15, () => { C.to(t, { dx: 0, dy: 0, s: 1, r: t.lean }, .55, 'both'); names.slice(1).forEach((n, i) => { const side = (i % 2 ? 1 : -1) * C.W; n.dx = side; n.o = 1; n.r = side > 0 ? 40 : -40; C.to(n, { dx: 0, r: n.lean }, .5, 'out', .1 + i * .07); C.to(n, { flip: 0 }, .4, 'both', .5 + i * .09); C.later(.8 + i * .09, () => { M.clack(.6, C.pan(n.x)); M.note(2 + i, C.pan(n.x), .34); }); }); });
    const d = 1.75 + names.length * .09; P.hello.forEach((h, i) => { C.later(d + i * .2, () => { h.o = 1; h.dy = -h.y - 90 * h.k; C.to(h, { dy: 0 }, .34, 'in'); C.to(h, { flip: 0 }, .34, 'both', .04); }); C.later(d + .34 + i * .2, () => { M.clack(.8, C.pan(h.x)); M.note(i * 2, C.pan(h.x), .5); C.stars(h.x, h.y + 40 * h.k, 7, 190); h.push = 1; }); });
    C.later(d + 1.25, () => { // 食糊!
      Object.assign(P.ribbon, { o: 1, s: 2.2, r: 8 }); C.to(P.ribbon, { s: 1, r: -3 }, .3, 'in'); const b = P.bird; C.to(b, { dx: P.party.x - b.x, dy: P.party.y - b.y }, .45, 'both'); hop = 1;
    });
    C.later(d + 1.55, () => { M.sound('gong', .5); M.sound('clash', .34); M.sound('crackers', .34, 0, .05); P.ribbon.push = 1; C.stars(P.ribbon.x, P.ribbon.y, 26, 420); C.confetti(C.W * .1, C.H * .5, 34, 460); C.confetti(C.W * .9, C.H * .5, 34, 460); C.to(P.halo, { o: 1 }, .6); C.greet(.5, '#14693f'); });
    C.later(d + 1.75, () => { P.bird.o = 0; P.party.o = 1; P.over = true; hop = 1; M.chirp(0, .4); P.extra.forEach((t, i) => { t.o = 1; t.dy = 160 * t.k; C.to(t, { dy: 0 }, .5, 'pop', i * .08); }); });
  },
  note(C, m) { const t = P.extra[m % 4]; t.push = max(t.push || 0, .5); },
  step(C, dt) {
    const { T, S } = C, b = C.M.beat(), calm = C.calm; P.rays.style.opacity = sky.won; for (const t of [...names, ...P.hello]) { const r = `rotateX(${t.flip.toFixed(1)}deg)`; if (r !== t.f) t.turn.style.transform = t.f = r; t.push = (t.push || 0) * exp(-dt * 7); }
    if (C.phase === 'lit') { names.forEach((t, i) => { t.r = t.lean + (calm ? 0 : sin(T * 1.6 + i) * .7); t.s = 1 + .07 * t.push; }); P.hello.forEach((t, i) => { t.r = [-3, -1, 1, 3][i]; if (t.flip === 0) t.dy = calm ? 0 : -abs(t.push) * 9 * t.k; }); P.ribbon.s = 1 + .03 * C.beat + .12 * (P.ribbon.push = (P.ribbon.push || 0) * exp(-dt * 6)); }
    P.extra.forEach((t, i) => { t.push = (t.push || 0) * exp(-dt * 6); t.r = [-8, 5, -5, 9][i] + t.push * 8 * (i < 2 ? -1 : 1); if (C.phase === 'lit' && t.dy <= 1) t.dy = -t.push * 14 * t.k; });
    hop = max(0, hop - dt * 1.9); const up = sin(hop * PI) * 54 * S, q = b === null || calm ? 0 : b % 1, jig = C.phase === 'lit' ? abs(sin(q * PI)) * 7 * S : 0; if (P.over) { P.party.dy = -max(up, jig); P.party.r = b === null || calm ? 0 : sin(b * PI) * 4; P.party.sy = 1 - .05 * (q < .12 ? 1 : 0); } else if (C.phase === 'idle') { P.bird.dy = -up; P.bird.sy = 1 + (calm ? 0 : .018 * sin(T * 2.6)); P.bird.r = calm ? 0 : sin(T * .9) * 2; } if (C.phase === 'play' && C.T && !P.over) P.bird.r = hop > 0 ? sin(hop * 20) * 5 : 0;
  },
  tap(C, x, y) {
    const { M } = C; if (P.party.has(x, y, .45, .5)) { if (hop < .3) { hop = 1; M.chirp(C.pan(x), .42); C.stars(P.party.x, P.party.y - 120 * P.party.k, 10); } return; }
    const near = (ts, r) => ts.find(t => t.has(x, y, r)); let t = near(P.extra, .62); if (t) { t.push = 1; M.clack(.7, C.pan(x)); M.tinkle(P.extra.indexOf(t) + ++taps, C.pan(x)); return C.stars(x, y, 10); }
    t = near([...P.hello, ...names], .6); if (t && !t.busy) { t.busy = true; t.push = 1; M.clack(.8, C.pan(x)); C.to(t, { flip: -360 }, calm(C) ? .2 : .7, 'both'); C.later(.72, () => { t.flip = 0; t.busy = false; M.clack(.6, C.pan(x)); }); M.note([...P.hello, ...names].indexOf(t) + 1, C.pan(x), .45); return C.stars(x, y, 10); }
    if (P.ribbon.has(x, y)) { P.ribbon.push = 1; M.sound('gong', .4); return C.confetti(P.ribbon.x, P.ribbon.y, 30, 380); }
    M.tinkle(++taps, C.pan(x)); M.clack(.4); C.confetti(x, y, 16, 220);
  },
  progress: C => C.phase === 'lit' ? 1 : 0,
  state: C => { const idle = C.phase === 'idle', all = names.map(t => t.box(.5)); return { inside: !idle && names[0].wide ? { name: all[0] } : {}, tiles: idle ? [] : all, solid: (idle ? [...P.walls, names[0], P.bird] : [...P.hello, P.ribbon, ...P.extra, P.party, ...names]).map(p => p.box(p === P.ribbon ? .44 : p === P.party || p === P.bird ? .36 : .47, p === P.ribbon ? .36 : p === P.party ? .47 : undefined)), own: 'name hello', things: [...P.hello, P.ribbon, ...P.extra, P.party, ...names].map(p => p.mid.map(Math.round)) }; },
}, TXT);
const calm = C => C.calm;
function table(C) { const t = names[0], [mx, my, mk] = P.mid; t.big = t.wide ? min(1, 200 * mk / t.w) * 1 : 128 * mk / (124 * t.k); t.dx = mx - t.x; t.dy = my - t.y; t.s = t.big; t.r = -3; t.o = 1; }
