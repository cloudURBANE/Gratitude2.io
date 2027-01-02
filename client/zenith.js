import { venues } from './venues.js';
import { watchScene } from './watch-scene.js';
import { watchPickups } from './watch-pickups.js';
import { me } from './state.js';
// What moves and shines in Zenith City beside the rules: glass, the glow round lamps in the frozen air, a little drifting snow, steam from the grates, the elevator and the work lift.
import * as THREE from 'three';
import { A, U, COMMON, LOW, mesh, fixed } from './gfx.js';
import { HP, add, still, fires, Rooms } from './rooms.js';
import { RIDES, zoneOf } from '../shared/world.js';
import { rideY } from '../shared/rides.js';
import { rides } from './rides.js';
import { Horizon } from './horizon.js';
import * as snd from './audio.js';
// Each annex has a single street portal. Rooms.frame restores visibility
// every frame before we reject city chunks hidden behind the opaque shell.
const portal=(...a)=>new THREE.Box3(new THREE.Vector3(...a.slice(0,3)),new THREE.Vector3(...a.slice(3)));
const bowlingDoor=portal(-11.45,-.1,-30.7,-8.55,2.8,-29.8);
const patioDoor=portal(-21,.04,-63.1,-18,2.43,-62.7);
const libraryDoor=portal(50.2,-.1,-4.75,51.5,2.65,-1.65);
const blend = { transparent: true, depthWrite: false };

// Window glass: nothing to see straight on, a cold reflection of the sky and the room's lamps from the side, frost creeping in from the edges
const glass = () => new THREE.ShaderMaterial({ ...blend, side: THREE.DoubleSide, uniforms: { ...U, uFit: { value: A.mesh.s_panes.fit }, uUS: { value: A.mesh.s_panes.us } }, vertexShader: 'uniform vec4 uFit; uniform float uUS; varying vec3 w,n; varying vec2 q; void main(){ w=position*uFit.w+uFit.xyz; n=normal; q=uv*uUS; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
  fragmentShader: `${HP} precision highp sampler2DArray; uniform sampler2DArray uAlb; uniform sampler3D uVol; uniform sampler2D uSky; uniform vec3 uEye,uVo,uVs,uSun; uniform vec2 uRes; uniform float uExp,uSkyRot,uT; varying vec3 w,n; varying vec2 q; ${COMMON}
void main(){ vec3 v=normalize(uEye-w), m=normalize(n); if(dot(m,v)<0.) m=-m; float f=.03+.97*pow(1.-max(dot(m,v),0.),5.); vec3 r=reflect(-v,m); vec3 s=skyC(normalize(vec3(r.x,abs(r.y)+.02,r.z)),3.); float g=texture(uAlb,vec3(w.xz*.7+w.y*vec2(.31,.77),19.)).g, e=min(min(q.x,1.-q.x),min(q.y,1.-q.y)), ice=smoothstep(.16,.0,e+(g-.8)*.5)*.55, dirt=texture(uAlb,vec3(w.xz*.31+w.y*vec2(.53,.17),11.)).g*.05; vec3 c=s*f*1.6+vec3(.10,.13,.17)*ice+vec3(.03,.035,.04)*dirt; gl_FragColor=vec4(film(c),clamp(f*.75+ice+dirt,0.,.85)); }` });
function halos() {
  const L = A.meta.lamps, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap(l => l.p), 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(L.map(l => l.i), 1)); g.setAttribute('col', new THREE.Float32BufferAttribute(L.flatMap(l => l.c), 3));
  return still(new THREE.Points(g, new THREE.ShaderMaterial({ ...add, uniforms: U, vertexShader: 'attribute float k; attribute vec3 col; uniform vec2 uRes; uniform vec3 uEye; varying vec4 a; void main(){ vec3 p=position; vec3 v=uEye-p; float d=length(v); p+=v/d*.25; a=vec4(col,smoothstep(120.,40.,d)*smoothstep(.4,1.8,d)); gl_Position=a.w>.01?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.); gl_PointSize=min(uRes.y*.6,uRes.y*k*projectionMatrix[1][1]/max(d,.6)); }', fragmentShader: 'varying vec4 a; void main(){ float r=length(gl_PointCoord*2.-1.), k=max(0.,1.-r); gl_FragColor=vec4(a.rgb*(k*k*k*.16+pow(k,16.)*.3)*a.w,1.); }' })), 5);
}
// The last of the storm: fine dry snow, only under open sky
function snow(n = 700) {
  const p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  return still(new THREE.Points(g, new THREE.ShaderMaterial({ ...blend, uniforms: U, vertexShader: `${HP} uniform sampler3D uVol; uniform vec3 uVo,uVs,uEye; uniform vec2 uRes; uniform float uT; varying vec4 c; void main(){ vec3 s=vec3(24.,14.,24.), o=uEye-s*vec3(.5,.42,.5), q=position*s+vec3(-uT*1.1+sin(uT*.7+position.y*40.)*.4,-uT*(.55+position.x*.45),uT*.5+cos(uT*.6+position.x*50.)*.4); vec3 w=o+mod(q-o,s); float up=step(33.,w.y), in_=1.;
 if(abs(w.x)<22.4&&abs(w.z)<8.8&&w.y<39.2) in_=0.; if(up>.5&&abs(w.x)<22.4&&w.x*w.z>-.3&&abs(w.z)<12.&&w.y<39.2) in_=0.; if((w.z<-30.&&w.y<4.2)||(w.x>50.4&&w.y<8.)) in_=0.; if(w.y<-4.2||(w.y<0.&&w.z<8.6)) in_=0.; float d=distance(w,uEye); vec3 L=vec3(.05,.06,.08); vec3 a=w; if(a.y>FOLD.x) a.y-=FOLD.y; else a.y=min(a.y,FOLD.z); if(a.y>-8.) L+=pow(texture(uVol,((a-uVo.xzy)*uVs.xzy).xzy).rgb,vec3(2.))*5.; c=vec4(vec3(.7,.76,.85)*L*1.5,in_*smoothstep(12.,6.,d)*smoothstep(.5,1.6,d)*.7); gl_Position=c.a>.01?projectionMatrix*viewMatrix*vec4(w,1.):vec4(2.,2.,2.,1.); gl_PointSize=uRes.y*(.005+.006*position.z)/max(d,1.)+1.; }`, fragmentShader: `${HP} uniform sampler2D uSky; uniform vec3 uSun,uEye; uniform vec2 uRes; uniform float uExp,uSkyRot; varying vec4 c; ${COMMON} void main(){ vec2 p=gl_PointCoord*2.-1.; gl_FragColor=vec4(film(c.rgb),c.a*smoothstep(1.,.2,dot(p,p))); }`, defines: { FOLD: `vec3(${A.light.fold.map(v => v.toFixed(2))})` } })), 6);
}
// Two ceiling lamps that are failing: the second panel of the lobby and one in the elevator. The light is baked, so their panels are dark there and this lays the light
// on top and lets it stutter: the panel, a glow round it and a pool on the floor, all one mesh. Nothing switches faster than 2.5 times a second.
function failing() {
  const P = [], N = [], I = []; for (let n = 0; n < 2; n++) for (let k = 0; k < 3; k++) { const b = P.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, y, 0); N.push(n, k); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(N, 2)); g.setIndex(I);
  const u = { uP: { value: [new THREE.Vector3(2.2, 3.555, -1.8), new THREE.Vector3()] }, uS: { value: [new THREE.Vector2(0.55, 0.27), new THREE.Vector2(0.27, 0.54)] }, uH: { value: new THREE.Vector2(0, 0) }, uR: { value: new THREE.Vector2(2.2, 1.1) }, uK: { value: new THREE.Vector2(1, 1) } };
  const m = still(new THREE.Mesh(g, new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, uniforms: u, vertexShader: `attribute vec2 k; uniform vec3 uP[2]; uniform vec2 uS[2],uH,uR,uK; varying vec3 q;
void main(){ int i=int(k.x+.5); vec3 p=uP[i]; vec2 c=position.xy; q=vec3(c,k.y); float on=i==0?uK.x:uK.y;
 if(k.y<.5) p+=vec3(c.x*uS[i].x,0.,c.y*uS[i].y); else if(k.y>1.5){ float r=i==0?uR.x:uR.y; p=vec3(p.x+c.x*r,(i==0?uH.x:uH.y)+.024,p.z+c.y*r); }
 vec4 v=viewMatrix*vec4(p,1.); if(k.y>.5&&k.y<1.5){ v=viewMatrix*vec4(p-vec3(0.,.12,0.),1.); v.xy+=c*.7; v.z+=.25; } q.z=k.y+floor(on*20.)*10.; gl_Position=on>.01?projectionMatrix*v:vec4(2.,2.,2.,1.); }`,
    fragmentShader: `varying vec3 q; void main(){ float on=floor((q.z+.5)/10.), kind=q.z-on*10.; float r=max(0.,1.-length(q.xy)); vec3 c=kind<.5?vec3(.62,.68,.72):vec3(.8,.88,1.)*(kind<1.5?r*r*.2:r*r*.11); gl_FragColor=vec4(c*min(1.,on/20.),1.); }` })), 5);
  return m;
}
// Lit for a few seconds, then it catches: one to three dropouts, now and then a long dark one. The buzz of the ballast comes with every strike.
function ballast() {
  let on = true, until = 3, burst = 0, k = 1;
  return { get k() { return k; }, step(t, dt, near) {
    if (t >= until) {
      on = !on; if (on) { until = t + (burst > 0 ? 0.2 + Math.random() * 0.25 : 2.5 + Math.random() * 6); const K = near > 0 && snd.kit(); if (K) { const now = K.ac.currentTime; K.tone(now, 0.32, 0.05 * near, 'sawtooth', 100, 99, 0.015); K.hiss(now, 0.07, 0.035 * near, 'bandpass', 3600, 2200, 2); } burst--; }
      else { if (burst <= 0) burst = 1 + (Math.random() * 3 | 0); until = t + (Math.random() < 0.18 ? 0.9 + Math.random() : 0.2 + Math.random() * 0.2); }
    }
    k += ((on ? 0.93 + 0.07 * Math.sin(t * 31) * Math.sin(t * 17) : 0) - k) * Math.min(1, dt * 28); return k;
  } };
}
// The floor the elevator is passing, in amber figures over its door: one mesh, its lit segments picked by the index
function indicator() {
  const P = [], SEG = []; const quad = (x0, y0, x1, y1) => { const b = P.length / 3; P.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0); return [b, b + 1, b + 2, b, b + 2, b + 3]; };
  for (const ox of [-0.075, 0.03]) { const l = ox - 0.036, r = ox + 0.036, h = 0.056, w = 0.015; SEG.push([quad(l, h - w, r, h), quad(r - w, 0, r, h), quad(r - w, -h, r, 0), quad(l, -h, r, -h + w), quad(l, -h, l + w, 0), quad(l, 0, l + w, h), quad(l, -w / 2, r, w / 2)]); }
  const arrow = [1, -1].map(d => { const b = P.length / 3; P.push(0.105, -0.035 * d, 0, 0.195, -0.035 * d, 0, 0.15, 0.042 * d, 0); return [b, b + 1, b + 2]; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffa23c, side: THREE.DoubleSide, toneMapped: false }));
  const DIGIT = ['012345', '12', '01346', '01236', '1256', '02356', '023456', '012', '0123456', '012356']; let was = '';
  m.show = (floor, way) => { const key = floor + ':' + way; if (key === was) return; was = key; const I = []; const tens = floor / 10 | 0; if (tens) for (const s of DIGIT[tens]) I.push(...SEG[0][s]); for (const s of DIGIT[floor % 10]) I.push(...SEG[1][s]); if (way) I.push(...arrow[way > 0 ? 0 : 1]); g.setIndex(I); };
  m.show(1, 0); m.frustumCulled = false; return m;
}
// What belongs to the work lift beside the cage itself: its two gates, the plate that folds down onto the roof, the ropes it hangs on, the landing on the street and the way through the parapet
function workLift(sc, view) {
  if (!A.mesh.s_land) return () => {}; const q = RIDES[1], put = (n, x, y, z) => { const m = sc.on(mesh(n)); m.position.set(x, y, z); return m; }, top = q.from[0], land = fixed(put('s_land', q.x, 0, q.z)), sill = fixed(put('s_sill', 22.2, top, q.z)), west = [-1, 1].map(s => [put('s_gatew', q.x - 1.17, 0, q.z), s]), east = put('s_gatee', q.x + 1.17, 0, 0), flap = put('s_flap', q.x - 1.1, 0, q.z), ropes = [-1, 1].map(s => put('s_rope', q.x, 0, q.z + s * 3.05)), S = rides.S[1], g = [0, 0]; let was = performance.now(); flap.rotation.order = 'YXZ';
  return (e, y) => {
    const now = performance.now(), dt = Math.min(0.1, (now - was) / 1000), h = rideY(1, S.end, S.t), near = Math.hypot(e.x - q.x, e.z - q.z); was = now; for (const k of [0, 1]) g[k] = Math.min(1, Math.max(0, g[k] + (view.open >> q.on & 1 && !S.t && S.end === k ? dt : -dt) / 0.8)); const [a, b] = g.map(u => u * u * (3 - 2 * u)), cage = near < 60 && Math.abs(h - y) < 60;
    for (const [m, s] of west) { m.position.set(q.x - 1.17, h, q.z + s * (0.6 + 1.2 * a)); m.visible = cage; } east.position.set(q.x + 1.17, h, -6.2 + 1.34 * b); flap.position.y = h; flap.rotation.z = -(1 - a) * 1.5; east.visible = flap.visible = cage;
    for (const r of ropes) { const from = h + 1.36; r.position.y = from; r.scale.y = Math.max(0.05, top + 1.95 - from); r.visible = near < 60; } land.visible = near < 60 && y < 30; sill.visible = near < 45 && y > 20;
  };
}
export class Scenery extends Rooms {
  constructor(view) {
    super(view); this.venues = venues(view); this.watch = watchScene(view.scene); this.watchPickups = watchPickups(view.scene); this.halos = this.on(halos()); this.snow = this.on(snow()); if (A.meta.fires?.length) this.fires = this.on(fires());
    const p = view.stat.s_panes; if (p) { p.material = glass(); p.renderOrder = 3; this.pieces = this.pieces.filter(q => q.m !== p); }
    this.sky = new Horizon(m => this.on(m), view.stat);
    this.rides = [view.stat.s_car, view.stat.s_stage].map(m => { if (m) { m.matrixAutoUpdate = true; this.pieces = this.pieces.filter(q => q.m !== m); } return m; });
    this.street = A.meta.lamps.filter(l => l.i >= 1.4 && l.p[1] < 30).map(l => ({ p: l.p, k: 0 }));
    this.cage = workLift(this, view); this.lamps = this.on(failing()); this.ballast = [ballast(), ballast()]; this.clock = performance.now(); if (this.rides[0]) { this.floor = indicator(); this.floor.position.set(0, 2.3, 1.436 - RIDES[0].z); this.rides[0].add(this.floor); }
  }
  // The eight street lamps nearest the eye gleam on wet ground and hang in the air (gfx.js, post.js). Each fades with distance, so none switches on in sight
  shine(e, y) {
    const L = this.street, out = y < -4.6 || y > 30 ? 0 : 1; for (const l of L) l.d = Math.hypot(l.p[0] - e.x, l.p[1] - e.y, l.p[2] - e.z); L.sort((a, b) => a.d - b.d); const edge = Math.min(48, L[8]?.d ?? 48);
    U.uLp.value.forEach((v, i) => { const l = L[i]; if (l) v.set(...l.p, out * 11 * Math.min(1, Math.max(0, (edge - l.d) / 8))); else v.w = 0; });
  }
  // the failing lamps and the floor indicator
  lift(e) {
    const now = performance.now(), dt = Math.min(0.1, (now - this.clock) / 1000), t = now / 1000, q = RIDES[0], s = rides.S[0], h = rideY(0, s.end, s.t), u = this.lamps.material.uniforms; this.clock = now;
    U.uBreaker.value+=((me.open>>12&1)-U.uBreaker.value)*(1-Math.exp(-dt*5));
    u.uP.value[1].set(q.x + 0.65, h + 2.343, q.z); u.uH.value.y = h;
    const hear = (p, floor) => Math.abs(e.y - 1.6 - floor) < 2.5 ? Math.max(0, 1 - Math.hypot(e.x - p.x, e.z - p.z) / 11) : 0;
    for (let i = 0; i < 2; i++) { const p = u.uP.value[i], floor = i ? h : 0, k = this.ballast[i].step(t, dt, hear(p, floor)); u.uK.value.setComponent(i, Math.abs(e.y - 1.6 - floor) < 3 ? k : 0); }
    if (this.floor) { const p = Math.min(1, Math.max(0, (s.t - 1) / 5)), k = p * p * (3 - 2 * p), up = s.end === 0; this.floor.show(s.t ? Math.round(up ? 1 + 13 * k : 14 - 13 * k) : s.end ? 14 : 1, s.t ? up ? 1 : -1 : 0); }
  }
  frame() {
    super.frame(); const e = this.v.cam.position, y = e.y - 1.6; this.venues(e,me.watch); this.watch(e,U.uT.value); this.watchPickups(me.watch); this.shine(e, y); this.lift(e); this.rides.forEach((m, i) => { if (!m) return; const q = RIDES[i], s = rides.S[i], h = rideY(i, s.end, s.t); m.position.set(q.x, h, q.z); m.visible = Math.abs(h - y) < (q.closed ? 6 : 60) && Math.hypot(e.x - q.x, e.z - q.z) < 60; }); this.cage(e, y);
    const insideBowling=e.z< -30.7 && e.x> -27.9 && e.x<18.8 && e.y<4.1;
    const insideLibrary=e.x>51.5 && e.x<95.9 && e.z> -7.5 && e.z<9.5 && e.y<7.8;
    const enclosed=insideBowling&&!(e.x< -12&&e.z< -62.8)&&!this.seen.intersectsBox(bowlingDoor)&&!this.seen.intersectsBox(patioDoor) ||
      insideLibrary&&(e.y>4.1||e.y<0||!this.seen.intersectsBox(libraryDoor));
    if(enclosed)for(const p of this.pieces)p.m.visible=false;
    this.snow.geometry.setDrawRange(0, LOW ? 220 : 700); this.zone = zoneOf(e.x, e.z, y); this.snow.visible = !enclosed && this.zone !== 5 && this.zone !== 6; this.sky.show(this.snow.visible);
  }
}
