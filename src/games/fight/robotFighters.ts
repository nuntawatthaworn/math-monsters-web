import type { Attack, PoweredAttack } from './fightConfig';
import type { SkillEntry } from './skills/types';

export const ROBOT_ROSTER = {
  'forge-automaton': {
    name: 'หุ่นพิทักษ์เตาหลอม',
    color: '#e47834',
    basic: { name: 'กระแทกโล่เหล็กร้อน', fx: 'slash', sfx: 'mech' },
    special: {
      name: 'เตาหลอมสะเทือนปฐพี',
      fx: 'quake',
      sfx: 'stomp',
      accent: 'ward',
      damage: 22,
      shield: 3,
    },
  },
  'storm-automaton': {
    name: 'หุ่นจู่โจมอัสนี',
    color: '#48c8f8',
    basic: { name: 'พัลส์จากขดลวด', fx: 'gold-beam', sfx: 'prism' },
    special: {
      name: 'พายุขดลวดห้าสาย',
      fx: 'lightning',
      sfx: 'thunder',
      beats: 5,
      damage: 25,
    },
  },
} satisfies Record<string, { name: string; color: string; basic: Attack; special: PoweredAttack }>;

type RobotId = keyof typeof ROBOT_ROSTER;

export const ROBOT_SKILLS = {
  'forge-automaton': {
    skill: {
      name: 'ไอร้อนผลักดัน',
      fx: 'fan',
      sfx: 'steam',
      accent: 'ward',
      damage: 10,
      shield: 2,
    },
    pose: 'cast',
  },
  'storm-automaton': {
    skill: {
      name: 'อัสนีดีดกลับสามจังหวะ',
      fx: 'lightning',
      sfx: 'thunder',
      beats: 3,
      damage: 12,
    },
    pose: 'shoot',
  },
} satisfies Record<RobotId, SkillEntry>;

export const ROBOT_BASIC_STYLE = {
  'forge-automaton': { weapon: 'shield', edge: '#ffd4a0' },
  'storm-automaton': { weapon: 'bolt', edge: '#d2f7ff' },
} as const;

export const ROBOT_IDLE_FRAME_MS = {
  'forge-automaton': 290,
  'storm-automaton': 210,
} satisfies Record<RobotId, number>;
