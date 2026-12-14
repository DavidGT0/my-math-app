// "The brain": how well each skill is known, which ones are open,
// which exercises go into the next stage, and what a finished stage teaches us.
import { SKILLS, skillIndex, generateForSkill, makeChoices, shuffle } from './skills';

export const KNOWN_START = 70;
export const PAD_AT = 50;
export const WEAK_BELOW = 60;
export const UNLOCK_AT = 80;
export const MAX_MISTAKES = 20;
export const STAGE_SIZE = 8;

const CURRENT_SLOTS = 5;
const REVIEW_SLOTS = 2;
const MAX_RETRIES = 20;
const OPS = ['+', '-', '×', '÷'];

const clamp = (n) => Math.min(100, Math.max(0, n));
const exerciseKey = ({ op, a, b }) => `${op}|${a}|${b}`;
const mistakeKey = (e) => `${e.skill}|${exerciseKey(e)}`;
const pick = (list, rng) => list[Math.floor(rng() * list.length)];

export function adjustBrainForGrade(brain, grade) {
  const mastery = { ...brain.mastery };
  for (const s of SKILLS) {
    if (s.grade < grade) mastery[s.id] = Math.max(mastery[s.id] ?? 0, KNOWN_START);
  }
  const first = SKILLS.find((s) => s.grade >= grade);
  if (first && !(first.id in mastery)) mastery[first.id] = 0;
  return { ...brain, mastery };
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

export function currentSkill(brain) {
  const open = unlocked(brain);
  return open[open.length - 1];
}

export function answerMode(brain, skillId) {
  return (brain.mastery[skillId] ?? 0) >= PAD_AT ? 'pad' : 'choice';
}

export function planStage(brain, rng = Math.random) {
  const current = currentSkill(brain);
  const others = unlocked(brain).filter((id) => id !== current);
  const known = others.filter((id) => brain.mastery[id] >= WEAK_BELOW);
  const weak = others.filter((id) => brain.mastery[id] < WEAK_BELOW);

  const used = new Set();
  const exercises = [];
  const take = (e) => { used.add(exerciseKey(e)); exercises.push(e); };
  const fresh = (skillId) => {
    let e = generateForSkill(skillId, rng);
    for (let i = 0; i < MAX_RETRIES && used.has(exerciseKey(e)); i++) e = generateForSkill(skillId, rng);
    take(e);
  };

  // Slot 0: a quick win from something already known.
  fresh(known.length ? pick(known, rng) : current);

  // Review: old mistakes first (replayed exactly), then weak, then known skills.
  let review = 0;
  for (const m of brain.mistakes) {
    if (review === REVIEW_SLOTS) break;
    if (used.has(exerciseKey(m))) continue;
    take({ skill: m.skill, op: m.op, a: m.a, b: m.b, answer: m.answer });
    review++;
  }
  const fallback = [...shuffle(weak, rng), ...shuffle(known, rng)];
  while (review < REVIEW_SLOTS) {
    fresh(fallback.shift() ?? current);
    review++;
  }

  for (let i = 0; i < CURRENT_SLOTS; i++) fresh(current);

  const ordered = [exercises[0], ...shuffle(exercises.slice(1), rng)];
  return ordered.map((e, i) => {
    const mode = answerMode(brain, e.skill);
    return { ...e, id: `q${i}`, mode, choices: mode === 'choice' ? makeChoices(e, rng) : null };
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
