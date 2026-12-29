// What moves and what is drawn in the mountain school: only the rooms you can see into, moonlight in the windows, a halo on every flame, and snow where the roof is open.
import * as THREE from 'three';
import { A, U, COMMON, LOW } from './gfx.js';
import { HP, add, still, fires, Rooms } from './rooms.js';
// Under open sky: the yard, the refectory, the hole in the hall roof, the broken corner of the dormitory
const OPEN = [[-22, -15.6, 22, 18], [22.8, 0.6, 33, 13.6], [-7.2, -24.4, -1, -18.8], [-33, 4, -29, 12], [-3.4, -9.4, 4, -6.6]];

function shafts() {
  const P = [], K = [], I = [], s = U.uSun.value; for (const w of A.meta.windows) {
    const n = w.n, straight = n[0] * -s.x + n[2] * -s.z > 0.25, d = straight ? [-s.x, -s.y, -s.z] : [n[0] * 0.72, -0.62, n[2] * 0.72], t = [-n[2], 0, n[0]], len = Math.min(7, (w.p[1] - w.f + w.h * 0.4) / -d[1]), g = straight ? 1 : 0.5;
    for (let i = 0; i < 4; i++) { const a = (i / 3 - 0.5) * w.w * 0.8, k = P.length / 3; for (const [h, j] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { P.push(...[0, 1, 2].map(m => w.p[m] + t[m] * a + (m === 1 ? h * w.h : 0) + d[m] * len * j + n[m] * 0.06)); K.push(j, h + 0.5, g); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    for (let i = 0; i < 4; i++) { const b = ((i + 0.5) / 4 - 0.5) * w.h, k = P.length / 3; for (const [h, j] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { P.push(...[0, 1, 2].map(m => w.p[m] + t[m] * h * w.w * 0.9 + (m === 1 ? b : 0) + d[m] * len * j + n[m] * 0.06)); K.push(j, h + 0.5, g); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
  return still(new THREE.Mesh(g, new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, uniforms: U, vertexShader: 'attribute vec3 k; varying vec3 q,w; void main(){ q=k; w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray uAlb; uniform vec3 uEye; uniform float uT,uExp; varying vec3 q,w; void main(){ vec3 v=w-uEye; float d=length(v); vec3 n=normalize(cross(dFdx(w),dFdy(w))); float e=abs(dot(v/d,n)); float a=texture(uAlb,vec3(w.xz*.13+w.y*.11+vec2(uT*.009,-uT*.006),7.)).g*2.2; float s=smoothstep(0.,.3,q.y)*smoothstep(1.,.7,q.y)*(1.-q.x)*(1.-q.x)*smoothstep(.02,.35,e)*smoothstep(.5,2.5,d)*smoothstep(26.,12.,d); gl_FragColor=vec4(vec3(.42,.6,1.)*s*a*q.z*.055*min(uExp,2.),1.); }` })), 4);
}
function halos() {
  const L = A.meta.lamps, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap(l => l.p), 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(L.flatMap((l, i) => [Math.min(1.8, 0.75 + l.i * 0.35), i * 2.4]), 2));
  return still(new THREE.Points(g, new THREE.ShaderMaterial({ ...add, uniforms: U, vertexShader: 'attribute vec2 k; uniform vec2 uRes; uniform vec3 uEye; uniform float uT; varying float a; void main(){ vec3 p=position; vec3 v=uEye-p; float d=length(v); p+=v/d*.22; a=(.86+.14*sin(uT*9.+k.y)*sin(uT*5.7+k.y*2.))*smoothstep(38.,14.,d)*smoothstep(.4,1.6,d); gl_Position=a>.01?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.); gl_PointSize=min(uRes.y*.5,uRes.y*k.x*projectionMatrix[1][1]/max(d,.6)); }', fragmentShader: 'varying float a; void main(){ float r=length(gl_PointCoord*2.-1.), k=max(0.,1.-r); gl_FragColor=vec4((vec3(1.,.5,.17)*k*k*k*.3+vec3(1.,.72,.4)*pow(k,14.)*.35)*a,1.); }' })), 5);
}
function snow(n = 900) {
  const p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  return still(new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, box: { value: OPEN.map(b => new THREE.Vector4(...b)) } }, vertexShader: `${HP} uniform sampler3D uVol; uniform vec3 uVo,uVs,uEye; uniform vec2 uRes; uniform float uT; uniform vec4 box[${OPEN.length}]; varying vec4 c; void main(){ vec3 s=vec3(22.,13.,22.), o=uEye-s*vec3(.5,.42,.5), q=position*s+vec3(uT*.55+sin(uT*.7+position.y*40.)*.35,-uT*(.75+position.x*.5),uT*.3+cos(uT*.6+position.x*50.)*.35); vec3 w=o+mod(q-o,s); float in_=0.; for(int i=0;i<${OPEN.length};i++) if(w.x>box[i].x&&w.z>box[i].y&&w.x<box[i].z&&w.z<box[i].w&&w.y>-.2) in_=1.; float d=distance(w,uEye); vec3 L=texture(uVol,((w-uVo.xzy)*uVs.xzy).xzy).rgb; L*=L*5.; c=vec4(vec3(.62,.7,.82)*(L*2.2+.05),in_*smoothstep(11.,6.,d)*smoothstep(.5,1.6,d)*.75); gl_Position=c.a>.01?projectionMatrix*viewMatrix*vec4(w,1.):vec4(2.,2.,2.,1.); gl_PointSize=uRes.y*(.007+.008*position.z)/max(d,1.)+1.; }`, fragmentShader: `${HP} uniform sampler2D uSky; uniform vec3 uSun,uEye; uniform vec2 uRes; uniform float uExp,uSkyRot; varying vec4 c; ${COMMON} void main(){ vec2 p=gl_PointCoord*2.-1.; gl_FragColor=vec4(film(c.rgb),c.a*smoothstep(1.,.2,dot(p,p))); }` })), 6);
}
export class Scenery extends Rooms {
  constructor(view) { super(view); this.shafts = this.on(shafts()); this.halos = this.on(halos()); this.snow = this.on(snow()); this.fires = this.on(fires()); }
  frame() {
    super.frame(); const e = this.v.cam.position; this.shafts.visible = !LOW; this.snow.geometry.setDrawRange(0, LOW ? 260 : 900); this.snow.visible = e.y > -1 && OPEN.some(([a, b, c, d]) => e.x > a - 9 && e.x < c + 9 && e.z > b - 9 && e.z < d + 9);
  }
}
