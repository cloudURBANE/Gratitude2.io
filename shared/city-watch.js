// Side route from Superior Street. No change to Gateway's garage seal.
import { sees } from './space.js';
export const LIBRARY=11, INCLINE=12;
export const cityZone=step=>step<3?LIBRARY:INCLINE;
const half=Math.PI/2;
export const stops=[
  {x:95.57,f:-3.96,z:.5,rot:-half,label:'Boiler power'},
  {x:69.39,f:.04,z:-5,rot:half,label:'Gold Room forge'},
  {x:69,f:4.04,z:0,label:'Hold 2F balcony',duration:20},
  {x:-19.5,f:.04,z:-30.72,rot:Math.PI,label:'Banquet power'},
  {x:-23.88,f:.04,z:-55.33,rot:half,label:'The Spot forge'},
  {x:-19.5,f:.04,z:-68.55,rot:0,label:'Hold patio',duration:30}
];
export function facing(p,q,mask){
  const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
  return d<2.3 && Math.abs(p.y-q.f)<1.3 &&
    -Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz>.7*d &&
    sees(p.x,p.y+1.6,p.z,q.x,q.f+1.45,q.z,mask);
}
export function availableCity(w){
  return (w.stage===0||w.stage===10)&&!w.cityDone;
}
export function useCity(g,p,i,slot){
  const w=g.watch;
  if(!availableCity(w)||p.away||g.phase==='over'||!g.zoneOpen(cityZone(i))||i!==(w.city||0)||![0,1,3,4].includes(i)||!facing(p,stops[i],g.mask))return;
  if(i===0)w.libraryOn=true;
  else if(i===3)w.inclineOn=true;
  else {
    const gun=p.guns.find(q=>q.g===slot);
    if(!gun)return;
    if(!gun.up){gun.up=1;g.ev('F',p.id,slot);}
  }
  w.city=i+1;w.cityHold=0;
}
export function tickCity(g,players,dt,surge){
  const w=g.watch,q=stops[w.city];
  if(!availableCity(w)||!q?.duration||!g.zoneOpen(cityZone(w.city)))return;
  const balcony=w.city===2;
  if(!players.some(p=>Math.abs(p.y-q.f)<.65 && (balcony?
    p.x>=68&&p.x<=80&&Math.abs(p.z)<3.7:p.x> -27.8&&p.x< -12&&p.z< -63&&p.z> -68.8)))return;
  if(!w.cityHold)surge(g,'teacher',(balcony?6:10)*g.crowd());
  w.cityHold+=dt;
  if(w.cityHold<q.duration-1e-6)return;
  w.city++;w.cityHold=0;
  if(!balcony){w.cityDone=true;g.phase='over';g.timer=16;}
}
