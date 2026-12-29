"""Street furniture, road markings and the exposed parking deck."""
from kit import *

def pole(x,y,z,h):
    paint(.42,.47,.49)
    # The shell's light source hangs below the shade, clear of the post.
    post = x - .85
    cyl((post,y,z),.17,.09,h+.2,'iron',8)
    box((x-.52,y,z+h+.2),(1.06,.12,.12),'iron',bev=0)
    cyl((post,y,z),.27,.19,.78,'metal',8)
    box((x,y,z+h+.22),(.82,.49,.22),'steel')
    paint(*SODIUM)
    box((x,y,z+h+.09),(.71,.38,.08),'lamp',bev=0)
    paint()
    col((post,y,z+h/2),(.29,.29,h))

def sedan(x,y,z,color):
    paint(*color)
    box((x,y,z+.59),(4.66,1.93,.72),'metal',bev=.17,coll=True)
    paint(.24,.3,.35)
    box((x-.17,y,z+1.12),(2.8,1.74,.76),'glassdark',bev=.21,coll=True)
    paint(*color)
    box((x-.17,y,z+1.49),(2.43,1.7,.11),'metal')
    paint()
    cap((x-.17,y,z+1.55),2.42,1.68,.13)
    for side in (-1,1):
        box((x-.14,y+side*.87,z+1.16),(.12,.05,.56),'iron',bev=0)
        box((x+side*2.33,y,z+.4),(.1,1.89,.16),'steel')
        for end in (-1,1):
            M = Matrix.Translation((x+side*1.48,y+end*.8,z+.34)) @ Matrix.Rotation(-end*pi/2,4,'X')
            paint(.16,.16,.17)
            cyl(None,.37,.37,.23,'leather',12,M=M)
            paint(.62,.65,.66)
            cyl(None,.21,.21,.24,'steel',10,M=M)
            paint(*((.8,.12,.06) if side<0 else (.86,.84,.69)))
            box((x+side*2.31,y+end*.63,z+.74),(.07,.44,.16),'gloss')
    paint()

def build():
    zone('street')
    # Close off the ends of the playable streets at the existing body walls.
    for x,y,z,length in [(-30.64,19,0,21),(-28.55,-20.5,LOW,24),(42.65,-23.75,LOW,17.5)]:
        box((x,y,z+.52),(.45,length,1.04),'concrete')
        for j in range(-7,8,3):
            box((x,y+j,z+.85),(.47,.62,.24),'rust',bev=0)
    box((-26.25,8.25,-1.4),(8.5,.5,5.2),'brick')
    box((-25.25,-8.29,-1.4),(6.5,.48,5.2),'brick')
    for x in (-24,-8,8,24,38):
        for y in (13.5,24.5): pole(x,y,0,7.6)
    paint(.92,.67,.28)
    for x in range(-28,26,5):
        for y in (18.5,18.8): box((x,y,.008),(3,.115,.012),'plaster',bev=0,snow=0)
    paint()
    for i in range(8):
        box((26,13.45+1.5*i,.01),(2.6,.54,.012),'plaster',bev=0,snow=0)
    for x,y in [(-25,22),(12,26),(34,20),(-4,20)]: burrow(x,y,.025 if y>25 else 0,'grate')
    sedan(-16,15,0,(.28,.43,.51))
    sedan(16,22.8,0,(.58,.24,.18))
    zone('lot')
    for x,y in ((-20,-12),(-4,-12),(12,-13),(-18,-28),(4,-29),(20,-28),(34,-20)):
        pole(x,y,LOW,7)
    for x in range(-25,-4,3):
        box((x,-20,LOW+.01),(.12,5.3,.012),'plaster',bev=0,snow=0)
    for x,y in [(-22,-14),(-20,-29),(8,-29.5),(32,-26),(20,-15)]: burrow(x,y,LOW)
    sedan(-13,-26,LOW,(.25,.33,.31))
    sedan(28,-22,LOW,(.54,.48,.32))
    for x in range(-26,42,4):
        box((x,-32.54,LOW+.5),(3.92,.56,1.07),'concrete',bev=.08)
    zone('ave')
    pole(36,-6,hill(-6),3-hill(-6))
    for y in range(-13,7,4):
        box((34,y,hill(y)+.01),(.14,2,.012),'plaster',bev=0,rx=math.atan(4/22),snow=0)
