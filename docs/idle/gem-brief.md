# Brief: use the Gemini-drawn idle sheets (read CLAUDE.md first)

The owner rejected the code-drawn effects ("ห่วยมาก"). All effects are now painted into `public/assets/fighters/idle/<id>.webp` (28 sheets, 4 frames of 800x800). Owner requests per fighter: `docs/idle/fx-brief.md` (verbatim Thai).

## Dev scope
Files: `src/games/fight/` (`fighterAura.ts`, `fighterIdleTiming.ts`, `fighterArt.ts`, `FightDisplay.tsx`, `FighterLineup.tsx`), `tools_anim/idle_preview.html`, `tools_anim/idle_shots.mjs`, `docs/idle/`.
- Remove the procedural effects layer completely (delete `fighterAura.ts` and every call and the redraw work that exists only for it). No overlay drawn by code may remain.
- Timing: new sheets are plain loops. Frame order 0,1,2,3 unless a sheet needs otherwise; no per-frame x offsets left over from the old sheets. "ขยับไวไป" fighters get a slower ms per frame. No squash/stretch/warp.
- Do not edit images. Do not commit. Do not touch `src/games/mathmonsters/LocalDuel.tsx`.
- Pass: `npm run typecheck`, `npm run build`, `python tools_anim/cut_fight_sheet.py --self-test`.
Report (short): `docs/idle/gem-dev.md`.

## Test scope (no code edits)
- Run typecheck and build. Dev server is on http://localhost:5174; `node tools_anim/idle_shots.mjs` writes `docs/idle/fx-shots/p01..p10.jpg`. Open the images, and the sheets themselves where needed.
- Per fighter with an owner request: PASS/FAIL. FAIL if the requested effect is missing, hard to notice, the 4 frames barely differ where motion was asked, art is cut off, green/magenta fringe, off-model, face covered, or the character jumps in size/position between frames.
Report (short): `docs/idle/gem-test.md`, say for each FAIL whether it needs code (timing) or new art.
