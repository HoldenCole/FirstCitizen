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

## Phase 2 — Depth in the Senate and offices ✅ (v0.3–v0.4)
- [x] **Named senators in debate:** NPC speeches in order of seniority, each moving votes by oratory
- [x] **Routine senatorial business:** embassies, temples, censures, colonies, expulsions, peace terms, prorogation and recall of your own command
- [x] **Office-specific gameplay**
  - [x] Quaestor: lots for posts (urban treasury, Ostia grain, a consul's paymaster), with a swap you can try to arrange
  - [x] Aedile: Ludi Romani at three budgets, remembered at the polls; care of the city
  - [x] Praetor: edict on debts; extortion trials with bribes offered
  - [x] Consul: set the agenda with decrees; hold a levy; provinces drawn by lot (swap or decline)
  - [x] Censor: lectio senatus, public contracts, naming the Princeps Senatus
  - [ ] Pontifex Maximus: control of the calendar (intercalation to stretch or shorten terms)
- [x] **Law drafting:** clauses (commission, sunset, allotment size, beneficiaries) that change each faction's stance
- [x] **Vote trading**, **senatorial lending**, **faction leadership** with a whip
- [x] **A bill carried for you:** a senator without the right to propose can persuade a sitting consul, praetor or tribune to carry his bill (the odds shown per bill); if it passes, the credit is his
- [x] **Rivals with agency** and **families that expect honours**

## Phase 3 — The provinces: a career abroad ✅ (v0.5, first pass)
The provinces become a second ladder beside the one in Rome. A Roman could rise as far through his provinces as through the Forum, and the game should let you.

**3a. Working your way up abroad**
- [x] **Military tribune → legate on a governor's staff → provincial quaestor → propraetor → proconsul → extraordinary command.** Each step offers new verbs and makes you more of a name in the province.
- [x] **Join a governor's staff (legatus):** ask a kinsman, ally or patron to take you with him. Earn military and administrative experience, his friendship, and a share of the spoils, or the blame.
- [x] **Provincial quaestor:** keep the governor's accounts. You can help him extort, or keep honest books and become a witness against him.
- [x] **Extraordinary commands** (pirates, an eastern king, a great revolt): a multi-year, multi-province command voted by the assembly. It brings huge glory, huge armies, and a Senate that fears you.
- [x] **Under the Principate:** imperial provinces governed by the Princeps' legates (*legati Augusti*) for long terms, while senatorial provinces are allotted. A favourite legate rises; a too-successful one is recalled, or proclaimed emperor by his troops.

**3b. Being the governor**
- [~] **Provinces as places:** each has prosperity, unrest, the tax-farmers' grip, your house's standing, its cities and works. *Still to come: named provincial notables and client kings as characters, Romanisation.*
- [x] **Arrival and your edict:** choose your staff (legates and prefects from your kin and clients), publish your provincial edict (harsh on tax-farmers or friendly to them), and set your priorities.
- [x] **The assize circuit (*conventus*):** a monthly docket of cases, petitions, disputes between cities, debts owed to Roman bankers, and requests for citizenship. Each choice moves prosperity, loyalty, your purse and your reputation.
- [x] **The tax-farmers (*publicani*):** let them squeeze the province and the equestrian order will love you, or curb them, win the province's gratitude and make enemies in Rome.
- [x] **Works:** roads, aqueducts, harbours, colonies and walls that permanently raise a province's prosperity and carry your name on the map.
- [x] **Security:** bandits, pirates, border raids, revolts and client-king intrigue. Raise auxiliaries, fortify, or campaign.
- [x] **Multi-turn campaigns:** marching, supply, sieges, winter quarters, mutiny, battles with tactics; a legion roster (named legions, veterans, eagles); legates who are your kin and clients.
- [~] **Prorogation:** lobby the Senate to extend your command, or be recalled by enemies. *Still to come: your successor's arrival as an event.*
- [x] **Coming home:** an audit of the accounts, a triumph or an ovation, and extortion trials where provincials testify for or against you.
- [x] **Patron of the province:** govern well and the province becomes your client. Its embassies come to you in Rome with gifts, votes and witnesses, and your family inherits the patronage.

**3c. The wider world**
- [x] Campaign map of the Mediterranean (Natural Earth, public domain) with wars and your command
- [x] Province map layer: colour by prosperity or unrest, your governorships and works marked, legions shown
- [ ] Crises generated from world state: slave wars, the Social War, a Mithridates, Cimbrian invasions, pirates
- [x] Deeper civil war: choose sides (neutrals are squeezed), legions bought and sold, wavering legates, towns that shut their gates, proscription or clemency after victory, flight into exile

## Phase 4 — The Principate (a second act)
- [x] An imperial court: Praetorian prefect (a loyal guard catches plots, a resentful one stages coups), the Princeps' opinion as the key resource for subjects, commendation of consular candidates
- [x] Succession: groom an heir, a peaceful-succession chance, contested successions (buy the legions, fight a war of succession, or yield)
- [x] Playing a senator under an NPC emperor: salutatio, dinners, posts at court, suspicion, conspiracies you can lead or betray; informers and maiestas trials when you rule
- [~] Frontier wars in person or by legates; provincial tours. *Imperial and senatorial provinces are part of Phase 3a.*
- [~] Building programmes (a forum in your name, rebuilding after the fire). *Visible changes in the city are part of Phase 7.*
- [ ] Court factions (the imperial family, freedmen secretaries, the prefect, senators) as separate blocs
- [ ] Renamed months for great Principes (Quintilis → Iulius style)

## Phase 5 — Life, family and the household
- [ ] Portraits (generated busts) and a family tree view
- [x] Wife and daughters as active characters: the matrons' network (intelligence and appeals), Vestal daughters taken by lot, with intercession and the danger of an unchastity charge
- [ ] Female heirs
- [x] Children's schooling stages (litterator, grammaticus, rhetor), Greek tutors, and coming-of-age choices (the forum, a general's staff, or Athens and Rhodes)
- [x] Freedmen and slaves as managers: bailiff, steward, doctor, secretary and tutor with real effects; manumission; theft, runaways and freedmen who prosper
- [ ] Villas and estates that appear as places
- [x] Estates that grow: each property can be improved twice (+⅓ income each); six new kinds (bakery, olive grove, warehouses, bathhouse, brickworks, gladiator school)
- [ ] Alternative starts: a merchant's path (the legionary's path is in Phase 8)

## Phase 17 — Making a living, and learning (v1.1)
- [x] **Callings:** nine trades and professions with five ranks each (advocate, jurist, gentleman farmer, clerk of the Treasury, teacher, merchant, banker, contractor, tax-farmer). Experience comes from a month's work; a senator hands a trade to a freedman at 40% pay; a personal calling pays nothing while you are away
- [x] **Ventures:** finance a cargo or contract (Sicilian grain, wine for Gaul, Spanish oil, British tin, Egyptian grain, pepper and silk, Baltic amber, army supply, Asia's taxes) and wait for it to come home, with stated odds; no ship sails in winter; a senator in trade loses face
- [x] **Markets:** grain, wine and oil prices that follow the harvest and the grain supply; farms, vineyards and groves sell at them, bakeries buy at them, cargoes return at them
- [x] **The education ladder:** letters → grammar → rhetoric, then specialisations: the civil law, one of the four schools of Athens (Stoa, Garden, Academy, Lyceum), the masters of Rhodes, the art of war, agronomy, medicine, sacred law. Each finished course raises skills for good and leaves a lasting effect on speeches, trials, battles, estates, health or the priestly colleges
- [x] **Children's schooling:** every child of the house climbs the same ladder at the house's expense (letters from 7, grammar from 11, rhetoric for sons from 14, then a specialisation the head of the house picks on the family card). A good tutor or a father who teaches speeds it; a house that cannot pay keeps its children at home; an heir brings his schooling into the inheritance
- [ ] An heir who inherits his father's business
- [ ] Market shocks from wars and famines as events; a merchant's start

## Phase 18 — Playing as a child (v1.2)
- [x] **Begin as a boy** of 7 or 10 (Roman houses; the heir and the soldiers begin at 16), or inherit the house under 16: you are a ward, and a guardian (tutor) runs the estate until the toga of manhood at 16
- [x] **The guardian:** a grown kinsman, or the father's oldest friend among the senators; his honesty follows his character. A dishonest one skims the estate each month. A boy who can read may find it in the accounts (Look into the Accounts), or the old steward may whisper it
- [x] **Boyhood actions:** play with the sons of other houses (friends for life, up to 5), watch the Forum, the Campus Martius, run wild in the city, the household shrine, sit with your mother, your father's library; and school (letters from 7, grammar from 11, rhetoric from 14)
- [x] **Boyhood events:** the schoolmaster's cane, a prize for declamation, a bully, a childhood fever, the steward's whisper, a triumph, a great man notices you, dinner at a friend's house, lost in the Subura, a puppy, your old nurse, a portent, your mother's suitor
- [x] **Boyhood decisions:** petition the praetor for a new guardian, beg for a Greek tutor, ride in the Troy Game (from 29 BC, noble houses), serve as a page at the Palace (the Principate)
- [x] **Coming of age:** at the Liberalia in March you settle with your guardian (sue him with stated odds, make him repay half, demand the accounts, or thank him), then choose your path as a man. Boyhood friends canvass for you at every election (up to +4)
- [x] **Early childhood and prodigies:** begin as a child of 3 (or 7, 10, 13). The nursery years have their own actions (your nurse's stories, games in the atrium, standing at the morning salutation) and events (the ancestors' masks, letters on a wax tablet at your mother's knee). A quick child climbs each rung of the school ladder two years early. A prodigy (grammar done, learning or oratory 9+) may take the toga at 15, or at 14 with rhetoric too, if his guardian agrees, and a guardian with his hand in the till is slow to agree
- [ ] Betrothals made in boyhood; a sister's or a younger brother's choices

## Phase 19 — A person among people (v1.3)
You play one man, and the game is the web of people around him: kin, in-laws, friends, patrons, enemies.
- [x] **Opinions with reasons:** every change in a person's opinion of you is remembered under its cause (the action, event, decision or Senate vote that caused it, or an explicit reason such as "Your houses are joined by marriage", "You had him condemned", "You broke your word to him"). Reasons fade about a seventh each year; the rest is his house's feeling and older dealings
- [x] **The character window:** click any name or portrait to see the person: age, house, faction, office, traits, skills, offices held, his family (each name opens its own window), his opinion of you with its reasons and context (kinship, his house's relation, alliance, nemesis or rival, faction, favours owed), and every action and decision you can aim at him or his house
- [x] **Kinship across houses:** in-laws (father-, mother-, brother-, son-in-law) and the mother's kin are recognised, and a marriage warms the whole other house (+15 each, +20 for the spouse)
- [x] **A family that acts:** kin who ask for money (give it, lend it for repayment with interest next January, or refuse); kinsmen who want a place (find one at the cost of influence, or refuse); a son who wants his chance (buy him a place on a general's staff, send him to the Forum first, or forbid it); a wife's family that drags you into its feud (stand with them, mediate with stated odds, or stay out); a kinsman on trial (defend him yourself with stated odds, pay an advocate, or abandon him); in-laws who offer their clients for your election (their house endorses you, and you owe a favour) or speak against you at every dinner (a gift, a confrontation, or silence). Every choice is remembered in their opinion of you
- [x] **Kin at the polls:** kinsmen and in-laws in the Senate canvass for you if they like you (+2 each, up to +4) and against you if they don't
- [x] **Call on Your Kin** (decision): ask a kinsman or in-law for money from his house or his friends' votes in the Senate; the warmer he feels, the likelier he helps, and asking cools him a little
- [x] **Kin in other houses** on the Family tab: in-laws and your mother's family, with their opinion of you
- [x] Personal ambitions for each life (Round 37: eight ambitions with milestones)

## Phase 20 — The map (v1.4)
- [x] **A map of who holds what:** the Republic tab's map now shades land, not dots. Each of the game's provinces is a region with rough borders, Roman land is tinted red, and foreign powers have their own colours and names, changing with the year (Carthage, Macedon, Pergamon, the Seleucids, Ptolemaic Egypt, Pontus, Parthia and Persia, Numidia, the Gauls, Germans, Dacians, Goths and more). Land Rome held without a governorship in the game (Gallia Comata, Thrace, Cyrenaica…) is Roman with a dashed border. Wars are hatched with the enemy written under the province; your command is gold; a pin marks where you are (your command, staff post or legion, else Rome); the great roads appear once built; seas are named. The Prosperity, Unrest and Your standing views, the patron star, works and the hover details are kept
- [x] A zoomed-in map of each province (its towns, roads, rivers, hills, peoples beyond the border, your house, your legions, raiders or the enemy host) and of your estates around Rome
- [x] Hover cards on the province and estate maps: places (distance and days' march from the capital), your legions (strength, veterans, loyalty, battle odds), the enemy host, raiders (the chance of war this year), roads, rivers, mountains, peoples and each estate's properties
- [x] Zoom and pan on the province and estate maps (wheel and drag, up to three times closer; labels keep their size, more hills come in, the scale bar changes)
- [x] Orders from the map: click the seat of government, a town, your legions, the enemy, a siege or your post to see the real actions that belong there, with cost, odds and why one is closed; click an estate to repair, improve or sell. The map stays open under the result, so you keep your place
- [x] Your marks on the map: the battles you fought (where on the line of the war, won or lost; the engine now records them), the works your house built, your campaign's march into enemy country and your siege, and a card for your house's history in the province


## Phase 21 — Audit by playthrough
- [x] Bot and browser playthroughs that log everything the player reads: fixed broken wording, wasted actions (a closed choice now costs nothing), a bribe event that could never fire, wards dying of debt stress, and early heirless deaths by luck alone
- [x] Events tied to their era (philosopher, veterans, Asian tax-farmers, Vestals, circus factions, the Ten or the Fifteen, martyrs' tombs) and a pass of historical fixes from a review of the data
- [x] Less repetition: festivals less often and different each year, fevers by season, merchants' cargoes by age, a month at your post by kind of post (wordings chosen by the date, not the RNG)
- [x] Notifications the player chooses: results and events each as a window, a note in a corner, or nothing (the Chronicle still records them); presets, note length, corner, stack size, and long results still in a window if wanted
- [x] A detailed check (code review and a sweep of every tab on 14 saves) and six browser playthroughs across start dates, a child start and a soldier start, with the fixes they found

## Phase 22 — What six strategy players asked for (Rounds 33–34)
- [x] Fixes from their reports: famous men keep their names, no doubled month-end lines, honest grouping in Recent Events, the influence limit shown, an in-game End Month confirmation, odds on the remaining bets and risks, games and festivals in their months, house names in the plural, and a pass of history fixes
- [x] Smoother play: payoffs shown on actions, the drift of dignitas and popularity explained, labelled vote tallies, a marriage-odds breakdown, a warning before property falls into disrepair, a second click for big purchases, "Repeat last month", and less repetition (bigger text pools, longer cooldowns, feuds that don't repeat a trick)
- [~] **Depth, in four buckets (docs/DEPTH.md):** A, B and D are built; C waits only on the money curve (tuning).
  - [x] A. Living history: the age's crises as playable chains. *Done (Round 35): the arc engine, the Gracchan crisis of 133–132 in six scenes with its echo in 123, and stances on the character screen. Round 36: Catiline 63–62 (echo in 58), Sulla 88–82, the Ides of March 44–43. Round 37: Hannibal in Italy, 217–216, following the war as it went. Round 41: Gaius Gracchus, 123–120, and the Year of Four Emperors from the inside, 68–70, six scenes each.*
  - [x] B. A month that matters. *Done (Round 35): staff postings with their own actions and events, and military tribunes posted with the legions. Round 37: a standing focus, passing quiet years, and ambitions with milestones. Round 38: the lesser offices, the boards of the vigintisexviri.*
  - [x] The look of big moments: crisis scenes with their own head, and a quieter everyday screen (Round 35)
  - [~] C. A world that pushes back. *Round 39: named rival candidates who campaign against you, feuds that only terms can end, civil suits for clean men, a tribune's veto on hated bills, and the backlash after them. Still to come: the money curve, which waits on tuning.*
  - [x] D. People and memory: opinion breakdowns and tips, recurring named people, kin with ambitions, a per-save memory of lines (Round 40)

## Phase 6 — Polish and replayability
- [x] Honours of the house (17 achievements)
- [ ] A legacy hall of ancestors (the *imagines* in your atrium) and score history across games
- [x] Scenario starts (Phase 9): 218 BC (Hannibal), 140 BC (Gracchi), 91 BC (Social War), 63 BC (Catiline), AD 98 (Trajan). *Still to come: 44 BC (Ides of March), the third century crisis.*
- [ ] Sound (ambient Forum, cornu, crowd), music, accessibility options (font size, high contrast, reduced motion)
- [x] Saves stay small: NPC houses no longer grow without limit, the long dead are forgotten after thirty years, and a save the browser refuses now warns the player (a 70-year game is about 1 MB, down from about 3)
- [ ] Save slots in IndexedDB, compressed export codes, cloud save via a file download
- [ ] Mod format for events and laws (JSON), plus localisation
- [x] A guided tutorial: ten steps over the real interface (your standing, "What next?", taking an action, Decisions, Career, ending the month, events). It highlights each element, waits for you to do what it asks, starts on your first game and can be replayed from the ☰ menu
- [ ] Advisers (freedman secretary, mother, mentor) who comment on situations after the tutorial
- [x] A cheat menu: money, dignitas, influence, popularity, clients, faction standing, health, actions, skills, ten years younger, enrolment in the Senate, any past office on the ladder, becoming Princeps, stability, the treasury, peace, and skipping ahead to the next event. A cheated game is marked in the menu, the Chronicle and on its final legacy

## Phase 9 — Start dates and starting places (v0.7, first pass)
Rome over four centuries, and who you can be in it. Rags to riches first; heirs of great houses next.
- [x] **Five start dates**, each with its own year, era, state of the Republic (treasury, stability, unrest, the allies' mood), laws already on the books, Senate balance, opening text and a great war already burning: *Hannibal at the Gates* (218 BC), *The Gracchan Age* (140 BC), *The Allies Rise* (91 BC), *The Last Generation* (63 BC, the Republic already in crisis) and *The Best of Princes* (AD 98, an Empire with a reigning Princeps).
- [x] **New provinces as the map grows:** Syria, Egypt, Pannonia, Britannia, Dacia; Italy as a theatre of war.
- [x] **Italian Ally** (Republic before 89 BC): serve in the allied cohorts without the citizenship. No vote, no office; slower promotion to the centurionate. Citizenship comes by four campaigns as a centurion, by a crown for valour (a 40% chance per crown), by the Lex de Civitate, or by the Social War, where you choose to stay loyal to Rome, sit it out in a distant province, or desert to Italia.
- [x] **Provincial Auxiliary** (Empire): the bronze diploma after six campaigns, sooner as a centurion or for valour.
- [x] **Petition for the citizenship** for a non-citizen out of uniform: gifts, a patron, and odds shown.
- [ ] **Heir of a great house:** start as the son of a sitting consul or a dynast, with his clients, debts, enemies and expectations
- [ ] **Starting places beyond Rome:** a Greek of Alexandria, a Gaul of Narbo, a Spaniard of Gades, each with a local career before Rome
- [ ] More start dates: 44 BC (the Ides of March), AD 14 (Tiberius), AD 69 (the Year of the Four Emperors)
- [ ] Era-specific events for the Principate start (the Princeps' friendship, the imperial provinces, the equestrian prefectures)

## Phase 10 — Religion I: the gods of Rome (v0.8, first pass)
*Weakest area in the audit (2/10). See [VISION.md](VISION.md).*
- [x] **Pax deorum:** the peace between Rome and her gods, a world value that prodigies erode and rites restore. A low value means plague, panic and lost stability; it shows in the stability breakdown.
- [x] **Pietas:** your own reputation for piety. It decays and costs money to keep up (Aut Caesar aut Nihil's model). It helps in elections and with the optimates, and protects you when the gods are angry.
- [x] **Prodigies:** monthly portents (lightning on the Capitol, a mule foaling, blood rain) that the Senate must expiate. Pay, consult the Sibylline Books, or dismiss them as superstition.
- [x] **The priestly colleges as offices with powers:** pontiffs (rulings on sacred law, wills and adoptions), augurs (*obnuntiatio*: "watch the skies" to stall an assembly's vote), the quindecimviri (read the Sibylline Books to steer a debate), epulones (sacred banquets). The Pontifex Maximus keeps the peace with the gods.
- [x] **War and the gods:** take the auspices before battle (the sacred chickens; drown them like Claudius Pulcher if you dare); vow a temple for victory and pay for it afterwards, or face the gods.
- [x] **The festival year:** Lupercalia, Parentalia, the Megalesia, Saturnalia as yearly choices; a festival calendar on the Gods page. *Floralia and the aediles' ludi as events are in Phase 12.*
- [x] **Personal rites:** sacrifice, consult a haruspex (a year's omen in elections).
- [x] **Mystery cults:** Bacchus (suppressed in 186 BC), Isis, the Great Mother, Mithras (soldiers; its grades follow your rank), each with benefits and risks.
- [x] **Imperial cult:** vows for the emperor's safety, the Senate's vote to deify a dead Princeps (or condemn his memory), divine honours for you.
- [x] **Christianity's first century:** a growing share of the Empire; Pliny's dilemma for governors; Christians in your household; conversion, with the risk of denunciation.
- [x] **The Gods page:** your piety, the peace with the gods, the colleges, the festival calendar, your cults.
- [ ] Still to come: Vestal Virgins (daughters; see Phase 5), the flamen Dialis and his taboos, holy sites and temples you build as places, deification of a player Princeps, gods with patron bonuses (Imperator-style)

## Phase 11 — The imperial career (v0.9)
*The Principate scored 5/10, now 7/10. Model: Aut Caesar aut Nihil's appointed offices.*
- [x] Salaried appointments made by the emperor: legate of a legion (command without a province), legate of an imperial province (no fixed term), proconsul of a senatorial province (one year, by lot)
- [x] The equestrian career for knights and ex-centurions: the three posts of the *tres militiae* (prefect of a cohort, tribune, prefect of a cavalry wing), procurator, prefect of the fleet, of the grain, of the watch, of Egypt, of the Praetorian Guard
- [ ] Command that grows with rank: cohorts as a tribune, a legion as a legate, an army as a governor
- [x] Honorary consulships (suffect consuls) given by the emperor; the old magistracies as rungs of imperial favour
- [x] The emperor's favour as the main currency: petitions (*libelli*), embassies, asking for posts
- [x] The Year of the Four Emperors (AD 68) as a start date: Nero on the throne, Galba rising in the spring
- [x] Back Otho, Vitellius or Vespasian in the later rounds of 69 (Round 41: the Year of Four Emperors from the inside)
- [x] A Princeps who lets his legions' loyalty fall below 15 can be overthrown: a general is hailed Imperator by his own troops, and the emperor can buy the army back, take the field or trust his Praetorians
- [ ] A Princeps' budget: taxes, debasing the coinage, donatives; frontier crises that need a real commander

## Phase 12 — Living in the period (v1.0)
*Texture scored 4/10, now 7/10.*
- [x] **Named contemporaries** in each start date (Scipio and Fabius in 218; the Gracchi; Marius, Sulla and Drusus in 91; Cicero, Caesar, Pompey, Cato, Catiline in 63; Pliny, Tacitus, Hadrian under Trajan), with their historical careers as defaults that you can change
- [x] **A festival calendar** in the header (the aediles' ludi were already events)
- [x] **Forum rumours** drawn from what is happening
- [x] Era-specific laws: the Lex Claudia (218), Lex Oppia (215), Lex Aurelia (70), Lex Papia (65), Augustus' marriage law and the Lex de imperio under the Principate (the Lex Hortensia and the Licinian-Sextian laws are older than any start date, and are taken as given)
- [x] Dictator, magister equitum, interrex
- [x] **Scripted history beats** keep the great turns on their dates whatever the player does: the Lex Julia (90 BC), Sulla's march, Cinna's terror, the Colline Gate and the proscriptions, Sulla's laws and abdication (91–79 BC); the Catilinarian debate (63 BC); Galba, Otho, Vitellius, Vespasian, the fall of Jerusalem, Vesuvius and Domitian (AD 68–81); the tetrarchy's abdications and the Milvian Bridge
- [x] **History moves on:** a game that runs past a later start date gains that age's famous men (Marius and Sulla arrive in 92 BC, Caesar, Pompey and Cicero in 64 BC), with the careers history gave them; biographies give way to what each man has done in your game
- [x] The Sertorian War (80–72 BC) and the Batavian Revolt (AD 69–70)
- [x] **Interludes:** famous men for the years between start dates (data/interludes.ts): Flamininus and Aemilius Paullus (200 BC); Galba and Mummius (165); Marius, Sulla, Metellus Numidicus, Saturninus, Glaucia and Catulus (116); Octavius, Agrippa and Maecenas (47); Tiberius, Germanicus, Sejanus, Claudius, Caligula, Seneca, Corbulo, Nero; Domitian, Nerva and Trajan (AD 90); the Antonines and Severans; the Illyrian emperors
- [x] **The historical line of emperors:** when the throne falls empty, it goes to the man history crowned about then, if he is alive and free (Trajan → Hadrian → Antoninus → Marcus; Decius → Gallus → Valerian → Gallienus → Claudius; Domitian → Nerva → Trajan; Caesar's heir is Octavius). Otherwise his house, then the strongest general
- [ ] The consuls of AD 70 (Vespasian and Titus) and other emperors' consulships

## Phase 13 — Religion II: the Christian Empire (expansion)
- [x] Start dates in AD 250 (Decius and the Goths), 303 (the Great Persecution), 312 (Constantine marches on Maxentius), each opening with a choice of faith
- [x] The Decian certificate (*libellus*): sacrifice, sit on the commission, buy a forged certificate, or refuse and go to prison as a confessor; the lapsed and their penance afterwards
- [x] The Great Persecution (the scriptures handed over, the fourth edict); Valerian, Gallienus and Galerius' edict of toleration as history beats; the Milvian Bridge and the Sibyl's riddle; the Edict of Milan
- [x] Bishops as a career: lector, deacon, presbyter, bishop (chosen by the people of the city), the bishop's court, the Donatist schism, the Council of Nicaea
- [x] Edicts of persecution and toleration, which only a Princeps can issue (replaced in Phase 15 by the five-step religious policy)
- [x] Famous men of the three ages: Decius, Valerian, Cyprian; Galerius, Constantius, the young Constantine, Lactantius; Licinius, Hosius, Eusebius, Arius
- [x] The Gothic War of 250–251 (Beroe, Abritus)
- [ ] Julian the Apostate (AD 361): the old gods' last emperor
- [ ] Monks and the desert; Christian senators and the Altar of Victory (AD 382)

## Phase 16 — Decisions
Inspired by grand strategy games' decisions: rare and weighty choices with visible requirements, separate from the monthly actions.
- [x] **A Decisions tab** that costs no actions: each decision shows its requirements with ticks and crosses, its cost and its odds; locked decisions stay visible so you can work toward them; once-in-a-life and once-for-the-house rules; a badge for new ones, and a notice when a great decision opens
- [x] **Great decisions, with requirements:** cross the Rubicon, form a pact of three, found a colony, the edict on the Christians and the high god of Rome, Father of the Fatherland, dictator for life, worship as a living god, divide the Empire, found a new capital, restore the Republic, appoint a Praetorian Prefect
- [x] **Your life and house:** an earned name (Africanus, Magnus, Pius, Felix, Sapiens), your will (heir, a legacy to the people, freedom for your household, the Princeps as co-heir), your commentaries, a tomb on the Appian Way, descent from a god, going over to the plebs, emancipating a son, divorce, leaving Rome before the verdict, a Roman death, a vow of vengeance, a patron, resigning a post, discharge, the citizenship
- [x] **The Roman year (small, recurring):** a family council, the Saturnalia, the Parentalia, your birthday, New Year's gifts to the Princeps, the waters at Baiae, a public reading, a statue, letters of recommendation, a philosophy, the morning dole, mourning dress at your trial, a vow for a sick kinsman, funeral games, spoils dedicated to Jupiter
- [x] **Gates: who you are decides what you see.** Each decision can be gated on your career path (soldier, senator, magistrate, governor, knight, imperial official, priest, clergy, Princeps, exile, non-citizen), your rank, your family (married, sons, daughters, childless, patrician or plebeian, a living father, a household, new man or noble), your faith, your age and the years. Cards are tagged with who they are for; a filter (the state, career, family, religion, daily life) and an "other lives" view show what another path would open
- [x] **31 gated decisions:**
  - Soldiers: a burial club, savings with the standards, a veteran legion, a woman in the camp town, selling leave as a centurion.
  - Knights: tax-farming shares, the parade of the knights, the broad stripe.
  - Governors: golden crowns, citizenship for a provincial, a trophy, a son on campaign.
  - Magistrates and senators: the oath on leaving office, sponsoring a new man, retirement and return.
  - The young: attaching yourself to an advocate.
  - Priests and the old gods: a forgotten rite, King of the Sacred Rites (patricians; ends your career), Delphi, Eleusis.
  - Christians: giving your wealth to the poor, freeing slaves in church, a house church, hiding a bishop, a synod.
  - Families: the son's year in the Forum, adoption, a vow for a child (Juno or the saints), a mistress, asking your father for a household, a bought pedigree.
  - Exiles: begging recall, teaching rhetoric.
- [x] **Compact list:** each decision is a one-line row (● open, ○ locked, with requirements met so far, e.g. 2/5); click it for a popover with the description, the requirements, cost, odds and the Decide button
- [ ] Bots that take decisions; more great decisions for the late Republic (a march on Rome as Sulla's, a law of proscription)

## Phase 15 — Faith and the state (expansion)
Christianity as a choice, a policy and a danger at every rank.
- [x] **Born pagan or Christian:** in Principate start dates from AD 50, choose the gods, Christ, or fate. Fate's odds depend on the year (the Church's share), where you were born (Asia and Africa far above Gaul and Britain) and whether the faith was legal when you were born
- [x] **Conversion:** meet a Christian (a physician, a slave in your house, a neighbour, the plague, the martyrs' courage), go to instruction as a catechumen, and be baptised at Easter
- [x] **A five-step religious policy:** persecuted, illicit, tolerated, favoured, the Church of the Empire. It sets the Church's growth, the stability effect and the elections, and history moves it (Decius, Valerian, Gallienus, Galerius, Milan, Thessalonica in 380) unless you get there first
- [x] **Every rank has a say:** anyone can give alms, shelter the hunted or quash a denunciation; a senator can petition the Princeps (a consul with more weight); a Princeps issues edicts at any step, even three centuries early, and chooses the state's high god (the Capitoline gods, Sol Invictus or Christ). Shocks to the old order cost stability
- [x] **The governor's dilemma:** when the Princeps orders a persecution and your province has Christians, choose how hard to enforce it (zealously, by the letter, laxly, or shield them). Zeal brings martyrs and unrest; mercy brings a denunciation to Rome
- [x] **The soldier's dilemma:** the army's sacrifice before the standards; as a commander, the Christians in your ranks
- [x] **A Catholic flavour:** the Mass, confession, Easter, relics and basilicas over the martyrs' tombs, pilgrimage to the tomb of Peter, and the Church career up to Bishop of Rome
- [x] **Patrons:** a patron god (Jupiter, Mars, Mercury, Minerva, Apollo, Ceres, Sol) or a patron saint (Peter, Paul, the Blessed Virgin, Laurence, Sebastian, Agnes), each with a lasting benefit
- [x] **The Church and the prophets (R860–R864):** the bishops of Rome by name and what one can ask of them (`engine/episcopi.ts`, `data/pontifices.ts`); 18 laws on religion that a Princeps makes and unmakes and a senator or bishop asks for (`engine/legesSacrae.ts`, `data/leges.ts`); speaking of the faith to one's own, a house church, missions, and kin taken in a persecution (`engine/conversio.ts`); 44 seers and teachers to go and hear, and prophecies that are kept (`engine/vates.ts`, `data/vates.ts`); five great days: Nero's gardens, Laurence's three days, the Lateran, Damasus and Ursinus, Leo and Attila (`engine/hingeFides.ts`)
- [x] **Where you are born, and of what people (R870):** a birthplace on a map and questions about the family before the face is made (`ui/patria.tsx`, `data/origines.ts`); what they do for the rest of the life (`engine/origoState.ts`, `engine/origo.ts`); 64 dated days in 22 towns (`data/patriaDays.ts`)
- [x] **How the children of the house learn (R871):** a ceiling on lessons at home, grown sons who go on learning, students sent home when their city shuts (`engine/education.ts`, `engine/family.ts`, `tests/upbringing.test.ts`)
- [x] **Roads for the children (R872):** a page for each child, nine roads, teachers with faults, a great man to follow, ten kinds of work, the child's own wish, and what the heir brings with him (`engine/via.ts`, `engine/viaState.ts`, `data/viae.ts`, `ui/via.tsx`, `tests/via.test.ts`)
- [x] **Marriage mended (R873):** brides of his own station under the Republic, a wife whose affection has to be kept up, and a daughter's own match that goes by the asking, the day and the wedding (`engine/ownClass.ts`, `engine/wifeArc.ts`, `engine/nuptiae.ts`, `tests/marriage873.test.ts`)
- [x] **Courtship (R874):** meet a woman at the races, at dinner or at a temple; visits, letters, presents, her father, another man after her, her own feeling in the odds, a ring and some months until the wedding (`data/amores.ts`, `engine/amor.ts`, `ui/amor.tsx`, `tests/courtship874.test.ts`)
- [x] **Nobody's son (R875):** a start at sixteen or seven with the whole family dead and nothing to his name; four causes, four homes, being noticed until somebody pays for school, what comes back later, the ambition From Nothing (`data/solus.ts`, `engine/solus.ts`, `engine/solusState.ts`)
- [x] **In a general's tent (R876):** a real general in his province from seventeen, or from twelve for an orphan; work, teachers, a name in the army, and a tribune's or a centurion's post before the vote (`data/tabernaculum.ts`, `engine/tabernaculum.ts`, `engine/tabernaculumState.ts`)
- [x] **What is done at each age (R877):** other things to do at seven, at twelve and from fifty-five; a young man's list that opens by what he does (`data/gradus.ts`, `engine/gradus.ts`, `engine/gradusState.ts`)
- [x] **The young ages and the orphan start, played through (R878):** a landless boy's purse, an orphan's words, school scenes only at school, four new scenes from thirteen, reasons for what is shut
- [x] **Nine years before Hannibal (R879):** a boy of the Hannibal start may begin at seven in 227 BC and is sixteen when the war comes; the news of those years, eight dated days, two of them remembered (`data/anteBellum.ts`, `tests/early879.test.ts`)
- [x] **Battles that can be understood and won (R880):** three rules first, how it is won, officers to ask, odds that a plain player reaches (`engine/conquest/school.ts`, `ui/askOfficers.tsx`, `tests/r880.test.ts`)
- [x] **The front rank: who you are, and what you are doing (R881)** (`ui/rankArt.ts`, `tests/r881.test.ts`)
- [x] **The other lessons of Practice (R883):** rules first for towns, walls and the sea, "Do this now" in the first fight of each kind, single combat where you can tell who you are (`ui/coach.tsx`, `tests/r883.test.ts`)
- [x] **A name from the fighting (R884):** health over every man, lessons judged by what happened, kills and comrades saved counted for life, with names that help him (`engine/manus.ts`, `tests/r884.test.ts`)
- [x] **Battle experience (R885):** fights and victories teach skill, odds and signs in five steps, at a pace chosen when the game or the war begins (`engine/usus.ts`, `engine/conquest/usus.ts`, `tests/r885.test.ts`)
- [x] **A boyhood that is played (R886):** from 7 to the toga a boy has a street with six places to win, a band, a rival and four short games (race, dare, fight, knucklebones), in three parts of the city; he lives by seasons and says how he spends his days (`data/vicus.ts`, `engine/vicus.ts`, `engine/ludi.ts`, `ui/vicus.tsx`, `ui/vicusArt.ts`, `tests/r886.test.ts`)
- [x] **The people of a boyhood (R887):** four short situations a season answered in one press on his own page, twelve people who remember it and repay it, and a boy's actions done in one press (`data/noti.ts`, `data/notiDies.ts`, `engine/noti.ts`, `ui/noti.tsx`).
- [x] **Action points and the road of a life (R888):** points that are kept from month to month, a price for every action, more put into what can fail; five roads with the days that turn him, an offer at fifteen and three paid steps (`engine/puncta.ts`, `engine/vocatio.ts`, `data/vocatio.ts`, `ui/vocatio.tsx`).
- [x] **The people who bring you up (R889):** days played with a guardian, a teacher, a mentor and boys of other houses, whose tastes are found out by trying; an orphan taken under a wing, and into a great house, with its name at the toga.
- [x] **Boyhood by the month (R891):** one month a turn again, ten action points in each, two outings, 24 undertakings of five goes to work at, 60 new small scenes, and new leaders who come against the king of the street.
- [x] **Something to do with it (R892):** fights and decisions for a soldier in war and peace, regard, bond and the army's name open requests (asking costs none of it), practice with wooden swords from seven, more for a boy to decide, a mentor and a school fee that do come, and houses that propose a match.
- [x] **Thirty-two lives (R893):** the freedman abroad writes and can be written to (Estates), a plain man's work and street, five cases for each calling, a prisoner's days, and the scenes that were told too often.
- [x] **An exile's days (R894):** things to do each month in the town or on the island, what Rome says of him and what he may ask for it, eleven scenes; fewer repeats among the games, the Circus, the bailiff and the freedmen's days.
- [x] **No more quiet months, and "always" (R895):** an empty month is rare; twelve market scenes and no repeats; windows when an office or a great decision opens; cards on hover; a switch on every action to do it each month.
- [x] **Schooling that counts, and careers (R897):** courses add to pay, progress and odds; physician, architect, philosopher and man of letters; choose your case each month; thirty-six steps in a career.
- [x] **Side projects (R898):** twenty-two: books, research, work for a senator, things made; two turning points, a last day, an advantage for life.
- [x] **Houses of business (R899):** nine kinds of firm on a page of their own; family, friends and strangers to hire and teach; fifteen links between trades; great undertakings for a company of them.
- [ ] Bots that use the faith features; a Christian Senate faction

## Phase 14 — Rivals with plans
- [x] Rivals with visible ambitions (the consulship, revenge in the courts, a marriage against you, a Senate coalition) and memory of what you did (elections you took from them, prosecutions, sabotage, inherited feuds)
- [x] Rivals who build coalitions, prosecute you, marry against you; you can see each plan coming and spoil it
- [ ] Rivals who seek war commands and try to have you recalled

## Phase 7 — A world that feels alive (UI)
Small visual touches that make Rome feel like a place, not a spreadsheet.
- [x] **Senate seating:** a hemicycle of individual seats coloured by faction, with your seat, your kinsmen and your debtors marked. During a motion, the seats show the projected vote.
- [x] **Curule chairs:** the year's magistrates sit in their chairs: consuls (12 fasces), praetors (6), curule aediles, censors, and the tribunes on their bench. Names, factions, and you among them.
- [x] **Vote animation:** replay the year's last division: senators leave their seats and walk to either side of the Curia (*discessio*), ayes left, noes right.
- [x] **Election night:** a results board in the election result, revealed from the bottom of the poll to the top, the winners last.
- [x] **The Forum view:** a drawn Forum (17 landmarks, each standing only in its own years, from the Curia Hostilia to the Basilica of Maxentius), with your house's temples, porticoes and basilicas in gold.
- [x] **Your atrium:** wax ancestor masks for each curule office-holder of your house, with their honours. *(Marriage alliances as shrines: open.)*
- [x] **Triumph procession:** a procession scene up the Sacred Way: trumpeters, spoils, white oxen, captive kings, lictors, you, and the singing legions.
- [ ] **Province view:** a province card with its cities, notables, works and your history there.
- [x] **Presentation fixes:** houses named in the plural (the Cornelii, not "the Cornelius"); a private citizen is no longer called "Plebeian" beside "Patrician"; one monthly report at a time, in the corner, instead of three stacked over the page.
- [ ] A family tree and generated portraits (Phase 5)
- [x] **Forum rumours:** talk of the Forum drawn from what is actually happening (Phase 12).
- [x] **Floating UI** (`@floating-ui/dom`): every tooltip in the game (the `data-tip` attributes) is positioned by one shared layer that flips and shifts to stay on screen, works on keyboard focus and on a tap on touch screens; popovers keep clear of the phone's bottom navigation bar.
- [x] **Compact Actions tab**: actions are one-line rows with their cost and odds; clicking one opens a popover with the description, why it is blocked, and the button. Actions whose every choice is ruled out now say so instead of opening an empty picker; Escape closes any modal.
- [ ] **Seasons:** the palette and header art shift through the Roman year; festivals marked on the calendar.

## To fix later

- [ ] **Saved points and a feud.** Points that are not used are kept, up to 24, and the player likes that: the bank stays. But twenty of them spent on one man in one month can end a feud, or ruin him, before he has answered. The fix, when it is wanted: no more than two or three moves against the same enemy in a month (attacks, suits, rumours and reconciliations together), with the reason said on the button; the points themselves stay free for everything else. Found by the buyers of R900; put off by the user on 2 January 2027.

## Quality process

The game is reviewed regularly from five strategy-player points of view, and features are iterated until each persona would rate it 10/10. The bar then rises. The log is in [`PLAYTESTING.md`](PLAYTESTING.md).

| Persona | Cares about |
|---|---|
| **The Min-Maxer** | Transparent numbers, meaningful optimisation, no dominant strategy |
| **The Roleplayer** | Flavour, narrative, historical texture, characters who feel real |
| **The Grand Strategist** | Systems that interact, long arcs, the late game staying interesting |
| **The Casual / Mobile player** | Clarity, quick turns, guidance, no tedium |
| **The Historian** | Plausibility of institutions, names, numbers and outcomes |

## Phase 8 — Wars as stories, and a soldier's life (v0.6, first pass)
Drawn from A Legionary's Life (see [LEGIONARY.md](LEGIONARY.md)): a war should be a story, and a young noble's ten campaigns should shape his career.
- [x] **Historical wars in chapters:** Numantia, the Slave War in Sicily, Jugurtha, the Cimbri and Teutones, Mithridates and Gaul. Each breaks out in a window of years and has 3–5 named chapters with choices and odds for whoever commands. NPC generals fight them if you don't (talent + Fortuna), and a war can be lost.
- [x] More great wars: Hannibal, the Social War and Spartacus (Italy is now a theatre of war, shown on the map only while a war is fought there), Carrhae, Trajan's Dacian War and his war in the East. *Still to come: Sertorius, Pompey's pirates, Caesar's civil war as a story, Britannia, the Marcomanni.*
- [x] **A youth under arms (R876):** contubernium → military tribune → staff legate as a chain of events (dispatches, a night attack, holding a gate, leading a cohort)
- [x] **Campaign seasons, high-level:** a spring muster where you choose your post (your century, scouts, engineers, the general's guard, the quartermaster), small fights resolved by your stance (careful, steady, bold) unless you switch on detailed fights, a midsummer decision that depends on your post, spoils and credit in autumn, and winter offers: follow a general to another war, transfer to a veteran legion, an equestrian officer's post, or a senator's patronage. The war's great chapter battles always come to you as decisions.
- [x] **Whose army?** A military tribune chooses which general to serve; how that general's year goes rubs off on you and his house.
- [x] **Personal battles, kept short:** one decision per fight (hold, push forward, save a comrade, lead your century). Death only by pressing forward while badly wounded, with the risk shown. *A multi-round version was rejected: fights should stay clean.*
- [~] **Comrades by name:** tentmates with nicknames who can die and are replaced; their bond becomes clients when you go home. *Still to come: comrades who return later as legates, clients or rivals.*
- [x] **Decorations:** civic, mural and grass crowns, armillae and phalerae. Each brings dignitas and an election bonus and appears in the Legacy card. *Spolia opima and the atrium display are still to come.*
- [ ] **Single combat:** a champion's challenge before the line
- [~] **Camp life and veterans:** camp events (loaded dice, a cruel centurion, letters from home, the sacred chickens) and veterans who canvass for you. *Still to come: veteran colonies for a general's men.*
- [x] **A soldier's start:** "Conscript from the Levy": miles → tesserarius → optio → centurion → pilus prior → primus pilus, with renown, officers' regard, seniority and literacy as gates; discharge brings a bounty, land, clients, a general's patronage and, for a first spear, the equestrian order.
