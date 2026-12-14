// App state: players (profiles) and their saved data. Pure functions only.
import { createBrain, adjustBrainForGrade, normalizeBrain, applyStageResults } from './brain';

/**
 * @typedef {{ id: string, name: string, grade: number, character: string,
 *             createdAt: number, freePracticeBest: number, brain: import('./brain').Brain }} Profile
 * @typedef {{ version: 1, profiles: Profile[], pendingLegacyBest: number|null }} AppState
 */

export const MAX_PROFILES = 4;
export const NAME_MAX_LENGTH = 12;
export const GRADES = [1, 2, 3, 4, 5, 6];
export const CHARACTER_IDS = ['cat', 'dino', 'robot', 'owl'];

const DEFAULT_NAME = '🙂';

const isNonNegInt = (n) => Number.isInteger(n) && n >= 0;
const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const nameKey = (name) => name.trim().toLocaleLowerCase();

const defaultMakeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** @returns {AppState} */
export function createInitialState() {
  return { version: 1, profiles: [], pendingLegacyBest: null };
}

function normalizeProfile(p) {
  const name = typeof p.name === 'string' && p.name.trim() ? p.name : DEFAULT_NAME;
  const grade = GRADES.includes(p.grade) ? p.grade : 1;
  return {
    ...p,
    name,
    grade,
    character: CHARACTER_IDS.includes(p.character) ? p.character : 'cat',
    createdAt: typeof p.createdAt === 'number' ? p.createdAt : 0,
    freePracticeBest: isNonNegInt(p.freePracticeBest) ? p.freePracticeBest : 0,
    brain: normalizeBrain(p.brain, grade),
  };
}

/** Turns anything read from storage into a valid AppState. @returns {AppState} */
export function normalizeState(raw) {
  if (!isPlainObject(raw) || !Array.isArray(raw.profiles)) return createInitialState();
  const seen = new Set();
  const profiles = raw.profiles
    .filter((p) => isPlainObject(p) && typeof p.id === 'string' && p.id !== '')
    .filter((p) => !seen.has(p.id) && seen.add(p.id))
    .slice(0, MAX_PROFILES)
    .map(normalizeProfile);
  return {
    version: 1,
    profiles,
    pendingLegacyBest: isNonNegInt(raw.pendingLegacyBest) ? raw.pendingLegacyBest : null,
  };
}

export function getProfile(state, id) {
  return state.profiles.find((p) => p.id === id);
}

export function validateProfileInput(state, input, editingId) {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (editingId === undefined && state.profiles.length >= MAX_PROFILES) {
    return { ok: false, error: 'too-many-profiles' };
  }
  if (!name) return { ok: false, error: 'name-empty' };
  if ([...name].length > NAME_MAX_LENGTH) return { ok: false, error: 'name-too-long' };
  if (state.profiles.some((p) => p.id !== editingId && nameKey(p.name) === nameKey(name))) {
    return { ok: false, error: 'name-taken' };
  }
  if (!GRADES.includes(input.grade)) return { ok: false, error: 'bad-grade' };
  if (!CHARACTER_IDS.includes(input.character)) return { ok: false, error: 'bad-character' };
  return { ok: true, value: { name, grade: input.grade, character: input.character } };
}

export function addProfile(state, input, makeId = defaultMakeId, now = Date.now) {
  const check = validateProfileInput(state, input);
  if (!check.ok) return check;
  const profile = {
    id: makeId(),
    ...check.value,
    createdAt: now(),
    freePracticeBest: state.pendingLegacyBest ?? 0,
    brain: createBrain(check.value.grade),
  };
  return {
    ok: true,
    profileId: profile.id,
    state: { ...state, profiles: [...state.profiles, profile], pendingLegacyBest: null },
  };
}

export function updateProfile(state, id, input) {
  const check = validateProfileInput(state, input, id);
  if (!check.ok) return check;
  return {
    ok: true,
    state: {
      ...state,
      profiles: state.profiles.map((p) => {
        if (p.id !== id) return p;
        const brain = check.value.grade === p.grade ? p.brain : adjustBrainForGrade(p.brain, check.value.grade, p.grade);
        return { ...p, ...check.value, brain };
      }),
    },
  };
}

export function deleteProfile(state, id) {
  return { ...state, profiles: state.profiles.filter((p) => p.id !== id) };
}

export function recordFreePracticeRound(state, id, { score, timed }) {
  const profile = getProfile(state, id);
  if (!profile || !timed || score <= profile.freePracticeBest) return state;
  return {
    ...state,
    profiles: state.profiles.map((p) => (p.id === id ? { ...p, freePracticeBest: score } : p)),
  };
}

/** Teaches the player's brain what a finished stage showed. */
export function recordStage(state, id, results) {
  if (!getProfile(state, id)) return state;
  return {
    ...state,
    profiles: state.profiles.map((p) => (p.id === id ? { ...p, brain: applyStageResults(p.brain, results) } : p)),
  };
}
