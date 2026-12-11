# First Citizen: Game Design Research Report

Research date: December 2026. Sources: Steam store pages and user reviews, Steam Community guides, itch.io pages and devlogs, the Citizen of Rome modding reference, ModDB and press previews, Bret Devereaux's ACOUP analysis of Imperator, and standard historical scholarship on Roman institutions. Statements marked *(knowledge)* come from general design knowledge of well-known games and were not re-verified this session.

---

## 1. Per-game breakdown

### 1.1 Citizen of Rome: Dynasty Ascendant (primary reference)

**What it is.** A single-player family and dynasty life sim set in the Republic, made by a solo developer. It runs on web technology (mods are JavaScript in a browser-like runtime) and ships on Windows, macOS, Linux, Android and iOS. It is offline, with no ads and no in-app purchases. It is open-ended: there is no win and no game over. The store page itself admits that "you'll almost certainly end up growing wealthy and reach the Senatorial class at some point." On Steam it is "Very Positive", about 80% of roughly 237 reviews.

**Core loop and time.** The player presses "Continue" to advance one month. Each month the game applies revenue minus expenses and runs monthly and yearly event checks. Some per-character checks are "chunked" (run every few months) for performance. The ironclad rule is that if a month ends with negative cash, the game forces property sales and applies a large health and fertility penalty. A poll tax lands at year end.

**Characters.** There are four skills: Intelligence, Stewardship, Eloquence and Combat. About 90 traits fall into these groups:
- Genetic or physical: strong, beautiful, dwarf, blind, and similar.
- Personality: greedy, ambitious, paranoid, content, and similar.
- Mental and health: stress, depression, illness.
- Education: literate, educated, orator types, philosopher.
- Honours: corona civica, corona muralis, triumphalis, senator, former magistrate, novus homo.
- Legal: deserter, barred from the Senate.

Flags control whether a character can hold imperium, which gates elections, war and ludi. Status effects are multiplicative. For example, Depression gives revenue x0.98, health x0.4 and fertility x0.45.

**Houses, households and family.**
- A *dynasty* has a nomen, a cognomen, prestige, and a heritage (plebeian, freedman, patrician or novus homo).
- A *household* is the economic unit, led by the paterfamilias. You designate an heir, and female heirs exist since v1.5.
- On death, wealth is split among heirs. This is the single most complained-about mechanic: reviewers report losing 60 to 90% per succession.
- Marriage uses small, medium or lavish weddings, with cost and prestige trade-offs.
- A "matrilineal match" option keeps a daughter in the house, with the son-in-law marrying in. Its fee scales with wealth.
- The spouse's family connections change revenue.
- Children go through ludus litterarius (ages 4 to 9), then grammaticus or an apprenticeship (finished at about 12), then rhetoric (deliberative or judicial) or Greek philosophy.
- Coming of age is marked by the Liberalia at 15. The marriage age is 12 for girls and 14 for boys. Unmarried sons are fined from 18.

**Stewardship capacity (the "house" constraint).** Property owned is capped by household stewardship:
- Paterfamilias: 100%
- Wife: 50%
- Children and their spouses: 25%
- Others: 12.5%
- Idle "free householders": +15%

Exceeding the cap triggers a disaster that wipes out property. Deaths and depression can push you over the cap without warning. This is an elegant idea: it ties the economy to family size and health.

**Economy and properties.** Properties range from animals (about 26 to 40 denarii, each yielding about 0.2 to 0.3 per month) through farmland (250), vineyards (360), insulae (4,500 for 29 per month) and seafaring trade ships (7,500 for 56 per month) to latifundia (an olive latifundium costs 21,000 for 151 per month). Returns sit around 0.6 to 0.75% per month. An "Economies of Scale" modifier rewards stacking one property type. Costs scale automatically with class (`calculateScaleByClassFactor`), and there is a maximum cash holding.

**Social ranks.** The family starts at Class V and climbs the census classes to the Equites, then to the Senatorial class. Higher classes pay more tax and household cost but get better schools, more stewardship and access to offices. Joining the Senatorial class *force-sells insulae and trade ships*, a nod to the Lex Claudia of 218 BC. Senators then earn from land and animals.

**Offices (as implemented in v1.6).**

| Office | Requirement | Term | Reward |
|---|---|---|---|
| Vigintisexviri | Equites+ | 5 yrs | Former Magistrate trait |
| Military Tribune | Equites+, age 19–27, Combat 5 | 10 yrs | Veteran (+5 Combat) |
| Tribune of the Plebs | Senatorial | 1 yr | Small boost |
| Quaestor | Age 30+ | 1 yr | Senator trait |
| Aedile | Age 36+ | 1 yr | Funds ludi; influence scales with spend |
| Praetor | Age 39+ | 1 yr | Then propraetor |
| Consul | About 42+ | 1 yr | Novus Homo trait (big stat boost) |
| Censor, Proconsul, priesthoods | Present in data | n/a | n/a |

Priesthoods in the data are pontifex maximus, augurs, quindecimviri, epulones, flamens and vestals.

**Elections.** An election is a three-stage campaign minigame: Forum (pick the option matching your best stat), a banquet, then games with tickets for key people. Results arrive months later. Outcomes are weighted by influence, prestige, eloquence, intelligence and traits. A community guide says: "don't run unless you have ~100,000 denarii spare."

**UI patterns.**
- The family screen is the hub: a row per member with portrait, stats, a traits strip, and an heir icon.
- A coin icon shows each member's personal income and stewardship contribution on hover.
- The Manage/Property tab shows revenue and projected inheritance, plus an "Enforce Austerity" toggle.
- A class status bar shows regional modifier icons, for example a cattle revenue multiplier.
- The Mercatus (market) has "gut feeling" hover hints.
- Festivals are queued as buttons on the calendar.
- Interaction popups carry a title, image and text, and options with stat deltas. Options can be disabled with a tooltip explaining why.
- Other features: dark mode, screen reader support ("blind friendly"), family trees (added 2025), and moddability.

**Praise.** Multi-generational sagas ("played a family for over 1000 years"). Good for short sessions. Emergent family stories. History trivia. Accessibility. CK2-lite feel.

**Complaints, and why it "gets easy" or runs dry at the top.**
1. **Nothing to buy.** "When you make 30k a month there is nothing you can buy that you would have to save up for." Money is the main score, but the top tier has no sinks.
2. **The goal ends at consul.** "End game content is lacking." There is nothing after the consulship: no provinces to plunder, no triumphs with weight, no factions, no rivals with agency. The Senate class is only "marginally" different.
3. **Too few events.** Players count "only maybe a couple dozen events". Festivals repeat on a fixed calendar ("pop up five times a year").
4. **Elections as pure money and RNG.** One player spent over 200k and still lost. Players asked for elections that are "more predictable."
5. **Swingy dice.** "An hour of work only to have everything fall apart because of a dice roll." Negative traits are sticky.
6. **Military service and prestige feel cosmetic**: they have little visible effect beyond achievements.
7. **UI friction.** No speed control or auto-advance, wasted screen space, a cluttered display of dead relatives.

The structural diagnosis: the game is an *accumulation* sim with a single vertical axis (class and office) and no opposing agents. Once the axis is maxed, wealth compounds and no system pushes back.

### 1.2 Great Houses of Calderia (Fantasy Renaissance house sim)

**Mechanics.**
- You play a noble House in a fictional Mediterranean-Renaissance province of an Empire, aiming to unseat the Viceroy.
- You customise the house's traditions, values, goals and starting lord.
- **Only a limited number of characters are active at a time.** Family members are assigned to fiefdom production or to missions such as ambassador, negotiator or general. Matching skills and interests to tasks is the core of play.
- Characters have personal storylines that branch, and their role in the family can change.
- **Relations exist at two levels**, house-to-house and character-to-character. Some social conflicts have more than two parties.
- **Social "conflicts"**, such as negotiations, trade deals and marriage talks, are real-time resource-management minigames of about 5 minutes. Family members bring abilities, and household staff ("companions") unlocked through fiefdom upgrades come along.
- A botched negotiation can be forced through at a reputation cost.
- Agreements expire and need reaffirming.
- Sending too many or suspicious agents to a rival court can wreck a planned marriage.
- Progress is measured in **Honorary Ranks**, which shape the end-times outcome. At least four win conditions were planned, but early access shipped only conquest.

**Praise.** Customising the house. Social and military checks are "super fun." It has the shape of "the best political grand strategy game."

**Complaints.** Steam reviews are Mixed:
- "No way to improve your standing outside of military confrontation."
- Thin intrigue. "No family feuds, alliances."
- Nobles rarely die and can't refuse or rebel.
- Births are random and ignore age and fertility.
- Marriage preferences don't matter, and there's no way to browse spouses.
- Conflict minigames grow repetitive.
- Sparse tooltips, an abrupt or buggy ending, "one and done", degrading performance, and an "abandoned game with great potential."

**Lesson.** The "few active family members as precious agents" idea is strong. It fails when the political path is not a real alternative to war, and when the non-player houses have no agency.

### 1.3 Imperator: Rome (Paradox, 2019; 2.0 "Marius" update 2020)

**Characters.**
- Four attributes: Martial, Finesse, Charisma, Zeal.
- Traits come in personality, health and status types.
- Further character stats: **Loyalty** (0–100, disloyal below 33), **Power Base** (personal strength from holdings, offices, armies and family prestige), **Popularity**, **Prominence**, **Corruption**, and **Wealth**.
- Character interactions include bribe, grant holding, imprison, arrange marriage, and fabricate or fill offices *(knowledge)*.

**Families.**
- Up to about three Great Families in a country, with a head of family.
- Each family **expects a number of offices**, and every office short of that gives a stacking −5 loyalty.
- Giving a member a job raises loyalty across the whole family. Confiscating property lowers it for the whole family.
- A "Scorned" family gets ticking loyalty loss until its needs are met.
- Family prestige feeds the head's power base.
- A disloyal family head can raise a private army, which disbands if his loyalty goes back above 33.

**Senate, factions and laws.**
- Rome's senate has Optimates, Populares and Traditionalists/Boni.
- Each faction's seat share comes from the senate influence (mostly power base) of its members.
- **Senate approval** is a seat-weighted average. Below 51, senate-gated actions (most diplomacy, all law changes, some character actions) cost **Tyranny**. Below 30, they are blocked.
- Tyranny lowers loyalty and approval, which creates a "do nothing until it cools" trap.
- The **consul** is elected about every 5 years by senate vote. Faction leaders get +50%, their kin +10%, and unaligned characters −40%. Each consul brings an agenda.
- There are 8 national offices plus governors. Holders cannot be dismissed if loyalty is below 33 or stability below 20.
- Laws are toggles within categories, changed with senate approval *(knowledge)*.
- There is a dictatorship path, and a "become a monarchy" path through high power and tyranny *(knowledge)*.

**Civil war.** When disloyal characters (loyalty below 33) together hold power base above a moving threshold, a countdown to civil war starts. When it fires, the country splits with those characters' holdings and armies.

**Reception.**
- The launch was panned as "emptier than earlier Paradox titles." 2.0 added depth, but loyalty is often trivial: "very little danger of… civil war if you don't put them in positions of power."
- Devereaux (ACOUP) criticises the republic model:
  - There is no cursus honorum. Offices are appointed rather than won, and nothing is sequenced.
  - The popular assemblies are absent.
  - The senate wrongly elects leaders and passes laws.
  - Approval is effectively "the senate's approval of the player."
- His prescription: make the player "the People". Run quaestors by lot, then elimination rounds to aedile, praetor and consul. Tie laws to whoever holds the relevant magistracy. Build the senate out of past office-holders.

### 1.4 A Legionary's Life (Alessandro Roberti, 2020)

**Correction.** This is *not* a Choice of Games or Hosted Games title. It is an independent text-heavy RPG on Steam and GOG. Steam rates it "Very Positive" on more than 2,100 English reviews.

**Mechanics.**
- You play one legionary through the Second Punic War, in 11 parts.
- Attributes include strength, coordination, awareness, charisma and intelligence. Skills cover sword, shield, javelin, polearm and others. Starting sword and shield skill is about 29.
- **Every check shows its percentage chance up front.** The design promise is that odds are not stacked against you unless you choose a risky challenge.
- Failure costs **Morale** and/or **Opinions**, which are reputations with superiors, comrades and similar groups.
- Camp phases between battles offer training, dice gambling, equipment purchases and a foraging minigame.
- Combat is turn-based, with stance, attitude, fatigue, reach, confined space and high ground.
- You can rise through the maniple toward centurion and earn decorations modelled on real Roman awards. Alternatively, you can aim simply to survive and go home.
- Permadeath, with meta-points from successful runs buffing future legionaries. Each run shows only part of the content.

**Praise.** Writing and atmosphere. Historical care. Transparent mechanics. Tactical combat.

**Complaints.** RNG feels "way off" on high-percentage rolls. Failure snowballs. Repetitive random encounters. A short run length ("beaten in one day"). The tedious foraging minigame.

**Lesson.** A military career phase works well as a self-contained arc with explicit odds and a "glory vs. survival" choice. Avoid failure spirals, and consider smoothing randomness with tiered outcomes or pseudo-random distribution.

### 1.5 Adjacent games: ideas worth mining

- **Crusader Kings 3** *(knowledge)*:
  - Marriage is the primary diplomacy: alliances, claims, matrilineal marriage.
  - Personality traits drive AI behaviour and **stress** (acting against your traits costs stress, which breaks you at thresholds).
  - **Schemes** are hidden progress meters with secrecy and agents.
  - **Hooks** (weak or strong favours and secrets) act as political currency.
  - **Dynasty renown and legacies** carry progress across generations.
  - The **lifestyle focus** gives a perk tree per life.
  - Opinion is broken down into itemised, decaying modifiers.
  - Weakness: the late game goes flat once the realm is huge, which Paradox counters with struggles and inheritance splits.
- **King of Dragon Pass / Six Ages** *(knowledge)*:
  - A **clan ring** of 7 advisers. Each comments on a decision in character, with a bias, and their competence shows in how good the advice is.
  - Hand-written illustrated events with delayed, unstated consequences.
  - The year is split into seasons, with limited actions per season.
  - Lesson: advisers make choices legible without exposing numbers.
- **Suzerain** *(knowledge)*:
  - Text-driven presidency. The constitutional reform bill passes clause by clause.
  - Each minister and faction has hidden relationships. Reading speeches, dialogue and newspapers is how you infer support.
  - Budget and stat cards persist. Choices form "foreshadowed tradeoffs."
  - Players praise how decisions feel political, not numerical.
- **Democracy 4** *(knowledge)*:
  - Policies are slider nodes, connected by visible weighted links to simulation values (crime, GDP) and voter groups.
  - Effects have **inertia and delay**.
  - Voters belong to several groups at once, and cynicism decays trust.
  - Each turn has a limited political capital budget.
  - Lesson: a transparent cause-and-effect web on hover is a great UI for laws.
- **BitLife** *(knowledge)*:
  - The "Age +1" button is the core loop. The Activities menu is nested lists.
  - A relationship list with per-person bars, random yearly event popups, and ribbons at death summarising your life.
  - A generational "continue as child" option.
  - Criticisms: shallow systems and dominant strategies.
- **Reigns** *(knowledge)*:
  - Binary swipe cards with four meters. Death at 0 or 100 on any meter, which punishes excess as well as neglect.
  - Card previews show which meters a choice will move, but not how much.
  - Lesson: "too much success" as a threat is great for late-game Rome. A man too popular, too rich or too powerful invites prosecution or assassination.
- **Idle and prestige progression** ("Princes of the Universe-like" is read here as idle games with prestige resets) *(knowledge)*:
  - Generational **soft resets** that convert accumulated value into a permanent meta-currency.
  - New layers unlock as old ones automate.
  - For First Citizen, a character's death works as the prestige layer: dynastic renown, ancestor masks (imagines) and family legacies.
- **Roman politics games:**
  - *The Republic of Rome* board game (Avalon Hill, 1990) *(knowledge)*: senators with influence, popularity and military ratings. Persuasion attempts, prosecutions, the Senate as a shared enemy of the external threat. Everyone loses together if Rome falls.
  - *Senatus* (Steam): debates on a 5x5 grid of influence cards that convert neighbours. "Relevance" is the career health bar. There are 7 days between debates to gather allies.
  - *Path of Honors* (Twine): an advocacy or court case system, and ten years of military service before office.
  - *Roma Tenebris* (itch.io): a senator schemes simulator.
  - *Rome: Total War* (2004) *(knowledge)*: Senate missions, a Senate approval rating, and family trees with traits and ancillaries. The Marian reforms trigger. The endgame is turning on the Senate in civil war, with the faction houses competing for popularity.

---

## 2. Best ideas to steal

1. **Stewardship capacity** (Citizen of Rome). Cap wealth management by household members' skill and number, so family size and health become economic. Show the cap and the risk clearly.
2. **Family expects offices** (Imperator). Clans and allies want their share of posts and favours. Neglect causes a stacking loyalty penalty.
3. **"The People" as the electorate** (Devereaux and Imperator). Elections go through simulated comitia centuriata and tributa, with centuries and tribes as blocs you court.
4. **Shown odds, tiered outcomes** (A Legionary's Life). Display the success chance, and use outcome bands (triumph, success, partial, failure, disaster) instead of pass or fail.
5. **Advisers who argue** (King of Dragon Pass). Show 3 to 5 voices on each big decision: wife, freedman secretary, client, ally senator, haruspex. Each has a bias and a competence that shows in their advice.
6. **Reading the room** (Suzerain). In the Senate, factions signal intent through speeches before the division. Infer support from text, then act.
7. **Visible effect web for laws** (Democracy 4). Hover a law to see which groups (equites, urban plebs, Italians, veterans, publicani) and which values (grain price, treasury, unrest) it moves, with lag.
8. **Too much of anything kills** (Reigns). Excess popularity invites charges of aiming at regnum. Excess wealth invites prosecution and envy. Excess military glory triggers an armed response from the Senate.
9. **Limited active agents** (Calderia). Only a handful of family members can act each season, so assigning them is the core puzzle.
10. **Hooks as currency** (CK3). Favours, debts and secrets (beneficia and officia) can be spent to force votes, sponsor candidacies or shut down prosecutions.
11. **Itemised, decaying opinion** (CK3 and Imperator). Every relationship shows why it is what it is.
12. **Generational prestige layer** (idle games). Ancestor imagines, the family cognomen and consular "nobilitas" give permanent bonuses. A novus homo founding a noble line is a real milestone.
13. **Glory vs. safety** (A Legionary's Life). Each military posting lets you seek glory (corona, triumph) or play safe.
14. **Interaction popups with disabled-option tooltips** (Citizen of Rome). Always explain why an option is unavailable.
15. **Clause-by-clause bills** (Suzerain). A law in the comitia is drafted, promulgated (a trinundinum, 24 days), possibly vetoed, then voted.

---

## 3. Pitfalls to avoid, especially late-game emptiness

1. **Single-axis accumulation.** If money and rank only go up and nothing pushes back, the late game is solved (Citizen of Rome). *Fix:* at each rank, add **new opposing pressure** that scales with you: rivals with agency, prosecutions, envy, enemies with long memories, factional backlash, Reigns-style "too much" thresholds.
2. **No sinks at the top.** *Fix:* high-tier expenses that buy power:
   - Aedilician games and public building (basilicas, temples, aqueducts named after you).
   - Clients' dole, legions raised at private expense, election war chests, bribing juries.
   - Dowries for daughters, villas, Greek tutors for heirs.
   - Debts and creditors (Caesar was hugely indebted).
3. **The goal ends at consul.** *Fix:* the consulship should be the midpoint, not the end. After it come:
   - The proconsular province: profit, risk, war, triumph.
   - The censorship and the princeps senatus.
   - Repeat consulships (with a 10-year interval).
   - Faction leadership and the late-Republic arc: dictatorship, civil war, the Principate.
   - The second act: under the Empire, the game becomes court politics (proximity to the princeps, prefectures, governorships), not elections.
4. **A small, repeating event deck.** *Fix:* events keyed by state (office, province, faction, family member traits) with cooldowns, plus chains and named recurring NPCs. Make festivals contextual choices, not fixed popups.
5. **Pure-money elections.** *Fix:* model blocs (centuries, tribes), endorsements, the client vote, weather and omens, rival candidates, and visible polling-like rumours. Spending should have diminishing returns, and ambitus prosecutions are a risk.
6. **Opaque dice and failure spirals** (Citizen of Rome, Legionary). *Fix:* show odds, use outcome bands, give pity or streak protection, and make failure open new paths (exile can become a comeback arc).
7. **Inheritance as a punishing tax.** A 60–90% loss felt arbitrary. *Fix:* make partible inheritance a *choice* (wills, adoption, testamentary favouritism with family resentment as the cost), and show the projection ahead of time.
8. **Cosmetic military and prestige** (Citizen of Rome, Calderia). Every honour should unlock something: speaking order, electoral bonus, clients, a triumph.
9. **Only one path to power** (Calderia: war only). Offer parallel routes: oratory and courts, the military, wealth and the equestrian business route, religion and priesthoods, and marriage alliances.
10. **Passive opponents** (Calderia, Imperator loyalty). Rival gentes must scheme, prosecute and form coalitions against the frontrunner.
11. **Tyranny-style "wait it out" traps** (Imperator). Prefer constraints you can act against.
12. **UI friction.** Add auto-advance with "stop on event", speed control, collapsible dead relatives, and a family tree. Keep an always-visible "why" tooltip.

---

## 4. Historical systems summary: Republic

### 4.1 Cursus honorum (after the Lex Villia annalis of 180 BC, formalised by Sulla in 81 BC)
- **Preconditions.** In the middle Republic, about 10 campaigns or years of military service were expected before office (Polybius). From 81 BC, quaestors automatically entered the Senate.
- **Interval.** A *biennium* of at least 2 years between curule offices. 10 years before the same office could be held again (often ignored late).
- **Candidacy.** *Professio* (declaration) in person in Rome, made within a *trinundinum* (3 market days, about 24 days) before the vote. Candidates wore the *toga candida*.
- **Year.** Magistrates entered office on 1 January from 153 BC. Tribunes entered on 10 December, quaestors on 5 December.

| Office | Min. age (Sullan) | Number | Term | Elected by | Notes |
|---|---|---|---|---|---|
| Military tribune | ~20s | 24 elected (for 4 legions) | 1 yr | Comitia tributa | Early career |
| Quaestor | 30 | 8 → 20 (Sulla) → 40 (Caesar) | 1 yr | Comitia tributa | Finance; provincial quaestor; Senate entry |
| Tribune of the plebs | (after quaestorship, by custom) | 10 | 1 yr | Concilium plebis | Plebeians only; sacrosanct; veto (intercessio); legislate; Sulla curtailed, restored 70 BC |
| Aedile (curule) | ~36 | 2 | 1 yr | Comitia tributa | Games, markets, buildings; optional |
| Aedile (plebeian) | ~36 | 2 | 1 yr | Concilium plebis | As above, plebs only |
| Praetor | 39 | 6 → 8 (Sulla) → 16 (Caesar) | 1 yr | Comitia centuriata | Courts (urbanus, peregrinus, quaestiones); imperium; 6 lictors |
| Consul | 42 (patricians ~2 yrs earlier) | 2 | 1 yr | Comitia centuriata | 12 lictors; preside over Senate and assemblies; command armies |
| Censor | ex-consuls | 2, every 5 yrs | 18 months | Comitia centuriata | Census, *lectio senatus* (expel members), public contracts; held the most prestigious standing |
| Dictator | appointed | 1 | max 6 months | Named by a consul on Senate request | 24 lictors; Master of Horse as deputy; Sulla and Caesar broke the limits |
| Interrex | patrician senators | 1 at a time | 5 days each | Patrician senators | Runs elections if both consuls are gone |
| Promagistrates | after office | as needed | usually 1 yr, often extended | Senate allots provinces (Lex Sempronia 123 BC: chosen before election) | Propraetor and proconsul govern provinces. From 52 BC (Lex Pompeia) a 5-yr gap was required between office and province |

**Senate size:** about 300, then 600 under Sulla, about 900 under Caesar, and back to about 600 under Augustus.
**Status terms:**
- *Nobilis*: a descendant of a consul.
- *Novus homo*: the first of a family to reach the consulship (Cicero, Marius).
- *Curule* offices (curule aedile and above) brought the ivory chair and ancestral masks, the *ius imaginum*.

### 4.2 Priesthoods
These were held for life and combinable with a political career.
- **Pontifices:** 9 (after the Lex Ogulnia, 300 BC), 15 under Sulla, 16 under Caesar. Headed by the pontifex maximus, elected by 17 of the 35 tribes chosen by lot (Lex Domitia, 104 BC).
- **Augurs:** 9, then 15, then 16. They could obstruct assemblies through *obnuntiatio*, announcing bad omens.
- **Others:** quindecimviri sacris faciundis (15), epulones (3, then 7), flamines (15), and 6 Vestal Virgins (30-year service).

Co-optation was replaced by election from 104 BC (later reversed and restored).

### 4.3 Assemblies
- **Comitia centuriata.** 193 centuries, arranged by wealth:
  - 18 of equites
  - 80 of the first class (70 after the c. 241 BC reform, 2 per tribe)
  - 20, 20, 20 and 30 for classes II–V
  - 5 unarmed or proletarii
  
  The richest voted first. A *centuria praerogativa* chosen by lot voted first and was seen as an omen. Voting stopped at 97, a majority, so the poor often never voted. It elected consuls, praetors and censors, declared war, and heard capital appeals. It met on the Campus Martius, outside the pomerium.
- **Comitia tributa.** 35 tribes (4 urban, 31 rural). Elected quaestors, curule aediles and military tribunes, and passed laws. Rural tribes were over-weighted, so rich landowners who travelled to vote mattered.
- **Concilium plebis.** Plebeians only, by tribe. Elected tribunes and plebeian aediles. Its *plebiscita* bound everyone after the Lex Hortensia (287 BC).
- **Procedure.** A *contio* (an informal speech meeting) preceded votes. Bills were promulgated a trinundinum ahead. Voting moved from voice to secret ballot through the leges tabellariae of 139–107 BC. Only about 190 days a year were *dies comitiales*. Bad omens or a tribune's veto could stop proceedings.

### 4.4 Senate procedure
1. **Summons and venue.** Summoned by a consul, praetor or tribune, to a consecrated *templum* (often the Curia Hostilia). Meetings ran from dawn to dusk, with no decree after sunset.
2. **Relatio.** The presiding magistrate puts the business, then asks for opinions.
3. **Sententiae by rank** (*rogatio sententiarum*): the princeps senatus (the most senior patrician ex-censor; in the late Republic the *consules designati* spoke first), then consulars, praetorii, aedilicii, tribunicii, and quaestorii. Junior *pedarii* rarely spoke and just voted. There was no time limit, so filibuster was possible (Cato talked out sessions).
4. **Discessio** (division). Senators physically walk to the side of the senator whose proposal they back.
5. **Senatus consultum.** Advice, not law, though it was normally obeyed. If a tribune vetoed it, the record became a *senatus auctoritas*, with moral weight only.
6. **Senatus consultum ultimum** (from 121 BC). Urges the consuls to "see that the state takes no harm," a de facto emergency licence.
7. **Senate controls:** finance (the aerarium), foreign embassies, provincial allotment, and the extension (prorogation) of commands.

### 4.5 Patronage and clients
- The morning **salutatio**: clients came to the patron's atrium, graded by intimacy (first, second and third admission).
- The **deductio**: a retinue escorting the patron to the Forum. Its size showed power.
- Clients voted, campaigned, applauded and testified. Patrons gave legal defence, loans, food or money (the *sportula*), and introductions.
- Freedmen were automatically clients of their ex-master.
- Communities and provinces had patrons too, often the general who conquered them.
- The Lex Cincia (204 BC) banned fees for legal advocacy, so pay came as gifts and legacies.
- Friendship (*amicitia*) among equals ran on exchanged *beneficia* and *officia*.

### 4.6 Marriage and dowry
- **Ages.** Legal minimum 12 for girls and 14 for boys. Elite women typically first married in their teens. Men married in their late 20s.
- **Forms.**
  - *Cum manu*: the wife passes into the husband's power. Contracted by *confarreatio* (patrician, needed for some priesthoods, near-indissoluble), *coemptio* (symbolic sale), or *usus* (a year's cohabitation, which a wife could break by staying away three nights a year, the *trinoctium*).
  - *Sine manu*: the norm by the late Republic. The wife stays in her father's family, and her property stays separate.
- **Dowry (dos).** Paid by the bride's family, often in instalments (thirds over 3 years). It was a major cost and a key heiress asset. It was returnable on divorce or widowhood through the *actio rei uxoriae*, with the husband keeping 1/6 per child (max 3/6) or 1/6 for the wife's adultery.
- **Divorce.** Easy and frequent among the elite. Marriages were political alliances (Pompey and Julia).
- **Augustan laws** (Lex Julia, 18 BC; Lex Papia Poppaea, AD 9) penalised the unmarried and childless (men 25–60, women 20–50). The *ius trium liberorum* (3 children) gave privileges. Each child let a man stand for office a year early.
- **Adoption.** Adult adoption was common for securing heirs (Scipio Aemilianus; Octavian by will).

### 4.7 Triumphs
- **Who.** A holder of imperium (dictator, consul, praetor or promagistrate) after a just war.
- **Customary requirements** (Valerius Maximus): at least 5,000 enemy killed in one battle, a war ended, and the army brought home.
- **Process.** The general waited outside the pomerium, since crossing it voided his imperium, and requested the honour from the Senate. A tribune or the Senate could refuse. Alternatives were the *ovatio* (a lesser triumph on foot or horseback), or a self-financed triumph on the Alban Mount.
- **Benefits.** Huge prestige, the triumphator's dress, and a permanent claim to *laurel* honours. The cognomen ex virtute (Africanus, Macedonicus). Spoils funded temples and games.
- **Late Republic.** Commanders sometimes had to choose between a triumph and standing for the consulship (Caesar, 60 BC).
- **Under the Principate,** full triumphs were restricted to the imperial family after 19 BC. Others received *ornamenta triumphalia*.

### 4.8 Prosecutions and the quaestiones perpetuae
- **The courts.** Standing jury courts, beginning with *de repetundis* (extortion by governors, Lex Calpurnia, 149 BC). Sulla had about 7–8 courts:
  - repetundae (extortion)
  - maiestas (treason)
  - ambitus (electoral bribery)
  - peculatus (embezzlement)
  - de sicariis et veneficis (murder and poisoning)
  - falsum (forgery)
  - de vi (public violence, added later)
- **Presidents and juries.** Each court was presided over by a praetor or *iudex quaestionis*. Juries were large, about 50–75. They were senators only under Sulla. Under the Lex Aurelia of 70 BC they were split equally among senators, equites and *tribuni aerarii*.
- **Prosecutor.** Any citizen could prosecute. A *divinatio* chose among rival would-be prosecutors (Cicero vs. Caecilius, against Verres in 70 BC). Prosecuting was the classic way for a young man to make his name. A successful prosecutor might gain his victim's rank or tribe, or citizenship.
- **Penalties.** Typically *aquae et ignis interdictio* (exile), or restitution of double or more in repetundae cases.
- **Verdict.** Each juror cast a tablet marked A (absolvo), C (condemno) or NL (non liquet).
- **Immunity.** Serving magistrates could not be prosecuted. This is why governors raced from one office to the next (Caesar).
- **Bribery.** Bribing juries was rampant.

---

## 5. Historical systems summary: transition to the Principate

**Republican-looking institutions persisted** while power concentrated in the *princeps* ("first citizen", the source of this game's title).
- **Augustus's powers.**
  - The "First Settlement" (27 BC) gave him a great provincial command.
  - The second settlement of 23 BC gave him *tribunicia potestas* (the tribune's power, renewed yearly, used to date reigns) and *imperium proconsulare maius*.
  - He became Pontifex Maximus in 12 BC and *Pater Patriae* in 2 BC.
- **Senatorial career under the Principate.** Vigintivirate (26 posts cut to 20), then military tribune (*laticlavius*), then quaestor (age 25, 20 per year), then tribune or aedile, then praetor (age about 30, 10–18 per year), then legionary legate, then consul (age about 32 for nobles, about 37–42 for new men).
- **Suffect consuls.** Consuls stepped down mid-year for suffects, giving 4 to 12 consuls a year by the 2nd century.
- **Elections.** From AD 14 elections went to the Senate, with the emperor's *commendatio* guaranteeing his candidates.
- **Census qualifications:** senators 1,000,000 sesterces (raised in steps from 400k or 800k), equites 400,000.
- **Provinces.**
  - *Public* (senatorial) provinces were governed by proconsuls chosen by lot for 1 year. Asia and Africa went to ex-consuls, the rest to ex-praetors.
  - *Imperial* provinces were held by the emperor and governed by his *legati Augusti pro praetore*: ex-consuls for the big armed provinces, ex-praetors for others. Terms were about 3 years, at his pleasure.
  - Small provinces went to equestrian *praefecti* or *procuratores*.
  - Egypt was governed by an equestrian **Prefect of Egypt**. Senators could not enter Egypt without permission.
- **Prefectures.**
  - Equestrian: **Praetorian Prefect** (usually 2, commanding the Guard of 9 then 12 cohorts, and the most powerful non-imperial post), *praefectus annonae* (grain), and *praefectus vigilum* (watch and fire brigade, 7 cohorts).
  - Senatorial: the **praefectus urbi** (city prefect, urban cohorts).
- **Imperial bureaucracy.** Equestrian procurators (finance) and imperial freedmen running the secretariats: *ab epistulis* (letters), *a rationibus* (accounts), *a libellis* (petitions).
- **Court politics.** Influence came from proximity to the princeps: *amici principis*, the consilium, marriages into the domus Augusta, and adoption into the succession. The risks were *maiestas* trials and informers (*delatores*), which were rewarded with a share of the condemned's estate.

**Game implication.** The Republic-to-Principate transition can serve as the late-game "second act" that fixes the Citizen of Rome cliff. In the Republic you climb by winning votes. After the transition you climb by winning favour, and danger rises with proximity to the throne. The player's own house could become the imperial one.

---

## Sources

- Citizen of Rome Steam page: https://store.steampowered.com/app/1063790
- Citizen of Rome Steam reviews: https://steamcommunity.com/app/1063790/reviews/
- Citizen of Rome itch.io page: https://citizenofrome.itch.io/rome
- Citizen of Rome modding reference: https://rome.rangergo.net/modding-support/
- Steam guide "From Pleb to Praetor" (Errapel): https://steamcommunity.com/sharedfiles/filedetails/?id=1993435956
- Citizen of Rome devlog v1.3.3: https://citizenofrome.itch.io/rome/devlog/128263/v133-release-economies-of-scale
- Great Houses of Calderia Steam page: https://store.steampowered.com/app/1812910
- Great Houses of Calderia Steam reviews: https://steamcommunity.com/app/1812910/reviews/
- Great Houses of Calderia preview (Gfinity): https://www.gfinityesports.com/article/great-houses-of-calderia-preview
- ACOUP, "Teaching Paradox, Imperator, Part IIIa": https://acoup.blog/2024/08/24/collections-teaching-paradox-imperator-part-iiia-de-re-publica/
- Imperator families developer diary: https://forum.paradoxplaza.com/forum/threads/imperator-development-diary-25th-of-february-2019.1155333/
- A Legionary's Life on Steam: https://store.steampowered.com/app/1074450
- A Legionary's Life on GOG: https://www.gog.com/en/game/a_legionarys_life
- Senatus: https://store.steampowered.com/app/4094470/Senatus
- Path of Honors: https://epoiesen.carleton.ca/2018/01/21/path-of-honors
- Roma Tenebris: https://voidrim.itch.io/roma-tenebris
