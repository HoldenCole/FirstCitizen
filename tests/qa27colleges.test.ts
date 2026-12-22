import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { dictatorMonthly } from '../src/engine/dictator';
import { inaugurate } from '../src/engine/elections';
import { botMonth } from '../src/sim/bots';
import { player, shortName, yearsBetween } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const game = (seed: number, scenario: string): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario });
const linesSince = (s: GameState, n: number) => s.log.slice(n).map((l) => l.text);
const emptySeats = (s: GameState, keep: number) => {
  const all = s.magistrates.consul ?? [];
  for (const id of all.slice(keep)) s.people[id].currentOffice = undefined;
  s.magistrates.consul = all.slice(0, keep);
};

it('one empty consulship is filled at an election held by the surviving consul; only two empty seats call an interrex', () => {
  const s = game(271, 'gracchi');
  s.flags.fasti_drift = 1; // off history's rails: on them the dice elect no suffect the records do not know (R541)
  s.month = 3;
  emptySeats(s, 1);
  player(s).senator = true;
  let n = s.log.length;
  dictatorMonthly(s);
  expect(s.pending.some((e) => e.eventId === 'interregnum')).toBe(false);
  expect(s.magistrates.consul!.length).toBe(2);
  const line = linesSince(s, n).find((t) => /suffect consul/.test(t))!;
  expect(line).toMatch(/held by his colleague|You hold the election/);
  expect(line).not.toMatch(/interrex/);
  const [a, b] = s.magistrates.consul!.map((id) => s.people[id].nomen);
  expect(a).not.toBe(b); // no colleague from the same gens

  // both seats empty: a senator in Rome is called to the interregnum
  const t = game(272, 'gracchi');
  t.month = 3;
  emptySeats(t, 0);
  player(t).senator = true;
  expect(t.player.soldier).toBeFalsy();
  dictatorMonthly(t);
  expect(t.pending.some((e) => e.eventId === 'interregnum')).toBe(true);

  // a man outside the Senate hears afterwards that an interrex filled both seats
  const u = game(273, 'gracchi');
  u.flags.fasti_drift = 1;
  u.month = 3;
  emptySeats(u, 0);
  player(u).senator = false;
  n = u.log.length;
  dictatorMonthly(u);
  expect(u.magistrates.consul!.length).toBe(2);
  expect(linesSince(u, n).filter((t) => /suffect consul under an interrex/.test(t)).length).toBe(2);
});

it('no college of consuls or censors the comitia return shares a gens, and no man is consul again within ten years', () => {
  const bad: string[] = [];
  let polls = 0;
  for (const seed of [281, 282, 283]) {
    const s = game(seed, 'gracchi');
    const years = new Map<string, Set<number>>();
    const seen = new Set<object>(s.log);
    for (let i = 0; i < 12 * 30 && !s.gameOver; i++) {
      botMonth(s, 'careerist');
      // the poll as the comitia returned it (holdElections logs it as soon as runElection has picked the winners; a seat
      // changed afterwards by a canvass, engine/suffragium.ts or kinAmbitions.ts, is not the poll)
      for (const l of s.log) {
        if (seen.has(l)) continue;
        seen.add(l);
        const m = /^The (?:consuls|censors) elected for next year: (.+) and (.+)\.$/.exec(l.text);
        if (!m) continue;
        polls++;
        const [p, q] = [m[1], m[2]].map((n) => Object.values(s.people).find((x) => x.alive && shortName(x) === n));
        if (p && q && p.id !== s.playerId && q.id !== s.playerId && p.nomen === q.nomen && !(p.hist && q.hist)) bad.push(`${seed} ${l.year} ${l.text}`);
      }
      for (const id of s.magistrates.consul ?? []) {
        if (!years.has(id)) years.set(id, new Set());
        years.get(id)!.add(s.year);
      }
    }
    for (const [id, set] of years) {
      const p = s.people[id];
      if (!p || p.hist || id === s.playerId || id === s.princepsId || p.offices.some((o) => o.office === 'princeps')) continue;
      const ys = [...set].sort((x, y) => x - y);
      for (let k = 1; k < ys.length; k++) if (yearsBetween(ys[k - 1], ys[k]) < 10) bad.push(`${seed} ${p.nomen} consul in ${ys[k - 1]} and ${ys[k]}`);
    }
  }
  expect(polls).toBeGreaterThan(30);
  expect(bad).toEqual([]);
}, 120_000);

it('from 12 BC the tribes never elect a Pontifex Maximus: the robe waits for the next man on the throne', () => {
  const tribes = (s: GameState) => s.log.some((l) => /tribes elect .*Pontifex Maximus/.test(l.text));
  for (const scenario of ['nero', 'decius']) {
    // an empty throne and an empty priesthood at the turn of the year
    const s = game(291, scenario);
    if (s.princepsId) s.people[s.princepsId].alive = false;
    s.magistrates.pontifex_maximus = [];
    s.electedNext = {};
    inaugurate(s);
    expect(tribes(s)).toBe(false);
    expect(s.magistrates.pontifex_maximus ?? []).toEqual([]);
    // and some years of play
    const t = game(292, scenario);
    for (let i = 0; i < 12 * 6 && !t.gameOver; i++) {
      botMonth(t, 'careerist');
      expect(tribes(t), `${scenario} ${t.year}`).toBe(false);
    }
  }
  // before 12 BC the tribes still choose him
  const r = game(293, 'gracchi');
  r.magistrates.pontifex_maximus = [];
  r.electedNext = {};
  inaugurate(r);
  expect(tribes(r)).toBe(true);
}, 60_000);
