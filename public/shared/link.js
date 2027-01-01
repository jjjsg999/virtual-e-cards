// The names inside a link. Every card and the creation page use this, so a change here must keep old links opening.

export const NAME = 40, NOTE = 120; // longest name and message

export const line = (s, n) => [...String(s || '').replace(/\s+/g, ' ').trim()].slice(0, n).join('');

// A link carries its card after the #, so the names never reach the server.
// They are written with plain letters and digits only, because chat apps cut links at other characters.
const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

export function pack({ lang, to, from, msg }) {
  let n = 1n, s = '';
  for (const b of new TextEncoder().encode([lang === 'zh' ? 'z' : 'e', to, from, msg].join('\n'))) n = n * 256n + BigInt(b);
  while (n) { s = ABC[Number(n % 62n)] + s; n /= 62n; }
  return 'for-' + s;
}

export function unpack(hash) {
  const m = /^#?for-([0-9A-Za-z]{1,1400})$/.exec(hash || '');
  if (!m) return null;
  let n = 0n;
  const bytes = [];
  for (const c of m[1]) n = n * 62n + BigInt(ABC.indexOf(c));
  while (n > 1n) { bytes.push(Number(n & 255n)); n >>= 8n; }
  try {
    const [l, to, from, msg] = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes.reverse())).split('\n');
    return { lang: l === 'z' ? 'zh' : 'en', to: line(to, NAME), from: line(from, NAME), msg: line(msg, NOTE) };
  } catch { return null; }
}

// Also understands a link typed by hand: /?to=Grandma&from=Ken&lang=zh&msg=...
export function readCard(place = location) {
  const q = new URLSearchParams(place.search), lang = q.get('lang') || navigator.language || '';
  const card = unpack(place.hash) || { to: line(q.get('to'), NAME), from: line(q.get('from'), NAME), msg: line(q.get('msg'), NOTE), lang: /^zh/i.test(lang) ? 'zh' : 'en' };
  card.ok = !!(card.to && card.from); // a card always has both names
  return card;
}
