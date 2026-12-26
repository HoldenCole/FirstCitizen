// Conquest: one column of a greater army (R801). The player orders one army of his side and no other; the general, and the
// men whom he sends out, march when he has marched, by the same head that moves the enemy (foe.ts act). What the general
// wants of him he says, one place at a time. Without `c.column` nothing here does anything.
import { rand } from '../rng';
import { rethink } from './strategy';
import { act, spendWell } from './foe';
import { say, settleFight } from './rules';
import { armiesOf, armyAt, dice, green, greenAt, hisOwn, held, HIS_OWN, near, other, placeOf, shortOf, sideOf, type Army, type Conquest } from './state';

export interface Column {
  /** the army that he leads, and the battles that it has fought */ id: number; won: number; lost: number;
  /** what the general wants of him, and until which turn; what was asked before, and how it went */ want?: { at: string; until: number }; asked?: number; kept: number; failed: number;
  /** the column was destroyed once, and he was given another; there is no third */ again?: true; home?: true;
  /** he was killed at the head of it */ fell?: true;
  /** the first column of his life (R806): a few raiders are left for him, near by, and he learns on them; the place where they are */ first?: string;
}
/** Turns that the general gives him, turns between two wishes, and how often he asks in a war. */
export const TERM = 3, REST = 2, WISHES = 5;
export const ownColumn = (c: Conquest): Army | undefined => c.armies.find((a) => a.id === c.column?.id);
/** Whether the player may order this army. */
export const orders = (c: Conquest, a: Army | undefined): boolean => !!a && a.side === c.me && (!c.column || a.id === c.column.id);
export const mayOrder = (c: Conquest): Army[] => armiesOf(c, c.me).filter((a) => orders(c, a));
export const general = (c: Conquest): string => shortOf(sideOf(c, c.me).general.name);

/** ...and until it is fought the raiders wait for him, the general's men leave them to him, and no greater army goes for his column: added to what a step is worth (first.ts urge). */
export function leaveHim(c: Conquest, a: Army, to: string | undefined): number {
  const at = greenAt(c); if (!at || !green(c) || c.turn > HIS_OWN) return 0;
  if (a.at === at && a.side !== c.me) return to ? -30 : 0;
  const his = hisOwn(c); return to && (to === at || (a.side !== c.me && to === his?.at)) ? -30 : 0;
}
/** A battle that is not his is fought without him. */
export function theirs(c: Conquest): void { if (c.column && c.fight && c.fight.mine !== c.column.id) settleFight(c); }
/** The general's turn, when the player has done with his own: he pays, he sends for men, and the others march. */
export function comrades(c: Conquest): void {
  if (!c.column || c.phase !== 'mine' || c.fight) return;
  rethink(c, c.me); spendWell(c, c.me, 'even');
  for (const a of armiesOf(c, c.me).filter((x) => x.id !== c.column!.id)) for (let k = 0; k < 3 && c.phase === 'mine' && c.armies.includes(a); k++) { const did = act(c, a, 'even'); theirs(c); if (!did || a.steps <= 0) break; }
}
/** The morning of his turn: a column that is gone is made up again, once; and what the general wanted is kept or not. */
export function reveille(c: Conquest): void {
  const k = c.column; if (!k || k.fell || k.home || c.phase !== 'mine') return;
  let a = ownColumn(c); if (!a) { a = again(c); if (!a) { k.home = true; return; } }
  const w = k.want, name = w && placeOf(c, w.at).name;
  if (w && c.towns[w.at].owner === c.me) { if (a.at === w.at) { k.kept++; say(c, { at: w.at, by: c.me, kind: 'word', text: `${general(c)} thanks you for ${the(name!)}`, good: true }); } delete k.want; k.asked = c.turn; }
  else if (w && c.turn > w.until) { k.failed++; delete k.want; k.asked = c.turn; say(c, { at: w.at, by: c.me, kind: 'word', text: `${general(c)} waited for ${the(name!)} in vain`, good: false }); }
  if (k.want || k.kept + k.failed >= WISHES || c.turn - (k.asked ?? 0) < REST) return;
  // a place of theirs within two marches of him, and never their seat: that is the general's own
  const one = near(c, a.at).map((n) => n.to), two = one.flatMap((q) => near(c, q).map((n) => n.to)), l = [...new Set([...one, ...two])].filter((q) => c.towns[q].owner === other(c.me) && placeOf(c, q).rank !== 'seat' && !armyAt(c, q, c.me));
  if (!l.length) return;
  const at = l[Math.floor(rand(dice(c)) * l.length)]; k.want = { at, until: c.turn + TERM - 1 }; say(c, { at, by: c.me, kind: 'word', text: `${general(c)} wants ${the(placeOf(c, at).name)} from you within ${TERM} turns`, good: true });
}
export const the = (n: string): string => n.replace(/^The /, 'the ');
/** Three bands out of the general's own army, in the place next to it. */
function again(c: Conquest): Army | undefined {
  const k = c.column!; if (k.again) return undefined;
  const big = armiesOf(c, c.me).sort((x, y) => y.units.length - x.units.length)[0]; if (!big || big.units.length < 5) return undefined;
  const at = [...near(c, big.at).map((n) => n.to), ...held(c, c.me)].find((q) => c.towns[q].owner === c.me && !armyAt(c, q)); if (!at) return undefined;
  const out = [...big.units].reverse().slice(0, 3); big.units = big.units.filter((u) => !out.includes(u));
  const me = c.captain ?? { name: 'You', health: 70 }, a: Army = { id: c.next++, side: c.me, at, units: out, chief: { ...me, health: Math.min(70, Math.max(20, me.health)) }, steps: 1 };
  c.armies.push(a); k.id = a.id; k.again = true; say(c, { at, by: c.me, kind: 'join', text: `${general(c)} gives you three bands more, and no others after these`, good: true }); return a;
}
