"""เอลฟ์นักล่าปีศาจ: ตัวจากชีตเดิม + ยันต์ไฟที่ Gemini วาดแยก วางให้ลอยวนรอบตัว 4 เฟรม
python tools_anim/orbit_talismans.py   # ตัดชีตใหม่จาก idle_raw แล้วประกอบ รันซ้ำได้"""
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).parent))
import cut_fight_sheet as cut  # noqa: E402

RAW = Path(__file__).parent / 'idle_raw'
P = cut.OUT / 'idle' / 'demon-hunter.webp'
HEIGHT = 130  # ความสูงยันต์รวมเปลวไฟ (px ในช่อง 800)


def body_only(cell):
    """ชิ้นใหญ่สุดคือตัว ยันต์เดิมที่ลอยแยกอยู่ถูกลบ"""
    a = np.array(cell)
    lab, n = ndimage.label(a[..., 3] > 20, structure=np.ones((3, 3)))
    sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    a[lab != 1 + int(np.argmax(sizes))] = 0
    old = a[395:500, 180:280]  # ลบออร่าเหลืองของยันต์ใบเดิมที่ติดชายเสื้อ
    old[(old[..., 0] > 170) & (old[..., 1] > 140) & (old[..., 2] < 110)] = 0
    return Image.fromarray(a)


cut.main('idle', 'demon-hunter', RAW / 'demon-hunter.png')
sheet = Image.open(P).convert('RGBA')
frames = [sheet.crop((i * 800, 0, i * 800 + 800, 800)) for i in range(4)]
sprites = []
for q in cut.gap_quadrants(Image.open(RAW / 'demon-hunter-talismans.png')):
    s = cut.key_out(q)
    s = s.crop(cut.bbox(s))
    sprites.append(s.resize((round(s.width * HEIGHT / s.height), HEIGHT), Image.LANCZOS))

CX, CY, RX, RY = 385, 470, 330, 215
out = Image.new('RGBA', (3200, 800))
for k in range(4):
    body = body_only(frames[1 + k % 2])  # เฟรม 2,3 สลับกัน ตัวตรงกันพอดี
    back, front = [], []
    for j in range(6):
        s = sprites[(j + k) % 4]  # เปลี่ยนรูปเปลวทุกเฟรมให้ไฟพลิ้ว
        t = math.radians(j * 60 + k * 15)
        if math.sin(t) <= 0:  # ใบที่อ้อมหลังตัวเล็กลงให้มีมิติ
            s = s.resize((round(s.width * 0.8), round(s.height * 0.8)), Image.LANCZOS)
        x = CX + RX * math.cos(t) - s.width / 2
        y = CY + RY * math.sin(t) - s.height / 2 + 14 * math.sin(math.radians(k * 90 + j * 120))
        xy = (min(max(round(x), 4), 796 - s.width), round(y))
        (front if math.sin(t) > 0 else back).append((s, xy))
    cell = Image.new('RGBA', (800, 800))
    for s, xy in back:
        cell.alpha_composite(s, xy)
    cell.alpha_composite(body)
    # ทับยันต์ใบเดิมที่ติดบนชายเสื้อ (ออร่าเก่าเป็นก้อนเหลือง)
    patch = sprites[k % 4].rotate(30, Image.BICUBIC, expand=True)
    cell.alpha_composite(patch, (229 - patch.width // 2, 443 - patch.height // 2))
    for s, xy in front:
        cell.alpha_composite(s, xy)
    out.paste(cell, (k * 800, 0))
out.save(P, quality=95)
