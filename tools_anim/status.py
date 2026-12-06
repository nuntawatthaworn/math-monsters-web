"""Show animation progress across all 40 monsters x Stages 2-4 (120 sheets)."""
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
profiles = json.loads((root / "shared" / "anim_profiles.json").read_text(encoding="utf-8"))
sheets_path = root / "shared" / "spriteSheets.json"
sheets = json.loads(sheets_path.read_text(encoding="utf-8")) if sheets_path.exists() else {}
specs_path = root / "tools_anim" / "animation_specs.json"
specs = json.loads(specs_path.read_text(encoding="utf-8")) if specs_path.exists() else {}

monsters = sorted(profiles.keys())
total = len(monsters) * 3
done = 0
spec_ready = 0

print(f"=== Math Monsters Sprite Sheet Status ({len(monsters)} monsters x Stages 2-4 = {total} sheets) ===")
for m in monsters:
    row = []
    for st in (2, 3, 4):
        key = f"{m}_Stage{st}"
        if key in sheets:
            done += 1
            spec_ready += 1 if key in specs else 0
            row.append(f"S{st}:DONE")
        elif key in specs:
            spec_ready += 1
            row.append(f"S{st}:SPEC")
        else:
            row.append(f"S{st}:----")
    print(f"  {m:<12}  {'  '.join(row)}")

print(f"\nCompleted Sheets: {done}/{total} | Specs Authored: {spec_ready}/{total}")
