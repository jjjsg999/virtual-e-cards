# Every iPhone screen from iPhone 14 on, with short, long and Chinese names: no words cut off, none touching the pictures or the buttons.
# Run `npm run dev` first, then `python3 tests/phones.py`. CARD=chinese-new-year checks that card, without it the Christmas card. The birthday cards are also played to the end in tests/birthday.py.
import os
from urllib.parse import urlencode
from playwright.sync_api import sync_playwright
SITE, OUT = os.environ.get('SITE', 'http://127.0.0.1:8790'), os.environ.get('OUT', '/tmp')
CARD = os.environ.get('CARD', 'christmas')
PHONES = {'14, 15, 16e': (390, 844), '14 Pro, 15 Pro, 16': (393, 852), '16 Pro, 17, 17 Pro': (402, 874), 'Air': (420, 912), '14 Plus': (428, 926), '15 Plus, 15 Pro Max, 16 Plus': (430, 932), '16 Pro Max, 17 Pro Max': (440, 956)}
# what is left of the screen: height taken by the app around the page, then the notch and home bar areas that the page must keep clear
HOW = {'Safari, bars showing': (180, 0, 0), 'inside an app': (116, 0, 0), 'Safari, bars small': (95, 0, 34), 'full screen': (0, 59, 34)}
LONG = 'Wishing you a year of good health, long walks, good soup and many more family dinners around the same table together.'
CARDS = {'short': dict(to='Mia', **{'from': 'Leo'}, lang='en'), 'long': dict(to='Grandma, Grandpa & Uncle Maximilian', **{'from': 'Alexandra, Ben & the children'}, msg=LONG, lang='en'),
         'wide word': dict(to='Wilhelmina-Montgomery', **{'from': 'WWWWWWWWWW'}, lang='en'), 'zh': dict(to='嫲嫲', **{'from': '阿傑'}, lang='zh'), 'zh long': dict(to='陳家各位叔伯兄弟姊妹同埋細路仔', **{'from': '阿傑同芳姨一家大細'}, msg='祝大家新一年身體健康，工作順利，學業進步，出入平安，日日都食得好瞓得好笑口常開，得閒記得返嚟飲茶食飯傾吓偈。', lang='zh')}
LOOK = '''() => { const s = card.state(); if (s.kind === 'birthday') { const out = [], box = {}; for (const id of ['intro', 'cue', 'msg', 'sign', 'hint', 'tap']) { if (s.own.split(' ').includes(id)) continue; /* the tram has not brought it yet */ const r = document.createRange(), e = document.getElementById(id); r.selectNodeContents(e); const q = id === 'tap' ? [e.getBoundingClientRect()] : [...r.getClientRects()].filter(c => c.width > 1); if (!q.length) { out.push(id + ' is empty'); continue }
    const b = box[id] = { l: Math.min(...q.map(c => c.left)), r: Math.max(...q.map(c => c.right)), t: Math.min(...q.map(c => c.top)), b: Math.max(...q.map(c => c.bottom)) }; if (b.l < 4 + SL || b.r > s.W - 4 - SR || b.t < ST - 8 || b.b > s.H - SB + 8) out.push(id + ' leaves the screen ' + JSON.stringify(b)) }
    if (document.fonts.status !== 'loaded') out.push('lettering not loaded'); if (document.documentElement.outerHTML.includes('create')) out.push('the receiver can see the creation page'); return { out, TH: 0, name: getComputedStyle(document.getElementById('name')).fontSize } }
  const out = [], R = id => { const r = document.createRange(); r.selectNodeContents(document.getElementById(id)); return [...r.getClientRects()].filter(q => q.width) };
  const k = Math.min(1.35, Math.max(.72, s.TH / 420)), starTop = s.by - s.TH * 1.02 - 34 * k, box = {};
  for (const id of ['intro', 'hello', 'year', 'name', 'msg', 'sign', 'hint', 'tap']) { const e = document.getElementById(id); if (!e) { if (id !== 'year') out.push('no ' + id); continue } const q = id === 'tap' && !e.textContent ? [e.getBoundingClientRect()] : R(id); if (!q.length) { out.push(id + ' is empty'); continue }
    box[id] = { l: Math.min(...q.map(r => r.left)), r: Math.max(...q.map(r => r.right)), t: Math.min(...q.map(r => r.top)), b: Math.max(...q.map(r => r.bottom)) };
    if (box[id].l < 6 + SL || box[id].r > s.W - 6 - SR || box[id].t < ST || box[id].b > s.H - SB) out.push(id + ' leaves the screen ' + JSON.stringify(box[id])) }
  if (s.low) { if (box.sign.b > s.low + 1) out.push('words reach the sheep by ' + (box.sign.b - s.low)); if (!s.wide && box.intro.b > s.H * .62) out.push('first line reaches the sheep');
    for (const [x, y, , , r] of s.lanterns) { const at = s.wide ? r : r * .8; for (const id of ['intro', ...(s.wide ? ['hello', 'name', 'msg'] : [])]) if (box[id].l < x + at && box[id].r > x - at && box[id].t < y + at * 2 && y > 0) out.push(id + ' under a lantern') }
    const day = s.wide ? [] : [[40, 58], [362, 64]]; for (const [x, y] of day) { const k = Math.min(s.W / 402, s.H / 760), X = s.W * x / 402, r = 42 * .65 * k; if (box.hello.l < X + r && box.hello.r > X - r) out.push('title under a lantern') }
    const w = document.getElementById('wool').getBoundingClientRect(); if (box.name.l < w.left + 8 || box.name.r > w.right - 8 || w.left < 4 + SL || w.right > s.W - 4 - SR) out.push('the name leaves its cloud') }
  else if (!s.wide) { if (box.sign.b > starTop - 1) out.push('words touch the star by ' + (box.sign.b - starTop)); if (box.intro.b > s.by - s.TH) out.push('first line touches the tree') }
  else if (box.sign.b > s.by - s.H * .05) out.push('words reach the snow by ' + (box.sign.b - s.by + s.H * .05));
  const hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  for (const id of ['mute', 'again']) { const e = document.getElementById(id), was = e.hidden; e.hidden = false; const r = e.getBoundingClientRect(), q = { l: r.left, r: r.right, t: r.top, b: r.bottom }; e.hidden = was;
    if (r.left < 4 || r.right > s.W - 4 || r.bottom > s.H) out.push(id + ' leaves the screen'); for (const w of ['hint', 'tap', 'sign', 'msg']) if (hit(box[w], q)) out.push(w + ' under the ' + id + ' button') }
  for (const a of ['hello', 'name', 'msg']) for (const b of ['hint']) if (hit(box[a], box[b])) out.push(a + ' under ' + b);
  if (!document.fonts.check('900 60px Oleo') || s.low && !document.fonts.check('60px Brush', '三羊啓泰')) out.push('lettering not loaded');
  if (document.documentElement.outerHTML.includes('create')) out.push('the receiver can see the creation page');
  return { out, TH: Math.round(s.TH), name: getComputedStyle(document.getElementById('name')).fontSize } }'''
bad = n = 0
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for phone, (w, h) in PHONES.items():
        for how, (gone, st, sb) in HOW.items():
            for side in (False, True):
                W, H = (h, w - (0 if how == 'full screen' else 50)) if side else (w, h - gone); ins = dict(top=0, bottom=21, left=59, right=59) if side else dict(top=st, bottom=sb, left=0, right=0)
                if side and how in ('inside an app', 'Safari, bars small'): continue
                c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=3, is_mobile=True, has_touch=True); g = c.new_page(); g.on('pageerror', lambda e: print('PAGE ERROR', e))
                c.new_cdp_session(g).send('Emulation.setSafeAreaInsetsOverride', {'insets': ins})
                for name, q in CARDS.items():
                    g.goto('about:blank'); g.goto(SITE + '/' + CARD + '/?' + urlencode(q)); g.add_style_tag(content='#hello.off{transform:none!important;transition:none!important}#wool{transform:none!important;transition:none!important}'); g.wait_for_timeout(450)
                    r = g.evaluate(LOOK.replace('SL', str(ins['left'])).replace('SR', str(ins['right'])).replace('ST', str(ins['top'])).replace('SB', str(ins['bottom']))); n += 1
                    if r['out']: bad += 1; print('FAIL', phone, '|', how, '| sideways' if side else '|', name, r)
                c.close()
    b.close()
print(n, 'screens checked,', bad, 'with a fault')
