// Consuls who took office late (R610). The years 53 and 52 BC opened with nobody in the chairs. In 53 the vote was held in
// July, after more than half a year of interreges (Dio 40.45; Appian, Civil Wars 2.19; Plutarch, Pompey 54). In 52 Pompey
// was made consul without a colleague in the month put in after February (Asconius 36 C; Plutarch, Pompey 54; Dio 40.50),
// and took Metellus Scipio beside him for the last five months (Plutarch, Pompey 55; Dio 40.51). The elections of the
// game choose the pair the summer before; on history's rails they wait here for their month. A player who has won one of
// the chairs has the year as he won it.
import { fastiOnRails } from './fasti';
import { isFree } from './timeline';
import type { GameState, Person } from './types';
import { log, shortName } from './util';

interface Late { month: number; who: (p: Person) => boolean; text: (names: string[], s: GameState) => string }
const LATE: Record<number, { opens: string; seats: Late[] }> = {
  [-53]: {
    opens: 'Nobody has been elected, and the year opens without consuls. The patrician senators name an interrex to hold the city for five days, and he names another for the next five.',
    seats: [{ month: 6, who: () => true, text: (n) => `After more than half a year of interreges the people have been let vote. ${n.join(' and ')} are consuls for the months that are left.` }],
  },
  [-52]: {
    opens: 'The year opens without consuls again, and with bands of armed men in the streets. An interrex holds the city, five days at a time.',
    seats: [
      { month: 1, who: (p) => /^pompey/.test(p.hist ?? ''), text: (n, s) => `In the month put in after February the interrex has declared ${n[0]} consul without a colleague. Nobody can remember such a thing.${isFree(s, 'cato') ? ' Even Cato voted for it, and said that any government was better than none.' : ''}` },
      { month: 7, who: () => true, text: (n) => `${n[0]} is consul beside Pompey for the last five months of the year. Pompey married his daughter in the spring, and chose him.` },
    ],
  },
};
const KEY = 'cosSeri';
/** The men still waiting for their month: none outside such a year. */
const awaited = (s: GameState): string[] => { const [y, ids] = (s.sflags[KEY] ?? '').split(':'); return Number(y) === s.year ? (ids ?? '').split(',').filter((id) => s.people[id]?.alive && !s.people[id].exiled) : []; };
/** The empty chairs are waiting for men who are still to come (engine/dictator.ts holds no election of its own for them). */
export const consulsAwaited = (s: GameState): boolean => awaited(s).length > 0;

/** At the turn of the year, when the pair has been sworn in: in such a year they have not been. */
export function consulsHeldBack(s: GameState): void {
  const late = LATE[s.year], ids = s.magistrates.consul ?? [];
  if (!late || !fastiOnRails(s) || !ids.length || ids.includes(s.playerId)) return;
  if (s.year === -52 && !ids.some((id) => /^pompey/.test(s.people[id]?.hist ?? ''))) return; // another man's year
  for (const id of ids) {
    const p = s.people[id];
    if (p.currentOffice === 'consul') p.currentOffice = undefined;
    p.offices = p.offices.filter((o) => !(o.office === 'consul' && o.year === s.year));
  }
  s.sflags[KEY] = `${s.year}:${ids.join(',')}`;
  s.magistrates.consul = [];
  log(s, late.opens, 'politics');
}

/** Each takes the chair in his month. */
export function consulsLateMonthly(s: GameState): void {
  const late = LATE[s.year];
  if (!late || !s.sflags[KEY]) return;
  for (const seat of late.seats) {
    const men = awaited(s).filter((id) => seat.who(s.people[id]));
    if (s.month < seat.month || !men.length) continue;
    for (const id of men) {
      const p = s.people[id];
      p.offices.push({ office: 'consul', year: s.year });
      p.currentOffice = 'consul';
    }
    s.magistrates.consul = [...(s.magistrates.consul ?? []), ...men];
    s.sflags[KEY] = `${s.year}:${awaited(s).filter((id) => !men.includes(id)).join(',')}`;
    s.sflags[`cosYear_${s.year}`] = s.magistrates.consul.join(',');
    log(s, seat.text(men.map((id) => shortName(s.people[id])), s), 'politics');
  }
  if (!awaited(s).length) delete s.sflags[KEY];
}
/** The men who give such a year its name, once they have sat. */
export const lateConsuls = (s: GameState, year: number): string[] => (s.sflags[`cosYear_${year}`] ?? '').split(',').filter((id) => s.people[id]).map((id) => shortName(s.people[id]));
