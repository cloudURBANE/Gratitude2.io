"""The 1K scans behind the close-up sheet: twice as fine as tools/zenith/tex, with height. From Poly Haven (CC0). They are fetched once into .scans, which git ignores;
what is made of them (maps/zenith/hi_*.webp) is kept. Only tex.py hi and signage_art.py need them."""
import os, urllib.request
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.scans'); MAPS = dict(d='diff', n='nor_gl', r='rough', h='disp')
# our name: theirs. The colour of each must stay what tools/zenith/tex holds, or a surface would change as the fine sheet arrives
NAMES = dict(concrete='concrete_wall_008', block='concrete_block_wall', floor='hangar_concrete_floor', siding='box_profile_metal_sheet', asphalt='asphalt_02', snow='snow_02', brick='factory_brick', metal='green_metal_rust', tile='long_white_tiles', sidewalk='concrete_pavement', gravel='tarred_gravel', drywall='painted_plaster_wall')
def scan(n, k):
    p = f'{D}/{n}_{k}.jpg'
    if not os.path.exists(p):
        os.makedirs(D, exist_ok=True); u = f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{NAMES[n]}/{NAMES[n]}_{MAPS[k]}_1k.jpg'
        with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'texture-fetch/1.0'}), timeout=90) as r: b = r.read()
        with open(p, 'wb') as f: f.write(b)
    return p
