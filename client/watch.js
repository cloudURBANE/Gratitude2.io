import { kit, play } from './audio.js';
import { stations, stationAt } from '../shared/watch.js';
import { stops, availableCity } from '../shared/city-watch.js';

const steps = [
  ['Mail wall'], ['Apartment 1411','Torn Shinobi tag: Floor 14. Power Elevator A at the Boiler Room breaker, then ride to Floor 14'],
  ['Lower steam mains','Two valves in the south tunnel'],
  ['Boiler Room lockdown','Emergency Fire Stairs unlocked · Elevator A offline'],
  ['Roof aerial','Emergency power restored'], ['Captain’s / Master Salute','One long blast, two short · Await the freighter reply'],
  ['Listen'], ['Hold the light','Guide the ship through the canal'],
  ['Garage drop','Take the elevator on 14'], ['Garage Extraction Gate / Evac Beacon','EXFIL: push into the lot · STAY: keep the watch'],
  ['STAY · Overwatch','Max Ammo · Forge and Perk boost · 1.5× points'], ['Act I · Gateway Seal','Act II: Duluth Public Library · Act III: Incline Station Bowling Arena']
];
export function status(w) {
  const stop=stops[w.city];
  if(stop && availableCity(w))return stop.label+(stop.duration?' '+Math.ceil(stop.duration-w.cityHold)+'s':'');
  const s=w.stage;
  if(s===7) return (w.lit?'Beacon ':'Paused ')+Math.floor(w.hold)+'/60';
  if(s===9) return w.extractionOpen?'EXFIL '+Math.ceil(w.timer)+'s':'Garage push '+Math.ceil(8-(w.garageHold||0))+'s';
  if(s===2) return w.valves?'1 valve left':'Steam valves';
  return steps[s][0];
}
export function prompt(p,w,r) {
  const i=stationAt(p,w);
  if(i>=0 && (i!==9 || !r.t && r.end)) return { label:i===7||i===8?'Emergency Fire Stairs':i===1&&w.stage>1?'Listen to the radio':stations[i][3], msg:['u','watch',i], note:i===6?'STAY · Max Ammo + Forge / Perk boost':i===0?'The Last Watch':'' };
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
  } else if(s===7){ horn(0,3.2,63); horn(3.65,.65,63); horn(4.7,.65,63); }
  else if(s===3 || s===10) play('boom');
  else if(s===8 || s===9 || s===12) hiss(t,1.7,.42,'bandpass',3600,270);
  else play(s===11?'clear':'click');
}
