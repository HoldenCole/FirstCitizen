// Round 463: the map of a life, and the world Rome has not met. The World map's "Your life" view marks where the head
// of the house was born, governed, served, went as envoy, studied, took refuge or lived in exile, with the years, and
// the people his house knows abroad at their towns; its slider runs over his lifetime and redraws the world of that
// year. A people Rome has not dealt with yet is a name traders use: no borders, no ruler, no attitude, no wars. And the
// World tab's strip of the year puts the wars of kings above the envoys heard in Rome.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { migrate } from '../src/engine/game';
import { SAVE_VERSION, createNewGame } from '../src/engine/newgame';
import { JOURNEYS_KEPT, lifeBounds, lifeLines, lifeOf, lifeSummary, lifeYear, noteJourney, placeYears, seedJourneys, whereIn } from '../src/engine/iterVitae';
import { giveCommand } from '../src/engine/military';
import { exilePlayer } from '../src/engine/courts';
import { enrol } from '../src/engine/education';
import { joinStaff } from '../src/engine/provinces';
import { foreignOf } from '../src/engine/foreignState';
import { hostTown } from '../src/engine/hospites';
import { knownToRome } from '../src/data/firstContact';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { FIRST_CONTACT } from '../src/data/firstContact';
import { POWER_DEFS } from '../src/data/powers';
import { asOf, mapLayout } from '../src/ui/map';
import { cardData, defaultPower, newsWeight, peoples, yearNews } from '../src/ui/world';
import { courtLines } from '../src/ui/provinceMap';
import { yearLabel } from '../src/engine/util';
import type { GameState, LogEntry, Person } from '../src/engine/types';

const game = (scenario = 'gracchi', seed = 463): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario } as never);
const me = (s: GameState): Person => s.people[s.playerId];
const line = (y: number, text: string) => `${y < 0 ? `${-y} BC` : `AD ${y}`}: ${text}`;
const mine = (s: GameState) => (s.player.journeys ?? []).filter((j) => j.by === s.playerId);

describe('R463: the journeys of a life (engine/iterVitae.ts)', () => {
  it('noteJourney records a going-out once: the same place and errand within a year is one journey', () => {
    const s = game();
    expect(noteJourney(s, 'sicilia', 'command', 'propraetor')).toBe(true);
    expect(noteJourney(s, 'sicilia', 'command')).toBe(false); // a second path to the same command
    expect(noteJourney(s, 'sicilia', 'staff')).toBe(true); // another errand there is its own
    expect(noteJourney(s, '', 'exile')).toBe(false); // nowhere is not a place
    expect(mine(s)).toHaveLength(2);
    expect(mine(s)[0]).toMatchObject({ y: s.year, m: s.month, place: 'sicilia', what: 'command', note: 'propraetor', by: s.playerId });
    s.month = (s.month + 11) % 12; if (s.month !== 11) s.year += 1; // eleven months on: still the same command
    expect(noteJourney(s, 'sicilia', 'command')).toBe(false);
    s.year += 1; // a year and more: a new one
    expect(noteJourney(s, 'sicilia', 'command')).toBe(true);
    // a long life keeps the last JOURNEYS_KEPT, and a dead head's go first
    s.player.journeys!.unshift({ y: s.year - 40, m: 0, place: 'macedonia', what: 'command', by: 'father' });
    for (let i = 0; i < JOURNEYS_KEPT + 5; i++) { s.year += 2; noteJourney(s, 'sardinia', 'command'); }
    expect(s.player.journeys).toHaveLength(JOURNEYS_KEPT);
    expect(s.player.journeys!.some((j) => j.by === 'father')).toBe(false);
  });

  it('a command, a staff post, an exile and a course abroad each record where he went', () => {
    const s = game();
    giveCommand(s, 'praetor', 'sicilia');
    expect(mine(s).find((j) => j.what === 'command')).toMatchObject({ place: 'sicilia', y: s.year });
    expect(mine(s).find((j) => j.what === 'command')!.note).toBeTruthy(); // his title ("propraetor", "proconsul")

    const t = game();
    const gov = Object.values(t.people).find((p) => p.alive && p.id !== t.playerId)!;
    t.people[t.playerId].senator = true; // a legate came from the Senate; any other man goes out as a companion (engine/station.ts staffWord)
    joinStaff(t, gov, 'macedonia', 'legate');
    expect(mine(t).find((j) => j.what === 'staff')).toMatchObject({ place: 'macedonia' });
    expect(mine(t).find((j) => j.what === 'staff')!.note).toContain('legate');

    const e = game();
    exilePlayer(e, 5, { place: 'rhodes' });
    expect(mine(e).find((j) => j.what === 'exile')).toMatchObject({ place: 'Rhodes', y: e.year });
    const life = lifeOf(e);
    const rh = life.places.find((p) => p.name === 'Rhodes')!;
    expect(rh.spans.find((x) => x.kind === 'exile')).toMatchObject({ now: true, from: e.year });
    expect(whereIn(e, life, e.year)?.name).toBe('Rhodes');

    const c = game('social'); // 91 BC: young Romans go to Rhodes to study from 120 BC
    c.player.diplomas = ['letters', 'grammar', 'rhetoric'];
    c.player.schooling = undefined;
    me(c).currentOffice = undefined;
    c.player.candidacy = undefined;
    expect(c.year).toBeGreaterThanOrEqual(-120);
    expect(enrol(c, 'rhodes')).toMatch(/^You enrol/);
    expect(mine(c).find((j) => j.what === 'study')).toMatchObject({ place: 'Rhodes', note: 'The Masters of Rhodes' });
    expect(lifeOf(c).places.find((p) => p.name === 'Rhodes')!.spans[0]).toMatchObject({ kind: 'studied', now: true, text: 'studied with the Masters of Rhodes' });
  });

  it('the reader lists the places of his life with their years, and the people his house knows abroad at their towns', () => {
    const s = game();
    const y0 = s.year;
    giveCommand(s, 'praetor', 'sicilia');
    s.year += 1;
    s.player.houseHistory.push(line(s.year, 'Gaius Vibius returned from governing Sicilia.')); // military.ts endCommand's line
    s.player.command = undefined;
    s.year += 2;
    foreignOf(s, 'numidia').friend = 'Micipsa';
    const life = lifeOf(s);
    expect(life.from).toBe(me(s).birthYear);
    const born = life.places[0];
    expect(born.name).toBe('Rome');
    expect(born.spans[0]).toMatchObject({ kind: 'born', from: me(s).birthYear });
    const sic = life.places.find((p) => p.prov === 'sicilia')!;
    expect(sic.spans.find((x) => x.kind === 'governed')).toMatchObject({ from: y0, to: y0 + 1 });
    expect(placeYears(sic)).toBe(`${-y0}–${-(y0 + 1)} BC`);
    expect(whereIn(s, life, y0)?.prov).toBe('sicilia');
    expect(whereIn(s, life, s.year)).toBeUndefined(); // at home this year
    // a click on the mark: what he did there that year first, with its years
    expect(lifeLines(s, sic, y0)[0]).toMatch(/^Went out as .+ \(\d+–\d+ BC\)\.$/);
    const f = life.friends.find((x) => x.name === 'Micipsa')!;
    expect(f).toMatchObject({ power: 'numidia', town: hostTown('numidia', 'Micipsa', s.year), guest: true });
    const sum = lifeSummary(s, life);
    expect(sum).toContain(`born in Rome, ${yearLabel(me(s).birthYear)}`);
    expect(sum).toContain(`governed Sicilia (${-y0}–${-(y0 + 1)} BC)`);
    expect(sum).toMatch(new RegExp(`your house knows \\d+ people abroad, (?:at|in) .*${f.town}`));
    expect(sum).not.toMatch(/ at the /);
  });

  it('the slider runs over his lifetime, from the year he was born to this one, with no year 0', () => {
    const s = game();
    const b = lifeBounds(s);
    expect(b.from).toBe(me(s).birthYear);
    expect(b.to).toBe(s.year);
    expect(b.steps).toBe(s.year - me(s).birthYear);
    expect(lifeYear(s, -3)).toBe(b.from);
    expect(lifeYear(s, 9999)).toBe(s.year);
    // a man born in 10 BC, in AD 5: fifteen years in fourteen steps, and the step after 1 BC is AD 1
    me(s).birthYear = -10;
    s.year = 5;
    expect(lifeBounds(s)).toEqual({ from: -10, to: 5, steps: 14 });
    expect(lifeYear(s, 9)).toBe(-1);
    expect(lifeYear(s, 10)).toBe(1);
  });

  it('an old v15 save loads, and its journeys are seeded from what it knows of him', () => {
    const s = game();
    const y = s.year;
    s.provinces.sicilia = { ...(s.provinces.sicilia ?? {}), governed: [y - 2] } as never;
    s.player.houseHistory.push(line(y - 1, 'Gaius Vibius went as envoy to King Mithridates V of Pontus.'));
    me(s).exiled = true;
    me(s).exiledUntil = y + 4;
    s.sflags.exsAt = 'rhodes';
    s.flags.exsExileAt = y * 12 + 2;
    s.player.diplomas = ['letters', 'grammar', 'rhetoric', 'philosophy_stoa'];
    s.log.push({ year: y - 3, month: 9, text: 'You finish your studies: The Stoa (Stoici).', kind: 'good' } as LogEntry);
    const old = JSON.parse(JSON.stringify(s));
    old.version = 15;
    delete old.player.journeys;
    const m = migrate(old);
    expect(m.version).toBe(SAVE_VERSION);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(16);
    const j = m.player.journeys!;
    expect(j.find((x) => x.what === 'command')).toMatchObject({ place: 'sicilia', y: y - 2 });
    expect(j.find((x) => x.what === 'embassy')).toMatchObject({ place: 'pontus', y: y - 1, note: 'King Mithridates V of Pontus' });
    expect(j.find((x) => x.what === 'exile')).toMatchObject({ place: 'Rhodes', y, m: 2 });
    expect(j.find((x) => x.what === 'study')).toMatchObject({ place: 'Athens', note: 'The Stoa' });
    expect(j.every((x) => x.by === m.playerId)).toBe(true);
    // oldest first, and the reader draws them
    expect(j.map((x) => x.y * 12 + x.m)).toEqual([...j.map((x) => x.y * 12 + x.m)].sort((a, b) => a - b));
    const names = lifeOf(m).places.map((p) => p.name);
    expect(names).toEqual(expect.arrayContaining(['Rome', 'Sicilia', 'Rhodes', 'Athens']));
    expect(names.some((n) => /Amaseia|Sinope/.test(n))).toBe(true); // Pontus at its seat that year
    // seeding is pure, and a save that has journeys keeps them
    expect(seedJourneys(m)).toEqual(j);
    const kept = JSON.parse(JSON.stringify(m));
    kept.version = 15;
    kept.player.journeys = [{ y, m: 0, place: 'creta', what: 'staff', by: m.playerId }];
    expect(migrate(kept).player.journeys).toHaveLength(1);
  });
});

describe('R463: the world of a year past (ui/map.tsx asOf)', () => {
  it('a year of his life forgets what Rome had not yet heard: a later meeting, a later war, the rulers of now', () => {
    const s = game('social'); // 91 BC: the Parthians met five years before (Orobazus, 96 BC)
    expect(knownToRome(s, 'parthia')).toBe(true);
    s.flags.fc_parthia = -96;
    const then = asOf(s, -100);
    expect(then.year).toBe(-100);
    expect(knownToRome(then, 'parthia')).toBe(false);
    expect(then.flags.fc_parthia).toBeUndefined();
    expect(then.world.wars.every((w) => w.startedYear <= -100)).toBe(true);
    expect(Object.values(then.foreign ?? {}).every((f) => f.ruler === undefined)).toBe(true);
    expect(s.flags.fc_parthia).toBe(-96); // the save itself untouched
    expect(asOf(s, s.year)).toBe(s);
  });

  it('the "Your life" view marks his places, and draws the world of the slider\'s year', () => {
    const s = game('social');
    giveCommand(s, 'praetor', 'sicilia');
    const L = mapLayout(s, 'known', 'life');
    expect(L.life).toBe(true);
    const marks = L.lifeMarks;
    expect(marks.map((m) => m.p.name)).toEqual(expect.arrayContaining(['Rome', 'Sicilia']));
    expect(marks.find((m) => m.p.name === 'Sicilia')!.now).toBe(true);
    // the year he was born: the Parthians were a name traders used, and he had governed nothing yet
    const born = mapLayout(s, 'known', 'life', undefined, me(s).birthYear);
    expect(born.year).toBe(me(s).birthYear);
    expect(born.lifeAt).toBeUndefined();
    expect(born.lifeMarks.find((m) => m.p.name === 'Sicilia')!.seen).toBe(false);
    expect(born.powerLabels.find((l) => l?.o === 'parthia')).toMatchObject({ hearsay: true, text: 'the Parthians' });
  });
});

describe('R463: a people Rome knows only by hearsay', () => {
  it('in 218 BC the Parthians are a name traders use: no ruler, no mind to Rome, no strength, no wars; at the first meeting, the full card', () => {
    const s = game('hannibal');
    expect(knownToRome(s, 'parthia')).toBe(false);
    const c = cardData(s, 'parthia');
    expect(c.known).toBe(false);
    expect(c.name).toBe('The Parthians');
    expect(c.ruler).toBeUndefined();
    expect(c.attitude).toBeUndefined();
    expect(c.might).toBeUndefined();
    expect(c.wars).toEqual([]);
    expect(c.bonds).toEqual([]);
    expect(c.sub).toContain('hearsay');
    expect(c.traders).toContain('Hecatompylos');
    expect(c.traders).toContain(POWER_DEFS.parthia.goods[0]);
    expect(`${c.sub} ${c.traders}`).not.toMatch(/\b9[56] BC|Orobazus|Arsaces|Sulla/); // nothing of the meeting to come, nor of their kings
    // the map: a dim name, an unnamed seat, no borders (the Parthians' lands are too narrow for a name in 218 BC, the
    // Macedonians' are not, and since Demetrius ran to Philip in 219 BC all Rome knows whose they are, R852); the province map's hover: hearsay rows only
    const L = mapLayout(s, 'known', 'wars');
    expect(L.capitals.find((x) => x.id === 'parthia')?.hearsay).toBe(true);
    expect(L.powerLabels.find((l) => l?.o === 'macedon')?.hearsay).toBeFalsy(); expect(L.powerLabels.find((l) => l?.o === 'macedon')).toBeTruthy();
    const far = L.powerLabels.find((l) => l?.hearsay)!; expect(far.text).toBe(POWER_DEFS[far.o].people);
    expect(L.powerLabels.filter((l) => l?.hearsay).length).toBeGreaterThan(5);
    const rows = courtLines(s, 'parthia');
    expect(rows.some((r) => Array.isArray(r) && r[0] === 'Ruled by')).toBe(false);
    expect(rows.some((r) => Array.isArray(r) && r[0] === 'Their mood towards Rome')).toBe(false);
    expect(rows[0]).toEqual(['Known in Rome', 'only by hearsay']);
    // the list: Rome's peoples first, the hearsay last; the tab never opens on a people it does not know
    const list = peoples(s);
    const firstUnknown = list.findIndex((d) => !knownToRome(s, d.id));
    expect(firstUnknown).toBeGreaterThan(0);
    expect(list.slice(firstUnknown).every((d) => !knownToRome(s, d.id))).toBe(true);
    expect(knownToRome(s, defaultPower(s, list)!)).toBe(true);
    // the meeting told (engine/firstContact.ts sets fc_<id>): the full card, the map's name and borders
    s.flags.fc_parthia = s.year;
    const k = cardData(s, 'parthia');
    expect(k.known).toBe(true);
    expect(k.name).toBe('Parthia');
    expect(typeof k.attitude).toBe('number');
    expect(typeof k.might).toBe('number');
    expect(k.traders).toBeUndefined();
    expect(mapLayout(s, 'known', 'wars').capitals.find((x) => x.id === 'parthia')?.hearsay).toBe(false);
    expect(courtLines(s, 'parthia').some((r) => Array.isArray(r) && r[0] === 'Ruled by')).toBe(true);
  });
});

describe('R463 (R461 J1): the strip of the year ranks the wars of kings above the envoys heard', () => {
  it('weighs a line by its kind and words: a war or a city taken, then a court\'s turn, then the rest, then envoys', () => {
    const panium = FOREIGN_NEWS.find((n) => n.id === 'panium')!;
    const at = (text: string): LogEntry => ({ year: -200, month: 5, text, kind: 'world' } as LogEntry);
    expect(newsWeight(at(panium.text))).toBe(3);
    expect(newsWeight(at(FIRST_CONTACT.parthia.how!))).toBe(2);
    expect(newsWeight(at('War beyond the frontier: King Philip marched on the Rhodians, over the islands.'))).toBe(3);
    expect(newsWeight(at('Envoys of the Macedonians are heard by the Senate.'))).toBe(0);
    expect(newsWeight(at('This year Caesar heard envoys of the Parthians and the Armenians.'))).toBe(0);
    expect(newsWeight(at('King Antiochus the Great is dead.'))).toBe(2);
  });

  it('puts an older war of kings above a newer audience of envoys', () => {
    const s = game('social');
    const list = peoples(s).filter((d) => knownToRome(s, d.id));
    const [a, b] = [list[0], list[1]];
    const now = s.year * 12 + s.month;
    const at = (back: number, text: string, kind = 'world'): LogEntry => ({ year: Math.floor((now - back) / 12), month: (now - back) % 12 < 0 ? (now - back) % 12 + 12 : (now - back) % 12, text, kind } as LogEntry);
    s.log.push(at(6, `War beyond the frontier: ${a.people} marched on ${b.people}, over the border lands.`));
    s.log.push(at(2, `Envoys of ${b.people} are heard by the Senate.`));
    s.log.push(at(1, `Envoys of ${a.people} wait their turn at the public guest-house, and are heard by the Senate at last.`));
    const strip = yearNews(s, peoples(s), 6);
    const war = strip.findIndex((x) => x.l.text.startsWith('War beyond the frontier'));
    const envoys = strip.map((x, i) => (/^Envoys of/.test(x.l.text) ? i : -1)).filter((i) => i >= 0);
    expect(war).toBeGreaterThanOrEqual(0);
    expect(envoys.length).toBe(2);
    expect(envoys.every((i) => i > war)).toBe(true);
    // among equals the newest first
    expect(strip[envoys[0]].l.text).toContain(a.people);
  });
});
