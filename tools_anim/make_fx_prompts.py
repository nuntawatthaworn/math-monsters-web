# เขียน tools_anim/idle_fx_prompts.json: พรอมป์ idle 4 เฟรมที่ให้ Gemini วาดเอฟเฟกต์ลงในภาพเอง
import json
from pathlib import Path

HEAD = ("Using the attached reference image, create a 4-frame looping idle animation sprite sheet of this exact character. "
        "Keep the face, outfit, weapon, colors, proportions and art style identical to the reference. One image, 2x2 grid of four equal cells "
        "(frames 1-4 read left-to-right, top-to-bottom), flat solid {bg} background, no grid lines, borders, text, ground or shadows. "
        "Every cell: full character head to toe, facing right, same size and same foot position, centered, with generous empty margin so nothing touches a cell edge. "
        "Nothing is drawn below the soles of the feet. ")
STYLE = (" Paint the effects yourself as part of the artwork: big, bold, vivid anime game VFX that a child notices at once, drawn as solid crisp "
         "cel-shaded shapes with sharp edges (no soft transparent haze, no fading into the background). The effects must have a clearly different "
         "shape and position in each of the 4 frames so they animate, and frame 4 loops back to frame 1. They never cover the face. ")
CALM = "The body moves only gently and slowly (breathing, cloth, hair); weapons and hands stay almost still, changing only a few degrees."

# id: (พื้นหลัง, เอฟเฟกต์, การขยับตัว)
G, M = '#00FF00 (pure green)', '#FF00FF (pure magenta)'
SPECS = {
 'knight-of-night': (G, 'A large crimson-red energy aura swirling around the shield, flame-like wisps circling its rim.', CALM),
 'dragon-king-black': (G, 'Large red-orange flames burning on the spear tip, flickering side to side.', 'Wings beat slowly with small even steps: slightly low, middle, high, middle. Body and spear stay still.'),
 'crimson-warrior': (G, 'A huge fire aura along the whole greatsword blade, tall flame tongues and flying embers.', CALM),
 'night-reaper': (G, 'A large violet ghost skull made of purple flame floating above the head, bobbing and turning.', CALM),
 'hollow-knight': (G, 'Violet-blue spirit fire blazing along the sword blade; small violet flames on both shoulder armor plates.', 'The cloak billows. The sword barely moves. The body does not step or slide forward.'),
 'wraith-samurai': (G, 'A bold ghostly blue-violet flame aura rising all around the body.', 'The sword is raised then cuts slowly forward, stopping level in front of the chest; the blade never points downward.'),
 'hell-mage': (G, 'A big ball of hellfire burning on the raised hand, flames licking upward.', 'The raised hand moves only slightly and slowly; never swings down.'),
 'abyss-lord': (G, 'Roaring flames along the sword blade and a ring of fire tongues rising around the body.', 'Wings move only up and down, always spread to the sides, never folding behind the back.'),
 'bone-king': (G, 'Six large ivory bones and small skulls floating in a ring around the body, rotating to new positions each frame.', CALM),
 'ice-queen': (G, 'Large pale-blue ice crystals, snowflakes and a cold frost swirl drifting around the body.', CALM),
 'thunder-lord': (G, 'Thick bright yellow-white lightning bolts crackling around the body; in frame 3 the raised hand shoots a bolt up toward the sky.', 'Frames 1,2,4 hand low or mid; frame 3 hand raised high.'),
 'lava-fiend': (G, 'Big orange flames erupting from the shoulders, back, forearms and thighs of the armor.', CALM),
 'shadow-summoner': (G, 'A large dark-purple horned demon shadow with glowing eyes looming behind the character; it grows much bigger in frame 3.', 'In frame 3 the hand is raised high; in the other frames lower.'),
 'storm-ranger': (M, 'Two large bright green flaming skull fireballs floating, one on each side, bobbing up and down in opposite phase.', CALM),
 'wolf-of-night': (M, 'A powerful green wind-flame aura rushing around the hunter and wolf, long sharp green streaks shooting upward.', CALM),
 'blood-moon-werewolf': (G, 'A blood-red flame aura rising all around the body with crimson wisps and drops floating upward.', CALM),
 'black-crow-gunner': (G, 'Keep the crows flying, flapping their wings differently in each frame, with a few black feathers drifting.', 'Both guns move a little: tilt up and down a few degrees across the frames.'),
 'death-poet': (M, 'A bright green flame streaming from the eye that waves in each frame, and many large dark-violet and green music notes with tiny skulls floating around.', CALM),
 'shadowless-ninja': (G, 'A dark violet shadow aura, and one or two translucent-looking dark-blue shadow clone silhouettes of the ninja beside them that appear in frames 2 and 3 and are gone or partial in frames 1 and 4.', CALM),
 'twin-fang-assassin': (G, 'Sharp red speed-aura streaks and slash trails sweeping around the body, giving a feeling of great speed.', 'Hands and daggers stay almost still.'),
 'vampire-prince': (G, 'A big swarm of many large black bats with red eyes flying all around, in new positions with flapping wings each frame.', CALM),
 'spider-queen': (G, 'A large white spider web spread behind the character with a purple aura; web thin and faint in frame 1, bold and bright in frame 3.', CALM),
 'ghost-ship-captain': (G, 'Big curling blue sea waves with white foam surging behind and around the legs, rolling differently each frame.', CALM),
 'poison-brewer': (M, 'Many large bright green poison bubbles floating up around the body, some bursting into splashes.', CALM),
 'night-healer': (G, 'A radiant golden light aura with golden sparkles and rays around the body.', 'Wings beat slowly with small even steps.'),
 'beast-tamer': (M, 'A bright golden-white burst of light on the staff head, pulsing bigger and smaller with sparkles.', 'The panther moves a little: head turns slightly, tail swishes, one paw shifts.'),
 'star-seer': (G, 'Several large golden tarot cards orbiting the body, some in front and some behind, at a new angle on the orbit each frame.', CALM),
 'dark-phoenix': (G, 'A violet flame aura blazing along the sword blade with sparks.', 'Wings move smoothly in small even steps: slightly low, middle, high, middle.'),
}

if __name__ == '__main__':
    out = {k: HEAD.format(bg=bg) + 'EFFECTS: ' + fx + STYLE + 'MOTION: ' + motion for k, (bg, fx, motion) in SPECS.items()}
    assert len(out) == 28
    Path(__file__).with_name('idle_fx_prompts.json').write_text(json.dumps(out, indent=1), encoding='utf-8')
    print(len(out))
