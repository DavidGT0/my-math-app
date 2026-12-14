import { test, expect } from 'vitest';
import { startStage, currentQuestion, stageAnswer, isStageDone, stageResults, starsFor, exerciseSize } from './stage';
import { seededRng } from './testRng';

const makeQuestions = (mode = 'choice') => Array.from({ length: 8 }, (_, i) => ({
  id: `q${i}`, skill: 'add10', op: '+', a: 1, b: i + 1, answer: i + 2, mode,
  choices: mode === 'choice' ? [i + 2, i + 3, i + 4, i + 5] : null,
}));

const answerRight = (s) => stageAnswer(s, currentQuestion(s).answer);
const answerWrong = (s) => {
  const q = currentQuestion(s);
  return stageAnswer(s, (s.shownChoices ?? [q.answer + 1]).find((c) => c !== q.answer));
};

test('all correct gives 8 first tries and 3 stars', () => {
  let s = startStage(makeQuestions());
  for (let i = 1; i <= 8; i++) {
    expect(stageResults(s)).toBeNull();
    const r = answerRight(s);
    expect(r.event).toBe('correct');
    s = r.state;
    expect(s.done).toBe(i);
  }
  expect(isStageDone(s)).toBe(true);
  expect(currentQuestion(s)).toBeNull();
  const res = stageResults(s);
  expect(res.firstTryCorrectCount).toBe(8);
  expect(res.stars).toBe(3);
  expect(res.results.map((r) => r.exercise.id)).toEqual(['q0', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7']);
  expect(res.results.every((r) => r.firstTryCorrect && r.mode === 'choice')).toBe(true);
});

test('a wrong answer brings a whole new set of choices and counts against the first try', () => {
  const s0 = startStage(makeQuestions());
  const { state: s1, event } = stageAnswer(s0, 3, seededRng(1));
  expect(event).toBe('wrong');
  expect(s1.firstTry.q0).toBe(false);
  expect(s1.shownChoices).toHaveLength(4);
  expect(s1.shownChoices).toContain(2);
  expect(s1.shownChoices.filter((c) => [3, 4, 5].includes(c))).toEqual([]);
  expect(s1.done).toBe(0);
  expect(currentQuestion(s1).id).toBe('q0');
  const { state: s2, event: e2 } = answerRight(s1);
  expect(e2).toBe('correct');
  expect(s2.firstTry.q0).toBe(false);
  expect(s2.shownChoices).toEqual(makeQuestions()[1].choices);
  expect(s0.shownChoices).toEqual([2, 3, 4, 5]);
});

test('two wrong answers reveal and requeue once, then finish the question', () => {
  let s = startStage(makeQuestions());
  s = answerWrong(s).state;
  const r = answerWrong(s);
  expect(r.event).toBe('reveal');
  s = r.state;
  expect(s.queue[s.queue.length - 1]).toBe('q0');
  expect(s.queue[0]).toBe('q1');
  expect(s.done).toBe(0);
  expect(s.attempts).toBe(0);
  for (let i = 0; i < 7; i++) s = answerRight(s).state;
  expect(currentQuestion(s).id).toBe('q0');
  s = answerWrong(s).state;
  const last = answerWrong(s);
  expect(last.event).toBe('reveal');
  expect(last.state.done).toBe(8);
  expect(isStageDone(last.state)).toBe(true);
  expect(stageResults(last.state).firstTryCorrectCount).toBe(7);
});

test('always wrong still finishes with 1 star', () => {
  let s = startStage(makeQuestions());
  let steps = 0;
  while (!isStageDone(s)) {
    s = answerWrong(s).state;
    steps++;
    expect(steps).toBeLessThanOrEqual(32);
  }
  expect(stageResults(s)).toMatchObject({ firstTryCorrectCount: 0, stars: 1 });
});

test('pad mode has no choices', () => {
  let s = startStage(makeQuestions('pad'));
  expect(s.shownChoices).toBeNull();
  s = stageAnswer(s, 99).state;
  expect(s.shownChoices).toBeNull();
  s = answerRight(s).state;
  expect(s.shownChoices).toBeNull();
});

test('starsFor', () => {
  expect([8, 7, 6, 5, 4, 0].map(starsFor)).toEqual([3, 3, 2, 2, 1, 1]);
});

test('the reveal says whether the question comes back', () => {
  let s = startStage(makeQuestions());
  s = answerWrong(s).state;
  const first = answerWrong(s);
  expect(first.comesBack).toBe(true);
  s = first.state;
  for (let i = 0; i < 7; i++) s = answerRight(s).state;
  s = answerWrong(s).state;
  const second = answerWrong(s);
  expect(second.event).toBe('reveal');
  expect(second.comesBack).toBe(false);
});

test('long exercises get a smaller size class', () => {
  const q = (a, op, b, answer) => ({ a, op, b, answer });
  expect(exerciseSize(q(1, '+', 6, 7))).toBe('');
  expect(exerciseSize(q(7, '+', 8, 15))).toBe('');
  expect(exerciseSize(q(45, '+', 38, 83))).toBe('long');
  expect(exerciseSize(q(999, '×', 9, 8991))).toBe('long');
  expect(exerciseSize(q(9999, '÷', 12, 833))).toBe('xlong');
  expect(exerciseSize(q(8991, '+', 1009, 10000))).toBe('xlong');
  expect(exerciseSize(q(7, '+', 8, 15), 5)).toBe('long');
});

test('puzzle rows get a size class too', async () => {
  const { questionSize } = await import('./stage');
  expect(questionSize({ kind: 'exercise', a: 7, b: 8, answer: 15 })).toBe('');
  expect(questionSize({ kind: 'missing', hide: 'a', a: 7, b: 5, result: 12, answer: 7 })).toBe('');
  expect(questionSize({ kind: 'missing', hide: 'b', a: 8991, b: 1009, result: 10000, answer: 1009 })).toBe('xlong');
  expect(questionSize({ kind: 'sequence', terms: [3, 6, 9, 12], answer: 15 })).toBe('');
  expect(questionSize({ kind: 'sequence', terms: [250, 500, 750, 1000], answer: 1250 })).toBe('xlong');
  expect(questionSize({ kind: 'sequence', terms: [100, 200, 300, 400], answer: 500 })).toBe('long');
  expect(questionSize({ kind: 'story', a: 3, b: 4, answer: 7 })).toBe('');
});

test('a question missed twice when nothing else is left does not come straight back', () => {
  let s = startStage(makeQuestions().slice(0, 1));
  s = answerWrong(s).state;
  const r = answerWrong(s);
  expect(r.event).toBe('reveal');
  expect(r.comesBack).toBe(false);
  expect(isStageDone(r.state)).toBe(true);
  expect(stageResults(r.state).results[0].firstTryCorrect).toBe(false);
});
