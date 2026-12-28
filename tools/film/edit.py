# Compositing and edit: python edit.py renders_dir out_dir [shots] [step]. Simulations restart with each shot, so a shot is always done from its first frame.
from comp import *
import shots as T, glob, time
from shots import clamp, ease, out, lerp, hit, LEN
def around(src, seed, n, life=(14, 40), t=(0, 1), r=.2, v=(0, 0, 1), dv=.8):    # spawner for Embers: src(birth) -> position
    def f(rng, _): b = rng.uniform(*t, n); return b, np.array([src(x) for x in b]) + rng.normal(0, 1, (n, 3)) * r, V(*v) + rng.normal(0, 1, (n, 3)) * dv, rng.uniform(*life, n)
    return Embers, f, seed, n
def grains(src, seed, n, t, r, up_, spread, life=(8, 22), col=(5, 4, 3), size=(.004, .014), rise=-2.6, swirl=.0): E, f, sd, m = around(src, seed, n, life, t, r, (0, 0, up_), spread); return E(m, f, sd, rise=rise, swirl=swirl, size=size, col=col, drag=.8)
def radial(p, k, up_=0): return [lambda s, i=i: (s.g[i] - p[i]).reshape([-1 if j == i else 1 for j in range(3)]) * k for i in (0, 1)] + [up_]
def shake(f, evs, amp, seed=3): a = sum(g * hit(f, e, d) for e, g, d in evs) * amp; r = np.random.default_rng(seed + int(f) * 7).normal(size=2); return (float(r[0] * a), float(r[1] * a))
GLOW = dict(chalk=V(.07, .5, .21), tweed=V(.07, .5, .21), coach=V(.6, .26, .03), marrow=V(.25, .14, .75)); MIST = dict(col=(.018, .032, .075), suncol=(.30, .42, .70)); MOONW = (1.3, 1.75, 2.5)
class Base:
    g = {}
    def __init__(s, metas): s.m = metas
    def mark(s, k, f):                                          # position of a named thing at any frame, from what the renderer wrote down
        ks = sorted(s.m); a = max([q for q in ks if q <= f] or [ks[0]]); b = min([q for q in ks if q >= f] or [ks[-1]]); P, Q = np.array(s.m[a]['marks'][k]), np.array(s.m[b]['marks'][k]); return P + (Q - P) * ((f - a) / (b - a) if b > a else 0)
    def sim(s, f): pass
    def grade(s, f): return {}
class moon(Base):
    def __init__(s, m): super().__init__(m); s.p = Embers(260, lambda r, n: (r.uniform(-30, 46, n), np.stack([r.uniform(-1, 9, n), r.uniform(-31, -18, n), r.uniform(.2, 4, n)], 1), r.normal(0, .25, (n, 3)) + [-.7, 0, .05], r.uniform(30, 70, n)), 1, rise=.02, swirl=.25, size=(.004, .012), col=(3, 3.6, 5))
    def draw(s, I, D, c, f): d = T.moon_dir(f); fog(I, D, c, .010, .13, 0, sun=d, g=.80, **MIST); shafts(I, D, c, d, .42, far=399); s.p.draw(I, D, c, f)
    def grade(s, f): return dict(expo=1.05, fade=out(f, 0, 9, 2), zoom=1.02, shift=shake(f, [(e, 1, 2.5) for e in T.TOLL], .0012))
class chalk(Base):
    def __init__(s, m):
        super().__init__(m); tip = lambda f: s.mark('tip', f); s.p = grains(tip, 2, 900, (T.STROKE[1][0], T.STROKE[1][1]), .010, .05, .10, (8, 26), (2.4, 2.3, 2.0), (.0009, .0032), rise=-.42, swirl=.03); s.q = grains(tip, 3, 160, T.STROKE[0], .008, .05, .08, (8, 20), (2.4, 2.3, 2.0), (.0009, .0028), rise=-.40); s.z = grains(lambda f: tip(T.STROKE[1][1]), 4, 260, (T.STROKE[1][1], T.STROKE[1][1] + .6), .006, .1, .32, (8, 18), (2.4, 2.3, 2.0), (.0009, .0036), rise=-.5)
        s.a = Embers(240, lambda r, n: (r.uniform(-30, 28, n), np.stack([r.uniform(-1, 1.6, n), r.uniform(-2.2, -.05, n), r.uniform(-.7, .7, n)], 1), r.normal(0, .03, (n, 3)), r.uniform(30, 60, n)), 5, rise=-.01, swirl=.04, size=(.0008, .002), col=(1.6, 1.1, .6))
    def draw(s, I, D, c, f): I += np.exp(-((np.arange(c.w)[None, :, None] / c.w - 1.0) ** 2) * 4) * V(.050, .024, .008) * .7; [p.draw(I, D, c, f) for p in (s.p, s.q, s.z, s.a)]
    def grade(s, f): return dict(expo=1.25, shift=shake(f, [(T.STROKE[1][1], 1, 1.6)], .003), zoom=1.02)
class rise(Base):
    def __init__(s, m):
        super().__init__(m); s.fl = Fluid((-4.6, -16.6, -.3), (9.2, 8.6, 4.2), .075); s.fl.floor = (s.fl.g[2] < 0)[None, None, :]; P = dict(marrow=(-.10, -10.2), chalk=(-1.45, -12.0), tweed=(2.15, -11.0), coach=(.92, -12.6)); s.P = P
        s.g_ = [grains(lambda f, k=k: (P[k][0], P[k][1], 0), 10 + i, 1500, (T.RISE[k], T.RISE[k] + 9), .22, 3.4, 1.0, (10, 24), (3.6, 3.3, 3.2), (.004, .016), rise=-4.0) for i, k in enumerate(P)]
    def sim(s, f):
        for k, (x, y) in s.P.items():
            a = f - T.RISE[k]; u = 1.25 if k == 'marrow' else 1
            if 0 <= a < 5: s.fl.puff((x, y, .10), (.55 * u, .55 * u, .5), 2.3, 0, (0, 0, 5.0 * u))
            elif 5 <= a < 20: s.fl.puff((x, y, .05), (.6 * u, .6 * u, .25), .30, 0, radial((x, y), 1.4, .7), .5)
        for _ in range(2): s.fl.step(1 / 48, buoy=0, weight=1.1, vort=.5, fade=.55, wind=(-.5, 0, 0))
    def draw(s, I, D, c, f):
        eyes = [((x, y - .5, 1.25 if k != 'marrow' else 1.7), GLOW[k] * clamp((f - T.IGNITE[k]) / 2), .3) for k, (x, y) in s.P.items()]; [p.draw(I, D, c, f) for p in s.g_]; volume(I, D, c, s.fl, (.62, .46, .32), 1.5, [((-.12, .93, .40), MOONW)], eyes + [((4.5, -17, 2.2), (9, 5, 2.4), 1.0)], (.03, .045, .08), f=f); fog(I, D, c, .016, .30, 0, sun=(-.12, .93, .40), g=.7, **MIST); shafts(I, D, c, (-.30, .93, .40), .35, far=399)
    def grade(s, f): return dict(expo=1.15, zoom=1.03, shift=shake(f, [(T.RISE[k], .8, 3) for k in T.RISE] + [(T.IGNITE['marrow'], .8, 2)], .0032))
class glare(Base):
    def __init__(s, m): super().__init__(m); s.a = Embers(200, lambda r, n: (r.uniform(-30, 18, n), np.stack([r.uniform(-.8, .8, n), r.uniform(-1.1, 1.2, n), r.uniform(1.1, 2.1, n)], 1), r.normal(0, .06, (n, 3)), r.uniform(24, 60, n)), 5, rise=-.03, swirl=.06, size=(.001, .003), col=(2.2, 2.6, 3.4)); s.d = grains(lambda f: (0, -.02, 1.92), 6, 420, (2, 12), .06, .1, .22, (10, 22), (2.4, 2.2, 1.9), (.0012, .004), rise=-1.2)
    def draw(s, I, D, c, f): k = clamp((f - 7) / 2) * (1 + hit(f, 9, 3)); fog(I, D, c, .02, .1, 0, col=(.015, .035, .06), far=60); s.d.draw(I, D, c, f); s.a.draw(I, D, c, f); I += V(.004, .020, .003) * k
    def grade(s, f): return dict(expo=1.1, shift=shake(f, [(9, 1, 1.6), (14, 1.4, 1.6)], .0035), zoom=1.03 + .02 * hit(f, 14, 3))
class drop(Base):
    P = dict(red=(0, 0), blue=(-1.45, .8), green=(1.45, .9))
    def __init__(s, m): super().__init__(m); s.fl = Fluid((-4.8, -3.9, -.2), (9.6, 8.4, 2.9), .072); s.fl.floor = (s.fl.g[2] < 0)[None, None, :]; s.g_ = [grains(lambda f, k=k: (*s.P[k], .02), 20 + i, 1300, (T.LAND[k], T.LAND[k] + 1.2), .30, 1.5, 1.7, (8, 20), (3.2, 2.7, 2.3), (.003, .012), rise=-3.2) for i, k in enumerate(s.P)]
    def sim(s, f):
        for k, (x, y) in s.P.items():
            a = f - T.LAND[k]; u = 1.3 if k == 'red' else 1
            if 0 <= a < 3: s.fl.puff((x, y, .02), (1.0, 1.0, .32), 2.2 * u, 0, radial((x, y), 9.5 * u * .8 ** a, 1.3), 1.4)
        for _ in range(2): s.fl.step(1 / 48, buoy=0, weight=.25, vort=.55, fade=.7, drag=.6)
    def draw(s, I, D, c, f): [p.draw(I, D, c, f) for p in s.g_]; volume(I, D, c, s.fl, (.60, .45, .32), 1.5, [((.10, .93, .36), MOONW)], [((3.4, -3.8, 2.2), (9, 5, 2.2), .8)], (.03, .045, .08), f=f); fog(I, D, c, .012, .2, 0, sun=(.10, .95, .22), g=.75, **MIST); shafts(I, D, c, (.10, .95, .22), .32, far=399)
    def grade(s, f): return dict(expo=1.15, zoom=1.03, shift=shake(f, [(T.LAND['red'], 2.2, 2.2), (T.LAND['blue'], 1.2, 2), (T.LAND['green'], 1.2, 2)], .0045))
class blade(Base):
    def draw(s, I, D, c, f):
        t = (f - 7) / 7.0; fog(I, D, c, .02, .1, 0, col=(.02, .035, .07), far=60)
        if 0 < t < 1: a, b = s.mark('b0', f), s.mark('b1', f); p = a + (b - a) * lerp(.15, .95, t); k = math.sin(PI * t) ** 1.5; q = np.full_like(D, 1e4); streaks(I, q, c, p, np.zeros(3), .010, np.array((60, 75, 100.)) * k * 4); [streaks(I, q, c, p, np.array(d) * L * 24 * 2, .0012, np.array((14, 18, 26.)) * k * 30) for d, L in (((1, 0, 0), .13), ((0, 0, 1), .10), ((.7, 0, .7), .035), ((-.7, 0, .7), .035))]
    def grade(s, f): return dict(expo=1.2, zoom=1.02 + .03 * hit(f, 11, 4), shift=shake(f, [(12, .7, 1.5)], .003))
class burst(Base):
    def __init__(s, m): super().__init__(m); s.fl = Fluid((-1.5, -2.7, .75), (2.6, 2.6, 1.8), .024); s.sp = [grains(lambda f: s.mark('muzzle', f), 30 + i, 60, (a, a + .3), .01, .2, 1.8, (3, 10), (90, 40, 9), (.0015, .004), rise=-1) for i, a in enumerate(T.SHOTS_AT)]; [setattr(p, 'v', p.v + [0, -7, 0]) for p in s.sp]
    def sim(s, f):
        p = s.mark('muzzle', f)
        if f in T.SHOTS_AT: s.fl.puff(p + V(0, -.16, 0), (.10, .22, .10), 2.4, 0, (.4, -5.5, .5)); s.fl.puff(p + V(0, -.02, 0), (.16, .05, .16), 1.2, 0, radial((p[0], p[1]), 8, .5))
        for _ in range(2): s.fl.step(1 / 48, buoy=0, weight=-.06, vort=.5, fade=1.6, drag=.4, wind=(.3, -.2, 0))
    def draw(s, I, D, c, f):
        k = max([hit(f + .01, a, .75) for a in T.SHOTS_AT] + [0]); p = s.mark('muzzle', f); volume(I, D, c, s.fl, (.6, .6, .62), 3.0, [((-.55, .70, .45), (.9, 1.2, 1.7))], [(p + V(0, -.12, 0), np.array((6.5, 3.4, 1.2)) * k, .12)], (.02, .03, .05), f=f, nf=.25); [q.draw(I, D, c, f) for q in s.sp]; fog(I, D, c, .010, .15, 0, sun=(-.75, .62, .16), **MIST)
        for a in T.SHOTS_AT:
            if a <= f < a + 2: streaks(I, D, c, p + V(.02, -(f - a + .55) * 3.2, .04 * (a % 3 - 1)), V(0, -75, 0), .010, V(60, 30, 8) * 14)
    def grade(s, f): return dict(expo=1.15, zoom=1.03, shift=shake(f, [(a, 1, 1) for a in T.SHOTS_AT], .0034))
class swarm(Base):
    def __init__(s, m): super().__init__(m); s.fl = Fluid((-3.2, -9.8, -.12), (6.4, 9.6, 2.0), .075); s.fl.floor = (s.fl.g[2] < 0)[None, None, :]; s.r = np.random.default_rng(4); s.e = Embers(420, lambda r, n: (r.uniform(-20, 30, n), np.stack([r.uniform(-2.5, 2.5, n), r.uniform(-9.2, -1, n), r.uniform(.02, 1.6, n)], 1), r.normal(0, .4, (n, 3)), r.uniform(16, 40, n)), 7, rise=.1, swirl=.2, size=(.002, .006), col=(9, 5, 2)); s.fl.d += (.10 * np.exp(-((s.fl.g[2] / .7) ** 2)))[None, None, :].astype(F4)
    def sim(s, f):
        front = -2.4 - .24 * f
        for _ in range(7): s.fl.puff((s.r.uniform(-1.7, 1.7), s.r.uniform(max(-9.0, front), -1.2), .05), (.35, .4, .16), .55, 0, (s.r.normal() * .8, -2.0, 1.0), .7)
        for _ in range(2): s.fl.step(1 / 48, buoy=0, weight=.2, vort=.5, fade=.35)
    def draw(s, I, D, c, f): volume(I, D, c, s.fl, (.62, .45, .30), .85, [((-.5, .75, .5), (.25, .34, .5))], [((0, -.9, 1.7), (15, 7.2, 2.4), .9)], (.012, .016, .028), f=f); s.e.draw(I, D, c, f); fog(I, D, c, .012, .2, 0, **MIST)
    def grade(s, f): return dict(expo=1.2, zoom=1.03, shift=shake(f, [(i, .5, 2) for i in range(0, 30, 3)] + [(26, 2, 3)], .0018), fade=1 - clamp((f - 28) / 1) * .0)
class erupt(Base):
    def __init__(s, m): super().__init__(m); s.fl = Fluid((-25, 11, -1), (50, 30, 32), .40); s.fl.floor = (s.fl.g[2] < 0)[None, None, :]; s.fi = Fluid((-15, 4, 12), (30, 27, 19), .235); s.g_ = [grains(lambda f: (1, 29, 0), 40, 2600, (3, 14), 2.6, 15, 4.5, (20, 44), (5, 4.4, 4), (.05, .22), rise=-9), grains(lambda f: (-4, 11, 6), 41, 260, (T.CLAWS[0], T.CLAWS[0] + 1), .9, 4, 3.0, (14, 30), (3, 1.2, .8), (.03, .14), rise=-7), grains(lambda f: (4, 12, 6), 42, 260, (T.CLAWS[1], T.CLAWS[1] + 1), .9, 4, 3.0, (14, 30), (3, 1.2, .8), (.03, .14), rise=-7)]; s.e = Embers(1500, lambda r, n: (T.ROAR_AT + 5 + r.uniform(0, 20, n), s.at_mouth(r, n), r.normal(0, 3.5, (n, 3)) + [-2, -9, 1.0], r.uniform(14, 40, n)), 9, rise=.6, swirl=1.6, size=(.03, .11), col=(70, 20, 3), drag=.8)
    def at_mouth(s, r, n): return np.array([s.mark('mouth', T.ROAR_AT + 5 + x * 20) for x in np.linspace(0, 1, n)]) + r.normal(0, .8, (n, 3))
    def sim(s, f):
        if 2 <= f < 18: s.fl.puff((1.0, 29.5, .5), (5.2, 5.2, 3.0), 1.1, 0, (0, -1.5, 15 * (1 - (f - 2) / 22)), 1.2); s.fl.puff((1.0, 29.5, .3), (9, 9, 1.6), .55, 0, radial((1, 29.5), 1.4, 1.5), .7)
        for q, g in ((-1, T.CLAWS[0]), (1, T.CLAWS[1])):
            if 0 <= f - g < 3: s.fl.puff((q * 4, 11.8, 5.6), (2.2, 2.0, 1.2), .8, 0, radial((q * 4, 12), 2.2, 2.5), .8)
        for _ in range(2): s.fl.step(1 / 48, buoy=0, weight=1.0, vort=.55, fade=.42, wind=(-1, -1, 0))
        k = T.fire_up(f)
        if k > 0:
            p, q = s.mark('mouth', f), s.mark('ahead', f); d = (q - p) / np.linalg.norm(q - p); w = V(.10 * math.sin(f * 1.3), 0, .08 * math.sin(f * 1.9)); d = d + w
            for j in range(4): s.fi.puff(p + d * (.3 + .55 * j), .85 + .16 * j, .30 * k, 1.35 * k, d * 25 * k, 1.5)
        if f >= T.ROAR_AT + 4:
            for _ in range(3): s.fi.step(1 / 72, buoy=9, weight=0, vort=.8, cool=1.25, fade=1.4, drag=.15)
    def draw(s, I, D, c, f):
        k = T.fire_up(f); p = s.mark('mouth', f); lit = [(p + V(-1, -5, 1.0), np.array((620, 210, 45.)) * k, 3.0)] if k > 0 else []; [g.draw(I, D, c, f) for g in s.g_]; volume(I, D, c, s.fl, (.60, .44, .32), .42, [((-.0, .93, .42), MOONW)], lit + [((-16, 8, 5), (60, 26, 8), 3)], (.03, .042, .075), f=f, nf=.30)
        if f >= T.ROAR_AT + 5: volume(I, D, c, s.fi, (.10, .08, .07), 1.0, [], [], (.02, .02, .03), fire=1.25, f=f * 3, nf=.27, na=1.1, soot=2.2); s.e.draw(I, D, c, f)
        fog(I, D, c, .0060, .10, 0, sun=(.02, .95, .36), g=.78, **MIST); shafts(I, D, c, (.02, .95, .36), .40, far=399)
    def grade(s, f): return dict(expo=1.12, zoom=1.035, shift=shake(f, [(3, 1.2, 9), (T.CLAWS[0], 2.4, 2.5), (T.CLAWS[1], 2.6, 2.5), (T.ROAR_AT, 1.6, 12)], .0035))
class roar(Base):
    def __init__(s, m): super().__init__(m); s.fi = Fluid((-5.4, -9.6, -5.2), (10.8, 9.4, 9.4), .098); s.e = Embers(900, lambda r, n: (T.FIRE_AT + r.uniform(-4, 18, n), np.array([s.mark('mouth', 12)] * n) + r.normal(0, .35, (n, 3)), r.normal(0, 1.6, (n, 3)) + [0, -7, .4], r.uniform(8, 26, n)), 9, rise=.5, swirl=.8, size=(.010, .035), col=(80, 24, 4), drag=.7)
    def sim(s, f):
        k = clamp((f - T.FIRE_AT) / 3)
        if k > 0:
            p, q = s.mark('mouth', f), s.mark('ahead', f); d = (q - p) / np.linalg.norm(q - p) + V(.10 * math.sin(f * 1.7), 0, .10 * math.sin(f * 2.3))
            for j in range(4): s.fi.puff(p + d * (.05 + .28 * j), .46 + .10 * j, .3 * k, 1.35 * k, d * 13.5 * k, 1.5)
            for _ in range(3): s.fi.step(1 / 72, buoy=5, vort=.8, cool=1.0, fade=1.2, drag=.15)
    def draw(s, I, D, c, f):
        fog(I, D, c, .008, .1, -4, sun=(.16, .96, .16), g=.75, **MIST); shafts(I, D, c, (.16, .96, .16), .30, far=399)
        if f >= T.FIRE_AT: volume(I, D, c, s.fi, (.10, .08, .07), 1.9, [], [], (.02, .02, .03), fire=1.15, f=f * 3, nf=.27, na=1.1, soot=1.6)
        s.e.draw(I, D, c, f); w = clamp((f - (LEN['roar'] - 6)) / 5); I *= 1 + 2.5 * w; I += V(9, 3.4, .7) * w ** 2
    def grade(s, f): return dict(expo=1.08, zoom=1.04, shift=shake(f, [(2, 2.2, 14), (T.FIRE_AT, 1.6, 12)], .0040))
class title(Base):
    def __init__(s, m):
        super().__init__(m); s.fl = Fluid((-7.4, -1.9, -4.4), (14.8, 6.0, 8.4), .115); X = s.fl.g[0][:, None, None]; Z = s.fl.g[2][None, None, :]; s.r = np.random.default_rng(6); s.fl.t += (1.15 * np.clip(1.25 - np.hypot(X / 7, Z / 4.6), 0, 1) ** .6).astype(F4) * s.fl.edge; s.fl.d += .5 * s.fl.t; s.fl.U[2] += 14; s.fl.U += np.stack([ndi.zoom(s.r.normal(size=(9, 5, 7)), [q / p for q, p in zip(s.fl.n, (9, 5, 7))], order=1)[:s.fl.n[0], :s.fl.n[1], :s.fl.n[2]] for _ in range(3)]).astype(F4) * 26
        s.e = Embers(1500, lambda r, n: (r.uniform(-20, 58, n), np.stack([r.uniform(-7, 7, n), r.uniform(-7, 3, n), r.uniform(-4.6, 1.5, n)], 1), r.normal(0, .5, (n, 3)) + [.3, 0, .8], r.uniform(24, 60, n)), 9, rise=.9, swirl=.7, size=(.006, .022), col=(70, 22, 3.5)); W = dict(ninjas=(-1.75, 1.0, 1.2), vs=(-1.85, .43, .5), mega=(1.6, .82, 1.8), dragons=(.2, -.42, 3.1)); s.W = W
        s.s_ = [grains(lambda f, w=w: (s.r.uniform(-w[2], w[2]) + w[0], -.15, w[1] + s.r.choice([-.5, .5])), 50 + i, 420, (T.SLAM[k], T.SLAM[k] + .8), .05, 0, 2.6, (6, 20), (60, 26, 6), (.005, .016), rise=-2.5) for i, (k, w) in enumerate(W.items())]; s.z = grains(lambda f: s.mark('c0', 0) + (s.mark('c1', 0) - s.mark('c0', 0)) * T.cut_at(f), 60, 1500, (T.SLASH - 2, T.SLASH + 2.5), .03, .6, 2.6, (6, 24), (75, 48, 20), (.004, .014), rise=-2.5)
    def sim(s, f):
        for _ in range(5): s.fl.puff((s.r.uniform(-6, 6), 2.2, -4.0), (1.2, .9, .8), .25, .80 + .3 * s.r.uniform(), (0, 0, 4.5), .8)
        for k, w in s.W.items():
            if 0 <= f - T.SLAM[k] < 2:
                for q in np.linspace(-w[2], w[2], 5): s.fl.puff((w[0] + q, .45, w[1]), (.9, .5, .8), .65 if w[2] > 2 else .35, 0, [lambda g, w=w: (g.g[0] - w[0]).reshape(-1, 1, 1) * 1.9, 0, lambda g, w=w: (g.g[2] - w[1]).reshape(1, 1, -1) * 3.5], .9)
        for _ in range(2): s.fl.step(1 / 48, buoy=7, vort=.6, cool=1.5 if f < 14 else 1.0, fade=1.0, drag=.2)
    def draw(s, I, D, c, f): volume(I, D, c, s.fl, (.42, .36, .34), .75, [((-.4, -.6, .6), (.7, .55, .42))], [((0, 1.5, -3.6), (20, 6.5, 1.3), 1.5)], (.010, .009, .012), fire=.55, f=f, nf=.27, na=1.0, soot=1.0); s.e.draw(I, D, c, f); [g.draw(I, D, c, f) for g in s.s_]; s.z.draw(I, D, c, f); s.split(I, c, f); w = max(0, 1 - f / 5); I += V(9, 3.4, .7) * w ** 2
    def split(s, I, c, f):                                     # the picture parts along the cut, exactly as far as the menu's logo stays apart
        t = T.cut_at(f)
        if t <= 0: return
        px = lambda p: V(*[float(q[0]) for q in c.project(p)[:2]]); a, b = px(s.mark('c0', 0)), px(s.mark('c1', 0)); L = np.linalg.norm(b - a); d = (b - a) / L; X, Y = np.meshgrid(np.arange(c.w), np.arange(c.h)); u = (X - a[0]) * d[0] + (Y - a[1]) * d[1]; v = (X - a[0]) * d[1] - (Y - a[1]) * d[0]; k = T.spring(f, T.SLASH + 1.5, 1.1, .28) if f > T.SLASH + 1 else 0; m = L / 716; sx, sy = 4.6 * m * k, 4.0 * m * k
        if k: up_, dn = (np.stack([ndi.shift(I[..., i], (g * sy, -g * sx), order=1, mode='nearest') for i in range(3)], -1) for g in (-1, 1)); q = np.clip(v / 1.5 + .5, 0, 1)[..., None]; I[:] = up_ * q + dn * (1 - q)
        age = np.clip((f - T.SLASH + 2) / 4.5 - u / L, 0, 9) * 4.5; on = ((u / L < t) & (u > 0)) * np.exp(-age / 3.2) * np.clip((L - u) / L * 9, 0, 1) * np.clip(u / L * 9, 0, 1); I += (np.exp(-np.abs(v) / (.9 * m)) * on * 30)[..., None] * V(1, .82, .55) + (np.exp(-np.abs(v) / (9 * m)) * on * 1.1)[..., None] * V(1, .45, .12)
    def grade(s, f): return dict(expo=1.2, zoom=1.04 - .012 * f / 66, shift=shake(f, [(T.SLAM['ninjas'], 1.5, 1.6), (T.SLAM['vs'], 1, 1.5), (T.SLAM['mega'], 4, 2.2), (T.SLAM['dragons'], 4, 2.4), (T.SLASH, 1.6, 1.8)], .0036), warm=.8)
if __name__ == '__main__':
    src, dst = sys.argv[1:3]; names = sys.argv[3].split(',') if len(sys.argv) > 3 and sys.argv[3] else T.ORDER; step = int(sys.argv[4]) if len(sys.argv) > 4 else 1; size = tuple(int(x) for x in sys.argv[5].split('x')) if len(sys.argv) > 5 else (1280, 720); os.makedirs(dst, exist_ok=True)
    for k in names:
        ms = {int(os.path.basename(p)[:4]): json.load(open(p)) for p in glob.glob(f'{src}/{k}/*.json')}; t0 = time.time()
        if not ms: continue
        S = globals()[k](ms)
        for f in range(LEN[k]):
            S.sim(f); p = f'{src}/{k}/{f:04d}.exr'
            if f % step or not os.path.exists(p): continue
            I, D = read(p); D = np.where(D > .9985, 400, D * 400).astype(F4); c = Cam(ms[f], I.shape[1], I.shape[0]); S.draw(I, D, c, f); I = lens(I); Image.fromarray(grade(I, seed=T.START[k] + f, size=size, **S.grade(f))).save(f'{dst}/{T.START[k] + f:04d}.png', compress_level=2)
        print(k, 'done', round(time.time() - t0, 1), flush=True)
