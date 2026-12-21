// Which power a line of the annals speaks of (R515): its name and its people, less a word that another power standing
// that year has as its own ("Iberia" was Spain's and the Caucasus' kingdom's in 218–19 BC), and with the longer names of
// other powers struck out first. Shared by the World tab's cards and year strip (world.tsx) and the map's house deeds
// (map.tsx). Pure.
import { POWER_DEFS, type PowerDef } from '../data/powers';

const strip = (t: string): string => t.replace(/^the /, '');

/** The words that make a line of a year news of a power: its name and its people, less a word that another power
 *  standing that year has as its own name or people ("Iberia" is Spain's and the Caucasus' kingdom's in 218–19 BC: a
 *  line with it alone is news of neither); and the longer names of other powers that hold one of those words, struck out
 *  of a line before it is read ("the Iberians of the Caucasus" holds Spain's "Iberians"). */
export function newsKeys(def: PowerDef, year: number): { keys: string[]; longer: string[] } {
  const own = [strip(def.name), strip(def.people)].filter((k) => k.length > 2);
  const others = Object.values(POWER_DEFS).filter((o) => o.id !== def.id);
  const shared = new Set(others.filter((o) => year >= o.from - 1 && (o.to === undefined || year <= o.to + 1)).flatMap((o) => [strip(o.name), strip(o.people)]));
  const keys = own.filter((k) => !shared.has(k));
  // a longer word of another power is struck out only if it is not itself inside one of this power's own words (Spain's
  // "Iberians" holds the Caucasus' "Iberia", but it is also inside "the Iberians of the Caucasus")
  const longer = others.flatMap((o) => [strip(o.name), strip(o.people)]).filter((x) => own.some((k) => x !== k && x.includes(k)) && !own.some((k) => k.includes(x)));
  return { keys, longer };
}
