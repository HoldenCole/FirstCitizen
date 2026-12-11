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

## Phase 2 — Depth in the Senate and offices (next)
- [ ] **Named senators in debate:** NPC speeches in order of seniority (consulars first), and quotes from rivals
- [ ] **Office-specific gameplay for each magistracy**
  - Quaestor: an assignment lottery (treasury, Ostia grain, or a provincial governor)
  - Aedile: a planner for the Ludi Romani (chariots, plays, beasts) with a budget versus spectacle choice
  - Praetor: a docket of cases to judge, edicts, and bribes offered by litigants
  - Consul: a yearly agenda, levying legions, and assigning provinces (sortitio)
  - Censor: the census, struck senators (lectio senatus), public contracts, and a moral review of rivals
  - Pontifex Maximus: control of the calendar (intercalation to stretch or shorten terms)
- [ ] **Law drafting:** choose clauses (land amount, colony location, beneficiaries) that change each faction's stance
- [ ] **Vote trading:** promise future support in exchange for votes, with broken promises remembered
- [ ] **Faction leadership:** become leader of the Optimates or Populares and direct the bloc's votes
- [ ] **Rivals with agency:** a nemesis house that runs against you, prosecutes you and smears you
- [ ] **Families that expect honours:** houses denied offices turn hostile

## Phase 3 — War, provinces, and the road to empire
- [ ] Campaign map of the Mediterranean (SVG, AWMC data under ODbL)
- [ ] Multi-turn campaigns: supply, sieges, winter quarters, mutiny
- [ ] Legion roster (named legions, veterans, eagles), plus legates who are your clients and kin
- [ ] Provincial governance minigame: tax farmers, client kings, petitions, and extortion trials when you return
- [ ] Historical-feeling crises generated from world state: slave wars, the Social War, Mithridates, Cimbrian invasions, pirates
- [ ] Deeper civil war: choose sides, defections, proscriptions, clemency, and an option to go into exile

## Phase 4 — The Principate (a second act)
- [ ] An imperial court with factions (family, freedmen, Praetorian prefect, senators) and favour as the key resource
- [ ] Imperial provinces and legates, plus the Praetorian Guard
- [ ] Succession crises, adoption politics, and the imperial cult
- [ ] Playing a senator under an NPC emperor: court favour, informers (delatores), maiestas trials, and conspiracies
- [ ] Building programmes in Rome (fora, baths, aqueducts) with visible changes in the city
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
