// R742: a war of a life on the map of Conquest, and the way back (engine/conquest/vita.ts).
import { describe, expect, it } from 'vitest';
import { createNewGame, endMonth, exportSave, importSave, performAction, SAVE_VERSION, type GameState } from '../src/engine/game';
import '../src/engine/conquest/modules';
import { ACTIONS, actionShown } from '../src/engine/actions';
import { EVENTS, cleanPending, resolveEvent } from '../src/engine/events';
import { battleOdds, endCommand, giveCommand } from '../src/engine/military';
import { avgStrength, raiseRoster } from '../src/engine/campaign';
import { playerDies } from '../src/engine/family';
import { addYears, player } from '../src/engine/util';
import { act, handOver, spendWell } from '../src/engine/conquest/foe';
import { firmOf, newConquest, seatOf, settleFight, take, toWin } from '../src/engine/conquest/rules';
import { armiesOf, held, near, wintry, yearAt, type Conquest } from '../src/engine/conquest/state';
import { finishWar, hisTurn, hostSize, leaveRest, mapKind, offered, openMap, openWar, passMonths, PER, SEND_ALL, SEND_TURN, sendSilver, settleUp, standing, terms, turnOver, whyNoMap, whyNoSilver, type Vita } from '../src/engine/conquest/vita';
import { twistOf } from '../src/engine/conquest/twists';
import { THEATRES, theatreFor } from '../src/data/conquest/theatres';
import { PROVINCES } from '../src/data/world';
import { lendWar, WARS } from '../src/data/conquest';
import { wayIn } from '../src/ui/playing';
import { DEFAULT_PREFS } from '../src/ui/store';

interface Case { prov: string; foe: string; str?: number; sev?: number; legions?: number; hist?: string; year?: number; scenario?: string; years?: number }
/** a man of thirty with an army and a war */
function man(k: Case, seed = 5): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', background: 'nobilis', seed, scenario: k.scenario ?? 'gracchi', startAge: 30 } as never);
  s.pending = []; s.player.money = 400_000; if (k.year !== undefined) s.year = k.year;
  s.world.wars = s.world.wars.filter((w) => w.province !== k.prov);
  giveCommand(s, 'consul', k.prov, {}); s.pending = [];
  const cmd = s.player.command!, n = k.legions ?? 4; if (cmd.legions !== n) { cmd.roster = raiseRoster(s, n); cmd.legions = n; }
  s.world.wars.push({ id: 'wx', name: k.foe, province: k.prov, enemyStrength: k.str ?? 50, startedYear: s.year, progress: 0, severity: (k.sev ?? 2) as 2, ...(k.hist ? { hist: k.hist, chapter: 0 } : {}) });
  cmd.war = 'wx'; cmd.untilYear = s.year + (k.years ?? 1); return s;
}
const SCORDISCI: Case = { prov: 'macedonia', foe: 'the Scordisci' }, MITH: Case = { prov: 'asia', foe: 'Mithridates of Pontus', str: 78, sev: 3, legions: 6, hist: 'mithridates', scenario: 'social', year: -88 };
const DACIA: Case = { prov: 'moesia', foe: 'King Decebalus of Dacia', str: 72, sev: 3, legions: 6, hist: 'dacia', scenario: 'trajan', year: 101 };
const warOf = (s: GameState) => s.world.wars.find((w) => w.id === 'wx');
/** answers whatever comes, with the first answer that is open */
function answer(s: GameState): void { cleanPending(s); for (let g = 0; s.pending.length && g < 25 && !s.gameOver; g++) { const pe = s.pending[0], ev = EVENTS[pe.eventId], i = ev.options.findIndex((o) => !o.blocked?.(s, pe.ctx)); resolveEvent(s, Math.max(0, i)); if (s.pending[0] === pe) s.pending.shift(); cleanPending(s); } }
const month = (s: GameState): void => { endMonth(s, 'abstain'); };
function pass(s: GameState): number { let n = 0; for (let g = 0; s.vita && s.vita.owe > 0 && g < 40 && !s.gameOver; g++) { n += passMonths(s, month); answer(s); } return n; }
/** one turn of his, by a sound head, and the enemy's after it */
function turn(s: GameState): void {
  const c = s.vita!.c; spendWell(c, 0, 'even');
  for (let r = 0; r < 3 && c.phase === 'mine'; r++) for (const a of [...armiesOf(c, 0)]) { if (c.phase !== 'mine' || !c.armies.includes(a) || (a.steps <= 0 && r)) continue; act(c, a, 'even'); if (c.fight) settleFight(c); }
  if (c.phase === 'mine') { handOver(c); hisTurn(c); }
  settleUp(s); if (s.vita) turnOver(s);
}
/** the whole war, played out */
function fight(s: GameState, most = 40): void { for (let t = 0; t < most && s.vita; t++) { turn(s); if (s.vita?.c.phase === 'over') { finishWar(s); return; } pass(s); } }
/** gives him the map: everything but what it takes to end it */
const win = (c: Conquest): void => { for (const k of Object.keys(c.towns)) c.towns[k] = { owner: 0, garr: 1 }; };

describe('which wars have a map', () => {
  it('the great ones that Conquest has, the ones the theatres tell, and no other', () => {
    expect(mapKind(man(MITH), warOf(man(MITH)))).toBe('great'); expect(mapKind(man(SCORDISCI), warOf(man(SCORDISCI)))).toBe('small');
    const s = man({ prov: 'sardinia', foe: 'Sardinian hill tribes' }); expect(mapKind(s, warOf(s))).toBeUndefined(); expect(offered(s)).toBe(false); expect(openWar(s)).toBeUndefined(); expect(s.vita).toBeUndefined();
  });
  it('every theatre holds together: places joined, one seat a side, nobody\'s ground between them, inside its frame', () => {
    for (const t of THEATRES) {
      const id = `${t.province} ${t.people}`, n = t.spots.length; expect(PROVINCES[t.province], id).toBeTruthy(); expect(n, id).toBeGreaterThanOrEqual(5); expect(n, id).toBeLessThanOrEqual(10);
      expect(t.from, id).toBeLessThan(t.to); expect(new Set(t.spots.map((q) => q[0])).size, id).toBe(n);
      for (const side of [0, 1]) expect(t.spots.filter((q) => q[3] === side && q[4] === 'seat').length, id).toBe(1);
      expect(t.spots.some((q) => q[3] === 2 && !!q[8]), id).toBe(true);
      const seen = new Set([0]), all = [...t.roads, ...(t.lanes ?? [])]; for (let k = 0; k < n; k++) for (const [a, b] of all) { if (seen.has(a)) seen.add(b); if (seen.has(b)) seen.add(a); } expect(seen.size, id).toBe(n);
      for (const [a, b] of t.lanes ?? []) for (const q of [a, b]) expect(/p/.test(t.spots[q][7] ?? ''), `${id} ${t.spots[q][0]}`).toBe(true);
      for (const [a, b] of all) expect(a !== b && !!t.spots[a] && !!t.spots[b], id).toBe(true);
    }
    expect(theatreFor('macedonia', 'the Scordisci', -140)).toBeTruthy(); expect(theatreFor('macedonia', 'the Scordisci', 200)).toBeUndefined();
  });
  it('it is offered at the start of a war and never again once the map was opened', () => {
    const s = man(SCORDISCI); expect(offered(s)).toBe(true); expect(terms(s)!.p).toBeCloseTo(battleOdds(s, 'steady')); expect(terms(s)!.per).toBe(PER);
    const t = man(SCORDISCI); t.player.command!.campaign = { supply: 60, advance: 30, wins: 1 }; expect(whyNoMap(t)).toMatch(/begun/);
    openWar(s); leaveRest(s); expect(s.vita).toBeUndefined(); expect(warOf(s)).toBeTruthy(); expect(offered(s)).toBe(false); expect(openWar(s)).toBeUndefined();
  });
});

describe('out to the map', () => {
  it('his name, his legions with their men and their years, and his officers go out to it', () => {
    const s = man(SCORDISCI), l = s.player.command!.roster!; l[0].strength = 60; l[0].veterans = 80; l[1].veterans = 10; const v = openWar(s)!, mine = armiesOf(v.c, 0);
    expect(mine[0].chief.general).toBe(true); expect(mine[0].chief.name).toContain('Valerius'); expect(mine[0].chief.health).toBe(Math.round(player(s).health));
    const of = (i: number) => mine.flatMap((a) => a.units).filter((u) => u.name === l[i].name.split(' ').slice(0, 2).join(' ')); expect(of(0).length).toBe(2); expect(of(0).every((u) => u.men === 60 && u.vet === 2)).toBe(true); expect(of(0).some((u) => u.k === 'guard')).toBe(true); expect(of(1).every((u) => u.vet === 0 && u.k === 'foot')).toBe(true);
    for (const a of v.c.armies) { expect(a.units.length).toBeLessThanOrEqual(8); expect(a.units.length).toBeGreaterThan(0); } expect(new Set(v.c.armies.map((a) => a.at)).size).toBe(v.c.armies.length);
  });
  it('the worse his odds, the more of them there are', () => { expect(hostSize(0.25, 12, 'small')).toBeGreaterThan(hostSize(0.8, 12, 'small')); expect(hostSize(0.5, 12, 'great')).toBeGreaterThan(hostSize(0.5, 12, 'small')); });
  it('every theatre and every great war can be opened and played for three turns', () => {
    for (const t of THEATRES) {
      const y = Math.max(t.from, -218), foe = PROVINCES[t.province].enemies.find((e) => t.foe.test(e)); expect(foe, t.province).toBeTruthy();
      const s = man({ prov: t.province, foe: foe!, year: Math.min(y, 300), legions: 3 }); expect(offered(s), `${t.province} ${foe} ${whyNoMap(s)}`).toBe(true); openWar(s);
      for (let k = 0; k < 3 && s.vita && s.vita.c.phase !== 'over'; k++) turn(s);
      expect(s.gameOver).toBeFalsy(); expect(Math.abs(warOf(s)?.progress ?? 0)).toBeLessThanOrEqual(100);
    }
  });
  it('the campaign\'s own actions wait, and come back with the war', () => {
    const s = man(SCORDISCI), shown = () => ACTIONS.filter((a) => ['give_battle', 'campaign_march', 'levy_auxiliaries'].includes(a.id) && actionShown(s, a)).length; expect(shown()).toBe(3); openWar(s); expect(shown()).toBe(0); leaveRest(s); expect(shown()).toBe(3);
    performAction(s, 'campaign_march'); expect(s.player.command!.campaign!.advance).toBeGreaterThan(0);
  });
});

describe('the way back', () => {
  it('a small war won is won as any war is; lost, it is lost with the same disgrace', () => {
    const s = man(SCORDISCI), v = openWar(s)!; win(v.c); v.c.phase = 'over'; v.c.won = 0; v.c.how = 'map'; v.c.tally.won = 4; finishWar(s);
    expect(s.vita).toBeUndefined(); expect(warOf(s)).toBeUndefined(); expect(s.flags.wonWarAsCommander).toBe(1); expect(s.sflags.lastWonWar).toBe('macedonia'); expect(s.stats.battlesWon).toBeLessThanOrEqual(4);
    const t = man(SCORDISCI), u = openWar(t)!; player(t).dignitas = 100; u.c.phase = 'over'; u.c.won = 1; u.c.how = 'army'; finishWar(t); expect(warOf(t)).toBeUndefined(); expect(player(t).dignitas).toBe(70); expect(t.flags.wonWarAsCommander).toBeUndefined();
  });
  it('a great war won on the map has come to its last day, and is not over before it', () => {
    const s = man(MITH), v = openWar(s)!; expect(v.map.places.sinope).toBeTruthy(); win(v.c); v.c.phase = 'over'; v.c.won = 0; v.c.how = 'map'; finishWar(s);
    const w = warOf(s)!; expect(w).toBeTruthy(); expect(w.progress).toBe(90); expect(w.chapter).toBe(3); expect(s.sflags.hwc_mithridates_athens).toBeUndefined(); expect(s.player.command!.campaign!.wins).toBeGreaterThanOrEqual(2);
    const t = man(MITH), u = openWar(t)!; u.c.phase = 'over'; u.c.won = 1; u.c.how = 'army'; finishWar(t); expect(warOf(t)!.progress).toBe(-90); expect(t.vita).toBeUndefined();
  });
  it('Dacia keeps the rule of the Danube in a life, and after a save', () => {
    const s = man(DACIA); expect(mapKind(s, warOf(s))).toBe('great'); const v = openWar(s)!, reach = (c: Conquest) => near(c, 'ratiaria').map((x) => x.to), c = v.c;
    expect(warOf(s)!.hist).toBe('dacia'); const until = (cold: boolean) => { c.turn = 1; while (wintry(c) !== cold) c.turn++; }, summer = () => until(false); summer(); expect(reach(c)).not.toContain('drobeta'); until(true); expect(reach(c)).toContain('drobeta'); summer();
    const t = importSave(exportSave(s).slice()); t.vita!.map.id = t.vita!.c.war = `${v.map.id}b` as never; openMap(t); expect(reach(t.vita!.c)).not.toContain('drobeta'); expect(twistOf(t.vita!.c)).toBe(twistOf(c));
    fight(s, 4); expect(s.gameOver || s.vita || warOf(s) || s.sflags.lastWonWar).toBeTruthy();
  });
  it('the map of a great war is his copy: Conquest\'s own stays as it was', () => { const was = JSON.stringify(WARS), s = man(MITH); openWar(s); fight(s, 3); expect(JSON.stringify(WARS)).toBe(was); });
  it('ground lost and won again pays nothing: only what was never his before', () => {
    const s = man(SCORDISCI), v = openWar(s)!, c = v.c, his = held(c, 1).filter((k) => k !== seatOf(c, 1)), d0 = player(s).dignitas, m0 = s.player.money;
    c.towns[his[0]].owner = 0; c.towns[his[1]].owner = 0; c.tally.won = 9; settleUp(s); const d1 = player(s).dignitas, m1 = s.player.money, paid = v.paid; expect(paid).toBeGreaterThan(0); expect(d1).toBeGreaterThan(d0); expect(m1).toBeGreaterThan(m0);
    for (let k = 0; k < 6; k++) { c.towns[his[0]].owner = k % 2 ? 0 : 1; c.tally.won++; settleUp(s); } expect(player(s).dignitas).toBe(d1); expect(s.player.money).toBe(m1); expect(v.paid).toBe(paid);
    settleUp(s); settleUp(s); expect(player(s).dignitas).toBe(d1);
  });
  it('no victory without a battle, and never more of them than the road has steps', () => {
    const s = man(SCORDISCI), v = openWar(s)!; win(v.c); settleUp(s); expect(v.paid).toBe(0); v.c.tally.won = 50; settleUp(s); expect(v.paid).toBeLessThanOrEqual(4);
  });
  it('a defeat costs what a defeat costs, each time', () => { const s = man(SCORDISCI), v = openWar(s)!; player(s).dignitas = 200; v.c.tally.lost = 2; settleUp(s); expect(player(s).dignitas).toBeLessThanOrEqual(184); const d = player(s).dignitas; settleUp(s); expect(player(s).dignitas).toBe(d); });
  it('men lost there are lost here, a part of them; and none are ever gained', () => {
    const s = man(SCORDISCI), v = openWar(s)!, was = avgStrength(s.player.command!); for (const a of armiesOf(v.c, 0)) for (const u of a.units) u.men = 50; settleUp(s); const now = avgStrength(s.player.command!); expect(now).toBeLessThan(was - 15);
    for (const a of armiesOf(v.c, 0)) for (const u of a.units) u.men = 100; settleUp(s); expect(avgStrength(s.player.command!)).toBeLessThanOrEqual(was);
  });
  it('the map says how the war stands, and it is never over by what the map says alone', () => { const s = man(SCORDISCI), v = openWar(s)!; expect(standing(v)).toBe(0); win(v.c); expect(standing(v)).toBeGreaterThan(0.5); settleUp(s); expect(warOf(s)!.progress).toBeLessThan(100); for (const k of Object.keys(v.c.towns)) v.c.towns[k].owner = 1; expect(standing(v)).toBe(-1); settleUp(s); expect(warOf(s)!.progress).toBeGreaterThan(-100); });
  it('his silver goes one way, and only so much of it', () => {
    const s = man(SCORDISCI), v = openWar(s)!; let n = 0; const m = s.player.money; while (sendSilver(s)) n++; expect(n).toBe(SEND_TURN); expect(s.player.money).toBe(m - n * 8_000); expect(whyNoSilver(s)).toMatch(/turn/);
    for (let k = 0; k < 9; k++) { v.c.turn++; while (sendSilver(s)) n++; } expect(n).toBe(SEND_ALL); const left = s.player.money; leaveRest(s); expect(s.player.money).toBe(left);
  });
});

describe('time, and the wars that end while he is there', () => {
  it('the map goes by the months of the life: each winter comes once, and in winter', () => {
    const s = man(SCORDISCI), v = openWar(s)!, c = v.c, turns = Array.from({ length: 13 }, (_, i) => i + 1), first = s.month;
    for (const n of turns) expect(wintry(c, n), `turn ${n}`).toBe([10, 11, 0, 1].includes((first + (n - 1) * 2) % 12));
    /* from January: the end of one winter, and two whole ones */ expect(turns.filter((n) => wintry(c, n) && !wintry(c, n + 1)).length).toBe(3); expect(yearAt(c, 1)).toBe(s.year); expect(yearAt(c, 7)).toBe(addYears(s.year, 1));
    const m = structuredClone(v.map); m.id = 'vita:edge' as never; m.months = { at: 11, turn: 1, per: 2 }; lendWar(m); const e = { ...c, war: m.id }; expect([yearAt(e, 1), yearAt(e, 2)]).toEqual([-1, 1]); // 1 BC, and then AD 1
    for (let i = 0; i < 4 && s.vita; i++) { const t0 = c.turn; fight(s, 1); if (!s.vita || c.turn === t0 || s.vita.owe) break; expect(yearAt(c)).toBe(s.year); expect(wintry(c)).toBe([10, 11, 0, 1].includes(s.month)); }
  });
  it('a small war can be over before turn 7, which no war of Conquest is', () => {
    const s = man(SCORDISCI), c = openWar(s)!.c; expect(firmOf(c)).toBe(0); expect(firmOf(newConquest('hannibal', 0, 'even', 3))).toBe(7);
    for (const k of Object.keys(c.towns)) if (k !== seatOf(c, 1)) c.towns[k].owner = 0; c.turn = 3; take(c, 0, seatOf(c, 1)); expect([c.phase, c.won]).toEqual(['over', 0]);
  });
  it('a turn is two months, and the months are the life\'s own', () => {
    const s = man(SCORDISCI), v = openWar(s)!, at = s.stats.monthsPlayed; turn(s); if (s.vita) { expect(v.owe).toBe(PER); expect(pass(s)).toBe(PER); expect(s.stats.monthsPlayed - at).toBe(PER); expect(s.vita?.owe ?? 0).toBe(0); }
    // a month that he ends at home is one in which the enemy moves and he does not
    const t = man(SCORDISCI), u = openWar(t)!, n = u.c.turn; for (let k = 0; k < PER && t.vita; k++) { month(t); answer(t); } expect(u.c.turn).toBe(n + 1);
  });
  it('a save in the middle opens again, as it stood, and goes on the same', () => {
    const s = man(SCORDISCI); openWar(s); turn(s); pass(s); expect(s.vita).toBeTruthy(); const t = importSave(exportSave(s)); expect(t.version).toBe(SAVE_VERSION); expect(JSON.stringify(t.vita)).toBe(JSON.stringify(s.vita));
    const v = openMap(t) as Vita; expect(near(v.c, seatOf(v.c, 0)).length).toBeGreaterThan(0); expect(toWin(v.c)).toBe(6);
    openMap(s); turn(s); const a = JSON.stringify(s.vita?.c); openMap(t); turn(t); expect(JSON.stringify(t.vita?.c)).toBe(a);
    const u = man(MITH); openWar(u); openMap(u); expect(importSave(exportSave(u)).vita!.map.places.sinope).toBeTruthy();
  });
  it('an old save has none of it, and a life that never opens a map never does', () => { const s = man(SCORDISCI); for (let k = 0; k < 4; k++) { month(s); answer(s); } expect('vita' in s).toBe(false); });
  it('peace, a successor, the end of the year and his death each take the map away, and leave the war as it stood', () => {
    const peace = man(SCORDISCI); openWar(peace); peace.world.wars = peace.world.wars.filter((w) => w.id !== 'wx'); peace.player.command!.war = undefined; month(peace); expect(peace.vita).toBeUndefined();
    const next = man(SCORDISCI); openWar(next); turn(next); endCommand(next); if (next.vita) month(next); expect(next.vita).toBeUndefined();
    const year = man({ ...SCORDISCI, years: 0 }); openWar(year); let n = 0; while (year.vita && n++ < 30 && !year.gameOver) { answer(year); if (year.vita!.c.phase === 'over') break; month(year); if (year.player.command?.prorogued) year.player.command.untilYear = year.year; } expect(n).toBeLessThan(30);
    const dead = man(SCORDISCI); openWar(dead); playerDies(dead, 'of a fever'); answer(dead); if (!dead.gameOver) { month(dead); expect(dead.vita).toBeUndefined(); }
  });
  it('killed in the line on the map, he is dead', () => { const s = man(SCORDISCI), v = openWar(s)!, me = s.playerId; armiesOf(v.c, 0).find((a) => a.chief.general)!.chief.health = 0; settleUp(s); expect(s.vita).toBeUndefined(); expect(s.people[me].alive).toBe(false); });
  it('hurt in the line, he is hurt at home; and an officer who falls there is dead', () => {
    const s = man(SCORDISCI), v = openWar(s)!, h = player(s).health; armiesOf(v.c, 0).find((a) => a.chief.general)!.chief.health -= 20; settleUp(s); expect(player(s).health).toBe(h - 20);
    const b = armiesOf(v.c, 0).find((a) => !a.chief.general)!, id = v.chiefs[b.chief.name]; if (id) { b.chief = { name: 'A tribune', health: 100 }; settleUp(s); expect(s.people[id].alive).toBe(false); expect(v.fallen.length).toBe(1); }
  });
});

describe('never the better bargain', () => {
  it('the worse his odds, the less of the plunder he keeps; and a great war pays a smaller part than a small one', () => {
    const at = (k: Case) => openWar(man(k))!.share, long = at({ ...SCORDISCI, str: 65, legions: 2, sev: 1 }), fair = at({ ...SCORDISCI, str: 35, legions: 6, sev: 3 }); expect(long).toBeLessThan(fair); expect(long).toBeGreaterThan(0); expect(fair).toBeLessThanOrEqual(0.7);
    expect(at(MITH)).toBeLessThanOrEqual(0.5);
  });
  it('none of his armies but the first starts a day from the enemy\'s seat, and every army has its place', () => {
    for (const k of [{ prov: 'italia', foe: 'Hannibal of Carthage', str: 85, sev: 3, hist: 'hannibal', scenario: 'hannibal', year: -218 }, { prov: 'gallia_transalpina', foe: 'the Gallic tribes', str: 72, sev: 3, hist: 'gaul', scenario: 'catiline', year: -58 }, DACIA, MITH, SCORDISCI]) for (const legions of [2, 6, 9]) {
      const c = openWar(man({ ...k, legions }))!.c, his = seatOf(c, 1); for (const a of c.armies) expect(c.towns[a.at], `${k.foe} ${legions}`).toBeTruthy(); expect(new Set(c.armies.map((a) => a.at)).size).toBe(c.armies.length);
      if (k.hist === 'hannibal') expect(armiesOf(c, 0).slice(1).some((a) => near(c, a.at).some((y) => y.to === his))).toBe(false);
    }
  });
  // the ordinary way of the same war, by the bot of fx8b_cq/both.ts, is measured at length by hand; here is the ceiling that it is held under
  it('a sound head wins most of its wars there, not all, and brings home less than the ordinary way\'s four victories', () => {
    const N = 10, l = Array.from({ length: N }, (_, i) => { const s = man(SCORDISCI, i * 7919 + 3), d = player(s).dignitas, m = s.stats.monthsPlayed; openWar(s); fight(s); return { won: s.sflags.lastWonWar === 'macedonia' && !warOf(s), d: player(s).dignitas - d, m: s.stats.monthsPlayed - m, wins: s.stats.battlesWon }; });
    expect(l.filter((x) => x.won).length).toBeGreaterThanOrEqual(6); for (const x of l) expect(x.wins).toBeLessThanOrEqual(4); expect(l.reduce((a, x) => a + x.d, 0) / N).toBeLessThan(90); expect(l.reduce((a, x) => a + x.m, 0) / N).toBeGreaterThanOrEqual(5);
  });
  it('month by month is what it is until he says otherwise, and the fights go by the life\'s own column', () => {
    expect(DEFAULT_PREFS.wars ?? 'months').toBe('months'); expect(wayIn({ ...DEFAULT_PREFS, each: { siege: 'settle' }, eachWar: { siege: 'play' } }, 'siege')).toBe('settle');
  });
});
