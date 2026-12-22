// The best of princes, seen from the street (R538b): Trajan's coming into the city on foot in the autumn of AD 99, Plotina
// on the palace steps, and the day he left for the Danube in March 101. The Dacian envoys (engine/romeVisitors.ts), the
// king's head and the games (engine/daciaRomae.ts) are the rest of the chain for a man in Rome; for the army it is
// engine/bellumDacicum.ts.
// Sources: Pliny, Panegyric 22–24 (on foot, taller than the rest, children, old men, the sick who dragged themselves out to
// see him, women glad of their children, the roofs bending, a narrow path left open, the kiss given to senators, knights
// greeted by name, the walk to the Capitol and then to the palace "as if to a private house"); Dio 68.5.5 (Plotina: "I go
// in here such a woman as I would wish to be when I go out"); the vows of 25 March 101 for his setting out and his return:
// Acts of the Arval Brothers for 101; the informers put to sea in ships: Panegyric 34–35.
import type { GameState } from './types';
import { onThrone } from './timeline';
import { inRomeNow } from './presence';
import { chain, day, inCity, scene } from './hingeDays';
import { sonsOfAge } from './bellumFilii';
import { player } from './util';

chain('traianus', 'The Best of Princes', 'hg_tra_entry');
const trajan = (s: GameState): boolean => onThrone(s, 'trajan_f');
const home = (s: GameState): boolean => trajan(s) && inRomeNow(s, s.people[s.princepsId!]);

scene({
  id: 'hg_tra_entry', key: 'traianus', n: [1, 3], image: '👑', title: 'The Emperor Walks', who: (s) => inCity(s) && home(s),
  text: (s) => `He has been emperor for a year and nine months, and Rome has not set eyes on him. He was on the Rhine when Nerva died, and he stayed there, and then went to look at the Danube. Today he comes in, and the news runs down the street ahead of him, and it is not believed: he is walking.\n\nDomitian came in on the shoulders of eight men, and you looked at the ground. This one is on his own feet, in a toga, a head taller than those round him, with grey in his hair. There are people on the roofs, where it is not safe. There are men who have been carried out in their beds. A lane has been left down the middle for him, and it is not a wide one, and the lictors are asking people to move in the tone in which one asks a neighbour. ${player(s).senator ? 'He kisses the senators one by one, as they used to kiss each other. He is coming along the row to you.' : 'He is stopping to speak to people. He has stopped two paces from you, over a child on somebody\'s arm.'}`,
  choices: [
    { label: 'Wish him what you really wish.', say: 'You say that you hope he will be bored here. He considers it. "I should like that," he says. He smells of leather and horse, like anyone who has been a long time on a frontier', gain: { dig: 2, stress: -3, like: [['trajan_f', 6, 'you made me laugh the day I came home']] } },
    { label: 'Ask him for something, while he is here.', check: { stat: 'oratory', dc: 11, say: 'You start on it, and it turns out to be long, and he is listening quite patiently when the crowd moves him on', gain: { stress: 2 } }, say: 'You ask that the water should be turned on again in the street behind you. He repeats the name of the street to a man with a tablet. It is running by the Kalends, and people point you out to each other', gain: { pop: 4, clients: 2 } },
    { label: 'Watch his hands.', say: 'He has no guard nearer than ten yards, and he does not once look to see where they are. You think about the last one, who had the porticoes lined with polished stone so that he could see behind him', gain: { up: 'intrigue', stress: -2 } },
  ],
});
scene({
  id: 'hg_tra_plotina', key: 'traianus', n: [2, 3], image: '🏛', title: 'On the Palace Steps', who: (s) => inCity(s) && home(s),
  text: 'He has been up to the Capitol, and then he goes over to the Palatine, still on foot, and a good many people go with him. He walks in at the door as a man goes into his own house.\n\nHis wife is behind him. She is a plain woman from Nemausus, with a great deal of hair put up in front. On the top step she turns round to the crowd, as if she had forgotten something. "I go in here," she says, "such a woman as I should wish to be when I come out." Then she goes in. There is no noise at all for a moment. They have all of them thought of the same three or four women.\n\nOn the way down a man with a narrow face falls in beside you. Last week he was talking of a voyage. There were ships put to sea with all Domitian\'s informers in them, without a steersman. He would be glad, he says, if you would mention that you have always known him.',
  choices: [
    { label: 'Say that you have always known him, and tell them what you know.', say: 'He stops walking. You go on down the steps without him. It is a pleasant evening', gain: { dig: 3, stress: -2 } },
    { label: 'Say nothing, and let him buy you dinner.', say: 'It is a very good dinner. He tells you who paid him, and for whom. You would rather not have known two of the names, and you will find a use for the third', gain: { inf: 4, up: 'intrigue', dig: -2 } },
    { label: 'Ask him what he thinks of her.', say: '"I give it two years," he says. He is wrong; but he has seen a good deal, and you walk home with it in your head', gain: { stress: 1, up: 'learning' } },
  ],
});
scene({
  id: 'hg_tra_departure', date: [101, 2], key: 'traianus', n: [3, 3], image: '🦅', title: 'Vows for His Return', who: (s) => inCity(s) && trajan(s),
  text: (s) => `The twenty-fifth of March. On the Capitol, in the rain, they are vowing oxen to Jupiter, Juno, Minerva, and to eleven others by name, if the emperor shall come home safe and with a victory from the places and provinces that he is going to. The clerk reads the list slowly, so that no god can say that he was not mentioned.\n\nThe Guard went out at dawn, by the Flaminian Way, nine thousand of them, with mules. It is a long time since an emperor of Rome went to a war that he meant to be at. King Decebalus has our engineers, and our engines. He was given them by Domitian, with an allowance, and he has used both to build walls.\n\n${sonsOfAge(s).length ? `${sonsOfAge(s)[0].praenomen} is standing beside you, and has not looked at an ox all morning. He is looking at the road.` : 'Along the wall by the steps there are women with small children on their shoulders, who are trying to make out one helmet among nine thousand.'}`,
  choices: [
    { label: 'Add a vow of your own.', say: 'You promise Mars a ram if it is short. It is written on a slip, under the great ones, by a boy who has to be told how to spell Dacia', gain: { money: -40, stress: -5 } },
    { label: 'Give the soldiers\' wives something to live on till the first pay comes.', say: 'You had not known how many there were, or that they are not allowed to be called wives. By dark they know your door', gain: { money: -500, pop: 5, clients: 3 } },
    { label: 'Lend your name to the man who is already selling Dacian slaves.', say: 'He is under the portico with his tablets, and means to deliver when the war is over. He wants a name that people know at the head of the list, and he pays you for it on the spot', gain: { money: 200, stress: 3, dig: -1 } },
  ],
});
day({ id: 'tra_entry', at: [99, 9], late: 2, ready: home, scenes: (s) => (inCity(s) ? ['hg_tra_entry', 'hg_tra_plotina'] : []),
  news: () => 'News from Rome: the emperor has come home at last, and he came in on foot. He kissed the senators, and spoke to people in the street, and was pushed about by them, and did not seem to mind.' });
day({ id: 'tra_departure', at: [101, 2], late: 1, ready: (s) => trajan(s) && s.world.wars.some((w) => w.hist === 'dacia'), scenes: (s) => (inCity(s) ? ['hg_tra_departure'] : []),
  news: () => 'The emperor has left Rome for the Danube with the Guard, to make war on King Decebalus.' });
