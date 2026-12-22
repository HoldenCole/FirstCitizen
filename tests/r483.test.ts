// R483: one place for the man. engine/place.ts placeOf answers, from what the save already keeps, where the head of the
// house is; the line under the date (placeLine) and the World map's pin read it, the life map's "now" agrees with it,
// the young kinsman's scenes come to the house where its master is, and a course abroad takes him to its city for its
// months, out of Rome.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { migrate } from '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { ACTIONS, notInRome } from '../src/engine/actions';
import { createNewGame } from '../src/engine/newgame';
import type { GameState, Person } from '../src/engine/types';
import { placeLine, placeOf, studyingAt } from '../src/engine/place';
import { giveCommand } from '../src/engine/military';
import { joinStaff } from '../src/engine/provinces';
import { exilePlayer } from '../src/engine/courts';
import { attend, attendBlocked, courseBlocked, enrol, schoolingMonthly } from '../src/engine/education';
import { eligibility } from '../src/engine/elections';
import { TIE_DOOR, TIE_TABLE, tieLetterMonthly } from '../src/engine/tieLetter';
import { inheritedTie } from '../src/engine/tieAbroad';
import { foreignView } from '../src/engine/foreignState';
import { exterus } from '../src/engine/exteri';
import { peregrinatioMonthly } from '../src/engine/peregrinatio';
import { COURSES } from '../src/data/schools';
import { shortName, yearLabel } from '../src/engine/util';
import { mapLayout, pinLine } from '../src/ui/map';

type Ctx = Record<string, string | number>;
const game = (sc = 'catiline', bg = 'nobilis', seed = 483): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: bg, seed, scenario: sc } as never);
  s.pending = [];
  return s;
};
const me = (s: GameState): Person => s.people[s.playerId];
const other = (s: GameState): Person => Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.gender === 'm')!;
/** A man ready for the courses abroad: rhetoric done, money in hand, no office, no candidacy. */
const scholar = (sc = 'social', bg = 'nobilis'): GameState => {
  const s = game(sc, bg);
  s.player.diplomas = ['letters', 'grammar', 'rhetoric'];
  s.player.schooling = undefined;
  me(s).currentOffice = undefined;
  s.player.candidacy = undefined;
  s.player.money = 50_000;
  return s;
};
/** An exile at King Aretas' court in March 62 BC. */
const atPetra = (): GameState => {
  const s = game('catiline');
  s.year = -62; s.month = 2;
  me(s).exiled = true;
  s.player.inRome = false;
  s.sflags.refugeCourt = 'nabataeans';
  s.flags.refugeFrom = s.stats.monthsPlayed;
  return s;
};

describe('R483: placeOf, where the head of the house is', () => {
  it('in Rome by default: no line under the date, the pin on the city', () => {
    const s = game('catiline');
    expect(placeOf(s)).toMatchObject({ kind: 'rome', at: 'Rome', home: true });
    expect(placeLine(s)).toBe('');
    expect(pinLine(s)).toBe('You are in Rome');
  });

  it('a man of a home-town background is at his own town while no office makes him a man of the city', () => {
    const a = game('catiline', 'socius');
    expect(placeOf(a).kind).toBe('camp'); // he starts in the ranks
    a.player.soldier = undefined;
    expect(placeOf(a)).toMatchObject({ kind: 'home', at: 'Italy', home: true });
    expect(placeOf(a).pin?.key).toBe('italy');
    expect(placeLine(a)).toBe('At home in Italy');
    const p = game('nero', 'provincial');
    p.player.soldier = undefined;
    expect(placeOf(p)).toMatchObject({ kind: 'home', home: true, prov: 'hispania_citerior' });
    expect(placeLine(p)).toBe('At home in Hispania Tarraconensis');
    me(p).senator = true;
    expect(placeOf(p).kind).toBe('rome');
    const o = game('catiline');
    o.flags.otium = 1;
    expect(placeOf(o)).toMatchObject({ kind: 'home', home: true });
    expect(placeLine(o)).toBe('Retired to the country, out of public life');
  });

  it('every way the save keeps him away has its kind, its place and its line, naming the man he serves or visits', () => {
    expect(placeOf(atPetra())).toMatchObject({ kind: 'court', at: 'Petra', power: 'nabataeans', with: 'King Aretas III', home: false });
    expect(placeLine(atPetra())).toBe('At Petra, guest of King Aretas III, since March 62 BC');

    const c = game('social');
    giveCommand(c, 'praetor', 'sicilia');
    expect(placeOf(c)).toMatchObject({ kind: 'province', prov: 'sicilia', home: false });
    expect(placeLine(c)).toBe(`Governing Sicilia from Syracusae, until the end of ${yearLabel(c.player.command!.untilYear)}`);

    const t = game('gracchi');
    t.year = -137;
    const gov = other(t);
    t.player.staffPost = { governorId: gov.id, province: 'hispania_citerior', role: 'tribune', untilYear: -136 };
    expect(placeOf(t)).toMatchObject({ kind: 'staff', prov: 'hispania_citerior', with: shortName(gov) });
    expect(placeLine(t)).toBe(`Military tribune with ${shortName(gov)} in Hispania Citerior, until the end of 136 BC`);
    const l = game('social');
    const g2 = other(l);
    l.people[l.playerId].senator = true; // a legate came from the Senate; any other man goes out as a companion (engine/station.ts staffWord)
    joinStaff(l, g2, 'macedonia', 'legate');
    expect(placeLine(l)).toMatch(new RegExp(`^Legate to ${shortName(g2).replace(/\./g, '\\.')} in Macedonia, until the end of \\d+ BC$`));

    const pp = game('nero');
    pp.player.post = { id: 'procurator', since: pp.year * 12 + pp.month, until: (pp.year + 3) * 12 + pp.month, merit: 50, province: 'syria' };
    expect(placeOf(pp)).toMatchObject({ kind: 'post', prov: 'syria', home: false });
    expect(placeLine(pp)).toBe('Procurator of Syria, until January AD 71');
    pp.player.post = { id: 'curator_aquarum', since: pp.year * 12 + pp.month, until: (pp.year + 3) * 12 + pp.month, merit: 50 };
    expect(placeOf(pp)).toMatchObject({ kind: 'post', home: true });
    expect(placeLine(pp)).toBe('Curator of the Waters, until January AD 71');

    const m = game('catiline', 'miles');
    expect(placeOf(m)).toMatchObject({ kind: 'camp', prov: 'syria', home: false });
    expect(placeLine(m)).toMatch(/^In the ranks in Syria(?: under [^,]+)?, since 63 BC$/);

    const e = game('social');
    exilePlayer(e, 5, { place: 'rhodes' });
    expect(placeOf(e)).toMatchObject({ kind: 'exile', at: 'Rhodes', where: 'at Rhodes', home: false });
    expect(placeLine(e)).toBe('In exile at Rhodes, until January 86 BC');
    const w = game('social');
    me(w).exiled = true; w.flags.withdrawn = 1; w.player.inRome = false;
    expect(placeOf(w)).toMatchObject({ kind: 'exile', at: 'away from Rome', home: false });
    expect(placeOf(w).pin).toBeUndefined();

    const v = game('catiline');
    v.sflags.abroadMission = 'parthia'; v.flags.abroadFrom = v.stats.monthsPlayed; v.flags.abroadReturnAt = v.stats.monthsPlayed + 8;
    expect(placeOf(v)).toMatchObject({ kind: 'embassy', power: 'parthia', with: 'Phraates III', at: 'Ctesiphon' });
    expect(placeLine(v)).toBe('Envoy to Phraates III at Ctesiphon, until September 63 BC');

    const n = game('catiline');
    (n.player.journeys ??= []).push({ y: n.year, m: n.month, place: 'armenia', what: 'season', note: 'the wedding of Artavasdes and Laodice', by: n.playerId });
    n.sflags['nup:at'] = 'armenia'; n.sflags['nup:who'] = n.playerId;
    expect(placeOf(n)).toMatchObject({ kind: 'wedding', power: 'armenia', at: 'Artaxata' });
    expect(placeLine(n)).toBe('At Artaxata for the wedding of Artavasdes and Laodice');

    const r = game('catiline');
    r.year = -22; r.month = 9;
    r.sflags.cmIter = 'it_augustus'; r.sflags.cmWho = r.playerId; r.sflags.cmCaesar = 'Augustus';
    expect(placeOf(r)).toMatchObject({ kind: 'road', prov: 'sicilia', with: 'Augustus' });
    expect(placeLine(r)).toBe('With Augustus in Sicily, until November 20 BC');

    const q = game('catiline');
    q.sflags.capt = '-'; q.sflags.captId = q.playerId; q.sflags.captAt = 'the hill fort of the Bessi'; q.sflags.captWho = 'the Bessi';
    q.player.staffPost = { governorId: other(q).id, province: 'macedonia', role: 'legate', untilYear: -62 }; // the first that holds wins
    expect(placeOf(q)).toMatchObject({ kind: 'prisoner', with: 'the Bessi' });
    expect(placeLine(q)).toBe('Prisoner of the Bessi, held in the hill fort of the Bessi');
    const h = game('hannibal');
    h.flags.cannaeCaptive = 1;
    expect(placeLine(h)).toBe('Prisoner of Hannibal, held in his camp at Cannae');

    const sc = scholar('social');
    expect(enrol(sc, 'rhodes')).toMatch(/^You enrol/);
    expect(placeOf(sc)).toMatchObject({ kind: 'school', at: 'Rhodes', course: 'rhodes', home: false });
    expect(placeLine(sc)).toBe('At Rhodes, studying with the Masters of Rhodes, month 1 of 6');
  });

  it('a season abroad names the host and its months as the year knew them: Quintilis before 44 BC, July after', () => {
    const a = game('catiline');
    a.year = -62; a.month = 2;
    a.sflags.seasonAt = 'alexandria'; a.sflags.seasonWho = a.playerId; a.flags.seasonFrom = a.stats.monthsPlayed; a.flags.seasonMonths = 4;
    expect(placeOf(a)).toMatchObject({ kind: 'season', at: 'Alexandria', with: 'King Ptolemy XII' });
    expect(placeLine(a)).toBe('At Alexandria for the season, guest of King Ptolemy XII, until Quintilis 62 BC');
    a.sflags.seasonAt = 'athens';
    a.year = -40;
    expect(placeLine(a)).toBe('At Athens for the season, until July 40 BC');
  });
});

describe('R483: the World map pins him where placeOf has him', () => {
  it('this year, in every view: at a king\'s court, and the pin\'s hover is the line under the date', () => {
    const s = atPetra();
    const pin = placeOf(s).pin!;
    for (const view of ['wars', 'temper', 'prosperity', 'unrest', 'regard', 'life', 'trade'] as const) {
      const L = mapLayout(s, 'known', view);
      expect(L.here.at, view).toEqual([pin.lon, pin.lat]);
      expect(L.here.unmarked, view).toBeUndefined();
    }
    expect(pinLine(s)).toBe('At Petra, guest of King Aretas III, since March 62 BC');
  });

  it('at his studies, in exile, at his own town, on a staff; no pin where the save keeps no place', () => {
    const sc = scholar('social');
    enrol(sc, 'rhodes');
    const rh = placeOf(sc).pin!;
    expect(mapLayout(sc, 'mediterranean', 'wars').here.at).toEqual([rh.lon, rh.lat]);
    // the life map rings the same place as "now"
    const life = mapLayout(sc, 'known', 'life');
    expect(life.lifeMarks.find((m) => m.p.name === 'Rhodes')!.now).toBe(true);
    expect(life.lifeMarks.filter((m) => m.now)).toHaveLength(1);
    const e = game('social');
    exilePlayer(e, 5, { place: 'rhodes' });
    expect(mapLayout(e, 'known', 'life').lifeMarks.find((m) => m.p.name === 'Rhodes')!.now).toBe(true);
    // a past year of his life keeps its own place: the year he was born, his birthplace, nothing ringed
    const born = mapLayout(e, 'known', 'life', undefined, me(e).birthYear);
    expect(born.lifeAt).toBeUndefined();
    expect(born.here.at).toEqual([12.5, 41.9]);
    const a = game('catiline', 'socius');
    a.player.soldier = undefined;
    expect(mapLayout(a, 'known', 'wars').here).toMatchObject({ at: [14.6, 41.6] });
    const t = game('social');
    joinStaff(t, other(t), 'macedonia', 'legate');
    expect(mapLayout(t, 'known', 'wars').here.prov).toBe('macedonia');
    const w = game('social');
    me(w).exiled = true; w.flags.withdrawn = 1; w.player.inRome = false;
    expect(mapLayout(w, 'known', 'wars').here.unmarked).toBe(true);
    expect(pinLine(w)).toBe('Away from Rome');
  });
});

/** A game in which the house has a friend abroad: a man from the ranks has one only if the friend is a private man (R545e). */
const tied = (sc: string, bg: string, seed: number): GameState => { for (let n = seed; n < seed + 12; n++) { const s = game(sc, bg, n); if (s.sflags.tieAbroad) return s; } throw new Error(`no tie: ${sc} ${bg}`); };
/** The friend's letter, answered warmly (as tests/r453.test.ts); the months played after the answer. */
function answered(s: GameState): number {
  s.stats.monthsPlayed = 1; delete s.flags.tieLetterDone; delete s.flags.tieLetterFrom;
  s.player.money = 3_000;
  tieLetterMonthly(s);
  const ev = s.pending.find((e) => e.eventId === 'tie_letter')!;
  expect(ev).toBeTruthy();
  EVENTS.tie_letter.options[1].effect(s, ev.ctx);
  s.pending = [];
  return s.stats.monthsPlayed;
}
/** Step months, answering nothing, until the scene is queued; its ctx, or undefined. */
function until(s: GameState, id: string, n = 8): Ctx | undefined {
  for (let i = 0; i < n; i++) {
    s.stats.monthsPlayed++;
    tieLetterMonthly(s);
    const ev = s.pending.find((e) => e.eventId === id);
    s.pending = [];
    if (ev) return ev.ctx;
  }
  return undefined;
}

describe('R483: the young kinsman comes to the house where its master is', () => {
  it('a host away: his wife or his steward takes the young man in and writes to him; the table waits for him to come home', () => {
    const s = game('gracchi', 'patrician', 11);
    const from = answered(s);
    joinStaff(s, other(s), 'macedonia', 'legate');
    const c = until(s, 'tie_door')!;
    expect(c).toBeTruthy();
    expect(s.stats.monthsPlayed - from).toBe(TIE_DOOR.after);
    expect(c.away).toBe(1);
    expect(EVENTS.tie_door.title(s, c)).toBe(`${c.young} at Your House`);
    const text = EVENTS.tie_door.text(s, c);
    expect(text).toMatch(/writes to you in Macedonia|The letter that reaches you in Macedonia/);
    expect(text).toContain(c.wife ? String(c.wife) : 'steward');
    expect(text.split(String(c.young)).length - 1).toBe(1);
    expect(text).not.toMatch(/is at your door|in your atrium/);
    const labels = EVENTS.tie_door.options.map((o) => o.labelFn!(s, c));
    expect(labels[0]).toMatch(/^Write that your (wife .+|steward) is to take him in, at your charge\.$/);
    expect(labels.every((x) => x.startsWith('Write that'))).toBe(true);
    expect(EVENTS.tie_door.options[0].hint!(s, c)).toContain(`${TIE_DOOR.lodge} denarii`);
    const m = s.player.money, y0 = foreignView(s, String(c.pid))?.you ?? 0;
    expect(EVENTS.tie_door.options[0].effect(s, c)).toMatch(/^You write that/);
    expect(s.player.money - m).toBe(-TIE_DOOR.lodge);
    expect((foreignView(s, String(c.pid))?.you ?? 0) - y0).toBe(TIE_DOOR.lodgeRegard);
    expect(exterus(s, String(c.pid), String(c.young))?.at).toBe('house');
    // while he is in Macedonia there is no dinner at his table
    expect(until(s, 'tie_table', 3)).toBeUndefined();
    // home before the young man's season is out: the dinner, with the homecoming
    s.player.staffPost = undefined;
    s.player.inRome = true;
    const t = until(s, 'tie_table', 2)!;
    expect(t).toBeTruthy();
    expect(t.back).toBe(1);
    expect(EVENTS.tie_table.text(s, t)).toMatch(/^You come home to find /);
  });

  it('a host who stays away past the young man\'s season never sits at table with him', () => {
    const s = game('gracchi', 'patrician', 11);
    answered(s);
    joinStaff(s, other(s), 'macedonia', 'legate');
    const c = until(s, 'tie_door')!;
    EVENTS.tie_door.options[0].effect(s, c);
    expect(until(s, 'tie_table', 8)).toBeUndefined();
    expect(exterus(s, String(c.pid), String(c.young))).toBeTruthy();
    expect(exterus(s, String(c.pid), String(c.young))?.at).toBeUndefined(); // gone home after his season
    s.player.staffPost = undefined;
    s.player.inRome = true;
    expect(until(s, 'tie_table', 4)).toBeUndefined();
  });

  it('a guest at the young man\'s own court meets him at his father\'s table, a better scene than a door in Rome', () => {
    const s = game('gracchi', 'patrician', 11);
    answered(s);
    const tie = inheritedTie(s)!;
    s.sflags.seasonAt = `court:${tie.power}`; s.sflags.seasonWho = s.playerId;
    s.flags.seasonFrom = s.stats.monthsPlayed; s.flags.seasonMonths = 8;
    s.player.inRome = false;
    expect(placeOf(s)).toMatchObject({ kind: 'season', power: tie.power });
    let door = false;
    let table: Ctx | undefined;
    for (let i = 0; i < 8 && !table; i++) {
      s.stats.monthsPlayed++;
      tieLetterMonthly(s);
      door ||= s.pending.some((e) => e.eventId === 'tie_door');
      table = s.pending.find((e) => e.eventId === 'tie_table')?.ctx;
      s.pending = [];
    }
    expect(door).toBe(false);
    expect(table).toBeTruthy();
    const c = table!;
    expect(c.place).toBe('court');
    expect(c.town).toBe(placeOf(s).at);
    expect(EVENTS.tie_table.title(s, c)).toMatch(/^At the Table of /);
    const text = EVENTS.tie_table.text(s, c);
    expect(text).toContain(String(c.young));
    expect(text).toContain(`at ${c.town}`);
    expect(text).not.toMatch(/under your roof|in the camp with you/);
    const labels = EVENTS.tie_table.options.map((o) => o.labelFn!(s, c));
    expect(labels[2]).toMatch(/^Ask him to present you to /);
    for (const o of EVENTS.tie_table.options) expect(o.hint!(s, c)).toMatch(/\d/);
    const st = s.player.stress, y0 = foreignView(s, String(c.pid))?.you ?? 0;
    expect(EVENTS.tie_table.options[0].effect(s, c)).toMatch(/over a wax tablet in his \w+'s house/);
    expect(s.player.stress - st).toBe(TIE_TABLE.teachStress);
    expect((foreignView(s, String(c.pid))?.you ?? 0) - y0).toBe(TIE_TABLE.teachRegard);
  });

  it('a man in the ranks keeps him at the camp: a tent-party and a sutler\'s billet, never a client\'s lodging', () => {
    const s = tied('catiline', 'miles', 11);
    answered(s);
    const c = until(s, 'tie_door')!;
    expect(c.ranks).toBe(1);
    expect(c.far).toBe('camp');
    expect(EVENTS.tie_door.title(s, c)).toBe(`${c.young} at the Camp`);
    const labels = EVENTS.tie_door.options.map((o) => o.labelFn!(s, c));
    expect(labels).toEqual(['Take him into your tent-party while he stays.', 'Ask your centurion to find him a billet with the sutlers.', 'Send him back to the huts outside the camp, with your excuses.']);
    expect(`${labels.join(' ')} ${EVENTS.tie_door.text(s, c)}`).not.toMatch(/client|atrium|at your door/);
    const m = s.player.money;
    expect(EVENTS.tie_door.options[0].effect(s, c)).toMatch(/tent-party/);
    expect(s.player.money - m).toBe(-TIE_DOOR.lodge);
    expect(until(s, 'tie_table')!.place).toBe('camp');
    // the friend's own answer, commending a young man, gets the soldier's words too
    expect(EVENTS.tie_reply.options.slice(0, 3).map((o) => o.labelFn!(s, { set: 'guest', ranks: 1 }))).toEqual(['Take him into your tent-party for the season.', 'Ask your centurion to find him a billet with the sutlers.', 'Excuse yourself: a soldier in the ranks has no room to give.']);
  });
});

describe('R483: a course abroad takes him out of Rome for its months', () => {
  it('at Rhodes he lives there: no Forum, no candidacy, no staff place; the lessons are given there; the last one sends him home', () => {
    const s = scholar('social');
    const opt = ACTIONS.find((a) => a.id === 'enrol_course')!.arg!.options(s).find((o) => o.value === 'rhodes')!;
    expect(opt.detail).toContain('You live in Rhodes for its 6 months: out of Rome, with no Forum, no candidacy and no post until you come home.');
    expect(enrol(s, 'rhodes')).toContain('You sail for Rhodes');
    expect(s.sflags.studyAt).toBe('rhodes');
    expect(s.player.inRome).toBe(false);
    expect(notInRome(s)).toBe('You are away from Rome.');
    expect(eligibility(s, me(s), 'quaestor').reasons).toContain('You are away from Rome: a candidate declares himself in person.');
    expect(ACTIONS.find((a) => a.id === 'seek_staff_post')!.blocked!(s)).toBe('You are away from Rome.');
    expect(courseBlocked(s, 'law')).toBe('You are at your studies at Rhodes: come home first.');
    const c = COURSES.rhodes;
    for (let i = 1; i <= c.months; i++) {
      s.stats.monthsPlayed++;
      expect(attendBlocked(s)).toBeNull();
      const out = attend(s);
      if (i < c.months) {
        expect(placeOf(s).kind).toBe('school');
        expect(s.player.inRome).toBe(false);
        expect(placeLine(s)).toBe(`At Rhodes, studying with the Masters of Rhodes, month ${i + 1} of 6`);
      } else expect(out).toContain('You sail home from Rhodes.');
    }
    expect(placeOf(s).kind).toBe('rome');
    expect(s.player.inRome).toBe(true);
    expect(s.sflags.studyAt).toBeUndefined();
    expect(s.player.diplomas).toContain('rhodes');
  });

  it('no post is offered to a man at his books abroad; a sentence that takes him elsewhere ends the course, and says so', () => {
    const s = scholar('nero');
    const petition = ACTIONS.find((a) => a.id === 'petition_post')!;
    expect(petition.visible!(s)).toBe(true);
    enrol(s, 'philosophy_academy');
    expect(placeOf(s)).toMatchObject({ kind: 'school', at: 'Athens' });
    expect(petition.visible!(s)).toBe(false);
    expect(EVENTS.post_offer.valid!(s, { id: 'procurator' })).toBe(false);
    s.player.schooling!.months = 3;
    exilePlayer(s, 3, { place: 'massilia' });
    const lines: string[] = [];
    schoolingMonthly(s, lines);
    expect(s.player.schooling).toBeUndefined();
    expect(s.sflags.studyAt).toBeUndefined();
    expect(lines).toContain('Your course at Athens ends after 3 of 10 months: you are at Massilia now.');
  });

  it('he sets out from home: an exile may study only in the city of his exile; a man away must come home first', () => {
    const e = scholar('social');
    exilePlayer(e, 5, { place: 'rhodes' });
    expect(courseBlocked(e, 'rhodes')).toBeNull();
    expect(enrol(e, 'rhodes')).toContain('You go to your teachers in Rhodes.');
    expect(studyingAt(e)?.id).toBe('rhodes');
    expect(placeOf(e)).toMatchObject({ kind: 'exile', course: 'rhodes' });
    expect(attendBlocked(e)).toBeNull();
    const f = scholar('social');
    exilePlayer(f, 5, { place: 'massilia' });
    expect(courseBlocked(f, 'rhodes')).toBe('Your exile keeps you at Massilia, far from Rhodes.');
    const g = scholar('social');
    g.sflags.seasonAt = 'delphi'; g.sflags.seasonWho = g.playerId; g.player.inRome = false;
    expect(courseBlocked(g, 'rhodes')).toBe('You are at Delphi now: Rhodes must wait until you are home.');
  });

  it('the noble on the bench comes only to a man who is at his school', () => {
    let there = 0;
    for (const y of [-100, -40]) {
      for (let seed = 1; seed <= 6; seed++) {
        const s = game('gracchi', 'nobilis', seed);
        s.year = y; s.month = 3;
        s.player.money = 20_000;
        s.player.schooling = { course: 'philosophy_academy', months: 5 };
        s.sflags.studyAt = 'philosophy_academy';
        s.sflags.peregDone = `x${s.playerId}`;
        const away = JSON.parse(JSON.stringify(s)) as GameState;
        peregrinatioMonthly(s);
        if (s.pending.some((e) => e.eventId === 'pereg_bench')) there++;
        // the same man, the same dice, held on a governor's staff in Macedonia
        away.player.staffPost = { governorId: other(away).id, province: 'macedonia', role: 'legate', untilYear: y + 1 };
        expect(studyingAt(away)).toBeUndefined();
        peregrinatioMonthly(away);
        expect(away.pending.some((e) => e.eventId === 'pereg_bench' || e.eventId === 'pereg_pirates')).toBe(false);
      }
    }
    expect(there).toBeGreaterThan(0);
  });

  it('he may come home early: the fees paid are spent, and the course begun again starts from its first month', () => {
    const s = scholar('social');
    enrol(s, 'rhodes');
    for (let i = 0; i < 2; i++) { s.stats.monthsPlayed++; attend(s); }
    const a = ACTIONS.find((x) => x.id === 'leave_school')!;
    expect(a.visible!(s)).toBe(true);
    expect(a.gain!(s)).toContain('600 denarii of fees spent');
    expect(a.run(s)).toBe('You give up The Masters of Rhodes after 2 of 6 months and sail home from Rhodes to Rome. The 600 denarii of fees you paid there are spent; begun again, the course starts from its first month.');
    expect(placeOf(s).kind).toBe('rome');
    expect(s.player.inRome).toBe(true);
    expect(s.player.schooling).toBeUndefined();
    expect(notInRome(s)).toBeNull();
    expect(a.visible!(s)).toBe(false);
  });
});

describe('R483: an old save with a course abroad in progress', () => {
  it('migrate keeps the course and puts him in its city, unless an office holds him in Rome, where the course waits', () => {
    const s = scholar('social');
    s.player.schooling = { course: 'rhodes', months: 3 };
    s.player.inRome = true;
    const m = migrate(JSON.parse(JSON.stringify(s)));
    expect(m.player.schooling).toEqual({ course: 'rhodes', months: 3 });
    expect(m.sflags.studyAt).toBe('rhodes');
    expect(m.player.inRome).toBe(false);
    expect(placeOf(m).kind).toBe('school');
    expect(attendBlocked(m)).toBeNull();

    const o = scholar('social');
    o.player.schooling = { course: 'rhodes', months: 2 };
    o.player.inRome = true;
    me(o).currentOffice = 'quaestor';
    const n = migrate(JSON.parse(JSON.stringify(o)));
    expect(n.sflags.studyAt).toBeUndefined();
    expect(n.player.inRome).toBe(true);
    expect(placeOf(n).kind).toBe('rome');
    const lines: string[] = [];
    schoolingMonthly(n, lines);
    expect(n.player.schooling).toEqual({ course: 'rhodes', months: 2 });
    expect(lines).toEqual([]);
    // his year of office over, he goes back to finish it
    n.people[n.playerId].currentOffice = undefined;
    schoolingMonthly(n, lines);
    expect(n.sflags.studyAt).toBe('rhodes');
    expect(n.player.inRome).toBe(false);
    expect(lines).toContain('You go back to Rhodes for the rest of The Masters of Rhodes: 4 of 6 months to go.');
  });
});
