// @vitest-environment jsdom
import { test, expect, vi, beforeEach, afterEach } from 'vitest';
import App from './App';
import { mount, click, byText, act } from './test/dom';
import { STORAGE_KEY } from './engine/storage';
import { createInitialState, addProfile } from './engine/state';

// Every stage is one question, 1 + 2, so a test can finish it with one tap.
vi.mock('./engine/brain', async (importOriginal) => ({
  ...(await importOriginal()),
  planStage: () => [{ id: 'q0', skill: 'add10', op: '+', a: 1, b: 2, answer: 3, kind: 'exercise', mode: 'choice', choices: [3, 4, 5, 6] }],
}));

const later = (ms) => act(() => { vi.advanceTimersByTime(ms); });

function openForest() {
  const { state } = addProfile(createInitialState(), { name: 'א', grade: 1, character: 'cat' }, () => 'p', () => 1);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  const view = mount(<App />);
  const { container } = view;
  click(container.querySelector('.profile-pick'));
  click(byText(container, 'button', 'מסע'));
  click(container.querySelector('.world-card.forest'));
  return view;
}

function playNode(container, number) {
  click(byText(container, '.stage-node', String(number)));
  click(byText(container, '.choice-tile', '3'));
  later(600);
  expect(container.querySelector('.stage-summary')).not.toBeNull();
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  Element.prototype.scrollIntoView = () => {};
});
afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; });

test('finishing a new stage makes the character hop to the next one; a replay does not', () => {
  const { container } = openForest();
  playNode(container, 1);
  click(byText(container, 'button', 'המשך'));
  expect(container.querySelector('.path-hero').className).toContain('arriving');
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).profiles[0].journey.forest).toHaveLength(1);

  playNode(container, 1);
  click(byText(container, 'button', 'המשך'));
  expect(container.querySelector('.path-hero').className).not.toContain('arriving');
});

test('leaving a stage in the middle does not hop and saves nothing', () => {
  const { container } = openForest();
  click(byText(container, '.stage-node', '1'));
  click(container.querySelector('.stage-top button'));
  expect(container.querySelector('.world-path')).not.toBeNull();
  expect(container.querySelector('.path-hero').className).not.toContain('arriving');
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).profiles[0].journey.forest).toHaveLength(0);
});

test('a locked stage on the path is not a button and opens nothing', () => {
  const { container } = openForest();
  const locked = container.querySelectorAll('.stage-node.locked')[0];
  click(locked);
  expect(container.querySelector('.world-path')).not.toBeNull();
  expect(container.querySelector('.stage')).toBeNull();
});
