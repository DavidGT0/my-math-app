import { test, expect } from 'vitest';
import { SKILLS, makeChoices } from './skills';
import { PUZZLE_KINDS, STORY_OBJECTS, STORY_TEMPLATE_COUNT, puzzleKindsFor, makePuzzle, puzzleKey } from './puzzles';
import { seededRng } from './testRng';

const apply = (op, a, b) => ({ '+': a + b, '-': a - b, '×': a * b, '÷': a / b }[op]);
const isNonNegInt = (n) => Number.isInteger(n) && n >= 0;

const cases = SKILLS.flatMap((s) => puzzleKindsFor(s.id).map(({ kind }) => [s.id, kind]));

test('kinds and weights by grade', () => {
  expect(PUZZLE_KINDS).toEqual(['missing', 'sequence', 'story']);
  const w = (id) => Object.fromEntries(puzzleKindsFor(id).map(({ kind, weight }) => [kind, weight]));
  expect(w('add10')).toEqual({ story: 3, missing: 1, sequence: 1 });
  expect(w('tens100')).toEqual({ story: 2, missing: 2, sequence: 2 });
  expect(w('mulTable')).toEqual({ story: 1, missing: 2, sequence: 2 });
  expect(w('div').story).toBe(1);
  expect(w('mul2x1').story).toBeUndefined();
  expect(w('ops10000')).toEqual({ missing: 2, sequence: 2 });
});

test.each(cases)('%s %s puzzles are always right (1000 runs)', (skill, kind) => {
  for (let i = 0; i < 1000; i++) {
    const rng = seededRng(i);
    const p = makePuzzle(skill, kind, rng);
    expect(p.skill).toBe(skill);
    expect(p.kind).toBe(kind);
    expect(isNonNegInt(p.answer)).toBe(true);
    if (kind === 'missing') {
      const a = p.hide === 'a' ? p.answer : p.a;
      const b = p.hide === 'b' ? p.answer : p.b;
      expect(apply(p.op, a, b)).toBe(p.result);
      expect(p[p.hide]).toBe(p.answer);
    } else if (kind === 'sequence') {
      expect(p.terms).toHaveLength(4);
      p.terms.forEach((t) => expect(isNonNegInt(t)).toBe(true));
      expect(p.step).not.toBe(0);
      for (let k = 1; k < 4; k++) expect(p.terms[k] - p.terms[k - 1]).toBe(p.step);
      expect(p.answer).toBe(p.terms[3] + p.step);
    } else {
      expect(p.answer).toBe(apply(p.op, p.a, p.b));
      expect(p.template).toBeGreaterThanOrEqual(0);
      expect(p.template).toBeLessThan(STORY_TEMPLATE_COUNT[p.op]);
      expect(STORY_OBJECTS).toContain(p.object);
    }
    const choices = makeChoices(kind === 'story' ? p : { answer: p.answer }, rng, p.extraChoices);
    expect(choices).toHaveLength(4);
    expect(new Set(choices).size).toBe(4);
    choices.forEach((c) => expect(isNonNegInt(c)).toBe(true));
    expect(choices).toContain(p.answer);
  }
});

test('sequences go both up and down', () => {
  const steps = Array.from({ length: 100 }, (_, i) => makePuzzle('mulTable', 'sequence', seededRng(i)).step);
  expect(steps.some((s) => s > 0)).toBe(true);
  expect(steps.some((s) => s < 0)).toBe(true);
});

test('missing puzzles hide either number', () => {
  const hides = new Set(Array.from({ length: 50 }, (_, i) => makePuzzle('add20', 'missing', seededRng(i)).hide));
  expect([...hides].sort()).toEqual(['a', 'b']);
});

test('extra choices join the candidates', () => {
  const seen = Array.from({ length: 50 }, (_, i) => makeChoices({ answer: 0 }, seededRng(i), [5]));
  expect(seen.some((c) => c.includes(5))).toBe(true);
  seen.forEach((c) => expect(new Set(c).size).toBe(4));
});

test('puzzleKey tells different puzzles apart', () => {
  const keys = new Set(Array.from({ length: 30 }, (_, i) => puzzleKey(makePuzzle('mulTable', 'missing', seededRng(i)))));
  expect(keys.size).toBeGreaterThan(20);
  expect(puzzleKey(makePuzzle('add10', 'story', seededRng(1)))).toMatch(/^story\|/);
});

test('stories never use 1 or 0 (no "1 דגים")', () => {
  SKILLS.filter((s) => puzzleKindsFor(s.id).some((k) => k.kind === 'story')).forEach(({ id }) => {
    for (let i = 0; i < 500; i++) {
      const p = makePuzzle(id, 'story', seededRng(i));
      expect(p.a).toBeGreaterThanOrEqual(2);
      expect(p.b).toBeGreaterThanOrEqual(2);
    }
  });
});

test('grade-1 sequences only go up', () => {
  SKILLS.filter((s) => s.grade === 1).forEach(({ id }) => {
    for (let i = 0; i < 300; i++) expect(makePuzzle(id, 'sequence', seededRng(i)).step).toBeGreaterThan(0);
  });
});
