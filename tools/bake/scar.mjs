// Original authored modular 5.56 rifle. No scanned or third-party asset.
import { Part, S, T } from './smith.mjs';
export function scar(){
 const g=new Part(),m=new Part(),s=new Part(), sand=[.64,.57,.43], polymer=[.32,.34,.29];
 g.brick(.058,.067,.29,S,sand,[0,.008,-.075],null,{b:.004});
 g.slab([[-.23,.035],[-.28,.025],[-.28,-.018],[-.12,-.032],[.055,-.03],[.065,.025]],.052,S,sand,{b:.003});
 // Folding stock, raised cheek piece, rubber butt and stock hinge.
 g.brick(.045,.053,.17,S,polymer,[0,-.012,.16],null,{b:.006});
 g.brick(.048,.024,.12,S,sand,[0,.023,.155],null,{b:.004});
 g.brick(.049,.094,.018,S,T.black,[0,-.025,.255],null,{b:.004});
 g.brick(.062,.059,.018,S,T.gun,[0,-.005,.064],null,{b:.002});
 g.brick(.029,.095,.036,S,polymer,[0,-.082,.032],[.22,0,0],{b:.004});
 for(const x of [-.025,.025])g.brick(.006,.005,.064,S,T.black,[x,-.059,-.015],null,{b:.001});
 g.brick(.047,.009,.028,S,T.black,[0,-.059,.015]);
 // Continuous rail, individually machined slots, vented handguard.
 g.brick(.025,.009,.29,S,T.black,[0,.046,-.075]);
 for(let i=0;i<25;i++)g.brick(.033,.004,.006,S,T.gun,[0,.052,.06-i*.011]);
 for(const x of [-.029,.029])for(let i=0;i<5;i++)g.brick(.001,.012,.019,S,T.hole,[x,.004,-.15-i*.022]);
 g.turn([[.008,-.26],[.008,-.44],[.012,-.445],[.012,-.47],[.006,-.473]],S,T.gun,[0,0,0],12);
 g.turn([[0,-.473],[.004,-.473]],S,T.hole,[0,0,0],10);
 for(const x of [-.03,.03])for(const z of [-.12,.03])g.screw(x,.015,z,.003,T.gun,.2);
 s.brick(.015,.008,.05,S,T.gun,[-.034,.025,-.025],null,{b:.002});
 m.brick(.025,.125,.051,S,T.gun,[0,-.108,-.073],[.1,0,0],{b:.003});
 for(const x of [-.013,.013])for(let i=0;i<3;i++)m.brick(.002,.086,.003,S,T.black,[x,-.112,-.057-i*.014]);
 // Open optical hood: the lens aperture remains actual empty space.
 g.brick(.04,.012,.045,S,T.black,[0,.06,-.012],null,{b:.001});
 for(const side of [-1,1]){
   g.brick(.005,.033,.033,S,T.black,[side*.019,.080,-.012],null,{b:.001});
   g.brick(.005,.012,.033,S,T.black,[side*.0157,.098,-.012],[0,0,side*.71],{b:.001});
   // Raised retaining screws, gasket and brightness switch on the shooter's side.
   g.turn([[.0023,0],[.0023,.001],[.0014,.0016],[0,.0016]],S,T.gun,[side*.014,.060,.0105],8);
   g.brick(.0024,.028,.001,S,T.park,[side*.0177,.080,.0048],null,{b:.0003});
   g.brick(.007,.004,.002,S,T.gun,[side*.005,.060,.011],null,{b:.0005});
   g.brick(.003,.0006,.0003,S,T.bright,[side*.005,.060,.0121]);
   if(side>0)g.brick(.0006,.0025,.0003,S,T.bright,[side*.005,.060,.0122]);
   g.brick(.004,.01,.055,S,T.gun,[side*.024,.054,-.009],null,{b:.001});
   for(const z of [-.025,.006])g.screw(side*.026,.054,z,.003,T.park);
   for(let i=0;i<4;i++)g.brick(.002,.02,.003,S,T.black,[side*.0235,-.014,.183+i*.009]);
 }
 g.brick(.027,.005,.033,S,T.black,[0,.102,-.012],null,{b:.001});
 g.turn([[.008,0],[.008,.003],[.009,.004],[.009,.011],[.007,.012],[0,.012]],S,T.gun,[.021,.079,-.012],24,{rot:[0,Math.PI/2,0]});
 for(let i=0;i<12;i++){
   const a=i*Math.PI/6;
   g.brick(.006,.001,.0015,S,T.black,[.028,.079+.009*Math.cos(a),-.012+.009*Math.sin(a)],[a,0,0]);
 }
 return {g,s,m,sight:.082,muzzle:[0,0,-.476],port:[.03,.02,-.02],right:[0,-.075,.041],left:[0,-.033,-.2],travel:.055,eye:.27,hip:[.085,-.11,-.36]};
}
