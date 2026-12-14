// App state: players (profiles) and their saved data. Pure functions only.
import { createBrain, adjustBrainForGrade, normalizeBrain, applyStageResults } from './brain';
import { createJourney, normalizeJourney, completeStage } from './journey';
import { ITEMS, createCloset, normalizeCloset, isUnlocked, itemById, growthOf } from './closet';

/**
 * @typedef {{ id: string, name: string, grade: number, character: string,
 *             createdAt: number, freePracticeBest: number, brain: import('./brain').Brain,
 *             journey: import('./journey').Journey, stars: { balance: number, total: number },
 *             closet: { owned: string[], worn: Record<'head'|'face'|'neck', string|null> },
 *             trophies: number }} Profile
 * @typedef {{ version: 1, profiles: Profile[], pendingLegacyBest: number|null }} AppState
 */

export const MAX_PROFILES = 4;
export const NAME_MAX_LENGTH = 12;
export const GRADES = [1, 2, 3, 4, 5, 6];
export const CHARACTER_IDS = ['cat', 'dino', 'robot', 'owl'];

const DEFAULT_NAME = '🙂';

const isNonNegInt = (n) => Number.isInteger(n) && n >= 0;
const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const nameKey = (name) => cleanName(name).toLocaleLowerCase();

// Direction overrides and isolates would scramble how a name shows next to other text.
const DIRECTION_CONTROLS = /[\u202A-\u202E\u2066-\u2069]/g;
const EDGE_INVISIBLES = /^[\s\p{Cf}]+|[\s\p{Cf}]+$/gu;
const VISIBLE = /[^\s\p{Cf}\p{Z}]/u;
const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
// Without Intl.Segmenter: a code point with its marks, skin tone and joined (ZWJ) parts.
const LETTER = /[\s\S][\p{M}\u{1F3FB}-\u{1F3FF}]*(?:\u200D[^\p{M}][\p{M}\u{1F3FB}-\u{1F3FF}]*)*/gu;
// What a person sees as one letter: an emoji built from several code points counts once.
const letters = (text) => (segmenter ? [...segmenter.segment(text)].map((s) => s.segment) : text.match(LETTER) ?? []);

/** A name as it is stored: no direction controls, no invisible edges, single spaces. */
export function cleanName(raw) {
  return String(raw).replace(DIRECTION_CONTROLS, '').replace(/\s+/g, ' ').replace(EDGE_INVISIBLES, '');
}

/** Cuts what is being typed at NAME_MAX_LENGTH letters, never in the middle of an emoji. */
export function limitName(raw) {
  const all = letters(raw);
  return all.length > NAME_MAX_LENGTH ? all.slice(0, NAME_MAX_LENGTH).join('') : raw;
}

const defaultMakeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** @returns {AppState} */
export function createInitialState() {
  return { version: 1, profiles: [], pendingLegacyBest: null };
}

function normalizeProfile(p) {
  const cleaned = typeof p.name === 'string' ? limitName(cleanName(p.name)) : '';
  const name = VISIBLE.test(cleaned) ? cleaned : DEFAULT_NAME;
  const grade = GRADES.includes(p.grade) ? p.grade : 1;
  return {
    ...p,
    name,
    grade,
    character: CHARACTER_IDS.includes(p.character) ? p.character : 'cat',
    createdAt: typeof p.createdAt === 'number' ? p.createdAt : 0,
    freePracticeBest: isNonNegInt(p.freePracticeBest) ? p.freePracticeBest : 0,
    brain: normalizeBrain(p.brain, grade),
    journey: normalizeJourney(p.journey),
    stars: normalizeStars(p.stars),
    closet: normalizeCloset(p.closet),
    trophies: isNonNegInt(p.trophies) ? p.trophies : 0,
  };
}

function normalizeStars(raw) {
  const balance = isPlainObject(raw) && isNonNegInt(raw.balance) ? raw.balance : 0;
  const total = isPlainObject(raw) && isNonNegInt(raw.total) ? raw.total : 0;
  return { balance, total: Math.max(total, balance) };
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
  const name = typeof input.name === 'string' ? cleanName(input.name) : '';
  if (editingId === undefined && state.profiles.length >= MAX_PROFILES) {
    return { ok: false, error: 'too-many-profiles' };
  }
  if (!VISIBLE.test(name)) return { ok: false, error: 'name-empty' };
  if (letters(name).length > NAME_MAX_LENGTH) return { ok: false, error: 'name-too-long' };
  // Keeping one's own name is always allowed, even if cleaning old data made it equal another one.
  const own = editingId === undefined ? undefined : getProfile(state, editingId);
  const keepsName = own !== undefined && nameKey(own.name) === nameKey(name);
  if (!keepsName && state.profiles.some((p) => p.id !== editingId && nameKey(p.name) === nameKey(name))) {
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
    journey: createJourney(),
    stars: { balance: 0, total: 0 },
    closet: createCloset(),
    trophies: 0,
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

/** The stars a finished stage at `place` ({ worldId, index, stars }) pays this profile. */
export function stageReward(profile, place) {
  const { gained, chestBonus, worldComplete } = completeStage(profile.journey, place.worldId, place.index, place.stars);
  const before = profile.stars.total;
  const grew = growthOf(before + gained + chestBonus) !== growthOf(before);
  const special = worldComplete ? ITEMS.find((i) => i.world === place.worldId)?.id ?? null : null;
  return { gained, chestBonus, worldComplete, grew, special };
}

/**
 * Records a finished stage: the brain always learns from it; with a journey `place`
 * the path moves on and the stars are paid (spendable balance and all-time total).
 */
export function recordStage(state, id, results, place) {
  if (!getProfile(state, id)) return state;
  return {
    ...state,
    profiles: state.profiles.map((p) => {
      if (p.id !== id) return p;
      const next = { ...p, brain: applyStageResults(p.brain, results) };
      if (!place) return next;
      const { journey, gained, chestBonus } = completeStage(p.journey, place.worldId, place.index, place.stars);
      const paid = gained + chestBonus;
      return { ...next, journey, stars: { balance: p.stars.balance + paid, total: p.stars.total + paid } };
    }),
  };
}

const withProfile = (state, id, change) => ({
  ...state,
  profiles: state.profiles.map((p) => (p.id === id ? change(p) : p)),
});

/** Buys a shop item with the spendable balance (the all-time total stays) and wears it. */
export function buyItem(state, id, itemId) {
  const profile = getProfile(state, id);
  const item = itemById(itemId);
  if (!profile || !item) return { ok: false, error: 'unknown' };
  if (item.world) return { ok: false, error: 'special' };
  if (profile.closet.owned.includes(itemId)) return { ok: false, error: 'owned' };
  if (profile.stars.balance < item.price) return { ok: false, error: 'not-enough-stars' };
  return {
    ok: true,
    state: withProfile(state, id, (p) => ({
      ...p,
      stars: { ...p.stars, balance: p.stars.balance - item.price },
      closet: { owned: [...p.closet.owned, itemId], worn: { ...p.closet.worn, [item.slot]: itemId } },
    })),
  };
}

/** Wears an unlocked item in its slot, or takes it off if it is already worn there. */
export function toggleWear(state, id, itemId) {
  const profile = getProfile(state, id);
  const item = itemById(itemId);
  if (!profile || !item || !isUnlocked(profile.closet, profile.journey, itemId)) return state;
  const wearing = profile.closet.worn[item.slot] === itemId;
  return withProfile(state, id, (p) => ({
    ...p,
    closet: { ...p.closet, worn: { ...p.closet.worn, [item.slot]: wearing ? null : itemId } },
  }));
}

/** A duel win: one more trophy for the winner. No stars, and the brain stays as it is. */
export function recordDuelWin(state, id) {
  if (!getProfile(state, id)) return state;
  return withProfile(state, id, (p) => ({ ...p, trophies: p.trophies + 1 }));
}
