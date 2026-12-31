"""Superior Street, Sixth Avenue and the parking deck: lamps, signals, trees, markings, snow thrown up by the plows, and the cars left in it."""
from kit import *
from vehicles import car

def pole(x,y,z,h):
    """One of the city's new street lights: a tapered steel mast, a flat arm, a slim white head."""
    post = x - 1.55
    paint(.20,.205,.215)
    cyl((post,y,z),.105,.065,h+.12,'metal',12,snow=0)
    cyl((post,y,z),.19,.17,.10,'metal',12); box((post,y,z+.02),(.46,.46,.05),'metal',bev=.01)
    box((x-.98,y,z+h+.13),(1.2,.075,.07),'metal',bev=.01)
    box((x-.02,y,z+h+.12),(.78,.27,.075),'metal',bev=.025)
    paint(1.05,1.0,.92)
    box((x+.03,y,z+h+.076),(.52,.17,.016),'lamp',bev=0)
    paint()
    col((post,y,z+h/2),(.24,.24,h))

def signal(x,y,z,arm,rz,red=True):
    """Traffic signals on a mast arm, still working for nobody. arm: how far it reaches, rz: which way."""
    M = Matrix.Translation((x,y,z)) @ Matrix.Rotation(rz,4,'Z')
    paint(.20,.205,.215)
    cyl(None,.15,.10,6.3,'metal',12,M=M,snow=0); cyl(None,.26,.24,.14,'metal',12,M=M,snow=0)
    cyl(None,.085,.05,arm,'metal',10,snow=.5,M=M @ Matrix.Translation((0,0,5.75)) @ Matrix.Rotation(pi/2-.03,4,'Y'))
    for d in (arm-.35, arm*.55):
        H = M @ Matrix.Translation((d,0,5.55+d*.03))
        def b(c,s,m,bev=.01,sn=0): box((0,0,0),s,m,bev=bev,snow=sn).data.transform(H @ Matrix.Translation(c))
        for s in (-1,1):
            paint(.055,.055,.06); b((0,s*.10,0),(.36,.16,1.04),'metal',.03,.8); b((0,s*.015,0),(.60,.012,1.28),'metal',0)
            for i,c in enumerate(((1.25,.10,.05),(1.1,.62,.08),(.12,1.0,.55))):
                on = (i == 0) == red and i != 1; k = 1 if on else .16; paint(*[v*k for v in c])
                cyl(None,.118,.118,.02,'lamp' if on else 'gloss',14,False,0,H @ Matrix.Translation((0,s*.18,.32-.32*i)) @ Matrix.Rotation(-s*pi/2,4,'X'))
                paint(.05,.05,.055); b((0,s*.27,.32-.32*i+.125),(.26,.2,.012),'metal',0,.8)
                if on: p = H @ Vector((0,s*.4,.32-.32*i)); light(p,(1.,.10,.05) if i == 0 else (.12,1.,.55),.5); halo(p,(1.,.12,.06) if i == 0 else (.1,1.,.5),.55)
    paint(); col((x,y,z+3),(.32,.32,6))

def tree(x,y,z,h=5.,seed=0,guard=True,depth=4):
    """A street tree in winter: every limb bends, forks and thins into a haze of twigs. Snow lies along what grows sideways, not up the trunk."""
    r = random.Random(seed*7+3); V, F, SN = [], [], []
    def tube(P, rad, n):      # a limb through the points; a last radius of 0 closes it to a tip
        o = len(V); u = None
        for i,(p,w) in enumerate(zip(P,rad)):
            d = (P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); u = (u-d*u.dot(d)).normalized() if u else d.orthogonal().normalized(); v = d.cross(u); lie = .95*min(1,max(0,1.12-abs(d.z)*1.35))
            if w == 0: V.append(p); SN.append(lie); continue
            for k in range(n): a = k*2*pi/n; V.append(p+(u*math.cos(a)+v*math.sin(a))*w); SN.append(lie)
        for i in range(len(P)-1):
            for k in range(n): a, b = o+i*n+k, o+i*n+(k+1)%n; F.append((a,b,o+(i+1)*n) if rad[i+1] == 0 else (a,b,b+n,a+n))
    def limb(p,d,L,w,k,w0=0):
        d0 = d; P, m = [p], (4 if k == depth else 3 if k > 1 else 2 if k else 1)
        for i in range(m): d = (d+Vector((r.uniform(-.16,.16),r.uniform(-.16,.16),r.uniform(-.02,.12)))).normalized(); P.append(P[-1]+d*L/m)
        rad = [w*(1-.36*i/m) for i in range(m+1)]
        if k == depth: rad[0] *= 1.45; rad[1] *= 1.04      # the foot flares into the ground
        if not k: rad[-1] = 0
        if w0: rad[0] = w0; P[0] = P[0]-d0*w0*.5      # the leader grows on from the end of its parent, as thick as that was: no stump where a limb forks
        tube(P,rad,12 if k == depth else 7 if k > 2 and depth > 3 else 5 if k > 2 else 4 if k > 1 else 3)
        if not k: return
        a0 = r.random()*6.28; c = 3 if k > 1 else 4
        for i in range(c):
            a = a0+i*2*pi/c+r.uniform(-.5,.5); t = r.uniform(.42,.82) if i else r.uniform(.12,.4); u = d.orthogonal().normalized(); v = d.cross(u); s = 1 if not i else r.uniform(.45,.97); q = s*(len(P)-1); j = min(int(q),len(P)-2)
            limb(P[j].lerp(P[j+1],q-j),(d*math.cos(t)+(u*math.cos(a)+v*math.sin(a))*math.sin(t)+Vector((0,0,.24))).normalized(),L*r.uniform(.58,.80),max(.0045,rad[-1]*r.uniform(.55,.82)),k-1,0 if i else rad[-1])
    limb(Vector((x,y,z-.03)),Vector((0,0,1)),h*.34,h*.0155,depth); me = bpy.data.meshes.new('tree'); me.from_pydata(V,[],F); me.update(); g = r.uniform(.50,.60); paint(g,g*.92,g*.85); o = add(me,'leather',Matrix(),0,True); q = np.ones(len(V)*4,np.float32); q[::4] = SN; o.data.color_attributes['snow'].data.foreach_set('color',q); paint()
    if guard: paint(.36,.25,.2); box((x,y,z+.012),(1.25,1.25,.03),'rust',bev=0,snow=.3); paint(); col((x,y,z+1.2),(.26,.26,2.4))

def bank(x0,y0,x1,y1,z,w=1.0,h=.42,dirt=.25):
    """Snow thrown up by the plow: a broken ridge with old crust on the side of the street."""
    a, b = Vector((x0,y0)), Vector((x1,y1)); L = (b-a).length; d = (b-a)/L; n = Vector((-d.y,d.x)); N, K = max(6,int(L/.17)), 11; V, F = [], []; s = R.random()*90; r = random.Random(int(s*1e4))      # its own dice: the rest of the street stays as it was
    for i in range(N+1):
        t = i/N; l = t*L; e = min(1,l/1.5,(L-l)/1.5); e = e*e*(3-2*e); e *= .62+.62*noise.noise((l*.33,s,7)) if e == 1 else .62
        wl, wr = (max(.12,e+.1)*(1+.42*noise.noise((l*1.1,s,q))+.2*noise.noise((l*3.7,s,q+4))) for q in (0,9))
        for k in range(K+1):
            u = k/K*2-1; q = a+d*(l+.05*noise.noise((l*5,u*4,s)))+n*(u*w*.56*min(1.25,max(.3,wl if u < 0 else wr))); m = max(0,1-abs(u)**1.7); p = Vector((q.x,q.y,s)); clod = 1-min(1,noise.voronoi(p*3.4)[0][0]*1.7); fine = noise.noise(p*9)
            g = m*h*(1.28*e*(.8+.4*noise.noise(p*1.1))+.34*clod*(.35+m)+.10*fine)
            V.append((q.x,q.y,z-.03+max(0,g)))
    for i in range(N):
        for k in range(K): o = i*(K+1)+k; F.append((o,o+1,o+K+2,o+K+1) if n.dot(Vector((-d.y,d.x))) < 0 else (o,o+K+1,o+K+2,o+1))
    me = bpy.data.meshes.new('bank'); me.from_pydata(V,[],F); me.update(); paint(.93,.95,.98); add(me,'snow',Matrix(),1,True)
    for _ in range(int(L*1.7)):      # lumps that rolled off the blade
        k = r.choice((-1,1)); q = a+d*r.uniform(.2,L-.2)+n*(k*w*r.uniform(.44,.86)); c = r.uniform(.03,.10)*(1.5 if r.random() < .12 else 1); bm = bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=c); o = Vector((r.random()*50,0,0))
        for v in bm.verts: v.co *= 1+.6*noise.noise(v.co*(.9/c)+o)+.3*noise.noise(v.co*(2.6/c)+o); v.co.z *= .62
        add(frombm(bm),'snow',Matrix.Translation((q.x,q.y,z+c*.35)) @ Matrix.Rotation(r.random()*6.28,4,'Z'),1,True)
    paint()

def kerb(x0,x1,y,side,z=0):
    """A granite kerb along the street, in stones, a little uneven, rubbed by plows. side: +1 the walk lies to the north."""
    r = random.Random(int(x0*31+y*17)); x = x0
    while x < x1-.1:
        L = min(r.uniform(1.5,2.4),x1-x); g = r.uniform(.84,1.02); paint(g*.90,g*.95,g*1.02); box((x+L/2,y+side*.09+r.uniform(-.006,.006),z-.036+r.uniform(-.003,.003)),(L-.012,.18,.13),'concrete',r.uniform(-.0016,.0016),bev=.018,snow=.35); x += L
    paint()

def jersey(x,y,z,rz=0,L=3.):
    M = Matrix.Translation((x,y,z)) @ Matrix.Rotation(rz,4,'Z'); p = [(-.30,0),(.30,0),(.30,.08),(.13,.33),(.075,.81),(-.075,.81),(-.13,.33),(-.30,.08)]; V = [(sx*L/2,a,b) for sx in (-1,1) for a,b in p]; n = len(p)
    me = bpy.data.meshes.new('j'); me.from_pydata(V,[],[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]+[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]); me.update(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    paint(*(R.uniform(.92,1.04),)*3); add(me,'concrete',M); paint()

WHITEPAINT, YELLOW = (1.0,1.0,.98), (1.0,.80,.30)      # road paint, ground dull by tyres and salt
def line(x,y,z,w,d,rgb=WHITEPAINT,rx=0):
    k = R.uniform(.80,.98); paint(*[c*k for c in rgb]); box((x,y,z),(w,d,.012),'drywall',bev=0,rx=rx,snow=0); paint()

def build():
    zone('street')
    # the ends of the streets one can walk: concrete barriers, and the city going on behind them
    for j in range(7): jersey(-30.7,10+j*3.06,0,pi/2); jersey(42.75,10+j*3.06,0,pi/2)
    for j in range(5): jersey(28.6+j*3.06,29.75,.02)
    zone('ave')
    for j in range(6): jersey(42.75,-16+j*-3.06,LOW,pi/2)
    zone('lot')
    for j in range(8): jersey(-28.6,-10+j*-3.06,LOW,pi/2)
    zone('street')
    box((-28.9,8.25,-1.4),(3.4,.5,5.2),'concrete'); box((-28.6,-8.29,-1.4),(1.2,.48,5.2),'concrete')
    for x in (-24,-8,8,24,38):
        for y in (13.5,24.5): pole(x,y,0,7.6)
    for x in range(-28,25,5):
        for y in (18.58,18.86): line(x,y,.008,R.uniform(4.2,4.96),.11,YELLOW)
    for x in (-21,-11,-1,9,19):      # parking bays along both curbs
        for y in (13.4,24.0): line(x,y+.0,.008,.1,1.9)
    kerb(-30.5,23.2,12.4,-1); kerb(-30.5,23.4,25,1)
    # crosswalks over both legs, as painted at Sixth Avenue
    for i in range(9): line(25.,13.2+1.32*i,.01,2.7,.62)
    for i in range(9): line(28.0+1.62*i,10.6,.01,.66,2.6)
    line(23.2,21.9,.01,.45,5.6)
    signal(26.2,26.2,.02,6.6,-pi/2-.05); signal(43.6,26.4,.02,7.6,pi,False); signal(26.3,8.1,0,6.8,.0,False)
    for x,y in [(-25,22),(12,26),(34,20),(-4,20)]: burrow(x,y,.025 if y>25 else 0,'grate')
    # trees stand in iron grates along the uphill walk
    for i,x in enumerate((-20,-12.5,3.5,18.5)): tree(x,26.6,.02,R.uniform(4.6,5.6),i)
    for i,x in enumerate((-27.4,)): tree(x,10.6,.02,4.8,11+i)
    bank(-29.5,25.35,-14,25.5,0,1.15,.46); bank(-9.5,25.4,1.5,25.45,0,1.0,.38); bank(16,25.4,25,25.5,0,1.2,.5); bank(-29,12.15,-20,12.1,0,1.0,.36); bank(13,12.1,20.5,12.15,0,.9,.3)
    car('sedan',-16,14.9,0,pi+.02,(.40,.50,.58)); car('suv',16,23.0,0,.03,(.62,.17,.14)); 
    zone('lot')
    for x,y in ((-20,-12),(-4,-12),(12,-13),(-18,-28),(4,-29),(20,-28),(34,-20)):
        pole(x,y,LOW,7); paint(.98,.68,.14); box((x-1.55,y,LOW+.36),(.86,.86,.72),'concrete',bev=.05,snow=.8); paint()      # the deck's masts stand on yellow blocks
    for x in range(-26,-3,3): line(x,-20.4,LOW+.01,.1,5.2,WHITEPAINT,)
    for x in (24,27,30,33,36,39): line(x,-29.4,LOW+.01,.1,5,WHITEPAINT)
    for x,y in [(-22,-14),(-20,-29),(8,-29.5),(32,-26),(20,-15)]: burrow(x,y,LOW)
    car('pickup',-13,-26,LOW,.04,(.42,.17,.15)); car('suv',28.4,-22,LOW,pi-.05,(.78,.80,.80))
    bank(-27.5,-31.3,-16,-31.5,LOW,1.6,.7); bank(-2,-31.4,16,-31.5,LOW,1.5,.62); bank(24,-31.4,41,-31.3,LOW,1.8,.8)
    # the edge of the deck: a parapet of precast concrete under a rail
    for x in range(-27,43,4):
        paint(1.0,.94,.97); box((x,-32.66,LOW+.46),(3.96,.3,1.0),'concrete',bev=.03); paint()
    paint(.5,.52,.54)
    for h in (1.16,1.4): box((7,-32.66,LOW+h),(71,.06,.06),'metal',bev=0)
    for x in range(-28,43,2): box((x,-32.66,LOW+1.2),(.06,.06,.5),'metal',bev=0,snow=0)
    paint()
    zone('ave')
    pole(36,-6,hill(-6),3-hill(-6))
    for y in range(-13,7,4): line(34.4,y,hill(y)+.012,.12,2,YELLOW,math.atan(4/22))
    # hydrant on the corner
    paint(.82,.15,.10); cyl((25.9,9.3,.02),.13,.12,.55,'metal',12); cyl((25.9,9.3,.57),.15,.05,.16,'metal',12); box((25.9,9.3,.42),(.44,.13,.13),'metal',bev=.03); paint()
