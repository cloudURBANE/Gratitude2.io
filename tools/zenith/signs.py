"""Draws the sign sheet of Zenith City (the upper half of signs.webp): each part by its own file, <name>_signs.py, eight times as large as its places are counted (512 to the sheet) and then made half that."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); K = 8
PARTS = dict(lobby=(0, 0, 256, 192), street=(256, 0, 256, 192), floor14=(0, 192, 192, 160), basement=(192, 192, 160, 160), bowery=(352, 192, 160, 160), tower=(0, 352, 256, 160), city=(256, 352, 256, 160))       # the same as PARTS_OF in kit.py
def font(size, bold=True, serif=False):
    if bold and not serif: return ImageFont.truetype(H + '/fonts/archivo.ttf', int(size * K))
    n = ('DejaVuSerif' if serif else 'DejaVuSans') + ('-Bold' if bold else ''); return ImageFont.truetype(f'/usr/share/fonts/truetype/dejavu/{n}.ttf', int(size * K))
def sheet(S):
    im = Image.new('RGB', (512 * K, 512 * K), (128, 128, 128)); sys.path.insert(0, H)
    for n, (x, y, w, h) in PARTS.items():
        if os.path.exists(f'{H}/{n}_signs.py'): p = Image.new('RGB', (w * K, h * K), (128, 128, 128)); __import__(n + '_signs').draw(ImageDraw.Draw(p), K, font, p); im.paste(p, (x * K, y * K))
    return im.resize((S, S), Image.LANCZOS)
