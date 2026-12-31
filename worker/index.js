// One Worker serves the page, one Durable Object per room runs the match. The other maps, /frostbell/ and /zenith/, come from storage like the film,
// and their rooms (/frost, /zen) run the same game on their own walls (dist/frostbell-sim.js, dist/zenith-sim.js).
import { DurableObject } from 'cloudflare:workers';
import { brotliDecompressSync } from 'node:zlib';
import site, { BUILD, MEDIA } from '../dist/site.js';
import { Friends } from './friends.js';

const ROOM = /^[A-Z0-9]{1,12}$/;

const GRACE = 10000;              // how long only those who were in it may walk back into a match nobody is in
const SOON = { allowUnconfirmed: true };      // by default Cloudflare holds back everything a room sends until a save is safely on disk, a hitch for all at the end of every round. Losing one costs a round, so nobody waits for it
const HOLD = 300000;              // how long a match waits for phones that locked, crashed or lost signal
const LAG = 700, CHOKED = 2500;   // ms a phone may be behind on the news before it is sent less: sending on at full speed would only make the queue in front of it longer
const BURST = 200;                // messages a phone may send at once after a stall: five seconds of 20 positions and 18 shots; it refills at 12 a tick

// Files are packed into the Worker as ready-compressed bytes. A free Worker gets 10 ms of CPU, so nothing is decoded here.
// Asked for by hash they never change. A hash we do not have means the page is older or newer than this Worker.
function page(req, url, env) {
  const f = site[url.pathname === '/index.html' ? '/' : url.pathname];
  if (!f) return media(req, url, env);
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
  const want = url.searchParams.get('v');
  if (want && want !== f.tag) return new Response('Different version', { status: 409, headers: { 'Cache-Control': 'no-store' } });
  const headers = { 'Content-Type': f.type, 'Cache-Control': want ? 'public, max-age=31536000, immutable' : 'no-cache', ETag: `W/"${f.tag}"`, 'X-Content-Type-Options': 'nosniff' };
  if ((req.headers.get('If-None-Match') || '').includes(f.tag)) return new Response(null, { status: 304, headers });
  if (!f.br) return new Response(f.body, { headers });
  headers.Vary = 'Accept-Encoding';
  if (!/\bbr\b/.test(req.headers.get('Accept-Encoding') || '')) return new Response(brotliDecompressSync(new Uint8Array(f.body)), { headers });      // only local testing over plain http ends up here
  return new Response(f.body, { headers: { ...headers, 'Content-Encoding': 'br' }, encodeBody: 'manual' });
}

// The film, the large icon, the link card and the files of the other maps: streamed straight from storage. Keys are hashes, so a new file can never be mixed up with an old one.
async function media(req, url, env) {
  if (url.pathname === '/frostbell' || url.pathname === '/zenith') return Response.redirect(url.origin + url.pathname + '/' + url.search, 307);
  const f = MEDIA[url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname]; if (!f) return new Response('Not found', { status: 404 });
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
  const want = url.searchParams.get('v'); if (want && want !== f.tag) return new Response('Different version', { status: 409, headers: { 'Cache-Control': 'no-store' } });
  const headers = { 'Content-Type': f.type, 'Cache-Control': want ? 'public, max-age=31536000, immutable' : /^text/.test(f.type) ? 'no-cache' : 'public, max-age=86400', ETag: `W/"${f.tag}"`, 'X-Content-Type-Options': 'nosniff' };
  if ((req.headers.get('If-None-Match') || '').includes(f.tag)) return new Response(null, { status: 304, headers });
  try {
    const plain = f.br && !/\bbr\b/.test(req.headers.get('Accept-Encoding') || ''), body = await env.MEDIA.get(f.key, { type: plain ? 'arrayBuffer' : 'stream', cacheTtl: 86400 }); if (f.br) headers.Vary = 'Accept-Encoding';
    if (body) return plain ? new Response(brotliDecompressSync(new Uint8Array(body)), { headers }) : f.br ? new Response(body, { headers: { ...headers, 'Content-Encoding': 'br' }, encodeBody: 'manual' }) : new Response(body, { headers });
  } catch (e) { console.error('media', e); }
  return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
}

// Who is in a room, for the menu. One answer serves everybody for a few seconds, and a burst of questions about many rooms is
// turned away here, so asking can never cost more than a handful of room wake-ups. A room that is asleep answers and goes back to sleep.
const seen = new Map(); let looks = 0, lookT = 0;
async function who(url, env, rooms, at) {
  const room = (url.searchParams.get('room') || 'DOJO').toUpperCase(), now = Date.now(), headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
  if (!ROOM.test(room)) return new Response('Bad room', { status: 400 });
  const id = at + room, q = seen.get(id); if (q && now - q.at < 5000) return Response.json(q.body, { headers });
  if (now - lookT > 10000) { lookT = now; looks = 0; } if (++looks > 25) return new Response('Later', { status: 429, headers });
  try { const body = { ...await rooms.get(rooms.idFromName(room)).peek() }; if (seen.size > 200) seen.clear(); seen.set(id, { at: now, body }); return Response.json(body, { headers }); } catch { return new Response('Later', { status: 503, headers }); }
}

// Signing in and notifications: who plays on this phone. Only our own pages may ask, and the answer comes from the one list all rooms share.
const list = env => env.FRIENDS.get(env.FRIENDS.idFromName('all'));
async function friends(req, url, env) {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  if (URL.parse(req.headers.get('Origin') || '')?.host !== url.host) return new Response('Wrong origin', { status: 403 });
  if (!(+req.headers.get('Content-Length') <= 2000)) return new Response('Too long', { status: 413 });
  let m; try { m = await req.json(); } catch {} if (!m || typeof m !== 'object') return new Response('Bad request', { status: 400 });
  try { const a = { ...await list(env).ask(m, url.origin) }; return Response.json(a, { status: a.status || 200, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } }); } catch (e) { console.error('friends', e); return new Response('Later', { status: 503 }); }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url); if (url.pathname === '/friends') return friends(req, url, env);
    const at = /^\/(frost|zen)(?=\/)/.exec(url.pathname), rooms = !at ? env.ROOM : at[1] === 'zen' ? env.ZENITH : env.FROST, path = at ? url.pathname.slice(at[0].length) : url.pathname;
    if (path === '/who') return req.method === 'GET' ? who(url, env, rooms, url.pathname) : new Response('Method not allowed', { status: 405 });
    if (path !== '/ws') return page(req, url, env);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket only', { status: 426 });
    const origin = req.headers.get('Origin');
    if (origin && URL.parse(origin)?.host !== url.host) return new Response('Wrong origin', { status: 403 });
    const room = (url.searchParams.get('room') || 'DOJO').toUpperCase();
    if (!ROOM.test(room)) return new Response('Bad room', { status: 400 });
    return rooms.get(rooms.idFromName(room)).fetch(req);
  },
};

// The list of everyone who plays, and the notifications to their phones. One for the whole game.
export class FriendList extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.blockConcurrencyWhile(async () => { this.list = await new Friends(ctx.storage).load(); }); }
  ask(m, site) { return this.list.ask(m, site); }
  playing(m) { return this.list.playing(m); }
  left(key) { return this.list.left(key); }
  async gatewaySeal(key) { return (await this.ctx.storage.get('gateway-seal:' + key)) === true; }
  async awardGatewaySeals(keys) {
    await this.ctx.storage.put(Object.fromEntries(keys.map(key => ['gateway-seal:' + key, true])));
  }
}

// sim: the rules this room plays by, which know the map. They load when a room on that map opens, or the Worker takes longer to start than Cloudflare allows
export class GameRoom extends DurableObject {
  async rules() { return { ...await import('../shared/sim.js'), ...await import('../shared/frost.js') }; }
  map = '';
  tell(f) { this.ctx.waitUntil((async () => f(list(this.env)))().catch(e => console.error('friends', e))); }      // a match never waits for the list, and never stops because of it
  constructor(ctx, env) {
    super(ctx, env);
    this.socks = new Map();     // player id -> { ws, key, n }
    this.nextId = 1; this.loop = null; this.last = 0;
    // A deploy or a crash wipes memory. The last finished round is on disk, so the match carries on from there.
    ctx.blockConcurrencyWhile(async () => {      // nobody gets in before this is done
      this.sim = await this.rules(); this.fresh();
      try { const s = await ctx.storage.get('match'); if (s && Date.now() - s.at < HOLD * 2 && this.game.restore(s.game)) { this.match = s.match; this.emptyAt = Date.now(); this.kits = new Map(s.kits.map(([k, v]) => [k, { ...v, run: this.game.run, at: Date.now() }])); this.saved = this.game.wave; } } catch (e) { console.error('restore', e); this.fresh(); }
    });
  }
  fresh() { this.game = new this.sim.Game(); this.kits = new Map(); this.match = Date.now(); this.emptyAt = 0; this.saved = 0; this.fails = 0; this.left = false; }      // kits: reconnect key -> what they had, and in which match (run)
  kitOf(key) { const k = this.kits.get(key); return k && k.run === this.game.run && Date.now() - k.at < HOLD ? k : null; }      // guns and points belong to the match they were earned in
  // Nobody is here. Is what is left of the last match still somebody's? Not once it is lost or everyone walked out, and a stranger to it does not have to wait for whoever vanished.
  stale(key, back) { if (this.socks.size) return false; const mine = !!this.kitOf(key); if (this.game.phase === 'over') return !(mine && back); const gone = Date.now() - this.emptyAt; return !!this.emptyAt && (gone > HOLD || (!mine && this.game.wave > 0 && gone > GRACE)); }
  persist() {
    const game = this.game.save(); if (!(game.wave > 0) || this.game.phase === 'over') return;
    const kits = new Map([...this.kits].filter(([, k]) => k.run === this.game.run)); for (const [id, s] of this.socks) { const p = this.game.players.get(id); if (s.key && p) kits.set(s.key, this.sim.kit(p)); }
    this.ctx.storage.put('match', { at: Date.now(), match: this.match, game, kits: [...kits] }, SOON).catch(e => console.error('save', e));
  }
  forget() { this.saved = 0; this.ctx.storage.delete('match', SOON).catch(() => {}); }

  async fetch(req) {
    const q = new URL(req.url).searchParams, key = (q.get('key') || '').slice(0, 40);
    const gatewaySeal = this.game.watch && key ? await list(this.env).gatewaySeal(key).catch(e => { console.error('gateway seal', e); return false; }) : false;
    const back = q.get('back') === '1'; if (this.stale(key, back)) { this.fresh(); this.forget(); }
    this.game.ice = !(this instanceof FrostRoom || this instanceof ZenithRoom) && this.sim.iceRoom(q.get('room') || '');
    // A phone coming back from the lock screen replaces its own old connection.
    if (key) for (const [id, s] of this.socks) if (s.key === key) this.drop(id, 'Reconnected elsewhere');
    const [client, ws] = Object.values(new WebSocketPair());
    ws.accept();
    if (this.socks.size >= this.sim.MAX_PLAYERS) {
      ws.send(JSON.stringify({ t: 'full', max: this.sim.MAX_PLAYERS }));
      ws.close(4001, 'Room full');
      return new Response(null, { status: 101, webSocket: client });
    }
    const id = this.nextId++, kept = this.kitOf(key), saved = this.game.phase === 'over' && !back ? null : kept, same = !!saved;
    this.kits.delete(key);
    this.game.addPlayer(id, q.get('name'), Number(q.get('color')), same ? saved : null, q.get('easy') === '1', gatewaySeal);
    this.socks.set(id, { ws, key, n: BURST, gatewaySeal });
    ws.send(JSON.stringify({ t: 'hi', id, same, build: BUILD }));
    this.say(this.game.roster());
    ws.addEventListener('message', ev => this.onMessage(id, ev.data));
    ws.addEventListener('close', ev => this.drop(id, '', ev.code === 1000));
    ws.addEventListener('error', () => this.drop(id));
    if (key) { const m = { key, name: q.get('name'), color: Number(q.get('color')), map: this.map, room: (q.get('room') || '').toUpperCase(), here: [...this.socks.values()].map(s => s.key).filter(Boolean), site: new URL(req.url).origin }; this.tell(l => l.playing(m)); }
    if (!this.loop) { this.last = Date.now(); this.loop = setInterval(() => this.tick(), this.sim.TICK * 1000); }
    return new Response(null, { status: 101, webSocket: client });
  }

  // Names and round only. Changes nothing, so a look from the menu neither starts a match nor keeps one alive.
  peek() { return { p: [...this.socks.keys()].map(id => this.game.players.get(id)?.name).filter(Boolean), w: this.socks.size ? this.game.wave : 0, max: this.sim.MAX_PLAYERS }; }

  onMessage(id, data) {
    const s = this.socks.get(id);
    if (!s || typeof data !== 'string' || data.length > 200 || s.n < 1) return;
    s.n--; let m; try { m = JSON.parse(data); } catch { return; }
    if (!Array.isArray(m)) return;
    if (m[0] === 'ping') { try { s.ws.send(JSON.stringify({ t: 'pong', c: Number(m[1]) || 0 })); } catch { this.drop(id); } }
    else try { const now = Date.now(); if (m[0] === 's' && m[10] > 0) s.ack = Math.min(now, Number(m[10]) || 0); this.game.message(id, m, now); } catch (e) { console.error('message', data, e); }
  }

  drop(id, why, left) {
    const s = this.socks.get(id);
    if (!s) return;
    this.socks.delete(id);
    const p = this.game.removePlayer(id);
    if (s.key && p) { if (this.kits.size >= 64) this.kits.delete(this.kits.keys().next().value); this.kits.set(s.key, { ...this.sim.kit(p), run: this.game.run, at: Date.now(), left: !!left }); }
    try { s.ws.close(why ? 4000 : 1000, why); } catch {}
    if (s.key) this.tell(l => l.left(s.key));
    this.emptyAt = Date.now(); this.left = !!left;
    // The last one walked out: the next Play is a new match at once, unless a friend's signal dropped a moment ago
    if (left && !this.socks.size && ![...this.kits.values()].some(k => !k.left && k.run === this.game.run && Date.now() - k.at < GRACE)) { this.fresh(); this.forget(); this.emptyAt = Date.now(); this.left = true; }
    this.say(this.game.roster());
  }

  tick() {
    const { TICK } = this.sim, now = Date.now(), dt = Math.min(0.15, (now - this.last) / 1000);
    this.last = now;
    if (!this.socks.size) {      // hold the match briefly for a dropped signal, then sleep so an empty room costs nothing
      if (now - this.emptyAt > 25000) {
        clearInterval(this.loop); this.loop = null;
        if (this.left || this.game.phase === 'over' || !(this.game.save().wave > 0)) { this.fresh(); this.forget(); } else this.persist();   // left on purpose: next time starts at round 1
      }
      return;
    }
    // One bad frame must not end the evening: skip it, and if it keeps happening go back to the last finished round.
    try { for (let left = dt; left > 0.001; left -= TICK) this.game.step(Math.min(left, TICK)); this.fails = 0; } catch (e) { console.error('step', this.game.wave, e); if (++this.fails > 10) this.rebuild(); }
    if (this.game.phase === 'over') { if (this.saved) this.forget(); } else if (this.game.phase === 'wait' && this.game.wave > 0 && this.game.wave !== this.saved) { this.saved = this.game.wave; this.persist(); }
    if (this.game.watch?.seal) this.syncGatewaySeals(now);
    this.news(this.game.snapshot(now), now);
    for (const [id, s] of [...this.socks]) {
      s.n = Math.min(BURST, s.n + 12);
      if (this.game.time - (this.game.players.get(id)?.seen ?? 0) > 90) this.drop(id, 'Away too long');
    }
  }
  syncGatewaySeals(now) {
    if (now < (this.nextSealSync || 0)) return;
    const winners = [...this.socks].filter(([id, s]) => s.key && !s.gatewaySeal && this.game.players.get(id)?.gatewaySeal);
    if (!winners.length) return;
    this.nextSealSync = now + 5000;
    this.tell(async l => {
      await l.awardGatewaySeals(winners.map(([, s]) => s.key));
      for (const [, s] of winners) s.gatewaySeal = true;
    });
  }
  rebuild() { const old = this.game; this.game = new this.sim.Game(undefined, old.ice); this.game.restore(old.save()); this.fails = 0; for (const p of old.players.values()) this.game.addPlayer(p.id, p.name, p.color, this.sim.kit(p), p.easy); }
  // The state of the game, 20 times a second. A phone whose line cannot keep up gets every third or tenth one, with all that happened in between, so it falls behind by a moment and not by more and more.
  news(msg, now) {
    let text; this.beat = (this.beat || 0) + 1;
    for (const [id, s] of [...this.socks]) {
      const late = s.ack ? now - s.ack : 0, skip = late > CHOKED ? this.beat % 10 : late > LAG ? this.beat % 3 : 0; if (skip) { (s.held ||= []).push(...msg.ev); if (s.held.length > 400) s.held.splice(0, s.held.length - 400); continue; }
      const own = s.held?.length ? JSON.stringify({ ...msg, ev: [...s.held, ...msg.ev] }) : text ??= JSON.stringify(msg); s.held = null; try { s.ws.send(own); } catch { this.drop(id); }
    }
  }
  say(msg) {
    const text = JSON.stringify(msg);
    for (const [id, s] of [...this.socks]) try { s.ws.send(text); } catch { this.drop(id); }
  }
}
export class FrostRoom extends GameRoom { map = 'frostbell'; rules() { return import('../dist/frostbell-sim.js'); } }
export class ZenithRoom extends GameRoom { map = 'zenith'; rules() { return import('../dist/zenith-sim.js'); } }
