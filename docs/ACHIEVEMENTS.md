# Honours of the house (achievements)

The game's achievements. Each is defined once, in `src/engine/achievements.ts` (`ACHIEVEMENTS`), shown in the Legacy card on the Overview grouped by segment, and saved by id in `s.player.achievements`.

**The Steamworks API name is `FC_` plus the id in capitals** (`steamApiName(id)`: `corona_civica` → `FC_CORONA_CIVICA`). Ids are already in players' saves, so an API name is stable forever: never rename or remove one. A new honour gets a new id; add it to the shipped list in `tests/achievementsMore.test.ts` and a row here (the test checks both).

- **Hidden**: shown as "???" in the Legacy card until won; in Steamworks set the achievement to hidden as well.
- **Won by**: *check* means `checkAchievements` (run once a month from `endMonth` in `engine/turn.ts`) reads it from the state; *grant* means the module where it happens pushes the id itself.

## Count by segment

| Segment | Honours |
|---|---|
| Childhood and youth | 2 |
| Life in Rome | 3 |
| Elections | 6 |
| The Senate and the laws | 4 |
| The courts | 3 |
| Family and dynasty | 5 |
| Friends, rivals and houses | 3 |
| War, command and provinces | 7 |
| Money | 4 |
| Religion and festivals | 8 |
| History | 5 |
| The last years and the throne | 7 |
| The great man's rise | 3 |
| **Total** | **60** |

## Every honour

| Steam API name | Display name | Description | Hidden | Segment | Won by |
|---|---|---|---|---|---|
| `FC_BOY_ACCUSER` | The Young Accuser | Before you hold any office, take the provincials' case against their governor and send him into exile. |  | Childhood and youth | check |
| `FC_GRAECIA_CAPTA` | Graecia Capta | Finish a course of study abroad, in Athens or at Rhodes. |  | Childhood and youth | check |
| `FC_PATRONUS` | Patronus | Have 1,000 clients at your morning door. |  | Life in Rome | check |
| `FC_FAMILIA_URBANA` | Familia Urbana | Keep one servant of each kind at once: a bailiff, a steward, a Greek doctor, a secretary, a name-caller and a Greek tutor. |  | Life in Rome | check |
| `FC_DOMUS` | A House on the Palatine | Buy a domus on the Palatine, a house worthy of your rank. |  | Life in Rome | check |
| `FC_QUAESTOR` | The Ladder of Honours | Get a man of your house elected quaestor. |  | Elections | check |
| `FC_TRIBUNE` | Tribunus Plebis | Get a man of your house elected tribune of the plebs. |  | Elections | check |
| `FC_PRAETOR` | Imperium | Get a man of your house elected praetor. |  | Elections | check |
| `FC_CONSUL` | Consul | Get a man of your house elected consul of Rome. |  | Elections | check + grant (events.ts) |
| `FC_SUO_ANNO` | In His Year | Be consul in the first year that the law, or custom, gives a man of your birth. |  | Elections | check |
| `FC_CENSOR` | Censor | Get a man of your house elected censor, the summit of the career. |  | Elections | check |
| `FC_LAWGIVER` | Lawgiver | Carry three laws. |  | The Senate and the laws | check |
| `FC_PLEBISCITUM` | Plebiscitum | Carry a law of your own in the year you are tribune of the plebs. |  | The Senate and the laws | check |
| `FC_FACTION_LEADER` | First Among Equals | Lead a faction of the Senate. |  | The Senate and the laws | check |
| `FC_PRINCEPS_SENATUS` | Princeps Senatus | Be named first man of the Senate. |  | The Senate and the laws | grant (turn.ts) |
| `FC_ACCUSATOR` | Accusator | Prosecute a man and send him into exile. |  | The courts | check |
| `FC_NEMO_SUPRA` | No Man Above the Law | Prosecute a former consul and send him into exile. |  | The courts | check |
| `FC_PATRONUS_CAUSARUM` | Patronus Causarum | Win 100 cases as an advocate. |  | The courts | check |
| `FC_GENERATIONS` | A House That Endures | Play into the third generation. |  | Family and dynasty | check |
| `FC_LIBERI` | A Full Atrium | Raise five children of your own to the age of sixteen. |  | Family and dynasty | check |
| `FC_CONSULAR_BRIDE` | A Consular Match | Marry a daughter of yours to a consul or a consul's son. |  | Family and dynasty | check |
| `FC_ADOPTIO` | Adoptio | Adopt a son and heir from another house. |  | Family and dynasty | check |
| `FC_CONSULAR_HOUSE` | Gens Consularis | Hold the consulship in three generations of your house: grandfather, father and son. |  | Family and dynasty | check |
| `FC_AMICITIA` | Amicitia | Have five sworn friends at once. |  | Friends, rivals and houses | check |
| `FC_SECTATORES` | Sectatores | As a consular, have three young senators in your following at once. |  | Friends, rivals and houses | check |
| `FC_INIMICITIAE` | Inimicitiae Depositae | Make friends (relation 30 or better) of the house your father left you feuding with. |  | Friends, rivals and houses | check |
| `FC_CENTURION` | Centurio | Rise from the ranks to centurion. |  | War, command and provinces | check |
| `FC_PRIMUS_PILUS` | Primus Pilus | Rise from the ranks to first spear of the legion. |  | War, command and provinces | check |
| `FC_CORONA_CIVICA` | Corona Civica | Win the oak crown for saving a citizen's life in battle. |  | War, command and provinces | check |
| `FC_IMPERATOR` | Imperator | Be hailed imperator by your legions on the field. |  | War, command and provinces | check |
| `FC_TRIUMPH` | Triumphator | Ride in triumph through Rome. |  | War, command and provinces | grant (triumph.ts) |
| `FC_SPOLIA_OPIMA` | Spolia Opima | Kill an enemy king with your own hand and dedicate his armour to Jupiter Feretrius. |  | War, command and provinces | check |
| `FC_PROVINCE_THANKS` | The Province Gives Thanks | Accept the statue or the festival a grateful province votes you after your governorship. |  | War, command and provinces | check |
| `FC_DIVES` | Dives | Be worth 1,000,000 denarii. |  | Money | check |
| `FC_POSSESSIONES` | Possessiones | Own 12 properties at once. |  | Money | check |
| `FC_FAMILIA_GLADIATORIA` | Familia Gladiatoria | Own a troupe of gladiators, or a gladiator school. |  | Money | check |
| `FC_MASTER_TRADE` | Master of the Trade | Rise to the fifth and highest rank of your calling. |  | Money | check |
| `FC_GREAT_GAMES` | Panem et Circenses | Stage the grandest games as aedile. |  | Religion and festivals | check |
| `FC_SACERDOS` | Sacerdos | Win a seat in one of the four great colleges of priests: the pontiffs, the augurs, the keepers of the Sibylline Books or, from 196 BC, the Epulones. |  | Religion and festivals | check |
| `FC_VESTAL` | Virgo Vestalis | Give a daughter of your house to Vesta as a Vestal Virgin. |  | Religion and festivals | check |
| `FC_PONTIFEX` | Pontifex Maximus | Have a man of your house chosen Pontifex Maximus, chief priest of Rome. |  | Religion and festivals | check |
| `FC_FIDES_SERVATA` | Fides Servata | Begin a Christian in the Decian or the Great Persecution, and keep the faith without ever lapsing until it ends. |  | Religion and festivals | check |
| `FC_MARTYR` | Semen Ecclesiae | Die a martyr for Christ rather than sacrifice to the gods. | yes | Religion and festivals | check |
| `FC_BISHOP` | Episcopus | Be chosen bishop of your city. |  | Religion and festivals | check |
| `FC_PAPA` | The See of Peter | Be chosen bishop of Rome, successor of Saint Peter. |  | Religion and festivals | check |
| `FC_CANNAE` | Cannae | Fight at Cannae and live. |  | History | check |
| `FC_PROSCRIPTUS` | Off the Lists | Survive the triumvirs' proscription: flee to Brutus, buy your name off the list, or hide. |  | History | check |
| `FC_LAST_REPUBLICAN` | Qui Rem Publicam Vidit | Be born before Caesar crossed the Rubicon (49 BC) and still be alive in 27 BC. |  | History | check |
| `FC_FIVE_CAESARS` | Five Caesars | Live to see five new men take the throne as Princeps. |  | History | check |
| `FC_CONSTANTINOPLE` | Nova Roma | Sit in the Senate when Constantine dedicates his new Rome on the Bosporus in AD 330, or build a new capital yourself as Princeps. |  | History | check |
| `FC_OLD_AGE` | Full of Years | Live to 75. |  | The last years and the throne | check |
| `FC_PRINCEPS` | First Citizen | Become Princeps. |  | The last years and the throne | grant (purple.ts, era.ts, court.ts) |
| `FC_PATER_PATRIAE` | Pater Patriae | Accept the title Father of the Fatherland. |  | The last years and the throne | check |
| `FC_DYNASTY` | Dynasty | Pass the principate to your heir. |  | The last years and the throne | grant (court.ts, era.ts) |
| `FC_DIVUS` | Divus | Have the Senate declare a dead Princeps of your house a god. |  | The last years and the throne | check |
| `FC_RESTORER` | Restitutor Rei Publicae | Lay down your powers as Princeps and give the state back to the Senate and people. | yes | The last years and the throne | check + grant (decisions.ts) |
| `FC_TYRANNICIDE` | Sic Semper Tyrannis | Lead the plot that strikes down a Princeps. | yes | The last years and the throne | grant (court.ts) |
| `FC_NOVUS_CONSUL` | Novus Homo | Become consul as the first of a house without consular ancestors. |  | The great man's rise | check |
| `FC_AGNOMEN` | An Earned Name | Take a name won by your deeds, such as Africanus, Magnus or Felix. |  | The great man's rise | check |
| `FC_RUBICON` | Alea Iacta Est | Cross the Rubicon: march your legions on Rome while the Republic stands. |  | The great man's rise | check |

The numbers in the descriptions (clients, cases, children, friends, followers, properties, worth, emperors) come from `HONOUR_GOALS` in the same file, so the description always says the number the check uses.

## Calling Steamworks from a desktop build

**The shell must not load the game through `file://`.** Chrome gives a page that was opened as a file an old copy of `localStorage` now and then: a war that had just been saved was missing after 19 of 48 reloads, and after none of 48 at an address. Serve it from a scheme of its own (Electron: `protocol.handle` with a `standard`, `secure` scheme) or from a local address, and keep the saves in files beside it.

Every honour, whichever way it is won, ends up as an id pushed onto `s.player.achievements`: `checkAchievements` for the checked ones, and the direct grants (`triumph.ts`, `purple.ts`, `era.ts`, `court.ts`, `events.ts`, `turn.ts`, `decisions.ts`) for the rest. So a desktop build needs one hook and no change to the engine, which stays pure:

1. The desktop shell (Electron or Tauri with a Steamworks binding such as steamworks.js, or the SDK's `ISteamUserStats`) subscribes to the UI store: `store.subscribe(listener)` in `src/ui/store.ts`. The store emits after every `commit()`, that is after each action, event choice, end of month, new game and load.
2. The listener keeps a set of ids already sent. On each emit it walks `store.game.player.achievements`; for each id not yet sent it calls `SetAchievement(steamApiName(id))`, adds it to the set, and after the walk calls `StoreStats()` once if anything was new.
3. On start-up, a load and a new game, it re-sends every id in the list. `SetAchievement` is idempotent, so honours won in the browser build, or offline, reach Steam the next time the game runs under Steam.
4. Never clear an achievement on Steam. The list can shrink (`court.ts` takes `dynasty` back off it when a tyrannicide is acclaimed Princeps, and a new game starts empty), but Steam keeps what was won.

If the engine ever needs to report honours itself (for example to show a Steam overlay toast at the exact moment), the place is the single loop in `checkAchievements` plus the direct grants above; a small `grantAchievement(s, id)` helper in `achievements.ts` that every grant calls would make that one function.

Conquest has honours of its own: docs/CONQUEST_HONOURS.md.
