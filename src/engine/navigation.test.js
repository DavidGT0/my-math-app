import { test, expect } from 'vitest';
import { initialScreen, backTarget, leaveStage } from './navigation';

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

test('back through the journey: stage → path → worlds → home', () => {
  expect(backTarget({ name: 'stage', profileId: 'a', worldId: 'sea', index: 2 }, 1)).toEqual({ name: 'world', profileId: 'a', worldId: 'sea' });
  expect(backTarget({ name: 'world', profileId: 'a', worldId: 'sea' }, 1)).toEqual({ name: 'worlds', profileId: 'a' });
  expect(backTarget({ name: 'worlds', profileId: 'a' }, 1)).toEqual({ name: 'home', profileId: 'a' });
});

test('back from the closet goes home', () => {
  expect(backTarget({ name: 'closet', profileId: 'a' }, 1)).toEqual({ name: 'home', profileId: 'a' });
});

test('back from the duel or its setup goes to the home of the player who opened it', () => {
  expect(backTarget({ name: 'duel-setup', profileId: 'a' }, 2)).toEqual({ name: 'home', profileId: 'a' });
  expect(backTarget({ name: 'duel', profileId: 'a', opponentId: 'b' }, 2)).toEqual({ name: 'home', profileId: 'a' });
});

test('leaving a finished stage tells the path where the character hops from', () => {
  const stage = { name: 'stage', profileId: 'a', worldId: 'forest', index: 4, firstTime: true };
  const world = { name: 'world', profileId: 'a', worldId: 'forest' };
  expect(leaveStage({ ...stage, completed: true })).toEqual({ ...world, hopFrom: 4 });
  expect(leaveStage(stage)).toEqual(world);
  // finishing a replay never hops, even of the stage right before the current one
  expect(leaveStage({ ...stage, firstTime: false, completed: true })).toEqual(world);
  expect(leaveStage({ name: 'stage', profileId: 'a', completed: true })).toEqual({ name: 'home', profileId: 'a' });
});
