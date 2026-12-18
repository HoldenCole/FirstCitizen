import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { amicusMonthly, isAmicus } from '../src/engine/amicusCaesaris';
import { reigningPrinceps } from '../src/engine/court';

function friend(seed = 4) {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'nero' });
  s.pending = []; s.player.money = 200_000; s.player.inRome = true;
  const pr = reigningPrinceps(s)!;
  s.flags.amicus = 1; s.sflags.amicusOf = pr.id; pr.opinion = 30;
  return { s, pr };
}

it('a friend of Caesar is called to the salutation and tested at dinner', () => {
  const { s, pr } = friend();
  expect(isAmicus(s)).toBe(true);
  const seen = new Set<string>();
  for (let i = 0; i < 600; i++) {
    amicusMonthly(s); s.stats.monthsPlayed++;
    const e = s.pending.shift(); if (e) seen.add(e.eventId);
    pr.opinion = 30;
  }
  expect(seen.has('ac_salutatio')).toBe(true);
  expect(seen.has('ac_test')).toBe(true);
  const before = pr.opinion;
  EVENTS.ac_salutatio.options[0].effect(s, { pid: pr.id });
  expect(pr.opinion).toBe(before + 4);
});

it('when Caesar turns cold he renounces you; withdrawing ends the friendship, dying saves the estate', () => {
  const { s, pr } = friend(5);
  pr.opinion = -30;
  amicusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('ac_renuntiatio');
  const ctx = s.pending[0].ctx;
  const ev = EVENTS.ac_renuntiatio;
  expect(ev.valid!(s, ctx)).toBe(true);
  const snap = JSON.stringify(s);
  ev.options[1].effect(s, ctx);
  expect(isAmicus(s)).toBe(false);
  expect(pr.opinion).toBeGreaterThanOrEqual(-5);
  // the other road, from the same moment
  const t = JSON.parse(snap);
  const money = t.player.money; const oldId = t.playerId;
  EVENTS.ac_renuntiatio.options[2].effect(t, ctx);
  expect(t.people[oldId].alive).toBe(false);
  if (!t.gameOver) expect(t.player.money).toBe(money - Math.round(money * 0.1)); // only the funeral: nothing confiscated
});

it('an informer can be answered, and a new reign counts the old friends', () => {
  const { s, pr } = friend(6);
  const d = Object.values(s.people).find((p) => p.alive && p.senator && p.familyId !== s.playerFamilyId && p.id !== pr.id)!;
  d.opinion = -20;
  const text = EVENTS.ac_delator.text(s, { pid: pr.id, did: d.id });
  expect(text).toContain('maiestas');
  EVENTS.ac_delator.options[2].effect(s, { pid: pr.id, did: d.id });
  expect(s.player.money).toBeLessThan(200_000);
  // Caesar dies; his successor's court asks about you
  s.sflags.amicusOf = 'someone-dead';
  amicusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('ac_new_reign');
  EVENTS.ac_new_reign.options[0].effect(s, s.pending[0].ctx);
  expect(s.flags.amicus).toBeUndefined();
});

it('a failed plea is condemnation: exile and most of the estate, so dying first really does save it', () => {
  for (let seed = 10; seed < 40; seed++) {
    const { s, pr } = friend(seed);
    pr.opinion = -100; s.people[s.playerId].stats.oratory = 0;
    const m = s.player.money;
    EVENTS.ac_renuntiatio.options[0].effect(s, { pid: pr.id });
    if (s.people[s.playerId].exiled) { expect(s.player.money).toBeLessThanOrEqual(Math.round(m * 0.27)); return; }
  }
  throw new Error('no plea failed');
});
