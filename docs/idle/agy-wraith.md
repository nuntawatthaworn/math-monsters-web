# Wraith Samurai idle sheet (Antigravity attempt)

## Result
**Could not generate.** I used the `image-generator` subagent (Nano Banana). It failed with:

`RESOURCE_EXHAUSTED (code 429): Individual quota reached. Please upgrade your subscription to increase your limits. Resets in 37h22m38s.`

No file was written to `tools_anim/idle_raw/wraith-samurai-agy.png`. No code or game assets were changed.

## Observations
- The current `public/assets/fighters/idle/wraith-samurai.webp` has 4 near-identical frames. The sword is held diagonally up-right and never moves.
- The reference is `tools_anim/idle_refs/wraith-samurai.png`. It shows a purple-black armored samurai in a low stance, with a katana held diagonally across the body.

## Recommended prompt (use with the reference image attached)
Owner request (Thai): the sword should cut down only to the front, not down low, and move a bit slower. Add an aura glow around the body.

```
Using the attached reference character exactly (purple and black armored samurai, kabuto helmet,
purple cape, glowing violet katana, same face, armor, proportions and low stance), create a 2x2
sprite sheet of 4 animation frames. Every figure is the same size, the same stance and in the same
position within its cell, facing right. Only the sword arm and sword change between frames.
Frame 1 (top-left): katana raised above the right shoulder, blade angled up and back.
Frame 2 (top-right): katana cutting forward and slightly down, blade diagonal in front of the body.
Frame 3 (bottom-left): sword stopped level in front of the chest, blade roughly horizontal and
pointing forward. The swing ends here, with no follow-through to the ground.
Frame 4 (bottom-right): katana returning upward toward the shoulder-raised pose.
In no frame does the blade point downward.
In all frames, add a blue-violet spirit-flame aura wrapping the whole body, with soft glow and
flame tongues, the same intensity in every frame.
Background: flat solid pure #00FF00 chroma green, no gradient, no shadow, no floor.
Leave a very wide empty green gap between the four figures. Nothing touches or crosses the cell
borders, and no text or grid lines.
```

## Notes for the pipeline
- Because the swing should be slower, give frames 1–4 equal timing, or hold frame 3 slightly longer.
- Re-run once the image quota resets (about 37 hours after the failure), or use another image generator.
