import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ray,Vector3} from 'three';
import {GUNS} from '../shared/guns.js';
import {viewMaterial,magazinePose} from '../client/weapon-material.js';
import {debrief,marker,promptBand} from '../client/tower-ui.js';
import {readWorld,unpack} from '../tools/bake/world.mjs';
const world=readWorld('maps/zenith/world.bin');
const src=f=>readFileSync(f,'utf8');

test('Every receiver, slide and magazine can be forged without changing any avatar uniform',()=>{
  const state={uTeam:{value:51},uG2W:{value:12},uForge:{value:0}};
  const hands=['R','L','C'].map(()=>viewMaterial('arm',state)), before=structuredClone(hands);
  for(const {id} of GUNS) {
    for (const suffix of ['','_s','_m']) {
      if(suffix&&!world.meta.mesh[id+suffix]) continue;
      assert.ok(world.meta.mesh[id+suffix]);
      const [tags,u]=viewMaterial('weapon',state);
      assert.ok('WEAPON' in tags);u.uForge.value++;
      for(const [tag,uniforms] of hands) {
        assert.ok(!('WEAPON' in tag));assert.ok(!('uForge' in uniforms));
        assert.equal(uniforms.uTeam,state.uTeam);
      }
      assert.deepEqual(hands,before);
    }
  }
  assert.deepEqual(viewMaterial('blade',state),[{GUN:''},{uG2W:state.uG2W}]);assert.match(src('client/arms.js'),/M\('katana', 'blade'\)/);
  assert.match(src('client/gfx.js'),/#ifdef WEAPON\s+uniform vec3 uForge/);
});

test('Extended magazine travels axially inside the grip and retains finite texture coordinates',()=>{
  const mag=[],axis=world.meta.guns.pistol.down;
  for(let i=0;i<=550;i++) {
    const s=i*.001; magazinePose(mag,axis,s);
    if(s<=.123){assert.equal(Math.abs(mag[0])+Math.abs(mag[3]),0);assert.equal(mag[2],axis[2]*s);}
    assert.ok(mag.every(Number.isFinite));
  }
  const {v}=unpack(world,'pistol_m');
  assert.ok(v.every(q=>[...q.p,...q.uv].every(Number.isFinite)));
  assert.ok(v.filter(q=>q.p[1]<-.06).every(q=>q.layer===9));
});

test('Zenith City is the same game: ninjas with swords against dragons',()=>{
  const base=readWorld('assets/world.bin'), bytes=(w,n)=>Object.fromEntries(['P','N','U','C','B','W','I','J'].filter(k=>w.meta.mesh[n][k]).map(k=>{const [i,l]=w.meta.mesh[n][k];return [k,Buffer.from(w.body.subarray(i,i+l)).toString('base64')];}));
  for(const name of ['dragon','katana','handR','handL','handC']) assert.deepEqual(bytes(world,name),bytes(base,name),name);
  for(const f of ['client/hud.js','client/main.js','client/menu.js','client/tower-ui.js','client/watch.js','tools/zenith/cast.mjs','tools/build.mjs'])
    assert.doesNotMatch(src(f),/pry ?bar|survivor'|aircraft|interceptor|utility unit|gateway towers/i,f);
});

test('The report tells how the night watch ended',()=>{
  const records=Array.from({length:12},(_,stage)=>debrief({stage,elapsed:65},10,12));
  assert.match(records[9].quest,/4\/5/);
  assert.equal(records[10].outcome,'Kept the Watch');
  assert.equal(records[11].outcome,'Escaped via Garage');
  assert.match(records[11].record,/1:05 · Best on this device: Round 12/);
});

test('Occluded and offscreen allies get a bounded chevron and no centered tag',()=>{
  for(const [x,y,behind] of [[.1,0,false],[.3,.2,true],[0,0,false],[-2,1,false]]) {
    const q=marker(44,true,x,y,behind);
    assert.ok(q.edge && Math.max(Math.abs(q.x),Math.abs(q.y))>=.78);
    assert.ok(q.opacity<marker(4,false,0,0,false).opacity);
  }
  assert.equal(marker(5,false,.2,.3,false).edge,false);
});
test('Safe band clears the reticle, shooting hand, and ammunition card on tablet and mobile',()=>{
  for(const [w,h,s] of [[844,390,21],[932,430,21],[1366,1024,20],[1024,1366,20]]) {
    for(const sign of [-1,1]) {
      const base=h>=600?h*.35:100;
      const controls=[[120,base,46],[96,base+98,36],[215,47,28,122]].map(([x,y,r,half])=>({x:sign===1?w-x:x,y:h-y,r,half}));
      const p=promptBand(w,h,s,controls,sign<0);
      assert.ok(p.y-p.height/2>h/2+13);
      for(const c of controls)assert.ok(Math.abs(c.x-p.x)>p.width/2+(c.half||c.r)||Math.abs(c.y-p.y)>p.height/2+c.r);
    }
  }
});
test('HEARD entries in apartment 1411 are strictly chronological',()=>{
  const log=src('tools/zenith/floor14_signs.py').split("'HEARD'")[1].split('\n')[1];
  const stamps=[...log.matchAll(/'(\d{4}) /g)].map(x=>+x[1]);
  assert.ok(stamps.length>=5 && stamps.every((s,i)=>s%100<60&&(!i||s>stamps[i-1])));
});
const rooms={};
const room=name=>rooms[name]??=unpack(world,'s_'+name);
function hit(names,origin,dir,max) {
  const ray=new Ray(new Vector3(...origin),new Vector3(...dir)), point=new Vector3();
  for(const name of names) {
    const mesh=room(name), pts=mesh.v.map(v=>new Vector3(...v.p)), ids=mesh.t;
    for(let i=0;i<ids.length;i+=3){
      if(ray.intersectTriangle(pts[ids[i]],pts[ids[i+1]],pts[ids[i+2]],true,point)&&point.distanceTo(ray.origin)<max)return true;
    }
  }
  return false;
}
test('Packed Bowery lintel, southwest fill and collapsed ceiling stop outward rays',()=>{
  for(const x of [-15,-14,-13])assert.ok(hit(['z6','z5'],[x,-5.6,10.6],[0,0,-1],1.8),'lintel '+x);
  for(const x of [-20.8,-17,-12.6])assert.ok(hit(['z6'],[x,-5.3,29.9],[0,0,1],1.7),'fill '+x);
  for(const x of [8.9,9.4,10,10.7])assert.ok(hit(['z9','z10'],[x,38.5,0],[0,1,0],.71),'recess '+x);
});
test('Packed elevator ceiling is continuous at center, returns and header',()=>{
  for(const x of [-1.14,-.45,0,.45,1.14])for(const z of [-1.18,0,1.25])assert.ok(hit(['car'],[x,1.6,z],[0,1,0],.86),x+','+z);
});
test('Packed dining tables have four legs from the floor to the underside',()=>{
  const wood=room('z9').v.filter(v=>v.layer===5).map(v=>v.p);
  for(const [x,z,w,d,h,angle] of [[-2.3,-6.35,.85,.85,.75,0],[7.4,9.6,1.5,.85,.74,.08],[-12.3,-7.75,.8,.8,.74,0]]){
    for(const i of [-1,1])for(const j of [-1,1]){
      const a=i*(w/2-.07),b=j*(d/2-.07),cx=x+a*Math.cos(angle)-b*Math.sin(angle),cz=z-b*Math.cos(angle)-a*Math.sin(angle);
      const near=wood.filter(([u,,v])=>Math.hypot(u-cx,v-cz)<.046);
      for(const height of [0,h-.035])assert.ok(near.some(([,y])=>Math.abs(y-36.2-height)<.006),[x,z,i,j,height].join());
    }
  }
});
test('No red survey pins or suspended planks remain in the entry and chest paths',()=>{
  const pins=room('z6').v.filter(({p:[x,y,z],tint:[r,g]})=>x>15&&x<20.2&&z>24.9&&z<28.2&&Math.abs(y+8.035)<.043&&r>g*1.6);
  assert.equal(pins.length,0);
  assert.doesNotMatch(src('tools/zenith/lobby.py'),/at\(2\.35, -6\.05|tape\(\[\(\.78, 1\.35/);
  assert.doesNotMatch(src('tools/zenith/bowery.py'),/15\.4 \+ i \* 1\.5|the mast:/);
});
test('No stray red line runs over the garage charging cart',()=>{
  const mesh=room('z3'),used=new Set(mesh.t),line=mesh.v.filter((v,i)=>{const {layer,p:[x,y,z],tint:[r,g,b]}=v;return used.has(i)&&layer===9&&x>11&&x<12.3&&y>-3.8&&y<-2.6&&z>-4&&z<-2.8&&r>g*1.5&&r>b*1.5;});
  assert.equal(line.length,0);
});
test('Every creature of the city has a valid skinned mesh',()=>{
  for (const name of ['teacher','teacher2','principal','sub','ninja','dragon']){
    const mesh=unpack(world,name);
    assert.ok(mesh.v.length>800,name);
    assert.ok(mesh.v.every(v=>v.p.every(Number.isFinite)),name);
  }
});

import {pickupScale,pickupHeight,pulseReach,contactRadius} from '../client/tower-effects.js';
test('Revive rings and contact shadows stop at the closed side of a wall',()=>{
  const wall=(x,y,z,dx,dy,dz,max,mask)=>mask===1&&dx>0?Math.min(max,(1-x)/dx):max;
  for (const floor of [-8,0,36.2,39.2]) {
    for (let i=0;i<40;i++) {
      const a=i*Math.PI/20,c=Math.cos(a),s=Math.sin(a);
      const r=pulseReach(.78,floor,0,c,s,.91,1,wall);
      assert.ok(.78+r*c<=1 && r>=0 && r<=.91);
      assert.equal(pulseReach(.78,floor,0,c,s,.91,0,wall),.91);
    }
    assert.ok(contactRadius([.78,floor,0],floor,2,1,wall)<.14);
    assert.equal(contactRadius([0,floor+3,0],floor,2,1,wall),0);
    assert.equal(contactRadius([0,floor,0],floor,2,1,wall),.21);
  }
});
test('Drops stay below the eye and disappear before reaching the near plane',()=>{
  for(let d=0;d<80;d+=.05) {
    const scale=pickupScale(d);
    assert.ok(d<.34?scale===0:scale>0 && scale<=.8);
    for (const h of [.36,.75,2.4,6.36])assert.ok(pickupHeight(h)*scale<.70);
  }
});
// Bones: 0 pelvis, 1 chest, 2 head, 3-5 right arm, 6-8 left arm, 9-14 legs. Cloth may join chest and upper arm at the shoulder seam and nowhere else.
test('No triangles tether either sleeve to the hip, the head or the other arm when reaching for a weapon',()=>{
  const files=['../assets/world.bin','../maps/frostbell/world.bin','../maps/zenith/world.bin'];
  for(const file of files){
    const w=readWorld(new URL(file,import.meta.url).pathname), h=w.meta.mesh.ninja, [bi,bl]=h.B, [wi,wl]=h.W;
    const b=w.body.subarray(bi,bi+bl), weights=w.body.subarray(wi,wi+wl), {t}=unpack(w,'ninja'), seen=new Set();
    for(let i=0;i<t.length;i+=3) {
      const on=new Set(); for(const id of t.slice(i,i+3))for(let k=4*id;k<4*id+3;k++)if(weights[k]){on.add(b[k]);seen.add(b[k]);}
      const arms=[...on].filter(k=>k>2&&k<9); if(!arms.length)continue;
      assert.equal(new Set(arms.map(k=>k<6)).size,1,file+' face '+i/3+' joins the two arms');
      const rest=[...on].filter(k=>k<3||k>8); if(!rest.length)continue;
      assert.deepEqual(rest,[1],file+' face '+i/3+' ties an arm to bone '+rest);
      assert.ok(arms.every(k=>k===3||k===6),file+' face '+i/3+' ties a forearm to the chest');
    }
    for(const k of [0,1,2,3,4,5,6,7,8])assert.ok(seen.has(k),file+' has no bone '+k);
  }
});
test('The packed lobby has no upright meal cards, and supply lockers stand at the counter',()=>{
  const cards=room('z1').v.filter(({layer,p:[x,y,z]})=>layer===31&&x< -11&&x> -13&&y<1.2&&Math.abs(z-.52)<.2);
  assert.equal(cards.length,0);
  const cabinet=room('z0').v.filter(({p:[x,,z],layer})=>Math.abs(x-8.35)<.34&&Math.abs(z-3.4)<.39&&layer===22);
  for(const h of [0,1.44])assert.ok(cabinet.some(v=>Math.abs(v.p[1]-h)<.01));
});
