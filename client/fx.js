import { pulseReach } from './tower-effects.js';
// Smoke, sparks, tracers, warning rings and marks: everything that is not solid.
import * as THREE from 'three';
import { terrain, ground, raycast, clamp, outside } from '../shared/world.js';
import { GUNS, GUN } from '../shared/guns.js';
import { U, lightAt, LOW } from './gfx.js';
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const R = Math.random, film = c => { c *= U.uExp.value * 1.12; return Math.min(1, Math.max(0, c * (c * 6.2 + 0.5) / (c * (c * 6.2 + 1.7) + 0.06))); };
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
      vertexShader: 'attribute vec4 aCol; attribute float aSize; attribute vec2 aRot; uniform float uH; varying vec4 vC; varying vec4 vR; void main(){ vC=aCol; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; float c=cos(aRot.x),s=sin(aRot.x); vR=vec4(c,s,mod(aRot.y,2.)*.5,floor(aRot.y*.5)*.5); gl_PointSize=aSize>0.?min(aSize*uH/max(-v.z,.1),260.):0.; float near=aRot.y==1.?smoothstep(.55,1.85,-v.z):smoothstep(.15,.7,-v.z); vC*=near; }',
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
  set(x, y, z, r0, r1, lift = 0.12) {
    const clip = __ZENITH__ && y !== null;
    const P = this.p.array;
    for (let i = 0; i < this.N; i++) {
      const a = i / this.N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const limit = clip ? pulseReach(x, y, z, c, s, r1, this.mask || 0, raycast) : Infinity;
      for (let k = 0; k < 2; k++) {
        const reach = Math.min(k ? r1 : r0, limit);
        const px = x + c * reach, pz = z + s * reach, index = (i * 2 + k) * 3;
        P[index] = px;
        P[index + 1] = (clip ? y : Math.max(terrain(px, pz), y ?? -99)) + lift;
        P[index + 2] = pz;
      }
    }
    this.p.needsUpdate = true;
  }
}
// Dark stains that multiply what is under them: contact shadows, bullet holes, scorch.
const O = new THREE.Object3D(), Z = new THREE.Vector3(0, 0, 1), NV = new THREE.Vector3();
export class Stains {
  constructor(scene, n, order = 1) { const g = new THREE.PlaneGeometry(1, 1), m = this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, vertexShader: 'varying vec2 v; varying vec3 c; void main(){ v=uv*2.-1.; c=instanceColor; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; varying vec3 c; void main(){ float r=length(v); float k=c.z>.5?1.-smoothstep(.25,1.,r+.35*sin(atan(v.y,v.x)*5.+c.y*40.)*sin(atan(v.y,v.x)*3.+c.y*9.)*r):(1.-r)*(1.-r)*step(r,1.); vec3 t=c.z>1.5?vec3(.43,.075,.05):vec3(.16,.13,.12); gl_FragColor=vec4(mix(vec3(1.),t,clamp(k*c.x,0.,1.)),1.); }' }), n); m.setColorAt(0, new THREE.Color()); m.frustumCulled = false; m.renderOrder = order; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); this.n = n; this.i = 0; this.C = new THREE.Color(); }
  set(i, x, y, z, nx, ny, nz, s, k, kind) { O.position.set(x, y, z); O.quaternion.setFromUnitVectors(Z, NV.set(nx, ny, nz)); O.scale.setScalar(s); O.updateMatrix(); this.m.setMatrixAt(i, O.matrix); this.m.setColorAt(i, this.C.setRGB(k, R(), kind)); }
  mark(x, y, z, n, s, k, kind) { this.set(this.i, x + n[0] * 0.012, y + n[1] * 0.012, z + n[2] * 0.012, ...n, s, k, kind); this.i = (this.i + 1) % this.n; this.m.count = Math.min(this.n, Math.max(this.m.count, this.i || this.n)); this.touch(); }
  touch() { this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true; this.m.visible = this.m.count > 0; }
}

/* ---------- the two weapons that are not guns ---------- */
// Small loose things that are thrown, tumble and lie: sheets of paper, rust and plate off the floor, spent hulls, the Garand's clip. One draw for each kind.
const E = new THREE.Euler(), OFF = new THREE.Matrix4().makeScale(0, 0, 0), PLAIN = { vertexShader: 'varying vec3 n,c; varying vec2 v; void main(){ v=uv; c=instanceColor; n=mat3(viewMatrix)*mat3(instanceMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }' };
export function hullGeo() { const g = new THREE.CylinderGeometry(0.0102, 0.0102, 0.06, 9, 3, false), c = [], p = g.attributes.position; for (let i = 0; i < p.count; i++) { const brass = p.getY(i) < -0.012; if (brass && p.getY(i) > -0.025) p.setY(i, -0.0125); c.push(...(brass ? [0.78, 0.6, 0.3] : [0.42, 0.06, 0.045])); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; }      // brass head down, wine red paper up
function clipGeo() { const g = new THREE.BufferGeometry(), p = [], n = [], c = [], u = [], box = (w, h, d, x, y, z) => { const b = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed(); p.push(...b.attributes.position.array); n.push(...b.attributes.normal.array); u.push(...b.attributes.uv.array); for (let i = 0; i < b.attributes.position.count; i++) c.push(0.4, 0.39, 0.37); }; box(0.018, 0.034, 0.0014, 0, 0, 0.016); box(0.0014, 0.034, 0.026, 0.0085, 0, 0.003); box(0.0014, 0.034, 0.026, -0.0085, 0, 0.003); box(0.005, 0.0014, 0.02, 0.006, 0.0165, 0.004); box(0.005, 0.0014, 0.02, -0.006, 0.0165, 0.004); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; }
function sheetGeo() { const g = new THREE.PlaneGeometry(0.2, 0.28, 3, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getX(i) ** 2 * 1.6 + Math.sin(p.getY(i) * 14) * 0.012); g.computeVertexNormals(); return g; }
function flakeGeo() { const g = new THREE.IcosahedronGeometry(0.03, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 1.5, p.getY(i) * 0.22, p.getZ(i) * (0.8 + 0.4 * Math.sin(p.getX(i) * 90))); g.computeVertexNormals(); return g; }
const KINDS = {
  sheet: { n: 34, geo: sheetGeo, two: true, drag: 1.5, g: 2.6, life: 5, frag: 'varying vec3 n,c; varying vec2 v; void main(){ float k=.62+.38*abs(normalize(n).y), l=step(.5,fract(v.y*17.))*step(.12,v.x)*step(v.x,.86-.3*fract(sin(floor(v.y*17.)*7.3)*43.))*step(.1,v.y)*step(v.y,.9); gl_FragColor=vec4(c*k*(1.-.3*l),1.); }' },      // a page out of a register: lines of writing, no words
  flake: { n: 40, geo: flakeGeo, drag: 0.4, g: 13, life: 3.4 }, hull: { n: 12, geo: hullGeo, drag: 0.1, g: 11, life: 9, own: true }, clip: { n: 4, geo: clipGeo, drag: 0.1, g: 9.5, life: 9, own: true },
};
export class Loose {
  constructor(scene) {
    this.k = Object.fromEntries(Object.entries(KINDS).map(([name, K]) => {
      const m = new THREE.InstancedMesh(K.geo(), new THREE.ShaderMaterial({ ...(K.own ? { vertexShader: PLAIN.vertexShader.replace('varying vec3 n,c;', 'attribute vec3 color; varying vec3 n,c;').replace('c=instanceColor', 'c=instanceColor*color') } : PLAIN), side: K.two ? THREE.DoubleSide : THREE.FrontSide, fragmentShader: K.frag || 'varying vec3 n,c; varying vec2 v; void main(){ vec3 N=normalize(n); float s=pow(max(0.,dot(N,normalize(vec3(-.3,.75,.6)))),18.); gl_FragColor=vec4(c*(.5+.5*N.y*.5+.25)+c*s*1.4,1.); }' }), K.n);
      m.setColorAt(0, new THREE.Color()); m.frustumCulled = false; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < K.n; i++) m.setMatrixAt(i, OFF); scene.add(m); return [name, { K, m, i: 0, q: Array.from({ length: K.n }, () => ({ t: 0, p: [0, 0, 0], v: [0, 0, 0], r: [0, 0, 0], w: [0, 0, 0], f: 0, s: 1, hits: 0 })) }];
    })); this.C = new THREE.Color();
  }
  toss(kind, x, y, z, vx, vy, vz, col, s = 1, spin = 14) { const L = this.k[kind], i = L.i = (L.i + 1) % (LOW ? Math.ceil(L.K.n / 2) : L.K.n), q = L.q[i]; Object.assign(q, { t: L.K.life * (0.8 + R() * 0.4), s, hits: 0, f: ground(x, z, y + 0.2) }); q.p[0] = x; q.p[1] = y; q.p[2] = z; q.v[0] = vx; q.v[1] = vy; q.v[2] = vz; for (let k = 0; k < 3; k++) { q.r[k] = R() * 6; q.w[k] = (R() - 0.5) * spin * 2; } L.m.setColorAt(i, this.C.setRGB(...col)); L.m.instanceColor.needsUpdate = true; return q; }
  // the page that lies in the way of something is not there; it bounces, or slides to a stop
  frame(dt) {
    for (const name in this.k) {
      const { K, m, q: Q } = this.k[name]; let live = 0; for (let i = 0; i < Q.length; i++) {
        const q = Q[i]; if (q.t <= 0) continue; live++; q.t -= dt; if (q.t <= 0) { m.setMatrixAt(i, OFF); continue; } const v = q.v, p = q.p, r = q.r, w = q.w, air = Math.exp(-K.drag * dt); v[0] *= air; v[2] *= air; v[1] = v[1] * air - K.g * dt; if (K.two && !q.hits) { v[0] += Math.sin(r[1] + q.t * 5) * 3 * dt; v[2] += Math.cos(r[1] + q.t * 4) * 3 * dt; }
        for (let k = 0; k < 3; k++) { p[k] += v[k] * dt; r[k] += w[k] * dt; } const low = q.f + 0.01 * q.s;
        if (p[1] < low) { p[1] = low; if (!q.hits++) q.land?.(q); if (v[1] < -0.8 && !K.two) { v[1] *= -0.36; v[0] *= 0.6; v[2] *= 0.6; w[0] *= 0.5; w[2] *= 0.5; } else { const k = Math.min(1, dt * 9); v[1] = 0; v[0] -= v[0] * k * 0.7; v[2] -= v[2] * k * 0.7; w[0] = w[1] = w[2] = 0; const rest = K.two ? Math.PI / 2 : K.own ? Math.PI / 2 : 0; r[0] += (rest - r[0] % 6.283) * k; if (!K.two) r[2] += (0 - r[2] % 6.283) * k; } }
        O.position.set(p[0], p[1], p[2]); O.quaternion.setFromEuler(E.set(r[0], r[1], r[2])); O.scale.setScalar(q.s * Math.min(1, q.t * 3)); O.updateMatrix(); m.setMatrixAt(i, O.matrix);
      } if (live || m.visible) m.instanceMatrix.needsUpdate = true; m.visible = live > 0;
    }
  }
  clear() { for (const k in this.k) for (const q of this.k[k].q) if (q.t > 0) q.t = 0.001; }
}
// What post.js bends the picture with. a: where the front started and how far it has come, b: which way it points and how hard, c: cosine of the half angle
export const FRONT = { a: { value: new THREE.Vector4() }, b: { value: new THREE.Vector4() }, c: { value: 0 } };
const REACH = GUNS[GUN.gale].range, CONE = GUNS[GUN.gale].cone, PULL = GUNS[GUN.lodestone].pull, SNOW = __SCHOOL__, FLOOR = SNOW ? [0.62, 0.64, 0.68] : [0.62, 0.47, 0.33], IRON = [0.2, 0.17, 0.155], PAGE = [0.74, 0.69, 0.57];
const ore = `float h(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.5); } float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(0.,1.); return mix(mix(mix(h(i),h(i+e.yxx),f.x),mix(h(i+e.xyx),h(i+e.yyx),f.x),f.y),mix(mix(h(i+e.xxy),h(i+e.yxy),f.x),mix(h(i+e.xyy),h(i+1.),f.x),f.y),f.z); }`;
export class Wonders {
  constructor(view) {
    this.v = view; this.gusts = []; this.irons = view.irons = new Map(); this.loose = new Loose(view.scene); this.last = null; this.crushed = null; this.shock = null; this.sx = 0;
    const g = new THREE.IcosahedronGeometry(0.13, 3), p = g.attributes.position, seen = (x, y, z) => 1 + 0.22 * Math.sin(x * 31 + 2) * Math.sin(y * 27) + 0.16 * Math.sin(z * 43 + x * 19) + 0.08 * Math.sin((x + y - z) * 90); for (let i = 0; i < p.count; i++) { const k = seen(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, p.getX(i) * k * 1.12, p.getY(i) * k * 0.86, p.getZ(i) * k); } g.computeVertexNormals();
    this.lumps = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { hot: { value: 1 }, dim: { value: new THREE.Vector3(0.1, 0.09, 0.08) } }, vertexShader: 'varying vec3 n,p,o; void main(){ p=position; o=normal; n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 n,p,o; uniform float hot; uniform vec3 dim; ${ore} void main(){ vec3 w=p+.05*vec3(vn(p*19.),vn(p*19.+7.),vn(p*19.+13.)); float a=vn(w*17.), b=vn(p*64.), deep=vn(p*9.+3.), crack=1.-smoothstep(.0,.03+.11*deep*deep,abs(a-.5+(b-.5)*.3)), heat=hot*(.03+.3*smoothstep(.5,.85,deep)+crack*(.25+.8*deep)); vec3 crust=dim*(.3+.8*b)*(.42+.5*max(0.,n.y)+.2*n.z)*(1.-.6*crack); vec3 g=vec3(1.,.21,.035)*heat+vec3(.9,.5,.12)*pow(max(0.,heat-.55),2.)*2.2; gl_FragColor=vec4(crust+max(vec3(0.),g),1.); }` })); m.visible = false; m.frustumCulled = false; view.scene.add(m); return m; });
  }
  clear() { this.gusts.length = 0; this.irons.clear(); this.shock = null; this.loose.clear(); FRONT.b.value.w = 0; for (const m of this.lumps) m.visible = false; }
  // How a body is thrown when one of the two has killed it: from where, how fast outward, how fast up
  throws(gun, e) {
    const wall = (dx, dz, v) => Math.min(v, Math.max(0.6, (raycast(e.x, e.y + 0.9, e.z, dx, 0, dz, 7, this.v.mask) - 0.4) * 1.7));
    if (gun === GUN.gale && this.last) { const o = this.last, dx = e.x - o.x, dz = e.z - o.z, l = Math.hypot(dx, dz) || 1; return { x: o.x, z: o.z, v: wall(dx / l, dz / l, 11 - l * 0.35), up: 3.4 + R() * 1.4 }; }
    if (gun === GUN.lodestone && this.crushed) { const o = this.crushed; return { x: o.x, z: o.z, v: -Math.min(4.5, Math.hypot(e.x - o.x, e.z - o.z) * 2.2), up: 0.8 }; } return null;
  }

  /* ----- November Gale: a wall of air. What you see is what it carries and how the light bends in it ----- */
  gust(x, y, z, yaw, pitch) {
    const c = Math.cos(pitch), d = [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c], rx = Math.cos(yaw), rz = -Math.sin(yaw), rays = []; for (let i = 0; i < 9; i++) { const a = yaw + (i - 4) / 4 * CONE; rays.push(raycast(x, y - 0.25, z, -Math.sin(a), 0, -Math.cos(a), REACH + 1, this.v.mask)); }
    const g = { x, y, z, yaw, d, rays, r: 0.4, t: 0, hit: 0, out: outside(x, z, y - 1.6) }; if (this.gusts.length > 2) this.gusts.shift(); this.gusts.push(g); this.last = g; const f = this.v.fx;
    if(__ZENITH__ && raycast(x,y,z,...d,2.65,this.v.mask)<2.65)return;
    const w = lit([0.74, 0.76, 0.78], x + d[0] * 2.2, y, z + d[2] * 2.2); for (let i = 0; i < (LOW ? 5 : 9); i++) { const a = R() * 6.283, s = 0.35 + R() * 0.9, u = Math.cos(a) * s, v = Math.sin(a) * s, k = 9 + R() * 9; f.add(x + d[0] * 2.2 + rx * (0.16 + u * 0.12), y + d[1] * 2.2 - 0.12 + v * 0.1, z + d[2] * 2.2 + rz * (0.16 + u * 0.12), d[0] * k + rx * u * 4.4, d[1] * k + v * 3.4, d[2] * k + rz * u * 4.4, w, 0.12, 0.25 + R() * 0.18, { glow: 0, alpha: 0.1, grow: 0.9, kind: SMOKE, drag: 3.6 }); }      // steam off the horn's lip, beyond the near camera plane
  }
  blow(g, dt) {
    const f = this.v.fx, r0 = g.r; g.t += dt; g.r += dt * (15 + 27 * Math.exp(-g.t * 3.2)); const band = g.r - r0, k = 1 - g.r / (REACH + 1.5); if (k <= 0) return false; const floor = (px, pz) => ground(px, pz, g.y - 0.6 + Math.max(0, g.d[1]) * 2, this.v.mask);
    const at = () => { const q = (R() + R() - 1) * 0.92, a = g.yaw + q * CONE, s = r0 + R() * band, w = g.rays[clamp(Math.round(q * 4 + 4), 0, 8)]; return s > w - 0.3 || (__ZENITH__ && s<1.85) ? null : [g.x - Math.sin(a) * s, g.z - Math.cos(a) * s, -Math.sin(a), -Math.cos(a), s]; }, n = m => { const v = m * band * (LOW ? 0.5 : 1); return (v | 0) + (R() < v % 1 ? 1 : 0); };
    for (let i = n(8); i > 0; i--) { const q = at(); if (!q || q[4] < 1.2) continue; const fy = floor(q[0], q[1]); if (Math.abs(fy + 1.6 - g.y) > 3) continue; const v = (7 + R() * 9) * (0.4 + k); f.add(q[0], fy + 0.12 + R() * 0.25, q[1], q[2] * v, 0.5 + R() * 1.6, q[3] * v, lit(FLOOR, q[0], fy + 0.5, q[1]), 0.36 + R() * 0.3, 0.8 + R() * 1.1, { glow: 0, alpha: SNOW ? 0.46 : 0.48, grow: 2, kind: SMOKE, drag: 2.7 }); }      // what lay on the floor is torn off it
    for (let i = n(6); i > 0; i--) { const q = at(); if (!q) continue; const fy = floor(q[0], q[1]); if (Math.abs(fy + 1.6 - g.y) > 3) continue; const v = (11 + R() * 9) * (0.5 + k); f.add(q[0], fy + 0.05 + R() * 0.7, q[1], q[2] * v, 1 + R() * 3, q[3] * v, lit(R() < 0.3 ? [0.3, 0.25, 0.2] : FLOOR, q[0], fy + 0.5, q[1]), 0.03 + R() * 0.035, 0.6 + R() * 0.5, { glow: 0, grav: 7, kind: SPECK, drag: 0.7 }); }
    for (let i = n(3); i > 0; i--) { const q = at(); if (!q) continue; const h = (R() - 0.35) * 1.5, py = g.y + g.d[1] * q[4] + h * Math.min(1, q[4] / 5); f.add(q[0], py, q[1], q[2] * 19, g.d[1] * 14, q[3] * 19, lit([0.8, 0.82, 0.84], q[0], py, q[1]), 0.5, 0.26, { glow: 0, alpha: 0.17 * (0.4 + k), grow: 1.8, kind: SMOKE, drag: 1 }); }      // the damp wrung out of the air just behind the front
    for (let i = n(1.9); i > 0; i--) { const q = at(); if (!q || q[4] < 1.6) continue; const fy = floor(q[0], q[1]); if (Math.abs(fy + 1.6 - g.y) > 3) continue; const v = (6 + R() * 6) * (0.4 + k), l = lit(PAGE, q[0], fy + 0.6, q[1]), old = 0.7 + R() * 0.35; this.loose.toss('sheet', q[0], fy + 0.05, q[1], q[2] * v + (R() - 0.5) * 2, 2 + R() * 3.4, q[3] * v + (R() - 0.5) * 2, l.map(c => c * old), 0.75 + R() * 0.4, 7); }
    for (let i = n(1.8); i > 0; i--) { const q = at(); if (!q) continue; const fy = floor(q[0], q[1]); if (Math.abs(fy + 1.6 - g.y) > 3) continue; const v = 7 + R() * 6; this.loose.toss('flake', q[0], fy + 0.05, q[1], q[2] * v, 1.5 + R() * 2.5, q[3] * v, lit([0.3, 0.24, 0.19], q[0], fy + 0.4, q[1]), 0.5 + R() * 0.9, 16); }
    g.rays.forEach((w, i) => { if (w < r0 || w >= g.r || w > REACH || (__ZENITH__ && w<1.8)) return; const a = g.yaw + (i - 4) / 4 * CONE, px = g.x - Math.sin(a) * (w - 0.25), pz = g.z - Math.cos(a) * (w - 0.25); this.v.dustAt(px, g.y - 0.6 + R() * 0.6, pz, LOW ? 1 : 3, 1.3 * (0.5 + k)); });      // it breaks on a wall
    return true;
  }

  /* ----- Lodestone: a lump of ore out of a coil launcher ----- */
  iron(id, pid, from, at, y, fly, fall, hold) { const m = this.lumps.find(q => ![...this.irons.values()].some(o => o.m === q)); if (this.irons.size > 5) this.irons.clear(); this.irons.set(id, { id, pid, from, at, y, fly: Math.max(0.03, fly), fall, hold, t: 0, m, p: [...from], down: false, a: R() * 6, orbit: Array.from({ length: LOW ? 9 : 20 }, () => ({ u: 1 + R(), a: 0, h: 0, r: 0 })) }); }
  crush(id, x, y, z) {
    const o = this.irons.get(id); this.irons.delete(id); if (o?.m) o.m.visible = false; this.crushed = { x, y, z }; const v = this.v, f = v.fx, fy = ground(x, z, y + 0.1, v.mask), low = y - fy < 1; this.shock = { x, y, z, r: 0.2, t: 0 };
    f.add(x, y, z, 0, 0, 0, [0.85, 0.16, 0.035], 2.2, 0.2, { grow: 2.2 }); f.add(x, y, z, 0, 0, 0, [1, 0.42, 0.12], 0.8, 0.09, { grow: 0.8 }); v.light(x, y + 0.5, z, 4.5); v.cloud(x, fy, z, low ? 0.75 : 0.3);
    for (let i = 0; i < (LOW ? 8 : 18); i++) { const a = R() * 6.283, s = 2.5 + R() * 5; this.loose.toss('flake', x, y, z, Math.cos(a) * s, 1.5 + R() * 4, Math.sin(a) * s, lit(IRON, x, y + 0.4, z), 0.7 + R() * 1.2, 20); }
    f.burst(x, y, z, 7, 5, [0.75, 0.17, 0.04], 0.05, 0.55, { grav: 12, kind: SPECK }); f.burst(x, y + 0.2, z, 7, 1.6, lit([0.16, 0.13, 0.12], x, y + 0.5, z), 0.55, 1.1, { glow: 0, alpha: 0.24, grow: 1.6, kind: SMOKE, drag: 1.8, grav: -0.5 }); if (low) v.marks.mark(x, fy, z, [0, 1, 0], 2.6, 1, 1);
  }
  pull(o, dt, t) {
    const v = this.v, f = v.fx; o.t += dt; const u = o.t / o.fly, p = o.p; let hot = 1;
    if (u < 1) { const k = (1 - u) ** 2 * 0.15, dx = o.at[0] - o.from[0], dz = o.at[2] - o.from[2], l = Math.hypot(dx, dz) || 1; for (let i = 0; i < 3; i++) p[i] = o.from[i] + (o.at[i] - o.from[i]) * u; p[0] -= dz / l * k; p[2] += dx / l * k; p[1] -= k; for (let i = 0; i < 2; i++) f.add(p[0], p[1], p[2], (R() - 0.5) * 0.6, 0.3, (R() - 0.5) * 0.6, lit([0.3, 0.27, 0.25], p[0], p[1], p[2]), 0.09, 0.5, { glow: 0, alpha: 0.35, grow: 0.4, kind: SMOKE }); }
    else { const s = o.t - o.fly; p[0] = o.at[0]; p[2] = o.at[2]; p[1] = Math.max(o.y, o.at[1] - 8 * s * s); if (!o.down && s >= o.fall) { o.down = true; o.s = 0; v.dustAt(p[0], p[1] - 0.1, p[2], 6, 0.9); f.burst(p[0], p[1], p[2], 5, 3.5, [0.9, 0.3, 0.08], 0.05, 0.4, { grav: 11, kind: SPECK }); this.onLand?.(o); } }
    if (o.down) {
      o.s += dt; const w = clamp(o.s / o.hold, 0, 1), last = clamp((w - 0.86) / 0.14, 0, 1); hot = 0.85 + 0.25 * Math.sin(t * 9 + o.id) * w - 0.1 + last * 0.9; if (o.t > o.fly + o.fall + o.hold + 1.5) return false;
      const far = PULL * Math.min(1, 0.35 + o.s); for (let i = LOW ? 1 : 2; i > 0; i--) { if (R() > dt * 42) continue; const a = R() * 6.283, r = 1.2 + R() * (far - 1.2), x = p[0] + Math.cos(a) * r, z = p[2] + Math.sin(a) * r, fy = ground(x, z, p[1] + 0.6, v.mask); if (Math.abs(fy - p[1]) > 1.4 || raycast(p[0], p[1] + 0.3, p[2], Math.cos(a), 0, Math.sin(a), r, v.mask) < r - 0.05) continue; const s = 1.9 + w * 2.4; f.add(x, fy + 0.1, z, -Math.cos(a) * s - Math.sin(a) * s * 0.55, 0.15 + R() * 0.5, -Math.sin(a) * s + Math.cos(a) * s * 0.55, lit(FLOOR, x, fy + 0.4, z), 0.24, Math.min(1.5, r / s), { glow: 0, alpha: 0.3, grow: 0.35, kind: SMOKE }); }
      // scraps off the floor: wide and slow at first, tighter and faster, then they stick
      const L = this.loose.k.flake; void L; for (const q of o.orbit) { q.u += dt * (0.55 + w * 0.7) * (q.v ||= 0.8 + R() * 0.6); if (q.u >= 1) { if (q.u > 1.6 || last > 0) { q.u = q.u > 1.6 && last === 0 ? 0 : q.u; q.a = R() * 6.283; q.r = 1.6 + R() * (far - 1.6); q.h = 0.05 + R() * 0.5; const c = Math.cos(q.a), s = Math.sin(q.a); q.r = Math.min(q.r, raycast(p[0], p[1] + 0.3, p[2], c, 0, s, q.r + 0.2, v.mask) - 0.2); } } }
      if (last > 0.3) this.air(p, -1, 0.6 * last, PULL * (1.2 - last));
      const F = U.uFlash.value; if (F.w < 0.9) F.set(p[0], p[1] + 0.35, p[2], (0.55 + 0.12 * Math.sin(t * 11)) * (1 + last));
    }
    f.add(p[0], p[1], p[2], 0, 0, 0, [0.34 * hot, 0.05 * hot, 0.012], 0.34, 0.05, {}); if (o.m) { o.m.visible = true; o.m.scale.setScalar(0.35 + 0.65 * Math.min(1, o.t * 9)); o.m.position.set(p[0], p[1] - 0.06 * (o.down ? 1 : 0), p[2]); o.m.rotation.set(o.a + (o.down ? 0 : o.t * 14), o.a * 2, o.down ? 0 : o.t * 9); o.m.material.uniforms.hot.value = hot; o.m.material.uniforms.dim.value.set(...lit([0.3, 0.26, 0.24], p[0], p[1] + 0.3, p[2])); }
    return true;
  }
  air(p, cone, k, r, d = [0, 1, 0]) { FRONT.a.value.set(p[0] ?? p.x, p[1] ?? p.y, p[2] ?? p.z, r); FRONT.b.value.set(d[0], d[1], d[2], k); FRONT.c.value = cone; }
  frame(dt, t) {
    FRONT.b.value.w = 0; this.gusts = this.gusts.filter(g => this.blow(g, dt)); for (const [id, o] of this.irons) if (!this.pull(o, dt, t)) { if (o.m) o.m.visible = false; this.irons.delete(id); } this.scraps(dt);
    if (this.shock) { const s = this.shock; s.t += dt; s.r += dt * 26; if (s.t > 0.3) this.shock = null; else this.air([s.x, s.y, s.z], -1, 0.5 * (1 - s.t / 0.3), s.r); }
    const g = this.gusts.at(-1); if (g) this.air([g.x, g.y, g.z], Math.cos(CONE * 1.12), 1.5 * Math.min(1, 1.25 - g.r / REACH), g.r, g.d); this.loose.frame(dt);
  }
  // the scraps in the air round every lump, all in one draw
  scraps(dt) {
    const m = this.swirl ||= (() => { const q = new THREE.InstancedMesh(this.loose.k.flake.m.geometry, this.loose.k.flake.m.material, 60); q.setColorAt(0, new THREE.Color()); q.frustumCulled = false; q.count = 0; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.v.scene.add(q); return q; })(); let n = 0; this.sx += dt;
    for (const o of this.irons.values()) { if (!o.down) continue; const c = this.loose.C.setRGB(...lit(IRON, o.p[0], o.p[1] + 0.4, o.p[2])); for (const [i, q] of o.orbit.entries()) { if (n >= 60 || !q.r) continue; const u = Math.min(1, q.u), k = (1 - u) ** 0.8, a = q.a + (1 - k) * 4.5, r = 0.13 + q.r * k; O.position.set(o.p[0] + Math.cos(a) * r, o.p[1] - 0.1 + (q.h + 0.35 * Math.sin(u * 3.1)) * (0.35 + 0.65 * k) * Math.min(1, u * 5), o.p[2] + Math.sin(a) * r); O.quaternion.setFromEuler(E.set(i + this.sx * 9 * k, i * 2 + this.sx * 7 * k, i * 3)); O.scale.setScalar((0.7 + (i % 5) * 0.25) * Math.min(1, u * 8)); O.updateMatrix(); m.setMatrixAt(n, O.matrix); m.setColorAt(n++, c); } }
    m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  }
}
