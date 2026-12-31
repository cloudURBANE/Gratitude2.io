"""Pictures for signage.py: the lower half of the sign sheet, 2048 by 2048 px. Everything is drawn twice as large and then made small.
AT says where each picture lies: x, y, width, height."""
import os, math, random, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scans import scan
H = os.path.dirname(os.path.abspath(__file__)); K = 2
AT = dict(monument=(0, 0, 512, 1024), led=(512, 0, 512, 160), entrance=(1024, 0, 1024, 160), books=(512, 160, 512, 256), lower=(1024, 160, 1024, 256), symbol=(512, 416, 256, 320), banner=(768, 416, 256, 608), closed=(512, 736, 256, 288),
  superior=(1024, 416, 768, 128), sixth=(1024, 544, 768, 128), depot=(1024, 672, 768, 128), snow=(1792, 416, 256, 384), park=(1792, 800, 256, 224), way=(1024, 800, 768, 224),
  hardware=(0, 1024, 1024, 128), drug=(1024, 1024, 1024, 128), outfit=(0, 1152, 1024, 128), diner=(1024, 1152, 1024, 128), camera=(0, 1280, 1024, 128), tailor=(1024, 1280, 1024, 128), marine=(0, 1408, 1024, 128), bakery=(1024, 1408, 1024, 128), ghost=(0, 1536, 1024, 512), ghost2=(1024, 1536, 1024, 512))
WALL = dict(ghost=(38.6, 2.62, 11.2, 4.), ghost2=(66.4, 6.4, 13., 4.6))      # the painted walls: the middle (y, z) of each on a wall that looks west, its width and height in metres
def F(n, s): return ImageFont.truetype(f'{H}/fonts/{n}.ttf', round(s * K))
def noise(w, h, r, seed):
    a = Image.fromarray((np.random.default_rng(seed).random((max(2, h // r + 2), max(2, w // r + 2))) * 255).astype(np.uint8)).resize((w + 2 * r, h + 2 * r), Image.BICUBIC).crop((r, r, r + w, r + h)); return np.asarray(a).astype(np.float32) / 255
def fbm(w, h, r, seed): return sum(noise(w, h, max(1, r >> i), seed + i) * .5 ** i for i in range(4)) / 1.875
class Pic:
    def __init__(s, n, back): s.n = n; _, _, s.w, s.h = AT[n]; s.im = Image.new('RGB', (s.w * K, s.h * K), back); s.d = ImageDraw.Draw(s.im)
    def box(s, x, y, w, h, c, r=0, o=None, t=0): s.d.rounded_rectangle((x * K, y * K, (x + w) * K, (y + h) * K), r * K, c, o, round(t * K))
    def text(s, x, y, t, font, size, c, a='mm', space=0):
        f = F(font, size)
        if not space: s.d.text((x * K, y * K), t, c, f, a); return f.getlength(t) / K
        w = [f.getlength(q) + space * K for q in t]; W = sum(w) - space * K; X = x * K - (W / 2 if a[0] == 'm' else W if a[0] == 'r' else 0)
        for q, e in zip(t, w): s.d.text((X, y * K), q, c, f, 'l' + a[1]); X += e
        return W / K
    def poly(s, c, *p): s.d.polygon([(x * K, y * K) for x, y in p], c)
    def dot(s, x, y, r, c): s.d.ellipse(((x - r) * K, (y - r) * K, (x + r) * K, (y + r) * K), c)
    def worn(s, seed, dirt=.22, chips=0., under=(70, 62, 54), streak=.12):
        """Weather: broad fading, rain streaks from the top edge, and paint gone where it lifts first, at the edges."""
        a = np.asarray(s.im).astype(np.float32); h, w = a.shape[:2]; a *= (1 - dirt + 2 * dirt * fbm(w, h, 160, seed))[..., None]; st = np.repeat(noise(w, 1, 10, seed + 9)[:1], h, 0) * np.linspace(1, .25, h)[:, None]; a *= (1 - streak * np.clip(st * 2 - .7, 0, 1))[..., None]; a *= (.97 + .06 * np.random.default_rng(seed).random((h, w)))[..., None]
        if chips: y, x = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y)) / (12. * K); m = np.clip((fbm(w, h, 36, seed + 20) + .28 * np.exp(-e) - (1 - chips)) * 26, 0, 1)[..., None]; a = a * (1 - m) + np.array(under) * (.8 + .4 * noise(w, h, 5, seed + 3))[..., None] * m
        s.im = Image.fromarray(a.clip(0, 255).astype(np.uint8)); s.d = ImageDraw.Draw(s.im); return s
    def snow(s, d=.06, seed=1):
        """Snow the wind has packed against the foot of the letters and along the top edge."""
        a = np.asarray(s.im).astype(np.float32); h, w = a.shape[:2]; y = np.linspace(0, 1, h)[:, None]; m = np.clip((fbm(w, h, 60, seed) - .5) * 1.3 + (d - np.minimum(y, (1 - y) * .8)) / d, 0, 1)[..., None]; a = a * (1 - m) + np.array((176, 186, 200)) * m; s.im = Image.fromarray(a.clip(0, 255).astype(np.uint8)); return s
def arrow(p, x, y, s, way, c):
    a = dict(r=0, d=math.pi / 2, l=math.pi, u=-math.pi / 2)[way]; q = lambda u, v: (x + (u * math.cos(a) - v * math.sin(a)) * s, y + (u * math.sin(a) + v * math.cos(a)) * s); p.poly(c, q(-.5, -.11), q(.08, -.11), q(-.16, -.36), q(.12, -.36), q(.5, 0), q(.12, .36), q(-.16, .36), q(.08, .11), q(-.5, .11))
def reader(p, x, y, s, c):
    """The library symbol of American road signs: somebody seated, reading an open book."""
    q = lambda *a: [(x + u * s, y + v * s) for u, v in a]; p.dot(x - .10 * s, y - .33 * s, .115 * s, c); p.poly(c, *q((-.30, -.16), (-.18, -.21), (-.02, -.19), (.04, -.02), (.04, .12), (.27, .12), (.30, .18), (.30, .47), (.17, .47), (.17, .26), (-.20, .26), (-.30, .16)))
    p.poly(c, *q((.10, -.20), (.24, -.12), (.24, .07), (.10, -.01))); p.poly(c, *q((.27, -.12), (.41, -.20), (.41, -.01), (.27, .07)))
def ghost(n, lines, seed, inks, back):
    """A wall painted a hundred years ago. What is left is alpha: the paint holds on the face of the bricks and is gone from the joints."""
    p = Pic(n, back); w, h = p.im.size; p.box(8, 8, p.w - 16, p.h - 16, None, 0, inks[0], 7); p.box(22, 22, p.w - 44, p.h - 44, None, 0, inks[0], 2.5)
    for y, t, f, s, sp, c in lines: p.text(p.w / 2, y, t, f, s, inks[c], 'mm', sp)
    # the joints of the wall itself: where each pixel lies on it, and how high the scan of the brick stands there (2.2 m to a scan, see kit.py)
    yc, zc, W, HH = WALL[n]; g = np.asarray(Image.open(scan('brick', 'h')).convert('L')).astype(np.float32); g = (g - np.percentile(g, 4)) / (np.percentile(g, 70) - np.percentile(g, 4)); q = g.shape[0]; iy = (-(zc + HH / 2 - np.arange(h) / h * HH) / 2.2 % 1 * q).astype(int) % q; ix = (-(yc + W / 2 - np.arange(w) / w * W) / 2.2 % 1 * q).astype(int) % q; face = np.clip(g[iy][:, ix], 0, 1)
    a = np.asarray(p.im).astype(np.float32); a *= ((.62 + .6 * fbm(w, h, 220, seed)) * (.55 + .45 * face))[..., None]; y, x = np.mgrid[0:h, 0:w]
    left = .30 + .72 * face - 1.1 * np.clip(fbm(w, h, 150, seed + 7) - .46, 0, 1) * 2 - .35 * np.clip(y / h - .75, 0, 1) * 4 + .3 * (noise(w, h, 5, seed + 2) - .5); e = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y)) / 40; left -= np.clip(1 - e, 0, 1) * .5; al = np.clip((left - .30) * 5, 0, 1); p.im = Image.fromarray(np.dstack([a.clip(0, 255), al * 255]).astype(np.uint8), 'RGBA'); return p
def shop(n, back, ink, t, f, size, seed, sub=None, rule=None, space=6, chips=.18):
    p = Pic(n, back); p.box(0, 0, p.w, p.h, back)
    if rule: p.box(10, 10, p.w - 20, p.h - 20, None, 0, rule, 3)
    y = 66 if not sub else 52; p.text(p.w / 2 + 2, y + 3, t, f, size, tuple(int(v * .35) for v in back), 'mm', space); p.text(p.w / 2, y, t, f, size, ink, 'mm', space)
    if sub: p.text(p.w / 2, 101, sub, 'overpass', 19, ink, 'mm', 5)
    return p.worn(seed, .2, chips, (92, 80, 68))
def draw():
    SL, WH, OUT = (62, 70, 78), (232, 235, 236), []; add = OUT.append
    p = Pic('monument', SL); [p.box(0, y, 512, 2, (38, 43, 48)) for y in (338, 676)]; p.box(48, 60, 9, 420, (226, 178, 44))
    for i, t in enumerate(('Duluth', 'Public', 'Library')): p.text(84, 126 + i * 138, t, 'archivo', 112, WH, 'lm')
    p.text(84, 575, '520', 'archivo', 92, WH, 'lm'); p.text(86, 640, 'West Superior Street', 'archivo', 32, (196, 204, 210), 'lm'); arrow(p, 116, 770, 70, 'r', (226, 178, 44)); p.text(176, 752, 'Entrance', 'archivo', 42, WH, 'lm'); p.text(176, 797, 'Book return', 'archivo', 32, (196, 204, 210), 'lm')
    [p.dot(x, y, 5, (36, 40, 44)) for x in (18, 494) for y in (18, 1006)]; add(p.worn(3, .10, 0, streak=.2).snow(.035, 5))
    p = Pic('led', (9, 9, 10)); m = Image.new('L', (128, 40)); d = ImageDraw.Draw(m)
    for t, y in (('CLOSED', 10), ('SNOW EMERGENCY', 29)): d.text((64, y), t, 255, ImageFont.truetype(f'{H}/fonts/archivo.ttf', 17 if y < 20 else 12.5), 'mm')
    a = np.asarray(m); rr = random.Random(6)
    for j in range(40):
        for i in range(128): on = a[j, i] > 110 and rr.random() > .012; p.dot(i * 4 + 2, j * 4 + 2, 1.55, (255, 158, 38) if on else (30, 25, 20))
    add(p)
    p = Pic('entrance', (228, 232, 232)); p.text(512, 84, 'LIBRARY ENTRANCE', 'archivo', 74, (34, 42, 50), 'mm', 8); a = np.asarray(p.im).astype(np.float32); y = np.linspace(-1, 1, a.shape[0])[:, None, None]; x = np.linspace(0, 1, a.shape[1])[None, :, None]; p.im = Image.fromarray((a * (1 - .20 * y * y) * (.93 + .07 * np.cos(x * 6.283 * 4))).clip(0, 255).astype(np.uint8)); add(p)
    p = Pic('books', (34, 66, 98)); p.text(256, 84, 'BOOK RETURN', 'archivo', 62, WH); p.text(256, 146, 'Open 24 hours', 'archivo', 34, (206, 216, 224)); p.box(40, 186, 432, 3, (140, 160, 178)); p.text(256, 218, 'Duluth Public Library', 'archivo', 28, (206, 216, 224)); add(p.worn(8, .14, .12, (120, 124, 126)))
    p = Pic('lower', SL); p.box(40, 44, 9, 168, (226, 178, 44)); p.text(78, 82, 'Duluth Public Library', 'archivo', 78, WH, 'lm'); p.text(80, 174, 'Lower level   Staff and deliveries', 'archivo', 42, (196, 204, 210), 'lm'); arrow(p, 942, 172, 84, 'l', WH); add(p.worn(12, .16, .1, (110, 112, 112)).snow(.05, 9))
    BL, GR = (0, 74, 142), (0, 98, 66)
    p = Pic('symbol', (150, 154, 158)); p.box(3, 3, 250, 314, BL, 18, WH, 5); reader(p, 128, 108, 176, WH); p.box(20, 212, 216, 3, WH); arrow(p, 128, 262, 84, 'r', WH); add(p.worn(15, .10).snow(.03, 3))
    p = Pic('banner', (30, 58, 82)); r = [(x, 402 + 26 * math.sin(x / 41.) + 10 * math.sin(x / 17.)) for x in range(-4, 264, 4)]; p.poly((58, 104, 132), *r, (260, 612), (-4, 612)); r = [(x, 452 + 22 * math.sin(x / 36. + 2)) for x in range(-4, 264, 4)]; p.poly((122, 160, 176), *r, (260, 612), (-4, 612)); r = [(x, 516 + 18 * math.sin(x / 44. + 4)) for x in range(-4, 264, 4)]; p.poly((206, 214, 214), *r, (260, 612), (-4, 612)); p.dot(182, 350, 34, (226, 178, 44))
    for i, t in enumerate(('Duluth', 'Public', 'Library')): p.text(28, 72 + i * 68, t, 'archivo', 62, WH, 'lm')
    add(p.worn(21, .16, 0, streak=.16))
    p = Pic('closed', (222, 220, 210)); p.box(0, 0, 256, 66, (150, 34, 26)); p.text(128, 36, 'CLOSED', 'archivo', 46, WH); [p.text(128, y, t, 'archivo', s, (34, 36, 40)) for y, t, s in ((102, 'SNOW EMERGENCY', 25), (142, 'Returns: use the', 23), (170, 'outside drop box', 23), (216, 'No fines until', 23), (244, 'we reopen', 23))]; add(p.worn(24, .10))
    for n, a, b, s in (('superior', 'Superior St', 'W', '600'), ('sixth', '6th Ave W', '', ''), ('depot', 'W Michigan St', '', '500')): p = Pic(n, (150, 154, 158)); p.box(3, 3, 762, 122, GR, 12, WH, 4); p.text(384 - (46 if s else 0), 69, a, 'overpass', 84 if len(a) < 12 else 76, WH); s and p.text(738, 38, s, 'overpass', 36, WH, 'rm'); b and p.text(738, 92, b, 'overpass', 36, WH, 'rm'); add(p.worn(30 + len(a), .08).snow(.05, 11))
    RD = (176, 28, 30); p = Pic('snow', (232, 232, 228)); p.box(6, 6, 244, 372, None, 14, RD, 5); p.box(6, 6, 244, 116, RD, 14); p.text(128, 44, 'SNOW', 'overpass', 52, WH); p.text(128, 92, 'EMERGENCY', 'overpass', 37, WH); [p.text(128, y, t, 'overpass', z, RD) for y, t, z in ((164, 'ROUTE', 58), (224, 'NO', 50), (274, 'PARKING', 48), (326, 'WHEN POSTED', 28))]; arrow(p, 128, 354, 34, 'l', RD); add(p.worn(41, .10, .06, (128, 130, 132)).snow(.03, 2))
    p = Pic('park', (150, 154, 158)); p.box(4, 4, 248, 216, BL, 16, WH, 5); p.text(72, 116, 'P', 'overpass', 160, WH); p.text(186, 84, 'PUBLIC', 'overpass', 24, WH); arrow(p, 186, 146, 86, 'l', WH); add(p.worn(43, .10, .05, (128, 130, 132)))
    p = Pic('way', (150, 154, 158)); p.box(4, 4, 760, 216, (36, 60, 84), 14, WH, 4)
    for i, (t, w) in enumerate((('Public Library', 'r'), ('The Depot', 'd'), ('Lake Superior', 'd'))): arrow(p, 62, 48 + i * 62, 48, w, WH); p.text(118, 50 + i * 62, t, 'overpass', 52, WH, 'lm')
    add(p.worn(46, .10).snow(.03, 4))
    CR, GD = (226, 214, 184), (198, 158, 82)
    add(shop('hardware', (34, 54, 44), CR, 'ZENITH HARDWARE', 'oswald', 74, 51, 'TOOLS   ROPE   STOVE PARTS', GD)); add(shop('drug', (222, 214, 196), (128, 30, 28), 'LAKEHEAD DRUG', 'bebas-neue', 98, 52, None, (128, 30, 28))); add(shop('outfit', (58, 42, 32), CR, 'NORTH SHORE OUTFITTERS', 'oswald', 68, 53, None, GD)); add(shop('diner', (112, 26, 26), CR, 'SUPERIOR STREET DINER', 'bebas-neue', 90, 54))
    add(shop('camera', (28, 30, 34), (214, 216, 214), 'ARROWHEAD CAMERA', 'archivo', 62, 55, None, None, 8)); add(shop('tailor', (44, 36, 58), GD, 'LINDQVIST & SONS', 'oswald', 70, 56, 'TAILORS   FURS   ALTERATIONS')); add(shop('marine', (24, 48, 74), CR, 'TWIN PORTS MARINE SUPPLY', 'oswald', 64, 57, None, CR)); add(shop('bakery', (206, 196, 172), (74, 46, 30), 'HILLSIDE BAKERY', 'bebas-neue', 96, 58))
    add(ghost('ghost', ((104, 'ZENITH CITY', 'bebas-neue', 118, 14, 0), (258, 'FLOUR', 'oswald', 176, 34, 1), (392, 'MILLED AT THE HEAD OF THE LAKES', 'bebas-neue', 58, 5, 0), (452, 'SUPERIOR STREET   DULUTH MINN.', 'oswald', 30, 5, 0)), 61, ((222, 212, 186), (206, 160, 78)), (34, 52, 66))); add(ghost('ghost2', ((122, 'LAKE SUPERIOR', 'bebas-neue', 132, 12, 0), (268, 'COAL & ICE', 'oswald', 152, 14, 0), (410, 'WHOLESALE   DOCK No. 4', 'bebas-neue', 70, 8, 1)), 67, ((216, 208, 188), (196, 138, 66)), (70, 36, 30)))
    im = Image.new('RGBA', (2048, 2048), (90, 90, 90, 255)); seen = {p.n for p in OUT}; assert seen == set(AT), set(AT) ^ seen
    for p in OUT: x, y, w, h = AT[p.n]; assert p.im.size == (w * K, h * K), p.n; im.paste(p.im.convert('RGBA').resize((w, h), Image.LANCZOS), (x, y))
    return im
if __name__ == '__main__': import sys; im = draw(); b = Image.new('RGB', im.size, (120, 60, 45)); b.paste(im, mask=im.split()[3]); b.save(sys.argv[1])
