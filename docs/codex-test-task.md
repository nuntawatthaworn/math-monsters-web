# งาน Codex: Test เกมศึกโจทย์รัตติกาล (ตรวจในโค้ด)

อ่าน: `CLAUDE.md`, `docs/fight-spec.md`, `docs/fight-roster.md`, `src/games/fight/`

ตรวจ:
- `npm run typecheck`, `npm run build`, `src/games/fight/fightRules.assert.ts`
- 30 อาชีพ: id, ชื่อ, ภาพ, ค่าท่าทั้ง 3 ตรงกับ roster
- กติกา: ท่า 2 ทุก 3 combo, ไม้ตายมาก่อน, shield สูงสุด 20, heal ไม่เกิน HP 100, ตอบผิดล็อก 1.5s และ combo รีเซ็ต

เขียนผล (ผ่าน/ไม่ผ่าน + ไฟล์:บรรทัด) ลง `docs/codex-test-report.md`

ห้าม: แก้โค้ด, commit, push, deploy, ติดตั้งแพ็กเกจ
