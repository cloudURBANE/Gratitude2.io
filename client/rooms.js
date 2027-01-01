// What the maps made of rooms share: only the rooms you can see into are drawn, with fewer triangles further off, and bright things bloom.
import * as THREE from 'three';
import { A, U, LOW } from './gfx.js';
import { Bloom } from './bloom.js';
import { slices, run } from './pie.js';
export const HP = 'precision highp sampler3D; precision highp sampler2DShadow;', add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
export const still = (o, order) => { o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = order; return o; };
// Fire: an upright sheet turned to the eye, its edges torn by noise that climbs. Ordinary fire, or the cold one in the forge
export function fires() {
  const P = [], K = [], I = []; (A.meta.fires || []).forEach(([x, y, z, w, h, c], n) => { for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(x, y, z); K.push(a, b, n * 7.3 + c * 1000); } P.w = [...(P.w || []), ...Array(4).fill(__ZENITH__ ? [w*.76,h*.6] : [w, h]).flat()]; const k = n * 4; I.push(k, k + 1, k + 2, k, k + 2, k + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(P.w || [], 2)); g.setIndex(I);
  return still(new THREE.Mesh(g, new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, uniforms: U, vertexShader: 'attribute vec3 k; attribute vec2 s; uniform vec3 uEye; varying vec3 q; void main(){ q=k; vec3 v=uEye-position; vec2 e=normalize(v.xz+1e-4); vec3 p=position+vec3(e.y,0.,-e.x)*k.x*s.x*.5+vec3(e.x,0.,e.y)*s.x*.12; p.y+=k.y*s.y; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: `uniform float uT,uExp; varying vec3 q; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float cold=step(900.,q.z),z=mod(q.z,1000.),y=q.y,t=uT*(1.5-cold*.4); float a=n(vec2(q.x*1.7+z,y*2.1-t*1.25)),b=n(vec2(q.x*4.3-z,y*4.6-t*2.3)),c=n(vec2(q.x*8.+z,y*8.-t*3.4)); float x=q.x+(a-.5)*1.05*y+(b-.5)*.4*y; float w=.62*pow(1.-y,.75)*(.45+.55*smoothstep(0.,.16,y))+(b-.5)*.32*smoothstep(.05,.5,y)+(c-.5)*.14*y; float d=w-abs(x); float f=smoothstep(0.,.3,d)*smoothstep(1.,.55,y+(a-.5)*.7)*smoothstep(0.,.07,y); float e=f*(.55+.65*b); float core=smoothstep(.45,1.,e)*(1.-y*.9);
 vec3 warm=mix(vec3(.75,.1,.012),vec3(1.,.42,.07),smoothstep(.1,.75,e))+vec3(.35,.38,.22)*core, blue=mix(vec3(.02,.09,.42),vec3(.1,.42,.95),smoothstep(.1,.75,e))+vec3(.32,.4,.25)*core; gl_FragColor=vec4(mix(warm,blue,cold)*e*(.62+.18*min(uExp,2.)),1.); }` })), 4);
}
const small = () => U.uAlb.value.image.width < 512;
const TALL = 400;      // slices are told apart on the ground plan only: the Lift Bridge moves up and down
const pie = (g, cx, cz) => { const a = g.attributes.position, f = g.fit, at = i => [a.getX(i) * f.w + f.x, a.getZ(i) * f.w + f.z], one = ix => { const q = slices(ix.array, at, cx, cz); return { ix: new THREE.BufferAttribute(q.out, 1), first: q.first, box: q.B.map(b => new THREE.Box3(new THREE.Vector3(b[0] - 0.2, -TALL, b[1] - 0.2), new THREE.Vector3(b[2] + 0.2, TALL, b[3] + 0.2))) }; }; return { full: one(g.index), lite: g.far && one(g.far) }; };
export class Rooms {
  constructor(view) {
    this.v = view; this.see = A.meta.see; this.bloom = new Bloom(); this.seen = new THREE.Frustum(); this.pv = new THREE.Matrix4(); this.fine = null;
    const piece = (m, i) => ({ m, i, g: m.geometry, full: m.geometry.index, box: m.geometry.boundingBox?.clone().expandByScalar(0.1) }); this.pieces = A.meta.chunks.map((c, i) => view.stat['s_' + c] && piece(view.stat['s_' + c], i)).filter(Boolean); view.doors.forEach((d, i) => { for (const q of d.parts) this.pieces.push(Object.assign(piece(q, A.meta.chunks.length + i), { door: d })); }); for (const p of this.pieces) p.m.frustumCulled = false; this.need = [];
    for (const q of view.sun.scene.children) { const g = q.geometry; if (!g.far) continue; const h = q.geometry = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(g.far); h.boundingSphere = g.boundingSphere; }      // the moon's shadow map makes do with the light lists
    const cast = new Set(view.sun.scene.children.map(q => q.geometry)); for (const p of this.pieces) { if (p.door || p.g.index.count < 6e4 || cast.has(p.g)) continue; const c = p.box.getCenter(new THREE.Vector3()); p.pie = pie(p.g, __ZENITH__ ? 0 : c.x, __ZENITH__ ? 0 : c.z); p.full = p.pie.full.ix; p.g.setIndex(p.full); if (p.pie.lite) p.g.far = p.pie.lite.ix; }
  }
  on(m) { this.v.scene.add(m); return m; }
  frame() {
    const v = this.v, C = v.cam, e = C.position, S = this.see, fine = v.plush; if (fine !== this.fine) { this.fine = fine; U.uFine.value = fine ? 1 : 0; if (!fine) this.bloom.free(); }
    const l = S.y.filter(y => e.y >= y).length, i = Math.floor((e.x - S.x0) / S.step), j = Math.floor((e.z - S.z0) / S.step), list = i<0 || j<0 || i>=S.w || j>=S.h ? null : S.at[l * S.w * S.h + j * S.w + i]; if (list && list !== this.list) { this.list = list; this.need.length = 0; for (const [c, ...m] of list) this.need[c] = m.length ? m : 1; } else if (!list && this.lostT !== l) { this.need.length = 0; }
    const all = !list, open = v.open; C.updateMatrixWorld(); this.seen.setFromProjectionMatrix(this.pv.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse)); if (all) this.list = null;
    for (const p of this.pieces) { const n = this.need[p.i], ok = all || n === 1 || (n && n.some(m => (open & m) === m)); if (p.door) { p.m.visible = ok && p.m.position.distanceToSquared(e) < 2500 && !p.door.gone; continue; } if (p.g.far) { const d = p.box.distanceToPoint(e); if (d > 9) p.lite = true; else if (d < 7) p.lite = false; const ix = LOW || p.lite ? p.g.far : p.full; if (p.g.index !== ix) p.g.setIndex(ix); } if (p.pie) this.turn(p); p.m.visible = !!ok && (!p.box || this.seen.intersectsBox(p.box)); }
  }
  turn(p) { const q = p.pie.lite && p.g.index === p.g.far ? p.pie.lite : p.pie.full, [a, n] = run(q.first, i => this.seen.intersectsBox(q.box[i])); p.g.setDrawRange(a, n); }
  after(r) { if (this.fine && !small()) this.bloom.draw(r); }
}
