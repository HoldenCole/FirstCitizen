// The Circus is played (engine/quadrigae.ts, ui/circusGame.tsx).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { ACTIONS, actionBlocked, performAction } from '../src/engine/actions';
import { createNewGame } from '../src/engine/newgame';
import { exportSave, importSave } from '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { circusMonthly } from '../src/engine/circus';
import { settleTold } from '../src/engine/race';
import { deedsAt } from '../src/engine/ring';
import * as Q from '../src/engine/quadrigae';
import { sampleGame } from '../src/engine/samples';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

function game(scenario = 'trajan', seed = 3, more: object = {}): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario, ...more } as never);
  s.pending = []; s.plays = 1; s.player.money = 60000; s.player.inRome = true; s.month = 5; s.player.actionsLeft = 3;
  if (!(more as { ward?: 1 }).ward) player(s).birthYear = s.year - 30;
  return s;
}
const later = (s: GameState, k: number) => { s.stats.monthsPlayed++; s.month = k % 12; };
/** a day begun, with a colour on and the gates about to open */
function gates(s: GameState): Q.Day { const d = Q.openCircus(s); if (d.phase === 'cloth') Q.wear(s, Q.companies(s.year)[0]); Q.before(s, 'sit', 0); return s.circus!.day!; }
const words = (t: string) => t.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;

describe('the race', () => {
  it('is seven laps, ends with one winner, and is honest with the money', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const s = game('trajan', seed), d = gates(s), had = s.player.money;
      let out = 0;
      for (let lap = 0; lap < Q.LAPS; lap++) {
        const live = d.teams.findIndex((t) => t.out === undefined), a: Q.Act = lap === 1 || lap === 3 ? { k: 'bet', t: live } : lap === 5 && d.bets.length && d.teams[d.bets[0].t].out === undefined ? { k: 'sell', t: d.bets[0].t } : { k: 'watch', t: live };
        const m0 = s.player.money; expect(Q.lapWith(s, a)).toBe(true);
        if (a.k === 'bet') { expect(m0 - s.player.money).toBeGreaterThanOrEqual(d.phase === 'over' ? -1e9 : d.unit); out += d.unit; }
      }
      expect(d.phase).toBe('over'); expect(d.lap).toBe(Q.LAPS); expect(d.teams[d.first!].out).toBeUndefined(); expect(out).toBeGreaterThan(0);
      expect(s.player.money - had).toBe(d.net);
      expect(Q.lapWith(s, { k: 'shout' })).toBe(false);
    }
  });
  it('the crowd is about right, and the house keeps its part', () => {
    let sum = 0, hit = 0, back = 0, n = 0;
    for (let i = 0; i < 160; i++) { const s = game('trajan', i + 1); const d = gates(s); for (let k = 0; k < 3; k++) Q.lapWith(s, { k: 'shout' }); const t = d.odds.indexOf(Math.max(...d.odds)), p = d.odds[t], pay = Q.pays(s, d, t);
      expect(d.odds.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 1); while (d.phase === 'run') Q.lapWith(s, { k: 'shout' }); const w = d.first === t; sum += p; hit += +w; back += w ? pay : 0; n++; }
    expect(Math.abs(sum - hit) / n).toBeLessThan(0.13);
    expect(back / n).toBeLessThan(1.15); expect(back / n).toBeGreaterThan(0.65);
  }, 60000);
  it('a crack in the wheel and a cut at the post are dearer than clean sand', () => {
    const run: Q.Plan = { go: 'run', post: 'even' };
    expect(Q.fallOf(3, 0, { go: 'run', post: 'cut' })).toBeGreaterThan(Q.fallOf(3, 0, run));
    expect(Q.fallOf(3, 2, run)).toBeGreaterThan(Q.fallOf(3, 0, run)); expect(Q.fallOf(1, 0, { go: 'run', post: 'cut' })).toBeGreaterThan(Q.fallOf(5, 0, { go: 'run', post: 'cut' }));
  });
  it('your own driver does what you signal', () => {
    const s = game(); Q.openCircus(s); if (s.circus!.day!.phase === 'cloth') Q.wear(s, 'green');
    const d = s.circus!.day!, t = d.teams.findIndex((x) => Q.driver(s, x).co === 'green'), had = s.player.money;
    expect(Q.before(s, 'back', t)).toBe(true); expect(had - s.player.money).toBe(Q.BACKING); if (d.phase === 'before') Q.before(s, 'sit', t);
    expect(Q.myTeam(s, d)).toBe(t); const w = d.teams[t].wind; Q.lapWith(s, { k: 'sign', how: 'whip' }); expect(d.teams[t].did!.go).toBe('whip'); expect(d.teams[t].wind).toBeLessThan(w - 15);
    if (d.teams[t].out === undefined) { Q.lapWith(s, { k: 'sign', how: 'hold' }); expect(d.teams[t].did!.go).toBe('hold'); }
  });
  it('is the same race from the same save, and is kept in it', () => {
    const s = game(); gates(s); Q.lapWith(s, { k: 'shout' }); const b = importSave(exportSave(s)); expect(b.circus).toEqual(s.circus);
    for (const g of [s, b]) while (g.circus!.day!.phase === 'run') Q.lapWith(g, { k: 'shout' }); expect(b.circus).toEqual(s.circus);
  });
});

describe('the men and the horses', () => {
  it('are few, are remembered, grow old, and are replaced', () => {
    const s = game(), first = Q.stable(s).men.map((d) => d.id); expect(first).toHaveLength(8);
    s.year += 1; const next = Q.stable(s).men.map((d) => d.id); expect(next.filter((x) => first.includes(x)).length).toBeGreaterThanOrEqual(5);
    s.year += 30; const men = Q.stable(s).men; expect(men).toHaveLength(8); expect(men.some((d) => first.includes(d.id))).toBe(false); expect(new Set(men.map((d) => d.name)).size).toBe(8);
    for (const d of men) expect(s.year - d.born).toBeLessThan(50);
  });
  it('a man who comes often learns how they drive', () => {
    const s = game(); let known = 0; for (let k = 0; k < 9; k++) { later(s, k); gates(s); while (s.circus!.day!.phase === 'run') Q.lapWith(s, { k: 'watch', t: s.circus!.day!.teams.findIndex((t) => t.out === undefined) }); Q.closeCircus(s); expect(s.circus!.day).toBeUndefined(); known = s.circus!.men.filter(Q.known).length; if (!k) expect(known).toBeLessThan(4); }
    expect(known).toBeGreaterThan(2);
  });
  it('and no colour is named before it was worn', () => {
    expect(Q.companies(-218)).not.toContain('red'); expect(Q.companies(-218)).not.toContain('green'); expect(Q.companies(-60)).toEqual(['red', 'white']); expect(Q.companies(98)).toEqual(['green', 'blue', 'red', 'white']);
    const s = game('hannibal'), d = Q.openCircus(s); expect(d.phase).toBe('before'); expect(d.teams).toHaveLength(4); expect(d.great).toBeFalsy();
  });
});

describe('in the city', () => {
  it('is open once a month, and then no old window tells it', () => {
    const s = game(), a = ACTIONS.find((x) => x.id === 'go_races')!; expect(actionBlocked(s, a)).toBeNull();
    const deed = deedsAt(s, 'circus').find((x) => x.id === 'go_races')!; expect(deed.pick).toBe(false);
    Q.openCircus(s); Q.settleRace(s); Q.closeCircus(s); expect(actionBlocked(s, a)).toBeTruthy(); s.stats.monthsPlayed++; expect(actionBlocked(s, a)).toBeNull();
    const ev = EVENTS.chariot_races; expect(ev.weight!(s)).toBe(0); for (let i = 0; i < 60; i++) circusMonthly(s); expect(s.pending.filter((p) => /race|circus_day/.test(p.eventId))).toEqual([]);
  });
  it('can be settled at once, played or told', () => {
    const s = game(); Q.openCircus(s); Q.settleRace(s); expect(s.circus!.day!.phase).toBe('over'); expect(s.circus!.day!.end!.text).toMatch(/\d/);
    const b = game(); delete b.plays; const o = ACTIONS.find((x) => x.id === 'go_races')!.arg!.options(b)[1]; performAction(b, 'go_races', o.value); const t = settleTold(b); expect(t.length).toBeGreaterThan(10); expect(b.pending).toEqual([]); expect(b.circus).toBeUndefined();
  });
  it('a boy goes for nuts, and only when it is played', () => {
    const s = game('trajan', 3, { ward: 1, startAge: 12 }), a = ACTIONS.find((x) => x.id === 'go_races')!, had = s.player.money;
    expect(a.visible!(s)).toBe(true); expect(actionBlocked(s, a)).toBeNull();
    const d = Q.openCircus(s); expect(d.nuts).toBe(true); expect(Q.offers(s, d, 0).map((o) => o.k)).not.toContain('bribe'); Q.before(s, 'sit', 0); Q.lapWith(s, { k: 'bet', t: 0 }); Q.settleRace(s); expect(s.player.money).toBe(had);
    delete s.plays; expect(a.visible!(s)).toBe(false);
  });
  it('says little', () => {
    for (let seed = 1; seed < 9; seed++) { const s = game(seed % 2 ? 'trajan' : 'catiline', seed); Q.openCircus(s); if (s.circus!.day!.phase === 'cloth') Q.wear(s, 'red'); const d = s.circus!.day!;
      for (const o of Q.offers(s, d, 1)) { expect(words(o.name)).toBeLessThanOrEqual(7); expect(words(o.terms), o.terms).toBeLessThanOrEqual(12); }
      Q.before(s, 'sit', 0); while (d.phase === 'run') { Q.lapWith(s, { k: 'shout' }); for (const x of d.says) expect(words(x), x).toBeLessThanOrEqual(12); } }
  });
  it('can be tried from the title', () => { const s = sampleGame('circus', 4)!; expect(s.circus!.day!.phase).toBe('before'); expect(s.circus!.men.filter(Q.known)).toHaveLength(4); });
});
