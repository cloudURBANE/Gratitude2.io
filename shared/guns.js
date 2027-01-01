// Every weapon in one table. The server reads damage, rate and price; phones read the feel.
// pay = share of landed shots that earn hit points: fast weak guns would farm them otherwise. cues = when a reload clicks, 0 to 1.
// rattle = how much each shot shakes the view. heave = how quickly a kick reaches the eye, less is heavier. keep: the forge leaves its magazine alone, two barrels hold two shells.
// hip/ads = cone half angle in radians. kick = [up, sideways] recoil per shot in radians.
const G = (id, name, o) => ({ id, name, head: 2, pellets: 1, auto: true, zoom: 0.72, move: 1, hip: 0.02, ads: 0.002, kick: [0.006, 0.003], range: 60, box: 0, adsT: 0.18, pay: 1, cues: [0.3, 0.66], ...o });
export const GUNS = [
  G('pistol', 'G19 Switch', { forged: 'Dragon Spitter', dmg: 19, gap: 0.055, mag: 33, reserve: 231, reload: 1.45, hip: 0.02, ads: 0.006, zoom: 0.76, kick: [0.0098, 0.0044], range: 28, move: 1.05, adsT: 0.13, pay: 0.5, cues: [0.12, 0.585, 0.795] }),
  G('ar', 'Talon AR', { forged: 'War Talon', dmg: 44, gap: 0.085, mag: 30, reserve: 240, reload: 1.9, price: 1200, box: 3, kick: [0.0062, 0.0026] }),
  G('sniper', 'Longfang', { forged: 'Wyrmfang', dmg: 620, head: 2.5, gap: 1.15, mag: 5, reserve: 50, reload: 2.7, price: 1500, box: 3, auto: false, hip: 0.055, ads: 0, zoom: 0.27, kick: [0.042, 0.006], range: 200, pierce: 3, move: 0.94, adsT: 0.25, scope: true, bolt: true }),
  G('shotgun', 'Dustmaker', { forged: 'Grave Dust', dmg: 42, head: 1.4, gap: 0.78, mag: 8, reserve: 56, reload: 2.4, price: 500, box: 2, auto: false, pellets: 8, hip: 0.062, ads: 0.045, zoom: 0.85, kick: [0.036, 0.008], range: 16, bolt: true }),
  G('minigun', 'Hailstorm', { forged: 'Iron Hail', dmg: 58, gap: 0.05, mag: 150, reserve: 450, reload: 4.2, box: 2, hip: 0.026, ads: 0.013, zoom: 0.85, kick: [0.0036, 0.0026], move: 0.72, spin: 0.45, adsT: 0.3 }),
  G('smg', 'Mamba', { forged: 'Black Mamba', dmg: 31, gap: 0.062, mag: 36, reserve: 252, reload: 1.6, price: 1000, box: 3, hip: 0.017, ads: 0.005, zoom: 0.78, kick: [0.0048, 0.0032], range: 30, move: 1.08, adsT: 0.14 }),
  G('lmg', 'Sandstorm', { forged: 'Scour', dmg: 50, gap: 0.098, mag: 90, reserve: 360, reload: 4, box: 3, hip: 0.03, kick: [0.0068, 0.0034], move: 0.86, adsT: 0.28 }),
  G('magnum', 'Ronin 50', { forged: 'Kensei 50', dmg: 210, head: 2.4, gap: 0.36, mag: 6, reserve: 60, reload: 2.2, box: 3, auto: false, hip: 0.014, kick: [0.03, 0.006], range: 80, pierce: 2, adsT: 0.16 }),
  G('crossbow', 'Dragonfly', { forged: 'Skylance', dmg: 420, head: 1.5, gap: 0.9, mag: 3, reserve: 36, reload: 2.5, box: 2, auto: false, hip: 0.012, ads: 0, zoom: 0.6, kick: [0.016, 0.002], blast: 3.4, blastDmg: 520, range: 120 }),
  G('storm', 'Storm Caller', { forged: 'Thunderhead', dmg: 950, head: 1, gap: 0.75, mag: 12, reserve: 60, reload: 3, box: 1, auto: false, hip: 0.01, ads: 0, kick: [0.024, 0.004], chain: 5, range: 60, wonder: true }),
  // New kinds go at the end: a gun is sent as its place in this list
  G('ppsh', 'PPSh-41', { forged: 'Iron Harvest', dmg: 30, gap: 0.06, mag: 71, reserve: 284, reload: 2.5, price: 1400, box: 3, hip: 0.024, ads: 0.0065, zoom: 0.78, kick: [0.0064, 0.0052], rattle: 0.13, range: 30, move: 1.03, adsT: 0.17, pay: 0.7, cues: [0.22, 0.62, 0.86] }),
  G('double', 'Voyageur', { keep: true, forged: 'Black Portage', dmg: 66, head: 1.4, gap: 0.26, mag: 2, reserve: 44, reload: 2.1, price: 900, box: 2, auto: false, pellets: 10, hip: 0.07, ads: 0.05, zoom: 0.85, kick: [0.052, 0.01], range: 14, cues: [0.14, 0.48, 0.84] }),
  G('garand', 'M1 Garand', { forged: 'Ironclad', dmg: 165, head: 2.3, gap: 0.19, mag: 8, reserve: 96, reload: 1.8, price: 1100, box: 3, auto: false, hip: 0.024, ads: 0.0008, zoom: 0.66, kick: [0.021, 0.0045], range: 110, pierce: 2, adsT: 0.2, cues: [0.2, 0.55, 0.82] }),
  G('ak', 'AKM', { forged: 'Red Winter', dmg: 64, gap: 0.1, mag: 30, reserve: 210, reload: 2.1, price: 1600, box: 3, hip: 0.024, ads: 0.0028, kick: [0.0122, 0.0046], heave: 17, range: 65, adsT: 0.2, cues: [0.2, 0.52, 0.84] }),
  G('gale', 'November Gale', { forged: 'White Squall', dmg: 2600, head: 1, gap: 1.1, mag: 2, reserve: 16, reload: 2.8, box: 1, auto: false, hip: 0.01, ads: 0, zoom: 0.85, kick: [0.05, 0.006], range: 15, cone: 0.52, wonder: true }),
  G('lodestone', 'Lodestone', { forged: 'Iron Range', dmg: 2400, head: 1, gap: 1.3, mag: 3, reserve: 18, reload: 3.1, box: 1, auto: false, hip: 0.008, ads: 0, zoom: 0.7, kick: [0.03, 0.004], range: 90, pull: 6.5, hold: 2.4, wonder: true }),
  G('scar', 'SCAR-L', { forged:'Superior SCAR', dmg:52, gap:.096, mag:30, reserve:210, reload:2.15, price:1800, box:3, hip:.023, ads:.0018, zoom:.68, kick:[.009,.0035], range:80, adsT:.2, cues:[.2,.55,.83] }),
];
export const GUN = Object.fromEntries(GUNS.map((g, i) => [g.id, i]));
export const FORGE = { dmg: 2.3, mag: 1.5, reserve: 1.4, cost: 5000 };      // the Dragon Forge upgrade
export const magOf = (g, up) => Math.round(GUNS[g].mag * (up && !GUNS[g].keep ? FORGE.mag : 1));
export const nameOf = (g, up) => up ? GUNS[g].forged : GUNS[g].name;
export const forgeNote = g => GUNS[g].keep ? 'Double damage, more shells' : 'Double damage, bigger magazine';
export const reserveOf = (g, up) => Math.round(GUNS[g].reserve * (up ? FORGE.reserve : 1));
export const BLADE = { dmg: 160, gap: 0.65, reach: 2.6 };
export const TURRET = { dmg: 75, gap: 0.045 };

export const PERKS = [
  { id: 'stone', name: 'Stone Skin', note: 'Take more than twice the damage', cost: 2500, color: 0xe0482e },
  { id: 'hands', name: 'Quick Hands', note: 'Reload in half the time', cost: 3000, color: 0x46c46a },
  { id: 'wind', name: 'Wind Step', note: 'Move faster, quicker into a run', cost: 2000, color: 0xf0b83a },
  { id: 'phoenix', name: 'Phoenix', note: 'Revive faster, extra self revive when solo', cost: 1500, solo: 500, color: 0x4aa8f0 },
];
export const POWER = [
  { id: 'ammo', name: 'Max Ammo', color: 0x58d06a }, { id: 'insta', name: 'Insta Kill', color: 0xff2e3e, time: 30 }, { id: 'double', name: 'Double Points', color: 0xf5c542, time: 30 },
  { id: 'nuke', name: 'Dragon Nuke', color: 0xff6a2e }, { id: 'death', name: 'Death Machine', color: 0x4fb8ff, time: 30 },
];
