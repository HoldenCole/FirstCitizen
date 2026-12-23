// The summer of Titus at Jerusalem, AD 70, for the men who were there (R538b): an officer on the legate's staff or a
// soldier of the army of Syria and Judaea. Five days of it: the first wall in May, the ring and the famine in July, the
// council and the fire in August, the upper city in September. For a man in Rome, the triumph of June 71. The choices are
// what a tribune or a soldier could do there; the Temple burns.
// Sources: Josephus, who stood beside Titus.
// - the watchmen crying "the son is coming" at the white stones, and the Romans blackening them; the first wall, after
//   fifteen days, on the seventh of Artemisius: Jewish War 5.269–273, 5.299–302. Josephus calling to the walls, struck by a
//   stone: 5.361–420, 5.541–547. Titus within reach of capture on his first ride round: 5.54–66.
// - the crucified, five hundred a day and more, in one posture and another for a jest, until there was no room for the
//   crosses: 5.446–451; the ring of thirty-nine stades in three days: 5.499–511; the deserters cut open for the gold they
//   had swallowed, two thousand in one night, and Titus' anger: 5.548–561.
// - the council: Tiberius Alexander, Cerialis, Lepidus, Frigius, Fronto Haterius, Marcus Antonius Julianus: 6.236–243 (a
//   later writer, Sulpicius Severus, Chronicle 2.30.6–7, has Titus himself for burning it). The tenth of Lous, the
//   soldier lifted by a comrade to the golden window: 6.250–253; Titus from his tent, unheard, the centurion Liberalis
//   with his staff: 6.254–266; the gold so much that in Syria it fell to half its price: 6.317; the six thousand on the
//   last portico: 6.283–285.
// - the upper city, the houses full of the dead: 6.392–408; the towers left standing: 6.409–413, 7.1–2; the crowns, the
//   neck-rings and the raised men called up by name: 7.13–16; the Fifteenth and the Tenth: 7.17.
// - the triumph: 7.121–157: the emperors at the temple of Isis, the staging three and four storeys high, the table, the
//   lampstand and the Law, Simon son of Giora, the shout from the Forum.
import type { GameState } from './types';
import { isAlive, isFree, onThrone } from './timeline';
import { LIVED } from './lived';
import { chain, day, inCity, inPlaceOfFight, scene, withArmy, inRanks } from './hingeDays';


chain('templum', 'The Fire in the Temple', 'hg_tem_wall');
const camp = withArmy('syria');
const ranks = inRanks('syria');
const titus = (s: GameState): boolean => isAlive(s, 'titus') && isFree(s, 'titus');
const siege = (s: GameState): boolean => titus(s) && s.world.wars.some((w) => w.hist === 'jewish') && s.sflags.hwc_jewish_jerusalem === undefined;
const there = (s: GameState): boolean => camp(s) && titus(s);

scene({
  id: 'hg_tem_wall', key: 'templum', n: [1, 5], image: '🏰', title: 'The Son Is Coming', who: there,
  text: 'May. Four legions sit before Jerusalem, and the engines of the Tenth throw stones of a talent\'s weight four hundred paces. The stones are white. The men on the wall can see each one leave the arm, and they have a joke about it: they shout "The son is coming!" and lie down, and it goes over.\n\nAn old centurion has had the stones blacked, and since yesterday nobody shouts. The ram is at the first wall, a big one that the defenders themselves call the Conqueror. Below the towers a man in a Jewish cloak and a Roman officer\'s boots is calling up to them in their own language to think of the Temple. It is Josephus, who held Jotapata against Vespasian and then told him he would be emperor. They are throwing things at him.',
  choices: [
    { label: 'Go in with the storming party when the wall goes.', die: { p: 0.04, how: 'killed at the first wall of Jerusalem' }, say: 'It gives on the fifteenth day, in the grey of the morning, when most of its guard have gone off to sleep farther in. You are through before you have had time to be afraid. There are two more walls', gain: { renown: 4, dig: 3, health: -4 } },
    { label: 'Carry a shield over Josephus while he talks.', say: 'He talks for an hour, with history in it. A stone gets past your shield and lays him out, and there is a great cheer from inside. When he can sit up he asks you whether you thought the part about King Zedekiah was too long', gain: { up: 'learning', like: [['titus', 4, 'you kept his Josephus alive']] } },
    { label: 'Work the engines with the men of the Tenth.', say: 'It is mostly rope. A good crew can put four stones into the same window. In the evening you find that you have been counting the people in it', gain: { regard: 3, up: 'martial', stress: 4 } },
  ],
});
scene({
  id: 'hg_tem_ring', key: 'templum', n: [2, 5], image: '⛓', title: 'Thirty-nine Stades', who: there,
  text: 'July. Titus has shut the city in. The whole army built the wall, each legion trying to beat the next: thirty-nine stades of it, with thirteen forts, in three days. Now nothing goes in, and the only thing that comes out is people. They go down into the ravines at night to look for grass. Those who are caught with a weapon are crucified in sight of the walls. There were five hundred some days. The men who did the nailing were bored, and did it in different attitudes. They have stopped now for want of wood.\n\nThis morning you find a crowd at the end of the Syrian lines. A deserter came over, and was seen picking gold coins out of his own dung: they swallow them before they jump. By now the whole camp believes that all of them are full of gold. There are two men with knives, and a queue of deserters who have been told that they are waiting for bread.',
  choices: [
    { label: 'Get the deserters away to headquarters, by force if need be.', check: { stat: 'martial', dc: 10, say: 'You take a knife across the forearm from a man who is supposed to be on your side, and get eleven of them away. There were sixty', gain: { health: -8, stress: 5, dig: 1 } }, say: 'You walk into the middle of it shouting numbers, as if you had been sent to count them, and march the whole queue off in step. When they are out of sight some of them sit down in the road and cannot be got up', gain: { dig: 4, stress: 3, clients: 2 }, record: 'brought the deserters of Jerusalem out of the hands of the Syrians.' },
    { label: 'Go straight to Titus with it.', say: 'He has the captains of the auxiliaries fetched, and he shouts so that you hear it two tents off. It will be death, he says, for any man found at it. It is done more quietly after that', gain: { stress: 2, dig: 1, like: [['titus', 5, 'you told him what the Syrians were doing']] } },
    { label: 'Buy what comes out of it, cheap.', say: 'The man with the knife is glad to have silver, which nobody asks about. You wash the coins twice', gain: { money: 700, stress: 8, dig: -1 } },
  ],
});
scene({
  id: 'hg_tem_council', key: 'templum', n: [3, 5], image: '🏛', title: 'What Is to Be Done with It', who: there,
  text: (s) => `August. ${s.player.soldier ? 'You are on guard at the general\'s tent, on the side where the leather is thin.' : 'You stand at the back of the general\'s tent, where the younger officers stand.'} The outer porticoes are burned. The gates of the inner court have been set alight, and the silver on them ran. There is only the house itself left, and tomorrow the army goes in.\n\nTitus has asked his six chief men what is to be done with it. Tiberius Alexander, who was prefect of Egypt and born a Jew, speaks low. One says to burn it by the law of war: they will never stop rebelling while it stands and they can come to it from the whole world. Another says to spare it if they come out of it, and burn it if they fight from it. It would be a fortress then and no temple. Titus says that he does not make war on buildings, and that it would be Rome\'s loss. He has given orders that it is to be saved. He looks tired.${s.player.soldier ? ' As he comes out he asks you, as he might ask a dog, what you think.' : ' Then he asks if anyone else has something to say.'}`,
  choices: [
    { label: 'Say that it ought to stand.', say: 'He nods, as he would to a remark about the weather, and tells the legates to have the fires in the outer court put out in the morning', gain: { dig: 1, like: [['titus', 4, 'you spoke for sparing the Temple']] } },
    { label: 'Say that it will burn, whatever is ordered.', say: '"Why?" he says. You tell him what the men have been saying at the fires for four months. He looks at you a good deal longer than you like. "Then see that you are standing by me when it does," he says', gain: { stress: 3, like: [['titus', 5, 'you told him the truth before the assault']] } },
    { label: 'Say nothing, and count the gold plates you can see from here.', say: 'There are spikes of gold along the whole of the roof, to keep the birds from sitting on it. At sunrise nobody can look straight at that side of it', gain: { stress: -1 } },
  ],
});
const fireText = 'You are asleep in the heat of the day when somebody runs past shouting. They had come out against the men who were putting out the fires, and were driven back, and our men went in after them as far as the house. Then one soldier, whom nobody had ordered, got up on another\'s back, with a burning piece of wood in his hand, and put it in at a little golden window on the north side.\n\nTitus runs there just as he is, from his bed, with the generals behind him, and the legions behind them in no order at all. He shouts, and he waves his arms. You are near enough to see his mouth move. Men go by him with straw in their arms and call to each other that they cannot hear what Caesar is saying. He has told a centurion of his spearmen, Liberalis, to use his stick on them. The centurion is using it. There is a door standing open, and inside it everything that you can see is gold.';
scene({
  id: 'hg_tem_fire', key: 'templum', n: [4, 5], image: '🔥', title: 'The Tenth of Lous', who: there, text: fireText,
  choices: [
    { label: 'Fight the fire, with whoever will help you.', check: { stat: 'stewardship', dc: 14, say: 'You get four men and some skins of water. While you are at the window somebody behind you has got inside, and pushed a brand between the hinges of the inner door. There is a flash, and that is all', gain: { health: -10, stress: 5, dig: 1 } }, say: 'You keep the north side of it wet for the length of an hour, and priests come out by it, twenty or thirty, before the inner door goes up behind them. Then nobody could have kept anything', gain: { dig: 5, health: -8, stress: 3, like: [['titus', 6, 'you fought the fire in the Temple']] }, record: 'fought the fire in the Temple at Jerusalem, and could not put it out.' },
    { label: 'Go in, and see it while it is there.', say: 'You stand inside with Titus for as long as anyone could. It is a high room. There is a table, and a lamp with seven arms, and a curtain with the sky worked on it. Beyond the curtain there is nothing. On the way out you see that you have a gold spoon in your hand', gain: { up: 'learning', money: 300, stress: 4 }, record: 'stood in the Temple at Jerusalem while it burned.' },
    { label: 'Take what you can carry.', risk: { p: 0.25, what: 'the roof comes down near you', say: 'There is a noise overhead like a wagon on a bridge. You come out without your eyebrows and without the bowl', gain: { health: -14 } }, say: 'Everyone has some. By the winter there will be so much of it for sale in Syria that a pound of gold will fetch half of what it did. You do not know that yet, and you run with your shield full', gain: { money: 1_500, stress: 6 } },
    { label: 'Get people down off the last portico.', die: { p: 0.05, how: 'killed in the burning of the Temple at Jerusalem' }, say: 'There are thousands on it, women and children most of them. A prophet told them to go up there today and wait for a sign. You get a ladder to one end and shout, and some come down it. Then the men behind you set light to the other', gain: { dig: 3, health: -6, stress: 9, clients: 1 }, record: 'brought some down from the last portico of the Temple at Jerusalem.' },
  ],
});
scene({
  id: 'hg_tem_upper', date: [70, 8], key: 'templum', n: [5, 5], image: '🏆', title: 'Called Up by Name', who: there,
  text: 'September. The last of the city was the upper town, and on the eighth of the month they went in there, and there was nobody on the wall. They went into the houses for the plunder and came out again without touching it. Every room was full of the dead of the famine, whole families, lying as they had been put.\n\nNow the walls are being taken down to the ground, except three towers that Titus wants left, so that people may see what sort of city it was. He has had a platform built in the middle of the old camp. He thanks the army. Then he has a list read out, and as each man\'s name is called he comes up, and Titus puts on his head a crown of gold, or gives him a little spear or a neck-ring, and speaks to him as if he knew him. They are getting near your letter.',
  choices: [
    { label: 'Go up when you are called, and take it.', say: 'He does know you. He says a thing about the summer that nobody else could have told him. After that there are two oxen for every tent, and for three days nobody is sober', gain: { dig: 4, renown: 4, money: 250, stress: -6 }, record: 'was crowned by Titus before the army at Jerusalem.' },
    { label: 'Ask that it be given to a man who died.', say: 'He asks the name, and how it was. There is some trouble over whether the list can be altered. In the end the clerk reads it out, and nobody comes up, and it is very quiet for a moment', gain: { dig: 2, regard: 3, bond: 6, clients: 2, like: [['titus', 4, 'you gave up your crown to a dead man']] }, record: 'gave up his crown before Jerusalem to a dead comrade.' },
    { label: 'Ask for a prisoner instead.', say: 'You have your pick of ninety-seven thousand. You choose a boy who can write. He does not speak for a month. Then he tells you, in good Greek, that your clerk is robbing you', gain: { stress: 1, up: 'stewardship', dig: 1 } },
  ],
});
// ————— the triumph, for a man in Rome —————
const flaviansReign = (s: GameState): boolean => onThrone(s, 'vespasian') && isAlive(s, 'titus');
scene({
  id: 'hg_tem_triumph', key: 'templum', n: [1, 1], image: '🏺', title: 'The Table and the Lampstand', who: (s) => inCity(s) && flaviansReign(s),
  text: 'June. The emperor and his elder son slept last night by the temple of Isis, outside the walls, and at first light they came out in purple, with laurel on their heads. There is not a place left in the city to put your feet. Between the crowds the staging goes by, three and four storeys high, so that you feel for whoever is underneath it: a town with its wall coming down, a river running through burning country, and on each one the captured captain, sitting just as he was taken.\n\nThen, at the end of the spoils, men carry past a table of gold, and a lampstand with seven branches like the prongs of a fish-spear, and last of all a roll, which is the Jews\' law. The procession has halted. Everyone is waiting. In a corner of the Forum they are putting a rope on a man called Simon, and it is not lucky to go on till word comes that he is dead.',
  choices: [
    { label: 'Shout with the rest when the word comes.', say: 'It is a shout you feel in your teeth. There is meat for everybody afterwards. The men in the wine-shops are saying that all this gold is to be turned into something, and that it will be built where Nero had his lake', gain: { stress: -5, pop: 1 } },
    { label: 'Get close enough to see what is written on the roll.', say: 'You cannot read it. The man next to you can. He says it under his breath, from the right to the left, and when he sees you looking he stops and says that he is from Alexandria, and in linen', gain: { up: 'learning' } },
    { label: 'Ask a soldier in the line what it was like.', say: 'He is singing something about Vespasian\'s way with money, as they are allowed to today. He stops. "Hot," he says. After a bit he adds that there was a great deal of smoke, and starts to sing again', gain: { stress: 2, dig: 1 } },
  ],
});

day({ id: 'tem_wall', at: [70, 4], ready: siege, scenes: (s) => (there(s) ? ['hg_tem_wall'] : []),
  news: () => 'Titus has begun the siege of Jerusalem with four legions. The city has three walls, and he is through the first.' });
day({ id: 'tem_ring', at: [70, 6], ready: siege, scenes: (s) => (there(s) ? ['hg_tem_ring'] : []) });
day({ id: 'tem_fire', at: [70, 7], ready: siege, scenes: (s) => (there(s) ? ['hg_tem_council', 'hg_tem_fire'] : []),
  after: (s, seen) => { if (seen) s.flags.hgx_templum = 1; } });
// the city falls in September; the soldier who has been through all of it is not sent through the breach once more
day({ id: 'tem_upper', at: [70, 9], late: 3, ready: (s) => titus(s) && s.sflags.hwc_jewish_jerusalem === 'won', scenes: (s) => (there(s) && s.flags.hgx_templum ? ['hg_tem_upper'] : []), tells: /Jerusalem/,
  after: (s, seen) => { if (seen && ranks(s)) inPlaceOfFight(s, 'jewish', 'jerusalem', 'hg_tem_upper'); } });
day({ id: 'tem_triumph', at: [71, 5], ready: flaviansReign, scenes: (s) => (inCity(s) ? ['hg_tem_triumph'] : []),
  news: () => 'News from Rome: Vespasian and Titus have triumphed together over the Jews, in one chariot after the other. The golden table and the lampstand of the Temple were carried through the Forum, and their captain Simon was put to death at the end of it.' });
// the end of the siege is told by hg_tem_upper to a man who has seen the fire (engine/lived.ts)
LIVED['jewish.jerusalem'] = { who: (s) => there(s) && !!s.flags.hgx_templum };
