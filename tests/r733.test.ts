// R733: the first command, the hand that shows, "why this number", advice after a battle, and the door into a life.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/conquest/modules';
import { FIRST, warOf, WARS, type WarId } from '../src/data/conquest';
import { SCENARIOS, scenarioOf } from '../src/data/scenarios';
import * as Field from '../src/engine/acies';
import * as Sea from '../src/engine/navalia';
import * as Siege from '../src/engine/obsidio';
import { deeds, doDeed, wiseDeed } from '../src/engine/ordo';
import { adviser, weighField, weighSea, weighSiege } from '../src/engine/conquest/advice';
import { doorOf, startFor } from '../src/engine/conquest/door';
import { act, foretell, handOver, hisStep, spendWell } from '../src/engine/conquest/foe';
import { isFirst, urge } from '../src/engine/conquest/first';
import { ENDS, eveLessons, fieldLessons, lessonNow, mapLessons, rankLessons, seaLessons, SHUT, siegeLessons, type Lesson, type Step } from '../src/engine/conquest/lesson';
import { ownLessons, seatCounts } from '../src/engine/conquest/ownFirsts';
import { canGoDown, comeUp, goDown } from '../src/engine/conquest/proelium';
import { buy, canGo, canLevy, canStorm, closeFight, march, newConquest, oddsAt, openFight, seatOf, settleFight, storm, wooChance, woo } from '../src/engine/conquest/rules';
import { pack, unpack } from '../src/engine/conquest/save';
import { armiesOf, dice, near, sideOf, steps, type Conquest, type Fight, type Level, type Who } from '../src/engine/conquest/state';
import { TWISTS } from '../src/engine/conquest/twists';
import { whyAt, whyBuy, whyFight, whyPlan, whyWoo, type Why } from '../src/engine/conquest/why';
import { rand } from '../src/engine/rng';
import { officeStart } from '../src/engine/inOffice';

const words = (t: string): number => t.trim().split(/\s+/).length;
const sums = (w: Why): number => w.from + w.l.reduce((n, r) => n + r.pts, 0);
/** a turn of his, with each battle of it given to `fight` */
const his = (c: Conquest, fight: (c: Conquest) => void) => { handOver(c); while (c.phase === 'his') { hisStep(c); if (c.fight) fight(c); } };
/** a war played with a good head, and everything that comes up shown to `see` */
function war(id: Conquest['war'], me: Who, seed: number, see: (c: Conquest) => void, fight: (c: Conquest) => void, level: Level = 'even', most = 30): Conquest {
  const c = newConquest(id, me, level, seed); foretell(c);
  for (let t = 0; t < most && c.phase !== 'over'; t++) {
    see(c); spendWell(c, me, 'even');
    for (const a of [...armiesOf(c, me)]) for (let k = 0; k < 3 && c.phase === 'mine' && c.armies.includes(a); k++) { const did = act(c, a, 'even'); if (c.fight) fight(c); if (!did || a.steps <= 0) break; }
    if ((c.phase as string) !== 'over') { see(c); his(c, fight); }
  }
  return c;
}
const settle = (c: Conquest) => { if (c.fight) settleFight(c); };

/** Somebody who has never seen it, and does what the hand says; without a hand he goes the plain way to the seat. */
function newcomer(seed: number, taught: Set<string>, lines: Set<string>): Conquest {
  const c = newConquest(FIRST.id, 0, 'easy', seed); foretell(c);
  const TRICK: Record<string, 'ambush' | 'gate'> = { 'An ambush': 'ambush', 'A bribed gate': 'gate' };
  while (c.phase !== 'over') {
    let aim: string | undefined, page: 'levy' | undefined, over = false;
    for (let n = 0; n < 40 && !over && c.phase === 'mine'; n++) {
      const a = armiesOf(c, 0).find((x) => x.steps > 0) ?? armiesOf(c, 0)[0], now = lessonNow(mapLessons(c, a, page), taught);
      const go = (to: string) => { if (a && canGo(c, a).some((x) => x.to === to)) march(c, a, to); settle(c); aim = undefined; };
      const press = (s: Step) => {
        lines.add(s.line);
        if ('place' in s.at) { const to = s.at.place, w = a && canGo(c, a).find((x) => x.to === to)?.way; if (w === 'move' || w === 'take') go(to); else aim = to; } else if ('verb' in s.at) {
          const v = s.at.verb, unit = (Object.entries(sideOf(c, 0).units).find(([, name]) => name === v) ?? [])[0] as 'foot' | undefined;
          if (v === 'Levy and buy' || v === 'Raise an army') page = 'levy'; else if (v === 'Fill the ranks') expect(buy(c, 0, { what: 'fill' }, a)).toBe(true); else if (v.startsWith('An army at')) expect(buy(c, 0, { what: 'army', at: 'tarraco' })).toBe(true); else if (unit) expect(buy(c, 0, { what: 'band', kind: unit }, a)).toBe(true); else if (c.towns[a.at].owner === 0 && / /.test(v) && sideOf(c, 0).chiefs.some((x) => x.name === v)) expect(buy(c, 0, { what: 'aide', name: v }, a)).toBe(true); else if (TRICK[v]) expect(buy(c, 0, { what: 'strat', strat: TRICK[v] }, a)).toBe(true); else if (v === 'Win them over') { woo(c, 0, aim!); aim = undefined; } else if (v === 'Storm the walls') { storm(c, a); settle(c); } else if (aim) go(aim); else throw new Error(v);
        } else if ('at' in s.at && s.at.at === ENDS) over = true; else if ('at' in s.at && s.at.at === SHUT) page = undefined;
      };
      if (now) { taught.add(now.id); if (!now.look) for (const s of now.road) { if (over || c.phase !== 'mine') break; press(s); } else lines.add(now.road[0].line); continue; }
      page = undefined; if (!a) { over = true; break; }
      const seat = seatOf(c, 1), LAND = ['emporiae', 'tarraco', 'dertosa', 'edeta', 'carthago_nova', 'castulo'], i = LAND.indexOf(a.at), on = near(c, a.at).find((x) => x.to === (a.at === 'castulo' || c.towns[seat].owner === 0 ? LAND[i - 1] : LAND[i + 1]));
      if (taught.has('foot') && canLevy(c, a)) { buy(c, 0, { what: 'fill' }, a); buy(c, 0, { what: 'band', kind: 'foot' }, a); }
      if (canStorm(c, a) && (oddsAt(c, a, a.at) ?? 0) > 0.5) { storm(c, a); settle(c); } else if (a.steps > 0 && c.towns[a.at].owner === 0 && a.at !== seat && on) go(on.to); else over = true;
    }
    if (c.phase === 'mine') his(c, settle);
  }
  return c;
}

describe('First command', () => {
  it('is a small war on a map that holds together, outside the list of the great ones', () => {
    expect(WARS.some((w) => w.id === FIRST.id)).toBe(false); expect(warOf('scipio')).toBe(FIRST); expect(Object.keys(FIRST.places)).toHaveLength(6);
    const c = newConquest('scipio', 0, 'easy', 5); expect(armiesOf(c, 0)).toHaveLength(1); expect(armiesOf(c, 1)).toHaveLength(1); expect(Object.keys(steps(c, 'emporiae'))).toHaveLength(6);
    expect(JSON.stringify(unpack(pack(c)))).toBe(JSON.stringify(c));
  });
  it('is won by whoever does what the hand says, though every battle is left to the dice', () => {
    let won = 0; const turns: number[] = [], taught = new Map<string, number>(), lines = new Set<string>();
    for (let k = 0; k < 60; k++) { const t = new Set<string>(), c = newcomer(k * 131 + 7, t, lines); if (c.won === 0) won++; turns.push(c.turn); for (const x of t) taught.set(x, (taught.get(x) ?? 0) + 1); }
    const mean = turns.reduce((n, x) => n + x, 0) / 60; if (process.env.SHOW) console.log(won, mean, [...taught], [...lines]);
    expect(won).toBeGreaterThanOrEqual(56); expect(mean).toBeGreaterThan(4.5); expect(mean).toBeLessThan(10);
    // what everybody meets on the way, and that a battle won before walls does not open them
    for (const x of ['march', 'end', 'take', 'levy', 'band', 'foot', 'woo', 'aide', 'arrow', 'meet', 'ladders', 'storm']) expect(taught.get(x) ?? 0, x).toBeGreaterThan(40); expect(taught.get('hold') ?? 0).toBeGreaterThan(36);
    for (const l of lines) expect(words(l), l).toBeLessThanOrEqual(12);
  }, 60_000);
  it('changes the head of the enemy in this war only', () => {
    for (const w of WARS) { const c = newConquest(w.id, 0, 'even', 3); for (const a of armiesOf(c, 1)) for (const n of near(c, a.at)) expect(urge(c, a, n.to)).toBe(0); expect(isFirst(c)).toBe(false); }
  });
});

describe('the hand', () => {
  const SCREENS = ['conquestFoot', 'conquestKit', 'conquestLevy', 'conquestFight', 'fieldGame', 'siegeGame', 'seaGame'].map((f) => readFileSync(`src/ui/${f}.tsx`, 'utf8')).join('\n') + readFileSync('src/engine/conquest/twists.ts', 'utf8');
  const seen = new Map<string, string>(), verbs = new Set<string>();
  const look = (l: Lesson[], c?: Conquest) => { for (const x of l) for (const s of x.road) { seen.set(`${x.id} ${words(s.line)} ${s.line}`, s.line); if ('verb' in s.at) { const v = s.at.verb; if (!c || ![...Object.values(sideOf(c, c.me).units), ...sideOf(c, c.me).chiefs.map((q) => q.name)].includes(v)) verbs.add(v.replace(/^An army at .*/, 'An army at')); } if ('place' in s.at && c) expect(warOf(c.war).places[s.at.place]).toBeTruthy(); } };
  it('says what it says in twelve words, and points at buttons that are there', () => {
    const fight = (c: Conquest) => {
      look(eveLessons(c), c); openFight(c); const f = c.fight!;
      if (f.a) while (!f.a.over) { look(fieldLessons(f.a, canGoDown(c, f), 'now')); if (f.a.turn === 2 && canGoDown(c, f) && goDown(c, f, 1)) { while (!f.o!.over) { const l = rankLessons(f.o!); look(l); for (const x of l) for (const s of x.road) if ('deed' in s.at) expect(deeds(f.o!)[s.at.deed]).toBeTruthy(); doDeed(dice(c), f.o!, wiseDeed(f.o!)); } comeUp(c, f); } else Field.takeTurn(dice(c), f.a, Field.wiseOrders(f.a)); }
      else if (f.kind === 'siege') { const o = f.x as Siege.Obsidio; while (!o.over) { look(siegeLessons(o, true)); look(siegeLessons(o)); Siege.takeTurn(dice(c), o, Siege.wiseMoves(o)); } } else { const n = f.x as Sea.Navalia; while (!n.over) { look(seaLessons(n)); Sea.takeTurn(dice(c), n, Sea.wiseSignals(n)); } }
      closeFight(c);
    };
    for (const w of [FIRST, ...WARS]) for (const me of w === FIRST ? [0] as const : [0, 1] as const) war(w.id, me, 41 + me, (c) => { for (const a of [undefined, ...armiesOf(c, me)]) { look(mapLessons(c, a), c); look(mapLessons(c, a, 'levy'), c); } }, fight, 'even', 12);
    // the battles that a dozen turns of these wars may not have: from within a wall, and on the water, in every wind
    for (let k = 0; k < 24; k++) { const s = { rng: k * 97 + 5 }, o = Siege.newObsidio(s, { p: 0.5, side: k % 2 ? 'out' : 'in', way: (['bold', 'host', 'cunning', 'romans', 'many', 'punic'] as const)[k % 6], eye: k % 3 === 0 }), n = Sea.newNavalia(s, { p: 0.5, way: (['tall', 'raiders', 'rowers', 'romans'] as const)[k % 4], eye: k % 3 === 0 } as Sea.Setup); while (!o.over) { look(siegeLessons(o)); Siege.takeTurn(s, o, Siege.wiseMoves(o)); } while (!n.over) { look(seaLessons(n)); Sea.takeTurn(s, n, Sea.wiseSignals(n)); } }
    const ids = new Set([...seen.keys()].map((k) => k.split(' ')[0])); if (process.env.SHOW) console.log([...ids], [...seen.keys()].filter((k) => Number(k.split(' ')[1]) > 12), [...verbs]);
    for (const x of ['march', 'end', 'take', 'levy', 'band', 'trick', 'aide', 'fill', 'counsel', 'woo', 'meet', 'walls', 'ladders', 'storm', 'hold', 'why', 'orders', 'charge', 'shield', 'works', 'signals', 'grapple', 'wind']) expect(ids.has(x as never), x).toBe(true);
    for (const l of seen.values()) expect(words(l), l).toBeLessThanOrEqual(12);
    for (const v of verbs) expect(SCREENS.includes(v.replace(/^(Bridge to ).*/, '$1')), v).toBe(true);
  }, 60_000);
});

describe('the rule of a war alone', () => {
  it('is shown at the hour when it first matters, once in each of the new wars, and never in the others', () => {
    const got = new Map<string, Set<string>>(), lines = new Set<string>();
    for (const w of [FIRST, ...WARS]) for (const me of w === FIRST ? [0] as const : [0, 1] as const) { const ids = new Set<string>(); got.set(`${w.id}${me}`, ids); for (const seed of [41, 97, 211]) war(w.id, me, seed + me, (c) => { for (const a of [undefined, ...armiesOf(c, me)]) for (const x of ownLessons(c, a, !!a && canLevy(c, a))) { ids.add(x.id); for (const s of x.road) lines.add(s.line); } }, settle, 'even', 20); }
    if (process.env.SHOW) console.log([...got].map(([k, v]) => `${k}: ${[...v].join(' ')}`).join('\n'), [...lines].join('\n'));
    for (const l of lines) expect(words(l), l).toBeLessThanOrEqual(12);
    for (const [k, l] of Object.entries({ sicily0: ['bread', 'landing'], sicily1: ['bread', 'landing'], spartacus0: ['quarry', 'legions'], spartacus1: ['join', 'legions'], actium0: ['desert'], actium1: ['desert'], four0: ['swear', 'bribe'], four1: ['swear', 'bribe'], dacia0: ['bridge', 'ice'], dacia1: ['ice'] })) for (const x of l) expect(got.get(k)!.has(x), `${k} ${x}`).toBe(true);
    for (const w of [FIRST, ...WARS]) if (!TWISTS[w.id]) expect([...got.get(`${w.id}0`)!, ...(got.get(`${w.id}1`) ?? [])]).toEqual([]);
  }, 60_000);
  it('says of a seat what it is worth in that war', () => {
    const of = (id: WarId, side: 0 | 1) => seatCounts(newConquest(id, 0, 'even', 3), side);
    expect(of('hannibal', 0)).toBe('with'); expect(of('spartacus', 1)).toBe('alone'); expect(of('spartacus', 0)).toBeUndefined();
  });
});

describe('why this number', () => {
  it('is made of shares that make the number, in every battle, march, plan and embassy', () => {
    let n = 0; const what = new Set<string>();
    const one = (w: Why | undefined, p: number | undefined) => { if (!w || p === undefined) return; n++; expect(w.p).toBeCloseTo(p, 6); expect(sums(w) / 100).toBeCloseTo(p, 6); for (const r of w.l) { what.add(r.what); expect(Number.isFinite(r.pts)).toBe(true); } };
    const see = (c: Conquest) => {
      for (const a of c.armies) for (const k of near(c, a.at)) { const w = whyAt(c, a, k.to), p = oddsAt(c, a, k.to); expect(!w).toBe(p === undefined); one(w, p === undefined ? p : a.side === c.me ? p : 1 - p); }
      for (const q of c.plan) one(whyPlan(c, q), q.feint ? undefined : whyPlan(c, q)?.p); const w = whyWoo(c, c.me), p = wooChance(c, c.me); expect(w.p).toBe(p); if (p > 0.11 && p < 0.89) expect(sums(w) / 100).toBeCloseTo(p, 6);
      for (const a of armiesOf(c, c.me)) for (const k of ['foot', 'horse'] as const) { const x = whyBuy(c, a, { what: 'band', kind: k }); if (x) { one(x.from, x.from.p); one(x.to, x.to.p); expect(x.to.p).toBeGreaterThan(x.from.p); } }
    };
    for (const w of [FIRST, ...WARS]) war(w.id, 0, 23, see, (c) => { one(whyFight(c, c.fight!), c.fight!.p); settle(c); });
    expect(n).toBeGreaterThan(400); for (const x of ['foot', 'horse', 'wall', 'officer', 'ranks', 'proved', 'ships']) expect(what.has(x), x).toBe(true);
  }, 60_000);
  it('gives a thing its own share: a wall against you, horse for you, the gate in your favour', () => {
    const c = newConquest('scipio', 0, 'easy', 9), a = armiesOf(c, 0)[0]; a.at = 'carthago_nova'; const w = whyAt(c, a, a.at)!, g = whyAt(c, a, a.at, ['gate'])!, pts = (x: Why, k: string) => x.l.find((r) => r.what === k)?.pts ?? 0;
    expect(pts(w, 'wall')).toBeLessThan(0); expect(pts(g, 'trick')).toBeGreaterThan(0); expect(g.p).toBeGreaterThan(w.p);
    a.at = 'edeta'; const he = armiesOf(c, 1)[0]; he.at = 'castulo'; a.units = [{ k: 'foot', men: 100, vet: 0 }, { k: 'horse', men: 100, vet: 0 }, { k: 'horse', men: 100, vet: 0 }]; he.units = [{ k: 'foot', men: 100, vet: 0 }]; expect(pts(whyAt(c, a, 'castulo')!, 'horse')).toBeGreaterThan(0);
  });
});

describe('advice after a battle', () => {
  it('is reckoned from the battle, in twelve words, and names a thing of it', () => {
    const said = new Map<string, number>(); let n = 0;
    const fight = (how: 'dice' | 'rash' | 'wise') => (c: Conquest) => {
      const f = c.fight!; if (how === 'dice') { const t = adviser(c, f), r = settleFight(c)!; tell(t(r.won)); return; } openFight(c); const s = dice(c);
      if (f.a) while (!f.a.over) { const l: Field.Order[] = []; if (how === 'wise') l.push(...Field.wiseOrders(f.a)); else { const i = Math.floor(rand(s) * f.a.mine.length), can = Field.ordersFor(f.a, i); if (can.length) l.push(can[Math.floor(rand(s) * can.length)]); } weighField(f, f.a, l); Field.takeTurn(s, f.a, l); }
      else if (f.kind === 'siege') { const o = f.x as Siege.Obsidio; while (!o.over) { const l = how === 'wise' ? Siege.wiseMoves(o) : Siege.rashMoves(s, o); weighSiege(f, o, l); Siege.takeTurn(s, o, l); } } else { const q = f.x as Sea.Navalia; while (!q.over) { const l = how === 'wise' ? Sea.wiseSignals(q) : Sea.rashSignals(s, q); weighSea(f, q, l); Sea.takeTurn(s, q, l); } }
      const t = adviser(c, f), r = closeFight(c)!; tell(t(r.won));
    };
    const tell = (t: string) => { n++; expect(t).toBeTruthy(); expect(t).not.toMatch(/undefined|NaN|no bands? of|−/); said.set(t, (said.get(t) ?? 0) + 1); };
    for (const w of WARS) for (const how of ['dice', 'rash', 'wise'] as const) war(w.id, 1, 5, () => undefined, fight(how), 'even', 14);
    if (process.env.SHOW) console.log(n, said.size, [...said.keys()].map((t) => `${words(t)} ${t}`).join('\n'));
    for (const t of said.keys()) expect(words(t), t).toBeLessThanOrEqual(12);
    expect(said.size).toBeGreaterThan(n * 0.4);
  }, 60_000);
  it('changes nothing in the battle that it watches', () => {
    const run = (watch: boolean) => { const c = newConquest('hannibal', 0, 'even', 77), f = c.armies.find((a) => a.side === 1)!, a = armiesOf(c, 0)[0]; c.fight = { at: a.at, kind: 'field', attack: false, mine: a.id, foe: f.id, p: 0.5, used: [], hisUsed: [] } as unknown as Fight; openFight(c); const s = dice(c), x = c.fight!; while (!x.a!.over) { const o = Field.wiseOrders(x.a!); if (watch) weighField(x, x.a!, o); Field.takeTurn(s, x.a!, o); } return JSON.stringify([x.a, c.rng]); };
    expect(run(true)).toBe(run(false));
  });
});

describe('the door into a life', () => {
  it('leads from every war to a start from which it can be lived, with an office in his hands', () => {
    for (const w of [FIRST, ...WARS]) { const d = doorOf(w), s = scenarioOf(d.scenario); expect(s.backgrounds).toContain(d.background); expect(officeStart(s.year, d.background)).toBeTruthy(); if (d.past) expect(w.year).toBeLessThan(Math.min(...SCENARIOS.map((x) => x.year))); else expect(w.year - s.year).toBeLessThanOrEqual(31); for (const l of d.say.split('. ')) expect(words(l), l).toBeLessThanOrEqual(13); }
    expect(doorOf(warOf('hannibal')).scenario).toBe('hannibal'); expect(doorOf(warOf('gaul')).scenario).toBe('catiline'); expect(startFor(101).id).toBe('trajan'); expect(SCENARIOS.map((s) => s.id)).toContain(startFor(-32).id);
  });
});
