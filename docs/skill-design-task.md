# งานทีม Design: เอกลักษณ์การโจมตีของ 30 อาชีพ

อ่าน: `docs/fight-roster.md`, `docs/fight-vfx-spec.md`, `docs/fight-art-contract.md`, และดูภาพ `public/assets/fighters/<id>.png` ทุกตัว (id ตาม `src/games/fight/fightConfig.ts`)
อ้างอิงแนวคิด: https://www.dustloop.com/w/Main_Page , https://play.nightcamp.app/wiki/skills.html (ห้ามลอกชื่อ/ภาพ)

ปัญหา: ตอนนี้ท่าดูเด็กน้อย ส่วนใหญ่แค่พุ่งชน ต้องอลังการ: มีสัตว์/อสูรให้เรียกมาโจมตี, มีเวทให้ยิงเวท, มีอาวุธให้ใช้อาวุธใหญ่เวอร์

เขียน `docs/fight-skill-design.md`: ต่อ 1 id
- motion: melee | ranged | summon | cast (ท่า 1, 2, 3 แยกกัน ห้ามเป็น melee เกินครึ่งของทั้งหมด)
- สิ่งที่ต้องเห็น (ภาษาไทยสั้นๆ)
- `FX PROMPT:` ภาษาอังกฤษบรรทัดเดียว พร้อมใช้กับ Gemini ตามรูปแบบ 2x2 พื้นดำในสัญญาภาพ (ช่อง: basic, skill, ultimate, impact; พุ่งไปทางขวา; สัตว์/อสูรวาดเต็มตัว; ultimate มหึมา cinematic)

โทนเท่ ดาค เด็กดูได้ ไม่มีเลือด/ภาพสยอง ห้ามแก้โค้ด ห้าม commit
