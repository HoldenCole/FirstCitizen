# The honours of Conquest (R758)

Conquest has 30 of its own, defined in `src/engine/conquest/praemia.ts` and tested in `tests/r758.test.ts`. They belong to the player and not to a life: each is read from what Conquest keeps anyway (wars, worlds and battles won, roads, the commanders' houses, lessons), so what was done before R758 counts too. The ids that were won are kept in the browser's storage under `first-citizen-conquest-honours`; `honoured()` in `src/ui/conquestPraemia.tsx` reads them. A desktop build sends `honourApi(id)` for each at the start, and again whenever `claim()` returns any. What the staff fought ("Settle it") wins the plain ones and none of the four hard battle honours.

| Steam API name | Name | Description | Shelf |
|---|---|---|---|
| `FC_CQ_FIRST` | First command | Win the small war that teaches. | The great wars |
| `FC_CQ_WAR` | Imperator | Win a great war. | The great wars |
| `FC_CQ_BOTH` | Both sides of the hill | Win one great war from both sides. | The great wars |
| `FC_CQ_SWIFT` | Came, saw, conquered | Win a great war in eight turns, not on easy. | The great wars |
| `FC_CQ_SPARING` | Careful of his men | Win, losing at most four bands and one battle, not on easy. | The great wars |
| `FC_CQ_WEAKER` | Against the odds | Win with the weaker side, not on easy. | The great wars |
| `FC_CQ_HARD` | Nothing given | Win a great war on hard. | The great wars |
| `FC_CQ_REPUBLIC` | Mistress of the sea | Win every war of the Republic. | The great wars |
| `FC_CQ_CIVIL` | The Republic ends | Win every war of the end of the Republic. | The great wars |
| `FC_CQ_EMPERORS` | For the emperors | Win every war of the emperors. | The great wars |
| `FC_CQ_ALL_WARS` | From Sicily to Palmyra | Win every great war. | The great wars |
| `FC_CQ_ALL_SIDES` | Every side of every war | Win every great war from both sides. | The great wars |
| `FC_CQ_WORLD` | Nobody left to fight | Win the known world. | The known world |
| `FC_CQ_AGES` | Three times the world | Win the known world from each of its years. | The known world |
| `FC_CQ_STRANGER` | All roads lead elsewhere | Win it with no Roman in command, not on easy. | The known world |
| `FC_CQ_DAY` | The day is ours | Win a great battle. | The great battles |
| `FC_CQ_THREE` | Field, wall and water | Win a field battle, a siege and a sea fight. | The great battles |
| `FC_CQ_BETTER` | Better than it was | Win what they won then, and lose fewer men, yourself. | The great battles |
| `FC_CQ_TURNED` | History turned round | Win a battle yourself for the side that lost it. | The great battles |
| `FC_CQ_CANNAE` | Varro's answer | Win Cannae for Rome yourself, not on easy. | The great battles |
| `FC_CQ_VARUS` | The legions come home | Win in the Teutoburg Forest for Rome yourself, not on easy. | The great battles |
| `FC_CQ_ALL_DAYS` | The whole roll | Win every great battle, from either side. | The great battles |
| `FC_CQ_ROAD` | The next war | Win three wars on one road. | War after war, and practice |
| `FC_CQ_LONG_ROAD` | No end to it | Win six wars on one road. | War after war, and practice |
| `FC_CQ_SCHOOL` | Knows the signs | Finish all five lessons in Practice. | War after war, and practice |
| `FC_CQ_VETERAN` | One man, three wars | Win three wars with one commander. | Your own commander |
| `FC_CQ_DUEL` | Man against man | Your commander beats their leader in single combat. | Your own commander |
| `FC_CQ_GATES` | Without a blow | A walled town opens on your commander's word. | Your own commander |
| `FC_CQ_HEIR` | His father's place | Win a war with the next man of the house. | Your own commander |
| `FC_CQ_FATHER` | For his father | Beat the man who once beat your commander's father. | Your own commander |

## Pictures

Each honour is struck as a coin (`src/ui/conquestNummi.ts`, R762): gold for a war or a world, silver for a great battle, bronze for the road and the commander. Steam asks for two pictures of 256 by 256 for each: they are in `docs/steam/honours/` as `<API name>.jpg` and `<API name>_locked.jpg`, and `node scripts/steam-honours.mjs` makes them again after a change.
