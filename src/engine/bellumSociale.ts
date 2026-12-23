// The allies rise (R538b): the autumn of 91 BC to the winter of 89, where the player stands. In Rome: Drusus stabbed in
// his own hall, the soldier's cloak put on for Asculum, the court of Varius, the consul's body carried in. In the army in
// Italy: the Marsi who knew you, the river Tolenus, the fire at Asculum. Sulla's march and what follows are
// engine/arcSulla.ts; an ally in the ranks chooses his side in engine/citizenship.ts socius_rising.
// Sources:
// - Drusus sending the crowd away from the dim portico of his house, the shoemaker's knife left in his thigh: Appian,
//   Civil Wars 1.36; Velleius 2.14 ("when will the Republic have a citizen like me?"); Seneca, On the Shortness of Life
//   6.1–2; Cicero, For Milo 16 (no inquiry was held).
// - Asculum, the praetor Servilius and his legate Fonteius killed in the theatre games, every Roman in the town after them:
//   Appian 1.38; Diodorus 37.12–13; Livy, Periochae 72. The soldier's cloak put on by the people: Periochae 72–73.
// - the law of Varius, the knights with drawn daggers round the voting, the trials: Appian 1.37; Valerius Maximus 8.6.4;
//   Asconius 22C; Scaurus' answer to "Varius of Sucro": Valerius Maximus 3.7.8; Quintilian 5.12.10. All other courts shut
//   for the war: Cicero, Brutus 304.
// - the consul Rutilius killed at the Tolenus, on the feast of Matuta, 11 June: Ovid, Fasti 6.563–566; Marius lower down,
//   who saw the dead come by on the water, crossed, and took the camp: Appian 1.43; Orosius 5.18.11–13. The bodies brought
//   to Rome, the mourning, and the decree that the dead be buried where they fell: Appian 1.43.
// - Marius' men and the Marsi of Pompaedius naming kinsmen and guest-friends across the lines, and the two generals
//   talking of peace and the citizenship: Diodorus 37.15.
// - Asculum besieged by Pompeius Strabo; Vidacilius, who fought his way into his own town, and his pyre in the temple:
//   Appian 1.47–48; Orosius 5.18.21; the town taken, the officers killed, and the plunder that never reached the treasury:
//   Orosius 5.18.26. Strabo's triumph on 25 December 89.
import type { GameState } from './types';
import { figure, republicStands } from './timeline';
import { LIVED } from './lived';
import { chain, commonerHere, day, inCity, inPlaceOfFight, scene, senatorHere, withArmy } from './hingeDays';
import { living } from './arcs';
import { player } from './util';

chain('socii', 'The Allies Rise', 'hg_soc_drusus');
const rep = (s: GameState): boolean => republicStands(s) && s.year < 0;
const warOn = (s: GameState): boolean => rep(s) && s.world.wars.some((w) => w.hist === 'social');
const italy = (s: GameState): boolean => withArmy('italia')(s) && !s.flags.italiaRebel;
/** the consul has been killed on the Tolenus */
const fell = (s: GameState): boolean => rep(s) && s.sflags.hwc_social_consul_dead === 'lost';
const drususFell = (s: GameState): boolean => { const d = figure(s, 'drusus'); return !!d && !d.alive && d.deathYear === -91; };

scene({
  id: 'hg_soc_drusus', key: 'socii', n: [1, 4], image: '🗡', title: 'The Shoemaker\'s Knife', who: (s) => inCity(s) && rep(s),
  text: 'Drusus is dead. You were at his house. Everybody was: he saw people from morning till night in the long portico at the back, which is badly lit, and at dusk he always sent them home. This evening he was doing that, walking down among them, when he cried out that he was struck, and fell while he was still saying it.\n\nThere was a shoemaker\'s knife in his thigh, driven in to the handle. No one saw who. There were three hundred people in the portico, and two hundred of them Italians, who had come to hear when they would be citizens. "Friends," he said, looking round at all of you, "when will the Republic have another citizen like me?" It was quite like him. The doors have been shut. Half of those inside are weeping, and the other half are trying to remember who was standing next to them.',
  choices: [
    { label: 'Hold the doors, and look at every man\'s hands.', check: { stat: 'intrigue', dc: 14, say: 'You look at sixty pairs of hands. One man has ink on his, and one has blood; but he had been holding up Drusus\' head', gain: { stress: 3 } }, say: 'You find the sheath, thrown behind a statue of an ancestor. It is new, and bought for the purpose. You take it to a praetor in the morning. There is to be no inquiry, he tells you. He does not say that there is no need of one', gain: { dig: 3, by: [['optimates', -3]], up: 'intrigue' } },
    { label: 'See the Italians out by the garden, before the crowd comes.', say: 'They go in twos and threes with their cloaks over their heads. A Marsian of some age stops at the gate and thanks you. "He was the last one who asked," he says. "Now nobody will be asking"', gain: { clients: 3, dig: 1, stress: 2 } },
    { label: 'Go home, and be able to say that you left early.', say: 'You left early. Your doorkeeper left early too. By the next day it appears that there was hardly anyone there', gain: { stress: 2, by: [['optimates', 1]] } },
  ],
});
scene({
  id: 'hg_soc_sagum', key: 'socii', n: [2, 4], image: '🛡', title: 'The Cloaks', who: (s) => inCity(s) && warOn(s),
  text: (s) => `January. It was at Asculum, at the games. A praetor called Servilius heard that the town was exchanging hostages with its neighbours, and went there and told them in the theatre what would be done to them. They killed him where he stood, then his legate, and then they shut the gates and went from house to house and killed every Roman in the place. They say what was done to the women, too, in lowered voices, and it may be only what is said.\n\nToday the whole city has put on the soldier's cloak. You had yours out of the chest last night, and it has been at the moth. ${player(s).senator ? 'The benches in the Senate are brown from wall to wall, and everyone is trying to see who has a new one.' : 'The barber has his on over his apron. There are no courts, and no business, and men are being written down by tribes in the Campus.'} The people who did this wear the same cloak. They have the same drill, and the same oaths. The Marsi say that nobody has ever triumphed over them, or without them.`,
  choices: [
    { label: 'Stand surety for the Italians in your own street.', say: 'There is a fuller from Corfinium, with a wife from the Aventine. You go with him to the aedile and put your name down under his. All that winter somebody chalks a word on your door, and somebody rubs it off before you are up', gain: { clients: 3, dig: 1, pop: -2, stress: 2 } },
    { label: 'Give your spare arms and your mule to the levy.', say: 'The man at the table is writing down freedmen. You have never seen that done before, and he sees you notice. "They have arms and legs," he says', gain: { money: -120, pop: 3, by: [['optimates', 2]] } },
    { label: 'Say that they ought to have been given what they asked.', check: { stat: 'oratory', dc: 13, say: 'You get as far as "ought". Someone behind you asks which of your people were at Asculum. None of them were, and he had a sister there', gain: { pop: -4, stress: 5 } }, say: 'You say it quietly, in your cloak, so that nobody can take you for a coward. Two old men nod. They had it from their fathers, one says, that there never was a Roman army that was not half Marsian', gain: { dig: 3, by: [['populares', 3]] } },
  ],
});
scene({
  id: 'hg_soc_varius', key: 'socii', n: [3, 4], image: '⚖', title: 'By Whose Advice the Allies Took Arms', who: (s) => inCity(s) && warOn(s),
  text: (s) => `The courts are shut for the war, all but one. The tribune Quintus Varius has set that one up. It is to find out by whose help and advice the allies took arms, and what it finds, as a rule, is somebody who has quarrelled with the knights on its benches. When the law was passed they stood round the voting with daggers drawn. Three men of great name have gone into exile already, one of them without waiting for the vote.\n\nToday it was the turn of old Scaurus, who has led the Senate since you can remember. He came leaning on two boys. Varius read out the charge. "Quintus Varius, who comes from Sucro in Spain," said Scaurus, "says that Marcus Scaurus was bribed to betray his country. Marcus Scaurus, the leader of the Senate, denies it. There are no witnesses. Which of us two, Romans, do you mean to believe?"\n\n${player(s).senator ? 'There are more senators to come. Your name was on a paper in Drusus\' house: you had dined there.' : 'You have been called too, to say who came and went at Drusus\' door. A clerk has your name on a list, and a place left beside it for what you will say.'}`,
  choices: [
    { label: 'Say that you saw nobody.', risk: { p: 0.25, what: 'they do not like the answer', say: 'You are asked it again four times, in different ways, and in the end you are fined for the tone of it', gain: { money: -400, stress: 5 } }, say: 'It is a dark portico, you say. It was always a dark portico. Varius taps with his stylus, and calls the next', gain: { dig: 3, stress: 3 } },
    { label: 'Give them a name that cannot be hurt by it.', say: 'You give them Drusus. He was generally there, you say. Even one or two of the knights laugh, and Varius looks at you as if he were measuring you for something', gain: { dig: 2, pop: 2, stress: 4 } },
    { label: 'Give them a name that they want.', say: 'It is somebody whom you have never liked. He goes by the end of the week, to Smyrna, with four mules. Next year the same court, under the same law, will try Varius himself', gain: { inf: 4, by: [['optimates', -5]], stress: 6 } },
  ],
});
scene({
  id: 'hg_soc_bier', date: [-90, 5], key: 'socii', n: [4, 4], image: '⚱', title: 'The Consul Comes Home', who: (s) => inCity(s) && fell(s),
  text: 'They have brought the consul Rutilius in from the Tolenus, where he was killed on the day of the matrons\' feast. He did not come alone. They thought it right to bring home all the men of family, and they have come in by the Esquiline Gate since the third hour, on whatever would carry them, and people are walking beside the carts and looking under the cloths.\n\nThere is a sound that you took at first for something at the cattle market. It goes from street to street, as each cart gets to its own door. By evening there is hardly a recruiting table left standing on the Campus. The Senate is sitting by lamplight on whether this should ever be done again.',
  choices: [
    { label: 'Walk with the cart that has no one beside it.', say: 'He is about twenty, and has a purple stripe, and nobody has come. You learn from the driver that his people are at Antium for the summer. You sit up with him, and in the morning they arrive', gain: { dig: 2, stress: 3, inf: 2 } },
    { label: 'Say that from now on the dead should be buried where they fall.', only: (s) => (senatorHere(s) ? null : 'You do not sit in the Senate.'), say: 'It is what everybody thinks, and nobody with a son in the army wants to be the man who says it. It is carried without a speech. A woman in the street has heard who proposed it, and spits, and then takes hold of your sleeve and holds on to it', gain: { dig: 4, by: [['optimates', 2]], pop: -2, stress: 4 }, record: 'moved that the dead of the war with the allies be buried where they fell.' },
    { label: 'Stand at the gate and give the carters wine.', only: (s) => (commonerHere(s) ? null : 'You are wanted in the Senate.'), say: 'They have been on the road for four days in this heat, and they want it more to wash with than to drink. One of them says that the lower camp won. Marius had it. Nobody in Rome has mentioned that', gain: { money: -8, pop: 2, stress: 2 } },
    { label: 'Go home and send word to someone you have in the army.', say: 'You write that all are well here and the figs are early. You read it through, and cannot think what else there is to put', gain: { stress: 1 } },
  ],
});
// ————— the army in Italy —————
chain('marsi', 'The War with the Marsi', 'hg_mar_tolenus');
scene({
  id: 'hg_mar_tolenus', date: [-90, 5], key: 'marsi', n: [1, 3], image: '⚔', title: 'What Came Down the River', who: (s) => italy(s) && fell(s),
  text: (s) => `Early summer, on the Tolenus, under the Marsian hills. ${living(s, 'marius') ? 'You are in the lower camp, with Marius. He is sixty-six and so fat that he has to be helped on to his horse, and he has been telling the consul for a month that the recruits are not ready.' : 'You are in the lower camp, with the legate, who has been telling the consul for a month that the recruits are not ready.'} The consul Rutilius has the upper camp and his own bridge, and does not care to be told.\n\nIn the middle of the morning somebody who is watering a mule calls out. There is a shield coming down the river. It is a Roman one. Then there is a man, face down, and after him so many that they catch on the piles of your bridge and turn round there, and others catch on them. Nobody on the bank says anything. ${living(s, 'marius') ? 'Marius looks at it as a farmer looks at a cloud.' : 'The legate counts under his breath.'} If the enemy is up there killing these, he says, then he is not at home. He has the trumpets blown for crossing.`,
  choices: [
    { label: 'Be the first across.', die: { p: 0.05, how: 'killed at the river Tolenus, in the war with the allies' }, say: 'There are about fifty of them in the camp over there, and the cooking fires are lit. By noon you are sitting in it, with their dinner, and the Marsi who have beaten a consul must sleep on a hill without any', gain: { renown: 5, dig: 3, health: -5 }, record: 'crossed the Tolenus under Marius and took the Marsian camp.' },
    { label: 'Get the men off the piles before the bridge goes.', say: 'You do it with boat-hooks. After the first twenty you give up looking at faces. A great many have a purple stripe on the tunic, for they were the sort who ride near a consul', gain: { regard: 4, dig: 1, stress: 6, health: -2 } },
    { label: 'Ride to the upper camp with the news that the lower one stands.', check: { stat: 'martial', dc: 10, say: 'You find the ford by falling into it, and by the time you are there a quaestor has got what is left behind the ditch, and does not need to be told anything', gain: { health: -5, stress: 3 } }, say: 'There is a quaestor there with a bandaged head who is trying to hold four miles of ditch with boys. You tell him. He makes you go round and tell each century separately', gain: { dig: 3, regard: 3, renown: 1 } },
  ],
});
scene({
  id: 'hg_mar_kin', key: 'marsi', n: [2, 3], image: '🤝', title: 'Names Across the Ditch', who: (s) => italy(s) && warOn(s),
  text: (s) => `Late summer. Two armies have been drawn up all morning on a piece of level ground, with a stream between them. Nobody has given the word. The Marsi are in the same mail as you and stand the same distance apart. The sun is behind them, and it is some time before you see that one of them, in the second rank, is Titus Vettius, ${(s.player.soldier?.enlistedYear ?? s.year) <= -94 ? 'who carried the other end of your tent for three years in Spain' : 'whose father had the stall next to your people\'s on market days, and who once held your head under a fountain'}.\n\nHe has seen you too. He calls out your name. Then someone calls from your side, and somebody answers, and in a moment it is all along the line: names, and the names of wives, and whether the old man is alive. Swords are being put away. ${living(s, 'marius') ? 'Marius has walked out in front, and a big Marsian in a crest, Pompaedius, has come out to meet him, and they are standing there talking about the citizenship, like two men at a market.' : 'The two generals have walked out between the lines, and they are standing there talking about the citizenship, like two men at a market.'}`,
  choices: [
    { label: 'Cross over, and sit down with him.', say: 'He has cheese. He asks you what there would be to stop it, if they were simply given what they had asked for. You tell him that you do not know. You sit there until the trumpet, and next month you are fighting again', gain: { stress: -8, bond: 3, up: 'learning' }, record: 'sat down with the Marsi between the lines, in the war with the allies.' },
    { label: 'Stay where you are, and shout back.', say: 'You shout for some time. He has two girls now. When the trumpet goes he makes a sign with his hand, which used to mean that the wine was finished', gain: { stress: -4, regard: 1 } },
    { label: 'Stand to your arms, and look over his head.', say: 'The centurion says well done. For the rest of your life you will now and then remember that he went on calling for quite a while', gain: { regard: 4, stress: 5 } },
  ],
});
scene({
  id: 'hg_mar_asculum', key: 'marsi', n: [3, 3], image: '🔥', title: 'The Pyre in the Temple', who: (s) => italy(s) && rep(s),
  text: 'November, a year later. Asculum, where it began, has opened its gates to Pompeius Strabo. He is a cross-eyed man, whom no one likes, and he wins.\n\nYou go in by the street that goes to the theatre. There is a temple with its doors standing open, and a smell. In the summer one of their generals, Vidacilius, who was born here, broke in through your lines with eight cohorts to save the place. When he saw that it could not be saved he had his enemies in the town put to death, and then he had a pyre built in the temple, and a dining couch set on the top. He dined on it with his friends. He passed round the wine, took poison in his own, lay down, and told them to light it. The couch has fallen through. The cups are still there.\n\nOutside they are leading the officers and the head men to be beaten and beheaded, and driving the rest out on to the road with what they have on. Everything else is for sale. Strabo is not going to mention the money in Rome.',
  choices: [
    { label: 'Take one of the cups.', say: 'It is bronze, and not very good. For years afterwards people ask why you keep it on the shelf with the silver', gain: { up: 'learning', stress: 1 } },
    { label: 'Buy at the general\'s sale.', say: 'You get a pair of oxen, a mill and eleven beds for the price of the beds. The quaestor who should be writing it down has been sent to look at a bridge', gain: { money: 350, stress: 3 } },
    { label: 'Give your bread to the people on the road.', say: 'It does not go far. An old woman takes it from you, breaks it carefully into six, and asks where you are from. When you tell her she says that she had thought so', gain: { dig: 1, stress: -2, health: -1 } },
  ],
});

day({ id: 'soc_drusus', at: [-91, 8], late: 4, ready: (s) => rep(s) && drususFell(s), scenes: (s) => (inCity(s) ? ['hg_soc_drusus'] : []) });
day({ id: 'soc_sagum', at: [-90, 0], late: 2, ready: warOn, scenes: (s) => (inCity(s) ? ['hg_soc_sagum'] : []),
  news: () => 'News from Rome: the whole city has put on the soldier\'s cloak. At Asculum the allies killed a praetor in the theatre, and then every Roman in the town.' });
day({ id: 'soc_varius', at: [-90, 3], ready: warOn, scenes: (s) => (inCity(s) ? ['hg_soc_varius'] : []),
  news: () => 'News from Rome: the tribune Varius has a court sitting to find out who advised the allies to rise. It is the only one that is open, and it finds against men the knights dislike.' });
// the battle is fought at the end of June (data/histwars.ts consul_dead), and these come when it has gone as it went: a man
// in that army who helped to win it has his own fight instead. In the ranks the scene stands for the fight.
day({ id: 'soc_bier', at: [-90, 6], late: 2, ready: fell, scenes: (s) => (inCity(s) ? ['hg_soc_bier'] : italy(s) ? ['hg_mar_tolenus'] : []), tells: /Tolenus|Rutilius/,
  after: (s, seen) => { if (seen) inPlaceOfFight(s, 'social', 'consul_dead', 'hg_mar_tolenus'); } });
day({ id: 'mar_kin', at: [-90, 8], ready: warOn, scenes: (s) => (italy(s) ? ['hg_mar_kin'] : []) });
day({ id: 'mar_asculum', at: [-89, 10], ready: rep, scenes: (s) => (italy(s) ? ['hg_mar_asculum'] : []),
  news: () => 'Asculum, where the war with the allies began, has opened its gates to Pompeius Strabo. The head men were beheaded and the rest turned out on the road. None of the money from the sale has reached the treasury.' });
// the day on the Tolenus is told by hg_mar_tolenus (engine/lived.ts)
LIVED['social.consul_dead'] = { who: (s) => italy(s) && s.year === -90 && !!living(s, 'marius') };
