// Round 507: the living map. A small travel model in the manner of ORBIS (engine/cursus.ts, data/cursus.ts): how long
// a letter takes between two places in a month, by road and by sea, the sea shut from 11 November to 10 March
// (Vegetius 4.39); the World tab's line for each guest-friend and each one the house knows abroad; the letter's way on
// the Your-life map; and the red roads of his journeys, with their stations.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { COURIER_KM, SEA_OPENS, SEA_SHUTS, cursusTown, dayOfYear, friendWhere, journeyLine, journeyRoads, km, letterFrom, letterLine, letterTime, routeWords, seaShut, seaShutIn, townName, type Letter } from '../src/engine/cursus';
import { CURSUS_EDGES, CURSUS_NODES } from '../src/data/cursus';
import { CAPITALS } from '../src/data/mapRegions';
import { POWER_DEFS, seatIn } from '../src/data/powers';
import { EMPORIA } from '../src/data/emporia';
import { knowExterus } from '../src/engine/exteri';
import { mapLayout, overlaps, type Box } from '../src/ui/map';
import { letterWords } from '../src/ui/mapCursus';
import type { GameState } from '../src/engine/types';

const JAN = 0, FEB = 1, JUN = 5, JUL = 6, SEP = 8, DEC = 11;
const go = (a: Parameters<typeof letterTime>[0], b: Parameters<typeof letterTime>[1], month: number, year = 100): Letter => {
  const l = letterTime(a, b, month, { year });
  if (!l) throw new Error(`no way from ${JSON.stringify(a)} to ${JSON.stringify(b)}`);
  return l;
};
function fresh(year = 100, seed = 507): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'catiline' } as never);
  s.year = year; s.month = JUN; s.pending = [];
  s.exteri = {};
  for (const f of Object.values(s.foreign ?? {})) delete f.friend;
  s.player.command = undefined; s.player.staffPost = undefined; s.player.inRome = true;
  s.player.journeys = [];
  return s;
}

describe('R507: the network (data/cursus.ts)', () => {
  it('every road and lane joins towns that exist, and every town can be reached from Rome in summer', () => {
    const ids = new Set(CURSUS_NODES.map((n) => n.id));
    expect(ids.size).toBe(CURSUS_NODES.length);
    for (const e of CURSUS_EDGES) { expect(ids.has(e.a), e.a).toBe(true); expect(ids.has(e.b), e.b).toBe(true); }
    for (const n of CURSUS_NODES) expect(letterTime('Rome', [n.lon, n.lat], JUN, { year: 100 }), n.id).toBeDefined();
  });
  it('a town that is a seal on the map stands on the same point, so a road ends on its mark', () => {
    for (const [, [name, lon, lat]] of Object.entries(CAPITALS)) {
      if (name === 'Londinium') continue; // the map's seal for Britannia stands in the Channel (data/mapRegions.ts)
      const n = cursusTown(name);
      expect(n, name).toBeDefined();
      expect(km([n!.lon, n!.lat], [lon, lat]), name).toBeLessThan(1);
    }
    for (const e of EMPORIA) { const n = cursusTown(e.name); if (n) expect(km([n.lon, n.lat], [e.lon, e.lat]), e.name).toBeLessThan(1); }
  });
  it('islands are reached only by sea: no road leaves Rhodes, Crete, Cyprus, Sardinia or the islands of exile for the mainland', () => {
    const isle = new Set(CURSUS_NODES.filter((n) => n.isle).map((n) => n.id));
    for (const e of CURSUS_EDGES) if (e.mode === 'road' || e.mode === 'ferry') expect(isle.has(e.a) === isle.has(e.b), `${e.a}-${e.b}`).toBe(true);
  });
});

describe('R507: calibration against attested times (engine/cursus.ts)', () => {
  it('Britain to Rome in September: 26 to 32 days in Cicero\'s letters (To Quintus 3.1.13 and 3.1.25; To Atticus 4.18.5)', () => {
    // from the Kentish shore, 54 BC, as Caesar's and Quintus' letters came; Quintus' couriers once took 20 days (3.1.17)
    const l = go([1.33, 51.29], 'Rome', SEP, -54);
    expect(l.days).toBeGreaterThanOrEqual(20);
    expect(l.days).toBeLessThanOrEqual(34);
    expect(l.by).toBe('both');
  });
  it('Rome to Londinium in July: ORBIS\'s fastest summer journey takes 27 days', () => {
    const l = go('Rome', 'Londinium', JUL);
    expect(l.days).toBeGreaterThanOrEqual(22);
    expect(l.days).toBeLessThanOrEqual(32);
  });
  it('Puteoli to Alexandria in summer: slower than Pliny\'s record nine days, and the strait slower than six (Natural History 19.3–4)', () => {
    const p = go('Puteoli', 'Alexandria', JUN), m = go('Messana', 'Alexandria', JUN), r = go('Rome', 'Alexandria', JUN);
    expect(p.days).toBeGreaterThan(9);
    expect(p.days).toBeLessThanOrEqual(16);
    expect(m.days).toBeGreaterThan(6);
    expect(r.days).toBeLessThanOrEqual(20);
    expect(r.by).toBe('sea');
    expect(r.ship).toBe('Ostia');
  });
  it('Pliny\'s other records into Ostia are faster than the model: Gades 7 days, Narbonensis 3, Africa 2 (19.3–4; Cato\'s fig, 15.74–75)', () => {
    expect(go('Gades', 'Ostia', JUN).days).toBeGreaterThan(7);
    expect(go('Narbo', 'Ostia', JUN).days).toBeGreaterThan(3);
    expect(go('Carthage', 'Ostia', JUN).days).toBeGreaterThan(2);
    expect(go('Gades', 'Ostia', JUN).days).toBeLessThanOrEqual(21);
  });
  it('against the summer wind the voyage home from Egypt is slower than the voyage out (Acts 27.4–8; Casson 1951)', () => {
    expect(go('Alexandria', 'Rome', JUN).days).toBeGreaterThan(go('Rome', 'Alexandria', JUN).days * 1.4);
  });
  it('Rome to Alexandria in January, the sea shut: by land, near the 64 days in which Pertinax\'s accession reached Alexandria (BGU II 646)', () => {
    // proclaimed at Rome on 1 January 193, celebrated by the prefect's edict at Alexandria on 6 March: the model's road
    // by Aquileia, Byzantium, Antioch and Gaza is a few days slower than that bound
    const l = go('Rome', 'Alexandria', JAN, 193);
    expect(l.days).toBeGreaterThanOrEqual(55);
    expect(l.days).toBeLessThanOrEqual(75);
    expect(l.by).toBe('land');
    expect(l.waits).toBeUndefined();
  });
  it('Pliny\'s road to India, about 94 days from Alexandria to Muziris in the sailing season (Natural History 6.101–106)', () => {
    const l = go('Alexandria', 'Muziris', JUN);
    expect(l.days).toBeGreaterThanOrEqual(88);
    expect(l.days).toBeLessThanOrEqual(100);
    expect(l.legs.some((g) => g.mode === 'monsoon')).toBe(true);
    expect(l.legs.some((g) => g.mode === 'river')).toBe(true);
  });
  it('Bithynia to Rome takes weeks, as the letters of Pliny and Trajan imply (no dated receipt survives)', () => {
    const l = go('Nicomedia', 'Rome', JUN, 111);
    expect(l.days).toBeGreaterThanOrEqual(14);
    expect(l.days).toBeLessThanOrEqual(42);
  });
});

describe('R507: the winter closure (Vegetius 4.39)', () => {
  it('the sea is shut from 11 November to 10 March, and the month\'s letter leaves on its first day', () => {
    expect(dayOfYear(10, 11)).toBe(SEA_SHUTS);
    expect(dayOfYear(2, 10)).toBe(SEA_OPENS);
    expect(seaShut(dayOfYear(10, 10))).toBe(false);
    expect(seaShut(dayOfYear(10, 11))).toBe(true);
    expect(seaShut(dayOfYear(2, 9))).toBe(true);
    expect(seaShut(dayOfYear(2, 10))).toBe(false);
    expect([...Array(12).keys()].filter(seaShutIn)).toEqual([0, 1, 2, 11]);
  });
  it('Africa, Crete, Cyprus, Sardinia and Britain wait for spring; the letter says how long', () => {
    for (const to of ['Carthage', 'Cnossus', 'Paphos', 'Caralis', 'Londinium', 'Rhodes']) {
      const w = go('Rome', to, JAN), s = go('Rome', to, JUN);
      expect(w.waits, to).toBeGreaterThan(0);
      expect(w.waitFor, to).toBe('spring');
      expect(w.days, to).toBeGreaterThan(s.days + 10);
    }
    // a December letter for Carthage waits through the whole winter
    expect(go('Rome', 'Carthage', DEC).waits).toBeGreaterThan(80);
  });
  it('where a road runs, the letter goes by land: Antioch, Byzantium, Athens and Syracuse in January', () => {
    for (const to of ['Antiochia', 'Byzantium', 'Athens', 'Syracuse']) {
      const w = go('Rome', to, JAN);
      expect(w.by, to).toBe('land');
      expect(w.waits, to).toBeUndefined();
      expect(w.legs.every((g) => g.mode !== 'sea'), to).toBe(true);
    }
    // the straits are crossed all year
    expect(go('Rome', 'Syracuse', JAN).legs.some((g) => g.mode === 'ferry')).toBe(true);
    const ant = go('Rome', 'Antiochia', JAN);
    expect(ant.days).toBeGreaterThanOrEqual(42);
    expect(ant.days).toBeLessThanOrEqual(62);
    expect(go('Rome', 'Antiochia', JUN).days).toBeLessThan(ant.days / 2);
  });
  it('a ship already at sea finishes its voyage, and a letter late in winter waits for the first ships rather than walk', () => {
    // 1 February: the sea opens on 10 March, and a ship then is quicker than the roads to Egypt
    const feb = go('Rome', 'Alexandria', FEB, 193);
    expect(feb.days).toBeLessThan(go('Rome', 'Alexandria', JAN, 193).days);
    expect(feb.legs.some((g) => g.mode === 'sea')).toBe(true);
    // a letter that boards on 1 November sails, though the sea shuts while it is out
    expect(go('Rome', 'Alexandria', 10).waits).toBeUndefined();
  });
  it('the monsoon sails at midsummer: a letter for India in winter waits for it', () => {
    const w = go('Rome', 'Modura', JAN);
    expect(w.waitFor).toBe('monsoon');
    expect(w.days).toBeGreaterThan(go('Rome', 'Modura', 4).days);
  });
});

describe('R507: the way a letter goes (route continuity)', () => {
  const cases: [string, string | [number, number], string | [number, number], number][] = [
    ['Britain', 'Londinium', 'Rome', SEP], ['Egypt in winter', 'Rome', 'Alexandria', JAN], ['India', 'Rome', 'Modura', JUN],
    ['off the network', 'Rome', [11.5, 49.6], JUN], ['Caledonia', [-4.2, 56.9], 'Antiochia', JUL], ['an island', 'Athens', 'Gyarus', JUN],
  ];
  for (const [name, a, b, m] of cases) it(`${name}: starts at the first place, ends at the last, each stretch where the last ended`, () => {
    const l = go(a, b, m);
    const A = typeof a === 'string' ? cursusTown(a)! : { lon: a[0], lat: a[1] }, B = typeof b === 'string' ? cursusTown(b)! : { lon: b[0], lat: b[1] };
    expect(km(l.route[0], [A.lon, A.lat])).toBeLessThan(1);
    expect(km(l.route[l.route.length - 1], [B.lon, B.lat])).toBeLessThan(1);
    for (let i = 1; i < l.legs.length; i++) expect(km(l.legs[i].pts[0], l.legs[i - 1].pts[l.legs[i - 1].pts.length - 1])).toBeLessThan(0.001);
    expect(l.route.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))).toBe(true);
    // the days are the legs' days and waits, rounded
    const total = l.legs.reduce((t, g) => t + g.days + (g.wait ?? 0), 0);
    expect(Math.abs(l.days - total)).toBeLessThanOrEqual(1);
  });
  it('a province is reached at its seat by the seat\'s name, so Britannia is Londinium across the Channel', () => {
    const l = go('Rome', 'britannia', JAN);
    expect(l.waits).toBeGreaterThan(0);
    expect(l.legs.some((g) => g.mode === 'sea' && g.to === 'Rutupiae')).toBe(true);
  });
  it('the ports are named as in their year', () => {
    expect(townName('puteoli', -200)).toBe('Dicaearchia');
    expect(townName('puteoli', -100)).toBe('Puteoli');
    expect(townName('byzantium', 300)).toBe('Byzantium');
    expect(townName('byzantium', 340)).toBe('Constantinopolis');
    expect(go('Londinium', 'Rome', SEP, -54).ship).toBe('the Cantian shore');
    expect(go('Londinium', 'Rome', SEP, 60).ship).toBe('Rutupiae');
    // Carthage lies in ruins from 146 to 44 BC: Utica serves
    expect(cursusTown('Carthage', -100)).toBeUndefined();
    expect(go('Rome', [10.32, 36.85], JUN, -100).legs.every((g) => g.from !== 'Carthage' && g.to !== 'Carthage')).toBe(true);
  });
  it('the same letter takes the same days every time (pure)', () => {
    expect(go('Rome', 'Antiochia', 3, 50)).toEqual(go('Rome', 'Antiochia', 3, 50));
  });
});

describe('R507: the words (engine/cursus.ts routeWords, letterLine, journeyLine)', () => {
  it('routeWords tells the way without the short road to the port', () => {
    expect(routeWords(go('Rome', 'Alexandria', JUN))).toBe('by sea from Ostia');
    expect(routeWords(go('Rome', 'Antiochia', JAN))).toBe('by the roads');
    expect(routeWords(go('Rome', 'Gergovia', JUN))).toBe('by sea from Ostia to Massilia, then by road');
    // a way that changes between ship and road more than twice: from the port it sails from (the short road to the
    // port left out), or, setting out by road, where it takes ship
    expect(routeWords(go('Rome', 'Modura', JUN))).toBe('by sea and road from Ostia, and with the monsoon from Berenice');
    const petra = go('Ephesus', 'Petra', JUN, -104);
    expect(petra.legs[0].mode).toBe('sea');
    expect(routeWords(petra)).toBe('by sea and road from Ephesus');
    const gaza = go('Petra', 'Massilia', JUN, -104);
    expect(gaza.legs[0].mode).toBe('road');
    expect(routeWords(gaza)).toBe('by road and sea, taking ship at Gaza');
    expect(routeWords(go('Tyana', 'Massilia', JUN, -104))).toBe('by road to Tarsus, then by sea');
  });
  it('letterLine gives this month\'s days and the other season\'s, with every number', () => {
    const s = fresh(100);
    s.month = JUN;
    const ant = friendWhere('seleucids', 'Heliodorus', -180)!;
    const t = letterLine(s, { at: [36.16, 36.2], name: 'Antiochia', label: 'Antiochia' });
    const now = go('Rome', 'Antiochia', JUN), win = go('Rome', 'Antiochia', JAN);
    expect(t).toBe(`A letter reaches him at Antiochia in about ${now.days} days now; in winter, with the sea closed, about ${win.days} by the roads.`);
    expect(ant.label).toBe('Antioch');
    // in winter, the letter waits for spring, and the summer days are given
    s.month = JAN;
    const car = letterLine(s, { at: [10.32, 36.85], name: 'Carthage', label: 'Carthage' }, true);
    expect(car).toMatch(/^A letter for Carthage waits about \d+ days for the sea to open and reaches her in about \d+ days; in summer about \d+\.$/);
    // by the roads alone, the same summer and winter
    s.month = JUN;
    expect(letterLine(s, { at: [19.61, 44.97], name: 'Sirmium', label: 'Sirmium' })).toBe(`A letter reaches him at Sirmium in about ${go('Rome', 'Sirmium', JUN).days} days by the roads, summer or winter.`);
    // partly by sea in summer, by the roads in winter
    expect(letterLine(s, { at: [4.04, 46.92], name: 'Bibracte', label: 'Bibracte' })).toMatch(/^A letter reaches him at Bibracte in about \d+ days now; in winter, with the sea closed, about \d+ by the roads\.$/);
    // by sea in summer; in winter it waits on the shore, and the line gives the whole and the waiting in it (lead's
    // wording: before, "it waits about 32 days for the sea to open, about 71 in all")
    const cn = go('Rome', 'Cnossus', JAN);
    expect(cn.waits).toBeGreaterThan(0);
    expect(letterLine(s, { at: [25.16, 35.3], name: 'Cnossus', label: 'Cnossus' })).toBe(`A letter reaches him at Cnossus in about ${go('Rome', 'Cnossus', JUN).days} days now; in winter about ${cn.days} in all, ${cn.waits} of them waiting for the sea to open.`);
  });
  it('the letter starts where the head of the house is: abroad, from his province', () => {
    const s = fresh(100);
    expect(letterFrom(s).key).toBe('rome');
    s.player.inRome = false;
    s.player.command = { province: 'syria', legions: 2, loyalty: 60, untilYear: 102, extorted: 0 } as never;
    const f = letterFrom(s);
    expect(f.name).toBe('Antiochia');
    expect(letterLine(s, { at: [29.92, 31.2], name: 'Alexandria', label: 'Alexandria' })).toMatch(/^A letter from Syria (reaches him at Alexandria|for Alexandria)/);
  });
  it('friendWhere finds the Achaean towns the map has no seal for, and else the court\'s seat', () => {
    expect(friendWhere('achaeans', 'Lycortas', -190)).toBeDefined();
    const seat = seatIn(POWER_DEFS.numidia, -100);
    expect(friendWhere('numidia', 'Gauda', -100)!.at).toEqual([seat.lon, seat.lat]);
    expect(cursusTown('Sicyon')).toBeDefined();
    expect(cursusTown('Megalopolis')).toBeDefined();
  });
  it('a road\'s hover names the place, the years, the days and the way', () => {
    const s = fresh(-60);
    s.player.journeys = [{ y: -70, m: JUN, place: 'syria', what: 'command', by: s.playerId }, { y: -66, m: JAN, place: 'syria', what: 'command', by: s.playerId }];
    const [r] = journeyRoads(s);
    expect(r.trips).toHaveLength(2);
    expect(journeyLine(r)).toBe(`To Syria, 70 BC and 66 BC: about ${r.letter.days} days, by sea from Ostia.`);
    expect(letterWords(r.letter)).toBe(`a letter reaches him in about ${r.letter.days} days, by sea from Ostia`);
  });
});

describe('R507: his journeys (engine/cursus.ts journeyRoads)', () => {
  it('each journey runs from Rome, or straight on from the one before within a year, or from where he was taken captive', () => {
    const s = fresh(-60);
    const me = s.playerId;
    s.player.journeys = [
      { y: -80, m: 3, place: 'sicilia', what: 'staff', by: me },
      { y: -80, m: 9, place: 'africa', what: 'command', by: me }, // straight on from Sicily
      { y: -75, m: 4, place: 'asia', what: 'embassy', by: me }, // home first
      { y: -74, m: 2, place: 'Pharmacussa', what: 'captive', by: me }, // taken at sea on the way home
      { y: -70, m: 5, place: 'italia', what: 'command', by: me }, // Rome itself: no road
      { y: -69, m: 5, place: 'gallia_transalpina', what: 'command', by: 'father' }, // not his
    ];
    const roads = journeyRoads(s);
    expect(roads.map((r) => r.key)).toEqual(['rome>prov:sicilia', 'prov:sicilia>prov:africa', 'rome>prov:asia', 'prov:asia>town:Pharmacussa']);
    for (const r of roads) {
      expect(km(r.letter.route[0], [r.from.lon, r.from.lat])).toBeLessThan(61);
      expect(r.letter.days).toBeGreaterThan(0);
    }
  });
});

describe('R507: the Your-life map (ui/map.tsx, ui/mapCursus.tsx)', () => {
  function lived(): GameState {
    const s = fresh(-60);
    const me = s.playerId;
    s.people[me].birthYear = -106;
    s.player.journeys = [
      { y: -80, m: 3, place: 'sicilia', what: 'staff', by: me }, { y: -75, m: 4, place: 'asia', what: 'embassy', by: me },
      { y: -70, m: 5, place: 'syria', what: 'command', by: me }, { y: -65, m: 6, place: 'hispania_ulterior', what: 'command', by: me },
      { y: -62, m: 6, place: 'Alexandria', what: 'season', by: me },
    ];
    s.foreign!.numidia = { ...(s.foreign!.numidia ?? {}), friend: 'Gauda' } as never;
    knowExterus(s, 'cappadocia', 'Sosipater', 'friend', { note: 'met at court' });
    return s;
  }
  it('draws each road from where he set out, red, with a station near its ends clear of every mark and name', () => {
    const s = lived();
    const L = mapLayout(s, 'known', 'life');
    expect(L.journeys.roads.map((r) => r.key)).toEqual(['rome>prov:sicilia', 'rome>prov:asia', 'rome>prov:syria', 'rome>prov:hispania_ulterior', 'rome>town:Alexandria']);
    for (const r of L.journeys.roads) {
      expect(r.all.startsWith('M')).toBe(true);
      expect(r.land || r.sea).toBeTruthy();
      // the road ends on the seal of its place
      const m = L.lifeMarks.find((x) => x.key === r.road.to.key)!;
      const end = r.pts[r.pts.length - 1];
      expect(Math.hypot(end[0] - m.x, end[1] - m.y)).toBeLessThan(0.01);
    }
    expect(L.journeys.towers.length).toBeGreaterThan(0);
    expect(new Set(L.journeys.towers.map((t) => t.key)).size).toBe(L.journeys.towers.length); // one station a place
    const names: Box[] = [];
    for (const m of L.lifeMarks) names.push([m.x - 4.5 * m.k, m.y - 4 * m.k, m.x + 4.5 * m.k, m.y + 4 * m.k]);
    for (const f of L.friends) names.push(f.house);
    for (const a of L.acquaintances) names.push(a.mark);
    for (const t of L.journeys.towers) {
      const b: Box = [t.x - 3.9 * t.k, t.y - 7.3 * t.k, t.x + 3.9 * t.k, t.y + 0.3 * t.k];
      for (const n of names) expect(overlaps(b, n), `${t.key}`).toBe(false);
    }
  });
  it('hides the roads first travelled after the year the slider shows', () => {
    const s = lived();
    const L = mapLayout(s, 'known', 'life', undefined, -72);
    expect(L.journeys.roads.map((r) => r.key)).toEqual(['rome>prov:sicilia', 'rome>prov:asia']);
  });
  it('a hovered guest-friend or bust draws the letter\'s way from the pin to his mark, with its days at the middle', () => {
    const s = lived();
    const f = mapLayout(s, 'known', 'life', undefined, undefined, '&numidia');
    expect(f.letter).toBeDefined();
    const fr = f.friends.find((x) => x.id === 'numidia')!;
    expect(f.letter!.d.startsWith(`M${f.px.toFixed(1)} ${f.py.toFixed(1)}`)).toBe(true);
    expect(f.letter!.d.endsWith(`${fr.x.toFixed(1)} ${(fr.y - 4 * fr.k).toFixed(1)}`)).toBe(true);
    expect(f.letter!.label.text).toBe(`${f.letter!.letter.days} days`);
    const a = mapLayout(s, 'known', 'life', undefined, undefined, '*' + f.acquaintances[0].key);
    expect(a.letter?.label.text).toMatch(/^\d+ days?$/);
    // nothing outside the Your-life view, and nothing for a key that is no mark
    expect(mapLayout(s, 'known', 'wars', undefined, undefined, '&numidia').letter).toBeUndefined();
    expect(mapLayout(s, 'known', 'life', undefined, undefined, '&nobody').letter).toBeUndefined();
  });
  it('every frame lays out with the roads and a letter, and the days are a whole number', () => {
    const s = lived();
    for (const frame of ['mediterranean', 'known', 'east'] as const) {
      const L = mapLayout(s, frame, 'life', undefined, undefined, '&numidia');
      expect(L.journeys.roads.length).toBeGreaterThan(0);
      if (L.letter) expect(Number.isInteger(L.letter.letter.days)).toBe(true);
    }
  });
  it('a letter is about as fast as the courier\'s 67 km a day by land', () => {
    expect(COURIER_KM).toBe(67);
    const l = go('Rome', 'Ariminum', JAN);
    expect(l.days).toBe(Math.round(km([12.5, 41.9], [12.57, 44.06]) * 1.3 / COURIER_KM));
  });
});
