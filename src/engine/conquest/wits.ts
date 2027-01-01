// Conquest: who the man on the other side is, and what he has heard of you (R743). His temper is the manner that the map already
// gives him; how well he reads you is the level of the war; and there is one memory of your ways, for how you draw up a line, how
// you fight on it, how you sit before a wall and how you signal at sea. A life keeps the same for its own commander (engine/consuetudo.ts).
import { BY_GIFT, MANNERS, type Manner } from '../../data/conquest/manners';
import type { Acies } from '../acies';
import type { Mind, Temper, Wits } from '../mens';
import { taught } from '../consuetudo';
import { clearer } from './usus';
import type { Navalia } from '../navalia';
import type { Obsidio } from '../obsidio';
import type { Shape } from './line';
import { armiesOf, other, type Army, type Conquest, type Fight, type Level } from './state';

const TEMPER: Record<Manner, Temper> = { snare: 'cunning', shadow: 'careful', ships: 'careful', speed: 'bold', storm: 'bold', raid: 'cunning', gold: 'cunning', rock: 'stubborn', bold: 'bold' };
/** those whose temper in a battle was another than their manner on the map */
const OWN: Record<string, Temper> = { Hanno: 'stubborn', Archelaus: 'careful', Aurelian: 'careful', 'Mark Antony': 'bold', 'Marcus Crassus': 'stubborn', 'Septimius Antiochus': 'careful', Himilco: 'stubborn', 'Publius Scipio': 'careful', 'Quintus Cicero': 'stubborn', Spartacus: 'cunning', Decebalus: 'cunning', Trajan: 'careful', 'Marcus Agrippa': 'careful', 'Hannibal, son of Gisco': 'cunning', 'Xanthippus the Spartan': 'cunning' };
export const temperOf = (a: Army | undefined): Temper | undefined => (a ? OWN[a.chief.name] ?? TEMPER[MANNERS[a.chief.name]?.[0] ?? (a.chief.gift ? BY_GIFT[a.chief.gift] : 'bold')] : undefined);
export const chiefOf = (c: Conquest, f: Fight): Army | undefined => c.armies.find((a) => a.id === f.foe) ?? (f.kind === 'field' ? undefined : armiesOf(c, other(c.me)).find((a) => a.at === f.at));
/** how well he reads you, and how often he shows you what is not so */
export const READS: Record<Level, { w: number; lie: number }> = { easy: { w: 0.25, lie: -0.05 }, even: { w: 0.6, lie: 0.04 }, hard: { w: 1.6, lie: 0.3 } };
/** What the staff know of him when they weigh him: his name. */
export const plainWits = (c: Conquest, f: Fight): Wits => { const t = temperOf(chiefOf(c, f)); return { ...(t ? { t } : {}), ...READS.even }; };
/** The man himself, when the odds have been weighed: he is as good a reader as the level makes him, and he has heard of you. */
export function wake(c: Conquest, f: Fight, x: Acies | Obsidio | Navalia, kind: 'field' | 'siege' | 'sea'): void {
  const m: Mind | undefined = x.mind; if (!m) return; const r = READS[c.level], ways = c.level === 'easy' || (f.foe === undefined && kind === 'field') ? undefined : c.ways?.[kind];
  m.w = r.w; m.lie = Math.max(0, m.lie - READS.even.lie + r.lie) * clearer(c); if (ways) m.ways = ways;
  // on Hard the men behind a wall, or before it, are better too: there is less to read in a siege than on a field
  if (kind === 'siege' && c.level === 'hard') { const o = x as Obsidio; o[o.side === 'out' ? 'in' : 'out'].q *= 1.12; }
}
/** Whether he is known for showing what is not so: he was caught at it today, or in a battle before (R744). */
export const liar = (c: Conquest, f: Fight): boolean => !!f.lied || !!c.liars?.includes(chiefOf(c, f)?.chief.name ?? '');
/** He has fought you, and will tell it; and what he was caught at is told of him. */
export function told(c: Conquest, f: Fight): void { const he = f.lied && chiefOf(c, f)?.chief.name; if (he && !c.liars?.includes(he)) c.liars = [...(c.liars ?? []), he]; const x = f.a ?? (f.x as Obsidio | Navalia | undefined); if (x?.mind && x.turn > 1 && f.kind !== undefined) c.ways = taught(c.ways, f.a ? 'field' : f.kind, x); }
export const stood = (c: Conquest): Shape[] => (c.ways?.stood as Shape[] | undefined) ?? c.habit ?? [];
export const stands = (c: Conquest, x: Shape): void => { c.ways = { ...c.ways, stood: [...stood(c), x].slice(-8) }; delete c.habit; };
