// The cards are plain files and need no server. This small part guards the creation page: only people with a private link get in.
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';

const KEY = /^[a-z0-9]{26}$/, REF = /^[a-f0-9]{64}$/, SOON = 5 * 60 * 1000, MOST = 50, NAME = 40, EXTRA = 80, YEAR = 400 * 24 * 3600;
const SAFE = {
  'Cache-Control': 'private, no-cache', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};
const say = (body, status = 200, more = {}) => Response.json(body, { status, headers: { ...SAFE, 'Cache-Control': 'no-store', ...more } });
const hash = async text => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))), b => b.toString(16).padStart(2, '0')).join('');
const newKey = () => { const abc = 'abcdefghijklmnopqrstuvwxyz0123456789'; let k = ''; while (k.length < 26) for (const b of crypto.getRandomValues(new Uint8Array(40))) if (b < 252 && k.length < 26) k += abc[b % 36]; return k; };

// The people who may make cards. Each has a key of their own, so one can be removed without touching the others.
export class People extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS people (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, key TEXT NOT NULL UNIQUE)'); this.sql.exec('CREATE TABLE IF NOT EXISTS owner (id INTEGER PRIMARY KEY CHECK (id = 1), name TEXT NOT NULL)'); this.extras();
    // linked: which person somebody in the games library is here. pass: lets one phone in, once, within five minutes
    this.sql.exec('CREATE TABLE IF NOT EXISTS linked (ref TEXT PRIMARY KEY, person INTEGER NOT NULL)'); this.sql.exec('CREATE TABLE IF NOT EXISTS pass (pass TEXT PRIMARY KEY, person INTEGER NOT NULL, until INTEGER NOT NULL)'); }
  // extra: a sentence of the person's own, added to their WhatsApp messages. The column came later. The people who were on the list on that day, 1 January 2027, were all given the same sentence, at the owner's wish; nobody since.
  extras() {
    if (this.sql.exec("SELECT name FROM pragma_table_info('people') WHERE name = 'extra'").toArray().length) return;
    this.sql.exec("ALTER TABLE people ADD COLUMN extra TEXT NOT NULL DEFAULT ''"); this.sql.exec('UPDATE people SET extra = ?', '我個仔用AI整架！');
  }
  list() { return this.sql.exec('SELECT id, name, key, extra, id IN (SELECT person FROM linked) AS library FROM people ORDER BY id').toArray(); }
  who(key) { return this.sql.exec('SELECT name, extra FROM people WHERE key = ?', key).toArray()[0] ?? null; }
  owner() { return this.sql.exec('SELECT name FROM owner').toArray()[0]?.name ?? ''; }
  add(name) { if (this.list().length >= MOST) return false; this.sql.exec('INSERT INTO people (name, key) VALUES (?, ?)', name, newKey()); return true; }
  rename(id, name) { if (id) this.sql.exec('UPDATE people SET name = ? WHERE id = ?', name, id); else this.sql.exec('INSERT INTO owner (id, name) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name', name); } // 0 is the owner
  say(id, extra) { this.sql.exec('UPDATE people SET extra = ? WHERE id = ?', extra, id); }
  remove(id) { for (const q of ['DELETE FROM people WHERE id = ?', 'DELETE FROM linked WHERE person = ?', 'DELETE FROM pass WHERE person = ?']) this.sql.exec(q, id); }
  // From the games library. The owner has given somebody there a name for their cards: a person with that name on this list, or a new one
  welcome(ref, name) {
    const same = t => t.normalize('NFKC').toLowerCase(), find = () => this.list().find(p => same(p.name) === same(name)); let p = find(); const known = !!p;
    if (!p) { if (!this.add(name)) return null; p = find(); }
    this.sql.exec('INSERT OR REPLACE INTO linked (ref, person) VALUES (?, ?)', ref, p.id); return { name: p.name, known };
  }
  farewell(ref) { this.sql.exec('DELETE FROM linked WHERE ref = ?', ref); } // the person stays on the list, with their private link
  issue(ref) { // null if the owner has removed the person here: only the owner can bring them back
    const person = this.sql.exec('SELECT person FROM linked WHERE ref = ?', ref).toArray()[0]?.person; if (!person) return null;
    this.sql.exec('DELETE FROM pass WHERE until < ?', Date.now()); const pass = newKey(); this.sql.exec('INSERT INTO pass (pass, person, until) VALUES (?, ?, ?)', pass, person, Date.now() + SOON); return pass;
  }
  redeem(pass) { const p = this.sql.exec('SELECT key FROM pass JOIN people ON people.id = pass.person WHERE pass = ? AND until > ?', pass, Date.now()).toArray()[0]; this.sql.exec('DELETE FROM pass WHERE pass = ?', pass); return p?.key ?? null; }
}
const people = env => env.PEOPLE.get(env.PEOPLE.idFromName('people'));
const text = (t, most) => [...String(t || '').replace(/\s+/g, ' ').trim()].slice(0, most).join('');

// The private line for the games library (repository j-games-library), inside the same Cloudflare account. Nobody else can call it.
// ref stands for one person in one group there. It is made from the group's key, which is never sent here.
export class Library extends WorkerEntrypoint {
  async welcome(ref, name) { const n = text(name, NAME); return REF.test(ref) && n ? people(this.env).welcome(ref, n) : null; }
  async farewell(ref) { if (REF.test(ref)) await people(this.env).farewell(ref); return true; }
  async pass(ref) { return REF.test(ref) ? people(this.env).issue(ref) : null; }
}

// Who holds this key: the owner, a person on the list, or nobody
async function whose(key, env) {
  if (!KEY.test(key || '')) return null;
  if (await hash(key) === env.OWNER) return 'owner';
  return await people(env).who(key) === null ? null : 'maker';
}

async function api(req, env, path, url) {
  if (req.method !== 'GET' && req.headers.get('Origin') !== url.origin) return say({ error: 'origin' }, 403);
  let m = null;
  if (req.method === 'POST') { const text = await req.text(); try { m = text.length < 1000 ? JSON.parse(text) : null; } catch {} if (!m || typeof m !== 'object') return say({ error: 'message' }, 400); }

  if (path === '/api/enter' && m) { // a private link was opened, or a pass from the games library: this browser remembers the person
    const key = KEY.test(m.pass) ? await people(env).redeem(m.pass) : String(m.key || ''), who = await whose(key, env);
    if (!who) return say({ error: 'key' }, 403);
    const keep = (name, value) => `${name}=${value}; Path=/; Max-Age=${YEAR}; HttpOnly; SameSite=Lax${url.protocol === 'https:' ? '; Secure' : ''}`, res = say({ who });
    res.headers.append('Set-Cookie', keep('maker', key));
    if (who !== 'owner' && await whose(cookie(req), env) === 'owner') res.headers.append('Set-Cookie', keep('owner', cookie(req))); // the owner's own phone, used as somebody: it can still open the list
    return res;
  }
  const who = await rights(req, env);
  if (path === '/api/me' && req.method === 'GET') return who ? say({ who, ...(KEY.test(cookie(req)) && await people(env).who(cookie(req)) || { name: who === 'owner' ? await people(env).owner() : '', extra: '' }) }) : say({ error: 'key' }, 403); // the name is filled in as the sender, the extra sentence goes into the message
  if (path === '/api/people') {
    if (who !== 'owner') return say({ error: 'owner' }, 403);
    const list = people(env);
    if (m?.do === 'add' || m?.do === 'rename') {
      const name = text(m.name, NAME); if (!name) return say({ error: 'name' }, 400);
      if (m.do === 'rename') await list.rename(Number(m.id) || 0, name); else if (!await list.add(name)) return say({ error: 'full' }, 400);
    }
    else if (m?.do === 'extra') await list.say(Number(m.id) || 0, text(m.extra, EXTRA)); // empty takes it away
    else if (m?.do === 'remove') await list.remove(Number(m.id) || 0);
    else if (m) return say({ error: 'message' }, 400);
    return say({ owner: await list.owner(), people: await list.list() });
  }
  return say({ error: 'none' }, 404);
}

const cookie = (req, name = 'maker') => new RegExp(`(?:^|;\\s*)${name}=([a-z0-9]{26})(?:;|$)`).exec(req.headers.get('Cookie') || '')?.[1];
// What this browser may do: 'owner', 'maker' or null
const rights = async (req, env) => { const who = await whose(cookie(req), env); return who !== 'owner' && await whose(cookie(req, 'owner'), env) === 'owner' ? 'owner' : who; };
const dress = (res, status) => { const out = new Response(res.body, { status: status || res.status, headers: res.headers }); for (const [k, v] of Object.entries(SAFE)) out.headers.set(k, v); return out; };

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    let path; try { path = decodeURIComponent(url.pathname).replace(/\/+/g, '/').toLowerCase(); } catch { return new Response('Not found', { status: 404 }); }
    if (path.startsWith('/api/')) return api(req, env, path, url);
    if (!path.startsWith('/create')) return env.ASSETS.fetch(req); // everybody may see the cards
    const who = await rights(req, env);
    if (who === 'owner' || (who && !path.startsWith('/create/people'))) return dress(await env.ASSETS.fetch(req));
    if (who) return new Response(null, { status: 302, headers: { ...SAFE, Location: '/create/' } });
    if (!/\.(js|css|svg|webp|png|jpg)$/.test(path)) return dress(await env.ASSETS.fetch(new Request(new URL('/door/', url))), 403);
    return new Response('Private', { status: 403, headers: SAFE });
  },
};
