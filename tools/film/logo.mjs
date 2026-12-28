// The title for the film, from the same letters the menu draws: node logo.mjs > logo.json (x right, y down, in the menu's units)
import { word } from '../../client/letters.js';
const TAIL = '-14 111 520 111 536 102 566 102 556 119 520 124 380 125 372 134 364 125 250 125 242 133 235 124 120 123 112 131 105 123 18 121 26 136 -40 113 30 96';
const rings = s => s.split('Z').filter(Boolean).map(r => r.replace('M', '').split('L').map(p => p.trim().split(' ').map(Number)));
const mega = word('MEGA', { d: 7 }), drag = word('DRAGONS', { d: 7, extra: TAIL }), nin = word('NINJAS', { d: 6 }), vs = word('VS', { d: 6 }), k = 610 / drag.w;
const blade = (x, s) => [[[x, 74], [x + 54 * s, 70], [x + 64 * s, 76], [x + 54 * s, 80]]];
const at = (w, x, y, s) => rings(w.rim).map(r => r.map(([a, b]) => [+(a * s + x).toFixed(2), +(b * s + y).toFixed(2)]));
console.log(JSON.stringify({ ninjas: at(nin, 6, 5, .555), vs: [...at(vs, 75, 65, .42), ...blade(66, -1), ...blade(155, 1)], mega: at(mega, 611 - mega.w, 0, 1), dragons: at(drag, 0, 113, k), eye: [(word('DRAG').w + 9 + 38.5) * k, 113 + 50 * k, k] }));
