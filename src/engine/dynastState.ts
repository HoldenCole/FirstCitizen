// The great man's ledger: in the last century of the Republic a rising senator attached himself to one of the
// dynasts (Marius, Sulla, Pompey, Caesar, Antony) and kept an account of favours with him, called and returned like
// any other amicitia, only larger (Cicero's letters to and about Pompey and Caesar, passim). Pure helpers, no events,
// so elections can read the tally (the scenes are in engine/dynast.ts).
import type { GameState, Person } from './types';
import { shortName } from './util';

/** The dynast of each span, by famous-man key. */
const ERAS: { key: string; from: number; to: number }[] = [
  { key: 'marius', from: -107, to: -87 }, { key: 'sulla', from: -88, to: -79 },
  { key: 'pompey_m', from: -77, to: -49 }, { key: 'pompey', from: -77, to: -49 },
  { key: 'caesar', from: -59, to: -45 }, { key: 'antony', from: -44, to: -31 },
];
const find = (s: GameState, key: string): Person | undefined => Object.values(s.people).find((p) => p.alive && !p.exiled && p.hist === key && p.familyId !== s.playerFamilyId);

/** The great man of the hour, if any, and the newest one when spans overlap. */
export function dynastNow(s: GameState): Person | undefined {
  for (const e of [...ERAS].reverse()) if (s.year >= e.from && s.year <= e.to) { const p = find(s, e.key); if (p) return p; }
  return undefined;
}
/** The man you are attached to, while he lives and is in Rome's affairs. */
export const myDynast = (s: GameState): Person | undefined => { const p = s.people[s.sflags.dynastOf ?? '']; return p?.alive && !p.exiled ? p : undefined; };
/** The ledger: above 0 he owes you, below 0 you owe him. */
export const ledger = (s: GameState) => s.flags.dynastLedger ?? 0;
export const moveLedger = (s: GameState, d: number) => { s.flags.dynastLedger = Math.max(-5, Math.min(5, ledger(s) + d)); const p = myDynast(s); return `${p ? shortName(p) : 'his'} ledger ${d >= 0 ? '+' : '−'}${Math.abs(d)} (now ${ledger(s) > 0 ? `he owes you ${ledger(s)}` : ledger(s) < 0 ? `you owe him ${-ledger(s)}` : 'even'})`; };

/** The vote-tally line. */
export function dynastPart(s: GameState): [string, number] | undefined {
  const p = myDynast(s);
  if (!p) return undefined;
  if (ledger(s) <= -3) return [`${shortName(p)} lets his men stay home`, -2];
  return [`${shortName(p)}'s friends canvass for you`, ledger(s) >= 2 ? 4 : 2];
}

type CwSide = 'loyalist' | 'rebel' | 'neutral';
const hisSide = (s: GameState, d: Person): CwSide => (d.id === s.sflags.cwRebel ? 'rebel' : 'loyalist');
/** A hint clause for a civil-war choice, if you are one of a great man's men. */
export function dynastCivilHint(s: GameState, side: CwSide): string {
  const d = myDynast(s); if (!d) return '';
  if (side === hisSide(s, d)) return `; ${shortName(d)}'s side: his ledger +2`;
  return side === 'neutral' ? `; ${shortName(d)} expected you: his ledger −1` : `; against ${shortName(d)}: you break with him`;
}
/** Settle the ledger when the civil war forces a choice. */
export function dynastCivilWar(s: GameState, side: CwSide): string {
  const d = myDynast(s); if (!d) return '';
  if (side === hisSide(s, d)) return moveLedger(s, 2);
  if (side === 'neutral') return moveLedger(s, -1);
  delete s.sflags.dynastOf; delete s.flags.dynastLedger;
  return `you have broken with ${shortName(d)}`;
}
