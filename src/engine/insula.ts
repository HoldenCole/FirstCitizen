// The cracking tenement. Roman apartment blocks were built high, cheap and fast, and fell down often: Cicero wrote that
// two of his shops had collapsed and the rest were cracking, "so that not only the tenants but even the mice have
// moved out" (ad Atticum 14.9). Crassus made a fortune buying burning and falling buildings for next to nothing and
// rebuilding them with his own gangs of builder slaves (Plutarch, Crassus 2).
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { age, log, player } from './util';
import { PROPERTY_TYPES } from '../data/world';
import { mayStillSpeak } from './timeline';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const REPAIR = 4000;
export const PROP = 500;
export const PROP_FALLS = 0.15;
export const LEAVE_FALLS = 0.12;
export const SALE = 0.6; // of the block's price
const hasInsula = (s: GameState) => s.player.properties.some((p) => p.type === 'insula');
export const salePrice = () => Math.round(PROPERTY_TYPES.insula.cost * SALE);
const crassus = (s: GameState) => s.year >= -85 && s.year <= -54 && mayStillSpeak(s, 'crassus');

export function insulaMonthly(s: GameState): void {
  const pc = player(s);
  if (!hasInsula(s) || s.gameOver || pc.exiled || s.pending.length || age(s, pc) < 18) return;
  if (s.stats.monthsPlayed - (s.flags.insulaAt ?? -999) < 96 || !chance(s, 0.01)) return;
  s.flags.insulaAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'insula_cracks', ctx: {} });
}

/** The block comes down: the property is gone, and so are some of the people in it. */
function collapse(s: GameState): string {
  const i = s.player.properties.findIndex((p) => p.type === 'insula');
  if (i >= 0) s.player.properties.splice(i, 1);
  log(s, 'Your tenement block in the Subura has collapsed, with people inside.', 'bad');
  return fx.join('In the night there is a sound like thunder, and in the morning there is a heap of rubble where your block stood. They are still digging out the families from the top floors.', 'your insula is lost', fx.popularity(s, -4), fx.dignitas(s, -3));
}

const EV: Record<string, EventDef> = {
  insula_cracks: {
    id: 'insula_cracks', image: '🏚', title: () => 'Cracks in the Walls',
    valid: hasInsula,
    text: (s) => `Your agent for the Subura block comes in looking grey. There is a crack from the ground floor to the ${s.year < -100 ? 'third' : 'sixth'}, wide enough to put a hand in; the shopkeepers below say they hear the walls creak at night, and the tenants on the top floors are moving out. "Even the mice have gone," he says.\n\n${crassus(s) ? 'And an agent of Marcus Crassus has already been round, with an offer.' : 'And a speculator has already been round, with an offer.'}`,
    options: [
      { label: 'Rebuild the wall properly.', hint: () => `−${REPAIR.toLocaleString()} denarii for certain; the block is safe`, blocked: (s) => (s.player.money < REPAIR ? 'Not enough money' : null),
        effect: (s) => fx.join('Scaffolding goes up, and for three months nobody pays rent. Then it is sound again.', fx.money(s, -REPAIR)) },
      { label: 'Prop it up with timbers, and keep collecting rent.', blocked: (s) => (s.player.money < PROP ? 'Not enough money' : null), hint: () => `−${PROP}; ${pct(PROP_FALLS)} it comes down anyway: the block is lost, popularity −4, dignitas −3`,
        effect: (s) => (chance(s, PROP_FALLS) ? fx.join(fx.money(s, -PROP), collapse(s)) : fx.join('The beams creak, and hold. The tenants who stayed get a reduction in the rent, and complain anyway.', fx.money(s, -PROP))) },
      { label: 'Sell it to the speculator, as it stands.', labelFn: (s) => (crassus(s) ? 'Sell it to Crassus, as it stands.' : 'Sell it to the speculator, as it stands.'),
        hint: () => `+${salePrice().toLocaleString()} denarii (${pct(SALE)} of what it cost); the block is his problem`,
        effect: (s) => { const i = s.player.properties.findIndex((p) => p.type === 'insula'); if (i >= 0) s.player.properties.splice(i, 1); return fx.join(`${crassus(s) ? 'Crassus\'s agent' : 'The man'} pays on the spot. By the next month his builder slaves have the block down and a better one going up.`, fx.money(s, salePrice()), 'your insula is sold'); } },
      { label: 'Do nothing: blocks have cracks.', hint: () => `${pct(LEAVE_FALLS)} it comes down: the block is lost, popularity −4, dignitas −3`,
        effect: (s) => (chance(s, LEAVE_FALLS) ? collapse(s) : 'The crack gets no wider, for now. Your agent stops mentioning it.') },
    ],
  },
};
Object.assign(EVENTS, EV);
