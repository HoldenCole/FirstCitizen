// What a sign can be (R744): the words that stand beside "stirring", "torches lit" or "oars out", for whoever has never been told.
// Nothing here is a second opinion: the things that a sign can be are read out of the very tables that the enemy's signs are drawn
// from (mens.ts, mensMuri.ts, mensMaris.ts looks), weighed by how often he does each of them on the whole, and only what he can do
// here and now is named. Always two or three of them, the likeliest first, and never which it is today: the plan of the turn is not
// looked at (tests/r744b.test.ts). The words are ui/foeSigns.ts's.
import type { Acies, FoeAct } from './acies';
import { elephantsAt, ends, looks as onField, near as nearField, type Bag, type Sign as FieldSign } from './mens';
import { looks as onSea, near as nearSea, type Sign as SeaSign } from './mensMaris';
import { looks as onWall, near as nearWall, type Sign as WallSign } from './mensMuri';
import { signalsFor, type Navalia, type ShipAct } from './navalia';
import { movesFor, type InAct, type Obsidio, type OutAct } from './obsidio';

/** How often he does a thing, in a hundred turns of one part of his line, over all peoples and plans: counted in some thousands of
 *  battles. What only some of them can do (bows, elephants, closing in on a deep place) is the number for those who can. */
export const OFTEN = {
  foot: { stand: 34, press: 28, charge: 15, feign: 8, rest: 7, shoot: 12, close: 20, beasts: 40 } as Bag<FoeAct>,
  mounted: { shoot: 37, charge: 17, feign: 15, stand: 13, rest: 8, press: 7, close: 20 } as Bag<FoeAct>,
  ride: { stand: 36, flank: 24, press: 23, charge: 9, feign: 4, rest: 4 } as Bag<FoeAct>,
  /** by those outside a wall, and by those behind it; `none`: nothing at that place */
  out: { none: 44, guard: 15, storm: 13, shoot: 11, ram: 9, tower: 4, mine: 4 } as Bag<OutAct | InAct | 'none'>,
  in: { none: 45, sally: 18, man: 16, fire: 15, mend: 7, counter: 15 } as Bag<OutAct | InAct | 'none'>,
  sea: { stand: 58, board: 13, round: 10, ram: 8, shear: 7, fire: 4, back: 3 } as Bag<ShipAct>,
};
/** a thing that a sign can be, and its part of all of them */
export type Meaning<T extends string = string> = [T, number];
/** Below this part of the whole it is not worth a word. */
const LEAST = 0.06;
/** ...and one sign in so many is a show, by whoever it is: how much of a show this man makes is not told. What he shows instead is what mens.ts draws. */
const SHOW = 0.12;
const shown = <T extends string>(sure: boolean, looks: (x: T) => Record<string, number | undefined>, s: string, instead: (x: T) => Bag<T>) => (x: T): number => { const k = sure ? 0 : SHOW, l = Object.entries(instead(x)) as [T, number][], sum = l.reduce((n, [, v]) => n + v, 0) || 1; return (1 - k) * (looks(x)[s] ?? 0) + k * l.reduce((n, [y, v]) => n + (v / sum) * (looks(y)[s] ?? 0), 0); };
function weigh<T extends string>(often: Bag<T>, looks: (x: T) => number, can: (x: T) => boolean): Meaning<T>[] {
  const all = (Object.entries(often) as [T, number][]).map(([x, n]): Meaning<T> => [x, n * looks(x)]).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]);
  const here = all.filter(([x]) => can(x)), l = here.length > 1 ? here : [...here, ...all.filter((x) => !here.includes(x))].slice(0, 2), sum = l.reduce((n, [, v]) => n + v, 0) || 1;
  return l.map(([x, v]): Meaning<T> => [x, v / sum]).filter(([, v], i) => i < 2 || (i < 3 && v >= LEAST));
}
/** On the field: a part of his line, by its sign. */
export function fieldMeans(a: Acies, i: number): Meaning<FoeAct>[] {
  const s = a.mind?.sign[i] as FieldSign | '' | undefined; if (!s || !a.foe[i].up || a.over) return [];
  const all = a.style === 'riders' || a.style === 'mailed', ride = ends(a, i), into = i < (a.mine.length - 1) / 2 ? i + 1 : i - 1, by = nearField(a, i);
  const can = (x: FoeAct): boolean => (x === 'shoot' ? all || (a.shots ?? 0) > 0 : x === 'beasts' ? elephantsAt(a, i) : x === 'close' ? !ride && [i - 1, i + 1].some((j) => a.mine[j]?.up && a.mine[j].pos >= 1) : x === 'flank' ? !!a.mine[into]?.up : true);
  return weigh(OFTEN[ride ? 'ride' : all ? 'mounted' : 'foot'], shown<FoeAct>(by, (x) => onField(a, i, x, by), s, (x) => (x === 'charge' || x === 'press' || x === 'flank' ? { stand: 1, rest: 1, feign: 0.6 } : { charge: 1, press: 1 })), can);
}
/** At a wall, from either side of it. */
export function wallMeans(o: Obsidio, i: number): Meaning<OutAct | InAct | 'none'>[] {
  const s = o.mind?.sign[i] as WallSign | undefined; if (!s || o.over) return [];
  const his = o.side === 'out' ? 'in' : 'out', l = movesFor(o, i, his), by = nearWall(o, i), work = o.posts[i].work;
  if (s === 'hammers' && his === 'in' && work?.kind !== 'mine') return [['mend', 1]]; // nobody digs to a mine that is not there (R848)
  return weigh(OFTEN[his], shown<OutAct | InAct | 'none'>(by, (x) => onWall(o, x === 'none' ? undefined : x, by), s, (x) => (!['none', 'guard', 'man'].includes(x) ? { none: 1 } : his === 'out' ? { storm: 1, shoot: 1 } : { sally: 1, fire: 1 })), (x) => x === 'none' || l.some((m) => m.act === x) || (x === 'counter' && work?.kind === 'mine'));
}
/** On the water. */
export function seaMeans(n: Navalia, i: number): Meaning<ShipAct>[] {
  const s = n.mind?.sign[i] as SeaSign | '' | undefined; if (!s || !n.foe[i].up || n.over || n.locked[i]) return [];
  const l = signalsFor(n, i, 1), by = nearSea(n, i);
  return weigh(OFTEN.sea, shown<ShipAct>(by, (x) => onSea(x, by), s, (x) => (x === 'stand' ? { ram: 1, board: 1, fire: n.foePots > 0 ? 0.6 : 0 } : { stand: 1 })), (x) => x === 'stand' || l.some((m) => m.act === x));
}

/** Two or three things in one breath: what is likely, and what comes now and then. At most twelve words, or the last goes. */
export function sayMeans<T extends string>(sign: string, l: Meaning<T>[], word: Record<T, string>, who = 'they'): string {
  if (l.length < 2) return ''; const head = sign.charAt(0).toUpperCase() + sign.slice(1), top = l[0][1], often = l.filter(([, v]) => v >= top * 0.6), rare = l.filter(([, v]) => v < top * 0.6);
  const or = (x: Meaning<T>[]): string => { const t = x.map(([y]) => word[y]); return t.length < 3 ? t.join(' or ') : `${t.slice(0, -1).join(', ')} or ${t[t.length - 1]}`; }, his = (t: string, w = who): string => `${w} ${t}`.trim();
  const say = (x: Meaning<T>[], y: Meaning<T>[], w: string): string => `${head}: ${!y.length ? his(or(x)) : `${x.length > 1 ? '' : 'mostly '}${his(or(x))}, now and then ${his(or(y), w)}`}.`;
  const tries = [say(often, rare, who), say(often, rare, ''), ...(often.length > 1 ? [say(often, rare.slice(0, 1), '')] : []), say(often, rare.slice(0, 1), who), say(often, rare.slice(0, 1), ''), say(often.length > 1 ? often : [...often, ...rare].slice(0, 2), [], who)];
  return tries.find((t) => t.split(/\s+/).length <= 12) ?? tries[tries.length - 1];
}

// —— a man who shows what is not so ——
/** Was any sign of this turn one that the thing itself never shows? Asked when both sides have given their orders. */
export const fieldLied = (a: Acies): boolean => !!a.mind && a.foe.some((b, i) => { const s = a.mind!.sign[i] as FieldSign | ''; return b.up && !!s && !(onField(a, i, a.plan[i]?.act ?? 'stand', nearField(a, i))[s]! > 0); });
export const wallLied = (o: Obsidio): boolean => !!o.mind && o.posts.some((_p, i) => { const s = o.mind!.sign[i] as WallSign | undefined, m = o.plan.filter((x) => x.at === i), act = (m.find((x) => x.act !== 'shoot') ?? m[0])?.act; return !!s && !(onWall(o, act, nearWall(o, i))[s]! > 0); });
export const seaLied = (n: Navalia): boolean => !!n.mind && n.foe.some((b, i) => { const s = n.mind!.sign[i] as SeaSign | ''; return b.up && !n.locked[i] && !!s && s !== 'quiet' && !(onSea((n.plan.find((x) => x.lane === i)?.act ?? 'stand') as ShipAct, nearSea(n, i))[s]! > 0); });

/** What an order is good against: the one place where it is said. The button says it (ui/fieldGame.tsx, siegeGame.tsx, seaGame.tsx),
 *  "What is this?" says it (ui/conquestAsk.tsx), and so does whatever else tells of an order. */
type Kind = 'field' | 'siege' | 'sea';
export const GOOD: Record<Kind, Record<string, string>> = {
  field: { hold: 'good if they come on', press: 'good if they wait or tire', give: 'good against a charge', wheel: 'good if those come on', volley: 'good if they come on', scout: 'plain signs, three turns' },
  siege: { storm: 'good against few men', shoot: 'stops fire, and masons', guard: 'good if they come out or dig', counter: 'good against their mine', mend: 'good if nobody shoots', man: 'good against ladders', scout: 'plain signs, one round' },
  sea: { ram: 'good if they turn', shear: 'good if they wait or board', board: 'good if they are few', back: 'good against a ram', round: 'good if they are busy', scout: 'plain signs, two turns' },
};
export const goodFor = (kind: Kind, act: string): string | undefined => GOOD[kind][act];
/** ...and why: one short reason, for "What is this?". The button's own words stand before it. */
const REASON: Record<string, string> = {
  hold: 'Men who stand firm take heart, and strike back hard', press: 'Men at rest are caught unready, and tired men break', give: 'The charge runs out, and they are tired', wheel: 'It strikes the next of them in the side', volley: 'Men who come on walk into it',
  ride: 'Men fight better where their general is', reserve: 'Fresh men behind a tired line, once in a battle', loose: 'They break a line, or turn and break yours', scout: 'Seen from near by, a sign is never false',
  storm: 'Where few men stand, ladders stay up', shoot: 'It thins the men there, and covers your works', guard: 'Whoever comes out is met by men who wait, and a mine is watched', sally: 'What they build is burnt, and men are lost', fire: 'What is of wood burns', counter: 'Their mine is found, and flooded', man: 'The other two places have fewer', mend: 'The wall grows back, if they let it',
  tower: 'Men walk from it on to the wall', mine: 'Under the wall, unseen, and slow', ring: 'No corn comes in through it', herald: 'Tired hearts and empty sacks open gates', ration: 'It lasts longer, and nobody thanks you', treat: 'He may believe you, once',
  shear: 'Without oars they cannot turn. It is bad against a ram', board: 'More men on deck win', back: 'The ram finds only water', round: 'It strikes the next in the side, and leaves your front open', cut: 'Away, before their men come over', down: 'What you do there tells on this place',
};
/** ...where the same word is used for another thing */
const THERE: Partial<Record<Kind, Record<string, string>>> = { siege: { ram: 'It breaks the wall turn by turn' }, sea: { ram: 'It breaks hulls that cannot turn away', fire: 'It goes where the wind goes', reserve: 'Fresh ships, once in a battle' } };
export const reasonOf = (kind: Kind, act: string): string | undefined => THERE[kind]?.[act] ?? REASON[act];
