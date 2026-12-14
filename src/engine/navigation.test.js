import { test, expect } from 'vitest';
import { initialScreen, backTarget } from './navigation';

test('initialScreen', () => {
  expect(initialScreen(0)).toEqual({ name: 'profile-form' });
  expect(initialScreen(2)).toEqual({ name: 'picker' });
});

test('back from the picker exits the app', () => {
  expect(backTarget({ name: 'picker' }, 3)).toBeNull();
});

test('back from the form goes to the picker, or exits on first run', () => {
  expect(backTarget({ name: 'profile-form' }, 1)).toEqual({ name: 'picker' });
  expect(backTarget({ name: 'profile-form', editingId: 'a' }, 2)).toEqual({ name: 'picker' });
  expect(backTarget({ name: 'profile-form' }, 0)).toBeNull();
});

test('back from home goes to the picker', () => {
  expect(backTarget({ name: 'home', profileId: 'a' }, 1)).toEqual({ name: 'picker' });
});

test('back from free practice goes home for the same player', () => {
  expect(backTarget({ name: 'free-practice', profileId: 'a' }, 1)).toEqual({ name: 'home', profileId: 'a' });
});

test('back from a stage goes home and saves nothing', () => {
  expect(backTarget({ name: 'stage', profileId: 'a' }, 1)).toEqual({ name: 'home', profileId: 'a' });
});
