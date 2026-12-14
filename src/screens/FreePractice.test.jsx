// @vitest-environment jsdom
import { test, expect, afterEach } from 'vitest';
import FreePractice from './FreePractice';
import { mount, click, act } from '../test/dom';
import { createCloset } from '../engine/closet';

afterEach(() => { document.body.innerHTML = ''; });

const profile = { id: 'p', name: 'א', character: 'cat', freePracticeBest: 0, stars: { balance: 0, total: 0 }, closet: createCloset() };

test('keys typed in one quick burst still check the whole answer', () => {
  const { container } = mount(<FreePractice profile={profile} onRoundEnd={() => {}} onExit={() => {}} />);
  click(container.querySelector('.start-btn-big'));
  const [a, , b] = container.querySelector('.exercise-display').textContent.split('=')[0].trim().split(/\s+/);
  const answer = String(Number(a) + Number(b));
  act(() => {
    for (const key of [...answer, 'Enter']) window.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
  });
  expect(container.querySelector('.stat-bubble').textContent).toContain('1');
  expect(container.querySelector('.bubble').className).toContain('success');
});
