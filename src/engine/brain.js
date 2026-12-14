// "The brain": how well each skill is known, which ones are open,
// which exercises go into the next stage, and what a finished stage teaches us.
import { SKILLS, skillIndex, generateForSkill, makeChoices, shuffle } from './skills';
import { makePuzzle, puzzleKindsFor, puzzleKey } from './puzzles';

export const KNOWN_START = 70;
export const PAD_AT = 50;
export const WEAK_BELOW = 60;
export const UNLOCK_AT = 80;
export const MAX_MISTAKES = 20;
export const STAGE_SIZE = 8;

const CURRENT_SLOTS = 5;
const PUZZLES_PER_STAGE = 2;
const REVIEW_SLOTS = 2;
const MAX_RETRIES = 20;
const OPS = ['+', '-', '×', '÷'];

const clamp = (n) => Math.min(100, Math.max(0, n));
const exerciseKey = ({ op, a, b }) => `${op}|${a}|${b}`;
const mistakeKey = (e) => `${e.skill}|${exerciseKey(e)}`;
const isPuzzle = (q) => Boolean(q.kind) && q.kind !== 'exercise';
const questionKey = (q) => (isPuzzle(q) ? puzzleKey(q) : exerciseKey(q));

function pickWeighted(options, rng) {
  let roll = rng() * options.reduce((sum, o) => sum + o.weight, 0);
  for (const o of options) {
    roll -= o.weight;
    if (roll < 0) return o.kind;
  }
  return options[options.length - 1].kind;
}
const pick = (list, rng) => list[Math.floor(rng() * list.length)];

/**
 * Fits the brain to a (new) grade. Raising it marks the skills below as "probably known".
 * Lowering it locks the unproven skills at the top of the ladder (mastery not above the assumed
 * starting value) down to the new grade, so nothing the child really learned is lost.
 */
export function adjustBrainForGrade(brain, grade, previousGrade = grade) {
  const mastery = { ...brain.mastery };
  const firstIndex = SKILLS.findIndex((s) => s.grade >= grade);
  const lowered = grade < previousGrade;
  for (let i = SKILLS.length - 1; lowered && i > firstIndex && firstIndex !== -1; i--) {
    const id = SKILLS[i].id;
    if (!(id in mastery)) continue;
    if (mastery[id] > KNOWN_START) break;
    delete mastery[id];
  }
  for (const s of SKILLS) {
    if (s.grade < grade) mastery[s.id] = Math.max(mastery[s.id] ?? 0, KNOWN_START);
  }
  if (firstIndex !== -1 && !(SKILLS[firstIndex].id in mastery)) mastery[SKILLS[firstIndex].id] = 0;
  const mistakes = brain.mistakes.filter((m) => m.skill in mastery);
  return { ...brain, mastery, mistakes };
}

export function createBrain(grade) {
  return adjustBrainForGrade({ mastery: {}, mistakes: [] }, grade);
}

function validMistake(m) {
  return m && typeof m === 'object' && skillIndex(m.skill) !== -1 && OPS.includes(m.op)
    && [m.a, m.b, m.answer].every(Number.isFinite);
}

export function normalizeBrain(raw, grade) {
  const source = raw && typeof raw === 'object' && raw.mastery && typeof raw.mastery === 'object' ? raw.mastery : {};
  const mastery = {};
  for (const s of SKILLS) {
    if (Number.isFinite(source[s.id])) mastery[s.id] = clamp(source[s.id]);
  }
  if (Object.keys(mastery).length === 0) return createBrain(grade);
  const mistakes = (Array.isArray(raw.mistakes) ? raw.mistakes : [])
    .filter(validMistake)
    .map((m) => ({ skill: m.skill, op: m.op, a: m.a, b: m.b, answer: m.answer, streak: Number.isFinite(m.streak) ? m.streak : 0 }))
    .slice(-MAX_MISTAKES);
  return { mastery, mistakes };
}

const unlocked = (brain) => SKILLS.filter((s) => s.id in brain.mastery).map((s) => s.id);

/**
 * The skill a stage focuses on: the easiest open skill that has become weak, so a child who
 * struggles steps down to what they can solve; otherwise the newest open skill.
 */
export function currentSkill(brain) {
  const open = unlocked(brain);
  return open.find((id) => brain.mastery[id] < WEAK_BELOW && id !== open[open.length - 1])
    ?? open[open.length - 1];
}

export function answerMode(brain, skillId) {
  return (brain.mastery[skillId] ?? 0) >= PAD_AT ? 'pad' : 'choice';
}

export function planStage(brain, rng = Math.random) {
  const current = currentSkill(brain);
  const others = unlocked(brain).filter((id) => id !== current);
  const known = others.filter((id) => brain.mastery[id] >= WEAK_BELOW);
  const weak = others.filter((id) => brain.mastery[id] < WEAK_BELOW);

  // A puzzle built from a+b also counts as a+b, so a story never gives away an exercise of the same stage.
  const keysOf = (q) => (q.op ? [questionKey(q), exerciseKey(q)] : [questionKey(q)]);
  const used = new Set();
  const exercises = [];
  const take = (q) => { keysOf(q).forEach((k) => used.add(k)); exercises.push(q); };
  const unique = (make) => {
    let q = make();
    for (let i = 0; i < MAX_RETRIES && keysOf(q).some((k) => used.has(k)); i++) q = make();
    take(q);
  };
  const fresh = (skillId) => unique(() => ({ ...generateForSkill(skillId, rng), kind: 'exercise' }));
  const freshPuzzle = (skillId) => {
    const kind = pickWeighted(puzzleKindsFor(skillId), rng);
    unique(() => makePuzzle(skillId, kind, rng));
  };

  // Slot 0: a quick win from something already known.
  fresh(known.length ? pick(known, rng) : current);

  // Review: old mistakes first (replayed exactly), then weak, then known skills.
  let review = 0;
  for (const m of brain.mistakes) {
    if (review === REVIEW_SLOTS) break;
    if (used.has(exerciseKey(m))) continue;
    take({ skill: m.skill, op: m.op, a: m.a, b: m.b, answer: m.answer, kind: 'exercise' });
    review++;
  }
  const fallback = [...shuffle(weak, rng), ...shuffle(known, rng)];
  while (review < REVIEW_SLOTS) {
    fresh(fallback.shift() ?? current);
    review++;
  }

  for (let i = 0; i < CURRENT_SLOTS - PUZZLES_PER_STAGE; i++) fresh(current);
  for (let i = 0; i < PUZZLES_PER_STAGE; i++) freshPuzzle(current);

  const ordered = [exercises[0], ...shuffle(exercises.slice(1), rng)];
  return ordered.map((e, i) => {
    const mode = answerMode(brain, e.skill);
    const base = e.kind === 'sequence' ? { answer: e.answer, grain: Math.abs(e.step) }
      : e.kind === 'missing' ? { answer: e.answer } : e;
    return { ...e, id: `q${i}`, mode, choices: mode === 'choice' ? makeChoices(base, rng, e.extraChoices ?? []) : null };
  });
}

export function applyStageResults(brain, results) {
  const mastery = { ...brain.mastery };
  let mistakes = brain.mistakes.map((m) => ({ ...m }));

  for (const { exercise, mode, firstTryCorrect } of results) {
    const { skill } = exercise;
    if (skill in mastery) {
      const delta = firstTryCorrect ? (mode === 'pad' ? 10 : 6) : -8;
      mastery[skill] = clamp(mastery[skill] + delta);
    }
    // Only plain exercises go on the replay list; a missed puzzle still lowers mastery.
    if (isPuzzle(exercise)) continue;
    const k = mistakeKey(exercise);
    const existing = mistakes.find((m) => mistakeKey(m) === k);
    if (!firstTryCorrect) {
      if (existing) existing.streak = 0;
      else mistakes.push({ skill, op: exercise.op, a: exercise.a, b: exercise.b, answer: exercise.answer, streak: 0 });
    } else if (existing) {
      existing.streak += 1;
      if (existing.streak >= 2) mistakes = mistakes.filter((m) => m !== existing);
    }
  }
  mistakes = mistakes.slice(-MAX_MISTAKES);

  for (let i = 0; i < SKILLS.length - 1; i++) {
    const here = SKILLS[i].id;
    const next = SKILLS[i + 1].id;
    if (here in mastery && mastery[here] >= UNLOCK_AT && !(next in mastery)) mastery[next] = 0;
  }
  return { mastery, mistakes };
}
