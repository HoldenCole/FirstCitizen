# Benchmark and segment depth (Round 43)

Six new independent agents played the release build in a browser, with no access to the code or the docs. Each played as one kind of strategy player for 30 to 75 in-game years. Each rated the game overall, compared it with the commercial games that persona knows, and rated the **depth** of 13 segments from 1 to 10. Depth here means:
- meaningful decisions
- consequences that last
- systems that interact
- variety that doesn't repeat

Their full reports are in `docs/playtests/round43/`.

## Overall

| Player | Round 33 | Round 43 | One line |
|---|---|---|---|
| Crusader Kings / Europa Universalis veteran | 6 | **7** | "The best-written Roman political life sim I've played … but the people don't scheme back, elections are a formality, and the dynasty layer is CK-lite." |
| Min-maxer (Civilization, Stellaris, Old World) | 6 | **7** | "Deep, honest … and then lets you farm the extortion court like a slot machine." |
| Rome history buff | 6 | **7** | "On the Capitol, the Aventine and the Lacus Curtius I was really there. Between the great scenes the fasti are invented." |
| Narrative fan (King of Dragon Pass, Pendragon) | 6 | **6** | "When it puts you in the room, the writing beats most of the genre. Then it sends the same informer to your door for twenty years." |
| Grand strategist (Victoria, Democracy, Suzerain) | 6* | **6** | "A real Roman Senate and superb scripted crises, on a war and law layer that runs out before your ambition does." |
| Roguelike / newcomer (FTL, Slay the Spire) | 5 | **6** | "I would quit at an unexplained death in my second life." |
| **Average** | **5.8** | **6.5** | |

\* In Round 33 this column was the Civilization / Stellaris / Old World player.

**What they'd pay:**
- Round 33: $5–15.
- Round 43: $10–20, and $25–30 "once the character layer pushes back" or "once the fasti run true".

## Segment depth

The scores are, in order, from the CK veteran, the min-maxer, the narrative fan, the history buff, the grand strategist and the newcomer.

| # | Segment | Scores | Avg | Benchmark that does it best | Gap |
|---|---|---|---|---|---|
| 11 | **History and story arcs** | 9 8 7 7 7 8 | **7.7** | Nothing does Rome better: "ahead of CK3 and Imperator" | Ahead. The Gracchi and AD 69 arcs scored 9; Catiline 5; the Cimbri 2 (off screen) |
| 13 | **Presentation** | 7 7 7 7 7 7 | **7.0** | CK3 for portraits; FC wins on clarity | Level |
| 4 | **Senate, laws and politics** | 8 6 7 5 7 6 | **6.5** | Democracy 4 / Suzerain; "nothing does this better at personal scale" | Level on one bill, behind on breadth: about 16 laws, all passed by about 118 BC |
| 1 | **Childhood and youth** | 6 6 6 7 6 5 | **6.0** | CK3 childhood; "no other game does a Roman childhood" | Level on flavour, behind on lasting formation |
| 2 | **Month loop and actions** | 7 6 5 5 6 4 | **5.5** | Old World / CK3 | Behind: office duties become one button, and "pass the time" is the best play |
| 3 | **Elections and campaigning** | 4 8 4 6 6 5 | **5.5** | Imperator / Suzerain | Split. The breakdown is praised, but most raters won every race at the head of the poll |
| 7 | **Rivals, houses and people** | 6 6 4 5 5 6 | **5.3** | CK3 | Far behind on intrigue. The callbacks are praised; the feuds are templates |
| 10 | **Religion and festivals** | 5 5 6 7 4 3 | **5.0** | CK3 faith | Flavour rich, decision poor; festivals repeat word for word |
| 6 | **Family and dynasty** | 6 4 4 5 5 5 | **4.8** | CK3 / Pendragon | 3–4 points behind: marriage is a 95% shop, and spouse and children have no stories |
| 8 | **War, command and provinces** | 5 5 5 6 4 4 | **4.8** | Imperator / Total War | Well behind on war (one roll, all tactics at 95%); ahead on governing |
| 9 | **Money** | 5 6 3 4 4 3 | **4.2** | Old World / EU4 | Money is meaningless after about 25: 700k–1.3M with nothing to buy |
| 12 | **Endgame** | 5 4 4 4 4 — | **4.2** | CK3 / EU4 | The late game coasts; the Rubicon needs stability under 33, which nobody saw |
| 5 | **Courts and trials** | 5 4 3 4 4 3 | **3.8** | Pentiment / Ace Attorney | One roll per trial; exile is cosmetic; serial prosecution is the dominant strategy |

**How to read it:**
- The first two buckets moved the needle. History arcs (bucket A) is now the best-rated segment, at 7.7.
- Bucket B's month loop rose from "the same three clicks" to 5.5.
- The bottom of the table is where the next depth comes from: courts, endgame, money, war and family. Every rater put at least two of those five in their top-five fixes.

## Benchmark by game

| Game | Ahead | Level | Behind |
|---|---|---|---|
| **Crusader Kings III** | Historical scripting and writing; the odds and effects are stated; republican offices; Roman detail "denser than any CK mod" | Rival memory: the Octavii feud ran 30 years and still cost Senate support. Kin who ask for things | Character agency, schemes, secrets, hooks; opinions are trivial to max; marriage has no politics; succession, inheritance, lifestyles |
| **Imperator: Rome** | The Senate at personal scale (clauses, lobbying, filibuster, veto); provincial edicts; the cursus feels real; social and legal texture | Faction abstraction | Map, armies, real war, characters who rebel |
| **Old World** | Historical authenticity; event density | Family members with opinions; writing; characters who remember | Choices that compete for scarce resources; consequences that compound |
| **King of Dragon Pass / Six Ages** | The numbers behind the text | Prose at its best scenes | Variety and memory; repetition control |
| **Suzerain / Democracy 4** | A multi-decade career and dynasty | Presenting a single bill; the political writing | Breadth of laws; hand-written consequence branches; graphs over time |
| **Total War: Rome** | Politics, the cursus, society | — | No battles worth the name |
| **Pendragon** | — | — | A family saga across generations |
| **Football Manager** | — | Transparency: the election table plays the role of the attribute screen | How deep individual people go |
| **BitLife / Roman life apps** | "Miles ahead in every way" | — | — |

## Where we are off

**All six raters said:**
1. **Templated events repeat.** Examples:
   - the treasury informer about 16 times by 115 BC
   - the "father's will" lawsuit 4 to 8 times, even while the father was alive
   - the insula fire about 7 times, once on a ruin
   - the wine-shop centurion 6 times
   - mutiny 3 times in 18 months
   - festivals word for word every year

   Line memory varied the prose. It did not stop the same events from coming back.
2. **Money stops mattering after about 25.** These are bucket C's money curve, which is on hold.
3. **Battles and trials are one roll each.** All three tactics showed 95%, and one trial showed 97/97/97.

**Four or five raters said:**
- **Events ignore where you are.** A lecture in Rome while serving in Asia. Suits filed against a governor or a sitting consul, though a magistrate with imperium could not be prosecuted in office.
- **The scripts and the simulation disagree.** Opimius is consul on the Aventine but not in the consul list. A dead Pontifex Maximus stays listed. Galba is "master of Rome" in June 68.
- **Elections have no tension for a nobleman.** The min-maxer's new man lost twice; every patrician won at the head of the poll.
- **The endgame coasts.** The consulship is nearly empty, the Rubicon gate (stability under 33) never opens, and the imperial court is one number.
- **Family is thin.** Marriage is a 95% shop, grandchildren are never announced, and events go to the wrong family member.

**New since Round 33:**
- **Serial prosecution is the dominant strategy.** 21 wins in 25 trials took dignitas from 13 to 571 in 18 months. Exiled men stay in the Senate, are convicted again, and become consul.
- **The extortion court bribe loop.** Cash went from 276k to 847k with no consequence.
- **The Senate runs out of laws.** All 16 were in force by 118 BC.

## Fixed since Round 33 (the raters' praise confirms it)

- The Gracchan crisis is now played, not logged, as are Gaius Gracchus and AD 69. These were the highest-rated content.
- Opposition now exists: rival houses sue, spy, poach clients and form marriage blocs; bribery charges follow largesse; and influence is capped by rank. The min-maxer: "Where the world does push back, and it's good."
- People remember you: the poet, the centurion, the baker and the informer all came back.
- Location now matters for actions, though not yet for random events.

## Next depth, ranked by the segment table

1. **Courts (3.8).**
   - Trials in two or three beats: witnesses, a speech, jurors.
   - Conviction and exile that stick: an exile leaves the Senate and can't be tried again.
   - The prosecutor gets an informer reputation, and advocates cost more against great men.
   - No suits against a magistrate in office.
2. **Repetition (all segments).**
   - A per-save cap on templated events.
   - `valid` checks for vanished premises: a steward after the theft is proven, a bully after you become friends, a fire on a ruin.
   - Festival text that changes from year to year.
3. **War (4.8).**
   - Tactic odds that depend on terrain, the enemy and the commander.
   - Battles of more than one beat.
   - A way to seek a war command.
4. **Endgame (4.2).**
   - The consular year needs substance: the war province, the SCU.
   - A Rubicon path that does not require stability under 33.
   - An imperial court with freedmen and prefects.
5. **Family (4.8).**
   - Marriage that depends on rank, dowry and faction.
   - Spouse and children chains.
   - Grandchildren announced, and events sent to the right person.
6. **Money (4.2).** Waits on the user's go-ahead for tuning.
7. **History.**
   - Keep the fasti and the famous men's careers in line with the scripts: Opimius in 121, Marius in 107.
   - Play the Cimbri, the Social War and Catiline's climax as arcs.
