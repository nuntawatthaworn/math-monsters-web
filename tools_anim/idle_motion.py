"""python tools_anim/idle_motion.py: share of the silhouette that changes between idle frames; contact sheet for eyes."""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

root = Path(__file__).parent.parent
rows = []
for p in sorted((root / 'public/assets/fighters/idle').glob('*.webp')):
    im = Image.open(p).convert('RGBA')
    f = [im.crop((i * 800, 0, (i + 1) * 800, 800)) for i in range(4)]
    def moved(a, b):
        base = Image.new('RGBA', a.size, (0, 0, 0, 255))
        d = ImageChops.difference(Image.alpha_composite(base, a), Image.alpha_composite(base, b)).convert('L')
        area = ImageChops.lighter(a.getchannel('A'), b.getchannel('A'))
        return sum(d.point(lambda v: 255 if v > 50 else 0).histogram()[255:]) / max(1, sum(area.histogram()[128:]))
    score = max(moved(f[0], x) for x in f[1:])
    rows.append((p.stem, score))
    print(f'{p.stem:24s} {score:.2f}')
sheet = Image.new('RGB', (1600, 400 * len(rows)), (40, 30, 60))
for y, (name, _) in enumerate(rows):
    strip = Image.open(root / f'public/assets/fighters/idle/{name}.webp').convert('RGBA').resize((1600, 400))
    sheet.paste(strip, (0, y * 400), strip)
sheet.save(root / 'tools_anim/idle_raw/contact.png')
