# Math Adventure, Phase 3 (The Journey) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** From Home, a player opens the journey, picks one of three worlds (forest, sea, space; all open), and walks a long scrolling path of 30 stages per world. Each finished stage opens the next, a treasure chest after every 5th stage gives 5 bonus stars, and the stars collected show on Home.

**Architecture:** A new pure module `src/engine/journey.js` owns worlds, per-stage best stars, unlocking, chests and rewards. `state.js` stores `journey` and `stars` on each profile and records a finished stage (brain + journey + stars) in one pure call. Two new screens (`WorldPicker`, `WorldPath`) render it; `Stage` learns where it was opened from so its summary can show the reward. The temporary "⭐ שלב לדוגמה" button is replaced by "🗺️ מסע".

**Tech Stack:** React 19, Vite 8, Vitest, Capacitor 9. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-13-math-adventure-design.md` (Hebrew), build step 3 of section 8, implementing section 5.3 and the journey branch of section 5. Builds on phase 2 (`docs/superpowers/plans/2026-12-14-adventure-phase2-stage-and-brain.md`).

## Global Constraints

- Everything from the phase 1 and phase 2 Global Constraints still holds (offline, nothing leaves the device, Hebrew RTL with exercises `dir="ltr"`, gender-neutral "we" copy in `src/copy.js` checked by `copy.test.js`, sticker style, touch targets ≥ 44px, no AI attribution in commits).
- **3 worlds**, all open from the start: forest 🌳, sea 🌊, space 🚀. They differ only in look (spec 5.3).
- Each world is **one long path scrolled upward**, stage 1 at the bottom (sketch א in `map-layout.html`).
- **30 stages per world.** Progress per world is separate. A stage opens when the one before it is finished, with any number of stars (no failing).
- **A chest after every 5th stage gives 5 bonus stars** (not an item).
- **Replay:** each stage keeps only its best (1-3). A replay pays only the improvement over the best.
- **Questions come only from the brain**, never from the world or the stage number. A replayed stage gets new questions.
- Stars: the profile keeps a spendable `balance` and an all-time `total` (spec 6). Phase 4 spends `balance` and grows the character by `total`.

## Decisions this plan makes (the spec leaves them to the builder)

| Item | Value |
|---|---|
| Journey data | `journey: { forest: number[], sea: number[], space: number[] }`, each the best stars (1-3) of finished stages in order. The array length is how many stages are finished |
| Chest | Not a separate tap: it is paid automatically the first time stage 5, 10, …, 30 is finished, and the summary shows it. On the path it sits between stage 5k and 5k+1, closed 🎁 until paid, then open ✨ |
| End of a world | Finishing stage 30 for the first time shows an extra line on the summary. The special end-of-world item is phase 4 |
| Home star counter | Shows `stars.balance` |
| Back button | stage → its world path; world path → world picker; world picker → home |
| Path layout | Stage `i` (0-based) at `bottom = 60 + i * 90` px, `left` zig-zagging over `[50, 72, 50, 28]%`. The view scrolls to the current stage when opened |
| World looks | forest: background `#b8e994`, trees; sea: `#7ed6df`, fish and seaweed; space: `#30336b`, stars and planets. All CSS/inline SVG |

## Review Focus

1. **Tapping a locked stage, or a stage index from stale UI:** nothing opens, nothing is paid. *Test: Task 1 (`completeStage` beyond the current stage changes nothing), Task 3 (locked stages are not buttons).*
2. **Farming an easy stage:** a replay with the same or fewer stars pays 0, and a chest is never paid twice. *Test: Task 1.*
3. **Profiles saved by phases 1-2 have no `journey` or `stars`, or broken ones:** loading gives empty progress, never a crash. *Test: Task 2.*
4. **Leaving mid-stage or pressing back inside a stage:** no stars, no progress, brain unchanged. *Test: Task 2 (only `recordStage` changes anything; `backTarget` of a stage goes to the path).*
5. **Finishing the last stage (30) and replaying it:** no stage 31 appears, the world shows as complete, and replays still work. *Test: Task 1.*

---

### Task 1: Journey engine

**Files:** Create `src/engine/journey.js`, `src/engine/journey.test.js`

**Interfaces:**
- Produces:
  - `WORLD_IDS = ['forest', 'sea', 'space']`, `STAGES_PER_WORLD = 30`, `CHEST_EVERY = 5`, `CHEST_BONUS = 5`
  - `createJourney() → { forest: [], sea: [], space: [] }`
  - `normalizeJourney(raw) → Journey`: for each world keeps the array only if it is an array; keeps the leading run of integers in 1..3 (stops at the first bad entry); caps at 30. Anything else gives an empty array.
  - `stageStatus(journey, worldId, index) → 'done' | 'current' | 'locked'`: `done` when `index < length`, `current` when `index === length` and `index < 30`, otherwise `locked`.
  - `isWorldComplete(journey, worldId) → boolean` (length is 30)
  - `worldStars(journey, worldId) → number` (sum)
  - `chestsAfter(index) → boolean`: true when `(index + 1) % 5 === 0`
  - `completeStage(journey, worldId, index, stars) → { journey, gained, chestBonus, worldComplete }`:
    - `index` not `done` and not `current` (locked, or out of range): returns the same `journey` object, all rewards 0/false.
    - `current`: appends `stars`; `gained = stars`; `chestBonus = 5` when `chestsAfter(index)`, else 0; `worldComplete` true when the new length is 30.
    - `done`: best becomes `max(old, stars)`; `gained = max(0, stars - old)`; `chestBonus = 0`; `worldComplete = false`.
    - Pure; `stars` is clamped to 1..3.

- [ ] **Step 1: Write the failing tests** in `journey.test.js`:
  - `createJourney()` equals `{ forest: [], sea: [], space: [] }`.
  - On a new journey: stage 0 is `current`, stage 1 is `locked`, in every world.
  - Completing forest stage 0 with 2 stars gives `gained 2`, `chestBonus 0`, forest `[2]`, and sea is still `[]`.
  - Completing forest stage 4 (the 5th) as current gives `chestBonus 5`.
  - Replaying stage 4 with 3 stars over a best of 2 gives `gained 1`, `chestBonus 0`.
  - Replaying with the same or fewer stars gives `gained 0` and keeps the best.
  - Completing a locked stage (index 3 on a journey of length 1) returns the same journey object and `gained 0`.
  - Filling a world to 30: the 30th gives `worldComplete true` and `chestBonus 5`; afterwards index 30 is `locked`, `completeStage(…, 30, 3)` pays nothing, and replaying index 29 still works.
  - `worldStars` sums the array.
  - `normalizeJourney(null)` is empty; `{ forest: [3, 2, 9, 1], sea: 'x' }` gives `forest: [3, 2]`, `sea: []`, `space: []`; an array of 40 threes is capped at 30.
  - Deep-frozen input does not throw.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement `journey.js`.
- [ ] **Step 4:** Run `npm test` (passes) and `npm run lint` (clean).
- [ ] **Step 5:** Commit: `git commit -m "Add journey engine: worlds, stage unlocking, best stars, chests"`

---

### Task 2: Journey and stars on profiles, journey screens in navigation

**Files:** Modify `src/engine/state.js`, `src/engine/state.test.js`, `src/engine/navigation.js`, `src/engine/navigation.test.js`

**Interfaces:**
- Consumes: `createJourney`, `normalizeJourney`, `completeStage` (Task 1); `applyStageResults` (phase 2)
- Produces:
  - `Profile` gains `journey: Journey` and `stars: { balance: number, total: number }`.
  - `addProfile` sets `journey: createJourney()`, `stars: { balance: 0, total: 0 }`.
  - `normalizeState`: `journey: normalizeJourney(p.journey)`; `stars` keeps non-negative integers, otherwise 0, and `total` is raised to at least `balance`.
  - `recordStage(state, profileId, results, place?) → AppState`, where `place = { worldId, index, stars }`:
    - always applies the brain update (as in phase 2);
    - with `place`, also applies `completeStage` and adds `gained + chestBonus` to both `stars.balance` and `stars.total`.
    - Unknown profile id returns the same state.
  - `stageReward(profile, place) → { gained, chestBonus, worldComplete }`: the same numbers `recordStage` will pay, computed from the profile before recording (for the summary screen).
  - `Screen` gains `{ name: 'worlds', profileId }`, `{ name: 'world', profileId, worldId }`, and `stage` gains optional `worldId`, `index`.
  - `backTarget`: `worlds` → home; `world` → worlds; `stage` with `worldId` → `{ name: 'world', profileId, worldId }`; `stage` without → home (as before).

- [ ] **Step 1: Write the failing tests:**
  - A new profile has an empty journey and `stars { balance: 0, total: 0 }`.
  - A phase-2 profile (no `journey`, no `stars`) normalizes to an empty journey and zero stars; `stars: { balance: 7, total: 3 }` normalizes to `{ balance: 7, total: 7 }`; `stars: 'x'` to zeros.
  - `recordStage` with `place { worldId: 'forest', index: 0, stars: 3 }` sets forest `[3]`, stars `{ 3, 3 }`, and updates the brain.
  - `recordStage` on index 4 as current with 2 stars pays `2 + 5`.
  - A replay that does not improve leaves `stars` unchanged but still updates the brain.
  - `stageReward` equals what `recordStage` then pays (compare balances before and after).
  - `recordStage` without `place` changes only the brain (phase-2 behavior kept).
  - `backTarget`: `worlds` → home, `world` → worlds, stage with a `worldId` → that world, stage without → home.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL on the new tests only.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test` (passes) and `npm run lint` (clean).
- [ ] **Step 5:** Commit: `git commit -m "Store journey progress and stars on each profile; add journey screens to navigation"`

---

### Task 3: World picker, world path, stage reward, Home

**Files:**
- Create `src/screens/WorldPicker.jsx`, `src/screens/WorldPath.jsx`, `src/art/WorldDecor.jsx`
- Modify `src/copy.js`, `src/screens/Stage.jsx`, `src/screens/Home.jsx`, `src/App.jsx`, `src/screens/screens.css`, `src/screens/screens.test.jsx`

**Interfaces:**
- Consumes: Task 1 and Task 2 functions; `Stage`, `Character` (earlier phases)
- Produces:
  - `JOURNEY_COPY` in `src/copy.js`:
    - `journey: '🗺️ מסע'`
    - `pickWorld: 'לאן נצא היום?'`
    - `worlds: { forest: '🌳 יער', sea: '🌊 ים', space: '🚀 חלל' }`
    - `stagesDone: '{done} / 30 שלבים'`
    - `backAria: 'חזרה'`
    - `starsAria: 'כוכבים'`
    - `gained: '+{n} ⭐'`
    - `chest: '🎁 מצאנו אוצר! +5 ⭐'`
    - `worldDone: 'סיימנו את כל העולם! 🏆'`
    - `worldDoneBadge: '🏆'`
  - `STAGE_COPY.tempButton` is removed (and the Home button that used it).
  - `Home({ profile, onJourney, onFreePractice, onSwitchPlayer })`: a star counter `⭐ {balance}` in the top bar, the journey button above free practice.
  - `WorldPicker({ profile, onPick(worldId), onBack })`: a title, one big card per world in the world's color with its name, `⭐ worldStars` and `stagesDone`, and 🏆 when complete.
  - `WorldPath({ profile, worldId, onPlay(index), onBack })`:
    - A top bar with a back button, the world name and `⭐ worldStars`.
    - A scrolling area whose inner height fits 30 stages (positions from the Decisions table) plus a chest marker after every 5th stage.
    - Each stage is a circle labeled with its number: `done` (yellow, best stars under it) and `current` (red, larger, the character standing on it) are buttons calling `onPlay(index)`; `locked` is a gray non-button `div` with 🔒.
    - Chest markers: 🎁 before being paid, ✨ after (paid exactly when stage `5k` is done).
    - On open, the current stage (or the last stage when the world is complete) is scrolled into view (`scrollIntoView({ block: 'center' })` in an effect).
    - Decorations from `WorldDecor({ worldId })`, placed behind the path.
  - `Stage({ profile, place?, onComplete(summary), onExit })`:
    - `onComplete` now receives the whole `stageResults(...)` object (`{ results, firstTryCorrectCount, stars }`).
    - With `place`, the summary also shows `gained` (only when > 0), `chest` (when `chestBonus > 0`) and `worldDone` (when `worldComplete`), from `stageReward(profile, { ...place, stars })` computed with the profile as it was when the stage opened.
  - App routes: home → `worlds` → `world` → `stage { worldId, index }`. `onComplete` records with `recordStage(s, id, summary.results, { worldId, index, stars: summary.stars })`; the stage's `onExit` returns to the world path. The stage `key` counter stays.

- [ ] **Step 1: Write the failing tests** in `screens.test.jsx`:
  - `Home` shows `מסע` and `⭐ 12` for a profile with balance 12, and no longer contains `שלב לדוגמה`.
  - `WorldPicker` shows the three world names, and `1 / 30` for a forest journey of `[3]`.
  - `WorldPath` for forest `[3, 2]`: two `stage done` buttons, one `stage current` button, 27 locked `div`s with 🔒 and no locked `<button`, 6 chest markers, and the character rendered once.
  - `WorldPath` for a complete world: 30 done buttons and no current.
  - `Stage` still renders as in phase 2 with and without `place`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Sticker style for circles (4px `#2f2f2f` border, hard shadow), `.stage-node` 48px, `.stage-node.current` 60px; path area `position: relative`; nodes `position: absolute; transform: translate(-50%, 50%)`. The character on the current node uses a small hop animation.
- [ ] **Step 4:** Run `npm test` (passes), `npm run lint` (clean) and `npm run build` (succeeds).
- [ ] **Step 5: Manual check** with `npm run dev` at 390×800:
  - Home → journey → forest: the path opens at stage 1, scrolled to the bottom, the character on stage 1.
  - Finish a stage: the summary shows `+N ⭐`; back on the path stage 2 is current and stage 1 shows its stars.
  - Finish stage 5 (set the journey to four 3s in localStorage first): the summary shows the chest line, Home shows 5 more stars.
  - Replay stage 1 with fewer stars: no `+` line, stars unchanged.
  - Sea and space keep their own progress and look different.
  - Hardware back (simulate through `backTarget`) is covered by tests.
- [ ] **Step 6:** Commit: `git commit -m "Add world picker and scrolling world paths with chests and stage rewards"`

---

### Task 4: Android build

- [ ] **Step 1:** `npm run build:android`, then `cd android && ./gradlew assembleDebug`. Expected: BUILD SUCCESSFUL.
- [ ] **Step 2:** If a phone is connected, `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`; otherwise ledger that the phone check is deferred.
- [ ] **Step 3:** Restore line-ending-only changes the sync makes to `android/*.gradle` files.
