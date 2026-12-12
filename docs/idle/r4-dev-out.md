ทำงาน Round 4 ครบแล้ว และบันทึกผลใน [r4-dev.md](/C:/Project/MathMonstersWeb/docs/idle/r4-dev.md)

- ลดสเกล `moon-blade` จาก 1.00 เป็น 0.88 วัดจากชีตท่ายืนจริงทั้ง 4 เฟรมแล้ว สูงต่างจาก `knight-of-night` ไม่เกิน 2.5 พิกเซลที่สเกลสนามมาตรฐาน [fighterFraming.ts](/C:/Project/MathMonstersWeb/src/games/fight/fighterFraming.ts)
- ตรวจ JSON พรอมป์ลูป 4 เฟรมแล้ว ครบ 25 ID โดยรวม 24 ตัวที่ระบุใน Round 4 และเพิ่ม `wraith-samurai` จากบรีฟรอบก่อน [idle_r4_prompts.json](/C:/Project/MathMonstersWeb/tools_anim/idle_r4_prompts.json)

`npm.cmd run typecheck` และ `npm.cmd run build` ผ่าน โดย Vite แจ้งเตือนว่ามี chunk ใหญ่กว่า 500 kB