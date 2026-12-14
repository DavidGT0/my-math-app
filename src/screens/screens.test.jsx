import { test, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ProfilePicker from './ProfilePicker';
import Home from './Home';

const profile = (id, name) => ({
  id, name, grade: 2, character: 'cat', createdAt: 0, freePracticeBest: 0, stars: { balance: 0, total: 0 },
  journey: { forest: [], sea: [], space: [] }, closet: { owned: [], worn: { head: null, face: null, neck: null } },
});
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

test('home shows the journey button and the star counter', () => {
  const p = { ...profile('a', 'נועה'), stars: { balance: 12, total: 20 } };
  const html = renderToStaticMarkup(<Home profile={p} onJourney={noop} onFreePractice={noop} onSwitchPlayer={noop} />);
  expect(html).toContain('מסע');
  expect(html).toContain('⭐ 12');
  expect(html).not.toContain('שלב לדוגמה');
});

const journeyProfile = (forest) => ({ ...profile('a', 'נועה'), journey: { forest, sea: [], space: [] } });

test('world picker shows the three worlds and progress', async () => {
  const { default: WorldPicker } = await import('./WorldPicker');
  const html = renderToStaticMarkup(<WorldPicker profile={journeyProfile([3])} onPick={noop} onBack={noop} />);
  for (const name of ['יער', 'ים', 'חלל']) expect(html).toContain(name);
  expect(html).toContain('1 / 30');
  expect(html.match(/<button[^>]*class="world-card/g)).toHaveLength(3);
});

test('world path: done and current stages are buttons, locked ones are not', async () => {
  const { default: WorldPath } = await import('./WorldPath');
  const html = renderToStaticMarkup(<WorldPath profile={journeyProfile([3, 2])} worldId="forest" onPlay={noop} onBack={noop} />);
  expect(html.match(/<button[^>]*class="stage-node done/g)).toHaveLength(2);
  expect(html.match(/<button[^>]*class="stage-node current/g)).toHaveLength(1);
  expect(html.match(/<div[^>]*class="stage-node locked/g)).toHaveLength(27);
  expect(html).not.toMatch(/<button[^>]*class="stage-node locked/);
  expect(html.match(/class="chest/g)).toHaveLength(6);
  expect(html.match(/class="character"/g)).toHaveLength(1);
});

test('a complete world has no current stage', async () => {
  const { default: WorldPath } = await import('./WorldPath');
  const html = renderToStaticMarkup(<WorldPath profile={journeyProfile(Array(30).fill(2))} worldId="forest" onPlay={noop} onBack={noop} />);
  expect(html.match(/<button[^>]*class="stage-node done/g)).toHaveLength(30);
  expect(html).not.toContain('stage-node current');
});

test('a stage opened from the path renders like before', async () => {
  const { default: Stage } = await import('./Stage');
  const { createBrain } = await import('../engine/brain');
  const p = { ...journeyProfile([]), brain: createBrain(1) };
  const html = renderToStaticMarkup(<Stage profile={p} place={{ worldId: 'forest', index: 0 }} onComplete={noop} onExit={noop} />);
  expect(html.match(/class="seg/g)).toHaveLength(8);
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

test('home has the closet button', () => {
  const html = renderToStaticMarkup(<Home profile={profile('a', 'נועה')} onJourney={noop} onCloset={noop} onFreePractice={noop} onSwitchPlayer={noop} />);
  expect(html).toContain('ארון');
});

test('the closet shows every item with its state', async () => {
  const { default: Closet } = await import('./Closet');
  const p = { ...profile('a', 'נועה'), stars: { balance: 12, total: 40 }, closet: { owned: ['cap'], worn: { head: 'cap', face: null, neck: null } } };
  const html = renderToStaticMarkup(<Closet profile={p} onBuy={noop} onWear={noop} onBack={noop} />);
  const tiles = html.match(/<button[^>]*class="item-tile[^"]*"[^>]*>.*?<\/button>/g);
  expect(tiles).toHaveLength(15);
  expect(tiles.filter((t) => t.includes('👕'))).toHaveLength(1);
  expect(tiles.find((t) => t.includes('item-crown'))).toContain('60');
  expect(tiles.filter((t) => t.includes('🔒'))).toHaveLength(3);
  expect(html).toContain('⭐ 12');
  expect(html.match(/item-cap/g).length).toBeGreaterThanOrEqual(2);
});
