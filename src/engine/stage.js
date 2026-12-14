// One stage: 8 questions, retries, showing the answer after two misses,
// and stars from the questions answered right on the first try.
import { freshChoices } from './skills';

const WRONG_BEFORE_REVEAL = 2;

const byId = (state, id) => state.questions.find((q) => q.id === id);

function choicesFor(state, queue) {
  const head = queue.length ? byId(state, queue[0]) : null;
  return head?.choices ? [...head.choices] : null;
}

function withQueue(state, queue, changes) {
  return { ...state, ...changes, queue, attempts: 0, shownChoices: choicesFor(state, queue) };
}

export function startStage(questions) {
  const base = { questions, queue: questions.map((q) => q.id), attempts: 0, requeued: [], firstTry: {}, done: 0 };
  return { ...base, shownChoices: choicesFor(base, base.queue) };
}

export function currentQuestion(state) {
  return state.queue.length ? byId(state, state.queue[0]) : null;
}

export function isStageDone(state) {
  return state.queue.length === 0;
}

export function stageAnswer(state, value, rng = Math.random) {
  const q = currentQuestion(state);
  if (!q) return { state, event: 'correct' };
  const firstTry = { ...state.firstTry };
  const rest = state.queue.slice(1);

  if (value === q.answer) {
    firstTry[q.id] ??= true;
    return { state: withQueue(state, rest, { firstTry, done: state.done + 1 }), event: 'correct' };
  }

  firstTry[q.id] ??= false;
  const attempts = state.attempts + 1;
  if (attempts < WRONG_BEFORE_REVEAL) {
    // A whole new set: the same question, but not the same tiles to try one by one.
    const shownChoices = state.shownChoices && freshChoices(q, state.shownChoices, rng);
    return { state: { ...state, firstTry, attempts, shownChoices }, event: 'wrong' };
  }
  // It comes back once, later in the stage; with nothing else left, "later" would be right away.
  if (!state.requeued.includes(q.id) && rest.length > 0) {
    const next = withQueue(state, [...rest, q.id], { firstTry, requeued: [...state.requeued, q.id] });
    return { state: next, event: 'reveal', comesBack: true };
  }
  return { state: withQueue(state, rest, { firstTry, done: state.done + 1 }), event: 'reveal', comesBack: false };
}

export function starsFor(n) {
  if (n >= 7) return 3;
  if (n >= 5) return 2;
  return 1;
}

export function stageResults(state) {
  if (!isStageDone(state)) return null;
  const results = state.questions.map((q) => ({
    exercise: q, mode: q.mode, firstTryCorrect: state.firstTry[q.id] === true,
  }));
  const firstTryCorrectCount = results.filter((r) => r.firstTryCorrect).length;
  return { results, firstTryCorrectCount, stars: starsFor(firstTryCorrectCount) };
}

const digits = (n) => String(n).length;

/** Size class so long exercises (grades 4-6) still fit on one line of a phone screen. */
export function exerciseSize({ a, b, answer }, typedLength = 0) {
  const chars = digits(a) + digits(b) + Math.max(digits(answer), typedLength) + 6;
  if (chars <= 10) return '';
  return chars <= 14 ? 'long' : 'xlong';
}

const sizeFor = (chars) => {
  if (chars <= 10) return '';
  return chars <= 14 ? 'long' : 'xlong';
};

/** Size class for any question kind, so its row fits one line of a phone screen. */
export function questionSize(question, typedLength = 0) {
  switch (question.kind) {
    case 'missing': {
      const shown = question.hide === 'a' ? question.b : question.a;
      return sizeFor(digits(shown) + digits(question.result) + Math.max(digits(question.answer), typedLength) + 6);
    }
    case 'sequence': {
      const widest = Math.max(...question.terms.map(digits), digits(question.answer));
      if (widest <= 2) return '';
      return widest === 3 ? 'long' : 'xlong';
    }
    case 'story': return '';
    default: return exerciseSize(question, typedLength);
  }
}
