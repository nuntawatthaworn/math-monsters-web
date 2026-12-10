// รันด้วย: npx tsx src/games/fight/fightRules.assert.ts
import assert from 'node:assert/strict';
import { FIGHTERS, FIGHTER_IDS } from './fightConfig';
import { applyHit, comboBonus, matchWinner, nextGauge, nextStreak, planMove } from './fightRules';
import { generateFightQuestion } from './mathQuestions';

import { SKILLS } from './skills';

assert.equal(comboBonus(0), 0);
assert.equal(comboBonus(10), 6);
assert.equal(planMove('moon-blade', 0, 1).damage, 10);
assert.equal(planMove('moon-blade', 0, 2).kind, 'basic');
assert.equal(planMove('moon-blade', 0, 4).damage, 12);
assert.equal(planMove('moon-blade', 0, 5).damage, 14);
assert.equal(planMove('moon-blade', 0, 7).damage, 16);
assert.equal(planMove('moon-blade', 0, 3).damage, 14);
assert.equal(planMove('moon-blade', 0, 6).kind, 'skill');
assert.equal(planMove('moon-blade', 0, 9).kind, 'skill');

// ไม้ตายใช้เกจที่เต็มก่อนตอบและมีลำดับเหนือสกิล
const moon = planMove('moon-blade', 100, 6);
assert.equal(moon.kind, 'ultimate');
assert.equal(moon.damage, 29);
assert.equal(nextGauge(80, 'skill'), 100);
assert.equal(nextGauge(80, 'basic'), 100);
assert.equal(nextGauge(100, 'ultimate'), 0);
assert.equal(nextStreak(4, true), 5);
assert.equal(nextStreak(4, false), 0);

const vitals = (hp: number, shield = 0) => ({ hp, shield });
assert.deepEqual(applyHit(vitals(99), vitals(100), 22, 3, 0).self, vitals(100));
assert.deepEqual(applyHit(vitals(100), vitals(5), 10, 0, 0).enemy, vitals(0));
assert.deepEqual(applyHit(vitals(90, 19), vitals(100, 10), 24, 0, 3), {
  self: vitals(90, 20), enemy: vitals(86), absorbed: 10,
});
assert.deepEqual(applyHit(vitals(90), vitals(93, 10), 4, 0, 0).enemy, vitals(93, 6));

assert.equal(FIGHTER_IDS.length, 30);
assert.equal(Object.keys(SKILLS).length, 30);
assert.equal(new Set(FIGHTER_IDS.map((id) => FIGHTERS[id].name)).size, 30);
const moveNames = new Set<string>();
for (const id of FIGHTER_IDS) {
  const basic = planMove(id, 0, 1);
  const skill = planMove(id, 40, 3);
  const ultimate = planMove(id, 100, 6);
  assert.equal(basic.damage, 10);
  assert.equal(skill.kind, 'skill');
  assert.equal(skill.damage + (skill.heal ?? 0) + (skill.shield ?? 0), 14);
  assert.equal(ultimate.kind, 'ultimate');
  assert.equal(ultimate.damage + (ultimate.heal ?? 0) + (ultimate.shield ?? 0), 29);
  [basic, skill, ultimate].forEach((move) => moveNames.add(move.name));
}
assert.equal(moveNames.size, 90);
assert.equal(planMove('storm-ranger', 100, 6).beats, 5);
assert.equal(planMove('night-healer', 0, 3).heal, 2);
assert.equal(planMove('knight-of-night', 0, 3).shield, 2);

// ผู้ชนะ: KO ทันที, หมดเวลาเทียบ HP, เท่ากัน = เสมอ (สเปก §11.7, §11.8)
assert.equal(matchWinner([0, 40], false), 1);
assert.equal(matchWinner([70, 0], false), 0);
assert.equal(matchWinner([60, 40], false), null);
assert.equal(matchWinner([60, 40], true), 0);
assert.equal(matchWinner([30, 40], true), 1);
assert.equal(matchWinner([50, 50], true), 'draw');

// โจทย์ +-×÷: ผลตรงกับตัวดำเนินการ, มี 4 ตัวเลือกไม่ซ้ำ, มีคำตอบอยู่ในตัวเลือก, เลือกเฉพาะหมวดที่ขอ
const evalOp = (op: string, [a, b]: [number, number]) => (op === 'add' ? a + b : op === 'sub' ? a - b : op === 'mul' ? a * b : a / b);
for (let i = 0; i < 300; i++) {
  const q = generateFightQuestion(['mul', 'div']);
  assert.ok(q.op === 'mul' || q.op === 'div');
  assert.equal(evalOp(q.op, q.operands), q.answer);
  assert.equal(new Set(q.choices).size, 4);
  assert.ok(q.choices.includes(q.answer));
  assert.ok(q.choices.every((c) => c >= 0 && c <= 9999));
  const s = generateFightQuestion(['add', 'sub']);
  assert.equal(evalOp(s.op, s.operands), s.answer);
  assert.ok(s.answer >= 0);
}

console.log('fightRules: all assertions passed');
