// The four emperors and the edicts (R538b), AD 303–308, where the player stands. In Rome: the books given up in the spring
// of 303, the twenty years' feast that November, and the October night of 306 when the Guard made Maxentius. In the legions
// on the Danube: the altar at headquarters, the names of the new Caesars in 305, and the old man who came back to
// Carnuntum. The edict's own trials are engine/christianEmpire.ts (traditor, great_sacrifice); the abdication and the
// throne's changes are there too.
// Sources:
// - the first edict, 23 February 303, churches pulled down and the books burned: Lactantius, On the Deaths of the Persecutors
//   12–13; Eusebius, Church History 8.2. The search of a house church, the reader and the grave-diggers, the shoes and the
//   tunics on the list, the sheets asked for: the record of Cirta (Gesta apud Zenophilum), 19 May 303; that any book would
//   do for an officer who did not look: Augustine, Breviculus collationis 3.13.25.
// - the vicennalia at Rome, 20 November 303, thirteen elephants and the Persian king's household on boards, the small games
//   ("more modest, with a censor looking on"), the free tongues: Lactantius 17.1–3; Eutropius 9.27; Chronicle of 354;
//   Historia Augusta, Carinus 20; Eusebius' Chronicle for the triumph.
// - 28 October 306: the taxes laid on Rome, the Guard's camp to be closed, the prefect's deputy Abellius killed, the
//   tribunes Marcellianus and Marcellus and Lucian of the pork market: Lactantius 26.1–3; Zosimus 2.9.
// - soldiers told to sacrifice or leave: Lactantius 10.4; Eusebius 8.4. The Theban, the centurion's staff and belt thrown
//   down before the standards (Marcellus at Tingis, 298): Acts of Marcellus.
// - 1 May 305, everyone looking at Constantine, "Severus and Maximinus", the young man pulled out from behind: Lactantius
//   19. Told on the Danube as men told it who had been there.
// - Carnuntum, 11 November 308: Diocletian, Maximian and Galerius; Licinius made Augustus; the altar "to the unconquered Sun
//   Mithras, patron of their rule" which they restored there: Lactantius 29; Dessau, ILS 659; the cabbages at Salona:
//   Epitome 39.6.
import type { GameState } from './types';
import { figure, isAlive, onThrone } from './timeline';
import { chain, day, inCity, inRanks, scene } from './hingeDays';
import { isChristian } from './religionState';
import { player } from './util';

chain('tetrarchia', 'The Twentieth Year', 'hg_tet_books');
const diocletian = (s: GameState): boolean => onThrone(s, 'diocletian') || onThrone(s, 'diocletian_r');

scene({
  id: 'hg_tet_books', key: 'tetrarchia', n: [1, 3], image: '📜', title: 'An Inventory', who: (s) => inCity(s) && diocletian(s),
  text: (s) => `May. The edict was nailed up at Nicomedia in February, and some fool tore it down and was roasted for it. Now it has come to Rome. The Christians are to have no churches and no books. In your street it is a big upstairs room over a dyer's, and this morning the curator of the region is there with two clerks and a cart.\n\nYou are taken in off the pavement as a witness. The clerks read out what they find. Two gold cups. Six silver ones. Eighty-two women's tunics, for giving away. Thirteen pairs of men's shoes, forty-seven of women's. "Now the books," says the curator. The reader has them at home, somebody tells him, and nobody seems to know where the reader lives. ${isChristian(s) ? 'You were baptised in this room, and you know where the reader lives. You know it without looking at the window, where you can see his door.' : 'One of the women is looking at you. The reader lives on your own stair.'}`,
  choices: [
    { label: 'Say that you do not know him.', risk: { p: 0.25, what: 'the clerk knows your address', say: 'The clerk turns back two pages. "Same house," he says. It costs you a morning in the curator\'s office, and a present for the curator', gain: { money: -150, stress: 6 } }, say: 'The curator writes "not found". He is a tired man, and has nine more rooms to do. That night there are feet on your stair for a long time, going down, with something heavy', gain: { clients: 4, dig: 1, stress: 3 } },
    { label: 'Bring them a book out of the reader\'s room, and let them burn that.', say: 'It is a treatise on the diseases of horses. The curator does not open it. It burns very well, and he writes down "one codex, large"', gain: { up: 'intrigue', clients: 3, stress: 4 }, record: 'gave the searchers of AD 303 a book on the diseases of horses.' },
    { label: 'Tell them which door.', say: 'It is the law. They have him down in ten minutes, with four parchment books in a pillow-case. He gives you a nod as he goes by, as you might to a man who has trodden on your foot', gain: { inf: 3, stress: 5 } },
  ],
});
scene({
  id: 'hg_tet_vicennalia', key: 'tetrarchia', n: [2, 3], image: '🐘', title: 'Twenty Years', who: (s) => inCity(s) && diocletian(s),
  text: (s) => `The twentieth of November. The emperor has come to Rome. Your father never saw him here, and nor have you: he has reigned for twenty years, from Nicomedia, and this is his first visit that anybody can swear to. He and Maximian go by in one car with four elephants to it, and nine more behind. The King of Persia's wives and sisters and children are carried past, painted on boards. The real ones were given back.\n\nHe sits quite still, in cloth of gold, with stones on his shoes. One is meant to kiss the hem. What he had not been told is that in Rome people talk. ${player(s).senator ? 'You are in the front rows at the Circus. ' : 'You are high up in the Circus, among people who have been coming here all their lives. '}The games are on the small side, for he has let it be known that games should be soberer when he is there to look at them. In a silence between two races a voice from the top asks him, quite kindly, whether that was all.\n\nEverybody laughs: a hundred and fifty thousand people. He does not turn his head. You see his hand move on the arm of the chair.`,
  choices: [
    { label: 'Laugh.', say: 'You cannot help it. Two rows along there is a man from the palace, with a notebook, and he is laughing too, and trying to turn it into a cough', gain: { pop: 3, stress: -5 } },
    { label: 'Get up and cheer him, alone if necessary.', check: { stat: 'oratory', dc: 11, say: 'You are alone. It lasts about as long as it takes a man to sit down again', gain: { dig: -2, stress: 4 } }, say: 'Your row gets up, and then the block. It is a decent noise. The hand on the chair stops moving, and someone behind the chair asks who that is', gain: { inf: 4, dig: 2, pop: -1 } },
    { label: 'Look at the boards with the Persians on them.', say: 'The queen has been painted with a squint. Somebody did that from the life, and thought that it would not be noticed', gain: { up: 'learning', stress: -1 } },
  ],
});
scene({
  id: 'hg_tet_maxentius', date: [306, 9], key: 'tetrarchia', n: [3, 3], image: '👑', title: 'The Pork Market Makes an Emperor', who: (s) => inCity(s) && onThrone(s, 'maxentius'),
  text: (s) => `It was done in a night, the twenty-eighth of October, and by breakfast it was history. The tax-men had come to count Rome: heads, and beds, and vines, as if it were some place in Gaul. It has not been done for four hundred and seventy years. And there was an order to shut the Guard's camp, with the few cohorts that are left in it. So two tribunes, and one Lucian who gives out the free pork, went to a villa on the Labican road and fetched old Maximian's son.\n\nThe prefect's deputy, Abellius, was against it, and they killed him. No one else has been killed at all. Maxentius is on the steps of the palace in a purple cloak that is too long for him, and the people are shouting as they have not for years, and the man who gives out the pork is crying. ${player(s).senator ? 'The Senate has been asked for by noon. It is not a question, but it is being asked very politely.' : 'You had a census form on your table with the ink still wet. Somebody in the street has lit a fire, and people are bringing theirs out to it.'}`,
  choices: [
    { label: 'Bring out your census form, and burn it.', say: 'You had put down eleven vines. It is a fine warm fire. You will be asked for gold before the year is out, by the new one, but at least he will ask you in person', gain: { stress: -5, pop: 3 } },
    { label: 'Go up and be seen, early.', say: 'He takes your hand. His own is cold. He is not yet thirty, and has never been given anything that he was not told about beforehand. "You came early," he says. He will remember it, whatever that turns out to be worth', gain: { inf: 5, stress: 3, like: [['maxentius', 8, 'you came to the palace the first morning']] } },
    { label: 'Fill in the form, and keep a copy.', say: 'There are other emperors: at the last count there were four, and one of those has the Danube. You put the copy with the family papers, and the original on the fire, where people can see', gain: { up: 'stewardship', stress: 1 } },
  ],
});
// ————— the army on the Danube —————
chain('danuvius', 'The Emperors on the Danube', 'hg_dan_altar');
const danube = inRanks('pannonia', 'moesia');
scene({
  id: 'hg_dan_altar', key: 'danuvius', n: [1, 3], image: '🔥', title: 'The Altar at Headquarters', who: danube,
  text: (s) => `Spring. The legion is drawn up in the yard of the headquarters, by centuries, and there is an altar in front of the eagle with a pan of coals on it. It takes all day. Each man goes up, takes a pinch from a dish, drops it in, and goes back to his place. The clerk makes a stroke. No one minds much: it is a fine day, and there is no digging.\n\nThe man in front of you is Dasius, from your own tent. He has carried your pack, and you have carried his. He goes up, and stands there, and does not put out his hand. He undoes his belt. He lays it down with the sword on the lowest step, quite carefully, so that it shall not make a noise. "I have been in two armies," he tells the prefect, "and I should like to leave this one." ${isChristian(s) ? 'And it is your turn next.' : 'It is your turn next, and the prefect is looking past him at you.'}`,
  choices: [
    { label: 'Do it quickly, and go back to your place.', say: 'It makes a little spit of smoke. You hear them lead him off behind you. He is dead by the Kalends, and his place in the tent is given to a boy from Singidunum who snores', gain: { regard: 2, stress: 7 } },
    { label: 'Tell the prefect that he has had a fever, and is not himself.', check: { stat: 'oratory', dc: 11, say: '"I have no fever," says Dasius clearly. He looks at you with real affection, and you could kill him yourself', gain: { regard: -3, stress: 6 } }, say: 'The prefect wants very much to believe it. He is let out with a bad conduct mark and no bounty, and is gone by the evening gate. He writes to you twice from Salona', gain: { bond: 6, dig: 1, stress: 2 }, record: 'spoke for a comrade who would not sacrifice, in the year of the edict.' },
    { label: 'Pick up his belt, and hold it for him.', say: 'You stand there with it until they take him away, and nobody orders you to put it down. That night the whole tent sits round it. You keep it. It does not fit you', gain: { bond: 8, regard: -4, stress: 4 } },
  ],
});
scene({
  id: 'hg_dan_caesars', key: 'danuvius', n: [2, 3], image: '🗿', title: 'Who Is Maximinus?', who: danube,
  text: 'June. A man in the third cohort has come back from leave in Bithynia, and he was there. There is a hill three miles outside Nicomedia, he says, with a Jupiter on a pillar, and on the first of May they had the whole army of the court up there. The old man got up and wept. He was tired, he said, and wanted to rest, and he would hand it to someone stronger, and there would be two new Caesars.\n\nEveryone was looking at Constantine. He was up there on the platform; he is a head taller than the rest of them; there was not a man on that hill who did not know. "Severus," says Diocletian, "and Maximinus." Nobody moved. They thought perhaps that Constantine had had his name changed. Then Galerius put out his arm, and pushed Constantine back, and pulled somebody out from behind him, and took off his cloak. It was a cowman. It was his sister\'s son.\n\nThe pictures of them have come this morning, for the shrine of the standards. The painter has not seen them either.',
  choices: [
    { label: 'Salute the pictures, and get on with the day.', say: 'They are both given the same nose. In your time in the legion there have been six faces up in there, and the lamp under them is the same one', gain: { regard: 2, stress: -2 } },
    { label: 'Ask what became of Constantine.', say: 'He went back to his place, the man says, and stood to attention, and looked straight in front of him. Since then he has not been out hunting with anyone. "I would not lend that boy a horse," he says, "if I were Galerius." The next summer you hear that he rode every post-horse on the road to the Ocean, and hamstrung the ones he left', gain: { up: 'intrigue', like: [['constantine_y', 4, 'you asked after me on the Danube']] } },
    { label: 'Drink the old man\'s health.', say: 'He is the first who ever did it. You try to think of another emperor who stopped, and no one in the tent can, and Dalmatia is said to be good for the chest', gain: { bond: 4, stress: -4, money: -2 } },
  ],
});
scene({
  id: 'hg_dan_carnuntum', key: 'danuvius', n: [3, 3], image: '🏛', title: 'Three Old Men at Carnuntum', who: danube,
  text: 'November, at Carnuntum. Your cohort is lining the street from the landing-stage, in the wet. There are six men who say that they are emperor of something, and one of those is called Maximian, and has given it up once and taken it back. So they have asked the only one whom any of them was ever afraid of to come and settle it.\n\nHe gets down from the carriage by himself. He is in a plain grey cloak, with a stick. You had thought that he would be bigger. He stops to look at the ditch, which he had dug when he was here against the Sarmatians, and says something to the engineer about the angle of it.\n\nThey are indoors for a day. In the evening the word goes round. Maximian begged him to take the purple again, and he said: "If you could see the cabbages that I have planted at Salona, with my own hands, you would not ask me that." Then they went together to the shrine of Mithras by the wall, which has a hole in the roof, and gave orders that it should be mended. There is a new Augustus too. He is called Licinius.',
  choices: [
    { label: 'Say what you think of the cabbages.', say: 'Half the tent think that it is the most sensible thing an emperor ever said. The other half want to know who is watering them while he is away', gain: { bond: 5, stress: -5 } },
    { label: 'Volunteer for the work on the shrine.', say: 'It is dry work, underground, all through the winter. There is a stone cut, with the names of all of them on it: the patron of their rule, it says. By the time the mortar is hard two of them are at war', gain: { regard: 4, up: 'stewardship' } },
    { label: 'Find out what Licinius pays.', say: 'He is a farmer\'s son from New Dacia, and cannot bear lawyers, and can hardly read. He pays on the day, to the coin, and he counts it. You could do a great deal worse', gain: { regard: 2, money: 25, like: [['licinius', 4, 'your cohort was at Carnuntum when I was made']] } },
  ],
});

day({ id: 'tet_books', at: [303, 4], ready: diocletian, scenes: (s) => (inCity(s) ? ['hg_tet_books'] : danube(s) ? ['hg_dan_altar'] : []) });
day({ id: 'tet_vicennalia', at: [303, 10], ready: diocletian, scenes: (s) => (inCity(s) ? ['hg_tet_vicennalia'] : []),
  after: (s, seen) => { if (seen) s.flags.hgx_vicennalia = 1; } }); // the news of it, for a man elsewhere, is data/homeNews.ts vicennalia
day({ id: 'tet_caesars', at: [305, 5], ready: (s) => !!s.flags.hb_abdication && isAlive(s, 'galerius'), scenes: (s) => (danube(s) ? ['hg_dan_caesars'] : []) });
day({ id: 'tet_maxentius', at: [306, 10], ready: (s) => !!s.flags.hb_maxentius && onThrone(s, 'maxentius'), scenes: (s) => (inCity(s) ? ['hg_tet_maxentius'] : []) });
day({ id: 'tet_carnuntum', at: [308, 10], ready: (s) => !!s.flags.hb_abdication && !figure(s, 'licinius')?.deathYear && isAlive(s, 'galerius'), scenes: (s) => (danube(s) ? ['hg_dan_carnuntum'] : []),
  news: () => 'News from the Danube: Diocletian has come out of his garden for one day, to settle at Carnuntum who is emperor of what. They begged him to take the purple again, and he talked about his cabbages. One Licinius has been made Augustus.' });
