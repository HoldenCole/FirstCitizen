// The count. An election is decided by one throw for each man (engine/elections.ts), and is over when that is done; here the
// result is told again as it was heard on the field, one group of tribes or centuries after another, down to the group that
// settles it. A man needed the votes of more than half the tribes (18 of 35) or centuries (97 of 193) to be declared, and
// the counting stopped when the places were filled. How many each candidate had is read back from how far he stood from the
// line. Nothing is rolled and nothing is changed: the same election is always counted in the same way.
import type { GameState } from './types';
import { OFFICES } from '../data/offices';
import { FIRST, HOUSE, LETTER, MIDDLE, type Trend } from '../data/tallyTexts';
import { senateChooses } from './elections';
import { emperorNames } from './historyLock';
import { clamp } from './rng';
import { shortName } from './util';

type Ctx = Record<string, string | number>;
/** How it ended: won, lost by a little, or lost by a great deal. */
export type PollEnd = 'won' | 'near' | 'rout';
export interface Beat { /** what is counted now */ name: string; n: number; /** those that wrote your name, and those that wrote his */ yours: number; his: number; /** what you see and hear */ text: string }
export interface Tally { unit: 'tribes' | 'centuries' | 'votes' | 'names' | 'floor'; need: number; beats: Beat[]; end: PollEnd; /** a law, and not a man (engine/honos.ts): for and against */ law?: 1; /** the man nearest you, on the other side of the line */ rival?: string }

/** how far from the line a man may be and still say that he nearly had it, in the points of candidateScore */
const NEAR = 7;
const pollOf = (s: GameState, office: string) => (s.player.lastElection?.office === office ? s.player.lastElection : undefined);
/** How far the player stood from the line, in points: from the first man left out if he won, from the last man in if he lost. */
function margin(s: GameState, office: string, won: boolean): number {
  const p = pollOf(s, office), me = p?.rows.find((r) => r.id === s.playerId);
  if (!p || !me) return NEAR;
  const edge = p.rows.filter((r) => r.id !== s.playerId)[won ? p.seats - 1 : Math.max(0, p.seats - 1)];
  return edge ? Math.max(0, won ? me.score - edge.score : edge.score - me.score) : 40;
}
/** What kind of defeat it was. */
export function defeatOf(s: GameState, c: Ctx): 'near' | 'rout' {
  const p = pollOf(s, String(c.office)), below = Number(c.place) - (p?.seats ?? 1);
  if (!p || !p.rows.some((r) => r.id === s.playerId)) return below <= 2 ? 'near' : 'rout';
  const d = margin(s, String(c.office), false);
  return d < NEAR || (below <= 1 && d < NEAR * 1.7) ? 'near' : 'rout';
}

const TRIBES = ['Suburana', 'Palatina', 'Esquilina', 'Collina', 'Aemilia', 'Aniensis', 'Arnensis', 'Camilia', 'Claudia', 'Clustumina', 'Cornelia', 'Fabia', 'Falerna', 'Galeria', 'Horatia', 'Lemonia', 'Maecia', 'Menenia', 'Oufentina', 'Papiria', 'Pollia', 'Pomptina', 'Publilia', 'Pupinia', 'Quirina', 'Romilia', 'Sabatina', 'Scaptia', 'Sergia', 'Stellatina', 'Teretina', 'Tromentina', 'Velina', 'Voltinia', 'Voturia'];
/** a row of numbers between 0 and 1 that belongs to this election and no other */
function rowOf(text: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5 | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
}
const and = (l: string[]) => `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`;

/** The groups in the order they are counted: a name and how many votes it has. */
function groups(s: GameState, office: string, r: () => number): [string, number][] {
  if (senateChooses(s)) return s.year < 104 ? [['The former consuls', 40], ['The former praetors', 110], ['The rest of the House', 150]] : [['The first hundred tablets', 100], ['The second hundred', 100], ['The last hundred', 100]];
  if (OFFICES[office]?.assembly === 'centuriate') return [['The first lots of the first class', 35], ['The rest of the first class, and the knights', 53], ['The men of middling property', 35], ['The poorer classes', 35], ['The last centuries', 35]];
  const t = TRIBES.map((x) => [r(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  return [0, 1, 2, 3, 4].map((i) => [and(t.slice(i * 7, i * 7 + 7)), 7]);
}
/** Votes for a man whose share of the whole is `p`, group by group, as the lot had them fall. */
const share = (g: [string, number][], p: number, sway: number[]): number[] => g.map(([, n], i) => clamp(Math.round(n * clamp(p + sway[i], 0, 1)), 0, n));
/** The group that settles it: he has his majority, or can no longer reach one. */
function settled(g: [string, number][], v: number[], need: number): { at: number; won: boolean } {
  let sum = 0, left = g.reduce((a, [, n]) => a + n, 0);
  for (let i = 0; i < g.length; i++) { sum += v[i]; left -= g[i][1]; if (sum >= need) return { at: i, won: true }; if (sum + left < need) return { at: i, won: false }; }
  return { at: g.length - 1, won: sum >= need };
}
const sumTo = (v: number[], k: number) => v.slice(0, k + 1).reduce((a, x) => a + x, 0);

/** The count of the election just held, for the scene that tells its result (election_won, election_lost). */
export function tallyOf(s: GameState, eventId: string, c: Ctx): Tally | undefined {
  const office = String(c.office), poll = pollOf(s, office);
  if (!poll || poll.seen || (eventId !== 'election_won' && eventId !== 'election_lost')) return undefined;
  const won = eventId === 'election_won', end: PollEnd = won ? 'won' : defeatOf(s, c);
  if (emperorNames(s, office)) return { unit: 'names', need: 0, end, beats: [...LETTER, ''].map((text) => ({ name: '', n: 0, yours: 0, his: 0, text })) };
  const d = margin(s, office, won), r = rowOf(`${s.seed}|${poll.year}|${poll.month ?? 6}|${office}`);
  const g = groups(s, office, r), all = g.reduce((a, [, n]) => a + n, 0), need = Math.floor(all / 2) + 1;
  // the parts of the people lean this way and that, and the whole comes out even
  const lean = g.map(() => (r() - 0.5) * 0.3), mean = lean.reduce((a, x, i) => a + x * g[i][1], 0) / all, sway = lean.map((x) => x - mean);
  let p = won ? 0.53 + 0.4 * (1 - Math.exp(-d / 16)) : end === 'near' ? 0.485 - 0.05 * Math.min(1, d / (NEAR * 1.7)) : 0.37 - 0.27 * (1 - Math.exp(-(d - NEAR) / 22));
  let v = share(g, p, sway);
  for (let i = 0; i < 80 && settled(g, v, need).won !== won; i++) { p += won ? 0.01 : -0.01; v = share(g, p, sway); }
  const at = settled(g, v, need).at;
  // the man on the other side of the line; where one man only is chosen his votes are the votes you have not
  const other = poll.rows.filter((x) => x.id !== s.playerId)[Math.max(0, poll.seats - 1)], man = other && s.people[other.id]?.alive ? other.id : undefined;
  let q = won ? Math.min(0.49, p - 0.02) : end === 'near' ? 0.53 : 0.62, h = share(g, q, sway.map((x) => -x));
  for (let i = 0; i < 80 && (won ? sumTo(h, at) >= Math.min(need, sumTo(v, at)) : sumTo(h, at) < need); i++) { q += won ? -0.01 : 0.01; h = share(g, q, sway.map((x) => -x)); }
  const past = s.stats.electionsWon + s.stats.electionsLost, told = new Set<string>();
  let mine = 0, seen = 0;
  const beats = g.slice(0, at + 1).map(([name, n], i): Beat => {
    mine += v[i]; seen += n;
    const t: Trend = mine / seen > 0.55 ? 'ahead' : mine / seen < 0.45 ? 'behind' : 'even', list = (senateChooses(s) ? HOUSE : i ? MIDDLE : FIRST)[t];
    const text = i === at ? '' : list.map((_, k) => list[(past + i + k) % list.length]).find((x) => !told.has(x)) ?? list[0];
    told.add(text);
    return { name, n, yours: v[i], his: poll.seats > 1 ? h[i] : n - v[i], text: (byVoice(s.year) ? text.replace(/The clerks tip the first baskets out and begin to sort\./, 'The askers bring in the first boards, and the clerks begin to count the points.') : text).replace(/UNITS/g, OFFICES[office]?.assembly === 'centuriate' ? 'centuries' : 'tribes') };
  });
  return { unit: senateChooses(s) ? 'votes' : OFFICES[office]?.assembly === 'centuriate' ? 'centuries' : 'tribes', need, beats, end, rival: poll.seats > 1 ? man : undefined };
}
/** Men gave their vote aloud, and a point was pricked beside the name, till the ballot laws: magistrates 139 BC (Gabinius), laws
 *  131 BC (Papirius Carbo): Cicero, On the Laws 3.35. */
export const byVoice = (year: number, law = false): boolean => year < (law ? -131 : -139);
/** The rival who went round against you is not always the man nearest you when the votes are read: where he came, then. */
export function fearedWord(s: GameState, t: Tally): string | undefined {
  const e = s.player.lastElection, p = e?.feared ? s.people[e.feared] : undefined;
  if (!e || !p || !t.rival || t.rival === p.id || t.unit === 'floor' || t.unit === 'names') return undefined;
  const at = e.rows.findIndex((r) => r.id === p.id), mine = e.rows.findIndex((r) => r.id === s.playerId);
  return at < 0 ? undefined : `${shortName(p)}, who went round against you, ${at < e.seats ? 'has his place already' : at < mine ? 'stands before you, and has no place either' : 'is further back'}.`;
}
/** What has been counted after `k` groups. */
export function counted(t: Tally, k: number): { n: number; yours: number; his: number; left: number } {
  const b = t.beats.slice(0, k), all = t.unit === 'tribes' ? 35 : t.unit === 'centuries' ? 193 : t.unit === 'votes' ? 300 : 0, n = b.reduce((a, x) => a + x.n, 0);
  return { n, yours: b.reduce((a, x) => a + x.yours, 0), his: b.reduce((a, x) => a + x.his, 0), left: all - n };
}
