import { BACKGROUND_COUNT, BASIC_DAMAGE, COMBO_BONUS, FIGHTERS, GAUGE_MAX, GAUGE_PER_HIT, MAX_SHIELD, type FighterId, type PoweredAttack } from './fightConfig';
import { SKILLS } from './skills';

export type Side = 0 | 1;
export type Move = PoweredAttack & { kind: 'basic' | 'skill' | 'ultimate' };

export function nextBackground(previous: number | null): number {
  const background = 1 + Math.floor(Math.random() * (previous === null ? BACKGROUND_COUNT : BACKGROUND_COUNT - 1));
  return previous !== null && background >= previous ? background + 1 : background;
}

export function comboBonus(streak: number): number {
  return COMBO_BONUS.find((tier) => streak >= tier.from)?.bonus ?? 0;
}

/** ตอบถูกเพิ่ม streak, ตอบผิดเป็น 0 */
export function nextStreak(streak: number, correct: boolean): number {
  return correct ? streak + 1 : 0;
}

export function wrongAnswerPenalty(hp: number, wrongAnswers: number) {
  const pending = (wrongAnswers + 1) % 2;
  return { hp: Math.max(0, hp - Number(pending === 0)), wrongAnswers: pending };
}

/** เกจเต็มแล้วตอบถูก = ใช้ท่าพิเศษและรีเซ็ตเกจ */
export function nextGauge(gauge: number, kind: Move['kind']): number {
  return kind === 'ultimate' ? 0 : Math.min(GAUGE_MAX, gauge + GAUGE_PER_HIT);
}

/** streak ต้องนับรวมข้อที่เพิ่งตอบถูกแล้ว (streak 1 = ไม่มีโบนัส) */
export function planMove(fighter: FighterId, gauge: number, streak: number): Move {
  const { basic, special } = FIGHTERS[fighter];
  const bonus = comboBonus(streak);
  if (gauge >= GAUGE_MAX) {
    return { ...special, kind: 'ultimate', damage: special.damage + bonus };
  }
  if (streak > 0 && streak % 3 === 0) {
    const { skill } = SKILLS[fighter];
    return { ...skill, kind: 'skill', damage: skill.damage + bonus };
  }
  return { ...basic, kind: 'basic', damage: BASIC_DAMAGE + bonus };
}

type Vitals = { hp: number; shield: number };

/** โล่รับดาเมจก่อน HP และไม่มีวันหมดอายุ */
export function applyHit(self: Vitals, enemy: Vitals, damage: number, heal: number, shield: number, maxHp: number) {
  const absorbed = Math.min(enemy.shield, damage);
  return {
    self: { hp: Math.min(maxHp, self.hp + heal), shield: Math.min(MAX_SHIELD, self.shield + shield) },
    enemy: { hp: Math.max(0, enemy.hp - (damage - absorbed)), shield: enemy.shield - absorbed },
    absorbed,
  };
}

/** KO ชนะทันที; หมดเวลาดูจาก HP (เท่ากัน = เสมอ); ยังไม่จบ = null */
export function matchWinner(hp: readonly [number, number], timeUp: boolean): Side | 'draw' | null {
  if (hp[0] <= 0 || hp[1] <= 0) {
    if (hp[0] <= 0 && hp[1] <= 0) return 'draw';
    return hp[0] <= 0 ? 1 : 0;
  }
  if (!timeUp) return null;
  if (hp[0] === hp[1]) return 'draw';
  return hp[0] > hp[1] ? 0 : 1;
}
