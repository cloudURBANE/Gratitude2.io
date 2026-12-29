// The room behind the Frostbell map. It runs no match of its own: the first player's phone does (the host), and this passes messages on.
// Everything a player sends is a JSON list. ['@', id, ...] goes to one player, ['s', ...] is the host's picture of the world, anything else goes to everybody else.
export const RELAY = { max: 4, size: 6000, burst: 150, rate: 45, quiet: 2500 };
const text = (s, n, or) => String(s ?? '').replace(/[^\p{L}\p{N} _'.-]/gu, '').trim().slice(0, n) || or;
export class Relay {
  constructor(now = () => Date.now()) { this.now = now; this.who = new Map(); this.host = 0; this.next = 1; this.heard = 0; this.round = 0; }
  // send(string) and close(reason) are the player's line. Returns the new id, or 0 when the room is full.
  join({ name, color, key }, send, close) {
    if (key) for (const [id, p] of this.who) if (p.key === key) { this.leave(id); p.close('Reconnected elsewhere'); }      // a phone coming back replaces its own old line
    if (this.who.size >= RELAY.max) { send(JSON.stringify(['full', RELAY.max])); return 0; }
    const id = this.next++, p = { id, name: text(name, 14, 'Ninja ' + id), color: Math.abs(Number(color) | 0) % 8, key, send, close, n: RELAY.burst, at: this.now() }; this.who.set(id, p); if (!this.host) this.lead(id, true);
    this.tell(id, ['you', id, this.host, [...this.who.values()].map(q => [q.id, q.name, q.color])]); this.rest(id, ['in', id, p.name, p.color]); return id;
  }
  leave(id) { if (!this.who.delete(id)) return; this.rest(id, ['out', id]); if (this.host === id) { this.host = 0; const q = [...this.who.values()].sort((a, b) => b.at - a.at)[0]; if (q) this.lead(q.id); else this.round = 0; } }
  lead(id, silent) { this.host = id; this.heard = this.now(); if (!silent) this.rest(0, ['host', id]); }
  tell(id, m) { const p = this.who.get(id); if (p) this.put(p, JSON.stringify(m)); }
  rest(id, m) { const t = JSON.stringify(m); for (const p of [...this.who.values()]) if (p.id !== id) this.put(p, t); }
  put(p, t) { try { p.send(t); } catch { this.leave(p.id); } }
  message(id, data) {
    const p = this.who.get(id), t = this.now(); if (!p || typeof data !== 'string' || data.length > RELAY.size) return; p.n = Math.min(RELAY.burst, p.n + (t - p.at) / 1000 * RELAY.rate); p.at = t; if (p.n < 1) return; p.n--;
    let m; try { m = JSON.parse(data); } catch { return; } if (!Array.isArray(m) || typeof m[0] !== 'string') return;
    if (m[0] === 'ping') return this.tell(id, ['pong', Number(m[1]) || 0]); if (['you', 'in', 'out', 'host', 'full'].includes(m[0])) return;      // only the room itself says these
    if (id === this.host) { if (m[0] === 's') { this.heard = t; this.round = Number(m[1]) | 0; } } else { if (m[0] === 's') return; if (t - this.heard > RELAY.quiet) this.lead(id); }      // the host's phone went dark: whoever is still talking takes over
    if (m[0] === '@') { const [, to, ...body] = m; if (body.length) this.tell(to, [id, ...body]); return; } this.rest(id, [id, ...m]);
  }
  peek() { return { p: [...this.who.values()].map(p => p.name), w: this.who.size ? this.round : 0, max: RELAY.max }; }
}
