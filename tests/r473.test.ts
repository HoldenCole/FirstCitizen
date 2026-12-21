// R473: a king's plea reaches Caesar's council under the Empire; the AD 98 start's young man in Trajan's Dacian wars;
// Domitian's wars in the world's news; Syphax's centurions (213 BC) and grain from Egypt (210 BC) for the first start.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import type { GameState, Person } from '../src/engine/types';
import { foreignWarsMonthly } from '../src/engine/foreignWars';
import { COUNCIL } from '../src/engine/foreign';
import { histWarsMonthly } from '../src/engine/histwars';
import { governorOf } from '../src/engine/provstate';
import { enlist } from '../src/engine/soldierState';
import { exterus, recordsNamed } from '../src/engine/exteri';
import { DAC, bellumDacicumMonthly, seatOf } from '../src/engine/bellumDacicum';
import { AFR, amiciAfricaeMonthly } from '../src/engine/amiciAfricae';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { player } from '../src/engine/util';

const game = (scenario: string, seed: number, background = 'nobilis'): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed, scenario } as never);
  s.pending = [];
  return s;
};
const pendingIds = (s: GameState): string[] => s.pending.map((p) => p.eventId);

// ————— 1. the plea in Caesar's council —————

/** A praetorian senator Caesar regards well, in Rome in October AD 100, with Armenia losing a war to Parthia and its
 *  plea due. */
function councillor(seed: number, hist?: string): GameState {
  const s = game('trajan', seed);
  const pc = player(s);
  pc.birthYear = 55; pc.senator = true; pc.exiled = false;
  pc.offices.push({ office: 'praetor', year: 95 } as never);
  s.player.inRome = true;
  s.year = 100; s.month = 10;
  const pr = s.people[s.princepsId!];
  pr.opinion = 30;
  if (hist) pr.hist = hist;
  delete s.flags.consiliumYear;
  s.world.wars = [];
  s.foreignWars = [{ id: 'armenia_parthia', by: 'parthia', on: 'armenia', started: 99, score: 2, plea: 'due' }];
  return s;
}
const caesar = (s: GameState): Person => s.people[s.princepsId!];

describe("R473: a king's plea in Caesar's council", () => {
  it('reaches a man Caesar calls to his council, with the lean and the odds on every option', () => {
    const s = councillor(3);
    foreignWarsMonthly(s);
    const pe = s.pending.find((p) => p.eventId === 'fw_plea_caesar');
    expect(pe, 'plea in council').toBeTruthy();
    expect(s.foreignWars![0].plea).toBe('heard');
    expect(s.flags.fwCaesarYear).toBe(100);
    expect(pe!.ctx.lean).toBe('war'); // Trajan
    expect(pe!.ctx.ally).toBe('armenia');
    expect(pe!.ctx.where).toBeUndefined();
    const ev = EVENTS.fw_plea_caesar;
    expect(ev.valid!(s, pe!.ctx)).toBe(true);
    const text = ev.text(s, pe!.ctx);
    expect(text).toMatch(/envoys of/);
    expect(text).toMatch(/suppliants/);
    expect(text).toMatch(/feared beyond the frontier/);
    expect(ev.title(s, pe!.ctx)).toBe("Caesar's Council: A Plea from Armenia");
    for (const o of ev.options) {
      const h = o.hint!(s, pe!.ctx);
      expect(h).toMatch(/\d/);
      expect(h).toMatch(/Caesar leans to war and will write to/);
      expect(h).toMatch(/%/);
    }
    expect(ev.options[0].hint!(s, pe!.ctx)).toMatch(new RegExp(`Caesar's opinion \\+${COUNCIL.agree} \\(he leans to war\\)`));
    expect(ev.options[1].hint!(s, pe!.ctx)).toMatch(new RegExp(`Caesar's opinion −${COUNCIL.agree} \\(he leans to war\\)`));
  });

  it('resolves as the hints say: Caesar answers as he leans, your counsel moves what he and the courts think of you', () => {
    const expected = [COUNCIL.agree, -COUNCIL.agree, COUNCIL.echo, 0];
    for (let opt = 0; opt < 4; opt++) {
      const s = councillor(10 + opt);
      foreignWarsMonthly(s);
      s.pending = s.pending.filter((p) => p.eventId === 'fw_plea_caesar');
      expect(s.pending.length).toBe(1);
      const op = caesar(s).opinion;
      const arm = s.foreign!.armenia.you ?? 0, par = s.foreign!.parthia.you ?? 0;
      const armAtt = s.foreign!.armenia.attitude, parAtt = s.foreign!.parthia.attitude;
      const out = resolveEvent(s, opt);
      expect(out.length).toBeGreaterThan(20);
      expect(caesar(s).opinion).toBe(Math.min(100, op + expected[opt]));
      if (opt === 0) { expect(s.foreign!.armenia.you).toBe(arm + 15); expect(s.foreign!.parthia.you).toBe(par - 10); }
      if (opt === 1) { expect(s.foreign!.armenia.you).toBe(arm - 15); expect(s.foreign!.parthia.you).toBe(par + 10); }
      // a Caesar who leans to war writes: the invader obeys (the war ends) or does not (his attitude falls)
      const ended = (s.foreignWars ?? []).length === 0;
      if (ended) expect(s.foreign!.armenia.attitude).toBe(Math.min(100, armAtt + 15));
      else expect(s.foreign!.parthia.attitude).toBe(Math.max(-100, parAtt - 15));
    }
  });

  it('a Caesar who leans to peace writes to no one, whatever is said', () => {
    const s = councillor(21, 'hadrian');
    foreignWarsMonthly(s);
    const pe = s.pending.find((p) => p.eventId === 'fw_plea_caesar')!;
    expect(pe.ctx.lean).toBe('peace');
    expect(EVENTS.fw_plea_caesar.options[0].hint!(s, pe.ctx)).toMatch(/Caesar leans to peace and will write to no one/);
    s.pending = [pe];
    const att = s.foreign!.armenia.attitude, op = caesar(s).opinion;
    resolveEvent(s, 0); // urge the letter, against his lean
    expect(s.foreignWars!.length).toBe(1);
    expect(s.foreign!.armenia.attitude).toBe(Math.max(-100, att - 10));
    expect(caesar(s).opinion).toBe(op - COUNCIL.agree);
  });

  it('comes at most once a year, and not to a man Caesar does not call; the Senate still hears pleas before AD 14', () => {
    const s = councillor(31);
    foreignWarsMonthly(s);
    expect(pendingIds(s)).toContain('fw_plea_caesar');
    s.pending = [];
    s.foreignWars = [{ id: 'armenia_parthia', by: 'parthia', on: 'armenia', started: 99, score: 2, plea: 'due' }];
    foreignWarsMonthly(s);
    expect(pendingIds(s)).not.toContain('fw_plea_caesar');
    expect(s.log.some((l) => /come to Caesar for help/.test(l.text))).toBe(true);
    const t = councillor(32);
    caesar(t).opinion = 0;
    delete t.flags.amicus;
    foreignWarsMonthly(t);
    expect(pendingIds(t)).not.toContain('fw_plea_caesar');
    // under the Republic the Senate's hearing is as it was
    const r = game('social', 33);
    r.year = -89; r.month = 10;
    player(r).senator = true; r.player.inRome = true;
    r.foreignWars = [{ id: 'pontus_bithynia', by: 'pontus', on: 'bithynia', started: -90, score: 2, plea: 'due' }];
    r.foreign!.bithynia.attitude = 40;
    foreignWarsMonthly(r);
    expect(pendingIds(r)).toContain('fw_plea');
    expect(pendingIds(r)).not.toContain('fw_plea_caesar');
  });

  it("on Caesar's road the plea is heard where he is, and the scene says so", () => {
    const s = game('trajan', 41);
    const pr = s.people[s.princepsId!];
    s.era = 'principate'; pr.hist = 'hadrian'; pr.alive = true;
    const pc = player(s);
    pc.senator = true; pc.exiled = false; pc.birthYear = 85;
    s.player.inRome = false; s.player.command = undefined; s.player.soldier = undefined; s.player.post = undefined; s.player.staffPost = undefined;
    s.year = 130; s.month = 4;
    s.sflags.cmIter = 'it_hadrianus2'; s.sflags.cmWho = s.playerId;
    delete s.flags.consiliumYear;
    s.world.wars = [];
    s.foreignWars = [{ id: 'armenia_parthia', by: 'parthia', on: 'armenia', started: 129, score: 2, plea: 'due' }];
    // before October the envoys come in some month of the year: try until they do
    for (let i = 0; i < 200 && s.foreignWars[0]?.plea === 'due'; i++) foreignWarsMonthly(s);
    const pe = s.pending.find((p) => p.eventId === 'fw_plea_caesar');
    expect(pe, 'plea on the road').toBeTruthy();
    expect(pe!.ctx.where).toBe('at Jerusalem');
    const ev = EVENTS.fw_plea_caesar;
    expect(ev.valid!(s, pe!.ctx)).toBe(true);
    const text = ev.text(s, pe!.ctx);
    expect(text).toMatch(/at Jerusalem|At Jerusalem/);
    expect(text).not.toMatch(/palace|long hall/);
    delete s.sflags.cmIter;
    expect(ev.valid!(s, pe!.ctx)).toBe(false);
  });
});

// ————— 2. the Dacian wars —————

/** The AD 98 start's young man in January AD 101, with this year's governors chosen (the men who held a praetorship or
 *  a consulship last year) and the Dacian war broken out. */
function dacianYear(seed: number, background = 'nobilis'): GameState {
  const s = game('trajan', seed, background);
  s.year = 101; s.month = 0;
  const men = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.id !== s.playerId && p.gender !== 'f' && s.year - p.birthYear >= 30);
  for (const p of men.slice(0, 80)) p.offices.push({ office: 'praetor', year: 100 } as never);
  s.world.wars = [];
  histWarsMonthly(s);
  return s;
}

describe("R473: the AD 98 start's young man in Trajan's Dacian wars", () => {
  it('is offered a tribune\'s place under the legate of Moesia when the war breaks out, and goes', () => {
    const s = dacianYear(5);
    expect(s.world.wars.some((w) => w.hist === 'dacia')).toBe(true);
    const gov = governorOf(s, 'moesia');
    expect(gov, 'a legate of Moesia').toBeTruthy();
    expect(s.year - player(s).birthYear).toBeGreaterThanOrEqual(DAC.minAge);
    s.pending = [];
    bellumDacicumMonthly(s);
    const pe = s.pending.find((p) => p.eventId === 'dac_tribunus');
    expect(pe, 'the offer').toBeTruthy();
    expect(s.flags.dacTrib101).toBe(101);
    const ev = EVENTS.dac_tribunus;
    expect(ev.text(s, pe!.ctx)).toMatch(/tribune/);
    expect(ev.options[0].hint!(s, pe!.ctx)).toMatch(/until the end of AD 102/);
    s.pending = [pe!];
    resolveEvent(s, 0);
    expect(s.player.staffPost?.province).toBe('moesia');
    expect(s.player.staffPost?.role).toBe('tribune');
    expect(s.player.staffPost?.untilYear).toBe(102);
    expect(seatOf(s)).toBe('staff');
    // once for the war: no second offer in its year
    s.player.staffPost = undefined; s.player.inRome = true; s.pending = [];
    s.month = 2;
    bellumDacicumMonthly(s);
    expect(pendingIds(s)).not.toContain('dac_tribunus');
  });

  it('is not offered to a man of a humble house, a senator, or a man already serving', () => {
    const humble = dacianYear(6, 'plebs');
    bellumDacicumMonthly(humble);
    expect(pendingIds(humble)).not.toContain('dac_tribunus');
    const sen = dacianYear(7);
    player(sen).senator = true;
    bellumDacicumMonthly(sen);
    expect(pendingIds(sen)).not.toContain('dac_tribunus');
  });

  it('an officer on the Danube lives Tapae, the bridge, the king\'s death and the treasure, each once', () => {
    const s = dacianYear(8);
    s.pending = [];
    bellumDacicumMonthly(s);
    s.pending = s.pending.filter((p) => p.eventId === 'dac_tribunus');
    resolveEvent(s, 0);
    // Tapae is fought in the summer
    s.month = 5;
    s.sflags.hwc_dacia_tapae = 'won';
    bellumDacicumMonthly(s);
    expect(pendingIds(s)).toContain('dac_tapae');
    const tap = EVENTS.dac_tapae;
    expect(tap.text(s, {})).toMatch(/mushroom/);
    expect(tap.text(s, {})).toMatch(/his own clothes/);
    for (const o of tap.options) expect(o.hint!(s, {})).toMatch(/\d/);
    const pr = s.people[s.princepsId!];
    const op = pr.opinion;
    resolveEvent(s, 0);
    expect(pr.opinion).toBe(Math.min(100, op + DAC.tapCloakCaesar));
    s.month = 6;
    bellumDacicumMonthly(s);
    expect(pendingIds(s)).not.toContain('dac_tapae');
    // the bridge, AD 105, on the second war's staff
    s.year = 105; s.month = 4;
    s.player.staffPost!.untilYear = 106;
    bellumDacicumMonthly(s);
    expect(pendingIds(s)).toEqual(['dac_pons']);
    expect(EVENTS.dac_pons.text(s, {})).toMatch(/Twenty piers/);
    resolveEvent(s, 2);
    // the fall of Sarmizegetusa: the war is over, the tribune still on the Danube
    s.year = 106; s.month = 7;
    s.sflags.hwc_dacia_sarmizegetusa = 'won';
    s.world.wars = s.world.wars.filter((w) => w.hist !== 'dacia');
    s.foreign!.dacians.friend = 'Bicilis, the king\'s companion';
    bellumDacicumMonthly(s);
    expect(pendingIds(s)).toEqual(['dac_rex']);
    expect(EVENTS.dac_rex.text(s, {})).toMatch(/Decebalus/);
    resolveEvent(s, 1);
    // the treasure, the month after: Bicilis knows the house, and says where the gold is
    bellumDacicumMonthly(s);
    expect(pendingIds(s)).not.toContain('dac_thesaurus');
    s.month = 8;
    bellumDacicumMonthly(s);
    expect(pendingIds(s)).toEqual(['dac_thesaurus']);
    const th = EVENTS.dac_thesaurus;
    expect(th.text(s, {})).toMatch(/drank with you in Rome/);
    expect(th.text(s, {})).toMatch(/Sargetia/);
    // a Bicilis met by another road (the guest-friend lists) is known, but not from the envoys' lodging
    s.foreign!.dacians.friend = 'Bicilis';
    expect(th.text(s, {})).toMatch(/You know him, and he knows you at once/);
    expect(th.text(s, {})).not.toMatch(/drank with you/);
    s.foreign!.dacians.friend = 'Bicilis, the king\'s companion';
    expect(th.options[0].hint!(s, {})).toMatch(/\+20% because he knows you/);
    resolveEvent(s, 0);
    // one record for the man (R501): the guest-friend's own, under the label his friendship gave him
    expect(recordsNamed(s, 'dacians', 'Bicilis').map((x) => x.name)).toEqual(['Bicilis, the king\'s companion']);
    s.month = 9;
    bellumDacicumMonthly(s);
    expect(s.pending.length).toBe(0);
  });

  it('a legionary in Moesia lives Tapae in the ranks, but the treasure is for officers; a man at home lives none', () => {
    const s = dacianYear(9, 'miles');
    s.pending = [];
    enlist(s, 'moesia');
    s.month = 5;
    s.sflags.hwc_dacia_tapae = 'won';
    bellumDacicumMonthly(s);
    expect(seatOf(s)).toBe('ranks');
    expect(pendingIds(s)).toEqual(['dac_tapae']);
    expect(EVENTS.dac_tapae.options[0].hint!(s, {})).toMatch(/Renown \+3/);
    const sol = s.player.soldier!;
    const r = sol.renown;
    resolveEvent(s, 0);
    expect(sol.renown).toBe(r + DAC.tapCloakRenown);
    s.year = 106; s.month = 7;
    s.sflags.hwc_dacia_sarmizegetusa = 'won';
    s.world.wars = s.world.wars.filter((w) => w.hist !== 'dacia');
    bellumDacicumMonthly(s);
    expect(pendingIds(s)).toEqual(['dac_rex']);
    resolveEvent(s, 1);
    s.month = 8;
    bellumDacicumMonthly(s);
    expect(pendingIds(s)).not.toContain('dac_thesaurus');
    // at home in Rome: none of it
    const h = dacianYear(10);
    h.pending = [];
    h.flags.dacTrib101 = 101; // the offer declined
    h.month = 5; h.sflags.hwc_dacia_tapae = 'won';
    bellumDacicumMonthly(h);
    expect(seatOf(h)).toBeUndefined();
    expect(h.pending.length).toBe(0);
  });
});

// ————— 3. Domitian's wars —————

describe("R473: Domitian's wars in the world's news", () => {
  it('tells the Chatti war of AD 83, Fuscus beyond the Danube and Tapae in AD 88', () => {
    const line = (id: string) => FOREIGN_NEWS.find((n) => n.id === id)!;
    expect(line('chatti_census')).toMatchObject({ year: 83, power: 'germans', kind: 'war', reigns: 'domitian' });
    expect(line('chatti_census').text).toMatch(/census/);
    expect(line('fuscus_killed')).toMatchObject({ year: 86, power: 'dacians', kind: 'war' });
    expect(line('sabinus_killed')).toMatchObject({ year: 85, power: 'dacians', kind: 'war' }); // R506: the year of Domitian's camp in Moesia
    expect(line('fuscus_killed').text).not.toMatch(/Decebalus/); // the year he becomes king: his accession is told after it
    expect(line('tapae_julianus')).toMatchObject({ year: 88, power: 'dacians', kind: 'war' });
    expect(line('tapae_julianus').text).toMatch(/Tettius Julianus/);
    // in order with the line of Sabinus' death
    const i = (id: string) => FOREIGN_NEWS.findIndex((n) => n.id === id);
    expect(i('chatti_census')).toBeLessThan(i('sabinus_killed'));
    expect(i('sabinus_killed')).toBeLessThan(i('fuscus_killed'));
    expect(i('fuscus_killed')).toBeLessThan(i('tapae_julianus'));
  });
});

// ————— 4. the first start: Syphax and Egypt —————

/** The first start's young noble in Rome, at twenty-one in 213 BC. */
function firstStart(seed: number, year: number, month: number, senator = false): GameState {
  const s = game('hannibal', seed);
  const pc = player(s);
  pc.birthYear = -234; pc.senator = senator; pc.exiled = false;
  s.player.inRome = true; s.player.command = undefined; s.player.staffPost = undefined; s.player.soldier = undefined;
  pc.currentOffice = undefined; s.player.candidacy = undefined;
  s.year = year; s.month = month;
  return s;
}

describe("R473: Syphax's centurions and grain from Egypt", () => {
  it('213 BC: a senator hears the Scipios\' letter, and may speak for their promise', () => {
    const s = firstStart(51, -213, 11, true);
    amiciAfricaeMonthly(s);
    expect(pendingIds(s)).toEqual(['afr_syphax']);
    const ev = EVENTS.afr_syphax;
    expect(ev.text(s, {})).toMatch(/Statorius/);
    expect(ev.text(s, {})).toMatch(/read to the House/);
    expect(ev.options[0].labelFn!(s, {})).toBe('Speak in the House for the Scipios\' promise.');
    for (const o of ev.options) expect(o.hint!(s, {})).toMatch(/\d/);
    const d = player(s).dignitas;
    resolveEvent(s, 0);
    expect(player(s).dignitas).toBe(d + AFR.syxSpeakDig);
    expect(s.sflags.afrSyphaxBy).toBe(s.playerId);
    // once
    amiciAfricaeMonthly(s);
    expect(s.pending.length).toBe(0);
  });

  it('213 BC: a young noble hears it at dinner; a warning is remembered when Syphax goes over to Carthage', () => {
    const s = firstStart(52, -213, 11);
    amiciAfricaeMonthly(s);
    const ev = EVENTS.afr_syphax;
    expect(ev.text(s, {})).toMatch(/At dinner/);
    expect(ev.options[0].labelFn!(s, {})).toBe('Say that Rome must stand by the Scipios\' word.');
    resolveEvent(s, 1);
    expect(s.sflags.afrSyphaxWarn).toBe(s.playerId);
    s.year = -204; s.month = 1;
    const d = player(s).dignitas;
    amiciAfricaeMonthly(s);
    expect(s.log.some((l) => /Sophonisba/.test(l.text) && /warned/.test(l.text))).toBe(true);
    expect(player(s).dignitas).toBe(d + AFR.syxEchoDig);
    amiciAfricaeMonthly(s);
    expect(s.log.filter((l) => /Sophonisba/.test(l.text)).length).toBe(1);
  });

  it('210 BC: the embassy for grain, with Syphax\'s envoys remembering the man who spoke for their king', () => {
    const s = firstStart(53, -210, 4);
    s.sflags.afrSyphaxBy = s.playerId;
    amiciAfricaeMonthly(s);
    expect(pendingIds(s)).toEqual(['afr_frumentum']);
    const ev = EVENTS.afr_frumentum;
    const text = ev.text(s, {});
    expect(text).toMatch(/fifteen drachmas/);
    expect(text).toMatch(/asked for you by name/);
    expect(ev.options[1].blocked!(s, {})).toMatch(/Only a senator/);
    expect(ev.options[0].hint!(s, {})).toMatch(/50% the king sends grain/);
    const g = s.world.grain;
    resolveEvent(s, 0);
    expect(exterus(s, 'ptolemies', 'Ptolemy IV')?.role).toBe('king');
    expect(exterus(s, 'ptolemies', 'Sosibius')?.senex?.dies).toBe(-203);
    expect([g, Math.min(100, g + AFR.grain)]).toContain(s.world.grain);
  });

  it('210 BC: a man in office cannot sail, and nobody hears either day outside its year or away from Rome', () => {
    const s = firstStart(54, -210, 4);
    player(s).currentOffice = 'quaestor' as never;
    amiciAfricaeMonthly(s);
    expect(EVENTS.afr_frumentum.options[0].blocked!(s, {})).toMatch(/office/);
    const away = firstStart(55, -213, 11);
    away.player.inRome = false;
    amiciAfricaeMonthly(away);
    expect(away.pending.length).toBe(0);
    const late = firstStart(56, -212, 3);
    amiciAfricaeMonthly(late);
    expect(late.pending.length).toBe(0);
  });
});
