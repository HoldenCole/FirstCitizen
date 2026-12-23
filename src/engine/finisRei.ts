// The end of the Republic, 49 to 42 BC (R584), lived where a man stands. He chooses on the Appian Way in February 49, and is
// after that a man of Pompey's camp, a man of Caesar's, or a man who stayed; one who serves in a province has the war by
// post. What he did comes back: Caesar's pardon, the neighbour with the marble grandfather, the lists, the field at Philippi.
// The arc of the Ides (engine/arcIdes.ts) keeps its four scenes, and these are set round them. Philippi's news and what
// comes after the battle stay with engine/triumviri.ts and id_philippi.
//
// If Caesar loses at Pharsalus (engine/era.ts endCivilWar: only against a man who took the field against him) none of the
// later days come: the last part tells what becomes of his soldiers, of Pompey and of the boy Octavius.
// Sources:
// - Rome left in haste, the money left behind: Dio 41.6-7; Pompey counts those who stay as enemies, Caesar counts them his
//   own: Suetonius, Julius 75; Caesar, Civil War 1.33. The treasury and the tribune Metellus: Plutarch, Caesar 35; the bars:
//   Pliny, Natural History 33.56.
// - Dyrrachium, the bread of the root called chara, the loaves thrown across: Caesar, Civil War 3.48; Suetonius, Julius 68;
//   Plutarch, Caesar 39. Water cut off, horses dying: Civil War 3.49, 3.58. The song about the bread: Pliny 19.144.
// - Pharsalus: the quarrel over Caesar's priesthood and the houses hired near the Forum: Civil War 3.82-83, Plutarch,
//   Pompey 67; the fourth line and the faces: Plutarch, Caesar 45; tables laid, turf, ivy: Civil War 3.96; "they would have
//   it so": Suetonius, Julius 30; each man might save one of the other side: Suetonius, Julius 75; the letters burned
//   unread: Pliny 7.94, Dio 41.63.
// - Utica: Plutarch, Cato the Younger 66-72.
// - The four triumphs: Suetonius, Julius 37-38, 49, 51; Dio 43.19-22; the picture of Cato: Appian, Civil Wars 2.101.
// - The Ides: Suetonius, Julius 82; Plutarch, Caesar 66-67, Brutus 17-18; Cicero, Philippics 2.28. The pyre: Suetonius,
//   Julius 84; Cinna: Plutarch, Brutus 20. The rewards on the lists: Appian, Civil Wars 4.11.
// - Philippi: Plutarch, Brutus 40-53; Appian, Civil Wars 4.110-135. The coins with Caesar's face: Dio 44.4.
// Titus Ampudius, his grandfather, the locksmith and the two men of the draft are invented. So is all that follows a Caesar beaten.
import type { GameState } from './types';
import { EVENTS } from './events';
import { captive } from './captivitas';
import { CAMPS, inAfrica, inCampOf, serving, setExileTerm, settleExile } from './exsiliumState';
import { onCaesarsRoad } from './comitatus';
import { withdraw } from './arcs';
import { dynastCivilWar, dynastCivilHint } from './dynastState';
import { fastiOnRails } from './fasti';
import { chain, day, fightingAge, inCity, scene, type Choice } from './hingeDays';
import { mark, marked } from './hingeMarks';
import { struckOnIdes, thereOnIdes } from './idesHand';
import { holdOutcome } from './sceneDate';
import { caesarLost, figure, heldThrone, isFree, onThrone } from './timeline';
import { houseKind } from './house';
import { triumviriRule } from './triumviri';
import { addOpinion, age, player } from './util';

// ————— who is where —————
// flags hgx_fin: 1 with Pompey, 2 with Caesar, 3 stayed. hgx_finlife: 1 pardoned at Pharsalus, 2 at Utica, 3 home without a
// pardon, 4 held the gate. hgx_amp, what he did for his neighbour: 1 a mule, 2 keeps the grandfather, 3 rode with him, 4 no more
// than a nod. hgx_ampsaved: he had him out of the row at Pharsalus. hgx_ampend: 1 hidden, 2 sent to Brutus, 3 turned away, 4
// found in his house, 5 sold.
const withPompey = (s: GameState): boolean => inCampOf(s, 'pompey') && player(s).alive && !captive(s);
const withCaesar = (s: GameState): boolean => inCampOf(s, 'caesar') && player(s).alive && !captive(s);
const withBrutus = (s: GameState): boolean => inCampOf(s, 'brutus') && player(s).alive && !captive(s);
const atUtica = (s: GameState): boolean => inAfrica(s) && player(s).alive && !captive(s);
/** A man who serves away from Rome: the ranks, a staff, a post or a province. */
const posted = (s: GameState): boolean => { const pc = player(s); return !!pc?.alive && !pc.exiled && age(s, pc) >= 16 && !s.player.inRome && serving(s) && !captive(s) && !onCaesarsRoad(s) && s.princepsId !== s.playerId; };
const side = (s: GameState): string => s.sflags.cwSide ?? 'neutral';
const caesar = (s: GameState, d: number, why: string): void => { const p = figure(s, 'caesar'); if (p?.alive) addOpinion(p, d, why); };
const goHome = (s: GameState, how: number): string => { s.pending.push({ eventId: 'exile_ends', ctx: { fin: how } }); return ''; };
const rails = fastiOnRails;
const his = (s: GameState): boolean => rails(s) && onThrone(s, 'caesar');

// the way home from a camp is not the way home from a villa
const ends = EVENTS.exile_ends, endsText = ends.text;
const HOME = ['',
  'You come up the Appian Way with a paper in your belt that says you are forgiven. At the Capena Gate there is a long row of men with the same paper, holding it ready. The soldier does not want to see it. He is eating an onion.',
  'Caesar has gone on after Pompey, and sends you home with some letters and a bad cough. You come in by the Capena Gate. A neighbour looks at you twice, and then calls the whole street out to see how thin you are.',
  'You come up the Appian Way behind Pompey\'s eagles, two years older. People have come out as far as the tombs, and are cheering everybody. A good many of them stayed at home, and are cheering rather hard.',
  'You come up the Appian Way behind nine mules. At the Capena Gate there is a long row of men with papers that say they are forgiven. Nobody asks a mule dealer for a paper. You are asked what you want for the grey one.'];
ends.text = (s, c) => HOME[Number(c.fin ?? 0)] || endsText(s, c);

// ————— Rome —————
chain('finis', 'The End of the Republic', 'hg_fin_appia');

const go = (s: GameState, to: 'pompey' | 'caesar'): string => {
  const cw = to === 'pompey' ? 'loyalist' : 'rebel';
  const owed = side(s) === cw ? '' : dynastCivilWar(s, cw);
  s.sflags.cwSide = cw;
  withdraw(s, 3, `town:${CAMPS[to]}`);
  return owed;
};
const goHint = (to: 'pompey' | 'caesar') => (s: GameState): string => {
  const cw = to === 'pompey' ? 'loyalist' : 'rebel';
  return `you are away with the army until the war is decided, three years at the most; if you serve anywhere else you give it up${side(s) === cw ? '' : `; you declare for ${to === 'pompey' ? 'the Senate' : 'Caesar'}${dynastCivilHint(s, cw)}`}`;
};
scene({
  id: 'hg_fin_appia', key: 'finis', n: [1, 7], image: '🗿', title: 'The Appian Way', who: inCity,
  text: (s) => `Pompey left Rome in January. The consuls went the day after, so fast that they left the money in the treasury, and the Senate went after the consuls. All this month everybody else has been trying to catch them up. There is a queue of carriages at the Capena Gate, and people are being short with each other about wheels.\n\nTitus Ampudius lives two doors from you. He has a cart and eleven mules, and has packed the fish sauce, the folding table and his grandfather, who was an aedile, and is marble. The grandfather is on the top, tied on with washing line. "I couldn't leave him with those people," says Ampudius. He has forgotten his sword. You can see it through his front door.\n\nPompey has said that anybody who stays in Rome is his enemy. Caesar has said that anybody who stays in Rome is his friend. ${side(s) === 'loyalist' ? 'You have put your own name to the decree against Caesar, and it was in ink.' : side(s) === 'rebel' ? 'You have written to Caesar already, and nobody in the queue knows it.' : 'You have said nothing to either of them.'} "There's room beside me," Ampudius says. "If you don't mind the fish sauce."`,
  choices: [
    { label: 'Shut up the house, and get up beside him.', only: (s) => (side(s) === 'rebel' ? 'You have declared for Caesar.' : null), need: fightingAge, mark: ['fin', 1],
      say: 'You sit with your back against somebody\'s grandfather all the way to Brundisium. By Capua you know the whole career of the aedile, who once mended a drain. Pompey counts you all on to the ships himself. He looks tired, and calls Ampudius by the wrong name', gain: { dig: 2, by: [['optimates', 6]] },
      also: { hint: goHint('pompey'), act: (s) => { mark(s, 'amp', 3); return go(s, 'pompey'); } } },
    { label: 'Wish him luck, and take the road north to Caesar.', only: (s) => (side(s) === 'loyalist' ? 'You have declared against Caesar.' : null), need: fightingAge, mark: ['fin', 2],
      say: 'You ride out by the other gate, where there is no queue at all. You meet him on the fourth day. He is dictating to two men at once, and he asks you, without stopping, what they are saying in Rome. "Mostly it is about wheels," you say', gain: { by: [['populares', 6], ['optimates', -8]], like: [['caesar', 10, 'You rode out to me when the rest ran']] },
      also: { hint: goHint('caesar'), act: (s) => { mark(s, 'amp', 4); return go(s, 'caesar'); } } },
    { label: 'Bring him his sword, and lend him a mule.', mark: ['fin', 3], say: 'He holds the sword as if it might go off his hand. Then he shakes yours for so long that the carriage behind begins to shout. You will not see the mule again. You had an idea that you might not', gain: { money: -120, dig: 1, stress: -2 }, also: { hint: 'You stay in Rome', act: (s) => { mark(s, 'amp', 1); return ''; } } },
    { label: 'Offer to keep the grandfather for him.', mark: ['fin', 3], say: 'He thinks about it with his hand on the marble foot. It takes four of you to get him down. He stands inside your door now, beside the water jar, looking at the door like a man who has been told to wait. The woman who cooks for you says good morning to him', gain: { stress: 1, pop: 1 }, also: { hint: 'You stay in Rome', act: (s) => { mark(s, 'amp', 2); return ''; } } },
    { label: 'Go in, and shut the door.', mark: ['fin', 3], say: 'You hear the queue until it is dark, and then a cart by itself, going quickly. In the morning there is so much room in the street that people are walking down the middle of it', gain: { stress: -2 }, also: { hint: 'You stay in Rome', act: (s) => { mark(s, 'amp', 4); return ''; } } },
  ],
});

scene({
  id: 'hg_fin_door', key: 'finis', n: [2, 7], image: '🗝', title: 'The Door of the Treasury', who: inCity,
  text: () => 'Caesar is in Rome, and he wants the money. It is in the temple of Saturn, behind a door, and the consuls, who left the money, took the key.\n\nA tribune called Metellus is standing in front of the door with his arms out. He says that it is against the law. Caesar says that there is a time for laws and a time for armies, and that if Metellus does not like it he had better go away. Then he sends for a locksmith.\n\nThe locksmith is a man called Philo. You know him; he did your street door. He has come with his bag, and he has seen the tribune, and he has seen the soldiers, and now he has seen you. "Which of them am I working for?" he says.',
  choices: [
    { label: 'Go and stand beside the tribune.', risk: { p: 0.25, what: 'a soldier moves you', say: 'He does it with the side of his shield, as one might shift a goat. You sit on the steps with your nose bleeding into your toga, and see the rest from there', gain: { health: -8, dig: 3, by: [['optimates', 6]], like: [['caesar', -10, 'You stood in front of the treasury door']] } }, say: 'Caesar tells Metellus that he can have him killed. "And you know, young man," he says, "that it is harder for me to say it than to do it." Metellus goes. So, after a moment, do you. But there were two of you, and people counted', gain: { dig: 4, by: [['optimates', 7]], stress: 4, like: [['caesar', -8, 'You stood in front of the treasury door']] } },
    { label: 'Tell Philo that he has left the right tool at home.', check: { stat: 'intrigue', dc: 11, say: '"No, I haven\'t," says Philo, who is honest; and he holds it up for everybody to see', gain: { stress: 4, pop: -1 } }, say: 'He looks into his bag for a long time. "So I have," he says. It holds them up until the afternoon. Then they break the bolt with a beam, which is what he would have advised in the first place', gain: { up: 'intrigue', by: [['optimates', 3]] } },
    { label: 'Tell him that he is working for whoever pays.', say: 'He asks Caesar for eleven denarii, before he starts, and gets it. The lock takes him as long as it takes to say so. Philo tells you afterwards that it was a very bad lock, and that he had said so to three consuls', gain: { by: [['populares', 4], ['optimates', -3]], like: [['caesar', 5, 'You kept your head at the treasury']] } },
    { label: 'Stay, and count what comes out.', say: 'It comes out on men\'s shoulders: fifteen thousand bars of gold, somebody says, and thirty thousand of silver. You stop counting at four hundred. It was put there against a war with the Gauls, and Caesar says that there are no Gauls now; he has seen to that', gain: { up: 'stewardship', stress: 3 } },
  ],
});

/** What he is to the man in the golden car. */
const beside = (s: GameState): string => {
  const f = marked(s, 'fin'), l = marked(s, 'finlife');
  if (f === 2) return 'His soldiers walk behind him, singing about him, as they are allowed to for the day. One verse is about his hair. One is about a bread made of roots, and how well he fed them on it. You are standing in the crowd, and you know all the words.';
  if (l === 2) return 'You are here because he forgave you. So is the man on your left. On the last day comes Africa, and there are painted boards: a general falling on his sword; another; and then Cato, in his room at Utica, tearing himself open. They have given him a beard. You stood outside that door.';
  if (l === 1 || l === 4) return 'You are here because he forgave you, and so, you suppose, is a third of this row. On the last day comes Africa, and there are painted boards: Romans falling on their swords, and Cato in his room at Utica, tearing himself open. There is a name on every board. You used to dine with some of them.';
  if (l === 3) return 'Nobody has ever forgiven you, since nobody has ever asked where you were, and you have not brought it up. On the last day comes Africa, and there are painted boards: Romans falling on their swords, and Cato in his room at Utica, tearing himself open.';
  return 'On the last day comes Africa, and it is King Juba who has been beaten, the placards say. But there are painted boards: Romans falling on their swords, and Cato in his room at Utica, tearing himself open. You stayed at home, and there are fewer faces in this street that you know.';
};
scene({
  id: 'hg_fin_triumphs', key: 'finis', n: [3, 7], image: '🏆', title: 'Four Triumphs', who: inCity,
  text: (s) => `Caesar is having four triumphs in one month, for Gaul, Egypt, Pontus and Africa. On the first day the axle of his car broke, just outside the temple of Fortune, and he had to wait for another. He climbed the Capitol by torchlight, between forty elephants with lamps. On the second they led a queen's sister past in chains, and she was so young that the crowd did not know what to do with its hands.\n\n${beside(s)}\n\nThe crowd groans. It is not loud. It is the sound that people make when a cart goes over a dog.`,
  choices: [
    { label: 'Groan with the rest.', say: 'It goes along the street with the boards, a little ahead of them, so that he must have heard it coming. He looks straight in front of him. It is not easy, in all that paint, to see whether he minds', gain: { pop: 2, by: [['optimates', 5]], stress: 2, like: [['caesar', -4, 'You groaned at the boards']] } },
    { label: 'Sing with the soldiers.', say: 'You take the verse about the hair. A grey centurion puts his arm round your neck, and tells you that he would die for the man, and that he has not been paid for the month of June', gain: { pop: 3, by: [['populares', 4], ['optimates', -3]], stress: -4, like: [['caesar', 4, 'You sang in the street at my triumph']] } },
    { label: 'Stand in the queue for the money.', say: 'It is a hundred denarii for every citizen, and corn, and oil. He pays it down on the table, coin by coin. The man in front of you has been groaning. He holds out his other hand for the oil', gain: { money: 100, stress: -1 } },
    { label: 'Look at your feet until the last board has gone by.', say: 'You see a great many feet. Nearly all of them are looking at you', gain: { dig: 1, stress: 3 } },
  ],
});

const forgiven = (s: GameState): boolean => [1, 2, 4].includes(marked(s, 'finlife'));
const warned = (s: GameState): boolean => !!s.arcs?.ides?.stances.some((x) => x.startsWith('Sent Caesar a warning'));
const hall = (s: GameState): string => (struckOnIdes(s)
  ? 'You had all thought about how to do it. Nobody had thought about afterwards. Brutus has a speech ready. He holds up the dagger, and calls on Cicero by name, and opens his mouth; and there is nobody there. Some hundreds of senators have gone out through one door. Half of you are bleeding, from each other.'
  : warned(s) ? 'You waited by the door for him to read it. He went in with your note in his hand, among all the others. Then the whole Senate came out over you, and now you have come in, because somebody ought to. Your note is still there. It is shut.'
    : 'You had said that you would stay at home, and so you did, until past noon. Then you could not. The doors of the hall are open, and there is nobody on them. One sandal is lying on the step, a good one.');
scene({
  id: 'hg_fin_hall', key: 'finis', n: [4, 7], image: '🏛', title: 'Nobody Left in the Hall', who: inCity, date: [-44, 2],
  text: (s) => `${hall(s)}\n\nHe is lying at the foot of Pompey's statue with his toga over his face. He did that himself. He pulled it down over his legs as well.${forgiven(s) ? ' He once gave you your life, and never mentioned it again. You had sometimes wished that he would.' : ''} There are petitions all over the floor, and people have trodden on them.\n\nAfter a long time three slaves come with a litter. It wants four. They get him into it somehow, and one arm hangs down over the side.`,
  choices: [
    { label: 'Take the fourth pole.', only: (s) => (struckOnIdes(s) ? 'Not with that hand.' : null), mark: ['hall', 1], say: 'Nobody says anything to you. You go home with him through the empty streets, and there are women watching from the roofs. At his door his wife comes out, and looks at the arm, and tucks it in', gain: { pop: 5, by: [['populares', 6], ['optimates', -4]], stress: 5 } },
    { label: 'Follow the others up to the Capitol.', only: (s) => (struckOnIdes(s) ? null : 'You were not with them.'), mark: ['hall', 2], say: 'You go up in a body, with a cap on a pole for liberty, shouting it. The shutters close in front of you, all down the street, one after another. When you get to the top somebody asks whether anyone has brought anything to eat', gain: { dig: 2, by: [['optimates', 3]], stress: 5 } },
    { label: 'Pick up the petitions.', mark: ['hall', 3], say: 'There are nineteen. A man wants his brother home from Massilia. A town wants a bridge. One of them is the whole plot, with the names; it is on the top, and has not been opened. You burn that. You keep the bridge for whoever comes next', gain: { up: 'intrigue', stress: 4 } },
    { label: 'Go home by the back streets, and bar the door.', mark: ['hall', 4], say: 'In the Street of the Booksellers a man runs by you with a ham under each arm. He has nothing to do with it. He has just seen that there is nobody in the shop', gain: { stress: 1 } },
  ],
});

scene({
  id: 'hg_fin_pyre', key: 'finis', n: [5, 7], image: '🔥', title: 'Benches', who: (s) => inCity(s) && !struckOnIdes(s), date: [-44, 2],
  text: () => 'They were going to burn him in the Field of Mars, where everything was ready. But Antony has read out the will, and held up the toga on a spear, and nobody wants to go as far as that. They will do it here, in the Forum.\n\nIt wants wood. They bring the benches first, and the judges\' platform; then the shutters off the shops, and the shops\' tables. Old soldiers are throwing in their arms. Women are throwing in their earrings, and the lockets off their children\'s necks. It is so hot that the front of the crowd is trying to be the back of it.\n\nThere is a small man beside you with his cloak over his head. He has a fever, he says, and ought to be in bed. He dreamt last night that Caesar asked him to dinner, and took him by the hand, though he did not want to go. "So I thought that I had better come," he says. "My name is Cinna. I\'m the poet. You\'ll be thinking of the other one."',
  choices: [
    { label: 'Tell him to go home at once, and to tell nobody his name.', mark: ['pyre', 1], say: '"But it\'s on the books," he says. He goes, though. You see him stop at the corner, where a man has asked him something, and politely turn round to answer. The other Cinna had made a speech against Caesar. They never gave him time to say that he was the poet', gain: { stress: 7, dig: 1 } },
    { label: 'Throw something on.', mark: ['pyre', 2], say: 'You have only your stool, and it goes in upside down. People make room for you, and pat you on the back. It was a good stool. It had been to every jury in Rome', gain: { pop: 4, by: [['populares', 5], ['optimates', -3]], stress: -2 } },
    { label: 'Hold on to the baker\'s door.', mark: ['pyre', 3], check: { stat: 'martial', dc: 11, say: 'It goes over your head, with you still attached to it for some of the way. The baker finds you a cloth for your chin. He asks whether you saw which part of the fire it went into', gain: { health: -6, pop: 1 } }, say: 'You sit down against it with the baker and his wife, and look dangerous. They take the one next door. It is still up, that door, and he still will not take your money for bread', gain: { dig: 2, pop: 2, stress: 2 } },
    { label: 'Stay to the end.', mark: ['pyre', 4], say: 'By midnight there are only the old soldiers, and some foreigners, Jews from across the river, who have come to mourn him in their own way, and will come again tomorrow. Nobody asks them why. There is a black place on the stones in the shape of a very large bed', gain: { stress: 3, up: 'learning' } },
  ],
});

const seeks = (s: GameState): string => {
  const a = marked(s, 'amp'), where = s.player.inRome ? 'It is after midnight, and there is somebody at the back door.' : 'It is after midnight, and the sentry has brought you a man who will not say who he is, and has your name written on his hand.';
  const then = marked(s, 'ampsaved') === 1 ? '"You had me let off once," he says. "In Thessaly. I had a napkin on. I said to myself, he has done it before."'
    : a === 1 ? '"I never sent back your mule," he says.'
      : a === 2 ? `"I only came to ask how he is," he says; and he means his grandfather${s.player.inRome ? ', who is ten feet away, looking at him' : ''}.`
        : a === 3 ? '"I said to them that I knew you," he says. "We went out to Greece together. You had the side with the fish sauce."'
          : '"We were neighbours," he says. "Two doors down. You may remember my grandfather."';
  return `${where} It is Titus Ampudius, in his cook's tunic, with straw on it. ${then}`;
};
const HID = 0.2;
scene({
  id: 'hg_fin_name', key: 'finis', n: [6, 7], image: '📜', title: 'A Name on the List', who: (s) => inCity(s) || posted(s),
  text: (s) => `${seeks(s)}\n\nHe is on the list. He is not in anybody's way. He has never made a speech. But somebody on the Palatine wants a longer garden, and Ampudius's house is at the end of it.\n\n"Twenty-five thousand," he says. "To a citizen, that is. A slave gets ten, and his freedom. I went and read it, with a hood on. I don't know what they can be thinking of. I shouldn't have said that I was worth four." He is a little proud of it. The same list says that whoever hides a man on it is to be put on it too. He knows that. He tells you so himself, twice, and does not sit down.`,
  choices: [
    { label: 'Put him in the dry tank under the yard.', only: (s) => (s.player.inRome ? null : 'You are not at home.'), say: 'He is in it for eleven weeks. He comes up at night, and sits with the woman who cooks for you. When the soldiers come to look they are shown the kitchen, the loft and the well; and a voice from under the floor, which they take for the pipes, sneezes', risk: { p: HID, what: 'the soldiers find him', say: (s) => { mark(s, 'ampend', 4); return 'They have brought a dog. He hears it, and comes up by himself, and says in a loud voice that he got in over the wall and that nobody here ever saw him. He is not a good liar. The centurion looks at you, and at the bowl and spoon, and names a sum'; }, gain: { money: -6000, stress: 10, dig: 2 } }, gain: { dig: 5, stress: 6 }, also: { hint: 'he lives', act: (s) => { if (!marked(s, 'ampend')) mark(s, 'ampend', 1); return ''; } } },
    { label: 'Put him down as a groom, under another name.', only: (s) => (s.player.inRome ? 'There are no horses to put him with.' : null), say: 'He is afraid of the horses, and they come to be fond of him. A man comes round with the list in the spring, and reads it to all of you in a loud voice; and Ampudius, holding a bucket, shakes his head at his own name with everybody else. In the summer a ship goes to Naples, and he has a sister at Nola', risk: { p: HID, what: 'somebody writes to Rome', say: (s) => { mark(s, 'ampend', 4); return 'They come for him in the evening, two men with a warrant. He says in a loud voice that he deceived you, and that nobody here ever knew his name. He is not a good liar. They look at you, and name a sum'; }, gain: { money: -6000, stress: 10, dig: 2 } }, gain: { dig: 4, stress: 6 }, also: { hint: 'he lives', act: (s) => { if (!marked(s, 'ampend')) mark(s, 'ampend', 6); return ''; } } },
    { label: 'Pay a boatman to take him to Brutus.', mark: ['ampend', 2], say: 'He goes at low water, under a load of empty jars. He has asked for a sword, and you have found him one. "I shall be a soldier, I suppose," he says out of the jars. He says it as if he had just heard that he was to be a mother', gain: { money: -900, dig: 2, stress: 2 } },
    { label: 'Tell him that you cannot.', mark: ['ampend', 3], say: '"No, no," he says. "Quite right. I should have thought." He picks the straw off your floor before he goes. You listen, and he stops at the corner, for some time, as one does when both ways are the same', gain: { stress: 9, dig: -1 } },
    { label: 'Give him some wine, and send for the soldiers.', mark: ['ampend', 5], say: 'He is telling you about the drain when they come. He looks at them, and then at the cup, and puts it down where it will not leave a ring. They pay you next day, at a table, and there is a clerk with a list. You have to spell the name for him', gain: { money: 25_000, dig: -8, pop: -8, stress: 14, by: [['populares', 4], ['optimates', -8]] } },
  ],
});

const LAST = ['', // told in December of 42 BC
  'They have stopped looking. There is a new list, but it is of people who owe tax. Ampudius has come up out of your floor for good, very white, and has gone to see his house. It is a garden now. There is a sundial in the bedroom. "It\'s a nice one," he says.\n\nHe would like to go to his sister at Nola. He has no money. He has nothing at all in the world but his grandfather',
  'A sailor has come about a dead man. There was a second battle at Philippi, he says, and it was the end. He was paid to bring this, by a man who was not expecting to come back; and he puts it on the table. It is a length of washing line, with a ring tied on the end.\n\nThere is a label. It has your name on it, and, underneath, "The drain was in the Street of the Potters. He always wished that somebody would say so." So that leaves the grandfather',
  'You have heard no more of Ampudius. You looked for his name among the heads, on several mornings, and then you left off going that way. Today there is a sale in the street, of things out of dead men\'s houses, and on the end of the table, between a lamp and a box of spoons, is somebody whom you know',
  'Ampudius\'s house has been pulled down, and it is a garden. They had the sale of his things this morning, in the street. There was not much. At the end of the table, between a lamp and a box of spoons, was somebody whom you know',
  'Ampudius\'s house has been pulled down, and it is a garden. They had the sale of his things this morning, in the street, and people looked round when you came. At the end of the table, between a lamp and a box of spoons, was somebody whom you know'];
scene({
  id: 'hg_fin_stone', key: 'finis', n: [7, 7], image: '🗿', title: 'The Aedile', who: (s) => inCity(s) && [1, 2, 3, 4, 5].includes(marked(s, 'ampend')),
  text: (s) => { const e = marked(s, 'ampend'), mine = marked(s, 'amp') === 2;
    return `${LAST[e]}${e <= 2 ? `${mine ? ', who is inside your door, beside the water jar, where he was told to wait seven years ago' : ', whom a dealer on the Sacred Way has, with a price on him'}.` : `${mine ? '; but no, it is only another man\'s grandfather. Yours, or his, is still inside your own door, beside the water jar, where he was told to wait seven years ago' : ': the aedile, in marble, with a mark on his chest where the washing line used to go'}.`}\n\nHe has a short nose and a careful expression. On the base, in small letters, it says what he did. He mended a drain.`; },
  choices: [
    { label: 'Send him to Nola, by cart, with straw round him.', only: (s) => (marked(s, 'ampend') === 1 ? null : 'There is nobody to send him to.'), say: 'Ampudius goes with him, on the outside, with a hand on his foot. At New Year there is a letter. The sister has put him in the porch. People there kiss their fingers to him as they go by, never having heard of the drain, or perhaps because they have', gain: { money: -60, stress: -8, dig: 2 } },
    { label: 'Keep him, and have the name of the street cut under the rest.', say: 'It costs you nine denarii a letter, and the mason thinks that you are of the family. The woman who cooks for you still says good morning. On the feast of the dead somebody has given him a wreath, and nobody in the house will say who', gain: { money: -120, dig: 2, stress: -4 } },
    { label: 'Have him set up where he belongs, by the drain.', need: (s) => (s.player.influence >= 5 ? null : 'You need 5 influence to have it allowed.'), say: 'It takes a letter to an aedile, a real one, who does not know that there is a drain there. It works very well, he finds. He had thought that it was a spring', gain: { inf: -5, pop: 4, dig: 1 } },
    { label: 'Leave him.', say: 'You go home by the garden. They have dug it well. There is a sundial, and it is wrong, by about an hour; they have put it where the house used to keep off the light', gain: { stress: 3 } },
  ],
});

// ————— the two camps —————
chain('castra', 'The Two Camps', 'hg_fin_roots');
scene({
  id: 'hg_fin_roots', key: 'castra', n: [1, 4], image: '🍞', title: 'Bread', who: (s) => withPompey(s) || withCaesar(s),
  text: (s) => (withPompey(s)
    ? 'Dyrrachium, in June. Pompey has the sea, the ships and the corn. Caesar has built a wall round him, on the land side, seventeen miles of it, with fewer men inside his wall than there are on yours. It makes no sense, and nobody can get out.\n\nEvery morning something comes over the top. Today it has landed at your feet. It is a loaf, more or less. They have no corn over there, and they dig up a root, and pound it with milk. Pompey has seen one. He said that he was fighting wild beasts, and that the loaves were not to be shown to the men.\n\nAmpudius has it under his cloak. "I only wanted to look," he says. There is a bite out of it.'
    : 'Dyrrachium, in June. You have walled Pompey in against the sea, with seventeen miles of ditch and bank, and he has the ships and the corn, and you have the wall. There has been no bread for weeks. There is a root here that they call chara. A man of the Ninth has shown you: you dig it, and pound it, and put milk with it if you have milk, and it makes a loaf, of a kind. It tastes like a stable.\n\nThe men have taken to throwing them over the wall, so that Pompey can see that nobody here is going home. They shout that as long as the ground grows roots they will not let him out.\n\n"Is that you?" says somebody on the other side. You know the voice. It lives two doors from you. "It\'s Ampudius. How is your roof?"'),
  choices: [
    { label: 'Have a bite yourself.', only: (s) => (withPompey(s) ? null : 'You have had nothing else for a month.'), say: 'You chew it for a long time, and look at each other. "They like him, don\'t they?" says Ampudius. Neither of you has said anything about winning since May; and you do not say it now', gain: { up: 'martial', stress: 4 } },
    { label: 'Show it to the men, orders or no orders.', only: (s) => (withPompey(s) ? null : 'They are eating the same.'), say: 'It goes from hand to hand right down the line. Nobody laughs. A boy from Capua smells it, and asks whether it is true that they are the same age as his father. You are spoken to about it that evening, by a man with a purple stripe', gain: { dig: -2, pop: 2, stress: 2 } },
    { label: 'Throw them back a real one.', only: (s) => (withPompey(s) ? null : 'You have none.'), say: 'There is a silence over there, and a kind of scuffle. Then a voice says "Thank you", rather stiffly, and some time after it another asks whether you have any cheese', gain: { stress: -6, pop: 1, like: [['caesar', 5, 'You threw my men a loaf at Dyrrachium']] } },
    { label: 'Throw him a loaf, with your love.', only: (s) => (withCaesar(s) ? null : 'You are on the other side of it.'), say: 'You hear it land. "Good gods," says Ampudius. After a while something comes back, over the top, and it is a wheat loaf, a white one, with a thumb-mark in it. There are nine of you in the tent. You cut it with a sword, and there is an argument about the crumbs', gain: { health: 4, stress: -7 } },
    { label: 'Tell him about the roof.', only: (s) => (withCaesar(s) ? null : 'It is your own roof.'), say: 'He is distressed to hear it. He knows a man. You talk for as long as it takes to go dark, about tiles, with your backs to the wall that you built round him; and a good many on both sides have stopped work to listen', gain: { up: 'oratory', stress: -4 } },
    { label: 'Pound roots until you are told to stop.', only: (s) => (withCaesar(s) ? null : 'You have corn.'), say: 'Caesar comes by at night, alone, and picks one up and breaks it. He eats it standing. He does not say that it is good. "How many can you make in a day?" he says; and he writes it down', gain: { dig: 2, stress: 3, like: [['caesar', 8, 'You made bread at Dyrrachium']] } },
  ],
});

const GATE = 0.12;
scene({
  id: 'hg_fin_oath', key: 'castra', n: [2, 4], image: '🗣', title: 'Labienus Swears', who: withPompey, date: [-48, 7],
  text: 'The evening before, in Pompey\'s tent. There are forty senators in it, and it is very hot.\n\nLabienus is speaking. He was Caesar\'s best man for eight years in Gaul, and he came over to you with nothing but his horse, and people are still not sure where to put him. "I know that army!" he says. "I made that army! And that isn\'t it. I was at every fight there was. They\'re dead, those men. They died of fever in the autumn, in Italy; they\'ve gone home. These are boys from over the Po! And the good ones that were left, he lost at Dyrrachium!" He puts his hand up. "I swear that I won\'t come back to this camp unless I\'ve won. Now you!"\n\nPompey swears it. Then it goes round, from one to the next, and nobody hangs back. It will be your turn in a moment. Ampudius, beside you, says very quietly that he has left his other shoes here.',
  choices: [
    { label: 'Swear, in a loud voice, like everyone else.', say: 'It is quite pleasant to do. You all go out into the air much taller than you came in. On the way to your tent you pass a sentry, one of the old ones, who has heard it all through the leather, and he looks at you as people look at a bride', gain: { stress: -3, by: [['optimates', 3]] } },
    { label: 'Ask Labienus how many he has counted.', check: { stat: 'intrigue', dc: 11, say: '"Are you afraid of him?" says Labienus, and everybody laughs, being glad of something to laugh at. You swear with the rest', gain: { dig: -2, stress: 3 } }, say: 'He is a truthful man when he is asked a plain question. "Twenty-two thousand," he says. He stops. "I know most of the centurions," he says in another voice. Pompey is looking at the floor. Afterwards he sends to ask you privately what you would have done, and you say, waited; and he says yes', gain: { dig: 3, up: 'intrigue', stress: 2, like: [['pompey', 6, 'you asked the right question the night before Pharsalus'], ['pompey_m', 6, 'you asked the right question the night before Pharsalus']] } },
    { label: 'Swear, and then go and look out a horse and a good cloak.', say: 'You do it without a light. There is somebody else in the horse lines, on the same business, and you both pretend to be the groom. It turns out later to have been a man who swore twice', gain: { stress: 2, up: 'stewardship', dig: -1 } },
  ],
});
scene({
  id: 'hg_fin_fourth', key: 'castra', n: [2, 4], image: '⚔', title: 'The Fourth Line', who: withCaesar, date: [-48, 7],
  text: 'You were to march this morning. The tents were already down. Then Pompey\'s army came out a little farther from its hill than it had on any other day, and Caesar had the red cloak hung out.\n\nThey have seven thousand horse over there, all on the one wing. You have one thousand. He sat and looked at that for as long as it takes to eat an apple. Then he had a cohort taken out of the back of each legion, very quietly, and set them slantwise behind our few horsemen, where nobody on the other side will see them until it is too late to be sorry. Three thousand men. He wants an officer or two with them who will not lose his head.\n\n"Don\'t throw it! Did you hear? Nobody\'s to throw!" An old centurion is going down the line, showing them. "Up! At the face! They\'re young gentlemen, they\'ve got their faces to think about!"\n\nIn front of the Tenth a man called Crastinus has just come out of the ranks. He had finished his time, and came back. "General," he calls out, "you\'ll thank me today, alive or dead." He says it like a man offering a price.',
  choices: [
    { label: 'Go behind the horsemen, with the fourth line.', die: { p: 0.05, how: 'killed at Pharsalus, in the fourth line' }, say: 'Our horse give, as they were bound to. There is a great deal of dust, and out of it come more horses than you knew there were, with silver on them, and beautiful young men shouting. "Up," says the centurion, and you all stand up. They have never seen foot soldiers run at them. They put their hands in front of their eyes. In the time it takes to say so there are no horsemen there, and you are looking at the bare side of Pompey\'s army', gain: { dig: 6, up: 'martial', like: [['caesar', 9, 'you stood in the fourth line at Pharsalus']] } },
    { label: 'Follow Crastinus.', die: { p: 0.1, how: 'killed at Pharsalus, beside Crastinus' }, say: 'A hundred and twenty go with him, volunteers, and you. Pompey\'s men have been told to stand still and wait, and it is a strange thing to run at people who are standing still. Half way, with no order given, the whole line stops, and gets its breath, and goes on. Crastinus is the first in. You find him afterwards, with a sword through the mouth. Caesar has him buried by himself, and has the grave made high', gain: { dig: 7, health: -10, clients: 2, like: [['caesar', 7, 'you went in with Crastinus']] } },
    { label: 'Stay by Caesar, and carry his orders.', check: { stat: 'martial', dc: 10, say: 'You take the wrong order to the right legion. They have the sense not to obey it', gain: { stress: 5 } }, say: 'It is mostly riding. The last is to the third line, who have not yet been used: they are to go in now. You see their faces when you tell them. They have been standing there for two hours in the sun, listening to it. It is finished before noon', gain: { dig: 3, inf: 3, like: [['caesar', 5, 'you rode for me at Pharsalus']] } },
  ],
});
scene({
  id: 'hg_fin_field', key: 'castra', n: [3, 4], image: '⚔', title: 'Pharsalus', who: withPompey, date: [-48, 7],
  text: () => 'For a week they have been quarrelling in Pompey\'s tent about who is to be chief priest when Caesar is dead. Three of them want it. Others have written home to hire houses near the Forum, to be handy for the elections. Ampudius has asked for one with a drain. This morning the tents were laid with fresh turf, and the silver was put out for dinner, and there was ivy.\n\nPompey has twice as many men, and seven thousand horse. They are young men of good family, on beautiful animals. Caesar has told his people not to throw, but to push the spear up at the face; and it turns out that the young men are very fond of their faces. They went by you a little before noon, all seven thousand, the wrong way.\n\nPompey has watched them go. He has ridden back to his tent, without a word to anybody, and sat down in it. Now the line in front of you has begun to come apart, a man at a time, like an old basket.',
  choices: [
    { label: 'Sit down where you are, with your hands out.', mark: ['finlife', 1], say: 'It is Caesar\'s order that citizens are to be let live, and it is shouted down the field ahead of him. Ampudius sits down next to you, with one hand up, like a man bidding at a sale. In the evening you are taken in. He has a box of Pompey\'s letters before him, every one that any of you ever wrote; and he is burning them, one by one, and he has not opened them. You can see what it costs him. "Go home," he says', gain: { dig: -15, stress: 5, like: [['caesar', 10, 'You took your life from me at Pharsalus, and thanked me for it']] }, also: { hint: 'he lets you go home', act: (s) => goHome(s, 1) } },
    { label: 'Hold the gate of the camp while the others get away.', mark: ['finlife', 4], die: { p: GATE, how: 'at the gate of Pompey\'s camp, on the day of Pharsalus' }, say: 'There are some Thracians there, and the guard, and you, and it lasts until the sun has gone round to the back. By then everybody has got away who was going to. They take you with a broken sword and a sunburnt nose. Caesar asks who that was at the gate. He looks at you as a man looks at a horse that has been sold to somebody else. "Go home," he says', gain: { dig: 5, by: [['optimates', 10]], health: -12, like: [['caesar', 6, 'You held the gate at Pharsalus']] }, also: { hint: 'he lets you go home', act: (s) => goHome(s, 1) } },
    { label: 'Get to the sea, and go on to Africa with Cato.', say: 'It takes three nights. Ampudius comes with you as far as the harbour. He looks at the boat, and it is a small one. "No," he says, "I think that I\'ve finished," and he gives you what is left of the fish sauce. Half the Senate that is left is at Utica, and Cato has shut the gates and begun to count the corn', gain: { by: [['optimates', 8]], dig: 4, stress: 6, like: [['caesar', -15, 'You went on to Africa against me']] }, also: { hint: 'you live at Utica until the war there is decided, in the spring of 46 BC', act: (s) => { mark(s, 'africa', 1); settleExile(s, 'town:Utica'); setExileTerm(s, -45); return ''; } } },
    { label: 'Take off your good cloak, and walk home.', check: { stat: 'intrigue', dc: 12, say: (s) => { mark(s, 'finlife', 1); return 'You get nine miles. The patrol that stops you is Gauls, and they are sorry about it. Caesar says "Go home" to you, as he has to four hundred others, and does not look up'; }, gain: { dig: -15, stress: 6 } }, say: 'You are a dealer in mules, as far as anybody asks you; and by the time you get to Brundisium you have sold two. Nobody has forgiven you. It is just that nobody knows that there is anything to forgive', gain: { dig: -5, up: 'intrigue', stress: 4 }, also: { hint: 'you are home, and unpardoned', act: (s) => { mark(s, 'finlife', 3); return ''; } }, then: (s) => { goHome(s, marked(s, 'finlife') === 1 ? 1 : 4); return undefined; } },
  ],
});

scene({
  id: 'hg_fin_dinner', key: 'castra', n: [3, 4], image: '🍷', title: 'Dinner for Somebody Else', who: withCaesar, date: [-48, 7],
  text: () => 'You have won. It was over by noon, and there were half as many of you. You have come over Pompey\'s rampart with the rest, into the first shade that you have been in since dawn; and the tables are laid.\n\nThere is silver on them. The floors have been spread with fresh turf, and somebody has hung ivy over the door. The bread is white. They had asked each other to dinner, for afterwards. You have been living on roots since the spring, and you stand there with nineteen other men, dripping on the turf, and nobody likes to be the first to sit down.\n\nCaesar has been out on the field, looking at the dead. "They would have it so," he said. He has told all of you that each man may save one man of the other side, whichever he likes. They have them in a row, by the horse lines. The fourth is Ampudius. He has a napkin on.',
  choices: [
    { label: 'Ask for Ampudius.', say: '"That one?" says the centurion. "What is he?" You say that he is a neighbour. It goes down on the tablet: one neighbour. Ampudius cannot speak at first. Then he asks whether anybody is using the table', gain: { stress: -6, dig: 2, by: [['optimates', 3]] }, also: { hint: 'he is let go', act: (s) => { mark(s, 'ampsaved', 1); return ''; } } },
    { label: 'Ask for the banker next to him.', say: 'He is a man with a very good ring, and he gives you the ring, and later on some other things. He writes to you every New Year. Ampudius looks at the ground. They let him go in the end, with all the others; it took a day and a night, and he had thought that he was to be killed for the whole of it', gain: { money: 2500, dig: -2, stress: 3 }, also: { hint: 'Ampudius waits his turn', act: (s) => { mark(s, 'ampsaved', 2); return ''; } } },
    { label: 'Sit down, and eat it while it is hot.', say: 'There is a pike, and it has been boned. You all eat without talking, as men do at a sacrifice. Partway through you begin to think about the man who boned it. When you come out the row has gone: he has let every one of them off', gain: { health: 6, stress: -5, dig: -1 }, also: { hint: 'Caesar sees to the prisoners', act: (s) => { mark(s, 'ampsaved', 3); return ''; } } },
  ],
});

scene({
  id: 'hg_fin_utica', key: 'castra', n: [4, 4], image: '📖', title: 'The Wind at Utica', who: atUtica,
  text: () => 'There was a battle at Thapsus, and it was no better than the last one. Caesar will be at Utica tomorrow. Cato has spent the day at the harbour, putting everybody on ships, and asking each man whether he had enough money for the journey.\n\nHe gave a dinner. He talked at it about whether only a good man is free, so loudly that everybody understood, and nobody finished the fish. Then he went to bed with a book. It is the one in which Socrates dies. He has read it through once, and is reading it again, by lamplight. You are outside the door with his son and some others, and you can hear the pages.\n\nHe has called out twice. The first time he wanted to know who had taken his sword from over the bed. The second time he only wanted to know whether the wind was good for the ships.',
  choices: [
    { label: 'Tell him that the wind has gone round, and that some of them are coming back.', say: 'It is true. He groans, for the first time today; he is sorry for them, in the dark, with that sea. He sends you down to see whether anybody needs anything. When you come up again the birds have started. "That will be all," he says, through the door, quite kindly', gain: { dig: 3, stress: 8 } },
    { label: 'Go in, and ask him to live.', say: 'He hears you to the end. He has his finger in the book. "Have you got an argument?" he says. "I should be glad of one." You say that you have not, that you only wish he would. He thinks that over, as if it might be one after all. Then he asks you to send in the sword', gain: { up: 'learning', dig: 2, stress: 9 } },
    { label: 'Say that it is a fair wind, and sit down again.', say: 'It is not, but there is nothing that he can do about it. A small boy brings the sword. You hear him try the point. "Now I am my own man," says Cato; and he goes back to the page. Some time before it is light there is a noise as if somebody had knocked over a table', gain: { stress: 7, by: [['optimates', 4]] } },
  ].map((o): Choice => ({ ...(o as Choice), mark: ['finlife', 2], also: { hint: 'the town asks Caesar\'s pardon, and he gives it: you go home', act: (s) => { caesar(s, 10, 'You asked my pardon at Utica'); return goHome(s, 1); } } })),
});

// ————— Philippi —————
chain('philippi', 'Philippi', 'hg_fin_phil1');
scene({
  id: 'hg_fin_phil1', key: 'philippi', n: [1, 2], image: '⛺', title: 'The First Day', who: withBrutus,
  text: () => 'It has begun by mistake. Brutus was having the word passed along, on tablets, and the men on your wing did not wait to read it. They ran at Caesar\'s lines, and over them, and into the camp; and there was his litter, and they put forty spears through it. It was empty. The boy is ill, it turns out. His doctor had a dream, and he had gone to sit in a marsh.\n\nSo you have won. You are standing in the young Caesar\'s own tent, and there are men going by with lamps and saucepans.\n\nBut there is a great deal of dust over on the left, where Cassius is. It is his birthday. He has bad eyes, and is up on a hill, trying to make out who those horsemen are. They are Brutus\'s. They are riding to tell him the news, and they are cheering; and from up there it looks very like something else.',
  choices: [
    { label: 'Ride to Cassius, as fast as you can go.', risk: { p: 0.3, what: 'you ride into Antony\'s men', say: 'They come out of the dust on both sides. You leave them your cloak and some of your ear. When you do get to the hill they have already covered him up', gain: { health: -20, dig: 4, stress: 6 } }, say: 'You are in time to meet the man with the wreath, who had come to tell him, and is walking up and down with it in his hands. Cassius saw him surrounded, and thought that he was taken. They were embracing him. He had his freedman do it, in a tent, with his face covered. It cannot have been the time that it takes to put on a shoe', gain: { dig: 4, stress: 7 } },
    { label: 'Get the men out of the saucepans, and back into line.', check: { stat: 'martial', dc: 12, say: 'A man offers you a lamp. He is not insolent about it. He thinks that that is what you have come for', gain: { stress: 5 } }, say: 'It takes until dark, and you have to begin by kicking a goat out of the headquarters. But when Brutus asks how many he still has, you can tell him, which nobody else can', gain: { dig: 5, up: 'martial', stress: 3 } },
    { label: 'Look through the boy\'s boxes.', say: 'There is some silver, and you take it. There are nine tunics, all thick. There is also a list, in a small neat hand, of what he means to say to Antony at dinner, with a joke in it, and in the margin the place to stop for the laugh', gain: { money: 1800, dig: -1, up: 'intrigue' } },
  ],
});
/** The neighbour is in the ranks at Philippi, whether he was sent there or found his own way. */
const known = (s: GameState): boolean => marked(s, 'amp') > 0;
scene({
  id: 'hg_fin_phil2', key: 'philippi', n: [2, 2], image: '🗡', title: 'The Second Day', who: withBrutus, date: [-42, 9],
  text: (s) => `For three weeks it rained. The ground was so wet that you slept on hurdles, and the water froze in the tents. Then this afternoon, late, Brutus let them fight, and by dark it was over.\n\nYou are going along the line of the rampart with a lantern. ${known(s) ? 'You are looking for Titus Ampudius. He turned up here in the summer, with a sword that did not belong to him, and asked whether he could be put near somebody he knew' : 'You are looking for a man called Titus Ampudius. He had the place next to yours in the tent; he was an old man for it, with a bad chest, and he told you a great deal about his grandfather, who was an aedile'}. You find him by the washing line. He had tied the sword to his wrist with it, so as not to forget it. He is lying on his side with one hand under his cheek.\n\nAcross the field somebody is shouting that he is Brutus. He is not. He is a friend of his, called Lucilius, and he wants to be taken instead.`,
  choices: [
    { label: 'Bury him, before you do anything else.', risk: { p: 0.25, what: 'they find you at it', say: 'Four horsemen come and look down at you. "Friend of yours?" says one, and gets off, and holds the lantern. Then they take your purse, and your boots', gain: { money: -1500, health: -6 } }, say: 'The ground is so soft that it can be done with a helmet. You put in the end of the washing line with him. You try to think of something to say, and what you say is that he mended a drain. It was the other one, of course. He would not have minded', gain: { dig: 3, stress: 4 } },
    { label: 'Shout that you are Brutus, too.', risk: { p: 0.35, what: 'they hurt you', say: 'They do believe you, for as long as it takes to hit you with something. "How many of them are there?" says a voice', gain: { health: -22, dig: 5 } }, say: 'It holds up eleven horsemen for the time it takes to find a light. They are very angry; and then one of them begins to laugh. They have three by now, counting the one with red hair', gain: { dig: 6, by: [['optimates', 6]], stress: 3 } },
    { label: 'Take the sword, and get away up the hill.', say: 'You have to cut the line. There are a good many going up the hill, and nobody asks anybody anything. Every one of you looks back at the same place, as if there were a step there', gain: { stress: 6 } },
  ],
});

// ————— the war by post —————
chain('longe', 'The War, by Post', 'hg_fin_letters');
scene({
  id: 'hg_fin_letters', key: 'longe', n: [1, 3], image: '✉', title: 'Two Letters by the Same Boat', who: posted,
  text: () => 'Two letters have come by the same boat. One is from Pompey\'s people, of Quintilis, and it says that Caesar has been beaten at Dyrrachium and is running for his life. The other is from Caesar\'s, of Sextilis. It says that Pompey is beaten too, at Pharsalus, and that nobody knows where he is.\n\nThe town read the first one first. It has voted Pompey a statue. The mason has been at it for nine days, and is a quick worker, and he has come to ask you what he is to do, because he has got as far as the neck.\n\n"It\'s a good toga," he says. "It would do for anybody."',
  choices: [
    { label: 'Tell him to leave the head off until the spring.', say: 'It stands in the square all winter like that, with one arm out. People get used to it. In March there is a petition to keep it as it is', gain: { up: 'stewardship', stress: -3 } },
    { label: 'Tell him that the town voted for Pompey, and Pompey it is.', say: 'He gives him a kind look, and rather more hair than he had. It is there for years. Every man who comes from Rome sees it and says nothing, and then asks you to dinner', gain: { dig: 3, by: [['optimates', 5], ['populares', -2]], stress: 2 } },
    { label: 'Have him do Caesar.', say: 'Nobody has seen Caesar. He does him from a coin of somebody else, with a wreath to cover the top. The council thanks you for your foresight. The mason keeps the other neck, in his yard, in case', gain: { inf: 3, by: [['populares', 4], ['optimates', -3]], like: [['caesar', 5, 'You had my statue up before anybody asked']] } },
  ],
});
scene({
  id: 'hg_fin_coin', key: 'longe', n: [2, 3], image: '🪙', title: 'A Dead Man\'s Face', who: posted,
  text: (s) => `The pay has come, and it is new money. It has Caesar on it. There has never been a living man on a Roman coin before, and there is not one now: the chest left Rome in February, and the news left in March, and the news went faster.\n\n${s.player.soldier ? 'The clerk puts yours on the table. Nobody picks it up.' : 'The clerk has asked you to come down. The first man in the line has his on the palm of his hand, and will not close it.'} "He's dead," says the man behind. "Is it still good?" Caesar has a thin neck, on the coin, and a wreath, and looks past the lot of you at something on the wall. Under him it says that he is dictator for ever.`,
  choices: [
    { label: 'Bite it, and say that it is good.', say: 'You bite him on the ear. There is a laugh, and after that the line moves. In the evening you see that every man in the tavern is paying with that one, and keeping the old ones back', gain: { stress: -3, regard: 3, pop: 1 } },
    { label: 'Have them say a prayer for him first.', say: 'You had meant one short one. A man at the back begins to cry, a big man, a farrier, and then they are all at it. It takes most of the morning. He never came here. But he had been going to raise the pay', gain: { by: [['populares', 4]], bond: 4, stress: 2 } },
    { label: 'Have the weight tried, in front of everybody.', say: 'They are full weight, every one. It is oddly comforting. "Well, he was honest about that," says the clerk, who has never been known to go so far', gain: { up: 'stewardship', dig: 1 } },
  ],
});
scene({
  id: 'hg_fin_draft', key: 'longe', n: [3, 3], image: '🪖', title: 'One of Each', who: posted,
  text: () => 'There has been a battle at Philippi, and it is over, and the armies have been added together. A draft of old soldiers has come through on the road, going to somebody\'s legion. Two of them have been given your fire to sit at.\n\nOne was with Brutus and the other with Antony. They have worked it out, on the way, and it seems that on the second day they were opposite each other. Each of them remembers killing the other one. "He had his mouth open," says the first. "It was you," says the second. "You had no helmet on." They have gone over it a great many times, and it does not get any clearer, and they share a blanket.\n\nThey want you to say which of them it was.',
  choices: [
    { label: 'Say that it was plainly both.', say: 'They look at you with great respect. It explains, says the second one, why he has not felt well since', gain: { up: 'oratory', stress: -5 } },
    { label: 'Ask them what they were fighting for.', say: 'The one from Brutus says liberty, and that they were each promised two thousand denarii. The one from Antony says Caesar, and that it was five. They do the sum. It comes to a very long silence, and neither of them has had it yet', gain: { up: 'learning', stress: 2 } },
    { label: 'Give them your wine, and listen to it again.', say: 'They are gone before it is light, to the wrong place, as you find out later. They have left the jar by the door. It has been washed', gain: { money: -8, stress: -4, regard: 1 } },
  ],
});

// ————— Caesar beaten —————
chain('salva', 'The War That Caesar Lost', 'hg_sal_men');
scene({
  id: 'hg_sal_dinner', key: 'castra', n: [3, 4], image: '🍷', title: 'Pharsalus', who: withPompey, date: [-48, 7],
  text: () => 'This morning the tents were laid with fresh turf, and the silver was put out for dinner, and there was ivy. You all thought it a bad idea. Labienus said that it was asking for it. And then you won.\n\nIt was the horse that did it, seven thousand young men of good family. They were told to go for the backs, and they went. By noon there was nobody in front of you. Caesar was with the Tenth at the end of it, on foot, and would not be taken. They have brought him in, and Pompey has gone to look, and has been in there for a long time. They were married to each other\'s families once. He had a daughter whom they both loved.\n\nSo the dinner is there, and it is hot, and it is for you. Nobody knows quite how to begin. Ampudius has put on his napkin.',
  choices: [
    { label: 'Drink to the Republic.', say: 'They all stand up. It is a good toast, and it is some time before anybody can think of a second one. Outside they have lit the fires; and the men are singing, but it is one of Caesar\'s songs. It is the only one that everybody knows', gain: { dig: 4, by: [['optimates', 6]], stress: -4 } },
    { label: 'Take the bread out to the prisoners.', say: 'It is white. They turn it over, to see what is underneath. A man of the Ninth asks you whether it is true about Caesar, and you say that it is; and he goes on eating, because he has not stopped, and it runs down his face into the bread', gain: { pop: 4, stress: 2, by: [['populares', 3]] } },
    { label: 'Ask what happens now.', say: 'There is a general laugh. Then they begin on who is to be chief priest. By the pears two of them are not speaking. "I only want my house," says Ampudius to you. "Do you think that they will let us simply have our houses?"', gain: { up: 'intrigue', stress: 1 } },
  ].map((o): Choice => ({ ...(o as Choice), also: { hint: 'the war is over, and you go home', act: (s) => goHome(s, 3) } })),
});
scene({
  id: 'hg_sal_men', key: 'salva', n: [1, 3], image: '🪖', title: 'What to Do with the Tenth', who: (s) => inCity(s) && caesarLost(s),
  text: () => 'They have sent Caesar\'s soldiers home, and it turns out that they have none. Some of them have been with him for eleven years, and he had promised them all farms. He is dead, and nobody can find the list.\n\nSo they have come to Rome to ask. They are not allowed in with weapons, and have piled them very neatly outside the Capena Gate, with a man to mind them. There are about two thousand. They stand in the Forum in rows, because they do not know how to stand otherwise, and it is making the Senate nervous.\n\nThe one at the end is called Vettius. "We don\'t want trouble, sir," he says. "Only we should like to know who we belong to."',
  choices: [
    { label: 'Speak for their farms.', check: { stat: 'oratory', dc: 13, say: 'They hear you out, up to the word "land". After that it is just noise. A former consul asks how many farms you have yourself, and whether you were thinking of those', gain: { by: [['optimates', -5]], pop: 2, stress: 4 } }, say: 'There is bad land in Samnium that nobody has wanted since Sulla. They may have that. Vettius sends you a cheese from it the next autumn. It is a very bad cheese, and he has walked four days with it', gain: { pop: 5, by: [['populares', 7], ['optimates', -4]], dig: 3 } },
    { label: 'Take Vettius on, to keep your door.', say: 'He salutes everybody who comes to it, and it does your callers a great deal of good. At night he goes round the house and tries the shutters, twice; and he says good night to them, by number', gain: { money: -100, clients: 1, stress: -3 } },
    { label: 'Tell them that they marched on Rome, and can march home.', say: '"Yes, sir," he says. "Which way is that?" They go in the end, in step, by the gate that they came in at. People come out of the shops when the last of them has gone by. In the years after, whenever a farmer is found robbed on the road, it is said that the men had kept their distance and dressed by the right', gain: { by: [['optimates', 6], ['populares', -4]], stress: 3 } },
  ],
});
/** A man whom Pompey asks to dinner, and who has a table of his own to ask Philippus to. */
const received = (s: GameState): boolean => inCity(s) && (!!player(s).senator || houseKind(s) === 'atrium');
const pompeyLives = (s: GameState): boolean => ['pompey', 'pompey_m'].some((k) => isFree(s, k));
scene({
  id: 'hg_sal_pompey', key: 'salva', n: [2, 3], image: '🚪', title: 'Pompey at the Gate', who: (s) => received(s) && caesarLost(s) && pompeyLives(s),
  text: () => 'Pompey has come home with the whole of the East behind him, and stopped outside the wall. A general loses his command when he comes in through the gate. So he is living in his house on the hill, a hundred paces outside it, and all Rome goes out in the evening to look at the lamps.\n\nHe did this once before, fifteen years ago. Everybody thought that he would march in, and he sent the army home, and walked. He was thanked for it by having all his bills thrown out. He has not forgotten that. He has mentioned it to several people.\n\nHe has asked some of you to dinner; and over the fruit he puts it to the table, looking at nobody. What would you say, he wants to know, that a man in his position ought to do?',
  choices: [
    { label: 'Tell him to send them home, and walk in.', check: { stat: 'oratory', dc: 11, say: '"That is what I thought that you would say," says Pompey. He is rather cold for the rest of the evening. He does it a week later, and thanks the wrong man for the advice', gain: { dig: 2, stress: 2 } }, say: 'He goes red. He is a vain man, and a shy one. In the morning they are paraded, and paid, and told that they can go; and he walks in by the gate in a plain toga with four friends, and gets something in his shoe. You are one of the four. It is still the best thing that anybody did in all that time', gain: { dig: 7, by: [['optimates', 7]], pop: 3, stress: -4 } },
    { label: 'Tell him that the Senate would be glad to be told.', say: 'He nods, slowly. He would never ask for it, he says. But if it were offered. He does send them home; but he is a long time about it, and he keeps the two legions that he likes, for the look of the thing. The Senate is very glad. It says so four times', gain: { inf: 5, by: [['optimates', -3], ['populares', 2]] } },
    { label: 'Ask him what he would like to do.', say: 'Nobody has asked him that for thirty years. He thinks. He has a garden at Alba, he says at last, and has never seen the figs. He sends the army home that week, and people look for the reason, and find several, all of them clever', gain: { stress: -5, dig: 3 } },
  ],
});
scene({
  id: 'hg_sal_boy', key: 'salva', n: [3, 3], image: '👦', title: 'The Great-nephew', who: (s) => received(s) && caesarLost(s),
  text: () => 'There is a boy whom nobody knows what to do with. He is fifteen. His grandmother was Caesar\'s sister, and he spoke at her funeral when he was eleven, and Caesar noticed him. It had been going to be a great thing for him. Now his mother has him at Velitrae, and does not let him write to anyone.\n\nHis stepfather, Philippus, has brought him to dinner. He is small, and has a cough. His eyebrows meet, and he is wearing, so far as you can count, four tunics. He eats nothing but bread and some grapes. Philippus says that he is good at sums.\n\nWhen the others have gone out to see your fish he stays behind. "May I ask you something, sir?" he says. "What did he do wrong?" He has got out a tablet, to write it down.',
  choices: [
    { label: 'Tell him: he forgave people.', say: 'He writes it. He looks at it with his head on one side, and then he smooths it out again with the other end, quite thoroughly. "Thank you," he says. "I should not have thought of that." He will be a banker, in the end, at Velitrae; and nobody there will ever be late with him twice', gain: { up: 'intrigue', stress: 2 } },
    { label: 'Tell him: he would not wait.', say: '"How long ought one to wait?" says the boy. You say that it depends for what. He nods. He makes haste slowly, he tells you; it is a thing that he says. He becomes an aedile, twenty years on, and the best that anybody can remember, and he finishes every single drain', gain: { dig: 2, stress: -2 } },
    { label: 'Take him out to see the fish.', say: 'He does not care for the fish. But he works out how much they must cost you, standing there, to the denarius, with the salt. He asks whether he might come again. He does come, for years, always in the four tunics; and he does your accounts, and beats you at dice, and pays you back what he has won', gain: { stress: -5, money: 300, clients: 1 } },
  ],
});

// ————— the days —————
const inRome = inCity;
const war = (s: GameState): boolean => rails(s) && s.era === 'civil_war' && s.people[s.sflags.cwRebel ?? '']?.hist === 'caesar';
day({ id: 'fin_appia', at: [-49, 1], ready: war, scenes: (s) => (inRome(s) ? ['hg_fin_appia'] : []),
  news: () => 'News from Rome: Pompey has given up the city without a blow, and the consuls and most of the Senate have gone after him down the Appian Way, to take ship for Greece. Caesar comes on through Italy, and the towns open their gates to him.' });
day({ id: 'fin_door', at: [-49, 3], ready: war, scenes: (s) => (inRome(s) ? ['hg_fin_door'] : []),
  news: () => 'News from Rome: Caesar has broken open the treasury in the temple of Saturn, over a tribune who stood in front of the door, and has gone to Spain with the money.' });
day({ id: 'fin_roots', at: [-48, 5], ready: war, scenes: (s) => (withPompey(s) || withCaesar(s) ? ['hg_fin_roots'] : []),
  news: () => 'News from Epirus: Caesar has shut Pompey in against the sea at Dyrrachium with a wall seventeen miles long. It is Pompey who has the corn. Caesar\'s men are living on roots.' });
const decided = (s: GameState): boolean => s.era !== 'civil_war' && (caesarLost(s) || (rails(s) && heldThrone(s, 'caesar')));
day({ id: 'fin_field', at: [-48, 7], late: 5, ready: decided,
  scenes: (s) => (withPompey(s) ? ['hg_fin_oath', caesarLost(s) ? 'hg_sal_dinner' : 'hg_fin_field'] : withCaesar(s) && !caesarLost(s) ? ['hg_fin_fourth', 'hg_fin_dinner'] : []),
  before: (s) => s.pending.find((e) => e.eventId === 'npc_princeps' || e.eventId === 'republic_saved')?.eventId,
  news: (s) => (caesarLost(s) ? 'News from Thessaly: Pompey has beaten Caesar on the plain of Pharsalus. The horse got round behind him, and it was over by noon. What is left of his legions has laid down its arms.'
    : 'News from Thessaly: on the ninth of the month Caesar beat Pompey on the plain of Pharsalus, with half his numbers. Pompey has fled to the sea with a few friends. In his camp they found the tables laid for dinner. Caesar has given orders that every citizen who asks for his life is to have it.'),
  after: (s, seen) => {
    if (!seen) {
      // the battle is told before what came of it
      const end = s.log.findIndex((l) => l.year === s.year && l.month === s.month && /master of Rome|is crushed/.test(l.text)), news = s.log[s.log.length - 1];
      if (end >= 0 && end < s.log.length - 1 && news.text.startsWith('News from Thessaly')) { s.log.pop(); s.log.splice(end, 0, news); }
      return;
    }
    const mine = ['hg_sal_dinner', 'hg_fin_field', 'hg_fin_dinner'].find((id) => s.pending.some((e) => e.eventId === id))!;
    holdOutcome(s, [s.year, s.month], mine, /master of Rome|is crushed|executed after defeat|would not be taken|nobody was elected in Caesar's camp|flight from Pharsalus/);
    if (mine === 'hg_fin_dinner') goHome(s, 2);
    // what Caesar does with a man of Pompey's is told on the field: the scene of a man who waited in Rome to hear it is not his
    if (mine === 'hg_fin_field') s.pending = s.pending.filter((e) => e.eventId !== 'npc_princeps');
  } });
day({ id: 'fin_letters', at: [-48, 8], ready: (s) => decided(s) && !caesarLost(s), scenes: (s) => (posted(s) ? ['hg_fin_letters'] : []) });
day({ id: 'fin_utica', at: [-46, 3], ready: his, scenes: (s) => (atUtica(s) ? ['hg_fin_utica'] : []),
  news: () => 'News from Africa: Caesar has beaten Scipio and King Juba at Thapsus, and his men would not be held back from the killing. At Utica Cato saw everybody else on to the ships, dined, read a book, and fell on his sword. Caesar says that he grudges him his death, since Cato grudged him the pardon.' });
day({ id: 'fin_triumphs', at: [-46, 8], ready: his, scenes: (s) => (inRome(s) ? ['hg_fin_triumphs'] : []),
  news: () => 'News from Rome: Caesar has held four triumphs in one month, for Gaul, Egypt, Pontus and Africa, with forty elephants, and has given every citizen a hundred denarii. When the picture of Cato was carried by, the people groaned.' });
const fell = (s: GameState): boolean => s.pending.some((e) => e.eventId === 'id_ides') || (s.sflags.triumviri !== undefined && thereOnIdes(s));
day({ id: 'fin_hall', at: [-44, 2], ready: rails, scenes: (s) => (inRome(s) && fell(s) ? ['hg_fin_hall'] : []) });
day({ id: 'fin_pyre', at: [-44, 3], ready: triumviriRule, scenes: (s) => (inRome(s) && !struckOnIdes(s) ? ['hg_fin_pyre'] : []),
  before: (s) => s.pending.find((e) => e.eventId === 'id_heirs' || e.eventId === 'id_flight')?.eventId });
day({ id: 'fin_coin', at: [-44, 4], ready: triumviriRule, scenes: (s) => (posted(s) ? ['hg_fin_coin'] : []) });
day({ id: 'fin_name', at: [-42, 1], ready: triumviriRule, scenes: (s) => (inRome(s) || posted(s) ? ['hg_fin_name'] : []) });
day({ id: 'fin_phil1', at: [-42, 9], ready: triumviriRule, scenes: (s) => (withBrutus(s) ? ['hg_fin_phil1'] : []) });
day({ id: 'fin_phil2', at: [-42, 10], ready: (s) => s.flags.trv_philippi !== undefined, scenes: (s) => (withBrutus(s) && [0, 2, 3].includes(marked(s, 'ampend')) ? ['hg_fin_phil2'] : []), before: () => 'id_philippi',
  // the end of the day is told when it has been fought: the line, and the news of Brutus' death (R601)
  after: (s, seen) => { if (seen) for (const m of [[-42, 9], [-42, 10]] as [number, number][]) holdOutcome(s, m, 'hg_fin_phil2', /fought Brutus and Cassius twice at Philippi|second battle at Philippi/); } });
day({ id: 'fin_end', at: [-42, 11], ready: (s) => s.flags.trv_philippi !== undefined, scenes: (s) => (posted(s) ? ['hg_fin_draft'] : inRome(s) && marked(s, 'ampend') && marked(s, 'ampend') < 6 ? ['hg_fin_stone'] : []) });
// the Republic without him
day({ id: 'sal_men', at: [-48, 10], late: 6, ready: caesarLost, scenes: (s) => (inRome(s) ? ['hg_sal_men'] : []),
  news: () => 'News from Rome: Caesar\'s old soldiers have come to the Forum to ask for the farms that he promised them. They have been given some bad land in Samnium, and thanked.' });
day({ id: 'sal_pompey', at: [-47, 2], late: 6, ready: (s) => caesarLost(s) && pompeyLives(s), scenes: (s) => (received(s) ? ['hg_sal_pompey'] : []),
  news: () => 'News from Rome: Pompey stopped outside the gate for nine days with his army behind him, while the city held its breath. Then he paid them off, and walked in.' });
day({ id: 'sal_boy', at: [-47, 8], late: 6, ready: (s) => caesarLost(s) && (!figure(s, 'octavian') || isFree(s, 'octavian')), scenes: (s) => (received(s) ? ['hg_sal_boy'] : []),
  news: () => 'Caesar left a great-nephew, a boy called Octavius. His mother keeps him at Velitrae, out of the way, and he is said to be good at sums.' });
