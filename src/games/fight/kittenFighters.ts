import type { Attack, PoweredAttack } from './fightConfig';
import type { SkillEntry } from './skills/types';

export const KITTEN_FIGHTERS = {
  'moon-kitten': {
    name: 'แมวน้อยจันทรา',
    color: '#ffd98a',
    basic: { name: 'ข่วนอุ้งเท้าจันทร์เสี้ยว', fx: 'slash', sfx: 'claw', beats: 3 },
    special: {
      name: 'แสงจันทร์ชโลมใจ',
      fx: 'moon-crescent',
      sfx: 'chime',
      accent: 'spirit',
      damage: 22,
      heal: 3,
    },
  },
} satisfies Record<string, { name: string; color: string; basic: Attack; special: PoweredAttack }>;

type KittenId = keyof typeof KITTEN_FIGHTERS;

export const KITTEN_SKILLS = {
  'moon-kitten': {
    skill: {
      name: 'แสงจันทร์โอบอุ้ม',
      fx: 'moon-crescent',
      sfx: 'chime',
      accent: 'spirit',
      damage: 10,
      heal: 2,
    },
    pose: 'cast',
  },
} satisfies Record<KittenId, SkillEntry>;

export const KITTEN_BASIC_STYLE = {
  'moon-kitten': { weapon: 'claw', edge: '#ffe6a3', arc: 1 },
} as const;

export const KITTEN_IDLE_FRAME_MS: Record<KittenId, number> = {
  'moon-kitten': 300,
};
