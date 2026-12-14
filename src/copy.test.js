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

// In right-to-left text a "+" right before a number jumps to the far side ("⭐ 3+").
// A left-to-right mark (U+200E) before it keeps "+3" readable.
test('a plus sign before a number keeps its place in right-to-left text', () => {
  const bad = allStrings(copy).filter((s) => /(^|[^\u200E])\+(\d|\{)/.test(s));
  expect(bad).toEqual([]);
});

test('every closet item has a Hebrew label', async () => {
  const { ITEMS } = await import('./engine/closet');
  for (const item of ITEMS) expect(copy.CLOSET_COPY.itemLabels[item.id]).toBeTruthy();
});

test('story templates: the right number per operation, each with its placeholders', async () => {
  const { STORY_TEMPLATE_COUNT, STORY_OBJECTS } = await import('./engine/puzzles');
  for (const [op, count] of Object.entries(STORY_TEMPLATE_COUNT)) {
    const list = copy.PUZZLE_COPY.stories[op];
    expect(list).toHaveLength(count);
    for (const t of list) {
      expect(t).toContain('{a}');
      expect(t).toContain('{b}');
      expect(t.includes('{to}') || t.includes('{the}')).toBe(true);
    }
  }
  for (const o of STORY_OBJECTS) expect(copy.PUZZLE_COPY.objects[o]).toBeTruthy();
});

test('the duel winner line names the winner', () => {
  expect(copy.DUEL_COPY.trophyFor).toContain('{name}');
});

test('story places fit every object', () => {
  Object.values(copy.PUZZLE_COPY.stories).flat().forEach((t) => {
    expect(t).not.toMatch(/בגינה|בסל|בשווה ב-/);
  });
});
