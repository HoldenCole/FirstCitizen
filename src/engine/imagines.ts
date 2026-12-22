// The masks of the ancestors. A man who held a curule office earned a wax mask in his family's atrium, with a painted
// label (titulus) of his honours; at funerals actors wore the masks and walked before the bier. The labels lied:
// Livy complains that families inflated their honours and invented consulships, and Metellus Scipio set up statues
// of men he claimed as ancestors with titles they never held. A new man had no masks at all: Marius told the people
// that his scars were his ancestors. Under the Caesars the masks were dangerous: at Junia's funeral in AD 22 the
// images of twenty great houses were carried, but Cassius and Brutus "outshone them all, because they were not seen".
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { enemyOf } from './rivalState';
import { reigningPrinceps } from './court';
import { chance } from './rng';
import { addOpinion, age, log, player, shortName } from './util';
import * as fx from './effects';

const CURULE = ['aedile', 'praetor', 'consul', 'censor'];
export const FORGERY = 5_000;
export const EXPOSE = 0.004;
export const answerChance = (s: GameState) => fx.checkChance(s, 'learning', 12);
const pct = (p: number) => `${Math.round(p * 100)}%`;
const newMan = (s: GameState) => s.families[s.playerFamilyId].prestige < 25;
/** An ancestor who fell against the first of the Caesars is a generation dead and more: no such mask while Caesar
 *  himself rules, or in the years after Philippi and Actium. */
export const MASK_FROM = -15;
const caesar = (s: GameState) => (s.era === 'principate' && s.princepsId !== s.playerId ? reigningPrinceps(s) : undefined);

export function imaginesMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled) return;
  // a forged pedigree waits for an enemy with an antiquarian of his own
  if (s.flags.maskForged === 1 && !s.pending.length && chance(s, EXPOSE)) { const e = enemyOf(s); if (e) { s.flags.maskForged = 2; s.pending.push({ eventId: 'mask_exposed', ctx: { eid: e.id } }); return; } }
  if (s.pending.length) return;
  if (!s.flags.maskTitulus && pc.offices.some((o) => CURULE.includes(o.office))) { s.flags.maskTitulus = 1; s.pending.push({ eventId: 'mask_titulus', ctx: {} }); return; }
  // under a Caesar: a kinswoman's funeral, and an ancestor who fought for the Republic
  const c = caesar(s);
  if (c && s.year >= MASK_FROM && !s.flags.maskFuneral && !newMan(s) && age(s, pc) >= 30 && chance(s, 0.003)) { s.flags.maskFuneral = 1; s.pending.push({ eventId: 'mask_funeral', ctx: {} }); }
}

const EV: Record<string, EventDef> = {
  mask_titulus: {
    id: 'mask_titulus', image: '🎭', title: () => 'Your Mask',
    text: (s) => `The wax-modeller comes to take your likeness: warm wax pressed over your face while you breathe through straws, and then a mask, painted to the life, to stand in a cupboard in your atrium for as long as your house lasts. Beneath it goes the titulus, the label of your honours and your descent. ${newMan(s) ? 'Yours will be the first mask in the house. There is no one above you on the family tree but farmers.' : 'It will stand with the others, and say who you were.'}`,
    options: [
      { label: 'Write it plainly: your name, your father\'s, your office.', hint: () => 'Dignitas +1', effect: (s) => fx.join('Three lines, all true.', fx.dignitas(s, 1)) },
      { label: 'Pay an antiquarian to find you a nobler descent.', hint: () => `−${FORGERY.toLocaleString()} denarii; dignitas +6 now. If you have an enemy, ${(EXPOSE * 100).toFixed(1)}% a month (about ${Math.round((1 - (1 - EXPOSE) ** 120) * 100)}% within ten years) he exposes it: a learning check (dignitas +2, or −8), or repaint the label (dignitas −4)`,
        blocked: (s) => (s.player.money < FORGERY ? 'Not enough money' : null),
        effect: (s) => { s.flags.maskForged = 1; return fx.join(fx.money(s, -FORGERY), 'The antiquarian finds, in a tradition preserved by a family of Tusculum, that your line goes back to a king of Alba Longa. The label says so in red.', fx.dignitas(s, 6)); } },
      { label: '"My scars are my ancestors."', hidden: (s) => !newMan(s), blocked: (s) => (newMan(s) ? null : 'Your house has masks already'), hint: (s) => `Popularity +4, Optimates −2: the new man's boast${s.year >= -107 ? ', as Marius made it' : ''}`,
        effect: (s) => fx.join('You tell the crowd that the nobles have their ancestors\' masks and you have your own wounds, and you show them.', fx.popularity(s, 4), fx.standing(s, 'optimates', -2)) },
    ],
  },
  mask_exposed: {
    id: 'mask_exposed', image: '🎭', title: () => 'A King of Alba Longa?',
    text: (s, c) => `${shortName(s.people[String(c.eid)])} has had an antiquarian of his own go through your pedigree, and reads the result aloud in the Senate: the king of Alba Longa never existed, the family of Tusculum is extinct, and the label beneath your mask was painted last year. The House is laughing.`,
    options: [
      { label: 'Answer him from the annals.', hint: (s) => `Learning check ${pct(answerChance(s))}: you bury him in citations and the laughter turns (dignitas +2, his opinion −10); otherwise dignitas −8`,
        effect: (s, c) => { const e = s.people[String(c.eid)]; if (fx.roll(s, answerChance(s))) { if (e) addOpinion(e, -10, 'you made a fool of him'); return fx.join(`You quote ${s.year > -149 ? 'Cato\'s Origins, Fabius Pictor' : 'Fabius Pictor, Cincius Alimentus'}, and two Greek historians nobody has read. By the end the House is not sure who is lying.`, fx.dignitas(s, 2)); } return fx.join('You quote an annalist who turns out to be the antiquarian you paid.', fx.dignitas(s, -8)); } },
      { label: 'Have the label repainted, and say nothing.', hint: () => 'Dignitas −4', effect: (s) => { s.flags.maskForged = 3; return fx.join('The king of Alba Longa disappears from your atrium overnight.', fx.dignitas(s, -4)); } },
    ],
  },
  mask_funeral: {
    id: 'mask_funeral', image: '⚱', title: () => 'The Masks at the Funeral',
    text: (s) => `An old aunt of your house has died, and the funeral will be the grandest in years: actors are hired to wear the masks of every consul in the family. Among them is the ancestor who died fighting for the Republic against the first of the Caesars. His mask has stood in the back of the cupboard ${s.year < 25 ? 'for a generation' : 'for generations'}. ${shortName(caesar(s)!)} will hear of what is carried, and what is not.`,
    valid: (s) => !!caesar(s) && s.year >= MASK_FROM,
    options: [
      { label: 'Carry his mask openly, with the others.', hint: () => 'Popularity +3, dignitas +3; Caesar\'s opinion −15', effect: (s) => { const c = caesar(s)!; addOpinion(c, -15, 'that mask at the funeral'); log(s, 'Men talk for weeks about the mask at your aunt\'s funeral.', 'info'); return fx.join('The crowd falls silent as it passes, and then murmurs.', fx.popularity(s, 3), fx.dignitas(s, 3), `Caesar's opinion −15, now ${c.opinion}.`); } },
      { label: 'Leave it in the cupboard.', hint: () => 'Caesar\'s opinion +3; and everyone notices which mask is missing (popularity +1)', effect: (s) => { const c = caesar(s)!; addOpinion(c, 3, 'you left that mask at home'); return fx.join('Of all the ancestors, the one who was not there is the one everyone saw.', fx.popularity(s, 1), `Caesar's opinion +3, now ${c.opinion}.`); } },
    ],
  },
};
Object.assign(EVENTS, EV);
