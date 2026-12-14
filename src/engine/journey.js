// The journey: three worlds, each a path of 30 stages. For every finished stage we keep
// its best stars (1-3); the array length is how far the player got in that world.

export const WORLD_IDS = ['forest', 'sea', 'space'];
export const STAGES_PER_WORLD = 30;
export const CHEST_EVERY = 5;
export const CHEST_BONUS = 5;

/** @typedef {{ forest: number[], sea: number[], space: number[] }} Journey */

export function createJourney() {
  return { forest: [], sea: [], space: [] };
}

const validStars = (n) => Number.isInteger(n) && n >= 1 && n <= 3;

export function normalizeJourney(raw) {
  const journey = createJourney();
  if (!raw || typeof raw !== 'object') return journey;
  for (const w of WORLD_IDS) {
    if (!Array.isArray(raw[w])) continue;
    const bad = raw[w].findIndex((n) => !validStars(n));
    journey[w] = raw[w].slice(0, bad === -1 ? STAGES_PER_WORLD : Math.min(bad, STAGES_PER_WORLD));
  }
  return journey;
}

export function stageStatus(journey, worldId, index) {
  if (!WORLD_IDS.includes(worldId) || !Number.isInteger(index)) return 'locked';
  const done = journey[worldId].length;
  if (index >= 0 && index < done) return 'done';
  if (index === done && index < STAGES_PER_WORLD) return 'current';
  return 'locked';
}

export function isWorldComplete(journey, worldId) {
  return journey[worldId].length >= STAGES_PER_WORLD;
}

export function worldStars(journey, worldId) {
  return journey[worldId].reduce((sum, n) => sum + n, 0);
}

/** A chest waits on the path after every 5th stage (indexes 4, 9, ...). */
export function chestsAfter(index) {
  return (index + 1) % CHEST_EVERY === 0;
}

export function completeStage(journey, worldId, index, stars) {
  const status = stageStatus(journey, worldId, index);
  if (status === 'locked') return { journey, gained: 0, chestBonus: 0, worldComplete: false };
  const earned = Number.isFinite(stars) ? Math.min(3, Math.max(1, Math.round(stars))) : 1;
  const path = [...journey[worldId]];
  if (status === 'current') {
    path.push(earned);
    return {
      journey: { ...journey, [worldId]: path },
      gained: earned,
      chestBonus: chestsAfter(index) ? CHEST_BONUS : 0,
      worldComplete: path.length === STAGES_PER_WORLD,
    };
  }
  const best = path[index];
  path[index] = Math.max(best, earned);
  return { journey: { ...journey, [worldId]: path }, gained: Math.max(0, earned - best), chestBonus: 0, worldComplete: false };
}
