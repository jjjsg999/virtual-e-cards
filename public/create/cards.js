// The cards to choose from, in the order they are shown. To add one, see "Add a card" in README.md.
// kind: tells two cards for the same occasion apart.
// bright: its picture is a light one, so the words on it are dark.
// pale: so light that its title on the first page is dark too.
// ready: its folder public/<id>/ is finished. Until then it stands under "Coming soon" and cannot be opened.
export const CARDS = [
  { id: 'chinese-new-year', ready: true, bright: true, name: { en: 'Chinese New Year', zh: '農曆新年' }, kind: { en: 'The Nian', zh: '年獸' } },
  { id: 'chinese-new-year-wool', ready: true, bright: true, name: { en: 'Chinese New Year', zh: '農曆新年' }, kind: { en: 'Woolly sheep', zh: '剪羊毛' } },
  { id: 'birthday-monkeys', ready: true, bright: true, pale: true, name: { en: 'Birthday', zh: '生日' }, kind: { en: 'Monkeys', zh: '靈猴獻桃' } },
  { id: 'birthday-cake', ready: true, name: { en: 'Birthday', zh: '生日' }, kind: { en: 'Cake', zh: '生日蛋糕' } },
  { id: 'birthday-neon', ready: true, name: { en: 'Birthday', zh: '生日' }, kind: { en: 'Neon street', zh: '霓虹燈' } },
  { id: 'birthday-mahjong', ready: true, name: { en: 'Birthday', zh: '生日' }, kind: { en: 'Mahjong', zh: '食糊' } },
  { id: 'christmas', ready: true, name: { en: 'Christmas', zh: '聖誕' } },
  { id: 'new-year-2027', name: { en: 'New Year 2027', zh: '2027 新年' } },
];
export const picture = card => card.ready ? `/${card.id}/scene.webp` : `/create/soon/${card.id}.svg`;

// What the sender typed last time, kept in this browser only
const KEY = 'card-draft';
export const draft = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const keep = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
export const language = () => { const l = draft().lang; return l ? (l === 'zh' ? 'zh' : 'en') : /^zh/i.test(navigator.language || '') ? 'zh' : 'en'; };
export const pageIn = lang => { document.documentElement.lang = lang === 'zh' ? 'zh-Hant-HK' : 'en'; };
export const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
