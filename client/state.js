// Shared by the client modules: options, the local player, the gun in hand.
import { GUNS, GUN, magOf, reserveOf } from '../shared/guns.js';
import { SPAWN } from '../shared/world.js';
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('nvd.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('nvd.' + k, JSON.stringify(v)); } catch {} } };
export const opt = Object.assign({ sens: 1, assist: true, auto: false, sound: true, invert: false, gfx: 'auto', easy: false, size: 1, lefty: false, fire2: false, help: 1, lock: true, preset: '', pads: {} }, store.get('opt', {}));
export const saveOpt = () => store.set('opt', opt);
export const me = { id: 0, x: SPAWN.x, y: SPAWN.y || 0, z: SPAWN.z, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, air: false, jumps: 0, coyote: 0, buffer: 0, run: 0, slow: 0, hp: 100, maxHp: 100, down: 0, rev: 0, bob: 0, sway: 0, pace: 1, land: 0, lean: 0, sprint: false, color: 0, speed: 0, eyeOff: 0, fall: 0, pts: 500, perks: 0, death: 0, turret: false, lives: 2, open: 0, mask: 0, boards: '55555' };
export const gun = { slots: [GUN.pistol], up: {}, at: 0, want: -1, ammo: {}, next: 0, reload: 0, swap: 0, ads: 0, kick: 0, kickV: 0, twist: 0, run: 0, shots: 0, flash: 0, bolt: 9, snap: 0, bloom: 0, swayX: 0, swayY: 0, stage: 0, spin: 0, blade: 0, bladeHit: false, knife: false, sprintOut: 0 };      // knife: the katana is in hand instead of a gun
export const rec = { p: 0, y: 0, gp: 0, gy: 0 };       // camera recoil and the point it chases
export const look = { dx: 0, dy: 0 };
export const fx = { shake: 0 };
export const SAVE = __ZENITH__ ? 'solo3' : __SCHOOL__ ? 'solo2' : 'solo';      // each map keeps its own unfinished match
export const has = i => (me.perks >> i & 1) === 1;
export const fill = g => { gun.ammo[g] = { mag: magOf(g, gun.up[g]), res: reserveOf(g, gun.up[g]) }; };
fill(GUN.pistol);
// What is in your hands right now: the turret, a Death Machine, or a slot.
const INF = { mag: Infinity, res: Infinity };
export function held() {
  if (me.turret) return { g: GUN.minigun, def: GUNS[GUN.minigun], code: 101, up: 0, ammo: INF, special: 'Tower Turret' };
  if (me.death > 0) return { g: GUN.minigun, def: GUNS[GUN.minigun], code: GUN.minigun, up: 0, ammo: INF, special: 'Death Machine' };
  const g = gun.slots[gun.at] ?? GUN.pistol; if (!gun.ammo[g]) fill(g); return { g, def: GUNS[g], code: g, up: gun.up[g] || 0, ammo: gun.ammo[g] };
}
export const KNIFE = 9, armed = h => gun.knife && !h.special;      // the katana fills the second slot until a second gun is bought
