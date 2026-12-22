/** Parse one complete spoken team-and-choice command. */
export function parseVoiceAnswer(text: string, english: boolean): { team: number; index: number } | null {
  const normalized = text.toLowerCase().normalize('NFC').replace(/[\s.,!?。\-]+/g, '');
  const match = normalized.match(/^(?:ทีม(?:ที่)?|team(?:number)?)([1-4๑-๔]|หนึ่ง|นึง|สอง|สาม|สี่|one|two|three|four)(?:ตอบ|เลือก|answer|answers)(?:ข้อ|choice|option)?(.+?)(?:ครับ|ค่ะ|คะ|นะครับ|นะคะ|please)?$/u);
  if (!match) return null;

  const teams: Record<string, number> = {
    '1': 1, '๑': 1, หนึ่ง: 1, นึง: 1, one: 1,
    '2': 2, '๒': 2, สอง: 2, two: 2,
    '3': 3, '๓': 3, สาม: 3, three: 3,
    '4': 4, '๔': 4, สี่: 4, four: 4,
  };
  const choices = english
    ? [['a', 'เอ'], ['b', 'บี'], ['c', 'ซี', 'ซี่'], ['d', 'ดี']]
    : [
        ['ก', 'กอ', 'กไก่', 'กอไก่', 'ไก่'],
        ['ข', 'ขอ', 'ขไข่', 'ขอไข่', 'ไข่'],
        ['ค', 'คอ', 'คควาย', 'คอควาย', 'ควาย'],
        ['ง', 'งอ', 'งงู', 'งองู', 'งู'],
      ];
  const index = choices.findIndex((variants) => variants.includes(match[2]));
  return index < 0 ? null : { team: teams[match[1]], index };
}

/** Display a zero-based choice index in the current language. */
export function choiceLabel(index: number, english = false): string {
  const labels = english ? ['A.', 'B.', 'C.', 'D.'] : ['ก.', 'ข.', 'ค.', 'ง.'];
  return labels[index] ?? '';
}
