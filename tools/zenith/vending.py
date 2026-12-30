"""Three vending machines against the lobby's west wall, where the people who lived here bought a drink on the way up: a cola machine, a sports drink
machine that was pried open and is dead, and a water machine. The brands are made up. Two still hum on the building's battery and are islands of
light in a dark corridor. Lettering is drawn as strokes, so it needs no picture. The bake's lamps and the collider are here too; build() is called by lobby.py."""
from kit import *
X, ZS, W, D, H = -6.45, (5.06, 6.0, 6.94), .92, .8, 1.83          # game metres: middle of each machine, its width, depth and height
# strokes on a grid 4 wide, 6 tall
FONT = dict(A='00 04 26 44 40|02 42', B='00 06 36 45 44 33 03|33 42 41 30 00', C='45 36 16 05 01 10 30 41', D='00 06 26 44 42 20 00', E='46 06 00 40|03 33', G='45 36 16 05 01 10 30 41 43 23',
            I='10 30|20 26|16 36', K='00 06|46 02|13 40', L='06 00 40', N='00 06 40 46', O='10 01 05 16 36 45 41 30 10', P='00 06 36 45 44 33 03', R='00 06 36 45 44 33 03|23 40', S='45 36 16 05 04 13 33 42 41 30 10 01',
            T='06 46|26 20', V='06 20 46', W='06 10 23 30 46')
def quads(M, loops, m='glow'):
    me = bpy.data.meshes.new('q'); V = [p for q in loops for p in q]; me.from_pydata(V, [], [tuple(range(i * 4, i * 4 + 4)) for i in range(len(loops))]); me.update(); add(me, m, M, 0)
def write(M, s, h, rgb, m='glow', fit=9.):
    """s, h high, centred on the origin of M, on a plane facing local -y. fit: the widest it may be."""
    u = h / 6; gap = 1.7; wide = (len(s) * (4 + gap) - gap) * u; k = min(1, fit / wide); u *= k; x0 = -wide * k / 2; t = u * .5; L = []
    for n, c in enumerate(s):
        for part in FONT.get(c, '').split('|'):
            P = [(x0 + (n * (4 + gap) + int(q[0])) * u, (int(q[1]) - 3) * u) for q in part.split()]
            for (ax, az), (bx, bz) in zip(P, P[1:]):
                dx, dz = bx - ax, bz - az; l = math.hypot(dx, dz); dx, dz = dx / l * t, dz / l * t
                L.append([(ax - dx + dz, 0, az - dz - dx), (bx + dx + dz, 0, bz + dz - dx), (bx + dx - dz, 0, bz + dz + dx), (ax - dx - dz, 0, az - dz + dx)])
    paint(*rgb); quads(M, L, m); paint()
def turned(M, prof, n, rgb, lid=False):
    """Rings (radius, height) joined, n sides; a top when lid."""
    V = [(math.cos(i * 2 * pi / n) * a, math.sin(i * 2 * pi / n) * a, z) for a, z in prof for i in range(n)]
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)] + ([tuple(range((len(prof) - 1) * n, len(prof) * n))] if lid else [])
    me = bpy.data.meshes.new('b'); me.from_pydata(V, [], F); me.update(); paint(*rgb); add(me, 'gloss', M, 0); paint()
def bottle(M, rgb, h=.25, r=.044):
    """Four sides drawn in to a neck, and a screw cap: 26 triangles."""
    turned(M, ((r, 0), (r, h * .68), (r * .45, h * .87)), 8, rgb)
    turned(M, ((r*1.035,h*.2),(r*1.035,h*.48)),8,(.78,.73,.59))
    turned(M, ((r * .55, h * .86), (r * .55, h)), 4, (1.35, 1.35, 1.4), True)
def can(M, rgb, h=.17, r=.033):
    """Five sides and a silver lid: 18 triangles."""
    turned(M, ((r, 0), (r, h * .9)), 5, rgb); turned(M, ((r, h * .9), (r * .84, h)), 5, (1.25, 1.27, 1.3), True)
def machine(z, name, sub, case, trim, lit, drink, label, live):
    F = Matrix.Translation((X, -z, 0)) @ Matrix.Rotation(pi / 2, 4, 'Z')                                 # local -y is the front, which looks east into the corridor
    def b(c, s, m, t, bev=0.):
        if s[1] <= .016:      # a plate on the front: only the face one can see
            x, y, z_ = c[0], c[1] - s[1] / 2, c[2]; paint(*t); quads(F, [[(x - s[0] / 2, y, z_ - s[2] / 2), (x + s[0] / 2, y, z_ - s[2] / 2), (x + s[0] / 2, y, z_ + s[2] / 2), (x - s[0] / 2, y, z_ + s[2] / 2)]], m); paint(); return
        paint(*t); o = box((0, 0, 0), s, m, bev=0, snow=0); o.data.transform(F @ Matrix.Translation(c)); paint(); return o
    at = lambda x, y, z_: F @ Matrix.Translation((x, y, z_))
    lx, rx, f = -W / 2, W / 2, -D / 2; wl, wr, z0, z1 = lx + .05, rx - .25, .46, 1.56; wc = (wl + wr) / 2
    b((0, D / 2 - .03, H / 2), (W, .06, H), 'metal', case)
    for x in (lx + .025, rx - .025): b((x, 0, H / 2), (.05, D, H), 'metal', case, .012)
    b((0, 0, (z1 + H) / 2), (W - .08, D, H - z1), 'metal', case, .012); b((0, .02, z0 / 2), (W - .08, D - .06, z0), 'metal', case)
    b((0, f + .03, .04), (W - .02, .05, .08), 'metal', (.14, .14, .15))
    # the control column: bill slot, coin slot, keypad, return cup
    cx = (wr + rx - .05) / 2; b((cx, f + .04, (z0 + z1) / 2), (.2, .06, z1 - z0), 'metal', trim, .008)
    b((cx, f + .006, 1.40), (.13, .01, .09), 'gloss', (.12, .13, .14))
    if live: b((cx, f - .001, 1.40), (.1, .004, .045), 'glow', (.35, .8, .55))
    b((cx, f + .006, 1.22), (.1, .012, .022), 'steel', (1.1, 1.1, 1.15)); b((cx + .03, f + .006, 1.14), (.014, .012, .045), 'steel', (1.1, 1.1, 1.15))
    for i in range(12): b((cx + (i % 3 - 1) * .045, f + .006, 1.02 - (i // 3) * .045), (.032, .014, .032), 'steel', (.9, .9, .94))
    b((cx, f + .008, .72), (.11, .016, .08), 'steel', (.7, .7, .72)); b((cx, f - .002, .715), (.08, .004, .045), 'glassdark', (1, 1, 1))
    # delivery flap
    b((wc, f + .012, .27), (wr - wl - .04, .024, .2), 'steel', (.55, .56, .6), .008)
    if live: b((wc, f - .003, .27), (wr - wl - .1, .006, .15), 'glassdark', (1.4, 1.5, 1.6))
    else: paint(); b((wc, f - .002, .27), (wr - wl - .1, .006, .15), 'metal', (.06, .06, .06))
    # the lit panel over the window, with the name
    b((0, f - .006, 1.70), (W - .12, .01, .2), 'glow' if live else 'gloss', lit)
    ink = (1.25, 1.18, 1.0) if live else (.45, .44, .42)
    write(at(0, f - .014, 1.715), name, .085, ink, 'glow' if live else 'gloss', W - .2)
    write(at(0, f - .014, 1.632), sub, .034, ink, 'glow' if live else 'gloss', W - .3)
    b((0, f - .008, 1.585), (W - .12, .008, .014), 'steel', (.8, .8, .82))
    # inside: the back glows cold, four shelves of bottles
    b((wc, D / 2 - .07, (z0 + z1) / 2), (wr - wl, .01, z1 - z0), 'glow' if live else 'metal', (.56, .62, .68) if live else (.12, .12, .13))
    for k in range(3):
        h = z0 + .02 + k * .36; b((wc, -.1, h), (wr - wl, .42, .016), 'steel', (.75, .76, .8))
        b((wc, f + .1, h - .014), (wr - wl, .012, .028), 'gloss', (1.3, 1.3, 1.28))
        for i in range(4):
            x = wl + .08 + i * (wr - wl - .16) / 3
            if not live and (k > 1 or R.random() < .55) and not (k == 2 and i == 3): continue
            if name == 'KESTREL' and k < 2: [can(at(x + q, f + .17 + R.uniform(-.008, .012), h + .008), drink) for q in (-.033, .033)]; paint(*label); quads(at(x, f + .133, h + .075), [[(-.062, 0, -.024), (.062, 0, -.024), (.062, 0, .024), (-.062, 0, .024)]], 'gloss'); paint(); continue
            bottle(at(x, f + .17 + R.uniform(-.01, .02), h + .008), drink)
            paint(*label); quads(at(x, f + .128, h + .078), [[(-.028, 0, -.028), (.028, 0, -.028), (.028, 0, .028), (-.028, 0, .028)]], 'gloss'); paint()
    def frame(M):
        for c, s in (((0, 0, -(z1 - z0) / 2), (wr - wl + .04, .03, .04)), ((0, 0, (z1 - z0) / 2), (wr - wl + .04, .03, .04))): paint(.55, .57, .62); o = box((0, 0, 0), s, 'steel', bev=0, snow=0); o.data.transform(M @ Matrix.Translation(c))
        for x in (-(wr - wl) / 2, (wr - wl) / 2): paint(.55, .57, .62); o = box((0, 0, 0), (.035, .03, z1 - z0), 'steel', bev=0, snow=0); o.data.transform(M @ Matrix.Translation((x, 0, 0)))
        paint()
    pane = [(-(wr - wl) / 2, 0, -(z1 - z0) / 2), ((wr - wl) / 2, 0, -(z1 - z0) / 2), ((wr - wl) / 2, 0, (z1 - z0) / 2), (-(wr - wl) / 2, 0, (z1 - z0) / 2)]
    if live:
        frame(at(wc, f + .02, (z0 + z1) / 2)); was = NOW[0]; zone('panes'); me = bpy.data.meshes.new('g'); me.from_pydata(pane, [], [(0, 1, 2, 3)]); u = me.uv_layers.new(name='uv')
        for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): u.data[i].uv = q
        me.update(); add(me, 'pane', at(wc, f + .02, (z0 + z1) / 2), 0); zone(was)
        light(tuple(at(wc, f - .5, 1.25) @ Vector()), (.78, .88, 1.) if name == 'BASALT' else (1., .8, .66), .4, r=.3)
        light(tuple(at(wc, f + .06, 1.45) @ Vector()), (.85, .92, 1.), .16, r=.15)
        halo(tuple(at(0, f - .08, 1.7) @ Vector()), (.55, .75, 1.) if name == 'BASALT' else (1., .5, .3), .55)
    else:
        # the door of the window levered open on its left hinge, glass left in teeth along the foot, what was left on the floor
        M = at(wl, f + .02, (z0 + z1) / 2) @ Matrix.Rotation(-.82, 4, 'Z') @ Matrix.Translation(((wr - wl) / 2, 0, 0)); frame(M)
        paint(.9, 1.05, 1.15)      # what is left of the glass: a low broken edge along the foot, a long piece still in one corner
        me = bpy.data.meshes.new('s'); e = [(-.33, .05), (-.27, .025), (-.2, .09), (-.17, .03), (-.05, .045), (.04, .02), (.1, .03), (.2, .022), (.25, .11), (.29, .06), (.33, .24)]; V = [(x, 0, -.53) for x, q in e] + [(x, 0, -.53 + q) for x, q in e]; F_ = [(i, i + 1, i + 12, i + 11) for i in range(10)]
        me.from_pydata(V, [], F_); me.update(); add(me, 'glassdark', M, 0); paint()
        for i in range(10): paint(.8, .95, 1.05); a = R.random() * 6.3; q = at(R.uniform(-.45, .2), f - R.uniform(.08, .6), .014) @ Matrix.Rotation(a, 4, 'Z'); s = R.uniform(.025, .075); me = bpy.data.meshes.new('t'); me.from_pydata([(0, 0, 0), (s, 0, 0), (s * .3, s * .7, .003)], [], [(0, 1, 2)]); me.update(); add(me, 'gloss', q, 0)
        for x, y, a in ((-.3, -.62, .4), (.12, -.86, 2.1), (.34, -.55, -1.0), (-.55, -.9, 1.2)): bottle(at(x, f + y + .2, .04) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(pi / 2, 4, 'X'), drink)
        b((.18, f - .42, .045), (.26, .2, .08), 'steel', (.5, .5, .52), .008)                              # the coin box, torn out and emptied
        b((cx, f + .0, .9), (.13, .016, .05), 'metal', (.05, .05, .05)); b((-.02, f - .55, .012), (.62, .03, .02), 'iron', (1.3, .5, .35))      # what did it: a pry bar, left lying
def build():
    zone('z0')
    machine(ZS[0], 'KESTREL', 'COLA', (.5, .17, .16), (.2, .14, .13), (.62, .17, .11), (.34, .17, .10), (1.3, .5, .25), True)
    machine(ZS[1], 'RIDGELINE', 'ISOTONIC', (.26, .28, .3), (.14, .15, .16), (.34, .30, .16), (1.25, .95, .25), (.3, .3, .32), True)
    machine(ZS[2], 'BASALT', 'SPRING WATER', (.2, .34, .5), (.14, .2, .28), (.12, .34, .66), (.62, .85, 1.05), (.2, .42, .85), True)
    z0, z1 = ZS[0] - W / 2, ZS[-1] + W / 2; col((X, -(z0 + z1) / 2, H / 2), (D + .06, z1 - z0, H))
