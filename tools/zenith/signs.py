"""Draws the sign sheet of Zenith City (layer 31): each part by its own file, <name>_signs.py, four times as large and then made small."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); K = 4
PARTS = dict(lobby=(0, 0, 256, 192), street=(256, 0, 256, 192), floor14=(0, 192, 192, 160), basement=(192, 192, 160, 160), bowery=(352, 192, 160, 160), tower=(0, 352, 256, 160), city=(256, 352, 256, 160))       # the same as PARTS_OF in kit.py
def font(size, bold=True, serif=False):
    n = ('DejaVuSerif' if serif else 'DejaVuSans') + ('-Bold' if bold else ''); return ImageFont.truetype(f'/usr/share/fonts/truetype/dejavu/{n}.ttf', int(size * K))
def sheet(S):
    im = Image.new('RGB', (S * K, S * K), (128, 128, 128)); sys.path.insert(0, H)
    for n, (x, y, w, h) in PARTS.items():
        if os.path.exists(f'{H}/{n}_signs.py'): p = Image.new('RGB', (w * K, h * K), (128, 128, 128)); __import__(n + '_signs').draw(ImageDraw.Draw(p), K, font, p); im.paste(p, (x * K, y * K))
    return im.resize((S, S), Image.LANCZOS)
