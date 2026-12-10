import type { SkillGroup } from './types';

export const GROUP2 = {
  'ice-queen': { skill: { name: 'เกล็ดชี้นำทิศ', fx: 'fan', sfx: 'wind', damage: 12 }, pose: 'cast' },
  'thunder-lord': { skill: { name: 'สายฟ้าลากกระแส', fx: 'lightning', sfx: 'thunder', beats: 2, damage: 12 }, pose: 'cast' },
  'lava-fiend': { skill: { name: 'หมัดลาวาสะเก็ดลอย', fx: 'burst', sfx: 'stomp', damage: 12 }, pose: 'cast' },
  'shadow-summoner': { skill: { name: 'มือเงาเก็บประกาย', fx: 'drain', sfx: 'chime', damage: 10, heal: 2 }, pose: 'cast' },
  'storm-ranger': { skill: { name: 'ธนูลมเกาะเป้า', fx: 'arrow-rain', sfx: 'wind', beats: 3, damage: 12 }, pose: 'shoot' },
  'wolf-of-night': { skill: { name: 'กระโจนเงาจันทร์', fx: 'spirit', sfx: 'chime', beats: 2, damage: 12 }, pose: 'leap' },
  'blood-moon-werewolf': { skill: { name: 'เงากรงเล็บวงแดง', fx: 'slash', sfx: 'scythe', accent: 'red-moon', damage: 12 }, pose: 'slash' },
  'black-crow-gunner': { skill: { name: 'อีกาโปรยขนเงิน', fx: 'purple-orb', sfx: 'flame', accent: 'drain', beats: 3, damage: 10, heal: 2 }, pose: 'cast' },
  'death-poet': { skill: { name: 'อักษรลอยในหมอก', fx: 'mist', sfx: 'wind', damage: 12 }, pose: 'cast' },
  'shadowless-ninja': { skill: { name: 'ดาบวาบหลังเงา', fx: 'spirit', sfx: 'chime', damage: 12 }, pose: 'leap' },
} satisfies SkillGroup;
