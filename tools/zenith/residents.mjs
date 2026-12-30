import {clothedBody} from '../bake/creatures.mjs';
import {Mesh, L, PAINT, noise3, V} from '../bake/lib.mjs';
const dark=[.23,.23,.24], steel=[.64,.61,.55], hazard=[.93,.56,.26];
const own=i=>({b:[i,0,0],w:[1,0,0],flag:PAINT});
export function resident(name, rig) {
  const bones=rig.map(([a,b,up])=>({a,b,up}));
  const heavy=name==='principal', utility=name==='teacher2'||heavy, k=heavy?1.28:1;
  const coat=heavy?[.35,.4,.38]:utility?[.76,.37,.18]:name==='sub'?[.45,.32,.29]:[.36,.42,.5];
  const skin=[.85,.77,.69], parts=[];
  function segment(i,r0,r1,tint,layer=L.cloth) {
    const {a,b}=bones[i];
    parts.push({a,b,ra:r0*k,rb:r1*k,bone:i,tint,layer,k:.025});
  }
  function pad(i,c,r,tint,layer=L.cloth,cut=false) {
    parts.push({c,r:r.map(e=>e*k),bone:i,tint,layer,cut,k:.012});
  }
  segment(0,.142,.132,coat);
  const chest=bones[1], head=bones[2], face=V.mix(head.a,head.b,.48);
  const local=(x,y,z)=>V.add(face,[x*k,y*k,z*k]);
  segment(1,.125,.096,coat);
  pad(1,V.mix(chest.a,chest.b,.6),[.193,.21,.133],coat);
  pad(0,bones[0].a,[.177,.124,.13],dark);
  pad(1,chest.b,[.102,.084,.098],coat);
  parts.push({a:chest.b,b:face,ra:.069*k,rb:.056*k,bone:2,tint:skin,layer:L.bone,k:.014});
  pad(2,face,[.092,.122,.104],skin,L.bone);
  pad(2,local(0,-.063,-.044),[.062,.065,.061],skin,L.bone);
  pad(2,local(0,-.018,-.104),[.018,.035,.025],skin,L.bone);
  pad(2,local(0,-.067,-.102),[.04,.014,.021],dark,L.leather,true);
  for (const s of [-1,1]) {
    pad(2,local(s*.034,.004,-.093),[.024,.018,.02],dark,L.leather,true);
    pad(2,local(s*.088,-.007,0),[.014,.029,.018],skin,L.bone);
    const a=s===1?4:7, leg=s===1?10:13;
    segment(a,.081,.066,coat); segment(a+1,.064,.044,coat);
    const {a:w,b:t}=bones[a+2];
    pad(a+2,V.mix(w,t,.39),[.038,.072,.049],utility?dark:skin,L.leather);
    for(let j=0;j<4;j++) {
      const start=V.add(V.mix(w,t,.55),[0,0,(j-1.5)*.021]);
      parts.push({a:start,b:V.add(start,[-s*.027,-(.078-.008*Math.abs(j-1)),.008]),ra:.014,rb:.009,bone:a+2,tint:utility?dark:skin,layer:L.leather,k:.004});
    }
    segment(leg,.092,.073,dark); segment(leg+1,.073,.059,dark);
    segment(leg+2,.066,.045,dark,L.leather);
  }
  const m=clothedBody(parts,{bones,cell:.009*k,tris:heavy?4800:3700,soft:.018,
    detail:(x,y,z)=>.003*Math.sin(y*70+noise3(x*13,y*8,z*11)*4),
    color:([x,y,z],n,p,ao)=>{
      const grime=noise3(x*27,y*21,z*28);
      const wound=p.bone===2 && z<face[2]-.065 && ((y-face[1]<-.04 && x<.02) || Math.abs(y-face[1])<.016);
      return (wound?[.31,.12,.1]:p.tint).map(c=>c*(.76+.24*ao+.18*grime));
    }},4);
  for (const v of m.v) {v.flag=PAINT;v.p[1]=Math.max(.003,v.p[1]);}
  m.lod=1100;
  if (utility) {
    m.cyl(.113*k,.086*k,.08*k,L.steel,heavy?dark:hazard,local(0,.093,0),[0,0,0],16,own(2));
    m.cyl(.125*k,.124*k,.012*k,L.steel,dark,local(0,.055,-.01),[0,0,0],16,own(2));
    for(const i of [4,7]) m.cyl(.087*k,.087*k,.04,L.cloth,steel,V.mix(bones[i].a,bones[i].b,.35),[0,0,i===4?.18:-.18],12,own(i));
  } else m.cyl(.099,.081,.071,L.cloth,dark,local(0,.09,0),[0,0,0],16,own(2));
  for(const side of [-1,1]) m.box(.1*k,.109*k,.038,L.cloth,coat,[side*.08*k,chest.a[1]+.19*k,-.114*k],[0,0,0],{...own(1),bevel:.008});
  return m;
}

// Quarantine aircraft. Articulated booms preserve the existing hit volumes.
export function aircraft(rig) {
  const m=new Mesh();
  for(const i of [0,1,2,3,4,5,6,7,8,9,10,12,13,18,19,24,25,27,28,30,31,33,34]) {
    const [a,b]=rig[i], r=i===10?.49:i===4?.83:i===3||i===5?.6:i>20?.11:i>5?.18:.31;
    m.tube([[...a,r],[...V.mix(a,b,.82),r*.91],[...b,r*.8]],L.steel,dark,{cap:true,seg:8,flag:PAINT,bones:[own(i),own(i),own(i)]});
    m.box(r*1.45,r*.74,r*1.52,L.steel,i%3?steel:hazard,V.mix(a,b,.5),[0,0,0],{...own(i),bevel:r*.09});
  }
  for(const i of [13,19]) {
    const p=rig[i][1];
    m.cyl(.78,.75,.29,L.steel,dark,p,[0,0,0],20,own(i));
    m.cyl(.65,.66,.307,L.steel,steel,p,[0,0,0],20,own(i));
    for(let j=0;j<6;j++) m.box(1.28,.33,.049,L.steel,dark,p,[0,j*Math.PI/6,0],own(i));
  }
  m.cyl(.32,.24,.28,L.steel,hazard,rig[10][1],[Math.PI/2,0,0],12,own(10));
  return m;
}
export function pryBar() {
  const m=new Mesh();
  m.tube([[0,-.22,0,.013],[0,.38,0,.014],[0,.47,.014,.014],[0,.51,.052,.014],[0,.52,.094,.01]],L.rust,[.66,.45,.32],{seg:8,cap:true});
  m.cyl(.017,.017,.21,L.leather,dark,[0,-.025,0],[0,0,0],10);
  for(const s of [-1,1]) m.box(.012,.013,.055,L.steel,steel,[s*.008,.521,.11],[0,s*.04,0],{bevel:.002});
  return m;
}
