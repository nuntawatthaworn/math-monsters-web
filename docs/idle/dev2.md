ทำเฉพาะ **dev2** แล้วครับ ท่า idle เล่นวน 4 เฟรม เฟรมละ 200 ms ในลานประลอง หน้าเลือกตัว และหน้าเทียบขนาด สองฝั่งในลานประลองเหลื่อมกัน 2 เฟรม ถ้าไฟล์หายหรือโหลดไม่ได้ เกมใช้ภาพเดิมและเริ่มศึกได้ตามปกติ

แก้ 4 ไฟล์ [fighterArt.ts](/C:/Project/MathMonstersWeb/src/games/fight/fighterArt.ts), [fighterFraming.ts](/C:/Project/MathMonstersWeb/src/games/fight/fighterFraming.ts), [FightDisplay.tsx](/C:/Project/MathMonstersWeb/src/games/fight/FightDisplay.tsx) และ [FighterLineup.tsx](/C:/Project/MathMonstersWeb/src/games/fight/FighterLineup.tsx)

`npm run typecheck` และ `npm run build` ผ่าน ทดสอบในเบราว์เซอร์ด้วยชีตจริงของ `moon-blade` ครบทั้งสามหน้า และทดสอบกรณีไฟล์หาย ขนาดผิด และโหลดค้างแล้ว ชีตจริงของอีก 29 ตัวคงเหลือให้ตรวจเมื่อไฟล์พร้อมครับ