import { test, expect } from 'vitest';
import { applyKey, MAX_DIGITS } from './numberPad';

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
