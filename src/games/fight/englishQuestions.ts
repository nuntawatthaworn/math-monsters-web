/**
 * คลังคำตั้งต้นอ้างอิงหลักสูตรแกนกลางฯ พ.ศ. 2551 กลุ่มสาระภาษาต่างประเทศ
 * ช่วงชั้น ป.1–3 ตามข้อสมมติใน SPEC.md (ไม่ใช่หลักสูตรของ สสวท.)
 */
export const ENGLISH_TOPICS = [
  { id: 'animals', label: 'สัตว์' },
  { id: 'colors', label: 'สี' },
  { id: 'fruits-food', label: 'ผลไม้และอาหาร' },
  { id: 'body', label: 'อวัยวะของร่างกาย' },
  { id: 'family', label: 'สมาชิกในครอบครัว' },
  { id: 'classroom', label: 'ของในห้องเรียน' },
  { id: 'numbers', label: 'ตัวเลข 1–100' },
] as const;

export type EnglishTopicId = typeof ENGLISH_TOPICS[number]['id'];
export type EnglishQuestion = {
  label: string;
  translation?: string;
  choices: number[];
  choiceLabels: string[];
  answerIndex: number;
  topic: EnglishTopicId;
  word: string;
};

const ENGLISH_ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const ENGLISH_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const THAI_ONES = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
const THAI_TENS = ['', '', 'ยี่สิบ', 'สามสิบ', 'สี่สิบ', 'ห้าสิบ', 'หกสิบ', 'เจ็ดสิบ', 'แปดสิบ', 'เก้าสิบ'];
function numberToEnglish(value: number): string {
  if (value < 20) return ENGLISH_ONES[value];
  if (value < 100) return `${ENGLISH_TENS[Math.floor(value / 10)]}${value % 10 ? `-${ENGLISH_ONES[value % 10]}` : ''}`;
  const remainder = value % 100;
  return `${ENGLISH_ONES[Math.floor(value / 100)]}-hundred${remainder ? `-${numberToEnglish(remainder)}` : ''}`;
}
function numberToThai(value: number): string {
  if (value < 10) return THAI_ONES[value];
  if (value < 20) return `สิบ${value % 10 === 1 ? 'เอ็ด' : THAI_ONES[value % 10]}`;
  if (value < 100) return `${THAI_TENS[Math.floor(value / 10)]}${value % 10 === 1 ? 'เอ็ด' : THAI_ONES[value % 10]}`;
  const remainder = value % 100;
  return `${THAI_ONES[Math.floor(value / 100)]}ร้อย${remainder ? numberToThai(remainder) : ''}`;
}

const WORDS: Record<EnglishTopicId, readonly (readonly [string, string])[]> = {
  animals: [
    ['cat', 'แมว'], ['dog', 'สุนัข'], ['bird', 'นก'], ['fish', 'ปลา'],
    ['cow', 'วัว'], ['pig', 'หมู'], ['horse', 'ม้า'], ['rabbit', 'กระต่าย'],
    ['duck', 'เป็ด'], ['chicken', 'ไก่'], ['goat', 'แพะ'], ['sheep', 'แกะ'],
    ['lion', 'สิงโต'], ['tiger', 'เสือ'], ['monkey', 'ลิง'], ['elephant', 'ช้าง'],
    ['bear', 'หมี'], ['snake', 'งู'],
  ],
  colors: [
    ['red', 'สีแดง'], ['blue', 'สีน้ำเงิน'], ['green', 'สีเขียว'], ['yellow', 'สีเหลือง'],
    ['black', 'สีดำ'], ['white', 'สีขาว'], ['pink', 'สีชมพู'], ['purple', 'สีม่วง'],
    ['orange', 'สีส้ม'], ['brown', 'สีน้ำตาล'], ['gray', 'สีเทา'], ['gold', 'สีทอง'],
    ['silver', 'สีเงิน'], ['violet', 'สีม่วงเข้ม'], ['navy', 'สีน้ำเงินเข้ม'], ['beige', 'สีเบจ'],
    ['teal', 'สีเขียวน้ำทะเล'], ['lime', 'สีเขียวมะนาว'],
  ],
  'fruits-food': [
    ['apple', 'แอปเปิล'], ['banana', 'กล้วย'], ['rice', 'ข้าว'], ['bread', 'ขนมปัง'],
    ['milk', 'นม'], ['egg', 'ไข่'], ['orange', 'ส้ม'], ['mango', 'มะม่วง'],
    ['grape', 'องุ่น'], ['cake', 'เค้ก'], ['soup', 'ซุป'], ['cheese', 'ชีส'],
    ['noodle', 'ก๋วยเตี๋ยว'], ['water', 'น้ำ'], ['melon', 'แตงโม'], ['carrot', 'แครอท'],
  ],
  body: [
    ['head', 'ศีรษะ'], ['eye', 'ตา'], ['ear', 'หู'], ['nose', 'จมูก'],
    ['mouth', 'ปาก'], ['hand', 'มือ'], ['foot', 'เท้า'], ['arm', 'แขน'],
    ['leg', 'ขา'], ['finger', 'นิ้วมือ'], ['tooth', 'ฟัน'], ['hair', 'ผม'],
    ['neck', 'คอ'], ['back', 'หลัง'], ['knee', 'เข่า'], ['shoulder', 'ไหล่'],
  ],
  family: [
    ['father', 'พ่อ'], ['mother', 'แม่'], ['brother', 'พี่ชาย/น้องชาย'], ['sister', 'พี่สาว/น้องสาว'],
    ['grandfather', 'ปู่/ตา'], ['grandmother', 'ย่า/ยาย'], ['uncle', 'ลุง/น้า/อา'], ['aunt', 'ป้า/น้า/อา'],
    ['son', 'ลูกชาย'], ['daughter', 'ลูกสาว'], ['cousin', 'ลูกพี่ลูกน้อง'], ['baby', 'ทารก'],
  ],
  classroom: [
    ['book', 'หนังสือ'], ['pen', 'ปากกา'], ['pencil', 'ดินสอ'], ['desk', 'โต๊ะเรียน'],
    ['chair', 'เก้าอี้'], ['teacher', 'ครู'], ['student', 'นักเรียน'], ['school', 'โรงเรียน'],
    ['bag', 'กระเป๋า'], ['ruler', 'ไม้บรรทัด'], ['eraser', 'ยางลบ'], ['board', 'กระดาน'],
    ['door', 'ประตู'], ['window', 'หน้าต่าง'], ['lesson', 'บทเรียน'], ['map', 'แผนที่'],
    ['glue', 'กาว'], ['crayon', 'สีเทียน'],
  ],
  numbers: [
    ['one', 'หนึ่ง'], ['two', 'สอง'], ['three', 'สาม'], ['four', 'สี่'],
    ['five', 'ห้า'], ['six', 'หก'], ['seven', 'เจ็ด'], ['eight', 'แปด'],
    ['nine', 'เก้า'], ['ten', 'สิบ'], ['eleven', 'สิบเอ็ด'], ['twelve', 'สิบสอง'],
    ['thirteen', 'สิบสาม'], ['fourteen', 'สิบสี่'], ['fifteen', 'สิบห้า'], ['sixteen', 'สิบหก'],
    ['seventeen', 'สิบเจ็ด'], ['eighteen', 'สิบแปด'], ['nineteen', 'สิบเก้า'], ['twenty', 'ยี่สิบ'],
    ['twenty-one', 'ยี่สิบเอ็ด'], ['twenty-two', 'ยี่สิบสอง'], ['twenty-three', 'ยี่สิบสาม'], ['twenty-four', 'ยี่สิบสี่'],
    ['twenty-five', 'ยี่สิบห้า'], ['twenty-six', 'ยี่สิบหก'], ['twenty-seven', 'ยี่สิบเจ็ด'], ['twenty-eight', 'ยี่สิบแปด'],
    ['twenty-nine', 'ยี่สิบเก้า'], ['thirty', 'สามสิบ'], ['thirty-one', 'สามสิบเอ็ด'], ['thirty-two', 'สามสิบสอง'],
    ['thirty-three', 'สามสิบสาม'], ['thirty-four', 'สามสิบสี่'], ['thirty-five', 'สามสิบห้า'], ['thirty-six', 'สามสิบหก'],
    ['thirty-seven', 'สามสิบเจ็ด'], ['thirty-eight', 'สามสิบแปด'], ['thirty-nine', 'สามสิบเก้า'], ['forty', 'สี่สิบ'],
    ...Array.from({ length: 60 }, (_, index) => {
      const value = index + 41;
      return [numberToEnglish(value), numberToThai(value)] as const;
    }),
  ],
};

export const ALL_ENGLISH_TOPICS = ENGLISH_TOPICS.map(({ id }) => id);
const CONTEXT_CLUES: Partial<Record<EnglishTopicId, Readonly<Record<string, string>>>> = {
  animals: {
    cat: 'A ___ says meow.',
    dog: 'A ___ says woof.',
    cow: 'A ___ says moo.',
    duck: 'A ___ says quack.',
    sheep: 'Wool comes from a ___.',
    elephant: 'An ___ uses its trunk to pick things up.',
  },
  colors: {
    red: 'The top light of a traffic signal is ___.',
    gray: 'The color between black and white is ___.',
  },
  'fruits-food': {
    banana: 'Peel the long, curved, yellow ___ before eating it.',
    cheese: 'This ___ is made from milk and often melts on pizza.',
    carrot: 'A ___ is a root vegetable that is usually orange.',
  },
  body: {
    eye: 'I open my ___ to see.',
    ear: 'Sound goes into my ___.',
    nose: 'I smell flowers with my ___.',
    tooth: 'The dentist checks my sore ___ for a cavity.',
    knee: 'My ___ is the joint between my upper and lower leg.',
    shoulder: 'My upper arm meets my body at the ___.',
  },
  family: {
    father: 'My ___ is my male parent.',
    mother: 'My ___ is my female parent.',
    grandfather: 'My ___ is my parent’s father.',
    grandmother: 'My ___ is my parent’s mother.',
    cousin: 'The child of my aunt or uncle is my ___.',
  },
  classroom: {
    chair: 'I pull out my ___ and sit on its seat.',
    ruler: 'A ___ has marks for centimeters.',
    eraser: 'An ___ removes pencil marks.',
    map: 'I use a ___ to see where different towns are.',
    glue: 'I use ___ to stick two sheets of paper together.',
  },
};

export const ENGLISH_WORD_BANK = ALL_ENGLISH_TOPICS.flatMap((topic) =>
  WORDS[topic].map(([word, thai], index) => ({
    topic,
    word,
    thai,
    contextualPrompt: topic === 'numbers'
      ? (index === 0 ? 'I have ___ nose.' : 'The number after ' + WORDS.numbers[index - 1][0] + ' is ___.')
      : CONTEXT_CLUES[topic]?.[word],
  })),
);

function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function questionIdentity(question: Pick<EnglishQuestion, 'label' | 'choiceLabels'>): string {
  return JSON.stringify([question.label, [...question.choiceLabels].sort()]);
}

export function createEnglishQuestionGenerator(topics: readonly EnglishTopicId[] = ALL_ENGLISH_TOPICS) {
  const questions = shuffled(ENGLISH_WORD_BANK.filter(({ topic }) => topics.includes(topic))).flatMap((entry): EnglishQuestion[] => {
    const distractors = shuffled(WORDS[entry.topic].filter(([word]) => word !== entry.word)).slice(0, 3);
    const variants = [
      { label: `What does “${entry.word}” mean?`, translateToThai: true },
      { label: `Which word means “${entry.thai}”?`, translateToThai: false },
      { label: entry.contextualPrompt ?? `Complete the sentence with the word for “${entry.thai}”.`, translateToThai: false },
    ];
    return variants.map(({ label, translateToThai }) => {
      const answer = translateToThai ? entry.thai : entry.word;
      const choiceLabels = shuffled([answer, ...distractors.map(([word, thai]) => translateToThai ? thai : word)]);
      return {
        label,
        translation: translateToThai ? 'คำแปลของ ' + entry.word : undefined,
        choices: [0, 1, 2, 3],
        choiceLabels,
        answerIndex: choiceLabels.indexOf(answer),
        topic: entry.topic,
        word: entry.word,
      };
    });
  });
  const used = new Set<string>();
  const pool = questions.filter((question) => {
    const key = questionIdentity(question);
    if (used.has(key)) return false;
    used.add(key);
    return true;
  });

  return {
    next: () => pool.pop() ?? null,
    remaining: () => pool.length,
  };
}
