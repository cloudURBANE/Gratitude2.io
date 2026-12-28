# The soundtrack, synthesised from nothing and cut to the same timing table as the picture: python sound.py out.wav
import os, sys; sys.path[:0] = [p for p in os.environ.get('FILM_LIB', '').split(':') if p]
import numpy as np, math
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
import shots as T
SR = 48000; r = np.random.default_rng(11); TAU = 2 * math.pi; N = int(SR * (T.TOTAL / 24 + .02)); dry, wet = np.zeros((N + SR * 6, 2)), np.zeros((N + SR * 6, 2))
tt = lambda d: np.arange(int(d * SR)) / SR
def filt(x, lo=None, hi=None, o=2): s = butter(o, [lo, hi], 'band', fs=SR, output='sos') if lo and hi else butter(o, lo or hi, 'high' if lo else 'low', fs=SR, output='sos'); return sosfilt(s, x)
noise = lambda d: r.normal(size=int(d * SR))
def sweep(f): return np.cumsum(f) / SR * TAU                    # phase of a changing pitch
def fade(x, a=.004, b=.02): n, m = max(1, int(a * SR)), max(1, int(b * SR)); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def put(x, at, g=1.0, pan=0.0, rev=.25, to=None):              # at: seconds
    i = max(0, int(at * SR)); x = np.asarray(x); x = x[:len(dry) - i]; l, q = math.cos((pan + 1) * PI4), math.sin((pan + 1) * PI4); s = x[:, None] * [l, q] * g * 1.2 if x.ndim == 1 else x * g; dry[i:i + len(x)] += s; wet[i:i + len(x)] += s * rev
PI4 = math.pi / 4; at = lambda shot, f: (T.START[shot] + f) / 24
def taiko(p=1.0, d=1.1, hard=1.0): t = tt(d); f = 52 * p * (1 + 1.5 * np.exp(-t * 28)); b = np.sin(sweep(f)) * np.exp(-t * 4.2) + .45 * np.sin(sweep(f * 1.59)) * np.exp(-t * 9); return fade(np.tanh((b * 1.5 + filt(noise(d), 180, 2600) * np.exp(-t * 60) * 1.6 * hard) * 1.4), .001)
def boom(d=2.6): t = tt(d); return fade(np.tanh(np.sin(sweep(30 + 60 * np.exp(-t * 6))) * np.exp(-t * 1.5) * 2) + filt(noise(d), hi=130) * np.exp(-t * 2.2) * 1.8, .002, .3)
def bell(f=196, d=5.5): t = tt(d); x = sum(a * np.sin(TAU * f * k * t + r.uniform(0, 6)) * np.exp(-t * q) * (1 + .15 * np.sin(TAU * w * t)) for k, a, q, w in [(.5, .7, .5, .7), (1, 1, .8, 1.1), (1.003, .6, .8, .4), (1.19, .8, 1.1, 1.7), (1.5, .45, 1.5, 0), (2, .9, 1.5, 2.1), (2.51, .4, 2.4, 0), (3.01, .45, 3, 0), (4.17, .3, 4.5, 0), (5.43, .22, 7, 0), (6.8, .15, 10, 0)]); return fade(x + filt(noise(d), 1500, 6000) * np.exp(-t * 90) * 1.2, .001, .5)
def shing(d=1.6, f=2300): t = tt(d); x = sum(np.sin(sweep(f * k * (1 + .02 * np.exp(-t * 14)))) * np.exp(-t * (2.2 + k)) / (1 + .4 * i) for i, k in enumerate((1, 1.51, 2.27, 2.94, 3.71))); w = filt(noise(d), 3500, 12000) * np.exp(-((t - .10) / .08) ** 2) * 1.3; return fade(x * np.clip(t / .09, 0, 1) ** 2 * .6 + w, .002, .2)
def whoosh(d=.5, lo=300, hi=3200, peak=.6): t = tt(d); u = t / d; e = np.where(u < peak, (u / peak) ** 2.4, ((1 - u) / (1 - peak)) ** 1.6); a, b = noise(d), noise(d); return fade((filt(a, lo, lo * 3) * (1 - e) + filt(b, lo * 2, hi) * e) * e, .005)
def bones(d=.5, n=16): x = np.zeros(int((d + .2) * SR)); [x.__setitem__(slice(i, i + len(q)), x[i:i + len(q)] + q) for i, q in ((int(r.uniform(0, 1) ** 1.3 * d * SR), knock(r.uniform(650, 2300), .12) * r.uniform(.3, 1)) for _ in range(n)) if i + len(q) <= len(x)]; return x
def knock(f, d=.1): t = tt(d); return fade((np.sin(TAU * f * t) + .5 * np.sin(TAU * f * 2.71 * t)) * np.exp(-t * 75) + noise(d) * np.exp(-t * 600) * .5, .0005)
def saw(f, t, h=26, ph=0): return sum(np.sin(TAU * f * k * t + ph * k) / k for k in range(1, h) if f * k < 9000)
def braam(notes=(36.7, 55, 73.4, 110, 146.8), d=3.0): t = tt(d); x = sum(saw(f * (1 + dt), t, 30, r.uniform(0, 6)) * g for f, g in zip(notes, (1, .8, .9, .55, .35)) for dt in (-.006, 0, .007)); o = np.exp(-t * 1.5); y = filt(x, hi=420) * 1.0 + filt(x, 420, 2600) * o * 1.1; return fade(np.tanh(y * .55 * (np.clip(t / .03, 0, 1))) * np.exp(-t * .75), .002, .6)
def roar(d=2.0, p=1.0): t = tt(d); u = t / d; f = p * (62 + 46 * np.sin(np.clip(u * 1.15, 0, 1) * math.pi) ** .7 + filt(noise(d), hi=9) * 90); s = sweep(f); g = (np.sin(s) + .6 * np.sign(np.sin(s * .5)) + .5 * np.sin(s * 2 + np.sin(s * .5) * 2)); g = np.tanh(g * 2.2 + noise(d) * .55) * (1 + .6 * np.sin(sweep(27 + 8 * u))); y = filt(g, 90, 300) * 1.2 + filt(g, 380, 800) * 1.5 + filt(g, 1000, 1700) * .9 + filt(noise(d) * (1 + g), 2200, 5200) * .35; e = np.clip(t / .12, 0, 1) * np.clip((1 - u) / .35, 0, 1) ** 1.3; return np.tanh(y * 1.5) * e
def fire(d): t = tt(d); return (filt(noise(d), hi=240, lo=40) * 1.6 + filt(noise(d), 400, 2400) * .5 * (1 + .6 * filt(noise(d), hi=14) * 12)) * np.clip(t / .25, 0, 1) * np.clip((d - t) / .5, 0, 1)
def shot_(): t = tt(.42); return fade(np.tanh((filt(noise(.42), 700, 9000) * np.exp(-t * 55) * 2.6 + filt(noise(.42), 120, 900) * np.exp(-t * 20) * 2.0 + np.sin(sweep(55 + 160 * np.exp(-t * 40))) * np.exp(-t * 16) * 1.6) * 1.5), .0005)
def zing(f): t = tt(1.1); return fade(np.sin(sweep(f * (1 + .6 * np.exp(-t * 16))) + 2.2 * np.exp(-t * 5) * np.sin(TAU * f * 1.41 * t)) * np.exp(-t * 3.6) * np.clip(t / .012, 0, 1) + .5 * np.sin(TAU * f * 2.01 * t) * np.exp(-t * 6), .002)
def chirp(a, b, d=.09): t = tt(d); return fade(np.sign(np.sin(sweep(np.linspace(a, b, len(t))))) * .35 + np.sin(sweep(np.linspace(a, b, len(t)))) * .6, .004, .02)
def string(f, d=.16): t = tt(d); return fade(filt(saw(f, t, 24) + saw(f * 1.006, t, 24, 1) + saw(f * 2, t, 14, 2) * .5, hi=1500) * np.exp(-t * 11) + filt(noise(d), 900, 2500) * np.exp(-t * 90) * .3, .004)
D2 = 73.42; NOTE = lambda s: D2 * 2 ** (s / 12)
# air and drone under the first half
d = at('drop', 0) + .3; t = tt(d); e = np.clip(t / 1.2, 0, 1); put(fade((sum(saw(f, t, 14, r.uniform(0, 6)) for f in (36.7, 36.95, 55.1, 73.2)) * .16), .4, .3) * e * (1 + .5 * np.sin(TAU * .45 * t)), 0, .34, 0, .3)
w = np.stack([filt(noise(d), 250, 900), filt(noise(d), 250, 900)], 1) * (.5 + .5 * np.sin(TAU * .31 * t + 1))[:, None] * e[:, None]; put(fade(w[:, 0], .3, .5), 0, .16, -.6); put(fade(w[:, 1], .3, .5), 0, .16, .6)
# moon
put(boom(), 0, .55); [put(bell(196 if i == 0 else 196), at('moon', f), .42 if i == 0 else .50, .1, .8) for i, f in enumerate(T.TOLL)]; put(taiko(.8), at('moon', T.TOLL[1]), .5); put(whoosh(.7, 200, 1800, .9), at('chalk', 0) - .66, .35)
# chalk
put(taiko(), at('chalk', 0), .55)
for i, (a, b) in enumerate(T.STROKE): L = (b - a) / 24; q = tt(L); s = filt(noise(L), 1700, 6500) * (.55 + .45 * np.sign(np.sin(sweep(95 + 60 * q / L)))) + .10 * np.sin(sweep(2900 + 500 * np.sin(q * 60))) * (i == 1) * np.clip((q / L - .5) * 4, 0, 1); put(fade(s, .01, .02), at('chalk', a), .42, .2, .35); put(knock(1500, .06), at('chalk', a), .5, .2)
put(knock(1150, .12), at('chalk', T.STROKE[1][1]), .9, .2, .5); put(taiko(1.3), at('chalk', T.STROKE[1][1]), .7); put(bones(.35, 7), at('chalk', T.STROKE[1][1] + 3), .3, .4, .4)
# teachers
put(boom(2), at('rise', 0), .5); put(filt(noise(2.0), hi=95) * np.clip(tt(2.0) * 2, 0, 1) * np.clip(2 - tt(2.0), 0, 1), at('rise', 0), .9)
for i, (k, f) in enumerate(T.RISE.items()): p = (.0, -.5, .5, .2)[i]; put(whoosh(.55, 160, 2400, .25), at('rise', f), .75, p); put(taiko(1 + .12 * i, .9), at('rise', f + 1), .62, p * .5); put(bones(.7, 18), at('rise', f + 6), .34, p, .4)
for i, (k, f) in enumerate(sorted(T.IGNITE.items(), key=lambda q: q[1])): put(zing(NOTE((24, 27, 30, 36)[i])), at('rise', f), .30, (-.5, .5, .2, 0)[i], .6)
put(taiko(1), at('rise', T.IGNITE['marrow']), .7)
# glare
put(zing(NOTE(36)), at('glare', 7), .42, 0, .6); put(knock(420, .2) + 0, at('glare', 9), .9); put(bones(.25, 8), at('glare', 9), .5, 0, .4); put(knock(900, .1), at('glare', 14), 1.1, 0, .5); put(taiko(1.2), at('glare', 14), .6); put(whoosh(.45, 300, 5000, .95), at('drop', 0) - .43, .5)
# the chase: strings and drums from the ninjas to the dragon
seq = (0, 0, 3, 0, 5, 0, 3, 7, 0, 0, 3, 0, 8, 7, 3, 2); a0 = at('drop', T.LAND['red']); a1 = at('erupt', 4); k = 0; t0 = a0
while t0 < a1: u = (t0 - a0) / (a1 - a0); put(string(NOTE(seq[k % 16])), t0, .20 + .16 * u, -.25, .25); put(string(NOTE(seq[k % 16] + 12)), t0, (.05 + .16 * u), .3, .3); k % 4 or put(taiko(1.25 + .25 * (k % 8 == 4), .5), t0, .36 + .2 * u, 0, .2); (k % 2 and u > .45) and put(taiko(2.1, .25, 1.5), t0, .22, .3, .2); t0 += .125; k += 1
for i, (k, f) in enumerate(T.LAND.items()): put(taiko(.8 + .1 * i, 1.2, 1.4), at('drop', f), 1.0 if i == 0 else .75, (0, -.5, .5)[i]); put(whoosh(.35, 400, 4200, .9), at('drop', f) - .3, .45, (0, -.5, .5)[i]); put(whoosh(.5, 150, 1500, .1), at('drop', f), .5, (0, -.5, .5)[i])
put(boom(1.6), at('drop', T.LAND['red']), .5); put(shing(1.7), at('blade', 1), .40, -.1, .6); put(whoosh(.4, 900, 7000, .7), at('blade', 1), .35, -.3); put(shing(1.0, 4100), at('blade', 11), .22, .4, .7)
for i, f in enumerate(T.SHOTS_AT): put(shot_(), at('burst', f), .80, -.12, .22); [put(filt(chirp(r.uniform(3800, 6200), r.uniform(3800, 6200), .07) * np.exp(-tt(.07) * 50), lo=2500), at('burst', f) + r.uniform(.35, .6), .10, r.uniform(-.6, .2), .4)]
# sharpeners
for i in range(150): u = r.uniform() ** .8; put(knock(r.uniform(1400, 4200), .035), at('swarm', 0) + u * T.LEN['swarm'] / 24 * .98, .06 + .16 * u, r.uniform(-.8, .8), .15)
for f, a, b in ((2, 900, 1500), (6, 1300, 900), (9, 700, 1700), (12, 1500, 2300)): put(chirp(a, b), at('swarm', f), .22, r.uniform(-.6, .6), .3)
put(chirp(500, 2600, .42) * np.linspace(.4, 1, int(.42 * SR)), at('swarm', 14), .30, 0, .3); put(whoosh(.62, 250, 3800, .97), at('swarm', 30) - .6, .7)
# the dragon
a = at('erupt', 0); q = tt(3.2); put(filt(noise(3.2), hi=70, o=3) * np.clip(q * 1.6, 0, 1) * np.clip((3.2 - q), 0, 1), a, 2.6); put(boom(3), a + .1, 1.0, 0, .4); put(taiko(.6, 1.6, 1.5), a, 1.0); put(fire(1.2) * 0 + whoosh(1.2, 90, 900, .35), a + .05, 1.1)
for i in range(26): put(knock(r.uniform(140, 520), .18), a + .2 + r.uniform(0, .9), r.uniform(.15, .5), r.uniform(-.7, .7), .4)
for i, f in enumerate(T.CLAWS): put(taiko(.7, 1.4, 2), at('erupt', f), 1.1, (-.5, .5)[i]); put(bones(.35, 14), at('erupt', f), .55, (-.5, .5)[i], .3); put(boom(1.4), at('erupt', f), .5)
for f in (13, 24, 38): put(whoosh(.8, 60, 700, .45), at('erupt', f), .9, 0, .4)
R0 = at('erupt', T.ROAR_AT - 1); put(roar(1.5, 1.0), R0, 1.05, -.2, .5); put(roar(1.5, 1.52), R0 + .02, .45, .3, .5); put(roar(1.5, .5), R0, .8, 0, .3); put(fire(1.3), at('erupt', T.ROAR_AT + 5), .9, 0, .3)
R1 = at('roar', 1); put(roar(1.35, .92), R1, 1.1, .15, .5); put(roar(1.3, 1.9), R1 + .05, .35, -.3, .5); put(taiko(.7, 1.4), at('roar', 0), .9); L = (T.LEN['roar'] - T.FIRE_AT + 5) / 24; put(fire(L), at('roar', T.FIRE_AT), 1.6, 0, .3); q = tt(.75); put(filt(noise(.75), 500, 9000) * (q / .75) ** 3, at('title', 0) - .75, .55)
# title
for i, (k, f) in enumerate(T.SLAM.items()): big = i > 1; put(taiko(.75 if big else 1.1, 1.6, 1.8), at('title', f), 1.25 if big else .95); put(boom(2.4), at('title', f), .95 if big else .4); put(knock(210 + 40 * i, .3), at('title', f), .8, 0, .5); put(whoosh(.24, 200, 3000, .95), at('title', f) - .23, .5); [put(filt(noise(1.0), 3000, 9000) * np.exp(-tt(1.0) * 6), at('title', f), .12)]
put(braam(), at('title', T.SLAM['mega']), .85, -.1, .4); put(braam((36.7, 58.3, 87.3, 116.5, 174.6), 2.6), at('title', T.SLAM['dragons'] + 0), .60, .1, .45); put(fire(2.4), at('title', 0), .35); put(whoosh(.45, 700, 7000, .85), at('title', T.SLASH) - .38, .7); put(shing(1.9, 2600), at('title', T.SLASH) - .04, .60, .1, .6); put(taiko(.9, 1.4, 1.6), at('title', T.SLASH), .9)
put(whoosh(.3, 500, 2600, .5), at('title', T.EYE) - .05, .3); put(zing(NOTE(24)), at('title', T.EYE), .34, .1, .6); put(roar(.9, .62), at('title', T.EYE + 1), .22, .1, .5); put(chirp(1000, 1500, .08), at('title', 48), .20, .5, .4); put(chirp(1500, 2250, .11), at('title', 50.5), .22, .5, .4)      # one Sharpener got away
ir = np.stack([filt(noise(2.6), 140, 5200) * np.exp(-tt(2.6) * 2.7) * np.clip(tt(2.6) / .012, 0, 1) for _ in range(2)], 1); ir /= np.sqrt((ir ** 2).sum(0)); rv = np.stack([fftconvolve(wet[:, i], ir[:, i])[:len(wet)] for i in range(2)], 1); x = (dry + rv * .9)[:N]; x = np.stack([filt(x[:, i], lo=26) for i in range(2)], 1)
e = np.sqrt(np.maximum(1e-9, filt((x ** 2).mean(1), hi=3))); x = x * np.minimum(1.8, (np.percentile(e, 90) / np.maximum(e, 1e-3)) ** .18)[:, None]; n = int(.30 * SR); x[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.5
# loudness as broadcasters measure it, then a gentle look-ahead limiter; repeated because each moves the other
from scipy.signal import resample_poly
from scipy.ndimage import maximum_filter1d, uniform_filter1d
def lufs(x): k = sosfilt([[1.53512485958697, -2.69169618940638, 1.19839281085285, 1, -1.69065929318241, .73248077421585], [1, -2, 1, 1, -1.99004745483398, .99007225036621]], x, axis=0); w = int(.4 * SR); p = np.array([(k[i:i + w] ** 2).mean(0).sum() for i in range(0, len(k) - w, w // 4)]); p = p[p > 10 ** ((-70 + .691) / 10)]; p = p[p > p.mean() / 10]; return -.691 + 10 * math.log10(p.mean())
CEIL = 10 ** (-1.6 / 20)
for _ in range(6): x = x * 10 ** ((-14 - lufs(x)) / 20); pk = np.abs(resample_poly(x, 4, 1, axis=0)).max(1).reshape(-1, 4).max(1)[:len(x)]; g = np.minimum(1, CEIL / np.maximum(maximum_filter1d(pk, 480), 1e-6)); x = x * uniform_filter1d(g, 360)[:, None]
wavfile.write(sys.argv[1], SR, np.round(np.clip(x, -1, 1) * 32767).astype(np.int16)); print('seconds %.2f loudness %.1f' % (N / SR, lufs(x)))
