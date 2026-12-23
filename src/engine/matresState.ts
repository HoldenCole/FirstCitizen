// Which mother this is (R702): one woman out of data/matres.ts, drawn at the first evening with her, who stays the same as
// long as she lives; and what she remembers of those evenings, brought out years later in a talk, on the day of an election,
// at a wedding or at her death. A state module: it pushes no events, so any module may import it. No dice.
import { MATRES, REMEMBERED, type Mater, type MaterHome, type MaterWhen } from '../data/matres';
import type { SatWith } from '../data/sessions';
import { hasAtrium } from './house';
import { motherNow } from './intima';
import { emperorNames } from './historyLock';
import { tellIndex } from './told';
import type { GameState, Person } from './types';

/** The three evenings of the woman with the wool, the beans and the goat, who was everybody's mother before R702. */
export const WRY = 3;
/** Months before an evening is brought up again in a talk. */
export const RECALL_AFTER = 6;

export function materHome(s: GameState, m: Person): MaterHome {
  if (s.flags[`freed_${m.id}`]) return 'freed';
  const b = (s.player.generation ?? 1) <= 1 ? s.sflags.background : '';
  return b === 'miles' || b === 'socius' ? 'farm' : b === 'provincial' ? 'province' : hasAtrium(s) ? 'hall' : 'stair';
}
/** The women who could be this man's mother, as places in the draw: 0 is the wry one, of a great house; n is MATRES[n - 1]. */
export const matresFor = (t: SatWith): number[] => [...(t.home === 'hall' ? [0] : []), ...MATRES.flatMap((m, i) => (m.homes.includes(t.home ?? 'hall') && (!m.ok || m.ok(t)) ? [i + 1] : []))];

// what is kept of her, in one string: her id, who she is, and "evening@month" for each answer that may come back ("!" when it has)
interface Kept { pid: string; w: number; did: { key: string; at: number; used: boolean }[] }
function kept(s: GameState): Kept | undefined {
  const [pid, w, did] = (s.sflags.matres ?? '').split('|');
  return pid ? { pid, w: Number(w), did: (did ?? '').split(',').filter(Boolean).map((x) => { const [key, at] = x.split('@'); return { key, at: parseInt(at, 10), used: at.endsWith('!') }; }) } : undefined;
}
const keep = (s: GameState, k: Kept): void => { s.sflags.matres = `${k.pid}|${k.w}|${k.did.map((d) => `${d.key}@${d.at}${d.used ? '!' : ''}`).join(',')}`; };
const womanOf = (s: GameState, pid: string): Mater | undefined => { const k = kept(s); return k?.pid === pid ? MATRES[k.w - 1] : undefined; };

/** The place in SESSIONS.mater of the nth evening (0 to 2) with her; the first of them settles who she is. */
export function materEvening(s: GameState, t: SatWith, pid: string, n: number): number {
  let k = kept(s);
  if (k?.pid !== pid) {
    // whoever met the wry one before there were others has met her
    if (s.heard?.sat_mater && s.heard.matres === undefined) s.heard.matres = 1;
    // an evening or two with her already, from a game begun before R702: the same woman goes on, where the house can have her
    const w = n > 0 && t.home === 'hall' ? 0 : tellIndex(s, 'matres', matresFor(t));
    k = { pid, w, did: [] };
    keep(s, k);
  }
  return k.w <= 0 ? tellIndex(s, 'sat_mater', Array.from({ length: WRY }, (_x, i) => i)) : WRY + (k.w - 1) * 3 + n;
}
/** An answer she may bring up again. */
export function keepEvening(s: GameState, pid: string, i: number, answer: string, ok: boolean): void {
  const k = kept(s), m = MATRES[Math.floor((i - WRY) / 3)];
  if (i < WRY || !m || k?.pid !== pid) return;
  const key = `${m.id}.${(i - WRY) % 3}.${answer}`, r = REMEMBERED[key];
  if (!r || (!ok && !r.lost)) return;
  k.did.push({ key, at: s.stats.monthsPlayed, used: false });
  keep(s, k);
}
/** What she remembers for this occasion and has not said yet: the latest of it. */
const due = (s: GameState, pid: string, when: MaterWhen) => { const k = kept(s); return k?.pid === pid ? k.did.filter((d) => !d.used && REMEMBERED[d.key]?.when === when && (when !== 'talk' || s.stats.monthsPlayed - d.at >= RECALL_AFTER)).pop() : undefined; };
function take(s: GameState, pid: string, when: MaterWhen): string {
  const d = due(s, pid, when), k = kept(s);
  if (!d || !k) return '';
  for (const x of k.did) if (x.key === d.key) x.used = true;
  keep(s, k);
  return d.key;
}
const wordsOf = (key: string): string => REMEMBERED[key]?.text ?? '';

/** In a talk, some months after. '' if there is nothing. */
export const herLine = (s: GameState, p: Person): string => wordsOf(take(s, p.id, 'talk'));
/** What an ordinary evening is like with this one; none for the wry one, whose lines are everybody's. */
export const herWays = (s: GameState, p: Person): readonly string[] => womanOf(s, p.id)?.later ?? [];
/** On the day you are elected, by votes and in Rome. */
export function herElection(s: GameState, office: string): string {
  const m = motherNow(s);
  return m && s.player.inRome && !emperorNames(s, office) ? wordsOf(take(s, m.id, 'elected')) : '';
}
/** At your wedding: chosen when the day is set, and kept with the scene, so that its words do not change while it is open. */
export function herWedding(s: GameState): { mw?: string } {
  const m = motherNow(s), key = m && s.player.inRome ? take(s, m.id, 'wed') : '';
  return key ? { mw: key } : {};
}
export const weddingLine = (c: Record<string, string | number>): string => (c.mw && wordsOf(String(c.mw)) ? `\n\n${wordsOf(String(c.mw))}` : '');
/** When she is dead: nothing is written, since the scene reads it as often as it is shown. */
export const herDeath = (s: GameState, pid: string): string => (s.player.inRome ? wordsOf(due(s, pid, 'death')?.key ?? '') : '');
