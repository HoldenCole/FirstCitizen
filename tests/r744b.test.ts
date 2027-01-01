// R744, the second half: a newcomer knows what he sees. What a sign can be, and never what it is.
import { isGreat } from '../src/engine/conquest/greats';
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { laneName, newAcies, ordersFor, takeTurn, tide, type Acies, type FoeAct, type Order, type Style } from '../src/engine/acies';
import { plainMoves, plainOrders, plainSignals } from '../src/engine/conquest/augur';
import { looks as fieldLooks, near as fieldNear } from '../src/engine/mens';
import { looks as seaLooks } from '../src/engine/mensMaris';
import { looks as wallLooks } from '../src/engine/mensMuri';
import { newNavalia, tide as seaTide, signalsFor, takeTurn as seaTurn, type Navalia, type Way as SeaWay } from '../src/engine/navalia';
import { tide as wallTide, movesFor, newObsidio, takeTurn as wallTurn, type Obsidio, type Way } from '../src/engine/obsidio';
import { masters, newConquest, openFight, weigh } from '../src/engine/conquest/rules';
import { drawFor } from '../src/engine/conquest/line';
import type { Design } from '../src/engine/consilia';
import { abide, abideSays, canAbide } from '../src/engine/conquest/abide';
import { fightHelp, rankFacts } from '../src/engine/conquest/facts';
import { fewOrders, firstDay, WAVERS, wiseFew } from '../src/engine/conquest/firstDay';
import { fieldLessons, mapLessons, rankLessons, readLessons, siegeLessons, type Lesson } from '../src/engine/conquest/lesson';
import { amid, join } from '../src/engine/conquest/rank';
import { carefulMoves, fieldStaff } from '../src/engine/conquest/staff';
import { armiesOf, dice, type Conquest } from '../src/engine/conquest/state';
import { deeds, doDeed as deed } from '../src/engine/ordo';
import { BREACH } from '../src/engine/obsidio';
import { WARS } from '../src/data/conquest';
import { labelRows } from '../src/ui/conquestAsk';
import { almost, goalOf } from '../src/ui/conquestList';
import { byOdds, howField } from '../src/ui/foeSigns';
import { handBox, lay, shared, type Box } from '../src/ui/handPlace';
import { lastOf } from '../src/ui/steady';
import { shortly } from '../src/ui/warField';
import { BIG, MOVED, aboutOf, backLine, causeLine, playField, playSea, playWall, taleOf, type Teller } from '../src/engine/conquest/tale';
import { fieldLied, fieldMeans, GOOD, goodFor, reasonOf, sayMeans, seaMeans, wallMeans, type Meaning } from '../src/engine/signa';
import type { GameState } from '../src/engine/types';
import { fieldSlots, inPlace, seaSlots, slotOf, wallSlots } from '../src/ui/orderSlots';
import { meansField, meansSea, meansWall, orderField, seenField, seenSea, seenWall } from '../src/ui/foeSigns';

const STYLES: Style[] = ['punic', 'host', 'pikes', 'hillmen', 'romans', 'slaves', 'riders', 'mailed'];
const fields = (n: number, see: (a: Acies) => void, lie?: number) => { for (let k = 0; k < n; k++) { const s = { rng: k * 7919 + 1 } as GameState, a = newAcies(s, { p: 0.3 + (k % 5) / 10, style: STYLES[k % 8], ground: (['plain', 'hills', 'river', 'forest'] as const)[k % 4], beasts: k % 8 === 0, horse: k % 3 }); if (lie !== undefined && a.mind) a.mind.lie = lie; while (!a.over) { see(a); takeTurn(s, a, plainOrders(a)); } } };
const walls = (n: number, see: (o: Obsidio) => void, lie?: number) => { for (let k = 0; k < n; k++) for (const side of ['in', 'out'] as const) { const ways: Way[] = side === 'in' ? ['romans', 'host', 'punic'] : ['bold', 'stubborn', 'cunning', 'many'], s = { rng: k * 7919 + 1 } as GameState, o = newObsidio(s, { p: 0.3 + (k % 5) / 10, side, way: ways[k % ways.length] }); if (lie !== undefined && o.mind) o.mind.lie = lie; while (!o.over) { see(o); wallTurn(s, o, plainMoves(o)); } } };
const seas = (n: number, see: (v: Navalia) => void, lie?: number) => { for (let k = 0; k < n; k++) { const s = { rng: k * 7919 + 1 } as GameState, v = newNavalia(s, { p: 0.3 + (k % 5) / 10, way: (['tall', 'raiders', 'rowers', 'romans'] as SeaWay[])[k % 4] }); if (lie !== undefined && v.mind) v.mind.lie = lie; while (!v.over) { see(v); seaTurn(s, v, plainSignals(v)); } } };
const words = (t: string): number => t.split(/\s+/).length;
const wallAct = (o: Obsidio, i: number): string => (o.plan.find((m) => m.at === i && m.act !== 'shoot') ?? o.plan.find((m) => m.at === i))?.act ?? 'none';
const seaAct = (v: Navalia, i: number): string => v.plan.find((x) => x.lane === i)?.act ?? 'stand';

describe('what a sign can be', () => {
  it('every sign there is has its line: two or three things, in twelve words at the most', () => {
    const seen = new Set<string>(), line = (sign: string, t: string, l: Meaning[]) => { if (!sign) return; seen.add(sign); expect(t.toLowerCase().startsWith(`${sign}: `), `${sign}: ${t}`).toBe(true); expect(words(t), t).toBeLessThanOrEqual(12); expect(l.length).toBeGreaterThan(1); expect(l.length).toBeLessThan(4); expect(t).toMatch(/ or |now and then/); };
    fields(160, (a) => a.foe.forEach((_b, i) => line(seenField(a, i), meansField(a, i), fieldMeans(a, i))));
    walls(60, (o) => o.posts.forEach((_p, i) => line(seenWall(o, i), meansWall(o, i), wallMeans(o, i))));
    seas(60, (v) => v.foe.forEach((_b, i) => { if (!v.locked[i]) line(seenSea(v, i), meansSea(v, i), seaMeans(v, i)); }));
    expect([...seen].sort()).toEqual(['a crowd', 'at ease', 'baskets of earth', 'closing up', 'column', 'engines wound', 'gaps', 'hammering', 'ladders ready', 'lying still', 'men on deck', 'men on the watch', 'noise at the small door', 'oars out', 'quiet', 'smoke', 'standing', 'stirring', 'swinging', 'timber coming up', 'torches lit']);
  });
  it('what is named first is what is behind it most often, and nothing is named that is not behind it now and then: counted in battles', () => {
    const all = new Map<string, { did: Record<string, number>; n: number; says: Record<string, number>; first: Record<string, number> }>();
    const count = (key: string, l: Meaning[], did: string) => { if (!l.length) return; const x = all.get(key) ?? { did: {}, n: 0, says: {}, first: {} }; all.set(key, x); x.n++; x.did[did] = (x.did[did] ?? 0) + 1; for (const [m] of l) x.says[m] = (x.says[m] ?? 0) + 1; };
    fields(480, (a) => a.foe.forEach((b, i) => { if (b.up && !fieldNear(a, i)) count(`field ${fieldMeans(a, i).map(([x]) => x).join()} ${a.mind!.sign[i]}`, fieldMeans(a, i), a.plan[i].act); }));
    walls(240, (o) => o.posts.forEach((_p, i) => count(`wall ${o.side} ${wallMeans(o, i).map(([x]) => x).join()} ${o.mind!.sign[i]}`, wallMeans(o, i), wallAct(o, i))));
    seas(240, (v) => v.foe.forEach((b, i) => { if (b.up && !v.locked[i]) count(`sea ${seaMeans(v, i).map(([x]) => x).join()} ${v.mind!.sign[i]}`, seaMeans(v, i), seaAct(v, i)); }));
    let big = 0;
    for (const [key, x] of all) {
      if (x.n < 250) continue; big++; const names = key.split(' ')[key.startsWith('wall') ? 2 : 1].split(','), share = (m: string) => (x.did[m] ?? 0) / x.n, best = Math.max(...Object.values(x.did)) / x.n;
      expect(share(names[0]), `${key}: ${JSON.stringify(x.did)}`).toBeGreaterThan(best - 0.12); // named first: the likeliest, or as good as it
      expect(names.reduce((n, m) => n + share(m), 0), key).toBeGreaterThan(0.66); // what is named is most of what happens...
      if (key.endsWith('hammers')) continue; // a hammer is a hammer: that it can be a tunnel too is said, though you dig none
      for (const m of names) expect(share(m), `${key} ${m}: ${JSON.stringify(x.did)}`).toBeGreaterThan(0.02); // ...and nothing in it is an invention
      expect(share(names[0]), key).toBeLessThan(0.93); // and it is never all but certain
    }
    expect(big).toBeGreaterThan(12);
  });
  it('each thing it names is among those that the table draws the sign from, or is what a show hides', () => {
    fields(60, (a) => a.foe.forEach((_b, i) => { const s = a.mind!.sign[i], by = fieldNear(a, i); for (const [x] of fieldMeans(a, i)) expect((fieldLooks(a, i, x as FoeAct, by) as Record<string, number>)[s] > 0 || (!by && ['stand', 'press', 'charge', 'shoot', 'rest', 'feign'].includes(x)), `${s} ${x}`).toBe(true); }));
    walls(30, (o) => o.posts.forEach((_p, i) => { const s = o.mind!.sign[i]; for (const [x] of wallMeans(o, i)) expect((wallLooks(o, x === 'none' ? undefined : x) as Record<string, number>)[s] > 0 || ['none', 'man', 'guard', 'storm', 'shoot', 'sally', 'fire'].includes(x), `${s} ${x}`).toBe(true); }));
    seas(30, (v) => v.foe.forEach((_b, i) => { const s = v.mind!.sign[i]; for (const [x] of seaMeans(v, i)) expect([x, ...(x === 'stand' ? ['ram', 'board', 'fire'] as const : ['stand'] as const)].some((y) => (seaLooks(y) as Record<string, number>)[s] > 0), `${s} ${x}`).toBe(true); }));
  });
  it('it does not know his plan: another plan behind the same sign, and the line is the same; nor how much of a liar he is', () => {
    fields(40, (a) => { const was = a.foe.map((_b, i) => meansField(a, i)), plan = a.plan, lie = a.mind!.lie; a.plan = plan.map(() => ({ act: 'charge' })); a.mind!.lie = 0.4; expect(a.foe.map((_b, i) => meansField(a, i))).toEqual(was); a.plan = plan; a.mind!.lie = lie; });
    walls(20, (o) => { const was = o.posts.map((_p, i) => meansWall(o, i)), plan = o.plan; o.plan = []; expect(o.posts.map((_p, i) => meansWall(o, i))).toEqual(was); o.plan = plan; });
    seas(20, (v) => { const was = v.foe.map((_b, i) => meansSea(v, i)), plan = v.plan; v.plan = []; expect(v.foe.map((_b, i) => meansSea(v, i))).toEqual(was); v.plan = plan; });
  });
  it('three things in one breath, and the third goes where there is no room for it', () => {
    expect(sayMeans('gaps', [['a', 0.6], ['b', 0.3], ['c', 0.1]], { a: 'shoot', b: 'draw you on', c: 'wait' })).toBe('Gaps: mostly they shoot, now and then draw you on or wait.');
    expect(sayMeans('gaps', [['a', 0.5], ['b', 0.5]], { a: 'shoot', b: 'draw you on' })).toBe('Gaps: they shoot or draw you on.');
    expect(sayMeans('gaps', [['a', 1]], { a: 'shoot' })).toBe('');
  });
});

describe('one source for the words of an order', () => {
  it('the button and the help say the same, and each has its reason', () => {
    const a = newAcies({ rng: 3 } as GameState, { p: 0.5, style: 'punic', ground: 'plain' });
    for (const o of ordersFor(a, 2)) { const b = orderField(o); if (b) expect(b[0]).toBe(goodFor('field', o.act)); }
    for (const k of ['field', 'siege', 'sea'] as const) for (const act of Object.keys(GOOD[k])) { expect(reasonOf(k, act), `${k} ${act}`).toBeTruthy(); expect(words(GOOD[k][act])).toBeLessThanOrEqual(7); }
    expect(GOOD.field.hold).not.toMatch(/charge/); expect(GOOD.field.give).toMatch(/charge/);
  });
});

describe('every order has its place', () => {
  const steady = <T extends { act: string; lane?: number; to?: number }>(seen: Map<object, Map<string, number>>, x: object, l: (T | undefined)[]) => { const m = seen.get(x) ?? new Map<string, number>(); seen.set(x, m); l.forEach((o, i) => { if (!o) return; const k = slotOf(o); if (m.has(k)) expect(m.get(k), k).toBe(i); else m.set(k, i); }); return l.length; };
  it('the same order stands on the same spot in every turn and for every part of the line, and the number of places never changes', () => {
    const seen = new Map<object, Map<string, number>>(), long = new Map<object, number>(), size = (x: object, n: number) => { if (long.has(x)) expect(n).toBe(long.get(x)); else long.set(x, n); };
    fields(60, (a) => a.mine.forEach((_b, i) => { const can = ordersFor(a, i), l = inPlace(fieldSlots(a, false, true), can); expect(l.filter(Boolean)).toHaveLength(can.length); size(a, steady(seen, a, l)); }));
    walls(30, (o) => o.posts.forEach((_p, i) => { const can = movesFor(o, i), l = inPlace(wallSlots(o, false, true), can); expect(l.filter(Boolean)).toHaveLength(can.length); size(o, steady(seen, o, l)); }));
    seas(30, (v) => v.mine.forEach((_b, i) => { const can = signalsFor(v, i), l = inPlace(seaSlots(v, false, true), can); expect(l.filter(Boolean)).toHaveLength(can.length); size(v, steady(seen, v, l)); }));
  });
});

describe('why it was won, and why it was lost', () => {
  const ACTS = ['press', 'hold', 'give', 'wheel'];
  const played = (seed: number, see: (f: Teller, a: Acies, before: Acies, o: Order[]) => void): { f: Teller; a: Acies } => {
    const s = { rng: seed * 7919 + 1 } as GameState, a = newAcies(s, { p: 0.35 + (seed % 4) / 10, style: STYLES[seed % 8], ground: 'plain', beasts: seed % 8 === 0, horse: seed % 3 }), f: Teller = {}; let r = seed;
    while (!a.over) { const all = a.mine.flatMap((_b, i) => ordersFor(a, i)).filter((o) => ACTS.includes(o.act)), o = [0, 1].map((k) => all[(r = (r * 1103515245 + 12345 + k) % 2147483648) % all.length]).filter((x, i, l) => x && l.findIndex((y) => y.lane === x.lane) === i), was = JSON.parse(JSON.stringify(a)) as Acies; playField(f, s, a, o, () => tide(a)); see(f, a, was, o); }
    return { f, a };
  };
  it('the line of a turn is about what was ordered in it, or what came where nothing was', () => {
    let n = 0; const his: [RegExp, string[]][] = [[/(into|before|broke their|against a|threw their) charge/, ['charge']], [/volleys/, ['shoot']], [/stood ready|only waiting|men who waited/, ['stand']], [/elephants/, ['beasts']], [/false flight|as they drew back/, ['feign']]], my: [RegExp, string][] = [[/^your .*?(pressed|ran after|ran in)/, 'press'], [/ held, | stood still/, 'hold'], [/gave ground|run out$/, 'give'], [/turned aside|struck them/, 'wheel']];
    for (let k = 1; k < 120; k++) played(k, (f, _a, was, o) => { const x = f.told!.at(-1)!; for (const t of [...(x.well ?? []), ...(x.ill ?? [])]) { const [, side, horse] = t.match(/^your (left|right|middle)( horse)?/) ?? []; if (!side) continue; const i = side === 'middle' ? 2 : side === 'left' ? horse ? 0 : 1 : horse ? 4 : 3, did = o.find((q) => q.lane === i)?.act; if (was.mine.length !== 5) continue; n++; for (const [re, l] of his) if (re.test(t)) expect(l, t).toContain(was.plan[i].act); for (const [re, act] of my) if (re.test(t)) expect(did, t).toBe(act); if (/had no order|^your \S+ (horse )?stood, /.test(t)) expect(did, t).toBeUndefined(); } });
    expect(n).toBeGreaterThan(300);
  });
  it('one line, true and particular, of twelve words at the most; and two battles running are not told by the same thing', () => {
    let last: string | undefined, same = 0, turns = 0, all = 0; const seen = new Set<string>();
    for (let k = 1; k < 160; k++) { const { f, a } = played(k, () => undefined), won = a.over === 'won', t = taleOf(f, won, 0.5, undefined, last)!; all++; expect(t).toBeTruthy(); expect(words(t), t).toBeLessThanOrEqual(12); expect(t).toMatch(/^[A-Z].*\.$/); seen.add(t); const it = aboutOf(t); if (it && it === last) same++; last = it ?? last; const m = t.match(/^Turn (\d+)/); if (m) { turns++; const x = f.told!.find((q) => q.t === Number(m[1]))!; expect(won ? x.b - x.a : x.a - x.b).toBeGreaterThan(3); } }
    expect(turns / all).toBeGreaterThan(0.6); expect(seen.size).toBeGreaterThan(50); expect(same).toBe(0);
  });
  it('and what is said of a whole battle is not said of the next one too: then it is a thing that was done, or nothing', () => {
    let whole = 0, told = 0; for (let k = 1; k < 60; k++) { const { f, a } = played(k, () => undefined), won = a.over === 'won'; for (const x of f.told!) x.a = x.b = 96; /* a day that was never in doubt */ const one = taleOf(f, won, won ? 0.95 : 0.2)!; if (/^(Turn|You left)/.test(one)) continue; whole++; const two = taleOf(f, won, won ? 0.95 : 0.2, undefined, aboutOf(one)); expect(two).not.toBe(one); if (two) { told++; expect(words(two), two).toBeLessThanOrEqual(12); const x = f.told!.find((q) => two.startsWith(`Turn ${q.t}: `))!; expect([...(x.well ?? []), ...(x.ill ?? [])].map((q) => `Turn ${x.t}: ${q}.`)).toContain(two); } }
    expect(whole).toBeGreaterThan(50); expect(told / whole).toBeGreaterThan(0.8);
  });
  it('when a turn moves the chance by five or more, up or down (R765), its line begins with the cause; not when it does not, and not the same twice running', () => {
    let big = 0, up = 0, was: string | undefined;
    for (let k = 1; k < 120; k++) { was = undefined; played(k, (f, a) => { const x = f.told!.at(-1)!, line = causeLine(f, a.last!.says); if (isGreat(line)) { expect(line).toBe(x.said); expect(x.b).toBeGreaterThanOrEqual(x.a); expect(a.over).toBeFalsy(); expect(f.told!.filter((q) => q.said === x.said)).toHaveLength(1); was = undefined; return; } /* a great moment is called out whatever it moved, and once (R788) */ if (Math.abs(x.a - x.b) < MOVED || a.over) { expect(line).toBeUndefined(); was = undefined; return; } if (!line) return; big++; if (x.b > x.a) up++; expect(((x.b > x.a ? x.well : x.ill) ?? []).some((q) => x.said!.toLowerCase().startsWith(q.toLowerCase())) || x.said === x.ran).toBe(true); expect(line.startsWith(x.said!)).toBe(true); expect(x.said).not.toBe(was); was = x.said; if (x.ran) { const f0 = a.mine.findIndex((b) => !b.up); expect(f0).toBeGreaterThanOrEqual(0); } }); }
    expect(big).toBeGreaterThan(8); expect(up).toBeGreaterThan(1); /* few turns gain so much on this scale; how many are explained is counted in tests/r765.test.ts */
  });
  it('at a wall and at sea too no great fall of the chance goes without its cause, in twelve words (R752)', () => {
    let big = 0; const one = (f: Teller, over: unknown, says: readonly string[]): void => { const x = f.told!.at(-1)!; if (over || x.a - x.b < BIG) return; big++; expect(x.said, JSON.stringify(x)).toBeTruthy(); expect(words(x.said!), x.said).toBeLessThanOrEqual(12); expect(causeLine(f, says)!.startsWith(x.said!)).toBe(true); };
    for (let k = 1; k < 90; k++) {
      const s = { rng: k * 7919 + 1 } as GameState, o = newObsidio(s, { p: 0.5, side: k % 2 ? 'out' : 'in', way: k % 2 ? 'bold' : 'romans' }), f: Teller = {}; while (!o.over) { playWall(f, s, o, k % 3 ? plainMoves(o) : [], () => wallTide(o)); one(f, o.over, o.last!.says); }
      const v = newNavalia(s, { p: 0.5, way: 'raiders' }), g: Teller = {}; while (!v.over) { playSea(g, s, v, k % 3 ? plainSignals(v) : [], () => seaTide(v)); one(g, v.over, v.last!.says); }
    }
    expect(big).toBeGreaterThan(20);
  });
  it('and whoever comes back out of the front rank is told what came of it, until the next turn (R752)', () => {
    const f: Teller = { told: [{ t: 1, a: 50, b: 50 }], back: { n: 1, line: backLine(8, -4) } }; expect(causeLine(f, [])).toBe('You hurt them there, but your own men lost heart.'); f.told!.push({ t: 2, a: 50, b: 50 }); expect(causeLine(f, [])).toBeUndefined();
    for (const [x, y] of [[1, 1], [1, -1], [0, 1], [0, -1]]) expect(words(backLine(x, y))).toBeLessThanOrEqual(12);
  });
  it('a day left to the staff is told as that, with the number that stood there', () => {
    const f: Teller = { told: [{ t: 1, a: 50, b: 64, well: ['your middle held, and wore them out'] }] };
    expect(taleOf(f, false, 0.5, 0.64)).toBe('You left it to the staff at 64%, and it went wrong.'); expect(taleOf(f, true, 0.5, 0.64)).toBe('Turn 1 won it: your middle held, and wore them out.'); expect(taleOf({}, true, 0.5, 0.5)).toBeUndefined(); expect(taleOf(f, true, 0.5, 0.64, undefined, true)).toBe('Round 1 won it: your middle held, and wore them out.'); expect(aboutOf('Round 3 won it: they ran.')).toBe('they ran');
  });
  it('he is a liar only when he was caught: where the sign of a turn is one that the thing done never shows', () => {
    let lies = 0; for (let k = 1; k < 80; k++) played(k, (f, _a, was) => { const caught = fieldLied(was); if (caught) lies++; if (!f.lied) expect(caught).toBe(false); });
    expect(lies).toBeGreaterThan(5); fields(60, (a) => { if (a.turn > 1) expect(fieldLied(a)).toBe(false); }, 0);
    const c = newConquest('hannibal', 0, 'even', 5); expect(c.liars).toBeUndefined();
  });
  it('the siege and the sea are told by what was done there', () => {
    for (let k = 1; k < 30; k++) {
      const s = { rng: k * 7919 + 1 } as GameState, o = newObsidio(s, { p: 0.5, side: k % 2 ? 'out' : 'in', way: k % 2 ? 'bold' : 'romans' }), f: Teller = {}; while (!o.over) playWall(f, s, o, plainMoves(o), () => wallTide(o)); const t = taleOf(f, o.over === 'won', 0.5)!; expect(words(t), t).toBeLessThanOrEqual(12);
      const z = { rng: k * 7919 + 1 } as GameState, v = newNavalia(z, { p: 0.5, way: 'raiders' }), g: Teller = {}; while (!v.over) playSea(g, z, v, plainSignals(v), () => seaTide(v)); const u = taleOf(g, v.over === 'won', 0.5)!; expect(words(u), u).toBeLessThanOrEqual(12);
    }
  });
});

const DESIGNS: Design[] = ['line', 'envelop', 'oblique', 'wedge', 'feign', 'ditch', 'rush', 'harass'];
const cNames = (a: Acies): string[] => a.mine.map((_b, i) => laneName(a, i));
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
/** a battle of a war, opened: at a place, by the first army */
const fight = (war: string, me: 0 | 1, seed: number, x: { at: string; kind: 'field' | 'siege' | 'sea'; attack?: boolean; p?: number; garr?: number }, level: 'easy' | 'even' = 'even'): Conquest => {
  const c = newConquest(war as never, me, level, seed), a = armiesOf(c, me)[0], he = armiesOf(c, me ? 0 : 1)[0]; a.at = x.at;
  c.fight = { at: x.at, kind: x.kind, attack: x.attack ?? true, mine: a.id, ...(x.kind === 'siege' ? { garr: x.garr ?? 2 } : { foe: he.id }), p: x.p ?? 0.6, used: [], hisUsed: [] } as never; openFight(c); return c;
};
describe('the first battle of the first war', () => {
  it('three orders, and the reserve and the wheel only where there is something to do with them', () => {
    const c = fight('scipio', 0, 7, { at: 'edeta', kind: 'field' }), a = c.fight!.a!; expect(firstDay(c)).toBe(true); expect(a.mine.map((_b, i) => fewOrders(a, i).map((o) => o.act)).flat().filter((x) => !['hold', 'press', 'give'].includes(x))).toEqual([]);
    const b = copy(a); b.mine[2].nerve = WAVERS - 1; expect(fewOrders(b, 2).some((o) => o.act === 'reserve')).toBe(true); expect(fewOrders(b, 1).some((o) => o.act === 'reserve')).toBe(false);
    b.foe[1].up = false; expect(fewOrders(b, 1).some((o) => o.act === 'wheel')).toBe(true); expect(fewOrders(b, 3).some((o) => o.act === 'wheel')).toBe(false);
    for (const o of wiseFew(b)) expect(fewOrders(b, o.lane).some((x) => x.act === o.act)).toBe(true);
    c.tally.lost = 1; expect(firstDay(c)).toBe(false); expect(firstDay(newConquest('hannibal', 0, 'even', 5))).toBe(false);
  });
  it('the hand there tells of no order that has no button, says which men it means, and in no more than twelve words', () => {
    let n = 0; for (let k = 1; k < 9; k++) { const c = fight('scipio', 0, k * 13, { at: 'edeta', kind: 'field' }), a = c.fight!.a!; while (!a.over) { for (const l of fieldLessons(a, false, true)) for (const s of l.road) { n++; expect(words(s.line), s.line).toBeLessThanOrEqual(12); expect(s.line).not.toMatch(/^(Now )?choose the (left|right|middle)$/i); if ('verb' in s.at) expect(s.at.verb).toMatch(/^(Hold|Press|Give ground|Send the reserve|Fill the hole|Ride round|Wheel (left|right))$/); } takeTurn(dice(c), a, wiseFew(a)); } }
    expect(n).toBeGreaterThan(40);
  });
});
describe('the hand', () => {
  const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
  it('lies over no order, sign, name or number while there is any room at all, and nor does its line', () => {
    let r = 7; const rnd = (n: number) => { r = (r * 1103515245 + 12345) % 2147483648; return r % n; };
    for (const view of [{ w: 390, h: 844 }, { w: 1366, h: 768 }]) for (let k = 0; k < 40; k++) {
      const strict = Array.from({ length: 12 }, () => box(rnd(view.w - 100), rnd(view.h - 40), 60 + rnd(60), 20 + rnd(20))), to = strict[0], l = lay(to, [{ w: 240, h: 66 }, { w: 180, h: 84 }, { w: 130, h: 110 }], { strict, weak: [] }, view);
      const size = [{ w: 240, h: 66 }, { w: 180, h: 84 }, { w: 130, h: 110 }].find((x) => x.w === l.say.w)!, say = box(l.say.x, l.say.y, size.w, size.h); if (l.over > 0) continue;
      for (const b of strict) expect(shared(b, say)).toBe(0);
      if (l.size) { const h = handBox(l.tip.x, l.tip.y, l.way, l.size); for (const b of strict) expect(shared(b, h)).toBeLessThanOrEqual(2); }
    }
  });
  it('does not send the only army away from a town whose fall loses the war', () => {
    const c = newConquest('scipio', 0, 'even', 5), a = armiesOf(c, 0)[0], him = armiesOf(c, 1)[0]; c.turn = 8; c.tally.won = 1; a.at = 'tarraco'; him.at = 'dertosa'; for (const k of Object.keys(c.towns)) c.towns[k] = { ...c.towns[k], owner: k === 'tarraco' ? 0 : 1, garr: 0 };
    const l = mapLessons(c, a), s = l.find((x) => x.id === 'stay'); expect(s?.road[0].line).toBe('Barca can reach Tarraco. Stay: with it the war is lost');
    expect(l.filter((x) => ['march', 'take', 'goal', 'tribe'].includes(x.id))).toEqual([]);
    him.at = 'castulo'; expect(mapLessons(c, a).some((x) => x.id === 'stay')).toBe(false);
  });
  it('never names a chance of its own: the number is where the odds are', () => {
    const l: Lesson[] = []; for (let k = 1; k < 6; k++) { const c = fight('scipio', 0, k * 17, { at: 'castulo', kind: 'siege' }), o = c.fight!.x as Obsidio; while (!o.over) { l.push(...siegeLessons(o, k % 2 === 0), ...fightHelp(c, c.fight!, true)); wallTurn(dice(c), o, carefulMoves(o)); } }
    expect(l.length).toBeGreaterThan(20); for (const x of l) for (const s of x.road) { expect(s.line).not.toMatch(/%/); expect(words(s.line), s.line).toBeLessThanOrEqual(12); }
  });
});
describe('what wins the war', () => {
  it('is said whole: how many places, which one by name, and from what turn on', () => {
    for (const w of WARS) { const t = goalOf(newConquest(w.id, 0, 'even', 3)); expect(t, w.id).toMatch(/turn \d+/); expect(t).not.toMatch(/in three|his seat/); }
    const c = newConquest('scipio', 0, 'even', 3); expect(goalOf(c)).toMatch(/^Hold \d of the \d places, with New Carthage, on turn 7 or later\.$/); expect(almost(c)).toBeUndefined();
    for (const k of Object.keys(c.towns)) c.towns[k].owner = 0; expect(masters(c, 0)).toBe(true); expect(almost(c)).toBe('You have it. Hold it until turn 7'); c.turn = 7; expect(almost(c)).toBeUndefined();
  });
});
describe('no turn goes by for nothing', () => {
  it('a town in the first war, which is always on Easy, has old walls: not one was open after two turns before, now a good part of them are, and it is not sat before for long', () => {
    let open = 0, turns = 0, won = 0; const N = 48; for (let k = 0; k < N; k++) { const c = fight('scipio', 0, k * 31 + 7, { at: k % 2 ? 'castulo' : 'carthago_nova', kind: 'siege', p: k % 4 < 2 ? 0.75 : 0.9, garr: 1 + (k % 3 ? 1 : 0) }, 'easy'), o = c.fight!.x as Obsidio; let ripe = false; while (!o.over) { if (o.turn <= 3 && (o.food <= 0 || o.posts.some((p) => p.wall <= BREACH))) ripe = true; turns += 1 / N; wallTurn(dice(c), o, carefulMoves(o)); } if (ripe) open++; if (o.over === 'won') won++; }
    expect(open / N).toBeGreaterThan(0.3); expect(turns).toBeLessThan(3.8); expect(won / N).toBeGreaterThan(0.85);
  });
  it('one press waits on, and stops as soon as something has happened, and says what', () => {
    let n = 0; const why = new Set<string>(); for (let k = 0; k < 60; k++) { const s = { rng: k * 7919 + 1 } as GameState, o = newObsidio(s, { p: 0.6, side: 'out', way: 'bold', food: 3 }); if (!canAbide(o)) continue; const t = o.turn, x = abide(o, (m) => wallTurn(s, o, m)); n++; why.add(x.why); expect(x.n).toBe(o.over ? o.turn - t + (o.turn === t + x.n ? 0 : 1) : o.turn - t); if (!o.over) expect(x.why).toBeTruthy(); expect(words(abideSays(x)), abideSays(x)).toBeLessThanOrEqual(16); }
    expect(n).toBeGreaterThan(20); expect(why.size).toBeGreaterThan(2);
  });
  it('a wall that falls open on the last day is worth one more, where it was asked for, and only once', () => {
    let more = 0; for (let k = 0; k < 400 && more < 3; k++) { const s = { rng: k * 7919 + 1 } as GameState, make = (grace: boolean): Obsidio => { const o = newObsidio({ ...s }, { p: 0.5, side: 'out', way: 'bold', food: 12 }); if (grace) o.grace = true; o.turn = o.of; o.posts[1].wall = BREACH + 4; o.posts[1].work = { kind: 'ram', done: 9, hp: 100 } as never; return o; };
      const a = make(true), b = make(false), of = a.of; wallTurn({ ...s }, a, [{ at: 1, act: 'shoot' }]); wallTurn({ ...s }, b, [{ at: 1, act: 'shoot' }]); if (a.posts[1].wall > BREACH || a.over === 'won') continue; if (a.over) continue; more++; expect(b.over).toBeTruthy(); expect(a.of).toBe(of + 1); expect(a.grace).toBeUndefined(); }
    expect(more).toBeGreaterThan(0);
  });
});
describe('what is said and what is drawn agree', () => {
  it('a gate is a gate, a breach a breach, and a deck a deck', () => {
    const at = (post: number, wall: number) => { const c = fight('scipio', 0, 11, { at: 'castulo', kind: 'siege' }), o = c.fight!.x as Obsidio; o.posts[post].wall = wall; o.posts[post].men = 40; o.posts[post].work = { kind: 'tower', done: 9, hp: 100 } as never; return join(c, c.fight!, post)?.war?.open; };
    expect(at(1, 10)).toBe('gate'); expect(at(0, 10)).toBe('breach'); expect(at(0, 90)).toBeUndefined();
    const c = fight('scipio', 0, 11, { at: 'castulo', kind: 'siege' }), o = c.fight!.x as Obsidio; o.posts[1].wall = 10; o.posts[1].men = 40; const r = join(c, c.fight!, 1)!; r.gap = true; r.sword = 5; r.foes[1].hp = 0; let said = ''; for (let k = 0; k < 30 && !said; k++) { const q = copy(r); deed({ rng: k * 7919 + 1 } as never, q, 'gap'); said = q.says.find((x) => /through the gate/.test(x)) ?? ''; expect(q.says.join()).not.toMatch(/on the wall/); } expect(said).toBe('You are through the gate, and inside');
  });
  it('who stands at the end of the line is called by what he is, and a broken left says whose it was, whatever the enemy has in mind today', () => {
    const said = new Set<string>(), foot = new Set<string>(); let n = 0;
    for (const d of DESIGNS) for (const horse of [true, false]) {
      const c = newConquest('gaul', 0, 'even', 5), a = armiesOf(c, 0)[0], b = armiesOf(c, 1)[0]; a.units = [...(horse ? 'ffffhh' : 'ffffff')].map((x) => ({ k: x === 'h' ? 'horse' : 'foot', men: 95, vet: 0, name: 'x' })) as never; a.at = Object.keys(c.towns)[0];
      const f = (c.fight = { at: a.at, kind: 'field', attack: true, mine: a.id, foe: b.id, p: 0.6, used: [], hisUsed: [] } as never as NonNullable<Conquest['fight']>); weigh(c, f); f.line = { ...f.line!, at: horse ? [1, 2, 3, 2, 0, 4] : [0, 1, 2, 3, 4, 2] }; f.his = drawFor(c, f, d); openFight(c); const x = f.a!; n++;
      (horse ? said : foot).add(cNames(x).join()); if (horse) continue;
      x.mine[1].nerve = 1; x.mine[1].str = 20; x.foe[1].str = 110; x.plan[1] = { act: 'charge' }; takeTurn(dice(c), x, []); expect(x.last!.says.join(), d).toMatch(/Your left (has|have) broken/); expect(x.last!.says.join(), d).not.toMatch(/The left ha/);
    }
    expect(n).toBeGreaterThan(12); expect([...foot]).toEqual(['the far left,the left,the middle,the right,the far right']); expect([...said]).toEqual(['the horse on the left,the left,the middle,the right,the horse on the right']);
  });
  it('the words under the field go with the chance that is told beside them', () => {
    expect([0.04, 0.4, 0.5, 0.6, 0.81].map(byOdds)).toEqual(['They have the better of it.', 'They are a little ahead.', 'It is even.', 'You are a little ahead.', 'You have the better of it.']);
  });
  it('the staff never send men where the sign says a charge, but into worn men who only come on: whoever does as they say wins what he was told', () => {
    let n = 0; fields(300, (a) => { const x = fieldStaff(a); if (x.o?.act !== 'press') return; n++; const m = fieldMeans(a, x.o.lane), said = meansField(a, x.o.lane).split(', now and then ')[0]; expect(m[0]?.[0], said).not.toBe('charge'); expect(said).not.toMatch(/charge/); expect(x.say).toMatch(/\bworn\b/i /* said in three ways since R779, and the reason is in each */); }); expect(n).toBeGreaterThan(20); expect(goodFor('field', 'press')).toBe('beats men who wait or shoot'); // r733 plays it out
  });
  it('nor does the hand, in the battles where only the sign is seen', () => {
    let press = 0; fields(200, (a) => { for (const late of [false, true]) for (const l of readLessons(a, undefined, false, late)) if (l.id === 'counsel') l.road.forEach((s, i) => { if (!('verb' in s.at) || s.at.verb !== 'Press') return; press++; const at = l.road[i - 1].at, lane = 'lane' in at ? at.lane : -1; expect(/^Tired men/.test(s.line), `${s.line} (${howField(a, lane)})`).toBe(/shaken|spent|tired/.test(howField(a, lane))); expect(['press', 'charge', 'flank'].reduce((k, x) => k + (fieldMeans(a, lane).find(([y]) => y === x)?.[1] ?? 0), 0), meansField(a, lane)).toBeLessThan(0.5); }); }); expect(press).toBeGreaterThan(20);
  });
  it('nor up a wall that the sign says is manned; and what cannot be is not named', () => {
    let storms = 0, hammers = 0; for (let k = 0; k < 40; k++) { const c = fight('scipio', 0, k * 31 + 7, { at: k % 2 ? 'castulo' : 'carthago_nova', kind: 'siege', p: 0.8 }, 'easy'), o = c.fight!.x as Obsidio; while (!o.over) { const l = carefulMoves(o); for (const m of l) if (m.act === 'storm') { storms++; expect(wallMeans(o, m.at).find(([x]) => x === 'man')?.[1] ?? 0, meansWall(o, m.at)).toBeLessThan(0.5); } o.posts.forEach((p, i) => { if (p.work?.kind === 'mine') return; if (o.mind!.sign[i] === 'hammers') hammers++; expect(meansWall(o, i)).not.toMatch(/your mine/); }); wallTurn(dice(c), o, l); } }
    expect(storms).toBeGreaterThan(20); expect(hammers).toBeGreaterThan(3);
  });
  it('in the rank the hand points at the deed that it speaks of, by its name, wherever its button stands', () => {
    let n = 0; for (let k = 0; k < 40; k++) { const c = fight(['scipio', 'gaul', 'hannibal'][k % 3], 0, k * 19 + 3, { at: ['edeta', 'gergovia', 'placentia'][k % 3], kind: 'field' }), o = join(c, c.fight!, 2); if (!o) continue; for (const l of [...rankLessons(o), ...rankFacts(o)]) for (const s of l.road) { if (!('deed' in s.at)) continue; n++; expect(deeds(o) as string[]).toContain(s.at.deed); if (/shield/i.test(s.line)) expect(s.at.deed, s.line).toBe('shield'); if (/dropped his guard/.test(s.line)) expect(s.at.deed).toMatch(/^foe/); expect(words(s.line), s.line).toBeLessThanOrEqual(12); } }
    expect(n).toBeGreaterThan(20);
  });
  it('while he fights in the rank his officers give an order in all but a few turns, and say so once', () => {
    let turns = 0, given = 0; for (let k = 0; k < 40; k++) { const c = fight(['scipio', 'gaul', 'hannibal'][k % 3], 0, k * 19 + 3, { at: ['edeta', 'gergovia', 'placentia'][k % 3], kind: 'field' }), f = c.fight!, o = join(c, f, 2); if (!o) continue; let told = 0; for (let t = 0; t < 40 && f.o && !f.o.over && !f.a!.over; t++) { const was = copy(f.a!); deed(dice(c), f.o, 'shield'); f.o.hurt = 0; if (amid(c, f)) { turns++; const l = f.a!; if ([0, 1, 3, 4].some((i) => l.mine[i].tired !== was.mine[i].tired || l.reserve !== was.reserve || l.volleys !== was.volleys)) given++; told += f.o!.says.filter((x) => /Your officers/.test(x)).length; } } expect(told).toBeLessThanOrEqual(1); }
    expect(turns).toBeGreaterThan(30); expect(given / turns).toBeGreaterThan(0.85);
  });
});
describe('small words', () => {
  it('under a squad one short name; on the scales no two names in one place; the last that was said, as far as there is room', () => {
    const l = [{ name: 'The victors of Lilybaeum and Drepana', vet: 2 }, { name: 'Legionaries', vet: 2 }, { name: 'Legionaries', vet: 0 }]; expect(shortly(l)).toEqual([['2 Legionaries', true]]); expect(shortly([{ name: 'The old guard', vet: 2 }, ...l])).toEqual([['The old guard', true]]); expect(shortly([l[0]])).toEqual([['Veterans', true]]);
    const at = [{ x: 60, w: 80 }, { x: 110, w: 80 }, { x: 160, w: 40 }], rows = labelRows(at); at.forEach((a, i) => at.forEach((b, j) => { if (i < j && rows[i] === rows[j]) expect(Math.abs(a.x - b.x)).toBeGreaterThanOrEqual((a.w + b.w) / 2); })); expect(Math.max(...rows)).toBeLessThan(3);
    expect(lastOf(['One', 'Two', 'Three'], 12)).toBe('Two. Three.'); expect(lastOf(['A long thing that was said'], 5)).toBe('A long thing that was said.');
  });
});
