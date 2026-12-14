import { test, expect, describe } from 'vitest';
import {
  MAX_PROFILES, NAME_MAX_LENGTH, GRADES, CHARACTER_IDS,
  createInitialState, normalizeState, validateProfileInput,
  addProfile, updateProfile, deleteProfile, getProfile, recordFreePracticeRound, recordStage, stageReward, buyItem, toggleWear,
  recordDuelWin, limitName,
} from './state';
import { createCloset } from './closet';
import { createJourney } from './journey';
import { createBrain } from './brain';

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
    expect(getProfile(res.state, 'a')).toMatchObject({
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
  expect(getProfile(res.state, 'a')).toMatchObject({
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

describe('the brain on each profile', () => {
  test('a new profile gets a brain for its grade', () => {
    const res = addProfile(createInitialState(), input('נועה', { grade: 3 }), idMaker(), now);
    expect(getProfile(res.state, 'a').brain).toEqual(createBrain(3));
  });

  test('a profile saved before phase 2 gets a brain from its grade', () => {
    const s = normalizeState({ profiles: [{ id: 'a', name: 'נועה', grade: 2, character: 'owl' }] });
    expect(s.profiles[0].brain).toEqual(createBrain(2));
  });

  test('raising the grade keeps what was learned', () => {
    let s = addProfile(createInitialState(), input('נועה', { grade: 1 }), idMaker(), now).state;
    s = { ...s, profiles: [{ ...s.profiles[0], brain: { mastery: { add10: 95 }, mistakes: [] } }] };
    const brain = getProfile(updateProfile(s, 'a', input('נועה', { grade: 3 })).state, 'a').brain;
    expect(brain.mastery.add10).toBe(95);
    expect(brain.mastery.sub10).toBe(70);
    expect(brain.mastery.mulTable).toBe(0);
  });

  test('lowering the grade in the form steps the brain down', () => {
    let s = addProfile(createInitialState(), input('נועה', { grade: 4 }), idMaker(), now).state;
    s = updateProfile(s, 'a', input('נועה', { grade: 2 })).state;
    expect(Object.keys(getProfile(s, 'a').brain.mastery)).toEqual(['add10', 'sub10', 'add20', 'sub20', 'tens100']);
  });

  test('keeping the grade keeps the same brain', () => {
    const s = withProfiles(['נועה']);
    const before = getProfile(s, 'a').brain;
    expect(getProfile(updateProfile(s, 'a', input('נועי')).state, 'a').brain).toBe(before);
  });

  test('recordStage updates only that profile', () => {
    const s = withProfiles(['א', 'ב']);
    const exercise = { skill: 'tens100', op: '+', a: 10, b: 20, answer: 30 };
    const after = recordStage(s, 'a', [{ exercise, mode: 'choice', firstTryCorrect: true }]);
    expect(getProfile(after, 'a').brain.mastery.tens100).toBe(6);
    expect(getProfile(after, 'b')).toBe(getProfile(s, 'b'));
    expect(recordStage(s, 'zz', [])).toBe(s);
  });
});

describe('journey and stars on each profile', () => {
  const exercise = { skill: 'tens100', op: '+', a: 10, b: 20, answer: 30 };
  const results = [{ exercise, mode: 'choice', firstTryCorrect: true }];
  const withJourney = (forest) => {
    const s = withProfiles(['נועה']);
    return { ...s, profiles: [{ ...s.profiles[0], journey: { ...createJourney(), forest } }] };
  };

  test('a new profile starts with an empty journey and no stars', () => {
    const p = getProfile(withProfiles(['נועה']), 'a');
    expect(p.journey).toEqual(createJourney());
    expect(p.stars).toEqual({ balance: 0, total: 0 });
  });

  test('profiles saved before phase 3 load with an empty journey', () => {
    const s = normalizeState({ profiles: [
      { id: 'a', name: 'א', grade: 2 },
      { id: 'b', name: 'ב', grade: 2, stars: { balance: 7, total: 3 } },
      { id: 'c', name: 'ג', grade: 2, stars: 'x', journey: { forest: [3, 'x'] } },
    ] });
    expect(s.profiles[0].journey).toEqual(createJourney());
    expect(s.profiles[0].stars).toEqual({ balance: 0, total: 0 });
    expect(s.profiles[1].stars).toEqual({ balance: 7, total: 7 });
    expect(s.profiles[2].stars).toEqual({ balance: 0, total: 0 });
    expect(s.profiles[2].journey.forest).toEqual([3]);
  });

  test('recordStage with a place pays stars and moves the journey on', () => {
    const s = recordStage(withProfiles(['נועה']), 'a', results, { worldId: 'forest', index: 0, stars: 3 });
    const p = getProfile(s, 'a');
    expect(p.journey.forest).toEqual([3]);
    expect(p.stars).toEqual({ balance: 3, total: 3 });
    expect(p.brain.mastery.tens100).toBe(6);
  });

  test('the 5th stage pays the chest too', () => {
    const s = recordStage(withJourney([3, 3, 3, 3]), 'a', results, { worldId: 'forest', index: 4, stars: 2 });
    expect(getProfile(s, 'a').stars).toEqual({ balance: 7, total: 7 });
  });

  test('a replay that does not improve pays nothing but still teaches the brain', () => {
    const s = recordStage(withJourney([3]), 'a', results, { worldId: 'forest', index: 0, stars: 2 });
    const p = getProfile(s, 'a');
    expect(p.stars).toEqual({ balance: 0, total: 0 });
    expect(p.brain.mastery.tens100).toBe(6);
  });

  test('stageReward predicts what recordStage pays', () => {
    const s = withJourney([3, 3, 3, 1]);
    for (const place of [{ worldId: 'forest', index: 4, stars: 2 }, { worldId: 'forest', index: 3, stars: 3 }, { worldId: 'sea', index: 0, stars: 1 }]) {
      const reward = stageReward(getProfile(s, 'a'), place);
      const paid = getProfile(recordStage(s, 'a', results, place), 'a').stars.balance;
      expect(paid).toBe(reward.gained + reward.chestBonus);
    }
  });

  test('recordStage without a place changes only the brain', () => {
    const s = withProfiles(['נועה']);
    const p = getProfile(recordStage(s, 'a', results), 'a');
    expect(p.journey).toBe(getProfile(s, 'a').journey);
    expect(p.stars).toEqual({ balance: 0, total: 0 });
  });
});

describe('the closet', () => {
  const rich = (balance, total = balance, extra = {}) => {
    const s = withProfiles(['נועה']);
    return { ...s, profiles: [{ ...s.profiles[0], stars: { balance, total }, ...extra }] };
  };
  const closetOf = (s) => getProfile(s, 'a').closet;

  test('new and older profiles get an empty closet', () => {
    expect(closetOf(withProfiles(['נועה']))).toEqual(createCloset());
    expect(normalizeState({ profiles: [{ id: 'a', name: 'א', grade: 1 }] }).profiles[0].closet).toEqual(createCloset());
  });

  test('buying pays from the balance only and wears the item', () => {
    const res = buyItem(rich(20, 50), 'a', 'cap');
    expect(res.ok).toBe(true);
    expect(getProfile(res.state, 'a').stars).toEqual({ balance: 5, total: 50 });
    expect(closetOf(res.state)).toEqual({ owned: ['cap'], worn: { head: 'cap', face: null, neck: null } });
  });

  test('buying fails without changing anything', () => {
    const poor = rich(9);
    expect(buyItem(poor, 'a', 'partyHat')).toEqual({ ok: false, error: 'not-enough-stars' });
    const owned = buyItem(rich(50), 'a', 'cap').state;
    expect(buyItem(owned, 'a', 'cap')).toEqual({ ok: false, error: 'owned' });
    expect(buyItem(rich(500), 'a', 'leafCrown')).toEqual({ ok: false, error: 'special' });
    expect(buyItem(rich(500), 'a', 'nope')).toEqual({ ok: false, error: 'unknown' });
    expect(buyItem(rich(500), 'zz', 'cap')).toEqual({ ok: false, error: 'unknown' });
  });

  test('toggleWear puts on, swaps and takes off', () => {
    let s = buyItem(rich(100), 'a', 'cap').state;
    s = buyItem(s, 'a', 'crown').state;
    expect(closetOf(s).worn.head).toBe('crown');
    s = toggleWear(s, 'a', 'cap');
    expect(closetOf(s).worn.head).toBe('cap');
    s = toggleWear(s, 'a', 'cap');
    expect(closetOf(s).worn.head).toBeNull();
    expect(toggleWear(s, 'a', 'scarf')).toBe(s);
    expect(toggleWear(s, 'a', 'leafCrown')).toBe(s);
  });

  test('a special item can be worn once its world is finished', () => {
    const done = rich(0, 0, { journey: { forest: Array(30).fill(1), sea: [], space: [] } });
    expect(closetOf(toggleWear(done, 'a', 'leafCrown')).worn.head).toBe('leafCrown');
  });

  test('stageReward tells when the character grows or a special item arrives', () => {
    const at = (total, forest = []) => getProfile(rich(total, total, { journey: { forest, sea: [], space: [] } }), 'a');
    expect(stageReward(at(28), { worldId: 'forest', index: 0, stars: 3 }).grew).toBe(true);
    expect(stageReward(at(31), { worldId: 'forest', index: 0, stars: 3 }).grew).toBe(false);
    expect(stageReward(at(98, [3, 3, 3, 3]), { worldId: 'forest', index: 4, stars: 1 }).grew).toBe(true);
    expect(stageReward(at(10), { worldId: 'forest', index: 0, stars: 3 }).special).toBeNull();
    expect(stageReward(at(100, Array(29).fill(2)), { worldId: 'forest', index: 29, stars: 2 }).special).toBe('leafCrown');
  });
});

describe('trophies', () => {
  test('new profiles start with 0 trophies', () => {
    expect(withProfiles(['א']).profiles[0].trophies).toBe(0);
  });

  test('normalizeState repairs missing or bad trophies', () => {
    const base = withProfiles(['א', 'ב', 'ג']);
    const raw = { ...base, profiles: base.profiles.map((p, i) => ({ ...p, trophies: [undefined, -2, 'x'][i] })) };
    normalizeState(raw).profiles.forEach((p) => expect(p.trophies).toBe(0));
    const kept = { ...base, profiles: [{ ...base.profiles[0], trophies: 4 }] };
    expect(normalizeState(kept).profiles[0].trophies).toBe(4);
  });

  test('recordDuelWin adds one trophy to the winner and changes nothing else', () => {
    const s = withProfiles(['א', 'ב']);
    const after = recordDuelWin(s, 'b');
    expect(after.profiles[1]).toEqual({ ...s.profiles[1], trophies: 1 });
    expect(after.profiles[0]).toBe(s.profiles[0]);
    expect(recordDuelWin(after, 'b').profiles[1].trophies).toBe(2);
  });

  test('recordDuelWin with an unknown id returns the same state', () => {
    const s = withProfiles(['א', 'ב']);
    expect(recordDuelWin(s, 'zzz')).toBe(s);
  });
});

describe('names', () => {
  const err = (i) => validateProfileInput(createInitialState(), i).error;
  const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}';
  test('a name made only of invisible marks counts as empty', () => {
    expect(err(input('\u200F\u200B'))).toBe('name-empty');
    expect(err(input(' \u202E\u2066 '))).toBe('name-empty');
  });
  test('direction controls are removed and inner spaces are collapsed', () => {
    expect(validateProfileInput(createInitialState(), input('א\u202E   ב')).value.name).toBe('א ב');
  });
  test('an emoji counts as one letter, even one built from several', () => {
    expect(validateProfileInput(createInitialState(), input(family.repeat(NAME_MAX_LENGTH))).ok).toBe(true);
    expect(err(input(family.repeat(NAME_MAX_LENGTH + 1)))).toBe('name-too-long');
  });
  test('limitName cuts typing at the limit without breaking an emoji', () => {
    expect(limitName(family.repeat(NAME_MAX_LENGTH + 2))).toBe(family.repeat(NAME_MAX_LENGTH));
    expect(limitName('אב')).toBe('אב');
  });
  test('names read from storage are cleaned, capped, and never invisible', () => {
    const s = normalizeState({ profiles: [
      { id: 'a', name: '  א  ' }, { id: 'b', name: 'ב'.repeat(30) }, { id: 'c', name: '\u200F\u200B' },
    ] });
    expect(s.profiles.map((p) => p.name)).toEqual(['א', 'ב'.repeat(NAME_MAX_LENGTH), '🙂']);
  });
  test('a taken name is found even with invisible marks around it', () => {
    const s = withProfiles(['א']);
    expect(validateProfileInput(s, input('\u200Fא\u200B')).error).toBe('name-taken');
  });
});

test('a player whose saved name became the same as another one can still be edited', () => {
  const s = normalizeState({ profiles: [
    { id: 'a', name: 'א  ב', grade: 2, character: 'cat' }, { id: 'b', name: 'א ב', grade: 2, character: 'cat' },
  ] });
  expect(updateProfile(s, 'a', input('א ב', { grade: 3 })).ok).toBe(true);
  expect(updateProfile(s, 'a', input('ב א')).ok).toBe(true);
  expect(updateProfile(s, 'b', input('ג')).ok).toBe(true);
});

test('without Intl.Segmenter an emoji is still never cut in half', async () => {
  const { vi } = await import('vitest');
  vi.resetModules();
  vi.stubGlobal('Intl', { ...Intl, Segmenter: undefined });
  try {
    const fresh = await import('./state');
    const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}';
    const wave = '\u{1F44B}\u{1F3FD}';
    expect(fresh.limitName(family.repeat(NAME_MAX_LENGTH + 1))).toBe(family.repeat(NAME_MAX_LENGTH));
    expect(fresh.limitName(wave.repeat(NAME_MAX_LENGTH + 1))).toBe(wave.repeat(NAME_MAX_LENGTH));
    expect(fresh.validateProfileInput(createInitialState(), input(family.repeat(NAME_MAX_LENGTH))).ok).toBe(true);
  } finally {
    vi.unstubAllGlobals();
    vi.resetModules();
  }
});
