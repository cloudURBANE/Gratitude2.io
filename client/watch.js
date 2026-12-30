import { kit, play } from './audio.js';
import { stations, stationAt } from '../shared/watch.js';

const steps = [
  ['Mail wall'], ['Apartment 1411','His radio is still on. Take the stairs by the elevator to floor 14'],
  ['Lower steam mains','Two valves in the south tunnel'],
  ['Lockdown','Robots in the tower · Take the stairs'],
  ['Roof aerial','Emergency power restored'], ['Captain’s salute','One long blast, two short'],
  ['Listen'], ['Hold the light','Guide the ship through the canal'],
  ['Garage drop','Take the elevator on 14'], ['Dock open','Run through the shutter or close it'],
  ['Overwatch','Faster movement and reloads'], ['Watch completed']
];
export function status(w) {
  const s=w.stage;
  if(s===7) return (w.lit?'Beacon ':'Paused ')+Math.floor(w.hold)+'/60';
  if(s===9) return 'Exit '+Math.ceil(w.timer)+'s';
  if(s===2) return w.valves?'1 valve left':'Steam valves';
  return steps[s][0];
}
export function prompt(p,w,r) {
  const i=stationAt(p,w);
  if(i>=0 && (i!==9 || !r.t && r.end)) return { label:i===1&&w.stage>1?'Listen to the radio':stations[i][3], msg:['u','watch',i], note:i===6?'Close for Overwatch':i===0?'The Last Watch':'' };
}
// The set answers whoever stands at it with what the watch needs next.
export function radio(w,banner) {
  banner(...steps[w.stage]); const k=kit(); if(k) k.hiss(k.ac.currentTime,.9,.3,'bandpass',2600,900);
}
export function signal(s,banner) {
  if(s!==6 && steps[s]) banner(...steps[s]);
  const k=kit(); if(!k) return;
  const {tone,hiss}=k,t=k.ac.currentTime;
  const horn=(a,d,f)=>{
    for(const m of [1,2,3,5]) tone(t+a,d,.32/m,'sine',f*m,f*m*.985,.12);
    hiss(t+a,d,.09,'bandpass',480,210,1,.08);
  };
  if(s===2){
    hiss(t,1.1,.45,'bandpass',4200,530);
    tone(t+1.1,.08,.65,'triangle',350,42);
  } else if(s===6){
    horn(0,1.6,186); horn(1.95,.45,186); horn(2.75,.45,186);
  } else if(s===7) horn(0,4.8,63);
  else if(s===3 || s===10) play('boom');
  else if(s===8 || s===9 || s===12) hiss(t,1.7,.42,'bandpass',3600,270);
  else play(s===11?'clear':'click');
}
