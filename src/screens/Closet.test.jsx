// @vitest-environment jsdom
import { test, expect, vi, beforeEach, afterEach } from 'vitest';
import Closet from './Closet';
import { mount, click, byText, act } from '../test/dom';
import { createCloset } from '../engine/closet';
import { createJourney } from '../engine/journey';

const profile = { id: 'p', name: 'א', character: 'cat', stars: { balance: 30, total: 30 }, journey: createJourney(), closet: createCloset() };
const tile = (root, label) => root.querySelector(`.item-tile[aria-label^="${label}"]`);

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; });

test('a quick second tap on "buy" does not reach the item under the dialog', () => {
  const onBuy = vi.fn(() => null);
  const onWear = vi.fn();
  const { container } = mount(<Closet profile={profile} onBuy={onBuy} onWear={onWear} onBack={() => {}} />);
  click(tile(container, 'כובע מסיבה'));
  click(byText(container, '.dialog button', 'לקנות'));
  expect(onBuy).toHaveBeenCalledWith('partyHat');
  click(tile(container, 'כתר'));
  expect(container.querySelector('.closet-hero .bubble')).toBeNull();
  expect(container.querySelector('[role=dialog]')).toBeNull();
  act(() => { vi.advanceTimersByTime(500); });
  click(tile(container, 'כתר'));
  expect(container.querySelector('.closet-hero .bubble').textContent).toContain('30');
});
