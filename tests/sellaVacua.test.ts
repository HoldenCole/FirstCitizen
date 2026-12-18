import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/sellaVacua';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { currentHeir } from '../src/engine/family';
import { player } from '../src/engine/util';
import { sellaVacuaMonthly, badCaesar, HELV_STAY_DIGNITAS, SPEAK_DIGNITAS, SPEAK_OPINION, DEATH_DIGNITAS, WRITEUP_DIGNITAS } from '../src/engine/sellaVacua';
import type { GameState } from '../src/engine/types';

function underCaesar(hist: string, year: number, seed = 372): GameState {
  const s = createNewGame({ praenomen: 'Publius', nomen: 'Clodius', background: 'nobilis', seed, scenario: 'social' });
  s.pending = []; s.era = 'principate'; s.year = year;
  const pr = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  pr.hist = hist; pr.opinion = 0; s.princepsId = pr.id;
  const pc = player(s); pc.senator = true; pc.exiled = false; s.player.inRome = true;
  pc.birthYear = year - 45;
  // a grown son to inherit
  const son = { ...pc, id: 'sella_son', praenomen: 'Lucius', birthYear: year - 20, fatherId: pc.id, childrenIds: [], spouseId: undefined, senator: false, currentOffice: undefined, dignitas: 10, alive: true };
  s.people[son.id] = son; pc.childrenIds = [...pc.childrenIds, son.id];
  return s;
}
const run = (s: GameState, id: string, max = 3000) => {
  for (let k = 0; k < max && !s.pending.some((e) => e.eventId === id); k++) { s.stats.monthsPlayed++; sellaVacuaMonthly(s); }
  return s.pending.find((e) => e.eventId === id);
};

it('under Domitian a senator meets the shameful vote, stands against it twice, empties his seat, and dies among friends', () => {
  const s = underCaesar('domitian', 90);
  expect(badCaesar(s)).toBe(true);
  const pr = s.people[s.princepsId!];
  const v = run(s, 'sella_vote');
  expect(v).toBeTruthy();
  expect(Number.isInteger(Number(v!.ctx!.o))).toBe(true);
  expect(EVENTS.sella_vote.text(s, v!.ctx!)).toContain('motion');
  const dig = player(s).dignitas, op = pr.opinion;
  EVENTS.sella_vote.options[1].effect(s, v!.ctx!);
  expect(player(s).dignitas).toBe(dig + SPEAK_DIGNITAS);
  expect(pr.opinion).toBe(op + SPEAK_OPINION);
  s.pending = [];
  const v2 = run(s, 'sella_vote');
  EVENTS.sella_vote.options[2].effect(s, v2!.ctx!);
  expect(s.flags.sellaDefy).toBe(2);
  s.pending = [];
  // twice against the House: friends urge the empty seat
  const a = run(s, 'sella_away');
  expect(a).toBeTruthy();
  EVENTS.sella_away.options[0].effect(s, a!.ctx!);
  expect(s.flags.sellaAway).toBeDefined();
  const due = s.flags.sellaChargeAt! - s.flags.sellaAway!;
  expect(due).toBeGreaterThanOrEqual(12); expect(due).toBeLessThanOrEqual(36);
  s.pending = [];
  // force the charge to come (the roll is made when he leaves his seat)
  s.flags.sellaCharged = 1;
  const ch = run(s, 'sella_charge', 40);
  expect(ch).toBeTruthy();
  const heir = currentHeir(s);
  expect(heir).toBeTruthy();
  expect(EVENTS.sella_charge.options[2].hint!(s, ch!.ctx!)).toContain('You die');
  const old = player(s), dig2 = old.dignitas, hist = s.player.houseHistory.length;
  EVENTS.sella_charge.options[2].effect(s, ch!.ctx!);
  expect(old.alive).toBe(false);
  expect(old.dignitas).toBe(dig2 + DEATH_DIGNITAS);
  expect(s.player.houseHistory.length).toBeGreaterThan(hist);
  expect(s.player.houseHistory.some((h) => h.includes('Jupiter the Liberator'))).toBe(true);
  expect(s.playerId).toBe(heir!.id);
  expect(s.flags.sellaDied).toBe(90);
  // years later, under a good Caesar, his friends write up his death
  pr.hist = 'trajan_f'; s.year = 100; s.pending = [];
  const d = player(s).dignitas;
  for (let k = 0; k < 400 && s.flags.sellaDied !== undefined; k++) { s.stats.monthsPlayed++; sellaVacuaMonthly(s); }
  expect(s.flags.sellaDied).toBeUndefined();
  expect(player(s).dignitas).toBe(d + WRITEUP_DIGNITAS);
  expect(s.log.some((l) => l.text.includes('last hours'))).toBe(true);
});

it('the absence charged: leaving for the estate is a withdrawal, not a condemnation', () => {
  const s = underCaesar('caligula', 39, 373);
  s.flags.sellaAway = 0; s.flags.sellaChargeAt = 0; s.flags.sellaCharged = 1; s.sflags.sellaUnder = s.princepsId!;
  const ch = run(s, 'sella_charge', 5);
  expect(ch).toBeTruthy();
  const money = s.player.money;
  EVENTS.sella_charge.options[1].effect(s, ch!.ctx!);
  expect(player(s).exiled).toBe(true);
  expect(s.flags.withdrawn).toBe(1);
  expect(s.player.money).toBe(money);
  expect(s.flags.sellaAway).toBeUndefined();
});

it('never under a good Caesar, never in the Republic', () => {
  const s = underCaesar('trajan_f', 105);
  expect(badCaesar(s)).toBe(false);
  for (let k = 0; k < 2000; k++) { s.stats.monthsPlayed++; sellaVacuaMonthly(s); }
  expect(s.pending.length).toBe(0);
  const r = underCaesar('domitian', 90, 374);
  r.era = 'republic' as GameState['era']; r.year = -60;
  for (let k = 0; k < 2000; k++) { r.stats.monthsPlayed++; sellaVacuaMonthly(r); }
  expect(r.pending.length).toBe(0);
});

it('under Vespasian the only scene is his request to stay away from the Senate, once', () => {
  const s = underCaesar('vespasian', 72, 375);
  expect(badCaesar(s)).toBe(false);
  player(s).dignitas = 50;
  const h = run(s, 'sella_helvidius', 4000);
  expect(h).toBeTruthy();
  const dig = player(s).dignitas;
  EVENTS.sella_helvidius.options[0].effect(s, h!.ctx!);
  expect(player(s).dignitas).toBe(dig + HELV_STAY_DIGNITAS);
  s.pending = [];
  for (let k = 0; k < 3000; k++) { s.stats.monthsPlayed++; sellaVacuaMonthly(s); }
  expect(s.pending.length).toBe(0);
});
