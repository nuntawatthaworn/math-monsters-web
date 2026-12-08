---
name: image-generator
description: Use EVERY time the user asks to generate an image, draw an illustration, make a banner, create character art, or "เจนภาพ / วาดรูป / ทำแบนเนอร์ / สร้างภาพตัวละคร / รูปประกอบ". Turns the (Thai) request into a detailed English prompt, shows it for approval, generates the image with the Gemini image API, and can crop/resize the result with Pillow.
---

# image-generator

Generates image files from a text description via `scripts/generate_image.py` (Gemini image API, key in `GEMINI_API_KEY`).

## Workflow (always in this order)

1. **Write the English prompt** from the user's Thai request. Cover all five parts:
   - **Subject**: who/what, pose, expression, key details
   - **Art style**: e.g. flat vector, cartoon, watercolor, pixel art, 3D render
   - **Lighting**: e.g. soft daylight, rim light, glowing magic
   - **Composition**: framing, camera angle, background, empty space for text if it is a banner
   - **Aspect ratio**: pick one of `1:1, 2:3, 3:2, 3:4, 4:3, 4:5, 5:4, 9:16, 16:9, 21:9` (banner → 16:9 or 21:9, character → 1:1 or 3:4)
2. **Show the prompt and the chosen aspect ratio to the user and wait for a yes** before running anything. The call uses the user's API quota.
3. **Run the script** (from the project root so `./assets/images/` lands in the project):
   ```powershell
   python .claude/skills/image-generator/scripts/generate_image.py --prompt "<English prompt>" --title "<short-english-name>" --aspect 16:9
   ```
   The file is saved as `assets/images/<title>-YYYYMMDD-HHMMSS.png`. Use `--out <folder>` for another folder (e.g. `public/assets/...`).
4. **Open or show the result**, tell the user the saved path, and offer tweaks (re-prompt, crop, resize).

## Crop / resize (Pillow)

Only when the user asks. `--crop W:H` center-crops to a ratio, `--resize WxH` scales (crop runs first). Add them to the generate command, or edit an existing file without calling the API:

```powershell
python .claude/skills/image-generator/scripts/generate_image.py --process assets/images/banner-20260101-120000.png --crop 1:1 --resize 512x512
```

The original is kept; the edited copy is saved next to it as `<name>-edit.png`.

## Rules

- Never print, log, or commit the API key. It lives in the `GEMINI_API_KEY` environment variable or in a git-ignored `.env`.
- `--dry-run` prints the request without calling the API.
- Gemini cannot render reliable Thai text inside images; put titles/captions in HTML/CSS or an editor afterwards.
- For transparent assets, ask for a flat solid chroma background (e.g. `#00FF00`) and remove it afterwards; the model outputs no real alpha.

## Setup

- Python 3.10+ and `pip install pillow` (Pillow is only needed for `--crop/--resize`; the generator itself uses only the standard library).
- Get a key at https://aistudio.google.com/apikey, then set it:
  ```powershell
  setx GEMINI_API_KEY "your-key"        # permanent, open a new terminal afterwards
  $env:GEMINI_API_KEY = "your-key"      # this terminal only
  ```
  or add `GEMINI_API_KEY=your-key` to the project's `.env` (already git-ignored).
- To use it in every project, copy this folder to `~/.claude/skills/image-generator/`.
