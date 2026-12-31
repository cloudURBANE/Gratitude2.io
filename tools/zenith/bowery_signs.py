"""Lettering and paper of the buried Bowery: painted fascias, gilded glass, bills on the walls, and what the city engineers pinned up. 160 by 160 px."""
import random
def draw(d, k, font, im):
    r = random.Random(18); D = lambda *a: tuple(int(v * k) for v in a); GOLD, CREAM = (176, 134, 62), (158, 144, 112)
    def board(x, y, w, h, back, text, size, ink, rule=True, serif=True, shade=(14, 12, 10), wear=60):
        d.rectangle(D(x, y, x + w, y + h), fill=back); f = font(size, True, serif)
        if rule: d.rectangle(D(x + 1.5, y + 1.5, x + w - 1.5, y + h - 1.5), outline=ink, width=max(1, int(k * .7)))
        d.text(D(x + w / 2 + .7, y + h / 2 + .9), text, font=f, fill=shade, anchor='mm'); d.text(D(x + w / 2, y + h / 2), text, font=f, fill=ink, anchor='mm')
        for _ in range(int(wear * w * h / 1000)):                                       # flaked paint and damp
            a, b, s = x + r.random() * w, y + r.random() * h, r.random() ** 3 * 3.2 + .3; c = tuple(min(255, int(v * r.uniform(.7, 1.25))) for v in back); d.ellipse(D(a, b, min(a + s, x + w), min(b + s * .7, y + h)), fill=c)
    board(0, 0, 160, 22, (26, 34, 28), 'HARBOR SALOON', 14, GOLD)
    board(0, 22, 110, 16, (44, 20, 16), 'MONEY TO LOAN', 10, GOLD)
    board(0, 38, 110, 14, (60, 46, 26), 'CIGARS & TOBACCO', 8.6, CREAM)
    board(0, 52, 120, 16, (30, 30, 32), 'BLACKSMITH', 11.5, CREAM, wear=90)
    board(0, 68, 80, 18, (13, 16, 17), 'LODGING', 13, (206, 160, 74), False, wear=14)
    board(80, 68, 60, 18, (13, 16, 17), 'LAGER BEER', 8, (190, 148, 70), False, wear=20)
    board(0, 130, 90, 14, (150, 142, 122), 'SHAVES & BATHS', 8.6, (40, 34, 34), wear=80, shade=(150, 142, 122))
    # the engineers' notice
    d.rectangle(D(120, 38, 160, 66), fill=(186, 180, 160)); d.rectangle(D(120, 38, 160, 47), fill=(150, 40, 26)); d.text(D(140, 42.7), 'DANGER', font=font(6.6), fill=(226, 220, 205), anchor='mm')
    for y, t in ((51.5, 'UNSTABLE'), (57, 'GROUND')): d.text(D(140, y), t, font=font(5), fill=(32, 32, 32), anchor='mm')
    d.text(D(140, 63), 'CITY ENGINEER', font=font(3.2), fill=(60, 60, 60), anchor='mm')
    # the section drawing: lot, fill, the street below
    d.rectangle(D(0, 86, 64, 129), fill=(172, 176, 172)); ink = (44, 60, 86); L = lambda *p, w=.5: d.line(D(*p), fill=ink, width=max(1, int(k * w)))
    d.rectangle(D(2, 88, 62, 127), outline=ink, width=int(k * .5)); L(4, 99, 60, 99, w=1); L(4, 116, 60, 116, w=1)
    for i in range(9): x = 6 + i * 6; d.rectangle(D(x, 116 - (6 + i * 7 % 9), x + 5, 116), outline=ink, width=int(k * .4))
    for i in range(18): x = 5 + i * 3; L(x, 99, x - 2, 102)
    d.line(D(28, 99, 31, 107, 36, 107, 39, 99), fill=(150, 40, 26), width=int(k * .9)); d.text(D(5, 90), 'GATEWAY LOT  SECTION A', font=font(3.4, True), fill=ink)
    for y in (120.5, 123.5): L(5, y, 40, y, w=.8)
    # two old bills
    d.rectangle(D(64, 86, 93, 129), fill=(150, 132, 96)); [d.text(D(78.5, y), t, font=font(s, True, True), fill=(46, 32, 24), anchor='mm') for y, t, s in ((92, 'MEN', 8), (99, 'WANTED', 5.2), (110, 'ORE', 7), (117, 'DOCKS', 6))]; [d.line(D(68, y, 89, y), fill=(84, 66, 46), width=int(k * .7)) for y in (104, 122, 125)]
    d.rectangle(D(94, 86, 122, 129), fill=(140, 128, 104)); [d.text(D(108, y), t, font=font(s, True, True), fill=(60, 24, 20), anchor='mm') for y, t, s in ((92, 'BEDS', 7), (101, '15', 9), (108, 'CENTS', 4.6))]; [d.line(D(98, y, 118, y), fill=(88, 60, 48), width=int(k * .7)) for y in (113, 117, 121, 125)]
    for _ in range(70):
        a, b, s = 64 + r.random() * 56, 87 + r.random() * 40, r.random() ** 2 * 3; d.ellipse(D(a, b, a + s, b + s), fill=(118, 98, 66))
    # a surveyor's tag and a cabinet mirror gone blind
    d.rectangle(D(122, 86, 160, 100), fill=(196, 92, 30)); d.text(D(141, 93), 'BM 14', font=font(8), fill=(30, 24, 20), anchor='mm')
    for y in range(100 * k, 160 * k): t = (y / k - 100) / 60; d.line((122 * k, y, 160 * k, y), fill=tuple(int(v) for v in (44 + 26 * (1 - t), 48 + 26 * (1 - t), 46 + 22 * (1 - t))))
    for _ in range(160):
        a, b = 122 + r.random() * 36, 100 + r.random() * 58; e = min(a - 122, 160 - a, b - 100, 160 - b)
        if e < r.random() ** 2 * 20: s = r.uniform(.4, 2); d.ellipse(D(a, b, min(160, a + s), min(160, b + s)), fill=r.choice(((26, 24, 20), (52, 42, 30), (36, 30, 24))))
