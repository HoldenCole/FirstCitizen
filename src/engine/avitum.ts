// The war that the house remembers (R790). Three buyers of three asked that a war won in Conquest should go home with them. So a
// life can begin in the house of the man who won it, a generation or five later (conquest/domum.ts makes the door): what he
// took, what his best band was called and whom he beat are kept in GameState.avitum, and out of them comes one quarrel in six
// scenes over two or three years, with the house that the player's own has hated since before he was born: who was first
// through the gate? What he does in one scene is what he has in his hand in the next.
//
// The things in it were done. Lucius Hostilius Mancinus, first into Carthage, hung a picture of the siege in the Forum, stood
// beside it and explained it to the people, and was made consul for it (Pliny, Natural History 35.23). At New Carthage two
// men claimed the crown for the wall, and the army nearly came to blows over it, until Scipio said that they had gone up together
// (Livy 26.48). And families painted their honours larger than they had been (Livy 8.40, Cicero, Brutus 62).
import type { FoeLook } from './stage';
import { EVENTS, type EventOption } from './events';
import type { GameState, Person } from './types';
import { absMonth } from './courts';
import * as fx from './effects';
import { chain, inCity, scene, say, type Choice } from './hingeDays';
import { kinOf, type Avitum } from './avitumState';
import { freedHouse } from './libertusState';
import { addOpinion, age, player, shortName, stat } from './util';

const A = (s: GameState): Avitum => s.avitum!;
/** The man who speaks for the other house: its head, or the oldest man it has. */
export function rivalOf(s: GameState): Person | undefined {
  const f = s.families[s.sflags.inheritedFoe ?? '']; if (!f) return undefined;
  const h = s.people[f.headId ?? '']; if (h?.alive && h.gender === 'm' && age(s, h) >= 18) return h;
  return Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId === f.id && age(s, p) >= 18).sort((a, b) => a.birthYear - b.birthYear)[0];
}
const R = (s: GameState): string => { const r = rivalOf(s); return r ? shortName(r) : 'Your enemy'; };
/** Who comes from the other side, and how he speaks. */
const PEOPLE: Record<FoeLook, [one: string, said: string]> = {
  punic: ['A Carthaginian', 'in Latin that he learned from sailors'], pikes: ['A Greek from the East', 'in the Greek of a schoolmaster'], slaves: ['An old gladiator', 'to the doorkeeper, and does not come farther in than the step'],
  tribes: ['A Gaul', 'in better Latin than your doorkeeper\'s'], dacians: ['A Dacian', 'in the Latin of the auxiliaries'], mailed: ['A merchant from Palmyra', 'in Greek, with a clerk to put it into Latin'], riders: ['A Numidian', 'in the Latin of the camps'], hillmen: ['A Spaniard', 'in the Latin of the mines'], romans: ['A man from Campania', 'quietly, and looks round to see who heard'],
};
const old = (n: number): string => (n === 2 ? 'His father was there.' : n === 3 ? 'His grandfather was there.' : 'It has been told in his family since.');
const gens = (s: GameState): number => A(s).gens + s.player.generation - 1;

// —— what he has in his hand on the day ——
/** The chance that the crowd believes him: what he can bring, and how he speaks. */
export const believed = (s: GameState): number => { const a = A(s); return Math.min(0.9, 0.2 + (a.man === 2 ? 0.2 : a.man ? 0.1 : 0) + (a.foeSaw ? 0.2 : 0) + (a.picture ? 0.1 : 0) + Math.min(0.2, stat(player(s), 'oratory') * 0.012)); };
const holds = (s: GameState): string => {
  const a = A(s), l = [a.man === 2 ? 'the old man at your table' : a.man ? 'the shield' : '', a.foeSaw ? 'a man from the other side of the gate' : '', a.picture ? 'your own picture' : ''].filter(Boolean);
  const rest = a.book === 'kept' ? ' The pay book is in its corner, you hope.' : '';
  return (l.length ? `You have ${l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0]}.` : 'You have nothing but the story, as you were told it.') + rest;
};
/** ...and where the pay book lies in its box, somebody may have found it. */
export const SOLD = 0.2;
export const carried = (s: GameState): number => believed(s) * (A(s).book === 'kept' ? 1 - SOLD : 1);
const keep = (f: (a: Avitum) => void, hint: string, words = ''): Choice['also'] => ({ hint, act: (s) => { f(A(s)); return words; } });
const his = (n: number, why: string): { hint: (s: GameState) => string; act: (s: GameState) => string } => ({ hint: (s) => `${R(s)}'s opinion ${n > 0 ? '+' : '−'}${Math.abs(n)}`, act: (s) => { const r = rivalOf(s); if (!r) return ''; addOpinion(r, n, why); return `${shortName(r)}'s opinion ${n > 0 ? '+' : '−'}${Math.abs(n)}`; } });
const both = (a: NonNullable<Choice['also']>, b: NonNullable<Choice['also']>): Choice['also'] => ({ hint: (s, c) => [say(a.hint, s, c), say(b.hint, s, c)].filter(Boolean).join('; '), act: (s, c) => fx.join(a.act(s, c), b.act(s, c)) });

chain('avitum', 'First Through the Gate', 'av_shield');
/** only a noble house begins with such a war (HEIRS), and no man who was born a slave has a grandfather in it */
const here = (n: number) => (s: GameState): boolean => !!s.avitum && s.avitum.next === n && inCity(s) && !freedHouse(s);
const met = (n: number) => (s: GameState): boolean => here(n)(s) && !!rivalOf(s);
/** Months from one scene to the next. */
const WAITS = [2, 4, 4, 5, 4, 14];
/** However a scene comes out, the next one has its month. */
const goes = (n: number, o: EventOption): EventOption => ({ ...o, effect: (s, c) => { const t = o.effect(s, c), a = s.avitum; if (a?.next === n) { a.next = n + 1; a.at = absMonth(s) + (WAITS[n] ?? 0); } return t; } });
const S = (n: number, id: string, image: string, title: string, who: (s: GameState) => boolean, text: (s: GameState) => string, choices: Choice[], first?: EventOption): void => {
  scene({ id, key: 'avitum', n: [n, 6], image, title, who, text, choices }); const e = EVENTS[id]; e.options = [...(first ? [first] : []), ...e.options].map((o) => goes(n, o));
};

S(1, 'av_shield', '🛡', 'A Shield Too Big for Him', here(1),
  (s) => { const a = A(s), g = gens(s), k = kinOf(s); return `${g <= 1 ? 'An old soldier' : 'An old man'} is at your door with a shield. He has carried it from Reate, and it is bigger than he is. There are two lines on the back of it, in nail holes: ${a.band}. ${a.place}.\n\n${g <= 1 ? `"I was the second man through that gate," he says. "Your father was the first, and he had no business to be."` : `"${g === 2 ? 'My father was the second man' : g === 3 ? 'My grandfather was the second man' : 'The second man'} through that gate${g > 3 ? ' was one of ours' : ''}," he says. "${g > 3 ? 'The first was one of yours' : 'Yours was the first'}. I was to bring it here if we ever ran out of sons, and we have."`}\n\nYour doorkeeper asks him whom he wishes to see. "Whoever's left," he says. ${a.fell ? `Your ${k} fell at ${a.fell}, and nobody else has come about him.` : `Nobody has come about your ${k} for years.`}`; },
  [
    { label: 'Give him a room, and a place at your table.', say: 'He eats like a man who may have to march in the night. By the end of the month the whole street can tell you how the gate was, and which way it opened', gain: { money: -60, pop: 2 }, also: keep((a) => { a.man = 2; }, 'a man who was told it by one who was there') },
    { label: 'Buy the shield from him.', say: 'He will not say a price, so you say one, and he walks off faster than he came. It hangs by the door. It is a very plain shield', gain: { money: -120, dig: 1 }, also: keep((a) => { a.man = 1; }, 'the shield is yours') },
    { label: 'Thank him, and tell him to keep it.', say: '"Where?" he says. He leaves it against your wall. Your doorkeeper uses it to keep the rain off the wood', gain: { stress: -2 } },
  ]);

S(2, 'av_picture', '👁', 'The Man in the Red Cloak', met(2),
  (s) => { const a = A(s), k = kinOf(s); return `${R(s)} has had a picture painted, as high as three men, and has hung it in the Forum where everybody must walk round it. It is ${a.place}, with every tower on it. In the gate, by himself, is a man in a very red cloak. That is his ${k}. A slave with a stick explains it to the crowd, and has done so eleven times since breakfast.\n\nYour own ${k} is in it too. The slave has to look for him. "There," he says. "Holding the horse."`; },
  [
    { label: 'Climb up beside the slave, and tell it as you were told it.', check: { stat: 'oratory', dc: 7, say: 'You leave out a tower, and the slave corrects you, and they like the slave', gain: { pop: -2, stress: 4 } }, say: 'You tell them how heavy the gate was, and which way it opened, and there is not a sound. The slave with the stick has sat down to listen', gain: { pop: 4, dig: 2 } },
    { label: 'Have one painted yourself, and hang it opposite.', say: 'Yours is a hand higher. For a week the crowd walks from the one to the other and back, and a man sells them chickpeas halfway', gain: { money: -400, pop: 2 }, also: both(keep((a) => { a.picture = 1; }, 'a picture of your own')!, his(-6, 'you hung a picture opposite his')) },
    { label: 'Give the slave ten denarii.', check: { stat: 'intrigue', dc: 6, say: 'He takes it, thanks you, and tells the crowd who gave it to him, and why', gain: { dig: -2 } }, say: 'By evening the man in the gate is yours, and the other one is holding the horse. Not one stroke of the picture has been changed', gain: { money: -10, pop: 3 } },
    { label: 'Walk round it.', say: 'It takes longer than you would think. It is a very big picture', gain: { stress: 3 } },
  ]);

S(3, 'av_other', '🚪', 'The Other Side of the Gate', here(3),
  (s) => { const a = A(s), g = gens(s), [one, how] = PEOPLE[a.people]; return `${one} has asked the way to your house. His name is ${a.foe}, and he says it ${how}. ${g <= 1 ? `He kept the gate at ${a.place} himself, on the inside.` : `His people kept the gate at ${a.place}, on the inside. ${old(g)}`}\n\nHe has brought a ring, and it is a Roman one. "The man who came in first took it off, to have it safe, and put it on a ledge," he says. "Then he was busy. We have kept it for him. We thought that he would come back."`; },
  [
    { label: 'Ask him to dinner, and ask him who came in first.', say: 'He describes a man with a broken nose, who swore the whole time. You look at the old mask on your wall, and he looks at it, and neither of you says anything for a while. He will tell it to anybody you like', gain: { money: -40, stress: -3 }, also: keep((a) => { a.foeSaw = 1; }, 'a man who will say what the other side saw') },
    { label: 'Buy the ring, and let him go.', say: 'It is too big for you. You have it made smaller, and the smith gives you back the piece that is left over', gain: { money: -90, dig: 1 } },
    { label: 'Send him to look at the picture in the Forum.', only: (s) => (rivalOf(s) ? null : 'There is no picture.'), say: 'He comes back laughing. He has never seen so red a cloak, he says. He says it in the street, and then he says it again for those who had not heard', gain: { pop: 3 }, also: his(-8, 'a stranger laughed at his picture') },
    { label: 'Your house has no dealings with his.', say: 'He puts the ring on your step, very carefully, and goes. In the morning it is not there', gain: { stress: 2 } },
  ]);

S(4, 'av_book', '📜', 'The Pay Book', met(4),
  (s) => { const a = A(s), k = kinOf(s), r = rivalOf(s)!; return `There is a damp corner in your archive, and your steward has found a box in it that nobody has opened in ${s.year - a.year - (a.year < 0 && s.year > 0 ? 1 : 0)} years. It is your ${k}'s pay book from ${a.war}. He was a careful man. On the day of ${a.place} he has written what the ladders cost, and then:\n\n"First in: ${r.nomen}. I was behind him with the horse."\n\nUnder it, smaller: "Told the general it was both of us. He was tired."\n\nYour steward says that he cannot make out the hand. He says it before you have asked him.`; },
  [
    { label: 'Burn it.', say: 'Old wax burns with a great deal of smoke. Your steward opens a window, and asks what he should put in the box', gain: { stress: 5 }, also: keep((a) => { a.book = 'burnt'; }, 'nobody will ever read it') },
    { label: 'Put it back in its corner.', say: 'He puts it back. He puts it back very well: you go and look yourself that night, and it takes you some time to find', gain: { stress: 2 }, also: keep((a) => { a.book = 'kept'; }, `${Math.round(SOLD * 100)}% that it is sold before you need it`) },
    { label: 'Take it to the other house yourself.', say: 'He reads it standing up. He reads it again. "He was tired," he says, and to your surprise he laughs, and sends for a chair, and then for another one', gain: { dig: 2, stress: -4 }, also: both(keep((a) => { a.book = 'told'; a.end = 'both'; }, 'the quarrel ends here')!, his(40, 'you brought him the pay book')) },
  ]);

S(5, 'av_answer', '🗣', 'Say It to My Face', met(5),
  (s) => { const a = A(s), k = kinOf(s); return `It is the day of the funeral of ${R(s)}'s uncle, and half of Rome is in the Forum. The masks go by, and after them a board with one word on it, ${a.place}, in letters that you can read from the temple steps. Then he sees you.\n\n"His ${k} was there as well," he says to everybody. "He looked after a horse. If I am wrong, he has a tongue."\n\nThe flute players stop. ${holds(s)}`; },
  [
    { label: 'Say that they went in together, and that a tired general said so.', only: (s) => (A(s).book ? null : 'You do not know that.'), say: 'It is so quiet that you can hear the masks creak. He looks at you for a long time. "Who told you that?" he says, and he is not asking for the crowd', gain: { dig: 3, pop: 2 }, also: both(keep((a) => { a.end = 'both'; }, 'the quarrel ends here')!, his(25, 'you gave his house its half')) },
    { label: 'Tell him that one does not shout at funerals.', say: 'The old women agree with you. The young men think that you were afraid', gain: { dig: 1, pop: -4, stress: 4 }, also: keep((a) => { a.end = 'let'; }, 'the board stays up') },
  ], {
    label: 'Answer him, with all that you have.',
    hint: (s) => `${Math.round(carried(s) * 100)}%: Dignitas +8, Popularity +5, ${R(s)}'s opinion −10; otherwise Dignitas −8, Popularity −3, Stress +6`,
    effect: (s) => {
      const a = A(s), r = rivalOf(s);
      if (fx.roll(s, carried(s))) { a.end = 'won'; if (r) addOpinion(r, -10, 'you shamed him at a funeral'); return fx.join('You take your time. When you come to which way the gate opened, an old man at the front says "Inwards," quite loudly, and it is over. The board goes home by a side street', fx.dignitas(s, 8), fx.popularity(s, 5), r ? `${shortName(r)}'s opinion −10` : ''); }
      a.end = 'lost'; return fx.join(a.book === 'kept' ? 'He lets you finish. Then he holds out his hand, and somebody puts a pay book into it, and he reads out one line, in your own forefather\'s spelling' : 'You tell it well, and it is a long story, and halfway through it the flute players start again without being asked', fx.dignitas(s, -8), fx.popularity(s, -3), fx.stress(s, 6));
    },
  });

S(6, 'av_after', '🎭', 'What Is Left of It', met(6),
  (s) => { const a = A(s), k = kinOf(s); return a.end === 'won' ? `The picture is for sale. ${R(s)}'s steward has brought it round to your side door on a cart, under a sheet, because yours is the only house in Rome that might want it. Rain has got at ${a.place}. The cloak has run, and the whole gate is pink.\n\n"He says you need not tell him," the steward says.`
    : a.end === 'both' ? `${R(s)} has written to you, in his own hand, and it is mostly about drains. At the end he comes to it. Neither house has many men left who care who was first. When either of you next has to bury somebody, might the two of them not walk together? He means the masks: your ${k} and his, side by side through the gate of the Forum. They would have to be the same height. He has measured his.`
    : `The picture still hangs in the Forum. It has been there so long that people meet under it. The slave with the stick is nearly blind, and tells it from memory, and it has begun to change. The man in the red cloak is slower than he was. The other one has let go of the horse.\n\n"And who is that?" a child asks. The slave turns his face about, as if he had heard who was standing there.`; },
  [
    { label: 'Buy it, and hang it where he can see it from the street.', only: (s) => (A(s).end === 'won' ? null : 'It is not for sale.'), say: 'Visitors ask why the man in the gate is wearing pink. You never tire of telling them', gain: { money: -200, dig: 3 } },
    { label: 'Send it back to him, cleaned and paid for.', only: (s) => (A(s).end === 'won' ? null : 'It is not yours to send.'), say: 'Nothing comes back, not even the sheet. A year later somebody tells you that it hangs in his bedroom', gain: { money: -80, stress: -4 }, also: his(20, 'you sent the picture home') },
    { label: 'Let them walk together.', only: (s) => (A(s).end === 'both' ? null : 'He has not asked.'), say: 'You have yours measured. It is a finger shorter, and you say so, and he writes back that nobody need know', gain: { dig: 4, inf: 4, stress: -4 }, also: { hint: 'the old hatred between the houses is over', act: (s) => { const f = s.families[s.sflags.inheritedFoe ?? '']; if (f) f.relation = Math.max(f.relation, 10); return 'The two houses are at peace'; } } },
    { label: 'Write that your house walks alone.', only: (s) => (A(s).end === 'both' ? null : 'He has not asked.'), say: 'He answers about the drains', gain: { dig: 1 }, also: his(-10, 'you would not let the masks walk together') },
    { label: 'Say your name to the slave.', only: (s) => (A(s).end !== 'won' && A(s).end !== 'both' ? null : 'He is not there any more.'), say: '"I thought so," he says. "You breathe like him in the other house." Then he tells it from the beginning, and this time nobody is holding a horse', gain: { pop: 4, stress: -3 } },
    { label: 'Give the child a coin, and go on.', only: (s) => (A(s).end !== 'won' && A(s).end !== 'both' ? null : 'There is no child.'), say: 'When you look back, the child is showing the coin to the slave, who says that it is a good one', gain: { stress: -2 } },
  ]);

export const AVITUM_SCENES = ['av_shield', 'av_picture', 'av_other', 'av_book', 'av_answer', 'av_after'];
/** Once a month: the next of the scenes, when its time has come and he is at home to see it. */
export function avitumMonthly(s: GameState): void {
  const a = s.avitum; if (!a || a.next > 6 || s.gameOver || s.pending.length || absMonth(s) < a.at || !here(a.next)(s)) return;
  if (a.next !== 1 && a.next !== 3 && !rivalOf(s)) { a.next = 7; return; } // the other house has died out: there is nobody left to quarrel with
  if (a.next === 5 && a.end) { a.next = 6; a.at = absMonth(s) + WAITS[5]; return; }
  s.pending.push({ eventId: AVITUM_SCENES[a.next - 1], ctx: {} });
}
