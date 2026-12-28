// Everything you see in the world. One tiny shader lights it all per vertex, shadows are
// painted into the sand once at load, and each creature is a single draw call: that is the
// budget that lets an old iPhone hold its frame rate.
import * as THREE from 'three';
import { hex, mix, shade, Geo } from './geo.js';
import * as MODEL from './models.js';
import { SIZE, GRID, CELL, heights, props, terrain, ground, noise, rng, smooth, clamp, lerp, angDiff } from '../shared/world.js';
import { KINDS, STAT, SHOTS } from '../shared/sim.js';

THREE.ColorManagement.enabled = false;
const SUN = new THREE.Vector3(-0.62, 0.5, -0.6).normalize();
const FOG = hex(0xf0b488);
const G = {
  uSun: { value: SUN }, uSunC: { value: new THREE.Color(0.86, 0.66, 0.44) }, uSky: { value: new THREE.Color(0.62, 0.62, 0.82) }, uGnd: { value: new THREE.Color(0.46, 0.33, 0.33) },
  uFog: { value: new THREE.Color(...FOG) }, uFogN: { value: 34 }, uFogF: { value: 190 }, uT: { value: 0 },
};
const VERT = `
uniform vec3 uSun,uSunC,uSky,uGnd; uniform float uFogN,uFogF,uT;
varying vec3 vC; varying float vF;
#ifdef MAP
varying vec2 vM,vD; varying float vS;
#endif
#ifdef CREATURE
attribute float part; uniform float uFlap,uFold,uJaw,uHit,uSeed,uSpd; uniform vec3 uGlow;
#endif
void main(){
  vec3 p=position,n=normal; float emit=0.;
#ifdef CREATURE
  float t=uT+uSeed;
  if(part>.5&&part<1.5){ float d=abs(p.x)-.5; float a=sin(t*uSpd-d*.32)*uFlap; p.y+=d*a*.62-uFold*d*.12; p.x=sign(p.x)*(.5+d*(1.-uFold*.5)); p.z+=d*uFold*.42; n=normalize(n+vec3(-sign(p.x)*a*.6*sign(n.y),0.,0.)); }
  if(part>1.5&&part<2.5) p.y-=max(0.,-3.7-p.z)*uJaw*.55;
  if(part>2.5&&part<3.5) emit=1.;
  if(part>3.5){ emit=uJaw*1.3; p=mix(vec3(0.,1.16,-3.9),p,clamp(uJaw*1.6,0.,1.)); }
  float k=max(0.,-1.2-p.z); p.x+=sin(t*1.3)*.05*k*k*.5; p.y+=sin(t*1.7)*.03*k*k*.5;
  k=max(0.,p.z-1.2); p.x+=sin(t*2.1-k*.8)*.13*k; p.y+=sin(t*1.6-k*.5)*.06*k;
#endif
#ifdef USE_INSTANCING
  mat4 m=modelMatrix*instanceMatrix;
#else
  mat4 m=modelMatrix;
#endif
  vec4 w=m*vec4(p,1.); vec3 N=normalize(mat3(m)*n);
  vec3 L=mix(uGnd,uSky,N.y*.5+.5)+uSunC*max(dot(N,uSun),0.);
  vec3 c=color;
#ifdef USE_INSTANCING_COLOR
  c*=instanceColor;
#endif
  vC=mix(c*L,max(c*L,c),clamp(emit,0.,1.));
#ifdef CREATURE
  vec4 vv=viewMatrix*w; float rim=1.-abs(dot(normalize(vv.xyz),normalize(mat3(viewMatrix)*N)));
  vC+=uGlow*rim*rim*.28; vC=mix(vC,vec3(1.,.96,.9),uHit*.75);
#endif
#ifdef MAP
  vM=vec2(w.x,w.z)/132.+.5; vD=vec2(w.x,w.z)*.3; vS=smoothstep(.75,.95,N.y)*.5;
#endif
  vec4 v=viewMatrix*w; vF=smoothstep(uFogN,uFogF,-v.z)*.92; gl_Position=projectionMatrix*v;
}`;
const FRAG = `precision mediump float; uniform vec3 uFog; varying vec3 vC; varying float vF;
#ifdef MAP
uniform sampler2D uMap,uDet; varying vec2 vM,vD; varying float vS;
#endif
void main(){ vec3 c=vC;
#ifdef MAP
  c*=texture2D(uMap,clamp(vM,0.,1.)).rgb*(1.+(texture2D(uDet,vD).r-.5)*vS);
#endif
  gl_FragColor=vec4(mix(c,uFog,vF),1.); }`;
export function lit(defines = {}, uniforms = {}) {
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, vertexColors: true, defines, uniforms: { ...G, ...uniforms } });
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const css = (c, a = 1) => `rgba(${c.map(v => clamp(v * 255, 0, 255) | 0).join()},${a})`;

function skyTexture() {
  const W = 1024, H = 512, [c, x] = canvas(W, H), R = rng(12), g = x.createLinearGradient(0, 0, 0, H);
  for (const [t, col] of [[0, 0x2c5f8f], [0.3, 0x5a93ad], [0.58, 0xb7bfa9], [0.78, 0xf3cf98], [0.92, 0xf6b987], [1, 0xf0b488]]) g.addColorStop(t, '#' + col.toString(16).padStart(6, '0'));
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const u = (Math.atan2(SUN.z, SUN.x) / 6.2832 + 1) % 1 * W, v = H * (1 - Math.asin(SUN.y) / 1.5708);
  const blob = (px, py, rx, ry, col, a) => { for (const o of [-W, 0, W]) { if (px + o + rx < 0 || px + o - rx > W) continue; x.save(); x.translate(px + o, py); x.scale(rx, ry); const r = x.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, css(col, a)); r.addColorStop(1, css(col, 0)); x.fillStyle = r; x.fillRect(-1, -1, 2, 2); x.restore(); } };
  blob(u, v, 420, 330, [1, 0.86, 0.55], 0.7); blob(u, v, 150, 130, [1, 0.93, 0.7], 0.8);
  for (let i = 0; i < 34; i++) {                       // long evening clouds, lit from beneath
    const cx = R() * W, cy = H * (0.38 + R() * 0.46), len = 50 + R() * 120, n = 9 + R() * 9 | 0;
    for (let k = 0; k < n; k++) { const px = cx + (R() - 0.5) * len * 2, py = cy + (R() - 0.5) * 9, r = 18 + R() * 34; blob(px, py + 4, r * 1.5, r * 0.24, [1, 0.72, 0.5], 0.28); blob(px, py, r * 1.3, r * 0.2, [1, 0.95, 0.86], 0.32); }
  }
  blob(u, v, 26, 24, [1, 1, 0.94], 1); blob(u, v, 20, 18, [1, 1, 0.94], 1);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t;
}

function groundTexture() {
  const S = 1024, k = S / 132, [c, x] = canvas(S, S), R = rng(5), P = v => (v + 66) * k;
  x.fillStyle = '#fff'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 500; i++) { const r = 10 + R() * 60, px = R() * S, py = R() * S, g = x.createRadialGradient(px, py, 0, px, py, r); const d = R() < 0.5; g.addColorStop(0, d ? 'rgba(196,140,110,.13)' : 'rgba(255,255,240,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  // paved court between the gate and the tower
  const tile = (px, pz, w, h, a) => { x.save(); x.translate(P(px), P(pz)); x.rotate(a); x.fillStyle = `rgb(${[196, 188, 190].map(v => v - 22 + R() * 34 | 0)})`; x.fillRect(-w * k / 2 + 0.6, -h * k / 2 + 0.6, w * k - 1.2, h * k - 1.2); x.restore(); };
  x.fillStyle = 'rgb(140,116,112)'; x.beginPath(); x.arc(P(0), P(7), 7.4 * k, 0, 7); x.fill();
  for (let r = 0.9; r < 7.4; r += 1.05) { const n = Math.max(5, Math.round(r * 5.2)); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r; if (r > 5.8 && R() < 0.2) continue; tile(Math.cos(a) * r, 7 + Math.sin(a) * r, 6.283 * r / n, 1.02, a + 1.571); } }
  for (let z = 14.6; z < 25; z += 1.1) for (let i = -1; i <= 1; i++) if (R() > 0.12 + (z - 14) * 0.05) tile(i * 1.15 + R() * 0.2, z, 1.05, 1, R() * 0.1);
  for (let px = 5; px < 14; px += 1.2) if (R() > 0.1) tile(px, 1.5 - (px - 5) * 0.35 + R() * 0.3, 1, 1.1, R() * 0.4);
  // shadows: every solid thing smeared away from the sun
  const [sc, s] = canvas(S, S), L = 1 / Math.tan(Math.asin(SUN.y)), dl = Math.hypot(SUN.x, SUN.z), sx = -SUN.x / dl * L * 0.85, sz = -SUN.z / dl * L * 0.85;
  s.strokeStyle = s.fillStyle = 'rgb(108,82,128)'; s.lineCap = 'round'; s.lineJoin = 'round';
  const line = (px, pz, y0, y1, w) => { s.lineWidth = w * k; s.beginPath(); s.moveTo(P(px + sx * y0), P(pz + sz * y0)); s.lineTo(P(px + sx * y1), P(pz + sz * y1)); s.stroke(); };
  const slab = (px, pz, hx, hz, rot, y0, y1) => { const C = Math.cos(rot), N = Math.sin(rot); for (let y = y0; y <= y1; y += 0.12) { s.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.lineTo(P(px + a * hx * C + b * hz * N + sx * y), P(pz - a * hx * N + b * hz * C + sz * y)); s.fill(); } };
  for (const p of props) {
    if (p.k === 'rock') { line(p.x, p.z, 0, p.h * 0.95, p.r * 1.75); }
    else if (p.k === 'cactus') { line(p.x, p.z, 0, p.h, 0.62); line(p.x + 0.4, p.z - 0.3, p.h * 0.45, p.h * 0.75, 0.9); }
    else if (p.k === 'wall') slab(p.x, p.z, p.len, 0.4, p.rot, 0, 1.35);
    else if (p.k === 'crate') slab(p.x, p.z, p.s / 2, p.s / 2, p.rot, 0, p.s);
    else if (p.k === 'shrine') slab(p.x, p.z, 3.6, 2.9, p.rot, 0, 3.1);
    else if (p.k === 'tower') { slab(p.x, p.z, 4, 4, 0, 0, 4); slab(p.x, p.z, 5.2, 5.2, 0, 7.2, 8.6); for (const a of [-1, 1]) for (const b of [-1, 1]) line(p.x + a * 3.6, p.z + b * 3.6, 4, 7.2, 0.4); for (let i = 0; i < 10; i++) slab(-4 - (10 - i) * 0.8 + 0.4, p.z, 0.4, 1.4, 0, 0, (i + 1) * 0.4); }
    else if (p.k === 'torii') { for (const a of [-3, 3]) line(a, p.z, 0, 5.5, 0.62); s.lineWidth = 0.5 * k; s.beginPath(); s.moveTo(P(-4.3 + sx * 5.5), P(p.z + sz * 5.5)); s.lineTo(P(4.3 + sx * 5.5), P(p.z + sz * 5.5)); s.stroke(); }
    else if (p.k === 'lantern') line(p.x, p.z, 0, 1.6, 0.55);
    else if (p.k === 'barrel' || p.k === 'prickly') line(p.x, p.z, 0, 0.5, 0.6);
    else if (p.k === 'bush') line(p.x, p.z, 0, 0.4, 0.4);
  }
  x.globalCompositeOperation = 'multiply';
  for (const [ox, oy] of [[-1, -1], [1.4, -0.6], [-0.6, 1.4], [1, 1]]) { x.globalAlpha = 0.24; x.drawImage(sc, ox, oy); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.flipY = false; return t;
}
function detailTexture() {
  const S = 128, [c, x] = canvas(S, S), im = x.createImageData(S, S), w = (a, b) => noise(a, b);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = i / S * 6.283, v = j / S * 6.283, warp = Math.sin(u + 1) * 0.9 + Math.sin(v * 2) * 0.35, rip = Math.sin(v * 7 + warp * 1.6 + Math.sin(u * 2) * 0.6);
    const g = 128 + rip * 34 + w(i * 0.9, j * 0.9) * 26 + (Math.random() - 0.5) * 34; im.data.set([g, g, g, 255], (j * S + i) * 4);
  }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function terrainGeo() {
  const n = GRID + 1, pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), idx = [];
  const sand = hex(0xe9b377), sand2 = hex(0xd99a5e), rock = hex(0xb35a36), rock2 = hex(0x8f4530);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, x = i * CELL - SIZE / 2, z = j * CELL - SIZE / 2, y = heights[k];
    pos.set([x, y, z], k * 3);
    const sl = Math.hypot(heights[j * n + Math.min(n - 1, i + 1)] - heights[j * n + Math.max(0, i - 1)], heights[Math.min(n - 1, j + 1) * n + i] - heights[Math.max(0, j - 1) * n + i]) / (2 * CELL);
    let c = mix(sand, sand2, noise(x * 0.06, z * 0.06) * 0.5 + 0.5);
    c = mix(c, mix(rock, rock2, Math.sin(y * 1.7) * 0.5 + 0.5), smooth(0.35, 0.8, sl));
    col.set(c, k * 3);
    if (i < GRID && j < GRID) idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/* ---------- particles: one draw call. add=1 glows, add=0 is dust ---------- */
class Particles {
  constructor(n) {
    this.n = n; this.i = 0; this.life = new Float32Array(n); this.max = new Float32Array(n); this.v = new Float32Array(n * 3); this.s = new Float32Array(n * 2); this.g = new Float32Array(n); this.a = new Float32Array(n);
    const g = this.geo = new THREE.BufferGeometry(); const D = (k, s) => { const b = new THREE.BufferAttribute(new Float32Array(n * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; };
    this.pos = D('position', 3); this.col = D('aCol', 4); this.size = D('aSize', 1);
    this.mat = new THREE.ShaderMaterial({ uniforms: { uH: { value: 400 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 aCol; attribute float aSize; uniform float uH; varying vec4 vC; void main(){vC=aCol;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=aSize>0.?min(aSize*uH/max(-v.z,.1),220.):0.;}',
      fragmentShader: 'precision mediump float; varying vec4 vC; void main(){float d=length(gl_PointCoord-.5)*2.;float a=1.-smoothstep(.15,1.,d);gl_FragColor=vC*a;}' });
    this.obj = new THREE.Points(g, this.mat); this.obj.frustumCulled = false; this.obj.renderOrder = 5;
    this.c = new Float32Array(n * 3);
  }
  add(x, y, z, vx, vy, vz, col, size, life, { glow = 1, grav = 0, grow = 0, alpha = 1 } = {}) {
    const i = this.i = (this.i + 1) % this.n, k = i * 3;
    this.pos.array[k] = x; this.pos.array[k + 1] = y; this.pos.array[k + 2] = z; this.v[k] = vx; this.v[k + 1] = vy; this.v[k + 2] = vz;
    this.c.set(col, k); this.s[i * 2] = size; this.s[i * 2 + 1] = grow; this.life[i] = this.max[i] = life; this.g[i] = grav; this.a[i] = alpha * (glow ? 1 : -1);
  }
  burst(x, y, z, n, speed, col, size, life, o) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u), s = speed * (0.4 + Math.random() * 0.6); this.add(x, y, z, Math.cos(a) * r * s, u * s, Math.sin(a) * r * s, col, size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.6), o); } }
  update(dt) {
    const p = this.pos.array, c = this.col.array, s = this.size.array;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { s[i] = 0; continue; }
      this.life[i] -= dt; const k = i * 3, q = i * 4, t = Math.max(0, this.life[i] / this.max[i]), a = Math.abs(this.a[i]) * Math.min(1, t * 1.8);
      this.v[k + 1] -= this.g[i] * dt; p[k] += this.v[k] * dt; p[k + 1] += this.v[k + 1] * dt; p[k + 2] += this.v[k + 2] * dt;
      s[i] = this.life[i] > 0 ? this.s[i * 2] + this.s[i * 2 + 1] * (1 - t) : 0;
      c[q] = this.c[k] * a; c[q + 1] = this.c[k + 1] * a; c[q + 2] = this.c[k + 2] * a; c[q + 3] = this.a[i] > 0 ? 0 : a;
    }
    this.pos.needsUpdate = this.col.needsUpdate = this.size.needsUpdate = true;
  }
}
/* ---------- glowing ribbons: tracers and lightning ---------- */
class Beams {
  constructor(n) {
    this.n = n; this.list = []; const g = new THREE.BufferGeometry(), idx = [];
    for (let i = 0; i < n; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
    this.p = new THREE.BufferAttribute(new Float32Array(n * 12), 3); this.c = new THREE.BufferAttribute(new Float32Array(n * 12), 3); this.p.setUsage(THREE.DynamicDrawUsage); this.c.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.p); g.setAttribute('color', this.c); g.setIndex(idx); this.geo = g;
    this.obj = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })); this.obj.frustumCulled = false; this.obj.renderOrder = 6;
  }
  add(ax, ay, az, bx, by, bz, w, col, life, fly = 0) { if (this.list.length >= this.n) this.list.shift(); this.list.push({ a: [ax, ay, az], b: [bx, by, bz], w, col, life, max: life, fly }); }
  update(dt, cam) {
    this.list = this.list.filter(b => (b.life -= dt) > 0); const P = this.p.array, C = this.c.array; let i = 0;
    for (const b of this.list) {
      const t = b.life / b.max; let [ax, ay, az] = b.a, [bx, by, bz] = b.b;
      if (b.fly) { const u = 1 - t, s = Math.min(1, u * 1.15), e = Math.max(0, s - b.fly), dx = bx - ax, dy = by - ay, dz = bz - az;[ax, ay, az, bx, by, bz] = [ax + dx * e, ay + dy * e, az + dz * e, ax + dx * s, ay + dy * s, az + dz * s]; }
      const dx = bx - ax, dy = by - ay, dz = bz - az, vx = cam.x - ax, vy = cam.y - ay, vz = cam.z - az;
      let nx = dy * vz - dz * vy, ny = dz * vx - dx * vz, nz = dx * vy - dy * vx; const l = (Math.hypot(nx, ny, nz) || 1) / b.w; nx /= l; ny /= l; nz /= l;
      P.set([ax - nx, ay - ny, az - nz, ax + nx, ay + ny, az + nz, bx - nx, by - ny, bz - nz, bx + nx, by + ny, bz + nz], i * 12);
      const k = b.fly ? 1 : t, [r, g, bl] = b.col, q = b.fly ? 0.15 : k; C.set([r * q, g * q, bl * q, r * q, g * q, bl * q, r * k, g * k, bl * k, r * k, g * k, bl * k], i * 12); i++;
    }
    this.geo.setDrawRange(0, i * 6); this.p.needsUpdate = this.c.needsUpdate = true;
  }
}
// A flat ring that hugs the dunes: lightning warnings and shockwaves.
class GroundRing {
  constructor(scene, col, fill) {
    this.N = 40; const g = new THREE.BufferGeometry(), idx = [], N = this.N; this.p = new THREE.BufferAttribute(new Float32Array(N * 6), 3); const c = [];
    for (let i = 0; i < N; i++) { const n = (i + 1) % N; idx.push(i * 2, i * 2 + 1, n * 2, n * 2, i * 2 + 1, n * 2 + 1); c.push(...col, fill ? 0.18 : 0, ...col, 0.95); }
    g.setAttribute('position', this.p); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.visible = false; scene.add(this.mesh); this.on = false;
  }
  set(x, y, z, r0, r1, lift = 0.12) { const P = this.p.array; for (let i = 0; i < this.N; i++) { const a = i / this.N * 6.283, c = Math.cos(a), s = Math.sin(a);[r0, r1].forEach((r, k) => { const px = x + c * r, pz = z + s * r; P.set([px, Math.max(terrain(px, pz), y === null ? -99 : y) + lift, pz], (i * 2 + k) * 3); }); } this.p.needsUpdate = true; }
}

const O = new THREE.Object3D(), C = new THREE.Color(), W = new THREE.Vector3();
const inst = (scene, geo, mat, n, color = true) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (color) { m.setColorAt(0, C.set(1, 1, 1)); } m.count = 0; scene.add(m); return m; };
const put = (m, col) => { if (m.count >= m.instanceMatrix.count) return; O.updateMatrix(); m.setMatrixAt(m.count, O.matrix); if (col) m.setColorAt(m.count, C.setRGB(...col)); m.count++; };
const flush = m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.visible = m.count > 0; };

const SNAKE = {
  viper: { r: 0.17, n: 11, gap: 0.22, a: [0.86, 0.42, 0.22], b: [0.36, 0.16, 0.13], lift: 0.3 },
  cobra: { r: 0.3, n: 16, gap: 0.36, a: [0.12, 0.5, 0.48], b: [0.93, 0.72, 0.25], lift: 0.8 },
};
// Dragon hit spheres in model space: x, y, z, r, critical
const DRAGON_HITS = [[0, 1.16, -4, 0.62, 1], [0, 0.72, -2.5, 0.5, 0], [0, 0.05, -0.8, 0.98, 0], [0, 0, 0.6, 0.86, 0], [0, 0.1, 2.1, 0.45, 0], [-2, 0.7, -0.4, 0.8, 0], [2, 0.7, -0.4, 0.8, 0], [-3.6, 0.6, -0.5, 0.8, 0], [3.6, 0.6, -0.5, 0.8, 0]];
export const SHOT_COL = { fire: [1, 0.45, 0.1], ice: [0.5, 0.9, 1], rock: [0.75, 0.55, 0.3], venom: [0.6, 1, 0.25] };
const SHOT_KEYS = Object.keys(SHOTS);

export class View {
  constructor(el) {
    const r = this.r = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance', stencil: false });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.info.autoReset = false; r.setClearColor(new THREE.Color(...FOG));
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 2, 0.12, 420); this.cam.rotation.order = 'YXZ';
    this.gunScene = new THREE.Scene(); this.gunCam = new THREE.PerspectiveCamera(48, 2, 0.02, 5);
    this.scale = 1; this.maxDpr = Math.min(window.devicePixelRatio || 1, 2);
    this.res = Math.min(this.maxDpr, 1.6); this.ms = 16; this.tick = 0;
    this.world(); this.resize();
  }
  world() {
    const s = this.scene;
    const sky = this.sky = new THREE.Mesh(new THREE.SphereGeometry(390, 32, 14, 0, 6.2832, 0, 1.62), new THREE.ShaderMaterial({ uniforms: { m: { value: skyTexture() } }, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D m;varying vec3 d;void main(){vec3 n=normalize(d);float u=atan(n.z,n.x)/6.28318;gl_FragColor=vec4(textureLod(m,vec2(u,asin(clamp(n.y,0.,1.))/1.5708),0.).rgb,1.);}' }));
    sky.renderOrder = -10; sky.frustumCulled = false; s.add(sky);
    s.add(this.fixed(new THREE.Mesh(terrainGeo(), lit({ MAP: '' }, { uMap: { value: groundTexture() }, uDet: { value: detailTexture() } }))));
    const mat = this.mat = lit(); s.add(this.fixed(new THREE.Mesh(MODEL.rimGeo(), mat)));
    const parts = [0, 1, 2, 3].map(() => new Geo());         // four quadrants, so half the scenery is culled at any moment
    for (const p of props) MODEL.buildProp(parts[(p.x > 0 ? 1 : 0) + (p.z > 0 ? 2 : 0)], p);
    for (const g of parts) s.add(this.fixed(new THREE.Mesh(g.build(), mat)));
    this.fx = new Particles(420); s.add(this.fx.obj); this.beams = new Beams(70); s.add(this.beams.obj);
    const disc = new THREE.CircleGeometry(1, 14); disc.rotateX(-Math.PI / 2);
    this.blobs = inst(s, disc, new THREE.MeshBasicMaterial({ color: 0x3a2038, transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 40, false); this.blobs.renderOrder = 1;
    this.beads = inst(s, MODEL.beadGeo(), mat, 320); this.heads = inst(s, MODEL.snakeHeadGeo(), mat, 26); this.hoods = inst(s, MODEL.hoodGeo(), mat, 12);
    const plain = new THREE.MeshBasicMaterial({ transparent: true });
    this.balls = inst(s, new THREE.IcosahedronGeometry(1, 1), plain, 40); this.orbM = inst(s, new THREE.OctahedronGeometry(0.42, 0), plain, 10);
    this.bars = inst(s, new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ depthTest: false, transparent: true }), 40); this.bars.renderOrder = 8;
    this.zones = Array.from({ length: 10 }, () => new GroundRing(s, [0.42, 0.1, 0.95], true)); this.waves = Array.from({ length: 3 }, () => new GroundRing(s, [0.5, 0.1, 0.08]));
    this.enemies = new Map(); this.dying = []; this.shots = new Map(); this.orbs = []; this.ninjas = new Map(); this.geos = {}; this.idle = {};
  }
  fixed(m) { m.matrixAutoUpdate = false; m.updateMatrix(); return m; }
  resize() {
    const w = window.innerWidth, h = window.innerHeight; this.w = w; this.h = h;
    this.r.setPixelRatio(this.res); this.r.setSize(w, h, false);
    this.cam.aspect = this.gunCam.aspect = w / h; this.gunCam.fov = w > h ? 48 : 62; this.gunCam.updateProjectionMatrix();
  }
  // Drops resolution when frames run long, and creeps back when there is headroom.
  adapt(dt) {
    if (dt > 0.2) return; this.ms += (dt * 1000 - this.ms) * 0.04;
    if (++this.tick < 90) return; this.tick = 0;
    const want = this.ms > 21 && !this.locked ? this.res * 0.85 : this.ms < 17.6 ? this.res * 1.08 : this.res, next = clamp(want, 0.7, this.maxDpr);
    if (next < this.res) { this.drops = (this.drops || 0) + 1; if (this.drops > 3 && Math.abs(this.ms - this.was) < 1.2) { this.locked = true; this.res = Math.min(this.maxDpr, 1.4); this.resize(); return; } this.was = this.was === undefined ? this.ms : lerp(this.was, this.ms, 0.5); }   // Low Power Mode is capped at 30, sharpness won't fix it
    if (Math.abs(next - this.res) > 0.04) { this.res = next; this.resize(); }
  }

  /* ----- enemies ----- */
  enemy(id, ti, x, y, z, yaw) {
    const k = KINDS[ti], e = { id, k, x, y, z, yaw, hp: 100, st: 0, hit: 0, sph: [], roll: 0, pitch: 0, jaw: 0, flap: 0.8, fold: 0, seed: (id * 1.7) % 6.28, shown: 0, el: 0 };
    if (ti < 2) { const s = SNAKE[k]; e.trail = []; for (let i = 0; i < 60; i++) e.trail.push([x + Math.sin(yaw) * i * 0.12, y, z + Math.cos(yaw) * i * 0.12]); e.lift = 0; e.s = s; e.rise = 0; }
    else {
      e.size = STAT[k].size; this.geos[k] ||= MODEL.dragonGeo(k);
      const m = this.idle[k]?.pop() || new THREE.Mesh(this.geos[k], lit({ CREATURE: '' }, { uFlap: { value: 1 }, uFold: { value: 0 }, uJaw: { value: 0 }, uHit: { value: 0 }, uSeed: { value: 0 }, uSpd: { value: 5 }, uGlow: { value: new THREE.Color(MODEL.ELEMENT[k === 'mega' ? 0 : ti - 2]) } }));
      m.material.side = THREE.FrontSide; m.scale.setScalar(e.size); m.rotation.order = 'YXZ'; m.geometry.computeBoundingSphere(); m.geometry.boundingSphere.radius = 9; m.visible = true;
      e.mesh = m; this.scene.add(m);
    }
    this.enemies.set(id, e); return e;
  }
  gone(e) { this.enemies.delete(e.id); if (e.mesh) { this.scene.remove(e.mesh); (this.idle[e.k] ||= []).push(e.mesh); } }
  kill(id) {
    const e = this.enemies.get(id); if (!e) return null; this.enemies.delete(id);
    if (e.mesh) { e.dead = 0; this.dying.push(e); }
    else { for (const s of e.sph) this.fx.burst(s[0], s[1], s[2], 3, 3, e.k === 'cobra' ? [0.4, 0.95, 0.8] : [1, 0.6, 0.3], 0.3, 0.5, { grav: 5 }); this.fx.burst(e.x, e.y + 0.4, e.z, 8, 2, [0.85, 0.65, 0.45], 0.8, 0.7, { glow: 0, alpha: 0.5, grow: 0.8 }); }
    return e;
  }
  stepEnemies(dt, t, cam) {
    this.beads.count = this.heads.count = this.hoods.count = this.bars.count = 0;
    for (const e of this.enemies.values()) {
      e.hit = Math.max(0, e.hit - dt * 7); e.shown = Math.max(0, e.shown - dt); e.sph.length = 0;
      if (e.mesh) this.poseDragon(e, dt, t); else this.poseSnake(e, dt, t);
      if (e.shown > 0 && e.hp < 100 && e.k !== 'mega') {
        const w = e.mesh ? 2.4 : 1.1, y = e.y + (e.mesh ? 2.7 * e.size : e.k === 'cobra' ? 2.5 : 1.2), D = W.set(e.x, y, e.z).distanceTo(cam.position), k = Math.max(1, D / 22);
        O.quaternion.copy(cam.quaternion); O.position.set(e.x, y, e.z); O.scale.set(w * k + 0.08 * k, 0.2 * k, 1); put(this.bars, [0.1, 0.06, 0.08]);
        O.scale.set(w * k * e.hp / 100, 0.12 * k, 1); O.translateX(-w * k * (1 - e.hp / 100) / 2); O.translateZ(0.02); put(this.bars, e.hp > 50 ? [1, 0.8, 0.3] : [1, 0.32, 0.2]);
      }
    }
    for (const e of this.dying) { e.dead += dt; e.hit = Math.max(0, 0.7 - e.dead); e.vy = (e.vy || 2) - 13 * dt; e.y += e.vy * dt; const g = terrain(e.x, e.z) + 0.5 * e.size; if (e.y < g) { if (!e.thud) { e.thud = true; this.dust(e.x, g, e.z, e.size); this.onThud?.(e); } e.y = g; } e.flop = Math.min(1, e.dead * 1.1); this.poseDragon(e, dt, t); if (e.dead > 1.5) { const s = Math.max(0.01, 1 - (e.dead - 1.5) * 1.6); e.mesh.scale.setScalar(e.size * s); if (Math.random() < 0.7) this.fx.burst(e.x + (Math.random() - 0.5) * 4 * e.size, e.y + 0.5, e.z + (Math.random() - 0.5) * 4 * e.size, 1, 2.5, hex(MODEL.ELEMENT[e.k === 'mega' ? e.el : KINDS.indexOf(e.k) - 2]), 0.7 * e.size, 0.8, { grav: -3 }); } if (e.dead > 2.1) this.gone(e); }
    this.dying = this.dying.filter(e => e.dead <= 2.1);
    for (const m of [this.beads, this.heads, this.hoods, this.bars]) flush(m);
  }
  dust(x, y, z, s) { for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283, v = 3 + Math.random() * 5 * s; this.fx.add(x, y + 0.2, z, Math.cos(a) * v, 0.8 + Math.random() * 1.5, Math.sin(a) * v, [0.86, 0.66, 0.46], 1.1 * s, 0.9, { glow: 0, alpha: 0.55, grow: 2 }); } }
  poseDragon(e, dt, t) {
    const vy = (e.y - (e.py ?? e.y)) / Math.max(dt, 0.001), yr = angDiff(e.pyaw ?? e.yaw, e.yaw) / Math.max(dt, 0.001); e.py = e.y; e.pyaw = e.yaw;
    const k = 1 - Math.exp(-5 * dt), grounded = e.st === 3 || e.st === 4;
    e.pitch += (clamp(vy * 0.055, -0.6, 0.6) * (grounded ? 0.3 : 1) + (e.st === 4 ? -0.05 : 0) - e.pitch) * k; e.roll += (clamp(yr * 0.45, -0.7, 0.7) - e.roll) * k;
    e.jaw += ((e.st === 1 ? 1 : e.st === 2 ? 0.7 : 0.08 + 0.06 * Math.sin(t * 2 + e.seed)) - e.jaw) * k; e.flap += ((e.st === 2 ? 0.16 : e.st === 4 ? 0.12 : e.st === 1 ? 1.05 : 0.72) - e.flap) * k; e.fold += ((e.st === 2 ? 0.75 : e.st === 4 ? 0.5 : 0) - e.fold) * k;
    const m = e.mesh, u = m.material.uniforms; m.position.set(e.x, e.y + (grounded || e.flop ? 0 : Math.sin(t * 4.6 + e.seed) * -0.12 * e.size), e.z); m.rotation.set(e.pitch, e.yaw, e.roll + (e.flop || 0) * 2.6);
    if (!e.dead) m.scale.setScalar(e.size);
    u.uFlap.value = e.flap * (1 - (e.flop || 0)); u.uFold.value = e.fold; u.uJaw.value = e.jaw; u.uHit.value = e.hit; u.uSeed.value = e.seed; u.uSpd.value = e.k === 'mega' ? 3.4 : 5;
    if (e.k === 'mega') u.uGlow.value.set(MODEL.ELEMENT[e.el]);
    m.updateMatrixWorld();
    if (e.dead === undefined) for (const h of DRAGON_HITS) { W.set(h[0], h[1], h[2]); if (Math.abs(h[0]) > 1) { W.y += (Math.abs(h[0]) - 0.5) * Math.sin((t + e.seed) * u.uSpd.value - (Math.abs(h[0]) - 0.5) * 0.32) * e.flap * 0.62; W.x *= 1 - e.fold * 0.4; } W.applyMatrix4(m.matrixWorld); e.sph.push([W.x, W.y, W.z, h[3] * e.size, h[4]]); }
    if (e.st === 1 && Math.random() < 0.6) { const h = e.sph[0]; if (h) this.fx.burst(h[0], h[1] - 0.2 * e.size, h[2], 1, 1.5, hex(MODEL.ELEMENT[e.k === 'mega' ? e.el : KINDS.indexOf(e.k) - 2]), 0.5 * e.size, 0.35); }
  }
  poseSnake(e, dt, t) {
    const s = e.s, tr = e.trail, h = tr[0], d = Math.hypot(e.x - h[0], e.y - h[1], e.z - h[2]);
    if (d > 4) tr.length = 0; if (d > 0.1) { tr.unshift([e.x, e.y, e.z]); if (tr.length > 90) tr.pop(); }
    const air = e.st === 2 && e.k === 'viper' ? 1 : 0, k = 1 - Math.exp(-8 * dt); e.lift += ((e.st === 1 ? 1.75 : air ? 0.1 : s.lift + Math.sin(t * 2 + e.seed) * 0.06) - e.lift) * k; e.rise = Math.min(1, e.rise + dt * 1.3);
    if (e.st === 5 && Math.random() < 0.5) this.fx.burst(e.x, e.y + 0.1, e.z, 1, 2, [0.86, 0.66, 0.46], 0.7, 0.6, { glow: 0, alpha: 0.6, grow: 1, grav: 3 });
    let px = e.x, py = e.y, pz = e.z, at = 0; const up = 6, flash = e.hit > 0 ? 1 + e.hit * 1.3 : 1, sink = (1 - e.rise) * -1.6, rx = Math.cos(e.yaw), rz = -Math.sin(e.yaw);
    O.quaternion.identity();
    for (let n = 0; n < s.n; n++) {
      const f = n < up ? Math.pow(1 - n / up, 1.4) : 0, r = s.r * (n < 2 ? 0.85 : n > s.n * 0.55 ? 1 - (n / s.n - 0.55) * 1.75 : 1.05), side = Math.sin(n * 0.85 - t * 7 + e.seed) * s.r * 0.75 * (n < 3 ? 0.2 : 1);
      const lean = f * (e.k === 'cobra' ? 0.35 : 0.15), x = px + rx * side - Math.sin(e.yaw) * lean, y = py + r * 0.85 + e.lift * f + sink, z = pz + rz * side - Math.cos(e.yaw) * lean;
      if (n > 0) { O.position.set(x, y, z); O.scale.setScalar(Math.max(0.04, r * 1.15)); const c = (n >> 1) % 2 ? s.a : s.b; put(this.beads, [c[0] * flash, c[1] * flash, c[2] * flash]); if (n < 9 && n % 2) e.sph.push([x, y, z, r + 0.16, 0]); }
      else {
        O.position.set(x, y, z); O.rotation.set(e.st === 2 ? 0.25 : e.st === 1 ? Math.sin(t * 9) * 0.05 : -0.05, e.yaw, 0, 'YXZ'); O.scale.setScalar(s.r * 1.2); put(this.heads, [s.a[0] * flash * 1.15, s.a[1] * flash * 1.15, s.a[2] * flash * 1.15]);
        e.sph.push([x - Math.sin(e.yaw) * s.r * 0.7, y, z - Math.cos(e.yaw) * s.r * 0.7, s.r + 0.17, 1]);
        if (e.k === 'cobra') { const w = 0.55 + (e.lift - 0.8) * 0.5; O.position.set(x + Math.sin(e.yaw) * 0.18, y - 0.42, z + Math.cos(e.yaw) * 0.18); O.scale.set(w, 0.62, 0.8); put(this.hoods, [s.a[0] * flash, s.a[1] * flash, s.a[2] * flash]); }
        O.quaternion.identity();
      }
      let need = s.gap * (n < up ? 0.55 : 1);                      // walk back along the path the head took
      while (at < tr.length && need > 0) { const q = tr[at], l = Math.hypot(q[0] - px, q[1] - py, q[2] - pz); if (l > need) { px += (q[0] - px) * need / l; py += (q[1] - py) * need / l; pz += (q[2] - pz) * need / l; need = 0; } else { px = q[0]; py = q[1]; pz = q[2]; need -= l; at++; } }
      if (need > 0) { px += Math.sin(e.yaw) * need; pz += Math.cos(e.yaw) * need; }
    }
  }

  /* ----- other ninjas ----- */
  ninja(id, name, ci) {
    const key = 'n' + ci; this.geos[key] ||= MODEL.ninjaGeo(ci); this.rifle ||= [MODEL.rifleGeo().gun, MODEL.sniperGeo().gun];
    const G3 = this.geos[key], g = new THREE.Group(), body = new THREE.Group(), M = q => new THREE.Mesh(q, this.mat), n = { id, name, ci, g, body, legs: [M(G3.leg), M(G3.leg)], arms: new THREE.Group(), guns: this.rifle.map(M), walk: 0, x: 0, y: 0, z: 0, shots: null, lie: 0 };
    body.add(M(G3.body)); n.legs.forEach((l, i) => { l.position.set(i ? 0.12 : -0.12, 0.84, 0); body.add(l); }); n.arms.position.y = 1.34; n.arms.add(M(G3.arms)); n.guns.forEach(q => { q.position.set(0.1, -0.03, -0.42); q.scale.setScalar(1.15); n.arms.add(q); }); body.add(n.arms); g.add(body);
    const [c, x] = canvas(256, 64); x.font = '800 38px "Avenir Next Condensed",AvenirNextCondensed-Heavy,"Arial Narrow",sans-serif'; x.textAlign = 'center'; x.lineWidth = 8; x.lineJoin = 'round'; x.strokeStyle = 'rgba(30,14,24,.85)'; x.strokeText(name, 128, 44); x.fillStyle = '#' + MODEL.NINJA[ci].toString(16).padStart(6, '0'); x.fillText(name, 128, 44);
    n.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); n.tag.renderOrder = 9; g.add(n.tag); this.scene.add(g); this.ninjas.set(id, n); return n;
  }
  dropNinja(id) { const n = this.ninjas.get(id); if (!n) return; this.scene.remove(n.g); n.tag.material.map.dispose(); n.tag.material.dispose(); this.ninjas.delete(id); }
  poseNinja(n, yaw, pitch, fl, down, dt, cam) {
    const sp = Math.hypot(n.x - (n.px ?? n.x), n.z - (n.pz ?? n.z)) / Math.max(dt, 0.001); n.px = n.x; n.pz = n.z; n.walk += Math.min(sp, 9) * dt * 1.9; n.speed = lerp(n.speed || 0, Math.min(sp, 9), 0.2);
    n.g.position.set(n.x, n.y, n.z); n.lie += ((down ? 1 : 0) - n.lie) * Math.min(1, dt * 8); n.body.rotation.set(n.lie * 1.45, yaw, 0, 'YXZ'); n.body.position.y = n.lie * 0.2;
    const a = Math.sin(n.walk) * Math.min(1, n.speed / 4) * 0.75, air = fl & 16; n.legs[0].rotation.x = air ? 0.7 : a; n.legs[1].rotation.x = air ? -0.4 : -a; n.arms.rotation.x = pitch * 0.9; n.guns[0].visible = !(fl & 4); n.guns[1].visible = !!(fl & 4);
    const d = cam.position.distanceTo(n.g.position), k = Math.max(0.3, d * 0.05); n.tag.position.y = down ? 1.1 : 2.05 + k * 0.1; n.tag.scale.set(k * 2.4, k * 0.6, 1);
  }

  /* ----- effects from game events ----- */
  shot(id, ki, x, y, z, vx, vy, vz) { this.shots.set(id, { k: SHOT_KEYS[ki], x, y, z, vx, vy, vz, t: 5 }); }
  boom(ki, x, y, z) {
    const k = SHOT_KEYS[ki], c = SHOT_COL[k], big = SHOTS[k].r > 2;
    this.fx.burst(x, y, z, big ? 22 : 9, big ? 9 : 4, c, big ? 1 : 0.45, 0.55, { grav: k === 'rock' ? 12 : 2 });
    if (big) { this.fx.add(x, y, z, 0, 0, 0, shade(c, 1.4), 5, 0.22, { grow: 5 }); this.dust(x, y, z, 0.8); }
  }
  zone(x, y, z, r, t) { const q = this.zones.find(o => !o.on) || this.zones[0]; Object.assign(q, { on: true, t, max: t, x, y, z, r }); }
  bolt(x, y, z) {
    let px = x + 3, py = y + 34, pz = z - 2; for (let i = 1; i <= 7; i++) { const u = i / 7, nx = i === 7 ? x : x + (1 - u) * 3 + (Math.random() - 0.5) * 3, ny = y + 34 * (1 - u), nz = i === 7 ? z : z + (Math.random() - 0.5) * 3; this.beams.add(px, py, pz, nx, ny, nz, 0.35, [1, 0.95, 0.6], 0.32); this.beams.add(px, py, pz, nx, ny, nz, 1.1, [0.35, 0.3, 0.8], 0.25); px = nx; py = ny; pz = nz; }
    this.fx.add(x, y + 0.5, z, 0, 0, 0, [1, 0.95, 0.6], 7, 0.2); this.fx.burst(x, y + 0.2, z, 14, 8, [1, 0.9, 0.4], 0.4, 0.5, { grav: 9 });
  }
  slam(x, y, z, r) { const q = this.waves.find(o => !o.on) || this.waves[0]; Object.assign(q, { on: true, x, y, z, r: 1, max: r }); this.dust(x, y, z, 1.8); }
  tracer(ax, ay, az, bx, by, bz, gun) { const d = Math.hypot(bx - ax, by - ay, bz - az); this.beams.add(ax, ay, az, bx, by, bz, gun ? 0.045 : 0.028, gun ? [1, 0.75, 0.5] : [1, 0.8, 0.4], gun ? 0.22 : clamp(d / 420, 0.04, 0.14), gun ? 0 : 0.5); }
  impact(x, y, z, flesh) { if (flesh) this.fx.burst(x, y, z, 5, 4, flesh, 0.22, 0.35, { grav: 8 }); else { this.fx.burst(x, y, z, 3, 2.4, [0.9, 0.7, 0.5], 0.4, 0.45, { glow: 0, alpha: 0.6, grow: 0.5 }); this.fx.burst(x, y, z, 2, 4, [1, 0.75, 0.35], 0.09, 0.25, { grav: 9 }); } }

  frame(dt, t, gunOn) {
    G.uT.value = t % 1000; const cam = this.cam; this.sky.position.copy(cam.position);
    this.stepEnemies(dt, t, cam);
    this.balls.count = this.orbM.count = this.blobs.count = 0; O.quaternion.identity();
    for (const [id, o] of this.shots) {
      const S = SHOTS[o.k], c = SHOT_COL[o.k]; o.t -= dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.vy -= S.g * dt; if (o.t <= 0 || o.y < terrain(o.x, o.z) - 1.5) { this.shots.delete(id); continue; }
      O.position.set(o.x, o.y, o.z); O.rotation.set(t * 6, t * 5, 0); O.scale.setScalar(S.s); put(this.balls, o.k === 'rock' ? [0.6, 0.42, 0.28] : mix(c, [1, 1, 1], 0.45));
      this.fx.add(o.x, o.y, o.z, (Math.random() - 0.5), Math.random(), (Math.random() - 0.5), c, S.s * 2.6, 0.3, o.k === 'rock' ? { glow: 0, alpha: 0.5 } : { alpha: 0.55 });
    }
    for (const o of this.orbs) { const y = o[2] + 1 + Math.sin(t * 2.5 + o[0]) * 0.15, c = hex(MODEL.ELEMENT[o[4]]); O.position.set(o[1], y, o[3]); O.rotation.set(0, t * 2, 0.3); O.scale.setScalar(1); put(this.orbM, mix(c, [1, 1, 1], 0.35)); this.beams.add(o[1], y, o[3], o[1], y + 16, o[3], 0.3, shade(c, 0.35), dt * 1.01 + 0.001); if (Math.random() < 0.3) this.fx.burst(o[1], y, o[3], 1, 1, c, 0.5, 0.7, { grav: -1 }); }
    O.quaternion.identity();
    const blob = (x, y, z, r) => { const g = ground(x, z, y + 0.2), h = y - g; O.position.set(x, g + 0.06, z); O.scale.set(r * (1 + h * 0.01), 1, r * (1 + h * 0.01)); put(this.blobs); };
    for (const e of this.enemies.values()) blob(e.x, e.y, e.z, e.mesh ? 2.1 * e.size : e.s.r * 3); for (const n of this.ninjas.values()) if (n.g.visible) blob(n.x, n.y, n.z, 0.5);
    for (const m of [this.balls, this.orbM, this.blobs]) flush(m);
    for (const q of this.zones) { if (!q.on) continue; q.t -= dt; q.mesh.visible = true; const u = 1 - q.t / q.max; q.set(q.x, q.y, q.z, Math.max(0.01, q.r * (1 - u) * 0.95), q.r, 0.14); q.mesh.material.opacity = 0.55 + 0.45 * Math.sin(t * 34); if (q.t <= 0) { q.on = false; q.mesh.visible = false; } }
    for (const q of this.waves) { if (!q.on) continue; q.r += 12 * dt; q.mesh.visible = true; q.set(q.x, null, q.z, Math.max(0.1, q.r - 1.6), q.r, 0.35); q.mesh.material.opacity = 1.6 * (1 - q.r / q.max) + 0.25; if (Math.random() < 0.8) { const a = Math.random() * 6.283, x = q.x + Math.cos(a) * q.r, z = q.z + Math.sin(a) * q.r; this.fx.add(x, terrain(x, z) + 0.3, z, 0, 2, 0, [0.86, 0.62, 0.42], 1, 0.5, { glow: 0, alpha: 0.6, grow: 1 }); } if (q.r >= q.max) { q.on = false; q.mesh.visible = false; } }
    this.fx.mat.uniforms.uH.value = this.h * this.res / (2 * Math.tan(cam.fov * Math.PI / 360)); this.fx.update(dt); this.beams.update(dt, cam.position);
    this.r.info.reset(); this.r.clear(); this.r.render(this.scene, cam);
    if (gunOn) { this.r.clearDepth(); this.r.render(this.gunScene, this.gunCam); }
  }
}
