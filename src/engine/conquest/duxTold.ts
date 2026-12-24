// Conquest (R740): what is told of the player's commanders afterwards: under the picture that is kept of a war, and in the hall
// of the house, where the evenings that nobody has had yet are written up. A goal is no number to be raised: each is a war, a
// side or a way of fighting that he has not tried.
import { WARS, type WarId } from '../../data/conquest';
import type { BattleId } from '../../data/conquest/battles';
import { yearLabel } from '../util';
import { ageIn, ROLE, type House, type Past } from './dux';
import type { Record1 } from './pugnae';
import type { Laurel } from './save';
import { sideOf, war, yearAt, type Conquest, type Who } from './state';

const low = (t: string): string => t.replace(/^The /, 'the '), up = (t: string): string => t.replace(/^./, (x) => x.toUpperCase());
const ON = { easy: 'easy', even: 'middle', hard: 'hard' } as const;
export interface Told { name: string; war: string; sum: string; last?: string; fell: boolean }
/** What stands under the picture. */
export function toldOf(c: Conquest, names: { name?: string; at: string }[] = []): Told {
  const w = war(c), s = sideOf(c, c.me), d = c.dux, t = c.tally, n = names[names.length - 1], at = d?.fell && low(w.places[d.fell.at].name);
  return { name: d?.name ?? s.general.name, war: `${w.name}, ${yearLabel(w.year)}${d ? `. ${up(ROLE(w, c.me, d.role))}` : s.name === s.general.name ? '' : `, for ${low(s.name)}`}.`,
    sum: `${c.won === c.me ? 'Won' : 'Lost'} on ${ON[c.level]} in ${t.turns} turns. Battles won: ${t.won} of ${t.won + t.lost}. Bands lost: ${t.bands}; destroyed: ${t.hisBands}.`,
    ...(at ? { last: `He fell at ${at}, ${ageIn(d!, yearAt(c))} years old.` } : n && d?.took.includes(n.at) ? { last: n.name ? `They call him ${n.name} now.` : `He is the man who took ${low(n.at)}.` } : {}), fell: !!at };
}
/** One of his wars, as it stands in the hall. */
export const pastLine = (p: Past): string => [p.how === 'won' ? `Won in ${p.turns} turns` : p.how === 'lost' ? `Lost in ${p.turns} turns` : `Left after ${p.turns} turns`, p.fell ? `he fell at ${low(p.fell)}` : p.took.length ? `he took ${p.took.slice(-2).map(low).join(' and ')}` : p.fought.length ? `he fought ${p.fought.length === 1 ? 'once' : `${p.fought.length} times`}` : ''].filter(Boolean).join('; ') + '.';

export interface Shelf { houses: readonly House[]; won: readonly Laurel[]; days: readonly Record1[] }
export interface Goal { id: string; name: string; say: string; /** where it is tried */ war?: WarId; me?: Who; battle?: BattleId; done: (s: Shelf) => boolean }
const side = (war: WarId, me: Who) => (s: Shelf): boolean => s.won.some((l) => l.war === war && l.me === me), any = (f: (p: Past, h: House) => boolean) => (s: Shelf): boolean => s.houses.some((h) => h.wars.some((p) => f(p, h)));
export const GOALS: Goal[] = [
  { id: 'cannae', name: 'Cannae turned round', say: 'Varro\'s place, and Hannibal\'s line in front of him', battle: 'cannae', me: 0, done: (s) => s.days.some((r) => r.id === 'cannae' && r.me === 0) },
  { id: 'pompey', name: 'Pompey comes home', say: 'Caesar is over the Rubicon, and you have the senate', war: 'pharsalus', me: 1, done: side('pharsalus', 1) },
  { id: 'gaul', name: 'Gaul without Caesar', say: 'the tribes, before there was a province', war: 'gaul', me: 1, done: side('gaul', 1) },
  { id: 'slaves', name: 'Out of Italy', say: 'with Spartacus, and no town that is yours', war: 'spartacus', me: 1, done: side('spartacus', 1) },
  { id: 'palmyra', name: 'The queen\'s peace', say: 'for Zenobia, whose riders wear iron from head to hoof', war: 'aurelian', me: 1, done: side('aurelian', 1) },
  { id: 'egypt', name: 'Actium is not the end', say: 'for Antony, with the better ships', war: 'actium', me: 1, done: side('actium', 1) },
  { id: 'names', name: 'No name lost', say: 'win a war with every band of a name still standing', done: any((p) => p.how === 'won' && p.gone === 0 && p.battles[0] >= 4) },
  { id: 'young', name: 'Too young for it', say: 'win in high command before he is thirty-five', done: any((p) => p.how === 'won' && p.role === 2 && p.age < 35) },
  { id: 'father', name: 'For his father', say: 'beat the man who once beat his father', done: any((p) => !!p.paid) },
  { id: 'word', name: 'Without a blow', say: 'a walled town opens on his word alone', done: any((p) => p.gates > 0) },
  { id: 'long', name: 'One man, three wars', say: 'from Mithridates to Caesar, if he lives', war: 'mithridates', me: 0, done: any((p, h) => h.wars.filter((x) => x.man === p.man).length >= 3) },
  { id: 'rank', name: 'Down among them', say: 'four times into the front rank, and home again', done: any((p) => p.downs >= 4 && !p.fell && p.how === 'won') },
  { id: 'house', name: 'Five hundred years', say: 'one house, from the first war to the last', done: (s) => s.houses.some((h) => h.wars.some((p) => p.war === 'sicily') && h.wars.some((p) => p.war === 'aurelian')) },
];
/** Those that nobody has done, in an order of the house's own, so that not everybody reads the same ones first. */
export const undone = (s: Shelf, seed: number): Goal[] => GOALS.filter((g) => !g.done(s)).map((g, i) => ({ g, v: Math.imul(seed ^ (i * 2654435761), 48271) >>> 0 })).sort((a, b) => a.v - b.v).map((x) => x.g);
export const span = (h: House): string => { const y = h.wars.map((p) => yearLabel(p.year)); return `${h.wars.length} ${h.wars.length === 1 ? 'war' : 'wars'}${y.length > 1 ? `, ${y[0]} to ${y[y.length - 1]}` : y.length ? `, ${y[0]}` : ''}`; };
/** Where the house has been: every place that one of them took, fought at or fell at, with where it lies. */
export interface Mark { name: string; at: [number, number]; man: number; war: WarId; k: 'took' | 'won' | 'lost' | 'fell' }
export function marks(h: House): Mark[] {
  const out: Mark[] = []; for (const p of h.wars) { const w = WARS.find((x) => x.id === p.war); if (!w) continue; const put = (name: string, k: Mark['k']) => { const q = Object.values(w.places).find((x) => x.name === name), was = out.find((x) => x.name === name && x.man === p.man); if (!q) return; if (was) { if (k === 'fell' || (k === 'took' && was.k !== 'fell')) was.k = k; } else out.push({ name, at: q.at, man: p.man, war: p.war, k }); };
    for (const f of p.fought) if (w.places[f.at]) put(w.places[f.at].name, f.won ? 'won' : 'lost'); for (const t of p.took) put(t, 'took'); if (p.fell) put(p.fell, 'fell'); }
  return out;
}
