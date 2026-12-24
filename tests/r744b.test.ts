// R744, the second half: a newcomer knows what he sees. What a sign can be, and never what it is.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { newAcies, ordersFor, takeTurn, tide, type Acies, type FoeAct, type Order, type Style } from '../src/engine/acies';
import { plainMoves, plainOrders, plainSignals } from '../src/engine/conquest/augur';
import { looks as fieldLooks, near as fieldNear } from '../src/engine/mens';
import { looks as seaLooks } from '../src/engine/mensMaris';
import { looks as wallLooks } from '../src/engine/mensMuri';
import { newNavalia, tide as seaTide, signalsFor, takeTurn as seaTurn, type Navalia, type Way as SeaWay } from '../src/engine/navalia';
import { tide as wallTide, movesFor, newObsidio, takeTurn as wallTurn, type Obsidio, type Way } from '../src/engine/obsidio';
import { newConquest } from '../src/engine/conquest/rules';
import { aboutOf, causeLine, playField, playSea, playWall, taleOf, type Teller } from '../src/engine/conquest/tale';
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
    expect([...seen].sort()).toEqual(['a crowd', 'at ease', 'baskets of earth', 'closing up', 'column', 'engines wound', 'gaps', 'hammering', 'knee to knee', 'ladders ready', 'lying still', 'men on deck', 'men on the watch', 'noise at the small door', 'oars out', 'quiet', 'smoke', 'standing', 'stirring', 'swinging', 'timber coming up', 'torches lit']);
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
    let n = 0; const his: [RegExp, string[]][] = [[/(into|before|broke their|against a|threw their) charge/, ['charge']], [/volleys/, ['shoot']], [/stood ready|only waited/, ['stand']], [/elephants/, ['beasts']], [/false flight|as they drew back/, ['feign']]], my: [RegExp, string][] = [[/^your .*?(pressed|ran after|ran in)/, 'press'], [/ held, | stood still/, 'hold'], [/gave ground|run out$/, 'give'], [/turned aside|struck them/, 'wheel']];
    for (let k = 1; k < 120; k++) played(k, (f, _a, was, o) => { const x = f.told!.at(-1)!; for (const t of [...(x.well ?? []), ...(x.ill ?? [])]) { const [, side, horse] = t.match(/^your (left|right|middle)( horse)?/) ?? []; if (!side) continue; const i = side === 'middle' ? 2 : side === 'left' ? horse ? 0 : 1 : horse ? 4 : 3, did = o.find((q) => q.lane === i)?.act; if (was.mine.length !== 5) continue; n++; for (const [re, l] of his) if (re.test(t)) expect(l, t).toContain(was.plan[i].act); for (const [re, act] of my) if (re.test(t)) expect(did, t).toBe(act); if (/had no order|^your \S+ (horse )?stood, /.test(t)) expect(did, t).toBeUndefined(); } });
    expect(n).toBeGreaterThan(300);
  });
  it('one line, true and particular, of twelve words at the most; and two battles running are not told by the same thing', () => {
    let last: string | undefined, same = 0, turns = 0, all = 0; const seen = new Set<string>();
    for (let k = 1; k < 160; k++) { const { f, a } = played(k, () => undefined), won = a.over === 'won', t = taleOf(f, won, 0.5, undefined, last)!; all++; expect(t).toBeTruthy(); expect(words(t), t).toBeLessThanOrEqual(12); expect(t).toMatch(/^[A-Z].*\.$/); seen.add(t); const it = aboutOf(t); if (it && it === last) same++; last = it ?? last; const m = t.match(/^Turn (\d+)/); if (m) { turns++; const x = f.told!.find((q) => q.t === Number(m[1]))!; expect(won ? x.b - x.a : x.a - x.b).toBeGreaterThan(3); } }
    expect(turns / all).toBeGreaterThan(0.6); expect(seen.size).toBeGreaterThan(50); expect(same).toBe(0);
  });
  it('when a turn costs fifteen or more, its line begins with the cause; not when it does not, and not the same twice running', () => {
    let big = 0, was: string | undefined;
    for (let k = 1; k < 120; k++) { was = undefined; played(k, (f, a) => { const x = f.told!.at(-1)!, line = causeLine(f, a.last!.says); if (x.a - x.b < 15 || a.over) { expect(line).toBeUndefined(); was = undefined; return; } if (!line) return; big++; expect(line.startsWith(x.said!)).toBe(true); expect(x.said).not.toBe(was); was = x.said; if (x.ran) { const f0 = a.mine.findIndex((b) => !b.up); expect(f0).toBeGreaterThanOrEqual(0); } }); }
    expect(big).toBeGreaterThan(8);
  });
  it('a day left to the staff is told as that, with the number that stood there', () => {
    const f: Teller = { told: [{ t: 1, a: 50, b: 64, well: ['your middle held, and wore them out'] }] };
    expect(taleOf(f, false, 0.5, 0.64)).toBe('You left it to the staff at 64%, and it went wrong.'); expect(taleOf(f, true, 0.5, 0.64)).toBe('Turn 1 won it: your middle held, and wore them out.'); expect(taleOf({}, true, 0.5, 0.5)).toBeUndefined();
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
