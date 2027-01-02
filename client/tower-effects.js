// Leave a little clearance before a closed leaf so the pulse cannot shine
// on the far side, even when inner and outer vertices meet the same wall.
export function pulseReach(x,y,z,dx,dz,radius,mask,cast) {
  return Math.max(0, Math.min(radius,cast(x,y+.3,z,dx,0,dz,radius+.04,mask)-.04));
}

const axes = [[1,0],[-1,0],[0,1],[0,-1]];
export function contactRadius(p,floor,r,mask,cast) {
  if (p[1]-floor>2.5 || p[1]<floor-.2) return 0;
  r=Math.min(.21,r*.67);
  const reach=r*1.7;
  for (const [x,z] of axes) {
    r=Math.min(r,cast(p[0],floor+.14,p[2],x,0,z,reach,mask)*.59);
    if (r<.04) return 0;
  }
  return r;
}

export const pickupScale = distance => distance < .34 ? 0 : Math.min(.8,distance*.72);
export const pickupHeight = h => Math.min(.87,h);

// The shard fan is 1.5 m across its widest radius, 2.1 m tall.
// Constrain only the visible ice. Never change the authoritative attack.
export function iceScale(x,y,z,size,mask,cast){
  let s=Math.min(size,cast(x,y+.06,z,0,1,0,2.6,mask)/2.2);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    s=Math.min(s,cast(x,y+.23,z,Math.sin(a),0,Math.cos(a),1.85,mask)/1.55);
  }
  return s;
}
