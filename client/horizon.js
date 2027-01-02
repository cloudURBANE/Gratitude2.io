// The city round the Gateway Tower as far as the eye goes: the rooms behind its windows, downtown and the hill, the lake with its ice, and every lamp too far off to be more than a point.
// None of it takes part in the baked light. The windows are flat panes; the room behind each is worked out from where you look through it.
import * as THREE from 'three';
import { A, U, COMMON, geo } from './gfx.js';
import { HP, add, still } from './rooms.js';
const HEAD = `${HP} precision highp sampler2DArray; uniform sampler2DArray uAlb; uniform sampler2D uSky; uniform vec3 uEye,uSun,uSunC; uniform vec2 uRes; uniform float uExp,uSkyRot,uT; ${COMMON}
float h1(float n){ return fract(sin(n)*43758.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.55+vn(p*2.13+7.1)*.28+vn(p*4.37+3.7)*.17; }
vec3 rim(vec3 r){ return mix(skyC(normalize(vec3(r.x,max(r.y,.012),r.z)),3.5),haze(r),.35); }
vec3 veil(vec3 c,vec3 w){ vec3 r=w-uEye; float d=length(r); r/=d; return mix(c,rim(r)*.82,1.-exp(-max(d-30.,0.)*.00062*exp(-max(uEye.y+r.y*d*.5,0.)*.004))); }      // clear, very cold air: the far shore pales into the sky
`;
// The deck, operator cabin and navigation lamps share the same travel.
// Bounds follow the lift span in tools/zenith/city.py, excluding its towers.
export const bridgeHeight = { value: 0 };
const lift = 'uniform float uLift; vec3 lift(vec3 p){ if(abs(p.z-522.)<10. && p.y<15. && p.y> -3. && (abs(p.x-62.)<50.6 || (abs(p.x-62.)<52.1 && p.y< -1.2))) p.y+=uLift; if(abs(p.x-35.)<29. && p.z<-123. && p.z>-147. && p.y>10.6 && p.y<11.2) p.y-=6.; return p; }';      // and the court house's foot goes down into the hill it stands on
const VERT = lift + 'attribute vec4 aCol; attribute float aAO,aSnow; uniform vec4 uFit; uniform float uUS; varying vec3 w,n; varying vec2 q; varying vec4 k; flat varying float L,F; void main(){ w=lift(position*uFit.w+uFit.xyz); n=normal; q=uv*uUS; float a=floor(aCol.a+.5); F=floor(a/32.); L=a-F*32.; k=vec4(aCol.rgb/127.5,aSnow); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }';
const paint = (name, frag, o = {}, tint = 'k') => new THREE.ShaderMaterial({ uniforms: { ...U, uLift: bridgeHeight, uFit: { value: A.mesh[name].fit }, uUS: { value: A.mesh[name].us } }, vertexShader: VERT.replace(/\bk\b/g, tint), fragmentShader: HEAD + 'varying vec3 w,n; varying vec2 q; flat varying float L,F;' + (tint === 'k' ? 'varying vec4 k;' : '') + frag, ...o });

// A window. L: 0 a home, 1 an office or the library, 2 a shop, 3 a sash pushed open. k: a throw of the dice, width and height in threes of metres, another throw
const WIN = `float box(vec3 o,vec3 d,vec3 a,vec3 b,out vec3 m){ vec3 i=1./d,s=(a-o)*i,e=(b-o)*i,lo=min(s,e),hi=max(s,e); float t=max(lo.x,max(lo.y,lo.z)),u=min(hi.x,min(hi.y,hi.z)); m=-sign(d)*step(vec3(t),lo); return t>0.&&t<u?t:1e3; }
void main(){ if((w.x>50.4 && w.x<96. && w.y<7.8 && w.z> -7.6 && w.z<9.6)||(w.z< -30.5 && w.z> -69. && w.x> -28. && w.x<19. && w.y<4.1))discard; if(abs(w.x-50.458)<.08 && abs(w.z+3.2)<2.1 && w.y<2.4) discard; vec4 k=vec4(floor(vK.xyz*127.5+.5)/127.5,floor(vK.w*15.+.5)/15.); vec3 N=normalize(n), T=vec3(N.z,0.,-N.x), V=normalize(w-uEye); float s0=k.x*31.7+k.w*7.3, W=k.y*3., H=k.z*3.; vec3 d=vec3(dot(V,T),V.y,max(-dot(V,N),.02)); vec2 p=q*vec2(W,H);
  // the window sits back in its wall: from the side you see brick beside the glass, from below the dark lintel, from above the snow on the ledge
  float set=(L>.5&&L<1.5?.09:.16)*(1.-smoothstep(130.,260.,length(w-uEye))); vec2 u=q; if(set>.005){ vec2 on=p+d.xy/max(d.z,.12)*set; vec3 lw=skyC(N,7.)*1.1+vec3(1.,.72,.46)*.05*exp(-max(w.y,0.)*.05); float side=max(max(-on.x,on.x-W),max(-on.y,on.y-H));
    if(side>0.){ vec2 k2=abs(d.xy)/max(d.z,.12); float tx=(d.x<0.?p.x:W-p.x)/max(k2.x,1e-4), ty=(d.y<0.?p.y:H-p.y)/max(k2.y,1e-4), deep=min(tx,ty)/set; float br=.8+.4*texture(uAlb,vec3((p+vec2(deep))*.9+s0,18.)).g; vec3 z=tx<ty?vec3(.115,.085,.070)*br*lw*(1.-.45*deep):d.y>0.?vec3(.09,.07,.06)*br*lw*.35:mix(vec3(.62,.67,.75),vec3(.2,.19,.18),step(.72,br))*lw*(1.-.3*deep); gl_FragColor=vec4(film(length(w-uEye)>115.?veil(z,w):fogged(z,w)),1.); return; }
    p=on; u=p/vec2(W,H); }
  float a=h1(s0),b=h1(s0+1.7),e=h1(s0+3.1),g=h1(s0+5.9),f=h1(s0+8.3); bool home=L<.5, office=L>.5&&L<1.5, shop=L>1.5&&L<2.5;
  float on=home?step(.56,a):office?step(.22,a):step(.42,a); 
  float D=home?mix(3.4,5.2,b):office?8.5:7., far_=smoothstep(60.,170.,length(w-uEye));
  vec3 lo=vec3(home?-mix(.3,1.9,g):-3.,-(home?.98:office?.9:.75),0.), hi=vec3(W+(home?mix(1.9,.3,g):3.),H+(home?.42:.55),D), o=vec3(p,0.), i=1./d, m=max((lo-o)*i,(hi-o)*i); float t=min(m.x,min(m.y,m.z)); vec3 x=o+d*t, nn=t==m.x?vec3(-sign(d.x),0.,0.):t==m.y?vec3(0.,-sign(d.y),0.):vec3(0.,0.,-1.);
  vec3 wall=e<.4?vec3(.62,.56,.46):e<.65?vec3(.50,.55,.55):e<.85?vec3(.60,.60,.57):vec3(.52,.42,.36), c=nn.y>.5?mix(vec3(.17,.12,.08),vec3(.24,.22,.21),step(.5,f)):nn.y<-.5?vec3(.72,.71,.68):wall;
  if(nn.z<-.5){ vec2 r=x.xy-vec2(lo.x+(hi.x-lo.x)*(.2+.5*f),.55); if(home){ float dr=step(abs(x.x-mix(lo.x+.7,hi.x-.7,step(.5,b))),.42)*step(x.y,lo.y+2.03); c=mix(c,vec3(.33,.30,.27)*(.25+.5*b),dr); vec2 pr=abs(r-vec2(.2,.4)); c=mix(c,vec3(.10,.09,.08),step(pr.x,.42)*step(pr.y,.3)*(1.-dr)); c=mix(c,vec3(.22,.28,.30)*(.6+a),step(pr.x,.36)*step(pr.y,.24)*(1.-dr)); } else c*=.6+.4*step(.12,fract(x.x*.55)); }
  c*=.8+.2*smoothstep(lo.y,lo.y+.12,x.y);
  // what stands in the room
  vec3 mm; float cx=lo.x+(hi.x-lo.x)*(.25+.5*b), tb; vec3 A0,B0,C0;
  if(home){ A0=vec3(cx-.95,lo.y,D*.62); B0=vec3(cx+.95,lo.y+.78,D*.62+.85); C0=f<.33?vec3(.16,.12,.10):f<.66?vec3(.13,.17,.21):vec3(.30,.27,.23); } else if(office){ A0=vec3(-2.6,lo.y,3.4); B0=vec3(W+2.6,lo.y+2.05,3.9); C0=vec3(.32,.26,.2); } else { A0=vec3(W*.1,lo.y,2.2); B0=vec3(W*.72,lo.y+1.02,2.9); C0=vec3(.24,.17,.12); }
  tb=box(o,d,A0,B0,mm); if(tb<t){ t=tb; x=o+d*t; nn=mm; c=C0; if(office&&abs(nn.z)>.5){ vec2 bk=vec2(x.x*22.,(x.y-lo.y)*2.9); float s=h2(floor(bk)); c=mix(vec3(.05),mix(vec3(.34,.12,.08),vec3(.12,.18,.26),s)*(.5+s),step(.12,fract(bk.y))*step(.1,fract(bk.x))); } }
  if(home){ A0=vec3(hi.x-.62,lo.y,D*.25); B0=vec3(hi.x-.04,lo.y+mix(.8,1.9,g),D*.25+1.1); tb=box(o,d,A0,B0,mm); if(tb<t){ t=tb; x=o+d*t; nn=mm; c=vec3(.25,.17,.11)*(.5+e); } }
  // its lamp: under the ceiling, or a shaded one on the floor
  float low=home?step(.62,f):0.; vec3 lp=home?mix(vec3((lo.x+hi.x)*.5,hi.y-.32,D*.5),vec3(cx+1.25,lo.y+1.35,D*.72),low):vec3(clamp(x.x,lo.x+.6,hi.x-.6),hi.y-.1,floor(x.z/2.4)*2.4+1.2), lc=home?mix(vec3(1.,.62,.30),vec3(1.,.80,.56),b):office?vec3(.92,.96,.88):vec3(1.,.78,.5); vec3 l=lp-x; float r2=dot(l,l); vec3 E=lc*on*(home?1.25:office?1.0:.8)*(max(dot(nn,l)/sqrt(r2),0.)/(r2*.45+.55)+.16)*mix(1.,.72,low);
  float tv=home?step(.86,g)*(1.-on):0.; E+=tv*vec3(.22,.34,.62)*(.32+.2*sin(uT*3.1+s0)*sin(uT*7.3))/(1.+x.z*.4);
  E+=skyC(N,7.)*.55*exp(-x.z*.55)*max(.25,-nn.z*.2+.5); vec3 I=c*E;
  vec3 lv=lp-o; float al=dot(lv,d), off=length(lv-d*al), R=low>.5?.17:.15; if(home&&on>.5&&al>0.&&al<t+.2) I=mix(I,lc*on*(low>.5?1.5:2.2),smoothstep(R,R*.72,off)); else if(!home&&nn.y<-.5) I+=lc*on*1.7*step(abs(fract(x.z/2.4)-.5),.055)*step(.12,fract(x.x*.42));
  // what hangs in front of it
  float hang=home?1.:office?step(.8,b):0.; if(hang>.5){ float fold=.62+.38*sin(p.x*34.+sin(p.x*9.+s0)*2.+p.y*.7), drawn=home?(g<.30?1.:g<.62?.27:0.):0., cur=home?step(min(u.x,1.-u.x),drawn*.5+.02*sin(p.y*3.+s0)):0.; vec3 cc=(e<.5?vec3(.56,.50,.42):e<.8?vec3(.35,.38,.42):vec3(.42,.24,.19))*(.7+.3*fold); vec3 cu=cc*(lc*on*(.22+.16*fold)*(1.-.45*abs(u.y-.55))+skyC(N,7.)*.5); cu+=cc*tv*vec3(.1,.17,.3); I=mix(I,cu,cur);
    float bl=home?step(.62,g)*step(g,.92)*(.25+.65*f):.45, down=step(1.-bl,u.y)*(1.-cur); float sl=fract(p.y*26.), fw=clamp(fwidth(p.y)*26.,0.,1.); float gap=mix(smoothstep(.72,.8,sl),.24,fw); vec3 bc=vec3(.58,.56,.52)*(lc*on*.26+skyC(N,7.)*.55)*(.8+.2*sl); I=mix(I,mix(bc,I,gap),down); }
  if(L>2.5) I=vec3(.004,.006,.009);
  float fm=0.; if(F>1.5){ vec2 b2=vec2(min(p.x,W-p.x),min(p.y,H-p.y)), aw=max(fwidth(p),.002); fm=max(1.-smoothstep(.07-aw.x,.07+aw.x,b2.x),1.-smoothstep(.07-aw.y,.07+aw.y,b2.y)); if(W>1.25){ float nb=max(2.,floor(W/1.3+.5)), mx=abs(fract(p.x/W*nb+.5)-.5)*W/nb; fm=max(fm,1.-smoothstep(.03-aw.x,.03+aw.x,mx)); } if(!office&&!shop&&W<2.) fm=max(fm,1.-smoothstep(.03-aw.y,.03+aw.y,abs(p.y-H*.5))); }
  // the glass itself
  vec3 bn=normalize(N+T*(fb(p*.8+s0)-.5)*.035+vec3(0.,(fb(p*.8+s0+9.)-.5)*.035,0.)), rr=reflect(V,bn); float fr=.045+.955*pow(1.-max(-dot(V,bn),0.),5.); vec3 sk=skyC(normalize(vec3(rr.x,abs(rr.y)+.01,rr.z)),2.5), town=vec3(.030,.034,.044)+vec3(.10,.065,.035)*pow(fb(rr.xz*9.+w.y*.3),3.); vec3 ref=mix(town,sk,smoothstep(-.02,.06,rr.y));
  float edge=min(min(p.x,W-p.x),min(p.y*.8,H-p.y)), ice=smoothstep(.17,0.,edge+(texture(uAlb,vec3(p*.7+s0,19.)).g-.72)*.5)*.5; vec3 z=I*(1.-fr)*.9+ref*fr*1.15; z=mix(z,skyC(N,7.)*.75+lc*on*.10,ice);
  z=mix(z,(e<.5?vec3(.05,.05,.052):vec3(.30,.29,.27))*(skyC(N,7.)*1.2+vec3(1.,.72,.46)*.05*exp(-max(w.y,0.)*.05)),fm); gl_FragColor=vec4(film(L>.5||far_>.5?veil(z,w):fogged(z,w)),1.); }`;

// What stands on the hill: between the streets two rows of bare crowns, spruces and houses under snow, some with a light on. Each row is an upright plane that the line of sight crosses on
// its way to the ground, so the rows hide one another and shift as you walk. N: the ground's normal. rgb: colour, a: how much of the slope it hides; lamp: light of a window
const SLOPE = `vec4 slope(vec3 w,vec3 N,out float lamp){ lamp=0.; vec4 o=vec4(0.); const float R=34./3.; float px=fwidth(w.x), last=floor((-w.z-90.)/R), fine; vec2 fw=max(vec2(px/8.5,px/8.),.001); fine=1.-smoothstep(.02,.10,fw.x);
  for(int j=0;j<5;j++){ float row=last-float(j); if(row<0.||mod(row,3.)<.5) continue; float z=-90.-row*R; vec3 p=mix(uEye,w,(z-uEye.z)/(w.z-uEye.z)); float up=(p.y-w.y+dot(N.xz,p.xz-w.xz)/max(N.y,.3))/8.; if(up>1.9||abs(fract((p.x+700.)/92.+.5)-.5)*92.<7.) continue;
    float gx=p.x/8.5+h1(row*7.31)*13., i=floor(gx), x=fract(gx)-.5, dice=h2(vec2(i,row*1.7)), b=h2(vec2(i+3.1,row)), a, on=0.; vec3 c; up=max(up,0.);
    if(dice<.24){      // a house: wall, gable, two rows of windows
      float hw=.30+.10*b, wall=.62+.2*b, ridge=wall+.42*(1.-smoothstep(0.,hw,abs(x))), body=smoothstep(hw+fw.x,hw-fw.x,abs(x)); a=body*smoothstep(ridge+fw.y,ridge-fw.y,up); c=vec3(.50,.55,.63);
      if(up<wall){ c=(b<.4?vec3(.21,.12,.10):vec3(.23,.24,.25))*(.6+.4*up/wall); vec2 q=vec2((x/hw*.5+.5)*3.,up/wall*2.), f=abs(fract(q)-.5), e=vec2(fw.x*1.5/hw,fw.y*2./wall); float pane=smoothstep(.26+e.x,.26-e.x,f.x)*smoothstep(.27+e.y,.27-e.y,f.y); c=mix(c,vec3(.02,.025,.035),pane); on=pane*step(.72,h2(floor(q)+vec2(i*5.3,row*3.7)))*(.30+.45*b); } }
    else {      // a tree: a bare round crown on its stem, or a spruce
      vec2 at=vec2(gx,up+row); float spruce=step(.86,dice), n=vn(at*vec2(9.,6.))-.5, twig=(vn(at*vec2(31.,19.))-.5)*fine, y=up/((spruce>.5?1.35:1.1)*(.4+.6*b)+.25), wide=spruce>.5?.24*(1.-y)*(.75+.25*fract(y*6.)):max((.30+.16*b)*sqrt(max(0.,1.-pow(abs(y-.6)/.44,2.))),.025*step(y,.5));      // no two crowns alike
      float lump=vn(at*vec2(3.7,2.9)+row*5.)-.5; if(spruce<.5&&y>.2) wide+=lump*.34*smoothstep(.2,.4,y);
      a=spruce>.5?smoothstep(.10,-.05,abs(x)-wide+n*.16+twig*.14)*step(y,1.02)*.95:max(smoothstep(.16,-.14,abs(x)-wide+n*.24+twig*.26)*smoothstep(1.12,.92,y+n*.3)*(.50+.75*twig+.3*n),step(abs(x),.022)*step(y,.62)*.8); c=spruce>.5?mix(vec3(.020,.040,.030),vec3(.34,.38,.45),smoothstep(.12,.34,n+twig*.5)*.5):vec3(.088,.080,.084)*(1.05+.9*twig); }
    o=vec4(c*a,a)+o*(1.-a); lamp=on*a+lamp*(1.-a); }
  return o; }
`;
// Walls, roofs, steel and land beyond the reach of the bake
const FAR = SLOPE + `void main(){ if(L==9.){      // a spruce: each skirt is cut into boughs that fray into needles, snow lies along them, and it is dark in under the next
    float u=q.x*.125, v=q.y*.125, id=floor(u), fx=abs(fract(u)-.5)*2., px=max(fwidth(u),fwidth(v)*2.), nr=1.-smoothstep(.12,.55,px), fi=1.-smoothstep(.02,.10,px), r1=h1(id*7.31+k.g*91.7), nz=vn(vec2(u*5.,v*7.+id*3.)), nf=mix(.5,vn(vec2(u*23.+v*9.*sign(fract(u)-.5),v*31.)),fi), len=mix(.93,.66+.36*r1,nr)+(nz-.5)*.14*nr, wd=1.-pow(clamp(v/len,0.,1.),1.8);
    if(v>len||(v>.22&&fx>wd*1.35+.12+(nf-.5)*.75*fi+(1.-nr)*2.)) discard;
    vec3 N=normalize(n); float d=length(uEye-w); vec3 a=vec3(.022,.056,.034)*k.rgb*k.rgb*(.25+1.15*v*v)*(.55+.9*nf)*(1.-.35*fx*nr); float lie=smoothstep(.46,.66,nz*mix(.55,.35,1.-nr)+v*.34+(1.-fx)*.16*nr+(vn(w.xz*.9+w.y)-.5)*.34)*smoothstep(.12,.5,v)*k.w; a=mix(a,vec3(.42,.47,.55)*(.8+.3*nf),lie*.66); if(!gl_FrontFacing) a*=.28;
    vec3 E=skyC(normalize(N+vec3(0.,.6,0.)),7.)*(.75+.35*N.y)+uSunC*max(dot(N,uSun),0.)*1.6+vec3(1.,.72,.46)*.055*exp(-max(w.y+4.,0.)*.03)*(.5+vn(w.xz*.03)); gl_FragColor=vec4(film(veil(a*E,w)),1.); return; }
  vec3 N=normalize(n), V=normalize(uEye-w); float dist=length(uEye-w); vec3 Ng=normalize(cross(dFdx(w),dFdy(w))); if(dot(Ng,V)<0.) Ng=-Ng; vec3 t=texture(uAlb,vec3(q*vec2(1.,-1.),L)).rgb; vec3 a=t*t*k.rgb*k.rgb; float sn=k.w*smoothstep(.15,.6,Ng.y+(fb(w.xz*.12)-.5)*.5); a=mix(a,vec3(.60,.65,.73)*(.8+.2*fb(w.xz*.05)),sn); float road=0., lamp=0., fine=1.-smoothstep(120.,900.,dist);
  if(L==28.){
    // The hillside rises through the last metres of the terrace and pin decks.
    if(w.x> -28. && w.x<19. && w.z> -69. && w.z< -59.)discard;
    vec2 g=vec2(abs(fract((w.x+700.)/92.+.5)-.5)*92.,abs(fract((-w.z-90.)/34.+.5)-.5)*34.); road=max(1.-smoothstep(3.2,5.2,g.x),1.-smoothstep(3.2,5.2,g.y))*max(step(w.z,-78.),step(w.x,-96.)); float gz=pow(1.-clamp(dot(Ng,V),0.,1.),2.), up_=smoothstep(-90.,-620.,w.z)+gz*2.2, wood=smoothstep(.50-.16*up_,.66-.12*up_,fb(w.xz*.017+4.)+(vn(w.xz*.21)-.5)*.34)*max(smoothstep(-62.,-84.,w.z),step(w.x,-140.)*.7), twig=mix(.5,mix(vn(w.xz*.9+w.y)*.7+vn(w.xz*vec2(2.3,.6))*.5,vn(vec2(dot(w.xz,vec2(V.z,-V.x))*1.1,w.y*.35))*1.1,gz),fine);      // low down the eye meets trunks and crowns, not the snow between
    a=mix(a,vec3(.085,.078,.080)*(.6+.9*twig)+vec3(.06,.065,.075)*step(.6,twig)*fine,wood*.88); a=mix(a,vec3(.16,.165,.18)*(.8+.4*vn(w.xz*.4)),road*.85);
    float low=smoothstep(-90.,-100.,w.z)*(1.-smoothstep(1100.,1600.,dist)); if(low>0.){ vec4 st=slope(w,Ng,lamp); vec3 yard=mix(vec3(.40,.44,.51)*(.75+.5*fb(w.xz*.05)),vec3(.16,.165,.18),road*.6); a=mix(a,yard*(1.-st.a)+st.rgb,low); road*=1.-low*st.a; lamp*=low; } }
  if(L==18.&&w.y<-7.){ float lie=smoothstep(.50,.62,fb(w.xz*.035+2.)*.7+fb(w.xz*.21)*.3), bay=1.-smoothstep(.06,.10+fwidth(w.x)*.5,abs(fract(w.x/3.)-.5)*3.); bay*=step(abs(fract(-w.z/17.)-.5),.32)*(1.-smoothstep(150.,420.,dist)); a=mix(a*(.7+.6*fb(w.xz*.11)),vec3(.34),bay*.5*(1.-lie)); a=mix(a,vec3(.46,.50,.57),lie*.8); }      // the lots by the water: ploughed, snow left between the rows
  float town=exp(-dot(vec2(w.x-90.,w.z+20.)/vec2(420.,170.),vec2(w.x-90.,w.z+20.)/vec2(420.,170.))), hi=exp(-max(w.y-(w.z<-62.?(-w.z-62.)*.3:0.),0.)*.045); vec3 E=skyC(normalize(N+vec3(0.,.35,0.)),7.)*(.72+.35*N.y)*1.05+uSunC*max(dot(N,uSun),0.)*2.; E+=vec3(1.,.70,.44)*(.030+.17*town)*hi*(1.05-.45*N.y)*(.45+1.1*fb(w.xz*.028+w.y*.01)); E+=vec3(1.,.66,.36)*road*.16*(.4+1.2*vn(w.xz*.05));
  vec3 c=a*E+vec3(1.,.70,.40)*lamp;
  if(F>2.5){ if(L>21.5) c=k.rgb*k.rgb*vec3(.72,.84,1.)*(.16+.80*exp(-max(w.y+9.,0.)*.024)*(.55+.45*max(0.,.6-N.y)))*(.8+.4*t.g); else c=k.rgb*k.rgb*1.15; }
  else if(L==29.&&abs(Ng.y)<.3){ vec2 g=vec2(q.x,w.y+k.r*9.)*vec2(1.,1.)/vec2(1.,2.7); g.x=dot(w.xz,vec2(Ng.z,-Ng.x))/2.3; vec2 id=floor(g), r=fract(g), fw=max(fwidth(g),.002), lo=vec2(.28,.34), hi2=vec2(.70,.78), e=smoothstep(lo-fw,lo+fw,r)*(1.-smoothstep(hi2-fw,hi2+fw,r)); float s=h2(id+floor(w.xz*.05)), win=mix(e.x*e.y,.18,smoothstep(.5,1.4,max(fw.x,fw.y))); c=mix(c,s>.66?mix(vec3(1.,.60,.28),vec3(1.,.80,.55),h1(s*77.))*(.25+.5*h1(s*31.)):vec3(.012,.017,.026),win); }
  else if((L==3.||L==21.||L==25.)&&abs(Ng.y)<.3){ float u=min(abs(N.x),abs(N.z))>.03?atan(N.z,N.x)*12.414:dot(w.xz,vec2(N.z,-N.x)); vec2 g=vec2(u/3.,w.y/3.3), id=floor(g), r=fract(g); float gl=L==25.?1.:0.; vec2 lo=mix(vec2(.27,.26),vec2(.05,.20),gl), hi2=mix(vec2(.73,.80),vec2(.95,.88),gl), fw=max(fwidth(g),.002), e=smoothstep(lo-fw,lo+fw,r)*(1.-smoothstep(hi2-fw,hi2+fw,r)); float win=mix(e.x*e.y,(hi2.x-lo.x)*(hi2.y-lo.y),smoothstep(.5,1.6,max(fw.x,fw.y))*.6);
    bool rnd=min(abs(N.x),abs(N.z))>.03; float s=rnd?h2(id+4.7):h2(id+floor(N.xz*3.+.5)*17.+floor(w.xz*.004)*3.), fl=rnd?h2(vec2(id.y,7.)):h2(vec2(id.y,floor(w.x*.02)+floor(N.x+.5)*5.)), lit=step(mix(.68,.62,gl),s)*step(.22,fl); vec3 lc=s>.93?vec3(.62,.78,.95):s>.80?vec3(1.,.84,.60):vec3(1.,.66,.34); vec3 rr=reflect(-V,N); vec3 pane=skyC(normalize(vec3(rr.x,abs(rr.y)+.03,rr.z)),4.)*(.10+.7*pow(1.-max(dot(N,V),0.),4.))+vec3(.006,.008,.011); pane=mix(pane,lc*(.16+.55*h1(s*91.))*(.7+.5*r.y),lit); c=mix(c,pane,win); if(gl<.5) c*=1.-.35*smoothstep(lo.x-.03,lo.x,r.x)*(1.-smoothstep(hi2.x,hi2.x+.03,r.x))*smoothstep(lo.y-.09,lo.y-.06,r.y)*(1.-smoothstep(lo.y-.02,lo.y,r.y))*(1.-smoothstep(.1,.4,fw.x)); }
  // the court house at the head of the avenue: a plinth of big rough stones, tall windows between them, bronze doors under a lamp
  if(w.z<-124.&&w.z>-129.&&abs(w.x-35.)<28.2&&w.y>4.8&&w.y<19.1&&abs(Ng.z)>.7){ float X=w.x-35., y=w.y-11., fw=max(fwidth(w.x),.01), fy=max(fwidth(w.y),.01), rw=floor(y/.92), j=fract(X/2.3+mod(rw,2.)*.5), jt=max(1.-smoothstep(.02,.02+fw,min(j,1.-j)*2.3),1.-smoothstep(.02,.02+fy,min(fract(y/.92),1.-fract(y/.92))*.92)); c*=(.80+.34*h2(vec2(floor(X/2.3+mod(rw,2.)*.5),rw)))*(1.-.5*jt)*(.72+.28*smoothstep(0.,1.6,y+fb(w.xy*.8)*.8)); if(y<0.&&abs(X)<7.5) c=a*E*(.62+.5*smoothstep(.45,.62,fract(-y/.3))); c*=.86+.28*fb(w.xy*vec2(1.9,.35));
    float bay=floor(X/4.+.5), bx=abs(X-bay*4.); bool door=abs(bay)<1.5; float hw=door?1.05:.78, lo=door?0.:2.1, hi=door?4.3:5.9, arch=hi+sqrt(max(0.,hw*hw-bx*bx)), in_=smoothstep(hw+fw,hw-fw,bx)*smoothstep(lo-fy,lo+fy,y)*smoothstep(arch+fy,arch-fy,y), rim_=smoothstep(hw+.3+fw,hw+.3-fw,bx)*smoothstep(lo-.25-fy,lo-.25+fy,y)*smoothstep(hi+sqrt(max(0.,(hw+.3)*(hw+.3)-bx*bx))+fy,hi+sqrt(max(0.,(hw+.3)*(hw+.3)-bx*bx))-fy,y); c=mix(c,a*E*1.25,rim_*.7);
    float bar=max(1.-smoothstep(.05,.05+fw,bx),1.-smoothstep(.05,.05+fy,abs(fract(y/1.3)-.5)*1.3)); vec3 glass=door?vec3(.035,.022,.014)*(.6+.8*step(.12,abs(fract(bx*2.)-.5)))+vec3(1.,.72,.42)*.42*step(hi,y):mix(vec3(.010,.014,.022),vec3(1.,.74,.44)*(.22+.10*y/6.),step(.45,h1(bay*3.7+1.)))*(1.-.8*bar); c=mix(c,glass*(1.-.6*smoothstep(hw-.22,hw,bx)),in_); c+=vec3(1.,.74,.46)*a*.55*exp(-length(vec2(bx-(door?2.:0.),y-4.6))*1.1)*(door?1.:0.); }
  gl_FragColor=vec4(film(veil(c,w)),1.); }`;

// Lake Superior in December: a shelf of snowed-over ice along the shore, broken plates, then black open water that carries the lights
const LAKE = `varying vec3 w; const vec4 G[6]=vec4[6](vec4(5.,531.,22.,1.),vec4(119.,531.,22.,1.),vec4(62.,523.,-1.,.7),vec4(-250.,358.,3.,.5),vec4(-160.,358.,3.,.5),vec4(116.,186.,1.,.6));
void main(){ vec3 r=w-uEye; float d=length(r); vec3 V=r/d; float px=fwidth(w.x)+fwidth(w.z), k=1./(1.+px*.6); vec2 p=w.xz;
  float shore=p.y-300.-30.*fb(p*.006), open=smoothstep(.42,.60,fb(p*.0052+3.)+smoothstep(40.,900.,shore)*.42-.10); float cell=1.,c2=1.; { vec2 g=p*.034+vec2(fb(p*.02),fb(p*.02+5.))*1.6,i=floor(g),f=fract(g); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 o=vec2(x,y),h=vec2(h2(i+o),h2(i+o+31.)); float q=length(o+h-f); if(q<cell){ c2=cell; cell=q; } else c2=min(c2,q); } }
  float crack=smoothstep(.02,.02+.10+px*.03,c2-cell-open*.75), ice=crack*(1.-smoothstep(.55,.95,open)); float wind=smoothstep(.34,.66,fb(vec2(p.x*.0045+p.y*.0012,p.y*.021)+vec2(uT*.002,0.))); wind=mix(wind,.5,smoothstep(4.,22.,px)); vec2 dr=(.22+1.5*wind)*vec2(vn(p*.55+uT*.22)-vn(p*.55+vec2(9.,0.)-uT*.19),vn(p*.55+vec2(0.,7.)+uT*.2)-.5)*.10*k+vec2(vn(p*.11-uT*.08)-.5,vn(p*.11+4.)-.5)*.05*k; vec3 n=normalize(vec3(dr.x,1.,dr.y)), R=reflect(V,n); R.y=abs(R.y);
  float f=.02+.98*pow(1.-max(-dot(V,n),0.),5.); vec3 wat=skyC(normalize(R+vec3(0.,.02,0.)),4.)*min(f,mix(.86,.50,wind))+vec3(.002,.0045,.0075);
  for(int i=0;i<6;i++){ vec4 g=G[i]; vec2 a=g.xy-uEye.xz, b=p-uEye.xz; float la=length(a), lb=dot(b,a)/la, off=abs(b.x*a.y-b.y*a.x)/la/max(lb,1.); float mid=la*uEye.y/(uEye.y+max(g.z+11.,2.)+22.); if(lb>0.&&lb<la) wat+=(i<2?vec3(.62,.74,.95):vec3(1.,.74,.46))*g.w*.42*exp(-off*off*9000.)*exp(-pow((lb-mid)/(la*.42),2.))*(.4+1.2*vn(vec2(p.x*.2,p.y*.9+uT*.5)))*f*2.4; }
  vec3 E=skyC(vec3(0.,1.,0.),7.)*1.3+vec3(1.,.72,.46)*.05*exp(-max(shore,0.)*.012); vec3 sn=mix(vec3(.34,.40,.47),vec3(.60,.65,.73),smoothstep(.35,.6,fb(p*.03)))*E*(.86+.2*fb(p*.3)); vec3 c=mix(wat,sn,ice); gl_FragColor=vec4(film(mix(c,veil(c,w),.62+.38*smoothstep(1500.,5000.,d))),1.); }`;
const lake = () => { const g = new THREE.CircleGeometry(5600, 48); g.rotateX(-Math.PI / 2); g.translate(0, -11, 0); return still(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: HEAD + LAKE })), 1); };

// Lamps far away. A point never gets smaller than a pixel or two, only dimmer
function lamps() {
  const S = A.meta.stars || [], at = k => S.filter((_, i) => i % 7 >= k[0] && i % 7 <= k[1]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at([0, 2]), 3)); g.setAttribute('col', new THREE.Float32BufferAttribute(at([3, 5]), 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(at([6, 6]), 1));
  return still(new THREE.Points(g, new THREE.ShaderMaterial({ ...add, uniforms: { ...U, uLift: bridgeHeight }, vertexShader: lift + 'attribute float k; attribute vec3 col; uniform vec2 uRes; uniform vec3 uEye; uniform float uT; varying vec3 a; void main(){ float d=distance(position,uEye), pw=abs(k), s=uRes.y*projectionMatrix[1][1]*.5*(.8+pw*.55)*1.9/d, m=uRes.y*.0064*(.75+.35*min(pw,3.)); float on=k<0.?smoothstep(-.25,.6,sin(uT*2.1+position.x*.37)):.94+.06*sin(uT*5.+position.x*3.1+position.y); a=col*min(pw,2.6)*on*exp(-d*.00055)*min(1.3,.62+s/m*.75); vec4 q=viewMatrix*vec4(lift(position),1.); q.z+=min(1.2,-q.z*.01); gl_Position=projectionMatrix*q; gl_PointSize=clamp(s,m,uRes.y*.075); }', fragmentShader: 'varying vec3 a; void main(){ float r=length(gl_PointCoord*2.-1.), k=max(0.,1.-r); gl_FragColor=vec4(a*(pow(k,7.)*.95+k*k*k*.085),1.); }' })), 4);
}
export class Horizon {
  constructor(put, stat) {
    this.all = [put(lake()), put(lamps())]; const far = stat.s_far; if (far) { far.material = paint('s_far', FAR, { side: THREE.DoubleSide }); far.renderOrder = 1; }
    if (A.mesh.s_win) { this.win = new THREE.Mesh(geo('s_win'), paint('s_win', WIN.replace('void main', 'varying vec4 vK; void main'), {}, 'vK')); this.all.push(put(still(this.win, 0))); }
    this.far = far;
  }
  show(open) { for (const m of this.all) m.visible = open; if (this.far && !open) this.far.visible = false; }
}
