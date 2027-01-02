// Asset loading and the one shader family that draws the whole game: photo-scanned materials in texture
// arrays, per-pixel lighting, a baked bounce-light volume, a sun shadow map and filmic tone mapping.
import { fromPlanes } from '../shared/planes.js';
import * as THREE from 'three';
import { MeshoptDecoder } from '../node_modules/meshoptimizer/meshopt_decoder_reference.js';   // plain JavaScript: works where WebAssembly is blocked

THREE.ColorManagement.enabled = false;
// The close-up sheet: the surfaces one stands next to, twice as fine and with height, fetched after the start and only by computers (a phone has neither the memory nor the pixels).
// [surface, depth of its relief in metres], in the order the sheet was drawn: FINE in tools/zenith/tex.py, MAP in tools/fine.py
const HI = __ZENITH__ ? [[18, .013], [27, .012], [19, .022], [21, .016], [2, .004], [3, .014], [12, .012], [22, 0], [28, .012], [29, 0], [25, .0035], [7, .004]]
  : __SCHOOL__ ? [[2, .03], [3, .014], [4, .009], [5, .006], [7, .005], [12, .004], [18, .016], [21, .009]]
  : [[0, .014], [1, .012], [2, .045], [3, .022], [4, .012], [5, .008], [6, 0], [7, .003], [19, .006], [21, .04]];
let CAN = false; export let RICH = false;      // whether the close-up sheet may come at all; whether this device draws the top tier (tier.js)
const LAYERS = __ZENITH__ ? 32 : 24, COLS = 4, CELL = 512;
export const A = { mesh: {}, meta: null };
const inline = () => window.ASSETS;                          // the single-file build carries its assets with it
// One download. Gives up when nothing has arrived for a while, not when it is merely slow.
async function grab(url) {
  const stop = new AbortController(); let t; const arm = () => { clearTimeout(t); t = setTimeout(() => stop.abort(), 12000); window.beat?.(); }; arm(); window.beat?.(1);
  try {
    const r = await fetch(url, { signal: stop.signal }); if (!r.ok) throw Object.assign(new Error(url + ' ' + r.status), { stale: r.status === 409 });
    const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); arm(); if (done) break; parts.push(value); n += value.length; }
    const out = new Uint8Array(n); n = 0; for (const p of parts) { out.set(p, n); n += p.length; } return out.buffer;
  } finally { clearTimeout(t); window.beat?.(-1); }
}
const bytes = async (name, step) => {
  let b; if (inline()) b = Uint8Array.from(atob(inline()[name]), c => c.charCodeAt(0)).buffer;
  else for (let i = 0; !b; i++) try { b = await grab(`${name}?v=${__TAGS__[name]}`); } catch (e) { if (e.stale || i >= 4) throw e; await new Promise(r => setTimeout(r, 400 * 2 ** i)); }
  step(); return b;
};
const TONE = __SCHOOL__ ? {} : { 0: [1.12, 1.06, 1, 0.85], 2: [1.14, 1.08, 1.04, 0.85], 3: [1.02, 1.02, 1.04, 0.72], 4: [1.08, 1.08, 1.08, 0.85], 5: [1.12, 1.1, 1.08, 0.72], 12: [1.0, 1.02, 0.92, 0.72], 22: [1.05, 1, 0.95, 0.8] };      // gain and saturation per material, applied once while unpacking
function tone(l, d) { const q = TONE[l]; if (q) for (let i = 0; i < d.length; i += 4) { const g = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; for (let k = 0; k < 3; k++) d[i + k] = (g + (d[i + k] - g) * q[3]) * q[k]; } }
const image = b => createImageBitmap(new Blob([b], { type: 'image/webp' }));
// A sheet is packed in blocks that reach over from one cell into the next: the outermost pixels of a cell take the color just inside
const hem = (d, S) => { const w = new Uint32Array(d.buffer, d.byteOffset, S * S); for (let i = 0; i < S; i++) { w[i * S] = w[i * S + 1] = w[i * S + 2]; w[i * S + S - 1] = w[i * S + S - 2] = w[i * S + S - 3]; } w.copyWithin(0, S * 2, S * 3); w.copyWithin(S, S * 2, S * 3); w.copyWithin(S * (S - 1), S * (S - 3), S * (S - 2)); w.copyWithin(S * (S - 2), S * (S - 3), S * (S - 2)); };
const pixels = (im, x, y, w, h, W = w, H = h) => { const c = pixels.c ||= document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, x, y, w, h, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
// Guns come without texture coordinates: in the hand their finish is laid on by position, anywhere else a slanted projection does
const slant = (P, h) => { const o = new Int16Array(h.n * 2), r = 3.4 / 8 * h.s * 32767; h.us = 8; for (let i = 0; i < h.n; i++) { const x = P[i * 4] / 32767, y = P[i * 4 + 1] / 32767, z = P[i * 4 + 2] / 32767; o[i * 2] = (z + x * 0.45) * r; o[i * 2 + 1] = (y + x * 0.75) * r; } return o; };
const rest = () => new Promise(r => setTimeout(r));

export async function load(progress, size, upload) {
  let n = 0; const step = (w = 1) => { window.beat?.(); progress((n += w) / (10 + LAYERS)); }, names = ['albedo', 'nx', 'ny', 'rough', 'metal', 'light', 'sky', ...(__ZENITH__ ? ['lightmap', 'signs'] : __SCHOOL__ ? [] : ['ground'])].map(s => s + '.webp');
  const [bin, ...files] = await Promise.all(['world.bin', ...names].map(q => bytes(q, step)));
  const len = new DataView(bin).getUint32(0, true), M = A.meta = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, len))), body = 4 + len;
  for (const [name, h] of Object.entries(M.mesh)) {
    const g = new THREE.BufferGeometry(), get = (k, st) => { const b = new Uint8Array(bin, body + h[k][0], h[k][1]); if (h.z) return fromPlanes(k, b, h.n, st).buffer; const o = new Uint8Array(h.n * st); MeshoptDecoder.decodeVertexBuffer(o, h.n, st, b); return o.buffer; };
    g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(get('P', 8)), 4, true)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(get('N', 4)), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(h.U ? new Int16Array(get('U', 4)) : slant(g.attributes.position.array, h), 2, true)); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(get('C', 4)), 4, false));
    if (h.L) g.setAttribute('aLm', new THREE.BufferAttribute(new Uint16Array(get('L', 4)), 2, true));
    if (h.B) { g.setAttribute('aB', new THREE.BufferAttribute(new Uint8Array(get('B', 4)), 4, false)); g.setAttribute('aW', new THREE.BufferAttribute(new Uint8Array(get('W', 4)), 4, true)); }
    const list = (q, n) => { const ix = new Uint8Array(n * h.sz); MeshoptDecoder.decodeIndexBuffer(ix, n, h.sz, new Uint8Array(bin, body + q[0], q[1])); return new THREE.BufferAttribute(h.sz === 2 ? new Uint16Array(ix.buffer) : new Uint32Array(ix.buffer), 1); }; g.setIndex(list(h.I, h.i)); if (h.J) g.far = list(h.J, h.f);      // far: fewer triangles over the same corners
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...h.c), h.r || h.s * 1.74); g.fit = new THREE.Vector4(...h.c, h.s); g.us = h.us; if (h.b) g.boundingBox = new THREE.Box3(new THREE.Vector3(...h.b), new THREE.Vector3(...h.b.slice(3))); A.mesh[name] = g;
  }
  const S = size, px = S * S * 4;
  const arr = (data, an) => { const t = new THREE.DataArrayTexture(data, S, S, LAYERS); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = an; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; upload(t); return t; };
  // Unpacked, each sheet is 25 MB and so is each finished array on an iPad. One sheet and one array at a time, or Safari closes the tab on phones with 2 GB. In slices, so the page stays alive.
  const stack = async (sheets, an) => {                       // [sheet, channel it goes to]; the first one may bring all three colours
    const to = new Uint8Array(px * LAYERS).fill(255);
    for (const [k, c] of sheets) {
      const im = await image(files[k]); files[k] = null;
      for (let l = 0; l < LAYERS; l++) {
        const d = pixels(im, l % COLS * CELL, (l / COLS | 0) * CELL, CELL, CELL, S, S), o = l * px; if (__ZENITH__) hem(d, S);
        if (c < 0) { tone(l, d); for (let i = 0; i < px; i += 4) { to[o + i] = d[i]; to[o + i + 1] = d[i + 1]; to[o + i + 2] = d[i + 2]; } } else for (let i = 0; i < px; i += 4) to[o + i + c] = d[i];
        step(0.2); if (l % 8 === 7) await rest();
      }
      im.close();
    }
    const t = arr(to, an); await rest(); return t;
  };
  U.uAlb.value = await stack([[0, -1], [4, 3]], 4); U.uNrm.value = await stack([[1, 0], [2, 1], [3, 2]], 2);
  const V = M.vol, lm = await image(files[5]), cols = V.cols || 3, rows = Math.ceil(V.ny / cols), W = V.nx * cols, li = pixels(lm, 0, 0, W, V.nz * rows * (__SCHOOL__ ? 6 : 2)), cells = V.nx * V.ny * V.nz, a = new Uint8Array(cells * 4), b = new Uint8Array(cells * 4);
  for (let k = 0; k < V.ny; k++) for (let j = 0; j < V.nz; j++) for (let i = 0; i < V.nx; i++) { const q = (i + V.nx * (j + V.nz * k)) * 4, p = (((k / cols | 0) * V.nz + j) * W + (k % cols) * V.nx + i) * 4, r = p + V.nz * rows * W * 4; if (__SCHOOL__) { const H = r - p, R = li[r] / 255, B = li[r + H] / 255, G = Math.max(0, 1 - R - B), y = (li[p] / 255) ** 2 / (R * 0.3 + G * 0.59 + B * 0.11 + 1e-4); a[q] = Math.min(255, Math.sqrt(y * R) * 255 + 0.5); a[q + 1] = Math.min(255, Math.sqrt(y * G) * 255 + 0.5); a[q + 2] = Math.min(255, Math.sqrt(y * B) * 255 + 0.5); for (let m = 0; m < 3; m++) b[q + m] = li[p + H * (3 + m)]; } else for (let m = 0; m < 3; m++) { a[q + m] = li[p + m]; b[q + m] = li[r + m]; } a[q + 3] = b[q + 3] = 255; }
  const vol = d => { const t = new THREE.Data3DTexture(d, V.nx, V.nz, V.ny); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; U.uVol.value = vol(a); U.uDir.value = vol(b); A.vol = a;
  U.uVo.value.set(V.x0 - V.step / 2, V.z0 - V.step / 2, V.y0 - V.stepY / 2); U.uVs.value.set(1 / (V.nx * V.step), 1 / (V.nz * V.step), 1 / (V.ny * V.stepY)); U.uSun.value.set(...M.sun); U.uSunC.value.set(...M.sunc);
  lm.close(); pixels.c.width = pixels.c.height = 0; pixels.c = null; const im = await image(files[6]), sc = document.createElement('canvas'); sc.width = im.width; sc.height = im.height; sc.getContext('2d').drawImage(im, 0, 0); im.close(); const sky = new THREE.CanvasTexture(sc); sky.wrapS = THREE.RepeatWrapping; sky.minFilter = THREE.LinearMipmapLinearFilter; sky.generateMipmaps = true; sky.needsUpdate = true; sky.onUpdate = () => { sc.width = sc.height = 0; }; U.uSky.value = sky; A.light = V;
  CAN = size === 512 && !inline();
  // The signs, a sheet of their own: lettering needs four times the pixels of a wall. On small phones it is halved
  if (__ZENITH__) { const im = await image(files[8]), k = size < 384 ? 0.5 : 1, c = document.createElement('canvas'); files[8] = null; c.width = im.width * k; c.height = im.height * k; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); im.close(); const t = new THREE.CanvasTexture(c); t.flipY = false; t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.onUpdate = () => { c.width = c.height = 0; t.onUpdate = null; }; upload(t); U.uSign.value = t; await rest(); }
  if (__ZENITH__) { const lm = await image(files[7]), k = size < 384 ? 0.5 : 1, c = document.createElement('canvas'); c.width = lm.width * k; c.height = lm.height * k; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(lm, 0, 0, c.width, c.height); lm.close(); const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.onUpdate = () => { c.width = c.height = 0; }; U.uLm.value = t; }
  if (__SCHOOL__) return; const gm = await image(files[7]), gr = document.createElement('canvas'); gr.width = gm.width; gr.height = gm.height; gr.getContext('2d').drawImage(gm, 0, 0); gm.close(); const mk = new THREE.CanvasTexture(gr); mk.flipY = false; mk.premultiplyAlpha = false; mk.onUpdate = () => { gr.width = gr.height = 0; }; U.uMask.value = mk;
}
// The close-up sheet comes while the game already runs, one picture at a time, and fades in. If it does not come, nothing is missing but detail
export async function fine(upload) {
  if (!CAN || !RICH || U.uHi.value || fine.on) return; fine.on = true; const Q = 1024, px = Q * Q * 4, sheet = async name => image(await grab(__SCHOOL__ ? `${name}?v=${__TAGS__[name]}` : `bunker/${name}?v=${__FINE__[name]}`));
  const stack = async list => {
    const to = new Uint8Array(px * HI.length).fill(255);
    for (const [name, c] of list) { const im = await sheet(name); for (let l = 0; l < HI.length; l++) { const d = pixels(im, l % COLS * Q, (l / COLS | 0) * Q, Q, Q), o = l * px; hem(d, Q); if (c < 0) tone(HI[l][0], d); if (c < 0) for (let i = 0; i < px; i += 4) { to[o + i] = d[i]; to[o + i + 1] = d[i + 1]; to[o + i + 2] = d[i + 2]; } else for (let i = 0; i < px; i += 4) to[o + i + c] = d[i]; await rest(); } im.close(); }
    const t = new THREE.DataArrayTexture(to, Q, Q, HI.length); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; upload(t); await rest(); return t;
  };
  try { const a = await stack([['hi_albedo.webp', -1], ['hi_h.webp', 3]]), b = await stack([['hi_nx.webp', 0], ['hi_ny.webp', 1], ['hi_rough.webp', 2]]); U.uAlbH.value = a; U.uNrmH.value = b; for (let i = 1; i <= 20; i++) { U.uHi.value = i / 20; await new Promise(f => setTimeout(f, 40)); } } catch (e) { console.warn('No close-up sheet: ' + e.message); } fine.on = false;
  if (pixels.c) { pixels.c.width = pixels.c.height = 0; pixels.c = null; }
}
const blank = () => { const t = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1); t.needsUpdate = true; return t; };
// Average light at a spot, used for eye adaptation and dust colour
export function lightAt(x, y, z) { const V = A.light; if (V.fold) y = y > V.fold[0] ? y - V.fold[1] : Math.min(y, V.fold[2]); const i = Math.round((x - V.x0) / V.step), j = Math.round((z - V.z0) / V.step), k = Math.min(V.ny - 1, Math.max(0, Math.round((y - V.y0) / V.stepY))); if (i < 0 || j < 0 || i >= V.nx || j >= V.nz) return [0.4, 0.35, 0.3]; const q = (i + V.nx * (j + V.nz * k)) * 4; return [0, 1, 2].map(m => (A.vol[q + m] / 255) ** 2 * V.max); }

const v3 = () => ({ value: new THREE.Vector3() });
export const U = {
  uAlb: { value: null }, uNrm: { value: null }, uVol: { value: null }, uDir: { value: null }, uSky: { value: null }, uVo: v3(), uVs: v3(), uSun: v3(), uSunC: v3(), uEye: v3(), uT: { value: 0 }, uBreaker: { value: 0 }, uExp: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) },
  uSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uShD: { value: null }, uShDM: { value: new THREE.Matrix4() }, uFlash: { value: new THREE.Vector4(0, 0, 0, 0) }, uSkyRot: { value: 0 },
  ...(__ZENITH__ ? { uSign: { value: null }, uLp: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -99, 0, 0)) } } : {}),      // the signs; the street lamps nearest the eye, w: how strong
  uAlbH: { value: blank() }, uNrmH: { value: blank() }, uHi: { value: 0 },      // the close-up sheet and how far it has faded in
  uMask: { value: null }, uLm: { value: null }, uFine: { value: 1 }, uLamp: { value: new THREE.Vector4(-1.5, 2.5, 14.6, 0) },      // ground mask; fine detail on or off; the schoolroom lamp and how far it has flickered
};
const FOG = __SCHOOL__ ? `
vec3 skyC(vec3 d,float lod){ vec3 c=textureLod(uSky,skyUV(d),lod).rgb; return c*c*${__ZENITH__ ? 'vec3(.49,.54,.57)' : 'vec3(.98,1.,1.06)'}; }
vec3 haze(vec3 r){ float s=max(dot(r,uSun),0.); return vec3(.058,.076,.112)+vec3(.05,.062,.08)*s*s+vec3(.12,.14,.17)*pow(s,9.); }
vec3 fogged(vec3 c,vec3 w){ vec3 r=w-uEye; float d=length(r); r/=d; float f=1.-exp(-max(d-9.,0.)*${__ZENITH__ ? '.0036' : '.0085'}*exp(-max(uEye.y+r.y*d*.5,0.)*.03)); return mix(c,haze(r),f); }
` : `
vec3 skyC(vec3 d,float lod){ vec3 c=textureLod(uSky,skyUV(d),lod).rgb; c*=c; float l=dot(c,vec3(.3,.59,.11)); return max(mix(vec3(l),c,1.12),0.)*vec3(1.04,.98,.93)*.92; }
vec3 haze(vec3 r){ float s=max(dot(r,uSun),0.); return vec3(.45,.43,.44)+vec3(.24,.12,.02)*s*s+vec3(.85,.52,.26)*pow(s,9.); }
vec3 fogged(vec3 c,vec3 w){ vec3 r=w-uEye; float d=length(r); r/=d; float f=1.-exp(-max(d-10.,0.)*.0074*exp(-max(uEye.y+r.y*d*.5,0.)*.075)); return mix(c,haze(r),f); }      // dust hangs low, glows toward the sun and turns blue-grey away from it
`;
export const COMMON = `
vec3 film(vec3 c){ c=c*uExp*${__ZENITH__ ? '1.42' : '1.12'}; float p=max(c.r,max(c.g,c.b)); c=mix(c,vec3(p),smoothstep(1.2,9.,p)*.55); c=c*(c*6.2+.5)/(c*(c*6.2+1.7)+.06); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.06); c+=vec3(-.014,.002,.022)*(1.-l)*(1.-l)*smoothstep(0.,.25,l+.08)+vec3(.016,.006,-.014)*l; vec2 q=gl_FragCoord.xy/uRes-.5; return c*(1.-dot(q,q)*.42); }      // soft toe and shoulder, highlights bleach, shadows lean cool
vec2 skyUV(vec3 d){ return vec2(atan(d.z,d.x)*.1591549+uSkyRot, 1.-min(.998,acos(clamp(d.y,-1.,1.))/1.8151424)); }${FOG}`;
const VERT = `
invariant gl_Position;
attribute vec4 aCol; attribute float aAO;
#ifdef LM
attribute vec2 aLm; varying vec2 vLm;
#endif
#ifdef SCHOOL
attribute float aSnow; varying float vS;
#endif
 uniform vec4 uFit; uniform float uUS,uT;
#ifdef CAMO
uniform float uFinish; varying vec3 vReceiver;
#endif
varying vec3 vW,vN; varying vec2 vUv; varying vec4 vTint; flat varying float vL,vFlag;
#ifdef SKIN
attribute vec4 aB,aW; uniform sampler2D uBones; flat varying vec4 vC0,vC1,vC2,vC3; varying float vPh;
vec4 bt(int i,int r){ return texelFetch(uBones,ivec2(4+i*3+r,gl_InstanceID),0); }
#endif
#ifdef TINTED
uniform vec3 uTeam;
#endif
#ifdef GUN
varying vec3 vO;
#endif
void main(){
  vec3 p=position*uFit.w+uFit.xyz; vec3 n=normal;
#ifdef GUN
  vO=p;
#endif
#ifdef CAMO
  vReceiver=p;
#endif
#ifdef SCHOOL
  vS=aSnow;
#endif
#ifdef LM
  vLm=aLm;
#endif
#ifdef SKIN
  ivec3 b=ivec3(aB.xyz+.5); vec3 k=aW.xyz/(aW.x+aW.y+aW.z);
  vec4 r0=bt(b.x,0)*k.x+bt(b.y,0)*k.y+bt(b.z,0)*k.z, r1=bt(b.x,1)*k.x+bt(b.y,1)*k.y+bt(b.z,1)*k.z, r2=bt(b.x,2)*k.x+bt(b.y,2)*k.y+bt(b.z,2)*k.z;
  vec4 q=vec4(p,1.); vec4 w=vec4(dot(r0,q),dot(r1,q),dot(r2,q),1.); n=vec3(dot(r0.xyz,n),dot(r1.xyz,n),dot(r2.xyz,n)); vPh=p.x+p.z*1.7+p.y*1.3;
  vC0=texelFetch(uBones,ivec2(0,gl_InstanceID),0); vC1=texelFetch(uBones,ivec2(1,gl_InstanceID),0); vC2=texelFetch(uBones,ivec2(2,gl_InstanceID),0); vC3=texelFetch(uBones,ivec2(3,gl_InstanceID),0);
#else
 #ifdef USE_INSTANCING
  mat4 m=modelMatrix*instanceMatrix;
 #else
  mat4 m=modelMatrix;
 #endif
  vec4 w=m*vec4(p,1.); n=mat3(m)*n;
#endif
  vW=w.xyz; vN=n; vUv=uv*uUS*vec2(1.,-1.); float a=floor(aCol.a+.5); vFlag=floor(a/32.); vL=a-vFlag*32.; vTint=vec4(aCol.rgb/127.5,aAO);
#ifndef SKIN
  if(vFlag==4.){ float k=aAO, q=w.x*.9+w.z*.7; vec3 g=vec3(sin(uT*1.6+q)+.5*sin(uT*3.7+q*2.3), .5*sin(uT*2.3+q*1.7), cos(uT*1.3+q*.8)+.5*sin(uT*4.1+q*2.9+w.y)); w.xyz+=g*k*vec3(.13,.05,.17)+vec3(.12,0.,.08)*k; vW=w.xyz; vN=n+vec3(cos(uT*1.6+q),0.,-sin(uT*2.1+q))*k*.4; vTint.a=1.; }      // cloth and grass: weight in place of occlusion
#endif
#ifdef TINTED
  if(vFlag>1.5&&vFlag<2.5) vTint.rgb=uTeam*1.5;
#endif
  gl_Position=projectionMatrix*viewMatrix*w;
#ifdef PRE
  if(vL==29.||vL==31.) gl_Position=vec4(2.,2.,2.,1.);      // paint and lettering have holes, so they hide nothing
#endif
}`;
const FRAG = `
precision highp sampler2DArray; precision highp sampler3D; precision highp sampler2DShadow;
uniform sampler2DArray uAlb,uNrm; uniform sampler3D uVol,uDir; uniform sampler2D uSky; uniform sampler2DShadow uSh,uShD; uniform mat4 uShM,uShDM;
bool aloft(vec3 p){ float q=p.x<0.?-p.z:p.z; return abs(p.x)<21.95&&p.y>36.1&&p.y<39.1&&q>-8.35&&q<11.5; }      // inside the fourteenth floor, whose two wings stand three metres further out, each on its own side
uniform vec3 uVo,uVs,uSun,uSunC,uEye; uniform vec4 uFlash; uniform vec2 uRes; uniform float uExp,uT,uBreaker,uSkyRot,uFine; uniform sampler2D uMask; uniform vec4 uLamp;
#if defined(ZENITH)&&!defined(SKIN)&&!defined(GUN)
uniform sampler2D uSign; uniform vec4 uLp[8];
#endif
#if defined(CLOSE)&&!defined(LOW)
uniform sampler2DArray uAlbH,uNrmH; uniform float uHi;
// where a surface lies in the close-up sheet, and how deep its relief is in metres
vec2 fineOf(float l){ return ${HI.map(([l, d], i) => `l==${l}.?vec2(${i}.,${d.toFixed(4)}):`).join('')}vec2(-1.,0.); }
#endif
#ifdef SCHOOL
varying float vS;
#endif
#ifdef LM
varying vec2 vLm; uniform sampler2D uLm;
#endif
#ifdef CAMO
uniform float uFinish; varying vec3 vReceiver;
#endif
varying vec3 vW,vN; varying vec2 vUv; varying vec4 vTint; flat varying float vL,vFlag;
#ifdef SKIN
flat varying vec4 vC0,vC1,vC2,vC3; varying float vPh;
#endif
#ifdef GUN
uniform mat4 uG2W; varying vec3 vO;
#ifdef WEAPON
uniform vec3 uForge;
#endif
#endif
#if defined(GUN) || defined(CAMO)
float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(0.,1.); return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z); }
#endif
${COMMON}
#if defined(GUN)&&!defined(TINTED)
// Sight dots are plain light. On the bone layer it is a sealed glass with something alive inside: dark glass, a restless arc, the room on its skin
vec3 lamp(vec3 k,float nv,vec3 sky){ if(vL!=13.) return k*1.5; vec3 q=vO*vec3(95.,95.,42.); float w=n3(vec3(q.xy*.5,q.z*.6-uT*5.))*1.8, a=abs(n3(q+vec3(w,uT*2.3,-uT*3.))-.5), b=abs(n3(q*1.9+vec3(-uT*3.1,w,uT*4.))-.5), f=.72+.28*sin(uT*31.)*sin(uT*17.3); float arc=smoothstep(.055,.0,a)*f+smoothstep(.04,.0,b)*.4, core=pow(nv,2.5); return k*(.012+.06*core+arc*1.7*(.15+core))+vec3(.75,.9,1.)*pow(arc,3.)*core*1.4+sky*.8+k*pow(1.-nv,3.)*.35; }
#endif
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
#if defined(ZENITH)&&!defined(GUN)&&!defined(SKIN)
// How much snow lies here. On the avenue's hill it is packed: cars have worn two pairs of tracks down to the asphalt, and at the foot it frays out instead of ending in a line
float lies(float s){
  bool walk=vL==27.; if((vL!=18.&&vL!=29.&&!walk)||vW.x<(walk?21.9:26.)||vW.x>43.||vW.z<-8.||vW.z>17.) return s;
  float n=texture(uAlb,vec3(vW.xz*.061,7.)).g-.36, n2=texture(uAlb,vec3(vW.xz*.23,2.)).g-.4, x=vW.x+n*1.6+sin(vW.z*.16)*.5, d=min(min(abs(x-29.9),abs(x-31.6)),min(abs(x-36.6),abs(x-38.3)));
  return s*clamp(1.-(walk?0.:1.05)*smoothstep(.62,.18,d+n2*.9)-smoothstep(9.5,14.6,vW.z+n*9.+n2*3.)*1.2-smoothstep(-3.5,-7.,vW.z+n*6.)*1.2,0.,1.); }
#endif
// The top tier (CLOSE, see tier.js) also gets what costs a third of a frame on a phone: housefronts mirrored in the cars, their cabins, bark, dirt laid on from three sides
#if defined(CLOSE)&&!defined(LOW)
#define RICH
#endif
#if defined(ZENITH)&&!defined(LOW)&&!defined(GUN)&&!defined(SKIN)
// The mirrors of the salon and the fitness corner show their room: the ray goes on to the wall, floor or ceiling it meets and brings back that surface in the light that is baked there
vec3 salon(vec3 p,vec3 r){
  vec3 lo=vec3(9.13,.01,-8.2), hi=vec3(p.z>-1.5?19.28:21.7,3.3,8.2), k=(mix(lo,hi,step(0.,r))-p)/(abs(r.x)+abs(r.y)+abs(r.z)<.01?vec3(1.):r+vec3(1e-5)); float t=min(k.x,min(k.y,k.z)); vec3 q=p+r*t, a; bool gym=q.z>2.15; float px=(t+distance(p,uEye))*.0016;      // how wide one pixel is where the ray lands: thin joints fade out instead of flickering
 
  vec3 v=(q-r*.35-uVo.xzy)*uVs.xzy, L=texture(uVol,v.xzy).rgb; L*=L*5.;
  if(t==k.y){ if(r.y<0.){ vec2 c=floor((q.xz-vec2(9.12,-8.2))/.45); a=gym?vec3(.03):mod(c.x+c.y,2.)<.5?vec3(.30,.26,.21):vec3(.04,.027,.03); } else { vec2 e=abs(fract(q.xz/.61)-.5); a=vec3(.46,.44,.40)*(1.-.45*smoothstep(.475-px/.61,.475+px/.61,max(e.x,e.y))*min(1.,.03/px)); } }
  else { float u=t==k.x?q.z:q.x; if(t==k.x&&r.x<0.&&abs(q.z+3.)<1.3&&q.y<2.3){ v=(vec3(7.4,1.6,q.z)-uVo.xzy)*uVs.xzy; L=texture(uVol,v.xzy).rgb; return L*mix(vec3(.30,.28,.25),vec3(.42,.36,.27),smoothstep(-.02,.02,q.y-.35)); }      // the doorway to the lobby
    float h=gym?1.:1.5; vec2 g=vec2(.075,.2), e=abs(fract(vec2(u,q.y)/g)-.5), w=px/g, j=smoothstep(.5-.004/g-w,.5-.004/g+w,e)*min(vec2(1.),.008/vec2(px)); a=q.y>h+.03?(gym?vec3(.40,.41,.40):vec3(.42,.32,.29)):q.y>h-.03?vec3(.05):gym?vec3(.06,.10,.15):vec3(.40,.17,.18)*(1.-.5*max(j.x,j.y)); }
  return a*L; }
#endif
#if defined(ZENITH)&&defined(RICH)&&!defined(GUN)&&!defined(SKIN)
bool open_(){ return (abs(vW.x)>22.6||abs(vW.z)>9.)&&!aloft(vW); }
// Behind the glass of the four cars one can walk up to. No geometry: the eye's ray is followed through the cabin to the seats, the dashboard, the wheel, or out by the far window
// Seats are upholstery, so their shapes are round: the ray walks towards the nearest surface. One half is the mirror image of the other
float pad_(vec3 p,vec3 h,float r){ vec3 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float seats_(vec3 p,out float m){ m=0.; vec3 a=vec3(p.x,p.y,abs(p.z)-.37), b=a-vec3(-.33,.52,0.); b.x+=b.y*.22; float side=smoothstep(.10,.23,abs(a.z));
  float d=pad_(b-vec3(side*.035,.30,0.),vec3(.075+.02*side,.33,.235-.03*smoothstep(.3,.62,b.y)),.07);      // the front backs lean, with bolsters at their sides
  d=min(d,pad_(a-vec3(-.02,.45-.012*(1.-side),0.),vec3(.27,.085,.245),.06)); d=min(d,pad_(a-vec3(-.50,1.245,0.),vec3(.05,.085,.13),.045));
  vec2 k=vec2(length(vec2(a.x+.485,abs(a.z)-.055))-.007,abs(a.y-1.15)-.07); float rod=max(k.x,k.y); if(rod<d){ d=rod; m=1.; }
  b=p-vec3(-1.20,.72,0.); b.x+=b.y*.20; d=min(d,pad_(b,vec3(.10,.33,.66),.08)); d=min(d,pad_(vec3(p.x+1.32,p.y-1.12,abs(p.z)-.36),vec3(.045,.065,.125),.04)); d=min(d,pad_(p-vec3(-.95,.44,0.),vec3(.27,.10,.66),.07)); if(d<.004) m=0.;
  float dash=pad_(p-vec3(.90,.80-.05*smoothstep(.75,.62,p.x),0.),vec3(.24,.14,.76),.07); dash=min(dash,pad_(p-vec3(.66,.945,-.37),vec3(.10,.035,.17),.03)); if(dash<d){ d=dash; m=2.; }      // the hood over the dials
  vec3 w=p-vec3(.50,.93,-.37); w.xy=mat2(.92,.39,-.39,.92)*w.xy; float ring=length(vec2(length(w.yz)-.178,w.x))-.014; ring=min(ring,pad_(w,vec3(.02,.05,.065),.02)); ring=min(ring,pad_(w,vec3(.008,.014,.172),.008)); if(ring<d){ d=ring; m=2.; }
  return d; }
vec4 cabin(vec3 wp,vec3 d){      // rgb: how light what is met is; a: 1 where the ray goes out again
  vec4 car=wp.y<-1.5?(wp.x<0.?vec4(-13.,26.,1.,.36):vec4(28.4,22.,-1.,.22)):(wp.x<0.?vec4(-16.,-14.9,-1.,0.):vec4(16.,-23.,1.,.22)); vec3 p=vec3((wp.x-car.x)*car.z,wp.y+(wp.y<-1.5?4.:0.),(wp.z-car.y)*car.z);
  if(abs(p.x)>3.||abs(p.z)>1.2) return vec4(0.);
  d.xz*=car.z; p.y-=car.w; d+=vec3(1e-4); vec3 id=1./d;
  vec3 e=max((vec3(1.02,1.36,.80)-p)*id,(vec3(-1.75,.25,-.80)-p)*id); float te=max(.02,min(e.x,min(e.y,e.z))), t=.02, m=0., g; vec3 q=p+d*te;
  for(int i=0;i<30;i++){ g=seats_(p+d*t,m); if(g<.003||t>te) break; t+=max(g*.94,.004); }
  if(t<te&&g<.02){ vec3 h=p+d*t; vec2 o=vec2(.006,0.); float z; vec3 n=normalize(vec3(seats_(h+o.xyy,z)-g,seats_(h+o.yxy,z)-g,seats_(h+o.yyx,z)-g)); float under=clamp(seats_(h+n*.09,z)/.09,0.,1.);      // light falls in from above and through the side windows; it does not reach where two cushions meet
    float seam=m<.5?smoothstep(.10,.03,abs(fract(h.z*7.4)-.5))*.30:0.; vec3 c=m<.5?vec3(.120,.112,.104):m<1.5?vec3(.30):vec3(.060,.060,.062); return vec4(c*(.30+.62*max(n.y,0.)+.30*abs(n.z))*(.35+.65*under)*(1.-seam)*smoothstep(.30,1.15,h.y),0.); }
  if(te==e.y) return vec4(d.y>0.?vec3(.045,.043,.04):vec3(.008),0.);      // the lining of the roof, or the floor
  bool post=te==e.z&&(abs(q.x+.16)<.055||q.x<-1.45||q.x>.85+(.94-q.y)*1.2); return q.y<.97||post?vec4(vec3(.028)*(.6+.5*smoothstep(.7,.97,q.y)),0.):vec4(vec3(0.),1.); }
// What a ray meets that leaves a car: the housefronts on both sides of the street or the lot, dark walls with some windows lit, and only above them the sky
vec3 across(vec3 wp,vec3 Rs,float rough,float lum,vec3 env){
    float str=step(wp.z,-9.), wall=Rs.z>0.?(str>.5?-8.5:32.6):(str>.5?-30.4:8.5), far=(wall-wp.z)/(abs(Rs.z)<.02?(Rs.z<0.?-.02:.02):Rs.z); vec3 hit=wp+Rs*far; float up=hit.y-(wp.y<-1.5?-4.:0.), tower=step(abs(hit.x),22.)*step(abs(wall),9.), hall=step(-13.,hit.x)*step(hit.x,23.4)*step(wall,-20.);
    float town=str*(1.-tower)*step(25.,abs(hit.x)), tall=tower*36.+hall*6.9+town*mix(9.,15.,hash(vec2(floor(hit.x/17.),3.))), soft=.3+rough*far*.35, on=smoothstep(soft,-soft,up-tall)*step(0.,up);
    vec2 cell=vec2(hit.x/3.1,up/2.8), id=floor(cell), f=abs(fract(cell)-.5); float w=.03+rough*.4, win=smoothstep(.30+w,.30-w,f.x)*smoothstep(.27+w,.27-w,f.y)*(1.-hall)*step(1.,id.y)*smoothstep(1.,.35,max(fwidth(cell.x),fwidth(cell.y)))*smoothstep(.2,.55,abs(Rs.z)), lit=step(.72,hash(id+wall)), low=exp(-max(0.,up-1.)*.16);
    vec3 face=mix(mix(vec3(.045,.032,.026),vec3(.14,.155,.18),tower),vec3(.035,.045,.047),hall)*(.25+1.1*low)+str*tower*vec3(.50,.47,.40)*smoothstep(3.4,1.6,abs(hit.x))*smoothstep(3.6,2.8,up);
    face=mix(face,mix(vec3(.012,.018,.03),vec3(.72,.50,.25),lit),win); env=mix(env,face,on*.94);
    return Rs.y<0.&&up<0.?vec3(.05,.047,.043)*(.4+min(1.2,lum*3.)):env; }
#endif
#if defined(ZENITH)&&!defined(GUN)&&!defined(SKIN)
// What stands in the street or the lot, cars above all: road salt from the sills up, spray behind the wheels, a dry film on the glass where no wiper reaches
void salted(inout vec4 t,inout vec3 m,inout vec3 tint,vec3 N){
  float h=vW.y-(vW.y<-1.5?-4.:0.); if(h>2.1||(abs(vW.x)<22.6&&abs(vW.z)<9.)) return;
#ifndef RICH
  float film=smoothstep(1.05,.2,h)*(vL==9.?.35:.72), s2=.35;      // phones: the same dirt by height alone
#else
  vec3 w=abs(N)/(abs(N.x)+abs(N.y)+abs(N.z)); float s1=texture(uAlb,vec3(vW.zy*.8,7.)).g*w.x+texture(uAlb,vec3(vW.xz*.8,7.)).g*w.y+texture(uAlb,vec3(vW.xy*.8,7.)).g*w.z, s2=texture(uAlb,vec3(vW.zy*2.9,18.)).g*w.x+texture(uAlb,vec3(vW.xz*2.9,18.)).g*w.y+texture(uAlb,vec3(vW.xy*2.9,18.)).g*w.z, run=texture(uAlb,vec3((vW.x+vW.z)*1.1,vW.y*.07,7.)).g;
  float film=clamp(smoothstep(1.12,.30,h+(s1-.36)*1.5+(run-.36)*.9)*.80+smoothstep(.34,.62,s1*.7+run*.5)*.10+smoothstep(.42,.6,s2)*smoothstep(1.3,.4,h)*.20,0.,.88); if(vL==9.) film*=.45;
#endif
  t.rgb=mix(t.rgb*tint,vec3(.45,.435,.41)*(.60+s2*1.05),film); tint=vec3(1.); m.z=mix(m.z,.86,min(1.,film*1.5)); }
#endif
void main(){
  
#ifdef GUN
  vec3 V=-vW;
#else
  vec3 V=uEye-vW;
#endif
  float dist=length(V); V/=dist; vec3 N=normalize(vN); float flag=vFlag;
  vec4 t=texture(uAlb,vec3(vUv,vL)); vec3 m=texture(uNrm,vec3(vUv,vL)).xyz; vec3 tint=vTint.rgb; float ao=vTint.a;
#if defined(ZENITH)&&!defined(SKIN)&&!defined(GUN)
  if(vL==31.){ vec2 h=vec2(1.,.5); vec4 q=textureGrad(uSign,vec2(vUv.x,vUv.y*.5+.5),dFdx(vUv)*h,dFdy(vUv)*h); if(q.a<.5) discard; t=vec4(q.rgb,0.); m=vec3(.5,.5,.42); }      // lettering. Where old paint has gone the wall itself shows
#endif
#if defined(CLOSE)&&!defined(LOW)
  vec2 slide=vec2(0.), fi=fineOf(vL);
  if(fi.x>=0.&&uHi>0.&&flag<.5&&dist<60.){
    vec2 gx=dFdx(vUv),gy=dFdy(vUv),uv=vUv; float near=smoothstep(8.5,4.,dist), deep=1.;
    if(near>0.&&fi.y>0.){      // the eye looks into the joints: walk down its ray until it meets the surface
      vec3 p1=dFdx(vW),p2=dFdy(vW),c2=cross(p2,N),c1=cross(N,p1); float det=dot(p1,c2); if(abs(det)>1e-12){
        float nv0=max(dot(N,V),.2); vec3 go=-(V-N*dot(N,V))/nv0*fi.y*near; vec2 du=vec2(dot(c2*gx.x+c1*gy.x,go),dot(c2*gx.y+c1*gy.y,go))/det;
        float n=mix(10.,4.,nv0)*(.5+.5*near), st=1./n, lod=max(0.,log2(max(length(gx),length(gy))*1024.)-1.), z=0., h=1.-textureLod(uAlbH,vec3(uv,fi.x),lod).a, was=h, zw=0.; for(int i=0;i<10;i++){ if(z>=h) break; was=h; zw=z; z+=st; h=1.-textureLod(uAlbH,vec3(uv+du*z,fi.x),lod).a; }
        float a=z-h,b=was-zw; float zz=mix(z,zw,a/max(a+b,1e-4)); slide=du*zz; uv+=slide; deep=1.-zz; }
    }
    vec4 f=textureGrad(uAlbH,vec3(uv,fi.x),gx,gy); vec3 fm=textureGrad(uNrmH,vec3(uv,fi.x),gx,gy).xyz;
#ifdef ZENITH
    if(vL==18.||vL==19.||vL==7.){      // the same scan again, turned and shifted, in patches: no eye finds the repeat
      mat2 rt=mat2(.788,.616,-.616,.788); float k=smoothstep(.44,.56,texture(uAlb,vec3(vW.xz*.031+.2,7.)).g*.5+texture(uAlb,vec3(vW.xz*.013,2.)).g*.55+(f.a-.5)*.12); vec2 q=rt*uv*.83+.37; mat2 g2=.83*rt; vec4 f2=textureGrad(uAlbH,vec3(q,fi.x),g2*gx,g2*gy); vec3 m2=textureGrad(uNrmH,vec3(q,fi.x),g2*gx,g2*gy).xyz; m2.xy=(m2.xy-.5)*rt+.5; f=mix(f,f2,k); fm=mix(fm,m2,k); }
    if(vL==22.){      // sheet metal: the same panel upside down in places
      float k=smoothstep(.42,.58,texture(uAlb,vec3(vec2(vW.x+vW.z,vW.y)*.047+.3,7.)).g*.9+texture(uAlb,vec3(vec2(vW.x-vW.z,vW.y)*.019,2.)).g*.35); vec2 q=.63-uv*.91; vec4 f2=textureGrad(uAlbH,vec3(q,fi.x),-.91*gx,-.91*gy); vec3 m2=textureGrad(uNrmH,vec3(q,fi.x),-.91*gx,-.91*gy).xyz; m2.xy=1.-m2.xy; f=mix(f,f2,k); fm=mix(fm,m2,k); }
#endif
    t.rgb=mix(t.rgb,f.rgb*mix(1.,mix(.62,1.06,smoothstep(0.,.8,deep)),near*step(.001,fi.y)),uHi); fm.xy=.5+(fm.xy-.5)*(1.+.35*near); m=mix(m,fm,uHi);
  }
#endif
#ifdef GROUND
  vec4 t1=texture(uAlb,vec3(vUv*1.13+.3,1.)); 
#ifdef LOW
  vec3 m1=m;
#else
  vec3 m1=texture(uNrm,vec3(vUv*1.13+.3,1.)).xyz;
#ifdef CLOSE
  if(uHi>0.&&dist<60.){ vec2 q=(vUv+slide)*1.13+.3, gx=dFdx(vUv)*1.13, gy=dFdy(vUv)*1.13; t1.rgb=mix(t1.rgb,textureGrad(uAlbH,vec3(q,1.),gx,gy).rgb,uHi); m1=mix(m1,textureGrad(uNrmH,vec3(q,1.),gx,gy).xyz,uHi); }
#endif
#endif
  float hz=(t.g-t1.g)*1.6; float g=smoothstep(.35,.65,vTint.r+hz*.5); vec4 big=texture(uAlb,vec3(vUv*.13,0.)); t=mix(t,t1,g)*(.86+big.g*.66); m=mix(m,m1,g); tint=vec3(vTint.g);
  vec3 k=texture(uMask,(vW.xz-vec2(-23.,-28.))/vec2(62.,56.)).rgb; float ds=smoothstep(.36,.68,k.g*.92+(.36-t.g)*1.5+(big.g-.27)*.9);      // blown sand lies in the low places first
  t.rgb*=1.-k.b*.42; m.z=mix(m.z,.96,ds); ao*=k.r;
#ifdef LOW
  t.rgb=mix(t.rgb,vec3(.74,.6,.45)*(.72+big.g*.4+t.g*.5),ds*.88);
#else
  vec3 sq=vec3(vW.xz*.41,19.); t.rgb=mix(t.rgb,texture(uAlb,sq).rgb*(.98+big.g*.75),ds*.94); m.xy=mix(m.xy,texture(uNrm,sq).xy,ds);
  float rp=dot(vW.xz,vec2(7.,4.3))+sin(vW.x*1.3+vW.z*.7)*1.4+sin(vW.z*2.1-vW.x*.6)*.8, rf=ds*smoothstep(26.,5.,dist); m.xy=mix(m.xy,vec2(.5)+vec2(.42,-.26)*cos(rp)*.42*smoothstep(.35,.9,ds),rf*.75); t.rgb*=1.+sin(rp)*.045*rf;
#endif
#endif
#if defined(ZENITH)&&defined(RICH)&&!defined(SKIN)&&!defined(GUN)
  float wax=0.;
#endif
#if defined(SCHOOL)&&!defined(SKIN)&&!defined(GUN)
  if(flag<.5){ float up=smoothstep(.12,.7,N.y); 
#ifdef ZENITH
    if(vL==29.&&N.y>.9&&vW.x>27.&&vW.x<42.&&vW.z>-7.5&&vW.z<15.&&vW.y<.05&&lies(1.)>.42) discard;      // the avenue's yellow line shows only where its snow is worn away
    vec3 s1=texture(uAlb,vec3(abs(N.y)>.6?vW.xz*.17:vec2(vW.x+vW.z*.93,vW.y)*.17,7.)).rgb; if(vL<30.5) t.rgb*=.8+s1.g*.55;
    if(vL==22.||vL==9.||vL==11.) salted(t,m,tint,N);
#ifndef LOW
    // Brushed steel (lift doors, the car, rails): fine grain standing upright instead of blotches, dulled by hands at the height of hands
    if(vL==11.&&tint.b>tint.r*1.015&&tint.r>.78&&abs(N.y)<.3){
      float g1=texture(uAlb,vec3(vUv.x*3.7,vUv.y*.03,4.)).g-.4, g2=texture(uAlb,vec3(vUv.x*.33,vUv.y*.006+.4,4.)).g-.4, hh=vW.y-(vW.y>35.?36.2:0.), hand=exp(-pow((hh-1.2)*2.2,2.))*smoothstep(.36,.50,texture(uAlb,vec3(vUv*.23+.2,4.)).g);
      t.rgb=vec3(.445,.45,.455)*(1.+g1*.45+g2*.22)*(1.-.16*hand); t.a=.86; m.xy=vec2(.5+g1*.2,.5); m.z=.34+g2*.3+.24*hand; }
#endif
#ifndef RICH
    // phones: one look at a stretched stain, so the outside walls are not spotless there either
    if((vL==12.||vL==2.||vL==29.)&&abs(N.y)<.3&&(vW.z<-8.3||vW.x<-21.8)&&!aloft(vW)){ float run=smoothstep(.34,.56,texture(uAlb,vec3((vW.x+vW.z)*.47,vW.y*.03,7.)).g); t.rgb*=mix(vec3(1.),vec3(.62,.60,.55),run*.7)*mix(vec3(.55,.52,.47),vec3(1.),smoothstep(-.1,1.1,vW.y+(run-.5)*.5)); }
#endif
#ifdef RICH
    // Bark: furrows along the limb, paler ridges, lichen on the weather side
    if(vL==9.&&vTint.b<vTint.r*.93&&vTint.r>.4&&open_()){
      float a=atan(N.x,N.z), f1=texture(uAlb,vec3(a*.42+vW.x*.3,vW.y*.42,21.)).g, f2=texture(uAlb,vec3(a*1.3,vW.y*.9+vW.x,18.)).g, f3=texture(uAlb,vec3(a*.3+vW.x,vW.y*.6,2.)).g, near=smoothstep(9.,2.5,dist), fur=smoothstep(.10,.34,f1*.6+f2*.5);
      t.rgb*=mix(1.,.38+fur*.95,.45+.55*near); t.rgb=mix(t.rgb,vec3(.40,.43,.38)*(.5+f2),smoothstep(.40,.60,f3)*.35*smoothstep(-.2,.7,-N.x)); m.z=.92; m.xy+=(texture(uNrm,vec3(a*1.3,vW.y*.9+vW.x,18.)).xy-.5)*1.4*near; }
#endif
#ifndef LOW
    bool open=(abs(vW.x)>22.6||abs(vW.z)>9.)&&!aloft(vW); float g0=vW.y<-2.5?-4.:0.;
    // Road paint: ground away by tyres and plows, first where the stones stand up
    if(vL==29.&&N.y>.9&&open&&vW.y-g0<.035&&vW.y-g0>-.01&&dot(tint,tint)>1.){
      float st=texture(uAlb,vec3(vW.xz*.2,18.)).g, old=texture(uAlb,vec3(vW.xz*.07+.3,7.)).g, old2=texture(uAlb,vec3(vW.xz*.31,4.)).g, w=(old-.37)*2.2+(old2-.5)*1.1+(st-.3)*1.7;
      if(w>.27) discard; t.rgb*=mix(vec3(.80,.79,.77),vec3(.40,.385,.37),smoothstep(-.35,.27,w)); m.z=.62; m.xy=mix(m.xy,texture(uNrm,vec3(vW.xz*.2,18.)).xy,.8); }
#ifdef RICH
    // Siding: what a winter of road salt and rain runs down it. Streaks from the seams, a grey hem near the ground
    if(vL==12.&&abs(N.y)<.3&&(abs(vW.x)>21.8||abs(vW.z)>8.3)){ float a=vW.x+vW.z, r1=texture(uAlb,vec3(a*.83,vW.y*.035,7.)).g, r2=texture(uAlb,vec3(a*.19,vW.y*.021+.4,2.)).g, run=smoothstep(.40,.62,r1*.7+r2*.45), hem=smoothstep(1.5,.0,vW.y+(s1.g-.36)*2.4);
      t.rgb*=mix(vec3(1.),vec3(.66,.63,.57),run*.75)*mix(vec3(1.),vec3(.52,.48,.42),hem*.8); m.z=min(1.,m.z+.12*run+.2*hem); }
    // Concrete and painted walls out of doors: water runs from every ledge, and the plow throws slush at the foot, which dries white
    if((vL==2.||vL==29.)&&abs(N.y)<.3&&open&&vW.z<-9.){ float a=vW.x+vW.z, h=vW.y-g0, r1=texture(uAlb,vec3(a*.47,vW.y*.027,7.)).g, r2=texture(uAlb,vec3(a*.13+.6,vW.y*.017,2.)).g, r3=texture(uAlb,vec3(a*1.7,vW.y*.06+.2,4.)).g, big=texture(uAlb,vec3(vec2(a,vW.y)*.043,7.)).g;
      float run=smoothstep(.39,.60,r1*.72+r2*.42)*(.55+.45*smoothstep(.0,5.,h)), n=(big-.36)*2.6+(r3-.5)*.5, foot=smoothstep(1.25,.05,h+n), salt=smoothstep(.16,.02,abs(h+n*.55-.62))*.55+smoothstep(.55,.85,r3+foot*.2)*foot*.35;
      t.rgb*=(.80+big*.62)*mix(vec3(1.),vec3(.50,.49,.46),run*.62)*mix(vec3(1.),vec3(.50,.47,.43),foot*.75); t.rgb+=vec3(.15,.15,.145)*salt/max(vec3(.5),tint); m.z=clamp(m.z+.1*foot-.16*run,.3,1.); }
#endif
#endif
#ifndef LOW
    // Lacquer follows the grain on the lobby millwork and apartment doors.
    bool insideTower=(abs(vW.x)<22. && abs(vW.z)<8.35 && vW.y>=-.03 && vW.y<3.7) || aloft(vW);
    if(insideTower && vL==5.){
      float pore=texture(uAlb,vec3(vUv*vec2(2.2,1.1),5.)).g;
      float varnish=smoothstep(.22,.53,s1.g+.27*(pore-.4));
      m.z=mix(.32,.61,varnish);
      m.xy=mix(vec2(.5),m.xy,.52+.34*varnish);
      t.rgb*=mix(vec3(.92,.89,.85),vec3(1.1,1.08,1.03),varnish);
    }
    // Compressed carpet pile scatters less light than the raised fibres.
    if(vL==24. && abs(vW.y-36.2)<.035 && N.y>.9){
      vec2 nap=vW.xz*vec2(.67,1.63);
      float pile=texture(uAlb,vec3(nap,24.)).g;
      float worn=smoothstep(.18,.61,s1.g+.32*(pile-.38));
      t.rgb*=mix(.81,1.18,worn);
      m.z=mix(.69,.95,worn);
    }
#endif
    // The chips are ground flush and sealed under the same wax.
    if(vL==30.){
      t.rgb=mix(vec3(.39,.395,.395),t.rgb,.52);
      m.xy=mix(vec2(.5),m.xy,.45);
#ifndef LOW
      // Brass dividers set into poured terrazzo. Integrate the thin strip
      // over each pixel so it fades cleanly down the hall.
      if(N.y>.95 && abs(vW.y)<.03 && insideTower){
        vec2 slab=vW.xz+vec2(.71,.38);
        vec2 edge=abs(mod(slab+.915,1.83)-.915);
        vec2 px=max(fwidth(slab),vec2(.0005));
        vec2 line=clamp((.004+.5*px-edge)/px,vec2(0.),min(vec2(1.),.008/px));
        float brass=max(line.x,line.y);
        float waxWear=smoothstep(.26,.51,s1.g+.14*(t.g-.4));
        float lip=1.-smoothstep(.004,.019,min(edge.x,edge.y)+.23*max(px.x,px.y));
        t.rgb=mix(t.rgb*(.92+.16*waxWear-.26*lip),vec3(.56,.46,.29),brass);
        t.a=mix(t.a,.72,brass);
        m.z=mix(.24+.24*waxWear,.29,brass);
        m.xy=mix(vec2(.5),m.xy,.38+.42*waxWear);
      }
#endif
#ifdef RICH
      float walked=smoothstep(.31,.46,textureLod(uAlb,vec3(vW.xz*.09+.4,4.),3.).g);      // the wax holds along the edges and is worn dull where people walk
      if(N.y>.9&&vW.y<.05){ wax=.66*(1.-walked); { float g=1.-normalize(uEye-vW).y; if(wax*(.07+.82*g*g*g)<.06) wax=0.; }      /* worn off or seen from above: nothing for post.js to do there */ m.z=mix(m.z*.8,m.z*1.05,walked); t.rgb*=mix(1.02,.90,walked); }
#endif
    }
    // Dried drag marks use dark red plaster decals in the city bake.
    if(vL==29. && N.y>.9 && tint.r<.32 && tint.r>2.*tint.g){
      float clot=texture(uAlb,vec3(vW.xz*vec2(6.,2.),7.)).g;
      if(clot<.26) discard;
      t.rgb*=vec3(1.54,1.06,.91)*(.55+1.35*clot);
      m.z=.67-.4*smoothstep(.23,.56,clot);
    }
    // A dried pool: brown where it is thin, still with a skin on it
    if(vL==29. && N.y>.9 && tint.r>=.32 && tint.r<.42 && tint.r>3.*tint.g){ float clot=texture(uAlb,vec3(vW.xz*.9,7.)).g; t.rgb*=vec3(.95,.85,.8)*(.35+1.1*clot); m.xy=mix(vec2(.5),m.xy,.3); m.z=.30+.35*smoothstep(.3,.55,clot); }
    // Paint above the chair rails weathers at the ceiling and along the kick line, inside the tower only: the mural across the street has no ceiling.
    if(vL==29. && abs(N.y)<.25 && (abs(vW.x)<22.6 && abs(vW.z)<9. || aloft(vW))){
      float h=vW.y-(vW.y>35.?36.2:0.), ceiling=vW.y>35.?2.62:3.28;
      if(h>=0. && h<ceiling){
        float wall=vW.x+vW.z;
#ifndef LOW
        // Roller stipple in the paint and a softer, polished band at hand height.
        vec2 plaster=vec2(wall,h);
        float closePaint=1.-smoothstep(2.,8.,dist);
        vec3 relief=texture(uNrm,vec3(plaster*2.75,29.)).xyz;
        float rub=1.-smoothstep(.04,.48,abs(h-1.16+.18*(s1.g-.4)));
        m.xy+=(relief.xy-.5)*closePaint*(.48-.26*rub);
        m.z=clamp(m.z+.09-.23*rub,.34,.93);
        t.rgb*=1.+closePaint*(relief.z-.6)*.17;
#endif
        // Damp that has crept in from the slab above and the floor below: wide soft tongues with the dark line where they dried. Read from a blurred level of the sheet: single stretched pixels look like hairs
        float upper=step(ceiling*.5,h), edge=min(h,ceiling-h), stain=0.;
        if(edge<.78){ float damp=smoothstep(.35,.47,textureLod(uAlb,vec3(wall*.071+upper*.37,.3+upper*.4,4.),4.).g), rag=textureLod(uAlb,vec3(wall*.33,h*.21,4.),3.).g, reach=(.05+.62*damp*damp)*(.5+rag*1.25)*mix(.55,1.,upper), tongue=edge/reach; stain=(1.-smoothstep(.45,1.,tongue))*(.38+.3*damp)+exp(-pow((tongue-.93)*6.,2.))*.30*damp; }
        t.rgb*=mix(vec3(1.),vec3(.57,.49,.40),stain);
        t.rgb*=.78+.22*smoothstep(0.,.18,edge);
#ifdef RICH
        // Forty years of paint on plaster: never quite flat, a dull sheen, knocked and rubbed where carts and shoulders pass
        vec2 pw=vec2(wall,h); float near=smoothstep(11.,3.,dist), belt=exp(-pow((h-1.12)*2.6,2.))+.8*exp(-h*3.2), lod=clamp(dist*.35,.6,4.);
        if(near>0.) m.xy+=(textureLod(uNrm,vec3(pw*.9,29.),lod).xy-.5)*.7*near;
        float mark=belt*smoothstep(.37,.50,textureLod(uAlb,vec3(pw*vec2(.19,.62)+.6,4.),1.6).g)*.32; t.rgb*=mix(vec3(1.),vec3(.70,.66,.60),mark); m.z=clamp(.50+(s1.g-.36)*.9+mark*.3,.32,.9);
#endif
        if(vW.y>35. && abs(vW.z)<1.16){
          float stripe=abs(h-2.24);
          t.rgb*=mix(vec3(.38,.52,.53),vec3(1.),smoothstep(.046,.055,stripe));
          t.rgb*=1.-.39*(1.-smoothstep(.006,.014,abs(stripe-.077)));
        }
      }
    }
#ifndef LOW
    // The fitness corner lies on rubber tiles two feet square: black crumb with grey and blue flecks, dust trodden into it, seams that have opened a little
    if(vL==24.&&N.y>.9&&vW.x>9.&&vW.x<21.8&&vW.z>.2&&vW.z<8.3&&vW.y<.03&&vW.y>-.1){
      vec2 g=vW.xz/.61, c=floor(g), e=abs(fract(g)-.5); float k=fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453), edge=max(e.x,e.y), px=fwidth(g.x)+fwidth(g.y), seam=smoothstep(.489-px*.5,.497,edge)*smoothstep(.35,.05,px); vec2 q=vW.xz*2.1+k*7.;
      float f1=texture(uAlb,vec3(q,30.)).g, f2=texture(uAlb,vec3(q.yx*1.37+.3,30.)).g, dust=smoothstep(.36,.50,textureLod(uAlb,vec3(vW.xz*.11+.7,4.),3.).g), grit=texture(uAlb,vec3(vW.xz*1.9,18.)).g;
      t.rgb=vec3(.40,.40,.41)*(.86+.24*k)*(.75+grit*.8); t.rgb=mix(t.rgb,vec3(.86,.88,.90),smoothstep(.66,.76,f1)*.5); t.rgb=mix(t.rgb,vec3(.40,.62,1.),smoothstep(.70,.77,f2)*.5);
      t.rgb=mix(t.rgb,vec3(.80,.78,.74),dust*.26*(.6+grit)); t.rgb*=1.-.7*seam; m=vec3(mix(vec2(.5),texture(uNrm,vec3(vW.xz*1.9,18.)).xy,.35),.62+.25*dust+.1*k); t.a=0.; }
#endif
    // Flatten the nap where feet wear a track down the corridor.
    if(vL==24. && abs(vW.y-36.2)<.035 && N.y>.9 && abs(vW.z)<1.05){
      float track=1.-smoothstep(.13,.68,abs(vW.z)+.22*(s1.g-.36));
      m.xy=mix(m.xy,vec2(.5),.32+.45*track);
      t.rgb*=mix(vec3(.76,.85,.86),vec3(1.16,1.07,.95),track);
    }
#else
    vec3 s1=texture(uAlb,vec3(vW.xz*.21+vW.y*vec2(.19,.16),7.)).rgb; t.rgb*=.72+s1.g*.78;
#endif
      // broad patches of wear, so no two repeats of a texture match
#ifndef LOW
    if(uFine>.5&&vL!=19.&&vL!=8.&&vL<30.5){ vec3 q=vec3(vUv*4.3+.37,vL==21.||vL==3.||vL==12.||vL==22.?2.:vL); if(vL==5.) q=vec3(vUv*vec2(2.1,15.)+.37,4.); float a0=textureLod(uAlb,q,9.).g, f=smoothstep(15.,2.,dist);
#if defined(CLOSE)&&!defined(LOW)
      f*=1.-.55*uHi;
#endif
 t.rgb*=1.+(texture(uAlb,q).g/a0-1.)*.45*f; m.xy+=(texture(uNrm,q).xy-.5)*.7*f; }      // a second, finer grain close up; what has a pattern (brick, block, siding, sheet metal) borrows it from concrete, or small bricks would show on the big ones; timber gets streaks along its grain, or every board would show five little ones
#endif
    
#ifdef ZENITH
    float snow=lies(vS);
#else
    float snow=vS;
#endif
    float ds=vL==19.?1.:smoothstep(.34,.6,snow*up*1.05+(snow>.02?(t.g-.42)*.35+(s1.g-.37)*1.3:0.)); if(ds>0.){ vec3 q=vec3(vW.xz*.23+vW.y*.11,19.); vec3 sn=texture(uAlb,q).rgb; float big=texture(uAlb,vec3(vW.xz*.043,19.)).g; t.rgb=mix(t.rgb*tint,sn*vec3(.86,.9,.95)*(.7+big*.36),ds); tint=vec3(1.);
#ifdef ZENITH
      float hh=vW.y+(vW.y<-2.5?4.:0.); bool heap=vL==19.&&hh<1.3&&(vW.z<-10.5&&vW.z>-27.||vW.z>30.&&hh>.028);
#else
      const bool heap=false;
#endif
 t.a*=1.-ds; m.z=mix(m.z,.82,ds);
#ifndef LOW
      m.xy=mix(m.xy,texture(uNrm,q).xy,ds); float dr=texture(uAlb,vec3(vW.xz*.11,19.)).g, ph=dot(vW.xz,vec2(3.4,1.9))+dr*21.+sin(vW.z*.9+vW.x*.35)*3.+sin(vW.x*1.7-vW.z*.6)*1.6, rf=ds*up*smoothstep(1.,.3,fwidth(ph)); rf*=smoothstep(.25,.6,texture(uAlb,vec3(vW.xz*.047+.3,19.)).g); if(heap) rf=0.; m.xy+=vec2(.86,.48)*cos(ph)*.05*rf; t.rgb*=mix(vec3(1.),vec3(.84,.88,.96)+(dr-.5)*.5,ds)*(1.+sin(ph)*.018*rf);      // wind has combed it
#ifdef ZENITH
      if(heap){      // what the plow threw up: old crust, coarse as sugar, grit and exhaust in it, worst at the foot and where it has melted back
#ifdef RICH
        vec3 w3=pow(abs(N),vec3(4.)); w3/=w3.x+w3.y+w3.z;
#define TRI(k,l) (texture(uAlb,vec3(vW.zy*k,l)).g*w3.x+texture(uAlb,vec3(vW.xz*k,l)).g*w3.y+texture(uAlb,vec3(vW.xy*k,l)).g*w3.z)
        float a1=TRI(.62,18.), a2=TRI(.33,7.), a3=TRI(.9,28.);
#else
        float a1=texture(uAlb,vec3(vW.xz*.62+vW.y*.4,18.)).g, a2=s1.g, a3=.3;
#endif
        float fall=smoothstep(14.,3.,dist), dirt=clamp(smoothstep(.40,.0,hh+(a2-.36)*1.5)*.9+smoothstep(.15,.8,1.-N.y)*.2,0.,1.), grit=smoothstep(.30,.46,a1);
        t.rgb=vec3(.70,.735,.79)*(.72+a2*.45+(a3-.3)*.55*fall); t.rgb=mix(t.rgb,vec3(.25,.23,.21)*(.45+a1*1.8),dirt*(.42+.5*grit)); m.z=mix(.78,.5,dirt*.6); m.xy=vec2(.5)+(texture(uNrm,vec3(vW.xz*.62+vW.y*.4,28.)).xy-.5)*1.3*fall; }
#endif
#endif
    } }      // snow lies on what faces up, in the low places first
  else if(flag<1.5){ t=vec4(vec3(.62+t.g*.3),0.); m.z=.07+t.g*.1; m.xy=mix(vec2(.5),m.xy,.4);      // ice, and window glass with the dark behind it
#ifdef ZENITH
    if(vL==11.) salted(t,m,tint,N);
#endif
  }
#elif !defined(SKIN)&&!defined(GUN)&&!defined(GROUND)
  if(flag<2.5){ float up=smoothstep(.45,.9,N.y), h=max(vW.y,0.);
#ifdef LOW
    float ds=(1.-up)*smoothstep(.34,.02,h+(t.g-.35)*.5)*.7; t.rgb=mix(t.rgb,vec3(.68,.55,.41),ds);
#else
    vec3 k=texture(uMask,(vW.xz-vec2(-23.,-28.))/vec2(62.,56.)).rgb, s1=texture(uAlb,vec3(vW.xz*.23+vW.y*vec2(.21,.17),7.)).rgb; float on=step(h,.1)*up, room=step(abs(vW.x),7.8)*step(abs(vW.z-14.),5.8)*step(h,3.2);
    t.rgb*=mix(.74+s1.g*.85,1.,room*.4);      // broad patches of wear, so no two repeats of a texture match
    float n1=(s1.g-.3)*1.6+(t.g-.36)*.7, ds=mix((1.-up)*smoothstep(.62,.04,h*(1.5+room*3.)+n1*.55)*.85, mix(smoothstep(.28,.75,.42+n1)*.62*(1.-room*.8), smoothstep(.3,.72,k.g+(.4-t.g)*.8),on), up)*(vL>13.5?.35:1.);      // sand banks up against walls and settles on ledges
    t.rgb=mix(t.rgb*(1.-k.b*on*.45),vec3(.72,.585,.44)*(.8+s1.g*.55),ds); m.xy=mix(m.xy,vec2(.5),ds*.7); m.z=mix(m.z,.96,ds)-k.b*on*.25; t.a*=1.-ds; ao*=mix(1.,k.r,on)*(1.-.42*exp(-h*7.)*(1.-up));
    if(uFine>.5&&(vL<4.5||vL==7.||vL==21.)){ vec3 q=vec3(vUv*(vL==2.?6.3:4.1)+.37,vL); float a0=textureLod(uAlb,q,9.).g, f=smoothstep(vL==2.?48.:17.,3.,dist);
#ifdef CLOSE
      f*=1.-.55*uHi;
#endif
 t.rgb*=1.+(texture(uAlb,q).g/a0-1.)*.5*f*(1.-ds); m.xy+=(texture(uNrm,q).xy-.5)*.75*f; }      // a second, finer grain close up
    if(vL==2.||vL==21.){ float side=1.-smoothstep(.55,.9,abs(N.y)), warp=textureLod(uAlb,vec3(vW.xz*.019,2.),5.5).g, h=vW.y+warp*2.6+vW.x*.035, a=fwidth(h);
      float b=sin(h*2.1)*.5+sin(h*5.3+1.7)*.3*smoothstep(.9,.25,a)+sin(h*12.7+.4)*.22*smoothstep(.4,.1,a), cut=smoothstep(.16,.02,abs(fract(h*.47+warp*.6)-.5))*smoothstep(.6,.15,a);
      float tl=dot(tint,vec3(.3,.59,.11)); tint=mix(tint,vec3(tl)*vec3(1.16,.96,.8),.45*side); vec3 big=mix(texture(uAlb,vec3(vW.xy*.11,21.)).rgb,texture(uAlb,vec3(vW.zy*.11+.5,21.)).rgb,smoothstep(.3,.7,abs(N.x)/(abs(N.x)+abs(N.z)+1e-3))); t.rgb*=mix(vec3(1.),mix(vec3(.66,.55,.52),vec3(1.28,1.17,1.02),smoothstep(-.5,.55,b))*(.62+big.g*.95)*(1.-.4*cut),side*(1.-ds)); m.y+=cos(h*5.3+1.7)*.1*side*smoothstep(.9,.25,a); }      // the rock was laid down in beds, and cut back unevenly
    else if(vL==13.){ vec2 q=vec2(vW.x+vW.z*.6,vW.y+vW.z*.35); float g1=texture(uAlb,vec3(q*1.9,1.)).g, g2=texture(uAlb,vec3(q*.55,4.)).g, pit=texture(uAlb,vec3(q*2.7,21.)).g, crk=smoothstep(.24,.1,g1)*smoothstep(.42,.62,g2), low=smoothstep(1.1,.0,h);
      tint=mix(tint,vec3(dot(tint,vec3(.3,.59,.11))),.5); t.rgb*=(.4+g2*1.15)*(.6+pit*1.02)*(1.-.45*crk); m.xy+=(texture(uNrm,vec3(q*2.7,21.)).xy-.5)*1.1+(texture(uNrm,vec3(q*.9,4.)).xy-.5)*.6; tint*=mix(vec3(.9,.89,.86),vec3(.66,.52,.37),clamp((1.-up)*.35+low*.8+(.45-g2)*1.3,0.,1.)); m.z=mix(m.z,.8,up); }      // old bone: bleached on top, pitted, split here and there, stained from the ground up
    else if(vL==12.){ vec2 q=vec2(vW.x+vW.z,vW.y); float g1=texture(uAlb,vec3(q*2.3,21.)).g, g2=texture(uAlb,vec3(q*.7,4.)).g, scab=smoothstep(.62,.84,(1.-g2)*.75+smoothstep(.7,.0,h)*.6+(g1-.4)*.5);
      float l=dot(tint,vec3(.3,.59,.11)); tint=mix(tint,vec3(l)*vec3(.92,1.02,.94),.34)*.84; t.rgb*=.66+g1*.85; t.rgb=mix(t.rgb,vec3(.46,.36,.25)*(.55+g1),scab*.75); m.z=mix(m.z,.95,scab); }      // a plant that has lived: dusty skin, brown scars, corked at the foot
    else if(vL==8.){ vec3 weave=texture(uAlb,vec3(vUv*7.3,8.)).rgb; float g1=texture(uAlb,vec3(vW.xz*1.3+vW.y*vec2(.9,.7),4.)).g, l=dot(tint,vec3(.3,.59,.11));
      tint=mix(tint,vec3(l)*vec3(1.05,1.,.9),.34)*.86; t.rgb*=(.55+weave.g*.95)*(.6+g1*.8); m.z=.95; }      // cloth that has hung in the sun for years
#endif
  }
#endif
  float metal=t.a, rough=clamp(m.z,.05,1.), wet=0.; if(vL==9.) rough=.5+rough*.5;
#if defined(ZENITH)&&defined(RICH)&&!defined(SKIN)&&!defined(GUN)
  wet=wax;      // the waxed floor of the lobby mirrors the room, faintly and only at a low angle (post.js)
#endif

#if defined(SCHOOL)&&!defined(SKIN)&&!defined(GUN)&&!defined(LOW)
  if(flag<.5&&(vL==7.||vL==18.)&&N.y>.9){ float g1=texture(uAlb,vec3(vW.xz*.057+vW.y*.13,19.)).g, g2=texture(uAlb,vec3(vW.xz*.021+.4,7.)).g, g3=texture(uAlb,vec3(vW.xz*.31,2.)).g; float low=(g1-.6)*1.3+(g2-.37)*2.4+(g3-.4)*.22+(.4-t.g)*.16+.5, dry=1.-smoothstep(.05,.3,vS);
#ifdef ZENITH
    dry=1.-smoothstep(.05,.3,lies(vS));
    // Water stands along the kerbs, and round every puddle the asphalt is damp: darker, and duller the further out
    if(vL==18.&&vW.y>-.2&&vW.y<.05){ float d=min(abs(vW.z+12.45),abs(vW.z+24.95)); low+=.30*smoothstep(1.3,.05,d+(g1-.6)*1.1); }
    if(vL==18.) low-=(g3-.4)*.14+(.4-t.g)*.10+.02;      // on the road a puddle has a calm outline, not a frayed one
    float damp=smoothstep(.30,.80,low)*dry; t.rgb*=1.-.34*damp; rough=mix(rough,.40,damp*.75); wet=smoothstep(.70,.88,low)*dry; t.rgb*=1.-.22*wet;
#else
    wet=smoothstep(.7,.85,low)*dry; t.rgb*=1.-.42*wet;
#endif
    rough=mix(rough,.09,wet); m.xy=mix(m.xy,vec2(.5),wet*.88); }      // melted snow has run in and frozen black in the low places
#endif
#ifdef SKIN
  
#if defined(SCHOOL) && !defined(ZENITH)
  if(flag==4.) tint=mix(vec3(dot(tint,vec3(.3,.59,.11))),tint,.45)*.8;      // hats, ties and brass have faded with the rest
#endif
  float glow=0.; vec3 c0=mix(vC0.rgb,vC1.rgb,smoothstep(.2,.8,tint.r)); c0=mix(c0,vC2.rgb,smoothstep(.25,.75,tint.b)*(1.-tint.r)); tint=flag==4.?tint:vL==13.?vec3(tint.g)*mix(vec3(.55,.5,.45),vec3(1.05),tint.r):vL==17.?vec3(1.):c0*tint.g;
  if(flag==1.){ float e=min(abs(fract(vUv.x)-.875),abs(fract(vUv.x)-.625))+max(0.,abs(abs(vUv.y)-.5)-.12)*.25; glow=vC1.a*mix(.03,.55+.45*smoothstep(.12,.05,e),smoothstep(.016,.034,e)); } if(flag==2.) tint=vC3.rgb*1.25;
#ifdef ZENITH
  // Keep pigment in the recesses. Frost settles on upward seams, not every fold.
  if(flag<.5 || flag==4. || flag==2.){
    float grain=texture(uAlb,vec3(vUv*1.7+.12,7.)).g;
    float dust=smoothstep(.52,1.,N.y)*smoothstep(.23,.6,grain);
    if(vL==13.){
      tint*=mix(vec3(.56,.47,.42),vec3(.94,.95,.94),smoothstep(.1,.91,vTint.g));
      t.rgb*=.81+grain*.51; rough=.64+.2*grain; metal=0.;
    } else if(vL==8. || vL==9.){
      float leather=step(8.5,vL);
      rough=mix(.89,.48,leather)+.1*grain;
      metal=0.; tint*=.91+.29*grain;
      if(flag==2.) tint=mix(vec3(.28),tint,.62);
#ifndef LOW
      vec2 thread=vUv*112.;
      float nearThread=1.-smoothstep(.15,.65,max(fwidth(thread.x),fwidth(thread.y)));
      t.rgb*=1.+.13*nearThread*sin(thread.x*6.283)*sin(thread.y*6.283);
#endif
    }
    t.rgb=mix(t.rgb*tint,vec3(.48,.54,.6),dust*.23); tint=vec3(1.);
  }
#elif defined(SCHOOL)
  if(vL==13.&&flag<.5){ float g0=texture(uAlb,vec3(vUv*2.3+.3,19.)).g, g1=texture(uAlb,vec3(vUv*.9+.1,7.)).g, fr=max(smoothstep(.25,.95,N.y*.62+(g0-.6)*1.5+(g1-.37)*1.6+.1)*.8,smoothstep(.42,.2,t.g)*.35); tint*=vec3(.8,.9,1.)*(.62+g1*.55); t.rgb=mix(t.rgb*tint,vec3(.5,.58,.66)*(.55+g0*.6),fr*.72); tint=vec3(1.); rough=mix(rough,.78,fr); }
  else if(flag<.5||flag==4.&&(vL==8.||vL==9.)){ float g=(textureLod(uAlb,vec3(vUv*.31+.1,8.),4.).g-.5)*3., fr=smoothstep(.55,1.2,N.y+g); t.rgb=mix(t.rgb*tint*(.88+g*.35),vec3(.42,.49,.56),fr*.5); tint=vec3(1.); rough=mix(rough,.86,fr); }      // weeks in the snow: bone gone grey, hoarfrost on shoulders and skulls and in every hollow
#endif
  // The elder ice dragon. 5: clear ice, dark inside, frosted where it grows out of the hide. 6: wing skin, veined, rimed at the hem. 7: hide, with frost settled on what faces up
  float rime=0.; if(flag>4.5){ vec3 k0=texture(uAlb,vec3(vUv*.43+.2,1.)).rgb; float k1=texture(uAlb,vec3(vUv*1.7,0.)).g, tip=vTint.g; metal=0.;
    if(flag==5.){ float k2=texture(uAlb,vec3(vUv*1.15+.4,2.)).g, vein=smoothstep(.3,.12,k0.g); rime=clamp(smoothstep(.5,.0,tip+(k1-.4)*.9)*.5+smoothstep(.55,.8,k2)*.08,0.,.6); t=vec4(vec3(.55+k2*.9),0.); tint=mix(mix(vC2.rgb*.8,vec3(.12,.36,.52),smoothstep(.1,1.,tip)),vec3(.66,.73,.79),max(rime,vein*.4)); rough=mix(.05+k1*.22,.62,rime); m.xy=mix(vec2(.5),m.xy,.55)+(vec2(k2,k0.g)-.4)*.22; }
    else if(flag==6.){ float h=smoothstep(.62,.86,vTint.r); rime=h*smoothstep(.3,.62,k0.g+h*.2)*.5; t.rgb=vec3(.35+t.g*1.5); tint=mix(mix(vC0.rgb*1.1,vC2.rgb,.35),vec3(.55,.64,.72),rime); rough=mix(.62,.8,rime); t.rgb*=.78; }
    else { float nose=clamp(vTint.r-1.,0.,1.); if(nose>0.){ nose*=.8; tint=mix(tint,mix(vC0.rgb,vC1.rgb,.12)*vTint.g,nose); t.rgb=mix(t.rgb,vec3(.5),nose); m.xy=mix(m.xy,vec2(.5),nose); m.z=mix(m.z,1.,nose); k0.g=mix(k0.g,.38,nose); } rime=smoothstep(.3,1.,N.y*.75+(k0.g-.38)*1.3+(t.g-.4)*1.1)*.55; rime*=1.-nose*.6; tint=mix(tint,vec3(.56,.66,.76)*(.6+t.g),rime); rough=mix(mix(rough*.72,.75,rime),.82,nose); t.rgb*=1.-nose*.35*k1; } }
  if(vC2.a<0. && hash(floor(vUv*84.))< -vC2.a)discard;
  if(vC2.a>0.){ float d=texture(uAlb,vec3(vec2(vPh,vPh*.63)*.35,0.)).g*1.6+hash(floor(vUv*60.))*.15; if(d<vC2.a) discard; glow+=(1.-smoothstep(0.,.1,d-vC2.a))*2.; }
#endif
#if defined(GUN)&&defined(TINTED)
  if(flag<.5){ vec2 q=vUv*26.; float fw=fwidth(q.x)+fwidth(q.y), weave=sin(q.x*6.2832)*sin(q.y*6.2832)*smoothstep(.6,.15,fw), g1=texture(uAlb,vec3(vUv*.8+.4,7.)).g;
    tint*=(vL==10.?vec3(.4,.41,.43):vec3(.46,.47,.50))*(1.+weave*.1)*(.72+g1*.75); metal=0.; rough=vL==10.?.5:.86; m.xy+=vec2(cos(q.x*6.2832),cos(q.y*6.2832))*.035*smoothstep(.6,.15,fw); }
  else if(flag<2.5){ float g1=texture(uAlb,vec3(vUv*1.9+.2,7.)).g; tint=mix(vec3(dot(tint,vec3(.3,.59,.11))),tint,.78)*(.34+g1*.52); metal=0.; rough=.9; }      // the player's colour, dyed into cloth that has been worn hard
#endif
  vec3 alb=t.rgb*tint; alb*=alb; float worn=0., mirror=vL==14.||vL==17.?1.:.3;      // only the pistol's slide and the blade are polished enough to flash
#if defined(GUN)&&!defined(TINTED)
  float g0=texture(uAlb,vec3(vUv*2.7+.2,7.)).g, hard=1., bump=0., edge=length(fwidth(N))/(length(fwidth(vW))+1e-6); bool own=vL==11.||vL==9.||vL==5.||vL==13.;
  if(own){      // the finish is worked out from where on the gun a spot lies, so it never stretches, repeats or shows a seam
    float px=length(fwidth(vO)), big=n3(vO*vec3(46.,46.,30.)), mid=n3(vO*210.+7.), fine=mix(.5,n3(vO*1700.),smoothstep(.0009,.0002,px)), tl=vTint.r, warm=vTint.r-vTint.b, nick=smoothstep(.52,.74,texture(uAlb,vec3(vUv*1.3+.17,11.)).g)*smoothstep(.45,.7,big); vec3 c2=vTint.rgb*vTint.rgb; m.xy=vec2(.5); g0=.1+.32*big+.24*mid;
    if(vL==11.){
      if(warm>.9&&vTint.g<.5*tl){ alb=c2*.075; metal=0.; rough=.5; }      // paint
      else if(warm>.25){ alb=c2*.22; metal=1.; rough=.34; float old=smoothstep(.85,.4,ao+(big-.5)*.4); metal=.86; alb=mix(alb,alb*vec3(.3,.36,.4),old*.45); rough+=old*.3; }      // brass and bronze, gone dark where no hand reaches
      else if(tl<.25){ alb=vec3(.006); metal=0.; rough=.9; hard=0.; }      // openings and seams
      else if(tl<.66){ alb=vec3(.068,.069,.072)*(tl*2.); metal=.55; rough=.42; }      // blacked
      else if(tl<1.2){ alb=vec3(.165,.166,.172)*tl; metal=.8; rough=.36; }      // gunmetal
      else { alb=c2*.17; metal=1.; rough=.27; }      // bare
      if(tl>.25&&warm<.25){ float smear=n3(vec3(vO.x*30.,vO.y*30.,vO.z*13.)+3.); rough+=(smear-.5)*.34; alb*=.86+.28*smear; } alb*=.66+.5*big+.28*mid+(fine-.5)*.34; rough+=(mid-.5)*.16+(big-.5)*.14+(fine-.5)*.12; bump=fine*.000022+mid*.00004; if(hard>0.) { alb=mix(alb,vec3(.3),nick*.3*metal); rough=mix(rough,.3,nick*.5); }
    } else if(vL==9.){ alb=c2*.046*(.72+.4*big+.2*mid); metal=0.; rough=.62+(big-.5)*.2; hard=0.; bump=fine*.00011; alb*=.82+.36*fine; }      // moulded polymer, finely stippled
    else if(vL==5.){ vec3 q=vO+vec3(.031,.047,0.); q.xy+=(n3(vO*vec3(34.,34.,9.))-.5)*.011; float rg=length(q.xy*vec2(1.,.82))*1000., band=.5+.5*sin(rg*.72+big*4.+mid*1.4), pore=smoothstep(.5,.85,n3(vO*vec3(1500.,1500.,48.)))*smoothstep(.0012,.0003,px), f=clamp(band*.62+n3(vO*vec3(420.,420.,14.))*.6-.12,0.,1.);
      alb=mix(vec3(.040,.0165,.0075),vec3(.235,.098,.038),f*f*.75+f*.25)*(.7+.55*big)*(1.-.5*pore)*(vTint.r/1.3); metal=0.; rough=.4+pore*.25+(mid-.5)*.16; hard=0.; bump=-pore*.00005; }      // oiled walnut: rings cut along the grain, open pores
    else { float cr=smoothstep(.5,.3,t.g); alb=c2*vec3(.36,.30,.21)*(.5+.62*big+.2*mid)*mix(.5,1.,ao)*(1.-.75*cr); metal=0.; rough=.46+.2*mid; hard=0.; bump=mid*.00016-cr*.0002; }      // old bone, handled smooth
    alb*=.55+.45*ao; t=vec4(vec3(.3+.2*big+(fine-.5)*.1),metal);
    worn=hard*smoothstep(90.,520.,edge)*smoothstep(.34,.66,big*.62+mid*.5+(fine-.5)*.5); vec3 bare=warm>.25?c2*.2+.02:vec3(.36,.355,.345); alb=mix(alb,bare,worn*.72); metal=mix(metal,1.,worn); rough=mix(rough,.27,worn*.7); if(hard<.5) alb*=1.+.5*smoothstep(130.,700.,edge)*smoothstep(.35,.65,mid*.5+big*.5);
    mirror=vL==11.?.55:.3; rough=clamp(rough,.12,1.);
  } else {
    alb*=.72+g0*.75; rough=clamp(rough+(.4-g0)*.35,.08,1.);      // thumb marks and old oil
    worn=smoothstep(90.,520.,edge)*smoothstep(.12,.42,g0); alb=mix(alb,vec3(.3,.31,.33),worn*.55); metal=mix(metal,.9,worn*.8); rough=mix(rough,.26,worn*.7);      // handling has polished the finish off the edges
  }
#endif
#ifdef CAMO
  float paintMask=step(vTint.b*1.12,vTint.r)*step(.2,vTint.r);
  // Keep the dipped finish continuous around the receiver and off the optic.
  vec2 panelUV=vec2(vReceiver.z+vReceiver.x*.64,vReceiver.y+vReceiver.x*.82);
  vec2 grid=floor(panelUV*154.)/154.;
  vec2 printUV=uFinish>1.5 && uFinish<2.5 ? grid : panelUV;
  float field=texture(uAlb,vec3(printUV*3.8,7.)).g;
  float grainC=texture(uAlb,vec3(printUV*13.5,4.)).g;
  float pattern=field*.7+grainC*.3;
  // Superior's lacquer follows the steel in three dimensions, including
  // the narrow return faces where planar prints used to smear.
  if(uFinish>2.5)pattern=.66*n3(vReceiver*32.)+.34*n3(vReceiver*112.);
  vec3 baseC=vec3(.31,.215,.112);
  if(uFinish>.5){
    vec3 darkC=uFinish<1.5 ? vec3(.026,.042,.019) : vec3(.033,.044,.053);
    vec3 midC=uFinish<1.5 ? vec3(.097,.135,.051) : vec3(.116,.145,.151);
    vec3 paleC=uFinish<1.5 ? vec3(.225,.2,.111) : vec3(.32,.344,.32);
    baseC=mix(darkC,midC,smoothstep(.321,.334,pattern));
    baseC=mix(baseC,paleC,smoothstep(.43,.447,pattern));
    if(uFinish>2.5) baseC=mix(vec3(.023,.048,.068),vec3(.2,.34,.4),smoothstep(.35,.46,pattern));
  }
  alb=mix(alb,baseC*(.73+.6*grainC),paintMask*.91);
  metal=mix(metal,uFinish>2.5?.77:.23,paintMask);
  rough=mix(rough,uFinish>2.5?.22+.085*grainC:.38+.18*field,paintMask);
#endif
#if defined(WEAPON) && defined(ZENITH)
  float temper=step(.01,uForge.z);
#ifdef CAMO
  temper=0.;
#endif
#ifdef ROTARY
  if (vL==11.) { metal=.88; rough=.32+.21*texture(uAlb,vec3(vUv*1.7,11.)).r; }
#endif
  float line=abs(fract(vO.z*84.+.15*sin(vO.y*160.))-.5);
  float etch=(1.-smoothstep(.018,.05+fwidth(line),line))*smoothstep(.65,.95,sin(vO.z*28.));
  float grain=texture(uAlb,vec3(vUv*3.,11.)).g;
  alb=mix(alb,mix(vec3(.022,.034,.053),vec3(.111,.079,.065),grain)*(.72+.52*worn),temper);
  rough=mix(rough,.29+.23*grain,temper);
  metal=mix(metal,.88,temper);
#endif
  vec3 s=vec3(m.xy*2.-1.,0.); s.z=sqrt(max(0.05,1.-dot(s.xy,s.xy)));
  vec3 dp1=dFdx(vW),dp2=dFdy(vW); vec2 d1=dFdx(vUv),d2=dFdy(vUv); d1.y=-d1.y; d2.y=-d2.y; vec3 a2=cross(dp2,N),a1=cross(N,dp1); vec3 T=a2*d1.x+a1*d2.x,B=a2*d1.y+a1*d2.y; float iv=inversesqrt(max(1e-20,max(dot(T,T),dot(B,B))));
  vec3 n=normalize(T*iv*s.x+B*iv*s.y+N*s.z);
#if defined(GUN)&&!defined(TINTED)&&!defined(LOW)
  if(own){ vec3 r1=cross(dp2,N),r2=cross(N,dp1); float dt=dot(dp1,r1); vec3 gb=sign(dt)*(dFdx(bump)*r1+dFdy(bump)*r2); n=normalize(abs(dt)*N-clamp(gb,-abs(dt)*.5,abs(dt)*.5)); }      // the same grain, felt by the light
#endif
#ifdef GUN
  vec3 wp=(uG2W*vec4(vW,1.)).xyz; mat3 gr=mat3(uG2W); vec3 nw=gr*n,Vw=gr*V,Nw=gr*N;
#else
  vec3 wp=vW,nw=n,Vw=V,Nw=N;
#endif
  vec3 vq=wp+Nw*.22; ${__ZENITH__ ? 'if(vq.y>FOLD.x) vq.y-=FOLD.y; else vq.y=min(vq.y,FOLD.z);' : ''} vq=(vq-uVo.xzy)*uVs.xzy; vec3 L0=texture(uVol,vq.xzy).rgb; L0*=L0*5.;
#ifdef SCHOOL
  L0*=1.+.07*sin(uT*8.3+wp.x*.4)*sin(uT*5.1+wp.z*.5)*clamp((L0.r-L0.b)*3.,0.,1.); L0+=vec3(.016,.02,.027);      // flames are never quite still
#else
  L0+=vec3(.05,.045,.045);
#endif
#ifndef LOW
  vec3 lq=wp-uLamp.xyz; L0*=1.+uLamp.w/(1.+dot(lq,lq)*.05);
#endif
#ifdef ZENITH
  if((wp.z< -30.&&wp.z> -69.&&wp.x> -28.&&wp.x<19.&&wp.y<4.1)||(wp.x>50.4&&wp.x<96.&&wp.z> -7.6&&wp.z<9.6&&wp.y<7.8)) L0=vec3(.38,.355,.31);
#endif
  float lum=dot(L0,vec3(.34));
#if defined(ZENITH)&&defined(GUN)
  L0=mix(vec3(lum),L0,.6);      // one point of the coarse grid lights the whole gun: a red lamp near it must not dye steel and gloves pink
#endif
#ifdef LOW
  vec3 amb=L0*(.9+.25*nw.y);
#else
  vec3 D=texture(uDir,vq.xzy).rgb*2.-1.; vec3 amb=L0*max(.22,1.+1.75*dot(D,nw));
#endif
  float ndl=dot(nw,uSun), gn=dot(Nw,uSun), sh=0.;
  if(ndl>0.&&gn>-.1){ vec3 q=wp+Nw*(.05+.05*(1.-max(gn,0.))); vec3 c=(uShM*vec4(q,1.)).xyz*.5+.5;
#ifdef LOW
    sh=texture(uSh,c);
#else
    float an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283; vec2 o=vec2(cos(an),sin(an))*.0007; sh=(texture(uSh,c+vec3(o,0.))+texture(uSh,c-vec3(o,0.))+texture(uSh,c+vec3(-o.y,o.x,0.)*.6)+texture(uSh,c+vec3(o.y,-o.x,0.)*.6))*.25;
    vec3 e=(uShDM*vec4(q,1.)).xyz*.5+.5; if(sh>0.&&all(greaterThan(e.xy,vec2(.01)))&&all(lessThan(e,vec3(.99)))) sh*=texture(uShD,e);
#endif
#if defined(ZENITH)&&!defined(GUN)
    // The last light is a wide band of sky, not a point: the tower's shadow melts away, the further off the wider. The map can only cut it sharp, so next to its edge the light fades out to meet it.
    // Seen from the light the tower is a plain block: 24.1 m to either side, 44 m high. HU: across the light, HV: against it
    if(sh>0.&&wp.y<30.&&(abs(wp.x)>27.||wp.z<-6.)){ const vec2 HV=vec2(-.6847,.7288), HU=vec2(.7288,.6847); float x=dot(wp.xz,HU), away=(x<0.?10.:-10.)-dot(wp.xz,HV); if(away>0.){ float w=1./(away*.36+.05); sh*=max(smoothstep(0.,1.,(abs(x)-24.1)*w),smoothstep(0.,1.,(wp.y+away*.464-44.)*w)); } }
#endif
    sh*=ndl*smoothstep(-.1,.12,gn);
  }
  vec3 sun=uSunC*sh; amb*=ao*1.25;
#ifdef LM
  if(vLm.x>0.){ vec3 lm=texture(uLm,vLm).rgb; lm*=lm*lm*5.;      // the sheet of baked light: what truly falls on this spot. Bumps are turned toward where it comes from
#ifdef LOW
    amb=lm;
#else
    amb=lm*clamp(max(.25,1.+1.6*dot(D,nw))/max(.25,1.+1.6*dot(D,Nw)),.45,1.9)*mix(1.,ao,.3); L0=mix(L0,lm,.35);
#endif
#ifdef ZENITH
    // Cool spill from the collapsed ceiling, kept inside the hall.
    if(wp.y>36.18 && wp.y<38.84 && abs(wp.z)<1.11){
      vec3 offset=wp-vec3(9.9,38.65,0.);
      float pool=1./(1.+dot(offset,offset)*.36);
      amb+=vec3(.09,.155,.225)*pool*ao*(.82+.18*nw.y);
    }
#endif
    amb+=vec3(.036,.046,.058)*(.8+.2*nw.y)*mix(.6,1.,ao)*(1.-smoothstep(.0,.11,dot(amb,vec3(.34))));      // eyes used to the dark: no corner sinks to black
  }
#endif
#if defined(GUN)&&!defined(LOW)
  vec3 Lg=max(L0,(L0+.004)/(lum+.004)*.2/uExp);      // what is held catches the room's main light on its edges, however dark the corner
  vec3 kd=normalize(D+gr*vec3(-.35,.75,.35)); vec3 gh=normalize(Vw+kd); float gs=max(dot(nw,gh),0.), gd=gs*gs*(rough*rough*rough*rough-1.)+1.; vec3 glint=Lg*(min(rough*rough*rough*rough/(gd*gd),7.)*mix(vec3(.04),clamp(alb*2.6+.05,0.,.6),metal)*mix(.45,1.3,worn)*mirror*(.25+t.g*2.2)+pow(1.-max(dot(nw,Vw),0.),5.)*.16)*ao;
#endif
  vec3 fl=uFlash.xyz-wp; float fd=dot(fl,fl); vec3 pt=uFlash.w>0.?vec3(1.,.62,.28)*uFlash.w*max(0.,dot(nw,normalize(fl)))/(fd+.6):vec3(0.);
  vec3 F0=mix(vec3(.04),alb,metal), dif=alb*(1.-metal); vec3 H=normalize(Vw+uSun); float nv=max(dot(nw,Vw),.02), nh=max(dot(nw,H),0.), al=rough*rough, a2q=al*al, dn=nh*nh*(a2q-1.)+1.;
  vec3 F=F0+(1.-F0)*pow(1.-max(dot(H,Vw),0.),5.); float spec=a2q/(dn*dn)*.25/max(.1,mix(nv,1.,al)*mix(max(ndl,.05),1.,al)); 
  vec3 R=reflect(-Vw,nw); vec3 Fe=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.); vec3 room=L0*1.1;
#if defined(GUN)&&!defined(LOW)
#ifdef ZENITH
  // steel shows the room it is in: the baked light a step and a half away, where the reflection looks, so a yellow wall or a red lamp slides over the gun as you turn
  { vec3 far_=vec3(0.); for(int i=0;i<2;i++){ vec3 rq=wp+R*(i==0?.9:2.1); if(rq.y>FOLD.x) rq.y-=FOLD.y; else rq.y=min(rq.y,FOLD.z); far_+=texture(uVol,((rq-uVo.xzy)*uVs.xzy).xzy).rgb*2.5; } room=mix(room,max(mix(vec3(dot(far_,vec3(.34))),far_,.65),L0*.3)*1.15,.8); }
#endif
  room*=max(.1,1.+1.2*dot(D,R))*(.2+.7*smoothstep(-.4,.7,R.y));      // held guns mirror the room: bright where its light comes from, dark toward the floor
  if(metal>.4){ vec3 Q=normalize(R+gr*(vW*vec3(3.,5.,3.4)+vec3(0.,.25,1.1))); float ew=.04+rough*.4, az=atan(Q.z,Q.x);      // polished steel shows shapes that slide along it as it moves: lit wall, dark gaps, a dim ceiling
    float band=smoothstep(ew,-ew*.4,abs(Q.y-.30)-.10)*(.35+.65*smoothstep(-ew*3.,ew*3.,sin(az*3.+.9))), low=smoothstep(ew,-ew,abs(Q.y+.16)-.03)*.35; room*=.42+4.2*band*mirror+low; }
#endif
  float ins=.35+.4*rough;
#ifdef GUN
  ins=mix(ins,.97,smoothstep(1.5,2.3,uExp)); Fe=mix(F0,Fe,.45);      // eyes opened wide means we are indoors: no sky to mirror
#endif
#if defined(ZENITH)&&!defined(GUN)&&!defined(SKIN)
  // Under a roof there is no sky to mirror
  bool roofed=abs(wp.x)<21.95&&abs(wp.z)<8.35&&wp.y<3.7||aloft(wp)||wp.y<-4.45; if(roofed) ins=1.;
#ifndef LOW
  if(roofed) room*=max(.25,1.+1.2*dot(D,R));
#ifdef RICH
  // Steel and brass show the room they are in: the baked light where the reflected ray goes, under the ceiling, instead of the light on the spot itself
  if(roofed&&metal>.3&&rough<.75){ float top_=wp.y>30.?38.7:wp.y>-.2?3.1:99., run_=min(R.y>.02?(top_-wp.y)/R.y:9.,2.6); vec3 rq=wp+Nw*.15+R*run_; if(rq.y>FOLD.x) rq.y-=FOLD.y; else rq.y=min(rq.y,FOLD.z); vec3 far_=texture(uVol,((rq-uVo.xzy)*uVs.xzy).xzy).rgb; room=mix(room,max(far_*5.,L0*.35)*.95,smoothstep(.75,.55,rough)); }
#endif
#endif
#endif
  vec3 env=mix(skyC(R,rough*8.),room,ins)*min(1.6,lum*2.6)*(R.y<0.?mix(1.,.35,min(1.,-R.y*2.)):1.);
#if defined(ZENITH)&&defined(RICH)&&!defined(GUN)&&!defined(SKIN)
  // A car mirrors the street it stands in: the ray is followed to the housefronts on both sides, dark walls with some windows lit, and only above them the sky
  if(flag==1.&&vL==11.&&(abs(wp.x)>22.6||abs(wp.z)>9.)&&wp.y<2.4){
    vec3 Rs=reflect(-Vw,normalize(mix(Nw,nw,.12)));      // lacquer and glass are smooth, whatever dust lies on them
    env=across(wp,Rs,rough,lum,env); env*=.55+.45*ao; }
#endif
#if defined(ZENITH)&&!defined(GUN)&&!defined(SKIN)
  bool mirror_=flag==1.&&vL==11.&&vTint.r<.3&&vTint.b>.34&&wp.x>11.&&wp.x<17.3&&abs(wp.z+1.5)<.2&&abs(N.z)>.9;
#endif
  vec3 c=dif*(sun+amb+pt)+F*min(spec,12.)*sun+Fe*env*clamp(pow(nv+ao,exp2(-16.*rough-1.))-1.+ao,0.,1.)*(1.-rough*.45)+F0*pt*.6;
#if defined(ZENITH)&&defined(LOW)&&!defined(GUN)&&!defined(SKIN)
  if(mirror_) c=L0*vec3(.27,.23,.22);      // a small phone: the tone of the room, without the ray
#endif
#if defined(ZENITH)&&defined(RICH)&&!defined(GUN)&&!defined(SKIN)
  if(flag==1.&&vL==11.&&abs(vTint.r-.088)<.012&&abs(vTint.b-.168)<.012&&dist<14.&&wp.y<2.4){ vec4 in_=cabin(wp,-Vw); float clear=smoothstep(.62,.12,rough)*smoothstep(14.,9.,dist); vec3 lamp_=max(amb,vec3(.05))*.55, out_=vec3(0.); if(in_.a>0.) out_=across(wp,-Vw,.25,lum,skyC(-Vw,3.))*.62;      // tinted glass on both sides
    c=mix(c,Fe*env+(1.-Fe)*(in_.rgb*lamp_*1.5+in_.a*out_),clear); }
#endif
#if !defined(LOW)&&!defined(GUN)&&!defined(SKIN)
  vec3 Hb=normalize(Vw+normalize(D+vec3(0.,.001,0.))); float hb=max(dot(nw,Hb),0.), db=hb*hb*(a2q-1.)+1.; 
#ifdef ZENITH
  c+=F0*min(L0,vec3(.8))*length(D)*min(a2q/(db*db),6.)*.8*ao*(1.-step(FOLD.z,wp.y)*step(wp.y,FOLD.x));      // between the two parts of the grid the tower's wall knows no direction
#else
  c+=F0*L0*length(D)*min(a2q/(db*db),9.)*1.1*ao;
#endif
        // glints from lamps and windows, out of the baked light's direction
#endif
#if defined(ZENITH)&&!defined(SKIN)&&!defined(GUN)&&!defined(LOW)
  if(mirror_){ float dust=texture(uAlb,vec3(wp.xy*.31,7.)).g, wipe=texture(uAlb,vec3(wp.xy*vec2(1.3,.5)+.4,2.)).g, film=clamp((dust-.2)*.9+(wipe-.35)*.4,.04,.4); c=salon(wp,reflect(-Vw,Nw))*vec3(.82,.86,.85)*(1.-film)+amb*vec3(.30,.31,.30)*film; }      // old glass under dust
  // Street lamps on wet asphalt, ice and car paint: their light on the ground is baked, their gleam moves with the eye
  if(flag<1.5&&wp.y<30.){ float a=max(al,.035), a2=a*a, open=smoothstep(.01,.16,dot(amb,vec3(.34))); vec3 g=vec3(0.);
    for(int i=0;i<8;i++){ vec4 lp=uLp[i]; if(lp.w<=0.) continue; vec3 l=lp.xyz-wp; float d2=dot(l,l); l*=inversesqrt(d2); float nl=dot(nw,l); if(nl<=0.||l.y<.03) continue; vec3 h=normalize(l+Vw); float nh2=max(dot(nw,h),0.), dd=nh2*nh2*(a2-1.)+1.; vec3 fr=F0+(1.-F0)*pow(1.-max(dot(h,Vw),0.),5.); g+=fr*min(a2/(dd*dd),60.)*.25/max(.12,mix(nv,1.,a)*mix(nl,1.,a))*nl*lp.w/(d2+1.5); }
    c+=min(g,vec3(3.))*vec3(1.,.87,.70)*open*ao*mix(.3,1.,smoothstep(.2,.8,N.y)); }
#endif
#ifdef SCHOOL
#if !defined(SKIN)&&!defined(GUN)&&defined(ZENITH)
#ifndef LOW
  if(flag<.5 && roofed && vL==24. && abs(wp.y-36.2)<.035 && Nw.y>.9){
    float grazing=1.-nv;
    c+=alb*min(L0,vec3(.8))*ao*(.052+.41*grazing*grazing);
  }
#endif
#ifndef LOW
  // A moving flash is a small area source. Broaden its specular lobe on
  // rough paint and at close range, with a bounded peak on polished trim.
  if(uFlash.w>0. && fd<64. && rough<.8 && roofed && flag<1.5){
    vec3 toFlash=fl*inversesqrt(max(fd,.0001));
    float spread=max(.012, a2q+.024/(fd+.12));
    float delta=1.-clamp(dot(R,toFlash),0.,1.);
    float lobe=spread/(spread+delta);
    c+=pt*Fe*ao*lobe*lobe*min(8.,.44/spread)*(1.-smoothstep(36.,64.,fd));
  }
  // Vertical brushing spreads the lobby downlights into long, soft streaks.
  // Project onto the actual bank of three cans above the lift (lobby.py).
  if(vL==11. && metal>.3 && Nw.z<-.9 && abs(wp.z-1.15)<.32 &&
     abs(wp.x)<3.4 && wp.y>0. && wp.y<2.6 && R.y>.08){
    vec2 ceiling=wp.xz+R.xz*((3.54-wp.y)/R.y);
    float x=.2+2.4*clamp(floor((ceiling.x-.2)/2.4+.5),-1.,1.);
    vec2 miss=(ceiling-vec2(x,-.35))/vec2(.14+rough*.75,.46+rough*2.);
    float highlight=1./(1.+dot(miss,miss));
    c+=vec3(1.,.74,.48)*highlight*highlight*ao*metal*(1.-rough)*.62;
  }
#endif
  // Broken reflections of the real ceiling fixtures in the waxed entry floor.
  // Intersect the reflected ray with the light plane, without a second camera.
  if(vL==30. && abs(wp.y)<.03 && Nw.y>.95 && flag<.5){
    vec2 hit=wp.xz+R.xz*(3.56/max(.12,R.y));
    float polish=smoothstep(.17,.54,texture(uAlb,vec3(wp.xz*.47,7.)).g);
    vec2 panel=max(abs(hit-vec2(-1.5,-4.2))-vec2(.53,.25),vec2(0.));
    float dx=hit.x-clamp(floor((hit.x-.2)/2.4+.5),-1.,1.)*2.4-.2;
    vec2 spot=vec2(dx,hit.y+.35);
    vec3 fixture=vec3(.60,.72,.83)*exp(-dot(panel,panel)*3.8)
                +vec3(1.,.64,.28)*exp(-dot(spot,spot)*6.);
#ifndef LOW
    // Preserve the bright diffuser within the broad haze on intact wax.
    // Let roughness soften its outline and break up the radial glints.
    float clarity=1.-smoothstep(.22,.54,rough);
    float width=.065+.24*(1.-clarity);
    float lampCore=exp(-dot(panel,panel)/(width*width));
    float canCore=exp(-dot(spot,spot)/(.022+width*width));
    fixture+=clarity*(vec3(.74,.88,1.)*lampCore+vec3(1.,.72,.44)*canCore)*1.65;
#endif
    c+=fixture*(.09+.33*polish)*ao*smoothstep(.15,.6,R.y);
  }
  if(flag==1. && vL==11. && abs(nw.y)<.8){
    vec2 pane=vec2(wp.x+wp.z,wp.y);
    float filmGrain=texture(uAlb,vec3(pane*vec2(2.7,.61),7.)).g;
    float ice=smoothstep(.47,.78,filmGrain);
    c+=vec3(.024,.034,.045)*(.24+ice)*(.18+.82*pow(1.-nv,2.));
    c+=vec3(.013,.019,.024)*ice;
  }
  if(flag==3.&&(vL==11.||vL==13.)) c=vTint.rgb*vTint.rgb*1.4;
  else if(flag==3.) c=(vL<.5?vec3(2.4):t.rgb*t.rgb*2.6)*vTint.rgb*vTint.rgb;      // electric light: tubes, bulbs, lit signs and windows. It does not flicker
#elif !defined(SKIN)&&!defined(GUN)
  if(flag==3.&&(vL==11.||vL==13.)) c=vTint.rgb*vTint.rgb*1.4;      // the sights and glass of a gun on a shelf
  else if(flag==3.){ if(vL<.5){ c=vTint.rgb*vTint.rgb*(2.2+.5*sin(uT*9.+wp.x*3.)*sin(uT*6.+wp.z*2.)); float tm=max(vTint.r,max(vTint.g,vTint.b)), coal=smoothstep(.62,.72,1.-min(vTint.r,min(vTint.g,vTint.b))/tm); if(coal>0.){ vec3 h=vTint.rgb*vTint.rgb; h=pow(h/max(h.r,max(h.g,h.b)),vec3(1.5)); float cr=texture(uAlb,vec3(wp.xz*2.3+wp.y*1.9,2.)).g*.6+texture(uAlb,vec3(wp.zy*3.1+wp.x,0.)).g*.4, br=.6+.4*sin(uT*1.7+wp.x*9.+wp.z*7.), e=smoothstep(.44,.2,cr+N.y*.08); c=mix(c,vec3(.012)+h*(e*1.1*br/max(uExp,1.)+.05),coal); } } else {      // coals: ash crust, glowing in the cracks
      // flames; leaded panes with a lamp or the moon behind
    vec2 q=vec2(vUv.x+vUv.y*.62,vUv.x-vUv.y*.62)*6.5, e=abs(fract(q)-.5); float w=fwidth(q.x)+fwidth(q.y), lead=smoothstep(.45-w*.5,.47+w*.2,max(e.x,e.y))*smoothstep(1.2,.3,w), pn=hash(floor(q)), rim=t.g; c=(vL<1.5?mix(vec3(.8,.33,.08),vec3(1.35,.68,.22),pn):mix(vec3(.07,.115,.21),vec3(.17,.25,.41),pn))*(.75+rim*.8)*(1.-lead*.93); } }
#endif
#if defined(GUN)&&!defined(TINTED)
  if(flag==3.) c=lamp(vTint.rgb*vTint.rgb,nv,Fe*env);
#endif
#else
#if !defined(SKIN)&&!defined(GUN)
  if(flag==3.) c=vTint.rgb*vTint.rgb*vec3(1.35,1.02,.66);
#elif defined(GUN)&&!defined(TINTED)
  if(flag==3.) c=lamp(vTint.rgb*vTint.rgb,nv,Fe*env);
#else
  if(flag==3.) c=vTint.rgb*vTint.rgb*1.5;
#endif
#endif
#ifdef SKIN
  float rim=pow(1.-nv,3.); c+=dif*rim*(sun*.0+amb*.8); c+=vC3.rgb*vC3.rgb*glow*(flag==1.?3.2:4.)*(flag==1.?.75+.25*nv:1.); 
#ifdef ZENITH
  // Broad highlights from the room lights on bone and oiled armor.
  if(flag!=1. && flag<4.5){
    float fuzz=vL==8.?.24:.055;
    if (flag==4.) c+=vec3(.025,.032,.039)*sqrt(max(dif,vec3(0.)))*ao;
    c+=sqrt(max(dif,vec3(0.)))*amb*rim*fuzz;
#ifndef LOW
    vec3 key=normalize(D+vec3(.001,.04,0.));
    float sheen=pow(max(0.,dot(nw,normalize(key+Vw))),mix(50.,8.,rough));
    c+=L0*max(0.,dot(nw,key))*sheen*min(1.,length(D)*3.)*(vL==11.?.38:.095)*ao;
#endif
  }
#endif
  if(flag==5.){ float tip=vTint.g, in_=pow(max(0.,dot(-Vw,uSun)),4.); vec3 rf=refract(-Vw,nw,.76), body=vC3.rgb*vC3.rgb; c+=skyC(rf,2.)*min(1.,lum*2.)*mix(body,vec3(1.),.5)*(.08+.5*tip*tip)*(1.-rime)+mix(body,vec3(1.),.3)*(uSunC*in_*.2*tip+lum*rim*.9); }
  if(flag==6.) c+=mix(vC3.rgb*vC3.rgb,vec3(.5),.25)*uSunC*max(0.,-gn)*(.02+.035*vTint.r)*(.5+t.g);
  c+=vec3(1.,.42,.25)*vC0.a*(.05+rim*.4);
#endif
#if defined(WEAPON) && defined(ZENITH)
#ifdef CAMO
  if(uFinish>2.5){
    float seam=1.-smoothstep(.003,.018,abs(pattern-.435));
    c+=paintMask*(vec3(.014,.096,.138)*seam+vec3(.036,.053,.062)*pow(1.-nv,3.));
  }
#endif
  c+=temper*vec3(.36,.085,.018)*etch*(.64+.12*sin(uT*1.7));
#elif defined(WEAPON)
  c+=uForge*(pow(1.-nv,2.5)*.8+.05)*(.6+.4*sin(uT*3.+vUv.y*20.+vUv.x*9.));
#endif
#if defined(GUN)&&!defined(LOW)
  c+=glint;
  if(flag!=3.) c*=mix(1.12,.5,smoothstep(.22,.7,lum*uExp));      // a bright lamp-lit room must not turn black steel grey
#endif
#ifndef GUN
#if defined(ZENITH) && !defined(SKIN)
  // Keep exit lighting readable on battery. Restore the warm practicals
  // only inside Gateway, away from the street, lift shaft and venue maps.
  if(wp.y> -4.25 && wp.y<4.1 && abs(wp.x)<22. && abs(wp.z)<8.48){
    float room=smoothstep(0.,.6,8.48-abs(wp.z));
    c*=mix(vec3(1.),mix(vec3(.71,.79,.89),vec3(1.09,1.04,1.),uBreaker),room);
  }
  if(vL==27.)wet=0.;
#endif
  c=fogged(c,wp);
#endif
  gl_FragColor=vec4(film(c),1.-wet);
}`;
const DEPTH = 'void main(){ gl_FragColor=vec4(1.); }';
export function setRich(v) { if (RICH === v) return; RICH = v; for (const m of lib) if (m.userData.near) { v ? m.defines.CLOSE = '' : delete m.defines.CLOSE; m.needsUpdate = true; } }
export let LOW = false; const lib = []; export function setLow(v) { if (LOW === v) return; LOW = v; for (const m of lib) { v ? m.defines.LOW = '' : delete m.defines.LOW; m.needsUpdate = true; } }
// three declares `normal` as vec3, so occlusion travels as its own view of the same bytes
// The size of a model in metres, whichever way its corners are stored
export function bounds(o) { const B = new THREE.Box3(); o.updateMatrix(); o.traverse(m => { const g = m.geometry, f = g?.fit; if (!f) return; if (!g.real) { if (g.boundingBox) g.real = g.boundingBox.clone(); else { const k = new THREE.Box3().setFromBufferAttribute(g.attributes.position), c = new THREE.Vector3(f.x, f.y, f.z); k.min.multiplyScalar(f.w).add(c); k.max.multiplyScalar(f.w).add(c); g.real = k; } } if (m !== o) m.updateMatrix(); B.union(m === o ? g.real : g.real.clone().applyMatrix4(m.matrix)); }); return B; }
export function geo(name) { const g = A.mesh[name]; if (!g.attributes.aAO) { const src = g.attributes.normal, ib = new THREE.InterleavedBuffer(src.array, 4), pb = new THREE.InterleavedBuffer(g.attributes.position.array, 4); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 0, true)); g.setAttribute('aAO', new THREE.InterleavedBufferAttribute(ib, 1, 3, true)); g.setAttribute('position', new THREE.InterleavedBufferAttribute(pb, 3, 0, true)); if (__SCHOOL__) g.setAttribute('aSnow', new THREE.InterleavedBufferAttribute(pb, 1, 3, true)); } return g; }
export function material(name, defines = {}, extra = {}, depth = false) {
  const g = A.mesh[name], near = !depth && (!__ZENITH__ || !!g.attributes.aLm) && !('SKIN' in defines) && !('GUN' in defines), m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: depth ? DEPTH : FRAG, defines: { ...defines, ...(__SCHOOL__ ? { SCHOOL: '' } : {}), ...(__ZENITH__ ? { ZENITH: '', FOLD: `vec3(${(A.light.fold || [999, 0, 999]).map(v => v.toFixed(2))})` } : {}), ...(g.attributes.aLm ? { LM: '' } : {}), ...(RICH && near ? { CLOSE: '' } : {}), ...(LOW ? { LOW: '' } : {}) }, uniforms: { ...U, uFit: { value: g.fit }, uUS: { value: g.us }, ...extra } }); if (near) m.userData.near = true; if (!depth) lib.push(m); return m;
}
// The same piece, depth only, drawn before everything else: what stands behind a wall is then never painted, and painting is what costs (phones paint hidden walls in full, because some of these surfaces have holes)
export const veil = (name, geometry) => { const m = material(name, { PRE: '' }, {}, true); m.colorWrite = false; const q = new THREE.Mesh(geometry, m); q.renderOrder = -1; q.frustumCulled = false; return fixed(q); };
export const mesh = (name, defines, extra) => { const m = new THREE.Mesh(geo(name), material(name, defines, extra)); return m; };
export const fixed = m => { m.updateMatrix(); m.matrixAutoUpdate = false; return m; };
export const skyMesh = () => { const s = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 24, 0, 6.2832, 0, 1.79), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); }', fragmentShader: `uniform sampler2D uSky; uniform vec2 uRes; uniform vec3 uSun,uEye; uniform float uExp,uT,uSkyRot; varying vec3 d; ${COMMON} void main(){ vec3 n=normalize(d); vec3 c=skyC(n,0.); float s=max(dot(n,uSun),0.); ${__SCHOOL__ ? 'c+=vec3(.62,.78,1.)*(pow(s,60.)*.05+pow(s,900.)*.22+smoothstep(.99972,.99982,s)*1.5*(.8+.3*sin(n.x*260.)*sin(n.y*210.))); float h=1.-smoothstep(-.1,.12,n.y); c=mix(c,haze(n),h*.35);' : 'c+=vec3(1.,.72,.42)*(pow(s,24.)*.22+pow(s,220.)*.9+smoothstep(.99965,.9998,s)*26.); float h=1.-smoothstep(-.04,.2,n.y); c=mix(c,haze(n),h*.62);'} gl_FragColor=vec4(film(c),1.); }` })); s.renderOrder = -10; s.frustumCulled = false; return s; };

/* Sun shadows. The map of the buildings is drawn once and redrawn only when a gate opens; creatures get a small one each frame. */
export class Shadow {
  constructor(size, half, near, far) { const d = new THREE.DepthTexture(size, size, THREE.UnsignedShortType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: d, depthBuffer: true, generateMipmaps: false, format: THREE.RedFormat }); this.cam = new THREE.OrthographicCamera(-half, half, half, -half, near, far); this.half = half; this.size = size; this.far = far; this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = true; }
  draw(r, x, y, z, M) {
    const c = this.cam, s = U.uSun.value; c.position.set(x + s.x * this.far * 0.5, y + s.y * this.far * 0.5, z + s.z * this.far * 0.5); c.up.set(0, 1, 0); c.lookAt(x, y, z); c.updateMatrixWorld(); const e = c.matrixWorldInverse, px = this.half * 2 / this.size, ox = e.elements[12] % px, oy = e.elements[13] % px; e.elements[12] -= ox; e.elements[13] -= oy;   // lock to texels so edges do not crawl
    c.matrixWorldInverse.copy(e); const auto = c.matrixWorldAutoUpdate; c.matrixWorldAutoUpdate = false; const old = r.getRenderTarget(); r.setRenderTarget(this.rt); r.clear(true, true, false); r.render(this.scene, c); r.setRenderTarget(old); c.matrixWorldAutoUpdate = auto; M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  }
}
export const depthOf = (name, defines, extra) => { const m = material(name, defines, extra, true); m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = 1.5; m.polygonOffsetUnits = 3; return m; };
