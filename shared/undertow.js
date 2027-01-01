// Undertow. The service galleries under Sixth Avenue use the steam main's
// existing lock. Coordinates are shared by collision, scenery and radar.
export const masonry = [
  [19,-8,20,-6.15],[19,-3.75,20,3.75],[19,6.15,20,9.6],
  [19.8,-26,20.2,-6.15],[20,-26,42,-25.6],[41.6,-26,42,7.2],[20,6.8,42,7.2],
  // Split the return and supply, with a short crossing before the long loop.
  [20,-3.75,25,3.75],[28,-3.75,37,3.75],
  [20,-9,31,-6.15],[34,-9,38,-6.15],
  // Two feeds into the pump house, and a cross passage behind the manifold.
  [24,-22,27,-12.5],[30,-22,34,-18],[30,-15,34,-12.5],
  [37,-22,38,-17],[37,-14,38,-12.5]
];
export const vessels=[[24.5,-12.5],[26.5,-12.5],[30.5,-12.5],[33.5,-12.5],[37.5,-17]];
export function galleries(base) {
  const out=base.filter(([,x,z,a,b,y])=>!(y===-8.4 &&
    ((x===20 && z===.8 && a===1 && b===8.8) || (x===18.64 && z===0 && b===7))));
  const rect=(k,x,z,X,Z,y,Y)=>out.push([k,(x+X)/2,(z+Z)/2,(X-x)/2,(Z-z)/2,y,Y,0]);
  for(const wall of masonry)rect(0,...wall,-8.4,-5.2);
  rect(0,18.275,-3.75,19,3.75,-8.4,-6.55);
  for(const z of [-4.95,4.95])rect(0,19,z-1.2,20,z+1.2,-5.95,-5.2);
  for(const [x,z] of vessels)rect(0,x-.42,z-.42,x+.42,z+.52,-8.4,-5.4);
  for(const {x,z} of relays)rect(0,x-.68,z+(z>0?.02:-.26),x+.68,z+(z>0?.26:-.02),-8.4,-6.22);
  rect(1,20,-26,42,7,-8.8,-8.4);
  rect(4,20,-26,42,7,-5.2,-5);
  return out;
}
export const relays=[
  {x:26.5,z:6.53,f:-8.4,rot:Math.PI,label:'Read log 1411'},
  {x:39.7,z:-25.34,f:-8.4,rot:0,label:'Reverse intake'},
  {x:22,z:-25.34,f:-8.4,rot:0,label:'Send all-clear'}
];
export const defending=p=>p.y< -7.7 && p.x>20.2 && p.x<27 && p.z< -20;
