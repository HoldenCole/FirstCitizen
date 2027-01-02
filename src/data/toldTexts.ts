// The things that come round again in a long life, in more than one set of words (R537e; chosen by engine/told.ts, which
// remembers what this life has heard). A line in brackets belongs to the years given with it.
import type { Line } from '../engine/told';
import type { Manner } from './talk';
import { ASKS_BY_AGE } from './dailyLifeMore';

// ————— the circus —————
/** WHO is the colour backed ("the Greens"), or the favourite. A colour is many and a favourite one: [win|wins]. */
export const RACE_WON: Line[] = [
  'WHO [take|takes] the big race by a length, and you are on your feet with the rest',
  'WHO [lie|lies] last until the sixth lap. Then two chariots touch in front, and the gap is there, and you have shouted yourself hoarse before you know that you are shouting',
  'WHO [lead|leads] from the gates to the line, which is dull to watch and very sweet to have bet on',
  'It is so close that the judge has to be asked twice. He points. WHO [have|has] it, and a stranger behind you kisses you on both ears',
  'The left-hand horse of WHO shaves the turning post seven times, so near that the dust comes off the stone, and at the seventh nobody is within ten lengths',
  'WHO [win|wins]. The man in front of you, who had bet his cloak on another, takes it off and hands it over his shoulder without looking round',
  [15, 340, 'WHO [win|wins]! The curse tablets their enemies buried under the sand have done no good at all, and the driver stands up in the car to say so'],
];
export const RACE_LOST: Line[] = [
  'WHO [run|runs] a wheel against the last turning post, and [come|comes] round it behind everybody else',
  'WHO [lead|leads] for six laps out of the seven. It is the seventh that they pay on',
  'A trace breaks on the last bend. WHO [finish|finishes] on three horses, a long way behind, to loud advice',
  'WHO [come|comes] in second by a nose. The nose is discussed all the way home',
  'The driver of WHO looks round once to see who is behind him. Somebody was, and is now in front',
  'The wheel of WHO rubs along the wall in the last straight. By the time the car is clear of it the others are over the line, and the crowd is laughing',
  'WHO [take|takes] the turn too wide, and the dust closes over the wheels. When it clears, others are cheering',
];
/** How the race ends for him in each line of RACE_LOST, so that the picture and the place given are those of the words. */
export const LOST_HOW: ('last' | 'second')[] = ['last', 'second', 'last', 'second', 'second', 'last', 'last'];
/** The lines that are only true of a colour in a certain place at the last turn, 0 being the front. */
export const WON_FROM: Record<number, number[]> = { 1: [2, 3], 2: [0], 4: [0, 1] }, LOST_FROM: Record<number, number[]> = { 1: [0], 4: [0] };

// ————— the Rostra —————
export const APPLAUSE: Line[] = [
  'The crowd applauds.',
  'They stay until the end, and it had begun to rain.',
  'A baker shouts "Quite right!" at the wrong moment, and after that they are all on your side.',
  'When you come down the steps a man you have never seen carries your notes for you as far as the corner.',
  'They were noisy when you began. You hear them stop, bench by bench and then the far edge, and you go on more quietly.',
  'They laugh where you meant them to, and once where you did not, and both times it does you good.',
  [-216, -201, 'You speak about the war, and leave out the adjectives. The women at the back put down their baskets to hear it.'],
  [-133, -44, 'They have heard better this year, and worse men. They give you what they have, and it makes the pigeons go up from the temple of Castor.'],
  [-27, 284, 'You praise Caesar at the beginning and at the end, and in the middle you say something. They notice the middle.'],
];
export const HECKLERS: Line[] = [
  'Hecklers drown you out.',
  'A man at the front asks you the price of bread. You do not know it. He tells you, and then he tells everybody else.',
  'Somebody has brought a donkey. It brays each time that you say "citizens", and by the third time so does the crowd.',
  'You lose your place, and find it, and it was the wrong one. They are kind about it, which is worse.',
  'Two fishwives begin a quarrel on the left, and it is a better speech than yours. The whole crowd turns round to follow it.',
  'It begins to hail. You go on. When you look up from your notes you are talking to a dog and a cousin.',
  '"Louder!" they call. You speak louder. "Softer!" they call. It goes on for some time.',
  [-216, -201, 'You say that the war will be over by the winter. "That is what the last one said!" shouts a woman in black, and there is no going on after that.'],
  [-133, -44, 'There are twenty men in the front who have been paid by the day. They clap in time, slowly, from your first word to your last.'],
  [-27, 284, 'They are waiting for the races, and tell you so. When you say "in conclusion" you get the only cheer of the morning.'],
];

// ————— small fights —————
/** For each of the eight engagements (data/histwars.ts SKIRMISH_SCENES, in its order): other ways to tell it. */
export const SKIRMISHES: Line[][] = [
  ['You are cutting barley with your shield slung on your back when the horsemen come out of the sun.', 'The foragers have found a farm with a full barn. So, it turns out, has the enemy\'s horse, on the other side of the same barn.', 'Half the party has sickles in its hands and not swords when somebody shouts that the dust on the road is moving.'],
  ['The sentries hear them before anyone sees them: feet, a great many, on wet grass. Then the line is hit in three places.', 'They come on at first light with the sun behind them, and not in earnest: they want to know where you are thin. You are to see that they do not find out.', 'The trumpet goes before the porridge. When you are in your place the slope in front of you is moving.'],
  ['The dogs have stopped barking, and that is what wakes you. There are men between the tents, and they are not yours.', 'Somebody has thrown a cloak over the stakes and come across on it, with forty behind him. You fight in your tunic, by the light of the burning hay.', 'The password is asked for at the rear gate, and answered well, and answered in the wrong accent. After that it is all in the dark, by the sound of the voices.', [-150, 60, 'The horse lines go first: they have cut the halters. In the noise and the kicking raiders are over the ditch and at the tents of the third century.'], [235, 340, 'They have come over the frozen river on foot, with sacks on their shoes. The watch on the tower was looking at the road.']],
  ['The ridge is all brambles and dead wood, and the enemy has had a week to learn it. Your cohort goes up in open order, calling out to each other.', 'There is smoke above the trees, which may be a kitchen or may be a signal. The cohort is to go up and see. It is not a kitchen.', 'Somebody has to have that wood before the army can use the road. The lot falls on your cohort. You go in at the bottom, and the arrows come from the top.'],
  ['The third wagon loses a wheel just where the road is narrowest, and it was no accident. The drivers are under the wagons before the first stone comes down.', 'Forty wagons, sixty mules and one road between two hills. The mules smell them before you do.', 'They let the first twenty wagons through. That is how you know, a moment too late, that they can count.'],
  ['Both armies are drawn up, and neither cares to begin. One of theirs rides along your front, with a good deal of gold on him, and explains what he thinks of you.', 'It is a clear morning, and flat ground, and everybody can see everybody. They shout. You have been told not to answer, and the silence does more than shouting.', 'The line stands for three hours in the sun. When it moves at last it is almost a relief, and then it is not.'],
  ['There are two ladders, and both of them are short by the height of a man. The palisade is lined from end to end.', 'The fort stands on the one hill in this country that has only one side to it. You go up that side, with your shield over your head, and things land on it.', 'They have hung wet hides on the wall against fire, and are singing. The signal is given while they are in the second verse.'],
  ['The river is up to the thigh and very cold, and the other bank is moving with men. They have found the same ford, and they are in a hurry.', 'You have been told to stand in the water until the baggage is over. The baggage is slow. The enemy is not.', 'Somebody has marked the shallows with white stakes, in the night, and it was not your side. You get there as the first of them step in.'],
];
/** The man who goes down in front of the line. */
export const MAN_DOWN: Line[] = [
  'A man of your file goes down in front of the line, and the line steps back and leaves him there.',
  'The man on your left has gone too far forward. You see his shield fall, and then you do not see him.',
  'A recruit from the next file is on his back between the two lines, with a javelin through his shield and his arm still in it.',
  'The standard-bearer\'s mate is down, ten paces out, calling somebody\'s name.',
  'One of your century has turned his ankle, of all things, and sits there in the open, looking at it, with the enemy coming on.',
  'When the ranks change, a man does not come back through the gap. He is on his knees out there, holding his side.',
];
export const MAN_SAVED: Line[] = ['You get him out alive.', 'You get your shield over him, and then your hands under him, and you do not remember the rest; but he is behind the line, and swearing.', 'You drag him in by the shoulder-straps. He weighs as much as an ox. He asks whether you have his helmet.', 'He comes back over your shoulder with his face in your neck, talking all the way about his mother\'s house.'];
/** The body: one line for a man whose name is not told, so that it can stand before "It is Gaius". */
export const MAN_LOST: Line[] = ['You reach him too late.', 'You get to him, and turn him over, and there is nothing there to carry.', 'You have him by the belt when they come on again. When they have been pushed off he is dead.', 'He says something as you kneel down, and that is all. You bring him in anyway.'];

/** A man's own part in the fight: he keeps his place, goes forward, is stopped, or takes his century in. */
export const HELD: Line[] = [
  'You keep your shield up and your place.', 'You are where you were put, and at the end of the day you are still there.', 'You give nothing away, and ask for nothing.',
  'Three times they come at your place, and three times you are in it.', 'You strike when there is something to strike at, and the rest of the time you are a piece of wall.',
  'It is not a thing that anyone will sing about. The line did not break where you were.', 'You hold. Your arm has gone dead under the shield, and it does not matter, since the shield is still up.',
];
export const BROKE_IN: string[] = [
  'You go through them like a ploughshare.', 'You break their line where it is thinnest, and the century follows.', 'Your shield-boss knocks the first man down; the second runs.', 'You are first into the gap, and somehow you come out of it.', 'For a moment the whole line moves because you did.',
  'You put your head down and run, and when you look up again you are behind their front rank, and so are twenty others.', 'The big one swings too wide. You step inside it, and the men on either side of him lose heart.', 'You get in under the shields, where it is dark and close, and they do not like it in there at all.',
];
export const THROWN_BACK: Line[] = [
  'The press closes around you.', 'You are three paces out in front when you see that nobody has come with you.', 'There was no gap. There was a man with a spear, kneeling.', 'You get in, and then you cannot get your arm up, and then somebody hits you.', 'They let you come, and shut behind you like water. Your own file has to cut you out.',
];
export const CENTURY_IN: Line[] = [
  'Your century follows your vine-staff into the gap, and the enemy line folds.', 'You do not look round to see if they are coming. They are coming. The enemy sees eighty men come out of the line like a fist.', 'You walk into it, since a centurion does not run, and the century walks in after you, and the gap becomes a road.', 'You shout the number of your century, and they shout it back, and go in over you, round you and in front of you.',
];
export const CENTURY_STOPPED: Line[] = [
  'The gap closes on your century.', 'The first two ranks are in when they swing shut on the third. You bring out what you can.', 'It was not a gap. It was left open for you, and there are men on both sides of it.', 'You are in as far as the second standard when the order to fall back comes, and it is a long way back.',
];

/** The ambush of a tribune's cohort, and of a general's staff on the road (engine/actions.ts contubernium). */
export const AMBUSH: Line[] = [
  'Your cohort is ambushed in a narrow pass. The centurions look to you. Men are falling.',
  'The scouts reported the valley clear. The scouts were bought, or are dead. Rocks come down on the head of your column, then javelins, and every centurion in sight has turned his face to you.',
  'There is a tree across the road, and the first century has begun to lift it when both sides of the pass stand up. Your cohort is strung out over half a mile. The nearest centurion shouts to you for an order.',
  'It has rained all day, and the shields are in their covers when they come down out of the pines. The rear century is already fighting. The front one does not know it yet. You are in the middle.',
];
export const STAFF_AMBUSH: Line[] = [
  'You are riding with the general\'s baggage and his letter-chest, on the road between two camps, with one century for escort. In a narrow pass the enemy comes down on you. The centurion is hit in the first moment, and the men look round for anybody in a red cloak. There is only you.',
  'The general has sent you ahead with the surveyors to mark out the next camp. The enemy has thought of the same hill. There are eighty legionaries, six surveyors with poles, and you, and you are the only one there who eats at the general\'s table.',
  'You are bringing the pay from the river to the general\'s camp when the escort is caught where the road runs under a cliff. An old centurion takes hold of your bridle. "He will want to know what you did, sir," he says. "So shall we do something?"',
];
export const STAFF_ROBBERS: Line[] = [
  'There is no war in the province, only a road, and the general\'s pay-chest on it, with one century for escort and you to hand over the keys. Somebody in the hills has heard about the chest. They come down in a narrow pass, more of them than anybody had said there were.',
  'You are riding with the general\'s baggage to his summer camp, over a road that has been quiet for ten years. Hill robbers have had ten years to think about it. The first stones stop the wagons, and the escort looks round for anybody in a red cloak. There is only you.',
];

// ————— a day of battle on a general's staff —————
/** WAR the enemy (one man or many: no verb goes with it), MINE your command, HE the general. The first is for an army in the field, told with the enemy's own way of war. */
export const STAFF_FIELD: Line[] = [
  'HE gives battle against WAR and puts you in command of MINE.',
  'HE has them where he wants them, or they have him: the council of war was divided about it. You are given MINE and a tablet with six words on it. The enemy is already forming up: WAR.',
  'The armies have looked at each other for nine days. On the tenth HE sends for you before it is light. "You will have MINE," he says. "I shall not be able to see you from where I stand." Across the valley the enemy is drawn up: WAR.',
  'It has rained all night, and the bowstrings are wet on both sides. HE wants it over before they dry. He points with his stick at MINE, and then at you. The enemy has seen it too, and is coming down the hill: WAR.',
  'HE had meant to wait for the other legion. The water-carriers began it, at the stream, and then everybody ran to help. There is no council. "Take MINE," he shouts to you over the noise, "and do what you can." On the other bank is WAR.',
  'The guide has gone, and the mist goes after him. They are a good deal nearer than anyone had said. HE looks along the line once, and gives you MINE, because you are the one who is standing there. In front of you is WAR.',
  'HE has dreamed of his father, and will fight today. Nobody at the table says what he thinks. You have MINE, next to the river, where the ground is soft. They are singing over there, the whole line of them: WAR.',
  'The man who was to have MINE was sick in the night. HE sends you his cloak, so that the men will know where to look. It is too long for you. The trumpets have begun, ours and then theirs. It is WAR.',
];
/** What then goes wrong, one for each of the days above: undefined is the line of the enemy himself (data/warfare.ts). */
export const STAFF_CRISIS: (string | undefined)[] = [
  undefined,
  'The men on your right begin to give ground, a step at a time, and everybody near you has turned to look at you.',
  'By noon your front rank has stopped shouting. They are being pushed back, and there is nobody behind them but you.',
  'They come through the wet grass faster than men should, and a hole has opened in your second line as wide as a gate.',
  'Your men ran to the stream without waiting for one another. Now half of them are across it, and they are being cut off.',
  'They are out of the mist before the second flight of javelins, and your standard has gone down. Nobody has picked it up yet.',
  'The soft ground has them by the ankles, and the enemy has seen it, and the whole of his weight is coming your way.',
  'The cloak works too well. The enemy knows where to look for a general as well, and his best men are making for you.',
];
export const STAFF_SIEGE: Line[] = [
  'The siege has gone on so long that the camp has streets. HE wants the outer wall today, and has given you MINE. The ram has been at the same corner since midnight. When it goes in, a second wall is standing behind the first, new, and the defenders are on the top of it.\n\nThe front ranks have stopped in the gap between the two, and it is happening in front of you.',
  'HE has raised a bank against the wall, and it has taken every tree for ten miles. You have MINE, at the foot of it. At noon the defenders undermine it, and set the props on fire. The bank goes down into the hole with the towers and the men on it.\n\nOut of the smoke, through a gate that nobody was watching, comes the sortie, and it is coming at you.',
  'There is a breach at last, about as wide as a wagon. HE gives you MINE and points at it. They are waiting inside, on the roofs on both sides of the lane, with tiles, with boiling oil and with everything that a house has in it.\n\nThe first century has gone in and does not come out, and the second is looking at you.',
];

// ————— the doors at dawn —————
type AskId = 'lawsuit' | 'loan' | 'post' | 'dowry' | 'creditor';
/** What the client asks for, after "He asks for". The first of each is in engine/salutatio.ts. */
export const ASK_WORDS: Record<AskId, Line[]> = {
  lawsuit: ['help with a lawsuit: his partner has sold their one mule, and kept the money and the harness', 'a word in court for his brother, who hit a tax-gatherer\'s man and does not deny it', 'help with a lawsuit about a party wall. He has brought a piece of the wall', [212, 340, 'help with a petition: he has written to the governor four times about his farm, and each time the answer sends him to another office']],
  loan: ['the loan of a few months\' rent, until trade picks up', 'a loan for a new roof over his shop, since the old one has come in on a month\'s work', 'the loan of the price of an ox. He describes the ox, which is dead, with real feeling', [-216, -201, 'a loan to buy back his son\'s helmet and sword, which the boy pawned on the way home from the army'], [250, 340, 'a loan in good old silver, if you have it. The new coin is refused at the mill']],
  post: ['a place for his son, who can read, and who faints at the sight of the fish trade', 'a recommendation for his nephew to somebody\'s bailiff; the boy is strong, he says, and stops there', 'a word to the aediles, so that his cousin can sell sausages by the baths without being moved on', [6, 300, 'a letter to an officer he has heard you know, so that his son can join the watch and not the legions']],
  dowry: ['help with a dowry for his sister. She is thirty, and has been keeping house for five brothers, and has at last been asked', 'something toward a dowry. The young man is a good young man, and his mother can count', 'help with a dowry: he had one saved, and then there was the fire'],
  creditor: ['protection from the man he owes, who has taken to standing outside the shop every morning and saying nothing', 'help with a debt that was forty and is now two hundred, and he cannot find out how', 'a word to his landlord, who has had the door taken off its hinges as a hint'],
};
for (const k of Object.keys(ASK_WORDS) as AskId[]) ASK_WORDS[k].push(...ASKS_BY_AGE[k]); // what each age asks for, after the older lines
export const TURNED_AWAY: Line[] = [
  'He goes away without looking at anyone, pulling his toga straight. Others in the atrium saw it',
  '"No, sir. Of course, sir," he says, and stands there a moment longer, in case you had not finished. Others in the atrium saw it',
  'He has walked in from the ninth milestone. You learn that afterwards, from the men who watched him set off back',
  'He thanks you. It would have been easier if he had not. The line behind him has gone very quiet',
  'He kisses your hand all the same, because it is the custom, and his is shaking. Others in the atrium saw it',
  'He turns round to the men behind him, and lifts his shoulders, and goes. You see several of them deciding not to ask',
];
export const BASKET: Line[] = [
  'He takes the sportula and bows his way out',
  'He looks into the basket: a sausage, some bread, a few coins. "The bread is fresh," he tells the man behind him with some surprise',
  'He had come for more, and he goes with a basket. But he goes with a basket, and there are houses in this street where they do not get that',
  'He says that it is for his children, and by the door he has eaten the sausage',
  [60, 120, 'He counts the coins at the door: a hundred farthings, as in every other house. "It is the same at the next one," he says, "but there they count them at you"'],
];

// ————— market day: more of each kind, for the ages —————
export const MARKET_MORE: Record<string, Line[]> = {
  petition: [
    [-216, -211, 'Three farmers from Campania are standing by your door with everything they own on one cart. Hannibal\'s horsemen have had the rest. They were told that you were of their tribe, or your father was, and they want to know where they should go.'],
    [-133, -100, 'A man from the hills says that he has the land commissioners\' stone in one corner of his field and his neighbour\'s in the other, and that both of them are official. He has made a drawing of it on a cabbage leaf.'],
    [-85, -30, 'An old soldier and the man who used to own his farm have come in on the same cart. The one was given it, and the other was never paid. They have been sharing the house since the spring. They would like somebody to tell them who is whose guest.'],
    [70, 230, 'The magistrates of a town that your grandfather once did a favour have sent two of themselves, in clean togas, about their new baths. The baths are finished. There is no water in them.'],
    [235, 340, 'Four men have come in from the country to ask how they can stop being town councillors. They have to make up out of their own pockets whatever tax the town cannot pay. One of them has offered to be a shepherd.'],
  ],
  rumour: [
    [-216, -201, 'A drover says in the market that he sold cattle last month to a gentleman who paid in Carthaginian silver. When he sees you listening he says that it was somebody else, and somewhere else.'],
    [-80, -44, 'The market is empty by noon. Everyone has gone to stand where some candidate\'s people are giving away oil. The man who sweeps up after them tells your freedman who paid for the oil, and who is to be shouted at on the next market day.'],
    [14, 280, 'A man in a good cloak is asking the stallholders what they think about the price of corn, and about Caesar. They say that they think very well of both. One of them comes round by the back way to tell you that he asked about you, too.'],
    [284, 340, 'A clerk from the prefect\'s office is drinking with a mule-driver, and is explaining how the new tax will be reckoned. The mule-driver is not listening. You are.'],
  ],
  dealer: [
    [-200, -140, 'A soldier just back from the East has spread out a blanket: two drinking cups, a silver foot off a couch, and a small bronze dancer, green with age. He does not know what she is. He carried her from Greece in a sock.'],
    [-60, 60, 'A Campanian painter has come with a cartload of small pictures: lemons, a dead hare, a door half open. The hare, he says, is the one that everybody wants.'],
    [131, 230, 'A dealer has a case of engraved gems, and shows them to you on black cloth, one at a time. The last is a very small Antinous, or a very small Bacchus. He leaves it to you.'],
    [250, 340, 'A widow is selling her husband\'s silver plate by the steps of the basilica, and she wants each coin weighed before she will take it. It is good plate, with hunting on it.'],
  ],
  farms: [
    [-216, -211, 'Your bailiff walks in, since the mule has been taken for the army. The vines have not been pruned: there is nobody left to do it but his wife and two old men. He saw smoke on the hills towards Capua, and he thinks that you ought to know which hills.'],
    [-73, -71, 'Your bailiff has come in for market day and does not want to go home. Two of the herdsmen have gone off to the slave army, with the horses. The rest are very polite, he says. They have never been so polite.'],
    [165, 190, 'Your bailiff\'s boy has come in his place. There is sickness on the farm: six are dead, and the rest have picked what they could of the olives. His father told him to say that the accounts were up to date.'],
    [250, 340, 'Your bailiff has come in with the market carts. The tenants at the lower farm have gone, in the night, with their beds. They have not gone to the barbarians, he says. They have gone to the senator next door, who has a wall, and no tax-collector gets past it.'],
  ],
};
export const JUDGED: Line[] = [
  'You hear both sides, walk the ground in your head, and split the difference. They go home grumbling about you to everyone they know, which is a kind of fame.',
  'You decide in the end for the one who spoke less. The other is so astonished that he forgets to complain until he is at the gate.',
  'It takes until noon. You find that they agree about everything except who said it first, and you make them say it together.',
  'You ask what their fathers would have done. There is a pause. "Fought," says one. "Well, then," you say, and they look at each other, and go away to have a drink.',
  'You give your judgment, and give your reasons, and see that they have not listened to the reasons. But they like it that there were some.',
];
export const GOSSIP: Line[] = [
  'For the price of an amphora you learn who has been saying what, and to whom. It is worth knowing.',
  'It costs you more than it ought to. Half of it is spite, and a quarter you knew. The last quarter you carry home as if it might spill.',
  'He takes the money and tells you, and it is the truth: you can see it from how little he enjoys it.',
  'It is not what you feared. It is quite another thing, which you had not thought of, and you are glad to have it in time.',
];
export const BOUGHT: Line[] = [
  'It looks very well in the atrium. Your friends are too polite to ask what you paid.',
  'At home you put it in three different places. In the end it stays where the slave had set it down.',
  'You pay too much. By the evening you have decided that it was a bargain, and by the next market day you have told two people so.',
  'Your steward writes it down as "for the house", and looks at it for a long time, and says nothing.',
];
export const RODE_OUT: Line[] = [
  'Three days in the country: the vines, the smell of the press, a dinner of beans and bacon. You come back to Rome lighter.',
  'You walk the ditches with him in borrowed boots. Nothing you say about the drains is of any use to anybody. You sleep as you have not slept since the spring.',
  'You had meant to look at the accounts. You sit under the fig tree, and somebody\'s child explains to you about the goats. It is quite enough.',
  'It rains for the three days. You help to mend a wall, badly, and an old man mends it again behind you when he thinks that you have gone in.',
];

// ————— the great man's errands, told again —————
/** Other ways for the same task to come about (engine/tiroPatronus.ts): each fits the three answers of its scene. */
export const ERRANDS: Record<string, Line[]> = {
  tiro_t_notes: ['He has a case that he does not like, against a man that he does, and he has slept badly on it. He wants somebody behind him in court with tablets who will write down what was really said, and not what everybody remembers afterwards.', 'The other side has three speakers, and he has himself and you. "They will take it in turns," he says. "One will be angry, and one will be learned, and the third will contradict them both. I want to know when." You are to sit at his back with the tablets.'],
  tiro_t_letter: ['He has written to a man at Ostia who does his business there, and has sealed it, and unsealed it, and written it again. "It must go today," he says. "Not by one of my own people. They are watched." He does not say by whom.', 'There is a ship at Ostia that sails with the morning wind, and there is a letter which must be on it. He looks at the four slaves by the door, and gives it to you. "It is only about some timber," he says. No one had asked him.'],
  tiro_t_names: ['His name-slave has a fever, and tomorrow is the Kalends, when they all come. "You will stand behind me," he says. "There are about three hundred. The fat one is Rufus. There are five called Rufus."', 'He has found out that he called a client by his dead brother\'s name, twice, in front of everybody. It has upset him more than a lost vote. You are to stand with him at the door every morning for a month, he says, until one of you knows them all.'],
  tiro_t_dinner: ['Somebody has fallen ill, and there is a ninth place at his table. You are on the end of the lowest couch, with your elbow in the draught. For three courses nobody has spoken to you. Then a consular says: "And what do the young men think?" and nine faces turn round.', 'It is a dull dinner. Two old men are quarrelling about a battle that both of them missed. Your host catches your eye down the length of the table, and very slightly raises one eyebrow. You are being asked to do something about it.'],
  tiro_t_law: ['Two days in every month he sits in his atrium and gives opinions on the law to whoever comes. They come in from the country, with sacks. He has the stool put beside his own for you. "Listen to what they leave out," he says.', 'A woman has come about a well, a freedman about a name, and a very angry man about a will. He takes them one after another, without a book, and gives each his answer in about ten words. You are at his elbow, and he has just looked round to see if you are awake.'],
  tiro_t_accounts: ['A farm of his has made exactly the same money three years running. "In the second year there was a flood," he says. He pushes the tablets over to you. "The steward is outside. He is a very pleasant fellow. Go through it with him."', 'He has been shown a figure for roof-tiles that would cover the Capitol. He could ask his steward about it. But the man was a present from his mother, he says, and he would sooner that it came from you. The books are on the table, and the steward is standing beside them.'],
  tiro_t_quarrel: ['He gets up to speak on the bill, and a drum begins. There are forty of them, all together, down at the front, and they have been fed. He stops. They stop. He opens his mouth, and the drum begins again. Then somebody throws a tile.', 'They let him say one sentence. After that they sing: it is a short song, about his wife. He stands there with his arm out, as he was taught. A cabbage-stalk goes past his ear, and then a stone.'],
  tiro_t_reading: ['He has written a history of his own year in office, in three books, and tonight he will read the second. The invited guests are coming in one by one, with the faces of men who go to have a tooth out. He has put you in the middle of the front row.', 'It is a tragedy this time. He has done all the parts himself, and has a different voice for the queen. "I want the truth," he says to you before he goes in, with his hand on your arm. His hand is damp.'],
  tiro_t_son: ['HIS SON has not been home for two nights. "He is with friends," says his father, in the voice in which one says that a house is on fire. The friends are to be found in a cookshop behind the Circus, among some drivers and a man with one ear. He wants him brought back before his mother knows.', 'There is a bill on the table from an inn by the Tiber: for wine, for a table, for a window, and for somebody\'s teeth. HIS SON signed it. "I cannot go down there," says his father. "They would know that it mattered."'],
  tiro_t_sick: ['The doctors have forbidden him wine, visitors and politics, and he has sent for you in order to have at least one of the three. He is propped up on four pillows, and very yellow. "Sit there," he says, "and do not be cheerful."', 'He has been carried out into the garden in the sun, and he is so light now that one slave did it. He would like some company in the afternoons, he says. He does not ask for it to be good company.'],
};

/** What he says to you when the errand is done and he has seen how: well done, or badly, in his own manner. */
export const REMARKS: Record<Manner, { good: Line[]; bad: Line[] }> = {
  blunt: {
    good: ['"Good," he says. It is the whole of the speech, and you live on it for a week.', '"I have had grown men who could not have done that," he says, and shouts for his shoes.', '"You will do," he says. "Do not get pleased with yourself. It shows in your walk."'],
    bad: ['"No," he says. "Again, and better, and not today."', '"I have seen it done worse," he says. He considers. "Once."', '"Go home," he says. "Think about it. Then stop thinking about it, and come back tomorrow."'],
  },
  smooth: {
    good: ['"I shall mention this to nobody," he says, "in several houses."', '"How fortunate that I sent you," he says, "and not somebody I should have had to thank."', '"You know, I had quite meant to be disappointed," he says.'],
    bad: ['"It does not matter in the least," he says, so gently that your ears burn.', '"I am sure that you had a reason," he says. "I look forward to it."', '"We shall say that you were unwell," he says. "You were, were you not?"'],
  },
  kind: {
    good: ['"There, I knew it!" he says, and tells the door-keeper, who had not asked.', '"I was not half as good at your age," he says. "Have you eaten? You have not eaten."', 'He pats your cheek, and is sorry at once, since you are too old for it. "I forget," he says.'],
    bad: ['"I did the very same thing once," he says. He did not, you think, but it was good of him to say so.', '"It is one day," he says. "There are a great many days."', '"Do not look like that," he says. "Come and eat something. It is only the Forum."'],
  },
  grave: {
    good: ['"That was properly done," he says. He goes back to his letters. You see that he has moved the lamp, so that you have some of the light.', '"I shall write to your family," he says. "They ought to be told such things."', '"Remember how you did that," he says. "One forgets the good ones."'],
    bad: ['"You know what was wrong with it," he says, "so I need not tell you." He is right, and it takes you all night to stop knowing it.', '"I expected more," he says. "I still do." You cannot make out whether that was a kindness.', '"Mistakes are to be made early," he says. "It is early."'],
  },
};
/** The month at his side, when he has no new thing to say to you. */
export const AT_HIS_SIDE: Line[] = [
  'You carry his documents, and he walks fast.', 'You learn which doors he goes in at, and which he walks past, and that he walks past them on purpose.', 'You hold his place in three queues, and lose it in one.',
  'He says nothing to you for nine days. On the tenth he asks what you thought of it all, and does not wait to hear.', 'You find out that great men spend a surprising part of the day in finding their slippers.', 'You stand behind him while he is bored by a deputation, and you learn how it is done with the eyes open.',
  'It rains, and the cases are heard under the colonnade, and you hold the end of somebody else\'s cloak.', 'You copy out nine letters which all say no, and no two of them in the same words.',
];
