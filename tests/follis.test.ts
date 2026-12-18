import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import type { GameState } from '../src/engine/types';
import {
  follisMonthly, praetorSon, splendidCost, MINIMUM_GAMES, pleaFine, PLEA_FINE, gradeOf, gradeTax, lowestGrade, bribeCost,
  exposeFine, courtFriend, appealOdds, APPEAL_INFLUENCE, crownShare, anniversary,
} from '../src/engine/follis';

/** a grown senator of the given year under a reigning emperor in his third year (no anniversary) */
function senator(seed: number, year: number): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'constantine' });
  s.pending = []; s.year = year; s.month = 3;
  const pc = s.people[s.playerId];
  pc.senator = true; pc.exiled = false; pc.birthYear = year - 45; pc.dignitas = 50; s.player.inRome = true;
  const e = s.people[s.princepsId!];
  e.offices = [{ office: 'princeps', year: year - 2 }]; e.opinion = 0;
  return s;
}
/** run the months until the scene comes (other scenes of the module are set aside unanswered) */
function drive(s: GameState, id: string, months = 6000) {
  for (let k = 0; k < months; k++) {
    s.stats.monthsPlayed++;
    follisMonthly(s);
    const pe = s.pending.shift();
    if (pe?.eventId === id) return pe;
  }
  return undefined;
}

it('the year of a son\'s praetorship: splendid games, or a poor father\'s plea', () => {
  const s = senator(341, 401);
  const pc = s.people[s.playerId];
  const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 15, nomen: pc.nomen, fatherId: pc.id });
  pc.childrenIds.push(son.id); son.opinion = 0;
  s.player.money = 400_000;
  expect(praetorSon(s)?.id).toBe(son.id);
  const ev = drive(s, 'follis_praetor')!;
  expect(ev.ctx.son).toBe(son.id);
  expect(EVENTS.follis_praetor.text(s, ev.ctx)).toContain('Symmachus');
  const cost = splendidCost(s);
  expect(cost).toBe(100_000);
  const out = EVENTS.follis_praetor.options[0].effect(s, ev.ctx);
  expect(s.player.money).toBe(400_000 - cost);
  expect(pc.dignitas).toBe(58);
  expect(son.opinion).toBe(10);
  expect(out).toMatch(/strangle|Seven days/);
  expect(s.player.houseHistory.at(-1)).toContain('praetorian games');
  expect(praetorSon(s)).toBeUndefined(); // his year has come and gone

  // a boy of twelve, and a father who cannot pay even the least games: the Senate excuses the boy, without a fine
  const boy = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 12, nomen: pc.nomen, fatherId: pc.id });
  pc.childrenIds.push(boy.id); boy.opinion = 0;
  s.player.money = 3_000;
  const ev2 = drive(s, 'follis_praetor')!;
  expect(ev2.ctx.son).toBe(boy.id);
  expect(EVENTS.follis_praetor.options[2].blocked!(s, ev2.ctx)).toBeTruthy();
  expect(EVENTS.follis_praetor.options[3].blocked).toBeUndefined();
  expect(pleaFine(s)).toBe(0);
  EVENTS.follis_praetor.options[3].effect(s, ev2.ctx);
  expect(s.player.money).toBe(3_000);
  expect(pc.dignitas).toBe(54);
  expect(boy.opinion).toBe(-8);
  // a man who could pay is made to pay half as much again as the least games
  s.player.money = 20_000;
  expect(pleaFine(s)).toBe(PLEA_FINE);
  expect(PLEA_FINE).toBe(MINIMUM_GAMES * 1.5);
});

it('the follis: the census clerk\'s price, the tax every January, a friend at court', () => {
  const s = senator(342, 395);
  s.player.money = 600_000;
  expect(gradeOf(s)).toBe('f8');
  expect(lowestGrade(s)).toBe('s7');
  const ev = drive(s, 'follis_census')!;
  expect(ev).toBeTruthy();
  const bribe = bribeCost(s), fine = exposeFine(s);
  expect(bribe).toBe(gradeTax('f8') - gradeTax('s7'));
  const m0 = s.player.money;
  const out = EVENTS.follis_census.options[1].effect(s, ev.ctx);
  const caught = s.sflags.follisGrade === 'f8';
  expect(s.sflags.follisGrade).toBe(caught ? 'f8' : 's7');
  expect(s.player.money).toBe(m0 - bribe - (caught ? fine : 0));
  expect(out).toMatch(caught ? /fined/ : /pen slips/);
  // the next January the roll is paid, and only once
  const m1 = s.player.money;
  s.year = 396; s.month = 0;
  follisMonthly(s); follisMonthly(s);
  expect(s.player.money).toBe(m1 - gradeTax(caught ? 'f8' : 's7'));
  expect(s.log.at(-1)?.text).toContain('follis');
  // the module's years end with 410: the roll is left behind
  s.year = 411; follisMonthly(s);
  expect(s.sflags.follisGrade).toBeUndefined();

  // a friend at court asks for a lawful reduction
  const t = senator(343, 380);
  t.player.money = 200_000; t.player.influence = 20;
  expect(gradeOf(t)).toBe('f4');
  for (const p of Object.values(t.people)) if (p.opinion >= 20) p.opinion = 0;
  const friend = Object.values(t.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== t.playerFamilyId && p.id !== t.princepsId)!;
  friend.senator = true; friend.exiled = false; friend.opinion = 60;
  expect(courtFriend(t)?.id).toBe(friend.id);
  expect(appealOdds(t)).toBeCloseTo(0.55);
  const ev2 = drive(t, 'follis_census')!;
  expect(EVENTS.follis_census.options[2].blocked!(t, ev2.ctx)).toBeNull();
  EVENTS.follis_census.options[2].effect(t, ev2.ctx);
  expect(t.player.influence).toBe(20 - APPEAL_INFLUENCE);
  expect(friend.opinion).toBe(55);
  expect(['f4', 'f2']).toContain(t.sflags.follisGrade);
});

it('the Senate\'s gold for the emperor\'s tenth year, once', () => {
  const s = senator(344, 380);
  const e = s.people[s.princepsId!];
  e.offices = [{ office: 'princeps', year: 370 }];
  expect(anniversary(s, e)).toBe(10);
  s.player.money = 100_000;
  const ev = drive(s, 'follis_crown')!;
  expect(ev.ctx.n).toBe(10);
  const share = crownShare(s);
  expect(share).toBe(2_000);
  EVENTS.follis_crown.options[0].effect(s, ev.ctx);
  expect(s.player.money).toBe(100_000 - 3 * share);
  expect(e.opinion).toBe(8);
  expect(drive(s, 'follis_crown', 600)).toBeUndefined();
  // giving less costs his regard
  EVENTS.follis_crown.options[2].effect(s, ev.ctx);
  expect(e.opinion).toBe(2);
  // the famous emperors keep their real anniversaries
  e.hist = 'constantius_ii'; s.year = 353;
  expect(anniversary(s, e)).toBe(30); // he ended his thirtieth year at Arles (Ammianus 14.5.1)
  e.hist = 'constantine'; s.year = 326;
  expect(anniversary(s, e)).toBe(20);
});

it('only AD 320 to 410, for a senatorial house, and never for the emperor himself', () => {
  const quiet = (s: GameState) => { for (let k = 0; k < 3000; k++) { s.stats.monthsPlayed++; follisMonthly(s); } return s.pending.length === 0; };
  const rich = (year: number) => {
    const s = senator(345, year); s.player.money = 600_000;
    const pc = s.people[s.playerId];
    const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: year - 14, nomen: pc.nomen, fatherId: pc.id });
    pc.childrenIds.push(son.id);
    s.people[s.princepsId!].offices = [{ office: 'princeps', year: year - 10 }];
    return s;
  };
  expect(quiet(rich(319))).toBe(true);
  expect(quiet(rich(411))).toBe(true);
  const emperor = rich(380); emperor.princepsId = emperor.playerId;
  expect(quiet(emperor)).toBe(true);
  const knight = rich(380); knight.people[knight.playerId].senator = false; knight.families[knight.playerFamilyId].prestige = 10;
  expect(quiet(knight)).toBe(true);
  expect(quiet(rich(380))).toBe(false);
});

it('every choice states its numbers, and no scene draws dice while it is read', () => {
  const DICE = /(?:^|[^\w.])(?:fx\.)?(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)\(s\b/;
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 1, scenario: 'social' });
  for (const id of ['follis_praetor', 'follis_census', 'follis_crown']) {
    const ev = EVENTS[id];
    expect(DICE.test(String(ev.title)) || DICE.test(String(ev.text))).toBe(false);
    expect(ev.options.some((o) => !o.blocked)).toBe(true);
    for (const o of ev.options) {
      expect(String(o.hint?.(s, {}))).toMatch(/\d/);
      for (const f of [o.hint, o.blocked, o.labelFn]) if (f) expect(DICE.test(String(f))).toBe(false);
    }
  }
});
