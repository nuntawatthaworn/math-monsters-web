import type { FighterId, PoweredAttack } from '../fightConfig';

export type SkillEntry = {
  /** ท่า 2: ใช้เมื่อตอบถูกติดกันครบทุก 3 ข้อ (ค่าตาม docs/fight-roster.md) */
  skill: PoweredAttack;
  /** ท่าทางตอนโจมตี (ขยับรูปเดียวด้วยโค้ด ห้าม mesh warp) */
  pose: 'slash' | 'cast' | 'shoot' | 'leap';
};

export type SkillGroup = Partial<Record<FighterId, SkillEntry>>;
