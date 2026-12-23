// Where each step of a man's last day is drawn (ui/places.ts). Pure.
import { DEATHS, FALLS, type Manner, type RestKey } from '../data/mortes';

const REST_PLACE: Record<RestKey, string> = { letter: 'study', loan: 'hall', words: 'yard', wish: 'loom', coins: 'kitchen', slave: 'atrium', tree: 'garden', stranger: 'doorstep', ring: 'tent', home: 'tent', promise: 'camp' };
export function evePlace(c: Record<string, string | number>): string | undefined {
  if (!c.ev) return undefined;
  if (Number(c.n ?? 0) === 0) return REST_PLACE[String(c.rest) as RestKey];
  return (DEATHS.find((d) => d.id === c.ev) ?? FALLS[String(c.ev) as Manner]?.[Number(c.vi ?? 0)])?.pl;
}
