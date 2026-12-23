// The great man's ledger: in the last century of the Republic a rising senator attached himself to one of the
// dynasts (Marius, Sulla, Pompey, Caesar, Antony) and kept an account of favours with him, called and returned like
// any other amicitia, only larger (Cicero's letters to and about Pompey and Caesar, passim). Pure helpers, no events,
// so elections can read the tally (the scenes are in engine/dynast.ts).
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { addOpinion, gentes, shortName } from './util';
import { pick } from './rng';
import { sullaInTheEast } from './sullaAway';
import { heirsHistory } from './timeline';

/** The dynast of each span, by famous-man key. */
const ERAS: { key: string; from: number; to: number }[] = [
  { key: 'marius', from: -107, to: -87 }, { key: 'sulla', from: -88, to: -79 },
  { key: 'pompey_m', from: -77, to: -49 }, { key: 'pompey', from: -77, to: -49 },
  { key: 'caesar', from: -59, to: -45 }, { key: 'antony', from: -44, to: -31 }, { key: 'octavian', from: -43, to: -28 },
];
const find = (s: GameState, key: string): Person | undefined => Object.values(s.people).find((p) => p.alive && !p.exiled && p.hist === key && p.familyId !== s.playerFamilyId);

/** The great men of the hour (Pompey and Caesar, Antony and Octavian can court you in the same years). */
export function dynastsNow(s: GameState): Person[] {
  if (imperialNames(s) || s.princepsId === s.playerId) return [];
  const out: Person[] = [];
  for (const e of ERAS) if (s.year >= e.from && s.year <= e.to && (e.from < -44 || heirsHistory(s))) { const p = find(s, e.key); if (p && !sullaInTheEast(s, p) && !out.includes(p)) out.push(p); }
  return out;
}
/** One of them, chosen by fortune (uses the game's RNG: call only from monthly code). */
export function dynastNow(s: GameState): Person | undefined { const d = dynastsNow(s); return d.length ? pick(s, d) : undefined; }
/** The man you are attached to, while he lives and is in Rome's affairs. */
export const myDynast = (s: GameState): Person | undefined => { const p = s.people[s.sflags.dynastOf ?? '']; return p?.alive && !p.exiled ? p : undefined; };
/** What one man owes another, as people say it. */
export const turns = (n: number): string => `${['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? n} good turn${n === 1 ? '' : 's'}`;
/** The ledger: above 0 he owes you, below 0 you owe him. */
export const ledger = (s: GameState) => s.flags.dynastLedger ?? 0;
export const moveLedger = (s: GameState, d: number) => { s.flags.dynastLedger = Math.max(-5, Math.min(5, ledger(s) + d)); const p = myDynast(s); return `${p ? shortName(p) : 'his'} ledger ${d >= 0 ? '+' : '−'}${Math.abs(d)} (now ${ledger(s) > 0 ? `he owes you ${turns(ledger(s))}` : ledger(s) < 0 ? `you owe him ${turns(-ledger(s))}` : 'even'})`; };

/** The vote-tally line. */
export function dynastPart(s: GameState): [string, number] | undefined {
  const p = myDynast(s);
  if (!p || imperialNames(s) || s.princepsId === s.playerId) return undefined;
  if (ledger(s) <= -3) return [`${shortName(p)} lets his men stay home`, -2];
  return [`${shortName(p)}'s friends canvass for you`, ledger(s) >= 2 ? 4 : 2];
}

type CwSide = 'loyalist' | 'rebel' | 'neutral';
const hisSide = (s: GameState, d: Person): CwSide => (d.id === s.sflags.cwRebel ? 'rebel' : 'loyalist');
/** A hint clause for a civil-war choice, if you are one of a great man's men. */
export function dynastCivilHint(s: GameState, side: CwSide): string {
  const d = myDynast(s); if (!d) return '';
  if (side === hisSide(s, d)) return `; ${shortName(d)}'s side: his ledger +2`;
  return side === 'neutral' ? `; ${shortName(d)} expected you: his ledger −1` : `; against ${shortName(d)}: you break with him (his opinion −30)`;
}
/** Settle the ledger when the civil war forces a choice. */
export function dynastCivilWar(s: GameState, side: CwSide): string {
  const d = myDynast(s); if (!d) return '';
  if (side === hisSide(s, d)) return moveLedger(s, 2);
  if (side === 'neutral') return moveLedger(s, -1);
  delete s.sflags.dynastOf; delete s.flags.dynastLedger; s.flags.dynastRefused = s.year;
  addOpinion(d, -30, 'You took the other side in the civil war');
  return `you have broken with ${shortName(d)} (his opinion −30)`;
}

/** On succession: the great man keeps the son of his old friend, at half the account. */
export function inheritDynast(s: GameState): string {
  const d = myDynast(s);
  if (!d) { delete s.sflags.dynastOf; delete s.flags.dynastLedger; return ''; }
  s.flags.dynastLedger = Math.trunc(ledger(s) / 2);
  return `${shortName(d)} writes to the heir as "the son of my old friend": the account passes at half (${ledger(s) > 0 ? `he owes ${ledger(s)}` : ledger(s) < 0 ? `the house owes ${-ledger(s)}` : 'even'}).`;
}

/** A rival house that has attached itself to a great man of its own (not yours). */
export function rivalDynast(s: GameState): { fam: string; man: Person } | undefined {
  const man = s.people[s.sflags.rivalDynastOf ?? ''];
  const f = s.families[s.sflags.rivalDynastFam ?? ''];
  if (!man?.alive || man.exiled || !f || imperialNames(s) || man.id === myDynast(s)?.id) return undefined;
  return { fam: gentes(f.nomen), man };
}
/** The vote-tally line for a rival house's great man. */
export function rivalDynastPart(s: GameState): [string, number] | undefined {
  const r = rivalDynast(s);
  return r ? [`${shortName(r.man)}'s men canvass for the ${r.fam}`, -2] : undefined;
}
