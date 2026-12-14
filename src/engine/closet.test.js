import { test, expect } from 'vitest';
import {
  SLOTS, ITEMS, GROWTH_AT, itemById, growthOf, createCloset, normalizeCloset, isUnlocked, wornItems,
} from './closet';
import { createJourney } from './journey';

const shop = ITEMS.filter((i) => !i.world);
const specials = ITEMS.filter((i) => i.world);
const completeForest = { ...createJourney(), forest: Array(30).fill(2) };

test('the catalog: 12 shop items, 3 specials, every slot stocked', () => {
  expect(SLOTS).toEqual(['head', 'face', 'neck']);
  expect(shop).toHaveLength(12);
  shop.forEach((i) => expect(i.price).toBeGreaterThan(0));
  expect(specials.map((i) => [i.id, i.slot, i.world])).toEqual([
    ['leafCrown', 'head', 'forest'], ['shellNecklace', 'neck', 'sea'], ['starGlasses', 'face', 'space'],
  ]);
  specials.forEach((i) => expect(i.price).toBeUndefined());
  for (const slot of SLOTS) expect(shop.filter((i) => i.slot === slot).length).toBeGreaterThanOrEqual(3);
  expect(new Set(ITEMS.map((i) => i.id)).size).toBe(15);
  expect(itemById('crown')).toMatchObject({ slot: 'head', price: 60 });
  expect(itemById('nope')).toBeUndefined();
});

test('growth follows all-time stars', () => {
  expect(GROWTH_AT).toEqual({ medium: 30, large: 100 });
  expect([0, 29, 30, 99, 100, 500].map(growthOf)).toEqual(['small', 'small', 'medium', 'medium', 'large', 'large']);
});

test('isUnlocked: shop items when owned, specials when their world is done', () => {
  const closet = { ...createCloset(), owned: ['cap'] };
  expect(isUnlocked(closet, createJourney(), 'cap')).toBe(true);
  expect(isUnlocked(closet, createJourney(), 'crown')).toBe(false);
  expect(isUnlocked(closet, createJourney(), 'leafCrown')).toBe(false);
  expect(isUnlocked(closet, completeForest, 'leafCrown')).toBe(true);
  expect(isUnlocked(closet, completeForest, 'starGlasses')).toBe(false);
  expect(isUnlocked(closet, completeForest, 'nope')).toBe(false);
});

test('normalizeCloset repairs bad saved data', () => {
  expect(createCloset()).toEqual({ owned: [], worn: { head: null, face: null, neck: null } });
  expect(normalizeCloset(null)).toEqual(createCloset());
  expect(normalizeCloset({ owned: ['cap', 'cap', 'bogus', 'leafCrown'], worn: { head: 'cap', face: 'cap', neck: 'scarf' } }))
    .toEqual({ owned: ['cap'], worn: { head: 'cap', face: null, neck: null } });
  expect(normalizeCloset({ owned: [], worn: { head: 'leafCrown' } }).worn.head).toBe('leafCrown');
  expect(normalizeCloset({ owned: 'x', worn: 'y' })).toEqual(createCloset());
});

test('wornItems hides a worn special whose world is not finished', () => {
  const closet = { owned: ['scarf'], worn: { head: 'leafCrown', face: null, neck: 'scarf' } };
  expect(wornItems(closet, createJourney())).toEqual({ head: null, face: null, neck: 'scarf' });
  expect(wornItems(closet, completeForest)).toEqual({ head: 'leafCrown', face: null, neck: 'scarf' });
});
