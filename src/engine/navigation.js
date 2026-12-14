// Which screen is showing, and where the Android back button goes from each one.
import { WORLD_IDS, stageStatus } from './journey';

/**
 * @typedef {{name: 'picker'} | {name: 'profile-form', editingId?: string}
 *   | {name: 'home', profileId: string} | {name: 'free-practice', profileId: string}
 *   | {name: 'closet', profileId: string} | {name: 'worlds', profileId: string}
 *   | {name: 'world', profileId: string, worldId: string, hopFrom?: number}
 *   | {name: 'stage', profileId: string, worldId?: string, index?: number, firstTime?: boolean, completed?: true}
 *   | {name: 'duel-setup', profileId: string} | {name: 'duel', profileId: string, opponentId: string}} Screen
 */

/** @returns {Screen} */
export function initialScreen(profileCount) {
  return profileCount === 0 ? { name: 'profile-form' } : { name: 'picker' };
}

/** @returns {Screen|null} null means: leave the app. */
export function backTarget(screen, profileCount) {
  switch (screen.name) {
    case 'profile-form': return profileCount > 0 ? { name: 'picker' } : null;
    case 'home': return { name: 'picker' };
    case 'free-practice':
    case 'closet':
    case 'worlds':
    case 'duel-setup':
    case 'duel':
      return { name: 'home', profileId: screen.profileId };
    case 'world': return { name: 'worlds', profileId: screen.profileId };
    case 'stage': return leaveStage(screen);
    default: return null;
  }
}

/** Where a stage's ✕ or "continue" leads. Finishing a new journey stage (not a replay) lets the character hop on the path. */
export function leaveStage(screen) {
  if (!screen.worldId) return { name: 'home', profileId: screen.profileId };
  const world = { name: 'world', profileId: screen.profileId, worldId: screen.worldId };
  return screen.completed && screen.firstTime ? { ...world, hopFrom: screen.index } : world;
}

/**
 * The screen to show for the one requested, given the saved players. A screen that cannot be
 * shown (its player or opponent is gone, an unknown world, a stage that is still locked)
 * falls back to the nearest one that can.
 * @returns {Screen}
 */
export function resolveScreen(screen, state) {
  if (screen.profileId == null) return screen;
  const find = (id) => state.profiles.find((p) => p.id === id);
  const profile = find(screen.profileId);
  if (!profile) return initialScreen(state.profiles.length);
  const { profileId } = screen;
  if (screen.name === 'duel' && !find(screen.opponentId)) return { name: 'home', profileId };
  const inWorld = screen.name === 'world' || (screen.name === 'stage' && screen.worldId !== undefined);
  if (inWorld && !WORLD_IDS.includes(screen.worldId)) return { name: 'worlds', profileId };
  if (screen.name === 'stage' && inWorld && stageStatus(profile.journey, screen.worldId, screen.index) === 'locked') {
    return { name: 'world', profileId, worldId: screen.worldId };
  }
  return screen;
}
