// Cicero driven out and brought home, 58 to 57 BC. In Rome: the clothes of mourning that the consuls forbade, the house on
// the Palatine the day he left it, the Capena Gate in September of the next year, the stones on the Sacred Way in November.
// With the army or the staff in Macedonia: the guest at the quaestor's house in Thessalonica. What a man took from the
// house, or kept for its owner, comes back to him at the gate. The senator who voted at the Nones of December, and the man
// who stood with Catiline, have Clodius at the door between the two days (engine/arcCatiline.ts catiline_echo). A man who
// is elsewhere hears it as news (data/homeNews.ts cicero_exile, cicero_return).
// Sources:
// - twenty thousand of the young and the knights changing their dress, the Senate voting to, the consuls' edict against it:
//   Plutarch, Cicero 31; Cicero, For Sestius 25–32, After his Return in the Senate 12; Lucius Lamia the knight sent two
//   hundred miles from Rome: For Sestius 29. Pompey at the Alban villa, out by another door: Plutarch, Cicero 31.
// - the Minerva from his house set up on the Capitol, "guardian of the city": Plutarch, Cicero 31; Dio 38.17.5; Cicero, On
//   Laws 2.42.
// - the house plundered and burned the day he left, the columns to the house of the consul Piso's mother-in-law, trees and
//   all to Gabinius' villa: Cicero, On his House 62, After his Return in the Senate 18. The shrine of Liberty on the site,
//   with a statue out of a tomb at Tanagra: On his House 111–112. What was left of his library, better than he had
//   thought, and Tyrannio putting it in order: To Atticus 4.4a, 4.8. His tables of citron wood: Pliny, Natural History 13.92.
// - Thessalonica, the quaestor Plancius, who came to him in black: For Plancius 98–101; his letters from there, and that he
//   could not bear to be seen: To Atticus 3.8–3.15.
// - 4 September 57: the crowds, the temple steps at the Capena Gate, the price of corn that same week: To Atticus 4.1.4–6.
// - 3 November: the workmen driven off the site, Quintus' house stoned and burned; 11 November: the Sacred Way, the
//   forecourt of Tettius Damio, "I am beginning to cure by diet, I am tired of surgery": To Atticus 4.3.2–3.
import type { GameState } from './types';
import { fastiOnRails } from './fasti';
import { newsCame } from './homeNews';
import { chain, day, inCity, scene, withArmy } from './hingeDays';
import { beforeOrders, lived, marked } from './hingeMarks';
import { hasFled, isAlive, isFree, recordReturn, republicStands } from './timeline';
import { player } from './util';

chain('cicero', 'The Exile of Cicero', 'hg_cic_dress');
const track = (s: GameState): boolean => republicStands(s) && fastiOnRails(s) && isFree(s, 'clodius');
const going = (s: GameState): boolean => track(s) && isFree(s, 'cicero');
const gone = (s: GameState): boolean => track(s) && isAlive(s, 'cicero') && newsCame(s, 'cicero_exile');
const macedonia = withArmy('macedonia');

scene({
  id: 'hg_cic_dress', key: 'cicero', n: [1, 4], image: '⚫', title: 'A Change of Clothes', who: (s) => going(s) && inCity(s),
  text: (s) => `March. Clodius is tribune, and he has a law before the people: fire and water are to be denied to any man who has put a citizen to death without trial. It has no name in it. Cicero has gone into mourning, and let his beard grow, and he stops people in the street to explain.\n\nThen others begin to do it. First it was some young men of the knights, and now there are thousands of them, sons of good houses with ash on their hair, following him about. ${player(s).senator ? 'The Senate has voted to do the same.' : 'The Senate has voted to do the same, and the fullers have not a dark tunic left.'} The consuls, who have been promised provinces by Clodius, have put out an edict in answer: the fathers are to go back to their ordinary dress. No one can remember a consul forbidding people to be sorry. A knight called Lamia, who had too much to say about it, has been told to go and live two hundred miles away.\n\nYou are getting dressed. ${player(s).senator ? 'The boy has put out two togas, a white one and a grey, and gone to stand by the door.' : 'There is a dark cloak on the hook, and there is the other one.'}`,
  choices: [
    { label: 'Put on the dark one.', say: 'It is only wool. But they are counting, on the corner by the Rostra, and one of Clodius\' men says your name aloud to another, who has a tablet. In the evening Cicero takes you by both hands. He holds on a little too long', gain: { stress: 4, by: [['optimates', 5], ['populares', -4]], like: [['cicero', 10, 'you put on mourning for me'], ['clodius', -5, 'you put on mourning for Cicero']] } },
    { label: 'Put on the white one.', say: 'You are not alone in it. Pompey owes him a good deal, and is at his villa in the Alban hills. When they told him that Cicero was at the gate, he went out by the other door', gain: { stress: 1, by: [['populares', 3]] } },
    { label: 'Tell Cicero to stand and fight it, clothes or no clothes.', check: { stat: 'oratory', dc: 13, say: 'He hears you out. Then he says that you are quite right, and that Hortensius says the same, and Cato says the opposite, and he has not slept since the Kalends. He begins again at the beginning', gain: { stress: 4, like: [['cicero', 2, 'you gave me advice']] } }, say: 'For an hour he is the man he was. He walks up and down, and does the consul Gabinius curling his hair, so that you all weep with laughing. That night he takes the Minerva that stands in his house, the one he loves best, and carries her up to the Capitol, to look after the city. So you know that he is going', gain: { dig: 2, up: 'oratory', like: [['cicero', 6, 'you told me to stand']] } },
  ],
});
scene({
  id: 'hg_cic_house', key: 'cicero', n: [2, 4], image: '🔥', title: 'The House on the Palatine', who: (s) => going(s) && inCity(s),
  text: (s) => `He went on foot, in the night, by the Appian road. The law was carried in the morning, and by noon they were at his house. He gave three and a half million sesterces for it, and nobody has ever been allowed to forget that. You can see it from the whole of the Forum, which was why he wanted it.\n\nIt is being done with a certain amount of order. The marble columns are going down the hill on rollers, to the house of the consul Piso's mother-in-law, with the owner's own mules. The other consul is having the trees: there is a man digging round a plane tree with great care. Up on the roof they have started with fire. The rest of you are the public. A door has been laid across two trestles, and on it there are a lamp, a table leg, eleven spoons, and a great many books, and people are picking through them as they do at a market.${player(s).senator ? ' You have dined here.' : ''} A boy goes past with an armful of rolls for kindling. The label on the top one says "On his Consulship".`,
  choices: [
    { label: 'Buy the books from the boy, all of them, and take them home.', say: 'He wants to know what you want with them, and you say that you have a cold house. It takes a handcart and three journeys. Some of them are in Greek, with little notes in the margin, and there are a dozen about the consulship. You put them in the dry end of the loft', gain: { money: -60, stress: 3, clients: 1 }, mark: ['cicBooks', 1] },
    { label: 'Take the small table. It is a very good table.', say: 'The big one has gone to a consul. This is citron wood too, with a grain in it like a peacock\'s tail, and he once told someone at dinner what he had paid for it. It goes through your door with an inch to spare. For some weeks you find reasons to be in the room with it', gain: { money: 900, stress: 2, by: [['populares', 2]] }, mark: ['cicBooks', 2] },
    { label: 'Get the porter and his children out by the back.', risk: { p: 0.25, what: 'they turn on you', say: 'Somebody shouts that here is another of them. You are not hurt much. The children got out while it was going on, which was the idea, although it had not been yours', gain: { health: -8, dig: 1, clients: 1 } }, say: 'They had been told to stay with the house, and nobody had come to tell them anything else. The old man wants to go back in for the key', gain: { dig: 2, clients: 2, stress: 2 } },
    { label: 'Watch, and go home.', say: 'In a few weeks there will be a colonnade there, and a shrine of Liberty. The goddess has been got from Greece in a hurry. She came off a tomb at Tanagra, people say, and was not a goddess at all', gain: { stress: 2 } },
  ],
});
scene({
  id: 'hg_cic_plancius', key: 'cicero_macedonia', n: [1, 1], image: '✉', title: 'The Guest at Thessalonica', who: (s) => gone(s) && macedonia(s),
  text: (s) => `Quintilis, at Thessalonica. The quaestor Plancius has a guest. Everyone in the building knows who it is, and that it is not to be talked about. He came in May. Plancius had ridden out to meet him with his lictors sent away and a black cloak on, and has given him the room at the back, away from the street.\n\nHe does not come out of it. He writes letters. ${s.player.soldier ? 'You have the door this week' : 'Your room is on the same passage'}, and you hear him walk up and down until the lamps are out, and once you heard him weeping, not quietly either. This evening the door opens. He is a thin man with a beard, and it takes you a moment, because there is a bust of him in the hall at home, shaved. "Is there anything from Rome?" says Marcus Cicero. "Has the ship come in? What are they saying?" There has been no ship. Nobody is saying anything.`,
  choices: [
    { label: 'Tell him that there will be one tomorrow.', say: 'He thanks you. He asks you the same thing at the same hour every evening after that, and you give the same answer, and it seems to do as well as a ship', gain: { stress: 2, dig: 1, like: [['cicero', 6, 'you were kind to me at Thessalonica']] } },
    { label: 'Ask him what he said to Catiline.', say: 'He looks at you as if you had spoken to him in a language that he used to know. Then he tells you. It takes an hour and a half. He does the voices, and the stewards come out on the stairs to listen, and at the end of it he has some soup', gain: { up: 'oratory', stress: -3, like: [['cicero', 10, 'you asked for the Catiline at Thessalonica']] } },
    { label: 'Tell him to shave.', say: 'It is not what he is used to. He puts his hand up to his chin. In November, when he hears that a new governor is coming with an army at his back, he moves on to Dyrrachium, and you see him get into the carriage. He has shaved', gain: { stress: 1, like: [['cicero', 3, 'you told me to shave, at Thessalonica']] } },
  ],
});
chain('cicero_macedonia', 'Cicero in Macedonia', 'hg_cic_plancius');

const keptBooks = (s: GameState): string | null => (marked(s, 'cicBooks') === 1 ? null : 'You have nothing of his.');
const hasTable = (s: GameState): string | null => (marked(s, 'cicBooks') === 2 ? null : 'You have nothing of his.');
scene({
  id: 'hg_cic_capena', key: 'cicero', n: [3, 4], image: '🏛', title: 'The Capena Gate', who: (s) => gone(s) && inCity(s),
  text: (s) => `The fourth of September. The people voted him home a month ago, by centuries, in the Campus, and it is said that Italy came up to do it. He landed at Brundisium on his daughter's birthday, and he has been nearly a month on the road, because there has been a deputation at every town. The slaves whose work it is to know the name of everyone in Rome have been sent out to meet him, and they say that there is no one whose name they know who is not there.\n\nAt the Capena Gate the steps of the temples are white with people, right to the top, and they begin to clap as he comes under the arch. He is laughing, and his face is wet. He is thinner than he was, and holds himself better. It goes on like that all the way to the Forum. Bread has doubled in a fortnight, and some of them have been standing there since yesterday to ask someone about it, but they clap too.${marked(s, 'cicBooks') ? '\n\nHe knows you. He sees you across the whole of that street, and turns toward you.' : ''}`,
  choices: [
    { label: 'Tell him that you have his books.', only: keptBooks, say: 'He does not follow you at first. Then he sits down on the temple steps, in the middle of his own triumph, and puts his hands over his eyes. They come for them on the ninth with a cart. A learned Greek puts them in order, with new labels, and he writes to all his friends that there is much more left than he had dared to hope. One of them stays with you. It is the consulship, with your name in the front, and his', gain: { dig: 3, inf: 4, stress: -5, like: [['cicero', 25, 'you kept my books while I was gone']] }, record: 'kept Cicero\'s books for him through his exile, and gave them back.' },
    { label: 'Send the table back tonight, with no name on it.', only: hasTable, say: 'It goes up the hill under a blanket. He is living at his brother\'s. A week later he says at dinner, looking at nobody, that a table of his has walked home by itself, and that it must have been ashamed of the company', gain: { stress: 2, dig: -1, money: -900 } },
    { label: 'Meet his eye, and say nothing of the table.', only: hasTable, say: 'He asks after your health. He asks whether you still give those excellent dinners. "I hear," says Marcus Cicero, "that one eats very well off you"; and by evening the whole city has heard it too', gain: { dig: -3, stress: 3, like: [['cicero', -12, 'you dined off my table']] } },
    { label: 'Clap with the rest.', say: 'It is a pleasure to clap. The man beside you has no idea what it is for. He had been told that it was the corn', gain: { stress: -3, pop: 1, like: [['cicero', 2, 'you were at the gate when I came home']] } },
    { label: 'Ask him, across the noise, what he means to do about bread.', say: 'He stops laughing. Three days later there is a crowd outside the Senate shouting his name along with the price of a loaf, and he gets up and moves that Pompey have the corn supply of the whole world for five years. You would have taken a smaller answer', gain: { pop: 3, stress: 1 } },
  ],
});
scene({
  id: 'hg_cic_stones', key: 'cicero', n: [4, 4], image: '🧱', title: 'Stones on the Sacred Way', who: (s) => track(s) && isFree(s, 'cicero') && inCity(s),
  text: (s) => `The eleventh of November. The priests have found that Cicero's ground was never properly given to Liberty, and he has begun to build on it. On the third of the month some men with clubs came up and drove the masons off, and then threw stones into his brother's house next door until there was hardly a tile whole, and then set it on fire, with the whole city looking on.\n\nThis morning you are walking down the Sacred Way in his company, thirty or so of you, talking about corn. There is a shout behind. It is Clodius himself with his people, and they have stones, and clubs, and some have swords. You all go up the steps into the first house that is open. It belongs to one Tettius Damio, who is at breakfast. ${player(s).senator ? 'There are three senators holding the door shut with a couch.' : 'Two knights and a baker are holding the door shut with a couch.'}`,
  choices: [
    { label: 'Hold the door.', risk: { p: 0.25, what: 'a stone comes in at the window', say: 'It breaks a jar and two of your fingers. Damio, who had been attached to the jar, asks whether he is allowed to know what this is about', gain: { health: -7, dig: 2, like: [['cicero', 8, 'you held the door on the Sacred Way']] } }, say: 'They cannot get in, and after a time they do not much want to. Cicero is by the fishpond. His own men could go out and kill Clodius now, he says, and nobody would blame them. "But I have begun to cure by diet. I am tired of surgery"', gain: { dig: 3, stress: 2, like: [['cicero', 8, 'you held the door on the Sacred Way'], ['clodius', -4, 'you held Damio\'s door']] } },
    { label: 'Go out and talk to Clodius.', check: { stat: 'oratory', dc: 13, say: 'He is very civil. He says that he has nothing against you whatever. Then somebody at the back throws something', gain: { health: -9, dig: 1 } }, say: 'He looks hot, and a little foolish, and very well dressed. You ask him whether he wants to be tribune again some day or only this. He laughs aloud. He whistles to them as one does to dogs, and they go off down the hill after him, dropping stones as they go', gain: { dig: 4, pop: 2, like: [['clodius', 4, 'you made me laugh on the Sacred Way'], ['cicero', 4, 'you sent Clodius away']] }, record: 'talked Clodius\' men away from a door on the Sacred Way.' },
    { label: 'Have a crust of Damio\'s bread, and wait.', say: 'It is good bread, and there is not much of it about. He passes you the oil. He bought the house for the quiet, he says', gain: { stress: -1, clients: 1 } },
  ],
});

/** Clodius at the door of the man who took a side in 63 BC: for the consul's voter before Cicero goes, for Catiline's friend after. */
const arcScene = (s: GameState, id: string): string[] => (s.pending.some((e) => e.eventId === id) ? [id] : []);
day({ id: 'cic_exile', at: [-58, 2], ready: going, after: lived('cicExile'),
  scenes: (s) => (inCity(s) ? ['hg_cic_dress', ...arcScene(s, 'cat_clodius_enemy'), 'hg_cic_house', ...arcScene(s, 'cat_clodius_friend')] : []) });
day({ id: 'cic_plancius', at: [-58, 6], before: beforeOrders, ready: gone, scenes: (s) => (macedonia(s) ? ['hg_cic_plancius'] : []) });
day({ id: 'cic_home', at: [-57, 8], ready: gone, after: lived('cicHome'),
  scenes: (s) => { const p = hasFled(s, 'cicero') && Object.values(s.people).find((x) => x.hist === 'cicero'); if (p) recordReturn(s, p); return inCity(s) ? ['hg_cic_capena'] : []; } }); // he is home from this day
day({ id: 'cic_stones', at: [-57, 10], ready: (s) => track(s) && isFree(s, 'cicero') && newsCame(s, 'cicero_exile'), scenes: (s) => (inCity(s) ? ['hg_cic_stones'] : []) });
