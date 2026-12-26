// Home from the war (R790): the door from a war won in Conquest into a life of the same house. "Live in this war" opens the years
// before a war (door.ts); this one opens the years after it, with what he won: the place, the name of his best band, and the
// people he beat (engine/avitum.ts makes a quarrel of six scenes out of them). Only for wars that Rome, or he who won them in
// history, has won here as well: the life goes on in the world as it was.
import { SCENARIOS } from '../../data/scenarios';
import type { WarId } from '../../data/conquest';
import { FOREIGN } from './duxNames';
import { HEIRS, type Legacy } from '../avitumState';
import { IN_OFFICE, officeStart } from '../inOffice';
import type { Door } from './door';
import { isMade } from './factum';
import { between, mix } from './dux';
import { armiesOf, placeOf, sideOf, yearAt, type Conquest, type Unit } from './state';
import { seatOf } from './rules';
import { yearLabel } from '../util';

/** What each war is called at home, long afterwards. */
const SAID: Partial<Record<WarId, string>> = {
  scipio: 'the war in Spain', sicily: 'the war for Sicily', hannibal: 'the war with Hannibal', mithridates: 'the war with Mithridates', gaul: 'Caesar\'s war in Gaul',
  pharsalus: 'the war with Pompey', actium: 'the war with Antony', four: 'the year of the four emperors', dacia: 'the war in Dacia', aurelian: 'the war with Palmyra',
};
/** The commander whom the player made, as the page of a new life writes him. */
export interface Named { praenomen?: string; nomen?: string; cognomen?: string }
export const namesOf = (c: Conquest): Named => { const l = c.me === 0 ? c.dux?.name.split(' ') ?? [] : []; return l.length === 3 ? { praenomen: l[0], nomen: l[1], cognomen: l[2] } : {}; };
export interface HomeDoor extends Door, Named { avitum: Legacy; /** what he was to the man who will live: 'grandson' */ as: string }
const AS = ['', 'son', 'grandson', 'great-grandson'];
const KIN = ['', 'father', 'grandfather', 'great-grandfather'];

/** Nobody hangs a picture in Rome of how he took Rome. */
const HOME = (c: Conquest): string | undefined => Object.keys(c.towns).find((k) => placeOf(c, k).name === 'Rome');

export function homeDoor(c: Conquest): HomeDoor | undefined {
  const year = yearAt(c), said = SAID[c.war]; if (c.phase !== 'over' || c.won !== c.me || c.me !== 0 || !said || isMade(c.war) || c.two) return undefined;
  const seat = seatOf(c, 1), worth = (k: string): number => (k === seat ? 100 : 0) + (placeOf(c, k).rank === 'open' ? 0 : 20) + placeOf(c, k).worth;
  const took = Object.keys(c.towns).filter((k) => c.towns[k].owner === 0 && placeOf(c, k).of === 1 && k !== HOME(c)).sort((x, y) => worth(y) - worth(x))[0]; if (!took) return undefined;
  const next = SCENARIOS.filter((x) => between(year, x.year) > 0).sort((x, y) => x.year - y.year)[0]; if (!next) return undefined;
  const background = HEIRS.find((b) => next.backgrounds.includes(b)); if (!background) return undefined;
  const g = sideOf(c, 0).general.name, d = c.dux, gap = between(year, next.year), gens = Math.max(1, Math.round((gap + 8) / 34));
  const best = armiesOf(c, 0).flatMap((a) => a.units).sort((x: Unit, y: Unit) => Number(!!y.title) - Number(!!x.title) || y.vet - x.vet)[0];
  const role = d?.role === 2 ? 'in command' : d?.role === 1 ? 'with an army of his own' : `legate to ${g}`, l = sideOf(c, 1).look, names = l === 'romans' ? ['Numerius Magius', 'Decimus Vibbius', 'Gaius Pontidius'] : FOREIGN[l];
  const place = placeOf(c, took).name.replace(/^The /, 'the '), { nomen, cognomen } = namesOf(c), kin = KIN[gens] ?? 'ancestor', in3 = Math.abs(mix(c.seed, 'gate')) % names.length;
  const avitum: Legacy = { war: said, year, gens, role, place, band: best?.title ?? 'The first through the gate', people: l, foe: names[in3], ...(d ? { name: d.name } : {}), ...(d?.fell ? { fell: placeOf(c, d.fell.at)?.name ?? place } : {}) };
  return { scenario: next.id, background, startAge: officeStart(next.year, background) ? IN_OFFICE : 16, avitum, as: AS[gens] ?? 'heir', ...(nomen ? { nomen, cognomen } : {}),
    say: `${d ? `Your ${kin} ${d.name}` : `Your ${kin}, ${role},`} took ${place} in ${yearLabel(year)}. Ancestry +5, and somebody in Rome says that it was not he.` };
}
