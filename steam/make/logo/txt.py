import json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
f=TTFont('../../../node_modules/@fontsource/marcellus/files/marcellus-latin-400-normal.woff2')
gs=f.getGlyphSet(); cm=f.getBestCmap(); u=f['head'].unitsPerEm
o={}
for c in set('NIGHT GEESE'):
    g=gs[cm[ord(c)]]; p=SVGPathPen(gs); g.draw(p); o[c]=[p.getCommands(),g.width/u]
json.dump({'u':u,'g':o,'cap':getattr(f['OS/2'],'sCapHeight',0)/u},open('glyphs.json','w'))
