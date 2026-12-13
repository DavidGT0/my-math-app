// Loading and saving the app state on the device (localStorage), never throwing.
import { createInitialState, normalizeState } from './state';

export const STORAGE_KEY = 'mathAdventure.v1';
export const LEGACY_BEST_KEY = 'mathGameBestScore';

export function createMemoryStore() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(k, String(v)); },
    removeItem: (k) => { data.delete(k); },
  };
}

export function getStore() {
  try {
    const ls = globalThis.window?.localStorage;
    if (!ls) return createMemoryStore();
    const probe = '__mathAdventure_probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch {
    return createMemoryStore();
  }
}

export function saveState(store, state) {
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: keep playing with the in-memory state.
  }
}

export function loadState(store) {
  try {
    const saved = store.getItem(STORAGE_KEY);
    if (saved !== null) return normalizeState(JSON.parse(saved));

    const legacy = store.getItem(LEGACY_BEST_KEY);
    if (legacy === null) return createInitialState();
    const state = createInitialState();
    if (/^\d+$/.test(legacy)) state.pendingLegacyBest = parseInt(legacy, 10);
    saveState(store, state);
    store.removeItem(LEGACY_BEST_KEY);
    return state;
  } catch {
    return createInitialState();
  }
}
