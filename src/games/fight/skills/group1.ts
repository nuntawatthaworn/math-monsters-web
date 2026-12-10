import type { SkillGroup } from './types';

export const GROUP1 = {
  'moon-blade': { skill: { name: 'จันทร์กวาดวงกว้าง', fx: 'moon-crescent', sfx: 'scythe', damage: 12 }, pose: 'slash' },
  'knight-of-night': { skill: { name: 'ปราการเหล็กตั้งรับ', fx: 'slash', sfx: 'scythe', accent: 'ward', damage: 10, shield: 2 }, pose: 'slash' },
  'dragon-king-black': { skill: { name: 'เปลวนิลวาบร้อน', fx: 'fan', sfx: 'wind', damage: 12 }, pose: 'cast' },
  'crimson-warrior': { skill: { name: 'ดาบเพลิงกระแทกพื้น', fx: 'quake', sfx: 'stomp', damage: 12 }, pose: 'leap' },
  'night-reaper': { skill: { name: 'เคียวกวาดม่านราตรี', fx: 'slash', sfx: 'scythe', beats: 2, damage: 12 }, pose: 'slash' },
  'hollow-knight': { skill: { name: 'เกราะเปล่าซ้อนร่าง', fx: 'spirit', sfx: 'chime', accent: 'ward', damage: 10, shield: 2 }, pose: 'leap' },
  'wraith-samurai': { skill: { name: 'ดาบเงาข้ามม่าน', fx: 'spirit', sfx: 'chime', damage: 12 }, pose: 'leap' },
  'hell-mage': { skill: { name: 'ลูกไฟนรกทวีคูณ', fx: 'purple-orb', sfx: 'flame', beats: 2, damage: 12 }, pose: 'cast' },
  'abyss-lord': { skill: { name: 'เปลวมืดกลืนทิศ', fx: 'burst', sfx: 'stomp', damage: 12 }, pose: 'cast' },
  'bone-king': { skill: { name: 'วงกระดูกหมุน', fx: 'purple-orb', sfx: 'flame', accent: 'ward', damage: 10, shield: 2 }, pose: 'cast' },
} satisfies SkillGroup;
