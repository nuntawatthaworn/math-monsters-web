---
name: night-math-duel-fighters
description: Add or update playable fighters, move sets, sprite sheets, or idle animation in Math Monsters Web's Night Math Duel (ศึกโจทย์รัตติกาล). Use for requests to add characters to the fight game.
---

# Night Math Duel fighters

Work from the repository root. Read [CLAUDE.md](../../../CLAUDE.md) first, [the idle handoff](../../../docs/idle/HANDOFF.md) before changing art or idle code, and [the fight roster](../../../docs/fight-roster.md) for balance and naming. The fight roster lives in `src/games/fight/` and has a separate art pipeline from the evolving monsters.

## Add a playable fighter

1. Choose a stable lowercase kebab-case ID and append the fighter so existing lineup positions are preserved. Add the Thai display name, accent color, basic attack and ultimate to the roster assembled in `src/games/fight/fightConfig.ts`. Add the second move and its pose to the `SKILLS` registry in `src/games/fight/skills/index.ts` through its source entries. The dragon and robot modules show how recent additions hook into these registries.
2. Preserve the roster's three-move balance. Correct answers trigger the basic attack, each third combo triggers the second move, and a full gauge takes priority for the ultimate. Use the documented attack, heal or shield values and reuse existing FX and SFX when they fit. Configure the basic attack visual in `basicAttackEffects.ts` and add a `FIGHTER_ANCHOR` in `fighterArt.ts` if an effect needs a specific origin.
3. Add per-frame timing in `fighterIdleTiming.ts` and framing in `fighterFraming.ts`. Measure the four packed pose cells for their bounds, body axis, head and foot anchors. Set `stature` relative to the existing lineup. Check the normal and mirrored views on the same floor.
4. Keep the shared roster as the source for the lineup, online selection and preload manifest. Update the roster documentation, the idle handoff when adding art, and the roster-size assertions in `fightRules.assert.ts` and `scripts/fight-assets.test.mjs` when the count changes.

## Produce the four runtime assets

All paths below are relative to `public/assets/fighters/`. The game preloads all four assets for each fighter and verifies sheet dimensions before starting the fight. Finish the art before exposing the new ID in the roster.

| Path | Required content |
| --- | --- |
| `<id>.webp` | Transparent character portrait that matches the in-game silhouette |
| `poses/<id>.webp` | 2560×640 transparent strip in resting, basic attack, skill, hurt order |
| `idle/<id>.webp` | 3200×800 transparent strip with four genuine frames in loop order |
| `fx/<id>.jpg` | 2048×512 strip on black in basic, skill, ultimate, impact order |

Follow the handoff's Gemini workflow for new illustrations. Keep markings, silhouette, scale and facing consistent across the portrait and both character sheets. Ask for equally sized 2×2 cells with wide empty gutters and no labels, grid, scenery or cast shadows. Use flat green or magenta for character sheets and black for effects. In idle, animate visible anatomy, clothing or illustrated effects while keeping feet and body anchor planted. Check the transition from frame 4 to frame 1. Avoid mesh warp, whole-body squash/stretch and code-drawn idle effects.

Keep source art in the existing `tools_anim/fight_raw/` and `tools_anim/idle_raw/` folders. Run these commands from the repository root, substituting the actual ID and raw paths. Pack poses first because the idle packer uses the resting pose as its reference.

```powershell
python tools_anim/cut_fight_sheet.py poses <id> <raw-poses>
python tools_anim/cut_fight_sheet.py idle <id> <raw-idle>
python tools_anim/cut_fight_sheet.py fx <id> <raw-fx>
```

## Verify in the game

- Run `npm run check:fight-assets`, `npm run typecheck` and `npm run build`. Run `npx tsx src/games/fight/fightRules.assert.ts` after changing the roster or move definitions.
- In **ทดลองดูสกิล**, check the lineup, stature comparison and all three moves. Play a round with the new fighter to verify preloading, feet on the floor, readable hit effects and a clean idle loop.
