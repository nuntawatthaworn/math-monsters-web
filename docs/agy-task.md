# งานสำหรับ Antigravity (หัวหน้างาน: Claude Code)

อ่านก่อน: `CLAUDE.md`, `docs/fight-spec.md`, `docs/fight-roster.md`

## ข้อห้าม
- ห้าม commit / push / deploy / ติดตั้ง package
- แก้เฉพาะ `src/games/fight/`, `public/assets/fighters/` และไฟล์รายงาน `docs/agy-report.md`
- ไฟล์อื่นใน working tree มีงานค้างของคนอื่น ห้ามแก้หรือ revert
- ถ้าต้องเปิดเกมในเบราว์เซอร์ ให้ปิดเสียงก่อน

## งาน
1. ขยายเกมจาก 4 เป็น 30 อาชีพตาม `docs/fight-roster.md`
   - 4 ตัวเดิมคง id ในโค้ด (`moon-blade`, `hell-mage`, `storm-ranger`, `night-healer`) แม้ roster เรียก `fire-hell-mage`
   - `night-healer` เปลี่ยนเป็น "เอลฟ์หมอจันทรา" (ภาพใหม่ใส่แล้ว)
2. ภาพมีแล้ว 23 ตัวใน `public/assets/fighters/<id ตาม roster>.png` (โปร่งใส หันขวา)
3. ยังขาด 7 ภาพ: `hollow-knight`, `wraith-samurai`, `lava-fiend`, `blood-moon-werewolf`, `vampire-prince`, `spider-queen`, `dark-phoenix`
   - ถ้าเจนภาพได้ ให้เจนสไตล์เดียวกับตัวอื่น (anime ดาร์กแฟนตาซี ดุดันอลังการ ด้านข้างหันขวา เต็มตัว พื้นโปร่งใส เลือดแบบสวยงามเล็กน้อยได้ ไม่มีภาพสยอง)
   - ถ้าเจนไม่ได้ ใช้ silhouette ที่วาดด้วยโค้ดไปก่อน แล้วระบุในรายงาน
4. หน้าเลือกตัวละคร 30 ตัวต้องใช้ได้ที่ 1280x720 และ 375x812 (เลื่อนได้เฉพาะรายการตัวละคร, ปุ่มเริ่มศึกเห็นตลอด) ผู้เล่นสองฝั่งเลือกซ้ำกันไม่ได้
5. ท่าพิเศษใช้เอฟเฟกต์ร่วมกันได้ตาม roster
6. `npm run typecheck` และ `npm run build` ต้องผ่าน

## รายงาน
เขียน `docs/agy-report.md` สั้นๆ: ไฟล์ที่เปลี่ยน, ที่ข้าม, ที่ยังไม่ได้ตรวจ
