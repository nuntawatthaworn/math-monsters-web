export const answerColors = ['แดง', 'ฟ้า', 'เขียว', 'เหลือง'];
const spokenLetters = [['a', 'เอ'], ['b', 'บี'], ['c', 'ซี', 'ซี่'], ['d', 'ดี']];

/** Parse one complete spoken team-and-choice command. */
export function parseVoiceAnswer(text: string): { team: number; index: number } | null {
  const normalized = text.toLowerCase().normalize('NFC').replace(/[\s.,!?。\-]+/g, '');
  const match = normalized.match(/^(?:ทีม(?:ที่)?|team(?:number)?)([1-4๑-๔]|หนึ่ง|นึง|สอง|สาม|สี่|one|two|three|four)(?:ตอบ|เลือก|answers?)?(?:ข้อ|choice|option)?(.+?)(?:นะครับ|นะคะ|ครับ|ค่ะ|คะ|please)?$/u);
  if (!match) return null;

  const teams: Record<string, number> = {
    '1': 1, '๑': 1, หนึ่ง: 1, นึง: 1, one: 1,
    '2': 2, '๒': 2, สอง: 2, two: 2,
    '3': 3, '๓': 3, สาม: 3, three: 3,
    '4': 4, '๔': 4, สี่: 4, four: 4,
  };
  const color = match[2].replace(/^สี/, '');
  const index = answerColors.findIndex((name, i) => name === color || spokenLetters[i].includes(match[2]));
  return index < 0 ? null : { team: teams[match[1]], index };
}

/** All games use the same spoken and displayed answer letters. */
export function choiceLabel(index: number): string {
  const labels = ['A.', 'B.', 'C.', 'D.'];
  return labels[index] ?? '';
}
