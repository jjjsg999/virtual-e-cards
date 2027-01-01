// Two very short games before the greeting, one for each Chinese New Year card. Made for people who have never played one: one finger, one thing to do, about five seconds.
// Nobody can lose. Every touch helps, wherever it lands, and if nobody touches the screen for half a minute the sheep do it by themselves.
import { NIAN } from './nian.js';

const { sin, cos, min, max, abs, pow, exp, hypot, random, PI } = Math, TAU = PI * 2;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ease = u => { u = clamp(u); return u * u * (3 - 2 * u); }, pop = u => { u = clamp(u); return 1 + 2.7 * pow(u - 1, 3) + 1.7 * pow(u - 1, 2); };
const WAIT = 30; // seconds without a touch before the sheep help, as the owner asked

/* 年獸 bites the cloud with the receiver's name. Three sheep chase him off: light, noise, and a red ribbon at full speed. */
export function nian(C) {
  const { M, big } = C, el = C.thing('nian', 'back'), paws = [-1, 1].map(s => C.thing('paw', 'front', C.pic('paw'))), order = [0, 1, 2];
  el.innerHTML = NIAN; C.sheep[0].el.append(C.pic('lantern', 'prop')); C.sheep[1].el.append(C.pic('crackers', 'prop'));
  let t = 0, done = [], last = 0, hurt = 0, moodUntil = 0, mood = 'o', alone = false, out = 0, freed = -1, beam = 0, aim = null, hitAt = -1, feed = -1;
  const look = (m, s = 0) => { mood = m; moodUntil = s ? t + s : 0; };
  const next = () => order.find(i => !done.includes(i));
  function act(i) {
    done.push(i); last = t; C.glow(null); const s = C.sheep[i];
    if (i === 0) { beam = 1; C.hop(s, .5); M.lamp(); later(.1, () => hit('w')); }
    if (i === 1) { C.hop(s, .5); M.bang(); for (let k = 0; k < 7; k++) later(.08 * k, () => C.bang(at(0)[0] + (random() * 200 - 20) * C.SV, at(0)[1] + (random() * 120 - 70) * C.SV)); later(.1, () => hit('w')); }
    if (i === 2) { aim = { s, t: 0 }; M.baa(2, 0); }
  }
  const plan = [], later = (s, f) => plan.push([t + s, f]);
  function hit(m) { hurt = 1; out++; look(m, .9); M.yelp(out); C.stars(...at(-30), 12); if (done.length === 3 && out === 3) { freed = t; feed = t; look('full'); M.free(); C.stars(...at(75), 26); later(.55, C.win); } else later(.35, () => C.glow(C.sheep[next()])); }
  // where he is now: dy is measured from the middle of his face
  const at = (dy = 0) => [el.now[0], el.now[1] + dy * el.now[2]];
  return {
    say: 'nian',
    begin() { C.sheep.forEach((s, i) => C.later(i * .12, () => C.wake(s, .35))); M.growl(.25); later(1.15, () => { C.glow(C.sheep[0]); last = t; }); C.nameIn(true); },
    touch(x, y, moved) { if (moved || t < .9 || aim || done.length >= 3 || t - last < .6 && done.length) return; alone = false; const s = C.sheepAt(x, y); act(s && !done.includes(s.i) ? s.i : next()); },
    progress: () => done.length / 3,
    step(dt, phase) {
      t += dt; for (let i = plan.length - 1; i >= 0; i--) if (plan[i][0] <= t) plan.splice(i, 1)[0][1]();
      if (phase === 'game' && t > 1.15 && !aim && done.length < 3 && t - last > (alone ? 1.3 : WAIT)) { alone = true; act(next()); } // once the sheep have started, they go on at a good pace
      if (moodUntil && t > moodUntil) look('o'); hurt *= exp(-dt * 5); beam = max(0, beam - dt * 1.5);
      if (aim) { aim.t += dt; if (aim.t > .34 && !aim.hit) { aim.hit = true; hit('x'); } if (aim.t > .8) { aim = null; C.sheep[2].dash = null; } else { const u = aim.t < .34 ? pow(aim.t / .34, .8) : 1 - ease((aim.t - .34) / .46), [x, y] = at(95); C.sheep[2].dash = [(x - C.sheep[2].x) * u, (y + 40 * C.SV - C.sheep[2].foot) * u, sin(u * PI * .5) * -16]; } }
    },
    draw(g) {
      const SV = C.SV, rise = pop(t / .9), K = (C.wide ? .68 : .86) * SV, away = freed < 0 ? 0 : ease((t - freed - .5) / 1.3);
      // he grows out from behind the hill, sinks a little with every hit, and stays at the end as the fourth guest
      const x0 = C.cx, y0 = mix(C.Y(700), C.wide ? C.H * .37 : C.Y(378), rise) + out * 7 * SV, kG = .46 * SV, yG = C.wide ? C.sheep[2].foot - 150 * C.sheep[2].k - 95 * kG : max(C.Y(440), C.end + 206 * kG + 4), k = mix(K, kG, away), x = mix(x0, C.cx, away) + sin(t * 46) * hurt * 9 * SV, y = mix(y0, yG, away) - sin(away * PI) * 30 * SV + (C.calm ? 0 : sin(t * 2.1) * 3 * SV) + hurt * 10 * SV;
      el.now = [x, y, k]; C.move(el, x, y, k * 380, k * 370, 190 / 380, 210 / 370, `rotate(${(sin(t * 1.7) * 2 + sin(t * 30) * hurt * 5).toFixed(2)}deg) scale(${(1 + .05 * hurt).toFixed(3)},${(1 - .07 * hurt).toFixed(3)})`); el.dataset.mood = mood;
      paws.forEach((p, i) => { const s = i ? 1 : -1, px = x + s * 128 * k, py = mix(C.Y(560), C.Y(C.wide ? 490 : 484), clamp(t / .7)) + away * 90 * SV; p.style.opacity = 1 - away; C.move(p, px, py + hurt * 6 * SV, 72 * K, 52 * K, .5, .5); });
      // the name: in his teeth, then home to its place in the greeting
      const go = freed < 0 ? 0 : ease((t - freed) / .95), bx = big.offsetLeft + C.words.offsetLeft + big.offsetWidth / 2, by = big.offsetTop + C.words.offsetTop + big.offsetHeight / 2, k0 = min(1, 196 * K / big.offsetWidth, 92 * K / big.offsetHeight), m = [x, y + 84 * k];
      big.style.transform = go >= 1 ? '' : `translate(${mix(m[0] - bx, 0, go).toFixed(1)}px,${(mix(m[1] - by, 0, go) - sin(go * PI) * 26 * SV).toFixed(1)}px) scale(${mix(k0, 1, go).toFixed(3)}) rotate(${(sin(t * 2.6) * 3 * (1 - go) + sin(t * 30) * hurt * 6).toFixed(2)}deg)`;
      if (beam > 0) { const s = C.sheep[0], a = [s.x - 4 * s.k, s.foot - 118 * s.k - s.now], b = at(-20); g.save(); g.globalAlpha = .8 * ease(beam * 1.6); const l = g.createLinearGradient(...a, ...b); l.addColorStop(0, '#fff6c8'); l.addColorStop(1, '#ffd84a88'); g.fillStyle = l; const n = Math.atan2(b[1] - a[1], b[0] - a[0]) + PI / 2, w = 110 * K; g.beginPath(); g.moveTo(...a); g.lineTo(b[0] + cos(n) * w, b[1] + sin(n) * w); g.lineTo(b[0] - cos(n) * w, b[1] - sin(n) * w); g.fill(); g.restore(); }
      const f = feed < 0 ? 1 : (t - feed) / .3; if (f < 1) { const [fx, fy] = at(45), s = C.sheep[2]; g.save(); g.translate(mix(s.x, fx, f), mix(s.foot - 120 * s.k, fy, f) - sin(f * PI) * 30 * SV); g.fillStyle = '#d98b2b'; g.beginPath(); g.ellipse(0, 4 * SV, 40 * K, 20 * K, 0, 0, TAU); g.fill(); g.fillStyle = '#f3b55a'; g.beginPath(); g.ellipse(0, 0, 40 * K, 19 * K, 0, 0, TAU); g.fill(); g.restore(); }
    },
    tap(x, y) { const [nx, ny] = at(-20); if (hypot(x - nx, y - ny) > 95 * el.now[2]) return false; hurt = .8; M.munch(); C.stars(nx, ny - 60 * el.now[2], 8); return true; },
    end() { el.remove(); paws.forEach(p => p.remove()); C.sheep.forEach(s => { s.el.querySelector('.prop')?.remove(); s.dash = null; }); big.style.transform = ''; },
  };
}

/* The wool comes off under a finger and floats up to become the cloud with the receiver's name. */
export function wool(C) {
  const { M, big } = C, s = C.sheep[2], shorn = C.pic('sheep-shorn', 'up shorn'), jumper = C.pic('sheep-jumper', 'up jumper'); s.el.append(shorn, jumper); s.el.classList.add('trim');
  const tufts = []; for (const [n, y, x0, x1] of [[5, -26, -66, 22], [6, 2, -82, 36], [6, 28, -78, 40], [4, 50, -52, 26]]) for (let i = 0; i < n; i++) tufts.push({ x: mix(x0, x1, i / (n - 1)), y: y + (i % 2) * 7, r: 25 + (i * 7 % 5), a: i, off: -1, in: false, d: .6 + random() * .25, w: random() * 2 - 1 }); tufts.sort((a, b) => a.y - b.y);
  let t = 0, last = 0, landed = 0, auto = 0, used = false, bare = -1, dressed = -1, hint = 0, gust = 0;
  const big2 = () => (1 + .55 * ease((t - .05) / .6)) - .55 * (dressed < 0 ? 0 : ease((t - dressed - .45) / .8)), spot = f => [s.x + s.ox + f.x * s.k * big2(), s.foot - (84 - f.y) * s.k * big2()];
  const left = () => tufts.filter(f => f.off < 0);
  function off(f) { if (f.off >= 0) return; f.off = t; f.from = spot(f); if (used && left().length < tufts.length - 5) C.say(null); M.snip(tufts.length - left().length); s.hit = max(s.hit, .25); }
  return {
    say: 'wool',
    begin() { C.wake(s, .35); C.nameIn(false); },
    touch(x, y, moved) { // a stroke takes what it passes over, a tap takes the nearest handful: both work
      if (t < .5 || bare >= 0) return; last = t; used = true; const R = 31 * s.k * big2(), near = left().map(f => [hypot(spot(f)[0] - x, spot(f)[1] - y), f]).sort((a, b) => a[0] - b[0]);
      if (moved) near.filter(n => n[0] < R * 1.15).forEach(n => off(n[1])); else near.slice(0, 5).forEach((n, i) => C.later(i * .05, () => off(n[1])));
    },
    progress: () => landed / tufts.length,
    step(dt, phase) {
      t += dt; s.zoom = big2(); s.ox = (C.cx - s.x) * (s.zoom - 1) / .55;
      if (phase !== 'game') return;
      if (t > .6 && left().length && t - max(last, .6) > (used && left().length < 5 ? 1.2 : WAIT)) { /* the last few tufts fall off by themselves */ auto += dt; if (auto > .11) { auto = 0; off(left()[Math.floor(random() * left().length)]); } }
      for (const f of tufts) if (f.off >= 0 && !f.in && t - f.off > f.d) { f.in = true; landed++; gust = 1; M.puffIn(landed); }
      gust *= exp(-dt * 9); hint = used ? max(0, hint - dt * 3) : min(1, hint + dt * 2);
      if (!left().length && bare < 0) { bare = t; M.shiver(); C.say(null); }
      if (bare >= 0 && landed === tufts.length && dressed < 0) { C.nameOut(); if (t - bare > .95) { dressed = t; s.el.classList.add('warm'); C.hop(s, .45); M.dressed(); C.stars(s.x + s.ox, s.foot - 90 * s.k * s.zoom, 22); C.win(); } }
      s.shake = bare >= 0 && dressed < 0 ? sin(t * 62) * 2.6 * s.k : 0;
    },
    draw(g) {
      const q = s.k * big2(), bx = big.offsetLeft + C.words.offsetLeft + big.offsetWidth / 2, by = big.offsetTop + C.words.offsetTop + big.offsetHeight / 2, puff = (x, y, r, a, o = 1) => { g.globalAlpha = o; for (const [c, dy] of [['#ecccb9', r * .16], ['#fffaf0', 0]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 6; i++) { const b = a + i / 6 * TAU, X = x + cos(b) * r * .56, Y = y + dy + sin(b) * r * .5; g.moveTo(X + r * .5, Y); g.arc(X, Y, r * .5, 0, TAU); } g.moveTo(x + r * .6, y + dy); g.arc(x, y + dy, r * .6, 0, TAU); g.fill(); } g.globalAlpha = 1; };
      if (dressed < 0) C.cloudAt(landed / tufts.length, gust);
      g.save(); // the wool still on the sheep must not cover its face
      for (const [x, y, rx, ry] of [[46, -16, 32, 46], [46, 33, 28, 24]]) { g.beginPath(); g.rect(0, 0, C.W, C.H); g.ellipse(s.x + s.ox + x * q, s.foot - (84 - y) * q - s.now, rx * q, ry * q, 0, 0, TAU); g.clip('evenodd'); }
      for (const f of tufts) if (f.off < 0) { const [x, y] = spot(f); puff(x + (s.shake || 0), y - s.now, f.r * q, f.a + sin(t * 2 + f.a) * .08); if (f.a % 2 === 0) { g.strokeStyle = '#e3b9a8'; g.lineWidth = 3 * q; g.lineCap = 'round'; g.beginPath(); g.arc(x + (s.shake || 0), y - s.now, 7 * q, 2.6, 7.6); g.arc(x + 2 * q, y - s.now + 1 * q, 3.4 * q, 1.3, 4.2); g.stroke(); } } g.restore();
      for (const f of tufts) if (f.off >= 0 && !f.in) { const u = (t - f.off) / f.d, e = ease(u), x = mix(f.from[0], bx + f.w * big.offsetWidth * .28, e) + sin(u * PI) * f.w * 46 * C.SV, y = mix(f.from[1], by, e); puff(x, y, mix(f.r * q, 15 * C.SV, e), f.a + u * 4, clamp((1 - u) * 6)); }
      if (hint > 0 && bare < 0 && t > .6) { const u = (t * .62) % 1, a = ease(u), X = v => s.x + s.ox + mix(-72, 30, v) * q, Y = v => s.foot - (84 - sin(v * PI * 2) * 20 - 8) * q; g.globalAlpha = hint * sin(u * PI); g.lineCap = 'round'; g.strokeStyle = '#8a1420'; g.lineWidth = 7 * C.SV; g.globalAlpha *= .35; g.beginPath(); for (let v = max(0, a - .4); v <= a; v += .04) g.lineTo(X(v), Y(v)); g.stroke(); g.globalAlpha = hint * sin(u * PI); C.hand(g, X(a), Y(a), 1.05 * C.SV); g.globalAlpha = 1; }
    },
    tap: () => false,
    end() { shorn.remove(); jumper.remove(); s.el.classList.remove('trim', 'warm'); s.zoom = 1; s.ox = s.shake = 0; },
  };
}
