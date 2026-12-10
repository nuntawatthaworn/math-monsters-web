import type { MathOp } from '../../../shared/config';

// พอร์ตตรรกะจาก server/questionGenerator.ts (บวก ลบ คูณ หาร) มาเป็นฟังก์ชันล้วนฝั่ง client
// เหตุผลที่ไม่ import ตรง: ไฟล์นั้นดึง node:crypto ซึ่งเข้า bundle ของเบราว์เซอร์ไม่ได้
// shortcut: ถ้า server/questionGenerator.ts เปลี่ยน ต้องแก้ตามที่นี่ด้วย, ย้ายไป shared/ เมื่อเกมอื่นต้องใช้
export type FightQuestion = { label: string; choices: number[]; answer: number; op: MathOp; operands: [number, number] };

const MAX_NUMBER = 9999;

const RANGES: Record<MathOp, [number, number, number, number][]> = {
  add: [[10, 99, 10, 99], [100, 999, 100, 999], [1000, 4999, 1000, 4999]],
  sub: [[10, 99, 10, 99], [100, 999, 100, 999], [1000, MAX_NUMBER, 1000, MAX_NUMBER]],
  mul: [[2, 9, 2, 9], [10, 99, 2, 9], [100, 999, 2, 9]],
  div: [[2, 9, 2, 9], [10, 99, 2, 9], [100, 999, 2, 9]],
};

const TEMPLATES: Record<MathOp, ((a: string, b: string) => string)[]> = {
  add: [
    (a, b) => `${a} + ${b} = ?`,
    (a, b) => `แม่ค้าขายส้มได้ ${a} ผล และขายมะม่วงได้ ${b} ผล รวมขายผลไม้ได้กี่ผล`,
  ],
  sub: [
    (a, b) => `${a} − ${b} = ?`,
    (a, b) => `ในกล่องมีลูกอม ${a} เม็ด แบ่งให้เพื่อนไป ${b} เม็ด เหลือลูกอมกี่เม็ด`,
  ],
  mul: [
    (a, b) => `${a} × ${b} = ?`,
    (a, b) => `ขนมถุงละ ${a} ชิ้น ซื้อมา ${b} ถุง รวมมีขนมกี่ชิ้น`,
  ],
  div: [
    (a, b) => `${a} ÷ ${b} = ?`,
    (a, b) => `มีลูกแก้ว ${a} ลูก แบ่งใส่ถุง ${b} ถุง ถุงละเท่าๆ กัน ได้ถุงละกี่ลูก`,
  ],
};

const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T,>(items: readonly T[]) => items[randInt(0, items.length - 1)];

export const formatNumber = (value: number) => value.toLocaleString('en-US');

function buildOperands(op: MathOp, difficulty: 1 | 2 | 3): [number, number, number] {
  const [aMin, aMax, bMin, bMax] = RANGES[op][difficulty - 1];
  let a = randInt(aMin, aMax);
  let b = randInt(bMin, bMax);
  if (op === 'add') return [a, b, a + b];
  if (op === 'sub') {
    while (a === b) b = randInt(bMin, bMax);
    if (a < b) [a, b] = [b, a];
    return [a, b, a - b];
  }
  if (op === 'mul') return [a, b, a * b];
  // div: ตัวตั้ง = ผลหาร × ตัวหาร
  return [a * b, b, a];
}

function makeChoices(answer: number): number[] {
  const set = new Set<number>([answer]);
  const offsets = [1, -1, 2, -2, 10, -10, 20, -20, 100, -100, 3, -3, 5, -5].sort(() => Math.random() - 0.5);
  for (const off of offsets) {
    const c = answer + off;
    if (c >= 0 && c <= MAX_NUMBER && !set.has(c)) {
      set.add(c);
      if (set.size === 4) break;
    }
  }
  for (let fallback = 1; set.size < 4; fallback++) set.add(answer + fallback);
  return Array.from(set).sort(() => Math.random() - 0.5);
}

/** สุ่มโจทย์จากหมวดที่เลือก (ถ้าไม่มีให้ใช้บวก) */
export function generateFightQuestion(ops: readonly MathOp[], difficulty: 1 | 2 | 3 = 1): FightQuestion {
  const op = ops.length > 0 ? pick(ops) : 'add';
  const [a, b, answer] = buildOperands(op, difficulty);
  const label = pick(TEMPLATES[op])(formatNumber(a), formatNumber(b));
  return { label, choices: makeChoices(answer), answer, op, operands: [a, b] };
}
