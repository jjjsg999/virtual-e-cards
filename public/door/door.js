// Shown instead of the creation page to a browser that has no key. A private link, /create#key.<key>, opens it.
import { enter } from './enter.js';
async function knock() {
  if (!location.hash.startsWith('#key.')) return;
  if (await enter()) { history.replaceState(null, '', '/create/'); location.reload(); return; }
  document.getElementById('t').textContent = 'This private link does not work';
  document.getElementById('en').textContent = 'It may be incomplete, or it may have been switched off. Please ask for a new one.';
  document.getElementById('zh').textContent = '連結可能唔完整，或者已經停用。請再攞過一條。';
}
addEventListener('hashchange', knock);
knock();
