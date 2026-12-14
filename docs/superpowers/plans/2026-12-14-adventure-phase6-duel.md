# Math Adventure, Phase 6 (Duel) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Two players on one phone race head to head: the screen splits in two (the top half turned 180° for the player sitting opposite), each player gets choice questions at their own level, and the first to 10 right answers wins a trophy.

**Architecture:** A pure module `src/engine/duel.js` runs the race: one question per player from that player's brain, scores, the one-second hold after a wrong answer (as data, the screen times it), and the winner. `state.js` stores a trophy count per profile and nothing else (no stars, no brain changes). A setup screen picks the opponent; the `Duel` screen renders two halves with a shared winner overlay.

**Tech Stack:** React 19, Vite 8, Vitest, Capacitor 9. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-13-math-adventure-design.md` (Hebrew), build step 6 of section 8, implementing section 5.8. Builds on phases 2-5.

## Global Constraints

- Everything from earlier phases' Global Constraints still holds (offline, Hebrew RTL with math `dir="ltr"`, gender-neutral "we" copy in `src/copy.js` checked by `copy.test.js`, sticker style, touch targets ≥ 44px, no AI attribution in commits).
- **Needs at least 2 profiles;** the duel entry is hidden otherwise (spec 5.8).
- **Split screen:** the top half is rotated 180°; each player answers in their own half.
- **Each player gets questions at their own level from their own brain, always 4-choice.**
- **First to 10 right answers wins.** A wrong answer never takes a point away; it only holds that player for one second.
- **No stars** for a duel. The winner gets a **trophy**; the profile shows a trophy counter.
- **Duel answers do not change the brain.**
- The winner message must not be gendered: "🏆 הגביע של {name}!" rather than "ניצח/ה".

## Decisions this plan makes (the spec leaves them to the builder)

| Item | Value |
|---|---|
| Who sits where | The player who opened the duel (from their Home) is the bottom half; the opponent they pick is the top half |
| Question source | Regular exercises only (no puzzles: a race should not need reading). 70% from the player's current skill, 30% from a random other unlocked skill when there is one |
| Repeats | A player never gets the same exercise twice in a row |
| Wrong answer | The wrong tile disappears (as in a stage), that half is locked for 1,000 ms, then the same question continues |
| Taps | Tiles answer on `pointerdown` so both players can tap at the same moment |
| End | A winner overlay in both halves (the top copy rotated) with the winner's character and the trophy, and two buttons: "עוד סיבוב" (new race, same players) and "הביתה" |
| Trophy counter | On Home next to the stars, shown only when the count is above 0 |
| Back button | duel or duel setup → the opener's Home; leaving mid-race gives no trophy |

## Review Focus

1. **Both players tap at the same moment, or one player taps twice fast:** each answer is counted once, for the right player, and nobody can score while held. *Test: Task 1 (`duelAnswer` ignores a held player and a finished race).*
2. **Reaching 10:** the race ends exactly once, the trophy goes to that player only, and further taps change nothing. *Test: Task 1 and Task 2.*
3. **A duel never changes stars or brains.** *Test: Task 2 (`recordDuelWin` changes only `trophies`).*
4. **Fewer than 2 profiles, or an opponent deleted:** no duel entry; a stale duel screen falls back safely. *Test: Task 3 (Home without the duel button) and the App's existing missing-profile fallback, extended to the second player.*
5. **Unreadable top half:** the top half must be rotated as a whole (question, tiles and the overlay copy). *Test: Task 3 (the top half carries the rotated class and its own tiles).*

---

### Task 1: Duel engine

**Files:** Create `src/engine/duel.js`, `src/engine/duel.test.js`

**Interfaces:**
- Consumes: `currentSkill` (phase 2), `generateForSkill`, `makeChoices` (phase 2)
- Produces:
  - `DUEL_TARGET = 10`, `WRONG_HOLD_MS = 1000`
  - `duelQuestion(brain, rng?, previous?) → Question` (`{ skill, op, a, b, answer, choices, kind: 'exercise', mode: 'choice' }`), different from `previous` (same `op|a|b`) when possible within 20 tries.
  - `createDuel(brains: [Brain, Brain], rng?) → Duel = { players: [{ score, question, remaining, heldUntil }, …], winner: null | 0 | 1 }` (`remaining` is the not-yet-rejected choices).
  - `duelAnswer(duel, player: 0 | 1, value, now: number, rng?, brains) → { duel, event: 'correct' | 'wrong' | 'win' | 'ignored' }`:
    - `ignored` when the race is over or `now < heldUntil`.
    - correct: `score + 1`; at `DUEL_TARGET` sets `winner` and returns `win`; otherwise a new question from that player's brain.
    - wrong: removes the value from `remaining`, sets `heldUntil = now + WRONG_HOLD_MS`.
    - Pure; the other player is untouched.

- [ ] **Step 1: Write the failing tests:**
  - `createDuel` gives scores 0, no winner, a choice question for each with 4 choices containing the answer; each question's skill is unlocked in that player's brain.
  - Over 200 seeds, a grade-1 brain's questions are all grade-1 skills and a grade-3 brain's are mostly `mulTable`.
  - A correct answer adds 1 to that player only and gives a new question (different `op|a|b`).
  - A wrong answer keeps the score, removes the choice, and holds the player: an answer at `now + 999` is `ignored`, at `now + 1000` counts.
  - Ten correct answers give `win` once with `winner` set; any later answer from either player is `ignored` and changes nothing.
  - The input duel is never mutated (deep-frozen input).
- [ ] **Step 2:** Run `npm test`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test` (passes) and `npm run lint` (clean).
- [ ] **Step 5:** Commit: `git commit -m "Add duel engine: per-player questions, holds after mistakes, first to ten"`

---

### Task 2: Trophies and duel navigation

**Files:** Modify `src/engine/state.js`, `src/engine/state.test.js`, `src/engine/navigation.js`, `src/engine/navigation.test.js`

**Interfaces:**
- Produces:
  - `Profile` gains `trophies: number` (non-negative integer; default 0 in `addProfile` and `normalizeState`).
  - `recordDuelWin(state, profileId) → AppState`: `trophies + 1` for that profile only; unknown id returns the same state.
  - `Screen` gains `{ name: 'duel-setup', profileId }` and `{ name: 'duel', profileId, opponentId }`; `backTarget` of both is `{ name: 'home', profileId }`.

- [ ] **Step 1: Write the failing tests:** new and old profiles have `trophies: 0`; `trophies: -2` or `'x'` normalizes to 0; `recordDuelWin` adds 1 to the winner and leaves stars, brain, journey, closet and the other profile unchanged; the back targets.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL on the new tests only.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test` (passes) and `npm run lint` (clean).
- [ ] **Step 5:** Commit: `git commit -m "Store trophies on each profile and add duel screens to navigation"`

---

### Task 3: Duel screens

**Files:** Create `src/screens/DuelSetup.jsx`, `src/screens/Duel.jsx`; modify `src/components/ChoiceTiles.jsx`, `src/copy.js`, `src/screens/Home.jsx`, `src/App.jsx`, `src/screens/screens.css`, `src/screens/screens.test.jsx`

**Interfaces:**
- Consumes: Tasks 1-2; `ChoiceTiles`, `Character`, `lookOf`
- Produces:
  - `DUEL_COPY` in `src/copy.js`:
    - `duel: '⚔️ דו-קרב'`
    - `pickOpponent: 'עם מי נשחק?'`
    - `firstTo: 'מי שמגיע ראשון ל-10 תשובות נכונות מקבל גביע!'`
    - `wait: 'רגע... 🙂'`
    - `trophyFor: '🏆 הגביע של {name}!'`
    - `again: 'עוד סיבוב'`
    - `home: 'הביתה'`
    - `exitAria: 'יציאה'`
    - `trophiesAria: 'גביעים'`
  - `ChoiceTiles` gains an optional `onPointerPick`: when given, tiles answer on `pointerdown` (with `preventDefault`) instead of `click`.
  - `Home` gains `onDuel` and `canDuel`: the duel button shows only when `canDuel`; a `🏆 {trophies}` counter shows when trophies > 0.
  - `DuelSetup({ profile, others, onPick(opponentId), onBack })`: the rule line and one card per other profile (character with its look, name).
  - `Duel({ players: [bottomProfile, topProfile], onWin(index), onAgain, onExit })`:
    - `useState(() => createDuel([bottom.brain, top.brain]))`.
    - Two halves; the top one has class `duel-half top` (rotated 180° by CSS), the bottom `duel-half bottom`. Each half: name and character (small), a 10-dot score row, the exercise (`dir="ltr"`), `ChoiceTiles` with `onPointerPick`, and the `wait` text while held. A held half's tiles are disabled; a timeout clears the hold display after `WRONG_HOLD_MS`.
    - On `win`: calls `onWin(index)` once (from the handler), then shows the overlay in both halves with the winner's character, `trophyFor`, and the two buttons.
  - App: Home → `duel-setup` → `duel`; `onWin` records `recordDuelWin` for the winner; `onAgain` remounts the duel (key counter); exit and back go to the opener's Home. If either profile is missing, the duel screen falls back to the opener's Home (or the start screen).

- [ ] **Step 1: Write the failing tests:**
  - `Home` with `canDuel` shows `דו-קרב`; without it does not; with 3 trophies shows `🏆 3`.
  - `DuelSetup` lists the other profiles' names.
  - `Duel` renders two halves, the top with class `top`, 8 choice tiles in total (4 per half), both names, and 20 score dots.
  - Copy: the gendered-wording scan covers `DUEL_COPY`; `trophyFor` contains `{name}`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. CSS: `.duel-half.top { transform: rotate(180deg); }`, the halves split the container height equally, tiles `min-height: 64px` in the duel.
- [ ] **Step 4:** Run `npm test` (passes), `npm run lint` (clean) and `npm run build` (succeeds).
- [ ] **Step 5: Manual check** with `npm run dev`: two profiles of different grades; each half shows its own level; a wrong tap holds only that half for a second; scoring 10 shows the overlay in both halves; the winner's trophy shows on their Home; stars and brains unchanged.
- [ ] **Step 6:** Commit: `git commit -m "Add the duel: opponent picker and split-screen race to ten"`

---

### Task 4: Android build

- [ ] **Step 1:** `npm run build:android`, then `cd android && ./gradlew assembleDebug`. Expected: BUILD SUCCESSFUL.
- [ ] **Step 2:** If a phone is connected, install the APK; otherwise ledger that the phone check is deferred.
- [ ] **Step 3:** Restore line-ending-only changes the sync makes to `android/*.gradle` files.
