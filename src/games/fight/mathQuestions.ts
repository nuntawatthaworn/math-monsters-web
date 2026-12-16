import type { MathOp } from '../../../shared/config';

// พอร์ตตรรกะจาก server/questionGenerator.ts (บวก ลบ คูณ หาร) มาเป็นฟังก์ชันล้วนฝั่ง client
// เหตุผลที่ไม่ import ตรง: ไฟล์นั้นดึง node:crypto ซึ่งเข้า bundle ของเบราว์เซอร์ไม่ได้
// shortcut: ถ้า server/questionGenerator.ts เปลี่ยน ต้องแก้ตามที่นี่ด้วย, ย้ายไป shared/ เมื่อเกมอื่นต้องใช้
export type FightQuestion = { label: string; choices: number[]; choiceLabels?: string[]; answer: number; answerIndex: number; op: MathOp; operands: [number, number]; translation?: string };

const MAX_NUMBER = 9999;
const RECENT_QUESTIONS = 8;
const ADD_SUB_BANK_SIZE = 3_000;
const TIMES_TABLE_LIMIT = 12;
type Operands = [number, number];

const RANGES: Record<MathOp, [number, number, number, number][]> = {
  add: [[10, 99, 10, 99], [100, 999, 100, 999], [1000, 4999, 1000, 4999]],
  sub: [[10, 99, 10, 99], [100, 999, 100, 999], [1000, MAX_NUMBER, 1000, MAX_NUMBER]],
  mul: [[2, 99, 2, TIMES_TABLE_LIMIT], [10, 99, 2, 9], [100, 999, 2, 9]],
  div: [[2, 99, 2, TIMES_TABLE_LIMIT], [10, 99, 2, 9], [100, 999, 2, 9]],
};

const TEMPLATES: Record<MathOp, ((a: string, b: string) => string)[]> = {
  add: [
    (a, b) => `${a} + ${b} = ?`,
    (a, b) => `แม่ค้าขายส้มได้ ${a} ผล และขายมะม่วงได้ ${b} ผล รวมขายผลไม้ได้กี่ผล`,
    (a, b) => `ห้องสมุดมีหนังสือ ${a} เล่ม ได้เพิ่มอีก ${b} เล่ม ตอนนี้มีหนังสือกี่เล่ม`,
    (a, b) => `ทีมสีฟ้าได้ ${a} คะแนนในรอบแรก และ ${b} คะแนนในรอบสอง รวมได้กี่คะแนน`,
  ],
  sub: [
    (a, b) => `${a} − ${b} = ?`,
    (a, b) => `ในกล่องมีลูกอม ${a} เม็ด แบ่งให้เพื่อนไป ${b} เม็ด เหลือลูกอมกี่เม็ด`,
    (a, b) => `รถทัวร์มีผู้โดยสาร ${a} คน ลงที่สถานี ${b} คน เหลือผู้โดยสารกี่คน`,
    (a, b) => `ร้านค้ามีดินสอ ${a} แท่ง ขายไป ${b} แท่ง เหลือดินสอกี่แท่ง`,
  ],
  mul: [
    (a, b) => `${a} × ${b} = ?`,
    (a, b) => `ขนมถุงละ ${a} ชิ้น ซื้อมา ${b} ถุง รวมมีขนมกี่ชิ้น`,
    (a, b) => `ปลูกต้นไม้แถวละ ${a} ต้น จำนวน ${b} แถว ปลูกต้นไม้ทั้งหมดกี่ต้น`,
    (a, b) => `สมุดราคาเล่มละ ${a} บาท ซื้อ ${b} เล่ม ต้องจ่ายกี่บาท`,
  ],
  div: [
    (a, b) => `${a} ÷ ${b} = ?`,
    (a, b) => `มีลูกแก้ว ${a} ลูก แบ่งใส่ถุง ${b} ถุง ถุงละเท่าๆ กัน ได้ถุงละกี่ลูก`,
    (a, b) => `มีดินสอ ${a} แท่ง แบ่งให้นักเรียน ${b} คนเท่าๆ กัน จะได้คนละกี่แท่ง`,
    (a, b) => `มีต้นกล้า ${a} ต้น ปลูกในแปลง ${b} แปลงเท่าๆ กัน จะได้แปลงละกี่ต้น`,
  ],
};

const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T,>(items: readonly T[]) => items[randInt(0, items.length - 1)];

export const formatNumber = (value: number) => value.toLocaleString('en-US');

function solveOperands(op: MathOp, a: number, b: number): [number, number, number] {
  if (op === 'add') return [a, b, a + b];
  if (op === 'sub') return a > b ? [a, b, a - b] : [b, a, b - a];
  if (op === 'mul') return [a, b, a * b];
  // div: ตัวตั้ง = ผลหาร × ตัวหาร
  return [a * b, b, a];
}

function buildOperands(op: MathOp, difficulty: 1 | 2 | 3): [number, number, number] {
  const [aMin, aMax, bMin, bMax] = RANGES[op][difficulty - 1];
  const a = randInt(aMin, aMax);
  let b = randInt(bMin, bMax);
  while (op === 'sub' && a === b) b = randInt(bMin, bMax);
  return solveOperands(op, a, b);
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

function makeQuestion(op: MathOp, [a, b, answer]: [number, number, number]): FightQuestion {
  const [equation, ...stories] = TEMPLATES[op];
  const template = Math.random() < 0.5 ? equation : pick(stories);
  const label = template(formatNumber(a), formatNumber(b));
  const choices = makeChoices(answer);
  return { label, choices, answer, answerIndex: choices.indexOf(answer), op, operands: [a, b] };
}

export function generateFightQuestion(ops: readonly MathOp[], difficulty: 1 | 2 | 3 = 1): FightQuestion {
  const op = ops.length > 0 ? pick(ops) : 'add';
  return makeQuestion(op, buildOperands(op, difficulty));
}

function levelOnePairs(op: MathOp) {
  const pairs: Operands[] = [];
  const [aMin, aMax, bMin, bMax] = RANGES[op][0];
  for (let a = aMin; a <= aMax; a++) {
    const end = op === 'div' ? bMax : Math.min(bMax, op === 'sub' ? a - 1 : a);
    for (let b = bMin; b <= end; b++) pairs.push([a, b]);
  }
  if ((op === 'add' || op === 'sub') && pairs.length > ADD_SUB_BANK_SIZE) {
    // กระจายคู่ที่เก็บไว้ตลอดช่วงเลขสองหลัก
    const step = (pairs.length - 1) / (ADD_SUB_BANK_SIZE - 1);
    return Array.from({ length: ADD_SUB_BANK_SIZE }, (_, i) => pairs[Math.round(i * step)]);
  }
  return pairs;
}

const LEVEL_ONE_PAIRS: Record<MathOp, readonly Operands[]> = {
  add: levelOnePairs('add'),
  sub: levelOnePairs('sub'),
  mul: levelOnePairs('mul'),
  div: levelOnePairs('div'),
};

function shuffledPairs(op: MathOp, recent: readonly Operands[]): Operands[] {
  const fresh = LEVEL_ONE_PAIRS[op].filter((pair) => !recent.includes(pair));
  for (let i = fresh.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [fresh[i], fresh[j]] = [fresh[j], fresh[i]];
  }
  if (op === 'add' || op === 'sub') return fresh;

  const table: Operands[] = [];
  const extended: Operands[] = [];
  for (const pair of fresh) {
    (pair[0] <= TIMES_TABLE_LIMIT ? table : extended).push(pair);
  }
  // สลับโจทย์แม่ 2–12 กับโจทย์ชุดขยายขณะที่ยังมีทั้งสองแบบ
  const alternating: Operands[] = [];
  while (table.length > 0 && extended.length > 0) alternating.push(extended.pop()!, table.pop()!);
  return [...table, ...extended, ...alternating];
}

/** ทั้งสองฝั่งสุ่มจากชุดเดียวกัน และใช้แต่ละคู่ตัวเลขเพียงครั้งเดียวก่อนขึ้นชุดใหม่ */
export function createFightQuestionGenerator(ops: readonly [MathOp, ...MathOp[]]): () => FightQuestion;
export function createFightQuestionGenerator(ops: readonly MathOp[]): () => FightQuestion | null;
export function createFightQuestionGenerator(ops: readonly MathOp[]): () => FightQuestion | null {
  if (ops.length === 0) return () => null;
  const remaining: Record<MathOp, Operands[]> = { add: [], sub: [], mul: [], div: [] };
  const recent: Record<MathOp, Operands[]> = { add: [], sub: [], mul: [], div: [] };

  return () => {
    const op = pick(ops);
    const latest = recent[op];
    const pool = remaining[op];
    if (pool.length === 0) {
      // เก็บข้อท้ายชุดก่อนหน้าไว้ล่างสุด ให้สุ่มข้ออื่นก่อนเมื่อขึ้นชุดใหม่
      pool.push(...[...latest].reverse(), ...shuffledPairs(op, latest));
    }
    const pair = pool.pop()!;
    latest.push(pair);
    if (latest.length > RECENT_QUESTIONS) latest.shift();

    const [a, b] = pair;
    const swap = (op === 'add' || op === 'mul') && Math.random() < 0.5;
    return makeQuestion(op, swap ? solveOperands(op, b, a) : solveOperands(op, a, b));
  };
}
