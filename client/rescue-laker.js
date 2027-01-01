import * as T from 'three';

// Local -X is forward, +Z is port. The canal surface is 1.2 m above the origin.
export const searchlightMount = [23, 19, 4.2];
const steel = 0x737e82, rail = 0xa7a89c, coal = 0x394148, ivory = 0xbcb9a9, oxide = 0x854434;
const vec = (a) => new T.Vector3(...a);

// Paint the port and starboard strakes separately so the lettering reads both ways.
function shellPaint() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048; canvas.height = 512;
  const c = canvas.getContext('2d');
  let seed = 1411;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const side of [1, -1]) {
    c.save(); c.translate(0, side === 1 ? 0 : 256);
    const paint = c.createLinearGradient(0, 0, 0, 256);
    for (const [stop, col] of [[0,'#b66849'],[.07,'#924936'],[.18,'#763e35'],[.19,'#424e55'],[.69,'#303942'],[.74,'#222c34'],[.76,'#834436'],[1,'#552f2c']]) paint.addColorStop(stop,col);
    c.fillStyle = paint; c.fillRect(0,0,2048,256);
    for (let y = 0; y < 256; y += 36) {
      for (let x = -(y % 72); x < 2048; x += 148) {
        c.fillStyle = 'rgba(10,16,20,' + rand()*.14 + ')'; c.fillRect(x,y,148,36);
        c.fillStyle = '#09090748'; c.fillRect(x,y,148,1); c.fillRect(x,y,1,36);
        c.fillStyle = '#dfcbc220'; c.fillRect(x,y+1,148,1);
      }
    }
    c.fillStyle = '#d6ccb2'; c.font = 'bold 21px sans-serif'; c.textAlign = 'center';
    c.fillText('SUPERIOR WATCH',side > 0 ? 262 : 1786,84);
    for (const x of [115,1890]) for(let y=100;y<206;y+=8) c.fillRect(x,y,y%16===4?12:6,2);
    for (let i=0;i<1600;i++) {
      const x=rand()*2048, y=rand()<.55?3:36*Math.floor(rand()*6);
      c.fillStyle = i%3 ? '#ad53271b' : '#100f0c24';
      c.fillRect(x,y,1+rand()*5,rand()**3*92);
    }
    c.restore();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  return map;
}

// Batch fittings, cables, steelwork and shell into one opaque draw. Bake diffuse
// light in ship space since the vessel holds the same heading through the canal.
export function rescueLaker() {
  const positions = [], colors = [], uv = [];
  const cube = new T.BoxGeometry().toNonIndexed(), pipe = new T.CylinderGeometry(1,1,1,8).toNonIndexed();
  const ball = new T.SphereGeometry(1,12,8).toNonIndexed();
  const matrix = new T.Matrix4(), normal = new T.Matrix3(), up = new T.Vector3(0,1,0);
  const p = new T.Vector3(), n = new T.Vector3(), tint = new T.Color();
  function part(shape, center, size, color, rotation = new T.Quaternion()) {
    matrix.compose(vec(center),rotation,vec(size)); normal.getNormalMatrix(matrix);
    tint.setHex(color);
    const a = shape.attributes;
    for (let i=0; i<a.position.count; i++) {
      p.fromBufferAttribute(a.position,i).applyMatrix4(matrix);
      n.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal);
      const lit = color >= 0xf00000 ? 1 : .54 + .37*n.y - .16*n.x + .08*n.z;
      positions.push(p.x,p.y,p.z); uv.push(-1,0);
      colors.push(tint.r*lit,tint.g*lit,tint.b*lit);
    }
  }
  const box = (x,y,z,l,h,w,c) => part(cube,[x,y,z],[l,h,w],c);
  function rod(a,b,r,c=steel) {
    const d = vec(b).sub(vec(a)), len = d.length();
    part(pipe,vec(a).lerp(vec(b),.5).toArray(),[r,len,r],c,new T.Quaternion().setFromUnitVectors(up,d.normalize()));
  }
  // Stations from the raked stem to the rounded transom. Each ring narrows
  // below the load line, while the sheer rises at both ends.
  const stations = [[-50,.05],[-49,.96],[-47,2.4],[-44,4.1],[-40,5.65],[-35,6.7],[-29,7.14],[-23,7.3],[31,7.3],[39,7.15],[44,6.5],[47,5],[48,3.2]];
  const top = x => 6.6 + 1.9*(Math.max(0,-x-29)/21)**2 + .55*(Math.max(0,x-37)/11)**2;
  function at(i,s,k) {
    const [x,w] = stations[i], depth = [1,.64,.34,.12,0][k];
    return [x + depth*depth*(x < -29 ? (-29-x)*.22 : -Math.max(0,x-31)*.16),
      [-2,1.2,3.5,5.7,top(x)][k],s*w*(1-depth*depth*(.19+.26*Math.min(1,Math.abs(x)/50)))];
  }
  function quad(a,b,c,d,color,side=0) {
    n.crossVectors(vec(b).sub(vec(a)),vec(d).sub(vec(a))).normalize();
    tint.setHex(color).multiplyScalar(side ? .66-.27*n.x+.12*n.z : 1);
    for(const v of [a,b,c,a,c,d]) {
      positions.push(...v); colors.push(tint.r,tint.g,tint.b);
      uv.push(side ? .5+side*(v[0]+1)/98 : -1,(side>0?.5:0)+.01+.48*(v[1]+2)/(top(v[0])+2));
    }
  }
  for(let i=1;i<stations.length;i++) {
    for(const s of [-1,1]) {
      for(let k=0;k<4;k++) {
        const a=at(i-1,s,k), b=at(i,s,k), c=at(i,s,k+1), d=at(i-1,s,k+1);
        if(s>0) quad(a,b,c,d,0xffffff,s); else quad(b,a,d,c,0xffffff,s);
      }
      const a=at(i-1,s,4), b=at(i,s,4);
      rod(a,b,.115,0xc18c6f);
      const count=Math.ceil((b[0]-a[0])/3);
      for(const h of [.53,1.02]) rod([a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],.038,rail);
      for(let j=0;j<count;j++) {
        const v=vec(a).lerp(vec(b),j/count);
        rod(v.toArray(),[v.x,v.y+1.03,v.z],.048,rail);
      }
    }
    quad(at(i-1,-1,4),at(i,-1,4),at(i,1,4),at(i-1,1,4),0x505454);
  }
  for(const i of [0,stations.length-1]) for(let k=0;k<4;k++)
    quad(at(i,-1,k),at(i,1,k),at(i,1,k+1),at(i,-1,k+1),k===0?oxide:coal);

  // Hatch coamings, rolled covers, centreline belt and folded unloading truss.
  for(let x=-33;x<12;x+=8) {
    box(x,7,0,7.45,.8,10.45,coal);
    box(x,7.48,0,7.24,.23,10.3,0x805448);
    for(let j=-3;j<=3;j++) box(x+j,7.66,0,.14,.15,10.2,0x996956);
    box(x,7.61,0,7.2,.025,2.9,0x493f3b);
  }
  box(-7,9.18,0,46,.36,2.25,coal);
  box(15,9,0,4.8,4.9,5,steel);
  for(const s of [-1,1]) {
    const z=s*1.18;
    box(-7,9.1,z,46,.25,.19,rail); box(-7,10.86,z,46,.18,.17,rail);
    for(let x=-30;x<16;x+=2) {
      rod([x,9.1,z],[x+1,10.86,z],.08,rail);
      rod([x+1,10.86,z],[x+2,9.1,z],.08,rail);
    }
    for(const x of [-28,12]) rod([x,6.6,s*5.7],[x,9.1,z],.16,steel);
    rod([12,11.4,s*2],[15,16,z],.22,rail);
    rod([17,11.4,s*2],[15,16,z],.22,rail);
    for(const x of [-25,-9]) rod([15,16,z],[x,10.9,z],.054,coal);
    // Foredeck windlass, mooring bitts and anchor pockets.
    rod([-41,7.65,s*.4],[-41,7.65,s*2.4],.63,coal);
    for(const x of [-44,-38,42,44]) rod([x,top(x),s*3.2],[x,top(x)+.7,s*3.2],.27,steel);
    part(ball,[-45,5.6,s*3.5],[1.03,.67,.34],coal);
    rod([-45,5.7,s*3.7],[-44.5,4.25,s*3.75],.14,coal);
    rod([-45.4,4.7,s*3.33],[-44.5,4.25,s*3.75],.15,coal);
    rod([-43.6,4.7,s*4.31],[-44.5,4.25,s*3.75],.15,coal);
  }
  box(15,16,0,.46,.46,2.8,rail);
  rod([-43,7,0],[-43,14,0],.11,rail);
  rod([-43,12,0],[-31,7,0],.04,coal);

  // Stepped accommodation block, recessed galleries and bridge wings.
  for(const [x,y,l,w] of [[29,6.6,19,11.8],[26,9.25,14,10.6],[24.5,11.9,11,9.3],[23,14.55,9,11.5]]) {
    box(x,y+1.27,0,l,2.54,w,ivory);
    box(x,y+2.3,0,l+.08,.38,w+.08,steel);
    box(x,y+2.57,0,l+.83,.2,w+.85,rail);
    const bridge=y>14;
    for(const s of [-1,1]) {
      for(let j=1;j<l;j+=bridge?1.2:2) {
        box(x-l/2+j,y+1.52,s*(w/2+.025),bridge?1.09:.94,bridge?1.09:.69,.075,
          (Math.floor(j)+Math.round(y))%5===0?0xffbf76:0x304352);
      }
      for(let j=1;j<w;j+=bridge?1.23:2)
        box(x+s*(l/2+.025),y+1.52,j-w/2,.08,bridge?1.12:.76,bridge?1.1:1,j===3?0xffc98a:0x354957);
      if(!bridge) {
        const z=s*(w/2+.35);
        rod([x-l/2,y+3.55,z],[x+l/2,y+3.55,z],.05,rail);
        for(let j=0;j<=l;j+=2) rod([x-l/2+j,y+2.65,z],[x-l/2+j,y+3.55,z],.047,rail);
      }
    }
  }
  for(const s of [-1,1]) {
    // Enclosed lifeboats in their gravity davits.
    for(const x of [32,36]) {
      rod([x,9.2,s*4.6],[x,11.85,s*5.85],.16,rail);
      rod([x,11.85,s*5.85],[x,11.85,s*6.3],.16,rail);
      rod([x,11.85,s*6.3],[x,10.45,s*6.3],.045,coal);
    }
    part(ball,[34,10.44,s*6.25],[3.35,.94,1.08],0xce602d);
    part(ball,[33.3,10.9,s*6.28],[1.62,.74,.84],0x994127);
    box(33.3,11.15,s*7.04,1.42,.36,.07,coal);
    const z=s*searchlightMount[2];
    rod([23,17.2,z],[23,19,z],.24,steel);
    rod([23.65,19,z],[22.55,19,z],.49,coal);
    rod([22.55,19,z],[22.48,19,z],.41,0xfff6da);
    box(19,17.45,s*5.74,.38,.39,.36,s>0?0xff4326:0x43ffaa);
    for(let i=0;i<5;i++) box(36,8.24+i*.19,s*5.94,3.2,.12,.12,coal);
    rod([24,22,0],[27,17.2,s*5],.04,coal);
  }
  // Aft mooring station. Wrapped cable drums feed the two stern fairleads.
  for(const s of [-1,1]) {
    box(41,7.08,s*2.2,2.6,.38,2.7,coal);
    rod([41,7.95,s*1.1],[41,7.95,s*3.25],.63,steel);
    for(const z of [1.1,2.64,3.25]) rod([41,7.95,s*z],[41,7.95,s*(z+.11)],.86,oxide);
    for(let j=0;j<8;j++) rod([41,7.95,s*(1.25+j*.17)],[41,7.95,s*(1.36+j*.17)],.665,0x49433c);
    rod([41,8.58,s*2],[46.5,7.4,s*2],.065,0x87796b);
    box(46.5,7.39,s*2,1,.67,1.1,coal);
    box(46.5,7.74,s*2,1.14,.11,1.24,steel);
    // Companionway up to the boat deck.
    for(let j=0;j<10;j++) box(41.4-j*.29,7.03+j*.25,s*4.9,.33,.1,1.1,rail);
    for(const z of [4.4,5.4]){
      rod([41.5,6.83,s*z],[38.5,9.24,s*z],.095,steel);
      rod([41.5,7.89,s*z],[38.5,10.3,s*z],.05,rail);
      for(let j=0;j<=3;j++) rod([41.5-j,6.83+j*.8,s*z],[41.5-j,7.89+j*.8,s*z],.05,rail);
    }
  }
  rod([46,7,0],[46,12,0],.09,rail);
  part(ball,[46,12,0],[.17,.18,.17],0xffdfbb);
  // Funnel with smoke-blackened cap, twin uptakes, radar and aerials.
  for(const [y,h,c] of [[11.3,4,oxide],[13.6,.6,ivory],[14.45,1.1,coal]])
    box(35.5,y,0,4.4,h,3.8,c);
  for(const z of [-.83,.83]) rod([36,15,z],[36,15.76,z],.64,coal);
  rod([24,17,0],[24,25,0],.17,rail);
  for(const y of [20.6,22.8]) {
    box(24,y,0,.27,.18,5.5,rail);
    for(const z of [-2.6,2.6]) rod([24,y,z],[24,y+1.26,z],.045,rail);
  }
  part(ball,[26,18.06,0],[.86,1,.86],ivory);
  part(ball,[24,25,0],[.22,.24,.22],0xffdfbb);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const ship = new T.Mesh(geometry,new T.ShaderMaterial({
    side:T.DoubleSide, vertexColors:true, uniforms:{paint:{value:shellPaint()}},
    vertexShader:`varying float range; varying vec3 shade,local; varying vec2 st;
      void main(){range=length(modelViewMatrix[3].xyz); shade=color; local=position; st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D paint; varying float range; varying vec3 shade,local; varying vec2 st;
      void main(){
        vec3 c=shade;
        if(st.x>=0.) c*=texture2D(paint,st).rgb;
        // Salt trails under the gallery overhangs, fixed to the steel.
        vec2 panel=vec2(local.x+local.z,local.y);
        float streak=fract(52.982*fract(dot(floor(panel*vec2(8.,.55)),vec2(.06711,.00584))));
        float lip=mod(local.y-6.6,2.65);
        float ao=smoothstep(1.85,2.44,lip)*(1.-smoothstep(2.44,2.54,lip));
        if(local.y>6.6 && local.y<17.1 && local.x>18. && local.x<39.)
          c*=1.-.41*ao-.095*streak;
        c*=vec3(.86,.94,1.)*(.74+.26*smoothstep(1.,9.,local.y));
        gl_FragColor=vec4(mix(c,vec3(.145,.18,.236),smoothstep(55.,1050.,range)*.62),1.);
      }`
  }));
  ship.name='Superior Watch';
  return ship;
}

// Plane stays at lake level. Churn drifts aft in hull space, breaking up
// outside the pressure wave and dissipating once the captain stops.
export function lakerWash() {
  const geometry = new T.PlaneGeometry(158,82).rotateX(-Math.PI/2).translate(26,1.3,0);
  return new T.Mesh(geometry,new T.ShaderMaterial({
    transparent:true, depthWrite:false, uniforms:{time:{value:0},power:{value:0}},
    vertexShader:`varying vec2 p;
      void main(){p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p; uniform float time,power;
      float hash(vec2 a){
        vec3 q=fract(a.xyx*.1031); q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 a){
        vec2 i=floor(a), f=fract(a); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        float x=p.x+49., z=abs(p.y);
        vec2 adv=p-vec2(time*2.6,0.);
        float ripple=noise(adv*vec2(.63,1.4))*.58+noise(adv*2.9)*.28+noise(adv*6.)*.14;
        float rail=7.2*(1.-exp(-.15*max(0.,x)));
        float crest=z-rail-.19*x+2.*(ripple-.5);
        float bow=exp(-abs(crest)/(1.+max(x,0.)*.047))*exp(-.035*x);
        float churn=exp(-abs(z-rail)*.84)*(1.-smoothstep(55.,105.,x))*.52;
        float prop=smoothstep(89.,99.,x)*(1.-smoothstep(99.,152.,x));
        prop*=1.-smoothstep(1.,7.+.19*max(0.,x-95.),z+3.*(ripple-.5));
        float foam=(bow+churn+prop)*smoothstep(-1.,3.,x)*smoothstep(.27,.85,ripple);
        gl_FragColor=vec4(.45,.57,.65,min(.83,foam)*power);
      }`
  }));
}
