"""Every door of Zenith City, in the order of DOORS in shared/zenith.js. A pair of doors is two leaves of w each, meeting in the middle: the game hangs each on its own hinge."""
from kit import *
def frame(i, x, z, axis, f):
    """Chunk door i. Its frame: x along the leaves, y up, z out of the face, in the middle of the doorway. (x, z) are the game's."""
    zone(f'door{i}'); return Matrix.Translation((x, -z, f)) @ Matrix.Rotation(0 if axis == 'x' else pi / 2, 4, 'Z') @ Matrix.Rotation(pi / 2, 4, 'X')
def bx(F, c, s, m, bev=.006): o = box((0, 0, 0), s, m, bev=bev, snow=0); o.data.transform(F @ Matrix.Translation(c)); return o
def pair(F, w, h, m='metal', tint=(.5, .55, .6), glass=0, bar=True):
    """Two steel leaves with push bars. glass: height of the glass in the upper part."""
    for s in (-1, 1):
        paint(*tint); c = s * w / 2; g = glass
        if g:
            for k in (-1, 1): bx(F, (c + k * (w / 2 - .06), h / 2, 0), (.11, h - .02, .045), m)
            bx(F, (c, .15, 0), (w - .02, .28, .045), m); bx(F, (c, h - .07, 0), (w - .02, .12, .045), m); bx(F, (c, 1.02, 0), (w - .1, .1, .045), m); paint(); bx(F, (c, h / 2 + .06, 0), (w - .2, h - .4, .012), 'glassdark', 0)
        else:
            bx(F, (c, h / 2, 0), (w - .015, h - .02, .05), m)
            for k in (-1, 1): bx(F, (c, h * .5, k * .027), (w - .3, h - .34, .006), m, .003)
            paint(.6, .6, .62)
            for k in (-1, 1): bx(F, (c, .16, k * .031), (w - .06, .26, .004), 'steel', 0)
        paint(.8, .8, .82)
        for k in (-1, 1):
            if bar: bx(F, (c, 1.0, k * .075), (w - .22, .045, .03), 'steel', .01); [bx(F, (c + q * (w / 2 - .16), 1.0, k * .05), (.05, .07, .05), 'steel') for q in (-1, 1)]
            else: bx(F, (c - s * (w / 2 - .1), 1.05, k * .06), (.025, .26, .03), 'steel', .008)
    paint()
def build():
    B = (.42, .47, .54); pair(frame(0, -7, -3, 'z', 0), 1.3, 2.3, tint=(.62, .52, .40), glass=1); pair(frame(1, 9, -3, 'z', 0), 1.3, 2.3, tint=(.62, .52, .40), glass=1); pair(frame(2, 1, -8.35, 'x', 0), 1.3, 2.68, tint=(.3, .31, .33), glass=1)
    for i, x in ((3, -20.6), (4, 20.6)): pair(frame(i, x, 1, 'x', 0), 1., 2.28, tint=B)
    pair(frame(5, 2, 3, 'z', LOW), 1.3, 2.38, tint=(.55, .3, .2)); pair(frame(8, -3, -5.4, 'z', LOW), 1.1, 2.28, tint=(.45, .42, .3)); pair(frame(9, -14, 9.2, 'x', DEEP), 1.3, 2.38, 'rust', (1, 1, 1), bar=False)
    F = frame(6, 12, 8.35, 'x', LOW)                                            # the roll-up door: slats, and a heavy rail at the foot
    paint(.62, .64, .66)
    for s in (-1, 1):
        for k in range(20): bx(F, (s * .955, .075 + k * .15, 0), (1.9, .14, .05), 'metal', .02)
        paint(.9, .75, .1); bx(F, (s * .955, .05, 0), (1.9, .1, .09), 'metal'); paint(.62, .64, .66)
    F = frame(7, 33, 1, 'x', hill(-1))                                          # chain-link gate of a road block
    for s in (-1, 1):
        paint(.7, .7, .72); c = s * .8
        for k in (-1, 1): bx(F, (c + k * .76, 1.2, 0), (.05, 2.3, .05), 'metal', .015); bx(F, (c, 1.2 + k * 1.12, 0), (1.55, .05, .05), 'metal', .015)
        for k in range(15): bx(F, (c - .7 + k * .1, 1.2, 0), (.009, 2.2, .009), 'metal', 0)
        for k in range(22): bx(F, (c, .15 + k * .1, 0), (1.5, .009, .009), 'metal', 0)
        paint(.95, .95, .95); bx(F, (c, 1.35, .035), (1.1, .5, .01), 'metal', 0); paint(.85, .1, .08); bx(F, (c, 1.35, .042), (1.02, .09, .006), 'metal', 0)
    pair(frame(10, 20, 21.6, 'z', LOW), 1.1, 2.18, 'wood', (.8, .8, .8), bar=False); pair(frame(11, 20.6, 1.2, 'x', HIGH), 1., 2.18, tint=B)
    for i, z in ((13, 0), (14, HIGH)):                                          # elevator doors: brushed steel, they slide aside
        F = frame(i, -1.5, 1.2, 'x', z); paint(.95, .95, .97)
        for s in (-1, 1): bx(F, (s * .452, 1.12, 0), (.9, 2.23, .04), 'steel', .004)
    F = frame(15, 22.15, -4.5, 'z', TOP); paint(.95, .55, .12)                    # the gate in the parapet: a chain across
    for s in (-1, 1): bx(F, (s * .6, .95, 0), (1.18, .05, .05), 'metal', .012); bx(F, (s * .6, .5, 0), (1.18, .05, .05), 'metal', .012); bx(F, (s * 1.14, .5, 0), (.06, 1., .06), 'metal', .012)
    paint()
