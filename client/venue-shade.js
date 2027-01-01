import * as T from 'three';
import { fittings, structure } from '../shared/annex.js';
import { returns } from '../shared/venues.js';

// Bake static contact shadows once. Rows 0–39 hold the alley, followed
// by three 20 m library strips, with a gutter between floors.
export function venueShade(){
  const scale=12, width=48*scale, height=100*scale;
  const data=new Uint8Array(width*height).fill(255);
  function stamp(x,y,z,w,d,strength,blur,round=false){
    const alley=x<0, u=x+(alley?28.5:-50), v=z+(alley?69.5:69+20*Math.round(y/4));
    const a=w/2, b=d/2;
    const x0=Math.max(0,Math.floor((u-a-blur)*scale)), x1=Math.min(width,Math.ceil((u+a+blur)*scale));
    const z0=Math.max(0,Math.floor((v-b-blur)*scale)), z1=Math.min(height,Math.ceil((v+b+blur)*scale));
    for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){
      const dx=Math.abs((i+.5)/scale-u), dz=Math.abs((j+.5)/scale-v);
      const gap=round?Math.hypot(dx,dz)-a:Math.hypot(Math.max(0,dx-a),Math.max(0,dz-b));
      const t=Math.min(1,Math.max(0,gap/blur));
      const p=j*width+i;
      data[p]=Math.max(42,data[p]*(1-strength*(1-t)*(1-t)*(1+2*t)));
    }
  }
  for(const {x,y,z,X,Z,Y,kind} of structure){
    if(kind===0 && Y-y>1.5 && Math.abs(y-4*Math.round(y/4))<.1)
      stamp((x+X)/2,y,(z+Z)/2,X-x,Z-z,.49,.57);
  }
  for(const {x,y,z,w,d,kind} of fittings){
    if(['pub','reading','patio','conference'].includes(kind)){
      stamp(x,y,z,1,1,.44,.72,true);
      if(kind==='pub')for(const side of [-1,1])stamp(x,y,z+.78*side,.39,.39,.71,.28,true);
      stamp(x,y,z,.52,.52,.78,.16,true);
    }else if(kind.endsWith('Table')||kind==='banquet'){
      const long=kind==='banquet';
      stamp(x,y,z,w-.36,long?2.56:.63,.48,.68);
      for(const side of [-1,1])for(const offset of [-.36,.36])
        stamp(x+offset,y,z+side*(long?1.53:.59),.36,.36,.5,.32,true);
    }else{
      const round=['pier','column','boiler'].includes(kind);
      stamp(x,y,z,w*.89,d*.89,.68,.52,round);
    }
  }
  for(let j=0;j<8;j++)stamp(-23.8,0,-60.65+j*1.33,.39,.39,.72,.29,true);
  for(const z of returns){
    stamp(-7.85,0,z,.69,1.43,.63,.49);
    stamp(-3.65,0,z,.54,.49,.76,.44);
  }
  const tex=new T.DataTexture(data,width,height,T.RedFormat);
  tex.magFilter=tex.minFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}
