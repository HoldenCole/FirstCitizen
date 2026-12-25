// R743: generals with minds of their own. The plan is drawn before the player's orders and never shown; what is shown is what can be
// seen from a hill, and it fits more than one thing. These are the measures of it: how often each plan comes, what a set of orders
// is worth that never changes, what looking is worth, and what a habit costs.
import { describe, expect, it } from 'vitest';
import { WARS } from '../src/data/conquest';
import { BATTLES } from '../src/data/conquest/battles';
import * as Field from '../src/engine/acies';
import * as Sea from '../src/engine/navalia';
import * as Wall from '../src/engine/obsidio';
import * as Mens from '../src/engine/mens';
import * as Maris from '../src/engine/mensMaris';
import * as Muri from '../src/engine/mensMuri';
import { soundMoves, soundOrders, soundSignals } from '../src/engine/consulta';
import '../src/engine/conquest/modules';
import { plainOrders } from '../src/engine/conquest/augur';
import * as G from '../src/engine/conquest/pugnae';
import { amid, join, leaveRank } from '../src/engine/conquest/rank';
import { asSeen, whole } from '../src/engine/conquest/read';
import { chanceNow, newConquest, openFight, weigh } from '../src/engine/conquest/rules';
import { dayOpinion } from '../src/engine/conquest/staff';
import { armiesOf, dice, other, type Conquest, type Fight, type Level } from '../src/engine/conquest/state';
import { READS } from '../src/engine/conquest/wits';
import { doDeed, wiseDeed } from '../src/engine/ordo';
import * as Signs from '../src/ui/foeSigns';

const STYLES: Field.Style[] = ['punic', 'host', 'riders', 'mailed', 'pikes', 'hillmen', 'romans', 'slaves'], LANDS = ['plain', 'hills', 'river', 'forest'] as const;
const count = (n: number, won: (k: number) => boolean): number => { let w = 0; for (let k = 0; k < n; k++) if (won(k)) w++; return w / n; };
const words = (t: string): number => t.trim().split(/\s+/).length;
const field = (k: number, level: Level = 'even', ways?: Mens.Ways): [{ rng: number }, Field.Acies] => { const s = { rng: k * 7919 + 13 }; return [s, Field.newAcies(s as never, { p: 0.5, style: STYLES[k % 8], ground: LANDS[k % 4], mind: { ...READS[level], ...(ways ? { ways } : {}) } })]; };
const wall = (k: number, side: Wall.Side = 'out'): [{ rng: number }, Wall.Obsidio] => { const s = { rng: k * 7919 + 13 }; return [s, Wall.newObsidio(s, { p: 0.5, side, way: (side === 'out' ? ['cunning', 'stubborn', 'bold', 'many'] : ['bold', 'romans', 'many', 'cunning'])[k % 4] as Wall.Way, mind: READS.even })]; };
const sea = (k: number): [{ rng: number }, Sea.Navalia] => { const s = { rng: k * 7919 + 13 }; return [s, Sea.newNavalia(s, { p: 0.5, way: (['rowers', 'romans', 'raiders'] as const)[k % 3], mind: READS.even })]; };
/** orders that never change: the first of them that can be given, in every turn */
const always = (...l: [Field.Order['act'], number][]) => (a: Field.Acies): Field.Order[] => l.reduce<Field.Order[]>((out, [act, lane]) => { const o = Field.ordersFor(a, lane).find((x) => x.act === act); return o && Field.ordersLeft(a, out) > 0 ? Field.giveOrder(a, out, o) : out; }, []);
const fight = (k: number, how: (a: Field.Acies) => Field.Order[], level: Level = 'even', ways?: Mens.Ways): Field.Acies => { const [s, a] = field(k, level, ways); while (!a.over) Field.takeTurn(s as never, a, how(a)); return a; };
const won = (n: number, how: (a: Field.Acies) => Field.Order[], level: Level = 'even'): number => count(n, (k) => fight(k, how, level).over === 'won');

describe('what he means to do', () => {
  it('every people, every garrison and every fleet has five plans at the least, and the likeliest comes less than half the time', () => {
    const tell = (name: string, n: number, of: (k: number) => string) => { const by: Record<string, number> = {}; for (let k = 0; k < n; k++) { const p = of(k); by[p] = (by[p] ?? 0) + 1; } const l = Object.entries(by).sort((x, y) => y[1] - x[1]); if (process.env.SHOW) console.log(name.padEnd(16), l.map(([p, w]) => `${p} ${Math.round((w / n) * 100)}`).join('  ')); expect(l.length, name).toBeGreaterThanOrEqual(5); expect(l[0][1] / n, `${name} ${l[0][0]}`).toBeLessThanOrEqual(0.45); };
    for (const style of STYLES) tell(style, 300, (k) => { const s = { rng: k * 7919 + 13 }; return Field.newAcies(s as never, { p: 0.5, style, ground: LANDS[k % 4], mind: READS.even }).mind!.plan; });
    for (const side of ['out', 'in'] as const) for (const way of ['cunning', 'stubborn', 'bold', 'many', 'romans'] as const) tell(`${side} ${way}`, 200, (k) => { const s = { rng: k * 7919 + 13 }; return Wall.newObsidio(s, { p: 0.5, side, way, mind: READS.even }).mind!.plan; });
    for (const way of ['rowers', 'romans', 'raiders'] as const) tell(`sea ${way}`, 300, (k) => { const s = { rng: k * 7919 + 13 }; return Sea.newNavalia(s, { p: 0.5, way, mind: READS.even }).mind!.plan; });
  }, 240_000);
  it('is settled before the orders are given: whatever the player orders, he does the same in that turn', () => {
    for (let k = 0; k < 24; k++) { const [s, a] = field(k), was = JSON.stringify([s, a]), plan = a.plan.map((p, i) => (a.foe[i].up ? p.act : 'stand')), did = [always(['press', 2]), always(['give', 1], ['hold', 3]), () => []].map((how) => { const [t, b] = JSON.parse(was) as [never, Field.Acies]; Field.takeTurn(t, b, how(b)); return b.mind!.hist[0]; }); for (const h of did) expect(h).toEqual(plan); }
  });
  it('is changed on the way by most of them, and two days that begin alike are soon two different days', () => {
    let same = 0, all = 0, turned = 0; const n = 60;
    for (let k = 0; k < n; k++) {
      const was = JSON.stringify(field(k)), go = (x: number) => { const [s, a] = JSON.parse(was) as [{ rng: number }, Field.Acies], first = a.mind!.plan, l: string[] = []; s.rng = (s.rng + x * 7907) | 0; let other1 = false; while (!a.over) { l.push(a.plan.map((p) => p.act).join()); Field.takeTurn(s as never, a, always(['hold', 1], ['hold', 3])(a)); if (a.mind!.plan !== first) other1 = true; } return { l, other1 }; };
      const x = go(1), y = go(2); if (x.other1) turned++; for (let t = 3; t < Math.min(x.l.length, y.l.length); t++) { all++; if (x.l[t] === y.l[t]) same++; }
    }
    if (process.env.SHOW) console.log('alike', same, 'of', all, 'plan changed in', turned, 'of', n);
    expect(all).toBeGreaterThan(60); expect(same / all).toBeLessThan(0.1); expect(turned / n).toBeGreaterThan(0.3);
  }, 240_000);
});

describe('what is shown of it', () => {
  it('every sign that is to be seen fits two things at the least that he may be about to do', () => {
    const fits = (l: Record<string, number>[]) => { const by: Record<string, number[]> = {}; for (const x of l) for (const [k, v] of Object.entries(x)) (by[k] ??= []).push(v); return by; };
    const [, a] = field(0), acts: Field.FoeAct[] = ['stand', 'press', 'charge', 'feign', 'flank', 'rest', 'close', 'shoot'];
    for (const [lane, l] of [[1, acts.filter((x) => x !== 'flank')], [0, acts.filter((x) => x !== 'close')]] as [number, Field.FoeAct[]][]) for (const [k, v] of Object.entries(fits(l.map((x) => Mens.looks(a, lane, x) as Record<string, number>)))) expect(v.filter((x) => x >= 0.15).length, `${lane} ${k}`).toBeGreaterThanOrEqual(2);
    for (const [k, v] of Object.entries(fits((['ram', 'shear', 'board', 'fire', 'back', 'round', 'cut', 'stand'] as never[]).map((x) => Maris.looks(x) as Record<string, number>)))) expect(v.filter((x) => x >= 0.12).length, k).toBeGreaterThanOrEqual(2);
    const [, o] = wall(0), town = (['man', 'sally', 'fire', 'counter', 'mend'] as Wall.Move['act'][]).map((x) => Muri.looks(o, x) as Record<string, number>); for (const [k, v] of Object.entries(fits([...town, Muri.looks(o, undefined) as Record<string, number>]))) expect(v.filter((x) => x >= 0.05).length, k).toBeGreaterThanOrEqual(2);
    const [, w] = wall(0, 'in'), camp = (['storm', 'shoot', 'ram', 'tower', 'mine', 'guard', undefined] as (Wall.Move['act'] | undefined)[]).map((x) => Muri.looks(w, x) as Record<string, number>); for (const [k, v] of Object.entries(fits(camp))) expect(v.filter((x) => x >= 0.05).length, k).toBeGreaterThanOrEqual(2);
  });
  it('the words of the page come from the signs and never from the plan, are short, and say nothing of the next turn', () => {
    const said = new Set<string>(), bad = /\bwill\b|next turn|about to|seems?\b|undefined|NaN/i;
    for (let k = 0; k < 24; k++) {
      const [s, a] = field(k); while (!a.over) { const at = () => a.foe.map((_b, i) => [Signs.seenField(a, i), Signs.howField(a, i), Signs.sawField(a, i)]), was = JSON.stringify(at()), p = a.plan; a.plan = p.map(() => ({ act: 'charge' })); expect(JSON.stringify(at())).toBe(was); a.plan = p; at().flat().forEach((t) => said.add(t)); Field.takeTurn(s as never, a, soundOrders(a, { scouts: true, n: 3 })); if (a.mind!.hear) said.add(a.mind!.hear); if (a.mind!.why) said.add(a.mind!.why); }
      const [z, o] = wall(k, k % 2 ? 'in' : 'out'); for (let t = 0; t < 4 && !o.over; t++) { for (let i = 0; i < 3; i++) { said.add(Signs.seenWall(o, i)); said.add(Signs.sawWall(o, i)); } Wall.takeTurn(z, o, Wall.rashMoves(z, o)); if (o.mind!.why) said.add(o.mind!.why); }
      const [y, v] = sea(k); for (let t = 0; t < 4 && !v.over; t++) { v.foe.forEach((_b, i) => { said.add(Signs.seenSea(v, i)); said.add(Signs.sawSea(v, i)); }); Sea.takeTurn(y, v, Sea.rashSignals(y, v)); if (v.mind!.why) said.add(v.mind!.why); }
    }
    if (process.env.SHOW) console.log([...said].sort().join('\n')); expect(said.size).toBeGreaterThan(40); for (const t of said) { expect(t).not.toMatch(bad); for (const p of t.split(/(?<=[.!?])\s+/)) expect(words(p || 'x'), t).toBeLessThanOrEqual(12); }
  }, 240_000);
  it('the page has the battle without his plan, and the turn that is played shows what he did', () => {
    const [, a] = field(3), v = asSeen(a); expect(v.plan.every((p) => p.act === 'stand')).toBe(true); expect(v.mind!.plan).toBe(''); expect(JSON.stringify(v)).not.toContain(`"plan":"${a.mind!.plan}"`); expect(whole(v)).toBe(a); expect(whole(a)).toBe(a);
  });
});

describe('what an order is worth', () => {
  it('no orders that never change win more than the odds say', () => {
    const l: [string, (a: Field.Acies) => Field.Order[]][] = [['middle and right', always(['press', 2], ['press', 3])], ['hold and strike', always(['hold', 2], ['press', 4])], ['hold', always(['hold', 1], ['hold', 3])], ['plain', (a) => plainOrders(a)]];
    for (const [n, how] of l) { const w = won(64, how); if (process.env.SHOW) console.log(n, w); expect(w, n).toBeLessThan(0.6); }
    for (const one of [[['ring', -1], ['shoot', 1]], [['ram', 1], ['guard', 1]], [['storm', 0], ['shoot', 0]]] as [Wall.Move['act'], number][][]) { const w = count(40, (k) => { const [s, o] = wall(k); while (!o.over) Wall.takeTurn(s, o, one.flatMap(([act, at]) => Wall.movesFor(o, Math.max(0, at)).filter((m) => m.act === act)).slice(0, 2)); return o.over === 'won'; }); if (process.env.SHOW) console.log(one[0][0], w); expect(w, one[0][0]).toBeLessThan(0.6); }
  }, 240_000);
  it('who looks, sends riders and answers does much better than who does not, and a sound man wins about as often as they say', () => {
    const n = 160, look = won(n, (a) => soundOrders(a, { scouts: true })), blind = won(n, (a) => soundOrders(a, { looks: false })), hard = won(n, (a) => soundOrders(a), 'hard');
    if (process.env.SHOW) console.log('scouts', look, 'blind', blind, 'hard', hard); expect(look - blind).toBeGreaterThan(0.14); expect(look).toBeGreaterThan(0.45); expect(look).toBeLessThan(0.68); expect(hard).toBeGreaterThan(0.28); expect(hard).toBeLessThan(0.5);
  }, 240_000);
  it('they hear of what he always does: ten battles are the worse for it, and not for who varies', () => {
    const lean = (a: Field.Acies): Field.Order[] => { const o = [4, 3].flatMap((i) => Field.ordersFor(a, i)).find((x) => (x.act === 'press' || (x.act === 'wheel' && !a.foe[x.lane].up)) && a.mine[x.lane].tired < 60); return soundOrders(a, { n: 5 }).filter((x) => x.lane !== o?.lane).reduce<Field.Order[]>((l, x) => (Field.ordersLeft(a, l) > 0 ? Field.giveOrder(a, l, x) : l), o ? [o] : []); };
    // a day that is as good as won for a man of sense, against somebody who has heard of ten of his battles and somebody who has not
    const day = (k: number, how: (a: Field.Acies) => Field.Order[], ways?: Mens.Ways) => { const s = { rng: k * 7919 + 13 }, a = Field.newAcies(s as never, { p: 0.8, style: STYLES[k % 8], ground: LANDS[k % 4], mind: { ...READS.even, ...(ways ? { ways } : {}) } }); while (!a.over) Field.takeTurn(s as never, a, how(a)); return a; };
    const cost = (how: (a: Field.Acies) => Field.Order[]): number => { let w: Mens.Ways | undefined; for (let b = 0; b < 10; b++) { const a = day(b, how, w); w = Mens.learn(w, Mens.shown(a.mind!, a.turn)); } const n = 160; return count(n, (k) => day(k + 20, how).over === 'won') - count(n, (k) => day(k + 20, how, w).over === 'won'); };
    const same = cost(lean), vary = cost((a) => soundOrders(a, { n: 5 })); if (process.env.SHOW) console.log('ten battles cost the habit', same, 'and who varies', vary); expect(same).toBeGreaterThan(0.05); expect(same).toBeGreaterThan(vary);
  }, 240_000);
});

const men = (m: string) => [...m].map((x) => ({ k: ({ f: 'foot', h: 'horse', l: 'light' } as const)[x as 'f'], men: 95, vet: 0 }));
function war(k: number, kind: 'field' | 'siege' | 'sea', garr = 3 + (k % 3), level: Level = 'even'): Conquest & { fight: Fight } {
  const c = newConquest(WARS[k % 5].id, (k % 2) as 0 | 1, level, k * 31 + 5), he = other(c.me), me = armiesOf(c, c.me)[0], him = armiesOf(c, he)[0], places = Object.keys(c.towns), towns = places.filter((x) => c.towns[x].owner === he), at = kind === 'siege' ? towns[k % towns.length] : places[k % 9];
  me.units = men('ffffhhl') as never; him.units = men('ffffhhl') as never; if (kind === 'siege') c.towns[at].garr = garr; else { him.at = at; me.at = places.find((x) => x !== at)!; } c.ships = [4, 4];
  c.fight = { kind, at, from: me.at, mine: me.id, ...(kind === 'siege' ? { garr } : { foe: him.id }), attack: true, p: 0, used: [], hisUsed: [] } as unknown as Fight; weigh(c, c.fight); return c as Conquest & { fight: Fight };
}
const turnOf = (c: Conquest & { fight: Fight }, few = false): void => { const f = c.fight, s = dice(c), cut = <T,>(l: T[]): T[] => (few ? l.slice(0, 1) : l); if (f.a) Field.takeTurn(s, f.a, cut(soundOrders(f.a))); else if (f.kind === 'siege') Wall.takeTurn(s, f.x as Wall.Obsidio, cut(soundMoves(f.x as Wall.Obsidio))); else Sea.takeTurn(s, f.x as Sea.Navalia, cut(soundSignals(f.x as Sea.Navalia))); };
const overOf = (f: Fight) => (f.a ?? (f.x as Sea.Navalia)).over;

describe('in a war', () => {
  it('a sound man on land, at a wall and at sea wins what the staff say and more, but not all of it', () => {
    for (const kind of ['field', 'siege', 'sea'] as const) { let said = 0; const n = 60, w = count(n, (k) => { const c = war(k, kind); said += c.fight.p / n; openFight(c); while (!overOf(c.fight)) turnOf(c); return overOf(c.fight) === 'won'; }); if (process.env.SHOW) console.log(kind, 'said', said, 'won', w); expect(w - said, kind).toBeGreaterThan(-0.04); expect(w - said, kind).toBeLessThan(0.31); } // what is told is what a man can do who reads some of the signs (R765, tests/r743d.test.ts); the machine reads them all
  }, 240_000);
  it('one good order in a turn is enough at a wall that is as good as taken', () => {
    let said = 0; const n = 16, w = count(n, (k) => { const c = war(k, 'siege', 1); said += c.fight.p / n; openFight(c); while (!overOf(c.fight)) turnOf(c, true); return overOf(c.fight) === 'won'; }); if (process.env.SHOW) console.log('one order: said', said, 'won', w); expect(said).toBeGreaterThan(0.85); expect(w).toBeGreaterThan(said - 0.12);
  }, 240_000);
  it('"Settle it" seldom moves by more than twenty-five in a turn', () => {
    let far = 0, all = 0; for (const kind of ['field', 'siege', 'sea'] as const) for (let k = 0; k < 14; k++) { const c = war(k, kind); openFight(c); let was = chanceNow(c); for (;;) { turnOf(c); if (overOf(c.fight)) break; const now = chanceNow(c); all++; if (Math.abs(now - was) > 0.25) far++; was = now; } }
    if (process.env.SHOW) console.log('over 25:', far, 'of', all); expect(far / all).toBeLessThan(0.2);
  }, 240_000);
  it('a spell in the front rank helps, and does not decide the day', () => {
    const go = (rank: boolean) => count(40, (k) => { const c = war(k, 'field'), f = c.fight; openFight(c); if (rank && join(c, f, 2)) { while (!f.o!.over) { doDeed(dice(c), f.o!, wiseDeed(f.o!)); amid(c, f); } leaveRank(c, f); } while (!f.a!.over) Field.takeTurn(dice(c), f.a!, plainOrders(f.a!)); return f.a!.over === 'won'; }), out = go(false), into = go(true);
    if (process.env.SHOW) console.log('without', out, 'with', into); expect(into - out).toBeLessThan(0.25);
  }, 240_000);
  it('a war that is put away in the middle of a battle opens where it was, and one from before the plans opens too', () => {
    for (const kind of ['field', 'siege', 'sea'] as const) { const c = war(1, kind); openFight(c); turnOf(c); const back = JSON.parse(JSON.stringify(c)) as typeof c; if (!overOf(c.fight)) { turnOf(c); turnOf(back); expect(JSON.stringify(back)).toBe(JSON.stringify(c)); } const old = war(2, kind); openFight(old); delete (old.fight.a ?? (old.fight.x as Sea.Navalia)).mind; while (!overOf(old.fight)) turnOf(old); expect(overOf(old.fight)).toBeTruthy(); }
  });
});

describe('the great battles', () => {
  it('the other side does what it did then about half the time, and the staff there know as little as he does', () => {
    let then = 0, all = 0; for (const [i, b] of BATTLES.entries()) for (const me of [0, 1] as const) for (let k = 0; k < 8; k++) { const g = G.newGreat(b.id, me, 'even', 900 + i * 131 + me * 47 + k * 7); all++; if ((G.partOf(g).mark as Record<string, number>).hist) then++; if (k) continue; const x = G.partOf(g) as { plan: unknown }, p = x.plan, t = dayOpinion(g); expect(words(t), t).toBeLessThanOrEqual(12); x.plan = g.a ? g.a.plan.map(() => ({ act: 'charge' })) : []; expect(dayOpinion(g)).toBe(t); x.plan = p; }
    expect(then / all).toBeGreaterThan(0.38); expect(then / all).toBeLessThan(0.62);
  });
  it('what the staff say on the way comes true there too, on land, at a wall and at sea', () => {
    for (const ids of [['zama', 'cannae', 'pharsalus'], ['lilybaeum', 'syracusae', 'alesia'], ['mylae', 'actium']] as G.BattleId[][]) { let said = 0, w = 0, all = 0, far = 0; for (const id of ids) for (const me of [0, 1] as const) for (let k = 0; k < 6; k++) { const g = G.newGreat(id, me, 'even', 3000 + k * 53 + me * 17), l: number[] = [G.chanceOf(g)]; while (!G.overOf(g)) { if (g.a) G.fieldTurn(g, soundOrders(g.a)); else if (g.b) G.wallTurn(g, soundMoves(g.b)); else G.seaTurn(g, soundSignals(g.n!)); if (!G.overOf(g)) l.push(G.chanceOf(g)); } for (const [i, p] of l.entries()) { all++; said += p; if (G.overOf(g) === 'won') w++; if (i && Math.abs(p - l[i - 1]) > 0.25) far++; } } if (process.env.SHOW) console.log(ids[0], 'said', said / all, 'won', w / all, 'over 25', far / all); expect((w - said) / all, ids[0]).toBeGreaterThan(-0.1); expect((w - said) / all, ids[0]).toBeLessThan(0.26); /* the machine does better than a man (R765) */ expect(far / all, ids[0]).toBeLessThan(0.2); }
  }, 240_000);
  it('nothing before the battle says what to do in it; what was done then is told when he asks, and at the end', () => {
    for (const b of BATTLES) for (const h of b.hosts) { expect(h.say, b.id).not.toMatch(/\b(open|hold|wait|send|raise|turn|keep|call|strike|let) (the|your|them|him|until)\b/i); expect(h.did.length, b.id).toBeGreaterThan(10); expect(h.say).not.toBe(h.did); for (const p of h.did.split(/(?<=[.!?])\s+/)) expect(words(p), p).toBeLessThanOrEqual(12); }
  });
});
