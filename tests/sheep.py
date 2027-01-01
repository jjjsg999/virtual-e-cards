# The games of the two Chinese New Year cards on every iPhone screen from iPhone 14 on: the instruction can be read, and nothing important is hidden.
# Also that nobody is hurried: the sheep wait 30 seconds, then they finish by themselves. Time is stepped here, so a run takes seconds.
# Run `npm run dev` first, then `python3 tests/sheep.py`.
import os
from urllib.parse import urlencode
from playwright.sync_api import sync_playwright
SITE, OUT = os.environ.get('SITE', 'http://127.0.0.1:8790'), os.environ.get('OUT', '/tmp')
PHONES = {'14, 15, 16e': (390, 844), '16 Pro, 17': (402, 874), 'Air': (420, 912), '16 Pro Max, 17 Pro Max': (440, 956)}; GONE = {'Safari': 180, 'inside an app': 116, 'full screen': 0}
WHO = {'zh': dict(to='嫲嫲', lang='zh', **{'from': '阿傑'}), 'en': dict(to='Mia', lang='en', **{'from': 'Leo'}), 'zh long': dict(to='陳家各位叔伯兄弟姊妹同埋細路仔', lang='zh', **{'from': '阿傑同芳姨一家大細'}), 'en long': dict(to='Grandma, Grandpa & Uncle Maximilian', lang='en', **{'from': 'Alexandra, Ben & the children'})}
CLOCK = "(()=>{let q=[],t=0;window.requestAnimationFrame=f=>(q.push(f),q.length);window.tick=s=>{for(let i=0,n=Math.round(s*60);i<n;i++){t+=1000/60;const r=q;q=[];r.forEach(f=>f(t))}}})()"
LOOK = """() => { const s = card.state(), out = [], box = e => { const r = document.createRange(); r.selectNodeContents(e); const q = [...r.getClientRects()].filter(c => c.width); return { l: Math.min(...q.map(c => c.left)), r: Math.max(...q.map(c => c.right)), t: Math.min(...q.map(c => c.top)), b: Math.max(...q.map(c => c.bottom)) } }, $ = id => document.getElementById(id);
  const say = box($('say')), px = parseFloat(getComputedStyle($('say')).fontSize); if (say.l < 6 || say.r > s.W - 6 || say.t < 0) out.push('the instruction leaves the screen ' + JSON.stringify(say)); if (px < 20) out.push('the instruction is small: ' + px);
  for (const [x, y, , , r] of s.lanterns) if (y > 0 && say.l < x + r * .9 && say.r > x - r * .9 && say.t < y + r * .7 && say.b > y - r * .7) out.push('the instruction touches a lantern');
  if (s.game === 'nian') { const n = $('big').getBoundingClientRect(), h = document.querySelector('.nian').getBoundingClientRect(); if (n.left < 0 || n.right > s.W || n.bottom > s.H) out.push('the name leaves the screen'); if (say.b > h.top + h.height * .16 && !s.wide) out.push('the instruction covers the Nian by ' + (say.b - h.top - h.height * .16)); if (s.wide && say.r > h.left + h.width * .08) out.push('the instruction covers the Nian') }
  else { const [x, y] = s.sheep[2]; if (!s.wide && say.b > y - 40) out.push('the instruction covers the sheep') }
  return out }"""
bad = n = 0
def ok(what, cond):
    global bad; print(('ok   ' if cond else 'FAIL ') + what); bad += not cond
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    def start(card, w, h, who):
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True); c.add_init_script(CLOCK); g = c.new_page(); g.on('pageerror', lambda e: ok('page error ' + str(e), False)); g.goto(SITE + '/' + card + '/?' + urlencode(who)); g.wait_for_timeout(350); g.evaluate('tick(.2)'); g.wait_for_timeout(120); g.evaluate("document.getElementById('tap').click(); tick(2)"); return g
    for card in ('chinese-new-year', 'chinese-new-year-wool'):
        for phone, (w, h) in PHONES.items():
            for how, gone in GONE.items():
                for side in (False, True):
                    if side and how == 'inside an app': continue
                    for name, who in WHO.items():
                        g = start(card, *((h, w - (50 if gone else 0)) if side else (w, h - gone)), who); out = g.evaluate(LOOK); n += 1
                        if out: bad += 1; print('FAIL', card, phone, how, 'sideways' if side else '', name, out)
                        g.context.close()
        g = start(card, 390, 664, WHO['zh']); s = lambda: g.evaluate('card.state()'); g.evaluate('tick(27)'); ok(card + ': nothing happens by itself for 29 seconds', s()['phase'] == 'game' and s()['progress'] == 0)
        g.evaluate('tick(12)'); ok(card + ': then the sheep finish it', s()['phase'] == 'lit' and 30 < s()['played'] < 40); print('     after', round(s()['played'], 1), 'seconds'); g.context.close()
        g = start(card, 390, 664, WHO['zh']); s = lambda: g.evaluate('card.state()'); g.evaluate('tick(20)'); g.touchscreen.tap(195, 500); g.evaluate('tick(20)'); ok(card + ': a touch gives another 30 seconds', s()['phase'] == 'game' and 0 < s()['progress'] < 1); g.context.close()
    b.close()
print(n, 'screens checked,', 'all good' if not bad else f'{bad} faults')
