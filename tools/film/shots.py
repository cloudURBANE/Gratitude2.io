# The storyboard. Every shot has n frames, build() for Blender and comp() for what is added afterwards. Frames are local to the shot.
import math
from types import SimpleNamespace as NS
ORDER = ['moon', 'chalk', 'rise', 'glare', 'drop', 'blade', 'burst', 'swarm', 'erupt', 'roar', 'title']
LEN = dict(moon=46, chalk=28, rise=44, glare=20, drop=26, blade=18, burst=22, swarm=30, erupt=52, roar=28, title=66)
START = {}; _t = 0
for _k in ORDER: START[_k] = _t; _t += LEN[_k]
TOTAL = _t; MOON = (.55, .72, 1.0)
def clamp(t, a=0.0, b=1.0): return max(a, min(b, t))
def ease(f, a, b, p=3): t = clamp((f - a) / (b - a)); return t ** p / (t ** p + (1 - t) ** p)
def out(f, a, b, p=3): return 1 - (1 - clamp((f - a) / (b - a))) ** p
def lerp(a, b, t): return a + (b - a) * t
def mix3(a, b, t): return tuple(lerp(x, y, t) for x, y in zip(a, b))
def hit(f, a, d=3.0): return 0 if f < a else math.exp(-(f - a) / d)
def spring(f, a, w=.6, d=.12): t = max(0.0, f - a); return 1 - math.exp(-d * t) * math.cos(w * t)

# ---- timing shared by picture and sound ----
TOLL = (6, 30); STROKE = ((2, 6), (8, 17)); RISE = dict(marrow=8, chalk=2, tweed=5, coach=11); IGNITE = dict(chalk=27, tweed=30, coach=32, marrow=35); LAND = dict(red=5, blue=9, green=12); SHOTS_AT = [2 + i * 2 for i in range(9)]; SLAM = dict(ninjas=4, vs=9, mega=16, dragons=22); SLASH = 34; EYE = 42; CLAWS = (18, 22); ROAR_AT = 26; FIRE_AT = 9
# One steady flame with a small flutter, never a strobe: flicker is kept well under what can hurt a photosensitive child.
def flash(f): return (.80 + .20 * ((f - SHOTS_AT[0]) % 2 < 1)) if SHOTS_AT[0] <= f <= SHOTS_AT[-1] + 1 else .4 * hit(f, SHOTS_AT[-1] + 2, 1)
# ---- moon ----
def moon_eye(f): t = ease(f, -14, 60, 2); return mix3((6.4, -33.0, .75), (3.6, -25.5, 1.55), t)
MOON_BELFRY = (0, 1.05, 10.2)
def moon_dir(f): e = moon_eye(f); d = [b - a for a, b in zip(e, MOON_BELFRY)]; L = math.hypot(*d); d = [x / L for x in d]; u = lerp(-.085, .012, out(f, -6, 44, 1.6)); return (d[0] + .010, d[1], d[2] + u)
# ---- erupt ----
def dragon_up(f): return clamp(out(f, 3, 26, 2.6) * 1.02 + .02 * math.sin(f * .3) * out(f, 20, 30))
ERUPT_MOON = (-.17, .83, .53)
def fire_up(f): return clamp((f - ROAR_AT - 5) / 4) * (1 - .0 * f)
# ---- title: the menu's own letters and the menu's cut, in its units, put into the scene ----
LOGO_W = 7.0; LU = LOGO_W / 652; LC = (285, 126)
def lpos(x, y, d=0): return ((x - LC[0]) * LU, d, (LC[1] - y) * LU)
CUT = ((-50, 190), (666, 69))
def cut_at(f): return clamp((f - SLASH + 2) / 4.5)               # how far along the cut the tip is
