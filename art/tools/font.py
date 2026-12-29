# Builds the game's font (LOOK-15) from Pirata One: python3 art/tools/font.py   (needs: pip install fonttools brotli)
# Changed: 18% bigger for its size, lines 1.17 as tall as the size (what the screens were laid out for), and a zero
# without its dot, which looked like an 8 when small. In the file, not in the CSS: many iPhones don't know the CSS for it.
# The licence keeps the name "Pirata" for the original, so this copy has its own.
from pathlib import Path
from fontTools.ttLib import TTFont

root, name, scale, up, down = Path(__file__).resolve().parents[2], 'Broadside Letters', 1.18, 0.92, 0.25
f = TTFont(root / 'art/review/fonts/options/pirata-one-latin-400-normal.woff2')
em = f['head'].unitsPerEm = round(f['head'].unitsPerEm / scale)
h, o = f['hhea'], f['OS/2']
h.ascent = o.sTypoAscender = o.usWinAscent = round(em * up)
h.descent = o.sTypoDescender = -round(em * down)
o.usWinDescent = round(em * down)
h.lineGap = o.sTypoLineGap = 0
for t in f['cmap'].tables:
    if ord('0') in t.cmap: t.cmap[ord('0')] = t.cmap[ord('O')]
for tag in ('fpgm', 'prep', 'cvt ', 'hdmx', 'LTSH', 'VDMX'):  # hints made for the old size
    if tag in f: del f[tag]
if 'glyf' in f:
    for g in f['glyf'].keys(): f['glyf'][g].removeHinting()
for n in list(f['name'].names):
    if n.nameID in (1, 3, 4, 16): n.string = name
    elif n.nameID == 6: n.string = name.replace(' ', '') + '-Regular'
f.flavor = 'woff2'
f.save(root / 'web/fonts/letters.woff2')
