// Rome under Tiberius (R563), AD 20 to 37, where the player stands: the start of AD 19 (data/scenarios.ts 'tiberius').
// Eight scenes for the grown man in the city and one that comes of them. What he says at the first two, what he does with
// a book and whether he crosses a street are kept (hinge marks), and in 32 an informer has them all on a tablet.
// A boy in Rome and a man abroad have the four great days in dayTold.ts; the rest reach them as news.
// Sources:
// - The ashes: Tacitus, Annals 3.1-6. The Guard carried them from Brundisium with the rods reversed; the consuls, the Senate
//   and the people were on the road; torches on the Field of Mars the day they went into Augustus' tomb; no bier, no masks;
//   Tiberius and his mother did not appear. The month is not given: the consuls of 20 had begun their year, so February here.
// - Piso: Annals 3.10-18. The crowd before the Senate house, his statues dragged to the Gemonian Steps and put back by Caesar's
//   order, the litter and the tribune of the Guard, the sword on the floor. Before Drusus' ovation of 28 May.
// - The bronze: the Senate's decree on Cn. Piso the father, dated 10 December 20, to be set up in bronze in the chief city of
//   every province and in the winter quarters of the legions (the copies found in Baetica). Plancina is let off "at the
//   request of Julia Augusta", as in Annals 3.15 and 3.17.
// - Drusus: died 14 September 23; Annals 4.8-9: the images of Aeneas, the Alban kings, Romulus, Attus Clausus and the Claudii in
//   long file; Seneca, To Marcia 15.3: Tiberius dry-eyed at the bier, and Sejanus beside him learning what he could bear.
// - Cremutius Cordus: Annals 4.34-35; Seneca, To Marcia 1 and 22 (the food thrown from the window, the daughter); Dio 57.24.
//   The year is 25; the sources give no month, and the aediles come in March here.
// - Sabinus: Annals 4.68-70 (Latinius Latiaris, Porcius Cato, Petilius Rufus and Marcus Opsius, the space under the roof,
//   the letter read on 1 January 28); the dog: Pliny, Natural History 8.145; Dio 58.1.
// - The letter: Dio 58.9-11; Suetonius, Tiberius 65; Juvenal 10.56-77. Senators' sons were let in to listen: Suetonius, Augustus 38.
//   The rest of it is engine/seianus.ts.
// - The informers: Annals 6.5-9 (Terentius; Caesar's letter that talk at table should not be made a crime).
// - The books under Gaius: Suetonius, Caligula 16; Seneca, To Marcia 1.3.
import type { GameState } from './types';
import { EVENTS, type EventOption } from './events';
import { onThrone } from './timeline';
import { chain, day, inCity, scene } from './hingeDays';
import { marked } from './hingeMarks';
import { holdOutcome } from './sceneDate';
import { exilePlayer, sentenceWords } from './courts';
import { tellDay } from './dayTell';
import * as fx from './effects';
import { log, player } from './util';
import { rand } from './rng';

const here = (s: GameState): boolean => s.sflags.scenario === 'tiberius';
const tib = (s: GameState): boolean => here(s) && onThrone(s, 'tiberius_c');
const sees = (s: GameState): boolean => tib(s) && inCity(s);
/** He may hear the Senate from inside: a senator, a senator's son, or a man born to a house that has had its magistrates. */
export const inTheHouse = (s: GameState): boolean => {
  const pc = player(s), f = pc.fatherId ? s.people[pc.fatherId] : undefined;
  return !!pc.senator || ['heir', 'patrician', 'nobilis'].includes(s.sflags.background) || !!f && (f.senator || f.offices.some((o) => o.office !== 'military_tribune'));
};
const friend = (s: GameState): boolean => !!s.flags.sejFriend;
// —— the marks ——
const ASHES = { law: 1, orders: 2, torch: 3 }, PISO = { rope: 1, stood: 2, soldiers: 3, home: 4 }, BOOK = { gave: 1, hid: 2, learned: 3, bees: 4 }, LADDER = { called: 1, note: 2, roof: 3, shut: 4 };

chain('tiberius', 'The Wolf by the Ears', 'hg_tib_ashes');

scene({
  id: 'hg_tib_ashes', key: 'tiberius', n: [1, 8], image: '⚱', title: 'The Jar', who: sees,
  text: 'February, and dark already. You have a torch, like everyone else on the Field of Mars. Officers of the Guard have carried Germanicus the whole way from Brundisium on their shoulders, in a jar that is smaller than you expected, with the lictors in front of him holding the rods upside down. His wife Agrippina walks behind it with two of the children. She has been walking for some time, and has stopped seeing people. They are taking him into the tomb of Augustus.\n\nThere is no bier, and there are no masks of his ancestors, and people have noticed. They have also been looking about for Caesar, and for Caesar\'s mother. It has been given out that they are at home. The man beside you is a cobbler, by his thumbs. "It was Piso," he says, "out in Syria, with poison. And he had his orders." He does not say it quietly. He is waiting for you to answer. Behind him a man with a tablet under his arm has stopped talking to his friend.',
  choices: [
    { label: 'Say that there will be a trial, and that he can wait for it.', say: '"A trial," says the cobbler. "Who by?" But he puts his voice down. The man with the tablet looks at you for a moment, as you look at a word that you do not know how to spell', gain: { dig: 2, pop: -1 }, mark: ['tib_ashes', ASHES.law] },
    { label: 'Say it after him: "He had his orders."', risk: { p: 0.35, what: 'you are heard by the wrong man', say: 'Everyone round you says that it is so. When you look again the man with the tablet has gone, without his friend, and the friend is telling someone that he never saw him before', gain: { stress: 6, inf: -1 } }, say: 'Everyone round you says that it is so. A woman kisses your hand. It goes back through the crowd from mouth to mouth, and by the time it reaches the river you are supposed to have seen the letter', gain: { pop: 4 }, mark: ['tib_ashes', ASHES.orders] },
    { label: 'Give him your torch to hold, and get nearer.', say: 'You get near enough to see that the boy is asleep on his feet, and that she is steering him by the collar. The other one is being carried. She has a very good straight back. "The last of Augustus\' blood," somebody shouts at her, and she nearly turns round', gain: { up: 'learning', stress: 2 }, mark: ['tib_ashes', ASHES.torch], record: 'saw the ashes of Germanicus carried into the tomb of Augustus.' },
  ],
});
day({ id: 'tib_ashes', at: [20, 1], ready: tib, scenes: (s) => (sees(s) ? ['hg_tib_ashes'] : []),
  after: (s, seen) => { if (!seen && !tellDay(s, 'tib_ashes')) log(s, 'The ashes of Germanicus have been brought to Rome and put in the tomb of Augustus. Tiberius and his mother stayed at home, and it was noticed.', 'politics'); } });

scene({
  id: 'hg_tib_piso', key: 'tiberius', n: [2, 8], image: '🗿', title: 'A Consul on a Rope', who: sees,
  text: (s) => `May. ${inTheHouse(s) ? 'The Senate has been hearing the case of Gnaeus Piso for days, and you have come out for some air. He says that he never poisoned anybody. That part they cannot prove, since nobody poisons a man at dinner with his own servants looking on. But he did take soldiers into a province to get it back, and that part he cannot deny' : 'The Senate is sitting on Gnaeus Piso, and the crowd outside is sitting on the Senate. It has been shouting through the doors all day that if the fathers let him off it will not'}.\n\nSomebody has remembered that he has statues. Two of them have been pulled off their bases and are going up toward the Gemonian Steps on ropes, where they put the bodies from the prison. One is only a head and shoulders. The other is all of him, in his toga, as consul, and he is heavy, and on the corner by you he has stuck. ${marked(s, 'tib_ashes') === ASHES.orders ? 'The cobbler is on the rope. "Here he is!" he shouts to you. "Here is the one who knows about the orders!"' : 'A cobbler whom you have seen before somewhere is on the rope. "You! Are you a friend of his?" he shouts.'} There is room for one more. From the other end of the street you can hear soldiers coming, at a walk.`,
  choices: [
    { label: 'Take hold of the rope.', say: 'He comes round the corner at the third pull and goes over on his face. They have the nose off him on the fourth step. Then the soldiers arrive. Caesar\'s orders are that the statues are to go back where they were, and so you all take him down again, rather more carefully', gain: { pop: 5, dig: -2 }, mark: ['tib_piso', PISO.rope] },
    { label: 'Get up on him, and say that the Senate has not voted yet.', check: { stat: 'oratory', dc: 11, say: 'You get as far as "Citizens". It is not a good thing to stand on, a consul lying down, and somebody pulls', gain: { stress: 6, health: -5, pop: -3 } }, say: 'You tell them that if he is guilty he will be here in the flesh by the end of the month, and that marble is dear. That gets a laugh, and while they laugh the soldiers have time to come up', gain: { dig: 4, pop: -2, by: [['optimates', 2]] }, mark: ['tib_piso', PISO.stood] },
    { label: 'Show the soldiers where the empty bases are.', say: 'There are eleven of them carrying, and an officer walking beside with the consul\'s left hand, which has come off. He asks you if you know anyone who could stick it on again before the evening. You do, and he remembers it', gain: { inf: 3, pop: -2 }, mark: ['tib_piso', PISO.soldiers] },
    { label: 'Go home.', say: 'After dark a litter goes by with the curtains shut, and a tribune of the Guard walking beside it. Your porter thinks that the officer is there to protect the man inside. The porter next door thinks not. They have a small bet on it', gain: { stress: 1 }, mark: ['tib_piso', PISO.home] },
  ],
});
day({ id: 'tib_piso', at: [20, 4], ready: tib, scenes: (s) => (sees(s) ? ['hg_tib_piso'] : []),
  after: (s, seen) => { if (seen) holdOutcome(s, [20, 4], 'hg_tib_piso', /Piso/); else tellDay(s, 'tib_piso'); } });

scene({
  id: 'hg_tib_bronze', key: 'tiberius', n: [3, 8], image: '🔨', title: 'At the Bronze-Cutter\'s', who: sees,
  text: (s) => `December. The Senate has voted a decree about Piso, now that he has been dead for half a year, and it is so pleased with it that there is to be a copy in bronze in the chief town of every province, and in the winter camp of every legion. The cutter in the next street has the order for four. He cuts a beautiful letter, and he cannot read. He has always had a boy to read the words out to him, and the boy has a fever. He has put his head out of the door and got you.\n\nIt is very long. It thanks the gods. It thanks Tiberius for his fairness, and the people for calming down. Piso\'s name is to come off an inscription, and his statues are to go${marked(s, 'tib_piso') === PISO.rope ? ', so you were seven months too early' : marked(s, 'tib_piso') === PISO.soldiers ? ', the one with the mended hand among them' : ''}. Then you come to his wife. Plancina went about Syria with him and quarrelled with everyone he quarrelled with, and there are a great many very serious charges against her, says the decree. She is let off them all, because Caesar\'s mother has asked for it. The hammer stops. "Read me that bit again," says the cutter.`,
  choices: [
    { label: 'Read it again, exactly as it stands.', say: 'He cuts it. It takes up two lines and a half. "So it says that she did it," he says, "and it says that she didn\'t. And it\'s going to be up on a wall." He blows the dust out of the letters. "Well, they did pay for bronze"', gain: { up: 'learning', stress: 1 } },
    { label: 'Leave that part out.', risk: { p: 0.3, what: 'the clerk who checks it finds the place', say: 'The clerk from the Treasury reads with his finger. It stops exactly there. The whole plate has to be hammered flat, and he would like to know who was reading', gain: { money: -400, stress: 5, dig: -2 } }, say: 'One legion on the Danube will never know that Caesar has a mother. The cutter gives you a bronze letter P that he had left over, for a present', gain: { stress: -4 } },
    { label: 'Pay him to cut a fifth one, for you to keep.', say: 'You put it up by your own door. People read it while they wait. Some of them get as far as Plancina, and you can always tell which', gain: { money: -600, dig: 3, inf: 1 } },
    { label: 'Tell him that you are in a hurry.', say: 'You hear him ask the next man. The next man is from Gades, and reads it out in an accent. You often wonder what they made of it there', gain: { stress: -1 } },
  ],
});
day({ id: 'tib_bronze', at: [20, 11], ready: tib, scenes: (s) => (sees(s) ? ['hg_tib_bronze'] : []),
  news: () => 'The Senate has voted its thanks for the end of the Piso affair. The decree is to stand in bronze in every province. It lets off his widow, because Caesar\'s mother asked.' });

scene({
  id: 'hg_tib_masks', key: 'tiberius', n: [4, 8], image: '🎭', title: 'Attus Clausus Is Drunk', who: sees,
  text: (s) => `September. Drusus is dead, Caesar's only son, and the whole of his family is walking to the funeral. The family goes back a good way. There is Aeneas, and after him all the kings of Alba, and Romulus, and then the Claudians, every one a man of the right height in the right clothes with a wax face on. They are lined up behind the Forum in the order in which they died. The undertaker is going along them with a list. He gets to the great Attus Clausus, who came to Rome from the Sabines with five thousand clients, and Attus Clausus is sitting on a kerb and cannot get up.\n\nThe undertaker looks round. He looks at your shoulders. ${inTheHouse(s) ? 'He knows quite well who you are, and he is past caring.' : 'You only stopped because you had never seen a king of Alba eat an onion.'} "You would only have to walk," he says. He has the mask in his hand. It is yellow, and has somebody else's sweat in it. "And then you sit down in front, on an ivory chair, and you don't speak. He has been dead for four hundred years. Please."`,
  choices: [
    { label: 'Put on the face.', say: 'Through the eyeholes you see one thing at a time. You see Tiberius speak about his son for as long as it takes to do it properly, with the body in front of him and a cloth hung between them. All the Forum is crying. His face does not move. Next to him is Sejanus, who is not looking at the body, or at the crowd. He is looking at Tiberius, and he is learning something', gain: { up: 'intrigue', stress: 3 }, record: 'walked as Attus Clausus in the funeral of Drusus Caesar.', mark: ['tib_mask', 1] },
    { label: 'Say that you had been hoping for Romulus.', check: { stat: 'oratory', dc: 9, say: 'He does not laugh. He has four hundred years of Claudians to move, and it is starting to rain. He writes your name down, you cannot think what for', gain: { stress: 3 } }, say: 'Romulus hears it, and laughs inside his face, and has to be held up by Aeneas. It goes down the line. In front of the platform eleven kings of Alba are seen to shake, and it is put down to grief', gain: { stress: -5, pop: 1 } },
    { label: 'Send for your doorkeeper, who is tall.', say: 'He does it very well. He has been standing still for a living for twenty years. For a month afterwards he opens the door to people as if they were Volscians', gain: { clients: 2, money: -30 } },
    { label: 'Go round to the front, with everybody else.', say: 'You are behind a pillar. You hear that Caesar went to the Senate every day while the boy was dying, and on the day after, and found the consuls sitting on the low benches for grief, and told them to go back to their proper chairs', gain: { up: 'learning' } },
  ],
});
day({ id: 'tib_masks', at: [23, 8], ready: tib, scenes: (s) => (sees(s) ? ['hg_tib_masks'] : []),
  after: (s, seen) => { if (!seen) tellDay(s, 'tib_masks'); } });

scene({
  id: 'hg_tib_book', key: 'tiberius', n: [5, 8], image: '📖', title: 'The Handcart', who: sees,
  text: (s) => `March. Cremutius Cordus wrote a history, years ago, and read some of it aloud to Augustus, who sat through it. In it he praised Brutus, and said that Cassius was the last of the Romans. This winter two friends of Sejanus discovered that this was treason. Cordus had also made a joke. When they put a statue of Sejanus in Pompey's Theatre, which had burned down, he said that now the theatre really was ruined.\n\nHe answered them in the Senate, went home, shut the shutters and stopped eating. He was dead before they could vote, which they thought unfair. So they have voted about the books. The aediles are to burn them. Two public slaves are at your door with a handcart, and a list that they got from the bookseller, and it is quite right: you paid twelve denarii for it, eleven rolls, in the Street of the Sandal-Makers. ${inTheHouse(s) ? 'They have a stack from your neighbour\'s house already, and he was consul.' : 'They are polite. One of them has a cough.'} "It's only the Cordus," he says. "You can keep the others."`,
  choices: [
    { label: 'Give them the eleven rolls.', say: 'He ticks you off. They go into the cart on top of somebody\'s better copy. The fire is in the Forum, that evening. It burns badly, because of the glue, and the slave with the cough has to keep turning it with a rake', gain: { stress: 3, inf: 1 }, mark: ['tib_book', BOOK.gave] },
    { label: 'Say that you lent it. The roll with Brutus is in the flour.', check: { stat: 'intrigue', dc: 10, say: 'They have been told that one before. They find ten of the eleven under the bed, and look at you, and the one with the cough writes something after your name. He does not think of the flour', gain: { stress: 7, inf: -3 } }, say: '"To whom?" You say that you cannot remember, and that it was a dull book. He agrees that they nearly all are. When they have gone the cook says that there will be no bread today', gain: { stress: 4, dig: 1 }, mark: ['tib_book', BOOK.hid] },
    { label: 'Tell them to come back tomorrow, and read tonight.', say: 'You read until the lamp goes out and you light another. By morning you have the speech that he made in the Senate and the whole of Philippi by heart, and red eyes. You help them load it. It feels like handing over an empty jar', gain: { up: 'learning', stress: 4, health: -2 }, mark: ['tib_book', BOOK.learned] },
    { label: 'Give them eleven rolls about bees, with his label on.', risk: { p: 0.2, what: 'the slave can read', say: 'He opens one. "The hive should face the winter sunrise," he reads aloud. Everybody waits. "That\'s Hyginus," he says. "I had to copy him." He shuts it again. It costs you a good deal for him to have a cough at that moment', gain: { money: -500, stress: 6 } }, say: 'All of it goes on the fire in the Forum, before the aediles and a fair crowd. A senator near you says that you can smell the treason. It smells of wax', gain: { stress: -2 }, mark: ['tib_book', BOOK.bees] },
  ],
});
day({ id: 'tib_book', at: [25, 2], ready: tib, scenes: (s) => (sees(s) ? ['hg_tib_book'] : []),
  news: () => 'The aediles have burned the histories of Cremutius Cordus in the Forum, because he praised Brutus in them. He had starved himself before the Senate could vote on him. His daughter is asked about copies, and says that she has none.' });

scene({
  id: 'hg_tib_ladder', key: 'tiberius', n: [6, 8], image: '🪜', title: 'Three Senators and a Ladder', who: sees,
  text: (s) => `December, a few days before the New Year. Nobody has seen Caesar for a year. He is on Capri. You are at your window, across the street from the house of Latinius Latiaris, who has been praetor and would like to be consul. At his back door there are three men whom you know by sight, Porcius Cato, Petilius Rufus and Marcus Opsius. They have been praetors too. They have no slaves with them, and they are getting a ladder in, end first. Opsius has lost a shoe. After some time a tile on the roof moves, and settles again.\n\nNow Latiaris is coming up the street himself with his arm through the arm of Titius Sabinus. Sabinus was a friend of Germanicus. Everyone else who was has stopped calling on the widow; he goes there every week, in daylight. He talks with his hands. He is crying a little, and Latiaris is patting him, and bringing him home. ${marked(s, 'tib_book') === BOOK.hid || marked(s, 'tib_book') === BOOK.bees ? 'You know what it is to have something in the house. ' : ''}It has not rained for nine days, so it is not the roof. They are forty paces from the door.`,
  choices: [
    { label: 'Call down to Sabinus to come to dinner, this minute.', check: { stat: 'oratory', dc: 11, say: '"Tomorrow!" he calls back, very pleased. Nobody asks him anywhere now. Latiaris looks up at your window, and finds the right one, and goes on looking while he opens his door', gain: { stress: 8, inf: -3 } }, say: 'He comes, and eats like a man who has been asked nowhere for a year, and says a number of things that you are glad to have him say here. At midnight three men go home with a ladder. On the next evening he goes to Latiaris\' house, because he had promised', gain: { stress: 5, dig: 3 }, mark: ['tib_ladder', LADDER.called] },
    { label: 'Send the kitchen boy to him with four words on a bit of wax.', risk: { p: 0.3, what: 'the boy is asked whose boy he is', say: 'He says that he is yours. He has been taught to tell the truth. Latiaris gives him a nut', gain: { stress: 7, inf: -2 } }, say: 'Sabinus reads it, and laughs, and shows it to Latiaris. "Look above the ceiling!" he says. "What do they mean?" Latiaris says that he cannot imagine. They go in', gain: { stress: 5 }, mark: ['tib_ladder', LADDER.note] },
    { label: 'Go across, and ask Opsius if he has found his shoe.', risk: { p: 0.25, what: 'they decide that you know', say: 'Cato\'s face comes to the hole. It is upside down. He asks what you want, and what your name is, though he has dined with you', gain: { stress: 6, inf: -3 } }, say: 'From somewhere under the tiles a voice says that he has, thank you. Then there is a silence of some depth. You are sent a very good ham at the New Year, with no name on it', gain: { inf: 2, stress: 2 }, mark: ['tib_ladder', LADDER.roof] },
    { label: 'Close the shutters.', say: 'You do it slowly, so that they will not bang. All down the street, you notice, they are closed already', gain: { stress: 5 }, mark: ['tib_ladder', LADDER.shut] },
  ],
});
day({ id: 'tib_ladder', at: [27, 11], ready: tib, scenes: (s) => (sees(s) ? ['hg_tib_ladder'] : []) });
/** The first of January 28: what the men in the roof had written down has been to Capri and come back. */
day({ id: 'tib_dog', at: [28, 0], ready: tib, scenes: () => [],
  after: (s) => {
    log(s, `Caesar's letter of good wishes for the New Year accuses Titius Sabinus, and he is led off to the prison with his cloak pulled over his head. "Is this how we open the year?" he shouts from inside it. Wherever he looks the street is empty.${marked(s, 'tib_ladder') ? ' What he said was taken down word for word by three men lying above a ceiling.' : ''}`, 'politics');
    log(s, 'A dog of Sabinus\' household has followed the body down to the Tiber, and has been seen swimming beside it, holding up the head.', 'politics');
    if (marked(s, 'tib_ladder') === LADDER.shut) log(s, fx.join('Nobody in your street has ever mentioned the ladder', fx.stress(s, 3)), 'politics');
  } });

// —— the letter from Capri ——
const inTemple = (s: GameState): boolean => sees(s) && inTheHouse(s);
scene({
  id: 'hg_tib_letter', key: 'tiberius', n: [7, 8], image: '📜', title: 'A Long Letter', who: inTemple,
  text: (s) => `The eighteenth of October. The Senate is in the temple of Apollo on the Palatine, and it has been told to come early. ${player(s).senator ? 'You are on the same row as Sejanus, five places along.' : 'You are standing inside the door, where senators\' sons are let in to listen, with a good view of the back of Sejanus\' head.'} There are men patting it. A new prefect called Macro has come from Capri in the night with a letter, and he has told Sejanus privately what is in it: the tribune's power, which is as good as being named heir. Everyone knows it by now. ${friend(s) ? 'You have shaken his hand yourself this morning. There was a queue.' : 'You have not had time to congratulate him, and somebody has remarked on it.'} Macro gives the letter to the consuls and goes out again, rather quickly.\n\nIt is long. It begins about something else. Then there is a small complaint about Sejanus, and then the corn supply, and then another small complaint. Nobody cheers. It is just possible to see the men beside him begin to need more room. Memmius Regulus, the consul, reads on in a flat voice. At the end two of Sejanus' friends are to be punished, and he is to be kept under guard. "Sejanus, come here," says Regulus. Sejanus goes on sitting. He has not been told to do anything for years. "Me?" he says. "Is it me you are calling?"`,
  choices: [
    { label: 'Move along the bench with the others.', only: (s) => (player(s).senator ? null : 'You have no place on the benches.'), say: 'Nobody gets up. It is all done sitting. In the time that it takes Regulus to say it a third time there are eleven men on a bench made for six, and you are partly on the knee of a former consul, and he is holding on to you', gain: { dig: -2, inf: 2, stress: 3 }, mark: ['tib_letter', 1] },
    { label: 'Stay where you are.', risk: { p: 0.3, what: 'it is remembered who did not move', say: 'There is a good deal of bench on both sides of you by now. You were only slow, but it does not look like that, and you see two men count you', gain: { stress: 8, inf: -4 } }, say: 'You find afterwards that you are praised for it. You had pins and needles in one leg, but this is not the time to say so', gain: { dig: 4, stress: 4 }, mark: ['tib_letter', 2] },
    { label: 'Look out of the door.', say: 'There were four hundred of the Guard out there when you came in. They have been sent back to camp to be given money. All round the temple, standing very close together, are the men of the night watch, with their fire-buckets put down in a row. Laco, who commands them, puts a finger to his lips', gain: { up: 'intrigue', stress: 3 }, mark: ['tib_letter', 3] },
    { label: 'Shout for his death, now that somebody has started.', say: 'It is quite easy. You have a clear picture afterwards of his face going by, hitting out at the hands, and of his looking for one that he knew', gain: { inf: 4, dig: -3, stress: 5 }, mark: ['tib_letter', 4] },
  ],
});
scene({
  id: 'hg_tib_ropes', key: 'tiberius', n: [7, 8], image: '🗿', title: 'What the Bronze Was Good For', who: (s) => sees(s) && !inTheHouse(s),
  text: (s) => `The eighteenth of October, in the afternoon. There was a letter from Caesar this morning, and it was not as long as people say, or it was longer. It seems that Sejanus was in it. By noon he had been hit in the face by a senator, and by now there is not a man in the street who ever liked him. He is coming down off his bases all over the city. You have seen him go by twice on a rope, on a horse, and once in a chariot. A smith has his bellows going in the open street, and people are bringing him ears.\n\n${marked(s, 'tib_piso') === PISO.rope ? '"There he is!" says the cobbler, who has gone grey. "You had hold of Piso! Come on, you know how it goes!"' : 'An old cobbler offers you a place on a rope. "It all comes round," he says. He did Piso, he says, eleven years ago.'} At the corner your baker is up on a stool in front of his own shop. For three years it has been called The Prefect, with Sejanus painted over the door, twice life size, holding a loaf. ${friend(s) ? 'It was you who told him that it was a good likeness. ' : ''}He has a pot of paint and he does not know where to begin.`,
  choices: [
    { label: 'Take hold of the rope.', say: 'It goes easier than marble. By the evening the face that was second in the whole world is six jugs, a basin and a frying-pan, and you have been given the frying-pan', gain: { pop: 4, stress: -2 }, mark: ['tib_letter', 4] },
    { label: 'Tell the baker to give him a helmet and call her Minerva.', check: { stat: 'learning', dc: 9, say: 'It comes out as Sejanus in a helmet, which is worse. In the end he takes the whole door off, and sells bread out of a hole', gain: { stress: 3, money: -20 } }, say: 'With an owl on the loaf she is really rather handsome. Nobody could say that you had been slow. The shop does well, and you never pay for a roll again', gain: { clients: 2, stress: -3 }, mark: ['tib_letter', 3] },
    { label: 'Go home, and see what you have with his name on it.', say: (s) => (friend(s) ? 'There is a letter about a cousin, a birthday poem that you had not finished, and a lamp. You burn two of them, and spend the evening knocking the head off a lamp' : 'There is a lamp. Everyone had the lamp. You knock the head off it, and then you have to think where to put the head'), gain: { stress: 2, up: 'intrigue' }, mark: ['tib_letter', 3] },
    { label: 'Ask the cobbler what the man did.', risk: { p: 0.2, what: 'the crowd takes it as a defence of him', say: 'The rope stops. "Who wants to know?" says somebody. You are hit with an ear', gain: { health: -4, stress: 5 } }, say: 'He stops to think. "There was a letter," he says. You ask what it said. He says that it was a long one. "I don\'t ask for more than that," he says, and takes up the rope again', gain: { up: 'learning' }, mark: ['tib_letter', 2] },
  ],
});
day({ id: 'tib_letter', at: [31, 9], ready: tib, scenes: (s) => (inTemple(s) ? ['hg_tib_letter'] : sees(s) ? ['hg_tib_ropes'] : []),
  after: (s, seen) => { if (seen) holdOutcome(s, [31, 9], inTemple(s) ? 'hg_tib_letter' : 'hg_tib_ropes', /Seian|Sejan/); else tellDay(s, 'tib_letter'); } });

// —— the informer ——
/** What the man with the tablet has against him: his own words and doings of twelve years, each with its weight. */
export function charges(s: GameState): [line: string, weight: number][] {
  const out: [string, number][] = [];
  const a = marked(s, 'tib_ashes'), p = marked(s, 'tib_piso'), b = marked(s, 'tib_book'), l = marked(s, 'tib_ladder'), x = marked(s, 'tib_letter');
  if (a === ASHES.orders) out.push(['"On the Field of Mars, by torchlight, in front of a cobbler, he said of Piso, \'He had his orders.\' I ask the court from whom."', 2]);
  if (a === ASHES.law) out.push(['"On the Field of Mars he said that Piso ought to have a trial. He was already on his side."', 1]);
  if (a === ASHES.torch) out.push(['"On the Field of Mars he gave away his torch. I say that he did not wish to be seen."', 0]);
  if (p === PISO.rope) out.push(['"He laid hands on a statue of Gnaeus Piso, which was under the protection of Caesar."', 1]);
  if (p === PISO.stood) out.push(['"He stood up for Gnaeus Piso. He stood on him."', 1]);
  if (p === PISO.soldiers) out.push(['"He mended Gnaeus Piso\'s hand."', 1]);
  if (p === PISO.home) out.push(['"On the day that all Rome cried out against Piso, he went home."', 0]);
  if (b === BOOK.hid) out.push(['"He told the aediles\' men that he had lent his Cordus to a friend. I have asked all his friends."', 2]);
  if (b === BOOK.bees) out.push(['"There was burned in the Forum, as Cremutius Cordus, a work on bees."', 2]);
  if (b === BOOK.learned) out.push(['"He kept the slaves of the state waiting for a whole night for a book. His lamp was burning."', 1]);
  if (l === LADDER.called) out.push(['"He tried to have Titius Sabinus to dinner on the one evening when Sabinus was wanted elsewhere."', 2]);
  if (l === LADDER.note) out.push(['"I have here a piece of wax. It says, \'Look above the ceiling.\'"', 2]);
  if (l === LADDER.roof) out.push(['"He made a joke about a shoe."', 1]);
  if (x === 2) out.push([inTheHouse(s) ? '"When the letter was read, he did not move."' : '"When Sejanus fell, he asked what the man had done."', 1]);
  if (friend(s)) out.push(['"He was a friend of Sejanus. There was a queue, and he was in it."', 2]);
  if (!out.length) out.push(['"He laughed at a recital, at a place where nobody else did."', 0]);
  return out;
}
const weight = (s: GameState): number => charges(s).reduce((n, c) => n + c[1], 0);
const pct = (p: number) => `${Math.round(p * 100)}%`;
const clampP = (p: number) => Math.max(0.1, Math.min(0.9, p));
export const lineOdds = (s: GameState): number => clampP(fx.checkChance(s, 'oratory', 9) - weight(s) * 0.03);
export const ownOdds = (s: GameState): number => clampP(fx.checkChance(s, 'oratory', 12) + (friend(s) ? 0.1 : 0) + (weight(s) >= 5 ? 0.05 : 0));
export const askOdds = (s: GameState): number => clampP(fx.checkChance(s, 'intrigue', 9) + (charges(s).length - 3) * 0.05);
const LOSE = { dig: -8, stress: 10 };
const fineOf = (s: GameState): number => Math.round(Math.max(0, s.player.money) * 0.2);
/** What it costs to have the tablet lost: more, the more there is on it. */
export const tabletPrice = (s: GameState): number => 1500 + 500 * weight(s);
const answers: EventOption[] = [
  { label: 'Answer him, line by line.',
    hint: (s) => `Oratory check ${pct(lineOdds(s))}, less for every line that bites: Dignitas +6, Stress −4; otherwise Dignitas −8, Stress +10${fineOf(s) > 0 ? ` and a fine of ${fineOf(s).toLocaleString('en-US')} denarii, a quarter of it his` : ''}`,
    effect: (s) => (fx.roll(s, lineOdds(s))
      ? fx.join('It takes you two hours, and you do not raise your voice. At the end of it the praetor finds Caesar\'s letter about that sort of thing, the one that says that what men say at table should not be made a crime. He reads it aloud with obvious relief', fx.dignitas(s, 6), fx.stress(s, -4))
      : fx.join('You explain the first line very well. You explain the second. By the fourth you can hear for yourself how it sounds', fx.dignitas(s, LOSE.dig), fx.stress(s, LOSE.stress), fx.money(s, -fineOf(s)))) },
  { label: 'Say that it is all true, and that he has left some out.',
    hint: (s) => `Oratory check ${pct(ownOdds(s))}: Dignitas +10, Popularity +4; otherwise ${sentenceWords(s, 3)}`,
    effect: (s) => (fx.roll(s, ownOdds(s))
      ? fx.join('A knight called Terentius said the same thing in the Senate this spring, about Sejanus, and they let him go and sent his accusers into exile. You give them two more that are worse. Somebody laughs. "Has anyone here," you say, "not said it?" The praetor discovers that it is late', fx.dignitas(s, 10), fx.popularity(s, 4))
      : fx.join('It worked for Terentius. You see from the praetor\'s face that he is thinking of Terentius as well, and that he has been told not to let it happen again', exilePlayer(s, 3))) },
  { label: 'Ask him what he said himself, each time.',
    hint: (s) => `Intrigue check ${pct(askOdds(s))}, better the more often he was there: Dignitas +4, Influence +2, Stress −3; otherwise Influence −5, Stress +8`,
    effect: (s) => (rand(s) < askOdds(s)
      ? fx.join(`${marked(s, 'tib_ashes') ? 'He was on the Field of Mars, then? He was. And the cobbler said that Piso had his orders, and what did he answer?' : 'He was there, then? He was. And somebody said a thing against Caesar, and what did he answer?'} He looks in the tablet. It is not in the tablet. He has never once thought of putting himself in it`, fx.dignitas(s, 4), fx.influence(s, 2), fx.stress(s, -3))
      : fx.join('"I said nothing," he says, "each time. I was listening." It is the best answer that anybody has given all day, and he sees that it is', fx.influence(s, -5), fx.stress(s, 8))) },
  { label: 'Have the tablet lost before the hearing.',
    hint: (s) => `−${tabletPrice(s).toLocaleString('en-US')} denarii, more for every line that bites; Dignitas −2`,
    blocked: (s) => (s.player.money < tabletPrice(s) ? `You need ${tabletPrice(s).toLocaleString('en-US')} denarii.` : null),
    effect: (s) => fx.join('He counts it twice. He is sorry to lose the tablet, he says: it was good wax. He goes on greeting you in the street for years, and always asks how you are, and waits for the answer', fx.money(s, -tabletPrice(s)), fx.dignitas(s, -2)) },
];
scene({
  id: 'hg_tib_informer', key: 'tiberius', n: [8, 8], image: '👂', title: 'The Man with the Tablet', who: sees,
  text: (s) => `June. Sejanus has been dead for eight months, and they are still finding friends of his. It pays. An accuser gets a quarter of the estate, and there are men who have given up a good trade for it. This one had no trade. ${marked(s, 'tib_ashes') ? 'You know him when he turns round: he was behind the cobbler on the night of the ashes, twelve years ago, with a tablet under his arm. This is another tablet. He has filled eleven.' : 'You have never seen him before. He has seen you. He has a tablet under his arm, and he says that it is his twelfth.'}\n\nThe praetor asks him what he has against you. He wets his thumb. ${charges(s).map(([l]) => l).join(' ')} He looks up. ${charges(s).length > 2 ? 'Heard like that, one after another, it does sound like a man\'s life.' : 'He seems to feel himself that it is thin.'} The praetor asks if you wish to say anything.`,
  choices: [],
});
EVENTS.hg_tib_informer.options = answers;
day({ id: 'tib_informer', at: [32, 5], ready: tib, scenes: (s) => (sees(s) ? ['hg_tib_informer'] : []),
  news: () => 'A knight, Marcus Terentius, is accused of having been Sejanus\' friend. "I was," he says to the Senate. "So were you." He goes free, and the men who accused him are banished. It has not put off the others.' });

// —— the book again, under Gaius ——
chain('marcia', 'What Was Not Burned', 'hg_tib_marcia');
const kept = (s: GameState): boolean => [BOOK.hid, BOOK.learned, BOOK.bees].includes(marked(s, 'tib_book'));
const readsAgain = (s: GameState): boolean => here(s) && onThrone(s, 'caligula') && inCity(s) && kept(s);
scene({
  id: 'hg_tib_marcia', key: 'marcia', n: [1, 1], image: '📚', title: 'Marcia\'s List', who: readsAgain,
  text: (s) => `June. Tiberius is dead, and young Gaius says that people may read Cremutius Cordus again. It is in his own interest, he says, that everything should be known to those who come after. A lady is in your hall. She is Cordus' daughter, Marcia. Twelve years ago she told the aediles that she had no copy, and she was lying, but it was not a good copy. There are holes in it. She has a list of the holes, and she is going round everyone who was on the bookseller's list to ask what they did.\n\n${marked(s, 'tib_book') === BOOK.hid ? 'You take her down to the kitchen. The roll with Brutus has been in three different flour bins. It has been eaten along one edge, and there is a recipe on the back in the hand of a cook who is dead.' : marked(s, 'tib_book') === BOOK.bees ? 'You have all eleven rolls. They are on the shelf in your study with a label that says that they are about bees, and in twelve years only one guest has ever taken them down. He put them back, and did not say anything.' : 'You tell her that you gave yours up. Then you shut your eyes, and begin at Philippi. After some time you notice that she is saying it with you, a little ahead, and that she has stopped at a place where you went on.'}`,
  choices: [
    { label: 'Let her have all of it.', say: 'She sends it back in a month with a copy of the whole, new and clean. There is a line at the end that thanks the people who kept it. There are nine names. One of them is the slave with the cough', gain: { dig: 5, stress: -5 }, record: 'gave back to Marcia what he had kept of her father\'s history.' },
    { label: 'Let her copy it, and go shares with the bookseller.', say: 'It has never sold like this. Everybody wants to know what was in it, and they all get as far as Cassius and look rather disappointed', gain: { money: 900, inf: 1, dig: -1 } },
    { label: 'Give it to her, and ask her to leave your name out.', say: '"You think that this one will change his mind," she says. You say that he is young. She looks at you for some time, and then she crosses you off, and she does it so that nobody could read what was there', gain: { stress: -2, up: 'intrigue' } },
  ],
});
day({ id: 'tib_marcia', at: [37, 5], ready: (s) => here(s) && onThrone(s, 'caligula'), scenes: (s) => (readsAgain(s) ? ['hg_tib_marcia'] : []),
  news: () => 'Gaius Caesar lets the banned books be read again: Titus Labienus, Cremutius Cordus, Cassius Severus. Cordus\' daughter has had a copy of her father\'s all this time.' });
