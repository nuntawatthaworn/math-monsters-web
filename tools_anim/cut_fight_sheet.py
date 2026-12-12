"""ตัดชีต 2x2 จาก Gemini เป็นแถบ 4 ช่องของเกมต่อสู้

python tools_anim/cut_fight_sheet.py poses <id> <raw>          # พื้นเขียว/ม่วง -> poses/<id>.webp (idle, attack, skill, hurt)
python tools_anim/cut_fight_sheet.py idle <id> <raw>           # พื้นเขียว/ม่วง -> idle/<id>.webp (4 loop frames)
python tools_anim/cut_fight_sheet.py fx <id> <raw>             # พื้นดำ -> fx/<id>.jpg (basic, skill, ultimate, impact)
python tools_anim/cut_fight_sheet.py --self-test               # ตรวจการจัดแนว idle ด้วยภาพสังเคราะห์
"""
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).parent))
from process_sheet import remove_chroma_bg  # noqa: E402

OUT = Path(__file__).parent.parent / 'public' / 'assets' / 'fighters'
CELL = {'poses': 640, 'idle': 640, 'fx': 512}


def quadrants(im):
    w, h = im.width // 2, im.height // 2
    inset = max(4, w // 100)  # กันเส้นแบ่งช่องที่ Gemini ชอบวาด
    return [im.crop((x * w + inset, y * h + inset, (x + 1) * w - inset, (y + 1) * h - inset)) for y in (0, 1) for x in (0, 1)]


def gap_quadrants(im):
    """แบ่ง 2x2 ตรงแถว/คอลัมน์ที่ว่างที่สุดใกล้กึ่งกลาง ไม่เฉือนเท้าหรือเอฟเฟกต์ที่ล้นครึ่ง"""
    alpha = key_out(im).getchannel('A').point(lambda a: 255 if a > 20 else 0)
    w, h = im.size

    def gap(length, line):
        return min(range(length * 2 // 5, length * 3 // 5), key=lambda v: (line(v).histogram()[255], abs(v - length // 2)))

    x = gap(w, lambda v: alpha.crop((v, 0, v + 1, h)))
    y = gap(h, lambda v: alpha.crop((0, v, w, v + 1)))
    return [im.crop(box) for box in ((0, 0, x, y), (x, 0, w, y), (0, y, x, h), (x, y, w, h))]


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


def foot_center(im, bounds):
    left, top, right, bottom = bounds
    band_height = max(1, round((bottom - top) * 0.12))
    feet = bbox(im.crop((left, bottom - band_height, right, bottom)))
    return left + (feet[0] + feet[2]) / 2


def idle_strip(cells, reference):
    ref_bounds = bbox(reference)
    if ref_bounds is None:
        raise ValueError('The reference idle pose is empty')
    size = reference.width
    foot_x = foot_center(reference, ref_bounds)
    bottom = ref_bounds[3]
    frames = []
    for i, cell in enumerate(cells):
        frame = key_out(cell)
        bounds = bbox(frame)
        if bounds is None:
            raise ValueError(f'Idle frame {i + 1} is empty after chroma keying')
        frames.append(frame.crop(bounds))

    scale = (bottom - ref_bounds[1]) / frames[0].height
    # With the feet fixed, left, right and top each have a different amount of room.
    for frame in frames:
        center = foot_center(frame, (0, 0, frame.width, frame.height))
        scale = min(scale, foot_x / center, (size - foot_x) / (frame.width - center), bottom / frame.height)

    # Recheck the rasterized foot bands: rounding and resampling can shift the anchor.
    scale_step = 1 / max(max(frame.size) for frame in frames)
    while scale > 0:
        placed = []
        for frame in frames:
            resized = frame.resize(tuple(max(1, round(length * scale)) for length in frame.size), Image.LANCZOS)
            bounds = bbox(resized)
            if bounds is None:
                raise ValueError('An idle frame disappeared while scaling to fit the reference feet')
            x = round(foot_x - foot_center(resized, bounds)) + bounds[0]
            cropped = resized.crop(bounds)
            y = bottom - cropped.height
            if x < 0 or x + cropped.width > size or y < 0:
                break
            placed.append((cropped, x, y))
        if len(placed) == len(frames):
            strip = Image.new('RGBA', (size * 4, size))
            for i, (frame, x, y) in enumerate(placed):
                strip.paste(frame, (i * size + x, y))
            return strip
        scale -= scale_step
    raise ValueError('The idle frames cannot fit at the reference foot position')


def check_idle():
    size = 160
    reference = Image.new('RGBA', (size, size))
    draw = ImageDraw.Draw(reference)
    draw.rectangle((40, 40, 79, 109), fill='white')
    draw.rectangle((52, 110, 67, 119), fill='white')

    raw = Image.new('RGB', (240, 240), '#00ff00')
    draw = ImageDraw.Draw(raw)
    for i, top in enumerate((20, 24, 20, 20)):
        x, y = i % 2 * 120, i // 2 * 120
        if i % 2:
            draw.rectangle((x, y, x + 119, y + 119), fill='#ff00ff')
        draw.rectangle((x + 18, y + top, x + 37, y + 51), fill='white')
        draw.rectangle((x + 24, y + 52, x + 31, y + 59), fill='white')

    for case in ('fits', 'wide', 'tall'):
        sheet = raw.crop((0, 0, raw.width, raw.height))
        draw = ImageDraw.Draw(sheet)
        if case == 'wide':
            draw.rectangle((158, 145, 232, 155), fill='white')
        elif case == 'tall':
            draw.rectangle((138, 172, 157, 205), fill='white')
            draw.rectangle((144, 206, 151, 219), fill='white')
        strip = idle_strip(quadrants(sheet), reference)
        assert strip.mode == 'RGBA' and strip.size == (size * 4, size)
        bounds = []
        for i in range(4):
            frame = strip.crop((size * i, 0, size * (i + 1), size))
            box = bbox(frame)
            assert box is not None and box[3] == 120
            assert abs(foot_center(frame, box) - 60) <= 0.5
            bounds.append(box)
        heights = [box[3] - box[1] for box in bounds]
        if case == 'wide':
            assert 0 < heights[1] < heights[0] < 80
            assert heights[0] == heights[2] == heights[3]
            assert abs(heights[1] - heights[0] * 36 / 40) <= 1
            assert size - 2 <= bounds[3][2] <= size
        elif case == 'tall':
            assert heights == [60, 54, 60, 120]
        else:
            assert heights == [80, 72, 80, 80]
    print('Idle sheet self-test passed')


def main(kind, fighter, raw):
    size = CELL[kind]
    with Image.open(raw) as source:
        cells = gap_quadrants(source) if kind == 'idle' else quadrants(source)
    if kind == 'idle':
        with Image.open(OUT / 'poses' / f'{fighter}.webp') as poses:
            pose = poses.crop((0, 0, size, size)).convert('RGBA')
        # ช่อง idle 800x800 = ช่องท่า 640 + ขอบข้าง 80 และขอบบน 160 ให้ปีก/เปลวไฟล้นได้โดยตัวไม่หด
        reference = Image.new('RGBA', (800, 800))
        reference.paste(pose, (80, 160))
        strip = idle_strip(cells, reference)
    elif kind == 'poses':
        strip = Image.new('RGBA', (size * 4, size))
        cut = [key_out(c) for c in cells]
        cut = [c.crop(bbox(c)) for c in cut]
        # สเกลเดียวกันทั้ง 4 ท่า ตัวจะไม่ยืดหดตอนสลับเฟรม
        k = min(min(size / c.width, size / c.height) for c in cut)
        for i, c in enumerate(cut):
            c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
            strip.paste(c, (i * size + (size - c.width) // 2, size - c.height))
    else:
        strip = Image.new('RGB', (size * 4, size))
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
    out = OUT / kind / f'{fighter}.{"jpg" if kind == "fx" else "webp"}'
    out.parent.mkdir(parents=True, exist_ok=True)
    strip.save(out, quality=88 if kind == 'fx' else 86)
    print(out)


if __name__ == '__main__':
    if sys.argv[1:] == ['--self-test']:
        check_idle()
    else:
        main(*sys.argv[1:4])
