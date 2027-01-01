// The end of a night watch in words, where a teammate marker goes, and where the use button fits.
export function debrief(w,round,best) {
  const stage=w?.stage||0, seconds=Math.floor(w?.elapsed||0);
  const time=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  const steps=[0,0,1,1,2,2,2,3,4,4,5,5][stage];
  return {
    title:w?.cityDone?'SUPERIOR STREET CLEARED':stage===11?'WATCH COMPLETED':stage===10?'WATCH OVERRUN':'FALLEN IN THE TOWER',
    outcome:w?.cityDone?'Escaped via patio':stage===11?'Escaped via Garage':stage===10?'Kept the Watch':'Fallen',
    record:'Round '+round+' · '+time+' · Best on this device: Round '+best,
    quest: w?.cityDone?'Library and Incline Station · 6/6 steps':'The Last Watch · '+steps+'/5 steps',
    next: w?.seal ? 'Act I Gateway Seal earned · Act II: Duluth Public Library · Act III: Incline Station Bowling Arena' : ''
  };
}
export function marker(distance,blocked,x,y,behind) {
  const edge=blocked||behind||Math.abs(x)>.9||Math.abs(y)>.84;
  if (behind) { x=-x;y=-y; }
  if (Math.abs(x)+Math.abs(y)<.01) x=.01;
  const k=Math.max(Math.abs(x)/.9,Math.abs(y)/.79);
  return {edge,x:x/k,y:y/k,opacity:Math.max(.36,1-distance/68),size:Math.min(.93,.34+distance*.029)};
}
export function promptBand(w,h,bottom,controls,lefty) {
  const height=h>w&&w<600?(h<600?42:48):h<330?42:Math.max(48,Math.min(58,Math.round(.135*h)));
  const gap=h>w?3:10, center=w/2, direction=lefty?-1:1;
  let best=null;
  for(let bottomY=h-bottom-height*.5-10;bottomY>=h*.5+height*.5+14;bottomY-=4) {
    let lo=8,hi=w-8;
    for(const c of controls){
      if(Math.abs(c.y-bottomY)>c.r+height/2+gap) continue;
      if(c.x<center) lo=Math.max(lo,c.x+(c.half||c.r)+gap);
      else hi=Math.min(hi,c.x-(c.half||c.r)-gap);
    }
    const width=Math.min(258,hi-lo), x=Math.min(hi-width/2,Math.max(lo+width/2,center));
    const score=width-2*Math.abs(x-center)-.65*Math.abs(bottomY-h*.71);
    if(!best||score>best.score) best={x,y:bottomY,height,width,score};
  }
  return best&&best.width>=130?best:{x:center-direction*w*.05,y:h*.65,width:Math.min(190,w*.48),height};
}
