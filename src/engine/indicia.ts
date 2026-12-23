// What you hold against a man (R729): a thing with a name on it, in your chest till you use it. It is found by digging that
// builds up: first what a slave says, then a man who will swear, then the thing itself in the man's own hand; a month that
// finds nothing shows where to look, and the next one finds. It is spent once: in court (courts.ts, oratio.ts), in the House
// (oratio.ts, invective.ts), or before the man himself, in a letter or a bargain (below), or in a plot (machinae.ts).
// A state module: it opens no windows, so that the courts can read it. The old saves' `dirtOn` (a whole house) still counts.
import type { GameState, Person } from './types';
import { PROVINCES } from '../data/world';
import { headHere, headOf } from './rivalState';
import { absMonth } from './courts';

export type HoldKind = 'province' | 'votes' | 'debts' | 'will' | 'nights' | 'letters';
export interface Hold { who: string; k: HoldKind; w: 1 | 2 | 3; at: number }
export interface Indicia { held: Hold[]; /** whom you looked into: the month, and whether it was in vain */ dug: Record<string, { at: number; miss?: 1 }> }

const WHAT: Record<HoldKind, [string, string, string]> = {
  province: ['a clerk\'s word on $P', 'a man of $P who will swear', 'his own accounts for $P'],
  votes: ['talk of the votes he bought', 'the man who paid his voters', 'the list of the votes he bought'],
  debts: ['talk of debts he hides', 'a lender he has cheated', 'his bonds, with three lenders\' seals'],
  will: ['a story about an old man\'s will', 'a witness to the changed will', 'the will, with the line scraped out'],
  nights: ['a maid\'s story of his nights', 'the porter who let him in', 'his letters to another man\'s wife'],
  letters: ['a slave\'s word on his letters', 'the boy who carried his letters', 'his letters, in his own hand'],
};
/** His secret is his own: it is there before anybody looks, and it does not change. */
export function secretOf(s: GameState, p: Person): { k: HoldKind; where?: string } {
  const gov = p.offices.find((o) => (o as { province?: string }).province), where = (gov as { province?: string } | undefined)?.province;
  if (p.hist) return { k: (p.birthYear & 1) === 0 ? 'letters' : 'debts' };
  const all: HoldKind[] = p.traits.includes('honest') ? ['debts', 'letters'] : ['debts', 'letters', 'will', ...(p.spouseId ? ['nights' as const] : []), ...(p.offices.length ? ['votes' as const] : []), ...(where && PROVINCES[where] ? ['province' as const, 'province' as const] : [])];
  let h = s.seed >>> 0; for (const c of p.id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const k = p.traits.includes('greedy') && where && PROVINCES[where] ? 'province' : all[h % all.length];
  return k === 'province' ? { k, where } : { k };
}
export const held = (s: GameState): Hold[] => (s.indicia?.held ?? []).filter((h) => s.people[h.who]?.alive);
export const holdOn = (s: GameState, pid: string | undefined): Hold | undefined => held(s).find((h) => h.who === pid);
/** How much of him is in your chest: 0 to 3. */
export const dirtW = (s: GameState, p: Person | undefined): number => (!p ? 0 : s.sflags.dirtOn && s.sflags.dirtOn === p.familyId ? 3 : holdOn(s, p.id)?.w ?? 0);
export function holdName(s: GameState, p: Person): string {
  const h = holdOn(s, p.id); if (!h) return dirtW(s, p) ? 'a ledger of the bribes his house took' : '';
  const where = secretOf(s, p).where;
  // the kind is kept with the thing: what he has done since does not change what was found
  return WHAT[h.k][h.w - 1].replace('$P', h.k === 'province' && where ? PROVINCES[where].name : 'his province');
}
export const capital = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
export const indiciaOf = (s: GameState): Indicia => (s.indicia ??= { held: [], dug: {} });
/** Something comes into your hands. */
export function hold(s: GameState, p: Person, w: 1 | 2 | 3): Hold {
  const x = indiciaOf(s), h = x.held.find((y) => y.who === p.id);
  if (h) { h.w = Math.max(h.w, w) as Hold['w']; return h; }
  const n: Hold = { who: p.id, k: secretOf(s, p).k, w, at: absMonth(s) };
  x.held.push(n); return n;
}
/** …from somebody who works for you, against the head of a house: letters that would ruin him. */
export function holdHouse(s: GameState, famId: string): Person | undefined {
  const f = s.families[famId], p = f && (headHere(s, famId) ?? headOf(s, f));
  if (p) hold(s, p, 3); else s.sflags.dirtOn = famId;
  return p;
}
/** It is used, and is gone. */
export function spendHold(s: GameState, p: Person): void {
  if (s.sflags.dirtOn === p.familyId) { delete s.sflags.dirtOn; return; }
  if (s.indicia) s.indicia.held = s.indicia.held.filter((h) => h.who !== p.id);
}
/** The dead have nothing to hide. */
export function indiciaMonthly(s: GameState): void {
  if (!s.indicia) return;
  s.indicia.held = held(s);
  for (const k of Object.keys(s.indicia.dug)) if (!s.people[k]?.alive) delete s.indicia.dug[k];
  if (!s.indicia.held.length && !Object.keys(s.indicia.dug).length) delete s.indicia;
}
