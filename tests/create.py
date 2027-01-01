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
    for q, who in ((0, 'Mia'), (1, '嫲嫲')): x.goto('about:blank'); x.goto(SITE + '/create/'); x.screenshot(path=OUT + '/door.png'); fits(x, 'the notice'); x.tap(f'#try a >> nth={q}'); x.wait_for_url('**/chinese-new-year/#for-*'); x.wait_for_timeout(500); ok('a stranger can play a sample card, ' + who, x.text_content('#name') == who and x.is_visible('#tap'))
    for q in ('/create/names.js', '/create/cards.js', '/%63reate/names.js', '//create/pick.js', '/api/me', '/api/people'): ok('and gets no file from ' + q, x.request.get(SITE + q).status == 403)
    x.goto('about:blank'); x.goto(SITE + '/create#key.' + 'b' * 26); x.wait_for_timeout(500); ok('a wrong key does not open it', 'does not work' in x.inner_text('h1'))
    x.goto('about:blank'); x.goto(SITE + '/create/#pass.' + 'b' * 26); x.wait_for_timeout(500); ok('nor does a wrong pass, which says what to do', x.inner_text('h1') == 'That did not open' and x.is_visible('#try')); ok('nobody can ask for a pass from outside', all(x.request.post(SITE + q, data={'ref': 'a' * 64}).status in (403, 404, 405) for q in ('/api/pass', '/api/welcome', '/api/library')))
    o = phone(); o.goto(SITE + '/create#key.' + OWNER); o.wait_for_selector('#cards a'); o.wait_for_selector('#t-who:not([hidden])'); ok("the owner's link opens it and leaves the address bar", o.url == SITE + '/create/'); o.wait_for_timeout(400); o.screenshot(path=OUT + '/pick.png', full_page=True); fits(o, 'the card picker')
    o.tap('#t-who'); o.wait_for_selector('#name'); o.fill('#name', 'Mia <i>'); o.tap('#t-add'); o.wait_for_selector('#list li'); ok('the owner adds a person', o.input_value('#list li:last-child input') == 'Mia <i>'); fits(o, 'the people page')
    o.tap('#list li:last-child button:text-is("Copy link")'); o.wait_for_timeout(150); link = o.evaluate('navigator.clipboard.readText()'); ok('with a private link', link.startswith(SITE + '/create#key.') and link in unquote(o.get_attribute('#list li:last-child a', 'href'))); o.screenshot(path=OUT + '/people.png', full_page=True)
    g = phone(); g.goto(link); g.wait_for_selector('#cards a'); g.wait_for_timeout(400); ok('the person gets in', g.url == SITE + '/create/'); ok('but not to the list of people', g.is_hidden('#t-who')); g.goto(SITE + '/create/people'); ok('not by its address either', g.url == SITE + '/create/' and g.request.get(SITE + '/api/people').status == 403)
    ok('another website cannot use the key', g.request.post(SITE + '/api/people', data={'do': 'add', 'name': 'x'}, headers={'Origin': 'https://example.com'}).status == 403)

    # first the card, then the names
    ok('seven cards are ready, one is to come', g.locator('#cards a').count() == 7 and g.locator('#soon li').count() == 1 and not g.locator('#soon a').count())
    g.goto(SITE + '/create/names?card=birthday'); g.wait_for_url(SITE + '/create/'); ok('a card that is not ready cannot be opened', True)
    g.tap('#cards a[href$=christmas]'); g.wait_for_selector('#to'); g.wait_for_timeout(300); ok('choosing a card opens the names page', g.inner_text('h1') == 'Make a Christmas card')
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
    g.reload(); g.wait_for_timeout(400); ok('the draft is still there', links() == u); g.fill('#msg', '食得好'); g.reload(); g.wait_for_timeout(400); ok('with the message too', g.input_value('#msg') == '食得好'); g.fill('#msg', ''); g.tap('#t-back'); g.wait_for_selector('#cards a'); ok('back to the cards', g.url == SITE + '/create/' and g.inner_text('h1') == '製作一張賀卡')

    # a sentence of their own, set by the owner
    o.goto(SITE + '/create/people'); o.wait_for_selector('#list li'); more = '#list li:last-child .extra'; ok('a new person has no extra sentence', o.input_value(more) == ''); o.fill(more, '  Made by\n my robot!  '); o.press(more, 'Enter'); o.wait_for_timeout(400); ok('the owner gives them one', o.inner_text('#says') == 'Saved'); o.screenshot(path=OUT + '/people.png', full_page=True); fits(o, 'the people page with it')
    wrote = lambda: unquote(g.get_attribute('#links a >> nth=0', 'href')).split('text=')[1].split('\nhttp')[0]
    g.goto(SITE + '/create/names?card=christmas'); g.wait_for_selector('#links a'); ok('it stands before the link in Cantonese', wrote() == '阿傑送份新年賀卡畀你。Made by my robot!'); g.tap('label:has(#lang-en)'); ok('and in English', wrote() == '阿傑 has sent you a New Year card. Made by my robot!'); g.tap('label:has(#lang-zh)')
    ok('the person cannot change it, nor see the list', g.request.post(SITE + '/api/people', data={'do': 'extra', 'id': 1, 'extra': 'x'}, headers={'Origin': SITE}).status == 403)
    o.goto(SITE + '/create/names?card=christmas'); o.fill('#to', 'Ken'); o.wait_for_selector('#links a'); ok("the owner's own message stays plain", unquote(o.get_attribute('#links a >> nth=0', 'href')).split('\n')[0].endswith('card.')); o.tap('#clear'); o.goto(SITE + '/create/people'); o.wait_for_selector('#list li')
    o.fill(more, ''); o.press(more, 'Enter'); o.wait_for_timeout(400); g.reload(); g.wait_for_selector('#links a'); ok('emptied, it is gone', wrote() == '阿傑送份新年賀卡畀你。'); g.goto(SITE + '/create/'); g.wait_for_selector('#cards a')

    # the Chinese New Year card
    ok('so can the four birthday cards', [x.replace('\n', ' ') for x in g.locator('#cards a[href*=birthday] strong').all_inner_texts()] == ['生日 靈猴獻桃', '生日 生日蛋糕', '生日 霓虹燈', '生日 食糊'])
    for q in ('monkeys', 'cake', 'neon', 'mahjong'): g.goto(SITE + '/create/names?card=birthday-' + q); g.wait_for_selector('#links a'); g.wait_for_timeout(300); ok('birthday message: ' + q, '送份生日賀卡畀你。' in unquote(g.locator('#links a.main').first.get_attribute('href')) and f'/birthday-{q}/#for-' in g.input_value('#links input >> nth=0')); g.locator('#look').screenshot(path=OUT + f'/look-{q}.png')
    g.goto(SITE + '/create/'); g.wait_for_selector('#cards a')
    ok('the two Chinese New Year cards can be told apart', [x.replace('\n', ' ') for x in g.locator('#cards a[href*=chinese] strong').all_inner_texts()] == ['農曆新年 年獸', '農曆新年 剪羊毛']); g.tap('#cards a[href$=chinese-new-year]'); g.wait_for_selector('#links a'); g.wait_for_timeout(400); ok('the Chinese New Year card has its own page, with the same names and no message from the other card', g.title() == '製作農曆新年賀卡：年獸' and g.input_value('#from') == '阿傑' and g.input_value('#msg') == ''); v = links(); g.screenshot(path=OUT + '/names-cny.png', full_page=True); fits(g, 'its names page')
    ok('its links and message', all(x.startswith(SITE + '/chinese-new-year/#for-') for x in v) and unquote(g.get_attribute('#links a >> nth=0', 'href')) == 'https://wa.me/?text=阿傑送份農曆新年賀卡畀你。\n' + v[0])
    q = phone(); q.goto(v[1]); q.wait_for_timeout(600); ok('anybody can open it, both names show', (q.inner_text('#intro').replace('\u200b', ''), q.text_content('#name'), q.text_content('#sign')) == ('Uncle Ken <b>，阿傑送份農曆新年賀卡畀你', 'Uncle Ken <b>', '阿傑 敬賀'))
    st = lambda: q.evaluate('card.state()')
    def play(): # wake the sheep, then tap the same spot again and again, as somebody who reads nothing would do
        q.touchscreen.tap(*st()['sheep'][2][:2]); q.wait_for_timeout(300); woke = st()
        for _ in range(60):
            if st()['phase'] == 'lit' and q.is_visible('#again'): break
            if st()['phase'] == 'game': q.touchscreen.tap(195, 560)
            q.wait_for_timeout(450)
        return woke
    s = play(); ok('a tap wakes the sheep, with sound, and the game begins', s['phase'] == 'game' and s['sound'] == 'running' and s['sheep'][2][3]); ok('tapping one spot wins it: the sun is up, all three are awake, the name is there', st()['day'] == 1 and all(s[3] for s in st()['sheep']) and float(q.evaluate("getComputedStyle(document.getElementById('name')).opacity")) > .9)
    words = []; [(q.touchscreen.tap(*st()['lanterns'][i % 2][:2]), q.wait_for_timeout(120), words.append(st()['lanterns'][i % 2][3])) for i in range(8)]; ok('the lanterns show eight different blessings', len(set(words)) == 8)
    f = st()['flowers'][3]; q.touchscreen.tap(*f[:2]); q.wait_for_timeout(120); ok('a flower bursts into petals', st()['flowers'][3][2] == 0 and st()['petals'] > 8); q.wait_for_timeout(4500); ok('and grows again', st()['flowers'][3][2] == 1)
    q.touchscreen.tap(*st()['sheep'][0][:2]); q.wait_for_timeout(200); ok('a sheep jumps', st()['sheep'][0][2] > 14); q.touchscreen.tap(40, st()['low'] - 40); q.wait_for_timeout(900); ok('a firework goes up', st()['sparks'] > 30)
    q.tap('#mute'); ok('the sound can be turned off', q.get_attribute('#mute', 'aria-pressed') == 'true'); q.tap('#again'); q.wait_for_timeout(300); ok('and the card played again', st()['phase'] == 'game' and st()['told'] == 0 and st()['progress'] == 0)
    g.goto(SITE + '/create/names?card=chinese-new-year-wool'); g.wait_for_selector('#links a'); ok('the other card has its own links and the same message', all('/chinese-new-year-wool/#for-' in x for x in links()) and g.title() == '製作農曆新年賀卡：剪羊毛' and '送份農曆新年賀卡畀你。' in unquote(g.get_attribute('#links a >> nth=0', 'href'))); g.screenshot(path=OUT + '/names-wool.png', full_page=True); fits(g, 'its names page')
    q.goto('about:blank'); q.goto(links()[1]); q.wait_for_timeout(600); s = play(); ok('it opens, and is won with taps alone', s['game'] == 'wool' and st()['phase'] == 'lit' and q.text_content('#name') == 'Uncle Ken <b>'); ok('no dark face is left in either card', not any('5a2c2a' in q.request.get(SITE + '/chinese-new-year/' + f + '.svg').text() for f in ('sheep', 'sheep-asleep', 'sheep-shorn', 'sheep-jumper')))

    # the receiver
    q = phone(); q.goto(u[1]); q.wait_for_timeout(500); reads = lambda: (q.inner_text('#intro').replace('\u200b', ''), q.text_content('#name'), q.text_content('#sign')); first = ('Uncle Ken <b>，阿傑送份新年賀卡畀你', 'Uncle Ken <b>', '阿傑 敬賀'); ok('the link opens that card for anybody', reads() == first)
    ok('the receiver has no way to the creation page', '/create' not in q.content() and not q.locator('a, input, textarea').count() and not any('/create' in q.request.get(SITE + f).text() for f in ('/christmas/show.js', '/chinese-new-year/', '/chinese-new-year-wool/', '/chinese-new-year/show.js', '/chinese-new-year/games.js')))
    q.goto('about:blank'); q.goto(u[1].replace('/christmas/', '/')); q.wait_for_timeout(500); ok('a link from before the cards had names still opens', reads() == first); q.goto('about:blank'); q.goto(SITE + '/#for-9ZNWqe0DMNDdfYwVwI'); q.wait_for_timeout(500); ok('also one really made on the first day', reads() == ('嫲嫲, Leo sent you a New Year card', '嫲嫲', 'From Leo'))
    for f in ('/christmas/', '/christmas/words.js', '/chinese-new-year/', '/chinese-new-year-wool/', '/chinese-new-year/words.js', '/create/names.js'): s = o.request.get(SITE + f).text(); ok('no scam words in ' + f, not any(w in '\n'.join(l for l in s.split('\n') if not l.startswith('//')) for w in ('驚喜', 'surprise', 'Surprise')))
    for broken in ('/', '/christmas/', '/?to=Mia', '/christmas/#for-zzzz', '/chinese-new-year/', '/chinese-new-year/#for-zzzz', '/chinese-new-year-wool/'): q.goto('about:blank'); q.goto(SITE + broken); q.wait_for_timeout(300); q.mouse.click(195, 500); ok('no card without both names: ' + broken, q.is_hidden('#tap') and 'missing a name' in q.inner_text('#intro') and q.evaluate('card.state().phase') == 'idle')

    # the owner takes the link back
    n = o.locator('#list li').count(); o.tap('#list li:last-child button:text-is("Remove")'); ok('one tap does not remove', o.locator('#list li').count() == n); o.tap('#list li:last-child button:text-is("Tap again to remove")'); o.wait_for_timeout(400); ok('the second does', o.locator('#list li').count() == n - 1)
    g.goto(SITE + '/create/'); ok('the person is out at once', g.title() == 'Private page'); g.goto('about:blank'); g.goto(link); g.wait_for_timeout(500); ok('and the old private link is dead', 'does not work' in g.inner_text('h1')); q.goto('about:blank'); q.goto(u[0]); q.wait_for_timeout(400); ok('cards they sent still open', q.text_content('#name') == '嫲嫲')
    b.close()
print('all good' if not bad else f'{len(bad)} failed')
