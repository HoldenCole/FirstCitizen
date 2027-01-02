// What a man has done with his own hands (R884): whom he killed in the line and whom he brought out of it, for as long as he lives.
// Until now each fight was paid in renown and forgotten. The army counted: who killed a man and stripped him was given a cup before
// the whole army, and who saved a citizen was crowned by him and honoured as a father all his life (Polybius 6.39); Siccius
// Dentatus was called the Roman Achilles (Gellius 2.11). It lasts beyond his service, and his son must win his own.
import type { GameState } from './types';
import * as fx from './effects';
import { clamp } from './rng';
import { growthOf } from './rules';
import { KNOWS_TRAPS, PER, SEES_FAR, clearOf, nameOf, nextStep, pointsOf, stepAt, worthOf } from './usus';
import { player, shortName, STAT_NAMES, yearLabel } from './util';

export interface Deeds { kills: number; saved: number; /** men with a name, and champions between the armies */ champions?: number; /** every fight, and those that went well; and how many steps of it he has been paid for in skill (R885) */ fights?: number; won?: number; taught?: number }
interface Name { at: number; name: string }
/** what they call him, from the first step to the last */
export const SLAYER: readonly Name[] = [{ at: 5, name: 'a good man with a sword' }, { at: 12, name: 'a killer' }, { at: 25, name: 'the Roman Achilles' }];
export const SAVER: readonly Name[] = [{ at: 2, name: 'the one who goes back' }, { at: 5, name: 'the one who brings them home' }, { at: 10, name: 'a father to his men' }];
export const WORTH = [{ dignitas: 2, more: 2 }, { dignitas: 4, more: 4 }, { dignitas: 8, more: 6 }] as const;
const stepOf = (l: readonly Name[], n: number): number => l.filter((x) => n >= x.at).length;
export const slayer = (s: GameState): number => stepOf(SLAYER, s.player.deeds?.kills ?? 0);
export const saver = (s: GameState): number => stepOf(SAVER, s.player.deeds?.saved ?? 0);
/** Men follow a man they have seen at it, and a man who goes back has hands to help him. */
export const followed = (s: GameState): number => slayer(s) * 0.03;
export const helped = (s: GameState): number => saver(s) * 0.03;
const men = (n: number, one: string, more: string): string => `${n} ${n === 1 ? one : more}`;
export const tallyOf = (d: Deeds): string => [d.kills && `${men(d.kills, 'man', 'men')} killed`, d.saved && `${men(d.saved, 'comrade', 'comrades')} saved`].filter(Boolean).join(', ');
/** What they call him now, and what it takes to be called more. */
export function namesOf(s: GameState): { name: string; why: string }[] {
  const d = s.player.deeds; if (!d) return [];
  return ([[SLAYER, d.kills, `Men follow you: leading the century in +${slayer(s) * 3}%.`], [SAVER, d.saved, `Hands come to help you: bringing a man out +${saver(s) * 3}%.`]] as const).flatMap(([l, n, why]) => { const k = stepOf(l, n); return k ? [{ name: l[k - 1].name, why }] : []; });
}
/** What is still wanting to the next name, for who has none yet or wants more. */
export function wanting(s: GameState): string {
  const d = s.player.deeds ?? { kills: 0, saved: 0 }, next = (l: readonly Name[], n: number) => l.find((x) => x.at > n), k = next(SLAYER, d.kills), v = next(SAVER, d.saved);
  return [k && `${k.at - d.kills} more killed`, v && `${v.at - d.saved} more saved`].filter(Boolean).join(', or ');
}
/** One fight is added to it. The words say only what is new: a name that he has just been given, and what it brings. */
export function noteDeeds(s: GameState, add: Partial<Deeds>): string {
  if (!add.kills && !add.saved) return '';
  const a = slayer(s), b = saver(s), d = (s.player.deeds ??= { kills: 0, saved: 0 }), sol = s.player.soldier, out: string[] = [];
  d.kills += add.kills ?? 0; d.saved += add.saved ?? 0; if (add.champions) d.champions = (d.champions ?? 0) + add.champions;
  const named = (name: string, k: number, kind: 'kill' | 'save'): void => {
    const w = WORTH[k - 1], got = [fx.dignitas(s, w.dignitas)];
    if (sol && kind === 'kill') { sol.renown += w.more; got.push(`+${w.more} renown`); }
    if (sol && kind === 'save') { const was = sol.bond; sol.bond = clamp(was + w.more, 0, 100); if (sol.bond > was) got.push(`+${Math.round(sol.bond - was)} bond with your tentmates`); }
    s.player.houseHistory.push(`${yearLabel(s.year)}: the army called ${shortName(player(s))} ${name}.`); out.push(`The men call you ${name} now: ${got.filter(Boolean).join(', ')}.`);
  };
  if (slayer(s) > a) named(SLAYER[slayer(s) - 1].name, slayer(s), 'kill');
  if (saver(s) > b) named(SAVER[saver(s) - 1].name, saver(s), 'save');
  return out.join(' ');
}

// —— what fighting teaches (engine/usus.ts, R885) ——
export const grown = (s: GameState): number => stepAt(pointsOf(s.player.deeds?.fights ?? 0, s.player.deeds?.won ?? 0, growthOf(s)));
/** What it adds to the chance of anything that he does in a fight. */
export const edge = (s: GameState): number => grown(s) * PER.odds + rungOf(s) * RUNG + (s.player.soldier && s.flags.casCover ? COVER : 0);
/** What each man whom he has beaten with the wooden sword is worth in a real fight (engine/palus.ts), and his tent's word that they will keep by him (engine/castra.ts, R892). */
export const RUNG = 0.01, COVER = 0.1;
export const rungOf = (s: GameState): number => s.player.palus?.n ?? 0;
/** What is left of the enemy's false signs for him, and what he knows at sight. */
export const clearer = (s: GameState): number => clearOf(grown(s));
export const knowsTraps = (s: GameState): boolean => grown(s) >= KNOWS_TRAPS;
export const seesFar = (s: GameState): boolean => grown(s) >= SEES_FAR;
/** One fight more, and how it went. The words say only what is new: a step, and what it gives. */
export function noteFight(s: GameState, won: boolean): string {
  const d = (s.player.deeds ??= { kills: 0, saved: 0 }); delete s.flags.casCover; d.fights = (d.fights ?? 0) + 1; if (won) d.won = (d.won ?? 0) + 1;
  const n = grown(s), up = n - (d.taught ?? 0); if (up <= 0) return '';
  d.taught = n; return `War has made you ${nameOf(n)}: ${[fx.improve(s, 'martial', up), worthOf(n)].filter(Boolean).join(', ')}.`;
}
/** What war has made of him so far, and how far it is to the next step: for the page of his life. */
export function schooling(s: GameState): { name: string; tally: string; worth: string; next: string } | undefined {
  const d = s.player.deeds, f = d?.fights ?? 0, w = d?.won ?? 0, by = growthOf(s); if (!f || !by) return undefined;
  const n = grown(s), up = nextStep(f, w, by);
  return { name: nameOf(n), tally: `${men(f, 'fight', 'fights')}, ${w} won`, worth: n ? `${STAT_NAMES.martial} +${d?.taught ?? 0}, ${worthOf(n)}.` : '', next: up ? `${men(up.wins, 'victory', 'victories')} more and you are ${up.name}.` : '' };
}
