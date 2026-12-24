// What a side of Conquest may set out to do with a war (R743): seven ways of winning it, and how likely each is for whom. The
// weights are who these men were: Fabius followed and waited, Hannibal wanted the armies of Rome and then her allies, Sextus and
// Octavian trusted to ships. The dice are thrown over them, so that nobody is the same twice (engine/conquest/strategy.ts).
import type { Manner } from './manners';
import type { WarId } from './shape';

/** his capital; the rich lands; the peoples of neither side; hold out and wear him down; the sea; his armies; the country behind him */
export type Plan = 'seat' | 'rich' | 'folk' | 'wall' | 'sea' | 'men' | 'behind';
export const PLANS: Plan[] = ['seat', 'rich', 'folk', 'wall', 'sea', 'men', 'behind'];
export type Weights = Partial<Record<Plan, number>>;
/** ...and whoever has no line of his own here: the small wars of a life. */
export const ANYBODY: Weights = { rich: 2, seat: 2, men: 2, behind: 1.5, wall: 1.5, sea: 1 };
export const LEAN: Partial<Record<WarId, [Weights, Weights]>> = {
  // Rome learnt the sea to win an island, and then sailed for Africa; Carthage held her forts and burnt the coasts
  sicily: [{ sea: 3, rich: 2, seat: 2, behind: 1.5, men: 1 }, { wall: 3, sea: 3, rich: 2, behind: 1.5, folk: 1.2 }],
  // Fabius, Marcellus, Scipio in Spain and in Africa; Hannibal, who beat three armies and waited for the allies to come over
  hannibal: [{ wall: 3, behind: 2.6, men: 1.5, seat: 1.2, sea: 1, rich: 1 }, { men: 3, folk: 2.6, seat: 1.5, behind: 1.6, rich: 1.2 }],
  mithridates: [{ men: 2.6, rich: 2, wall: 1.4, seat: 1.4, sea: 1.2, folk: 1 }, { rich: 2.6, folk: 2, sea: 2, men: 1.6, wall: 1.2 }],
  // legions sent to destroy him, and Crassus' ditch across Bruttium; a host that went wherever nobody was looking
  spartacus: [{ men: 3, wall: 2, behind: 1.4, rich: 1.4, folk: 0.8 }, { behind: 2.6, rich: 2, folk: 2, wall: 1.4, men: 1.2, seat: 1 }],
  gaul: [{ men: 2.4, seat: 2, rich: 2, folk: 2, wall: 0.6 }, { behind: 2.4, men: 2, wall: 2, rich: 1.6, seat: 1.2 }],
  pharsalus: [{ men: 3, rich: 2, seat: 1.6, behind: 1.6, sea: 0.8 }, { wall: 3, sea: 2.4, folk: 1.6, rich: 1.6, men: 1.2 }],
  actium: [{ sea: 3, wall: 1.5, rich: 1.6, behind: 1.6, seat: 1.1, men: 1 }, { men: 2, wall: 2, rich: 2, sea: 1.6, seat: 1.6, folk: 1 }],
  four: [{ seat: 2.8, men: 2.2, rich: 1.8, wall: 1.5, folk: 1 }, { wall: 2.4, men: 2.2, behind: 1.5, seat: 1.6, rich: 1.1, folk: 1 }],
  dacia: [{ seat: 2.8, men: 2, rich: 1.8, wall: 1.1, folk: 1, behind: 1 }, { wall: 2.8, behind: 2.6, folk: 2, men: 1.2, rich: 1 }],
  aurelian: [{ seat: 2.6, men: 2.2, rich: 1.6, wall: 1, folk: 1, behind: 1 }, { rich: 2.4, wall: 2, men: 1.6, folk: 1.6, behind: 1.6 }],
};
/** What the men who lead his armies add to it. */
export const PULLS: Record<Manner, Weights> = {
  snare: { men: 0.7 }, shadow: { wall: 1 }, ships: { sea: 1 }, speed: { behind: 0.7 }, storm: { seat: 0.4, rich: 0.5 }, raid: { behind: 0.8 }, gold: { folk: 1 }, rock: { wall: 0.8 }, bold: { men: 0.6, seat: 0.4 },
};
/** What men say when he has given a thing up: # is his name, @ your capital. */
export const DROPPED: Record<Plan, string> = {
  seat: 'They say that # gives up the road to @', rich: 'They say that # has had enough of the rich lands', folk: 'They say that # sends no more envoys out', wall: 'They say that # is tired of waiting behind walls',
  sea: 'They say that # is laying up his ships', men: 'They say that # looks for your armies no longer', behind: 'They say that # turns back from the country behind you',
};
/** ...and what it was, on the last page. */
export const AFTER: Record<Plan, string> = { seat: '@', rich: 'silver', folk: 'allies', wall: 'time', sea: 'the sea', men: 'your army', behind: 'your rear' };

/** What you are known for, over all your wars. */
export type Habit = 'storm' | 'field' | 'dash' | 'court' | 'burn' | 'ships' | 'sit';
/** What it makes him lean to, and what he says of it afterwards. */
export const HEARD: Record<Habit, { pulls: Weights; text: string }> = {
  storm: { pulls: { men: 1.8, behind: 1.5 }, text: '# had heard that you storm walls, and manned them' },
  field: { pulls: { behind: 1.7, seat: 1.5 }, text: '# had heard that you look for battle, and drilled his foot' },
  dash: { pulls: { behind: 1.8, men: 1.7 }, text: '# had heard that you make straight for the capital' },
  court: { pulls: { folk: 2.2 }, text: '# had heard that you court the free peoples, and was first' },
  burn: { pulls: { men: 1.8, rich: 1.4 }, text: '# had heard that you burn fields, and filled his chests first' },
  ships: { pulls: { sea: 1.6 }, text: '# had heard of your ships, and laid down his own' },
  sit: { pulls: { rich: 1.6, folk: 1.5, seat: 1.6 }, text: '# had heard that you like to wait, and does not' },
};
