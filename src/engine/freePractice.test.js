import { test, expect } from 'vitest';
import { generateExercise, correctAnswer, isCorrect, RANGES, OPERATORS, ROUND_SECONDS } from './freePractice';

test('constants', () => {
  expect(OPERATORS).toEqual(['+', '-', '×', '÷']);
  expect(RANGES).toEqual([10, 100, 1000]);
  expect(ROUND_SECONDS).toBe(30);
});

test('generateExercise never gives a negative subtraction result', () => {
  for (let i = 0; i < 500; i++) for (const max of RANGES) {
    const { n1, n2 } = generateExercise(max, '-');
    expect(n1 - n2).toBeGreaterThanOrEqual(0);
  }
});

test('division always divides evenly', () => {
  for (let i = 0; i < 500; i++) for (const max of RANGES) {
    const { n1, n2 } = generateExercise(max, '÷');
    expect(n2).toBeGreaterThanOrEqual(1);
    expect(n1 % n2).toBe(0);
  }
});

test('correctAnswer', () => {
  expect(correctAnswer(7, 5, '+')).toBe(12);
  expect(correctAnswer(7, 5, '-')).toBe(2);
  expect(correctAnswer(7, 5, '×')).toBe(35);
  expect(correctAnswer(20, 4, '÷')).toBe(5);
});

test('isCorrect parses the typed string', () => {
  expect(isCorrect(7, 5, '+', '12')).toBe(true);
  expect(isCorrect(7, 5, '+', '13')).toBe(false);
  expect(isCorrect(7, 5, '+', '')).toBe(false);
});
