"""Cut idle cell (first 640x640) of each fighter pose sheet onto white -> tools_anim/idle_refs/<id>.png"""
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/assets/fighters/poses"
OUT = Path(__file__).resolve().parent / "idle_refs"
OUT.mkdir(exist_ok=True)
for f in sorted(SRC.glob("*.webp")):
    im = Image.open(f).convert("RGBA")
    cell = im.crop((0, 0, im.height, im.height))
    bg = Image.new("RGBA", cell.size, (255, 255, 255, 255))
    bg.alpha_composite(cell)
    bg.convert("RGB").save(OUT / f"{f.stem}.png")
    print(f.stem)
