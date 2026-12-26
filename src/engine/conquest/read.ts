// What can be seen of him, and what cannot (R743). His next move is not on the page: asSeen() lays a cover over a battle or a war,
// through which everything is as it was but his plan, so that no picture, no number and no answer can give it away. What takes its
// place is what a man on a hill sees: what each body of his did in the last turn, and how it stands now. In "First command" the
// hand teaches to read that, when the arrows are gone.
import * as Field from '../acies';
import * as Siege from '../obsidio';
import * as Sea from '../navalia';
import { usable } from './proelium';
import { ashore, canGo, grown, oddsAt, oddsGoing } from './rules';
import { seenAt, sees, trickSeen } from './sight';
import { armyAt, green, hisOwn, HIS_OWN, other, placeOf, shortOf, type Army, type Conquest, type Fight, type Strat } from './state';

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

/** What they are, as they stand over against you: not what they mean to do, and not what to do about it. */
export const LOOKS: Record<Field.Style, string> = {
  punic: 'Strong horse on both wings, and many peoples between them.', host: 'A great crowd, with long swords and little armour.', riders: 'Nearly all of them ride, and all of them shoot.', mailed: 'Bowmen on horses, and lances in mail behind them.',
  pikes: 'A hedge of long pikes, strong in front and slow to turn.', hillmen: 'Light men, who know this country.', romans: 'Legions: first the javelin, then the short sword.', slaves: 'Runaways, who will not be taken alive.',
};
/** a man by the name he goes by */
export const short = (n: string): string => shortOf(n); // not the thing itself: the files load in a ring, and it could be empty here
/** An army of his that could stand at a place next turn, the most dangerous of them: whoever is one march away may come, or not. */
export function reachOf(c: Conquest, at: string): Army | undefined { if (green(c) && c.turn <= HIS_OWN && armyAt(c, at)?.id === hisOwn(c)?.id) return undefined; /* nobody comes for him before his first fight (R806) */ const l = c.armies.filter((x) => x.side === other(c.me) && x.at !== at && sees(c, x.at) && canGo(c, { ...x, steps: 1 }).some((w) => w.to === at)), p = (x: Army): number => oddsAt(c, x, at) ?? 1; return l.sort((x, y) => p(y) - p(x))[0]; }
/** What he has up his sleeve for a battle in the open, where it is known: on the easy level, and to riders. It is counted then, and said; where it is not known, the offer says what it could cost (R789b). */
export const trickOf = (c: Conquest, comes = false): Strat[] => { const s = trickSeen(c) ? c.strat[other(c.me)] : undefined; return s && s !== 'night' && usable(s, 'field', comes) ? [s] : []; };
/** The offer of a march to a battle, and what is not in it. The number on the map was right but for one thing, his stratagem, and nobody said so: 60 became 44 on the field. `sea`: he has to win on the water first, and the number is that of the land. */
export function offerOf(c: Conquest, a: Army, to: string, sea = false, used: readonly Strat[] = []): { p?: number; /** counted in it */ with?: Strat; /** his chance if they have an ambush ready, which he cannot know */ lair?: number } {
  const foe = seenAt(c, to), his = foe ? trickOf(c) : [], go = (h: readonly Strat[]): number | undefined => (sea ? ashore(c, a, to, foe, used, h) : oddsGoing(c, a, to, used, h)), p = go(his), lair = foe && !trickSeen(c) ? go(['ambush']) : undefined;
  return { p, ...(his.length ? { with: his[0] } : {}), ...(lair !== undefined && p !== undefined && p - lair >= 0.03 ? { lair } : {}) };
}
/** The chance of yours if this army of his comes there: as it stands, and at the worst, with the men that it can raise first and an ambush, where nobody has seen that he has none. */
export function comesAt(c: Conquest, a: Army, at: string, /** of yours, when it stands there already */ d: Conquest = c): { now?: number; worst?: number; men?: true; lair?: true; with?: Strat } {
  const his = armyAt(d, at, c.me) ? trickOf(c, true) : [], blind = !trickSeen(c) && !!armyAt(d, at, c.me), go = (x: Army, h: readonly Strat[]): number | undefined => { const p = oddsGoing(d, x, at, h); return p === undefined ? undefined : 1 - p; }, now = go(a, his), more = grown(c, a), men = more && go(more, his), up = now !== undefined && men !== undefined && now - men >= 0.05;
  const worst = go(up ? more! : a, blind ? ['ambush'] : his); return { now, ...(his.length && now !== go(a, []) ? { with: his[0] } : {}), ...(now !== undefined && worst !== undefined && now - worst >= 0.03 ? { worst, ...(up ? { men: true as const } : {}), ...(blind ? { lair: true as const } : {}) } : {}) };
}
/** Before he marches there: whoever of theirs could stand against him at that place next turn, and his chance then. The offer named the walls and said nothing of the army next door (R785). */
export function meets(c: Conquest, a: Army, at: string): { who: Army; p: number; as: ReturnType<typeof comesAt> } | undefined {
  if (armyAt(c, at, other(a.side))) return undefined; const d: Conquest = { ...c, armies: c.armies.map((x) => (x === a ? { ...a, at, steps: 0 } : x)) };
  return c.armies.filter((x) => x.side !== a.side && x.at !== at && sees(c, x.at) && canGo(c, { ...x, steps: 1 }).some((w) => w.to === at)).map((who) => { const as = comesAt(c, who, at, d); return { who, as, p: as.now ?? 1 }; }).sort((x, y) => x.p - y.p)[0];
}
/** the places that he can reach in one march, yours first */
export const reaches = (c: Conquest, x: Army): { name: string; yours: boolean }[] => canGo(c, { ...x, steps: 1 }).map((w) => ({ name: placeOf(c, w.to).name, yours: c.towns[w.to].owner === c.me })).sort((p, q) => +q.yours - +p.yours);
