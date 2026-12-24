// R743, the map: he has a strategy of his own that is drawn by dice, no two wars begin alike, his next march is never shown,
// and what you do in every war is heard of.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { WARS, type WarId } from '../src/data/conquest';
import { AFTER, DROPPED, HEARD, LEAN, PLANS, type Habit } from '../src/data/conquest/strategies';
import '../src/engine/conquest/modules';
import { answerWell } from '../src/engine/conquest/ask';
import { befall, LUCK, openWar } from '../src/engine/conquest/begin';
import { act, foretell, handOver, hisStep, spendWell } from '../src/engine/conquest/foe';
import { showsNext } from '../src/engine/conquest/first';
import { asSeen } from '../src/engine/conquest/read';
import { knownFor, ofWar, remember, type Habits } from '../src/engine/conquest/habits';
import { newConquest, seatOf, settleFight, wooChance } from '../src/engine/conquest/rules';
import { pack, unpack } from '../src/engine/conquest/save';
import { canRide, comes, ghosts, look, reach, ride, seenAt, sees } from '../src/engine/conquest/sight';
import { meant, MOST_SURE, rethink, setOut, shares } from '../src/engine/conquest/strategy';
import { armiesOf, armyAt, held, near, other, type Conquest, type Level, type Who } from '../src/engine/conquest/state';

const words = (t: string): number => t.trim().split(/\s+/).filter((x) => /[\p{L}\d]/u.test(x)).length;
const settle = (c: Conquest): void => { while (c.fight) settleFight(c); };
const round = (c: Conquest): void => { answerWell(c); if (c.phase !== 'mine') return; spendWell(c, c.me, 'even'); for (const a of [...armiesOf(c, c.me)]) { if (c.phase === 'mine' && c.armies.includes(a)) act(c, a, 'even'); settle(c); } answerWell(c); if ((c.phase as string) === 'mine') handOver(c); settle(c); for (let k = 0; k < 60 && (c.phase as string) === 'his'; k++) { hisStep(c); settle(c); } };
const SIDES = WARS.flatMap((w) => [[w.id, 0], [w.id, 1]] as [WarId, Who][]);

describe('his strategy', () => {
  it('has at least four ways for each of the twenty sides, and the likeliest comes less than half the time', () => {
    for (const [id, side] of SIDES) {
      const n: Record<string, number> = {}; for (let k = 1; k <= 100; k++) { const c = openWar(id, other(side), 'even', k * 7919), p = shares(c, side); expect(Math.max(...Object.values(p)), id + side).toBeLessThanOrEqual(MOST_SURE + 1e-9); n[c.bent![side]!.plan] = (n[c.bent![side]!.plan] ?? 0) + 1; }
      expect(Object.values(n).filter((x) => x >= 5).length, `${id} ${side} ${JSON.stringify(n)}`).toBeGreaterThanOrEqual(4); expect(Math.max(...Object.values(n)), `${id} ${side} ${JSON.stringify(n)}`).toBeLessThanOrEqual(53); // 45 in a hundred, and the luck of a hundred throws
    }
  });
  it('is dropped when it fails, taken up when you leave your capital bare, and is told only when the war is over', () => {
    let changed = 0, gap = 0; for (let k = 1; k <= 60; k++) { const c = openWar('hannibal', 0, 'even', k); c.turn = 6; c.bent = { 1: { plan: 'rich', since: 1, had: held(c, 1).length + 1 } }; rethink(c, 1); if (c.bent[1]!.plan !== 'rich') { changed++; expect(c.bent[1]!.past).toEqual([['rich', 6]]); } }
    for (let k = 1; k <= 60; k++) { const c = openWar('hannibal', 0, 'even', k); c.turn = 6; c.bent = { 1: { plan: 'folk', since: 5, had: 0 } }; for (const a of armiesOf(c, 0)) a.at = 'gades'; armiesOf(c, 1)[0].at = 'capua'; c.towns.roma.garr = 2; rethink(c, 1); if (c.bent[1]!.plan === 'seat') gap++; }
    expect(changed).toBeGreaterThan(15); expect(changed).toBeLessThan(45); expect(gap).toBeGreaterThan(15);
    const c = openWar('hannibal', 0, 'even', 3); c.bent = { 1: { plan: 'seat', since: 9, had: 5, past: [['men', 9]] } }; expect(meant(c)).toBe('Hannibal wanted your army, then Rome.');
    for (const [id, side] of SIDES) { const x = openWar(id, other(side), 'even', 3); x.bent![side] = { plan: 'seat', since: 9, had: 5, past: [['men', 3], ['folk', 6], ['behind', 9]] }; expect(words(meant(x)!), meant(x)).toBeLessThanOrEqual(12); }
  });
  it('comes from what you are as well: a capital left alone, weak armies, and what you are known for', () => {
    const c = openWar('gaul', 0, 'even', 5), p = shares(c, 1); for (const a of armiesOf(c, 0)) a.at = 'tolosa'; c.towns.narbo.garr = 1; armiesOf(c, 0)[0].units.length = 2; const near1 = near(c, 'narbo').some((n) => n.to === 'tolosa'); if (!near1) expect(shares(c, 1).seat).toBeGreaterThan(p.seat);
    c.habits = { n: 3, of: { ships: 0.2, court: 0.9 } }; expect(knownFor(c)).toBe('court'); const q = shares(c, 0 as Who); expect(q).toBeTruthy();
    const plain = openWar('hannibal', 0, 'even', 9), known = openWar('hannibal', 0, 'even', 9, { n: 4, of: { field: 0.9 } }); expect(shares(known, 1).wall + shares(known, 1).behind).toBeGreaterThan(shares(plain, 1).wall + shares(plain, 1).behind);
    expect(armiesOf(openWar('hannibal', 0, 'easy', 9, { n: 4, of: { storm: 1 } }), 1).length).toBeGreaterThan(0); expect(openWar('hannibal', 0, 'easy', 9, { n: 4, of: { storm: 1 } }).towns.carthago.garr).toBe(newConquest('hannibal', 0, 'easy', 9).towns.carthago.garr);
    expect(openWar('hannibal', 0, 'hard', 9, { n: 4, of: { storm: 1 } }).towns.carthago_nova.garr).toBeGreaterThan(newConquest('hannibal', 0, 'hard', 9).towns.carthago_nova.garr);
  });
  it('is said in few words, and always as what men say', () => {
    for (const t of [...Object.values(DROPPED), ...Object.values(HEARD).map((x) => x.text), ...LUCK.map((x) => x.text)]) { expect(words(t.replace('#', 'Hannibal').replace('@', 'Roma')), t).toBeLessThanOrEqual(12); expect(t).not.toMatch(/—|–/); }
    for (const t of Object.values(DROPPED)) expect(t).toMatch(/^They say/); expect(Object.keys(AFTER).sort()).toEqual([...PLANS].sort()); expect(Object.keys(LEAN)).toHaveLength(WARS.length);
  });
});

describe('two wars from the same page', () => {
  it('do not begin alike, and what changes is even for both', () => {
    const a = [1, 2, 3, 4, 5, 6].map((k) => { const c = openWar('hannibal', 0, 'even', k * 99); return JSON.stringify([c.armies.map((x) => [x.at, x.chief.name, x.units.map((u) => u.k)]), c.silver, c.lean, c.luck]); }); expect(new Set(a).size).toBe(6);
    for (const [id] of SIDES) for (let k = 1; k <= 4; k++) { const n = newConquest(id, 0, 'even', k * 31), c = openWar(id, 0, 'even', k * 31); expect(c.silver[0] - n.silver[0]).toBe(c.silver[1] - n.silver[1]); for (const s of [0, 1] as const) { expect(armiesOf(c, s).length).toBe(armiesOf(n, s).length); expect(armiesOf(c, s).filter((x) => x.chief.general).map((x) => x.chief.name + x.at)).toEqual(armiesOf(n, s).filter((x) => x.chief.general).map((x) => x.chief.name + x.at)); } expect(new Set(c.armies.map((x) => x.chief.name)).size).toBe(c.armies.length); expect(c.luck!.turn).toBeGreaterThanOrEqual(2); expect(c.luck!.turn).toBeLessThanOrEqual(5); }
    const c = openWar('hannibal', 0, 'even', 4); c.lean = { syracusae: 1 }; expect(wooChance(c, 0, 'syracusae')).toBeLessThan(wooChance(c, 0)); expect(wooChance(c, 1, 'syracusae')).toBeGreaterThan(wooChance(c, 1));
    for (let k = 0; k < LUCK.length; k++) { const x = openWar('sicily', 0, 'even', 4); x.turn = 3; x.luck = { turn: 3, id: k }; befall(x); expect(x.luck).toBeUndefined(); expect(x.news.at(-1)?.by).toBe(2); }
  });
  it('are alike in fewer than one turn of ten after the third, though you do the same', () => {
    // the same hand on your side, and his armies compared turn by turn
    let same = 0, all = 0; for (const id of ['hannibal', 'gaul', 'four', 'dacia'] as WarId[]) { const l = [1, 2, 3].map((k) => { const c = openWar(id, 0, 'even', k * 7907), out: string[] = []; foretell(c); while (c.phase !== 'over' && c.turn < 12) { round(c); out[c.turn] = armiesOf(c, 1).map((a) => `${a.at}${a.units.length}`).sort().join(); } return out; }); for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) for (let t = 4; t < 12; t++) if (l[i][t] !== undefined && l[j][t] !== undefined) { all++; if (l[i][t] === l[j][t]) same++; } }
    expect(all).toBeGreaterThan(40); expect(same / all).toBeLessThan(0.1);
  }, 60_000);
});

describe('what you see', () => {
  const put = (level: Level): Conquest => { const c = openWar('hannibal', 0, level, 5); for (const k of Object.keys(c.towns)) c.towns[k].owner = ['roma', 'capua', 'cannae'].includes(k) ? 0 : 1; const [m] = armiesOf(c, 0), [h, g] = armiesOf(c, 1); c.armies = [m, h, g]; m.at = 'roma'; h.at = 'arretium'; g.at = 'gades'; c.seen = {}; return c; };
  it('is where his armies stand near you, and of the others where they were last; never what he will do', () => {
    const c = put('even'); look(c); expect(seenAt(c, 'arretium')).toBeDefined(); expect(seenAt(c, 'gades')).toBeUndefined(); expect(ghosts(c)).toHaveLength(0);
    c.armies[2].at = 'tarentum'; look(c); c.turn = 7; c.armies[2].at = 'gades'; look(c); expect(ghosts(c)).toMatchObject([{ at: 'tarentum', turn: 1 }]);
    expect(seenAt(put('easy'), 'gades')).toBeDefined(); const h = put('hard'); h.armies[0].at = 'roma'; h.towns.placentia.owner = 0; h.armies[1].at = 'taurini'; expect(sees(h, 'taurini'), 'an open or walled town still has eyes on the roads').toBe(true); h.armies[1].at = 'tarentum'; expect(sees(h, 'tarentum'), 'nobody looks out from an open town').toBe(!!near(h, 'tarentum').some((n) => h.towns[n.to].owner === 0 && !n.sea && ['capua'].includes(n.to)));
  });
  it('riders cost silver, go out once a turn, and tell what stands there', () => {
    const c = put('even'); c.armies[2].at = 'carthago_nova'; c.silver[0] = 5; expect(canRide(c, 'gades')).toBe(true); expect(ride(c, 'gades').map((a) => a.at)).toContain('carthago_nova'); expect(c.silver[0]).toBe(4); expect(canRide(c, 'cirta')).toBe('Riders are out already'); expect(sees(c, 'carthago_nova')).toBe(true); c.turn++; expect(sees(c, 'carthago_nova')).toBe(false);
  });
  it('what he can reach is a fact of the roads', () => { const c = put('even'), h = c.armies[1]; h.chief.gift = 'foot'; delete h.chief.knows; expect(reach(c, h).sort()).toEqual(near(c, 'arretium').map((n) => n.to).sort()); expect(comes(c, 'roma')).toBe(h); expect(comes(c, 'cannae')).toBeUndefined(); h.chief.gift = 'march'; expect(reach(c, h)).toContain('capua'); });
  it('his orders are drawn on no page but where they are asked for', () => {
    // the page of the war itself asks showsNext, and everything under it is given the war without his orders (asSeen)
    const page = readFileSync('src/ui/conquest.tsx', 'utf8'); for (const l of page.split('\n')) if (/\bc\.plan\b/.test(l)) expect(l).toMatch(/showsNext\(c\)/);
    for (const x of ['WarMap', 'Foot', 'Levy', 'Ask']) for (const m of page.matchAll(new RegExp(`<${x} ([^>]*)`, 'g'))) if (!m[1].includes('quiet')) expect(m[1], x).toMatch(/^c=\{v\}/);
    const reads = readdirSync('src/ui').filter((x) => /^(conquest|war).*\.tsx?$/.test(x) && /\bc\.plan\b/.test(readFileSync(`src/ui/${x}`, 'utf8'))).sort(); expect(reads).toEqual(['conquest.tsx', 'conquestAsk.tsx', 'conquestKit.tsx', 'conquestMap.tsx', 'conquestSight.tsx']);
    const c = openWar('hannibal', 0, 'hard', 5); foretell(c); expect(c.plan.length).toBeGreaterThan(0); expect(showsNext(c)).toBe(false); expect(asSeen(c).plan).toEqual([]);
    expect(readFileSync('src/ui/store.ts', 'utf8')).toMatch(/nextMove: false/);
  });
  it('armies that nobody sees are never fought from a page that hides them: what is a step away is seen', () => { for (const lvl of ['easy', 'even', 'hard'] as Level[]) for (let k = 1; k <= 3; k++) { const c = openWar('gaul', 0, lvl, k * 17); foretell(c); while (c.phase !== 'over' && c.turn < 9) { for (const a of armiesOf(c, 0)) for (const n of near(c, a.at)) if (armyAt(c, n.to, 1)) expect(seenAt(c, n.to)).toBeDefined(); round(c); } } }, 60_000);
});

describe('what you are known for', () => {
  it('is what you do more than others, war after war, and is forgotten', () => {
    const c = newConquest('gaul', 0, 'even', 3); c.turn = 20; c.did = [{ siege: 8, field: 2 }, {}]; expect(ofWar(c).storm).toBe(1); let h: Habits | undefined; h = remember(h, c); expect(knownFor({ ...c, habits: h }), 'one war is no habit').toBeUndefined(); h = remember(h, c); expect(knownFor({ ...c, habits: h })).toBe('storm');
    c.did = [{ siege: 1, field: 5 }, {}]; for (let k = 0; k < 3; k++) h = remember(h, c); expect(knownFor({ ...c, habits: h })).toBeUndefined();
    // one war so and the next war so: he is known for nothing, whatever he is good at
    let v: Habits | undefined; for (let k = 0; k < 10; k++) { c.did = [k % 2 ? { siege: 8, field: 1 } : { raid: 9, field: 1 }, {}]; v = remember(v, c); expect(knownFor({ ...c, habits: v }), `war ${k}`).toBeUndefined(); }
    for (const k of Object.keys(HEARD) as Habit[]) for (const [id, side] of SIDES) { const x = openWar(id, other(side), 'hard', 77, { n: 5, of: { [k]: 1 } }); expect(x.bent![side]!.heard).toBe(k); expect(x.armies.every((a) => a.units.length <= 8)).toBe(true); }
  });
});

describe('the small first war', () => {
  it('is the one that shows his march, and it is the march that he makes', () => {
    let made = 0, all = 0; for (let k = 1; k <= 12; k++) { const c = newConquest('scipio', 0, 'easy', k * 7); armiesOf(c, 0)[0].at = 'edeta'; foretell(c); for (let t = 0; t < 10 && c.phase === 'mine' && showsNext(c); t++) { const p = c.plan.map((x) => ({ id: x.army, to: x.to, at: c.armies.find((a) => a.id === x.army)!.at })).filter((x) => x.to !== x.at); handOver(c); for (let q = 0; q < 20 && (c.phase as string) === 'his'; q++) { hisStep(c); settle(c); } for (const x of p) { const a = c.armies.find((y) => y.id === x.id); all++; if (!a || a.at === x.to || c.tally.won + c.tally.lost) made++; } } expect(c.bent).toBeUndefined(); expect(c.news.some((n) => n.kind === 'word' && /They say that/.test(n.text))).toBe(false); }
    expect(all).toBeGreaterThan(5); expect(made / all, `${made} of ${all}`).toBeGreaterThan(0.7); // the easy one is slow now and then
  });
});

describe('a war that was begun before', () => {
  it('opens, and he sets out then', () => { const c = newConquest('mithridates', 1, 'even', 8); foretell(c); round(c); for (const k of ['bent', 'seen', 'luck', 'lean', 'habits', 'riders'] as const) delete c[k]; for (const a of c.armies) delete a.went; const x = unpack(pack(c))!; expect(x).toBeDefined(); foretell(x); for (let k = 0; k < 4; k++) round(x); expect(x.bent![0]!.plan).toBeTruthy(); expect(unpack(pack(x))).toEqual(JSON.parse(JSON.stringify(x))); });
  it('the same war from the same seed is the same war', () => { const l = [1, 2].map(() => { const c = openWar('dacia', 1, 'even', 41, { n: 3, of: { field: 0.8 } }); foretell(c); for (let k = 0; k < 6; k++) round(c); return JSON.stringify(c); }); expect(l[0]).toBe(l[1]); expect(seatOf(openWar('dacia', 1, 'even', 41), 0)).toBe('viminacium'); const c = openWar('dacia', 1, 'even', 41); setOut(c, 0); expect(c.bent![0]!.since).toBe(1); });
});
