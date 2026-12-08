"""Generate an image with the Gemini image API, save it, and optionally crop/resize it with Pillow.

Needs GEMINI_API_KEY (environment variable, or a line in a .env file in the current folder or a parent).
Uses only the standard library plus Pillow (only when --crop/--resize is used).

Examples:
  python generate_image.py --prompt "A cute red dragon mascot, flat vector, white background" --title dragon --aspect 1:1
  python generate_image.py --prompt "..." --title banner --aspect 16:9 --resize 1280x720
  python generate_image.py --process assets/images/banner.png --crop 1:1 --resize 512x512   # no API call
  python generate_image.py --prompt "..." --dry-run                                         # show request only
"""
import argparse
import base64
import json
import os
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

DEFAULT_MODEL = "gemini-2.5-flash-image"
ASPECTS = ["1:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9"]


def load_dotenv():
    for folder in [Path.cwd(), *Path.cwd().parents]:
        env_file = folder / ".env"
        if env_file.is_file():
            for line in env_file.read_text(encoding="utf-8").splitlines():
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    os.environ.setdefault(k.strip(), v.strip().strip("\"'"))
            return


def generate(prompt: str, aspect: str, model: str, api_key: str) -> bytes:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": aspect}},
    }
    req = urllib.request.Request(
        url, data=json.dumps(payload).encode("utf-8"), method="POST",
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},  # header, so the key never lands in a URL/log
    )
    try:
        with urllib.request.urlopen(req, timeout=180) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        sys.exit(f"API error {err.code}: {err.read().decode('utf-8', 'replace')[:400]}")
    for cand in data.get("candidates", []):
        for part in cand.get("content", {}).get("parts", []):
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                return base64.b64decode(inline["data"])
    sys.exit(f"No image returned (blocked or text-only reply): {str(data)[:400]}")


def process(path: Path, crop: str | None, resize: str | None) -> Path:
    from PIL import Image  # imported lazily: only needed for --crop/--resize

    img = Image.open(path)
    if crop:
        cw, ch = (float(n) for n in crop.split(":"))
        w, h = img.size
        nw, nh = (w, round(w * ch / cw)) if w * ch <= h * cw else (round(h * cw / ch), h)
        left, top = (w - nw) // 2, (h - nh) // 2
        img = img.crop((left, top, left + nw, top + nh))
    if resize:
        rw, rh = (int(n) for n in resize.lower().split("x"))
        img = img.resize((rw, rh), Image.LANCZOS)
    out = path.with_name(f"{path.stem}-edit{path.suffix}")
    img.save(out)
    return out


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--prompt", help="English prompt (Subject, Style, Lighting, Composition)")
    p.add_argument("--title", default="image", help="short name used in the file name")
    p.add_argument("--aspect", default="1:1", choices=ASPECTS)
    p.add_argument("--model", default=DEFAULT_MODEL)
    p.add_argument("--out", default="assets/images", help="output folder (default ./assets/images)")
    p.add_argument("--crop", metavar="W:H", help="center-crop to this ratio, e.g. 1:1")
    p.add_argument("--resize", metavar="WxH", help="resize after crop, e.g. 512x512")
    p.add_argument("--process", metavar="FILE", help="only crop/resize this existing image (no API call)")
    p.add_argument("--dry-run", action="store_true", help="print the request and exit")
    args = p.parse_args()

    if args.process:
        print(process(Path(args.process), args.crop, args.resize))
        return
    if not args.prompt:
        p.error("--prompt is required (or use --process FILE)")
    if args.dry_run:
        print(f"model={args.model} aspect={args.aspect}\n{args.prompt}")
        return

    load_dotenv()
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        sys.exit("Missing GEMINI_API_KEY. Set it as an environment variable or in .env (see SKILL.md).")

    image = generate(args.prompt, args.aspect, args.model, api_key)
    slug = re.sub(r"[^a-z0-9]+", "-", args.title.lower()).strip("-") or "image"
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    path = out_dir / f"{slug}-{datetime.now():%Y%m%d-%H%M%S}.png"
    path.write_bytes(image)
    print(path)
    if args.crop or args.resize:
        print(process(path, args.crop, args.resize))


if __name__ == "__main__":
    main()
