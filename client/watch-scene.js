import * as T from 'three';
import { lakerWash, rescueLaker, searchlightMount } from './rescue-laker.js';
import { me } from './state.js';
import { kit } from './audio.js';
import { bridgeHeight } from './horizon.js';
import { stations, available, extractionGate } from '../shared/watch.js';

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
  pen.font='bold 19px monospace'; pen.fillText('SHINOBI · FLOOR 14',96,25);
  pen.font='bold 72px monospace'; pen.fillText('1411',96,92);
  const paper=new T.Mesh(new T.PlaneGeometry(.185,.114),new T.MeshBasicMaterial({map:new T.CanvasTexture(slip),alphaTest:.5}));
  paper.position.set(-6.55,1.29,2.98); paper.rotation.set(-.05,Math.PI/2,.1); scene.add(paper);
  // A physical ajar leaf keeps the tag clear of the baked metal: no coplanar faces.
  const cubby=new T.Group(); cubby.position.set(-6.69,1.29,2.83); cubby.rotation.y=-.55;
  const leaf=new T.Mesh(new T.BoxGeometry(.018,.15,.3),new T.MeshBasicMaterial({color:0x777b78})); leaf.position.z=.15; cubby.add(leaf); scene.add(cubby);
  // Identification sits above the existing doors; B's wreck remains the source geometry.
  const liftLabels=[];
  for(const [x,label] of [[-1.5,'A · BOILER ROOM POWER'],[1.65,'B · JAMMED / OUT OF SERVICE']]){
    const plate=document.createElement('canvas'); plate.width=512; plate.height=64;
    const ink=plate.getContext('2d'); ink.fillStyle='#192123'; ink.fillRect(0,0,512,64); ink.fillStyle=x<0?'#d7c49b':'#bd7963'; ink.font='bold 23px monospace'; ink.textAlign='center'; ink.fillText(label,256,40);
    const material=new T.MeshBasicMaterial({map:new T.CanvasTexture(plate)});
    for(const y of [0,36.2]){ const sign=new T.Mesh(new T.PlaneGeometry(2.25,.28),material); sign.position.set(x,y+2.65,1.16); sign.rotation.y=Math.PI; scene.add(sign); liftLabels.push([sign,y]); }
  }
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
  const canvas=document.createElement('canvas'); canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d'), grad=ctx.createRadialGradient(48,48,0,48,48,48);
  for(const [n,a] of [[0,1],[.08,1],[.18,.46],[.5,.12],[1,0]]) grad.addColorStop(n,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=grad; ctx.fillRect(0,0,96,96);
  const map=new T.CanvasTexture(canvas);
  const glow=(x,y,z,color,size)=>{
    const m=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    m.position.set(x,y,z); m.scale.setScalar(size); scene.add(m); return m;
  };
  const lights=stations.map(([x,y,z],i)=>glow(x,y+([1.65,1.14,1.65,1.65,1.5,1.5,1.68,2.1,2.1,2,.8,1.5,2,2][i]),z,i===6?0x42ff90:i===2||i===3||i===7||i===8?0xff2816:0xffcf81,i===10?3:1.35));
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
  // The three west wall cabinets are separate from the perk shrines.
  const machines=[5.06,6,6.94].map(z=>glow(-5.96,1.45,z,0xff381a,2));
  const ring=new T.Mesh(new T.RingGeometry(3.53,3.6,64),new T.MeshBasicMaterial({color:0xffc369,transparent:true,depthWrite:false}));
  ring.rotation.x=-Math.PI/2; ring.position.set(10.6,39.24,4.6); scene.add(ring);
  const mailLamp=glow(-6.48,1.55,3,0xffbf75,.5);
  // The main breaker is a hinged, weighted lever at the existing slate panel.
  const lever=new T.Group(); lever.position.set(-13,-2.68,-7.993);
  // Both arms stop at the pivot. No stem projects back into the switchboard.
  const pivot=new T.Mesh(new T.CylinderGeometry(.065,.065,.37,12),new T.MeshBasicMaterial({color:0x54585a}));
  pivot.rotation.z=Math.PI/2; lever.add(pivot);
  for(const side of [-1,1]){
    const link=new T.Mesh(new T.BoxGeometry(.032,.27,.035),pivot.material);
    link.position.set(side*.148,.135,0);lever.add(link);
  }
  const handle=new T.Mesh(new T.CylinderGeometry(.041,.041,.386,16),new T.MeshBasicMaterial({color:0x9a3720}));
  handle.rotation.z=Math.PI/2;handle.position.y=.27;lever.add(handle);scene.add(lever);
  const spark=glow(-13,-2.6,-7.82,0xffd6a0,1.3), surgeLamp=glow(-13,-1.5,-7.7,0xb6d0df,3);
  // A small rescue laker follows the canal, with searchlights aimed back at the tower.
  const ship=new T.Group(); ship.rotation.y=-Math.PI/2; scene.add(ship);
  let wash, throttle=0;
  const searches=[0,1].map(()=>{ const light=glow(0,0,0,0xc8d5d9,5); const beam=new T.Mesh(new T.ConeGeometry(15,1,8,1,true),new T.MeshBasicMaterial({color:0xa8bdcc,transparent:true,opacity:.025,depthWrite:false,side:T.DoubleSide})); scene.add(beam); return {light,beam}; });
  const beamUp=new T.Vector3(0,1,0), beamTarget=new T.Vector3(), beamDirection=new T.Vector3();
  const {x:gateX,y:gateY,z:gateZ,halfWidth}=extractionGate;
  const evac=glow(gateX,gateY+1.3,gateZ,0x66d9b1,3);
  const gate=new T.Group(), gateSteel=new T.MeshBasicMaterial({color:0x42494a});
  for(const side of [-1,1]){
    const post=new T.Mesh(new T.BoxGeometry(.1,2.5,.12),gateSteel);
    post.position.set(side*halfWidth,1.25,0); gate.add(post);
  }
  const header=new T.Mesh(new T.BoxGeometry(halfWidth*2+.1,.13,.12),gateSteel);
  header.position.y=2.5; gate.add(header); gate.position.set(gateX,gateY,gateZ); scene.add(gate);
  let next=0,air=0,intensity=.4,last=0,powered=false,flip=-10;
  return (eye,t)=>{
    const dt=Math.max(0,t-last); if(t<last) next=air=0; last=t;
    const w=me.watch,s=w?.stage??0;
    for(const [sign,y] of liftLabels) sign.visible=Math.abs(eye.y-y)<5;
    cubby.visible=Math.abs(eye.y-1.5)<2 && eye.distanceTo(paper.position)<14;
    mailLamp.visible=cubby.visible; mailLamp.material.opacity=.25+.35*(Math.sin(t*4)>.15);
    const on=!!(me.open>>12&1); if(on&&!powered){ flip=t; if(t>1&&eye.distanceTo(lever.position)<16){ const k=kit(); if(k){ k.tone(k.ac.currentTime,.13,.5,'triangle',190,38); k.hiss(k.ac.currentTime,.18,.17,'highpass',2300,4800); } } } powered=on;
    const age=t-flip,u=Math.min(1,Math.max(0,age/.65)); lever.rotation.x=Math.PI/2+.8-(on?1.6*u:0); lever.visible=eye.distanceTo(lever.position)<24;
    spark.visible=lever.visible&&age>=0&&age<.26; spark.material.opacity=Math.max(0,1-age/.26); surgeLamp.visible=lever.visible&&age>=0&&age<1.4; surgeLamp.material.opacity=Math.max(0,.18*(1-age/1.4));
    gate.visible=evac.visible=!!w?.extractionOpen&&eye.y<1;
    // The baked Lift Bridge is at (62, 522), with the piers stretching lakeward.
    ship.visible=s>=6&&eye.y>30; ship.position.set(62,-12.2,730-(s>=8?60:w?.hold||0)*2.6);
    if(ship.visible){
      if(!wash){ wash=lakerWash(); ship.add(rescueLaker(),wash); }
      throttle=T.MathUtils.damp(throttle,s===7&&w.lit?1:0,.65,dt);
      wash.visible=throttle>.01;
      wash.material.uniforms.power.value=throttle;
      wash.material.uniforms.time.value=t;
    }
    searches.forEach(({light,beam},i)=>{
      light.visible=beam.visible=ship.visible;
      if(!ship.visible) return;
      const [x,y,z]=searchlightMount;
      light.position.set(x,y,i?z:-z).applyQuaternion(ship.quaternion).add(ship.position);
      beamTarget.set(10+Math.sin(t*.14+i)*20,40,5);
      beamDirection.subVectors(light.position,beamTarget);
      beam.scale.y=beamDirection.length();
      beam.position.copy(light.position).lerp(beamTarget,.5);
      beam.quaternion.setFromUnitVectors(beamUp,beamDirection.normalize());
    });
    paper.visible=Math.abs(eye.y-1.5)<2 && eye.distanceTo(paper.position)<14;
    for(const [m,y] of batches) m.visible=y===null||Math.abs(eye.y-y-1.6)<2.2;
    bridgeHeight.value=s>=8?37:s===7?w.hold*37/60:0;
    intensity=s===7?(w.lit?1:Math.max(.26,intensity-dt*.22)):.4;
    shaft.visible=s===7; shaft.material.uniforms.k.value=intensity*.4;
    for(const m of exits){
      m.visible=s===3 && eye.distanceTo(m.position)<24;
      m.material.opacity=.55+.45*Math.sin(t*8);
    }
    ring.visible=s===7; ring.material.opacity=intensity;
    lights.forEach((m,i)=>{
      m.visible=!!w && (i===1?s>=1&&s<11:i===10?s===7:i===7||i===8?s===3:available(w,i)) && eye.distanceTo(m.position)<30;
      m.material.opacity=i===10?intensity:i===7||i===8?s===3?.65+.35*Math.sin(t*9):.35:.73+.27*Math.sin(t*6+i)*Math.cos(t*11);
    });
    // Static from the set in 1411, for everyone near it, before and after it is tuned.
    if(s>=1 && s<11 && t>air){
      const k=kit(), d=eye.distanceTo(lights[1].position); air=t+.5;
      if(k && d<11){ k.hiss(k.ac.currentTime,.4+Math.random()*.6,(s===1?.11:.06)*(1-d/11),'bandpass',1500+Math.random()*1800,1100,3); air=t+.7+Math.random()*1.1; }
    }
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
