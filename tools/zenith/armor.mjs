// Quilted parka, storm hood, respirator and radio pack in the survivor bind pose.
import { L, PAINT } from '../bake/lib.mjs';
export function armor(m) {
  const shell = [.38,.43,.45], rubber = [.19,.2,.22], tape = [.86,.69,.4];
  const own = i => ({b:[i,0,0],w:[1,0,0],flag:PAINT});
  for (const v of m.v) {
    const [,y] = v.p;
    v.flag = PAINT;
    v.tint = (v.layer === L.leather ? rubber : y < .96 ? [.32,.31,.3] : shell).map(c=>c*v.ao);

  }
  const panel=(i,p,size,c,layer=L.cloth)=>m.box(...size,layer,c,p,[0,0,0],{...own(i),bevel:.009});
  panel(1,[0,1.27,.146],[.251,.333,.106],shell);
  panel(1,[0,1.29,.203],[.222,.118,.025],rubber);
  panel(1,[0,1.317,.218],[.18,.023,.009],tape,L.steel);
  panel(2,[0,1.666,-.089],[.155,.052,.044],rubber,L.leather);
  panel(2,[0,1.67,-.108],[.134,.033,.02],[.34,.39,.43],L.steel);
  for (const s of [-1,1]) {
    panel(1,[s*.085,1.29,-.117],[.096,.117,.038],shell);
    panel(1,[s*.085,1.334,-.135],[.097,.029,.022],rubber);
    m.cyl(.027,.025,.041,L.steel,rubber,[s*.046,1.607,-.098],[1.57,0,0],10,own(2));
  }
  for(const [y,r,h,b] of [[1.534,.11,.094,2],[1.745,.096,.057,2],[1.04,.154,.061,0]])
    m.cyl(r,r*.91,h,L.cloth,shell,[0,y,0],[0,0,0],18,own(b));
}
