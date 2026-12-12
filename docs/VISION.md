# Vision and audit: Citizen of Rome's play, Imperator's feel

**The goal:** the game plays like Citizen of Rome: one life, a few clear choices each month, the odds always shown. It *feels* like Imperator: Rome: a living state with institutions, wars, gods and rivals that move without you. A Roman history enthusiast should open it and feel they are living in the period. That means doing the things Romans actually did, with the institutions, rituals and dilemmas of their time, and getting excited about what they can try next.

This document records the analysis behind the roadmap. It is revisited after each section is finished. The section list is in [`ROADMAP.md`](ROADMAP.md) (Phase 10 onward).

## What the references teach

| Source | What to take | What to leave |
|---|---|---|
| **Citizen of Rome** | A monthly action budget; one life with an heir; the cursus honorum as the spine; short, readable events | Running out of things to do at the top; numbers you can't see |
| **Imperator: Rome** | The state as a living system (stability, loyalty, factions); deities, omens, apotheosis; holy sites; characters with loyalty and offices; civil wars that grow out of disloyal generals | Map painting; pop micromanagement |
| **A Legionary's Life** | Wars as stories; campaign seasons; comrades by name | Long, deadly multi-round fights (see `LEGIONARY.md`) |
| **Aut Caesar aut Nihil (Mount & Blade: Warband mod, set under Nero)** | **Salaried offices instead of fiefs** (governor, legate of a legion, auxiliary prefect); **senatorial vs imperial provinces** (one-year Senate appointees vs the emperor's men, who serve at his pleasure); command that grows with rank (tribune → prefect → legate); old magistracies as honorary titles in the Empire; **piety that decays and costs wealth**; a law that toggles toleration or persecution of Christians, trading stability against relations; civil-war factions (68–69) reabsorbed afterwards | Real-time battles; bandit patrols |
| **History** | Priesthoods as political offices (augurs could stall assemblies by "watching the skies"; Caesar won the pontificate in 63 BC); prodigies expiated by Senate decree; the Sibylline Books; mystery cults (Bacchus suppressed in 186 BC, Isis, Cybele, Mithras with seven grades); the imperial cult and deified emperors; Christianity from Pliny's letters to Trajan through Decius' certificates (250), Diocletian (303) and Constantine (312–313) | |

## Audit: strong and weak areas (scores out of 10 for "a history enthusiast feels they are there")

| Area | Score | Strengths | Weaknesses |
|---|---|---|---|
| **Senate, laws and elections** | 8 | Seats, debates, clauses, whipping blocs, elections scored transparently, tribunes and vetoes, 20 real laws | Laws are generic until the late Republic; no named historical bills per era; the Senate of the Principate behaves like the Republic's |
| **Republican offices** | **8** (was 7) | Every magistracy has duties, decisions and lots (provinces, courts); censors, Princeps Senatus; the dictator, master of the horse and interrex (Phase 12) | the aedile's games are thin |
| **Provinces and command** | 7 | Governorship with assizes, extortion, works, campaigns, sieges, triumphs | Command is one level (you are the governor); no legate or prefect posts under someone else; no senatorial/imperial split in practice |
| **War as story** | 8 | 12 historical wars in chapters; NPC generals; you in the ranks | Few wars per era after 63 BC; civil wars are not told in chapters |
| **Soldier's path** | 8 | Clean ladder, seasons, posts, offers, decorations, non-citizen starts | Stops at primus pilus; the equestrian officer career (tres militiae) isn't playable |
| **Start dates and starts** | **8** (was 7) | Five eras, rags to riches, the heir of a great house | Historical figures added in Phase 12; the AD 98 start plays like the Republic after the opening |
| **The Principate** | **7** (was 5) | Succession, prefect, court suspicion, conspiracies | Phase 11 added: two ladders of salaried posts by appointment (senatorial: broad-stripe tribune, curator of roads, legate of a legion, curator of waters, prefect of the City; equestrian: the three officer posts, procurator, the fleet, the grain, Egypt, the Guard), merit in post and recall, petitions to the Princeps, proconsuls by lot, suffect consulships, imperial vs senatorial provinces on the map, and the AD 68 start. Still missing: command that grows with rank inside one army; the later rounds of 69 |
| **Family and household** | **7** (was 5) | Marriage alliances, heirs, adoption, feuds, house expectations. Phase 5 added: the household of skilled slaves and freedmen, Vestal daughters, the matrons' network, schooling stages and coming of age | No female heirs; no family tree view or portraits; villas are not places |
| **Religion** | **9** (was 8) | Phase 10: peace with the gods, piety, colleges with powers, prodigies, festivals, auspices and vows, mystery cults, the imperial cult, Christianity's first centuries. Phase 13 added the Christian Empire: three start dates (250, 303, 312) that open with a choice of faith, the Decian certificates, the Great Persecution, toleration, the Milvian Bridge and Milan, a Church career from lector to bishop, the Donatists and Nicaea, and edicts only a Princeps can issue. Phase 15 made faith a choice and a policy: born pagan or Christian by year and place, conversion through instruction and baptism, a five-step policy that anyone can push (alms, petitions, edicts, the state's high god), the governor's and the soldier's dilemmas under persecution, patron gods and saints, and the Church up to Bishop of Rome | Julian and the last pagans; monks; Christian senators and the Altar of Victory; the Church after Constantine is thin |
| **Living in the period (texture)** | **7** (was 4) | Latin terms, era text, chapter wars. Phase 12 added: 54 named contemporaries across the six start dates with real careers and deaths as strong defaults, Forum rumours, the festival calendar, era laws, dictators, masters of the horse and interregna | No city that changes (buildings, fires, temples raised); contemporaries do not yet scheme against or court you personally |
| **NPC rivals as characters** | **6** (was 4) | Feuding houses, nemesis, ambition. Phase 14 added: up to two rival houses with visible plans (consulship, prosecution, marriage, coalition) that ripen and fire, memory of what you did, and a counter-move | Rivals do not yet seek commands, court the Princeps against you, or make peace on their own terms |
| **UI and presentation** | **8** (was 7) | Clean Citizen-of-Rome look, Senate hemicycle, curule chairs, map. Phase 7 added: the election-night board, the triumph procession, the atrium of ancestor masks, a drawn Forum that changes with the centuries and your buildings, the Senate division replayed, and plural house names. Phase 16 added a Decisions tab: great, personal and seasonal choices with visible requirements, apart from the monthly actions | No family tree or portraits; no province view; the phone layout hides the event log |

## The order to build in

Build the weakest areas first, weighted by what the user asked for:

1. **Religion I: the gods of Rome** (Phase 10). Peace with the gods, personal piety, priestly colleges with real powers, prodigies, festivals, auspices and vows in war, mystery cults, the imperial cult, and Christianity's first century.
2. **The imperial career** (Phase 11). The Aut Caesar aut Nihil model: salaried appointments by the emperor (legate of a legion, governor of an imperial province, praetorian and equestrian prefectures, Egypt), senatorial vs imperial provinces, the emperor's favour as the currency, honorary consulships.
3. **Living in the period** (Phase 12). Named contemporaries in each start date, a festival calendar, Forum rumours, era-specific laws.
4. **Family and household** (Phase 5). Active wives and daughters, Vestals, schooling, freedmen.
5. **Religion II: the Christian Empire** (Phase 13, an expansion). Third-century and Constantinian start dates, persecutions, bishops as a career, Constantine's choice.
6. **NPC rivals with plans** (Phase 14).

## Process

Each section goes through the same loop:

1. Build it.
2. Do a quality pass: typecheck, tests, the balance sim, bot games in every start date, a browser check in Playwright, a code read for bugs.
3. Fix what the pass finds.
4. Update `PLAYTESTING.md` with the results, then re-score the audit table and pick the next weakest section.
