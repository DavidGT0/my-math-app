import { test, expect } from 'vitest';
import {
  KNOWN_START, MAX_MISTAKES, STAGE_SIZE,
  createBrain, adjustBrainForGrade, normalizeBrain, currentSkill, answerMode, planStage, applyStageResults,
} from './brain';
import { SKILLS } from './skills';
import { seededRng } from './testRng';

const key = (q) => `${q.op}|${q.a}|${q.b}`;
const deepFreeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && deepFreeze(v)); return Object.freeze(o); };
const ex = (skill, op, a, b, answer) => ({ skill, op, a, b, answer });
const result = (exercise, mode, firstTryCorrect) => ({ exercise, mode, firstTryCorrect });

test('createBrain(1) starts with only add10', () => {
  expect(createBrain(1)).toEqual({ mastery: { add10: 0 }, mistakes: [] });
});

test('createBrain(3) knows grades 1-2 and starts at mulTable', () => {
  const b = createBrain(3);
  SKILLS.filter((s) => s.grade < 3).forEach((s) => expect(b.mastery[s.id]).toBe(KNOWN_START));
  expect(b.mastery.mulTable).toBe(0);
  expect('div' in b.mastery).toBe(false);
  expect(currentSkill(b)).toBe('mulTable');
});

test('createBrain(6) knows everything', () => {
  const b = createBrain(6);
  expect(Object.keys(b.mastery)).toHaveLength(12);
  Object.values(b.mastery).forEach((v) => expect(v).toBe(KNOWN_START));
  expect(currentSkill(b)).toBe('ops10000');
});

test('adjustBrainForGrade raises but never lowers', () => {
  const b = { ...createBrain(1), mastery: { add10: 95 } };
  const up = adjustBrainForGrade(b, 3);
  expect(up.mastery.add10).toBe(95);
  expect(up.mastery.sub10).toBe(KNOWN_START);
  expect(up.mastery.mulTable).toBe(0);
  expect(adjustBrainForGrade(up, 1)).toEqual(up);
});

test('answerMode switches to pad at 50', () => {
  expect(answerMode({ mastery: { add10: 49 }, mistakes: [] }, 'add10')).toBe('choice');
  expect(answerMode({ mastery: { add10: 50 }, mistakes: [] }, 'add10')).toBe('pad');
});

test('planStage for a new grade-1 brain', () => {
  const qs = planStage(createBrain(1), seededRng(1));
  expect(qs).toHaveLength(STAGE_SIZE);
  expect(qs.map((q) => q.id)).toEqual(['q0', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7']);
  qs.forEach((q) => {
    expect(q.skill).toBe('add10');
    expect(q.mode).toBe('choice');
    expect(q.choices).toContain(q.answer);
  });
  expect(new Set(qs.map(key)).size).toBe(8);
});

test('planStage mixes a known warm-up, weak review and the current skill', () => {
  for (let seed = 0; seed < 50; seed++) {
    const b = createBrain(3);
    b.mastery.sub20 = 40;
    const qs = planStage(b, seededRng(seed));
    expect(qs[0].skill).not.toBe('mulTable');
    expect(qs[0].mode).toBe('pad');
    expect(qs[0].choices).toBeNull();
    expect(qs.slice(1).some((q) => q.skill === 'sub20')).toBe(true);
    expect(qs.filter((q) => q.skill === 'mulTable').length).toBeGreaterThanOrEqual(5);
    expect(new Set(qs.map(key)).size).toBe(8);
  }
});

test('planStage replays the two oldest mistakes exactly', () => {
  const b = createBrain(1);
  b.mistakes = [
    { ...ex('add10', '+', 3, 4, 7), streak: 0 },
    { ...ex('add10', '+', 2, 6, 8), streak: 1 },
    { ...ex('add10', '+', 5, 5, 10), streak: 0 },
  ];
  const keys = planStage(b, seededRng(7)).map(key);
  expect(keys).toContain('+|3|4');
  expect(keys).toContain('+|2|6');
});

test('applyStageResults changes mastery by mode and clamps', () => {
  const b = deepFreeze({ mastery: { add10: 50, sub10: 98, add20: 3 }, mistakes: [] });
  const after = applyStageResults(b, [
    result(ex('add10', '+', 1, 2, 3), 'pad', true),
    result(ex('add10', '+', 1, 3, 4), 'choice', true),
    result(ex('sub10', '-', 5, 2, 3), 'pad', true),
    result(ex('add20', '+', 9, 9, 18), 'choice', false),
  ]);
  expect(after.mastery).toMatchObject({ add10: 66, sub10: 100, add20: 0 });
  expect(b.mastery.add10).toBe(50);
});

test('a wrong first try becomes a mistake, two right replays clear it', () => {
  const e = ex('add10', '+', 3, 4, 7);
  let b = applyStageResults(createBrain(1), [result(e, 'choice', false)]);
  expect(b.mistakes).toEqual([{ ...e, streak: 0 }]);
  b = applyStageResults(b, [result(e, 'choice', true)]);
  expect(b.mistakes[0].streak).toBe(1);
  const reset = applyStageResults(b, [result(e, 'choice', false)]);
  expect(reset.mistakes[0].streak).toBe(0);
  b = applyStageResults(b, [result(e, 'choice', true)]);
  expect(b.mistakes).toEqual([]);
});

test('the mistake list keeps the newest 20', () => {
  const results = Array.from({ length: 25 }, (_, i) => result(ex('add20', '+', 10, i + 1, i + 11), 'choice', false));
  const b = applyStageResults({ mastery: { add20: 50 }, mistakes: [] }, results);
  expect(b.mistakes).toHaveLength(MAX_MISTAKES);
  expect(b.mistakes[0].b).toBe(6);
  expect(b.mistakes[19].b).toBe(25);
});

test('reaching 80 unlocks the next skill', () => {
  const b = applyStageResults({ mastery: { add10: 76 }, mistakes: [] }, [result(ex('add10', '+', 1, 1, 2), 'pad', true)]);
  expect(b.mastery).toEqual({ add10: 86, sub10: 0 });
  expect(currentSkill(b)).toBe('sub10');
});

test('always wrong never goes negative or re-locks', () => {
  let b = createBrain(2);
  for (let i = 0; i < 20; i++) {
    const qs = planStage(b, seededRng(i));
    b = applyStageResults(b, qs.map((q) => result(q, q.mode, false)));
  }
  Object.values(b.mastery).forEach((v) => expect(v).toBeGreaterThanOrEqual(0));
  expect(currentSkill(b)).toBe('tens100');
  expect(planStage(b, seededRng(99))).toHaveLength(8);
});

test('normalizeBrain repairs bad saved data', () => {
  expect(normalizeBrain(null, 2)).toEqual(createBrain(2));
  expect(normalizeBrain({ mastery: 'x' }, 1)).toEqual(createBrain(1));
  expect(normalizeBrain({ mastery: { bogus: 5 } }, 1)).toEqual(createBrain(1));
  expect(normalizeBrain({ mastery: { add10: 150, bogus: 5 } }, 1).mastery).toEqual({ add10: 100 });
  const good = { ...ex('add10', '+', 1, 2, 3), streak: 1 };
  const b = normalizeBrain({ mastery: { add10: 10 }, mistakes: [good, { skill: 'nope', op: '+', a: 1, b: 1, answer: 2 }, { ...good, a: 'x' }, null] }, 1);
  expect(b.mistakes).toEqual([good]);
});
