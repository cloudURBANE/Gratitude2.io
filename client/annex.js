import { stops } from '../shared/city-watch.js';
import { structure, fittings, beams } from '../shared/annex.js';
import { rng } from '../shared/space.js';
import * as T from 'three';
const white=0xededeb, red=0xc82e2e, brass=0xc8a651, steel=0x596169, ebony=0x181c21, wood=0x6b4226, half=Math.PI/2;
const finishes={apron:[0x767880,18],plaster:[0xcdcac1,29],red:[red,22],green:[0x2f5d46,29],gold:[0xc29638,12],blue:[0x244957,29],rail:[brass,11],tile:[0xbab9b6,25],club:[0x514042,24],carpet:[0x636b69,24],concrete:[0x8e8c88,2],stair:[0xa39e98,27],walnut:[wood,7]};
export function furnish(b,part){
  const {put:q,drum,print}=b,r=rng(601);
  const post=(x,y,z,d,h,color,l=22)=>q(x,y,z,d,h,d,color,l,0,drum);
  const pipe=(x,y,z,L,d,color)=>q(x,y,z,d,L,d,color,11,0,drum,half);
  const plaque=(s,x,y,z,w,rot=0)=>print(s,x,y,z,w,w*.192,rot);
  const footRing=new T.TorusGeometry(.172,.013,5,16);
  function stool(x,y,z){
    post(x,y+.024,z,.395,.048,ebony);
    post(x,y+.06,z,.17,.048,steel);
    post(x,y+.37,z,.083,.66,brass,11);
    q(x,y+.258,z,1,1,1,brass,11,0,footRing,half);
    q(x,y+.258,z,.329,.019,.019,brass,11);
    post(x,y+.666,z,.33,.054,ebony);
    post(x,y+.729,z,.413,.087,wood,7);
  }
  function chair(x,y,z,dir,c){
    q(x,y+.45,z,.45,.064,.44,c,24);
    q(x,y+.72,z+dir*.192,.45,.35,.056,c,24,0,undefined,dir*.09);
    for(const i of [-1,1]){
      q(x+i*.172,y+.226,z,.027,.5,.028,steel,11,0,undefined,.43);
      q(x+i*.172,y+.226,z,.027,.5,.028,steel,11,0,undefined,-.43);
      q(x+i*.172,y+.53,z+dir*.18,.026,.52,.026,steel,11);
    }
  }
  function table(x,y,z,W,D,color){
    q(x,y+.757,z,W,.055,D,color,29);
    q(x,y+.716,z,W-.015,.035,D-.015,steel,22);
    for(const i of [-1,1])for(const j of [-1,1])q(x+i*(W/2-.14),y+.355,z+j*(D/2-.09),.038,.71,.038,steel,11);
  }
  function monitor(x,y,z){
    q(x,y+.026,z,.38,.04,.24,ebony,22);q(x,y+.159,z,.085,.29,.069,steel,22);
    q(x,y+.39,z,.74,.43,.067,ebony,22);
    q(x,y+.39,z+.036,.692,.38,.01,0x2a5064,-1);
    q(x,y+.19,z+.037,.025,.008,.009,0x5ae8de,-1);
    q(x,y+.036,z+.24,.49,.032,.136,ebony,22,0,undefined,.08);
    for(let i=0;i<4;i++)q(x,y+.048+i*.003,z+.193+i*.028,.452,.012,.016,steel,22);
  }
  const cover=[0xbfb797,0x385976,0x984434,0xd2ac65,0x5e705e,0x672b32,0xbfcad4,0x273449];
  function stack(x,y,z,w,h,d){
    const axis=w<d,W=axis?d:w,D=axis?w:d;
    const board=(u,v,width,height,depth,c,l)=>q(x+(axis?0:u),y+v,z+(axis?u:0),width,height,depth,c,l,axis?half:0);
    board(0,h*.5,W,h,.05,ebony,22);
    for(const i of [-1,1])board(i*(W-.05)/2,h/2,.05,h,D,white,22);
    const count=h>1.5?5:3;
    for(let i=0;i<=count;i++){
      const a=.09+i*(h-.11)/count;
      board(0,a,W,.036,D,white,22);
      if(i===count) break;
      // A run of cloth-bound spines in one draw, varied by the shader.
      for(let k=0;k<4;k++){
        const H=.22+r()*.082;
        board((k-1.5)*(W-.14)/4,a+.02+H/2,(W-.14)/4-.012,H,D-.12-r()*.055,cover[(r()*8)|0],28);
      }
    }
  }
  if(part==='shell'){
    for(let i=0;i<7;i++){
      q(-22.86,-3.975,7.28-i*2.43,1.715,.05,2.418,0x999790,27);
    }
    for(const {x,y,z,X,Y,Z,finish,kind} of structure){
      const w=X-x,d=Z-z,h=Y-y,c=(X+x)/2,a=(Y+y)/2,t=(Z+z)/2;
      if(finish==='boundary'||finish==='cap')continue;
      if(finish==='rail'){
        const posts=Math.ceil(Math.max(w,d)/(h>1.7?.32:.7));
        for(let j=0;j<=posts;j++){
          const f=j/posts;
          post(w>d?x+w*f:c,a,w>d?t:z+d*f,.044,h,steel);
        }
        for(const v of [.21,.57,h-.04])q(c,y+v,t,w,.065,d,brass,11);
      }else{
        q(c,a,t,w,h,d,...finishes[finish]);
        if(finish==='stair')q(c,Y+.004,t,.31,.007,2.83,0x696969,22);
        if(kind===0&&h>2.6){
          q(c,y+.095,t,w+.035,.19,d+.035,0x343439,22);
          if(finish==='gold'||finish==='green')q(c,y+2.6,t,w+.03,.085,d+.03,white,22);
        }
      }
    }
    return b.done();
  }
  const inPart=(x,y)=>x<0?'club':y<0?'basement':y>3?'upper':'main';
  for(const {x,y,z,w,h,d,kind:k} of fittings){
    if(inPart(x,y)!==part)continue;
    if(k==='archive'||k==='lowStack'||k==='youth')stack(x,y,z,w,h,d);
    if(k==='greenTable'||k==='goldTable'||k==='banquet'){
      const long=k==='banquet',c=k==='goldTable'?0xcba23c:k==='greenTable'?0x75967e:0x4c6265;
      table(x,y,z,w-.17,long?2.75:.77,white);
      for(const side of [-1,1]) for(const i of [-1,1])chair(x+i*.36,y,z+side*(long?1.53:.59),side,c);
    }
    if(k==='conference'||k==='reading'||k==='pub'||k==='patio'){
      const bar=k==='pub',H=bar?1.02:.74,wide=k==='conference';
      post(x,y+H*.5,z,.126,H,steel);post(x,y+.045,z,.55,.09,steel);
      q(x,y+H,z,wide?2.24:1.07,.075,wide?1.36:1.07,bar?wood:white,bar?7:29,0,drum);
      for(const side of [-1,1]){
        if(bar)stool(x,y,z+.78*side);
        else if(wide)for(const j of [-.71,0,.71])chair(x+j,y,z+side*.92,side,steel);
        else if(k==='reading'){
          const Z=z+side*.76;
          post(x,y+.23,Z,.113,.43,steel);post(x,y+.04,Z,.43,.064,steel);
          post(x,y+.46,Z,.62,.116,red,24);
          for(let i=-4;i<=4;i++){
            const a=i*.354;
            q(x+.29*Math.sin(a),y+.695,Z+side*.29*Math.cos(a),.118,.45-.047*Math.abs(i),.068,red,24,a*side);
          }
        }else chair(x,y,z+side*.76,side,red);
      }
    }
    if(k==='study'||k==='terminal'){
      table(x,y,z,w,.95,0xc2a47c);monitor(x,y+.79,z-.15);chair(x,y,z+.61,1,steel);
    }
    if(k==='pod'){
      for(const i of [-1,1]){
        q(x+i*1.05,y+1.2,z,.13,2.4,2.25,white,22);
        q(x+i*.54,y+1.2,z+1.1,1,2.3,.058,0x5b7d83,31);
        q(x+i*.47,y+1.2,z+1.16,.028,.42,.033,brass,11);
      }
      q(x,y+2.37,z,2.25,.16,2.3,white,22);q(x,y+1.2,z-1,2.05,2.4,.1,steel);
      plaque('PRIVACY POD',x,y+2.18,z+1.145,1.46);
    }
    if(k==='pier'){
      q(x,y+1.88,z,w,h,d,0x9a9995,2);q(x,y+.81,z,w+.02,.28,d+.02,0xe5ae34,22);
    }
    if(k==='boiler'){
      post(x,y+1.54,z,2.1,3.05,0x3e494e);
      for(const v of [.18,1.37,2.88])post(x,y+v,z,2.17,.11,0x7d8585,11);
      post(x,y+3.4,z,.44,.74,steel,11);
      for(const s of [-1,1]){
        const Z=z+s*1.07;
        pipe(x,y+1.8,Z,.13,.4,ebony);pipe(x,y+1.8,Z+s*.075,.02,.34,white);
        q(x,y+1.85,Z+s*.09,.02,.16,.018,red);
        q(x,y+.86,Z,.81,.69,.11,ebony,22);
        for(let i=0;i<7;i++)q(x,y+.61+i*.08,Z+s*.07,.69,.025,.03,steel,22);
      }
    }
    if(k==='arcade'||k==='prizes'){
      const c=[0xfd5055,0x4ebaff,0x53efb3,0xff9941][Math.abs(x/2)%4|0];
      if(k==='arcade'){
        q(x,y+1,z,1.32,2,1.18,0x4b5466,22);
        for(const side of [-1,1]){
          q(x+side*.66,y+1.12,z,.025,1.76,1.09,0x486e80,22);
          for(let j=0;j<5;j++)q(x+side*.677,y+.49+j*.13,z,.016,.045,.92,c,22,0,undefined,.23);
        }
        q(x,y+1.45,z+.6,1.12,.8,.04,0x192957,-1);
        q(x,y+.92,z+.61,1.4,.17,.35,steel,22);
        for(const s of [-1,1])q(x+s*.615,y+1.17,z+.6,.035,2.12,.04,c,-1);
        for(let j=0;j<5;j++){
          q(x-.39+j*.2,y+1.17+r()*.36,z+.631,.118,.104,.013,j%2?c:white,-1);
          post(x-.4+j*.19,y+1.019,z+.7,.064,.032,c,-1);
        }
        q(x+.29,y+.69,z+.62,.2,.23,.075,ebony,22);q(x+.29,y+.72,z+.67,.14,.04,.02,0x33e899,-1);
        plaque(['ORBIT','RALLY','NOVA','TIDAL','DRIFT','LUNAR'][(x+26)/2],x,y+2.055,z+.65,1.24);
      }else{
        q(x-.51,y+1,z,.27,2,d,ebony,22);
        for(let j=0;j<4;j++){
          q(x,y+.22+j*.47,z,1.29,.065,d,white,22);
          for(let i=0;i<9;i++)q(x,y+.42+j*.47,z-1.73+i*.43,.62,.33,.35,cover[(i+j)%8],29);
        }
        plaque('PRIZES',x+.68,y+2.06,z,2.1,half);
      }
    }
  }
  for(const {x,f,z,rot,label} of stops){
    if(rot===undefined||inPart(x,f)!==part)continue;
    const forge=label.includes('forge'),tone=forge?0x51cbf7:0xffb044;
    const face=(u,v,a,w,h,d,c,l)=>q(x+Math.sin(rot)*a+Math.cos(rot)*u,f+v,z+Math.cos(rot)*a-Math.sin(rot)*u,w,h,d,c,l,rot);
    if(label==='Hold patio'){
      // Copper signal mast bolted to the deck, caged amber beacon.
      post(x,f+.032,z,.42,.064,steel);
      post(x,f+.8,z,.13,1.54,steel,11);
      for(const v of [.17,1.25,1.52,1.92])post(x,f+v,z,.34,.065,brass,11);
      post(x,f+1.72,z,.22,.35,0xff982b,-1);
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3;
        post(x+.148*Math.sin(a),f+1.72,z+.148*Math.cos(a),.017,.4,steel);
      }
      q(x,f+1.95,z,1,1,1,steel,22,0,new T.CylinderGeometry(.045,.2,.105,16));
      face(0,1.04,.118,.74,.225,.066,brass,11);
      plaque('HOLD PATIO',x,f+1.04,z+.155,.7);
      continue;
    }
    face(0,1.38,-.105,.86,1.3,.23,steel,22);
    if(forge&&x<0){
      // A wall-mounted induction cabinet has a supported work shelf and a
      // guarded hot throat, rather than an unsupported luminous rectangle.
      face(0,.52,-.26,.77,1,.6,steel,22);
      for(const u of [-.34,.34])face(u,.12,-.1,.075,.22,.52,ebony,22);
      face(0,1.06,-.02,.98,.085,.68,steel,11);
      face(0,1.42,.085,.5,.54,.09,ebony,22);
      for(let j=0;j<5;j++)face(0,1.21+j*.1,.142,.48,.026,.035,steel,11);
      face(0,1.26,.119,.4,.036,.025,0xc88436,-1);
    }
    face(0,1.44,.02,.68,.88,.05,ebony,22);
    for(const side of [-1,1]){
      face(.29*side,1.42,.058,.03,.73,.02,tone,-1);
      face(.16*side,1.44,.103,.054,.38,.1,steel,11);
    }
    face(0,1.61,.16,.46,.09,.08,forge?tone:red,22);
    for(let i=0;i<4;i++)face(-.18+i*.12,1.15,.06,.08,.04,.02,tone,-1);
    plaque(label.toUpperCase(),x+.05*Math.sin(rot),1.944+f,z+.05*Math.cos(rot),.81,rot);
  }
  if(part==='club'){
    // Deck rail, ice on the cap and lamps along the evacuation terrace.
    for(let j=0;j<=30;j++)q(-27.5+j*.5,.68,-68.65,.041,1.28,.044,ebony,22);
    q(-20,1.28,-68.65,15.6,.092,.13,steel,11);
    q(-20,1.34,-68.65,15.6,.036,.14,white,29);
    for(const x of [-26,-23,-16,-13]){
      post(x,1.73,-68.43,.08,3.4,steel);
      post(x,3.27,-68.43,.24,.41,0xffc470,-1);
      post(x,3.51,-68.43,.32,.07,ebony);
    }
    for(let i=0;i<22;i++)q(-20,.044,-68.6+i*.253,15.55,.008,.239,0x77716a,7);
    for(const z of [-62.68,-49.16])q(-19.5,2.414,z,3.2,.034,.08,0xffa053,-1);
    const shade=new T.CylinderGeometry(.08,.32,.27,14);
    q(-25.12,.57,-56,1.3,1.05,10.15,wood,7);q(-25.12,1.14,-56,1.54,.102,10.34,wood,7);
    pipe(-24.22,.26,-56,9.95,.062,brass);
    for(let j=0;j<8;j++){
      const z=-60.65+j*1.33;
      stool(-23.8,.04,z);
      q(-27.62,1.17,z,.28,2.27,1.25,ebony,22);
      for(let k=0;k<4;k++){
        q(-27.26,.42+k*.38,z,.53,.045,1.23,steel,11);
        for(let l=0;l<6;l++){
          const Z=z-.48+.192*l,Y=.44+k*.38,c=[0x164231,0x824825,0x435861][(j+l+k)%3];
          q(-27.22,Y+.121,Z,.105,.24,.117,c,11);q(-27.22,Y+.272,Z,.052,.075,.052,c,11);
          q(-27.157,Y+.133,Z,.012,.093,.113,cover[(k+l)%8]);
        }
      }
      for(const side of [-1,1]){
        q(-26.94,1.18,z+side*.608,.055,1.96,.049,steel,11);
        q(-26.918,1.13,z+side*.56,.022,1.77,.018,0xbedaef,-1);
      }
      q(-26.91,1.05,z+.46,.06,.43,.04,brass,11);
      const w=j===4?1.83:1.14;
      q(-27.64,2.99,z,.3,.16,.19,steel,11);
      q(-27.4,2.99,z,.22,w*.58,w,ebony,22);
      q(-27.277,2.99,z,.031,w*.51,w*.95,0x668593,-1);
      for(let k=0;k<3;k++)q(-27.251,3.07-k*.081,z,.025,.038,w*(.32+r()*.44),k===0?0xff9a4f:0x8cbbe1,-1);
      if(!(j%2)){
        post(-25.1,3.34,z+.57,.027,1.51,ebony);q(-25.1,2.55,z+.57,1,1,1,0xd96b27,22,0,shade);
        post(-25.1,2.409,z+.57,.58,.023,0xffbb68,-1);
      }
    }
    for(const z of [-57.2,-55.9]){
      q(-12.026,1.69,z,.052,.43,.43,steel,22);
      for(let i=0;i<6;i++){
        const d=.68-i*.108;
        q(-12.06-i*.017,1.69,z,d,.018,d,[ebony,white,red,ebony,0x176743,red][i],29,half,drum,half);
      }
    }
    plaque('THE SPOT',-20,2.74,-49.15,3.8,Math.PI);
    plaque('PATIO   /   EVAC',-19.48,2.76,-62.7,2.7);
    plaque('BANQUET',-19.64,2.64,-40.13,2.6,Math.PI);
    plaque('ARCADE',-17.67,2.67,-48.75,2.34);
    for(let z=-61;z< -30;z+=4)for(const x of [-25,-19,-14]){
      q(x,4.014,z,1.63,.12,.41,steel,22);q(x,3.944,z,1.55,.027,.31,z< -63?0x8dacdd:z< -49?0xffbb7e:z< -40?0x826cca:white,-1);
    }
  }
  if(part==='main'){
    for(const [x,z,w,d,c] of [[77,6,15.8,6.44,0x6e8274],[74.5,-5.06,10.84,4.61,0xb5a48b]]){
      q(x,.046,z,w,.01,d,c,24);
      for(let i=0;i<w-.5;i+=1.75){
        const X=x-w/2+.6+i;
        q(X,3.73,z,.21,.09,d,steel,22);
        for(const s of [-1,1])post(X,3.63,z+s*1.14,.207,.121,0xffe6c0,-1);
      }
    }
    // Acoustic fabric panels sit clear of both openings and above the kick plate.
    for(const [lo,hi,z] of [[69.18,71,2.79],[74,81,2.79],[84,84.99,2.79],[69.18,84.99,9.37]]){
      const count=Math.ceil((hi-lo)/1.45), width=(hi-lo)/count;
      for(let i=0;i<count;i++)for(let j=0;j<3;j++){
        const shade=[0x738e79,0x91a990,0x617d68,0x829d87][(i*3+j*7)%4];
        q(lo+(i+.5)*width,.74+j*1.075,z,width-.018,1.061,.056,shade,24);
      }
    }
    for(const x of [70.3,83.7])for(const z of [3.04,9.08]){
      post(x,1.91,z,.42,3.74,0x344f40);
      post(x,.13,z,.44,.18,ebony);
      post(x,3.71,z,.46,.12,steel);
    }
    // Recessed trims and two rows of perimeter downlights.
    for(let i=0;i<8;i++)for(const z of [3.38,8.8]){
      const x=70.9+i*1.9;
      post(x,3.71,z,.24,.056,ebony);
      post(x,3.677,z,.144,.016,0xfff5dc,-1);
    }
    for(let i=0;i<11;i++)q(69.52+i,.04+1.85,-7.375,.027,3.65,.039,0x976732,22);
    q(84.83,1.99,5.98,.09,2.04,3.61,ebony,22);q(84.771,2,5.98,.034,1.92,3.47,0xb5c2bc);
    q(84.45,.57,8.72,.65,1.11,.84,wood,7);
    for(let i=0;i<15;i++)q(77,3.76,2.91+i*.45,15.56,.05,.031,ebony,22);
    for(const x of [72,78,82])for(const z of [4.1,7.8]){
      for(let j=0;j<4;j++)q(x,3.71-j*.028,z,1.04-j*.19,.035,.96-j*.18,j%2?steel:ebony,22);
    }
    for(let i=0;i<6;i++)q(69.97+i*1.74,1.85,-7.372,1.7,3.6,.043,0xc29638,29);
    for(let i=0;i<13;i++)q(69.21+i*.86,3.769,-5,.024,.036,4.62,white,22);
    pipe(78.87,2.08,-7.33,.08,.45,ebony);pipe(78.87,2.08,-7.281,.03,.39,white);
    q(78.87,2.16,-7.255,.018,.16,.021,ebony);
    q(78.94,2.08,-7.255,.14,.017,.021,ebony);
    q(72.1,1.85,-7.33,3.58,1.41,.11,white,11);q(77.3,1.92,-7.32,1.97,1.08,.13,ebony,22);
    for(const side of [-1,1]){
      q(72.1+side*1.79,1.85,-7.26,.034,1.46,.038,steel,11);
      q(72.1,1.85+side*.71,-7.26,3.61,.036,.038,steel,11);
    }
    q(72.1,1.115,-7.196,1.45,.025,.16,steel,11);
    for(const [i,c] of [red,ebony,0x315c91].entries())q(71.66+i*.21,1.143,-7.18,.142,.024,.026,c);
    q(77.3,1.92,-7.247,1.902,1.01,.019,0x28303b,11);
    q(78.17,1.414,-7.23,.018,.009,.006,0xff5432,-1);
    for(const x of [70,84]){
      const z=x===70?6:-5;
      q(x,3.62,z,1.4,.13,1.1,ebony,22);
      for(let i=0;i<10;i++)q(x,3.548,z-.49+.106*i,1.29,.055,.041,steel,22);
    }
    for(const [x,s] of [[72.5,'GOLD ROOM'],[84.5,'CONFERENCE'],[92.5,'SUPERIOR STUDY']])plaque(s,x,2.81,-2.53,2.24);
    for(const [x,s] of [[72.5,'GREEN ROOM'],[82.5,'GREEN ROOM'],[88.5,'YOUTH']])plaque(s,x,2.81,2.51,2.24,Math.PI);
    plaque('LOCAL HISTORY   ↑',59.862,4.55,5.5,2.46,-half);
    plaque('GARAGE   ↓',58.38,2.35,-6.84,1.42,-half);
    // Keep the double-height core open between the balcony edges.
    for(let i=0;i<28;i++){
      const z=-2.4+i*.18;
      for(const [lo,hi] of Math.abs(z)<2.03?[[58.7,70],[79,95.7]]:[[58.7,95.7]])
        q((lo+hi)/2,3.774,z,hi-lo,.038,.041,0x7b7e82,22);
    }
    for(const x of beams){
      q(x,3.5,0,.22,.3,5.2,red,22);
      for(const y of [3.35,3.67])q(x,y,0,.34,.052,5.24,red,22);
      for(const z of [-2.31,2.31]){
        post(x,1.92,z,.39,3.75,white,29);post(x,1.1,z,.401,2.1,red);
      }
      if(x<69||x>79)for(let j=1;j<=3;j++)q(x+j*.36,3.68,0,.26,.075,1.84,0xe8f7ff,-1);
    }
  }
  if(part==='upper'){
    for(let j=0;j<35;j++){
      const z=3.4+j*.154;
      q(73.5,7.71-.012*(z-3.4)**2,z,43.6,.054,.088,white,22);
    }
    for(let x=52;x<95;x+=1.5){
      const z=9.17-.008*(x-74)**2*.11;
      q(x,5.86,z,1.49,2.84,.08,0x7291a1,31,0,undefined,-.27);
      q(x+.72,5.86,z,.075,2.9,.15,red,22,0,undefined,-.27);
      q(x,4.41,z-.38,1.5,.78,.54,0xd93b4b,22);
      q(x,7.38,z-.11,1.52,.04,.073,0xe1edff,-1);
      for(let j=0;j<8;j++)q(x-.68+j*.182,4.814,z-.38,.052,.014,.43,steel,11);
    }
    for(let x=52;x<96;x+=3.5){
      q(x,7.48,1,.19,.25,16.44,red,22);
      for(const z of [-4,0,5]){
        if(z===5&&x>59&&x<69)continue;
        q(x,7.24,z,1.74,.09,.56,0xe6f3ff,-1);
        q(x,7.35,z,1.79,.058,.61,white,22);
      }
    }
    plaque('NORTH SHORE  /  LOCAL HISTORY',61,6.58,-7.34,5.1);
    plaque('PARTNERSHIP CENTER',95.76,6.4,1,4.38,-half);
    for(let i=0;i<12;i++)pipe(51.58+i*.48,7.06+.58*Math.sin(i*.14),1,16.5,.099,white);
  }
  if(part==='basement'){
    for(let x=54;x<96;x+=4){
      const flight=x===62||x===66;
      q(x,-.5,flight?3.21:1,.47,.64,flight?12.33:16.75,0x767472,2);
      if(flight)q(x,-.5,-6.73,.47,.64,1.29,0x767472,2);
      for(const z of flight?[2,8]:[-5,2,8])q(x,-.85,z,1.5,.11,.32,x>78?0xffa868:0x95c1df,-1);
      if(x<78)q(x,-3.949,6,.087,.016,5.8,0xe9cc67);
    }
    for(const x of [81,83,87,89,92])pipe(x,-.88,1,16,.21,0x81472a);
    q(51.31,-2.26,1,.13,3.29,6.43,steel,22);
    for(let i=0;i<15;i++)q(51.383,-3.8+i*.203,1,.08,.027,6.39,ebony,22);
    plaque('MICHIGAN STREET',51.45,-1.76,1,3.51,half);
    plaque('BOILER ROOM',77.97,-1.23,.54,2.45,-half);
  }
  return b.done();
}
