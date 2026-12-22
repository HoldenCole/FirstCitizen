"""Pack the rendered layers for the game: python pack.py RENDER_DIR ../../src/ui/cast
   A face file is the bare head (300x360) with its brown and its blue eyes (156x88) in two strips beneath."""
import sys, os, glob
from PIL import Image
src, dst = sys.argv[1:3]; EYE = (60, 114, 216, 202); os.makedirs(dst, exist_ok=True); total = 0
for f in sorted(glob.glob(src + '/*.png')):
    n = os.path.basename(f)[:-4]
    if '.' in n: continue
    im = Image.open(f).convert('RGBA'); out = os.path.join(dst, n + '.webp')
    if n[:2] in ('m_', 'f_'):
        if not os.path.exists(f[:-4] + '.blue.png'): continue
        s = Image.new('RGBA', (300, 360 + 176)); s.paste(im, (0, 0))
        for i, e in enumerate(('brown', 'blue')): s.paste(Image.open(f[:-4] + f'.{e}.png').convert('RGBA').crop(EYE), (0, 360 + 88 * i))
        im = s
    im.save(out, quality=76, alpha_quality=80, method=6); total += os.path.getsize(out)
print(len(os.listdir(dst)), 'files,', total // 1024, 'KB')
