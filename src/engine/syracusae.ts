// Syracuse, 213 to 210 BC. For a man in Marcellus' army who is not one of the men of Cannae (those have their own scenes,
// engine/cannenses.ts): Archimedes' engines, the low wall and the feast of Artemis, the city seen from Epipolae at dawn,
// and the day of the sack. For a man in Rome: the statues carried in, and the Syracusans at the Senate's door. The man who
// had the old geometer's things in his hands sees them again when Marcellus' son dedicates the temple of Virtue.
// Sources (Livy 24–29; Polybius 8; Plutarch, Marcellus; Cicero, On the Republic 1.21–22):
// - sixty ships, eight of them lashed in pairs with ladders like harps; engines for every range, slits in the wall a palm
//   wide; the hands that lifted ships by the prow; Marcellus' joke about his ships and the sea water, and his harps thrown
//   out of the party: Polybius 8.4–6; Plutarch 14–17. The night approach, no better: Polybius 8.5.5; Plutarch 15.5.
// - Damippus the Spartan and the talks at the Galeagra tower, the soldier who counted the courses of stone, the three days
//   of Artemis, wine given out for want of bread, a thousand men up the ladders, the watch asleep: Livy 25.23.8–25.24.7;
//   Plutarch 18.1–2; Polybius 8.37.
// - Marcellus in tears on Epipolae, the Athenian fleets sunk, Hiero: Livy 25.24.11–13. The men with fillets who begged for
//   no fire and no killing, and got it: 25.25.5–9. The pestilence in the autumn: 25.26.7–15.
// - Moericus the Spaniard; the city plundered; Marcellus' order to spare Archimedes, and his grief: 25.30–31. Three stories
//   of how he died, the last with the sundials and spheres in a box that a soldier took for gold: Plutarch 19.4–6.
//   "More was found than if Carthage had been taken": Livy 25.31.11.
// - the ovation: a picture of the city taken, engines, bronzes, eight elephants, Sosis and Moericus in gold crowns: Livy
//   26.21.6–10; "gods led captive", and the old men on Fabius, who two years later left the Tarentines their angry gods: Plutarch 21.
// - the Syracusans before the Senate, Marcellus getting down from the consul's chair to answer them, Torquatus for them,
//   and how they fell at his knees: Livy 26.29–32; Plutarch 23.
// - one sphere kept by Marcellus out of the whole spoil, and one in the temple of Virtue: Cicero, Republic 1.21; the temple
//   dedicated by his son, seventeen years after it was vowed: Livy 29.11.13. Archimedes' tomb, with a sphere and a cylinder,
//   which he had asked for: Plutarch 17.7; Cicero, Tusculans 5.64.
import type { GameState } from './types';
import { cannensis } from './cannenses';
import { fastiOnRails } from './fasti';
import { chain, day, inCity, scene, withArmy } from './hingeDays';
import { beforeOrders, lived, marked } from './hingeMarks';
import { isFree, republicStands } from './timeline';
import { player } from './util';

chain('syracuse', 'Syracuse', 'hg_syr_engines');
const rails = (s: GameState): boolean => republicStands(s) && fastiOnRails(s);
const track = (s: GameState): boolean => rails(s) && s.world.wars.some((w) => w.hist === 'hannibal') && isFree(s, 'marcellus');
const there = (s: GameState): boolean => track(s) && withArmy('sicilia')(s) && !cannensis(s);
const here = (s: GameState): boolean => track(s) && inCity(s);
const M = (n: number, why: string): [string, number, string][] => [['marcellus', n, why]];

scene({
  id: 'hg_syr_engines', key: 'syracuse', n: [1, 4], image: '🪝', title: 'The Harps', who: there,
  text: 'Everyone had allowed five days for it. There were ladders for the land side, and for the sea wall there was something new: eight big ships tied together two and two, with the oars taken off between them, and on every pair a covered ladder four feet wide that goes up on pulleys. It looks like a harp, and so it is called one.\n\nNobody had allowed for one old man. He is a cousin of the late king, and he does geometry. He has an engine for every distance. When you are far off there are the big ones; you run in under them, and there are the middling ones; and when you have got right up to the foot of the wall, and are congratulating each other, it turns out to have slits in it, about as wide as your hand, and somebody behind every slit. Meanwhile beams swing out over the sea wall and let down a hand of iron on a chain, that feels about for a ship\'s nose. You have just seen it find one. It stood the ship on her stern, quite gently, and let go.\n\nMarcellus is watching from the shore with his arms folded. "He is ladling the sea into his cups with my ships," he says, "and my harps have been turned out of the party."',
  choices: [
    { label: 'Laugh.', say: 'You are the only one. He turns round to see who it was. He is a big scarred man, who has killed a king with his own hand, and it was a joke, and he had thought that nobody would see it', gain: { stress: -4, regard: 3, like: M(6, 'you laughed at the joke about the harps') } },
    { label: 'Go in again by night, close under the wall.', die: { p: 0.06, how: 'killed by a stone under the walls of Syracuse' }, say: 'He had thought of that. The ones for close range work perfectly well in the dark. You lie in a ditch until morning with a beam across your shield, listening to them wind the ropes up, over your head; they are talking about somebody\'s wedding', gain: { renown: 5, bond: 5, health: -6, stress: 5 } },
    { label: 'Draw what you can see of the hand.', say: 'It is a beam, a chain, a weight and a windlass. A child could understand it. You go over it again and again, and it is always something that anybody might have thought of, and nobody had', gain: { up: 'learning' }, mark: ['syrDraw', 1] },
  ],
});
scene({
  id: 'hg_syr_tower', key: 'syracuse', n: [2, 4], image: '🌙', title: 'Counting Stones', who: there,
  text: 'You have stopped trying to take Syracuse, and are sitting round it. This is the second year. There has been some talk with the townspeople, by a tower called the Galeagra, about ransoming a Spartan whom you caught at sea; and while the talkers talked one of the men, with nothing to do, counted the stones in the wall. He knew about what one course of them measured. He counted it again, and went to Marcellus, and said that it was a good deal lower there than everybody had always supposed. An ordinary ladder would do it.\n\nNow it is the feast of Artemis, three days of it. A deserter says that there is not much bread in the city, and so Epicydes has been generous with the wine. On the second night the ladders are carried up, in silence, by a thousand men in single file. Someone has written the numbers on the rungs. It is so quiet that you can hear a flute, two streets inside, and somebody getting the tune wrong.',
  choices: [
    { label: 'Go up with the first of them.', check: { stat: 'martial', dc: 10, say: 'The fourth rung from the top is not where the hand expects it. You make no noise, falling. You are rather proud of that afterwards. You hear the trumpets from where you are lying, and they are inside', gain: { health: -12, bond: 3, renown: 3 } }, say: 'On the top there is a sentry with his mouth open, and a jug. In every tower it is the same. They were killed in their beds mostly, and few of them knew anything of it. You open the little gate by the Hexapylon from the inside, and then all the trumpets go off at once', gain: { renown: 9, regard: 6, stress: 4, dig: 4, like: M(8, 'you were among the first over the wall at Syracuse') }, then: 'hg_syr_dawn', record: 'went over the wall of Syracuse on the night of Artemis.' },
    { label: 'Hold the foot of a ladder.', say: 'A thousand men go up, and every one of them treads on your hand. Toward morning the flute stops, in the middle', gain: { bond: 5, renown: 2, health: -2 }, then: 'hg_syr_dawn' },
    { label: 'Ask the man who counted how he did it.', say: 'He shows you with his thumb. You hold it out, so, and see how many courses it covers, and then walk until it covers one more. He is a bricklayer from Praeneste. He says that the old gentleman in there would have thought of it at once', gain: { up: 'learning', bond: 2, stress: -2 }, then: 'hg_syr_dawn' },
  ],
});
scene({
  id: 'hg_syr_dawn', key: 'syracuse', n: [3, 4], image: '🌅', title: 'Epipolae', who: there,
  text: 'It is getting light, and you are on the high ground above the town, with Marcellus, and it is all there below: temples, the two harbours, the theatre, the colonnades going down to the water, and smoke from the first breakfasts. It was perhaps the most beautiful city in the world. The officers are congratulating him. He goes on looking, and then you see that he is crying.\n\nPartly it is for joy, no doubt. But somebody near him hears him talking to himself. He is going over it, the Athenian fleets that went down in that harbour, two armies lost, with two famous generals; all those wars with Carthage; all those tyrants. Hiero, who was our friend for fifty years. In an hour it may all be on fire.\n\nThere are some people coming up the hill from the near quarters, with branches in their hands and wool tied round them, to ask that there be no killing and no burning. Behind you are about twelve thousand men who have sat in a marsh for two years.',
  choices: [
    { label: 'Say that they should have what they ask.', say: 'He gives it to them: nobody free to be hurt, or made a slave, and no fires. Everything else is for the soldiers. He says it in the voice of a man selling a field that he would sooner have kept. The trumpet sounds; doors are broken; there is a great deal of noise and, as it turned out, hardly any blood', gain: { dig: 2, stress: -2, regard: -2, like: M(5, 'you spoke for the people of Syracuse') } },
    { label: 'Say that the men have earned a city.', say: 'They have half of one. It is quite true, and the men get to hear who said it. The old quarter by the harbour, with the wall round it, is still shut, and you will be another summer in the marsh, and in the autumn a fever will come out of it that kills more of both sides than the whole war', gain: { bond: 6, renown: 2, money: 150, stress: 3 } },
    { label: 'Look at it as long as he does.', say: 'You could never describe it to anyone. You did try. It was the light, and the smoke going straight up, and knowing about it, when they did not', gain: { up: 'learning', stress: 1 } },
  ],
});
scene({
  id: 'hg_syr_sand', key: 'syracuse', n: [4, 4], image: '📐', title: 'The Old Gentleman', who: there,
  text: (s) => `The last quarter was sold in the end, by a Spaniard named Moericus, who had the gate by the spring. October. The treasury has been put under guard and the rest is given over to the men. They say there would hardly be more in Carthage. You are one of the ten who have been sent to find Archimedes, and to see that nobody touches him: Marcellus wants him alive and in good temper.${marked(s, 'syrDraw') ? ' You have your drawing of the iron hand inside your tunic. You had some idea of asking him about the windlass.' : ''}\n\nIt is a street of ordinary houses. A soldier is coming out of the fourth, wiping his hand on the door-hanging, and he sees all your faces, and stops. "He told me to wait," he says. "I told him to come along to the general, and he said to wait, he had not finished." He looks from one of you to another. "I did tell him twice."\n\nInside there is a tray of sand on the floor, as large as a table, and somebody has walked through it. By the wall is an open box of brass things, a sundial, some rings, a globe with the stars on it, that the man had thought was gold.`,
  choices: [
    { label: 'Carry the box to Marcellus yourself.', say: 'He turns his face away from the soldier as he would from something in the road, and has him put out. He sends to find whether there are any relations. Then he opens the box. There is a globe that, if you turn it, makes the sun and the moon and the five wandering stars go round, each at its own pace. He turns it for a long time. It is the only thing out of all Syracuse that he took home for himself', gain: { dig: 3, stress: 4, like: M(8, 'you brought me the old man\'s spheres') }, mark: ['syr', 1], record: 'carried the spheres of Archimedes to Marcellus.' },
    { label: 'Copy what is left of the figure in the sand.', say: 'There is a circle, and part of another, and a line that must have been going somewhere. You have it still. You have shown it to three Greeks who teach geometry, and each one has turned it a different way up', gain: { up: 'learning', stress: 3 }, mark: ['syr', 2] },
    { label: 'Ask the soldier what he said exactly.', say: 'By evening there are three stories. In one he said, "Do not disturb my circles." In another he was on his way to Marcellus already with the box in his arms. The man himself no longer knows. He is quite young. He goes on saying that he did tell him twice', gain: { stress: 5, up: 'oratory' }, mark: ['syr', 3] },
    { label: 'Go and get your share while there is any.', say: 'There are bronze lamps, and a purple hanging, and a little silver Artemis whose bow comes off. Nobody can stop you doing it. Everyone is doing it', gain: { money: 400, stress: 2 } },
  ],
});
chain('statues', 'What Marcellus Brought', 'hg_syr_statues');
scene({
  id: 'hg_syr_statues', key: 'statues', n: [1, 2], image: '🗿', title: 'Gods Led Captive', who: here,
  text: (s) => `Marcellus is home, and has not been given his triumph, because his army has been left behind in Sicily and the war there is not quite over. He has had one all by himself, on the Alban Mount, and is coming into the city today with an ovation, which is the same with less noise. In front they carry a painting of Syracuse, taken. Then there are the engines. ${marked(s, 'syr') || marked(s, 'syrDraw') ? 'You know some of them personally. On a cart they look like farm tools.' : 'They look rather like farm tools. Fathers explain to children how they worked, wrongly.'} There are eight elephants. There is a Spaniard with a gold crown on, for opening a gate.\n\nAnd then the bronzes begin. You had seen statues before, of a kind. They were clay, for the most part, and painted red, and their gods looked like uncles. These go by on their backs, on straw, looking up at the sky with their silver eyes. There is no end to them. The street has gone quite silent. "There now," says an old man finally. "He is bringing in the gods as prisoners." He sounds frightened. "Fabius would have left them where they were."`,
  choices: [
    { label: 'Say that it is time Rome looked at something beautiful.', say: 'The young men near you agree. They will spend the rest of that summer standing about in front of temples with their heads on one side, discussing shoulders, when they had used to be ploughing or killing people. That is how the old man puts it, at least, and he puts it to everyone', gain: { up: 'learning', by: [['optimates', -2], ['populares', 2]], like: M(4, 'you praised the statues of Syracuse') } },
    { label: 'Say that the old man is right.', say: 'He takes you by the sleeve. He tells you about the old Jupiter, who was made of clay, and won every war that he was asked to', gain: { dig: 2, by: [['optimates', 3]], like: M(-3, 'you spoke against the statues') } },
    { label: 'Walk beside the cart with the bronze runner on it.', say: 'He is about fourteen, and is scraping the oil off his arm after a race. He will not look at you. You cannot make out if he won. You keep up with him all the way to the Forum, and only when the cart stops do you notice that you had been waiting for him to speak', gain: { stress: -5 } },
  ],
});
scene({
  id: 'hg_syr_kneel', key: 'statues', n: [2, 2], image: '🧎', title: 'He Gets Down From the Chair', who: here,
  text: (s) => `Marcellus is consul again. The people of Syracuse have sent to complain of him, and his enemies have found them lodgings, and told them what to wear. They come in ${player(s).senator ? 'to the Senate' : 'to the Senate, whose doors are open, with half the Forum looking through them,'} in black, with their hair uncut. It was not they who left Rome, they say, but two officers of Hannibal's, and a boy. They would have given the city up, and he preferred to take it. They have been left the walls and the empty houses. The gods themselves have been carried off. They would like back whatever can still be recognised.\n\nMarcellus was in the consul's chair. Before they began he got down out of it, and went and stood in the place where accused men stand. He has said what he had to say: that it was war; that whoever shut his gates to him had been asked, often enough, to open them. Now he goes out, to wait on the Capitol like anyone else until it is decided. He passes close to the Syracusans, and they draw in their feet.\n\nOld Torquatus is speaking for them. If Hiero could get up from his grave, he says, which should one show him first, Syracuse or Rome?`,
  choices: [
    { label: 'Speak for the Syracusans.', only: (s) => (player(s).senator ? null : 'You have no voice in the Senate.'), check: { stat: 'oratory', dc: 13, say: 'You are heard. That is about as much as may be said. What Marcellus did in the war is to stand; and for the future the consul Laevinus is to see to the good of that town, so far as may be without loss to the Republic', gain: { stress: 3, clients: 1, like: M(-6, 'you spoke for the Syracusans') } }, say: 'What Marcellus did is to stand, for it always was going to; but the decree has a second half that is better than it need have been, and you wrote it. They are to have their fields, and Laevinus is to see to it', gain: { dig: 4, clients: 3, like: M(-6, 'you spoke for the Syracusans') } },
    { label: 'Speak for Marcellus.', only: (s) => (player(s).senator ? null : 'You have no voice in the Senate.'), say: 'A general who can be sued by a city for having taken it, you say, will not take another. It is carried, with a good many looking at the floor', gain: { inf: 3, like: M(10, 'you spoke for me against the Syracusans') } },
    { label: 'Watch the Syracusans when he comes back.', say: 'They have lost. He takes his chair again, and all at once they are on the floor, holding his knees. They beg him to forgive what they had to say, and to take the city under his protection, his and his sons\' for ever. He is very much embarrassed. He says something kind. It has been kept, too: they have a feast there in his name, with a sacrifice, and it is quite popular', gain: { up: 'intrigue', stress: -2 } },
    { label: 'Go round to their lodgings afterwards with some food.', say: 'They have taken off the black already, and one is cutting another\'s hair. They ask you to stay. One of them had lived in the street of the old geometer. He was always very polite, he tells you, if one spoke to him twice', gain: { money: -20, clients: 1, stress: -3, dig: 1 } },
  ],
});
chain('sphaera', 'The Sphere', 'hg_syr_sphere');
scene({
  id: 'hg_syr_sphere', key: 'sphaera', n: [1, 1], image: '🌐', title: 'The Temple of Virtue', who: (s) => rails(s) && inCity(s) && marked(s, 'syr') > 0,
  text: (s) => `Marcellus has been dead for three years. He rode out to look at a hill, with two hundred and twenty horsemen, at the age of sixty, and Hannibal's Numidians were behind it. Today his son is dedicating the temple that he vowed, by the Capena gate, seventeen years late. The father had wanted Honour and Virtue in one house, and the priests would not have it: if lightning struck, they said, how should one know which of them was angry? So there are two rooms now, with a wall between.\n\nIt is full of Syracuse. People have come with their children. In Virtue's half on a stand there is a brass globe with the stars on it, and nobody is looking at that. ${marked(s, 'syr') === 1 ? 'You carried it once in a box, down a street that had bits of plate all over it. There was another one with it, that turned; the family keep that at home.' : marked(s, 'syr') === 2 ? 'You last saw it in a box by a wall. The figure was on the floor, a little to the left.' : 'You last saw it in a box by a wall, and a young man was telling you that he had told him twice.'}`,
  choices: [
    { label: 'Show a child how to find the Bear.', say: 'She finds it at once. She asks you who made it. You tell her. She asks what became of him, and you say that he was very old', gain: { stress: -5, dig: 1 } },
    { label: 'Tell young Marcellus where you saw it last.', say: 'He had only ever heard it from his father, who would never tell the end. He asks you to dinner. After it they bring out the other, and he sets it going, and you both sit and watch the moon pass through the shadow of the earth, on the proper day, over the nuts', gain: { inf: 3, dig: 2, stress: -3 } },
    { label: 'Go to Syracuse some day, and look for the tomb.', say: 'You never went. But a man who had been told you that it is outside the Achradine gate, among some thorn bushes: a small column, with a sphere on it, and a cylinder. He had asked for that. He had found out what the one is to the other, and it was the only thing he had done that he thought much of', gain: { up: 'learning', stress: -2 } },
  ],
});

day({ id: 'syr_engines', at: [-213, 4], before: beforeOrders, ready: track, scenes: (s) => (there(s) ? ['hg_syr_engines'] : []) });
day({ id: 'syr_tower', at: [-212, 4], before: beforeOrders, ready: track, scenes: (s) => (there(s) ? ['hg_syr_tower'] : []) });
day({ id: 'syr_sand', at: [-212, 9], before: beforeOrders, ready: track, scenes: (s) => (there(s) ? ['hg_syr_sand'] : []), after: lived('syracuse') });
day({ id: 'syr_statues', at: [-211, 10], ready: track, scenes: (s) => (inCity(s) ? ['hg_syr_statues'] : []) });
day({ id: 'syr_kneel', at: [-210, 3], ready: track, scenes: (s) => (inCity(s) ? ['hg_syr_kneel'] : []) });
day({ id: 'syr_sphere', at: [-205, 4], late: 6, ready: (s) => rails(s) && !isFree(s, 'marcellus'), scenes: (s) => (inCity(s) && marked(s, 'syr') > 0 ? ['hg_syr_sphere'] : []) });
