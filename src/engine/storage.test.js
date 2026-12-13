import { test, expect, vi, afterEach } from 'vitest';
import { STORAGE_KEY, LEGACY_BEST_KEY, createMemoryStore, getStore, loadState, saveState } from './storage';
import { createInitialState, addProfile } from './state';

afterEach(() => vi.unstubAllGlobals());

test('keys', () => {
  expect(STORAGE_KEY).toBe('mathAdventure.v1');
  expect(LEGACY_BEST_KEY).toBe('mathGameBestScore');
});

test('empty store gives the initial state', () => {
  expect(loadState(createMemoryStore())).toEqual(createInitialState());
});

test('bad JSON gives the initial state without throwing', () => {
  const store = createMemoryStore();
  store.setItem(STORAGE_KEY, '{bad json');
  expect(loadState(store)).toEqual(createInitialState());
});

test('a valid legacy best is migrated and the old key removed', () => {
  const store = createMemoryStore();
  store.setItem(LEGACY_BEST_KEY, '23');
  expect(loadState(store).pendingLegacyBest).toBe(23);
  expect(store.getItem(LEGACY_BEST_KEY)).toBeNull();
  expect(store.getItem(STORAGE_KEY)).not.toBeNull();
});

test('invalid or missing legacy best is ignored', () => {
  for (const legacy of ['abc', '-4', null]) {
    const store = createMemoryStore();
    if (legacy !== null) store.setItem(LEGACY_BEST_KEY, legacy);
    expect(loadState(store).pendingLegacyBest).toBeNull();
  }
});

test('the legacy key is left alone once the new key exists', () => {
  const store = createMemoryStore();
  saveState(store, createInitialState());
  store.setItem(LEGACY_BEST_KEY, '50');
  expect(loadState(store).pendingLegacyBest).toBeNull();
  expect(store.getItem(LEGACY_BEST_KEY)).toBe('50');
});

test('save then load round-trips', () => {
  const store = createMemoryStore();
  const { state } = addProfile(createInitialState(), { name: 'נועה', grade: 1, character: 'cat' }, () => 'a', () => 5);
  saveState(store, state);
  expect(loadState(store)).toEqual(state);
});

test('saveState never throws', () => {
  const broken = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => {} };
  expect(() => saveState(broken, createInitialState())).not.toThrow();
});

test('getStore falls back to memory when localStorage cannot even be read (blocked)', () => {
  const blocked = () => { throw new Error('blocked'); };
  vi.stubGlobal('window', { localStorage: { setItem: blocked, getItem: blocked, removeItem: blocked } });
  const store = getStore();
  store.setItem('k', 'v');
  expect(store.getItem('k')).toBe('v');
});

test('getStore uses localStorage when it works', () => {
  const ls = createMemoryStore();
  vi.stubGlobal('window', { localStorage: ls });
  expect(getStore()).toBe(ls);
});

test('a full storage still loads saved players (read works, write fails)', () => {
  const real = createMemoryStore();
  const { state } = addProfile(createInitialState(), { name: 'נועה', grade: 1, character: 'cat' }, () => 'a', () => 5);
  saveState(real, state);
  const full = { getItem: (k) => real.getItem(k), setItem() { throw new Error('QuotaExceededError'); }, removeItem: (k) => real.removeItem(k) };
  vi.stubGlobal('window', { localStorage: full });
  expect(loadState(getStore()).profiles.map((p) => p.name)).toEqual(['נועה']);
});
