// Winter field kit. Coordinates are in the bind pose of the existing player.
import { L, PAINT } from '../bake/lib.mjs';
export function armor(m) {
  const iron = [.36,.42,.48], hide = [.49,.36,.29], binding = [.15,.18,.22], brass = [1.24,.91,.52];
  const bone = i => ({ b:[i,0,0], w:[1,0,0], flag:PAINT });
  const strap = (i,pts,color,r,flat=1,layer=L.leather) => {
    m.tube(pts.map(p=>[...p,r]),layer,color,{seg:8,flat,up:[0,0,1],bones:pts.map(()=>bone(i)),flag:PAINT});
  };
  // Curved overlapping lames, flared at the bottom. Fold the top edge under.
  function plate(i,x,y,z,rx,rz,h,arc,tilt=0) {
    const n=12;
    for (const [lift,depth,color] of [[0,0,iron],[.006,.003,binding]]) {
      const base=m.v.length;
      for(let j=0;j<=n;j++) {
        const t=(j/n-.5)*arc, a=Math.sin(t), b=Math.cos(t);
        for(const k of [0,1]) {
          const u=rx+depth-.008*k,v=rz+depth-.009*k;
          m.vert([x+a*u,y+lift+k*(lift?.006:h)+tilt*a+.014*a*a,z-b*v],[a,.1,-b],
            [j/n*.76,k*h*2.5],color,L.steel,bone(i));
        }
        const p=base+2*j;
        if(j) {m.tri(p-2,p-1,p);m.tri(p,p-1,p+1);}
      }
    }
    for(const s of [-1,1]) {
      const t=s*arc*.31,a=Math.sin(t),b=Math.cos(t);
      m.box(.009,.009,.006,L.steel,brass,[x+rx*a,y+.019+tilt*a+.014*a*a,z-rz*b],[0,-t,0],bone(i));
    }
  }
  for(let i=0;i<4;i++) plate(1,0,1.16+i*.064,0,.151+i*.009,.144,.081,2.55);
  for(const s of [-1,1]) {
    const arm=s>0?3:6;
    for(let j=0;j<3;j++) plate(arm,s*(.196+j*.008),1.411-j*.041,.011,.093-j*.004,.096-j*.003,.058,4.45,-s*.026);
    for(let j=0;j<3;j++) plate(arm+1,s*.225,1.055-j*.048,.011-j*.011,.061-j*.004,.066-j*.003,.058,3.65,.01*s);
    for(let j=0;j<2;j++) plate(s>0?10:13,s*.105,.417-j*.059,0,.075,.083,.073,2.65);
    strap(1,[[s*.124,1.385,-.104],[s*.132,1.485,-.041],[s*.13,1.498,.035],[s*.11,1.405,.122],[s*.065,1.24,.14],[s*.06,1.12,.133]],hide,.026,.32);
    strap(2,[[0,1.642,-.116],[s*.048,1.633,-.097],[s*.083,1.64,-.038]],binding,.01,.68);
    strap(2,[[0,1.68,-.103],[s*.042,1.689,-.099],[s*.083,1.683,-.052]],binding,.009);
  }
  strap(1,[[-.125,1.45,-.086],[-.079,1.384,-.137],[0,1.296,-.153],[.074,1.21,-.138],[.119,1.14,-.1]],hide,.023,.32);
  m.box(.051,.045,.01,L.steel,brass,[0,1.296,-.161],[0,0,.7],bone(1));
  m.box(.032,.028,.01,L.leather,hide,[0,1.296,-.166],[0,0,.7],bone(1));
  for(const s of [-1,1]) {
    m.box(.081,.096,.05,L.leather,hide,[s*.096,1,-.127],[0,-s*.5,0],{...bone(0),bevel:.009});
    m.box(.083,.036,.055,L.leather,binding,[s*.096,1.023,-.13],[0,-s*.5,0],bone(0));
  }
  // Lacquered scabbard and bound grip.
  for(const [a,b,r,color,layer] of [[-.44,.29,.021,binding,L.leather],[.29,.54,.016,hide,L.cloth],[.285,.301,.059,brass,L.steel]]) {
    m.cyl(r,r,b-a,layer,color,[-.32*(a+b),1.24+.384*(a+b),.159],[0,0,.695],10,bone(1));
  }
  for(let i=0;i<7;i++) {
    const t=.319+i*.034;
    m.cyl(.017,.017,.011,L.leather,binding,[-.64*t,1.24+.768*t,.159],[0,0,.695],8,bone(1));
  }
}
