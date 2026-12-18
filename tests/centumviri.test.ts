import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { briefOdds, CLAQUE_COST, CLAQUE_EDGE, centumviriMonthly, claqueHired, FEE, greatOdds } from '../src/engine/centumviri';
import type { GameState } from '../src/engine/types';

function game(scenario: string, seed = 451): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario });
  s.pending = []; s.player.inRome = true; s.player.money = 20_000;
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 30; pc.stats.oratory = 10; pc.stats.learning = 8; pc.traits = []; pc.health = 90;
  return s;
}
const drive = (s: GameState, n = 6000) => { for (let k = 0; k < n && !s.pending.length; k++) centumviriMonthly(s); return s.pending.shift(); };
const pid = (s: GameState) => s.playerId;

it('an advocate is brought a querela before the Hundred Men; the verdict pays in friends or costs a little', () => {
  const s = game('trajan');
  const ev = drive(s)!;
  expect(ev.eventId).toBe('centumviri_brief');
  const fam = s.families[String(ev.ctx.fam)];
  expect(fam && !fam.isPlayer).toBe(true);
  const before = { won: s.flags.casesWon ?? 0, dig: s.people[pid(s)].dignitas, rel: fam.relation, clients: s.player.clients };
  const out = EVENTS.centumviri_brief.options[0].effect(s, ev.ctx);
  expect(s.flags[`cvCases_${pid(s)}`]).toBe(1);
  if ((s.flags.casesWon ?? 0) > before.won) {
    expect(s.people[pid(s)].dignitas).toBe(before.dig + 2);
    expect(s.player.clients).toBe(before.clients + 2);
    expect(fam.relation).toBe(Math.min(100, before.rel + 8));
    expect(s.flags[`cvWins_${pid(s)}`]).toBe(1);
  } else {
    expect(s.people[pid(s)].dignitas).toBe(Math.max(0, before.dig - 1));
    expect(out).toMatch(/uphold|break the will|leave his money/);
  }
});

it('the lex Cincia forbids a fee in the Republic; under Claudius\' cap the fee is paid whatever the verdict', () => {
  const r = game('social');
  const ev = drive(r)!;
  expect(ev.eventId).toBe('centumviri_brief');
  expect(EVENTS.centumviri_brief.options[1].blocked!(r, ev.ctx)).toMatch(/lex Cincia/);
  expect(EVENTS.centumviri_brief.options[0].blocked).toBeUndefined();
  const s = game('trajan');
  const ev2 = drive(s)!;
  expect(EVENTS.centumviri_brief.options[1].blocked!(s, ev2.ctx)).toBeNull();
  const money = s.player.money;
  EVENTS.centumviri_brief.options[1].effect(s, ev2.ctx);
  expect(s.player.money).toBe(money + FEE);
});

it('a hired claque lifts the next case by its edge, and is spent on it', () => {
  const s = game('trajan', 452);
  s.flags[`cvCases_${pid(s)}`] = 1;
  s.people[pid(s)].stats.oratory = 6; // well below the 95% cap
  let ev = drive(s)!;
  for (let k = 0; k < 40 && ev.eventId !== 'centumviri_claque'; k++) { delete s.flags.cvAt; ev = drive(s)!; }
  expect(ev.eventId).toBe('centumviri_claque');
  const plain = briefOdds(s);
  const money = s.player.money;
  EVENTS.centumviri_claque.options[0].effect(s, ev.ctx);
  expect(s.player.money).toBe(money - CLAQUE_COST);
  expect(claqueHired(s)).toBe(true);
  expect(briefOdds(s)).toBeCloseTo(plain + CLAQUE_EDGE, 5);
  // no second offer while one is hired; the next brief spends it
  delete s.flags.cvAt;
  let next = drive(s)!;
  for (let k = 0; k < 40 && next.eventId !== 'centumviri_brief'; k++) { delete s.flags.cvAt; next = drive(s)!; }
  expect(next.eventId).toBe('centumviri_brief');
  expect(EVENTS.centumviri_brief.options[0].hint!(s, next.ctx)).toMatch(/claque/);
  EVENTS.centumviri_brief.options[0].effect(s, next.ctx);
  expect(claqueHired(s)).toBe(false);
});

it('the great case before the four panels comes once a life, to a proven pleader, and a win may be published', () => {
  const s = game('trajan', 453);
  s.flags[`cvWins_${pid(s)}`] = 1; s.flags[`cvCases_${pid(s)}`] = 1; s.flags[`cvClaque_${pid(s)}`] = 1; // no claque offer
  s.people[pid(s)].stats.oratory = 25;
  let ev = drive(s)!;
  for (let k = 0; k < 60 && ev.eventId !== 'centumviri_attia'; k++) { delete s.flags.cvAt; ev = drive(s)!; }
  expect(ev.eventId).toBe('centumviri_attia');
  delete s.flags[`cvClaque_${pid(s)}`];
  expect(greatOdds(s)).toBe(0.95);
  const pop = s.player.popularity;
  EVENTS.centumviri_attia.options[0].effect(s, ev.ctx);
  if (s.pending[0]?.eventId === 'centumviri_publish') {
    expect(s.player.popularity).toBe(Math.min(100, pop + 5));
    const pub = s.pending.shift()!;
    const learning = s.people[pid(s)].stats.learning;
    const lines = s.player.houseHistory.length;
    EVENTS.centumviri_publish.options[0].effect(s, pub.ctx);
    expect(s.people[pid(s)].stats.learning).toBe(learning + 1);
    expect(s.player.houseHistory.length).toBe(lines + 1);
  }
  // once a life
  for (let k = 0; k < 200; k++) { delete s.flags.cvAt; s.pending = []; centumviriMonthly(s); expect(s.pending[0]?.eventId).not.toBe('centumviri_attia'); }
});

it('the court is gated by place, age, era and citizenship', () => {
  const away = game('trajan'); away.player.inRome = false;
  expect(drive(away, 3000)).toBeUndefined();
  const boy = game('trajan'); boy.people[pid(boy)].birthYear = boy.year - 16;
  expect(drive(boy, 3000)).toBeUndefined();
  const late = game('diocletian');
  expect(drive(late, 3000)).toBeUndefined();
  const early = game('gracchi');
  expect(drive(early, 3000)).toBeUndefined();
  const ally = game('trajan'); ally.flags.peregrinus = 1;
  expect(drive(ally, 3000)).toBeUndefined();
});

it('every option has a hint with its numbers, drawn without touching the dice', () => {
  const s = game('trajan', 454);
  const ev = drive(s)!;
  const ctx = { ...ev.ctx, name: 'Cornelia' };
  s.flags[`cvClaque_${pid(s)}`] = 1;
  for (const id of ['centumviri_brief', 'centumviri_claque', 'centumviri_attia', 'centumviri_publish']) {
    for (const o of EVENTS[id].options) {
      const rng = s.rng; const flags = JSON.stringify(s.flags);
      const h = o.hint!(s, ctx);
      expect(h).toMatch(/\d/);
      expect(s.rng).toBe(rng);
      expect(JSON.stringify(s.flags)).toBe(flags);
    }
    expect(EVENTS[id].options.some((o) => !o.blocked || !o.blocked(s, ctx))).toBe(true);
  }
});
