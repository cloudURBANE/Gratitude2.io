"""The Gateway Tower above its ground floor: two offset slabs, the stair towers at their ends, the canopy, what hangs and stands on the roof. The occupied floors and the parapet live in shell.
The cladding, the windows and the panel joints of the slabs are drawn by facade.mjs when the city is packed."""
from kit import *
from shell import WING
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
    zone('car')
    for h in (-.06,2.43):
        box((-1.5,-2.75,h),(2.6,2.8,.12),'metal',bev=0)
    for x in (-2.79,-.21):
        box((x,-2.75,1.2),(.08,2.8,2.4),'steel')
    box((-1.5,-4.12,1.2),(2.6,.08,2.4),'wood')
    box((-1.5,-2.75,2.35),(1.5,.55,.04),'lamp')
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
