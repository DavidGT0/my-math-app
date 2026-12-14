// The skill ladder: each skill knows how to make one kind of exercise.

export const SKILLS = [
  { id: 'add10', grade: 1 },
  { id: 'sub10', grade: 1 },
  { id: 'add20', grade: 1 },
  { id: 'sub20', grade: 1 },
  { id: 'tens100', grade: 2 },
  { id: 'addsub100', grade: 2 },
  { id: 'mul2510', grade: 2 },
  { id: 'mulTable', grade: 3 },
  { id: 'div', grade: 3 },
  { id: 'addsub1000', grade: 3 },
  { id: 'mul2x1', grade: 4 },
  { id: 'ops10000', grade: 5 },
];

export function skillIndex(id) {
  return SKILLS.findIndex((s) => s.id === id);
}

// Random integer in [lo, hi].
const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
const coin = (rng) => rng() < 0.5;

const ex = (op, a, b) => {
  const answer = { '+': a + b, '-': a - b, '×': a * b, '÷': a / b }[op];
  return { op, a, b, answer };
};

function plus(rng, minA, maxSum, minB = minA) {
  const a = int(rng, minA, maxSum - minB);
  const b = int(rng, minB, maxSum - a);
  return ex('+', a, b);
}

function minus(rng, minA, maxA, minB = 1) {
  const a = int(rng, minA, maxA);
  return ex('-', a, int(rng, minB, a));
}

function divide(rng, minD, maxD, minQ, maxQ) {
  const d = int(rng, minD, maxD);
  const q = int(rng, minQ, typeof maxQ === 'function' ? maxQ(d) : maxQ);
  return ex('÷', d * q, d);
}

const GENERATORS = {
  add10: (rng) => plus(rng, 1, 10),
  sub10: (rng) => minus(rng, 1, 10),
  add20: (rng) => {
    const sum = int(rng, 11, 20);
    const a = int(rng, 1, sum - 1);
    return ex('+', a, sum - a);
  },
  sub20: (rng) => minus(rng, 11, 20),
  tens100: (rng) => {
    if (coin(rng)) {
      const e = plus(rng, 1, 10);
      return ex('+', e.a * 10, e.b * 10);
    }
    const a = int(rng, 2, 10);
    return ex('-', a * 10, int(rng, 1, a) * 10);
  },
  addsub100: (rng) => {
    if (!coin(rng)) return minus(rng, 11, 100);
    let e;
    do e = plus(rng, 1, 100);
    while (e.a % 10 === 0 && e.b % 10 === 0);
    return e;
  },
  mul2510: (rng) => {
    const f = [2, 5, 10][int(rng, 0, 2)];
    const o = int(rng, 1, 10);
    return coin(rng) ? ex('×', f, o) : ex('×', o, f);
  },
  mulTable: (rng) => ex('×', int(rng, 1, 10), int(rng, 1, 10)),
  div: (rng) => divide(rng, 1, 10, 1, 10),
  addsub1000: (rng) => (coin(rng) ? plus(rng, 1, 1000) : minus(rng, 101, 1000)),
  mul2x1: (rng) => (coin(rng) ? ex('×', int(rng, 11, 99), int(rng, 2, 9)) : divide(rng, 2, 9, 11, 99)),
  ops10000: (rng) => {
    switch (int(rng, 0, 3)) {
      case 0: return plus(rng, 100, 10000);
      case 1: return minus(rng, 1000, 10000);
      case 2: return coin(rng)
        ? ex('×', int(rng, 100, 999), int(rng, 2, 9))
        : ex('×', int(rng, 11, 99), int(rng, 11, 99));
      default: return divide(rng, 2, 12, 100, (d) => Math.floor(10000 / d));
    }
  },
};

export function generateForSkill(skillId, rng = Math.random) {
  const gen = GENERATORS[skillId];
  if (!gen) throw new Error(`Unknown skill: ${skillId}`);
  return { skill: skillId, ...gen(rng) };
}

export function shuffle(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Four distinct answers: the right one plus three plausible mistakes, none of them in `exclude`.
// `grain` keeps every wrong answer on the same jumps (a sequence of hundreds gets hundreds).
export function makeChoices({ op, a, b, answer, grain = 1 }, rng = Math.random, extra = [], exclude = []) {
  const g = grain;
  const allowed = (n) => Number.isInteger(n) && n >= 0 && n !== answer && !exclude.includes(n);
  const raw = [answer + g, answer - g, answer + 2 * g, answer - 2 * g, answer + 10 * g, answer - 10 * g, ...extra];
  if (op === '×') raw.push(a * (b + 1), a * (b - 1), a + b);
  if (op === '+') raw.push(Math.abs(a - b));
  if (op === '-') raw.push(a + b);
  const candidates = [...new Set(raw)].filter(allowed);
  const wrong = shuffle(candidates, rng).slice(0, 3);
  for (let next = answer + 3 * g; wrong.length < 3; next += g) {
    if (allowed(next) && !wrong.includes(next)) wrong.push(next);
  }
  return shuffle([answer, ...wrong], rng);
}

/** What the wrong answers of a question are built from: a sequence keeps its jumps. */
export function choiceBase(q) {
  if (q.kind === 'sequence') return { answer: q.answer, grain: Math.abs(q.step) };
  if (q.kind === 'missing') return { answer: q.answer };
  return q;
}

/**
 * After a miss: the right answer with three new wrong ones, none of the wrong ones just shown,
 * so tapping every tile in turn is not a way to the answer.
 */
export function freshChoices(q, shown, rng = Math.random) {
  return makeChoices(choiceBase(q), rng, q.extraChoices ?? [], shown);
}
