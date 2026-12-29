// What moves and shines in Zenith City beside the rules: glass, the glow round lamps in the frozen air, a little drifting snow, steam from the grates, the elevator and the swing stage.
import * as THREE from 'three';
import { A, U, COMMON, LOW } from './gfx.js';
import { HP, add, still, fires, Rooms } from './rooms.js';
import { RIDES, zoneOf } from '../shared/world.js';
import { rideY } from '../shared/rides.js';
import { rides } from './rides.js';
import { Horizon } from './horizon.js';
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
 if(abs(w.x)<22.4&&abs(w.z)<8.8&&w.y<39.2) in_=0.; if(up>.5&&abs(w.x)<22.4&&w.x*w.z>-.3&&abs(w.z)<12.&&w.y<39.2) in_=0.; if(w.y<-4.2||(w.y<0.&&w.z<8.6)) in_=0.; float d=distance(w,uEye); vec3 L=vec3(.05,.06,.08); vec3 a=w; if(a.y>FOLD.x) a.y-=FOLD.y; else a.y=min(a.y,FOLD.z); if(a.y>-8.) L+=pow(texture(uVol,((a-uVo.xzy)*uVs.xzy).xzy).rgb,vec3(2.))*5.; c=vec4(vec3(.7,.76,.85)*L*1.5,in_*smoothstep(12.,6.,d)*smoothstep(.5,1.6,d)*.7); gl_Position=c.a>.01?projectionMatrix*viewMatrix*vec4(w,1.):vec4(2.,2.,2.,1.); gl_PointSize=uRes.y*(.005+.006*position.z)/max(d,1.)+1.; }`, fragmentShader: `${HP} uniform sampler2D uSky; uniform vec3 uSun,uEye; uniform vec2 uRes; uniform float uExp,uSkyRot; varying vec4 c; ${COMMON} void main(){ vec2 p=gl_PointCoord*2.-1.; gl_FragColor=vec4(film(c.rgb),c.a*smoothstep(1.,.2,dot(p,p))); }`, defines: { FOLD: `vec3(${A.light.fold.map(v => v.toFixed(2))})` } })), 6);
}
export class Scenery extends Rooms {
  constructor(view) {
    super(view); this.halos = this.on(halos()); this.snow = this.on(snow()); if (A.meta.fires?.length) this.fires = this.on(fires());
    const p = view.stat.s_panes; if (p) { p.material = glass(); p.renderOrder = 3; this.pieces = this.pieces.filter(q => q.m !== p); }
    this.sky = new Horizon(m => this.on(m), view.stat);
    this.rides = [view.stat.s_car, view.stat.s_stage].map(m => { if (m) { m.matrixAutoUpdate = true; this.pieces = this.pieces.filter(q => q.m !== m); } return m; });
  }
  frame() {
    super.frame(); const e = this.v.cam.position, y = e.y - 1.6; this.rides.forEach((m, i) => { if (!m) return; const q = RIDES[i], s = rides.S[i], h = rideY(i, s.end, s.t); m.position.set(q.x, h, q.z); m.visible = Math.abs(h - y) < (q.closed ? 6 : 60) && Math.hypot(e.x - q.x, e.z - q.z) < 60; });
    this.snow.geometry.setDrawRange(0, LOW ? 220 : 700); this.zone = zoneOf(e.x, e.z, y); this.snow.visible = this.zone !== 5 && this.zone !== 6; this.sky.show(this.snow.visible);
  }
}
