// Where things sit on a world's path (in pixels up from the bottom, and % from the left).
import { STAGES_PER_WORLD, chestsAfter } from '../engine/journey';

export const FIRST_BOTTOM = 60;
export const STEP = 110;
const LEFTS = [50, 72, 50, 28];
export const AREA_HEIGHT = FIRST_BOTTOM + (STAGES_PER_WORLD - 1) * STEP + 140;
/** The largest decoration drawn beside the path. */
export const DECOR_SIZE = 70;

export const bottomOf = (i) => FIRST_BOTTOM + i * STEP;
export const leftOf = (i) => LEFTS[i % LEFTS.length];

const chestSide = (j) => ((leftOf(j) + leftOf(j + 1)) / 2 > 50 ? 'right' : 'left');

/**
 * Spots for the decorations: level with every stage in the middle of the path, so both sides are
 * free there (the stages that swing to a side are a full step above or below). Sides alternate.
 */

export function decorSpots(height) {
  const spots = [];
  for (let i = 0, k = 0; i < STAGES_PER_WORLD; i += 2, k++) {
    const bottom = bottomOf(i) - DECOR_SIZE / 2 - 6;
    if (bottom < 0 || bottom + DECOR_SIZE > height) continue;
    // A chest half a step above or below takes its side of the path; the decoration goes to the other one.
    const chests = [i - 1, i].filter((j) => j >= 0 && chestsAfter(j)).map(chestSide);
    const side = k % 2 === 0 ? 'left' : 'right';
    spots.push({ bottom, side: chests.includes(side) ? (side === 'left' ? 'right' : 'left') : side });
  }
  return spots;
}
