// The door from Conquest into a life (R733): "Live in this war" opens the page of a new life at the start from which this war can
// be lived, with a birth and an office from which a man comes to command. A leaf: it reads the lists and nothing else.
import { SCENARIOS, type Scenario } from '../../data/scenarios';
import type { Background } from '../types';
import { commandStart, IN_COMMAND, IN_OFFICE, officeStart } from '../inOffice';
import type { War } from '../../data/conquest';
import { yearLabel } from '../util';

export interface Door { scenario: string; background: Background; startAge: number; /** what the page says of it */ say: string; /** the war is over when the life begins */ past?: true }
/** years from one to another: there is no year nought */
const between = (a: number, b: number): number => b - a - (a < 0 && b > 0 ? 1 : 0);
/** The start before the war from which a man of thirty would still see it; where there is none, the one nearest in time. */
export function startFor(year: number, all: readonly Scenario[] = SCENARIOS): Scenario {
  const l = all.map((s) => ({ s, d: between(s.year, year) })), before = l.filter((x) => x.d >= 0 && x.d <= 30).sort((x, y) => x.d - y.d)[0];
  return (before ?? [...l].sort((x, y) => Math.abs(x.d) - Math.abs(y.d))[0]).s;
}
/** A house that has held the consulship: the shortest honest road to an army, and an office in his hands on the first day. */
const ROADS: readonly Background[] = ['nobilis', 'patrician', 'novus', 'miles'];
export function doorOf(w: War): Door {
  const s = startFor(w.year), background = ROADS.find((b) => s.backgrounds.includes(b) && officeStart(s.year, b)) ?? s.backgrounds[0], d = between(s.year, w.year);
  const when = d === 0 ? `${w.name}: it begins in this year` : `${w.name}: ${Math.abs(d)} ${Math.abs(d) === 1 ? 'year' : 'years'} ${d > 0 ? 'from now' : 'ago'}, in ${yearLabel(w.year)}`;
  // the war is burning when that life begins: he has an army in it on the first day (R799)
  if (d === 0 && commandStart(s.year, background)) return { scenario: s.id, background, startAge: IN_COMMAND, say: `${when}. You have four legions in it from the first day.` };
  return { scenario: s.id, background, startAge: officeStart(s.year, background) ? IN_OFFICE : 16, say: `${when}. A praetor commands armies: win that office.`, ...(d < 0 ? { past: true as const } : {}) };
}
