// @vitest-environment jsdom
import { test, expect, vi, beforeEach, afterEach } from 'vitest';
import Duel from './Duel';
import { mount, pointerDown, act } from '../test/dom';
import { createBrain } from '../engine/brain';
import { createCloset } from '../engine/closet';
import { createJourney } from '../engine/journey';

const player = (id, name) => ({ id, name, grade: 2, character: 'cat', brain: createBrain(2), journey: createJourney(), stars: { balance: 0, total: 0 }, closet: createCloset() });
const OPS = { '+': (a, b) => a + b, '-': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };

const half = (root, side) => root.querySelector(`.duel-half.${side}`);
const rightAnswer = (h) => {
  const [a, op, b] = h.querySelector('.duel-card').textContent.split('=')[0].trim().split(/\s+/);
  return OPS[op](Number(a), Number(b));
};
const tileWith = (h, value) => [...h.querySelectorAll('.choice-tile')].find((t) => Number(t.textContent) === value);
const wrongTile = (h) => [...h.querySelectorAll('.choice-tile')].find((t) => Number(t.textContent) !== rightAnswer(h));
const dots = (h) => h.querySelectorAll('.duel-dot.filled').length;
const later = (ms) => act(() => { vi.advanceTimersByTime(ms); });

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; });

test('a right tap scores for that half only; a wrong tap holds that half for a second', () => {
  const { container } = mount(<Duel players={[player('a', 'א'), player('b', 'ב')]} onWin={() => {}} onAgain={() => {}} onExit={() => {}} />);
  const bottom = half(container, 'bottom');
  const top = half(container, 'top');
  pointerDown(tileWith(bottom, rightAnswer(bottom)));
  expect([dots(bottom), dots(top)]).toEqual([1, 0]);
  pointerDown(wrongTile(top));
  expect(top.querySelector('.duel-wait')).not.toBeNull();
  expect(bottom.querySelector('.duel-wait')).toBeNull();
  pointerDown(tileWith(top, rightAnswer(top)) ?? top.querySelector('.choice-tile'));
  expect(dots(top)).toBe(0);
  later(1000);
  expect(top.querySelector('.duel-wait')).toBeNull();
  pointerDown(tileWith(top, rightAnswer(top)));
  expect(dots(top)).toBe(1);
});

test('ten right answers win; the result buttons wait a second before they work', () => {
  const onWin = vi.fn();
  const onAgain = vi.fn();
  const { container } = mount(<Duel players={[player('a', 'א'), player('b', 'ב')]} onWin={onWin} onAgain={onAgain} onExit={() => {}} />);
  const bottom = half(container, 'bottom');
  for (let i = 0; i < 10; i++) pointerDown(tileWith(bottom, rightAnswer(bottom)));
  expect(onWin).toHaveBeenCalledWith(0);
  const buttons = [...container.querySelectorAll('.duel-result button')];
  expect(buttons.every((b) => b.disabled)).toBe(true);
  later(1000);
  expect(buttons.every((b) => !b.disabled)).toBe(true);
});
