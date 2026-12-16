# คลังคำภาษาอังกฤษในศึกโจทย์รัตติกาล

คลังคำในเกมอยู่ใน `src/games/fight/englishQuestions.ts` ใช้แนวหัวข้อจากกลุ่มสาระภาษาต่างประเทศ ช่วงชั้น ป.1–3 ตามขอบเขตใน `SPEC.md` คำศัพท์เป็นรายการที่ทีมคัดเลือกสำหรับเกม ตรวจจำนวนคำ ความหมาย และการกันโจทย์ซ้ำด้วย `npm run test:fight-rules`

| หัวข้อ | จำนวน | คำศัพท์ที่ใช้ | เกณฑ์คัดเลือก |
|---|---:|---|---|
| สัตว์ | 18 | cat, dog, bird, fish, cow, pig, horse, rabbit, duck, chicken, goat, sheep, lion, tiger, monkey, elephant, bear, snake | ชื่อสัตว์ที่พบในชีวิตประจำวันและนิทาน |
| สี | 18 | red, blue, green, yellow, black, white, pink, purple, orange, brown, gray, gold, silver, violet, navy, beige, teal, lime | คำเรียกสีที่ใช้บรรยายสิ่งของ |
| ผลไม้และอาหาร | 16 | apple, banana, rice, bread, milk, egg, orange, mango, grape, cake, soup, cheese, noodle, water, melon, carrot | ชื่ออาหารและผลไม้ในชีวิตประจำวัน |
| อวัยวะของร่างกาย | 16 | head, eye, ear, nose, mouth, hand, foot, arm, leg, finger, tooth, hair, neck, back, knee, shoulder | ชื่อส่วนต่าง ๆ ของร่างกาย |
| สมาชิกในครอบครัว | 12 | father, mother, brother, sister, grandfather, grandmother, uncle, aunt, son, daughter, cousin, baby | คำเรียกสมาชิกในครอบครัว |
| ของในห้องเรียน | 18 | book, pen, pencil, desk, chair, teacher, student, school, bag, ruler, eraser, board, door, window, lesson, map, glue, crayon | ชื่อสิ่งของและบุคคลในโรงเรียน |
| ตัวเลข 1–100 | 100 | one ถึง one-hundred | คำเรียกจำนวนนับสำหรับโจทย์ฝึกอ่านตัวเลข |
| **รวมคำศัพท์** | **198** | | |

แต่ละคำสร้างโจทย์ได้ 3 รูปแบบ ได้แก่ แปลคำศัพท์ เลือกคำจากความหมาย และเติมคำในประโยค จึงมีโจทย์ภาษาอังกฤษประมาณ 594 รูปแบบต่อรอบก่อนสุ่มตัวเลือก
