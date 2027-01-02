// Your man abroad (R477): the state a freedman set up in a trading city keeps, read without changing anything. The
// scenes, the action and the month are engine/institor.ts; the cities and their dated disasters data/emporia.ts.
// Kept in flags and sflags under 'inst:', one slot per man (1, or 2 for a house worth INST.rich):
//   sflags inst:<n>:city, :name (his full name), :pat (the head of house who sent him), :king (the ruler his letters
//     last named), :wife (his wife's name), :nowife (the woman you would not let him marry), :son, :free ('yes'/'no'),
//     :chance ('won'/'lost'/'no'), :fellow ('paid'/'freed'/'failed'/'left'), :who (that Italian's name), :told (the
//     news his letters have given, newest last)
//   flags inst:<n>:id (the man's serial, inst:serial), :since (absolute month he set up), :house (the year the house
//     first had a man in that city), :stake, :born, :regard (0–100), :gen (1, or 2 for his son…), :letter (absolute
//     month of his last letter), :earned, :wed (year), :sonBorn (year), :held (1 while a king holds him in a war),
//     :bellum (1 once that war's scene is queued), :doomed (1 while a disaster's scene waits), :dead (1 while his heir's
//     scene waits), :chanceAt, :fellowAt, :freeAt, :nowifeAt (absolute months: his letters mention these for a few
//     years), :wrote (absolute month you last wrote to him), :keep (1 while the profit stays in the business), :last and
//     :lastAt (what the last October brought, and its year), :shown (1 once his first accounts have been a scene), :gift, :oldAt, :wasHeld (the year he was let go)
//   flags inst:cl:<disaster> (the year it fell due, once; whoever was there), inst:seen:<disaster> (the month its war's
//     chapter was first seen fought, for a lag)
//   sflags inst:past: the men the house had abroad who are gone, "city|name|from|to|fate" joined by ';' (the last 12),
//     for the map of a life (agentMarks)
import type { GameState } from './types';
import { EMPORIUM_BY_ID, type Emporium } from '../data/emporia';
import { POWER_DEFS, powerExists } from '../data/powers';
import { PROVINCES } from '../data/world';
import { netWorth, yearLabel } from './util';

export const INST = {
  /** a house worth this much may keep a second man abroad */
  rich: 1_000_000,
  /** the head of house's age to send one */
  minAge: 18,
  /** October: the year's accounts come home after the sailing season */
  accounts: 9,
  /** a man's first accounts wait until he has traded this many months */
  firstAccounts: 6,
  /** what is left of a good year's profit when a war touches his trade, raiders are out on his sea, his king is at
   *  war with another power, or Rome is at war with itself */
  warCut: 0.45,
  pirateCut: 0.7,
  kingsCut: 0.75,
  civilCut: 0.8,
  /** a good year's odds before the times and the man */
  goodYear: 0.82,
  /** a bad year still brings this share of a good one */
  badYear: 0.15,
  /** his own man's share once he has his freedom in full, and a married man's steadier trade */
  freeShare: 0.75,
  wifeBonus: 1.05,
  /** a venture through his port (data/emporia.ts ventures), once he has traded this many months */
  edge: 0.04,
  edgeMonths: 6,
  /** what a business wound up brings home of the stake */
  windUp: 0.8,
  /** a year held by a king at war: his chance to die in prison */
  heldDeath: 0.05,
  /** a letter with nothing new in it is skipped this often (he writes when there is something to say) */
  quietSkip: 0.5,
  /** his first letter always comes this many months after he sails, and no silence is longer than this (R893) */
  firstWord: 2,
  silence: 13,
  /** a letter of yours: the months between two, and what it does for his regard */
  wait: 4,
  kind: 4,
  /** money put into the business: the share of the city's stake each time, and the most he can use, in stakes */
  more: 0.5,
  most: 3,
} as const;

export const SLOTS = [1, 2] as const;
export type Slot = (typeof SLOTS)[number];
export const ik = (n: number | string, f: string): string => `inst:${n}:${f}`;
const absMonth = (s: GameState): number => s.year * 12 + s.month;

/** A man of the house abroad, as his slot records him. */
export interface Man {
  n: Slot;
  id: number;
  city: Emporium;
  name: string;
  /** his own name: "Eros" of Marcus Tullius Eros */
  short: string;
  since: number;
  house: number;
  stake: number;
  born: number;
  regard: number;
  gen: number;
  held: boolean;
  dead: boolean;
  doomed: boolean;
  wife?: string;
  nowife?: string;
  son?: string;
  sonBorn?: number;
  free?: string;
  chance?: string;
  fellow?: string;
  who?: string;
  pat?: string;
}

export const shortOf = (name: string): string => name.split(' ').pop() ?? name;

/** The man in a slot, if there is one. */
export function manIn(s: GameState, n: number): Man | undefined {
  const cityId = s.sflags[ik(n, 'city')];
  const city = cityId ? EMPORIUM_BY_ID[cityId] : undefined;
  if (!city || (n !== 1 && n !== 2)) return undefined;
  const f = (k: string) => s.flags[ik(n, k)];
  const t = (k: string) => s.sflags[ik(n, k)] || undefined;
  const name = s.sflags[ik(n, 'name')] ?? 'your freedman';
  return {
    n: n as Slot, id: f('id') ?? 0, city, name, short: shortOf(name), since: f('since') ?? absMonth(s), house: f('house') ?? s.year,
    stake: f('stake') ?? city.stake, born: f('born') ?? s.year - 30, regard: f('regard') ?? 60, gen: f('gen') ?? 1,
    held: !!f('held'), dead: !!f('dead'), doomed: !!f('doomed'),
    wife: t('wife'), nowife: t('nowife'), son: t('son'), sonBorn: f('sonBorn'), free: t('free'), chance: t('chance'), fellow: t('fellow'), who: t('who'), pat: t('pat'),
  };
}

/** The house's men abroad who are trading now (not dead, nor waiting on a disaster's scene). */
export const liveMen = (s: GameState): Man[] => SLOTS.map((n) => manIn(s, n)).filter((m): m is Man => !!m && !m.dead && !m.doomed);
/** Every slot with a man in it, whatever his state. */
export const allMen = (s: GameState): Man[] => SLOTS.map((n) => manIn(s, n)).filter((m): m is Man => !!m);
/** How many men the house may keep abroad: one, or two for the very rich. */
export const maxMen = (s: GameState): number => (netWorth(s) >= INST.rich ? 2 : 1);
/** A slot free for a new man, if the house may have another. */
export function freeSlot(s: GameState): Slot | undefined {
  if (allMen(s).length >= maxMen(s)) return undefined;
  return SLOTS.find((n) => !s.sflags[ik(n, 'city')]);
}

/** Whose land the city lies in this year: a power, a province, or 'free'. */
export function landOf(e: Emporium, year: number): string {
  let at = e.lies[0]?.[1] ?? 'free';
  for (const [y, id] of e.lies) if (y <= year) at = id;
  return at;
}
/** The power whose land the city lies in this year, while that power stands (none in a free city or a province). */
export function landPower(s: GameState, e: Emporium): string | undefined {
  const id = landOf(e, s.year);
  const def = POWER_DEFS[id];
  return def && powerExists(def, s.year) && !s.foreign?.[id]?.gone ? id : undefined;
}
/** The province the city lies in this year: its own, or the one that holds it while its power is gone. */
export function landProvince(s: GameState, e: Emporium): string | undefined {
  const id = landOf(e, s.year);
  if (PROVINCES[id]) return id;
  return landPower(s, e) ? undefined : e.prov;
}
/** Is the city open to a new man of the house this year (its years, and its own condition)? */
export function cityOpen(s: GameState, e: Emporium): boolean {
  return e.open.some(([a, b]) => a <= s.year && s.year <= b) && (!e.when || e.when(s));
}
/** A good year's share of the stake in this year (Rhodes earned less once Delos was free). */
export const yieldIn = (e: Emporium, year: number): number => (e.yieldFrom && year >= e.yieldFrom[0] ? e.yieldFrom[1] : e.yield);

// —— his port and your ventures (engine/commerce.ts) ——
/** The man of the house at a port a venture sails through, if one has traded there long enough. */
function edgeMan(s: GameState, kind: string): Man | undefined {
  return liveMen(s).find((m) => !m.held && m.city.ventures?.includes(kind) && absMonth(s) - m.since >= INST.edgeMonths);
}
/** A venture's odds from your man at its port: +4%, or nothing. */
export const ventureEdge = (s: GameState, kind: string): number => (edgeMan(s, kind) ? INST.edge : 0);
/** …in words, for the venture's odds ("your freedman Eros at Alexandria: +4%"); '' when there is none. */
export function ventureEdgeNote(s: GameState, kind: string): string {
  const m = edgeMan(s, kind);
  return m ? `your freedman ${m.short} at ${m.city.name}: +${Math.round(INST.edge * 100)}%` : '';
}

// —— the record of the house's men abroad, for the map of a life ——
/** How a man's time abroad ended: came home, died there of age, killed or carried off in a disaster, lost (written
 *  off and never heard of again), handed to his son, or fled a war. */
export type ManFate = 'home' | 'died' | 'killed' | 'lost' | 'son' | 'fled';
export interface PastMan { city: string; name: string; from: number; to: number; fate: ManFate }

export function pastMen(s: GameState): PastMan[] {
  const raw = s.sflags['inst:past'];
  if (!raw) return [];
  return raw.split(';').map((x) => x.split('|')).filter((p) => p.length === 5 && EMPORIUM_BY_ID[p[0]])
    .map(([city, name, from, to, fate]) => ({ city, name, from: Number(from), to: Number(to), fate: fate as ManFate }));
}
/** Add a man who is gone to the record (the last twelve are kept). */
export function recordPast(s: GameState, m: Man, fate: ManFate): void {
  const from = Math.floor(m.since / 12);
  const list = [...(s.sflags['inst:past'] ? s.sflags['inst:past'].split(';') : []), [m.city.id, m.name.replace(/[|;]/g, ''), from, s.year, fate].join('|')];
  s.sflags['inst:past'] = list.slice(-12).join(';');
}

/** One mark on the map for each man of the house abroad, now or before: where (the city and its place), who, from
 *  when, to when (none while he is there) and how it ended. Drawn on the map by src/ui/mapAgents.tsx. */
export interface AgentMark { city: string; place: string; lon: number; lat: number; name: string; from: number; to?: number; fate?: ManFate; now: boolean }
export function agentMarks(s: GameState): AgentMark[] {
  const out: AgentMark[] = pastMen(s).map((p) => {
    const e = EMPORIUM_BY_ID[p.city];
    return { city: e.id, place: e.name, lon: e.lon, lat: e.lat, name: p.name, from: p.from, to: p.to, fate: p.fate, now: false };
  });
  for (const m of allMen(s)) out.push({ city: m.city.id, place: m.city.name, lon: m.city.lon, lat: m.city.lat, name: m.name, from: Math.floor(m.since / 12), now: true });
  return out;
}
/** How a man's time abroad ended, as the line of his mark on the map gives it. */
const ENDED: Record<ManFate, string> = {
  home: 'came home', died: 'died there', killed: 'lost his life there', lost: 'was never heard of again',
  son: 'handed the business to his son', fled: 'got out when war came',
};
/** The years a gone man traded there: "in 88 BC", "120–88 BC", "AD 10–15", "5 BC–AD 3". */
function yearsThere(from: number, to: number): string {
  if (to === from) return `in ${yearLabel(from)}`;
  if (from < 0 && to < 0) return `${-from}–${-to} BC`;
  if (from > 0) return `AD ${from}–${to}`;
  return `${yearLabel(from)}–${yearLabel(to)}`;
}
/** A man's line on the map (src/ui/mapAgents.tsx): "Marcus Tullius Eros, the house's man at Delos since 120 BC", or for
 *  one who is gone "Marcus Tullius Eros, the house's man at Delos 120–88 BC; lost his life there". */
export function agentLine(a: AgentMark): string {
  if (a.now) return `${a.name}, the house's man at ${a.place} since ${yearLabel(a.from)}`;
  return `${a.name}, the house's man at ${a.place} ${yearsThere(a.from, a.to ?? a.from)}${a.fate ? `; ${ENDED[a.fate]}` : ''}`;
}
