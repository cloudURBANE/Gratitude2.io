#!/usr/bin/env python3
"""Paints assets/sky.webp: a dusty late-afternoon desert sky, from the zenith to 14 degrees under the horizon.
usage: sky.py <output file>. No downloads. The sun sits where light.mjs has it; its disc and glare are drawn live by the game."""
import sys
import numpy as np
from PIL import Image
W, H = 2048, 592
SUN = np.array([-0.66, 0.44, -0.6]); SUN /= np.linalg.norm(SUN); ROT = 0.9826
u = (np.arange(W) + 0.5) / W; v = (np.arange(H) + 0.5) / H; az = (u - ROT) * 2 * np.pi; po = v * 1.8151424
AZ, PO = np.meshgrid(az, po); D = np.stack([np.sin(PO) * np.cos(AZ), np.cos(PO), np.sin(PO) * np.sin(AZ)], -1).astype(np.float32); y = D[..., 1]; s = np.clip((D * SUN).sum(-1), -1, 1)
def noise(p, seed):                                      # value noise over any plane coordinates
    r = np.random.default_rng(seed).random((256, 256)).astype(np.float32); i = np.floor(p).astype(int); f = p - i; f = f * f * f * (f * (f * 6 - 15) + 10); a, b = i[..., 0] & 255, i[..., 1] & 255; a1, b1 = (a + 1) & 255, (b + 1) & 255
    return (r[a, b] * (1 - f[..., 0]) + r[a1, b] * f[..., 0]) * (1 - f[..., 1]) + (r[a, b1] * (1 - f[..., 0]) + r[a1, b1] * f[..., 0]) * f[..., 1]
def fbm(p, seed, n=6, gain=0.52):
    o = 0; a = 1; t = 0
    for k in range(n): o = o + a * noise(p, seed + k); t += a; a *= gain; p = p @ np.array([[1.62, 1.18], [-1.18, 1.62]], np.float32) + 7.3
    return o / t
mix = lambda a, b, t: a + (b - a) * t
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
up = np.clip(y, 0, 1)[..., None]; sun = np.clip(s, 0, 1)[..., None]
base = mix(np.array([0.70, 0.60, 0.50]), np.array([0.30, 0.42, 0.58]), 1 - np.exp(-up * 5.2)); base = mix(base, np.array([0.085, 0.17, 0.345]), sm(0.12, 0.95, up)); base = base * mix(0.86, 1.14, sun) + np.array([0.75, 0.46, 0.22]) * (sun ** 7 * 0.30 + sun ** 40 * 0.42) + np.array([0.16, 0.09, 0.04]) * np.exp(-up * 7) * sun ** 2
# two decks of cloud on planes overhead: broken puffs lower down, combed ice higher up
q = (D[..., [0, 2]] / (np.clip(y, 0, 1)[..., None] + 0.13)).astype(np.float32); toward = SUN[[0, 2]] / np.hypot(SUN[0], SUN[2])
def puffs(p): w = np.stack([fbm(p * 2.6 + 3, 40, 5), fbm(p * 2.6 + 9, 50, 5)], -1) - 0.5; return fbm(p * 2.9 + w * 0.75, 60, 8, 0.56) + (fbm(p * 0.62 + 5, 90, 3) - 0.5) * 1.05
d = puffs(q); d2 = puffs(q + toward * 0.05); d3 = puffs(q + toward * 0.13); cov = sm(0.57, 0.74, d) * sm(0.035, 0.16, y); lit = np.clip(0.60 + (d - d2) * 3.2 + (d - d3) * 1.6 - sm(0.62, 0.9, d) * 0.22, 0.12, 1.25)[..., None]
back = sun ** 5; warm = np.array([1.12, 0.93, 0.74]); cool = np.array([0.40, 0.41, 0.47]); col = mix(cool, warm, np.clip(lit, 0, 1)) * (1 + 0.55 * back) + warm * np.clip(lit - 1, 0, 1); edge = (sm(0.55, 0.64, d) * (1 - sm(0.62, 0.78, d)))[..., None]; col = col + edge * back * np.array([1.3, 0.95, 0.6]) * 0.9
r = np.array([[0.88, -0.48], [0.48, 0.88]], np.float32); c = q @ r * np.array([0.34, 2.1], np.float32); w = fbm(q * 0.7 + 21, 120, 4)[..., None]; ice = sm(0.46, 0.86, fbm(c + w * 2.4, 130, 6)) * sm(0.40, 0.66, fbm(q * 0.33 + 40, 140, 3)) * sm(0.05, 0.3, y)
out = mix(base, mix(np.array([0.86, 0.80, 0.74]), np.array([1.1, 0.95, 0.76]), sun) * (1 + 0.35 * back), (ice * 0.6)[..., None]); out = mix(out, mix(base * 1.05, col, sm(0.03, 0.30, y)[..., None] * 0.55 + 0.45), (cov * 0.93)[..., None])
dust = np.array([0.62, 0.47, 0.34]) * mix(0.85, 1.25, sun ** 2); out = mix(dust, out, sm(-0.015, 0.10, y)[..., None] * 0.85 + 0.15 * (y[..., None] > 0)); out = np.where((y < 0)[..., None], dust * 0.8, out)
out = np.sqrt(np.clip(out * 0.98, 0, 1)); out += (np.random.default_rng(1).random(out.shape) - 0.5) / 255
Image.fromarray((out * 255 + 0.5).clip(0, 255).astype('uint8')).save(sys.argv[1], quality=78, method=6)
