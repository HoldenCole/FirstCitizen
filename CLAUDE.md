# First Citizen — notes for AI agents

## Working style
- Do whatever the work needs without asking: required checks (`npm run sim` after gameplay changes, tests, release), fixing what you broke or left half-done, and closing gaps in balance or test coverage. Ask only about optional additions, or a decision that is genuinely the user's.

## Commands
- `npm run typecheck` — must pass (strict TS, no unused locals)
- `npm test` — vitest; includes `tests/sim.test.ts` which runs bot games (SIM_N env controls size)
- `npm run sim` — full balance table (prints a console table per persona/background)
- `npm run release` — builds `dist/` and the single-file `play/index.html`. **Run before committing** so the in-repo play link stays current.

## Architecture rules
- `src/engine/**` is pure simulation: never import from `src/ui`, never use `Math.random` (use `rand(s)` from `engine/rng.ts`; the RNG state lives in `GameState.rng`). `Math.random` is only allowed for the new-game seed.
- All game state is plain JSON in `GameState` (save = `JSON.stringify`). If you change its shape, bump `SAVE_VERSION` in `engine/newgame.ts` and add a migration step in `engine/game.ts#migrate`.
- Effects that the player sees should return text built from `engine/effects.ts` helpers (`fx.money(s, -100)` etc.) so results always state numbers.
- Every risky choice should expose its odds (`hint` on event options, `odds` on actions).

## Adding content
- **Event:** add to `EVENTS` in `engine/events.ts` (or `eraEvents.ts`). Random events need `weight(s)` (0 = ineligible) and `cooldown`. Context values go in `ctx` (fill them in `pickRandomEvent`). Use `valid` if the premise can vanish while pending.
- **Action:** add to `ACTIONS` in `engine/actions.ts` (or push from `eraActions.ts`). Use `visible` to hide, `blocked` to explain why it is disabled, `arg` for target pickers.
- **Law:** add to `LAWS` in `data/laws.ts` with faction `stance`, `plebs`, `onEnact`/`monthly` world deltas and an `effectsText`.
- **Famous man:** start-date lists are in `data/contemporaries.ts`; men between start dates go in `data/interludes.ts` (`INTERLUDES` gives the seat year). Keys must be unique across all lists. `reign` makes him the heir when the throne falls empty near that year.
- **Calling / venture / course:** `CALLINGS` and `VENTURES` in `data/trades.ts` (run by `engine/commerce.ts`); `COURSES` in `data/schools.ts` (run by `engine/education.ts`, whose small helpers feed each course's lasting effect into the system it touches).

## Balance
**Tuning is on hold (user's call):** still run `npm run sim` after gameplay changes to catch crashes and big regressions, but don't spend effort pulling numbers into the bands below (e.g. careerist praetor at ~85%) until the user asks.

After gameplay changes run `npm run sim` and compare with the table in `docs/PLAYTESTING.md`. Healthy targets (careerist bot, 60 years): ~90% reach quaestor, ~60-80% praetor, ~40-65% consul around age 42; some elections lost; stability drifts into crisis over decades in some but not all games; becoming Princeps is rare and earned.
