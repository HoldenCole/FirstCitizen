// What the page of a person (ui/character.tsx) says of him, gathered from the places the game keeps it: each thing once.
import type { GameState, Person } from '../engine/types';
import { allStances } from '../engine/arcs';
import { kinTie, standingTitle } from '../engine/family';
import { highPoints } from '../engine/highPoints';
import { headSinceOf } from '../engine/iterVitae';
import { deedsOf } from '../engine/natura';
import { nearLines } from '../engine/coniunx';
import { raisedLines } from '../engine/educatio';
import { rung } from '../engine/cotidieState';
import { OFFICES, RANKS } from '../data/offices';
import { age, gentes, opinionBreakdown, player, rankOf, yearLabel } from '../engine/util';

const capital = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const DATED = /^(?:(\d+) BC|AD (\d+)): /, ENDS = /, (?:(\d+) BC|AD (\d+))$/;
const yearIn = (m: RegExpExecArray | null): number | undefined => (m ? (m[1] ? -Number(m[1]) : Number(m[2])) : undefined);
const bare = (t: string): string => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export interface Memory { y?: number; t: string; /** what it weighs in his opinion now; none when it no longer does */ v?: number; to?: string }
/** What lies between you, once: what makes up his opinion now (the figures add up to it), each with its year where that is
 *  known; then what is remembered though it no longer weighs. */
export function memories(s: GameState, p: Person): Memory[] {
  const kept = new Map<string, Memory>();
  for (const d of deedsOf(p)) kept.set(bare(d.r), { y: d.y, t: capital(d.r), to: d.to });
  for (const x of nearLines(s, p)?.said ?? []) { const t = capital(x.text.replace(DATED, '')); if (!kept.has(bare(t))) kept.set(bare(t), { y: yearIn(DATED.exec(x.text)), t }); }
  for (const l of raisedLines(s, p)) kept.set(bare(l), { t: l }); // how the child was brought up (engine/educatio.ts, R592)
  const now: Memory[] = opinionBreakdown(p).map((m) => { const was = kept.get(bare(m.r)); kept.delete(bare(m.r)); return { ...was, t: m.r, v: m.v }; });
  return [...now, ...[...kept.values()].sort((a, b) => (a.y ?? 0) - (b.y ?? 0))];
}

/** His great days and where he stood in the crises of his age, in order of years. The offices are on the ladder beside them. */
export function lifeDays(s: GameState, n = 12): { y: number; t: string; crisis: boolean }[] {
  const born = player(s).birthYear, since = headSinceOf(s), out: { y: number; t: string; crisis: boolean }[] = [];
  for (const x of allStances(s)) { const y = yearIn(ENDS.exec(x)); if (y !== undefined && y >= born && y > since) out.push({ y, t: `${x.replace(ENDS, '')}.`, crisis: true }); }
  for (const x of highPoints(s, 24)) {
    const y = yearIn(DATED.exec(x)), t = capital(x.replace(DATED, '')); if (y === undefined || y < born || y < since) continue; // what the house did before him, the men before him did (R710)
    if (/ (?:took office as|was elected|returned from service|was made) /.test(t)) continue;
    if (out.some((o) => o.crisis && Math.abs(o.y - y) <= 1 && bare(t).endsWith(bare(o.t)))) continue; // told already as a stand he took
    out.push({ y, t, crisis: false });
  }
  out.sort((a, b) => a.y - b.y); return out.length > n ? out.slice(out.length - n) : out;
}

const names = (xs: string[]): string => (xs.length < 2 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
/** One sentence of who he is: his years, his rank, his house, his place in the state, his wife and children. */
export function whoIs(s: GameState, p: Person): string {
  const me = p.id === s.playerId, fam = s.families[p.familyId], kin = me ? undefined : kinTie(s, p), out: string[] = [];
  if (kin) out.push(`your ${kin}`);
  out.push(p.alive ? `${age(s, p)} years old` : p.deathYear !== undefined ? `died in ${yearLabel(p.deathYear)}` : 'dead');
  // a former praetor or consul is called so below; the ranks before those have no office to name them
  if (me && p.gender === 'm' && !s.flags.peregrinus && s.princepsId !== p.id && rankOf(s, p) < 3) { const r = rung(s, 'rank', RANKS[rankOf(s, p)]).name.toLowerCase(); out.push(`${/^[aeiou]/.test(r) ? 'an' : 'a'} ${r}`); }
  if (fam && kin !== 'wife') out.push(`${fam.headId === p.id ? 'head' : 'one'} of the${fam.patrician ? ' patrician' : ''} house of the ${gentes(fam.nomen)}`);
  const post = p.currentOffice === 'princeps' || s.princepsId === p.id ? 'Princeps' : p.currentOffice ? `${(OFFICES[p.currentOffice]?.name ?? p.currentOffice).toLowerCase()} this year` : p.gender === 'm' && (p.offices.length || (me && s.flags.peregrinus)) ? standingTitle(s, p) : '';
  if (post) out.push(post);
  const wife = p.spouseId ? s.people[p.spouseId] : undefined; if (me && wife?.alive) out.push(`married to ${wife.nomen || wife.praenomen}`);
  const kids = p.childrenIds.map((c) => s.people[c]).filter((c) => c?.alive).length; if (me && kids) out.push(`${p.gender === 'f' ? 'mother' : 'father'} of ${COUNT[kids] ?? kids}`);
  if (p.exiled) out.push('in exile');
  return `${capital(out.length < 3 ? out.join(', ') : names(out))}.`;
}
