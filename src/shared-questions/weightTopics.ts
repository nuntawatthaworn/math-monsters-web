import { formatTugNumber as n, pick, random, shuffle, type Exercise } from './exerciseKit';

// บทที่ 10 การวัดน้ำหนัก (แบบฝึกหัด สสวท. ป.3 เล่ม 2 หน้า 75-109) ทุกค่าเก็บเป็นกรัม แล้วเขียนเป็นกิโลกรัม/ตันกับเศษ
// ไม่ใช้ทศนิยมและข้อที่ตรวจกับหนังสือไม่ได้ถูกตัดออก (ดู docs/ch10-spec.md ข้อ 7-8)
export type WeightSubtopic = { id: string; label: string; generate: () => Exercise };

// น้ำหนักเป็นข้อความ: 46,700 ก. → "46 กิโลกรัม 700 กรัม", 1,700,000 ก. → "1 ตัน 700 กิโลกรัม"
export function weightText(grams: number): string {
  const tons = Math.floor(grams / 1_000_000);
  const kg = Math.floor(grams / 1000) % 1000;
  const rest = grams % 1000;
  const parts = [tons && `${tons} ตัน`, kg && `${kg} กิโลกรัม`, rest && `${rest} กรัม`].filter(Boolean);
  return parts.length ? parts.join(' ') : '0 กรัม';
}

// หน้าปัดเข็ม (10.1): สเกลช่วง 10 กก. เริ่มที่เลขกิโลกรัมหลักสิบ ขีดละ 100 กรัม เข็มชี้ค่าที่เป็นคำตอบ
export const dialWindowKg = (grams: number) => Math.floor(Math.floor(grams / 1000) / 10) * 10;
export const dialLabel = (grams: number) => `${Math.floor(grams / 1000)} กิโลกรัม ${Math.floor(grams / 100) % 10} ขีด`;

// 10.1 แบบฝึกอ่านเข็มหน้าปัด: ตัวลวงต่างจากค่าที่เข็มชี้ ±1 ขีด (100 ก.) หรือ ±1 กก. จึงไม่มีตัวลวงซ้ำค่าที่เข็มชี้
function dialRead(): Exercise {
  const grams = random(2, 60) * 1000 + random(0, 9) * 100;
  const values = shuffle([grams, ...shuffle([grams + 100, grams - 100, grams + 1000, grams - 1000]).slice(0, 3)]);
  return { label: 'เข็มหน้าปัดชี้น้ำหนักเท่าไร', choiceLabels: values.map((value) => dialLabel(value)), answer: values.indexOf(grams), art: { kind: 'dial', grams } };
}

// จอดิจิทัล (10.1): ตัวเลขกิโลกรัม ทศนิยมหนึ่งตำแหน่งเป็นขีด เช่น 52.9 = 52 กก. 9 ขีด
export const digitalText = (grams: number) => `${Math.floor(grams / 1000)}.${Math.floor(grams / 100) % 10}`;

function digitalRead(): Exercise {
  const grams = random(2, 60) * 1000 + random(0, 9) * 100;
  const values = shuffle([grams, ...shuffle([grams + 100, grams - 100, grams + 1000, grams - 1000]).slice(0, 3)]);
  return { label: 'จอดิจิทัลแสดงน้ำหนักเท่าไร', choiceLabels: values.map((value) => dialLabel(value)), answer: values.indexOf(grams), art: { kind: 'digital', grams } };
}

// 10.1 อ่านน้ำหนักเป็นกิโลกรัมและขีด กิโลกรัมและกรัม (ข้อความล้วน)
function read(): Exercise {
  const picked = Math.random();
  if (picked < 0.35) return dialRead();
  if (picked < 0.7) return digitalRead();
  const kg = random(2, 60);
  const hecto = random(1, 9);
  return pick<Exercise>([
    { label: `${kg} กิโลกรัม ${hecto} ขีด เท่ากับกี่กรัม`, answer: kg * 1000 + hecto * 100 },
    { label: `${kg} กิโลกรัม ${hecto} ขีด เท่ากับกี่ขีด`, answer: kg * 10 + hecto },
    { label: `${n(kg * 1000 + hecto * 100)} กรัม เท่ากับกี่กิโลกรัม (ไม่รวมกรัมที่เหลือ)`, answer: kg },
  ]);
}

// 10.2 เลือกเครื่องชั่งที่เหมาะสม: ตัวลวงคือเครื่องที่ความจุไม่พอ ตัวเลือกจึงมีเครื่องที่ใช้ได้เพียงเครื่องเดียว
// ความจุจากป้ายในหนังสือ (กรัม) เครื่อง C และ D ไม่มีป้ายที่อ่านได้จึงไม่ใช้
const SCALES = { A: 2_000_000, B: 50_000, E: 300_000, F: 3_000, G: 200_000 } as const;
type ScaleLetter = keyof typeof SCALES;
// เฉลยตามภาพหน้า 79 (ข้อ 10.2 ส่วนที่ 1): ตัวลวงทุกตัวความจุน้อยกว่าน้ำหนักของ จึงมีเครื่องที่ใช้ได้เพียงเครื่องเดียวในตัวเลือก
// เลือกเครื่องตามเฉลย: ใบบัว G, สับปะรด B (เฉลยมี B, D, E เลือก B), ทอนเหล็ก A
// ข้อที่เฉลยใช้เครื่อง C หรือ D (ไม่มีป้ายความจุ) ยังไม่ลงทะเบียน รอผู้ใช้ตัดสิน
const SCALE_ITEMS: readonly [string, number, ScaleLetter][] = [
  ['ใบบัว 1 ใบ', 24_800, 'G'], ['สับปะรด 1 ลูก', 46_700, 'B'], ['ทอนเหล็ก 1 ท่อน', 1_700_000, 'A'],
];

// 10.2 ส่วนที่ 1–2 เลือกเครื่องชั่ง ส่วนที่ 3 เติมหน่วย
function scale(): Exercise {
  return Math.random() < 0.5 ? pickScale() : unitFill();
}

function pickScale(): Exercise {
  const [item, grams, key] = pick(SCALE_ITEMS);
  const misfit = (Object.keys(SCALES) as ScaleLetter[]).filter((letter) => SCALES[letter] < grams);
  const chosen = shuffle([key, ...shuffle(misfit).slice(0, 3)]);
  return {
    label: `ชั่ง${item} หนัก ${weightText(grams)} ควรใช้เครื่องชั่งใด`,
    choiceLabels: chosen,
    answer: chosen.indexOf(key),
    art: { kind: 'dials', dials: chosen.map((letter) => ({ letter, capacity: `ความจุ ${n(SCALES[letter] / 1000)} กก.` })) },
  };
}

// 10.3 ส่วนที่ 1 จับคู่น้ำหนักกับสิ่งของ (ภาพหน้า 82) ถามทีละน้ำหนัก ตัวเลือกคือสี่สิ่งของ
const MATCH: readonly [string, string][] = [
  ['1 กิโลกรัม', 'ตะกร้าแอปเปิล'], ['7 กิโลกรัม', 'ยาง'], ['2 ขีด', 'แอปเปิลหนึ่งผล'], ['5 ขีด', 'หนังสือพิมพ์'],
];
function matchWeight(): Exercise {
  const [weight, item] = pick(MATCH);
  const names = shuffle(MATCH.map(([, name]) => name));
  return { label: `น้ำหนัก ${weight} ควรเป็นของชิ้นใด`, choiceLabels: names, answer: names.indexOf(item) };
}

// 10.4 ส่วนที่ 2 ทับ × สิ่งที่น้ำหนักใกล้เคียง (ภาพหน้า 83): ในแต่ละแถวมีเพียงสิ่งที่ถูกทับหนึ่งชิ้น
const CROSS: readonly [string, string, readonly string[]][] = [
  ['5 ขีด', 'หัวหอม 2 หัว', ['เค้ก 1 ชิ้น', 'แตงโม 1 ลูก']],
  ['2 กิโลกรัม', 'ทุเรียน 1 ลูก', ['ป๊อปคอร์น 1 ถุง', 'นม 1 กล่อง']],
  ['12 ขีด', 'ขวดน้ำอัดลม 1 ขวด', ['เก้าอี้ 1 ตัว', 'โต๊ะ 1 ตัว']],
  ['3,750 กิโลกรัม', 'รถตัก 1 คัน', ['มอเตอร์ไซค์ 1 คัน', 'จักรยาน 1 คัน']],
];
function closeTo(): Exercise {
  const [weight, item, others] = pick(CROSS);
  const names = shuffle([item, ...others]);
  return { label: `ของชิ้นใดมีน้ำหนักใกล้เคียงกับ ${weight}`, choiceLabels: names, answer: names.indexOf(item) };
}

// 10.2 ส่วนที่ 3 เติมหน่วยให้น้ำหนัก (หนังสือหน้า 81) เฉลยตามหนังสือ
const UNITS = ['กรัม', 'ขีด', 'กิโลกรัม', 'ตัน'];
const UNIT_ITEMS: readonly [string, string][] = [
  ['แปรงหวีผมหนัก 215', 'กรัม'], ['มังคุดสองผลหนัก 2', 'ขีด'], ['กระเป๋านักเรียนหนัก 1,120', 'กรัม'], ['เค้กวันเกิดหนัก 9', 'ขีด'],
  ['วัวหนัก 130', 'กิโลกรัม'], ['น้ำมันพืชสองขวดหนัก 2,350', 'กรัม'], ['รถบรรทุกทรายหนัก 3,105', 'กิโลกรัม'], ['ขนมปังหนัก 220', 'กรัม'],
  ['ช้างหนัก 3 ตัน 145', 'กิโลกรัม'],
];
function unitFill(): Exercise {
  const [phrase, unit] = pick(UNIT_ITEMS);
  return { label: `${phrase} ควรเติมหน่วยใด`, choiceLabels: UNITS, answer: UNITS.indexOf(unit) };
}

function estimate(): Exercise {
  return pick<() => Exercise>([matchWeight, closeTo])();
}

// 10.4, 10.5 ความสัมพันธ์ระหว่างกรัม กิโลกรัม ตัน (1 กก. = 1,000 ก., 1 ตัน = 1,000 กก.) เศษเป็น 1–999 เสมอ
function convert(): Exercise {
  const big = random(1, 90);
  const small = random(1, 999);
  const kg = random(1, 9);
  const grams = random(1, 99) * 1000 + small;
  const ton = big * 1000 + small;
  return pick<Exercise>([
    { label: `${n(grams)} กรัม เท่ากับกี่กิโลกรัม (ไม่รวมกรัมที่เหลือ)`, answer: Math.floor(grams / 1000) },
    { label: `${n(grams)} กรัม เท่ากับ ${Math.floor(grams / 1000)} กิโลกรัม กับกี่กรัม`, answer: small },
    { label: `${kg} กิโลกรัม ${small} กรัม เท่ากับกี่กรัม`, answer: kg * 1000 + small },
    { label: `${n(ton)} กิโลกรัม เท่ากับกี่ตัน (ไม่รวมกิโลกรัมที่เหลือ)`, answer: big },
    { label: `${n(ton)} กิโลกรัม เท่ากับ ${big} ตัน กับกี่กิโลกรัม`, answer: small },
    { label: `${big} ตัน ${small} กิโลกรัม เท่ากับกี่กิโลกรัม`, answer: ton },
  ]);
}

// 10.6 การเปรียบเทียบน้ำหนัก: เติมคำ มากกว่า/น้อยกว่า/เท่ากับ โดยเขียนคนละหน่วยให้ต้องแปลงก่อน
function compareWord(): Exercise {
  const a = random(100, 30_000);
  let b = a;
  if (Math.random() >= 0.25) while (b === a) b = random(100, 30_000);
  const fa = pick([`${n(a)} กรัม`, weightText(a)]);
  const fb = pick([`${n(b)} กรัม`, weightText(b)]);
  const sign = Math.sign(a - b);
  return {
    label: `เติมคำ: ${fa} ______ ${fb}`,
    choiceLabels: ['มากกว่า', 'น้อยกว่า', 'เท่ากับ'],
    answer: sign > 0 ? 0 : sign < 0 ? 1 : 2,
  };
}

// 10.6 ข้อเลือกชิ้นที่หนักที่สุด/เบาที่สุดจากสามชิ้น (น้ำหนักไม่ซ้ำกัน)
function extreme(): Exercise {
  const base = random(1, 30) * 100;
  const weights = shuffle([base, base + random(1, 4) * 100, base + random(5, 9) * 100]);
  const heaviest = Math.random() < 0.5;
  const target = heaviest ? Math.max(...weights) : Math.min(...weights);
  return {
    label: `ของ A B C ชิ้นใดมี${heaviest ? 'น้ำหนักมากที่สุด' : 'น้ำหนักน้อยที่สุด'}`,
    choiceLabels: ['A', 'B', 'C'].map((letter, i) => `${letter} หนัก ${weightText(weights[i])}`),
    answer: weights.indexOf(target),
  };
}

export const compare = (): Exercise => (Math.random() < 0.5 ? compareWord() : extreme());

// 10.7 การบวกและการลบน้ำหนัก: กิโลกรัมกับกรัม (ผลเป็นกรัม) หรือตันกับกิโลกรัม (ผลเป็นกิโลกรัม)
function addSub(): Exercise {
  const kg1 = random(2, 50);
  const kg2 = random(2, 50);
  const g1 = random(0, 999);
  const g2 = random(0, 999);
  const t1 = random(1, 40);
  const t2 = random(1, 40);
  return pick<Exercise>([
    { label: `${kg1} กิโลกรัม ${g1} กรัม + ${kg2} กิโลกรัม ${g2} กรัม เท่ากับกี่กรัม`, answer: (kg1 + kg2) * 1000 + g1 + g2 },
    { label: `${kg1 + kg2} กิโลกรัม ${g1} กรัม - ${kg2} กิโลกรัม ${g2} กรัม เหลือกี่กรัม`, answer: kg1 * 1000 + g1 - g2 },
    { label: `${t1} ตัน ${g1} กิโลกรัม + ${t2} ตัน ${g2} กิโลกรัม เท่ากับกี่กิโลกรัม`, answer: (t1 + t2) * 1000 + g1 + g2 },
  ]);
}

// 10.8 การคูณและการหารน้ำหนัก (หารลงตัวเท่านั้น โจทย์หารมีเศษยังไม่ตรวจกับหนังสือ)
function mulDiv(): Exercise {
  const grams = random(1, 10) * 1000 + random(0, 999);
  const times = random(2, 9);
  const share = random(1, 9) * 1000 + random(0, 999);
  return pick<Exercise>([
    { label: `${weightText(grams)} × ${times} เท่ากับกี่กรัม`, answer: grams * times },
    { label: `${weightText(share * times)} ÷ ${times} เท่ากับกี่กรัม`, answer: share },
  ]);
}

// 10.9–10.11 โจทย์ปัญหาสองขั้นตอน (เช่น บวกแล้วบวก หรือลบแล้วหาร) ตอบเป็นกรัมหรือจำนวนชิ้น
// ทุกแบบมีอย่างน้อยสองขั้นตอน (บวก/ลบ/คูณ/หาร) เฉลยคำนวณในโค้ด ไม่คัดลอกตัวเลขจากตัวอย่าง
const gramsAmount = () => random(1, 9) * 1000 + random(0, 999);

function wordTwoAdds(): Exercise {
  const first = gramsAmount();
  const second = gramsAmount();
  const extra = random(1, 9) * 100;
  return { label: `กล่องเปล่าหนัก ${weightText(first)} ใส่สินค้าหนัก ${weightText(second)} แล้วใส่ของเพิ่มอีก ${extra} กรัม รวมกันหนักกี่กรัม`, answer: first + second + extra };
}

// บวกแล้วหาร: รวมสองถังแล้วแบ่งเป็นส่วนเท่า ๆ กัน (ตอบเป็นกิโลกรัมต่อส่วน หารลงตัวเสมอ ภาพหน้า 105)
function wordAddDivide(): Exercise {
  const parts = random(2, 9);
  const share = random(1000, 9999);
  const total = share * parts * 1000;
  const first = gramsAmount();
  return { label: `ถังแรกหนัก ${weightText(first)} ถังที่สองหนัก ${weightText(total - first)} รวมสองถังแล้วแบ่งเป็น ${parts} ส่วนเท่า ๆ กัน ส่วนละกี่กิโลกรัม`, answer: share };
}

// คูณแล้วบวก: สินค้าหลายชิ้นรวมกับกล่อง
function wordMulAdd(): Exercise {
  const count = random(2, 9);
  const per = random(2, 9) * 100;
  const box = gramsAmount();
  return { label: `สินค้า ${count} ชิ้น ชิ้นละ ${per} กรัม ใส่ในกล่องหนัก ${weightText(box)} รวมกันหนักกี่กรัม`, answer: count * per + box };
}

// คูณแล้วหาร: ของหลายกล่องแบ่งใส่ถุงเท่ากัน (หารลงตัวเสมอ)
function wordMulDivide(): Exercise {
  const boxes = random(2, 9);
  const items = random(2, 9);
  const each = random(2, 9) * 100;
  return { label: `มีของ ${boxes} กล่อง กล่องละ ${items} ชิ้น ชิ้นละ ${each} กรัม แบ่งทั้งหมดใส่ ${boxes} ถุงเท่า ๆ กัน ถุงละกี่กรัม`, answer: items * each };
}

// ลบสองครั้ง
function wordTwoSubs(): Exercise {
  const used1 = gramsAmount();
  const used2 = random(1, 9) * 100;
  const rest = random(1, 9) * 100;
  return { label: `แป้ง ${weightText(used1 + used2 + rest)} ใช้ไป ${weightText(used1)} แล้วใช้อีก ${used2} กรัม เหลือกี่กรัม`, answer: rest };
}

// บวกแล้วลบ เป็นกิโลกรัม: รถเปล่ากับหิน แล้วลงหินออก
function wordTruck(): Exercise {
  const truck = random(1, 9) * 1000;
  const stone = random(1, 9) * 1000;
  const unload = random(1, 9) * 100;
  return { label: `รถบรรทุกเปล่าหนัก ${weightText(truck * 1000)} บรรทุกหินหนัก ${weightText(stone * 1000)} แล้วลงหินหนัก ${unload} กิโลกรัม รถคันนั้นหนักกี่กิโลกรัม`, answer: truck + stone - unload };
}

function word(): Exercise {
  return pick<() => Exercise>([wordTwoAdds, wordAddDivide, wordMulAdd, wordMulDivide, wordTwoSubs, wordTruck])();
}

// เรียงตามหัวข้อในหนังสือ หัวข้อที่ยังไม่มีตัวสร้างโจทย์ไม่ลงทะเบียน (เช่น เตรียมความพร้อม แบบฝึกท้าทาย)
export const WEIGHT_SUBTOPICS: readonly WeightSubtopic[] = [
  { id: 'read', label: '10.1 การวัดน้ำหนักเป็นกิโลกรัมและขีด กิโลกรัมและกรัม', generate: read },
  { id: 'scale', label: '10.2 การเลือกเครื่องชั่งที่เหมาะสม', generate: scale },
  { id: 'estimate', label: '10.3 การคาดคะเนน้ำหนักเป็นกิโลกรัมและขีด', generate: estimate },
  { id: 'convert', label: '10.4, 10.5 ความสัมพันธ์ระหว่างหน่วยน้ำหนัก (1) และ (2)', generate: convert },
  { id: 'compare', label: '10.6 การเปรียบเทียบน้ำหนัก', generate: compare },
  { id: 'addsub', label: '10.7 การบวกและการลบเกี่ยวกับน้ำหนัก', generate: addSub },
  { id: 'muldiv', label: '10.8 การคูณและการหารเกี่ยวกับน้ำหนัก', generate: mulDiv },
  { id: 'word', label: '10.9, 10.10, 10.11 โจทย์ปัญหาเกี่ยวกับน้ำหนัก (1)–(3)', generate: word },
];
