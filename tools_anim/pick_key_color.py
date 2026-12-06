"""
Analyze a reference monster PNG's actual pixel colors to pick the safest chroma-key background color
(green #00FF00, blue #0000FF, or red #FF0000) with zero clash against the monster's palette!
"""
import sys
from pathlib import Path
from PIL import Image


def best_key_color(img_path: Path) -> str:
    im = Image.open(img_path).convert("RGBA")
    im.thumbnail((160, 160))
    green_risk = 0
    blue_risk = 0
    red_risk = 0

    for r, g, b, a in im.getdata():
        if a < 40:
            continue
        # Catch both bright green AND mossy/olive green (g > b + 20 and g >= r - 10)
        if (g - max(r, b) > 12 and g > 70) or (g > b + 28 and g > 85 and g >= r - 12):
            green_risk += 1
        if b - max(r, g) > 22 and b > 80:
            blue_risk += 1
        if r - max(g, b) > 25 and r > 90:
            red_risk += 1

    # Prefer green if safe (best chroma separation), otherwise pick minimum risk between blue and red
    if green_risk < 15:
        return "green"
    if blue_risk <= red_risk:
        return "blue"
    return "red"


if __name__ == "__main__":
    p = Path(sys.argv[1])
    print(best_key_color(p))
