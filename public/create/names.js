// The second step: names in, one link per person out. Nothing is sent anywhere; the draft stays in this browser.
import { NAME, NOTE, line, pack } from '/shared/link.js';
import { CARDS, picture, draft, keep, language, pageIn, el } from './cards.js';

const card = CARDS.find(c => c.ready && c.id === new URLSearchParams(location.search).get('card'));
if (!card) { location.replace('/create/'); await new Promise(() => {}); } // not a card that is ready
// the card's own words, and the name of the person who is making it
const [{ TXT }, me] = await Promise.all([import(`/${card.id}/words.js`), fetch('/api/me').then(r => r.ok ? r.json() : null).catch(() => null)]);
const profile = me?.name || '', extra = me?.extra || ''; // extra: this person's own sentence in the WhatsApp message, set by the owner

const $ = id => document.getElementById(id);
const T = {
  en: {
    title: name => `Make a ${name} card`, back: 'Choose another card', lang: 'Language of the card', to: 'Who is it for?', each: 'One name per line. Each person gets their own card and link.',
    from: 'Who is it from?', msg: 'Message (optional)', out: 'Send the cards', clear: 'Clear everything',
    exTo: 'Grandma\nUncle Ken\nThe Lee family', exFrom: 'Your name', someone: 'Their name', me: 'your name',
    need: { both: 'Put in who it is for and who it is from. The links appear here.', to: 'Put in who it is for. The links appear here.', from: 'Put in who it is from. The links appear here.' },
    pair: (to, from) => `For ${to}, from ${from}`, copy: 'Copy link', copied: 'Copied', share: 'Share', see: 'Open the card', link: 'Link for',
    send: (from, occasion, url) => `${from} has sent you a ${occasion} card.${extra && ' ' + extra}\n${url}`,
  },
  zh: {
    title: name => `製作${name}賀卡`, back: '揀過另一張賀卡', lang: '賀卡語言', to: '送畀邊個？', each: '每行寫一個名，每人有自己嘅賀卡同連結。',
    from: '邊個送？', msg: '想講嘅說話（可以唔填）', out: '送出賀卡', clear: '全部清除',
    exTo: '嫲嫲\n阿Ken叔叔\n李家各位', exFrom: '你個名', someone: '佢個名', me: '你個名',
    need: { both: '填好送畀邊個同邊個送，連結就會喺度出現。', to: '填好送畀邊個，連結就會喺度出現。', from: '填好邊個送，連結就會喺度出現。' },
    pair: (to, from) => `送畀 ${to}，${from} 送`, copy: '複製連結', copied: '已複製', share: '分享', see: '打開賀卡', link: '連結：',
    send: (from, occasion, url) => `${from}送份${occasion}賀卡畀你。${extra}\n${url}`,
  },
};
const MOST = 60;
const linkFor = one => `${location.origin}/${card.id}/#${pack(one)}`;

function read() {
  const lang = $('lang-zh').checked ? 'zh' : 'en';
  return { lang, to: [...new Set($('to').value.split('\n').map(s => line(s, NAME)).filter(Boolean))].slice(0, MOST), from: line($('from').value, NAME), msg: line($('msg').value, NOTE) };
}

function fitName() { // the name in the picture fills its space, measured from the letters themselves
  const p = $('p-to'), span = p.firstElementChild, room = p.clientWidth;
  p.style.fontSize = '50px';
  p.style.fontSize = Math.min($('look').clientWidth * 0.125, room * 0.97 * 50 / Math.max(1, span.getBoundingClientRect().width)) + 'px';
}

function row(one, t) {
  const url = linkFor(one), text = t.send(one.from, TXT[one.lang].occasion, url);
  const box = el('input', { value: url, readOnly: true });
  box.setAttribute('aria-label', `${t.link} ${one.to}`);
  box.addEventListener('focus', () => box.select());
  const copy = el('button', { type: 'button', textContent: t.copy });
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(url); } catch { box.focus(); box.select(); document.execCommand('copy'); }
    copy.textContent = t.copied; setTimeout(() => { copy.textContent = t.copy; }, 1600);
  });
  const acts = el('div', { className: 'acts' }, el('a', { className: 'main', textContent: 'WhatsApp', href: 'https://wa.me/?text=' + encodeURIComponent(text), target: '_blank', rel: 'noopener' }));
  if (navigator.share) { const s = el('button', { type: 'button', textContent: t.share }); s.addEventListener('click', () => navigator.share({ text }).catch(() => {})); acts.append(s); }
  acts.append(copy, el('a', { textContent: t.see, href: url, target: '_blank', rel: 'noopener' }));
  return el('li', {}, el('p', { textContent: t.pair(one.to, one.from) }), acts, box);
}

function draw() {
  const d = read(), t = T[d.lang], words = TXT[d.lang];
  pageIn(d.lang);
  for (const k of ['back', 'lang', 'to', 'each', 'from', 'msg', 'out']) $('t-' + k).textContent = t[k];
  const title = t.title(card.name[d.lang]), kind = card.kind?.[d.lang];
  document.title = kind ? `${title}${d.lang === 'zh' ? '：' : ': '}${kind}` : title; $('t-title').replaceChildren(title, ...(kind ? [el('em', { textContent: kind })] : [])); $('clear').textContent = t.clear;
  $('to').placeholder = t.exTo; $('from').placeholder = t.exFrom; $('msg').placeholder = words.msg;
  $('p-hello').textContent = words.hello; $('p-msg').textContent = (d.msg || words.msg).replace(/[，。、！？；：]/g, '$&\u200b');
  $('p-to').replaceChildren(el('span', { textContent: d.to[0] || t.someone })); $('p-to').classList.toggle('empty', !d.to.length);
  $('p-sign').textContent = words.sign(d.from || t.me); $('p-sign').classList.toggle('empty', !d.from);
  fitName();
  const ready = d.to.length && d.from; // a card always has both names
  $('need').hidden = !!ready; $('need').textContent = ready ? '' : t.need[!d.to.length && !d.from ? 'both' : d.from ? 'to' : 'from'];
  $('links').replaceChildren(...(ready ? d.to.map(to => row({ lang: d.lang, to, from: d.from, msg: d.msg }, t)) : []));
  keep({ lang: d.lang, to: $('to').value, from: $('from').value, profile, msgs: { ...saved.msgs, [card.id]: $('msg').value } }); // names are shared by all cards, a message belongs to one
}

const saved = draft();
$('to').value = saved.to || ''; $('from').value = (!profile || saved.profile === profile) && saved.from || profile; // their profile name, unless they have changed it here
$('msg').value = (saved.msgs ? saved.msgs[card.id] : saved.msg) || '';
$(language() === 'zh' ? 'lang-zh' : 'lang-en').checked = true;
$('look').classList.toggle('bright', !!card.bright); $('look').style.backgroundImage = `url(${picture(card)})`;
document.querySelector('form').addEventListener('input', draw);
document.querySelector('form').addEventListener('submit', e => e.preventDefault());
$('clear').addEventListener('click', () => { $('to').value = $('msg').value = ''; $('from').value = profile; draw(); $('to').focus(); });
new ResizeObserver(fitName).observe($('look'));
document.fonts.addEventListener?.('loadingdone', fitName);
draw();
