// The first step: which card?
import { CARDS, picture, language, pageIn, el } from './cards.js';
import { enter } from '/door/enter.js';

const $ = id => document.getElementById(id), lang = language();
const T = {
  en: { pick: 'Make a card', soon: 'Coming soon', who: 'Who can make cards', go: 'Choose' },
  zh: { pick: '製作一張賀卡', soon: '即將推出', who: '邊個可以整卡', go: '揀呢張' },
}[lang];
pageIn(lang);
for (const k of ['pick', 'soon', 'who']) $('t-' + k).textContent = T[k];
document.title = T.pick;
$('cards').append(...CARDS.filter(c => c.ready).map(c => el('li', { className: c.pale ? 'pale' : '' }, el('a', { href: '/create/names?card=' + c.id }, el('img', { src: picture(c), alt: '' }), el('strong', { textContent: c.name[lang] }, ...(c.kind ? [el('em', { textContent: c.kind[lang] })] : [])), el('span', { textContent: T.go })))));
const soon = CARDS.filter(c => !c.ready);
$('soon').append(...soon.map(c => el('li', {}, el('img', { src: picture(c), alt: '' }), c.name[lang])));
$('soon').parentNode.hidden = !soon.length;

// A private link, or a pass from the games library, was opened in a browser that already had a key: the new one takes its place, and leaves the address bar.
if (/^#(key|pass)\./.test(location.hash)) { await enter(); history.replaceState(null, '', '/create/'); }
const me = await fetch('/api/me').then(r => r.ok ? r.json() : null).catch(() => null);
$('t-who').hidden = me?.who !== 'owner';
