# Idle effects: dev brief

Game: fight game idle pose (`src/games/fight/`). Sheets: `public/assets/fighters/idle/<id>.webp`, 3200x800, 4 frames of 800x800, feet aligned. Loader and draw: `fighterArt.ts` (`drawFighter` idle branch, `animateFighterIdle`). Used by the arena, the picker (`FightDisplay.tsx`) and the size lineup (`FighterLineup.tsx`).

## What to build
1. Per-fighter idle timing in one table: frame order (may repeat or drop frames), ms per frame, optional per-frame x offset to stop the body sliding, optional short crossfade if it looks smoother without ghosting. "ขยับไวไป" = slower.
2. Procedural effects layer (new file, e.g. `fighterAura.ts`): drawn in code behind and/or in front of the sprite, moving continuously (smooth at 60fps, not tied to the 4 frames). Reusable primitives (aura glow, flames, wisps, sparks, orbiting objects, lightning, snow/ice, smoke) plus one spec per fighter. Anchors (blade, spear tip, hand, eye, shoulders, staff head) are in 800-cell coordinates and may differ per frame: LOOK at the sheet to get them right. `fx/<id>.jpg` (4 x 512 tiles on black) may be reused as texture where it helps.
3. Picker and lineup must repaint often enough for effects to be smooth (about 30fps is fine); arena already repaints.
4. A preview page `tools_anim/idle_preview.html` (served by vite dev, never in the build) that draws fighters through the real `drawFighter(..., 'idle')`, large, with names, for a fixed time given by `?t=<ms>&from=<index>&count=<n>`, so a tester can screenshot it headless.

## Rules
- No squash/stretch/mesh warp of the sprite. Effects must be clearly visible but never hide the face or the character design.
- Effects follow `flip` and scale with the character size. Keep the existing fallback when a sheet is missing.
- Keep it cheap: two fighters at 60fps and 30 in the picker without jank. No new dependencies. No per-frame allocation of canvases; avoid heavy shadowBlur per particle.
- Do not commit. Do not touch files outside `src/games/fight/`, `tools_anim/`, `docs/idle/`. `src/games/mathmonsters/LocalDuel.tsx` has someone else's changes.
- `npm run typecheck` and `npm run build` must pass.

## Requests from the owner (every line is an acceptance criterion; Thai, verbatim)
- knight-of-night อัศวินรัติกาล : เพิ่มออร่าที่โล่แบบขยับไปมา แขนข้างมือดาบขยับไวไป
- dragon-king-black ราชันมังกรดำ : ขยับปีกช้าลงหน่อย ปลายหอกให้เปลวไฟขยับไปมา
- crimson-warrior นักรบเพลิงชาด : ออร่าดาบขอเพิ่มอีกหน่อย
- night-reaper ยมทูตเคียวราตรี : เพิ่มออร่าหัวกะโหลกบนหัว
- hollow-knight อัศวินวิญญาณเกราะเปล่า : ผ้าคลุมขยับ ดาบขยับเร็วไปและให้เปลวไฟที่ดาบขยับ เกราะไหล่มีออร่านิดหน่อย ตัวละครไม่ต้องเลื่อนไปข้างหน้า
- wraith-samurai ซามูไรวิญญาณ : ดาบฟันลงมาถึงแค่ด้านหน้าพอไม่ต้องลงข้างล่างและช้าลงหน่อย เพิ่มแสงออร่ารอบตัว
- hell-mage จอมเวทเพลิงนรก : ตอนยกมือเพิ่มเพลิงนรกที่มือ และมือขยับไวไป
- abyss-lord จอมมารอเวจี : ปีกขยับขึ้นลงพอไม่ต้องพับมาข้างหลังมันไม่สมูท ดาบเพิ่มเปลวไฟลุกไปมา รอบตัวมีเปลวไฟลุก
- bone-king ราชันโครงกระดูก : ขยับไวไปลดลง และรอบๆตัวขอมีกระดูกขยับไปมา
- ice-queen ราชินีเหมันต์ : รอบตัวมีเกล็ดน้ำแข็งและหิมะลอยไปมา และมีออร่าหนาวเย็น
- thunder-lord เจ้าแห่งอัสนี : รอบตัวมีสายฟ้าวิ่งไปมา ตอนยกมือขึ้นให้มีสายฟ้าพุ่งขึ้นฟ้า
- lava-fiend อสูรลาวา : เกราะส่วนอื่นมีเปลวไฟมากกว่านี้
- shadow-summoner ผู้อัญเชิญเงา : ให้ข้างหลังมีเงาปีศาจเป็นออร่า ตอนยกมือออร่าเงาใหญ่ขึ้น
- storm-ranger พรานเงาพายุ : มีลูกไฟหัวกะโหลกสีเขียว 2 หัว ลอยอยู่ข้างๆ
- wolf-of-night เจ้าหมาป่าราตรี : เพิ่มออร่าสีเขียวพุ่งรอบตัว
- blood-moon-werewolf มนุษย์หมาป่าจันทร์แดง : มีออร่าสีเลือดลอยขึ้นรอบตัว
- black-crow-gunner มือปืนอีกาดำ : ให้ปืนขยับนิดหน่อย (new art may arrive separately; do the timing)
- death-poet กวีมรณะ : ออร่าที่ตาขยับได้ และรอบตัวมีตัวโน้ตมรณะลอยไปมา
- shadowless-ninja นินจาไร้เงา : ให้มีออร่าเงา และเงานินจาจางๆ หายๆ (ghost copies of the ninja fading in and out)
- twin-fang-assassin นักฆ่าเขี้ยวคู่ : มือขยับไวไป ทำออร่าให้รู้สึกว่องไว
- vampire-prince เจ้าชายแวมไพร์ : เพิ่มขนาดฝูงค้างคาว (a bigger swarm)
- spider-queen ราชินีแมงมุม : เบื้องหลังมีออร่า ใยแมงมุมจางๆ เข้มๆ (web fading faint/strong)
- ghost-ship-captain กัปตันเรือ : ขยับไวไป และเพิ่มออร่าคลื่นทะเล
- poison-brewer นักปรุงพิษ : เพิ่มออร่าฟองพิษลอยแตกรอบตัว
- night-healer เอลฟ์หมอจันทรา : ปีกขยับไวไป และขอเพิ่มแสงออร่าสีทอง
- beast-tamer เอลฟ์นักเลี้ยงสัตว์ : หัวคทาเพิ่มแสง ให้เสือขยับนิดหน่อย (new art may arrive separately; do the staff light)
- star-seer เอลฟ์โหรดารา : ให้ไพ่หมุนรอบตัว (cards orbiting, passing behind and in front)
- dark-phoenix ฟีนิกซ์ : ปีกขยับดูสมูทหน่อย และดาบมีออร่า
- moon-blade, demon-hunter: no request; keep as they are.

## Report
Write `docs/idle/fx-dev.md`: per fighter what was done (one line), and anything that needs new art instead of code.
