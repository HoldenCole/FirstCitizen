# Playtesting log

First Citizen is tested two ways:

1. **Bot simulations** (`npm run sim`). Headless personas play full 60-year games. The table below is the balance baseline: re-run it after any gameplay change and compare.
2. **Persona reviews.** A human-style pass through the real UI (Playwright screenshots plus play), scored from the points of view of five kinds of strategy player. Each round lists the top complaints and what was done about them.

## Balance baseline (v0.2, SIM_N=4)

| persona | quaestor | praetor | consul | consul age | princeps | civil-war era | end stability | elections won / lost |
|---|---|---|---|---|---|---|---|---|
| careerist (all backgrounds) | 94% | 88% | 50% | 41.8 | 0% | 13% | 49 | 8.1 / 6.6 |
| demagogue | 56% | 50% | 25% | 40 | 0% | 38% | 39 | 6.1 / 15.8 |
| merchant | 88% | 56% | 38% | 41.8 | 0% | 13% | 31 | 5.3 / 20.2 |
| warlord | 100% | 75% | 44% | 41.6 | 6% | 19% | 48 | 4.8 / 21.7 |
| random | 100% | 100% | 75% | 42.7 | 6% | 13% | 30 | 8.9 / 14.6 |
| careerist / patrician | 100% | 100% | 100% | 40 | 0% | 0% | 50 | |
| careerist / nobilis | 100% | 100% | 100% | 42 | 0% | 0% | 58 | |
| careerist / novus | 100% | 100% | 25% | 44 | 0% | 0% | 44 | |
| careerist / plebs | 50% | 50% | 0% | — | 0% | 25% | 54 | |

Reading the table:

- **Background matters a great deal.** Nobles walk to the consulship and new men usually stall at praetor, as in history. Plebeian starts are the hard mode.
- **Persistence pays, but at a price.** The random bot stands every year, so it eventually wins. Each defeat (*repulsa*) costs −5 on the next attempt within 8 years, capped at −15.
- **Becoming Princeps is a gamble.** It needs a consular general with a command and loyal legions while the Republic is in crisis, and the general must win the field. Reckless crossers succeed about half the time; the rest die or flee into exile.
- **Known issue:** the merchant bot still accumulates millions late in life. More late-game money sinks are on the roadmap (Phase 2/5).

### Balance changes in this round

- **Stability.** Slave unrest now drifts toward a rising target instead of climbing forever, and a servile war breaks out when it boils over (which then vents it). A deficit triggers emergency revenue, and the empty-treasury penalty scales with the size of the debt. At most 4 wars can run at once.
- **Civil war:**
  - Loyalist armies no longer collapse just because stability is low.
  - Rebel loyalty gains +2 per victory, down from +5.
  - The odds no longer count martial skill twice.
  - A war still undecided after 36 months ends in favour of whoever leads.
  - A rebel's command can't expire mid-war.
- **Elections.** The *repulsa* penalty above. The Career tab shows both the current chance and the chance with a full campaign ("Stand · 0% → 31%"), since the bare number ignored the canvassing you were about to do.

## Persona reviews

The five reviewers, as defined in the roadmap:

| Persona | Cares about |
|---|---|
| **Min-Maxer** | exploits, dominant strategies, whether numbers are honest |
| **Roleplayer** | story, family, characters, memorable moments |
| **Grand Strategist** | systems interacting, long arcs, meaningful decisions |
| **Casual/Mobile** | clarity, pacing, touch-friendly, "what do I do now?" |
| **Historian** | plausibility, terminology, period feel |

### Round 1 (v0.1 → v0.2)

| Persona | Score | Top complaints | Response |
|---|---|---|---|
| Min-Maxer | 5/10 | Canvassing and largesse stacked linearly, so money bought every election; actions kept compounding dignitas; random play out-performed strategy. | Square-root canvassing and clients, largesse capped with post-election bribery prosecutions, dignitas decay, *repulsa* penalty. |
| Roleplayer | 6/10 | Early deaths ended dynasties within 20 years; not enough happens to family members. | Monthly health recovery, softer injuries, heir-comes-of-age event; marriage and family depth queued in Phase 5. |
| Grand Strategist | 5/10 | Stability ended either near 90 or near 0; the Republic's fate felt random; civil war was trivially winnable. | Target-based stability with a visible breakdown of forces; slave wars; tougher, slower civil wars. |
| Casual/Mobile | 6/10 | Unclear what to do each month; the win % misled before declaring. | "What next?" goals on Overview, projected win chance, nav badges for pending business. |
| Historian | 7/10 | Tribune curb barred past tribunes retroactively; the career ladder ignored the *biennium*. | Curb applies only to tribunes after enactment; biennium and age limits enforced. |

The next round focuses on Senate depth (named speakers, vote trading), office-specific duties and family politics. See Phase 2 in [ROADMAP.md](ROADMAP.md).

### Round 2 (v0.3)

The reviews came from a mid-career save (consul-elect, age 41) on desktop and on an iPhone-sized screen, plus a 200-month run of random play through the UI.

| Persona | Score | Top complaints | Response |
|---|---|---|---|
| Min-Maxer | 7/10 | Money piled up with nothing to buy at the top; "Votive Games" was the only motion; speeches at 95% odds for high-oratory characters. | Lending to senators converts wealth into votes. Routine business varies the agenda. *Open:* speeches against the room should be harder. |
| Roleplayer | 7/10 | Rivals were faceless; the family never cared what you achieved. | Blood feuds with schemes you answer; inherited enmity in the intro; ancestral expectations. |
| Grand Strategist | 7/10 | The Republic stayed stable forever under careful play; offices felt like ranks, not jobs. | Corruption and land hunger now grow back; office duties for aedile, praetor, consul and censor. |
| Casual/Mobile | 6/10 | The top bar used a third of a phone screen; Recent Events was flooded with repeated canvassing; "What next?" went silent outside election season. | Compact top bar; repeats collapsed (×6); next-year election hint. |
| Historian | 8/10 | The consul had no way to set the agenda; the censors' powers were missing. | Consular decrees, *lectio senatus*, public contracts, naming the *princeps senatus*. |

Balance after round 2 (SIM_N=4):

| Persona | Consul | Princeps | End stability |
|---|---|---|---|
| careerist | 56% | 0% | 48 |
| novus | 25% | 0% | 44 |
| warlord | 44% | 0–6% | 42 |

Civil wars break out in 0–6% of games per persona: rare, but possible.

**Next round targets:** law drafting with clauses, faction leadership, the quaestor's lottery and provincial sortition, a campaign map, and harder speeches when arguing against the mood of the House.

### Round 3 (v0.4)

New this round: law clauses, faction leadership, the campaign map, marriages that matter, the imperial court, lots for posts and provinces, and honours of the house.

| Persona | Score | Top complaints | Response |
|---|---|---|---|
| Min-Maxer | 8/10 | Being made governor was a coin-flip with no lever; wealth at the top still has few outlets. | Provinces and quaestorian posts are drawn by lot, and you may try to swap or decline. Lending and games now turn money into votes. |
| Roleplayer | 8/10 | Becoming Princeps ended the story: three buttons and a conspiracy roll. | The imperial court: prefect, heir, succession wars, informers and divine honours; life as a senator under another man's rule. |
| Grand Strategist | 8/10 | Nothing to plan for beyond your own death. | Succession chance, grooming the heir and contested successions make the dynasty the long game. |
| Casual/Mobile | 7/10 | No sense of progress between elections. | 17 honours of the house in the Legacy card. |
| Historian | 8/10 | Under the principate, elections ignored the Princeps. | Commendatio (+20); the Princeps' favour counts in every election. |

Balance after round 3 (SIM_N=5, 60 years):

| Persona | Quaestor | Praetor | Consul | Consul age | Princeps | Civil-war era | End stability |
|---|---|---|---|---|---|---|---|
| careerist | 100% | 95% | 65% | 42.7 | 0% | 0% | 41.5 |
| demagogue | 65% | 60% | 40% | 48.9 | 0% | 15% | 38.4 |
| merchant | 90% | 65% | 45% | 44.9 | 0% | 0% | 39.1 |
| warlord | 95% | 70% | 45% | 43.8 | 5% | 5% | 35.4 |
| random | 95% | 90% | 60% | 42.5 | 0% | 0% | 40.3 |

By background (careerist), the share reaching consul: patrician 100%, nobilis 80%, novus 20%, plebs 0%. The new man's road is hard, as it should be. Merchant money fell from about 12M to 1.3M now that wealth has uses.

**Next round targets:** imperial provinces and legates on the map, court factions, a legionary's path as an alternative start, and a family tree.

### Round 4 (v0.5): the provinces and war

New this round: a career abroad (staff legate, provincial quaestor, governor, extraordinary and imperial commands), governing (edict, assizes, publicani, works, brigands, famine, patronage), campaigns with named legions (supply, advance, sieges, winter quarters, mutiny), and deeper civil wars.

| Persona | Score | Top complaints | Response |
|---|---|---|---|
| Min-Maxer | 8/10 | A governorship was three buttons: govern, extort or fight. | Province condition, the edict, the docket, works and campaign supply are all levers with visible numbers; battle odds show every modifier. |
| Roleplayer | 9/10 | Nothing happened between leaving the praetorship and the consulship. | Serve on a kinsman's staff, keep a crooked governor's books, judge a banker's 48% loan, become a province's patron. |
| Grand Strategist | 8/10 | War was a dice roll with no logistics. | Supply, advance, sieges, winter and mutiny; legions remember their battles. *Open:* NPC governors don't yet campaign visibly. |
| Casual/Mobile | 7/10 | The province panel is long on a phone. | Collapsible panel; the map's views show the empire at a glance. |
| Historian | 9/10 | No *conventus*, no *publicani*, no *lex Gabinia*-style commands. | All three, plus legates, eagles and decimation. |

Balance after round 4 (SIM_N=5, 60 years):

| Persona | Quaestor | Praetor | Consul | Princeps | Triumphs | End stability |
|---|---|---|---|---|---|---|
| careerist | 100% | 85% | 55% | 0% | 1.9 | 41.7 |
| demagogue | 55% | 50% | 30% | 0% | 0.8 | 36.8 |
| merchant | 90% | 65% | 45% | 0% | 1.4 | 40.8 |
| warlord | 90% | 75% | 50% | 0% | 1.1 | 41.4 |
| random | 95% | 90% | 45% | 10% | 0.8 | 41.6 |

Careerist consulship fell from 65% to 55%. Time abroad on staffs and in commands costs years in Rome, which is the intended trade-off. Speed is unchanged at about 6 seconds per 60-year game.

### Round 5 (v0.6): great wars and the road from the ranks

New this round: six historical wars told in chapters, with RNG in when they break out and how each chapter goes, and a new start, "Conscript from the Levy", that rises from the ranks to first spear and on into politics. The design brief: war should feel clean, not grindy, and you should not die unless you make a serious mistake.

| Persona | Score | Top complaints | Response |
|---|---|---|---|
| Min-Maxer | 8/10 | A commander could farm battles in a war that never ended. | A great war ends only in its last chapter, and the enemy refuses battle while it waits for the next one; your victories bring the next chapter on early. |
| Roleplayer | 9/10 | A soldier's start was missing. | Tentmates with nicknames, the vine-staff, loaded dice, letters from home, decorations, discharge onto your own plot of land. |
| Grand Strategist | 8/10 | Wars were random enemies with a progress bar. | Wars are now stories: Arausio, the Asian Vespers, Alesia. NPC generals win or lose chapters by talent and Fortuna; history can go another way. |
| Casual/Mobile | 9/10 | The soldier's road had too many buttons. | In the ranks you see only The Legion actions; one decision per fight; holding the line is always safe. |
| Historian | 8/10 | No Social War, no Spartacus. | Both need Italy as a theatre; they are on the roadmap. |

Conscript bots (16 games, 20 years each): 8 reached centurion or higher, 0–1 died in service, and the most aggressive took 2–3 decorations. Over 60 years, conscripts reach quaestor at 30 in almost every game and consul in about a third.

Balance after round 5 (SIM_N=5, 60 years):

| Persona | Quaestor | Praetor | Consul | Consul age | Princeps | Triumphs | End stability |
|---|---|---|---|---|---|---|---|
| careerist | 90% | 85% | 60% | 43.8 | 0% | 1.9 | 43.6 |
| demagogue | 65% | 65% | 45% | 49.0 | 0% | 0.9 | 36.2 |
| merchant | 95% | 65% | 40% | 43.3 | 0% | 1.4 | 34.3 |
| warlord | 95% | 70% | 50% | 43.8 | 0% | 1.0 | 35.3 |
| random | 100% | 95% | 55% | 47.3 | 10% | 0.6 | 42.5 |

By background (careerist), the share reaching consul: patrician 80%, nobilis 100%, novus 20%, plebs 0%.

## Round 6: start dates and starting places

**Balance (default start, SIM_N=6, 60 years):** careerist 100% quaestor / 92% praetor / 58% consul (age 44.4); demagogue 67/54/46; merchant 96/75/46; warlord 96/67/50 (Princeps 8%); random 96/96/58 (Princeps 17%). By background (careerist), consul share: patrician 100%, nobilis 100%, novus 33%, plebs 0%. Praetor is a little above the 60–80% target. Watch it, but the consul share and age are on target.

**Scenarios (bots, 30 years each, every background):** all five start dates start and run cleanly. Each start's great war is burning in month one (Hannibal, Numantia, the Social War). The AD 98 start has a reigning Princeps, and the Dacian and Parthian wars break out on time. The 91 and 63 BC starts drift into crisis or civil war in most games, as they should; AD 98 stays stable.

**Non-citizens (8 games each):**
- *Italian allies* win citizenship at about 21–22 as centurions, and some earlier for valour. In the 91 BC start, most get it at 18 through the loyal-allies law.
- *Provincial auxiliaries* win it at 22–24.
- After the first pass, valour made citizenship near-automatic at 16–17. Fixed: a crown is now a 40% chance, and non-citizens need an extra campaign and higher regard (60) to reach the centurionate.

**Persona notes:**
- *The Role-Player:* the 91 BC ally's choice (stay loyal, sit it out, or desert to Italia) is the strongest moment in the soldier's path so far.
- *The Historian:* the Trajan start still feels like the Republic once you leave the opening. It needs Principate-specific careers (imperial legate, the equestrian prefectures, the Princeps' friendship as the main currency). This is on the roadmap (Phase 9).

## Round 7: heir start and Phase 10 (religion), quality pass

**Heir of a great house (10 bot games, 40 years):** the father is consul in month one in every game; the heir inherits in 10 of 10 games (at 18–44); 7 of 10 reach the consulship.

**Religion (8 games, 35 years, 140 BC and AD 98):**
- Prodigies: 27 across all games.
- 6 of 8 bot senators won a priesthood.
- Peace with the gods ranged 44–85. Bots expiate, so plague is rare; it comes with neglect.
- Events seen: festivals (Lupercalia, Parentalia, Megalesia, Saturnalia), vows falling due, the imperial vows, deification votes, a Christian in the household.
- An augur can stop a law (unit test).
- The Christian share follows the historical curve: under 0.05% in AD 100, about 10% by 300.
- Old saves migrate to v5.

**Bugs found and fixed in the quality pass:**
- New players started with a −2 election penalty for "neglecting the gods". Piety now starts at 35, costs you only below 20 and helps from 50.
- A governor abroad was offered Rome's festivals. Festivals now come only in Rome.
- Fleeing a Christian denunciation exiled you forever. It is now five years, and you lose your office.
- The Sibylline oracle's hint was unclear. Reworded.
- The court test failed when the emperor died naturally before the check (the new religion dice shifted the RNG). The test now skips that case. This was not a game bug.

**Balance (SIM_N=5):** careerist 100/92/63% (consul at 46); demagogue 83/79/50; merchant 96/88/38; warlord 100/100/54 (Princeps 17%); random 100/92/54. Consul age is a little later than before (44 → 46). Within tolerance; watch it.

**Re-scored audit:** religion 2 → 6/10. Still missing: Vestals, the flamen Dialis, temples as places, a deified player emperor, patron gods. Next weakest section: **the Principate (5/10) → Phase 11, the imperial career.**

## Round 8: Phase 11 (the imperial career), quality pass

**Imperial careers (12 bot games from AD 98, 30 years):** most bots hold at least one post. Senatorial sons take the broad-stripe tribunate and the curatorship of a great road; knights (new men, discharged soldiers, provincials) climb from prefect of a cohort through the narrow-stripe tribunate and the cavalry wing to procurator and on to legate. Consulships under Trajan are rare, and come through a suffect gift or the Princeps' commendation, as they should.

**AD 68 (Nero):** Galba rises in the spring and the civil war begins in every test game.

**Checks:** typecheck, 9 test files and 16 tests pass. Playwright: the Imperial service card in a Trajan game, the AD 68 start and the map ran with no page errors.

**Bugs found and fixed in the quality pass:**
- Senatorial sons were offered the knights' posts. The equestrian ladder is now only for equestrian houses (prestige under 40).
- The map labelled AD provinces with BC years ("-9 BC").
- Ending a post brought you home to Rome even while you were exiled.
- The suffect consulship could not be declined.
- A knight's intro in AD 68 described only the Republican path of honours. It now names both roads.

**Balance (SIM_N=6):** careerist 100/92/63% (consul at 46), the same as Round 7: the imperial career does not touch the Republic.

**Re-scored audit:** the Principate 5 → 7/10. Next weakest section: **texture (4/10) → Phase 12, living in the period.**

## Round 9: Phase 12 (living in the period), quality pass

**Men of the age (16 bot games, 30 years, four Republican start dates):** 54 named men across the six start dates. Before the fixes below, only 30 of 236 fated offices came true. After them, 197 of 236 are won in their year; the rest are lost at the polls or to an early death, so history usually happens but not always. 86 of 124 historical deaths fall in the right year (Flaminius dies in June 217, at Trasimene). Starting consuls are historical: Scipio and Longus in 218, Laelius in 140, Philippus in 91, Cicero and Hybrida in 63, Frontinus in 98.

**Dictators (6 games from 218 BC, 25 years):** 7 dictators named in the bad years of the Hannibalic war, all Fabius or Marcellus; Fabius in 217 BC in one game, as in history.

**Bugs found and fixed in the quality pass:**
- Famous men failed their historical careers because of rules history broke: minimum ages, the ten-year gap before a second consulship, the curule interval, and Sulla's bar on ex-tribunes. Men whom history gave an office now stand for it by dispensation in that year, and wait for it otherwise (they had been winning offices years early).
- Clodius was a patrician and could not be tribune. He is now of the plebeian Clodii, as after his adoption.
- The opening-year election seated ex-consuls as military tribunes (overwriting their consulship) and seated Galba, the pretender in Spain, as consul in Rome.
- The AD 68 opening could leave a consulship empty when the field was thin.
- Rumours printed "was seen undefined" (the hash went negative) and "the war against the the Numantines".
- The interregnum only looked for vacant consulships from February to June; a consul killed in June left his seat empty all year.
- The heir's father, made consul in the start year, could displace a historical consul. He now displaces a fictional one.

**Balance (SIM_N=5):** careerist 88/83/67% (consul at 43.9); demagogue 79/67/54; merchant 96/96/58; warlord 100/100/54; random 96/96/63. Consul age moved back toward the target (46 → 44); the consul rate is at the top of the healthy range.

## Round 10: Phase 5 (the household), quality pass

**Household (8 bot games, 40 years):** 24 skilled servants bought, 5 daughters taken as Vestals (none married while serving), 23 sons came of age. A bailiff raises estate income from the same dice (unit test); a freed slave takes your name.

**Checks:** 11 test files and 21 tests pass. Playwright: the Family page with the household card, schooling stages and the buy-a-slave picker, with no page errors.

**Bugs found and fixed:**
- Younger brothers could share your praenomen ("Marcus Vibius" twice). Siblings now get distinct names.
- "1 more properties."

**Balance (SIM_N=5):** careerist 100/92/79% (consul at 45); demagogue 67/67/38; merchant 88/83/54; warlord 100/96/50; random 88/88/54. The careerist's consul rate rose above the target (67 → 79%): a secretary's influence every month made careers too easy. Halved; the rival houses of Phase 14 add pressure too.

**Re-scored audit:** family 5 → 7/10. Next weakest: **NPC rivals as characters (4/10) → Phase 14.**

## Round 11: Phase 14 (rival houses with plans), quality pass

**Rivals (8 bot games, 30 years):** 15 rival houses formed, and 57 plans came to a head (17 prosecutions, 22 hostile marriages, 9 consular canvasses, 9 Senate blocs). That is about seven blows in a 30-year career, two of them in court.

**Bugs found and fixed:**
- The first version fired 417 plans in the same games, more than one a year: an endless run of prosecutions and broken alliances, each feeding more hatred. Plans now take two to three years, a rival rests a year after a blow, and at most two houses plot at once.
- **Speed:** the new monthly systems doubled the time a game takes (a 50-year game: 2.9 s → 6.1 s), and the long balance test timed out. The cause was repeated scans of every person in Rome (5,400 by year 50): rival heads, famous men, the household and the honours check. Rival heads and famous men now use cached indexes, and the player's house is cached with a counter that changes whenever anyone joins or leaves it. Back to 2.9 s.

**Checks:** 12 test files and 22 tests pass. Playwright: the Houses page with the Rival Houses card, no page errors.

**Balance (SIM_N=5):** careerist 92/88/75% (consul at 47); demagogue 75/67/33; merchant 92/79/54; warlord 96/88/54; random 96/88/50. Identical before and after the speed fix (the caches change no logic). The careerist's consul rate is still above target. Of 16 careerist bots, 11 were elected consul and none got it as a suffect or dictator, so the boost is general: the household's comforts. The Greek doctor's health bonus is halved. Watch it next round.

**Re-scored audit:** rivals 4 → 6/10. Next: **Religion II, the Christian Empire (Phase 13)**, the expansion the user asked for.

## Round 12: Phase 13 (the Christian Empire), quality pass

**The three new start dates (6 bot games each):** in AD 250 the Decian commission reached the player in all 6 games, and Decius' edict lapsed after his death in all 6. In AD 303 the persecution ended with Galerius' toleration by 313 in all 6. In AD 312 the Milvian Bridge sign came in all 6 civil wars; Constantine won 5 and lost 1 (history can go another way), and the Edict of Milan followed each of his victories.

**The Church career (6 games of a devoted Christian, 25 years):** with the age canons (deacon 25, presbyter 30, bishop about 35) and a slower climb, 4 reached bishop and 2 presbyter by their late thirties. In the first version everyone was bishop within a decade.

**Checks:** 13 test files and 25 tests pass. Playwright: the three openings with the choice of faith, the certificate, the fourth edict, Constantine's march and "In This Sign", and the Church card on the Gods page, with no page errors.

**Bugs found and fixed:**
- A posting's end set `inRome` by comparing the month count with the exile year. That is always true, so an exile returned to Rome when any post ended (a Phase 11 bug).
- The Senate passed the persecution edict on its own in every AD 303 game, which overrode Galerius' toleration. Edicts on religion are now the Princeps' alone, and a history beat that ends a persecution also removes its edict.
- Decius outlived his year in a quarter of games, so his persecution never ended. A ruler's recorded death now comes in its year (by December at the latest). Maxentius has no fixed death: he drowns only if Constantine wins.
- Constantine lost almost every war against Maxentius. On paper Maxentius' Italy outweighed him; his Rhine veterans now count.
- **Texture:** AD 303 Rome was full of Republican houses (an Aemilius slandering you, a Popillius Laenas asking for a loan). From AD 200 the houses are the late-Empire aristocracy: the Anicii, Ceionii, Nummii, Petronii and others.

**Balance (SIM_N=5):** careerist 92/88/63% (consul at 46.2); demagogue 75/67/33; merchant 92/79/54; warlord 96/88/50; random 96/88/50. The careerist's consul rate (75% for two rounds) came down after the bots' canvassing and largesse were damped for the consulship only: every great house canvasses for it. Noble careerists still always reach it; new men 67%, plebeians never.

**Re-scored audit:** religion 6 → 8/10. Next weakest: **UI and presentation (6/10)** and **rivals (6/10)**.

## Round 13: Phase 7 (the UI), quality pass

**New scenes, checked in the browser (a doctored save forcing each one):** the election-night board (8 candidates, revealed from the bottom of the poll up, winners marked), the triumph procession, the Forum in 140 BC with two buildings of your house in gold, the atrium with your mask, and the replayed Senate division with ayes and noes walking to either side. No page errors. A phone check (iPhone 13) also passed.

**Bugs found and fixed:**
- House names read in the singular: "The House of the Vibius", "Vibiuss yet unborn", "Feud with the Cornelius". Houses are now named in the Latin plural everywhere (the Vibii, the Cornelii, the Aurelii Valerii).
- The Overview said "Plebeian · age 16 · Patrician": rank 0 was called Plebeian whatever your birth. It is now "Private Citizen" (*privatus*).
- Monthly reports stacked three deep over the bottom of the page. Now one at a time, in the corner, for less time.
- Below 1100px wide (tablets and phones) the Recent Events log was hidden entirely. It now appears at the foot of the Overview.

**Checks:** 13 test files and 25 tests pass. Save version 9 (the results board, your works and the Senate divisions are new optional fields). The balance is unchanged: no rule changed.

**Re-scored audit:** UI 6 → 7/10.

## Round 14: Phase 15 (faith and the state), quality pass

**What changed:** Christianity became a choice and a policy. Born pagan or Christian by year, birthplace and law (or chosen); conversion through a meeting, instruction and an Easter baptism; a five-step religious policy (persecuted → the Church of the Empire) that history moves unless the player moves it first; alms, shelter and quashed denunciations for anyone, petitions for senators, edicts and the state's high god for a Princeps; the governor's and the soldier's dilemmas under a persecution; patron gods and saints; relics, pilgrimage and the Church career up to Bishop of Rome. The Senate's edicts on religion were removed: the policy belongs to the Princeps.

**Checks:** 14 test files and 31 tests pass (new: `tests/faith.test.ts`: birth odds, start statuses, an emperor's edict, a governor's enforcement, the catechumenate, a patron). Playwright: the new-game faith picker in AD 303 ("As fate wills (7% Christian)" for an Italian), the Faith and the State, Church and Patron cards, the faith actions, and a player Princeps in AD 98 issuing the edict, with no page errors. Save version 10.

**Bugs found and fixed:**
- The edict picker said "0.0% of the Empire Christian" in AD 98. Small shares now read "under 0.1%" everywhere.
- Old saves could hold the removed Senate edicts as laws in force; the migration drops any law that no longer exists.

**Balance (SIM_N=5):** careerist 90/85/65% (consul at 46.8); demagogue 80/75/35; merchant 90/75/50; warlord 95/90/55; random 95/90/40. Within the targets; the bots play the Republic, where nothing in the faith system runs.

**Open:** bots do not use the faith features; no Christian faction in the Senate yet; Julian and the last pagans.

**Re-scored audit:** religion 8 → 9/10.

## Round 15: Phase 16 (decisions), quality pass

**What changed:** a Decisions tab, after the decisions of grand strategy games: rare and weighty choices that cost no actions, each with its requirements shown as a checklist, its cost and its odds. There are 41 decisions in three groups:
- **Great decisions (12):** the Rubicon, the pact of three, colonies, the edict and the high god, Father of the Fatherland, dictator for life, a living god, dividing the Empire, a new capital, restoring the Republic, the Praetorian Prefect.
- **Your life and house (15):** an earned name, the will, commentaries, a tomb, descent from a god, going over to the plebs, emancipation, divorce, leaving before the verdict, a Roman death, a vow of vengeance, and four moved actions.
- **The Roman year (15):** small, recurring choices.

Eight one-off actions moved here (bots still take them as actions). Locked great decisions of the Republic are visible from the first month, so a young player can see what to aim for.

**Checks:** 15 test files and 41 tests pass (new: `tests/decisions.test.ts`, 10 tests: no action spent and cooldowns; the earned name; the will carried out at death; a patrician tribune after going over to the plebs; an emancipated son disinherited; the pact of three worth +8 in the consular elections; a Princeps restoring the Republic and the Republic electing consuls 30 months later; the great decisions' requirements; a Roman death passing the estate). Playwright: the tab for a young man and for a doctored consular aged 45 (the pact, the colony and the Rubicon with their checklists, the earned name Africanus taken), the Actions tab without the moved actions, and an iPhone 13 layout, with no page errors. Save version 11.

**Bugs found and fixed:**
- The pact of three read as "already in force" in every BC game: a month count is negative before Christ, and "no pact" was compared as month 0.
- A 16-year-old could not make a will (minimum age 18), so a test was silently doing nothing. It now checks the result text.
- The pact's partner search scanned every man in Rome each month in bot games. It runs only once you otherwise qualify (now 60 ms for a 60-year game).

**Balance (SIM_N=5):** careerist 90/85/65% (consul at 46.8); demagogue 80/75/35; merchant 90/75/50; warlord 95/90/55; random 95/90/40. Identical to Round 14: bots take no decisions, and nothing in force without them rolls dice.

**Open:** bots that take decisions; decisions for a soldier in the ranks.

**Re-scored audit:** UI 7 → 8/10.

## Round 16: decisions gated by who you are

**What changed:** decisions now have a **gate**: who they are for. It can be your career path (12 paths, from a soldier in the ranks to the Princeps, an exile or a non-citizen), your rank, your family (12 conditions, such as married, fathers of sons, without a son, patrician, a living father, new man), your faith, your age or the years. A decision whose gate is shut is hidden, so a centurion and a bishop see different tabs. Each card is tagged with who it is for. A filter (the state, career, family, religion, daily life) and an "Other lives" view show what another path would open, with the reasons. The 21 earlier decisions with simple conditions now use gates, and 31 new gated decisions were added (72 in all). Adding a decision for a new kind of Roman is now one entry with a `gate`.

**Checks:** 15 test files and 44 tests pass (3 new: a soldier, a civilian, a Christian, a pagan and a patrician each see their own decisions, with the gate's reasons; the King of the Sacred Rites and a retired senator cannot stand for office; tax-farming shares pay out in a year and a soldier's savings on discharge). Playwright: a Christian in AD 303 sees the Church's decisions, the religion filter and the "Other lives" view (Delphi and Eleusis for the old gods, the synod for bishops, Juno Lucina for the married), with no page errors. The new games record your background (for gates on it); old saves simply have none.

**Balance (SIM_N=5):** careerist 90/85/65%; demagogue 80/75/35; merchant 90/75/50; warlord 95/90/55; random 95/90/40. Identical: no gate or new decision touches a bot's game unless a decision has been taken.

**Open:** bots that take decisions; great decisions for the late Republic.

## Round 17: Floating UI and a compact Decisions tab

**What changed:** tooltips and popovers now use Floating UI (`@floating-ui/dom`, about 15 KB in the single-file build). One tooltip layer replaces the CSS `::after` tooltips for all 30 places that use `data-tip`. They used to open below and to the right of the element, so they ran off the right edge and under the header. Now they flip and shift to stay on screen, show on keyboard focus, and open with a tap on touch screens. The Decisions tab is now a list of one-line rows (● open, ○ locked with "requirements met / total"). A click opens a popover anchored to the row with the description, requirements, cost, odds and the Decide button. A click outside or Escape closes it.

**Checks:** 15 test files and 44 tests pass (UI only; no engine change). Playwright: a popover from a row near the bottom of the screen stays on screen and closes on a click outside; the Stress tooltip in the top bar flips below instead of off the top; on an iPhone 13 the popover fits with 8px margins and flips above the row instead of under the bottom navigation bar (it first went under it: fixed). No page errors.

**Bug found and fixed:** rows under "Other lives" whose gate was only an age or a year said "Another life". They now give the reason ("From age 25").

## Round 18: compact Actions and a bug hunt
Actions became compact rows with a click-to-open popover, like Decisions. Then a bug hunt in four parts: an independent code review, an engine fuzz test (104 games in every era, background and faith, taking every open decision and action each month), a browser "monkey" run (about 2,100 popovers opened and 240 actions taken across five starts), and new regression tests.

Found and fixed:
- Pickers with nothing to pick: Make a Will, Private Games, Buy a Servant, Publicani, Petition for a Post, Join a Cult and Aid the Christians could open with every option ruled out. They now show as blocked, with the reason.
- A death left the dead man's state behind: the pact, a vow, divine-ancestry and dictator-for-life flags, the signa savings and the dole accumulator now end with him. The broad stripe stays with the house, as the text says.
- Dole (sportula) client growth was rounded away at small numbers; it now accumulates.
- Dictator for life now slowly costs Senate favour, as its text always said.
- A pagan who hid a bishop earned Christian merit; merit is now Christian-only, shared with the faith code.
- The religion petition shared a cooldown flag with another decision.
- Policy shocks did not always report the Senate's change in favour.
- The Broad Stripe's text now gives its real bonus (+3 in quaestorian elections); a camp-wife promise the game never kept was removed; Return to Business no longer needs a senator.
- Tooltips: moving between two tips with the same text left the bubble on the first; on phones, a tap now decides instead of a phantom hover; a tip whose element vanished is closed.
- Escape now closes modals.

No crashes or non-finite numbers in the fuzz. A 12-year version of the fuzz stays in the suite (`tests/fuzz.test.ts`). Bots take no decisions, so the balance table is unchanged.

Full balance run after the fixes (24 games per persona; reached quaestor / praetor / consul, %): careerist 92/88/63 (consul at 46), demagogue 75/67/33, merchant 92/79/54, warlord 96/88/50, random 96/92/42. These are within a few points of Round 17, which is sampling noise. The browser check confirmed the compact Actions popovers on desktop and phone: a reason is shown when an action is blocked, Escape closes popovers and modals, the popover stays 8px from the screen edge on a phone, and there were no console errors.

## Round 19: five personas play the real game

This time the five personas were not an audit of the code. Five separate agents each played the built game in a real browser through Playwright, making their own choices, across hundreds of months and several eras. Each kept notes, screenshots and a yearly world log, then scored the game.

| Persona | Start | Score | Biggest complaint |
|---|---|---|---|
| Min-Maxer | 140 BC, two lives | 5/10 | Endorsements and the Civic Crown could be farmed; some effect texts lied about numbers at their limits |
| Roleplayer | 140 BC, three generations | 6/10 | Repetitive events; generic kin words ("kinsman" for a brother); births a month apart; stale biographies |
| Grand Strategist | 63 BC, 46 years | 5/10 | A frozen Senate; a world that drifts on its own; crossing the Rubicon hopeless; no late game |
| Casual / Mobile | 140 BC on an iPhone 13 | 6/10 | Small touch targets; tables that scroll the whole page; standing for tribune under Sulla's law silently ends a career |
| Historian | AD 250 to 312 and 140 BC | 5/10 | Anachronisms: Iulius before Caesar, Dacia after 271, wrong enemies for the century, the tetrarchy collapsing on the wrong timetable |

**Fixed: history.** The months are named by year (Quinctilis until 44 BC, Sextilis until 8 BC). Provinces are Roman only in their real years, and every frontier has enemies of its own century. Triumphs end under the emperors: a general gets the triumphal ornaments instead. Client kingdoms, temple motions, censor elections and the Plebeian Council's laws disappear when they did. Decius revives the censorship in AD 251 (a new event). The tetrarchy follows its dates: Diocletian abdicates in May 305, Maxentius rises in October 306, Constantine marches in September 312. Nobody steps down the ladder (a consul cannot later stand for quaestor), and a man who has worn the purple holds no lesser office. Starting laws carry their real dates, and imperial-era names come from imperial-era houses.

**Fixed: the Min-Maxer.** Endorsements now give diminishing returns (at most +16). Projected win chances assume a realistic campaign. The tribune's skirmish no longer farms Civic Crowns, and ambushes on the march come at most every four months. Loans to senators give influence once, by the size of the loan, and calling them in costs it back. Every effect text now reports the real change, or says the value was already at its limit. The games bonus resets when its six years run out.

**Fixed: the Roleplayer.** Real kin words (brother, nephew, grandson, aunt, in-laws and so on). Heirs follow the agnatic order: a dead son's sons, then brothers, then nephews. A year between a mother's children. A daughter's name is not reused while her elder sister lives. Funerals have three choices and a eulogy built from the dead man's offices, triumphs, decorations and children. Clients, dinners, omens and poets vary, and an event that has just come up becomes rarer for a while. The toga of manhood comes at the Liberalia, festivals are announced in the right month, a Vestal is tried at most once, and stale biographies ("thirty-seven and in debt") are gone. The Chronicle hides routine action results by default.

**Fixed: the Grand Strategist.** The Senate's balance of power drifts back toward the middle each year, so seats move and reforms can pass again. The strain of empire is the Republic's age, not the player's: a game begun in 63 BC inherits it. An empty treasury now also raises the plebs' unrest. A march on Rome now depends on your legions, their loyalty and how many soldiers the Republic can still field, and the Rubicon decision shows the odds of a pitched battle before you cross. Its requirement says when the crisis begins and ends. A command ends any imperial post, and a governor does not arrive twice. House history records an office once. Exile shows in "What next?". Decimals in faction standing are rounded.

**Fixed: Casual / Mobile.** 44px touch targets, larger bottom-bar buttons, wide tables scroll inside their card, a sticky Begin button, "What next?" at the top of the phone layout, a confirmation before an irreversible tribunate, a line when a career is dead, pickers that remember your last choice, and a "best first game" marker on the default start.

**Bugs found by the playtests and fixed:** the decision badge counted every minor decision before your first visit; a governor's arrival could fire after his command ended (a crash found by the balance run); the princeps could become princeps senatus or lead a faction; "proposed by ?" on starting laws.

**Still open:** Optimates and Populares labels in the imperial eras; no Catilinarian conspiracy event; Tiberius Gracchus can outlive 133 BC; no "repeat last month" shortcut; more for a consular to do in the late game; a Republican path to dictator for life.

**Balance:** the full run found two crashes (a governor arriving after his command ended; a rival house left without a head) and one rule bug: the new ladder rule treated a past tribunate like an aedileship, so a demagogue who began as tribune could never be quaestor (demagogue fell to 21/17/17). All three are fixed. After the fixes (24 games per persona; reached quaestor / praetor / consul, %): careerist 100/100/63 (consul at 47), demagogue 92/79/46, merchant 96/92/50, warlord 92/83/38, random 100/92/50. Consul rates are on target. The careerist now always reaches praetor (88 in Round 18, target 60–80): fewer ex-magistrates crowd the lower elections. This is left open for a tuning pass.

**Checks:** typecheck, 16 test files and 46 tests pass (a new Decius test). Five years on an iPhone 13 viewport: no page errors, and no tab scrolls sideways.

## Round 20: praetorian elections, a cheat menu and a tutorial

**Praetor tuning.** After Round 19 the careerist always reached praetor. Measured at its first attempt, the careerist scored 100–125 against 75–85 for the sixth-placed rival. Election luck is worth about ±7, so it could not lose. The player's campaign (canvassing, largesse, endorsements, clients, faction support) adds about 75 points; a rival candidate's adds about 30. The new ladder rule had also removed the ex-consuls who used to crowd the lower elections. Now:
- Ex-quaestors from the towns of Italy stand for the praetorship, so the field is about twice the number of seats.
- Praetorian candidates spend to win ("Largesse and friends", +7 to +17).
- Your campaign counts for 85% in this crowded race, as it already counted for 70% for the consulship.
- The projected field and win chance include the municipal candidates.

The first setting overshot: careerist praetor 46%, and the plebeian background never reached praetor. The final setting, with 40 games per persona (reached quaestor / praetor / consul, %): careerist 98/88/57 (consul at 45), demagogue 88/60/43, merchant 95/53/40, warlord 95/53/33, random 95/55/33. By background: patrician 90/90/90, nobilis 90/70/60, new man 90/60/10, Subura 90/60/20. Consul is on target. Praetor sits at its Round 18 level, a little above the 60–80 target. New men now find the consulship hard, as they did in Rome.

**A cheat menu** in the ☰ menu: money, dignitas, influence, popularity, clients, faction standing, health and stress, refilled actions, skills, ten years younger, a seat in the Senate, any past office (so the next step of the ladder opens), becoming Princeps (in the Republic or over a reigning emperor), stability, the treasury, peace, and skipping ahead until something needs you. It opens behind a warning. Every use is counted (`flags.cheats`), noted in the Chronicle, and shown in the menu and on the final legacy.

**A tutorial.** A coach card walks a new player through the real interface in ten steps: their standing, "What next?", opening Actions and taking one, Decisions, Career, ending the month, events and the Chronicle, and the menu. It highlights each element and waits until the player has done what a step asks. It starts on the first game, can be skipped, and can be replayed from the menu. Its progress lives in the browser, not in the save.

**Checks:** typecheck, 17 test files and 49 tests pass (3 new tests for cheats: each runs and marks the save; a granted office opens the consulship; becoming Princeps works in the Republic and under Trajan, and skipping ahead stops at the first event). A household test shared the RNG state between its two runs, so its result depended on the seed; it now copies the state. Playwright, on desktop and an iPhone 13: all ten tutorial steps complete and each highlights its target; the cheat menu works; no page errors.

## Round 21: the second persona round

The same five personas played the built game again in a real browser, each with its own Playwright harness and notes.

| Persona | Start | Score | Biggest complaint |
|---|---|---|---|
| Min-Maxer | 140 BC | 6/10 (was 5) | Projected win chances wrong at the edges (praetor too high, military tribune too low); Plead a Case, Follow a Great Man and a general's staff could be farmed |
| Roleplayer | 140 BC, three generations, and a Subura life | 5/10 (was 6) | The save stopped working after about 70 years; an heir inherited his dead father's absence from Rome; history stopped at 133 BC |
| Grand Strategist | 63 BC, two games | 6/10 (was 5) | Rubicon odds set by the Republic's weakness, not your army; a flat imperial late game; never able to legislate as a senator |
| Casual / Mobile | 140 BC on a phone | 7/10 (was 6) | "What next?" suggested the tribunate under Sulla's law; the tutorial lost its target on a phone |
| Historian | 140, 91 BC and AD 303 | 3/10 (was 5) | The Year of Four Emperors went wrong; famous men took offices history never gave them; laws outside their age; no Gracchan, Sullan or Catilinarian events |

**Fixed: the save.** NPC houses had been growing exponentially (every man married a newly created wife and had about four children), so a 70-year save reached the browser's limit and autosave failed silently. Now births slow in crowded houses, daughters marry into other houses, and men who lost an election stand again before new ones are created. Each January, people dead for more than thirty years are forgotten unless anything still refers to them. A 70-year game is now about 1.1 MB instead of 2.8 MB, and a refused save shows a warning. An heir no longer inherits his father's absence, posting, army service or exile, and old saves with that bug are repaired on load.

**Fixed: history.** Scripted beats keep the great turns on their dates whatever the player does: 91–79 BC (the Lex Julia, Sulla's march, Cinna, the Colline Gate and the proscriptions, Sulla's laws and abdication), the Catilinarian debate of 63 BC, AD 68–81 (Galba, Otho, Vitellius, Vespasian, Jerusalem, Vesuvius, Titus, Domitian), and the tetrarchy and the Milvian Bridge. Famous men stand only for the offices history gave them, and only one office a year. A game that runs past a later start date gains that age's famous men with their careers so far (Marius, Sulla and Pompey in 92 BC). Biographies are shown only near the year they were written for; later the panel says what each man has done in your game. The Senate keeps 300 seats before Sulla, 600 after, 900 under Caesar and 600 again under Augustus (it had been shrinking to 300). Laws are limited to their age. The Plebeian Council does not meet under the emperors. The Sertorian War and the Batavian Revolt are new historical wars. Imperial factions are the Traditionalists, Moderates and Courtiers.

**Fixed: the Min-Maxer.** The win-chance projection now fields the same men as the real race, and the town candidates in a praetor race are scored as typical new men. Measured over 400 bot elections, the projected odds match the results (for example, praetor 80–95% projected: 100% won; quaestor 95–100%: 97%). A candidacy that lapses before the vote (a suffect consul, an exile) is withdrawn instead of letting a sitting consul be re-elected. Diminishing returns:
- Plead a Case gives full rewards for three cases a year, then half.
- A great man's favour stops growing at opinion 60, and the Forum notices you at his heels only four times a year.
- A general's staff brings at most one ambush a year.

Trial odds follow a soft curve, so a strong defence still gains from an advocate or a bribe and nothing reads 95% for every option. Cheats that would do nothing are refused and not counted. The office cheat makes you old enough for the office, and the action refill respects stress. The consul campaign estimate is 24. Rhodes states its cost, and the province event says when you can next canvass.

**Fixed: the Roleplayer.**
- **Family events:** no child is born within nine months of a wedding. A dying wife is called a wife. A child gets no Rostra funeral, and a house without curule ancestors has no masks to carry (funerals, omens, the Parentalia, street toughs). A boy who inherits the house gets his own toga ceremony. "Your Mother Speaks" is not said to a widower with children. A Vestal's execution is told without a second Mourning scene hiding it, and the Vestal scandal skips a house that has a Vestal.
- **Exile:** exile closes most decisions and random events, an office won before exile is forfeit, and "Letters from Rome" gives the exile something to do.
- **Repetition:** event variants now rotate (clients, omens, dinners, poets; a fading counter had stuck them on the first two), and a repeated event fades harder. Failed study has varied lines.
- **Smaller fixes:** expelled rhetors cannot be hired for two years. NPC daughters' names are not duplicated in a house. A rival's marriage cannot turn your wife's own house against you.

**Fixed: the Grand Strategist.** Rubicon odds follow a soft curve that weighs your own legions, and the decision shows the odds of winning the whole war, not one battle. Each battle shows both. "A Master for Rome" shows its 30% exile and offers a safe retirement. A Princeps whose legions' loyalty falls below 15 can be overthrown by a general his troops hail Imperator: you can buy them back, take the field or trust the Praetorians, and a deposed Princeps dies. A senator can persuade a sitting magistrate to carry his bill, with the odds shown per bill, and gets the credit if it passes. A motion decided in the last three years does not come up again. Drill the Legions and the conspiracy options state their numbers.

**Fixed: Casual / Mobile.** "What next?" never suggests the tribunate under Sulla's law, warns a candidate who stands for it, says when you have already been elected, and names the real actions. The tutorial points at the recommended action, scrolls its target into view, hides behind popovers and modals, and skips the end-of-month warning. Phone layout: short stat labels, a lighter top bar, 44px menu buttons, and toasts above the bottom bar.

**Balance** (40 games per persona; reached quaestor / praetor / consul, %): careerist 93/78/57 (consul at 48), demagogue 90/75/63, merchant 98/63/45, warlord 93/57/30, random 95/63/40. By background: patrician 100/100/100, nobilis 90/90/90, new man 100/100/50, Subura 100/60/10. Every careerist figure is inside its target. A first run with losing candidates reused strongest-first had cut the Subura careerist to 17% praetor; reused men are now drawn at random from a new man's range of standing.

**Checks:** typecheck, 19 test files and 55 tests pass (new: the usurper revolt). The faith test now samples 200 seeds: a Christian birth in Pannonia is an 8% chance, and seeds 1–60 happened to roll none. On desktop and an iPhone 13, all ten tutorial steps complete, the cheats work, and 60 months on a phone show no page errors and no sideways scrolling.

**Still open:**
- No famous men for the gaps between start dates (Marius' consulships of 107–100 BC).
- The consuls of AD 70.
- The money scale (the Historian).
- A Princeps' budget and frontier crises.
- Deficits still have no player lever.

## Round 22: history between the start dates, making a living, and learning

Three additions, from the open list and a request for more ways to earn money and to learn.

**History between the start dates.** Fourteen interludes (data/interludes.ts) seat the famous men of the generations between start dates, with the careers history gave them so far: Flamininus and Aemilius Paullus (200 BC), Galba and Mummius (165), Marius, Sulla, Metellus Numidicus, Saturninus, Glaucia and Catulus (116), Octavius, Agrippa and Maecenas (47), and under the emperors Tiberius, Germanicus, Sejanus, Claudius, Caligula, Seneca, Corbulo, Nero, Domitian, Nerva, Trajan, the Antonines, the Severans, Ulpian, Cassius Dio and the Illyrian emperors. When the throne falls empty it goes to the man history crowned about then, if he is alive and free, and an emperor's told death comes in his year only if he actually reigned. In test games the line ran Trajan → Hadrian → Antoninus → Marcus, Domitian → Nerva → Trajan, and Decius → Gallus → Valerian → Gallienus → Claudius; Caesar's death passed the throne to Octavius. A famous man with history still ahead of him no longer dies of ordinary illness (Antoninus had died in AD 131 in one game, before his reign).

**Making a living.**
- **Callings:** nine trades and professions with five ranks each: advocate, jurist, gentleman farmer, clerk of the Treasury, teacher, merchant, banker, contractor and tax-farmer. Each has its own skill, pay and side effects (legacies, dignitas, clients, influence, venture odds, cheaper buildings, provincial corruption). A month's work earns experience, and "Work at Your Calling" earns four times as much. A senator cannot practise a trade himself: a freedman runs it at 40%. Advocacy, law, the clerkship and teaching pay nothing while you are away.
- **Ventures:** finance a cargo or contract (Sicilian grain, wine for Gaul, Spanish oil, British tin, Egyptian grain from 30 BC, pepper and silk from 25 BC, Baltic amber from AD 50, army supply in wartime, Asia's taxes from 123 to 47 BC). The odds are shown, three can be out at once, and no ship sails between November and March. A senator in trade loses 2 dignitas.
- **Markets:** grain, wine and oil prices follow the harvest and the grain supply. Farms, vineyards and groves sell at them, bakeries buy at them, and cargoes come home at them.
- **Property:** six new kinds (bakery, olive grove, warehouses, bathhouse, brickworks, gladiator school), and every earning property can be improved twice for a third more income each time. A senator who owns ships or a gladiator school loses a little dignitas each year.

**Learning.** A ladder: letters → grammar → rhetoric, then specialisations. The specialisations are the civil law; one of the four schools of Athens (Stoa, Garden, Academy or Lyceum, only one); the masters of Rhodes; the art of war; agronomy; medicine; and sacred law. Each course is a run of months at a monthly fee. Finishing it raises skills for good and leaves a lasting effect on speeches, trials, battles, the number of properties you can manage, estate income, illness, stress, rest or the priestly colleges. The rich start with grammar; the poor start with letters at most and must learn to read before they can clerk or teach. Heirs and old saves get the schooling their learning shows.

**Fixed:** the option picker no longer squeezes long descriptions on top of each other on a phone (every picker benefits).

**Balance** (40 games per persona; reached quaestor / praetor / consul, %): careerist 100/95/63 (consul at 45), demagogue 88/85/63, merchant 90/75/50, warlord 98/60/43, random 93/48/28. By background: patrician 100/100/100, nobilis 80/70/70, new man 90/90/30, Subura 100/80/30. Consul is on target. Schooling adds about 12 points of consul (48% with the bots' schooling switched off). Praetor is above its 60–80% band. It stayed at 88% with the bots' schooling switched off, and again with their callings switched off, and cutting calling pay by a quarter did not move it, so it comes from neither. The cause is still open (noise, the interludes, or the new random draws). The Subura careerist's consulship rose from 10% to 30–40%: a poor man can now earn and learn his way up.

**Checks:** typecheck and all tests pass (new: interludes and the imperial line, commerce, education). The usurper test had looped forever on an option it could not afford; tests now choose the first allowed option. In the browser, on desktop and an iPhone 13: the tutorial completes, 60 months on a phone show no errors, and the Trade & Business actions, the course picker, the Estates cards and the family card's learning line all work. A lesson line read "undefined" in BC years; fixed.

**Still open:**
- Careerist praetor rate above target (see above).
- The consuls of AD 70.
- A Princeps' budget and frontier crises; a lever for Treasury deficits.
- An heir who inherits his father's business; market shocks as events.

## Round 23: children's schooling

Every child of the house now climbs the same ladder as its head, and the house pays monthly fees:
- Letters from age 7, grammar from 11 (sons and daughters).
- Rhetoric for sons from 14.
- Then a specialisation: on the family card, "Next course" picks the law, a school of Athens, Rhodes, the art of war, agronomy, medicine or sacred law, and the child takes it when he is old enough and has done the steps before it. "No more schooling" saves the fees.

A paedagogus speeds the work by a quarter (by half if skilled), as does a father whose calling is teaching. A house without three months' fees in hand keeps its children at home and says so each January. The fees appear in the Estates upkeep line. A child's finished courses raise his skills as the head's do. An heir takes over his diplomas and any course in progress. The old yearly learning and oratory bumps at the grammaticus and rhetor ages are replaced by the courses. The coming-of-age choice "Athens and Rhodes" now also completes the Masters of Rhodes for a son who has done his rhetoric.

**Balance** (40 games per persona; quaestor / praetor / consul, %): careerist 93/85/57 (consul at 46), demagogue 98/90/73, merchant 95/85/45, warlord 93/68/38, random 90/57/25. By background: patrician 100/100/90, nobilis 70/60/60, new man 100/90/40, Subura 90/80/20. Consul is on target. Praetor came down from 95% to 85% (heirs no longer get free learning and oratory, and a house pays for what its children learn), but it is still a little above the 60–80% band.

**Checks:** typecheck and tests pass (new: a son climbs to his chosen specialisation and his heir keeps it; a house that cannot pay keeps a daughter at home). In the browser, on desktop and an iPhone 13, the family card shows each child's learning, current course with fee, and the next-course picker, with no errors.


## Round 24: playing as a child

You can now begin as a boy of 7 or 10 (any Roman house; the heir and the soldiers still begin at 16). A house that passes to a son under 16 also starts its next generation this way. The boy is a **ward**: a guardian (a grown kinsman, or else his father's oldest friend among the senators) runs the estate until the toga of manhood at 16. Until then the boy cannot buy, sell or improve property, stand for office, or take any adult action or decision. Adult random events give way to boyhood scenes, apart from the few that can happen to anyone.

- **Boyhood actions** (a new Boyhood group): play with the sons of other houses (three games make a friend for life, up to five); watch the Forum (oratory, sometimes gossip); the Campus Martius (martial, small risk of a fall); run wild in the city (70% it goes well); the household shrine; sit with your mother; your father's library; look into the accounts. Plus school: letters from 7, grammar from 11, rhetoric from 14. Nothing but rest before 6.
- **The guardian:** his honesty follows his character. A dishonest one skims up to 3.5% of the estate in a month. A boy who can read may find it in the ledgers (odds from stewardship and intrigue), or the old steward may whisper it.
- **Events:** the schoolmaster's cane, a declamation prize, a bully, a childhood fever, the steward's whisper, a triumph, a great man who notices you, dinner at a friend's house, lost in the Subura, a puppy, the old nurse, a portent, your mother's suitor.
- **Decisions:** petition the praetor to remove a guardian you can prove robbed you; beg for a Greek tutor; ride in the Troy Game (from 29 BC, noble houses); serve as a page at the Palace (the Principate).
- **Coming of age** (the Liberalia, March of your sixteenth year): sue the guardian (odds shown; win and he repays all and is disgraced, lose and you pay costs and make an enemy), make him repay half quietly, demand the accounts, or thank him. Then the usual coming-of-age choice. Boyhood friends' houses warm to you, and the friends canvass at every election (+1 each, up to +4).

**Balance** (40 games per persona; quaestor / praetor / consul, %): careerist 93/85/57 (consul at 46), demagogue 98/90/73, merchant 95/85/45, warlord 93/68/38, random 90/57/25. These match Round 23. The bots start at 16, and few heirs inherit under 16 within 60 years, so wardship barely moves the table. Bots that are wards follow a school, friends and library plan.

**Checks:** typecheck and all 72 tests pass. New tests cover a boy's start, ward gating (actions, property, candidacy, decisions, random events), making friends, the guardian's skim and its discovery, the toga settlement, an heir under 16 becoming a ward, and a boy played from 10 to 18. In the browser, on desktop and an iPhone 13: the start-age buttons, the boyhood intro, the Boyhood action group, the Overview advice and the family card's Boyhood section all work with no errors.

**Still open:** betrothals made in boyhood; a bot persona that starts as a child; careerist praetor slightly above its band.

### Round 24b: early childhood and prodigies

Feedback: a "child" start should begin well before coming of age, and a prodigy should come of age early.
- **Start ages:** 3, 7, 10 or 13 (or 16 as before). Below 3 a child only rests.
- **Nursery actions (ages 3–8):** your nurse's stories (learning), games in the atrium, standing beside your guardian at the morning salutation (intrigue or oratory, sometimes a client). Each boyhood action now has an age range: mother and shrine from 3–4, play from 5, the Forum and the library from 6, the Campus, mischief and the accounts from 7.
- **Early events:** the ancestors' masks at night. A wax tablet at your mother's knee (a learning check, and you can read before school). "They call you a prodigy" (push harder, or stay a boy a little longer).
- **A quick child climbs early:** each school rung opens two years sooner if the boy is ready (letters at 5 with learning 5+, grammar at 9 with learning 8+, rhetoric at 12 with oratory 8+, specialisations at 13 with learning 10+). The block message says what is needed.
- **Take the Toga Early** (a decision, ages 14–15): needs a prodigy (grammar finished, and learning or oratory 9+), plus rhetoric at 14. An honest guardian agrees 80% of the time and a skimming one 35%; a boy who can prove the theft gets 90%. The coming-of-age scene then happens at once, at 14 or 15.

**Checks:** typecheck and all 74 tests pass (new: a child of three has the nursery and not the Forum; a quick child starts letters at five; a prodigy comes of age at fifteen). In the browser, on desktop and an iPhone 13, a start at age 3 shows the nursery actions available and the rest marked unavailable with their ages, with no errors.

### Round 24c: boyhood starts in the sim, and the praetor question

The balance sim now plays 20 careerist games that begin at age 7 (each background in turn, 69 years, so the same 60 adult years). Result: quaestor / praetor / consul 85 / 80 / 50%, consul at 45. Close to a start at 16 (93/85/57), and a little lower, because a boy's skills start low and the bots do not take the early toga.

Full table (40 games per persona): careerist 93/85/57, demagogue 98/90/73, merchant 95/85/45, warlord 93/68/38, random 90/57/25, unchanged.

**Why careerist praetor stays at 85%.** A trace of each praetorian race showed:
- The patrician and noble careerists win at the first try, 10–25 points ahead of the sixth-placed rival.
- New men and the Subura win on their second to fifth attempt, or fall behind for good after a loss.

Two levers changed nothing:
- Weighting the player's campaign at 75% instead of 85%: identical results.
- Rival largesse of +10 instead of +7: careerist praetor still 85%; it only moved which houses won.

Getting under 80% means weakening the noble houses' lead or making repeat candidacies harder, which would also cut the poor houses' already rare consulships. That is a design choice, left open.

## Round 25: a person among people (character window and opinions)

The direction from here: a game that plays like Crusader Kings II with the family connections. You are one person, not a group of people.

- **Opinions with reasons.** A person's opinion of you used to be one number. Now each change is remembered under its cause:
  - Automatically: the name of the action, event or decision being resolved ("Pay a Call", "The Dinner Invitation").
  - Explicitly where no action is running: Senate bargains and broken promises, vetoes and attacks on a motion, votes on a decree against a man, prosecutions won and lost, the election seat you took from him, joining your staff, your guardian, a boyhood friend, and marriage (his house +15, the spouse +20).

  The same reason twice makes one line. Up to eight reasons are kept, and they fade with the yearly drift of opinion (×0.85). The breakdown always adds up to the opinion: whatever no reason covers is shown as "His house's feeling for yours, and older dealings".
- **The character window.** Click any name or portrait: family cards, the heir, the guardian and boyhood friends, the Houses tab, the Senate's chairs and speeches, favours, the Men of the Age, rival houses. It shows:
  - Who he is: age, house (and whether he heads it), faction, current or highest office, traits, skills, offices held.
  - His family: father, mother, spouse, betrothed, siblings, children. Every name opens its own window.
  - His opinion of you, with its reasons and its context: kinship, his house's relation, a marriage alliance, nemesis or rival house, faction, favours either way.
  - What you can do: every monthly action and decision that can be aimed at him or his house, with its odds, greyed out with the reason when you can't.

  Acting from the window closes it and shows the result. Reopening shows the new reason ("Pay a Call +11").
- **Kinship across houses:** father-, mother-, brother- and sister-in-law, son- and daughter-in-law, and the mother's father, mother and brothers.
- **Family tab fixes:** the yearly skill focus is now called "Upbringing" so it no longer looks like a second education picker beside "Next course"; and the course picker no longer spills out of its card.

**Checks:** typecheck and all 77 tests pass (new: reasons are recorded, merged and faded, and the breakdown adds up; an action records itself; kin ties). The balance sim (24 games per persona) runs clean, with no crashes and no large swings: careerist 88/79/54, demagogue 96/88/58, merchant 92/79/46, warlord 92/67/38, random 96/67/29, from age 7 83/83/50. In the browser, on desktop and an iPhone 13: a consul's window opens from his chair, Pay a Call works from the window and then shows as a reason, the close button no longer overlaps the opinion, and the buttons fit on a phone. No errors.

## Round 26: a family that acts

Your kin by blood and marriage now do things, and what you do for them is remembered in their opinion of you (Round 25's reasons). New in `engine/kin.ts` and `engine/kinState.ts`:
- **Events:**
  - A kinsman needs money: give it (+20), lend it (+8, 80% repaid at 110% next January), or refuse (−15).
  - A kinsman wants a place: find him one (influence −4, his opinion +20, and he gains standing), or tell him to make his own way (−12).
  - Your son wants his chance: a place on a general's staff (cost shown, martial +2, dignitas +15, opinion +20, 10% wounded), the Forum first (oratory +1, −10), or forbid it (−25).
  - Your wife's family's feud: stand with them (their house +10, the other house −20 and remembers), mediate (oratory check: both +8 and dignitas +3, or both −5), or stay out (−12).
  - A kinsman in the Senate is on trial: defend him yourself (odds from oratory; acquitted +30 and dignitas +6, condemned means exile for him), pay the best advocate (−3,000, 55%), or keep your distance (−30, and his house remembers).
  - An in-law who likes you offers his clients while you are a candidate: his house endorses you, and you owe him a favour.
  - An in-law who hates you speaks against you: a gift (+25), a confrontation (intrigue check), or ignore it (dignitas −2).
- **Elections:** kin in the Senate canvass for you at opinion +30 or more (+2 each, up to +4) and against you at −30 or less.
- **Decision, Call on Your Kin:** money from his house (1% of its wealth, 1,000–15,000) or his friends' votes (influence +6). The odds come from his opinion, and asking cools him either way. It appears in each kinsman's character window too.
- **Family tab:** a "Kin in other houses" card lists your in-laws and your mother's family with their opinion of you; each name opens the character window.

In 8 careerist games of 40 years, kin events came up regularly: loans most often, then feuds, requests for places, trials, canvassing offers and sons. The hostile in-law needs opinion −30 and was rare.

Checks: 26 test files and 82 tests pass (including the new `tests/kin.test.ts`). In the sim, careerist bots reached quaestor, praetor and consul in 92%, 83% and 58% of games, up from 88/79/54 because kin now canvass at elections. Starting from age 7 gave 92/83/58. No crashes. In Playwright on desktop and iPhone 13, the feud event, the "Kin in other houses" card and the father-in-law's character window render with no errors.

## Round 27: the map of who holds what

We tried five looks in a scratch page: today's dots, a clean dot map, territories, a dark sea, and territories on a dark sea. Territories won. The map on the Republic tab now shades each region by its holder year by year (`data/mapRegions.ts`, drawn by `ui/map.tsx`). The game's provinces are Roman exactly when `isRomanIn` says so; other land follows a short timeline of holders.

Checked in the game at 218 BC (Hannibal in Italy, you in Rome), 100 BC (the Cimbri and the Lusitanians, your command in Macedonia), 51 BC (Parthians in Syria, your command in Cilicia), AD 114 and AD 300 (Dacia lost to the Goths). Fixed along the way:
- The pin no longer covers the province name: the name moves above it.
- Syria no longer overlaps Cilicia's corner.
- Unowned slivers on the Danube delta and between Pannonia and Illyricum are filled.
- Sea names no longer catch the mouse.
- The legend's pin icon no longer fills the card.

`tests/map.test.ts` checks every year from 260 BC to AD 420: each province has an outline and a capital, the map's Roman provinces match the game's, and every holder is a known power. 26 test files and 84 tests pass (the bot-game sim was skipped because this is a display-only change).

The zoomed-in province and estate views were prototyped but are not in the game; they need a redesign first.

## Round 28: the province maps

Clicking a province on the world map now opens its own map (`ui/provinceMap.tsx`), drawn from Natural Earth 1:10m coast, lakes and rivers (`scripts/build-map-detail.cjs` writes `data/mapDetail.ts`) and hand-made province data (`data/provinceDetail.ts`). Buttons on the world map open "Where you are" and "Your estates"; the Estates tab has a button too.

What it shows, and what drives it:
- **Places.** The capital, cities, towns and ruins come and go with the year: Corinth and Carthage are ruins until Caesar's colonies, and Nicopolis appears after Actium. Clicking a place shows what it is.
- **Your house** sits at the capital if you serve there.
- **Your legions.** In a command, your legions show by name: one in winter camp by the capital and the rest at the frontier camp. In a war, the whole army is drawn at the front with its reach circle.
- **Trouble.** Out of war, a grey raiders' road comes from the province's present enemy. In a war, the enemy host and a broad arrow come in, and the border glows red.
- **The side panel** shows the war's progress and story, the province's meters, the governor, and a list of places. Your own command panel sits below the map.
- **The estates map** places each kind of property you own around Latium and Campania, with its net income a month. City property goes on a plan of Rome, and Apulia and the Spanish mines go in a "beyond this map" box. The total is listed beside the map.

Checked in the game at:
- 218 BC: Italy, with Hannibal.
- 140 BC: Hispania Citerior at war.
- 100 BC: Macedonia, Africa, Asia, Sicily, Sardinia and the two Spains, plus the estates map with 14 properties.
- 60 BC: Cilicia.
- 58 BC: Gaul and the Helvetii.
- 51 BC: Syria and the Parthians.
- 30 BC: Egypt.
- AD 114: Britain.
- AD 150: Dacia and Pannonia.

There were no console errors. Fixed along the way:
- Legion counters now pick the spot that covers the fewest names.
- Crowded names can be written to the left.
- Peoples' names next to the enemy, and off-frame, are dropped.
- The cartouche fits its title.
- On the estates map, town names under one of your estates are hidden.
- The plan of Rome sits clear of the cartouche.

`tests/map.test.ts` now also checks:
- every province has a detailed map whose first place is its capital;
- some seat of government exists in every year;
- all points lie in the area of the detail data;
- every kind of property has a spot on the estates map.

All 85 tests pass. The sim was skipped because this is display only. The single-file game grows by about 0.4 MB for the detailed coastlines.

## Round 29: hover cards on the province maps

Every mark on a province map now explains itself when the mouse is over it. The card follows the pointer and flips at the edges. It moves without re-rendering the map, so it stays smooth.
- **Places:** what the place is, how far it is from the capital in Roman miles as the crow flies, and the days' march at 20 miles a day. In a war, it also shows how far the place is from the enemy host. At the capital it shows who lives or governs there and its works. Hovering a name in the places list rings it on the map.
- **Your legions:** each legion's strength and veterans, the eagle, and loyalty. When the war is yours, it shows the battle odds for each of the three tactics, taken from `battleOdds`.
- **The enemy host:** strength, severity, progress of the war, the year it began and the Roman commander.
- **Raiders:** the province's enemies in this age and the chance of a war there this year. That chance is `warRisk × (1.5 − military strength/100)`, the same formula as `yearlyWars`.
- **Roads** (when paved), **rivers**, **mountains**, **peoples beyond the border** and **sea routes** each get a line.
- **Estates:** each property of a kind, with its upkeep state and net income a month, plus its distance from Rome. Rome and the towns also have cards.

Checked in the game for Macedonia (100 BC, command), Gaul (the Helvetii war) and the estates map, with no console errors.

## Round 30: zoom, orders and your marks on the map

**Zoom and pan.** Turn the mouse wheel to zoom about the pointer, up to three times closer. Drag to move, kept inside the map. Buttons do the same: closer, further, and the whole map.
- Labels and marks keep their size on screen, so zooming shows more rather than bigger.
- Hills are drawn at the zoom's density, only where they can be seen.
- Mountain names follow what is in view.
- The frame, cartouche, compass and scale bar are drawn in screen units over the map, so they stay put. The scale bar picks a round number of miles.
- A drag never counts as a click.

**Orders.** Clicking the seat of government, a town, a legion counter, the enemy host, your siege, your house or your post opens a card with what its hover card says. Under it are the real actions that belong there:
- **The seat:** govern, assizes, works, squeeze, prorogation, auspices, a vowed temple.
- **The army:** battle, march, forage, siege, winter quarters, drill, auxiliaries, auspices.
- **Your post:** serve the governor on a staff post; the camp actions as a soldier.

The engine decides what is open. Closed actions show why, and each button shows its cost and odds, with the description on hover. The map now stays mounted under events and results: after an order you keep your zoom and selection, and Escape closes only the window on top. On the estates map, clicking an estate (or its row) lets you repair, improve or sell each property, as on the Estates tab.

**Your marks.**
- **Battles:** `fightBattle` now records each battle in the province's state (`battles`, optional, at most 12, no save change). It stores where on the line of the war it was fought, from the war's progress at the time. The map draws each one as crossed swords: gold if won, grey if lost.
- **Works:** works stand under the capital, gold if your house built them.
- **Campaigns:** in a campaign, your army moves along the line into enemy country with its advance, a gold track behind it. The enemy stands beyond it, and a siege is drawn with its town and a progress ring. In a war, the map makes room beyond the border.
- **History card:** a "Your house in …" card lists patronage, the years your house governed, its works and your battles won and lost.

Checked in the game:
- Gaul at war with a campaign at advance 70 and the siege of Bibracte: wheel zoom, drag, selecting the army (orders with odds and one closed by the siege), then "Govern Justly" run from the seat. The result showed over the map, the map came back with the selection kept, and actions went from 3 to 2.
- Macedonia at peace: works, battles, history card.
- The estates map: selected an estate, repaired a farm from the side card, and zoomed.

There were no console errors. `tests/provinces.test.ts` checks that bot games record battles with sane positions. All 85 tests pass.

## Round 31: an audit by playthrough

This round played 41 bot games across every persona, background and start date, including child starts, plus 24 months in the browser clicking as a player would. It logged every text the player reads and checked it for broken wording, repetition, events that never fire and wasted actions. A separate read of the data and event text checked the history.

**Bugs fixed.**
- **Wards dying of debt:** a ward's money went negative (doctor's fees, school), and debt stress drove him to 100 stress. Above 85, health drained every month until the boy died at ten. A guardian now carries the worry of debt. The physician can't be called without the fee. A boy gets only his own childhood fevers, not the adult fever as well.
- **Early heirless deaths:** a healthy man under 40 with no heir now meets sudden death at a third of the usual rate. A game over by luck alone teaches nothing.
- **Wasted actions:** a choice the picker shows as closed (or one no longer offered) is refused without spending an action. Before, "Enrol in a Course: Already finished" cost an action.
- **The bribe that could not happen:** `bribe_offer` needs a motion before the Senate, but the random roll came before the month's motion was set. It is now offered just after the motion is set.
- **Nero's fall in AD 68** looked for him by cognomen, and so missed the Nero of the interludes.
- **A reigning Princeps of history** (Hadrian, say) could die years before his time, because only his future offices protected him. He now reigns until his recorded year, unless he is murdered or deposed.

**Text fixes.**
- "1 legions" is now "1 legion".
- "the forts of Tullius is begun" is now "Work on the forts of Tullius is begun".
- "dead at 38, , a martyr" lost its stray comma.
- Removed a stray "." after "Imperator!".
- A nameless "likes your company" now names the mother.
- Fixed ", Stress already 0" after an empty piety change, and the "+0 standing" and "+0 Stress" results.
- Sentence-initial town names are capitalised.
- A change of zero now prints nothing. A value at its floor or ceiling reads "can fall no lower" or "can rise no higher" instead of "unchanged (at its limit)".

**Era and accuracy.**
- **Events tied to their era:**
  - The philosopher has four texts by age (Athenian embassy, Rhodes, an imperial Stoic, a late Platonist).
  - The veterans have three: Spanish wars, unpaid generals' promises, and Tacitus' complaint of the long-service men paid off with marsh.
  - The Asian tax-farmers appear only from 123 to 48 BC.
  - The Vestal scandal ends in 382.
  - The circus has no factions before the 70s BC, then Reds and Whites, and Greens and Blues from Tiberius.
- **The keepers of the Sibylline Books** are the Ten before Sulla and the Fifteen after.
- **Martyrs' tombs** appear only after the martyr's death.
- "Mars Ultor" is now Mars Gradivus outside Augustus' age.
- The provincial auxiliary is no longer offered after AD 212, when the Constitutio Antoniniana made every free provincial a citizen.
- **Fixed from the history review:**
  - Sertorius' eye (the Marsic war, not the Cimbri).
  - Galba's murder (15 January, not the Ides).
  - Lactantius and Maxentius in 303.
  - Fabius as "Hannibal's paedagogus".
  - Domitian's killer (his niece's steward).
  - Nero's age at adoption (12) and his name.
  - The pontoon crossing of the Danube in 101 (the stone bridge came later).
  - Caligula's family in AD 30, Vespasian's grandfather, and several bios that cited works not yet written.
  - The Caudine Forks, "a generation ago" for Sicily, and the coinage of 250.
- **Map:** Bithynia and Pontus are separate kingdoms until 74 and 64 BC. Jerusalem's Temple stands until AD 70; the city is Aelia Capitolina from 132.

**Repetition.**
- Festivals come less often (40% a year rather than 60%), and each has a line that changes by the year.
- Fever has six texts by season.
- The street gang has four settings.
- The merchant's cargo changes with the age (Gallic wine, Alexandrian linen, Spanish fish sauce, Indian pepper), and so does the place the ship is lost.
- "Attend to Your Post" has four lines for each kind of post. Once merit is full it earns the Princeps' regard instead of only stress.
- The general's staff no longer borrows the Campus Martius failure lines.
- Wordings vary by the date (`vary` in util.ts), not the RNG, so a text reads the same each time it is shown.

**Seen but left for the user.**
- Every action opens a result window (65 windows in 24 months of the browser run). Simple results could be toasts.
- The soldier camp events never fire in the audit's games, because no audit persona enlists. In soldier starts they fire as meant: 82 in 461 soldier-months. The imperial informer needs a player who rules.

## Round 32: notifications, a detailed check, and six playthroughs

**Notifications.** The menu has a Notifications window, and the result window has a link to it. Results and events can each show as a window, a note in a corner, or nothing. There are four presets: Every result in a window, Quick notes, All notes and Silent. You can also set how long a note stays, which corner it uses, how many stack, and whether long results still open a window. Silent shows nothing, and the Chronicle still records the results. Settings are kept in the browser apart from the save.

**Detailed check.** A code review and a sweep of every tab, a character window and a province map on 14 mid-game saves found these, all now fixed:
- **A stray inline comment cut two terms out of the monthly stress sum.** Office and trial stress were never counted.
- The prodigy text printed a literal `${…}`.
- A bot could spin forever on a choice the engine refused. Bots now count an action only if one was spent.
- "Saint undefined": martyrs' relics before any martyr had died.
- On the province map, a drag could leave a click dead, the view kept a stale zoom after the map changed, and a selection could point at the wrong item after a refresh.
- "What next?" offered offices below the one you hold. It now names your next rung and the age you can stand.
- The dead in the Forum read "Dead since…" where their career belonged.
- Fires now strike every kind of property, not just tenements.

**Playthroughs.** Six were played in the browser, with notifications set three ways:
- the Gracchi start, with notes
- AD 98, with windows
- Constantine, silent
- a child of seven in 218 BC
- a soldier in 218 BC
- the Social War

None had console errors. Fixes:
- **Text:**
  - Punctuation seams such as ". ," and doubled stops are now tidied in every event, action and decision result (`fx.tidy`).
  - Signs are one style: "−18 Health" uses the same minus as "−300 denarii".
  - "Stress −0" no longer appears when you are already calm.
- **Repetition:**
  - The morning salutation varies, with the Princeps' mood.
  - Each calling has three kinds of month.
  - Each mystery cult has its own initiation.
  - Children have their own failures at lessons ("You spend the lesson drawing gladiators in the margin"), and so does the camp.
- **Fit:**
  - Only young men run at the Lupercalia (16–30).
  - A ward is not drawn into his guardian's client feuds.
  - A conscript or a man outside the Senate is no longer asked to act in an interregnum. The suffect consul is chosen without him.
  - "Polybius" is no longer a failed reading for a beginner.
  - The tactics course names Xenophon.
  - A calling that pays nothing at first says so.
- **Clunky:** enrolling in a new course while you are partway through one now warns that you will give up the months you have done.

## Round 33: six independent strategy players rate the game

Six fresh agents played the release build in a browser, with no access to the code, the docs or our opinions. Each played as one kind of strategy player for about 10 to 12 in-game years. Most chose the Gracchan Age start, and most also tried a soldier start.

| Player | Rating | One line |
|---|---|---|
| Crusader Kings / Europa Universalis veteran | 6/10 | A broad, lively simulation under a repetitive loop of monthly actions; the history happens offscreen |
| Civilization / Stellaris / Old World player | 6/10 | Transparent, deep systems, but after year 3 money snowballs and nothing pushes back |
| King of Dragon Pass / Reigns narrative fan | 6/10 | Very good prose and a gripping soldier start; too many choices end in "+3 Influence" |
| Min-maxer | 6/10 | Honest odds, wide systems, solved by a money engine in two years |
| Rome history buff | 6/10 | The best flavour writing in a Roman game; the history drifts and the big moments are offscreen |
| Into the Breach / FTL player | 5/10 | A polished first hour, then about ten years of the same three clicks |

They would pay $5–15 as it stands, and $15–25 with the changes below.

**What all six said.**
1. **The scenario's great crisis happens in the log.** Tiberius Gracchus' death was one line in the Chronicle, with no event and no side to take. The same was true of the Catilinarians in 63.
2. **The years from about 20 to 30 are a grind.** Between the military tribunate and the quaestorship, players repeat Plead a Case, Take On Clients and Work at Your Calling for years.
3. **Events and lines repeat word for word.** Examples: Thugs, Fire in the Subura, Old Soldiers, the rhetoric topics, "Dormice in honey".
4. **Hidden caps.** Influence sat at a ceiling while results said "+3 Influence", and dignitas drained with no explanation.
5. **Where you are doesn't matter.** A military tribune in Spain still pleads in Rome and trains "on the Campus".

**What four or more said.**
- **Money breaks the economy.** Army-supply ventures return about 9% a month, money buys dignitas and elections, and there is no sink for it.
- **There is no opposition.** A Gracchan agrarian law passed 34–1 with no veto and no backlash, and elections sat at 96–100%.
- **The soldier start is the best part.** It has named tentmates, camp events, and battles with odds.

**Praised.** Odds are shown on choices, and results state their numbers. The election breakdown. The law-drafting screen. The Senate debates. Rival houses with visible plans. Kin events: a father's trial, the house's hidden debt. The festival writing.

**Bugs fixed this round.**
- **Famous men lost their first names**, whenever a generated man already had the same full name. Examples: "P. Sempronius Gracchus" for Tiberius, "C. Fabius Maximus", "M'. Cornelius Scipio". A historical figure now always keeps his name.
- **Month-end lines appeared twice:** ventures, and children finishing a course. They were logged where they happened and again at the turn of the month. A child's course could also start with no name ("  begins Grammar"), for daughters.
- **Recent Events grouped different lines under one label** ("×3 … Spanish oil" for three different ventures). Groups now show the shared heading, the count, and the latest line.
- **Influence:**
  - Gains now stop at what your rank allows, and the result says so: "Influence is at its limit for your rank (61: it rises with office and dignitas)".
  - The top bar's tip names the limit.
- **"No actions next month"** (sailing to Rhodes, withdrawing) left one action, because a month always kept at least one. A month away now takes them all.
- **End Month:** the browser's confirm box is gone. With actions left, the button itself asks "3 actions unused. End anyway?" and a second click ends the month.
- **Galba could die of old age** on New Year's Day 69, before the Praetorians' beat, and Vespasian then reigned for a month before Otho. In the Year of the Four Emperors each reign now ends as history tells it.
- **Houses and names:**
  - Houses are named in the plural everywhere ("The Julii", not "The Julius"), including the rival-plan event.
  - Daughters in one house no longer share a name ("Calpurnia Maior" twice), and the Maior is the elder sister.
  - Two of the player's sisters are Minor and Minima.
  - A rival's grand marriage turns a different house each time, not always the most prestigious one, which had fired three times.
- **Odds added** to:
  - the circus bet
  - the loan to a noble (85%: 23,000 back in 6–18 months)
  - rest during a fever
  - staying in a plague
  - "Spoil a Rival's Plan", whose card showed 0% before you picked a target
- **Family tab:** "Head of the house (you)" only when you are the head. The household is run by your wife, your mother or a steward, whichever you have.
- **The arranged bride's alliance** named your own house, because it was read after the marriage.
- **Smaller text fixes:**
  - "his house +10" is no longer promised for a trial in your own house.
  - "a olive grove" is now "an olive grove".
  - The laws table read "Senatoriaof the age".
  - "Your influence −6" is now "Influence −6".

**History fixed this round.**
- **Games and festivals:**
  - The circus fires in the month of its games: Ceres (April), Apollo (July), the Roman Games (September) and the Plebeian Games (November), each from the year it was founded.
  - The festival calendar leaves out the Megalesia before 204 BC, the Floralia before 173 and the Plebeian Games before 220.
  - Camp fever names the season it strikes in.
- **Laws:**
  - The Lex Claudia (218) is in force at the 140 BC start.
  - The Lex de Maiestate can't be proposed before 104 BC.
- **Ages:** the bios of the famous men no longer state an age, which went stale beside the real one ("22 … Twenty-three"). Caesar was "just elected" Pontifex Maximus in January 63; it now says "elected this year".
- **Varro** is no longer cited in 140 BC.
- **House names:**
  - Personal honours (Sapiens, Creticus, Hybrida, Catilina, Ravilla) are no longer house names, and a famous man joins his own branch of the gens.
  - The Claudii Marcelli and the Servilii Vatiae are plebeian branches, not patrician.

**Left for the user (design).**
- Make the crises playable: the Gracchan bill and riot, and the Catilinarian debate.
- Fill the years between offices.
- Fix the money curve.
- Add opposition: vetoes, backlash, contested elections.
- Make where you are matter.
- Cut repetition with per-save cooldowns on flavour lines.

## Round 34: smoother play, and the four buckets of depth

All six Round 33 players said the quality is good but what you do each month is shallow and repetitive. This round fixes what was quick to fix and sorts the rest into four buckets of depth in `docs/DEPTH.md`:
- **A. Living history:** the age's crises as playable chains, starting with the Gracchi in 133.
- **B. A month that matters:** postings that take you out of Rome, a season's focus, ambitions, passing quiet years.
- **C. A world that pushes back:** named rival candidates, the veto and backlash, charges you answer, the money curve.
- **D. People and memory:** opinion breakdowns, recurring named people, kin with ambitions, a per-save memory of lines.

**Less repetition.**
- **More wordings:**
  - Banquets have six menus.
  - Rhetoric lessons have eight subjects, and the other school stages have six lines each.
  - The front-rank charge has five lines.
  - Legion service has its own failure lines, not the Campus ones.
- **Longer cooldowns (months):**
  - street thugs: 12 → 30
  - fire in your tenement: 18 → 36
  - the old soldiers: 20 → 40
  - slander: 10 → 24
  - omens: 14 → 24
  - the merchant's proposal: 12 → 24
  - a client in trouble: 10 → 20
  - dinner invitations: 6 → 10
  - loaded dice in camp: 18 → 30
  - the matrons: 18 → 30
  - the in-laws' feud: 30 → 48
- **Feuds:** a rival house now schemes at most every six months, and never plays the same trick twice running. Before, "Mockery at the Table" could come two months in a row.
- "We are family now" no longer greets you four years into a marriage.

**Numbers explained.**
- **Action payoffs:** an action's detail now says what success gives, and what failure costs. This covers Plead a Case (and the three full cases a year), Take On Clients (how many clients, and what they do), Manage Your Affairs, Speak from the Rostra and Serve with the Legions.
- **Closed actions** no longer show success odds.
- **Top bar:**
  - The dignitas tip gives the floor your offices guarantee, and how much fades above it each month.
  - The popularity tip gives the level it drifts back to.
- **Vote tallies say whose votes they are:** "34 tribes to 1", "203 senators for, 97 against". A law the Senate passed and the people rejected reads "Senate yes, people no", not "Failed 203–97". The tribes' count now always agrees with the result.
- **Marriage odds:** each match's odds show their causes on hover:
  - the base
  - their house against yours
  - your relation with them
  - faction
  - both patrician
  
  A refusal gives the same reasons, not "Perhaps when your house stands higher".
- **Ventures:**
  - A cargo due in winter shows "in port till April".
  - Net worth counts money staked in ventures.

**Smoother.**
- **"↻ Repeat last month"** on the Actions page does last month's actions again, in order. Anything no longer open is skipped, and one report covers all of it.
- **Property:** a warning when a property slips into disrepair (below 40%), with how to repair it.
- **Purchases:** buying a property that costs a fifth of your cash or more (at least 10,000) asks for a second click on the card.
- **Career page:** after declarations close, offices you could stand for read "Eligible next year", not "Eligible".

## Round 35: the Gracchan crisis as a story you live through, postings abroad, and scenes

The first step on DEPTH.md buckets A and B, and on the look of big moments. The user wants to playtest the game themselves before showing it anywhere.

**The arc engine** (`engine/arcs.ts`): the age's crises as stories in stages.
- A stage comes on history's date.
  - A man who is there (an adult in Rome, free to act) gets a scene with choices and odds.
  - A man who is not hears it as news, and is remembered as away.
- **No late starts:** an arc never starts late, so a save loaded after its first date does not replay it.
- **Deaths the arc tells:** ordinary mortality leaves a famous man alone while an arc tells his death.
- **Where you stood:** every stance goes on the character screen ("Where you stood") and into the house chronicle.

**The Gracchan crisis, 133–132 BC** (`engine/arcGracchi.ts`), in six scenes:
1. The land bill.
2. Octavius' veto and his deposition.
3. The treasure of Pergamum and the land commission. The Sempronian law comes into force here.
4. The second candidacy.
5. The Capitol. Standing by Gracchus: 8% you are killed, 30% you are badly hurt. Tiberius dies whatever you do, when you choose, or as news if you are away.
6. The reckoning. Popillius' court for his friends: flee, defend yourself (an oratory check, failure means exile), or recant. The hissing crowd for Nasica's men.

**The echo:** in 123 BC Gaius Gracchus sends for his brother's friends and hunts his brother's killers.

**Postings** (`engine/postings.ts`):
- **On a governor's staff,** the month has work of its own:
  - Ride the Frontier: martial odds, with a wound risk.
  - Court the Provincials: clients, and the province's regard. At 45 it makes your house its patron when you come home.
  - Write to Rome: popularity, influence, and a house's regard.
- **Four posting events:**
  - an embassy against the tax-farmers
  - the governor down with fever, and the province yours for a month
  - a hostage prince
  - an ambush
- **Military tribunes:** a military tribune in a war year is offered a posting with the legions, as "military tribune under" the governor.

**The look.**
- **Crisis scenes** have their own head:
  - the sky over the city from dusk to torchlight, with the temple on the hill in silhouette
  - the arc's name, the date, and a mark for each stage
  - the choices as cards, with their odds set under a rule
- **The everyday screens:**
  - quieter card borders and more air
  - top-bar labels in small capitals, not shouting capitals
  - more space between Recent Events lines

**Fixed during the round.** The death of Tiberius was logged a month before the Capitol scene asked you where you stood. It is now told when you choose.

**Checks:**
- typecheck passes.
- 94 tests pass. They include the new arc tests (present, absent, no late start, the 123 echo, every stage tagged) and the posting tests.
- `npm run sim` runs with no crashes (n=24 a persona). Careerist 92/79/42, demagogue 96/96/79, merchant 100/58/42, warlord 92/58/29, random 96/71/29. The careerist's consulships fell from 67% to 42%. Small samples swing, and bots now take sides on the Capitol, but tuning is on hold (the user's call), so this is noted, not chased.
- In the browser: the land bill and Capitol scenes, with no console errors.

## Round 36: three more crises of the age

The user chose more crisis arcs next. All three are built on the arc engine from Round 35, and history keeps its course in each: Catiline falls at Pistoria, Caesar dies on the Ides. Your choices decide your own fate and memory.

**The conspiracy of Catiline, 63–62 BC** (`engine/arcCatiline.ts`), in five scenes:
1. The consular elections: new accounts for every debtor in Italy.
2. The dinner at Laeca's house. Going carries a 25% chance a slave of Cicero's knows your face. You can also take the story to the consul.
3. "How long, Catiline?": a senator sees the benches empty around Catiline, and stays or moves away.
4. The Nones of December debate, which was already in the game and is now a stage of the arc.
5. After Pistoria:
   - The friends of Catiline face the courts and the informer Vettius: withdraw, defend yourself (an oratory check, failure means three years' exile), or pay him off.
   - Cicero's friends share his glory.

**The echo in 58 BC:** Clodius' law against men who put citizens to death without trial.
- If you spoke for death, it comes for you: go into exile with Cicero, face the gangs (an oratory check, failure means a beating), or pay them off.
- If you stood with Catiline, Clodius' gangs offer their friendship.

**Sulla, 88–82 BC** (`engine/arcSulla.ts`), in four scenes. The history is still told by the existing Sulla beats; the scenes are where you stand in it.
1. Sulpicius' law giving the eastern command to Marius.
2. Legions in the city: fight at the Esquiline (6% killed, 25% wounded), open your door to Sulla's officers, or bar it.
3. Marius' return, in two forms:
   - For Sulla's men: flee to his camp in Greece for four years, hide (15% found and killed), or beg Marius.
   - For everyone else: hide a Sullan neighbour (15% found), walk in Marius' train, or keep your door shut.
4. The lists:
   - Marians get the existing proscription scene, now a stage of the arc.
   - Others may buy the goods of the proscribed, or stay out of it. They may also put the head of a house that hates theirs on the list. He dies, and his house becomes your mortal enemy.

**The Ides of March, 44–43 BC** (`engine/arcIdes.ts`), in four scenes:
1. The Lupercalia crown.
2. The Ides: join the conspirators, warn Caesar (he holds your note unread), or stay home.
3. The aftermath:
   - The Liberators' men see the mob after the funeral: leave with Brutus and Cassius, face the street (20% hurt), or make peace with Antony.
   - Everyone else chooses between Antony, the boy Caesar, and Cicero.
4. The triumvirs' lists:
   - The Liberators' men sail to Brutus, buy their name off, or hide (30% found and killed).
   - Caesar's men take a share of the spoils, or refuse it.

The arc does not start if the Republic has already fallen some other way.

**The engine.** A stage now waits until the last scene of its arc is answered, because which scene comes next can depend on the answer. The bots found this: the Ides scenes queued up behind a stuck event and chose the wrong aftermath.

**Writing.** The arcs use the names Rome used: Sulla, Marius, Caesar, Brutus, Antony, Catiline, Cicero. The formal "L. Cornelius Sulla" appeared three times in one paragraph.

**Fixed:** the Sulla march scene came a month after the log had told the whole story. It now comes as he marches.

**Checks:**
- typecheck passes.
- New tests:
  - Catiline's five scenes for a senator; his death in 62; Clodius in 58.
  - Sulla's four scenes on both sides.
  - Caesar dies in 44 whatever you do.
  - A stage waits for an unanswered scene.
- 100 tests pass.
- `npm run sim` runs with no crashes. Careerist 92/79/46, demagogue 96/96/79, merchant 100/58/42, warlord 92/58/33, random 96/71/29. These are close to Round 35; tuning is still on hold.
- In the browser: the Ides and the Legions in the City scenes, with no console errors.

## Round 37: Cannae, a standing focus, quiet years, ambitions

The user's direction: every depth item needs doing, so keep building through all of them.

**Hannibal in Italy, 217–216 BC** (`engine/arcCannae.ts`). The war with Hannibal is played by the war engine, whose battles can go either way, so the scenes follow the war as it actually went in this game:
1. Trasimene. If the battle was lost: "We have been beaten in a great battle", and the people must choose a dictator. If it was won: the debate on how to fight him. Call for Fabius, call for a fighting general, or go to the temples.
2. Hannibal's paedagogus, only after a lost Trasimene: the Metilian law making Minucius equal to the dictator. Vote for it, speak against it (with an oratory check), or stay away.
3. Eight legions: the elections for 216. Canvass for Varro or for Paullus, or ride with the legions.
4. Cannae:
   - A man with the legions is on the field. If the battle is lost: cut your way out (15% killed), stand with the consul Paullus (40% killed, a decoration if you live), or surrender. If it is won: the pursuit, or the wounded.
   - In Rome: the mourning (Fabius' measures, Hannibal's envoy, the slave legions), or the relief.
5. The captives: the Senate thanks Varro and refuses the ransom (vote for it, against it, or ransom men of your own tribe). A man who surrendered is in Hannibal's camp: buy his freedom, try to escape (a martial check), or be sold into Greece.

**The war engine** now records how each great battle went. A famous man whom history kills in a battle (Flaminius at Trasimene, Paullus at Cannae) waits for that battle, and lives on if Rome wins it. Before, Paullus could die "at Cannae" in a year when Cannae was won.

**A standing focus** (`engine/focus.ts`, on the Actions tab). Choose a routine: the courts, your clients, your calling, study, arms, the Forum, your estates, or your duty (the work of the post you hold).
- Actions you leave unused at the end of a month go to it, exactly as if you had clicked them, so the numbers do not change.
- End Month no longer asks "end anyway?" when the focus will spend the actions.
- This answers "the same three clicks for ten years".

**Passing quiet years** (`engine/passtime.ts`). "Pass the time": half a year, a year, or two years on your focus, with no chance events and no festivals.
- Births, deaths, elections, wars, rival plots and the crises of the age still stop the clock.
- You abstain in the Senate meanwhile.
- A summary shows what the time brought: denarii, dignitas, popularity, influence and clients.
- In six test lives, most passed years ran their full twelve months.

**Ambitions** (`engine/ambitions.ts`). "Set Your Heart on Something" (a Self & Household action that costs no action) picks a goal:
- Prince of the Bar: win fifteen cases.
- A Great Patron: a hundred more clients.
- A Senator's Fortune: be worth a million.
- Win Over a House: aimed at one house, which becomes an ally.
- A Name in Stone: raise a building.
- Consul in Your Year: all three offices by 42, or the ambition fails.
- A Triumph.
- A Learned Man: Learning 15.

Progress shows on the character page. Each third of the way brings dignitas +2 and stress −3. The end brings a scene, the reward, and a line in the house chronicle.

**Checks:**
- typecheck passes.
- New tests:
  - Cannae on both outcomes, and Paullus' fate.
  - The man on the field.
  - The focus spends the actions; with no focus, nothing happens.
  - Quiet months bring far fewer chance events.
  - Passing time stops at an event.
  - The ambition picker; thirds and completion; Consul in Your Year failing; winning over a house; won cases counting.
- 111 tests pass.
- `npm run sim` runs with no crashes. Careerist 92/79/46, demagogue 96/96/79, merchant 100/58/42, warlord 92/58/33, random 96/71/33. These match Round 36: bots spend all their actions, so the focus does not touch them.
- In the browser: the After Cannae scene, the focus bar, a passed year, and the ambition card, with no console errors.

## Round 38: the lesser offices

**The boards of the vigintisexviri** (`engine/boards.ts`). A young man from 18 to 30, not yet quaestor, can "Seek a Lesser Office".
- Asking costs 3 influence, and you can ask once a year. The odds are shown; they rise with your dignitas, your house's prestige and your influence.
- A place gives a year on one of four boards, each with its own monthly work on the Actions tab (with odds) and one hard case in the middle of the year:
  - **Master of the Mint** (*tresvir monetalis*): strike the silver (a stewardship check). The hard case is your coin: your ancestors (house prestige +2), the gods, or a message for the times.
  - **Keeper of the Prison** (*tresvir capitalis*): the night watch (an intrigue check). The hard case is a great house's freedman with a purse, asking that a condemned slave be silenced early.
  - **Judge of Freedom** (*decemvir stlitibus iudicandis*): freedom suits (a learning check). The hard case is a stolen girl and a senator's claim.
  - **Warden of the Streets** (*quattuorvir viis purgandis*): clear the streets (a stewardship check). The hard case is a consular's portico blocking the street.
- At the end of the year: dignitas +5, and a line in the house chronicle.
- The board shows on the Career page, and the "Your duty" focus does its work for you.

Priesthoods were already in the game (augur, pontifex, and the rest, through the Gods tab).

## Round 39: a world that pushes back (first pieces)

Three pieces of bucket C, all aimed at the playtesters' "no opposition" complaint.

**A named rival in every race** (`engine/rivalCands.ts`).
- When you stand for office, the man nearest the line between winning and losing becomes your chief rival. He is named in the log and marked in the race table.
- Through the spring he campaigns against you, about one month in two:
  - **A great house endorses him** (+4 to his campaign): call on the house yourself (50% to halve it), or let it go.
  - **He buys votes** (+6): prosecute him for bribery (a trial next month; win and he is exiled), expose him in the Forum (an oratory check), or outspend him (which raises your own exposure to a bribery charge).
  - **He tells stories about you**: answer from the Rostra (an oratory check), or keep silent (popularity −2).
- His campaign shows in his score as its own line, "His campaign against you".
- "Treat with Your Rival" (influence −10 and a sum, once a year): he may stand down and leave the race. The odds are shown and rise the further behind he is.

**Feuds that take work** (`engine/houses.ts`).
- Gifts, dinners and calls can bring a house in feud no warmer than −20. The feud no longer ends after four banquets.
- "Offer Terms of Peace" ends it: a public apology (dignitas −12), a favour (influence −15) or a blood price (10,000 denarii plus 300 per point of the house's prestige).
- The odds are shown for each, and are better the warmer the house already feels.
- Refused terms are paid all the same, and you must wait six months to offer again.

**Charges you answer** (`engine/courts.ts`, `engine/rivals.ts`).
- A rival house whose plan is to prosecute no longer gives up with "He finds no charge that will stick" when you are clean or not yet a senator. He sues you instead, over your father's will and your boundaries.
- You fight it in the trial scene you already know: plead yourself, hire an advocate, or bribe.
- Losing a civil suit costs damages (a fifth of your money, at least 5,000) and dignitas −5, never exile.
- A senator with real exposure (15 or more) still faces extortion or bribery charges.

**The veto and the backlash** (`engine/backlash.ts`, `engine/backlashState.ts`).
- **The veto.** A bill that some bloc truly hates (stance −0.4 or worse) can draw a tribune's veto when you propose it. The law picker shows the odds: up to 60%, lower with popularity and intrigue. When a tribune vetoes, you can:
  - let the bill lapse
  - lean on him (influence −12, odds shown)
  - buy him (8,000 denarii, 60%, bribery exposure +10)
  - as a tribune carrying the bill to the Plebeian Council, have the tribes depose him, as Tiberius Gracchus did. The vote then goes ahead, at a heavy price.
- **The backlash.** A radical law of yours that passes leaves heat behind it, and deposing a tribune adds more. While the heat lasts, trouble comes, and each scene uses up some of the heat:
  - Stones at your door: arm your clients, bar the doors, or go out and speak.
  - A dagger in the crowd: a bodyguard, or going about as before (20% stabbed, 4% killed).
  - Once your office no longer shields you, a charge of public violence. It is stronger if you deposed a tribune or armed your clients.

**Checks:**
- typecheck passes.
- New tests:
  - The boards: seeking a place, a year on each board, every scene.
  - Civil suits.
  - Feud terms, and the relation cap.
  - Rival candidates: the push, every move, prosecution, standing down.
  - Veto odds, a lapsed bill, heat bringing trouble, every backlash scene.
- Fixed along the way:
  - Paullus could die of old age in 216 BC before Cannae was fought, or after Rome won it. Ordinary mortality now spares a man history kills in a battle until the battle is fought; if Rome wins, his clock moves on eight years.
  - In BC years the first feud of a game could never start: the "months since the last feud" check compared against −99, which is still in the future of a negative month count. Fixed.

## Round 40: people who remember you (bucket D, first pieces)

**Men you have known** (`engine/acquaintances.ts`).
- Small men you meet along the way are kept by name, at most eight waiting at a time. You meet one about once a year at most, and only in Rome:
  - a tradesman whose case you won (after a won case)
  - a poor poet (once you have some standing and money)
  - an old centurion (once you have served)
  - an informer from the Treasury (with intrigue 7 or more)
- How you treat him decides what he does when he comes back, two to seven years later:
  - The client brings his guild: canvassing +4 if you are standing for office, or clients and popularity.
  - The poet writes a poem in your honour (dignitas and popularity), or a satire if you turned him away.
  - The centurion brings his veterans, which also cools any backlash heat, or trains your household (martial +1).
  - The informer sells you a name, or sells your secrets (bribery exposure +6).
- The character screen lists them under "Men you have known", with what became of each.

**Lines that wait their turn** (`engine/rng.ts`).
- Every list of prose lines now remembers, per save, which lines it has given. It serves the unused ones first, and when a list starts over it never repeats the line it just gave.
- Name lists and short labels are picked as before.
- The memory is kept for at most 400 lists, and survives a save.

**Kin with ambitions of their own** (`engine/kinAmbitions.ts`).
- **A son or brother stands for office.** In the spring, a man of your house who is old enough and has the right may ask to stand (at most every other year). You can:
  - back him with everything: money and influence −8, his odds +25%
  - lend him your name: influence −3, odds +10%
  - tell him to wait: his opinion −15

  The odds are shown before you choose. The month after the elections he wins or loses. If he wins he takes a seat among next year's magistrates (never yours), and it goes into your house's history.
- **A brother who resents you.** When you are head of the house and a brother likes you little, he may ask for his share of your father's estate. You can give him money, find him a place, or refuse. A brother refused who comes to hate you dines with your enemies and talks. You can buy his silence, try to make peace (odds shown; if it fails, bribery exposure +6), or cut him off (bribery exposure +6, dignitas +2).
- **A wife whose salon acts.** A wife with intrigue 5 or more sometimes acts on her own. She makes a friend of a great house that now expects your vote, or she quarrels with its matron in public. You can stand by her or undo it, and either way it costs you with her or with the house.

**Opinion tips.** Hover any opinion number (in the family lists, the guardian line, the Senate bargains) to see why he feels as he does, as on his character screen.

**Checks:**
- New tests:
  - Kin ambitions: a son asks, backing shows odds, a won seat goes to him and never takes yours, a lost race leaves the seats alone, every option of every scene.
  - Acquaintances: meeting, remembering, coming back once, nothing abroad, every option of every meeting and return.
  - Line memory: no repeat until every line has had its turn, no line twice running, names untouched.

## Round 41: Gaius Gracchus, and the Year of Four Emperors from the inside

**The Brother** (`engine/arcGaius.ts`). The single scene of 123 is now an arc in six scenes. It runs whether or not you took a side in 133; Gaius greets you by what you did then, or counts you as a stranger if you did nothing.
1. **The Brother** (123): stand with him, oppose him, or keep your head down.
2. **Grain and the Juries** (123): speak for or against the grain law, or buy a share in an Asian tax company (10,000 denarii; 80% it returns 16,000 the next year). The grain law comes into force either way.
3. **The Citizenship for the Latins** (122): speak for the Latins (the allies remember), back Drusus' empty colonies, or say nothing.
4. **The Last Decree** (121, senators only): vote for the Senate's first "see to it that the Republic takes no harm", speak against it, or leave before the vote.
5. **The Aventine** (121), with four choices:
   - Go up the hill to Gracchus: 25% you die; if you live, four years of exile and the plebs' lasting honour.
   - Go down with Flaccus' son to plead for terms: an oratory check.
   - Arm yourself and go up with the consul.
   - Bar your doors.

   Gaius dies in 121 whatever you do.
6. **A Temple of Concord** (120): speak for or against Opimius at his trial. He is acquitted either way.

Away from Rome, each scene comes as news in the log.

**The Year of Four Emperors, from the inside** (`engine/arcFourEmperors.ts`). In the AD 68 start the emperors still rise and fall on their dates. A player in Rome now lives through it in six scenes:
1. **The Old Man From Spain** (October 68): ride out to meet Galba, lend Otho money (8,000 now, 16,000 back if he becomes emperor), or keep away.
2. **The Fifteenth of January** (69): try to save Piso at the temple of Vesta (15% you die), hail Otho at the Praetorian camp, or bar the door.
3. **North to the Po** (April 69): ride with Otho's army (10% you die at Bedriacum), go north with the Senate and face the soldiers at Mutina (an oratory check), or plead illness.
4. **At Vitellius' Table** (August 69): send word to Flavius Sabinus (25% Vitellius' spies find out), give Vitellius a dinner, or keep your head down.
5. **The Capitol Burns** (December 69): go up to Sabinus (25% you die), hide a Flavian in your house, or stay indoors.
6. **The Reckoning** (February 70), if you took a side: the Flavians reward their friends, and Mucianus makes the Vitellians pay.

The tally counts the Flavian side above 0. Odds are on every choice. If you take the purple yourself, history leaves its course and the scenes stop.

**The sim bots** no longer volunteer to die in an arc scene. Every bot but the random one now skips a choice whose odds include its own death ("25% you die"). Before this, a bot that always took the first choice went up the Aventine every time, and the soldier test saw 8 deaths in 16 lives.

**Rome-only actions abroad:** sacrifice at the temples, the feud actions and the morning call at the palace are now blocked while you are away from Rome ("You are away from Rome."), as banquets and the salon already were.

**Fixed:** ordinary old age could kill a man whose death an arc under way tells on a set date: Tiberius before the Capitol, or Gaius before the Aventine. Arc-scripted men no longer die in bed before their scene.

**Checks:**
- New arcs tests:
  - 140 BC to 120 BC with each Aventine choice.
  - AD 68 to 70 with three paths through the Year of Four Emperors.
  - Rome-only actions are blocked abroad.
- A probe across three seeds and three choices saw all six scenes every time, Gaius dead in 121, and the stances recorded.

## Round 42: why the careerist's numbers jumped, and bribery trials after the vote

**The jump was mostly noise.** Round 41's table showed the careerist at consul 79%, up from 46%. Each row of the sim is only 24 games, and any change that adds or moves a dice roll reshuffles every roll after it, so the same seeds play out different lives. Measured on 48 to 100 games with the same seeds:
- The code before Rounds 38–41: consul 56%, praetor 88%.
- The current code: consul 62–65%, praetor 90–92%.
- The current code with rival candidates switched off: consul 60%.

Consul sits inside the 40–65% target. Praetor was already high before these rounds; it waits on tuning.

**The real problem was the rival's trial.** A bot answered every bribing rival with a prosecution. The case started strong (evidence 65) and was tried before the vote, so in 31% of races (447 of 1,462) the chief rival was in exile on election day. A player could have done the same.

Now:
- **The trial comes the month after the vote**, as Roman law had it. A charge cannot take a rival out of the race.
- **If he wins a seat and is convicted, he loses it**, and the next man in the poll takes it (as Cotta and Torquatus did in 66 BC). That may be you.
- **The case is weaker against a man of a great house or high standing**: evidence 20–42 instead of 65.
- **The odds are shown before you choose:** about how likely a conviction is if you plead it yourself unprepared.

After the change no rival was out of the race on election day (0 of 1,353), and the consul rate held at 62% over 100 lives.

**Checks:** a new test checks that the trial falls after the vote, that the estimate leaves no trial behind, and that a convicted winner's seat passes to the next man in the poll.

## Round 43: six new raters, a benchmark and segment depth

Six fresh agents played the release build with no access to the code or the docs. They rated it **7, 7, 7, 6, 6 and 6** (average 6.5, up from 5.8 in Round 33). The benchmark against other games and the depth of each of 13 segments are in `docs/BENCHMARK.md`. Their full reports are in `docs/playtests/round43/`.

**The segments, best to worst:**

| Rank | Segment | Average |
|---|---|---|
| 1 | History arcs | 7.7 |
| 2 | Presentation | 7.0 |
| 3 | Senate | 6.5 |
| 4 | Childhood | 6.0 |
| 5 (tie) | Month loop | 5.5 |
| 5 (tie) | Elections | 5.5 |
| 7 | Rivals | 5.3 |
| 8 | Religion | 5.0 |
| 9 (tie) | Family | 4.8 |
| 9 (tie) | War | 4.8 |
| 11 (tie) | Money | 4.2 |
| 11 (tie) | Endgame | 4.2 |
| 13 | Courts | 3.8 |

**Bugs they found** (fixed in Round 44; the number of raters who saw each is in brackets):
- **Coming of age fires twice:** "The Toga of Manhood", or taking the toga early, then "You Come of Age" [4].
- **A civil suit is logged as "Trial: Electoral bribery"** [5].
- **Suits are filed against a sitting consul or a governor holding imperium**, and the governor's actions then vanish [4].
- **The triumph card reads "Triumph number 0 of your house"** [3].
- **The scripts and the simulation disagree:**
  - Opimius is consul on the Aventine, but the consul list shows Popillius and Scaevola, and Men of the Age shows Opimius as "no office yet" [3].
  - A dead Pontifex Maximus (Nasica) is still listed [2].
  - Galba is "master of Rome" in June 68, but still on the Flaminian Way in October [1].
- **Exile is cosmetic:**
  - Exiled men stay in the Senate, are convicted again, and become consul.
  - Nasica, exiled in Aprilis 133, leads the senators on the Capitol in Sextilis.
  - A posting sends you to serve under a man you just exiled [1].
- **Text that ignores the family you actually have** [3]:
  - "train your sons" with only daughters
  - "your wife dines with other men" while widowed
  - "Your wife, Mucia Quinta, has died", where Mucia was the son's wife
  - a dead mother speaks at the Parentalia
  - the "father's will" lawsuit while the father lives
- **Events that ignore where you are:**
  - a philosopher's lectures in Rome, the city fever, and a poet while you are abroad
  - "retire to your villa" offered to an optio in a legion [4]
- **Premises that have vanished:**
  - the steward event after the theft is proven
  - the bully event after you become friends
  - the insula fire on a 0% ruin
  - "Recalled from Exile" after only withdrawing to your estates [3]
- **The atrium is empty** although the background says your grandfather was consul, while events mention the masks [2].
- **Display and counting:**
  - unrounded numbers ("Asia's regard 12.9351")
  - war progress "158/100"
  - "21th case"
  - "Win Over the Cornelii" twice in the ambitions
  - a duplicate bride in the marriage list
  - the "Promoted Centurion" log line for an optio
  - "plebsship"
  - "a advocate"
  - "1 properties"
  - "Cottarival", with the badge glued onto the name
- **Wrong text pool:** the quaestor's "Audit the Treasury" uses estate lines; the quaestor at Ostia gets the treasury duty [2].
- **Wrong commander:** a military tribune who chooses Scaevola in Sicilia serves Orestes in Hispania [1].
- **A healthy 18-year-old "dies suddenly"** with no warning [1].
- **Election results:** one listed the same man twice, and two winners were not in the projection [1].
- **Kin stand again** for military tribune after already holding it [1].
- **Calendar:** the vows of 3 January fire in February; a November log line begins "On the Nones of December" [1].
- **Anachronisms:**
  - Caesar is a playmate aged 7 in 63 BC.
  - Tacitus and Pliny the Younger are adult senators in AD 68.
  - The sanctio clause cites Saturninus in 117.
  - Gaius Gracchus is tribune in 133 [2].
- **Tutorial:**
  - Next can't be clicked under the opening event.
  - It recommends adult actions to a boy.
  - It says unused actions are lost, though they go to the Focus [1].

**Exploits:**
- Serial prosecution from 20: 21 wins in 25 trials, dignitas from 13 to 571.
- The extortion court bribe every month: 276k to 847k.
- Squeezing Sicily: 600k in 7 months.

## Round 44: the Round 43 bugs and exploits, fixed

Every bug and exploit in the Round 43 list is fixed, except the serial-prosecution exploit, which the courts work (Round 45) takes on. The main changes:

- **Coming of age** fires once. A boy who takes the toga early gets "A Year to Learn" later, not a second coming of age.
- **Trials:**
  - A civil suit is labelled as one, and says what it is about. It is a will only if your father is dead; otherwise a boundary stone, an old loan, a wall or a water channel.
  - A house sues a clean man at most once in five years.
  - A magistrate in office, or a man abroad with imperium, on a staff or in the legions, cannot be tried. The charge waits until he is back and out of office.
- **Exile sticks:** a condemned man loses his seat in the Senate and any office, falls out of the lists, and may be recalled only after ten years (10% a year). He plays no part in the history arcs while away.
- **The Fasti:**
  - Famous men win the offices history gave them (84 of 84 checked), and men seated between start dates keep their later careers.
  - The ballot is the same field as the projection, and no man is listed twice.
  - A dead man leaves every seat. A new Pontifex Maximus is chosen when the old one dies.
  - Galba cannot receive you before he reaches Rome.
  - A random Roman never borrows a famous man's full name (no Cornelius Tacitus senator in AD 68, no second Gaius Gracchus).
- **The military tribune** chooses among the generals actually at war, and serves the one he chose.
- **Text that fits your life:**
  - the right wife dies in childbirth, and a grandchild is logged as one
  - no "train your sons" with only daughters
  - smears fit your household
  - no dead mother at the Parentalia
  - the atrium shows masks whenever the house has them
  - Rome-only events wait while you are abroad
  - "retire to your villa" reads differently for a soldier
- **Vanished premises:**
  - the steward event ends once the theft is proven
  - friends are not bullies
  - only a standing insula burns
  - withdrawing to your estates is not "exile"
- **Display:**
  - war progress caps at 100, and regard is rounded
  - ordinals ("21st case")
  - "aedileship", not "plebsship"; "an advocate"; "one property"
  - the rival badge is spaced, and twin houses are told apart in the ambitions
  - no duplicate brides
  - the promotion log names the rank you reached
- **Quaestor:**
  - the treasury audit is the urban quaestor's alone, with its own lines, and its odds fall with each find in a year
  - the Ostia quaestor has the grain duty
- **Death and kin:**
  - no "sudden death" under 40 at good health, and every death names its cause
  - kin never stand again for a junior post they have held
- **Calendar:**
  - the vows of 3 January are pushed in December
  - news is dated on the month it happens
- **The sanctio clause** no longer cites Saturninus.
- **Tutorial:**
  - while an event is open, a note above it says to answer first, instead of a hidden Next button
  - a boy is told to play, not to follow a great man
  - unused actions are said to go to the focus
- **Repetition:**
  - each kind of acquaintance (informer, client, poet, centurion) comes to you at most twice a life
  - a province's assize case does not repeat within a year
- **Exploits:**
  - The extortion court: a bribe at most every three months, and each chest taken adds bribery exposure.
  - Squeezing a province: each squeeze in a command yields 15% less than the last and stirs more unrest and extortion risk.

**Sim (SIM_N=6):** no crashes. Careerist 100% quaestor, 92% praetor, 79% consul (it was 100/88/54). The rise comes mostly from sparing healthy young men sudden deaths, and partly from the ballot now matching the projection. Tuning is on hold.

## Round 45: courts in depth

Courts were the weakest segment in Round 43 (3.8). A trial was one card with three buttons, an exile changed nothing, and a serial prosecutor went from dignitas 13 to 571 in 25 trials. Changes:

- **A trial is three scenes in one month.** Each choice moves the odds of the next, and every option shows them.
  - **The witnesses:**
    - call your own (40%, +17% for each preparation)
    - cross-examine theirs (an oratory check, with a bigger swing)
    - read out letters bought against him (certain, when you hold them)
    - as defendant, stand your children or your scars before the jury
  - **The speech:**
    - argue the law (learning, a safe swing)
    - move their hearts (oratory, a big swing)
    - retain the best free speaker in the Senate, named, to speak in your place
  - **The verdict:**
    - await it
    - have friends call on the jurors' patrons (influence −10, +7%)
    - bribe them
- **The defendant's standing counts:**
  - A great man has better advocates against you (up to +5 oratory).
  - Jurors are slow to condemn a man far above his accuser (up to −12%).
  - Your advocate's fee rises by 25 denarii per point of the other man's dignitas.
- **The informer (delator):**
  - From the fourth prosecution in ten years, juries trust you 4% less a case (at most −20%).
  - Each conviction earns less dignitas, and costs popularity and Optimate standing instead of winning them.
  - A log line names you the first time.
  - The prosecution picker shows the conviction odds for each man, and warns you.
- **Bribed juries escalate:** each jury bought costs 50% more than the last, and adds 10 more bribery exposure.
- **No charges against a magistrate in office or a governor.** (Exile that sticks, and the player's own immunity, came in Round 44.)
- The guide explains all of it.

**The exploit, replayed:** prosecuting from age 20 at every chance, with oratory 14 and full preparation, 25 trials now win 15 to 18 times and take dignitas from 0 to 49–74. Conviction odds fall from about 80% to about 40% as the informer's name grows.

**Sim (SIM_N=6):** no crashes; 143 tests pass. Careerist 100% quaestor, 96% praetor, 54% consul at 42, within the target bands. More careerist games end with the house dying out (21%, was 8%): they are men dying in old age without an heir, and with six games per background that is noise.

## Round 46: the military career in depth

War was the joint ninth segment in Round 43 (4.8). The raters' complaints:
- Every battle was one card with three tactics at near-identical odds (95% each in Asia), always with the same "shallow valley" text.
- Wars ended in a few months.
- There was no way to seek a command.
- The tribune's year was "Serve with the Legions" over and over.
- For the soldier, "drag a fallen comrade" always won.

Changes:

- **Battles in three scenes** (engine/battle.ts). Every option shows its odds.
  - **The ground.** Until you have advanced 20 into enemy country, the enemy chooses where to fight. After that your scouts offer two places, or three past 50. You may wait in camp once for better ground (supply −8, loyalty −3).
  - **The deployment.** Charge, hold the line or a fortified camp. What works depends on the ground and on the enemy's way of war (data/warfare.ts):
    - a tribal **war-host**: terrible in the first rush; breaks on a camp; deadly in woods
    - a **cavalry people** (Numidians, Moors): ride down a slow line on the open plain; useless in hills and woods
    - a **royal army** with a phalanx: unbeatable on level ground; broken by rough ground
    - **raiders and rebels**: vanish into the hills; finished if caught in the open
  - **The crisis of the day,** told for that enemy. You choose one of:
    - the reserve (+7%, heavier losses)
    - lead them yourself (+14%; 15% you die if the day is lost)
    - a named legate's flank march (his martial skill decides)
    - trust the drill (your veterans decide)
  - The victory and defeat text fits the enemy and the ground.
  - The odds follow a softer curve, so a strong army still has reason to choose well.
  - Example: against Numidians, the open plain gives 11–46% across the three tactics, broken hills 42–62%.
- **Wars take seasons.**
  - A won battle moves a war 16–32 (it was 25–50).
  - Your own war stops at 80 until you take one of their strongholds by siege, or their envoys come.
  - **The envoys** come after two wins at 60 or more. You may grant terms, demand surrender (a martial check: more glory, or they fight on stronger), or send them away.
  - A great war's chapters come at least four months apart under you (they were two). Its last chapter waits until you have won two battles.
  - A bot general's war now lasts 7–17 months and takes 5–13 battles (it was often 2–3 months).
- **Seeking a war** (engine/warCommand.ts). A former praetor or consul in Rome may, once a year:
  - **Ask the Senate for a War.** Influence −20. The odds come from Optimate standing, dignitas and influence; a sitting consul has the best claim.
  - **Have a Tribune Give You a War.** 30,000 denarii and influence −15. The odds come from popularity and the Populares. You get a two-year command; Optimates −10.
  - **Lay Down Your Command** is open to any governor: come home to stand for office. Leaving a war unfinished costs dignitas −10.
- **The staff officer's battle.**
  - A tribune or legate in a war province sees at least one battle every summer (it was 12% a month).
  - The scene names the enemy and the crisis in front of you. You can counter-attack, hold as ordered, or wait for orders.
- **The peacetime tribune.** Serve with the Legions brings a duty now and then, never the same one twice running:
  - the levy (choose fairly, take a bribe, or pick the strongest)
  - a sentry asleep on watch (the fustuarium, mercy, or flogging)
  - building a road
  - two centurions quarrelling
  - an ambush only when Rome is at war
- **The soldier.** Dragging a fallen comrade is now a harder check (martial 8), the bond gain shrinks as the bond grows, and the civic crown is rare (8%, 2% for a second).
- The guide has a War section.

**Checks:** 149 tests pass, and the sim (SIM_N=6) runs with no crashes. Careerist 100% quaestor, 92% praetor, 58% consul at 43. Warlord bots triumph about half as often (0.7 a game, was 1.4) because wars take longer. Tuning is on hold. The three scenes were walked through in the built page: hidden options stay hidden, and every option shows its odds.

## Round 47: the economy in depth

The economy was about 2/10 for depth. The goal was 5/10. The complaints:
- Money stopped mattering after about 25.
- Estates were numbers that went up.
- Ventures were a bet with no story.
- The market wandered but nothing moved it.
- The Estates panel's "expected income" left out half of what the month really did (it showed +953 when the month brought in about 177).

Changes:

- **Living to your station** (engine/fortune.ts). **Set Your Household** takes no action. It chooses how the house lives:
  - **Frugal** (0.6× the rank's base cost, fixed) costs dignitas −2×rank each January. A Stoic gains +1 instead (Cato's thrift).
  - **Fitting** is the old cost (base + 0.2% of cash a month).
  - **Splendid** (1.8× base + 0.5% of cash) gives dignitas +2×rank and popularity +2 each January.
- **Money as power.**
  - **Lend to a Senator:** a named man, a sum by his rank (20,000 + 15,000 a rank). He votes with you (he counts among your debtors in the Senate and at elections), pays 6% a year, and each January has a 6% chance (12% after the Republic) of asking for mercy (give him a year, forgive the debt for a favour, or seize).
  - **Call In a Loan:** he pays in full (opinion −20), or he cannot and is ruined: struck from the Senate, his dignitas halved, his house your enemy, and half the money back. The odds come from his family's wealth and are shown in the picker. A sitting magistrate always pays.
  - A senator now and then comes to ask for a loan (with or without a favour named).
  - **Great works** (temples, porticoes, basilicas) give dignitas (+1/+2/+3 each, at most 8) and popularity (+1 each, at most 4) every January for 40 years.
- **Ventures with moments** (engine/commerce.ts, fortune.ts).
  - Every venture has a named ship or caravan and a named partner.
  - Halfway home, half of them bring a decision: a storm (wait in port or sail on), pirates (pay the toll or hire marines), a crash in the price (sell now or store it), a partner who wants more money (75% he is honest), bandits, an unpaid quartermaster, or a revolt in Asia.
  - The homecoming and the loss are told several ways.
- **Estates you run.** **Run Your Estates** gives orders for each property:
  - **Labour:** slaves give income ×1.15, upkeep ×1.3 and disaster ×1.6. Tenants give income ×0.9, steadier rents and disaster ×0.7.
  - **Crop:** a farm or estate can grow grain, vines (×1.25, swings hardest), olives (×1.1) or pasture (×0.85, no market). It earns half while the new crop comes in.
  - **A guard** against the property's disaster (a fire watch, a sea-wall, armed overseers) costs about 0.15% of its price a month and makes the disaster a third as likely.
  - Every disaster is now 40% rarer.
  - **A bailiff** may be a thief (30% when bought). He keeps 15% of the estates' income until Manage Your Affairs catches him. Then you make him pay half back and keep him, or sell him to the mines.
  - **True expected income:** one forecast (turn.ts) now covers every source and cost, and the economy pays the same. The Estates panel lists it line by line with the net.
- **A market that moves.**
  - Each July rolls the harvest: poor (+25 to grain for a year), good (−18) or ordinary.
  - Wars raise grain (+6 a war) and oil (+3).
  - A sudden glut or shortage (1.5% a month per good) moves a price ±25–30 for six months, with news.
  - The panel says why prices stand where they do.
  - **Famine:** grain at 140 or more with grain land or warehouses (at most once in three years) asks you to sell fairly (popularity +3), hoard (a fortune; popularity −10, Populares −4, unrest), or give it away (popularity +12, dignitas +5; the price eases).
- **Tuning.**
  - Advocate pay is now 20/70/160/320/600 a month (it was up to 900).
  - Legacies come half as often and are smaller.
  - Squeezing a province takes about 40% less, and each squeeze after the first takes 20% less again (it was 15%).
- The guide has a Money section.

**Checks:** 157 tests pass, 8 of them new (tests/economy.test.ts):
- the forecast matches the month's real income within 8% over 400 months
- household styles
- loans: the vote, and both outcomes of a called loan
- venture moments
- replanting and guards
- the thieving bailiff
- famine
- the yearly glory of works

The sim (SIM_N=6) runs with no crashes. Careerist 100% quaestor, 96% praetor, 63% consul at 44. The bots finish with about the same money as before: they spend their surplus, and ending wealth mostly reflects heirs. A money probe showed careerists holding 30k–400k through life, and no longer piling up governor fortunes.

## Round 48: the prodigy's path

An overpowered playthrough came first. Six lives (Caesar from 63 BC, an Octavian-style heir from 91 BC, a Darrow-style conscript from 140 BC) had every stat at the top and the warlord bot's choices. What it found:
- Every life reached quaestor at 27–29, praetor at 37–38 and consul at 41–42: the legal minimum ages, never earlier.
- Caesar placed 28th of 37 in his first election.
- Checks sat at 95%: one life saw 96 of them.
- Half the lives became Princeps after a civil war of three battles in about three months.
- A Princeps still got clients in court, street gangs and bets at the Circus.
- A master soldier was told "nothing new goes in" every month.
- The vow reminder came 29 times in one life.

Changes (engine/prodigy.ts):
- **Noticed young.** A man of 17–27 with martial or oratory 13+ may be noticed by the greatest consular of the day: on the Campus if his gift is arms, in the courts if it is speech. Becoming his man gives opinion +25, dignitas +6, influence +5 and +5 at every election while the patron lives and likes you. He will call in a favour one day.
- **A young man's crown.** A military tribune or staff officer at war (martial 12+) may face the wall: go over it first (the mural crown) or drag back a wounded citizen (the civic crown). Either crown gives +4 at every election for life.
- **Legions of his own** (Pompey). In a war Rome has been losing for two years or more, a man of 21–34 who has never been praetor, with martial 14+ and 60 clients or 150,000 denarii, may raise three legions. That costs 60,000 and brings a two-year command by special decree, and the Optimates' lasting anger (−10).
- **No one else will go** (Scipio). In the same kind of war, a man of 24–37 with martial 15+ and dignitas 50+ may be given proconsular imperium by the people.
- **A name won in war.** After a triumph you may take an agnomen from the land you conquered (Africanus, Macedonicus, Hispanicus and more), or Magnus after a second triumph. It is added to your name. You may also refuse it, with a smile.
- **Exempt from the laws.** A man of 30–40 with a triumph and popularity 45+ may have the people exempt him from the age laws: praetor and consul eight years early, and consul without the praetorship. Optimates −8.
- None of these doors open under the emperors except being noticed young, and each opens at most once in a life.
- **A Princeps' life.** Nineteen private-citizen events no longer come to the Princeps.
- **The vow reminder** allows two delays, then the priests will wait no longer.
- **Mastery.** At 15+ a stat that can no longer grow gets a master's line instead of "no improvement this time".

**Checks:** tests/prodigy.test.ts (6 tests). The full suite and sim ran in a separate checkout; see Round 49.

docs/SEGMENTS.md is the living scorecard from now on.

## Round 49: greatness has a price

- **Checks for Round 48.** The full suite (162/163) and the sim ran in a separate checkout. Careerist results: no crashes, numbers in line with Round 47. The one failure was real and older than Round 48. When every legion of an army broke in a single battle, the roster emptied, the legion count fell to 0, and a later "ensure roster" raised a fresh legion without updating the count. Now the strongest legion always survives as the core, and ensureRoster syncs the count.
- **Fame** is dignitas plus 80 for each triumph. A man is *great* at 350 fame or two triumphs (engine/greatness.ts). The Republic then pushes back:
  - **The boni combine:** court them for 40k, go to the people, or ignore them. The last two cost −5 at elections for 3 years.
  - **The Senate names a successor:** obey and lose a year of command, buy a tribune's veto (odds shown), or refuse in front of your legions.
  - **The pact of three men:** the two greatest friendly senators offer it. It gives +8 at every election, and its strain rises half a point a month. Partners demand provinces, votes and marriages: give way, buy them off, or refuse (+25 strain). At 100, or when a partner dies, the pact breaks. Make peace, stand in the Forum, or, with an army, march on Rome (the chance of winning is shown).
- **Civil wars take campaigns.**
  - A battle moves the war +20/−18 (it was +32/−28).
  - Battles happen only from March to October. Winter quarters log the state of the war.
  - The war moves by theatre: Italy, Spain, Greece, Africa.
  - The whole-war odds model was updated to match.
- **Guide:** a new Greatness section.

**Checks:** tests/greatness.test.ts (4 tests) plus the province and prodigy tests: 13/13. Typecheck clean.

## Round 50: the Princeps' court as people

The consultant scored the endgame 3.5: "being Princeps is the fantasy, and right now it's a quiet screen." A Princeps now has a court (engine/courtiers.ts) of five figures, each with a power meter (0–100) and a rival at court:
- your freedman secretary, a named Narcissus or Pallas
- the Praetorian prefect
- your wife
- your heir
- the Voice of the Senate, the most dignified senior senator

Rivals at court:
- the freedman and the Stoic resent each other
- the prefect resents the freedman
- your wife and your heir resent each other (stepmother politics)

**Petitions (20% a month).** Each courtier has two concrete asks:
- sell a governorship (+50k, Senate −4)
- a donative for the Guard
- a consulship for your wife's brother
- a frontier command for your heir (auctoritas for the succession)
- let the Senate try its own members

You can grant (power +15, the rival's −10, opinions move), refuse, or refer it to the Senate.

**Moves at 80 power:**
- The freedman sells Rome: take his money, or strangle him and seize his fortune.
- The prefect holds the keys: make him your partner (the existing guard-coup risk), or split his command.
- Your wife and the mushrooms: send her away, set your heir aside, or trust your taster (30% poison).
- Your heir is impatient: make him your colleague (+30 auctoritas), or humiliate him.
- The Stoic speaks of liberty: a second consulship, or the order to open his veins.

**The verdict.** At a Princeps' death the Senate's favour decides it:
- 55 or more: deified (prestige +20).
- 20 or less: memory condemned (prestige −15).

The new Court card shows the meters and what the verdict would be today.

**Checks:** tests/courtiers.test.ts (3 tests). Typecheck clean.

## Round 51: the will, the funeral, a bought son

The consultant scored Family 4.0: the will was three flat transfers and death was a single card.

**New clauses in Make Your Will:**
- **Disinherit a son.** He learns of it at once (opinion −40). At your death, if he is grown, he contests the will before the centumviral court: defend it (odds from your oratory; a loss costs a quarter of the estate), or settle for a tenth.
- **A legacy to a friend.** 5,000 × your rank. His opinion +10 now; at your death the money is paid and his house remembers (+10 relation).

**The funeral is now a choice** (the succession card):
- a plain rite
- speak the laudatio yourself (oratory odds; a fine speech is dignitas +8)
- ask the greatest friendly consular to speak (dignitas +10, prestige +3, he takes an interest in you, influence −5)
- funeral games at the tomb (30k, popularity +10)

**Buy an Adoption.** This closes the consultant's dead end. A sonless man of 50+ with no friendly house can buy a younger son from any house not hostile to his (relation above −30) for 40k. Dignitas −3: the Forum calls it a purchase.

**Two pacts made one.** The old "Form a Pact of Three" decision now feeds Round 49's strain and breakdown. The election bonus counts once, and a break ends both.

**Checks:** tests/will.test.ts (4), plus the greatness, decisions and family tests: 25/25.

## Round 52: rivals as people

The consultant scored Rivals 4.5: "a rival is a countdown, not a person." Each rival head now has a **temperament** read from his character (engine/rivalDeals.ts):
- venal (greedy)
- vindictive (wrathful or deceitful)
- ambitious
- proud

The Rival Houses card shows it.

**Terms.** For about two plans in five, when the plan is 45–85% ready, his freedman comes at dusk with terms that fit the man. He also speaks the latest grievance back to you: "He has not forgotten 63 BC, when you voted down his land law." The terms:
- the venal man names a price
- the ambitious man wants your clients behind his house at the next elections
- the vindictive man wants an apology in the Senate (dignitas −10)
- the proud man wants your houses joined: your unmarried daughter for a man of his (the dowry is a twentieth of your money), and the feud is over

You can accept (the plan is abandoned, relation +15), refuse (his plan +10%, and he remembers it), or play for time (influence −4, his plan −15%).

**Checks:** tests/rivalDeals.test.ts (2), plus the rival tests: 7/7.

## Round 53: the gods as a weapon, and its price

The consultant asked for obnuntiatio. It already existed as Watch the Skies, so this round adds its price and a second use of religion in politics (engine/religionPolitics.ts):
- **A record of omens.** Every sky watched is counted. The more there are, the likelier a tribune asks how the gods agree with you so often (1.2% a month for each). You can:
  - answer from the Rostra (odds from your pietas against your record; failing brings a sacrilege trial, a new charge)
  - have your college vouch (influence −8)
  - swear off watching the skies
- **Blame a rival for the prodigies.** A senator at the prodigy debate can lay the gods' anger on a rival head's impiety: his dignitas −15, his house −15, pax +3. His house remembers it.

**Round 48 sim** (the separate checkout, finished): no crashes. Careerist quaestor 100%, praetor 71%, consul 71%, consul age 44.7; patrician 100/100/100, novus 100/100/33, plebs 100/67/50.

**Checks:** tests/religionPolitics.test.ts (2), plus the religion and courts tests: 13/13.

## Round 54: the morning salutatio

The consultant's first mark of "the Roman RPG": the salutatio as the heartbeat of the month. About one month in seven in Rome, a grown man's atrium fills at dawn (engine/salutatio.ts). The crowd is described by your client count, from "a handful" to "the crowd blocks the street; your nomenclator whispers names as fast as he can".

One client pushes to the front with an ask:
- help with a lawsuit
- a loan
- a clerk's post for his son
- a dowry
- protection from a moneylender

You can grant it (money or influence), give him the customary basket (−20), or refuse (popularity −1).

Every grant or refusal becomes a named acquaintance. He comes back years later through the existing return events, with votes, men or a grudge. A third of the time it is a face you already helped, "here again", and his debt to you grows.

The Princeps has his court instead. Wards, soldiers and exiles have no atrium.

**Checks:** tests/salutatio.test.ts, plus the acquaintance tests: 4/4.

## Round 55: the night before the vote

The consultant asked for a "why are my odds X" panel. The candidacy card already shows every part of your strength, so instead elections get a climax (engine/electionEve.ts). The month before the comitia, a candidate in Rome has one last night. Every option shows the win chance it would give, measured by the real odds model and then undone:
- sleep
- send the divisores into the tribes (−20k, bribery exposure +12)
- walk the Campus at dawn with every client (needs 20; canvassing +6)
- spread a story about your named rival (his campaign −4; 30% it is traced to you, dignitas −6)

**Checks:** tests/electionEve.test.ts.

## Round 56: the dinner party as a scene

The consultant's third mark. Host a Banquet was "a menu string plus influence". Now it opens a scene at table (engine/convivium.ts). Your guest of honour and a second great man recline. The second man is a rival of yours if you have one: enemies at one table. Both glance at the empty place of honour on the middle couch. You can:
- give the place of honour to your guest of honour (his house +5; the other man is slighted)
- seat the two men side by side and let the wine work (odds from your oratory and charisma: they part friends of your house, and a rival's plan is set back 25%; or they brawl, and all Rome hears of it)
- keep the cups full and listen (odds from your intrigue: a secret slips that sets a rival's plan back 35%, or influence +6)

**Checks:** tests/convivium.test.ts.

## Round 57: the old consular

Endgame for a man who is not Princeps (engine/elder.ts). After 50, with the praetorship or more, in Rome, a few times a year:
- **A pupil.** A noble youth of 16–19 asks to attach himself to you and learn the Forum (the tirocinium fori; Cicero and Scaevola). If you take him on, he is your man for life (opinion +40, his house +10). Once he sits in the Senate he helps you at elections: "Your pupils in the Senate", +1 each, up to 3.
- **An arbiter.** Two great houses bring you a quarrel: a boundary, a dowry, water rights, an inheritance. Find for one (+12 / −10), or craft a settlement (odds from your oratory and learning: both +6 and dignitas +3, or both −4).

**Checks:** tests/elder.test.ts.

## Round 58: children with wills of their own

Every few years a grown child forces a choice (engine/familyVoices.ts):
- **A daughter has chosen.** The greatest house that would have her asks for her, and she loves the least of them. You can marry her to the great house (her opinion −40), let her marry for love (her opinion +30, the great house −8, dignitas −2), or plead her youth and wait.
- **A son loves a freedwoman,** an actress he may not lawfully marry. You can forbid it (his opinion −30), let him keep her as a concubina (dignitas −2), or emancipate him: he is his own man, and out of your line of heirs.

**Fix:** Round 52's peace-by-marriage promised a 25,000 dowry, but marriage takes a twentieth of your money. The text now says so.

**Checks:** tests/familyVoices.test.ts (2), plus the rival deal tests: 4/4.

## Round 59: a frequency pass

A probe counted every event over four careerist lives of 60 years. The new systems were too chatty:
- the salutatio, at 0.89 a year, plus 0.57 a year of returning clients it had created
- rival terms, at 0.37 a year (nearly every plan)

Changes:
- The salutatio now comes about one month in seven.
- Only half the men you help or refuse are kept by name.
- About two plans in five bring terms; the rest run to the end in silence.

Pact strain (0.31 a year for a bot that always joins) and the other systems were left alone.

## Round 60: the consultant's defects

Consultant review 2 read Rounds 49–58 and found fourteen concrete defects. All are fixed.

**The court:**
- Moves had no cooldown, and "Let him" left the freedman strong: a money pump. Now a courtier's move comes at most once in two years, and making it drops his power to 60.
- The freedman's move is now a real trade: +100k with the Senate −10, or +40k with the Senate +8 and a new freedman.
- Honouring the Stoic is Senate +6 and costs the freedman power, no longer a free, repeatable Senate +10.
- The petition is drawn at random, not by even and odd months.
- The petition hints now say what the code does: police powers last about 3 years, and the Stoic's trials petition ends them.

**Rivals:**
- The ambitious man's terms state the real effect: +12 at consular elections for 2 years.
- Accepting terms says what happens: the plan is set aside for 18 months, and no more terms come for 5 years.
- A man without a telling trait no longer always falls into "proud" (which needs a daughter to marry). His temper is drawn once from his identity.

**Religion:** a failed defence of your omens no longer has you prosecute yourself when you have no rival. The accuser is the most dignified senator of another house, or no one dares.

**Salutatio and election eve:**
- The salutatio's asks scale with your rank and wealth: money asks are 1.5–2% of your money, influence asks 2–3 + rank.
- The customary basket now earns popularity +1, so granting is no longer always best.
- Walking the Campus now costs 25 denarii a client for wine and bread, so it no longer always beats sleeping.

**Family:**
- Daughters and sons in Round 58 must be your own children, not nieces or nephews.
- Only houses with at least a 35% chance of saying yes come asking for a daughter.
- Every daughter's marriage now states the dowry it costs, in hints, results and the wedding log.
- The pupil's age in the text is his real age.

**Visible numbers.** A new "Your fame" card shows:
- your fame against the 350 bar
- whether the boni are combined against you
- your pact partners and the pact's strain meter
- how many skies you have watched

**Checks:** the tests for every Round 49–58 system: 20/20.

## Round 61: a cast strip on event cards

Following the consultant's presentation advice, an event card no longer opens with a lone emoji when it is about people. A framed band (double gold rules, a wash of Pompeian red into ochre) shows up to three portraits of the people in the scene, with names and ages. They are read from the event's context: named persons, the heads of named houses, and a courtier by role. The emoji shrinks to a corner mark. Events about nobody keep the old glyph.

The dinner scene now shows the guest of honour and the enemy facing each other (docs/cast-strip.png). The same works for the suitors, the courtier, the rival's terms, the pupil and the arbiter's two houses.

## Round 62: Pontifex Maximus and the calendar

The consultant's religion round (engine/pontifex.ts). Until now the player could never become Pontifex Maximus: the vacancy filler skipped him.

**The race.** When the chief priesthood falls vacant in the Republic, a senator with 80+ dignitas gets the race. Two named consulars have declared, and his chance comes from dignitas against theirs, popularity, pietas and being a pontiff. He can:
- stake everything, as Caesar did in 63 (−60k, even into debt; chance +25%; losing costs dignitas −15)
- stand on his name
- stand aside

The winner holds it for life, alongside any other office, and gains the pax bonus and the pontifical rulings.

**The calendar.** Each February the Pontifex Maximus can:
- keep the calendar honestly (pax +3)
- lengthen the year for a magistrate of another house (his house +12)
- cut a magistrate's year short (his house −12, Optimates +3)

Each political use drifts the calendar a month (pax −2). At 3 months of drift comes the calendar reform: Sosigenes, the 445-day year, dignitas +40, prestige +10, pax +10.

**Checks:** tests/pontifex.test.ts.

## Round 63: creditors as people

The consultant's money round (engine/creditors.ts). **Borrow from a Great Man:** choose one of the four richest senators who don't dislike you, and an amount (50k / 150k / 400k, as his house's wealth allows). A third more falls due in three years. At most three such debts at a time.

When a debt falls due, the creditor's freedman brings the tablets. You can:
- pay
- repay in votes: his kin get +12 at consular elections for 2 years, influence −8
- ask for three more years (another third, his opinion −15)

**At the gate.** Leaving for a province while owing a living creditor 100k or more brings his agents to the gate. You can:
- find a friend (opinion 40+) to stand surety, as Crassus did for Caesar: the debt passes to him
- pay what you can
- flee by night: he sues you when you come home

The Estates panel lists what you owe, to whom, and when it falls due.

**Checks:** tests/creditors.test.ts (2).

## Round 64: the consilium principis
- Once a season (35%), a Princeps holds a council. Two rival courtiers argue a named matter of state: the governor of Asia (freedman v. Stoic), the late grain fleet (prefect v. freedman), war beyond the Rhine (heir v. wife), or the informers (prefect v. Stoic).
- The player backs one courtier or decides nothing. The winner gains 10 power, and the loser loses 10 power and 8 opinion. Each case has its own costs and effects, shown in the hint.
- The cases feed existing systems: plot suppression, heir's auctoritas (capped at 60), Senate favour and legion loyalty.
- Full suite on Round 53 code (wt53): 178/178 passed.

## Round 65: the weeks before a trial
- One to three months before any trial, once per trial (45% a month), the player gets one moment out of court:
  - **A witness wavers:** outbid the other side, have clients lean on him (odds by clients: +4%, or −6% and popularity −2), or let him go (−5%).
  - **Terms before trial** (not civil suits): the accused can pay 15% of his money to have the charge dropped (dignitas −3); a prosecutor can take the other house's purse (dignitas −4, opinion +10). Refusing in public gives +3% at trial.
  - **The jury is drawn:** strike his friends (learning check, +5% or +1%), ask patrons (certain, +2–6% from intrigue), or accept the panel.
- The odds carry onto the trial day through `trial.edge`. Every option states the new chance.

## Round 66: the consultant's third review, and veterans who want land
- Consultant review 3 rescored: Courts 6.0, Endgame 5.8, Great man 5.4, Family 5.5, Month loop 5.6. Keep the bar at 6. Next rounds: veterans' land, calling in favours, standing a son for office.
- Defects fixed:
  - The delatores hint now states what actually happens.
  - Accepting the jury gives a certain +1%; a failed strike gives −2%, so no option is strictly worst.
  - Deciding nothing in council now costs popularity −2.
  - The heir's cap of 60 is shown.
  - Three new council issues: the Christians of Bithynia, an aqueduct contract (whose cheap build may crack later), and the Guard's donative.
  - The last three issues are not repeated.
- **Veterans want land:** when a great man's command ends (republican eras), his veterans come to Rome. The player can:
  - put a land bill to the Senate (odds from the Optimates, worse while the boni combine);
  - have a tribune carry it (30k, veto odds; the boni combine);
  - buy farms himself (12k a legion, certain);
  - ask his pact partners (certain, strain +20);
  - make them wait.
- Settled colonies add 3 a legion (at most 15) to the army's strength in a civil war, and so to the march odds. Angry veterans subtract 6 for two years. The fame panel shows both.
- Round 53 sim (wt53, SIM_N=6): careerist 100/79/63, consul age 44.1, no crash. Full suite 178/178.

## Round 67: favours, a ledger of small men
- New action **Call In a Favour**: pick a man who owes you. What he can do depends on who he is:
  - a client canvasses his tribe (+4 at this year's election);
  - a poet writes verses (popularity +3, dignitas +2);
  - a centurion swears at your trial (+4%) or brings old soldiers to vote (+3);
  - an informer brings letters against a rival house, which you can read out at a trial.
- His odds are 45% plus 10% for each point he owes, shown on the action. A success costs 2 of what he owes; a refusal sets it to 0.
- **He asks back** (4% a month, at most once every 18 months): a loan of 3,000 (half are repaid the next year), a place for his son (clients +2), or your voice in a lawsuit. Granting adds 2 to what he owes; refusing takes 2. A man left owing nothing turns against you (popularity −1).
- The election breakdown shows "Friends who owed you".

## Round 68: a kinsman's campaign
- When a son or brother stands for office there are two new kinds of backing:
  - **Buy the tribes:** costs twice the backing cost plus 10k; odds 15 points above full backing. If he wins, 25% the bribery comes out (bribery exposure +10, dignitas −5).
  - **Give him your own clients:** free; odds 5 points above full backing; his opinion +20. Your own elections this year and next take −5, shown in the election breakdown.
- A loss under any backing but "name only" costs just −3 opinion.

## Round 69: kings for clients
- A great man (republican eras) may be offered a client king, at most once every ten years: Ariobarzanes of Cappadocia, Deiotarus of Galatia, Hiempsal of Numidia and others.
  - Accept: dignitas +4, Optimates −3. He sends 15,000 every January and adds 4 to your army's strength if you march.
  - Decline: dignitas +2, Optimates +3.
- Every 30+ months the king needs you, over a rival brother, his Roman creditors or a border case:
  - speak for him (oratory check; a failure costs dignitas −3, Optimates −5);
  - buy the senators (25k, certain, bribery exposure +5);
  - abandon him (he is gone, dignitas −5, and he never offers again).
- The fame panel shows your client king.

## Round 70: an enemy's funeral
- When the head of a rival house dies, the player (in Rome) sees his funeral. The heir walks behind the bier, and the text recalls the feud's last grievance. Options:
  - **Praise him from the Rostra** (oratory check): relation +25, the heir's opinion +20, dignitas +3. If it rings false: relation −5.
  - **Stand in silence:** relation +8, opinion +5.
  - **Stay away:** the heir's opinion −10.
  - **Rejoice:** popularity +2, relation −20, opinion −30, and the house remembers it.

## Round 71: a famous case, and the bar rises to 7
- A random event (weight 0.6, cooldown 48 months; adults in Rome with 2 or more cases won). A young man of a friendly house is charged, and behind the nobody who accuses him stands the greatest head of house in Rome. Options:
  - **Name the great man** (oratory check at difficulty 10): dignitas +8, popularity +4, the client house +15. If you lose: dignitas −3. Either way the great man's house −15.
  - **Argue the facts** (the better of oratory and learning): dignitas +4, the house +10. If you lose: dignitas −1.
  - **Decline:** the house −5.
- A win counts toward the "Prince of the Bar" ambition and brings new client acquaintances.
- Every segment now scores 6 or more, so the bar rises to 7. The next rounds go to the lowest: Childhood, War, Money, Religion, Month loop, Elections, Family, Great man (all about 6.0).

## Round 72: your wife, as a person (consultant review 4, round 1)
- About every 30+ months (3.5% a month) a living wife in Rome brings one of three scenes:
  - **A rumour** (dignitas 60 or more; the Bona Dea scandal): stand by her (her opinion +20, her house +10, but 35% dignitas −5); divorce her, since your wife must be above suspicion (dignitas +3, her house −35); or prosecute the young man (oratory check: +4, or −6).
  - **Her counsel:** what she heard from the other wives. Acting on it succeeds 35% plus 5% per point of her intrigue (a rival's plan −30, or influence +4); if she is wrong, influence −3. Dismissing her costs opinion −8.
  - **Her family against yours:** her brother claims part of the dowry. Pay (her opinion +15, her house +10); mediate (stewardship check, half the sum); or refuse (her opinion −20, her house −15).

## Round 73: the vow on Tiber Island
- A random event (weight 0.5, cooldown 60 months) when the player has a child under 12. The fever is on its third day. The remedies:
  - a Greek physician: 3k, 75%;
  - a night in Aesculapius's temple on Tiber Island (for Christians, a vigil at the martyrs' shrine): 50% plus pietas/400, at most 75%; pietas +3;
  - a vow: 65%; if the child lives, pay 10k and pietas +5;
  - search for a curse tablet and blame a rival house: 60%; their relation −15; 40% Rome believes you (their head's dignitas −10), otherwise your dignitas −4.
- A death costs stress +12.
- The id collided with the player's own childhood `child_fever`, which would silently have been replaced, so it is now `kin_fever`. A new test (tests/eventIds.test.ts) fails if any event key is defined in two modules. A scan found no other collisions.
- Fix (found by the Round 66 full suite): bots could choose the veterans' hidden "ask the pact" option without a pact, and crashed. It is now blocked without a pact.

## Round 74: polling day
- Polling day follows the night before the vote. The lot for the prerogative century (for tribal elections, the first tribe) is drawn with the player's own chance of winning. Its vote counts as an omen: +3 or −3 effort.
- The player then:
  - lets the vote run its course;
  - greets every century (+2, stress +5);
  - has an augur hear thunder, if the omen went against him: influence −10, the bad omen undone; 25% exposed (dignitas −5); counted as a false omen;
  - or withdraws with grace before the count (dignitas +2, the rival's opinion +15).
- Each option shows the chance it leaves. The roll is made when the eve is scheduled, not in the display text, so bots and players see the same thing.
- The Round 66 sim crashed on the veterans' pact option (fixed in Round 73).

## Round 75: the lustrum
- Once in each censorship (April), a senator comes before the stricter censor, the one who likes him least. The event lists what counts against him, each with its weight:
  - a base of 4%;
  - debts: 7% each;
  - insolvency: 15%;
  - a splendid household: 10%;
  - talk of bribery: up to 15%;
  - a censor who is his enemy: +15% (a friend: −8%);
  - having dined him: −10%.
- Options:
  - **Declare honestly:** the risk as shown.
  - **Understate your fortune:** the risk is halved, but 25% the lie is found (40% if the censor dislikes you), and then the mark is certain.
  - **Dine the censor first:** 15k, his opinion +10, the risk −10%.
- **The nota:** appeal to the other censor (odds from his opinion; failing costs dignitas −3 more), or accept it and go to the people (popularity +3). Either way the result is struck from the Senate, dignitas −12, and a line in the house history. Winning any senatorial office restores the seat.

## Round 76: your legate
- In a war command outside winter (4% a month, at most once every 18 months), a legate on your staff attacks without orders. He succeeds 35% plus 4% per point of martial skill.
- **On a victory:**
  - credit him by name: his opinion +20, his house +15, dignitas +1;
  - claim it: dignitas +5, his opinion −25, and he remembers;
  - or reprimand him: legions' loyalty +3, his opinion −10.
- **On a blunder:**
  - cashier him: off the staff, his house −20, loyalty +4;
  - cover for him: his opinion +25; 30% dignitas −4;
  - or let him earn it back: he takes the flank in the next battle at +10%, loyalty −2.

## Round 77: the boyhood oath
- Each boyhood friend comes back once, after you are 25 (3% a month, at most once every three years), with a shared memory of the oath and something to ask. What he asks depends on you:
  - **Ruined** (the usual case): give him 8% of your money (at least 5k; his opinion +25, his house +10); lend it on a bond, repaid next January with a tenth more (opinion −5); or refuse (opinion −30, and he is no longer your friend).
  - **To serve** (if you hold a command): take him on as a legate (opinion +20, his house +8), or decline (−8).
  - **The truth** (if you are great): listen (the boni stop combining against you, Optimates +6, dignitas −2); thank him (−10); or throw him out (he leaves your friends, and 50% his house turns, −20).

## Round 78: letters
- From the age of 20, a friend abroad (a generated name, in Athens, Rhodes, Alexandria or Massilia) writes about once a year. A letter brings one of:
  - a grain tip: stake 10k, 60% it doubles;
  - gossip about a named senator: if he is hostile, influence +4; if he is in debt, pay 5k and his opinion +25;
  - statues for the library: 8k, dignitas +3;
  - philosophy: stress −10, influence −1.
- Each letter opens by remembering what you did with the last one ("He asks whether the Hermes stands well in your library"), so a thread runs through the years.

## Round 79: actions open up with your station (UX)
- In each category, actions you can take now come first. Those not open now fold behind a line ("2 more, not open now ▸") that expands on a click.
- Actions you have never seen before get a small "new" tag. The seen list is kept in the browser, not the save, and the first life shows no tags. When you win an office or a command, its actions stand out.
- Screenshot: docs/actions-folded.png.
- Full suite at 4fef477: 198/199. The one failure was the Trajan succession test timing out under load (now given 30s). The sim test passed.

## Round 80: memoirs
- A new action from age 55, once per life, costing 2 actions: **Write Your Memoirs**. The ways to tell it:
  - **the plain truth:** learning check; house prestige +8 when you die, or +2 if few read it;
  - **a tale of glory:** prestige +5; if rival houses exist, 50% they publish an answer now (dignitas −5, prestige +2);
  - **a defence of your name** (only if it was stained by exile, the nota or condemnation): prestige +3, and your heir begins with dignitas +15;
  - **the Res Gestae on bronze** (the Princeps only): Senate's favour +8, which counts toward deification; prestige +6.
- The memoir is read at the funeral: the prestige is added and a line goes into the house history.

## Round 81: invective
- A senator in Rome (3% a month, at most once every two years) is attacked by name in the Senate by the head of a rival house: his grandfather, his province, his wife's friends. The answers:
  - **Answer in kind:** odds 50% plus 5% per point of oratory over his. Win: dignitas +5, their plan −30, and the house remembers the humiliation. Lose: dignitas −5, their plan +10.
  - **Read the letters** (if you hold dirt on that house, for example from an informer called in with a favour): his dignitas −15 and their plan ruined.
  - **A dignified silence:** dignitas −1, moderates +4.
  - **Walk out** to the Rostra: popularity +3, Optimates −4.

## Round 82: on the jury
- A senator in Rome (2.5% a month, at most once every 30 months) is drawn for the jury in a trial between the heads of two houses. The night before, a purse arrives: 10% of his money, at least 10k. The choices:
  - take it and acquit: the money, bribery exposure +8, the accused's house +10, the prosecutor's −10;
  - condemn on the evidence: dignitas +2, the prosecutor's house +10, the accused's −15;
  - acquit for nothing, as a man of your order: +10 and −10;
  - denounce the bribe in court (oratory check): dignitas +6, popularity +3, or dignitas −3; either way the accused's house −25.

## Frequency probe after Round 82
- 6 bot lives of 45 years each (270 years in all): about 10.2 events a year in all, under one a month.
- Busiest of the new systems, per year: salutatio 0.61, letters 0.60, election eve and polling day 0.29 each, pact strain 0.14. Everything else is 0.1 or less, for example the jury drawn 0.09, the lustrum 0.08, client kings 0.07, a child's fever 0.03, invective 0.03.
- No new system spams the player.

## Round 83: the past comes to court
- In the weeks before a trial, the engine looks for the person who most strongly remembers something you did (any opinion reason that begins "You…", worth 20 or more either way).
- **If you are the accused** and someone holds a grudge (60%), he offers to testify against you, and the text names the wrong ("he has not forgotten: you took the credit for his victory"). You can:
  - make amends in person: 5% of your money, dignitas −3, his opinion +30;
  - discredit him: intrigue check, or −6%;
  - let him speak: −5%.
- **If someone owes you** (40%), he offers to stand by you: +5%, or you spare him (his opinion +5).
- This ties the newer one-shot choices together (credit taken, oaths broken, a wife's family refused, a legate cashiered or covered for, a man thrown out for telling the truth): they now come back at trial.

## Consultant review 5 and fixes (after Round 83)
Review 5 scores: Childhood 6.4, Month 6.4, Elections 6.7, Senate 6.3, Courts 6.2, Family 6.5, Rivals 6.5, War 6.3, Money 6.4, Religion 6.2, History 7.5, Endgame 6.4, Presentation 7.0, Great man 6.3.
Defects fixed:
- **kin_fever:** the curse-tablet blame now uses a proper `believed` roll (40%), not a string check.
- **Boyhood oaths:** the gift now hands you clients +3. The loan costs his opinion −15 and his friendship.
- **Wife's counsel:** the hint shows her opinion +8. Bad advice costs dignitas −2 as well as influence −3.
- **Census appeal and augur's thunder:** the hint and text now state what you pay.
- **Jury duty:** the verdict now happens. Conviction (base 55%, shifted by your vote: purse/acquit −10, condemn +5, denounce +40 or −15 if it fails) exiles the accused. Every option shows its odds. Acquitting for nothing now earns his opinion +20 and his house +15, so it is no longer worse than the purse.

## Round 84: your sententia (Senate)
The Senate had speeches, lobbying, bargains, the veto and the filibuster, but every senator took part in the same way. Now your rank decides how you take part (src/engine/senateVoice.ts).
- **The order of asking:** you are ranked among the senators by office, then by dignitas, with the princeps senatus first.
- **Asked first** (only the top 3 ranks):
  - "dic, quid censes?" Speak for or against with your best argument; this counts as your speech.
  - A speech that lands moves every bloc a further 5 points.
  - A speech that fails costs dignitas −2.
  - Or agree with the princeps senatus: his opinion +10, dignitas −1.
- **The House divides** (any rank below the top 3):
  - Cross the floor to the senior speaker on either side: his opinion +10, his bloc's standing +2 and +2 points of support, and −1 standing with the opposing blocs.
  - Or linger by the pillars: stress −2.
- **How often:** 12% chance with each new motion, at most once every 8 months, and only on motions you did not propose.
- **Wiring:** the hook runs right after the month's motion is scheduled, so it sees the new debate.

## Round 85: she intercedes (Family)
Your wife's opinion of you is now a story (src/engine/wifeArc.ts).
- **Years abroad:** while you are away from Rome, her opinion has a 15% chance each month of falling by 1 ("You are always away"), down to −40.
- **She pleads for you** (opinion 50 or more, you are the defendant, once per trial): let her go (+6% to your acquittal, her opinion +5) or forbid it (dignitas +2, her opinion −8).
- **Tuas res tibi habeto** (opinion −30 or less, 5% a month, at most once every 24 months), when she divorces you:
  - Pay back the dowry (6% of your money, at least 5,000).
  - Plead with her: a gift of 5% of your money, with oratory odds that she stays (her opinion +30); if not, she goes with the dowry anyway.
  - Fight her father over the dowry: on a stewardship check you keep it and her house drops −15; if it fails you pay it and lose dignitas −4.
- The divorce choice you make yourself (Family page) still returns no money. Only her divorce costs the dowry.

## Round 86: the vow comes due (Religion)
Vows are now debts (src/engine/vows.ts). The child's-fever vow no longer charges you on the spot. If the child lives, you owe 10,000 within a year (to Aesculapius, or to the church for Christians).
- **Voti reus** (when the year is up):
  - Pay: pietas +5.
  - Ask for another year: the sum rises by a quarter, pietas −2, and the priests grant this only once.
  - Refuse: pietas −8, and a sign comes to the house 2–8 months later.
- **Damnatus voti** (the sign: a snake on the hearth, a split lar, blood by the shrine, an owl):
  - Expiate: pay 1.5× what you owed, pietas +3.
  - Defy it: stress +10, popularity −3, and the child who was spared loses health −30.
- `oweVow(s, sum, god, forId)` is the hook for future vows (battle vows already run through the temple vow in religionState).
- Timing uses months played, not dates. Asked vows are marked 1e9 rather than Infinity, because JSON saves have no Infinity; the test round-trips the save to check.

## Round 87: witnesses named in the verdict (Courts)
- **Buy his silence:** a new option when a man you wronged offers to testify.
  - Price: 60% of the amends price, plus bribery exposure +6.
  - 25% he keeps the purse and tells the court who sent it (−8%).
- **Witnesses are recorded:** the trial now keeps a list (`trial.voices`) of every named man who will speak:
  - the man you let testify against you;
  - the man whose discrediting failed;
  - the bribed man who talked;
  - the friend who sat on your benches.
- **The verdict names them:** "X spoke against you, for nothing" / "Y sat on your benches in grey to the end".
  - Houses that spoke against you −10; houses that stood by you +10.
  - A friend who stood by you in defeat gains opinion +10 ("He stood by you in your ruin").
- `resolveTrial` is now a thin wrapper around `resolveTrialInner`, so every verdict path gets the line.

## Round 88: the rival of your stature (Great man)
Great Romans rose in pairs (Marius and Sulla, Pompey and Crassus, Caesar and Cato). Now you have one too (src/engine/aemulus.ts).
- **Pairing:** at fame 180, Rome pairs you with your *aemulus*. He is a grown man of another house within 10 years of your age; senators come first, then dignitas.
- **He keeps pace:** +10 dignitas each January while he trails you by less than 60.
- **Events:** 3% a month, at most once every 24 months, in Rome:
  - **His glory** (triumph, a famous case, games, a temple):
    - outdo him with games: 10% of your money, popularity +6, dignitas +4;
    - praise him: his opinion +15, dignitas −1;
    - whisper it was bought: intrigue check; success costs him dignitas −15, failure costs you dignitas −4 and his opinion −20.
  - **His offer of amicitia** (while his opinion of you is −10 or better, once): accept (his opinion +25, his house +20) or refuse (his opinion −15, dignitas +2).
  - **His joke at dinner:**
    - answer with wit: oratory check, success gives dignitas +3 and him −5, failure dignitas −3;
    - laugh along: stress +4;
    - demand an apology: influence −5, dignitas +1, his opinion −10.
- **When he dies or leaves Rome:** Rome "speaks of you alone". A new rival may come after 10 years.
- **Display:** the Fame panel shows him with his dignitas and his opinion of you.

## Round 89: the hostage (War)
Beaten peoples gave chiefs' sons to Rome: Juba II went home a scholar-king, Arminius went home and destroyed three legions (src/engine/hostage.ts).
- **A chief's son:** during a command with a war, 2% a month, once per command, the beaten chiefs offer a boy. You can:
  - raise him as a son of your house: −5,000 denarii, 80% he stays loyal;
  - keep him under guard: free, 45% loyal;
  - refuse him: dignitas +1.
- **8–12 years later he goes home**, one way or the other.
  - **As a friend:** send him to rule (clients +8, dignitas +4) or keep him in your following (clients +3, influence +5).
  - **Turned against Rome:** two cohorts lost in a forest. Either say nothing (dignitas −8, popularity −4) or denounce him and ask to be sent against him (oratory check: dignitas −2 if it works, −10 if not).
- The arc ties war to culture: how Romanised you make the boy decides which man comes back.

## Round 90: captatio, the hunt for legacies (Money)
Rich, childless old Romans were courted for their wills (src/engine/captatio.ts). The hunt runs both ways across a life.
- **Hunting a legacy** (ages 28–61, in Rome, 2.5% a month, at most once every 36 months):
  - Join the hunt: gifts 3,000, dignitas −1.
    - 6–24 months later the will is read.
    - Your odds of being the heir: 35% + oratory and intrigue, −15% if a rival house hunts too.
    - The legacy is 25% of your money, at least 40,000.
    - If you lose, you get a token of 1,000.
    - If you beat a rival house to it, they remember.
  - Or disdain the chase: dignitas +2.
- **Being hunted** (age 62 and over), when the hunters come to your door. You can:
  - take their gifts (3% of your money, dignitas −2);
  - play them against each other (intrigue check: double gifts and stress −4, or dignitas −4);
  - drive them off (dignitas +2, stress −3).

## Round 91: the nomenclator (Elections)
A new skilled slave, the name-caller (9,000 denarii). He walks at your elbow and whispers each voter's name and tribe.
- **Loyal:** when you stand for office he adds votes, skill ÷ 3 rounded up (+1 to +3).
- **Disloyal:** under 30 loyalty he has been paid to forget names (−3).
- The election breakdown names him, which ties the household's loyalty system to the campaign.
- The part is written inline in elections.ts (no householdState import, by the import-cycle rule).

## Round 92: the old consular's embassy (Endgame)
Rome sent its elders to tell kings what the Senate wanted (src/engine/embassy.ts). Popillius Laenas drew a circle in the sand round Antiochus IV.
- **When:** age 55 or over, a former consul, in Rome and not in command; 2% a month, at most once every 60 months.
- **Choices:**
  - Draw the circle: health −5. The odds that he yields are 30% + oratory + fame (at most +25%).
    - If he yields: dignitas +15, Optimates +5.
    - If he laughs: dignitas −8.
  - Negotiate: health −5, certain dignitas +5 and influence +5.
  - Plead your years: dignitas −2.
- This gives an old consular something only an old consular can do.

## Consultant review 6 and fixes (after Round 92)
**Review 6 scores:** Childhood 6.4, Month 6.2, Elections 6.4, Senate 6.6, Courts 6.4, Family 6.2, Rivals 6.5, War 6.2, Money 6.1, Religion 6.6, History 7.5, Endgame 6.3, Presentation 7.0, Great man 6.4.

**Biggest structural weakness:** there is no shared story state. Bonds (amicitia, a legacy hunt, a vow, a hostage, a wife's plea) are scored once and then forgotten, and hook order in turn.ts acts as a hidden priority.

**Ranked next steps:**
1. A ledger of bonds and obligations.
2. An event director in place of hook order.
3. The hostage as a real person.
4. Captatio as a contest over months.

**Frequency probe at R92:** careerist bots, 270 game-years.
- 13.2 events a year in all, up from 10.2.
- Letters 0.70 and salutatio 0.66 a year lead.
- The new events run 0.004–0.06 a year; the late hooks are crowded out, as the review said.

**Defects fixed:**
- **Divorcing her yourself:** the Family-page divorce now repays the dowry (6% of money, at least 5,000), so it is no longer a free way to dodge her divorce. When you win the dowry fight, the log now says you kept it.
- **Wife abroad:** the drift is now 40% a month, and she divorces at −20 (was −30).
- **The weeks before trial:**
  - Discrediting now costs −8% on failure, and his opinion −15 on success.
  - Sparing a friend now gives his opinion +15 and dignitas +2.
  - Asking patrons costs influence −4. Accepting the panel gives +2% and dignitas +1.
  - `marked()` skips women and your own house.
  - The friend only comes when you are the defendant.
- **Hostage:** the guarded boy has his own farewell text, and the "sent against him" promise was removed.
- **Aemulus:**
  - He gains each January (months are 0-based), and only while he trails you.
  - His glory really adds +10 to his dignitas.
  - A non-senator rival no longer triumphs.
  - Refusing his friendship ends the offers. Swearing it stops his jokes and blocks the smear.
- **Captatio:**
  - The legacy is a fixed 15–50k, no longer 25% of your money.
  - The odds start at 15%.
  - Losing costs dignitas −2.
- **Jury:** no magistrates or governors, and none of your wife's father, your pact partners or your sworn friend.
- **Vows:** an unpaid vow is added to the new one, not overwritten. The hint now says the sign is certain.
- **Crossing the floor:** this now records your stance on the motion.
- **Not fixed yet:** the edge hints still state the raw shift, before the trial curve.

## Round 93: the story hooks take turns (Month loop, review 6 step #2, part 1)
- **Rotation:** the 16 story hooks after the trial eve (favours through the embassy) now run in a rotated order each month, starting at months-played mod 16.
  - Before, whichever came first in turn.ts won the month whenever two were ready.
  - Each hook still does its upkeep every month (loan repayments, drift, wills and vows falling due). A beat that falls due waits and retries the next month.
  - The trial eve stays first, because it is tied to the trial date.
- **Frequency probe** (same seeds, 270 game-years): the total is unchanged at 13.2 events a year. The late modules gain a little (e.g. rival_invective 0.067, aemulus 0.06 across its three events, elder_embassy 0.011). The rest of their rarity is their own gap and chance, by design.
- A full event director (weighting open threads and each segment's silence) is still to come.

## Round 94: the web of obligation (bonds ledger, review 6 step #1)
The review's biggest structural point was that bonds are scored once and then forgotten. Now they are objects: `s.player.bonds` holds typed bonds with real people (src/engine/bonds.ts). It is a state module with no events, so core modules can import it.
- **Kinds:**
  - *amicitia*: sworn friendship.
  - *gratia*: a service you owe.
  - *fides*: your word or protection.
- **Made by:**
  - swearing friendship with your aemulus (amicitia);
  - keeping the boyhood oath in a friend's ruin (amicitia);
  - taking a boyhood friend onto your staff (fides);
  - accepting a man who stands by you at trial (gratia).
- **Honoured by:**
  - Sworn friends canvass at elections (+2 each, at most +4).
  - A sworn friend or a man under your fides is the first to stand by you at your trial.
  - Acquitting, on the jury, a man you owe repays the gratia (his opinion +5).
- **Broken by** (each a named breach):
  - voting to condemn or denouncing a bonded man on the jury;
  - prosecuting him (the prosecution picker warns you);
  - savaging his motion with invective in the Senate.
- **What a breach costs:**
  - his opinion −25, his house −15, dignitas −4;
  - every other man bound to you −5 ("You broke faith with X");
  - a log line.
- **Display:** a man's page shows the bond, or "broken: …". The jury hints warn before a vote breaks faith.
- `broken` holds months played, so 0 is a valid value; every check uses `=== undefined`, and the test caught this.

## Round 95: more of the game writes to the bonds ledger
- **The pact of three:** accepting makes amicitia with both partners (so they canvass, and they stand by you at trial). When a partner breaks the pact, the bond is dissolved without a breach: the fault is his.
- **A redeemed legate:** giving a disgraced legate his chance is fides. Cashiering him later is not a breach, because you never vowed not to.
- **New helper:** `dissolve(s, pid)` for bonds that end with no fault on your side.
- **Left out on purpose:** reconciling two men at your table puts *them* in your debt, which is the opposite direction to gratia. If bonds owed *to* you prove worth having, they would need a fourth kind, such as beneficium.

## Round 96: captatio as a contest over months (review 6 step #4)
- **The quarry:** a real old man of the Senate (63 or older, no living child, the oldest such man). His legacy is 15% of his house's wealth, between 15k and 80k. If no such man exists, the old named-stranger version still runs.
- **When the will is read:** when he actually dies. If he outlives the hunt by 48 months, you give up (log).
- **Your odds:** they start at willOdds and are now a number you work on with a new action, "Court the Old Man" (once a month, in Rome):
  - Call with a gift: −500 denarii, +5%, his opinion +3.
  - Slander the other hunters (only when a rival house hunts him): intrigue check, +10% on success, −5% on failure.
  - Odds are capped at 85%.
- **Rival hunters:** each month there is a 25% chance your odds slip 3%, so you must keep calling.
- **The will** rolls against the odds you built.
- **Deferred:** making the hostage a real person. Putting a foreign boy into your family risks the heir logic (`familyId === playerFamilyId` paths), so it needs a ward status first.

## Round 97: marriage binds houses (Family, bonds ledger)
- **Marriage:** every marriage of a player's kin into another house now makes amicitia with that house's head ("the marriage of X and Y"), as well as the alliance it already gave.
- **Divorcing her yourself** (the Family-page decision, or Caesar's answer to the rumour) breaks faith with her house's head: his opinion −25, his house −15, dignitas −4, and your other friends −5. The decision text says so.
- **When she divorces you** (wife_leaves), the bond dissolves without a breach.
- A marriage made at the start of the game (before the ledger) has no bond, so ending it costs only what it did before.

## Round 98: a legate cut off (War, bonds)
- **When:** a quarter of legate moments are now *legate_trapped*: he went forward with two cohorts and the enemy closed behind him.
- **Choices:**
  - Lead the rescue yourself:
    - he is always saved: his opinion +25, his house +15;
    - on a martial check, dignitas +5 and legions' loyalty +5;
    - if the check fails you are wounded (health −15), but loyalty still +5.
  - Send the reserve: certain, loyalty −3, his opinion +10.
  - Hold the line:
    - 50% he dies with his men (stress +10 if he was kin);
    - otherwise he walks in at midnight and hates you (−40);
    - if he was under your fides (a redeemed legate, a boyhood friend on your staff), it is a breach.
- The text and hints say when he is your kinsman or under your protection. This ties command, family and the bonds ledger together.

## Round 99: the boyhood oath becomes a bond (Childhood, bonds)
- **The oath:** at 16 (the toga of manhood), you and your boyhood friends swear the oath on the household altar. Each friend becomes amicitia ("the oath you swore as boys"), and a log line records it.
- **Breaking it:**
  - Refusing a ruined friend now breaks faith: his opinion −30 in all, his house −15, dignitas −4, and your other sworn friends −5. The hints say so.
  - Throwing out the friend who told you the truth also breaks faith (−40 in all).
  - Lending at interest dissolves the bond without a breach.
- **What follows:** friends from childhood now canvass for you as sworn friends, stand by you at trial, and react when you betray one of them. Childhood choices carry through to the end of the life.

## Round 100: Threads, the journal of a life (Month loop, Presentation)
A new Overview card, **Threads** (*officia*), in src/ui/threads.tsx. It is read-only and built from engine state, so the open stories of your life are visible in one place.
- **Open threads it lists:**
  - a pending trial and your role in it;
  - a vow owed, and the months until it is due;
  - a broken vow still waiting for its sign;
  - a legacy hunt, with your current odds and whether a rival house is in it;
  - the hostage growing up, and the year he goes home;
  - a boyhood friend's loan to collect;
  - your aemulus, and whether he is sworn to you.
- **Bonds:** every man bound to you, by kind, and every man you broke faith with. Tooltips explain what bonds do.
- **Screenshot:** docs/threads.png, which also served as the visual check (no page errors).

## Round 101: bonds outlive you (Endgame, Family, bonds)
At the heir's succession, `inheritBonds` reshapes the ledger:
- **Amicitia** becomes the house's friendship (*amicitia paterna*): "your father's: the oath you swore as boys". The son's sworn friends now include his father's.
- **Gratia:** debts fall on the son.
- **Broken faith:** the record stays, so a father's betrayals follow the house.
- **Fides** (his personal word) lapses.
- **Bonds with dead men** are dropped.

The father's rival, his legacy hunt and the oath flag also reset, so the heir swears his own boyhood oath and gets a rival of his own. An unpaid vow still binds the heir, as Roman vows did.

## Round 102: two friends, one office (Elections, bonds)
- **When:** a sworn friend (amicitia) is among the projected candidates for the office you seek; once per candidacy (src/engine/friendRace.ts).
- **Choices:**
  - *Coitio*, a joint canvass: votes +4, bribery exposure +5.
  - Ask him to stand aside: oratory check. If he agrees, he canvasses for you (votes +3, his opinion −5). If he refuses, his opinion −10.
  - Stand aside yourself: your candidacy is withdrawn, his opinion +30, dignitas +2.
  - Run against him: his opinion −10.
- **The vote** appears in the election breakdown under its own name.
- **Cost check:** the bonds are read before `projectRace`, so the race is only projected when you have a sworn friend.
- The hook joins the rotating story hooks.

## Round 103: the rival's funeral (Great man)
Your aemulus's death is now a scene (*aemulus_dies*), not a log line.
- **Give the oration:** oratory check. Success: dignitas +6 and his house +20. If it rings false: dignitas −2 and his house +10.
- **Stand silent among the mourners:** his house +10, dignitas +1.
- **Stay away and drink to it:** popularity +2, his house −25, dignitas −3 (or −6 if he was your sworn friend).

A new rival clears the old sworn flag, so friendship with one rival no longer carries over to the next. (Leaving Rome is not death: that path still just logs.)

## Round 104: the oath by Jupiter Lapis (Religion, Courts)
- **When:** a defendant may be challenged to swear by the flint stone of Jupiter Feretrius. 30% per trial, once, if the weeks before the trial brought no other moment.
- **Swear:** your chance +6%.
  - If the evidence against you is 60 or more, it is perjury: pietas −10, and the god's sign comes to your house in 2–8 months (the same house_prodigy as a broken vow).
  - If you are innocent: pietas +2.
- **Refuse:** −5%, dignitas −1.
- **Sacrifice first, then swear with care:** −2,000 denarii, +3%. A perjurer pays pietas −4 and receives no sign; an innocent man gets pietas +3.
- The text says plainly whether your conscience is clear, so the choice is informed. This ties the courts to the vows module's prodigies.

## Round 105: a friend's motion (Senate, bonds)
- **His vote memory:** when a man bound to you proposes a motion, he remembers your vote. For: his opinion +6. Against: −8. Abstaining changes nothing.
- **Honest disagreement is no breach.** Only savaging his motion with invective breaks faith (Round 94).
- **Display:** the Senate screen marks the proposer "bound to you", with a tooltip giving the stakes.

## Round 106: trial shifts mean what they say (Courts)
- **The bug:** review 6 noted that "+6% to your acquittal" was added before the trial's logistic curve, so at high odds it was worth only about +2.4.
- **The fix:** `trial.edge` (the witnesses, jury draw, wife's plea, oaths, friends at trial) is now added after the curve, still clamped to 3–97%. Every "+5%" in a hint is now five points on the real chance.
- **Balance:** the effect is unchanged near even odds. Pre-trial moments now matter as much in strong cases as in weak ones.

## Round 107: a sponsor for the college (Religion, bonds)
- **The sponsor:** the senator who thinks best of you (opinion 30 or more, outside your house) nominates you for a priesthood. The odds rise +8%.
- **The debt:** if you are co-opted, you owe him (gratia), and the result names him.
- **Display:** the college picker names your sponsor, or says that no one thinks well enough of you yet.

## Consultant review 7 and fixes (Rounds 108–109)
Scores: Childhood 6.6, Month 6.4, Elections 6.5, Senate 6.6, Courts 6.5, Family 6.4, Rivals 6.7, War 6.4, Money 6.3, Religion 6.6, History 7.5, Endgame 6.4, Presentation 7.1, Great man 6.5. The key point was: "obligations must come due."

Fixes:
- **Divorce:**
  - You repay the dowry: about 6% of your money, at least 5,000.
  - It breaks the marriage bond with her father's house.
  - A wife who leaves, or whose dowry you keep after a fight, is not charged twice.
  - The hints and the confirm dialog give the figures.
- **Senate:** the invective speech button warns when the proposer is bound to you.
- **Friend in the race:**
  - A sworn friend who stands aside really leaves this year's race.
  - Only friends with opinion 10 or more canvass for you, and never the one you ran against.
- **Bonds:** a bond dissolves only for its kind. Lending to a boyhood friend, a wife leaving, or a broken pact ends the amicitia but keeps any debt.
- **Legates:** holding the line has an upside: the legions' loyalty +2.
- **Captatio:**
  - A visit costs about 1% of the legacy, and each one counts for less.
  - Successful slander costs relation −10 with the rival house.
  - An inherited legacy comes out of the old man's family's wealth.
  - The join hint now reads correctly.
- **Boyhood:**
  - The loan at interest has a 25% chance of default, and is lost if he dies.
  - Throwing a friend out for telling the truth now shows the breach.
- **Aemulus:**
  - The funeral scene needs you in Rome; abroad, you get a letter.
  - The offer no longer promises "his friends become yours".
  - The smear is blocked against any man you are bonded to.
- **Tests:** the Catiline test is guarded against a random fever death.

## Round 110: obligations come due (Rivals, bonds)
Consultant review 7's top ask.
- **Debts called in.**
  - A debt of gratia at least a year old can be called in: about 5% a month, at most once a year, oldest debt first.
  - **Vote:** if a motion is before the House, he asks your vote on it. Give your word and the Senate vote enforces it: keep it and the debt is repaid; vote the other way or abstain and you break faith. You can instead pay him off (he takes it as an insult, opinion −10), or refuse.
  - **Son:** if he has a son aged 15–25, he asks you to bring the boy forward (influence −4, −1,000; the son +25).
  - **Loan:** otherwise he needs money: 5% of yours, 2,000–20,000. Give it all (opinion +15), give half (opinion −10), or refuse.
  - Refusing any of these is ingratitude: a full breach.
- **Beneficium: men who owe you.** A new bond kind.
  - **How it is made:** you rescue a trapped legate yourself; you acquit an accused man for nothing when you owed him nothing; or you stand aside for a sworn friend at an election.
  - **"Call in a favour"** (Politics) spends it. During a candidacy he canvasses for you (votes +3, shown in the election breakdown). Otherwise he lends you his following (influence +6). Or he sends a purse: 1% of his house's wealth, 1,000–10,000.
  - **At your trial:** a man who owes you may come as your friend, and his help settles the debt instead of creating a new one.

## Round 111: the benches (Courts, bonds)
Consultant review 7: "at trial, bound men choose sides."
- **Who sits with you:** when you are the accused, every man bound to you by amicitia, or who owes you a beneficium, sits on your benches in mourning grey: +1.5% each, at most +6%.
- **Who sits against you:** every man whose faith you broke, and who still thinks ill of you (opinion below 0), comes to watch you fall: −2% each, at most −6%.
- **Display:** the verdict scene names both groups and the net shift. The verdict names them again, and their houses remember which side they took (±10).
- **Effect:** a life of kept faith now shows in the courtroom, and so does a life of broken faith.

## Round 112: the hostage grows up (Family, War)
Consultant review 7: "the hostage as a ward."
- **The arc:** two moments while the chief's son lives in your house.
  - **His father's letter** (after 2 years): give it to him (+8%), give it and write to the chief yourself (+5%, dignitas +2), or burn it (−12%).
  - **Raised as a son**, at sixteen: he asks to put on the toga with your boys. Allow it (+12%, −1,000, dignitas −1) or refuse kindly (−15%).
  - **Kept under guard:** he asks for your door. Take him in (+20%, −2,000; he is now raised as a son) or keep the guard (−5%).
- **His loyalty** starts at 80% if raised as a son, or 45% under guard. It stays between 10% and 95%, every hint shows its old and new value, and it decides whether he goes home a friend or an enemy.

## Round 113: bonds outlive the man (Money, bonds)
- **A friend's will:** when a sworn friend dies, his will names you. The legacy is 2% of his house's wealth, more if he thought well of you, from 2,000 to 30,000. You can:
  - accept it (dignitas +1);
  - give it back to his sons (dignitas +3, his house +20, and his eldest son owes you a beneficium);
  - spend it on funeral games in his name (popularity +4, dignitas +1).
- **Inherited obligations:** what you owed a dead man (gratia), or what he owed you (beneficium), passes to his eldest grown son, as Roman obligations did. Your log says so. Other bonds with a dead man simply lapse.

## Round 114: the ledger shown (Presentation)
- **Threads card:** bonds are now grouped by kind:
  - Sworn friends;
  - Under your protection;
  - You owe (marked "may call it in" once a debt is a year old);
  - They owe you.
- **Tooltips:** each group's tooltip says what it does: canvassing, the benches at trial, wills, calling in, and inheritance by sons. The screenshot is at docs/threads.png.

## Round 115: the oak crown (War, bonds)
- **When you are saved:** if you are wounded leading the line yourself, an officer from your staff stands over you with his shield. By custom (Polybius 6.39) you crown him with oak and honour him as a father: you owe him a gratia, which he may call in later (officia.ts). With no staff, a nameless centurion drags you clear. The hint gives the wound chance.
- **When you save:** if you rescue a trapped legate yourself, you are awarded the corona civica, and he owes you his life (beneficium).

## Round 116: the friend as guardian (Childhood, bonds)
- **Who is named:** when a boy inherits, his father's sworn friend (an inherited amicitia) is named his guardian before any kinsman. This is the tutor testamentarius, the father's own choice in his will.
- **How he keeps the estate:** a sworn friend keeps faith with the dead. His honesty in running the estate is at least 75, so he skims less and hands over sooner. The log says why he was chosen.

## Round 117: defending kin earns a claim (Courts, bonds)
- **The claim:** acquit an in-law on a capital charge and he owes you a beneficium.
- **Threads:** the hostage's line now shows his chance of going home a friend of Rome.

## Consultant review 8 and fixes (Round 118)
Scores: Childhood 6.6, Month 6.5, Elections 6.5, Senate 6.6, Courts 6.9, Family 6.6, Rivals 7.0, War 6.5, Money 6.6, Religion 6.6, History 7.5, Endgame 6.5, Presentation 7.1, Great man 6.5. Rivals is the first segment to reach the bar. The key point was: "no breach without a visible choice."

The balance sim at the review-7 commit ran clean: careerist 100/88/71 (quaestor/praetor/consul %), consul at 42.5.

Fixes:
- **Pledges you can see:** a promised vote is shown on the Senate screen and in Threads. It is cast that way unless you choose another vote, so forgetting can no longer break faith. Keeping it is logged.
- **Votes:** called-in beneficium votes have their own counter; favours.ts votes are no longer counted twice.
- **Standing aside:**
  - If you stand aside for a friend, you cannot declare again that year.
  - A friend who stands aside for you is now owed (gratia).
- **New claims:**
  - The son you bring forward owes you (beneficium), as the hint promised.
  - A boyhood friend you save from ruin owes you a beneficium.
- **Friends' wills:** wills of friends who die in the same month are read one after another instead of being lost. The legacy comes out of the dead man's family's wealth.
- **Benches:** a bound man who has come to hate you (opinion below 0) does not sit on your benches.
- **Hints:** the pay-off and half-loan options now say their real net change (−5).
- **Names:** the officia action is now "Call in a beneficium", so it is no longer confused with "Call In a Favour".
- **Hostage:** no fixed age in his text and no assumed sons. He goes home even if you are in exile.
- **Divorce:** the text describes the breach conditionally. A wife leaving dissolves only the marriage bond with her father, not other friendships with him.

## Round 119: asking a favour (Elections, Money, bonds)
Consultant review 8's first feature: debts you make on purpose.
- **The action:** "Ask a favour" (Politics), once a month. It targets the men who think best of you: opinion 15 or more, senators or house heads, at most four, none you already owe. The chance is 35% + opinion/100 + (your dignitas − his)/1000, between 10% and 90%. A refusal costs his opinion −3.
- **What you can ask:**
  - A loan without interest: 5% of his house's wealth, 2,000–25,000.
  - During a candidacy, his house's endorsement.
- **The debt:** either one makes you owe him (gratia). When he calls in a loan, he asks for that exact sum back. Repay it in full, repay half (opinion −5), or refuse (a breach).

## Round 120: placing your son (Family, bonds)
Consultant review 8's second feature.
- **Who takes him:** when your son puts on the toga, the tirocinium fori and contubernium options name a real man. The advocate is the best speaker among the former consuls and praetors outside your house; the general is the best soldier among them.
- **The debt:** placing him makes you owe that man a gratia (his opinion +5). He may call it in, and the debt passes to your son if you die first.
- **Fallback:** with no such man, the options work as before.

## Round 121: Fides has a temple (Religion, bonds)
Consultant review 8's third feature.
- **Perjury:** breaking a bond sworn before the gods (the boyhood oath, a marriage, a sworn friendship) is perjury as well as a breach. It costs pietas −6.
- **A sign:** there is a 35% chance of a sign on the house (the vows.ts prodigy, expiated for about 3,000). The breach text says so.

## Round 122: no breach without a choice (Presentation, bonds)
Consultant review 8, on the first two hours.
- **Explainers:** the first bond of each kind (sworn friend, you owe, your word, he owes you) writes one line to the log saying what it does and where the ledger is kept.
- **Asking for time:** when a creditor asks for money and you cannot pay even half, you may tell him so and ask for time. There is no breach; the debt stands, he asks again in a year, and his opinion drops by 5. Refusing outright is no longer the only option open to a poor man.

## Round 123: the ward becomes a king (War, Family)
Consultant review 8's fourth feature, in part.
- **The king:** in the Republic, a hostage you raised who goes home a friend of Rome becomes your client king, unless you already have one. He sends 15,000 in gifts each January, and the client-king scenes (kings.ts) apply: his brother, his debts and his borders are your problem in the Senate.
- **Display:** the hint says this before you choose.

## Round 124: the accounts of a life (Endgame, bonds)
- **The scene:** once, after 62 and with a ledger of at least two bonds, you take stock. The text counts the men you still owe and the living men whose faith you broke. You can:
  - **repay every debt** in coin: 2,000 each, every man +5, and nothing passes to your son;
  - **ask pardon** of each man you wronged: dignitas −2; each is +20 and the breach is closed, so he no longer comes to watch you fall at trial;
  - **write a dialogue on friendship** that names your friends: dignitas +4, each living sworn friend +10, and your heir gains dignitas +5 when he inherits.

## Round 125: protégés (Great man, bonds)
- **Who asks:** once you are a senator of standing (dignitas 150+, age 38+), the fathers of other houses bring their sons, aged 17–24, to ask that they follow you in the Forum. This happens at most every three years.
- **Taking him on:** influence −3; the young man owes you a beneficium (opinion +20); his father is +15 and his house +10.
- **Limits:** at most three men you have brought forward at a time. Declining kindly costs his father −5.
- **The arc:** as a boy you followed a great man; now the boys follow you.

## Round 126: bound men in the division (Senate, bonds)
- **Who follows you:** sworn friends and men who owe you a beneficium, if they are senators, outside your house, and still well disposed (opinion 0 or more), vote as you vote. They count the same way kinsmen and debtors already did.
- **Display:** the Senate's vote breakdown has a "Bound to you" row; hover it for their names.
- **Effect:** the ledger now carries weight in the Curia as well as in the courts and at elections.

## Round 127: the day after a defeat (Elections, Courts, bonds)
- **The winner is named:** after an electoral defeat, the scene names the man who took the last seat (if he is not of your house).
- **Call on him and congratulate him:** his opinion +15, and a 35% chance he offers amicitia ("next year my clients walk for you").
- **Prosecute him for bribery:** a de ambitu trial in a few months; his house is −15 and remembers it whatever the verdict.
- **Unchanged:** the old options (accept with dignity, or blame bribery loudly) remain.

## Round 128: the Parentalia (Religion, bonds)
- **The rites:** in February, in some years, the friends whose wills named you (the last five) are owed rites at their tombs. You can:
  - go yourself: −300 each, pietas +2, each friend's house +5;
  - send a freedman: −200;
  - neglect them: pietas −2, each house −5.
- **Effect:** the dead are now part of the ledger too, and religion is part of how obligation is kept.

## Round 129: a friend in Rome (Month, bonds)
- **The letter:** while you are away from Rome (on staff, governing or campaigning), a sworn friend who is a senator, and still warm to you, may write at most every 18 months to say the city forgets an absent man. You can:
  - ask him to speak for you in the Senate: dignitas +3, his opinion −2;
  - ask him to keep your clients warm: clients +3, influence +2;
  - thank him and ask nothing: his opinion +5.

## Round 130: a loan is a loan (Presentation)
- **What the screenshot showed:** the called-in loan scene reads well, but the full repayment said "repaid with interest" and paid the gift's bonus.
- **The fix:** repaying a loan now says what it is: the loan and the debt are repaid, his opinion +5. The gift wording and bonus apply only to the needy-friend version of the scene.

## Round 131: where the legions winter (War)
The sim at Round 121 ran clean: careerist 100/83/67, demagogue 100/92/92.
- **The choice:** going into winter quarters now asks where the men winter:
  - billet them on the allied towns: loyalty +5, but extortion on your record +4,000, which a repetundae prosecutor can use;
  - build a hard camp and drill: every legion's experience +5, loyalty −3;
  - leave a legate in command and hold court in the south for senators from Rome (as at Luca): influence +6, dignitas +2, loyalty −2.

## Consultant review 9 and fixes (Round 132)
Scores: Childhood 6.7, Month 6.6, Elections 6.8, Senate 6.8, Courts 6.9, Family 6.8, Rivals 7.0, War 6.6, Money 6.3, Religion 6.7, History 7.5, Endgame 6.8, Presentation 7.0, Great man 6.7.

The key point: the ledger now produces most of the named scenes from 38 to 62 and reads like a spreadsheet of obligations. The next features should be outside it: mutiny, the emperor's friendship, a freedman secretary, and the games you give. The post-consular decade needs a late-life goal.

Fixes:
- **Loans:**
  - The free-money loop is closed: at most two open loans at a time.
  - The sum rides on the bond (Bond.sum), so a called-in loan asks for exactly that sum even after the debt passes to a son.
  - A loan whose lender dies with no grown son passes to the head of his house.
  - The accounts of a life charge each loan at its full sum.
  - Loans and called-in purses come out of the giver's family wealth.
- **Senate:**
  - Bound senators exclude kinsmen by marriage, who were counted twice.
  - A proposer never follows you against his own motion.
- **Votes:** the vote now starts unset, so a pledged vote is cast unless you choose otherwise, and an explicit abstention is a real choice.
- **Client king:** his tribute arrives every January, even in a crowded month.
- **Parentalia:** the friends' tombs and the festival scene no longer both fire; the friends' rites come as February begins.
- **Text:**
  - The amicitia explainer and Threads now say that votes against a friend cost his regard; only prosecuting or savaging him breaks faith.
  - The stale action name in Threads is fixed.
  - The defeat scene's prosecution hint warns when the winner is bound to you.
  - The civic crown's text no longer promises a lifelong debt.
- **Guardian:** a replacement guardian who is a sworn friend also keeps the honesty floor of 75.

## Round 133: murmurs and mutiny (War)
Consultant review 9's first feature.
- **The murmuring:** in a long war (18+ months in command), with the legions' loyalty between 25 and 45, the camp starts to murmur: wills written in the tents, the oath questioned. This happens at most every two years. You can:
  - hold a council of centurions: an oratory check, loyalty +12 on success or −5 on failure;
  - pay a donative: 5,000 a legion, loyalty +10;
  - flog the ringleaders: loyalty −5, but no mutiny for a year.
- **The mutiny itself:** a new option, the Vesontio speech: "I will march with one legion alone." On a successful oratory check loyalty rises to at least 60 and dignitas +4; if they jeer you down, loyalty −10 and stress +10.
- **Decimation:** its hint now states its numbers, and it costs popularity −3.

## Round 134: friend of Caesar (Endgame, Empire)
Consultant review 9's Amicus Caesaris. Under the Principate, once Caesar takes you among his friends (court_post), his favour becomes scenes instead of a number:
- **The morning salutation:** climb the Palatine and wait (opinion +4), tip the freedman with the list (opinion +8, dignitas −2), send your son (he is seen at court), or stay in bed (opinion −6).
- **A question at dinner:** his poem, a condemned senator, an omen. You can flatter, answer honestly with an oratory check (+10 or −15), or change the subject.
- **The informer (delator):** a senator who hates you lays a charge of maiestas. Answer him in the Senate (oratory: he is disgraced, or Caesar cools), appeal to Caesar (odds by his opinion; the informer goes to an island), or buy him off. The monthly chance is 0.5–4%, rising as Caesar cools.
- **Renuntiatio amicitiae:** when his opinion falls below −10, his letter renounces you. Plead at his door (odds shown; forgiven but humbled, or exiled), withdraw to your villa (no longer a friend, influence halved), or open your veins before the verdict. Your heir keeps the whole estate, minus only the funeral, and the house gains prestige +10.
- **A new reign:** when Caesar dies, his successor counts the old friends. Retire gracefully, court him with a gift (odds shown), or stand on the old friendship.
- **Tests:** tests/amicus.test.ts (3). The full non-sim suite passes, 263/263.

## Round 135: the games you give (Money, Religion)
Consultant review 9's "games in three beats". Paying for games (the aedile's Ludi, 60% of the time; a private munus, 40%) can now bring a hitch on the day:
- **A flaw in the rite (Ludi only):** the flute-player stops mid-prayer. You can:
  - hold the games again in full (half the cost; pietas +4, popularity +3);
  - repeat only the procession (a tenth of the cost; pietas −1);
  - go on regardless (pietas −5, and a 30% chance of a sign against your house).
- **The panthers have not come:** pay the dealer at Ostia (30% of the cost), write to a senator abroad who likes you (he sends them and you owe him, gratia), or show bears (popularity −4, dignitas −2).
- **The crowd demands mercy:** pay 5,000 for the gladiator's freedom (popularity +5), or let the fight go on (dignitas +2, popularity −4).
- **Tests:** tests/games.test.ts (3).

## Round 136: the secretary (Family, Endgame)
Consultant review 9's Tiro. From age 24 a house-born slave who writes shorthand may be offered to you. Make him your secretary (loyalty 60%) or sell him (+8,000). His loyalty is shown in each scene:
- **Fever on the road (abroad):** leave him with a physician and write daily (−1,500; +10), wait with him (+20; influence −3), or go on (−15).
- **His freedom:** free him (+20; clients +3; he can publish your letters), promise it in your will (−10), or refuse (−25).
- **An enemy's purse:** while you are standing for office or on trial, a man who hates you bids for your letters. His loyalty is the chance that he comes to you instead of selling. If he comes to you:
  - reward him;
  - feed the enemy forgeries (intrigue check; the enemy's dignitas −10);
  - confront the enemy.

  If he sells, your letters are read in the Forum (dignitas −4, popularity −4): sell him to the mines, or forgive him.
- **After your death:** a freed, loyal secretary publishes your letters (house prestige +8, your heir's dignitas +5). A disloyal one sells them to your enemies (dignitas −5).
- **Tests:** tests/secretary.test.ts (3).

## Round 137: raise a temple (Endgame)
Consultant review 9's late-life goal. A man past 40 who has been praetor or consul can **Raise a Temple** to one of six gods (100,000 now for the vow and the site). Then:
- **The bids (3 months on):**
  - a Greek architect in Pentelic marble (−150,000; the finest; 5% of failure);
  - a Roman contractor in travertine (−70,000; 15%);
  - the lowest bid in stuccoed tufa (−30,000; 50%).
- **Trouble (18 months on):** a cracked column (the cheap bid's risk), late marble, or an overrun. Pay, sue the contractor (oratory; a year's delay if you lose), or let it stand for 18 months.
- **The dedication (a year later):** your hand on the doorpost while the pontiff dictates. Sometimes enemies shout that your son is dead, as they did to Horatius Pulvillus; you finish the words, and the report was false. The reward scales with the stone: dignitas +15/+20/+25, pietas +5, and house prestige +5/+7/+9. You can also feast the city (−20,000; popularity +8). The temple joins your works and the house history.
- **Its birthday:** every year in its month, the priests sacrifice in your name (dignitas +1).
- **Fix:** the new action first shared the id `vow_temple` with the general's battle vow. It was renamed, and tests/actionIds.test.ts now guards against duplicate action ids.
- **Tests:** tests/temple.test.ts.

## Round 138: fewer, weightier wills (Month loop)
Consultant review 9 asked for fewer, weightier ledger scenes. Friends' wills were the most frequent ledger scene (26 in 360 bot-years). Now only a close friend's will is a scene (his opinion 30+, or a legacy of 10,000+), and at most one every two years. A lesser friend's will is a line in the news: a silver cup, his Ennius, and a quarter of the legacy, taken from his house's wealth.

## Round 139: invidia (Great man)
In the Republic, a senator with dignitas 200+ who stands 30% above the greatest man outside his house draws envy as scenes:
- **Honours beyond measure:** accept them all (dignitas +15; the three leading men −8 each), take only the statue (+6), or refuse them all like Cato (dignitas +3, Optimates +5, the leading men +5 each).
- **Your oldest sworn friend keeps away:** go to his house (influence −3; his opinion +15), back his next campaign (influence −6; his opinion +10, his house +8), or let him drift. The friendship then lapses with no breach of faith.
- **The leading men combine (when you stand 60% above them):** give a dinner of reconciliation (−10,000; an oratory check, each +10 or −5), make yourself smaller (dignitas −10; each +5), or defy them before the people (popularity +5, Optimates −8, each −10).
- **Under the Principate:** none of this. Caesar's envy is the amicus arc.
- **Tests:** tests/invidia.test.ts (2).

## Round 140: the young man's first case (Childhood and youth)
Between 18 and 25, with no office, envoys of a province may ask you to prosecute their governor, a great man no senior advocate will face (Caesar and Dolabella; Crassus and Carbo). You can:
- take the case: a real extortion trial next month, dignitas +3, his house −15 and remembers;
- send them to an older advocate: clients +2, influence +1;
- send them away.

From 33 on, the accused's grown son, now a senator, may confront you. Offer him friendship (50%: sworn friends; otherwise −5), ask pardon in public (dignitas −4; his opinion +20, his house +10), or let him keep his list (his opinion −15, and his house remembers). Tests: tests/youthCase.test.ts.

## Consultant review 10 and fixes (after Round 140)
Scores: Childhood 6.5, Month 6.4, Elections 6.8, Senate 6.5, Courts 6.7, Family 6.8, Rivals 6.6, War 6.8, Money 6.5, Religion 6.6, History 7.5, Endgame 7.0, Presentation 6.0, Great man 6.5.

Fixed:
- **Temple:**
  - The bids could freeze the game when every option was blocked. There is now a "put off the contract" option, and the vow needs the price of the cheapest builder too.
  - Unpaid trouble (a lost lawsuit, or letting the site stand) now makes a plainer temple, and an unappeased cracked column costs pietas −3.
  - At the dedication you can now let go of the post. The rite is spoiled and redone a year later (dignitas −5). The false news names your son only if you have one.
  - The six gods are now ones who had no such temple yet, or were vowed a second (Venus Victrix, the Fortune of This Day, Hercules the Victor, the Lares of the Sea, Jupiter Stator, Diana of the Crossroads).
  - A second temple no longer overwrites the first one's birthday.
- **Friend of Caesar:**
  - Condemnation (a failed plea) now confiscates about three quarters of the estate, as the letter warns.
  - Withdrawing to your villa leaves a 25% chance that an informer comes anyway.
  - These make the honourable death a real choice.
  - Only a grown heir can be sent to the salutation.
  - A disgraced informer is exiled, not killed, and the hint shows Caesar's +3.
  - Tips are rounded.
  - The death text names your secretary only if you have one.
  - A player who becomes Princeps stops being a "friend of Caesar".
- **Secretary:**
  - Promising freedom in your will is now real: he is freed at your death and publishes if loyal.
  - A freedman is driven from the house, not sold to the mines.
  - The death texts name the dead man instead of "your father".
  - `sec_leak` checks that he is still there.
- **Games:** the crowd's demand for mercy belongs to the munus, not the Ludi. Panthers come through a friend's connections in Africa, not "his province".
- **Threads:** the sign after cheating a rite no longer says "you broke a vow"; the informer's odds read "up to"; a stalled temple says so.
- **Murmurs:** the oath is to Caesar under the Principate; there is no forest in every war; "the mutiny smoulders" is removed; the mutiny pay hint gains "denarii".
- **Wills:** a close friend's will is always a scene again. The two-year gate applies only to rich acquaintances.

Review 10's next rounds:
1. The triumph in three scenes.
2. Taken by pirates.
3. The adultery law.
4. The Silanian decree.
5. Your son's horoscope.

UX: keyboard play, and clickable Threads.

## Round 141: keyboard play (Presentation)
Consultant review 10's first UX fix. Number keys 1–9 choose among an event's visible options, and each option shows its key. Enter dismisses a result window, and otherwise ends the month: with actions unused it arms the button first, then ends the month on a second Enter, as a click does. Keys typed into a text field, or with Ctrl, Alt or Cmd, are ignored. I checked this in Chromium on the built page: 1 resolved the salutation, Enter closed the result, and Enter moved the game from Ianuarius to Februarius.

## Round 142: the triumph in three scenes (War, Senate, Religion)
Consultant review 10's first feature.
- **The pomerium:** when you petition, you wait outside the walls with your command, and you cannot stand for office until the vote (up to 6 months; the eligibility panel says why). If you could stand for consul this year, you can instead cross the boundary and give up the triumph, as Caesar did (dignitas +6, Populares +3).
- **The veto:** when the Senate votes the triumph, a tribune outside your house who dislikes you vetoes it 35% of the time. You can:
  - pay him (−20,000);
  - have a senator bound to you lean on him (you then owe that senator, gratia);
  - wait until January (popularity −3);
  - march your veterans into the voting pens (popularity +5, Optimates −8, the tribune −20).
- **The day:** the soldiers sing one of five licensed verses ("we bring you home the bald adulterer"), and at the Capitol you decide the captive king's fate:
  - custom: strangled in the Tullianum (Optimates +2);
  - spared, to live at Alba like Perseus (dignitas +5, popularity −2);
  - sent home a client king (influence +5, Optimates −3).

  Each also brings the triumph itself: dignitas +40, popularity +20.
- **Tests:** tests/triumph.test.ts. The full non-sim suite passes, 278/278.

## Round 143: taken by pirates (Childhood and youth, Money)
Consultant review 10's second feature. Before Pompey's law of 67 BC, a young man setting out to study abroad (Rhodes or Athens) has one chance in four, once in his life, of being taken by Cilician pirates. Their price is 15% of your money, between 12,000 and 60,000.
1. **Taken.** You can:
   - laugh and say you are worth more (the price ×2.5; dignitas +8);
   - agree;
   - swim for it (martial check: free; otherwise health −15 and the price doubles).
2. **Thirty-eight days.** If you boasted, you join their games and promise them crosses. Pay the ransom from your estate, borrow it from a friend (a gratia debt for the full sum, called in when he likes), or let the cities of Asia pay it (influence −4, clients +3).
3. **Free at Miletus.** Man ships and hunt them (−3,000; martial check: recover the whole ransom), or go on to your studies.
4. **Caught.** Crucify them as promised (dignitas +10, popularity +4), cut their throats first (Caesar's mercy: +8, +3, stress −5), or sell them at Delos (+8,000; dignitas −3).

Tests: tests/pirates.test.ts.

## Round 144: a son's horoscope (Religion, Family, Endgame)
Consultant review 10's fifth feature. Once in a life, a son under 3 may have his chart cast by a famous astrologer (Thrasyllus, Nigidius, Balbillus and others), who swears the boy will be master of the world. You can:
- keep the chart (the son's dignitas +10);
- burn it (your wife −10);
- pay the astrologer to forget it (−5,000).

Under a Caesar, a kept chart is found each July with 24% odds. The informer is a dismissed freedman. You can then:
- burn it and deny everything (intrigue check: nothing is found, or Caesar −25);
- take it to Caesar and laugh it off (Caesar −5, dignitas −3, your son −10);
- send your son to Rhodes for 8 years (an exile in all but name; Caesar −5).

Tests: tests/horoscope.test.ts.

## Round 145: the Silanian decree (Senate, Family)
Consultant review 10's fourth feature. Under the Principate (from AD 10), a senator in Rome may live through the case of Pedanius Secundus, once in his life: a consular is murdered by one of his slaves, and all 300 or 400 of his household are condemned. In the House you can:
- speak for the law (dignitas +3, Optimates +5, popularity −6; stones at your litter);
- speak for the innocent (oratory check: the women and children are sold instead of killed, popularity +8 and dignitas +3; otherwise outvoted, popularity +3; Optimates −4 either way);
- say nothing (stress +6).

If you have a secretary, he was in the gallery, and his loyalty moves (−10 for the law, +8 for mercy). Tests: tests/silanian.test.ts.

## Round 146: clickable Threads (Presentation)
Consultant review 10's second UX fix. Threads entries now lead where the thread lives:
- a trial opens Career;
- a vow or an offended god opens the Gods;
- a promised vote opens the Senate;
- the legacy hunt and the temple open Actions;
- the hostage opens Family.

Friend of Caesar opens Caesar's character window, and your rival opens his. Every name in the bond lists (sworn friends, debts, faith broken) opens its character window too. I checked it in Chromium: clicking the Caesar thread opened Nero's window.

## Round 147: the Julian law on adultery (Family, Courts, Endgame)
Consultant review 10's third feature. Under the Principate (from 18 BC), a senator who dislikes you may charge your married daughter under Augustus's law, once in your life. You can:
- defend her yourself (oratory check: acquitted and her accuser disgraced; otherwise she is relegated to an island and you lose 8 dignitas);
- plead with Caesar (odds by his opinion, better if you are his friend: dropped, Caesar −5; otherwise relegated, Caesar −10);
- denounce her yourself ("as Augustus did his Julia", from 2 BC): relegated, dignitas +4, Caesar +8, but her opinion −60 and your wife's −20.

Tests: tests/adultery.test.ts.

## Round 148: altercatio (Senate)
After you speak in the Senate, an opponent rises to answer you 40% of the time: the proposer if you spoke against his motion, otherwise the senior man of the side you opposed. He attacks with wit (a jibe at your family), a point of fact (the grain price, past failures), or fear (the Gracchi, the mob). You can answer:
- with gravity (oratory);
- with the facts (learning);
- with ridicule (intrigue).

Wit is beaten by gravity, fact by facts, fear by ridicule, and the matching answer gets +25% (the odds are on each button). If your answer lands, the House moves 5% your way on every side, you gain dignitas +2 and he loses 5 opinion. If it fails, the House moves 4% against you and you lose dignitas −2. You can also let it pass.

**CI:** the failure emails came from CI. On every push, the Gaius Gracchus arc test took about 5.5 s on GitHub's runners, against vitest's default 5 s timeout, and about half the runs failed. The test timeout is now 60 s, and a newer push cancels the CI run it replaces. tests/decius.test.ts now finds a seed where Decius lives into 251, instead of depending on the random stream.


## Round 149: dreams and incubation (Religion)
When you are a candidate, on trial or commanding at war, you may dream (3% a month, at least 18 months apart). The dream fits what is at stake: the shut door on the Capitol, bees out of your mouth before the jury, the eagle that does not come back. The dream-reader offers two readings, and you choose one:
- **Believe the good one:** +3 in the election (shown in the canvass breakdown), trial odds +3%, or legions' loyalty +5. Stress −5.
- **Take it as a warning:** −500 denarii for offerings, pietas +3, stress −3.
- **Dismiss it, as Epicurus would:** stress +3.

A new self action, **Sleep in the Temple of Aesculapius**, is offered when your health is below 60, you are in Rome and you are not a Christian. It costs 300 denarii. The odds of a cure (health +12) are 35% plus pietas/200, between 30% and 80%; otherwise health +2. Tests: tests/dreams.test.ts.

## Round 150: sound (Presentation)
The game makes sound now, synthesized with the Web Audio API (no files):
- a Dorian lyre when an event opens;
- a low gong at the turn of the month;
- a coin when money comes in;
- a cornu for victories, elections and acquittals;
- a falling phrase for failure;
- a drum for a death.

Results pick their sound from their own words. Settings → Notifications and sound has On/Off and Soft/Normal/Loud. Checked in Chromium: no page errors, and keyboard play still works.

## Round 151: numbers in colour (Presentation)
Signed numbers in results, notes and event outcomes are coloured: gains in green, losses in red. Stress, enmity, unrest, debt, suspicion and scandal read the other way, so "Stress −5" is green. Unsigned numbers (dates, ranges) are left alone. The rule is in src/ui/marks.ts and is tested in tests/marks.test.ts. Checked in Chromium: "Caesar's opinion +4" is green and "+2 Stress" is red.

## Consultant review 11 and fixes (Round 152)
Scores: Childhood 6.8, Month loop 6.4, Elections 6.8, Senate 7.1, Courts 6.8, Family 7.1, Rivals 6.5, War 7.2, Money 6.5, Religion 6.9, History 7.5, Endgame 7.0, Presentation 6.6, Great man 6.5.

All the defects it found are fixed:

**Bugs**
- **Triumph veto:** if the vetoing tribune dies, the triumph is no longer lost. The scene offers "Ride in triumph."
- **Waiting outside the walls:** choosing to wait out the tribune's year now keeps you outside the walls until January, so you cannot canvass.
- **Pirates' ransom:** the hunt gives the recovered money back to whoever paid it. If you paid, you get it back. If a friend paid, his loan is cleared. If the cities of Asia paid, you get clients +3. The ship sails for your own school (Athens or Rhodes). "You promised them crosses" and the broken-word penalty apply only if you boasted.
- **Dreams:** a dream now comes in the month of the vote or the trial too. The good reading costs the dream-reader's doubled fee (200).
- **Incubation:** once a year at most.
- **Horoscope:** the yearly discovery roll happens whatever else is pending, so its odds are the shown odds.
- **Secretary:** he ages. After twenty years he may die at his desk. After publishing his master's letters he retires, and a new secretary can be offered.

**Text that contradicted the game**
- The Silanian title counts three hundred or four hundred correctly.
- Caesar says "For an old friend" only to an amicus.
- The youth case never names a man you are bound to as the accused, and the son who remembers must really be a senator.
- The temple's collapse blames the stone you actually bought, and only a marble temple waits for ships.
- The triumph's captive is "their leader", not always a king. The client option no longer promises a king.
- Altercatio: on a motion you opposed, its fact and fear lines defend the motion. The jibe at your ancestors is used only on a new man.

**Hints**
- Adultery: acquittal (dignitas +4) and the husband's house (+5).
- The triumph's dignitas (+40 on top of the Senate's +60).
- The escape's cost.
- The youth case's strength.
- The games' prodigy odds when the gods are already angry.

**History**
- Under the Principate, raising a temple in Rome needs Caesar's leave (his opinion at least 50).

**Repetition**
- The Senate's honours escalate, at most three times: a statue, then Father of His Country, then a month and a priest.

**Sound**
- Failure is checked before success, so "not elected" and "routed" no longer sound the horn.
- The lyre for the next event waits until the result's sound has finished.

Tests: tests/review11.test.ts. 290 tests pass.

## Round 153: the hostile colleague (Rivals, Senate)
When you are consul in the Republic and your fellow consul is the head of a rival house, or a man whose opinion of you is below −10, the year becomes a duel. This is modelled on Bibulus against Caesar in 59 BC.

**The start (January or February).** You choose one of three:
- Share the credit for your laws: influence −10, his opinion +25, and no obstruction.
- Let him do his worst.
- Let the crowd teach him his place: the basket of dung. Popularity +4, Optimates −6, his dignitas −10. He shuts himself in, and his edicts mocking you cost popularity −1 in about one month in four.

**Every law you propose** gets an answer: he announces that he is watching the skies. You choose one of three:
- Hold the vote anyway: Optimates −4, and the law is marked.
- Pay an augur: −5,000, pietas −3. At 60% the sky is ruled clear; otherwise as above, and dignitas −3.
- Withdraw the bill: influence +5 back.

**The last day (December).** He has a tribune bar your farewell speech, as was done to Cicero in 63 BC. You can swear that you alone saved the Republic (an oratory check: popularity +6 and dignitas +6, or dignitas −3), or swear the plain oath (stress +5).

**The year after.** He moves in the Senate that your marked law is void (a repeal motion with +10% on each side for the auspices), and you can fight it there.

The new `proposeHooks` list in actions.ts lets a module answer a bill. Tests: tests/collega.test.ts. 291 tests pass.

## Round 154: a house on the Palatine (Money)
Once you are a senator of 30 or more with dignitas 120, a ruined man's great house on the Palatine may come up at auction (1% a month, at most once in ten years). The seller is an exile if there is one, else the heirs of a senator lately dead. The house is the domus property: 250,000 denarii, dignitas +15. You choose one of three:
- **Buy it outright.**
- **Buy it on money borrowed** from the richest senator who will lend. You owe him 1.36 times the price in three years; it is a real debt, called in by him in person.
- **Stay in your father's house:** Optimates +2.

**Exile.** While you are in exile, your enemies may burn the house and consecrate the ground to Liberty, as Clodius did to Cicero: the house is lost and dignitas −15.

**Home again.** The question goes to the pontiffs (*De domo sua*). An oratory check decides it:
- If the consecration is ruled void, the Senate pays 120,000 for the rebuilding, the house rises, and you gain dignitas +15 and +5 for the speech.
- If not, the shrine stays and you lose dignitas −3.

Tests: tests/domus.test.ts.

## Round 155: the falling sickness (Month loop, Great man)
A senator between 30 and 60 may develop the falling sickness (morbus comitialis): 0.15% a month, once in a life. The first fit is in the Forum, and you choose how to carry it:
- **A Greek physician:** 2,000 denarii every January; fits come about half as often (0.8% a month against 1.5%).
- **Hide it:** slaves close round you when it comes. Each public fall has a 40% chance of exposing the secret: dignitas −6 more, and you send for a physician.
- **The sacred disease:** pietas +3, popularity +2, Optimates −3.

After that a fit may come any month, at least six months apart. You choose:
- **Fight it off:** a martial check. If you fall, health −5 and dignitas −4.
- **Leave at once:** stress +4, health −3.

During a candidacy the fit comes on the Campus, before the voters:
- **Fight it off:** if you fall, −8 in the election.
- **Leave the Campus:** −4 in the election.

Both show in the canvass breakdown. Tests: tests/morbus.test.ts.

## Round 156: the poet (Great man, Rivals)
A senator of 30 or more with dignitas 150 may become the subject of a young poet's verses (0.6% a month, once in a life). The poet dines at the table of the head of a rival house, or else of the senator who hates you most. The verse aims at your weak spot: your debts, your new family, your wife, or your hair. You choose one of three:
- **Sue him under the Twelve Tables:** an oratory check. If you win, he is silenced (dignitas +2, popularity −3). If you lose, the court laughs with him (dignitas −6).
- **Ask him to dinner that same day, as Caesar did Catullus:** −1,500 and a learning check. If he is charmed, he leaves your enemy's table and becomes your friend (dignitas +2). If not, he writes about your fish (dignitas −2).
- **Laugh it off:** dignitas −3, stress +3.

Years later, a poet you won over may dedicate his book to you. You can send him a farm (−10,000, dignitas +8, entered in your house history) or ask him for an epic instead (dignitas +3; he never writes it).

Tests: tests/poet.test.ts.

## Round 157: promises on the canvass (Elections)
During a candidacy, petitioners may come to your door (8% a month, at least three months apart, at most two per candidacy). They are the fullers' guild, a rural tribe, a company of tax-farmers, or the freedmen of the Aventine, and each wants something. You choose one of three:
- **Promise it:** +3 in the election.
- **Promise "to do what can be done":** +1.
- **Refuse:** dignitas +2, Optimates +1.

**If you lose,** the promises lapse. **If you win,** each promise comes due in turn. You can keep it (8,000 for a guild hall, 15,000 for a road, Optimates −5 for the tax remission, or Populares +4 and Optimates −6 for the freedmen's bill) or break it. A broken promise costs popularity −4 and −2 in every election afterwards. All of it shows in the canvass breakdown.

Win or loss is read from the defeat record the election already keeps. Tests: tests/promises.test.ts.

## Round 158: your rival plays the villain (Rivals)
Consultant review 11 noted that the new antagonists were random senators who disliked you, and your actual rival never appeared. The new helper `enemyOf` in rivalState.ts picks the head of a rival house 70% of the time, else a senator who dislikes you. It now chooses the accuser in the adultery case and the informer who names you to Caesar. The poet (R156) and the hostile colleague (R153) already prefer your rival. Tests: tests/enemyOf.test.ts.

## Round 159: event text set like a page (Presentation)
Event text is now laid out in paragraphs, in the serif face:
- The first paragraph opens with a red drop capital.
- A paragraph that is all speech (a verse, an opponent's line, a dream-reader's words) is set in italic, indented, with a gold rule.

This breaks up the long events. Checked in Chromium.

## Consultant review 12 and fixes (Round 160)
Scores: Childhood 6.9, Month loop 6.6, Elections 6.8, Senate 7.2, Courts 6.8, Family 7.1, Rivals 6.9, War 7.2, Money 6.8, Religion 7.0, History 7.6, Endgame 6.9, Presentation 7.0, Great man 6.7.

All its defects are fixed:

**Promises**
- A promise comes due only if you actually hold the office you canvassed for. A withdrawal, a trial or standing aside no longer counts as a win.
- A candidacy brings at most two petitioners whatever you answer, and never the same one twice.
- A promise you cannot afford can be put off a year (stress +4) instead of being forced into a breach.
- `Promise` is renamed `Pledge`, so it no longer shadows the global.

**The Palatine house**
- The Senate's rebuilding money goes into the house, not your purse.
- The vestibule shows ships' beaks, not masks (masks stay with the family).
- Burning in exile happens only in the Republic.

**The falling sickness**
- Onset is now 0.03% a month, so it is rare.
- An exposed secret states the physician's fee.
- You can dismiss the physician during a fit.
- He leaves on his own when you cannot pay.

**The hostile colleague**
- Every law you carried against the sky is marked, not just the last, and he moves against them one at a time.
- All its flags are cleared when the threat ends.
- The duel starts any time from January to April, whatever else is waiting.

**The poet**
- The poet's patron comes from `enemyOf`.
- Winning the poet costs the patron −10 opinion.
- The friendship flag clears after the book.

**Dreams**
- A Christian keeps a vigil at a martyr's shrine instead of sacrificing a lamb.
- The duplicate pietas helper is gone.

**`enemyOf`**
- It makes one 70% roll among all rival heads, not one roll per house.

**Presentation**
- Fail sounds key on specific outcome words only.
- An enemy's loss ("his dignitas −15") is green.
- A first paragraph that opens with a quotation mark gets no drop capital.

298 tests pass.

## Round 161: the loan at 48% (Money)
A senator with 60,000 or more may be approached by envoys of a provincial city or king (0.8% a month, at most once in fifteen years). They want to borrow a third of your purse, between 20,000 and 200,000, to pay their taxes. You choose one of three:
- **Lend through front men at 4% a month, as Brutus lent to Salamis:** 2.44 times the sum back in three years. But each January there is a 35% chance they default, and then you choose how to collect:
  - Send the governor's cavalry to collect the whole debt. There is a 40% chance the story reaches Rome and your enemy (`enemyOf`) prosecutes you for extortion as the money's real owner.
  - Accept the legal 12%: dignitas +2.
  - Forgive the debt: dignitas +4, clients +4.
- **Lend openly at the legal 12%:** 1.36 times back, safely; clients +2.
- **Refuse.**

Tests: tests/usura.test.ts.

## Round 162: the street war (Rivals, Month loop)
In the Republic, a senator of 28 or more may find that his rival's house has hired a gang leader, a named man of the Subura (0.5% a month, once in a life). This is modelled on Clodius against Milo. Every three months his men come again: they stone your litter, set fires against your house, beat your clients, or hold the temple steps on voting day. You choose one of four:
- **Hire gladiators from Capua:** −8,000, your men +1.
- **Buy off his captains:** −5,000, his men −1.
- **Charge him with violence:** an oratory check against a bribed jury. If you win, he is condemned and the war ends (dignitas +6). If not, his men +1.
- **Keep your head down:** popularity −3 and stress +4 if he is stronger.

His patron adds a man every second round. After four rounds you meet him on the Via Appia near Bovillae:
- **If your men are as strong as his,** you can let them finish him. You then stand trial for violence, prosecuted by his patron, and popularity −4.
- **If he is stronger,** you fight your way through (a martial check, or health −30).
- **Or hold your men back:** dignitas −2.

**A fix found while building this:** five older events (in imperial.ts and rivalCands.ts) drew a random line inside their text. That advanced the RNG every time the window redrew, so the line could change. They now choose a line from the month instead.

Tests: tests/streetWar.test.ts.

## Round 163: the young man who calls you father (Great man, Endgame)
When a great man (dignitas 300+) dies and leaves a son of 18 to 22, the son may come to a senator of 45 or more with dignitas 200, call him father, and ask for his name. This is modelled on Octavian and Cicero in 44 BC. You choose one of three:
- **Lend him your name and mean it:** influence −5, his opinion +25.
- **Use him and drop him after:** influence +6, and an intrigue check on whether he hears your "praise him, honour him, lift him up" joke (his opinion −30 if he does).
- **Refuse:** dignitas +2, his opinion −10.

Five or more years later he is the first man in Rome:
- **If you backed him or used him,** he asks you to dinner. The chance he protects you depends on what you chose and on his opinion of you. If he does: dignitas +8, influence +5, and it goes in your house history. If not, his friends charge you with treason. Or you can sail to your villa and wait out the lists: influence −6, dignitas −4.
- **If you refused him,** he simply passes you over: influence −3.

Tests: tests/youngHeir.test.ts.

## Round 164: made to defend your enemy (Courts, Rivals)
If you owe a great man (an open gratia bond) and there is a senator who hates you (opinion −30 or worse) outside his house, the creditor may ask you to defend your enemy (1% a month, at most once in eight years). This is modelled on Cicero defending Vatinius and Gabinius. You choose one of three:
- **Defend him well:** an oratory check, and dignitas −3 either way. If he is acquitted, your debt is discharged (the bond lapses without a breach), his opinion +30 and the creditor's +10.
- **Lose on purpose:** he is exiled, and there is a 40% chance the creditor sees it and the bond breaks in bad faith.
- **Refuse:** the bond breaks in bad faith; dignitas +3.

The scene is self-contained, because the trial engine has no third-party defence role. Tests: tests/defendEnemy.test.ts.

## Round 165: the masks of the ancestors (Family, Great man, Endgame)
Your first curule office brings the wax-modeller, and you choose the label (titulus) under your mask:
- **Plain:** dignitas +1.
- **A forged descent from a king of Alba Longa:** −5,000, dignitas +6. Each month after, an enemy (`enemyOf`) has a 0.4% chance of exposing it in the Senate. You can answer from the annals (a learning check: dignitas +2, or −8) or quietly repaint the label (dignitas −4).
- **For a new man, Marius's boast "My scars are my ancestors":** popularity +4, Optimates −2.

Under a Caesar, a house with masks may hold a grand funeral where the mask of an ancestor who died fighting the first Caesar must be carried or left out, as at Junia's funeral in AD 22:
- **Carry it:** popularity +3, dignitas +3, Caesar's opinion −15.
- **Leave it:** Caesar's opinion +3, popularity +1, because everyone sees which mask is missing.

Tests: tests/imagines.test.ts.

## Round 166: a frequency probe, and two scenes that never fired
A temporary probe counted how often the new scenes fire, across 6 careerist bot games of 60 years each. Two were broken:
- **Promises never came due.** You take office the January after your election, so between the vote and January a winner had no office record, and his promises lapsed as if he had lost. The check now also reads `electedNext`, the list of men elected for next year.
- **The hostile colleague never appeared.** A fellow consul rarely had opinion below −10. He may now also be a man of the other party whose opinion of you is below 10.

Dreams came about six times a game, so the rate drops from 4% to 3%.

After the fixes the probe found, across the 6 games:

| Scene | Count |
|---|---|
| Colleague starts | 9 |
| Promises due | 4 |
| Dreams | 25 |
| House auctions | 6 |
| Poets | 5 |
| Loans | 8 |
| Young heirs | 5 |
| Street wars | 1 |
| Defending an enemy | 2 |
| Masks | 6 |

The bots always share the credit with the colleague, so his sky-watching never shows in their games.

## Round 167: The divinatio (Courts)
Provincials sometimes come to you to prosecute their former governor: a former praetor or consul who is no friend of yours. His friend offers to bring the charge himself, meaning to lose it, and the jurors must hear you both and choose the accuser.
- **Claim the prosecution:** an oratory check. If you win, an extortion trial is set with strength 70. If you lose, his friend prosecutes and he goes free. Either way the governor turns against you.
- **Speak for the provincials:** clients +4.
- **Send them away.**

## Round 168: The friend outgrown (Great man)
Once you have been praetor, a friend from your youth (opinion 40 or more, far below you in rank) may appear in your morning queue.
- **Bring him in first:** his opinion +15, but dignitas −2 and clients −3.
- **Leave him in the second admission:** his opinion −20, and a 35% chance he goes over to your enemies.
- **Dine with him alone:** −300.
Fame can now cost you a friend.

## Round 169: A son at Athens (Month loop)
Sending a son to Athens at his coming of age now starts a thread. Three letters arrive five months apart:
- **His tutor's praise:** send money for books, or write that you are proud.
- **His debts:** pay all, pay half, or pay nothing.
- **Drinking with Gorgias:** dismiss Gorgias, recall him home, or let him be young (50% he reforms).
He then comes home with a little more learning.

## Round 170: The farmer's hands (Elections)
On the canvass you take a countryman's hand, hard as horn (Scipio Nasica's joke, which cost him the aedileship).
- **Praise it:** +2 votes.
- **Joke:** whether it lands depends on your intrigue. If it does, +2 votes and popularity +2; if not, −4 votes.
- **Move on:** nothing gained or lost.
The result shows as its own line in the election breakdown.

## Round 171: The Asian rebate (Money)
Once per career, the Asian tax companies ask the Senate to cancel a third of their contract (61 BC: Crassus for it, Cato against).
- **Speak for it:** Populares +4, Optimates −4, and a gift of 2,000.
- **Oppose it:** Optimates +4, Populares −2, and a 30% chance of clients −5.
- **Buy their shares while they are cheap:** −5,000. A year later, a 50% chance they pay 12,000.

## Review 13 fixes (Round 172)
- **Succession:** a new head of house no longer inherits his father's threads (the son at Athens, a gang war, a young heir, pledges), and he gets his own mask scene. A son at Athens who becomes the player stops getting letters.
- **Street war:**
  - "Answer force with force" now costs 8,000 for one more man; before it was free and did nothing.
  - The hints now state dignitas −2 when a charge fails and popularity −4 after Bovillae.
  - The gang war can't start before 70 BC.
- **Divinatio:** only after 149 BC, when the extortion court was founded. The governor must have held office in the last 1–6 years, and every opinion change appears in the text.
- **Young heir:**
  - The reckoning comes only if he has really risen (dignitas 150, or a praetorship or consulship). A boy who never rises fades out after 15 years.
  - There are no proscription lists before 82 BC and no treason charge before 103 BC.
  - The text names the heir as the accuser, matching the code. The odds are shown, and opinion changes appear in the text.
- **Athens:** each kind of letter comes once. Dismissing Gorgias now also gives learning +1. Books and paying half are blocked if you can't afford them.
- **Masks:** the forgery hint now gives the odds of exposure and the stakes.
- **Defending your enemy:** the great man must have dignitas of at least 150. Throwing the case now costs dignitas −3, and the opinion changes appear in the text.
- **The 48% loan:** the hint gives the odds of at least one default in three years (about 72%), and the conditions for prosecution.
- **The friend outgrown:** opinion changes now appear in the text.

Sim after Rounds 166–171 (SIM EXIT 0):

| Persona | Quaestor | Praetor | Consul |
|---|---|---|---|
| Careerist | 100% | 83% | 79% |
| Demagogue | 100% | 79% | 83% |
| Warlord | 96% | 42% | 42% |

## Round 173: Papirius Praetextatus (Childhood)
A ward of 9 to 14 whose guardian is a senator is taken into the Senate and sworn to secrecy, and at dinner his mother wants to know.
- **Keep the secret:** guardian's opinion +10, dignitas +2.
- **Invent the debate on two wives:** an intrigue check. If it works, the matrons storm the Curia and the Senate laughs (dignitas +5, intrigue +1).
- **Tell her:** guardian's opinion −15.

## Round 174: The credit crisis of AD 33 (Money)
Under the emperors, in AD 33–34, a rich senator learns that the old law on lending has been revived.
- **Buy land:** −15% of your cash.
- **Call in your loans:** you get back 80% of what is owed; each debtor's opinion −10.
- **Borrow from Caesar's bank:** interest-free for three years, pledged on your land; Caesar's opinion +5.
- **Wait:** a 40% chance an informer names you, and you pay a 20% fine.

## Round 175: Market day (Month loop)
Every four months, if you are in Rome and grown, market day brings an errand to your door. The four kinds come in turn: a petition from country clients, a rumour for sale, a dealer's bronze, news from your farms. Each has two small choices (clients +1; influence +1 for 100; dignitas +1 for 400; stress −3). It is a regular beat in the month, not a random draw, and it runs after the story scenes so it never crowds them out.

## Round 176: The stone theatre (Great man)
A former consul of 40 or more with 500,000 in Rome, under the Republic, may be offered a theatre of stone, once per career.
- **Hide it behind a temple of Venus Victrix:** 600,000. Dignitas +20, popularity +8, pietas +2, Optimates −3, and a work in your name.
- **Build it plainly:** 500,000, with a 40% chance the Senate has it torn down (dignitas −5).
- **Decline:** Optimates +2.

## Round 177: Your slaves to the question (Courts)
On the eve of a criminal trial in which you are the defendant, the prosecution may demand your slaves for questioning under torture.
- **Free them first, as Milo did:** −3,000. Your chance +4%, dignitas −2.
- **Hand them over:** 65% they say nothing against you (+6%); 35% one breaks (−10%).
- **Refuse:** −5%.

The boards test now picks the first open option, as the bots do. It had always picked option 0, which market day blocks unless the errand is a petition.

Sim after Rounds 172–177 (SIM EXIT 0):

| Persona | Quaestor | Praetor | Consul |
|---|---|---|---|
| Careerist | 100% | 75% | 71% |
| Demagogue | 100% | 88% | 88% |
| Warlord | 96% | 46% | 38% |

## Round 178: The morning escort (Elections)
Two to four months before the vote, Rome counts the crowd that walks you down to the Forum (Quintus Cicero's handbook on canvassing). It does not come once the Senate holds the elections, from AD 14.
- **Call out every client:** 10 denarii each, and +1 vote for every 25 clients, up to +4. Fewer than 25 clients reads as a losing campaign (−2).
- **Borrow your friends' clients:** influence −3, +2 votes.
- **Hire a crowd:** −2,000. 70% of the time +3 votes; 30% the hire is spotted (−3 votes).

## Round 179: The evocatio (Religion and War)
Once in each siege, when the works are a quarter to four-fifths done, your priests offer the old formula that called the gods out of Veii and Carthage.
- **Speak it:** −5,000 for the vowed temple. Siege +15, pietas +3, loyalty +5.
- **A Christian general prays with his soldiers instead:** loyalty +5.
- **Leave their gods alone.**

## Round 180: The old man's last case (Endgame)
A former praetor or consul of 70 or more is asked by provincials to accuse a man nobody else will touch (Cato the Elder against Galba).
- **Take the case:** your oratory, less your years, decides it. If he is condemned, dignitas +10 and popularity +4; if acquitted, dignitas +3. Either way health −5.
- **Send a younger man your letter and notes:** clients +3.
- **Decline.**

## Review 14 fixes (Round 181)
- **Market day:**
  - It now runs after the story scenes, and waits a month if one came. Before, it ran first and crowded them out every four months.
  - Each kind of errand has four texts. A bug had shown the same single text for each kind every time.
  - Bronzes give dignitas only for the first three.
- **The theatre:**
  - It is offered only between 151 BC, when the censors' theatre was torn down, and 55 BC, when Pompey's stood.
  - The temple disguise now carries a 10% chance that the seats are torn down anyway.
- **The credit crisis:**
  - Buying land now adds farms: up to four, a third of your cash's worth, plus 15% overpaid.
  - Caesar's interest-free loan is collected on the day, from cash and then from pledged land. The ordinary creditor options (pay in votes, roll over at interest) no longer apply to it.
- **The escort:**
  - "All your clients" is blocked with fewer than 25 clients, or without money to feed them.
  - A new last option, walking down with a few friends, costs −1 vote.
- **The last case:** the accused must be a former praetor or consul, and never Caesar.
- **Papirius:** it needs a living mother. It can now also happen under the emperors (Augustus revived the custom). The hint shows the guardian's opinion +5.
- **Slaves to the question:** under the Republic, the law forbade torturing a slave against his master, so the prosecutor dares you, before the jury, to offer them. Under the emperors, they are sold to the treasury to get round the law.

Sim after Rounds 178–180 (SIM EXIT 0):

| Persona | Quaestor | Praetor | Consul |
|---|---|---|---|
| Careerist | 100% | 83% | 71% |
| Demagogue | 100% | 67% | 83% |
| Warlord | 96% | 46% | 50% |

## Round 182: The Compitalia (Month loop)
Every January, if you are in Rome and grown, your street's crossroads club asks the great house to help with the feast of the Lares.
- **Pay for the games:** −300, popularity +1, clients +1.
- **During a street war, take the club under your wing:** −1,000, clients +3, and the gang leader's men −1. The clubs were his recruiting halls.
- **Send wine.**
Between 64 and 58 BC the text notes the Senate's ban on the clubs; under the emperors it has the Lares of Augustus.

## Round 183: The Troy Game fall (Childhood)
A boy who falls in the Troy Game now has a 40% chance that Caesar comes down and puts a gold torque round his neck, as Augustus did for Nonius Asprenas: dignitas +5, popularity +3, Caesar's opinion +15, and a line in the house history. The fall costs health −15.

## Round 184: The sea loan (Money)
Every ten years or so, your freedman at Puteoli offers you a sea loan.
- **A share in Cato's company of fifty ships:** stake 5,000; in six months 8,000 back, with a 10% chance of loss.
- **One ship at the higher rate:** stake 5,000; 12,000 back, with a 35% chance of loss.
Three months in, news of a storm arrives: hold on, or sell to a Greek banker for 2,500.

## Round 185: The spolia opima (Great man)
Once in a life, a general at war under 56 may face the enemy king riding out alone to challenge him.
- **Meet him:** a martial check. If you kill him, loyalty +15 and you may claim the spolia opima. If not, health −30 and loyalty −10.
- **Send a centurion:** loyalty +3.
- **Ignore him:** loyalty −3.
Under the Republic, claiming the honour gives dignitas +25, popularity +8 and a line in the house history. Under a Caesar, it is refused, as Octavian refused Crassus: insist (Caesar's opinion −30, dignitas +6), or yield (Caesar's opinion +10, dignitas +3).

Round 185 housekeeping:
- **Historical figures excluded:** the divinatio's governor and the old man's last case now leave out famous historical men. Prosecuting Sulla for extortion while he is dictator made no sense.
- **Beats test:** one seed of the 91–79 BC test took an alternate-history path (the emergent civil war made Sulla dictator for life early). The test now uses seeds that follow history.

Sim after Rounds 181–185 (SIM EXIT 0):

| Persona | Quaestor | Praetor | Consul |
|---|---|---|---|
| Careerist | 100% | 83% | 75% |
| Demagogue | 96% | 75% | 79% |
| Warlord | 92% | 42% | 46% |

## Round 186: At the ballot baskets (Elections)
Half the time when you face a named rival, polling day gains a second beat: the count. It happens only once written ballots exist (from 139 BC), and not after AD 14. Your guard at the baskets finds one stuffed for your rival.
- **Challenge it before the consul:** an oratory check. If it succeeds, your rival's support −4 and he is marked a briber; if not, dignitas −2.
- **Have your own guards even the score:** support +3, with a 30% chance it is seen (dignitas −8, bribery exposure +10).
- **Let it go.**
Also fixed: "Withdraw with grace" on polling day was hidden but not blocked, so bots could still pick it.

## Round 187: Notices on the walls (Elections)
Painted endorsements during a canvass, as at Pompeii.
- **Sign-painters:** hire them for the whole city (−500, +2 votes), have your clients paint (+1 vote, clients −1), or leave it.
- **A rival's mock endorsement:** "All the late drinkers ask you to elect…". Laugh it off (a wit check: +1 vote, or −3 if it fails), or whitewash it (−100, −1 vote).
Each result shows as its own line in the election breakdown. A new test also checks that every option that can be hidden can be blocked; all events pass.

## Round 188: A rival's letters (Rivals)
Every twelve years or so, a rival's dismissed secretary offers you copies of his master's letters for 3,000.
- **Read them in the Senate:** the rival's dignitas −30, his house −15, his opinion −40; your dignitas −3.
- **Let him know you hold them:** his opinion +20 (careful of you), but his house −10.
- **Return them unread:** his opinion +30, dignitas +4.
- **Send the man away.**

Crash found by the sim: if your candidacy lapsed while the morning escort scene was waiting, choosing an option crashed. The scene now checks that the candidacy is still alive, and the vote helpers in the escort, walls and hands scenes tolerate a lapsed candidacy.

Sim after Rounds 186–188 (SIM EXIT 0):

| Persona | Quaestor | Praetor | Consul |
|---|---|---|---|
| Careerist | 100% | 83% | 79% |
| Demagogue | 100% | 88% | 88% |
| Warlord | 92% | 54% | 54% |

Round 189 (safety):
- **New test:** any event whose options or text insist on a candidacy, command, trial or campaign must check for it in `valid`.
- **Audit:** "Governor of…" read the command in its text without that check, and now has it.

## Review 15 fixes (after Round 189)
- **Spolia opima:** only a foe with a king rides out, and the text names him. No challenge from slave armies, rebels, Sertorius, the Italian allies or Hannibal.
- **Succession:** the heir starts fresh with the once-a-life scenes (spolia, last case, Papirius, Lemuria, epitaph).
- **Ballot baskets:** a rival's support no longer drops below zero; the challenge says he is now known to be buying votes.
- **Troy Game:** the 40% gold torque is shown in the description, and only a living Princeps gives it.
- **Caesar's loan:** it needs a country estate to pledge.
- **Sea loan:** a voyage meets a storm two times in five. The storm raises the loss odds (fleet 10%→25%, one ship 35%→60%), and the banker offers half the promised return. Holding or selling is now a real choice.
- **Threads:** both the sea loan and Caesar's loan appear, with the months left.
- **Compitalia:** it can come in January or February.

## Round 190: The Latin Festival (Month loop)
Each consul goes up the Alban Mount once in his year. A son aged 14–24 keeps the city as prefect (his dignitas +3, opinion +10).
- **Keep every word:** 15% a flaw is still found.
- **Hurry:** 40% a flaw; influence +2.
- **A Christian consul** can stand silent: 50% a flaw.
After a flaw:
- **Repeat the rite:** influence −3; a hostile colleague has Rome to himself (his dignitas +8).
- **Declare it good enough:** pietas −4, dignitas −3.

## Round 191: The Lemuria (Childhood)
A boy of 6–13 wakes in May as his father (or guardian) throws black beans to the dead.
- **Shut your eyes and say the words:** pietas +2, stress +2.
- **Look:** 50% something stoops behind him (stress +6, Pious); otherwise only a frightened man (intrigue +1, Cynical).
- **Whisper to the ghost:** only if someone of the house died in the last two years. Stress −4, Brave.

## Round 192: The October Horse (Month loop)
Every four years in October, in Rome, the Subura and the Sacred Way fight for the horse's head. Each side's wine costs 500.
- **Back the Subura:** 50% popularity +4 and the Populares' regard +3; otherwise popularity +1.
- **Back the Sacred Way:** 50% dignitas +2 and the Optimates' regard +3; otherwise dignitas −1.
- **Watch.**

## Round 193: The fasti (Presentation)
The year is named after its consuls ("the consulship of X and Y"), beside the date in the header and in the new-year log. In your own year it reads "your consulship, with Y", logged as good news.

## Round 194: The calendar ahead (Month loop)
The Threads panel lists the fixed dates of the next six months, soonest first: market day, the Compitalia, the October Horse, the Latin Festival, the elections, your trial, ships due and Caesar's loan.

## Round 195: The epitaph (Endgame)
At 62 or older, the stonecutter asks what your tomb should say. The stone costs 2,000.
- **Your offices in order:** dignitas +3.
- **"The best of good men":** dignitas +6 if your dignitas is 300 or more; otherwise popularity −3.
- **The Epicurean shrug:** stress −8.
- **The chi-rho and "in peace":** Christians only; stress −8.
The words are saved to the house history and shown on the end screen.

## Round 196: The annals (Presentation)
At the turn of each year, before the new consuls take office, a line in the annalist's voice sums up what you did under the old ones: elections won or lost, laws carried, battles and cases won, and any big rise or fall in esteem. For example: "The annals for 64 BC: in the consulship of Caesar and Figulus, Cicero carried 2 laws and won a battle." A quiet year leaves no line.

## Round 197: The Robigalia (Money)
In April, roughly every six years, rust appears in the wheat of a man who owns farms. It costs 1,500 per farm, up to 6,000.
- **The rite at the grove of Robigus** (or a priest's blessing, for a Christian): 70% the crop is saved; pietas +1 for the rite.
- **Burn the sick fields:** a certain loss of a third of that.
- **Leave it to the weather:** a 50% chance of the full loss.

## Round 198: Praevaricatio (Courts)
In the month or two before a criminal trial in which you prosecute, the defendant's friend offers a purse (at least 8,000) to argue badly.
- **Refuse and tell the jury:** chance +5%; his opinion −10.
- **Refuse quietly.**
- **Take it:** chance −25%; his opinion +20. 25% it comes out: dignitas −10, popularity −3, bribery exposure +10.

## Round 199: The Great Mother (Great man)
Hannibal scenario, 204 BC. The Senate chooses the best man in Rome to receive the Mother of the Gods at Ostia. The chance rises with dignitas, pietas and the Pious trait, from 10% up to 65%.
- **Chosen:** dignitas +15, pietas +5, and a line in the house history.
- **Passed over:** dignitas −2.
- **Modest refusal:** dignitas +2, Optimates +2.

## Round 200: The cracking tenement (Money)
A man who owns an insula sometimes hears that it is cracking from the ground floor to the top ("even the mice have gone").
- **Rebuild:** −4,000.
- **Prop it with timbers:** −500, with a 15% chance it collapses: the block is lost, popularity −4, dignitas −3.
- **Sell as it stands:** to Crassus between 85 and 54 BC, otherwise to a speculator, for 60% of its price.
- **Do nothing:** a 30% chance it collapses.

## Review 16 fixes (after Round 200)
See docs/SEGMENTS.md for the full list. The choices that changed:
- **Robigalia:** the rite now saves 55%.
- **Sea loan:** after the storm the banker offers 70% of a fleet share's return, or 40% of a single ship's.
- **Praevaricatio:** telling the jury has a 30% chance of being taken as theatre.
- **Latin Festival:** a Christian who sacrifices loses the Christians' regard (−15).
- **Great Mother:** needs the war with Hannibal still on.
- **Calendar:** shows market day on time, the Compitalia from age 20, no October Horse after AD 390, and no loans (they have their own lines).

## Round 201: The surrender of a general (Rivals)
Anchored on Mancinus at Numantia, 137 BC. When a general who is your rival, or who hates you, has lost badly (war progress −40 or worse) and signed a shameful treaty, the Senate looks for a man to move that he be handed over to the enemy. Once per war; Republic senators in Rome.
- **Move the surrender:** his dignitas −40, his house's prestige −15, his opinion −50; the Populares −3; your dignitas +4. It goes into your house history.
- **Propose a fine:** an oratory check. If it passes, his opinion +15 and your dignitas +3; if not, he is handed over anyway.
- **Defend him:** his opinion +30, your dignitas −3, the Populares +2.

## Round 202: The Caristia (Family)
In February, at most every three years, if a kinsman of your house is estranged (opinion below −5).
- **Go to them first with a gift:** −500, their opinion +15.
- **Settle it at the table:** an oratory check. Peace gives +20 and stress −3; a row at dinner gives −10 and stress +4.
- **Leave the couch empty:** their opinion −10.

## Round 203: The free embassy (Senate)
Every ten years or so, a Republic senator asks your vote for a legatio libera, a debt-collecting trip to a province at the state's cost.
- **Vote for it:** his opinion +15; the province's unrest +5.
- **Speak against free embassies:** his opinion −20, dignitas +3.
- **Ask for one yourself:** +6,000, dignitas −2, bribery exposure +5, unrest +8.

## Round 204: The theatre decides (Rivals)
At the games the theatre applauds you and hisses a rival. In 67–60 BC the knights' fourteen rows from the Lex Roscia appear in the text. This needs dignitas of at least 100, and comes at most every six years.
- **Quiet the house:** an oratory check. If it passes, dignitas +4 and his opinion +10; if not, popularity −2.
- **Let them hiss:** popularity +3; his dignitas −5 and opinion −15.
- **Watch the play.**

## Round 205: The ovation (War)
When the Senate rejects your triumph, it can vote the lesser honour instead: you ride in on horseback, crowned with myrtle.
- **Accept it:** dignitas +20, popularity +6.
- **Pay for laurel, as Crassus did:** −10,000. 50% you get it (dignitas +26); otherwise you ride in myrtle anyway (dignitas +14).
- **Refuse it:** dignitas −2, the Optimates +2.

## Round 206: The nurse (Family)
After 40% of your own children's births, you choose who nurses the child.
- **The mother herself:** the child's health +10, the mother's health −5. Hidden if she is dead.
- **A well-spoken Greek nurse:** −1,500; the child's oratory +1.
- **A slave woman of the house:** free; her own child grows up as a foster-brother (the child's intrigue +1).

## Round 207: Calumnia (Courts)
When your criminal prosecution fails on thin evidence (strength under 40), there is a 50% chance the acquitted man charges you with malicious prosecution under the lex Remmia.
- **Defend your oath:** an oratory check. If it passes, dignitas +2; if not, dignitas −15 and popularity −4.
- **Pay him off:** 8% of your cash, at least 5,000.
- **Apologise publicly:** dignitas −6, his opinion +20.

Sims (SIM EXIT 0), quaestor / praetor / consul:

| Persona | After review 15 fixes | After Rounds 190–195 | After Rounds 196–204 |
|---|---|---|---|
| Careerist | 100/71/79 | 100/79/63 | 100/92/67 |
| Demagogue | 100/75/83 | 100/88/79 | 100/79/83 |
| Warlord | 96/42/54 | 100/46/42 | 96/54/46 |

## Round 208: A friend's trust (Family / Money)
Between 169 BC and the end of the Republic, about every fifteen years. Under the Voconian law a dead friend has named you his heir (20,000), trusting you to pass the estate on to his daughter.
- **Hand it all over (Peducaeus):** dignitas +6.
- **Keep half:** +10,000, with a 40% chance it becomes known (dignitas −4).
- **Keep it all (Fadius Gallus):** +20,000, dignitas −10, popularity −3.

## Round 209: The devotio (War / Great man)
Once in a life, when a Republic general's war is at −30 or worse, the pontiff offers the rite of the Decii.
- **Devote a soldier in your place:** war progress +15; the legions' loyalty −10.
- **Devote yourself:** war progress +45. 85% you die riding into the enemy: house prestige +20, a line in the house history, and your heir takes over. 15% you live, a man the gods refused: pietas −15, dignitas +15, and your image is buried.
- **Fight on.**

## Round 210: The next date in the header (Month loop / Presentation)
After the consuls' names, the header shows the next fixed date, for example "next: market day, next month". Hovering over it lists the whole six-month calendar.

## Round 211: Bronze on the Capitol (Rivals)
Every ten years or so, a rival with dignitas of 120 or more has gilded statues of his deed set up on the Capitol, as Bocchus did for Sulla against Marius.
- **Raise a finer one:** −8,000, dignitas +6, his opinion −10.
- **Move its removal:** an oratory check. If it passes, his dignitas −15 and opinion −25; if not, dignitas −3.
- **Pull it down at night:** his dignitas −10 and opinion −40. 40% it is traced to you and his friends riot: popularity −3, dignitas −5, Optimates −3.
- **Let it stand:** his dignitas +10.

## Round 212: Your first speech (Childhood)
At 10–15, if a woman of the house died this year or last, the family puts you up to give her funeral speech from the Rostra, as the eleven-year-old Octavian did for Julia.
- **Learn a rhetor's speech:** −300. An easy oratory check: success gives oratory +1 and dignitas +3; failure gives stress +4.
- **Your own words:** a harder check. Success gives oratory +1 and popularity +3; failure gives stress +2.
- **Let your uncle speak.**

## Round 213: New tablets (Money / Senate)
In 63, 48 or 47 BC, or whenever the plebs' unrest is above 70 (Republic, from 88 BC), a bill is posted to cancel every debt. If it passes, all your loans and all your debts are wiped, and the plebs' unrest falls by 15.
- **Speak for it:** 45% it passes; Populares +5, Optimates −5, popularity +4.
- **Speak against it:** 20% it passes anyway; Optimates +5, popularity −3.
- **Call in your loans first:** recover 60% now; each debtor's opinion −10.

## Round 214: Patron of a province (Great man)
A governor who comes home having extorted 20,000 or less has a 40% chance its envoys offer a bronze tablet of patronage.
- **Accept:** clients +10, dignitas +4, a line in the house history. The tie passes to your heirs.
- **Decline:** dignitas +2.
After that, every five years or more, an embassy brings a petition:
- **Raise it in the Senate:** influence −3, clients +5, dignitas +2.
- **Dine them and send them home with a gift:** −2,000.
- **Refuse:** the tie is broken; clients −10.

## Round 215: A club with votes (Elections)
Once per candidacy (Republic), the master of a tribe's electoral club (sodalitas) offers its votes. The result shows in the election breakdown.
- **Pay him:** −5,000, votes +3. Before 55 BC, bribery exposure +5. From 55 BC (Crassus' lex Licinia) it is a crime: 25% it comes out (dignitas −6, exposure +15).
- **Ask for friendship:** influence −2, votes +1.
- **Show him the door:** dignitas +2 once it is a crime.

Sim after Rounds 205–207 (SIM EXIT 0): careerist 100/83/71, demagogue 100/96/92, warlord 100/54/46.

## Round 216: The necessary song (Childhood)
At 7–11, before 60 BC, a schoolboy must recite a Table of the Twelve Tables alone, with the schoolmaster's rod on the bench.
- **Learn it by lamplight:** learning +1, stress +3.
- **Have a slave whisper it:** an intrigue check. Success gives intrigue +1; if caught you are beaten (health −3, stress +5).
- **Take the rod instead:** health −3, martial +1.

## Round 217: Freedom in your will (Endgame)
At 60 or older you decide whom your will frees.
- **Free them all:** clients +12, popularity +3, stress −4, dignitas −2. From 2 BC the lex Fufia Caninia caps it, and the option becomes "as many as the law allows": clients +6, popularity +2, stress −4.
- **Free the few who earned it:** clients +4, stress −2.
- **Leave them all to your heir.**

## Sim after Round 215 (sim215, SIM EXIT 0)
Quaestor/praetor/consul: careerist 100/83/75, demagogue 100/88/83, warlord 92/54/50.

## Sim after Round 224 and the review 18 fixes (sim224, SIM EXIT 0)
Quaestor/praetor/consul: careerist 96/79/83, demagogue 92/71/92, warlord 88/54/54.

## Sim after Round 234 (sim234, SIM EXIT 0)
Quaestor/praetor/consul: careerist 100/79/75, demagogue 100/83/83, warlord 96/46/42.
## Sim after Round 242 (sim242, SIM EXIT 0)
Quaestor/praetor/consul: careerist 100/71/75, demagogue 100/83/88, warlord 92/38/50.
## Sim after Round 248 (sim248, SIM EXIT 0)
Quaestor/praetor/consul: careerist 100/79/71, demagogue 92/67/92, warlord 96/42/38.
## Sim after Round 256 (sim256, SIM EXIT 0)
Quaestor/praetor/consul: careerist 100/67/79, demagogue 100/58/92, warlord 100/63/50.
## Sim after Round 260 (sim260, SIM EXIT 0)
Quaestor/praetor/consul: careerist 100/67/88, demagogue 100/75/88, warlord 96/54/50.
## Sim after Round 266 (sim266, SIM EXIT 0)
Quaestor/praetor/consul: careerist 100/75/96, demagogue 100/67/83, warlord 88/54/46. Consul rates are drifting above the target band as vote lines accumulate (tribe, dynast, following, ius liberorum); tuning is on hold.
## Sim after Round 374 (sim337, SIM EXIT 0)
Quaestor/praetor/consul: careerist 100/75/92, demagogue 100/25/92, merchant 83/42/54, warlord 92/50/63, random 92/71/42. No crashes in 120 games plus 36 background runs.
**Flag for when tuning resumes:** the warlord bot became Princeps in 42% of its games (10 of 24), up from 8–12.5% before R364. Two changes together: the Republic's levy against a marching general is lighter (era.ts `republicLevy`, 30 + 0.85 per point of strength over 110, was 55 + 0.75), and the warlord bot now crosses the Rubicon only at 25% odds or better and drills every month (sim/bots.ts). The careerist, demagogue and merchant bots never became Princeps; the random bot did 4% of the time. The target is "rare and earned": raise the levy partway back (around 42 + 0.8) or lower the odds a march gives, then re-run.

## Sim after Round 387 (b13sim, SIM EXIT 0)
Quaestor/praetor/consul: careerist 100/67/88, demagogue 100/42/88, merchant 92/46/50, warlord 96/46/67, random 96/58/29. No crashes in 120 games plus 36 background runs. The world beyond the frontier (R380–R387: the rules dials on their ordinary settings, the foreign powers, raids, envoys, wars between powers) runs in every game. The warlord bot became Princeps in 38% of its games; left as it is, by the owner's choice.

## Round 44: five blind raters (before the R525 look)

Five fresh agents played the release build of e3c344b in a browser, with no access to the code, each for 25–60 game years.

| Player | Overall | Presentation | One line |
|---|---|---|---|
| Rome history buff | 6.5 | 5.5 | Someone who has read Tacitus wrote every event; then the fasti go off into fiction |
| Narrative RPG fan | 6.5 | 5 | Prose worthy of Plutarch, framed in a spreadsheet |
| Crusader Kings / Europa Universalis veteran | 6.5 | 4.5 | The bones of a Roman CK3 and the face of a 2009 browser game |
| UI and art critic | 6.5 | 5 | A Pentiment-grade script stuck inside a well-ironed admin panel |
| Steam newcomer | 6 | 4.5 | A great historical novel stuck inside a tax-software interface |

History and setting scored 7–9; variety 4–6. Four would buy at $12–15 in Early Access.

**What they all said.** The screens look like a web dashboard (answered by R525); scripted history contradicts the
game's own (Pompey Princeps, then murdered at Pelusium; invented consuls beside real laws; R526, R527); big moments
happen off screen (a tentmate's death as a log line, a death from stress with no warning, Mancinus in the skirmish menu,
a lost war seen only in the log; R528, R529); text claims a birth the player lacks (R530); filler events repeat
(Market Day 12 times, At Table 26 times); a prosecution can be repeated monthly; a focus plays the game for you.

### After R788 (Conquest only; the lives were played again to see that nothing moved by accident)
Quaestor/praetor/consul: careerist 100/96/67, demagogue 100/88/71, merchant 100/71/46, warlord 96/75/42, random 92/33/8; consul at 49.8 on average for the careerist. Nobody became Princeps. No crashes in 120 games plus 36 background runs. Praetors stand above the band and wait for the tuning, which is on hold.

### After R864 (religion: bishops, laws, prophets, converting, and the faults found there)
Quaestor/praetor/consul: careerist 100/96/62 (consul at 45.3), demagogue 96/88/75, merchant 100/58/46, warlord 96/62/54, random 71/33/8. The house died out in careerist 8%, demagogue 17%, warlord 12%, random 17%, merchant none; nobody became Princeps. (This line first gave the houses that died out as Princeps; put right at R870.) No crashes in 156 games. Balance numbers are left as they are, by the owner's choice.

### After R870 (where you are born, and of what people)
Quaestor/praetor/consul: careerist 100/96/62 (consul at 45.3), demagogue 96/88/75, merchant 100/58/46, warlord 96/62/54, random 71/33/8; nobody became Princeps. The same numbers as after R864, as they should be: these bots begin with no birthplace, and such a life plays as before. A second set, 22 lives of 20 years begun in different towns and years, had no crash and met every kind of new scene. No crashes in 156 games.

### After R871 (how the children of the house learn)
Quaestor/praetor/consul: careerist 100/96/54 (consul at 46.3), demagogue 96/92/67, merchant 100/58/42, warlord 92/58/54, random 71/38/4. The house died out in careerist 4%, demagogue 21%, merchant 8%, warlord 4%, random 25%; nobody became Princeps. No crashes in 156 games. One son followed from five to forty: his best skill is about 17 at sixteen and 18 at forty.

### After R872 (roads for the children)
Quaestor/praetor/consul: careerist 100/96/58 (consul at 47.4), demagogue 96/92/67, merchant 100/58/42, warlord 92/58/54, random 79/38/8. The house died out in careerist 12%, demagogue 21%, warlord 17%, random 12%, merchant none; nobody became Princeps. No crashes in 156 games. These bots never open a child's page, so the roads were measured apart: 65 children from 7 to 35, each brought up in five ways. On the road he wants, with a teacher, a master and work, a child has a name of about 37 at eighteen, 65 at twenty-five and 81 at thirty; on another road 15, 30 and 42; best skill about 18 at thirty-five either way, and 13 with nothing done. Work goes well three times in four.

### After R873 (marriage)
Quaestor/praetor/consul: careerist 100/96/58 (consul at 47.4), demagogue 96/92/67, merchant 100/62/42, warlord 92/58/50, random 79/38/8. The house died out in careerist 8%, demagogue 25%, warlord 17%, random 12%, merchant none; nobody became Princeps. No crashes in 156 games. Marriage was measured apart: 56 marriages of up to twenty years, by a kind, an idle and a bad husband (docs/ITERATION.md).

### After R875 (nobody's son)
Quaestor/praetor/consul: the same to the last game as after R874 (careerist 100/96/58, demagogue 100/96/67, merchant 100/62/42, warlord 92/58/50, random 88/46/12), as it should be: 73 ordinary starts, played 14 months each, came out identical to before the change. All 96 orphan starts (era, birth, age and what became of the family) were played for 16 months with the careerist bot, and about 33 of them for some 200 months, without a crash. At seven he has 3 to 43 denarii after 16 months (median 3). At sixteen the median is 1,400, with a wide spread: a few lives end the period in debt, and two in the Nero start had some 37,000, from a share in a colleague's extortion on Vespasian's staff (+64,000 denarii). That bargain is open to every birth and carries a risk of trial; it is not tuned here.

### After R874 (courtship)
Quaestor/praetor/consul: careerist 100/96/58 (consul at 47.4), demagogue 100/96/67, merchant 100/62/42, warlord 92/58/50, random 88/46/12. The house died out in careerist 8%, demagogue 8%, warlord 17%, random 25%, merchant none; one random life became Princeps. No crashes in 156 games. The demagogue and the random bot now court (`court` in `sim/bots.ts`); the others still ask a house outright. Courtship was also measured apart: some 200 courtships at six births, by a man who listens and by one who does not. From the first word to the wedding takes 5 to 8 months, and about 11 for a new man among the great houses, whose odds go from 34% to 47%. A man who listens is thought well of by his wife from the first day (about 75 to 80).

### After R876 (in a general's tent)
Quaestor/praetor/consul: careerist 100/96/58, demagogue 100/96/67, merchant 100/62/42, warlord 92/58/50, all the same as after R875, since those bots never join a staff; 73 ordinary starts, played 14 months each, came out identical too. The random bot does join, and fell from 88/46/12 to 79/42/4 (24 games each, so three consuls became one). In 49 more lives of that bot, of up to 150 months, no stay with a general lasted over 18 months, and all of them ended at home. 29 lives that did join (every era; an orphan of twelve, an orphan of seventeen, an ordinary man of seventeen, doing the best job each month) were played for 60 months without a crash. All reached a tribune's post: at 15 for the boy who went at twelve (after 30 to 38 months), and between 17 and 19 for the others (after 12 to 26 months). No scene of the tent came twice but the general's going home, and no childhood scene came to a boy in the camp.

### After R877 (what is done at each age)
Quaestor/praetor/consul: careerist 100/96/58, demagogue 100/96/67, merchant 100/62/42, warlord 92/58/50, all the same as after R876; the random bot, which does use the new actions, went from 79/42/4 to 75/46/8 (24 games each). About 60 lives that chose the new actions three times in four, begun at seven, twelve, sixteen and fifty-seven over every era, ran without a crash. Things on the list, by age (over the starts, before and after): 7 to 9, 11 to 12 and 11; 10 to 13, 11 and 12; 30 to 40, 60 and 59; 60 to 72, 60 to 62 and 62, and fewer when the son has a part of the house. A young man of seventeen has about 30 on his list, and had 48.

### After R878 (the young ages and the orphan start, played through)
Quaestor/praetor/consul: careerist 100/96/58, demagogue 100/96/67, merchant 100/62/42, warlord 92/58/50, random 75/46/8, all the same as after R877 (24 games each): the changes are to lives that begin as a child, and 12 careerists begun at seven still all reach the consulship.

### After R879 (nine years before Hannibal)
Quaestor/praetor/consul: careerist 100/96/58, demagogue 100/96/67, merchant 100/62/42, warlord 92/58/50, random 75/46/8, all the same as after R878 (24 games each). Those games begin in other ages, so twelve careers of seventy years from 218 BC were run on the old version and the new: the same offices, battles and money in every one. The new start was read month by month in six lives from 227 BC (three households, three orphans), to between 218 and 210 BC, without a crash; each of the eight dated days came once.

## After R880 and R881 (battles a new player can win; the front rank)

156 games, the same as after R879: careerist 100/96/58 (quaestor/praetor/consul, %), demagogue 100/96/67, merchant 100/62/42, warlord 92/58/50, random 75/46/8. The bots settle their battles by the dice, so what changed for a hand-fought battle does not show here; `tests/r880.test.ts` has that.

## Can a man be overpowered? (R882)

Asked by the user: by the cheats, and by good skills when young and the right ones developed. Six boys each, played from seven; the figures are the average at sixteen.

| His boyhood | Oratory | Martial | Intrigue | Stewardship | Learning |
|---|---|---|---|---|---|
| every month wasted | 8 | 8 | 6 | 6 | 6 |
| used, for a soldier | 20 | 18 | 22 | 7 | 14 |
| used, for a speaker | 20 | 19 | 20 | 7 | 13 |

Skills stop at 25 and traits go on top. In twelve lives begun at seven and played to forty or later nobody lost an election, and a trained general's battles stand at 90 to 95%. With the cheats every skill is 25 at once. What skill alone does not do is set aside the lawful ages (the doors in `engine/prodigy.ts` can), or carry a new man to the consulship without money or friends: one of four cheated lives, a new man's, lost four consular elections with a full purse that he never opened. `tests/r882.test.ts`.
