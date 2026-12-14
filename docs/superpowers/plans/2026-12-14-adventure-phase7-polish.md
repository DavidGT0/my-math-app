# Math Adventure, Phase 7 (Polish) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the adventure. After a stage the character hops along the map to the next stage, and right answers and wins get small celebrations. The privacy policy names everything saved on the device. The store has new screenshots. Two places where phase 5 drifted from the spec are fixed.

**Architecture:**
- **Animations:** CSS only. The map hop is CSS keyframes that start from the previous stage's position, passed in CSS variables.
- **Knowing a stage was finished:** the App marks the stage screen when a stage ends. `leaveStage` in `navigation.js` turns that mark into a `hopFrom` on the world screen.
- Everything else is copy, CSS and static files.

**Tech Stack:** React 19, Vite 8, Vitest, Capacitor 9. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-13-math-adventure-design.md` (Hebrew), build step 7 of section 8. Section 4 covers the animations, section 2 the privacy policy, and section 5.6 sequences and stories.

## Global Constraints

- Everything from the earlier phases' Global Constraints still holds:
  - Offline only.
  - Hebrew RTL, with math laid out `dir="ltr"`.
  - Gender-neutral "we" wording, in `src/copy.js`.
  - Sticker style.
  - Touch targets of at least 44px.
  - No AI attribution in commits.
- **Animations are CSS only (spec section 4):**
  - a jump for a right answer;
  - a light shake for a mistake (it already exists);
  - the character hops to the next stage on the map.
- **People who ask for reduced motion get no animation.** With `prefers-reduced-motion: reduce`, nothing animates and everything still ends in the right place.
- **Privacy policy (spec section 2):**
  - It must say that the child's name and everything else in the profile stay on the device only.
  - No personal details of the developer: the contact line keeps pointing to the Play listing.
- **Sequences (spec 5.6.3):** start with small fixed jumps and move on to descending ones later. Grade-1 skills never descend.

## Decisions this plan makes

| Item | Value |
|---|---|
| When the character hops | Only after a stage that was the current one is *finished*. After that the next stage is current and the character hops from the old stage to the new one, in 900 ms. Leaving with ✕, or replaying an older stage, gives no hop. |
| Hop when the world is done | No hop after stage 30: the character simply stands on the last stage. |
| A right answer in a stage | The character beside the speech bubble jumps (`cheer`, 500 ms). |
| Summary stars | The stars that were earned pop in one after another, 150 ms apart. |
| Duel | A dot pops when it fills, and the winner panel pops in. |
| Story places | "בסל", "בגינה" and "בשווה ב-" become "בקופסה", "על השולחן" and "באופן שווה ב-", which fit every object. |
| Descending sequences | Only from grade 2 skills onward (`tens100` and later). |
| Store screenshots | Five portrait PNGs, 1080×1920: home, the world path, a stage with a story, the closet and the duel. They are listed in `store/listing.md`. |

## Review Focus

1. **A hop at the wrong moment:**
   - Should not hop: ✕ in the middle of the current stage; ✕ in the middle of a replay of the stage just before it; finishing a replay; finishing stage 30.
   - Should hop: finishing the current stage, and only then.
   - *Test:* Task 2 (`leaveStage` and `hopStart`).
2. **Android back from the stage summary** goes to the world without a hop. That is fine, and the world screen still opens on the current stage. *Test:* Task 2 (the `backTarget` tests are unchanged).
3. **Reduced motion:**
   - The hero still ends on the current stage.
   - The stars and the winner panel are still visible, because the end state of every animation is the normal state.
   - *Check:* Task 3, the manual check with emulated reduced motion.
4. **A story template that reads oddly with some object.** *Test:* Task 1, a template scan.
5. **The privacy policy contains a name, email or phone.** *Check:* Task 4 (grep).

---

### Task 1: Sequences and stories as the spec describes

**Files:** Modify `src/engine/puzzles.js`, `src/engine/puzzles.test.js`, `src/copy.js`, `src/copy.test.js`

**Interfaces:**
- Consumes: `makePuzzle`, `SKILLS` (phase 5)
- Produces: no new names. `makeSequence` descends only when the skill's grade is 2 or higher.

- [ ] **Step 1: Write the failing tests:**
  - `grade-1 sequences only go up`: for every grade-1 skill and 300 seeds, `step > 0`.
  - `story places fit every object`: no template in `PUZZLE_COPY.stories` contains `בגינה`, `בסל` or `בשווה ב-`.
  - The existing `sequences go both up and down` test (mulTable) must keep passing.
- [ ] **Step 2:** Run `npm test`. Expected: the two new tests FAIL.
- [ ] **Step 3: Implement.**
  - In `makeSequence`, flip the sequence only when `SKILLS[skillIndex(skill)].grade >= 2`.
  - Update the three templates as the table above says.
- [ ] **Step 4:** Run `npm test` (it passes) and `npm run lint` (it is clean).
- [ ] **Step 5: Commit:** `git commit -m "Grade-1 sequences only go up; story places that fit every object"`

---

### Task 2: The character hops to the next stage

**Files:** Modify `src/engine/navigation.js`, `src/engine/navigation.test.js`, `src/App.jsx`, `src/screens/WorldPath.jsx`, `src/screens/screens.css`, `src/screens/screens.test.jsx`. Create `src/screens/pathHop.js`.

**Interfaces:**
- Produces:
  - The stage `Screen` gains `completed?: true`.
  - The world `Screen` gains `hopFrom?: number`.
  - `leaveStage(screen) → Screen`:
    - For a stage with a `worldId`, it returns `{ name: 'world', profileId, worldId }`, plus `hopFrom: screen.index` when `screen.completed`.
    - Without a `worldId`, it returns `backTarget(screen)`.
  - `hopStart(hopFrom, focusIndex) → number | null` in `src/screens/pathHop.js`. It returns `hopFrom` only when `hopFrom === focusIndex - 1`, and `null` otherwise (undefined, a replay, or the same stage).
  - `WorldPath` takes a `hopFrom` prop. When `hopStart` is not null, the hero gets class `path-hero arriving` and the style variables `--from-bottom` (px) and `--from-left` (%) of the start stage.
  - App:
    - `Stage.onComplete` also marks the screen: `setScreen((s) => ({ ...s, completed: true }))`.
    - `Stage.onExit` goes to `leaveStage(screen)`.
    - The world case passes `hopFrom={screen.hopFrom}`.

- [ ] **Step 1: Write the failing tests:**
  - `leaveStage`:
    - a completed stage 4 in the forest goes to the forest with `hopFrom: 4`;
    - a stage that was not completed goes there without `hopFrom`;
    - a stage without a world goes home.
  - `hopStart(4, 5)` is 4. `hopStart(3, 5)`, `hopStart(5, 5)` and `hopStart(undefined, 5)` are null.
  - `WorldPath` with a journey whose forest path has 5 stages done:
    - with `hopFrom={4}` the markup contains `path-hero arriving` and `--from-bottom:500px`, because `bottomOf(4) + 30` with `FIRST_BOTTOM` 60 and `STEP` 110 is 500;
    - with `hopFrom={2}` it does not contain `arriving`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - CSS:

    ```css
    .path-hero.arriving {
      animation: arrive 900ms ease-in-out both, hop 1.2s ease-in-out 900ms infinite;
    }
    @keyframes arrive {
      from { bottom: var(--from-bottom); left: var(--from-left); }
    }
    ```

  - After the hop, scroll the hero into view as before. It ends where the current stage already is.
- [ ] **Step 4:** Run `npm test` (it passes) and `npm run lint` (it is clean).
- [ ] **Step 5: Commit:** `git commit -m "The character hops to the next stage after a stage is finished"`

---

### Task 3: Small celebrations and reduced motion

**Files:** Modify `src/screens/Stage.jsx`, `src/screens/Duel.jsx`, `src/screens/screens.css`

**Interfaces:** CSS classes only:
- `cheer`: the character beside the bubble, keyed by the feedback id, applied after a right answer;
- `.summary-stars .star` pops in, with a delay that grows by child position;
- `.duel-dot.filled` pops;
- `.duel-result` pops;
- the `prefers-reduced-motion` block.

- [ ] **Step 1:** This is CSS only, so there is no unit test.
  - Ruling: an animation is checked in the browser, not by markup.
  - A static test still proves the markup still renders: the existing Stage, Duel and summary tests must pass.
- [ ] **Step 2: Implement.**
  - `@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }`
  - Every keyframe's end state is the element's normal state.
- [ ] **Step 3:** Run `npm test`, `npm run lint` and `npm run build`. Expected: all pass.
- [ ] **Step 4: Manual check** with `npm run dev`:
  - A right answer makes the character jump.
  - The summary stars pop in one after another.
  - Finishing the current stage makes the character hop on the map. A replay doesn't.
  - Duel dots pop.
  - With reduced motion emulated, nothing moves and everything ends in place.
- [ ] **Step 5: Commit:** `git commit -m "Celebrate right answers, earned stars and duel points; respect reduced motion"`

---

### Task 4: Privacy policy, store screenshots and Android build

**Files:**
- Modify `public/privacy.html` and `store/listing.md`.
- Create `store/screenshot-1-home.png` (replacing the old one), `store/screenshot-2-path.png`, `store/screenshot-3-story.png`, `store/screenshot-4-closet.png` and `store/screenshot-5-duel.png`.

- [ ] **Step 1: Privacy policy.** Update it in Hebrew and English:
  - Date: 14 December 2026.
  - The stored list becomes: name or nickname, grade, character, stars, items bought and worn, trophies, progress in each world, and which exercises were practiced and how well (so the game can fit the questions to the child).
  - Keep "only on the device, never sent anywhere", and the line about deleting.
- [ ] **Step 2:** Run `grep -n -i -E "@|05[0-9]-|\+972"` on `public/privacy.html`. Expected: no output, so there is no email and no phone number.
- [ ] **Step 3: Screenshots.** Use the dev server with sample profiles named `א` and `ב` (no real names). Take a 360×640 viewport at device scale 3, which gives 1080×1920 PNGs. Look at each one.
- [ ] **Step 4:** List the five files in `store/listing.md`, along with where each goes in Play Console.
- [ ] **Step 5: Android build.**
  - Run `npm run build:android`, then `cd android && ./gradlew assembleDebug`. Expected: BUILD SUCCESSFUL.
  - Restore the line-ending-only gradle changes.
  - If a phone is connected, install the APK. Otherwise ledger that the phone check is deferred.
- [ ] **Step 6: Commit:** `git commit -m "Privacy policy lists all on-device data; new store screenshots"`
