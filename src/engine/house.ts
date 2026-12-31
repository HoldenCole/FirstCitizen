// The house he lives in, for the words of every scene (R541c): a room up a tenement stair, rented rooms, or a house with
// an atrium; what he can pay; who serves him; how long a tie can have lasted between two men of their ages; whether he is
// at home in Rome. A scene that puts a steward beside a cobbler's boy, or a consul's grandson on a third floor, is wrong
// about the man. Most texts are mended by `houseWords`, which every shown text passes through (engine/rulerWords.ts,
// with the words in data/houseWords.ts); a scene whose whole matter needs a great house, or a poor room, asks here.
// Pure reads: no dice, no state.
import { orphan, orphanBoy, tookOf } from './solusState';
import type { GameState } from './types';
import { ARCH_BOY, FATHER_NAMED, FOR_ATRIUM, HOUSE_SWAPS, HOUSE_NAMED, KIN_DEAD, NOBODYS, NOBODYS_BOY, NO_FOREBEARS, UNGUARDED, type Lack } from '../data/houseWords';
import { birthOf, ofStanding } from './station';
import { houseHasMasks } from './util';

export type HouseKind = 'tenement' | 'rooms' | 'atrium';
/** What he could lay on the table today, debts taken off. */
const purse = (s: GameState): number => s.player.money - (s.player.debts ?? []).reduce((a, d) => a + d.amount, 0);
const owns = (s: GameState, ...types: string[]): boolean => s.player.properties.some((p) => types.includes(p.type));

/** A house with a hall is for a man of standing, or one who has the money of one; rooms are for a shop or a full purse. */
export function houseKind(s: GameState): HouseKind {
  if (owns(s, 'domus', 'villa', 'latifundium') || ofStanding(s) || houseHasMasks(s) || purse(s) >= 30_000) return 'atrium';
  return owns(s, 'insula', 'workshop') || purse(s) >= 5_000 ? 'rooms' : 'tenement';
}
export const hasAtrium = (s: GameState): boolean => houseKind(s) === 'atrium';
/** Slaves of his own in the house. */
export const hasSlaves = (s: GameState): boolean => (s.player.household ?? []).some((x) => !x.freed) || houseKind(s) !== 'tenement';
/** Somebody who keeps the house for him: a steward by name, or the household of a great house. */
export const hasSteward = (s: GameState): boolean => hasAtrium(s) || (s.player.household ?? []).some((x) => x.role === 'dispensator');
export const hasFreedmen = (s: GameState): boolean => hasAtrium(s) || (s.player.household ?? []).some((x) => x.freed);
/** Land in the country, with a man on it. */
export const hasLand = (s: GameState): boolean => owns(s, 'farm', 'vineyard', 'olive', 'latifundium', 'mine', 'villa') || (s.player.household ?? []).some((x) => x.role === 'vilicus');
/** What he can give without borrowing. */
export type Means = 'poor' | 'easy' | 'rich';
export const meansOf = (s: GameState): Means => { const n = purse(s); return n < 2_000 ? 'poor' : n < 20_000 ? 'easy' : 'rich'; };

/** Where he is: at home in Rome, or abroad in a camp, a governor's quarters or a lodging. */
export type Seat = 'rome' | 'camp' | 'quarters' | 'lodging';
export const seatOf = (s: GameState): Seat => (s.player.inRome ? 'rome' : s.player.soldier ? 'camp' : s.player.command || s.player.post ? 'quarters' : 'lodging');
export const abroad = (s: GameState): boolean => !s.player.inRome;

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
export const inWords = (n: number): string => COUNT[n] ?? ({ 30: 'thirty', 40: 'forty' } as Record<number, string>)[n] ?? String(n);
/** The years a tie between grown men can have lasted, at most `want`: neither did business, dined or rode with the other
 *  before he was sixteen. `men` are their ages (the dead man's at his death). */
export const tieYears = (want: number, ...men: number[]): number => Math.max(0, Math.min(want, ...men.map((a) => a - 16)));
/** "for twenty years", or as many as there can have been; '' when there was no time for it. */
export function forYears(want: number, ...men: number[]): string {
  const n = tieYears(want, ...men);
  return n < 1 ? '' : n === 1 ? 'for a year' : `for ${inWords(n > 20 && n < want ? Math.floor(n / 10) * 10 : n)} years`;
}

/** Scenes whose whole matter is a household: no change of words makes them true of a man who has none. */
const NEEDS: Record<string, (s: GameState, c: Record<string, string | number>) => boolean> = {
  trial_slaves: hasSlaves, sec_slave: hasSlaves, feud_informer: hasSlaves, christian_household: hasSlaves, episc_manumit: hasSlaves,
  episc_asylum: (s, c) => c.kind !== 'slave' || hasSlaves(s), testamentum: hasSteward, water_theft: (s) => houseKind(s) !== 'tenement',
};
export const houseHolds = (s: GameState, pe: { eventId: string; ctx: Record<string, string | number> }): boolean => NEEDS[pe.eventId]?.(s, pe.ctx) ?? true;

/** A present costs what it costs: a man who cannot lay the sum down does not carry it to a king (null: he can). */
export const cannotGive = (s: GameState, sum: number): string | null => (s.player.money < sum ? `You need ${sum.toLocaleString('en-US')} denarii.` : null);

const lacks = (s: GameState): Set<Lack> => {
  const out = new Set<Lack>();
  const kind = houseKind(s);
  if (kind !== 'atrium') { out.add('atrium'); out.add('litter'); out.add('cook'); if (!(s.player.household ?? []).some((x) => x.role === 'scriba')) out.add('secretary'); }
  if (kind === 'tenement') out.add('rooms');
  if (!hasSteward(s)) out.add('steward');
  if (!hasSlaves(s)) out.add('slaves');
  if (!hasFreedmen(s)) out.add('freedman');
  if (!hasLand(s) && kind !== 'atrium') out.add('land');
  if (s.player.clients < 1) out.add('clients');
  return out;
};
/** His people were not of Rome: a provincial or an Italian ally, the first of his house to live there, or a man born a
 *  slave. Nobody in the city knew his father. */
export const newToRome = (s: GameState): boolean => s.player.generation <= 1 && ['provincial', 'ally', 'conscript', 'freedman'].includes(birthOf(s));
/** His children are in the village, with their mother: a schoolmaster under a tree is what there is. */
export const villageSchool = (s: GameState): boolean => newToRome(s) && !!s.player.soldier;
/** Lines that give him a father or a grandfather at Rome, for the man who had none there; and lines that have his father
 *  or his mother speak, when they are dead. */
function kinWords(s: GameState, text: string): string {
  let out = text;
  if (newToRome(s)) for (const [a, b] of NO_FOREBEARS) out = out.replace(a, b);
  const pc = s.people[s.playerId];
  const lives = (id?: string): boolean => !!id && !!s.people[id]?.alive;
  if (!lives(pc?.fatherId)) for (const [a, b] of KIN_DEAD.father) out = out.replace(a, b);
  if (!lives(pc?.motherId)) for (const [a, b] of KIN_DEAD.mother) out = out.replace(a, b);
  if (!Object.values(s.people).some((p) => p.alive && p.gender === 'm' && p.familyId === s.playerFamilyId && p.id !== s.playerId && p.motherId && p.motherId === pc?.motherId)) for (const [a, b] of KIN_DEAD.brother) out = out.replace(a, b);
  return out;
}
const AWAY: Record<Seat, string> = { rome: '', camp: 'outside your tent', quarters: 'in the hall of your quarters', lodging: 'at the door of your lodging' };
const WAITS = /\b([Ww]aits?|[Ww]aiting|[Ss]tands?|[Ss]its?|[Ss]itting|is|are)\b((?: [\w'’-]+){0,3}) in your atrium\b/g;

/** A shown text in the words of the house he has: no steward for the boy of the Subura, no atrium up a tenement stair, and
 *  no caller in the atrium of a man who is a month's ride away from it. */
export function houseWords(s: GameState, text0: string): string {
  let out = wordsOfHouse(s, text0);
  if (out && orphan(s)) for (const [a, b] of tookOf(s) === 'friend' ? NOBODYS : [...NOBODYS, ...UNGUARDED]) out = out.replace(a, b);
  if (out && orphanBoy(s)) for (const [a, b] of tookOf(s) === 'street' ? [...NOBODYS_BOY, ...ARCH_BOY] : NOBODYS_BOY) out = out.replace(a, b);
  return out;
}
function wordsOfHouse(s: GameState, text0: string): string {
  const text = text0 && FATHER_NAMED.test(text0) ? kinWords(s, text0) : text0;
  if (!text || !HOUSE_NAMED.test(text)) return text;
  let out = text;
  if (abroad(s)) out = out.replace(WAITS, (_m, v: string, mid: string) => `${v}${mid} ${AWAY[seatOf(s)]}`);
  const l = lacks(s);
  if (!l.has('atrium')) for (const [a, b] of FOR_ATRIUM) out = out.replace(a, b);
  for (const sw of HOUSE_SWAPS) if (l.has(sw.lack)) for (const [a, b] of sw.swaps) out = out.replace(a, b);
  return out;
}
