// Cannae for the man who rode out with the eight legions (R538b): the arc's own field is engine/arcCannae.ts han_field,
// and the ranks' is engine/clades.ts. Before the field: the consuls' quarrel on the march down to the Aufidus, the
// Numidians among the water-carriers on the first of August, and the horse on the right wing on the morning of the
// second, where the battle was lost first. After it: Canusium, the bread of a rich woman, and Scipio's sword (cann_oath).
// Sources:
// - the quarrel, the day about of command, the march after Hannibal from Gerunium, the two camps on the Aufidus: Livy
//   22.41–44; Polybius 3.110–112. Fabius' talk with Paullus before he set out: Livy 22.38–40.
// - the Numidians riding down the water-carriers up to the gate of the lesser camp, on the day Paullus had the command:
//   Livy 22.45.1–4; Polybius 3.112.
// - the red tunic, the Roman horse on the right wing between the river and the foot, no room to wheel, the fight man to
//   man with riders dragging each other from their horses: Livy 22.45.5–47.3; Polybius 3.115.2–4. Paullus struck by a
//   sling stone at the outset, the horsemen getting down round him, and Hannibal's "how much better if he had handed them
//   to me in chains": Livy 22.49.1–4. The second of August: Claudius Quadrigarius fr. 53 (Gellius 5.17.5).
// - Canusium, about ten thousand men, and Busa, a woman of the town, who gave them grain, clothes and money for the road,
//   and was thanked by the Senate for it afterwards: Livy 22.52.7, 22.54.1–6; Valerius Maximus 4.8.2.
import type { GameState } from './types';
import { living } from './arcs';
import { chain, day, scene } from './hingeDays';
import { LIVED } from './lived';
import { log, player } from './util';
import { withTheEight } from './place';
import { postedAway } from './exsiliumState';
import { isCaptive } from './captiveState';

chain('cannae', 'The Road to Cannae', 'hg_cann_quarrel');
const rides = (s: GameState): boolean => s.flags.cannaeArmy === 1 && player(s).alive && !player(s).exiled;
const warOn = (s: GameState): boolean => s.world.wars.some((w) => w.hist === 'hannibal');
const lostDay = (s: GameState): boolean => s.sflags.hwc_hannibal_cannae === 'lost';

scene({
  id: 'hg_cann_quarrel', key: 'cannae', n: [1, 5], image: '⛺', title: 'A Day Each', who: rides,
  text: 'High summer, in Apulia. Hannibal broke camp by night a week ago, for want of corn, and left his fires burning. The army has been walking after him ever since. It is so long that the men at the back eat their dinner where the men at the front had breakfast.\n\nThe consuls command on alternate days, so it goes at two speeds. On Paullus\' days it halts at noon and digs. On Varro\'s it does thirty miles and camps where it drops. Tonight they are shouting at each other in the headquarters tent, and every officer in the lane outside is finding something to do to his boots. Varro says that Fabius had one pupil, and he has been given him for a colleague. Paullus says he does not mind who is brave tomorrow. He would like someone to tell him where the enemy\'s horse is tonight.',
  choices: [
    { label: 'Offer to go and find out.', check: { stat: 'martial', dc: 10, say: 'You ride about in the dark for four hours and find a mill. In the morning there are hoofmarks all round it, on top of yours', gain: { dig: -1, stress: 3 } }, say: 'Ten miles on, on a flat plain by a river, you lie in a bean field and count fires. You count until you are sure that you have counted ten thousand horse. Paullus has you say the number twice. Varro has you say it once', gain: { dig: 3, up: 'martial', like: [['paullus', 6, 'you found Hannibal\'s horse for me']] } },
    { label: 'Say among the officers that Varro will finish it.', say: 'Most of them want to think so. They have farms, and it is nearly harvest. Someone writes down what you said and to whom', gain: { stress: -3, by: [['populares', 2]], like: [['varro', 5, 'you stood up for me in the camp']] } },
    { label: 'See to your horse, and to the man who sees to your horse.', say: 'He is from Reate, and thinks nothing of the forage. He takes a stone out of a hoof, looks at the size of it, and gives it to you to keep', gain: { stress: -2, bond: 1 } },
  ],
});
scene({
  id: 'hg_cann_water', key: 'cannae', n: [2, 5], image: '🐎', title: 'The Water-Carriers', who: rides,
  text: 'The first of August. There are two Roman camps on the Aufidus, a great one and, across the river, a lesser. The whole army drinks from the river, and so does the other army, two miles off. Yesterday Hannibal drew up his line and waited. Paullus had the command, and kept everyone in.\n\nSo today he has sent his Numidians over the water. They ride without bridles, in tunics. They have come down on the men fetching water for the lesser camp, who are slaves mostly, with two jars each, and they are chasing them up to the very gate. The jars are all over the bank. On the rampart eighty thousand men are looking on, and the noise they are making is not for the Numidians. It is Paullus\' day still, until sunset.',
  choices: [
    { label: 'Ride out with whoever will come, and bring them in.', risk: { p: 0.3, what: 'a javelin finds you', say: 'You get nine of them in by the gate. Then something hits you under the arm like a kick from a mule, and you are carried in after them', gain: { health: -14, dig: 2 } }, say: 'Twenty of you go down to the bank and make a great deal of dust, and the Numidians, who never stand, do not stand. You bring in thirty slaves and eleven jars. Paullus sends for you to say that it was against orders, and asks whether you were hurt', gain: { dig: 4, pop: 2 } },
    { label: 'Stand by Paullus, who will not give the word.', say: 'He is grey in the face. He knows what they are saying on the rampart. "They will be thirsty tomorrow too," he says, "and tomorrow it is not my day." It is not said to you in particular', gain: { by: [['optimates', 3]], stress: 3, like: [['paullus', 6, 'you stood by me before the battle']] } },
    { label: 'Shout for battle with the rest.', say: 'It does you good. At sunset the command changes hands, and all night long there is a line of men outside the smiths\' tents with swords to be ground', gain: { stress: -4, bond: 2 } },
  ],
});
scene({
  id: 'hg_cann_horse', date: [-216, 7], key: 'cannae', n: [3, 5], image: '⚔', title: 'Between the River and the Foot', who: (s) => rides(s) && lostDay(s),
  text: 'The second of August. A red tunic went up over Varro\'s tent before it was light. The Roman horse is on the right of the line, two thousand four hundred of you, with Paullus at the head. On your right hand is the river. On your left is the infantry. In front, filling all the space there is, are the Spaniards and the Gauls.\n\nThere is no room to wheel, and so there is none of what you were taught. The two lines ride straight into each other and stop. The horses stand, jammed flank to flank, and the men on them take hold of one another round the neck and pull. A sling stone has laid Paullus\' head open. He cannot keep his seat. He gets down, and those near him see him do it, and they get down too. The word runs along the line that the consul has ordered the horse to dismount.',
  choices: [
    { label: 'Get down, and fight on foot beside him.', die: { p: 0.12, how: 'killed at Cannae, on foot beside the river with Paullus\' horsemen', first: (s) => { delete s.flags.cannaeArmy; } }, say: 'They say afterwards that when Hannibal was told of it he said he would have liked it better if the consul had sent them to him in chains. When there is no more wing you go with Paullus to where the infantry is', gain: { dig: 5, health: -10 } },
    { label: 'Stay in the saddle, and cut a way along the bank.', die: { p: 0.08, how: 'killed at Cannae, in the river, when the right wing broke', first: (s) => { delete s.flags.cannaeArmy; } }, say: 'It is a lane as wide as a door, with water on one side. You are one of the few who get to the end of it. Behind you the Spaniards are not stopping for prisoners. They are forming up, very neatly, to ride round behind the whole army', gain: { dig: 2, health: -6, up: 'martial' } },
    { label: 'Pull the man next to you up behind you, and get to the infantry.', die: { p: 0.1, how: 'killed at Cannae, when the right wing broke', first: (s) => { delete s.flags.cannaeArmy; } }, say: 'He has lost his helmet and two fingers and is apologising for the blood. You put him down among the legions, who are cheering. They have the Gauls going back in front of them and they think it is won', gain: { dig: 3, health: -6, clients: 2 } },
  ],
});
scene({
  id: 'hg_cann_busa', date: [-216, 7], key: 'cannae', n: [5, 5], image: '🌾', title: 'The Bread of Busa', who: (s) => (s.flags.cannHome === 1 || rides(s)) && player(s).alive && !player(s).exiled,
  text: 'Canusium has let you in under its roofs, and that is all it has done. There are thousands in the streets, and more come in every hour, without arms, some without tunics. Nobody commands them. The town council is indoors, considering whether it would like to have been friends with Hannibal.\n\nThen carts begin to come from a house by the gate. A woman called Busa lives there, who is rich, and a widow, or has at any rate no man who gives orders in front of people. She has corn, and she has it ground. She has cloth. She has a clerk at a table giving each man something for the road. She stands behind the clerk and counts, and when you come up she looks at your ring and asks which of them are yours.',
  choices: [
    { label: 'Take charge of the line at her door.', say: 'You get them into fifties. It turns out that most of them can be got into fifties; they had been waiting for somebody to say it. By night there is a watch set, and a list of names, four thousand of them. You had thought there was no army', gain: { dig: 4, pop: 3, up: 'stewardship' }, record: 'put the men who got away from Cannae into order at Canusium.', then: 'cann_oath' },
    { label: 'Give her your ring for the men\'s bread.', say: 'It is gold, and it was your father\'s. She weighs it in her hand, gives it back, and tells you to have it on when you talk to the council', gain: { dig: 2, stress: -4 }, then: 'cann_oath' },
    { label: 'Eat, and go to sleep on the floor.', say: 'You have not slept since the day before. When you wake there is a blanket on you and somebody has gone off with your boots', gain: { health: 6, stress: -8 }, then: 'cann_oath' },
  ],
});

/** The column leaves in June 216 BC and he with it: he is not at home while he rides (R846), and he is again when his
 *  part in the day is over, unless something else holds him away. */
export function columnMonthly(s: GameState): void {
  if (rides(s) && s.year === -216 && s.month >= 4 && !postedAway(s)) s.flags.cannAway = 1;
  if (withTheEight(s)) { s.player.inRome = false; return; }
  if (!s.flags.cannAway) return;
  delete s.flags.cannAway;
  if (!player(s).exiled && !postedAway(s) && !isCaptive(s)) s.player.inRome = true;
}

/** An officer already on a staff in Italy goes with the eight legions: every general who was there that summer did. */
const onStaffThere = (s: GameState): boolean => s.player.staffPost?.province === 'italia' && !s.player.command && s.flags.cannaeArmy !== 1 && player(s).alive && !player(s).exiled;
/** The great days of 217 and 216 are running in this life, and the field is still to come in them (engine/arcCannae.ts). */
const told = (s: GameState): boolean => { const a = s.arcs?.cannae; return !!a && !a.done; };
day({ id: 'cann_staff', at: [-216, 6], late: 1, ready: (s) => warOn(s) && told(s) && onStaffThere(s) && !s.sflags.hwc_hannibal_cannae, scenes: () => [],
  after: (s) => { s.flags.cannaeArmy = 1; log(s, 'Your general has joined the consuls in Apulia with every man he has, and you with him. There are eight legions on the road, and as many allies.', 'war'); } });
LIVED['hannibal.cannae'] = { who: (s) => s.flags.cannaeArmy === 1 && told(s), both: true };
day({ id: 'cann_quarrel', at: [-216, 6], ready: warOn, scenes: (s) => (rides(s) && !s.sflags.hwc_hannibal_cannae && living(s, 'paullus') && living(s, 'varro') ? ['hg_cann_quarrel'] : []) });
day({ id: 'cann_water', at: [-216, 7], ready: warOn, scenes: (s) => (rides(s) && !s.sflags.hwc_hannibal_cannae && living(s, 'paullus') ? ['hg_cann_water'] : []) });
// the field itself comes the month the news of it would (engine/arcCannae.ts)
day({ id: 'cann_field_won', at: [-216, 8], late: 6, ready: (s) => s.pending.some((e) => e.eventId === 'han_field_won'), scenes: () => ['han_field_won'], tells: /Cannae/ });
day({ id: 'cann_field', at: [-216, 8], late: 6, ready: (s) => s.pending.some((e) => e.eventId === 'han_field'), scenes: () => ['hg_cann_horse', 'han_field', 'hg_cann_busa'], tells: /Cannae/,
  after: (s) => { const f = s.pending.find((e) => e.eventId === 'han_field'); if (f) f.ctx = { ...f.ctx, man: s.playerId }; } }); // the field is his own, not his heir's
