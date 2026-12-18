import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';
import { AWAY, COMPLAINT_DIGNITAS, DECLINE_DIGNITAS, MISSED, complaintChance, fairTake, hardTake, pledgeSum, senatusMunusMonthly } from '../src/engine/senatusMunus';
import { makeDecreeMotion, resolveMotion } from '../src/engine/senate';

const senator = (seed: number, scenario = 'social'): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario });
  s.pending = []; s.player.inRome = true;
  const pc = player(s);
  pc.senator = true; pc.currentOffice = undefined; pc.exiled = false;
  s.player.candidacy = undefined; s.player.trial = undefined;
  s.player.influence = 10; s.player.money = 100_000; s.player.popularity = 40; pc.dignitas = 50;
  return s;
};
const lend = (s: GameState, rate: number) => { s.sflags.usura = JSON.stringify({ city: 'the city of Sardis', sum: 40_000, rate, y: s.year - 2 }); };

it('a senator owed money by a provincial city is offered a free embassy, and collecting settles the loan', () => {
  const s = senator(11);
  lend(s, 0.48);
  for (let k = 0; k < 4000 && !s.pending.length; k++) senatusMunusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('libera_legatio');
  const ctx = s.pending[0].ctx;
  expect(ctx.kind).toBe('loan');
  // the contract at 48% for two years is 78,400; the keep is billed on top; the lawful rate caps the gentle collection
  expect(hardTake(s, ctx)).toBe(Math.round(40_000 * (1 + 0.48 * 2)) + 3000);
  expect(fairTake(s, ctx)).toBe(Math.round(40_000 * (1 + 0.12 * 2)));
  expect(complaintChance(s, ctx, true)).toBe(0.45);
  expect(complaintChance(s, ctx, false)).toBe(0.08);
  const ev = EVENTS.libera_legatio;
  expect(ev.valid!(s, ctx)).toBe(true);
  expect(ev.options[0].hint!(s, ctx)).toContain('45%');
  const take = fairTake(s, ctx);
  const money = s.player.money, inf = s.player.influence, dig = player(s).dignitas, risk = s.player.repetundaeRisk;
  ev.options[1].effect(s, ctx);
  expect(s.sflags.usura).toBeUndefined();
  expect(s.player.money).toBe(money + take);
  expect(s.player.influence).toBe(inf - AWAY);
  // a complaint, if it came, cost exactly what the hint says
  const complained = s.player.repetundaeRisk > risk;
  expect(player(s).dignitas).toBe(complained ? dig - COMPLAINT_DIGNITAS : dig);
  expect(ev.valid!(s, ctx)).toBe(false); // the debt is gone, and so is the premise
});

it('declining as Cicero would keeps the loan and earns dignitas; no embassy in office, under the emperors, or without a claim', () => {
  const s = senator(12);
  lend(s, 0.12);
  const dig = player(s).dignitas;
  EVENTS.libera_legatio.options[2].effect(s, { kind: 'loan' });
  expect(player(s).dignitas).toBe(dig + DECLINE_DIGNITAS);
  expect(s.sflags.usura).toBeDefined();
  // nothing owed in a province and no share in the mines: never offered
  delete s.sflags.usura;
  s.player.properties = s.player.properties.filter((p) => p.type !== 'mine');
  for (let k = 0; k < 3000; k++) senatusMunusMonthly(s);
  expect(s.pending.length).toBe(0);
  // a magistrate in office cannot go
  lend(s, 0.12); player(s).currentOffice = 'praetor';
  for (let k = 0; k < 3000; k++) senatusMunusMonthly(s);
  expect(s.pending.length).toBe(0);
  // the Principate: Caesar's leave is needed to leave Italy
  const t = senator(13, 'trajan'); lend(t, 0.12);
  for (let k = 0; k < 3000; k++) senatusMunusMonthly(t);
  expect(t.pending.filter((e) => e.eventId === 'libera_legatio').length).toBe(0);
});

it('a share in the Spanish mines is a claim too: three months of it, squeezed', () => {
  const s = senator(14);
  s.player.properties.push({ id: 'mine_t', type: 'mine', name: 'Mining Contract', condition: 100, boughtYear: s.year });
  for (let k = 0; k < 4000 && !s.pending.length; k++) senatusMunusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('libera_legatio');
  const ctx = s.pending[0].ctx;
  expect(ctx.kind).toBe('mine');
  expect(hardTake(s, ctx)).toBe(4200 * 3);
  const money = s.player.money;
  EVENTS.libera_legatio.options[0].effect(s, ctx);
  expect(s.player.money).toBe(money + 4200 * 3);
});

it('divisions sat out are counted, a vote or a speech clears them, and a consul comes for a pledge', () => {
  const s = senator(21);
  const pushDivision = () => s.senate.history.unshift({ title: 'A motion', passed: true, year: s.year, month: s.month, votes: [200, 100] });
  // a vote cast through the Senate's own resolution marks you present
  const proposer = Object.values(s.people).find((p) => p.alive && p.senator && p.id !== s.playerId)!;
  s.senate.motion = makeDecreeMotion(s, 'games', proposer);
  resolveMotion(s, 'for');
  expect(s.flags.curiaAt).toBe(s.stats.monthsPlayed);
  senatusMunusMonthly(s);
  expect(s.flags.curiaMissed).toBeUndefined();
  // three months of divisions with no vote (a summons held back meanwhile by a fresh cooldown)
  s.pending = []; s.flags.pignusAt = s.stats.monthsPlayed;
  for (let m = 0; m < MISSED; m++) {
    s.stats.monthsPlayed++; pushDivision();
    senatusMunusMonthly(s); senatusMunusMonthly(s); // counted once a month, however often the hook runs
  }
  expect(s.flags.curiaMissed).toBe(MISSED);
  expect(s.pending.length).toBe(0);
  // a consul who is not you
  const other = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.senator && p.familyId !== s.playerFamilyId && p.id !== s.princepsId)!;
  s.magistrates.consul = [other.id];
  delete s.flags.pignusAt;
  for (let k = 0; k < 3000 && !s.pending.length; k++) senatusMunusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('pignoris_capio');
  const ctx = s.pending[0].ctx;
  expect(ctx.cid).toBe(other.id);
  expect(ctx.sum).toBe(pledgeSum(s));
  expect(s.flags.curiaMissed).toBeUndefined();
  // pay the pledge
  const money = s.player.money, dig = player(s).dignitas;
  EVENTS.pignoris_capio.options[1].effect(s, ctx);
  expect(s.player.money).toBe(money - Number(ctx.sum));
  expect(player(s).dignitas).toBe(dig - 1);
  // defy him: popularity up, dignitas down, his opinion falls, and a rival's house remembers
  const pop = s.player.popularity, d2 = player(s).dignitas, op = other.opinion;
  EVENTS.pignoris_capio.options[2].effect(s, { ...ctx, rival: 1 });
  expect(s.player.popularity).toBe(Math.min(100, pop + 3));
  expect(player(s).dignitas).toBe(Math.max(0, d2 - 3));
  expect(other.opinion).toBeLessThan(op);
  const remembered = (s.rivals ?? []).some((r) => r.famId === other.familyId && r.memory.some((m) => m.includes('summons'))) || (s.sflags[`grudge_${other.familyId}`] ?? '').includes('summons');
  expect(remembered).toBe(true);
});

it('answering in the House marks you present; no summons in civil war or for a man away from Rome', () => {
  const s = senator(22);
  const other = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.senator && p.familyId !== s.playerFamilyId)!;
  s.magistrates.consul = [other.id];
  const ctx = { cid: other.id, rival: 0, sum: 1000, missed: 3 };
  const dig = player(s).dignitas;
  EVENTS.pignoris_capio.options[0].effect(s, ctx);
  expect(s.flags.curiaAt).toBe(s.stats.monthsPlayed);
  expect([dig + 4, dig - 2]).toContain(player(s).dignitas);
  s.flags.curiaMissed = MISSED; s.player.inRome = false;
  for (let k = 0; k < 2000; k++) senatusMunusMonthly(s);
  expect(s.pending.length).toBe(0);
  s.player.inRome = true; s.era = 'civil_war';
  for (let k = 0; k < 2000; k++) senatusMunusMonthly(s);
  expect(s.pending.length).toBe(0);
});

it('every option has a hint with a number, even with an empty context', () => {
  const s = senator(31);
  for (const id of ['libera_legatio', 'pignoris_capio']) {
    for (const o of EVENTS[id].options) expect(/\d/.test(o.hint!(s, {}))).toBe(true);
  }
});
