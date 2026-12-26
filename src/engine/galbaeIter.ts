// Galba's road (R538b), AD 68, for the soldier or officer in Spain: the freedman who came in seven days, the march by
// Narbo, and the marines at the Milvian Bridge. Vindex' riders and the first hailing are engine/eraEvents.ts civil_war and
// tl_rising; what comes after in Rome is engine/arcFourEmperors.ts.
// Sources:
// - Galba at Clunia, losing heart after Vindex' end; the oracle of the girl; Icelus the freedman, who had made the journey
//   from Rome in seven days: Plutarch, Galba 6–7; Suetonius, Galba 9–11, 22. The new legion raised in Spain, later the
//   Seventh, that marched with him: Tacitus, Histories 1.6; Suetonius, Galba 10.
// - the senators' envoys at Narbo, the furniture and service from Nero's palace that he would not use: Plutarch, Galba 11.
//   The gold crown from the temple at Tarraco, three ounces short: Suetonius, Galba 12.1. "I choose my soldiers, I do not
//   buy them": Tacitus, Histories 1.5; Plutarch, Galba 18.
// - the marines whom Nero had made into a legion, asking for their eagle at the Milvian Bridge, ridden down, and one in ten
//   of the rest put to death: Tacitus, Histories 1.6, 1.37; Plutarch, Galba 15; Suetonius, Galba 12.2; Dio 64.3.
import type { GameState } from './types';
import { chain, day, scene, withArmy } from './hingeDays';

chain('galba', 'Galba\'s Road', 'hg_gal_icelus');
const spain = withArmy('hispania_citerior', 'hispania_ulterior');
/** the year runs as history ran it, and the old man in Spain is the one who was hailed */
const galba = (s: GameState): boolean => s.flags.fourEmperors === 1 && Object.values(s.people).some((p) => p.alive && p.nomen === 'Sulpicius' && p.cognomen === 'Galba');
const there = (s: GameState): boolean => spain(s) && galba(s);

scene({
  id: 'hg_gal_icelus', key: 'galba', n: [1, 3], image: '✉', title: 'Seven Days from Rome', who: there,
  text: 'Midsummer, at Clunia, in the hills. Since the Gauls were beaten and Vindex killed himself the governor has hardly come out of his room. He is sixty-nine. In April he let you hail him, and by now everyone in the camp has worked out what Nero does to people who have been hailed.\n\nYou have the gate. A little after dark a man comes up the road on a horse that will never be any good again. He is Icelus, one of Galba\'s freedmen, and he has come from Rome in seven days. He has no pass. He says that Nero is dead: he has seen the body himself, he went up to it and looked. The Guard has sworn to Galba, and the Senate too. "Take me in to him," he says. "They have told me that he is asleep." He has been sitting in his own blood since Tarraco. It might be true. It might be somebody\'s way of finding out who opens gates.',
  choices: [
    { label: 'Take him straight in, past the guard on the door.', say: 'Galba is lying on his bed in his clothes, looking at the ceiling. Icelus says it again. The old man gets up, asks him what hour of the day it was, and then puts on the purple cloak, which had been on a chair with its face to the wall', gain: { renown: 3, regard: 4, dig: 3 }, record: 'let in the freedman who told Galba that Nero was dead.' },
    { label: 'Hold him, and send to the tribune, as you are ordered.', say: 'The tribune sends to the legate, who sends to Titus Vinius. It takes an hour. In that time you could have been the man who opened the gate, and you are the man who kept the rule. Icelus gets a gold ring out of it by the end of the week. He does not forget you either', gain: { regard: 5, stress: 3 } },
    { label: 'Ask him what the body looked like.', say: '"Fat," says Icelus. "Bad skin. The eyes were open." You have seen him once, at the theatre, a long way off. It is him. You swing the gate', gain: { up: 'intrigue', renown: 2 } },
  ],
});
scene({
  id: 'hg_gal_narbo', key: 'galba', n: [2, 3], image: '🏆', title: 'Three Ounces Short', who: there,
  text: 'August, at Narbo, on the road to Rome. The Senate has sent people out to meet him, and with them have come some wagons from the palace: Nero\'s own table, with the gold, and the cooks, and beds with silver feet. Galba has had it all put in a barn, and has given the senators their dinner off his own camp plates. They praised it.\n\nTarraco had sent him a crown too, an old one from the temple of Jupiter. Fifteen pounds of gold, they said. He had it melted down and weighed, and it came to three ounces less, and he has sent them a bill for the three ounces. All the way from the Ebro the men have been adding up what a new emperor gives. Somebody promised it in his name to the Guard in Rome: thirty thousand a head. This evening it goes round the fires what he said when he was asked. "I choose my soldiers. I do not buy them."',
  choices: [
    { label: 'Say that it is how an emperor ought to talk.', say: 'There is a silence. "It is," says an old hand, "and how long do they last, the ones who do?" The tribune was behind you. He heard the first half', gain: { regard: 5, bond: -4, dig: 1 } },
    { label: 'Say what they are all thinking.', risk: { p: 0.3, what: 'an officer hears you', say: 'Your pay is stopped for a month, for a remark about scales', gain: { money: -20, regard: -4 } }, say: 'You do him weighing the crown, with a cooking pot and a pinch of salt. They make you do it again at the next fire', gain: { bond: 7, stress: -5 } },
    { label: 'Help the drivers get the silver beds into the barn.', say: 'They are heavier than they look. A small foot comes off one of them, in the shape of a dolphin, and rolls under a wagon, and is not on any list', gain: { money: 90, stress: 2 } },
  ],
});
scene({
  id: 'hg_gal_marines', key: 'galba', n: [3, 3], image: '⚔', title: 'The Marines at the Bridge', who: there,
  text: 'October. You can see Rome from the Milvian Bridge. It has been a long march. A few men have been put to death on the way, not many, and by letter.\n\nThe road is blocked. There are thousands of them, in a sort of uniform: rowers from the fleet, whom Nero took off the benches in his last month and called a legion. They want Galba to say that they are still one. They want an eagle, and winter quarters. They are all shouting it at once and they have got round his litter. He says that he will see about it another time. That is not good enough, and they walk along with him, shouting. One or two of them have drawn swords. Most of them have not got any. You see him put his head out and say something to the officer of the horse.\n\nThe trumpet is for a charge. You are in the front of the column.',
  choices: [
    { label: 'Go in, as you are ordered.', say: 'It does not last long. They do not know how to stand, and then they do not know which way to run. There are a great many of them on the ground by the time that anyone thinks of stopping. The rest are held, and later on one in ten is taken out of them by lot. So he comes into the city over that', gain: { regard: 4, renown: 1, stress: 9 } },
    { label: 'Use the flat of your sword.', check: { stat: 'martial', dc: 9, say: 'One of them takes hold of your bridle arm in both hands and will not let go of it. You do what you do', gain: { stress: 9, health: -5 } }, say: 'You hit a good many people, and you do not think that you killed any of them. A man sits in the ditch holding his ear. "All we wanted was the bird," he says', gain: { stress: 4, dig: 1, bond: 3 } },
    { label: 'Have trouble with your buckle until it is over.', risk: { p: 0.3, what: 'the camp prefect sees', say: 'He has seen a great many buckles. You carry stakes until December', gain: { regard: -6, health: -2 } }, say: 'It is a very bad buckle. When you look up, the road is clear, and the litter is being carried on across it with the curtains drawn. In January you will remember that some of those people were let live, and are still in Rome', gain: { stress: 5 } },
  ],
});
day({ id: 'gal_icelus', at: [68, 5], late: 1, ready: galba, scenes: (s) => (spain(s) ? ['hg_gal_icelus'] : []) });
day({ id: 'gal_narbo', at: [68, 7], ready: galba, scenes: (s) => (spain(s) ? ['hg_gal_narbo'] : []) });
day({ id: 'gal_marines', at: [68, 9], ready: galba, scenes: (s) => (spain(s) ? ['hg_gal_marines'] : []) });
