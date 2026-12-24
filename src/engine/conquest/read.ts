// What can be seen of him, and what cannot (R743). His next move is not on the page: asSeen() lays a cover over a battle or a war,
// through which everything is as it was but his plan, so that no picture, no number and no answer can give it away. What takes its
// place is what a man on a hill sees: what each body of his did in the last turn, and how it stands now. In "First command" the
// hand teaches to read that, when the arrows are gone.
import * as Field from '../acies';
import * as Siege from '../obsidio';
import * as Sea from '../navalia';
import { canGo, oddsAt } from './rules';
import { sees } from './sight';
import { other, placeOf, type Army, type Conquest, type Fight } from './state';

const WHOLE = Symbol('whole');
/** The thing without the cover: for the picture of a turn that is being played, when the orders of both sides have been given. */
export const whole = <T extends object>(x: T): T => (x as { [WHOLE]?: T })[WHOLE] ?? x;
/** The thing itself, seen without his plan for the turn or his design for the day; what is written to it is written to the thing. */
export function asSeen<T extends { plan: readonly unknown[] }>(x: T): T {
  return new Proxy(x, { get: (t, k) => { if (k === WHOLE) return t; const v = Reflect.get(t, k) as unknown; return k === 'plan' ? ('mine' in t && 'style' in t ? (v as unknown[]).map(() => ({ act: 'stand' })) : []) : k === 'second' ? undefined : k === 'design' && v ? { d: 'line', at: 2 } : k === 'mind' && v && typeof v === 'object' ? { ...v, plan: '', at: -1, was: [] } : v; } });
}
/** What each of his did is kept for the next turn, before it is done. */
export function noteTurn(f: Fight): void {
  const x = f.a ?? (f.x as Siege.Obsidio | Sea.Navalia | undefined); if (!x) return; const n = f.a ? f.a.foe.length : 'posts' in x ? 3 : 5, did = Array.from({ length: n }, () => '');
  (x.plan as readonly { act: string; at?: number; lane?: number }[]).forEach((p, i) => { const k = f.a ? i : p.at ?? p.lane ?? -1; if (k >= 0 && k < n) did[k] = p.act; }); f.did = did;
}
const DID: Record<string, string> = { press: 'came on', charge: 'charged', feign: 'drew back', rest: 'drew back', shoot: 'shot', flank: 'rode round', beasts: 'sent elephants', close: 'closed in',
  sally: 'came out', fire: 'threw fire', mend: 'built it up', man: 'sent men', counter: 'dug', storm: 'came over', guard: 'stood guard', ram: 'brought a ram', tower: 'built', mine: 'dug',
  shear: 'went for oars', board: 'boarded', back: 'backed', round: 'came round', cut: 'cut loose' };
/** what one of his did in the last turn: an act that is not seen on the field is not told */
export const didWord = (f: Fight, i: number): string => (f.kind === 'sea' && f.did?.[i] === 'ram' ? 'rammed' : DID[f.did?.[i] ?? ''] ?? '');
/** ...and how a body on the field stands now */
export const nowWord = (b: Field.Body): string => (!b.up ? '' : b.nerve < 32 ? 'shaken' : b.tired > 62 ? 'spent' : b.tired > 36 ? 'tired' : '');

/** What an order is for: not what it will do, for that hangs on him. */
export const FOR: Record<string, string> = {
  hold: 'against a charge; gets breath back', press: 'against tired men; tires your own', give: 'a charge runs out on it', wheel: 'into the side of the next', volley: 'before they close',
  storm: 'where the wall is open', shoot: 'thins them, and covers the works', guard: 'against a sally or fire', sally: 'burns the work, and costs men', fire: 'burns what is of wood', counter: 'against a mine',
  ram: 'breaks hulls that cannot turn', shear: 'without oars they cannot turn', board: 'where you have more men', back: 'out of reach of a ram', round: 'into the side of the next', cut: 'away, before their men come over', scout: 'signs that are not false, for a while',
};
/** What they are, as they stand over against you: not what they mean to do, and not what to do about it. */
export const LOOKS: Record<Field.Style, string> = {
  punic: 'Strong horse on both wings, and many peoples between them.', host: 'A great crowd, with long swords and little armour.', riders: 'Nearly all of them ride, and all of them shoot.', mailed: 'Bowmen on horses, and lances in mail behind them.',
  pikes: 'A hedge of long pikes, strong in front and slow to turn.', hillmen: 'Light men, who know this country.', romans: 'Legions: first the javelin, then the short sword.', slaves: 'Runaways, who will not be taken alive.',
};
const AT_SEA: Record<string, (n: Sea.Navalia) => string> = { fire: (n) => (n.wind === 'theirs' ? `against the wind it blows back; ${n.pots} left` : n.wind === 'ours' ? `it flies with the wind; ${n.pots} left` : `no wind to carry it; ${n.pots} left`) };
export function forWhat(f: Fight, act: string): string | undefined {
  if (f.kind === 'sea' && AT_SEA[act]) return AT_SEA[act](f.x as Sea.Navalia); if (f.kind === 'siege' && ['ram', 'mine'].includes(act)) return undefined;
  return FOR[act] && (act === 'volley' && f.a ? `${FOR[act]}; ${f.a.volleys} left` : FOR[act]);
}
/** a man by the name he goes by */
export const short = (t: string): string => (/^(The|A) /.test(t) ? t : t.replace(/ the .*$/, '').split(' ').pop()!);
/** An army of his that could stand at a place next turn, the most dangerous of them: whoever is one march away may come, or not. */
export function reachOf(c: Conquest, at: string): Army | undefined { const l = c.armies.filter((x) => x.side === other(c.me) && x.at !== at && sees(c, x.at) && canGo(c, { ...x, steps: 1 }).some((w) => w.to === at)), p = (x: Army): number => oddsAt(c, x, at) ?? 1; return l.sort((x, y) => p(y) - p(x))[0]; }
/** the places that he can reach in one march, yours first */
export const reaches = (c: Conquest, x: Army): { name: string; yours: boolean }[] => canGo(c, { ...x, steps: 1 }).map((w) => ({ name: placeOf(c, w.to).name, yours: c.towns[w.to].owner === c.me })).sort((p, q) => +q.yours - +p.yours);
