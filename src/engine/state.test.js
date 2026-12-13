import { test, expect, describe } from 'vitest';
import {
  MAX_PROFILES, NAME_MAX_LENGTH, GRADES, CHARACTER_IDS,
  createInitialState, normalizeState, validateProfileInput,
  addProfile, updateProfile, deleteProfile, getProfile, recordFreePracticeRound,
} from './state';

const idMaker = () => { const ids = ['a', 'b', 'c', 'd', 'e']; return () => ids.shift(); };
const now = () => 1000;
const input = (name, extra = {}) => ({ name, grade: 2, character: 'dino', ...extra });

function withProfiles(names) {
  const makeId = idMaker();
  let state = createInitialState();
  for (const n of names) state = addProfile(state, input(n), makeId, now).state;
  return state;
}

test('constants', () => {
  expect(MAX_PROFILES).toBe(4);
  expect(NAME_MAX_LENGTH).toBe(12);
  expect(GRADES).toEqual([1, 2, 3, 4, 5, 6]);
  expect(CHARACTER_IDS).toEqual(['cat', 'dino', 'robot', 'owl']);
});

test('createInitialState', () => {
  expect(createInitialState()).toEqual({ version: 1, profiles: [], pendingLegacyBest: null });
});

describe('addProfile', () => {
  test('adds a trimmed profile with defaults', () => {
    const res = addProfile(createInitialState(), input('  נועה '), idMaker(), now);
    expect(res.ok).toBe(true);
    expect(res.profileId).toBe('a');
    expect(getProfile(res.state, 'a')).toEqual({
      id: 'a', name: 'נועה', grade: 2, character: 'dino', createdAt: 1000, freePracticeBest: 0,
    });
  });

  test('does not mutate the input state', () => {
    const s = createInitialState();
    addProfile(s, input('נועה'), idMaker(), now);
    expect(s.profiles).toEqual([]);
  });

  test('the 5th profile is refused', () => {
    const s = withProfiles(['א', 'ב', 'ג', 'ד']);
    expect(addProfile(s, input('ה'), () => 'z', now)).toEqual({ ok: false, error: 'too-many-profiles' });
  });

  test('legacy best goes to the first profile only', () => {
    const makeId = idMaker();
    let s = { ...createInitialState(), pendingLegacyBest: 17 };
    s = addProfile(s, input('ראשון'), makeId, now).state;
    expect(getProfile(s, 'a').freePracticeBest).toBe(17);
    expect(s.pendingLegacyBest).toBeNull();
    s = addProfile(s, input('שני'), makeId, now).state;
    expect(getProfile(s, 'b').freePracticeBest).toBe(0);
  });
});

describe('validateProfileInput', () => {
  const s = withProfiles(['Dan']);
  const err = (inp, editingId) => validateProfileInput(s, inp, editingId).error;

  test('empty names', () => {
    expect(err(input(''))).toBe('name-empty');
    expect(err(input('   '))).toBe('name-empty');
  });
  test('too long', () => expect(err(input('א'.repeat(13)))).toBe('name-too-long'));
  test('12 emoji are fine (counted by code points)', () => {
    expect(validateProfileInput(s, input('😀'.repeat(12))).ok).toBe(true);
  });
  test('taken name, ignoring case and spaces', () => expect(err(input(' dan '))).toBe('name-taken'));
  test('editing a profile with its own name is fine', () => {
    expect(validateProfileInput(s, input('Dan'), 'a').ok).toBe(true);
  });
  test('bad grade', () => {
    expect(err(input('x', { grade: 0 }))).toBe('bad-grade');
    expect(err(input('x', { grade: 7 }))).toBe('bad-grade');
  });
  test('bad character', () => expect(err(input('x', { character: 'unicorn' }))).toBe('bad-character'));
  test('too many only when adding', () => {
    const full = withProfiles(['א', 'ב', 'ג', 'ד']);
    expect(validateProfileInput(full, input('ה')).error).toBe('too-many-profiles');
    expect(validateProfileInput(full, input('א2'), 'a').ok).toBe(true);
  });
  test('returns the trimmed value', () => {
    expect(validateProfileInput(s, input('  רוני ')).value).toEqual({ name: 'רוני', grade: 2, character: 'dino' });
  });
});

test('updateProfile changes name, keeps best and createdAt', () => {
  let s = withProfiles(['נועה']);
  s = recordFreePracticeRound(s, 'a', { score: 9, timed: true });
  const res = updateProfile(s, 'a', { name: 'נועי', grade: 3, character: 'owl' });
  expect(res.ok).toBe(true);
  expect(getProfile(res.state, 'a')).toEqual({
    id: 'a', name: 'נועי', grade: 3, character: 'owl', createdAt: 1000, freePracticeBest: 9,
  });
});

test('updateProfile reports validation errors', () => {
  const s = withProfiles(['א', 'ב']);
  expect(updateProfile(s, 'a', input('ב'))).toEqual({ ok: false, error: 'name-taken' });
});

test('deleteProfile removes only that id', () => {
  const s = deleteProfile(withProfiles(['א', 'ב', 'ג']), 'b');
  expect(s.profiles.map((p) => p.id)).toEqual(['a', 'c']);
});

test('recordFreePracticeRound', () => {
  let s = recordFreePracticeRound(withProfiles(['א']), 'a', { score: 5, timed: true });
  expect(getProfile(recordFreePracticeRound(s, 'a', { score: 7, timed: true }), 'a').freePracticeBest).toBe(7);
  expect(recordFreePracticeRound(s, 'a', { score: 3, timed: true })).toBe(s);
  expect(recordFreePracticeRound(s, 'a', { score: 9, timed: false })).toBe(s);
});

describe('normalizeState', () => {
  test('garbage gives the initial state', () => {
    for (const raw of [null, 'x', 42, { profiles: 'no' }, undefined, []]) {
      expect(normalizeState(raw)).toEqual(createInitialState());
    }
  });
  test('fixes bad fields and keeps the id', () => {
    const s = normalizeState({ version: 1, profiles: [{ id: 'p', character: 'unicorn', grade: 'x' }] });
    expect(s.profiles[0]).toMatchObject({ id: 'p', character: 'cat', grade: 1, freePracticeBest: 0, name: '🙂' });
  });
  test('drops profiles without a string id', () => {
    const s = normalizeState({ profiles: [{ name: 'x' }, { id: 5 }, null, { id: 'ok', name: 'ok' }] });
    expect(s.profiles.map((p) => p.id)).toEqual(['ok']);
  });
  test('keeps unknown extra fields', () => {
    expect(normalizeState({ profiles: [{ id: 'p', extra: 1 }] }).profiles[0].extra).toBe(1);
  });
  test('keeps at most 4 profiles', () => {
    const profiles = ['1', '2', '3', '4', '5', '6'].map((id) => ({ id, name: id }));
    expect(normalizeState({ profiles }).profiles).toHaveLength(4);
  });
  test('keeps a valid pendingLegacyBest, drops a bad one', () => {
    expect(normalizeState({ profiles: [], pendingLegacyBest: 12 }).pendingLegacyBest).toBe(12);
    expect(normalizeState({ profiles: [], pendingLegacyBest: 'x' }).pendingLegacyBest).toBeNull();
  });
});

test('normalizeState drops empty and duplicate ids', () => {
  const s = normalizeState({ profiles: [{ id: '', name: 'x' }, { id: 'a', name: 'ראשון' }, { id: 'a', name: 'כפול' }] });
  expect(s.profiles.map((p) => [p.id, p.name])).toEqual([['a', 'ראשון']]);
});
