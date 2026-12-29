"""The uphill brick district, breakwater and grain terminal."""
from kit import *
from tower import windows

def build():
    zone('city')
    for i in range(7):
        x = -26+11*i
        floors = R.randint(3,6)
        h = floors*3.2+1
        box((x,38,h/2),(10.94,16,h),'brick' if i%2 else 'brownstone',bev=0)
        box((x,38,h),(11,16.6,.54),'concrete',bev=0)
        windows(x-3.75,29.94,1.1,4,floors,2.5,(0,-1),1.35,3.2)
        box((x,29.5,3.06),(8,1.3,.23),'iron')
        box((x,29.89,1.2),(2,.16,2.4),'wood',bev=0)
    for x in (-39,51):
        box((x,8,5),(16,46,20),'brick',bev=0)
        s = 1 if x<0 else -1
        windows(x+8.05*s,8-20*s,.9,17,5,2.5,(s,0),1.6,3)
        box((x,8,15),(17,46,.62),'concrete',bev=0)
    zone('far')
    box((0,-128,-8),(400,190,2),'water',bev=0,snow=0)
    box((0,-35,-6),(160,5,3),'concrete',bev=0)
    for x in range(-70,74,8):
        h=R.uniform(10,36)
        box((x,R.uniform(53,75),h/2),(7,12,h),'block',bev=0)
    for x in range(-68,-26,4):
        cyl((x,-64,-7),2.1,2.1,24,'concrete',10)
    box((-48,-64,18),(46,3,3),'metal',bev=0)
    box((-34,-64,10),(8,8,34),'block',bev=0)
    for x in (20,56):
        box((x,-84,-6),(32,5,4),'rust',bev=0)
        box((x+10,-84,-2),(5,4,5),'metal',bev=0)
        windows(x+11.5,-81.94,-1,4,1,1,(0,1),.68,3)
        cyl((x+6,-84,-4),.77,.67,7,'rust',8)
