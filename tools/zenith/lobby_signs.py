"""The ground floor's part of the sign sheet, 256 by 192: notices, boards and pictures of the lobby, the community room and the salon."""
import random
def draw(d, k, font, im):
    r = random.Random(4); R = lambda x, y, w, h, c, o=None, t=0: d.rectangle((x * k, y * k, (x + w) * k - 1, (y + h) * k - 1), fill=c, outline=o, width=int(t * k))
    def T(x, y, s, size, c, a='mm', bold=True, serif=False): d.text((x * k, y * k), s, font=font(size, bold, serif), fill=c, anchor=a)
    def lines(x, y, w, n, c, step=3, h=1):
        for i in range(n): R(x, y + i * step, w * r.uniform(.6, 1), h, c)
    P = lambda c, *q: d.polygon([(a * k, b * k) for a, b in q], fill=c)
    R(0, 0, 40, 16, (6, 26, 14)); T(20, 8.2, 'EXIT', 13, (150, 255, 190))
    R(40, 0, 20, 12, (14, 10, 9)); T(50, 6.2, '– –', 8, (255, 80, 40))                                      # the elevator's indicator, dead
    R(60, 0, 36, 12, (52, 50, 47)); T(78, 6.2, 'MAIL', 9, (214, 208, 194))
    R(96, 0, 124, 16, (38, 42, 47)); T(158, 8.3, 'GATEWAY TOWER', 12.5, (222, 216, 202))
    R(220, 0, 36, 16, (205, 198, 180)); T(238, 5, 'VISITORS', 6, (40, 40, 44)); T(238, 11.4, 'SIGN IN', 7, (40, 40, 44))
    # floor directory
    R(0, 16, 48, 64, (24, 27, 31), (120, 116, 106), 1); T(24, 22, 'DIRECTORY', 6.2, (232, 226, 210))
    for i, (a, b) in enumerate((('14', ''), ('2-13', ''), ('1', ''), ('', ''), ('', ''), ('', ''), ('G', ''))):
        y = 30 + i * 6.8; T(4, y, a, 5.2, (226, 190, 110), 'lm'); T(17, y, ('Apartments', 'Apartments', 'Lobby, mail', 'Community', 'Salon', 'Fitness', 'Garage')[i], 4.7, (220, 216, 204), 'lm', False)
    # the order on the board
    R(48, 16, 48, 64, (226, 219, 198)); R(48, 16, 48, 15, (150, 26, 22)); T(72, 20.6, 'EVACUATION', 6.2, (245, 238, 224)); T(72, 27, 'ORDER', 6.2, (245, 238, 224)); T(72, 36, 'ALL RESIDENTS', 5, (30, 30, 32)); lines(52, 41, 40, 4, (110, 106, 98)); T(72, 56.5, 'BUSES 4 PM', 6.2, (150, 26, 22)); lines(52, 62, 40, 5, (120, 116, 108))
    # evacuation plan of this floor
    R(96, 16, 56, 40, (222, 220, 208), (60, 60, 60), 1); T(124, 20.5, 'EVACUATION PLAN', 4.6, (40, 44, 50))
    for a in ((99, 25, 16, 25), (115, 25, 18, 25), (133, 25, 16, 25)): R(*a, (236, 234, 224), (60, 64, 70), .7)
    R(120, 38, 7, 6, (90, 94, 100)); d.line([(104 * k, 45 * k), (112 * k, 31 * k), (124 * k, 31 * k), (124 * k, 26 * k)], fill=(30, 140, 70), width=int(1.3 * k)); d.line([(142 * k, 45 * k), (136 * k, 31 * k), (124 * k, 31 * k)], fill=(30, 140, 70), width=int(1.3 * k)); d.ellipse((102 * k, 43 * k, 106 * k, 47 * k), fill=(190, 40, 30)); R(98, 52, 50, 1, (140, 138, 130))
    # first aid
    R(152, 16, 40, 40, (18, 104, 62)); R(168, 20, 8, 22, (232, 234, 226)); R(161, 27, 22, 8, (232, 234, 226)); T(172, 49, 'FIRST AID', 6.4, (232, 234, 226))
    R(192, 16, 28, 36, (228, 224, 212)); T(206, 22, 'ELEVATOR', 5, (30, 30, 34)); T(206, 31, 'OUT', 9, (170, 30, 24)); T(206, 39, 'OF ORDER', 5, (30, 30, 34)); T(206, 46.5, 'USE STAIRS', 4.2, (60, 60, 62))
    R(220, 16, 36, 16, (232, 228, 214)); T(238, 24, 'A – M', 9, (28, 30, 60)); R(220, 32, 36, 16, (232, 228, 214)); T(238, 40, 'N – Z', 9, (28, 30, 60))
    # what residents were going to do in March
    R(96, 56, 56, 44, (230, 226, 210)); R(96, 56, 56, 8, (52, 84, 112)); T(124, 60.2, 'MARCH ACTIVITIES', 4.8, (236, 234, 224))
    for j in range(5):
        for i in range(7): R(98 + i * 7.5, 66 + j * 6.6, 6.9, 6, (244, 241, 230)); r.random() < .5 and R(99 + i * 7.5, 69 + j * 6.6, r.uniform(2.5, 5), 1, r.choice(((150, 60, 50), (70, 90, 130), (90, 90, 90))))
    # written by hand with a marker
    R(152, 56, 40, 28, (206, 190, 150)); T(172, 62, 'SHELTER FULL', 5.2, (26, 26, 30)); T(172, 70, 'KEEP DOORS', 5.2, (26, 26, 30)); T(172, 78, 'SHUT', 8, (150, 24, 20))
    # a clock that stopped
    R(192, 52, 28, 28, (40, 40, 42)); d.ellipse((193.5 * k, 53.5 * k, 218.5 * k, 78.5 * k), fill=(214, 210, 196))
    import math
    for i in range(12): a = i * math.pi / 6; d.line([((206 + math.sin(a) * q) * k, (66 - math.cos(a) * q) * k) for q in (9.5, 11.5)], fill=(30, 30, 30), width=int((.9 if i % 3 else 1.5) * k))
    for a, l, w in ((4.02 * math.pi / 6 + .2, 6, 1.6), (22 * math.pi / 30, 9, 1.1)): d.line([(206 * k, 66 * k), ((206 + math.sin(a) * l) * k, (66 - math.cos(a) * l) * k)], fill=(24, 24, 26), width=int(w * k))
    # bottled water, wrapped by the case
    R(220, 48, 36, 32, (96, 122, 140))
    for j in range(4):
        for i in range(9): x, y = 220 + i * 4, 48 + j * 8; R(x + .3, y + 1.6, 3.4, 6, (150, 178, 192)); R(x + .3, y + 3.6, 3.4, 2, (48, 88, 140)); R(x + 1.1, y + .2, 1.8, 1.5, (226, 230, 232))
        R(220, 48 + j * 8, 36, .5, (40, 52, 62))
    # the beauty parlor
    R(0, 80, 72, 22, (74, 34, 44)); T(36, 88.5, 'Gateway', 10.5, (240, 208, 190), serif=True); T(36, 97.5, 'BEAUTY SALON', 5.4, (232, 190, 176))
    R(0, 102, 36, 48, (236, 224, 208), (150, 110, 70), 1.2); T(18, 108, 'PRICES', 5.6, (110, 40, 52), serif=True)
    for i, (a, b) in enumerate((('Wash, set', '12'), ('Cut', '14'), ('Perm', '45'), ('Color', '38'), ('Comb out', '8'), ('Manicure', '10'))): T(3.5, 116 + i * 5.6, a, 4.1, (60, 44, 44), 'lm', False); T(33, 116 + i * 5.6, b, 4.1, (60, 44, 44), 'rm')
    for x, up in ((36, 0), (72, 1)):                          # two hair style prints, faded: a profile in one brown on tan
        R(x, 102, 36, 48, (168, 150, 126), (70, 56, 46), 1.2); I = (74, 54, 44); e = lambda a, b, u, v, f=I: d.ellipse(((x + a) * k, (102 + b) * k, (x + u) * k, (102 + v) * k), fill=f)
        e(11, 9, 26, 30); P(I, (x + 12, 118), (x + 9.4, 123.5), (x + 11.6, 124.4), (x + 11.6, 129), (x + 15, 131), (x + 16, 138), (x + 7, 143), (x + 6, 149), (x + 31, 149), (x + 29, 142), (x + 24, 138), (x + 24, 120)); (e(14, 3, 31, 21) if up else (e(15, 8, 31, 32), e(18, 22, 32, 36)))
        for i in range(4): d.arc(((x + 15 + i) * k, (107 + i * 2.2 - 3 * up) * k, (x + 30 - i) * k, (124 - i * 2 - 3 * up) * k), 200, 20, fill=(150, 126, 100), width=int(.6 * k))
    # framed prints: the ore boats, and the hill above the harbor
    for x, n in ((108, 0), (164, 1)):
        R(x, 102, 56, 36, (60, 48, 36)); R(x + 2, 104, 52, 32, (214, 206, 188)); R(x + 5, 107, 46, 14, (176, 162, 138) if n else (142, 166, 178)); R(x + 5, 121, 46, 12, (64, 92, 104) if not n else (92, 98, 92))
        if n: P((86, 92, 80), (x + 5, 121), (x + 5, 113), (x + 16, 110), (x + 30, 115), (x + 44, 112), (x + 51, 116), (x + 51, 121)); [R(x + 8 + i * 5, 114 + (i * 7) % 5, 2.4, 4, (206, 190, 160)) for i in range(8)]
        else: P((110, 40, 34), (x + 9, 119), (x + 47, 119), (x + 45, 124), (x + 11, 124)); R(x + 11, 115, 4, 4, (226, 222, 210)); R(x + 39, 114, 6, 5, (226, 222, 210)); R(x + 41, 111, 2, 3, (40, 40, 40))
    # weekly notice sheets for the boards
    for x, c, t in ((108, (232, 228, 206), 'BUS TIMES'), (136, (196, 214, 206), 'PHARMACY'), (164, (236, 214, 170), 'LOST KEYS'), (192, (226, 222, 214), 'RENT OFFICE')): R(x, 138, 28, 34, c); T(x + 14, 143.5, t, 4.1, (46, 46, 52)); lines(x + 3, 149, 22, 6, (128, 126, 120), 3.4)
    R(220, 80, 36, 48, (30, 50, 64)); T(238, 87, 'FITNESS', 6.2, (230, 228, 216)); T(238, 94, 'ROOM RULES', 4.6, (230, 228, 216)); lines(224, 101, 28, 7, (150, 166, 172), 3.4)
    R(0, 150, 108, 14, (196, 150, 20))                                                                       # barrier tape
    for i in range(3): T(20 + i * 36, 157.2, 'CAUTION', 7.4, (24, 22, 16))
    R(0, 164, 36, 28, (34, 38, 40)); R(2, 166, 32, 10, (20, 60, 46)); T(18, 171.2, '87.5  FM', 5.4, (130, 230, 170)); [R(4 + i * 5, 180, 3, 3, (150, 150, 146)) for i in range(6)]; R(4, 186, 28, 2, (90, 92, 92))      # the radio's face
    R(36, 164, 72, 28, (196, 196, 190)); T(72, 172, 'COMMUNITY', 9, (40, 62, 82)); T(72, 183, 'ROOM', 9, (40, 62, 82))
    R(192, 80, 28, 20, (222, 216, 200)); T(206, 86, 'PARCELS', 4.8, (60, 50, 44)); T(206, 93, 'AT DESK', 4.8, (60, 50, 44))
    R(152, 84, 40, 16, (120, 20, 18)); T(172, 92, 'FIRE', 9, (240, 232, 220))
    # the paper border under the ceiling of the community room: roses and leaves between two lines
    R(108, 172, 84, 14, (214, 204, 180)); [R(108, y, 84, .7, (132, 52, 50)) for y in (172.8, 184.4)]; [R(108, y, 84, .5, (124, 134, 118)) for y in (174, 183.4)]
    for i in range(6):
        x, y = 108 + 7 + i * 14, 178.8 + (1 if i % 2 else -1); c = ((150, 84, 82), (104, 116, 138), (184, 156, 116))[i % 3]
        for a in range(6): e = a * math.pi / 3; u, v = x + math.cos(e) * 5.2, y + math.sin(e) * 2.4; d.ellipse(((u - 1.5) * k, (v - .9) * k, (u + 1.5) * k, (v + .9) * k), fill=(112, 128, 106))
        d.ellipse(((x - 3) * k, (y - 2.9) * k, (x + 3) * k, (y + 2.9) * k), fill=c); d.ellipse(((x - 1.4) * k, (y - 1.4) * k, (x + 1.4) * k, (y + 1.4) * k), fill=tuple(min(255, q + 30) for q in c))
