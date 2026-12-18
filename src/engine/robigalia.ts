// The Robigalia. On 25 April, when the young wheat stands green, the flamen of Quirinus went out to the fifth
// milestone of the Via Claudia and sacrificed a red dog and a sheep to Robigus, the god of the rust that turns the ears
// red and empty (Ovid, Fasti 4.905). A landowner whose own fields showed the rust had his own choices to make.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { age, player } from './util';
import { PROPERTY_TYPES } from '../data/world';
import { isChristian } from './religionState';
import { pietas } from './religion';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const RITE_SAVES = 0.55;
export const LEAVE_SPREADS = 0.5;
export const farmsOf = (s: GameState) => s.player.properties.filter((p) => PROPERTY_TYPES[p.type]?.rural).length;
/** What the rust costs if it takes the crop: a year's grain off every estate, capped. */
export const rustLoss = (s: GameState) => Math.min(6000, 1500 * farmsOf(s));
export const burnCost = (s: GameState) => Math.round(rustLoss(s) / 3 / 100) * 100;

export function robigaliaMonthly(s: GameState): void {
  const pc = player(s);
  if (s.month !== 3 || s.gameOver || pc.exiled || s.pending.length || age(s, pc) < 18 || !farmsOf(s)) return;
  if (s.year - (s.flags.robigoAt ?? -9999) < 6 || !chance(s, 0.35)) return;
  s.flags.robigoAt = s.year;
  s.pending.push({ eventId: 'robigalia', ctx: {} });
}

function rust(s: GameState, p: number, saved: string): string {
  if (!chance(s, p)) return saved;
  return fx.join('By June the ears stand red and empty, field after field.', fx.money(s, -rustLoss(s)));
}

const EV: Record<string, EventDef> = {
  robigalia: {
    id: 'robigalia', image: '🌾', title: () => 'Rust in the wheat',
    text: (s) => `Your bailiff rides in from the country with a stalk of wheat in his fist. The young ears are spotted red: the rust has come to your ${farmsOf(s) > 1 ? 'estates' : 'estate'}, and if the weather stays warm and wet it will take the whole crop.\n\n${isChristian(s) || s.year >= 390 ? 'The old men in the villages still talk of the red dog that used to be killed for Robigus at the fifth milestone.' : 'It is the week of the Robigalia, when the flamen goes out to the fifth milestone to kill a red dog for the god of the rust.'}`,
    options: [
      { label: 'Go out to the grove of Robigus, and make your own offering.', hint: (s) => `Pietas +1; ${pct(RITE_SAVES)} the weather turns dry and the crop is saved; otherwise money −${rustLoss(s).toLocaleString()}`,
        hidden: (s) => isChristian(s), blocked: (s) => (isChristian(s) ? 'A Christian will not sacrifice to Robigus' : null),
        effect: (s) => fx.join('You pour wine and incense into the flame at the grove, and say the old prayer: "Rough Robigus, spare the young wheat."', pietas(s, 1), rust(s, 1 - RITE_SAVES, 'A dry wind comes down from the hills. The rust stops where it is.')) },
      { label: 'Have the priest bless the fields.', hint: (s) => `${pct(RITE_SAVES)} the weather turns dry and the crop is saved; otherwise money −${rustLoss(s).toLocaleString()}`,
        hidden: (s) => !isChristian(s), blocked: (s) => (!isChristian(s) ? 'There is no priest of Christ to ask' : null),
        effect: (s) => fx.join('The priest walks the field boundaries with a cross and holy water, and your tenants follow him singing.', rust(s, 1 - RITE_SAVES, 'A dry wind comes down from the hills. The rust stops where it is.')) },
      { label: 'Burn the sick fields before it spreads.', hint: (s) => `Money −${burnCost(s).toLocaleString()} for certain: a third of what the rust would take`,
        effect: (s) => fx.join('The smoke from your fields can be seen from the road for two days. The rest of the crop is clean.', fx.money(s, -burnCost(s))) },
      { label: 'Leave it to the weather.', hint: (s) => `${pct(LEAVE_SPREADS)} it spreads: money −${rustLoss(s).toLocaleString()}`,
        effect: (s) => rust(s, LEAVE_SPREADS, 'The weather turns dry on its own. You were lucky, and your bailiff tells you so.') },
    ],
  },
};
Object.assign(EVENTS, EV);
