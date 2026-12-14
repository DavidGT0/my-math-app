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

test('number pad has 12 keys including every digit', async () => {
  const { default: NumberPad } = await import('../components/NumberPad');
  const html = renderToStaticMarkup(<NumberPad onKey={noop} />);
  expect(html.match(/<button/g)).toHaveLength(12);
  for (let d = 0; d <= 9; d++) expect(html).toContain(`>${d}</button>`);
});

test('free practice shows this player\'s best score', async () => {
  const { default: FreePractice } = await import('./FreePractice');
  const p = { ...profile('a', 'נועה'), freePracticeBest: 7 };
  const html = renderToStaticMarkup(<FreePractice profile={p} onRoundEnd={noop} onExit={noop} />);
  expect(html).toMatch(/⭐\s*(<!-- -->)?\s*7/);
});

test('free practice wording is gender-neutral', async () => {
  const { FREE_PRACTICE_COPY } = await import('../copy');
  expect(FREE_PRACTICE_COPY.wrong).toBe('ננסה שוב! 💪');
  expect(FREE_PRACTICE_COPY.stop).toBe('סיום 🛑');
});

test('home shows the temporary stage button', () => {
  const html = renderToStaticMarkup(<Home profile={profile('a', 'נועה')} onFreePractice={noop} onSwitchPlayer={noop} onStage={noop} />);
  expect(html).toContain('שלב לדוגמה');
});

test('choice tiles show four numbers', async () => {
  const { default: ChoiceTiles } = await import('../components/ChoiceTiles');
  const html = renderToStaticMarkup(<ChoiceTiles choices={[3, 5, 7, 9]} onPick={noop} />);
  expect(html.match(/<button/g)).toHaveLength(4);
  for (const n of [3, 5, 7, 9]) expect(html).toContain(`>${n}<`);
});

test('a new player gets a stage with progress and choice tiles', async () => {
  const { default: Stage } = await import('./Stage');
  const { createBrain } = await import('../engine/brain');
  const html = renderToStaticMarkup(<Stage profile={{ ...profile('a', 'נועה'), brain: createBrain(1) }} onComplete={noop} onExit={noop} />);
  expect(html.match(/class="seg/g)).toHaveLength(8);
  expect(html.match(/class="choice-tile /g)).toHaveLength(4);
  expect(html).not.toContain('pad-key');
});

test('a mastered skill is answered with the number pad', async () => {
  const { default: Stage } = await import('./Stage');
  const html = renderToStaticMarkup(<Stage profile={{ ...profile('a', 'נועה'), brain: { mastery: { add10: 90 }, mistakes: [] } }} onComplete={noop} onExit={noop} />);
  expect(html.match(/<button[^>]*class="pad-key/g)).toHaveLength(12);
  expect(html).not.toContain('choice-tile');
});
