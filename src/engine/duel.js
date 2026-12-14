// The duel: two players race on one phone, each with exercises at their own level.
// Pure: the screen keeps the clock and passes `now` in; a duel never touches the brain.
import { SKILLS, generateForSkill, makeChoices } from './skills';
import { currentSkill } from './brain';

export const DUEL_TARGET = 10;
export const WRONG_HOLD_MS = 1000;

const CURRENT_SHARE = 0.7;
const MAX_TRIES = 20;

const keyOf = (q) => `${q.op}|${q.a}|${q.b}`;

function pickSkill(brain, rng) {
  const current = currentSkill(brain);
  const others = SKILLS.filter((s) => s.id in brain.mastery && s.id !== current).map((s) => s.id);
  if (others.length === 0 || rng() < CURRENT_SHARE) return current;
  return others[Math.floor(rng() * others.length)];
}

/** A 4-choice exercise from the player's own brain, not the same as `previous`. */
export function duelQuestion(brain, rng = Math.random, previous = null) {
  let ex = generateForSkill(pickSkill(brain, rng), rng);
  for (let i = 0; i < MAX_TRIES && previous && keyOf(ex) === keyOf(previous); i++) {
    ex = generateForSkill(pickSkill(brain, rng), rng);
  }
  return { ...ex, kind: 'exercise', mode: 'choice', choices: makeChoices(ex, rng) };
}

export function createDuel(brains, rng = Math.random) {
  return {
    players: brains.map((brain) => ({ score: 0, question: duelQuestion(brain, rng), heldUntil: 0 })),
    winner: null,
  };
}

/**
 * One tap by one player. Rejected choices become null, so the other tiles keep their places.
 * @returns {{duel: object, event: 'correct' | 'wrong' | 'win' | 'ignored'}}
 */
export function duelAnswer(duel, player, value, now, brains, rng = Math.random) {
  const me = duel.players[player];
  if (duel.winner !== null || !me || now < me.heldUntil || value === null || !me.question.choices.includes(value)) {
    return { duel, event: 'ignored' };
  }
  const players = [...duel.players];
  if (value === me.question.answer) {
    const score = me.score + 1;
    if (score >= DUEL_TARGET) {
      players[player] = { ...me, score };
      return { duel: { players, winner: player }, event: 'win' };
    }
    players[player] = { ...me, score, question: duelQuestion(brains[player], rng, me.question) };
    return { duel: { ...duel, players }, event: 'correct' };
  }
  const choices = me.question.choices.map((c) => (c === value ? null : c));
  players[player] = { ...me, question: { ...me.question, choices }, heldUntil: now + WRONG_HOLD_MS };
  return { duel: { ...duel, players }, event: 'wrong' };
}
