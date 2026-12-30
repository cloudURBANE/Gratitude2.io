// How strong is this device? A guess from what a browser tells (Safari names no model, but its screens are known), then a short timed run of the real picture decides.
//   rich:  what a chip of the last years can draw: close-up textures, mirrored streets, full sharpness (iPhone 14 Pro and later, iPad Pro, most computers)
//   full:  the ordinary picture, from which a measured run may go up or down
const IPHONES = ['393x852', '430x932', '402x874', '440x956', '420x912'], IPADS = ['834x1194', '1024x1366', '834x1210', '1032x1376'];      // iPad Pro only: M4 and M5 have the last two to themselves
export const device = () => { const ua = navigator.userAgent, pad = /iPad/.test(ua) || /Mac/.test(ua) && navigator.maxTouchPoints > 0; return { w: Math.min(screen.width, screen.height), h: Math.max(screen.width, screen.height), dpr: window.devicePixelRatio || 1, coarse: matchMedia('(pointer: coarse)').matches, apple: pad || /iPhone/.test(ua), memory: navigator.deviceMemory || 0 }; };
export function guess(d) {
  if (d.apple) return IPHONES.includes(d.w + 'x' + d.h) || IPADS.includes(d.w + 'x' + d.h) ? 'rich' : 'full';
  return !d.coarse && !(d.memory && d.memory < 8) && d.w >= 700 ? 'rich' : 'full';      // Android phones say too little: they start in the middle and are measured
}
// Pixels drawn for one point of the screen, at most and to begin with. Old iPads have many pixels and few muscles
export function sharpness(d, rich) {
  const area = d.w * d.h, most = rich ? Math.min(d.dpr, d.coarse ? Math.min(2.5, Math.sqrt(4.4e6 / area)) : 2) : Math.min(d.dpr, 2, d.coarse ? Math.sqrt(2.6e6 / area) : 2);
  return { most, first: rich ? Math.min(most, d.coarse ? Math.max(1.35, Math.sqrt(1.5e6 / area)) : 1.5) : Math.min(most, 1.5, Math.max(1, Math.sqrt(1.1e6 / area))) };
}
// ms: what one frame of an empty street took. Enemies, guns, smoke and a warm phone come on top, so of the 16.7 ms there are only part may be spent here
export const judge = (rich, ms) => !(ms > 0) ? (rich ? 'rich' : 'full') : rich ? (ms < 9.5 ? 'rich' : 'full') : ms < 4.5 ? 'rich' : ms > 24 ? 'plain' : 'full';
