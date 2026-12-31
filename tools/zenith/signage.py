"""The signs of the city: everything that says Duluth Public Library, and the lettering on the buildings round the crossing. Big letters are cut from plate and lit, the rest are pictures
from the lower half of the sign sheet (signage_art.py). What the library is made of here is on record: slate grey panels, 520 West Superior Street, and the yellow sun its architect
painted under the overhang for the long winters. The wording of the smaller signs and all the shops are made up."""
from kit import *
from signage_art import AT, WALL
from PIL import ImageFont
from city import up, wins, L0 as LX
from street import tree
D = os.path.dirname(os.path.abspath(__file__)); N, E, S_, W_ = pi, pi / 2, 0, -pi / 2      # ways a sign can face
SLATE, STEEL, DARK, SUNNY = (.60, .63, .66), (.62, .64, .66), (.13, .135, .145), (1.36, 1.10, .30)
T_ = Matrix.Translation
LOBBY = .37      # which of the rooms behind windows
def pic(n, M, w, h, lit=0):
    """A picture of signage_art.py, w by h metres, facing +z of M. The lower half of the sheet counts on below the first cell."""
    x, y, a, b = AT[n]; q = 1.; was = NOW[1]; paint(*((lit,) * 3 if lit else (1, 1, 1))); o = quad(M, w, h, 'sign', ((x + q) / 2048, -(y + q) / 2048, (x + a - q) / 2048, -(y + b - q) / 2048)); paint(*was); return o
def letters(s, M, size, font, m='metal', depth=.05, tube=0, space=1., align='CENTER', res=3, bold=0):
    """Letters standing on +z of M. size: height of a capital in metres, whatever the typeface. tube: bend glass tube of that radius along their outline instead."""
    cap = dict(archivo=.686, overpass=.70, oswald=.81, bebas=.70, yellowtail=.66)[font]; f = dict(bebas='bebas-neue').get(font, font); cu = bpy.data.curves.new('t', 'FONT'); cu.font = bpy.data.fonts.load(f'{D}/fonts/{f}.ttf', check_existing=True); cu.body = s; cu.size = size / cap; cu.align_x = align; cu.align_y = 'CENTER'; cu.resolution_u = res; cu.space_character = space; cu.offset = bold
    if tube: cu.fill_mode = 'NONE'; cu.bevel_depth = tube; cu.bevel_resolution = 0
    else: cu.extrude = depth / 2
    ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(ob); return add(me, m, M @ T_((0, 0, tube if tube else depth / 2)), 0)
def channel(s, M, size, font, rgb=(.88, .87, .83), depth=.13, space=1., align='CENTER'):
    """Channel letters: a dark metal can, a lit face a finger's width inside its rim."""
    paint(*DARK); letters(s, M @ T_((0, 0, .03)), size, font, 'metal', depth, space=space, align=align); paint(*rgb); letters(s, M @ T_((0, 0, .03 + depth)), size, font, 'lamp', .006, space=space, align=align, bold=-.007 * size); paint()
def b(M, c, s, m, t=(1, 1, 1), bev=.01, snow=0): paint(*t); o = box((0, 0, 0), s, m, bev=bev, snow=snow); o.data.transform(M @ T_(c)); paint(); return o
def panel(n, M, w, h, d=.06, frame=STEEL, lit=0, rim=.03): b(M, (0, 0, -d / 2), (w + rim * 2, h + rim * 2, d), 'metal', frame, .008); return pic(n, M @ T_((0, 0, .02)), w, h, lit)
def neon(s, M, size, font, rgb, space=1.02): paint(*rgb); letters(s, M @ T_((0, 0, .05)), size, font, 'lamp', tube=.017, space=space, res=2); paint()
def blade(p, face, h, w, back, words, rgb, font='bebas', size=.5, arm=.35):
    """A sign that stands out from a wall and is read along the street: a painted steel box, neon on both sides. face: the way the wall looks."""
    x, y, z = p; n = Vector((math.sin(face), -math.cos(face), 0)); c = Vector((x, y, z)) + n * (arm + w / 2)
    for k in (-1, 1):
        M = facing(c, face + k * pi / 2) @ T_((0, 0, .13)); m = len(words)
        for i, q in enumerate(words): neon(q, M @ T_((0, (m - 1) * size * .66 - i * size * 1.32, 0)), size, font, rgb)
        paint(*rgb); o = M @ T_((0, 0, .03)); [pipe([o @ Vector((sx * (w / 2 - .06), -h / 2 + .06, 0)), o @ Vector((sx * (w / 2 - .06), h / 2 - .06, 0))], .014, 'lamp', 4) for sx in (-1, 1)]; [pipe([o @ Vector((-w / 2 + .06, sy * (h / 2 - .06), 0)), o @ Vector((w / 2 - .06, sy * (h / 2 - .06), 0))], .014, 'lamp', 4) for sy in (-1, 1)]; paint()
    b(facing(c, face), (0, 0, 0), (.24, h, w), 'metal', back, .02, .9); paint(.2, .2, .21)
    for q in (-1, 1): pipe([Vector((x, y, z + q * h * .36)), Vector((x, y, z + q * h * .36)) + n * (arm + .06)], .03, 'metal', 6)
    pipe([Vector((x, y, z + h * .5 + .8)), c + n * w * .3 + Vector((0, 0, h / 2))], .012, 'metal', 4); paint(); q = c + Vector((0, 0, -h * .3)); g = [min(1., v) for v in rgb]; light(q + n * .9, g, 3.2, r=.4); halo(c, g, 2.4)
def fascia(n, x, y, z, w, face=S_, lamps=2):
    """A shop's board over its window, washed by goosenecks."""
    M = facing((x, y, z), face); panel(n, M @ T_((0, 0, .10)), w, w / 8, .1, (.16, .16, .17)); d = Vector((math.sin(face), -math.cos(face), 0)); t = Vector((-d.y, d.x, 0))
    for i in range(lamps):
        a = Vector((x, y, z + w / 16 + .16)) + t * ((i + .5) / lamps - .5) * w; e = a + d * .62 + Vector((0, 0, .22)); paint(.12, .13, .13); pipe([a, a + d * .2 + Vector((0, 0, .26)), a + d * .5 + Vector((0, 0, .32)), e], .016, 'metal', 5); cyl(e + Vector((0, 0, -.14)), .15, .035, .15, 'metal', 10, snow=.8); paint(1.2, 1.04, .78); cyl(e + Vector((0, 0, -.135)), .10, .10, .012, 'lamp', 8, snow=0); paint(); light(e + Vector((0, 0, -.2)), WARM, 4.5, r=.12)
def post(x, y, z, h):
    """A galvanised post with bolt holes, and snow heaped at its foot."""
    paint(.56, .58, .6); box((x, y, z + h / 2), (.05, .05, h), 'metal', bev=.004, snow=0); paint(.3, .3, .31); [box((x, y - .0255, z + .5 + i * .22), (.012, .002, .012), 'metal', bev=0, snow=0) for i in range(int((h - .7) / .22))]; paint()
def library():
    zone('city'); F = L0 = LX; west = F - .17; T = Matrix.Translation
    # the name in lit letters a metre high: on the bow, for who comes from the west, and along Superior Street
    channel('Duluth Public Library', facing((west, -3.1, 9.35), W_), 1.12, 'archivo', depth=.16); [light((west - 1.5, y, 9.2), (.93, .96, 1.), 3.4, r=.5) for y in (-9.6, -5.2, -.8, 3.6)]
    channel('Duluth Public Library', facing((61.5, 8.22, 9.0), N), 1.12, 'archivo', depth=.16); [light((x, 9.7, 8.9), (.93, .96, 1.), 3.2, r=.5) for x in (54.5, 59, 64, 68.5)]
    # the sun under the overhang
    c = (48.35, -.4, 3.885); paint(*SUNNY); cyl((c[0], c[1], 3.862), 2.15, 2.15, .02, 'drywall', 48, snow=0); paint(1.0, .82, .30)
    for i in range(48): a, q = i * pi / 24, (i + 1) * pi / 24; pipe([(c[0] + math.cos(a) * 2.24, c[1] + math.sin(a) * 2.24, 3.85), (c[0] + math.cos(q) * 2.24, c[1] + math.sin(q) * 2.24, 3.85)], .018, 'lamp', 4)
    paint(); light((c[0], c[1], 3.0), (1., .80, .36), 5, r=.8)
    # the way in: a steel portal let into the glass, two pairs of doors, the lit box over them and the number of the house
    X = 51.1; M = facing((X, 3.2, 0), W_); b(M, (0, 1.72, .30), (5.0, 3.44, .62), 'metal', (.20, .21, .23), .02)
    b(M, (0, 1.17, .56), (3.9, 2.34, .14), 'metal', (.05, .055, .06), 0)
    zone('city')
    me = quad(M @ T((0, 1.19, .642)), 3.86, 2.14, 'win', (0, 1, 1, 0), LOBBY); me['tint'] = (1, 3.86 / 3, 2.14 / 3)      # behind the glass a hall with its night lamps on (client/horizon.js)
    for i in range(4):
        x = -1.44 + i * .96; q = 1 if i % 2 == 0 else -1; b(M, (x, 2.28, .67), (.94, .07, .06), 'metal', STEEL, 0); b(M, (x, .14, .67), (.94, .20, .06), 'metal', STEEL, 0); [b(M, (x + s * .445, 1.19, .67), (.05, 2.24, .06), 'metal', STEEL, 0) for s in (-1, 1)]; paint(.72, .73, .74); pipe([M @ Vector((x + q * .34, .82, .76)), M @ Vector((x + q * .34, 1.5, .76))], .017, 'metal', 6); paint()
    pic('closed', M @ T((-.48, 1.52, .672)), .42, .47); pic('closed', M @ T((1.44, 1.50, .672)), .42, .47)
    b(M, (0, 2.86, .78), (4.7, .74, .36), 'metal', DARK, .02, .9); pic('entrance', M @ T((0, 2.86, .965)), 4.55, .71, 1.36); light((X - 1.7, 3.2, 2.6), WHITE, 5.5, r=.5); light((X - 2.6, 3.2, 1.6), WHITE, 3, r=.5)
    channel('520', facing((X - .02, 6.55, 2.5), W_), .62, 'archivo', depth=.08)
    # book return: a steel chest bolted down beside the doors
    M = facing((50.3, -.25, 0), W_); b(M, (0, .62, 0), (1.12, 1.24, .86), 'metal', (.34, .46, .60), .05, .3); b(M, (0, 1.30, -.08), (1.16, .16, .72), 'metal', (.52, .55, .58), .04, .3); b(M, (0, 1.02, .44), (.82, .22, .04), 'metal', (.07, .07, .075), 0); b(M, (0, .90, .48), (.86, .045, .1), 'metal', STEEL, .01); pic('books', M @ T((0, .50, .436)), .84, .42); b(M, (0, .04, 0), (1.3, .08, 1.), 'concrete', (.9, .9, .9))
    # the stele at the corner of the walk, turned to the crossing
    z = .02; M = facing((45.2, 10.7, z), W_ + .42); b(M, (0, .10, 0), (1.9, .24, .74), 'concrete', (.95, .95, .95), .03, .9); b(M, (0, 1.98, 0), (1.56, 3.6, .30), 'metal', (.44, .48, .52), .02, .9)
    for s in (0, pi): Q = M @ Matrix.Rotation(s, 4, 'Y'); pic('monument', Q @ T((0, 1.74, .17)), 1.40, 2.80, 1.34); b(Q, (0, 3.47, .15), (1.46, .50, .03), 'metal', DARK, .008); pic('led', Q @ T((0, 3.47, .185)), 1.38, .43, 1.5)
    q = M @ Vector((0, 2.0, 1.6)); light(q, (.86, .93, 1.), 3.6, r=.5); q = M @ Vector((0, 3.4, 1.)); light(q, (1., .62, .16), 1.1, r=.3); bank(43.6, 11.75, 47.4, 11.85, .0, .9, .34)
    # the lower level, on the wall that follows the avenue down to the lake
    panel('lower', facing((42.42, -10.6, -1.42), W_), 4.6, 1.15, .1); [light((41.5, y, -.7), WHITE, 1.6, r=.2) for y in (-11.8, -9.4)]
    # banners on the lamps along Superior Street
    for x in (58, 76, 94):
        paint(.2, .2, .21); [box((x - 1.55, 13.5 - .52, h), (.035, 1.0, .035), 'metal', bev=0, snow=0) for h in (3.5, 5.72)]; paint(); pic('banner', facing((x - 1.56, 13.5 - .58, 4.61), W_), .9, 2.14); pic('banner', facing((x - 1.54, 13.5 - .58, 4.61), E), .9, 2.14)
from street import bank
def roof_letters(s, x, y, z, face, size, rgb, font='bebas', space=1.1):
    """Open letters on a trestle over the cornice."""
    M = facing((x, y, z), face); paint(*DARK); letters(s, M @ T_((0, size * .5 + 1.1, 0)), size, font, 'metal', .22, space=space); paint(*rgb); letters(s, M @ T_((0, size * .5 + 1.1, .24)), size * .985, font, 'lamp', tube=.035, space=space * 1.0, res=2); L = len(s) * size * .52 * space; n = max(3, round(L / 1.5)); paint(.22, .2, .19)
    for i in range(n + 1): a = -L / 2 + L * i / n; pipe([M @ Vector((a, 0, -.14)), M @ Vector((a, size + 1.2, -.14))], .045, 'rust', 4); pipe([M @ Vector((a, .0, -1.7)), M @ Vector((a, size * .8 + 1.1, -.14))], .035, 'rust', 4); i < n and pipe([M @ Vector((a, .1, -.14)), M @ Vector((a + L / n, size + 1.1, -.14))], .025, 'rust', 3)
    for h in (.95, size + 1.2): pipe([M @ Vector((-L / 2 - .2, h, -.14)), M @ Vector((L / 2 + .2, h, -.14))], .045, 'rust', 4)
    paint()
def shops():
    zone('city'); y = 30.2 - .02
    for n, x, w in (('hardware', 48.35, 5.2), ('drug', 54.2, 5.2), ('camera', 60.05, 5.2), ('outfit', 66.7, 6.2), ('diner', 73.6, 6.2), ('tailor', 80.6, 6.2), ('marine', 87.75, 6.2), ('bakery', 94.6, 6.2)): fascia(n, x, y, 3.50, w)
    blade((51.3, 30.2, 6.6), S_, 3.5, .74, (.18, .30, .24), 'TOOLS', (1.12, .60, .22), size=.44); blade((57.2, 30.2, 6.8), S_, 3.5, .76, (.66, .62, .52), 'DRUGS', (1.22, .20, .16), size=.44); blade((70.1, 30.2, 6.8), S_, 3.2, .92, (.50, .12, .12), 'CAFE', (.36, 1.02, 1.08), size=.52)
    neon('Open', facing((73.6, 30.13, 2.45), S_), .34, 'yellowtail', (1.2, .26, .20))
    blade((64.7, 30.2, 13.2), S_, 8.6, 1.42, (.44, .13, .11), 'HOTEL', (1.24, .26, .17), size=1.12, arm=.4); roof_letters('ZENITH', 45.9, 38.6, 12.55, W_, 1.55, (1.10, .74, .30)); light((44.4, 38.6, 14.6), (1., .60, .26), 4, r=.8)
    # painted on brick a century ago
    for n, x in (('ghost', 45.4), ('ghost2', 45.4)): yc, zc, w, h = WALL[n]; pic(n, facing((x - .03, yc, zc), W_), w, h)
    # three old reflectors still burn over the painted wall that looks at the crossing
    yc, zc, w, h = WALL['ghost']
    for k in (-1, 0, 1):
        a = Vector((45.4, yc + k * 3.6, zc + h / 2 + .35)); e = a + Vector((-1.15, 0, .30)); paint(.12, .13, .13); pipe([a, a + Vector((-.4, 0, .4)), a + Vector((-.95, 0, .46)), e], .02, 'metal', 5); cyl(e + Vector((0, 0, -.16)), .20, .04, .18, 'metal', 10, snow=.8); paint(1.2, 1.04, .78); cyl(e + Vector((0, 0, -.155)), .13, .13, .012, 'lamp', 8, snow=0); paint(); light(e + Vector((0, 0, -.24)), WARM, 9, r=.15)
def crossing():
    """What stands in the street itself: names of the streets on the signal arms, the way to the library, and the rules for a night like this."""
    zone('street')
    def hung(n, x, y, z, face, w=1.72):
        M = facing((x, y, z), face); h = w / 6
        for k in (0, pi): Q = M @ Matrix.Rotation(k, 4, 'Y'); pic(n, Q @ T_((0, 0, .026)), w, h)
        b(M, (0, 0, 0), (w - .01, h - .01, .014), 'metal', STEEL, 0); paint(.3, .3, .31); [pipe([M @ Vector((s * w * .36, h / 2, 0)), M @ Vector((s * w * .36, h / 2 + .2, 0))], .012, 'metal', 4) for s in (-1, 1)]; paint()
    hung('sixth', 26.2 - .02, 23.4, 5.36, W_); hung('superior', 28.6, 8.1, 5.46, S_)
    def flag(n, x, y, z, face, w, h):
        M = facing((x, y, z), face); b(M, (0, 0, 0), (w, h, .012), 'metal', (.46, .47, .48), 0); pic(n, M @ T_((0, 0, .026)), w, h)
        # the back: bare aluminium with two rails, their bolts and the sticker that says when it was put up
        for s in (-1, 1): b(M, (0, s * h * .30, -.017), (w * .9, .036, .022), 'metal', (.60, .61, .62), .004); [b(M, (k * w * .30, s * h * .30, -.031), (.020, .020, .008), 'metal', (.22, .22, .23), 0) for k in (-1, 1)]
        b(M, (w * .34, -h * .43, -.0075), (.052, .036, .002), 'drywall', (.95, .93, .82), 0)
    # the way to the library: on the lamp at the corner and on the lit mast across the street
    px = 24 - 1.55; flag('symbol', px, 13.5 - .125, 2.62, S_, .61, .76); flag('symbol', px - .125, 13.5, 3.5, W_, .61, .76); flag('way', px - .13, 24.5, 3.1, W_, 1.65, .48); px = 38 - 1.55; flag('symbol', px - .12, 13.5, 2.9, W_, .61, .76); paint(.2, .2, .21); [box((px, 13.5 - .5, h), (.03, .95, .03), 'metal', bev=0, snow=0) for h in (4.0, 6.12)]; paint(); pic('banner', facing((px - .014, 13.5 - .56, 5.06), W_), .86, 2.04); pic('banner', facing((px + .014, 13.5 - .56, 5.06), E), .86, 2.04)
    for x, y, f in ((-14.4, 25.9, S_), (6.6, 25.9, S_)): post(x, y, .02, 2.75); flag('snow', x, y - .034, 2.36, f, .46, .69)
    post(-6.2, 11.9, .02, 2.75); flag('snow', -6.2, 11.9 + .034, 2.36, N, .46, .69); post(21.7, 25.95, .02, 2.8); flag('park', 21.7, 25.95 - .034, 2.52, S_, .61, .53)
    zone('ave'); post(27.0, 6.6, hill(6.6), 3.); flag('park', 27.0 + .034, 6.6, hill(6.6) + 2.66, E, .61, .53)
def landmarks():
    # the depot's name on its gable, the hall across the street, and the letters round the crown of the round hotel
    zone('city'); M = facing((84 - 21 - .74, -29, -9 + 11.2), W_); channel('DULUTH UNION DEPOT', M @ T_((0, 0, .05)), .52, 'oswald', (1.0, .84, .56), .08, 1.06)
    paint(1.02, 1.03, 1.02); letters('601', facing((-11.9, 30.38, 3.0), S_), .42, 'archivo', 'metal', .04); letters('LAKE HALL', facing((-7.0, 30.38, 5.35), S_), .52, 'archivo', 'metal', .05, space=1.12); paint(); light((-10, 29.5, 3.1), WHITE, 2.2, r=.2); paint(.9, .86, .78); box((-10, 30.28, 2.74), (.5, .2, .08), 'lamp', bev=0, snow=0); paint()
    zone('far'); cx, cy, r = 122, 43, 13.75; s = 'HARBORVIEW'; paint(1.08, 1.04, .96)
    f = ImageFont.truetype(D + '/fonts/archivo.ttf', 1000); adv = [f.getlength(q) / 686 * 2.3 + .42 for q in s]
    for i, q in enumerate(s): a = pi + .30 + (sum(adv[:i]) + adv[i] / 2 - sum(adv) / 2) / r; letters(q, facing((cx + math.cos(a) * r, cy + math.sin(a) * r, 50.6), a + pi / 2), 2.3, 'archivo', 'lamp', .3, res=2)
    paint()
def build(): library(); shops(); crossing(); landmarks()
