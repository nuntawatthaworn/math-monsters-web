"""
Generate 4-frame 2x2 sprite sheets automatically via Gemini API or OpenAI Images API,
using bespoke specs from tools_anim/animation_specs.json, then auto-process into the game.

Setup:
  Put GEMINI_API_KEY=... or OPENAI_API_KEY=... in c:\Project\MathMonstersWeb\.env

Usage:
  python tools_anim/gen_sheet_api.py Embercoil_Stage3 --provider gemini
  python tools_anim/gen_sheet_api.py Embercoil_Stage3 --provider openai
  python tools_anim/gen_sheet_api.py --next 5 --provider gemini
"""
import argparse
import base64
import json
import os
import urllib.request
from pathlib import Path

from process_sheet import process_2x2


def load_dotenv(root: Path):
    env_file = root / ".env"
    if not env_file.exists():
        return
    for line in env_file.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def build_prompt(key: str, spec: dict) -> str:
    bg_hex = "#FF00FF" if spec.get("keyMode") == "magenta" else "#00FF00"
    bg_name = "SOLID BRIGHT MAGENTA (#FF00FF)" if spec.get("keyMode") == "magenta" else "SOLID BRIGHT GREEN (#00FF00)"
    frames = spec.get("frames", [])
    frame_lines = "\n".join(
        f"- {pos} (Frame {i+1}): {desc}"
        for i, (pos, desc) in enumerate(zip(["Top-Left", "Top-Right", "Bottom-Left", "Bottom-Right"], frames))
    )
    return (
        f"Edit/generate a 2D game animation sprite sheet for {key} based strictly on the attached reference monster image.\n\n"
        "CRITICAL REQUIREMENTS:\n"
        "- Preserve the EXACT character design, art style, colors, linework, and proportions of the reference image.\n"
        f"- Output a single 16:9 image arranged as a clean 2x2 grid (4 equal quadrants, 2 columns x 2 rows) on a COMPLETELY FLAT, UNIFORM {bg_name} CHROMA-KEY BACKGROUND ({bg_hex}).\n"
        "- NO grid lines, NO borders, NO frames, NO text, NO shadows on the chroma-key background.\n"
        "- Keep the monster centered in each quadrant with generous margin so nothing is clipped.\n"
        "- Keep consistent body size and anchor position across all 4 frames.\n\n"
        f"ANIMATION SEQUENCE ({spec.get('theme', 'living idle + signature action loop')}):\n"
        f"{frame_lines}\n"
    )


def generate_via_gemini(ref_path: Path, prompt: str, out_raw: Path):
    api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if not api_key:
        raise RuntimeError("Missing GEMINI_API_KEY in .env or environment")

    b64_img = base64.b64encode(ref_path.read_bytes()).decode("ascii")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key={api_key}"
    payload = {
        "contents": [
            {
                "parts": [
                    {"inline_data": {"mime_type": "image/webp", "data": b64_img}},
                    {"text": prompt},
                ]
            }
        ],
        "generationConfig": {"responseModalities": ["IMAGE"]},
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    for cand in data.get("candidates", []):
        for part in cand.get("content", {}).get("parts", []):
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                out_raw.parent.mkdir(parents=True, exist_ok=True)
                out_raw.write_bytes(base64.b64decode(inline["data"]))
                return
    raise RuntimeError(f"No image returned from Gemini API: {str(data)[:400]}")


def generate_via_openai(ref_path: Path, prompt: str, out_raw: Path):
    api_key = os.environ.get("OPENAI_API_KEY")
    if not api_key:
        raise RuntimeError("Missing OPENAI_API_KEY in .env or environment")
    try:
        from openai import OpenAI
    except ImportError as exc:
        raise RuntimeError("Install openai package first: pip install openai") from exc

    client = OpenAI(api_key=api_key)
    with ref_path.open("rb") as f:
        res = client.images.edit(
            model="gpt-image-1",
            image=f,
            prompt=prompt,
            size="1536x1024",
        )
    b64 = res.data[0].b64_json
    out_raw.parent.mkdir(parents=True, exist_ok=True)
    out_raw.write_bytes(base64.b64decode(b64))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("keys", nargs="*", help="e.g. Embercoil_Stage3 Fire_Stage4")
    parser.add_argument("--next", type=int, default=0, help="Auto-pick N pending keys from animation_specs.json")
    parser.add_argument("--provider", choices=["gemini", "openai"], default="gemini")
    parser.add_argument("--dry-run", action="store_true", help="Print prompt only without calling API")
    args = parser.parse_args()

    root = Path(__file__).resolve().parent.parent
    load_dotenv(root)

    specs = json.loads((root / "tools_anim" / "animation_specs.json").read_text(encoding="utf-8"))
    manifest_path = root / "shared" / "spriteSheets.json"
    done_keys = set(json.loads(manifest_path.read_text(encoding="utf-8")).keys()) if manifest_path.exists() else set()

    targets = list(args.keys)
    if args.next > 0:
        for k in specs.keys():
            if k not in done_keys and k not in targets:
                targets.append(k)
                if len(targets) >= args.next:
                    break

    if not targets:
        print("No target keys specified. Use e.g. `python tools_anim/gen_sheet_api.py Embercoil_Stage3 --dry-run`")
        return

    for key in targets:
        spec = specs.get(key)
        if not spec:
            print(f"[warn] No spec found for {key}")
            continue
        ref = root / "public" / "assets" / "monsters" / spec.get("reference", f"{key}.webp")
        if not ref.exists():
            print(f"[warn] Missing reference image: {ref}")
            continue

        prompt = build_prompt(key, spec)
        if args.dry_run:
            print(f"=== {key} ({spec.get('keyMode', 'green')}) ===\n{prompt}")
            continue

        raw_out = root / "tools_anim" / "done" / f"{key}_raw.png"
        print(f"[{args.provider}] Generating {key}...")
        if args.provider == "gemini":
            generate_via_gemini(ref, prompt, raw_out)
        else:
            generate_via_openai(ref, prompt, raw_out)

        process_2x2(
            key,
            raw_out,
            root / "public" / "assets" / "sheets",
            manifest_path,
            fps=float(spec.get("fps", 4.5)),
            key_mode=spec.get("keyMode", "green"),
        )


if __name__ == "__main__":
    main()
