// @vitest-environment jsdom
import { test, expect, vi, beforeEach, afterEach } from 'vitest';
import Stage from './Stage';
import { mount, click, byText, act } from '../test/dom';
import { closeTopDialog } from '../components/backHandlers';
import { createBrain } from '../engine/brain';
import { createCloset } from '../engine/closet';
import { createJourney } from '../engine/journey';

// The stage plays exactly the questions a test hands it.
let planned = [];
vi.mock('../engine/brain', async (importOriginal) => ({ ...(await importOriginal()), planStage: () => planned }));

const choice = (id, a, b, choices) => ({ id, skill: 'add10', op: '+', a, b, answer: a + b, kind: 'exercise', mode: 'choice', choices });
const pad = (id, a, b) => ({ id, skill: 'add10', op: '+', a, b, answer: a + b, kind: 'exercise', mode: 'pad', choices: null });
const profile = (journey = createJourney()) => ({
  id: 'p', name: 'א', grade: 1, character: 'cat', brain: createBrain(1), journey,
  stars: { balance: 0, total: 0 }, closet: createCloset(),
});

const tiles = (root) => [...root.querySelectorAll('.choice-tile')].map((t) => t.textContent);
const card = (root) => root.querySelector('.stage-card');
const bubble = (root) => root.querySelector('.stage-pet .bubble').textContent;
const later = (ms) => act(() => { vi.advanceTimersByTime(ms); });

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; });

test('a right answer stays on screen for 600ms, then the next question comes', () => {
  planned = [choice('q0', 1, 2, [3, 4, 5, 6]), choice('q1', 2, 2, [4, 5, 6, 7])];
  const { container } = mount(<Stage profile={profile()} onComplete={() => {}} onExit={() => {}} />);
  click(byText(container, '.choice-tile', '3'));
  expect(card(container).textContent).toContain('1 + 2 = 3');
  later(599);
  expect(card(container).textContent).toContain('1 + 2');
  later(1);
  expect(card(container).textContent).toContain('2 + 2');
});

const tileEls = (root) => [...root.querySelectorAll('.choice-tile')];

test('a wrong tile brings a whole new set of four answers; the card shakes and the new tiles wait a moment', () => {
  planned = [choice('q0', 1, 2, [3, 4, 5, 6])];
  const { container } = mount(<Stage profile={profile()} onComplete={() => {}} onExit={() => {}} />);
  click(byText(container, '.choice-tile', '4'));
  const fresh = tiles(container);
  expect(fresh).toHaveLength(4);
  expect(fresh).toContain('3');
  expect(fresh.filter((t) => ['4', '5', '6'].includes(t))).toEqual([]);
  expect(card(container).className).toContain('shake');
  expect(tileEls(container).every((t) => t.disabled)).toBe(true);
  later(450);
  expect(tileEls(container).every((t) => !t.disabled)).toBe(true);
  expect(tiles(container)).toEqual(fresh);
});

test('after two misses the answer is shown for 1800ms with the tiles locked, then the next question comes', () => {
  planned = [choice('q0', 1, 2, [3, 4, 5, 6]), choice('q1', 2, 2, [4, 5, 6, 7])];
  const { container } = mount(<Stage profile={profile()} onComplete={() => {}} onExit={() => {}} />);
  click(byText(container, '.choice-tile', '4'));
  later(450);
  const fresh = tiles(container);
  click(tileEls(container).find((t) => t.textContent !== '3'));
  expect(tiles(container)).toEqual(fresh);
  expect(tileEls(container).every((t) => t.disabled)).toBe(true);
  expect(bubble(container)).toContain('3');
  later(1800 - 1);
  expect(card(container).textContent).toContain('1 + 2');
  later(1);
  expect(card(container).textContent).toContain('2 + 2');
});

test('the message of an answer goes away when the next question comes', () => {
  planned = [choice('q0', 1, 2, [3, 4, 5, 6]), choice('q1', 2, 2, [4, 5, 6, 7]), choice('q2', 3, 3, [6, 7, 8, 9])];
  const { container } = mount(<Stage profile={profile()} onComplete={() => {}} onExit={() => {}} />);
  click(byText(container, '.choice-tile', '4'));
  later(450);
  click(tileEls(container).find((t) => t.textContent !== '3'));
  expect(bubble(container)).toContain('3');
  later(1800);
  expect(card(container).textContent).toContain('2 + 2');
  expect(bubble(container)).toBe('');
  click(byText(container, '.choice-tile', '4'));
  expect(bubble(container)).not.toBe('');
  later(600);
  expect(card(container).textContent).toContain('3 + 3');
  expect(bubble(container)).toBe('');
});

test('pad keys typed in one quick burst still check the whole answer', () => {
  planned = [pad('q0', 5, 7), pad('q1', 1, 1)];
  const { container } = mount(<Stage profile={profile()} onComplete={() => {}} onExit={() => {}} />);
  act(() => {
    for (const key of ['1', '2', 'Enter']) window.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
  });
  expect(card(container).textContent).toContain('5 + 7 = 12');
  expect(container.querySelector('.stage-pet .bubble').className).toContain('success');
});

test('✕ during the pause after the last answer shows the summary instead of leaving', () => {
  planned = [choice('q0', 1, 2, [3, 4, 5, 6])];
  const onExit = vi.fn();
  const onComplete = vi.fn();
  const { container } = mount(<Stage profile={profile()} onComplete={onComplete} onExit={onExit} />);
  click(byText(container, '.choice-tile', '3'));
  expect(onComplete).toHaveBeenCalledTimes(1);
  click(container.querySelector('.stage-top button'));
  expect(onExit).not.toHaveBeenCalled();
  expect(container.querySelector('.stage-summary')).not.toBeNull();
  click(byText(container, 'button', 'המשך'));
  expect(onExit).toHaveBeenCalledTimes(1);
});

test('✕ in the middle of a stage leaves without completing it', () => {
  planned = [choice('q0', 1, 2, [3, 4, 5, 6]), choice('q1', 2, 2, [4, 5, 6, 7])];
  const onExit = vi.fn();
  const onComplete = vi.fn();
  const { container } = mount(<Stage profile={profile()} onComplete={onComplete} onExit={onExit} />);
  click(byText(container, '.choice-tile', '3'));
  click(container.querySelector('.stage-top button'));
  expect(onExit).toHaveBeenCalledTimes(1);
  expect(onComplete).not.toHaveBeenCalled();
});

test('the summary shows the stars earned and the treasure chest of every 5th stage', () => {
  planned = [choice('q0', 1, 2, [3, 4, 5, 6])];
  const journey = { ...createJourney(), forest: [3, 3, 3, 3] };
  const { container } = mount(
    <Stage profile={profile(journey)} place={{ worldId: 'forest', index: 4 }} onComplete={() => {}} onExit={() => {}} />,
  );
  click(byText(container, '.choice-tile', '3'));
  later(600);
  const summary = container.querySelector('.stage-summary');
  expect(summary.querySelectorAll('.star:not(.faded)')).toHaveLength(1);
  expect(summary.textContent).toContain('+1 ⭐');
  expect(summary.textContent).toContain('מצאנו אוצר');
});

test('the last stage of a world fits all five reward lines in a compact summary', () => {
  planned = [choice('q0', 1, 2, [3, 4, 5, 6])];
  const journey = { ...createJourney(), forest: Array(29).fill(3) };
  const p = { ...profile(journey), stars: { balance: 99, total: 99 } };
  const { container } = mount(
    <Stage profile={p} place={{ worldId: 'forest', index: 29 }} onComplete={() => {}} onExit={() => {}} />,
  );
  click(byText(container, '.choice-tile', '3'));
  later(600);
  const summary = container.querySelector('.stage-summary');
  expect(summary.querySelectorAll('.reward-line')).toHaveLength(5);
  expect(summary.className).toContain('many');
});

test('the back button during the pause after the last answer shows the summary', () => {
  planned = [choice('q0', 1, 2, [3, 4, 5, 6])];
  const onExit = vi.fn();
  const { container } = mount(<Stage profile={profile()} onComplete={() => {}} onExit={onExit} />);
  click(byText(container, '.choice-tile', '3'));
  let handled;
  act(() => { handled = closeTopDialog(); });
  expect(handled).toBe(true);
  expect(container.querySelector('.stage-summary')).not.toBeNull();
  expect(onExit).not.toHaveBeenCalled();
  expect(closeTopDialog()).toBe(false);
});

test('pad keys after an answer, before the screen catches up, are ignored during its pause', () => {
  planned = [pad('q0', 5, 7), pad('q1', 1, 1)];
  const { container } = mount(<Stage profile={profile()} onComplete={() => {}} onExit={() => {}} />);
  act(() => {
    for (const key of ['1', '2', 'Enter', '3', 'Enter']) window.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
  });
  expect(container.querySelector('.stage-pet .bubble').className).toContain('success');
  later(600);
  expect(card(container).textContent).toContain('1 + 1 = ?');
});
