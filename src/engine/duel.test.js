import { test, expect } from 'vitest';
import { DUEL_TARGET, WRONG_HOLD_MS, duelQuestion, createDuel, duelAnswer } from './duel';
import { createBrain } from './brain';
import { SKILLS } from './skills';
import { seededRng } from './testRng';

const deepFreeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && deepFreeze(v)); return Object.freeze(o); };
const gradeOf = (id) => SKILLS.find((s) => s.id === id).grade;
const qKey = (q) => `${q.op}|${q.a}|${q.b}`;
const wrongOf = (q) => q.choices.find((c) => c !== q.answer);
const brains = [createBrain(1), createBrain(3)];

test('constants', () => {
  expect(DUEL_TARGET).toBe(10);
  expect(WRONG_HOLD_MS).toBe(1000);
});

test('createDuel gives each player a 4-choice question from their own brain', () => {
  const d = createDuel(brains, seededRng(1));
  expect(d.winner).toBeNull();
  d.players.forEach((p, i) => {
    expect(p.score).toBe(0);
    expect(p.heldUntil).toBe(0);
    expect(p.question.mode).toBe('choice');
    expect(p.question.kind).toBe('exercise');
    expect(p.question.choices).toHaveLength(4);
    expect(p.question.choices).toContain(p.question.answer);
    expect(p.question.skill in brains[i].mastery).toBe(true);
  });
});

test('each player gets questions at their own level', () => {
  const g1 = Array.from({ length: 200 }, (_, i) => duelQuestion(brains[0], seededRng(i)));
  g1.forEach((q) => expect(gradeOf(q.skill)).toBe(1));
  const g3 = Array.from({ length: 200 }, (_, i) => duelQuestion(brains[1], seededRng(i)));
  const mul = g3.filter((q) => q.skill === 'mulTable').length;
  expect(mul).toBeGreaterThan(110);
  expect(mul).toBeLessThan(200);
});

test('duelQuestion avoids repeating the previous exercise', () => {
  for (let i = 0; i < 100; i++) {
    const rng = seededRng(i);
    const first = duelQuestion(brains[0], rng);
    expect(qKey(duelQuestion(brains[0], rng, first))).not.toBe(qKey(first));
  }
});

test('a right answer scores for that player only and brings a new question', () => {
  const d = deepFreeze(createDuel(brains, seededRng(2)));
  const q = d.players[1].question;
  const { duel, event } = duelAnswer(d, 1, q.answer, 5000, brains, seededRng(3));
  expect(event).toBe('correct');
  expect(duel.players[1].score).toBe(1);
  expect(qKey(duel.players[1].question)).not.toBe(qKey(q));
  expect(duel.players[0]).toBe(d.players[0]);
});

test('a wrong answer brings a whole new set of tiles and holds that player for one second', () => {
  const d = deepFreeze(createDuel(brains, seededRng(4)));
  const q = d.players[0].question;
  const wrong = wrongOf(q);
  const r = duelAnswer(d, 0, wrong, 5000, brains, seededRng(5));
  expect(r.event).toBe('wrong');
  expect(r.duel.players[0].score).toBe(0);
  expect(r.duel.players[0].heldUntil).toBe(6000);
  const fresh = r.duel.players[0].question.choices;
  expect(fresh).toHaveLength(4);
  expect(fresh).toContain(q.answer);
  expect(fresh.filter((c) => c !== q.answer && q.choices.includes(c))).toEqual([]);
  expect(r.duel.players[0].question.answer).toBe(q.answer);
  expect(duelAnswer(r.duel, 0, q.answer, 5999, brains).event).toBe('ignored');
  expect(duelAnswer(r.duel, 0, q.answer, 6000, brains).event).toBe('correct');
  // the other player is never held
  const other = r.duel.players[1].question;
  expect(duelAnswer(r.duel, 1, other.answer, 5001, brains).event).toBe('correct');
});

test('a value that is not on the tiles is ignored', () => {
  const d = createDuel(brains, seededRng(6));
  expect(duelAnswer(d, 0, null, 100, brains).event).toBe('ignored');
  expect(duelAnswer(d, 0, -12345, 100, brains).event).toBe('ignored');
});

test('ten right answers win once, then every tap is ignored', () => {
  let d = createDuel(brains, seededRng(7));
  const events = [];
  for (let i = 0; i < DUEL_TARGET; i++) {
    const r = duelAnswer(d, 0, d.players[0].question.answer, 1000 * i, brains, seededRng(100 + i));
    events.push(r.event);
    d = r.duel;
  }
  expect(events.filter((e) => e === 'win')).toHaveLength(1);
  expect(events[DUEL_TARGET - 1]).toBe('win');
  expect(d.winner).toBe(0);
  expect(d.players[0].score).toBe(10);
  const frozen = deepFreeze(d);
  [0, 1].forEach((p) => {
    const r = duelAnswer(frozen, p, frozen.players[p].question.answer, 99999, brains);
    expect(r.event).toBe('ignored');
    expect(r.duel).toBe(frozen);
  });
});
