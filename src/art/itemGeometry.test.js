import { test, expect } from 'vitest';
import { ANCHORS, GROWTH_SCALE, GROWTH_ORIGIN, ICON_BOX, ITEM_BOUNDS } from './itemGeometry';
import { ITEMS } from '../engine/closet';

const [ox, oy] = GROWTH_ORIGIN;

test('every item has bounds', () => {
  for (const item of ITEMS) expect(ITEM_BOUNDS[item.id]).toHaveLength(4);
});

test('every item stays inside the character canvas on every character at every size', () => {
  const outside = [];
  for (const [character, anchors] of Object.entries(ANCHORS)) {
    for (const item of ITEMS) {
      const [x, y, s] = anchors[item.slot];
      const [x0, y0, x1, y1] = ITEM_BOUNDS[item.id];
      for (const [growth, g] of Object.entries(GROWTH_SCALE)) {
        const px = (v) => ox + (x + v * s - ox) * g;
        const py = (v) => oy + (y + v * s - oy) * g;
        const box = [px(x0), py(y0), px(x1), py(y1)];
        if (box[0] < 0 || box[1] < 0 || box[2] > 100 || box[3] > 100) outside.push(`${character} ${item.id} ${growth} ${box.map((n) => n.toFixed(1))}`);
      }
    }
  }
  expect(outside).toEqual([]);
});

test('every item fits its closet tile picture', () => {
  const outside = ITEMS.filter((item) => {
    const [bx, by, w, h] = ICON_BOX[item.slot];
    const [x0, y0, x1, y1] = ITEM_BOUNDS[item.id];
    return x0 < bx || y0 < by || x1 > bx + w || y1 > by + h;
  }).map((i) => i.id);
  expect(outside).toEqual([]);
});
