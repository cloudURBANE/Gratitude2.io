// Original in-world printing. One sheet for all boards and wayfinding.
import * as T from 'three';
export function printShop(){
  const c=document.createElement('canvas'); c.width=c.height=1024;
  const g=c.getContext('2d'), tex=new T.CanvasTexture(c), keys=new Map();
  const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
  const type=(s,x,y,font,color,width)=>{g.fillStyle=color;g.font=font;g.textAlign='center';g.fillText(s,x,y,width);};
  function title(s,bg='#172935',fg='#ffeecf'){
    if(keys.has(s))return keys.get(s);
    const i=keys.size,x=i%4*256,y=256+Math.floor(i/4)*48;
    if(i>=64)throw Error('Full venue sign sheet');
    box(x,y,256,48,bg);box(x+8,y+39,240,2,fg);
    type(s,x+128,y+31,'bold 25px sans-serif',fg,232);
    const r=[x+2,y+2,252,44];keys.set(s,r);tex.needsUpdate=true;return r;
  }
  const sky=g.createLinearGradient(0,0,0,256);
  sky.addColorStop(0,'#124670');sky.addColorStop(.55,'#76b4cf');sky.addColorStop(1,'#203c55');
  box(0,0,1024,256,sky);
  for(let i=0;i<205;i++){
    const h=8+Math.sin(i*.32)*7+(i*67%23);
    box(i*5,181-h,6,h,'#415e74');box(i*5,204+(i*17)%49,3+i%11,1,'#a1d6df');
  }
  function line(x,y,u,v,w,color){g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();}
  for(const tone of ['#102638','#bdd6df']){
    const wt=tone==='#102638'?7:2;
    for(const x of [164,650]){
      for(let j=0;j<2;j++) line(x+j*34,32,x+j*34,191,wt,tone);
      for(let i=0;i<6;i++){const y=36+25*i;line(x,y,x+34,y+25,wt,tone);line(x+34,y,x,y+25,wt,tone);}
      line(x-6,32,x+40,32,wt,tone);
    }
    for(let i=0;i<14;i++){const x=198+i*32.3;line(x,53,x+32.3,70,wt,tone);line(x,70,x+32.3,53,wt,tone);}
    for(const y of [53,70,111])line(196,y,652,y,wt,tone);
  }
  box(284,155,575,27,'#e8e1ce');box(312,130,46,30,'#fbf1d7');box(799,105,13,54,'#222632');
  box(797,115,17,9,'#b32319');box(777,138,62,31,'#e9dac4');
  for(let i=0;i<8;i++)box(314+i*5,134,3,4,'#203744');
  for(let i=0;i<14;i++)box(370+i*28,149,25,9,'#954635');
  g.fillStyle='#b83228';g.beginPath();g.moveTo(251,154);g.lineTo(860,167);g.lineTo(830,204);g.lineTo(300,204);g.fill();
  line(289,196,837,196,5,'#582020');type('SUPERIOR WATCH',384,181,'bold 13px sans-serif','#ffedce',145);
  for(let i=0;i<64;i++)box(285+i*9,207+i*13%34,5+i%9,2,'#a85d55');
  tex.needsUpdate=true;
  return {tex,title};
}
