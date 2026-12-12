# รายงานตรวจเกมศึกโจทย์รัตติกาล

**ไม่ผ่านเกณฑ์ความตรงกับ roster** พบความคลาดเคลื่อนใน 3 อาชีพ คำสั่งตรวจ กติกาที่ระบุ และค่าของท่าทั้ง 90 ท่าผ่าน

อ้างอิง `fight-roster.md` สำหรับอาชีพและระบบสามท่า ตามที่เอกสารกำหนดไว้ใน [docs/fight-roster.md:3](fight-roster.md#L3) และใช้ข้อกำหนดการตอบผิดของต้นแบบที่ [docs/fight-spec.md:37–42](fight-spec.md#L37) การตรวจครั้งนี้อ่านโค้ด รันชุด assertions และถอดรหัสไฟล์ PNG ผลการตรวจปุ่มล็อกอ้างอิงจากโค้ดและรอบอัปเดตหน้าจอ

## คำสั่งตรวจ

| รายการ | ผล | หลักฐาน |
|---|---|---|
| `npm.cmd run typecheck` | ผ่าน | `tsc --noEmit` จบด้วยรหัส 0 ดู [package.json:12](../package.json#L12) |
| `npm.cmd run build` | ผ่าน | Vite จบด้วยรหัส 0 และเตือนว่า JavaScript ขนาด 840.01 kB หลัง minify เกินเกณฑ์เตือน 500 kB ดู [package.json:10](../package.json#L10) |
| `fightRules.assert.ts` | ผ่าน | ได้ข้อความ `fightRules: all assertions passed` ดู [src/games/fight/fightRules.assert.ts:9–80](../src/games/fight/fightRules.assert.ts#L9) |

ใช้ `npm.cmd` เพราะ PowerShell บล็อก `npm.ps1` ส่วน `tsx` หยุดที่ `uv_os_get_passwd returned ENOMEM` จึงรันไฟล์ assertions เดิมด้วย Node.js v26 และตัวค้นหาโมดูลสำหรับ import ที่ละนามสกุล

## ตรวจ roster ครบ 30 อาชีพ

| เกณฑ์ | ผล | หลักฐาน |
|---|---|---|
| จำนวนอาชีพ | ผ่าน 30/30 | ทั้งตาราง roster และข้อมูลที่ใช้สร้างการ์ดมี 30 รายการ ดู [docs/fight-roster.md:34–63](fight-roster.md#L34), [src/games/fight/fightConfig.ts:225–226](../src/games/fight/fightConfig.ts#L225), [src/games/fight/FightGame.tsx:280](../src/games/fight/FightGame.tsx#L280) |
| ID ตรงกับ roster | ไม่ผ่าน 29/30 | `fire-hell-mage` ใน roster ใช้ `hell-mage` ในเกม ดู [docs/fight-roster.md:41](fight-roster.md#L41), [src/games/fight/fightConfig.ts:84](../src/games/fight/fightConfig.ts#L84) |
| ชื่ออาชีพตรงกับ roster | ไม่ผ่าน 28/30 | `crimson-warrior` ระบุ “นักรบเพลิงชาด” แต่เกมใช้ “นักรบโลหิตเพลิง” ดู [docs/fight-roster.md:37](fight-roster.md#L37), [src/games/fight/fightConfig.ts:61](../src/games/fight/fightConfig.ts#L61) · `blood-moon-werewolf` ระบุ “มนุษย์หมาป่าจันทร์แดง” แต่เกมใช้ “มนุษย์หมาป่าจันทร์สีเลือด” ดู [docs/fight-roster.md:50](fight-roster.md#L50), [src/games/fight/fightConfig.ts:139](../src/games/fight/fightConfig.ts#L139) |
| ไฟล์ภาพตาม ID ใน roster | ไม่ผ่าน 29/30 | ไม่มี `fire-hell-mage.png` เกมใช้ [hell-mage.png](../public/assets/fighters/hell-mage.png) ตาม ID ในโค้ด ถอดรหัส PNG ที่เกมอ้างอิงสำเร็จครบ 30 ไฟล์ ตรวจเส้นทางทั้งภาพการ์ดและภาพสนามจาก [docs/fight-roster.md:41](fight-roster.md#L41), [src/games/fight/fighterArt.ts:3–6](../src/games/fight/fighterArt.ts#L3), [src/games/fight/FightGame.tsx:58–73](../src/games/fight/FightGame.tsx#L58), [src/games/fight/fighterArt.ts:54–57](../src/games/fight/fighterArt.ts#L54) |
| ดาเมจ ฮีล และโล่ของท่าทั้งสาม | ผ่าน 90/90 | เทียบแต่ละค่าตามสายทั้งจากข้อมูลตั้งต้นและผลของ `planMove` หลังหักโบนัสคอมโบ ชื่อท่า ชนิดเอฟเฟกต์ จำนวนจังหวะ และเอฟเฟกต์เสริมในข้อมูลตรงครบ 90 ท่าด้วย สำหรับแถวจอมเวทเพลิงนรก เทียบค่าท่าจากรายการ `hell-mage` ดู [docs/fight-roster.md:18–24](fight-roster.md#L18), [docs/fight-roster.md:34–63](fight-roster.md#L34), [src/games/fight/fightConfig.ts:5–6](../src/games/fight/fightConfig.ts#L5), [src/games/fight/fightConfig.ts:41–221](../src/games/fight/fightConfig.ts#L41), [src/games/fight/skills/group1.ts:4–13](../src/games/fight/skills/group1.ts#L4), [src/games/fight/skills/group2.ts:4–13](../src/games/fight/skills/group2.ts#L4), [src/games/fight/skills/group3.ts:4–13](../src/games/fight/skills/group3.ts#L4), [src/games/fight/fightRules.ts:22–32](../src/games/fight/fightRules.ts#L22) |

## กติกาต่อสู้

| เกณฑ์ | ผล | หลักฐาน |
|---|---|---|
| ท่า 2 ทุก 3 คอมโบ | ผ่าน | โค้ดเพิ่มคอมโบก่อนเลือกท่า และเลือกท่า 2 เมื่อคอมโบหาร 3 ลงตัวและเกจก่อนตอบยังไม่เต็ม ตรวจการเลือกท่าและเกจรวม 5,400 กรณี จาก 30 อาชีพ × คอมโบ 1–30 × เกจ 0, 20, 40, 60, 80, 100 ดู [src/games/fight/FightGame.tsx:130–137](../src/games/fight/FightGame.tsx#L130), [src/games/fight/fightRules.ts:22–32](../src/games/fight/fightRules.ts#L22), [src/games/fight/fightRules.assert.ts:16–18](../src/games/fight/fightRules.assert.ts#L16) |
| ไม้ตายมาก่อนท่า 2 | ผ่าน | คอมโบ 6 พร้อมเกจก่อนตอบ 100 ใช้ไม้ตายและเกจกลับเป็น 0 คอมโบยังนับต่อ ดู [src/games/fight/fightRules.ts:17–30](../src/games/fight/fightRules.ts#L17), [src/games/fight/FightGame.tsx:130–137](../src/games/fight/FightGame.tsx#L130), [src/games/fight/fightRules.assert.ts:20–26](../src/games/fight/fightRules.assert.ts#L20) |
| โล่สูงสุด 20 | ผ่าน | โล่ 19 รับเพิ่ม 3 แล้วได้ 20 และโล่ฝั่งรับดูดซับดาเมจก่อนหัก HP ดู [src/games/fight/fightConfig.ts:21](../src/games/fight/fightConfig.ts#L21), [src/games/fight/fightRules.ts:38–43](../src/games/fight/fightRules.ts#L38), [src/games/fight/fightRules.assert.ts:33–36](../src/games/fight/fightRules.assert.ts#L33) |
| ฮีลไม่เกิน HP 100 | ผ่าน | HP 99 ได้ฮีล 3 แล้วหยุดที่ 100 ดู [src/games/fight/fightConfig.ts:5](../src/games/fight/fightConfig.ts#L5), [src/games/fight/fightRules.ts:38–43](../src/games/fight/fightRules.ts#L38), [src/games/fight/fightRules.assert.ts:31](../src/games/fight/fightRules.assert.ts#L31) |
| ตอบผิดล็อก 1.5 วินาทีและรีเซ็ตคอมโบ | ผ่าน | โค้ดรีเซ็ตคอมโบเป็น 0 และตั้งเวลาล็อกของฝั่งนั้นเป็นเวลาปัจจุบัน + 1,500 ms โดยคงเกจและ HP ฝั่งอื่นยังตอบได้ ปุ่มปลดล็อกและโจทย์ใหม่ขึ้นในรอบอัปเดตทุก 100 ms หลังครบเวลา ดู [src/games/fight/fightConfig.ts:15](../src/games/fight/fightConfig.ts#L15), [src/games/fight/FightGame.tsx:116–127](../src/games/fight/FightGame.tsx#L116), [src/games/fight/FightGame.tsx:163–181](../src/games/fight/FightGame.tsx#L163), [src/games/fight/FightGame.tsx:356–370](../src/games/fight/FightGame.tsx#L356) |
