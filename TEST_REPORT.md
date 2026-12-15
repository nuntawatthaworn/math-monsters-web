# TEST_REPORT: ตรวจสอบระบบโหลดภาพตัวละคร "ศึกโจทย์รัตติกาล" (`fight-duel`)

- **ผู้ตรวจ:** QA (อิสระจากผู้พัฒนา)
- **วันที่ตรวจ:** 2026-12-15
- **อ้างอิงสเปก:** [SPEC.md](file:///C:/Project/MathMonstersWeb/SPEC.md) และ [CLAUDE.md](file:///C:/Project/MathMonstersWeb/CLAUDE.md)
- **สรุปผลรวม:** **PASS** (ผ่านครบ **15/15** Acceptance Criteria, บั๊กทั้ง 3 รายการจากรอบก่อนได้รับการแก้ไขและยืนยันแล้วว่าผ่านทั้งหมด)

---

## 1. ผลการรันคำสั่งและชุดทดสอบทั้งหมด

| คำสั่ง / ชุดทดสอบ | ผลลัพธ์ | รายละเอียด |
|---|---|---|
| `npm run typecheck` | **PASS** | exit code 0, ไม่มี TypeScript error |
| `npm run build` | **PASS** | exit code 0, build `dist/` สำเร็จใน 6.32s |
| `npm run check:fight-assets` (`public`) | **PASS** | exit code 0 (11s < 30s), ผ่านครบ 34 นักสู้ (136 ไฟล์) + 7 backgrounds + 2 music รวม `39,561,675` ไบต์ (~37.73 MB) |
| `node scripts/check-fight-assets.mjs dist` | **PASS** | exit code 0 (12s), `dist/` มีไฟล์ครบและขนาดตรงสเปกทุกไฟล์ (`39,561,675` ไบต์) |
| `npm run test:fight-assets` | **PASS** | 1/1 ผ่าน (`scripts/fight-assets.unit.test.mjs`) |
| `npm run test:fight-assets:browser` | **PASS** | 2/2 ผ่าน (`scripts/fight-assets.test.mjs`) |
| `npx tsx src/games/fight/fightRules.assert.ts` | **PASS** | `fightRules: all assertions passed` |
| `npx tsx server/fightRooms.assert.ts` | **PASS** | `Online fight assertions passed` |
| `npx tsx src/data/accessLogic.test.ts` | **PASS** | `accessLogic ok` |
| **QA Browser & Negative Suite (Playwright + Chromium CDP)** | **PASS** | **9/9 ผ่าน**: ทดสอบ `GameHub` จริง, `200 text/html` fallback, Round 2 offline หลัง retry, ขนาดภาพผิด + `FighterPortrait` failed state, **Slow 3G จริงผ่าน CDP (2 กรณี)**, Offline/Retry จริง, 404/200-HTML retry 1 รอบ, และ negative cases ของ `check-fight-assets.mjs` |

---

## 2. ตรวจ Acceptance Criteria ทีละข้อ (15/15 PASS)

| ข้อ | สถานะ | ผลการตรวจและหลักฐาน |
|---|---|---|
| **AC-01** | **PASS** | `GAMES` ของ `fight-duel` ใน [registry.ts](file:///C:/Project/MathMonstersWeb/src/games/registry.ts#L68-L77) มี `preload: [...fightArtUrls, musicUrl('fight'), musicUrl('select')]` รวม **145 ไฟล์** (34 portraits + 34 poses + 34 idle + 34 fx + 7 fight-bg + 2 เพลง) ดึงจาก `fightArtManifest` ใน [fighterArt.ts](file:///C:/Project/MathMonstersWeb/src/games/fight/fighterArt.ts#L64-L71) ไม่ hardcode ซ้ำ |
| **AC-02** | **PASS** | เปิด [GameHub.tsx](file:///C:/Project/MathMonstersWeb/src/screens/GameHub.tsx) จริงจากแคชว่าง โหลดถึง `✓ โหลดข้อมูลเกม 100%` (2,345ms) แล้วเข้า `ศึกโจทย์รัตติกาล` → `เล่นเครื่องเดียว` → เลือกตัวละคร → `เริ่มศึก`: จำนวนคำขอเครือข่ายไป `/assets/fighters/` และ `/assets/fight-bg/` หลังเข้าเกม = **0** และ canvas วาดภาพจริง (`1262×328`, sampled opaque pixels = 4,140) <br>ตรวจสอบเพิ่มเติม: หลังกด "โหลดใหม่" ในรอบที่ 1 เมื่อปิดเน็ตแล้วเริ่มรอบที่ 2 ด้วยตัวละครคู่อื่นที่แคชไว้แล้ว จำนวนคำขอเครือข่าย = **0** และเข้าฉากได้ทันทีจาก Cache Storage (แก้บั๊ก #2 รอบก่อนสำเร็จ) |
| **AC-03** | **PASS** | ตรวจครบทั้ง 4 อาชีพหลัก (`moon-blade`, `hell-mage`, `storm-ranger`, `night-healer`) และครบทั้ง 34 ตัวละครด้วย `check-fight-assets.mjs`: ทุกตัวมีขนาดตรง `poses = 2560×640` (4:1), `idle = 3200×800` (4:1), `fx = 2048×512` (4:1) ตรง `cell * 4 x cell` และ `drawFighter` + [fighterFraming.ts](file:///C:/Project/MathMonstersWeb/src/games/fight/fighterFraming.ts#L154-L171) ใช้สเกลแกน X/Y เท่ากัน คงอัตราส่วนภาพต้นฉบับไม่บิด |
| **AC-04** | **PASS** | ทดสอบส่งไฟล์ขนาดผิด (`561×640` แทน `3200×800`) ให้ `/assets/fighters/idle/moon-blade.webp?v=1`: มี `console.warn` ที่มี path และข้อความ `invalid dimensions` ชัดเจน, `request.ready` คงเป็น `null`, รอบต่อสู้ไม่วาดภาพนั้น (`.fight-stage canvas` = 0, แสดงปุ่ม `โหลดใหม่`) และ `FighterPortrait` ไม่วาดภาพผิด (แสดง `โหลดภาพไม่สำเร็จ`, `canvas` = 0 เมื่อ portrait ไม่พร้อมด้วย) |
| **AC-05** | **PASS** | ลบฟังก์ชันวาดตัวก้าง `silhouette()` ออกจาก [fighterArt.ts](file:///C:/Project/MathMonstersWeb/src/games/fight/fighterArt.ts) แล้ว และ `drawFighter` ออกจากฟังก์ชันทันทีเมื่อ `!idle && !sheet && !png`; ระหว่างโหลดหน้าศึกแสดง [FightAssetLoading.tsx](file:///C:/Project/MathMonstersWeb/src/games/fight/FightAssetLoading.tsx) (`canvas` = 0) และในหน้าเลือกตัวละคร `FighterPortrait` แสดง `กำลังโหลดภาพ…` (`canvas` = 0) |
| **AC-06** | **PASS** | ทดสอบบน **Slow 3G จริงผ่าน Chromium CDP** (`50 KB/s`, `RTT 2000ms`) ครบทั้ง 2 กรณี (แก้บั๊ก #1 รอบก่อนสำเร็จ):<br>1) เปิด Slow 3G ตั้งแต่เข้า `FightGame` แล้วกดเลือกการ์ด 0–1 และ `เริ่มศึก` ขณะการ์ดกำลังโหลด: เห็น progress bar ภายใน **43ms** (< 1 วินาที) และโหลดเสร็จเข้าฉากครบภายใน **42.0 วินาที** (`READY`, ไม่มี error)<br>2) โหลดหน้าเลือกตัวละครปกติก่อน แล้วเปิด Slow 3G ก่อนเลื่อนไปเลือกมังกร 2 ตัวที่ขนาดไฟล์ใหญ่สุด (`solar-dragon-knight` + `lunar-dragon-mage`, รวม ~2.13 MB ยังไม่แคช): เห็น progress bar ภายใน **48ms** (< 1 วินาที) และโหลดเสร็จเข้าฉากครบภายใน **54.1 วินาที** (`READY`, ไม่มี error) |
| **AC-07** | **PASS** | ทดสอบ `context.setOffline(true)` กลางทางขณะโหลดไฟล์ fighter → แสดงปุ่ม **"โหลดใหม่"** และเมื่อกด **"โหลดใหม่"** ขณะยังออฟไลน์ หน้าไม่พัง (`pageErrors = 0`) และปุ่มกลับมาแสดงให้กดซ้ำได้ปกติ |
| **AC-08** | **PASS** | เปิดเน็ตกลับ (`context.setOffline(false)`) แล้วกดปุ่ม **"โหลดใหม่"** → โหลดเฉพาะไฟล์ที่ล้มเหลว, เข้าฉากแสดงตัวละครบน canvas ครบโดยไม่รีเฟรชหน้า (`navigation` entry count คงเดิม `1 → 1`) |
| **AC-09** | **PASS** | ทดสอบทั้งกรณี HTTP `404` และกรณี Vite dev SPA fallback (`200 text/html` เหมือนการลบ/เปลี่ยนชื่อไฟล์ใน `public/`) → ลองใหม่อัตโนมัติ **1 รอบ** (รวม 2 request โดยรอบที่ 2 มี query `fight-art-retry=`) แล้วจบที่สถานะ `โหลดภาพไม่สำเร็จ 1 ไฟล์` พร้อมปุ่ม **"โหลดใหม่"** ไม่ค้างหน้าจอ |
| **AC-10** | **PASS** | ไม่พบ `Uncaught` error (`pageerror`) ตลอดการทดสอบทุกขั้น (GameHub, FightGame, Slow 3G, Offline/Retry, 404/200-HTML, ขนาดภาพผิด, Math Monsters, ชักเย่อคณิต) |
| **AC-11** | **PASS** | `git diff HEAD -- src/games/registry.ts` ยืนยันว่า `preload` ของ `mathmonsters` (475 ไฟล์) และ `tug-of-war` (16 ไฟล์) ไม่เปลี่ยนจำนวนไฟล์, โฟลเดอร์ทั้งสองเกมไม่ถูกแก้, `GameHub` ปลดล็อกการ์ดเกมหลักทันทีเมื่อ `coreReady` โดยไม่ต้องรอ preload ของ `fight-duel` และเปิดเข้าเล่นทั้งสองเกมจาก `GameHub` ได้ปกติไม่มี error |
| **AC-12** | **PASS** | `npm run typecheck` (`tsc --noEmit`) ผ่านโดยไม่มี error |
| **AC-13** | **PASS** | `npm run build` สำเร็จ และ `node scripts/check-fight-assets.mjs dist` ยืนยัน `dist/` มีไฟล์ fighter 136 ไฟล์, ฉากหลัง 7 ไฟล์ และเพลง 2 ไฟล์ครบถ้วนตรงสเปก |
| **AC-14** | **PASS** | รัน `npm run check:fight-assets` (`public`) เสร็จใน **11 วินาที** (< 30 วินาที), แสดง `OK` ครบทั้ง 34 ตัว + backgrounds + music, exit code `0`; ทดสอบ negative บนสำเนาชั่วคราว (ลบ 1 ไฟล์ และแทนที่ 1 ไฟล์ด้วยขนาดภาพผิด) ได้ `FAIL moon-blade` และ exit code `1` ทั้งสองกรณี และกลับเป็น exit code `0` เมื่อคืนไฟล์ |
| **AC-15** | **PASS** | [docs/idle/HANDOFF.md](file:///C:/Project/MathMonstersWeb/docs/idle/HANDOFF.md#L1-L10) อัปเดตวันที่หัวไฟล์เป็น `2026-12-15` และบันทึกสถานะครบถ้วน (preload, คิวจำกัด 3 ไฟล์ + priority, ปุ่มโหลดใหม่, ขนาดไฟล์รวม `39,561,675` ไบต์, `npm run check:fight-assets`) |

---

## 3. การยืนยันการแก้ไขบั๊กจากรอบก่อน และตรวจสอบขอบเขตงาน

### การยืนยันบั๊กรอบก่อน
1. **Bug #1 (Slow 3G timeout & concurrency) — แก้แล้ว (VERIFIED):**
   - [fighterArt.ts](file:///C:/Project/MathMonstersWeb/src/games/fight/fighterArt.ts#L28-L44): เพิ่มคิวจำกัด concurrency `MAX_ACTIVE_LOADS = 3`, จัด priority ให้ไฟล์ของรอบต่อสู้ขึ้นก่อน, เริ่มนับ `LOAD_LIMIT_MS = 60_000` เมื่อไฟล์เริ่มโหลดจริง และให้ `requestImage` ลองใหม่ได้หากไฟล์เคย `failed` มาก่อน
   - [FightDisplay.tsx](file:///C:/Project/MathMonstersWeb/src/games/fight/FightDisplay.tsx#L38-L51): ใช้ `IntersectionObserver` โหลดเฉพาะการ์ด `FighterPortrait` ที่มองเห็น
   - [fightRooms.ts](file:///C:/Project/MathMonstersWeb/server/fightRooms.ts#L36): ขยาย `LOAD_TIMEOUT_MS = 180_000` รองรับเน็ตช้าในโหมดออนไลน์
2. **Bug #2 (`attempt` ค้างข้ามฉากทำให้ข้าม Cache Storage) — แก้แล้ว (VERIFIED):**
   - [FightAssetLoading.tsx](file:///C:/Project/MathMonstersWeb/src/games/fight/FightAssetLoading.tsx#L7-L9): ผูก `retryState` กับ `scene` และรีเซ็ตเป็น 0 เมื่อเปลี่ยนฉาก
   - [fighterArt.ts](file:///C:/Project/MathMonstersWeb/src/games/fight/fighterArt.ts#L108-L109): ข้ามแคชเฉพาะรอบ retry หรือเมื่อ `reload && existing?.failed` เท่านั้น
3. **Bug #3 (`FighterPortrait` ค้างข้อความโหลด และ `warmCacheFiles` รับ `200 text/html`) — แก้แล้ว (VERIFIED):**
   - [FightDisplay.tsx](file:///C:/Project/MathMonstersWeb/src/games/fight/FightDisplay.tsx#L18-L36): เพิ่ม `failedId` แสดง `โหลดภาพไม่สำเร็จ` แทนค้าง `กำลังโหลดภาพ…`
   - [offline.ts](file:///C:/Project/MathMonstersWeb/src/offline.ts#L15-L64): `warmCacheFiles` ตรวจ `res.ok && res.status === 200 && !isHtml(res)` และลบแคช HTML เก่าทิ้ง พร้อมปุ่ม `โหลดใหม่` ใน [GameHub.tsx](file:///C:/Project/MathMonstersWeb/src/screens/GameHub.tsx#L91) ที่โหลดซ้ำเฉพาะ URL ที่ล้มเหลว

### ข้อกำหนดเสริมและขนาดไฟล์ Preload (ตาม SPEC.md ส่วนที่ 5, 7, 8)
- **Dependency:** ไม่มีการเพิ่ม dependency ใหม่ใน `package.json` (เพิ่มเฉพาะ npm scripts 3 รายการ)
- **Cache Compatibility (F5):** [public/sw.js](file:///C:/Project/MathMonstersWeb/public/sw.js#L2) คง `CACHE = 'mm-v1'` เดิม ไม่ทำลายแคชเดิมของผู้เล่น, ใช้ query version `?v=1` สำหรับไฟล์ fighter/fight-bg และไม่แคช `text/html` fallback
- **ขอบเขตไฟล์:** ไม่มีการแก้ `shared/monsters.ts`, `src/engine/monsterEngine.ts`, หรือ `tools_anim/`
- **ขนาดรวมไฟล์ Preload ของ `fight-duel` (145 ไฟล์ = `39,561,675` ไบต์ / ~37.73 MB):**
  - `fighters/*.webp` (portraits, 34 ไฟล์): `4,502,540` ไบต์ (4.29 MB)
  - `fighters/poses/*.webp` (34 ไฟล์): `10,776,448` ไบต์ (10.28 MB)
  - `fighters/idle/*.webp` (34 ไฟล์): `11,368,730` ไบต์ (10.84 MB)
  - `fighters/fx/*.jpg` (34 ไฟล์): `6,936,730` ไบต์ (6.62 MB)
  - `fight-bg/bg*.jpg` (7 ไฟล์): `1,602,779` ไบต์ (1.53 MB)
  - `music/fight-*.mp3` (2 ไฟล์): `4,374,448` ไบต์ (4.17 MB)

---

## 4. บั๊กที่พบในรอบนี้

ไม่พบบั๊ก (0 bugs)
