// @vitest-environment jsdom
import { test, expect, vi, beforeEach, afterEach } from 'vitest';
import App from './App';
import { mount, click, byText, act } from './test/dom';
import { STORAGE_KEY } from './engine/storage';
import { createInitialState, addProfile } from './engine/state';

// The phone: the back button calls every listener that is still registered.
const listeners = new Set();
let added = 0;
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock('@capacitor/app', () => ({
  App: {
    addListener: (event, fn) => {
      added += 1;
      listeners.add(fn);
      return Promise.resolve({ remove: () => listeners.delete(fn) });
    },
    exitApp: () => {},
  },
}));

const back = () => act(async () => { for (const fn of [...listeners]) fn(); });

beforeEach(() => { Element.prototype.scrollIntoView = () => {}; });
afterEach(() => { document.body.innerHTML = ''; localStorage.clear(); });

test('the back button is registered once and always goes back from the screen now shown', async () => {
  const { state } = addProfile(createInitialState(), { name: 'א', grade: 1, character: 'cat' }, () => 'p', () => 1);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  const { container } = mount(<App />);
  click(container.querySelector('.profile-pick'));
  click(byText(container, 'button', 'מסע'));
  click(container.querySelector('.world-card.forest'));
  expect(container.querySelector('.world-path')).not.toBeNull();
  await act(async () => {});
  expect(added).toBe(1);
  await back();
  expect(container.querySelector('.world-path')).toBeNull();
  expect(container.querySelector('.world-card.forest')).not.toBeNull();
  await back();
  expect(container.querySelector('.world-card.forest')).toBeNull();
  expect(added).toBe(1);
  expect(listeners.size).toBe(1);
});
