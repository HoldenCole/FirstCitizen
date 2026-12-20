import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { ACTIONS, actionBlocked } from '../src/engine/actions';

it('what can only be done in Rome is blocked while you are away', () => {
  for (const sc of ['gracchi', 'trajan']) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 3, scenario: sc });
    s.people[s.playerId].birthYear = s.year - 35;
    s.people[s.playerId].senator = true;
    s.player.money = 100_000;
    s.pending = [];
    s.player.actionsLeft = 3;
    s.player.inRome = false;
    for (const id of ['sacrifice', 'feud_reconcile', 'feud_terms', 'court_salutatio', 'banquet', 'spouse_salon']) {
      const a = ACTIONS.find((x) => x.id === id);
      if (!a) continue;
      expect(actionBlocked(s, a), id).toBe('You are away from Rome.');
    }
    s.player.inRome = true;
    const sac = ACTIONS.find((x) => x.id === 'sacrifice')!;
    expect(actionBlocked(s, sac)).not.toBe('You are away from Rome.');
  }
});

// —— The player's own life abroad (engine/abroad.ts): letters to kings, a guest-friend across the frontier, embassies ——
import type { GameState } from '../src/engine/types';
import { actionShown, performAction } from '../src/engine/actions';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { foreignOf, foreignView } from '../src/engine/foreignState';
import {
  abroadMonthly, abroadSuccession, audienceGift, embassyCourts, foreignTieHint, letterGift, letterRegard, letterReturn, plainOdds,
} from '../src/engine/abroad';

/** A senator of 35 in Rome, free of office and war, in the scenario's year (or the year given). */
function envoy(sc: string, year?: number, seed = 5): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc });
  if (year !== undefined) s.year = year;
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 35; pc.senator = true; pc.exiled = false; pc.currentOffice = undefined;
  s.player.money = 200_000; s.player.actionsLeft = 3; s.player.inRome = true; s.pending = [];
  s.player.command = undefined; s.player.candidacy = undefined; s.player.soldier = undefined; s.player.post = undefined; s.player.staffPost = undefined;
  s.world.wars = [];
  // these tests start from a house with no friends abroad: the tie it inherited (engine/tieAbroad.ts, R401) is put aside
  for (const f of Object.values(s.foreign ?? {})) { delete f.friend; delete f.you; }
  delete s.sflags.tieAbroad;
  return s;
}
const letter = ACTIONS.find((x) => x.id === 'abroad_letter')!;
const opt = (s: GameState, id: string) => letter.arg!.options(s).find((o) => o.value === id);

it('a senator writes to a king: the gift and the regard are as the hint says, and the court waits 12 months for the next', () => {
  const s = envoy('gracchi', -110);
  expect(actionShown(s, letter)).toBe(true);
  expect(actionBlocked(s, letter)).toBeNull();
  const nu = opt(s, 'numidia')!;
  expect(nu.label).toContain('Jugurtha');
  expect(nu.disabled).toBeUndefined();
  const gift = letterGift(s, 'numidia');
  expect(gift).toBeGreaterThanOrEqual(2000);
  expect(gift).toBeLessThanOrEqual(15000);
  expect(nu.label).toContain(gift.toLocaleString('en-US'));
  const before = foreignView(s, 'numidia')!.you ?? 0;
  const to = Math.min(100, before + letterRegard(s));
  expect(nu.detail).toContain(`→ ${to}`);
  const money = s.player.money;
  const out = performAction(s, 'abroad_letter', 'numidia');
  expect(out).toContain('Jugurtha');
  expect(foreignView(s, 'numidia')!.you).toBe(to);
  expect([money - gift, money - gift + letterReturn(s, 'numidia')]).toContain(s.player.money);
  expect(foreignTieHint(s, 'numidia')).toContain('you wrote this month');
  // the same court is closed for 12 months, and a closed choice costs no action
  s.pending = []; s.player.actionsLeft = 3;
  const shut = opt(s, 'numidia')!.disabled!;
  expect(shut).toMatch(/wait 12 more months/);
  expect(performAction(s, 'abroad_letter', 'numidia')).toBe(shut);
  expect(s.player.actionsLeft).toBe(3);
  s.stats.monthsPlayed += 11;
  expect(opt(s, 'numidia')!.disabled).toMatch(/wait 1 more month\b/);
  s.stats.monthsPlayed += 1;
  expect(opt(s, 'numidia')!.disabled).toBeUndefined();
});

it('the courts of 60 BC include Parthia; a poor man who is not a senator cannot write to kings, a rich one can', () => {
  const s = envoy('catiline', -60);
  expect(opt(s, 'parthia')?.label).toContain('Phraates III');
  const pc = s.people[s.playerId];
  pc.senator = false; s.player.money = 1000; s.player.properties = []; s.player.ventures = [];
  expect(actionShown(s, letter)).toBe(false);
  s.player.money = 60_000;
  expect(actionShown(s, letter)).toBe(true);
});

it('a court that counts you a friend offers a guest-friend; his letters bring their news first, and an exile a refuge', () => {
  const s = envoy('gracchi', -110);
  s.flags.abroadLegatioAt = s.stats.monthsPlayed + 100_000; // no embassy offer in the way
  foreignOf(s, 'numidia').you = 45;
  for (let i = 0; i < 300 && !s.pending.length; i++) { s.stats.monthsPlayed++; abroadMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('abroad_hospes');
  expect(s.pending[0].ctx.pid).toBe('numidia');
  expect(s.pending[0].ctx.name).toBe('Nabdalsa'); // the noble Sallust names, in his own years
  expect(EVENTS.abroad_hospes.options[0].hint!(s, s.pending[0].ctx)).toContain('45 → 55');
  resolveEvent(s, 0);
  expect(foreignView(s, 'numidia')!.friend).toBe('Nabdalsa');
  expect(foreignView(s, 'numidia')!.you).toBe(55);
  expect(foreignTieHint(s, 'numidia')).toContain('Nabdalsa');
  // at most one such offer a year: another court at 40+ waits for the new year
  foreignOf(s, 'parthia').you = 50;
  for (let i = 0; i < 50; i++) { s.stats.monthsPlayed++; abroadMonthly(s); }
  expect(s.pending.some((e) => e.eventId === 'abroad_hospes')).toBe(false);
  // a new king in Cirta: the guest-friend writes
  abroadMonthly(s);
  const f = foreignOf(s, 'numidia');
  f.ruler = 'Gauda'; f.rulerUntil = -100;
  abroadMonthly(s);
  expect(s.log.some((l) => l.text.includes('Nabdalsa') && l.text.includes('Gauda'))).toBe(true);
  // the court turns hostile: he warns you
  f.attitude = -40;
  abroadMonthly(s);
  expect(s.log.some((l) => l.text.includes('turned against Rome'))).toBe(true);
  // exiled: his country is a refuge
  s.pending = [];
  s.people[s.playerId].exiled = true; s.player.inRome = false; s.flags.exileUntil = s.year + 5;
  f.attitude = 10;
  abroadMonthly(s);
  expect(s.pending[0]?.eventId).toBe('abroad_refuge');
  const stress = s.player.stress = 50;
  resolveEvent(s, 0);
  expect(s.player.stress).toBeLessThan(stress);
  // the heir: regard halved, the friend kept
  abroadSuccession(s);
  expect(foreignView(s, 'numidia')!.you).toBe(30);
  expect(foreignView(s, 'numidia')!.friend).toBe('Nabdalsa');
});

/** Run the months of an embassy until he is home, answering any audience with the given option. */
function serve(s: GameState, choice: number): number {
  let months = 0;
  while (s.sflags.abroadMission && months < 12) {
    if (s.pending[0]?.eventId === 'abroad_audience') {
      const why = EVENTS.abroad_audience.options[choice].blocked?.(s, s.pending[0].ctx);
      expect(resolveEvent(s, why ? 3 : choice)).not.toBe('');
    }
    s.stats.monthsPlayed++; months++;
    abroadMonthly(s);
    if (s.sflags.abroadMission) expect(s.player.inRome).toBe(false);
  }
  return months;
}

it('a senator is named an envoy: he leaves Rome, stands before the king, every answer resolves, and he comes home', () => {
  const s = envoy('catiline', -60);
  foreignOf(s, 'parthia').attitude = -25;
  expect(embassyCourts(s).map((d) => d.id)).toContain('parthia');
  for (let i = 0; i < 600 && !s.pending.length; i++) { s.stats.monthsPlayed++; abroadMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('abroad_legatio_offer');
  const pid = String(s.pending[0].ctx.pid);
  expect(EVENTS.abroad_legatio_offer.title(s, s.pending[0].ctx)).toBe('Named an Envoy');
  expect(EVENTS.abroad_legatio_offer.options[0].hint!(s, s.pending[0].ctx)).toContain(`${Math.round(plainOdds(s, pid) * 100)}%`);
  resolveEvent(s, 0);
  expect(s.player.inRome).toBe(false);
  expect(s.sflags.abroadMission).toBe(pid);
  const sac = ACTIONS.find((x) => x.id === 'sacrifice');
  if (sac) expect(actionBlocked(s, sac)).toBe('You are away from Rome.');
  // a month on, the audience
  for (let i = 0; i < 3 && !s.pending.length; i++) { s.stats.monthsPlayed++; abroadMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('abroad_audience');
  expect(s.player.inRome).toBe(false);
  // every answer resolves, at a friendly court and a hostile one, whatever the dice
  for (const att of [-15, -60]) for (let choice = 0; choice < 4; choice++) for (let r = 1; r <= 12; r++) {
    const t: GameState = JSON.parse(JSON.stringify(s));
    t.rng = r * 7919; foreignOf(t, pid).attitude = att;
    const months = serve(t, choice);
    expect(t.sflags.abroadMission).toBeUndefined();
    expect(t.player.inRome).toBe(true);
    expect(months).toBeLessThanOrEqual(7);
    expect(t.log.some((l) => l.text.startsWith(`You are home from`))).toBe(true);
  }
  // the gift is certain: home after the four months with the totals
  const money = s.player.money, gift = audienceGift(s, pid), att0 = foreignView(s, pid)!.attitude;
  serve(s, 3);
  expect(s.player.money).toBe(money - gift);
  expect(foreignView(s, pid)!.attitude).toBe(att0 + 6);
  expect(s.player.inRome).toBe(true);
  expect(s.log.some((l) => l.text.includes('The embassy all told') && l.text.includes('+6'))).toBe(true);
});

it('under the emperors he goes as Caesar\'s companion; declining costs a little favour', () => {
  const s = envoy('trajan');
  expect(s.princepsId && s.princepsId !== s.playerId).toBeTruthy();
  foreignOf(s, 'parthia').attitude = -25;
  for (let i = 0; i < 600 && !s.pending.length; i++) { s.stats.monthsPlayed++; abroadMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('abroad_legatio_offer');
  expect(EVENTS.abroad_legatio_offer.title(s, s.pending[0].ctx)).toBe('Caesar\'s Companion');
  expect(EVENTS.abroad_legatio_offer.text(s, s.pending[0].ctx)).toContain('Caesar');
  const op = s.people[s.princepsId!].opinion;
  resolveEvent(s, 1);
  expect(s.people[s.princepsId!].opinion).toBe(Math.max(-100, op - 3));
  expect(s.player.inRome).toBe(true);
});
