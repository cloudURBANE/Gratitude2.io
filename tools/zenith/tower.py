"""The Gateway Tower above its ground floor: two offset slabs, the stair towers at their ends, the canopy, what hangs and stands on the roof. The occupied floors and the parapet live in shell.
The cladding, the windows and the panel joints of the slabs are drawn by facade.mjs when the city is packed."""
from kit import *
from shell import WING
from doors import handprint, wallm
CONC = (1.38, 1.29, 1.29)                                                          # painted precast panels, a grey with a little green in it

def text(s, M, size, m='metal', depth=.05, serif=True, align='CENTER', shear=0):
    """Letters cut from plate, standing on +z of M."""
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.extrude = depth / 2; cu.align_x = align; cu.align_y = 'CENTER'; cu.resolution_u = 2; cu.space_line = .92; cu.shear = shear
    cu.font = bpy.data.fonts.load(f"/usr/share/fonts/truetype/dejavu/DejaVu{'Serif' if serif else 'Sans'}-Bold.ttf", check_existing=True); ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(ob); return add(me, m, M @ Matrix.Translation((0, 0, depth / 2)), 0)
def stairs_tower(side, y0, y1, z0):
    """An escape stair in a shaft of its own, standing clear of the end wall. Between the two is a dark slot where every landing opens on the air behind a red panel."""
    x0, x1 = 23.2, 26.9; yc, d = (y0 + y1) / 2, y1 - y0; z = z0; top = TOP + 4.4; rows = []
    while z < top - .3: h = 2.88 if z > 4 else (4.2 - z0) / max(1, round((4.2 - z0) / 2.9)); h = min(h, top - z); rows.append((z, h)); z += h
    paint(.16, .16, .17); box((side * (x0 + x1) / 2, yc, (z0 + top) / 2), (x1 - x0 - .08, d - .08, top - z0 - .04), 'concrete', bev=0, snow=0)
    for z, h in rows: k = R.uniform(.95, 1.03); paint(*[c * k * 1.06 for c in CONC]); box((side * (x0 + x1) / 2, yc, z + h / 2), (x1 - x0, d, h - .035), 'concrete', bev=.018, snow=0)
    paint(.28, .28, .3); box((side * (x0 + x1) / 2, yc, top + .06), (x1 - x0 + .16, d + .16, .3), 'metal', bev=.02)
    paint(.13, .13, .14); box((side * 22.6, yc, (z0 + 39) / 2), (1.3, d - 2.2, 39 - z0), 'concrete', bev=0, snow=0)
    for i in range(12):
        z = 4.2 + i * 2.88; paint(.34, .35, .35); box((side * 22.6, yc, z + .02), (1.24, d - .5, .2), 'concrete', bev=0, snow=.6)
        for s in (-1, 1): paint(.66, .36, .27); box((side * 22.6, yc + s * (d / 2 - .3), z + .66), (1.22, .07, 1.05), 'metal', bev=0, snow=0)
    paint(); col((side * (22 + x1) / 2, yc, (z0 + top) / 2), (x1 - 22, d, top - z0), k='stone')
def car():
    """The working lift, an older apartment car: brushed steel, a handrail worn bright, the floor rubbed through before the door, buttons, the
    inspector's certificate. One ceiling panel burns; the other is the failing one, which the game lights and lets stutter (client/zenith.js)."""
    zone('car'); X, Y = -1.5, -2.75
    def b(c, s, m, t=(1, 1, 1), bev=0, rz=0): paint(*t); box(c, s, m, rz, bev=bev, snow=0); paint()
    STEEL_, DARK_, RAIL = (.82, .84, .86), (.3, .31, .33), (1.3, 1.3, 1.34)
    b((X, Y, -.06), (2.6, 2.8, .12), 'lino', (.34, .33, .33))                                            # rubber floor, and where thousands stood and turned it is gray
    for dx, dy, sx, sy in ((0, .7, 1.1, .9), (.05, .1, .8, .5), (-.3, -.5, .45, .35)): b((X + dx, Y + dy, .0015 + sy * .001), (sx, sy, .002), 'lino', (.52, .5, .48))
    b((X, Y, 2.43), (2.72, 2.94, .12), 'metal', (.5, .51, .53))
    for x, s in ((-2.79, 1), (-.21, -1)):
        b((x, Y, 1.2), (.08, 2.8, 2.4), 'steel', STEEL_)
        for y in (-3.45, -2.05): b((x + s * .044, y, 1.3), (.008, .02, 2.1), 'steel', DARK_)             # the seams between the panels
        b((x + s * .046, Y, .12), (.012, 2.8, .22), 'metal', DARK_)                                      # kick plate, scuffed
    b((X, -4.12, 1.2), (2.6, .08, 2.4), 'steel', STEEL_); b((X, -4.072, .12), (2.5, .012, .22), 'metal', DARK_)
    for x in (-2.05, -.95): b((x, -4.074, 1.3), (.02, .008, 2.1), 'steel', DARK_)
    # handrail on three sides
    paint(*RAIL)
    for x0, y0, x1, y1 in ((-2.67, -3.99, -2.67, -1.75), (-.33, -3.99, -.33, -1.75), (-2.67, -3.99, -.33, -3.99)):
        a, c = Vector((x0, y0, .92)), Vector((x1, y1, .92)); d = c - a; cyl((0, 0, 0), .024, .024, d.length, 'steel', 7, True, 0, Matrix.Translation(a) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    for x, y, rz in ((-2.71, -3.7, 0), (-2.71, -2.0, 0), (-.29, -3.7, 0), (-.29, -2.0, 0), (-2.2, -4.03, pi / 2), (-.8, -4.03, pi / 2)): box((x, y, .92), (.09, .03, .03), 'steel', rz, bev=0, snow=0)
    paint()
    # the front: returns either side of the door and the header over it
    for x, w in ((-2.57, .42), (-.43, .42)): b((x, -1.385, 1.2), (w, .05, 2.4), 'steel', STEEL_)
    b((X, -1.385, 2.31), (1.82, .06, .22), 'steel', STEEL_)
    b((X, -1.48, 2.365), (2.58, .15, .06), 'metal', DARK_)
    b((X, -1.42, 2.3), (.56, .02, .17), 'glassdark', (.5, .5, .55))                                        # the floor indicator: the game draws its figures
    b((X, -1.5, .008), (1.8, .16, .016), 'steel', RAIL)                                                   # the sill
    # the button panel on the right return
    px = -.43; b((px, -1.42, 1.22), (.22, .02, .62), 'steel', (1.15, 1.15, 1.18), .006)
    for i in range(7):
        for k in (-1, 1):
            z = .99 + i * .062; lit = (i, k) == (6, 1); paint(*((1.4, .9, .35) if lit else (.45, .46, .5))); box((px + k * .042, -1.436, z), (.038, .014, .034), 'glow' if lit else 'steel', bev=0, snow=0); paint()
    b((px - .042, -1.436, .935), (.045, .016, .04), 'metal', (.75, .1, .07)); b((px + .045, -1.434, .935), (.03, .012, .03), 'metal', DARK_); b((px, -1.434, 1.475), (.16, .008, .05), 'glassdark', (.7, .7, .75))
    # the certificate in its frame, under scratched plastic, on the left wall
    b((-2.742, -2.45, 1.55), (.014, .34, .42), 'metal', (.14, .13, .12)); b((-2.733, -2.45, 1.55), (.006, .29, .37), 'drywall', (1.05, 1.02, .9))
    for i, w in enumerate((.2, .13, .22, .21, .19, .2, .12)): b((-2.729, -2.45, 1.69 - i * .042 - (.02 if i > 1 else 0)), (.002, w, .012 if i == 0 else .006), 'metal', (.25, .24, .24))
    b((-2.729, -2.37, 1.41), (.002, .034, .034), 'metal', (.45, .14, .1))
    # ceiling lights: the steady one, and the dark frame of the failing one
    for x in (-2.15, -.85): b((x, Y, 2.362), (.64, 1.2, .016), 'metal', (.34, .35, .36))
    b((-2.15, Y, 2.352), (.54, 1.08, .012), 'lamp', (.72, .74, .74)); b((-.85, Y, 2.352), (.54, 1.08, .012), 'gloss', (.55, .56, .56))
    # somebody was in here with it: a hand slid down the back wall, a second on the left
    handprint(wallm(-.82, 1.25, 4.078, pi, .25), 1.1, .55); handprint(wallm(-2.748, 1.05, 3.4, pi / 2, -.3), 1.05, .2, left=True)
    for z in (0, HIGH): light((X, Y, z + 2.15), (.86, .92, 1.), .9, r=.3)
def build():
    zone('tower'); paint(*CONC); h, m = 31.7, 20.05
    # The mass behind the cladding, one face a side so the baked light runs on without a seam. Both shafts stay clear between the floors
    for y, d in ((3.65, 9.7), (-7, 3)): box((0, y, m), (43.6, d, h), 'concrete', bev=0)
    for x in (-12.4, 12.4): box((x, -3.35, m), (18.8, 4.3, h), 'concrete', bev=0)
    box((-11, 10.1, m), (22, 3.2, h), 'concrete', bev=0); box((11, -10.1, m), (22, 3.2, h), 'concrete', bev=0)
    for s in (-1, 1): box((s * 21.9, -s * 1.6, m), (.2, 20.2, h), 'concrete', bev=0)
    stairs_tower(-1, 1.6, 6., LOW); stairs_tower(1, -6.3, -1.9, LOW)
    paint(.13, .12, .12)
    for M, s in ((facing((-25.05, 6., 5.6), pi), .94), (facing((26.9, -4.1, 3.7), pi / 2), .94), (facing((-26.9, 3.8, 5.6), -pi / 2), .94)): text('GATEWAY\nTOWER', M, s)
    # the wider wing over the lot stands on four piers; lamps are let into its soffit
    for x in (.36, 7.4, 16.6, 21.64): paint(*CONC); box((x, -11.3, (LOW + 4.2) / 2), (.72, .72, 4.2 - LOW), 'concrete', bev=.03, coll=True, snow=0); paint(.72, .6, .2); box((x, -11.3, LOW + .55), (.76, .76, 1.1), 'metal', bev=.02, snow=0)
    for x in (3.8, 12, 19.2): paint(.5, .5, .52); box((x, -10.1, 4.16), (1.3, .34, .09), 'metal', bev=0, snow=0); paint(1.0, .95, .86); box((x, -10.1, 4.1), (1.16, .22, .03), 'lamp', bev=0, snow=0); light((x, -10.1, 3.9), WHITE, 5, r=.2)
    # the canopy over the doors on Superior Street: a white lid on thin posts
    paint(1.12, 1.13, 1.12); box((3.6, 10.0, 3.46), (11.4, 3.1, .2), 'metal', bev=.02); paint(.3, .31, .33); box((3.6, 11.56, 3.44), (11.5, .06, .3), 'metal', bev=0); paint(.6, .62, .64)
    for x in (-1.9, 9.1): cyl((x, 11.35, 0), .06, .06, 3.36, 'steel', 10); col((x, 11.35, 1.7), (.16, .16, 3.4))
    for x in (-1, 1, 3, 5.4, 7.8): paint(.98, .95, .9); box((x, 10, 3.35), (.62, .3, .04), 'lamp', bev=0); light((x, 10, 3.15), WHITE, 1.7)
    paint(); zone('z10')
    for x, y in ((-14, 6), (-9.4, 2.6), (-4.6, 5.2), (13.6, -9.4), (9, -6), (17, -5.2)):      # kitchen and bath extracts, spun aluminium
        paint(.8, .82, .84); cyl((x, y, TOP), .34, .30, .55, 'metal', 12); cyl((x, y, TOP + .55), .5, .2, .22, 'metal', 14); cyl((x, y, TOP + .77), .2, .06, .08, 'metal', 10); paint(); col((x, y, TOP + .4), (.8, .8, .8))
    for x in (-4, 0, 4): paint(.55, .56, .58); cyl((x, -5, 45.15), .57, .52, 1.1, 'metal', 14); cyl((x, -5, 46.25), .74, .57, .23, 'metal', 14)
    for x in (-5.5, 5.5):
        paint(.4, .4, .42); cyl((x, -7, 45.1), .09, .035, 7, 'iron', 8)
        for k in range(3): box((x, -7, 48 + k * 1.1), (1.1 - k * .25, .03, .03), 'iron', .6 * k, bev=0)
        paint(1, .1, .035); cyl((x, -7, 52.1), .105, .105, .24, 'lamp', 8); paint(); halo((x, -7, 52.2), (1., .10, .04), 1.1)
    car()
    zone('stage')
    box((23.2,4.5,TOP-.08),(1.4,6.4,.16),'steel')
    for y in (1.4,7.6):
        box((23.2,y,TOP+.52),(1.4,.11,1.04),'rust')
    for h in (.5,1):
        box((23.86,4.5,TOP+h),(.07,6.2,.07),'metal')
    for y in (3,6):
        box((23.86,y,TOP+.5),(.07,.07,1),'metal')
    zone('tower')
    for y in (1.45,7.55):
        box((22.7,y,TOP+2),(2.6,.15,.18),'rust')
        cyl((21.6,y,TOP),.1,.1,2,'iron',8)
        cyl((23.78,y,0),.023,.023,TOP+2,'iron',6)
