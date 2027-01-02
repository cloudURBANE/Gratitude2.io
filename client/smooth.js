// Smooth motion over an uneven line. Everything that moves is shown a little in the past, so there is always a next position to move toward. How far in the past is
// measured, not guessed: just enough for the line as it is right now, so a good one feels immediate and a bad one stays smooth. Pure maths, tested in test/net.test.mjs.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), KEEP = 120, AHEAD = 130;      // samples remembered (six seconds); how many ms a body may carry on without news

// One stream of samples, each stamped with the time it was taken on the sender's clock. feed() when one arrives, tick() once a frame gives the moment to show.
export class Clock {
  constructor(least = 60, most = 400) { this.least = least; this.most = most; this.reset(); }
  reset() { this.offs = []; this.need = []; this.off = null; this.last = null; this.at = null; this.delay = 100; }
  feed(T, now) {
    if (this.last !== null && T <= this.last) return false;
    this.offs.push(T - now); if (this.offs.length > KEEP * 2) this.offs.shift(); this.off = Math.max(...this.offs);      // the fastest one in a while tells how the two clocks compare
    if (this.last !== null && T - this.last < 1000) { this.need.push(now + this.off - this.last); if (this.need.length > KEEP) this.need.shift(); }      // how old the newest sample had become when this one came
    if (this.need.length) { const s = [...this.need].sort((a, b) => a - b); this.delay = clamp(s[Math.floor((s.length - 1) * 0.98)] + 6, this.least, this.most); }
    this.last = T; return true;
  }
  tick(now, ms) {
    if (this.off === null) return null; const want = now + this.off - this.delay; if (this.at === null || Math.abs(want - this.at) > 700) return this.at = want;
    this.at += ms; const e = want - this.at; this.at += clamp(e * 0.08, -ms * 0.16, ms * 0.1); return this.at;      // time never jumps: it runs a little slow or a little fast until it is right
  }
}
// Where between two samples the moment T lies. u goes past 1 for a short while when nothing newer has come
export function between(list, T, time = q => q.t) {
  let i = list.length - 1; while (i > 0 && time(list[i]) > T) i--; const a = list[i], b = list[i + 1];
  if (b) return [a, b, clamp((T - time(a)) / (time(b) - time(a) || 1), 0, 1)]; const p = list[i - 1]; if (!p || T <= time(a)) return [a, a, 1];
  const gap = time(a) - time(p) || 1; return [p, a, 1 + Math.min(AHEAD, T - time(a)) / gap];
}
// Continue an airborne friend's last short arc only through the same
// bounded packet gap as horizontal motion. Never extrapolate a lift.
export function jumpY(a,b,u,ms){
  const y=b[2];
  if(u<=1)return a[2]+(y-a[2])*u;
  if(!(b[6]&16)||b[6]&64||a===b||ms<10||ms>240)return y;
  const dt=ms*.001,t=Math.min(.13,(u-1)*dt);
  return y+clamp((y-a[2])/dt-10.25*dt,-12,8)*t-10.25*t*t;
}
// Too far for one step: it was put somewhere else (a lift, a new match, a burrow), so it is there at once and does not fly across the map
export const leapt = (dx, dy, dz, ms) => Math.hypot(dx, dy, dz) > 2.5 + ms * 0.03;
// A body that carried on by itself and was wrong is eased over to the truth instead of snapping to it. o keeps the error between frames.
export function settle(o, x, y, z, guess, dt) {
  const e = o.err ||= { x: 0, y: 0, z: 0, g: false, sx: x, sy: y, sz: z };
  if (e.g && !guess) { e.x = e.sx - x; e.y = e.sy - y; e.z = e.sz - z; if (Math.hypot(e.x, e.y, e.z) > 2.5) e.x = e.y = e.z = 0; }
  const k = Math.exp(-11 * dt); if (!guess) { e.x *= k; e.y *= k; e.z *= k; } e.g = guess; o.x = x + e.x; o.y = y + e.y; o.z = z + e.z; e.sx = o.x; e.sy = o.y; e.sz = o.z;
}
