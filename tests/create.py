# The creation page: both names are needed, every person gets a link, and the link opens the right read-only card.
# Run `npx wrangler dev --port 8790` first, then `python3 tests/create.py`.
import os
from urllib.parse import unquote
from playwright.sync_api import sync_playwright
SITE, OUT = os.environ.get('SITE', 'http://127.0.0.1:8790'), os.environ.get('OUT', '/tmp'); bad = []
def ok(what, cond): print(('ok   ' if cond else 'FAIL ') + what); cond or bad.append(what)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    c = b.new_context(viewport={'width': 390, 'height': 664}, device_scale_factor=2, is_mobile=True, has_touch=True, permissions=['clipboard-read', 'clipboard-write']); g = c.new_page(); g.on('pageerror', lambda e: ok('page error ' + str(e), False))
    g.goto(SITE + '/create'); g.wait_for_timeout(500)
    links = lambda: g.eval_on_selector_all('#links input', 'x => x.map(i => i.value)')
    ok('no links without names', not links() and g.is_visible('#need')); g.fill('#to', '嫲嫲\nUncle Ken <b>\n\n 嫲嫲 \nMia & Leo'); ok('no links without the sender', not links() and 'from' in g.inner_text('#need'))
    g.fill('#from', '阿傑'); ok('one link per person, no repeats', len(links()) == 3 and g.is_hidden('#need')); g.tap('label:has(#lang-zh)'); ok('Cantonese card', g.inner_text('#t-title') == '整張新年賀卡' and g.inner_text('#links p >> nth=0') == '送畀 嫲嫲，阿傑 送')
    ok('the picture shows both names', g.inner_text('#p-to') == '嫲嫲' and g.inner_text('#p-sign') == '阿傑 敬賀'); u = links(); ok('links are plain letters and digits', all(x.startswith(SITE + '/#for-') and x.split('#for-')[1].isalnum() for x in u))
    wa = unquote(g.get_attribute('#links a >> nth=0', 'href')); ok('the WhatsApp message has both names and the link', '嫲嫲' in wa and '阿傑' in wa and wa.endswith(u[0]))
    g.tap('#links button:text-is("複製連結") >> nth=1'); g.wait_for_timeout(150); ok('copy', g.evaluate('navigator.clipboard.readText()') == u[1])
    ok('nothing wider than the phone', g.evaluate('document.documentElement.scrollWidth') <= 390 and g.evaluate("[...document.querySelectorAll('input:not([type=radio]),textarea')].every(e => parseFloat(getComputedStyle(e).fontSize) >= 16)")); g.screenshot(path=OUT + '/create.png', full_page=True)
    g.reload(); g.wait_for_timeout(300); ok('the draft is still there', links() == u)
    q = c.new_page(); q.goto(u[1]); q.wait_for_timeout(500); ok('the link opens that card', q.inner_text('#intro').replace('\u200b', '') == 'Uncle Ken <b>，阿傑有份新年驚喜送畀你' and q.text_content('#name') == 'Uncle Ken <b>' and q.text_content('#sign') == '阿傑 敬賀')
    ok('the receiver cannot make or change a card', q.is_hidden('#make') and not q.locator('input, textarea').count())
    for broken in ('', '/?to=Mia', '/?from=Leo', '/#for-zzzz'): q.goto('about:blank'); q.goto(SITE + broken); q.wait_for_timeout(300); ok('no card without both names: ' + (broken or 'bare address'), q.is_hidden('#tap') and 'missing a name' in q.inner_text('#intro')); q.mouse.click(195, 500); ok('and nothing starts', q.evaluate('card.state().phase') == 'idle')
    b.close()
print('all good' if not bad else f'{len(bad)} failed')
