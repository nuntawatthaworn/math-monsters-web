"""Draw the original elemental dragon sprites and register their four-frame strips.

Run from any directory with Pillow and resvg-py installed:
    python tools_anim/draw_dragons.py
"""

import io
import json
from pathlib import Path

import resvg_py
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SHARED = ROOT / "shared"
ASSETS = ROOT / "public" / "assets"
OUTLINE = "#24233c"
SIZE = (416, 352)

# Heraldic shapes repeated in the horns, body scales, and tail fin.
CRESTS = {
    "fire": "M0 30 C-16 22 -11 12 -4 7 Q-4 16 0 13 Q9 7 7 -3 C23 9 19 24 0 30Z",
    "water": "M0 31 C-17 27 -14 13 1 -3 C0 10 18 14 13 25 Q9 32 0 31Z",
    "nature": "M0 30 C-17 23 -12 6 15 -3 C18 17 11 28 0 30Z",
    "thunder": "M-4 0 L14 -2 L5 11 L15 10 L-7 32 L-1 18 L-11 19Z",
    "ice": "M0 31 L-10 18 L-6 6 L5 -3 L14 11 L12 24Z",
    "earth": "M-2 31 L-13 20 L-7 4 L9 1 L17 13 L12 26Z",
    "wind": "M0 30 C-14 30 -15 19 -5 11 Q1 8 5 0 Q12 7 4 14 Q19 6 19 -2 C30 16 11 29 0 30Z",
    "light": "M0 32 Q-3 19 -15 16 Q-2 13 4 -4 Q8 11 19 15 Q5 20 0 32Z",
    "dark": "M-7 0 C-2 19 13 19 19 7 C21 22 11 31 -1 29 C-14 27 -17 12 -7 0Z",
}

POSES = [
    (-8, 1, 0, 0),
    (-27, -7, 5, 2),
    (19, 9, 10, 0),
    (8, 4, 3, 1),
]


def read_json(file):
    return json.loads(file.read_text(encoding="utf-8"))


def save_json(file, data):
    indent = 1 if file.name == "anim_profiles.json" else 2
    file.write_text(json.dumps(data, indent=indent, ensure_ascii=False) + "\n", encoding="utf-8")


def path(d, fill, stroke=OUTLINE, width=2.8, attrs=""):
    return (
        f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{width}" '
        f'stroke-linecap="round" stroke-linejoin="round" {attrs}/>'
    )


def oval(cx, cy, rx, ry, fill, attrs=""):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" {attrs}/>'


def group(transform, content):
    return f'<g transform="{transform}">{content}</g>'


def gradient(id_, first, middle, last, x=36, y=100):
    return (
        f'<linearGradient id="{id_}" x2="{x}%" y2="{y}%"><stop stop-color="{first}"/>'
        f'<stop offset=".48" stop-color="{middle}"/><stop offset="1" stop-color="{last}"/></linearGradient>'
    )


def crest(element, x, y, scale=1, angle=0):
    return group(
        f"translate({x} {y}) rotate({angle}) scale({scale})",
        path(CRESTS[element], "url(#gem)", width=2.3)
        + path("M-3 20 Q1 14 5 9", "none", "#fff9de", 1.8, 'opacity=".78"'),
    )


def eye(x, y, adult):
    shape = (
        "M-12 1 Q-9 -8 13 -6 Q11 5 0 7 Q-8 7 -12 1Z"
        if adult else "M-12 1 Q-10 -10 4 -9 Q12 -8 13 0 Q7 9 -4 8 Q-10 6 -12 1Z"
    )
    return group(
        f"translate({x} {y})",
        path(shape, "#fff7d6", width=2.4)
        + oval(4, 0, 5.3, 7.5, "url(#gem)")
        + oval(5, 0, 1.8 if adult else 3.5, 6.5, OUTLINE)
        + oval(2, -3, 2.2, 2, "#fff"),
    )


def hatchling(element, body):
    horn = {"winged": -26, "serpent": 8, "drake": 36}[body]
    silhouette = {
        "winged": path("M121 152 Q87 138 83 99 Q101 103 114 119 Q123 110 129 108 L137 151Z", "url(#wing)"),
        "serpent": path("M104 163 C84 179 55 168 58 153 Q62 143 79 144 Q59 154 80 157 L112 144Z", "url(#skin)"),
        "drake": path("M103 170 L131 176 L129 193 Q113 202 100 193Z M174 176 L202 172 L205 192 Q193 200 176 193Z", "url(#shade)"),
    }[body]
    details = {
        "winged": path("M116 147 Q87 125 94 114 Q104 120 115 121 L123 113 Q128 130 116 147Z", "url(#wing)", width=2),
        "serpent": path("M146 143 Q125 146 116 158 M195 144 Q218 145 228 155", "none", "url(#gem)", 2.8),
        "drake": crest(element, 136, 102, .76, 155) + crest(element, 207, 105, .77, 210),
    }[body]
    return (
        crest(element, 143, 88, .9, 170 + horn)
        + crest(element, 172, 89, .84, 193 + horn)
        + silhouette
        + path("M108 146 C91 152 72 145 72 125 Q65 126 65 139 Q57 157 79 170 L116 175Z", "url(#skin)")
        + crest(element, 67, 125, .65, -57)
        + path("M94 145 C93 120 108 91 137 87 C161 74 195 85 209 112 Q218 127 224 139 "
               "C244 179 207 193 169 190 Q149 194 129 188 Q88 185 94 145Z", "url(#skin)")
        + path("M113 160 Q135 146 165 150 Q190 153 209 168 Q192 189 148 185 Q121 184 113 160Z", "url(#belly)", width=1.6)
        + path("M109 132 Q114 106 143 100 Q156 97 166 101", "none", "#ffffff", 4, 'opacity=".38"')
        + oval(131, 113, 6, 2.7, "#fff", 'opacity=".56"')
        + oval(150, 145, 10, 4, "#ff958f", 'opacity=".48"')
        + oval(207, 143, 8, 4, "#ff958f", 'opacity=".48"')
        + eye(158, 130, False) + eye(194, 129, False)
        + path("M175 143 Q181 152 188 143", "none", width=2.6)
        + crest(element, 178, 100, .47, 6)
        + details
        + path("M117 179 Q132 185 142 177 M180 181 Q193 180 198 175", "none", "#ffffff", 2, 'opacity=".45"')
    )


def wing(x, y, beat, stage, element, far=False):
    spread = (71, 88, 111)[stage - 2]
    height = (69, 83, 94)[stage - 2]
    membrane = (
        f"M3 14 Q-34 6 -{spread} -{height} Q-39 -{height - 10} -20 -{height - 22} "
        f"Q-11 -{height + 3} 15 -{height - 16} Q7 -{height - 38} 34 -{height - 38} "
        "Q18 -9 3 14Z"
    )
    drawing = (
        path(membrane, "url(#wing)")
        + path(f"M3 13 Q-32 -34 -{spread} -{height} M3 11 Q2 -29 -20 -{height - 22} "
               f"M3 11 Q11 -22 15 -{height - 16}", "none", "url(#skin)", 4.2)
        + path("M-43 -39 Q-29 -19 -17 -13 M19 -28 Q16 -12 9 -3", "none", "#fff1ce", 2, 'opacity=".5"')
        + crest(element, -21, -31, .57, -42)
    )
    if stage >= 3:
        drawing += path(f"M-{spread} -{height} Q-52 -{height - 2} -39 -{height - 10}"
                        "Q-38 -48 -24 -43 Q-45 -45 -62 -57Z", "url(#gem)", width=1.8)
    if stage == 4:
        drawing += path("M-20 -70 Q-5 -83 15 -77 Q8 -66 12 -58 Q-2 -64 -13 -51Z", "url(#gem)", width=1.8)
    scale = ".77 .82" if far else "1"
    return group(f"translate({x} {y}) rotate({beat}) scale({scale})", drawing)


def leg(x, y, length, far, lift=0):
    drawing = (
        path(f"M-14 0 Q-22 18 -12 {length - 11} Q-15 {length - 1} -8 {length} "
             f"L16 {length} Q21 {length - 11} 8 {length - 13} L7 {length - 30} Q15 1 -14 0Z",
             "url(#shade)" if far else "url(#skin)")
        + path(f"M4 {length} Q8 {length - 8} 13 {length - 7} Q21 {length - 4} 17 {length}Z", "url(#gem)", width=1.7)
        + path(f"M-7 {length - 33} Q-12 {length - 29} -9 {length - 20}", "none", "#fff4d5", 2.2, 'opacity=".48"')
    )
    return group(f"translate({x} {y - lift})", drawing)


def tail(element, body, flex, stage):
    tip_y = (150 if body == "serpent" else 123) + flex
    width = 29 if body == "serpent" else 20
    drawing = path(
        f"M147 162 C110 180 94 170 69 151 C43 130 32 {tip_y + 19} 36 {tip_y - 3} "
        f"C42 {tip_y + 10} 53 {tip_y + 19} 77 146 Q108 161 131 {162 - width}Z",
        "url(#skin)",
    )
    drawing += path(f"M60 {tip_y + 22} Q93 166 128 161", "none", "#fff1cc", 2.4, 'opacity=".55"')
    return drawing + crest(element, 39, tip_y + 13, .74 + stage * .11, 153)


def head(element, body, stage, jaw):
    long = 12 if body == "serpent" else 0
    muzzle = (48 if body == "drake" else 42 + long) + (stage - 2) * 4
    chin = 27 + jaw
    horns = [
        crest(element, -24, -34, .95 + stage * .14, 164 if body == "winged" else 195),
        crest(element, -3, -28, .63 + stage * .13, 200 if body == "drake" else 159),
    ]
    if body == "serpent":
        horns.append(path("M-12 17 C4 26 14 30 26 45 M-6 11 C11 17 18 19 31 29", "none", "url(#gem)", 2.9))
    if body == "drake":
        horns.append(path("M22 20 Q33 7 31 1 Q43 11 37 25Z", "url(#gem)", width=2.2))
    if stage == 4:
        horns.append(path("M-29 -10 Q-46 -24 -44 -36 Q-33 -25 -17 -25 L-9 -15Z", "url(#gem)"))
    upper = (
        f"M-32 15 C-39 0 -31 -23 -12 -30 Q2 -36 18 -23 Q31 -12 34 -2 "
        f"Q{muzzle + 6} -3 {muzzle} 10 Q{muzzle - 5} 16 19 16 "
        "Q6 27 -8 31 Q-27 32 -32 15Z"
    )
    return (
        "".join(horns)
        + path(f"M-13 26 Q8 {16 + jaw} {muzzle - 5} {15 + jaw} Q{muzzle - 8} {chin} 8 {chin + 7} Q-9 36 -13 26Z", "url(#belly)")
        + path(f"M1 14 Q21 11 {muzzle - 4} 11 Q{muzzle - 10} {17 + jaw} 10 {20 + jaw}Z", "#4a233f", width=1.7)
        + path(f"M{muzzle - 15} 12 l3 {5 + jaw / 5} l5 -6Z", "#fff4cc", width=1.1)
        + path(upper, "url(#skin)")
        + crest(element, -22, -17, .52 + stage * .065, 34)
        + path("M-13 -20 Q-1 -27 11 -20", "none", "#fff5da", 2.8, 'opacity=".65"')
        + eye(9, -9, stage >= 3)
        + path("M0 -15 Q7 -21 19 -15", "none", OUTLINE, 2.6)
        + oval(muzzle - 10, 3, 2.7, 1.7, OUTLINE)
        + path(f"M18 6 Q26 4 {muzzle - 7} 6", "none", "#fff7c9", 1.4, 'opacity=".44"')
    )


def adult(element, body, stage, frame):
    beat, flex, jaw, lift = POSES[frame]
    winged = body == "winged"
    drake = body == "drake"
    serpent = body == "serpent"
    height = 93 if serpent else 105 if winged else 124
    height -= (stage - 2) * 10
    chest_x = 169 if drake else 163
    neck = (
        f"M107 157 Q114 131 145 122 Q167 113 166 {height + 9} Q186 {height - 21} 209 {height + 6} "
        "C209 126 219 152 194 171 Q171 190 117 183 Q104 178 107 157Z"
    )
    drawing = tail(element, body, flex, stage)
    if not serpent:
        drawing += leg(139, 151, 53, True) + leg(184, 146, 54, True)
    if winged:
        drawing += wing(158, 130, beat + 19, stage, element, True)
    if serpent:
        drawing += path(
            f"M98 172 C102 149 159 153 152 125 C145 107 149 {height - 16} 174 {height - 12} "
            f"L191 {height + 9} C164 128 187 160 142 178 Q122 187 98 172Z",
            "url(#skin)",
        )
        drawing += crest(element, 145, height + 43, .74, -112)
    drawing += path(neck, "url(#skin)") + path(
        f"M{chest_x} 135 Q198 116 192 {height + 15} L208 {height + 20} "
        "Q213 147 192 167 Q172 183 132 178 Q151 171 163 152Z",
        "url(#belly)", width=1.6,
    )
    drawing += path("M168 160 Q179 164 192 157 M177 149 Q192 152 201 144 M182 138 Q198 141 204 133",
                    "none", OUTLINE, 1.35, 'opacity=".44"')
    if winged:
        drawing += wing(155, 139, beat, stage, element)
    elif drake:
        for i in range(stage + 1):
            drawing += crest(element, 116 + i * 15, 143 - i * 6, .56 + stage * .09, 169 + i * 5)
        drawing += path("M111 147 Q140 134 166 140 L158 155 Q143 164 112 164Z", "url(#shade)")
    else:
        drawing += crest(element, 127, 161, 1, 124 + beat) + crest(element, 159, 145, .77, 148 + beat)
    for i in range(stage + 1):
        x, y = 115 + i * 7, 174 - (i % 2) * 5
        drawing += path(f"M{x} {y} q4 4 8 -1", "none", "#fff3cf", 1.45, 'opacity=".62"')
    if not serpent:
        drawing += leg(122, 158, 53, False) + leg(183, 153, 58, False, lift * (3 if drake else 2))
    if stage == 4:
        if serpent:
            drawing += crest(element, 168, height + 14, 1.15, -122)
            drawing += crest(element, 150, height + 33, .87, -131)
        if drake:
            drawing += path("M161 137 L177 129 L192 137 L190 156 L174 166 L161 155Z", "url(#shade)")
            drawing += crest(element, 178, 134, .7, 10)
        drawing += path("M143 159 L157 150 L174 158 L165 176 L152 181Z", "url(#shade)", width=2.2)
        drawing += crest(element, 158, 154, .65, 4)
        drawing += path(f"M179 {height + 18} L188 {height + 33} L201 {height + 29}", "none", "url(#gem)", 3)
    drawing += group(f"translate({196 + lift} {height - jaw / 3}) rotate({-jaw / 2})", head(element, body, stage, jaw))
    if stage >= 3 and frame in (1, 2):
        drawing += crest(element, 253 + (frame - 1) * 14, height + 3 - frame * 4, .34 + stage * .03, 70 + flex)
        drawing += oval(275 + frame * 4, height + 5, 3, 2, "url(#gem)")
    return drawing


def draw_frame(dragon, stage, frame):
    base, shadow, accent = dragon["colors"]
    defs = (
        gradient("skin", accent, base, shadow)
        + gradient("shade", base, shadow, OUTLINE)
        + gradient("belly", "#fff0cb", accent, base)
        + gradient("wing", shadow, base, accent)
        + gradient("gem", "#fff8db", accent, base, 72, 100)
    )
    element, body = dragon["element"], dragon["body"]
    sprite = hatchling(element, body) if stage == 1 else adult(element, body, stage, frame)
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{SIZE[0]}" height="{SIZE[1]}" viewBox="0 0 320 260"><defs>{defs}</defs>{sprite}</svg>'
    return Image.open(io.BytesIO(resvg_py.svg_to_bytes(svg_string=svg))).convert("RGBA")


def aligned_frames(dragon, stage):
    frames = [draw_frame(dragon, stage, i) for i in range(1 if stage == 1 else 4)]
    boxes = [frame.getbbox() for frame in frames]
    left, top = min(b[0] for b in boxes), min(b[1] for b in boxes)
    right, bottom = max(b[2] for b in boxes), max(b[3] for b in boxes)
    rect = left - 6, top - 6, right + 6, bottom + 6
    return [frame.crop(rect) for frame in frames]


def main():
    dragons = read_json(SHARED / "dragons.json")
    data_files = [SHARED / "spriteSheets.json", SHARED / "anim_profiles.json", Path(__file__).with_name("animation_specs.json")]
    sheets, profiles, specs = map(read_json, data_files)
    poses = {
        "winged": ["Alert with wings half-open.", "Raise both wings and open jaws.",
                   "Beat wings down, roar and release elemental sparks.", "Relax the wing joints and close jaws."],
        "serpent": ["Coil rests and head stays alert.", "Lift head, spread fins and curl tail tip inward.",
                    "Swish tail outward and roar with fins flared.", "Fold fins and settle into the coil."],
        "drake": ["Brace on four paws with horns raised.", "Lift front paw and tuck the tail tip.",
                  "Roar and stamp the front paw with an elemental spark.", "Settle paws and close jaws."],
    }
    for id_, dragon in dragons.items():
        body = dragon["body"]
        idle = {"winged": "flap", "serpent": "slither", "drake": "stomp"}[body]
        profiles[id_] = [{"move": "jelly", "amp": 1, "speed": 1.15}] + [
            {"move": idle, "amp": 1, "speed": 1} for _ in range(3)
        ]
        for stage in range(1, 5):
            key = f"{id_}_Stage{stage}"
            frames = aligned_frames(dragon, stage)
            portrait = f"monsters/{key}.webp"
            frames[0].save(ASSETS / portrait, quality=88, alpha_quality=100, method=6)
            if stage == 1:
                continue
            width, height = frames[0].size
            strip = Image.new("RGBA", (width * 4, height))
            for i, frame in enumerate(frames):
                strip.paste(frame, (i * width, 0))
            src = f"sheets/{key}.webp"
            strip.save(ASSETS / src, quality=88, alpha_quality=100, method=6)
            fps = (3.8, 4.2, 4.6)[stage - 2]
            sheets[key] = {"src": f"/assets/{src}", "frames": 4, "fps": fps, "pingPong": False}
            specs[key] = {
                "theme": f"{dragon['element']} elemental {body} dragon roaring in place, stage {stage}",
                "fps": fps,
                "keyMode": "magenta" if dragon["element"] == "nature" else "green",
                "frames": poses[body],
            }
    for file, data in zip(data_files, (sheets, profiles, specs)):
        save_json(file, data)


if __name__ == "__main__":
    main()
