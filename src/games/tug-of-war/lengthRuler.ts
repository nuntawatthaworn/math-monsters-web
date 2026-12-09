import { pick, random, type Exercise } from './exerciseKit';
import type { QuestionArt } from './questionArt';

// 9.1 การวัดความยาวเป็นเซนติเมตรและมิลลิเมตร (แบบฝึกหน้า 47-49): อ่านความยาวของสิ่งของจากไม้บรรทัดในภาพ
// [ชื่อ, คำกริยา, ความยาวเป็นมม.] ค่าตรงกับเฉลยในหนังสือ (เช่น หลอดยาสีฟัน 19 ซม. 7 มม.)
// ตัดราวแขวนผ้า (30 ซม.) กับถังขยะ (27 ซม. 5 มม.) ออก: ไม้บรรทัดยาวเกินจนขีด มม. ในการ์ดเล็กดูไม่ออก
const BOOK_ITEMS: readonly [string, string, number][] = [
  ['หลอดยาสีฟัน', 'ยาว', 197], ['ที่แขวนกระดาษทิชชู', 'ยาว', 145], ['แปรงสีฟัน', 'ยาว', 175], ['ที่วางสบู่', 'ยาว', 106],
  ['กระจก', 'สูง', 124], ['ขวดน้ำยาบ้วนปาก', 'สูง', 86], ['ขวดยาสระผม', 'สูง', 105], ['ขวดเจลล้างมือ', 'สูง', 173],
  ['สีเทียน', 'ยาว', 115], ['กล่องลวดเย็บกระดาษ', 'ยาว', 58], ['กาวแท่ง', 'ยาว', 107], ['กบเหลาดินสอ', 'สูง', 61],
];
// ของที่ไม่มีค่าในหนังสือ ใช้ความยาวสุ่ม
const RANDOM_ITEMS: readonly string[] = ['ริบบิ้น', 'เชือก', 'แถบกระดาษ', 'ดินสอ', 'ไม้เสียบลูกชิ้น'];

export function ruler(): Exercise {
  const [name, verb, mm] = Math.random() < 0.7
    ? pick(BOOK_ITEMS)
    : [pick(RANDOM_ITEMS), 'ยาว', random(21, 190)] as const;
  const cm = Math.floor(mm / 10);
  const art: QuestionArt = { kind: 'ruler', item: name, mm };
  return pick<Exercise>([
    { label: `${name}${verb}กี่มิลลิเมตร`, answer: mm, art },
    { label: `${name}${verb}กี่เซนติเมตรเต็ม (ไม่รวมมิลลิเมตรที่เหลือ)`, answer: cm, art },
    { label: `${name}${verb} ${cm} เซนติเมตร กับอีกกี่มิลลิเมตร`, answer: mm % 10, art },
  ]);
}
