// What a house owns in the way of firms, and the sums that follow from it (data/societas.ts, R899). Nothing here acts: the
// accounts, the courts, the elections, the ventures and the page ask. The rules and the scenes are engine/societas.ts.
import { FIRMS, GRADES, LINKS, type FirmKey, type Grade, type Link } from '../data/societas';
import { lot } from './origoState';
import type { GameState, Person, StatKey } from './types';

/** One who works in a firm: one of the house or a friend (`pid`), one of its own slaves or freedmen (`sid`), or a stranger. */
export interface Hand {
  id: string; name: string; pid?: string; sid?: string;
  /** what a stranger could do on the day he came, and what anybody has learnt since, in months of work */ base: number; xp: number;
  /** a month; and a partner's part of what is left over */ pay: number; share?: number;
  since: number; quirk?: string; f?: 1;
  /** away learning until this month, and how often he has been */ away?: number; been?: number;
}
export interface Work { j: string; who: string; end: number; team: string[]; lead?: 1; more?: 1 }
export interface Firm {
  k: FirmKey; since: number; /** which of its five houses it lives in, 0 to 4 */ size: number; fame: number;
  /** who runs it: 'me', or the id of a hand */ head: string;
  hands: Hand[]; offers: { j: string; who: string }[]; asked: number; work?: Work; rival: { n: string; f: number }; /** the month he last stood in it himself */ day?: number;
  /** what the last job came to, for the page */ last?: string; lastOk?: 1 | 0;
}
export interface Company { firms: Firm[]; great?: { id: string; end: number; q: number; beat: number; since: number }; greats: { id: string; year: number; ok: 1 | 0 }[]; seen: Record<string, number>; scene?: number; n: number }

export const SEATS = [2, 4, 7, 11, 16] as const, BY_SIZE = [1, 1.2, 1.4, 1.65, 2] as const, GROW = [1, 3, 10, 30, 90] as const;
export const LINK_GAIN = 0.1;
export const companyOf = (s: GameState): Company | undefined => s.player.company;
export const firmsOf = (s: GameState): Firm[] => s.player.company?.firms ?? [];
export const firmOf = (s: GameState, k: string | undefined): Firm | undefined => firmsOf(s).find((f) => f.k === k);
/** the steps of a firm, 1 to 5: what it does for the house goes by them */
export const stepsOf = (s: GameState, k: FirmKey): number => { const f = firmOf(s, k); return f ? f.size + 1 : 0; };
/** the firm that one of the house, or a friend, works in */
export const worksIn = (s: GameState, pid: string): Firm | undefined => firmsOf(s).find((f) => f.hands.some((h) => h.pid === pid));
export const isPartner = (s: GameState, pid: string): boolean => firmsOf(s).some((f) => f.hands.some((h) => h.pid === pid && h.share));

// ————— links —————
const CALL_FIRM: Record<string, FirmKey> = { advocate: 'law', jurist: 'law', medicus: 'medica', architectus: 'fabri', redemptor: 'fabri', negotiator: 'merces', argentarius: 'mensa', publicanus: 'mensa', teacher: 'schola', philosophus: 'schola', scriptor: 'libri', scriba: 'libri' };
const BY_STAT: Record<StatKey, FirmKey[]> = { oratory: ['law', 'schola', 'lana'], learning: ['medica', 'schola', 'libri', 'law'], stewardship: ['mensa', 'merces', 'figlina', 'mensa', 'lana'], martial: ['figlina', 'fabri', 'merces'], intrigue: ['mensa', 'merces', 'libri', 'mensa'] };
/** What one outside the house is in business with, if he is: openly, or through his freedmen. It is his for life. */
export function tradeOf(s: GameState, p: Person): FirmKey | undefined {
  if (lot(s.seed, `${p.id}trade`) % 100 >= 50) return undefined;
  const k = (Object.keys(p.stats) as StatKey[]).sort((a, b) => p.stats[b] - p.stats[a] || a.localeCompare(b))[0], l = BY_STAT[k];
  return l[lot(s.seed, `${p.id}which`) % l.length];
}
/** Who of his relations and friends is in a trade and well disposed: worked out by the rules, which know who they are. */
export const ALLIES: { of?: (s: GameState) => { p: Person; k: FirmKey }[] } = {};
/** A link and how strong it is: 1 between two of his own firms, one half with his own calling or the trade of one near to him. */
export interface Tied { link: Link; own: FirmKey; other: FirmKey; x: 1 | 0.5; by?: string }
export function linksOf(s: GameState): Tied[] {
  const own = firmsOf(s).map((f) => f.k); if (!own.length) return [];
  const out: Tied[] = [], call = CALL_FIRM[s.player.calling?.id ?? ''], near = ALLIES.of?.(s) ?? [];
  for (const link of LINKS) {
    const a = own.includes(link.a), b = own.includes(link.b); if (!a && !b) continue;
    const mine = a ? link.a : link.b, other = a ? link.b : link.a;
    if (a && b) out.push({ link, own: mine, other, x: 1 });
    else if (call === other) out.push({ link, own: mine, other, x: 0.5, by: 'you' });
    else { const p = near.find((n) => n.k === other); if (p) out.push({ link, own: mine, other, x: 0.5, by: p.p.id }); }
  }
  return out;
}
export const linked = (s: GameState, a: FirmKey, b: FirmKey): boolean => stepsOf(s, a) > 0 && stepsOf(s, b) > 0;
/** the sum of the links that one firm has */
export const linkSum = (ties: Tied[], k: FirmKey): number => ties.reduce((n, t) => n + (t.link.a === k || t.link.b === k ? t.x : 0), 0);

// ————— the whole of it —————
export const ownLinks = (s: GameState): number => linksOf(s).filter((t) => t.x === 1).length;
export const allSteps = (s: GameState): number => firmsOf(s).reduce((n, f) => n + f.size + 1, 0);
export function gradeNo(s: GameState): number {
  const n = firmsOf(s).length; if (!n) return -1; const l = ownLinks(s), t = allSteps(s);
  for (let i = GRADES.length - 1; i > 0; i--) if (n >= GRADES[i].firms && l >= GRADES[i].links && t >= GRADES[i].steps) return i;
  return 0;
}
export const gradeOf = (s: GameState): Grade | undefined => GRADES[gradeNo(s)];
/** What he could get for a firm: half of what has been put into its houses, and more with a name. */
export const worthOfFirm = (f: Firm): number => { let c = 0; for (let i = 0; i <= f.size; i++) c += FIRMS[f.k].cost * GROW[i]; return Math.round((c * (0.4 + f.fame / 200)) / 10) * 10; };
export const companyWorth = (s: GameState): number => firmsOf(s).reduce((n, f) => n + worthOfFirm(f), 0);
export const firmVotes = (s: GameState): number => gradeOf(s)?.votes ?? 0;

// ————— what they do for the house itself —————
export const firmTrial = (s: GameState): number => stepsOf(s, 'law') * 0.02;
export const firmSpeech = (s: GameState): number => stepsOf(s, 'libri') * 0.01;
export const firmTrade = (s: GameState): number => stepsOf(s, 'merces') * 0.02 + (linked(s, 'merces', 'mensa') ? 0.04 : 0);
export const firmBuild = (s: GameState): number => stepsOf(s, 'fabri') * 0.03 + stepsOf(s, 'figlina') * 0.02 + (linked(s, 'fabri', 'figlina') ? 0.05 : 0);
export const firmHealth = (s: GameState): number => 1 - stepsOf(s, 'medica') * 0.04;
export const firmHousehold = (s: GameState): number => 1 - stepsOf(s, 'lana') * 0.02;
export const firmSchooling = (s: GameState): number => 1 - stepsOf(s, 'schola') * 0.1;
export const firmInterest = (s: GameState): number => 1 + stepsOf(s, 'mensa') * 0.08;
