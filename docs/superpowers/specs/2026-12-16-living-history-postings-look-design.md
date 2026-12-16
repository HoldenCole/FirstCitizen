# Living history, postings abroad, and the look of big moments: design

**Approved by the user** on 2026-12-16 ("Yes continue with those things"), after the short design in chat.

## Why
The user wants to playtest the game themselves before showing it on Steam. Six testers rated it 6/10. Their reasons: the history happens in the log, the years from 20 to 30 repeat the same clicks, and every screen looks the same. This round makes the first crisis of the default start something you live through, makes a posting abroad feel like being abroad, and gives big moments a look of their own.

## Goals
1. **An arc engine, with the Gracchan crisis of 133 BC as the first arc.** A crisis comes in stages over months. Each stage is a choice with odds, and the arc keeps a tally of where you stood. The outcome comes back in 132 (the trials) and 123 (Gaius Gracchus).
2. **Postings that feel like postings.** A year on a governor's staff has its own actions and events, and Rome's actions stay closed while you are away (they already are). A military tribune elected in a war year can serve with the legions abroad.
3. **The look.** Arc stages are shown as full scenes, distinct from the monthly report. There is also a light polish pass on the everyday screens.

## Non-goals (this round)
- A season's focus, ambitions, passing quiet years: these come next, from DEPTH.md bucket B.
- More arcs (Marius and Sulla, the Catilinarians, the Ides): the engine is built so they are mostly writing. They come later.
- Balance tuning (on hold, the user's call).
- Steam, a desktop build, Unity. The game stays a web game. A Steam build can wrap it later, with no rewrite.

## Anti-goals
- History must not bend for a single player. Tiberius still dies in 133, and the player's choices decide *their* fate and memory, not his.
- No choice without its odds (a CLAUDE.md rule).
- No save break: new state is optional, and SAVE_VERSION stays at 11.

## Approaches considered
- **A. A data-driven arc engine (chosen).** An `ArcDef` lists stages: date, who is eligible, the event to show, and what to log when you are not there. The state is `s.arcs[id] = { stage, tally, stances }`. New arcs are mostly data and writing, which matches how EVENTS and beats already work.
- **B. Hand-written beats in republicBeats.ts, like the Catiline debate.** This is quicker for one arc, but every later arc repeats the scheduling, the absent-player narration and the memory. Rejected.
- **C. A separate "story mode" screen.** This breaks the one-life loop and the month flow. Rejected.

## Design

### Arc engine (`src/engine/arcs.ts`)
- **`ArcDef`:**
  - `id`, `title`, a `when` window, and a guard (the scenario reached it, the key men are alive).
  - `stages[]`, each with:
    - `year` and `month`
    - `present(s)`: are you there and old enough to take part?
    - `eventId`
    - `absent(s)`: a log line when you are not there
    - `after(s)`: the world's side of history at that stage
- **State:** `s.arcs?: Record<string, { stage: number; tally: number; stances: string[] }>`, optional. A negative tally means the Senate's side and a positive one the reformers'.
- **Monthly:** `arcsMonthly(s)` runs alongside `republicBeats`. It advances a stage when its date comes. A stage the player is there for pushes its event. Otherwise it logs the absent line.
- **Event marking:** arc events carry `arc: { id, stage, of }` on `EventDef`, so the UI can show them as a scene.
- **Stances:** each option records a stance sentence, for example "Stood with Nasica on the Capitol, 133 BC". It goes into `stances` and the house history, and the character screen lists it.

### The Gracchan arc (133–132, echo in 123)
| Stage | Date | Scene | Choices |
|---|---|---|---|
| 1 | Jan 133 | The land bill | Speak for it, speak against it, keep away |
| 2 | Apr 133 | Octavius' veto, and the vote to depose him | Back the deposition, defend the veto, stay out |
| 3 | Jun 133 | Attalus' treasure, and the land commission | Ask a place under the commissioners, denounce the use of Pergamum's gold, nothing |
| 4 | Jul 133 | Tiberius stands again | Canvass for him, denounce it as tyranny, stay home |
| 5 | Aug 133 | The Capitol. Nasica: "Let those who would save the Republic follow me." | Stand by Gracchus (a death or wound roll, with the odds shown), follow Nasica (blood on your hands), shut your door |
| 6 | 132 | Popillius' court tries the Gracchani; Nasica is sent to Asia | If you stood with Gracchus: flee to your estates, defend yourself (odds), or recant. If you followed Nasica: the crowd's hatred |
| Echo | 123 | Gaius Gracchus is tribune | His brother's friends are called to him (standing, an ally). His brother's killers are hunted (a prosecution, with the odds) |

- **Standing:** each choice moves your standing with the Optimates and the Populares, and your popularity or dignitas, through the fx helpers.
- **Tiberius' death:** stage 5 kills him. `contemporariesMonthly` skips him while the arc is running, so there is never a second death.
- **Who takes part:**
  - Stages 1 to 4 need an adult in Rome.
  - Stage 5 needs an adult in Rome. A senator sees the Senate version; others see the crowd version.
  - Away or a child: a log line from Rome. The stance becomes "Away in Spain when Tiberius died".

### Postings
- **New staff-post actions** (only while on a governor's staff):
  - *Ride the Frontier*: martial, a renown and dignitas gain, a wound risk with odds.
  - *Court the Provincials*: clients, and an inclination to name you patron of the province.
  - *Write to Rome*: keeps your popularity from sliding, and gives influence with one house.
- **New posting events** (weighted only on a staff post):
  - A city's embassy.
  - The governor falls ill and you command for a month.
  - A hostage prince in your care.
  - Ambush on the road.
- **Military tribune in a war year:** an offer to serve with the legions in the war's province, using the staff-post machinery with role `tribune`.

### The look
- **The scene treatment** (arc events and the big beats):
  - A full-width dark panel with a painted-style header in CSS (sky gradient, a colonnade silhouette).
  - A large date, and the arc name with "stage n of m".
  - Choices as cards, with the odds in a plain line under each.
- **The everyday pass:**
  - Quieter card borders and more breathing room.
  - A clearer top bar: values grouped, labels lighter.
  - A consistent heading rhythm, and hover states.
  - The palette stays the same (parchment, red, gold).

## Checks
- Unit tests: the arc runs to its end under a seeded game, both present and absent; Tiberius dies once; stances are recorded; the 123 echo fires for the right side.
- `npm run sim` must show no crashes. A playthrough of the gracchi start through 133 in the browser, with screenshots of a scene.
- Update docs/DEPTH.md, docs/PLAYTESTING.md and docs/ROADMAP.md.

## Left to the builder
The exact wording, numbers in the existing ranges, CSS details, and which events go where.
