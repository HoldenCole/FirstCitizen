// Constantine in Rome, July 315: the ten years' feast and the arch, and the sacrifices he would not lead; and July 326, the
// twentieth year, when the city that had been polite about it was so no longer. For a man in the city; one who is away has
// a line. The gold the Senate gives at such a feast is engine/follis.ts.
// Sources:
// - the arch, "because by the prompting of divinity and the greatness of his mind he with his army avenged the Republic at
//   one stroke both on the tyrant and on all his faction, by just arms"; "To the freer of the city", "To the founder of
//   quiet"; "vows for ten years, vows for twenty"; dedicated by the Senate and People: Dessau, Inscriptiones 694. Its older
//   sculptures, from works of Trajan, Hadrian and Marcus, with the heads cut again: the stones themselves; the frieze with
//   the largess and Constantine in the middle.
// - the ten years' feast, kept with thanksgiving and "prayers like sacrifices without fire and smoke": Eusebius, Life of
//   Constantine 1.48. He was in the city from July to September: the laws of the Theodosian Code dated there.
// - the prefect Rufius Volusianus, who had been Maxentius' prefect and won Africa back for him: Aurelius Victor 40.18;
//   Zosimus 2.14; the Chronographer of 354 (prefect to August 315).
// - the refusal to go up to the Capitol with the army, and the hatred of Senate and people: Zosimus 2.29.5, who has it
//   after the death of Crispus, so in 326; others put it in 312 or 315, and so in July 315 nobody here is angry yet.
// - Crispus and Fausta: Zosimus 2.29.2; Epitome 41.11–12. The two lines on the palace door: Sidonius, Letters 5.8.2.
// - the people of Rome shouting insults, and the brothers asked for advice: Libanius, Oration 19.19. The statue that was
//   stoned, and the hand passed over the face: John Chrysostom, On the Statues 21.11 (who does not name the city).
import type { GameState } from './types';
import { fastiOnRails } from './fasti';
import { chain, day, inCity, scene } from './hingeDays';
import { marked } from './hingeMarks';
import { isChristian } from './religionState';
import { figure, onThrone } from './timeline';
import { player } from './util';

const KEYS = ['constantine', 'constantine_y'];
const track = (s: GameState): boolean => fastiOnRails(s) && KEYS.some((k) => !!figure(s, k) && onThrone(s, k));
const here = (s: GameState): boolean => track(s) && inCity(s);
const C = (n: number, why: string): [string, number, string][] => KEYS.map((k) => [k, n, why]);

chain('arcus', 'The Ten Years\' Feast', 'hg_arc_words');
scene({
  id: 'hg_arc_words', key: 'arcus', n: [1, 2], image: '🏛', title: 'What to Call It', who: here,
  text: (s) => `July. Constantine is coming to Rome to keep his tenth year, and the arch that the Senate has promised him is finished, except for one line of the writing. ${player(s).senator ? 'You are on the committee.' : 'You have some business with the contractor, and so you are standing on the scaffolding when the committee comes up it.'} The contractor would like to know by noon. He has two letter-cutters sitting on planks at the top, with their legs hanging down over the Triumphal Way.\n\nIt has to say that he beat Maxentius, and who helped him. That is the line. There was a dream, or there was a sign; the soldiers had something painted on their shields. "Jupiter," says an old senator. Nobody answers. "I only mean that it is usual." The bishop's deacon, who has come merely to look, looks. The prefect of the city is Volusianus, who was Maxentius' prefect too, and he has crossed out THE TYRANT and written it in again a little larger.\n\nThe man on the plank says that whatever it is it must go in twenty letters. Somebody has written down INSTINCTV DIVINITATIS. By the prompting of divinity. "Whose?" says the old man.`,
  choices: [
    { label: '"Just so," you say. "That is the beauty of it."', say: 'They all look at it again. The deacon smiles; the old man smiles; each of them is sorry for the other. It is carried without a vote. It has been up there ever since, in letters a foot high, and there is not a man in Rome who has not read it, and found that it agrees with him', gain: { inf: 4, dig: 2, stress: -3 }, mark: ['arc', 1], record: 'was on the scaffolding when the words were chosen for the arch of Constantine.' },
    { label: 'Hold out for the gods, by name.', only: (s) => (isChristian(s) ? 'They are not your gods.' : null), check: { stat: 'oratory', dc: 15, say: 'You speak well, and at some length. Volusianus thanks you. He says that you should put it all in writing; and he makes a sign with one finger to the man on the plank, who begins to cut', gain: { stress: 3, by: [['optimates', 3]] } }, say: 'It cannot be Jupiter. But they give you the Sun, up on the side, in his chariot, rising, and the Moon on the other side, going down; and Hadrian\'s old sacrifices to Apollo and Diana, that had been going to be put round at the back, are put in front', gain: { dig: 3, by: [['optimates', 6]], stress: 1 }, mark: ['arc', 2] },
    { label: 'Ask that it say Christ, since it was he.', only: (s) => (isChristian(s) ? null : 'You would not think of it.'), check: { stat: 'oratory', dc: 16, say: 'It is as if you had said something about money. "Is that in the dative?" says someone. The deacon catches you up on the stairs afterwards. He says that one has to give them time', gain: { stress: 4, dig: 1 } }, say: 'They will not. But when they go down you stay, and the old man stays too, and he asks what you really believe about it, and then he listens, with his hand behind his ear, until the cutters want their ladder back', gain: { dig: 2, clients: 1, stress: -2 }, mark: ['arc', 3] },
    { label: 'Look at the heads in the straw.', say: 'They lie along the bottom of the shed: two of Trajan, four of Hadrian, one of Marcus, taken off as neatly as eggs. The new ones have been let in with a pin. A boy is sweeping round them. He tells you that they are good marble, and will be used', gain: { up: 'learning', stress: 1 } },
  ],
});
scene({
  id: 'hg_arc_feast', key: 'arcus', n: [2, 2], image: '🕯', title: 'Without Smoke', who: here,
  text: `The twenty-fifth of July. Ten years ago today, at the other end of the world, the soldiers at Eboracum put a purple cloak on a young man who told them, as is proper, that he did not want it. The streets are hung with cloth. He goes by under the new arch, very upright, with a big handsome jaw and eyes that are always looking at something over your head, and the crowd shouts: Ten years! Twenty! Thirty!\n\nOn such a day it is known what comes next. One goes up to the Capitol; there are white oxen, with gilded horns; the vows of ten years are paid, and new ones made. The oxen are there. The priests are there, with the salt and the flour and the axe. He says that he has given thanks. He has done it already, at the palace, with prayers, and without any fire. He says it very pleasantly; and everyone looks at the priests, to see what one does.\n\nThe man with the axe has looked round, by some accident, at you.`,
  choices: [
    { label: 'Tell him to go on. They are the city\'s vows, too.', only: (s) => (isChristian(s) ? 'You will not have a hand in it.' : null), say: 'It is done quickly, and rather quietly, like something that one does for an aunt. The smoke goes straight up. From the Forum he must have seen it. He does not turn his head; and nobody has forbidden anything, and nobody will, this year', gain: { dig: 3, by: [['optimates', 4]], stress: 2, like: C(-4, 'you had the vows paid on the Capitol with fire') }, mark: ['arcFeast', 1] },
    { label: 'Tell him to take the oxen home.', say: 'The animals are led down again through the whole of the crowd, with their gold horns. They are delighted. Nobody has ever seen them come down before. People reach out and pat them, not knowing if it is lucky', gain: { pop: 3, stress: -4, like: C(4, 'you sent the oxen home from the Capitol') }, mark: ['arcFeast', 2] },
    { label: 'Say that surely the prefect decides.', say: 'The prefect says that surely the priests do. The chief priest says that he has only ever done it when there was an emperor to do it for. They are at it still when it comes on to rain', gain: { stress: -2, up: 'intrigue' } },
    { label: 'Stand by a while with the old priest, when they have all gone.', say: 'He puts the lid on the salt. He has done this for five emperors, he says, and one of them was hardly here a fortnight. He would not mind if someone were to say that it was wrong. It is only that he had put on his good shoes', gain: { stress: 1, dig: 1, clients: 1 } },
  ],
});
chain('vicennia', 'The Twentieth Year', 'hg_arc_face');
scene({
  id: 'hg_arc_face', key: 'vicennia', n: [1, 1], image: '🗿', title: 'No Wound', who: here,
  text: (s) => `July, and Constantine has come to keep his twentieth year in Rome. He is alone in the world now. Licinius is dead. In the spring he had his own son Crispus put to death, whom everybody loved, and then there was something about his wife, and a bath; nobody will say it in a room with a door. Someone has fixed two lines of verse to the gate of the palace. Who would ask for Saturn's golden age? This is an age of jewels; but Nero's.\n\nToday the army went up to the Capitol, for the vows, and he watched from the palace, and would not go up, and made a remark about it that was heard. ${marked(s, 'arcFeast') ? 'Last time you were beside the oxen, and people laughed. ' : ''}They did not laugh this time. They stood below and shouted, at an emperor, in the daytime, the sort of thing that they say to charioteers; and then some boys began throwing stones at a statue of him, and hit it in the face.\n\nHis people are round him, very angry, telling him what ought to be done to Rome. The whole forehead is broken, they say, the nose is broken. You had come about something else. He has caught sight of you.${marked(s, 'arc') === 1 ? ' "You were on the ladder," he says. "The prompting of divinity." He seems to be tasting it.' : ''}`,
  choices: [
    { label: '"I can see no wound, Augustus."', say: 'He puts up his hand and feels his face all over, the forehead, the nose, that big jaw. He begins to smile. "No," he says. "It seems to be quite sound." It is told everywhere, as his. Nobody is punished. But he goes away in September, and he is building himself a city on the Bosporus, and never comes to this one again as long as he lives', gain: { inf: 5, dig: 3, stress: 2, like: C(10, 'you told me that you saw no wound') }, record: 'told Constantine that he saw no wound on his face.' },
    { label: 'Tell him that a master of Rome ought not to hear such things.', say: 'One of his brothers has just said it, and the other had said the opposite: send soldiers in; send no one. He nods to you. He takes your advice, you find, and thanks you for it, and to the end of his life he never gives the one who wanted the soldiers anything to do', gain: { up: 'intrigue', stress: 1, like: C(5, 'you told me not to hear them') } },
    { label: 'Tell him why they are angry.', check: { stat: 'oratory', dc: 13, say: 'You had got as far as the boy\'s name. It is a thing one is not told twice about. You are not sent for again, and for a month you sleep in different houses', gain: { stress: 12, inf: -3, like: C(-15, 'you spoke of Crispus') } }, say: 'You do not say Crispus. You say that they had an old custom, and nobody told them that it was over; that they came up in their good shoes. He is silent for so long that the others begin to move away from you. "I ought to have told them," he says. He does not say what', gain: { dig: 7, stress: 4, like: C(6, 'you told me why they were angry') } },
  ],
});

day({ id: 'arc_days', at: [315, 6], ready: track, scenes: (s) => (inCity(s) ? ['hg_arc_words', 'hg_arc_feast'] : []),
  news: () => 'Constantine has kept his tenth year at Rome, and the Senate has given him an arch beside the great amphitheatre. It says on it that he won by the prompting of divinity, and does not say which. He gave thanks, it is reported, with prayers, and without smoke, and the oxen were taken home.' });
day({ id: 'arc_face', at: [326, 6], ready: track, scenes: (s) => (inCity(s) ? ['hg_arc_face'] : []),
  news: () => 'There has been trouble at Rome in the emperor\'s twentieth year. He would not go up to the Capitol with his army for the vows, and the people shouted at him in the street. He is said to have laughed. Nobody expects him to go back.' });
