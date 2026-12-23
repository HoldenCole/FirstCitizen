// The turns of the road (R542): the evening after his own verdict, the fall and the triumph of a man he belonged to, the
// evening of the Ides for Caesar's own man, and August of AD 79 for a man with something on the bay. Each was a line in
// the news. What calls them is in engine/versuraeState.ts; the monthly watch here looks for a fall and for the mountain.
//   Three slaves carried Caesar home in a litter, one arm hanging out of it: Suetonius, Julius 82. His papers and his money
// went to Antony that night: Plutarch, Antony 15. The commissioners for Campania, former consuls chosen by lot, and the
// goods of the dead who left no heirs: Suetonius, Titus 8. Ash as far as Rome: Cassius Dio 66.23. The vines of the
// mountain: Martial 4.44.
// State: flags ver_* (his own, and gone with him: successionKeys.ts). Dice only in the choices.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { opt, para, type Ctx } from './exitus';
import { lateCourt } from './bench';
import { list as acquaintances, stillAbout } from './acquaintances';
import { foesOf } from './tiroPatronus';
import { factionName } from './factionNames';
import { struckOnIdes } from './idesHand';
import { marked } from './hingeMarks';
import { hisMen, tieTo } from './versuraeState';
import { regardOf, sharedLines, type Regard } from './una';
import { seatOf } from './house';
import { onIdesRoad } from './timeline';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, addRelation, log, player, shortName } from './util';

const P = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid ?? '')];
const reg = (c: Ctx): Regard => String(c.reg) as Regard;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const inCity = (s: GameState) => s.player.inRome && !player(s).exiled && !onIdesRoad(s);
const free = (s: GameState, k: string) => Object.values(s.people).some((p) => p.alive && !p.exiled && p.hist === k);
const mine = (s: GameState, c: Ctx) => c.to === s.playerId && player(s).alive;
const poor = (n: number) => (s: GameState) => (s.player.money < n ? `You need ${n.toLocaleString('en-US')} denarii.` : null);
const sg = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
/** This man and his house think better of you, or worse. */
function he(s: GameState, p: Person | undefined, op: number, why: string, rel = 0): string {
  if (!p) return '';
  addOpinion(p, op, why);
  if (rel) addRelation(s, p.familyId, rel);
  return `${shortName(p)}'s opinion ${sg(op)}${rel ? `, his house ${sg(rel)}` : ''}`;
}
const friends = (s: GameState, c: Ctx): Person[] => String(c.by ?? '').split(',').map((id) => s.people[id]).filter((p): p is Person => !!p?.alive);
const names = (l: Person[]) => l.map(shortName).join(' and ');
const wifeOf = (s: GameState): Person | undefined => { const w = s.people[player(s).spouseId ?? '']; return w?.alive ? w : undefined; };

// ——— his own verdict ———
const absolvo: EventDef = {
  id: 'ver_absolvo', image: '⚖', title: () => 'The Evening of the Verdict', valid: mine,
  text: (s, c) => {
    const f = friends(s, c), o = P(s, c);
    return para(
      `${lateCourt(s) ? 'The prefect has read three lines from a tablet, and you are a free man.' : 'They have counted the tablets, and you are a free man.'} You find that you have been standing with your weight on one foot for some hours.`,
      `${f.length ? `${names(f)} sat on your benches in grey, where all the city could count ${f.length > 1 ? 'them' : 'him'}.` : 'You looked along your own benches this morning, and could have counted the friends on them without taking your hand out of your toga.'} ${o ? `${shortName(o)} went out by the side, and his slaves had to run to keep up with him.` : 'The man who sold them your name has already found somebody else to sell.'}`,
      'At home the door is standing open. Somebody has lit every lamp in the house.');
  },
  options: [
    opt({ label: 'Go tonight to the men who sat with you, and thank them.', labelFn: (s, c) => `Go tonight to ${names(friends(s, c)) || 'the men who sat with you'}, and give thanks.`, when: (s, c) => friends(s, c).length > 0, hint: () => 'The opinion of each +8, his house +5',
      effect: (s, c) => fx.join('You say it on the doorstep, before the torches are out. It is the kind of thing that is worth half as much in the morning', ...friends(s, c).map((p) => he(s, p, 8, 'You came to thank me on the night of the verdict', 5))) }),
    opt({ label: 'Give thanks to Jupiter before you go home.', labelFn: (s) => (s.year >= 313 ? 'Give thanks before you go home.' : 'Give thanks to Jupiter before you go home.'), hint: () => 'Stress −4, Popularity +1',
      effect: (s) => fx.join('People make way for you on the steps. This morning some of the same people made way for you in a different manner', fx.stress(s, -4), fx.popularity(s, 1)) }),
    opt({ label: 'Send your accuser word that you bear him no grudge.', when: (s, c) => !!P(s, c)?.alive, hint: () => 'His opinion +12, his house +6; Dignitas −1',
      effect: (s, c) => fx.join('He has it read to him twice, looking for the insult. There is none in it, and that keeps him awake', he(s, P(s, c), 12, 'You bore me no grudge when the court cleared you', 6), fx.dignitas(s, -1)) }),
    opt({ label: 'Have the lamps put out, and sleep.', hint: () => 'Stress −6',
      effect: (s) => fx.join('You sleep for eleven hours. When you wake you begin to prepare your defence, and then you remember', fx.stress(s, -6)) }),
  ],
};
/** somebody was at the last dinner, with a basket (exReditus.ts) */
const dined = (s: GameState): boolean => { const [y, b] = (s.sflags.exLeft ?? '').split('|'); return Number(y) === s.year && !!b; };
const damno: EventDef = {
  stage: (s, c) => (s.pending.some((p) => p.eventId === 'ruina') ? { kind: 'honour', set: 'lastdinner', step: 3, of: 4, title: 'Exile', place: 'Rome', us: friends(s, c).slice(0, 2).map((p) => p.id) } : undefined),
  id: 'ver_damno', image: '🌘', title: () => 'The Last Night', valid: (s, c) => mine(s, c) && player(s).exiled === true,
  text: (s, c) => {
    const f = friends(s, c), w = wifeOf(s), o = P(s, c);
    return para(
      'You have until morning. The law is civil about it: nobody lays a hand on you, and at every door where you used to be let in somebody is sorry that his master is not at home.',
      `${f.length ? `${names(f)} came at dusk, on foot, and stayed until the lamps were filled again.` : `Nobody ${dined(s) ? 'else ' : ''}has come. You keep hearing steps in the street, and they go by.`} ${o ? `At the house of ${shortName(o)} there is music.` : 'In the wineshops they are already telling it wrong.'}`,
      `${w ? `${w.nomen} has packed for you, and has put in the winter cloak without a word about it, so that you know how long she thinks it will be.` : 'Your people have packed for you, and have put in the winter cloak.'} There are a few hours left, and enough lamp oil for one more thing.`);
  },
  options: [
    opt({ label: 'Sit with those who came.', when: (s, c) => friends(s, c).length > 0, hint: () => 'The opinion of each +10; Stress −3',
      effect: (s, c) => fx.join('You talk about everything else. Towards morning one of them says that it is a good season for the road, and all of you agree that it is', ...friends(s, c).map((p) => he(s, p, 10, 'We sat up with you on your last night')), fx.stress(s, -3)) }),
    opt({ label: 'Write out your defence as you ought to have spoken it, and leave copies.', hint: () => 'Dignitas +2, Stress +2',
      effect: (s) => fx.join('It is much better. It has the date on it, and the thing that you thought of on the steps. A month from now men will be reading it who voted against you', fx.dignitas(s, 2), fx.stress(s, 2)) }),
    opt({ label: 'Go round the house, and give each of your people something.', need: poor(300), hint: () => '−300 denarii; Popularity +2, Stress −2',
      effect: (s) => fx.join('It takes a long time. The cook will not take his. They tell it in the street next day, and it is told as if you had done it on purpose', fx.money(s, -300), fx.popularity(s, 2), fx.stress(s, -2)) }),
    opt({ label: 'Leave before it is light, and see nobody.', hint: () => 'Nothing gained or lost',
      effect: () => 'The gate is opened for the carts at that hour, and you go out between a load of tiles and a load of empty jars.' }),
  ],
};
const accusator: EventDef = {
  id: 'ver_accusator', image: '⚖', title: (s, c) => `The House of ${P(s, c) ? shortName(P(s, c)!) : 'the Condemned'}`, valid: (s, c) => mine(s, c) && !!P(s, c)?.alive && inCity(s),
  text: (s, c) => {
    const p = P(s, c)!, w = s.people[p.spouseId ?? ''];
    return para(
      `You have won. All day people whom you hardly know have taken you by the hand, and two young men have asked you for a copy of the speech.`,
      `Your way home goes past his house, or you have let it. The door is open and there is a cart outside. ${w?.alive ? `His wife ${w.nomen} is standing in the road, telling the carters how to rope a chest, and her voice is quite steady.` : 'An old slave is standing in the road, telling the carters how to rope a chest.'} ${shortName(p)} comes out with a small box that he will not give to anyone to carry. He sees you.`,
      sharedLines(s, p, 1, 'you had him condemned'));
  },
  options: [
    opt({ label: 'Stand aside for the cart, and bow to him.', hint: () => 'His opinion +15, his house +10; Popularity −1',
      effect: (s, c) => fx.join('He considers it. Then he bows too, as well as he can with the box. Somebody across the street says that you are neither of you men', he(s, P(s, c), 15, 'You bowed to me on the day I went', 10), fx.popularity(s, -1)) }),
    opt({ label: 'Tell him that it was the case, and not the man.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 9))}: his opinion +20; otherwise his opinion −5 and Stress +2`,
      effect: (s, c) => (chance(s, fx.checkChance(s, 'oratory', 9)) ? fx.join('"I know," he says. "I would have done it better." It is very nearly a joke, and he takes it away with him', he(s, P(s, c), 20, 'You told me to my face that it was the case and not the man'))
        : fx.join('"It was the man who has to go," he says', he(s, P(s, c), -5, 'You made me a speech on my own doorstep'), fx.stress(s, 2))) }),
    opt({ label: 'Go home by another street, and have the speech copied.', hint: () => 'Influence +2, Stress +1',
      effect: (s) => fx.join('It is copied forty times. In every copy he is the man of the third paragraph, and nobody has a box in his hands', fx.influence(s, 2), fx.stress(s, 1)) }),
  ],
};

// ——— the man he belonged to ———
const TIE: Record<string, string> = { patronus: 'You are one of his men, and everybody knows it.', magister: 'You are the young man who used to walk behind him, and there are people who remember it.', alumnus: 'You brought him forward yourself, and gave your word for him.' };
const ruina: EventDef = {
  id: 'ver_ruina', image: '🚪', title: (s, c) => `The Fall of ${P(s, c) ? shortName(P(s, c)!) : 'a Friend'}`, valid: (s, c) => mine(s, c) && !!P(s, c)?.alive && P(s, c)!.exiled === true,
  text: (s, c) => {
    const p = P(s, c)!, here = inCity(s);
    const how = { loved: 'He has asked for nobody. He would not like it to be said that he had asked.', neglected: 'You had not been to his house since the summer before last. The doorkeeper would have to ask your name.', wronged: 'He will think that you are glad. You have been trying to find out whether he is right.' }[reg(c)];
    return para(
      here ? `${shortName(p)} is condemned, and must leave Rome. He goes tonight. Yesterday there were litters standing all down his street, and today you could lead a horse through it.`
        : `${shortName(p)} is condemned, and has left Rome. ${player(s).exiled ? 'You know the road, and the first inn, and what he will be thinking when he gets there.' : 'By the time that the letter finds you he will be across the sea.'}`,
      `${TIE[String(c.tie)] ?? ''} ${sharedLines(s, p, 2)} ${how}`);
  },
  options: [
    opt({ label: 'Walk with him to the gate.', when: inCity, hint: (s, c) => `His opinion +25, his house +12, Dignitas +1; ${factionName(s, foesOf(s, P(s, c)!.faction))} −4`,
      effect: (s, c) => fx.join('It is not far. He talks about the price of mules. At the gate he gives you his hand, and holds on to yours for as long as it takes a cart to go by', he(s, P(s, c), 25, 'You walked with me to the gate', 12), fx.dignitas(s, 1), fx.standing(s, foesOf(s, P(s, c)!.faction), -4)) }),
    opt({ label: 'Send him money for the road.', need: poor(1_000), hint: () => '−1,000 denarii; his opinion +15, his house +6',
      effect: (s, c) => fx.join('It goes by a man who does not say whose it is. A week later you have two lines with no name to them either: "It came. I shall buy a better mule"', fx.money(s, -1_000), he(s, P(s, c), 15, 'You sent me money for the road', 6)) }),
    opt({ label: 'Write to him that you did him wrong, and would mend it.', when: (_s, c) => reg(c) === 'wronged', hint: () => 'His opinion +18, Stress −3, Dignitas −1',
      effect: (s, c) => fx.join('He answers that it is a strange week to get such a letter, and that he has read it more often than the sentence', he(s, P(s, c), 18, 'You owned to the wrong you did me when I was down'), fx.stress(s, -3), fx.dignitas(s, -1)) }),
    opt({ label: 'Be seen elsewhere.', labelFn: (s) => (inCity(s) ? 'Be seen elsewhere.' : 'Let the letter lie, and answer the others.'), hint: (s, c) => `His opinion −20, his house −6; ${factionName(s, foesOf(s, P(s, c)!.faction))} +2`,
      effect: (s, c) => fx.join('Nobody reproaches you with it. Several men tell you, without being asked, that they were elsewhere too', he(s, P(s, c), -20, 'You were not to be found when I fell', -6), fx.standing(s, foesOf(s, P(s, c)!.faction), 2)) }),
  ],
};
const triumphus: EventDef = {
  id: 'ver_triumphus', image: '🏛', title: (s, c) => `${P(s, c) ? shortName(P(s, c)!) : 'Your Friend'} in the Chariot`, valid: (s, c) => mine(s, c) && !!P(s, c)?.alive && !P(s, c)!.exiled && inCity(s),
  text: (s, c) => {
    const p = P(s, c)!;
    const part = { patronus: 'There is a place for you among his men, behind the chariot and in front of the soldiers, and a clean toga is laid out.', magister: 'You used to walk three steps behind this man to the Forum. Today it would be some three hundred, with his sons and his officers in between.', alumnus: 'You taught this man to stand up straight when he spoke. He is standing up very straight now.' }[String(c.tie)] ?? '';
    const eye = { loved: 'His people say that he has asked twice whether you would be there.', neglected: 'You had to send to his house to ask at what hour it began.', wronged: 'If he looks for any face in the crowd, it will be for yours, and not from kindness.' }[reg(c)];
    return para(`Today ${shortName(p)} rides in triumph. The street has been full since before it was light. The soldiers are singing something about his teeth, which is their right for one day, and the slave behind him is saying what the slave always says.`, `${part} ${sharedLines(s, p, 1)} ${eye}`);
  },
  options: [
    opt({ label: 'Walk behind the chariot.', hint: (s, c) => `His opinion +12, Dignitas +1; ${factionName(s, foesOf(s, P(s, c)!.faction))} −2`,
      effect: (s, c) => fx.join('The dust is considerable. All the way up the Sacred Way people look at him, and then along the line to see who belongs to him, and you see them find you', he(s, P(s, c), 12, 'You walked behind my chariot'), fx.dignitas(s, 1), fx.standing(s, foesOf(s, P(s, c)!.faction), -2)) }),
    opt({ label: 'Stand treat to his soldiers when it is over.', need: poor(800), hint: () => '−800 denarii; his opinion +8, Popularity +2',
      effect: (s, c) => fx.join('They drink to him, and to you, and to a mule that did not live to see it. By midnight you know a good deal about the campaign that was not in his letters', fx.money(s, -800), he(s, P(s, c), 8, 'You stood treat to my soldiers'), fx.popularity(s, 2)) }),
    opt({ label: 'Watch from the crowd, where he will not see you.', hint: () => 'Stress −2',
      effect: (s) => fx.join('He goes by quite close. Under the red paint he looks like a man who is trying to remember whether he left a lamp burning', fx.stress(s, -2)) }),
    opt({ label: 'Stay at home, and say why if you are asked.', hint: (s, c) => `His opinion −10; ${factionName(s, foesOf(s, P(s, c)!.faction))} +2`,
      effect: (s, c) => fx.join('You can hear it from the garden, like the sea. You are asked', he(s, P(s, c), -10, 'You stayed at home on the day of my triumph'), fx.standing(s, foesOf(s, P(s, c)!.faction), 2)) }),
  ],
};

// ——— the evening of the Ides ———
const idus: EventDef = {
  id: 'ver_idus', image: '🕯', title: () => 'One Arm Hanging Down', valid: (s, c) => mine(s, c) && !!P(s, c) && !P(s, c)!.alive,
  text: (s, c) => {
    const p = P(s, c)!, here = inCity(s), struck = struckOnIdes(s), held = player(s).senator !== true;
    if (!here) return para(`The man who brings it has killed a horse on the way: Caesar is dead, stabbed in the Senate on the Ides. He says that three slaves carried him home in a litter, with one arm hanging down over the side, because the rest had run.`, `You were one of his men. ${sharedLines(s, p, 2)}`, seatOf(s) === 'camp' ? 'The soldiers have it already. They are standing about between the tents and not talking, and when you come out they all look at you.' : 'You read the letter again, to see whether it says who holds the city. It does not.');
    return para({ 1: 'You have washed your hands twice. The pole has left a mark on your shoulder, and it is still a good deal lower than the other one. You had not known that he was so light.', 2: 'You came down from the Capitol when it got dark, by the back way. Down here they are all telling each other how three slaves carried him home, with one arm hanging down over the side. You had stepped over that arm.', 3: 'You have the petitions in front of you, eighteen of them, in a neat heap. You saw the three slaves take him up, and you see it again whenever you stop reading: it is the arm, mostly.', 4: 'You did not wait to see him moved. Your doorkeeper has had it from the baker, and tells you through the bar: three slaves, and a litter that wants four, and one arm hanging down over the side.' }[marked(s, 'hall')] ?? 'Nobody would touch him. He lay there until the afternoon, and then three slaves put him in a litter and took him home through the empty streets, with one arm hanging down over the side.', `You were one of his men. ${sharedLines(s, p, 2)} ${struck ? (held ? 'You had the door shut with your shoulder when he called out, and you know the voice.' : 'It is on your cuff. You did not know that until you got home and saw your doorkeeper looking at it.') : { loved: 'He once stopped in the middle of a letter to a king, to ask you how your cough was.', neglected: 'You had been meaning to ask him for something, and now you cannot remember what it was.', wronged: 'He had forgiven you. He forgave a great many people, and some of them were there today.' }[reg(c)]}`, `His house is dark, but for one window. On the Capitol there are torches, where ${struck ? 'the others are' : 'the men who did it are'} sitting among their hired gladiators and waiting for somebody to come up and cheer.${struck ? ' You said that you would only be an hour.' : ''}`);
  },
  options: [
    opt({ label: 'Go to his house, to Calpurnia.', labelFn: (s) => (marked(s, 'hall') === 1 ? 'Go back to his house. She had nobody with her.' : 'Go to his house, to Calpurnia.'), when: (s) => inCity(s) && !struckOnIdes(s), hint: (s) => `${factionName(s, 'populares')} +5, ${factionName(s, 'optimates')} −4, Stress +2`,
      effect: (s) => fx.join(`${marked(s, 'hall') === 1 ? 'She knows you again by the shoulder: there is something on it. She' : 'She'} is giving orders about water and linen. ${free(s, 'antony') ? 'Antony' : 'A man of the consul\'s'} is there, and there are men carrying boxes of papers out to his litter. "Stay," she says to you, "until they have gone. Then somebody will have seen it who did not take anything"`, fx.standing(s, 'populares', 5), fx.standing(s, 'optimates', -4), fx.stress(s, 2)) }),
    opt({ label: 'Go up to the Capitol, and see their faces.', labelFn: (s) => (struckOnIdes(s) ? 'Go back up to the Capitol, to the others.' : 'Go up to the Capitol, and see their faces.'), when: inCity, hint: (s) => `${factionName(s, 'optimates')} +5, ${factionName(s, 'populares')} −5`,
      effect: (s) => fx.join(`${free(s, 'brutus') ? 'Brutus' : 'One of them'} has cut his hand, and somebody has bound it up with a strip of purple. ${struckOnIdes(s) ? 'They had counted, and found one missing' : 'They are pleased to see you, more than you had expected'}. They ask you what people are saying in the streets. There is nobody in the streets`, fx.standing(s, 'optimates', 5), fx.standing(s, 'populares', -5)) }),
    opt({ label: 'Bar the door, and burn his letters to you.', labelFn: (s) => (inCity(s) ? 'Bar the door, and burn his letters to you.' : 'Burn his letters to you before the next rider comes.'), hint: () => 'Stress +3; nobody will find your name with his',
      effect: (s) => fx.join('He wrote as he spoke, with nothing in it that could be left out. You read each of them before it goes in, and it is nearly light when you finish', fx.stress(s, 3)) }),
    opt({ label: 'Tell the soldiers what he was.', labelFn: () => 'Say aloud what he was, to whoever will listen.', when: (s) => !inCity(s), hint: () => 'Dignitas +1, Popularity +1, Stress −1',
      effect: (s) => fx.join('It is short, and it is not a good speech. An old man who was with him in Gaul finishes one of the stories for you, because you have it wrong', fx.dignitas(s, 1), fx.popularity(s, 1), fx.stress(s, -1)) }),
  ],
};

// ——— the mountain ———
const has = (s: GameState, type: string) => s.player.properties.find((p) => p.type === type);
const oldSoldier = (s: GameState) => acquaintances(s).find((a) => a.kind === 'centurion' && stillAbout(s, a));
/** What he has under the mountain: his villa at Baiae, vines in Campania, or an old centurion in the colony there. */
export const onTheBay = (s: GameState): 'villa' | 'vineyard' | 'friend' | undefined => (has(s, 'villa') ? 'villa' : has(s, 'vineyard') ? 'vineyard' : oldSoldier(s) ? 'friend' : undefined);
const consular = (s: GameState) => player(s).offices.some((o) => o.office === 'consul');
const vesuvius: EventDef = {
  id: 'ver_vesuvius', image: '🌋', title: () => 'Ash', valid: (s, c) => mine(s, c) && s.year === 79,
  text: (s, c) => {
    const w = String(c.what);
    return para(
      inCity(s) ? 'For two days the sun has been the colour of a copper pan, and there is something on the sills that is not dust. Then people begin to come up the Appian Way with cushions tied on their heads.' : 'The letter is from Rome, and grey sand runs out of the fold when you open it.',
      'It is the mountain behind Pompeii, the one with vines to the top of it. It has burst. Pompeii is gone, and Herculaneum, and the sea ran back from the shore and left the fish lying.',
      w === 'villa' ? 'Your villa is across the bay, at Baiae. The steward writes that the walls are standing, and that he has had forty people sleeping in the dining room since it happened. He does not know who they are. He asks what he is to do with them.'
        : w === 'vineyard' ? 'You have vines in Campania. The bailiff writes that this year\'s grapes are under ash to the depth of a man\'s hand, and that he had a brother in Pompeii. He writes about the grapes first.'
        : `${String(c.name ?? 'The old centurion')} has his land down there. There is nothing from him. There is nothing from anyone on that side.`);
  },
  options: [
    opt({ label: 'Take them in, and feed them until spring.', labelFn: (_s, c) => (c.what === 'villa' ? 'Let them stay, and feed them until spring.' : 'Send carts, with bread and blankets, and money for whoever is left.'), need: poor(2_500), hint: () => '−2,500 denarii; Popularity +5, Dignitas +1, Stress −2',
      effect: (s, c) => fx.join(c.what === 'friend' ? 'The carts come back in twelve days with nine people on them. The third is your centurion, sitting very upright, with somebody\'s child asleep on his knees' : 'By winter some of them have found a cousin at Capua or Naples. Those who have not have mended your roof, and planted something', fx.money(s, -2_500), fx.popularity(s, 5), fx.dignitas(s, 1), fx.stress(s, -2)) }),
    opt({ label: 'Offer yourself for the commission that is to rebuild the towns.', when: consular, hint: () => 'Dignitas +4, Influence +2, Stress +5',
      effect: (s) => fx.join('It is drawn by lot among the former consuls, and nobody complains when your name comes out. You spend a month walking over roofs. What belonged to the dead who left no heirs is to pay for the living, and there is a great deal of it', fx.dignitas(s, 4), fx.influence(s, 2), fx.stress(s, 5)) }),
    opt({ label: 'Go down yourself, and look.', when: (s) => inCity(s) && !s.player.command, hint: () => '15% the air makes you ill: Health −8; otherwise Popularity +2, Stress +2',
      effect: (s) => (chance(s, 0.15) ? fx.join('There is no road after Nuceria, only a grey field, and the smell. You cough for a month', fx.health(s, -8)) : fx.join('There is no road after Nuceria, only a grey field with the tops of some trees in it. A man is walking up and down on it, counting his steps from one of the trees. He is looking for his street', fx.popularity(s, 2), fx.stress(s, 2))) }),
    opt({ label: 'Send to know what you have lost, and wait.', hint: () => 'Stress +1',
      effect: (s) => fx.join('The answer comes in a month. It is a list, and it is quite short', fx.stress(s, 1)) }),
  ],
};
for (const e of [absolvo, damno, accusator, ruina, triumphus, idus, vesuvius]) EVENTS[e.id] = e;

/** Each month, after the famous men's days: one of his men has fallen, or the mountain has burst. */
export function versuraeMonthly(s: GameState): void {
  const me = player(s);
  if (s.gameOver || !me?.alive) return;
  // AD 79, August. Where the days of the Flavians are not told (engine/imperialBeats.ts), the mountain bursts all the same.
  if (s.year === 79 && s.month === 7 && s.flags.ver_ash === undefined) {
    s.flags.ver_ash = 1;
    if (!s.log.some((l) => l.year === 79 && l.text.startsWith('Vesuvius erupts'))) log(s, 'Vesuvius erupts. Pompeii and Herculaneum vanish under ash and fire.', 'politics');
    const what = onTheBay(s);
    if (what === 'friend') s.sflags.ashSoldier = oldSoldier(s)!.name;
    if (what) s.pending.push({ eventId: 'ver_vesuvius', ctx: { to: s.playerId, what, ...(what === 'friend' ? { name: oldSoldier(s)!.name } : {}) } });
  }
  for (const p of hisMen(s)) {
    const key = `ver_ex_${p.id}`;
    if (!p.exiled) { delete s.flags[key]; delete s.flags[`ver_told_${p.id}`]; continue; }
    if (s.flags[key] !== undefined) continue;
    s.flags[key] = s.year;
    // the man he is following now has his own scene in Rome (tiroPatronus.ts tiro_exile), and the man he condemned himself had it at the trial
    if ((s.sflags.tiroPatron === p.id && inCity(s)) || (p.opMods ?? []).some((m) => /^You had him condemned/.test(m.r)) || s.pending.some((e) => e.eventId === 'ver_ruina' || (e.eventId === 'tiro_exile' && e.ctx.pid === p.id))) continue;
    s.flags[`ver_told_${p.id}`] = s.year; // his pupil has had the day: engine/tiroPatronus.ts does not tell it again (R601)
    s.pending.push({ eventId: 'ver_ruina', ctx: { to: s.playerId, pid: p.id, tie: tieTo(s, p) ?? 'magister', reg: regardOf(s, p) } });
    if (s.sflags.dynastOf === p.id) { delete s.sflags.dynastOf; delete s.flags.dynastLedger; }
  }
}
