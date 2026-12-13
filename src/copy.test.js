import { test, expect } from 'vitest';
import * as copy from './copy';

// Masculine/feminine forms of address and gendered nouns that the game must not use (spec section 2).
const GENDERED = /(^|[\s"'(])(נסה|לחץ|לחצי|בוא|בואי|עצור|עצרי|אתה|את יכולה|שחקן|שחקנית)(?=$|[\s!?.,])/;

function allStrings(value) {
  if (typeof value === 'string') return [value];
  if (value && typeof value === 'object') return Object.values(value).flatMap(allStrings);
  return [];
}

test('the check itself catches gendered wording', () => {
  expect(GENDERED.test('נסה שוב! 💪')).toBe(true);
  expect(GENDERED.test('עצור משחק')).toBe(true);
  expect(GENDERED.test('ננסה שוב! 💪')).toBe(false);
  expect(GENDERED.test('מי משחק?')).toBe(false);
});

test('PROFILE_COPY exists', () => {
  expect(copy.PROFILE_COPY).toBeTypeOf('object');
});

test('no user-facing text uses gendered wording', () => {
  const bad = allStrings(copy).filter((s) => GENDERED.test(s));
  expect(bad).toEqual([]);
});
