"""
Watch tools_anim/inbox/ for raw 2x2 sprite sheets named <Monster>_Stage<2|3|4>.(png|jpg|jpeg|webp)
Automatically chroma-keys, aligns into 4-frame horizontal strip, registers in shared/spriteSheets.json,
and moves the raw file into tools_anim/done/.

Usage:
  python tools_anim/watch_inbox.py --once
  python tools_anim/watch_inbox.py --build   (watch continuously and rebuild on changes)
"""
import argparse
import json
import re
import shutil
import subprocess
import time
from pathlib import Path

from process_sheet import process_2x2

KEY_RE = re.compile(r"^([A-Za-z0-9]+_Stage[234])(?:_.*)?\.(png|jpg|jpeg|jfif|webp)$", re.IGNORECASE)


def load_specs(root: Path) -> dict:
    p = root / "tools_anim" / "animation_specs.json"
    if p.exists():
        return json.loads(p.read_text(encoding="utf-8"))
    return {}


def process_inbox_once(root: Path, run_build: bool = False) -> int:
    inbox = root / "tools_anim" / "inbox"
    done = root / "tools_anim" / "done"
    inbox.mkdir(parents=True, exist_ok=True)
    done.mkdir(parents=True, exist_ok=True)

    specs = load_specs(root)
    count = 0

    for f in sorted(inbox.iterdir()):
        if not f.is_file():
            continue
        m = KEY_RE.match(f.name)
        if not m:
            print(f"[skip] Unrecognized filename (expected <Monster>_Stage<2-4>.png/jpg): {f.name}")
            continue

        key = m.group(1)
        spec = specs.get(key, {})
        fps = float(spec.get("fps", 4.5))
        key_mode = spec.get("keyMode", "green")

        print(f"[process] {f.name} -> {key} (fps={fps}, key={key_mode})")
        process_2x2(
            key,
            f,
            root / "public" / "assets" / "sheets",
            root / "shared" / "spriteSheets.json",
            fps=fps,
            key_mode=key_mode,
        )
        shutil.move(str(f), str(done / f.name))
        count += 1

    if count > 0 and run_build:
        print("[build] Running npm run build...")
        subprocess.run("npm run build", cwd=str(root), shell=True, check=False)

    return count


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--once", action="store_true", help="Process current inbox and exit")
    parser.add_argument("--build", action="store_true", help="Run npm run build after processing")
    args = parser.parse_args()

    root = Path(__file__).resolve().parent.parent
    if args.once:
        n = process_inbox_once(root, run_build=args.build)
        print(f"Processed {n} file(s).")
    else:
        print(f"Watching {root / 'tools_anim' / 'inbox'} ... (Ctrl+C to stop)")
        while True:
            process_inbox_once(root, run_build=args.build)
            time.sleep(2.0)
