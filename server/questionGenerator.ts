import crypto from 'node:crypto';
import type { MathOp } from '../shared/config';
import type { QuestionPublic } from '../shared/types';

export interface ServerQuestion extends QuestionPublic {
  answer: number;
  answerIndex: number;
  operands: [number, number];
}

const MAX_NUMBER = 9999;

const RANGES: Record<MathOp, [number, number, number, number][]> = {
  add: [
    [10, 99, 10, 99],
    [100, 999, 100, 999],
    [1000, 4999, 1000, 4999],
  ],
  sub: [
    [10, 99, 10, 99],
    [100, 999, 100, 999],
    [1000, MAX_NUMBER, 1000, MAX_NUMBER],
  ],
  mul: [
    [2, 9, 2, 9],
    [10, 99, 2, 9],
    [100, 999, 2, 9],
  ],
  div: [
    [2, 9, 2, 9],
    [10, 99, 2, 9],
    [100, 999, 2, 9],
  ],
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

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function formatNumber(value: number): string {
  return value.toLocaleString('en-US');
}

function buildOperands(op: MathOp, difficulty: 1 | 2 | 3): [number, number, number] {
  const [aMin, aMax, bMin, bMax] = RANGES[op][difficulty - 1];
  let a = randInt(aMin, aMax);
  let b = randInt(bMin, bMax);

  if (op === 'add') {
    return [a, b, a + b];
  }
  if (op === 'sub') {
    while (a === b) {
      b = randInt(bMin, bMax);
    }
    if (a < b) {
      [a, b] = [b, a];
    }
    return [a, b, a - b];
  }
  if (op === 'mul') {
    return [a, b, a * b];
  }
  // div: dividend = quotient * divisor
  return [a * b, b, a];
}

function makeChoices(answer: number): { choices: number[]; answerIndex: number } {
  const set = new Set<number>([answer]);
  const offsets = shuffle([1, -1, 2, -2, 10, -10, 20, -20, 100, -100, 3, -3, 5, -5]);

  for (const off of offsets) {
    const c = answer + off;
    if (c >= 0 && c <= MAX_NUMBER && !set.has(c)) {
      set.add(c);
      if (set.size === 4) break;
    }
  }
  let fallback = 1;
  while (set.size < 4) {
    if (!set.has(answer + fallback)) set.add(answer + fallback);
    fallback++;
  }

  const choices = shuffle(Array.from(set));
  const answerIndex = choices.indexOf(answer);
  return { choices, answerIndex };
}

export function generateQuestion(allowedOps: MathOp[], difficulty: 1 | 2 | 3): ServerQuestion {
  const ops = allowedOps.length > 0 ? allowedOps : (['add'] as MathOp[]);
  const op = ops[randInt(0, ops.length - 1)];
  const [a, b, answer] = buildOperands(op, difficulty);
  const templates = TEMPLATES[op];
  const tpl = templates[randInt(0, templates.length - 1)];
  const question = tpl(formatNumber(a), formatNumber(b));
  const { choices, answerIndex } = makeChoices(answer);

  return {
    id: crypto.randomUUID(),
    question,
    choices,
    answer,
    answerIndex,
    operands: [a, b],
    op,
    difficulty,
  };
}

export function toPublicQuestion(q: ServerQuestion): QuestionPublic {
  return {
    id: q.id,
    question: q.question,
    choices: q.choices,
    op: q.op,
    difficulty: q.difficulty,
  };
}
