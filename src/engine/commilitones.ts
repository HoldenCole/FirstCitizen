// The men who marched under him (R808). The RPG buyer's first wish was for choices that come back by name, years later, and all three
// buyers wanted the war carried home. So a war that he fought on the map leaves him one man, the centurion of his best band, who is
// at his door five times in some eight years: with a box, with a hat in his hand, at a trial, in a dark street, and once more. What he
// did for the men is what they do for him, and the box is remembered by everybody who heard of it.
//
// The things in it were done. Plunder had to be handed in, and soldiers swore to it (Polybius 10.16). Scipio's veterans were given land by the
// Senate, two iugera for each year of service (Livy 31.4, 31.49). Generals had to answer at home for what they had taken: Scipio's
// brother for the silver of Antiochus (Livy 38.55), Galba for the Lusitanians. An old centurion who had lost everything showed his
// scars in the Forum (Livy 2.23), and Augustus went to court himself for one of his old soldiers (Suetonius, Augustus 56).
import { EVENTS, type EventOption } from './events';
import type { GameState, Person } from './types';
import { absMonth } from './courts';
import * as fx from './effects';
import { chain, inCity, scene, type Choice } from './hingeDays';
import { LAST, type Milites } from './commilitonesState';
import { addOpinion, shortName } from './util';

const M = (s: GameState): Milites => s.milites!;
const he = (s: GameState): string => M(s).man;
const last = (s: GameState): string => he(s).split(' ')[1];
/** The general he served under, while he lives. */
const chief = (s: GameState): Person | undefined => { const p = s.people[s.milites?.gov ?? '']; return p?.alive ? p : undefined; };
const G = (s: GameState): string => { const g = chief(s); return g ? shortName(g) : 'the general'; };
const G1 = (s: GameState): string => { const g = G(s); return g.charAt(0).toUpperCase() + g.slice(1); };

export const SILVER = 900;
/** What the men will do for him on the day: what he did for them, and they have forgotten none of it. */
export const stand = (s: GameState): number => Math.min(0.9, 0.3 + 0.15 * M(s).owe);
const owed = (n: number, words: string, f?: (m: Milites) => void): NonNullable<Choice['also']> => ({ hint: words, act: (s) => { M(s).owe = Math.max(0, M(s).owe + n); f?.(M(s)); return ''; } });
const thinks = (n: number, why: string): NonNullable<Choice['also']> => ({ hint: (s) => (chief(s) ? `${G(s)}'s opinion ${n > 0 ? '+' : '−'}${Math.abs(n)}` : ''), act: (s) => { const g = chief(s); if (!g) return ''; addOpinion(g, n, why); return `${shortName(g)}'s opinion ${n > 0 ? '+' : '−'}${Math.abs(n)}`; } });
const both = (a: NonNullable<Choice['also']>, b: NonNullable<Choice['also']>): NonNullable<Choice['also']> => ({ hint: (s, c) => [a, b].map((x) => (typeof x.hint === 'function' ? x.hint(s, c) : x.hint)).filter(Boolean).join('; '), act: (s, c) => fx.join(a.act(s, c), b.act(s, c)) });

chain('milites', 'The Men of the Column', 'com_box');
const here = (n: number) => (s: GameState): boolean => !!s.milites && s.milites.next === n && s.milites.who === s.playerId && inCity(s);
/** Months from one scene to the next: the whole of it is some eight years. */
const WAITS = [2, 11, 14, 17, 52];
/** However a scene comes out, the next has its month. */
const goes = (n: number, o: EventOption): EventOption => ({ ...o, effect: (s, c) => { const t = o.effect(s, c), m = s.milites; if (m?.next === n) { m.next = n + 1; m.at = absMonth(s) + (WAITS[n] ?? 0); } return t; } });
const S = (n: number, id: string, image: string, title: string, who: (s: GameState) => boolean, text: (s: GameState) => string, choices: Choice[], first?: EventOption): void => {
  scene({ id, key: 'milites', n: [n, LAST], image, title, who, text, choices }); const e = EVENTS[id]; e.options = [...(first ? [first] : []), ...e.options].map((o) => goes(n, o));
};

S(1, 'com_box', '💰', 'A Box Without a Lid', here(1),
  (s) => `${he(s)} is at your door with a box under a blanket. He had the first of your bands in the war with ${M(s).war}, and you have never seen him without his helmet. He has very little hair.\n\n"The lads found it under a floor," he says. "It ought to have gone on the list. Then there was the rain, and the wagons, and nobody asked." It is silver, ${SILVER} denarii of it, and some of it has teeth marks. "They voted," says ${last(s)}. "They want you to say."`,
  [
    { label: 'Put it on the list, and send it in.', say: 'He looks at the box for some time. "That\'s what I told them you\'d say," he says, and he does not say how he voted', gain: { dig: 2 }, also: both(owed(0, 'the men get nothing', (m) => { m.box = 'told'; }), thinks(12, 'you sent in the silver')) },
    { label: 'Tell him that you saw a blanket.', say: 'He puts the blanket back very neatly. That night somebody sings under your window, all the verses, and your name is in the last one', also: owed(2, 'the men will not forget it; and nobody must find it out', (m) => { m.box = 'kept'; }) },
    { label: 'Half for them, and half for you.', say: 'He counts it out on your step, and gives you the ones with the teeth marks', gain: { money: SILVER / 2 }, also: owed(1, 'the men have half; and nobody must find it out', (m) => { m.box = 'half'; }) },
  ]);

S(2, 'com_land', '🌾', 'Forty Men and a Hat', here(2),
  (s) => `${last(s)} is in your hall again, with a hat in his hand. It is somebody else's hat. Behind him in the street stand forty men who were with you against ${M(s).war}, and they are all looking at the sky.\n\n"They were promised land," he says. "Then the man who promised it went home." They have slept in a dyer's yard since the spring, and some of them have gone blue. He does not ask you for anything. He tells you how many they are, and then he tells you again.`,
  [
    { label: 'Give them the stony end of your own farm.', say: 'By the winter there are walls round everything, and a ditch, and a gate with a man at it. Your steward says that he was asked for the password', gain: { money: -500, clients: 2 }, also: owed(2, 'forty men live on your land', (m) => { m.land = 'his'; }) },
    { label: 'Speak for them, until somebody finds them public land.', check: { stat: 'oratory', dc: 7, say: 'You speak well, and everybody is moved, and the matter is given to five men, who will meet when there are five of them', gain: { inf: -4 }, note: 'the men get nothing' }, say: 'It is in the hills, and it is mostly a hill. They go off to it in step', gain: { inf: -4, pop: 3 }, also: owed(2, 'forty men have land', (m) => { m.land = 'public'; }) },
    { label: 'Give each of them ten denarii, and tell them the truth.', say: '"No land," says one of them. "Told you." He seems almost pleased', gain: { money: -400 }, also: owed(1, 'they know where they stand', (m) => { m.land = 'none'; }) },
    { label: 'Say that you will see what can be done.', say: '"That\'s what he said," says the centurion, and puts on the hat', gain: { stress: 3 }, also: owed(-1, 'they have heard it before', (m) => { m.land = 'none'; }) },
  ]);

/** The day in court: his general's, or his own if he was the general. */
S(3, 'com_oath', '⚖', 'What Was Under the Floor', (s) => here(3)(s) && !!chief(s),
  (s) => `${G1(s)} has to answer for his command. The accuser is twenty-four, and has read everything, and what he likes best is a list of what was handed in after the war with ${M(s).war}. He has read it out twice. Now he would like to hear a man who was there.\n\nThat is you. ${G1(s)} is looking at his sandals. ${M(s).box === 'told' ? 'Your box is on the list, on a line by itself.' : 'There is no box on the list, and you know it.'} At the back, between two pillars, stands ${last(s)} in his good cloak.`,
  [
    { label: 'Swear that the list is right, to the last coin.', only: (s) => (M(s).box === 'told' ? null : 'It is not.'), say: 'The young man asks for the line, and finds it, and reads it to himself. Then he rolls the list up. It is a long list and it takes him a while', gain: { dig: 5, pop: 1 }, also: thinks(30, 'you swore for him, and it was true') },
    { label: 'Swear that the list is right, to the last coin.', only: (s) => (M(s).box === 'told' ? 'It is.' : null), risk: { p: 0.35, what: 'somebody has talked about the box', say: 'The young man thanks you. Then he sends for a dyer, who has a yard, and who heard them singing', gain: { dig: -8, pop: -3, stress: 6 } }, say: 'Nobody breathes at the back of the hall. The young man writes it down', gain: { dig: 2, stress: 3 }, also: thinks(30, 'you swore for him') },
    { label: 'Tell it as you saw it, the mud and the wagons too.', say: 'It takes an hour, and it does him no good. But an old man on the front bench says "Yes, that is how it is," and blows his nose', gain: { dig: 3 }, also: thinks(-25, 'you told the court everything') },
    { label: 'Let the centurion speak instead.', only: (s) => (M(s).owe >= 2 ? null : 'He has gone out for some air.'), say: 'He tells the court where he was hit, and offers to show them, and does. After that nobody wants to ask him about a list', gain: { pop: 3 }, also: thinks(15, 'your centurion spoke for him') },
    { label: 'Be at your farm that day.', say: 'You look at a wall. It is a good wall. In Rome they ask for you by name, three times, as the custom is', gain: { dig: -2, stress: -2 }, also: thinks(-10, 'you were not there') },
  ]);
S(3, 'com_accused', '⚖', 'What Was Under the Floor', (s) => here(3)(s) && !M(s).gov,
  (s) => `You are to answer for your command. The accuser is twenty-four, and has read everything, and what he likes best is a list of what was handed in after the war with ${M(s).war}. He has read it out twice.\n\n"And was there nothing else?" he says. ${M(s).box === 'told' ? 'Your box is on the list, on a line by itself, and he has not got so far.' : 'There is no box on the list, and you know it.'} At the back, between two pillars, stands ${last(s)} in his good cloak.`,
  [
    { label: 'Ask him to read the last line.', only: (s) => (M(s).box === 'told' ? null : 'There is no such line.'), say: 'He reads it. He reads it again, aloud, because you ask him to. The whole hall enjoys it, and he is the only one who does not', gain: { dig: 6, pop: 3 } },
    { label: 'Say that there was nothing else.', only: (s) => (M(s).box === 'told' ? 'There was.' : null), risk: { p: 0.35, what: 'somebody has talked about the box', say: 'The young man thanks you. Then he sends for a dyer, who has a yard, and who heard them singing', gain: { dig: -8, pop: -3, stress: 6 } }, say: 'Nobody breathes at the back of the hall. The young man writes it down', gain: { dig: 3, stress: 3 } },
    { label: 'Say that the men had it, and had earned it.', only: (s) => (M(s).box === 'told' ? 'They had nothing.' : null), check: { stat: 'oratory', dc: 7, say: '"Earned," says the young man, and lets the word lie there until it begins to smell', gain: { dig: -5 } }, say: 'There is a roar at the back like the opening of a gate. The young man loses his place in the list', gain: { pop: 6, dig: 2 }, also: owed(1, 'the men hear it') },
    { label: 'Pay for it out of your own chest, and go home.', only: (s) => (M(s).box === 'told' ? 'It was paid in.' : null), say: 'You have it carried in, in a box with a lid. It costs you more to have it counted than you would have thought', gain: { money: -SILVER, dig: 1 } },
    { label: 'Let the centurion speak instead.', only: (s) => (M(s).owe >= 2 ? null : 'He has gone out for some air.'), say: 'He tells the court where he was hit, and offers to show them, and does. After that nobody wants to ask anybody about a list', gain: { pop: 3, dig: 1 } },
  ]);

S(4, 'com_street', '🌑', 'Somebody Has Paid for This', here(4),
  (s) => `You are coming home late, with one slave and one lamp. At the narrow end of the street there are men, nine or ten of them, and they are not talking. One of them is putting something round his hand. Your slave says that he thinks he left the other lamp at dinner, and goes to see.\n\nIn the war with ${M(s).war} you had a whistle for this, three short and one long, and everybody who heard it came. ${M(s).land === 'his' || M(s).land === 'public' ? `Some of ${last(s)}'s men are in the city this week, to sell beans.` : `Some of ${last(s)}'s men still sleep in the dyer's yard, two streets off.`} You wonder what they remember.`,
  [
    { label: 'Give them your purse and your ring.', say: 'They thank you. One of them asks whether you would like to be walked home, as the streets are not safe', gain: { money: -150, dig: -2 } },
    { label: 'Go back the way you came, and do not run.', check: { stat: 'martial', dc: 6, say: 'You run in the end. Something hits you between the shoulders, and it is heavier than a word', gain: { health: -8, stress: 5 } }, say: 'You hear them behind you as far as the fountain. There they stop, because there are people at the fountain', gain: { stress: 4 } },
  ], {
    label: 'Whistle, three short and one long.',
    hint: (s) => `${Math.round(stand(s) * 100)}% (what the men have had from you): Dignitas +4, Popularity +5, Stress −4; otherwise Health −12, Stress +6`,
    effect: (s) => {
      if (fx.roll(s, stand(s))) { M(s).owe++; return fx.join(`For a moment there is nothing. Then a shutter goes up, and another, and somebody says "Which end?" in a voice that you know. There are thirty of them, and one has brought beans. Afterwards ${last(s)} counts your visitors, and says that they had been paid too much`, fx.dignitas(s, 4), fx.popularity(s, 5), fx.stress(s, -4)); }
      M(s).owe = Math.max(0, M(s).owe - 1); return fx.join(`A shutter goes up, two streets off. You hear somebody ask who it is, and you hear ${last(s)} tell him. Then you hear the shutter come down`, fx.health(s, -12), fx.stress(s, 6));
    },
  });

/** Did it end well between them? */
const kept = (s: GameState): boolean => M(s).owe >= 3;
S(5, 'com_whistle', '🚪', 'Three Short and One Long', here(5),
  (s) => (kept(s)
    ? `There is a young man at your door who stands as if somebody had put him there. He is ${he(s)}'s son. His father died in October, he says, in his bed, and was very much surprised at it.\n\nHe has brought a whistle on a string. "He said that you would have lost yours," he says. You have. He has also brought a list, in his father's hand, of everybody who is left, and where they live. There are twenty-three. Against each name stands how long he would need to get to you.`
    : `An old man sits on the steps of the temple with a bowl between his feet. He does not hold it out to anybody. You have gone past before you know him, and you know him by his having no hair.\n\n"Don't get up, I was going to say," says ${he(s)}. "But that's me, isn't it?" He was in the first of your bands against ${M(s).war}. He asks after your house, and says that you look well. There is one coin in the bowl, and it has teeth marks.`),
  [
    { label: 'Take the son into your house.', only: (s) => (kept(s) ? null : 'He has no son with him.'), say: 'He learns the doors in a day, and the people in a week. In the second week your cook asks whether he must really give the password', gain: { clients: 1, inf: 4 }, record: 'took the son of an old centurion into the house' },
    { label: 'Go and see all twenty-three.', only: (s) => (kept(s) ? null : 'There is no list.'), say: 'It takes you until the spring. They have all told their wives about you, and no two of them have told the same thing, and you are taller in every one', gain: { stress: -8, pop: 4, dig: 2 }, record: 'went from farm to farm to see the men of an old war' },
    { label: 'Hang the whistle by the door, and send money for the tomb.', only: (s) => (kept(s) ? null : 'There is no whistle.'), say: 'They put a hat on the stone, and nobody will tell you whose', gain: { money: -100, stress: -4, dig: 1 } },
    { label: 'Take him home with you.', only: (s) => (kept(s) ? 'He is dead.' : null), say: 'He will not have a room. He has the corner by the gate, and in a month nobody comes in whom he has not looked at. "I would have come," he says to you once, about nothing', gain: { money: -120, stress: -5, dig: 1 }, record: 'found an old centurion begging, and took him in' },
    { label: 'Put ten denarii in the bowl.', only: (s) => (kept(s) ? 'He is dead.' : null), say: 'He looks at them. "That\'s what it was last time," he says, and thanks you', gain: { money: -10, stress: 3 } },
    { label: 'Say that you are late.', only: (s) => (kept(s) ? 'He is dead.' : null), say: '"You always were on time," he says. When you come back that way he is not there, and nor is the bowl', gain: { stress: 6 } },
  ]);

export const MILITES_SCENES = ['com_box', 'com_land', 'com_oath', 'com_street', 'com_whistle'];
/** Once a month: the next of the scenes, when its time has come and he is at home to see it. No dice, and nothing in a life without such a war. */
export function militesMonthly(s: GameState): void {
  const m = s.milites; if (!m) return;
  if (m.who !== s.playerId) { delete s.milites; return; } // they served him, and not his house
  if (m.next > LAST || s.gameOver || s.pending.length || absMonth(s) < m.at || !here(m.next)(s)) return;
  if (m.next === 3 && m.gov && !chief(s)) { m.next = 4; m.at = absMonth(s) + 6; return; } // nobody is brought to court for a dead man's list
  s.pending.push({ eventId: m.next === 3 && !m.gov ? 'com_accused' : MILITES_SCENES[m.next - 1], ctx: {} });
}
