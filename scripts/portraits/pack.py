"""Pack the rendered layers for the game: python pack.py RENDER_DIR ../../src/ui/cast
   A face file is the bare head (300x360) with its brown and its blue eyes (156x88) in two strips beneath.
   The body under the clothes is cut away: a face file holds only the head, the neck and what a neckline shows.
   Girls wear the plain high-necked tunic that boys wear."""
import sys, os, glob
from PIL import Image, ImageChops, ImageFilter
src, dst = sys.argv[1:3]; EYE = (60, 114, 216, 202); os.makedirs(dst, exist_ok=True); total = 0
WORN = dict(m=['clothes_m_tunic', 'clothes_m_toga', 'clothes_m_cloak', 'clothes_m_picta', 'clothes_m_praetexta'], mc=['clothes_b_tunic', 'clothes_b_praetexta'], f=['clothes_f_stola'], fc=['clothes_b_tunic', 'clothes_b_praetexta'])
COLLAR = (150, 262, 62, 26)  # centre and half-axes of the round neck of a child's tunic
def child(n):
    """a child's tunic closes at the neck: cloth fills the rendered neckline, shaded by the body beneath it"""
    c = Image.open(f"{src}/{'clothes_b_tunic' if n == 'clothes_g_stola' else n}.png").convert('RGBA'); body = Image.open(f'{src}/m_0_0_c.png').convert('RGBA')
    px, sk = c.load(), body.convert('L').load(); al = body.getchannel('A').load(); cx, cy, rx, ry = COLLAR
    lit = [px[x, y][:3] for y in range(300, 350, 3) for x in range(30, 270, 3) if px[x, y][3] == 255]; mean = [sum(v[i] for v in lit) / len(lit) for i in range(3)]
    ys = [sk[x, y] for y in range(290, 350, 3) for x in range(110, 200, 3) if al[x, y] == 255]; base = sum(ys) / len(ys)
    fill = Image.new('RGBA', c.size, (0, 0, 0, 0)); fp = fill.load()
    for y in range(230, 360):
        for x in range(300):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if al[x, y] and y > cy and d > 1 or (y <= cy and al[x, y] and abs(x - cx) > rx):
                k = (.55 + .45 * sk[x, y] / base) * (.62 if d < 1.12 else 1)
                fp[x, y] = tuple(min(255, int(v * k)) for v in mean) + (al[x, y],)
    fill = fill.filter(ImageFilter.GaussianBlur(.7)); fill.alpha_composite(c); return fill
def bare(kind):
    """where some garment leaves the skin in sight, and a little under its edge"""
    a = None
    for n in WORN[kind]:
        c = (child(n) if n[8] in 'bg' else Image.open(f'{src}/{n}.png').convert('RGBA')).getchannel('A'); a = c if a is None else ImageChops.darker(a, c)
    return a.point(lambda v: 0 if v == 255 else 255).filter(ImageFilter.MaxFilter(7))
BARE = {k: bare(k) for k in WORN}
for f in sorted(glob.glob(src + '/*.png')):
    n = os.path.basename(f)[:-4]
    if '.' in n: continue
    im = child(n) if n[:9] in ('clothes_b', 'clothes_g') else Image.open(f).convert('RGBA'); out = os.path.join(dst, n + '.webp')
    if n[:2] in ('m_', 'f_', 'i_'):
        if not os.path.exists(f[:-4] + '.blue.png'): continue
        if n[0] != 'i': im.putalpha(ImageChops.darker(im.getchannel('A'), BARE[n[0] + ('c' if n[-1] == 'c' else '')]))
        s = Image.new('RGBA', (300, 360 + 176)); s.paste(im, (0, 0))
        for i, e in enumerate(('brown', 'blue')): s.paste(Image.open(f[:-4] + f'.{e}.png').convert('RGBA').crop(EYE), (0, 360 + 88 * i))
        im = s
    im.save(out, quality=76, alpha_quality=80, method=6); total += os.path.getsize(out)
print(len(os.listdir(dst)), 'files,', total // 1024, 'KB')
