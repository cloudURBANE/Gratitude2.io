// The last touch on the picture, for devices with room to spare: sunlight and moonlight hanging in the air, soft shade where things meet, a glow round flames and lamps, floors that mirror
// the room where they are wet, a sharpening of fine grain in wood and stone, a little blur when the view swings, fine grain, and a jolt in the lens when you are hit. The gun is drawn afterwards and stays sharp.
import * as THREE from 'three';
import { U } from './gfx.js';
import { FRONT } from './fx.js';
const HEAD = `precision highp float; precision highp sampler2DShadow; uniform sampler2D tC,tD,tA,tB,tE,tF; uniform sampler2DShadow uSh; uniform vec2 px,tan2; uniform float uT,hit,blur; uniform mat4 toPrev,view,camW,uShM; uniform vec3 uEye,uSun,uSunC; varying vec2 u;
float far(vec2 q){ return 34./(340.-textureLod(tD,q,0.).r*339.9); }
vec3 at(vec2 q,float z){ return vec3((q*2.-1.)*tan2*z,-z); }
// The picture is stored developed (see film in gfx.js) but in 16 bits, so the true brightness can be read back: a flame is forty times a wall again
vec3 raw(vec3 y){ y=clamp(y,0.,.982); vec3 a=6.2*(1.-y),b=.5-1.7*y; return (sqrt(b*b+.24*a*y)-b)/(2.*a); }
vec3 dev(vec3 c){ return c*(c*6.2+.5)/(c*(c*6.2+1.7)+.06); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
`;
// Shade in corners: how much of the space just above a point is taken up by something else
const SHADE = `void main(){ float z=far(u); if(z>42.){ gl_FragColor=vec4(1.,1.,0.,1.); return; } vec3 p=at(u,z);
  vec2 e=px; float a=far(u+vec2(e.x,0.)),b=far(u-vec2(e.x,0.)),c=far(u+vec2(0.,e.y)),d=far(u-vec2(0.,e.y));
  vec3 X=abs(a-z)<abs(b-z)?at(u+vec2(e.x,0.),a)-p:p-at(u-vec2(e.x,0.),b), Y=abs(c-z)<abs(d-z)?at(u+vec2(0.,e.y),c)-p:p-at(u-vec2(0.,e.y),d); vec3 n=normalize(cross(X,Y));
  float R=.62, r=min(.5*R/(tan2.y*z),.16), t=ign(gl_FragCoord.xy)*6.2832, s=0.; vec2 as=vec2(tan2.y/tan2.x,1.);
  for(int i=0;i<10;i++){ float k=(float(i)+.5)/10., g=t+float(i)*2.39996; vec2 q=u+vec2(cos(g),sin(g))*as*r*k; vec3 v=at(q,far(q))-p; float dd=dot(v,v), f=max(0.,1.-dd/(R*R)); s+=f*f*max(0.,dot(v,n)-.012*z-.01)/(sqrt(dd)+.03); }
  float o=clamp(1.-s*.1*2.6,0.,1.); gl_FragColor=vec4(mix(o,1.,smoothstep(24.,42.,z)),log2(z+1.)*.18,0.,1.); }`;
// Light in the air: walk from the eye to whatever is seen and add up the dust the sun or moon reaches, so roof holes, doorways and gaps between buildings throw real beams
const AIR = `${__ZENITH__ ? 'uniform vec4 uLp[8]; ' : ''}float dust(vec3 p){ ${__SCHOOL__
  ? 'float yard=step(abs(p.x),22.)*step(-15.6,p.z)*step(p.z,18.)*step(-1.,p.y); return mix(.03,.0035,yard);'
  : 'float room=step(abs(p.x),7.75)*step(abs(p.z-14.),5.75)*step(p.y,3.27); return mix(.0009*exp(-max(p.y,0.)*.12),.085,room);'} }
void main(){ float z=far(u); vec3 d=mat3(camW)*vec3((u*2.-1.)*tan2,-1.); float len=length(d); d/=len; float run=min(z*len,30.)/24., t=run*ign(gl_FragCoord.xy), s=0.;
  for(int i=0;i<24;i++){ vec3 p=uEye+d*t, c=(uShM*vec4(p,1.)).xyz*.5+.5; float lit=all(greaterThan(c,vec3(0.)))&&all(lessThan(c,vec3(1.)))?texture(uSh,c):1.; s+=lit*dust(p)*run; t+=run; }
  float lamp=0.;
  ${__ZENITH__ ? `float L=min(z*len,90.); for(int i=0;i<8;i++){ vec4 lp=uLp[i]; if(lp.w<=0.) continue; vec3 o=uEye-lp.xyz; float b=dot(o,d), h=sqrt(max(dot(o,o)-b*b,0.)+.12), q=clamp(-b,0.,L); vec3 p=o+d*q; float down=smoothstep(-.25,.75,-p.y/max(length(p),.3)); lamp+=lp.w*(atan((L+b)/h)-atan(b/h))/h*(.04+.96*down*down); }      // street lamps in frozen air: the light a ray gathers from a lamp has a closed form, and the depth of the picture cuts it off behind walls
  lamp*=.0024;` : ''}
  float g=max(dot(d,uSun),0.); s*=.45+1.6*g*g*g*g; gl_FragColor=vec4(1.-exp(-s),log2(z+1.)*.18,1.-exp(-lamp),1.); }`;
// Glow comes only from what is truly bright: flames, lamps, the moon on ice
const PICK = `void main(){ vec3 c=vec3(0.); float w=0.; for(int i=0;i<4;i++){ vec3 q=raw(textureLod(tC,u+px*vec2(i<2?-1.:1.,i%2==0?-1.:1.),0.).rgb); float l=max(q.r,max(q.g,q.b)), k=1./(1.+l*.25); c+=q*smoothstep(1.3,3.2,l)*k; w+=k; } gl_FragColor=vec4(c/w,1.); }`;
const SOFT = `uniform vec2 dir; void main(){ gl_FragColor=vec4(textureLod(tB,u,0.).rgb*.227+(textureLod(tB,u+dir*1.385,0.).rgb+textureLod(tB,u-dir*1.385,0.).rgb)*.316+(textureLod(tB,u+dir*3.231,0.).rgb+textureLod(tB,u-dir*3.231,0.).rgb)*.07,1.); }`;
const MIX = `uniform vec4 gA,gB; uniform float gC;
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float a=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453), b=fract(sin(dot(i+vec2(1.,0.),vec2(12.9898,78.233)))*43758.5453), c=fract(sin(dot(i+vec2(0.,1.),vec2(12.9898,78.233)))*43758.5453), d=fract(sin(dot(i+1.,vec2(12.9898,78.233)))*43758.5453); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y)-.5; }
bool waxed_(float w){ return w<.68; }      // wax writes at most .66 (gfx.js), standing water more
// What a wet floor mirrors: walk along the reflected ray until it goes behind something on the screen
vec4 mirror(vec2 q,float z,float wet){ vec3 p=at(q,z); vec2 w0=(camW*vec4(p,1.)).xz; bool waxed=waxed_(wet); float wob=smoothstep(.3,.8,wet)*.85+.15; vec3 n=normalize(mat3(view)*vec3((vn(w0*2.1)*.05+(waxed?0.:vn(w0*9.)*.022))*wob,1.,(vn(w0*2.1+17.)*.05+(waxed?0.:vn(w0*9.+31.)*.022))*wob)), V=normalize(p), r=reflect(V,n); float fr=pow(1.-max(0.,dot(-V,n)),3.); float seen=waxed_(wet)?smoothstep(.055,.095,wet*(.07+.82*fr)):smoothstep(.035,.068,wet*(.07+.82*fr)); /* too faint to see: not worth the walk */ if(seen<=0.) return vec4(0.); float st=waxed?.15+z*.018:.09+z*.012, grow=waxed?1.27:1.13; int most=waxed?14:26; vec3 a=p+n*.02; float len=st;      /* the faint image in a waxed floor gets by on half the steps of a puddle */
  for(int i=0;i<26;i++){ if(i>=most) break; vec3 s=a+r*len; if(s.z>-.12) break; vec2 w=s.xy/(-s.z*tan2)*.5+.5; if(w.x<0.||w.x>1.||w.y>1.||w.y<0.) break; float d=-s.z-far(w); if(d>0.&&d<st*1.6+.12){ float lo=len-st,hi=len; for(int j=0;j<6;j++){ float m=(lo+hi)*.5; s=a+r*m; w=s.xy/(-s.z*tan2)*.5+.5; if(-s.z>far(w)) hi=m; else lo=m; }
      vec2 e=min(w,1.-w), sp=vec2(px.x*1.5,min(.012,len*.0022)); vec3 got=vec3(0.); for(int k=-2;k<=2;k++) got+=min(raw(textureLod(tC,w+sp*vec2(mod(float(k),2.),float(k)),0.).rgb),vec3(6.)); return vec4(got*.2,(.07+.82*fr)*seen*smoothstep(0.,.09,min(e.x,e.y))*smoothstep(float(most),float(most)*.58,float(i))); } len+=st; st*=grow; } return vec4(0.); }
// A front of thick air running away from where a horn was blown: things just behind it swim, things just ahead of it are still
vec2 swim(vec2 q){ float z=far(q); vec3 p=(camW*vec4(at(q,min(z,40.)),1.)).xyz, e=uEye, d=normalize(p-e); float off=length(e-gA.xyz), k=0.; vec3 s=p-gA.xyz; float D=length(s), a=gC<-.5?1.:smoothstep(gC,mix(gC,1.,.35),dot(s/max(D,.01),gB.xyz)); k=a*exp(-pow((D-gA.w)/(D<gA.w?2.2:.7),2.));
  if(gC>-.5&&off<1.5){ float b=smoothstep(gC,mix(gC,1.,.5),dot(d,gB.xyz)); k=max(k,b*step(gA.w,z*1.05)*.45); }
  vec2 w=q*vec2(tan2.x/tan2.y,1.)*(gC<-.5?14.:9.); float t=uT*5.; return vec2(vn(w+vec2(t,gA.w))+vn(w*2.7-vec2(gA.w,t))*.5,vn(w*1.1+vec2(-t,7.+gA.w))+vn(w*2.9+vec2(3.,t))*.5)*k*gB.w*.024/max(.6,sqrt(gA.w)*.45); }
void main(){ vec2 bent=gB.w>.01?clamp(u+swim(u),.002,.998):u; vec2 u=bent; vec4 c=textureLod(tC,u,0.); vec3 c0=c.rgb; float z=far(u), l; vec2 m=u-.5;
  { vec3 a=textureLod(tC,u+vec2(px.x,0.),0.).rgb, b=textureLod(tC,u-vec2(px.x,0.),0.).rgb, d=textureLod(tC,u+vec2(0.,px.y),0.).rgb, e=textureLod(tC,u-vec2(0.,px.y),0.).rgb, lo=min(c0,min(min(a,b),min(d,e))), hi=max(c0,max(max(a,b),max(d,e)));      // sharpened more where the picture is soft than where an edge is already hard
    vec3 k=-sqrt(clamp(min(lo,1.-hi)/max(hi,vec3(.001)),0.,1.))*.16; c.rgb=clamp((c0+k*(a+b+d+e))/(1.+4.*k),lo*.9,hi*1.1); }
  float zz=log2(z+1.)*.18, w=1e-4, o=1e-4; for(int i=0;i<4;i++){ vec2 q=textureLod(tA,u+px*vec2(i<2?-1.5:1.5,i%2==0?-1.5:1.5),0.).rg; float k=exp(-abs(q.g-zz)*90.); w+=k; o+=q.r*k; } o/=w;
  if(blur>0.){ vec4 h=toPrev*vec4(at(u,z),1.); vec2 v=(u-(h.xy/h.w*.5+.5))*blur*smoothstep(.04,.42,length(m)); float n=length(v/px); if(h.w>0.&&n>1.5){ v*=min(1.,18./n); float k=ign(gl_FragCoord.xy)-.5; vec3 s=c0; for(int i=1;i<6;i++) s+=textureLod(tC,u-v*((float(i)+k)/6.),0.).rgb; c.rgb=max(vec3(0.),c.rgb+s/6.-c0); } }
  if(hit>.01){ vec2 e=m*dot(m,m)*hit*.05; c.r=max(0.,c.r+textureLod(tC,u+e,0.).r-c0.r); c.b=max(0.,c.b+textureLod(tC,u-e,0.).b-c0.b); }
  float vig=1.-dot(m,m)*.42; c.rgb=raw(c.rgb/vig);
  if(c.a<.985){ vec4 r=mirror(u,z,1.-c.a); float k=min(1.,r.a*(1.-c.a)*1.2); c.rgb=c.rgb*(1.-k*.7)+r.rgb*k; }
  l=max(c.r,max(c.g,c.b)); c.rgb*=mix(vec3(1.),mix(vec3(o*.92,o*.96,o),vec3(1.),o),1.-smoothstep(.9,2.5,l)); float air=0., aw=1e-4, glow=0.; for(int i=0;i<8;i++){ float g=float(i)*2.39996+1.; vec3 q=textureLod(tF,u+px*vec2(cos(g),sin(g))*(2.+float(i)*.9),0.).rgb; float k=exp(-abs(q.g-zz)*25.); aw+=k; air+=q.r*k; glow+=q.b*k; }
  c.rgb+=uSunC*(air/aw)*${__SCHOOL__ ? '.3' : '.55'}; ${__ZENITH__ ? 'c.rgb+=vec3(1.,.86,.68)*(glow/aw);' : ''} c.rgb+=textureLod(tB,u,0.).rgb*.05+textureLod(tE,u,0.).rgb*.075; c.rgb=dev(c.rgb); c.rgb=mix(c.rgb,c.rgb*c.rgb*(3.-2.*c.rgb),${__ZENITH__ ? '.24' : __SCHOOL__ ? '.05' : '.15'})*vig; l=dot(c.rgb,vec3(.3,.59,.11));
  float g=fract(sin(dot(gl_FragCoord.xy+fract(uT*7.13)*vec2(311.,173.),vec2(12.9898,78.233)))*43758.5453)-.5; c.rgb+=g*.026*(1.-l*.7);
  gl_FragColor=vec4(c.rgb,1.); }`;
export class Post {
  constructor(r) {
    // Every see-through thing leaves the alpha of the picture alone: solid surfaces keep in it how wet they are
    const gl = r.getContext(), own = gl.blendFuncSeparate.bind(gl); gl.blendFuncSeparate = (a, b) => own(a, b, gl.ZERO, gl.ONE);
    const u = this.u = { gA: FRONT.a, gB: FRONT.b, gC: FRONT.c, ...(U.uLp ? { uLp: U.uLp } : {}), tF: { value: null }, camW: { value: new THREE.Matrix4() }, uSh: U.uSh, uShM: U.uShM, uEye: U.uEye, uSun: U.uSun, uSunC: U.uSunC, tC: { value: null }, tD: { value: null }, tA: { value: null }, tB: { value: null }, tE: { value: null }, dir: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() }, tan2: { value: new THREE.Vector2() }, uT: U.uT, hit: { value: 0 }, blur: { value: 0 }, toPrev: { value: new THREE.Matrix4() }, view: { value: new THREE.Matrix4() }, proj: { value: null } };
    const m = f => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: HEAD + f }); this.shade = m(SHADE); this.air = m(AIR); this.pick = m(PICK); this.soft = m(SOFT); this.mix = m(MIX);
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mix); this.q.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.q); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.was = new THREE.Matrix4(); this.last = -1; this.still = matchMedia('(prefers-reduced-motion: reduce)');
  }
  size(w, h) { if (this.w === w && this.h === h) return; this.free(); this.w = w; this.h = h; const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; this.rt = new THREE.WebGLRenderTarget(w, h, { samples: w * h > 2e6 ? 2 : 4, type: THREE.HalfFloatType, depthTexture: d, generateMipmaps: false }); const g = k => new THREE.WebGLRenderTarget(Math.max(4, w >> k), Math.max(4, h >> k), { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false }); this.g = [g(2), g(3), g(3), g(5), g(5)]; this.ao = new THREE.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false, generateMipmaps: false }); this.haze = new THREE.WebGLRenderTarget(Math.max(4, w >> 2), Math.max(4, h >> 2), { depthBuffer: false, generateMipmaps: false }); }
  free() { this.rt?.depthTexture.dispose(); this.rt?.dispose(); this.ao?.dispose(); this.haze?.dispose(); this.g?.forEach(q => q.dispose()); this.rt = this.ao = this.haze = this.g = null; this.w = 0; }
  // Draws the world into a sheet of its own, then onto the screen. sharp: 1 while aiming
  draw(r, world, cam, t, hit, sharp) {
    const s = U.uRes.value, u = this.u; this.size(s.x, s.y); r.setRenderTarget(this.rt); r.clear(); r.render(world, cam);
    const P = cam.projectionMatrix.elements, dt = t - this.last; u.tan2.value.set(1 / P[0], 1 / P[5]); u.px.value.set(1 / s.x, 1 / s.y); u.view.value.copy(cam.matrixWorldInverse); u.camW.value.copy(cam.matrixWorld); u.toPrev.value.multiplyMatrices(this.was, cam.matrixWorld); this.was.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    u.hit.value = hit; u.blur.value = this.still.matches || dt <= 0 || dt > 0.1 ? 0 : Math.min(1, 0.006 / dt) * (1 - sharp); this.last = t; u.tC.value = this.rt.texture; u.tD.value = this.rt.depthTexture;
    const go = (m, to) => { this.q.material = m; r.setRenderTarget(to); r.render(this.scene, this.cam); }, soft = (from, to, x, y) => { u.tB.value = from.texture; u.dir.value.set(x / to.width, y / to.height); go(this.soft, to); }, [p, a, b, c, d] = this.g;
    u.tA.value = u.tB.value = u.tE.value = u.tF.value = null; go(this.shade, this.ao); go(this.air, this.haze); u.tF.value = this.haze.texture; go(this.pick, p); soft(p, a, 1, 0); soft(a, b, 0, 1); soft(b, c, 1, 0); soft(c, d, 0, 1); u.tA.value = this.ao.texture; u.tB.value = b.texture; u.tE.value = d.texture; go(this.mix, null);
  }
}
