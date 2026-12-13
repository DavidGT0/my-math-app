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
