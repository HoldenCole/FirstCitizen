// A rival's letters. Romans of affairs wrote everything down and kept copies, and their freedmen and secretaries
// knew where. Letters were read aloud in the Senate to ruin men (Cicero read out the captured letters of the
// Catilinarians, Antony read Cicero's private notes back at him). A secretary turned away by his master knows what
// his master's correspondence is worth, and to whom.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { enemyOf } from './rivalState';
import { chance } from './rng';
import { addOpinion, addRelation, age, player, shortName } from './util';
import * as fx from './effects';

export const PRICE = 3000;

export function rivalLettersMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled || s.pending.length || !s.player.inRome || !pc.senator || age(s, pc) < 28) return;
  if (s.stats.monthsPlayed - (s.flags.rivalLettersAt ?? -999) < 144 || !chance(s, 0.006)) return;
  const r = enemyOf(s, (p) => !p.hist);
  if (!r) return;
  s.flags.rivalLettersAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'rival_letters', ctx: { rid: r.id } });
}

const EV: Record<string, EventDef> = {
  rival_letters: {
    id: 'rival_letters', image: '✉', title: (s, c) => `${shortName(s.people[String(c.rid)])}'s letters`,
    text: (s, c) => { const r = s.people[String(c.rid)]; return `A thin Greek with ink on his fingers is waiting in your atrium. He was ${shortName(r)}'s secretary for eleven years, until last month, when his master turned him out over a missing cup he did not take. He has brought a box. In it are copies of his master's letters: to his friends, to his creditors, about you. He would like ${PRICE.toLocaleString()} denarii, and a ship to somewhere else.`; },
    valid: (s, c) => !!s.people[String(c.rid)]?.alive,
    options: [
      { label: 'Buy them, and read them out in the Senate.', hint: () => `Money −${PRICE.toLocaleString()}; your rival's dignitas −30 and his house −15; his opinion −40; your dignitas −3 (a slave's theft, however useful)`,
        blocked: (s) => (s.player.money < PRICE ? 'Not enough money' : null),
        effect: (s, c) => {
          const r = s.people[String(c.rid)];
          r.dignitas = Math.max(0, r.dignitas - 30); addOpinion(r, -40, 'you read his letters to the Senate'); addRelation(s, r.familyId, -15);
          return fx.join(`You read the best of them aloud: what ${shortName(r)} said of the consuls, of his own colleagues, of his wife's family. The House enjoys it enormously, and remembers who read them. (${shortName(r)}'s dignitas −30, his opinion −40, his house −15)`, fx.money(s, -PRICE), fx.dignitas(s, -3));
        } },
      { label: 'Buy them, and let him know you have them.', hint: () => `Money −${PRICE.toLocaleString()}; his opinion +20 (a man who knows you hold his letters is careful of you), but he will not forgive it: his house −10`,
        blocked: (s) => (s.player.money < PRICE ? 'Not enough money' : null),
        effect: (s, c) => {
          const r = s.people[String(c.rid)];
          addOpinion(r, 20, 'you bought his letters, and told him so'); addRelation(s, r.familyId, -10);
          return fx.join(`You send ${shortName(r)} one letter, the least important, with your compliments. He is very civil to you in the Senate after that. (His opinion +20, his house −10)`, fx.money(s, -PRICE));
        } },
      { label: 'Buy them, and send them back to him unread.', hint: () => `Money −${PRICE.toLocaleString()}; his opinion +30; dignitas +4 (the story gets out, and does you credit)`,
        blocked: (s) => (s.player.money < PRICE ? 'Not enough money' : null),
        effect: (s, c) => { const r = s.people[String(c.rid)]; addOpinion(r, 30, 'you returned his letters unread'); return fx.join(`You send the box to ${shortName(r)} with the seals unbroken. He does not thank you, but he stops speaking against you. (His opinion +30)`, fx.money(s, -PRICE), fx.dignitas(s, 4)); } },
      { label: 'Send the man away.', hint: () => 'Nothing gained or lost (he will try another house)', effect: () => 'He bows, takes his box, and goes down the hill to try someone else.' },
    ],
  },
};
Object.assign(EVENTS, EV);
