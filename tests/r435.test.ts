// Round 435: the druids. Diviciacus of the Aedui in Rome (61 BC), the serpents' egg at Claudius' tribunal (AD 48) and
// the crossing to Mona (AD 60): each once, in its year, a scene for a man who is there and a line for anyone else; the
// choices do what their hints say, and the Aeduan goes into the house's record.
import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { DRUID_DAYS, DRU, druidaeMonthly, holds, there } from '../src/engine/druidae';
import { exterus } from '../src/engine/exteri';
import { foreignOf } from '../src/engine/foreignState';
import { enlist } from '../src/engine/soldierState';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const day = (id: string) => DRUID_DAYS.find((d) => d.id === id)!;

/** The day's year and month: a man of 40 in Rome, a senator unless asked otherwise, rich enough for a dinner, no wars;
 *  under the Principate the reigning Caesar is given the day's history key. */
function at(id: string, opt: { senator?: boolean; age?: number; money?: number } = {}): GameState {
  const d = day(id);
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 5, scenario: d.year < 0 ? 'catiline' : 'nero' } as never);
  s.year = d.year; s.month = d.month;
  s.world.wars = [];
  if (d.year > 0) {
    s.era = 'principate';
    const pr = s.people[s.princepsId!];
    pr.hist = d.caesar ?? 'nero_f'; pr.alive = true; pr.opinion = 0;
  }
  const pc = player(s);
  pc.birthYear = d.year - (opt.age ?? 40); pc.birthMonth = 0; pc.senator = opt.senator ?? true; pc.exiled = false; pc.alive = true;
  pc.dignitas = 40; pc.health = 80;
  s.player.inRome = true; s.player.money = opt.money ?? 10_000; s.player.popularity = 40; s.player.stress = 30;
  s.player.command = undefined; s.player.post = undefined; s.player.staffPost = undefined; s.player.soldier = undefined;
  if (d.power) { const f = s.foreign?.[d.power]; if (f) delete f.gone; }
  s.pending = []; s.log = [];
  return s;
}
/** Mona: the same man, in the ranks of the army in Britain. */
function inBritain(): GameState {
  const s = at('dr_mona');
  enlist(s, 'britannia');
  return s;
}

it('each day comes once, in its year, to a man who is there', () => {
  for (const d of DRUID_DAYS) {
    const s = d.id === 'dr_mona' ? inBritain() : at(d.id);
    expect(holds(s, d), d.id).toBe(true);
    expect(there(s, d), d.id).toBe(true);
    druidaeMonthly(s);
    expect(s.pending.map((p) => p.eventId), d.id).toEqual([d.id]);
    expect(EVENTS[d.id].valid!(s, {}), d.id).toBe(true);
    expect(s.log.some((l) => l.text === d.away), d.id).toBe(false);
    s.pending = [];
    druidaeMonthly(s);
    s.month = 11; druidaeMonthly(s);
    expect(s.pending.length, d.id).toBe(0);
    // a month early, nothing
    const early = d.id === 'dr_mona' ? inBritain() : at(d.id);
    early.month = d.month - 1;
    druidaeMonthly(early);
    expect(early.pending.length, d.id).toBe(0);
    expect(early.flags[d.id], d.id).toBeUndefined();
  }
});

it('anyone else hears one line, and nobody hears anything when the day cannot be', () => {
  // away from Rome, or not serving in Britain
  for (const d of DRUID_DAYS) {
    const s = at(d.id);
    s.player.inRome = false;
    druidaeMonthly(s);
    expect(s.pending.length, d.id).toBe(0);
    expect(s.log.filter((l) => l.text === d.away && l.kind === 'world').length, d.id).toBe(1);
  }
  // the Serpents' egg needs a man of 25 at the tribunal; a boy hears the line
  const boy = at('dr_anguinum', { age: 20 });
  expect(there(boy, day('dr_anguinum'))).toBe(false);
  druidaeMonthly(boy);
  expect(boy.log.some((l) => /druid's egg/.test(l.text))).toBe(true);
  // ...and Claudius must reign
  const other = at('dr_anguinum');
  other.people[other.princepsId!].hist = 'nero_f';
  druidaeMonthly(other);
  expect(other.pending.length + other.log.length).toBe(0);
  // Diviciacus needs his people standing; Mona needs the Britons
  const gone = at('dr_diviciacus');
  foreignOf(gone, 'gauls').gone = true;
  druidaeMonthly(gone);
  expect(gone.pending.length + gone.log.length).toBe(0);
  const late = inBritain();
  foreignOf(late, 'britons').gone = true;
  druidaeMonthly(late);
  expect(late.pending.length + late.log.length).toBe(0);
  // a scene already waiting is dropped when the man leaves Rome
  const left = at('dr_diviciacus');
  druidaeMonthly(left);
  left.player.inRome = false;
  expect(EVENTS.dr_diviciacus.valid!(left, {})).toBe(false);
});

it('the Aedui: a senator speaks, a man with the money dines him, and the Aeduan goes into the record', () => {
  const opts = EVENTS.dr_diviciacus.options;
  // only a senator speaks in the House; a dinner needs the money
  const plain = at('dr_diviciacus', { senator: false, money: 100 });
  expect(opts[0].blocked!(plain, {})).toMatch(/senator/);
  expect(opts[1].blocked!(plain, {})).toMatch(/spare/);
  expect(opts[2].blocked).toBeUndefined();
  // speak
  const a = at('dr_diviciacus');
  const out = opts[0].effect(a, {});
  expect(foreignOf(a, 'gauls').you).toBe(DRU.divSpeakRegard);
  expect(player(a).dignitas).toBe(40 + DRU.divSpeakDig);
  expect(out).toMatch(/regard for you \+10 \(0 → 10\)/);
  expect(exterus(a, 'gauls', 'Diviciacus')?.role).toBe('envoy');
  // dine: the money, the regard, and one of the two omens
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const b = at('dr_diviciacus');
    b.rng = seed;
    const text = opts[1].effect(b, {});
    expect(b.player.money).toBe(10_000 - DRU.divDinner);
    expect(foreignOf(b, 'gauls').you).toBe(DRU.divDinnerRegard);
    expect([30 + DRU.divBirdsGood, 30 + DRU.divBirdsBad]).toContain(b.player.stress);
    expect(text).toMatch(b.player.stress < 30 ? /right/ : /left/);
    expect(exterus(b, 'gauls', 'Diviciacus')?.role).toBe('guest');
  }
  // the Forum
  const c = at('dr_diviciacus');
  opts[2].effect(c, {});
  expect(c.player.popularity).toBe(40 + DRU.divForumPop);
  expect(foreignOf(c, 'gauls').you).toBe(DRU.divForumRegard);
});

it('the egg: silence costs sleep, a plea costs Caesar\'s favour at its stated odds, learning can please him', () => {
  const opts = EVENTS.dr_anguinum.options;
  const a = at('dr_anguinum');
  opts[0].effect(a, {});
  expect(a.player.stress).toBe(30 + DRU.angQuiet);
  const seen = new Set<number>();
  for (let seed = 1; seed <= 40; seed++) {
    const b = at('dr_anguinum');
    b.rng = seed;
    const text = opts[1].effect(b, {});
    const op = b.people[b.princepsId!].opinion;
    expect([DRU.angPlead, DRU.angPlead + DRU.angPleadMore]).toContain(op);
    expect(text).toContain(`Caesar's opinion −${-op}`);
    expect(player(b).dignitas).toBe(40 + DRU.angPleadDig);
    seen.add(op);
  }
  expect(seen.size).toBe(2);
  const outcomes = new Set<string>();
  for (let seed = 1; seed <= 40; seed++) {
    const c = at('dr_anguinum');
    c.rng = seed;
    expect(opts[2].hint!(c, {})).toMatch(/Learning check \(\d+%\)/);
    opts[2].effect(c, {});
    const op = c.people[c.princepsId!].opinion;
    const dig = player(c).dignitas - 40;
    if (op === DRU.angEggCaesar) { expect(dig).toBe(DRU.angEggDig); outcomes.add('won'); } else { expect(op).toBe(0); expect(dig).toBe(DRU.angEggFail); outcomes.add('lost'); }
  }
  expect(outcomes.size).toBe(2);
});

it('Mona: a soldier in Britain is there, and each choice does what it says', () => {
  const opts = EVENTS.dr_mona.options;
  // in Rome, or serving elsewhere, a man only hears of it
  const elsewhere = at('dr_mona');
  enlist(elsewhere, 'syria');
  expect(there(elsewhere, day('dr_mona'))).toBe(false);
  // a legate on the governor's staff in Britain is there too
  const legate = at('dr_mona');
  legate.player.inRome = false;
  legate.player.staffPost = { governorId: 'x', province: 'britannia', role: 'legate', untilYear: 61 } as never;
  expect(there(legate, day('dr_mona'))).toBe(true);
  const seen = new Set<string>();
  for (let seed = 1; seed <= 30; seed++) {
    const s = inBritain();
    s.rng = seed;
    expect(opts[0].hint!(s, {})).toMatch(/Martial check \(\d+%\)/);
    opts[0].effect(s, {});
    const dig = player(s).dignitas - 40;
    const hp = player(s).health - 80;
    if (dig === DRU.monFirstDig) { expect(hp).toBe(0); seen.add('first'); } else { expect(dig).toBe(0); expect(hp).toBe(DRU.monFirstWound); seen.add('wounded'); }
  }
  expect(seen.size).toBe(2);
  const b = inBritain();
  opts[1].effect(b, {});
  expect(player(b).dignitas).toBe(40 + DRU.monShameDig);
  expect(b.player.stress).toBe(30 + DRU.monShameStress);
  const c = inBritain();
  const text = opts[2].effect(c, {});
  expect(foreignOf(c, 'britons').you).toBe(DRU.monSpareRegard);
  expect(player(c).dignitas).toBe(40 + DRU.monSpareDig);
  expect(text).not.toMatch(/undefined|NaN/);
});
