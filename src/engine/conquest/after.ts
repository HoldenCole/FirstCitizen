// Conquest: the evening of a battle (R736). The day is won or lost already; what is left is one choice that the war will feel:
// ride them down, keep your own men together, or go for the camp; and when it is lost, who pays for getting away. The numbers
// that the buttons show are the numbers here.
import { clamp, rand } from '../rng';
import { armyFell, say, sweep, type Result } from './rules';
import { dice, type Army, type Conquest, type Unit } from './state';

export type After = 'chase' | 'hold' | 'camp' | 'cover' | 'baggage' | 'walk' | 'watch' | 'rest';
/** What a choice does: shares of a hundred men, silver, men on the walls, and the chance that it goes wrong. */
export interface Outcome { mine: number; /** of the horse alone */ horse: number; his: number; silver: number; garr: number; risk?: number }
const horses = (a: Army | undefined): number => a?.units.filter((u) => u.k === 'horse').length ?? 0;
const armies = (c: Conquest, r: Result): { me?: Army; him?: Army } => ({ me: c.armies.find((a) => a.id === r.mine), him: c.armies.find((a) => a.id === r.foe) });

/** What can still be done this evening. */
export function choicesAfter(c: Conquest, r: Result): After[] {
  const { me, him } = armies(c, r); if (r.kind === 'sea' || !me || me.home || c.phase === 'over') return [];
  if (r.kind === 'siege') return r.won ? ['watch', 'rest'] : [];
  if (r.won) return him ? ['chase', 'hold', 'camp'] : [];
  if (!him || horses(him) < 1) return [];
  return [...(horses(me) ? ['cover' as const] : []), ...(c.silver[c.me] >= 2 ? ['baggage' as const] : []), 'walk'];
}
/** What it does, before it is done. */
export function outcome(c: Conquest, r: Result, x: After): Outcome {
  const { me, him } = armies(c, r), h = Math.min(3, horses(me)), e = Math.min(3, horses(him)), none = { mine: 0, horse: 0, his: 0, silver: 0, garr: 0 };
  switch (x) {
    case 'chase': return { ...none, his: -(r.night ? 6 : 12) - 6 * h, horse: -8, risk: clamp(0.14 + 0.06 * (e - h) + (r.night ? 0.12 : 0), 0.05, 0.4) };
    case 'hold': return { ...none, mine: 12 };
    case 'camp': return { ...none, silver: 3 };
    case 'cover': return { ...none, horse: -18, mine: 0 };
    case 'baggage': return { ...none, silver: -2, mine: -Math.round(chased(c, r) / 3) };
    case 'walk': return { ...none, mine: -chased(c, r) };
    case 'watch': return { ...none, garr: 2, mine: -6 };
    default: return { ...none, mine: 14 };
  }
}
/** What his horse do to a beaten army that nobody covers. */
export const chased = (c: Conquest, r: Result): number => 6 + 5 * Math.min(3, horses(armies(c, r).him)) - (r.night ? 5 : 0);

/** Bands too thin to stand in the line join each other: 'sixteen in a hundred on the road' was once all of an army of thin ones, for each of them fell under thirty by it and was struck off (R787). The men are as many as before; the bands are fewer. */
export function closeUp(units: readonly Unit[]): Unit[] {
  const out = units.map((u) => ({ ...u }));
  for (const k of new Set(out.filter((u) => u.men < 30).map((u) => u.k))) {
    const few = out.filter((u) => u.k === k && u.men < 30), sum = few.reduce((n, u) => n + u.men, 0), n = Math.floor(sum / 45) || (sum >= 30 ? 1 : 0), keep = [...few].sort((a, b) => Number(!!(b.title ?? b.name)) - Number(!!(a.title ?? a.name)) || b.vet - a.vet).slice(0, n);
    if (n) for (const u of few) u.men = keep.includes(u) ? Math.min(100, Math.floor(sum / n)) : 0;
    else { const host = out.filter((u) => u.k === k && u.men >= 30 && u.men + sum <= 100).sort((a, b) => a.men - b.men)[0]; if (host) host.men += sum; for (const u of few) u.men = 0; }
  }
  return out.filter((u) => u.men >= 30);
}
/** what the choice leaves of an army, band by band */
const left = (a: Army, o: Outcome, mine: boolean): Unit[] => closeUp(a.units.map((u) => ({ ...u, men: Math.round(clamp(u.men + (mine ? o.mine + (u.k === 'horse' ? o.horse : 0) : o.his), 5, 100)) })));
/** So many of his bands are left of so many, if he chooses it: the button says it where some would be struck off. */
export const bandsLeft = (c: Conquest, r: Result, x: After): [left: number, of: number] => { const { me } = armies(c, r); return me ? [left(me, outcome(c, r, x), true).length, me.units.length] : [0, 0]; };

/** One evening, done. Returns what it was, with `bad` when it went wrong. */
export function aftermath(c: Conquest, r: Result, x: After): Outcome & { bad?: true } {
  const { me, him } = armies(c, r), o: Outcome & { bad?: true } = outcome(c, r, x); delete c.eve;
  if (!choicesAfter(c, r).includes(x)) return { mine: 0, horse: 0, his: 0, silver: 0, garr: 0 };
  // they turn at the first stream, and the riders are too far out
  if (o.risk !== undefined && rand(dice(c)) < o.risk) { o.bad = true; o.his = Math.round(o.his / 4); o.horse = -26; }
  c.silver[c.me] = Math.max(0, c.silver[c.me] + o.silver); if (o.garr) c.towns[r.at].garr = Math.min(5, c.towns[r.at].garr + o.garr);
  if (x === 'camp' && him) c.silver[him.side] = Math.max(0, c.silver[him.side] - 2);
  for (const a of [me, him]) if (a) { const n = a.units.length; a.units = left(a, o, a === me); const gone = n - a.units.length; if (gone) { if (a.side === c.me) { r.bands += gone; c.tally.bands += gone; } else { r.hisBands += gone; c.tally.hisBands += gone; } } }
  if (him && !him.units.length) { r.destroyed = 'his'; armyFell(c, him.side); } else if (me && !me.units.length) { r.destroyed = 'mine'; armyFell(c, me.side); }
  return o;
}
export const UNCOVERED = 'Nobody covered the road';
/** The battle is written down as over before its evening is: until that is answered it stands in the war, so that nobody saves his men by going away (R748). */
export function nightfall(c: Conquest, r: Result): void { if (choicesAfter(c, r).length) c.eve = r; }
/** He went away without an answer. A beaten army gets away as it can, and a victor holds his men: for save.ts, vita.ts and whoever ends a turn. */
export function overnight(c: Conquest): void {
  const r = c.eve; if (!r) return; delete c.eve; const l = choicesAfter(c, r), x = l.includes('hold') ? 'hold' : l[l.length - 1]; if (!x) return;
  const o = aftermath(c, r, x); if (x === 'walk' && o.mine) say(c, { at: r.at, by: c.me, kind: 'battle', text: `${UNCOVERED}: ${-o.mine} in a hundred did not keep up`, good: false }); sweep(c);
}
/** What a man would do who thinks of the next battle more than of this one. */
export function wiseAfter(c: Conquest, r: Result): After | undefined {
  const l = choicesAfter(c, r); if (!l.length) return undefined;
  const { me } = armies(c, r), men = me ? me.units.reduce((n, u) => n + u.men, 0) / me.units.length : 100;
  return l.includes('chase') ? (horses(me) >= 2 ? 'chase' : men < 70 ? 'hold' : c.silver[c.me] < 4 ? 'camp' : 'hold') : l.includes('cover') && horses(me) < 2 ? 'cover' : l[l.length - 1];
}
