// self-check บทที่ 10 การวัดน้ำหนัก: สุ่มโจทย์ทุกหัวข้อย่อยหลายพันข้อ แล้วเช็กว่าคำตอบอยู่ในตัวเลือก และตัวเลือกไม่ซ้ำกัน
// รัน: npx tsx src/shared-questions/weightSelfCheck.ts
import assert from 'node:assert/strict';
import { makeTugQuestion, type TugQuestionSettings } from './tugQuestions';
import { WEIGHT_SUBTOPICS, digitalText, dialLabel, dialWindowKg } from './weightTopics';

const RUNS_PER_SUBTOPIC = 3000;
let checked = 0;

for (const { id } of WEIGHT_SUBTOPICS) {
  const settings: TugQuestionSettings = { topic: 'weight', operations: [], format: 'equation', subtopics: [id] };
  for (let i = 0; i < RUNS_PER_SUBTOPIC; i++) {
    const q = makeTugQuestion(settings);
    const where = `${id}: "${q.label}"`;
    assert.equal(new Set(q.choices).size, q.choices.length, `ตัวเลือกซ้ำ ${where}`);
    assert.ok(q.choices.includes(q.answer), `คำตอบไม่อยู่ในตัวเลือก ${where}`);
    if (q.choiceLabels) {
      assert.equal(new Set(q.choiceLabels).size, q.choiceLabels.length, `ข้อความตัวเลือกซ้ำ ${where}`);
      assert.ok(q.answer < q.choiceLabels.length, `ดัชนีคำตอบเกินตัวเลือก ${where}`);
    }
    if (q.art?.kind === 'digital') {
      // จอดิจิทัล "กก.ทศนิยม" ต้องตรงกับตัวเลือกคำตอบ (เช่น 52.9 ↔ 52 กิโลกรัม 9 ขีด)
      const [kg, hecto] = digitalText(q.art.grams).split('.');
      assert.equal(q.choiceLabels?.[q.answer], `${kg} กิโลกรัม ${hecto} ขีด`, `จอดิจิทัลไม่ตรงคำตอบ ${where}`);
    }
    if (q.art?.kind === 'dial') {
      // เข็มต้องชี้ค่าเดียวกับคำตอบ และอยู่ในช่วงสเกลของหน้าปัด ตัวลวงจึงไม่ชี้ค่าเดียวกับเข็ม
      assert.equal(q.choiceLabels?.[q.answer], dialLabel(q.art.grams), `เข็มไม่ตรงคำตอบ ${where}`);
      const offset = q.art.grams - dialWindowKg(q.art.grams) * 1000;
      assert.ok(offset >= 0 && offset < 10_000, `เข็มอยู่นอกสเกล ${where}`);
    }
    checked++;
  }
}

console.log(`weight self-check ok: ${checked} questions, ${WEIGHT_SUBTOPICS.length} subtopics`);
