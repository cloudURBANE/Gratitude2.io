// One Worker serves the page, one Durable Object per room runs the match.
import { DurableObject } from 'cloudflare:workers';
import site from '../dist/site.js';
import { Game, TICK, MAX_PLAYERS } from '../shared/sim.js';

const ROOM = /^[A-Z0-9]{1,12}$/;

// Files are packed into the Worker already gzipped. ETags make a repeat visit nearly free.
function page(req, url) {
  const f = site[url.pathname === '/index.html' ? '/' : url.pathname];
  if (!f) return new Response('Not found', { status: 404 });
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
  const headers = { 'Content-Type': f.type, 'Cache-Control': 'no-cache', ETag: `W/"${f.tag}"`, 'X-Content-Type-Options': 'nosniff' };
  if ((req.headers.get('If-None-Match') || '').includes(f.tag)) return new Response(null, { status: 304, headers });
  f.bytes ||= Uint8Array.from(atob(f.body), c => c.charCodeAt(0));
  if (!f.gz) return new Response(f.bytes, { headers });
  return new Response(f.bytes, { headers: { ...headers, 'Content-Encoding': 'gzip' }, encodeBody: 'manual' });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== '/ws') return page(req, url);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket only', { status: 426 });
    const origin = req.headers.get('Origin');
    if (origin && URL.parse(origin)?.host !== url.host) return new Response('Wrong origin', { status: 403 });
    const room = (url.searchParams.get('room') || 'DOJO').toUpperCase();
    if (!ROOM.test(room)) return new Response('Bad room', { status: 400 });
    return env.ROOM.get(env.ROOM.idFromName(room)).fetch(req);
  },
};

export class GameRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.game = new Game();
    this.socks = new Map();     // player id -> { ws, key, n }
    this.scores = new Map();    // reconnect key -> { score, kills, at }
    this.nextId = 1; this.loop = null; this.last = 0;
  }

  async fetch(req) {
    const q = new URL(req.url).searchParams, key = (q.get('key') || '').slice(0, 40);
    // A phone coming back from the lock screen replaces its own old connection.
    if (key) for (const [id, s] of this.socks) if (s.key === key) this.drop(id, 'Reconnected elsewhere');
    const [client, ws] = Object.values(new WebSocketPair());
    ws.accept();
    if (this.socks.size >= MAX_PLAYERS) {
      ws.send(JSON.stringify({ t: 'full', max: MAX_PLAYERS }));
      ws.close(4001, 'Room full');
      return new Response(null, { status: 101, webSocket: client });
    }
    const id = this.nextId++, saved = this.scores.get(key);
    this.scores.delete(key);
    const same = saved && saved.match === this.match && Date.now() - saved.at < 180000;
    this.game.addPlayer(id, q.get('name'), Number(q.get('color')), same ? saved : null);
    this.socks.set(id, { ws, key, n: 0 });
    ws.send(JSON.stringify({ t: 'hi', id }));
    this.say(this.game.roster());
    ws.addEventListener('message', ev => this.onMessage(id, ev.data));
    ws.addEventListener('close', () => this.drop(id));
    ws.addEventListener('error', () => this.drop(id));
    if (!this.loop) { this.match = Date.now(); this.last = Date.now(); this.loop = setInterval(() => this.tick(), TICK * 1000); }
    return new Response(null, { status: 101, webSocket: client });
  }

  onMessage(id, data) {
    const s = this.socks.get(id);
    if (!s || typeof data !== 'string' || data.length > 200 || ++s.n > 12) return;   // n resets every tick
    let m; try { m = JSON.parse(data); } catch { return; }
    if (m[0] === 'ping') s.ws.send(JSON.stringify({ t: 'pong', c: Number(m[1]) || 0 }));
    else this.game.message(id, m);
  }

  drop(id, why) {
    const s = this.socks.get(id);
    if (!s) return;
    this.socks.delete(id);
    const p = this.game.removePlayer(id);
    if (s.key && p && this.scores.size < 64) this.scores.set(s.key, { score: p.score, kills: p.kills, at: Date.now(), match: this.match });
    try { s.ws.close(why ? 4000 : 1000, why); } catch {}
    this.emptyAt = Date.now();
    this.say(this.game.roster());
  }

  tick() {
    const now = Date.now(), dt = Math.min(0.15, (now - this.last) / 1000);
    this.last = now;
    if (!this.socks.size) {      // hold the match briefly for a dropped signal, then sleep so an empty room costs nothing
      if (now - this.emptyAt > 25000) { clearInterval(this.loop); this.loop = null; this.scores.clear(); this.game = new Game(); }
      return;
    }
    for (let left = dt; left > 0.001; left -= TICK) this.game.step(Math.min(left, TICK));
    this.say(this.game.snapshot(now));
    for (const [id, s] of [...this.socks]) {
      s.n = 0;
      if (this.game.time - (this.game.players.get(id)?.seen ?? 0) > 90) this.drop(id, 'Away too long');
    }
  }
  say(msg) {
    const text = JSON.stringify(msg);
    for (const [id, s] of [...this.socks]) try { s.ws.send(text); } catch { this.drop(id); }
  }
}
