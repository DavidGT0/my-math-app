# Math Adventure, Phase 5 (Puzzles) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stages mix in three puzzle types next to regular exercises: the missing number (`? + 5 = 12`), what comes next in a sequence (`3, 6, 9, 12, ?`), and short picture stories where the player's own character is the hero ("לחתול היו 3 דגים...").

**Architecture:** A pure module `src/engine/puzzles.js` turns a skill into a puzzle question (missing, sequence, story), with the answer, plausible choices and the data the screen needs. `planStage` (brain) turns 2 of the 5 current-skill slots into puzzles, weighted by the skill's grade. The stage screen renders each question by its `kind`. Story sentences are templates in `src/copy.js`; the story objects are inline SVG in `src/art/objects.jsx`.

**Tech Stack:** React 19, Vite 8, Vitest, Capacitor 9. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-13-math-adventure-design.md` (Hebrew), build step 5 of section 8, implementing section 5.6 (question types 2-4) and the mix proposal at its end. Builds on phases 2-4.

## Global Constraints

- Everything from earlier phases' Global Constraints still holds (offline, Hebrew RTL with math laid out `dir="ltr"`, gender-neutral "we" copy in `src/copy.js` checked by `copy.test.js`, sticker style, touch targets ≥ 44px, no AI attribution in commits).
- **Stories are told in the third person about the player's character** (spec section 2): "לחתול היו 3 דגים, וקיבל עוד 4. כמה יש לו עכשיו?". All four characters are masculine nouns (חתול, דינוזאור, רובוט, ינשוף), so one masculine third-person text fits all; it never addresses the child.
- **Pictures only when the numbers are small (≤ 10);** above that, text only (spec 5.6).
- Text short and simple (first graders are just starting to read).
- **Stage mix** (spec proposal): 8 questions, 2 of them puzzles. Stories more in grades 1-2; sequences and missing numbers more from grade 2 on.
- Every answer is a non-negative integer; wrong choices stay plausible (spec 5.5).

## Decisions this plan makes (the spec leaves them to the builder)

| Item | Value |
|---|---|
| Puzzles per stage | 2, taken from the 5 current-skill slots (so 6 regular + 2 puzzles, counting the warm-up and review) |
| Kind weights by the skill's grade (story / missing / sequence) | grade 1: 3/1/1; grade 2: 2/2/2; grade 3+: 1/2/2. `story` only for skills up to `div` |
| Missing number | Built from `generateForSkill`: hide `a` or `b` (half each). Shown `? op b = result` or `a op ? = result` |
| Sequence per skill (start, step) | add10/sub10: step 1-2, terms ≤ 20; add20/sub20: step 2-3, ≤ 30; tens100: step 10; addsub100: step 3-9, ≤ 100; mul2510: multiples of 2, 5 or 10; mulTable/div: multiples of 3-9; addsub1000: step 25, 50 or 100; mul2x1/ops10000: step 100-900 by hundreds or 250. Half the sequences go down (never below 0). 4 terms shown, the 5th is the answer |
| Story operations | `+` and `-` from adding/subtracting skills; `×` and `÷` from mul2510/mulTable/div. 5 templates for `+`, 5 for `-`, 3 for `×`, 3 for `÷` (fewer than the spec's 10-15 suggestion; more can be added to copy later) |
| Story objects | fish, apple, ball, star, cookie, flower (6 SVGs) |
| Story pictures | `+`: `a` objects, a plus sign, `b` objects. `-`: `a` objects with the last `b` faded and crossed. Only when `a ≤ 10` and `b ≤ 10`. `×`/`÷` stories are text only |
| Extra plausible choices | missing: the shown result and the shown number; sequence: the last shown term and answer ± step/2 (rounded, when ≠ answer); story: as its exercise |
| Mistakes list | Puzzles change mastery like regular questions, but are not added to the replay list (it replays plain exercises) |

## Review Focus

1. **A puzzle with a wrong or impossible answer:** negative terms, a sequence that is not constant-step, a missing number that does not satisfy the equation, a division story with a remainder. *Test: Task 1, a 1,000-run property test per skill and kind.*
2. **Choices for puzzles:** 4 distinct non-negative integers including the answer. *Test: Task 1.*
3. **Stage questions are still unique** and the stage still has exactly 8 questions with the warm-up first. *Test: Task 2.*
4. **Stories with big numbers show no pictures,** and pictures never exceed 10 + 10 objects. *Test: Task 3.*
5. **Story text names the player's character** and contains no second-person or gendered address to the child. *Test: Task 3 and `copy.test.js`.*

---

### Task 1: Puzzle generators

**Files:** Create `src/engine/puzzles.js`, `src/engine/puzzles.test.js`; modify `src/engine/skills.js`, `src/engine/skills.test.js`

**Interfaces:**
- Consumes: `SKILLS`, `generateForSkill`, `makeChoices`, `shuffle` (phase 2)
- Produces:
  - `makeChoices(exercise, rng?, extra = [])`: `extra` numbers join the candidate pool (same filters).
  - `PUZZLE_KINDS = ['missing', 'sequence', 'story']`
  - `puzzleKindsFor(skillId) → { kind, weight }[]` from the Decisions table.
  - `makePuzzle(skillId, kind, rng?) → Puzzle`, where every puzzle has `{ skill, kind, answer, extraChoices: number[] }` and:
    - `missing`: `{ op, a, b, result, hide: 'a' | 'b' }`, `answer` is the hidden number.
    - `sequence`: `{ terms: number[4], step: number }` (step negative when going down), `answer` is the 5th term.
    - `story`: `{ op, a, b, template: number, object: string }`, `answer` is the result; `template` indexes the op's templates in copy, `object` is one of `STORY_OBJECTS`.
  - `STORY_OBJECTS = ['fish', 'apple', 'ball', 'star', 'cookie', 'flower']`, `STORY_TEMPLATE_COUNT = { '+': 5, '-': 5, '×': 3, '÷': 3 }`
  - `puzzleKey(puzzle) → string`: unique per shown content.

- [ ] **Step 1: Write the failing tests** in `puzzles.test.js`:
  - For every skill and every kind it allows, 1,000 runs with `seededRng(i)`:
    - `answer` is a non-negative integer.
    - missing: applying `op` with the hidden number put back gives `result`; the hidden number equals `answer`.
    - sequence: 4 terms, all non-negative integers, constant difference `step ≠ 0`, `answer = terms[3] + step ≥ 0`.
    - story: `answer` equals `op` applied to `a` and `b`; for `÷`, no remainder; `template` is in range; `object` is in `STORY_OBJECTS`.
    - `makeChoices(puzzle-as-exercise, rng, puzzle.extraChoices)` gives 4 distinct non-negative integers including `answer`.
  - `puzzleKindsFor('add10')` weights story 3; `puzzleKindsFor('ops10000')` has no story.
  - `makeChoices(..., extra)` uses an extra candidate (a test with an `extra` value that must appear when the other candidates are filtered out).
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test` (passes) and `npm run lint` (clean).
- [ ] **Step 5:** Commit: `git commit -m "Add puzzle generators: missing number, sequences and stories"`

---

### Task 2: Puzzles in the stage plan

**Files:** Modify `src/engine/brain.js`, `src/engine/brain.test.js`

**Interfaces:**
- Consumes: Task 1
- Produces:
  - `Question` gains `kind: 'exercise' | 'missing' | 'sequence' | 'story'` and, for puzzles, the puzzle's fields. Regular questions keep `skill, op, a, b, answer` and get `kind: 'exercise'`.
  - `planStage`: of the 5 current-skill slots, 2 become puzzles (kind picked by weight from `puzzleKindsFor`). Uniqueness uses `puzzleKey` for puzzles. Order as before (warm-up first, the rest shuffled). `choices` use `extraChoices`.
  - `applyStageResults`: puzzles change mastery as before but never enter `mistakes`.

- [ ] **Step 1: Write the failing tests:**
  - Over 50 seeds, `planStage(createBrain(1))` has 8 questions, exactly 2 with a puzzle kind, all others `exercise`, question 0 an `exercise`, unique keys, and every choice list contains its answer.
  - Over 200 seeds, grade-1 stages contain a `story` and grade-3 stages contain `missing` and `sequence`.
  - `applyStageResults` with a wrong `sequence` puzzle lowers mastery and leaves `mistakes` empty.
  - The existing brain tests still pass (update only where they assumed every question is an exercise; ledger each).
- [ ] **Step 2:** Run `npm test`. Expected: FAIL on the new tests.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test` (passes) and `npm run lint` (clean).
- [ ] **Step 5:** Commit: `git commit -m "Mix two puzzles into every stage"`

---

### Task 3: Showing puzzles in the stage

**Files:** Create `src/art/objects.jsx`, `src/screens/PuzzleCard.jsx`; modify `src/copy.js`, `src/copy.test.js`, `src/screens/Stage.jsx`, `src/engine/stage.js` (size helper), `src/screens/screens.css`, `src/screens/screens.test.jsx`

**Interfaces:**
- Consumes: Tasks 1-2; `CHARACTERS` labels; `exerciseSize` (phase 2)
- Produces:
  - `PUZZLE_COPY` in `src/copy.js`:
    - `prompts: { missing: 'איזה מספר חסר?', sequence: 'מה המספר הבא?', story: 'סיפור קטן 📖' }`
    - `objects: { fish: 'דגים', apple: 'תפוחים', ball: 'כדורים', star: 'כוכבים', cookie: 'עוגיות', flower: 'פרחים' }`
    - `stories`: per op an array of templates with `{to}` (ל + character name, e.g. "לחתול"), `{the}` (ה + name), `{a}`, `{b}`, `{things}`. For example `'+'`: `'{to} היו {a} {things}, וקיבל עוד {b}. כמה {things} יש לו עכשיו?'`; `'-'`: `'{to} היו {a} {things}. הוא נתן {b} לחבר. כמה נשארו לו?'`; `'×'`: `'{to} יש {a} קופסאות, ובכל קופסה {b} {things}. כמה {things} יש לו בסך הכול?'`; `'÷'`: `'{the} חילק {a} {things} שווה בשווה ל-{b} חברים. כמה קיבל כל חבר?'`.
  - `storyText(question, characterId) → string` in `PuzzleCard.jsx`'s module (pure, exported for tests).
  - `StoryObject({ id, size, faded })` in `src/art/objects.jsx`: 6 sticker-style SVGs.
  - `PuzzleCard({ question, slot, sizeClass })`: renders by kind:
    - `missing`: `dir="ltr"` row `[slot] op b = result` or `a op [slot] = result`.
    - `sequence`: `dir="ltr"` row `t1, t2, t3, t4, [slot]`.
    - `story`: the sentence (RTL), the pictures when allowed, then the answer slot.
    - A small prompt line above (`prompts[kind]`).
  - `Stage` uses `PuzzleCard` for puzzle kinds and the existing card for exercises; the size class for missing and sequence comes from the shown characters (same thresholds as phase 2).

- [ ] **Step 1: Write the failing tests:**
  - `storyText` for a `+` story with the dino contains `לדינוזאור`, both numbers and the plural object; for `÷` contains `הדינוזאור`.
  - `PuzzleCard` for a missing puzzle hiding `a` renders `? + 5 = 12` in order inside a `dir="ltr"` element.
  - `PuzzleCard` for a sequence renders the 4 terms and the slot.
  - A `+` story with 3 and 4 renders 7 object SVGs; with 12 and 4 renders none; a `-` story with 7 and 2 renders 7 objects, 2 of them faded.
  - Copy: every op's template list has the `STORY_TEMPLATE_COUNT` length, and each template contains `{a}`, `{b}` and either `{to}` or `{the}`; the gendered-wording scan covers `PUZZLE_COPY`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test` (passes), `npm run lint` (clean) and `npm run build` (succeeds).
- [ ] **Step 5: Manual check** with `npm run dev` at phone width: play grade-1 and grade-3 stages until each puzzle kind has appeared; check the story pictures, the RTL sentence, the LTR math rows, and that a long sequence fits on one line.
- [ ] **Step 6:** Commit: `git commit -m "Show missing-number, sequence and story puzzles in the stage"`

---

### Task 4: Android build

- [ ] **Step 1:** `npm run build:android`, then `cd android && ./gradlew assembleDebug`. Expected: BUILD SUCCESSFUL.
- [ ] **Step 2:** If a phone is connected, install the APK; otherwise ledger that the phone check is deferred.
- [ ] **Step 3:** Restore line-ending-only changes the sync makes to `android/*.gradle` files.
