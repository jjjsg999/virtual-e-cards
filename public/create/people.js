// The owner's page: who may make cards. Each person has a private link of their own.
import { language, pageIn, el } from './cards.js';

const $ = id => document.getElementById(id), lang = language();
const T = {
  en: {
    back: 'Back to the cards', title: 'Who can make cards', about: 'Each person gets a private link that opens the creation page on their phone. It stops working when you remove them. Their name here is filled in as the sender, and they can change it on any card.',
    you: 'Your own name', person: 'Name', saved: 'Saved', extra: 'Extra sentence in their WhatsApp message (optional)', library: 'Also opens this page from the games library',
    name: 'Add a person', add: 'Add', none: 'Nobody yet. Only you can make cards.', copy: 'Copy link', copied: 'Copied', remove: 'Remove', sure: 'Tap again to remove', full: 'The list is full.', fail: 'That did not work. Please try again.',
    send: (name, url) => `${name}, here is your private link for making e-cards. Please keep it to yourself.\n${url}`,
  },
  zh: {
    back: '返去揀卡', title: '邊個可以整卡', about: '每人有一條私人連結，喺佢部手機打開整卡頁。你移除佢之後，連結就會失效。呢度嘅名會預先填做送卡人，佢整卡時可以改。',
    you: '你自己個名', person: '名', saved: '已儲存', extra: '佢WhatsApp訊息加多句（可以唔填）', library: '都可以喺遊戲庫直接打開',
    name: '加一個人', add: '加入', none: '暫時未有人，只有你可以整卡。', copy: '複製連結', copied: '已複製', remove: '移除', sure: '再撳一下確認移除', full: '名單已滿。', fail: '未能完成，請再試一次。',
    send: (name, url) => `${name}，呢條係你嘅整卡私人連結，請唔好轉發畀其他人。\n${url}`,
  },
}[lang];
pageIn(lang);
for (const k of ['back', 'title', 'about', 'you', 'name', 'add']) $('t-' + k).textContent = T[k];
document.title = T.title;

async function ask(message, then = draw) {
  try {
    const r = await fetch('/api/people', message ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(message) } : undefined), d = await r.json();
    if (r.ok) { then(d); return true; }
    $('says').textContent = d.error === 'full' ? T.full : T.fail;
  } catch { $('says').textContent = T.fail; }
  return false;
}

// Their own sentence, which may be left empty
function extras(box, id) {
  box.addEventListener('change', () => ask({ do: 'extra', id, extra: box.value }, () => { $('says').textContent = T.saved; }));
  box.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); box.blur(); } });
}

// A name can be corrected in place. The private link stays the same.
function renames(box, id, done = () => {}) {
  let was = box.value;
  box.addEventListener('change', async () => { const name = box.value.trim(); if (!name) { box.value = was; return; } if (await ask({ do: 'rename', id, name }, () => { $('says').textContent = T.saved; })) { was = name; done(name); } });
  box.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); box.blur(); } });
}

function draw({ people }) {
  $('says').textContent = people.length ? '' : T.none;
  $('list').replaceChildren(...people.map(p => {
    const url = `${location.origin}/create#key.${p.key}`;
    const box = el('input', { value: p.name, maxLength: 40, autocapitalize: 'words', spellcheck: false, enterKeyHint: 'done' }); box.setAttribute('aria-label', T.person);
    const message = name => 'https://wa.me/?text=' + encodeURIComponent(T.send(name, url)), wa = el('a', { className: 'main', textContent: 'WhatsApp', href: message(p.name), target: '_blank', rel: 'noopener' });
    renames(box, p.id, name => { wa.href = message(name); });
    const copy = el('button', { type: 'button', textContent: T.copy });
    copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(url); copy.textContent = T.copied; setTimeout(() => { copy.textContent = T.copy; }, 1600); } catch { $('says').textContent = T.fail; } });
    const remove = el('button', { type: 'button', textContent: T.remove });
    remove.addEventListener('click', () => { if (remove.textContent === T.sure) ask({ do: 'remove', id: p.id }); else { remove.textContent = T.sure; setTimeout(() => { remove.textContent = T.remove; }, 4000); } });
    const more = el('input', { className: 'extra', value: p.extra, maxLength: 80, enterKeyHint: 'done', id: 'extra' + p.id }), label = el('label', { textContent: T.extra, htmlFor: more.id }); extras(more, p.id);
    return el('li', {}, box, ...(p.library ? [el('p', { className: 'from', textContent: T.library })] : []), label, more, el('div', { className: 'acts' }, wa, copy, remove));
  }));
}
$('add').addEventListener('submit', async e => { e.preventDefault(); const name = $('name').value.trim(); if (name && await ask({ do: 'add', name })) $('name').value = ''; });
ask(null, d => { $('you').value = d.owner; renames($('you'), 0); draw(d); });
