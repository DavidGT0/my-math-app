// Puzzles that sit between the regular exercises of a stage: the missing number,
// what comes next in a sequence, and short stories about the player's character.
import { SKILLS, skillIndex, generateForSkill } from './skills';

export const PUZZLE_KINDS = ['missing', 'sequence', 'story'];
export const STORY_OBJECTS = ['fish', 'apple', 'ball', 'star', 'cookie', 'flower'];
export const STORY_TEMPLATE_COUNT = { '+': 5, '-': 5, '×': 3, '÷': 3 };

const LAST_STORY_SKILL = skillIndex('div');

const WEIGHTS = {
  1: { story: 3, missing: 1, sequence: 1 },
  2: { story: 2, missing: 2, sequence: 2 },
  3: { story: 1, missing: 2, sequence: 2 },
};

// Sequence jumps per skill: possible steps, the largest term, and whether terms are multiples of the step.
const range = (lo, hi, by = 1) => Array.from({ length: Math.floor((hi - lo) / by) + 1 }, (_, i) => lo + i * by);
const SEQUENCES = {
  add10: { steps: [1, 2], max: 20 },
  sub10: { steps: [1, 2], max: 20 },
  add20: { steps: [2, 3], max: 30 },
  sub20: { steps: [2, 3], max: 30 },
  tens100: { steps: [10], max: 100, multiple: true },
  addsub100: { steps: range(3, 9), max: 100 },
  mul2510: { steps: [2, 5, 10], max: 100, multiple: true },
  mulTable: { steps: range(3, 9), max: 90, multiple: true },
  div: { steps: range(3, 9), max: 90, multiple: true },
  addsub1000: { steps: [25, 50, 100], max: 1000, multiple: true },
  mul2x1: { steps: [...range(100, 900, 100), 250], max: 10000, multiple: true },
  ops10000: { steps: [...range(100, 900, 100), 250], max: 10000, multiple: true },
};

const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = (list, rng) => list[Math.floor(rng() * list.length)];

export function puzzleKindsFor(skillId) {
  const grade = SKILLS[skillIndex(skillId)].grade;
  const weights = WEIGHTS[Math.min(grade, 3)];
  return Object.entries(weights)
    .filter(([kind]) => kind !== 'story' || skillIndex(skillId) <= LAST_STORY_SKILL)
    .map(([kind, weight]) => ({ kind, weight }));
}

function makeMissing(skill, rng) {
  const { op, a, b, answer: result } = generateForSkill(skill, rng);
  const hide = rng() < 0.5 ? 'a' : 'b';
  const answer = hide === 'a' ? a : b;
  const shown = hide === 'a' ? b : a;
  return { skill, kind: 'missing', op, a, b, result, hide, answer, extraChoices: [result, shown] };
}

function makeSequence(skill, rng) {
  const { steps, max, multiple } = SEQUENCES[skill];
  const step = pick(steps, rng);
  const start = multiple ? step * int(rng, 1, Math.floor(max / step) - 4) : int(rng, 1, max - 4 * step);
  let values = Array.from({ length: 5 }, (_, k) => start + k * step);
  let signed = step;
  // Counting down comes later (spec 5.6.3): grade-1 sequences only go up.
  if (SKILLS[skillIndex(skill)].grade >= 2 && rng() < 0.5) {
    values = values.reverse();
    signed = -step;
  }
  const answer = values[4];
  // The last shown term and the term after the answer: wrong, but on the same jumps.
  return {
    skill, kind: 'sequence', terms: values.slice(0, 4), step: signed, answer,
    extraChoices: [values[3], answer + signed],
  };
}

// A story never uses 0 or 1: "1 דגים נפלו" would need a singular form.
const MAX_STORY_TRIES = 100;

function makeStory(skill, rng) {
  let ex = generateForSkill(skill, rng);
  for (let i = 0; i < MAX_STORY_TRIES && (ex.a < 2 || ex.b < 2); i++) ex = generateForSkill(skill, rng);
  const { op, a, b, answer } = ex;
  return {
    skill, kind: 'story', op, a, b, answer,
    template: int(rng, 0, STORY_TEMPLATE_COUNT[op] - 1),
    object: pick(STORY_OBJECTS, rng),
    extraChoices: [],
  };
}

const MAKERS = { missing: makeMissing, sequence: makeSequence, story: makeStory };

export function makePuzzle(skillId, kind, rng = Math.random) {
  return MAKERS[kind](skillId, rng);
}

/** Two puzzles with the same key would look the same on screen. */
export function puzzleKey(p) {
  switch (p.kind) {
    case 'missing': return `missing|${p.op}|${p.a}|${p.b}|${p.hide}`;
    case 'sequence': return `sequence|${p.terms.join(',')}`;
    default: return `story|${p.op}|${p.a}|${p.b}`;
  }
}
