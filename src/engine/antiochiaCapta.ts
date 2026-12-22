// Antioch taken by King Shapur, AD 253, from inside Syria: the camp two miles off and the councillor who had sold the city;
// the theatre; the burned streets afterwards; and years later a word from the new town in Susiana where its people were
// settled. A man elsewhere has the news (data/foreignNews.ts antioch_sacked), and a man in trade his losses (data/emporia.ts).
// The year is disputed (252, 253, 256, or two captures): the game has 253, and no one here gives another.
// Sources:
// - Mariades, or Mariadnes, or Cyriades, a rich man's son or a councillor turned out for the money of the chariot races,
//   who had bought no horses: Malalas 12.295–296; Historia Augusta, Thirty Tyrants 2; Petrus Patricius, fragment 1 (the
//   camp twenty stades from the city; the careful people gone, the many staying, being friends of Mariades and glad of any
//   change). Burned alive by Shapur when he had been of use: Ammianus 23.5.3; the Historia Augusta has him killed later.
// - the theatre, the mime and his wife: "Is this a dream, or are the Persians here?"; the heads turned to the hill; the
//   arrows; the city burned: Ammianus 23.5.3.
// - the Persians could have had all Asia, and were glad to go home with what they had: Zosimus 1.27. The army destroyed at
//   Barbalissos, sixty thousand, and the cities one by one: the Deeds of the Divine Shapur (at Naqsh-i Rustam) 4–9.
// - Emesa, where a priest of the goddess, with slingers and country people, turned the raiders back: Malalas 12.296.
// - the people settled in Persia, Assyria and Susiana: Deeds of Shapur 15; Gundeshapur, "Better than Antioch did Shapur
//   build this": Tabari 1.826–827. The bishop Demetrianus carried off with them, two churches, one that sang in Greek:
//   Chronicle of Seert 2 (Patrologia Orientalis 4.220–222).
import type { GameState } from './types';
import { fastiOnRails } from './fasti';
import { chain, day, inRanks, scene, withArmy } from './hingeDays';
import { beforeOrders, lived, marked } from './hingeMarks';
import { player } from './util';

chain('antiochia', 'Antioch', 'hg_ant_mariades');
const track = (s: GameState): boolean => fastiOnRails(s) && !s.foreign?.persia?.gone;
const there = (s: GameState): boolean => track(s) && withArmy('syria')(s);

scene({
  id: 'hg_ant_mariades', key: 'antiochia', n: [1, 3], image: '🐎', title: 'The Man Who Bought No Horses', who: there,
  text: (s) => `There was an army of Syria, and it went to Barbalissos on the Euphrates to stop King Shapur; and those of you who came back from there would fit into a small theatre. ${inRanks('syria')(s) ? 'What is left of your cohort' : 'What is left of the staff'} is quartered at Antioch. The King of Kings is said to be two and a half miles from the walls. He has not hurried. Every day another town in Syria goes up, and you can smell which way the wind is.\n\nThere is a man in his camp named Mariades. He was a councillor here, and had charge of the chariot races, and one year it was found that there was no money, and there were also no horses. They struck his name off. Now he has written to his friends. All that the king wants is a change of government, he says; quiet people will hardly notice.\n\nThe careful ones went last week, to Seleucia, with their silver. The rest are staying. A good many of them are friends of his, and others think that it could not well be worse, and there is a new mime at the theatre. A baker is explaining it to you. "He is one of us," he says. "It is not as if it were a stranger."`,
  choices: [
    { label: 'Go from door to door, and tell them to leave.', check: { stat: 'oratory', dc: 11, say: 'They are kind to you. You have been at Barbalissos, they say to each other, and it has upset you. An old woman gives you a fig', gain: { stress: 5 } }, say: 'You tell them about Barbalissos. You had not meant to. One street listens to the end, and then goes indoors, and in the morning there are carts. It is one street out of some thousands; but they were all of them alive at the end of the year, and there is a mule that has been called after you', gain: { dig: 4, pop: 2, stress: 3, clients: 2 }, mark: ['ant', 1] },
    { label: 'Find who has been carrying his letters.', check: { stat: 'intrigue', dc: 12, say: 'It was everyone. You have a list of ninety names by the evening, and it is headed by the man to whom you must give it', gain: { stress: 5, up: 'intrigue' } }, say: 'It is a boy who sells water. He shows you how he does it, with a wax plug in the skin. He was paid in brass. You have the postern by the river walled up that same night, and there is one door less, at least, for them to open', gain: { regard: 6, dig: 3, stress: 2 } },
    { label: 'Get your own things down to the river gate.', say: 'A cloak, a skin of water, bread, and your papers, in the porter\'s lodge, behind the brooms. It feels foolish. You say nothing about it to anybody but your friends', gain: { stress: 2, bond: 4 }, mark: ['antBag', 1] },
  ],
});
scene({
  id: 'hg_ant_theatre', key: 'antiochia', n: [2, 3], image: '🎭', title: 'Is It a Dream?', who: there,
  text: 'It is a deep quiet afternoon, and all Antioch is at the theatre, and so are you, up near the top, in the shade. The seats are cut in the side of the hill, and beyond the last row there is only rock and thyme. The mime is being a miser whose dinner has been eaten by his wife. He is good. She is better. She is in the middle of a long excuse, facing you all, with her two hands spread out, when she stops.\n\n"Am I dreaming," she says, "or are those the Persians?"\n\nIt gets the biggest laugh of the afternoon. She goes on standing there with her hands out. Then, row by row, from the bottom upward, some thousands of people turn their heads round to look at the hill behind; and you, at the top, are the last who have to. There is a line of men along the skyline, quite still, with high caps on. They are all doing the same thing with their right arms.',
  choices: [
    { label: 'Get the people round you down through the passage, and not over the seats.', die: { p: 0.1, how: 'killed by an arrow in the theatre at Antioch' }, say: 'You find that you have a voice that you had only used on parade. "Walk," you tell them. "Walk. There is another door." There is one, that the actors use. She is holding it open herself, with a stage crown still on, and counting them through as if they had paid', gain: { dig: 6, health: -5, stress: 6, renown: 5, clients: 1 }, then: 'hg_ant_river', mark: ['ant', 2], record: 'brought some hundreds of people out of the theatre at Antioch.' },
    { label: 'Get to the gate with whoever has a weapon.', die: { p: 0.16, how: 'killed at the gates of Antioch, when the Persians took it' }, say: 'It had been opened from inside. There are thirty of you, and then for a while there are nineteen, in a street with a fountain in it, and it holds for about as long as it takes to walk to the river. You know, because people were walking there', gain: { renown: 9, regard: 6, dig: 5, health: -12, stress: 6 }, then: 'hg_ant_river', record: 'held a street in Antioch while the people got to the river.' },
    { label: 'Run.', die: { p: 0.03, how: 'trampled in the theatre at Antioch' }, say: 'Everyone always wants to know whether you ran. There were twenty thousand people running. You remember one shoe', gain: { stress: 9, health: -3 }, then: 'hg_ant_river' },
  ],
});
scene({
  id: 'hg_ant_river', key: 'antiochia', n: [3, 3], image: '🔥', title: 'The Road to Seleucia', who: there,
  text: (s) => `They were not in a hurry about it. They took the people first, for that was what they had chiefly come for: weavers, masons, mosaic-layers, doctors, the bishop, roped by tens in the hippodrome, where there were at last some horses. Then they burned the city. You have seen it from the bank of the Orontes, all night. It is a long city, and it burned from one end to the other like a page.\n\nThose who got to the river are going down it on foot to the sea. ${marked(s, 'antBag') ? 'You had your bag from behind the brooms, and it is all gone already, among eleven people. ' : ''}In the middle of the next day somebody overtakes you who had been in the camp. The king had Mariades brought to him, and thanked him, and asked about the horses. He said that a man who would do that to his own city would do it to anyone's. Then he had him burned.\n\nNobody says that it served him right. They had thought that they would. A slinger is going the other way, a boy, with a bag of stones. At Emesa the priest of the goddess has put on his robes and called out the country people, he says, and it is the first place that has not opened its gates. He wants to know if any of you are soldiers.`,
  choices: [
    { label: 'Go to Emesa with him.', die: { p: 0.06, how: 'killed before Emesa, among the slingers' }, say: 'It is not a battle that anyone will put in a book. The priest goes out to parley in all his bells, and the Persian receives him sitting up on an altar, to look taller; and one of the slingers has a better idea than parley, and a very good eye. The raiders turn round. They have as much as they can carry in any case. You could wish that you had begun there', gain: { renown: 10, regard: 8, stress: -3, dig: 4, up: 'martial' }, record: 'stood with the slingers of Emesa against the Persians.' },
    { label: 'Stay with the people on the road.', say: 'It takes three days. You carry in turn a sewing-box, a caged finch, and an old man who had been president of the games, and who tells you the whole way about a horse. At Seleucia the careful ones are down on the quay in clean clothes. They cannot do enough for you all; and they cannot look at you', gain: { stress: 2, pop: 2, clients: 2, dig: 2 } },
    { label: 'Go back, when the smoke is less, and see who is left.', say: 'There are cats, and some very old people, who had been thought not worth the rope. In the theatre the scenery is still standing, a painted street with a painted door. An old woman has moved in behind it. She is cooking. She asks you to wipe your feet', gain: { stress: 5, up: 'learning', dig: 2 }, mark: ['ant', 3] },
  ],
});
chain('gundeshapur', 'Better Than Antioch', 'hg_ant_letter');
scene({
  id: 'hg_ant_letter', key: 'gundeshapur', n: [1, 1], image: '✉', title: 'Better Than Antioch', who: (s) => track(s) && !!player(s)?.alive && !player(s).exiled && marked(s, 'ant') > 0,
  text: (s) => `A merchant in silk has brought you something, and he will not take money for it, for he was paid at the other end. It is written on the back of a bill for lamp oil, in Greek.\n\nThey walked for the whole summer. There is a town there now, in the plain below Susa, and they built it, since it turned out that masons and weavers were just what was wanted. The king has given it a name that means Better Than Antioch, Shapur Made This. They have a bishop, and two churches; in one they sing in Greek. They are not badly treated. It is hot. The river runs the wrong way.\n\n${marked(s, 'ant') === 2 ? '"I was the wife of the miser," it goes on. "You may not remember. You were shouting at people to walk. We got two hundred and sixty through, and then they shut the other end. I have a company here, and we do the old pieces. When I come to that line I leave it out. They would laugh, you see; they have all heard about it. There are children who think that it was in the play."' : marked(s, 'ant') === 1 ? '"You came to our street," it goes on, "and we told my brother\'s family to go with the carts, and we stayed to lock up. If they are living, would you tell them that the key is under the second pot? I know that there is no door. It is only so that they can say that I told them."' : '"Someone told the silk merchant that you went back," it goes on, "and that you had spoken with an old woman, behind the scenery. If she had a brown mark here, by the eye, then she is my mother. She would never have let them rope her. Did she ask you to wipe your feet?"'}`,
  choices: [
    { label: 'Write back, on the other side.', say: 'You fill it up to the edges. The silk merchant will be a year on the road. In four years there is an answer, in a child\'s writing, very correct, with one Persian word in it that nobody in Rome can read for you', gain: { stress: -8, dig: 1 } },
    { label: 'Find out if there is anyone who would pay to bring them home.', say: 'You ask people who would know. There are treaties for kings, and prices for officers. For weavers nobody has ever fixed one. You send what you can, sewn into a bale, and you are told that they have bought a bell with it', gain: { money: -200, stress: -2, dig: 3, clients: 1 } },
    { label: 'Put it away with the other things.', say: 'You do not read it again. At the theatre, though, you have for some time taken a seat at the bottom, on the side, and people think that it is your hearing', gain: { stress: 3 } },
  ],
});

day({ id: 'ant_mariades', at: [253, 3], before: beforeOrders, ready: track, scenes: (s) => (there(s) ? ['hg_ant_mariades'] : []) });
day({ id: 'ant_theatre', at: [253, 4], before: beforeOrders, ready: track, scenes: (s) => (there(s) ? ['hg_ant_theatre'] : []), after: lived('antioch') });
day({ id: 'ant_letter', at: [259, 2], late: 36, ready: track, scenes: (s) => (marked(s, 'ant') > 0 ? ['hg_ant_letter'] : []) });
