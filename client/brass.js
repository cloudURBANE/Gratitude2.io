// Spent cases. One pooled instanced draw: thrown from the gun, tumbling, bouncing with a tinkle, left lying where the fight was.
import * as THREE from 'three';
import { geo, material, LOW } from './gfx.js';
import { ground } from '../shared/world.js';
import * as snd from './audio.js';
const O = new THREE.Object3D(), R = Math.random, N = 72, OFF = new THREE.Matrix4().makeScale(0, 0, 0);
export class Brass {
  constructor(scene) {
    this.m = new THREE.InstancedMesh(geo('shell'), material('shell'), N); this.m.frustumCulled = false; this.m.visible = false; this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < N; i++) this.m.setMatrixAt(i, OFF); scene.add(this.m);
    this.i = 0; this.live = 0; this.q = Array.from({ length: N }, () => ({ t: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, c: 0, wa: 0, wb: 0, wc: 0, hits: 0, f: 0, s: 1 }));
  }
  toss(x, y, z, vx, vy, vz, s = 1) { const q = this.q[this.i = (this.i + 1) % (LOW ? 14 : N)]; q.t = LOW ? 2.5 : 14; q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.a = R() * 6; q.b = R() * 6; q.c = R() * 6; q.wa = (R() - 0.5) * 50; q.wb = (R() - 0.5) * 40; q.wc = 14 + R() * 26; q.hits = 0; q.f = ground(x, z, y); q.s = s; }
  frame(dt) {
    let live = 0; for (let i = 0; i < N; i++) {
      const q = this.q[i]; if (q.t <= 0) continue; q.t -= dt; if (q.t <= 0) { this.m.setMatrixAt(i, OFF); continue; } live++;
      q.vy -= 11 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.a += q.wa * dt; q.b += q.wb * dt; q.c += q.wc * dt; const low = q.f + 0.006 * q.s;
      if (q.y < low) { q.y = low; if (q.vy < -0.5) { q.vy *= -0.32 - R() * 0.12; q.vx *= 0.55; q.vz *= 0.55; q.wa *= 0.5; q.wc *= -0.5; if (!q.hits++) snd.tinkle(q.s); } else { q.vy = 0; q.vx *= 1 - Math.min(1, 9 * dt); q.vz *= 1 - Math.min(1, 9 * dt); q.wa = q.wb = q.wc = 0; q.a = 0; q.c *= 1 - Math.min(1, 14 * dt); } }
      O.position.set(q.x, q.y, q.z); O.rotation.set(q.a, q.b, q.c); O.scale.setScalar(q.s * Math.min(1, q.t * 4)); O.updateMatrix(); this.m.setMatrixAt(i, O.matrix);
    }
    if (live || this.live) this.m.instanceMatrix.needsUpdate = true; this.live = live; this.m.visible = live > 0;
  }
}
