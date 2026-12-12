"""
Process a 2x2 chroma-key sprite sheet (or full-screen lightbox screenshot containing one)
into a crisp, transparent, smoothly aligned horizontal sprite strip and register it in shared/spriteSheets.json.

Usage:
  python tools_anim/process_sheet.py Fire_Stage4 path/to/shot.png --fps 4.5 --auto-crop-bg --flip 2,3
"""
import argparse
import json
from collections import deque
from pathlib import Path
from PIL import Image


def is_chroma(r: int, g: int, b: int, key_mode: str, strict: bool = False) -> bool:
    if key_mode == "green":
        return g > 110 and (g - max(r, b)) > 45
    if key_mode == "red":
        if strict:
            return r > 180 and g < 65 and b < 65 and (r - max(g, b)) > 120
        return r > 130 and (r - max(g, b)) > 55
        if key_mode == "blue":
            if strict:
                return b > 175 and r < 70 and g < 70 and (b - max(r, g)) > 110
            return b > 130 and (b - max(r, g)) > 55
    return r > 120 and b > 120 and (min(r, b) - g) > 45


def crop_to_chroma_rect(raw: Image.Image, key_mode: str = "green") -> Image.Image:
    """Find the true chroma-key rectangle (rows/cols with >=40% chroma pixels) to exclude any UI toolbars."""
    rgb = raw.convert("RGB")
    w, h = rgb.size
    px = rgb.load()

    row_counts = [0] * h
    col_counts = [0] * w
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            r, g, b = px[x, y]
            if is_chroma(r, g, b, key_mode, strict=(key_mode == "red")):
                row_counts[y] += 1
                col_counts[x] += 1

    max_row = max(row_counts) or 1
    max_col = max(col_counts) or 1
    valid_ys = [y for y, c in enumerate(row_counts) if c >= max_row * 0.4]
    valid_xs = [x for x, c in enumerate(col_counts) if c >= max_col * 0.4]

    if not valid_ys or not valid_xs:
        return raw

    inset = 6
    return raw.crop((valid_xs[0] + inset, valid_ys[0] + inset, valid_xs[-1] - inset, valid_ys[-1] - inset))


def remove_chroma_bg(img: Image.Image, key_mode: str = "green", flood_fill: bool = False) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    if flood_fill:
        # Border-connected flood-fill so interior colors (like crimson petals on a red bg) stay 100% intact!
        visited = [[False] * w for _ in range(h)]
        q = deque()

        def match(r: int, g: int, b: int) -> bool:
            return is_chroma(r, g, b, key_mode, strict=(key_mode in ("red", "blue")))

        for x in range(w):
            for y in (0, h - 1):
                r, g, b, _ = px[x, y]
                if match(r, g, b):
                    visited[y][x] = True
                    q.append((x, y))
        for y in range(h):
            for x in (0, w - 1):
                if not visited[y][x]:
                    r, g, b, _ = px[x, y]
                    if match(r, g, b):
                        visited[y][x] = True
                        q.append((x, y))

        while q:
            cx, cy = q.popleft()
            px[cx, cy] = (0, 0, 0, 0)
            for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                    r, g, b, _ = px[nx, ny]
                    if match(r, g, b):
                        visited[ny][nx] = True
                        q.append((nx, ny))

        # Also clear enclosed pure chroma-key pockets (e.g. between legs/antennae) without touching darker monster colors
        if key_mode == "red":
            for y in range(h):
                for x in range(w):
                    r, g, b, a = px[x, y]
                    if a > 0 and r > 210 and g < 40 and b < 40:
                        px[x, y] = (0, 0, 0, 0)
        elif key_mode == "blue":
            for y in range(h):
                for x in range(w):
                    r, g, b, a = px[x, y]
                    if a > 0 and b > 205 and r < 45 and g < 45:
                        px[x, y] = (0, 0, 0, 0)

        # Soft 1px edge de-spill around transparent border
        to_fix = []
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                if key_mode == "red" and r > max(g, b) + 70 and g < 85 and b < 85:
                    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                        if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] == 0:
                            to_fix.append((x, y, int(r * 0.65), g, b, int(a * 0.45)))
                            break
                elif key_mode == "blue" and b > max(r, g) + 65 and r < 85 and g < 85:
                    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                        if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] == 0:
                            to_fix.append((x, y, r, g, int(b * 0.65), int(a * 0.45)))
                            break
        for x, y, r, g, b, a in to_fix:
            px[x, y] = (r, g, b, a)
        return rgba

    # Global chroma removal (best when monster has zero chroma color & has interior cutouts like wings/legs)
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if key_mode == "green":
                diff = g - max(r, b)
                if g > 95 and diff > 32:
                    px[x, y] = (0, 0, 0, 0)
                elif g > 80 and diff > 14:
                    t = (diff - 14) / 18.0
                    new_a = int(round(a * max(0.0, 1.0 - t)))
                    new_g = min(g, max(r, b))
                    px[x, y] = (r, new_g, b, new_a)
            elif key_mode == "red":
                diff = r - max(g, b)
                if r > 120 and diff > 45:
                    px[x, y] = (0, 0, 0, 0)
                elif r > 95 and diff > 18:
                    t = (diff - 18) / 27.0
                    new_a = int(round(a * max(0.0, 1.0 - t)))
                    px[x, y] = (min(r, max(g, b)), g, b, new_a)
            elif key_mode == "blue":
                diff = b - max(r, g)
                if b > 120 and diff > 45:
                    px[x, y] = (0, 0, 0, 0)
                elif b > 95 and diff > 18:
                    t = (diff - 18) / 27.0
                    new_a = int(round(a * max(0.0, 1.0 - t)))
                    px[x, y] = (r, g, min(b, max(r, g)), new_a)
            elif key_mode == "magenta":
                diff = min(r, b) - g
                if r > 110 and b > 110 and diff > 35:
                    px[x, y] = (0, 0, 0, 0)
                elif r > 90 and b > 90 and diff > 15:
                    t = (diff - 15) / 20.0
                    new_a = int(round(a * max(0.0, 1.0 - t)))
                    px[x, y] = (min(r, g + 15), g, min(b, g + 15), new_a)

    if key_mode == "green":
        to_fix = []
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                if g > max(r, b) + 6:
                    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                        if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] < 40:
                            to_fix.append((x, y, r, min(g, max(r, b)), b, int(a * 0.75)))
                            break
        for x, y, r, g, b, a in to_fix:
            px[x, y] = (r, g, b, a)

    return rgba


def process_2x2(
    key: str,
    raw_path: Path,
    out_dir: Path,
    manifest_path: Path,
    fps: float,
    key_mode: str,
    auto_crop_bg: bool = False,
    flip_frames: set[int] | None = None,
    flood_fill: bool = False,
    quad_inset: int = 4,
    cell_w: int = 640,
    cell_h: int = 440,
):
    raw = Image.open(raw_path).convert("RGBA")
    if auto_crop_bg:
        raw = crop_to_chroma_rect(raw, key_mode)

    rw, rh = raw.size
    hw, hh = rw // 2, rh // 2
    qi = quad_inset

    quads = [
        raw.crop((qi, qi, hw - qi, hh - qi)),          # Frame 1 (TL)
        raw.crop((hw + qi, qi, rw - qi, hh - qi)),     # Frame 2 (TR)
        raw.crop((qi, hh + qi, hw - qi, rh - qi)),     # Frame 3 (BL)
        raw.crop((hw + qi, hh + qi, rw - qi, rh - qi)),# Frame 4 (BR)
    ]

    cleaned = []
    for idx, q in enumerate(quads, start=1):
        c = remove_chroma_bg(q, key_mode, flood_fill=flood_fill)
        if flip_frames and idx in flip_frames:
            c = c.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        cleaned.append(c)

    bboxes = [c.getbbox() for c in cleaned]
    valid = [b for b in bboxes if b]
    u_left = min(b[0] for b in valid)
    u_top = min(b[1] for b in valid)
    u_right = max(b[2] for b in valid)
    u_bottom = max(b[3] for b in valid)
    uw = u_right - u_left
    uh = u_bottom - u_top

    pad = 16
    scale = min((cell_w - pad * 2) / uw, (cell_h - pad * 2) / uh)
    nw = max(1, int(round(uw * scale)))
    nh = max(1, int(round(uh * scale)))

    strip = Image.new("RGBA", (cell_w * 4, cell_h), (0, 0, 0, 0))
    for i, frame in enumerate(cleaned):
        cropped = frame.crop((u_left, u_top, u_right, u_bottom))
        resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)
        dx = i * cell_w + (cell_w - nw) // 2
        dy = cell_h - pad - nh
        strip.paste(resized, (dx, dy))

    out_dir.mkdir(parents=True, exist_ok=True)
    out_file = out_dir / f"{key}.webp"
    strip.save(out_file, quality=88, alpha_quality=100, method=6)

    manifest = {}
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    manifest[key] = {
        **manifest.get(key, {}),
        "src": f"/assets/sheets/{key}.webp",
        "frames": 4,
        "fps": fps,
        "pingPong": False,
    }
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Saved {out_file} ({strip.size}) and updated {manifest_path}")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("key", help="e.g. Fire_Stage4")
    p.add_argument("raw_path", type=Path)
    p.add_argument("--fps", type=float, default=4.5)
    p.add_argument("--key-mode", choices=["green", "magenta", "red", "blue"], default="green")
    p.add_argument("--auto-crop-bg", action="store_true")
    p.add_argument("--flood-fill", action="store_true")
    p.add_argument("--flip", default="", help="Comma-separated 1-based frame numbers to flip horizontally, e.g. 2,3")
    args = p.parse_args()

    flip_set = {int(x) for x in args.flip.split(",") if x.strip().isdigit()}
    root = Path(__file__).resolve().parent.parent
    process_2x2(
        args.key,
        args.raw_path,
        root / "public" / "assets" / "sheets",
        root / "shared" / "spriteSheets.json",
        args.fps,
        args.key_mode,
        auto_crop_bg=args.auto_crop_bg,
        flip_frames=flip_set,
        flood_fill=args.flood_fill,
    )
