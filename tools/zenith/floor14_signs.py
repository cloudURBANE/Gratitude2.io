"""Pictures of the fourteenth floor: door numbers, the charts and photographs in the flats, notices, the radio's face. 192 by 160."""
import math, random
def draw(d, k, font, im):
    r = random.Random(14); q = lambda x, y, w, h: (x * k, y * k, (x + w) * k - 1, (y + h) * k - 1)
    def box(x, y, w, h, c, o=None, t=1): d.rectangle(q(x, y, w, h), c, o, int(t * k * .5) if o else 1)
    def text(x, y, s, size, c, **a): d.text((x * k, y * k), s, c, font(size, **a), anchor='mm')
    def line(p, c, w=.5): d.line([(x * k, y * k) for x, y in p], c, max(1, int(w * k)), joint='curve')
    def poly(p, c): d.polygon([(x * k, y * k) for x, y in p], c)
    def disc(x, y, a, c, b=None): b = b or a; d.ellipse(((x - a) * k, (y - b) * k, (x + a) * k, (y + b) * k), c)
    # 0,0: numbers 1401 to 1412, 20 by 10 each, six in a row
    for i in range(12): x, y = i % 6 * 20, i // 6 * 10; box(x, y, 20, 10, (44, 46, 48), (120, 112, 92), .7); text(x + 10, y + 5.2, str(1401 + i), 6.6, (226, 218, 196))
    # exit, 30 by 14; out of order, 42 by 20
    box(120, 0, 30, 14, (8, 60, 34)); text(135, 7.3, 'EXIT', 10, (190, 255, 214))
    box(150, 0, 42, 20, (196, 160, 48), (30, 28, 22), 1.2); text(171, 6, 'SHAFT', 7, (24, 22, 18)); text(171, 13.6, 'OPEN', 7, (24, 22, 18))
    # chart of the lake, 56 by 40
    box(0, 20, 56, 40, (206, 196, 164)); lake = [(3, 49), (9, 44), (15, 38), (21, 32), (28, 27), (35, 26), (42, 29), (47, 34), (52, 40), (50, 45), (44, 45), (39, 43), (34, 41), (33, 37), (29, 41), (25, 46), (19, 46), (13, 49), (7, 51)]
    poly(lake, (138, 168, 176)); line(lake + lake[:1], (52, 60, 62), .35); line([(4.5, 48.6), (14, 43), (24, 36), (35, 32.5), (45, 38), (50, 42)], (150, 44, 34), .45)
    for i in range(46): t = r.random(); x = 6 + 43 * t; y = 47 - 15 * math.sin(t * 2.4) + r.uniform(-3, 4); box(x, y, .8, .5, (84, 104, 112))
    for i in range(5): line([(0, 24 + i * 8), (56, 24 + i * 8)], (170, 160, 130), .15); line([(5 + i * 11, 20), (5 + i * 11, 60)], (170, 160, 130), .15)
    text(14, 26, 'LAKE', 4.4, (60, 58, 50), serif=True); text(16, 31, 'SUPERIOR', 3.6, (60, 58, 50), serif=True); disc(47, 54, 3.4, (190, 178, 144)); line([(47, 50), (47, 58)], (70, 60, 50), .3); line([(43, 54), (51, 54)], (70, 60, 50), .3)
    # map of the city with pins, 64 by 56
    box(56, 20, 64, 56, (212, 208, 190)); poly([(120, 40), (108, 48), (98, 55), (84, 66), (74, 76), (120, 76)], (120, 150, 164)); poly([(92, 70), (112, 56), (114, 58), (95, 73)], (206, 200, 180))
    for i in range(-3, 12): line([(56 + i * 7, 76), (56 + i * 7 + 30 - 30 * 0, 20)], (150, 146, 132), .3) if i > 20 else None
    for i in range(13): line([(56, 26 + i * 4.4 + 3), (min(120, 56 + (26 + i * 4.4 + 3 - 20) * 1.42), 20)], (148, 144, 130), .35)
    for i in range(9):
        x, y = 60 + i * 6.6, 20 + 0 * i; n = 26 - i * 1.1; line([(x, y), (x + n * .75, y + n)], (162, 158, 144), .3)
    line([(57, 72), (70, 62), (84, 52), (100, 39), (119, 27)], (168, 96, 46), .9)
    for x, y, c in [(64, 32, 0), (70, 40, 0), (76, 35, 0), (80, 47, 0), (87, 42, 0), (74, 52, 0), (92, 32, 0), (66, 58, 0), (98, 28, 0), (85, 28, 1), (90, 50, 0), (61, 44, 0)]: disc(x, y, 1.5, (40, 60, 130) if c else (178, 26, 22))
    line([(85, 28), (87, 42), (90, 50)], (30, 40, 90), .35); box(103, 22, 15, 6, (236, 230, 206)); text(110.5, 25, 'LOST', 4, (150, 24, 20))
    # static, 32 by 24
    for y in range(24 * 2):
        for x in range(32 * 2): v = r.randint(20, 210) * (.6 + .4 * math.sin(y * .16)); d.rectangle(((120 + x / 2) * k, (20 + y / 2) * k, (120.5 + x / 2) * k, (20.5 + y / 2) * k), (int(v * .8), int(v * .92), int(v)))
    # barometer and clock, 16 by 16 each
    for x, big in ((152, 0), (168, 1)):
        box(x, 20, 16, 16, (74, 52, 34)); disc(x + 8, 28, 7.3, (170, 140, 80)); disc(x + 8, 28, 6.3, (228, 222, 204))
        for i in range(12): a = i * math.pi / 6; line([(x + 8 + 5 * math.sin(a), 28 + 5 * math.cos(a)), (x + 8 + 6 * math.sin(a), 28 + 6 * math.cos(a))], (40, 40, 40), .4)
        line([(x + 8, 28), (x + 8 - 4.4, 28 + (2.2 if big else 3.4))], (24, 24, 24), .5); line([(x + 8, 28), (x + 8 + (.4 if big else 0), 28 - 3.2)], (130, 30, 20) if not big else (24, 24, 24), .5)
    # printed roses on a pale ground, 32 by 32
    box(120, 44, 32, 32, (176, 160, 134))
    for i in range(30):
        x, y = 122 + (i % 6) * 5.4 + (i // 6 % 2) * 2.6 + r.uniform(-.7, .7), 47 + i // 6 * 6.2 + r.uniform(-.6, .6)
        for j in range(3): a = r.random() * 6.3; disc(min(150, x + 2.2 * math.cos(a)), y + 2.2 * math.sin(a), .9, (84, 104, 74), .6)
        x = min(150, x); disc(x, y, 1.7, (150, 74, 70)); disc(x - .3, y - .3, .9, (182, 112, 102)); disc(x + .3, y + .2, .45, (112, 44, 46))
    # crochet squares, 40 by 24
    for j in range(3):
        for i in range(5): x, y = 152 + i * 8, 36 + j * 8; box(x, y, 8, 8, (64, 40, 48)); c = [(150, 96, 62), (120, 60, 66), (96, 112, 92), (170, 150, 112)][(i * 3 + j * 2) % 4]; box(x + .8, y + .8, 6.4, 6.4, c); box(x + 2, y + 2, 4, 4, (196, 184, 158)); box(x + 3.1, y + 3.1, 1.8, 1.8, c)
    # photographs: people only as dark shapes. Eight of one or two people, 16 by 20; three groups, 24 by 18
    def who(x, y, s, c, long=0): disc(x, y, 2.1 * s, c, 2.6 * s); poly([(x - 1 * s, y + 1.6 * s), (x + 1 * s, y + 1.6 * s), (x + 4 * s, y + 5.4 * s), (x + 4.4 * s, y + 13 * s), (x - 4.4 * s, y + 13 * s), (x - 4 * s, y + 5.4 * s)], c); long and disc(x, y + 1.2 * s, 2.7 * s, c, 3.4 * s)
    for i in range(8):
        x = i * 16; bg = [(150, 138, 116), (136, 142, 140), (166, 150, 122), (120, 126, 122)][i % 4]; box(x, 76, 16, 20, bg); d.rectangle(q(x, 76 + 12, 16, 8), tuple(int(v * .8) for v in bg)); c = (44, 40, 38)
        if i % 3 == 1: who(x + 5.4, 84, .85, c); who(x + 10.8, 84.8, .8, (56, 50, 46), 1)
        else: who(x + 8, 83.4, 1.1, c, i % 2)
        box(x, 95.6, 16, .4, (60, 54, 46))
        poly([(x, 96), (x, 91 + i % 2), (x + 16, 96)], tuple(int(v * .7) for v in bg)) if i % 3 != 1 else None
    for i in range(2):
        x = 128 + i * 24; box(x, 76, 24, 18, (152, 146, 126) if i else (132, 138, 138)); box(x, 88, 24, 6, (104, 102, 88))
        for j in range(5 - i): who(x + 3.6 + j * (4.2 + i), 82 + (j % 2) * 1.2 + (j == 2) * 2, .62, (48 + j * 3, 44, 42), j % 2)
    # the ore boat, 0,96 48 by 20: a photograph of her coming in under the bridge
    box(0, 96, 48, 20, (158, 160, 156)); box(0, 109, 48, 7, (96, 106, 110)); poly([(4, 105), (44, 105), (42, 110), (5, 110)], (54, 40, 36)); box(6, 101.5, 4, 3.6, (190, 188, 180)); box(38, 101, 4, 4, (190, 188, 180)); box(39.4, 98, 1.2, 3, (50, 44, 42))
    for x in (12, 34): box(x, 96, 1.2, 9, (90, 94, 96))
    line([(0, 98), (48, 98)], (90, 94, 96), 1)
    # radio faces, 48 by 20: tuning scale and meter
    box(48, 96, 48, 20, (30, 30, 32)); box(51, 98.5, 26, 7, (214, 150, 60)); [line([(53 + i * 2.4, 99.5), (53 + i * 2.4, 101.4 + i % 2)], (50, 30, 10), .3) for i in range(10)]; line([(66, 98.5), (66, 105.5)], (150, 20, 10), .5); box(80, 98.5, 13, 9, (224, 196, 130)); line([(86, 107), (83, 100)], (20, 20, 20), .5); [disc(54 + i * 7, 111.5, 2.3, (92, 92, 92)) for i in range(6)]; [disc(54 + i * 7, 111.5, 1.2, (50, 50, 50)) for i in range(6)]
    # what he heard, 40 by 40
    box(96, 96, 40, 44, (222, 214, 186)); [line([(97, 105 + i * 5.2), (135, 105 + i * 5.2)], (150, 164, 176), .2) for i in range(7)]; text(116, 100.5, 'HEARD', 5.4, (40, 40, 60))
    for i, s in enumerate(('0110 BRIDGE UP', '0155 HOSPITAL', '0240 6TH AVE', '0305 GUARD', '0330 FLOOR 9', '0415 NO ONE', '0500 NO ONE')): text(115.6, 106.6 + i * 4.9, s, 3.7, (46, 46, 70) if i < 5 else (140, 30, 24))
    # notice for the corridor, 34 by 44
    box(136, 96, 34, 44, (228, 224, 210)); box(136, 96, 34, 7, (140, 34, 28)); text(153, 99.8, 'STAY INSIDE', 4.4, (240, 236, 224)); text(153, 108.5, 'STORM', 7, (30, 32, 36)); text(153, 115.5, 'Lock your door', 3.7, (30, 32, 36)); text(153, 120.5, 'Help is coming', 3.7, (30, 32, 36)); [box(140, 125 + i * 3, 26 - (i % 2) * 7, .8, (130, 130, 126)) for i in range(4)]
    # sheet of music 22 by 28; calendar 22 by 28; fire hose 34 by 10
    box(170, 96, 22, 28, (224, 216, 192)); [[line([(172, 100 + i * 6 + j), (190, 100 + i * 6 + j)], (90, 86, 78), .16) for j in range(4)] for i in range(4)]; [disc(173 + i * 2.2 % 17, 100 + (i // 8) * 6 + r.random() * 3, .6, (30, 28, 26)) for i in range(32)]
    box(0, 116, 26, 32, (226, 222, 208)); box(0, 116, 26, 7, (62, 88, 110)); text(13, 119.7, 'MARCH', 5, (230, 230, 224)); [box(1.6 + i % 7 * 3.4, 125 + i // 7 * 4.4, 2.6, 3.4, (196, 192, 178)) for i in range(31)]; [line([(1.6 + i % 7 * 3.4, 125 + i // 7 * 4.4), (4.2 + i % 7 * 3.4, 128.4 + i // 7 * 4.4)], (150, 30, 24), .5) for i in range(17)]
    box(26, 116, 40, 10, (150, 24, 20)); text(46, 121.2, 'FIRE HOSE', 6, (240, 232, 220))
    box(66, 116, 30, 12, (225, 220, 205), (60, 60, 60), .6); text(81, 122, 'OXYGEN', 5.6, (30, 90, 60))
    # bands of an old quilt, 40 by 22
    for j in range(4):
        for i in range(7): box(26 + i * 5.7, 128 + j * 5, 5.7, 5, [(92, 100, 118), (150, 140, 118), (112, 82, 74), (130, 132, 112), (74, 82, 96)][(i * 2 + j * 3) % 5])
    # claw torn paper, dried blood on tile: not here. Labels on tins and boxes, 26 by 12 each
    for i, (s, c) in enumerate((('WATER', (170, 180, 186)), ('BEANS', (150, 118, 84)), ('BATTERY', (150, 146, 120)))): box(96 + i * 32, 142, 30, 12, c); text(111 + i * 32, 148.2, s, 6, (40, 38, 36))
