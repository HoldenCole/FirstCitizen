// What two people did together in this game, read from the state when one of them is dead: the great things you did to
// him or for him (Person.deeds, natura.ts; Person.inner, intima.ts; the reasons behind his opinion), the offices you held
// in one year, the days you stood in the line under him, the months you followed him as a young man, the bonds between
// you and how they were made. And, from the same things, what he died thinking of you. Pure reads: no dice, no state.
import type { GameState, Person } from './types';
import { mindOf } from './intima';
import { bonds } from './bonds';
import { headSinceOf } from './iterVitae';
import { player, shortName, yearLabel, yearsBetween } from './util';

/** One thing: "you spoke for him in court", with its year if the state has kept one, and its weight (minus: against him). */
export interface Shared { t: string; v: number; y?: number }
export type Regard = 'loved' | 'neglected' | 'wronged';

/** His own words turned round to speak of him: "You became one of my men" is "you became one of his men". */
export function turned(r: string, p: Person): string {
  const f = p.gender === 'f';
  return r.replace(/^You\b/, 'you')
    .replace(/\bbroke with me\b/, `broke with ${f ? 'her' : 'him'}`)
    .replace(/\b[Mm]y\b/g, f ? 'her' : 'his').replace(/\bme\b/g, f ? 'her' : 'him').replace(/\bmyself\b/g, f ? 'herself' : 'himself').replace(/\bI was\b/g, f ? 'she was' : 'he was')
    .replace(/\bI\b/g, f ? 'she' : 'he').replace(/\bour child\b/g, 'your child').replace(/\bour\b/g, 'their').replace(/\bus\b/g, 'them');
}
const PLURAL: Record<string, string> = { quaestor: 'quaestors', tribune_plebs: 'tribunes of the plebs', aedile: 'aediles', praetor: 'praetors', consul: 'consuls', censor: 'censors' };
const ONE: Record<string, string> = { quaestor: 'quaestor', tribune_plebs: 'tribune of the plebs', aedile: 'aedile', praetor: 'praetor', consul: 'consul', censor: 'censor' };

/** He took this man on himself (engine/elder.ts): the flag belongs to the house, and nobody teaches the Forum before fifty. */
export const ownPupil = (s: GameState, p: Person): boolean => { const y = s.flags[`pupil_${p.id}`]; return y !== undefined && yearsBetween(player(s).birthYear, y) >= 48; };

/** What there is between you, the heaviest first. */
export function sharedWith(s: GameState, p: Person): Shared[] {
  const me = player(s), out: Shared[] = [];
  // told once, and in the fuller words: "you gave your word" and "you gave your word and did not keep it" are one thing
  const add = (x: Shared): void => {
    if (out.some((o) => o.t === x.t || o.t.startsWith(`${x.t} `))) return;
    const i = out.findIndex((o) => x.t.startsWith(`${o.t} `));
    if (i >= 0) out[i] = { ...x, y: x.y ?? out[i].y }; else out.push(x);
  };
  for (const d of p.deeds ?? []) if (d.to === s.playerId && /^you /i.test(d.r)) add({ t: turned(d.r, p), v: d.v, y: d.y });
  for (const x of mindOf(s, p).said ?? []) add({ t: turned(`you ${x.t}`, p), v: x.v, y: x.y }); // in the same words as the opinion he keeps of it, so that it is told once
  for (const m of p.opMods ?? []) if (/^you /i.test(m.r) && Math.abs(m.v) >= 4) add({ t: turned(m.r, p), v: Math.round(m.v) });
  for (const o of p.offices) for (const m of me.offices) {
    if (o.year !== m.year || !ONE[o.office] || !ONE[m.office]) continue;
    add(o.office === m.office ? { t: `you were ${PLURAL[o.office]} together`, v: 14, y: o.year } : { t: `you were ${ONE[m.office]} when he was ${ONE[o.office]}`, v: 5, y: o.year });
  }
  const line = `You stand in the line under ${shortName(p)}.`;
  const since = headSinceOf(s); // the line that his father stood in is his father's (R710)
  for (const l of s.log) if (l.year > since && l.text.includes(line)) add({ t: `you stood in the line under him: ${l.text.slice(0, l.text.indexOf('. ')).replace(/^The /, 'the ')}`, v: 11, y: l.year });
  for (const b of bonds(s)) if (b.pid === p.id && /^you /i.test(b.why)) add({ t: turned(b.why, p), v: b.broken === undefined ? 13 : -13 });
  if (ownPupil(s, p) && !out.some((x) => /taught/.test(x.t))) add({ t: 'you took him on, and taught him the Forum', v: 15, y: s.flags[`pupil_${p.id}`] });
  return out.sort((a, b) => Math.abs(b.v) - Math.abs(a.v) || (a.y ?? 9999) - (b.y ?? 9999));
}

/** What he died thinking of you, and why: a wrong done and never mended, a tie kept warm, or a tie let go cold. */
export function regardOf(s: GameState, p: Person): Regard {
  const all = sharedWith(s, p).filter((x) => Math.abs(x.v) >= 8);
  const worst = Math.min(0, ...all.map((x) => x.v)), best = Math.max(0, ...all.map((x) => x.v));
  const broke = bonds(s).some((b) => b.pid === p.id && b.broken !== undefined);
  if (mindOf(s, p).feud || broke || (worst <= -10 && (p.opinion < 10 || -worst > best))) return 'wronged';
  if (p.opinion >= 30 || (p.opinion >= 12 && best >= 10)) return 'loved';
  return 'neglected';
}

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** The things between you as sentences, in order of years: at most `n`; for a wrong, the wrong is always one of them. */
// of two things of one year the good one comes first: he became his man, and then took the other side (R601)
export function sharedLines(s: GameState, p: Person, n = 2, but = ''): string {
  const all = sharedWith(s, p).filter((x) => x.t !== but); // `but`: what the scene has said already
  const pick = regardOf(s, p) === 'wronged' ? [...all.filter((x) => x.v < 0).slice(0, 1), ...all.filter((x) => x.v > 0).slice(0, n - 1)] : [...all.filter((x) => x.v > 0), ...all.filter((x) => x.v < 0)].slice(0, n);
  return pick.sort((a, b) => (a.y ?? -9999) - (b.y ?? -9999) || b.v - a.v).map((x) => `${x.y !== undefined ? `In ${yearLabel(x.y)} ${x.t}` : cap(x.t)}.`).join(' ');
}
