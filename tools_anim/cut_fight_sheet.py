"""ตัดชีต 2x2 จาก Gemini เป็นแถบ 4 ช่องของเกมต่อสู้

python tools_anim/cut_fight_sheet.py poses <id> <raw>          # พื้นเขียว/ม่วง -> poses/<id>.webp (idle, attack, skill, hurt)
python tools_anim/cut_fight_sheet.py fx <id> <raw>             # พื้นดำ -> fx/<id>.jpg (basic, skill, ultimate, impact)
"""
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).parent))
from process_sheet import remove_chroma_bg  # noqa: E402

OUT = Path(__file__).parent.parent / 'public' / 'assets' / 'fighters'
CELL = {'poses': 640, 'fx': 512}


def quadrants(im):
    w, h = im.width // 2, im.height // 2
    inset = max(4, w // 100)  # กันเส้นแบ่งช่องที่ Gemini ชอบวาด
    return [im.crop((x * w + inset, y * h + inset, (x + 1) * w - inset, (y + 1) * h - inset)) for y in (0, 1) for x in (0, 1)]


def key_out(cell):
    r, g, b = cell.convert('RGB').getpixel((3, 3))
    key = 'magenta' if r > 150 and b > 150 and g < 120 else 'green'
    im = remove_chroma_bg(cell, key).convert('RGBA')
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a:
                continue
            if key == 'green' and g > max(r, b) + 10:
                px[x, y] = (r, max(r, b), b, a)
            if key == 'magenta' and min(r, b) > g + 40:
                px[x, y] = (g + 10, g, g + 10, a)
    return im


def bbox(im):
    return im.getchannel('A').point(lambda a: 255 if a > 20 else 0).getbbox()


def main(kind, fighter, raw):
    size = CELL[kind]
    cells = quadrants(Image.open(raw))
    strip = Image.new('RGBA' if kind == 'poses' else 'RGB', (size * 4, size))
    if kind == 'poses':
        cut = [key_out(c) for c in cells]
        cut = [c.crop(bbox(c)) for c in cut]
        # สเกลเดียวกันทั้ง 4 ท่า ตัวจะไม่ยืดหดตอนสลับเฟรม
        k = min(min(size / c.width, size / c.height) for c in cut)
        for i, c in enumerate(cut):
            c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
            strip.paste(c, (i * size + (size - c.width) // 2, size - c.height))
    else:
        for i, c in enumerate(cells):
            # พื้นเกือบดำ -> ดำสนิท เพราะเกมวาดแบบบวกแสง (lighter)
            c = c.convert('RGB').point(lambda v: 0 if v < 20 else v)
            c.thumbnail((size, size), Image.LANCZOS)
            # ไล่ขอบให้จางเป็นดำ กันเห็นกรอบสี่เหลี่ยมเวลาภาพล้นช่อง
            m = Image.new('L', c.size, 0)
            e = c.width // 12
            ImageDraw.Draw(m).rectangle((e, e, c.width - e, c.height - e), fill=255)
            c = ImageChops.multiply(c, m.filter(ImageFilter.GaussianBlur(e / 2)).convert('RGB'))
            strip.paste(c, (i * size + (size - c.width) // 2, (size - c.height) // 2))
    out = OUT / kind / f'{fighter}.{"webp" if kind == "poses" else "jpg"}'
    out.parent.mkdir(parents=True, exist_ok=True)
    strip.save(out, **({'quality': 86} if kind == 'poses' else {'quality': 88}))
    print(out)


if __name__ == '__main__':
    main(*sys.argv[1:4])
