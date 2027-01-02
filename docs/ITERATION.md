# The iteration loop (the user's standing order, 22 December 2026)

Keep going without asking, for at least twelve cycles. One cycle:

1. **Complete QA**: every start, every tab, desktop and phone, light and dark, long games, saves; text, history and logic.
2. **Fix** everything the QA found.
3. **Fresh ratings** by outside raters who have not seen earlier scores, compared with the best games of the kind.
4. **Three passes of fixing and improving** on what the ratings say, worst first.
5. Full suite, sim after gameplay changes, release, one push. Then a brand new cycle.

**The direction (the user, 23 December 2026):** "i dont want a reading simulator game, especialy if you're reading the same bs all the time". From cycle 8 on: less to read, nothing told twice, more to do. New work is judged first by what the player does with his hands, not by how many scenes were added.
- Reading: at most 700 words of windows in a game year (cycle 7: about 1,000 to 3,000), 45 words in an ordinary window, at most one window in an ordinary month and most months none.
- No window comes back in one life with the same words. Things that must recur (elections, trials, battles, market days) are played, not read.
- The big occasions are games: the debate and the court, the battle, the canvass, the races.
- You act by clicking people and places.

**The target (the user, 23 December 2026):** the game will probably be listed at $20 next year. Aim for a value above $50 to buyers, with a high share who would buy at $20 and a low refund rate. At cycle 7: trend $23.50, price named $18.67, 34% would buy at $19.99, 9% would ask for a refund. Working marks for the last two, set by the lead: 70% or more, and 5% or less.

Balance tuning stays on hold. Keep pushes few (each can send an email). It is an RPG, not a strategy game.

The user has approved keeping `main` current: after each finished cycle push the same commit to `main` too.

Commits are authored as HoldenCole (`git config author.name` / `author.email`, the GitHub no-reply address; never the private one). Set it again in a fresh checkout.

| Cycle | QA defects found / fixed | Ratings (overall) | Price test (average of three buyers, docs/PRICE.md) | What the three passes did | Commit |
|---|---|---|---|---|---|
| 1 | 120 numbered (Empire 44, Republic 33, screens 28, rules 15); all merged with the unseen-scenes sweep; suite 3,000 of 3,002, the two failures were test faults | RPG player 6.5, historian 6, interface and Steam 5 | $10.33 | 1: title screen, new life in steps, menu, keys and controller, notes; family tree, wide pages, Forum and dark maps; truth gate; dated things; conversations. 2: the whole cast drawn as living faces, the face editor, battles, trials, elections, triumphs and funerals on a full-screen stage, eleven days of history staged, old age and handing over the house. 3: a freedman's life from the first day, daily life by period, choices told in words with odds and money in figures. Suite 3,253 tests, crash check 60 games, all pass | the "Cycle 1" commit |
| 2 | four testers (Republic, Empire, screens, rules); the confirmed ones fixed before the ratings | RPG player 6.5, historian 7.3, interface 6.5 | $12.33 | 1: the everyday screens: calendar and ranks as text, plain words in place of boxes, the marriage shortlist. 2: scenes know who the hero is; a second telling in other words; the family's lives over years; close deaths and turning points as scenes. 3: the Senate's day; eight famous events lived from inside; history kept on its dated course until the player changes it. Suite 3,518 tests, crash check 26 games, all pass | the "Cycle 2" commit |
| 3 | four testers (Republic, Empire, screens, rules); the confirmed ones fixed before the ratings | RPG player 7.5, historian 7.5, interface 6.5 | $14.50 | 1: the count held tribe by tribe with the result last, people in place of squares, weddings and great moments as full scenes, results as separate facts, true colours. 2: scenes know the hero's rank (an emperor's days, a poor man's days); a plot against the emperor built over months; long stories for patrons, rivals and friends; a look back at forty; a fall in several scenes; what is said at the grave. 3: a passed-over man's year returns to the real lists; Gaul and Palmyra, the emperors of 251-285, late offices; opinions on hover, arrow keys through actions and decisions, right backdrops, the governor who really followed. 3,759 tests in 506 files, all pass; crash check 26 games, all pass | the "Cycle 3" commit |
| 4 | four testers (Republic, Empire, screens, rules); the confirmed ones fixed before the ratings | RPG player 8.5, historian 7.5, interface 7.5 | $15.33 | 1: the turn of the month as a page of its own; small faces fill their frames; pickers by keys and controller; figures that show what changed; new pictures for everyday places; long tellings with the answers beside them; a shorter first page. 2: taking the throne as six scenes, a boy emperor and his regent, an emperor's own days; the one left in slavery, exile, the conscript's camp. 3: real emperors and consuls to AD 455 with the sack of Rome lived; offices, trials and the Senate's business by age | see the log |
| 5 | four testers (Republic, Empire, screens, rules); the confirmed ones fixed before the ratings | RPG player 8, historian 8, interface 7.5 | $17.33 | 1: a question put to each life and answered over years, the heir raised by choices, captivity and the late years with a cast, a province year as one story, sources under dated scenes, pictures down the side of a window. 2: the first two years of every age and birth, with somebody plotting against a young man; the soldier under the emperors in a fort of his own; the man who is there sees Cannae, Athens or Abritus himself. 3: the first morning as a moving full-screen scene; the war of 49 to 42 BC lived by side and by place, and a Rome where Caesar lost; annals a grandson would read and a last page to copy; famous men with one face in every life; full-screen scenes that keep their subject in view and obey the weather in the text | the "Cycle 5" commit |
| 6 | four testers (Republic, Empire, screens, rules): 88 plain faults and about 86 small ones; the confirmed ones fixed before the ratings | RPG player 8, historian 8, interface 8 | $20.50 ($18.67 as given, against $15.50 for cycle 5) | 1: 81 new scenes of boyhood; one clock for each battle, and a day already won told in one scene; words that fit nine kinds of birth. 2: the great provinces, late lives and a late empire with its own laws, offices and assize cases. 3: the Senate as a hall of benches, annals told as prose, a tall picture beside each scene, a morning of its own for each of the ten ages; Republican months computed about three times faster | the "Cycle 6" commit |
| 7 | four testers (Republic, Empire, screens, rules): 1 fault that broke a life, 67 plain ones and 83 small ones; the first two kinds fixed before the ratings, most of the third too | RPG player 8.5, historian 8, interface 7.5 | $18.67, against $15.67 for cycle 6 by the same buyers (prices are now given unshifted, see docs/PRICE.md) | 1: the last day, the speeches at the bier and the heir's first morning; the home page as a hall; endings of battles, trials and elections drawn. 2: the West lost by provinces, its governors, gold solidi, the old rites ending. 3: Actium, January 27 BC and the summer of 23 BC; births, weddings, a wife's anger, servants who age, the family after fifty; Italian faces as the rule | the "Cycle 7" commit |

**For Cycle 9's QA, from the history buyer of price check 9 (26 Dec):** lictors with axes beside a tribune; the board of Fifteen named in 140 BC (they were ten); "Cross the Rubicon" on a list of 140 BC; the vote in the Forum drawn on grass; a vote due in three months lost in November; the sacred chickens killing a law a month after it was lost; the Day for the Masks in every life. Fixed at once: "eighty years a lion" said of a man of 35, and the ready-made scenes of 87, 52 and 31 BC under the consuls of 140 BC among men of a hundred.

## Clean-up (26 December): nothing added, only put right
From here the game grows no further; what is there is checked and mended. Three testers played the whole of it (a senator's life, Conquest, and children, soldiers, heirs and the creator): some 85 faults, of which these were the worst.
- A scene played from "Try a scene" about a plot led on into a broken life; it goes back to the title now.
- The page where you draw up your line was squeezed to a strip on a laptop, because a rule meant for the phone had reached it.
- A strongly held town could be left with fewer men on its walls after its land was burnt or more men were sent to it; plundering the enemy's camp cost him nothing in the known world; the wounded who came back, and a taken town's own silver, were not told.
- With letters at 130 or 150% the trial, the election and the debate could not be read. They grow by a seventh at most on a small screen.
- "All forward" at the Milvian Bridge won 51% on hard against 23% for sound play: his answer was to step back, and that day has no room for it. He strikes back now (44%).
- Pictures: people of the city who stood in a camp, a man of the tent with a shield for a head, names cut off under the hall. Words: news out of its order, a siege lost to hunger that had not said so, chronicle lines without a full stop.

`r736` and `r741` compare whole battles with recorded ones. They translate the new wording back before they compare, so they still prove that no blow has changed.

Third round, after the last of three price buyers (fifth version of the day):
- A season won on another man's staff is called a season, not the war; his general learns by himself; no second battle is offered in a war that is on the map; a town taken and taken back in one turn is not told as lost.
- A lost case says so at once. A death is told by its own scene, not first by a line. What was spent in a passed time is told in money. The line that nothing had burned down is gone.
- A creditor who has signed is not threatened with a broken seal. Nobody is sent to win an emperor's ear by way of a pedlar's contest.
- The picture after a battle gives way, so that the button under it stays on the page.

Fourth round, after a long bug hunt (some 90 years of play, five lives) and three fresh buyers. The worst of it:
- Great days settled while time was passed over were written down as the player's own deeds, and paid. They are heard of now, and nothing is won or lost by them.
- A long result kept its first sentences and lost the last, which is where the verdict stands. The end is always told.
- A loan did not say beforehand that it was one; a dead lender came back; a carried law did not tell what it gave; a verdict's figures stood under the wrong house.
- The account of the month left out the interest on a debt. School fees went on for grown men.
- In the training war the enemy threw himself at a player who sat still, some six times a war. Beaten twice, he leaves an army that does not march alone; one that comes for him he still meets.
- A double click on End Month passed two months. On a phone the heading of an election could not be read.
- Short texts that spoke of clients to a man who has none, coins called by a later name in tables, and some thirty smaller slips.

Fifth round, on the second hunter's report (46 faults; 42 mended). Checked: 5,900 tests (two asked for the old behaviour and were corrected), 156 whole lives without a crash (careerist: quaestor 100, praetor 92, consul 58). The worst of it:
- A brother who fell in battle was told as dying at dinner. A usurper was still praised as Rome's own general. An emperor was asked by the Senate to write to himself, and could commend men for an election that was over.
- The day-book, once full, was cut in the middle of a scene: consuls lost their years, and deaths were told twice.
- An evening at home told two figures for one regard. The same mishap spoilt the games twice within a year.
- On a phone: the proofs on the court's table, the walls of a town, the last centuries of an election and the title of a list could not be read.
- In Practice, an answer given within half a second broke the page.
Left as they are: a battle dated by the month in which it was fought, and a cost told beside the gain it bought.

Sixth round, on the third hunter's report (38 faults; 36 mended), and one that the tests found. Checked: 5,900 tests (two asked for the old behaviour and were corrected), 156 whole lives without a crash (careerist: quaestor 100, praetor 92, consul 58), a thousand random clicks on two screens. The worst of it:
- In the known world a capital that was starved out did not end the war: the fallen power played on. A war kept in that state is now closed when it is opened.
- A war by letter never ended for the second player. A war given up before anything had happened cost the commander his silver, his veterans and his letters.
- What a commander will be known for could be missed for good. It is asked again on the page where a war is chosen, in a row of its own.
- New walls could be bought for a town under siege, and the odds at Teutoburg were not those of the road.
- In a life: feasts came in the wrong month, Cannae was fought in September "in Rome", Hannibal stood at the gates before he had marched, and a recruit had scenes about a house of his own.
- On a phone: Menu jumped when an offer to settle stood, and a name at the top of a war map lay under "Ask the staff" and could not be drawn out.
Left as it is: after a reload with two players, the page between them no longer says why it stands there.

Seventh round, on the fourth hunter's report (39 faults in the life, all mended), and a load-order fault that the tests found. Checked: 5,925 tests (one asked for the old wording and was corrected, one recipe had gone stale), 156 whole lives without a crash (careerist: quaestor 100, praetor 92, consul 54), random clicks, old saves. The worst of it:
- A loan could be put off for ever, and it was forgotten when the lender died. Now a man who has lost patience goes to law, the second time the sum is taken out of the house, and a dead man's heir collects.
- The emperor could be chosen as a boy's guardian, and his daughter could be had for the asking.
- A patron who died or grew old was never taken leave of: the farewell was kept back until it was lost.
- A child heir took over his father's patron, his father's schooling and his daughters' weddings, and could speak from the Rostra at six.
- A man condemned to exile was given a procession through the Forum. Another man's office gave a house its wax masks.
- Words: the Annals made a verb of the surname Dives; an answer that could fail was labelled "It does not"; the short telling of a scene forgot who was in it; a debt was handed back as "0 properties".

Ninth round, on what the RPG and history buyers of the two checks of 27 December named. Nothing added. Checked: 5,952 tests (three were wrong about the game and were corrected: one read a scene that the game would have put by, one forgot that a brother may inherit, one asked more of a boyhood than its neighbours do), 156 simulated lives without a crash, old saves, and some 500 random clicks.

Tenth round, on what the casual buyer of the third check of 27 December met. Nothing added. No contest to ruin the emperor who banished you, and a rival who comes to the throne is let go; the contest over debts is only for a man who cannot simply pay them, and its prize says what it is; a creditor comes in the month that the ledger names, not one later; a bridge that is down is down while you are still asked about it; scenes of a man's own step, kitchen and garden wait while he is on campaign; "End it: as good as won" says what the button does ("End it now, and win"); what helps "in the city" is not told to an exile; "0 action unused"; a commander abroad does not "leave Rome quietly". And what the RPG buyer met: a priest's seat that was lost is not empty again the next month; the chronicle says whose deed the end of a contest was, and the year behind you remembers it; two answers named a "he" or a "third time" that only the long telling had; no traits for a child in the cradle; "Weight won it: 3 against 3"; "Three men share your debts"; an answer that the household gave is set down as an answer. And what the history buyer met: in every year whose words differ from ours (218 BC most of all) each cargo and each finished lesson stood twice in the day-book, because the guard compared our words with the year's; the people of a place that is nobody's (Cirta) are drawn as themselves and not as the other side's legions; no captain sails for Spain during the war there, none for Egypt in the winter; the waters of Caere while Hannibal is in Campania; dates and names in seven lines.

Eleventh round, on what the three buyers of the fourth check of 27 December met. Nothing added. A chance scene that is the second half of a story (the cub, the statue, the ape, the lender) waits until the first half has come; a consul of history no longer buys up your debts in a cookshop; the great battles, lost or won, stand first on the page of the new year and in the annals, and their sentences are all in the past tense ("would not spoke to each other"); a law lost is told once in its year; no alchemist and no pet mullets in 218 BC; six mules cost more than six denarii; wine that the day-book calls cheap is cheap in the market contest too; the better outcome of a risky choice is not headed "It fails"; what the household answered reads as a sentence; a quotation keeps its full stop inside; the slum has a kitchen for a picture and not a library; reaping only in the summer; "Battles won: none fought"; the man against you in a debate is never one who spoke for your side. After the full run: a friend abroad with nothing to say sends no empty letter; the Republic page and the map name a war beyond the provinces; the speaker on the platform keeps their head, and on a phone so does everybody who stands high in a picture.

- Market news came out of its season, laws and public readings carried names of a later age, and invented candidates had held offices at eleven.
- A plan that had not begun could be spoiled for ten influence. The debts he had settled for two years were called in again after one.
- A rival made for the first quarrel became head of his house over an aedile.
- The page of a people's bill offered the walk to the left and the right of the House. It asks where he stands, and asks nobody about his own law.
- Seals, children and errands were told of the wrong person, or twice: the widow signed as "he", daughters were "the boy", the shouts of one vote came round again.
- Short tellings kept a line whose sense had been cut away. Fewer than a dozen words are no longer cut, and the vote on Gabinius' law says what the law is.
- The source of a scene stands under it once, and a praetor of AD 303 is no longer sent to Cicero.

Eighth round, on the fifth hunter's report (50 faults, all but two mended) and what three price buyers named. Checked: 5,946 tests (two asked for the old behaviour and were corrected, two recipes had gone stale, and one found that a choice had lost its odds), 156 whole lives without a crash (careerist: quaestor 100, praetor 92, consul 58), random clicks, old saves. The worst of it:
- A creditor who said that he would ask again in a year came back within months, and the suit he brought had nothing to do with the loan and outlived it. It is over the loan now, and ends when the loan is paid.
- A will was carried out before the man had died. A man who died in Gaul lay in his atrium in Rome.
- "Prop it, and rebuild that side" was paid for the tenement and mended whatever he had bought first. An answer that could cost him the whole building warned of popularity only.
- A man in chains among the Goths swore to the new emperor in the open. A baptised Christian was asked for a second ox, and a governor without legions was given soldiers' scenes.
- Gladiators fought in AD 440. Pop-up lines and the month's page did not go by the names of their year ("Hispania Ulterior" for Baetica).
- January's news stood under "The year behind you" and was told again a year later. The Annals told one death three times.
- Goths had the names of Gauls, and Sarmatians those of Palmyra.
Left as they are: Rausimod beaten before he has crossed, and a slogan of the Saturnalia that is told twice in the Annals.

## Three additions (27 December), in the user's order: battles, great works, cities

- **Battles in your life (R843).** Nine great days are fought from the post he holds in his career: Cannae, Zama, Pharsalus, the Metaurus, Aquae Sextiae, Carrhae, Pistoria, Bedriacum, the Milvian Bridge. The written answers and "Settle it" stay.
- **Great works (R844).** `engine/opus.ts`, `data/opera.ts`, `ui/opusGame.tsx`. Eight kinds, five grounds, four parts that each rest on the one below. Load a part before the mortar under it has set and it may crack or fall; the odds are shown. A rival builds across the way and his next step is told only by signs. Hurrying is quicker and falls half the time; careful play earns more dignitas; the builder alone finishes late. "Endow a building" is still one press. Can be tried from the title.
- **The city (R845).** `ui/cityHills.ts`. The picture on the Actions page has depth: hills, river and bridge, the landmarks of the year, his own works on their ground (press one), the one in hand as far as it stands, and people who move on a sheet of their own. The Forum view shows the same buildings. A shrine does not count towards "A Name in Stone".

## Repairs after the twenty-second price check (28 December, R851 and R852)

- Odds: the soldier's contest showed the chance of today and was settled when the other man had had his month (66% shown, some 35% true). It shows the second now, and a test plays 260 lives to compare. A gain that the limit forbids is written as that, not as "He does not 40%". The evening on which a man has what he wanted of his life was answered by his household.
- History: Rhone, Alps and Ticinus stand in the day-book of 218 BC; no comic chance in the month of a great defeat or the next; Hannibal calls nobody out; Philip's Macedon is known in Rome before 217 BC; the scene of the siege of Athens has its own date; the festival year has no holes.
- Screens: a tablet's top bar is one line; a siege's words can be read over roofs; a centurion in his tent wears mail; an unanswered question comes up before the turn is ended.
- Left for the user to choose: fighting by hand on Easy is still harder than "Settle it" (tuning is on hold), and the larger wishes on the price page.
- The small scenes go round among the same few men in three scenes of five; it had been fewer than half, which is less than was meant (R853). Two answers are worded so that the annals can be understood years later, a plot says that nothing else begins while it runs, and "Keep him, and begin" says that it begins.

## Repairs after the twenty-third price check (28 December, R854)

- Told in short: fourteen scenes at a dinner lost what the answers speak of when they were shortened; each has its own short telling now.
- Elections: a poor chance comes with its reason (who would take the last seat, his strength and yours, and in what you are furthest behind). A tribune who never was quaestor may stand for it as his next step; the page had said that nothing was open to him, and that the next was "Quaestor, in 140 BC", in 140 BC.
- History: Metellus Pius is chief priest until the middle of 63 BC, then Caesar; no British tin from the first year of the war with Hannibal; a lyre for a lute; provinces are named as they were called in the year; a law thrown out is not brought back by another man within twelve months.
- Contests: a father woos for his daughter in words that fit; in his own case he walks with her himself. Nobody can leave Rome for a year while he is on trial.
- Screens: the buttons after a great battle stay on the screen however long the account of the day is; those who "break, and run" run in the picture too; the teaching hand does not lie over what a town is worth.

## Religion: a check of everything, and more of it (30 December, R860–R864)

- Two testers went through every religious scene and rule. A man who lapses or converts now leaves or enters the Church in one place, so orders, offices and patrons follow; persecution is asked one question everywhere (is he hunted, here, this month); an heir has his own faith; a vow belongs to its own war; the emperor's change of the state's god pays once; prodigies are a scene every six years at most and a line in between; only pontiffs stand for chief priest.
- Bishops of Rome by name, with what a man can ask of them; 18 laws on religion with their date and maker; 44 seers, teachers and saints where they were in the year they were there; prophecies that are kept and come out or do not; speaking of the faith to one's own; a house church; missions; kin taken in a persecution; five great days.
- Mostly actions: a scene comes the first time, and a line after that, never the same one twice running.

## Where you are born, and of what people (30 December, R870)

- A new life now has six pages: the age, the birthplace (a map; Rome is chosen already; 22 other towns, each only in the years when it stood and a man of that birth could come from it), the family (its rank, how old you are, what your father was, what sort of boy you were, what he left you), the person (the face and body), the nature, and the life.
- What it changes: abilities (Italy +1 and +1, a province +2 and +1, each answer +1; Rome gives influence and popularity instead); votes from your own town at every election, and what Rome thinks of people from there, which fades by AD 193; your home on the map, your first language, the odds of a Christian family.
- What comes later: 64 dated days of history that reach your own town (a letter if you are in a camp or a province, a line for your heirs); a first slight about where you are from; somebody who knew your father; the thing that he left you; a war at home; being governor of your own people; and a town that asks you to be its patron.
- One action, the town you come from: go back, speak for it in the Senate, or give it a schoolmaster, a library or baths.
- A game begun with no birthplace (old saves, the bots) goes on exactly as before.

## How the children of the house learn (31 December, R871)

- A young man abroad when his city shuts (a war, a siege) comes home with what he has learnt, instead of paying for lessons nobody gives.
- What parents and a tutor teach at home stops at a ceiling that depends on the teacher; what is over goes to the child's weakest side. A child was often a finished man at eleven.
- Grown sons go on learning, as the men of other houses do; before, they stood still from the day they put on the toga.
- A master is asked for only where he does not dislike you, and the page says what a slave tutor in fact does.
- Teaching at home lasts until seventeen, as the words on the page had always said.

## Roads for the children (31 December, R872)

- Each child from six has a page of its own (from the Family page or its own page): what comes easily, what it wants, its road, its lessons, its teacher, the one it follows, its work, and its life so far.
- Six roads for a son (the Forum, the legions, the law, land and business, the gods, learning) and three for a daughter (learning, a great house, the gods); in a Christian house the gods are the Church. Four steps on each, by a name from 0 to 100. A daughter's schooling goes on past grammar on her road.
- A teacher at home (7 to 17): three men to choose from, each with a subject, a skill, a wage and a fault.
- A man to follow (15 to 26): one of three great men, by odds, or somebody who takes anyone for a fee. Eighteen months, or two years with an army and out of Rome. He gives skill, perhaps a trait, a friend, and a man on the other side who minds.
- Work for the house (from 16): ten kinds, looked at every half year, that go well or badly by odds that are shown.
- What the child wants: his road pleases him, another costs his goodwill and is slower. A change of road costs half his name.
- The heir brings his name, the one who taught him and the one who minded; from 45 his road gives a small lasting help, said on his own page.
- Grandsons, and nephews whose father is dead, come of age as sons do. The choice at the toga begins a real apprenticeship.
- Three kinds of scene, each told once in the life of a house and seven months apart; all the rest is done on the page.

## Marriage, tried and mended (31 December, R873)

- Tried by hand and by script: some 500 young men at eighteen at ten starting dates, 28 whole lives, and 56 marriages of up to twenty years by a kind, an idle and a bad husband.
- A humble man under the Republic had nobody of his own station to ask, only great houses at 3 to 35%. He now has four fathers of his own kind each year (a landowner at Arpinum, a potter at Cales, a clerk of the treasury), at about 85%.
- A wife's affection only ever went up: an idle husband had a wife at 99 after twenty years, and nobody was ever left. A year at home without an evening, a present or a question now costs 6, a great love cools a little by itself each January, and she says so before it is too late. After twenty years: kind 97, idle 52, bad −5, and three wives of 21 went home.
- A daughter for whom you find a husband yourself is no longer married on the spot: she can be asked first, a day is set, and the wedding is lived through.
- Two older faults met on the way to that wedding: a promised man could be married to somebody else in the January round of the other houses (a quarter of those over 24 each year), and the day itself waited for a month in which nothing else happened, which in a busy year never came.
- Not there yet, and offered to the owner: a courtship before the asking, a betrothal of your own, and matches made in boyhood.

## Courtship (31 December, R874)

- A free man of eighteen or more can go to the races (in the months of the games), to a dinner or to a temple, and speak to one of three women there. After that she has a page of her own: visits, letters, presents, the garden wall, her father, and asking.
- She loves two of eight subjects and cannot bear one, and he finds out by trying. The clue seen on the first day belongs to one of the two.
- About two courtships in five bring another man, with a suit that rises every month. He can be asked about, faced, or sent off by her. At 100 she marries him, unless she loves the player.
- The odds of a yes are the old odds (his house against theirs), and her feeling, her father, and the rival on top, all shown.
- A yes is a ring, and the wedding is three to five months later, never in February or May. A man who asks a house outright gets the same ring, and has those months to get to know her.
- Seventeen scenes, each told once to a house.

## Nobody's son (31 December, R875)

- "Orphan" on the family page, and "Who is left to you? Nobody" under every other birth but the heir and the freedman: no money, no house, no callers, no relatives. A ruined patrician keeps only the name.
- Four things that may have become of them (a fever, a fire, the sea, a man) and four who may have taken him in (a friend of his father's, the house of orphans, a coppersmith, nobody). Each home gives different lessons free, and different scenes.
- He begins at sixteen or at seven. As a boy he can earn a few coins, and be seen at something once a month. At 45 of 100 a senator who is known for that very thing asks who he is, and may pay for Letters, Grammar and Rhetoric; at 80 there is a prize to stand up for.
- Later: the boy who was there with him comes back, so does the place, and so does what became of his people (one of the four is a living sister). There is a stone to put up, and an ambition, From Nothing.
- Rome had no public orphanage. The house is a widow's, by the Milk Column; from Trajan on the emperor's list of children; from 313 the bishop's.
- Scenes about a father's shop, a family tomb, an aunt or a brother at the farm are not told to him, and lines that named one of them say something else.

## In a general's tent (31 December, R876)

- "Join a General's Staff" was a month's lesson in Rome at seventeen. It is now a real governor, in his real province, for as long as he has it. An orphan may go at twelve; everybody else at seventeen, as before. The chance is shown for each general.
- The boy has a place in the camp and four things to do there: do something for the general (the horse, the stores, the door; the letters if he can read; the scouts from fifteen), ask the old hands (five teachers, each of a skill; the clerk also teaches a boy to read), ask for a post, or go home.
- One number: his name in the army, 0 to 100. At 45 he is given a charge of his own, with better odds and pay. From 60 he may ask for a post. At 100 it is offered.
- Fifteen scenes, each told once in a life: the first night, a map that is wrong, the watchword, a letter to a mother, salt on the table, a prisoner, a day in the line, and so on. When the general goes home there is another one, who may keep him.
- The toga is put on him in the camp, at sixteen; at fourteen if the army has his name at 100.
- The post: military tribune on that general's staff (it counts as the office), a place in the ranks as optio or centurion, or a letter home. Never before fifteen. A freedman is offered only the letter, and a patrician no place in the ranks.
- While he is out there Rome's scenes and a boy's scenes wait, and only what can be done in a camp is on the list.

## What is done at each age (31 December, R877)

- A boy of eight and a man of sixty had much the same kind of list. Now the list changes with the years, and is no longer than it was at any age. Where a thing has a younger or an older form it keeps its place and changes its name.
- Seven to eleven: play at judges, learn to swim (four days in the water, once) and then to ride, run wild in the city, teach a bird to say one thing.
- Twelve to fifteen: carry his father's or guardian's messages, sit beside him in court, ride and hunt (a boy with no hall: the young horses at the stables), serve at dinner and listen, go out at night with his friends. A boy with nobody gets to the front of the court by himself.
- Six scenes come out of these, each once in a life: the prisoner, the bird's word, the day it speaks, the seal, the boar, the statue.
- Sixteen to twenty: six groups of actions come on to the list one at a time, each by something he has done or by his age, whichever is first. The end of the list says what is still to come and how to get it. It is only the list: nothing is forbidden. "Show all" and a row in the settings switch it off, and saves from before have it off.
- From fifty-five: arms, rhetoric and the Lupercalia go; so, later, do a staff post, a war, a sea voyage and a first calling. In their place he teaches a young man, settles a quarrel, speaks early in the Senate, gives his son part of the house (the accounts, the callers, the letters), and puts one thing in order a year.

## The young ages and the orphan start, played through (31 December, R878)

Twelve lives were played month by month and every line read: orphans of seven in each of the four homes, an orphan of sixteen, and ordinary boys from seven and twelve, some of them on to twenty-one. What was wrong, and is not now:

- **Money.** Every plebeian boy came to his toga about 3,000 in debt whatever he did, since the house was charged against a purse with nothing coming in. The shop now pays for bread and rent until he is a man. A ward's run-down property is repaired by his guardian out of the estate.
- **An orphan's words.** Scenes gave him a guardian, a nurse, a bed, four flights of stairs, a neighbour's boy. Each of the four homes now has its own words (`data/houseWords.ts`), and an orphan man has no guardian either.
- **School.** Scenes in the schoolroom came to boys who had never been to school. They wait for it now, and the Actions page puts "Letters first" at the top for a boy who cannot read. Four new scenes fill the last years before the toga, which had run thin.
- **Friends.** At five friends the game with other boys was shut. He goes about with the ones he has, in their own words.
- **Things that said nothing.** Enrol and "Make Yourself Stand Out" now say why they are shut. The man who pays for schooling no longer offers to pay for what is learned already.
- **Grown men's choices for boys.** Bringing a Christian before the magistrates, three answers to foreign visitors, a night thief in a house he has not got.
- **The same line too often.** Three to six lines more for lessons, rest, odd jobs, play and nights out.

`tests/young878.test.ts`.

## Battles that can be understood and won (1 January, R880)

The user lost every battle in Practice and could not see how to win. See "Practice" and "Who fights well wins what he was told" in `docs/CONQUEST.md`. In short: three rules taught before anything is asked, the way to win stated on the first turn, officers to ask, an honest chance, and less luck. The same holds for the battles, sieges and sea fights of a life.

**The front rank (R881).** "It should be obvious which person you are and what you're doing." He stands a step before the two beside him, larger, in a cloak, in a red ring, and is called You; the other two have their names over them. For a second after each choice the picture shows him doing it (`POSE` in `ui/rankArt.ts`), with who was hit, and the line under it begins with what he did. `tests/r881.test.ts`.

**The other lessons (R883).** "We need to fix the other practice sections as well." Towns, walls, the sea and single combat had the same faults: no word on how it is won, hints that lost more than they won, and two men with no sign of which one was the player. See "Practice" in `docs/CONQUEST.md`. Two great battles played from the losing side (Cynoscephalae and the Milvian Bridge) had become too easy through R880 and were weighed anew.

**What he did, not what he answered (R884).** "In an actual battle the outcome is what matters." The front rank lesson is now a whole fight first, then the hard moments; each is judged by who was killed, who was saved and what it cost, and "better" is a word at the side. Health stands over every man in the fight. Kills and men saved are kept for life (`engine/manus.ts`), earn names, and the names help him to lead and to save. `tests/r884.test.ts`.

**He learns by fighting (R885).** "Skills, odds, and signals can get better the more you fight and the more victories you have." A fight is one point and a victory one more, times the pace chosen at the start (none, half, 1, 2, 3). At 3, 8, 15, 25 and 40 points he takes a step: martial +1, +2% in every fight, the enemy's false signs 15% rarer; from the second an open guard no longer fools him. His next move is still shown to nobody. It is this man's own: an heir begins again. A save from before has the pace of 1.

**A boyhood that is played (R886).** "I played 7 - 15. It was just boring." It was 108 months of End Month, each needing two presses, with nothing to win or lose. The head of a boy's page is now his street: six places, his own band, and a boy who leads the others. Once a season he goes out and takes a place in a race, a dare, a fight or a game of knucklebones; the other boy comes for his. Four places open the last one, and whoever takes it is king of the street, then of the quarter (from 10), then of the boys of Rome (from 13). Time goes in seasons: 27 turns in the browser from 7 to the toga, 36 games, 10 text windows. Choosing well wins 55 to 80% of games and choosing at random 17 to 40%. The boys who ran with him become clients, and a rival of good house remembers. "Live it month by month" gives back the old way; the bots and every man of 16 are untouched.

**The people of a boyhood (R887).** "Very little interaction with people and very few events", "only three or four things a month", "you had to click things like three times". Every season four people or things are now about on his page, each with a face and a line or two, and each is answered with one press where it stands, at no cost in actions: 128 of them, none told twice in a boyhood, some coming back to him later. Twelve people remember what he did. Those who like him do him a favour now and then (pies that heal the band, a look-out on the roof, a trick with the sword, a day's pay), at the cost of a little of their liking; those who would do anything for him leave him something at the toga. A skill comes of the street four times at most. On the Actions page a boy's actions are done in one press, and he plays with the boy he is nearest to unless he chooses otherwise.

**Action points, and the road of a life (R888).** "A bank of action points and different actions cost different amounts and then you can accumulate", "something that pushes you to a certain career ... maybe the war". A month now brings six points and what is not used is kept, up to 24; a word with a friend is 1, a day's work 2, a case or a banquet 3, the great things 6, never more than a month brings (`engine/puncta.ts` holds every price). In the state they are still counted in days' work (`player.actionsLeft`, 1 = two points), so old saves go on as they were. Where a thing can fail he may put 2, 4 or 6 points more into it, for 15% each, on the Actions page, in the ring in the city, and in his street. A routine leaves alone what he tells it to keep. And there are five roads (the legions, the Forum, trade, the gods, the people): days that turn him, the war before all others when Rome is at war (`data/vocatio.ts`), three in a boyhood and again for a grown man; what he does himself draws him too; at fifteen somebody comes and makes him an offer. On a road its own actions cost a point less, the way in is free once, and three steps on his page are paid in points and standing. He may take another for 6 points. `tests/r888.test.ts`.

**The people who bring him up (R889).** "Special activities like meeting peers, tutoring, actual interactions with a guardian, being brought under someone's wing if you're an orphan, being brought into someone's household if you're a high-potential orphan." On a boy's page stand his guardian, a teacher, the man whose wing he is under and two boys of other houses, each with a face and how near he is (0 to 100). A day with one of them costs 2 points, once a season, and is played in three moments: nerve, warmth, wit, work or questions. Everybody likes two of these and cannot bear a third, always the same for the same man; the odds are a guess until he has tried it on him, and true afterwards. At 30, 60 and 90 each does something that lasts. He can ask his guardian for money, a teacher, the accounts or days off. An orphan sweeps for his lessons, is taken under a man's wing from eight (others from ten), and is asked into a great house once he has been noticed (50), is very good at something (10) or is dear to that man (50): he lives there, his schooling is paid, in about one life in three the son of the house hides a silver cup and lets him be blamed (until the son is won over and owns up, the master grants him nothing and will not give his name), and at the toga he may take the name of the house (true adoption, his own name kept as -ianus). The words are `data/alumnus.ts` (38 days), the rules `engine/alumnus.ts`, the page `ui/alumnus.tsx`; `tests/r889.test.ts`.

**A month at a time again (R891).** "No it still needs to be a month at a time but just more to do that month and more action points to actually accomplish things." A boy's turn is one month, some 108 of them from 7 to 16, as it was before R886, and each brings ten points (a day's work is still 2, the bank still 24). Each month has one to three people about (some 60 new small scenes), two outings in the street at 2 points each, and **things he is working on**: 24 of them in `data/incepta.ts`, five goes each, 2 or 3 points a go and one go a month, some with odds; a go that fails is tried again, and the fifth brings something that lasts. The days with those who bring him up come every fourth month with each. A place the other boys hold is first taken from them and only the second win makes it his; he is old enough for the quarter at 9 and for all Rome at 11; and a king of the street gets somebody new to fight, harder than the last, but a crown is paid once. "Live it month by month" is gone, and a save that used it is given its street back.

**Something to do with it (R892).** "I volunteered to serve in the legion but it makes no sense because once you max out the renown and people's opinion there's nothing to do … there were no battles, no one ever took me under their wing … no way to practice fighting … no one ever covered my courses … no one tried to betroth me." Causes found by playing lives through: a post without a war had no fights and no campaigns, so no rank could ever come; a volunteer could be sent to a quiet province while Hannibal was in Italy, and under the Republic a plain man could only join at the outbreak of a great war; scenes on a general's staff never fired in years BC (a month default of −99); regard, bond and a name with the army could only be filled up, and bought nothing. **The ranks** (`engine/castra.ts`): a fight of his own every three months in a war and every four in peace, about 20 days on which he decides something, and a list of what regard and the bond of the tent open up once they are high enough, asked for at no loss and with a wait before the next time (a raid that he leads, in three steps; a place on the roll; double pay; the war next door; a tribune's place; a song; seven men at his side). **The staff**: battles every season of a war, a ladder at 20, 35 and 75, six more scenes, and five things that he may ask for when the army knows his name. **Wooden swords** (`engine/palus.ts`): twelve men to beat, one bout a month from seven years old, each +1% in every real fight for life. **Boyhood** (`engine/puer.ts`): some 24 days of decisions of which a life holds about three in four, a great man's offer at eight for a boy who is good, a senator who pays for a poor boy's school, a point a month and dues for the king of a street, and the boys of the street as men to call on. **Marriage** (`engine/proci.ts`): a house comes to him from eighteen on, at home or by letter.

**Thirty-two lives (R893).** "Please do playthroughs of the game where you do different lifes and check for things not firing, flat playthroughs, too much repetition, too few things for lower level people to do" and "something to check is sending a freedman abroad because i did this and never heard from him again." Thirty-two lives were played by script (`vita3`), ten stations and every start. Nothing broke. What they showed, and what was done:
- **The freedman.** He wrote when the dice let him: 8 to 20 months of nothing, and his yearly money was one line of the log. His first letter now always comes within three months, no silence is longer than about a year, and his first money is a scene that asks what to do with it. The Estates page says where he is, when he last wrote and what he has sent, and he can be written to, sent more, told to keep the profit in the business, or called home (`institor_tell`, `ui/procul.tsx`).
- **A plain man** had a gentleman's list. He has a section of his own on his page: three days' work a month out of fifteen, never those of the month before, each with a skill, odds and pay; a name in the street (0–100) which opens eight things to ask, from the slate at the cook-shop to a shop of his own, and asking takes nothing from it; and sixteen things that happen on the stairs, nine of them in any one life (`data/plebs.ts`, `engine/plebs.ts`, `ui/plebs.tsx`).
- **A calling** was one line of text. Each of the nine now has five cases, once each in a life, which come when a month is given to it or about twice a year by themselves (`data/negotia.ts`, `engine/negotia.ts`).
- **A prisoner** could do nothing for two years. He can win the guard, learn the language, keep his strength, look after the others, talk his price down, and choose his own night; what he makes ready is added to the odds of every escape (`engine/cella.ts`, `ui/cella.tsx`).
- **Told too often:** six tellings of each step of a race instead of three, and none again until all are heard; four of the briefing, six of the way in and nine of the way out of a raid; five of a loan asked back, which a man without money can now work off; five of a freedman's luck, never within three years; the font is not offered again for five years to a man who put it off. The poet, who had not come once in 4,000 months, comes. To get a tent-mate off a charge no longer costs regard.
- **After it:** the ten poor lives again: empty months 291 → 224 of 2,268, and no life with a calling goes without something at work. `tests/r893.test.ts`.

**An exile's days (R894).** The lives played again after R893 showed one more man with nothing to do: an exile had four things open to him for years together. He has a section of his own now (`data/exul.ts`, `engine/exul.ts`, `ui/exul.tsx`): five things a month, others on an island than in a free city or at a king's court (write his book, teach, plead for the town, keep a table for Romans, go out with the fishermen, mend the cistern, play dice with his guard); how much Rome speaks of him (0–100, and the higher it is the slower it climbs), which opens money from his friends, his house kept together, his book read in Rome, and a year off the exile at shown odds, asked for at no loss; and eleven scenes, six in one exile. Ten exiles played through: 12 to 16 things open each month, home one or two years sooner for a man who works at it.

**Quiet months, the market, doors that open, cards, and "always" (R895).** "fix the quiet months and market day too. Then for big events, big decisions that become avalable (running for an office) there should be popups. We need a hovering UI to explain some decisions. We also need each action to come with a "always do when available" button."
- **Quiet months.** With the page's own pacing one month in three was empty (R893 measured the engine alone, and said one in six). After a month in which nothing came, whatever has not been read yet may come (`quies.ts`), chance is certain from the second month on, and a long life that has used up its sets is given another (`fortuna.ts`). Nine lives: about one month in seventeen is empty, and two in a row are rare. `tests/r717.test.ts` holds the new pace: about one window a month.
- **Market day.** Twelve scenes of its own, once each (`data/mercatus.ts`, `engine/mercatus.ts`), between the old kinds, which are no longer told again. When a life has had it all, going down is one line and a small gain.
- **A door opens** (`engine/ianua.ts`, `data/ianua.ts`). An office he could win (15% or more after a full campaign) is offered in a window while the names are taken, with his chances, and he can stand there and then; it is asked again only when his chance has grown by ten points, and never if he says so. Great decisions and ten first openings (a calling, a board, a staff, a command, a priesthood, a great work) are told once. Only games opened by the page have it.
- **Cards.** Resting on an action, a decision, an office or an answer shows what it does, takes and brings, which skill its odds rest on, and what the words mean (`ui/cards.ts`); on a phone, a finger held on it. The skill is heard from the sum itself (`effects.ts` WATCH), and not named where the sum does not say.
- **Always** (`engine/mos.ts`, `ui/mos.tsx`). A switch on every action of the month that can be undone: it is then done as each month begins, with its points and money, with the choice once made or each in turn. It rests when he is worn out, and pays nothing that would take half his purse.
- **Found on the way:** the poet could come again and again (lost from the once-in-a-life list in R893); an officer's battle had three openings, and has eight; a governor's dinner with the silver had one telling, and came ten times in a life (six tellings, each once); the Guide still spoke of three actions a month.
Repeats taken out at the same time: the freedmen's days are asked once and then go on as he said (again after ten years, or when the men are others); four ways to find a bailiff out, four to be hissed in the Circus, three for each thing that goes wrong at the games. `tests/r894.test.ts`, `tests/operae.test.ts`.

## Nine years before Hannibal (31 December, R879)

A boy of the Hannibal start can now begin in 227 BC, at seven, with nine years to grow up in before the war finds him at sixteen. He may still begin at seven in 218 BC. It is for boys only, orphans too: grown men begin in 218 BC as they did.

- **The years are the real ones.** Consuls, censors and chief priests from 227 BC; the kings of those years abroad; the men of the war as boys, or on their way up. The news comes in its month: the treaty of the Ebro, the Gauls at Telamon, Flaminius and Marcellus in the north, the murder of Hasdrubal, the road to Ariminum, the fall of Saguntum.
- **Eight days that he sees himself** (`data/anteBellum.ts`), each once, in its own months: a rower from the last war, the hole in the cattle market, the Gauls three days from Rome, the letter that Flaminius would not open, the armour of a dead king, the road, the first Greek doctor, the men from Saguntum.
- **Two of them are remembered** on the day the war begins: the clerk who told him to wait, and what the old man of Saguntum knew about the horsemen.
- **The war opens in April**, with its own words, eight months before its first battle.

How it is done: a start may have a `boyhood` (`data/scenarios.ts`), the year, words and world of a boy who begins before it; the game keeps `flags.boyhood`, and `begunIn(s)` says when it began. `tests/early879.test.ts`.

**Schooling that counts, and careers (R897).** "You can have a good career and then the education doesn't make a difference … we need new and some "higher level" careers" (the user, 2 January 2027).
- Every course adds to the pay of the callings it bears on, and half as much to how fast a man rises (`SCHOOLED` in `data/professio.ts`). Nothing that was open is shut. Measured over twelve years: an advocate or a jurist with his studies earns two to three times what one without them does. A case pleaded by a man of another trade goes better for law, rhetoric, delivery and Rhodes.
- Four new courses (the praetor's edict, voice and delivery, measuring and building, surgery) and four callings that only study opens: physician, architect, philosopher, man of letters. A man who goes over to a neighbouring trade keeps half of what he knows.
- The advocate, the jurist and the four choose their work each month from three that wait ("Take a Case"), each with its odds, what his studies add and what the next course would; now and then a great case, once in a life.
- Thirty-six steps in a career, offered as windows when rank and schooling allow (patron of a town, a seat on the praetor's council, Caesar's seal, Caesar's physician, a public chair). Each has two answers that last. The Estates page lists what he holds and what the rest ask.
- An heir in his father's calling does not read his father's scenes again for 25 years; a second son comes of age in other words.

**Side projects (R898).** "Let's introduce side projects where people can work on side projects, such as writing a book or working for somebody or doing some kind of research" (the user, 2 January 2027).

**Houses of business (R899).** "Let's build out the idea of building a business ... a whole separate thing where we have events and schooling and hiring kids and friends and family members" (the player). A page of its own (`ui/business.tsx`, key B) with a drawn street (`ui/tabernaArt.ts`). Nine kinds in `data/societas.ts`, each with five houses to grow through, nine pieces of work, a scene and something it does for the life outside it. The people are relations, children from twelve, friends as partners, the household, and strangers; they learn by working and can be sent to school. Fifteen links between kinds: a full one between two firms of his own, half of one with his calling or with the trade of a relation or friend. Firms and links make a grade, from a shop to the first company in Rome, which brings influence, clients and votes; eight great undertakings need two or three firms at once. Rules in `engine/societas.ts`, sums in `engine/societasState.ts`, `tests/r899.test.ts`. One firm run well from a small purse brings 250 to 600 denarii a month after five years and 2,000 to 6,500 after twenty. Scenes: one in six months at most, and the same one not again for eleven years.
- Twenty-two of them (`data/parerga.ts`, rules in `engine/parergon.ts`): six books, six questions, six pieces of work for a senator whom the game names, four things made by hand. A boy of twelve may begin some of them.
- One at a time, two sittings a month at most (or "always"), three to eight months. Two turning points on the way, each with three answers that make the work better, worse, quicker or slower; the odds of the last day are always on the page (Career: On the Side).
- On the last day he says what becomes of it: let the city read it, give it, sell it, keep it, take pay or be owed a service. Each leaves an advantage for life, in trials, speeches, ventures, land, health, elections, building or the pay of a calling.
- Now and then a senator asks for work to be done, once in four years at most.

**What three buyers found (R900, 2 January).** Price check 25: $20.00 against $17.33 for the version before it (`docs/PRICE.md`). Put right the same day: a freedman's mother, wife or child who is still a slave is on the Family page and the Overview from the first month with a price, and can be bought at once (`libertusFirst` gives the oath and the price their turn before the story scenes; they had waited a year or never come); a suit at Rome drops when the man sued is in exile; action costs are said in points; the court fee is said as a range; a contest to ruin a man is called seven months everywhere; a bride remembers no fever from before the wedding; gains at the door are green; no steward and no masks in one rented room. Left for later: saved points can end a feud in a month (`docs/ROADMAP.md`, "To fix later"). The rest of what they asked for is R901 to R904.

**What the buyers wanted next (R901–R904).** "Add what they want next. I like the points bank, so let's leave that for now and write it down as a future fix" (the user, 2 January 2027).
- **Real magistrates (R901).** Praetors, tribunes, aediles and quaestors whom the sources name for 218–212 and 63–61 BC hold their own seats, at their own ages where these are known (`data/magistratus.ts`, `engine/magistratus.ts`). Invented men fill only the rest, are of a fitting age (`youngerMen`), and stand in slanted letters in the list on the Career page. It is done with dice of its own (`aside`), so that no other part of a start changes.
- **Trasimene and Cannae for a boy (R902).** Four scenes (`data/cladesPueri.ts`): the praetor on the Rostra, the night after Cannae, the weapons from the temples for a boy from thirteen, and the lake if it was won. In the month of a disaster nobody is out playing and nobody jokes.
- **The boys of the street in grown life (R903).** The rival, the best friend, the girl next door and the master come back, once or twice each, by dice and not in every life (`data/vicusRediit.ts`).
- **A quieter Overview (R904).** A grown man's page has 40 in 100 fewer words and no numbers in the column at the side; one thing to do stands under "What next?", the rest behind a press; what he wants of his life is one line after the first three months. A boy's page asks once how hard he tries, has one button for the next month, and is a fifth shorter on a telephone. Things told twice are told once: the guardian, the blood feud, learning to swim, "More" for a few words more, a refusal in the same words, the middle of an officer's battle. A scene from an earlier life comes back less often. Less strain is green.
