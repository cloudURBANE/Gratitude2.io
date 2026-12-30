// Gateway Tower after recladding. Superior Street elevation from Bob King's
// photo in the Duluth News Tribune, "After months of work, renovated Gateway
// Tower unveiled in full". The playable top floor keeps its actual openings.
// Like the stage, these thin parts take their lighting from the air grid.
export function facade(mesh) {
  const blue = [.52, .91, 1.23], white = [1.24, 1.28, 1.31], grey = [.63, .71, .81], frame = [.28, .29, .31];
  const scale = (c, k) => c.map(v => v * k);
  // Local u increases to the viewer's right. d measures out from the wall.
  function elevation(x, z, nx, nz) {
    return (u, y, w, h, d, color, layer = 12, flag = 0, uv) => {
      const start = mesh.v.length;
      for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const a = u + i * w, b = y + j * h;
        const tex = uv ? [uv[i * 2], uv[1 + j * 2]] : [a / 2.4, b / 2.4];
        mesh.vert([x + a * nz + d * nx, b, z - a * nx + d * nz], [nx, 0, nz], tex, color, layer, { flag });
      }
      mesh.tri(start, start + 1, start + 2);
      mesh.tri(start, start + 2, start + 3);
    };
  }
  function box(x, y, z, w, h, d, c) {
    mesh.box(w, h, d, 22, c, [x, y, z], [0, 0, 0], { tile: 2 });
  }

  let seed = 581;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function window(face, u, y, width, split) {
    const lit = random() < .18, warm = random() < .75;
    const light = scale(warm ? [.76, .54, .31] : [.39, .52, .59], .55 + random() * .45);
    const glass = scale([.145, .21, .27], .6 + random() * .8);
    face(u - .075, y - .075, width + .15, 1.49, .042, frame, 22);
    face(u, y, width, 1.34, .053, lit ? light : glass, lit ? 0 : 11, lit ? 3 : 1);
    if (random() < .46) {
      const drop = .16 + random() * .98;
      face(u, y + 1.34 - drop, width, drop, .065, lit ? scale(light, .49) : scale(grey, .68), 12, lit ? 3 : 0);
    }
    if (split) face(u + width * .66, y, .07, 1.34, .078, frame, 22);
  }

  // Irregular narrow strips of two finishes. More white near the ground,
  // almost solid blue at the crown. Course joints are dark metal flashings.
  function wing(x, z, dir, width, bays) {
    const face = elevation(x, z, 0, dir);
    for (let row = 0; row < 11; row++) {
      const y = 4.2 + row * 2.88;
      for (let i = 0; i < 40; i++) {
        const color = ((i * 17 + row * 3) % 40 < 12 + row * 2.4) ? blue : white;
        face(i * width / 40, y, width / 40, 2.88, .02, scale(color, .95 + random() * .07));
      }
      const step = width / bays;
      for (let i = 0; i < bays; i++) {
        const w = i % 2 ? step * .29 : step * .52;
        window(face, (i + .5) * step - w / 2, y + 1.23, w, !(i % 2));
      }
      box(x + dir * width / 2, y, z + dir * .05, width, .21, .21, frame);
    }
    box(x + dir * width / 2, 35.9, z + dir * .05, width, .21, .21, frame);
    // Carry the blue across the parapet and between the real windows.
    const openings = dir === -1 ? [19, 14.2, 8, 3.2, -3.2, -8, -14.2, -19] : [-19, -14.2, -8.6, 5.2, 8.6, 14.2];
    let edge = 0;
    for (const center of openings) {
      const u = (center - x) * dir, r = center === 5.2 ? .8 : 1.3;
      if (u - r < 0 || u + r > width) continue;
      face(edge, 36, u - r - edge, 2.6, .02, blue);
      edge = u + r;
    }
    if (edge < width) face(edge, 36, width - edge, 2.6, .02, blue);
    face(0, 36, width, .93, .028, blue);
    face(0, 38.6, width, 1.7, .02, blue);
  }
  wing(21.25, -8.5, -1, 19.4, 6);
  wing(-5.65, -11.7, -1, 15.75, 6);
  wing(-21.25, 8.5, 1, 42.5, 12);

  const core = elevation(0, -11.7, 0, -1), link = elevation(1.85, -8.5, 0, -1);
  const end = elevation(22, -8.5, 0, -1), west = elevation(-21.4, -11.7, 0, -1);
  for (let row = 0; row < 12; row++) {
    const y = 4.2 + row * 2.88, h = row === 11 ? 4.42 : 2.88;
    for (const [face, width] of [[core, 5.65], [end, .75], [west, .6]]) {
      face(0, y, width, .045, .024, frame);
      if (row === 11 && face === core) {
        // Window of the occupied corner apartment.
        face(0, y + .045, 1.9, h - .045, .024, grey, 2);
        face(4.5, y + .045, 1.15, h - .045, .024, grey, 2);
        face(1.9, y + .045, 2.6, .98, .024, grey, 2);
        face(1.9, 38.6, 2.6, 1.7, .024, grey, 2);
      } else face(0, y + .045, width, h - .045, .024, grey, 2);
    }
    link(0, y, 1.85, h, .022, scale(blue, .85));
    if (row < 11) window(link, .12, y + 1.23, 1.61, true);
    for (const side of [-1, 1]) {
      const wall = elevation(side * 22, side === 1 ? 8.5 : -11.7, side, 0);
      const depth = side === 1 ? 17 : 20.2;
      wall(0, y, depth, .046, .024, frame);
      if (row === 11 && side < 0) {
        wall(0, y + .046, 10.95, h - .046, .024, grey, 2);
        wall(12.45, y + .046, depth - 12.45, h - .046, .024, grey, 2);
        wall(10.95, y + .046, 1.5, .98, .024, grey, 2);
        wall(10.95, 38.6, 1.5, 1.7, .024, grey, 2);
      } else if (row === 11) {
        // The swing stage reaches the gap in the east parapet, z -5.7 to -3.3.
        wall(0, y + .046, depth, 38.9 - y - .046, .024, grey, 2);
        wall(0, 38.9, 11.8, 1.4, .024, grey, 2);
        wall(14.2, 38.9, 2.8, 1.4, .024, grey, 2);
      } else wall(0, y + .046, depth, h - .046, .024, grey, 2);
    }
  }
  // Use the same nameplate as the lobby directory, from the sign atlas.
  core(.43, 5.67, 4.79, .61, .057, [.97, .97, .94], 31, 3, [98, 498, 217, 510].map(v => v / 512));
  box(-11, 4.12, -11.72, 22, .28, .35, frame);
  box(11, 4.12, -8.55, 22, .28, .35, frame);

  // The ground floor sits behind the overhang. Leave all six board slots clear.
  for (const x of [-18,-11,-4.6,6.4,12.4,17.6]) {
    for(const s of [-1,1]) box(x+s*1.04,1.58,-8.57,.12,3.14,.17,frame);
    box(x,3.15,-8.59,2.2,.12,.22,frame);
    box(x,2.48,-8.6,2.16,.08,.17,frame);
    box(x,2.8,-8.61,.06,.57,.13,frame);
  }
  for(const x of [-.43,2.43]) box(x,1.54,-8.62,.22,3.09,.27,frame);
  box(1,2.98,-8.65,3.15,.4,.31,frame);
  // Expansion joints divide the exposed podium into precast sections.
  for(const x of [-21,-15,-8,-2,4,9,15,20])
    box(x,1.94,-8.54,.086,3.88,.12,grey);
  for(const x of [-11.3,12.3]) box(x,.23,-8.56,20,.45,.15,grey);
}
