# Idle effects: tester brief

You are the tester. Do not edit any code or assets. Only write `docs/idle/fx-test.md`.

- Acceptance criteria: every line under "Requests from the owner" in `docs/idle/fx-brief.md`, plus its "Rules" (no warp, face never hidden).
- Evidence: `docs/idle/fx-shots/p01.jpg` .. `p10.jpg`. Open ALL of them as images. Each row is one fighter (id order = FIGHTER_IDS in `src/games/fight/fightConfig.ts`, 3 per sheet, `#index` printed on the cell); the 6 columns are the same fighter at t = 0, 330, 640, 810, 1030, 1350 ms.
- Code if you need to confirm something: `src/games/fight/fighterAura.ts`, `fighterIdleTiming.ts`.

Be strict, from the point of view of a child looking at the game: an effect that is so faint or small that it is hard to notice is a FAIL. Also FAIL: effect detached from its anchor (not on the shield / spear tip / hand / blade / eye), effect that does not change between columns, face covered, sprite clipped, sword or weapon appearing on the wrong side, off-model frame.

Report: one line per fighter that has a request (28): `id: PASS` or `id: FAIL - what is wrong - what to change (concrete: bigger/brighter/move anchor to ...)`. End with a count.
