import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { DECLINE_OPINION, FREE_PIETAS, JOKE_FAIL_OPINION, SWORN_OPINION, WITNESS_FEE, apotheosisMonthly, jokeOdds } from '../src/engine/apotheosis';
import { rel } from '../src/engine/religionState';
import type { GameState } from '../src/engine/types';

/** An ex-praetor in Rome under Trajan, with the throne recorded. */
function setup(seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario: 'trajan' });
  const pc = s.people[s.playerId];
  pc.senator = true; pc.offices.push({ office: 'praetor', year: s.year - 2 });
  s.player.inRome = true; s.pending = [];
  apotheosisMonthly(s); // the hook records who holds the throne
  return s;
}
/** The Princeps dies (as the given man of history) and another senator succeeds. */
function succeed(s: GameState, hist?: string) {
  const old = s.people[s.princepsId!];
  old.alive = false;
  if (hist !== undefined) old.hist = hist;
  const heir = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.senator && p.id !== s.playerId && p.familyId !== s.playerFamilyId && p.familyId !== old.familyId)!;
  s.princepsId = heir.id; heir.opinion = 0;
  return heir;
}
const drive = (s: GameState, n = 200) => { for (let k = 0; k < n && !s.pending.length; k++) apotheosisMonthly(s); };

it('when a deified Princeps dies, the palace asks an ex-praetor to swear he saw him rise, and pays', () => {
  const s = setup();
  const heir = succeed(s); // Trajan, made a god by Hadrian
  s.pending = [{ eventId: 'imperial_succession', ctx: {} }];
  apotheosisMonthly(s); // the month of the death is full; the throne is still watched
  expect(s.sflags.apoDivus).toBeTruthy();
  s.pending = [];
  drive(s);
  expect(s.pending[0]?.eventId).toBe('apotheosis_witness');
  const ctx = s.pending[0].ctx;
  expect(ctx.name).toBe('Trajan');
  const ev = EVENTS.apotheosis_witness;
  expect(ev.valid!(s, ctx)).toBe(true);
  expect(ev.text(s, ctx)).toContain('Numerius Atticus');
  rel(s).pietas = 40;
  const money = s.player.money;
  const out = ev.options[0].effect(s, ctx);
  expect(s.player.money).toBe(money + WITNESS_FEE);
  expect(heir.opinion).toBe(SWORN_OPINION);
  expect(rel(s).pietas).toBe(34);
  expect(out).toContain('+250k denarii');
  expect(s.player.houseHistory.at(-1)).toContain('Divus Trajan');
  // the free oath needs a name for piety
  expect(ev.options[1].blocked!(s, ctx)).toContain(String(FREE_PIETAS));
  rel(s).pietas = 60;
  expect(ev.options[1].blocked!(s, ctx)).toBeNull();
});

it('a Christian senator cannot take the oath; declining or joking always remains', () => {
  const s = setup(11);
  const heir = succeed(s, 'octavian');
  drive(s);
  const ctx = s.pending[0].ctx;
  expect(ctx.hist).toBe('octavian');
  const ev = EVENTS.apotheosis_witness;
  expect(ev.text(s, ctx)).toContain('Livia');
  rel(s).cults.push('christ');
  expect(ev.text(s, ctx)).toContain('You are a Christian');
  expect(ev.options[0].blocked!(s, ctx)).toContain('Christian');
  expect(ev.options[1].blocked!(s, ctx)).toContain('Christian');
  expect(ev.options[2].blocked).toBeUndefined();
  expect(ev.options[3].blocked).toBeUndefined();
  const out = ev.options[2].effect(s, ctx);
  expect(out).toContain('Numerius Atticus');
  expect(heir.opinion).toBe(DECLINE_OPINION);
  // the joke: the hint's odds are the effect's odds; either way the decline costs his favour first
  heir.opinion = 0;
  expect(ev.options[3].hint!(s, ctx)).toContain(`${Math.round(jokeOdds(s) * 100)}%`);
  ev.options[3].effect(s, ctx);
  expect([DECLINE_OPINION, DECLINE_OPINION + JOKE_FAIL_OPINION]).toContain(heir.opinion);
});

it('no witness for an emperor history did not deify, for a man below praetorian rank, or outside Rome', () => {
  const s = setup(5);
  succeed(s, 'domitian');
  drive(s);
  expect(s.pending.length).toBe(0);
  expect(s.sflags.apoDivus).toBeUndefined();

  const t = setup(6);
  const pc = t.people[t.playerId];
  pc.offices = pc.offices.filter((o) => o.office !== 'praetor');
  succeed(t);
  drive(t);
  expect(t.pending.length).toBe(0);

  const u = setup(8);
  u.player.inRome = false;
  succeed(u);
  drive(u);
  expect(u.pending.length).toBe(0);
  // the funeral passes: seven months on, the chance is gone even back in Rome
  u.stats.monthsPlayed += 7; u.player.inRome = true;
  drive(u);
  expect(u.pending.length).toBe(0);
  expect(u.sflags.apoDivus).toBeUndefined();
});

it('a man of no history is made a god only by an heir of his own house', () => {
  const s = setup(9);
  const old = s.people[s.princepsId!];
  old.alive = false; delete old.hist;
  const son = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId && p.familyId !== s.playerFamilyId)!;
  son.familyId = old.familyId;
  s.princepsId = son.id;
  drive(s);
  expect(s.pending[0]?.eventId).toBe('apotheosis_witness');
});

it('every option states its numbers', () => {
  const s = setup(3);
  succeed(s);
  drive(s);
  for (const o of EVENTS.apotheosis_witness.options) {
    expect(o.hint).toBeTruthy();
    expect(o.hint!(s, s.pending[0].ctx)).toMatch(/\d/);
    expect(o.hint!(s, {})).toMatch(/\d/);
  }
  expect(EVENTS.apotheosis_witness.text(s, {})).toBeTruthy();
});
