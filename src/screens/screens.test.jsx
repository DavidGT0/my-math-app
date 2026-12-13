import { test, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ProfilePicker from './ProfilePicker';
import Home from './Home';

const profile = (id, name) => ({ id, name, grade: 2, character: 'cat', createdAt: 0, freePracticeBest: 0 });
const noop = () => {};

test('picker shows the add card with fewer than 4 players', () => {
  const profiles = [profile('a', 'נועה'), profile('b', 'רוני'), profile('c', 'Dan')];
  const html = renderToStaticMarkup(<ProfilePicker profiles={profiles} onPick={noop} onAdd={noop} onEdit={noop} />);
  expect(html).toContain('➕');
  for (const p of profiles) expect(html).toContain(p.name);
});

test('picker hides the add card at 4 players', () => {
  const profiles = ['a', 'b', 'c', 'd'].map((id) => profile(id, `n${id}`));
  const html = renderToStaticMarkup(<ProfilePicker profiles={profiles} onPick={noop} onAdd={noop} onEdit={noop} />);
  expect(html).not.toContain('➕');
});

test('home shows the name and the free practice button', () => {
  const html = renderToStaticMarkup(<Home profile={profile('a', 'נועה')} onFreePractice={noop} onSwitchPlayer={noop} />);
  expect(html).toContain('נועה');
  expect(html).toContain('תרגול חופשי');
});

test('dialog buttons never submit a surrounding form', async () => {
  const { default: ConfirmDialog } = await import('../components/ConfirmDialog');
  const html = renderToStaticMarkup(
    <ConfirmDialog text="t" confirmLabel="כן" onConfirm={noop} onCancel={noop} />,
  );
  const buttons = html.match(/<button[^>]*>/g);
  expect(buttons).toHaveLength(2);
  for (const b of buttons) expect(b).toContain('type="button"');
});
