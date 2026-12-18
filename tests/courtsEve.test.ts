import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { scheduleTrial } from '../src/engine/courts';
import { courtsEveMonthly } from '../src/engine/courtsEve';

function accused(seed = 4) {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Octavius', background: 'nobilis', seed, scenario: 'social' });
  s.pending = [];
  s.player.money = 200_000;
  const pros = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  scheduleTrial(s, { charge: 'ambitus', prosecutorId: pros.id, defendantId: s.playerId, playerRole: 'defendant', strength: 50 });
  const t = s.player.trial!;
  s.month = 3; t.year = s.year; t.month = 5;
  return s;
}

it('the weeks before a trial bring one out-of-court moment that moves the odds', () => {
  const s = accused();
  for (let i = 0; i < 200 && !s.player.trial!.eve; i++) courtsEveMonthly(s);
  expect(s.player.trial!.eve).toBe(1);
  const ev = s.pending.find((e) => e.eventId.startsWith('trial_'));
  expect(['trial_witness', 'trial_terms', 'trial_jury', 'trial_slaves', 'trial_laudatores', 'trial_grudge', 'trial_friend']).toContain(ev?.eventId);
  courtsEveMonthly(s);
  expect(s.pending.filter((e) => e.eventId.startsWith('trial_')).length).toBe(1);
});

it('taking terms as the accused ends the case for a price', () => {
  const s = accused();
  const m0 = s.player.money;
  s.pending = [{ eventId: 'trial_terms', ctx: {} }];
  resolveEvent(s, 0);
  expect(s.player.trial).toBeUndefined();
  expect(s.player.money).toBe(m0 - 30_000);
});

it('letting a witness go costs edge at trial', () => {
  const s = accused();
  s.pending = [{ eventId: 'trial_witness', ctx: { witness: 'Lucius Afranius' } }];
  resolveEvent(s, 2);
  expect(s.player.trial!.edge).toBeCloseTo(-0.05);
});

it('a man you wronged comes forward to testify against you', async () => {
  const { addOpinion } = await import('../src/engine/util');
  const s = accused();
  const t = s.player.trial!;
  const p = Object.values(s.people).find((x) => x.alive && x.gender === 'm' && x.id !== t.prosecutorId && x.id !== s.playerId)!;
  addOpinion(p, -40, 'You took the credit for his victory');
  let ev;
  for (let seed = 0; seed < 300 && ev?.eventId !== 'trial_grudge'; seed++) { delete t.eve; s.pending = []; courtsEveMonthly(s); ev = s.pending[0]; }
  expect(ev?.eventId).toBe('trial_grudge');
  expect(ev?.ctx.pid).toBe(p.id);
  resolveEvent(s, 3);
  expect(t.edge).toBeCloseTo(-0.05);
  expect(t.voices).toEqual([{ id: p.id, side: 'against' }]);
  const { resolveTrial } = await import('../src/engine/courts');
  const { shortName } = await import('../src/engine/util');
  const fam = s.families[p.familyId];
  const rel = fam?.relation ?? 0;
  const r = resolveTrial(s, 'self');
  expect(r.text).toContain(`${shortName(p)} spoke against you`);
  if (fam && !fam.isPlayer) expect(fam.relation).toBeLessThan(rel);
});
