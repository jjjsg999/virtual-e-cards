// Shown instead of the creation page to a browser that has no key. A private link, /create#key.<key>, opens it. So does a tap in the games library, /create/#pass.<pass>.
import { enter } from './enter.js';
const tell = (t, en, zh) => { document.getElementById('t').textContent = t; document.getElementById('en').textContent = en; document.getElementById('zh').textContent = zh; };
async function knock() {
  const pass = location.hash.startsWith('#pass.');
  if (!pass && !location.hash.startsWith('#key.')) return;
  if (await enter()) { history.replaceState(null, '', '/create/'); location.reload(); return; }
  if (pass) tell('That did not open', 'Please go back to the games library and tap E-cards again.', '未能打開，請返去遊戲庫，再撳一次「製作賀卡」。');
  else tell('This private link does not work', 'It may be incomplete, or it may have been switched off. Please ask for a new one.', '連結可能唔完整，或者已經停用。請再攞過一條。');
  document.documentElement.classList.remove('opening');
}
addEventListener('hashchange', knock);
knock();
