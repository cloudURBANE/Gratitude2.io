// Same messages whether the referee is a Durable Object or a Game running right here.
import { Game, TICK, kit } from '../shared/sim.js';

const SILENT = 3500;            // the server speaks 20 times a second, so this much silence means the line is dead
const CLOCK = 9;                // where a position carries the time it was taken and the last news heard; the rest says whether anything changed
export class Online {
  constructor({ room, name, color, key, easy, back }, on) {
    Object.assign(this, { on, tries: 0, open: false, done: false, ping: 0, heard: 0 }); this.q = new URLSearchParams({ room, name, color, key, easy: easy ? 1 : 0 }); if (back) this.q.set('back', 1); this.connect();      // back: this phone was in the match a moment ago and did not press Play for a new one
    addEventListener('online', this.up = () => { if (!this.done && !this.ws) this.connect(); });
    let n = 0; this.beat = setInterval(() => { this.check(); if (!(n++ % 4)) this.send(['ping', performance.now() | 0]); }, 500);
  }
  connect() {
    clearTimeout(this.timer); const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${__AT__}/ws?${this.q}`);
    const slow = setTimeout(() => { if (ws.readyState === 0) this.lost(ws); }, 7000);
    ws.onopen = () => { clearTimeout(slow); if (ws !== this.ws) { ws.close(); return; } this.open = true; this.heard = performance.now(); };
    ws.onmessage = e => { if (this.done || ws !== this.ws) return; this.heard = performance.now(); let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'pong') this.ping = performance.now() - m.c; else { if (m.t === 'full') this.done = true; else if (m.t === 'hi') { this.tries = 0; this.q.set('back', 1); } this.on(m); } };
    ws.onclose = e => { clearTimeout(slow); if (this.done || ws !== this.ws) return; if (e.code === 4000 && e.reason !== 'Away too long') { this.done = true; this.on({ t: 'bye' }); return; } this.lost(ws); };
  }
  // Give up on this socket now and dial again. Safari can take a minute to admit a line died while the phone was locked.
  lost(ws) { if (this.done || ws !== this.ws) return; this.ws = null; this.open = false; try { ws.close(); } catch {} this.on({ t: 'lost', tries: ++this.tries }); clearTimeout(this.timer); this.timer = setTimeout(() => !this.done && !this.ws && this.connect(), Math.min(4000, 400 * this.tries)); }
  check() { if (this.open && !document.hidden && performance.now() - this.heard > SILENT) this.lost(this.ws); }
  wake() { if (this.done) return; if (!this.ws) this.connect(); else if (this.open) { const at = performance.now(), ws = this.ws; setTimeout(() => { if (ws === this.ws && this.heard < at) this.lost(ws); }, 1500); } }
  // On a bad line old positions are worthless and would only delay the shots queued behind them. Standing still needs no more than a sign of life.
  send(m) { const ws = this.ws; if (!this.open || ws?.readyState !== 1) return; if (m[0] === 's') { const t = performance.now(), same = m.filter((_, i) => i !== CLOCK && i !== CLOCK + 1).join(); if (ws.bufferedAmount > 1200 || (same === this.said && t - this.saidT < 200)) return; this.said = same; this.saidT = t; } ws.send(JSON.stringify(m)); }
  frame() {}
  close() { this.done = true; removeEventListener('online', this.up); clearInterval(this.beat); clearTimeout(this.timer); try { this.ws?.close(1000, 'left'); } catch {} }
}
export class Solo {
  constructor({ name, color, easy, save, ice, gatewaySeal }, on, keep) {
    this.on = on; this.keep = keep; this.game = new Game(undefined, ice); this.at = 0; const ok = !!save && this.game.restore(save.game); if (ok) this.at = this.game.wave;
    this.game.solo = true; this.game.addPlayer(1, name, color, ok ? save.kit : null, easy, gatewaySeal); this.acc = 0; this.solo = true; this.ping = 0; on({ t: 'hi', id: 1 }); on(this.game.roster());
  }
  send(m) { this.game.message(1, m); }
  frame(dt, paused) {
    if (paused) return; this.acc = Math.min(0.2, this.acc + dt);
    while (this.acc >= TICK) {
      this.acc -= TICK; this.game.step(TICK); this.clock = (this.clock || 0) + TICK * 1000; const g = this.game;
      if (g.phase === 'over' && this.at) { this.at = 0; this.keep(null); } else if (g.phase === 'wait' && g.wave > 0 && g.wave !== this.at) { this.at = g.wave; this.keep({ game: g.save(), kit: kit(g.players.get(1)) }); }      // every finished round is saved on the phone
      this.on(g.snapshot(this.clock));
    }
  }
  wake() {} close() {}
}
