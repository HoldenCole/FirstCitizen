// Round 461: what Rome knew. The world tells only what Rome knew, when Rome knew it: the wars of kings among themselves
// are world news (J1); a court Rome has not met is not named, or is a rumour of a people (J3), and its first year is
// told by the meeting's line (J4); a court bound by treaty brings a grievance or an offer, not a demand (J5); a door
// envoy your house helped comes back, and a far court's hearsay fits only its first generation (J9); the December line
// says where Caesar heard the year's embassies, and Armenia under Trajan's legate sends none (J10); no plea is heard
// beside a dated line that answers its war (J12). Each test would have caught one of the consultant's defects.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import type { ForeignWar, GameState } from '../src/engine/types';
import { POWER_DEFS, powerExists, rulerIn } from '../src/data/powers';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { FIRST_CONTACT, contactMonth, knownToRome, rumourOf } from '../src/data/firstContact';
import { RIVALRIES, type WarWindow } from '../src/data/rivalries';
import {
  annexedNow, boundByTreaty, caesarAbroad, doorOpen, envoyKind, envoyPowers, envoyYear, foreignMonthly, foreignYearly, newsKind,
  newsMonth, newsText, oldEnvoy, rivalOf, unheard, ENVOY, HEARSAY_YEARS,
} from '../src/engine/foreign';
import { answered, foreignWarsMonthly, heardOf } from '../src/engine/foreignWars';
import { firstContactMonthly } from '../src/engine/firstContact';
import { foreignOf } from '../src/engine/foreignState';
import { writePax } from '../src/engine/paxSenatus';
import { exterus, knowExterus } from '../src/engine/exteri';
import { bornOf, diesOf } from '../src/engine/senectus';
import { HOST_LISTS } from '../src/engine/hospites';
import { player, yearLabel } from '../src/engine/util';

type Ctx = Record<string, string | number>;
const game = (scenario: string, seed = 7): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario } as never);
  s.foreignWars = [];
  s.pending = [];
  s.world.wars = [];
  return s;
};
const news = (id: string) => FOREIGN_NEWS.find((n) => n.id === id)!;
const windowOf = (id: string, from: number): WarWindow => RIVALRIES.find((r) => r.id === id)!.windows.find((w) => w.from === from)!;
const warOf = (s: GameState, id: string): ForeignWar | undefined => (s.foreignWars ?? []).find((w) => w.id === id);
/** the lines a new reign is told in (engine/foreign.ts successions, Round 462's), which are not this round's */
const ACCESSION = /now reigns as|now leads as|is restored|now rules as|reigns no longer/;
const years = (from: number, to: number): number[] => { const out: number[] = []; for (let y = from; y <= to; y++) if (y !== 0) out.push(y); return out; };
/** every month, the world beyond the frontier in the order engine/turn.ts runs it */
const months = (s: GameState, from: number, to: number): void => {
  for (const y of years(from, to)) for (let m = 0; m < 12; m++) {
    s.year = y; s.month = m;
    foreignMonthly(s);
    firstContactMonthly(s);
    foreignWarsMonthly(s);
    s.pending = [];
  }
};
const januaries = (s: GameState, from: number, to: number): void => {
  for (const y of years(from, to)) { s.year = y; s.month = 0; foreignWarsMonthly(s); s.pending = []; }
};
const reroll = (s: GameState, k: number) => { s.rng = (k * 2654435761) >>> 0 || 1; };
const senatorInRome = (s: GameState): void => {
  const pc = player(s);
  pc.senator = true; pc.exiled = false;
  s.player.inRome = true; s.player.command = undefined; s.player.soldier = undefined;
};
const setHist = (s: GameState, hist: string): void => { s.era = 'principate'; s.people[s.princepsId!].hist = hist; s.people[s.princepsId!].alive = true; };

describe('R461 J1: the wars of kings among themselves are world news', () => {
  const KINGS = ['panium', 'judas_rises', 'masinissa_carthage', 'philometor', 'babylon_falls', 'demetrius_taken', 'sidetes_falls',
    'artabanus_arrow', 'tigranes_syria', 'pharasmanes', 'ardashir'];

  it('each line of a war Rome took no part in is filed as world news, Rome\'s own wars as war news, and every war line says which', () => {
    const s = game('hannibal');
    for (const id of KINGS) {
      expect(news(id).kind, id).toBe('war');
      expect(news(id).party, id).toBe('kings');
      expect(newsKind(s, news(id)), id).toBe('world');
    }
    for (const id of ['philip_hannibal', 'teutoburg', 'pacorus_syria', 'valerian_taken']) expect(newsKind(s, news(id)), id).toBe('war');
    for (const n of FOREIGN_NEWS.filter((x) => x.kind === 'war')) expect(['rome', 'kings'], n.id).toContain(n.party);
    for (const n of FOREIGN_NEWS.filter((x) => x.kind !== 'war')) expect(newsKind(s, n), n.id).toBe('world');
  });

  it('the repro: Panium (August 200 BC) is logged as world news, after the envoys of that spring have met Antiochus', () => {
    const s = game('hannibal', 201);
    months(s, -202, -200);
    const panium = s.log.find((l) => l.text === news('panium').text)!;
    expect(panium).toBeDefined();
    expect([panium.year, panium.month, panium.kind]).toEqual([-200, newsMonth(news('panium')), 'world']);
    const met = s.log.find((l) => l.text === FIRST_CONTACT.seleucids.how)!;
    expect([met.year, met.month]).toEqual([-200, 3]);
    expect(s.log.indexOf(met)).toBeLessThan(s.log.indexOf(panium));
  });
});

describe('R461 J3: Rome hears nothing of a court it has not met, or a rumour of a people', () => {
  it('knownToRome: Parthia is unknown in 141 BC, known once Orobazus\' line is heard, and known from 96 BC', () => {
    const s = game('hannibal');
    s.year = -141; s.month = 5;
    expect(knownToRome(s, 'parthia')).toBe(false);
    s.flags.fn_orobazus = -96;
    expect(knownToRome(s, 'parthia')).toBe(true);
    delete s.flags.fn_orobazus;
    s.year = -95;
    expect(knownToRome(s, 'parthia')).toBe(true);
    s.year = -141; s.flags.fc_parthia = -141;
    expect(knownToRome(s, 'parthia')).toBe(true);
    // a power with no entry has always been known; a rumour names a people, plural, and reads in the middle of a sentence
    expect(knownToRome(s, 'ptolemies')).toBe(true);
    expect(rumourOf('parthia', 'the Parthians')).toBe('the horsemen from beyond the Euphrates');
    expect(rumourOf('ptolemies', 'the Egyptians')).toBe('the Egyptians');
    for (const [id, c] of Object.entries(FIRST_CONTACT)) if (c.rumour) expect(c.rumour, id).toMatch(/^the \S/);
  });

  it('Babylon taken in 141 BC is told as a rumour of horsemen, with no Parthian name, and its might still moves Parthia', () => {
    const s = game('hannibal');
    const n = news('babylon_falls');
    const might = foreignOf(s, 'parthia').might;
    s.year = n.year; s.month = newsMonth(n); s.flags.foreignYear = n.year; delete s.flags.fwYear;
    foreignMonthly(s);
    expect(newsText(s, n)).toBe(n.rumour);
    const told = s.log.find((l) => l.text === n.rumour)!;
    expect(told.kind).toBe('world');
    expect(s.log.some((l) => l.text === n.text)).toBe(false);
    expect(s.log.filter((l) => l.year === n.year && !ACCESSION.test(l.text)).some((l) => /Parthia|Parthian/.test(l.text))).toBe(false);
    expect(s.flags.fn_babylon_falls).toBe(n.year);
    expect(foreignOf(s, 'parthia').might).toBe(Math.min(100, might + (n.might ?? 0)));
    // once Rome knows the Parthians, the line is told as written
    s.flags.fc_parthia = n.year;
    expect(newsText(s, n)).toBe(n.text);
    // every rumour leaves out the name Rome did not know
    for (const id of ['babylon_falls', 'demetrius_taken', 'sidetes_falls']) expect(news(id).rumour, id).not.toMatch(/Parth|Hyrcan/);
    expect(news('judas_rises').rumour).not.toMatch(/Judas|Maccab/);
  });

  it('Artabanus\' death by an arrow (124 BC) is not told before Rome knows Parthia, but it happens', () => {
    const s = game('hannibal');
    const n = news('artabanus_arrow');
    const might = foreignOf(s, 'parthia').might;
    s.year = n.year; s.month = newsMonth(n); s.flags.foreignYear = n.year;
    foreignMonthly(s);
    expect(newsText(s, n)).toBe('');
    expect(s.log.some((l) => /Artabanus/.test(l.text))).toBe(false);
    expect(s.flags.fn_artabanus_arrow).toBe(n.year);
    expect(foreignOf(s, 'parthia').might).toBe(Math.max(0, might + (n.might ?? 0)));
  });

  it('Antiochus\' march on Arsaces (210 BC) is fought but not told, for Rome knows neither king; the war of 141 BC is a rumour', () => {
    const s = game('hannibal', 2);
    const win = windowOf('syria_parthia', -210);
    januaries(s, -211, -210);
    const w = warOf(s, 'syria_parthia')!;
    expect([w.started, w.by]).toEqual([-210, 'seleucids']);
    expect(heardOf(s, w)).toBe('none');
    expect(s.log.some((l) => l.text === win.begin)).toBe(false);
    januaries(s, -209, win.to);
    expect(warOf(s, 'syria_parthia')).toBeUndefined();
    expect(s.log.some((l) => l.text.startsWith(win.end!))).toBe(false);
    expect(s.log.some((l) => /Arsaces|Parthia|Parthian/.test(l.text) && !ACCESSION.test(l.text))).toBe(false);

    const g = game('gracchi', 2);
    const w141 = windowOf('syria_parthia', -141);
    januaries(g, -142, -141);
    const war = warOf(g, 'syria_parthia')!;
    expect(heardOf(g, war)).toBe('one');
    expect(g.log.some((l) => l.text === w141.begin)).toBe(false);
    const rumour = g.log.find((l) => l.year === -141 && /a people of horsemen from beyond the Euphrates/.test(l.text))!;
    expect(rumour.kind).toBe('world');
    expect(rumour.text).not.toMatch(/Parthia|Parthian|Mithridates/);
  });

  it('a power Rome does not know has no line of its rise (Commagene 163 BC, Persia AD 224); one it knows has (Palmyra AD 260)', () => {
    const s = game('hannibal');
    s.year = -163; s.month = 0; delete s.foreign!.commagene;
    foreignYearly(s);
    expect(s.foreign!.commagene).toBeDefined();
    expect(s.log.some((l) => /Commagene/.test(l.text))).toBe(false);

    const t = game('trajan');
    t.year = 224; t.month = 0; delete t.foreign!.persia;
    foreignYearly(t);
    expect(t.foreign!.persia).toBeDefined();
    expect(t.log.some((l) => /Persia stands as a power/.test(l.text))).toBe(false);
    t.year = 260; delete t.foreign!.palmyra;
    foreignYearly(t);
    expect(t.log.some((l) => l.year === 260 && /Palmyra stands as a power of its own/.test(l.text))).toBe(true);
  });

  it('the Parthian king is a king until Mithridates II takes the title King of Kings, about 109 BC', () => {
    const p = POWER_DEFS.parthia;
    expect(p.title).toBe('King of Kings');
    expect(rulerIn(p, -150)?.title).toBe('king');
    expect(rulerIn(p, -115)?.name).toBe(rulerIn(p, -105)?.name);
    expect(rulerIn(p, -115)?.title).toBe('king');
    expect(rulerIn(p, -105)?.title).toBeUndefined();
    expect(rulerIn(p, -100)?.title).toBeUndefined();
  });
});

describe('R461 J4: a power\'s first year is told by Rome\'s meeting with it', () => {
  it('Armenia does not "stand as a power" in January 189 BC; the line of its kings going over to Rome tells it, in its month', () => {
    const s = game('hannibal', 3);
    months(s, -190, -188);
    expect(s.log.some((l) => /Armenia stands as a power/.test(l.text))).toBe(false);
    const met = s.log.filter((l) => l.text === FIRST_CONTACT.armenia.how);
    expect(met.length).toBe(1);
    expect([met[0].year, met[0].month]).toEqual([-189, contactMonth('armenia')]);
  });
});

describe('R461 J5: a court bound by treaty brings a grievance or an offer, never a demand', () => {
  const carthage = (): GameState => {
    const s = game('hannibal', 5);
    s.year = -201; s.month = 3;
    writePax(s, 'carthage', 'granted', 'hannibal', 'Carthage keeps its walls and its laws, gives up its elephants and all but ten ships, and pays 10,000 talents over fifty years');
    s.year = -196; s.month = 4;
    foreignOf(s, 'carthage').attitude = -40;
    return s;
  };

  it('Carthage after Zama, angry, complains of Masinissa in one year and offers in the next; with no treaty it would demand', () => {
    const s = carthage();
    expect(boundByTreaty(s, 'carthage')).toBe(true);
    expect(rivalOf(s, 'carthage')).toBe('numidia');
    expect(envoyKind(s, 'carthage')).toBe('grievance');
    s.year = -197;
    expect(envoyKind(s, 'carthage')).toBe('offer');
    const free = game('hannibal', 5);
    free.year = -196; free.month = 4;
    foreignOf(free, 'carthage').attitude = -40;
    expect(boundByTreaty(free, 'carthage')).toBe(false);
    expect(envoyKind(free, 'carthage')).toBe('demand');
    // a court under a dated peace (Parthia after Hadrian's meeting with Osroes) sends no demand either
    const t = game('trajan', 5);
    t.year = 120; foreignOf(t, 'parthia').attitude = -40;
    expect(boundByTreaty(t, 'parthia')).toBe(true);
    expect(['grievance', 'offer']).toContain(envoyKind(t, 'parthia'));
  });

  it('the grievance is queued with its neighbour, and its scene names the neighbour, whose regard the answer moves', () => {
    const s = carthage();
    senatorInRome(s);
    s.flags.foreignYear = s.year;
    s.sflags.fenvWait = 'carthage|0'; s.flags.fenvWaitAt = s.year * 12 + s.month;
    foreignMonthly(s);
    const pe = s.pending.find((p) => p.eventId === 'foreign_envoys')!;
    expect(pe).toBeDefined();
    expect([pe.ctx.kind, pe.ctx.rival]).toEqual(['grievance', 'numidia']);
    const ev = EVENTS.foreign_envoys;
    for (let open = 0; open < 3; open++) {
      const c: Ctx = { power: 'carthage', kind: 'grievance', rival: 'numidia', open };
      const text = ev.text(s, c);
      expect(text).not.toMatch(/undefined|NaN|demand/);
      expect(text).toMatch(/Numidia|Numidians|Emporia/);
    }
    const c: Ctx = { power: 'carthage', kind: 'grievance', rival: 'numidia', open: 0 };
    expect(ev.options[0].hint!(s, c)).toContain(`Numidia's regard for you −${ENVOY.rival}`);
    expect(ev.options[1].hint!(s, c)).toContain(`Numidia's regard for you +${ENVOY.rival}`);
    for (const o of ev.options.slice(0, 3)) expect(o.hint!(s, c)).toMatch(/\d/);
    const nf = foreignOf(s, 'numidia');
    nf.you = 0;
    const out = ev.options[0].effect(s, c);
    expect(nf.you).toBe(-ENVOY.rival);
    expect(out).toContain(`Numidia's regard for you −${ENVOY.rival}`);
    ev.options[1].effect(s, c);
    expect(nf.you).toBe(0);
  });

  it('the offer: to pay the indemnity at once only while the treaty owes one; its hints carry their numbers', () => {
    const s = carthage();
    const ev = EVENTS.foreign_envoys;
    for (let open = 0; open < 4; open++) {
      const text = ev.text(s, { power: 'carthage', kind: 'offer', open });
      expect(text).not.toMatch(/undefined|NaN/);
    }
    expect(ev.text(s, { power: 'carthage', kind: 'offer', open: 0 })).toContain('all that is still owed to Rome under the treaty');
    for (const o of ev.options.slice(0, 3)) {
      const h = o.hint!(s, { power: 'carthage', kind: 'offer', open: 1 });
      expect(h).toMatch(/\d/);
      expect(h).not.toMatch(/regard for you [−+]\d+.*regard for you [−+]\d+.*regard/);
    }
  });
});

describe('R461 J9: the door envoy who comes back, and hearsay only in a court\'s first generation', () => {
  it('a far court knows Rome only by hearsay within 30 years of the first dealings: the Goths in AD 251, not Armenia in 250', () => {
    const s = game('decius');
    senatorInRome(s);
    const door = EVENTS.foreign_door;
    s.year = 251;
    expect(251 - FIRST_CONTACT.goths.year).toBeLessThanOrEqual(HEARSAY_YEARS);
    expect(door.text(s, { power: 'goths', name: 'Respa', ask: 0, o: 5 })).toContain('knows only by hearsay');
    s.year = 250;
    expect(door.text(s, { power: 'armenia', name: 'Megabates', ask: 0, o: 2 })).not.toContain('hearsay');
    s.year = 300;
    expect(door.text(s, { power: 'goths', name: 'Respa', ask: 0, o: 5 })).not.toContain('hearsay');
  });

  it('a granted request records the envoy; when his court sends another embassy he comes back to the door he knows', () => {
    const s = game('trajan', 3);
    s.year = 100; s.month = 3;
    senatorInRome(s);
    s.player.influence = 100;
    const door = EVENTS.foreign_door;
    door.options[0].effect(s, { power: 'bosporus', name: 'Stratonicus', ask: 0, o: 10 });
    const x = exterus(s, 'bosporus', 'Stratonicus')!;
    expect(x).toBeDefined();
    expect([x.role, x.since]).toEqual(['envoy', 100]);
    expect(x.notes[x.notes.length - 1].t).toContain('on your word');

    s.year = 108;
    expect(doorOpen(s)).toBe(true);
    expect(oldEnvoy(s, 'bosporus')?.name).toBe('Stratonicus');
    let pe: GameState['pending'][number] | undefined;
    for (let k = 1; k < 60 && !pe; k++) {
      reroll(s, k);
      delete s.flags.fdoorYear; s.pending = []; delete s.sflags.fenvHeard; delete s.flags.fenvHeardYear;
      unheard(s, POWER_DEFS.bosporus, false);
      pe = s.pending.find((p) => p.eventId === 'foreign_door');
    }
    expect(pe).toBeDefined();
    expect([pe!.ctx.back, pe!.ctx.name, pe!.ctx.since]).toEqual([1, 'Stratonicus', 100]);
    expect(Number(pe!.ctx.o)).toBeGreaterThanOrEqual(11);
    const text = door.text(s, pe!.ctx);
    expect(text).toContain('Stratonicus');
    expect(text).toContain(yearLabel(100));
    expect(text).not.toMatch(/undefined|NaN/);

    // sent away, he does not come back; nor once he is past the age to travel, or dead
    door.options[2].effect(s, pe!.ctx);
    expect(oldEnvoy(s, 'bosporus')).toBeUndefined();
    const y = knowExterus(s, 'bosporus', 'Heracleides', 'envoy', { note: 'you lent him what he asked at your door in Rome' });
    expect(y.since).toBe(108);
    s.year = 109;
    expect(oldEnvoy(s, 'bosporus')?.name).toBe('Heracleides');
    s.year = diesOf(y);
    expect(oldEnvoy(s, 'bosporus')).toBeUndefined();
    if (bornOf(y) + 71 < diesOf(y)) { s.year = bornOf(y) + 71; expect(oldEnvoy(s, 'bosporus')).toBeUndefined(); }
  });

  it('a new envoy never bears the name of a man your house knows already', () => {
    const s = game('trajan', 4);
    s.year = 108; s.month = 3;
    senatorInRome(s);
    const names = (HOST_LISTS.bosporus ?? []).filter((h) => h[1] === -9999).map((h) => h[0]);
    expect(names.length).toBeGreaterThan(2);
    const left = names[names.length - 1];
    for (const n of names.slice(0, -1)) knowExterus(s, 'bosporus', n, 'envoy', { note: 'was turned away from your door in Rome' });
    expect(oldEnvoy(s, 'bosporus')).toBeUndefined();
    let seen = 0;
    for (let k = 1; k < 80 && seen < 4; k++) {
      reroll(s, k);
      delete s.flags.fdoorYear; s.pending = []; delete s.sflags.fenvHeard; delete s.flags.fenvHeardYear;
      unheard(s, POWER_DEFS.bosporus, false);
      const pe = s.pending.find((p) => p.eventId === 'foreign_door');
      if (!pe) continue;
      seen++;
      expect(pe.ctx.name).toBe(left);
      expect(pe.ctx.back).toBeUndefined();
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('R461 J10: the December line says where Caesar heard the year\'s embassies, and does not repeat itself', () => {
  const december = (s: GameState, y: number, who = 'the Bosporans'): string => {
    s.year = y; s.month = 11; s.sflags.fenvHeard = who; delete s.flags.fenvHeardYear;
    return envoyYear(s);
  };

  it('a Caesar who stays in Rome hears them in nine ways before any comes again', () => {
    const s = game('trajan', 5);
    setHist(s, 'antoninus');
    const used: number[] = [];
    for (let y = 140; y < 149; y++) {
      const line = december(s, y);
      expect(line).toMatch(/[Ee]nvoys|[Ee]mbass/);
      expect(line).not.toMatch(/undefined|NaN|far from the Senate house|not in Rome/);
      used.push(s.flags.fenvLine!);
    }
    expect(new Set(used).size).toBe(9);
    december(s, 149);
    expect(s.flags.fenvLine).not.toBe(used[8]);
  });

  it('Trajan beyond the Tigris (AD 116) and Hadrian in Egypt (AD 130) are not heard in the palace', () => {
    const s = game('trajan', 6);
    setHist(s, 'trajan_f');
    expect(caesarAbroad(s, 116)).toBe('in his camp beyond the Tigris');
    const seen = new Set<number>();
    for (let i = 0; i < 8; i++) {
      s.flags.fenvLines = 0;
      const line = december(s, 116);
      seen.add(s.flags.fenvLine!);
      expect(line).not.toMatch(/palace|Palatine|gardens|at the games/);
    }
    // Trajan's road (data/itinera.ts) and the table agree he was away in December 114 and 116
    expect(caesarAbroad(s, 114)).toBe('in his camp at Elegeia in Armenia');
    expect(caesarAbroad(s, 108)).toBeUndefined();
    setHist(s, 'hadrian');
    expect(caesarAbroad(s, 130)).toBe('in Egypt');
    s.flags.fenvLines = 0b1111; // the four that fit anywhere have had their turn
    const line = december(s, 130);
    expect(line).toContain('in Egypt');
    // a year the table leaves out is read from Caesar's dated journeys: Augustus wintering on Samos in 21 BC
    setHist(s, 'octavian');
    expect(caesarAbroad(s, -21)).toBe('on Samos');
    expect(caesarAbroad(s, -25)).toBeUndefined();
    // the late courts were seldom in Rome; Maxentius kept his there
    setHist(s, 'diocletian');
    expect(caesarAbroad(s, 290)).toBe('at Nicomedia');
    setHist(s, 'maxentius');
    expect(caesarAbroad(s, 310)).toBeUndefined();
    // no envoy calls at your door in Rome while Caesar is abroad
    setHist(s, 'hadrian');
    senatorInRome(s);
    s.year = 130; expect(doorOpen(s)).toBe(false);
    s.year = 127; expect(doorOpen(s)).toBe(true);
    // nor does he call his friends to the palace to hear one: the embassy is told in December, where he was
    player(s).offices.push({ office: 'praetor', year: 120 } as never);
    s.people[s.princepsId!].opinion = 60;
    s.player.post = undefined; s.player.staffPost = undefined;
    for (const [y, council] of [[130, false], [127, true]] as const) {
      s.year = y; s.month = 4; s.pending = []; s.flags.foreignYear = y;
      delete s.flags.fenvYear; delete s.flags.consiliumYear; delete s.sflags.fenvHeard; delete s.flags.fenvHeardYear;
      s.sflags.fenvWait = 'bosporus|0'; s.flags.fenvWaitAt = y * 12 + 4;
      foreignMonthly(s);
      expect(s.pending.some((p) => p.eventId === 'foreign_consilium'), String(y)).toBe(council);
      if (!council) expect(s.sflags.fenvHeard).toContain('Bosporan');
    }
  });

  it('Armenia, Trajan\'s province from Elegeia (AD 114) until Hadrian gave it a king, sends no embassy', () => {
    const a = POWER_DEFS.armenia;
    for (const y of [115, 116, 117]) expect(powerExists(a, y), String(y)).toBe(false);
    expect(powerExists(a, 114)).toBe(true);
    expect(powerExists(a, 118)).toBe(true);
    const s = game('trajan', 3);
    s.year = 114; s.month = 7; s.era = 'principate';
    expect(annexedNow(s, 'armenia')).toBe(false);
    s.flags.vis_parthamasiris = 114;
    expect(annexedNow(s, 'armenia')).toBe(true);
    expect(envoyPowers(s).some((d) => d.id === 'armenia')).toBe(false);
    // an embassy that was waiting is not heard, nor told in December
    s.flags.foreignYear = 114;
    s.sflags.fenvWait = 'armenia|0'; s.flags.fenvWaitAt = 114 * 12 + 4;
    foreignMonthly(s);
    expect(s.sflags.fenvWait).toBeUndefined();
    expect(s.sflags.fenvHeard ?? '').not.toContain('Armenia');
    expect(s.pending.some((p) => p.ctx?.power === 'armenia')).toBe(false);
    s.year = 115;
    expect(annexedNow(s, 'armenia')).toBe(false); // the year after, Armenia stands no longer at all
  });
});

describe('R461 J12: no plea is heard beside a dated line that answers its war', () => {
  const syria = (): ForeignWar => ({ id: 'syria_egypt', by: 'seleucids', on: 'ptolemies', started: -201, score: 2, plea: 'due' });

  it('answered: history\'s own war, a year whose news tells its battle, a year whose first meeting sends envoys between the kings', () => {
    const s = game('hannibal');
    const w = syria();
    s.year = -200;
    expect(answered(s, w)).toBe(true); // Panium, and the envoys of 200 BC
    s.year = -199;
    expect(FOREIGN_NEWS.some((n) => n.war === 'syria_egypt' && n.year === -199)).toBe(false);
    expect(answered(s, w)).toBe(false);
    const pontus: ForeignWar = { id: 'pontus_pergamon', by: 'pontus', on: 'pergamon', started: -183, score: 1 };
    s.year = -183;
    expect(FOREIGN_NEWS.some((n) => n.war === 'pontus_pergamon' && n.year === -183)).toBe(false);
    expect(answered(s, pontus)).toBe(true); // the envoys of Pharnaces and Eumenes before the Senate
    s.year = -182;
    expect(answered(s, pontus)).toBe(false);
    s.flags['fwDated_pontus_pergamon_-183'] = -183;
    expect(answered(s, pontus)).toBe(true); // history's own war
    const carthage: ForeignWar = { id: 'numidia_carthage', by: 'carthage', on: 'numidia', started: -152, score: -1 };
    s.year = -150;
    expect(answered(s, carthage)).toBe(true); // Masinissa's victory
  });

  it('in a year a dated line answers, the plea is spent unheard; in the next it comes before the Senate', () => {
    const at = (year: number) => {
      const s = game('hannibal', 4);
      senatorInRome(s);
      s.year = year; s.month = 10; s.flags.fwYear = year;
      s.foreignWars = [syria()];
      const n = s.log.length;
      foreignWarsMonthly(s);
      return { s, plea: s.pending.find((p) => p.eventId === 'fw_plea'), told: s.log.slice(n).some((l) => /beg the Senate's help|come to Caesar for help/.test(l.text)) };
    };
    const now = at(-200);
    expect(now.plea).toBeUndefined();
    expect(now.told).toBe(false);
    expect(now.s.foreignWars![0].plea).toBe('heard');
    const ctx: Ctx = { war: 'syria_egypt', ally: 'ptolemies', foe: 'seleucids', o: 0 };
    expect(EVENTS.fw_plea.valid!(now.s, ctx)).toBe(false);
    const n = now.s.log.length;
    EVENTS.fw_plea.options[2].effect(now.s, ctx); // the Senate answers without you: a dated line has answered already
    expect(now.s.log.length).toBe(n);
    const next = at(-199);
    expect(next.plea).toBeDefined();
    expect(EVENTS.fw_plea.valid!(next.s, next.plea!.ctx)).toBe(true);
  });

  it('a friend of Rome losing to a court Rome has not met sends no plea', () => {
    const s = game('hannibal', 4);
    senatorInRome(s);
    s.year = -201; s.month = 10; s.flags.fwYear = -201;
    const w = syria();
    s.foreignWars = [w];
    expect(heardOf(s, w)).toBe('one');
    expect(answered(s, w)).toBe(false);
    foreignWarsMonthly(s);
    expect(s.pending.some((p) => p.eventId === 'fw_plea')).toBe(false);
    expect(w.plea).toBe('heard');
  });
});
