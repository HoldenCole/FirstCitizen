# Where the depth comes from next

Six independent strategy players rated the game 6, 6, 6, 6, 6 and 5 out of 10 (PLAYTESTING Round 33). They all agreed on two things:
- **The quality is there.** The writing is praised. The odds are honest. Several screens are singled out: the election breakdown, the law-drafting screen, the Senate debates, the rival houses.
- **What you do from month to month is shallow and repetitive.** Most months are the same three clicks. The world rarely pushes back. The great moments of each age happen in the log.

This document sorts what to build next into four broad buckets. Each bucket lists:
- the evidence for it from the six reports
- what the player should feel
- what we already have to build on
- the pieces, sized small, medium or large
- a first milestone that proves the idea

The small fixes from their reports are already done (Rounds 33 and 34). This document is about depth.

| Bucket | What the player should feel | Raised by | First milestone |
|---|---|---|---|
| **A. Living history** | "I was there, I took a side, and it cost me." | 6 of 6 | The Gracchan crisis of 133 BC as a playable chain |
| **B. A month that matters** | "Every month I make a real choice, and my life goes somewhere." | 6 of 6 | Postings that take you out of Rome, and a season's focus instead of three clicks |
| **C. A world that pushes back** | "Rome resists me, and winning is earned." | 5 of 6 | Named rival candidates, the tribune's veto, and charges you must answer |
| **D. People and memory** | "These people remember me, and I remember them." | 4 of 6 | Recurring named people from events, and opinion breakdowns |

**Status (Round 41):** A's arc engine and seven arcs are built (Hannibal in Italy, Tiberius Gracchus, Gaius Gracchus, Sulla, Catiline, the Ides of March, the Year of Four Emperors), with stances on the character screen. B is built: postings, a standing focus, quiet years, ambitions and the lesser offices. C has named rival candidates, feuds that take work, civil suits, the veto and the backlash (Round 39); its money curve waits on tuning. D is built: recurring named people, kin with ambitions, opinion tips and a per-save memory of lines (Round 40).

**Round 43:** six new raters scored 7, 7, 7, 6, 6 and 6 (average 6.5, up from 5.8). History arcs is now the best-rated segment (7.7). The weakest are courts (3.8), the endgame and money (4.2), and war and family (4.8). See `docs/BENCHMARK.md` for each segment, the benchmark against other games, and the next depth ranked.

Recommended order: A and B together first, then C, then D. A and B were raised by every player, and B also has the most cheap wins. D runs alongside the others: much of it is writing.

---

## A. Living history: the age's crises as stories you play

**Evidence.**
- Every player noted that Tiberius Gracchus' death in 133 was a single log line, in the start billed as "The Gracchan Age". There was no event and no side to take.
- The Catilinarians in the 63 BC start were the same, by the history buff's account.
- "History happens off-screen" was the most common sentence across the six reports.

**The feel.** The age's defining crisis comes to you, over months. You are asked to take a side, sometimes at risk of your life. What you did comes back years later.

**What we have.**
- Year-exact history beats: `republicBeats.ts`, `imperialBeats.ts`, `era.ts` (the Rubicon).
- Fated careers for the famous men (`data/contemporaries.ts`).
- The Senate and its motions, the courts, the proscription event, and memory on houses (`remember`).

**Pieces.**
- **An arc engine (M).** An arc is a crisis in stages. Each stage has:
  - a date window and a condition to begin
  - one or more events with sides
  - a running tally of where you stood
  
  Each arc ends in one of several outcomes, and the outcome feeds back into the world, your houses and the famous men. It is data-driven like EVENTS, so writing a new arc is mostly writing.
- **The Gracchan arc, 133 BC (L, the template):**
  1. The land bill.
  2. Octavius' veto, and whether you back his deposition.
  3. The land commission.
  4. Tiberius standing again.
  5. The Senate meeting where Nasica calls on the senators to follow him, and the riot on the Capitol: stand with Gracchus, stand with Nasica, or keep away.
  
  Consequences:
  - The Gracchani and the Optimates remember you.
  - Gaius Gracchus in 123 looks for his brother's friends and his brother's killers.
  - Choosing the losing side can mean exile or death.
- **Further arcs, one per start (L each):**
  - Cannae and Fabius in 216.
  - Gaius Gracchus in 123–121.
  - Marius and Sulla in 88.
  - The Catilinarian debate in 63: Caesar's speech against Cato's, and your vote on the executions.
  - The Ides of March.
  - The Year of the Four Emperors, from the inside.
- **Your stance as a lasting record (S).** A sentence for each arc on the character screen and in the house history: "Stood with Nasica on the Capitol, 133."

**First milestone.** A 140 BC game reaches 133, and the player is pulled into the Gracchan crisis over 6–8 months with real choices and odds. A side taken in 133 matters again in 123.

---

## B. A month that matters: fewer clicks, weightier choices, a life that moves

**Evidence.**
- All six players described the years from 20 to 30 as Plead a Case, Take On Clients and Work at Your Calling, repeated for years.
- Five said that where you are doesn't matter: a military tribune in Spain still pleads in Rome.
- The lighter strategy player asked for a way to skip the quiet years.

**The feel.** A month offers one or two real decisions, not three routine clicks. The decade before the quaestorship has its own goals and places: a staff post in Spain, an embassy to Rhodes, a priesthood, a lawsuit that makes your name.

**What we have.**
- The soldier start, which already works this way. Players called it the best part: camp-only actions, a stance, battles with odds.
- Governorship and command screens, courses abroad, the calling (career) system, and ventures.
- "Repeat last month" (Round 34), a stopgap that cuts the clicking.

**Pieces.**
- **Postings that move you (M).** Being military tribune or legate, serving on a governor's staff, or going on an embassy takes you out of Rome:
  - Rome's actions close.
  - The posting's own actions and events open: the march, the siege, the legate's favour, the local grandees.
  - You come home with what you earned there.
  
  This reuses the soldier start's camp structure.
- **A season's focus (M).** Instead of three clicks a month, you set a focus for a season (courts, clients, study, trade, the Forum) and the routine runs itself. Actions are kept for real choices. This replaces most of the busywork and keeps the numbers.
- **Ambitions with milestones (M).** Personal goals you choose, each with visible progress and a reward. Examples:
  - "Prince of the bar": win 20 cases, three of them against senators.
  - "Bring the Metelli to my side."
  - "Build a basilica in my name."
  - "Avenge my father."
  
  They give the gap years a purpose, and their milestones bring events with them.
- **Passing quiet years (S).** "Spend two years at your estates, at Rhodes, or on your career" resolves the time with a summary. Anything important still interrupts.
- **Priesthoods and the lesser offices (M).** Positions open before the quaestorship that carry duties and rewards:
  - augur
  - the minor magistracies, the vigintisexviri
  - a legate's command
  - a seat on the land commission

**First milestone.** A tribune's year in Spain is played in Spain. A 20-year-old can set a focus and pick an ambition. A tester's decade from 20 to 30 no longer reads "the same three clicks".

---

## C. A world that pushes back: opposition, risk and a money curve that bends

**Evidence.**
- **No opposition:**
  - A Gracchan agrarian law passed 34–1, with no veto and no backlash.
  - Elections sat at 96–100%.
  - A twenty-year blood feud ended with four banquets.
  - Charges against you resolve themselves ("He finds no charge that will stick").
- **Money:** army-supply ventures return about 9% a month, money buys dignitas and elections, and by year 3 money stopped mattering. This was raised by the min-maxer and the 4X and lighter strategy players.

**The feel.** Rome resists you:
- Rivals have names and campaigns.
- Radical laws make enemies and riots.
- A charge against you is a trial you must fight.
- Wealth is power, but buying power is risky and visible.

**What we have.**
- Rival houses with plans, and feuds.
- The courts and trials, and the election model with its breakdown.
- Faction standing, laws with stances, plebeian unrest, and the ventures and properties.

**Pieces.**
- **Named rival candidates (M).** Each race has two or three named opponents who:
  - canvass, win endorsements and bribe
  - can be met, outbid, or prosecuted for ambitus
  - show up in the breakdown as people, not a number
- **The veto and the backlash (M):**
  - A tribune's or colleague's veto, with odds shown.
  - Riots, prosecutions and murder plots in proportion to how radical the law is.
  - Ties into bucket A: the Gracchi are the template.
- **Charges you answer (S–M).** A rival's charge becomes your trial. The choices are defend yourself, hire an advocate, or bribe, using the trial screens we already have.
- **Feuds that take work (S).** Reconciliation needs an offer the other house values, such as a marriage, a favour, a vote or a public apology. Banquets alone are not enough.
- **The money curve (M):**
  - Venture returns fall as you stake more, and the stakes and risks grow together.
  - Upkeep rises with rank.
  - Money turns into power through channels that carry risk: bribery that can be exposed, loans that make senators your debtors, games that fall flat.
  
  This touches balance, which is on hold, so it waits for your go-ahead on tuning.

**First milestone.** Elections are contested races against named men, and a quarter are lost. A radical law draws a veto or a riot. A rival's charge leads to a trial you play. The money engine no longer beats every other strategy.

---

## D. People and memory: characters who act, text that does not repeat

**Evidence.**
- The Crusader Kings player wanted a relationship web and to see why opinions are what they are, plus kin who act on their own.
- The narrative player wanted follow-ups from named people: the poet you sponsored, the client you saved, the thugs you hired.
- Four players listed lines and events they had read word for word, again and again.

**The feel.** The people you meet come back. Your family has its own ambitions. Each text reads fresh across a whole life.

**What we have.**
- Character windows and opinions with remembered causes (`withCause`).
- Kin events, the wife's salon, and children's schooling.
- The `vary` helper and bigger text pools (Rounds 31–34).

**Pieces.**
- **Opinion breakdowns (S).** A tip on any opinion that lists its causes, with their weights and how they decay.
- **Recurring named people (M).** Events that create a person, such as a client, a poet, a freedman, an informer or a centurion, keep him. He comes back later with a favour, a debt, a betrayal or a request.
- **Kin with ambitions (M):**
  - Sons who stand for office and ask for your support.
  - A wife whose salon makes its own moves.
  - A brother who resents you.
  
  Each is a small set of events driven by that person's own goal.
- **A per-save memory of lines (S).** A text pool remembers which lines this save has shown, and draws unseen ones first. More event chains, fewer one-offs.

**First milestone.** At least three people from early events come back unprompted within ten years. Every opinion can be explained on hover. A 60-year life shows no flavour line more than twice.

---

## How we'll know

After each milestone, run the same six playtesters again: fresh agents, the same personas, no access to the code. Compare the ratings and their complaints with Round 33. The aim is for:
- "the history happens offscreen" and "the same three clicks" to disappear from their reports
- the ratings to move from about 6 to 7–8
