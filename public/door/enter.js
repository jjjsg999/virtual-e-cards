// Hands the key in a private link, or a pass from the games library, to the server, which remembers this browser.
// It stands after the #, so it is never in an address that a server or a link preview sees.
export async function enter() {
  const [, what, value] = /^#(key|pass)\.([a-z0-9]{26})$/.exec(location.hash) || [];
  if (!what) return false;
  try { return (await fetch('/api/enter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ [what]: value }) })).ok; } catch { return false; }
}
