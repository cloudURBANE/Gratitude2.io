// Thumbs, a gamepad, or mouse and keyboard. Produces: move vector, look delta, held/pressed buttons.
import { G, hit, elOf, onStickSide } from './pads.js';
import { me, opt } from './state.js';
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), PALM = 62;
const RUN = 1.45, HOLD = 0.5;                                // a run starts at the arrows, well past a full-speed walk; held at the very top for half a second it keeps going without the thumb
const PAD = { 0: 'jump', 1: 'blade', 2: 'use', 3: 'swap', 5: 'blade', 6: 'aim', 7: 'fire', 11: 'blade', 12: 'use' };      // Xbox names: A jump, B katana, X use or reload, Y swap, right bumper katana, triggers aim and fire, press the left stick to run
if (__SCHOOL__) PAD[4] = 'wire';                             // the school has the wire on the left bumper and on E
export class Input {
  constructor(layer, onFirstTouch) {
    this.move = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; this.held = {}; this.pressed = {}; this.keys = {}; this.touch = matchMedia('(pointer: coarse)').matches; this.enabled = false; this.sprint = this.lock = this.pad = false; this.stuck = 0; this.was = {};
    this.fingers = new Map(); this.layer = layer; this.stick = layer.querySelector('#stick'); this.nub = layer.querySelector('#nub'); this.keySprint = false;
    const live = { passive: false };
    layer.addEventListener('touchstart', e => { e.preventDefault(); if (!this.touch || this.pad) { this.touch = true; this.pad = false; document.body.classList.add('touch'); } onFirstTouch(); this.sweep(e); for (const t of e.changedTouches) this.down(t, e.timeStamp); }, live);
    layer.addEventListener('touchmove', e => { e.preventDefault(); if (this.fingers.size > e.touches.length) this.sweep(e); for (const t of e.changedTouches) this.drag(t, e.timeStamp); }, live);
    for (const n of ['touchend', 'touchcancel']) layer.addEventListener(n, e => { e.preventDefault(); for (const t of e.changedTouches) this.up(t.identifier); this.sweep(e); }, live);
    // Safari: no pinch zoom, no double-tap zoom, no text loupe while playing
    for (const n of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick']) document.addEventListener(n, e => e.preventDefault(), live);
    addEventListener('keydown', e => { if (!this.enabled || e.target.tagName === 'INPUT') return; if (!e.repeat) this.key(e.code, true); if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); });
    addEventListener('keyup', e => this.key(e.code, false));
    layer.addEventListener('mousedown', e => { if (this.touch) return; onFirstTouch(); if (document.pointerLockElement !== layer) { try { layer.requestPointerLock()?.catch?.(() => {}); } catch {} this.free = true; } if (!this.enabled) return; if (e.button === 0) this.set('fire', true); if (e.button === 2) this.set('aim', !this.held.aim); });
    addEventListener('mouseup', e => { if (!this.touch && e.button === 0) this.set('fire', false); });
    addEventListener('mousemove', e => { if (this.enabled && !this.touch && document.pointerLockElement === layer) { this.look.x += e.movementX * 0.42; this.look.y += e.movementY * 0.42; } });
    addEventListener('wheel', () => { if (this.enabled) this.pressed.swap = true; }, { passive: true });
    for (const n of ['blur', 'pagehide', 'orientationchange']) addEventListener(n, () => this.reset());      // a thumb still down after a turn is picked up again by its next move
    addEventListener('gamepadconnected', () => { this.hasPad = true; });
  }
  get soft() { return this.touch || this.pad; }              // thumbs get aim help, a mouse does not
  reset() { this.fingers.clear(); this.held = {}; this.keys = {}; this.halt(); this.keySprint = false; this.layer.querySelectorAll('.dn').forEach(b => b.classList.remove('dn')); }
  halt() { this.move.x = this.move.y = 0; this.sprint = this.lock = false; this.stick.className = this.stick.style.transform = this.nub.style.transform = ''; }
  set(b, v) { if (v && !this.held[b]) this.pressed[b] = true; this.held[b] = v; }
  take(b) { const v = this.pressed[b]; this.pressed[b] = false; return v; }
  key(c, v) {
    this.keys[c] = v; const k = this.keys;
    this.move.x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0); this.move.y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); this.keySprint = !!(k.ShiftLeft || k.ShiftRight);
    const map = { Space: 'jump', KeyR: 'reload', KeyQ: 'swap', ...(__SCHOOL__ ? { KeyE: 'wire' } : {}), KeyF: 'use', KeyV: 'blade', Escape: 'menu' }; if (map[c]) this.set(map[c], v); if (v && (c === 'Digit1' || c === 'Digit2')) this.pressed['gun' + c[5]] = true;
  }
  // Safari sometimes forgets to say that a finger left (screen edge, system gestures, calls). Every event lists who is really there.
  sweep(e) { for (const id of this.fingers.keys()) { let on = false; for (const t of e.touches) if (t.identifier === id) on = true; if (!on) this.up(id); } }
  stickFinger() { for (const f of this.fingers.values()) if (f.stick) return f; return null; }
  down(t, at, moved) {
    const x = t.clientX, y = t.clientY, f = { x, y, at, sx: x, sy: y, v: 0, ax: 0, ay: 0 }; this.fingers.set(t.identifier, f);
    if (G.tab && Math.max(t.radiusX || 0, t.radiusY || 0) > PALM) return;                                                       // the heel of a hand resting on an iPad
    const b = moved ? null : hit(x, y);
    if (b) {
      f.b = b; f.el = elOf(b); f.look = b !== 'fire2'; f.slack = 6; f.el.classList.add('dn'); if (b !== 'fire' && b !== 'fire2') navigator.vibrate?.(8);
      if (b === 'aim') { this.set('aim', !this.held.aim); this.unlock(); } else { f.held = b === 'fire2' ? 'fire' : b; this.set(f.held, true); if (f.held === 'fire' || b === 'blade') this.unlock(); }
    } else if (onStickSide(x)) {
      const old = this.stickFinger(); if (old) { if (old.live) return; old.stick = false; }                                      // a hand that only rests on the edge gives way to the thumb that wants to walk
      this.halt(); f.stick = true; f.ox = x; f.oy = y; this.base(f); this.nub.style.transform = ''; this.stick.className = 'on';
    } else { f.look = true; f.slack = 3; }
  }
  base(f) { this.stick.style.transform = `translate(${f.ox.toFixed(1)}px,${f.oy.toFixed(1)}px)`; }
  drag(t, at) {
    const f = this.fingers.get(t.identifier); if (!f) { if (this.enabled) this.down(t, at, true); return; } const x = t.clientX, y = t.clientY;
    if (f.stick) {
      let dx = x - f.ox, dy = y - f.oy; const R = G.R, d = Math.hypot(dx, dy), up = -dy > Math.abs(dx) * (this.sprint ? 0.5 : 0.85), reach = up ? 2.5 * R : 1.45 * R;
      if (d > reach) { f.ox += dx * (1 - reach / d); f.oy += dy * (1 - reach / d); this.base(f); }                               // the base trails a thumb that wanders, and leaves room to push up into a run
      const k = Math.min(1, d / R) / (d || 1); dx *= k; dy *= k; const m = Math.hypot(dx, dy), z = m < 0.13 ? 0 : (m - 0.13) / 0.87 / m; if (m > 0.13) f.live = true;
      this.move.x = dx * z; this.move.y = -dy * z; if (this.sprint) this.move.x *= 0.8;
      const ran = this.sprint; this.sprint = up && d > R * (ran ? RUN - 0.35 : RUN); f.top = this.sprint && opt.lock && y < f.oy - R * 2.05; if (!f.top) { this.lock = false; f.topT = 0; }
      if (this.sprint && !ran && !this.held.fire) this.held.aim = false;                                                       // starting a run lowers the gun; aiming during a run ends the run
      const run = Math.min(d, reach) / (d || 1), out = this.sprint; this.nub.style.transform = `translate(${out ? (x - f.ox) * run * 0.5 : dx * R}px,${out ? Math.max(y - f.oy, -2.1 * R) : dy * R}px)`; const c = 'on' + (out ? ' run' : '') + (this.lock ? ' lock' : ''); if (this.stick.className !== c) this.stick.className = c;
    } else if (f.look) {
      if (f.slack) { const l = Math.hypot(x - f.sx, y - f.sy); if (l < f.slack) return; f.slack = 0; f.x = x; f.y = y; f.at = at; return; }      // a tap, or a thumb rolling onto FIRE, does not nudge the aim
      const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy), ms = clamp(at - f.at, 4, 60); f.v = lerp(f.v, d * G.gain / ms, 0.5);
      const g = (0.84 + 1.05 * clamp((f.v - 0.06) / 1.5, 0, 1)) * G.gain; f.ax += dx * g; f.ay += dy * g * (0.52 + 0.36 * Math.min(1, Math.abs(dy) / (Math.abs(dx) + 0.01)));      // speed, not distance per event: slow drags are precise, flicks turn you round. A thumb sweeps in an arc, so sideways swipes barely tilt.
    }
    f.x = x; f.y = y; f.at = at;
  }
  up(id) {
    const f = this.fingers.get(id); if (!f) return; this.fingers.delete(id); if (f.look && f.v > 0) { this.look.x += f.ax; this.look.y += f.ay; }
    if (f.b) { let still = false, same = false; for (const q of this.fingers.values()) { if (q.held && q.held === f.held) still = true; if (q.b === f.b) same = true; } if (f.held && !still) this.set(f.held, false); if (!same) f.el.classList.remove('dn'); }
    if (f.stick) { if (this.lock) { this.move.x = 0; this.move.y = 1; this.stuck = 0; this.stick.style.transform = ''; this.stick.className = 'auto'; } else this.halt(); }
  }
  unlock() { if (this.lock && !this.stickFinger()) this.halt(); }
  // Once a frame, before anything reads the controls.
  poll(dt) {
    if (this.fingers.size) this.gather();
    const s = this.stickFinger(); if (s?.top && !this.lock && (s.topT = (s.topT || 0) + dt) > HOLD) { this.lock = true; this.stick.className = 'on run lock'; navigator.vibrate?.(8); }
    if (this.lock && !this.stickFinger() && ((this.stuck = me.speed < 1.2 ? this.stuck + dt : 0) > 0.7 || me.down)) this.halt();      // running into a wall lets go
    if (this.hasPad) this.gamepad(dt);
  }
  gather() {
    let b = null, bd = 0; for (const f of this.fingers.values()) if (f.look) { const d = Math.abs(f.ax) + Math.abs(f.ay); if (d > bd) { bd = d; b = f; } }      // two fingers sliding together turn you once, not twice
    if (b) { this.look.x += b.ax; this.look.y += b.ay; } for (const f of this.fingers.values()) f.ax = f.ay = 0;
  }
  gamepad(dt) {
    let p = null; for (const q of navigator.getGamepads?.() || []) if (q?.connected && q.axes.length > 3) { p = q; break; } if (!p) { this.pad = false; return; }
    const ax = i => { const v = p.axes[i]; return Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86; }, x = ax(0), y = -ax(1), u = ax(2), v = ax(3), dn = i => !!p.buttons[i]?.pressed; let any = x || y || u || v;
    for (const i in PAD) { const q = dn(i), n = PAD[i]; if (q === !!this.was[i]) continue; this.was[i] = q; any = any || q; if (!this.enabled) continue; this.set(n, q); if (i === '2' && q && !elOf('use').classList.contains('on')) this.pressed.reload = true; }
    if (dn(9) !== !!this.was[9]) { this.was[9] = dn(9); if (dn(9)) this.pressed.menu = true; } if (!this.enabled) return;
    if (any && !this.pad) { this.pad = true; document.body.classList.remove('touch'); } if (!this.pad) return;
    this.move.x = x; this.move.y = y; if (dn(10)) this.sprint = true; if (y < 0.5) this.sprint = false; const s = 520 * dt; this.look.x += u * (0.35 + 0.65 * Math.abs(u)) * s; this.look.y += v * (0.35 + 0.65 * Math.abs(v)) * s * 0.7;
  }
}
