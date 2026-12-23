// How the old religion of the state ended, one thing at a time, with the month and the reason (R709), and what a layman could
// be in the Church in its place. The laws: Gratian's in 382 (Codex Theodosianus 16.10.20; Symmachus, Relatio 3), 24 February
// 391 (16.10.10), 8 November 392 (16.10.12). The months in which the colleges themselves stopped are not recorded: each is
// put here at the event that left it nothing to do. The burning of the Sibylline Books by Stilicho is in Rutilius Namatianus
// (2.51-60), without a date; it is put in the spring of 407. The people in the scenes are invented.
// The engine is engine/deorumFinis.ts.
import type { Beat } from '../engine/scenae';

export type Ended = 'epulo' | 'augur' | 'pontifex' | 'xvvir';
export interface Ending { id: string; at: [year: number, month: number]; college?: Ended; name: string; /** for the page of the gods, with its year */ why: string; /** the line of that month */ line?: string }

export const ENDINGS: Ending[] = [
  { id: 'robe', at: [382, 10], name: 'The chief priest\'s robe', why: 'In 382 Gratian stopped the state\'s money for the priests and the Vestals, and took back their land. He would not wear the robe of the Pontifex Maximus, and nobody has worn it since.' },
  { id: 'games', at: [382, 10], name: 'Games vowed to the gods', why: 'They were paid for by the treasury, and in 382 the treasury stopped paying for the gods. The races go on, for the emperors\' health.' },
  { id: 'epulo', at: [391, 2], college: 'epulo', name: 'College of Epulones', why: 'It ended in 391. The feast of Jupiter was a sacrifice, and the law of February 391 forbade every sacrifice and shut the temples.', line: 'The law has been read out: nobody is to kill a victim, or go into a temple, or look up at an image. There will be no more feasts for Jupiter on the Capitol, and the priests who laid them have been told to hand in the couches.' },
  { id: 'patron', at: [392, 10], name: 'The gods of the house', why: 'In November 392 the lamp, the incense and the wine were forbidden at home as well.', line: 'The new law comes into the house itself. No lamp may be lit to the household gods, no wine poured, no garland hung. A house where incense is burned is to be taken away from its owner.' },
  { id: 'augur', at: [392, 10], college: 'augur', name: 'College of Augurs', why: 'It ended in 392. The law of that November made it treason to ask the gods what was coming.', line: 'By the same law a man who asks the gods what is coming is to be tried as if for treason. There are still two or three augurs in Rome. They have stopped going out on clear mornings.' },
  { id: 'pontifex', at: [394, 9], college: 'pontifex', name: 'College of Pontiffs', why: 'It ended in 394. The last great houses that kept it had stood with Eugenius, and he lost. The fire of Vesta was let go out.', line: 'The fire of Vesta is out. Nobody gave an order. There was nobody left to appoint a priestess or a pontiff, or to pay for the wood.' },
  { id: 'xvvir', at: [407, 4], college: 'xvvir', name: 'The Fifteen', why: 'They ended in 407, when Stilicho had the Sibylline Books burned.', line: 'Stilicho has had the Sibylline Books burned. They had been in Rome for nine hundred years, it is said. Those who hated him say that he has burned the future, and those who liked him say that it was mostly Greek.' },
];
export const endingOf = (id: string): Ending => ENDINGS.find((e) => e.id === id)!;

/** What a layman may be in the Church, for the page of the gods. */
export const LAY_PLACES: { from: number; name: string; power: string }[] = [
  { from: 366, name: 'One of the crowd', power: 'The people shout for the man they want when a bishop dies, and it is not always a matter of shouting.' },
  { from: 380, name: 'Founder of a church', power: 'He builds it on his own land or endows it by deed, and the street calls it by his name.' },
  { from: 397, name: 'Founder of a guest-house', power: 'Beds and bread for strangers and the sick. Pammachius the senator keeps one at the harbour.' },
  { from: 407, name: 'Defender of the Church', power: 'A layman who pleads the churches\' cases before the judges. By the law of 407 it goes to an advocate.' },
];

const o = (say: string, then: string, g: Beat['opts'][number]['g'], k?: string): Beat['opts'][number] => ({ say, then, g, k });

/** For the man who holds the priesthood when it ends. */
export const LAST_OF: Record<Ended, Beat & { title: string }> = {
  epulo: {
    title: 'Three Couches',
    text: 'The steward of the feast is called Eucharius, and he is out of breath. "They want it by the end of the month, sir, a list. Couches, three. Cushions, nine, one torn. Then the gods\' own plates. I asked the man if he meant the gods\' plates, and he said, are they plates? I said that they were. He said, then write plates."\n\nThe geese had been ordered for the next feast. There are forty, and they are in the yard. The poulterer will not have them back.\n\n"I\'ve done this for thirty years," says Eucharius. "I never once sat down."',
    opts: [
      o('Give the feast without the gods: a dinner, and nobody prays.', 'The law says nothing about geese. You are nineteen at table, and the three couches at the top are left empty, since nobody likes to. You have Eucharius sit down. He gets up twice to see to things', { money: -400, stress: -4, popularity: 1 }),
      o('Give the geese out at the door of the street.', 'It is a good deal of noise. The bishop\'s deacon has his own door round the corner, with bread, and by the end the two queues are one queue, and nobody could tell you which god they have to thank', { popularity: 4, stress: 1 }),
      { say: 'Leave the plates off the list.', p: 0.7, then: 'They are silver, and very old, and they go home under Eucharius\' cloak. No clerk ever asks. You eat off them once a year, in September, with the shutters closed', g: { money: 1500, stress: 2 }, bad: 'The man counts the marks on the shelf where they stood. He is a patient man. You pay for nine plates at the price of new ones, and it is read out who had them', bg: { money: -2500, dignitas: -4 } },
    ],
  },
  augur: {
    title: 'Eleven Birds',
    text: 'Rufius is the oldest of the augurs, and he has come to you in a closed chair. He has the crooked staff with him, wrapped in a towel.\n\n"I saw birds this morning," he says. "I was only in the garden. I had not asked anything! I swear to you that I had not asked. They came over from the left, a great many, and I put my hands over my eyes and ran in. My gardener saw me do it." He is over eighty. "That is asking, isn\'t it, if one starts to count? There were eleven. I had got as far as eleven."\n\nHe holds the towel out to you. He would like you to take it.',
    opts: [
      o('Take it, and bury it under your bay tree.', 'You do it yourself, at night, and you make rather a mess of the lawn. Rufius sleeps. The bay tree does well. Years later a dog digs up something crooked, and your grandson uses it to get down apples', { stress: -2, dignitas: 1 }),
      o('Hand it in to the prefect\'s office, with the college\'s books.', 'The clerk gives you a receipt for one stick. You had thought that you would mind more, and you do, but not until about a week later', { influence: 3, stress: 5 }),
      { say: 'Go out with him to the garden, and look up.', p: 0.8, then: 'You stand there with him for an hour. There is nothing in the sky at all. "Well," he says at last, "that is a good one, that is what my father would have called a very good one." He goes home with his curtains open', g: { stress: -6 }, bad: 'There is a crane, and both of you see it. The gardener next door has seen the two of you. It costs a good deal to have him not have seen it', bg: { money: -1200, stress: 5 } },
    ],
  },
  pontifex: {
    title: 'She Cannot Sleep',
    text: 'There is one old Vestal left in the house by the Forum. Her name is Primigenia, and she came there when she was seven. She has got up in the night to see to the fire for fifty-one years.\n\n"It went out on Tuesday," she says. "I had it down to one log, and then I had nothing to put on. I sat and watched it. I thought that somebody would come. If it went out when I was a girl, the chief priest came and beat you, behind a curtain. Nobody came." She is not weeping. She only looks very tired. "I still wake up," she says. "Every night, at the second watch. I stand there. You are a pontiff. You are the last one I could find. I thought that you could tell me that I may stop."',
    opts: [
      o('Tell her that she may stop.', 'You do not know the words for it, and there may not be any. So you say, "Primigenia, you may stop." She thinks about this. "Thank you," she says, and she gives you the tongs', { stress: 3, dignitas: 2 }),
      o('Find her a house, and somebody to live in it with her.', 'It is a small one by the Porta Capena, with a niece who snores. In the winter you hear that she gets up every night at the second watch, and makes the niece a hot drink', { money: -2000, stress: -3, popularity: 1 }),
      o('Sit up with her until the second watch.', 'You play at counters. When the hour comes she stands up, and you stand up as well. It is dark, and nothing is wanted. After a time she says that it is quite a pleasant hour if one has nothing to do, and that she had never noticed', { stress: -5 }),
    ],
  },
  xvvir: {
    title: 'Is That All of Them?',
    text: 'The officer is from Pannonia, and he has been told to collect some books. He has brought a sack.\n\nYou have the key. The box is stone, and it is under Apollo\'s feet on the Palatine. There have been Fifteen of you, and before that Ten, and before that two; and now there is you. He holds the lamp. "Is that all of them?" he says. He had expected more. He opens one, and turns it round, and turns it back again. "What do they say?"\n\nThey say, in bad Greek verse, what is to be done when it has rained stones. He waits. He seems really to want to know.',
    opts: [
      o('Read him one.', 'You read him the one about the stones, first in Greek and then in Latin. It takes a while. "And did it help?" he says. You say that it always stopped, in the end. He nods, and holds the sack open for you, quite politely', { stress: -2, dignitas: 2 }),
      o('Give him the key, and go home.', 'It is an iron key as long as your hand. He does not need it, as the box is open. You find that you have walked home with the lid of the ink-pot in your fist', { stress: 5 }),
      { say: 'Keep a leaf back in your sleeve.', p: 0.7, then: 'You read it at home, by yourself. It is about a two-headed calf. It says that things will be very bad and will then be better, and it does not say when. You keep it in your Virgil', g: { stress: -1, dignitas: 1 }, bad: 'He has been counting too. He holds out his hand. He does not say anything about it then or afterwards, which is decent of him, but his report has your name in it', bg: { influence: -5, stress: 4 } },
    ],
  },
};

/** December 418: Eulalius in the Lateran, Boniface in the church of Marcellus (Collectio Avellana 14-19). */
export const TWO_BISHOPS: Beat & { title: string } = {
  title: 'Two Bishops by Sunday',
  text: 'Bishop Zosimus was buried on Friday. By Friday evening the deacons had walked straight from the grave to the Lateran, with Eulalius, and shut the doors behind them. So the priests went and chose Boniface. Now it is Sunday, and each of them is going to be made bishop of Rome, at the same hour, a mile apart.\n\nIt has to be done by the bishop of Ostia. It always has been. He is very old and very ill, and here he comes: they have fetched him out of his bed and are carrying him past your door in it, at a run, toward the Lateran. He has a basin with him. "Which one is it?" he calls down to you. "Did they tell you which one it is?"\n\nThe baker across the road has shut up his shop. He is for Boniface. His brother is for Eulalius, and has the shovel.',
  opts: [
    { k: 'boni', say: 'Go with the baker, and shout for Boniface.', then: 'There are seventy priests there, and nine bishops, and a great many bakers. You shout until you are hoarse. The prefect writes to Ravenna that you are all troublemakers. By the summer it has turned out that you were right', g: { influence: -1, popularity: 3, stress: 2 } },
    { k: 'eula', say: 'Follow the bed to the Lateran.', then: 'Somebody has to hold the basin. It is a very fine ceremony, and the old man gets through it, and is carried home. The prefect is delighted with you. By the summer it has turned out that Eulalius was never bishop at all', g: { influence: 3, popularity: -2, stress: 2 } },
    { k: 'home', say: 'Take the shovel away from the brother.', p: 0.6, then: 'He gives it up rather easily. He sits on your step with it off his mind and says that he does not even know the man. The baker brings something out. It is the only quiet street in Rome that day', g: { popularity: 2, clients: 2, stress: -2 }, bad: 'He gives it to you on the arm, the flat of it. He is horrified. He and the baker carry you in between them, and it is the first thing that they have done together in a month', bg: { health: -7, popularity: 3 } },
  ],
};
