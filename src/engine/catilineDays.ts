// The winter of Catiline, lived day by day (R538b; the arc itself is engine/arcCatiline.ts, the debate of 5 December
// engine/republicBeats.ts catiline_debate). For a senator: the dawn of 7 November at Cicero's door, the session of the
// 8th (cat_oration), Catiline's answer; the letters of 3 December, the freedman on the night of the 4th, the debate, the
// Tullianum. For a man of the city outside the House: the speech of the 9th in the Forum, the new Jupiter of the 3rd, the
// armed knights of the 5th and the lamps that night. A man of fighting age may ride north that night, and stands in the
// line at Pistoria. And for the soldier or officer of Pompey's army that same summer: the siege of the Temple hill, before
// Pompey goes in (engine/hierosolyma.ts hier_pompeius).
// Sources:
// - the two callers at dawn, Gaius Cornelius a knight and Lucius Vargunteius a senator, Curius and Fulvia, the shut door:
//   Sallust, Catiline 28; Cicero, Catilinarians 1.9–10. The guard, the knights round Jupiter the Stayer: Cicero, Cat. 1.21.
// - Catiline's answer, eyes down, "a tenant citizen of the city of Rome", the shouts, the fire and the ruin: Sallust 31.7–9;
//   he left that night with a few for Manlius' camp: Sallust 32. "Abiit, excessit, evasit, erupit": Cicero, Cat. 2.1.
// - 3 December: the Allobroges stopped at the Mulvian Bridge in the night, the seals, Lentulus' grandfather, Cethegus and
//   his good ironware: Cicero, Cat. 3.5–13; the statue of Jupiter set up that morning, facing the sunrise and the Forum:
//   Cat. 3.20–21.
// - Lentulus' freedmen and clients going round the workshops, Cethegus' household: Sallust 50.1; Cicero, Cat. 4.17.
// - the armed knights on the slope of the Capitol, all the orders giving in their names: Cicero, Cat. 4.14–16; swords
//   shown to Caesar: Sallust 49.4. The Tullianum, twelve feet down, dark and stinking: Sallust 55. "They have lived", the
//   lamps and torches at the doors, the women on the roofs: Plutarch, Cicero 22.
// - Pistoria: Antonius' gout, Petreius thirty years a soldier who knew the men by name and by their deeds, Catiline sending
//   the horses away, Marius' eagle: Sallust 59; the end, the wounds in front, the men who turned over the dead and found a
//   friend, a guest-friend or a kinsman: Sallust 60–61.
// - Jerusalem, 63 BC: the ravine filled, the seventh days, the engines from Tyre, the great tower, Faustus Sulla and the
//   centurions Furius and Fabius: Josephus, Jewish War 1.145–149; Antiquities 14.58–70.
import type { GameState } from './types';
import { arcState, living } from './arcs';
import { chain, commonerHere, day, fightingAge, inCity, noteDay, scene, senatorHere } from './hingeDays';
import { holds, TEMPLE_DAYS, there } from './hierosolyma';
import { republicStands } from './timeline';
import { player } from './util';

const ARC = 'catiline';
chain('catiline', 'The Winter of Catiline', 'hg_cat_dawn');
const on = (s: GameState): boolean => !!arcState(s, ARC) && republicStands(s) && !!living(s, 'cicero');
const both = (s: GameState): boolean => on(s) && !!living(s, 'catiline');
const senator = (s: GameState) => both(s) && senatorHere(s);
const street = (s: GameState) => both(s) && commonerHere(s);

// ————————————————— November —————————————————
scene({
  id: 'hg_cat_dawn', key: 'catiline', n: [1, 7], image: '🚪', title: 'The Consul Is Not at Home', who: senator,
  text: 'The seventh of November, before light. You have come to Cicero\'s door for the morning greeting, and there is a crowd in the street and no one going in. The porter has the chain up. He reads names off a tablet through the gap.\n\nTwo men are on the step ahead of you, a knight named Gaius Cornelius and the senator Vargunteius. They have come early too, they say, to pay their respects to the consul. Neither has ever done it before. Vargunteius keeps his right arm inside his cloak. The porter says that the consul is not at home to them, today or any day. A lamp moves behind the shutters upstairs.',
  choices: [
    { label: 'Ask Vargunteius, loudly, what he has under his cloak.', say: 'He says it is a cold morning. Several people laugh, and several do not. The two of them go off down the hill, not quite running, and by noon the consul has heard who asked', gain: { dig: 2, stress: 3, like: [['cicero', 6, 'you spoke up at my door']] } },
    { label: 'Give the porter your name, and wait to be let in.', say: 'The chain comes off for you. Upstairs Cicero is dressed, and has been all night. He tells you to be at the temple of Jupiter the Stayer tomorrow, and to sit where he can see you', gain: { inf: 2, like: [['cicero', 3, 'you came to my door that morning']] } },
    { label: 'Walk home the way you came.', say: 'You tell your own porter to put the chain up. He has never been asked to in daylight before', gain: { stress: -2 } },
  ],
});
scene({
  id: 'hg_cat_reply', key: 'catiline', n: [2, 7], image: '🏛', title: 'A Tenant Citizen', who: senator,
  text: 'Catiline gets up to answer. He keeps his eyes on the floor and his voice low. He begs the fathers not to believe such things of him lightly. He is a patrician; he and his forefathers have done Rome more than one service. Is it likely that he should need to ruin the Republic, and that it should be saved by Marcus Tullius, a tenant citizen of the city of Rome?\n\nHe would go on, but the benches will not have it. They shout him down: enemy, murderer of his country. He lifts his head then. Since he is hemmed in by his enemies and driven to the edge, he says, he will put out his own fire by pulling the house down. He walks to the door. It takes him past you.',
  choices: [
    { label: 'Shout with the rest.', say: 'It is easy to do. You hear your own voice in it and do not know it at first. By morning he is on the Aurelian Way with a few friends, and the knights at the doors are telling each other that they saw him go', gain: { by: [['optimates', 3], ['populares', -2]] } },
    { label: 'Stand in his way, and tell him to give himself up to a friend\'s custody.', check: { stat: 'oratory', dc: 13, say: 'He looks at you as one looks at a chair left in a passage, and goes round. Someone behind you laughs', gain: { dig: -2 } }, say: 'He stops. "I offered," he says. "I offered to live in Cicero\'s own house. He said the walls were not thick enough." He goes round you, and leaves Rome that night; but the whole House saw one man try', gain: { dig: 5 } },
    { label: 'Let him pass, and look at who gets up to follow him.', say: 'Nobody does. But there are men on those benches looking very hard at their shoes, and you know most of them. He is gone from the city before midnight', gain: { up: 'intrigue' } },
  ],
});
scene({
  id: 'hg_cat_forum', key: 'catiline', n: [1, 5], image: '🗣', title: 'He Is Gone, He Has Left Us', who: street,
  text: 'The ninth of November. The shops round the Forum are shut and everyone is at the Rostra, because the consul is going to say what happened in the Senate yesterday. You have it already from a barber, who had it from a litter-bearer: Catiline sat down and the bench emptied round him.\n\nCicero comes up quickly, a thin man with a long neck. He has got rid of him, he says; or let him go; or seen him off as he went. He is gone, he has left us, he has got away, he has broken out. And those he left behind, says the consul, the ones with the oiled hair, are here in the Forum now. People turn and look at each other. A man beside you, who owes money in three streets, is looking at you.',
  choices: [
    { label: 'Cheer the consul.', say: 'You cheer. The man beside you cheers too, a little late', gain: { by: [['optimates', 3]], like: [['cicero', 2, 'you cheered me in the Forum']] } },
    { label: 'Ask aloud why he let him go, if he knew.', check: { stat: 'oratory', dc: 11, say: 'You are told to be quiet by a baker twice your size, and are', gain: { stress: 3 } }, say: 'It is what everyone is thinking, and it gets a growl from the whole of that side. Cicero hears it. He had rather be called too gentle than a tyrant, he says; and for the next half hour he explains why', gain: { pop: 3, dig: 1 } },
    { label: 'Buy the man beside you a drink, and hear what he owes.', say: 'It is eleven thousand, and he says new accounts would have been the saving of him. He never went to any dinner, he says. You had not asked him about a dinner', gain: { money: -2, up: 'intrigue' } },
  ],
});

// ————————————————— December —————————————————
scene({
  id: 'hg_cat_letters', key: 'catiline', n: [3, 7], image: '📜', title: 'Whose Seal Is This?', who: senator,
  text: 'The third of December, in the temple of Concord. In the night two praetors stopped the envoys of the Allobroges on the Mulvian Bridge, with letters on them. The consul has not opened them. He has the letters on a table, tied and sealed, and has sent for the men who wrote them.\n\nHe asks Cethegus first about the swords and daggers they have just carried out of his house. Cethegus says he has always been a lover of good ironwork. Then the thread is cut and his letter read, and he has nothing to say. The praetor Lentulus is shown a seal. He nods: it is his. "It is a well-known face," says Cicero. "Your grandfather. He loved his country. He ought to have stopped you, even without a tongue."\n\nA man two places along from you has gone the colour of tallow. You have dined at his house.',
  choices: [
    { label: 'Move your seat next to him, and say nothing.', say: 'He gets through the afternoon. No letter with his name on it is ever found, and he never mentions it, and at every election afterwards his freedmen come to ask what you need', gain: { inf: 5, stress: 4 } },
    { label: 'Offer to take one of the prisoners into custody in your own house.', say: 'The House has parcelled the five out among senators. You feed yours for two days in the room over the stable. He asks for writing things, and you say no, and he asks for dice', gain: { dig: 3, stress: 4, like: [['cicero', 5, 'you held one of the five in your house']] } },
    { label: 'Move the thanks of the House to the consul.', say: 'It is carried without a voice against it: a thanksgiving to the gods for a man in a toga, who saved the city from burning, the citizens from the sword and Italy from war. Cicero listens to every word of it', gain: { by: [['optimates', 4]], like: [['cicero', 4, 'you moved the thanksgiving']] } },
  ],
});
scene({
  id: 'hg_cat_freedman', key: 'catiline', n: [4, 7], image: '🌙', title: 'The Night Before the Nones', who: senator,
  text: 'The fourth of December, after supper. Your doorkeeper brings in a man in a good cloak who will not give his name in the hall. He is a freedman of Lentulus. The freedmen of that house have been round the workshops today, and the wine-shops behind the Velabrum, asking who would come out tomorrow and take the praetor back from the house where he is held.\n\nHe has not come to ask for that. He wants to know whether you will speak tomorrow, and if you do, whether you would think of exile. He says it to the lamp. The consul\'s watch goes by in the street, and he stops talking until it has gone.',
  choices: [
    { label: 'Tell him you will speak for his patron\'s life.', say: 'He takes hold of your hand and does not seem to know how to let go of it. What you will really say tomorrow is your own affair', gain: { by: [['populares', 4]], stress: 4 } },
    { label: 'Send him away, and send word to the consul of the workshops.', say: 'The man looks at you once and goes out by the kitchen. By dawn there are knights at every corner from the Velabrum up. Nobody comes out of the workshops', gain: { by: [['optimates', 4]], like: [['cicero', 5, 'you warned me of the workshops']] } },
    { label: 'Give him wine, and tell him the truth: it will be death.', say: 'He nods several times. "He brought me up," he says. "He taught me to read off his own father\'s letters." He finishes the wine, because it would be rude not to', gain: { dig: 1, clients: 1, stress: 2 } },
  ],
});
const vixit = (s: GameState) => noteDay(s, 'On the Nones of December the five were taken down into the Tullianum and strangled, without trial, and the consul told the crowd: "They have lived."');
/** he may go north after the lamps are out */
const north = (s: GameState): string | null => fightingAge(s);
const rideNorth = (s: GameState): string => { s.flags.hgx_pistoria = 1; return ''; };
scene({
  id: 'hg_cat_pit', key: 'catiline', n: [6, 7], image: '⛓', title: 'They Have Lived', who: (s) => on(s) && senatorHere(s),
  text: 'It is getting dark. The consul has not waited for tomorrow. He goes up the Palatine himself to fetch Lentulus, and you are one of the senators who walk round them, down the Sacred Way and across the Forum. The crowd makes room and says nothing at all. It is like a procession at some old rite that the young have not been told about.\n\nAt the foot of the Capitol there is a door, and under the door a stone chamber, twelve feet down, black and stinking. Lentulus was consul eight years ago. He is let down through the hole. Then the other four, one at a time. There are men standing about in the Forum in knots, waiting for night to do something; they do not know yet. Cicero turns round on the step and says one word to them, in a loud voice. "They have lived."',
  choices: [
    { label: 'Walk home beside the consul.', say: 'They light him home. There are lamps and torches at every door, and women on the roofs to see him go by, and the men who shout for him call him the saviour of the city. Some of it falls on you', gain: { dig: 3, pop: 2, like: [['cicero', 4, 'you walked home beside me on the Nones']] }, also: { hint: '', act: vixit }, record: 'walked home beside Cicero on the Nones of December.' },
    { label: 'Stay until the last of the five has gone down.', say: 'Somebody ought to be able to say how it was done. It takes less time than you would think. A jailer asks whether you want the ropes back', gain: { up: 'learning', stress: 6 }, also: { hint: '', act: vixit } },
    { label: 'Go to the houses of the dead, and tell the women.', say: 'Lentulus\' wife is Julia, a Julian of the Caesars, with a son of twenty from her first husband. The boy is called Marcus Antonius. He opens the door himself, and hears you out, and asks which of them voted', gain: { by: [['populares', 4]], dig: 1, stress: 5, like: [['cicero', -3, 'you went to the houses of the five']] }, also: { hint: '', act: vixit } },
    { label: 'Ride north tonight, to the army that is hunting Catiline.', only: north, say: 'Antonius\' camp is in Etruria, and his legate Petreius wants men who can sit a horse. You are given a letter to carry, so that there is a reason for you', gain: { dig: 2 }, also: { hint: 'you will be in the line when they catch him, and a battle can cost your life', act: (s) => { vixit(s); return rideNorth(s); } } },
  ],
});
scene({
  id: 'hg_cat_statue', key: 'catiline', n: [2, 5], image: '🗿', title: 'Jupiter Faces the Sunrise', who: street,
  text: 'The third of December. All morning, while the doors of Concord were shut and the Senate sat behind them, a gang has been hauling a bronze Jupiter up on to a tall column on the Capitol. The soothsayers ordered it two years ago, after the lightning. He was to face the sunrise, and the Forum, and then hidden plots would come to light. The contractors have been late, as contractors are.\n\nNow it is dusk, and Cicero comes out and tells you all what was in the letters. The city was to burn in twelve places. The slaves were to be raised, and the Gauls\' horse brought over the Alps. He points up. The god was set in his place this very morning, he says, at the same hour the prisoners were led across the Forum. Every head goes back. Your own room is on the third floor of a wooden house.',
  choices: [
    { label: 'Go home and fill every bucket you have.', say: 'By midnight the whole stair is doing it, and an old woman on the first floor is telling the fire where it may go. Nobody sleeps, but they know your name on that stair now', gain: { pop: 2, clients: 1, stress: 2 } },
    { label: 'Ask the man next to you why the contractors finished today.', say: 'He is a mason, and he has thought about that too. "The consul paid them last week," he says. You both look up at the god for a while', gain: { up: 'learning' } },
    { label: 'Give a coin for the thanksgiving.', say: 'It goes into a basket with a great many others. The people who would have voted for new accounts in July are saying that they never trusted him: a debt is one thing, but a man\'s clothes and his tools are in that house', gain: { money: -5, by: [['optimates', 2]], stress: -3 } },
  ],
});
scene({
  id: 'hg_cat_clivus', key: 'catiline', n: [3, 5], image: '⚔', title: 'The Slope of the Capitol', who: street,
  text: 'The Nones of December. The Senate is in Concord to say what is to be done with the five, and the whole slope of the Capitol above it is full of men in arms: knights mostly, with Cicero\'s friend Atticus at their head, and behind them anybody who has a sword. There are clerks with tablets taking the names of those who will serve. The clerks are not asking what rank you are, which is new.\n\nDown in the Velabrum they are taking names too, more quietly. A freedman of Lentulus stops you by the oil-sellers. There is a day\'s wage in it, he says, for a man who will come and stand in a street when he is told to, and another if there is any pushing.',
  choices: [
    { label: 'Give your name on the slope.', say: 'You are lent a stick. You stand from noon till dusk among bankers, who are cold, and when a senator who spoke for mercy comes out on the steps you see twenty of them draw. Nobody uses it. You are told that you saved the city', gain: { by: [['optimates', 4]], dig: 1, stress: 3 } },
    { label: 'Take the freedman\'s money, and stand where he says.', risk: { p: 0.35, what: 'the watch takes your name', say: 'A patrol of knights comes round the corner before anything has begun, and a clerk with them. He writes slowly and asks you how it is spelled', gain: { dig: -4, stress: 5 } }, say: 'Forty of you stand in a street behind the Velabrum until it is dark. Nobody comes to tell you to do anything. Then somebody comes to tell you that it is too late', gain: { money: 4, by: [['populares', 3]] } },
    { label: 'Open your shop, or your door, and keep out of it.', say: 'You are the only door open in the street. You sell nothing, but three frightened people come in and sit down, and one of them is a senator\'s cook', gain: { pop: 1, stress: 2 } },
  ],
});
scene({
  id: 'hg_cat_lamps', key: 'catiline', n: [4, 5], image: '🕯', title: 'Lamps at the Doors', who: (s) => on(s) && commonerHere(s),
  text: 'You are in the Forum at nightfall when they bring Lentulus across, with the consul walking beside him and senators all round. He is wearing his own cloak. A praetor resigned his office on the third; it is the first time you have seen one walk without lictors. They take him in at the little door under the Capitol, and presently the consul comes out alone, and then goes in again with another. Five times.\n\nWhen he turns round for the last time there are still men standing in the corners who mean to try something. "They have lived," he says. For a moment there is no noise. Then someone lights a torch.',
  choices: [
    { label: 'Put a lamp at your door like everyone else.', say: 'The whole hill is lit up like a feast. The women are on the roofs to see him go home. He looks into every face, as if to be sure that each of them has seen him', gain: { pop: 1, stress: -4 }, also: { hint: '', act: vixit } },
    { label: 'Leave your door dark.', say: 'It is noticed. One neighbour stops speaking to you, and two others, whom you hardly knew, begin to. No citizen was ever put to death without the people, says one of them; not a praetor and not a pickpocket', gain: { by: [['populares', 4], ['optimates', -2]] }, also: { hint: '', act: vixit } },
    { label: 'Ride north tonight, to the army that is hunting Catiline.', only: north, say: 'They are taking anyone who can march. You find the road by the men who are already on it, and on the sixth day somebody in a hurry gives you a shield', gain: { dig: 1 }, also: { hint: 'you will be in the line when they catch him, and a battle can cost your life', act: (s) => { vixit(s); return rideNorth(s); } } },
  ],
});

// ————————————————— Pistoria —————————————————
const rode = (s: GameState) => !!s.flags.hgx_pistoria && player(s).alive && !player(s).exiled;
scene({
  id: 'hg_pist_line', date: [-62, 0], key: 'catiline', n: [1, 2], image: '🛡', title: 'The Plain at Pistoria', who: rode,
  text: 'January, and snow on the passes. Metellus is on the far side of them with three legions, and you are on this side, and Catiline is in between with about three thousand men and nothing left to eat. The consul Antonius was his friend once. This morning Antonius has the gout, and has given the army to his legate.\n\nPetreius has been thirty years a soldier. He rides along the line and stops at one man after another and calls him by his name, and tells the man beside him what this one did, and where. He asks them to remember that they are fighting robbers with no armour, for their own hearths. Across the plain Catiline has sent every horse away, his own first, so that nobody can leave. He is standing by an old silver eagle. They say it was Marius\', from the Cimbrian war. A good half of them have only sharpened stakes.',
  choices: [
    { label: 'Ask for a place in the front, with the veterans.', say: 'Petreius looks you over and asks whose son you are. Then he points. The man on your left was at the Cyzicus lines and tells you to keep your elbow in', gain: { dig: 2, stress: 3 }, then: () => 'hg_pist_field', also: { hint: 'the danger in the fight is greater', act: () => '' } },
    { label: 'Stay with the praetorian cohort, by the legate.', say: 'It will go in last, he says, and it will go in at the middle', gain: { stress: 1 }, then: () => 'hg_pist_field2' },
    { label: 'Hold the horses.', say: 'Somebody has to. From the slope you see the whole of it, like a thing on a table', gain: { dig: -1 }, then: () => 'hg_pist_after' },
  ],
});
const field = (id: string, p: number, first: string): void => scene({
  id, key: 'catiline', n: [2, 3], image: '⚔', title: 'Catiline\'s Men', who: rode,
  text: `${first}They do not throw their javelins. They drop them, on both sides, and it is swords at once. You had been told about slaves and bankrupts, and perhaps there are some. The man in front of you holds his shield like someone who learned it under Sulla. He has grey in his beard. There is no shouting on their side at all. Catiline is up and down behind them with the light troops, putting a fresh man wherever one goes down, and when he sees where the line is going to break he goes there himself.`,
  choices: [
    { label: 'Go in after him.', mark: ['pist', 1], die: { p: p + 0.1, how: 'killed at Pistoria, in the line against Catiline' }, say: 'You see him ten yards off, in the thick of it, with his head down like a man walking into rain. Then you see only backs. When the space opens he is lying there, and you did not do it, but you were the third man to reach him', gain: { dig: 7, health: -10, up: 'martial' }, then: 'hg_pist_after' },
    { label: 'Keep the line, and keep your shield up.', mark: ['pist', 1], die: { p, how: 'killed at Pistoria, in the line against Catiline' }, say: 'It goes on far longer than it should. Not one of them turns round. They have to be killed where they are, each on the ground he was given, and it is done', gain: { dig: 4, health: -6 }, then: 'hg_pist_after' },
    { label: 'Call to the man in front of you to give himself up.', mark: ['pist', 1], die: { p: p / 2, how: 'killed at Pistoria, in the line against Catiline' }, say: '"To whom?" he says. He sounds as if he would like to know. You are parted by the press, and later you find him, facing the way he had been facing', gain: { stress: 5, dig: 2 }, then: 'hg_pist_after' },
  ],
});
field('hg_pist_field', 0.1, '');
field('hg_pist_field2', 0.05, 'Petreius sends the guard cohort in at the centre when the wings are locked, and you go with it. ');
scene({
  id: 'hg_pist_after', key: 'catiline', n: [3, 3], image: '⚱', title: 'What the Camp Came Out to See', who: rode,
  text: 'Nearly every one of them covers with his body the place where he stood in the line. All the wounds are in front. No free man was taken alive, on the field or in flight. Catiline himself is a long way out beyond his own dead, among yours, and he is still breathing a little when they find him. His face has not changed.\n\nThe men come out from the camp to look, and to see what there is to be had. They turn the bodies over. You hear one man laugh, and then another begin to swear in a high voice, because he has found his sister\'s husband. It is like that all over the field. You turn one over yourself. He had a stall by the Porta Capena.',
  choices: [
    { label: 'Bury him yourself.', say: 'It takes the rest of the light. A centurion watches you for some time, and then sends two men with a spade', gain: { stress: -3, dig: 1 }, record: 'fought at Pistoria against Catiline, and buried a man he knew.', also: { hint: '', act: (s) => { delete s.flags.hgx_pistoria; return ''; } } },
    { label: 'Take what he has on him.', say: 'He has a ring, and a tablet with a list of debts on it, added up twice', gain: { money: 60, stress: 4 }, record: 'fought at Pistoria against Catiline.', also: { hint: '', act: (s) => { delete s.flags.hgx_pistoria; return ''; } } },
    { label: 'Ride ahead, to be the first with the news in Rome.', say: 'You ride for three days and tell it forty times. By the time you have reached the Rostra it has become quite a good speech, and there is no one in it with a stall by the Porta Capena', gain: { dig: 2, pop: 3 }, record: 'fought at Pistoria, and brought the news of Catiline\'s death to Rome.', also: { hint: '', act: (s) => { delete s.flags.hgx_pistoria; return ''; } } },
  ],
});

day({ id: 'cat_nov', at: [-63, 10], ready: both, scenes: (s) => (senator(s) && s.pending.some((e) => e.eventId === 'cat_oration') ? ['hg_cat_dawn', 'cat_oration', 'hg_cat_reply'] : street(s) ? ['hg_cat_forum'] : []) });
day({ id: 'cat_dec', at: [-63, 11], ready: on, scenes: (s) => (senator(s) && s.pending.some((e) => e.eventId === 'catiline_debate') ? ['hg_cat_letters', 'hg_cat_freedman', 'catiline_debate', 'hg_cat_pit'] : street(s) ? ['hg_cat_statue', 'hg_cat_clivus', 'hg_cat_lamps'] : []) });
day({ id: 'cat_pistoria', at: [-62, 1], ready: (s) => !!s.flags.hgx_pistoria, scenes: (s) => (rode(s) ? ['hg_pist_line'] : []),
  before: (s) => s.pending.find((e) => e.eventId === 'cat_friends' || e.eventId === 'cat_pater')?.eventId });

/** The man in the city sees these days for himself: the arc's news of them is not told to him (engine/arcCatiline.ts). */
export const seesCatiline = (s: GameState): boolean => on(s) && inCity(s);
/** He was in the line at Pistoria. */
export const atPistoria = (s: GameState): boolean => rode(s);

// ————————————————— Pompey before the Temple, 63 BC —————————————————
const TEMPLE = TEMPLE_DAYS.find((d) => d.id === 'hier_pompeius')!;
const besieges = (s: GameState): boolean => there(s, TEMPLE);
chain('hierosolyma', 'The Siege of the Temple', 'hg_hier_dam');
scene({
  id: 'hg_hier_dam', key: 'hierosolyma', n: [1, 3], image: '⛰', title: 'The Seventh Day', who: besieges,
  text: 'Jerusalem is two cities just now. One has opened its gates to Pompey, for the elder brother. In the other, on the Temple hill, the younger brother\'s men have cut the bridge and shut themselves in, with a ravine on every side but the north, and on the north a ditch and great towers. The ravine must be filled before a ram can be brought up. You carry earth and cut wood. They drop stones on you, all day and very well.\n\nThen comes a day when nobody drops anything. You can see them up there, sitting. A prisoner explains it: it is the seventh day. They may defend their lives on it, but they may not hinder a man who is only carrying earth. Pompey has been told too. The order comes down that on seventh days nobody is to throw so much as a clod, and everybody is to dig.',
  choices: [
    { label: 'Dig from dark to dark.', say: 'The bank grows by a man\'s height in a day. In the evening one of them comes to the edge and looks down at it for a long time, and then at the sun, to see whether it has set', gain: { renown: 2, regard: 3, dig: 1, health: -3 } },
    { label: 'Ask the prisoner to tell you the rest of it.', say: 'There are a great many things they must do and must not, he says, and he gets through nine of them before the horn. Among them is one about not leaving a parapet off your roof, in case a man should fall', gain: { up: 'learning', stress: -2 } },
    { label: 'Say that it is a poor way to beat men.', say: 'Your officer says that he has been hit by four stones this week and will take what days he is given. Your friends agree with him', gain: { stress: 2, dig: 1, regard: -1 } },
  ],
});
scene({
  id: 'hg_hier_tower', key: 'hierosolyma', n: [2, 3], image: '🏰', title: 'The Great Tower', who: besieges,
  text: 'The third month. The engines have come down from Tyre, and the bank is up to the wall. For days the rams have been at the biggest of the towers. This morning it goes, all at once, with a noise like carts, and takes a length of the wall down with it.\n\nThere is a way in, a slope of loose blocks with dust still hanging on it. Faustus Sulla, the dictator\'s son, is running at it already with his company. Two centurions, Furius and Fabius, are racing each other up on either side of him. Behind the broken wall there are priests in white going about their business with bowls, and none of them has looked round.',
  choices: [
    { label: 'Go up after Faustus.', die: { p: 0.06, how: 'killed in the breach of the Temple at Jerusalem' }, say: 'You are the ninth man in, or the tenth. After that it is a killing, and a good part of it is done by the other brother\'s men, who have been waiting for years', gain: { dig: 4, renown: 5, health: -6 }, record: 'went into the breach of the Temple hill at Jerusalem under Pompey.' },
    { label: 'Hold the breach, and let the first wave have it.', say: 'You stand on the rubble and see that nobody comes round behind. A great many of them do not wait for the swords. They go over the edge into the ravine', gain: { renown: 2, regard: 2, dig: 1, stress: 3 } },
    { label: 'Get between your men and the priests at the altar.', risk: { p: 0.5, what: 'nobody listens', say: 'You shout yourself hoarse. The priests go on with the drink offering, and they are killed beside it, one after another, with the bowls in their hands', gain: { stress: 6 } }, say: 'For the length of one prayer you hold a doorway, by swearing at everyone who comes to it. Two old men in white finish what they are doing, and look at you, and go out by another door', gain: { dig: 3, stress: 2, regard: -2 } },
  ],
});
const siege = (s: GameState): boolean => holds(s, TEMPLE) || besieges(s);
day({ id: 'hier_dam', at: [-63, 6], ready: siege, scenes: (s) => (besieges(s) ? ['hg_hier_dam'] : []) });
day({ id: 'hier_tower', at: [-63, 8], ready: siege, scenes: (s) => (besieges(s) ? ['hg_hier_tower'] : []),
  after: (s, seen) => { if (seen) s.flags.hgx_siege = 1; } }); // what comes after, behind the curtain, is hier_pompeius: it need not tell the siege again
