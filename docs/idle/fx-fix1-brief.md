# Idle effects: fix round 1

Context: `docs/idle/fx-brief.md` (rules and owner requests). Tester failed 7 fighters, see `docs/idle/fx-test-round1.md` and do what each FAIL line asks:
knight-of-night, crimson-warrior, hollow-knight, wraith-samurai, vampire-prince, poison-brewer, dark-phoenix.

- Code: `src/games/fight/fighterAura.ts`, `fighterIdleTiming.ts`. Change only those 7 fighters; the other 23 already passed and must look the same (careful with shared primitives).
- Effects must be obvious to a child at game size (fighter about 300px tall), without hiding the face.
- Check your own work: dev server is on http://localhost:5174, `node tools_anim/idle_shots.mjs` writes `docs/idle/fx-shots/p01..p10.jpg` (3 fighters per sheet, 6 times). Open the images and compare before reporting.
- `npm run typecheck` and `npm run build` must pass. No commit. Report to `docs/idle/fx-fix1.md`.
