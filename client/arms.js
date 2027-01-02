// First person hands and guns. Everything is spring driven, so weight comes from physics, not canned clips.
import { finishTier } from '../shared/weapon-finishes.js';
import { viewMaterial, magazinePose } from './weapon-material.js';
import * as THREE from 'three';
import { A, U, mesh, LOW } from './gfx.js';
import { me, gun, look, held, armed } from './state.js';
import { GUNS, BLADE } from '../shared/guns.js';
import { NINJA } from './palette.js';
import { Brass } from './brass.js';
import { wire } from './wire.js';
import { lit, hullGeo } from './fx.js';
import { clamp, lerp } from '../shared/world.js';
const { sin, cos, exp, PI, max, min, abs } = Math, damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, bell = (u, a, b, c, d) => ease((u - a) / (b - a)) * (1 - ease((u - c) / (d - c)));
// spent case size and where it leaves the gun, for the guns that throw brass (the pistol carries its own port)
const CASE = { pistol: [1.15], ar: [1.35, 0.022, 0.012, -0.02], smg: [1.1, 0.02, 0.008, -0.03], lmg: [1.6, 0.032, 0.0, -0.02], minigun: [1.6, 0.05, -0.05, 0.05], ppsh: [1.05, 0.004, 0.03, -0.06], garand: [1.75, 0.016, 0.02, -0.03], scar: [1.35,.025,.018,-.025], ak: [1.35, 0.02, 0.012, -0.03] };
// how long a gun takes to come up, in seconds: the heavy ones are hauled, not flicked
const HAUL = { gale: 0.46, lodestone: 0.48, double: 0.38, garand: 0.4, ppsh: 0.38, ak: 0.38 }, RACK = { scar:1, ppsh: 1, ak: 1 }, TWO = { gale: 1, lodestone: 1 };
const HIP = { pistol: [0.052, -0.062, -0.3], magnum: [0.08, -0.098, -0.43], minigun: [0.14, -0.2, -0.36], shotgun: [0.088, -0.102, -0.34], sniper: [0.085, -0.108, -0.32], storm: [0.092, -0.1, -0.36], crossbow: [0.09, -0.105, -0.34], lmg: [0.092, -0.115, -0.34], smg: [0.085, -0.1, -0.36], ppsh: [0.088, -0.1, -0.35], double: [0.088, -0.1, -0.35], garand: [0.088, -0.104, -0.34], ak: [0.088, -0.104, -0.35], gale: [0.104, -0.13, -0.38], lodestone: [0.1, -0.125, -0.38] }, EYE = { pistol: 0.32, magnum: 0.38, sniper: 0.24, shotgun: 0.2, minigun: 0.3, crossbow: 0.2 };
// The thrower strapped to the left forearm: a short barrel, a drum of wire and the saddle under them
function launcher() {
  const g = new THREE.Group(), m = new THREE.ShaderMaterial({ vertexShader: 'varying vec3 n,p; void main(){ n=normalize(normalMatrix*normal); p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 n,p; float h(vec3 q){ return fract(sin(dot(floor(q*420.),vec3(12.9,78.2,37.7)))*43758.5); } void main(){ vec3 N=normalize(n); float s=pow(max(0.,dot(N,normalize(vec3(-.3,.8,.5)))),14.),d=.5+.5*N.y; gl_FragColor=vec4(vec3(.07,.078,.09)*(.45+d*.8)*(.86+.22*h(p))+vec3(.42,.47,.55)*s*.55,1.); }' });
  const add = (geo, x, y, z, rx = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, 0, rz); q.frustumCulled = false; g.add(q); }; const c = (a, b, l, n = 14) => new THREE.CylinderGeometry(a, b, l, n);
  add(c(0.011, 0.013, 0.13), 0, 0.075, -0.02, PI / 2); add(c(0.0155, 0.0155, 0.022), 0, 0.075, -0.078, PI / 2); add(c(0.027, 0.027, 0.022, 20), 0, 0.074, 0.066, 0, PI / 2); add(c(0.03, 0.03, 0.004, 20), -0.013, 0.074, 0.066, 0, PI / 2); add(c(0.03, 0.03, 0.004, 20), 0.013, 0.074, 0.066, 0, PI / 2); add(new THREE.BoxGeometry(0.03, 0.012, 0.13), 0, 0.058, 0.02); g.children.forEach(o => { o.scale.multiplyScalar(0.62); o.position.multiplyScalar(0.62); o.position.y += 0.006; }); return g;
}
// A restrained forged conversion for the first-person G19. It is parented to
// the slide so the ported muzzle and receiver cuts follow its reload stroke.
function forgePistolDetail() {
  const pos=[],norm=[],colors=[],steel=0x30383b,edge=0x687276,dark=0x101416,brass=0xc9974e;
  // Single draw for the machined pieces, lit independently of hands and sleeves.
  const add=(geo,color,x,y,z,rx=0,ry=0,rz=0)=>{
    geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)).setPosition(x,y,z));
    const a=geo.toNonIndexed().attributes,c=new THREE.Color(color);
    pos.push(...a.position.array);norm.push(...a.normal.array);
    for(let i=0;i<a.position.count;i++)colors.push(c.r,c.g,c.b);
  };
  const barrel = (r0, r1, len, z, mat) => add(new THREE.CylinderGeometry(r0, r1, len, 18), mat, 0, 0, z, PI / 2);
  // The slide ends at -114 mm. Keep the flutes outside that envelope.
  barrel(.0082,.0088,.024,-.125,steel);
  barrel(.009,.009,.002,-.136,brass);
  barrel(.0054,.0054,.0012,-.1373,dark);
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    add(new THREE.CylinderGeometry(.0008,.0008,.018,6),dark,cos(a)*.0084,sin(a)*.0084,-.125,PI/2);
  }
  // Rear selector bezel and overlapping bronze-edged slide serrations.
  add(new THREE.TorusGeometry(.0046,.00055,6,24),brass,0,-.0009,.0692);
  for(const side of [-1,1]){
    add(new THREE.BoxGeometry(.0006,.0012,.081),brass,side*.0128,-.0025,-.023);
    for(let i=0;i<7;i++){
      const z=.054-i*.0054;
      add(new THREE.BoxGeometry(.0018,.013,.0047),steel,side*.013,0,z,.34);
      add(new THREE.BoxGeometry(.00195,.012,.0008),brass,side*.013,0,z+.0018,.34);
    }
  }
  const geo=new THREE.BufferGeometry();
  for(const [name,v] of [['position',pos],['normal',norm],['color',colors]])geo.setAttribute(name,new THREE.Float32BufferAttribute(v,3));
  return new THREE.Mesh(geo,new THREE.ShaderMaterial({vertexColors:true,
    vertexShader:'varying vec3 n,c;void main(){n=normalMatrix*normal;c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 n,c;void main(){vec3 N=normalize(n);float h=max(0.,dot(N,normalize(vec3(-.45,.72,.55))));gl_FragColor=vec4(sqrt(c*(.42+.58*h))+.37*pow(h,26.),1.);}'
  }));

}
// where a part of a gun lies, in the gun's own metres
function extent(g) { const p = g.attributes.position, f = g.fit, lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < p.count; i++) for (let k = 0; k < 3; k++) { const v = p.getComponent(i, k) * f.w + f.getComponent(k); lo[k] = min(lo[k], v); hi[k] = max(hi[k], v); } return { lo, hi, at: lo.map((v, k) => (v + hi[k]) / 2), tip: tipOf(p, f, lo, hi) }; }
// the end of the handle: what sticks out furthest to the side
function tipOf(p, f, lo, hi) { const side = hi[0] > -lo[0] ? 0 : 1, x = side ? lo[0] : hi[0], q = [0, 0, 0]; let n = 0; for (let i = 0; i < p.count; i++) if (abs(p.getX(i) * f.w + f.x - x) < 0.005) { n++; q[0] += p.getX(i) * f.w + f.x; q[1] += p.getY(i) * f.w + f.y; q[2] += p.getZ(i) * f.w + f.z; } return q.map(v => v / n); }
export class Arms {
  constructor(view) {
    this.view = view; this.finish={value:0}; this.team = { value: new THREE.Vector3(.26, .27, .29) }; const x = this.x = { uG2W: { value: new THREE.Matrix4() }, uForge: { value: new THREE.Vector3() }, uTeam: this.team }, M = (n, role = 'arm') => { const [defines,uniforms]=viewMaterial(role,x);
      if (__ZENITH__ && /^minigun(_|$)/.test(n)) defines.ROTARY='';
      if(/^scar(_|$)/.test(n)){ defines.CAMO=''; uniforms.uFinish=this.finish; }
      const m=mesh(n,defines,uniforms); m.frustumCulled = false; return m; }; this.root = new THREE.Group(); this.root.rotation.order = 'YXZ'; view.gunScene.add(this.root); this.g = {};
    for (const q of GUNS) { const o = new THREE.Group(), r = { o, def: A.meta.guns[q.id], body: M(q.id,'weapon') }; o.add(r.body); if(q.id==='scar'){ const dot=new THREE.Mesh(new THREE.CircleGeometry(.00165,16),new THREE.MeshBasicMaterial({color:0xff2414,depthTest:false,depthWrite:false,toneMapped:false})); dot.position.set(0,.082,-.029); dot.renderOrder=6; o.add(dot); r.dot=dot; const lens=new THREE.Mesh(new THREE.PlaneGeometry(.031,.029),new THREE.MeshBasicMaterial({color:0x678487,transparent:true,opacity:.055,depthWrite:false,side:THREE.DoubleSide}));lens.position.set(0,.082,-.03);o.add(lens); } if (A.mesh[q.id + '_s']) o.add(r.s = M(q.id + '_s','weapon')); if (A.mesh[q.id + '_m']) o.add(r.m = M(q.id + '_m','weapon')); if (r.m) r.mb = extent(A.mesh[q.id + '_m']); if (r.s) r.sb = extent(A.mesh[q.id + '_s']); if (__ZENITH__ && q.id === 'pistol' && r.s) { r.forgeDetail = forgePistolDetail(); r.forgeDetail.visible = false; r.s.add(r.forgeDetail); } o.visible = false; this.root.add(o); this.g[q.id] = r; }
    this.R = M('handR', 'arm'); this.L = M('handL', 'arm'); this.C = M('handC', 'arm'); for (const h of [this.R, this.L, this.C]) { h.rotation.order = 'YXZ'; this.root.add(h); } this.blade = new THREE.Group(); this.blade.rotation.order = 'YXZ'; const k = M('katana', 'blade'); k.rotation.x = PI / 2; k.position.y = 0.14; this.blade.add(k); this.bh = M('handR', 'arm'); this.bh.scale.setScalar(0.82); this.blade.add(this.bh); view.gunScene.add(this.blade);
    if (__WIRE__) { const arm = M('handL', 'arm'), along = new THREE.Vector3(0.3, 0.39, -0.87).normalize(), ahead = new THREE.Vector3(0, 0, -1); this.W = new THREE.Group(); this.W.add(arm); arm.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(along, ahead), 0.8); this.W.rotation.order = 'YXZ'; this.W.visible = false; this.wrist = new THREE.Vector3(); this.wd = new THREE.Vector3(); this.reelGun = launcher(); this.reelGun.quaternion.setFromUnitVectors(ahead, along); this.reelGun.position.set(-0.062, -0.088, 0.12); arm.add(this.reelGun); this.arm = arm; view.gunScene.add(this.W); }
    this.flash = this.makeFlash(); this.root.add(this.flash); this.run = 0; this.dip = 0; this.sx = this.sy = this.vx = this.vy = 0; this.tilt = 0; this.spin = 0; this.reach = 0; this.shown = null; this.raise = 0; this.hot = 0; this.climb = 0; this.puffT = 0; this.shots = 0; this.brass = new Brass(view.scene); this.wisp = this.makeWisp(); this.root.parent.add(this.wisp); this.v = new THREE.Vector3(); this.guard = [0, 0, 0, 0, 0, 0]; this.jolt = [0, 0, 0, 0, 0, 0]; this.turn = [0, 0, 0]; this.lh = [0, 0, 0]; this.left = new Float64Array(9); this.mag = [0, 0, 0, 0]; this.rh = [0, 0, 0, 0, 0, 0, 0]; this.was = -1; this.open = 0; this.turnM = 0; this.crank = 0;
    this.dim = { value: new THREE.Vector3(1, 1, 1) }; this.shells = [0, 1].map(() => { const m = new THREE.Mesh(hullGeo(), new THREE.ShaderMaterial({ uniforms: { dim: this.dim }, vertexShader: 'attribute vec3 color; varying vec3 n,c; void main(){ c=color; n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 n,c; uniform vec3 dim; void main(){ vec3 N=normalize(n); gl_FragColor=vec4(c*dim*(.55+.45*N.y+1.3*pow(max(0.,dot(N,normalize(vec3(-.3,.75,.6)))),20.)),1.); }' })); m.frustumCulled = false; m.visible = false; this.root.add(m); return m; });
  }
  // four blades along the barrel and one flower across it. `sd` reshapes it every shot, `kind` picks how many points the flower has.
  makeFlash() {
    const g = new THREE.BufferGeometry(), p = [], u = [], ix = [], quad = (a, b, c, d, u0) => { const n = p.length / 3; p.push(...a, ...b, ...c, ...d); u.push(u0, 0, u0 + 1, 0, u0 + 1, 1, u0, 1); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    for (let i = 0; i < 4; i++) { const a = i * PI / 4, c = cos(a) * 0.075, s = sin(a) * 0.075; quad([-c, -s, 0.004], [c, s, 0.004], [c, s, -0.26], [-c, -s, -0.26], 0); } quad([-0.11, -0.11, -0.012], [0.11, -0.11, -0.012], [0.11, 0.11, -0.012], [-0.11, 0.11, -0.012], 2);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { k: { value: 1 }, sd: { value: 0 }, pts: { value: 5 }, tint: { value: new THREE.Vector3(1, 0.62, 0.25) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float k,sd,pts; uniform vec3 tint; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23))+sd)*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float f,core; if(v.x>1.5){ vec2 q=vec2(v.x-2.,v.y)*2.-1.; float a=atan(q.y,q.x),r=length(q),w=n(vec2(cos(a),sin(a))*2.2+sd); float s=.2+.34*w+.5*w*pow(abs(cos(a*pts*.5+sd)),7.); float t=n(q*7.+sd*3.); f=pow(max(0.,1.-r/s),1.35)*(.75+.7*t); core=exp(-r*r*34.); }
 else { float x=abs(v.x*2.-1.),t=n(vec2(v.x*7.,v.y*9.-sd)),w=mix(.2,.62,smoothstep(0.,.3,v.y))*(1.-smoothstep(.3,1.,v.y))*(.6+.8*t); f=pow(max(0.,1.-x/max(w,.01)),1.3)*(1.-v.y)*(.7+.6*t); core=exp(-x*x*60.)*max(0.,1.-v.y*2.6); }
 vec3 c=tint*tint*f*1.5+tint*pow(f,2.)*1.1+vec3(1.,.93,.8)*(core*1.1+pow(f,4.)*.6); gl_FragColor=vec4(c*k,1.); }` })); m.frustumCulled = false; m.renderOrder = 5; return m;
  }
  // smoke curling off a hot muzzle
  makeWisp() { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.17, 1, 1).translate(0, 0.08, 0), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, uT: U.uT }, transparent: true, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float k,uT; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float y=v.y,x=v.x*2.-1.,a=0.; for(float i=0.;i<2.;i++){ float c=(n(vec2(i*7.+1.,y*2.4-uT*1.5))-.5)*1.7*y+(n(vec2(i*3.+9.,y*6.-uT*2.6))-.5)*.5*y,w=.05+.24*y; a+=exp(-pow((x-c)/w,2.))*(.35+.65*n(vec2(x*3.+i*5.,y*7.-uT*3.))); } a*=smoothstep(0.,.05,y)*pow(1.-y,1.4)*k*(1.-x*x); gl_FragColor=vec4(vec3(.78,.75,.72),a*.34); }` })); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; return m; }
  setColor(i) { const c = NINJA[i]; this.team.value.set((c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255); }
  frame(dt, t, view) {
    const h = held(), id = h.def.id, r = this.g[id], D = r.def, g = h.def; for (const k in this.g) this.g[k].o.visible = k === id && !me.turret; if (this.shown !== id) { this.shown = id; this.raise = 1; } this.raise = max(0, this.raise - dt / (HAUL[id] || 0.32));
    this.finish.value=finishTier(me.watch?.stage,h.up); if(r.dot) r.dot.visible=gun.ads>.15; if(r.forgeDetail) r.forgeDetail.visible=!!h.up;
    const run = this.run = damp(this.run, me.sprint && gun.swap <= 0 ? 1 : 0, 9, dt), z = gun.ads * gun.ads * (3 - 2 * gun.ads) * (D.spin ? 0.3 : 1), scoped = g.scope && gun.ads > 0.82; this.x.uG2W.value.copy(view.cam.matrixWorld); this.x.uForge.value.set(...(h.up ? [0.25, 0.9, 1.6] : [0, 0, 0]));
    // inertia: the gun lags behind the eye, then catches up
    const kx = clamp(look.dx / max(dt, 0.004), -7, 7) * 0.011, ky = clamp(look.dy / max(dt, 0.004), -7, 7) * 0.011; this.vx += ((kx - this.sx) * 130 - this.vx * 17) * dt; this.vy += ((ky - this.sy) * 130 - this.vy * 17) * dt; this.sx += this.vx * dt; this.sy += this.vy * dt; const sway = 1 - z * 0.78;
    this.dip = damp(this.dip, me.land + (me.air ? clamp(-me.vy * 0.05, -0.35, 0.4) : 0), 12, dt); this.tilt = damp(this.tilt, me.lean, 7, dt); const mv = me.sway * (1 - z * 0.86), b = me.bob, q = gun.quick;
    const fast = g.gap < 0.07, hip = HIP[id] || D.hip || [0.086, -0.104, -0.35], tall = view.h > view.w ? 0.62 : 1; let x = lerp(hip[0] * tall, 0, z), y = lerp(hip[1], -D.sight, z), zz = lerp(hip[2], -(D.eye || EYE[id] || 0.21), z), rx = 0, ry = lerp(0.035, 0, z), rz = lerp(-0.02, 0, z);
    x += sin(b) * 0.011 * mv - this.sx * 0.35 * sway + this.tilt * -0.012 * (1 - z); y += -Math.abs(cos(b)) * 0.012 * mv + 0.006 * mv + this.sy * 0.3 * sway - this.dip * 0.055 + sin(t * 1.6) * 0.0016 * (1 - z); ry += this.sx * 1.25 * sway + sin(b) * 0.012 * mv; rx += this.sy * 1.1 * sway + cos(b * 2) * 0.007 * mv - this.dip * 0.1 + cos(t * 1.6) * 0.0025; rz += -this.tilt * 0.07 * (1 - z * 0.6) + sin(b) * 0.02 * mv + this.sx * 0.6 * sway;
    if (run > 0.01) { const s = sin(b), c2 = cos(b * 2); x += run * (-0.02 + s * 0.03); y += run * (-0.012 + c2 * 0.012); zz += run * 0.03; ry += run * (0.6 + s * 0.09); rx += run * (-0.1 + c2 * 0.03); rz += run * (0.24 + s * 0.05); }
    // recoil: shove, climb, twist
    const burst = gun.bolt < g.gap * 1.6 && gun.run > 1; this.climb = damp(this.climb, burst ? min(1, gun.run / 11) : 0, burst ? 7 : 4.5, dt); const wob = this.climb * (1 - z * 0.72), kk = gun.kick * (1 - z * 0.35), kr = gun.kick * (id === 'magnum' ? 2.6 : id === 'pistol' ? 1.25 : id === 'ak' ? 1.05 : g.auto ? 0.75 : 1.4); if (id === 'pistol') { rx += wob * 0.075 + sin(t * 71) * wob * 0.006; ry += sin(t * 9.1) * wob * 0.014 + sin(t * 57) * wob * 0.004; rz += sin(t * 6.3 + 1) * wob * 0.02; y += wob * 0.006; zz += wob * 0.012; } if (id === 'ppsh') { rx += wob * 0.085 + sin(t * 97) * wob * 0.007; ry += sin(t * 11) * wob * 0.012 + sin(t * 83) * wob * 0.005; rz += sin(t * 7.1) * wob * 0.022; y += wob * 0.008 + sin(t * 101) * wob * 0.0012; zz += wob * 0.014; } else if (id === 'ak') { rx += wob * 0.05; rz += sin(t * 5) * wob * 0.016; zz += wob * 0.022; }
    zz += kk * 0.55; rx += kr * (1 - z * 0.55); y += kk * 0.04 * (1 - z); rz += gun.twist * (1 - z * 0.7);
    const sw = gun.swap > 0 ? (gun.want >= 0 ? 1 - ease((gun.swap - 0.21) / 0.21) : ease(gun.swap / 0.21)) : 0, down = max(sw, ease(this.raise)); y -= down * 0.26; rx -= down * 0.7; rz += down * 0.35; if (me.down) { rz += 0.5 * me.fall; y -= 0.02 * me.fall; }
    // reload: tilt it in, left hand strips the magazine, slaps in a new one, racks it
    const L0 = D.cup ? D.right : D.left; let lh = this.lh, lr = null, mag = this.mag; lh[0] = L0[0]; lh[1] = L0[1]; lh[2] = L0[2]; mag[0] = mag[1] = mag[2] = mag[3] = 0; let cyc = 0, roll = 0, cup = !!D.cup; const quick = me.perks & 2 ? 0.5 : 1, u = gun.reload > 0 ? 1 - gun.reload / (g.reload * quick) : -1, K = this.left, k0 = x, k1 = y, k2 = zz, k3 = rx, k4 = ry, k5 = rz;
    const rh = this.rh; rh[6] = 0; this.turnM = 0; this.open = 0; for (const s of this.shells) s.visible = false; const NEW = RACK[id] || TWO[id] || id === 'garand' || id === 'double';
    if (u < 0) this.was = -1;
    if (u >= 0) {
      const lean = bell(u, 0, 0.16, 0.82, 1); if (D.spin) { y -= lean * 0.1; rx -= lean * 0.35; rz += lean * 0.4; }
      else if (D.pump || id === 'crossbow') { rx += lean * 0.32; rz += lean * 0.42; y -= lean * 0.02; const n = D.pump ? 5 : 3, c = clamp((u - 0.14) / 0.66, 0, 0.9999) * n, f = c % 1, o = bell(u, 0.08, 0.16, 0.8, 0.9); lh = [lerp(lh[0], 0.0, o), lerp(lh[1], -0.075 - sin(f * PI) * 0.07, o), lerp(lh[2], -0.03 + sin(f * PI) * 0.05, o)]; if (u > 0.86) cyc = bell(u, 0.86, 0.91, 0.92, 0.98); if (r.m) mag[1] = -bell(u, 0.05, 0.12, 0.55, 0.75) * 0.5; }
      else if (NEW) { const J = this.jolt; J.fill(0); cyc = this.work(id, u, g.cues, r, D, h.ammo, lean, lh, mag, J, view); this.was = u; x += J[0]; y += J[1]; zz += J[2]; rx += J[3]; ry += J[4]; rz += J[5]; if (id === 'garand') lr = null; }
      else if (D.down) { const J = this.jolt; cyc = this.swapMag(u, h.ammo.mag === 0, lean, D, lh, mag, lr = this.turn, J); x += J[0]; y += J[1]; zz += J[2]; rx += J[3]; ry += J[4]; rz += J[5]; }
      else if (id === 'magnum') { cup = false; rx += lean * 0.55; rz += lean * -0.35; roll = bell(u, 0.12, 0.24, 0.72, 0.84); const o = bell(u, 0.2, 0.32, 0.68, 0.8); lh = [lerp(lh[0], -0.05, o), lerp(lh[1], -0.03 - sin(u * 26) * 0.02, o), lerp(lh[2], 0.04, o)]; }
      else if (id === 'sniper') { rx += lean * 0.12; rz += lean * 0.3; const o = bell(u, 0.12, 0.24, 0.72, 0.84), f = (clamp((u - 0.2) / 0.5, 0, 0.999) * 5) % 1; cyc = bell(u, 0.06, 0.14, 0.84, 0.94); lh = [lerp(lh[0], 0, o), lerp(lh[1], 0.05 + sin(f * PI) * 0.03, o), lerp(lh[2], 0.02, o)]; }
      else { rx += lean * 0.2 + bell(u, 0.62, 0.67, 0.68, 0.76) * 0.09; rz += lean * (D.cup ? 0.2 : 0.42); ry -= lean * 0.12; x -= lean * 0.03; y += lean * 0.02; const m0 = D.cup ? [0, -0.11, 0.04] : [0, -0.12, id === 'storm' ? -0.035 : -0.045], grab = bell(u, 0.08, 0.22, 0.68, 0.8), pull = u < 0.45 ? ease((u - 0.24) / 0.16) : 1 - ease((u - 0.5) / 0.16), away = [-0.03 * pull, -0.32 * pull, 0.07 * pull]; mag = [away[0], away[1], away[2], pull]; lh = lh.map((v, i) => lerp(v, m0[i] + away[i], grab)); if (r.s) cyc = bell(u, 0.8, 0.86, 0.87, 0.94); }
    }
    // A reload cut short by the katana, a swap or a fall lets go over a moment instead of snapping straight
    if (u >= 0) { K[0] = x - k0; K[1] = y - k1; K[2] = zz - k2; K[3] = rx - k3; K[4] = ry - k4; K[5] = rz - k5; for (let i = 0; i < 3; i++) K[6 + i] = lh[i] - L0[i]; }
    else { const k = exp(-13 * dt); for (let i = 0; i < 9; i++) K[i] *= k; x += K[0]; y += K[1]; zz += K[2]; rx += K[3]; ry += K[4]; rz += K[5]; for (let i = 0; i < 3; i++) lh[i] += K[6 + i]; }
    const since = gun.bolt; if (since < 1 && u < 0) { if (D.pump) { const c = bell(since, 0.16, 0.28, 0.34, 0.5); cyc = max(cyc, c); rx += c * 0.05; rz += c * 0.05; } else if (id === 'sniper') { cyc = max(cyc, bell(since, 0.3, 0.45, 0.6, 0.8)); rz += bell(since, 0.24, 0.4, 0.66, 0.86) * 0.14 * (1 - z * 0.6); } else if (id === 'ppsh') cyc = h.ammo.mag === 0 ? 0 : 1 - bell(since, 0, 0.016, 0.018, min(0.05, g.gap)); else if (id === 'ak' || TWO[id]) cyc = max(cyc, bell(since, 0, 0.018, 0.03, id === 'ak' ? 0.085 : 0.5)); else if (id !== 'double' && !D.spin && D.travel) cyc = max(cyc, h.ammo.mag === 0 ? 1 : 1 - ease(since / min(0.07, g.gap * 0.86))); }
    if (since >= 1 && u < 0 && ((D.down || id === 'garand') && h.ammo.mag === 0 || id === 'ppsh' && h.ammo.mag > 0)) cyc = 1;
    if (r.s) { r.s.position.set(0, 0, cyc * (D.travel || 0)); if (D.spin) { this.spin += gun.spin * dt * 34; r.s.rotation.z = this.spin; } if (id === 'magnum') { const a = (gun.shots % 6) * PI / 3 - ease(since / 0.12) * PI / 3 + PI / 3; r.s.position.set(roll * -0.036, D.spinAt[1] - roll * 0.012, 0); r.s.rotation.z = a; r.s.children.length || 0; r.s.position.x -= sin(-a) * -D.spinAt[1] * 0; r.s.position.y += 0; r.s.position.x += sin(a) * D.spinAt[1]; r.s.position.y -= cos(a) * D.spinAt[1]; } }
    if (r.s && TWO[id] && D.spinAt) { const p = D.spinAt, a = this.crank; r.s.rotation.z = a; r.s.position.set((p[0] || 0) - (cos(a) * (p[0] || 0) - sin(a) * p[1]), p[1] - (sin(a) * (p[0] || 0) + cos(a) * p[1]), cyc * (D.travel || 0)); }
    if (r.s && id === 'double') { const Q = g.cues; if (r.m) r.m.visible = u < Q[0] + 0.015 || u > Q[2] + 0.01; const a = -this.open * 0.66, [hy, hz] = D.hinge || [-0.03, -0.09]; r.s.rotation.x = a; r.s.position.set(0, hy - (cos(a) * hy - sin(a) * hz), hz - (sin(a) * hy + cos(a) * hz)); if (r.m) { r.m.rotation.copy(r.s.rotation); r.m.position.copy(r.s.position); } }
    if (D.pump) lh[2] += cyc * D.travel; if (r.m && id !== 'double') { r.m.position.set(mag[0], mag[1], mag[2]); r.m.rotation.z = mag[3] * 0.25; r.m.rotation.x = this.turnM; if (this.turnM) { const py = r.mb.hi[1], pz = r.mb.lo[2], c = cos(this.turnM), s = sin(this.turnM); r.m.position.y += py - (py * c - pz * s); r.m.position.z += pz - (py * s + pz * c); } r.m.visible = !(mag[1] < (D.down ? -0.4 : -0.27) && u < 0.5) && !(id === 'garand' && !(u < 0 ? h.ammo.mag > 0 : u < g.cues[0] ? h.ammo.mag > 0 : u > 0.32)) && !(id === 'crossbow' && h.ammo.mag <= 0 && u < 0.6); }
    const steel = armed(h), blade = gun.blade > 0 ? 1 - gun.blade / BLADE.gap : -1, off = blade >= 0 ? bell(blade, 0, 0.14, 0.72, 1) : 0; y -= off * 0.2; rz += off * 0.5; x += off * 0.05;
    this.root.position.set(x, y, zz); this.root.rotation.set(rx, ry, rz); this.root.visible = !scoped && !me.turret && !steel; this.reach = damp(this.reach, 0, 5, dt); const rr = this.reach; this.R.position.set(...D.right); if (id === 'sniper' && cyc > 0.02) { this.R.position.x += bell(cyc, 0, 0.3, 1, 2) * 0.02; this.R.position.y += cyc * 0.06; this.R.position.z += cyc * 0.05; } this.R.rotation.set(D.tilt || (D.over ? 0.1 : 0), 0, 0); if (rh[6] > 0) { const k = rh[6], P = this.R.position, Z = this.R.rotation; P.set(lerp(P.x, rh[0], k), lerp(P.y, rh[1], k), lerp(P.z, rh[2], k)); Z.set(rh[3] * k, rh[4] * k, rh[5] * k); }
    if (D.over) lr = [0.2, 0, PI];
    // Centre of the rubber carry bar, in receiver space. Keep the hand on
    // it even while interacting instead of extending through the barrels.
    if (__ZENITH__ && id==='minigun') { lh[1]=.133; lh[2]=0; }
     const H = cup ? this.C : this.L, o = cup ? this.L : this.C; o.visible = false; H.visible = !off; H.position.set(lh[0], lh[1] + (D.over?0:rr * 0.03), lh[2] - (D.over?0:rr * 0.12)); if (lr) H.rotation.set(lr[0], lr[1], lr[2]); else H.rotation.set(0, 0, 0);
    this.effects(dt, id, g, h, D, z, view, scoped, fast);
    if (__WIRE__) this.throwArm(dt, t, view, H, tall);
    this.blade.visible = (blade >= 0 || steel) && !me.turret; const G = this.guard; if (steel) {      // carried low and across, edge up, breathing and swinging with the steps
      const tl = tall; G[0] = 0.285 * tl + sin(b) * 0.014 * mv - this.sx * 0.35 + run * 0.03; G[1] = -0.262 - Math.abs(cos(b)) * 0.014 * mv + this.sy * 0.3 - this.dip * 0.06 + sin(t * 1.6) * 0.003 - down * 0.4; G[2] = -0.52; G[3] = -0.62 + this.sy * 0.8 + cos(b * 2) * 0.01 * mv - down * 0.6 - run * 0.35; G[4] = 0.12 + this.sx * 1.1 + run * 0.35; G[5] = 0.40 - this.tilt * 0.07 + sin(b) * 0.03 * mv; }
    if (steel && blade < 0) { this.blade.position.set(G[0], G[1], G[2]); this.blade.rotation.set(G[3], G[4], G[5]); }
    if (blade >= 0) { const s = ease(blade / 0.5), w = 1 - ease(blade / 0.18), o = ease((blade - 0.6) / 0.4); this.blade.position.set(lerp(0.3, -0.2, s) + w * 0.1, lerp(-0.08, -0.2, s) - w * 0.2 - o * 0.45, -0.46 - sin(s * PI) * 0.14); this.blade.rotation.set(lerp(0.45, 0.05, s) - sin(s * PI) * 0.35, lerp(-0.25, 0.4, s), lerp(-0.85, 1.05, s)); if (steel) { const k = 1 - bell(blade, 0, 0.12, 0.66, 1), B = this.blade; B.position.set(lerp(B.position.x, G[0], k), lerp(B.position.y, G[1], k), lerp(B.position.z, G[2], k)); B.rotation.set(lerp(B.rotation.x, G[3], k), lerp(B.rotation.y, G[4], k), lerp(B.rotation.z, G[5], k)); } } void q;
  }
  // The left arm throws the wire: up and straight at the anchor, a hard kick back as the hook leaves, then it takes the strain
  throwArm(dt, t, view, H, tall) {
    const a = ease(wire.arm), W = this.W; W.visible = a > 0.02; if (!W.visible) return; H.visible = false; const d = this.wd; if (wire.out) { d.set(...wire.p).sub(view.cam.position).applyQuaternion(view.cam.quaternion.clone().invert()); d.normalize(); } const yaw = clamp(Math.atan2(-d.x, -d.z), -0.9, 0.9), pit = clamp(Math.asin(clamp(d.y, -1, 1)), -0.7, 1.1), hum = wire.on ? 0.0022 : 0, k = wire.kick;
    W.position.set(lerp(-0.2, -0.125 * tall, a) - sin(yaw) * 0.05 + sin(t * 83) * hum, lerp(-0.34, -0.1, a) + sin(pit) * 0.07 + k * 0.012 + cos(t * 97) * hum, lerp(-0.2, -0.44, a) + k * 0.09 + (wire.on ? -0.03 : 0)); W.rotation.set(pit * 0.8 + k * 0.16 - (1 - a) * 0.7, yaw * 0.8 - 0.05, 0.25); W.updateMatrixWorld(true); this.world(this.wrist.set(0, 0.0525, -0.056).applyMatrix4(this.reelGun.matrixWorld), view);
  }
  // The pistol's reload, u from 0 to 1: the empty magazine drops free, the left hand comes up with a full one, seats it with a slap, and the slide goes home.
  swapMag(u, empty, lean, D, lh, mag, lr, J) {
    const d = D.down, drop = clamp((u - 0.13) / 0.17, 0, 1), up = ease((u - 0.36) / 0.2), seat = ease((u - 0.57) / 0.05), slap = bell(u, 0.595, 0.615, 0.62, 0.72), go = bell(u, 0.79, 0.805, 0.81, 0.92), fresh = u > 0.33, away = fresh ? 1 - up : 0, out = fresh ? lerp(0.32, 0.085, up) - 0.085 * seat : drop * drop * 0.55;
    if (__ZENITH__) magazinePose(mag,d,out);
    else { mag[0] = -0.1 * away - (fresh ? 0 : drop * 0.02); mag[1] = d[1] * out - away * 0.04; mag[2] = d[2] * out + away * 0.05; mag[3] = fresh ? away * -1.2 : drop * 0.5; }
    J[0] = -0.03 * lean; J[1] = lean * 0.1 + slap * 0.014 - go * 0.004; J[2] = lean * -0.05 + go * 0.012; J[3] = lean * 0.34 + slap * 0.06 - go * 0.07; J[4] = lean * 0.3; J[5] = lean * -0.42 - slap * 0.03;
    // the left hand lets go, drops away for a fresh magazine, rides it home, then slides back up over the grip
    if (!fresh) { const w = ease(u / 0.1), l = ease((u - 0.07) / 0.2); lh[0] -= w * 0.03 + l * 0.08; lh[1] -= w * 0.03 + l * 0.32; lh[2] += w * 0.01 + l * 0.05; lr[2] = w * 0.3; }
    else { const w = ease((u - 0.68) / 0.17), k = 0.074 * (1 - w), side = 4 * w * (1 - w) * 0.03; lh[0] += mag[0] + 0.012 * (1 - w) - side; lh[1] += mag[1] + d[1] * k; lh[2] += mag[2] + d[2] * k + 0.014 * (1 - w); lr[2] = mag[3] * 0.25; }
    return empty ? (u < 0.795 ? 1 : 1 - ease((u - 0.795) / 0.02)) : 0;
  }
  // Reloads of the PPSh, the AKM, the Garand, the double and the two wonders, u from 0 to 1. Every hand goes to the part it moves: lh is the left, this.rh the right when it leaves the grip.
  // lh and mag come in at rest; J is what it does to the whole gun. Returns how far back the bolt is.
  work(id, u, Q, r, D, ammo, lean, lh, mag, J, view) {
    const empty = ammo.mag === 0, past = q => this.was < q && u >= q, rh = this.rh, L0 = [lh[0], lh[1], lh[2]], go = (to, k) => { for (let i = 0; i < 3; i++) lh[i] = lerp(lh[i], to[i], k); }, right = (x, y, z, a, b, c, k) => { rh[0] = x; rh[1] = y; rh[2] = z; rh[3] = a; rh[4] = b; rh[5] = c; rh[6] = k; }, B = r.mb, S = r.sb;
    if (RACK[id] || TWO[id]) {
      const big = TWO[id], ak = id === 'ak', q0 = Q[0], q1 = Q[1], q2 = Q[2] || 0.88, mid = (q0 + q1) / 2, fresh = u > mid, out = fresh ? 1 - ease((u - q1 + 0.15) / 0.15) : ease((u - q0) / 0.13), rock = fresh ? 1 - ease((u - q1 + 0.05) / 0.05) : ease((u - q0 + 0.03) / 0.06), free = fresh ? 1 - ease((u - q1 + 0.15) / 0.11) : ease((u - q0 - 0.02) / 0.12), hold = bell(u, max(0, q0 - 0.12), q0 - 0.02, q1 + 0.03, q1 + 0.13), seat = bell(u, q1 - 0.012, q1 + 0.008, q1 + 0.02, q1 + 0.12), dip = out * (big ? 1 : 0.6);
      J[0] = -0.06 * lean; J[1] = lean * (big ? 0.075 : 0.05) + seat * (big ? 0.012 : 0.014) - dip * 0.006; J[2] = lean * (big ? -0.09 : -0.05); J[3] = lean * (big ? 0.12 : 0.16) + seat * (ak ? 0.05 : 0.035); J[4] = lean * (big ? 0.34 : 0.26); J[5] = lean * (big ? 0.62 : 0.78) - seat * 0.03;
      const box = B || S; if (B) { if (ak) this.turnM = -0.5 * rock; mag[0] = -0.22 * free; mag[1] = -0.36 * free - (ak ? 0 : 0.01 * rock); mag[2] = (ak ? -0.05 : 0.02) * free; mag[3] = free * (big ? 0.5 : 0.8); }
      if (box) go([(box.at[0]) + mag[0] - (id === 'ppsh' ? 0.012 : 0), lerp(box.hi[1], box.lo[1], big ? 0.8 : 0.62) + mag[1] - 0.004, box.at[2] + mag[2] + (ak ? -0.02 * rock : 0)], hold);
      if (big) { const k = bell(u, q1 + 0.1, q1 + 0.18, 0.93, 1); if (D.spinAt) { this.crank += k * 0.22; } if (S) go([S.tip[0] - 0.012, S.tip[1] - 0.022, S.tip[2] + 0.02], k); return S && D.travel ? bell(u, 0.8, 0.87, 0.88, 0.93) : 0; }
      if (!empty) return id === 'ppsh' ? 1 : 0;      // a round is already waiting: nothing to rack
      const c = bell(u, q2 - 0.05, q2 - 0.004, q2 + 0.004, q2 + 0.03), pull = id === 'ppsh' ? ease((u - q2 + 0.05) / 0.045) : c, k = bell(u, q2 - 0.12, q2 - 0.055, q2 + 0.006, q2 + 0.08); if (S) right(S.tip[0] + 0.008, S.tip[1] - 0.022, S.tip[2] + 0.03 + pull * (D.travel || 0), 0.2, 0.25, -0.75, k); J[3] -= c * 0.05; J[2] += c * 0.012; J[5] -= k * 0.12; return pull;
    }
    if (id === 'garand') {      // the bolt is held back, a full clip goes down into it from above, and the rod runs home
      const top = B ? B.hi[1] : 0.03, cz = B ? B.at[2] : -0.04, back = empty ? 1 : ease((u - 0.05) / 0.07), shut = ease((u - Q[2] + 0.01) / 0.022), smack = bell(u, Q[2] - 0.012, Q[2], Q[2] + 0.012, Q[2] + 0.1), up = 1 - ease((u - 0.37) / 0.12), press = 1 - ease((u - Q[1] + 0.07) / 0.07), got = u > 0.3;
      if (past(Q[0]) && !empty) this.fling(view, 'clip', [0, top + 0.01, cz], 0.7, 1.9, -0.6); J[0] = -0.035 * lean; J[1] = lean * -0.035 - (1 - press) * bell(u, Q[1] - 0.03, Q[1], Q[1] + 0.02, Q[1] + 0.1) * 0.016; J[2] = lean * -0.075 + smack * 0.012; J[3] = lean * 0.2 - smack * 0.05; J[4] = lean * 0.16; J[5] = lean * 0.3;
      mag[0] = got ? 0.1 * up : 0; mag[1] = got ? 0.075 * press + 0.02 * up : 0; mag[2] = got ? 0.12 * up : 0; mag[3] = got ? -2 * up : 0; const [Sx, Sy, Sz] = S ? S.tip : [0.02, 0.01, -0.05], T = D.travel || 0.06;
      if (u < Q[0] + 0.04) { if (!empty) right(Sx + 0.01, Sy - 0.02, Sz + 0.03 + back * T, 0.1, 0.2, -0.7, bell(u, 0, 0.05, 0.14, Q[0] + 0.04)); else right(0.1, -0.2, 0.18, 0.4, 0, -0.6, ease((u - 0.04) / 0.2)); }
      else if (u < 0.66) { const w = u < 0.32 ? 1 - ease((u - Q[0] - 0.04) / 0.08) : 0, off = ease((u - 0.6) / 0.06); void w; right(got ? mag[0] + 0.02 : 0.1, got ? top + 0.028 + mag[1] + off * 0.02 : -0.2, got ? cz + 0.055 + mag[2] : 0.18, got ? -0.2 : 0.4, got ? 0.6 : 0, got ? -1.2 : -0.6, 1); }
      else right(lerp(0.02, Sx + 0.012, ease((u - 0.66) / 0.1)), lerp(top + 0.048, Sy, ease((u - 0.66) / 0.1)), lerp(cz + 0.055, Sz + 0.05 + (1 - shut) * T, ease((u - 0.66) / 0.1)), -0.2 + 0.2 * ease((u - 0.66) / 0.1), 0.6 - 0.35 * ease((u - 0.66) / 0.1), -1.2 + 0.45 * ease((u - 0.66) / 0.1), 1 - ease((u - 0.86) / 0.1));
      return u < Q[2] - 0.01 ? back : 1 - shut;
    }
    // the double: broken over the hinge, the spent hulls jump out past your shoulder, two fresh ones go in, and it is flicked shut
    const [hy, hz] = D.hinge || [-0.03, -0.09], n = max(1, min(ammo.res, 2 - ammo.mag)), open = this.open = ease((u - 0.05) / 0.1) * (1 - ease((u - Q[2] + 0.075) / 0.08)) + 0.03 * sin(clamp((u - 0.15) / 0.08, 0, 1) * PI), snap = bell(u, Q[2] - 0.002, Q[2] + 0.012, Q[2] + 0.02, Q[2] + 0.13), a = -open * 0.66, c = cos(a), s = sin(a), turn = p => [p[0], hy + (p[1] - hy) * c - (p[2] - hz) * s, hz + (p[1] - hy) * s + (p[2] - hz) * c], wide = B ? (B.hi[0] - B.lo[0]) / 4 : 0.013, by = D.muzzle[1], bz = B ? B.hi[2] + 0.002 : hz + 0.05, breech = i => [(i ? -1 : 1) * wide, by, bz];
    J[0] = -0.04 * lean; J[1] = lean * 0.012 + snap * 0.012; J[2] = lean * -0.02; J[3] = lean * 0.3 * (0.4 + 0.6 * open) + snap * 0.075; J[4] = lean * 0.12; J[5] = lean * 0.16 - snap * 0.03;
    if (past(Q[0] + 0.015)) for (let i = 0; i < n; i++) { const p = breech(i); this.fling(view, 'hull', turn([p[0], p[1], p[2] + 0.03]), i ? 0.35 : -0.25, 1.9 + Math.random() * 0.5, 1.5 + Math.random() * 0.5, true); }
    if (u > Q[0] && u < 0.42 && !LOW && Math.random() < 0.3) { const p = turn(breech(Math.random() * 2 | 0)); this.v.set(p[0], p[1], p[2] + 0.02).applyMatrix4(this.root.matrix); this.world(this.v, view); view.smoke(this.v.x, this.v.y, this.v.z); }
    const fore = turn(L0), gone = ease((u - 0.2) / 0.1), come = ease((u - 0.33) / 0.1), push = ease((u - Q[1] + 0.05) / 0.06), home = ease((u - Q[1] - 0.03) / 0.13); lh[0] = fore[0]; lh[1] = fore[1]; lh[2] = fore[2]; const back = 0.075 * (1 - push) + 0.03, at = turn([0, by, bz + back]);
    if (u > 0.2) { const low = [-0.1, -0.27, 0.1]; go(low, gone); go([at[0] - 0.008, at[1] - 0.034, at[2] + 0.02], come * (1 - home)); if (home > 0) for (let i = 0; i < 3; i++) lh[i] = lerp(at[i] - (i === 1 ? 0.034 : 0), fore[i], home); }
    if (u > Q[0] + 0.015 && u < Q[2] + 0.01) for (let i = 0; i < 2; i++) { const old = i >= n; if (!old && u < 0.3) continue; const p = breech(i), m = this.shells[i], o = old ? 0 : 1 - push, q = turn([p[0], p[1], bz - 0.031 + 0.105 * o]), k = old ? 0 : 1 - come; m.visible = true; m.position.set(q[0] - 0.1 * k, q[1] - 0.24 * k, q[2] + 0.1 * k); m.rotation.set(-PI / 2 + a + k * 0.6, 0, k * 0.4); }
    this.dim.value.set(...lit([1, 1, 1], me.x, me.y + 1.5, me.z)); return 0;
  }
  // something small leaves the gun: aside, up and back in metres a second, seen from the shooter
  fling(view, kind, p, side, up, back, smoke) { this.root.updateMatrix(); const v = this.v.set(p[0], p[1], p[2]).applyMatrix4(this.root.matrix); this.world(v, view); const s = sin(me.yaw), o = cos(me.yaw), L = lit([1, 1, 1], v.x, v.y, v.z), q = view.wonders.loose.toss(kind, v.x, v.y, v.z, o * side + s * back + me.vx, up + max(0, me.vy), -s * side + o * back + me.vz, L, 1, 9); q.r[0] = -PI / 2; if (smoke) for (let i = 0; i < 3; i++) view.smoke(v.x, v.y, v.z); return q; }
  effects(dt, id, g, h, D, z, view, scoped, fast) {
    const F = U.uFlash.value, fl = gun.flash > 0 && !scoped, M = this.flash.material.uniforms, shot = gun.shots !== this.shots; this.shots = gun.shots; this.flash.visible = fl; F.w = damp(F.w, 0, fast ? 15 : 40, dt);                                       // rapid guns glow through the burst: a room that strobes hard is unkind to eyes
    if (shot) { this.hot = min(1.25, this.hot + (id === 'double' ? 0.5 : 0.045)); if (id === 'garand' && h.ammo.mag === 0) this.fling(view, 'clip', [0.004, (r0 => r0 ? r0.hi[1] : 0.03)(this.g.garand.mb), -0.04], 0.75, 1.9, -0.9); const n = gun.shots % 3; this.beat = fast ? [1.12, 0.62, 0.86][n] : 1; M.pts.value = [5, 7, 4][n]; M.sd.value = Math.random() * 20; this.flash.rotation.z = Math.random() * 6; }
    if (fl) { const s = (id === 'shotgun' || id === 'magnum' || id === 'sniper' || id === 'double' ? 1.8 : id === 'garand' ? 1.25 : id === 'pistol' ? 0.95 : id === 'smg' ? 0.8 : 1.05) * (this.beat || 1) * (0.9 + Math.random() * 0.2) * (z > 0.5 ? 0.62 : 1), c = id === 'storm' ? [0.3, 0.65, 1] : id === 'lodestone' ? [0.8, 0.22, 0.05] : h.up ? [0.4, 0.8, 1] : [1, 0.6, 0.22]; this.flash.position.set(D.muzzle[0], D.muzzle[1], D.muzzle[2]); this.flash.scale.setScalar(s); M.k.value = clamp(gun.flash, 0, 1) * 1.1; M.tint.value.set(c[0], c[1], c[2]); }
    const v = this.v, hot = this.hot = max(0, this.hot - dt * 0.24), show = !LOW && !scoped && !me.turret && hot > 0.4 && gun.bolt > 0.09; this.root.updateMatrix(); const w = this.wisp, wk = w.material.uniforms.k; wk.value = damp(wk.value, show ? min(1, (hot - 0.3) * 1.5) : 0, show ? 5 : 14, dt); w.visible = wk.value > 0.02 && this.root.visible; if (w.visible) w.position.set(D.muzzle[0], D.muzzle[1] + 0.004, D.muzzle[2]).applyMatrix4(this.root.matrix);
    if (__ZENITH__) this.lightTime=shot && gun.flash>0 ? .045 : max(0,(this.lightTime||0)-dt);
    if (__ZENITH__ ? this.lightTime>0 : gun.flash > 0.4) { v.set(D.muzzle[0], D.muzzle[1], D.muzzle[2]).applyMatrix4(this.root.matrix); this.world(v, view); F.set(v.x, v.y + 0.05, v.z, id === 'shotgun' || id === 'sniper' ? 3.2 : fast ? max(F.w, 1.25 * (this.beat || 1)) : 1.7); if ((!__ZENITH__ || shot) && Math.random() < 0.4) view.smoke(v.x, v.y, v.z); }
    const c = CASE[id]; if (shot && c && !me.turret) { const p = D.port || [c[1], c[2], c[3]], k = c[0], q = Math.random; v.set(p[0], p[1], p[2]).applyMatrix4(this.root.matrix); this.world(v, view); const s = sin(me.yaw), o = cos(me.yaw), side = 1.7 + q() * 1.1, back = 0.3 + q() * 0.7; this.brass.toss(v.x, v.y, v.z, o * side + s * back + me.vx, 1.5 + q() * 1.0 + max(0, me.vy), -s * side + o * back + me.vz, k); }
    this.brass.frame(dt);
  }
  // a point beside the eye, as the gun's own camera shows it, moved to where the world's camera shows the same thing
  world(v, view) { const k = Math.tan(view.cam.fov * PI / 360) / Math.tan(view.gunCam.fov * PI / 360); v.x *= k; v.y *= k; return v.applyMatrix4(view.cam.matrixWorld); }
}
