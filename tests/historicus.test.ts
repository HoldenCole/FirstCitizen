import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { legacyLines } from '../src/engine/legacyLines';
import { provState } from '../src/engine/provstate';
import { braggartOdds, headSince, historicusMonthly, subjects } from '../src/engine/historicus';
import { shortName } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const EVT = () => EVENTS.historicus_letter;
const drive = (s: GameState, n = 4000) => { for (let k = 0; k < n && !s.pending.length; k++) historicusMonthly(s); return s.pending[0]; };
/** a man of the catiline start who stood against Catiline in 63 BC, and is 50 in 40 BC, when Sallust is writing */
function catilinarian(seed = 351): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario: 'catiline' });
  s.pending = []; s.year = -40;
  const pc = s.people[s.playerId];
  pc.birthYear = -90; pc.dignitas = 100; pc.exiled = false;
  s.arcs = { catiline: { stage: 6, tally: -2, stances: ['Informed the consul of the meeting at Laeca\'s house, 63 BC'] } };
  return s;
}

it('Sallust asks a man of 63 BC what he saw of Catiline; the plain answer goes into the history, the chronicle and the last screen', () => {
  const s = catilinarian();
  const pe = drive(s);
  expect(pe?.eventId).toBe('historicus_letter');
  expect(pe.ctx).toMatchObject({ h: 'sallust', kind: 'arc', ev: 'the conspiracy of Catiline', work: 'Conspiracy of Catiline', pid: s.playerId });
  expect(EVT().title(s, pe.ctx)).toBe('A Letter from Sallust');
  expect(EVT().text(s, pe.ctx)).toContain('informed the consul of the meeting at Laeca\'s house');
  const pc = s.people[s.playerId];
  const dig = pc.dignitas, pres = s.families[s.playerFamilyId].prestige;
  s.pending = [];
  EVT().options[0].effect(s, pe.ctx);
  expect(pc.dignitas).toBe(dig + 2);
  expect(s.families[s.playerFamilyId].prestige).toBe(pres + 1);
  expect(legacyLines(s).join(' ')).toContain('In Sallust\'s Conspiracy of Catiline: “');
  expect(s.player.houseHistory.at(-1)).toMatch(/^40 BC: in Sallust's Conspiracy of Catiline: “.+during the conspiracy of Catiline/);
  // once in a life
  delete s.flags.historiaAt;
  for (let k = 0; k < 2000; k++) historicusMonthly(s);
  expect(s.pending.length).toBe(0);
});

it('no letter where no historian is writing, and none about a deed of the head before him', () => {
  const s = catilinarian();
  s.year = -50; // after Polybius, before Sallust
  for (let k = 0; k < 3000; k++) historicusMonthly(s);
  expect(s.pending.length).toBe(0);
  // in 40 BC, but the stance of 63 BC was his father's: the chronicle records the old head's death in 45 BC
  s.year = -40;
  s.player.houseHistory.push('45 BC: death of Gaius Plinius Secundus, Consul, aged 70.');
  expect(headSince(s)).toBe(-45);
  expect(subjects(s).some((x) => x.kind === 'arc')).toBe(false);
  s.people[s.playerId].offices = [];
  for (let k = 0; k < 3000; k++) historicusMonthly(s);
  expect(s.pending.length).toBe(0);
});

it('a prosecution he won and a treason trial he walked out of are his record too; a crisis outranks them', () => {
  const s = catilinarian();
  s.log.push({ year: -64, month: 3, text: 'You win your prosecution: Q. Curius is condemned and goes into exile.', kind: 'good' });
  s.sflags.maiestasWalkoutBy = s.playerId; s.sflags.maiestasWalkoutOf = 'P. Autronius'; s.flags.maiestasWalkoutYear = -65;
  const list = subjects(s);
  expect(list).toEqual(expect.arrayContaining([
    expect.objectContaining({ kind: 'trial', year: -64, ev: 'the trial of Q. Curius', deed: 'prosecuted Q. Curius before the jury, and won' }),
    expect.objectContaining({ kind: 'trial', year: -65, ev: 'the trial of P. Autronius for treason' }),
  ]));
  expect(drive(s).ctx.kind).toBe('arc');
  s.pending = []; s.arcs = {}; delete s.flags.historiaAt;
  const pe = drive(s);
  expect(pe.ctx).toMatchObject({ h: 'sallust', kind: 'trial', ev: 'the trial of Q. Curius', work: 'Conspiracy of Catiline' });
});

it('an embellished account is praised, or contradicted at the odds the hint states', () => {
  const base = catilinarian();
  const pe = drive(base);
  base.pending = [];
  expect(EVT().options[1].hint!(base, pe.ctx)).toContain(`${Math.round(braggartOdds(pe.ctx) * 100)}% someone who was there contradicts you`);
  let praised = 0, bragged = 0;
  for (let r = 1; r < 200 && (!praised || !bragged); r++) {
    const s: GameState = JSON.parse(JSON.stringify(base));
    s.rng = r * 7919;
    const pres = s.families[s.playerFamilyId].prestige;
    EVT().options[1].effect(s, pe.ctx);
    const d = s.people[s.playerId].dignitas - 100;
    if (d === 5) { praised++; expect(s.families[s.playerFamilyId].prestige).toBe(pres + 3); expect(s.sflags.historiaLine).toContain('bore himself well'); }
    else { bragged++; expect(d).toBe(-3); expect(s.families[s.playerFamilyId].prestige).toBe(pres); expect(s.sflags.historiaLine).toContain('made much of his part'); }
  }
  expect(praised).toBeGreaterThan(0);
  expect(bragged).toBeGreaterThan(0);
});

it('Tacitus asks a man of AD 69; he may ask to be written in, as Pliny did; a dead Tacitus writes no letters', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 352, scenario: 'trajan' });
  s.pending = []; s.year = 108;
  const pc = s.people[s.playerId];
  pc.birthYear = 45; pc.dignitas = 100;
  s.arcs = { four_emperors: { stage: 6, tally: 2, stances: ['Went up the burning Capitol with Flavius Sabinus, AD 69'] } };
  const pe = drive(s);
  expect(pe.ctx).toMatchObject({ h: 'tacitus_h', ev: 'the year of the four emperors', work: 'Histories' });
  s.pending = [];
  const ask = EVT().options[2];
  expect(ask.labelFn!(s, pe.ctx)).toBe('Ask to be written in, as Pliny did.');
  s.player.influence = 2;
  expect(ask.blocked!(s, pe.ctx)).toContain('3 influence');
  s.player.influence = 10;
  expect(ask.blocked!(s, pe.ctx)).toBeNull();
  const pres = s.families[s.playerFamilyId].prestige;
  ask.effect(s, pe.ctx);
  expect(s.player.influence).toBe(7);
  expect(pc.dignitas).toBe(103);
  expect(s.families[s.playerFamilyId].prestige).toBe(pres + 3);
  expect(legacyLines(s).join(' ')).toContain(`In Tacitus' Histories: “${shortName(pc)} went up the burning Capitol with Flavius Sabinus`);
  expect(s.sflags.historiaLine).toContain('went up the burning Capitol with Flavius Sabinus');
  // the heir is his own man: his father's line is not what he left, and he may be asked in his turn
  s.people.heir = { ...pc, id: 'heir', offices: [] };
  s.playerId = 'heir';
  expect(legacyLines(s).join(' ')).not.toContain('Tacitus');
  // a dead Tacitus writes to no one
  s.playerId = pc.id; delete s.sflags.historiaOf; delete s.flags.historiaAt;
  const t = Object.values(s.people).find((p) => p.hist === 'tacitus');
  expect(t).toBeDefined();
  t!.alive = false;
  for (let k = 0; k < 3000; k++) historicusMonthly(s);
  expect(s.pending.length).toBe(0);
});

it('Livy asks about a war commanded; Ammianus about a consulship; a refusal leaves him out, and the opening never repeats', () => {
  const s = catilinarian(353);
  s.year = -20; s.arcs = {};
  s.people[s.playerId].birthYear = -70;
  provState(s, 'gallia_transalpina').battles = [{ year: -30, won: true, enemy: 'the Gallic tribes', at: 0.5 }, { year: -29, won: false, enemy: 'the Gallic tribes', at: 0.4 }];
  const pe = drive(s);
  expect(pe.ctx).toMatchObject({ h: 'livy', kind: 'war', ev: 'the conquest of Gaul', deed: 'fought two battles against the Gallic tribes in Gallia Transalpina, and won one' });
  s.pending = [];
  EVT().options[3].effect(s, pe.ctx);
  expect(s.sflags.historiaOf).toBe(s.playerId);
  expect(legacyLines(s).join(' ')).not.toContain('Livy');

  const late = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 354, scenario: 'constantine' });
  late.pending = []; late.year = 385;
  const pc = late.people[late.playerId];
  pc.birthYear = 320; pc.offices.push({ office: 'consul', year: 370 });
  const first = drive(late);
  expect(first.ctx).toMatchObject({ h: 'ammianus', kind: 'office', ev: 'his consulship' });
  const text = EVT().text(late, first.ctx);
  expect(text).toContain('during your consulship');
  expect(text).toContain('lists of magistrates');
  expect(text).not.toMatch(/%/);
  // the next letter (a new man of the house, say) opens another way
  late.pending = []; delete late.flags.historiaAt;
  const second = drive(late);
  expect(second.ctx.o).not.toBe(first.ctx.o);
});
