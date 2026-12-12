"""Pack one generated transparent 4 x 4 dragon atlas into game sprites.

Rows are evolution stages; columns are distinct animation frames. The first
stage uses the portrait only. Requires Pillow and NumPy.

    python tools_anim/pack_dragon_atlas.py Cinderwing path/to/atlas.png
"""

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "public" / "assets"
DRAGON_DATA = ROOT / "shared" / "dragons.json"
CORE_ALPHA = 128
PADDING = 5


def cuts(projection):
    """Find the low-alpha gutters near the expected quarter boundaries."""
    size = len(projection)
    coverage = np.convolve(projection, np.ones(5) / 5, mode="same")
    boundaries = [0]
    for quarter in range(1, 4):
        center = size * quarter // 4
        limit = round(size * 0.07)
        points = np.arange(center - limit, center + limit + 1)
        score = coverage[points] + abs(points - center) * 0.035
        boundaries.append(int(points[score.argmin()]))
    return [*boundaries, size]


def clean_cell(cell):
    alpha = cell.getchannel("A")
    core = alpha.point(lambda value: 255 if value >= CORE_ALPHA else 0)
    if not core.getbbox():
        raise ValueError("Atlas cell has no opaque silhouette")
    # Keep the original alpha along the silhouette. Discard faint detached
    # background haze beyond the edge of the character.
    nearby = np.asarray(core.filter(ImageFilter.MaxFilter(13))) > 0
    cleaned = np.where(nearby, np.asarray(alpha), 0).astype(np.uint8)
    pixels = np.array(cell)
    pixels[cleaned == 0] = 0
    pixels[:, :, 3] = cleaned
    return Image.fromarray(pixels)


def frame_anchor(frame):
    """Use the lower torso and grounded silhouette to stabilize the loop."""
    y, x = np.nonzero(np.asarray(frame.getchannel("A")) >= CORE_ALPHA)
    ground = np.quantile(y, 0.993)
    body_x = x[(y >= np.quantile(y, 0.60)) & (y <= np.quantile(y, 0.91))]
    return round(float(np.median(body_x))), round(float(ground))


def pack_row(frames):
    anchors = [frame_anchor(frame) for frame in frames]
    ref_x, ref_y = anchors[0]
    offsets = [
        (int(np.clip(ref_x - x, -18, 18)), int(np.clip(ref_y - y, -18, 18)))
        for x, y in anchors
    ]
    # Crop to one common bounding box after alignment, keeping the same origin
    # and scale in every frame, including during a wing or tail movement.
    boxes = [frame.getbbox() for frame in frames]
    placed = [(l + x, t + y, r + x, b + y) for (l, t, r, b), (x, y) in zip(boxes, offsets)]
    left = min(box[0] for box in placed) - PADDING
    top = min(box[1] for box in placed) - PADDING
    width = max(box[2] for box in placed) + PADDING - left
    height = max(box[3] for box in placed) + PADDING - top
    output = []
    for frame, (x, y) in zip(frames, offsets):
        tile = Image.new("RGBA", (width, height))
        tile.paste(frame, (x - left, y - top))
        output.append(tile)
    return output


def slice_atlas(atlas, row_cuts=None):
    if atlas.mode != "RGBA":
        raise ValueError("Expected an RGBA atlas with a transparent background")
    alpha = np.asarray(atlas.getchannel("A")) >= CORE_ALPHA
    if alpha.mean() > 0.7:
        raise ValueError("Background is insufficiently transparent")
    rows = [0, *row_cuts, atlas.height] if row_cuts else cuts(alpha.sum(axis=1))
    for stage, (top, bottom) in enumerate(zip(rows, rows[1:]), 1):
        cols = cuts(alpha[top:bottom].sum(axis=0))
        frames = []
        for index, (left, right) in enumerate(zip(cols, cols[1:]), 1):
            cell_alpha = alpha[top:bottom, left:right]
            border_pixels = [
                cell_alpha[0, :].sum(), cell_alpha[-1, :].sum(),
                cell_alpha[:, 0].sum(), cell_alpha[:, -1].sum(),
            ]
            if max(border_pixels) > 3:
                raise ValueError(f"Stage {stage}, cell {index} touches a gutter or canvas edge")
            cell = atlas.crop((left, top, right, bottom))
            frames.append(clean_cell(cell))
        yield stage, pack_row(frames[:1] if stage == 1 else frames)


def write_sprites(dragon, sprites, flip_stages=()):
    for stage, frames in sprites:
        if stage in flip_stages:
            frames = [frame.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for frame in frames]
        key = f"{dragon}_Stage{stage}"
        frames[0].save(ASSETS / "monsters" / f"{key}.webp", quality=88, alpha_quality=100, method=6)
        if stage == 1:
            continue
        width, height = frames[0].size
        sheet = Image.new("RGBA", (width * 4, height))
        for index, frame in enumerate(frames):
            sheet.paste(frame, (index * width, 0))
        sheet.save(ASSETS / "sheets" / f"{key}.webp", quality=88, alpha_quality=100, method=6)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dragon", choices=json.loads(DRAGON_DATA.read_text(encoding="utf-8")))
    parser.add_argument("atlas", type=Path)
    parser.add_argument("--check", action="store_true", help="validate without overwriting any game assets")
    parser.add_argument("--rows", nargs=3, type=int, help="override the three horizontal gutter positions")
    parser.add_argument("--flip-stages", nargs="+", default=[], type=int, choices=range(1, 5),
                        help="mirror left-facing stages to the game's default right-facing pose")
    args = parser.parse_args()

    with Image.open(args.atlas) as atlas:
        sprites = list(slice_atlas(atlas, args.rows))
    if not args.check:
        write_sprites(args.dragon, sprites, args.flip_stages)


if __name__ == "__main__":
    main()
