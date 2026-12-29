"""Which line built what: runs make.py and notes, for every part, the line of tools/zenith that added it and the box it fills (game metres). For leaks.mjs: python3 tools/zenith/src.py OUT"""
import os, sys, json, runpy
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import kit
base, real, rows = kit.base, kit.base.add, []
def add(me, m, *a, **k):
    o = real(me, m, *a, **k); f = sys._getframe(1); at = []
    while f and len(at) < 2:
        p = f.f_code.co_filename; n = os.path.basename(p)
        if p.startswith(D) and n not in ('kit.py', 'src.py', 'make.py'): at.append(f'{n}:{f.f_lineno}')
        f = f.f_back
    if len(me.vertices):
        v = [c.co for c in me.vertices]; lo = [min(p[i] for p in v) for i in range(3)]; hi = [max(p[i] for p in v) for i in range(3)]
        rows.append([' < '.join(at), m, o['zone'], round(lo[0], 3), round(lo[2], 3), round(-hi[1], 3), round(hi[0], 3), round(hi[2], 3), round(-lo[1], 3)])
    return o
base.add = kit.add = add
out = os.path.abspath(sys.argv[1]); sys.argv = ['make.py', out]; runpy.run_path(os.path.join(D, 'make.py'), run_name='__main__')
json.dump(rows, open(os.path.join(out, 'src.json'), 'w'))
