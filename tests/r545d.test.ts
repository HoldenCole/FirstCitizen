import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { consulsOut } from '../src/engine/historyLock';
import { asSeated, passedIn } from '../src/engine/fastiPassed';
import { fastiInaugurated, fastiOnRails, passedOver, prepareFasti } from '../src/engine/fasti';
import { log, player, shortName } from '../src/engine/util';
import { FASTI, readFasti } from '../src/data/fasti';
import '../src/engine/game';
import { ACTIONS } from '../src/engine/actions';
import { homeNewsMonthly } from '../src/engine/homeNews';
import { EVENTS } from '../src/engine/events';
import { DECISIONS, decisionBlocked } from '../src/engine/decisions';
import { apart, gallicEmperor, holderNow, tributeWithheld } from '../src/engine/galliae';
import { galliaeMonthly } from '../src/engine/galliaeScenes';
import { noAugustus, summerMonthly } from '../src/engine/annus337';
import { checkEra } from '../src/engine/era';
import { contemporariesMonthly } from '../src/engine/contemporaries';
import { seatLaterFigures } from '../src/engine/newgame';
import { killPerson } from '../src/engine/family';
import { giveCommand, legionsFor } from '../src/engine/military';
import { ensureRoster } from '../src/engine/campaign';
import { npcGovernors, provinceActive } from '../src/engine/provstate';
import { eligibility } from '../src/engine/elections';
import { POST_BY_ID } from '../src/engine/imperial';
import { timelineMonthly } from '../src/engine/timeline';
import { dated } from '../src/data/datedThings';
import { PROVINCES } from '../src/data/world';
import { REGIONS } from '../src/data/mapRegions';
import { ACCESSION_NOTICE, THIRD_CENTURY } from '../src/data/imperium';

const game = (scenario: string, seed = 7, background = 'nobilis') =>
  createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: background as 'nobilis', seed, scenario } as Parameters<typeof createNewGame>[0]);
const names = (s: GameState, ids: string[]) => ids.map((id) => `${s.people[id].praenomen}|${s.people[id].nomen}|${s.people[id].cognomen ?? ''}`);
const recorded = (y: number) => FASTI[y].map((e) => { const m = readFasti(e).man!; return `${m.praenomen}|${m.nomen}|${m.cognomen ?? ''}`; });

describe('R545d: history that heals', () => {
  it('a consulship of 191 BC passes over one man, and 190 and 189 BC are the recorded men\'s', () => {
    const s = game('hannibal');
    s.year = -192;
    prepareFasti(s, -191);
    const real = s.sflags['fasti_-191'].split(',');
    const out = consulsOut(s, [s.playerId, 'nobody']);
    expect(out[0]).toBe(s.playerId);
    expect(real).toContain(out[1]);
    s.year = -191; s.magistrates.consul = out;
    fastiInaugurated(s);
    expect(passedIn(s, -191)).toHaveLength(1);
    expect(fastiOnRails(s)).toBe(true);
    const lost = passedIn(s, -191)[0].lost;
    expect(real).toContain(lost);
    expect(passedOver(s, -190).map((p) => p.id)).toEqual([lost]);
    for (const y of [-190, -189]) {
      s.year = y - 1;
      prepareFasti(s, y);
      expect(names(s, consulsOut(s, ['x', 'y'])).sort()).toEqual(recorded(y).sort());
    }
  });
  it('a dead man\'s chair falls to the man passed over before', () => {
    const s = game('hannibal');
    s.year = -192; prepareFasti(s, -191);
    const out = consulsOut(s, [s.playerId, 'nobody']);
    s.year = -191; s.magistrates.consul = out; fastiInaugurated(s);
    const lost = passedIn(s, -191)[0].lost;
    prepareFasti(s, -190);
    const [a, b] = s.sflags['fasti_-190'].split(',');
    s.people[a].alive = false;
    expect(consulsOut(s, ['x', 'y'])).toEqual([b, lost]);
  });
  it('the news names the consul there is', () => {
    const s = game('hannibal');
    s.year = -190; prepareFasti(s, -189);
    const [fulvius, manlius] = s.sflags['fasti_-189'].split(',');
    s.year = -189; s.magistrates.consul = [s.playerId, manlius];
    fastiInaugurated(s);
    expect(passedIn(s, -189)[0].lost).toBe(fulvius);
    const line = 'Ambracia, which the consul Fulvius took after a long siege';
    expect(asSeated(s, line)).toBe('Ambracia, which the consul Manlius Vulso took after a long siege');
    log(s, line);
    expect(s.log[s.log.length - 1].text).toContain('the consul Manlius Vulso');
    expect(s.log.some((l) => l.text.startsWith(`${shortName(s.people[fulvius])}, whom most of Rome had down`))).toBe(true);
    // a year on, the line still names him; a game where Fulvius sat keeps his name
    expect(asSeated({ ...s, year: -188 } as GameState, line)).toContain('Manlius');
    expect(asSeated(game('hannibal'), line)).toBe(line);
  });
  it('Cicero keeps his year beside a player who wins a chair in it', () => {
    const s = game('catiline');
    s.year = -64; prepareFasti(s, -63);
    const cic = Object.values(s.people).find((p) => p.hist === 'cicero')!.id;
    s.sflags['fasti_-63'] = [cic, Object.values(s.people).find((p) => p.nomen === 'Antonius' && p.alive)!.id].join(',');
    expect(consulsOut(s, [s.playerId, 'nobody'])[1]).toBe(cic);
  });
  it('the player on the throne, and a Republic that outlives its years, are real breaks', () => {
    const s = game('trajan');
    s.princepsId = s.playerId; player(s).currentOffice = 'princeps';
    fastiInaugurated(s);
    expect(s.flags.fasti_drift).toBe(1);
    const r = game('catiline');
    r.year = -20;
    expect(fastiOnRails(r)).toBe(false);
  });
});

/** A game of the third century at a month, with this man on the throne. */
const at = (scenario: string, hist: string, year: number, month: number): GameState => {
  const s = game(scenario);
  for (let y = s.year; y <= year; y++) { s.year = y; seatLaterFigures(s); }
  s.year = year; s.month = month; s.pending = [];
  const p = Object.values(s.people).find((x) => x.hist === hist)!;
  s.princepsId = p.id;
  return s;
};

describe('R545d: the empire in three pieces', () => {
  const risen = () => { const s = at('decius', 'gallienus', 260, 8); timelineMonthly(s); return s; };
  it('from September 260 Gaul, Britain and Spain are Postumus\': no governors, no tribute, and the map says so', () => {
    const s = risen();
    for (const p of ['gallia_transalpina', 'britannia', 'hispania_citerior', 'hispania_ulterior']) {
      expect(apart(s, p), p).toBe('galliae');
      expect(provinceActive(s, PROVINCES[p]), p).toBe(false);
      expect(npcGovernors(s)[p], p).toBeUndefined();
      expect(holderNow(s, REGIONS.find((r) => r.id === p)!), p).toBe('galliae');
    }
    expect(apart(s, 'pannonia')).toBeUndefined();
    expect(gallicEmperor(s)).toBe('Postumus');
    expect(tributeWithheld(s, 140_000)).toBeGreaterThan(5_000);
    s.year = 269; s.month = 9;
    expect(apart(s, 'hispania_citerior')).toBeUndefined();
    expect(gallicEmperor(s)).toBe('Victorinus');
    s.year = 274; s.month = 2;
    expect(apart(s, 'gallia_transalpina')).toBeUndefined();
    expect(tributeWithheld(s, 140_000)).toBe(0);
  });
  it('a Rome that never had Gallienus has no Postumus', () => {
    const s = at('decius', 'gallienus', 260, 8); s.princepsId = s.playerId;
    timelineMonthly(s);
    expect(apart(s, 'britannia')).toBeUndefined();
    expect(holderNow(s, REGIONS.find((r) => r.id === 'britannia')!)).toBe('rome');
  });
  it('a man who serves there is asked, and one who gets away is not left in Gaul', () => {
    const s = at('decius', 'gallienus', 260, 8);
    s.player.staffPost = { governorId: s.princepsId!, province: 'hispania_citerior', role: 'legate', untilYear: 261 }; s.player.inRome = false;
    timelineMonthly(s);
    expect(s.pending.some((e) => e.eventId === 'tl_rising' && e.ctx.id === 'postumus')).toBe(true);
    s.sflags.tl_rose_postumus = 'loyalist'; s.pending = [];
    galliaeMonthly(s);
    expect(s.player.staffPost).toBeUndefined();
    expect(s.player.inRome).toBe(true);
  });
  it('the news and the letter come in their time, and every answer states its numbers', () => {
    const s = risen(); s.pending = []; s.year = 261; s.month = 4; s.player.inRome = true;
    galliaeMonthly(s);
    expect(s.log.some((l) => /consuls of his own at Cologne/.test(l.text))).toBe(true);
    expect(s.pending.map((e) => e.eventId)).toContain('gal_letter');
    for (const id of ['gal_letter', 'gal_client', 'gal_house']) for (const o of EVENTS[id].options) expect((o.hint as (s: GameState, c: object) => string)(s, {}).length, id).toBeGreaterThan(3);
    expect(EVENTS.gal_client.text(s, {})).not.toMatch(/undefined/);
  });
  it('Zenobia holds Syria and Egypt until Palmyra falls', () => {
    const s = at('decius', 'claudius_g', 270, 6);
    expect(apart(s, 'syria')).toBeUndefined();
    s.flags.fn_zenobia_egypt = 270;
    expect(apart(s, 'aegyptus')).toBe('palmyra');
    s.flags.fn_palmyra_falls = 272;
    expect(apart(s, 'aegyptus')).toBeUndefined();
  });
});

describe('R545d: how each man came to the purple', () => {
  const pairs: [string, string, number, number, RegExp][] = [
    ['decius', 'gallus', 251, 6, /Abritus/], ['gallus', 'aemilian', 253, 8, /mutiny/], ['aemilian', 'valerian', 253, 10, /Rhine/],
    ['valerian', 'gallienus', 260, 7, /in Persia/], ['gallienus', 'claudius_g', 268, 9, /Milan/], ['claudius_g', 'aurelian', 270, 8, /Quintillus/],
    ['probus', 'carus', 282, 9, /Sirmium/], ['carus', 'carinus', 283, 7, /Numerian/], ['carinus', 'diocletian_r', 285, 7, /Margus/],
  ];
  for (const [dead, next, y, m, re] of pairs) it(`${next} after ${dead}`, () => {
    const s = at('decius', dead, y, m);
    for (const p of Object.values(s.people)) if (p.hist && p.hist !== next && p.id !== s.princepsId && THIRD_CENTURY[p.hist]) p.alive = false;
    killPerson(s, s.people[s.princepsId!]);
    s.era = 'principate';
    checkEra(s);
    expect(s.people[s.princepsId!].hist).toBe(next);
    const e = s.pending.find((x) => x.eventId === 'imperial_succession')!;
    const text = EVENTS.imperial_succession.text(s, e.ctx);
    expect(text).toMatch(re);
    expect(text).not.toMatch(/had been naming for months/);
    if (ACCESSION_NOTICE[next]) expect(s.log.some((l) => /succeeds him as Princeps/.test(l.text))).toBe(false);
    expect(shortName(s.people[s.princepsId!])).not.toMatch(/\./); // one name, not three
  });
  it('Gallienus dies in September 268, and not before', () => {
    const s = at('decius', 'gallienus', 268, 7);
    s.people[s.princepsId!].offices.push({ office: 'princeps', year: 260 });
    contemporariesMonthly(s);
    expect(s.people[s.princepsId!].alive).toBe(true);
    s.month = 8; contemporariesMonthly(s);
    expect(s.people[s.princepsId!].alive).toBe(false);
  });
});

describe('R545d: the summer of 337', () => {
  it('there is no Augustus until the ninth of September, and the killing is told', () => {
    const s = at('constantine', 'constantine', 337, 4);
    s.era = 'principate'; player(s).senator = true; s.player.inRome = true;
    const old = s.people[s.princepsId!]; if (old.alive) killPerson(s, old);
    old.deathYear = 337;
    for (let m = 5; m < 8; m++) { s.month = m; checkEra(s); summerMonthly(s); expect(s.princepsId, String(m)).toBe(old.id); }
    expect(noAugustus(s, old)).toBe(true);
    expect(s.log.some((l) => /Hannibalianus/.test(l.text))).toBe(true);
    expect(s.pending.map((e) => e.eventId)).toEqual(expect.arrayContaining(['an_letter', 'an_soldiers']));
    s.month = 8; checkEra(s);
    expect(s.people[s.princepsId!].hist).toBe('constans');
    expect(s.log.some((l) => /ninth of September/.test(l.text))).toBe(true);
  });
});

describe('R545d: a late senator\'s career', () => {
  it('no legions where none stood, and none for a senator after Gallienus', () => {
    const s = at('decius', 'valerian', 255, 1);
    expect(legionsFor(s, 'asia', 4)).toBe(0);
    expect(legionsFor(s, 'africa', 1)).toBe(0);
    expect(legionsFor(s, 'macedonia', 2)).toBe(0);
    expect(legionsFor(s, 'pannonia', 3)).toBe(3);
    s.year = 275; player(s).senator = true;
    expect(legionsFor(s, 'pannonia', 3)).toBe(0);
    const line = giveCommand(s, 'consul', 'asia', {});
    expect(line).toMatch(/proconsul with no legions/);
    expect(ensureRoster(s, s.player.command!)).toHaveLength(0);
    const act = (id: string) => ACTIONS.find((a) => a.id === id)!;
    for (const id of ['drill', 'purple_bid']) expect(act(id).visible!(s), id).toBe(false); // nobody to drill, and nobody to hail him
    const r = game('gracchi');
    expect(legionsFor(r, 'macedonia', 2)).toBe(2);
    r.year = -120; expect(legionsFor(r, 'asia', 2)).toBe(0);
    r.year = -80; expect(legionsFor(r, 'asia', 2)).toBe(2);
    r.year = 20; expect(legionsFor(r, 'africa', 4)).toBe(1);
  });
  it('no aediles or tribunes of the plebs after 250, and correctors, consulares and a vicar in their years', () => {
    const s = at('decius', 'gallus', 252, 3);
    for (const o of ['aedile', 'tribune_plebs']) expect(eligibility(s, player(s), o).reasons.join(), o).toMatch(/Nobody stands for this office/);
    player(s).offices.push({ office: 'praetor', year: 270 }); player(s).senator = true;
    const c = game('constantine');
    expect(Object.values(c.people).flatMap((p) => p.offices).filter((o) => o.year > 250 && (o.office === 'aedile' || o.office === 'tribune_plebs'))).toEqual([]);
    s.year = 275; expect(POST_BY_ID.corrector.needs(s)).toMatch(/no governors yet/);
    s.year = 290; expect(POST_BY_ID.corrector.needs(s) ?? '').not.toMatch(/no governors yet|praetors/);
    expect(POST_BY_ID.vicarius_urbis.needs(s)).toMatch(/No vicar/);
  });
});

describe('R545d: small things', () => {
  it('the end of Viriathus and of Fregellae is news in Rome', () => {
    for (const [y, m, re] of [[-139, 7, /Viriathus is dead/], [-125, 8, /Fregellae is gone/]] as const) {
      const s = game('gracchi'); s.year = y; s.month = m;
      homeNewsMonthly(s);
      expect(s.log.some((l) => re.test(l.text)), String(y)).toBe(true);
    }
  });
  it('no Pact of Three before the age of the great commands', () => {
    const s = game('hannibal');
    const d = DECISIONS.find((x) => x.id === 'triumvirate')!;
    expect(d.gate!.from).toBe(-70);
    expect(decisionBlocked(s, d)).not.toBeNull();
  });
  it('Gallia Transalpina is Gaul under the emperors', () => {
    expect(dated('march for Gallia Transalpina', 306)).toBe('march for Gaul');
    expect(dated('march for Gallia Transalpina', -60)).toBe('march for Gallia Transalpina');
  });
});
