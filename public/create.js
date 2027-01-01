// The creation page: names in, one link per person out. Nothing is sent anywhere; the draft stays in this browser.
import { TXT, NAME, NOTE, line, pack } from './words.js';

const $ = id => document.getElementById(id);
const T = {
  en: {
    title: 'Make a New Year card', lang: 'Language of the card', to: 'Who is it for?', each: 'One name per line. Each person gets their own card and link.',
    from: 'Who is it from?', msg: 'Message (optional)', out: 'Send the cards', clear: 'Clear everything',
    exTo: 'Grandma\nUncle Ken\nThe Lee family', exFrom: 'Your name', someone: 'Their name', me: 'your name',
    need: { both: 'Put in who it is for and who it is from. The links appear here.', to: 'Put in who it is for. The links appear here.', from: 'Put in who it is from. The links appear here.' },
    pair: (to, from) => `For ${to}, from ${from}`, copy: 'Copy link', copied: 'Copied', share: 'Share', see: 'Open the card', link: 'Link for',
  },
  zh: {
    title: '整張新年賀卡', lang: '賀卡語言', to: '送畀邊個？', each: '每行寫一個名，每人有自己嘅賀卡同連結。',
    from: '邊個送？', msg: '想講嘅說話（可以唔填）', out: '送出賀卡', clear: '全部清除',
    exTo: '嫲嫲\n阿Ken叔叔\n李家各位', exFrom: '你個名', someone: '佢個名', me: '你個名',
    need: { both: '填好送畀邊個同邊個送，連結就會喺度出現。', to: '填好送畀邊個，連結就會喺度出現。', from: '填好邊個送，連結就會喺度出現。' },
    pair: (to, from) => `送畀 ${to}，${from} 送`, copy: '複製連結', copied: '已複製', share: '分享', see: '打開賀卡', link: '連結：',
  },
};
const KEY = 'card-draft', MOST = 60;
const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const linkFor = card => new URL('./#' + pack(card), location.href).href;

function read() {
  const lang = $('lang-zh').checked ? 'zh' : 'en';
  return { lang, to: [...new Set($('to').value.split('\n').map(s => line(s, NAME)).filter(Boolean))].slice(0, MOST), from: line($('from').value, NAME), msg: line($('msg').value, NOTE) };
}

function fitName() { // the name in the picture fills its space, measured from the letters themselves
  const p = $('p-to'), span = p.firstElementChild, room = p.clientWidth;
  p.style.fontSize = '50px';
  p.style.fontSize = Math.min($('look').clientWidth * 0.125, room * 0.97 * 50 / Math.max(1, span.getBoundingClientRect().width)) + 'px';
}

function row(card, t) {
  const url = linkFor(card), text = TXT[card.lang].send(card.to, card.from, url);
  const box = el('input', { value: url, readOnly: true });
  box.setAttribute('aria-label', `${t.link} ${card.to}`);
  box.addEventListener('focus', () => box.select());
  const copy = el('button', { type: 'button', textContent: t.copy });
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(url); } catch { box.focus(); box.select(); document.execCommand('copy'); }
    copy.textContent = t.copied; setTimeout(() => { copy.textContent = t.copy; }, 1600);
  });
  const acts = el('div', { className: 'acts' }, el('a', { className: 'main', textContent: 'WhatsApp', href: 'https://wa.me/?text=' + encodeURIComponent(text), target: '_blank', rel: 'noopener' }));
  if (navigator.share) { const s = el('button', { type: 'button', textContent: t.share }); s.addEventListener('click', () => navigator.share({ text }).catch(() => {})); acts.append(s); }
  acts.append(copy, el('a', { textContent: t.see, href: url, target: '_blank', rel: 'noopener' }));
  return el('li', {}, el('p', { textContent: t.pair(card.to, card.from) }), acts, box);
}

function draw() {
  const d = read(), t = T[d.lang], words = TXT[d.lang];
  document.documentElement.lang = d.lang === 'zh' ? 'zh-Hant-HK' : 'en';
  for (const k of ['title', 'lang', 'to', 'each', 'from', 'msg', 'out']) $('t-' + k).textContent = t[k];
  document.title = t.title; $('clear').textContent = t.clear;
  $('to').placeholder = t.exTo; $('from').placeholder = t.exFrom; $('msg').placeholder = words.msg;
  $('p-hello').textContent = words.hello; $('p-msg').textContent = d.msg || words.msg;
  $('p-to').replaceChildren(el('span', { textContent: d.to[0] || t.someone })); $('p-to').classList.toggle('empty', !d.to.length);
  $('p-sign').textContent = words.sign(d.from || t.me); $('p-sign').classList.toggle('empty', !d.from);
  fitName();
  const ready = d.to.length && d.from; // a card always has both names
  $('need').hidden = !!ready; $('need').textContent = ready ? '' : t.need[!d.to.length && !d.from ? 'both' : d.from ? 'to' : 'from'];
  $('links').replaceChildren(...(ready ? d.to.map(to => row({ lang: d.lang, to, from: d.from, msg: d.msg }, t)) : []));
  try { localStorage.setItem(KEY, JSON.stringify({ lang: d.lang, to: $('to').value, from: $('from').value, msg: $('msg').value })); } catch {}
}

try {
  const d = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (d) { $('to').value = d.to || ''; $('from').value = d.from || ''; $('msg').value = d.msg || ''; }
  $((d ? d.lang === 'zh' : /^zh/i.test(navigator.language || '')) ? 'lang-zh' : 'lang-en').checked = true;
} catch {}
document.querySelector('form').addEventListener('input', draw);
document.querySelector('form').addEventListener('submit', e => e.preventDefault());
$('clear').addEventListener('click', () => { for (const i of ['to', 'from', 'msg']) $(i).value = ''; draw(); $('to').focus(); });
new ResizeObserver(fitName).observe($('look'));
document.fonts.addEventListener?.('loadingdone', fitName);
draw();
