import { test, expect } from 'vitest';
import { AREA_HEIGHT, DECOR_SIZE, bottomOf, leftOf, decorSpots } from './pathLayout';
import { STAGES_PER_WORLD, chestsAfter } from '../engine/journey';

// Boxes in path-area pixels: x from the left, y up from the bottom.
const overlap = (a, b) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;
const around = (x, y, halfW, below, above) => ({ x1: x - halfW, x2: x + halfW, y1: y - below, y2: y + above });

test('decorations never cover a stage, its stars, a chest or the character, on any phone width', () => {
  for (const width of [250, 260, 290, 360]) {
    const x = (i) => (leftOf(i) / 100) * width;
    const taken = [];
    for (let i = 0; i < STAGES_PER_WORLD; i++) {
      taken.push(around(x(i), bottomOf(i), 34, 34 + 18, 34));
      taken.push(around(x(i), bottomOf(i) + 30, 34, 34, 34));
      if (chestsAfter(i)) taken.push(around(((leftOf(i) + leftOf(i + 1)) / 200) * width, bottomOf(i) + 55, 22, 22, 22));
    }
    const spots = decorSpots(AREA_HEIGHT);
    expect(spots.length).toBeGreaterThan(10);
    for (const s of spots) {
      const x1 = s.side === 'left' ? 0.04 * width : width - 0.04 * width - DECOR_SIZE;
      const box = { x1, x2: x1 + DECOR_SIZE, y1: s.bottom, y2: s.bottom + DECOR_SIZE };
      expect(box.y2).toBeLessThanOrEqual(AREA_HEIGHT);
      for (const t of taken) expect(overlap(box, t)).toBe(false);
    }
  }
});
