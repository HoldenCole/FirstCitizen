# Living history, postings, look: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Gracchan crisis of 133 BC playable through an arc engine, deepen staff postings abroad, and give big moments a scene look of their own.

**Architecture:**
- A data-driven arc engine (`engine/arcs.ts`) schedules stages by date, then either pushes an event or logs an absent line, and keeps `s.arcs`.
- Arc events are ordinary `EVENTS` entries with an `arc` tag that the event modal renders as a scene.
- The posting content is new `ACTIONS` and `EVENTS` in `engine/postings.ts`.

**Tech Stack:** TypeScript (strict), Preact, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-16-living-history-postings-look-design.md`

## Global Constraints
- `src/engine/**` must not import from the UI or use `Math.random`. Use `rand`, `chance` and `pick` from `engine/rng.ts`.
- New state stays optional. `SAVE_VERSION` stays at 11.
- Player-visible results come from the `fx.*` helpers. Every risky option has a `hint` with its odds.
- Tiberius Gracchus dies in 133 whatever the player does.
- Before committing, run `npm run typecheck`, `npm test`, `npm run sim` (it must not crash) and `npm run release`.

## Review Focus
- **An old save with no `s.arcs`, loaded after 133:** the arc must not fire retroactively. Test: a state at -130 with no arcs runs 12 months, and no Gracchan event is pending.
- **The player is a child, or in the ranks, in 133:** there are only log lines, no events, and the stance reads "away". Covered in the Task 2 test "absent".
- **The player is Tiberius' kinsman, or the player's house is the Sempronii:** this must not crash. Guard with `living()`, which excludes the player's family. If Tiberius is not living, the arc does not start.
- **A pending arc event whose premise is gone (the player died, was exiled or went abroad) when it is resolved:** `valid` discards it.
- **Two staff-post events in the same month:** the cooldowns keep it to one.

---

### Task 1: The arc engine

**Files:**
- Create: `src/engine/arcs.ts`
- Modify:
  - `src/engine/types.ts`: add `arcs?: Record<string, ArcState>` on `GameState`.
  - `src/engine/events.ts`: add `arc?: { id: string; stage: number; of: number }` to `EventDef`.
  - `src/engine/turn.ts`: call `arcsMonthly`.
  - `src/engine/contemporaries.ts`: skip `arcScripted(s, hist)`.
- Test: `tests/arcs.test.ts`

**Interfaces (Produces):**
- `interface ArcState { stage: number; tally: number; stances: string[]; done?: boolean }`
- `interface ArcStage { year: number; month: number; eventId: string; present: (s) => boolean; absent: (s) => string; after?: (s) => void }`
- `interface ArcDef { id: string; title: string; start: (s) => boolean; stages: ArcStage[]; scripted?: string[] }`
- `ARCS: Record<string, ArcDef>`
- `arcsMonthly(s): void`
- `arcState(s, id): ArcState | undefined`
- `takeSide(s, arcId, d: number, stance?: string): string`. It adds to the tally, records the stance in `stances` and `houseHistory`, and returns ''.
- `arcScripted(s, hist): boolean`. It is true while a running arc lists that `hist` key.

**Behaviour:**
- An arc starts only if `s.year`/`s.month` equals its first stage's date and `start(s)` is true. There is no retroactive start.
- Each month, the next stage fires when its date arrives. If `present(s)`, it pushes `{ eventId, ctx: {} }`. Otherwise it logs `absent(s)`. It then runs `after`.
- After the last stage, `done` is true.

- [ ] Step 1: Write the tests:
  - A fake arc with two stages fires its event at stage 1's date when present.
  - It logs when absent.
  - It never fires for a state that starts after stage 1.
- [ ] Step 2: Run them and see them fail.
- [ ] Step 3: Implement.
- [ ] Step 4: Run them and see them pass. Run typecheck.

### Task 2: The Gracchan arc

**Files:**
- Create: `src/engine/arcGracchi.ts`, which registers into `ARCS` and `EVENTS` and is imported by `turn.ts` beside `republicBeats`.
- Test: `tests/arcs.test.ts`

**Stages, as in the spec table:**

| Stage | Date | Event id |
|---|---|---|
| 1 | -133 m0 | `gr_bill` |
| 2 | m3 | `gr_veto` |
| 3 | m5 | `gr_treasure` |
| 4 | m6 | `gr_again` |
| 5 | m7 | `gr_capitol` |
| 6 | -132 m2 | `gr_trials` |
| Echo | -123 m1 | `gr_gaius` |

**Rules:**
- The echo is a separate arc, `gracchi_echo`, which starts if the arc state `gracchi` exists.
- Present means: an adult (16 or older), `inRome`, not exiled, no soldier, no staffPost, no command.
- Stage 5 kills Tiberius in `after`, using `killPerson(s, tib, ', clubbed to death on the Capitol ...')`. `scripted: ['tiberius']`.
- Stage 5, standing by Gracchus: death 8%, a wound (health −25) 30%, shown in the hint. Death goes through the existing player-death path: `killPerson` on the player, checked in `family.ts`.
- Stage 6, if the tally is above 0: an event to flee (the estates, a year away from Rome: `inRome` false and `flags.exileUntil`), defend (an oratory check, `fx.checkChance`), or recant (Populares −15). If the tally is below 0, there is a popularity hit only. If the tally is 0, nothing is pushed.

- [ ] Step 1: Write the tests:
  - Seeded gracchi start, the player forced to age 25 and in Rome: run -133 m0 to -132 m11, choosing option 0 each time. Expect 6 events seen, Tiberius dead exactly once, and `stances.length >= 5`.
  - Absent (the player has a staffPost): no events. The log has the Capitol line and the stance mentions away.
  - Echo: with tally > 0, `gr_gaius` is pushed in -123.
- [ ] Step 2: Implement and pass. Typecheck.

### Task 3: Stances on screen

**Files:**
- Modify: `src/ui/character.tsx`: a "Where you stood" list from every `s.arcs[*].stances`.

- [ ] Step 1: Render, and check in the browser.

### Task 4: Postings

**Files:**
- Create: `src/engine/postings.ts`, imported where `provinces.ts` is.
- Modify: `types.ts`: `StaffPost.role` adds `'tribune'`.
- Modify: `elections.ts` or the office-taking code: a military tribune in a war year is offered `tribune_posting`.
- Test: `tests/postings.test.ts`

**Actions** (visible only with `staffPost`):

| Id | Effect |
|---|---|
| `ride_frontier` | martial check, dignitas +2 to +4, wound 15% (hint) |
| `court_provincials` | clients +2 to +4, `provState.patronLean`; at 3 or more, the province names you patron |
| `write_to_rome` | popularity +1, influence +1, opinion +3 with the head of a chosen house |

**Events** (weighted only on a staff post, cooldown 12 or more):
- `post_embassy`
- `post_governor_ill`: command for a month, a martial check
- `post_hostage_prince`
- `post_ambush`: martial odds

- [ ] Step 1: Write the tests:
  - With a staffPost, the 3 actions are visible and run without throwing.
  - Without one, they are hidden.
  - A tribune posting sets `staffPost.role === 'tribune'` and `inRome === false`.
- [ ] Step 2: Implement and pass.

### Task 5: The scene look, and the everyday pass

**Files:**
- Modify: the component that renders pending events (find it with `grep -n "pending\[0\]" src/ui`). If `EVENTS[id].arc` is set, wrap it in `<div class="scene-card">`, with a header (a CSS sky and colonnade), the title "THE GRACCHAN CRISIS · II of VI", a large date, and the choices as cards with the hint underneath.
- Modify: `src/ui/styles.css`, for the scene styles and the everyday pass:
  - Softer card borders and shadows, more padding.
  - Top-bar labels lighter.
  - Hover lift on action rows.
- Check: Playwright screenshots of the scene and the overview before and after.

### Task 6: Verify, document, ship
- [ ] typecheck, tests, sim (no crash), release.
- [ ] A browser playthrough of the gracchi start into 133, with no console errors.
- [ ] PLAYTESTING Round 35, ROADMAP, and the DEPTH.md status.
- [ ] Commit and push to `claude/stoic-hopper-g92wlk`.
