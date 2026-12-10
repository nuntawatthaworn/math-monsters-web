import type { SkillGroup } from './types';

export const GROUP3 = {
  'twin-fang-assassin': { skill: { name: 'เขี้ยวซ่อนพราง', fx: 'slash', sfx: 'scythe', beats: 3, damage: 12 }, pose: 'slash' },
  'vampire-prince': { skill: { name: 'ค้างคาวคาบประกาย', fx: 'bats', sfx: 'wind', accent: 'drain', damage: 10, heal: 2 }, pose: 'cast' },
  'spider-queen': { skill: { name: 'ใยไขว้เงาจันทร์', fx: 'web', sfx: 'wind', beats: 2, damage: 12 }, pose: 'cast' },
  'ghost-ship-captain': { skill: { name: 'ละอองหมอกท้ายเรือ', fx: 'mist', sfx: 'wind', accent: 'ward', damage: 10, shield: 2 }, pose: 'cast' },
  'poison-brewer': { skill: { name: 'ฟองมรกตสะท้อนแสง', fx: 'mist', sfx: 'wind', damage: 12 }, pose: 'cast' },
  'night-healer': { skill: { name: 'แสงจันทร์ถักปีก', fx: 'gold-beam', sfx: 'prism', accent: 'wing-revive', damage: 10, heal: 2 }, pose: 'cast' },
  'beast-tamer': { skill: { name: 'ฝูงสัตว์เงาพุ่งชน', fx: 'beast-charge', sfx: 'stomp', damage: 12 }, pose: 'leap' },
  'demon-hunter': { skill: { name: 'วงผนึกเงาเงิน', fx: 'slash', sfx: 'scythe', accent: 'ward', damage: 10, shield: 2 }, pose: 'slash' },
  'star-seer': { skill: { name: 'ดาวตกนำทาง', fx: 'meteor', sfx: 'thunder', damage: 12 }, pose: 'cast' },
  'dark-phoenix': { skill: { name: 'ปีกเพลิงโบยบิน', fx: 'fan', sfx: 'wind', accent: 'wing-revive', damage: 10, heal: 2 }, pose: 'cast' },
} satisfies SkillGroup;
