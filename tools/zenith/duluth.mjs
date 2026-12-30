// Local street coordinates in metres, +x along Superior towards downtown.
// Rounded from © OpenStreetMap contributors (ODbL), see duluth.md.
// These elevations replace the coarse, light-blocking shells in city.py.
import { Mesh } from '../bake/lib.mjs';
const steel=[.39,.44,.48], limestone=[1,.94,.84], slate=[.45,.51,.57], glass=[.11,.16,.2];
export function downtown(w) {
  let m=w.city=new Mesh(), seed=514;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const box=(x,y,z,a,b,c,l=2,t=limestone,flag=0,ry=0)=>m.box(a,b,c,l,t,[x,y,z],[0,ry,0],{tile:l===21?2.2:3.2,flag});
  const cyl=(x,y,z,r,R,h,l=22,t=steel,n=16)=>m.cyl(r,R,h,l,t,[x,y,z],[0,0,0],n,{tile:3});
  // A single recessed-looking window plane. Keep the street backdrop inexpensive.
  function pane(x,y,z,width,height,a=0,lit=false) {
    const c=Math.cos(a),s=Math.sin(a),k=m.v.length;
    const tint=lit?[.56,.38+rand()*.1,.23]:glass;
    for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]])
      m.vert([x+c*width*(i-.5),y+j*height,z-s*width*(i-.5)],[s,0,c],[i,j],tint,lit?0:11,{flag:lit?3:1});
    m.tri(k,k+1,k+2);m.tri(k,k+2,k+3);
  }
  // Behind the playable curbs. Keep the sloping avenue open.
  box(0,-1.1,-74,400,2,89,27);
  box(-110,-2,3,159,3.8,65,18);
  box(138,-4.9,3,191,2,65,18);
  box(0,-5.2,91,390,2,117,18);
  box(0,-5,-16,350,1,18,18);
  // West Superior, across the street. Projecting brick piers, lintels and
  // glazed shopfronts under the office floors.
  box(14,8,-58,48,16.2,40,21,[.89,.75,.68]);
  box(45.5,8,-61,15,16.2,34,21);
  for(const [x,z,n] of [[-10,-38,8],[38,-44,3],[-94,-51,5]]) {
    if(x< -20) box(x+15,7,z-12,30,14,24,23);
    const bay=x===38?5:6;
    for(let j=0;j<n;j++){
      const u=x+(j+.5)*bay;
      box(u-bay/2+.12,7.55,z+.21,.49,15.1,.5,21);
      box(u,2,z+.12,bay-.55,3.75,.23,22,steel);
      for(let i=-1;i<=1;i++){
        pane(u+i*1.48,.35,z+.27,1.36,2.75,0,rand()<.2);
        for(let row=0;row<3;row++) pane(u+i*1.5,4.7+row*3.53,z+.055,1.23,2.24,0,rand()<.12);
      }
      box(u,3.67,z+.76,bay-.26,.22,1.55,22,steel);
      for(const y of [4.54,8.07,11.6,15.36]) box(u,y,z+.18,bay,.16,.46);
    }
  }
  // The circular hotel tower above its rectangular podium.
  box(145,6,-60,58,12,38,2,slate);
  for(const y of [2,6.5,10]){
    box(145,y,-60,58.2,2.1,38.2,11,glass);
    box(145,y+1.1,-60,59,.23,39);
  }
  for(let z=-77;z<-40;z+=4) box(115.65,6,z,.76,12,.56);
  for(let x=118;x<174;x+=4) box(x,6,-40.65,.56,12,.76);
  cyl(143,29,-59,13.2,13.2,36,2,limestone,32);
  for(let j=0;j<11;j++){
    cyl(143,14+3*j,-59,13.65,13.65,.33,2,slate,32);
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16;
      pane(143+13.3*Math.sin(a),14.48+3*j,-59+13.3*Math.cos(a),2.24,1.97,a,rand()<.21);
    }
  }
  cyl(143,47.8,-59,13.7,16,2.1,2,limestone,32);
  cyl(143,50,-59,15.95,15.95,2.4,11,glass,32);
  cyl(143,51.5,-59,16.45,16.45,.75,2,limestone,32);
  // Main library. The curved projecting soffit wraps around the east end.
  for(const [y,h,r,l,col] of [[-.35,8,10,21,limestone],[4,1,15,2,limestone],[5.9,2.8,14,11,glass],[9.2,3.9,15.1,22,slate],[11.28,.25,15.2,2,limestone]]){
    box(109,y,5,82,h,r*2,l,col);
    cyl(150,y,5,r,r,h,l,col,24);
  }
  for(let x=71;x<150;x+=6) box(x,5.9,-9.1,.23,2.8,.37,22,steel);
  for(let z=-7;z<20;z+=5) box(68.4,1,z,.76,5.6,.78);
  box(67.85,1.6,5,.46,3.6,18,11,glass);
  box(64.8,3.5,5,7,.36,22);
  for(let z=-4;z<15;z+=3) box(62.25,-.24,z,.45,7.5,.45,22,steel);
  for(let z=-8;z<19;z+=2) box(67.75,5.9,z,.6,2.8,.14,22,steel);
  // Lift-house air handlers and raised return ducts.
  for(const x of [-4,-1,2]){
    box(x,43,4,2,1.4,2.6,22,slate);
    for(let j=0;j<6;j++) box(x,42.7+j*.14,5.32,1.76,.09,.11,22,steel);
    cyl(x,43.78,4,.8,.8,.17);
    box(x,42.68,2.2,.85,.54,1.2,22);
  }
  // Train shed, parking ramp and the Depot's paired turrets.
  box(130,1,86,100,10,36,21);
  box(119,6,86,105,1,39,22,slate);
  box(113,4,57,54,16,14,23);
  box(113,13,57,57,2,16,22,steel);
  for(const x of [95,111,130]){
    cyl(x,6,50,4.2,4.2,20,23,limestone);
    cyl(x,21,50,5,.24,11,22,slate);
    cyl(x,27,50,.12,.08,1.8);
  }
  for(let i=0;i<3;i++){
    box(10,-3+i*2.8,75,68,.48,70,2,slate);
    box(10,-2.57+i*2.8,40,68,.85,.44);
  }
  for(let i=-23;i<45;i+=5.5) box(i,.25,40,.58,7,.75);
  box(10,.15,73,65,7,62,22,steel);
  for(let x=-19;x<=41;x+=6) box(x,3.6,75,.11,.015,64,4,limestone);
  // Guardrails on the exposed ends of the block.
  for(const x of [-30.5,42.5]){
    for(const y of [.54,1.02]) box(x,y,-18,.09,.09,21,22,steel);
    for(let z=-28;z<-7;z+=2) box(x,.54,z,.115,1.14,.115,22,steel);
  }
  box(0,.52,-29.6,73,1.04,.53,2,slate);
  m=w.far=new Mesh();
  // Beyond the railroad, the waterfront and the canal. The bridge is about
  // one kilometre from the tower (46.7790 N, 92.0929 W).
  box(0,-8,620,2100,1,1040,11,[.16,.23,.29],1);
  box(0,-6.35,176,900,1.4,95,18);
  for(let z=147;z<179;z+=6) box(0,-5.6,z,460,.3,1.9,22,steel);
  for(let i=-8;i<11;i++){
    const h=9+rand()*28,z=-134-rand()*45;
    box(i*27,h/2,z,21,h,26,i%2?21:23,slate);
    box(i*27,h+1,z,8,2,8,22,steel);
  }
  const X=536,Z=867;
  function beam(x,y,u,v,r) {
    m.tube([[X+x,y,Z,r],[X+u,v,Z,r]],22,[1.3,1.28,1.19],{seg:4,cap:false,tile:5});
  }
  for(const s of [-1,1]){
    box(X+131*s,-6,Z,136,4,120,2,slate);
    for(const k of [-1,1]) beam(62*s+k*9,-5,62*s+k*5,62,1.24);
    for(let j=0;j<5;j++){
      const y=j*13-4,a=9-.8*j;
      for(const k of [-1,1]) beam(62*s+k*a,y,62*s-k*(a-.8),y+13,.55);
    }
  }
  // The movable lower span is drawn in client/zenith.js.
  for(const y of [51]){
    beam(-62,y,62,y,1);
    for(let j=0;j<12;j++){
      const x=-62+j*124/12,u=x+124/12,f=t=>y+8+5*(1-(t/62)**2);
      beam(x,f(x),u,f(u),.99);
      beam(x,y,u,f(u),.5);beam(x,f(x),u,y,.5);
    }
  }
}
