"""Superior Street high rise. The occupied floors and parapet live in shell."""
from kit import *
from shell import WING

def windows(x, y, z, count, floors, step, facing, width, height):
    # Batch recessed glass and lit apartments by tint. facing is the outward normal.
    groups = [[], [], []]
    for j in range(floors):
        for i in range(count):
            k = R.choices([0,1,2], [82,13,5])[0]
            a = Vector((x,y,z+j*height))
            t = Vector((-facing[1],facing[0],0))
            a += t*(i*step)
            groups[k].extend([a+t*u+Vector((0,0,v)) for u,v in
                              [(-width/2,0),(width/2,0),(width/2,1.56),(-width/2,1.56)]])
    for k,verts in enumerate(groups):
        if not verts: continue
        me = bpy.data.meshes.new('windows')
        me.from_pydata(verts, [], [(i,i+1,i+2,i+3) for i in range(0,len(verts),4)])
        me.update()
        paint(*[(.32,.42,.53),(.86,.58,.32),(.47,.59,.63)][k])
        add(me, 'lamp' if k else 'glassdark', snow=0)
    paint()

def build():
    zone('tower')
    # Leave both shafts clear between floors.
    for y,d in [(3.65,9.7),(-7,3)]:
        box((0,y,20.05),(44,d,31.7),'siding',bev=0)
    for x in (-12.5,12.5):
        box((x,-3.35,20.05),(19,4.3,31.7),'concrete',bev=0)
    box((-11,10.1,20.05),(22,3.2,31.7),'siding',bev=0)
    # Coarse window lights and slab edges for indirect lighting and visibility.
    # facade.mjs replaces these proxies with the finished rainscreen when packing.
    first = len(PARTS)
    for x,y in [(-11,WING),(11,8.5)]:
        windows(x+9.35,y+.035,4.95,12,11,1.7,(0,1),1.32,2.88)
        for dx in (-10.7,-5.1,0,5.1,10.7):
            box((x+dx,y+.1,20.05),(.29,.25,31.7),'concrete',bev=0)
    windows(-20,-8.54,4.95,21,11,2,(0,-1),1.62,2.88)
    for j in range(11):
        for x,y,w in [(-11,WING,22),(11,8.5,22),(0,-8.5,44)]:
            box((x,y,4.24+j*2.88),(w,.42,.17),'concrete',bev=0)
    for side in (-1,1):
        windows(side*22.04,-6*side,4.95,5,11,3,(side,0),1.55,2.88)
    for part in PARTS[first:]: part['proxy'] = True
    box((1,10,3.33),(6,3.2,.28),'metal')
    for x in (-1,1,3):
        box((x,10,3.17),(.65,.32,.05),'lamp',bev=0)
        light((x,10,3.05),COOL,2)
    zone('z10')
    for x in (-4,0,4):
        cyl((x,-5,42.3),.57,.52,1.3,'metal',10)
        cyl((x,-5,43.6),.74,.57,.23,'rust',10)
    for x in (-5.5,5.5):
        cyl((x,-7,42.3),.11,.045,7,'iron',8)
        paint(1,.12,.04)
        cyl((x,-7,49.3),.105,.105,.24,'lamp',8)
        paint()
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
