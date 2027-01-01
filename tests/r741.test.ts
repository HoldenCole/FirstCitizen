// R741: a war of one's own making, with its code, and a war for two on one screen or by letter. A code gives the same war to
// whoever has it and nothing else to anybody; what is made stands in its year; a war for two hides from each what is the other's;
// and a man who plays alone finds every field, wall and sea as he knew them.
import { describe, expect, it } from 'vitest';
import { WARS, warOf } from '../src/data/conquest';
import { outOfYear } from '../src/data/datedThings';
import { newAcies, rashOrders, takeTurn as fieldTurn, wiseOrders, type Order } from '../src/engine/acies';
import { answerWell } from '../src/engine/conquest/ask';
import { openWar } from '../src/engine/conquest/begin';
import { chance, clashTwo, drawn, endDuel, eyes, fightFor, forTwo, gaveWay, hand, isDuel, kindOver, meetUp, offers, sound as orders, stepOf, under, yieldWar } from '../src/engine/conquest/duo';
import { mirror } from '../src/engine/conquest/duoField';
import { beginMade, change, codeOf, dealOne, factumOf, idOf, isReal, pairsOf, readCode, sound, titleOf, WINS, type Factum } from '../src/engine/conquest/factum';
import { FAIR } from '../src/engine/conquest/factumFair';
import { LANDS, landsOf, MADE_AGES } from '../src/engine/conquest/factumMaps';
import { act, handOver, hisStep, spendWell } from '../src/engine/conquest/foe';
import '../src/engine/conquest/modules';
import { asSeen } from '../src/engine/conquest/read';
import { canYield, playStrat, settleFight, yieldGround } from '../src/engine/conquest/rules';
import { pack, unpack } from '../src/engine/conquest/save';
import { sees } from '../src/engine/conquest/sight';
import { armiesOf, other, type Conquest, type Who } from '../src/engine/conquest/state';
import { GAVE_UP } from '../src/engine/mens';
import { SNAP } from '../src/engine/navalia';
import { newNavalia, rashSignals, takeTurn as seaTurn, wiseSignals } from '../src/engine/navalia';
import { newObsidio, rashMoves, takeTurn as wallTurn, wiseMoves } from '../src/engine/obsidio';
import type { GameState } from '../src/engine/types';

const base: Factum = { age: 1, land: 0, pair: 0, flip: 0, first: 0, silver: 1, long: 1, towns: 1, win: 0, clear: 0, dealt: 0, seed: 77 }, words = (t: string) => t.trim().split(/\s+/).length;
const every = (): Factum[] => MADE_AGES.flatMap((_a, age) => landsOf(age).flatMap((land) => [0, 1, 2].slice(0, pairsOf(age)).flatMap((pair) => [0, 1].map((flip) => change(base, { age, land, pair, flip, dealt: (land + flip) % 2, seed: land * 31 + age }))))).filter(sound);

describe('the code of a war', () => {
  it('says every war that can be made in eleven letters, and is read again however it is written', () => {
    const seen = new Set<string>(); for (let i = 0; i < 4000; i++) { const f = dealOne(i * 104729 + 3), t = codeOf(f); expect(sound(f)).toBe(true); expect(t).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{3}$/); expect(readCode(t)).toEqual(f); seen.add(t); if (i < 60) { expect(readCode(` ${t.toLowerCase().replace(/-/g, ' ')} `)).toEqual(f); expect(factumOf(idOf(f))).toEqual(f); } }
    expect(seen.size).toBeGreaterThan(3990);
  });
  it('is refused when a letter is wrong, and whatever it is it never throws', () => {
    let through = 0, n = 0; const A = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    for (let i = 0; i < 60; i++) { const t = codeOf(dealOne(i * 7 + 1)).replace(/-/g, ''); for (let k = 0; k < t.length; k++) { const q = A[(A.indexOf(t[k]) + 1 + i % 30) % 32], r = readCode(t.slice(0, k) + q + t.slice(k + 1)); n++; if (r && codeOf(r) !== codeOf(dealOne(i * 7 + 1))) { through++; expect(sound(r)).toBe(true); } } }
    expect(through / n).toBeLessThan(0.08);
    for (const t of ['', ' ', 'AAAA-AAAA-AAA', '0000-0000-000', 'ZZZZ-ZZZZ-ZZZ', '🏺🏺🏺🏺-🏺🏺🏺🏺', '<script>alert(1)</script>', '__proto__', 'constructor', 'x'.repeat(5000), 'null', '-1', '1e309']) { const r = readCode(t); if (r) expect(sound(r)).toBe(true); expect(factumOf(`m-${t}`) === undefined || sound(factumOf(`m-${t}`)!)).toBe(true); }
    expect(sound({ ...base, land: 99 })).toBe(false); expect(sound({ ...base, age: -1 })).toBe(false); expect(sound({ ...base, silver: 1.5 })).toBe(false); expect(sound({ ...base, seed: NaN })).toBe(false);
  });
  it('gives a friend the same board and the same beginning', () => {
    for (let i = 0; i < 12; i++) { const f = dealOne(i * 977 + 5), g = readCode(codeOf(f))!; expect(warOf(idOf(g))).toEqual(warOf(idOf(f))); expect(beginMade(g, 0, 'even')).toEqual(beginMade(f, 0, 'even')); }
  });
});

describe('a war of one\'s own', () => {
  it('can be fought in every age, over every country that stood then: all in reach, a seat for each, nobody twice', () => {
    const all = every(); expect(all.length).toBeGreaterThan(300);
    for (const f of all) {
      const w = warOf(idOf(f)), at = `${titleOf(f)} ${w.year}`, ids = Object.keys(w.places), next = (a: string) => [...w.roads, ...w.lanes].flatMap(([x, y]) => (x === a ? [y] : y === a ? [x] : [])), got = new Set([ids[0]]); for (const a of got) for (const b of next(a)) got.add(b);
      expect(got.size, at).toBe(ids.length); expect(w.year, at).toBe(MADE_AGES[f.age].year); expect(ids.length).toBeGreaterThanOrEqual(6);
      const start = [0, 1].map((k) => ids.filter((p) => w.places[p].of === k).length); expect(Math.abs(start[0] - start[1]), at).toBeLessThanOrEqual(isReal(f) && !f.dealt ? 9 : 2); expect(Math.min(...start), at).toBeGreaterThanOrEqual(2);
      const men = w.sides.flatMap((s) => [s.general.name, ...s.chiefs.map((x) => x.name)]); expect(new Set(men).size, `${at}: ${men.join()}`).toBe(men.length); expect(w.sides[0].name).not.toBe(w.sides[1].name); expect(w.sides[0].colour).not.toBe(w.sides[1].colour);
      const c = beginMade(f, 0, 'even'); for (const k of [0, 1] as const) expect(armiesOf(c, k).length, at).toBeGreaterThanOrEqual(1);
    }
  });
  it('puts nothing where it was not: no Corinth between Mummius and Caesar, no town before it was founded', () => {
    const names = (year: number) => new Set(every().filter((f) => MADE_AGES[f.age].year === year).flatMap((f) => Object.values(warOf(idOf(f)).places).map((p) => p.name)));
    for (const y of [-88, -72, -52, -49]) expect(names(y).has('Corinth'), `${y}`).toBe(false); expect(names(-218).has('Corinth')).toBe(true); expect(names(69).has('Corinth')).toBe(true);
    for (const y of MADE_AGES.map((a) => a.year)) { expect(names(y).has('Constantinopolis'), `${y}`).toBe(false); expect(names(y).has('Cannae'), `${y}`).toBe(y === -218); }
    expect(names(69).has('Aliso')).toBe(false); for (const y of [-260, -218, -88, -72, -52, -49]) for (const n of ['Caesarea', 'Caesaraugusta', 'Lugdunum', 'Londinium', 'Colonia Agrippina', 'Mogontiacum', 'Vindobona', 'Carnuntum']) expect(names(y).has(n), `${n} ${y}`).toBe(false);
  });
  it('says no word that belongs to another year', () => {
    const wrong = new Set<string>(); for (const f of every()) { const w = warOf(idOf(f)); for (const t of [titleOf(f), w.third, ...w.sides.flatMap((x) => [x.name, x.general.name, ...x.chiefs.map((m) => m.name), ...Object.values(x.units)]), ...Object.values(w.places).flatMap((x) => [x.name, x.folk ?? '', x.sends?.[1] ?? ''])]) for (const d of outOfYear(t, w.year)) wrong.add(`${w.year} ${t}: ${String(d.re)}`); }
    expect([...wrong]).toEqual([]);
  });
  it('keeps its word about silver, length, who begins, what is seen and what wins', () => {
    for (const age of [1, 5, 8]) {
      const f = change(base, { age, land: landsOf(age)[1], dealt: 1 }), of = (x: Partial<Factum>) => beginMade({ ...f, ...x }, 0, 'even');
      expect(of({ silver: 0 }).silver[0]).toBeLessThan(of({ silver: 2 }).silver[0]); expect(of({ silver: 0 }).silver[1]).toBeLessThan(of({ silver: 2 }).silver[1]); expect([0, 1, 2].map((long) => of({ long }).of)).toEqual([12, 18, 24]);
      expect(of({ first: 0 }).phase).toBe('mine'); expect(of({ first: 1 }).phase).toBe('his');
      const dark = of({ clear: 0 }), light = of({ clear: 1 }), all = (c: Conquest) => Object.keys(c.towns).every((p) => sees(c, p)); expect(all(dark)).toBe(false); expect(all(light)).toBe(true);
    }
    expect(WINS).toEqual(['seat', 'most', 'all']);
  });
  it('says what it is in a few words', () => { for (const f of every()) { expect(words(titleOf(f)), titleOf(f)).toBeLessThanOrEqual(6); expect(titleOf(f)).not.toMatch(/undefined/); } for (const [i, l] of LANDS.entries()) { expect(FAIR.dealt[i].length, l.name).toBeGreaterThanOrEqual(8); expect(new Set(FAIR.dealt[i]).size).toBe(FAIR.dealt[i].length); } });
  it('is a war for either side: two of the same sense win about as often', () => {
    let first = 0, half = 0, n = 0; const settle = (c: Conquest) => { let g = 0; while (c.fight && g++ < 9) settleFight(c); };
    for (let i = 0; i < 60; i++) {
      const f = dealOne(i * 7919 + 40013), c = beginMade(f, (i % 2) as Who, 'even');
      for (let k = 0; k < 40 && c.phase !== 'over'; k++) { if (c.phase === 'mine') { answerWell(c); if ((c.phase as string) === 'over') break; spendWell(c, c.me, 'even'); for (const a of [...armiesOf(c, c.me)]) for (let j = 0; j < 2; j++) if (c.phase === 'mine' && c.armies.includes(a) && a.steps > 0) { act(c, a, 'even'); settle(c); } if ((c.phase as string) === 'over') break; handOver(c); } let g = 0; while (c.phase === 'his' && g++ < 60) { hisStep(c); settle(c); } }
      expect(c.phase).toBe('over'); n++; if (c.won === f.first) first++; if (c.won === 0) half++;
    }
    expect(half / n).toBeGreaterThan(0.3); expect(half / n).toBeLessThan(0.7); expect(first / n).toBeGreaterThan(0.3); expect(first / n).toBeLessThan(0.72);
  }, 240_000);
});

// —— two ——
const duels: Partial<Record<'field' | 'siege' | 'sea', Conquest>> = {};
/** a war for two, played by the machine for either until the wanted battles have come */
function playTwo(c: Conquest, stop?: (c: Conquest) => boolean): Conquest {
  for (let t = 0; t < 80 && c.phase !== 'over'; t++) {
    answerWell(c); if ((c.phase as string) === 'over') break; spendWell(c, c.me, 'even');
    for (const a of [...armiesOf(c, c.me)]) for (let j = 0; j < 2; j++) if (c.phase === 'mine' && c.armies.includes(a) && a.steps > 0) { act(c, a, 'even'); let g = 0; while (c.fight && g++ < 9) { if (isDuel(c)) { const k = c.fight.kind; duels[k] ??= structuredClone(c); if (stop?.(c)) return c; } settleFight(c); } }
    if ((c.phase as string) !== 'over') hand(c);
  }
  return c;
}
const wars = Array.from({ length: 14 }, (_x, i) => { const f = i > 9 ? change(base, { age: 0, land: 0, dealt: i % 2, clear: 1, seed: i }) : dealOne(i * 7919 + 77); return playTwo(forTwo(beginMade(f, f.first as Who, 'even', 1000 + i))); });

describe('two at one war', () => {
  it('goes to and fro until one of them has won, and what the one counts as lost the other counts as won', () => {
    expect(wars.every((c) => c.phase === 'over')).toBe(true); expect(new Set(wars.map((c) => c.won)).size).toBe(2); expect(Object.keys(duels).sort()).toEqual(['field', 'sea', 'siege']);
    const f = dealOne(12), c = forTwo(beginMade(f, f.first as Who, 'even', 5)), a = c.me, turn = c.turn; hand(c); expect([c.me, c.turn, c.phase]).toEqual([other(a), turn, 'mine']); hand(c); expect([c.me, c.turn]).toEqual([a, turn + 1]); yieldWar(c); expect([c.phase, c.won, c.how]).toEqual(['over', other(a), 'terms']);
  });
  it('goes by letter: every letter can be read, is later than the last, and is the same war', () => {
    const f = dealOne(31), c = forTwo(beginMade(f, f.first as Who, 'even', 9), true); let x = c, was = -1;
    for (let i = 0; i < 10 && x.phase !== 'over'; i++) { expect(stepOf(x)).toBeGreaterThan(was); was = stepOf(x); spendWell(x, x.me, 'even'); for (const a of [...armiesOf(x, x.me)]) if (x.phase === 'mine' && x.armies.includes(a) && a.steps > 0) { act(x, a, 'even'); let g = 0; while (x.fight && g++ < 9) { expect(isDuel(x)).toBe(false); settleFight(x); } } if ((x.phase as string) !== 'over') hand(x); const y = unpack(pack(x)); expect(y, `letter ${i}`).toBeDefined(); expect(y).toEqual(JSON.parse(JSON.stringify(x))); x = y!; }
    for (const w of wars) expect(unpack(pack(w))).toBeDefined();
  });
  for (const kind of ['field', 'siege', 'sea'] as const) it(`hides from each what the other has ordered (${kind})`, () => {
    const c = structuredClone(duels[kind]!), d = meetUp(c), f = c.fight!, he = other(c.me); expect(JSON.stringify(fightFor(c, he, f, d))).not.toContain('"d":"ditch"'); if (f.his) expect(f.his.dust).toBe(true);
    expect(drawn(c, c.me, f)).toBe(false); expect(c.two!.duel!.at).toBe(he); const his = fightFor(c, he, f, d); if (his.his) expect(his.his.dust).toBe(true); expect(drawn(c, he, his)).toBe(true); expect(kindOver(f)).toBeFalsy();
    for (let k = 0; k < 14 && !kindOver(f); k++) {
      const one = orders(c, f); const told = chance(c); d.given = { by: c.me, orders: [...one] }; const v = fightFor(c, he, f, d), look = (x: typeof v) => JSON.stringify(asSeen((x.a ?? x.x) as never)), blank = fightFor(c, he, f, d); under(v, one); under(blank, []); const strip = (t: string) => t.replace(/"second":\d,?/, ''); expect(strip(look(v))).toBe(strip(look(blank)));
      under(f, orders(c, v)); expect(chance(c)).toBe(told); under(f, undefined); const two = orders(c, v); clashTwo(c, one, two); expect(d.given).toBeUndefined(); JSON.parse(JSON.stringify(c));
    }
    expect(kindOver(f)).toBeTruthy(); const a = { ...c.tally }, b = { ...c.two!.away.tally! }, r = endDuel(c)!; expect(r).toBeDefined(); expect(c.two!.duel).toBeUndefined(); expect(c.tally.won - a.won).toBe(c.two!.away.tally!.lost - b.lost); expect(c.tally.lost - a.lost).toBe(c.two!.away.tally!.won - b.won); expect(c.tally.won + c.tally.lost).toBe(a.won + a.lost + 1);
  });
  it('is settled only when both will, at the odds that both were told', () => {
    for (const kind of ['field', 'siege', 'sea'] as const) { const c = structuredClone(duels[kind]!), he = other(c.me); meetUp(c); const p = chance(c); expect(p).toBeCloseTo(c.fight!.p, 5); expect(offers(c, he)).toBeUndefined(); expect(c.fight).toBeDefined(); expect(offers(c, he)).toBeUndefined(); expect(offers(c, c.me)).toBeUndefined(); expect(offers(c, he)).toBeDefined(); }
    let won = 0, said = 0; const n = 400; for (let i = 0; i < n; i++) { const c = structuredClone(duels.field!); c.rng = i * 7919 + 1; meetUp(c); said += chance(c); offers(c, 0); if (offers(c, 1)!.won) won++; } expect(Math.abs(won - said) / n).toBeLessThan(0.08);
  });
  it('is won about as often as was said by two of the same sense', () => {
    for (const kind of ['field', 'siege'] as const) {
      let won = 0, said = 0; const n = 70; for (let i = 0; i < n; i++) { const c = structuredClone(duels[kind]!); c.rng = (i * 104729 + 7) | 0; const d = meetUp(c), f = c.fight!, he = other(c.me); said += f.p; drawn(c, c.me, f); drawn(c, he, fightFor(c, he, f, d)); for (let k = 0; k < 20 && !kindOver(f); k++) { const one = orders(c, f), v = fightFor(c, he, f, d); clashTwo(c, one, orders(c, v)); } if (kindOver(f) === 'won') won++; }
      expect(Math.abs(won - said) / n, `${kind} ${won} of ${n}, told ${said.toFixed(0)}`).toBeLessThan(0.2);
    }
  }, 240_000);
  it('keeps what each of them has bought to himself: the one cannot spend the other\'s, nor see it', () => {
    const c = structuredClone(duels.field!), he = other(c.me); c.strat[0] = 'omen'; c.strat[1] = 'omen'; const d = meetUp(c), f = c.fight!, v = fightFor(c, he, f, d), his = eyes(c, he, v); playStrat(his); expect(v.used).toEqual(['omen']); expect(f.used).not.toContain('omen'); expect(f.hisUsed).not.toContain('omen');
    const before = fightFor(c, he, f, d).p; playStrat(c); expect(f.used).toContain('omen'); expect(f.p).toBeGreaterThan(1 - before); expect(fightFor(c, he, f, d).p).toBe(before); expect(chance(c)).toBeCloseTo(1 - before, 9); expect(fightFor(c, he, f, d).hisUsed).not.toContain('omen'); drawn(c, c.me, f); expect(fightFor(c, he, f, d).hisUsed).not.toContain('omen'); drawn(c, he, v); expect(c.strat).toEqual([undefined, undefined]);
  });
  it('lets the second give the ground up, and tells the first of it as he has to hear it', () => {
    let seen = 0; for (let i = 0; i < 40 && seen < 2; i++) playTwo(forTwo(beginMade(dealOne(i * 31 + 5), 0, 'even', i)), (c) => {
      const he = other(c.me), had = [...c.news], d = meetUp(c), v = fightFor(c, he, c.fight!, d), his = eyes(c, he, v); if (!canYield(his)) { delete c.two!.duel; return false; } const at = c.fight!.at, a = c.armies.find((x) => x.id === v.mine)!; seen++;
      yieldGround(his); expect(c.fight).toBeUndefined(); expect(a.at).not.toBe(at); gaveWay(c, had); expect(c.two!.duel).toBeUndefined(); const l = c.news.filter((n) => !had.includes(n)); expect(l.length).toBeGreaterThan(0); expect(l.some((n) => /falls back/.test(n.text) && n.good === true)).toBe(true); expect(l.some((n) => n.good === false), l.map((n) => n.text).join()).toBe(false); return true;
    }); expect(seen).toBe(2);
  });
  it('shows the second the same field from the other end', () => {
    const c = structuredClone(duels.field!), d = meetUp(c), f = c.fight!, he = other(c.me); drawn(c, c.me, f); drawn(c, he, fightFor(c, he, f, d)); const a = f.a!, v = mirror(a, d.own!); expect(v.mine.map((b) => b.str)).toEqual(a.foe.map((b) => b.str).reverse()); expect(v.foe.map((b) => b.nerve)).toEqual(a.mine.map((b) => b.nerve).reverse()); expect(eyes(c, he, f).me).toBe(he); expect(eyes(c, c.me, f)).toBe(c);
  });
});

describe('what comes from outside', () => {
  it('opens an old war of every kind, and refuses what is torn or false without a word of complaint', () => {
    for (const w of WARS) for (const me of [0, 1] as const) { const c = openWar(w.id, me, 'even', 11); expect(c.two).toBeUndefined(); expect(unpack(pack(c)), w.id).toEqual(JSON.parse(JSON.stringify(c))); }
    const good = JSON.parse(JSON.stringify(duels.field!)) as Record<string, unknown>, bad: ((c: Record<string, never>) => void)[] = [
      (c) => { c.war = 'm-AAAA-AAAA-AAA' as never; }, (c) => { c.turn = 1e9 as never; }, (c) => { c.turn = '3' as never; }, (c) => { c.me = 2 as never; }, (c) => { c.phase = 'lost' as never; }, (c) => { c.silver = [1e300, 0] as never; }, (c) => { c.armies = [{ id: 1 }] as never; }, (c) => { (c.armies as { units: { men: number }[] }[])[0].units[0].men = 1e6; }, (c) => { (c.armies as { units: { k: string }[] }[])[0].units[0].k = 'dragons'; },
      (c) => { (c.armies as { chief: { name: string } }[])[0].chief.name = '<img src=x onerror=alert(1)>'; }, (c) => { c.two = { first: 7 } as never; }, (c) => { (c.fight as { p: number }).p = 5; }, (c) => { (c.fight as { at: string }).at = 'nowhere'; }, (c) => { c.news = [{ text: { a: 1 } }] as never; }, (c) => { c.towns = {} as never; }, (c) => { (c.two as { away: unknown }).away = { tally: 'much' }; }, (c) => { (c.two as { away: unknown }).away = null; }];
    expect(unpack(JSON.stringify(good))).toBeDefined(); bad.forEach((spoil, i) => { const c = structuredClone(good) as Record<string, never>; spoil(c); expect(unpack(JSON.stringify(c)), `spoilt ${i}`).toBeUndefined(); });
    for (const t of ['', 'CONQUEST1:', 'CONQUEST1:%%%', 'null', '[]', '{}', '{"v":1}', 'x'.repeat(700_000), `{"v":1,"war":"__proto__"}`, `${'['.repeat(9000)}`]) expect(unpack(t)).toBeUndefined();
    expect(unpack(JSON.stringify(good).replace('"v":1', '"v":1,"__proto__":{"x":1}'))).toBeUndefined();
  });
  it('is never trusted in any field: whatever is put for a number, it is refused or it can still be played', () => {
    const good = JSON.stringify(duels.siege!), spots = [...good.matchAll(/:(-?\d+(\.\d+)?)(?=[,}])/g)]; let refused = 0; const put = ['-99', '1e99', 'null', '"x"', '{}'];
    spots.forEach((m, i) => { const t = good.slice(0, m.index! + 1) + put[i % 5] + good.slice(m.index! + m[0].length), c = unpack(t); if (!c) { refused++; return; } expect(() => { spendWell(c, c.me, 'even'); let g = 0; while (c.fight && g++ < 9) settleFight(c); if (c.phase === 'mine') hand(c); }, t.slice(Math.max(0, m.index! - 60), m.index! + 20)).not.toThrow(); }); expect(refused / spots.length).toBeGreaterThan(0.8);
  });
  it('and whatever is put for a word, a list or a thing', () => {
    let refused = 0, n = 0; const junk = [null, {}, [], 'x', -1, true, [null], { a: { b: [] } }];
    for (const [q, c0] of [duels.field!, duels.siege!, wars[0]].entries()) {
      const good = JSON.parse(JSON.stringify(c0)) as Conquest, paths: (string | number)[][] = [], walk = (x: unknown, at: (string | number)[]) => { if (x && typeof x === 'object') for (const k of Object.keys(x)) { paths.push([...at, k]); walk((x as Record<string, unknown>)[k], [...at, k]); } }; walk(good, []);
      paths.forEach((p, i) => { if (i % 3 !== q) return; const c = structuredClone(good) as unknown as Record<string, unknown>; let o = c; for (const k of p.slice(0, -1)) o = o[k] as Record<string, unknown>; o[p[p.length - 1]] = structuredClone(junk[(i + p.length) % junk.length]); const y = unpack(JSON.stringify(c)); n++; if (!y) { refused++; return; } expect(() => { let g = 0; if (y.phase === 'mine') { answerWell(y); spendWell(y, y.me, 'even'); } while (y.fight && g++ < 9) settleFight(y); if (y.phase === 'mine') hand(y); if (y.phase === 'mine') hand(y); }, p.join('.')).not.toThrow(); });
    }
    expect(refused / n).toBeGreaterThan(0.6);
  });
});

describe('one man alone', () => {
  it('finds the field, the wall and the sea as they were before there were two (measured at 39f2f9f; the field again after R743 weighed the enemies anew, and after R880 made standing firm worth more)', () => {
    // a change that is made on purpose to one of the three engines writes its new number here
    // R747, the wall and the sea: a truce binds both, they watch at every place where you came out, a place without men does nothing, no fire without pots, and the towns and Antony's tall ships weighed anew
    const hash = (t: string): number => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; }, dice = (i: number) => ({ rng: i * 7919 }) as unknown as GameState; let t = '';
    // R765 (and R785, in two lines) only says some things in other words, and the fights are the same: the words of before are put back
    const told = (x: string): string => GAVE_UP.reduce((y, w) => y.replaceAll(w, GAVE_UP[0]), x).replace(/They ran men to ([^:"]+): your storm is thrown back/g, 'The storm at $1 is thrown back').replaceAll('Their general changed his mind, and', 'He changed his mind, and').replaceAll('and their general saw it.', 'and he saw it.').replace(/They are running before ([^"]+)/g, 'They are running, over against $1').replace(/Their ships are sinking before ([^"]+)/g, 'Their ships are sinking, over against $1').replace(/You have taken the ships before ([^"]+)/g, 'You have taken ships over against $1').replace(/Their sally at ([^"]+) catches your men in their tents/g, 'The sally at $1 catches them in their tents').replace(/Your men were waiting for the sally at/g, 'They were waiting for the sally at').replace(new RegExp(SNAP.join('|'), 'g'), SNAP[0]);
    for (let i = 1; i <= 12; i++) { const s = dice(i), a = newAcies(s, { p: 0.5, style: (['punic', 'host', 'riders', 'pikes'] as const)[i % 4], ground: (['plain', 'hills', 'river', 'forest'] as const)[i % 4] }); while (!a.over) fieldTurn(s, a, i % 2 ? wiseOrders(a) : rashOrders(s, a)); t += JSON.stringify([a, s]); } expect(hash(told(t))).toBe(33637889); t = '';
    for (let i = 1; i <= 12; i++) { const s = dice(i), o = newObsidio(s, { p: 0.5, side: i % 2 ? 'out' : 'in', way: 'romans' }); while (!o.over) wallTurn(s, o, i % 3 ? wiseMoves(o) : rashMoves(s, o)); t += JSON.stringify([o, s]); } expect(hash(told(t))).toBe(2293143177); t = '';
    for (let i = 1; i <= 12; i++) { const s = dice(i), n = newNavalia(s, { p: 0.5, way: (['tall', 'raiders', 'rowers', 'romans'] as const)[i % 4] }); while (!n.over) seaTurn(s, n, i % 2 ? wiseSignals(n) : rashSignals(s, n)); t += JSON.stringify([n, s]); } expect(hash(told(t))).toBe(1352693252);
  });
  it('has no second player in his war', () => { const c = beginMade(base, 0, 'even'); expect(c.two).toBeUndefined(); expect(isDuel({ ...c, fight: { kind: 'field' } } as unknown as Conquest)).toBe(false); const o: Order[] = []; expect(o).toHaveLength(0); });
});
