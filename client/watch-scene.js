import * as T from 'three';
import { me } from './state.js';
import { kit } from './audio.js';
import { SHRINES } from '../shared/world.js';
import { stations, available } from '../shared/watch.js';

// Bake the small, stationary storytelling props into a single draw per floor.
export function watchScene(scene) {
  const batches=[];
  let pos=[],colors=[];
  function part(geo,x,y,z,col,rz=0,rx=0,ry=0){
    const g=geo.index?geo.toNonIndexed():geo;
    g.rotateZ(rz).rotateX(rx).rotateY(ry).translate(x,y,z);
    const n=g.attributes.normal, c=new T.Color(col);
    pos.push(...g.attributes.position.array);
    for(let i=0;i<n.count;i++){
      const b=.59+.36*n.getY(i)-.13*n.getX(i)+.08*n.getZ(i);
      colors.push(c.r*b,c.g*b,c.b*b);
    }
  }
  const box=(x,y,z,a,b,c,...args)=>part(new T.BoxGeometry(a,b,c),x,y,z,...args);
  const rod=(x,y,z,r,h,...args)=>part(new T.CylinderGeometry(r,r,h,10),x,y,z,...args);
  function batch(y){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true}));
    scene.add(m); batches.push([m,y]); pos=[]; colors=[]; return m;
  }
  const brass=0xb48646, iron=0x535859, wood=0x694934;
  const slip=document.createElement('canvas'); slip.width=192; slip.height=118;
  const pen=slip.getContext('2d');
  pen.fillStyle='#e9d7b0'; pen.beginPath(); pen.moveTo(0,0); pen.lineTo(192,0);
  for(let x=192;x>=0;x-=4) pen.lineTo(x,112+Math.sin(x*1.7)*4);
  pen.fill(); pen.fillStyle='#3a2b20'; pen.textAlign='center';
  pen.font='bold 19px monospace'; pen.fillText('NIGHT WATCH',96,25);
  pen.font='bold 72px monospace'; pen.fillText('1411',96,92);
  const paper=new T.Mesh(new T.PlaneGeometry(.185,.114),new T.MeshBasicMaterial({map:new T.CanvasTexture(slip),alphaTest:.5}));
  paper.position.set(-6.69,1.29,2.98); paper.rotation.set(-.05,Math.PI/2,.1); scene.add(paper);
  for(const y of [0,36.2]){
    box(3,y+2.12,1.01,.78,.28,.08,0x262f30);
    for(let i=0;i<5;i++) box(2.8+i*.085,y+2.04+i*.034,.96,.09,.033,.02,0xe6e4b4);
    batch(y);
  }
  for(let i=0;i<47;i++){
    const t=i/47;
    const r=.014+.065*Math.cos(i)**4;
    const mark=new T.CylinderGeometry(r,r,.004,7).scale(1.8,1,.64);
    part(mark,20.1-7*t+.23*Math.cos(i*4),36.214,-5.1+3.35*t+.38*Math.sin(i*2),0x441815,0,0,.5+.35*Math.sin(i));
  }
  box(12.97,36.63,-1.68,.48,.07,.46,wood);
  for(const x of [12.78,13.16]){
    for(const z of [-1.5,-1.86]) box(x,36.42,z,.04,.45,.04,wood,0,.1);
    box(x,36.91,-1.43,.04,.55,.04,wood,0,.3);
  }
  for(const y of [37,37.13]) box(12.97,y,-1.36,.41,.085,.03,wood);
  batch(36.2);
  box(6.29,40.22,2,.29,.55,.44,iron);
  rod(6.26,42,2,.055,5.6,iron);
  for(let j=0;j<5;j++) rod(6.26,44.52-j*.35,2,.018,1.9-j*.23,iron,0,Math.PI/2);
  part(new T.TorusGeometry(.17,.022,6,20),6.48,40.22,2,brass,0,0,Math.PI/2);
  rod(6.56,40.39,2,.031,.18,wood,Math.PI/2);
  // Armoured feed and cast flanges on the harbor lamp.
  for(const y of [39.26,39.56,39.65]) rod(10.6,y,4.6,.286,.055,0x31383c);
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    rod(10.6+.243*Math.sin(a),39.42,4.6+.243*Math.cos(a),.022,.34,brass);
  }
  rod(8.51,39.25,3.3,.028,4.83,0x191919,Math.PI/2,0,-.55);
  rod(10.6,39.42,4.6,.25,.45,iron);
  for(let i=0;i<5;i++) rod(10.6,39.68+i*.05,4.6,.16,.04,brass);
  rod(10.6,39.97,4.6,.22,.07,iron);
  batch(39.2);
  box(9.8,-2.68,8.22,.28,.47,.17,iron);
  rod(9.8,-2.65,8.1,.079,.09,0xc33b21,0,Math.PI/2);
  box(9.8,-3.02,8.12,.65,.04,.34,iron);
  rod(9.78,-2.95,8,.052,.31,0x303535,Math.PI/2);
  rod(9.96,-2.95,8,.09,.1,brass,Math.PI/2);
  rod(10.017,-2.95,8,.08,.016,0xb4c3b8,Math.PI/2);
  box(10.027,-2.95,8,.005,.14,.009,0x151618,0,.6);
  batch(-4);
  // Lift road deck and truss move together between the stationary towers.
  // Low breakwaters and the two navigation lights at the entrance.
  for(const side of [-1,1]){
    box(536+side*204,-4,869,275,5,30,0x778391);
    box(536+side*69,0,865,7,13,7,0xc4c6c2);
    box(536+side*69,8,865,5,3,5,side<0?0xff8659:0xa5ffe3);
  }
  batch(null);
  box(536,0,867,125,1.6,10,0x788997);
  for(let i=-6;i<6;i++){
    const x=536+(i+.5)*10.33,y=11.5-i*i*.12;
    box(x,y,867,10.6,1.75,2,0x81929c);
    box(x,y/2,867,1.1,Math.hypot(y,10),1.4,0x81929c,(i%2?1:-1)*Math.atan(10/y));
  }
  const span=batch(null);
  const canvas=document.createElement('canvas'); canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d'), grad=ctx.createRadialGradient(48,48,0,48,48,48);
  for(const [n,a] of [[0,1],[.08,1],[.18,.46],[.5,.12],[1,0]]) grad.addColorStop(n,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=grad; ctx.fillRect(0,0,96,96);
  const map=new T.CanvasTexture(canvas);
  const glow=(x,y,z,color,size)=>{
    const m=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    m.position.set(x,y,z); m.scale.setScalar(size); scene.add(m); return m;
  };
  const lights=stations.map(([x,y,z],i)=>glow(x,y+[1.65,1.14,1.65,1.65,1.5,1.5,1.68,2.1,2.1,2,.8][i],z,i===6?0x42ff90:i===2||i===3||i===7||i===8?0xff2816:0xffcf81,i===10?3:1.35));
  lights[7].position.z=lights[8].position.z=.89;
  lights[10].position.y=40.04;
  const shaft=new T.Mesh(new T.CylinderGeometry(.52,.12,8,12,1,true),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{k:{value:0}},
    vertexShader:'varying float h,v; void main(){h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);v=abs(dot(normalMatrix*normal,normalize(p.xyz)));gl_Position=projectionMatrix*p;}',
    fragmentShader:'uniform float k;varying float h,v;void main(){gl_FragColor=vec4(1.,.67,.28,k*v*v*pow(1.-h,3.));}'
  }));
  shaft.position.set(10.6,44.01,4.6); scene.add(shaft);
  const exits=[[-20.6,2.6,.75],[20.6,2.6,.75],[20.6,38.4,1],[1,-1.6,3]].map(p=>glow(...p,0xff1608,3));
  const mist=[-1,0,1].map(i=>{
    const m=glow(12+3*i,-3,14+2*i,0x9fb4c2,15);
    m.material.blending=T.NormalBlending;
    return m;
  });
  const steam=[0,1].map(i=>glow(3.55+2*i,-7,7.3,0xd4dbde,1));
  const machines=SHRINES.map(q=>glow(q.x+.47*Math.sin(q.rot),q.f+1.7,q.z+.47*Math.cos(q.rot),0xff381a,2.8));
  const ring=new T.Mesh(new T.RingGeometry(3.53,3.6,64),new T.MeshBasicMaterial({color:0xffc369,transparent:true,depthWrite:false}));
  ring.rotation.x=-Math.PI/2; ring.position.set(10.6,39.24,4.6); scene.add(ring);
  let next=0,intensity=.4,last=0;
  return (eye,t)=>{
    const dt=Math.max(0,t-last); if(t<last) next=0; last=t;
    const w=me.watch,s=w?.stage??0;
    paper.visible=Math.abs(eye.y-1.5)<2 && eye.distanceTo(paper.position)<14;
    for(const [m,y] of batches) m.visible=y===null||Math.abs(eye.y-y-1.6)<2.2;
    span.position.y=s>=8?37:s===7?w.hold*37/60:0;
    intensity=s===7?(w.lit?1:Math.max(.26,intensity-dt*.22)):.4;
    shaft.visible=s===7; shaft.material.uniforms.k.value=intensity*.4;
    for(const m of exits){
      m.visible=s===3 && eye.distanceTo(m.position)<24;
      m.material.opacity=.55+.45*Math.sin(t*8);
    }
    ring.visible=s===7; ring.material.opacity=intensity;
    lights.forEach((m,i)=>{
      m.visible=!!w && (i===10?s===7:i===7||i===8?s>=1&&s<10:available(w,i)) && eye.distanceTo(m.position)<30;
      m.material.opacity=i===10?intensity:i===7||i===8?s===3?.65+.35*Math.sin(t*9):.35:.73+.27*Math.sin(t*6+i)*Math.cos(t*11);
    });
    if(s===4){
      lights[4].position.y=40.76+.04*Math.sin(t*87);
      lights[4].material.opacity=Math.sin(t*26)>.35?1:.12;
    }
    mist.forEach((m,i)=>{
      m.visible=s===9 && eye.y<1 && eye.distanceTo(m.position)<24;
      m.position.x=9+3*i+1.6*Math.sin(t*.33+i);
      m.material.opacity=.64;
    });
    steam.forEach((m,i)=>{
      const age=(t*1.3+i*.45)%1;
      m.visible=s===2 && eye.distanceTo(m.position)<10;
      m.position.y=-6.93+age*.87;
      m.position.x=3.55+2*i+age*.22*Math.sin(t*3);
      m.material.opacity=.23*Math.sin(age*Math.PI);
      m.scale.setScalar(.32+age*1.22);
    });
    machines.forEach(m=>{
      const d=eye.distanceTo(m.position);
      m.visible=s>0 && d<14;
      m.material.opacity=(s===10?.96:.1+s*.033)*(.75+.25*Math.sin(t*(2+s*.55)));
      if(d<5 && s && t>next){
        const k=kit(),f=56+s*3;
        if(k) k.tone(k.ac.currentTime,1.6,.045*(1-d/5),'triangle',f,f+1,.4);
        next=t+1.4-s*.06;
      }
    });
  };
}
