import { hand } from '../bake/hands.mjs';
import { ninja } from '../bake/creatures.mjs';
import { body, MODELS } from '../bake/models.mjs';
import { armor } from './armor.mjs';
import { resident, aircraft, pryBar } from './residents.mjs';
// Tiny display details can remain as lighting proxies. Drop complete faces
// before mobile simplification so struts cannot collapse into long streaks.
function omitFaces(mesh, omit) {
  const faces=[];
  for (let i=0;i<mesh.t.length;i+=3) {
    const a=mesh.t[i],b=mesh.t[i+1],c=mesh.t[i+2];
    if (!(omit(mesh.v[a]) && omit(mesh.v[b]) && omit(mesh.v[c]))) faces.push(a,b,c);
  }
  mesh.t=faces;
}
export async function cast(meshes, rigs) {
  const lobby=meshes.s_z0, cafe=meshes.s_z1;
  if(lobby) omitFaces(lobby,({layer,p:[x,y,z],tint:[r,g]})=>
    layer===22 && Math.abs(x)<3.6 && y>2.39 && y<3.55 && Math.abs(z-1.06)<.2 &&
    ((Math.abs(r-.7)<.01 && Math.abs(g-.5)<.01)||Math.abs(r-1.05)<.01||Math.abs(r-1.1)<.01));
  if(cafe) omitFaces(cafe,({layer,p:[x,y,z]})=>
    layer===31 && x< -11 && x> -13 && y<1.2 && Math.abs(z-.52)<.2);
  for (const name of ['teacher','teacher2','sub','principal']) meshes[name]=resident(name,rigs[name]);
  const player=await body('ninja',()=>ninja(null,armor))();
  Object.assign(meshes,player.meshes);
  rigs.ninja=player.rig;
  meshes.dragon=aircraft(rigs.dragon);
  meshes.katana=pryBar();
  const pistol=await MODELS.pistol();
  meshes.pistol_m=pistol.meshes.pistol_m;
  // Receiver atlas coordinates are unsuitable for the long, exposed polymer
  // walls of the extended magazine. Give those surfaces a continuous grain.
  for (const v of meshes.pistol_m.v) {
    const [x,y,z]=v.p;
    if(y>-.039) continue;
    v.layer=9; v.uv=[(x+z)*5,(-.927*y+.375*z)*5];v.tint=[.31,.32,.34];
  }
  for(const side of ['R','L','C']) meshes['hand'+side]=hand(side,true);
}
