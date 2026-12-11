# First Citizen — Roadmap

First Citizen is an original Roman political life and dynasty sim. It uses Citizen of Rome's interface and family/rank structure as its main reference point. It also borrows ideas from Imperator: Rome (loyalty, factions, civil war), Great Houses of Calderia (house-versus-house politics), and A Legionary's Life (military career with visible odds).

The goal is the game players wish Citizen of Rome were: **the summit of the cursus honorum is the middle of the game, not the end.**

Research behind these choices is in [`research/game-design-research.md`](research/game-design-research.md) and [`research/tooling-research.md`](research/tooling-research.md).

## Design pillars

1. **Every rank has work.** Each step up opens new verbs, not just bigger numbers: courts, then the Senate, then laws, then provinces and legions, then the censorship, then the Principate.
2. **Decisions with visible odds.** Every risky choice shows its chance of success. Outcomes are graded (triumph, success, mixed, failure), not just pass or fail.
3. **A living Republic.** NPC houses run for office, pass laws, fight wars and hold grudges. Laws change real numbers: grain, unrest, the treasury, stability. Left alone, the Republic decays.
4. **Money always matters.** Rank brings upkeep. Elections, games, buildings, juries, dowries and legions all cost money. Debt has teeth.
5. **Marriages are alliances.** A spouse's house becomes your ally, endorses you, and turns up in your politics.
6. **Dynasty over a single life.** Death hands the game to your heir. Ancestor masks (prestige) accumulate across generations.
7. **Playable everywhere, instantly.** It is a single HTML file with no install, autosaves, and works on phones.

## Phase 0 — Foundations ✅ (v0.1)
- [x] Vite + TypeScript + Preact project, deterministic seeded engine separate from the UI
- [x] GitHub Actions CI (typecheck, tests, balance sim) and a GitHub Pages deploy
- [x] Single-file build in `play/` that is instantly playable from the repo
- [x] Headless bot players (careerist, demagogue, merchant, warlord, random) and a balance simulation

## Phase 1 — The Republic core ✅ (v0.1)
- [x] Character creation: four backgrounds (patrician, plebeian noble, equestrian new man, Subura), traits, difficulty
- [x] Monthly turn with 3 actions; stats, health, stress, money, dignitas, influence, popularity, clients
- [x] Social ranks from Plebeian to First Citizen, shown as a rank ladder
- [x] Cursus honorum with real minimum ages, the biennium, repeat gaps, patrician and plebeian rules
- [x] Annual elections with a transparent strength breakdown, projected field and win chance
- [x] Canvassing, largesse (bribery, with risk), and endorsements from great houses
- [x] 36 historical gentes with simulated NPC careers, marriages, births and deaths; new men fill thin fields
- [x] Senate with three factions, monthly motions, speeches (four rhetorical approaches), lobbying, filibuster, tribune veto, and votes
- [x] 21 laws and 8 senatorial decrees with real effects; the assembly vote; tribunes bypassing the Senate
- [x] Courts: pleading cases, prosecuting senators, standing trial, exile
- [x] Marriage market with dowries and alliances, children, education, heirs, adoption, death and succession
- [x] Properties with a stewardship capacity cap, disasters, repairs and forced sales; bankruptcy
- [x] Provinces, wars, governorships (govern, extort, drill, battle), triumphs
- [x] A Republic that decays (stability model with visible forces), crisis, civil war, crossing the Rubicon, the Principate
- [x] About 50 events with choices, odds and cooldowns

## Phase 2 — Depth in the Senate and offices (in progress)
- [x] **Named senators in debate:** NPC speeches in order of seniority, each moving votes by oratory *(v0.3)*
- [x] **Routine senatorial business:** embassies, temples, censures, colonies, expulsions, peace terms, prorogation and recall of your own command *(v0.3)*
- [~] **Office-specific gameplay for each magistracy** *(v0.3: first pass)*
  - [x] Aedile: Ludi Romani at three budgets, remembered at the polls; care of the city
  - [x] Praetor: edict on debts; extortion trials with bribes offered
  - [x] Consul: set the agenda with decrees; hold a levy
  - [x] Censor: lectio senatus, public contracts, naming the Princeps Senatus
  - [ ] Quaestor: an assignment lottery (treasury, Ostia grain, or a provincial governor)
  - [ ] Consul: assigning provinces (sortitio)
  - [ ] Pontifex Maximus: control of the calendar (intercalation to stretch or shorten terms)
- [ ] **Law drafting:** choose clauses (land amount, colony location, beneficiaries) that change each faction's stance
- [x] **Vote trading:** strike a bargain with a senior senator; he calls in the favour later, and broken promises are remembered *(v0.3)*
- [x] **Senatorial lending:** senators in your debt vote with you *(v0.3)*
- [ ] **Faction leadership:** become leader of the Optimates or Populares and direct the bloc's votes
- [x] **Rivals with agency:** inherited enmities and blood feuds; the nemesis house backs your opponents, undermines your bills, poaches clients, plants spies; reconcile or dig for dirt *(v0.3)*
- [x] **Families that expect honours:** the house expects you to equal your father, with shame before the masks if you are overdue *(v0.3)*

## Phase 3 — War, provinces, and the road to empire
- [ ] Campaign map of the Mediterranean (SVG, AWMC data under ODbL)
- [ ] Multi-turn campaigns: supply, sieges, winter quarters, mutiny
- [ ] Legion roster (named legions, veterans, eagles), plus legates who are your clients and kin
- [ ] Provincial governance minigame: tax farmers, client kings, petitions, and extortion trials when you return
- [ ] Historical-feeling crises generated from world state: slave wars, the Social War, Mithridates, Cimbrian invasions, pirates
- [ ] Deeper civil war: choose sides, defections, proscriptions, clemency, and an option to go into exile

## Phase 4 — The Principate (a second act)
- [x] An imperial court: Praetorian prefect (loyal guard catches plots, resentful one stages coups), the Princeps' opinion as the key resource for subjects, and commendation of consular candidates
- [ ] Court factions (family, freedmen) as separate blocs
- [~] Frontier wars handled in person or by legates (whose fame grows), and provincial tours; imperial provinces as a map layer are still to come
- [x] Succession: groom an heir; a peaceful-succession chance; contested successions (buy the legions, fight a war of succession, or yield); divine honours
- [x] Playing a senator under an NPC emperor: salutatio, dinners, posts at court, suspicion, and conspiracies you can lead or betray; informers and maiestas trials when you rule
- [~] Building programmes (a forum in your name, rebuilding after the great fire); visible changes in the city are still to come
- [ ] Renamed months for great Principes (Quintilis → Iulius style)

## Phase 5 — Life, family and the household
- [ ] Portraits (generated busts) and a family tree view
- [ ] Wife and daughters as active characters: matrons' networks, Vestal careers, female heirs
- [ ] Children's schooling stages (litterator, grammaticus, rhetor), Greek tutors, and coming-of-age choices
- [ ] Freedmen and slaves as managers, plus the household budget
- [ ] Villas and estates that grow, specialise and appear as places
- [ ] Alternative starts: a legionary's path (enlist, centurion, primus pilus, equestrian officer) and a merchant's path

## Phase 6 — Polish and replayability
- [ ] Achievements, a legacy hall of ancestors, and score history across games
- [ ] Scenario starts: 133 BC (Gracchi), 91 BC (Social War), 63 BC (Catiline), 44 BC (Ides of March)
- [ ] Sound (ambient Forum, cornu, crowd), music, accessibility options (font size, high contrast, reduced motion)
- [ ] Save slots in IndexedDB, compressed export codes, cloud save via a file download
- [ ] Mod format for events and laws (JSON), plus localisation
- [ ] A tutorial with advisers (freedman secretary, mother, mentor) who comment on situations

## Quality process

The game is reviewed regularly from five strategy-player points of view, and features are iterated until each persona would rate it 10/10. The bar then rises. The log is in [`PLAYTESTING.md`](PLAYTESTING.md).

| Persona | Cares about |
|---|---|
| **The Min-Maxer** | Transparent numbers, meaningful optimisation, no dominant strategy |
| **The Roleplayer** | Flavour, narrative, historical texture, characters who feel real |
| **The Grand Strategist** | Systems that interact, long arcs, the late game staying interesting |
| **The Casual / Mobile player** | Clarity, quick turns, guidance, no tedium |
| **The Historian** | Plausibility of institutions, names, numbers and outcomes |
