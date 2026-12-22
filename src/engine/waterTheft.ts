// Stolen water. Frontinus, curator of the waters under Nerva, found that the aqueducts delivered far less to Rome
// than flowed into them: the water-men took bribes to fit wider pipes than a grant allowed, or to tap the mains
// secretly ("punctures") for private baths and gardens, and whole estates were watered from the public channels
// (de aquis 75-76, 112-115). The lex Quinctia of 9 BC fined such theft 100,000 sesterces.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, player, shortName } from './util';
import { enemyOf } from './rivalState';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const SAVED = 1500;
export const FOUND = 0.25;
export const FINE = 6000;
export const GRANT = 1000;
const URBAN = ['insula', 'baths', 'bakery', 'workshop', 'horrea'];
const turnOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 9);
const rival = (s: GameState, c: Record<string, unknown>): Person | undefined => { const p = s.people[String(c.rid ?? '')]; return p?.alive && !p.exiled ? p : undefined; };

export function waterTheftMonthly(s: GameState): void {
  const pc = player(s);
  if (s.year < -11 || s.year > 400 || !s.player.inRome || pc.exiled || !s.player.properties.some((p) => URBAN.includes(p.type)) || s.gameOver || s.pending.length) return;
  if (s.flags.waterYear && s.year - s.flags.waterYear < 12) return;
  if (!chance(s, 0.006)) return;
  s.flags.waterYear = s.year;
  s.pending.push({ eventId: 'water_theft', ctx: { rid: enemyOf(s)?.id ?? '' } });
}

const EV: Record<string, EventDef> = {
  water_theft: {
    id: 'water_theft', image: '🚰', title: () => 'Water from the public main',
    text: (s, c) => { const r = rival(s, c); return `Your steward has a confession, of the kind stewards make when they think they will be caught anyway. The pipe that feeds your building is three times the width of your grant: a water-man of the aqueduct fitted it, years ago, for a consideration, and has been paid a little every month since. The curator of the waters has begun measuring.${r ? ` The steward adds, helpfully, that ${shortName(r)}'s gardens are greener than any grant could make them.` : ''}`; },
    options: [
      { label: 'Pay the water-man a little more to keep measuring elsewhere.', hint: () => `Keep the water (+${SAVED} saved in fees); ${pct(FOUND)} the curator finds it: fine ${FINE.toLocaleString('en-US')} denarii, dignitas −4`,
        effect: (s) => {
          if (fx.roll(s, FOUND)) return fx.join('The curator\'s men dig up the street outside your door and hold up the pipe for the neighbours to admire. The fine is the law\'s, and so is the shame.', fx.money(s, -FINE), fx.dignitas(s, -4));
          return fx.join('The water-man is paid, the curator\'s men measure your neighbour\'s pipe twice, and your fountains go on running.', fx.money(s, SAVED));
        } },
      { label: `Confess, and pay for a proper grant (${GRANT}).`, hint: () => `−${GRANT}; dignitas +1: the curator mentions your honesty to the Princeps`,
        blocked: (s) => (s.player.money < GRANT ? `You need ${GRANT} denarii.` : null),
        effect: (s) => fx.join('You go to the curator before he comes to you, pay for the grant you should have had, and the pipe is changed. He thanks you warmly; it happens so rarely.', fx.money(s, -GRANT), fx.dignitas(s, 1)) },
      { label: 'Fix your own pipe quietly, then show the curator your enemy\'s.', labelFn: (s, c) => { const r = rival(s, c); return r ? `Fix your own pipe quietly, then show the curator ${shortName(r)}'s.` : 'Fix your own pipe quietly, then show the curator your enemy\'s.'; },
        hint: (s) => `Intrigue check (${pct(turnOdds(s))}): he is fined and shamed (his dignitas −8, his opinion −20); or your own old pipe is found first (fine ${FINE.toLocaleString('en-US')} denarii, dignitas −4, his opinion −20)`,
        blocked: (s, c) => (!rival(s, c) ? 'No enemy to inform on' : null), hidden: (s, c) => !rival(s, c),
        effect: (s, c) => {
          const r = rival(s, c)!; addOpinion(r, -20, 'You informed on his water pipe');
          if (fx.roll(s, turnOdds(s))) { r.dignitas = Math.max(0, r.dignitas - 8); return fx.join(`Your pipe is changed in a night. A week later an anonymous letter guides the curator's men to ${shortName(r)}'s garden wall, and the dig there draws a crowd.`, `${shortName(r)}'s dignitas −8`, 'his opinion −20'); }
          return fx.join(`The curator, acting on your letter, begins with the whole street, and your old pipe has not yet been changed.`, fx.money(s, -FINE), fx.dignitas(s, -4), `${shortName(r)}'s opinion −20`);
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
