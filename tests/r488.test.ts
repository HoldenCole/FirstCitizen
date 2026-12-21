// R488: taken at sea. In the pirates' years (100–67 BC, worst from 75 BC to Pompey's sweep) and the Gothic sea raids
// (AD 256–268, by coast), a crossing to a province or on a season abroad can fall to raiders, once in a life, at a chance
// the season's destinations state; the pirates' scene (pay, bargain, the bold promise, the cities of the coast), the
// promise kept from Miletus, and the Goths' scene (ransom, flight, the bishop's collection) each do what their hints say.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { PRAEDO, askOf, markTakenAtSea, seaRaidLine, seaRaidOdds, seaRaidScene, takenAtSea } from '../src/engine/praedones';
import { placeAt } from '../src/engine/iterVitae';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const game = (scenario: string, seed = 7): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario } as never);
  s.pending = []; s.log = [];
  return s;
};
const at = (s: GameState, year: number, month = 4): GameState => { s.year = year; s.month = month; return s; };
const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
/** The scene queued with a ctx as seaRaidScene builds it, resolved with one option; the state after and the text. */
function play(s0: GameState, eventId: string, ctx: Record<string, string | number>, option: number): { s: GameState; out: string } {
  const s = clone(s0);
  s.pending = [{ eventId, ctx }];
  const out = resolveEvent(s, option);
  return { s, out };
}

describe('R488: the raiders\' years and seas', () => {
  it('states the chance by year and sea', () => {
    const s = game('social');
    expect(seaRaidOdds(at(s, -70), 'asia')).toBe(PRAEDO.peak);
    expect(seaRaidOdds(at(s, -70), 'hispania_citerior')).toBe(PRAEDO.peak);
    expect(seaRaidOdds(at(s, -90), 'asia')).toBe(PRAEDO.eastBefore);
    expect(seaRaidOdds(at(s, -90), 'pontus')).toBe(PRAEDO.eastBefore);
    expect(seaRaidOdds(at(s, -90), 'hispania_citerior')).toBe(PRAEDO.westBefore);
    expect(seaRaidOdds(at(s, -67, 1), 'asia')).toBe(PRAEDO.peak);
    expect(seaRaidOdds(at(s, -67, 6), 'asia')).toBe(0);
    expect(seaRaidOdds(at(s, -60), 'asia')).toBe(0);
    expect(seaRaidOdds(at(s, -141), 'asia')).toBe(0); // R502: the Cilicians' first years (140–101 BC) are thrown too, at 2%
    expect(seaRaidOdds(at(s, 260), 'asia')).toBe(PRAEDO.goths);
    expect(seaRaidOdds(at(s, 260), 'athens')).toBe(0);
    expect(seaRaidOdds(at(s, 267), 'athens')).toBe(PRAEDO.goths);
    expect(seaRaidOdds(at(s, 260), 'aegyptus')).toBe(0);
    expect(seaRaidOdds(at(s, 300), 'asia')).toBe(0);
    expect(seaRaidLine(at(s, -70), 'asia')).toBe(' The pirates own the sea: 10% that a crossing falls to them.');
    expect(seaRaidLine(at(s, 260), 'asia')).toMatch(/^ The Goths' ships are on the sea: 8%/);
    expect(seaRaidLine(at(s, -60), 'asia')).toBe('');
  });

  it('takes a man once in his life, and his heir afresh', () => {
    const s = at(game('social'), -70);
    let hits = 0, first: ReturnType<typeof seaRaidScene>;
    for (let i = 0; i < 400; i++) { const r = seaRaidScene(s, 'asia', 'Asia'); if (r) { hits++; first ??= r; } }
    expect(hits).toBe(1);
    expect(first!.eventId).toBe('praedo_capti');
    expect(first!.ctx.town).toBe('Pharmacussa');
    expect(first!.ctx.ask).toBe(askOf(s));
    expect(placeAt(String(first!.ctx.town), -70)).toBeDefined();
    s.people['heir-of-the-house'] = { ...player(s), id: 'heir-of-the-house' };
    s.playerId = 'heir-of-the-house';
    let again = 0;
    for (let i = 0; i < 400; i++) if (seaRaidScene(s, 'cilicia', 'Cilicia')) again++;
    expect(again).toBe(1);
    // a man taken on his student's crossing (engine/peregrinatio.ts) is not taken again
    const student = at(game('social'), -70);
    markTakenAtSea(student);
    expect(takenAtSea(student)).toBe(true);
    for (let i = 0; i < 400; i++) expect(seaRaidScene(student, 'asia', 'Asia')).toBeUndefined();
    // the Goths take him to their camp by Chalcedon, or below Athens with the Heruli
    const g = at(game('decius'), 258);
    let goth: ReturnType<typeof seaRaidScene>;
    for (let i = 0; i < 400 && !goth; i++) goth = seaRaidScene(g, 'asia', 'Asia');
    expect(goth!.eventId).toBe('praedo_gothi');
    expect(goth!.ctx.town).toBe('Chalcedon');
    expect(placeAt('Chalcedon', 258)).toBeDefined();
  });

  it('the ransom is a fifth of his purse, within its bounds', () => {
    const s = game('social');
    s.player.money = 2000; player(s).senator = false;
    expect(askOf(s)).toBe(1500);
    s.player.money = 50_000;
    expect(askOf(s)).toBe(10_000);
    s.player.money = 500_000;
    expect(askOf(s)).toBe(20_000);
    s.player.money = 2000; player(s).senator = true;
    expect(askOf(s)).toBe(5000);
  });
});

describe('R488: the scenes do what their hints say', () => {
  const base = (): GameState => { const s = at(game('social'), -72); s.player.money = 50_000; return s; };
  const ctx = { to: 'Asia', camp: 'the island of Pharmacussa, off Miletus', town: 'Pharmacussa', ask: 10_000, p: 10 };

  it('every option of every scene has a hint with a number, and no broken text', () => {
    const s = base();
    for (const id of ['praedo_capti', 'praedo_ultio', 'praedo_gothi']) {
      const e = EVENTS[id];
      const c = { ...ctx, paid: 15_000 };
      expect(e.text(s, c)).not.toMatch(/undefined|NaN/);
      for (const o of e.options) {
        const hint = typeof o.hint === 'function' ? o.hint(s, c) : o.hint;
        expect(hint, `${id} ${o.label}`).toMatch(/\d/);
      }
    }
    expect(EVENTS.praedo_capti.text(s, ctx)).toMatch(/One crossing in 10 falls to them/);
  });

  it('paying: the price, the stress, the house\'s record and the map of a life', () => {
    const { s, out } = play(base(), 'praedo_capti', ctx, 0);
    expect(s.player.money).toBe(40_000);
    expect(out).toMatch(/forty days/);
    expect(s.player.houseHistory.at(-1)).toMatch(/was taken at sea by pirates, and ransomed/);
    expect(s.player.journeys?.some((j) => j.what === 'captive' && j.place === 'Pharmacussa')).toBe(true);
    // he cannot pay what he has not got
    const poor = base(); poor.player.money = 5000;
    poor.pending = [{ eventId: 'praedo_capti', ctx }];
    expect(EVENTS.praedo_capti.options[0].blocked?.(poor, ctx)).toMatch(/cannot raise 10,000 denarii/);
  });

  it('the bold promise costs half again, wins Dignitas, and queues the promise kept', () => {
    const s0 = base();
    const dig = player(s0).dignitas;
    const { s } = play(s0, 'praedo_capti', ctx, 2);
    expect(s.player.money).toBe(35_000);
    expect(player(s).dignitas).toBe(Math.min(100, dig + PRAEDO.boldDig));
    expect(s.pending.some((e) => e.eventId === 'praedo_ultio' && e.ctx.paid === 15_000)).toBe(true);
  });

  it('the promise kept: the ships cost, and a win brings the ransom back', () => {
    const s0 = base();
    let won = 0, lost = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const t = clone(s0); t.rng = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'social' } as never).rng;
      const { s } = play(t, 'praedo_ultio', { camp: ctx.camp, paid: 15_000 }, 0);
      if (s.player.money === 50_000 - PRAEDO.ultioCost + 15_000) won++;
      else { expect(s.player.money).toBe(50_000 - PRAEDO.ultioCost); lost++; }
    }
    expect(won).toBeGreaterThan(0);
    expect(lost).toBeGreaterThan(0);
    const { s } = play(s0, 'praedo_ultio', { camp: ctx.camp, paid: 15_000 }, 1);
    expect(s.player.money).toBe(50_000);
  });

  it('the Goths: ransom, flight and the bishop\'s collection', () => {
    const g = at(game('decius'), 258); g.player.money = 50_000;
    const gctx = { to: 'Asia', camp: 'the raiders\' camp on the shore by Chalcedon, among their beached long ships', town: 'Chalcedon', ask: 10_000, p: 8 };
    expect(play(g, 'praedo_gothi', gctx, 0).s.player.money).toBe(40_000);
    expect(play(g, 'praedo_gothi', gctx, 2).s.player.money).toBe(50_000 - 10_000 * PRAEDO.bishopShare);
    const fled = play(g, 'praedo_gothi', gctx, 1).s.player.money;
    expect([50_000, 40_000]).toContain(fled);
    expect(EVENTS.praedo_gothi.text(g, gctx)).toMatch(/Goths and Borani/);
  });

  it('the season abroad states the chance on its sea destinations', () => {
    const s = at(game('social'), -70);
    player(s).birthYear = -100; s.player.money = 100_000;
    const season = ACTIONS.find((a) => a.id === 'abroad_season')!;
    const opts = season.arg!.options(s);
    const rhodes = opts.find((o) => o.value === 'rhodes');
    expect(rhodes?.detail).toMatch(/The pirates own the sea: 10% that a crossing falls to them\./);
  });
});
