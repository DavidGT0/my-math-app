import { test, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import Character from './Character';
import { CHARACTERS } from './characters';
import { CHARACTER_IDS } from '../engine/state';

test('CHARACTERS matches the ids the state accepts', () => {
  expect(CHARACTERS.map((c) => c.id)).toEqual(CHARACTER_IDS);
});

test.each(CHARACTERS)('$id renders an svg labelled $label', ({ id, label }) => {
  const html = renderToStaticMarkup(<Character id={id} size={80} />);
  expect(html).toContain('<svg');
  expect(html).toContain(`aria-label="${label}"`);
  expect(html).toContain('width="80"');
});

test('unknown id falls back to the cat', () => {
  expect(renderToStaticMarkup(<Character id="nope" />)).toContain('aria-label="חתול"');
});

test('worn items are drawn on the character', () => {
  const html = renderToStaticMarkup(<Character id="cat" worn={{ head: 'crown', neck: 'scarf' }} />);
  expect(html).toContain('item-crown');
  expect(html).toContain('item-scarf');
  expect(html).not.toContain('item-sunglasses');
});

test('growth scales the drawing', () => {
  expect(renderToStaticMarkup(<Character id="owl" growth="small" />)).toContain('scale(0.78)');
  expect(renderToStaticMarkup(<Character id="owl" growth="medium" />)).toContain('scale(0.9)');
  expect(renderToStaticMarkup(<Character id="owl" />)).toContain('scale(1)');
});

test('every item renders on every character at every size', async () => {
  const { ITEMS } = await import('../engine/closet');
  for (const c of CHARACTERS) {
    for (const item of ITEMS) {
      for (const growth of ['small', 'medium', 'large']) {
        const html = renderToStaticMarkup(<Character id={c.id} growth={growth} worn={{ [item.slot]: item.id }} />);
        expect(html).toContain(`item-${item.id}`);
      }
    }
  }
});

test('item icons render on their own', async () => {
  const { ITEMS } = await import('../engine/closet');
  const { ItemIcon } = await import('./items');
  for (const item of ITEMS) expect(renderToStaticMarkup(<ItemIcon id={item.id} size={40} />)).toContain(`item-${item.id}`);
});

test('lookOf combines growth and the items that may be shown', async () => {
  const { lookOf } = await import('../engine/closet');
  const profile = {
    stars: { balance: 0, total: 45 },
    journey: { forest: [], sea: [], space: [] },
    closet: { owned: ['cap'], worn: { head: 'cap', face: null, neck: 'shellNecklace' } },
  };
  expect(lookOf(profile)).toEqual({ growth: 'medium', worn: { head: 'cap', face: null, neck: null } });
});
