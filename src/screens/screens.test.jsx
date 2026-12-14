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

const textOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('story text names the character', async () => {
  const { storyText } = await import('./storyText');
  const plus = storyText({ kind: 'story', op: '+', a: 3, b: 4, template: 0, object: 'fish' }, 'dino');
  expect(plus).toContain('לדינוזאור');
  expect(plus).toContain('3');
  expect(plus).toContain('4');
  expect(plus).toContain('דגים');
  expect(plus).not.toMatch(/[{}]/);
  const div = storyText({ kind: 'story', op: '÷', a: 12, b: 3, template: 0, object: 'apple' }, 'dino');
  expect(div).toContain('הדינוזאור');
});

test('missing-number puzzle shows the equation in order', async () => {
  const { default: PuzzleCard } = await import('./PuzzleCard');
  const html = renderToStaticMarkup(<PuzzleCard question={{ kind: 'missing', op: '+', a: 7, b: 5, result: 12, hide: 'a', answer: 7 }} slot="?" characterId="cat" />);
  expect(html).toContain('dir="ltr"');
  expect(textOf(html)).toContain('? + 5 = 12');
  expect(html).toContain('איזה מספר חסר');
});

test('sequence puzzle shows four terms and the slot', async () => {
  const { default: PuzzleCard } = await import('./PuzzleCard');
  const html = renderToStaticMarkup(<PuzzleCard question={{ kind: 'sequence', terms: [3, 6, 9, 12], step: 3, answer: 15 }} slot="?" characterId="cat" />);
  expect(textOf(html)).toContain('3 6 9 12 ?');
  expect(html.match(/class="seq-chip/g)).toHaveLength(5);
});

test('story pictures only for small numbers', async () => {
  const { default: PuzzleCard } = await import('./PuzzleCard');
  const story = (op, a, b) => renderToStaticMarkup(
    <PuzzleCard question={{ kind: 'story', op, a, b, answer: op === '+' ? a + b : a - b, template: 0, object: 'ball' }} slot="?" characterId="owl" />,
  );
  expect(story('+', 3, 4).match(/class="story-object/g)).toHaveLength(7);
  expect(story('+', 12, 4)).not.toContain('story-object');
  const minus = story('-', 7, 2);
  expect(minus.match(/class="story-object/g)).toHaveLength(7);
  expect(minus.match(/class="story-object faded/g)).toHaveLength(2);
  expect(story('+', 3, 4)).toContain('לינשוף');
});

test('home shows the duel button only when a duel is possible', () => {
  const p = profile('a', 'א');
  expect(renderToStaticMarkup(<Home profile={p} canDuel onDuel={noop} />)).toContain('דו-קרב');
  expect(renderToStaticMarkup(<Home profile={p} canDuel={false} onDuel={noop} />)).not.toContain('דו-קרב');
});

test('home shows the trophy counter once there are trophies', () => {
  expect(renderToStaticMarkup(<Home profile={{ ...profile('a', 'א'), trophies: 3 }} />)).toContain('🏆 3');
  expect(renderToStaticMarkup(<Home profile={{ ...profile('a', 'א'), trophies: 0 }} />)).not.toContain('🏆');
});

test('duel setup lists the other players', async () => {
  const { default: DuelSetup } = await import('./DuelSetup');
  const html = renderToStaticMarkup(
    <DuelSetup profile={profile('a', 'א')} others={[profile('b', 'בבב'), profile('c', 'גגג')]} onPick={noop} onBack={noop} />,
  );
  expect(html).toContain('בבב');
  expect(html).toContain('גגג');
  expect(html).toContain('עם מי נשחק?');
});

test('the duel splits the screen: top half turned, 4 tiles and 10 dots each', async () => {
  const { default: Duel } = await import('./Duel');
  const { createBrain } = await import('../engine/brain');
  const players = [{ ...profile('a', 'אאא'), brain: createBrain(1) }, { ...profile('b', 'בבב'), brain: createBrain(4) }];
  const html = renderToStaticMarkup(<Duel players={players} onWin={noop} onAgain={noop} onExit={noop} />);
  expect(html.match(/class="duel-half top"/g)).toHaveLength(1);
  expect(html.match(/class="duel-half bottom"/g)).toHaveLength(1);
  expect(html.match(/class="choice-tile /g)).toHaveLength(8);
  expect(html.match(/class="duel-dot/g)).toHaveLength(20);
  expect(html).toContain('אאא');
  expect(html).toContain('בבב');
  // the top half belongs to the second player
  expect(html.indexOf('בבב')).toBeLessThan(html.indexOf('אאא'));
});

test('the duel result buttons stay locked until ready, so the winning tap cannot press them', async () => {
  const { default: DuelResult } = await import('./DuelResult');
  const winner = profile('a', 'אאא');
  const locked = renderToStaticMarkup(<DuelResult winner={winner} ready={false} onAgain={noop} onExit={noop} />);
  expect(locked).toContain('הגביע של אאא');
  expect(locked.match(/<button[^>]*disabled/g)).toHaveLength(2);
  const open = renderToStaticMarkup(<DuelResult winner={winner} ready onAgain={noop} onExit={noop} />);
  expect(open).not.toContain('disabled');
});

test('hopStart: only from the stage just before the current one', async () => {
  const { hopStart } = await import('./pathHop');
  expect(hopStart(4, 5)).toBe(4);
  expect(hopStart(3, 5)).toBeNull();
  expect(hopStart(5, 5)).toBeNull();
  expect(hopStart(undefined, 5)).toBeNull();
});

test('the character hops on the path only right after finishing the current stage', async () => {
  const { default: WorldPath } = await import('./WorldPath');
  const p = journeyProfile([3, 2, 3, 1, 2]);
  const hop = renderToStaticMarkup(<WorldPath profile={p} worldId="forest" hopFrom={4} onPlay={noop} onBack={noop} />);
  expect(hop).toContain('path-hero arriving');
  expect(hop).toContain('--from-bottom:530px');
  expect(hop).toContain('--from-left:50%');
  const replay = renderToStaticMarkup(<WorldPath profile={p} worldId="forest" hopFrom={2} onPlay={noop} onBack={noop} />);
  expect(replay).not.toContain('arriving');
});

test('long duel exercises get a smaller size, like in a stage', async () => {
  const { default: Duel } = await import('./Duel');
  const { exerciseSize } = await import('../engine/stage');
  const big = { mastery: { ops10000: 0 }, mistakes: [] };
  const players = [{ ...profile('a', 'א'), brain: big }, { ...profile('b', 'ב'), brain: big }];
  let longOnes = 0;
  for (let i = 0; i < 20; i++) {
    const html = renderToStaticMarkup(<Duel players={players} onWin={noop} onAgain={noop} onExit={noop} />);
    for (const [, cls, a, op, b] of html.matchAll(/class="exercise-display duel-card ?([a-z]*)"[^>]*>(\d+) (\S) (\d+) =/g)) {
      const answer = { '+': +a + +b, '-': a - b, '×': a * b, '÷': a / b }[op];
      const expected = exerciseSize({ a: +a, b: +b, answer });
      expect(cls).toBe(expected);
      if (expected) longOnes++;
    }
  }
  expect(longOnes).toBeGreaterThan(0);
});

test('the path reads out each stage and its stars; chests are only decoration', async () => {
  const { default: WorldPath } = await import('./WorldPath');
  const html = renderToStaticMarkup(<WorldPath profile={journeyProfile([3, 2])} worldId="forest" onPlay={noop} onBack={noop} />);
  expect(html).toContain('aria-label="שלב 1, ⭐ 3"');
  expect(html).toContain('aria-label="שלב 3"');
  expect(html).toMatch(/<div[^>]*role="img"[^>]*aria-label="שלב 4, נעול"/);
  expect(html.match(/<div[^>]*aria-hidden="true"[^>]*class="chest/g)).toHaveLength(6);
  expect(html).toMatch(/<span[^>]*class="star-counter"[^>]*role="img"[^>]*aria-label="כוכבים: 5"/);
});

test('home counters are read out with their numbers', () => {
  const p = { ...profile('a', 'א'), stars: { balance: 12, total: 20 }, trophies: 2 };
  const html = renderToStaticMarkup(<Home profile={p} onJourney={noop} onFreePractice={noop} onSwitchPlayer={noop} />);
  expect(html).toMatch(/role="img"[^>]*aria-label="כוכבים: 12"/);
  expect(html).toMatch(/role="img"[^>]*aria-label="גביעים: 2"/);
});

test('world picker and chest copy use the real numbers', async () => {
  const { JOURNEY_COPY } = await import('../copy');
  expect(JOURNEY_COPY.stagesDone).not.toContain('30');
  expect(JOURNEY_COPY.chest).not.toContain('5');
});

test('closet tiles say what state each item is in', async () => {
  const { default: Closet } = await import('./Closet');
  const p = { ...profile('a', 'א'), stars: { balance: 12, total: 40 }, closet: { owned: ['cap', 'flower'], worn: { head: 'cap', face: null, neck: null } } };
  const html = renderToStaticMarkup(<Closet profile={p} onBuy={noop} onWear={noop} onBack={noop} />);
  expect(html).toContain('aria-label="כובע מצחייה, עלינו עכשיו"');
  expect(html).toContain('aria-label="פרח, שלנו"');
  expect(html).toContain('aria-label="כתר, 60 ⭐"');
  expect(html).toContain('aria-label="זר עלים, נעול"');
});

test('a special item that is not unlocked never shows as worn', async () => {
  const { default: Closet } = await import('./Closet');
  const p = { ...profile('a', 'א'), closet: { owned: [], worn: { head: 'leafCrown', face: null, neck: null } } };
  const html = renderToStaticMarkup(<Closet profile={p} onBuy={noop} onWear={noop} onBack={noop} />);
  const tile = html.match(/<button[^>]*class="item-tile[^"]*"[^>]*aria-label="זר עלים[^"]*"/)[0];
  expect(tile).not.toContain('worn');
});

test('the timer switch is a real switch button that says whether it is on', async () => {
  const { default: FreePractice } = await import('./FreePractice');
  const html = renderToStaticMarkup(<FreePractice profile={{ ...profile('a', 'א'), freePracticeBest: 0 }} onRoundEnd={noop} onExit={noop} />);
  expect(html).toMatch(/<button[^>]*role="switch"[^>]*aria-checked="true"[^>]*aria-label="טיימר"/);
});
