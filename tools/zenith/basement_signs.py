"""Notices, dials and labels of the garage, the boiler room and the steam tunnels: 160 by 160 pixels of the sign sheet."""
import math
def draw(d, k, font, im):
    R = lambda x, y, w, h, c: d.rectangle((x * k, y * k, (x + w) * k - 1, (y + h) * k - 1), fill=c)
    def T(x, y, s, size, c=(25, 25, 25), bold=True, mid=True): f = font(size, bold); w = d.textlength(s, font=f) if mid else 0; d.text((x * k - w / 2, y * k), s, font=f, fill=c)
    def grey(x, y, w, n, c=(110, 110, 108), gap=2.4, seed=3):
        for i in range(n): R(x, y + i * gap, w * (.62 + .38 * ((i * 37 + seed * 13) % 10) / 10), .9, c)
    def dial(x, y, r, lo, hi, at, red=.8):
        d.ellipse([(x - r) * k, (y - r) * k, (x + r) * k, (y + r) * k], fill=(222, 218, 202)); a0, a1 = math.radians(135), math.radians(405)
        for i in range(21):
            a = a0 + (a1 - a0) * i / 20; q = r * (.68 if i % 5 == 0 else .78); d.line([((x + math.cos(a) * q) * k, (y + math.sin(a) * q) * k), ((x + math.cos(a) * r * .92) * k, (y + math.sin(a) * r * .92) * k)], fill=(150, 30, 24) if i / 20 >= red else (30, 30, 30), width=k // (2 if i % 5 == 0 else 4) or 1)
        a = a0 + (a1 - a0) * at; d.line([((x - math.cos(a) * r * .2) * k, (y - math.sin(a) * r * .2) * k), ((x + math.cos(a) * r * .74) * k, (y + math.sin(a) * r * .74) * k)], fill=(20, 20, 20), width=int(k * .8)); d.ellipse([(x - 1) * k, (y - 1) * k, (x + 1) * k, (y + 1) * k], fill=(20, 20, 20)); T(x, y + r * .42, hi, r * .28)
    # 0,0 60x26  the door to the tunnels
    R(0, 0, 60, 26, (226, 222, 208)); R(0, 0, 60, 8, (168, 34, 26)); T(30, .8, 'DANGER', 6, (240, 236, 224)); T(30, 9, 'STEAM TUNNELS', 6); T(30, 16.2, 'AUTHORIZED ENTRY ONLY', 3.8); grey(10, 22, 40, 1)
    # 60,0 44x26  high voltage
    R(60, 0, 44, 26, (226, 222, 208)); R(60, 0, 44, 8, (24, 24, 26)); d.ellipse([64 * k, 1 * k, 100 * k, 7 * k], fill=(168, 34, 26)); T(82, 1.4, 'DANGER', 4, (240, 236, 224)); T(82, 9.5, '480 VOLTS', 6.2, (150, 28, 22)); T(82, 17.5, 'KEEP CLEAR 3 FT', 3.9)
    # 104,0 56x20  the caution plate for pipes
    R(104, 0, 56, 20, (214, 168, 30)); R(105, 1, 54, 18, (28, 26, 22)); R(105, 7.5, 54, 11.5, (214, 168, 30)); T(132, 1.4, 'CAUTION', 5, (214, 168, 30)); T(132, 8.6, 'HOT PIPES', 7)
    # 104,20 56x12  clearance over the roll-up door
    R(104, 20, 56, 12, (214, 168, 30)); T(132, 22.6, "CLEARANCE 9'-6\"", 4.9)
    # 0,26 48x48 and 48,26 24x24, 48,50 24x24  dials
    R(0, 26, 48, 48, (150, 112, 52)); dial(24, 50, 22, '0', 'PSI', .56); R(48, 26, 24, 24, (60, 60, 58)); dial(60, 38, 11, '0', 'PSI', .06); R(48, 50, 24, 24, (60, 60, 58)); dial(60, 62, 11, '0', '\u00b0F', .72, .85)
    # 72,32 20x20  a panel meter, dead at zero
    R(72, 32, 20, 20, (30, 30, 32)); R(73.5, 33.5, 17, 12, (216, 212, 196)); d.arc([74 * k, 35.5 * k, 90 * k, 51.5 * k], 205, 335, fill=(30, 30, 30), width=k // 2); d.line([(82 * k, 46 * k), (75.6 * k, 39 * k)], fill=(150, 30, 24), width=k // 2); T(82, 46.4, 'AMPS', 3.6, (200, 200, 190))
    # 72,52 32x22  the breaker list
    R(72, 52, 32, 22, (216, 212, 196)); T(88, 52.6, 'PANEL A', 3.6); grey(74, 58, 12, 6); grey(89, 58, 12, 6, seed=7)
    # 104,32 56x10  the van, 104,42 56x10 pipe label
    R(104, 32, 56, 10, (222, 222, 218)); T(132, 33.2, 'RESIDENT SHUTTLE', 4.8, (32, 62, 96))
    R(104, 42, 56, 10, (206, 200, 178)); T(127, 42.8, 'STEAM', 6.6, (150, 40, 24)); d.polygon([(148 * k, 44 * k), (156 * k, 47 * k), (148 * k, 50 * k)], fill=(150, 40, 24)); R(142, 46, 7, 2, (150, 40, 24))
    # 104,52 56x12 and 104,64 56x12  the ways underground
    for y, s in ((52, 'SUPERIOR ST'), (64, 'MICHIGAN ST')): R(104, y, 56, 12, (36, 56, 44)); T(132, y + 1.8, s, 6.4, (206, 204, 186))
    # 0,74 5 x 16x16  bay numbers
    for i in range(5): R(i * 16, 74, 16, 16, (214, 168, 30)); T(i * 16 + 8, 74.6, str(i + 1), 12.5)
    # 80,76 24x12  number plates
    R(80, 76, 24, 7, (206, 210, 214)); T(92, 76.6, '418 KNR', 4.8, (28, 44, 82)); R(80, 83, 24, 7, (206, 210, 214)); T(92, 83.6, '902 HTL', 4.8, (28, 44, 82))
    # 104,76 32x14  exit, lit
    R(104, 76, 32, 14, (24, 60, 34)); T(120, 77, 'EXIT', 10.5, (190, 255, 200))
    # 136,76 24x32  a sack of ice melt
    R(136, 76, 24, 32, (196, 202, 206)); R(136, 82, 24, 13, (28, 66, 112)); T(148, 82.6, 'ICE', 5.6, (232, 236, 240)); T(148, 88.2, 'MELT', 5.6, (232, 236, 240)); T(148, 97, '50 LB', 5, (28, 66, 112))
    # 0,90 40x52  the notice of that night
    R(0, 90, 40, 52, (224, 220, 204)); R(0, 90, 40, 9, (34, 40, 48)); T(20, 91.4, 'NOTICE', 6, (230, 228, 216)); T(20, 101, 'EVACUATION', 5); T(20, 107, 'USE GARAGE DOOR', 3.7); T(20, 112, 'SHUTTLE 6:00 PM', 3.7); grey(4, 119, 32, 4); T(20, 130, 'STAY TOGETHER', 3.9, (150, 34, 26)); grey(4, 137, 26, 1)
    # 40,90 40x30  the caretaker's log
    R(40, 90, 40, 30, (218, 210, 184)); R(59.6, 90, .8, 30, (120, 112, 92))
    for i in range(10): R(42, 93 + i * 2.6, 9 + (i * 7) % 8, .8, (40, 52, 92)); (i < 6 and R(62, 93 + i * 2.6, 8 + (i * 5) % 8, .8, (40, 52, 92)))
    # 80,90 56x20  boiler plate
    R(80, 90, 56, 20, (134, 100, 48)); R(81, 91, 54, 18, (52, 40, 24)); T(108, 91.6, 'BOILER No. 1', 5.4, (206, 164, 88)); T(108, 98, 'BUILT 1911', 3.8, (206, 164, 88)); T(108, 102.6, 'WORKING PRESSURE 100 LB', 3, (206, 164, 88))
    R(80, 110, 56, 20, (134, 100, 48)); R(81, 111, 54, 18, (52, 40, 24)); T(108, 111.6, 'BOILER No. 2', 5.4, (206, 164, 88)); T(108, 118, 'BUILT 1911', 3.8, (206, 164, 88)); T(108, 122.6, 'WORKING PRESSURE 100 LB', 3, (206, 164, 88))
    # 40,120 40x22  main switch
    R(40, 120, 40, 22, (168, 34, 26)); T(60, 121, 'MAIN', 7.6, (236, 230, 216)); T(60, 129, 'SWITCH', 7.6, (236, 230, 216)); R(44, 138.4, 32, 1, (236, 230, 216))
    # 136,108 24x34  wiring sheet
    R(136, 108, 24, 34, (52, 74, 104))
    for i in range(6): R(139 + i * 3, 111 + (i * 5) % 7, .6, 24 - i * 2, (176, 190, 204)); R(139, 113 + i * 4.4, 8 + (i * 11) % 11, .6, (176, 190, 204))
    # 0,142 80x12  yellow and black
    R(0, 142, 80, 12, (206, 160, 28))
    for i in range(-1, 11): d.polygon([(max(0, min(80, q)) * k, y * k) for q, y in ((i * 8, 154), (i * 8 + 4, 154), (i * 8 + 12, 142), (i * 8 + 8, 142))] if 0 <= i < 9 else [(0, 0)] * 3, fill=(26, 25, 24))
    # 80,130 56x12  valve
    R(80, 130, 56, 12, (206, 200, 178)); T(108, 131.6, 'MAIN STOP VALVE', 5.2, (30, 30, 30))
    # 80,142 56x12  condensate
    R(80, 142, 56, 12, (206, 200, 178)); T(108, 143.6, 'CONDENSATE', 6.2, (30, 74, 60))
