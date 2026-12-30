// The year of the certificate (R538b), AD 250–251, where the player stands. In Rome: the bishop Fabian buried in the first
// weeks, the prison in the spring, the quarrel over those who had sacrificed the next March, and the news from the marsh.
// With the army in Moesia, on the staff: the camp at Beroe, the town that burned, the council before the marsh, the peace.
// The commission and its paper are engine/christianEmpire.ts decian_libellus; the ranks at Abritus are engine/clades.ts.
// Sources:
// - Fabian put to death on 20 January 250 and laid in the cemetery of Callistus on the Appian Way: Cyprian, Letters 9;
//   Eusebius, Church History 6.39.1; the Liberian Catalogue; his slab. Decius' "I would sooner hear of a rival for the
//   throne than of another bishop at Rome": Cyprian, Letters 55.9. No bishop chosen for fourteen months: Letters 55.8.
// - the prison: Moyses and Maximus the presbyters and the rest, months in the dark, hunger and thirst (Cyprian, Letters 31,
//   37, 21–22); Celerinus nineteen days in the stocks and let go by Decius himself (Letters 39.2); his sister Numeria, who
//   paid on the way up to the Capitol so as not to sacrifice, and went down to the harbour to look after refugees (21.2–3).
// - Cornelius chosen in March 251, Novatian against him, and the terms for the fallen: Cyprian, Letters 44–55; Eusebius
//   6.43, with the count of the Church of Rome: forty-six presbyters, fifteen hundred widows and people in want.
// - Cniva before Novae and Nicopolis, over the Haemus, and Decius surprised at Beroe while he rested men and horses; the
//   survivors taken back over the mountains, where Gallus held the river: Jordanes, Getica 101–103. Philippopolis taken,
//   its governor Priscus having had himself hailed emperor: Getica 103; Dexippus fr. 26–27; Aurelius Victor 29; a hundred
//   thousand dead, if the histories do not lie: Ammianus 31.5.17.
// - Abritus, June 251: the son killed by an arrow, the marsh, Gallus' advice, the terms with the plunder and the captives,
//   and the yearly gold: Jordanes, Getica 103; Zosimus 1.23–24; Zonaras 12.20–21. Decius made a god by the Senate, his
//   second son Hostilian adopted by Gallus: Zosimus 1.25; Eutropius 9.4.
import type { GameState } from './types';
import { figure, isAlive, onThrone } from './timeline';
import { LIVED } from './lived';
import { chain, day, inCity, inTrain, onStaff, scene } from './hingeDays';
import { marked } from './hingeMarks';
import { isChristian } from './religionState';
import { player } from './util';

chain('decius', 'The Year of the Certificate', 'hg_dec_fabian');
const decius = (s: GameState): boolean => onThrone(s, 'decius');

scene({
  id: 'hg_dec_fabian', date: [250, 0], key: 'decius', n: [1, 4], image: '🕯', title: 'A Farmer Called Fabian', who: inCity,
  text: (s) => `January, the third week. The Christians' bishop has been put to death. He was called Fabian, and he had been a farmer; when they were choosing a bishop fourteen years ago he had come up from the country to see it, and a dove sat on his head, and that settled it. It is said that Decius was glad. He would sooner be told of a rival for the throne, he says, than of another bishop in Rome.\n\nThey are burying him tonight out on the Appian Way, underground, in the galleries that they dig there. They are allowed to: it is a burial club, and there is a law for those. There are not many lamps. At the turning by the third milestone two men of the Watch are sitting on a wall, with a tablet, and they are looking at faces. ${isChristian(s) ? 'He baptised people whom you love. If you walk past those two you will be on the tablet.' : 'The man who sells you oil is among them. He has seen you, and has looked quickly at the ground.'}`,
  choices: [
    { label: 'Walk in behind the bier.', risk: { p: 0.35, what: 'your name goes down on the tablet', say: 'One of them asks you how it is spelled. Nothing happens. It is only that somewhere there is now a tablet', gain: { stress: 8, dig: -1 } }, say: 'It is cold down there, and smells of new earth. They set a slab with his name on it, and four Greek letters for his office, and leave a space after it for whoever is next. No one is next for fourteen months', gain: { stress: -2, clients: 3, up: 'learning' }, record: 'walked behind the bier of Fabian, the Christians\' bishop.' },
    { label: 'Sit down on the wall and talk to the men of the Watch.', say: 'They are not enjoying it. One has an aunt down there. You have a flask with you, and you all three look at the road the other way for as long as it takes to finish it', gain: { clients: 2, dig: 1, stress: 2 } },
    { label: 'Go home by another road.', say: 'In the morning the oil-seller gives you full measure, and something over, and neither of you says anything about it', gain: { stress: -1 } },
  ],
});
scene({
  id: 'hg_dec_prison', key: 'decius', n: [2, 4], image: '⛓', title: 'Bread for the Prison', who: (s) => inCity(s) && decius(s),
  text: (s) => `April. Every day there is a queue in the Forum, up to the Capitol, of people with a pinch of incense and a witness. Nearly all of them come down with a paper. The few who would not are in the prison, two priests among them, called Moyses and Maximus, and they have been there since January. Nobody means to kill them. The order is that they are to be hungry, and thirsty, and in the dark, until they think better of it.\n\nA woman stops you by the Three Fates. Her name is Numeria. She was on her way up to sacrifice herself, she says, and she got as far as the statues and gave the clerk all the money she had instead. She does not know what that makes her. She is carrying a loaf under her cloak. The jailer takes something at the side door, but not from her any more: he has got to know her. ${isChristian(s) ? 'She has not asked you what you are.' : 'She says that you have an honest face, which is what people say when they want something.'}`,
  choices: [
    { label: 'Take the loaf in yourself.', risk: { p: 0.25, what: 'the jailer keeps you till morning', say: 'You spend the night in the outer room with a bucket and a man who has killed his brother. At dawn they find that they have no charge to write you under', gain: { stress: 7, health: -4 } }, say: 'There is a boy in the stocks in there, with his feet spread to the fourth hole. He has been in them for nineteen days. He thanks you for the bread, and gives it to the man beside him. Later he is brought before Decius himself, who looks at him, and lets him go', gain: { dig: 2, clients: 3, stress: 2 }, record: 'carried bread to the Christians in the prison at Rome.' },
    { label: 'Give her the money for the jailer.', say: 'She counts it, and gives back what is over. All that summer there are boats putting in at Ostia with people from Africa who have nowhere to go, and it is she who meets them', gain: { money: -25, stress: -2, clients: 1 } },
    { label: 'Tell her to go up and get her paper, like everyone else.', say: '"I have a paper," she says. "I bought one." She goes on toward the side door with the loaf', gain: { stress: 2 } },
  ],
});
scene({
  id: 'hg_dec_fallen', key: 'decius', n: [3, 4], image: '⚖', title: 'What a Paper Costs', who: inCity,
  text: (s) => `March, a year on. The commissions have stopped sitting. Decius is on the Danube with the army, and the Christians have come up out of their holes and chosen a bishop at last. In fact they have chosen two. Cornelius says that those who sacrificed may come back, when they have wept long enough for it. Novatian says never: God may forgive them, but the Church cannot. He is the better writer.\n\n${isChristian(s) ? 'In your street they are all at it.' : 'It would be nothing to you, but in your street they are all at it.'} The oil-seller sacrificed, with three children holding his cloak. His brother was in the prison for eleven months, and has no feeling in his feet, and will not eat with him. They have both asked you, separately, to come and sit at the table, since they will have to be polite if there is somebody there. ${s.flags.lapsed ? 'You have not told either of them where you were that morning in the spring.' : 'It is lentils.'}`,
  choices: [
    { label: 'Say that a man may be frightened for his children.', check: { stat: 'oratory', dc: 10, say: 'The brother gets up. It takes him a long time, because of his feet, and nobody can help him, and you all sit and watch him get to the door', gain: { stress: 5 } }, say: 'It is quiet for some while. Then the brother pushes the dish across the table. He does not look up. "They were heavy, I suppose," he says, "holding on like that"', gain: { clients: 3, dig: 2, stress: -4 } },
    { label: 'Say that eleven months must be worth something.', say: 'The oil-seller says that he knows it. He has known it every day, at every meal. In the summer he shuts up the shop and goes to Novatian\'s people, who will not have him', gain: { stress: 3, up: 'learning' } },
    { label: 'Eat your lentils.', say: 'They are polite. Afterwards each of them comes to the door with you by himself, and tells you what the other one is like', gain: { stress: -1, clients: 1 } },
  ],
});
/** he sacrificed, sat on the commission or paid the clerk (christianEmpire.ts decian_libellus); a man who refused, or was never
 *  called up, has no certificate */
const hasPaper = (s: GameState): boolean => s.sflags.decianPaper === s.playerId;
/** Lost, and Decius with it: a Decius who was stabbed at Rome the year before is not looked for in the marsh, and it is
 *  Gallus who follows him. */
const abritusLost = (s: GameState): boolean => { const d = figure(s, 'decius'); return s.sflags.hwc_goths_abritus === 'lost' && !!d && !d.alive && d.deathYear === 251 && (d.diedMonth ?? 5) >= 4 && onThrone(s, 'gallus'); };
scene({
  id: 'hg_dec_news', key: 'decius', n: [4, 4], image: '📜', title: 'No Body to Burn', who: inCity,
  text: (s) => `July. It came in down the Flaminian Way at noon, and by the evening there was nobody who did not know it. The army of the Danube went into a marsh after the Goths and did not come out. Decius is dead, and his elder son. No emperor of Rome was ever killed by an enemy in the field before. They cannot find him.\n\n${player(s).senator ? 'The Senate has been sitting since the first hour. It has voted that he is a god. There is some doubt how it should be done, for you need something to put on the pyre; in the end a man of wax is sent for. In the same sitting it votes everything to Gallus, who commanded on the river, and whom the soldiers have hailed. Nobody asks what Gallus was doing at the time.' : 'Outside the bakers\' they say that Gallus did it: that he told them the marsh was firm. Gallus is emperor now, so they stop saying it. A crier goes through the streets to announce that Decius is a god. A man puts his head out of a window and asks if we still need the papers.'}${hasPaper(s) ? '\n\nYou have yours at home, in the box, with the date on it, and two witnesses.' : '\n\nYou have none. The man next door has brought you his, with the date on it, and two witnesses, and asks what he ought to do with it.'}`,
  choices: [
    { label: 'Burn it.', say: 'It is good papyrus, and goes up at once. For a moment you can read it, black on black: "I have always sacrificed to the gods"', gain: { stress: -5 } },
    { label: 'Keep it. There will be another emperor.', say: (s) => (hasPaper(s) ? 'You put it back under the leases, next to your grandfather\'s receipt for a tax that nobody now can explain' : 'He puts it back in his tunic. He would sooner have been told to burn it, you think, and he goes home to put it with his leases'), gain: { up: 'stewardship' } },
    { label: 'Pour wine for the men in the marsh.', labelNow: (s) => (isChristian(s) ? 'Pray for the men in the marsh.' : 'Pour wine for the men in the marsh.'), say: (s) => (isChristian(s) ? 'You do it standing on the step, with your hands open, where people can see. The oil-seller comes and stands next to you. There were some of yours in that army, and some who had come for yours, and you find that you have not kept them apart' : 'You do it on the step, where people can see. By nightfall there are cups set out on most of the steps of the street, and it occurs to nobody to ask which gods they are for'), gain: { pop: 3, dig: 1, stress: -2 } },
  ],
});
// ————— the staff in Moesia —————
chain('moesia', 'Decius and the Goths', 'hg_dec_beroe');
// His officers, and since R587 the men who rode out with him from Rome and hold no post (engine/comitatus.ts it_decius).
const onPost = onStaff('moesia'), rides = inTrain('moesia');
const staff = (s: GameState): boolean => onPost(s) || rides(s);
const as = (officer: string, friend: string) => (s: GameState): string => (rides(s) ? friend : officer);
scene({
  id: 'hg_dec_beroe', date: [250, 6], key: 'moesia', n: [1, 4], image: '🐎', title: 'Horses with Their Saddles Off', who: staff,
  text: (s) => `Summer, at Beroe, on the south side of the Haemus. It took the army six days to get over the pass after King Cniva, and on the last of them men were asleep on their feet. Decius gave them a day. The horses had their saddles off, and were rolling. ${as('You were writing up the forage.', 'You were asleep under a cart, with your boots off.')(s)}\n\nThat was yesterday. They came down before it was light, from the side that had no pickets on it, because it was the side that we had come from. There was never any line. Decius got away on somebody's mare with a few hundred round him. What there is of the army is going back over the pass now, to the river, where Gallus has a legion that has not been beaten. ${as('In your tent there is the army chest, and there are the rolls with the name of every man.', 'The clerk who kept the rolls is dead in the door of his tent. Behind him are the army chest, and the name of every man.')(s)} You have one mule.`,
  choices: [
    { label: 'Load the rolls.', say: 'On the river you read them out, name by name, for three evenings, and make a mark at each silence. It is the only way that anyone will ever know. Decius comes and stands at the back on the second evening', gain: { dig: 4, inf: 3, stress: 3, like: [['decius', 6, 'you saved the rolls at Beroe']] }, mark: ['rolls', 1] },
    { label: 'Load the chest.', say: 'It holds a third of what it says on the lid. You bring it to the river, and get a receipt for a third', gain: { dig: 2, money: 400, stress: 3 } },
    { label: 'Load a man who cannot walk.', risk: { p: 0.25, what: 'they catch you up on the pass', say: 'You are ridden down at the second bend. They want the mule. They leave you both sitting in the road', gain: { health: -12 } }, say: 'He is a standard-bearer from Novae with an arrow through both calves, and he tells you what you are doing wrong with the mule, all the way', gain: { clients: 3, stress: -2, dig: 1 } },
  ],
});
scene({
  id: 'hg_dec_philippopolis', key: 'moesia', n: [2, 4], image: '🔥', title: 'The Light in the South', who: staff,
  text: (s) => `Autumn. Philippopolis has fallen. It had the whole of Thrace inside its walls, everyone from the open country, with their beds. Its governor Priscus did not wait to be relieved. He let the soldiers hail him emperor and made terms with Cniva, and the terms were not kept. A hundred thousand, people say. No one can have counted.\n\nYou are on the river with Decius. He could not have got there: he has not the horses. A letter from him was found on a dead rider last month, telling the people of the town to hold on and not to come out and fight in the open. ${as('He dictated it to you. Tonight he has asked for the copy.', 'You held the lamp while he dictated it. Tonight he has asked for the copy, and for you.')(s)} He reads it through as if someone else had written it, then asks you whether it was clear.`,
  choices: [
    { label: 'Tell him that it was clear.', say: 'He nods. "Then they read it," he says, "and did not believe that I was coming." He puts it in the lamp, holding it by the corner', gain: { stress: 3, like: [['decius', 5, 'you did not lie to me about Philippopolis']] } },
    { label: 'Tell him that no letter would have saved them.', say: 'He says that you mean it kindly. He was a senator for thirty years, he says, and he knows how it sounds when someone means it kindly', gain: { inf: 2, stress: 1, like: [['decius', 2, 'you were kind about Philippopolis']] } },
    { label: 'Ask leave to go down and see who got out.', check: { stat: 'martial', dc: 10, say: 'You get to the pass, and there you meet the snow, and nobody', gain: { health: -5, stress: 3 } }, say: 'You bring in four hundred, by the goat road. There is a schoolmaster, with his class. He has them walking in a line by height', gain: { dig: 4, clients: 4, stress: 3 }, record: 'brought four hundred people out of Thrace after the fall of Philippopolis.' },
  ],
});
scene({
  id: 'hg_dec_marsh', key: 'moesia', n: [3, 4], image: '👑', title: 'The Loss of One Soldier', who: (s) => staff(s) && decius(s),
  text: 'June. You have them. Cniva is going home with everything that he took in Thrace, and with so many people roped together that he makes six miles a day. Decius has got between him and the river, near Abritus.\n\nThis morning an arrow killed his son. He was twenty or so, and had been emperor with his father since the spring. It was a skirmish; nobody was even running. The officers came to the tent, and did not know how to begin. Decius heard them. Then he went out and spoke to the army. "Nobody is to be sad," he said. "The loss of one soldier is a small thing."\n\nNow you are all looking at a map. The Goths are drawn up in three parts, and the last part has a marsh in front of it. Gallus has ridden over from the river to say that his scouts have been across it, and it will bear. Decius is not looking at the map. He is looking at the place on the table where he has put his hand.',
  choices: [
    { label: 'Ask Gallus which scouts.', check: { stat: 'intrigue', dc: 13, say: 'He names two men, without hesitation. They have gone back to the river, he says, with his baggage. It is not proof of anything', gain: { stress: 4 } }, say: (s) => `He names two men. One of them died at Beroe: ${marked(s, 'rolls') ? 'you read his name out yourself' : 'you stepped over him'}. You say so. Decius lifts his head. "It makes no difference," he says. "It is where they are"`, gain: { dig: 3, up: 'intrigue', stress: 4 } },
    { label: 'Ask Decius to wait one day.', say: 'He hears you to the end. He thanks you by your name. Then he asks for his horse, in the same voice', gain: { stress: 5, dig: 2, like: [['decius', 4, 'you asked me to wait before the marsh']] } },
    { label: 'Get your own men dry boots and a day\'s bread.', labelNow: as('Get your own men dry boots and a day\'s bread.', 'Find dry boots and a day\'s bread for the grooms and the young men of the train.'), say: 'It is something that can be done. They are glad to have it, and ask what the ground is like. You say that you are told it will bear', gain: { stress: 2, clients: 2 } },
  ],
});
scene({
  id: 'hg_dec_terms', key: 'moesia', n: [4, 4], image: '🤝', title: 'What Gallus Signed', who: staff,
  text: (s) => `July, on the river. Gallus is emperor. The men who were left hailed him, for there was no one else, and he wept, and people looked to see whether he was weeping.\n\nHe has made his peace. The Goths may go home. They may take what they have taken: the gold of Philippopolis, and all those on the ropes, among whom there are some that you have dined with. They are to be paid something every year besides, so that they shall not come back. ${as('You have been put to stand at the ferry, as an officer,', 'You came here as a friend of Decius, and nobody can think what else to do with you, so you have been given a stick and put to stand at the ferry')(s)} to see that the terms are kept. That means that you see to it that our own people do not cut the ropes. It has been going on since dawn. A man of sixty, a town councillor by his tunic, calls out to you in Latin as he is walked on to the raft. He asks what day it is.`,
  choices: [
    { label: 'Tell him, and ask his name, and write it down.', say: 'After that they all call them out to you. You fill four tablets by nightfall. In the course of the years eleven of them are ransomed by it', gain: { dig: 3, clients: 4, stress: 4 }, record: 'took down the names of the captives at the ferry when Gallus let the Goths go home.' },
    { label: 'Buy one of them, here, for what you have on you.', say: 'You may have one, says the Goth: he is amused. It is a girl of about nine. She holds the end of your cloak for a week, and then she begins to talk, and it cannot be stopped', gain: { money: -300, stress: -4, dig: 2 } },
    { label: 'Keep the bank clear, as you were told.', say: 'There is no trouble. Gallus sends you a cup, and a kind letter, in which he says that there are things which history will not understand', gain: { inf: 4, stress: 7, like: [['gallus', 6, 'you kept the ferry when the Goths went home']] } },
  ],
});

day({ id: 'dec_fabian', at: [250, 1], ready: decius, scenes: (s) => (inCity(s) ? ['hg_dec_fabian'] : []) });
day({ id: 'dec_prison', at: [250, 3], ready: decius, scenes: (s) => (inCity(s) ? ['hg_dec_prison'] : []) });
day({ id: 'dec_fallen', at: [251, 2], ready: decius, scenes: (s) => (inCity(s) ? ['hg_dec_fallen'] : []) });
day({ id: 'dec_news', at: [251, 6], late: 2, ready: abritusLost, scenes: (s) => (inCity(s) ? ['hg_dec_news'] : staff(s) ? ['hg_dec_terms'] : []) });
day({ id: 'dec_beroe', at: [250, 7], late: 1, ready: (s) => s.sflags.hwc_goths_beroe === 'lost', scenes: (s) => (staff(s) ? ['hg_dec_beroe'] : []), tells: /Beroe/ });
day({ id: 'dec_philippopolis', at: [250, 10], ready: (s) => s.sflags.hwc_goths_beroe === 'lost' && decius(s), scenes: (s) => (staff(s) ? ['hg_dec_philippopolis'] : []),
  news: () => 'News from Thrace: Philippopolis has fallen to King Cniva and the Goths, with everyone from the country round who had taken refuge there. Its governor had himself hailed emperor and tried to make terms.' });
day({ id: 'dec_marsh', at: [251, 5], ready: (s) => decius(s) && isAlive(s, 'gallus') && s.sflags.hwc_goths_abritus === undefined && s.world.wars.some((w) => w.hist === 'goths'), scenes: (s) => (staff(s) ? ['hg_dec_marsh'] : []) });
// Beroe is told by hg_dec_beroe (engine/lived.ts)
LIVED['goths.beroe'] = { who: staff };
