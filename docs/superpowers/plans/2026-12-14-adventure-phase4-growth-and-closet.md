# Math Adventure, Phase 4 (The Character Grows + Closet) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The player's character grows (small → medium → large) with the stars collected over all time, and a closet lets the player buy items with stars and dress the character: one item per slot (head, face, neck). Finishing a world unlocks a special item for it.

**Architecture:** A pure module `src/engine/closet.js` holds the item catalog, growth thresholds, ownership and wearing rules. `state.js` stores `closet` on each profile and adds `buyItem` and `toggleWear`. `src/art/items.jsx` draws every item as inline SVG centered on (0,0); `Character` places items on per-character anchor points and scales the drawing by growth. A new `Closet` screen sells and dresses; every screen that shows the character shows its look.

**Tech Stack:** React 19, Vite 8, Vitest, Capacitor 9. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-13-math-adventure-design.md` (Hebrew), build step 4 of section 8, implementing section 5.2 (growth, items, closet) and the "special item" of section 5.3. Builds on phase 3 (`docs/superpowers/plans/2026-12-14-adventure-phase3-journey.md`).

## Global Constraints

- Everything from earlier phases' Global Constraints still holds (offline, nothing leaves the device, Hebrew RTL, gender-neutral "we" copy in `src/copy.js` checked by `copy.test.js`, sticker style, touch targets ≥ 44px, no AI attribution in commits).
- **Growth** follows `stars.total` (all-time), never `stars.balance`: spending never shrinks the character (spec 5.2). Medium at **30**, large at **100**.
- **One item per slot** (head, face, neck). Items are bought with `stars.balance`.
- **About 12 items** in the shop, plus **3 special items** (one per world) that are never sold, only unlocked by finishing that world (spec 5.3).
- **The character is never sad, hungry or "missing you"** (spec 5.2 anti-goal): no item, message or state may suggest it.

## Decisions this plan makes (the spec leaves them to the builder)

| Item | Value |
|---|---|
| Shop items (id, slot, price) | head: `partyHat` 10, `cap` 15, `flower` 15, `beanie` 20, `crown` 60. face: `sunglasses` 20, `roundGlasses` 15, `heartGlasses` 30. neck: `bowTie` 10, `scarf` 15, `necklace` 25, `medal` 40 |
| Special items | `leafCrown` (head, forest), `shellNecklace` (neck, sea), `starGlasses` (face, space) |
| Closet data | `closet: { owned: string[], worn: { head: string|null, face: string|null, neck: string|null } }` |
| Buying | Allowed when the item is a shop item, not owned, and `balance ≥ price`. It is worn right away (replacing that slot) |
| Wearing | Tapping an owned or unlocked item wears it; tapping the worn item takes it off |
| Growth look | scale of the drawing around its bottom center: small 0.78, medium 0.9, large 1 |
| Growth news | The stage summary says `grew` when the stage's stars move `total` across 30 or 100; the summary says `special` when a world was just completed |
| Closet layout | The character (size 150, dressed) on top, then three sections (head, face, neck), each a grid of item tiles with the item drawing, its price or ✓ (owned) / 👕 (worn) / 🔒 (special not yet unlocked) |

## Review Focus

1. **Buying without enough stars, buying twice, buying a special item, or an unknown id:** nothing changes. *Test: Task 2.*
2. **Spending stars must not shrink the character:** growth depends on `total` only. *Test: Task 1 and Task 2.*
3. **Old or broken saved closets** (missing, unknown ids, a worn item that is not owned, a worn item in the wrong slot): loading cleans them, never a crash. *Test: Task 1.*
4. **A worn special item whose world is not complete** (tampered data): it is not drawn and cannot be worn. *Test: Task 1 (`wornItems`) and Task 2.*
5. **Items drawn on every character** stay inside the 100×100 canvas at every growth size. *Test: Task 3 (render each item on each character at each growth).*

---

### Task 1: Closet engine

**Files:** Create `src/engine/closet.js`, `src/engine/closet.test.js`

**Interfaces:**
- Consumes: `isWorldComplete` (phase 3)
- Produces:
  - `SLOTS = ['head', 'face', 'neck']`
  - `ITEMS: { id, slot, price, world? }[]`: the 12 shop items in the order of the Decisions table, then the 3 specials (with `world`, without `price`).
  - `itemById(id) → Item | undefined`
  - `GROWTH_AT = { medium: 30, large: 100 }`; `growthOf(total) → 'small' | 'medium' | 'large'`
  - `createCloset() → { owned: [], worn: { head: null, face: null, neck: null } }`
  - `isUnlocked(closet, journey, id) → boolean`: shop items when owned; specials when their world is complete.
  - `normalizeCloset(raw) → Closet`: `owned` keeps known shop item ids, deduplicated; `worn[slot]` keeps a known item id of that slot that is owned or special, else `null`.
  - `wornItems(closet, journey) → { head, face, neck }`: the worn ids that are unlocked right now, else `null`.

- [ ] **Step 1: Write the failing tests:**
  - `ITEMS` has 12 shop items with prices and 3 specials with `world`; every slot has at least 3 shop items; ids are unique.
  - `growthOf`: 0 and 29 small, 30 and 99 medium, 100 large.
  - `isUnlocked`: a shop item only when owned; `leafCrown` only when forest has 30 stages.
  - `normalizeCloset(null)` gives `createCloset()`; `{ owned: ['cap', 'cap', 'bogus', 'leafCrown'], worn: { head: 'cap', face: 'cap', neck: 'scarf' } }` gives owned `['cap']`, worn head `cap`, face `null`, neck `null`.
  - `wornItems` drops a worn special whose world is not complete.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement `closet.js`.
- [ ] **Step 4:** Run `npm test` (passes) and `npm run lint` (clean).
- [ ] **Step 5:** Commit: `git commit -m "Add closet engine: item catalog, growth by all-time stars, ownership rules"`

---

### Task 2: Closet on profiles, buying and wearing, growth news

**Files:** Modify `src/engine/state.js`, `src/engine/state.test.js`, `src/engine/navigation.js`, `src/engine/navigation.test.js`

**Interfaces:**
- Consumes: Task 1
- Produces:
  - `Profile` gains `closet`. `addProfile` sets `createCloset()`; `normalizeState` sets `normalizeCloset(p.closet)`.
  - `buyItem(state, profileId, itemId) → { ok: true, state } | { ok: false, error: 'unknown' | 'special' | 'owned' | 'not-enough-stars' }`: pays `price` from `balance` (never `total`), adds to `owned`, wears it.
  - `toggleWear(state, profileId, itemId) → AppState`: when unlocked, wears it in its slot, or takes it off if it is already worn there; otherwise returns the same state.
  - `stageReward` (phase 3) also returns `grew: boolean` (growth of `total` before vs after paying) and `special: string | null` (the special item id when `worldComplete`).
  - `Screen` gains `{ name: 'closet', profileId }`; `backTarget` of it is home.

- [ ] **Step 1: Write the failing tests:**
  - A new profile has an empty closet; a phase-3 profile without `closet` loads with an empty one.
  - Buying `cap` (15) with balance 20 and total 50: balance 5, total 50, owned `['cap']`, worn head `cap`.
  - Buying with balance 9 for `partyHat` (10) gives `not-enough-stars` and the same state object; buying `cap` twice gives `owned`; `leafCrown` gives `special`; `nope` gives `unknown`.
  - `toggleWear` on a worn item takes it off; on an owned item of a filled slot replaces it; on a not-owned item returns the same state; on `leafCrown` works only when forest is complete.
  - `stageReward` gives `grew: true` when total goes 28 → 31, `false` for 31 → 34; `special: 'leafCrown'` on finishing forest stage 30.
  - `backTarget({ name: 'closet', profileId: 'a' })` is home.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL on the new tests only.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test` (passes) and `npm run lint` (clean).
- [ ] **Step 5:** Commit: `git commit -m "Store the closet on each profile; buy and wear items; report growth and special items"`

---

### Task 3: Item drawings and a dressed, growing character

**Files:** Create `src/art/items.jsx`; modify `src/art/Character.jsx`, `src/art/Character.test.jsx`

**Interfaces:**
- Consumes: `ITEMS`, `growthOf`, `wornItems` (Task 1)
- Produces:
  - `ItemDrawing({ id })`: SVG elements (no `<svg>` root) drawn around (0,0) in sticker style (`#2f2f2f` 3-4 width outline, flat palette colors), about 40 units wide; class `item item-<id>` on its root `<g>`.
  - `ItemIcon({ id, size })`: a standalone `<svg viewBox="-25 -25 50 50">` showing one item (for closet tiles).
  - `Character({ id, size, growth = 'large', worn = {} })`:
    - Draws the character inside `<g transform="translate(50 95) scale(s) translate(-50 -95)">` with `s` from the Decisions table.
    - Draws each worn item at the character's anchor for that slot: `ANCHORS = { cat: { head: [50, 22], face: [50, 43], neck: [50, 66] }, dino: { head: [52, 33], face: [65, 58], neck: [52, 86] }, robot: { head: [50, 26], face: [50, 42], neck: [50, 67] }, owl: { head: [50, 24], face: [50, 45], neck: [50, 64] } }`. Head items sit with their bottom at the anchor; face items centered on the eyes; neck items centered.
  - `lookOf(profile) → { growth, worn }` in `src/engine/closet.js` (from `stars.total` and `wornItems`), used by every screen.

- [ ] **Step 1: Write the failing tests** in `Character.test.jsx`:
  - With `worn={{ head: 'crown', neck: 'scarf' }}` the markup contains `item-crown` and `item-scarf`, and not `item-sunglasses`.
  - `growth="small"` contains `scale(0.78)`, `growth="large"` contains `scale(1)`.
  - Every item renders on every character without throwing (15 × 4).
  - `lookOf` for total 45 with worn `cap` gives `{ growth: 'medium', worn: { head: 'cap', face: null, neck: null } }`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Check by eye in the browser that items sit right on all 4 characters (Task 4 does this).
- [ ] **Step 4:** Run `npm test` (passes) and `npm run lint` (clean).
- [ ] **Step 5:** Commit: `git commit -m "Draw closet items and dress the character; scale it by growth"`

---

### Task 4: Closet screen, Home, and the look everywhere

**Files:** Create `src/screens/Closet.jsx`; modify `src/copy.js`, `src/screens/Home.jsx`, `src/screens/Stage.jsx`, `src/screens/WorldPath.jsx`, `src/screens/FreePractice.jsx`, `src/App.jsx`, `src/screens/screens.css`, `src/screens/screens.test.jsx`

**Interfaces:**
- Consumes: Tasks 1-3; `ConfirmDialog` (phase 1)
- Produces:
  - `CLOSET_COPY` in `src/copy.js`:
    - `closet: '👕 ארון'`
    - `title: 'הארון שלנו'`
    - `slots: { head: 'על הראש', face: 'על הפנים', neck: 'על הצוואר' }`
    - `buyConfirm: 'לקנות ב-{price} ⭐?'`
    - `buy: 'לקנות'`
    - `cancel: 'ביטול'`
    - `needMore: 'עוד {n} ⭐ ונוכל לקנות!'`
    - `specialLocked: 'פריט מיוחד: מסיימים את עולם {world}'`
    - `worlds: { forest: 'היער', sea: 'הים', space: 'החלל' }`
    - `grew: 'הדמות שלנו גדלה! 🌱'`
    - `special: 'קיבלנו פריט מיוחד לארון! 🎁'`
    - `itemLabels`: a Hebrew name per item id (used as each tile's `aria-label`).
  - `Closet({ profile, onBuy(itemId) → error|null, onWear(itemId), onBack })`:
    - Top bar: back button, title, star counter `⭐ balance`.
    - The dressed character (size 150, with growth).
    - A section per slot with tiles (buttons, ≥ 64px): item icon, then `✓`/`👕`/price/`🔒`.
    - Tapping an unlocked item calls `onWear`. Tapping a shop item not owned opens `ConfirmDialog` with `buyConfirm` when affordable, else shows `needMore` in a bubble. Tapping a locked special shows `specialLocked` in the bubble.
  - `Home` gains a `closet` button between journey and free practice (`onCloset`), and shows the character with `lookOf(profile)`; the hero size follows growth: small 120, medium 150, large 180.
  - `Stage`, `WorldPath`, `FreePractice` show the character with `lookOf(profile)`. The stage summary adds `grew` and `special` lines from `stageReward`.
  - App routes `closet`: `onBuy` runs `buyItem` and returns its error; `onWear` runs `toggleWear`; back goes home.

- [ ] **Step 1: Write the failing tests** in `screens.test.jsx`:
  - `Home` contains `ארון`.
  - `Closet` for balance 12 with `cap` owned and worn: 15 tiles (`class="item-tile`), one tile marked `👕`, the `crown` tile shows `60`, three tiles show `🔒`, and the character markup contains `item-cap`.
  - `itemLabels` has a label for every item id (in a copy test).
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test` (passes), `npm run lint` (clean) and `npm run build` (succeeds).
- [ ] **Step 5: Manual check** with `npm run dev`:
  - Give the profile 80 stars in localStorage: Home shows the medium character.
  - Buy a hat, glasses and a scarf: the balance goes down, Home still shows medium (total unchanged), and the items sit right on all 4 characters (switch character in the form).
  - Tap the worn hat: it comes off. Try an item that costs more than the balance: the `needMore` bubble shows.
  - Set forest to 30 finished stages: `leafCrown` unlocks and can be worn.
- [ ] **Step 6:** Commit: `git commit -m "Add the closet screen and show the dressed, growing character everywhere"`

---

### Task 5: Android build

- [ ] **Step 1:** `npm run build:android`, then `cd android && ./gradlew assembleDebug`. Expected: BUILD SUCCESSFUL.
- [ ] **Step 2:** If a phone is connected, install the APK; otherwise ledger that the phone check is deferred.
- [ ] **Step 3:** Restore line-ending-only changes the sync makes to `android/*.gradle` files.
