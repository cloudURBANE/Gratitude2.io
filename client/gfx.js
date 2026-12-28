// Asset loading and the one shader family that draws the whole game: photo-scanned materials in texture
// arrays, per-pixel lighting, a baked bounce-light volume, a sun shadow map and filmic tone mapping.
import * as THREE from 'three';
import { MeshoptDecoder } from '../node_modules/meshoptimizer/meshopt_decoder_reference.js';   // plain JavaScript: works where WebAssembly is blocked

THREE.ColorManagement.enabled = false;
const LAYERS = 24, COLS = 4, CELL = 512;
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
const image = b => createImageBitmap(new Blob([b], { type: 'image/webp' }));
const pixels = (im, x, y, w, h, W = w, H = h) => { const c = pixels.c ||= document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, x, y, w, h, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
const rest = () => new Promise(r => setTimeout(r));

export async function load(progress, size, upload) {
  let n = 0; const step = (w = 1) => { window.beat?.(); progress((n += w) / (8 + LAYERS)); }, names = ['albedo', 'nx', 'ny', 'rough', 'metal', 'light', 'sky'].map(s => s + '.webp');
  const [bin, ...files] = await Promise.all(['world.bin', ...names].map(q => bytes(q, step)));
  const len = new DataView(bin).getUint32(0, true), M = A.meta = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, len))), body = 4 + len;
  for (const [name, h] of Object.entries(M.mesh)) {
    const g = new THREE.BufferGeometry(), get = (k, st) => { const o = new Uint8Array(h.n * st); MeshoptDecoder.decodeVertexBuffer(o, h.n, st, new Uint8Array(bin, body + h[k][0], h[k][1])); return o.buffer; };
    g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(get('P', 8)), 4, true)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(get('N', 4)), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Int16Array(get('U', 4)), 2, true)); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(get('C', 4)), 4, false));
    if (h.B) { g.setAttribute('aB', new THREE.BufferAttribute(new Uint8Array(get('B', 4)), 4, false)); g.setAttribute('aW', new THREE.BufferAttribute(new Uint8Array(get('W', 4)), 4, true)); }
    const list = (q, n) => { const ix = new Uint8Array(n * h.sz); MeshoptDecoder.decodeIndexBuffer(ix, n, h.sz, new Uint8Array(bin, body + q[0], q[1])); return new THREE.BufferAttribute(h.sz === 2 ? new Uint16Array(ix.buffer) : new Uint32Array(ix.buffer), 1); }; g.setIndex(list(h.I, h.i)); if (h.J) g.far = list(h.J, h.f);      // far: fewer triangles over the same corners
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...h.c), h.s * 1.74); g.fit = new THREE.Vector4(...h.c, h.s); g.us = h.us; A.mesh[name] = g;
  }
  const S = size, px = S * S * 4;
  const arr = (data, an) => { const t = new THREE.DataArrayTexture(data, S, S, LAYERS); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = an; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; upload(t); return t; };
  // Unpacked, each sheet is 25 MB and so is each finished array on an iPad. One sheet and one array at a time, or Safari closes the tab on phones with 2 GB. In slices, so the page stays alive.
  const stack = async (sheets, an) => {                       // [sheet, channel it goes to]; the first one may bring all three colours
    const to = new Uint8Array(px * LAYERS).fill(255);
    for (const [k, c] of sheets) {
      const im = await image(files[k]); files[k] = null;
      for (let l = 0; l < LAYERS; l++) {
        const d = pixels(im, l % COLS * CELL, (l / COLS | 0) * CELL, CELL, CELL, S, S), o = l * px;
        if (c < 0) for (let i = 0; i < px; i += 4) { to[o + i] = d[i]; to[o + i + 1] = d[i + 1]; to[o + i + 2] = d[i + 2]; } else for (let i = 0; i < px; i += 4) to[o + i + c] = d[i];
        step(0.2); if (l % 8 === 7) await rest();
      }
      im.close();
    }
    const t = arr(to, an); await rest(); return t;
  };
  U.uAlb.value = await stack([[0, -1], [4, 3]], 4); U.uNrm.value = await stack([[1, 0], [2, 1], [3, 2]], 2);
  const V = M.vol, lm = await image(files[5]), li = pixels(lm, 0, 0, V.nx * 3, V.nz * 6), cells = V.nx * V.ny * V.nz, a = new Uint8Array(cells * 4), b = new Uint8Array(cells * 4), W = V.nx * 3;
  for (let k = 0; k < V.ny; k++) for (let j = 0; j < V.nz; j++) for (let i = 0; i < V.nx; i++) { const q = (i + V.nx * (j + V.nz * k)) * 4, p = (((k / 3 | 0) * V.nz + j) * W + (k % 3) * V.nx + i) * 4, r = p + V.nz * 3 * W * 4; for (let m = 0; m < 3; m++) { a[q + m] = li[p + m]; b[q + m] = li[r + m]; } a[q + 3] = b[q + 3] = 255; }
  const vol = d => { const t = new THREE.Data3DTexture(d, V.nx, V.nz, V.ny); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; U.uVol.value = vol(a); U.uDir.value = vol(b); A.vol = a;
  U.uVo.value.set(V.x0 - V.step / 2, V.z0 - V.step / 2, V.y0 - V.stepY / 2); U.uVs.value.set(1 / (V.nx * V.step), 1 / (V.nz * V.step), 1 / (V.ny * V.stepY)); U.uSun.value.set(...M.sun); U.uSunC.value.set(...M.sunc);
  lm.close(); pixels.c.width = pixels.c.height = 0; pixels.c = null; const im = await image(files[6]), sc = document.createElement('canvas'); sc.width = im.width; sc.height = im.height; sc.getContext('2d').drawImage(im, 0, 0); im.close(); const sky = new THREE.CanvasTexture(sc); sky.wrapS = THREE.RepeatWrapping; sky.minFilter = THREE.LinearMipmapLinearFilter; sky.generateMipmaps = true; sky.needsUpdate = true; sky.onUpdate = () => { sc.width = sc.height = 0; }; U.uSky.value = sky; A.light = V;
}
// Average light at a spot, used for eye adaptation and dust colour
export function lightAt(x, y, z) { const V = A.light, i = Math.round((x - V.x0) / V.step), j = Math.round((z - V.z0) / V.step), k = Math.min(V.ny - 1, Math.max(0, Math.round((y - V.y0) / V.stepY))); if (i < 0 || j < 0 || i >= V.nx || j >= V.nz) return [0.4, 0.35, 0.3]; const q = (i + V.nx * (j + V.nz * k)) * 4; return [0, 1, 2].map(m => (A.vol[q + m] / 255) ** 2 * V.max); }

const v3 = () => ({ value: new THREE.Vector3() });
export const U = {
  uAlb: { value: null }, uNrm: { value: null }, uVol: { value: null }, uDir: { value: null }, uSky: { value: null }, uVo: v3(), uVs: v3(), uSun: v3(), uSunC: v3(), uEye: v3(), uT: { value: 0 }, uExp: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) },
  uSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uShD: { value: null }, uShDM: { value: new THREE.Matrix4() }, uFlash: { value: new THREE.Vector4(0, 0, 0, 0) }, uSkyRot: { value: 0 },
};
const COMMON = `
vec3 film(vec3 c){ c*=uExp; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=clamp(c,0.,1.); c=sqrt(c); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,.92); c+=vec3(-.012,.0,.016)*(1.-l)*(1.-l); vec2 q=gl_FragCoord.xy/uRes-.5; return c*(1.-dot(q,q)*.62); }
vec2 skyUV(vec3 d){ return vec2(atan(d.z,d.x)*.1591549+uSkyRot, 1.-min(.998,acos(clamp(d.y,-1.,1.))/1.8151424)); }
vec3 skyC(vec3 d,float lod){ vec3 c=textureLod(uSky,skyUV(d),lod).rgb; c*=c; float l=dot(c,vec3(.3,.59,.11)); return max(mix(vec3(l),c,1.45),0.)*vec3(1.06,.97,.9)*.8; }
vec3 fogged(vec3 c,vec3 w){ vec3 r=w-uEye; float d=length(r); r/=d; float s=max(dot(r,uSun),0.); float f=1.-exp(-max(d-9.,0.)*.0062*exp(-max(uEye.y+r.y*d*.5,0.)*.06)); vec3 fc=vec3(.44,.36,.3)+vec3(.8,.46,.2)*pow(s,6.); return mix(c,fc,f); }`;
const VERT = `
attribute vec4 aCol; attribute float aAO; uniform vec4 uFit; uniform float uUS; varying vec3 vW,vN; varying vec2 vUv; varying vec4 vTint; flat varying float vL,vFlag;
#ifdef SKIN
attribute vec4 aB,aW; uniform sampler2D uBones; flat varying vec4 vC0,vC1,vC2,vC3; varying float vPh;
vec4 bt(int i,int r){ return texelFetch(uBones,ivec2(4+i*3+r,gl_InstanceID),0); }
#endif
#ifdef TINTED
uniform vec3 uTeam;
#endif
void main(){
  vec3 p=position*uFit.w+uFit.xyz; vec3 n=normal;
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
#ifdef TINTED
  if(vFlag>1.5&&vFlag<2.5) vTint.rgb=uTeam*1.5;
#endif
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const FRAG = `
precision highp sampler2DArray; precision highp sampler3D; precision highp sampler2DShadow;
uniform sampler2DArray uAlb,uNrm; uniform sampler3D uVol,uDir; uniform sampler2D uSky; uniform sampler2DShadow uSh,uShD; uniform mat4 uShM,uShDM;
uniform vec3 uVo,uVs,uSun,uSunC,uEye; uniform vec4 uFlash; uniform vec2 uRes; uniform float uExp,uT,uSkyRot;
varying vec3 vW,vN; varying vec2 vUv; varying vec4 vTint; flat varying float vL,vFlag;
#ifdef SKIN
flat varying vec4 vC0,vC1,vC2,vC3; varying float vPh;
#endif
#ifdef GUN
uniform mat4 uG2W; uniform vec3 uForge;
#endif
${COMMON}
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  
#ifdef GUN
  vec3 V=-vW;
#else
  vec3 V=uEye-vW;
#endif
  float dist=length(V); V/=dist; vec3 N=normalize(vN); float flag=vFlag;
  vec4 t=texture(uAlb,vec3(vUv,vL)); vec3 m=texture(uNrm,vec3(vUv,vL)).xyz; vec3 tint=vTint.rgb; float ao=vTint.a;
#ifdef GROUND
  vec4 t1=texture(uAlb,vec3(vUv*1.13+.3,1.)); vec3 m1=texture(uNrm,vec3(vUv*1.13+.3,1.)).xyz; float hz=(t.g-t1.g)*1.6; float g=smoothstep(.35,.65,vTint.r+hz*.5); vec4 big=texture(uAlb,vec3(vUv*.13,0.)); t=mix(t,t1,g)*(.72+big.g*.95); m=mix(m,m1,g); tint=vec3(vTint.g); 
#endif
  float metal=t.a, rough=clamp(m.z,.05,1.); if(vL==9.) rough=.5+rough*.5;
#ifdef SKIN
  float glow=0.; vec3 c0=mix(vC0.rgb,vC1.rgb,smoothstep(.2,.8,tint.r)); c0=mix(c0,vC2.rgb,smoothstep(.25,.75,tint.b)*(1.-tint.r)); tint=flag==4.?tint:vL==13.?vec3(tint.g)*mix(vec3(.55,.5,.45),vec3(1.05),tint.r):vL==17.?vec3(1.):c0*tint.g;
  if(flag==1.){ float e=min(abs(fract(vUv.x)-.875),abs(fract(vUv.x)-.625))+max(0.,abs(abs(vUv.y)-.5)-.12)*.25; glow=vC1.a*mix(.03,.55+.45*smoothstep(.12,.05,e),smoothstep(.016,.034,e)); } if(flag==2.) tint=vC3.rgb*1.25;
  if(vC2.a>0.){ float d=texture(uAlb,vec3(vec2(vPh,vPh*.63)*.35,0.)).g*1.6+hash(floor(vUv*60.))*.15; if(d<vC2.a) discard; glow+=(1.-smoothstep(0.,.1,d-vC2.a))*2.; }
#endif
  vec3 alb=t.rgb*tint; alb*=alb;
  vec3 s=vec3(m.xy*2.-1.,0.); s.z=sqrt(max(0.05,1.-dot(s.xy,s.xy)));
  vec3 dp1=dFdx(vW),dp2=dFdy(vW); vec2 d1=dFdx(vUv),d2=dFdy(vUv); d1.y=-d1.y; d2.y=-d2.y; vec3 a2=cross(dp2,N),a1=cross(N,dp1); vec3 T=a2*d1.x+a1*d2.x,B=a2*d1.y+a1*d2.y; float iv=inversesqrt(max(1e-20,max(dot(T,T),dot(B,B))));
  vec3 n=normalize(T*iv*s.x+B*iv*s.y+N*s.z);
#ifdef GUN
  vec3 wp=(uG2W*vec4(vW,1.)).xyz; mat3 gr=mat3(uG2W); vec3 nw=gr*n,Vw=gr*V,Nw=gr*N;
#else
  vec3 wp=vW,nw=n,Vw=V,Nw=N;
#endif
  vec3 vq=(wp+Nw*.22-uVo.xzy)*uVs.xzy; vec3 L0=texture(uVol,vq.xzy).rgb; L0*=L0*5.; L0+=vec3(.05,.045,.045); float lum=dot(L0,vec3(.34));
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
    float an=hash(gl_FragCoord.xy)*6.283; vec2 o=vec2(cos(an),sin(an))*.00055; sh=(texture(uSh,c+vec3(o,0.))+texture(uSh,c-vec3(o,0.))+texture(uSh,c+vec3(-o.y,o.x,0.)*.6)+texture(uSh,c+vec3(o.y,-o.x,0.)*.6))*.25;
    vec3 e=(uShDM*vec4(q,1.)).xyz*.5+.5; if(sh>0.&&all(greaterThan(e.xy,vec2(.01)))&&all(lessThan(e,vec3(.99)))) sh*=texture(uShD,e);
#endif
    sh*=ndl*smoothstep(-.1,.12,gn);
  }
  vec3 sun=uSunC*sh; amb*=ao*1.25;
  vec3 fl=uFlash.xyz-wp; float fd=dot(fl,fl); vec3 pt=uFlash.w>0.?vec3(1.,.62,.28)*uFlash.w*max(0.,dot(nw,normalize(fl)))/(fd+.6):vec3(0.);
  vec3 F0=mix(vec3(.04),alb,metal), dif=alb*(1.-metal); vec3 H=normalize(Vw+uSun); float nv=max(dot(nw,Vw),.02), nh=max(dot(nw,H),0.), al=rough*rough, a2q=al*al, dn=nh*nh*(a2q-1.)+1.;
  vec3 F=F0+(1.-F0)*pow(1.-max(dot(H,Vw),0.),5.); float spec=a2q/(dn*dn)*.25/max(.1,mix(nv,1.,al)*mix(max(ndl,.05),1.,al)); 
  vec3 R=reflect(-Vw,nw); vec3 Fe=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.); vec3 room=L0*1.1;
#if defined(GUN)&&!defined(LOW)
  room*=max(.1,1.+1.2*dot(D,R))*(.2+.7*smoothstep(-.4,.7,R.y));      // held guns mirror the room: bright where its light comes from, dark toward the floor
#endif
  float ins=.35+.4*rough;
#ifdef GUN
  ins=mix(ins,.97,smoothstep(1.5,2.3,uExp)); Fe=mix(F0,Fe,.45);      // eyes opened wide means we are indoors: no sky to mirror
#endif
  vec3 env=mix(skyC(R,rough*8.),room,ins)*min(1.6,lum*2.6)*(R.y<0.?mix(1.,.35,min(1.,-R.y*2.)):1.);
  vec3 c=dif*(sun+amb+pt)+F*min(spec,12.)*sun+Fe*env*mix(ao,1.,.2)*(1.-rough*.45)+F0*pt*.6;
  if(flag==3.) c=vTint.rgb*vTint.rgb*1.5;
#ifdef SKIN
  float rim=pow(1.-nv,3.); c+=dif*rim*(sun*.0+amb*.8); c+=vC3.rgb*vC3.rgb*glow*(flag==1.?3.2:4.)*(flag==1.?.75+.25*nv:1.); c+=vec3(1.,.42,.25)*vC0.a*(.05+rim*.4);
#endif
#ifdef GUN
  c+=uForge*(pow(1.-nv,2.5)*.8+.05)*(.6+.4*sin(uT*3.+vUv.y*20.+vUv.x*9.));
#endif
#ifndef GUN
  c=fogged(c,wp);
#endif
  gl_FragColor=vec4(film(c),1.);
}`;
const DEPTH = 'void main(){ gl_FragColor=vec4(1.); }';
export let LOW = false; const lib = []; export function setLow(v) { if (LOW === v) return; LOW = v; for (const m of lib) { v ? m.defines.LOW = '' : delete m.defines.LOW; m.needsUpdate = true; } }
// three declares `normal` as vec3, so occlusion travels as its own view of the same bytes
export function geo(name) { const g = A.mesh[name]; if (!g.attributes.aAO) { const src = g.attributes.normal, ib = new THREE.InterleavedBuffer(src.array, 4), pb = new THREE.InterleavedBuffer(g.attributes.position.array, 4); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 0, true)); g.setAttribute('aAO', new THREE.InterleavedBufferAttribute(ib, 1, 3, true)); g.setAttribute('position', new THREE.InterleavedBufferAttribute(pb, 3, 0, true)); } return g; }
export function material(name, defines = {}, extra = {}, depth = false) {
  const g = A.mesh[name], m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: depth ? DEPTH : FRAG, defines: { ...defines, ...(LOW ? { LOW: '' } : {}) }, uniforms: { ...U, uFit: { value: g.fit }, uUS: { value: g.us }, ...extra } }); if (!depth) lib.push(m); return m;
}
export const mesh = (name, defines, extra) => { const m = new THREE.Mesh(geo(name), material(name, defines, extra)); return m; };
export const fixed = m => { m.updateMatrix(); m.matrixAutoUpdate = false; return m; };
export const skyMesh = () => { const s = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 24, 0, 6.2832, 0, 1.79), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); }', fragmentShader: `uniform sampler2D uSky; uniform vec2 uRes; uniform vec3 uSun,uEye; uniform float uExp,uT,uSkyRot; varying vec3 d; ${COMMON} void main(){ vec3 n=normalize(d); vec3 c=skyC(n,0.); float s=max(dot(n,uSun),0.); c+=vec3(1.,.62,.3)*(pow(s,12.)*.35+pow(s,900.)*14.); float h=1.-smoothstep(-.05,.28,n.y); c=mix(c,vec3(.44,.36,.3)+vec3(.8,.46,.2)*pow(s,6.),h*.42); gl_FragColor=vec4(film(c),1.); }` })); s.renderOrder = -10; s.frustumCulled = false; return s; };

/* Sun shadows. The map of the buildings is drawn once and redrawn only when a gate opens; creatures get a small one each frame. */
export class Shadow {
  constructor(size, half, near, far) { const d = new THREE.DepthTexture(size, size, THREE.UnsignedShortType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: d, depthBuffer: true, generateMipmaps: false, format: THREE.RedFormat }); this.cam = new THREE.OrthographicCamera(-half, half, half, -half, near, far); this.half = half; this.size = size; this.far = far; this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = true; }
  draw(r, x, y, z, M) {
    const c = this.cam, s = U.uSun.value; c.position.set(x + s.x * this.far * 0.5, y + s.y * this.far * 0.5, z + s.z * this.far * 0.5); c.up.set(0, 1, 0); c.lookAt(x, y, z); c.updateMatrixWorld(); const e = c.matrixWorldInverse, px = this.half * 2 / this.size, ox = e.elements[12] % px, oy = e.elements[13] % px; e.elements[12] -= ox; e.elements[13] -= oy;   // lock to texels so edges do not crawl
    c.matrixWorldInverse.copy(e); const auto = c.matrixWorldAutoUpdate; c.matrixWorldAutoUpdate = false; const old = r.getRenderTarget(); r.setRenderTarget(this.rt); r.clear(true, true, false); r.render(this.scene, c); r.setRenderTarget(old); c.matrixWorldAutoUpdate = auto; M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  }
}
export const depthOf = (name, defines, extra) => { const m = material(name, defines, extra, true); m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = 1.5; m.polygonOffsetUnits = 3; return m; };
