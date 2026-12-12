# Fighter idle effects

- **Knight of Night** — Slowed the sword-arm cycle and added moving red arcs around the shield.
- **Dragon King Black** — Slowed the wingbeat through the intermediate pose and attached flickering red fire to the spear tip.
- **Crimson Warrior** — Increased the sword aura with an ember edge, traveling flame tongues, and sparks.
- **Night Reaper** — Added a floating violet skull aura above the hood.
- **Hollow Knight** — Kept the cape poses, slowed the sword lift, corrected small horizontal shifts, and added violet sword fire and a faint shoulder glow.
- **Wraith Samurai** — Slowed the swing and used the forward-pointing cell as its endpoint above the knees. Added a violet body glow.
- **Hell Mage** — Slowed the casting hand and made violet hellfire flare on the raised palm.
- **Abyss Lord** — Alternated the lowered wings with the upward spread around a steady body position. Added flickering sword fire and flames around the body.
- **Bone King** — Slowed the staff and cloak motion and added six floating bones.
- **Ice Queen** — Added a cold blue aura, drifting ice shards, and snow.
- **Thunder Lord** — Added traveling lightning around the body and an upward strike from the raised hand.
- **Lava Fiend** — Added fire at the shoulder, forearm, hip, and thigh while leaving the face clear.
- **Shadow Summoner** — Added a horned shadow behind the caster that grows during the raised-hand pose.
- **Storm Ranger** — Added two green skull fireballs, one floating on each side.
- **Wolf of Night** — Added fast green wisps and sparks around the hunter and wolf.
- **Blood Moon Werewolf** — Added crimson smoke and rising blood-red wisps around the body.
- **Black Crow Gunner** — Set a restrained idle rhythm for the current crow poses and future gun motion. A revised sheet needs a small change in gun angle or position.
- **Death Poet** — Added a pulsing green eye wisp and floating musical notes.
- **Shadowless Ninja** — Added a shadow aura with two fading copies drawn from the idle sheet.
- **Twin Fang Assassin** — Slowed the hand poses while keeping the red wisps and sparks fast.
- **Vampire Prince** — Enlarged the swarm with a wider flight path and 17 additional visible bats contributed by the procedural layers.
- **Spider Queen** — Added a web and violet glow behind the queen. The web pulses from faint to bright.
- **Ghost Ship Captain** — Slowed the anchor lift and added curling sea waves behind the coat and across the floor.
- **Poison Brewer** — Added rising poison bubbles that burst into droplets around the fighter and flask.
- **Night Healer** — Slowed the wingbeat and added a golden body and staff aura.
- **Beast Tamer** — Added warm light and sparks at the staff head. A revised sheet needs a few subtle tiger poses.
- **Star Seer** — Added turning cards that orbit behind and in front of the seer.
- **Dark Phoenix** — Retimed the closed, opening, and spread wing poses and added sword aura. More intermediate wing poses would further smooth the silhouette change.
- **Moon Blade** — Retained the existing idle timing and visuals.
- **Demon Hunter** — Retained the existing idle timing and visuals.

The picker and lineup share a 30 Hz redraw clock. The arena draws the same idle effects on its regular animation clock. The effects and attachment points use the same scale and mirror transform as the sprite.

The [dev preview](http://localhost:5174/tools_anim/idle_preview.html?t=810&from=0&count=6) takes a time in milliseconds, a zero-based roster index, and a number of fighters to show.

Headless Edge rendered all 30 preview cards and verified effects moving within a single sprite frame, mirrored alignment, and the missing-sheet fallback. The picker and lineup each repainted 30 times in one second. An arena match rendered both idle fighters on every measured frame. The typecheck and production build passed, and the preview HTML stayed outside the build output.
