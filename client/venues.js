import { SHRINES } from '../shared/world.js';
import { PERKS } from '../shared/guns.js';
import { pumpHouse, lightMap } from './undertow.js';
import { venueShade } from './venue-shade.js';
import { printShop } from './venue-art.js';
import { furnish } from './annex.js';
// One merged mesh per room. Reuse the city's scan array, exposure and flash.
// The sign sheet is local to Zenith. The street remains visible through both doors.
import * as T from 'three';
import { U, COMMON } from './gfx.js';
import { stacks, returns } from '../shared/venues.js';
import { rng } from '../shared/space.js';

const cut = `
 if((vW.z< -30.01 && vW.z> -69. && vW.x> -28. && vW.x<19. && vW.y<4.13 && vW.y>-.1) || (vW.z< -30.01 && vW.z> -31. && vW.x> -12.2 && vW.x<19.2 && vW.y<6.4 && vW.y>.025)
 ||(vW.x>50.05 && vW.x<96. && vW.z> -7.6 && vW.z<9.6 && vW.y> -4. && vW.y<7.81)) discard;
`;
function openCity(city,opening=cut) {
  // The depth prepass must cut the identical openings or it occludes the rooms.
  for(const obj of [city,...city.children]) {
    const m=obj.material;
    if(!m?.isShaderMaterial) continue;
    const header=m.colorWrite?'':'varying vec3 vW;\n';
    m.fragmentShader=header+m.fragmentShader.replace('void main(){','void main(){'+opening);
    m.needsUpdate=true;
  }
}

function placards() {
  const canvas=document.createElement('canvas');
  canvas.width=1024; canvas.height=1024;
  const ctx=canvas.getContext('2d'), map=new T.CanvasTexture(canvas);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,1024,256);
  function type(s,x,y,size,color='#fff'){
    ctx.fillStyle=color;ctx.font='bold '+size+'px sans-serif';ctx.textAlign='center';ctx.fillText(s,x,y);
  }
  type('INCLINE',128,122,48,'#007888');type('STATION',128,174,44,'#ce4417');
  type('Duluth Public Library',640,149,64,'#353738');
  for(const [file,x,y,w,h] of [['incline.png',0,0,256,256],['library.jpg',256,28,768,200]]){
    const im=new Image();
    im.onload=()=>{ctx.fillStyle='#fff';ctx.fillRect(x,y,w,h);ctx.drawImage(im,x,y,w,h);map.needsUpdate=true;};
    im.src='/zenith/'+file+'?v='+__TAGS__[file];
  }
  ctx.fillStyle='#142637';ctx.fillRect(0,256,1024,768);
  for(let row=0;row<2;row++){
  ctx.save();ctx.translate(0,512*row);
  for(let j=0;j<12;j++) {
    type(String(j+1+12*row),42+j*85,318,54,'#b5effc');
    for(let k=0;k<4;k++){
      ctx.fillStyle=['#7db5bc','#e9b45f','#98c191','#958cb7'][k];
      ctx.fillRect(85*j+5,344+k*27,77,21);
      for(let i=1;i<6;i++) {ctx.fillStyle='#152437';ctx.fillRect(85*j+i*13,344+k*27,2,21);}
      for(let i=0;i<6;i++)type(['X','9','7','/','8','X','6'][(j+i+k*3)%7],85*j+i*13+7,360+k*27,13,'#102332');
    }
  }
  ctx.restore();
  }
  type('SHOE RENTAL',172,497,37);type('INFORMATION',523,497,39);type('FICTION',853,497,42);
  // Print the flag onto a single fascia plate, with no separate red bars.
  for(let j=0;j<13;j++){
    ctx.fillStyle=j%2?'#eeeadd':'#b83228';ctx.fillRect(8,530+j*16,396,16);
  }
  ctx.fillStyle='#143456';ctx.fillRect(8,530,158,112);
  ctx.fillStyle='#eeeadd';
  for(let j=0;j<9;j++)for(let i=0;i<6-j%2;i++){
    ctx.beginPath();ctx.arc(21+i*26+(j%2)*13,538+j*12,3.8,0,Math.PI*2);ctx.fill();
  }
  // Chalk guide on the rifle mounting plate. Keep the upper half free
  // for the shared weapon name and price.
  ctx.fillStyle='#26302e';ctx.fillRect(448,530,552,176);
  ctx.strokeStyle='#ccc9ae';ctx.lineWidth=3;ctx.lineJoin='round';
  ctx.stroke(new Path2D('M483 606 L511 606 L511 588 L553 588 L555 579 L610 579 L610 565 L633 565 L633 579 L811 579 L817 569 L828 569 L832 591 L936 591 L953 607 L953 641 L870 618 L821 618 L833 661 L808 661 L786 623 L738 623 L728 671 L696 671 L701 619 L548 619 L548 613 L483 613 Z'));
  return map;
}

function finish(sheet,shop) {
  return new T.ShaderMaterial({uniforms:{...U,pools:{value:lightMap()},contact:{value:venueShade()},signs:{value:sheet},lettering:{value:shop.tex},relay:{value:0},gridPower:{value:new T.Vector2()},pinHit:{value:new T.Vector2(-200,-10)}},vertexShader:`
    uniform vec2 pinHit; uniform float uT,relay;
    attribute vec4 paint;
    varying vec3 w,n; varying vec4 tint; varying vec2 st;
    void main(){w=position+modelMatrix[3].xyz;n=normal;
    float age=mod(uT-pinHit.y+1000.,1000.);
    if(position.x>15.3 && position.x<16.4 && position.y<.46 && position.y>.0635 && abs(position.z-pinHit.x)<.72 && paint.a==29. && age<2.5){
      float h=floor((position.x-15.3)/.26), t=min(age,.58)*(1.-smoothstep(2.,2.5,age));
      float spin=t*(2.2+.26*h), r=position.y-.09;
      w.x+=r*sin(spin)+.64*t;
      w.y=max(.07,.09+r*cos(spin)+max(0.,t*(2.45-5.*t)));
      w.z+=t*(.25+.05*h)*sin(h*7.);
    }
    tint=paint;
    // Cabinet pilot lights follow the shared objective even for late joiners.
    if(paint.a< -3.5){
      float station=-paint.a-4.;
      tint=vec4(station<relay?vec3(.06,.82,.56):station>relay?vec3(.08,.11,.12):
        vec3(1.,.54,.09)*(.78+.22*sin(uT*4.)), -1.);
    }
    st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}
  `,fragmentShader:`
    precision highp sampler2DArray;
    uniform sampler2DArray uAlb,uNrm; uniform sampler2D pools,lettering; uniform vec2 gridPower; uniform float uT; uniform sampler2D signs,uSky,contact;
    uniform vec3 uEye,uSun; uniform vec2 uRes; uniform float uExp,uSkyRot; uniform vec4 uFlash;
    varying vec3 w,n; varying vec4 tint; varying vec2 st;
    ${COMMON}
    void main(){
      vec3 N=normalize(n), V=normalize(uEye-w), R=reflect(-V,N);
      float id=floor(tint.a+.5);
      vec3 base=tint.rgb;
      bool lanes=w.x<30.;
      vec2 grid=lanes?vec2(4.,3.):vec2(3.5,2.5);
      vec2 center=lanes?vec2(-1.,-34.):vec2(54.6,-.4);
      vec2 d=mod(w.xz-center+.5*grid,grid)-.5*grid;
      float fall=1./(1.+dot(d,d)*.53);
      float edge=lanes?min(min(w.x+28.,18.8-w.x),min(w.z+69.,-30.-w.z)):min(min(w.x-51.,96.-w.x),min(w.z+7.6,9.6-w.z));
      float ao=mix(.51,1.,smoothstep(0.,.65,w.y)) * mix(.58,1.,smoothstep(0.,.65,edge));
      if(N.y>.9) ao=mix(.49,1.,smoothstep(0.,.55,edge));
      // Contact shade under built-ins, across each shelf, and at the
      // return rails. The light sources repeat at the real fixture pitch.
      if(lanes && w.x> -11.9){
        vec2 gap=max(abs(vec2(w.x+6.,d.y))-vec2(2.1,.3),vec2(0.));
        ao*=mix(.34,1.,smoothstep(.0,.6,length(gap)+w.y*.63));
        ao*=mix(.42,1.,smoothstep(.1,1.3,16.98-w.x+w.y*.5));
      } else if(!lanes && w.x<58.4 && w.y<3.8 && w.y>0.) {
        float beside=max(abs(w.x-54.6)-1.52,0.);
        float shelf=length(vec2(beside,max(abs(d.y)-.3,0.)));
        if(w.z> -1.55 && w.z<8.3){
          ao*=mix(.24,1.,smoothstep(.05,.48,shelf+w.y));
          if(shelf<.03 && abs(N.z)>.85 && w.y<2.02) {
            float gap=fract((w.y-.17)/.37);
            if(gap>.15 && gap<.22 && fract(w.x*11.)<.68)base=vec3(.9,.87,.72);
            ao*=.42+.54*smoothstep(0.,.3,gap)*(1.-smoothstep(.43,1.,gap));
          }
        }
        if(w.z< -5.) ao*=mix(.28,1.,smoothstep(.23,.81,length(vec2(abs(w.x-54.5)-1.5,w.z+6.33))+w.y*.7));
      }
      vec3 light=vec3(.055,.064,.086)+vec3(1.,.91,.74)*(.05+.48*fall)*(.68+.32*N.y);
      if(abs(N.y)<.7)light+=vec3(.28,.255,.195)*fall*smoothstep(.9,3.6,w.y);
      if(lanes && w.z> -34. && w.x<2.){
        vec3 lamp=w-vec3(w.x< -2.55?-5.:-.1,2.4,-31.6);
        light+=vec3(.9,.54,.19)*max(0.,-lamp.y)/(.28+dot(lamp,lamp));
      }
      // The sloping windows spill blue lake light across the carpet.
      if(!lanes && w.z> -1.8) light+=vec3(.06,.118,.19)*exp(-max(0.,w.x-51.)*.74);
      if(!lanes && w.x>51.){
        if(w.y<0.)light*=w.x>78.?vec3(.94,.48,.18)*(.92+.07*sin(uT*31.)):vec3(.52,.74,.98);
        else if(w.y<3.8 && w.x>69. && w.z>2.6)light*=vec3(.79,.92,.78);
        else if(w.y<3.8 && w.x>69. && w.z< -2.6)light*=vec3(1.17,.93,.69);
        else light*=vec3(.88,.98,1.14);
        light*=.78+.4*gridPower.x;
      }
      if(w.x< -11.9 && w.z< -30.){
        light*=w.z< -62.9?vec3(.65,.77,.9):w.z< -48.9?vec3(.91,.68,.46):w.z< -39.9?vec3(.67,.63,.82):vec3(.92,.72,.61);
        if(w.z< -48.9 && w.z> -62.9)light+=vec3(.95,.42,.12)*exp(-.47*abs(w.x+25.1)-.9*abs(mod(w.z+60.08+1.33,2.66)-1.33));
        light*=.86+.36*gridPower.y;
      }
      if(w.x>58.4 && w.y>0. && w.y<3.81){
        float bay=abs(w.z);
        if(bay<2.61){
          light+=vec3(.25,.31,.38)*exp(-.53*bay);
          light+=vec3(.32,.051,.029)*smoothstep(2.2,3.65,w.y);
        }else if(w.x>69.){
          float pool=length(vec2(mod(w.x-69.11,1.75)-.875,abs(w.z-(w.z>0.?6.:-5.))-1.14));
          light*=.57+.62/(.44+pool*pool);
          if(w.z>2.76 && w.x<85.){
            vec3 spot=vec3(mod(w.x-69.95,1.9)-.95,3.68-w.y,min(abs(w.z-3.38),abs(w.z-8.8)));
            float cone=.065+.27*spot.y*spot.y;
            light+=vec3(.64,.68,.55)*exp(-dot(spot.xz,spot.xz)/cone)/(.65+spot.y*spot.y);
          }
          float side=min(abs(bay-2.76),abs(w.z-(w.z>0.?9.4:-7.4)));
          ao*=.45+.55*smoothstep(0.,.68,side+max(0.,w.y-.06));

        }
      }
      float level=lanes?0.:clamp(floor((w.y-.025)/4.),-1.,1.);
      float height=w.y-level*4.;
      if(height>=.025 && height<.48 && (lanes?w.z< -30.:w.x>51.)){
        vec2 uv=(w.xz+(lanes?vec2(28.5,69.5):vec2(-50.,69.+20.*level)))/vec2(48.,100.);
        ao*=mix(texture2D(contact,uv).r,1.,smoothstep(.07,.48,height));
      }
      light*=max(ao,.24);
      if(w.y<.095 && lanes && w.x> -3. && w.z< -32.5) light*=.72;
      if(lanes && w.z> -30.) light=vec3(.23,.27,.33);
      if(w.x< -22. && w.z> -9. && w.z<8.51){
        float wall=smoothstep(0.,.85,-22.-w.x);
        light=vec3(.25,.246,.265)*(.54+.46*wall)*(.64+.36*max(N.y,0.));
      }
      if(w.y< -4.9){
        vec3 pool=texture2D(pools,(w.xz-vec2(16.,-27.))/vec2(28.,36.)).rgb;
        float h=w.y+8.4;
        ao=mix(.31,1.,smoothstep(0.,.8,N.y>.8?pool.b:h));
        light=vec3(.042,.051,.072)+
          (pool.r*vec3(1.,.45,.15)+pool.g*vec3(.37,.68,.89))*(.52+.19*h+.25*N.y);
        light*=ao*(.14+.31*max(pool.r,pool.g))*(.7+.3*smoothstep(.0,.45,3.2-h));
        if(id==2. && N.y>.8)base*=.55;
      }
      vec3 c;
      if(id< -2.5){vec3 a=texture2D(lettering,st).rgb;c=a*a*base*(.4+light);}
      else if(id< -1.5){vec3 a=texture2D(signs,st).rgb;c=a*a*base*(.4+light);}
      else if(id< -.5) c=base;
      else {
        float layer=id==31.?11.:id==28.?29.:id;
        vec3 tex=texture(uAlb,vec3(st,layer)).rgb;
        vec3 surface=texture(uNrm,vec3(st,layer)).xyz;
        vec2 relief=surface.xy-.5;
        vec3 tangent=abs(N.x)>.7?vec3(0.,0.,1.):vec3(1.,0.,0.);
        bool maple=lanes && id==7. && w.x> -3.85 && w.z< -32.5 && w.y<.08 && N.y>.99;
        vec3 normal=normalize(N+(maple?.026:.23)*(tangent*relief.x+cross(N,tangent)*relief.y));
        R=reflect(-V,normal);
        light*=clamp(1.+dot(normal-N,vec3(.42,.89,.66)),.72,1.22);
        if(id==28.){
          vec2 sp=vec2((abs(N.x)>.5?w.z:w.x)*13.,w.y*3.2);
          float seed=fract(sin(dot(floor(sp),vec2(73.,17.)))*935.5);
          base=mix(base,vec3(.29+.53*seed,.23+.41*fract(seed*3.),.19+.43*fract(seed*7.)),.73);
          base*=.58+.42*smoothstep(.0,.12,fract(sp.x));
          if(fract(sp.y)<.12 && fract(sp.x)>.17)base=vec3(.81,.76,.59);
        }
        if(id==18. && w.x< -22. && w.z> -9.){
          base*=clamp(.35+1.64*tex.rgb,.52,1.34);
        }
        bool deck=N.y>.92 && abs(height-.04)<.018;
        bool oak=deck && w.x< -12. && w.z> -63. && w.z< -49. && id==7.;
        bool slab=w.x>51. && (id==2.||id==24.||id==29.||id==22.);
        if(oak || slab){
          base*=clamp(.51+tex*1.21,.49,1.46);
          vec2 tile=oak?vec2(w.x*5.,w.z*.48+fract(floor(w.x*5.)*.37)):st*(id==24.?3.7:.92);
          vec2 seam=abs(fract(tile+.5)-.5);
          vec2 aa=max(fwidth(tile),vec2(.001));
          vec2 line=1.-smoothstep(vec2(0.),aa+.008,seam);
          if(oak || (deck && (id==2.||id==24.))){
            base*=1.-(oak?.14:id==24.?.066:.095)*max(line.x,line.y);
            base*=.975+.05*fract(sin(dot(floor(tile),vec2(13.,41.)))*152.);
          }
        }else base*=clamp(.54+tex*1.05,.58,1.4);
        float gloss=oak?.22:id==7.?.85:id==11.?.67:.07;
        if(id==11.) base*=.73;
        if(id==29. && w.y<.17 && w.y>0. && w.x<15.)base*=.41;
        if(id==29. && w.x>15.3 && w.x<16.4 && w.y<.45 && w.z< -33. && w.z> -69.)
          base*=mix(vec3(1.),vec3(.8,.08,.04),1.-smoothstep(.005,.01,abs(abs(w.y-.323)-.016)));
        if(maple){
          float board=w.z*36.;
          float seam=abs(fract(board)-.5);
          float resolve=1.-smoothstep(.18,.84,fwidth(board));
          base*=.93+(.074*sin(floor(board)*73.)-.17*(1.-smoothstep(.01,.05,seam)))*resolve;
        }
        c=base*base*light;
        if(id==11.){
          float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
          c+=vec3(.047,.063,.092)*rim;
          if(lanes && w.y>.4){
            float bands=sin(21.*w.x+14.*w.z+6.*sin(w.y*19.));
            c*=.94+.16*bands;
            c+=vec3(.78,.83,.86)*pow(max(0.,dot(R,normalize(vec3(.4,1.,.31)))),90.);
          }
        }
        if(id==31. && w.x>0.){
          vec3 sky=skyC(normalize(vec3(V.x,V.y+.25,V.z)),2.);
          float frost=smoothstep(.36,.68,tex.g);
          c=mix(vec3(.052,.103,.18)+sky*.52,vec3(.33,.41,.47),frost*.36)+.047*fall;
        }
        if(id==22.||id==7.||id==11.||slab){
          float rough=id==7.?(w.x< -11.9?.28:.19):id==11.?.32:.39;
          rough=clamp(mix(rough,surface.b,oak?.46:slab?.68:.24),.14,.98);
          float spec=pow(max(dot(R,normalize(vec3(-d.x,2.8,-d.y))),0.),2./(rough*rough));
          c+=mix(vec3(.04),base*.42,id==22.?.64:.14)*spec*ao;
        }
        vec3 fl=uFlash.xyz-w;
        c+=base*vec3(1.,.61,.27)*uFlash.w*max(0.,dot(N,fl))*inversesqrt(.01+dot(fl,fl))/(.7+dot(fl,fl));
        if(gloss>.1 && R.y>.025){
          vec2 hit=w.xz+R.xz*((lanes?4.:3.65)-w.y)/R.y;
          vec2 off=abs(mod(hit-center+.5*grid,grid)-.5*grid);
          off=max(off-(lanes?vec2(1.35,.145):vec2(.32,.86)),vec2(0.));
          float fres=.035+.24*pow(clamp(1.-dot(V,N),0.,1.),4.);
          float shine=exp(-dot(off,off)*5.)*smoothstep(.09,.32,R.y);
          c+=vec3(.94,.96,1.)*fres*gloss*shine*ao*(.16+tex.r);
          if(maple){
            // Project the actual fluorescent strips onto the oil film.
            // Fade at the end walls and broaden the image along the grain.
            float bounds=smoothstep(-11.,-8.,hit.x)*(1.-smoothstep(16.,18.,hit.x))
              *smoothstep(-69.,-67.,hit.y)*(1.-smoothstep(-33.,-31.,hit.y));
            vec2 blur=off*vec2(1.05,3.3)*(.49+R.y);
            float streak=exp(-dot(blur,blur))*bounds;
            c+=vec3(1.,.93,.79)*streak*fres*ao*(.72+tex.r);
          }
          if(maple && R.x>.25){
            vec2 pinwall=w.yz+R.yz*(16.9-w.x)/R.x;
            float mask=smoothstep(-68.8,-68.,pinwall.y)*(1.-smoothstep(-33.,-32.5,pinwall.y));
            c=mix(c,vec3(.024,.105,.124)*ao,mask*.36*(1.-smoothstep(2.,4.,pinwall.x)));
          }
        }
      }
      if(w.y< -8.36 && R.y>.03 && N.y>.9){
        vec2 spot=w.xz+R.xz*3./R.y;
        vec2 glow=texture2D(pools,(spot-vec2(16.,-27.))/vec2(28.,36.)).rg;
        c+=(vec3(1.,.45,.16)*glow.r+vec3(.33,.76,1.)*glow.g)*.075*max(glow.r,glow.g)*ao;
      }
      gl_FragColor=vec4(film(fogged(c,w)),1.);
    }`});
}

// Bake transformed primitives into typed buffers once. Placed objects share
// the same shader, including pin stripes, book spines and score displays.
function batch(scene,material,shop){
  let envelope;
  const pos=[],norm=[],uv=[],paint=[],index=[];
  const cube=new T.BoxGeometry(), sphere=new T.SphereGeometry(.5,12,8);
  const drum=new T.CylinderGeometry(.5,.5,1,20);
  const matrix=new T.Matrix4(), normal=new T.Matrix3(), p=new T.Vector3();
  function put(x,y,z,a,b,c,color,layer=29,ry=0,shape=cube,rx=0,rect=null,rz=0){
    const start=pos.length/3, attr=shape.attributes;
    matrix.makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).scale(p.set(a,b,c)).setPosition(x,y,z);
    normal.getNormalMatrix(matrix);
    const r=(color>>16)/255,g=((color>>8)&255)/255,blue=(color&255)/255;
    for(let i=0;i<attr.position.count;i++){
      p.fromBufferAttribute(attr.position,i).applyMatrix4(matrix);pos.push(p.x,p.y,p.z);
      const X=p.x,Y=p.y,Z=p.z;
      p.fromBufferAttribute(attr.normal,i).applyNormalMatrix(normal);norm.push(p.x,p.y,p.z);
      paint.push(r,g,blue,layer);
      if(rect) uv.push((rect[0]+attr.uv.getX(i)*rect[2])/1024,1-(rect[1]+(1-attr.uv.getY(i))*rect[3])/1024);
      else uv.push((Math.abs(p.x)>.7?Z:X)*.54,(Math.abs(p.y)>.7?Z:Y)*.54);
    }
    for(const i of shape.index.array) index.push(start+i);
  }
  const panel=new T.PlaneGeometry();
  const sign=(x,y,z,w,h,ry,rect,color=0xbdbdbd)=>put(x,y,z,w,h,1,color,-2,ry,panel,0,rect);
  const print=(s,x,y,z,w,h,ry)=>put(x,y,z,w,h,1,0xb7b7b7,-3,ry,panel,0,s?shop.title(s):[2,2,1020,252]);
  return {put,sign,print,sphere,drum,shell(){envelope=index.length;},done(){
    const geo=new T.BufferGeometry();
    for(const [k,a,s] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['paint',paint,4]])
      geo.setAttribute(k,new T.Float32BufferAttribute(a,s));
    geo.setIndex(index);const m=new T.Mesh(geo,material);scene.add(m);
    const count=index.length;
    return near=>{m.visible=near||!!envelope;geo.setDrawRange(0,near?count:envelope||0);};
  }};
}

const steel=0x555f68, white=0xf0ebe1, black=0x191d24, red=0xa53543, half=Math.PI/2;
const logo=[2,2,252,252], library=[258,28,764,200];
function bowling(b) {
  const {put:q,sign,sphere,drum}=b;
  // Superior Street, 601. Stand a new fascia proud of the old mural.
  q(7.3,3.2,-30.18,32.2,6.4,.27,0x8899a7,2);
  q(-11.7,3.2,-30.18,1,6.4,.27,0x8899a7,2);
  q(-10,4.47,-30.18,2.4,3.84,.27,0x8899a7,2);
  for(const y of [2.85,5.82]) q(4.6,y,-30,35.8,.18,.15,0x177d89,22);
  q(-6.6,4.33,-29.89,3.98,3.72,.22,black,22);
  sign(-6.6,4.33,-29.76,3.82,3.56,0,logo);
  for(let i=0;i<8;i++) q(-11.6+i*4.32,3.26,-30.018,.037,6.2,.04,steel,22);
  for(const x of [-11.19,-8.81]) q(x,1.29,-30.21,.1,2.58,.65,steel,22);
  q(-10,2.57,-30.12,2.46,.13,.82,black,22);
  q(-10,2.49,-30.09,2.18,.025,.12,0xffe7bc,-1);
  q(-10,.023,-29.78,2.4,.034,.94,steel,22);
  // Two cradle pegs fix the rifle to a slate panel on the solid teal bay.
  q(-11.774,1.8,-38,.052,1.22,1.84,0x3b494a,2);
  sign(-11.745,1.588,-38,1.41,.45,half,[450,532,548,172],0xdadad6);
  for(const z of [-38.29,-37.71]){
    q(-11.69,1.53,z,.13,.021,.036,steel,11);
    q(-11.635,1.553,z,.017,.062,.036,steel,11);
  }
  q(3.5,.01,-49.5,31,.06,39,0xc4ab8a,7);
  q(3.5,4.16,-49.5,31,.12,39,white,25);
  q(3.5,2.06,-68.9,31,4.12,.2,0x577790);
  q(5.1,2.06,-30.49,27.8,4.12,.1,0x577790);
  q(-11.6,2.06,-30.49,.8,4.12,.1,0x577790);q(-10,3.33,-30.49,2.4,1.56,.1,0x577790);
  b.print('',5.8,2.12,-68.75,21.7,3.68,0);
  for(const [z,s] of [[-34.5,'BANQUET'],[-45.5,'ARCADE'],[-60.5,'THE SPOT']]){
    b.print(s,-11.74,2.92,z,2.6,.51,half);
  }
  q(18.9,2,-49.5,.2,4.2,39,steel);q(17.88,2,-32.5,2.02,4.1,.19,steel);
  b.shell();
  for(let x=-11;x<19;x+=1.2) q(x,4.093,-49.5,.021,.018,38.75,steel,22);
  for(let z=-68.4;z< -30.5;z+=.61) q(3.5,4.09,z,30.6,.018,.015,steel,22);
  for(const z of [-68.77,-30.59]) {
    const x=z< -40?3.5:5.2, span=z< -40?30.7:27.6;
    q(x,.16,z,span,.24,.09,black,22);
    q(x,1.16,z,span,.09,.09,0x226077,22);
    q(x,2.86,z,span,.035,.09,0xcab37e,22);
  }
  for(const z of [...returns,-31]) for(let x=-9;x<17;x+=4){
    q(x,4.04,z,2.88,.09,.41,steel,22);q(x,3.988,z,2.7,.018,.29,0xfff4e0,-1);
  }
  q(17.14,2,-50.65,.45,4,36.3,0x156d7c,22);
  for(let i=0;i<42;i++) q(16.89,2.94,-33.1-i*.86,.053,2.12,.023,0x324553,22,0,undefined,.27);
  q(16.9,.64,-50.65,.07,1.2,36.3,black,22);
  // One continuous turned profile per pin. The neck bands are painted
  // from height in the surface shader, without overlapping cylinders.
  const pin=new T.LatheGeometry([[.031,0],[.058,.05],[.061,.116],[.026,.236],
    [.025,.28],[.034,.333],[.027,.364],[0,.381]].map(([r,y])=>new T.Vector2(r,y)),8);
  for(let i=0;i<24;i++){
    const z=-33.25-i*1.5;
    q(6.5,.052,z,20.7,.022,1.08,0xe3c18e,7);
    for(const side of [-1,1]) {
      q(6.5,.05,z+side*.635,20.7,.016,.18,0x435060,11);
      q(6.5,.073,z+side*.737,20.7,.07,.04,steel,22);
    }
    q(-2.7,.068,z,.064,.006,1.08,black,22);
    for(let j=-3;j<=3;j++) q(1.6-Math.abs(j)*.22,.068,z+j*.135,.09,.006,.035,0x644524);
    sign(16.84,1.48,z,.56,.39,-half,[(i%12)*85,i<12?258:770,84,73]);
    for(let j=0;j<4;j++) for(let k=0;k<=j;k++){
      const x=15.45+j*.26, dz=z+(k-j/2)*.27;
      q(x,.064,dz,1,1,1,white,29,0,pin);
    }
  }
  for(const [i,z] of returns.entries()){
    q(-4.6,.53,z,2.4,.14,.42,steel,11);
    q(-3.65,.46,z,.54,.84,.49,0x768691,22);
    q(-3.65,.87,z,.54,.29,.49,0x6e818e,11,0,sphere);
    q(-3.927,.69,z,.027,.34,.35,black,22,0,sphere);
    for(const k of [-1,1])q(-4.73,.62,z+.145*k,1.85,.055,.046,0x15616e,11);
    q(-5.47,.31,z,.13,.53,.22,steel,22);
    for(let j=0;j<5;j++){
      const x=-5.57+.31*j;
      q(x,.733,z,.288,.288,.288,[0x085b5a,0xb72935,0x187546,0x342844,0x2861ae][(i+j)%5],11,0,sphere);
      for(const d of [-.023,.023]) q(x-.046,.866,z+d,.025,.018,.025,black,22,0,sphere);
    }
    q(-7.85,.51,z,.69,.16,1.43,0x1b5662,11);
    q(-8.13,.69,z,.12,.47,1.43,0x236677,11);
    q(-7.85,.28,z,.18,.48,.99,black,22);
    q(-3,3.67,z,.09,.76,.08,black,22);
    q(-3,3.11,z,.29,.72,1.84,black,22);
    for(const side of [0,1]){
      const p=2*i+side;
      sign(-3.151,3.11,z+(side-.5)*.86,.816,.57,-half,[(p%12)*85,p<12?257:769,84,196]);
    }
  }
  q(-2.55,.54,-31.5,7.1,1.0,.96,0x663d25,7);
  q(-2.55,1.08,-31.5,7.24,.07,1.08,steel,11);
  // Shoe rental on the concourse.
  const shade=new T.CylinderGeometry(.094,.29,.24,16);
  q(-2.55,.26,-32.11,6.94,.054,.054,0xc49c56,11);
  for(const x of [-5.78,-2.55,.68])q(x,.26,-32,.05,.05,.28,0xc49c56,11);
  for(const x of [-5,-.1]){
    q(x,3.35,-31.6,.025,1.41,.025,black,22);
    q(x,2.57,-31.6,1,1,1,0x167859,11,0,shade);
    q(x,2.441,-31.6,.52,.02,.52,0xffc776,-1,0,drum);
    q(x,1.76,-30.63,1.72,1.32,.14,0x392519,7);
    for(const y of [1.23,1.75,2.26]){
      q(x,y,-30.81,1.76,.042,.31,0x593b28,7);
      for(let j=-3;j<=3;j++){
        const xx=x+j*.235;
        for(const side of [-1,1]){
          q(xx+side*.049,y+.04,-30.84,.092,.032,.29,white,22);
          q(xx+side*.049,y+.097,-30.84,.091,.083,.28,side>0?red:0x254262,22);
          q(xx+side*.049,y+.16,-30.77,.09,.08,.13,black,22);
          q(xx+side*.049,y+.143,-30.88,.08,.014,.053,white,22);
        }
      }
    }
  }
  sign(-2.55,2.12,-30.72,2.85,.48,Math.PI,[0,455,337,56]);
  q(16.865,2.99,-52,.11,1.045,1.95,steel,22);
  sign(16.806,2.99,-52,1.9,1,-half,[9,531,394,206],0xffffff);
  for(let i=0;i<8;i++){
    const a=i*.18;
    q(16.88-.47*(1.-Math.cos(a)),3.54+.47*Math.sin(a),-50.65,.053,.094,36,0x1e7e8c,22,0,undefined,0,null,a);
  }
  sign(16.58,2.79,-41.65,2.08,1.94,-half,logo);
  return b.done();
}

function readingRoom(b) {
  const {put:q,sign,drum}=b, rand=rng(520);
  // Cover the old snow-closure LED with a direction to the new entrance.
  b.print('ENTRY    →',45.01,3.49,-10.615,1.45,.47,-half+.42);
  // Entrance beneath the library's existing yellow soffit.
  q(46.735,.025,-6.5,8.59,.03,11,0xa6a4a3,27);
  for(const z of [-12,-1]){
    q(46.63,.39,z,8.4,.72,.19,0x707378,2);
    q(46.63,.77,z,8.4,.08,.22,steel,11);
  }
  for(let i=0;i<10;i++)q(50.37,1.84,-7.38+i*.29,.06,3.58,.022,black,22);
  q(54.8,.01,1,7.6,.06,17.2,0x435856,24);
  q(54.8,3.83,1,7.6,.14,17.2,0xe4e3dc,12);
  // Leave the full stair width clear straight through to the reading room.
  q(58.5,1.9,-6.85,.2,3.8,1.5,0xcec8b9);
  q(58.5,1.9,-2.175,.2,3.8,1.45,0xcec8b9);
  for(const z of [-7.5,9.5]) q(54.8,1.9,z,7.6,3.8,.2,0xc6c4bd);
  q(50.8,1.9,-6.05,.8,3.8,3.1,steel,22);
  q(50.8,1.9,3.85,.8,3.8,11.5,steel,22);
  q(50.8,3.05,-3.2,.8,1.42,2.6,steel,22);
  sign(50.36,2.98,-3.2,2.48,1.07,-half,library);
  for(const z of [-4.5,-1.9]) q(50.75,1.18,z,1,2.34,.09,0x868684,11);
  b.shell();
  // Deep reveals and angled panes along the reading side.
  for(let i=0;i<6;i++){
    const z=-.93+i*1.86;
    q(51.5,1.58,z,1.81,2.26,.056,0x36485b,31,half,undefined,-.21);
    q(51.45,1.58,z+.88,.58,2.46,.075,0x9b9280,22);
  }
  q(51.54,.39,3.75,.67,.7,11.32,red,22);
  q(51.55,.76,3.75,.7,.08,11.32,0xb95451,11);
  for(let i=0;i<45;i++) q(51.62,.81,-1.65+i*.245,.45,.024,.038,black,22);
  for(let x=51.25;x<58.4;x+=.13) q(x,3.755,1,.024,.028,16.75,steel,22);
  for(const z of [-7.35,9.35]){
    q(54.8,.15,z,7.18,.23,.11,0x423837,22);
    q(54.8,2.96,z,7.18,.085,.11,red,22);
  }
  for(const z of [-5.4,-2.9,-.4,2.1,4.6,7.1]){
    q(54.8,3.55,z,7.21,.27,.2,0xe0dfd4);
    q(54.8,3.55,z,4.12,.29,.225,red,22);
    q(54.6,3.68,z,.64,.11,1.73,0xfff9e4,-1);
    for(const x of (z===-2.9 ? [] : z===-5.4?[51.65]:[51.65,58.2])) {
      q(x,1.78,z,.45,3.54,.45,0xd7d5cc,29,0,drum);
      q(x,1.2,z,.465,2.31,.465,red,22,0,drum);
    }
  }
  const colors=[0x864333,0xc59d62,0x2a4056,0x2f6158,0xc3bba3,0xb5a899,0x816749,0x613440];
  for(const z of stacks){
    q(54.6,1,z,3,1.92,.065,black,22);
    for(const x of [53.14,56.06]) q(x,1.04,z,.08,2,.61,0xdad3bc,22);
    for(let j=0;j<6;j++) {
      const y=.17+j*.37;
      q(54.6,y,z,3,.05,.61,0xb9b7a9,22);
      if(j===5)break;
      for(let x=53.2;x<55.91;){
        const width=.045+rand()*.083,h=.19+rand()*.14;
        q(x+width/2,y+.025+h/2,z,width-.005,h,.46+.11*rand(),colors[Math.floor(rand()*8)]);
        x+=width;
      }

    }
    sign(53.087,1.82,z,.52,.13,-half,[708,455,298,57]);
  }
  // Period red tub chairs, low round tables and circulation desk.
  for(const x of [53,56]){
    q(x,.34,-6.33,.89,.21,.84,red,24,0,drum);
    q(x,.19,-6.33,.53,.31,.53,black,22,0,drum);
    for(let i=-5;i<=5;i++){
      const a=i*.28;
      q(x+.39*Math.sin(a),.56,-6.33-.39*Math.cos(a),.147,.56,.13,red,24,-a);
    }
  }
  q(54.5,.31,-6.37,.14,.57,.14,steel,11,0,drum);
  q(54.5,.59,-6.37,.88,.064,.88,white,11,0,drum);
  q(57.9,.56,-2.175,.98,1.04,1.4,0x81383a,12);
  q(57.9,1.09,-2.175,1.12,.09,1.45,0xd0c6b4,22);
  for(const z of [-1.72]) for(let i=0;i<4;i++)
    q(57.84,1.169+i*.068,z,.38,.064,.29,colors[i],24,i*.128);
  for(const x of [53,56]) {
    q(x,1.81,-7.345,1.16,1.49,.076,steel,22);
    q(x,1.81,-7.30,1.07,1.4,.029,0xe8deb9,29);
    for(let j=0;j<6;j++)q(x,1.49+j*.114,-7.281,.56+.14*Math.cos(j),.039,.019,0x585151);
    q(x,2.2,-7.28,.86,.16,.019,red);
  }
  q(57.88,1.153,-2.42,.37,.043,.39,steel,22);
  q(57.9,1.25,-2.42,.081,.25,.08,steel,22);
  q(57.65,1.159,-2.42,.16,.043,.48,black,22);
  q(57.9,1.48,-2.42,.09,.49,.74,black,22);
  q(57.85,1.48,-2.42,.015,.42,.65,0x224950,-1);
  b.print('DULUTH',57.84,1.48,-2.42,.49,.1,-half);
  sign(57.33,.83,-2.175,1.26,.29,-half,[344,455,356,56]);
  sign(58.36,2.31,-2.175,1.31,.56,-half,library);
  return b.done();
}

// One draw per sliding leaf. Match the street-side mullions and tuck the
// leaves into the wall pockets using the same motor as the tower lifts.
function entryDoors(view,material,shop){
  for(const door of view.doors){
    const d=door.d;
    if(!d.venue)continue;
    const library=d.axis==='z', yaw=library?-half:0;
    const h=library?2.30:2.48, paint=library?0x963638:0x14717c;
    for(const side of [-1,1]){
      const root=new T.Group(), b=batch(root,material,shop);
      const panel=(u,y,v,w,height,depth,color,id=22)=>{
        b.put(u*side,y,v,w,height,depth,color,id);
      };
      panel(d.w/2,h/2,0,d.w,h,.078,steel);
      panel(d.w/2,h*.61,.045,d.w-.14,h*.65,.025,0x344f60,11);
      for(const x of [.04,d.w-.04])panel(x,h/2,.055,.076,h,.065,black);
      for(const y of [.11,.74,h-.06])panel(d.w/2,y,.058,d.w,.105,.068,steel);
      panel(d.w/2,1.01,.07,d.w-.15,.095,.03,paint);
      panel(d.w/2,h-.16,.075,d.w-.15,.016,.018,0xf8cc82,-1);
      for(const y of [1,1.48])panel(.13,y,.11,.035,.04,.095,steel);
      panel(.13,1.24,.16,.035,.52,.035,0xc4b399,11);
      b.print(side<0?'ENTRY':d.cost+' PTS',side*d.w/2,1.54,.084,d.w-.42,.16,0);
      b.done();
      const leaf=root.children[0];
      leaf.geometry.rotateY(yaw);
      leaf.geometry.translate(library?0:-side*d.w,0,library?-side*d.w:0);
      leaf.position.set(d.x,d.f,d.z);
      leaf.position[d.axis]+=side*d.w;
      leaf.side=side;
      door.parts.push(leaf);
      view.scene.add(leaf);
    }
  }
}

// Retrofit the existing four steel lockers without moving their collision
// footprint. A raised bezel encloses the old latch, with a lit bottle bay.
function dispensers({put,print,drum,done}){
  for(const {x,z,f,rot,perk} of SHRINES){
    const {name,color}=PERKS[perk],s=Math.sin(rot),c=Math.cos(rot);
    const part=(u,h,d,a,b,l,t,id=22,shape)=>put(x+c*u+s*d,f+h,z-s*u+c*d,a,b,l,t,id,rot,shape);
    part(0,.97,0,.79,1.94,.59,0x434c50);
    part(0,1,.334,.744,1.81,.102,0x252a2b);
    for(const side of [-1,1]){
      part(side*.36,1,.38,.036,1.81,.035,0x989286,11);
      part(side*.322,1.21,.392,.018,1.29,.02,color,-1);
    }
    part(0,1.68,.408,.63,.33,.05,color,-1);
    print(name.toUpperCase(),x+s*.438,f+1.68,z+c*.438,.59,.19,rot);
    for(let i=-1;i<=1;i++){
      part(i*.156-.054,1.15,.421,.12,.29,.108,color,11,drum);
      part(i*.156-.054,1.33,.421,.052,.087,.052,steel,11,drum);
      part(i*.156-.054,1.14,.421,.126,.06,.112,white,29,drum);
    }
    part(.242,1.24,.416,.078,.038,.037,color,-1);
    part(.242,1.05,.414,.036,.094,.032,steel);
    part(0,.69,.402,.49,.187,.041,0x11181a);
    part(0,.59,.449,.53,.032,.14,steel,11);
    for(let i=0;i<6;i++)part(0,.2+i*.046,.397,.54,.017,.022,steel);
  }
  return done();
}

export function venues(view) {
  // The first Jersey divider is in the baked street, separate from the city shell.
  openCity(view.stat.s_street,`if(abs(vW.x-42.75)<.33 && abs(vW.z+10.)<1.53 && vW.y>.025 && vW.y<.85) discard;`);
  openCity(view.stat.s_city);
  const shop=printShop(), material=finish(placards(),shop);
  const alley=bowling(batch(view.scene,material,shop)), books=readingRoom(batch(view.scene,material,shop));
  const [shell,club,main,upper,basement]=['shell','club','main','upper','basement'].map(part=>furnish(batch(view.scene,material,shop),part));
  openCity(view.stat.s_z5,`if(vW.y> -6.47 && vW.y< -5.76 && abs(vW.z)>5.8 && abs(vW.z)<6.94 &&
      ((vW.z<0. && ((vW.x> -4.78 && vW.x< -4.29)||(vW.x>4.14 && vW.x<4.63))) ||
       (vW.z>0. && ((vW.x>1.77 && vW.x<2.25)||(vW.x>6.85 && vW.x<7.33))))) discard;
    if(vW.x>18.21 && vW.x<21.1 && abs(abs(vW.z)-4.95)<1.2 && vW.y> -8.39 && vW.y< -5.94) discard;`);
  const tunnels=pumpHouse(batch(view.scene,material,shop));
  entryDoors(view,material,shop);
  const drinks=dispensers(batch(view.scene,material,shop));
  shell(true);
  view.pinImpact=(x,z)=>{if(x>15 && x<17 && z< -32.5 && z> -68.5) material.uniforms.pinHit.value.set(-33.25-1.5*Math.round((-33.25-z)/1.5),U.uT.value);};
  return (eye,watch)=>{
    material.uniforms.relay.value=Math.min(3,watch?.relay||0);
    material.uniforms.gridPower.value.set(+!!watch?.libraryOn,+!!watch?.inclineOn);
    drinks(eye.y<6 && eye.y> -6 && eye.z> -28 && eye.x<43);
    tunnels(eye.y< -4 && eye.x> -17);
    if(eye.x>18 && eye.y< -4.9 && eye.z<7)view.stat.s_z5.visible=true;
    club(eye.z< -12 && eye.x<20 && eye.y<6);
    main(eye.x>43 && eye.y<9);
    upper(eye.x>54 && eye.y>0 && eye.y<10);
    basement(eye.x>53 && eye.y<3.8);
    alley(eye.z< -5 && eye.x<32 && eye.y<9);
    books(eye.x>19 && eye.y<10);
  };
}
