import { formatTugNumber as n, pick, random, shuffle, type Exercise } from './exerciseKit';
import { ruler } from './lengthRuler';
import { compare } from './lengthCompare';

// หัวข้อย่อยของ แบบฝึกหัด สสวท. ป.3 เล่ม 2 บทที่ 9 การวัดความยาว แต่ละหัวข้อมีตัวสร้างโจทย์ของตัวเอง
export type LengthSubtopic = { id: string; label: string; generate: () => Exercise };

// 9.2, 9.5 ความสัมพันธ์ระหว่างหน่วย มม. ซม. ม. กม.
function convert(): Exercise {
  const m = random(2, 9);
  const cm = random(1, 19) * 5;
  const total = m * 100 + cm;
  const km = random(1, 9);
  const meter = random(1, 19) * 50;
  const mmCm = random(2, 40);
  const mm = random(1, 9);
  return pick<Exercise>([
    { label: `${m} เมตร ${cm} เซนติเมตร เท่ากับกี่เซนติเมตร`, answer: total },
    { label: `${mmCm} ซม. ${mm} มม. เท่ากับกี่มิลลิเมตร`, answer: mmCm * 10 + mm },
    { label: `${m * 7} เมตร เท่ากับกี่เซนติเมตร`, answer: m * 700 },
    { label: `${n(total)} เซนติเมตร เท่ากับกี่เมตรเต็ม (ไม่รวมเศษ)`, answer: m },
    { label: `${n(total)} เซนติเมตร เท่ากับ ${m} เมตร กับกี่เซนติเมตร`, answer: cm },
    { label: `${km} กิโลเมตร ${meter} เมตร เท่ากับกี่เมตร`, answer: km * 1000 + meter },
  ]);
}

// 9.3 เลือกเครื่องวัดความยาวที่เหมาะสม: [สิ่งที่วัด, ลำดับเครื่องมือที่ใช้ได้] เครื่องชั่งกับถ้วยตวงเป็นตัวลวง
const MEASURE_TOOLS = ['ไม้บรรทัด', 'ไม้เมตร', 'สายวัดตัว', 'สายวัดชนิดตลับ', 'เครื่องชั่ง', 'ถ้วยตวง'];
// [สิ่งที่วัด, คำตอบที่ถูก, เครื่องมือที่พอใช้ได้เช่นกัน, ชื่อของที่วัดสำหรับวาดภาพ] ตัวลวงจะไม่หยิบจากสองช่องหลัง
const MEASURE_ITEMS: readonly [string, number[], number[], string][] = [
  ['ความกว้างของกล่องดินสอ', [0], [1], 'กล่องดินสอ'], ['ความยาวของกบเหลาดินสอ', [0], [1], 'กบเหลาดินสอ'], ['ความยาวของยางลบ', [0], [1], 'ยางลบ'],
  ['ความยาวรอบต้นไม้', [2], [3], 'ต้นไม้'], ['ความยาวรอบเอว', [2], [3], 'รอบเอว'],
  ['ความยาวของเตียงนอน', [1, 3], [2], 'เตียงนอน'], ['ความยาวของโต๊ะประชุม', [1, 3], [2], 'โต๊ะประชุม'], ['ความสูงของประตู', [1, 3], [2], 'ประตู'],
];

function tools(): Exercise {
  const [item, usable, alsoOk, noun] = pick(MEASURE_ITEMS);
  const right = pick(usable);
  // ตัวลวงต้องไม่รวมเครื่องมือที่ใช้ได้ จึงมีคำตอบถูกข้อเดียวเสมอ
  const wrong = shuffle(MEASURE_TOOLS.map((_, i) => i).filter((i) => !usable.includes(i) && !alsoOk.includes(i))).slice(0, 3);
  const choiceLabels = shuffle([right, ...wrong]).map((i) => MEASURE_TOOLS[i]);
  return { label: `${item} ควรใช้เครื่องมือใดวัดจึงเหมาะสม`, choiceLabels, answer: choiceLabels.indexOf(MEASURE_TOOLS[right]), art: { kind: 'items', items: [noun] } };
}

// 9.7 การบวกและการลบเกี่ยวกับความยาว
function addSub(): Exercise {
  const m = random(2, 9);
  const cm = random(1, 19) * 5;
  const m2 = random(1, m - 1); // สั้นกว่าเส้นแรกเสมอ ผลลบจึงเป็นบวก
  const cm2 = random(1, 19) * 5;
  const total = m * 100 + cm;
  return pick<Exercise>([
    { label: `เชือกเส้นแรกยาว ${m} ม. ${cm} ซม. เส้นที่สองยาว ${m2} ม. ${cm2} ซม. ต่อกันยาวกี่เซนติเมตร`, answer: total + m2 * 100 + cm2 },
    { label: `เสาธงสูง ${m} ม. ${cm} ซม. อาคารสูง ${m2} ม. ${cm2} ซม. เสาธงสูงกว่าอาคารกี่เซนติเมตร`, answer: total - m2 * 100 - cm2 },
  ]);
}

// 9.8 การคูณและการหารเกี่ยวกับความยาว
function mulDiv(): Exercise {
  const tile = random(4, 9) * 5;
  const pieces = random(3, 12);
  const m = random(2, 9);
  const cut = pick([10, 20, 25, 50]);
  return pick<Exercise>([
    { label: `ปูทางเดินด้วยกระเบื้องแผ่นละ ${tile} ซม. ${pieces} แผ่นต่อกัน ทางเดินยาวกี่เซนติเมตร`, answer: tile * pieces },
    { label: `ลวดยาว ${m} เมตร ตัดท่อนละ ${cut} ซม. ได้กี่ท่อน`, answer: (m * 100) / cut },
  ]);
}

// เรียงตามหัวข้อในหนังสือ หัวข้อที่ยังไม่มีตัวสร้างโจทย์ยังไม่ลงทะเบียน (จะไม่โผล่ใน checkbox)
export const LENGTH_SUBTOPICS: readonly LengthSubtopic[] = [
  { id: 'ruler', label: '9.1 อ่านความยาวจากไม้บรรทัด (ซม. และ มม.)', generate: ruler },
  { id: 'convert', label: '9.2, 9.5 แปลงหน่วยความยาว', generate: convert },
  { id: 'tools', label: '9.3 เลือกเครื่องวัดที่เหมาะสม', generate: tools },
  { id: 'compare', label: '9.6 เปรียบเทียบความยาว', generate: compare },
  { id: 'addsub', label: '9.7 บวกและลบความยาว', generate: addSub },
  { id: 'muldiv', label: '9.8 คูณและหารความยาว', generate: mulDiv },
];
