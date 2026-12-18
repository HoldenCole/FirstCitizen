import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { playerDies } from '../src/engine/family';
import { player } from '../src/engine/util';
import { household } from '../src/engine/householdState';
import { collactaneusMonthly, foster, LOAN, DOWRY, PLACE, TAX, TOMB, PYRE } from '../src/engine/collactaneus';
import type { GameState } from '../src/engine/types';

const game = (seed = 333) => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.player.money = 20000;
  return s;
};
/** Run the month's hook until a scene of his life is waiting (the hook itself does not move the calendar). */
const until = (s: GameState) => { for (let k = 0; k < 5000 && !s.pending.length; k++) collactaneusMonthly(s); return s.pending[0]; };
/** Kept in the nursery, and freed (or kept) at the toga. */
const raise = (s: GameState, free = true) => {
  const pc = player(s); pc.birthYear = s.year - 16;
  s.flags.fosterMet = 2; s.sflags.fosterName = 'Felix';
  expect(until(s)?.eventId).toBe('foster_freedom');
  EVENTS.foster_freedom.options[free ? 0 : 1].effect(s, {}); s.pending = [];
  return foster(s)!;
};
/** Years pass: the calendar, his service and your age move together. */
const years = (s: GameState, n: number) => { s.stats.monthsPlayed += n * 12; player(s).birthYear -= n; };

it('the foster-brother: kept, freed at the toga, and his savings when you are ruined', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 333, scenario: 'social' });
  s.pending = [];
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 6;
  for (let k = 0; k < 3000 && !s.pending.length; k++) collactaneusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('foster_brother');
  EVENTS.foster_brother.options[0].effect(s, {}); s.pending = [];
  pc.birthYear = s.year - 16;
  collactaneusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('foster_freedom');
  EVENTS.foster_freedom.options[0].effect(s, {}); s.pending = [];
  expect(foster(s)?.freed).toBe(true);
  pc.birthYear = s.year - 30; s.player.money = -500;
  for (let k = 0; k < 3000 && !s.pending.length; k++) collactaneusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('foster_savings');
  EVENTS.foster_savings.options[0].effect(s, {});
  expect(s.player.money).toBe(-500 + LOAN);
});

it('his life beside yours: the wedding, his son\'s patronage, and a tomb that names you', () => {
  const s = game();
  const f = raise(s);
  // (1) at 25 he marries a freedwoman and asks you to seal the tablets
  years(s, 9);
  expect(until(s)?.eventId).toBe('foster_wedding');
  expect(EVENTS.foster_wedding.options[2].hidden!(s, {})).toBe(true); // he is already free
  let money = s.player.money; let clients = s.player.clients;
  EVENTS.foster_wedding.options[0].effect(s, {}); s.pending = [];
  expect(s.player.money).toBe(money - DOWRY);
  expect(s.player.clients).toBe(clients + 2);
  expect(f.loyalty).toBe(100);
  expect(s.flags.fosterWed).toBe(1);
  // nothing more for a while
  years(s, 2);
  for (let k = 0; k < 500; k++) collactaneusMonthly(s);
  expect(s.pending.length).toBe(0);
  // (2) seventeen years on, his freeborn son needs a patron
  years(s, 15); f.since = s.stats.monthsPlayed - 20 * 12; // not yet old enough to die
  expect(until(s)?.eventId).toBe('foster_son');
  expect(EVENTS.foster_son.text(s, {})).toContain('sixteen');
  money = s.player.money; clients = s.player.clients;
  EVENTS.foster_son.options[1].effect(s, {}); s.pending = [];
  expect(s.player.money).toBe(money - PLACE);
  expect(s.player.clients).toBe(clients + 2);
  expect(s.flags.fosterSon).toBe(3);
  expect(s.sflags.fosterSonName).toMatch(/^Gaius Plinius /);
  // (2b) the son, a Treasury clerk, offers you what he knows; you send him back to his ledgers
  years(s, 6); f.since = s.stats.monthsPlayed - 20 * 12; // keep him alive for this scene
  expect(until(s)?.eventId).toBe('foster_son_rise');
  const dig = player(s).dignitas;
  EVENTS.foster_son_rise.options[1].effect(s, {}); s.pending = [];
  expect(player(s).dignitas).toBe(dig + 2);
  // (3) he dies past forty; his tomb names you "conlactaneo et patrono"
  years(s, 4); f.since = s.stats.monthsPlayed - 34 * 12;
  const ev = until(s);
  expect(ev?.eventId).toBe('foster_death');
  const text = EVENTS.foster_death.text(s, ev.ctx);
  expect(text).toContain('conlactaneo et patrono');
  expect(text).toContain('Gaius Plinius');
  expect(text).toContain(String(s.sflags.fosterWife));
  money = s.player.money;
  EVENTS.foster_death.options[0].effect(s, ev.ctx); s.pending = [];
  expect(s.player.money).toBe(money - TOMB);
  expect(foster(s)).toBeUndefined();
  expect(household(s).some((x) => x.id === f.id)).toBe(false);
  expect(s.flags.fosterDead).toBe(1);
  // each scene comes once
  years(s, 10);
  for (let k = 0; k < 2000; k++) collactaneusMonthly(s);
  expect(s.pending.length).toBe(0);
});

it('a foster-brother kept a slave can be freed to marry; his son comes after he is dead', () => {
  const s = game(77);
  const f = raise(s, false);
  expect(f.freed).toBe(false);
  years(s, 9);
  expect(until(s)?.eventId).toBe('foster_wedding');
  expect(EVENTS.foster_wedding.options[0].blocked!(s, {})).toBeTruthy(); // a slave cannot marry
  const money = s.player.money; const clients = s.player.clients;
  EVENTS.foster_wedding.options[2].effect(s, {}); s.pending = [];
  expect(f.freed).toBe(true);
  expect(f.name).toBe('Gaius Plinius Felix');
  expect(s.player.money).toBe(money - TAX);
  expect(s.player.clients).toBe(clients + 4);
  // he dies before his son is grown; the widow brings the boy
  years(s, 16);
  const ev = until(s);
  expect(ev?.eventId).toBe('foster_death');
  EVENTS.foster_death.options[2].effect(s, ev.ctx); s.pending = [];
  expect(foster(s)).toBeUndefined();
  years(s, 3);
  expect(until(s)?.eventId).toBe('foster_son');
  expect(EVENTS.foster_son.text(s, {})).toContain('is dead');
  expect(EVENTS.foster_son.options[0].hint!(s, {})).not.toContain('loyalty');
});

it('the heir inherits his father\'s foster-brother: the old man comes to him, and his tomb names both', () => {
  const s = game(91);
  const f = raise(s);
  const father = player(s);
  years(s, 38); // both are 54
  const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 20, nomen: 'Plinius', praenomen: 'Lucius', faction: 'moderates', fatherId: s.playerId });
  father.childrenIds.push(son.id);
  playerDies(s, 'of a fever');
  expect(s.playerId).toBe(son.id);
  s.pending = []; s.player.inRome = true; s.player.money = 20000; s.flags.fosterAt = -1e9;
  expect(foster(s)).toBeUndefined(); // the succession clears the father's thread
  let ev = until(s);
  expect(ev?.eventId).toBe('foster_heir');
  expect(EVENTS.foster_heir.text(s, ev.ctx)).toContain('Gaius Plinius');
  expect(EVENTS.foster_heir.options[1].hidden!(s, ev.ctx)).toBe(true); // already free: no freeing, no selling
  EVENTS.foster_heir.options[0].effect(s, ev.ctx); s.pending = [];
  expect(foster(s)?.id).toBe(f.id); // the son has no foster-brother of his own, so the old man's life becomes his
  years(s, 4);
  ev = until(s);
  expect(ev?.eventId).toBe('foster_death');
  const text = EVENTS.foster_death.text(s, ev.ctx);
  expect(text).toContain('conlactaneo et patrono');
  expect(text).toContain('his patron\'s heir');
  const money = s.player.money;
  EVENTS.foster_death.options[2].effect(s, ev.ctx);
  expect(s.player.money).toBe(money - PYRE);
  expect(household(s).some((x) => x.id === f.id)).toBe(false);
});

it('a father\'s foster-brother who died a slave: the heir may free him, or sell him as Cato advised', () => {
  for (const pick of [1, 3]) {
    const s = game(55 + pick);
    const f = raise(s, false);
    const father = player(s);
    years(s, 30);
    const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 18, nomen: 'Plinius', praenomen: 'Marcus', faction: 'moderates', fatherId: s.playerId });
    father.childrenIds.push(son.id);
    playerDies(s, 'in his sleep');
    s.pending = []; s.player.inRome = true; s.player.money = 20000; s.flags.fosterAt = -1e9;
    const ev = until(s);
    expect(ev?.eventId).toBe('foster_heir');
    expect(EVENTS.foster_heir.options[2].blocked!(s, ev.ctx)).toBeTruthy(); // a slave cannot retire
    const money = s.player.money;
    EVENTS.foster_heir.options[pick].effect(s, ev.ctx);
    if (pick === 3) { expect(household(s).some((x) => x.id === f.id)).toBe(false); expect(s.player.money).toBeGreaterThan(money); continue; }
    expect(f.freed).toBe(true); expect(f.name).toBe('Marcus Plinius Felix'); expect(s.player.money).toBe(money - TAX); expect(foster(s)?.id).toBe(f.id);
    // freed by the son, not by the boy he grew up with: his stone names one as foster-brother, the other as patron
    s.pending = []; years(s, 5);
    const d = until(s);
    expect(d?.eventId).toBe('foster_death');
    const text = EVENTS.foster_death.text(s, d.ctx);
    expect(text).toContain('his foster-brother (conlactaneo), and for Marcus Plinius, his patron (patrono)');
  }
});
