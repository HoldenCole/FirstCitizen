// The Capitol burning, December AD 69, from both ends of the hill. For a man in Rome: Vitellius trying to give up the purple
// on the 18th, and Flavius Sabinus going up in the rain; the morning of the 19th (engine/arcFourEmperors.ts fe_capitol);
// for the man who went up, the barricade of statues, the smoke, and the way out in a linen dress; the armies in the streets
// on the 20th and 21st; the first stone of the new temple in June 70. Years after, Domitian on the throne, and one of the
// few men who saw him go out in that dress.
// Sources (Tacitus, Histories 3 and 4, unless another is named):
// - Vitellius in dark clothes, his household round him, the little boy in a litter, the dagger that the consul Caecilius
//   Simplex would not take, the way to the temple of Concord shut to him: 3.67–68. The houses of Sabinus full of senators
//   and knights, the brawl by the Fundane pool, the Capitol, the rain, the guards so careless that he had his children and
//   Domitian brought up to him at midnight; Verulana Gratilla, who had no child or kinsman there, and came for the war: 3.68–69.
// - the statues torn down for a barricade; who threw the fire, disputed, the besiegers or the besieged; the eagles of old
//   wood under the gable; the temple burned with its doors shut: 3.71–72. Sabinus neither fighting nor running; Cornelius
//   Martialis: 3.70, 3.73. Domitian hidden by the temple servant, out in linen among the people of Isis, to Cornelius Primus
//   by the Velabrum: 3.74; Suetonius, Domitian 1.2, has him go over the Tiber to the mother of a school friend. The consul
//   Quintius Atticus, who said that it was he who had burned it, and was let live: 3.74–75. Sabinus' sons got away: Dio 64.17.4.
// - the people watching the fight as they would a show, clapping, pointing out the men who hid in shops, the baths and the
//   wine-shops open beside the dead: 3.83. Vitellius on the Gemonian Stairs: "Yet I was your emperor once": 3.84–85.
// - 21 June 70: the soldiers with lucky names, the Vestals, the praetor Helvidius Priscus, all of them pulling the stone;
//   the gold that had never been in a furnace; the temple made higher, and nothing else changed: 4.53.
// - the altar with his own story carved on it, and when he was emperor a great temple of Jupiter the Guardian, with himself
//   in the lap of the god: 3.74.
import type { GameState } from './types';
import { chain, day, inCity, scene } from './hingeDays';
import { marked } from './hingeMarks';
import { onThrone } from './timeline';
import { takeSide } from './arcs';
import { player } from './util';

chain('capitolium', 'The Capitol, December 69', 'hg_cap_dagger');
const track = (s: GameState): boolean => s.flags.fourEmperors === 1 && onThrone(s, 'vitellius');
const here = (s: GameState): boolean => track(s) && inCity(s);
/** history gives Vespasian the hill: his men's side of the year's account (engine/arcFourEmperors.ts fe_reckoning) */
const flavian = (d: number, stance?: string) => ({ hint: '', act: (s: GameState) => takeSide(s, 'four_emperors', d, stance) });

scene({
  id: 'hg_cap_dagger', key: 'capitolium', n: [1, 5], image: '🗡', title: 'Nobody Will Take the Dagger', who: here,
  text: (s) => `The eighteenth of December. His army has gone over to the other side at Narnia, and this morning Vitellius comes down from the palace on foot, in dark clothes, with all his slaves round him weeping, and his small son behind in a litter, like a funeral. He tells the people that he is giving it up, for the sake of peace. He asks them to be sorry for the children. Then he takes the dagger from his belt, which is the power of life and death, and holds it out to the consul, and the consul will not take it.\n\nHe turns toward the temple of Concord, to leave it there. The crowd shuts the road. They shut every road but the one back up to the palace, and so he goes back up it, still emperor, because he cannot think where else to go.\n\nVespasian's brother Sabinus had believed that it was over. ${player(s).senator ? 'Half the Senate is' : 'Half the great men of Rome are'} at his house. By evening there has been fighting at the Fundane pool, and he has gone up the Capitol with whoever was near him. It is raining so hard that the sentries round the hill have gone indoors. Anyone can walk up. People are doing it: at midnight he has his children brought to him, and his nephew Domitian. There is a woman among them called Gratilla, who has nobody up there at all. She says that she has come for the war.`,
  choices: [
    { label: 'Go home, and put someone on the roof with buckets.', say: 'You have a good view of the hill, for once better than you would like. At midnight there are lights up there, moving about, and somebody is singing', gain: { stress: 1 } },
    { label: 'Stand in the road with the crowd, and shout for Vitellius to stay.', say: 'It is not that anyone loves him. They have cheered three emperors since last January and are tired of learning the names. He looks at you all, with his big red face wet with tears, and he goes where he is pushed', gain: { pop: 2, stress: 2, like: [['vitellius', 5, 'you would not let me go']] }, also: flavian(-1) },
    { label: 'Go up in the rain.', say: 'Nobody asks your name. At the top there is an old man in a wet cloak who has been consul and prefect of the city, and has not decided anything since noon. He is very glad to see you. He says that Vitellius gave him his word', gain: { stress: 5, dig: 2, like: [['vespasian', 10, 'you went up to his brother in the rain']] }, also: { hint: 'you will be on the hill when it is stormed, and that can cost your life', act: (s) => { s.flags.hgx_hill = 1; return takeSide(s, 'four_emperors', 2, 'Went up the Capitol to Flavius Sabinus'); } }, then: 'hg_cap_hill' },
  ],
});
scene({
  id: 'hg_cap_hill', key: 'capitolium', n: [3, 5], image: '🔥', title: 'Behind the Statues', who: (s) => here(s) && marked(s, 'hill') === 1,
  text: 'They come up the slope at mid-morning without a general, and without engines, in a rage. There is a colonnade on the right as you climb, and you are all on the roof of it throwing tiles. They throw torches. The doors are half burned through when Sabinus has the statues pulled down, the consuls and the triumphs, all the bronze that Rome has set up on this hill in five hundred years, and piled in the gateway for a wall. You have somebody\'s bronze knee under your hand.\n\nThey try the other side, by the hundred steps, and get in over the roofs of the houses. Nobody will ever agree which of you threw the fire that did it. You see it go along the row of houses to the temple, and get in under the gable, where the eagles are that hold up the roof. The eagles are of very old wood. The doors of the temple are shut, and nobody has robbed it, and nobody is defending it, and it burns.\n\nSabinus stands in the court with his sword on. He is not fighting. He is not going anywhere, either. Then they are in, and all round you people begin to take off anything that has a purple stripe on it.',
  choices: [
    { label: 'Stand at the statues, with Martialis and the officers.', die: { p: 0.18, how: 'killed on the burning Capitol, at the barricade of statues' }, say: 'There are not many who do, and most of those are dead by noon. You are knocked down the steps behind the temple, under one of the triumphs, and it lies on top of you until dark and keeps off the sparks', gain: { dig: 6, health: -12, like: [['vespasian', 15, 'you fought for his brother on the Capitol']] }, record: 'fought at the barricade of statues on the burning Capitol.' },
    { label: 'Follow the temple servant.', die: { p: 0.08, how: 'caught and killed coming down from the burning Capitol' }, say: 'He has a room behind the temple, and in it there are linen robes and shaved heads: it is the feast of somebody in Egypt, and her people had been caught up here by the siege. He gives you a robe and a rattle. The boy beside you in the line has a rattle also. He is eighteen, tall, and red in the face. You go out through the middle of the German cohorts, singing. At the Velabrum the boy turns in at a door, and looks back once, to see who had been behind him', gain: { stress: 6, health: -3, like: [['vespasian', 10, 'you came down from the Capitol with his son']] }, mark: ['hill', 2], record: 'came down from the burning Capitol in a priest\'s dress, behind the young Domitian.' },
    { label: 'Stay beside Sabinus.', die: { p: 0.12, how: 'killed beside Flavius Sabinus, before the steps of the palace' }, say: 'They are both taken, he and the consul Atticus, and you with them, and brought before Vitellius on the palace steps. He would like to spare the old man. He is not asked. Afterwards the crowd wants the consul too, and Atticus says that it was he who burned the temple; and since that is just what they wish to hear, they let him live, and you beside him', gain: { dig: 6, stress: 9, like: [['vespasian', 18, 'you stood beside his brother to the end']] }, record: 'stood beside Flavius Sabinus when he was taken on the Capitol.' },
  ],
});
scene({
  id: 'hg_cap_streets', key: 'capitolium', n: [4, 5], image: '⚔', title: 'As at a Show', who: here,
  text: 'The twenty-first. Vespasian\'s men are in the city, by three gates. They are fighting for it street by street, soldiers of Rome against soldiers of Rome, and the people of Rome have come out to watch. They stand on the steps and hang from the windows. They clap. When one side gives way and a man runs into a shop, or somebody\'s doorway, they call out where he is, and have him pulled out to be finished, and then go in and take what he had on him. It is the Saturnalia, more or less. Two doors from a heap of dead there is a cook-shop with a queue.\n\nA soldier has come in at your own door. He is a German, very big, and he has lost his helmet. He puts his finger to his lips. Behind you in the street some boys have begun to call out, "In there! In there!"\n\nAnd down by the Forum there is another noise, that is coming this way. They have found somebody at the palace, in the porter\'s lodge, behind a bed.',
  choices: [
    { label: 'Tell the boys that he went over the back wall.', risk: { p: 0.2, what: 'they look for themselves', say: 'The men they fetch are in a hurry. Afterwards you have a door to mend, and a good deal to wash', gain: { health: -5, stress: 7 } }, say: 'They are disappointed in you. He sits in your kitchen for two days with his hands on his knees. He has no Latin beyond the words of command. When he goes he draws himself up in the doorway and salutes, first you, and then the cook', gain: { stress: 3, clients: 1, dig: 1 } },
    { label: 'Point.', say: 'It is one word. He looks at you. It is only that he had thought it was a house', gain: { pop: 1, stress: 8 } },
    { label: 'Leave him there, and go and see what they have found.', say: 'His hands are tied, and somebody is holding a sword under his chin so that he must look up and see his own statues falling. He was a great eater and did no one much harm on purpose. A tribune mocks him. "Yet I was your emperor once," says Vitellius; and those were the only words of his that anybody troubled to remember. It is at the Gemonian Stairs, where Sabinus lay two days ago', gain: { up: 'learning', stress: 5 } },
  ],
});
scene({
  id: 'hg_cap_stone', key: 'capitolium', n: [5, 5], image: '🪨', title: 'Everybody Pulls', who: (s) => onThrone(s, 'vespasian') && inCity(s),
  text: (s) => `The twenty-first of June, and not a cloud. They are beginning the temple again. The rubble has been carted down to the marshes, and the soothsayers have sent word that the god does not want anything altered, except that this time he would like it higher. The whole hill is tied round with ribbons. The soldiers who go in first have been picked for their names: there is a Felix, and a Victor, and two called Faustus. Then come the Vestals, with boys and girls whose fathers and mothers are both living, sprinkling spring water.\n\nHelvidius Priscus is praetor, and says the words after the priest. Then he lays hold of the ropes on the foundation stone, which is about the size of a cottage. The magistrates take hold next, and the priests, and the Senate, and the knights, and after that there is a pause, and it is seen that the ropes are very long and have been laid down the hill on purpose.${marked(s, 'hill') ? '\n\nThe last time that you were up here you were not looking at the view.' : ''}`,
  choices: [
    { label: 'Pull.', say: 'It does not feel like a stone. It feels like holding the end of something that a great many other people are also holding, and then it begins to move. A baker behind you is crying, and telling everyone that it is the dust', gain: { stress: -6, pop: 2, dig: 1 } },
    { label: 'Throw in a coin with the gold, and pull.', say: 'It must be metal that has never been in a furnace, they tell you at the edge of the pit, just as it came out of the ground. Yours has Nero on it. The priest looks the other way', gain: { money: -25, stress: -7, dig: 1 } },
    { label: 'Ask your neighbour on the rope who burned it.', say: 'It was Vitellius\' men, he says. The man behind him says that it was the others, they set light to the houses to keep them off. They discuss it over your head, pulling all the while, quite amiably, and in step', gain: { up: 'intrigue', stress: -3 } },
  ],
});
chain('custos', 'Jupiter the Guardian', 'hg_cap_custos');
scene({
  id: 'hg_cap_custos', key: 'custos', n: [1, 1], image: '🏛', title: 'In the Lap of the God', who: (s) => inCity(s) && onThrone(s, 'domitian') && marked(s, 'hill') === 2,
  text: 'You are sent for. It is the Capitol, and not the palace, and it is early. When his father was emperor there was a chapel here, on the spot where the temple servant had his room, with a small altar, and the whole story cut on the side of it in marble, so that one could see the smoke. Now he is emperor himself, and there is a temple, and it is very large.\n\nDomitian shows it to you. Inside sits Jupiter the Guardian, three times the size of life, and in the god\'s lap, about as big as a cat would be, sits Domitian. He has a beautiful colour in his face, and one does not know whether it is modesty. "You were behind me," he says. "You had a rattle." He waits. "There were some people who said that I was afraid."',
  choices: [
    { label: '"I could not see your face, Caesar. I was looking at my own feet."', check: { stat: 'oratory', dc: 11, say: 'He goes on looking at you for a while. He has very fine eyes, and does not see well. "At your feet," he says. You are not asked up there again', gain: { stress: 7, like: [['domitian', -5, 'you spoke of the Capitol']] } }, say: 'It is the first time that you have heard him laugh. "So was I," he says. Then he remembers who he is, and has you given a ring with the god on it, and not himself', gain: { dig: 4, inf: 4, like: [['domitian', 12, 'you came down from the Capitol behind me']] } },
    { label: '"You sang very well, Caesar."', say: 'He did not sing at all. You both know it. He nods, slowly, and it is the version that he tells from then on', gain: { inf: 5, stress: 3, dig: -1, like: [['domitian', 10, 'you remembered that I sang']] } },
    { label: 'Ask him what became of the temple servant.', say: 'He had not thought about it. You can see him begin to. In the spring an old man in Aricia is given a farm with a view of the lake, and never learns whom to thank, and tells everyone that it was Jupiter', gain: { dig: 3, stress: -2, clients: 1, like: [['domitian', 4, 'you asked after the temple servant']] } },
  ],
});

day({ id: 'cap_days', at: [69, 11], ready: track,
  scenes: (s) => (inCity(s) ? ['hg_cap_dagger', ...(s.pending.some((e) => e.eventId === 'fe_capitol') ? ['fe_capitol'] : []), 'hg_cap_streets'] : []),
  after: (s, seen) => { if (seen) s.flags.hgx_capitol = 1; } });
day({ id: 'cap_stone', at: [70, 5], ready: (s) => onThrone(s, 'vespasian'), scenes: (s) => (inCity(s) ? ['hg_cap_stone'] : []) });
day({ id: 'cap_custos', at: [82, 3], late: 20, ready: (s) => onThrone(s, 'domitian') && inCity(s) && marked(s, 'hill') === 2, scenes: () => ['hg_cap_custos'] });
