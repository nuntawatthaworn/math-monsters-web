# Math Monsters Web — Shared Multi-Agent Project Guide

ไฟล์นี้เป็นกติกากลางสำหรับทุก Agent (**Antigravity**, **Claude Code (`claude`)**, **OpenAI Codex (`codex`)**) เพื่อให้เข้าใจโครงสร้างโปรเจกต์และมาตรฐานแอนิเมชันตรงกัน 100%

---

## 1. ภาพรวมโปรเจกต์
- **ตำแหน่งโปรเจกต์:** `c:\Project\MathMonstersWeb` (แยกจากโปรเจกต์ Roblox เดิมที่ `c:\Project\ROBLOX`)
- **Stack:** Vite + React + TypeScript (Frontend Canvas 60fps) + Node.js + Express + Socket.IO (Backend Real-time Multiplayer & Solo)
- **คำสั่งหลัก:**
  - `npm run dev` — เปิดเกมที่ `http://localhost:5555` (Vite dev ใช้พอร์ต 5555 เท่านั้น) และรัน API/Socket.IO ที่พอร์ต 3001
  - `npm run typecheck` — ตรวจ TypeScript (`tsc --noEmit`)
  - `npm run build` — Build frontend ลง `dist/`
  - `npm start` — รัน Production server ที่ `http://localhost:3001`

## 2. โครงสร้างไฟล์สำคัญ
- `shared/config.ts` — ค่าคงที่เกม (เวลา, หมวดโจทย์ `+ - × ÷`, เกณฑ์เปลี่ยนร่าง 10/20/30, ธาตุ 9 ธาตุ)
- `shared/monsters.ts` — รายชื่อมอนสเตอร์ + ธาตุ + path ภาพ WebP 4 ร่าง + โปรไฟล์ `anim_profiles.json` และข้อมูลมังกรจาก `shared/dragons.json`
- `shared/spriteSheets.json` — ทะเบียน Sprite Sheet หลายเฟรมจริง (สร้าง/อัปเดตอัตโนมัติโดย `tools_anim/process_sheet.py`)
- `server/questionGenerator.ts` — สุ่มโจทย์คณิต ป.3 ฝั่ง Server (ห้ามส่งเฉลยไป Client)
- `server/roomManager.ts` — จัดการห้องเรียน, โหมดฝึกคนเดียว (+ บอท 3 ตัวตอนประลอง), ลานประลองไต่ระดับ
- `src/engine/monsterEngine.ts` — เอนจินเรนเดอร์มอนสเตอร์ (เล่น Sprite Sheet จริงถ้ามี, ร่าง 1 เยลลี่เด้งดึ๋ง, ร่าง 2-4 ที่ยังไม่มีเฟรมยืนนิ่งหายใจเบาๆ **ห้ามใช้ Mesh Warp บิดภาพ**)
- `src/components/MonsterStage.tsx` & `BattleArenaCanvas.tsx` — จอแสดงมอนสเตอร์และลานประลอง 2D

## 3. กติกาแอนิเมชันมอนสเตอร์ (สำคัญมาก!)
1. **ภาพต้นฉบับความละเอียดสูง:** อยู่ที่ `C:\Project\Clipz\MathBattle\ImageTo3D` (และภาพที่ใช้ในเกมอยู่ที่ `public/assets/monsters/<Name>_Stage<1-4>.webp`)
2. **ร่าง 1 (Stage 1 = เยลลี่):** ใช้แอนิเมชันเด้งดึ๋งในโค้ดได้ ไม่ต้องวาด Sprite Sheet เพิ่ม
3. **ร่าง 2, 3, 4 (Stage 2–4):** ต้องเป็น **Sprite Sheet 4 เฟรมจริง** (วาด/เจนจากภาพต้นฉบับโดยรักษาดีไซน์เดิม 100%)
   - รูปแบบดิบก่อนตัด: **ตาราง 2×2 (4 ช่องเท่ากัน, 16:9)** บนพื้นสีเขียวล้วน `#00FF00` (หรือม่วง `#FF00FF` ถ้ามอนสเตอร์ตัวนั้นมีสีเขียวเยอะ เช่น ธาตุ `nature`)
   - ห้ามมีเส้นตาราง ห้ามมีกรอบ ห้ามมีตัวอักษร ห้ามมีเงาบนพื้นหลัง
   - ท่าทางต้องมีชีวิตชีวาและตรงกับสรีระ/ธาตุของตัวนั้นๆ:
     - มีปีก → กระพือปีกขึ้น-ลงจริง
     - มีหาง/แขนขา/อาวุธ → แกว่งหาง, ก้าวขา, ฟาดอาวุธ
     - มังกร/สัตว์ร้าย → อ้าปากคำราม, พ่นไฟ/พ่นควัน/พ่นน้ำแข็ง
     - ธาตุดิน → กระทืบเท้าพื้นแตก/หินลอย
     - ธาตุน้ำ → น้ำไหลวน/คลื่นกระจาย
     - ธาตุสายฟ้า → ประกายไฟฟ้าแลบ
4. **ห้ามใช้ Mesh Warp บิดภาพนิ่ง** เพราะทำให้หน้าและลายเส้นเสียทรง

## 4. Pipeline อัตโนมัติ (`tools_anim/`)
- `tools_anim/animation_specs.json` — สเปก 4 เฟรม + Prompt สำเร็จรูปสำหรับมอนสเตอร์แต่ละตัว (Stage 2–4)
- `tools_anim/process_sheet.py` — ตัดพื้นหลังเขียว/ม่วง + จัดแนวให้ลำตัวนิ่ง + แพ็กเป็นแถบแนวนอน 4 เฟรมลง `public/assets/sheets/<Key>.webp` + ลงทะเบียนใน `shared/spriteSheets.json`
- `tools_anim/watch_inbox.py` — เฝ้าโฟลเดอร์ `tools_anim/inbox/` เมื่อมีไฟล์ `<Name>_Stage<N>.png` หรือ `.jpg` เข้ามา จะรัน `process_sheet.py` ให้อัตโนมัติแล้วย้ายต้นฉบับไป `tools_anim/done/`
- `tools_anim/gen_sheet_api.py` — ยิงเจน Sprite Sheet อัตโนมัติผ่าน `GEMINI_API_KEY` หรือ `OPENAI_API_KEY` (อ่านจาก `.env`) แล้วส่งเข้า `process_sheet.py` จบในคำสั่งเดียว
- `tools_anim/pack_dragon_atlas.py` — แยกภาพมังกรจากแอตลาส ImageGen โปร่งใส 4×4 (แถวละหนึ่งร่าง) แล้วแพ็กแอนิเมชัน 4 เฟรม (`python tools_anim/pack_dragon_atlas.py <Name> <atlas.png>`) พรอมป์กับภาพอ้างอิงอยู่ใน `tools_anim/dragon_art_prompts.json`
- `tools_anim/status.py` — เช็กสถานะ Sprite Sheet ของมอนสเตอร์ทุกร่างที่มีแอนิเมชัน (`python tools_anim/status.py`)

## งาน idle ของเกมต่อสู้ "ศึกโจทย์รัตติกาล"
ก่อนแก้ภาพหรือโค้ดท่ายืนตัวละคร อ่าน `docs/idle/HANDOFF.md` (สถานะ, งานค้าง, วิธีทำ, ข้อควรระวัง) และอัปเดตไฟล์นั้นเมื่อสถานะเปลี่ยน

## 5. กติกาประหยัด token (ใช้ทุกครั้งที่มีงานใหม่ ถ้าผู้ใช้สั่ง)
- ก่อนเริ่มงานใหม่: archive session ทีม BA / dev / test ของงานเก่า (หรือสั่ง /compact) แล้วเปิดชุดใหม่ ไม่ใช้แชทเก่าต่อ
- ทีม = sub session แยก: `ba` (วิเคราะห์) -> `dev` (เขียนโค้ด) -> `test` (เทสในเบราว์เซอร์) ใช้ haiku, effort medium, `use_worktree: false`
- ทำต่อเนื่องอัตโนมัติ ไม่ต้องถามระหว่างขั้น: เปิด ba/dev/test ให้ครบตั้งแต่รอบที่ผู้ใช้สั่ง (ตัวที่ยังไม่ถึงคิวให้รอข้อความ) แล้วส่งงานต่อด้วย SendMessage เพราะแอปไม่ให้เปิด session ใหม่จากรอบที่ระบบปลุก
- test เจอที่ผิด -> ส่งกลับ dev แก้แล้วเทสซ้ำ; test เจอที่ไม่ชัดเจน -> ส่งกลับ BA วิเคราะห์ใหม่
- brief ให้สั้น ระบุไฟล์ + เกณฑ์ว่าเสร็จ ไม่เล่าประวัติยาว; ห้าม commit/deploy ถ้าผู้ใช้ไม่สั่ง
- ไฟล์ที่ session อื่นแก้ค้างอยู่ ห้าม revert/commit รวม
