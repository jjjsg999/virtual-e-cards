// The words on the cards, and the names inside a link. Used by both pages.

export const YEAR = '2027';

export const TXT = {
  en: {
    intro: (to, from) => `${to}, ${from} left you a New Year surprise`,
    tap: 'Tap the star',
    hello: 'Happy New Year',
    msg: `May ${YEAR} bring you good health, peace, and plenty to laugh about.`,
    sign: from => `From ${from}`,
    hint: 'Ring the baubles, spin the tree, tap the sky',
    lost: 'This link is missing a name. Please ask the sender for the full link.',
    send: (to, from, url) => `${to}, here's a little New Year surprise from ${from}. Tap the star, sound on!\n${url}`,
  },
  zh: {
    intro: (to, from) => `${to}，${from}有份新年驚喜送畀你`,
    tap: '掂一掂粒星',
    hello: '新年快樂',
    msg: `願你${YEAR}年身體健康，順順利利，日日笑口常開。`,
    sign: from => `${from} 敬賀`,
    hint: '撳吓啲波波，轉吓棵樹，再撳吓個天',
    lost: '呢條連結少咗個名，請問返送卡畀你嘅人攞完整連結。',
    send: (to, from, url) => `${to}，${from}送份新年驚喜畀你。掂一掂粒星，記得開聲！\n${url}`,
  },
};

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
