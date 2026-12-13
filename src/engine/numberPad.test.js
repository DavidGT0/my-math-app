import { test, expect, describe } from 'vitest';
import { applyKey, MAX_DIGITS, handlePhysicalKey } from './numberPad';

test('MAX_DIGITS is 5', () => expect(MAX_DIGITS).toBe(5));
test('appends digits', () => expect(applyKey('1', '2')).toBe('12'));
test('no leading zero', () => {
  expect(applyKey('0', '5')).toBe('5');
  expect(applyKey('', '0')).toBe('0');
});
test('stops at MAX_DIGITS', () => expect(applyKey('12345', '6')).toBe('12345'));
test('del removes last digit and is safe on empty', () => {
  expect(applyKey('12', 'del')).toBe('1');
  expect(applyKey('', 'del')).toBe('');
});

describe('handlePhysicalKey', () => {
  const fakeEvent = (key) => ({ key, prevented: false, preventDefault() { this.prevented = true; } });

  test('maps digits, Backspace and Enter, and blocks the browser default', () => {
    for (const [key, pad] of [['7', '7'], ['Backspace', 'del'], ['Enter', 'ok']]) {
      const e = fakeEvent(key);
      const pressed = [];
      expect(handlePhysicalKey(e, (k) => pressed.push(k))).toBe(true);
      expect(pressed).toEqual([pad]);
      expect(e.prevented).toBe(true);
    }
  });

  test('ignores other keys and leaves their default alone', () => {
    const e = fakeEvent('a');
    const pressed = [];
    expect(handlePhysicalKey(e, (k) => pressed.push(k))).toBe(false);
    expect(pressed).toEqual([]);
    expect(e.prevented).toBe(false);
  });
});
