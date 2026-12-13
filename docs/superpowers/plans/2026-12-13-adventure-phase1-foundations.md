# Math Adventure, Phase 1 (Foundations) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the single-screen math game into a multi-profile app: pick or create a player (name, grade, character), see a home screen with that player's character, and play the existing free-practice game in the new sticker style with a custom number pad and a best score per player.

**Architecture:** All rules live in pure modules under `src/engine/` (no React) and are unit-tested with Vitest. `App.jsx` becomes a small shell: it holds the app state (loaded from and saved to `localStorage`) and the current screen, and it renders one screen component from `src/screens/`. Characters are inline SVG React components in `src/art/`. Navigation is plain `useState` with no router.

**Tech Stack:** React 19, Vite 8, Capacitor 9 (Android), Vitest (new dev dependency), `@capacitor/app` (new, for the Android back button). Component tests use `react-dom/server`'s `renderToStaticMarkup`, so no DOM testing library is needed.

**Spec:** `docs/superpowers/specs/2026-12-13-math-adventure-design.md` (Hebrew). This plan covers build step 1 of section 8 of the spec. Steps 2 to 7 get their own plans.

## Global Constraints

- Offline only: no network requests, no new Android permissions, no external fonts or CDNs.
- No data leaves the device. Everything is stored in `localStorage` under the key `mathAdventure.v1`.
- Hebrew UI, `dir="rtl"`. Exercises and the number pad are laid out `dir="ltr"`.
- **Wording works for boys and girls alike:** the character speaks in the "we" form ("ננסה שוב!", "הצלחנו!"). Buttons use nouns or infinitives ("סיום", "שמירה", "לשחק"). No masculine or feminine imperatives ("נסה", "לחץ", "בוא", "עצור", "אתה"). See spec section 2.
- Sticker style: outline `#2f2f2f`, palette `#ff6b6b` `#4ecdc4` `#ffe66d` `#ffffff` plus the existing greens, hard shadow `Npx Npx 0 #2f2f2f`. Fonts: `Rubik Moonrocks` for titles, `Varela Round` for text (already bundled).
- Touch targets are at least 44px.
- At most 4 profiles. Name: 1 to 12 characters after trimming. Grade: 1 to 6 (shown as א' to ו').
- Existing scripts must keep working: `npm run build`, `npm run deploy`, `npm run build:android`, `npm run android:bundle`, `npm run lint`.
- **Commits:** never add `Co-Authored-By` or any AI attribution line (user rule).
- No new runtime dependencies except `@capacitor/app`.

## Review Focus

1. **Broken or foreign saved data** (invalid JSON, missing fields, unknown character id, wrong types): the app must start with sane defaults, never a white screen. *Test: Task 2, `normalizeState` and `loadState` cases.*
2. **`localStorage` that throws** (blocked storage, quota): the app still runs, using in-memory state for the session. *Test: Task 2, `getStore` fallback and `saveState` swallowing errors.*
3. **Awkward names:** spaces only, more than 12 characters, emoji (counted by code points, so `[...name].length`), or a name already taken (compare trimmed and case-insensitive) must give a clear error, never a broken profile. *Test: Task 2, `validateProfileInput` cases.*
4. **Android hardware back button:** it must go to the previous screen and only exit the app from the profile picker, or from the first-run form when there are no profiles. *Test: Task 4, `backTarget` cases.*
5. **Old best score** (`mathGameBestScore`) that is missing, `"abc"`, or negative must be ignored. A valid one moves to the first profile created, then the old key is deleted. *Test: Task 2, legacy migration cases.*

---

## File Structure

| File | Responsibility |
|---|---|
| `src/engine/freePractice.js` | Exercise generation (moved from `src/utils/mathUtils.js`), answer checking, constants |
| `src/engine/numberPad.js` | Pure key handling for the custom number pad |
| `src/engine/state.js` | App-state shape, normalization, profile CRUD and validation, free-practice best score |
| `src/engine/storage.js` | `localStorage` access with fallback, load/save, legacy migration |
| `src/engine/navigation.js` | Screen names and the Android back-button rule |
| `src/copy.js` | All user-facing text of the new screens, in one place, so it can be checked for gendered wording |
| `src/art/Character.jsx` | The 4 sticker-style characters as SVG, plus `CHARACTERS` metadata |
| `src/components/NumberPad.jsx` | Number-pad UI (12 keys) |
| `src/components/ConfirmDialog.jsx` | Sticker-style yes/no dialog (no `window.confirm`) |
| `src/screens/ProfilePicker.jsx` | "מי משחק?" grid of profiles plus ➕ |
| `src/screens/ProfileForm.jsx` | Create and edit a profile (name, grade, character), delete in edit mode |
| `src/screens/Home.jsx` | The player's character, name, and buttons |
| `src/screens/FreePractice.jsx` | Today's game, restyled, with the number pad and character |
| `src/screens/screens.css` | Styles for the new screens and components (`App.css` keeps global and frame styles) |
| `src/App.jsx` | Shell: state, persistence, screen switching, back button |
| Tests | `src/engine/*.test.js`, `src/copy.test.js`, `src/art/Character.test.jsx`, `src/screens/screens.test.jsx` |

Delete: `src/utils/mathUtils.js` (moved), and the unused `src/components/{Exercise,Header,InputArea,ScoreBoard,Settings}.jsx` (`App.jsx` does not import them today).

---

### Task 0: Save the existing uncommitted work and branch

The working tree holds uncommitted Android/Capacitor setup, store assets, privacy page, and the spec. Commit them on `main` as their own commit before feature work starts, so phase 1 diffs stay clean. **Only with the user's approval.**

- [ ] **Step 1:** Add `.playwright-mcp/` to `.gitignore` (screenshots from browser checks).
- [ ] **Step 2:** Run `git status --short` and confirm that no `*.jks`, `keystore.properties` or `local.properties` file is listed.
- [ ] **Step 3: Commit**
```bash
git add -A
git commit -m "Add Android app (Capacitor), offline fonts, icons, privacy page, store assets and adventure design spec"
```
- [ ] **Step 4:** `git checkout -b feature/adventure-phase1`

---

### Task 1: Vitest, free-practice engine, number-pad logic, cleanup

**Files:**
- Create: `src/engine/freePractice.js`, `src/engine/freePractice.test.js`, `src/engine/numberPad.js`, `src/engine/numberPad.test.js`
- Modify: `package.json` (add `vitest` dev dependency and the script `"test": "vitest run"`), `src/App.jsx` (import from the new path only)
- Delete: `src/utils/mathUtils.js`, `src/components/Exercise.jsx`, `Header.jsx`, `InputArea.jsx`, `ScoreBoard.jsx`, `Settings.jsx`

**Interfaces:**
- Produces:
  - `freePractice.js`: `OPERATORS = ['+', '-', '×', '÷']`, `RANGES = [10, 100, 1000]`, `ROUND_SECONDS = 30`, `generateExercise(max: number, op: string) → {n1: number, n2: number}` (same behavior as today), `correctAnswer(n1, n2, op) → number`, `isCorrect(n1, n2, op, input: string) → boolean`
  - `numberPad.js`: `MAX_DIGITS = 5`, `applyKey(value: string, key: '0'…'9' | 'del') → string`

- [ ] **Step 1:** `npm install -D vitest` and add the `test` script.
- [ ] **Step 2: Write the failing tests**
```js
// freePractice.test.js
test('generateExercise never gives a negative subtraction result', () => {
  for (let i = 0; i < 500; i++) for (const max of RANGES) {
    const { n1, n2 } = generateExercise(max, '-'); expect(n1 - n2).toBeGreaterThanOrEqual(0);
  }
});
test('division always divides evenly', () => { /* 500 runs × RANGES: n1 % n2 === 0 and n2 >= 1 */ });
test('correctAnswer', () => {
  expect(correctAnswer(7, 5, '+')).toBe(12); expect(correctAnswer(7, 5, '-')).toBe(2);
  expect(correctAnswer(7, 5, '×')).toBe(35); expect(correctAnswer(20, 4, '÷')).toBe(5);
});
test('isCorrect parses the typed string', () => {
  expect(isCorrect(7, 5, '+', '12')).toBe(true); expect(isCorrect(7, 5, '+', '13')).toBe(false);
  expect(isCorrect(7, 5, '+', '')).toBe(false);
});
// numberPad.test.js
test('appends digits', () => expect(applyKey('1', '2')).toBe('12'));
test('no leading zero', () => { expect(applyKey('0', '5')).toBe('5'); expect(applyKey('', '0')).toBe('0'); });
test('stops at MAX_DIGITS', () => expect(applyKey('12345', '6')).toBe('12345'));
test('del removes last digit and is safe on empty', () => { expect(applyKey('12', 'del')).toBe('1'); expect(applyKey('', 'del')).toBe(''); });
```
- [ ] **Step 2b:** Run `npm test`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Implement both modules. `generateExercise` is moved verbatim from `src/utils/mathUtils.js` (remove the BOM). Point `App.jsx`'s import at `./engine/freePractice`. Delete the old files.
- [ ] **Step 4:** `npm test` passes. `npm run lint` is clean. `npm run build` succeeds.
- [ ] **Step 5:** Commit: `git commit -m "Move exercise logic to engine, add number-pad logic and Vitest, remove unused components"`

---

### Task 2: App state, profiles and storage

**Files:**
- Create: `src/engine/state.js`, `src/engine/state.test.js`, `src/engine/storage.js`, `src/engine/storage.test.js`

**Interfaces:**
- Produces:
  - Types (JSDoc):
    - `Profile = { id: string, name: string, grade: 1..6, character: 'cat'|'dino'|'robot'|'owl', createdAt: number, freePracticeBest: number }`
    - `AppState = { version: 1, profiles: Profile[], pendingLegacyBest: number|null }`
  - `state.js`: `MAX_PROFILES = 4`, `NAME_MAX_LENGTH = 12`, `GRADES = [1,2,3,4,5,6]`, `CHARACTER_IDS = ['cat','dino','robot','owl']`
    - `createInitialState() → AppState`
    - `normalizeState(raw: unknown) → AppState`: returns the initial state for non-objects. Drops profiles without a string `id`. Fills missing or invalid fields with defaults (`grade` 1, `character` `'cat'`, `freePracticeBest` 0, `name` `'🙂'`). Keeps at most `MAX_PROFILES`. Keeps unknown extra fields on profiles, so later phases can add fields.
    - `validateProfileInput(state, input: {name, grade, character}, editingId?: string) → {ok: true, value} | {ok: false, error}`. `error` is one of `'name-empty' | 'name-too-long' | 'name-taken' | 'bad-grade' | 'bad-character' | 'too-many-profiles'`. `value.name` is trimmed. `too-many-profiles` applies only when `editingId` is undefined.
    - `addProfile(state, input, makeId?: () => string, now?: () => number) → {ok: true, state, profileId} | {ok: false, error}`. When `state.pendingLegacyBest` is a number, the new profile gets it as `freePracticeBest`, and `pendingLegacyBest` becomes `null`.
    - `updateProfile(state, id, input) → {ok: true, state} | {ok: false, error}` (updates name, grade and character only)
    - `deleteProfile(state, id) → AppState`
    - `getProfile(state, id) → Profile | undefined`
    - `recordFreePracticeRound(state, id, {score: number, timed: boolean}) → AppState`: raises `freePracticeBest` only when `timed && score > best`, otherwise returns the same object.
  - `storage.js`: `STORAGE_KEY = 'mathAdventure.v1'`, `LEGACY_BEST_KEY = 'mathGameBestScore'`
    - `Store = { getItem(k): string|null, setItem(k, v): void, removeItem(k): void }`
    - `createMemoryStore() → Store`
    - `getStore() → Store`: returns `window.localStorage` if a test write and remove succeed, otherwise `createMemoryStore()`.
    - `loadState(store) → AppState`: reads and `normalizeState`s `STORAGE_KEY`. If that key is absent and `LEGACY_BEST_KEY` holds a non-negative integer string, sets `pendingLegacyBest`, saves, and removes the legacy key. Any parse error falls back to the initial state.
    - `saveState(store, state) → void`: never throws.
- All `state.js` functions are pure: they return new objects and never mutate their input.

- [ ] **Step 1: Write the failing tests** (`state.test.js`), using `const ids = ['a','b','c','d','e']`, a `makeId` that shifts from that list, and `now = () => 1000`:
  - `addProfile` adds a trimmed profile: `'  נועה '` gives `name === 'נועה'`, `freePracticeBest === 0`.
  - The 5th `addProfile` gives `{ok: false, error: 'too-many-profiles'}`.
  - `validateProfileInput` errors: `''` and `'   '` give `name-empty`. `'א'.repeat(13)` gives `name-too-long`. `'😀'.repeat(12)` is ok. The same name in different case or with spaces (`'Dan'` vs `' dan '`) gives `name-taken`, but editing that same profile with its own name is ok. Grade `0` or `7` gives `bad-grade`. Character `'unicorn'` gives `bad-character`.
  - `pendingLegacyBest: 17` moves to the first added profile only. The second profile gets 0, and the state then has `pendingLegacyBest === null`.
  - `updateProfile` changes the name and keeps `freePracticeBest` and `createdAt`.
  - `deleteProfile` removes only that id.
  - `recordFreePracticeRound`: best 5, timed score 7, gives 7. Timed 3 keeps 5. Untimed 9 keeps 5.
  - `normalizeState`: `null`, `'x'`, `42` and `{profiles: 'no'}` each give `createInitialState()`. A profile `{id: 'p', character: 'unicorn', grade: 'x'}` becomes `character 'cat'`, `grade 1`, `freePracticeBest 0`, and keeps `id 'p'`. A profile with `{extra: 1}` keeps `extra`. Six profiles become 4.
- [ ] **Step 2: Write the failing tests** (`storage.test.js`), using `createMemoryStore()`:
  - Empty store: `loadState` deep-equals `createInitialState()`.
  - A store with `STORAGE_KEY = '{bad json'` gives the initial state, with no throw.
  - Legacy `'23'` gives `pendingLegacyBest === 23`, `LEGACY_BEST_KEY` is removed, and `STORAGE_KEY` is now set. Legacy `'abc'`, `'-4'` and missing give `pendingLegacyBest === null`.
  - When `STORAGE_KEY` exists, the legacy key is ignored and left alone.
  - `saveState` then `loadState` round-trips.
  - `saveState` with a store whose `setItem` throws does not throw.
- [ ] **Step 3:** `npm test`. Expected: FAIL.
- [ ] **Step 4:** Implement `state.js` and `storage.js` to the interfaces above. Default `makeId`: `Date.now().toString(36) + Math.random().toString(36).slice(2, 8)`.
- [ ] **Step 5:** `npm test` passes. `npm run lint` is clean.
- [ ] **Step 6:** Commit: `git commit -m "Add app state, profiles and local storage with legacy best-score migration"`

---

### Task 3: Characters

**Files:**
- Create: `src/art/Character.jsx`, `src/art/Character.test.jsx`, `src/screens/screens.css` (starts with the `.character` rule)

**Interfaces:**
- Consumes: `CHARACTER_IDS` from `src/engine/state.js`
- Produces: `CHARACTERS: {id, label}[]` = `[{id:'cat',label:'חתול'},{id:'dino',label:'דינוזאור'},{id:'robot',label:'רובוט'},{id:'owl',label:'ינשוף'}]`, and `export default function Character({ id, size = 96 })`. It renders `<svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label} className="character">`. An unknown `id` renders the cat.

- [ ] **Step 1: Write the failing test:** for each id in `CHARACTER_IDS`, `renderToStaticMarkup(<Character id={id} />)` contains `<svg` and its Hebrew `aria-label`. `CHARACTERS.map(c => c.id)` deep-equals `CHARACTER_IDS`. `id="nope"` renders with `aria-label="חתול"`.
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Draw the characters. Cat, dino and robot copy the approved sketches: the `b-cat`, `b-dino` and `b-robot` symbols in `.superpowers/brainstorm/1295-1797190751/content/character-style.html` (local, not in Git). Copy their paths into JSX, convert `stroke-width` to `strokeWidth` and so on. Draw the **owl** in the same style: purple body (`#b39ddb`), big round white eyes with dark pupils, small orange beak, two ear tufts, 4px `#2f2f2f` outline. `.character { filter: drop-shadow(4px 4px 0 #2f2f2f); }`
- [ ] **Step 4:** `npm test` passes. Manual check: run `npm run dev`, render all 4 next to each other temporarily (or wait for Task 4's form), and confirm the owl matches the others.
- [ ] **Step 5:** Commit: `git commit -m "Add sticker-style characters: cat, dino, robot, owl"`

---

### Task 4: App shell, profile picker, profile form, home, back button

**Files:**
- Create: `src/copy.js`, `src/copy.test.js`, `src/engine/navigation.js`, `src/engine/navigation.test.js`, `src/components/ConfirmDialog.jsx`, `src/screens/ProfilePicker.jsx`, `src/screens/ProfileForm.jsx`, `src/screens/Home.jsx`, `src/screens/screens.test.jsx`
- Modify: `src/App.jsx` (rewrite as the shell, and move today's game body out to Task 5's `FreePractice.jsx`; until Task 5 lands, the home button can lead to a stub), `src/screens/screens.css`, `package.json` (`npm install @capacitor/app`, then `npx cap sync android`)

**Interfaces:**
- Consumes: everything from `state.js`, `storage.js`, and `Character`/`CHARACTERS`
- Produces:
  - `navigation.js`: `Screen = {name: 'picker'} | {name: 'profile-form', editingId?: string} | {name: 'home', profileId} | {name: 'free-practice', profileId}`. `initialScreen(profileCount) → Screen` (0 profiles gives `{name: 'profile-form'}`, otherwise `{name: 'picker'}`). `backTarget(screen, profileCount) → Screen | null` (null means exit the app).
  - `ConfirmDialog({ text, confirmLabel, cancelLabel = 'ביטול', onConfirm, onCancel })`
  - `ProfilePicker({ profiles, onPick(id), onAdd(), onEdit(id) })`. Title "מי משחק?". Each card shows the character and name, and a small ✏️ button calls `onEdit`. The ➕ card is shown only when `profiles.length < MAX_PROFILES`.
  - `ProfileForm({ mode: 'create'|'edit', initial?: {name, grade, character}, onSubmit(input) → errorCode|null, onDelete?(), onCancel?() })`. Fields: name `<input maxLength={NAME_MAX_LENGTH}>`, grade buttons א' to ו', a 2×2 grid of character tiles. The save button reads "שמירה". In edit mode a "מחיקה 🗑️" button opens `ConfirmDialog` (text from `PROFILE_COPY`). Error copy:
    - `name-empty`: "צריך שם 🙂"
    - `name-too-long`: "עד 12 אותיות"
    - `name-taken`: "השם הזה כבר קיים"
    - (other codes cannot happen from this UI; show "משהו השתבש")
  - `src/copy.js` exports `PROFILE_COPY` (an object of strings) holding every string of the picker, form, dialog and home. Use these exact strings:
    - picker title "מי משחק?"
    - create title "נכיר! 🎈" (with "ברוכים הבאים! 🎈" above it when there are no profiles)
    - edit title "עריכה ✏️"
    - labels "השם:", "כיתה:", "דמות:"
    - buttons "שמירה", "ביטול", "מחיקה 🗑️"
    - delete confirm "למחוק את {name}? כל ההתקדמות תימחק." with confirm label "מחיקה"
    - home switch button "👥 מי משחק?"
    - home practice button "🎯 תרגול חופשי"
    - the error strings above

    Avoid gendered nouns such as "שחקן" or "שחקנית" in titles and buttons.
  - `Home({ profile, onFreePractice(), onSwitchPlayer() })`. Large character (`size` 160), the name, a "🎯 תרגול חופשי" button, and a small "👥 מי משחק?" button at the top that calls `onSwitchPlayer`.

- [ ] **Step 1: Write the failing tests**
  - `navigation.test.js`:
    - `initialScreen(0)` gives `profile-form` and `initialScreen(2)` gives `picker`.
    - `backTarget` of `picker` gives `null`.
    - `profile-form` gives `picker` when profileCount > 0, and `null` when 0.
    - `home` gives `picker`.
    - `free-practice` gives `{name: 'home', profileId}` with the same id.
  - `copy.test.js`: every string value in every export of `src/copy.js` (walk nested objects) fails to match `/(^|[\s"'(])(נסה|לחץ|לחצי|בוא|בואי|עצור|עצרי|אתה|את יכולה|שחקן|שחקנית)(?=$|[\s!?.,])/`. Also check that `PROFILE_COPY` exists. Later tasks and phases add their copy objects to this same file and are covered automatically.
  - `screens.test.jsx` (static markup):
    - `ProfilePicker` with 3 profiles contains the ➕ add card. With 4 it does not.
    - Each name renders.
    - `Home` contains the profile name and "תרגול חופשי".
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `navigation.js`, `ConfirmDialog`, and the three screens.
- [ ] **Step 4:** Implement the `App.jsx` shell:
  - `const [store] = useState(getStore)`, `const [state, setState] = useState(() => loadState(store))`, and `useEffect(() => saveState(store, state), [store, state])`.
  - `const [screen, setScreen] = useState(() => initialScreen(state.profiles.length))`.
  - After `addProfile`, go to `home` for the new profile. After deleting, go to `initialScreen(newCount)`.
  - **Android back:** import `{ App as CapacitorApp } from '@capacitor/app'` (the name `App` is taken by the component). In a `useEffect`, `CapacitorApp.addListener('backButton', …)` computes `backTarget(screen, count)`. `null` calls `CapacitorApp.exitApp()`, otherwise it calls `setScreen`. Remove the listener in cleanup. Guard with `Capacitor.isNativePlatform()` from `@capacitor/core`, so the web build does nothing.
  - Keep the existing `.game-container` frame around every screen.
- [ ] **Step 5:** `npm test` passes, `npm run lint` is clean, `npm run build` succeeds.
- [ ] **Step 6:** Manual check with `npm run dev` (browser at phone width, about 400px):
  - First run shows the form.
  - Create 4 profiles: the ➕ card disappears.
  - Edit a name and see it change.
  - Delete with confirm.
  - Reload the page and everything is still there.
- [ ] **Step 7:** Commit: `git commit -m "Add profiles flow: picker, create/edit/delete form, home screen, Android back button"`

---

### Task 5: Free practice in the new structure

**Files:**
- Create: `src/components/NumberPad.jsx`, `src/screens/FreePractice.jsx`
- Modify: `src/copy.js` (add `FREE_PRACTICE_COPY` with all strings of this screen), `src/App.jsx` (route `free-practice`, and wire `onRoundEnd` to `recordFreePracticeRound`), `src/screens/screens.css`, `src/App.css` (remove rules that are no longer used, such as `.answer-input`), `src/screens/screens.test.jsx`

**Interfaces:**
- Consumes: `generateExercise`, `isCorrect`, `OPERATORS`, `RANGES`, `ROUND_SECONDS` (Task 1); `applyKey` (Task 1); `Character` (Task 3); `recordFreePracticeRound` (Task 2)
- Produces:
  - `NumberPad({ onKey(key: '0'…'9'|'del'|'ok'), disabled = false })`. A `dir="ltr"` 3×4 grid: 1 2 3 / 4 5 6 / 7 8 9 / ⌫ 0 ✓. Keys are at least 56px tall, sticker style. ⌫ is yellow and ✓ is green.
  - `FreePractice({ profile, onRoundEnd({score, timed}), onExit() })`

Behavior: same as today's `App.jsx` (operator, range, timer toggle, 30-second round, score, best shown when the timer is on), with these changes:
- The number pad replaces `<input type="number">`, so the system keyboard never opens. The typed value shows in a big answer slot under the exercise.
- The best score shown is `profile.freePracticeBest`. When a round ends (time is up, or the "סיום 🛑" button), call `onRoundEnd({score, timed: useTimer})`. Leaving mid-round with back or 🏠 discards the round.
- The character (`size` 64) sits in a corner with a speech bubble:
  - "כל הכבוד! 🏆" after a correct answer
  - "ננסה שוב! 💪" after a wrong one
  - "יאללה, נתחיל! 🚀" before the start
- **Copy changes** (gender-neutral):
  - The stop button "עצור משחק 🛑" becomes "סיום 🛑".
  - The wrong-answer message "נסה שוב! 💪" becomes "ננסה שוב! 💪".
  - All other copy stays as it is today.
- A "🏠" button on the setup view calls `onExit`.
- No stars, and the brain is not touched (spec 5.9).

- [ ] **Step 1: Write the failing tests** (`screens.test.jsx`):
  - `NumberPad` markup contains 12 `<button` elements and the digits 0 to 9.
  - `FreePractice` with `profile.freePracticeBest = 7` shows "7" on the setup view.
  - `FREE_PRACTICE_COPY.wrong === 'ננסה שוב! 💪'` and `FREE_PRACTICE_COPY.stop === 'סיום 🛑'`. The gendered-wording scan from Task 4's `copy.test.js` covers the rest automatically.
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `NumberPad` and `FreePractice` (port the logic from the current `App.jsx`), and wire them into the shell.
- [ ] **Step 4:** `npm test` passes, `npm run lint` is clean, `npm run build` succeeds.
- [ ] **Step 5:** Commit: `git commit -m "Move free practice into the new app with number pad, character and per-player best score"`

---

### Task 6: Privacy policy, Android build, phone check

**Files:**
- Modify: `public/privacy.html`

- [ ] **Step 1:** Update the policy in both the Hebrew and English sections.
  - Change "The only data stored is the game's best score" to say that the data stored on the device is the players' first names (or nicknames), grade, chosen character, and game progress. It is kept only on the device and never sent anywhere.
  - Bump "עדכון אחרון" / "Last updated" to the date of the change.
  - Keep the rest.
- [ ] **Step 2:** `npm test` passes, `npm run lint` is clean, `npm run build` succeeds, and `grep -o 'src="[^"]*"' dist/index.html` shows `/my-math-app/assets/...`.
- [ ] **Step 3:** Run `npm run build:android`, then `cd android && ./gradlew assembleDebug`. Expected: BUILD SUCCESSFUL.
- [ ] **Step 4:** Phone check. Install with `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`; Xiaomi asks for confirmation on the phone, so ask the user to tap Install. Then ask the user to check:
  - The first run shows the form, and the system keyboard opens only for the name.
  - Create 2 players.
  - The hardware back button goes from free practice to home, then to the picker, then exits.
  - A timed round updates only that player's best.
  - After killing and reopening the app, everything persists.
  - On a phone that had the old version, the old best appears on the first player created.
- [ ] **Step 5:** Commit: `git commit -m "Update privacy policy for on-device player profiles"`
