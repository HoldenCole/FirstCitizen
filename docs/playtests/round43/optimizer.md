# First Citizen: optimizer / min-maxer report

Played about 75 in-game years over 3 lives, all driven through Playwright:
- **Build A:** Equestrian New Man (Ambitious, Charismatic), age 16, Normal, 140 BC. 140 to 112 BC.
- **Build B:** Old Patrician (Ambitious, Charismatic), age 16, Normal, 140 BC. 140 to 114 BC.
- **Build C:** Son of the Subura, boy of ten, 63 BC. About a year of boyhood.

My full log is in `notes.md`.

## 1. Overall rating: 7/10

> "A deep, honest Roman career sim. It shows you every number, and then lets you farm the extortion court like a slot machine. I'd pay $20 today, and $30 once prosecution and exile have real teeth."

## Dominant strategy found (headline)

**Serial prosecution from age 20.**

- **How it works:**
  - Open "Prosecute a Senator" and accuse whoever is at the top of the list (sorted by dignitas).
  - Hire the famous advocate. He cost 4-12k in the early game, and his fee later grows with your wealth.
  - Repeat every month.
- **Build A:** a 20-year-old unknown knight went 21 wins and 4 losses in 18 months.
  - Dignitas went from 13 to 571, higher than any man in Rome.
  - Popularity was pinned at 100.
  - His victims included Scipio Aemilianus (47% odds), the Pontifex Maximus Scipio Nasica, and the man he was serving under as military tribune.
- **Build B:** the patrician did it with only 18k starting cash. He went 6 for 6 in his first 6 months, and dignitas rose from 38 to 239.
- **Why it has no downside:**
  - Exile does not remove the man. I convicted Nasica, Claudius Pulcher, M'. Sempronius Gracchus, Marcius Censorinus and Livius Drusus **twice each**.
  - Men I had exiled became consuls (125 BC) and Princeps Senatus (131 and 128 BC).
  - Nasica, whom I exiled in Aprilis 133, led the mob that killed Tiberius Gracchus four months later.
  - Victims sometimes ended up with *more* dignitas: one of them reached 647.
- **The second half of the trick:** in an election year, prosecuting a rival *candidate* removes him from the field. In 113 I removed three consular rivals and climbed from 7th to 2nd in the projection.

**How fast each build reached consul:**

| Build | Tribune of the Plebs | Quaestor | Praetor | Consul |
|---|---|---|---|---|
| A, new man | 28 (won 4th) | 30 (1st try) | 39 (1st try) | Lost at 42 and 43, then exiled for bribery at 44. Not consul before about 47 |
| B, patrician | Not allowed | 28 (1st try) | Lost at 37, won at 38 | **Elected at 41**, the earliest the rules allowed, at the head of the poll |

What decided the consulship was the election breakdown, not the money:
- **Patrician:** started his consular campaign at strength 96, with Ancestry +14 and Nobilitas +6.
- **New man:** started at 65, with "Novus homo, the nobles close ranks" −8.

**Where the world does push back, and it is good:**
- Dignitas in the election maths is capped at about +25.
- 300k of largesse bought only +10 strength.
- Canvassing gets weaker the more you do it.
- Every campaign with largesse brought a bribery charge right after the vote. One of them convicted me at 88% odds: a 184k fine and 3 years in Massilia.
- Influence is capped by rank, so buying clients doesn't snowball.
- Rival houses "Move" against you: lawsuits, marriage alliances against you, spies, mockery, clients poached.

**Economy:**
- Ventures pay about 45% expected profit per half-year, but you get only 3 slots and nothing sails November to March.
- Callings (Advocate) are strong passive income.
- The real money break is **"Squeeze the Province"**: about 600k from Sicily in 7 months. The only pushback was one extortion trial, which I bribed my way out of for 191k.

**After I understood the systems:**
- Elections stayed interesting all the way up.
- The courts stopped being interesting at about age 21.

## 2. Benchmark

- **Crusader Kings III**
  - **Behind** on dynasty, character AI and the map.
  - **Level or ahead** on how clearly the game explains itself: every odds figure and every term in the election maths is shown. CK3 hides much more.
  - **Ahead** on handcrafted history (the Gracchan arc is excellent).
- **Old World**
  - **Level** on event writing, and on characters who remember what you did.
  - **Behind** on decisions that pull against each other. In Old World, orders are scarce and every choice costs something. Here, three actions a month plus "Pass the time" removes most tension once you have a routine.
- **Stellaris**
  - **Behind** on emergent galaxy-wide politics and late-game crises.
  - **Level** on the scripted "story pack" feel of the crises.
- **Civilization VI**
  - Different genre. FC is **ahead** on narrative and **behind** on clear win conditions and "one more turn" pacing.
- **Football Manager**
  - FM's transparency of player attributes is matched by FC's election breakdown table, so **level** there.
  - **Behind** on depth of individual people. FC's senators are mostly names with a dignitas number.

## 3. Per-segment depth ratings

1. **Childhood & youth: 6.** Boyhood actions (Play with Other Boys, Watch the Forum, courses), and friendships with future great men ("swear brotherhood on a stolen fig"). Ages 16 to 20 are mostly waiting: prosecuting and pleading are age-locked, so you study or pass the time. CK3's childhood is deeper. FC's is more charming.
2. **The month loop & actions: 6.** Plenty of actions, every one with its odds shown, and diminishing returns on most of them (rhetoric, following a great man, pleading). But "Pass the time" plus a focus lets you skip whole decades, and between elections the best play is to skip. Old World makes every order matter. FC does not.
3. **Elections & campaigning: 8.** The best system in the game: an itemised strength table, a projected field, rival smears and their bribery agents, the bribery-exposure risk, repulsa penalties, the novus homo penalty. Its weak spot is that you can prosecute rivals out of the race.
4. **Senate, laws & politics: 6.** The Senate shows each faction's stance, the debate speeches, odds to persuade, lobbying, the veto, and laws that warn of a backlash. As tribune, though, "Propose a Law" was blocked in 3 of 4 months by "another motion is before the House". Passing the grain law 34-1 felt free, apart from one mob at my door.
5. **Courts & trials: 4.** The system is rich (extortion, bribery and civil suits, advocates, jury bribes, preparation) but completely broken: exile is cosmetic, and odds are high even against the first men of Rome. The same "suit over your father's will" event repeated 8+ times. Victoria/Rome-style legal systems aside, nothing I've played has a better trial *interface*. The balance is the problem.
6. **Family & dynasty: 4** (barely reached). Marriage odds are shown transparently ("their house 104 against yours 67"). As a new man, almost every proposal was 3-26%. My one wife died 6 months after the wedding, and neither life produced an heir. Events kept talking about a wife or sons I didn't have. CK3 is miles ahead.
7. **Rivals, houses & people: 6.** Small characters remember you, and that is lovely: centurions you drank with arrive years later with veterans, a baker client returns as head of his guild, a poet you snubbed mocks you a decade on. Rival houses' "plans" show progress bars. Great men, though, are reset by exile, and blood feuds have little bite: "the Cornelii" split their votes for me while sworn to destroy me.
8. **War, command & provinces: 5.** Tribune postings, the "Whose army?" choice, frontier rides, and governor tools (edict, assizes, squeeze, legions, regard). I never commanded a battle as general. Squeezing is badly over-tuned. Total War or CK3 are far deeper on the military side.
9. **Money (callings, ventures, estates): 6.** Clear return figures, winter sailing limits, venture slots, upkeep, and property condition and decay. Ventures and callings far out-earn estates, and provincial extortion out-earns everything. I never felt short of money after age 25 in either build.
10. **Religion & festivals: 5.** A calendar of festivals (Lupercalia, Parentalia, Saturnalia, Megalesia), prodigies with "peace with the gods", pietas, a "neglect the gods" election malus. Mostly flavour choices. I didn't pursue priesthoods.
11. **History & story arcs: 8.** The Gracchan crisis is superb: the Land Bill, the Veto, Pergamum, the Capitol, the Reckoning, Gaius, the Aventine, the Temple of Concord. Choices have real stakes ("8% you are killed"). It is undercut when my own actions are ignored (the exiled Nasica on the Capitol).
12. **Endgame: 4** (I reached consul only). Consul duties (levy, agenda, laws) and the Decisions tab (Rubicon 1/5, Pact of Three 4/5, commentaries, earned name) suggest more. I didn't see the dictatorship or principate.
13. **Presentation: 7.** Clean parchment UI, readable, every number shown, a good "What next?" panel, and excellent prose. Weaknesses: a wall of log spam ("×12 Speak from the Rostra"), some wrong text pools, and a negative treasury (−3.95M) shown with no fanfare.

## 4. Top 5 things that would raise my score

1. **Make conviction and exile stick, and make prosecution cost something.** (Courts; Rivals; History) An exiled man should leave the Senate and the candidate pool for years, keep his house's hatred, and not hold office. Advocate cost and conviction odds should scale with the defendant's standing. Add an "informer/delator" reputation that lowers your own election and jury standing.
2. **Make the history arcs react to the player.** (History) If I exiled Nasica, someone else leads the mob, or the event changes. The same goes for posting a tribune under a general who has just been exiled.
3. **Add tension to the month loop.** (Month loop) Limit "Pass the time" while in office, give each focus a real cost, and add events you must resolve in person, so skipping a decade isn't the optimal play.
4. **Make family reachable for a new man, and keep event text in step with the family you actually have.** (Family) No "your wife dines with other men" or "train your sons" when you have neither. Offer cheaper or lower-house matches, and make heirs matter in the mid game.
5. **Rebalance the money sources.** (Money; Provinces) Squeezing a province should escalate: rising unrest, revolt, recall and an extortion court with real odds. Estates need a reason to exist next to ventures and callings.

## 5. Bugs

1. **Exile doesn't remove the senator.** Prosecute and convict a man. He is still on the Senate and prosecution lists the following months, and can be convicted again. This happened with Nasica (134 and 133), Claudius Pulcher (136 and 133), M'. Sempronius Gracchus (135 and 134), Marcius Censorinus (136 and 128), and Livius Drusus in build B (136 and 129). Exiled men were later elected consul and named Princeps Senatus.
2. **Scripted history ignores the exile.** I convicted Scipio Nasica in Aprilis 133. In Sextilis 133 "The Capitol" has Nasica leading the senators.
3. **Tribune posting under a man I had just exiled.** In Feb 135 I prosecuted M'. Sempronius Gracchus, and the same month "A Tribune's Posting" sent me to serve under him.
   - The Actions panel kept saying "You serve M'. Sempronius Gracchus (opinion −78)" even after "Whose Army?" moved me to Messalla in Sicilia.
   - The exiled Gracchus then "puts the boy in your charge" (hostage event).
4. **Trial log title doesn't match the trial.** The extortion trial modal is titled "Trial: Extortion (de repetundis)", but the log line says "Trial: Electoral bribery".
5. **Wrong quaestor duty.** The quaestor lot was "Quaestor at Ostia (grain)", but the monthly duty became "Audit the Treasury". The Audit log lines use estate flavour text ("Your bailiff explains the olive harvest").
6. **Recalled from an exile I never suffered.** For "The Reckoning" (132) I chose "Withdraw to your estates" (not exile). In Jan 131 I got "Recalled from Exile: a tribune carried a law recalling you from exile". This happened in both builds.
7. **Governor charged mid-term, then lost his actions.** In Quintilis 115 I was charged with extortion while still governing Sicilia under imperium. After the trial, the governor actions vanished from the Actions tab before the year ended, and no message explained it.
8. **Election result doesn't match the field.**
   - Consular tally for 114: "Sp. Antonius" is listed twice, and A. Mucius Scaevola, 2nd in the projected field the month before, is missing.
   - Consular election 113: two candidates who were not in the April projection appeared and won.
9. **Text that ignores your family.**
   - "Your wife dines with other men" smear while unmarried (widowed).
   - "Your Mother Speaks: you are past twenty and still unmarried" after I had married.
   - "Ask him to train your sons" with no sons.
10. **Ordinal typo:** "Your 21th case / 22th case this year".
11. **Historical age bug:** in 63 BC the playmate list offers "C. Julius Caesar · 7". The real Caesar was 37 that year.
12. **Name collisions and missing spaces.**
    - The "Win Over a House" ambition list shows "the Cornelii" twice (Cethegus and Scipio branches), with no way to tell them apart.
    - The projected field joins the badge onto the name: "T. Aurelius Cottarival".
13. **Smaller oddities.**
    - The Career tab header reads "Elections — Quintilis 140 BC" in October.
    - An Old Patrician got "Enrolled Among the Knights".
    - Both consuls for 118 came from one house (both Junii).
    - Treasury −3.95M with no visible crisis.
