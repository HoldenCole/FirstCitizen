// The Tiber rises. Rome floods from the river most winters and badly every few years: the Forum is a lake, the
// warehouses by the wharves go under, and the tenements of the low ground fall when the water softens their
// footings. In 54 BC the flood came days after Gabinius was acquitted of restoring a king against the Sibyl's
// warning, and all Rome said the gods were drowning the city for the jury's verdict (Dio 39.61). Augustus at last
// gave the banks to a board of curators.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import * as fx from './effects';
import { ritesBanned } from './riteLaw';
import { addOpinion, player, shortName } from './util';
import { enemyOf } from './rivalState';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const LOW = ['insula', 'horrea', 'bakery', 'workshop', 'baths'];
export const SOAK = 25;
export const BOATS = 2000;
const blameOdds = (s: GameState) => fx.checkChance(s, 'oratory', 10);
const low = (s: GameState) => s.player.properties.filter((p) => LOW.includes(p.type));
const target = (s: GameState, c: Record<string, unknown>): Person | undefined => { const p = s.people[String(c.rid ?? '')]; return p?.alive && !p.exiled ? p : undefined; };

export function floodMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || !s.player.inRome || pc.exiled || ![0, 1, 2, 11].includes(s.month) || (s.flags.floodYear && s.year - s.flags.floodYear < 15) || !chance(s, 0.012)) return;
  s.flags.floodYear = s.year;
  const r = pc.senator ? enemyOf(s) : undefined;
  s.pending.push({ eventId: 'tiber_flood', ctx: { rid: r?.id ?? '' } });
}

const soak = (s: GameState, d: number) => {
  const ps = low(s); if (!ps.length) return '';
  for (const p of ps) p.condition = clamp(p.condition - d, 0, 100);
  return `condition −${d} for your ${ps.length} building${ps.length > 1 ? 's' : ''} on the low ground`;
};

const EV: Record<string, EventDef> = {
  tiber_flood: {
    id: 'tiber_flood', image: '🌊', title: () => 'The Tiber Rises',
    text: (s, c) => { const r = target(s, c); const n = low(s).length; return `Three days of rain in the hills, and the river comes over the wharves in the night. By morning boats are rowing across the Forum Boarium and the Velabrum is a brown lake with roofs in it. The tenements of the low ground are cracking as the water eats their footings.${n === 1 ? ' One of your buildings stands in it.' : n ? ` ${n} of your buildings stand in it.` : ''}\n\nIn the Curia, which is dry, the talk is already of ${s.year >= 392 ? 'whose sins have done it' : 'which god is angry, and why'}.${r ? ` More than one senator has looked meaningfully at ${shortName(r)}.` : ''}`; },
    options: [
      { label: `Hire every boat on the river for the drowned quarters (${BOATS}).`, hint: (s) => `−${BOATS}; popularity +6, the populares +4${low(s).length ? `; your own buildings soak meanwhile (condition −${SOAK})` : ''}`,
        blocked: (s) => (s.player.money < BOATS ? `You need ${BOATS} denarii.` : null),
        effect: (s) => fx.join('Your boats go up and down the flooded streets all day, taking families off roofs and handing bread in at upper windows. The boatmen tell everyone whose silver it is.', fx.money(s, -BOATS), fx.popularity(s, 6), fx.standing(s, 'populares', 4), soak(s, SOAK)) },
      { label: 'Tell the Senate whose sin the gods are punishing.', labelFn: (s, c) => { const r = target(s, c); return r ? `Tell the Senate ${ritesBanned(s) ? 'that Heaven is' : 'the gods are'} punishing what ${shortName(r)} did.` : 'Tell the Senate whose sin the gods are punishing.'; },
        hint: (s) => `Oratory check (${pct(blameOdds(s))}): the city believes you (his dignitas −10, his opinion −15, your influence +3); or the Senate thinks it beneath you (dignitas −3, his opinion −15)${low(s).length ? `; your buildings soak (condition −${SOAK})` : ''}`,
        blocked: (s, c) => (!target(s, c) ? 'No enemy of yours to blame' : null), hidden: (s, c) => !target(s, c),
        effect: (s, c) => {
          const r = target(s, c)!; addOpinion(r, -15, 'You blamed him for the flood before the Senate');
          if (fx.roll(s, blameOdds(s))) { r.dignitas = Math.max(0, r.dignitas - 10); return fx.join(`You remind the Fathers, gravely, of what ${shortName(r)} did, and of what ${ritesBanned(s) ? 'the Scriptures say' : 'the Sibyl says'} of such things. By evening the boatmen are cursing his name.`, `${shortName(r)}'s dignitas −10`, `his opinion −15`, fx.influence(s, 3), soak(s, SOAK)); }
          return fx.join(ritesBanned(s) ? 'You hint at the anger of Heaven. An old consular asks drily whether Heaven was also angry last winter, and the year before. Laughter.' : 'You hint at the gods\' anger. An old consular asks drily whether the gods also flooded the river last winter, and the year before. Laughter.', fx.dignitas(s, -3), `${shortName(r)}'s opinion −15`, soak(s, SOAK));
        } },
      { label: 'Get your own goods and tenants out first.', hint: () => `Your buildings' condition −${Math.round(SOAK / 3)}, not more; costs 500 denarii; popularity −2`,
        blocked: (s) => (!low(s).length ? 'You own nothing on the low ground' : s.player.money < 500 ? 'You need 500 denarii.' : null),
        effect: (s) => fx.join('Your men carry the stores up to the top floors and shore the walls with timber, while the neighbours shout for help that does not come.', soak(s, Math.round(SOAK / 3)), fx.money(s, -500), fx.popularity(s, -2)) },
      { label: 'Wait on the Palatine for the water to go down.', hint: (s) => (low(s).length ? `Your buildings soak (condition −${SOAK})` : 'Nothing lost but sleep'),
        effect: (s) => fx.join('In four days the river goes back to its bed, leaving a stinking yard of mud in every ground floor.', soak(s, SOAK)) },
    ],
  },
};
Object.assign(EVENTS, EV);
