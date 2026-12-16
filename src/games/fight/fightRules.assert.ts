import { wrongAnswerPenalty } from './fightRules';
// รันด้วย: npx tsx src/games/fight/fightRules.assert.ts
import assert from 'node:assert/strict';
import { DEFAULT_FIGHT_SETTINGS, FIGHTERS, FIGHTER_IDS, missingFightSetting, validFightSetting } from './fightConfig';
import { applyHit, comboBonus, matchWinner, nextGauge, nextStreak, planMove } from './fightRules';
import { createFightQuestionGenerator, generateFightQuestion } from './mathQuestions';
import { ALL_ENGLISH_TOPICS, ENGLISH_WORD_BANK, createEnglishQuestionGenerator, questionIdentity } from './englishQuestions';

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
assert.equal(wrongAnswerPenalty(200), 195);
assert.equal(wrongAnswerPenalty(wrongAnswerPenalty(200)), 190);
assert.equal(wrongAnswerPenalty(5), 0);
assert.equal(wrongAnswerPenalty(2), 0);
assert.equal(wrongAnswerPenalty(0), 0);

const vitals = (hp: number, shield = 0) => ({ hp, shield });
const { maxHp } = DEFAULT_FIGHT_SETTINGS;
assert.deepEqual(applyHit(vitals(199), vitals(200), 22, 3, 0, maxHp).self, vitals(200));
assert.deepEqual(applyHit(vitals(358), vitals(360), 22, 3, 0, 360).self, vitals(360));
assert.deepEqual(applyHit(vitals(100), vitals(5), 10, 0, 0, maxHp).enemy, vitals(0));
assert.deepEqual(applyHit(vitals(90, 19), vitals(100, 10), 24, 0, 3, maxHp), {
  self: vitals(90, 20), enemy: vitals(86), absorbed: 10,
});
assert.deepEqual(applyHit(vitals(90), vitals(93, 10), 4, 0, 0, maxHp).enemy, vitals(93, 6));
assert.equal(validFightSetting('maxHp', 360), true);
assert.equal(validFightSetting('maxHp', 0), false);
assert.equal(validFightSetting('minutes', 3.5), false);
assert.equal(validFightSetting('minutes', 40_000), false);

const fighterCount = 35;
assert.equal(FIGHTER_IDS.length, fighterCount);
assert.deepEqual(Object.keys(SKILLS).sort(), [...FIGHTER_IDS].sort());
assert.equal(new Set(FIGHTER_IDS.map((id) => FIGHTERS[id].name)).size, fighterCount);
for (const id of ['solar-dragon-knight', 'lunar-dragon-mage', 'forge-automaton', 'storm-automaton', 'moon-kitten']) {
  assert.ok(FIGHTER_IDS.some((fighter) => fighter === id), `Missing new fighter: ${id}`);
}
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
assert.equal(moveNames.size, fighterCount * 3);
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

for (const [op, bankSize] of [['add', 3000], ['sub', 3000], ['mul', 1023], ['div', 1078]] as const) {
  const nextQuestion = createFightQuestionGenerator([op]);
  const recent: string[] = [];
  for (let cycle = 0; cycle < 2; cycle++) {
    const used = new Set<string>();
    for (let i = 0; i < bankSize; i++) {
      const question = nextQuestion();
      const { operands, answer, choices } = question;
      assert.equal(question.op, op);
      assert.equal(evalOp(op, operands), answer);
      assert.equal(new Set(choices).size, 4);
      assert(choices.includes(answer));
      const [a, b] = operands;
      if (op === 'mul' || op === 'div') {
        const larger = op === 'mul' ? Math.max(a, b) : answer;
        const smaller = op === 'mul' ? Math.min(a, b) : b;
        assert(larger >= 2 && larger <= 99 && smaller >= 2 && smaller <= 12);
        if (i < 30) assert.equal(larger <= 12, i % 2 === 0);
      }
      const key = (op === 'add' || op === 'mul' ? [Math.min(a, b), Math.max(a, b)] : operands).join(',');
      assert(!used.has(key), `Repeated ${op} question within a set: ${key}`);
      assert(!recent.includes(key), `Repeated ${op} question too soon: ${key}`);
      used.add(key);
      recent.push(key);
      if (recent.length > 8) recent.shift();
    }
  }
}

assert.equal(createFightQuestionGenerator([])(), null);
assert.equal(missingFightSetting(DEFAULT_FIGHT_SETTINGS, [], 2), 'เลือกประเภทโจทย์ก่อน');
assert.ok(missingFightSetting({ ...DEFAULT_FIGHT_SETTINGS, mode: 'math' }, [], 2));
assert.ok(missingFightSetting({ ...DEFAULT_FIGHT_SETTINGS, mode: 'english' }, [], 2));
assert.ok(missingFightSetting({ ...DEFAULT_FIGHT_SETTINGS, mode: 'math' }, ['add'], 1));
assert.equal(missingFightSetting({ ...DEFAULT_FIGHT_SETTINGS, mode: 'math' }, ['add'], 2), null);
assert.equal(missingFightSetting({ ...DEFAULT_FIGHT_SETTINGS, mode: 'english', englishTopics: ['animals'] }, [], 2), null);
assert.equal(createEnglishQuestionGenerator([]).next(), null);

const expectedCounts = [18, 18, 16, 16, 12, 18, 100];
for (const [index, topic] of ALL_ENGLISH_TOPICS.entries()) {
  const words = ENGLISH_WORD_BANK.filter((entry) => entry.topic === topic);
  assert.equal(words.length, expectedCounts[index]);
  assert.equal(new Set(words.map((entry) => entry.thai)).size, words.length);
  assert.ok(words.some((entry) => entry.contextualPrompt?.includes('___')));
  assert.equal(createEnglishQuestionGenerator([topic]).remaining(), words.length * 3);
}

const english = createEnglishQuestionGenerator(ALL_ENGLISH_TOPICS);
const words = new Map(ENGLISH_WORD_BANK.map((entry) => [[entry.topic, entry.word].join(':'), entry]));
const seen = new Set<string>();
assert.equal(english.remaining(), 594);
for (let remaining = english.remaining(); remaining > 0; remaining--) {
  const question = english.next();
  assert.ok(question);
  const entry = words.get([question.topic, question.word].join(':'));
  assert.ok(entry);
  assert.equal(question.choices.length, 4);
  assert.equal(question.choiceLabels.length, 4);
  assert.equal(new Set(question.choiceLabels).size, 4);
  assert.equal(question.choiceLabels[question.answerIndex], question.translation ? entry.thai : entry.word);
  const key = questionIdentity(question);
  assert.ok(!seen.has(key), key);
  assert.equal(questionIdentity({ ...question, choiceLabels: [...question.choiceLabels].reverse() }), key);
  seen.add(key);
  assert.equal(english.remaining(), remaining - 1);
}
assert.equal(english.next(), null);
console.log('fightRules: all assertions passed (594 English question variants)');
