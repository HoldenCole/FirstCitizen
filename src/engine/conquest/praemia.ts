// Conquest (R758): its own honours, beside the sixty of a life (engine/achievements.ts). Each is read from what Conquest keeps
// anyway: the wars and the great days that were won, the best roads, the houses of the commanders, and the lessons. So what was
// done before there were honours counts too. An id is also the Steam achievement's name (honourApi): it never changes once shipped.
import { AGES, FIRST, WARS, warsOf } from '../../data/conquest';
import { BATTLES, battleOf } from '../../data/conquest/battles';
import { ERAS } from '../../data/conquest/orbis';
import type { House, Past } from './dux';
import type { Record1 } from './pugnae';
import { praises, type Laurel } from './save';
import type { Level } from './state';

export interface Kept { won: readonly Laurel[]; days: readonly Record1[]; /** wars won on each of the best roads */ roads: readonly number[]; houses: readonly House[]; /** lessons done to the end */ lessons: number; /** the known worlds that were won (engine/conquest/orbis.ts) */ worlds?: readonly WorldWon[] }
/** A known world that was won: the year, the power, how hard, and in how many turns. */
export interface WorldWon { era: string; me: number; level: Level; turns: number }
export type Shelf = 'war' | 'world' | 'day' | 'road' | 'man';
export const SHELVES: readonly { id: Shelf; name: string }[] = [{ id: 'war', name: 'The great wars' }, { id: 'world', name: 'The known world' }, { id: 'day', name: 'The great battles' }, { id: 'road', name: 'War after war, and practice' }, { id: 'man', name: 'Your own commander' }];
export interface Honour { id: string; on: Shelf; name: string; say: string; /** how many are wanted, where it is more than one */ of?: number; /** how many there are */ n: (k: Kept) => number }

const one = (b: boolean): number => (b ? 1 : 0), firm = (l: { level: Level }): boolean => l.level !== 'easy';
const great = (k: Kept): Laurel[] => k.won.filter((l) => WARS.some((w) => w.id === l.war));
const wars = (k: Kept, of: readonly { id: string }[] = WARS): number => of.filter((w) => k.won.some((l) => l.war === w.id)).length;
const sides = (l: readonly { me: number }[], id: (x: never) => string): number => new Set(l.map((x) => `${id(x as never)} ${x.me}`)).size;
const past = (k: Kept, f: (p: Past, h: House) => boolean): boolean => k.houses.some((h) => h.wars.some((p) => f(p, h)));
const most = (l: readonly number[]): number => l.reduce((a, b) => Math.max(a, b), 0);
const kinds = (k: Kept): number => new Set(k.days.map((r) => battleOf(r.id)?.kind).filter(Boolean)).size;
const age = (i: number, id: string, name: string): Honour => ({ id, on: 'war', name, say: `Win every war of ${AGES[i].name.replace(/^The /, 'the ')}.`, of: warsOf(i).length, n: (k) => wars(k, warsOf(i)) });

export const HONOURS: readonly Honour[] = [
  { id: 'cq_first', on: 'war', name: 'First command', say: 'Win the small war that teaches.', n: (k) => one(k.won.some((l) => l.war === FIRST.id)) },
  { id: 'cq_war', on: 'war', name: 'Imperator', say: 'Win a great war.', n: (k) => one(great(k).length > 0) },
  { id: 'cq_both', on: 'war', name: 'Both sides of the hill', say: 'Win one great war from both sides.', n: (k) => one(great(k).some((l) => great(k).some((m) => m.war === l.war && m.me !== l.me))) },
  { id: 'cq_swift', on: 'war', name: 'Came, saw, conquered', say: 'Win a great war in eight turns, not on easy.', n: (k) => one(great(k).some((l) => firm(l) && praises(l).includes('swift'))) },
  { id: 'cq_sparing', on: 'war', name: 'Careful of his men', say: 'Win, losing at most four bands and one battle, not on easy.', n: (k) => one(great(k).some((l) => firm(l) && praises(l).includes('sparing'))) },
  { id: 'cq_weaker', on: 'war', name: 'Against the odds', say: 'Win with the weaker side, not on easy.', n: (k) => one(great(k).some((l) => firm(l) && praises(l).includes('weaker'))) },
  { id: 'cq_hard', on: 'war', name: 'Nothing given', say: 'Win a great war on hard.', n: (k) => one(great(k).some((l) => l.level === 'hard')) },
  age(0, 'cq_republic', 'Mistress of the sea'), age(1, 'cq_civil', 'The Republic ends'), age(2, 'cq_emperors', 'For the emperors'),
  { id: 'cq_all_wars', on: 'war', name: 'From Sicily to Palmyra', say: 'Win every great war.', of: WARS.length, n: (k) => wars(k) },
  { id: 'cq_all_sides', on: 'war', name: 'Every side of every war', say: 'Win every great war from both sides.', of: WARS.length * 2, n: (k) => sides(great(k), (l: Laurel) => l.war) },
  { id: 'cq_world', on: 'world', name: 'Nobody left to fight', say: 'Win the known world.', n: (k) => one((k.worlds ?? []).length > 0) },
  { id: 'cq_ages', on: 'world', name: 'Three times the world', say: 'Win the known world from each of its years.', of: ERAS.length, n: (k) => ERAS.filter((e) => k.worlds?.some((x) => x.era === e.id)).length },
  { id: 'cq_stranger', on: 'world', name: 'All roads lead elsewhere', say: 'Win it with no Roman in command, not on easy.', n: (k) => one((k.worlds ?? []).some((x) => firm(x) && ERAS.some((e) => e.id === x.era && !!e.powers[x.me] && e.powers[x.me].look !== 'romans'))) },
  { id: 'cq_day', on: 'day', name: 'The day is ours', say: 'Win a great battle.', n: (k) => one(k.days.length > 0) },
  { id: 'cq_three', on: 'day', name: 'Field, wall and water', say: 'Win a field battle, a siege and a sea fight.', of: 3, n: kinds },
  { id: 'cq_better', on: 'day', name: 'Better than it was', say: 'Win what they won then, and lose fewer men, yourself.', n: (k) => one(k.days.some((r) => r.medal === 'better' && !r.staff)) },
  { id: 'cq_turned', on: 'day', name: 'History turned round', say: 'Win a battle yourself for the side that lost it.', n: (k) => one(k.days.some((r) => r.medal === 'turned' && !r.staff)) },
  { id: 'cq_cannae', on: 'day', name: 'Varro\'s answer', say: 'Win Cannae for Rome yourself, not on easy.', n: (k) => one(k.days.some((r) => r.id === 'cannae' && r.me === 0 && firm(r) && !r.staff)) },
  { id: 'cq_varus', on: 'day', name: 'The legions come home', say: 'Win in the Teutoburg Forest for Rome yourself, not on easy.', n: (k) => one(k.days.some((r) => r.id === 'teutoburg' && r.me === 0 && firm(r) && !r.staff)) },
  { id: 'cq_all_days', on: 'day', name: 'The whole roll', say: 'Win every great battle, from either side.', of: BATTLES.length, n: (k) => BATTLES.filter((b) => k.days.some((r) => r.id === b.id)).length },
  { id: 'cq_road', on: 'road', name: 'The next war', say: 'Win three wars on one road.', of: 3, n: (k) => most(k.roads) },
  { id: 'cq_long_road', on: 'road', name: 'No end to it', say: 'Win six wars on one road.', of: 6, n: (k) => most(k.roads) },
  { id: 'cq_school', on: 'road', name: 'Knows the signs', say: 'Finish all five lessons in Practice.', of: 5, n: (k) => k.lessons },
  { id: 'cq_veteran', on: 'man', name: 'One man, three wars', say: 'Win three wars with one commander.', of: 3, n: (k) => most(k.houses.flatMap((h) => h.men.map((_, i) => h.wars.filter((p) => p.man === i && p.how === 'won').length))) },
  { id: 'cq_duel', on: 'man', name: 'Man against man', say: 'Your commander beats their leader in single combat.', n: (k) => one(past(k, (p) => p.duels > 0)) },
  { id: 'cq_gates', on: 'man', name: 'Without a blow', say: 'A walled town opens on your commander\'s word.', n: (k) => one(past(k, (p) => p.gates > 0)) },
  { id: 'cq_heir', on: 'man', name: 'His father\'s place', say: 'Win a war with the next man of the house.', n: (k) => one(past(k, (p) => p.man > 0 && p.how === 'won')) },
  { id: 'cq_father', on: 'man', name: 'For his father', say: 'Beat the man who once beat your commander\'s father.', n: (k) => one(past(k, (p) => !!p.paid)) },
];
export const honourOf = (id: string): Honour | undefined => HONOURS.find((h) => h.id === id);
/** how far it is, never more than is wanted */
export const farOf = (h: Honour, k: Kept): number => Math.min(h.of ?? 1, h.n(k));
export const isWon = (h: Honour, k: Kept): boolean => h.n(k) >= (h.of ?? 1);
/** Those that are won now and were not before. What was won once stays won: an old house may be forgotten, its honour is not. */
export const newly = (k: Kept, had: readonly string[]): Honour[] => HONOURS.filter((h) => !had.includes(h.id) && isWon(h, k));
export const honourApi = (id: string): string => `FC_${id.toUpperCase()}`;
