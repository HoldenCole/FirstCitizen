// The town he was born in, what it gives him and what it costs him (R870). The scenes and the going home are engine/origo.ts.
import { bornThere, LEFT, PATRIA_BY_ID, STAT_ORDER, usualPatria, type Left, type Patria } from '../data/origines';
import type { Took, Why } from '../data/solus';
import { clamp } from './rng';
import type { Background, GameState, StatKey } from './types';

/** The town that was chosen for him; none in a game begun before there was a choice, or without a word of it. */
export const patria = (s: GameState): Patria | undefined => PATRIA_BY_ID[s.sflags.patria ?? ''];
/** …if he was born there himself, and it is not Rome. */
export const ownTown = (s: GameState): Patria | undefined => { const p = patria(s); return p && p.kind !== 'city' && (s.player.generation ?? 1) <= 1 ? p : undefined; };
/** What the town thinks of his house, 0 to 100. */
export const homeRegard = (s: GameState): number => s.flags.homeRegard ?? 20;

/** What the new-game pages ask. What is not answered is left to fate, by the seed of the game. */
export interface Origin { patria?: string; father?: StatKey; boy?: StatKey; left?: Left; /** what became of his people, if there is nobody left and nothing (engine/solusState.ts, R875), and who had him then */ alone?: Why; took?: Took }

export const NAMES: Record<StatKey, string> = { oratory: 'Oratory', martial: 'Martial', stewardship: 'Stewardship', learning: 'Learning', intrigue: 'Intrigue' };
export const lot = (seed: number, word: string): number => { let h = seed >>> 0; for (const ch of word) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
const LEFTS = Object.keys(LEFT) as Left[];
/** Is his father dead, and was he free? Only then did he leave him anything. */
export const wasLeft = (bg: Background): boolean => bg !== 'heir' && bg !== 'libertus';
/** Can he have been left with nobody? Not a man whose father is alive, nor one who was a slave until this morning. */
export const mayBeAlone = wasLeft;

/** The gifts of a place: one and one from Italy, two and one from over the sea; the city gives friends instead. */
export function giftsOf(p: Patria): Partial<Record<StatKey, number>> {
  if (p.kind === 'city') return {};
  return { [p.up[0]]: p.kind === 'province' ? 2 : 1, [p.up[1]]: 1 };
}
export const CITY_FRIENDS = { influence: 6, popularity: 3 };
/** All that the answers come to, for the page and for the game. */
export function giftsFrom(o: Origin): Partial<Record<StatKey, number>> {
  const out: Partial<Record<StatKey, number>> = { ...(o.patria ? giftsOf(PATRIA_BY_ID[o.patria]) : {}) };
  for (const k of [o.father, o.boy]) if (k) out[k] = (out[k] ?? 0) + 1;
  return out;
}
export const giftWords = (g: Partial<Record<StatKey, number>>): string => STAT_ORDER.filter((k) => g[k]).map((k) => `${NAMES[k]} +${g[k]}`).join(', ');
/** In words, what a town is to a man of this birth. */
export function comesOf(p: Patria, bg: Background, year: number): string {
  if (p.kind === 'city') return `You know the city: influence +${CITY_FRIENDS.influence}, popularity +${CITY_FRIENDS.popularity}`;
  const sneer = sneerAt(p, bg, year);
  return [giftWords(giftsOf(p)), `at an election +${homeVotes(p, 20)} from your own people, and more if you look after the town`, sneer ? `${sneer} for coming from there`.replace('-', '−') : ''].filter(Boolean).join('; ');
}

const HOUSES: readonly string[] = ['heir', 'patrician', 'nobilis'];
/** What it costs him at an election to come from there. A senator's son whose father was serving abroad is a Roman of Rome; the
 *  city got used to Italians, then to Spaniards, and after Severus nobody could remember what it had been about. */
export function sneerAt(p: Patria, bg: string, year: number): number {
  if (p.kind === 'city' || (HOUSES.includes(bg) && year < 60)) return 0;
  if (p.kind === 'italy') return year < 14 ? -2 : 0;
  return year < 14 ? -4 : year < 97 ? -3 : year < 193 ? -1 : 0;
}
export const homeVotes = (p: Patria, regard: number): number => (p.kind === 'city' ? 0 : p.kind === 'italy' ? 1 + Math.round(regard / 25) : Math.round(regard / 35));

/** The new man is given what his birth gives him. Rolls no dice. */
export function bornAt(s: GameState, o: Origin, bg: Background, auxLevy?: string): void {
  const pc = s.people[s.playerId], take = <T,>(list: readonly T[], word: string): T => list[lot(s.seed, word) % list.length];
  const asked = o.patria ? PATRIA_BY_ID[o.patria] : undefined;
  const p = asked && bornThere(asked, bg, s.year) ? asked : PATRIA_BY_ID[usualPatria(bg, s.year, auxLevy)];
  const all: Origin = { patria: p.id, father: o.father ?? take(STAT_ORDER, 'father'), boy: o.boy ?? take(STAT_ORDER, 'boy') };
  for (const [k, v] of Object.entries(giftsFrom(all))) pc.stats[k as StatKey] = clamp(pc.stats[k as StatKey] + v!, 0, 20);
  if (p.kind === 'city') { s.player.influence += CITY_FRIENDS.influence; s.player.popularity += CITY_FRIENDS.popularity; }
  s.sflags.patria = p.id;
  s.flags.homeRegard = 20;
  s.sflags.oriFather = all.father!;
  s.sflags.oriBoy = all.boy!;
  if (wasLeft(bg)) s.sflags.oriLeft = o.left ?? take(LEFTS, 'left');
}

/** The part of a candidate's score that is his birthplace. */
export function patriaParts(s: GameState): [string, number][] {
  const p = patria(s);
  if (!p || p.kind === 'city') return [];
  const out: [string, number][] = [], v = s.flags.patriaGone ? 0 : homeVotes(p, homeRegard(s)), n = s.player.generation > 1 ? 0 : sneerAt(p, s.sflags.background, s.year);
  if (v) out.push([`Your people from ${p.name}`, v]);
  if (n) out.push(['"And where is he from?"', n]);
  return out;
}
