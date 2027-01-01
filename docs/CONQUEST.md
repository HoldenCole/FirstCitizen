# Conquest and the fights: what holds, and what was closed

Conquest is its own game on the title page: ten wars on a map, sixteen great battles from either side, a war of your own making, two players on one screen, war after war with one man, and Practice. The same four fights (field, siege, sea, front rank) stand in a life, where each can be played or settled.

## Rules every fight keeps
- **His next move is never shown**, except in the training war and behind one setting that is off by default ("Show the enemy's next move"). A sign says what he *may* do, and how often; never what he *will* do.
- **He draws his plan by dice**, weighed by his character and by what you have done to him so far.
- **No fixed habit beats the odds that are shown** by more than about fifteen points in the hundred, at any level. `tests/r746`, `r747`, `r748` play such habits (one order all day, one opening, one trick at the wall, waiting, walking away) and fail when one pays.
- **Settling is worth what it says.** Stopping halfway to settle gives no better chance than the fight on the field gives.
- **Nothing is rolled twice.** A fight that is half done goes on from where it stands, after a reload too. A fight that is left counts as left.
- **Numbers on a button are the numbers that are rolled.**

## Closed in December (R746 to R751)
- Field and front rank: free points from the ground, from an hour in the front rank, and from settling late; orders given after the end of a day; odds shown false in some cases.
- Sieges and sea: a truce that bound only him; places left without a watch; fire without pots; ships built that did not count; a hopeless siege told as less hopeless than it is; the feast at Syracuse, where one opening won 85 in the hundred against 62 told (now 69).
- Map and money: saving men, a laurel or a life by going away; letters answered twice; buying in the enemy's turn; a bribed gate at the same price each time (now dearer each time).

## Practice (R749)
Five lessons: a battle, storming a wall, holding a wall, the front rank, the sea. Each shows six to eight signs one at a time, asks for an order, says what the sign meant and what it can mean in ten times, and then gives a short fight. "All signs" is the page to look things up. The lessons are tested so that no single button passes them.

"A battle" begins elsewhere since R880: three rules first, with what the enemy does in plain sight (he rests: press; he comes on: hold; he charges: give ground), and a wrong answer is simply tried again. Then the fight, and only then, for whoever wants it, the reading of signs. Every fight says how it is won on its first turn. "Ask your officers" gives this turn's orders and says why; whoever asks each turn wins about as often as the page says.

Since R883 all the others are built the same way (`COURSE` in `engine/conquest/school.ts`). Taking a town: a ram at the gate, arrows while they throw fire, a guard when they come out, a storm where few men stand. Holding one: men against ladders, fire against a ram, and the wall mended while they rest. At sea: their oars first, the ram for whoever cannot turn, fire with the wind. Before that whoever gave every answer that the table of signs names took one town in ten, for a town is taken by a plan and nobody had said so.

Since R884 the front rank begins with a whole fight and is judged by what came of it (`rankCame`, `wentWell` in `engine/conquest/drillRank.ts`).
Since R885 a war may have a pace of learning (`Conquest.usus`, `engine/conquest/usus.ts`): the tally, and the earlier battles of the player's own man, make his chances better on land, at sea and in the rank, and the false signs rarer. A war without it (older ones, war after war, two at one table, the known world) teaches nothing.

In the first whole fight of each kind, the front rank and single combat included, a red line says "Do this now", with the reason, and marks the button (`ui/coach.tsx`; `wallTips`, `seaTips`, `rankTip`, `tipFor`). It goes by what the player can see, never by what the enemy will do. It stays until he has won one, and can be hidden or shown. After a turn the line says where it was, what he did, what they did and what would have been better; the sums are behind "What they did". An answer that was right by the sign and unlucky counts as read rightly. Single combat has the red "You", the other man's name and his sign over his head, what came of each blow, and a list of what answers each sign. Who follows the advice wins four fights in five (towns, walls, the sea), three in four in the front rank, and two in three against a champion, where he loses one in ten. `tests/r883.test.ts`.

## Who fights well wins what he was told (R880)
A new player won 20 to 29 fights in a hundred in Practice where the page said 60. The reasons: the odds were those of an expert who gives every order; standing firm against men who came on did them no harm, though the button said it was good; and luck was wide. Now standing firm strikes back (in every battle), the general's own right answer counts for more and luck moves less in Practice and in a life (`keen`, `own` in `engine/acies.ts`), and at a siege or at sea the staff see to one place that got no order. Conquest keeps its own weights. `tests/r880.test.ts` plays the table of signs, the officers and the single habits against what was told.

## War after war (R753)
One man and his own bands go from one short war of twelve turns into the next until a war is lost. Between two wars the player takes a trait, one of three spoils (two after the harder war), and one of two wars. The other side has one band more for each war won, two more in the harder one, and from the third war on he plays at Hard. The machine wins about six even wars in ten; its middle run is one war, its best eight. The road has its own saved game, so a campaign that is under way stays as it was. The five best roads are kept.

## After three buyers (R752)
Archimedes at Syracuse, Vesuvius as a mountain with a camp of turf, the way home after a sea fight is won, slower repairs in the yards, and plainer words where the buyers were lost.

## Known and left
- Buying a gate on Hard is about sixteen points better than plain play over a whole war. It costs money that is then missing elsewhere, so it stands as a strategy.
- A finished save file that was copied away can be put back.

## R754: what three buyers stumbled over
- **One chance.** The chance on the map is the chance that the battle opens with, in the snow too: `oddsGoing` (`rules.ts`) reckons the winter march before it is made. The staff, the ? page, the foot and the lesson all read it. The other side's own thinking is as it was.
- **One name.** `shortOf` (`state.ts`): "Hannibal, son of Gisco" is Hannibal everywhere. It is called through functions, never copied: the files load in a ring, and a copy can be empty.
- **At nightfall** the page after the battle gives both strengths (`tale.ts` `atDusk`).
- The news on the map goes to the corner where it covers least; the foot grows when much is said in it; the roof of a town can be pressed; a link pressed while ? is on is followed; the ? on the silver adds up.

## R755: orders drawn on the field
The player's own wish: draw a line for what a body is to do. It works on every field of battle, in a life too, with a mouse or a finger.
- **What a line means** is in `src/ui/drawnOrder.ts` (pure, tested in `tests/r755.test.ts`): into the men before it is Press, back is Give ground, into the next of theirs is a Wheel, along the front is Hold. From the reserve, the general, the slingers and the elephants it says where they go. The hand itself is `src/ui/ink.tsx`.
- **A longer line is a plan** of up to three turns: "Give ground, then press". The rest stays on the field as a dotted line with the number of the turn. When the turn comes it is ordered, and can still be changed before the trumpet. It costs what the keys cost, waits when no order is left, and ends when it cannot be done.
- Drawing never gives an order that the keys do not give. In the first battle, in Practice and with two players a line speaks only of this turn.
- **Ride round behind**, a new order in Conquest's battles on open ground and for Hannibal at Cannae (`Acies.sweep`): horse whose own opponents have run may fall on any body of theirs from behind. A little weaker than the wheel next door, and 16 breath instead of 10. 450 battles by one who sees everything: 81.1% won without it, 81.3% with it. Lives do not have it.

## R756: small words
- A thing there is one of (the elephants, the reserve, the general, the slingers, the riders) goes to one place in a turn. When it is ordered already, the key says "here, and not at the left".
- Each figure beside a siege, a fight at sea and the front rank has its own words behind the ? ("Your army 105": 100 is a full army, at 35 it is broken).

## R757: signals drawn at sea
The same hand (`ui/ink.tsx`) draws at sea; what a line means there is `readSea` in `ui/drawnOrder.ts`, tested in `tests/r757.test.ts`. Into them is Ram, past their side to the open water behind them is Shear their oars, into them and back again is Grapple and board, into the next of theirs is Fall on the left or right, back is Back water, from the second line is Second line here. Of two that are grappled, over is Over the side and back is Cut loose. Fire and the boat that looks have keys only. A line at sea speaks of this turn only.

## R758: honours of its own
Thirty honours (`engine/conquest/praemia.ts`, page and line in `ui/conquestPraemia.tsx`), read from what Conquest keeps anyway; the table and the Steam names are in docs/CONQUEST_HONOURS.md. One that is won is said once, under the battle, war, road or lesson that won it. The hard battle honours are not won by the staff (`Record1.staff`).

## R759: music of its own
All of Conquest used to play to the quiet bed of a life at peace. `bedOf` (`ui/warSound.ts`) makes a bed for whoever you lead, in that people's scale and with pieces of its tune: a slow march on the map, a drum that quickens with the turns of a battle, the stroke of the oars at sea, something lower before a wall, and an end that is bright or slow. How fast the drum goes says how late it is and nothing else: never how the day stands, nor what he will do. `useBed` holds it as long as a page is open; a fight lies over the map and an end over both; nothing of it left gives the music back to the mood of the house. The battles of a life have it too. Loudness (65 seconds of each, rendered): -23 to -26 dB, defeat -29; the old beds are -24 and -27.

## R761: a march is taken back
A press on a town of your own sends the army there at once. The march can be taken back (the link under "End the turn", or Z) while it has cost nothing and shown nothing: no dice, no battle, no news, no place in sight that was not in sight before (`engine/conquest/regret.ts`). Nobody scouts with it.

## R762: honours struck as coins
Each of the honours has a coin of its own (`ui/conquestNummi.ts`), on the page and as two pictures for Steam (`docs/steam/honours`, made by `scripts/steam-honours.mjs`).

## R763: the known world
A light mode beside the wars: thirty-six countries from Britain to Media, three years (220 BC, 42 BC, AD 271), five or six powers, and one battle for a country. A power whose seat is taken loses half its silver and moves its seat once, to a country it still holds; take the second seat, and it falls and its other countries go free. The same holds for you (R769).
- **Where:** countries and powers in `data/conquest/orbis.ts`, rules in `engine/conquest/orbis.ts`, the other powers in `engine/conquest/orbisMind.ts`, pages in `ui/conquestOrbis.tsx` and `ui/conquestOrbisMap.tsx`. It has its own shelf in the browser, so a war and a world can be kept side by side.
- **A day:** `stage` lends a little war of three or four places to the usual rules, so a battle, a siege or a landing is what it is everywhere, by hand or settled. `evening` writes the day back. Call it after every fight that has closed.
- **What keeps it open:** walls want a turn before they are stormed (unless a gate is bought, or you hold Massilia's engineers); bands over the first eight cost silver; a country that was taken pays from the third turn on; whoever holds many countries with one band in each will see some rise; everybody is wary of the largest; no power goes for a throne in the first year.
- **What is not told:** who moves next against whom. Each power draws how bold it is, whom it cannot leave alone and how it likes the sea, and the page never says so. The odds of a day are always told.
- **Nobody is called to a lost garrison:** a town of yours with no army in it, whose day stands at 8 in a hundred or less (or 95 or more), is settled and told in one line (`decided`).
- **Measured** (the machine in the player's place, 12 games a power): about one in eight won on Middle, one in four or five on Easy, hardly any on Hard; a win takes 11 to 50 turns, most often 20 to 35.

## R764: call it off, and how the signs were read
Whoever came to fight may still leave before the first blow ("Call it off"): nobody is lost, the turn is. After each turn a leaf beside a body tells whether its sign was read well, and the end of the battle counts them.

## R765: the odds are a man's
Three buyers lost by hand what the staff said they would win: the odds had been measured with the machine that weighs every order. Now they are those of a man who reads some of the signs.
- **How:** `HEAD` in `engine/conquest/augur.ts` lowers what is promised below the fair general; `MAN` in `pugnae.ts` makes the enemy of a great battle weaker for the same promise. A life's battles are untouched (`foretold(..., false)`, and the fingerprint in `tests/r736.test.ts`).
- **Measured, wars on Middle, told about 52 in 100:** plain answers to every sign win 38 to 49, half sound orders 50 to 65, the machine 65 to 76. In the great battles the plain answers stay about 7 to 25 below what is told, and the machine 15 to 24 above it; some sides (the losers of Zama and Cynoscephalae, the Gauls at Alesia, Antony at Actium, both in the Teutoburg Forest) are hardly ever won without the rule of their own.
- **Cannae and Alesia** are won by what won them: the men packed in the hollow tire, the staff count the hollow as a gain, and a wall does not fall under the horse that has come down behind the ladders. At Actium the sails are seen before the wind turns.
- **An ambush** finds about six in ten at rest, not all of them always, and costs one silver more each time, up to three.
- **A bribed gate** opens a town on the day the army comes. A capital keeps half its wall, and wants its turn.
- **A siege can be broken off** from the second round: a battle lost, at what it has cost so far.
- **After each turn** that moved the chance by five or more, the page says from where to where, and why.
- **War after war** sends a man who was no Roman only where he could have been.
- **How a war ends:** who has no army and no silver for another has lost. The menu says so.

## R766: after a defeat
- **Men who ran come back.** A beaten army that stands in a fed town of its own at the start of its side's next turn gets 14 in a hundred back in every band (`STRAYS` in `rules.ts`), once for a defeat, on either side. Before, it was hit again the next turn with nothing between. Whole wars played by the machine come out as they did (648 against 642 of 1200 won); a side that settles every battle wins about four in a hundred fewer.
- **At sea** "Shear their oars" says that it is good against ships that wait or board. Measured on one pair of ships, it and fire are the two orders that beat a boarder.

## R767: another man each time
On the road of "War after war" most ages have one people to fight, and every war was against Pompey, or Decebalus. Now the officers of that people lead first, each once before one comes again; the two wars that are offered are never against the same man; and the great man himself comes with the harder war, by a throw of the dice after the first and always after the second. Who leads is in the code of the war (`lead0`, `lead1` in `factum.ts`), in six bits that were empty: every code from before is still the war that it was.

## R768: a sign can be asked about
"What answers it?" beside a sign opens the table of what that sign can mean and which order answers each (`ui/signAsk.tsx`). It tells what may come, never what will. When the orders are spent, the teaching hand points at the trumpet (`stepOf` in `ui/conquestLearn.tsx`).

## R769: what they did, and seats that move
- **What they did:** after a turn a table shows, place by place, what they did, what you did and what would have been better (`ui/howWent.tsx`, rows from `rowsOf` in `engine/conquest/drill.ts`). The usual answer to a sign that turned out wrong is called that, and no longer a misreading.
- **Seats:** see R763. Other powers bring an army home when their seat is bare (`homeward` in `orbisMind.ts`). The map tells each turn what you lost and who stands a march from your seat (`tidings`). A march can be taken back until the turn ends (`unmarch`).
- **Before the first blow** "Settle it" offers what the staff said of a common line (`Fight.plain`): what your own line is worth shows with the first turn.
- **A squadron costs a silver more for each that you are ahead**, on the maps of the wars and in the known world.
- **A page that cannot be drawn** no longer takes the game with it: `ui/safe.tsx` offers to settle the battle or to open the game again.

## R770: what three buyers named
- "One battle, now" is Cannae from Hannibal's side, with his plan told, and on Easy until one battle has been fought (`FIRST_DAY` in `data/conquest/battles.ts`).
- A battle that was settled and lost says what weighed most against you, or how often such a day goes wrong (`whyLost` in `ui/conquestAsk.tsx`).
- Another stratagem may be bought in place of the one in hand; the first is gone, and so is its price.
- Every officer has a name (`standIn` in `engine/conquest/proelium.ts`).
- The page of a siege shows the men where they went in, and says so when a breach gives them one round more.

## R771: a day that is won can be ended
From the third turn on, a battle that stands at 95 in a hundred or more can be ended as won ("End it: the day is yours", `dayDone` in `engine/conquest/rules.ts` and `pugnae.ts`). Below that "Settle it" is a throw of the dice, as it was.

## R772: an army that is destroyed leaves a gap
A side that lost a whole army raises no new one for two turns, as long as it has another in the field (`MOURNS` and `armyFell` in `engine/conquest/rules.ts`, `lost` of a realm in the known world). It holds for both sides. A side with no army left may raise one at once, and calling up every man before turn 7 is as it was. Measured over 800 wars on Hard: 432 won against 443 before.

## R773: small faults the strategist named
- A war that is opened again after a battle still asks what to do with the evening (`unpack(t, true)` in `ui/conquestKeep.ts`; the page is in `ui/conquest.tsx`). The answer falls out the same however often one goes away.
- A body that was sent the reserve is not said to have been "without an order".
- "Send riders" says that it costs silver, "Raid the country" that you take it.
- After a great battle that was lost: "did the same, and won".

## R774: a gate taken in person counts, and the chance holds still
- Whoever got in at the gate and came back alive has shaken the men who hold it (`INSIDE` in `engine/conquest/rank.ts`): 4 to 14 points, by how it ended.
- All that is asked within one turn of a battle is tried with the same dice (`sameDay` in `engine/conquest/augur.ts`), and with twice as many tries. A gate that was won lowered the chance one time in four; now one in fifty. A life's battles keep their own dice.

## R775: "What is this?" on the known world
The map of the known world answers like the others (`ui/orbisAsk.ts`; `Ask` in `ui/conquestAsk.tsx` takes a table of its own through `own`). It says what a country is worth, how long its walls last, whose seat it is and the staff's chance; never what a power means to do.

## R776: the man who comes again, and letters (War after war)
- **One enemy.** Whoever stood against the commander in the first war is there in every war after it, under whatever flag, with the same face (`engine/conquest/sworn.ts`, `Run.foe`). The game counts how often each beat the other. He is met in about six wars of ten.
- **A letter after every war that was won**, from him or from somebody else: 16 of them, none twice on a road before all have come. Each has two or three answers with a price or odds, and what comes of it is in the next war (`Run.next`, read by `carry`). A captured enemy can be sold, let go (he pays once) or kept (his brother takes his place). Whoever dares him to come and beats him takes one thing more.
- Nothing says what he will do next: whether he hunts the player is a throw of the dice unless he was dared.
- Roads played by the machine are as long as before (1.27 wars won against 1.26, 110 roads each).
- An old road opens: the enemy is found in its next war, and its first letter comes after that.

## R777: the end of a war
- **Two armies before a seat.** An army of the same side next to the capital, by road, that has not fought yet, helps to storm it (`aidFor` in `engine/conquest/line.ts`); before other walls it does not. It holds for both sides. The foot of the map says who stands beside it, or that a second army would help (`besideSay`).
- **A gate that was bought** opens on the day, also for an army that had to beat another before the walls. A seat has too many gates to be opened by one.
- **Peace** is asked of a side that has won a battle or taken a place in the last two turns and has not been beaten since (`Conquest.fresh`). A war that is opened from an older save hears of peace after its next victory.
- Whole wars played by the machine, 400 on Hard: 206 won against 198 before, and as long.

## R778: the evening says what was yours
- "By your own hand": the men, the rival, the standard and the line that the player broke in the front rank (`Fight.hand`, `byHand` in `engine/conquest/rank.ts`). A line that ran because the whole field ran is not counted.
- A battle that was settled and lost gives two reasons and what stood best for the player (`whyLost`, `alsoLost` in `ui/conquestAsk.tsx`).

## R779: small faults the strategist named
- A harbour that was burnt has nothing to take for four turns, for either side (`Town.bare`, `EMPTY` in `engine/conquest/fleet.ts`); its page says until when.
- The staff go in where the wall is down, not up a whole one beside it; where the hole is full of men they send the engines first. "Press them there" is said in three ways.
- The head of a siege stays on one line when "Break off" appears.
- Whole wars on Hard: 209 of 400 won, against 206 before.

## R780: words and marks that were never explained
"What is this?" in a battle now also answers for the words of a sign (come on, charge, close in, draw you on, ride round you: `DOING` in `ui/conquestAsk.tsx`), the leaf by a name, "You read that sign well", and the dust behind a body. It says what a word is, never which of them he will do. The I and II over a band say how much stronger it is.
"Storm it" at a breach says "open, if few stand in it": men who are sent there can still throw a storm back.

## R781: a line drawn at a wall, and bands that are dragged
Two buyers dragged at a siege and in the line-up, and nothing happened.
- **At a wall** (`readWall` in `ui/drawnOrder.ts`): from outside, up to the wall storms it, short of it shoots, along the whole town digs the ring, back or beside the camp stands guard. From inside, out to their camp is a sally, to their engine is fire, along the wall or behind it sends men there. The place is where the line ends. The word stands beside the hand before it is let go. It gives only what the keys give (tests/r781). Engines, spies and envoys stay on their keys.
- **Drawing up**: a band is dragged to a part of the line or behind it. Pressing it and then its place still works, and so do the keys.

## R782: well read, and lost all the same
"You read both signs well" stood beside a chance that had fallen by thirty, and was taken for a mistake of the game: it judges only the places that had an order. Where the chance fell by five or more and every sign was well read, the page now goes on (`butLine` in `ui/readMark.tsx`): "But no order went to the left", from the same table as "What they did", or "Still they had the better of it." In sixty battles this stood after 35 of 303 turns, and named a place in 30. It is about the turn that is over; nothing is told of the next.

## R783: moves of the whole line
The player drew a line and meant a manoeuvre: the middle pulled back to make an enclosure, a flank, a line fanned out. A line that runs across most of the army, from open ground or from a body, is now a move of the whole line (`figureOf` in `ui/lineMoves.tsx`); so is a line round the end of theirs. **M** or "Move the whole line" gives the same nine by name, each beside its shape.
- **The moves** (`engine/ductus.ts`): enclose them, flank left or right, strike left or right with the other side held back, wedge, fan out, all forward, all back. Every body does its part turn after turn (`partsOf`); a body with an order of its own does that instead.
- **What it costs**: one of the two orders, on every turn that it lasts. It can be called back for nothing, and gives its order back. It needs three turns: on the last ones it was five orders for the price of one (a wedge on turn 6 won 89 in 100, against 77 without).
- **The other side** may see it (about half of them, `answer`): sooner if he reads well, if he has heard that you do it (`m…` keys in his memory of you), late in the day, and the second time. Then he answers it, more often than not, and the page says "They have seen what your line is about". What he will do is not told.
- **Measured** with sound play (`duct.mts`, some 700 battles each, two orders a turn win 76): begun at dawn the moves win between 53 and 74, begun on turn 4 between 72 and 82. By his plan it is another matter: enclosing wins 88 against a hidden reserve and 43 against a feigned flight, fanning out 80 against an envelopment and 47 against a horse battle, all back 82 to 94 against horse and rushes. A move and no other order at all wins 0 to 10.
- Not in the first battle of the first war, on small fields, for two at one battle, nor where a great battle has a rule of its own. A life has none of it, and its battles are played as they were (`tests/r783.test.ts`, r736, r741).

## R784–R785: what the sixth round of buyers named
Three buyers played the version of R782. The action buyer would pay 8 dollars for Conquest alone (it was 8), the history buyer 9 (it was 12).
- **What won the day** (`tale.ts`): an hour in the front rank that moved the chance more than any turn is named as the reason (`hour`), and what went well without an order counts for half. At Cannae "the pocket closed on them", in an enclosure "the hollow closed on them".
- **The offer of a march** names whoever could stand against him at that place next turn, and his chance then (`meets` in `read.ts`). "At the walls next turn 89%" was said with Hannibal one step away, and it was 28.
- **A shore**: a beaten army with no road left is taken off by its own ships with half its bands, if its side holds the sea (`harbour` in `rules.ts`). Both sides have it.
- **A war that is decided ends**: three places in four held for four turns, and the other side asks for peace (`GRIP` in `ask.ts`); it is said two turns before. Not in a war with a goal of its own.
- **Blame**: "No order went to..." is said of one or two bodies, not of a line that nobody could have ordered. An elephant has a trunk and a hide, and no shield. Who has fought a war does not fight it again, and that is said.
- **The front page**: War after war and The known world stand in the list, over the wars.

## R786: single combat is fought
"Call out the man opposite" was one roll of the dice beside a front rank fought blow by blow. Now it is a fight (`duel.ts`, `ui/duel.tsx`, `ui/duelArt.ts`).
- **A turn**: he shows one of five signs, and it is mostly true; you choose one of five answers, and both move at once. Three wounds each, breath that runs out, a man off his feet is hit twice as hard. The numbers on the buttons are what the sign is worth with any man: what this one is like (rash, wary, sly, strong) is said only when it is over. Whatever you do over and over, he learns.
- **What it is worth**: a man who reads him wins about 60 in 100 at the 52% that the button says, no single habit comes near that (tests/r786.test.ts).
- **When he is down**: take him alive (40%, or his guard cuts you) or let them carry him off. Three steps back and one more, and you are among your own men, who saw it.
- **He may call you out**: about three field battles in ten, and then any commander may go, whether he has learnt it or not.
- Practice has a door to it. Whoever settles his fights in the front rank, in a life, has the roll as before.

## R787: what the strategist of the sixth round named
- **An army that goes down with its ships** is counted ("Bands wiped out"), called lost, and the page before the fight says how many of its bands would go (`seaToll` in `rules.ts`). It said "a third of it drowns" to an army of 34 men in the hundred, and all seven bands were gone without a word.
- **A seat that is lost** froze the war: nobody could be raised anywhere. Now the best walled town that is left takes its place (`homeOf` in `state.ts`): bread and men come from there, each band a silver dearer, until the seat is taken back. For both sides. Whole wars end as they did (`lenp.mts`, 24 of each side and war). Whoever cannot buy is told why: not his town, no road to that place, or no walled town left.
- **What each place was worth** (`worthOfTurn` in `tale.ts`): "What they did" has a column of points. The turn is over, and the staff put one place after another back to what it was before it; what the chance moves by was won or lost there. What is left is the hour and how they stand now, and all of it adds up to what the page showed. It is reckoned when it is asked for, and not kept in the save.
- **Most places on the last turn** wins as well: said in the header for the last two fifths of a war.
- **The Cannae recipe**: measured over 150 battles on each level it wins 87 in 100 on Easy, 57 on Middle and 7 on Hard, where a man who reads the signs wins 99, 94 and 47. The enemy is as he was. "What was done then" is told on Easy, or when the day has been won.
- **Two men of one name** (Domitius Ahenobarbus, Publius Scipio) are told apart by the year of the war, not by its name.
- A bribed gate says that a capital takes a turn longer; "no new army before turn 26" is not said in a war of 24.
- **Armies stand by their towns**: the leader alone beside the town is worth more than the whole troop out at sea (`layMap` in `warMap.ts`). Measured over 2,554 armies: 15 in 100 stand off with a line to their town, not 26, and no word lies on another.
- **The road home**: "16 in a hundred on the road" struck off every band that fell under thirty by it, and with thin ranks that was the whole army. Thin bands of one kind now join each other in the evening (`closeUp` in `after.ts`), on both sides, and the button says how many are left.

## R788: the last of what the sixth round named
- **The man who comes again, in chains** (`caught` in `honours.ts`, ask `chains` in `ask.ts`): the rival of War after war, taken in a battle or in single combat, is brought before you with his face and one line by how you last parted. Let him go: he leads again in this war, and writes afterwards that he owes you. Keep him: he writes from his chains. His side's silver has no say in it.
- **Great moments** (`greats.ts`): the pocket at Cannae, the hollow, the wing that comes in behind them, an army cut in two, both wings gone, the last body standing. Each is called out once, over the picture, on the turn when it happens, and only if the chance did not fall. It is said nowhere else.
- **The map holds still** when the panel under it grows (`room` in `conquestMap.tsx`); on a phone it moves only as far as it must to show the town that is looked at.
- **Standards and elephants** carry the colour of their side. An order that is put out by another says so ("Taken back: Press"). A stratagem says which one it would replace.
- Words: horse "closing up" like everybody, "Board them" for "Over the side", "Their general" for a "He" whom nobody knew.

## R789: what the seventh round of buyers named
- **An honest account of a turn** (`worth.ts`, `ui/readMark.tsx`, `ui/howWent.tsx`). "You read both signs well" stood beside a chance that had fallen by thirty. Now the turn that is over is fought again sixteen times with your orders, with none, and without each of them, and the line says what came of it: "Your orders +16, the enemy −22, luck +6". The three add up to what the chance moved by, and the worths of the single orders add up to "your orders". "What they did" shows the same place by place, with what another order would have been worth. Nothing of it touches the dice of the war. It is reckoned in slices of a few thousandths of a second while the page stands. The three figures are kept (`told[].sum`), the rest is not. This takes the place of `worthOfTurn` (R787).
- **Before a wall** the middle figure is called time: the enemy inside does little, and the rounds run out.
- **The evening** names the turn that decided the day ("Turn 2 cost you most: 54% before, 23% after, mostly luck."), what your orders were worth in all, and the luck.
- **A side that is losing comes for you** (`pressed` in `foe.ts`): whoever took a lead and sat on it won 8 wars of 9. Now a losing general dares more, leaves less at home and stays less behind his walls, the more so the later it is. Over 14 such wars the lead was enough in 7. Never on Easy, nor in the first war. He also asks for peace at eleven places to three.
- **The first door**: whoever has fought nothing, won nothing and keeps no war opens Conquest on Cannae, as Hannibal, on Easy, with the way it was won then told on the first turn. The wars are one press away, and "Now a whole war" stands under the end of it.
- A war out of a file is refused when its account of a battle is broken (`factumWard.ts`).
- **On Easy, and in the first war, your officers think for themselves** (`officers`, `OWN_SENSE` in `acies.ts`): a band without an order does what a sensible captain would, 85 times in 100. The evening lists what they did without you ("Hold, on their own"), and is silent where no other order was worth much more.
- **The second battle of a first war** still has the short list of orders: no moves of the whole army, no "Down into the line" (`learning` in `firstDay.ts`).
- **Smaller**: the map offers only attacks that can be made; the drawing-up says what each shape is worth, from and to; a duel warns before it can kill you and says how it ended; the known world's map holds still; a hill or a crossing named in the text can be pressed; no palms at Cannae.

## R790: a won war goes home
All three buyers of the whole game (26 December) wished first that the wars and the life were one game.
- **The door** (`domum.ts`): a war that Rome, or he who won it in history, has won here as well offers "Live as your grandson" (son, great-grandson, heir, by the years between). It opens the next start after the war, as a house of consuls, with the commander's name if the player gave him one. The other side of a war, a made war, the known world and a war for two have no such door: the life goes on in the world as it was.
- **What goes along** (`avitumState.ts`, `GameState.avitum`): the place he took, the year, the general he served, his best band's title, one name of the people he beat, and where he fell. Ancestry +5. No dice are rolled, so the life is otherwise the one that this seed gives (`r790.test.ts`).
- **The quarrel** (`avitum.ts`): six scenes over two or three years with the house that already hates his. An old man with a shield; the rival's picture in the Forum (Mancinus, Pliny 35.23); a man from the other side of the gate, with a ring; the pay book that says the rival was first; the answer before the crowd, whose chance is made of what was gathered; and three endings. The model is the crown for the wall of New Carthage, which two men claimed (Livy 26.48).
- The scenes stop for good if the other house dies out.

## R791: a man comes out before their line
The casual and the RPG buyer both asked for a fight by hand sooner in a life. A soldier or a staff officer in the field against a people whose best men fought so (Gauls, Germans, Dacians, Spaniards, Numidians, Goths; never Carthage, Greeks, slaves or Romans) is called out once in his first campaign, and after that seldom: three times at most in one life, five years apart (`provocatio.ts`).
- **The choice**: ask leave (the chance goes by the officers' regard, or the general's opinion), go without it (regard −8 whatever happens: Manlius' son, Livy 8.7), let a tentmate go, or look at your feet. All odds and what is at stake stand on the choice.
- **The fight** is the single combat of Conquest (`duel.ts`), as a fifth kind in `pugna.ts` (`single`). It follows the setting for fights in the front rank: played, or settled at the odds that were told. By hand, reading him well is worth some ten points in a hundred more than the dice.
- **What it is worth**: Dignitas +6, 250 denarii, renown +7 and the war +3; losing costs Health 20 and, 15 times in 100, his life.

## R792: the war as it was
The history buyer and the Conquest buyers asked for a page of history after a war. Under the end of each of the ten great wars stands a short table (`data/conquest/really.ts`, `beside` in `warStory.ts`): six or seven dated lines of what happened, each at a place on the map, and next to it what was made of the same place in this war ("You stormed it, autumn 214 BC", "Nobody attacked it"). The sources are named under it. A war that somebody made has none.

## R793: three plain faults the RPG buyer named
- **The title**: the menu's words ran over the bridge, the boat and the border, and on a phone over the temple. The picture now fades out under the menu, like a plate left unfinished at its corner; on phones it stands smaller, under the words; on a tablet it moves to the right.
- **A question nobody answers** says beside its two answers which of them silence is ("No answer this turn means: leave the sick behind."). The fever cost one man in five without a word.
- The prefect of the camp, not "your centurion", sees a man who hides behind his buckle at the Milvian Bridge: a centurion may stand there too.

## R794: the Teutoburg Forest is a road in a wood

The buyer who knows history said that the great battles were more alike than their history, and named this one: told as a column strung out on the march, drawn as two neat lines in a clearing. `forest` in `ui/conquestBattlesArt.ts` now draws one road under the Romans, their wagons between the bodies (one on its side), and trees close behind the road and close before the men who wait (Cassius Dio 56.20, Velleius 2.119). The rules are as they were. The country of a field is now judged by both armies: played as Arminius or Surena it had been Italy, cypresses and all. Three orders ran into the next button and are shorter: "Break cover", "Parthian shot", "Cut the engine's ropes".

## R795: after the training war, the known world

The end of the won training war has the door "Fight for the known world" where "Fight it again" stood: a buyer found that war only by chance, and thought it the best part. A body that still stands is never said to have heart 0.

## R796: three ways into a town

A siege had eight equal orders in a row, and the strategy buyer never saw that they were three plans. They stand now under what they are for (`waysIn` in `ui/siegeGame.tsx`, `Route` in `ui/orders.tsx`): break the wall ("67, open at 25"), climb it ("95 men on it"), starve them, and what covers your own men meanwhile. No rule and no chance has changed. The number keys follow the new order.

## R797: who tells of it
- Under the page after a great battle stands who tells of that day, and in which book (`from` in `data/conquest/battles.ts`).

## R798: men, not blocks
Buyers asked for men who move, charge and clash. The turn has been played as a picture since R737, but a rank moved as one strip. Now (`block` in `ui/warMen.ts`, the last lines of `ui/war.css`) the two ranks that can reach the enemy move in three parts, each in its own time; horse gallops in; who breaks runs in four directions. `falling` lets men topple out of the front rank, one more for every 6 parts in a hundred that the body lost in this turn. Nothing of it decides anything, and "Keep still" turns it off.
In the same round: the challenge of R791 kills nobody in the first two years of a life (`deathOdds` in `engine/provocatio.ts`), because a man could be lost to it in his fourth month.

**R799 — A life that begins with an army.** Two of the three buyers of price check 9 never found the war from inside a life, and asked for that first. "Begin with an army" on the title, and a third choice under "Begin as" on the page of a new life, for the three ages at which a war with a map is burning: 218 BC (Hannibal), 140 BC (Numantia), AD 250 (Cniva's Goths). He is forty, was praetor last year, and has four legions until the end of the second year after. The first scene is his camp: unroll the map, or fight it month by month. The first ordinary battle is worth 45% or better (`EVEN` in `engine/inCastris.ts`; the enemy is thinned until it is). "Live in this war" from a war of Conquest that begins with the age puts him in command of it. The tour keeps away while a war is on the map, and the map's top line no longer breaks on a wide screen.

**R801 — A column of your own.** The history buyer of price check 9 wanted to "go to Numantia as legate", and there was no way: only a governor had the map. Now a man of eighteen or more on a governor's staff (`staffPost`), in a province whose war has a map, is offered a part of the army once (`engine/columna.ts`: the scene `column_offer`, and later the order "Ask for a Column"). `engine/conquest/legatus.ts` holds it: `c.column` names the one army that he orders (a legate has five bands, a tribune four); the general and the others march after him, by the same head that moves the enemy, and pay out of the same purse. The general wants a place of him, three turns at a time and five times at the most: kept, his opinion rises by 5; not kept, it falls by 3. Each battle that his own column wins is worth 3 dignitas, 14 at the most; each that it loses costs 2. A column destroyed is made up again once; after that he goes home. A war of history goes on whatever the map says; any other war may end with it. Measured over 28 wars a row: with an idle officer the general wins 11 and loses 2, with a sound one 19 and 1; the rest are cut off by the end of the year. The years with Hannibal in Italy are left out: they have days of their own for the staff.

**R802 — A life that begins as a legate.** A fourth choice under "Begin as", for the ages in which a war that a legate can serve in is burning (`STAFFS` in `engine/inOffice.ts`): 140 BC under Numantia, AD 19 in Africa against Tacfarinas, AD 250 on the Danube. He is thirty-one, was quaestor, and has two years with a general who was praetor; the first scene is the offer of R801, with a line that says where he is. With it, slips that the buyers of price check 9 named: a rival who has fled Rome no longer "means to go to law with you" for the rest of the month, a wife of half a year or more has no "first evening", and a farmer walks his fields and not vineyards that he may not have.

## R803: a man rides out in every war

- Only a commander of the player's own was ever called out (R786). In the wars of Scipio, Caesar and the others a man of theirs now rides out before some three battles in ten in the open (`champion.ts`), and one from your ranks may answer him: fought by hand like any single combat, or left to the dice where fights in the front rank are settled. The button says what the battle stands at if he wins and if he loses (some nine points either way); a drawn fight changes nothing, and not to answer costs nothing.
- Who he is goes by the people: a chief in a gold collar, a Libyan in Roman mail, an old centurion. Before Capua he is Vibellius Taurea, who called out Claudius Asellus there (Livy 23.46).

## R804: the weather of a day in the field

- Every open battle was fought in the same clear air. Now some have rain (arrows and slings do half), some mist until the fourth turn (part of their line is hidden), and some summer days are hot (whoever goes forward tires sooner, on both sides). `caelum.ts`: it hangs on the war, the place and the turn, not on the dice, so to look twice changes nothing. None in a desert, by night, in the war that teaches, with two players, or in the great battles, which have a weather of their own.
- The enemy is weighed for the day as it is, so the chance that was said holds in any weather (`tests/r804.test.ts`).
- **An old fault closed with it:** mist, dust and night had hidden nothing since the signs came in (R744): the sign stood over the hidden body all the same, in a night attack too, and in the battles of a life. `veiled` in `ui/foeSigns.ts` hides it now, until the general or his riders are near.

## R805–R807: a gentler first fight, names from history, and Judaea

- **A legate's first fight is small** (`Column.first`, `leaveRaiders` in `vita.ts`): two bands of raiders a day's march away, whom the general leaves to him. No greater army comes for him for four turns, and there is no drawing-up, champion or whole-army move in that fight.
- **The enemy is called by his name** where a source gives one (`data/conquest/duces.ts`: Viriathus, Megaravicus, Rhetogenes, Jugurtha, Tacfarinas, Arminius, Cniva and others, each for his own years, with the passage). Everywhere else he is still "the war leader".
- **The first general is the man who had the war**: Q. Pompeius before Numantia in 140 BC, L. Apronius in Africa in AD 19, Vespasian in Judaea in AD 68, Trebonianus Gallus on the Danube in 250.
- **A fourth start as a legate: Judaea, AD 68**, on a new small map (Caesarea to Masada, after Josephus). When Vespasian is made emperor, Titus takes the war over, and the column goes on.
- Smaller: the figure of an army stands on its field; a beaten general does not come back at once; the keepers of the Sibylline Books are ten before Sulla; a hint is matched only against the page that it belongs to.

## R808: the men of the column
The RPG buyer's first wish was for choices that come back by name, years later, and every buyer wanted the war carried home. A war that he fought on the map in a life (as a general, or with a column on somebody's staff) now leaves him the centurion of his best band, who comes to his door five times in some eight years (`commilitones.ts`; state in `commilitonesState.ts`, `GameState.milites`).
- **The scenes**: a box of silver that is not on the list; forty men who were promised land; the day on which the general answers for his command and he is the witness (or he answers for it himself, if he was the general); nine men at the narrow end of a dark street, and a whistle; and what is left of it all, years later, which is either a son with a list of names or an old man with a bowl.
- **What is kept**: what the men have had from him (`owe`), which is the chance that they come when he whistles and which of the two endings he gets; and what became of the silver (`box`), which decides whether he can swear to the list with a clear face. All odds stand on the choice.
- No dice are rolled to begin it, and nothing changes in a life without such a war. It is his and not his house's: it ends with him.

**Cannae as Hannibal, measured again** (200 battles each, 26 December): on Easy, which is how a newcomer meets it, five quite different plans win 79 to 96 times in 100, and only standing still loses (28). On Even whoever answers what he sees wins 94 in 100; a plan followed blindly wins 0 to 41. The earlier complaint that only one plan wins does not hold on Easy.

## R809–R811: what the casual and the history buyer named (26 December)
- **"Begin with an army" gives him his own four legions again** (R811). Both buyers liked their own war better than a column in another man's. What was wrong with it was the first fight, so a general's first war on the map now has a small one before it, as a legate's has (`Conquest.first`, `greenAt`, `hisOwn` in `state.ts`; `leaveRaiders` in `vita.ts`): two bands of raiders next to him, or four where the enemy's host is large. The start as a legate is under "New life".
- **A law that history dates is his to win or lose** when he has it before the tribes himself (R810, `historyDays.ts laws`): the Lex Claudia of 218 BC used to be carried over his head by Q. Claudius, and his own vote on it then never came.
- **In their year** (R810): nobody is home from Cannae before the battle, the country comes into Rome after Trasimene, the gold is given in 210 BC, the captives of Cannae are not voted on before their envoys come; `quadr.` for `den.` before 211 BC, no Epulones before 196, ten men for the Sibylline Books before Sulla, and nobody speaks of the Rubicon in 218.
- **The city stays open while a scene waits** (R809): most of it was grey for the rest of the month. The death of a wife, a friend or a patron is always told as a scene.

## R812–R815: endings with him in them, and the faults the buyers named (26 December)
These are for the life rather than the war, and stand here because the same buyers asked for them.
- **A long contest ends in a scene** (R814: `data/certFines.ts`, `engine/certFinis.ts`): 22 of them, one for each contest won or lost that had only a line. The beaten man leaves by the side door; the winner of the priesthood trips on the robe. Each has three answers, all of them sure, and small beside the prize itself. Contests with a scene of their own already (a wedding, a command, the citizenship) keep it. A rival out of the street has no opinion to change, so none is promised.
- **218 BC looks like 218 BC** (R815): a bath is a low dark house until Agrippa, the Circus has banks of planks until Caesar, and there is no latifundium, school of gladiators, Spanish mine or villa on the bay (`propertyWords` in `data/world.ts`; the money is the same).
- **No thanksgiving after a defeat** (R815): the temples are opened when a war is going well and none is going badly.
- **The annals tell a law once in its year**, by what became of it (R815).
- Smaller (R812, R813): household chance scenes are rare in war; the Romans are the red side when the player is Hannibal; the same thing changed twice is told as one sum; the jurors' tablets stay as they fell.

## R816–R822: what the three buyers of 26 December named
- **Hannibal's war is fought in Italy** (R820, `twists.ts` `slips`, `rules.ts` `flee`): beaten on the first turn he used to be thrown back to Spain or Carthage for good, in one war of three. With no road left he now slips past by night into open country in Italy with half his men, and once in a war the Gauls bring him up to three bands. If no open country is free, he is caught. A plain general wins as Rome about as often as before (20 of 60 against 23).
- **Contests are over in seven months at most** (R821, `data/certamina.ts` `MONTH_TURNS`): two months in three bring something of their own, never the same twice running. The other man is ill, or in a hurry and does everything twice; people are in a good temper; money is short and men are cheap; a friend saves an action. Two of a rival's five columns are cracked from the start, and the stair has eight steps.
- **Money is spoken of before it is gone** (R822, `ui/purse.ts`): the month in which it runs out at this rate, nine months ahead, and what is owed within the year, first under "What next?" and on the figure at the top.
- **The men of the small scenes remember** what was done to them (R817), and a man's first name is one his house gave (R818). `Person.thrown` keeps the name the dice gave, so that later throws fall as they did. An emperor seated by his name keeps it (R819: he was renamed as one of the famous, and the true consuls of AD 19 and 68 were lost with him).
- Smaller (R816, R819): a sure poll is still his to watch; a creditor can be paid in full; the Senate is a quarter empty after Cannae; a man without land hears no news of his farms; fewer races and older names in the Circus of the Republic; what goes up and down in one answer is one line; the herald's lines change in one vote.

## R823: the order that was not given (26 December)
The casual buyer lost twice at Cannae without learning why; the account of a turn said that his orders had cost him, but not what else he could have done.
- **After each turn the one order that would have done most more is named**, with its worth, once the turn is over ("The Gauls in the middle: Draw them in would have done +12."). It is reckoned the way the account is (`worth.ts` `missing`, `missOf`), in small steps between two frames, and only told from 8 points on: about one turn in three. Under a lost battle, siege or sea fight stands the dearest of them all (`missOfDay`). It speaks of the turn that is over, never of what the enemy will do next.
- An order has one name everywhere: where a battle calls it something of its own (`OwnWords.verb`), so do the account and the evening.
- **A debate in the Senate always opens**, also when the house is with him already: he can call for the vote at once, or make sure of it.
- A man whose recorded death waits for Caesar's war cannot die before that war could have come (Gabinius, who then never went to Syria).

## R824: a light first year (26 December)
The casual buyer's first wish: "a light view for the first year; the other pages open when I need them". `ui/pages.ts`: a newcomer's contents list has four pages (Overview, Actions, Family, Guide), and one more each month, with the word "new" beside it and one line at its head that says what it is for. A page opened by its key or a link, or called for (a motion before the Senate, a decision), comes at once and stays. "All pages" at the foot opens the rest, and Settings has it both ways. Whoever has started a game before sees no difference.

## R825: smaller faults (26 December)
- **A war on the map keeps its own clock**: the months that wait behind a letter from home are counted as gone, and no letter opens over a battle. No stronghold that is not on the map opens its gates while the war is fought there.
- Sulla's war begins in the spring of 87, when he crossed; it stood at 88.
- On election day the next class is always called one at a time; "let them all vote" is a link beside it.
- Four sentences for broken oars; a fallen comrade carries the shield of his own side; a stranger's will is read at home, not in the camp.

## R826: the Delayer (26 December)
The history buyer wished to follow Hannibal as Fabius did.
- A Roman army beside Hannibal in Italy can **shadow him**: no battle, and each of his bands loses nine men to hunger and cut-off foragers, down to 45. It takes the army's march and two silver, and one silver more for each turn running, so it buys time and wins nothing by itself. Rome's officers do it too when they are the weaker (`twists.ts` `DOG`).
- Measured over 60 wars each way: a Rome that shadows whenever it can wins 14, one that fights wins 19; Hannibal against a Rome that sometimes shadows wins 49, else 45. It decides nothing alone.

## R827, R828: a life that does not begin and end like the last one (26 December)
Counted over twenty lives in five ages: what the player read in his first three years was much the same in every one of them.
- **The first screen names its age again.** Its short telling (the usual one) had dropped what the men in the hall talk about, and always said that the enemy had sent a wooden sword, though the answers spoke of a bill, a mirror or a jar of pap (`data/brevis.ts` `intro`).
- **A feud ends according to what it was about** (`data/lisPost.ts` `PAX`): over the pipe, over nineteen burnt papers, at her stone, at a table with a list, or at dinner. The stakes are the same.
- **His mother has three ways** of telling him who the enemy is (`inimicitiae.ts` `MATER`).

## R829: the whole line on the famous days (26 December)
The moves of R783 could not be given in the eleven great battles on land, so the one enclosure that everybody knows, Hannibal's, could not be drawn. Now they can (`engine/ductus.ts` `canMove`, `costs`).
On such a day a move takes every order of the turn, and its shape earns no bonus of its own, because the day has a rule for it. Measured (80 days each, one move and nothing else): the enclosure at Cannae wins 79% on even and 51% on hard, against 94% and 42% for the best single orders and 26% and 7% for plain ones.
