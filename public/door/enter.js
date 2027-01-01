// Hands the key in a private link to the server, which remembers this browser. The key stands after the #, so it is never in an address that a server or a link preview sees.
export async function enter() {
  const key = /^#key\.([a-z0-9]{26})$/.exec(location.hash)?.[1];
  if (!key) return false;
  try { return (await fetch('/api/enter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) })).ok; } catch { return false; }
}
