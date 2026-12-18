import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import {
  defixioMonthly, PURIFY, TRIAL_MIN, TRIAL_MAX, CORNELIAN_YEAR, SILENCE, NAME_IF_PAID, NAME_IF_CONDEMNED, NAME_IF_LEFT, DEFEND_DIG,
  defendOdds, NAMED_DIG, NAMED_POP, NAMED_OPINION,
} from '../src/engine/defixio';
import { rel } from '../src/engine/religionState';
import type { GameState } from '../src/engine/types';

it('a curse tablet: offered or found, with its costs', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 345, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.player.money = 5000;
  const men = Object.values(s.people).filter((p) => p.alive && !p.hist && p.gender === 'm' && p.familyId !== s.playerFamilyId).slice(0, 4);
  for (const e of men) { e.senator = true; e.opinion = -40; e.exiled = false; }
  const seen = new Set<string>();
  for (let k = 0; k < 40 && seen.size < 2; k++) {
    s.pending = []; delete s.flags.defixioAt;
    for (let j = 0; j < 3000 && !s.pending.length; j++) defixioMonthly(s);
    if (s.pending[0]) seen.add(s.pending[0].eventId);
  }
  expect([...seen].sort()).toEqual(['defixio_found', 'defixio_offer']);
  const ctx = { pid: men[0].id };
  const m = s.player.money;
  EVENTS.defixio_found.options[0].effect(s, ctx);
  expect(s.player.money).toBe(m - PURIFY);
});

const pct = (p: number) => `${Math.round(p * 100)}%`;

/** Hire the charm-seller until she is not caught at once: her trial is then armed. */
function hired(): { s: GameState; victim: string } {
  for (let seed = 0; seed < 40; seed++) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 345, scenario: 'social' });
    s.pending = []; s.player.inRome = true; s.player.money = 20_000; s.rng = seed * 7919 + 5;
    const e = Object.values(s.people).find((p) => p.alive && !p.hist && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
    e.opinion = -10;
    const before = e.opinion;
    EVENTS.defixio_offer.options[0].effect(s, { pid: e.id });
    if (e.opinion === before - 25) { expect(s.flags.defixioTrialAt).toBeUndefined(); continue; } // caught at once: nothing left to come
    return { s, victim: e.id };
  }
  throw new Error('she was always caught');
}
function taken(s: GameState) {
  s.stats.monthsPlayed = s.flags.defixioTrialAt!;
  defixioMonthly(s);
  expect(s.pending[0]?.eventId).toBe('defixio_trial');
  return s.pending.shift()!.ctx;
}
const tr = () => EVENTS.defixio_trial;

it('the charm-seller you paid is taken up 1-4 years later, under a praetor before Sulla and the Cornelian law after', () => {
  const { s, victim } = hired();
  expect(EVENTS.defixio_offer.options[0].hint!(s, { pid: victim })).toContain('1–4 years');
  expect(s.sflags.defixioVictim).toBe(victim);
  const wait = s.flags.defixioTrialAt! - s.stats.monthsPlayed;
  expect(wait).toBeGreaterThanOrEqual(TRIAL_MIN);
  expect(wait).toBeLessThanOrEqual(TRIAL_MAX);
  s.stats.monthsPlayed += TRIAL_MIN - 1;
  defixioMonthly(s);
  expect(s.pending.length).toBe(0);
  const c = taken(s);
  expect(c.pid).toBe(victim);
  expect(s.flags.defixioTrialAt).toBeUndefined();
  s.year = CORNELIAN_YEAR - 1;
  expect(tr().text(s, c)).toContain('praetor');
  expect(tr().text(s, c)).toContain('two thousand');
  s.year = -200;
  expect(tr().text(s, c)).toContain('hundred and seventy');
  s.year = CORNELIAN_YEAR;
  expect(tr().text(s, c)).toContain('Cornelian');
});

it('a baptised man is still found out by what he bought before', () => {
  const { s } = hired();
  rel(s).cults.push('christ');
  s.stats.monthsPlayed = s.flags.defixioTrialAt!;
  defixioMonthly(s);
  expect(s.pending[0]?.eventId).toBe('defixio_trial');
});

it('buying her silence costs the price; if she names you anyway it costs what the hint says', () => {
  const { s, victim } = hired();
  const c = taken(s);
  const v = s.people[victim];
  expect(tr().options[0].hint!(s, c)).toContain(pct(NAME_IF_PAID));
  expect(tr().options[0].hint!(s, c)).toContain(`${SILENCE.toLocaleString('en-US')}`);
  let namedSeen = false;
  for (let seed = 0; seed < 60 && !namedSeen; seed++) {
    s.rng = seed * 104729 + 7; s.player.money = 20_000; s.people[s.playerId].dignitas = 40; s.player.popularity = 50; v.opinion = 0;
    tr().options[0].effect(s, c);
    expect(s.player.money).toBe(20_000 - SILENCE);
    if (s.people[s.playerId].dignitas !== 40) {
      namedSeen = true;
      expect(s.people[s.playerId].dignitas).toBe(40 - NAMED_DIG);
      expect(s.player.popularity).toBe(50 - NAMED_POP);
      expect(v.opinion).toBe(-NAMED_OPINION);
    } else expect(v.opinion).toBe(0);
  }
  expect(namedSeen).toBe(true);
  s.player.money = SILENCE - 1;
  expect(tr().options[0].blocked!(s, c)).toBeTruthy();
});

it('speaking for her costs dignitas and her verdict rides on your oratory; leaving her to the law risks your name', () => {
  const { s, victim } = hired();
  const c = taken(s);
  expect(tr().options[1].hint!(s, c)).toContain(pct(defendOdds(s)));
  expect(tr().options[1].hint!(s, c)).toContain(pct(NAME_IF_CONDEMNED));
  const outcomes = new Set<number>();
  for (let seed = 0; seed < 60; seed++) {
    s.rng = seed * 15485863 + 11; s.people[s.playerId].dignitas = 40;
    tr().options[1].effect(s, c);
    outcomes.add(40 - s.people[s.playerId].dignitas);
  }
  // spoke and was safe (−2), or spoke and was named (−2 −6)
  expect([...outcomes].sort((a, b) => a - b)).toEqual([DEFEND_DIG, DEFEND_DIG + NAMED_DIG]);

  expect(tr().options[2].hint!(s, c)).toContain(pct(NAME_IF_LEFT));
  expect(tr().options[2].hint!(s, c)).toContain(`−${NAMED_OPINION}`);
  const left = new Set<number>();
  for (let seed = 0; seed < 40; seed++) {
    s.rng = seed * 32452843 + 13; s.people[s.playerId].dignitas = 40;
    tr().options[2].effect(s, c);
    left.add(40 - s.people[s.playerId].dignitas);
  }
  expect([...left].sort((a, b) => a - b)).toEqual([0, NAMED_DIG]);
  // the man she cursed may be dead by now: then only you pay
  s.people[victim].alive = false;
  expect(tr().options[2].hint!(s, c)).not.toContain('house remembers');
});

it('an heir is not called to account for the tablet his father bought', () => {
  const { s } = hired();
  const heir = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.gender === 'm')!;
  s.playerId = heir.id; heir.exiled = false; s.player.inRome = true;
  s.stats.monthsPlayed = s.flags.defixioTrialAt! + 1;
  defixioMonthly(s);
  expect(s.pending.find((p) => p.eventId === 'defixio_trial')).toBeUndefined();
  expect(s.flags.defixioTrialAt).toBeUndefined();
  expect(s.sflags.defixioVictim).toBeUndefined();
});
