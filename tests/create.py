# Making cards: who gets in, choosing a card, names, links, and that links made earlier still open.
# Run `npm run dev` first (it uses a test key for the owner), then `python3 tests/create.py`.
import os
from urllib.parse import unquote
from playwright.sync_api import sync_playwright
SITE, OUT, OWNER = os.environ.get('SITE', 'http://127.0.0.1:8790'), os.environ.get('OUT', '/tmp'), 'a' * 26; bad = []
def ok(what, cond): print(('ok   ' if cond else 'FAIL ') + what); cond or bad.append(what)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    def phone():
        c = b.new_context(viewport={'width': 390, 'height': 664}, device_scale_factor=2, is_mobile=True, has_touch=True, permissions=['clipboard-read', 'clipboard-write']); g = c.new_page(); g.on('pageerror', lambda e: ok('page error ' + str(e), False)); return g
    fits = lambda g, what: ok(what + ' is not wider than the phone', g.evaluate('document.documentElement.scrollWidth') <= 390)

    # who gets in
    x = phone(); [(x.goto(SITE + q), x.wait_for_timeout(200), ok('a stranger is stopped at ' + q, x.title() == 'Private page')) for q in ('/create', '/create/', '/create/names?card=christmas', '/create/people', '/create.html')]
    for q in ('/create/names.js', '/create/cards.js', '/%63reate/names.js', '//create/pick.js', '/api/me', '/api/people'): ok('and gets no file from ' + q, x.request.get(SITE + q).status == 403)
    x.goto('about:blank'); x.goto(SITE + '/create#key.' + 'b' * 26); x.wait_for_timeout(500); ok('a wrong key does not open it', 'does not work' in x.inner_text('h1'))
    o = phone(); o.goto(SITE + '/create#key.' + OWNER); o.wait_for_selector('#cards a'); o.wait_for_selector('#t-who:not([hidden])'); ok("the owner's link opens it and leaves the address bar", o.url == SITE + '/create/'); o.wait_for_timeout(400); o.screenshot(path=OUT + '/pick.png', full_page=True); fits(o, 'the card picker')
    o.tap('#t-who'); o.wait_for_selector('#name'); o.fill('#name', 'Mia <i>'); o.tap('#t-add'); o.wait_for_selector('#list li'); ok('the owner adds a person', o.input_value('#list li:last-child input') == 'Mia <i>'); fits(o, 'the people page')
    o.tap('#list li:last-child button:text-is("Copy link")'); o.wait_for_timeout(150); link = o.evaluate('navigator.clipboard.readText()'); ok('with a private link', link.startswith(SITE + '/create#key.') and link in unquote(o.get_attribute('#list li:last-child a', 'href'))); o.screenshot(path=OUT + '/people.png', full_page=True)
    g = phone(); g.goto(link); g.wait_for_selector('#cards a'); g.wait_for_timeout(400); ok('the person gets in', g.url == SITE + '/create/'); ok('but not to the list of people', g.is_hidden('#t-who')); g.goto(SITE + '/create/people'); ok('not by its address either', g.url == SITE + '/create/' and g.request.get(SITE + '/api/people').status == 403)
    ok('another website cannot use the key', g.request.post(SITE + '/api/people', data={'do': 'add', 'name': 'x'}, headers={'Origin': 'https://example.com'}).status == 403)

    # first the card, then the names
    ok('one card is ready, three are to come', g.locator('#cards a').count() == 1 and g.locator('#soon li').count() == 3 and not g.locator('#soon a').count())
    g.goto(SITE + '/create/names?card=birthday'); g.wait_for_url(SITE + '/create/'); ok('a card that is not ready cannot be opened', True)
    g.tap('#cards a'); g.wait_for_selector('#to'); g.wait_for_timeout(300); ok('choosing a card opens the names page', g.inner_text('h1') == 'Make a Christmas card')
    links = lambda: g.eval_on_selector_all('#links input', 'x => x.map(i => i.value)')
    ok('the sender is filled in from the profile', g.input_value('#from') == 'Mia <i>' and g.inner_text('#p-sign') == 'From Mia <i>'); g.fill('#from', 'Mia & co'); g.reload(); g.wait_for_timeout(400); ok('a changed sender stays changed', g.input_value('#from') == 'Mia & co'); g.tap('#clear'); ok('clearing brings the profile name back', g.input_value('#from') == 'Mia <i>')
    o.fill('#list li:last-child input', 'Mia'); o.press('#list li:last-child input', 'Enter'); o.wait_for_timeout(400); ok('the owner corrects a name', o.inner_text('#says') == 'Saved' and 'Mia, here' in unquote(o.get_attribute('#list li:last-child a', 'href'))); g.reload(); g.wait_for_timeout(400); ok('and the same link now fills in the new name', g.input_value('#from') == 'Mia')
    o.fill('#you', 'Leo'); o.press('#you', 'Enter'); o.wait_for_timeout(400); o.goto(SITE + '/create/names?card=christmas'); o.wait_for_timeout(500); ok('the owner has a name too', o.input_value('#from') == 'Leo'); o.goto(SITE + '/create/people'); o.wait_for_selector('#list li'); ok('and it is kept', o.input_value('#you') == 'Leo')
    g.fill('#from', ''); ok('no links without names', not links() and g.is_visible('#need')); g.fill('#to', '嫲嫲\nUncle Ken <b>\n\n 嫲嫲 \nMia & Leo'); ok('no links without the sender', not links() and 'from' in g.inner_text('#need'))
    g.fill('#from', '阿傑'); ok('one link per person, no repeats', len(links()) == 3 and g.is_hidden('#need')); g.tap('label:has(#lang-zh)'); ok('Cantonese card', g.inner_text('#t-title') == '製作聖誕賀卡' and g.inner_text('#links p >> nth=0') == '送畀 嫲嫲，阿傑 送')
    ok('the picture shows both names', g.inner_text('#p-to') == '嫲嫲' and g.inner_text('#p-sign') == '阿傑 敬賀'); u = links(); ok('links name the card, then plain letters and digits', all(x.startswith(SITE + '/christmas/#for-') and x.split('#for-')[1].isalnum() for x in u))
    wa = unquote(g.get_attribute('#links a >> nth=0', 'href')); ok('the WhatsApp message in Cantonese', wa == 'https://wa.me/?text=阿傑送份新年賀卡畀你。\n' + u[0])
    g.tap('#links button:text-is("複製連結") >> nth=1'); g.wait_for_timeout(150); ok('copy', g.evaluate('navigator.clipboard.readText()') == u[1]); fits(g, 'the names page')
    ok('no zoom when a field is tapped', g.evaluate("[...document.querySelectorAll('input:not([type=radio]),textarea')].every(e => parseFloat(getComputedStyle(e).fontSize) >= 16)")); g.screenshot(path=OUT + '/names.png', full_page=True)
    g.tap('label:has(#lang-en)'); wa = unquote(g.get_attribute('#links a >> nth=0', 'href')); ok('and in English', wa == 'https://wa.me/?text=阿傑 has sent you a New Year card.\n' + links()[0]); g.tap('label:has(#lang-zh)')
    g.reload(); g.wait_for_timeout(400); ok('the draft is still there', links() == u); g.tap('#t-back'); g.wait_for_selector('#cards a'); ok('back to the cards', g.url == SITE + '/create/' and g.inner_text('h1') == '製作一張賀卡')

    # the receiver
    q = phone(); q.goto(u[1]); q.wait_for_timeout(500); reads = lambda: (q.inner_text('#intro').replace('\u200b', ''), q.text_content('#name'), q.text_content('#sign')); first = ('Uncle Ken <b>，阿傑送份新年賀卡畀你', 'Uncle Ken <b>', '阿傑 敬賀'); ok('the link opens that card for anybody', reads() == first)
    ok('the receiver has no way to the creation page', '/create' not in q.content() and not q.locator('a, input, textarea').count() and '/create' not in q.request.get(SITE + '/christmas/show.js').text())
    q.goto('about:blank'); q.goto(u[1].replace('/christmas/', '/')); q.wait_for_timeout(500); ok('a link from before the cards had names still opens', reads() == first); q.goto('about:blank'); q.goto(SITE + '/#for-9ZNWqe0DMNDdfYwVwI'); q.wait_for_timeout(500); ok('also one really made on the first day', reads() == ('嫲嫲, Leo sent you a New Year card', '嫲嫲', 'From Leo'))
    for f in ('/christmas/', '/christmas/words.js', '/create/names.js'): s = o.request.get(SITE + f).text(); ok('no scam words in ' + f, not any(w in '\n'.join(l for l in s.split('\n') if not l.startswith('//')) for w in ('驚喜', 'surprise', 'Surprise')))
    for broken in ('/', '/christmas/', '/?to=Mia', '/christmas/#for-zzzz'): q.goto('about:blank'); q.goto(SITE + broken); q.wait_for_timeout(300); q.mouse.click(195, 500); ok('no card without both names: ' + broken, q.is_hidden('#tap') and 'missing a name' in q.inner_text('#intro') and q.evaluate('card.state().phase') == 'idle')

    # the owner takes the link back
    n = o.locator('#list li').count(); o.tap('#list li:last-child button:text-is("Remove")'); ok('one tap does not remove', o.locator('#list li').count() == n); o.tap('#list li:last-child button:text-is("Tap again to remove")'); o.wait_for_timeout(400); ok('the second does', o.locator('#list li').count() == n - 1)
    g.goto(SITE + '/create/'); ok('the person is out at once', g.title() == 'Private page'); g.goto('about:blank'); g.goto(link); g.wait_for_timeout(500); ok('and the old private link is dead', 'does not work' in g.inner_text('h1')); q.goto('about:blank'); q.goto(u[0]); q.wait_for_timeout(400); ok('cards they sent still open', q.text_content('#name') == '嫲嫲')
    b.close()
print('all good' if not bad else f'{len(bad)} failed')
