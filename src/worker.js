// The cards are plain files and need no server. This small part guards the creation page: only people with a private link get in.
import { DurableObject } from 'cloudflare:workers';

const KEY = /^[a-z0-9]{26}$/, MOST = 50, NAME = 40, YEAR = 400 * 24 * 3600;
const SAFE = {
  'Cache-Control': 'private, no-cache', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};
const say = (body, status = 200, more = {}) => Response.json(body, { status, headers: { ...SAFE, 'Cache-Control': 'no-store', ...more } });
const hash = async text => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))), b => b.toString(16).padStart(2, '0')).join('');
const newKey = () => { const abc = 'abcdefghijklmnopqrstuvwxyz0123456789'; let k = ''; while (k.length < 26) for (const b of crypto.getRandomValues(new Uint8Array(40))) if (b < 252 && k.length < 26) k += abc[b % 36]; return k; };

// The people who may make cards. Each has a key of their own, so one can be removed without touching the others.
export class People extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS people (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, key TEXT NOT NULL UNIQUE)'); this.sql.exec('CREATE TABLE IF NOT EXISTS owner (id INTEGER PRIMARY KEY CHECK (id = 1), name TEXT NOT NULL)'); }
  list() { return this.sql.exec('SELECT id, name, key FROM people ORDER BY id').toArray(); }
  who(key) { return this.sql.exec('SELECT name FROM people WHERE key = ?', key).toArray()[0]?.name ?? null; }
  owner() { return this.sql.exec('SELECT name FROM owner').toArray()[0]?.name ?? ''; }
  add(name) { if (this.list().length >= MOST) return false; this.sql.exec('INSERT INTO people (name, key) VALUES (?, ?)', name, newKey()); return true; }
  rename(id, name) { if (id) this.sql.exec('UPDATE people SET name = ? WHERE id = ?', name, id); else this.sql.exec('INSERT INTO owner (id, name) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name', name); } // 0 is the owner
  remove(id) { this.sql.exec('DELETE FROM people WHERE id = ?', id); }
}
const people = env => env.PEOPLE.get(env.PEOPLE.idFromName('people'));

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

  if (path === '/api/enter' && m) { // a private link was opened: this browser remembers it
    const key = String(m.key || ''), who = await whose(key, env);
    if (!who) return say({ error: 'key' }, 403);
    return say({ who }, 200, { 'Set-Cookie': `maker=${key}; Path=/; Max-Age=${YEAR}; HttpOnly; SameSite=Lax${url.protocol === 'https:' ? '; Secure' : ''}` });
  }
  const who = await whose(cookie(req), env);
  if (path === '/api/me' && req.method === 'GET') return who ? say({ who, name: await (who === 'owner' ? people(env).owner() : people(env).who(cookie(req))) || '' }) : say({ error: 'key' }, 403); // the name is filled in as the sender
  if (path === '/api/people') {
    if (who !== 'owner') return say({ error: 'owner' }, 403);
    const list = people(env);
    if (m?.do === 'add' || m?.do === 'rename') {
      const name = [...String(m.name || '').replace(/\s+/g, ' ').trim()].slice(0, NAME).join(''); if (!name) return say({ error: 'name' }, 400);
      if (m.do === 'rename') await list.rename(Number(m.id) || 0, name); else if (!await list.add(name)) return say({ error: 'full' }, 400);
    }
    else if (m?.do === 'remove') await list.remove(Number(m.id) || 0);
    else if (m) return say({ error: 'message' }, 400);
    return say({ owner: await list.owner(), people: await list.list() });
  }
  return say({ error: 'none' }, 404);
}

const cookie = req => /(?:^|;\s*)maker=([a-z0-9]{26})(?:;|$)/.exec(req.headers.get('Cookie') || '')?.[1];
const dress = (res, status) => { const out = new Response(res.body, { status: status || res.status, headers: res.headers }); for (const [k, v] of Object.entries(SAFE)) out.headers.set(k, v); return out; };

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    let path; try { path = decodeURIComponent(url.pathname).replace(/\/+/g, '/').toLowerCase(); } catch { return new Response('Not found', { status: 404 }); }
    if (path.startsWith('/api/')) return api(req, env, path, url);
    if (!path.startsWith('/create')) return env.ASSETS.fetch(req); // everybody may see the cards
    const who = await whose(cookie(req), env);
    if (who === 'owner' || (who && !path.startsWith('/create/people'))) return dress(await env.ASSETS.fetch(req));
    if (who) return new Response(null, { status: 302, headers: { ...SAFE, Location: '/create/' } });
    if (!/\.(js|css|svg|webp|png|jpg)$/.test(path)) return dress(await env.ASSETS.fetch(new Request(new URL('/door/', url))), 403);
    return new Response('Private', { status: 403, headers: SAFE });
  },
};
