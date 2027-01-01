import { masonry, relays, vessels } from '../shared/undertow.js';
import * as T from 'three';

const lamps=[];
for(const x of [22,26.5,32,36,39.8])for(const z of [5.2,-1,-5,-10.7,-16.5,-23.8]){
  if(!masonry.some(([a,b,c,d])=>x>a-.3&&x<c+.3&&z>b-.5&&z<d+.5))lamps.push([x,z]);
}
// Store warm and cool pools and wall contact in one small, local light map.
export function lightMap(){
  const w=112,h=144,data=new Uint8Array(w*h*4);
  for(let i=0;i<w*h;i++){
    const x=16+(i%w+.5)/4,z=-27+(Math.floor(i/w)+.5)/4;
    let warm=0,cold=0,edge=1;
    for(const [a,b,c,d] of masonry)edge=Math.min(edge,Math.hypot(Math.max(0,a-x,x-c),Math.max(0,b-z,z-d)));
    for(const [a,b] of lamps){
      const f=1/(1+.48*((a-x)**2+(b-z)**2));
      if(b< -8)cold+=f;else warm+=f;
    }
    data.set([Math.min(255,195*warm),Math.min(255,195*cold),255*edge,255],4*i);
  }
  const t=new T.DataTexture(data,w,h);
  t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}

export function pumpHouse({put,print,drum,done}){
  const iron=0x596263,brass=0xc39751,red=0xb0371f,half=Math.PI/2;
  const box=(x,y,z,a,b,c,color=iron,id=22)=>put(x,y-8.4,z,a,b,c,color,id);
  const pipe=(x,y,z,r,len,angle=0,color=iron)=>put(x,y-8.4,z,r,len,r,color,11,0,drum,angle);
  box(31,-.13,-9.5,22,.26,33,0x9f9687,2);
  box(31,3.33,-9.5,22,.26,33,0x736e64,3);
  for(const [a,b,c,d] of masonry){
    const x=(a+c)/2,z=(b+d)/2;
    box(x,1.6,z,c-a,3.2,d-b,0xc5b7a8,b< -10?21:3);
    box(x,.19,z,c-a+.035,.38,d-b+.035,0x524d45,2);
    box(x,1.13,z,c-a+.02,.125,d-b+.02,b< -10?0x4c908b:0xc27e35,6);
  }
  for(const z of [-4.95,4.95]){
    box(19.5,.009,z,1.14,.016,2.39,iron,11);
    box(19.5,2.82,z,1,.74,2.4,iron,6);
    for(const s of [-1,1]){
      box(19.5,1.22,z+s*1.2,1.1,2.45,.1,brass,6);
      for(const x of [23,28,33,38])box(x,2.99,z+s*.93,.17,.38,.13);
      put(30,-5.68,z+s*.93,.21,21,.21,s>0?red:iron,11,0,drum,0,null,half);
    }
    print('06   /   PUMP HOUSE',18.96,-6.16,z,2,.36,-half);
    print('GATEWAY   /   EXIT',20.04,-5.7,z,2,.36,half);
    for(const x of [23,28,33,38])box(x,2.86,z,.12,.13,2.34);
  }
  for(const z of [-5,5]){
    for(const x of [22,29,35]){
      box(x,1.52,z<0?-6.12:6.77,.18,3.04,.16,iron,6);
      box(x,2.97,z,.18,.36,3.44,iron,6);
    }
    print(z<0?'INTAKE    ←    02':'01    /    WATCH LOG',41.55,-6.6,z,2.6,.5,-half);
  }
  // Ringed steam risers and pressure vessels on the header islands.
  for(const x of [21,28.1,35,40.95]){
    for(const d of [-.22,.22]){
      pipe(x+d,2.67,-16.2,.29,18.7,half,d<0?0xaf6341:0xa1a697);
      for(let z=-24;z< -7;z+=3)pipe(x+d,2.67,z,.37,.105,half,brass);
    }
  }
  for(const [x,z] of vessels){
    pipe(x,1.5,z,.88,3,0,0x647c7c);
    for(const h of [.2,.48,2.24,2.7])pipe(x,h,z,.94,.105,0,brass);
    pipe(x,1.35,z+.45,.42,.26,half,red);
    pipe(x,1.35,z+.61,.19,.09,half);
  }
  for(const [x,z] of lamps){
    box(x,3.02,z,.38,.35,1.3);
    box(x,2.82,z,.26,.09,1.16,z< -8?0xb5eaff:0xffac50,-1);
    for(const d of [-.45,0,.45])box(x,2.81,z+d,.32,.14,.03);
  }
  for(const [i,{x,z,rot}] of relays.entries()){
    const s=Math.cos(rot);
    box(x,1.18,z-s*.13,1.38,1.94,.29,0x49605e,6);
    box(x,1.48,z+s*.04,1.16,.86,.11,0x212729);
    for(const d of [-.36,0,.36]){
      pipe(x+d,1.59,z+s*.13,.28,.1,half,brass);
      box(x+d,1.59,z+s*.186,.022,.18,.018,0xffdfae,-1);
      box(x+d,1.23,z+s*.12,.19,.065,.04,0x55ffcf,-4-i);
    }
    for(let j=0;j<6;j++)box(x,.5+j*.065,z+s*.025,.96,.035,.05);
    print(['1411   /   WATCH LOG','02   /   INTAKE','03   /   LIBRARY'][i],x,-6.4,z+s*.07,1.28,.24,rot);
  }
  print('WEST RELAY    ←    03',32,-6.5,-12.46,1.98,.39,0);
  print('02    →    EAST INTAKE',25.5,-6.5,-12.46,1.08,.24,0);
  print('←    01   /   LOG',27.95,-6.5,0,2.7,.5,-half);
  return done();
}
