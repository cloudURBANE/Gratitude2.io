// Thumbs, or mouse and keyboard. Produces: move vector, look delta, held/pressed buttons.
const STICK = 50;
export class Input {
  constructor(layer, onFirstTouch) {
    this.move = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; this.held = {}; this.pressed = {}; this.keys = {}; this.touch = matchMedia('(pointer: coarse)').matches; this.enabled = false;
    this.fingers = new Map(); this.layer = layer; this.stick = layer.querySelector('#stick'); this.nub = layer.querySelector('#nub'); this.keySprint = false;
    const opt = { passive: false };
    layer.addEventListener('touchstart', e => { e.preventDefault(); if (!this.touch) { this.touch = true; document.body.classList.add('touch'); } onFirstTouch(); for (const t of e.changedTouches) this.down(t); }, opt);
    layer.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) this.drag(t); }, opt);
    for (const n of ['touchend', 'touchcancel']) layer.addEventListener(n, e => { e.preventDefault(); for (const t of e.changedTouches) this.up(t.identifier); }, opt);
    // Safari: no pinch zoom, no double-tap zoom, no text loupe while playing
    for (const n of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick']) document.addEventListener(n, e => e.preventDefault(), opt);
    addEventListener('keydown', e => { if (!this.enabled || e.target.tagName === 'INPUT') return; if (!e.repeat) this.key(e.code, true); if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); });
    addEventListener('keyup', e => this.key(e.code, false));
    layer.addEventListener('mousedown', e => { if (this.touch) return; onFirstTouch(); if (document.pointerLockElement !== layer) { try { layer.requestPointerLock()?.catch?.(() => {}); } catch {} this.free = true; } if (!this.enabled) return; if (e.button === 0) this.set('fire', true); if (e.button === 2) this.set('aim', !this.held.aim); });
    addEventListener('mouseup', e => { if (!this.touch && e.button === 0) this.set('fire', false); });
    addEventListener('mousemove', e => { if (this.enabled && !this.touch && document.pointerLockElement === layer) { this.look.x += e.movementX * 0.42; this.look.y += e.movementY * 0.42; } });
    addEventListener('wheel', () => { if (this.enabled) this.pressed.swap = true; }, { passive: true });
    addEventListener('blur', () => this.reset());
  }
  reset() { this.fingers.clear(); this.held = {}; this.keys = {}; this.move.x = this.move.y = 0; this.stick.classList.remove('on'); this.layer.querySelectorAll('.on').forEach(b => b.classList.remove('on')); }
  set(b, v) { if (v && !this.held[b]) this.pressed[b] = true; this.held[b] = v; }
  take(b) { const v = this.pressed[b]; this.pressed[b] = false; return v; }
  key(c, v) {
    this.keys[c] = v; const k = this.keys;
    this.move.x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0); this.move.y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); this.keySprint = !!(k.ShiftLeft || k.ShiftRight);
    const map = { Space: 'jump', KeyR: 'reload', KeyQ: 'swap', KeyE: 'dash', KeyC: 'dash', KeyF: 'use', KeyV: 'blade', Escape: 'menu' }; if (map[c]) this.set(map[c], v); if (v && (c === 'Digit1' || c === 'Digit2')) this.pressed['gun' + c[5]] = true;
  }
  down(t) {
    const b = t.target.closest?.('[data-b]'), f = { x: t.clientX, y: t.clientY, b: b?.dataset.b, el: b };
    if (b) { b.classList.add('on'); if (f.b === 'aim') this.set('aim', !this.held.aim); else { f.held = f.b.replace('2', ''); this.set(f.held, true); } f.look = f.b !== 'fire2'; }
    else if (t.clientX < innerWidth * 0.44 && ![...this.fingers.values()].some(q => q.stick)) { f.stick = true; f.ox = t.clientX; f.oy = t.clientY; this.stick.style.transform = `translate(${f.ox}px,${f.oy}px)`; this.nub.style.transform = ''; this.stick.classList.add('on'); }
    else f.look = true;
    this.fingers.set(t.identifier, f);
  }
  drag(t) {
    const f = this.fingers.get(t.identifier); if (!f) return;
    if (f.stick) {
      let dx = t.clientX - f.ox, dy = t.clientY - f.oy; const d = Math.hypot(dx, dy);
      if (d > STICK * 1.5) { f.ox += dx * (1 - STICK * 1.5 / d); f.oy += dy * (1 - STICK * 1.5 / d); this.stick.style.transform = `translate(${f.ox}px,${f.oy}px)`; }     // base trails a thumb that wanders
      const k = Math.min(1, d / STICK) / (d || 1); dx *= k; dy *= k; const m = Math.hypot(dx, dy), z = m < 0.14 ? 0 : (m - 0.14) / 0.86 / m; this.move.x = dx * z; this.move.y = -dy * z; this.nub.style.transform = `translate(${dx * STICK}px,${dy * STICK}px)`;
    } else if (f.look) {
      const dx = t.clientX - f.x, dy = t.clientY - f.y, gain = 1 + Math.min(1, Math.hypot(dx, dy) / 26) * 0.7;                          // slow drags are precise, flicks turn you round
      this.look.x += dx * gain; this.look.y += dy * gain;
    }
    f.x = t.clientX; f.y = t.clientY;
  }
  up(id) { const f = this.fingers.get(id); if (!f) return; this.fingers.delete(id); f.el?.classList.remove('on'); if (f.held && ![...this.fingers.values()].some(q => q.held === f.held)) this.set(f.held, false); if (f.stick) { this.move.x = this.move.y = 0; this.stick.classList.remove('on'); } }
}
