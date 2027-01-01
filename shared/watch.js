import { relays, defending } from "./undertow.js";
import { facing } from "./city-watch.js";
import { tickCity } from './city-watch.js';
// The Last Watch. Only Zenith installs these rules. Both sides use the same
// landing coordinates and interaction radii. The match owns every transition.
export const stations = [
  [-6.7,0,2.98,'Open box 1411'],
  [21.23,36.2,-5.55,'Tune the radio'],
  [3.55,-8.4,7.65,'Open west valve'],
  [5.55,-8.4,7.65,'Open east valve'],
  [6.45,39.2,2,'Crank the aerial'],
  [6.45,39.2,2,'Sound the salute'],
  [9.8,-4,8.1,'Keep the watch'],
  [3,0,0,'Stairs to 14'],
  [3,36.2,0,'Stairs to lobby'],
  [-1.5,36.2,2.75,'Drop to garage'],
  [10.6,39.2,4.6,'Beacon'],
  [-13,-4,-8.1,'Boiler Room power breaker'],
  [-1.5,0,2.75,'Elevator A'],
  [-1.5,36.2,2.75,'Elevator A · Lobby']
];
export const initial = () => ({ stage:0, valves:0, hold:0, timer:0, elapsed:0, lit:false, radioAt:0, radioSeq:0, echoes:0, extractionOpen:false, garageHold:0, seal:false, multiplier:1, breakerAt:-1, powered:false });
export const extractionGate = { x:12, y:-4, z:10.8, halfWidth:2 };
export const nearStation = (p,i,r=2) => {
  const [x,y,z]=stations[i];
  return Math.abs(p.y-y)<1.5 && Math.hypot(p.x-x,p.z-z)<r;
};
export function available(w,i) {
  const s=w.stage;
  if(i>=11) return false;
  if(i===7 || i===8) return s===3;
  if(i===1) return s>=1 && s<11;      // once tuned the set stays on: everyone in the party can walk up and hear it
  if(i===9) return s===8 || s===9;
  if(i===2 || i===3) return s===2 && !(w.valves & (1 << (i-2)));
  return (i===6 && s===9) || (i===s && [0,4,5].includes(s));
}
export function stationAt(p,w) {
  return stations.findIndex((_,i)=>available(w,i) && nearStation(p,i,i===9?1.17:i===6?1.3:i===2||i===3?1.85:2));
}
// Where the party has to go now, for a player at height y: the place itself, or the stair sign that leads to it.
export function goal(w,y) {
  if(w.stage===1 && y<30) return [w.powered?12:11];
  const s=w.stage, at=[[0],[1],[2,3],[],[4],[5],[],[10],[9],[6]][s]||[];
  return at.filter(i=>s!==2 || available(w,i)).map(i=>Math.abs(stations[i][1]-y)<3 ? i : y>30 && y<38.5 && stations[i][1]<30 ? w.stage===3?8:13 : y>-2 && y<3 && stations[i][1]>30 ? w.stage===3?7:12 : -1).filter((i,n,a)=>i>=0 && a.indexOf(i)===n);
}
function stage(g,s,t=0) {
  g.watch.stage=s; g.watch.timer=t; g.flowT=0;
  g.ev('watch',s,g.watch.elapsed);
}
const garage=1<<6;
function stay(g,p) {
  // Keep both ordinary exits open, including for players already outside.
  g.open |= garage | 1<<7 | 1<<2;
  g.watch.extractionOpen=false; g.watch.multiplier=1.5;
  // STAY rewards the whole living party, including a teammate outside.
  for(const q of g.live()){
    g.power(q,0);
    for(const gun of q.guns) if(!gun.up){ gun.up=1; g.ev('F',q.id,gun.g); }
    for(const perk of [1,2]) if(!(q.perks >> perk & 1)){ q.perks |= 1<<perk; g.ev('S',q.id,perk); }
  }
  stage(g,10);
}
function surge(g,k,n) {
  if(g.phase==='wait') g.startWave();
  g.queue.unshift(...Array(n).fill(k));
  g.spawnT=0;
}
export function useWatch(g,p,i) {
  const w=g.watch;
  if(p.away || g.phase==='over' || stationAt(p,w)!==i) return;
  if(i===7 || i===8 || i===9){
    if(i===9){
      const car=g.rides[0];
      if(car.t || !car.end) return;
      car.express=true;
      g.depart(0,p.id);
      return;
    }
    const [x,y,z]=stations[15-i];
    Object.assign(p,{x,y,z,safe:2});
    g.ev('landing',p.id,x,y,z);
    return;
  }
  if(i===0){ stage(g,1); }
  if(i===1){ if(w.radioSeq && w.elapsed-w.radioAt<3) return; const first=w.stage===1; if(first) stage(g,2); w.radioAt=w.elapsed; w.radioSeq=(w.radioSeq||0)+1; g.ev('radio',p.id,first?1:0,w.radioAt,w.radioSeq,w.stage); }
  if(i===2 || i===3){
    w.valves |= 1<<(i-2); g.ev('vent',i);
    if(w.valves!==3) return;
    // Release both basement stairs, the roof stairs and lift power.
    g.open |= 0x3f | 1<<8 | 1<<11 | 1<<12;
    w.breakerAt=w.elapsed; stage(g,3);
    surge(g,'bot',6*g.crowd());
  }
  if(i===4) stage(g,5);
  if(i===5) stage(g,6,6.2);
  if(i===6) stay(g,p);
}
// Ride the existing car through its normal closed-door cycle. The garage has
// no third shaft, so transfer everyone on board at the final landing.
export function garageLanding(g,aboard) {
  for(const p of g.players.values()){
    if(!aboard(0,p,0) && !aboard(0,p,36.2)) continue;
    const x=12+(p.x+1.5)*.65, y=-4, z=5.8+(p.z-2.75)*.55;
    Object.assign(p,{x,y,z,safe:2});
    g.ev('landing',p.id,x,y,z);
  }
}
export function lastBot(g,e) {
  if(g.watch.stage!==3 || e.k!=='bot' || g.queue.includes('bot') || g.enemies.some(q=>q.k==='bot')) return false;
  stage(g,4);
  g.drop(e.x,e.z,'ammo',true,e.y+.6);
  return true;
}
export function tickWatch(g,dt) {
  const w=g.watch, players=g.live();
  if(!players.length) return;
  tickCity(g,players,dt,surge);
  if(w.relay===3 && g.phase!=="over" && players.some(defending)){
    w.transmit+=dt;
    if(w.transmit>=18-1e-6){
      w.relay=4;
      for(const p of players)g.earn(p,1250);
      g.double=Math.max(g.double,30);
    }
  }
  w.elapsed+=dt; w.powered=!!(g.open>>12&1);
  if(w.stage===6 && (w.timer-=dt)<=0){
    stage(g,7);
    surge(g,'teacher',40+12*g.crowd());
  } else if(w.stage===7){
    w.lit=players.some(p=>nearStation(p,10,3.6));
    if(w.lit) w.hold=Math.min(60,w.hold+dt);
    if(w.hold>=60-1e-6){
      w.hold=60; stage(g,8);
      if(!g.rides[0].end && !g.rides[0].t) g.depart(0,0);
    }
  } else if(w.stage===8 && players.some(p=>p.y< -3 && p.y> -5 && p.x>2 && p.x<22 && Math.abs(p.z)<8.4)){
    g.open |= garage; w.extractionOpen=false; w.garageHold=0;
    stage(g,9,45); surge(g,'teacher',8+4*g.crowd());
  } else if(w.stage===9){
    // A distinct evac gate arms after the garage push; ordinary doors stay open.
    w.garageHold=Math.min(8,(w.garageHold||0)+dt); w.extractionOpen=w.garageHold>=8-1e-6;
    // Require an outward crossing. A teammate already in the lot can't end the game.
    const gate = extractionGate;
    for(const p of players){
      const inLane = Math.abs(p.x-gate.x)<gate.halfWidth && Math.abs(p.y-gate.y)<1.5;
      if(w.extractionOpen && p.cross && inLane && p.z>gate.z && p.z<gate.z+2){
        w.seal=true; for(const q of players) q.gatewaySeal=true; w.extractionOpen=false; stage(g,11); g.phase='over'; g.timer=16; return;
      }
      p.cross=w.extractionOpen && inLane && p.z<=gate.z && p.z>gate.z-6;
    }
    if((w.timer-=dt)<=0) stay(g,players[0]);
  }
}

// Keep the hull clear of the stair head and the taller lift machinery even
// during a dive. The outer freeway is scenery beyond the playable apron.
export function protectFlight(e,size,dt) {
  const pad = size*1.55;
  const above=(x0,x1,z0,z1)=>e.x>x0-pad && e.x<x1+pad && e.z>z0-pad && e.z<z1+pad;
  const roof=above(-6.2,6.2,1.35,8.2)?45.2:above(19,22,1,8.5)?42.2:above(-22,22,-8.5,8.5)?40.4:0;
  if (roof && e.y<roof+pad) { e.y=roof+pad; e.vy=Math.max(0,e.vy); }
  if (Math.abs(e.x)>31 || Math.abs(e.z)>30) {
    e.stalled=Math.hypot(e.vx,e.vz)<.6?(e.stalled||0)+dt:0;
    if(e.stalled>.75) {
      e.yaw=Math.atan2(e.x,e.z); e.mode='orbit'; e.t=1.5;
      e.vx=-Math.sin(e.yaw)*5; e.vz=-Math.cos(e.yaw)*5; e.vy=5;
      e.stalled=0;
    }
  } else e.stalled=0;
}

export function relay(g,p,i){
  const w=g.watch,q=relays[i];
  if(!q || i!==(w.relay||0) || !g.zoneOpen(5) || p.down || p.away ||
    g.phase==='over' || !facing(p,q,g.mask))return;
  w.relay=i+1;
  if(i===2){
    w.transmit=0;
    surge(g,'teacher',6*g.crowd());
  }
}
