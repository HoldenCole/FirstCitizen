// R748: what stands around the battles of Conquest. Nobody saves his men, his laurel or his life by going away; no silver and no
// step comes out of nothing; a letter is answered once; and a war that is put away and opened again is the same war.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FIRST, warOf, WARS, type WarId } from '../src/data/conquest';
import '../src/engine/conquest/modules';
import { createNewGame, endMonth, type GameState } from '../src/engine/game';
import { raiseRoster } from '../src/engine/campaign';
import { beginBattle } from '../src/engine/battle';
import { giveCommand } from '../src/engine/military';
import { beginPugna, begunPugna, deedPugna, orderPugna, settlePugna } from '../src/engine/pugna';
import { cleanPending, EVENTS, resolveEvent } from '../src/engine/events';
import { aftermath, choicesAfter, chased, nightfall, outcome, overnight } from '../src/engine/conquest/after';
import { answer, defOf } from '../src/engine/conquest/ask';
import { openWar as begin } from '../src/engine/conquest/begin';
import { change, forTwo, hand, stepOf } from '../src/engine/conquest/duo';
import { newHouse } from '../src/engine/conquest/dux';
import { enlist } from '../src/engine/conquest/duxRoad';
import { beginMade, dealOne } from '../src/engine/conquest/factum';
import { act, foretell, handOver, hisStep, spendWell } from '../src/engine/conquest/foe';
import { join, split } from '../src/engine/conquest/orders';
import { join as goDown, quitRank } from '../src/engine/conquest/rank';
import { bribed, buy, end, newConquest, openFight, priceOf, settleFight, storm, STRATS, sweep, wake, whyNot, type Result } from '../src/engine/conquest/rules';
import { pack, unpack } from '../src/engine/conquest/save';
import { armiesOf, armyAt, has, other, type Army, type Conquest, type Fight, type Unit } from '../src/engine/conquest/state';
import { leaveRest, openWar, vitaMonthly } from '../src/engine/conquest/vita';

const shelf = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => shelf.get(k) ?? null, setItem: (k: string, v: string) => { shelf.set(k, v); }, removeItem: (k: string) => { shelf.delete(k); } });
import { forsake, inEarnest, keepWar, keptWar, laurels, letterIs, writeDown } from '../src/ui/conquestKeep';
import { forget, fromFile, houseOf, joins, putHouse } from '../src/ui/conquestDuxKeep';
beforeEach(() => { shelf.clear(); forget(); });

const cp = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const men = (n: number, k: Unit['k'] = 'foot'): Unit[] => Array.from({ length: n }, () => ({ k, men: 100, vet: 0 }));
/** two armies, and nobody else, a day apart */
function pair(id: WarId = 'hannibal', seed = 5): { c: Conquest; a: Army; b: Army } { const c = newConquest(id, 0, 'even', seed); c.turn = 9; const a = armiesOf(c, 0)[0], b = armiesOf(c, 1)[0]; a.units = [...men(5), ...men(2, 'horse')]; b.units = [...men(5), ...men(2, 'horse')]; return { c, a, b }; }
/** a battle in the open that has just been lost, or won */
function day(won: boolean, seed = 5): { c: Conquest; r: Result } {
  for (let i = 0; i < 90; i++) { const { c, a, b } = pair((['hannibal', 'gaul', 'four'] as const)[i % 3], seed + i); c.fight = { kind: 'field', at: b.at, from: a.at, mine: a.id, foe: b.id, attack: true, p: 0.5, used: [], hisUsed: [] } as never; const r = settleFight(c)!; if (r.won === won && !r.destroyed && choicesAfter(c, r).length > 1) return { c, r }; }
  throw new Error('no such day');
}
const strength = (c: Conquest, id: number | undefined): number => c.armies.find((a) => a.id === id)?.units.reduce((n, u) => n + u.men, 0) ?? 0;

describe('the evening of a battle', () => {
  it('costs a beaten army its men also when he goes away before he has answered', () => {
    const { c, r } = day(false), before = strength(c, r.mine), told = cp(c); nightfall(c, r); expect(c.eve).toBeDefined();
    aftermath(told, r, 'walk'); sweep(told); const back = unpack(pack(c))!;
    expect(chased(c, r)).toBeGreaterThan(5); expect(strength(back, r.mine)).toBeLessThan(before); expect(back.armies).toEqual(told.armies); expect(back.eve).toBeUndefined();
    expect(back.news[back.news.length - 1].text).toContain('did not keep up');
    // and once: whoever opens it again finds it as it was left
    expect(cp(unpack(pack(back))!)).toEqual(cp(back));
  });
  it('is answered once, and never for the worse choice of two when he stays', () => {
    const { c, r } = day(false); nightfall(c, r); const x = choicesAfter(c, r)[0], o = outcome(c, r, x), had = strength(c, r.mine); aftermath(c, r, x); sweep(c); expect(c.eve).toBeUndefined(); const now = strength(c, r.mine); overnight(c); expect(strength(c, r.mine)).toBe(now); expect(now).toBeLessThan(had); expect(o.horse).toBeLessThan(0);
  });
  it('gives a victor who goes away his stragglers, and no silver and no pursuit', () => {
    const { c, r } = day(true), silver = [...c.silver], his = strength(c, r.foe); nightfall(c, r); overnight(c); expect(c.silver).toEqual(silver); expect(strength(c, r.foe)).toBe(his);
  });
});

describe('a war that is over', () => {
  it('is written down once, also when he went away in the hour that decided it', () => {
    const c = newConquest('hannibal', 0, 'even', 3); end(c, 0, 'map'); keepWar(c); expect(laurels()).toHaveLength(0);
    writeDown(keptWar()!); expect(laurels()).toHaveLength(1); writeDown(keptWar()!); writeDown(keptWar()!); expect(laurels()).toHaveLength(1);
  });
  it('brings no laurel out of a file', () => { const c = newConquest('gaul', 0, 'hard', 3); end(c, 0, 'map'); const x = fromFile(unpack(pack(c))!); writeDown(x); expect(laurels()).toHaveLength(0); });
  it('is lost for the man who was sent to it, when it is given up for another in earnest', () => {
    const h = newHouse(77, warOf('hannibal'), 0), c = begin('hannibal', 0, 'even', 9); putHouse(h); const mine = cp(houseOf(h.seed)!); enlist(c, mine); putHouse(mine); keepWar(c);
    expect(inEarnest(c)).toBe(false); forsake(cp(c)); expect(houseOf(h.seed)!.wars).toHaveLength(0);
    c.turn = 8; keepWar(c); expect(inEarnest(c)).toBe(true); forsake(keptWar()); expect(houseOf(h.seed)!.wars.map((w) => w.how)).toEqual(['lost']);
    joins(begin('gaul', 0, 'even', 4)); expect(houseOf(h.seed)!.wars).toHaveLength(1);
  });
});

describe('two by letter', () => {
  it('a letter is answered once', () => {
    const c = forTwo(beginMade(dealOne(5), dealOne(5).first as 0 | 1, 'even', 8), true), first = unpack(pack(c))!; expect(letterIs(first)).toBe('new');
    keepWar(c); expect(letterIs(first)).toBe('same'); hand(c); c.two!.sent = true; keepWar(c);
    // his own letter, and the one before it, are no letters to him; the answer is
    expect(letterIs(first)).toBe('old'); const own = cp(c); delete own.two!.sent; expect(letterIs(own)).toBe('old'); hand(own); expect(stepOf(own)).toBeGreaterThan(stepOf(c)); expect(letterIs(own)).toBe('new');
    const other_ = forTwo(beginMade(dealOne(6), dealOne(6).first as 0 | 1, 'even', 9), true); expect(letterIs(other_)).toBe('new'); void change;
  });
});

describe('nothing comes out of nothing', () => {
  it('who sends deserters back is paid out of the other\'s chest', () => {
    const { c, a, b } = pair(); b.at = Object.keys(c.towns).find((k) => k !== a.at && !armyAt(c, k))!; for (const left of [5, 1, 0]) { const x = cp(c); x.asks = [{ id: 'turncoats', army: a.id, at: b.at, n: b.id } as never]; x.phase = 'mine'; x.silver = [4, left]; expect(defOf('turncoats').line(x, x.asks![0])).toBeTruthy(); expect(answer(x, false)).toBe(true); expect(x.silver).toEqual([4 + Math.min(2, left), left - Math.min(2, left)]); }
  });
  it('a second man who knows the road gives no third step to one who knows it', () => {
    for (const gift of ['march', 'foot'] as const) {
      const c = newConquest('hannibal', 0, 'even', 3), a = armiesOf(c, 0).find((x) => c.towns[x.at].owner === 0)!; a.chief = { name: a.chief.name, gift, health: 100 }; delete a.aide; a.steps = 1; c.silver = [40, 4];
      const guide = warOf(c.war).sides[0].chiefs.find((x) => x.gift === 'march' && x.name !== a.chief.name)!; expect(guide).toBeDefined(); c.hired = warOf(c.war).sides[0].chiefs.map((x) => x.name).filter((x) => x !== guide.name); for (const x of c.armies) if (x !== a && x.chief.name === guide.name) x.chief.name = 'A legate';
      expect(buy(c, 0, { what: 'aide', name: guide.name }, a)).toBe(true); expect(a.steps).toBe(gift === 'march' ? 1 : 2);
    }
  });
  it('a gate that opens for silver costs two more each time it has been used, to either side, and no more than ten', () => {
    const c = newConquest('hannibal', 0, 'even', 3); c.turn = 9; const a = armiesOf(c, 0)[0], at = Object.keys(c.towns).find((k) => c.towns[k].owner === 1 && c.towns[k].garr > 1 && !armyAt(c, k))!, price = (side: 0 | 1): number => priceOf(c, { what: 'strat', strat: 'gate' }, undefined, side), seen = [price(0)]; a.units = men(8);
    for (let i = 0; i < 5; i++) { const x = c.towns[at]; x.owner = 1; x.garr = 2; a.at = at; delete a.struck; a.camped = true; c.strat[0] = 'gate'; expect(storm(c, a)).toBe(true); expect(c.fight!.used).toContain('gate'); settleFight(c); if (c.phase === 'over') break; a.units = men(8); if (!c.armies.includes(a)) c.armies.push(a); seen.push(price(0)); }
    expect(seen).toEqual([4, 6, 8, 10, 10, 10]); expect(price(1)).toBe(4); expect(bribed(c, 1)).toBe(0); expect(priceOf(c, { what: 'strat', strat: 'omen' })).toBe(STRATS.omen);
  });
  it('nothing is bought while the enemy moves', () => {
    const c = newConquest('hannibal', 0, 'even', 3); c.silver = [40, 40]; expect(whyNot(c, 0, { what: 'strat', strat: 'ambush' })).toBeUndefined(); handOver(c); expect(c.phase).toBe('his'); const was = c.silver[0]; expect(whyNot(c, 0, { what: 'strat', strat: 'ambush' })).toBeTruthy(); expect(buy(c, 0, { what: 'strat', strat: 'ambush' })).toBe(false); expect(c.silver[0]).toBe(was);
  });
  it('a wounded man is not healed by standing in the second place for an hour', () => {
    const c = newConquest('hannibal', 0, 'even', 3); c.turn = 9; const [a] = armiesOf(c, 0), home = Object.keys(c.towns).filter((k) => c.towns[k].owner === 0 && !armyAt(c, k)); c.armies = c.armies.filter((x) => x.side === 1 || x === a); a.at = home[0]; delete a.aide; a.units = men(3);
    let done = false;
    for (const k of home.slice(1)) { const x = cp(c), one = armiesOf(x, 0)[0]; one.chief = { name: 'Gaius Flaminius', gift: 'horse', health: 20, knows: ['rock'], wins: 2 }; one.steps = 1; x.armies.push({ id: x.next++, side: 0, at: k, units: men(3), chief: { name: 'Marcus Minucius', gift: 'foot', health: 100, general: true }, steps: 1 }); if (!join(x, one, k)) continue; const b = armyAt(x, k, 0)!;
      expect(b.aide).toMatchObject({ name: 'Gaius Flaminius', health: 20 }); expect(has(b, 'horse')).toBe(false); expect(unpack(pack(x))).toBeDefined(); b.steps = 1; const s = split(x, b, home[0], () => undefined); expect(s?.chief).toMatchObject({ name: 'Gaius Flaminius', health: 20, knows: ['rock'], wins: 2 }); done = true; break; }
    expect(done).toBe(true);
  });
  it('...but he mends there as he would in his own tent', () => { const c = newConquest('hannibal', 0, 'even', 3), a = armiesOf(c, 0)[0]; a.aide = { name: 'Gaius Flaminius', gift: 'horse', health: 80 }; wake(c, 0); expect(a.aide.health).toBe(92); wake(c, 0); expect(a.aide.health).toBeUndefined(); });
  it('he who is dead in the line does not rise because the rest is left to the staff', () => {
    let seen = 0;
    for (let i = 0; i < 30 && seen < 2; i++) { const { c, a, b } = pair('hannibal', 40 + i); c.fight = { kind: 'field', at: b.at, from: a.at, mine: a.id, foe: b.id, attack: true, p: 0.5, used: [], hisUsed: [] } as never; openFight(c); const lane = [0, 1, 2, 3, 4].find((k) => goDown(c, c.fight!, k)); if (lane === undefined) continue; (c.fight as Fight | undefined)!.o!.over = 'dead'; quitRank(c, c.fight!); expect(a.chief.health).toBe(0); seen++; }
    expect(seen).toBe(2);
  });
});

// —— a war of a life ——
function man(): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', background: 'nobilis', seed: 5, scenario: 'gracchi', startAge: 30 } as never); s.pending = []; s.player.money = 400_000; s.world.wars = s.world.wars.filter((w) => w.province !== 'macedonia');
  giveCommand(s, 'consul', 'macedonia', {}); s.pending = []; const cmd = s.player.command!; cmd.roster = raiseRoster(s, 4); cmd.legions = 4;
  s.world.wars.push({ id: 'wx', name: 'the Scordisci', province: 'macedonia', enemyStrength: 50, startedYear: s.year, progress: 0, severity: 2 as 2 }); cmd.war = 'wx'; cmd.untilYear = s.year + 2; return s;
}
const month = (s: GameState): void => { endMonth(s, 'abstain'); cleanPending(s); for (let g = 0; s.pending.length && g < 25 && !s.gameOver; g++) { const pe = s.pending[0], i = EVENTS[pe.eventId].options.findIndex((o) => !o.blocked?.(s, pe.ctx)); resolveEvent(s, Math.max(0, i)); if (s.pending[0] === pe) s.pending.shift(); cleanPending(s); } };
describe('the map of a life', () => {
  it('does not stand still for a man who went home in the middle of the enemy\'s turn', () => {
    const s = man(), v = openWar(s)!; handOver(v.c); expect(v.c.phase).toBe('his'); const t = v.c.turn; for (let i = 0; i < 3 && s.vita; i++) vitaMonthly(s); expect(!s.vita || s.vita.c.turn > t).toBe(true);
  });
  it('...and a war that was lost there is lost at home', () => {
    const s = man(), v = openWar(s)!, glory = s.people[s.playerId].dignitas; end(v.c, 1, 'army'); month(s); expect(s.vita).toBeUndefined(); expect(s.world.wars.some((w) => w.id === 'wx')).toBe(false); expect(s.people[s.playerId].dignitas).toBeLessThan(glory);
  });
  it('the officers who are left with a battle do not give him his life back', () => {
    const s = man(), v = openWar(s)!, c = v.c, a = armiesOf(c, 0).find((x) => x.chief.general)!, b = armiesOf(c, 1)[0]; c.fight = { kind: 'field', at: b.at, from: a.at, mine: a.id, foe: b.id, attack: true, p: 0.9, used: [], hisUsed: [] } as never; openFight(c);
    const lane = [0, 1, 2, 3, 4].find((k) => goDown(c, c.fight!, k)); expect(lane).toBeDefined(); (c.fight as Fight | undefined)!.o!.over = 'dead'; const he = s.playerId; leaveRest(s); expect(s.people[he].alive).toBe(false);
  });
});

describe('a battle of a life that is left half fought', () => {
  /** a consul before the Cimbri, who are weak: the old dice nearly always give him the day */
  const field = (seed: number): GameState => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', cognomen: 'Varro', background: 'nobilis', seed, scenario: 'gracchi' } as never), pc = s.people[s.playerId]; pc.birthYear = s.year - 40; pc.stats.martial = 12; s.world.wars = [{ id: 'wx', name: 'the Cimbri', province: 'gallia_transalpina', enemyStrength: 40, startedYear: s.year, progress: 0, severity: 2 }] as never; s.pending = []; giveCommand(s, 'consul', 'gallia_transalpina', { years: 3 }); s.pending = []; s.player.command!.war = 'wx'; s.player.command!.campaign!.advance = 60; beginBattle(s); return s; };
  it('goes on from where it stands, and is not rolled afresh', () => {
    let fresh = 0;
    for (let k = 2; k < 14; k++) {
      const s = field(k), g = beginPugna(s)!; expect(begunPugna(s)).toBe(false); if (settlePugna(cp(s))!.won === 'won') fresh++;
      orderPugna(s, []); g.a!.reserve = false; g.a!.mine.forEach((b, i) => { b.nerve = 8; b.str = 30; b.up = i > 1; }); expect(begunPugna(s)).toBe(true);
      expect(settlePugna(s)!.won).toBe('lost'); expect(s.pugna).toBeUndefined();
    }
    expect(fresh).toBeGreaterThan(8);
  });
  it('a day that history lost has its one roll when the field is set, whoever fights it', () => {
    let lost = 0, won = 0;
    for (let k = 2; k < 26; k++) {
      const s = field(k); s.year = -216; s.world.wars = [{ id: 'wx', name: 'Hannibal of Carthage', province: 'gallia_transalpina', enemyStrength: 80, startedYear: -218, progress: 0, severity: 3, hist: 'hannibal', chapter: 0 }] as never; s.pending = [{ eventId: 'hwc_hannibal_cannae', ctx: { war: 'wx' } }];
      const g = beginPugna(s)!, fate = g.a!.fate; if (fate) lost++; else won++; expect(settlePugna(s)!.won).toBe(fate ? 'lost' : 'won');
    }
    expect(lost).toBeGreaterThan(5); expect(won).toBeGreaterThan(1);
  });
  it('a man in the ranks keeps the wounds that he has', () => {
    for (let k = 2; k < 8; k++) {
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', cognomen: 'Varro', background: 'miles', startAge: 19, seed: k, scenario: 'gracchi' } as never); s.world.wars = [{ id: 'w1', name: 'the Celtiberians', province: s.player.soldier!.province, enemyStrength: 50, progress: 10, severity: 2, startedYear: s.year }] as never; s.pending = [{ eventId: 'soldier_fight', ctx: { war: 'w1', scene: 5, say: 0 } }];
      const g = beginPugna(s)!, he = s.playerId, was = s.people[he].health; deedPugna(s, 'shield'); g.o!.hurt = 25; settlePugna(s); expect(s.people[he].alive ? was - s.people[he].health : 99).toBeGreaterThanOrEqual(25);
    }
  });
});

describe('a war that is put away and opened again', () => {
  it('goes on as it would have gone on, turn after turn, in every war, and in one with a commander', () => {
    let n = 0;
    for (const [i, w] of WARS.filter((x) => x.id !== FIRST.id).entries()) {
      const me = (i % 2) as 0 | 1, c = begin(w.id, me, 'even', 100 + i); if (i % 3 === 0) enlist(c, newHouse(i + 3, w, me)); foretell(c); let x = unpack(pack(c))!;
      const one = (q: Conquest): void => { if (q.phase === 'mine') { spendWell(q, me, 'even'); for (const a of [...armiesOf(q, me)]) if (q.phase === 'mine' && q.armies.includes(a)) act(q, a, 'even'); } };
      const night = (q: Conquest): void => { for (let g = 0; q.fight && g < 9; g++) { const r = settleFight(q)!; if (r) nightfall(q, r); overnight(q); } };
      for (let t = 0; t < 6 && c.phase !== 'over'; t++) { for (const q of [c, x]) { one(q); night(q); if (q.phase === 'mine') handOver(q); for (let g = 0; q.phase === 'his' && g < 60; g++) { hisStep(q); night(q); } } expect(cp(x)).toEqual(cp(unpack(pack(c)))); x = unpack(pack(x))!; n++; }
    }
    expect(n).toBeGreaterThan(30);
  });
  it('the last army that is lost on a beach loses the war that day, and not the next', () => {
    let n = 0;
    for (let i = 0; i < 80 && n < 2; i++) { const c = newConquest('hannibal', 0, 'even', 300 + i); c.turn = 9; c.silver = [0, 9]; const a = armiesOf(c, 0)[0]; c.armies = [a, ...armiesOf(c, 1)]; for (const k of Object.keys(c.towns)) if (c.towns[k].owner === 0) c.towns[k].owner = 1; a.units = [{ k: 'foot', men: 31, vet: 0 }]; const at = Object.keys(c.towns).find((k) => k !== a.at && !armyAt(c, k))!; c.fight = { kind: 'sea', at, from: a.at, mine: a.id, attack: true, p: 0.05, used: [], hisUsed: [] } as never; const r = settleFight(c)!; if (r.won || armiesOf(c, 0).length) continue; n++; expect([c.phase, c.won]).toEqual(['over', other(c.me)]); }
    expect(n).toBeGreaterThan(0);
  });
});
