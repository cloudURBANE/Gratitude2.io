// Smoke, sparks, tracers, warning rings and marks: everything that is not solid.
import * as THREE from 'three';
import { terrain } from '../shared/world.js';
import { U, lightAt, LOW } from './gfx.js';
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const R = Math.random, film = c => { c *= U.uExp.value; return Math.sqrt(Math.min(1, Math.max(0, c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14)))); };
// What a dusty surface looks like in the light at that spot, already tone mapped
export const lit = (alb, x, y, z, k = 1) => { const l = lightAt(x, y, z); return alb.map((a, i) => film(a * (l[i] * 1.5 + 0.04) * k)); };
// four sprites: soft glow, smoke puff, spark, speck
function atlas() {
  const S = 128, [c, x] = canvas(S * 2, S * 2), im = x.createImageData(S * 2, S * 2), n = (a, b) => { const h = (i, j) => { const q = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return q - Math.floor(q); }, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
  for (let j = 0; j < S * 2; j++) for (let i = 0; i < S * 2; i++) { const kx = i / S | 0, ky = j / S | 0, u = (i % S + 0.5) / S * 2 - 1, v = (j % S + 0.5) / S * 2 - 1, r = Math.hypot(u, v), k = kx + ky * 2, e = Math.max(0, 1 - r); let a; if (k === 0) a = e * e * (0.6 + e * 0.4); else if (k === 1) { const f = n(u * 3 + 9, v * 3) * 0.5 + n(u * 6, v * 6 + 5) * 0.3 + n(u * 13, v * 13) * 0.2; a = Math.max(0, Math.min(1, (1 - r * r - (1 - f) * 0.75) * 1.7)); } else if (k === 2) a = Math.max(0, 1 - Math.abs(u) * 5) * Math.max(0, 1 - Math.abs(v)) ** 0.5; else a = r + n(u * 4 + 3, v * 4) * 0.5 < 0.95 ? 1 : 0; const o = (j * S * 2 + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = a * 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = false; t.flipY = false; return t;
}
export const SOFT = 0, SMOKE = 1, SPARK = 2, SPECK = 3;
export class Particles {
  constructor(n) {
    this.n = n; this.i = 0; const F = k => new Float32Array(n * k); this.life = F(1); this.max = F(1); this.v = F(3); this.s = F(2); this.g = F(1); this.a = F(1); this.d = F(1); this.c = F(3); this.live = 0;
    const g = this.geo = new THREE.BufferGeometry(), D = (k, s) => { const b = new THREE.BufferAttribute(new Float32Array(n * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; }; this.pos = D('position', 3); this.col = D('aCol', 4); this.size = D('aSize', 1); this.rot = D('aRot', 2);
    this.mat = new THREE.ShaderMaterial({ uniforms: { uH: { value: 400 }, m: { value: atlas() } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 aCol; attribute float aSize; attribute vec2 aRot; uniform float uH; varying vec4 vC; varying vec4 vR; void main(){ vC=aCol; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; float c=cos(aRot.x),s=sin(aRot.x); vR=vec4(c,s,mod(aRot.y,2.)*.5,floor(aRot.y*.5)*.5); gl_PointSize=aSize>0.?min(aSize*uH/max(-v.z,.1),260.):0.; float near=smoothstep(.15,.7,-v.z); vC*=near; }',
      fragmentShader: 'uniform sampler2D m; varying vec4 vC; varying vec4 vR; void main(){ vec2 p=gl_PointCoord-.5; p=vec2(p.x*vR.x-p.y*vR.y,p.x*vR.y+p.y*vR.x); if(max(abs(p.x),abs(p.y))>.49) discard; gl_FragColor=vC*texture2D(m,(p+.5)*.5+vR.zw).a; }' });
    this.obj = new THREE.Points(g, this.mat); this.obj.frustumCulled = false; this.obj.renderOrder = 5;
  }
  add(x, y, z, vx, vy, vz, col, size, life, { glow = 1, grav = 0, grow = 0, alpha = 1, kind = SOFT, drag = 0 } = {}) { if (LOW && kind === SMOKE && (this.thin = !this.thin)) return; const i = this.i = (this.i + 1) % this.n, k = i * 3; this.pos.array[k] = x; this.pos.array[k + 1] = y; this.pos.array[k + 2] = z; this.v[k] = vx; this.v[k + 1] = vy; this.v[k + 2] = vz; this.c[k] = col[0]; this.c[k + 1] = col[1]; this.c[k + 2] = col[2]; this.s[i * 2] = size; this.s[i * 2 + 1] = grow; this.life[i] = this.max[i] = life; this.g[i] = grav; this.a[i] = alpha * (glow ? 1 : -1); this.d[i] = drag; this.rot.array[i * 2] = R() * 6.283; this.rot.array[i * 2 + 1] = kind; }
  burst(x, y, z, n, speed, col, size, life, o) { for (let i = 0; i < n; i++) { const a = R() * 6.283, u = R() * 2 - 1, r = Math.sqrt(1 - u * u), s = speed * (0.4 + R() * 0.6); this.add(x, y, z, Math.cos(a) * r * s, u * s, Math.sin(a) * r * s, col, size * (0.6 + R() * 0.8), life * (0.6 + R() * 0.6), o); } }
  update(dt) {
    const p = this.pos.array, c = this.col.array, s = this.size.array; let live = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { s[i] = 0; continue; } live++; this.life[i] -= dt; const k = i * 3, q = i * 4, t = Math.max(0, this.life[i] / this.max[i]), a = Math.abs(this.a[i]) * Math.min(1, t * 1.8), f = this.d[i] ? Math.exp(-this.d[i] * dt) : 1;
      this.v[k] *= f; this.v[k + 1] = this.v[k + 1] * f - this.g[i] * dt; this.v[k + 2] *= f; p[k] += this.v[k] * dt; p[k + 1] += this.v[k + 1] * dt; p[k + 2] += this.v[k + 2] * dt; s[i] = this.life[i] > 0 ? this.s[i * 2] + this.s[i * 2 + 1] * (1 - t) : 0; c[q] = this.c[k] * a; c[q + 1] = this.c[k + 1] * a; c[q + 2] = this.c[k + 2] * a; c[q + 3] = this.a[i] > 0 ? 0 : a;
    }
    this.obj.visible = live > 0; if (live) this.pos.needsUpdate = this.col.needsUpdate = this.size.needsUpdate = this.rot.needsUpdate = true;
  }
}
export class Beams {                                         // tracers and lightning
  constructor(n) {
    this.n = n; this.list = []; const g = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < n; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); const D = s => { const b = new THREE.BufferAttribute(new Float32Array(n * 4 * s), s); b.setUsage(THREE.DynamicDrawUsage); return b; }; this.p = D(3); this.c = D(4); for (let i = 0; i < n * 4; i++) this.c.array[i * 4 + 3] = i & 1 ? 1 : -1;
    g.setAttribute('position', this.p); g.setAttribute('aC', this.c); g.setIndex(idx); this.geo = g; this.obj = new THREE.Mesh(g, new THREE.ShaderMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec4 aC; varying vec4 v; void main(){ v=aC; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec4 v; void main(){ float k=1.-abs(v.w); gl_FragColor=vec4(v.rgb*(k*k+pow(k,6.)),1.); }' })); this.obj.frustumCulled = false; this.obj.renderOrder = 6;
  }
  add(ax, ay, az, bx, by, bz, w, col, life, fly = 0) { if (this.list.length >= this.n) this.list.shift(); this.list.push({ a: [ax, ay, az], b: [bx, by, bz], w, col, life, max: life, fly }); }
  update(dt, cam) {
    this.list = this.list.filter(b => (b.life -= dt) > 0); const P = this.p.array, C = this.c.array; let i = 0;
    for (const b of this.list) {
      const t = b.life / b.max; let [ax, ay, az] = b.a, [bx, by, bz] = b.b; if (b.fly) { const u = 1 - t, s = Math.min(1, u * 1.15), e = Math.max(0, s - b.fly), dx = bx - ax, dy = by - ay, dz = bz - az;[ax, ay, az, bx, by, bz] = [ax + dx * e, ay + dy * e, az + dz * e, ax + dx * s, ay + dy * s, az + dz * s]; }
      const dx = bx - ax, dy = by - ay, dz = bz - az, vx = cam.x - ax, vy = cam.y - ay, vz = cam.z - az; let nx = dy * vz - dz * vy, ny = dz * vx - dx * vz, nz = dx * vy - dy * vx; const l = (Math.hypot(nx, ny, nz) || 1) / b.w; nx /= l; ny /= l; nz /= l; P.set([ax - nx, ay - ny, az - nz, ax + nx, ay + ny, az + nz, bx - nx, by - ny, bz - nz, bx + nx, by + ny, bz + nz], i * 12);
      const k = b.fly ? 1 : t, q = b.fly ? 0.1 : k; for (let v = 0; v < 4; v++) { const m = v < 2 ? q : k, o = i * 16 + v * 4; C[o] = b.col[0] * m; C[o + 1] = b.col[1] * m; C[o + 2] = b.col[2] * m; } i++;
    }
    this.obj.visible = i > 0; this.geo.setDrawRange(0, i * 6); if (i) this.p.needsUpdate = this.c.needsUpdate = true;
  }
}
export class GroundRing {                                    // hugs the ground: lightning warnings and shockwaves
  constructor(scene, col, fill) { this.N = 40; const g = new THREE.BufferGeometry(), idx = [], N = this.N, c = []; this.p = new THREE.BufferAttribute(new Float32Array(N * 6), 3); for (let i = 0; i < N; i++) { const n = (i + 1) % N; idx.push(i * 2, i * 2 + 1, n * 2, n * 2, i * 2 + 1, n * 2 + 1); c.push(...col, fill ? 0.14 : 0, ...col, 0.95); } g.setAttribute('position', this.p); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(idx); this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.visible = false; scene.add(this.mesh); this.on = false; }
  set(x, y, z, r0, r1, lift = 0.12) { const P = this.p.array; for (let i = 0; i < this.N; i++) { const a = i / this.N * 6.283, c = Math.cos(a), s = Math.sin(a);[r0, r1].forEach((r, k) => { const px = x + c * r, pz = z + s * r; P.set([px, Math.max(terrain(px, pz), y === null ? -99 : y) + lift, pz], (i * 2 + k) * 3); }); } this.p.needsUpdate = true; }
}
// Dark stains that multiply what is under them: contact shadows, bullet holes, scorch, blood.
const O = new THREE.Object3D(), Z = new THREE.Vector3(0, 0, 1), NV = new THREE.Vector3();
export class Stains {
  constructor(scene, n, order = 1) { const g = new THREE.PlaneGeometry(1, 1), m = this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, vertexShader: 'varying vec2 v; varying vec3 c; void main(){ v=uv*2.-1.; c=instanceColor; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; varying vec3 c; void main(){ float r=length(v); float k=c.z>.5?1.-smoothstep(.25,1.,r+.35*sin(atan(v.y,v.x)*5.+c.y*40.)*sin(atan(v.y,v.x)*3.+c.y*9.)*r):(1.-r)*(1.-r)*step(r,1.); vec3 t=c.z>1.5?vec3(.42,.08,.07):vec3(.16,.13,.12); gl_FragColor=vec4(mix(vec3(1.),t,clamp(k*c.x,0.,1.)),1.); }' }), n); m.setColorAt(0, new THREE.Color()); m.frustumCulled = false; m.renderOrder = order; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); this.n = n; this.i = 0; this.C = new THREE.Color(); }
  set(i, x, y, z, nx, ny, nz, s, k, kind) { O.position.set(x, y, z); O.quaternion.setFromUnitVectors(Z, NV.set(nx, ny, nz)); O.scale.setScalar(s); O.updateMatrix(); this.m.setMatrixAt(i, O.matrix); this.m.setColorAt(i, this.C.setRGB(k, R(), kind)); }
  mark(x, y, z, n, s, k, kind) { this.set(this.i, x + n[0] * 0.012, y + n[1] * 0.012, z + n[2] * 0.012, ...n, s, k, kind); this.i = (this.i + 1) % this.n; this.m.count = Math.min(this.n, Math.max(this.m.count, this.i || this.n)); this.touch(); }
  touch() { this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true; this.m.visible = this.m.count > 0; }
}
