import { test, expect } from 'vitest';
import {
  WORLD_IDS, STAGES_PER_WORLD, CHEST_BONUS,
  createJourney, normalizeJourney, stageStatus, isWorldComplete, worldStars, chestsAfter, completeStage,
} from './journey';

const deepFreeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && deepFreeze(v)); return Object.freeze(o); };
const full = (n, stars = 3) => Array.from({ length: n }, () => stars);

test('constants and a new journey', () => {
  expect(WORLD_IDS).toEqual(['forest', 'sea', 'space']);
  expect(STAGES_PER_WORLD).toBe(30);
  expect(CHEST_BONUS).toBe(5);
  expect(createJourney()).toEqual({ forest: [], sea: [], space: [] });
});

test('a new journey has stage 1 open in every world', () => {
  const j = createJourney();
  for (const w of WORLD_IDS) {
    expect(stageStatus(j, w, 0)).toBe('current');
    expect(stageStatus(j, w, 1)).toBe('locked');
  }
});

test('finishing a stage stores its stars in that world only', () => {
  const r = completeStage(createJourney(), 'forest', 0, 2);
  expect(r).toMatchObject({ gained: 2, chestBonus: 0, worldComplete: false });
  expect(r.journey).toEqual({ forest: [2], sea: [], space: [] });
  expect(stageStatus(r.journey, 'forest', 0)).toBe('done');
  expect(stageStatus(r.journey, 'forest', 1)).toBe('current');
});

test('every 5th stage pays a chest once', () => {
  const j = { ...createJourney(), forest: full(4) };
  const r = completeStage(j, 'forest', 4, 2);
  expect(r).toMatchObject({ gained: 2, chestBonus: 5 });
  expect(chestsAfter(4)).toBe(true);
  expect(chestsAfter(5)).toBe(false);
  const replay = completeStage(r.journey, 'forest', 4, 3);
  expect(replay).toMatchObject({ gained: 1, chestBonus: 0 });
  expect(replay.journey.forest[4]).toBe(3);
});

test('a replay that does not improve pays nothing and keeps the best', () => {
  const j = { ...createJourney(), forest: [3, 2] };
  for (const stars of [1, 2]) {
    const r = completeStage(j, 'forest', 1, stars);
    expect(r.gained).toBe(0);
    expect(r.journey.forest).toEqual([3, 2]);
  }
});

test('a locked stage cannot be completed', () => {
  const j = { ...createJourney(), forest: [3] };
  const r = completeStage(j, 'forest', 3, 3);
  expect(r.journey).toBe(j);
  expect(r).toMatchObject({ gained: 0, chestBonus: 0, worldComplete: false });
  expect(completeStage(j, 'nowhere', 0, 3).journey).toBe(j);
  expect(completeStage(j, 'forest', -1, 3).journey).toBe(j);
});

test('the 30th stage completes the world; nothing comes after it', () => {
  const j = { ...createJourney(), forest: full(29) };
  const r = completeStage(j, 'forest', 29, 1);
  expect(r).toMatchObject({ gained: 1, chestBonus: 5, worldComplete: true });
  expect(isWorldComplete(r.journey, 'forest')).toBe(true);
  expect(stageStatus(r.journey, 'forest', 30)).toBe('locked');
  expect(completeStage(r.journey, 'forest', 30, 3).gained).toBe(0);
  const replay = completeStage(r.journey, 'forest', 29, 3);
  expect(replay).toMatchObject({ gained: 2, worldComplete: false });
});

test('stars are clamped to 1..3', () => {
  expect(completeStage(createJourney(), 'sea', 0, 7).journey.sea).toEqual([3]);
  expect(completeStage(createJourney(), 'sea', 0, 0).journey.sea).toEqual([1]);
});

test('worldStars sums a world', () => {
  expect(worldStars({ ...createJourney(), space: [3, 2, 1] }, 'space')).toBe(6);
});

test('normalizeJourney repairs bad saved data', () => {
  expect(normalizeJourney(null)).toEqual(createJourney());
  expect(normalizeJourney({ forest: [3, 2, 9, 1], sea: 'x' })).toEqual({ forest: [3, 2], sea: [], space: [] });
  expect(normalizeJourney({ space: full(40) }).space).toHaveLength(30);
});

test('completeStage does not mutate its input', () => {
  const j = deepFreeze({ ...createJourney(), forest: [2] });
  expect(() => completeStage(j, 'forest', 1, 3)).not.toThrow();
  expect(() => completeStage(j, 'forest', 0, 3)).not.toThrow();
});

test('broken numbers never get into the saved stars', () => {
  const j = createJourney();
  expect(completeStage(j, 'forest', 0, Number.NaN).journey.forest).toEqual([1]);
  expect(completeStage(j, 'forest', 0, 2.6).journey.forest).toEqual([3]);
  expect(completeStage(j, 'forest', 0.5, 3).journey).toBe(j);
  expect(completeStage(j, 'forest', Number.NaN, 3).journey).toBe(j);
  expect(stageStatus(j, 'forest', 0.5)).toBe('locked');
  expect(stageStatus(j, 'moon', 0)).toBe('locked');
});
