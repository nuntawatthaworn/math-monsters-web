# สัญญาภาพ เกมศึกโจทย์รัตติกาล (กำหนดตรวจ 11:00)

`<id>` = รหัสในโค้ด `src/games/fight/fightConfig.ts` (30 ตัว; จอมเวทไฟใช้ `hell-mage`)

| ไฟล์ | ขนาด | ช่อง (ซ้าย→ขวา) |
|---|---|---|
| `public/assets/fighters/poses/<id>.png` | 2560x640 โปร่งใส | ยืน, โจมตี, ร่ายสกิล, โดนโจมตี (หันขวา เท้าชิดขอบล่าง) |
| `public/assets/fighters/fx/<id>.jpg` | 2048x512 พื้นดำ | โจมตีธรรมดา, สกิล, ไม้ตาย, แรงกระแทก (พุ่งไปทางขวา) |

เกมวาด fx แบบ `lighter` (สีดำ = โปร่งใส) ไฟล์ไหนยังไม่มีให้ใช้ภาพ/เอฟเฟกต์เดิม

## เจนด้วย Gemini (https://gemini.google.com/u/1/app บัญชี Pro, ใช้ Claude in Chrome)

หนึ่งอาชีพ = 2 ภาพ ดาวน์โหลดได้เลย (ผู้ใช้อนุมัติแล้ว) แล้วตัดด้วย
`python tools_anim/cut_fight_sheet.py poses|fx <id> <ไฟล์ดาวน์โหลด>`

**ท่าตัวละคร** (แนบ `public/assets/fighters/<id>.png` เป็นภาพอ้างอิง):
> Using the attached character, keep the exact same design, colors and art style. Make a 2x2 sprite sheet, four equal cells, no grid lines, no text, no shadow, solid pure #00FF00 background (use #FF00FF if the character has green). Full body, side view facing right, same scale in all cells. Top-left: ready battle stance. Top-right: dynamic attack, lunging forward with weapon/claws. Bottom-left: casting a powerful skill, arms raised, energy gathering. Bottom-right: hit and recoiling backwards, in pain but no blood.

**เอฟเฟกต์**:
> 2x2 sheet of game VFX only, no characters, no text, no grid lines, solid pure black #000000 background, bright glowing anime dark-fantasy style, color theme {สีของอาชีพ}, all moving left to right, each effect centered with black margin. Top-left: basic attack "{ท่า 1}". Top-right: skill "{ท่า 2}". Bottom-left: huge epic ultimate "{ท่า 3}". Bottom-right: impact explosion burst.

(แปลชื่อท่าเป็นคำบรรยายภาพภาษาอังกฤษ ท่าจาก `docs/fight-roster.md`)

ตรวจทุกภาพหลังตัด: ครบ 4 ช่อง ตัวไม่โดนตัด ไม่มีพื้นเขียวค้าง ไม่ใช่ -> เจนใหม่
