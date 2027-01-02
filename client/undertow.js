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
  // The old steam mains are part of the baked z5 mesh. These blind
  // flanges meet its cut planes on BOTH sides of each new passage.
  for(const side of [-1,1])for(const edge of [-1,1]){
    const z=side*4.95+edge*1.2;
    for(const [x,y,d] of [[18.56,.58,.5],[18.62,1.24,.34],[18.76,1.72,.12]]){
      pipe(x,y,z,d+.073,.09,half);
      pipe(x,y,z-edge*.054,d*.78,.034,half,0x323b3a);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3,r=d*.46;
        pipe(x+r*Math.cos(a),y+r*Math.sin(a),z-edge*.05,.033,.03,half,brass);
      }
    }
  }
  // Insulated, jacketed and condensate lines end before the stair voids.
  for(const [x,z,dir] of [[-4.78,-7,1],[4.63,-7,-1],[1.77,7,1],[7.33,7,-1]]){
    for(const [off,y,d] of [[.44,2.24,.5],[.98,2.42,.34],[.18,2.42,.12]]){
      const cap=d+.076,t=z-Math.sign(z)*off;
      put(x,y-8.4,t,cap,.105,cap,iron,11,0,drum,0,null,half);
      put(x+dir*.06,y-8.4,t,d*.77,.038,d*.77,0x353d41,11,0,drum,0,null,half);
      box(x-dir*.22,(y+3.18)/2,t,.045,3.18-y,.05);
    }
  }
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
      for(const x of [23,28,33,38])box(x,2.91,z+s*.93,.12,.56,.13);
      const line=(x,d,r,col,id=11)=>put(x,-5.78,z+s*.93,r,d,r,col,id,0,drum,0,null,half);
      line(30.86,21.62,.21,s>0?red:iron);
      for(const x of [20.1,23,28,33,38,41.54]){
        line(x,.11,.27,iron);
        line(x,.04,.285,brass,z>0?-4:s>0?-5:-6);
      }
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
      const end=x===40.95?-7.1:-9;
      pipe(x+d,2.58,(-25.6+end)/2,.29,25.6+end,half,d<0?0xaf6341:0xa1a697);
      for(const [cap,sign] of [[-25.54,-1],[end-.06,1]]){
        pipe(x+d,2.58,cap,.406,.12,half,iron);
        pipe(x+d,2.58,cap+sign*.06,.282,.027,half,0x344149);
        for(let j=0;j<6;j++){
          const a=j*Math.PI/3;
          pipe(x+d+.171*Math.cos(a),2.58+.171*Math.sin(a),cap+sign*.061,.031,.033,half,brass);
        }
      }
      for(const z of [-23,-17,-11])box(x+d,2.88,z,.04,.6,.06);
      for(let z=-24;z<end;z+=3)pipe(x+d,2.58,z,.37,.105,half,brass);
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
      pipe(x+d,1.59,z+s*.185,.226,.018,half,0x242e30);
      for(let j=-4;j<=4;j++){
        const a=j*.55;
        box(x+d+.089*Math.sin(a),1.59+.089*Math.cos(a),z+s*.197,.012,.014,.008,0xf7d695,-1);
      }
      const a=d*3+i*.55;
      put(x+d+.032*Math.sin(a),-6.81+.032*Math.cos(a),z+s*.202,.012,.086,.009,0xffdeb2,-1,0,undefined,0,null,-a);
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
