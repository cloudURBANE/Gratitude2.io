// The wire: hold the button and a hook flies from the left wrist, bites into stone or timber, and winds you in. Let go and you keep the speed.
// The pull is worked out here, on the phone that is being pulled; friends only see the line.
import * as THREE from 'three';
import { me, fx } from './state.js';
import { EYE, raycast, clamp } from '../shared/world.js';
import * as snd from './audio.js';
export const REACH = 30, FLY = 95, REEL = 17, ANGLE = 1.7;
export const wire = { on: false, out: false, t: 0, fly: 0, L: 0, p: [0, 0, 0], miss: false, cool: 0, arm: 0, kick: 0, can: false };
const eye = () => [me.x, me.y + EYE, me.z];
// Where the hook would bite, or null
export function anchor(d) { const e = eye(), q = raycast(...e, d.x, d.y, d.z, REACH, me.mask); return q < REACH && q > 1.6 ? [e[0] + d.x * q, e[1] + d.y * q, e[2] + d.z * q] : null; }
export function drop(fling) {
  if (!wire.out) return; if (wire.on && fling) { const v = Math.hypot(me.vx, me.vy, me.vz), k = Math.min(1.04, 24 / (v || 1)); me.vx *= k; me.vy *= k; me.vz *= k; if (wire.L < 3.5) me.vy = Math.max(me.vy, 6.5); } wire.on = wire.out = false; wire.cool = 0.25; snd.reel(0); me.jumps = Math.min(me.jumps, 1); }
// Before the player moves. Returns true while the line carries them.
export function pull(dt, inp, d, busy) {
  const w = wire; w.cool -= dt; w.kick *= Math.exp(-9 * dt); w.arm += ((w.out ? 1 : 0) - w.arm) * (1 - Math.exp(-(w.out ? 26 : 9) * dt)); if (busy || me.down || me.turret) { inp.take('wire'); drop(false); return false; }
  if (inp.take('wire') && !w.out && w.cool <= 0) { const a = anchor(d), e = eye(); w.miss = !a; w.p = a || [e[0] + d.x * REACH, e[1] + d.y * REACH, e[2] + d.z * REACH]; w.fly = Math.hypot(w.p[0] - e[0], w.p[1] - e[1], w.p[2] - e[2]) / FLY; w.t = 0; w.out = true; w.on = false; w.kick = 1; w.bit = false; snd.play('wire'); }
  if (!w.out) return false; w.t += dt; if (!inp.held.wire) { drop(true); return false; }
  const e = eye(), dx = w.p[0] - e[0], dy = w.p[1] - e[1], dz = w.p[2] - e[2], l = Math.hypot(dx, dy, dz) || 1, ux = dx / l, uy = dy / l, uz = dz / l;
  if (!w.on) { if (w.t < w.fly) return false; if (w.miss) { if (w.t > w.fly + 0.12) drop(false); return false; } w.on = w.bit = true; w.L = l; w.stall = 0; snd.play('latch', Math.min(12, l * 0.5)); snd.reel(1); fx.shake = Math.max(fx.shake, 0.22); }
  // a line that has gone round a corner is let go, so nobody is dragged through a wall
  if ((w.look = (w.look || 0) - dt) < 0) { w.look = 0.1; const q = raycast(...e, ux, uy, uz, l, me.mask); w.stall = q < l - 0.9 ? w.stall + 0.1 : 0; if (w.stall > 0.35) { drop(false); return false; } }
  const v = me.vx * ux + me.vy * uy + me.vz * uz, k = clamp((REEL - v) * 5, 0, 62) * dt; if (l > ANGLE) { me.vx += ux * k; me.vy += uy * k; me.vz += uz * k; w.L = Math.min(w.L, l); } else { const q = Math.exp(-9 * dt); me.vx *= q; me.vy = me.vy * q + 9 * dt; me.vz *= q; }
  if (l > w.L + 0.05) { const o = me.vx * ux + me.vy * uy + me.vz * uz; if (o < 0) { me.vx -= ux * o; me.vy -= uy * o; me.vz -= uz * o; } }
  if (!me.air && uy > 0.1) { me.vy = Math.max(me.vy, 4); me.air = true; me.coyote = 0; me.jumps = 1; } return true;
}

/* ---------- what you see: the line, the hook, and the arm that threw it ---------- */
const UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), M = new THREE.Matrix4();
const glint = () => new THREE.ShaderMaterial({ uniforms: { k: { value: 1 } }, vertexShader: 'varying vec3 n; varying float y; void main(){ n=normalize(normalMatrix*normal); y=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 n; varying float y; uniform float k; void main(){ float s=pow(max(0.,n.y*.6+n.z*.5),6.); gl_FragColor=vec4((vec3(.13,.15,.18)+vec3(.55,.62,.7)*s)*k,1.); }' });
function hookMesh() {      // a steel barrel with three swept flukes
  const g = new THREE.Group(), m = glint(), add = (geo, f) => { const q = new THREE.Mesh(geo, m); f?.(q); g.add(q); return q; }; add(new THREE.CylinderGeometry(0.022, 0.03, 0.16, 8)); add(new THREE.ConeGeometry(0.026, 0.12, 8), q => { q.position.y = 0.14; }); add(new THREE.TorusGeometry(0.022, 0.006, 6, 12), q => { q.position.y = -0.1; });
  const s = new THREE.Shape(); s.moveTo(0, 0.1); s.lineTo(0.05, 0.075); s.lineTo(0.115, -0.045); s.lineTo(0.082, -0.012); s.lineTo(0.03, 0.03); s.lineTo(0, 0.02); const f = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 }); f.translate(0.015, 0, -0.007); for (let i = 0; i < 3; i++) add(f, q => { q.rotation.y = i * 2.094; }); return g;
}
export class WireView {
  constructor(view) {
    this.v = view; this.lines = []; for (let i = 0; i < 4; i++) { const line = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), glint()), hook = hookMesh(); line.frustumCulled = false; line.visible = hook.visible = false; line.matrixAutoUpdate = false; view.scene.add(line, hook); this.lines.push({ line, hook }); }
  }
  put(q, a, b, r = 0.007) { const { line, hook } = q; line.visible = hook.visible = true; D.copy(b).sub(a); const l = D.length() || 1; D.divideScalar(l); line.quaternion.setFromUnitVectors(UP, D); M.compose(A.copy(a).addScaledVector(D, l / 2), line.quaternion, B.set(r, l, r)); line.matrix.copy(M); line.matrixWorldNeedsUpdate = true; hook.position.copy(b).addScaledVector(D, -0.08); hook.quaternion.copy(line.quaternion); }
  // hand: where the line leaves the wrist, in the world
  frame(dt, hand) {
    let n = 0; const w = wire, v = this.v; if (w.out && hand) { const u = w.on ? 1 : clamp(w.t / (w.fly || 0.01), 0, 1); this.p ||= new THREE.Vector3(); this.p.set(...w.p); if (!w.on) this.p.lerpVectors(hand, this.p, u); this.put(this.lines[n++], hand, this.p); if (w.bit) { w.bit = false; for (let i = 0; i < 9; i++) v.fx.add(...w.p, (Math.random() - 0.5) * 6, Math.random() * 3, (Math.random() - 0.5) * 6, [1, 0.72, 0.35], 0.07, 0.35, { grav: 9, kind: 2 }); v.dustAt(...w.p, 4, 0.5); } }
    for (const q of v.ninjas.values()) if (q.on && q.wire && q.P && n < 4) { A.set(...(q.P[12] || q.P[0])); this.h ||= new THREE.Vector3(); this.h.copy(A); this.p2 ||= new THREE.Vector3(); this.p2.set(...q.wire); this.put(this.lines[n++], this.h, this.p2, 0.012); }
    for (; n < 4; n++) this.lines[n].line.visible = this.lines[n].hook.visible = false;
  }
}
