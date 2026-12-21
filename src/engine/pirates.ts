// Taken by pirates. In 75 BC young Caesar, sailing to study rhetoric at Rhodes, was taken by Cilician pirates off
// Pharmacussa. They asked twenty talents; he laughed and said he was worth fifty. For thirty-eight days he joined
// their games, read them his poems, called them barbarians when they did not admire them, and promised to crucify
// them all. They laughed. When the ransom came (raised by the cities of Asia) he manned ships at Miletus, caught
// them, and crucified them, cutting their throats first, as a mercy. Before Pompey's law against the pirates (67 BC)
// any young Roman crossing the sea to study might meet them.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { clamp } from './rng';
import { addOpinion, shortName, lawEnacted } from './util';
import { addBond, bonds, bondsWith, dissolve } from './bonds';
import { COURSES } from '../data/schools';
import * as fx from './effects';
import { markTakenAtSea } from './praedones';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const ask = (s: GameState) => Math.round(clamp(Math.max(0, s.player.money) * 0.15, 12_000, 60_000) / 1000) * 1000;
const sum = (c: Record<string, unknown>) => Number(c.sum) || 20_000;
export const escapeChance = (s: GameState) => fx.checkChance(s, 'martial', 11);
export const huntChance = (s: GameState) => clamp(fx.checkChance(s, 'martial', 9) + 0.1, 0.2, 0.9);
const lender = (s: GameState): Person | undefined => bonds(s).filter((b) => (b.kind === 'amicitia' || b.kind === 'beneficium') && b.broken === undefined && s.people[b.pid]?.alive && !bondsWith(s, b.pid, 'gratia').length)
  .map((b) => s.people[b.pid]).sort((a, b) => b.opinion - a.opinion)[0];
/** The Cilicians' years at sea: from their first raids in Tryphon's day (data/raiderSeas.ts, 140 BC; Strabo 14.5.2) to
 *  Pompey's sweep under the Gabinian law (67 BC). */
export const piratesAbroad = (s: GameState) => s.year >= -140 && s.year < -67 && !lawEnacted(s, 'lex_gabinia');

/** The Cilicians off Pharmacussa take a student on his way to his school: the life's one capture at sea (engine/
 *  praedones.ts), never dropped once queued. Thrown by the student's crossing, one throw for both tellings (engine/
 *  peregrinatio.ts, Round 509: this scene and that one each threw their own before, and took half of all students). */
export function queueStudentPirates(s: GameState): void {
  markTakenAtSea(s);
  s.pending.push({ eventId: 'pirates_taken', ctx: { sum: ask(s) } });
}

/** who paid: 'self', a friend's id, or 'asia'; the hunt gives the ransom back to whoever paid it */
const freed = (s: GameState, how: string, c: Record<string, unknown>, payer = 'self'): string => { s.pending.push({ eventId: 'pirates_freed', ctx: { sum: sum(c), proud: c.proud ? 1 : 0, payer } }); return how; };
const whither = (s: GameState) => COURSES[s.player.schooling?.course ?? '']?.abroad ?? 'Rhodes';

const EV: Record<string, EventDef> = {
  pirates_taken: {
    id: 'pirates_taken', image: '🏴', title: () => 'Taken by Pirates',
    text: (_s, c) => `Off the island of Pharmacussa a long low ship comes out from behind the rocks. In an hour your vessel is boarded, your slaves are tied, and a Cilician with gold in his ears is looking you over to set your price. "${sum(c).toLocaleString()} denarii," he says. "A man of your family is worth that."`,
    options: [
      { label: 'Laugh: "You do not know whom you have caught. Ask for more."', hint: (_s, c) => `The ransom rises to ${Math.round(sum(c) * 2.5).toLocaleString()}; dignitas +8 (all Rome will tell the story)`,
        effect: (s, c) => { s.pending.push({ eventId: 'pirates_ransom', ctx: { sum: Math.round(sum(c) * 2.5), proud: 1 } }); return fx.join('They stare, then roar with laughter. You send your freedmen to raise the money, and settle in among your captors as if they were your bodyguard.', fx.dignitas(s, 8)); } },
      { label: 'Agree to their price.', hint: () => 'Send your freedmen to raise the ransom', effect: (s, c) => { s.pending.push({ eventId: 'pirates_ransom', ctx: { sum: sum(c) } }); return 'You send your freedmen to raise the money.'; } },
      { label: 'Slip over the side at night.', hint: (s, c) => `Martial check ${pct(escapeChance(s))}: you swim ashore free (dignitas +4, health −5); otherwise health −15 and the price doubles to ${(sum(c) * 2).toLocaleString()}`,
        effect: (s, c) => {
          if (fx.roll(s, escapeChance(s))) return fx.join('You swim a mile in the dark and crawl ashore on Pharmacussa, with nothing but your tunic and your name.', fx.dignitas(s, 4), fx.health(s, -5));
          s.pending.push({ eventId: 'pirates_ransom', ctx: { sum: sum(c) * 2, proud: c.proud ? 1 : 0 } });
          return fx.join('They haul you back with a boathook. The price has doubled.', fx.health(s, -15));
        } },
    ],
  },
  pirates_ransom: {
    id: 'pirates_ransom', image: '⛓', title: () => 'Thirty-Eight Days',
    text: (_s, c) => `${c.proud ? 'You join their games and beat them. You read them your poems and call them barbarians when they yawn. You tell them, smiling, that you will crucify them all when you are free; they think it the best joke they have heard all year. ' : 'The days are long, the food is fish, and the pirates are not unkind. '}Meanwhile the ransom must be found: ${sum(c).toLocaleString()} denarii.`,
    options: [
      { label: 'Pay it from your own estate.', hint: (_s, c) => `−${sum(c).toLocaleString()} denarii`, blocked: (s, c) => (s.player.money < sum(c) ? 'Not enough money' : null),
        effect: (s, c) => fx.join(fx.money(s, -sum(c)), freed(s, 'Your steward sells a farm. The money comes in a locked chest.', c)) },
      { label: 'Borrow it from a friend.', hidden: (s) => !lender(s), blocked: (s) => (lender(s) ? null : 'No friend bound to you who is not already your creditor'),
        hint: (s, c) => { const l = lender(s); return l ? `${shortName(l)} pays; you owe him ${sum(c).toLocaleString()} (gratia, called in when he chooses)` : ''; },
        effect: (s, c) => {
          const l = lender(s)!;
          addBond(s, 'gratia', l.id, 'he paid your ransom to the pirates');
          const b = bondsWith(s, l.id, 'gratia')[0]; if (b) b.sum = sum(c);
          addOpinion(l, 5, 'he saved you from the pirates');
          return freed(s, `${shortName(l)} sends the money without being asked twice. You owe him your freedom, and ${sum(c).toLocaleString()} denarii (gratia).`, c, l.id);
        } },
      { label: 'Let the cities of Asia raise it.', hint: () => 'Free; but the provincials expect your favour for life (influence −4, clients +3)',
        effect: (s, c) => fx.join(freed(s, 'Miletus and her neighbours pay, as they pay for everything. Their envoys will be at your door for the rest of your life.', c, 'asia'), fx.influence(s, -4), fx.clients(s, 3)) },
    ],
  },
  pirates_freed: {
    id: 'pirates_freed', image: '⚓', title: () => 'Free at Miletus',
    text: () => 'The pirates put you ashore at Miletus, cheerfully, with good wishes for your studies. Their ships are still at anchor behind the island, dividing the money. There are merchant ships in the harbour, and men who would row them for pay. You are a private citizen with no command.',
    options: [
      { label: 'Man ships at Miletus and go back for them.', hint: (s, c) => `−3,000 denarii; martial check ${pct(huntChance(s))}: you take them and recover the ransom (${c.payer === 'self' || !c.payer ? `+${sum(c).toLocaleString()} back to you` : c.payer === 'asia' ? 'back to the cities of Asia: clients +3' : 'back to the friend who paid it: your debt to him is cleared, his opinion +5'}); otherwise they slip away`,
        blocked: (s) => (s.player.money < 3_000 ? 'Not enough money' : null),
        effect: (s, c) => {
          const paid = fx.money(s, -3_000);
          if (fx.roll(s, huntChance(s))) {
            s.pending.push({ eventId: 'pirates_caught', ctx: { proud: c.proud ? 1 : 0 } });
            const back = !c.payer || c.payer === 'self' ? fx.money(s, sum(c))
              : c.payer === 'asia' ? fx.join('The money goes back to Miletus.', fx.clients(s, 3))
              : (() => { const f = s.people[String(c.payer)]; dissolve(s, String(c.payer), 'gratia'); if (f) addOpinion(f, 5, 'you brought his money back'); return `You send the chest back to ${f ? shortName(f) : 'your friend'}: you owe him nothing now.`; })();
            return fx.join(paid, 'You fall on them at dawn, still drunk on your money. Every man is taken.', back);
          }
          return fx.join(paid, 'The anchorage is empty. They were not such fools.');
        } },
      { label: 'Go on to your studies, and leave pirates to Rome.', hint: () => 'Nothing more', effect: (s) => `You sail for ${whither(s)} on a ship with a good many marines.` },
    ],
  },
  pirates_caught: {
    id: 'pirates_caught', image: '✝', title: (_s, c) => (c.proud ? 'You Promised Them Crosses' : 'Pirates in Chains'),
    text: (_s, c) => 'The pirates sit chained in the prison at Pergamum. The governor of Asia is in no hurry to try them: there are rumours he would rather sell them, and keep the price. ' + (c.proud ? 'They remember, now, what you promised them on the island. They are not laughing.' : 'They look at you as if they had never seen you before.'),
    options: [
      { labelFn: (_s, c) => (c.proud ? 'Crucify them, as you promised.' : 'Crucify them, as the law allows.'), label: 'Crucify them.', hint: () => 'Dignitas +10, popularity +4; men will know your word holds, for good and ill', effect: (s) => fx.join('You do not wait for the governor. The crosses stand along the road from Pergamum.', fx.dignitas(s, 10), fx.popularity(s, 4)) },
      { label: 'Cut their throats first, then crucify them.', hint: () => 'Dignitas +8, popularity +3, stress −5: a mercy, and your word kept', effect: (s) => fx.join('They laughed with you once. You let them die quickly before they are nailed up.', fx.dignitas(s, 8), fx.popularity(s, 3), fx.stress(s, -5)) },
      { label: 'Sell them as slaves.', hint: (_s, c) => (c.proud ? '+8,000 denarii; dignitas −3 (you did not keep your word)' : '+8,000 denarii'), effect: (s, c) => fx.join(fx.money(s, 8_000), 'The slave market at Delos takes them all.', c.proud ? fx.dignitas(s, -3) : '') },
    ],
  },
};
Object.assign(EVENTS, EV);
