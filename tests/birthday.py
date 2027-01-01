# The four birthday cards, played to the end on every iPhone screen from iPhone 14 on, with short, long and Chinese names.
# Also what was promised for people in their 60s and 70s: one thing to do, every touch helps, nobody is hurried, and the card goes on by itself after 30 seconds.
# Run `npm run dev` first, then `python3 tests/birthday.py` (CARD=birthday-cake for one card). Time is stepped here, so a card takes a second.
import os, sys
from urllib.parse import urlencode
from playwright.sync_api import sync_playwright
SITE, OUT = os.environ.get('SITE', 'http://127.0.0.1:8790'), os.environ.get('OUT', '/tmp'); ALL = ['birthday-monkeys', 'birthday-cake', 'birthday-neon', 'birthday-mahjong']; CARDS = [os.environ['CARD']] if os.environ.get('CARD') else ALL
PHONES = {'14, 15, 16e': (390, 844), '16 Pro, 17': (402, 874), 'Air': (420, 912), '16 Pro Max, 17 Pro Max': (440, 956)}; HOW = {'Safari': (180, 0, 0), 'inside an app': (116, 0, 0), 'full screen': (0, 59, 34)}
LONG = 'Wishing you a year of good health, long walks, good soup and many more family dinners around the same table together.'
WHO = {'short': dict(to='Mia', lang='en', **{'from': 'Leo'}), 'long': dict(to='Grandma, Grandpa & Uncle Maximilian', lang='en', msg=LONG, **{'from': 'Alexandra, Ben & the children'}), 'wide word': dict(to='Wilhelmina-Montgomery', lang='en', **{'from': 'WWWWWWWWWW'}), 'two words': dict(to='Uncle Kenneth', lang='en', **{'from': 'Auntie May'}),
       'zh': dict(to='嫲嫲', lang='zh', **{'from': '阿傑'}), 'zh six': dict(to='李家各位親友', lang='zh', **{'from': '阿美'}), 'zh long': dict(to='陳家各位叔伯兄弟姊妹同埋細路仔', lang='zh', msg='祝大家新一年身體健康，工作順利，學業進步，出入平安，日日都食得好瞓得好笑口常開，得閒記得返嚟飲茶食飯傾吓偈。', **{'from': '阿傑同芳姨一家大細'})}
CLOCK = "(()=>{let q=[],t=0;window.requestAnimationFrame=f=>(q.push(f),q.length);window.tick=s=>{for(let i=0,n=Math.round(s*60);i<n;i++){t+=1000/60;const r=q;q=[];r.forEach(f=>f(t))}}})()"
LOOK = """([ST, SR, SB, SL]) => { const s = card.state(), out = [], $ = id => document.getElementById(id), idle = s.phase === 'idle', box = {}, own = s.own.split(' ');
  const text = id => { const q = []; const w = document.createTreeWalker($(id), 4); while (w.nextNode()) { if (!w.currentNode.data.trim()) continue; const r = document.createRange(), d = w.currentNode.data, a = d.length - d.trimStart().length; r.setStart(w.currentNode, a); r.setEnd(w.currentNode, d.trimEnd().length); for (const c of r.getClientRects()) if (c.width > 1) { const cut = Math.max(0, c.height - parseFloat(getComputedStyle(w.currentNode.parentNode).fontSize) * 1.02) / 2; q.push({ l: c.left, r: c.right, t: c.top + cut, b: c.bottom - cut }); } } return q; };
  for (const id of idle ? ['intro', 'cue'] : ['name', 'msg', 'sign', 'hello', 'hint']) { const q = text(id); if (!q.length) { out.push(id + ' is empty'); continue; } box[id] = q; for (const r of q) if (r.l < 4 + SL || r.r > s.W - 4 - SR || r.t < ST - 1 || r.b > s.H - SB) { out.push(id + ' leaves the screen ' + JSON.stringify(r)); break; }
    const px = parseFloat(getComputedStyle($(id).querySelector('b,span') || $(id)).fontSize), least = { intro: 17, cue: 18, msg: 14.5, sign: 14, hint: 13, name: 15, hello: 20 }[id]; if (px < least) out.push(id + ' is small: ' + px.toFixed(1)); }
  const hit = (a, b, e = 0) => a.l < b.r - e && b.l < a.r - e && a.t < b.b - e && b.t < a.b - e, R = ([l, t, r, b]) => ({ l, t, r, b });
  for (const [id, b] of Object.entries(idle ? {} : s.inside)) for (const q of box[id]) if (q.l < b[0] - 1 || q.r > b[2] + 1 || q.t < b[1] - 3 || q.b > b[3] + 3) { out.push(id + ' leaves its place ' + JSON.stringify([q, b])); break; }
  for (const t of s.tiles || []) if (t[0] < SL - 2 || t[2] > s.W - SR + 2 || t[3] > s.H) out.push('a tile leaves the screen ' + t);
  for (const id of Object.keys(box)) if (!own.includes(id)) s.solid.forEach((p, i) => { if (p && box[id].some(q => hit(q, R(p), 3))) out.push(id + ' touches picture ' + i + ' ' + JSON.stringify([box[id], p])); });
  const ids = Object.keys(box); ids.forEach((a, i) => ids.slice(i + 1).forEach(b => { if (box[a].some(q => box[b].some(r => hit(q, r, 2)))) out.push(a + ' over ' + b); }));
  for (const id of ['mute', 'again']) { const e = $(id); if (e.hidden) { if (!idle) out.push('no ' + id + ' button'); continue; } const r = e.getBoundingClientRect(), q = { l: r.left, r: r.right, t: r.top, b: r.bottom }; for (const w of ids) if (box[w].some(x => hit(x, q))) out.push(w + ' under the ' + id + ' button'); }
  if (idle) { const r = $('tap').getBoundingClientRect(); if (r.width < 48 || r.left < 0 || r.right > s.W || r.top < 0 || r.bottom > s.H) out.push('the place to tap is off the screen'); for (const q of box.intro) if (hit(q, { l: r.left, r: r.right, t: r.top, b: r.bottom }, 4)) { out.push('first line touches the ring'); break; } }
  if (document.fonts.status !== 'loaded') out.push('lettering not loaded'); if (document.documentElement.outerHTML.includes('create')) out.push('the receiver can see the creation page'); return out }"""
bad = n = 0
def ok(what, cond):
    global bad; print(('ok   ' if cond else 'FAIL ') + what, flush=True); bad += not cond
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    def start(card, w, h, who, ins=(0, 0, 0, 0)):
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True); c.add_init_script(CLOCK); g = c.new_page(); g.on('pageerror', lambda e: ok(card + ': page error ' + str(e), False))
        if any(ins): c.new_cdp_session(g).send('Emulation.setSafeAreaInsetsOverride', {'insets': dict(zip(('top', 'right', 'bottom', 'left'), ins))})
        g.goto(SITE + '/' + card + '/?' + urlencode(who)); g.wait_for_function("window.card && document.fonts.status === 'loaded'"); g.wait_for_timeout(260); g.evaluate('tick(.2)'); g.wait_for_timeout(60); return g
    go = lambda g: g.evaluate("document.getElementById('tap').click()")
    def play(g): # one tap, then a touch now and again, as a person would
        go(g)
        for i in range(24):
            g.evaluate('tick(.4)'); s = g.evaluate('card.state()')
            if s['phase'] == 'lit': break
            g.evaluate("document.getElementById('stage').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 200, clientY: 300 }))")
        return s
    for card in CARDS:
        for phone, (w, h) in PHONES.items():
            for how, (gone, st, sb) in HOW.items():
                for side in (False, True):
                    if side and how == 'inside an app': continue
                    W, H, ins = (h, w - (50 if gone else 0), (0, 59, 21, 59)) if side else (w, h - gone, (st, 0, sb, 0))
                    for name, who in WHO.items():
                        g = start(card, W, H, who, ins); out = ['before: ' + x for x in g.evaluate(LOOK, list(ins))]; play(g); g.evaluate('tick(7)'); g.add_style_tag(content='*{transition:none!important;animation:none!important}'); g.wait_for_timeout(40); out += g.evaluate(LOOK, list(ins)); n += 1
                        if out: bad += 1; print('FAIL', card, phone, how, '| sideways |' if side else '|', name, out, flush=True)
                        g.context.close()
        # nobody is hurried
        g = start(card, 390, 664, WHO['zh']); s = lambda: g.evaluate('card.state()'); g.evaluate('tick(29)'); ok(card + ': nothing happens by itself for 29 seconds', s()['phase'] == 'idle')
        g.evaluate('tick(13)'); x = s(); ok(card + ': then it plays by itself, without sound', x['phase'] == 'lit' and x['sound'] == 'none'); ok(card + ': and says how to hear the music', '音樂' in g.inner_text('#hint'))
        g.touchscreen.tap(200, 300); g.wait_for_timeout(300); g.evaluate('tick(.5)'); x = s(); ok(card + ': one tap brings the music', x['sound'] == 'running' and x['playing']); ok(card + ': and the hint changes', '音樂' not in g.inner_text('#hint')); g.context.close()
        # a person playing
        g = start(card, 390, 664, WHO['zh']); x = play(g); ok(f"{card}: done in {x['played']:.1f} seconds", x['phase'] == 'lit' and x['played'] < 10); ok(card + ': with music', x['playing']); g.evaluate('tick(8)')
        for q in s()['things'] * 2 + [[200, 20], [30, 640], [380, 330]]: g.touchscreen.tap(min(388, max(2, q[0])), min(590, max(2, q[1]))); g.evaluate('tick(.35)')
        x = s(); ok(card + ': everything can be touched', x['phase'] == 'lit' and x['sparks'] + x['bits'] > 0)
        g.tap('#mute'); ok(card + ': the sound can be turned off', g.get_attribute('#mute', 'aria-pressed') == 'true'); g.tap('#again'); g.evaluate('tick(.1)'); ok(card + ': and it can be played again', s()['phase'] == 'play'); play(g); g.evaluate('tick(7)'); ok(card + ': to the end', s()['phase'] == 'lit' and not g.evaluate(LOOK, [0, 0, 0, 0])); g.context.close()
        if card == 'birthday-cake':
            g = start(card, 390, 664, WHO['zh']); go(g); g.evaluate('tick(.5)'); ok(card + ': the first tap lights one candle', s()['progress'] == .2); g.touchscreen.tap(60, 620); g.evaluate('tick(.1)'); g.touchscreen.tap(20, 40); g.evaluate('tick(.5)'); g.touchscreen.tap(380, 200); g.evaluate('tick(.5)'); ok(card + ': every touch lights another, wherever it lands', .5 < s()['progress'] < .9)
            g.evaluate('tick(25)'); ok(card + ': the candles wait', s()['progress'] < .9); g.evaluate('tick(12)'); ok(card + ': then the rest light themselves', s()['phase'] == 'lit'); g.context.close()
        # links: a real one shows both names, a broken one says so and plays nothing
        c = b.new_context(viewport={'width': 390, 'height': 664}, has_touch=True, is_mobile=True, locale='en'); q = c.new_page(); q.on('pageerror', lambda e: ok(card + ': page error ' + str(e), False))
        for broken in ('', '?to=Mia', '?from=Leo', '#for-zzzz'): q.goto('about:blank'); q.goto(f'{SITE}/{card}/{broken}'); q.wait_for_timeout(500); q.mouse.click(195, 330); q.wait_for_timeout(200); ok(f'{card}: no card without both names {broken}', q.is_hidden('#tap') and 'missing a name' in q.inner_text('#intro').replace('\n', ' ') and q.evaluate('card.state().phase') == 'idle')
        link = q.evaluate("import('/shared/link.js').then(m => m.pack({ lang: 'zh', to: '嫲嫲 😊', from: 'Ken & 阿傑', msg: '食多啲！' }))"); q.goto('about:blank'); q.goto(f'{SITE}/{card}/#{link}'); q.wait_for_timeout(700); ok(card + ': a link opens with both names and the message', all(w in ''.join(q.inner_text('#intro').split()) for w in ('嫲嫲', 'Ken&阿傑')) and q.text_content('#msg').replace('\u200b', '') == '食多啲！' and '嫲' in q.text_content('#name')); c.close()
        t = b.new_page(); text = ''.join(t.request.get(f'{SITE}/{f}').text() for f in (card + '/', card + '/words.js', 'birthday/words.js')); ok(card + ': no words that look like a scam', not any(w in text for w in ('驚喜', 'surprise', 'Surprise'))); t.close()
    b.close()
print(n, 'screens played,', 'all good' if not bad else f'{bad} faults'); sys.exit(bool(bad))
