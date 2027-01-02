import { structure, fittings } from './annex.js';
// Both venues belong to the existing Superior Street encounter. Coordinates
// are metres in the same frame as the baked city. No second map or room load.
export const stacks = [-.4, 2.1, 4.6, 7.1];
export const returns = Array.from({length:12},(_,i)=>-34-i*3);
export const indoor = (x,z) => (z < -30 && z > -69 && x > -28 && x < 19) ||
  (x > 50.4 && x < 96 && z > -7.6 && z < 9.6);
export const extension = (x,z) => (z < -29 && z > -69 && x > -28 && x < 19) ||
  (x > 42 && x < 51 && z > -12 && z < -1) || (x >= 51 && x < 96 && z > -7.6 && z < 9.6);

export function venueSolids(base) {
  const out = [];
  const rect = (k,x1,z1,x2,z2,b,h) => out.push([k,(x1+x2)/2,(z1+z2)/2,(x2-x1)/2,(z2-z1)/2,b,h,0]);
  const wall = (x1,z1,x2,z2,h=5) => rect(0,x1,z1,x2,z2,-.2,h);
  // Split only the two old perimeter barriers, keeping their original height.
  for (const row of base) {
    const [k,x,z] = row;
    if (k===2 && x===6 && z===-29.6) {
      for (const [a,b] of [[-31,-11.2],[-8.8,43]]) rect(2,a,-30.1,b,-29.3,-1,30);
    } else if (k===2 && x===42.7 && z===1.5) {
      for (const [a,b] of [[-30,-12],[-8.8,33]]) rect(2,42.4,a,43,b,-5,30);
    } else out.push(row);
  }
  rect(1,-12,-69,19,-30,-.45,.04);
  rect(1,-11.2,-30,-8.8,-29.45,-.45,.04);
  rect(4,-12,-69,19,-30,4.1,4.35);
  wall(-12,-69,19,-68.8); wall(18.8,-69,19,-30);
  wall(-12,-30.45,-11.2,-30); wall(-8.8,-30.45,19,-30);
  rect(0,-11.2,-30.45,-8.8,-30,2.55,4.1);
  for(const z of returns) {
    wall(-5.8,z-.22,-3.4,z+.22,.86);
    wall(-8.2,z-.72,-7.5,z+.72,.83);
  }
  wall(-6.1,-32,1,-31,1.08);
  wall(16.9,-68.8,19,-32.5,4.1);
  wall(15.16,-68.8,16.9,-32.5,.82);
  for(const z of returns)rect(0,-3.16,z-.92,-2.84,z+.92,2.74,3.48);
  rect(0,57.85,-2.79,57.95,-2.05,1.13,1.63);
  for(const z of [-12,-1]) wall(42.45,z-.09,50.8,z+.09,.81);
  rect(4,45.6,-8,50.4,-1,3.8,3.94);
  // Level approach from Superior, above the steep part of Sixth Avenue.
  rect(1,42.45,-12,51,-1,-.35,.04);
  rect(2,42.4,-12.2,51,-12,-1,5);
  rect(2,42.4,-1,51,-.8,-1,5);
  wall(44.62,-11.5,45.78,-9.94,3.7);
  wall(50.4,-12,51.2,-4.5); wall(50.4,-1.9,51.2,9.6);
  rect(0,50.4,-4.5,51.2,-1.9,2.34,3.8);
  rect(1,51,-7.6,58.6,9.6,-.35,.04);
  rect(4,51,-7.6,58.6,9.6,3.76,3.95);
  wall(51,-7.6,58.6,-7.4); wall(58.4,-7.6,58.6,-6.1); wall(58.4,-2.9,58.6,-1.45); wall(51,9.4,58.6,9.6);
  for(const z of stacks) wall(53.1,z-.3,56.1,z+.3,2.04);
  for(const x of [53,56]) wall(x-.48,-6.8,x+.48,-5.9,.86);
  wall(54.06,-6.81,54.94,-5.93,.63);
  wall(51.2,-1.9,51.89,9.4,.81);
  for(const z of [-5.4,-2.9,-.4,2.1,4.6,7.1]) for(const x of (z===-2.9 ? [] : z===-5.4?[51.65]:[51.65,58.2])) wall(x-.22,z-.22,x+.22,z+.22,3.76);
  wall(57.38,-2.9,58.4,-1.5,1.09);
  for(const a of structure){
    if(a.finish==='rail'){
      rect(3,a.x,a.z,a.X,a.Z,a.y,a.Y);
      for(const v of [.21,.57,a.Y-a.y-.04])rect(0,a.x,a.z,a.X,a.Z,a.y+v-.0325,a.y+v+.0325);
    }else rect(a.kind,a.x,a.z,a.X,a.Z,a.y,a.Y);
  }
  for(const {x,y,z,w,h,d} of fittings)rect(0,x-w/2,z-d/2,x+w/2,z+d/2,y,y+h);
  return out;
}
