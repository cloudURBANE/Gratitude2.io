# Blender side of every shot. build(name) returns the camera; each function below sets one stage.
import sys, json
from dragon import *
from ninja import *
from env import *
import shots as T
from shots import ease, out, lerp, mix3, hit, spring, clamp, LEN
MARKS = {}
def mark(name, parent, at=(0, 0, 0)): MARKS[name] = empty('mark', at, parent=parent); return MARKS[name]
def grass(at, n=26, s=.5, seed=0):
    r = np.random.default_rng(seed); m = Mat('grass') if 'grass' not in MATS else None
    if m: MATS['grass'] = m.done(m.pbr((.24, .17, .07), .8))
    return mesh('grass', join(*[tube([(*(b := V(*at) + V(*r.normal(0, .07, 2), 0)), .006), (*(b + V(*r.normal(0, .12, 2), .5) * s), .004), (*(b + V(*r.normal(0, .42, 2), r.uniform(.7, 1.0)) * s), .001)], 9, 4) for _ in range(n)]), MATS['grass'])
def flat(x, y, a=9, b=11, cy=8): return dune(x, y) * np.clip((np.hypot(x / a, (y - cy) / b) - 1), 0, 1) - .02
MESAS = [(-90, 190, 30, 42), (60, 240, 40, 50), (150, 170, 26, 34), (-190, 230, 50, 46)]
def moonlight(power=5, d=(.30, -.93, -.42)): return light('SUN', (0, 0, 0), T.MOON, power, .03, aim_at=d)

def moon(n):
    c = camera(44, 0); S = school(1.0); ground(120, 460, flat); mesas(MESAS)
    for a in [((-8.6, -6, 0), 6.2, ((.45, 1, .5), (.60, -1, .42)), .30, .2), ((10.5, -8, .1), 4.4, ((.5, 1, .4),), .25, 1.0), ((-3.2, -21, .0), 3.0, ((.42, -1, .42), (.55, 1, .3)), .20, .5)]: cactus(*a)
    for i, (x, y, s) in enumerate([(5.4, -19, .55), (6.2, -18.2, .28), (-6, -11, 1.1), (-13, -2, 2.0), (1.6, -22.5, .22)]): rock((x, y, flat(V(x), V(y))[0]), s, i)
    for i, (x, y) in enumerate([(4.6, -27, ), (2.0, -24.5), (.2, -25.2), (-2.0, -20), (5.3, -22), (3.3, -28.6), (6.6, -29)]): grass((x, y, flat(V(x), V(y))[0] - .02), 34, .55, i)
    m = sky((0, 1, .3), moon_r=88, moon_power=2.6); hold(m, 'location', lambda f: Vector(T.moon_dir(f)).normalized() * 900, -1, n)
    shoot(c, T.moon_eye, lambda f: mix3((-.6, 0, 6.6), (.2, 0, 7.3), ease(f, -10, 60, 2)), -1, n, lens=lambda f: lerp(42, 46, f / n))
    moonlight(5); light('AREA', (16, -30, 12), (.30, .45, 1), 1000, 9, (0, 0, 4))
    sw = lambda f: .62 * math.cos((f - T.TOLL[0]) / (T.TOLL[1] - T.TOLL[0]) * PI); S['bell'].rotation_euler = (0, 0, PI / 2); hold(S['bell'], 'rotation_euler', lambda f: (0, sw(f), 0), -1, n); hold(S['clap'], 'rotation_euler', lambda f: (0, -.5 * sw(f - 3), 0), -1, n); return c

def chalk(n):
    c = camera(50, 2.0, 1); m = Mat('slate'); p = m.co(); nz = m.noise(1.6, 8, .7, vec=m.node('Mapping', {'Vector': p, 'Rotation': (0, .5, 0), 'Scale': (.7, 1, 3.2)})); g = m.noise(120, 3, .7, vec=p); sm = m.ramp(nz, [(.42, 0.0), (.78, .42)]); b = mesh('slate', grid(np.stack([*np.meshgrid(np.linspace(-1.6, 1.6, 40), np.linspace(-.9, .9, 30), indexing='ij'), np.zeros((40, 30))], -1)[..., [0, 2, 1]], False), m.done(m.pbr(m.mix(m.math('MULTIPLY', sm, m.math('ADD', .45, g)), (.012, .030, .024), (.42, .45, .42)), .72, normal=m.bump(g, .25, .002))))
    w = M('frame', boards_mat, 'frame', (.16, .075, .03), .72); B = Boards(); [B.plank((-1.7, -.02, z), (1.7, -.02, z), (0, 0, 1), .13, .09) for z in (-.95, .95)]; B.plank((-1.6, -.09, -.90), (1.6, -.09, -.90), (0, 1, 0), .16, .03); [B.plank((x, -.02, -.95), (x, -.02, .95), (1, 0, 0), .13, .09) for x in (-1.66, 1.66)]; B.done('frame', w)
    cm = Mat('chalkline'); q = cm.co(); al = cm.attr('along'); prog = cm.node('Value'); prog.name = 'prog'; gr = cm.noise(95, 6, .8, vec=q); e = cm.attr('edge'); a = cm.math('GREATER_THAN', cm.math('SUBTRACT', cm.math('MULTIPLY', gr, 1.5), cm.math('MULTIPLY', cm.math('POWER', e, 3), .55)), .50); a = cm.math('MULTIPLY', a, cm.math('LESS_THAN', al, prog.outputs[0])); cm.done(cm.node('MixShader', {0: a, 1: cm.node('BsdfTransparent').outputs[0], 2: cm.node('BsdfDiffuse', {'Color': (.86, .87, .84)}).outputs[0]}).outputs[0])
    def line(pts, w_, k0, k1, seed=0): C = smooth_path(pts, 70); T_ = np.gradient(C, axis=0); T_ /= np.linalg.norm(T_, axis=1)[:, None]; N = np.stack([-T_[:, 1], T_[:, 0]], -1); u = np.linspace(-1, 1, 9); wob_ = 1 + .16 * fbm(np.stack([C[:, 0] * 9, C[:, 1] * 9, C[:, 0] * 0 + seed], -1), 1, 3); P = np.stack([np.stack([C[:, 0] + N[:, 0] * w_ * k * wob_ / 2, np.full(70, -.0015), C[:, 1] + N[:, 1] * w_ * k * wob_ / 2], -1) for k in u]); mesh('line', grid(P, False), cm.m, attrs={'along': np.tile(np.linspace(k0, k1, 70), 9), 'edge': np.repeat(np.abs(u), 70)})
    W = .045; H = .46; x = -1.28
    for ch in ('R', 'O', 'U', 'N', 'D'):
        k = {'R': [[(0, -.5), (.01, 0), (0, .5)], [(0, .5), (.42, .42), (.44, .12), (0, .0)], [(.05, .0), (.25, -.24), (.46, -.52)]], 'O': [[(.25, .5), (.0, .2), (.02, -.3), (.26, -.5), (.48, -.25), (.47, .25), (.22, .5)]], 'U': [[(0, .5), (.02, -.2), (.22, -.5), (.42, -.25), (.44, .5)]], 'N': [[(0, -.5), (.01, .5)], [(.01, .5), (.2, .05), (.44, -.5)], [(.44, -.5), (.45, .5)]], 'D': [[(0, -.5), (.0, .5)], [(0, .5), (.40, .32), (.42, -.25), (0, -.5)]]}[ch]
        for s in k: line([(x + a_ * H, b_ * H + .03 * math.sin(x * 5)) for a_, b_ in s], W, 0, 0, x)
        x += .37
    X1 = .82; A, Bq, C_ = (X1 - .13, .13), (X1, .27), (X1 + .012, -.27); line([A, mix3(A, Bq, .5)[:2], Bq], .05, .001, .30, 5); line([Bq, (X1 + .012, 0), C_], .056, .3001, 1.0, 6)
    pv = lambda f: .30 * ease(f, *T.STROKE[0], 2) + .70 * ease(f, *T.STROKE[1], 2)
    for f in range(-1, n + 1): prog.outputs[0].default_value = pv(f) - .0005; prog.outputs[0].keyframe_insert('default_value', frame=f)
    def tip(f):
        k = pv(f); p2 = mix3(A, Bq, k / .3) if k < .3 else mix3(Bq, C_, (k - .3) / .7); lift = .05 * hit(f, T.STROKE[1][1], 1e9) * out(f, T.STROKE[1][1], T.STROKE[1][1] + 7) * 3; jit = .0025 * math.sin(f * 5.1) * (0 < k < 1); return V(p2[0] + jit + lift * .4, -.004 - lift, p2[1] + lift * .25)
    H_ = empty('writer'); mark('tip', H_); hold(H_, 'location', lambda f: tuple(tip(f)), -1, n); hold(H_, 'rotation_euler', lambda f: (.10 * math.sin(f * .35), .05 * math.sin(f * .5) - .12 * pv(f), .06 * math.sin(f * .4)), -1, n)
    cs = Mat('stick'); st = cs.done(cs.pbr((.84, .84, .80), .95, normal=cs.bump(cs.noise(60, 5), .5, .002))); d = V(.38, -.72, -.30); d /= np.linalg.norm(d); o = mesh('stick', tube([(*(d * .0), .0085), (*(d * .012), .0115), (*(d * .085), .0118), (*(d * .09), .010)], 30, 24), st, parent=H_)
    cur = [(.72, .78, .42), (.86, .92, .50), (1.15, 1.25, .8), (1.3, 1.35, .9)]; hp = hand_parts(curl=cur[0], spread=.03, thumb=(.95, 1.0), side=-1, curls=cur); hm = sculpt(hp, .0014, .004, lambda v, n_, t: fbm(v, 90, 3) * .0012); h = mesh('hand', hm, M('bone', bone_mat), parent=H_); fd = V(-.50, .58, .64); fd /= np.linalg.norm(fd); pn = V(-.35, .62, -.70); pn -= fd * pn.dot(fd); pn /= np.linalg.norm(pn); R_ = np.stack([np.cross(-pn, -fd), -pn, -fd], 1); h.matrix_local = Matrix(R_).to_4x4(); h.scale = (1.25,) * 3
    grip = (np.array(hp[18 + 5]['a']) * .0 + np.array([p for p in hp if p['t'] == 1][8]['a']) + np.array([p for p in hp if p['t'] == 1][-1]['a'])) / 2; base = d * .040 - R_ @ (grip * 1.25); h.location = tuple(base)
    fa = R_ @ V(0, 0, 1); mesh('fore', sculpt(limb(base, base + fa * .34, .019), .003, .008, lambda v, n_, t: fbm(v, 40, 3) * .002), M('bone', bone_mat), parent=H_); cu = [(*(base + fa * k), r) for k, r in ((.10, .050), (.14, .060), (.24, .066), (.42, .078))]; q = smooth_path(cu, 70); TT, SS, UU = frames(q[:, :3]); a = np.arange(90) / 90 * 2 * PI; cloth(q[:, None, :3] + q[:, 3][:, None, None] * (SS[:, None] * np.cos(a)[None, :, None] + UU[:, None] * np.sin(a)[None, :, None]), 'cuff', M('wool', cloth_mat, 'wool', (.28, .035, .07), (.16, .015, .04), 300, .9), wrinkle(.010, 6, 12, 3), .008, parent=H_)
    look_ = lambda f: mix3(tuple(tip(f) * V(1, 0, 1) + V(.02, -.03, 0)), (-.20, 0, -.02), ease(f, 12, n + 3, 2.5)); shoot(c, lambda f: mix3((X1 + .30, -.42, .02), (.16, -2.75, -.10), ease(f, 12, n + 3, 2.5)), look_, -1, n, focus=lambda f: float(np.linalg.norm(V(*mix3((X1 + .30, -.42, .02), (.16, -2.75, -.10), ease(f, 12, n + 3, 2.5))) - V(*look_(f)))) + .01, lens=lambda f: lerp(46, 34, ease(f, 12, n + 3, 2.5)))
    light('AREA', (1.9, -.9, 1.3), (1, .62, .30), 34, .22, (.4, 0, 0)); light('AREA', (-2.6, -1.8, .9), (.4, .58, 1), 26, .8, (-.3, 0, 0)); light('AREA', (.4, -2.6, -1.4), (.25, .4, .8), 5, 1.5, (0, 0, 0)); sky(); return c

SPOT = dict(marrow=(-.10, -10.2, .0, -.35), chalk=(-1.45, -12.0, .22, -.62), tweed=(2.15, -11.0, -.22, -.55), coach=(.92, -12.6, -.16, -.80))
def rise(n):
    c = camera(28, 2.8, 5); school(1.0); ground(110, 480, lambda x, y: flat(x, y, 9, 21, 0) + fbm(np.stack([x, y, x * 0], -1), .5, 4) * .10, at=(0, -12)); mesas(MESAS); m = sky((-.30, .93, .40), moon_r=95, moon_power=2.4); c.data.dof.focus_distance = 6
    for i, (x, y, s) in enumerate([(-4.6, -13.2, .5), (5.2, -9.6, .8), (-6.2, -7, 1.0)]): rock((x, y, 0), s, i)
    for i, (x, y) in enumerate([(-2.6, -14.9), (2.7, -14.4), (3.6, -12.5), (-3.6, -11.5)]): grass((x, y, 0), 34, .5, i)
    for k, (x, y, r, z) in SPOT.items():
        K = teacher(k, (x, y, 0), r); f0 = T.RISE[k]; w = None
        if k == 'chalk': w = arm_pose(K, -1, (.16, -.02, .16), (.26, -.20, .42), GRIP); ruler(w, (.10, -.03, -.09), (0, PI / 2 - .55, 0)); arm_pose(K, 1, (.20, -.08, -.18), (.32, -.34, -.08), CLAW, (-.7, 0, 0))
        elif k == 'tweed': w = arm_pose(K, 1, (.18, -.02, .14), (.30, -.18, .42), GRIP); rolled_map(w, (-.12, -.03, -.09), (0, PI / 2 + .55, 0)); arm_pose(K, -1, (.20, -.08, -.18), (.32, -.34, -.08), CLAW, (-.7, 0, 0))
        elif k == 'coach': arm_pose(K, 1, (.24, -.02, .10), (.36, -.18, .36), FIST); arm_pose(K, -1, (.22, -.10, -.14), (.36, -.38, -.02), CLAW, (-.7, 0, 0))
        else: arm_pose(K, 1, (.24, -.0, .10), (.52, -.14, .34), CLAW, (-.4, 0, 0)); arm_pose(K, -1, (.24, 0, .10), (.52, -.14, .34), CLAW, (-.4, 0, 0))
        top = z - (.0 if k != 'marrow' else .25); up = lambda f, f0=f0, k=k, top=top: lerp(-2.5 * (1.2 if k == 'marrow' else 1), top, min(1.0, .30 * out(f, f0, f0 + 5, 2) + .70 * ease(f, f0 + 4, f0 + 19, 2))) + .018 * math.sin(f * .3 + x)
        hold(K['root'], 'location', lambda f: (x, y, up(f)), -1, n); hold(K['body'], 'rotation_euler', lambda f, f0=f0: (.30 * (1 - ease(f, f0 + 8, f0 + 24, 2)) + .03 * math.sin(f * .2 + x), .13 * math.sin((f - f0) * .42 + x) * (1 - out(f, f0 + 6, f0 + 26)), .10 * math.sin(f * .35 + x * 3) * (1 - out(f, f0 + 6, f0 + 26))), -1, n)
        ig = T.IGNITE[k]; hold(K['head'], 'rotation_euler', lambda f, ig=ig: (.62 * (1 - ease(f, ig - 7, ig + 3, 3)) + .03 * math.sin(f * .6), .16 * math.sin(ig) * ease(f, ig - 4, ig + 3) + .06 * hit(f, ig + 5, 3) * math.sin(f * 2), -r * .9 * ease(f, ig - 7, ig + 2)), -1, n); hold(K['jaw'], 'rotation_euler', lambda f, ig=ig: (.05 + .30 * ease(f, ig, ig + 3) * (1 - .5 * ease(f, ig + 4, ig + 8)), 0, 0), -1, n)
        for q, a in K['arm'].items(): hold(a, 'rotation_euler', lambda f, f0=f0, q=q: (-.5 * (1 - ease(f, f0 + 6, f0 + 22, 2)) + .06 * math.sin(f * .3 + q), .10 * math.sin(f * .37 + q + x), .08 * math.sin(f * .31 + q)), -1, n)
        for s_, l in K_eyes(K):
            for f in range(-1, n + 1): v = clamp((f - ig) / 2) * (1.0 + 1.6 * hit(f, ig + 1, 3)) * (.35 if f == ig + 3 else 1); s_.default_value = 45 * v + .01; l.energy = .10 * v * 1.3; s_.keyframe_insert('default_value', frame=f); l.keyframe_insert('energy', frame=f)
    shoot(c, lambda f: mix3((-1.0, -17.4, .34), (-.05, -16.1, .46), ease(f, -8, n + 6, 2)), lambda f: mix3((.1, -11, 1.0), (.10, -11, 1.38), ease(f, -4, 34, 2)), -1, n, focus=lambda f: lerp(5.6, 4.3, f / n))
    moonlight(7, (.12, -.93, -.40)); light('AREA', (-5, -19, 4.5), (.30, .45, 1), 260, 4, (0, -11, 1)); light('AREA', (4.5, -17, 2.2), (1, .60, .30), 170, 1.2, (.3, -11.4, 1.1)); return c
def K_eyes(K): return K['eyes']

def glare(n):
    c = camera(75, 1.6, 1); K = teacher('chalk'); w = arm_pose(K, -1, (.14, -.10, -.12), (.10, -.30, .10), GRIP); ruler(w, (0, -.03, -.09), (0, PI / 2 + .3, 0)); sky((-.35, .93, .20), moon_r=90, moon_power=2.0)
    wm = glow('w', (1, .45, .12), 1.6); [prim('box', 'win', wm, (x, 9, z), size=(.9, .02, 1.3)) for x, z in ((-2.6, 1.7), (-1.5, 1.7), (2.4, 1.6), (3.5, 1.6))]; grd = ground(30, 160, lambda x, y: dune(x, y) * .5 - .1); hold(K['head'], 'rotation_euler', lambda f: (lerp(.62, -.10, ease(f, 1, 9, 2.5)), .16 * ease(f, 10, 13), .28 * (1 - ease(f, 1, 9)) - .05), -1, n); hold(K['jaw'], 'rotation_euler', lambda f: (.04 + .34 * ease(f, 9, 11) - .24 * ease(f, 13, 15), 0, 0), -1, n)
    for s_, l in K['eyes']:
        for f in range(-1, n + 1): v = clamp((f - 7) / 2) * (1 + 2.2 * hit(f, 9, 2.5)) * (.3 if f == 10 else 1); s_.default_value = 45 * v + .01; l.energy = .10 * v; s_.keyframe_insert('default_value', frame=f); l.keyframe_insert('energy', frame=f)
    hold(K['arm'][-1], 'rotation_euler', lambda f: (lerp(.7, 0, out(f, 8, 13)) + .12 * hit(f, 14, 1.5), 0, 0), -1, n); shoot(c, lambda f: mix3((.34, -1.62, 1.55), (.12, -1.12, 1.62), ease(f, -6, n + 2, 2)), lambda f: (.0, -.10, 1.66), -1, n, focus=lambda f: float(np.linalg.norm(V(*mix3((.34, -1.62, 1.55), (.12, -1.12, 1.62), ease(f, -6, n + 2, 2))) - V(0, -.13, 1.66))))
    light('AREA', (-1.4, 1.6, 2.7), T.MOON, 90, .6, (0, 0, 1.6)); light('AREA', (1.5, 1.0, 1.9), (1, .5, .2), 26, .4, (0, 0, 1.6)); light('AREA', (1.1, -1.6, 2.3), (1, .72, .48), 13, .5, (0, 0, 1.62)); light('AREA', (-1.5, -1.4, 1.2), (.3, .5, 1), 9, .7, (0, 0, 1.6)); return c

LANDERS = dict(red=(0, 0, 0, 0), blue=(-1.45, .8, 0, .35), green=(1.45, .9, 0, -.35))
def drop(n):
    c = camera(30, 4, 3.4); ground(90, 420, lambda x, y: dune(x, y) * np.clip(np.hypot(x / 5, y / 5) - 1, 0, 1)); mesas([(-70, 150, 26, 34), (74, 170, 34, 44), (10, 260, 50, 30)]); sky((.10, .95, .22), moon_r=130, moon_power=2.4); rock((3.6, 2.6, 0), .9, 3); rock((-4.2, 3.4, 0), 1.3, 1); cactus((-6.4, 9, .2), 5.6); cactus((7.4, 11, .3), 6.4, seed=.6)
    for k, (x, y, z, r) in LANDERS.items():
        g = T.LAND[k]; J = CROUCH if k == 'red' else {a[:-1] + {'L': 'R', 'R': 'L'}[a[-1]] if a[-1] in 'LR' else a: (-v[0], v[1], v[2]) for a, v in CROUCH.items()} if k == 'blue' else CROUCH; N = ninja(J, k, (x, y, 0), r, seed=x, wind=(.5, .75, .10), hands=dict(R=GRIP if k == 'red' else OPEN), back=k != 'red')
        if k == 'red': katana(N['wrist']['R'], (0, -.03, -.09), (0, PI / 2 + .35, 0))
        hold(N['root'], 'location', lambda f, g=g: (x, y + (g - f) * .05 * (f < g), max(0, (g - f)) * .92 if f < g else -.10 * hit(f, g, 2.2) * math.cos((f - g) * .5)), -1, n); hold(N['root'], 'rotation_euler', lambda f, g=g: (.16 * hit(f, g, 3) - .35 * clamp((g - f) / 6), 0, r), -1, n); hold(N['head'], 'rotation_euler', lambda f, g=g: (lerp(.55, -.12, ease(f, g + 3, g + 11, 2.5)), 0, 0), -1, n)
    go_live(); shoot(c, lambda f: mix3((.6, -3.9, .30), (.1, -2.95, .40), ease(f, -4, n + 6, 2)), lambda f: mix3((0, 0, 1.15), (0, 0, .80), out(f, 0, 14, 2)), -1, n, focus=lambda f: 3.1); moonlight(4.5, (-.10, -.93, -.36)); light('AREA', (3.4, -3.8, 2.2), (1, .58, .28), 210, .9, (0, 0, .8)); light('AREA', (-4, -3, 3), (.3, .45, 1), 120, 2.5, (0, 0, .8)); return c

def blade(n):
    c = camera(85, 2.2, .8); N = ninja(AIMING, 'red', headrot=(.0, 0, 0), wind=(.8, .4, .1), back=False); h = V(*AIMING['head']); K = katana(None); sky((-.4, .9, .15), moon_r=80, moon_power=1.5); grd = ground(30, 120, lambda x, y: dune(x, y) * .5 - .1); mark('b0', K, (0, 0, .14)); mark('b1', K, (0, .055, .88)); Q = Matrix(((0, 0, 1), (0, 1, 0), (-1, 0, 0))).to_quaternion(); K.rotation_mode = 'QUATERNION'; K.rotation_quaternion = Quaternion((0, 1, 0), -.10) @ Quaternion((1, 0, 0), -.95) @ Q
    hold(K, 'location', lambda f: (h[0] + lerp(-1.20, -.50, ease(f, -2, 13, 2.2)), h[1] - .245, h[2] - .050 - .010 * (1 - out(f, 0, 12))), -1, n); hold(N['head'], 'rotation_euler', lambda f: (lerp(.20, -.02, ease(f, 1, 11)), .04, lerp(.10, 0, ease(f, 1, 12))), -1, n)
    go_live(); eye = lambda f: mix3((h[0] + .22, h[1] - 1.05, h[2] - .02), (h[0] + .05, h[1] - .86, h[2] + .02), ease(f, -4, n + 4, 2)); shoot(c, eye, lambda f: (h[0], h[1] - .1, h[2] + .002), -1, n, focus=lambda f: float(np.linalg.norm(V(*eye(f)) - h)) - .11)
    light('AREA', (-.9, 1.0, 2.3), T.MOON, 60, .5, tuple(h)); light('AREA', (1.0, -1.3, 2.1), (1, .66, .40), 14, .35, tuple(h)); s = light('AREA', (0, -1.5, 1.2), (.75, .88, 1), 30, .30, tuple(h)); hold(s, 'location', lambda f: (lerp(-1.6, 1.8, ease(f, 3, 15, 1.6)), -1.4, 2.3), -1, n); light('AREA', (-1.3, -.9, 1.3), (.3, .5, 1), 10, .6, tuple(h)); return c

def flash(f): return max([hit(f + .01, s, .75) for s in T.SHOTS_AT] + [0])
def burst(n):
    c = camera(40, 2.8, 2); N = ninja(AIMING, 'blue', (0, 0, 0), 0, hands=dict(L=GRIP, R=GRIP), wind=(-.3, .85, .12)); g = rifle(N['root'], (-.10, -.30, 1.30)); ground(60, 260, lambda x, y: dune(x, y) * np.clip(np.hypot(x / 4, y / 4) - 1, 0, 1)); mesas([(-60, 120, 26, 30), (34, 160, 34, 36)]); sky((-.75, .62, .16), moon_r=80, moon_power=2.0); cactus((-3.4, 6.5, 0), 4.8); cactus((3.6, 9, 0), 5.6, seed=.5); rock((-2.2, 3.4, 0), .8, 2)
    K = lambda f: max([hit(f, s, 1.3) for s in T.SHOTS_AT] + [0]); hold(g, 'location', lambda f: (-.10, -.30 + .040 * K(f), 1.30 + .008 * K(f)), -1, n); hold(g, 'rotation_euler', lambda f: (-.035 * K(f) - .02 * out(f, 2, 18), 0, .01 * math.sin(f * 2)), -1, n); hold(N['root'], 'location', lambda f: (0, .018 * K(f), 0), -1, n); hold(N['head'], 'rotation_euler', lambda f: (.10 + .03 * K(f), .10, .02 * math.sin(f)), -1, n)
    fm = glow('flash', (1, .62, .22), 0); st = fm.node_tree.nodes['Emission'].inputs['Strength']; r = np.random.default_rng(2); mz = empty('mz', (0, -.67, .078), parent=g); mark('muzzle', mz); lb = light('POINT', (0, -.16, 0), (1, .60, .25), 0, .05, parent=mz)
    for i, s in enumerate(T.SHOTS_AT):
        ms = [tube([(0, 0, 0, .020), (0, -.10, 0, .050), (0, -.30 * r.uniform(.8, 1.2), 0, .030), (0, -.50 * r.uniform(.7, 1.2), 0, .002)], 14, 10)]
        for k in range(6): a = k / 6 * 2 * PI + r.uniform(-.3, .3); L = r.uniform(.12, .28); d = V(math.cos(a), -.7, math.sin(a)); ms.append(tube([(0, -.01, 0, .016), (*(d * L * .45), .022), (*(d * L), .001)], 10, 8))
        o = mesh('fl', join(*ms), fm, parent=mz); hold(o, 'hide_render', lambda f, s=s: not (s <= f <= s + 0), -1, n)
    for f in range(-1, n + 1): v = flash(f); st.default_value = 50; lb.data.energy = 42 * v; lb.data.keyframe_insert('energy', frame=f)
    br = M('brass', metal_mat, 'brass', (.92, .58, .20), .18, .2); src = prim('cyl', 'shell', br, size=(.0115, .0115, .044), bevel=.0015, n=20)
    for i, s in enumerate(T.SHOTS_AT):
        o = src.copy(); bpy.context.scene.collection.objects.link(o); v = V(-1.5 + r.uniform(-.3, .3), .35 + r.uniform(-.3, .3), 2.1 + r.uniform(-.3, .3)); p0 = V(-.13, -.32, 1.385); w = r.uniform(6, 14, 3); hold(o, 'location', lambda f, s=s: tuple(p0 + v * max(0, f - s) / 24 + V(0, 0, -4.9) * (max(0, f - s) / 24) ** 2) if f >= s else (0, 5, -3), -1, n); hold(o, 'rotation_euler', lambda f, s=s: tuple(w * (f - s) / 24 * 3), -1, n)
    src.location = (0, 5, -3); go_live(); shoot(c, lambda f: mix3((-1.25, -2.0, 1.16), (-1.02, -1.72, 1.24), ease(f, -4, n + 4, 1.6)), lambda f: (-.06, -.34, 1.38), -1, n, focus=lambda f: 1.75)
    moonlight(6, (.55, -.70, -.45)); light('AREA', (1.6, 2.0, 2.8), T.MOON, 160, .8, (0, 0, 1.3)); light('AREA', (-2.2, -2.6, 2.4), (.32, .48, 1), 60, 1.4, (0, 0, 1.2)); return c

def swarm(n):
    c = camera(24, 3.2, 1.6); S = school(1.4); ground(80, 460, lambda x, y: flat(x, y) + .012 * np.sin(y * 9 + fbm(np.stack([x, y, x * 0], -1), .8, 3) * 6) * (np.hypot(x, y + 8) < 7), at=(0, -7)); sky((-.5, .8, .5), moon_r=70); light('AREA', (0, -.6, 1.7), (1, .50, .18), 900, 1.8, (0, -8, 0)); moonlight(3.5, (.5, -.75, -.5)); light('AREA', (4, -13, 3.4), (.3, .45, 1), 110, 2, (0, -8, 0)); r = np.random.default_rng(8); sh = {}; R = []
    for i in range(22):
        lane = (i % 7 - 3) * .52 + r.uniform(-.12, .12); y0 = -1.2 - r.uniform(0, .5) + (i // 7) * 2.3 - (i % 2) * .7 - (3 if i < 7 else 0) * .7; v = r.uniform(.20, .27); s = r.uniform(.9, 1.15); b = sharpener(s=s, share=sh); ph = r.uniform(0, 6); R.append(b)
        def pos(f, lane=lane, y0=y0, v=v, ph=ph): y = y0 - v * (f + 2); fan = clamp((-y) / 7); return (lane * lerp(.42, 1.25, fan) + .05 * math.sin(f * .5 + ph), y, 0)
        hold(b['root'], 'location', pos, -1, n); hold(b['root'], 'rotation_euler', lambda f, ph=ph, lane=lane: (0, 0, .13 * math.sin(f * .5 + ph + .8) + lane * .10), -1, n)
        for f in range(-1, n + 1): scuttle(b, f, ph, 1.25)
    J = sharpener(s=1.15, share=sh); a, b_ = 13, n - 1                                # the brave one: it jumps at the lens
    def leap(f): t = clamp((f - a) / (b_ - a)); y = lerp(-3.6 - .24 * 0, -6.0, clamp((f + 1) / (a + 1))) if f < a else lerp(-6.0, -9.12, t); return (lerp(.75, .5, clamp(f / a)) if f < a else lerp(.5, .05, t), y, 0 if f < a else .62 * math.sin(t * PI * .62) - .10 * t)
    hold(J['root'], 'location', leap, -1, n); hold(J['root'], 'rotation_euler', lambda f: (-.35 * clamp((f - a) / 6), .10 * math.sin(f * .5), lerp(.10, 0, clamp((f - a) / 5))), -1, n)
    for f in range(-1, n + 1): scuttle(J, f, 1.0, 1.3)
    for f in range(a, n + 1):
        t = clamp((f - a) / 5)
        for hip, knee, x, y in J['legs']: hip.rotation_euler = (0, -x * .5 * t, x * y * -.5 * t); knee.rotation_euler = (0, -x * .9 * t, 0); hip.keyframe_insert('rotation_euler', frame=f); knee.keyframe_insert('rotation_euler', frame=f)
    shoot(c, lambda f: (0 + .02 * math.sin(f), lerp(-9.0, -9.6, f / n), .30), lambda f: (0, -5, lerp(.42, .50, f / n)), -1, n, focus=lambda f: max(.42, min(1.9, abs(leap(f)[1] + lerp(9.0, 9.6, f / n)) - .2)), roll=lambda f: .03 * math.sin(f * .2)); return c

HS = 2.7
def master():                                                   # the way the dragon climbs out, from deep under the school yard to the sky
    return smooth_path([(1.5, 30, -34), (1.5, 30, -20), (1.0, 30, -8), (.6, 31, 2), (-.4, 32.2, 9.5), (-.2, 30.8, 15.5), (.6, 26.6, 19.6), (.9, 22.6, 20.6)], 400)
def erupt(n):
    c = camera(23, 0); S = school(1.0); ground(150, 460, flat); mesas([(-120, 190, 30, 42), (95, 240, 40, 50), (170, 170, 26, 34)]); sky((.02, .95, .36), moon_r=175, moon_power=2.2); cactus((-10.5, -5, 0), 5.6); cactus((9.6, -9, 0), 3.6, ((.5, 1, .4),), .22, 1.0); [rock((x, y, 0), s, i) for i, (x, y, s) in enumerate([(4.4, -13, .7), (-5.6, -12, 1.0), (13, -1, 2.0)])]
    M_ = master(); d = np.concatenate([[0], np.linalg.norm(np.diff(M_, axis=0), axis=1).cumsum()]); Lt = d[-1]; L = 34.0
    def path(f):
        u = T.dragon_up(f); e = lerp(Lt - 32, Lt, u); q = np.linspace(0, e, 260); P = np.stack([np.interp(q, d, M_[:, i]) for i in range(3)], -1); k = np.clip((P[:, 2] - 2) / 18, 0, 1) ** 1.3; P[:, 0] += k * (2.0 * math.sin(f * .10 + .4) - 1.2); P[:, 1] -= k * 2.2 * ease(f, T.ROAR_AT - 2, T.ROAR_AT + 8) - k * 2.4 * ease(f, T.ROAR_AT - 9, T.ROAR_AT - 1) * (1 - ease(f, T.ROAR_AT - 1, T.ROAR_AT + 7)); return P
    rad = lambda t: np.interp(t, [0, .45, .62, .74, .84, .93, 1], [3.4, 3.4, 3.5, 3.0, 2.2, 1.75, 1.62]); hot = lambda f, x: 9 * clamp((f - T.ROAR_AT + 6) / 9) * np.exp(-((x - lerp(L * .55, L, clamp((f - T.ROAR_AT + 6) / 9))) / 5.0) ** 2) + 2.2 * clamp((f - T.ROAR_AT) / 6) * (x > L * .5); B = Scaled('body', L, rad, path, lambda f: (0, 1, .15), N=34, spike=.55, heat=hot)
    D = dragon_head(None, HS); hd = D['root']; hd.rotation_mode = 'QUATERNION'; mark('mouth', hd, (0, -1.35, -.38)); mark('ahead', hd, (0, -2.35, -.45))
    def pose(f): C, Tn, S_, U = B.at(f, L); look_ = V(*mix3((0, -.55, .85), (-.10, -1, -.18), ease(f, 10, 22))); look_ = look_ + (V(-.30, -1.0, .30) - look_) * ease(f, T.ROAR_AT, T.ROAR_AT + 7); look_ = look_ / np.linalg.norm(look_); q = (-Vector(look_)).to_track_quat('Y', 'Z') @ Quaternion((0, 1, 0), .10 * math.sin(f * .2)); return V(*C), q
    hold(hd, 'rotation_quaternion', lambda f: pose(f)[1], -1, n); hold(hd, 'location', lambda f: tuple(pose(f)[0] - np.array(pose(f)[1].to_matrix()) @ V(0, .95, .12) * HS), -1, n); jw = lambda f: .10 + .72 * ease(f, T.ROAR_AT - 1, T.ROAR_AT + 5) + .05 * math.sin(f * 1.7) * ease(f, T.ROAR_AT, T.ROAR_AT + 5); hold(D['jaw'], 'rotation_euler', lambda f: (jw(f), 0, 0), -1, n)
    tm = bpy.data.materials['throat'].node_tree.nodes['Emission'].inputs['Strength']; big = light('POINT', (0, -3.4, -.3), (1, .42, .10), 0, 1.0, parent=hd)
    for f in range(-1, n + 1): k = clamp((f - T.ROAR_AT + 3) / 8) * (1 + .12 * math.sin(f * 2.3)); tm.default_value = 60 * k + .01; D['throat'].data.energy = 900 * k; big.data.energy = 60000 * T.fire_up(f) * (1 + .16 * math.sin(f * 1.9)); tm.keyframe_insert('default_value', frame=f); D['throat'].data.keyframe_insert('energy', frame=f); big.data.keyframe_insert('energy', frame=f)
    for q in (1, -1):
        def wp(f, q=q): C, Tn, S_, U = B.at(f, L * .66); o = ease(f, 13, 27, 2.2); return dict(open=o, flap=.55 * math.sin((f - 16) * .24) * (1 - .55 * ease(f, 28, 40)) * ease(f, 12, 18), root=C + V(q * 2.3, 1.2, .6), out=V(q, 0, 0), up=V(0, 0, 1), back=V(0, 1, 0), size=lerp(.8, 1.02, o))
        Wing(wp); g = T.CLAWS[q > 0]; ct = V(q * 4.0, 11.2 + q * .8, 5.75)
        def arm(f, q=q, g=g): C, Tn, S_, U = B.at(f, L * .62); t = ease(f, g - 8, g, 2.2); w = lerp(V(q * 6.5, 22, 16 + 0 * f), ct + V(0, 0, .30), t) if f < g else ct + V(0, 0, .30 - .12 * hit(f, g, 3)); w = lerp(C + V(q * 3, -2, -8), w, clamp((f - g + 13) / 6)); a = C + V(q * 2.2, -1.0, .4); e = (a + w) / 2 + V(q * 3.2, .8, 1.2 + 2.4 * (1 - t)); return smooth_path([a, lerp(a, e, .55) + V(0, 0, .3), e, lerp(e, w, .55), w], 60)
        Scaled('arm', 15.5, lambda t: np.interp(t, [0, .35, .6, .66, .9, 1], [1.5, 1.35, .95, 1.0, .74, .80]), arm, lambda f: (0, .3, 1), N=22, belly=0, s0=2, seed=3); K = claw('claw', None, 2.0, .50); hold(K, 'location', lambda f, arm=arm: tuple(arm(f)[-1]), -1, n); hold(K, 'rotation_euler', lambda f, g=g, q=q: (lerp(-.9, .14, ease(f, g - 5, g, 2)), -q * .42 * ease(f, g - 3, g), -q * .15), -1, n)
    go_live(); shoot(c, lambda f: mix3((-1.6, -19.5, 1.15), (-2.6, -21.5, 1.25), ease(f, -4, n, 2)), lambda f: mix3((0, 0, 6.0), (-.2, 0, 9.4), ease(f, 2, 26, 2)), -1, n); moonlight(6, (-.02, -.93, -.45)); light('AREA', (18, -26, 16), (.26, .40, 1), 3200, 12, (0, 12, 8)); light('AREA', (-16, 8, 5), (1, .45, .15), 2600, 4, (0, 28, 14)); return c

def roar(n):
    c = camera(30, 5.6, 7); D = dragon_head(None, 2.2); hd = D['root']; mark('mouth', hd, (0, -1.0, -.36)); mark('ahead', hd, (0, -2.0, -.52)); ez = lambda f: ease(f, -3, 9, 2); hold(hd, 'location', lambda f: tuple(lerp(V(.5, 2.4, .9), V(0, -.5, 0), ez(f)) + V(.03 * math.sin(f * 2.1), 0, .04 * math.sin(f * 2.9)) * clamp((f - 4) / 4)), -1, n); hold(hd, 'rotation_euler', lambda f: (lerp(.46, .20, ez(f)) + .02 * math.sin(f * 1.7), lerp(.18, -.05, ez(f)), lerp(-.34, .07, ez(f))), -1, n); hold(D['jaw'], 'rotation_euler', lambda f: (.12 + .62 * ease(f, 2, 9, 2) + .035 * math.sin(f * 2.3), 0, 0), -1, n)
    tm = bpy.data.materials['throat'].node_tree.nodes['Emission'].inputs['Strength']; big = light('POINT', (0, -3.0, -1.1), (1, .40, .09), 0, .6, parent=hd)
    for f in range(-1, n + 1): k = clamp((f - 3) / 7) ** 2 * (1 + .15 * math.sin(f * 2.2)); tm.default_value = 50 * k + .01; D['throat'].data.energy = 420 * k; big.data.energy = 1100 * clamp((f - T.FIRE_AT) / 5); [o.keyframe_insert(a, frame=f) for o, a in ((tm, 'default_value'), (D['throat'].data, 'energy'), (big.data, 'energy'))]
    B = Scaled('body', 16, lambda t: np.interp(t, [0, .7, .9, 1], [2.6, 1.9, 1.5, 1.42]), lambda f: smooth_path([(1.0, 16, -7), (1.6, 12, -3.4), (.8, 7.2, .3), tuple(V(*hd_at(f)))], 80), lambda f: (0, .2, 1), N=32, spike=.6, heat=lambda f, x: 7 * clamp((f - 2) / 6) * np.exp(-((x - lerp(8, 16, clamp((f - 1) / 7))) / 3.4) ** 2))
    for q in (1, -1): Wing(lambda f, q=q: dict(open=.95, flap=.18 * math.sin(f * .16 + .5), root=V(q * 2.6, 13.5, -2.0), out=V(q, 0, 0), up=V(0, 0, 1), back=V(0, 1, 0), size=.75))
    sky((.16, .96, .16), moon_r=120, moon_power=2.0); go_live(); shoot(c, lambda f: mix3((1.7, -9.4, -.9), (.45, -8.0, -.25), ease(f, -4, n, 1.6)), lambda f: (0, -2.0, lerp(.10, -.35, f / n)), -1, n, lens=lambda f: lerp(33, 29, f / n), focus=lambda f: 7.0, roll=lambda f: .05); moonlight(5, (-.2, -.9, -.4)); light('AREA', (-7, 4, 6), T.MOON, 1900, 3, (0, 0, 0)); light('AREA', (6, -7, 5), (.95, .55, .32), 620, 2.5, (0, -1, 0)); light('AREA', (-5, -8, -3), (.25, .4, 1), 300, 3, (0, -1, 0)); return c
def hd_at(f): ez = ease(f, -3, 9, 2); return lerp(V(.5, 2.4, .9), V(0, -.5, 0), ez) + V(0, 2.1, .1)

WORDS = [('NINJAS', 'ninjas', (-.88, 1.68), 1.18, 0), ('VS', 'vs', (1.80, 1.68), 1.18, 1), ('MEGA', 'mega', (0, .24), 2.25, 0), ('DRAGONS', 'dragons', (0, -1.40), 1.66, 0)]
FONT = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
def title(n):
    c = camera(40, 2.0, 9.6); fm = Mat('face'); nz = fm.noise(1.1, 10, .68); sc = fm.noise(1, 9, .75, vec=fm.node('Mapping', {'Vector': fm.co(), 'Rotation': (0, .4, .0), 'Scale': (1.0, 9, 22)})); dn = fm.vor(3.3, 'SMOOTH_F1'); e = fm.node('NewGeometry').outputs['Pointiness']; rust = fm.ramp(nz, [(.56, 0.0), (.66, .9)]); col = fm.mix(rust, fm.mix(sc, (.95, .80, .56), (.60, .47, .30)), (.17, .055, .022)); face = fm.done(fm.pbr(col, fm.math('ADD', fm.math('MULTIPLY', rust, .38), fm.math('MULTIPLY_ADD', sc, .30, .16)), fm.math('SUBTRACT', 1.0, fm.math('MULTIPLY', rust, .55)), normal=fm.bump(fm.math('ADD', fm.math('MULTIPLY', dn, .8), fm.math('ADD', fm.math('MULTIPLY', sc, .35), fm.math('MULTIPLY', nz, .8))), .45, .03)))
    red = Mat('redm'); rn = red.noise(1.4, 10, .7); rk = red.ramp(rn, [(.54, 0.0), (.60, 1.0)]); a_ = red.pbr((.42, .012, .008), .24, .35, normal=red.bump(rn, .3, .03), Coat_Weight=.8, Coat_Roughness=.12); b_ = red.pbr((.20, .15, .11), .4, 1.0, normal=red.bump(rn, .5, .03)); redm = red.done(red.node('MixShader', {0: rk, 1: a_, 2: b_}).outputs[0]); W = {}
    for s, k, (x, z), size, _ in WORDS:
        o = text(s, (x, 0, z - size * .36), size, None or face, depth=.16, bevel=.030, font=FONT); o.data.bevel_resolution = 3; o.data.space_character = .98; o.data.resolution_u = 24
        if k == 'vs': o.data.materials[0] = redm
        b = text(s, (0, .13, 0), size, redm if k != 'vs' else M('gunblack', metal_mat, 'gunblack', (.050, .052, .058), .30, .35, (.02, .015, .012)), depth=.10, bevel=.075, font=FONT, rot=(0, 0, 0)); b.parent = o; b.location = (0, 0, -.16); b.data.space_character = .98; W[k] = o; g = T.SLAM[k]; p0 = Vector(o.location); big = k in ('mega', 'dragons')
        def at(f, g=g, p0=p0): t = clamp((g - f) / 5); q = p0.copy(); q.y -= 9.5 * t ** 1.2 + 0; q.y += .30 * hit(f, g, 1.6) * math.cos((f - g) * 1.1); q.z += .5 * t; return q
        hold(o, 'location', at, -1, n); hold(o, 'rotation_euler', lambda f, g=g: (PI / 2 + .55 * clamp((g - f) / 5), 0, .22 * clamp((g - f) / 5)), -1, n); hold(o, 'hide_render', lambda f, g=g: f < g - 5, -1, n); hold(b, 'hide_render', lambda f, g=g: f < g - 5, -1, n)
    KA = katana(None); mark('b0', KA, (0, 0, .14)); mark('b1', KA, (0, .055, .88)); KA.scale = (8.6,) * 3; KA.rotation_mode = 'QUATERNION'; KA.rotation_quaternion = Quaternion((0, 1, 0), PI / 2 - .46) @ Quaternion((0, 0, 1), PI / 2 + .35); hold(KA, 'location', lambda f: tuple(lerp(V(-15.5, .62, -7.9), V(-3.75, .62, -2.02), ease(f, T.SLASH - 8, T.SLASH, 2.6))), -1, n); hold(KA, 'hide_render', lambda f: f < T.SLASH - 9, -1, n); [hold(o, 'hide_render', lambda f: f < T.SLASH - 9, -1, n) for o in KA.children]
    rm = Mat('wallr'); n1 = rm.noise(.5, 10, .65); n2 = rm.vor(.6, 'DISTANCE_TO_EDGE', vec=rm.node('VectorMath', {0: rm.co(), 1: rm.node('TexNoise', {'Scale': 1.2, 'Detail': 5.0}).outputs[1]}, operation='ADD').outputs[0]); cr = rm.ramp(n2, [(0, 1.0), (.045, 0.0)]); s_ = rm.pbr(rm.ramp(n1, [(.35, (.018, .013, .014)), (.7, (.085, .055, .045))]), .75, normal=rm.bump(rm.math('ADD', n1, rm.math('MULTIPLY', cr, -.6)), .9, .16)); em = rm.node('Emission', {'Color': (1, .20, .02), 'Strength': rm.math('MULTIPLY', cr, rm.math('MULTIPLY', rm.ramp(rm.noise(.45, 4), [(.50, 0.0), (.74, 1.0)]), 2.6))}); wall = rm.done(rm.node('AddShader', {0: s_, 1: em.outputs[0]}).outputs[0]); X, Z = np.meshgrid(np.linspace(-13, 13, 240), np.linspace(-8, 9, 160), indexing='ij'); P = np.stack([X.ravel(), np.full(X.size, 4.2), Z.ravel()], -1); cl = cells(P, .55, 2); P[:, 1] += -.9 * (cl[:, 1] - cl[:, 0]).clip(0, .5) + fbm(P, .8, 5) * .5; mesh('wall', grid(P.reshape(240, 160, 3)[:, ::-1], False), wall)
    kl = light('AREA', (-5, -7, 6), (1, .80, .58), 900, 1.6, (0, 0, .3)); light('AREA', (7, -2.5, -3.5), (1, .34, .08), 900, 1.4, (0, 0, .2)); light('AREA', (-7, .5, -2.5), (1, .30, .06), 520, 1.2, (0, 0, 0)); light('AREA', (2, 1.9, 6), T.MOON, 700, 2, (0, 0, .5)); sw = light('AREA', (0, -4, 1), (1, .95, .85), 0, .5, (0, 0, 0)); hold(sw, 'location', lambda f: (lerp(-9, 9, ease(f, 34, 54, 1.4)), -4.5, 2.2), -1, n)
    for f in range(-1, n + 1): sw.data.energy = 700 * math.sin(PI * clamp((f - 34) / 20)); sw.data.keyframe_insert('energy', frame=f)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.020, .016, .022, 1); shoot(c, lambda f: mix3((.9, -9.6, -.55), (0, -10.8, .10), ease(f, -4, n, 1.8)), lambda f: mix3((.1, 0, .12), (0, 0, .16), f / n), -1, n, focus=lambda f: 9.7); return c

def cam_meta(c, f):
    s = bpy.context.scene; s.frame_set(f); dg = bpy.context.evaluated_depsgraph_get(); e = c.evaluated_get(dg); return dict(cam=[list(r) for r in e.matrix_world], lens=e.data.lens, focus=e.data.dof.focus_distance, fstop=e.data.dof.aperture_fstop if e.data.dof.use_dof else 0, marks={k: list(o.evaluated_get(dg).matrix_world.translation) for k, o in MARKS.items()})
BLUR = dict(moon=0, chalk=.45, glare=.4, blade=.45, title=.5)
def run(name, frames, w, h, spp, outdir):
    os.makedirs(outdir, exist_ok=True); todo = [f for f in frames if not os.path.exists(f'{outdir}/{f:04d}.exr')]
    if not todo: return
    import time; t0 = time.time(); s = scene(w, h, spp, blur=BLUR.get(name, .5)); c = globals()[name](LEN[name]); s.view_layers[0].use_pass_mist = True; m = s.world.mist_settings; m.start, m.depth, m.falloff = 0, 400, 'LINEAR'; im = s.render.image_settings; im.media_type = 'MULTI_LAYER_IMAGE'; im.file_format = 'OPEN_EXR_MULTILAYER'; im.color_depth = '16'; im.exr_codec = 'ZIP'; print('BUILT', name, round(time.time() - t0, 1), flush=True)
    for f in todo:
        t = time.time(); c0 = os.times(); meta = cam_meta(c, f); json.dump(meta, open(f'{outdir}/{f:04d}.json', 'w')); s.render.filepath = f'{outdir}/{f:04d}.tmp.exr'; bpy.ops.render.render(write_still=True); os.rename(f'{outdir}/{f:04d}.tmp.exr', f'{outdir}/{f:04d}.exr'); c1 = os.times(); print('FRAME', name, f, 'wall %.1f cpu %.1f' % (time.time() - t, c1.user - c0.user + c1.system - c0.system), flush=True)
if __name__ == '__main__':                                      # scenes.py shot[,shot] first last step width height samples outdir
    a = sys.argv[1:]
    for k in a[0].split(','): run(k, range(int(a[1]), min(int(a[2]), LEN[k]), int(a[3])), int(a[4]), int(a[5]), int(a[6]), f'{a[7]}/{k}')
