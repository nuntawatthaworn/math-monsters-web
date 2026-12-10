import { formatTugNumber as n, pick, random, shuffle, type Exercise } from './exerciseKit';
import type { QuestionArt } from './questionArt';

// 9.6 การเปรียบเทียบความยาว (แบบฝึกหัด สสวท. ป.3 เล่ม 2 หน้า 58-59) ข้อ 1 เลือกสิ่งที่ยาว/สูงกว่า ข้อ 2 เติมคำเปรียบเทียบ
// ทุกค่าเก็บเป็นหน่วยเล็กสุดของตระกูลหน่วย (มม. / ซม. / ม.) แล้วเขียนออกมาคนละรูปแบบ ผู้เล่นต้องแปลงหน่วยก่อนเทียบ
type Family = { small: string; big: string; per: number; min: number; long: readonly string[]; tall: readonly string[]; tallMax: number; max: number };
const FAMILIES: readonly Family[] = [
  { small: 'มิลลิเมตร', big: 'เซนติเมตร', per: 10, min: 11, max: 99, tallMax: 99,
    long: ['มดแดง', 'หนอนคืบ', 'เมล็ดถั่วแดง', 'เมล็ดถั่วเขียว', 'คลิปหนีบกระดาษ', 'ตะปู'], tall: ['ต้นกล้าถั่วงอก', 'แท่งดินสอสั้น', 'ฝาขวดน้ำ'] },
  { small: 'เซนติเมตร', big: 'เมตร', per: 100, min: 120, max: 2500, tallMax: 2500,
    long: ['รถกระบะ', 'รถบรรทุก', 'รถประจำทาง', 'เรือประมง'], tall: ['อาคารเรียน', 'เสาธง', 'ต้นมะพร้าว', 'เสาไฟฟ้า', 'หอนาฬิกา'] },
  { small: 'เมตร', big: 'กิโลเมตร', per: 1000, min: 1010, max: 9990, tallMax: 3990,
    long: ['สะพานข้ามแม่น้ำ', 'ถนนหน้าโรงเรียน', 'เขื่อน', 'อุโมงค์รถไฟ', 'ทางเดินในสวนสาธารณะ'], tall: ['ภูเขาลูกเล็ก', 'ยอดดอย', 'น้ำตกใหญ่'] },
];

// รูปแบบที่เขียนค่า v ได้: หน่วยเล็กล้วน, หน่วยใหญ่ + เศษ, หรือหน่วยใหญ่ล้วน (เมื่อหารลงตัว) มีอย่างน้อย 2 แบบเสมอเพราะ v > per
function forms(f: Family, v: number): string[] {
  const big = Math.floor(v / f.per);
  const rest = v % f.per;
  return [`${n(v)} ${f.small}`, rest ? `${n(big)} ${f.big} ${n(rest)} ${f.small}` : `${n(big)} ${f.big}`];
}

type Pair = { family: Family; attr: 'ยาว' | 'สูง'; names: [string, string]; amounts: [string, string]; sign: number };

function makePair(allowEqual: boolean): Pair {
  const family = pick(FAMILIES);
  const attr = pick(['ยาว', 'สูง'] as const);
  const max = attr === 'สูง' ? family.tallMax : family.max;
  const equal = allowEqual && Math.random() < 0.3;
  const a = random(family.min, max);
  let b = a;
  // ไม่เท่ากัน: ให้ใกล้กันบ้างเพื่อให้ดูเลขหน้าอย่างเดียวแล้วตอบผิด
  while (!equal && b === a) b = random(family.min, max);
  if (!equal && Math.random() < 0.5) b = Math.min(max, Math.max(family.min, a + pick([-1, 1]) * random(1, Math.ceil((max - family.min) / 10))));
  if (!equal && b === a) b = a < max ? a + 1 : a - 1;
  const fa = forms(family, a);
  const fb = forms(family, b);
  // เขียนสองค่าคนละรูปแบบเสมอ (คนละแบบ = ต้องแปลงหน่วย) ยกเว้นบางครั้งที่ไม่เท่ากันจึงใช้แบบเดียวกันได้
  const ia = random(0, 1);
  const ib = equal || Math.random() < 0.8 ? 1 - ia : random(0, 1);
  const names = shuffle([...(attr === 'ยาว' ? family.long : family.tall)]).slice(0, 2) as [string, string];
  return { family, attr, names, amounts: [fa[Math.min(ia, fa.length - 1)], fb[Math.min(ib, fb.length - 1)]], sign: Math.sign(a - b) };
}

// ข้อ 1: เลือกสิ่งที่ยาว/สูงกว่า (ไม่เท่ากันเสมอ)
export function compareLonger(): Exercise {
  const { attr, names, amounts, sign } = makePair(false);
  const choiceLabels = names.map((name, i) => `${name}${attr} ${amounts[i]}`);
  const art: QuestionArt = { kind: 'items', items: names };
  return { label: `สิ่งใดมีความ${attr}มากกว่า`, choiceLabels, answer: sign > 0 ? 0 : 1, art };
}

// ข้อ 2: เติมคำ ยาวกว่า/สั้นกว่า/ยาวเท่ากับ หรือ สูงกว่า/เตี้ยกว่า/สูงเท่ากับ
export function compareWord(): Exercise {
  const { attr, names, amounts, sign } = makePair(true);
  const choiceLabels = attr === 'ยาว' ? ['ยาวกว่า', 'สั้นกว่า', 'ยาวเท่ากับ'] : ['สูงกว่า', 'เตี้ยกว่า', 'สูงเท่ากับ'];
  return {
    label: `${names[0]}${attr} ${amounts[0]} ${names[1]}${attr} ${amounts[1]} เติมคำ: ${names[0]} ______ ${names[1]}`,
    choiceLabels,
    answer: sign > 0 ? 0 : sign < 0 ? 1 : 2,
    art: { kind: 'items', items: names },
  };
}

export const compare = (): Exercise => (Math.random() < 0.5 ? compareLonger() : compareWord());
