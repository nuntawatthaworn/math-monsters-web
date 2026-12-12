# Convert sheets + monsters PNG -> WebP
Goal: smaller downloads, no visual or behaviour change.
1. Convert every *.png under public/assets/sheets/ and public/assets/monsters/ to .webp (same name, same pixel size, keep alpha) with Pillow: quality=88, alpha_quality=100, method=6. Delete each .png only after its .webp opens with identical size and mode has alpha if the source had it.
2. Update every reference: shared/spriteSheets.json, shared/monsters.ts, anything else in src/ shared/ server/ that builds these paths (grep, including template strings).
3. Update tools_anim/ so the pipeline writes and reads .webp for these two folders (process_sheet.py and whatever else uses them). Update the matching paths in CLAUDE.md section 2-4.
Rules: DO NOT touch public/sw.js, src/engine/soundManager.ts, src/screens/GameHub.tsx (someone else's uncommitted work). No commit. No other folders.
Done when: `npm.cmd run typecheck` and `npm.cmd run build` pass, and a script check shows every path listed in shared/spriteSheets.json and every shared/monsters.ts image path exists on disk.
Write a short summary (before/after MB, files changed, check results) to docs/img/webp-report.md. No full logs.
