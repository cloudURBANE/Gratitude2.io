// Same messages whether the referee is a Durable Object or a Game running right here.
import { Game, TICK } from '../shared/sim.js';

export class Online {
  constructor({ room, name, color, key }, on) { Object.assign(this, { on, tries: 0, open: false, done: false, ping: 0 }); this.q = new URLSearchParams({ room, name, color, key }); this.connect(); this.beat = setInterval(() => this.send(['ping', performance.now() | 0]), 3000); }
  connect() {
    const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?${this.q}`);
    const slow = setTimeout(() => { if (ws.readyState === 0) ws.close(); }, 7000);
    ws.onopen = () => { clearTimeout(slow); this.open = true; this.tries = 0; };
    ws.onmessage = e => { if (this.done || ws !== this.ws) return; const m = JSON.parse(e.data); if (m.t === 'pong') this.ping = performance.now() - m.c; else { if (m.t === 'full') this.done = true; this.on(m); } };
    ws.onclose = e => { clearTimeout(slow); this.open = false; if (this.done || ws !== this.ws) return; if (e.code === 4000) { this.done = true; this.on({ t: 'bye' }); return; } this.on({ t: 'lost', tries: ++this.tries }); this.timer = setTimeout(() => !this.done && this.connect(), Math.min(4000, 400 * this.tries)); };
  }
  wake() { if (!this.open && !this.done && this.ws.readyState > 1) { clearTimeout(this.timer); this.connect(); } }
  send(m) { if (this.open && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  frame() {}
  close() { this.done = true; clearInterval(this.beat); clearTimeout(this.timer); this.ws.close(); }
}
export class Solo {
  constructor({ name, color }, on) { this.on = on; this.game = new Game(); this.game.addPlayer(1, name, color); this.acc = 0; this.solo = true; this.ping = 0; on({ t: 'hi', id: 1 }); on(this.game.roster()); }
  send(m) { this.game.message(1, m); }
  frame(dt, paused) { if (paused) return; this.acc = Math.min(0.2, this.acc + dt); while (this.acc >= TICK) { this.acc -= TICK; this.game.step(TICK); this.clock = (this.clock || 0) + TICK * 1000; this.on(this.game.snapshot(this.clock)); } }
  wake() {} close() {}
}
