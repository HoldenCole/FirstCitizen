// The months of a siege, a sack, the lists or a city full of soldiers (R709): what is not offered in them, what a man may still
// do, and four things that belong to such a month alone. The dates and the words are data/malaTempora.ts. A leaf of state
// here; the actions are engine/malaActiones.ts.
import type { GameState } from './types';
import { BAD, CINNA, DUTY_AFTER, DUTY_IN, NOT_NOW, STILL, type Bad } from '../data/malaTempora';
import { fastiOnRails } from './fasti';
import { age, player } from './util';

const o = ([y, m]: [number, number]): number => y * 12 + m;
const now = (s: GameState): number => s.year * 12 + s.month;
/** The bad time this is, if it is one and history is on its rails. */
export const darkTime = (s: GameState): Bad | undefined => { const t = now(s); const b = BAD.find((x) => t >= o(x.dark[0]) && t <= o(x.dark[1])); return b && fastiOnRails(s) ? b : undefined; };
/** The worst of it. */
export const worst = (s: GameState): Bad | undefined => { const b = darkTime(s); return b && now(s) >= o(b.shut[0]) && now(s) <= o(b.shut[1]) ? b : undefined; };
/** He is in Rome, grown, and no soldier or emperor: his days are what the city's are. */
export const shutIn = (s: GameState): Bad | undefined => (s.player.inRome && !s.player.soldier && !s.player.command && !player(s).exiled && s.princepsId !== s.playerId && age(s, player(s)) >= 16 ? worst(s) : undefined);

const SCENES = NOT_NOW.filter((x) => !x.endsWith('*')), KINDS = NOT_NOW.filter((x) => x.endsWith('*')).map((x) => x.slice(0, -1));
const lightSet = new Set(SCENES), still = new Set(STILL);
/** A scene for a quiet year. */
export const notNow = (s: GameState, id: string): boolean => (lightSet.has(id) || KINDS.some((k) => id.startsWith(k))) && s.player.inRome && !!darkTime(s);
/** Does the Actions page still have this on it? */
export const stillDone = (s: GameState, id: string): boolean => id.startsWith('mala_') || still.has(id) || !shutIn(s);

/** What he did at his post, in such a month or in the four after it; none in an ordinary month. */
export function dutyThen(s: GameState): string | undefined {
  if (!s.player.inRome) return undefined;
  const w = worst(s);
  if (w) { const l = w.id === 'cinna' ? CINNA.in : DUTY_IN[w.kind]; return l[s.month % l.length]; }
  if (!fastiOnRails(s)) return undefined;
  const t = now(s), b = BAD.find((x) => t > o(x.shut[1]) && t <= o(x.shut[1]) + 4);
  const l = b && (b.id === 'cinna' ? CINNA.after : DUTY_AFTER[b.kind]);
  return l && l[s.month % l.length];
}
/** Where the emperor's people were who read the reports: the Palatine, Milan from about 291, Ravenna from 402. */
export const courtSeat = (s: GameState): string => (s.year < 291 ? 'the Palatine' : s.year < 402 ? 'the court' : 'Ravenna');
