// @vitest-environment jsdom
import { test, expect, vi, afterEach } from 'vitest';
import ChoiceTiles from './ChoiceTiles';
import { mount, click, pointerDown, byText } from '../test/dom';

afterEach(() => { document.body.innerHTML = ''; });

test('with onPointerPick a touch answers once, even with the click that follows it', () => {
  const pick = vi.fn();
  const { container } = mount(<ChoiceTiles choices={[1, 2, 3, 4]} onPointerPick={pick} />);
  const tile = byText(container, '.choice-tile', '3');
  pointerDown(tile);
  click(tile, 1);
  expect(pick).toHaveBeenCalledTimes(1);
  expect(pick).toHaveBeenCalledWith(3);
});

test('a keyboard click (detail 0) still answers', () => {
  const pick = vi.fn();
  const { container } = mount(<ChoiceTiles choices={[1, 2, 3, 4]} onPointerPick={pick} />);
  click(byText(container, '.choice-tile', '2'), 0);
  expect(pick).toHaveBeenCalledWith(2);
});

test('a right or middle mouse button does not answer', () => {
  const pick = vi.fn();
  const { container } = mount(<ChoiceTiles choices={[1, 2, 3, 4]} onPointerPick={pick} />);
  pointerDown(byText(container, '.choice-tile', '1'), 2);
  pointerDown(byText(container, '.choice-tile', '1'), 1);
  expect(pick).not.toHaveBeenCalled();
});

test('without onPointerPick a plain click answers', () => {
  const pick = vi.fn();
  const { container } = mount(<ChoiceTiles choices={[1, null, 3, 4]} onPick={pick} />);
  click(byText(container, '.choice-tile', '4'));
  expect(pick).toHaveBeenCalledWith(4);
  expect(container.querySelectorAll('.choice-slot-empty')).toHaveLength(1);
});
