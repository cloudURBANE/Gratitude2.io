"""Cars for the streets of Zenith City: an ordinary sedan, a small crossover, a crew cab pickup, a hatchback and a minivan of the 2010s.
The flank is one sheet that runs from the middle of the front bumper round the corner, along the doors and round to the middle of the rear bumper: a line in plan, pushed in and out by a
profile. a is the way along that line in metres, z the height. Wheel arches, lamps, grille and plate are cut out of the sheet and set back into it. Hood, deck and roof are height fields that meet it;
the cabin is a second sheet between the belt line and the roof. Every corner gets the true normal of its sheet, so nothing looks folded. A car is built once for each kind and level of detail, then set down with its own paint, dirt and snow."""
from kit import *
from mathutils.geometry import delaunay_2d_cdt
# what stands in the way of people and bullets: length, width, the cabin from x to x, its height
SOLID = dict(sedan=(4.75, 1.84, -.98, .10, 1.46), suv=(4.7, 1.90, -1.95, .18, 1.72), pickup=(5.7, 1.98, -.68, .50, 1.84), hatch=(4.3, 1.78, -1.7, .2, 1.48), van=(5.1, 1.98, -2.2, .6, 1.75))
# plan: half the outline from the middle of the nose to the middle of the tail. top: the upper edge of the sheet over x. crown: how much higher the hood stands in its middle. side, nose, tail: how far the sheet lies inside the outline over its height, 0 to 1
# cab: ten pairs of corners, on the body and under the roof, from the middle of the windscreen back to the middle of the rear window. roof: its height over x
SEDAN = dict(axles=(1.42, -1.36), wr=.330, sill=.215, arch=.050,
  plan=((2.375, 0), (2.365, .30), (2.31, .56), (2.15, .765), (1.88, .872), (1.42, .912), (.7, .918), (-.3, .920), (-1.36, .914), (-1.85, .878), (-2.17, .775), (-2.33, .56), (-2.385, .30), (-2.395, 0)),
  top=((-2.4, 1.00), (-2.2, 1.022), (-1.7, 1.03), (-.9, .985), (0, .945), (.8, .922), (1.3, .895), (1.8, .835), (2.1, .765), (2.3, .70), (2.4, .672)), low=((-2.4, .30), (-2.0, .235), (-1.6, .215), (1.7, .20), (2.1, .185), (2.4, .20)),
  crown=((-2.4, .01), (-2.0, .035), (-1.5, .05), (.8, .10), (1.5, .085), (2.0, .055), (2.4, .012)),
  side=((0, .062), (.08, .030), (.26, .010), (.44, .012), (.60, .010), (.745, 0), (.80, .010), (.92, .040), (1, .085)), nose=((0, .10), (.12, .035), (.34, 0), (.56, .012), (.72, .045), (.88, .105), (1, .175)), tail=((0, .13), (.12, .05), (.34, .0), (.50, .008), (.56, .050), (.80, .062), (.94, .045), (1, .075)),
  cab=(((1.24, 0), (.33, 0)), ((1.18, .42), (.295, .30)), ((.95, .735), (.16, .515)), ((.78, .800), (.03, .565)), ((-.12, .845), (-.20, .588)), ((-.20, .845), (-.27, .588)), ((-1.22, .800), (-1.00, .555)), ((-1.62, .70), (-1.22, .485)), ((-1.87, .42), (-1.33, .28)), ((-1.93, 0), (-1.36, 0))),
  roof=((-1.4, 1.345), (-1.1, 1.405), (-.4, 1.458), (.0, 1.452), (.33, 1.405)),
  rows=(.10, .24, .42, .50, .57, .745, .82, .91), doors=(((.93, 1.0), (.99, .72), (1.0, .42), (.97, .05)), ((-.16, 1.0), (-.17, .05)), ((-1.05, 1.0), (-1.08, .76), (-.98, .50), (-.84, .30), (-.80, .05))), handles=(-.02, -.92), lamp=((.40, .60, .672), (.62, .588, .715), (.92, .640, .800), (1.13, .705, .838)), rear=((.36, .80, .925), (.62, .775, .955), (.86, .775, .965), (1.12, .83, .950)),
  grille=((0, .50, .625), (.30, .505, .632), (.42, .53, .628)), intake=((0, .245, .40), (.45, .245, .40), (.60, .28, .37)), plate=(.70, .60), rail=False, cladding=False, wheel='five')
SUV = dict(axles=(1.40, -1.28), wr=.360, sill=.265, arch=.055,
  plan=((2.345, 0), (2.335, .32), (2.275, .60), (2.11, .80), (1.85, .895), (1.40, .930), (.7, .934), (-.4, .934), (-1.28, .928), (-1.80, .895), (-2.12, .80), (-2.28, .60), (-2.335, .32), (-2.345, 0)),
  top=((-2.4, 1.075), (-1.9, 1.09), (-1.2, 1.075), (0, 1.03), (.8, 1.01), (1.3, .99), (1.8, .945), (2.1, .885), (2.25, .83), (2.4, .79)), low=((-2.4, .38), (-2.0, .31), (-1.6, .275), (1.7, .265), (2.1, .245), (2.4, .27)),
  crown=((-2.4, .0), (-1.5, .03), (.8, .10), (1.5, .09), (2.0, .06), (2.4, .012)),
  side=((0, .060), (.08, .026), (.26, .006), (.44, .016), (.60, .010), (.745, 0), (.80, .010), (.92, .036), (1, .080)), nose=((0, .10), (.12, .035), (.32, 0), (.56, .010), (.74, .035), (.90, .085), (1, .145)), tail=((0, .12), (.10, .05), (.28, 0), (.44, .006), (.50, .045), (.75, .055), (1, .085)),
  cab=(((1.17, 0), (.34, 0)), ((1.11, .44), (.305, .32)), ((.90, .755), (.17, .560)), ((.74, .822), (.05, .615)), ((-.18, .868), (-.24, .640)), ((-.26, .868), (-.31, .640)), ((-1.62, .842), (-1.55, .615)), ((-1.98, .775), (-1.86, .575)), ((-2.20, .46), (-2.00, .34)), ((-2.23, 0), (-2.03, 0))),
  roof=((-2.1, 1.640), (-1.7, 1.682), (-.7, 1.715), (.05, 1.695), (.36, 1.640)),
  rows=(.10, .24, .42, .50, .62, .745, .82, .91), doors=(((.92, 1.0), (.98, .72), (.99, .42), (.95, .05)), ((-.22, 1.0), (-.23, .05)), ((-1.12, 1.0), (-1.12, .74), (-.97, .50), (-.80, .30), (-.76, .05))), handles=(-.08, -.98), lamp=((.44, .745, .815), (.66, .735, .860), (.95, .775, .930), (1.12, .845, .955)), rear=((.52, .90, 1.04), (.70, .845, 1.05), (.92, .845, 1.05), (1.14, .92, 1.035)),
  grille=((0, .60, .765), (.36, .605, .765), (.50, .65, .755)), intake=((0, .33, .52), (.46, .33, .52), (.62, .37, .47)), plate=(.92, .82), rail=True, cladding=True, wheel='ten')
PICKUP = dict(axles=(1.86, -1.70), wr=.405, sill=.40, arch=.060,
  plan=((2.85, 0), (2.845, .40), (2.80, .70), (2.67, .885), (2.40, .965), (1.86, .985), (.9, .986), (-.5, .986), (-1.70, .984), (-2.45, .975), (-2.74, .930), (-2.82, .80), (-2.845, .45), (-2.85, 0)),
  top=((-2.9, 1.225), (-1.0, 1.215), (0, 1.175), (1.0, 1.165), (1.6, 1.16), (2.3, 1.125), (2.6, 1.085), (2.75, 1.045), (2.9, 1.01)), low=((-2.9, .50), (-2.4, .46), (-1.8, .42), (2.0, .40), (2.6, .37), (2.9, .40)),
  crown=((-2.9, 0), (.0, .03), (1.0, .10), (2.0, .085), (2.5, .055), (2.9, .012)),
  side=((0, .045), (.08, .018), (.26, .004), (.44, .014), (.60, .012), (.76, 0), (.82, .008), (.93, .028), (1, .070)), nose=((0, .07), (.10, .015), (.28, 0), (.36, .012), (.40, .055), (.86, .072), (1, .13)), tail=((0, .09), (.10, .02), (.22, 0), (.30, .008), (.34, .07), (.94, .07), (1, .085)),
  cab=(((1.33, 0), (.60, 0)), ((1.28, .48), (.57, .36)), ((1.07, .80), (.43, .615)), ((.92, .865), (.31, .665)), ((-.02, .905), (-.07, .688)), ((-.10, .905), (-.14, .688)), ((-1.02, .895), (-.98, .672)), ((-1.12, .82), (-1.07, .60)), ((-1.14, .45), (-1.09, .34)), ((-1.145, 0), (-1.095, 0))),
  roof=((-1.1, 1.835), (-.8, 1.868), (-.2, 1.885), (.30, 1.865), (.62, 1.815)),
  rows=(.12, .24, .30, .35, .41, .60, .76, .84, .93), doors=(((1.10, 1.0), (1.15, .72), (1.15, .42), (1.11, .05)), ((-.06, 1.0), (-.07, .05)), ((-1.05, 1.0), (-1.05, .62), (-1.0, .45), (-.98, .05))), handles=(.08, -.88), lamp=((.62, .82, 1.005), (.80, .815, 1.010), (.98, .83, 1.020), (1.10, .87, 1.025)), rear=((.76, .79, 1.14), (.84, .77, 1.155), (.94, .77, 1.155), (1.04, .79, 1.14)),
  grille=((0, .745, .995), (.40, .745, .995), (.575, .775, .985)), intake=((0, .43, .56), (.42, .43, .56), (.55, .45, .54)), plate=(.60, .60), rail=False, cladding=False, bed=(-2.685, -1.19), wheel='six')
def like(base, **k): return {**base, **k}
def stretch(S, x, y=1., z=1., **k):
    """The same car, longer, wider and higher: x is a function that moves its stations."""
    f = lambda T: tuple((x(a), b * z) for a, b in T); return like(like(S, axles=tuple(x(a) for a in S['axles']), plan=tuple((x(a), b * y) for a, b in S['plan']), top=f(S['top']), low=f(S['low']), crown=tuple((x(a), b) for a, b in S['crown']), cab=tuple(((x(a), b * y), (x(c), d * y)) for (a, b), (c, d) in S['cab']), roof=f(S['roof']),
      doors=tuple(tuple((x(a), b) for a, b in d) for d in S['doors']), handles=tuple(x(a) for a in S['handles']), **{q: tuple((a, b * z, c * z) for a, b, c in S[q]) for q in ('lamp', 'rear', 'grille', 'intake')}, plate=tuple(v * z for v in S['plate'])), **k)
HATCH = stretch(SUV, lambda x: x * .915, .955, .87, wr=.318, sill=.21, rail=False, cladding=False, wheel='five')
VAN = stretch(SUV, lambda x: x * 1.09 - .02, 1.05, 1.02, wr=.345, sill=.235, cladding=False, wheel='five', cab=(((1.66, 0), (.66, 0)), ((1.60, .47), (.62, .34)), ((1.36, .82), (.47, .60)), ((1.10, .885), (.30, .665)), ((-.02, .925), (-.10, .70)), ((-.10, .925), (-.17, .70)), ((-1.92, .90), (-1.88, .675)), ((-2.26, .82), (-2.18, .62)), ((-2.45, .48), (-2.30, .36)), ((-2.47, 0), (-2.33, 0))), roof=((-2.4, 1.70), (-1.9, 1.745), (-.7, 1.775), (.25, 1.745), (.70, 1.675)), doors=(((1.24, 1.0), (1.30, .72), (1.28, .42), (1.12, .22), (1.08, .05)), ((-.06, 1.0), (-.07, .05)), ((-1.38, 1.0), (-1.38, .74), (-1.10, .50), (-.92, .30), (-.88, .05))), handles=(.10, -.30))
KINDS = dict(sedan=SEDAN, suv=SUV, pickup=PICKUP, hatch=HATCH, van=VAN)

def ease(T):
    """A smooth line through the points of a table that never swings past them."""
    T = sorted(T); X, Y = np.array([t[0] for t in T], float), np.array([t[1] for t in T], float); h = np.diff(X); d = np.diff(Y) / h; m = np.zeros(len(X)); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(X) - 1):
        if d[i - 1] * d[i] > 0: a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i])
    G = np.linspace(X[0], X[-1], 400); i = np.clip(np.searchsorted(X, G, 'right') - 1, 0, len(h) - 1); t = (G - X[i]) / h[i]; V = Y[i] * (1 + 2 * t) * (1 - t) ** 2 + h[i] * m[i] * t * (1 - t) ** 2 + Y[i + 1] * t * t * (3 - 2 * t) + h[i] * m[i + 1] * t * t * (t - 1)
    return lambda x: float(np.interp(x, G, V))
def curve(P, n=900):
    """A round line through points in the plane, straight across the middle of the car at both ends. Returns places, evenly spaced, and the share of the way at which each point lies."""
    P = np.array(P, float); Q = np.vstack([P[1] * (1, -1), P, P[-2] * (1, -1)]); k = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]); T = np.zeros_like(Q)
    for i in range(1, len(Q) - 1): a, b = k[i] - k[i - 1], k[i + 1] - k[i]; T[i] = ((Q[i] - Q[i - 1]) / a * b + (Q[i + 1] - Q[i]) / b * a) / (a + b)
    u = np.linspace(k[1], k[-2], n); i = np.clip(np.searchsorted(k, u, 'right') - 1, 1, len(Q) - 3); h = (k[i + 1] - k[i])[:, None]; t = ((u - k[i]) / h[:, 0])[:, None]; C = Q[i] * (1 + 2 * t) * (1 - t) ** 2 + h * T[i] * t * (1 - t) ** 2 + Q[i + 1] * t * t * (3 - 2 * t) + h * T[i + 1] * t * t * (t - 1)
    return C, (k[1:-1] - k[1]) / (k[-2] - k[1])
unit = lambda v: v / max(1e-9, math.sqrt(float(v @ v))); A = lambda *v: np.array(v, float)
def inside(p, L):
    x, y = p; r = False
    for (a, b), (c, d) in zip(L, L[1:] + L[:1]):
        if (b > y) != (d > y) and x < (c - a) * (y - b) / (d - b) + a: r = not r
    return r
class Geo:
    """Sheets of one model, sorted by what they are made of."""
    def __init__(s): s.g = {}
    def add(s, key, V, N, F, both=True):
        g = s.g.setdefault(key, ([], [], []))
        for sd in ((1, -1) if both else (1,)):
            o = len(g[0]); g[0].extend((v[0], v[1] * sd, v[2]) for v in V); g[1].extend((n[0], n[1] * sd, n[2]) for n in N)
            for f in F:      # the outside is where the normal points
                a, b, c = (np.array(V[i], float) for i in f[:3]); e = np.cross(b - a, c - a); n = sum(np.array(N[i], float) for i in f); f = f if (e @ n > 0) == (sd > 0) else f[::-1]; g[2].append(tuple(i + o for i in f))
    def grid(s, key, P, N, both=True, skip=None):
        """A sheet from rows of corners. key may be a function of the cell."""
        m = len(P[0]); cells = {}
        for i in range(len(P) - 1):
            for j in range(m - 1):
                k = key(i, j) if callable(key) else key
                if k: cells.setdefault(k, []).append((i * m + j, i * m + j + 1, i * m + m + j + 1, i * m + m + j))
        V, W = [p for r in P for p in r], [n for r in N for n in r]
        for k, F in cells.items(): ids = sorted({i for f in F for i in f}); at = {q: i for i, q in enumerate(ids)}; s.add(k, [V[i] for i in ids], [W[i] for i in ids], [tuple(at[i] for i in f) for f in F], both)
    def box(s, key, c, d, both=True, M=None, taper=(1, 1), bot=True):
        """A block, its upper face drawn in by taper."""
        c, d = A(*c), A(*d) / 2; M = np.array(M.to_3x3()) if M else np.eye(3); q = [A(x * d[0] * (taper[0] if z > 0 else 1), y * d[1] * (taper[1] if z > 0 else 1), z * d[2]) for z in (-1, 1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; q = [c + M @ p for p in q]; m = sum(q) / 8
        for f in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), *(((0, 1, 2, 3),) if bot else ())): V = [q[i] for i in f]; n = unit(np.cross(V[1] - V[0], V[2] - V[0])); n = n if n @ (sum(V) / 4 - m) > 0 else -n; s.add(key, V, [n] * 4, [(0, 1, 2, 3)], both)
    def ribbon(s, key, P, N, w, lift=.0045, both=True):
        """A narrow band along a line on a sheet."""
        V, W = [], []
        for i, (p, n) in enumerate(zip(P, N)): t = unit(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]); b = unit(np.cross(n, t)); V += [p + n * lift - b * w / 2, p + n * lift + b * w / 2]; W += [n, n]
        s.add(key, V, W, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(len(P) - 1)], both)
    def lathe(s, key, c, prof, n, both=True, flip=1, sharp=False):
        """Turned about an axle: prof lists radius and how far out."""
        for a, b in zip(prof, prof[1:]) if sharp else ((None, None),):
            pr = [a, b] if sharp else prof; T = [unit(A(q[0] - p[0], q[1] - p[1])) for p, q in zip(pr, pr[1:])]; nr = [unit(T[max(i - 1, 0)] + T[min(i, len(T) - 1)]) for i in range(len(pr))]
            P = [[c + A(math.cos(t) * r, y, math.sin(t) * r) for r, y in pr] for t in (k * 2 * pi / n for k in range(n + 1))]; N = [[A(math.cos(t) * -q[1], q[0], math.sin(t) * -q[1]) * flip for q in nr] for t in (k * 2 * pi / n for k in range(n + 1))]; s.grid(key, P, N, both)

# The plates carry three letters and four figures, drawn with seven strokes each: across the top, the middle and the foot, then up the left and the right side, upper and lower half
STROKES = ((0, 1, .024, .0065), (0, 0, .024, .0065), (0, -1, .024, .0065), (-1, .5, .0060, .033), (1, .5, .0060, .033), (-1, -.5, .0060, .033), (1, -.5, .0060, .033))
GLYPH = {'0': (0, 2, 3, 4, 5, 6), '1': (4, 6), '2': (0, 1, 2, 4, 5), '3': (0, 1, 2, 4, 6), '4': (1, 3, 4, 6), '5': (0, 1, 2, 3, 6), '6': (0, 1, 2, 3, 5, 6), '7': (0, 4, 6), '8': (0, 1, 2, 3, 4, 5, 6), '9': (0, 1, 2, 3, 4, 6),
  'A': (0, 1, 3, 4, 5, 6), 'C': (0, 2, 3, 5), 'E': (0, 1, 2, 3, 5), 'F': (0, 1, 3, 5), 'H': (1, 3, 4, 5, 6), 'J': (2, 4, 5, 6), 'L': (2, 3, 5), 'P': (0, 1, 3, 4, 5), 'U': (2, 3, 4, 5, 6)}
TAG = dict(sedan='HJL4072', suv='CPA2936', pickup='FUH5184', hatch='LHC6350', van='JLP7429')

class Body:
    """The sheets of one kind of car as functions."""
    def __init__(s, D):
        s.D = D; s.C, _ = curve(D['plan']); s.len = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(s.C, axis=0), axis=1))]); s.AT = float(s.len[-1]); s.T, s.L, s.K = ease(D['top']), ease(D['low']), ease(D['crown']); s.side, s.nose, s.tail = ease(D['side']), ease(D['nose']), ease(D['tail'])
        s.R = ease(D['roof']); s.W = max(y for _, y in D['plan']); s.xf, s.xr = D['plan'][0][0], D['plan'][-1][0]; lo, up = [c[0] for c in D['cab']], [c[1] for c in D['cab']]; s.Lo, s.k0 = curve(lo); s.Up, s.k1 = curve(up)
        t = np.gradient(s.C, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; s.Nm = np.stack([-t[:, 1] * -1, t[:, 0] * -1], 1); s.Nm *= np.sign((s.Nm * (s.C - A(0, 0) + 1e-6)).sum(1))[:, None]
    def ax(s, x): return float(np.interp(-x, -s.C[:, 0], s.len))      # the way along the outline to x
    def xy(s, a): return A(np.interp(a, s.len, s.C[:, 0]), np.interp(a, s.len, s.C[:, 1])), unit(A(np.interp(a, s.len, s.Nm[:, 0]), np.interp(a, s.len, s.Nm[:, 1])))
    # Metal is never truly flat: a swell of a few millimetres that the normals leave out. (The bake lights flat plates by a sheet of their own; a panel half on it would show as a patch.)
    swell = staticmethod(lambda u, v: .0048 * math.sin(u * 17. + 1.) * math.sin(v * 23. + .5))
    def P(s, a, z): n = s.xy(a)[1]; q = s.P0(a, z); d = s.swell(a, z); return A(q[0] - n[0] * d, max(q[1] - n[1] * d, 0), z)
    def P0(s, a, z):
        p, n = s.xy(a); lo, hi = s.D['sill'], s.T(p[0]); t = (z - lo) / (hi - lo); w = abs(n[0]) ** 1.6; o = s.side(min(max(t, 0), 1)) * (1 - w) + (s.nose if n[0] > 0 else s.tail)(min(max(t, 0), 1)) * w; q = p - n * o; return A(q[0], max(q[1], 0), z)
    def N(s, a, z):
        e = .006; a0, a1 = max(a - e, 0), min(a + e, s.AT); u, v = s.P0(a1, z) - s.P0(a0, z), s.P0(a, z + e) - s.P0(a, z - e); n = np.cross(v, u); q = s.xy(a)[1]; n = n if n[0] * q[0] + n[1] * q[1] > 0 else -n
        if a < .012 or a > s.AT - .012: n[1] = 0
        return unit(n)
    def h(s, x, y): return s.h0(x, y) - abs(s.swell(x, y))
    def h0(s, x, y):      # hood and deck
        q = min(1, abs(y) / (s.W * .90)); c = math.exp(-((abs(y) - s.W * .56 + (x - s.xf) * .02) / .045) ** 2) * .010 * min(1, max(0, (x - .6) * 2)) * min(1, max(0, (s.xf - .12 - x) * 4)); return s.T(x) + s.K(x) * (1 - q ** 2.4) + c
    def hn(s, x, y): e = .012; return unit(A(s.h0(x - e, y) - s.h0(x + e, y), s.h0(x, y - e) - s.h0(x, y + e), 2 * e))
    def r(s, x, y): return s.r0(x, y) - abs(s.swell(x, y))
    def r0(s, x, y): return s.R(x) - .055 * (abs(y) / (s.W * .68)) ** 2.6 - .008 * (abs(y) / s.W) ** 2      # the roof, falling off to its sides
    def rn(s, x, y): e = .012; return unit(A(s.r0(x - e, y) - s.r0(x + e, y), s.r0(x, y - e) - s.r0(x, y + e), 2 * e))
    def cab(s, u, t): return s.cab0(u, t, s.swell(u * .55, t * .7) + (-.013 * math.sin((u - 6) * pi) if 6 < u < 7 else 0))
    def cab0(s, u, t, d=0.):
        """u: 0 to 9, corner by corner from the middle of the windscreen back; t: 0 at the belt, 1 under the roof."""
        i = np.arange(len(s.k0)); f = np.linspace(0, 1, len(s.Lo)); a, b = (A(np.interp(np.interp(u, i, k), f, C[:, 0]), np.interp(np.interp(u, i, k), f, C[:, 1])) for k, C in ((s.k0, s.Lo), (s.k1, s.Up)))
        z0 = s.h0(a[0], a[1]) - .012; z1 = s.r0(b[0], b[1]); p = A(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z0 + (z1 - z0) * t); w = 4 * t * (1 - t); g = .030 * w; end = min(1, max(0, abs(u - 4.5) - 1.8)); m = A(p[0] - s.mid, p[1] * 1.6, 0); m = unit(m) if end > .01 else A(0, 1, 0); return p + (m * end + A(0, 1, 0) * (1 - end) * (1 if p[1] > .01 else 0)) * (g - d)
    mid = -.4
    def cabn(s, u, t):
        e = .02; u0, u1 = max(0, u - e), min(9, u + e); n = np.cross(s.cab0(u1, t) - s.cab0(u0, t), s.cab0(u, min(1, t + e)) - s.cab0(u, max(0, t - e)))
        if u < .02 or u > 8.98: n[1] = 0
        return unit(n)

def cut(outer, holes, pts, areas, key):
    """Triangles over a flat outline with holes. areas: (outline, material), the last one that holds a triangle names it."""
    V, E = [], []
    for L in [outer] + holes + [a for a, _ in areas]: o = len(V); V += [Vector(p) for p in L]; E += [(o + i, o + (i + 1) % len(L)) for i in range(len(L))]
    keep = [p for p in pts if inside(p, outer) and not any(inside(p, h) for h in holes)]; V += [Vector(p) for p in keep]; v, _, f, *_ = delaunay_2d_cdt(V, E, [], 0, 1e-5); out = {}
    for t in f:
        c = tuple(sum((v[i] for i in t), Vector((0, 0))) / 3)
        if not inside(c, outer) or any(inside(c, h) for h in holes): continue
        k = key
        for a, m in areas:
            if inside(c, a): k = m
        out.setdefault(k, []).append(tuple(t))
    return [tuple(p) for p in v], out
def band(T, n):
    """An outline from a table of stations: place, lower, upper edge."""
    f, g = ease([(a, l) for a, l, _ in T]), ease([(a, h) for a, _, h in T]); X = [T[0][0] + (T[-1][0] - T[0][0]) * i / n for i in range(n + 1)]; return [(x, f(x)) for x in X] + [(x, g(x)) for x in X[::-1]]
def model(kind, near):
    """The car as sheets in its own frame: x forward, y left, z up, on its wheels at z 0."""
    D = KINDS[kind]; B = Body(D); G = Geo(); wr, Ra, sill = D['wr'], D['wr'] + D['arch'], D['sill']; B.mid = (D['cab'][0][0][0] + D['cab'][-1][0][0]) / 2; AT = B.AT; fine = 1 if near else 0; bed = D.get('bed')
    # ---- the flank ----
    st = ([0, .16, .32, .46, .58, .69, .80, .92, 1.06, 1.24] if near else [0, .40, .70, 1.05]); xs = [B.xy(a)[0][0] for a in st]; A1 = B.ax(D['axles'][0]); A2 = B.ax(D['axles'][1]); mids = np.linspace(A1 + Ra + .05, A2 - Ra - .05, 9 if near else 3); cols = st + [float(m) for m in mids] + [AT - a for a in st[::-1]]
    na = 22 if near else 6; outer = []; lowa = lambda a: B.L(B.xy(a)[0][0])
    for A0, x0 in ((None, None),): pass
    def arch(x0): return [(B.ax(x0 + math.cos(pi * i / na) * Ra), wr + math.sin(pi * i / na) * Ra) for i in range(na + 1)]
    f0, f1 = B.ax(D['axles'][0] + Ra), B.ax(D['axles'][0] - Ra); r0, r1 = B.ax(D['axles'][1] + Ra), B.ax(D['axles'][1] - Ra)
    outer = [(a, lowa(a)) for a in cols if a < f0 - .03] + [(f0, lowa(f0))] + arch(D['axles'][0]) + [(f1, lowa(f1))] + [(a, lowa(a)) for a in cols if f1 + .03 < a < r0 - .03] + [(r0, lowa(r0))] + arch(D['axles'][1]) + [(r1, lowa(r1))] + [(a, lowa(a)) for a in cols if a > r1 + .03]
    edge = sorted({*cols, *[B.ax(D['axles'][k] + d * Ra) for k in (0, 1) for d in ((-.9, -.3, .3, .9) if near else (-.6, .6))]}); topa = lambda a: B.T(B.xy(a)[0][0]); outer = outer + [(a, topa(a)) for a in edge[::-1]]
    rows = D['rows'] if near else (.16, .42, .745, .88); pts = []
    for a in (sorted({*edge, *([float(v) for v in np.linspace(A1 - Ra, A1 + Ra, 5)] + [float(v) for v in np.linspace(A2 - Ra, A2 + Ra, 5)] if near else [])})):
        for t in rows: pts.append((a + (.0007 if t > .5 else -.0007), sill + (topa(a) - sill) * t))
    lamp, tail = band(D['lamp'], 6 if near else 3), [(AT - a, z) for a, z in band(D['rear'], 6 if near else 3)]; gr, ink = band(D['grille'], 5 if near else 2), band(D['intake'], 4 if near else 2); pz = D['plate'][0 if kind != 'pickup' else 1]; ph = .085; platehole = [(AT, pz - ph), (AT - .20, pz - ph), (AT - .225, pz + ph * .4), (AT - .20, pz + ph), (AT, pz + ph)]
    if True:      # corners down the middle of the nose and the tail, where the two halves meet
        mid_ = lambda a, L: [(a, sill + (topa(a) - sill) * t) for t in rows if all(abs(sill + (topa(a) - sill) * t - z) > .02 and not min(q[1] for q in l if q[0] == a) < sill + (topa(a) - sill) * t < max(q[1] for q in l if q[0] == a) for l in L for _, z in l if _ == a)]
        i = next(k for k, q in enumerate(outer) if q == (edge[-1], topa(edge[-1]))); outer = outer[:i] + mid_(AT, [platehole]) + outer[i:] + mid_(0, [gr, ink])[::-1]
    if near: holes = [lamp, tail, gr, ink, platehole]; areas = []
    else: holes = []; areas = [(lamp, 'housing'), (tail, 'red'), (gr, 'black'), (ink, 'black'), (platehole, 'black')]
    # dirt off the salted road: heavy along the sill and behind the wheels, thinning upward
    def grime(f, k): return [(a, sill - .3) for a in (-.01, AT + .01)][::-1] + [(a, sill + f * (1 + .4 * math.exp(-((a - f1 - .05) / .30) ** 2) + .45 * math.exp(-((a - r1 - .05) / .32) ** 2) + .25 * noise.noise((a * 1.3, k, 0)))) for a in np.linspace(-.01, AT + .01, 34 if near else 9)]
    dirt = [(grime(.27, 1.), 'dirt1'), (grime(.13, 1.3), 'dirt3')] if near else [(grime(.22, 1.), 'dirt2')]
    skirt = [(a, z) for a, z in [(f1, 0), (r0, 0), (r0, sill + .055), (f1, sill + .055)]]; clad = []
    if D['cladding']:
        ring = lambda x0: [(B.ax(x0 + math.cos(pi * i / na) * (Ra + .055)), wr - .06 + math.sin(pi * i / na) * (Ra + .115)) for i in range(na + 1)]; clad = [(ring(D['axles'][k]), 'trim') for k in (0, 1)] + [([(f1 - .06, 0), (r0 + .06, 0), (r0 + .06, sill + .13), (f1 - .06, sill + .13)], 'trim'), ([(-.1, 0), (.95, 0), (.95, sill + .075), (-.1, sill + .075)], 'trim'), ([(AT - 1.0, 0), (AT + .1, 0), (AT + .1, sill + .17), (AT - 1.0, sill + .17)], 'trim')]
    else: clad = [(skirt, 'trim'), ([(AT - .62, 0), (AT + .1, 0), (AT + .1, sill + .115), (AT - .55, sill + .115)], 'trim')]
    clip = lambda L: [(min(max(a, 0), AT), z) for a, z in L]
    if kind == 'pickup': areas = [(clip([(-.1, 0), (.98, 0), (.98, sill + .30), (-.1, sill + .30)]), 'chrome'), (clip([(AT - .98, 0), (AT + .1, 0), (AT + .1, sill + .265), (AT - .98, sill + .265)]), 'chrome')] + areas
    V, F = cut(outer, [clip(h) for h in holes], pts, [(clip(a), k) for a, k in dirt + clad + areas], 'paint'); P = [B.P(a, z) for a, z in V]; N = []
    for (a, z), p in zip(V, P):
        n = B.N(a, z)
        if z > topa(a) - .004: n = unit(n + B.hn(p[0], p[1]) * 1.1)      # the shoulder rounds over into the hood
        N.append(n)
    for k, T in F.items(): ids = sorted({i for t in T for i in t}); at = {q: i for i, q in enumerate(ids)}; G.add(k, [P[i] for i in ids], [N[i] for i in ids], [tuple(at[i] for i in t) for t in T])
    def pocket(L, deep, wall, floor, shrink=.92):
        """What is cut out of the sheet, set back into the body with walls round it."""
        L = clip(L); m = A(sum(a for a, _ in L) / len(L), sum(z for _, z in L) / len(L)); mirror = [i for i, (a, _) in enumerate(L) if a in (0, AT)]; f = [B.P(a, z) for a, z in L]; I = [((a if i in mirror else m[0] + (a - m[0]) * shrink), m[1] + (z - m[1]) * shrink) for i, (a, z) in enumerate(L)]; w = B.N(m[0], m[1]); b = [B.P(a, z) - (B.N(a, z) * .5 + w * .5) * deep for a, z in I]
        for i in mirror: b[i][1] = 0
        for i in range(len(L)):
            j = (i + 1) % len(L)
            if i in mirror and j in mirror: continue
            c = sum(b) / len(b); q = [f[i], f[j], b[j], b[i]]; n = unit(np.cross(q[1] - q[0], q[2] - q[0])); n = n if n @ (c + w * deep * .5 - (q[0] + q[1]) / 2) > 0 else -n; G.add(wall, q, [n] * 4, [(0, 1, 2, 3)])
        v, t = cut(I, [], [], [], floor); vv = [B.P(a, z) - (B.N(a, z) * .5 + w * .5) * deep for a, z in v]
        for p, (a, _) in zip(vv, v): p[1] = 0 if a in (0, AT) else p[1]
        G.add(floor, vv, [B.N(a, z) for a, z in v], [x for y in t.values() for x in y]); return lambda a, z, d=0.: B.P(a, z) - (B.N(a, z) * .5 + w * .5) * (deep - d)
    along = lambda L, w, k, lift=.0045: G.ribbon(k, [B.P(a, z) for a, z in L], [B.N(a, z) for a, z in L], w, lift)
    def disc(key, c, n, r, seg, d=0.):
        n = unit(n); u = unit(np.cross(A(0, 0, 1), n)); v = np.cross(n, u); G.add(key, [c + n * d] + [c + u * math.cos(i * 2 * pi / seg) * r + v * math.sin(i * 2 * pi / seg) * r for i in range(seg)], [n] * (seg + 1), [(0, 1 + i, 1 + (i + 1) % seg) for i in range(seg)])
    def ringed(key, c, n, r0, r1, d, seg):      # a bowl or a rim: from r0 to r1, rising d
        n = unit(n); u = unit(np.cross(A(0, 0, 1), n)); v = np.cross(n, u); e = lambda t: u * math.cos(t) + v * math.sin(t); T = [i * 2 * pi / seg for i in range(seg + 1)]; s_ = math.atan2(d, r1 - r0); G.grid(key, [[c + e(t) * r0, c + e(t) * r1 + n * d] for t in T], [[unit(n * math.cos(s_) - e(t) * math.sin(s_))] * 2 for t in T])
    if near:
        la, lb = D['lamp'][0][0], D['lamp'][-1][0]; lo_, hi_ = ease([(a, l) for a, l, _ in D['lamp']]), ease([(a, h) for a, _, h in D['lamp']]); at = pocket(lamp, .045, 'black', 'housing')
        for q, r in ((.34, .040), (.62, .036)): a = la + (lb - la) * q; z = (lo_(a) + hi_(a)) / 2 - .004; r = min(r, (hi_(a) - lo_(a)) * .40); n = B.N(a, z) * .4 + A(.9, .1, 0); c = at(a, z, .008); ringed('mirror', c, n, r * .55, r, .020, 12); disc('lens', c, n, r * .6, 10, .012)
        X = [la + .03 + (lb - la - .08) * i / 6 for i in range(7)]; G.ribbon('white', [at(a, lo_(a) + .016, .034) for a in X], [B.N(a, lo_(a)) for a in X], .013, 0); a = lb - .055; disc('amber', at(a, (lo_(a) + hi_(a)) / 2, .02), B.N(a, .8), .017, 8, .004)
        at = pocket(tail, .022 if kind != 'pickup' else .010, 'black', 'red', .95); ra, rb = D['rear'][0][0], D['rear'][-1][0]; lo_, hi_ = ease([(a, l) for a, l, _ in D['rear']]), ease([(a, h) for a, _, h in D['rear']]); tall = kind == 'pickup'
        for q in (.30, .72): X = [ra + .035 + (rb - ra - .075) * i / 9 for i in range(10)]; G.ribbon('red2', [at(AT - a, lo_(a) + (hi_(a) - lo_(a)) * q, .010) for a in X], [B.N(AT - a, lo_(a)) for a in X], .030, 0)
        X = [ra + .03 + (rb - ra - .06) * i / 9 for i in range(10 if not tall else 7)]; G.ribbon('white2', [at(AT - a, (lo_(a) + hi_(a)) / 2, .014) for a in X], [B.N(AT - a, .9) for a in X], .030, 0)
        at = pocket(gr, .040, 'black', 'black'); g0, g1 = ease([(a, l) for a, l, _ in D['grille']]), ease([(a, h) for a, _, h in D['grille']]); ga = D['grille'][-1][0]; n = 4 if kind != 'pickup' else 3
        for i in range(1, n + 1): X = [ga * .95 * k / 5 for k in range(6)]; G.ribbon('chrome' if kind == 'pickup' else 'trim2', [at(a, g0(a) + (g1(a) - g0(a)) * i / (n + 1), .028) for a in X], [unit(B.N(a, .6) + A(0, 0, .35)) for a in X], .016 if n > 3 else .040, 0)
        if kind == 'pickup': [G.box('chrome', at(a, (g0(a) + g1(a)) / 2, .024), (.02, .035, g1(a) - g0(a) - .02), a > 0) for a in (0, .30)]
        along([p for p in gr[:6]] + [(ga + .004, (g0(ga) + g1(ga)) / 2)] + gr[6:], .014, 'chrome', .004); G.box('chrome', at(0, (g0(0) + g1(0)) / 2, .034), (.012, .10, .060), False) if kind != 'pickup' else None
        at = pocket(ink, .050, 'black', 'black'); i0, i1 = D['intake'][0][1:]; ia = D['intake'][-1][0]
        for k in (1, 2): X = [ia * .9 * q / 4 for q in range(5)]; G.ribbon('trim', [at(a, i0 + (i1 - i0) * k / 3, .036) for a in X], [unit(B.N(a, .3) + A(0, 0, .3)) for a in X], .022, 0)
        a = ia + .11; z = (i0 + i1) / 2 + .02; ringed('black', B.P(a, z) + B.N(a, z) * .003, B.N(a, z), .034, .056, .004, 12); disc('lens', B.P(a, z) + B.N(a, z) * .002, B.N(a, z), .036, 10, .010)
        c = B.P(0, i0 + (i1 - i0) * .72) + A(.012, 0, 0); G.box('trim', c, (.012, .33, .175), False); G.box('plate', c + A(.007, 0, 0), (.006, .305, .152), False)
        at = pocket(platehole, .030, 'dirt1' if kind != 'pickup' else 'chrome', 'black'); c = at(AT, pz, .008 if kind != 'sedan' else .024); G.box('plate', c, (.008, .305, .152), False)
        for sg, c0 in ((1, B.P(0, i0 + (i1 - i0) * .72) + A(.0235, 0, 0)), (-1, c - A(.006, 0, 0))): flat = lambda k_, y, z_, w, h: G.add(k_, [c0 + A(sg * .002, y + a * w / 2, z_ + b * h / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [A(sg, 0, 0)] * 4, [(0, 1, 2, 3)], False); [flat('ink', sg * (.036 * (k - 3) + (.012 if k > 2 else -.012) + dx * .0095), -.004 + dz * .0275, w, h) for k, ch in enumerate(TAG[kind]) for e, (dx, dz, w, h) in enumerate(STROKES) if e in GLYPH[ch]]; flat('ink2', 0, .060, .15, .012)
        # shut lines, handles, the side marker, the fuel flap
        zt = lambda x, t: (B.ax(x), sill + (B.T(x) - sill) * t)
        def smooth(L): f = ease([(t, x) for x, t in L]); return [zt(f(t), t) for t in np.linspace(L[-1][1], L[0][1], 10 if abs(L[0][0] - L[-1][0]) > .05 else 5)]
        for L in D['doors']: along(smooth(L), .0075, 'ink')
        x0, x1 = D['doors'][0][-1][0], D['doors'][-1][-1][0]; along([(a, sill + .052 + (.085 if D['cladding'] else 0)) for a in np.linspace(B.ax(x0), B.ax(x1), 6)], .006, 'ink')
        for x in D['handles']:
            a, z = zt(x, .775 if kind != 'pickup' else .79); along([(a - .085 + .17 * k / 3, z - .004) for k in range(4)], .046, 'ink'); p, n = B.P(a, z), B.N(a, z); r = [(-.095, .001), (-.080, .024), (-.03, .032), (.05, .032), (.085, .024), (.10, .001)]
            G.grid('paint', [[p + A(u, 0, e * .013) + n * (d if abs(e) < .5 else max(d - .010, 0)) for e in (-1.2, -.35, .35, 1.2)] for u, d in r], [[unit(n * (1.2 if abs(e) < .5 else .5) + A((u > .06) * .6 - (u < -.06) * .6, 0, e * (.3 if abs(e) < .5 else 1.))) for e in (-1.2, -.35, .35, 1.2)] for u, d in r])
        x = D['axles'][1] - .10; a, z = zt(x, .80); along([(a + math.cos(t) * .085, z + math.sin(t) * .075) for t in np.linspace(0, 2 * pi, 13)], .005, 'ink') if kind != 'pickup' else None
        a = B.ax(B.xf - .13 - (.05 if kind == 'pickup' else 0)); along([(AT - .60 + .13 * k, B.D['sill'] + .17) for k in range(2)], .030, 'red2')
        if bed: along([zt(-1.17, 1.), zt(-1.17, .5), zt(-1.17, .06)], .018, 'ink')
        zb = {'sedan': .575, 'suv': .50, 'hatch': .50, 'van': .50, 'pickup': .345}[kind]
        for e0, e1, tt, sgn in ((.0, .62 if kind != 'pickup' else .99, .60 if kind == 'sedan' else .46, 1),):      # where the rear bumper meets the lid
            zz = sill + (B.T(B.xr) - sill) * zb; along([(AT - q, zz) for q in np.linspace(0, .98 if kind != 'pickup' else .80, 14)], .008, 'ink')
        if kind == 'pickup': along([(AT - .73, sill + (1.22 - sill) * t) for t in (.36, .7, 1.)], .010, 'ink'); G.box('black', B.P(AT, 1.10) - A(.012, 0, 0), (.02, .24, .07), False)
        elif kind == 'sedan': along([(AT - .33, .79), (AT - .325, .98)], .007, 'ink'); G.box('chrome', B.P(AT, pz + .12) - A(.008, 0, 0), (.02, .46, .018), False)
        else: along([(AT - .50, zz + .0), (AT - .53, zz + .25), (AT - .60, B.T(B.xr) - .02)], .007, 'ink'); G.box('chrome', B.P(AT, pz + .12) - A(.008, 0, 0), (.02, .50, .022), False)
        ey = .56; G.lathe('chrome', B.P(AT - ey, sill + .02) * A(1, 0, 1) + A(.0, ey, -.02), [(.032, 0), (.034, .0)], 8) if False else None
    # ---- hood, deck and the ledge under the windows ----
    ca = sorted({0., *edge, *([.08, .24, .39, .52, .64, .75] if near else [])}); ca = [a for a in edge]; hx, tx = D['cab'][0][0][0], D['cab'][-1][0][0]; E = [(a, B.P(a, topa(a))) for a in ca]; qs = (0, .05, .18, .40, .68, 1.) if near else (0, .12, .5, 1.); Q, QN = [], []; hood = [e for e in E if e[1][0] > .55]; deck = [e for e in E if e[1][0] < tx + .30]
    def fan(L, x0, end):      # lines from the edge in to the middle, spread along it
        P_, N_ = [], []
        for i, (a, e) in enumerate(L):
            k = i / (len(L) - 1); xc = end + (x0 - end) * k; R_, S_ = [], []
            for q in qs: x, y = e[0] + (xc - e[0]) * q ** 1.15, e[1] * (1 - q); z = B.h(x, y); n = B.hn(x, y); (q == 0) and (n := unit(n * 1.1 + B.N(a, topa(a)))); R_.append(A(x, y, z if q else e[2])); S_.append(n if y > .001 else unit(n * A(1, 0, 1)))
            P_.append(R_); N_.append(S_)
        return P_, N_
    P_, N_ = fan(hood, hood[-1][1][0], E[0][1][0] - .02); G.grid('paint', P_, N_); P_, N_ = fan(deck[::-1], deck[0][1][0], E[-1][1][0] + .02) if not bed else ([], [])
    if not bed: G.grid('paint', P_, N_)
    mid = [e for e in E if hood[-1][1][0] + .01 >= e[1][0] >= (deck[0][1][0] if not bed else B.xr) - .01]
    def ledge(L, ys): P_ = [[A(e[0], y if j else e[1], e[2] if not j else B.h(e[0], y)) for j, y in enumerate((e[1], *ys(e)))] for a, e in L]; N_ = [[unit(B.hn(e[0], p[1]) * 1.1 + B.N(a, topa(a))) if j == 0 else B.hn(p[0], p[1]) for j, p in enumerate(r)] for (a, e), r in zip(L, P_)]; return P_, N_
    G.grid('paint', *ledge(mid, lambda e: (e[1] - .05, e[1] - .16)))
    if bed:
        b0, b1 = bed; rail = lambda e: e[1] - .075; T0 = B.T(B.xr); L = [(a, e) for a, e in E if b0 - .01 <= e[0] <= b1 + .02]; z0 = .80; X = [b0, *[e[0] for _, e in L if b0 + .05 < e[0] < b1 - .05], b1][::1]; y = B.W - .165; X.sort()
        G.grid('trim', [[A(x, y, B.h(x, y) + .002), A(x, y - .012, z0)] for x in X], [[A(0, -1, 0)] * 2 for x in X]); G.grid('trim', [[A(b0, 0, T0 - .02), A(b0, y, T0 - .02)], [A(b0, 0, z0), A(b0, y, z0)]], [[A(1, 0, 0)] * 2] * 2); G.grid('trim', [[A(x, 0, z0), A(x, y, z0)] for x in X], [[A(0, 0, 1)] * 2 for x in X]); G.grid('paint', [[A(b1, 0, 1.25), A(b1, y + .05, 1.25)], [A(b1, 0, z0), A(b1, y + .05, z0)]], [[A(-1, 0, 0)] * 2] * 2); G.grid('paint', [[A(b0 + .003, 0, T0 - .02), A(b0 + .003, y, T0 - .02)], [A(B.xr + .085, 0, T0), A(B.xr + .085, y, T0)]], [[A(0, 0, 1)] * 2] * 2); G.box('trim', (( b0 + b1) / 2, y + .045, T0 + .004), (b1 - b0, .085, .014))
    if near:
        L = [(.17 + .0 * i, 0) for i in range(1)]; f = lambda x, y: (A(x, y, B.h(x, y)), B.hn(x, y)); yh = B.W * .80; X = np.linspace(hx - .04, B.xf - .17, 9); Y = lambda x: min(yh, yh - max(0, x - (B.xf - .62)) ** 2 * .75); p = [f(x, Y(x)) for x in X]; G.ribbon('ink', [q[0] for q in p], [q[1] for q in p], .007); p = [f(B.xf - .165 + (Y(X[-1]) - y) * .055, y) for y in np.linspace(Y(X[-1]), 0, 6)]; G.ribbon('ink', [q[0] for q in p], [q[1] for q in p], .007)
        if kind == 'sedan': yd = B.W * .70; p = [f(x, yd) for x in np.linspace(tx + .02, B.xr + .10, 6)]; G.ribbon('ink', [q[0] for q in p], [q[1] for q in p], .007)
    # ---- the cabin ----
    sub = {0: 3, 1: 5, 2: 4, 3: 6, 4: 1, 5: 6, 6: 5, 7: 4, 8: 3} if near else {0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 2, 6: 1, 7: 1, 8: 1}; hatchy = kind != 'sedan'; UU, KK = [], []; e = .10
    marks = [(0, 1.94, 'glass'), (1.94, 2.0, 'black'), (2.0, 2.78, 'paint'), (2.78, 3.0, 'black'), (3.0, 3.96, 'glass'), (3.96, 5.04, 'black'), (5.04, 5.94, 'glass'), (5.94, 6.06, 'black')] + ([(6.06, 6.93, 'paint'), (6.93, 7.0, 'black'), (7.0, 9, 'glass')] if kind != 'pickup' else [(6.06, 7.25, 'paint'), (7.25, 9, 'glass')])
    if kind in ('suv', 'hatch', 'van'): marks[6:9] = [(5.04, 6., 'glass'), (6., 6.93, 'paint')]
    if not near: marks = [(0, 2., 'glass'), (2., 2.85, 'paint'), (2.85, 3.98, 'glass'), (3.98, 5.02, 'black'), (5.02, 6., 'glass'), (6., 7., 'paint'), (7., 9, 'glass')]
    for a, b, k in marks:
        n = max(1, round((b - a) * (2.4 if near else 1.))) if k != 'black' else 1
        for i in range(n): UU.append(a + (b - a) * i / n); KK.append(k)
    UU.append(9.); TT = (0, .05, .22, .42, .62, .79, .925, 1.) if near else (0, .5, .93, 1.); P_ = [[B.cab(u, t) for t in TT] for u in UU]; N_ = [[B.cabn(u, t) for t in TT] for u in UU]
    for i, u in enumerate(UU): p = P_[i][-1]; N_[i][-1] = unit(N_[i][-1] + B.rn(p[0], p[1]))
    G.grid(lambda i, j: ('black' if KK[i] != 'paint' else 'paint') if near and j == 0 else 'paint' if j == len(TT) - 2 and (2 <= UU[i] < 7 or not near) else 'black' if j == len(TT) - 2 else KK[i], P_, N_)
    ends = [r[-1] for r in P_]; x0, x1 = ends[0][0], ends[-1][0]; RP, RN = [], []; qs = (0, .14, .48, 1.) if near else (0, .3, 1.)
    for i, p in enumerate(ends): k = i / (len(ends) - 1); f = lambda v: x0 - .02 + (x1 - x0 + .04) * v; xc = f(min(1, max(0, (p[0] - x0) / (x1 - x0) * .86 + .07 + (k - .5) * .14))); RP.append([A(p[0] + (xc - p[0]) * q, p[1] * (1 - q), B.r(p[0] + (xc - p[0]) * q, p[1] * (1 - q))) for q in qs]); RN.append([unit(B.rn(p[0], p[1]) + N_[i][-1] * 1.) if q == 0 else (lambda n: n if q < 1 else unit(n * A(1, 0, 1)))(B.rn(p[0] + (xc - p[0]) * q, p[1] * (1 - q))) for q in qs])
    G.grid('paint', RP, RN)
    if near:
        line = lambda us, t, w, k, lift=.003: G.ribbon(k, [B.cab(u, t) for u in us], [B.cabn(u, t) for u in us], w, lift); line(np.linspace(2.75, 6.05, 12), .035, .016, 'chrome')
        for y0, y1 in ((.04, .56), (-.52, .02)):      # wipers at rest
            a, b = B.cab(abs(y1) / .62 if abs(y1) < .6 else 1.4, .06), B.cab(abs(y0) / .55, .055); p, q = a * A(1, 1 if y1 > 0 else -1, 1), b * A(1, 1 if y0 > 0 else -1, 1); n = B.cabn(.5, .1); d = q - p; M = Matrix((tuple(unit(d)), tuple(unit(np.cross(n, d))), tuple(n))).transposed(); G.box('ink', (p + q) / 2 + n * .014, (float(np.linalg.norm(d)), .014, .018), False, M)
        c = B.cab(3.05, .06) + A(.02, .015, .0); m = c + A(.035, .125, .075)      # the door mirror: a shell on a foot, glass to the rear
        G.box('black', (c + m) / 2 - A(0, 0, .035), (.07, .15, .035)); sh = []; sn = []
        for u in np.linspace(0, 1, 5): r = math.sqrt(max(0, 1 - u ** 2.4)); sh.append([m + A(-.055 + u * .125, math.cos(t) * .108 * r * (1 if math.cos(t) < 0 else 1.05), math.sin(t) * .073 * r) for t in np.linspace(0, 2 * pi, 13)]); sn.append([unit(A(u * 1.6, math.cos(t) * r * .7, math.sin(t) * r)) for t in np.linspace(0, 2 * pi, 13)])
        G.grid(lambda i, j: 'paint', sh, sn); r = [m + A(-.052, math.cos(t) * .100, math.sin(t) * .066) for t in np.linspace(0, 2 * pi, 13)[:-1]]; G.add('glass', r, [A(-1, 0, 0)] * 12, [tuple(range(12))]); G.grid('black', [[p, q] for p, q in zip(sh[0], [*r, r[0]])], [[A(-1, 0, 0)] * 2] * 13)
        if D['rail']:
            X = np.linspace(D['cab'][6][1][0] + .05, D['cab'][3][1][0] - .16, 9); y = lambda x: B.W * .625; prof = lambda k: math.sin(min(1, min(k, 8 - k) / 1.4) * pi / 2) * .040
            G.grid('trim2', [[A(x, y(x) + a, B.r(x, y(x)) + h * prof(k) - .004) for a, h in ((-.014, 0), (-.012, 1), (.012, 1), (.014, 0))] for k, x in enumerate(X)], [[A(0, -.8, .6), A(0, -.4, .9), A(0, .4, .9), A(0, .8, .6)] for x in X])
        x = x1 + .13; z = B.r(x, 0); G.add('paint', [A(x + .10, 0, z), A(x - .055, .022, z), A(x - .045, 0, z + .058), A(x + .02, .006, z + .035)], [unit(A(.5, .8, .4)), unit(A(-.2, 1, .2)), unit(A(-.1, .7, .7)), unit(A(.4, .7, .6))], [(0, 1, 3), (1, 2, 3)]) if kind != 'pickup' else None
    else:
        c = B.cab(3.0, .06) + A(.05, .12, .05); G.box('paint', c, (.08, .17, .10), taper=(.6, .8))
        for a in (D['lamp'][1][0], D['lamp'][2][0] + .05): z = (D['lamp'][1][1] + D['lamp'][2][2]) / 2; n = B.N(a, z); G.add('lens', [B.P(a, z) + n * .012 + t * .045 for t in (np.cross(n, A(0, 0, 1)), A(0, 0, 1), -np.cross(n, A(0, 0, 1)), A(0, 0, -1))], [n] * 4, [(0, 1, 2, 3)])
    if not near:      # the plate in its hollow, and the bright band in each tail lamp
        G.box('plate', B.P(AT, pz) + A(-.006, 0, 0), (.008, .305, .152), False)
        ra, rb = D['rear'][0][0], D['rear'][-1][0]; lo_, hi_ = ease([(a, l) for a, l, _ in D['rear']]), ease([(a, h) for a, _, h in D['rear']]); X = [ra + .03 + (rb - ra - .06) * i / 2 for i in range(3)]
        for q, k, w in ((.28, 'red2', .034), (.52, 'white2', .026), (.76, 'red2', .034)): G.ribbon(k, [B.P(AT - a, lo_(a) + (hi_(a) - lo_(a)) * q) for a in X], [B.N(AT - a, lo_(a)) for a in X], w, .007)
    # ---- wheels in their houses ----
    seg = 40 if near else 10
    for x0 in D['axles']:
        yb = B.P(B.ax(x0), wr)[1]; yo = yb - .028; c = A(x0, yo, wr); T = [pi * i / na for i in range(na + 1)]; S_ = [B.P(B.ax(x0 + math.cos(t) * Ra), wr + math.sin(t) * Ra) for t in T]
        G.grid('well', [[p, A(p[0], yb - .30, p[2])] for p in S_], [[A(-math.cos(t), 0, -math.sin(t))] * 2 for t in T]); G.add('well', [A(x0 + math.cos(t) * Ra, yb - .30, wr + math.sin(t) * Ra) for t in T] + [A(x0 - Ra, yb - .30, sill + .02), A(x0 + Ra, yb - .30, sill + .02)], [A(0, 1, 0)] * (na + 3), [tuple(range(na + 3))])
        if near: G.grid('trim' if D['cladding'] else 'dirt2', [[p + A(0, .001, 0), A(x0 + math.cos(t) * (Ra - .012), p[1] - .018, wr + math.sin(t) * (Ra - .012))] for p, t in zip(S_, T)], [[A(-math.cos(t) * .5, .8, -math.sin(t) * .5)] * 2 for t in T])
        r = wr; rr = .665 * r if kind != 'pickup' else .60 * r
        if near:
            G.lathe('tyre', c, [(rr - .004, -.012), (rr + .014, .006), (r * .93, .006), (r * .99, -.022)], seg); G.lathe('tread', c, [(r * .99, -.022), (r, -.05), (r, -.19)], seg); G.add('tread', [c + A(math.cos(i * 2 * pi / 20) * r * .985, -.19, math.sin(i * 2 * pi / 20) * r * .985) for i in range(20)], [A(0, -1, 0)] * 20, [tuple(range(20))])
            G.lathe('rim', c, [(rr * .955, -.030), (rr * .965, -.004), (rr + .002, -.002)], seg); G.lathe('rim2', c, [(rr * .90, -.15), (rr * .94, -.03)], seg, flip=1); disc_ = lambda k, d, q, n: G.add(k, [c + A(0, d, 0)] + [c + A(math.cos(i * 2 * pi / n) * q, d, math.sin(i * 2 * pi / n) * q) for i in range(n)], [A(0, 1, 0)] * (n + 1), [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]); disc_('ink', -.14, rr * .93, 28); disc_('disc', -.105, rr * .70, 18)
            ns, pair, w0, w1 = dict(five=(5, .17, .030, .021), ten=(5, .20, .026, .024), six=(6, 0, .070, .062))[D['wheel']]; k_ = r / .33
            for i in range(ns):
                for s_ in ((-1, 1) if pair else (0,)):
                    a = i * 2 * pi / ns + pi / 2; b = a + s_ * pair; p, q = A(math.cos(a + s_ * .30), 0, math.sin(a + s_ * .30)) * rr * .20, A(math.cos(b), 0, math.sin(b)) * rr * .965; t = unit(q - p); n = A(-t[2], 0, t[0]); L = [(p, w0 * k_, -.024), (q, w1 * k_, -.010)]
                    G.grid(lambda i, j: 'rim' if j == 1 else 'rim2', [[c + m + n * h * e + A(0, d - g, 0) for e, g in ((-1.25, .05), (-1, 0), (1, 0), (1.25, .05))] for m, h, d in L], [[unit(n * e + A(0, .4 if abs(e) > 1 else 1.6, 0)) for e in (-1.25, -.35, .35, 1.25)] for _ in L])
            G.lathe('rim', c, [(rr * .23, -.050), (rr * .22, -.020), (rr * .13, -.014)], 12, flip=-1); G.lathe('trim2', c, [(rr * .13, -.014), (rr * .11, -.006), (0.001, -.004)], 10, flip=-1)
            for i in range(5): a = i * 2 * pi / 5 + .3; G.lathe('ink', c + A(math.cos(a) * rr * .175, -.012, math.sin(a) * rr * .175), [(.0105, 0), (.001, .001)], 5, flip=-1)
        else:
            G.lathe('tyre', c, [(rr, 0), (r * .97, .004), (r, -.18)], seg); G.add('ink', [c + A(math.cos(i * 2 * pi / 10) * rr, -.03, math.sin(i * 2 * pi / 10) * rr) for i in range(10)], [A(0, 1, 0)] * 10, [tuple(range(10))]); a_ = [A(math.cos(b), 0, math.sin(b)) for b in np.linspace(0, 2 * pi, 21)]
            G.add('tread', [c + A(math.cos(i * 2 * pi / 10) * r, -.18, math.sin(i * 2 * pi / 10) * r) for i in range(10)], [A(0, -1, 0)] * 10, [tuple(range(10))])      # the side towards the car, seen under it from behind
            for i in range(5): b = i * 2 * pi / 5 + pi / 2; t = A(math.cos(b), 0, math.sin(b)); n = A(-t[2], 0, t[0]); G.add('rim', [c + n * .035, c - n * .035, c + t * rr - n * .05, c + t * rr + n * .05], [A(0, 1, 0)] * 4, [(0, 1, 2, 3)])
    # the floor of the car, dark, a hand above the road
    zf = sill + .035; G.add('well', [A(B.xf - .25, 0, zf), A(B.xf - .25, B.W * .6, zf), A(D['axles'][0] + Ra, B.W * .68, zf), A(D['axles'][0] - Ra, B.W * .68, zf), A(D['axles'][0] - Ra, B.W * .93, zf), A(D['axles'][1] + Ra, B.W * .93, zf), A(D['axles'][1] + Ra, B.W * .68, zf), A(D['axles'][1] - Ra, B.W * .68, zf), A(B.xr + .25, B.W * .6, zf), A(B.xr + .25, 0, zf)], [A(0, 0, -1)] * 10, [tuple(range(10))])
    for x, i in ((B.xf, 1), (B.xr, -1)): a, b = B.P(0 if i > 0 else AT, lowa(0 if i > 0 else AT)), B.P(.62 if i > 0 else AT - .62, lowa(.62 if i > 0 else AT - .62)); G.add('well', [a, b, A(x - i * .25, B.W * .6, zf), A(x - i * .25, 0, zf)], [A(0, 0, -1)] * 4, [(0, 1, 2, 3)])      # up to the lip of the bumper
    return G, B, D
MODELS = {}
# material, tint (None: the car's own paint), share of road salt
SKIN = dict(paint=('gloss', None, 0), dirt1=('metal', None, .11), dirt2=('metal', None, .19), dirt3=('metal', None, .27), glass=('glassdark', (.55, .62, .70), 0), black=('gloss', (.10, .10, .105), 0), ink=('leather', (.10, .10, .10), 0), ink2=('gloss', (.10, .20, .42), 0), trim=('leather', (.62, .62, .62), 0), trim2=('steel', (.62, .63, .65), 0), chrome=('steel', (1.35, 1.36, 1.38), 0), rim=('steel', (1.55, 1.56, 1.58), 0), rim2=('steel', (.90, .90, .92), 0), disc=('steel', (.62, .56, .52), 0), tyre=('leather', (.56, .55, .54), 0), tread=('leather', (.72, .72, .73), 0), well=('leather', (.22, .22, .23), 0),
  housing=('gloss', (.30, .31, .33), 0), mirror=('steel', (1.5, 1.5, 1.52), 0), lens=('gloss', (.82, .86, .90), 0), white=('gloss', (1.1, 1.12, 1.15), 0), white2=('gloss', (.80, .78, .78), 0), amber=('gloss', (.95, .42, .06), 0), red=('gloss', (.50, .035, .03), 0), red2=('gloss', (.80, .07, .05), 0), plate=('drywall', (1.0, 1.04, 1.08), 0))
def lay(key, V, N, F, M, color, snow=0., mat=None, tint=None):
    m, t, k = SKIN[key] if key else (mat, tint, 0)
    if t is None: g = 1.38 if m == 'metal' else .92; t = [min(1.9, math.sqrt((c * g) ** 2 * (1 - k) + (.60 * g) ** 2 * k * q)) for c, q in zip(color, (.98, .96, .93))]
    paint(*t); me = bpy.data.meshes.new('car'); me.from_pydata([tuple(v) for v in V], [], F); me.update(); o = add(me, m, M.copy(), snow, True); r = M.to_3x3(); n = [tuple((r @ Vector(q)).normalized()) for q in N]; me.normals_split_custom_set_from_vertices(n); return o
def white(B, D, kind, near, deep, snow=1.):
    """Last night's snow: a skin that follows the sheet under it, thick in the middle, torn at the edge, blown thin toward the front."""
    s = R.random() * 90; out = []; k = lambda x, y, f=1.: noise.noise((x * 2.1 * f + s, y * 2.4 * f, s)) * .55 + noise.noise((x * 5.7 * f, y * 6.1 * f + s, 1)) * .22; V, N, F = [], [], []
    def sheet(P):      # P: rows of (point, normal, thickness); where the thickness runs out the skin dives under the paint
        o = len(V); m = len(P[0]); Q = np.array([[p + n * max(min(h, 1.) - .006, -.014) for p, n, h in r] for r in P]); du, dv = np.gradient(Q, axis=0), np.gradient(Q, axis=1); W = np.cross(du, dv)
        for i, r in enumerate(P):
            for j, (p, n, h) in enumerate(r): w = W[i, j]; w = unit(w if w @ n > 0 else -w); V.append(Q[i, j]); N.append(unit(w + n * .25))
        for i in range(len(P) - 1):
            for j in range(m - 1):
                q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
                if max(P[a][b][2] for a, b in q) <= .004: continue
                f = tuple(o + a * m + b for a, b in q); a, b, c = (Q[t] for t in q[:3]); F.append(f if np.cross(b - a, c - a) @ P[i][j][1] > 0 else f[::-1])
    Z = (11, 8) if near else (6, 4); C = D['cab']; tuck = lambda d, w=.10: min(1, max(0, d) / w) ** .5
    Et = [B.P(a, B.T(B.xy(a)[0][0])) for a in np.linspace(0, B.AT, 160)]; ex, ey = np.array([p[0] for p in Et])[::-1], np.array([p[1] for p in Et])[::-1]; rim = lambda x: float(np.interp(x, ex, ey))      # how wide the hood and the deck are at x
    even = lambda q: q * .45 + (.5 - .5 * math.cos(q * pi)) * .55      # closer together at the rim, where it rounds off
    def field(x0, x1, yw, h, n, thin, nx, ny, fr=.0):
        L = []
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * even(i / nx); r = []
            for j in range(ny + 1): y = yw(x) * (even(j / ny) * 2 - 1); d = min(yw(x) - abs(y), abs(x - x0), abs(x1 - x)); r.append((A(x, y, h(x, y)), n(x, y), deep * (tuck(d, .16) * (1.02 + .8 * k(x, y)) - thin - fr * (i / nx) ** 1.6) if d > .003 else -.02))
            L.append(r)
        sheet(L)
    field(C[-1][1][0] + .015, C[0][1][0] - .015, lambda x: float(np.interp(x, [B.Up[-1][0], C[7][1][0], C[6][1][0], C[3][1][0], C[2][1][0], B.Up[0][0]], [C[8][1][1] * 1.5, C[7][1][1], C[6][1][1], C[3][1][1], C[2][1][1], C[1][1][1]])) - .008, B.r, B.rn, .04, *Z)
    field(C[0][0][0] + .03, B.P(0, B.T(B.xf))[0] - .06, lambda x: max(.05, rim(x) - .10), B.h, B.hn, .22, *Z, .62)
    if D.get('bed'): field(D['bed'][0] + .02, D['bed'][1] - .02, lambda x: B.W - .185, lambda x, y: .80 + .03 * abs(y), lambda x, y: A(0, 0, 1), -.9, *Z)
    elif kind == 'sedan': field(B.P(B.AT, B.T(B.xr))[0] + .06, C[-1][0][0] - .02, lambda x: max(.05, rim(x) - .10), B.h, B.hn, .10, *Z)
    for u1, t0, t1, th in ((1.9, .04, .62, 1.05), *(((7.1, .04, .60, .95),) if kind == 'sedan' else ())):      # drifted against the glass, more of it low down
        L = []; nu, nt = (12, 6) if near else (4, 2)
        for i in range(nu + 1):
            q = i / nu * 2 - 1; u = abs(q) * u1 if u1 < 4 else 9 - abs(q) * (9 - u1); r = []
            for j in range(nt + 1): t = t0 + (t1 - t0) * j / nt; m = A(1, 1 if q > 0 else -1, 1); p, n = B.cab(u, t) * m, B.cabn(u, t) * m; r.append((p, n, deep * .72 * (th * (1 - j / nt) ** .8 * tuck((1 - abs(q)) * .7) - .18 + .9 * k(p[0] * .6, p[1]))))
            L.append(r)
        sheet(L)
    return V, N, F
def car(kind, x, y, z, rz=0, color=(.5, .5, .5), rx=0, snow=1., lights=False, coll=True, drift=.1, near=None):
    """near: the full model or the plain one for the distance; without it, whatever one can walk up to is full."""
    near = bool(coll) if near is None else near; q = MODELS.get((kind, near)) or MODELS.setdefault((kind, near), model(kind, near)); G, B, D = q; M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'Y'); was = NOW[1]
    for k, (V, N, F) in G.g.items(): lay(k, V, N, F, M, color)
    if drift and snow: V, N, F = white(B, D, kind, near, drift * .6); lay(None, V, N, F, M, color, 1., 'snow', (.95, .97, 1.))
    if lights:
        for sd in (-1, 1): p = M @ Vector((D['plan'][2][0] + .05, sd * .62, (D['lamp'][1][1] + D['lamp'][1][2]) / 2)); light(p, (1., .93, .8), 1.5); halo(p, (1., .93, .8), .6)
    paint(*was)
    if coll: L, W, a, b, h = SOLID[kind]; col((x, y, z + .55), (L, W, 1.1), rz); c = (a + b) / 2; col((x + math.cos(rz) * c, y + math.sin(rz) * c, z + h / 2), ((b - a) + .5, W * .8, h), rz)

def tiny(kind, x, y, z, rz=0, color=(.5, .5, .5), rx=0, snow=.9):
    """A car a few hundred metres off: hood, glass and roof in one silhouette on dark wheels, some eighty triangles, for client/horizon.js to draw."""
    D = KINDS[kind]; M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'Y'); was = NOW[1]; f, r, W = D['plan'][0][0], D['plan'][-1][0], D['plan'][7][1]; T = lambda q: float(np.interp(q, *zip(*D['top']))); lo = D['sill']; c0, c1 = D['cab'][0], D['cab'][-1]; bed = D.get('bed'); hr = max(h for _, h in D['roof'])
    def loft(R, m, t, sn):      # R: rows across the car, each a list of corners from left to right
        V = [M @ Vector(p) for q in R for p in q]; n = len(R[0]); me = bpy.data.meshes.new('t'); me.from_pydata(V, [], [(i * n + j, i * n + j + 1, i * n + n + j + 1, i * n + n + j) for i in range(len(R) - 1) for j in range(n - 1)]); me.update(); o = M @ Vector((0, 0, lo + .35))
        for p in me.polygons:
            if p.normal.dot(p.center - o) < 0: p.flip()
        me.update(); paint(*t); return add(me, m, Matrix(), sn)
    X = [r, r + .4, 0, c0[0][0], f - .4, f]; w = [.82, .97, 1, 1, .95, .76]; row = lambda q, k, e: [(q, -W * k * .93, lo), (q, -W * k, lo + (T(q) - lo) * .6 * e), (q, -W * k * .9, lo + (T(q) - lo) * e), (q, W * k * .9, lo + (T(q) - lo) * e), (q, W * k, lo + (T(q) - lo) * .6 * e), (q, W * k * .93, lo)]
    loft([row(q, k, e) for q, k, e in zip(X, w, [.88, 1, 1, 1, 1, .86])], 'metal', color, snow); loft([row(X[0], .8, .86)[:3], row(X[0], .8, .86)[:2:-1]], 'metal', [v * .6 for v in color], 0); loft([row(X[-1], .74, .86)[:3], row(X[-1], .74, .86)[:2:-1]], 'metal', [v * .5 for v in color], 0)
    a, b = D['cab'][3], D['cab'][6]; P = [(c1[0][0], b[0][1]), (c0[0][0], a[0][1])]; Q = [(c1[1][0], b[1][1]), (c0[1][0], a[1][1])]
    for (q0, y0), (q1, y1), (u0, v0), (u1, v1) in ((*P, *Q),): B_ = [(q0, -y0 * .95, T(q0)), (q1, -y1 * .9, T(q1)), (q1, y1 * .9, T(q1)), (q0, y0 * .95, T(q0)), (q0, -y0 * .95, T(q0))]; H = [(u0, -v0, hr - .06), (u1, -v1, hr - .05), (u1, v1, hr - .05), (u0, v0, hr - .06), (u0, -v0, hr - .06)]; loft([B_, H], 'metal', (.16, .18, .21), 0); loft([[H[0], H[3]], [((u0 + u1) / 2, -v0, hr), ((u0 + u1) / 2, v0, hr)], [H[1], H[2]]], 'metal', color, snow)
    for q in D['axles']:
        for sd in (-1, 1): n = 6; o = [(q + math.cos(i * 2 * pi / n) * D['wr'], sd * (W + .01), D['wr'] + math.sin(i * 2 * pi / n) * D['wr']) for i in range(n)]; me = bpy.data.meshes.new('t'); me.from_pydata([M @ Vector(p) for p in o], [], [tuple(range(n))]); me.update(); paint(.10, .10, .11); add(me, 'metal', Matrix(), 0)
    paint(*was)
