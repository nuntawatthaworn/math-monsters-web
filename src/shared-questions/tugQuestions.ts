import { CONFIG, OP_META, type MathOp } from '../../shared/config';
import { formatTugNumber, pick, random, shuffle, type Exercise } from './exerciseKit';
import { LENGTH_SUBTOPICS } from './lengthTopics';
import { WEIGHT_SUBTOPICS } from './weightTopics';
import type { QuestionArt } from './questionArt';

export const TUG_TOPICS = [
  { id: 'practice', label: 'ฝึกคำนวณตามหมวด', operations: CONFIG.QUESTION_OPS },
  { id: 'numbers', label: 'จำนวนนับไม่เกิน 100,000' },
  { id: 'add-sub', label: 'การบวกและการลบจำนวนนับไม่เกิน 100,000', operations: ['add', 'sub'] },
  { id: 'time', label: 'เวลา' },
  { id: 'geometry', label: 'รูปเรขาคณิต' },
  { id: 'data', label: 'ตารางทางเดียว' },
  { id: 'fractions', label: 'เศษส่วน' },
  { id: 'multiply', label: 'การคูณ', operations: ['mul'] },
  { id: 'divide', label: 'การหาร', operations: ['div'] },
  { id: 'length', label: 'การวัดความยาว', subtopics: LENGTH_SUBTOPICS },
  { id: 'weight', label: 'การวัดน้ำหนัก', subtopics: WEIGHT_SUBTOPICS },
  { id: 'volume', label: 'การวัดปริมาตร' },
  { id: 'money', label: 'เงินและบันทึกรายรับรายจ่าย' },
  { id: 'mixed', label: 'การบวก ลบ คูณ หารระคน', operations: CONFIG.QUESTION_OPS },
] as const satisfies readonly { id: string; label: string; operations?: readonly MathOp[]; subtopics?: readonly { id: string; label: string }[] }[];

export type TopicId = (typeof TUG_TOPICS)[number]['id'];
export type QuestionFormat = 'equation' | 'word' | 'both';
export type TugQuestionSettings = { topic: TopicId; operations: readonly MathOp[]; format: QuestionFormat; subtopics: readonly string[] };
export type TugQuestion = {
  label: string;
  answer: number;
  choices: number[];
  // คำตอบแบบข้อความ: choices/answer เป็นลำดับ (index) ของข้อความในอาร์เรย์นี้
  choiceLabels?: readonly string[];
  graphic?: 'rectangle' | 'square' | 'triangle';
  art?: QuestionArt; // ภาพประกอบ: ไม้บรรทัดวัดของ (ไปแสดงบนสนาม) หรือไอคอนของ (ใต้โจทย์)
  table?: readonly [string, number][];
  tableHeaders?: readonly [string, string];
};

const n = formatTugNumber;
export const tugChoiceLabel = (q: Pick<TugQuestion, 'choiceLabels'>, value: number) => q.choiceLabels?.[value] ?? formatTugNumber(value);
export { formatTugNumber };

export function topicOperations(id: TopicId): readonly MathOp[] {
  const topic = TUG_TOPICS.find((candidate) => candidate.id === id);
  return topic && 'operations' in topic ? topic.operations : [];
}

export function topicSubtopics(id: TopicId): readonly { id: string; label: string }[] {
  const topic = TUG_TOPICS.find((candidate) => candidate.id === id);
  return topic && 'subtopics' in topic ? topic.subtopics : [];
}

// ค่าเริ่มต้นของทั้งชักกะเย่อและ Math Monsters: บทที่ 9 การวัดความยาว เลือกทุกหัวข้อย่อย
export const DEFAULT_TOPIC: TopicId = 'length';
export function defaultQuestionSettings(): TugQuestionSettings {
  return { topic: DEFAULT_TOPIC, operations: topicOperations(DEFAULT_TOPIC), format: 'equation', subtopics: topicSubtopics(DEFAULT_TOPIC).map((subtopic) => subtopic.id) };
}

const words: Record<MathOp, (a: number, b: number) => string> = {
  add: (a, b) => `ห้องสมุดมีหนังสือ ${n(a)} เล่ม ได้เพิ่ม ${n(b)} เล่ม ตอนนี้มีกี่เล่ม`,
  sub: (a, b) => `ร้านค้ามีสมุด ${n(a)} เล่ม ขายไป ${n(b)} เล่ม เหลือกี่เล่ม`,
  mul: (a, b) => `มีดินสอ ${n(a)} กล่อง กล่องละ ${n(b)} แท่ง รวมกี่แท่ง`,
  div: (a, b) => `แบ่งสติกเกอร์ ${n(a)} ดวงให้เด็ก ${n(b)} คนเท่า ๆ กัน แต่ละคนได้กี่ดวง`,
};

function arithmetic(topic: TopicId, op: MathOp, word: boolean): Exercise {
  const chapter = topic !== 'practice';
  let a = random(2, chapter ? 999 : 20);
  let b = random(2, 9);
  let answer: number;
  switch (op) {
    case 'add':
      a = random(10, chapter ? 80_000 : 99);
      b = random(2, chapter ? Math.min(40_000, 100_000 - a) : 99);
      answer = a + b;
      break;
    case 'sub':
      a = random(10, chapter ? 100_000 : 99);
      b = random(2, a);
      answer = a - b;
      break;
    case 'mul':
      if (chapter && Math.random() < 0.35) {
        a = random(10, 99);
        b = random(10, 99);
      }
      answer = a * b;
      break;
    case 'div':
      answer = a;
      a *= b;
      if (chapter && !word && Math.random() < 0.35) {
        const remainder = random(1, b - 1);
        return { label: `${n(a + remainder)} ÷ ${b} เหลือเศษเท่าไร`, answer: remainder };
      }
      break;
  }
  return { label: word ? words[op](a, b) : `${n(a)} ${OP_META[op].symbol} ${n(b)} = ?`, answer };
}

function mixed(ops: readonly MathOp[], word: boolean): Exercise {
  const first = pick(ops);
  const second = pick(ops);
  const result = random(2, 9) * 6;
  const parts: Record<MathOp, [number, number]> = {
    add: [result - 5, 5], sub: [result + 5, 5], mul: [result / 6, 6], div: [result * 3, 3],
  };
  const [a, b] = parts[first];
  const step: Record<MathOp, [number, number]> = {
    add: [4, result + 4], sub: [4, result - 4], mul: [3, result * 3], div: [3, result / 3],
  };
  const [c, answer] = step[second];
  const expression = `(${a} ${OP_META[first].symbol} ${b}) ${OP_META[second].symbol} ${c}`;
  const opening = {
    add: `ในกล่องมีสติกเกอร์ ${a} ดวง ใส่เพิ่ม ${b} ดวง`,
    sub: `ในกล่องมีสติกเกอร์ ${a} ดวง หยิบออก ${b} ดวง`,
    mul: `เทสติกเกอร์ ${a} ซอง ซองละ ${b} ดวง ลงในกล่อง`,
    div: `แบ่งสติกเกอร์ ${a} ดวงใส่ ${b} กล่องเท่า ๆ กัน แล้วเลือกมาหนึ่งกล่อง`,
  }[first];
  const action = { add: `ใส่เพิ่มอีก ${c} ดวง`, sub: `หยิบออกอีก ${c} ดวง`, mul: `เพิ่มจำนวนในกล่องเป็น ${c} เท่า`, div: `แบ่งที่มีใส่ ${c} ซองเท่า ๆ กัน` }[second];
  return { label: word ? `${opening} จากนั้น${action} ${second === 'div' ? 'แต่ละซองได้กี่ดวง' : 'สุดท้ายในกล่องมีกี่ดวง'}` : `${expression} = ?`, answer };
}

function chapterExercise(topic: TopicId): Exercise {
  const a = random(2, 9);
  const b = random(2, 9);
  switch (topic) {
    case 'numbers': {
      const digit = random(1, 9);
      const place = pick([10, 100, 1000, 10_000]);
      const number = random(0, Math.floor(99_999 / (place * 10))) * place * 10 + digit * place + random(0, place - 1);
      const label = { 10: 'สิบ', 100: 'ร้อย', 1000: 'พัน', 10000: 'หมื่น' }[place];
      return { label: `เลขโดดในหลัก${label}ของ ${n(number)} มีค่าเท่าไร`, answer: digit * place };
    }
    case 'time':
      return { label: `${a} ชั่วโมง ${b * 5} นาที คิดเป็นกี่นาที`, answer: a * 60 + b * 5 };
    case 'geometry':
      return pick<Exercise>([
        { label: 'รูปในภาพมีแกนสมมาตรกี่แกน', graphic: 'rectangle', answer: 2 },
        { label: 'รูปในภาพมีแกนสมมาตรกี่แกน', graphic: 'square', answer: 4 },
        { label: 'รูปในภาพมีแกนสมมาตรกี่แกน', graphic: 'triangle', answer: 1 },
      ]);
    case 'data': {
      // distinct values so the "ต่างกัน" questions never have answer 0
      const x = random(3, 20);
      let y = random(3, 20);
      while (y === x) y = random(3, 20);
      const z = random(3, 20);
      const days: [string, number][] = [['จันทร์', x], ['อังคาร', y]];
      const dayHeaders: [string, string] = ['วัน', 'จำนวนเล่ม'];
      const shopHeaders: [string, string] = ['สินค้า', 'จำนวนที่ขายได้'];
      const shop: [string, number][] = [['สมุด', x], ['ปากกา', y]];
      return pick<Exercise>([
        { label: 'สองวันอ่านหนังสือรวมกี่เล่ม', table: days, tableHeaders: dayHeaders, answer: x + y },
        { label: 'สองวันนี้อ่านหนังสือต่างกันกี่เล่ม', table: days, tableHeaders: dayHeaders, answer: Math.abs(x - y) },
        { label: 'สามวันอ่านหนังสือรวมกี่เล่ม', table: [['จันทร์', x], ['อังคาร', y], ['พุธ', z]], tableHeaders: dayHeaders, answer: x + y + z },
        { label: 'ร้านขายสมุดและปากการวมกันกี่ชิ้น', table: shop, tableHeaders: shopHeaders, answer: x + y },
        { label: 'ร้านขายสมุดและปากกาต่างกันกี่ชิ้น', table: shop, tableHeaders: shopHeaders, answer: Math.abs(x - y) },
      ]);
    }
    case 'fractions': {
      const d = a + b + 1;
      return { label: `${a}/${d} + ${b}/${d} เมื่อเขียนคำตอบโดยใช้ตัวส่วนเดิม ตัวเศษเป็นเท่าไร`, answer: a + b };
    }
    case 'volume':
      return { label: `น้ำ ${a} ลิตร ${b * 50} มิลลิลิตร รวมกี่มิลลิลิตร`, answer: a * 1000 + b * 50 };
    case 'money':
      return { label: `มีเงิน ${a * 20} บาท ซื้อสมุด ${b * 3} บาท เหลือเงินกี่บาท`, answer: a * 20 - b * 3 };
    default:
      return arithmetic('practice', 'add', false);
  }
}

// หัวข้อย่อยที่เลือกไว้ (ถ้าไม่มีเลยจะสุ่มทั้งบท)
function subtopicExercise(all: readonly { id: string; generate: () => Exercise }[], selected: readonly string[]): Exercise {
  const chosen = all.filter((subtopic) => selected.includes(subtopic.id));
  return pick(chosen.length ? chosen : all).generate();
}

export function makeTugQuestion({ topic, operations, format, subtopics }: TugQuestionSettings): TugQuestion {
  const allowed = topicOperations(topic);
  const requested = allowed.filter((op) => operations.includes(op));
  const ops = requested.length ? requested : allowed;
  const word = format === 'word' || (format === 'both' && Math.random() < 0.5);
  const exercise = topic === 'mixed' ? mixed(ops, word)
    : topic === 'length' ? subtopicExercise(LENGTH_SUBTOPICS, subtopics)
    : topic === 'weight' ? subtopicExercise(WEIGHT_SUBTOPICS, subtopics)
    : ops.length ? arithmetic(topic, pick(ops), word) : chapterExercise(topic);
  const { answer } = exercise;
  if (exercise.choiceLabels) return { ...exercise, choices: shuffle(exercise.choiceLabels.map((_, index) => index)) };
  const step = answer >= 2000 ? 100 : answer >= 100 ? 10 : 1;
  const low = Math.max(0, answer - random(0, Math.min(3, Math.floor(answer / step))) * step);
  const choices = shuffle(Array.from({ length: 4 }, (_, index) => low + index * step));
  return { ...exercise, choices };
}
