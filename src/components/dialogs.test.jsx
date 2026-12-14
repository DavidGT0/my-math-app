// @vitest-environment jsdom
import { test, expect, vi, afterEach } from 'vitest';
import ConfirmDialog from './ConfirmDialog';
import ProfileForm from '../screens/ProfileForm';
import { closeTopDialog } from './backHandlers';
import { mount, click, typeInto, byText, act } from '../test/dom';
import { NAME_MAX_LENGTH } from '../engine/state';

afterEach(() => { document.body.innerHTML = ''; });

test('the back button closes an open dialog instead of leaving the screen', () => {
  const onCancel = vi.fn();
  const view = mount(<ConfirmDialog text="?" confirmLabel="כן" onConfirm={() => {}} onCancel={onCancel} />);
  let closed;
  act(() => { closed = closeTopDialog(); });
  expect(closed).toBe(true);
  expect(onCancel).toHaveBeenCalledTimes(1);
  view.unmount();
  expect(closeTopDialog()).toBe(false);
});

test('back with the delete question open keeps the edit form', () => {
  const initial = { name: 'א', grade: 2, character: 'cat' };
  const view = mount(<ProfileForm mode="edit" initial={initial} onSubmit={() => null} onDelete={() => {}} onCancel={() => {}} />);
  click(byText(view.container, 'button', 'מחיקה'));
  expect(view.container.querySelector('[role=dialog]')).not.toBeNull();
  act(() => { closeTopDialog(); });
  expect(view.container.querySelector('[role=dialog]')).toBeNull();
  expect(view.container.querySelector('form.profile-form')).not.toBeNull();
  view.unmount();
});

test('the name field counts an emoji as one letter', () => {
  const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}';
  const view = mount(<ProfileForm mode="create" onSubmit={() => null} />);
  const field = view.container.querySelector('input');
  expect(field.maxLength).toBe(-1);
  typeInto(field, family.repeat(NAME_MAX_LENGTH + 1));
  expect(field.value).toBe(family.repeat(NAME_MAX_LENGTH));
  view.unmount();
});

test('typing into the middle of a full name keeps the name as it was', () => {
  const view = mount(<ProfileForm mode="create" onSubmit={() => null} />);
  const field = view.container.querySelector('input');
  const full = 'א'.repeat(NAME_MAX_LENGTH);
  typeInto(field, full);
  typeInto(field, `אאב${'א'.repeat(NAME_MAX_LENGTH - 2)}`);
  expect(field.value).toBe(full);
  view.unmount();
});

test('a long pasted name into an empty field is cut to the limit', () => {
  const view = mount(<ProfileForm mode="create" onSubmit={() => null} />);
  const field = view.container.querySelector('input');
  typeInto(field, 'ב'.repeat(NAME_MAX_LENGTH + 5));
  expect(field.value).toBe('ב'.repeat(NAME_MAX_LENGTH));
  view.unmount();
});
