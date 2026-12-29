"""The forge in the middle of the vault: a stone hearth with cold blue fire, an iron hood on four posts, an anvil and a quenching trough."""
from kit import *
from rooms_east import at, bk, lathe, rod, chain, hit, FL
def build():
    zone('z8'); R.seed('forge'); FL[0] = F = -5.
    with at(0, -10):
        lathe(0, 0, 0, ((0, 1.32), (.16, 1.32), (.2, 1.22), (.62, 1.12), (.66, 1.24), (.84, 1.24), (.84, .92), (.6, .8)), 'trim', (.72, .72, .75), 8, False); lathe(0, 0, .6, ((0, .84), (.06, .5), (.1, .0)), 'earth', (.3, .3, .34), 8, False)
        for i in range(8):                                             # iron bands and rivets on the rim, soot below it
            a = i * pi / 4 + pi / 8
            with at(math.cos(a) * 1.1, math.sin(a) * 1.1, rz=a): bk(.075, 0, .2, .05, .3, .44, 'iron'); bk(-.05, 0, .84, .34, .16, .03, 'iron')
        for i in range(26):                                            # coals
            a, d = R.random() * 6.28, .74 * math.sqrt(R.random()); s = R.uniform(.09, .2)
            with at(math.cos(a) * d, math.sin(a) * d, .64 + (.74 - d) * .16, R.random() * 6, R.uniform(-.5, .5), R.uniform(-.5, .5)): bk(0, 0, 0, s, s * .8, s * .7, 'rock', (.22, .23, .27), jit=s * .16) if i % 3 else bk(0, 0, 0, s, s * .8, s * .7, 'lamp', (.2, .5, .95), jit=s * .16)
        for x, y, w, h in ((0, 0, 1.25, 1.5), (-.38, .2, .8, .9), (.4, -.12, .85, 1.0)): blaze((x, -10 + y, F + .7), w, h, 1)
        for k in range(4):                                             # posts, braces and hood
            a = k * pi / 2 + pi / 4; x, y = math.cos(a) * 1.22, math.sin(a) * 1.22
            bk(x, y, 0, .3, .3, .12, 'trim'); rod((x, y, .1), (x, y, 2.36), .05, 'iron', n=6); rod((x * .98, y * .98, 1.75), (x * .7, y * .7, 2.34), .025, 'iron', n=4); hit(x, y, 0, .2, .2, 2.4)
        lathe(0, 0, 2.3, ((0, 1.42), (.02, 1.5), (.14, 1.5), (.16, 1.38), (.62, .72), (1.2, .4), (1.24, .46), (1.34, .46), (1.36, .38), (2.6, .36)), 'copper', (.42, .4, .42), 8, False, top=False); lathe(0, 0, 2.3, ((0, 1.36), (.6, .64), (1.2, .3)), 'iron', (.3, .3, .34), 8, False, M=Matrix.Diagonal((-1, 1, 1, 1)), top=False)
        for i in range(8):
            a = i * pi / 4 + pi / 8; rod((math.cos(a) * 1.44, math.sin(a) * 1.44, 2.46), (math.cos(a) * .7, math.sin(a) * .7, 2.94), .022, 'iron', n=4)
        for a, l, t in ((.35, .62, 0), (1.2, .5, 1), (2.3, .7, 0), (3.6, .55, 1), (5.0, .66, 0)):      # tongs and hammers hung from the hood
            x, y = math.cos(a) * 1.4, math.sin(a) * 1.4; rod((x, y, 2.32), (x, y, 2.32 - l), .014, 'iron', n=4)
            with at(x, y, 2.3 - l, a): bk(0, 0, -.03, .07, .2 if t else .05, .09, 'iron')
        hit(0, 0, 0, 1.85, 2.4, .84); hit(0, 0, 0, 2.4, 1.85, .84)
        light((0, -10, F + 1.55), (.3, .68, 1.25), 2.6)
    with at(1.05, -12.35, rz=.35):                                     # anvil on its block
        bk(0, 0, 0, .56, .56, .5, 'wood', (.6, .56, .52), jit=.02); bk(0, 0, .5, .34, .3, .07, 'iron'); bk(0, 0, .56, .2, .16, .12, 'iron'); bk(.02, 0, .68, .54, .19, .14, 'steel', (.5, .52, .56)); rod((-.24, 0, .76), (-.56, 0, .8), .075, 'steel', (.5, .52, .56), n=7, r2=.012); hit(0, 0, 0, .7, .56, .84)
        with at(.05, .02, .82, .5): bk(0, 0, 0, .74, .045, .012, 'steel'); bk(-.42, 0, -.004, .16, .035, .024, 'leather')
    with at(-1.7, -12.1, rz=-.5):                                      # quenching trough
        for s in (-1, 1): bk(0, s * .22, .12, 1.15, .07, .4, 'wood', (.5, .47, .44)); bk(s * .54, 0, .12, .07, .4, .4, 'wood', (.5, .47, .44)); bk(s * .4, 0, 0, .1, .56, .14, 'wood', (.4, .38, .36))
        for x in (-.36, .36): bk(x, 0, .22, .05, .53, .06, 'iron')
        bk(0, 0, .3, 1.04, .4, .13, 'glassdark'); hit(0, 0, 0, 1.2, .56, .54)
    FL[0] = 0
