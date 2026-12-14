import { test, expect } from 'vitest';
import {
  KNOWN_START, MAX_MISTAKES, STAGE_SIZE,
  createBrain, adjustBrainForGrade, normalizeBrain, currentSkill, answerMode, planStage, applyStageResults,
} from './brain';
import { SKILLS } from './skills';
import { seededRng } from './testRng';
import { puzzleKey } from './puzzles';

const key = (q) => (q.kind && q.kind !== 'exercise' ? puzzleKey(q) : `${q.op}|${q.a}|${q.b}`);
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
  expect(adjustBrainForGrade(up, 3)).toEqual(up);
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

test('planStage focuses on a weak skill before the newest one', () => {
  for (let seed = 0; seed < 50; seed++) {
    const b = createBrain(3);
    b.mastery.sub20 = 40;
    expect(currentSkill(b)).toBe('sub20');
    const qs = planStage(b, seededRng(seed));
    expect(qs[0].skill).not.toBe('sub20');
    expect(qs[0].mode).toBe('pad');
    expect(qs.filter((q) => q.skill === 'sub20').length).toBeGreaterThanOrEqual(5);
    expect(new Set(qs.map(key)).size).toBe(8);
  }
});

test('planStage with nothing weak focuses on the newest skill', () => {
  const qs = planStage(createBrain(3), seededRng(4));
  expect(qs[0].skill).not.toBe('mulTable');
  expect(qs.filter((q) => q.skill === 'mulTable').length).toBeGreaterThanOrEqual(5);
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

test('always wrong steps down to easier skills, never negative', () => {
  let b = createBrain(3);
  for (let i = 0; i < 30; i++) {
    const qs = planStage(b, seededRng(i));
    b = applyStageResults(b, qs.map((q) => result(q, q.mode, false)));
  }
  Object.values(b.mastery).forEach((v) => expect(v).toBeGreaterThanOrEqual(0));
  const below = (id) => SKILLS.findIndex((s) => s.id === id) < SKILLS.findIndex((s) => s.id === 'mulTable');
  expect(below(currentSkill(b))).toBe(true);
  const qs = planStage(b, seededRng(99));
  expect(qs).toHaveLength(8);
  expect(qs.filter((q) => below(q.skill)).length).toBeGreaterThanOrEqual(5);
});

test('a struggling child recovers back up to the newest skill', () => {
  let b = createBrain(2);
  b.mastery.add20 = 30;
  for (let i = 0; i < 10 && currentSkill(b) !== 'tens100'; i++) {
    const qs = planStage(b, seededRng(i));
    b = applyStageResults(b, qs.map((q) => result(q, q.mode, true)));
  }
  expect(currentSkill(b)).toBe('tens100');
});

test('raising the grade never locks progress made above it', () => {
  const b = { mastery: { ...createBrain(3).mastery, div: 20 }, mistakes: [] };
  const up = adjustBrainForGrade(b, 3, 1);
  expect(up.mastery.div).toBe(20);
});

test('lowering the grade locks unproven skills above it, keeps proven ones', () => {
  const down = adjustBrainForGrade(createBrain(4), 2, 4);
  expect(Object.keys(down.mastery)).toEqual(['add10', 'sub10', 'add20', 'sub20', 'tens100']);
  expect(currentSkill(down)).toBe('tens100');

  const proven = createBrain(4);
  proven.mastery.mulTable = 85;
  proven.mistakes = [{ ...ex('mul2x1', '×', 12, 3, 36), streak: 0 }, { ...ex('add10', '+', 1, 2, 3), streak: 0 }];
  const kept = adjustBrainForGrade(proven, 2, 4);
  expect(kept.mastery.mulTable).toBe(85);
  expect('div' in kept.mastery).toBe(false);
  expect(kept.mistakes.map((m) => m.skill)).toEqual(['add10']);

  const back = adjustBrainForGrade(adjustBrainForGrade(createBrain(1), 3, 1), 1, 3);
  expect(Object.keys(back.mastery)).toEqual(['add10']);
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

test('every stage mixes in exactly two puzzles', () => {
  for (let seed = 0; seed < 50; seed++) {
    const qs = planStage(createBrain(1), seededRng(seed));
    expect(qs).toHaveLength(8);
    expect(qs[0].kind).toBe('exercise');
    expect(qs.filter((q) => q.kind !== 'exercise')).toHaveLength(2);
    qs.filter((q) => q.kind !== 'exercise').forEach((q) => expect(['missing', 'sequence', 'story']).toContain(q.kind));
    expect(new Set(qs.map(key)).size).toBe(8);
    qs.forEach((q) => { if (q.choices) expect(q.choices).toContain(q.answer); });
  }
});

test('stories for the youngest, missing numbers and sequences later', () => {
  const kinds = (grade) => new Set(Array.from({ length: 200 }, (_, i) => planStage(createBrain(grade), seededRng(i))).flat().map((q) => q.kind));
  expect(kinds(1).has('story')).toBe(true);
  const g3 = kinds(3);
  expect(g3.has('missing')).toBe(true);
  expect(g3.has('sequence')).toBe(true);
});

test('a missed puzzle lowers mastery but is not replayed as a mistake', () => {
  const b = { mastery: { add10: 50 }, mistakes: [] };
  const puzzle = { skill: 'add10', kind: 'sequence', terms: [2, 4, 6, 8], step: 2, answer: 10 };
  const after = applyStageResults(b, [result(puzzle, 'choice', false)]);
  expect(after.mastery.add10).toBe(42);
  expect(after.mistakes).toEqual([]);
});

const brainAt = (skillId) => {
  const upTo = SKILLS.findIndex((s) => s.id === skillId);
  return { mastery: Object.fromEntries(SKILLS.slice(0, upTo + 1).map((s, i) => [s.id, i === upTo ? 0 : KNOWN_START])), mistakes: [] };
};

test('wrong choices in a sequence follow the sequence jump', () => {
  let checked = 0;
  for (const { id } of SKILLS) {
    for (let seed = 0; seed < 150; seed++) {
      planStage(brainAt(id), seededRng(seed)).filter((q) => q.kind === 'sequence' && q.choices).forEach((q) => {
        checked++;
        q.choices.forEach((c) => expect(Math.abs(c - q.answer) % Math.abs(q.step)).toBe(0));
      });
    }
  }
  expect(checked).toBeGreaterThan(200);
});

test('a puzzle never reuses the numbers of an exercise in the same stage', () => {
  for (let seed = 0; seed < 300; seed++) {
    const qs = planStage(createBrain(1), seededRng(seed));
    const exercises = new Set(qs.filter((q) => q.kind === 'exercise').map((q) => `${q.op}|${q.a}|${q.b}`));
    qs.filter((q) => q.kind === 'story' || q.kind === 'missing')
      .forEach((q) => expect(exercises.has(`${q.op}|${q.a}|${q.b}`)).toBe(false));
  }
});

test('a mistake that is halfway through its replays survives when the list is full', () => {
  const replaying = { ...ex('add20', '+', 10, 1, 11), streak: 1 };
  const waiting = Array.from({ length: MAX_MISTAKES - 1 }, (_, i) => ({ ...ex('add20', '+', 10, i + 2, i + 12), streak: 0 }));
  const b = applyStageResults({ mastery: { add20: 50 }, mistakes: [replaying, ...waiting] },
    [result(ex('add20', '+', 11, 9, 20), 'choice', false)]);
  expect(b.mistakes).toHaveLength(MAX_MISTAKES);
  expect(b.mistakes[0]).toEqual(replaying);
  expect(b.mistakes.some((m) => m.b === 2)).toBe(false);
  expect(b.mistakes[MAX_MISTAKES - 1].b).toBe(9);
});

test('saved mistakes with a wrong answer, broken numbers or a locked skill are dropped', () => {
  const good = { ...ex('add10', '+', 1, 2, 3), streak: 0 };
  const b = normalizeBrain({ mastery: { add10: 10 }, mistakes: [
    good,
    { ...good, answer: 4 },
    { ...good, a: 1.5, answer: 3.5 },
    { ...good, a: -1, answer: 1 },
    { ...ex('mulTable', '×', 3, 4, 12), streak: 0 },
    { ...ex('add10', '÷', 7, 0, 0), streak: 0 },
  ] }, 1);
  expect(b.mistakes).toEqual([good]);
});

test('a replayed mistake missed again goes to the back of the list, so it is not the first one dropped', () => {
  const again = ex('add20', '+', 10, 1, 11);
  const others = Array.from({ length: MAX_MISTAKES - 1 }, (_, i) => ({ ...ex('add20', '+', 10, i + 2, i + 12), streak: 0 }));
  let b = applyStageResults({ mastery: { add20: 50 }, mistakes: [{ ...again, streak: 1 }, ...others] }, [result(again, 'choice', false)]);
  expect(b.mistakes[MAX_MISTAKES - 1]).toEqual({ ...again, streak: 0 });
  b = applyStageResults(b, [result(ex('add20', '+', 11, 9, 20), 'choice', false)]);
  expect(b.mistakes.some((m) => m.b === 1 && m.a === 10)).toBe(true);
});
