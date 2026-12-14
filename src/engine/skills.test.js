import { test, expect } from 'vitest';
import { SKILLS, skillIndex, generateForSkill, makeChoices, freshChoices } from './skills';
import { seededRng } from './testRng';

const IDS = ['add10', 'sub10', 'add20', 'sub20', 'tens100', 'addsub100', 'mul2510', 'mulTable', 'div', 'addsub1000', 'mul2x1', 'ops10000'];
const GRADES = [1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 5];

const apply = ({ op, a, b }) => ({ '+': a + b, '-': a - b, '×': a * b, '÷': a / b }[op]);
const between = (x, lo, hi) => { expect(x).toBeGreaterThanOrEqual(lo); expect(x).toBeLessThanOrEqual(hi); };

const BOUNDS = {
  add10: (e) => { expect(e.op).toBe('+'); between(e.a, 1, 9); between(e.b, 1, 9); expect(e.answer).toBeLessThanOrEqual(10); },
  sub10: (e) => { expect(e.op).toBe('-'); between(e.a, 1, 10); between(e.b, 1, e.a); },
  add20: (e) => { expect(e.op).toBe('+'); expect(e.a).toBeGreaterThanOrEqual(1); expect(e.b).toBeGreaterThanOrEqual(1); between(e.answer, 11, 20); },
  sub20: (e) => { expect(e.op).toBe('-'); between(e.a, 11, 20); between(e.b, 1, e.a); },
  tens100: (e) => {
    expect(e.a % 10).toBe(0); expect(e.b % 10).toBe(0);
    if (e.op === '+') { expect(e.a).toBeGreaterThanOrEqual(10); expect(e.b).toBeGreaterThanOrEqual(10); expect(e.answer).toBeLessThanOrEqual(100); }
    else { expect(e.op).toBe('-'); between(e.a, 20, 100); between(e.b, 10, e.a); }
  },
  addsub100: (e) => {
    if (e.op === '+') { expect(e.a).toBeGreaterThanOrEqual(1); expect(e.b).toBeGreaterThanOrEqual(1); expect(e.answer).toBeLessThanOrEqual(100); expect(e.a % 10 === 0 && e.b % 10 === 0).toBe(false); }
    else { expect(e.op).toBe('-'); between(e.a, 11, 100); between(e.b, 1, e.a); }
  },
  mul2510: (e) => { expect(e.op).toBe('×'); const f = [e.a, e.b]; expect(f.some((x) => [2, 5, 10].includes(x))).toBe(true); f.forEach((x) => between(x, 1, 10)); },
  mulTable: (e) => { expect(e.op).toBe('×'); between(e.a, 1, 10); between(e.b, 1, 10); },
  div: (e) => { expect(e.op).toBe('÷'); between(e.b, 1, 10); between(e.answer, 1, 10); },
  addsub1000: (e) => {
    if (e.op === '+') { expect(e.a).toBeGreaterThanOrEqual(1); expect(e.b).toBeGreaterThanOrEqual(1); expect(e.answer).toBeLessThanOrEqual(1000); }
    else { expect(e.op).toBe('-'); between(e.a, 101, 1000); between(e.b, 1, e.a); }
  },
  mul2x1: (e) => {
    if (e.op === '×') { between(e.a, 11, 99); between(e.b, 2, 9); }
    else { expect(e.op).toBe('÷'); between(e.b, 2, 9); between(e.answer, 11, 99); }
  },
  ops10000: (e) => {
    if (e.op === '+') { expect(e.a).toBeGreaterThanOrEqual(100); expect(e.b).toBeGreaterThanOrEqual(100); expect(e.answer).toBeLessThanOrEqual(10000); }
    else if (e.op === '-') { between(e.a, 1000, 10000); between(e.b, 1, e.a); }
    else if (e.op === '×') { const ok = (between3(e.a) && e.b >= 2 && e.b <= 9) || (e.a >= 11 && e.a <= 99 && e.b >= 11 && e.b <= 99); expect(ok).toBe(true); }
    else { expect(e.op).toBe('÷'); between(e.b, 2, 12); expect(e.answer).toBeGreaterThanOrEqual(100); expect(e.a).toBeLessThanOrEqual(10000); }
  },
};
const between3 = (x) => x >= 100 && x <= 999;

test('the skill ladder', () => {
  expect(SKILLS.map((s) => s.id)).toEqual(IDS);
  expect(SKILLS.map((s) => s.grade)).toEqual(GRADES);
  expect(skillIndex('mulTable')).toBe(7);
});

test.each(IDS)('%s generates valid exercises (1000 runs)', (id) => {
  for (let i = 0; i < 1000; i++) {
    const e = generateForSkill(id, seededRng(i));
    expect(e.skill).toBe(id);
    expect(e.answer).toBe(apply(e));
    expect(Number.isInteger(e.answer)).toBe(true);
    expect(e.answer).toBeGreaterThanOrEqual(0);
    if (e.op === '÷') { expect(e.b).toBeGreaterThanOrEqual(1); expect(e.a % e.b).toBe(0); }
    BOUNDS[id](e);
  }
});

test('ops10000 uses all four operations', () => {
  const ops = new Set(Array.from({ length: 200 }, (_, i) => generateForSkill('ops10000', seededRng(i)).op));
  expect([...ops].sort()).toEqual(['+', '-', '×', '÷'].sort());
});

test('makeChoices gives 4 distinct non-negative integers including the answer', () => {
  for (let i = 0; i < 1000; i++) {
    const rng = seededRng(i);
    const e = generateForSkill(IDS[i % IDS.length], rng);
    const c = makeChoices(e, rng);
    expect(c).toHaveLength(4);
    expect(new Set(c).size).toBe(4);
    c.forEach((x) => { expect(Number.isInteger(x)).toBe(true); expect(x).toBeGreaterThanOrEqual(0); });
    expect(c).toContain(e.answer);
  }
});

test('makeChoices copes with few candidates', () => {
  const c = makeChoices({ skill: 'add10', op: '+', a: 0, b: 1, answer: 1 }, seededRng(3));
  expect(new Set(c).size).toBe(4);
  expect(c).toContain(1);
});

test('unknown skill throws', () => {
  expect(() => generateForSkill('nope')).toThrow();
});

test('freshChoices: after a miss, four new answers - the right one and none of the wrong ones shown before', () => {
  for (let i = 0; i < 1000; i++) {
    const rng = seededRng(i);
    const e = generateForSkill(IDS[i % IDS.length], rng);
    const shown = makeChoices(e, rng);
    const c = freshChoices({ ...e, choices: shown }, shown, rng);
    expect(c).toHaveLength(4);
    expect(new Set(c).size).toBe(4);
    expect(c).toContain(e.answer);
    c.forEach((x) => { expect(Number.isInteger(x)).toBe(true); expect(x).toBeGreaterThanOrEqual(0); });
    expect(c.filter((x) => x !== e.answer && shown.includes(x))).toEqual([]);
  }
});

test('freshChoices keeps a sequence on its own jumps and copes with a tiny answer', () => {
  const seq = { kind: 'sequence', terms: [100, 200, 300, 400], step: 100, answer: 500, choices: [500, 400, 600, 700] };
  const c = freshChoices(seq, seq.choices, seededRng(2));
  c.forEach((x) => expect(Math.abs((x - 500) % 100)).toBe(0));
  expect(c.filter((x) => x !== 500 && seq.choices.includes(x))).toEqual([]);
  const tiny = { op: '+', a: 0, b: 1, answer: 1, choices: [1, 0, 2, 3] };
  const t = freshChoices(tiny, tiny.choices, seededRng(3));
  expect(new Set(t).size).toBe(4);
  expect(t.filter((x) => [0, 2, 3].includes(x))).toEqual([]);
});
