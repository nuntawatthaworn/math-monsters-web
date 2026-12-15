import type { SkillEntry } from './skills/types';

export const DRAGON_FIGHTERS = {
  'solar-dragon-knight': {
    name: 'มังกรสุริยะ',
    color: '#ff982e',
    basic: { name: 'เปลวไฟประกายสุริย์', fx: 'slash', sfx: 'scythe' },
    special: { name: 'เพลิงมังกรกลืนตะวัน', fx: 'fan', sfx: 'wind', accent: 'burst', beats: 4, damage: 25 },
  },
  'lunar-dragon-mage': {
    name: 'มังกรจันทรา',
    color: '#75c9ff',
    basic: { name: 'เขี้ยวผลึกจันทรา', fx: 'purple-orb', sfx: 'chime' },
    special: { name: 'พายุเกล็ดมังกรใต้จันทร์', fx: 'fan', sfx: 'wind', accent: 'ward', beats: 3, damage: 22, shield: 3 },
  },
} as const;

type DragonId = keyof typeof DRAGON_FIGHTERS;

export const DRAGON_SKILLS = {
  'solar-dragon-knight': {
    skill: { name: 'คลื่นเพลิงสองจังหวะ', fx: 'slash', sfx: 'scythe', beats: 2, damage: 12 },
    pose: 'shoot',
  },
  'lunar-dragon-mage': {
    skill: { name: 'เสี้ยวจันทร์กางม่านผลึก', fx: 'moon-crescent', sfx: 'prism', accent: 'ward', damage: 10, shield: 2 },
    pose: 'cast',
  },
} satisfies Record<DragonId, SkillEntry>;

export const DRAGON_BASIC_STYLES = {
  'solar-dragon-knight': { weapon: 'bolt', edge: '#ffd587' },
  'lunar-dragon-mage': { weapon: 'shard', edge: '#e1f7ff' },
} as const;

export const DRAGON_IDLE_FRAME_MS: Record<DragonId, number> = {
  'solar-dragon-knight': 310,
  'lunar-dragon-mage': 360,
};
