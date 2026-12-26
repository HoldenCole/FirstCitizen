// A man rides out before their line and asks whether you have anybody (R803). With a commander of your own it was he who was called
// (duxWays.ts); in the wars of Scipio and Caesar nobody ever was, and yet the books are full of it: Manlius and the Gaul with the
// torque (Livy 7.10), Corvinus (7.26), Claudius Asellus and Vibellius Taurea before Capua (23.46). There it is a man from the ranks
// who goes. What hangs on it is the heart of the two armies, and nothing else: the numbers on the button are those of the battle.
import type { Style } from '../acies';
import { clamp, rand } from '../rng';
import { newDuel } from './duel';
import { inFight } from './duxWar';
import { callsOut } from './duxWays';
import { weigh } from './rules';
import { dice, other, sideOf, type Conquest, type Fight } from './state';

const MEN: Record<Style, string> = {
  host: 'A chief in a gold collar', riders: 'A horseman in a red cloak', mailed: 'A man in mail to the knees', pikes: 'An officer of their phalanx',
  punic: 'A Libyan in Roman mail', romans: 'An old centurion of theirs', hillmen: 'A swordsman without a shield', slaves: 'A gladiator in a crested helmet',
};
export const manOut = (c: Conquest, f: Fight): string => (c.war === 'hannibal' && f.at === 'capua' && c.me === 0 ? 'Vibellius Taurea' : MEN[sideOf(c, other(c.me)).style ?? 'host']);
/** the chance that a sound man has against him, as before (duxWays.ts duelChance) */
export const EVENLY = 0.52;
const armies = (c: Conquest, f: Fight) => [c.armies.find((a) => a.id === f.mine), c.armies.find((a) => a.id === f.foe)] as const;
/** the chance of the battle with that army's heart gone, or without it */
function after(c: Conquest, f: Fight, who: 0 | 1): number { const a = armies(c, f)[who]!, was = a.shaken, p = f.p; a.shaken = c.turn + 2; const n = weigh(c, f); if (was === undefined) delete a.shaken; else a.shaken = was; weigh(c, f); f.p = p; return n; }
/** He is out there, and nobody has gone yet: what the battle would stand at. */
export function champion(c: Conquest, f: Fight): { name: string; won: number; lost: number } | undefined {
  const [me, foe] = armies(c, f); if (c.two || f.kind !== 'field' || f.a || f.x || f.d || f.champ || !me || !foe || foe.shaken || me.shaken || inFight(c, f) || !callsOut(c, f)) return undefined;
  return { name: manOut(c, f), won: after(c, f, 1), lost: after(c, f, 0) };
}
/** One of yours goes: it is fought, or left to the dice. */
export function answer(c: Conquest, f: Fight, byHand: boolean): string | undefined {
  const x = champion(c, f); if (!x) return undefined; const s = dice(c); f.champ = true;
  if (byHand) { f.d = newDuel(s, { name: x.name, p: clamp(EVENLY + (c.level === 'easy' ? 0.08 : c.level === 'hard' ? -0.04 : 0), 0.2, 0.75) }); return undefined; }
  return settled(c, f, rand(s) < EVENLY ? 'won' : 'lost');
}
function settled(c: Conquest, f: Fight, over: 'won' | 'lost' | 'drawn' | 'fled'): string {
  const [me, foe] = armies(c, f); if (over === 'won' && foe) foe.shaken = c.turn + 2; else if ((over === 'lost' || over === 'fled') && me) me.shaken = c.turn + (over === 'lost' ? 2 : 1); weigh(c, f);
  return { won: 'Your man comes back with the other\'s sword', lost: 'Two of theirs carry your man\'s shield away', fled: 'Your man is back in the line, and everybody saw it', drawn: 'The horns call both of them back' }[over];
}
export function champOver(c: Conquest, f: Fight): string { const x = f.d; if (!x?.over || !f.champ) return ''; delete f.d; return settled(c, f, x.over); }
