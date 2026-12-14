# Math Adventure, Phase 2 (Stage and "the Brain") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A player can open a stage of 8 exercises picked for them by an adaptive "brain". They answer each one by choosing from 4 tiles or with the number pad (the brain decides which). They can't fail. They get 1-3 stars on a summary screen, and the brain remembers what they know.

**Architecture:** Four pure engine modules carry all the rules and are unit-tested:
- `skills.js`: exercise generators per skill
- `brain.js`: mastery, unlocking, choosing a stage, updating after a stage
- `stage.js`: the in-stage state machine and star calculation
- `state.js`: stores the brain on each profile

React screens only render those modules and add timing and animation. Until phase 3 adds the map, a temporary button on Home starts a stage.

**Tech Stack:** React 19, Vite 8, Vitest, Capacitor 9. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-13-math-adventure-design.md` (Hebrew). This plan covers build step 2 of section 8 and implements sections 5.4, 5.5 and 5.7 (regular exercises only; the puzzles in 5.6 are phase 5). The phase 1 plan `docs/superpowers/plans/2026-12-13-adventure-phase1-foundations.md` describes the code this builds on.

## Global Constraints

- Everything from the phase 1 plan's Global Constraints still holds:
  - offline only
  - nothing leaves the device
  - Hebrew RTL, with exercises laid out `dir="ltr"`
  - gender-neutral "we"-form copy, all of it in `src/copy.js` (checked by `src/copy.test.js`)
  - sticker style
  - touch targets of at least 44px
  - no AI attribution in commits
- A stage has **8 questions** (spec 5.4). There is **no timer** in a stage.
- **A stage cannot be failed** (spec 5.4). A wrong answer is retried. After **2 wrong answers** on one question the answer is shown, and the question comes back later in the same stage.
- **Stars**, by questions answered right on the **first try**: 7-8 gives ⭐⭐⭐, 5-6 gives ⭐⭐, fewer gives ⭐. There is always at least 1 star (spec 5.4).
- **Only the first try counts** toward the brain (spec 5.4, anti-guessing).
- **Choice mode** is for a new or weak skill, and **pad mode** is for a mastered one (spec 5.5). Wrong choices must be plausible: ±1, ±2, ±10, or typical mix-ups (spec 5.5).
- **Leaving mid-stage saves nothing** (spec 5.4).

## Decisions this plan makes (the spec leaves them to the builder)

| Item | Value |
|---|---|
| Skill ladder | 12 skills, in the order of the spec 5.7 table (Task 1) |
| Mastery scale | 0-100 per skill. A skill is unlocked when it has an entry |
| Starting mastery for skills below the chosen grade | 70 ("probably known") |
| Pad mode from | mastery ≥ 50 |
| Weak | an unlocked skill other than the current one with mastery < 60 |
| Next skill unlocks at | mastery ≥ 80 for the skill before it |
| First-try change | correct: +10 in pad mode, +6 in choice mode. Wrong: −8. Clamped to 0..100 |
| Stage mix (spec proposal 60/25/15) | 5 from the current skill, 2 review (old mistakes first, then weak skills, then known skills), 1 known (for a quick win, asked first) |
| Mistake list | Kept per profile, at most 20 entries. An entry leaves after 2 correct first tries. A wrong replay resets its count |
| Requeue | A question is requeued at most once. The second time its answer is shown, it counts as finished |
| Stars | Not saved in phase 2, only shown. Phase 3 stores them per map stage |

## Review Focus

1. **Bad exercises:** negative results, division with a remainder, results outside the skill's range, or choices that are duplicated, negative, or missing the right answer. Each would teach the wrong thing. *Test: Task 1, a 1,000-run property test per skill.*
2. **A child who guesses or always answers wrong:** the stage must still finish (requeue at most once), mastery stays ≥ 0, and the brain steps down instead of getting stuck. *Test: Task 2 (all-wrong results), Task 3 (all-wrong stage finishes with 1 star).*
3. **Profiles saved by phase 1 have no `brain`:** loading must create one from the profile's grade. *Test: Task 4.*
4. **The grade is changed in the edit form:** the brain adjusts, for example skills below the new grade become "probably known", but nothing already learned is lost. *Test: Task 4.*
5. **Leaving mid-stage or using the back button:** the brain is unchanged. *Test: Task 3 (`stageResults` is `null` until the stage is done) and Task 4 (`backTarget` of `stage` is home).*

---

## File Structure

| File | Responsibility |
|---|---|
| `src/engine/skills.js` | `SKILLS` ladder, `generateForSkill`, `makeChoices` |
| `src/engine/brain.js` | Brain shape, `createBrain`, `adjustBrainForGrade`, `normalizeBrain`, `currentSkill`, `answerMode`, `planStage`, `applyStageResults` |
| `src/engine/stage.js` | `startStage`, `stageAnswer`, `isStageDone`, `stageResults`, `starsFor` |
| `src/engine/state.js` | Adds `brain` to profiles and adds `recordStage` |
| `src/engine/navigation.js` | Adds the `stage` screen |
| `src/components/ChoiceTiles.jsx` | 2×2 answer tiles |
| `src/screens/Stage.jsx` | Stage play view and summary view |
| `src/screens/Home.jsx`, `src/App.jsx`, `src/copy.js`, `src/screens/screens.css` | Wiring, copy, styles |
| Tests | `src/engine/skills.test.js`, `brain.test.js`, `stage.test.js`, plus additions to `state.test.js`, `navigation.test.js` and `src/screens/screens.test.jsx` |

All engine functions that use randomness take `rng = Math.random` as their last parameter. Tests pass a seeded generator. Add one to `src/engine/testRng.js`, which tests only: a small mulberry32 `seededRng(seed) → () => number`.

---

### Task 1: Skills and exercise generators

**Files:** Create `src/engine/skills.js`, `src/engine/skills.test.js`, `src/engine/testRng.js`

**Interfaces:**
- Produces:
  - `Exercise = { skill: string, op: '+'|'-'|'×'|'÷', a: number, b: number, answer: number }`
  - `SKILLS: {id, grade}[]`, in exactly this order:

| id | grade | generates |
|---|---|---|
| `add10` | 1 | `+`, a,b ≥ 1, a+b ≤ 10 |
| `sub10` | 1 | `-`, a ≤ 10, 1 ≤ b ≤ a |
| `add20` | 1 | `+`, a,b ≥ 1, 11 ≤ a+b ≤ 20 |
| `sub20` | 1 | `-`, 11 ≤ a ≤ 20, 1 ≤ b ≤ a |
| `tens100` | 2 | `+`/`-` (half each), a and b multiples of 10. `+`: sum ≤ 100. `-`: 20 ≤ a ≤ 100, 10 ≤ b ≤ a |
| `addsub100` | 2 | `+`/`-`. `+`: a,b ≥ 1, sum ≤ 100, not both multiples of 10. `-`: 11 ≤ a ≤ 100, 1 ≤ b ≤ a |
| `mul2510` | 2 | `×`, one factor in {2,5,10}, the other 1..10, factor order random |
| `mulTable` | 3 | `×`, a,b in 1..10 |
| `div` | 3 | `÷`, divisor 1..10, quotient 1..10 |
| `addsub1000` | 3 | `+`/`-`. `+`: a,b ≥ 1, sum ≤ 1000. `-`: 101 ≤ a ≤ 1000, 1 ≤ b ≤ a |
| `mul2x1` | 4 | `×` 11..99 × 2..9, or `÷` with divisor 2..9 and quotient 11..99 (half each) |
| `ops10000` | 5 | the four ops, a quarter each. `+`: a,b ≥ 100, sum ≤ 10000. `-`: 1000 ≤ a ≤ 10000, 1 ≤ b ≤ a. `×`: 100..999 × 2..9 or 11..99 × 11..99. `÷`: divisor 2..12, quotient 100..⌊10000/divisor⌋ |

  - `skillIndex(id) → number`
  - `generateForSkill(skillId, rng?) → Exercise`
  - `makeChoices(exercise, rng?) → number[]`: 4 distinct non-negative integers, the answer among them, shuffled. Distractor candidates: answer ±1, ±2, ±10. For `×` also `a×(b±1)` and `a+b`. For `+` also `|a−b|`. For `-` also `a+b`. Pick 3 at random from the valid candidates (≥ 0, ≠ answer, deduplicated). If fewer than 3 exist, add answer+3, answer+4, and so on.

- [ ] **Step 1: Write the failing tests** in `skills.test.js`:
  - `SKILLS.map(s => s.id)` equals the 12 ids above in order, and the grades match.
  - **Property test:** for each skill, 1,000 runs with `seededRng(i)`.
    - `answer` equals the op applied to `a` and `b`.
    - `answer` is a non-negative integer.
    - For `÷`, `a % b === 0` and `b ≥ 1`.
    - The bounds in the table hold, checked with one assertion block per skill id.
  - `makeChoices`, 1,000 runs over random skills: length 4, all distinct, all non-negative integers, includes `answer`.
  - `makeChoices({op:'+', a:0, b:1, answer:1})`, where few candidates exist, still gives 4 distinct values.
  - `generateForSkill('nope')` throws.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement `skills.js` and `testRng.js`.
- [ ] **Step 4:** Run `npm test` (passes) and `npm run lint` (clean).
- [ ] **Step 5:** Commit: `git commit -m "Add skill ladder and exercise generators with plausible wrong choices"`

---

### Task 2: The brain

**Files:** Create `src/engine/brain.js`, `src/engine/brain.test.js`

**Interfaces:**
- Consumes: `SKILLS`, `skillIndex`, `generateForSkill`, `makeChoices` (Task 1)
- Produces:
  - Constants: `KNOWN_START = 70`, `PAD_AT = 50`, `WEAK_BELOW = 60`, `UNLOCK_AT = 80`, `MAX_MISTAKES = 20`, `STAGE_SIZE = 8`
  - `Brain = { mastery: Record<skillId, number>, mistakes: Mistake[] }`
    - A skill is unlocked exactly when `mastery` has its key.
  - `Mistake = { skill, op, a, b, answer, streak: number }`
  - `Question = Exercise & { id: string, mode: 'choice'|'pad', choices: number[] | null }`
    - `id` runs `'q0'`..`'q7'`.
    - `choices` is non-null only in choice mode.
  - `createBrain(grade) → Brain`, which is `adjustBrainForGrade({mastery: {}, mistakes: []}, grade)`
  - `adjustBrainForGrade(brain, grade) → Brain`:
    - Every skill with `grade < grade` gets `max(existing ?? 0, KNOWN_START)`.
    - The first skill (in ladder order) with `skill.grade >= grade`, if one exists and is still locked, unlocks at 0.
    - Never lowers a value. Never removes a skill.
  - `normalizeBrain(raw, grade) → Brain`:
    - Garbage, or a `mastery` with no valid entries, gives `createBrain(grade)`.
    - Otherwise keeps known skill ids with finite numbers clamped to 0..100.
    - Keeps only valid mistakes (known skill, finite numbers), at most `MAX_MISTAKES`.
  - `currentSkill(brain) → skillId`: the last unlocked skill in ladder order.
  - `answerMode(brain, skillId) → 'choice'|'pad'`: `'pad'` when `mastery[skillId] >= PAD_AT`.
  - `planStage(brain, rng?) → Question[]` (length `STAGE_SIZE`):
    - Index 0 is the "known" slot: a random unlocked skill that is not current and has mastery ≥ `WEAK_BELOW`. If there is none, use the current skill.
    - Then 2 review slots: the oldest mistakes first (replayed exactly), then random weak skills, then known skills, then the current skill.
    - Then 5 slots from the current skill.
    - Slots 1-7 are shuffled.
    - No two questions share the same `(op, a, b)`: retry generation up to 20 times.
    - Each question's `mode` comes from `answerMode` for its skill.
  - `applyStageResults(brain, results: {exercise: Exercise, mode, firstTryCorrect: boolean}[]) → Brain`:
    - Mastery changes per the Decisions table.
    - Mistakes, matched by the key `skill|op|a|b`:
      - A wrong first try adds the exercise, or resets its `streak` to 0 if it's already there. The list is capped at `MAX_MISTAKES`, dropping the oldest.
      - A correct first try on a listed exercise adds 1 to `streak`. At 2 the entry is removed.
    - Finally, an unlock cascade in ladder order: an unlocked skill at ≥ `UNLOCK_AT` with a locked next skill unlocks that next skill at 0.
    - Pure: never mutates its input.

- [ ] **Step 1: Write the failing tests** in `brain.test.js`:
  - `createBrain(1)` gives `{mastery: {add10: 0}, mistakes: []}`.
  - `createBrain(3)`: every grade-1 and grade-2 skill is at 70, `mulTable` is at 0, `div` is locked, and `currentSkill` is `'mulTable'`.
  - `createBrain(6)`: all 12 skills are at 70, and `currentSkill` is `'ops10000'`.
  - `adjustBrainForGrade` from `createBrain(1)` with `add10: 95` to grade 3: `add10` stays 95, `sub10` becomes 70, and `mulTable` unlocks at 0.
  - From grade 3 to grade 1, nothing changes.
  - `answerMode`: 49 gives `choice` and 50 gives `pad`.
  - `planStage(createBrain(1), seededRng(1))`:
    - 8 questions, all `add10`, all choice mode.
    - The ids are `q0`..`q7`.
    - The `(op, a, b)` keys are unique.
    - Every `choices` includes the answer.
  - `planStage` with grade 3 and mastery `sub20: 40` (weak):
    - Question 0's skill is not `mulTable`.
    - At least one of questions 1-7 is `sub20`.
    - At least 5 are `mulTable`.
  - With 3 mistakes in the brain: the 2 oldest appear exactly as stored (same `a`, `b`, `op`).
  - `applyStageResults`:
    - pad correct gives +10, choice correct +6, wrong −8.
    - Values clamp at 0 and 100.
    - The input is unchanged (deep-frozen input does not throw).
  - Mistakes:
    - A wrong first try adds a mistake.
    - Two later correct first tries remove it.
    - A wrong replay resets `streak` to 0.
    - 25 distinct wrong first tries keep 20 mistakes: the newest are kept.
  - Unlock: with `add10` at 76, a pad-correct `add10` result unlocks `sub10` at 0.
  - All-wrong results, applied 20 times to `createBrain(2)`: every mastery stays ≥ 0, and `currentSkill` is unchanged (skills never re-lock).
  - `normalizeBrain`:
    - `null` and `{mastery: 'x'}` give `createBrain(grade)`.
    - `{mastery: {add10: 150, bogus: 5}}` gives `{add10: 100}`.
    - Invalid mistakes are dropped.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `brain.js`.
- [ ] **Step 4:** Run `npm test` (passes) and `npm run lint` (clean).
- [ ] **Step 5:** Commit: `git commit -m "Add the brain: per-skill mastery, unlocking, stage planning and mistake review"`

---

### Task 3: Stage state machine and stars

**Files:** Create `src/engine/stage.js`, `src/engine/stage.test.js`

**Interfaces:**
- Consumes: `Question` (Task 2)
- Produces:
  - `StageState = { questions: Question[], queue: string[], attempts: number, requeued: string[], firstTry: Record<id, boolean>, done: number, remainingChoices: number[] | null }`
    - `queue` holds question ids, and its head is the current question.
    - `remainingChoices` is the current question's choices that have not been rejected yet, or `null` in pad mode.
  - `startStage(questions) → StageState`
  - `currentQuestion(state) → Question | null`
  - `stageAnswer(state, value: number) → { state: StageState, event: 'correct'|'wrong'|'reveal' }`:
    - **Correct:** sets `firstTry[id] ??= true`, removes the head, `done + 1`, resets `attempts`.
    - **Wrong:** sets `firstTry[id] ??= false` and `attempts + 1`. In choice mode, removes `value` from `remainingChoices`.
      - If `attempts` reaches 2, the event is `'reveal'`:
        - first time for this id: move it to the end of `queue`, add it to `requeued`, reset `attempts`;
        - already requeued: remove it and `done + 1`.
      - Otherwise the event is `'wrong'`.
    - Whenever the head changes, `remainingChoices` resets to the new head's `choices` (copied).
  - `isStageDone(state) → boolean` (`queue` is empty)
  - `stageResults(state) → null | { results: {exercise, mode, firstTryCorrect}[], firstTryCorrectCount, stars }`
    - Results are in the original question order.
    - Returns `null` until the stage is done.
  - `starsFor(n) → 1|2|3`: 7-8 gives 3, 5-6 gives 2, anything else 1.

- [ ] **Step 1: Write the failing tests** in `stage.test.js`. Use hand-made questions: 8 `+` questions, ids `q0`..`q7`, with choices.
  - All correct: `done` goes 1..8, then the stage is done, `stageResults` gives 8 first-try correct and 3 stars.
  - `stageResults` mid-stage is `null`.
  - One wrong then right on `q0`:
    - `firstTry.q0` is `false`.
    - The wrong value is gone from `remainingChoices`.
    - `done` is unchanged after the wrong answer.
  - Two wrong on `q0`:
    - The event is `reveal`.
    - `q0` is now last in `queue`.
    - `done` is unchanged.
    - When `q0` comes back, two wrong answers again give `reveal` and `done + 1`, so the stage can finish.
  - Always wrong: answering every head with a wrong value until done takes a finite number of steps, at most 4 per question. The result is `firstTryCorrectCount` 0 and 1 star.
  - `starsFor`: 8→3, 7→3, 6→2, 5→2, 4→1, 0→1.
  - In pad mode `remainingChoices` stays `null`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `stage.js`. All functions are pure.
- [ ] **Step 4:** Run `npm test` (passes) and `npm run lint` (clean).
- [ ] **Step 5:** Commit: `git commit -m "Add stage state machine: retries, reveal and requeue, first-try stars"`

---

### Task 4: Brain on profiles, stage screen in navigation

**Files:** Modify `src/engine/state.js`, `src/engine/state.test.js`, `src/engine/navigation.js`, `src/engine/navigation.test.js`

**Interfaces:**
- Consumes: `createBrain`, `adjustBrainForGrade`, `normalizeBrain`, `applyStageResults` (Task 2)
- Produces:
  - `Profile` gains `brain: Brain`.
  - `addProfile` sets `brain: createBrain(grade)`.
  - `normalizeState` sets `brain: normalizeBrain(p.brain, grade)`.
  - `updateProfile`, when the grade changes, sets `brain = adjustBrainForGrade(brain, newGrade)`.
  - `recordStage(state, profileId, results) → AppState` applies `applyStageResults` to that profile's brain. An unknown id returns the same state.
  - `Screen` gains `{name: 'stage', profileId}`, and `backTarget` of it is `{name: 'home', profileId}`.

- [ ] **Step 1: Update the existing tests.** The two phase-1 tests that compare a whole profile with `toEqual` (`addProfile adds a trimmed profile with defaults` and `updateProfile changes name...`) switch to `toMatchObject`, since profiles now carry `brain`. Then write the new failing tests:
  - A new grade-3 profile has `brain` deep-equal to `createBrain(3)`.
  - `normalizeState` of a phase-1 profile (no `brain`, grade 2) gives `createBrain(2)`.
  - Changing grade 1 to 3 in `updateProfile` keeps an `add10` mastery of 95 and unlocks `mulTable`.
  - Keeping the same grade leaves `brain` the same object.
  - `recordStage` changes only the brain of that profile. An unknown id returns the same state object.
  - `backTarget({name: 'stage', profileId: 'a'}, 1)` gives `{name: 'home', profileId: 'a'}`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL on the new tests only.
- [ ] **Step 3:** Implement the changes.
- [ ] **Step 4:** Run `npm test` (passes) and `npm run lint` (clean).
- [ ] **Step 5:** Commit: `git commit -m "Store the brain on each profile and add the stage screen to navigation"`

---

### Task 5: Stage screen, summary, temporary entry

**Files:**
- Create `src/components/ChoiceTiles.jsx` and `src/screens/Stage.jsx`
- Modify `src/copy.js`, `src/screens/Home.jsx`, `src/App.jsx`, `src/screens/screens.css`, `src/screens/screens.test.jsx`

**Interfaces:**
- Consumes:
  - `planStage` (Task 2)
  - `startStage`, `stageAnswer`, `currentQuestion`, `isStageDone`, `stageResults` (Task 3)
  - `recordStage` (Task 4)
  - `NumberPad`, `handlePhysicalKey`, `applyKey`, `Character` (phase 1)
- Produces:
  - `STAGE_COPY` in `src/copy.js`, with these exact strings:
    - `tempButton: '⭐ שלב לדוגמה'`
    - `exitAria: 'יציאה'`
    - `correct: ['הצלחנו! 🎉', 'יש! ⭐', 'איזה יופי! 💪', 'מעולה! 🌟']`
    - `wrong: ['כמעט! ננסה שוב? 🙂', 'עוד ניסיון קטן 💪']`
    - `reveal: 'התשובה היא {answer}. נחזור אליה עוד מעט 💡'`
    - `start: 'יאללה, נתחיל! 🚀'`
    - `doneTitle: 'איזה יופי, סיימנו! 🎉'`
    - `continue: 'המשך'`
  - `ChoiceTiles({ choices: number[], onPick(value), disabled })`:
    - A 2×2 grid, `dir="ltr"`, 4 tile slots.
    - Tile colors by slot: `#ff6b6b`, `#4ecdc4`, `#ffe66d`, `#ffffff`.
    - A rejected choice keeps its slot as an empty placeholder, so the remaining tiles don't jump.
    - Tiles at least 80px tall.
  - `Stage({ profile, onComplete(results), onExit() })`:
    - Plans once, with `useState(() => startStage(planStage(profile.brain)))`.
    - **Play view:**
      - ✕ exit button (`onExit`).
      - A progress bar of 8 segments, filled = `done`, right-to-left.
      - The exercise card `a op b = [slot]`, `dir="ltr"`.
      - The character with a speech bubble.
      - `ChoiceTiles` in choice mode, or the answer slot plus `NumberPad` in pad mode. The physical keyboard works in pad mode.
    - **Feedback:**
      - On `correct`, a random `correct` phrase and a short pop animation. Input is locked for 600 ms, then the next question shows.
      - On `wrong`, a random `wrong` phrase and a shake animation on the card. In choice mode the rejected tile disappears.
      - On `reveal`, the `reveal` text with the answer, the answer shown in the slot, and input locked for 1,800 ms before moving on.
    - **On the answer that completes the stage:** call `onComplete(stageResults(state).results)` exactly once, from the event handler (not an effect), then show the summary view.
    - **Summary view:**
      - The stars, 1-3 big ⭐, with the empty ones drawn faded.
      - The character, larger.
      - `doneTitle`.
      - A `continue` button that calls `onExit`.
  - `Home` gains a `STAGE_COPY.tempButton` button above free practice, with a new prop `onStage()`.
  - App routes `{name: 'stage', profileId}`:
    - `onComplete` gives `setState(s => recordStage(s, id, results))`.
    - `onExit` goes home.
    - `key={…}` a counter bumped each time the stage opens, so a new visit plans a new stage.

- [ ] **Step 1: Write the failing tests** in `screens.test.jsx`:
  - `ChoiceTiles` with `[3, 5, 7, 9]` renders 4 buttons containing those numbers.
  - `Stage` for a new grade-1 profile renders 8 progress segments (`class="seg`), 4 choice buttons, and no `pad-key`.
  - `Stage` for a profile whose brain has `add10: 90` (pad mode) renders 12 `pad-key` buttons.
  - `Home` contains `שלב לדוגמה`.
  - The gendered-wording scan in `copy.test.js` covers `STAGE_COPY` automatically, including the arrays.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. CSS:
  - `@keyframes shake`: translateX ±6px, 300 ms.
  - `@keyframes pop`: scale 1 → 1.08 → 1, 300 ms.
  - `.seg` progress segments: 12px tall, 3px border, yellow when filled.
  - Summary stars at 3.5rem, with faded ones at `opacity: .25`.
- [ ] **Step 4:** Run `npm test` (passes), `npm run lint` (clean) and `npm run build` (succeeds).
- [ ] **Step 5: Manual check** with `npm run dev` at phone width:
  - A new grade-1 player gets a stage of add10 questions with choice tiles.
  - Answering wrong twice shows the answer, and that question comes back later.
  - Finishing shows the stars.
  - Back at Home, a second stage still works.
  - Then raise mastery in localStorage (`add10: 90`), open a stage, and the number pad appears.
- [ ] **Step 6:** Commit: `git commit -m "Add stage screen with choice tiles or number pad, feedback, and star summary"`

---

### Task 6: Android build and phone check

- [ ] **Step 1:** Run `npm run build:android`, then `cd android && ./gradlew assembleDebug`. Expected: BUILD SUCCESSFUL.
- [ ] **Step 2:** Install with `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`. The user may need to tap Install on the phone.
- [ ] **Step 3:** Ask the user to check on the phone:
  - The tiles are easy to tap.
  - The shake and pop animations feel right.
  - The hardware back button inside a stage goes home without saving.
  - A finished stage shows stars.
- [ ] **Step 4:** If the phone check changes anything, commit with `git commit -m "Phone fixes for stage screen"`.
