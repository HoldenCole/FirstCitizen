// The map of a life (R463): where the head of the house went and when, kept as he goes (s.player.journeys: a command
// or a place on a governor's staff begun, a post abroad, the ranks, an exile, a course abroad, an embassy) and read
// with what the house already keeps of him (the provinces he governed and the battles he fought there, the courts that
// took him in exile, the people his house knows abroad) for the World map's "Your life" view.
// A Roman told a life as a list of places: Scipio Barbatus' epitaph names the towns he took in Samnium and Lucania
// (CIL I² 7); Pompey's dedication of 61 BC and the placards of his third triumph listed the lands and peoples he had
// conquered, from the Maeotis to the Red Sea (Diodorus 40.4; Pliny, Natural History 7.97–98); Augustus closed his own
// account with the provinces, kingdoms and embassies of the world, from the Ocean to India, a map in words (Res Gestae
// 26–33); and Agrippa's map of the world was painted on the Porticus Vipsania for the people of Rome to read (Pliny,
// Natural History 3.17).
// Pure: no dice, no log and no events, so engine/exsiliumState.ts, engine/education.ts, engine/military.ts and the
// rest can call noteJourney; the reader uses only what the save keeps.
import type { Exterus, GameState, Journey } from './types';
import { PROVINCES, ROME_LONLAT, provinceNameIn } from '../data/world';
import { capitalIn } from '../data/mapRegions';
import { POWER_DEFS, atSeat, powerExists, seatIn, type PowerDef } from '../data/powers';
import { COURSES } from '../data/schools';
import { EMPORIA } from '../data/emporia';
import { hostTown } from './hospites';
import { GONE_WORDS, bareName, deathWords, fateYears, friendRecord } from './exteri';
import { houseRefuges } from './abroadState';
import { EXILE_SEATS, SEAT_BY_ID } from './exsiliumState';
import { addYears, shortName, yearLabel, yearsBetween } from './util';
import { studyingAt } from './place';
import { ownTown } from './origoState';

/** The journeys kept: a long life's worth, and the oldest of a dead head's go first. */
export const JOURNEYS_KEPT = 60;

/** Note a going-out of the head of the house (pure: no dice, no log). The same place and errand within a year is one
 *  journey, so a second call from another path does not double it. Returns whether it was new. */
export function noteJourney(s: GameState, place: string, what: Journey['what'], note?: string): boolean {
  if (!place) return false;
  const list = (s.player.journeys ??= []);
  const at = s.year * 12 + s.month;
  if (list.some((j) => j.place === place && j.what === what && (j.by ?? s.playerId) === s.playerId && Math.abs(at - (j.y * 12 + j.m)) < 12)) return false;
  list.push({ y: s.year, m: s.month, place, what, ...(note ? { note } : {}), by: s.playerId });
  while (list.length > JOURNEYS_KEPT) {
    const i = list.findIndex((j) => (j.by ?? s.playerId) !== s.playerId);
    list.splice(i >= 0 ? i : 0, 1);
  }
  return true;
}

/** The year this man became head of the house: the last "death of …" in the chronicle (engine/family.ts playerDies
 *  writes one for each head), as engine/historicus.ts headSince reads it; -Infinity for the first head. */
export function headSinceOf(s: GameState): number {
  const hh = s.player.houseHistory ?? [];
  for (let i = hh.length - 1; i >= 0; i--) {
    const m = /^(?:(\d+) BC|AD (\d+)): (?:death of |.+ handed the house to )/.exec(hh[i]); // …or the day on which the old man gave it up (R710)
    if (m) return m[1] ? -Number(m[1]) : Number(m[2]);
  }
  return -Infinity;
}

/** Towns a journey can name that are no court's seat: the guest-friends' own towns (engine/hospites.ts: Bibracte on
 *  Mont Beuvray, Agedincum, Cabalaca, Phasis, Pessinus), the places of exile (engine/exsiliumState.ts) and the schools
 *  abroad (data/schools.ts: Athens, Rhodes); placeAt also knows the trading cities of data/emporia.ts. [lon, lat] */
const TOWNS: Record<string, [number, number]> = {
  Bibracte: [4.04, 46.92], Agedincum: [3.28, 48.2], Cabalaca: [47.85, 40.98], Phasis: [41.67, 42.15], Pessinus: [31.58, 39.33],
  Massilia: [5.37, 43.3], Rhodes: [28.22, 36.44], Smyrna: [27.14, 38.42], Athens: [23.73, 37.98], Mytilene: [26.55, 39.1],
  Thessalonica: [22.94, 40.64], Cythnus: [24.43, 37.4], Seriphos: [24.47, 37.15], Gyarus: [24.72, 37.61], Amorgos: [25.9, 36.83],
  Pandateria: [13.43, 40.79], Pontia: [12.96, 40.89], Planasia: [10.1, 42.59],
  // the places of a season abroad (engine/abroad.ts PLACES)
  Alexandria: [29.92, 31.2], Delphi: [22.5, 38.48], Ilium: [26.24, 39.96],
  // royal weddings held away from the king's seat (engine/nuptiaeRegum.ts): Raphia (Livy 35.13.4), Ptolemais (1 Maccabees 10.57)
  Raphia: [34.25, 31.29], Ptolemais: [35.08, 32.92],
  // Hannibal's camp in Apulia, where the men taken at Cannae were held (Livy 22.58), and Aegium, the Achaean League's
  // meeting place, for the Roman captives sold into Achaea (Livy 34.50.3–7) (engine/captivitas.ts, R480)
  Cannae: [16.13, 41.3], Aegium: [22.08, 38.25],
  // where pirates and raiders held the men they took at sea (engine/praedones.ts, R488): Caesar's Pharmacussa off
  // Miletus, the Cilicians' Coracesium, Cydonia on Crete, and Chalcedon on the straits, taken by the Goths in AD 258
  Pharmacussa: [27.09, 37.28], Coracesium: [31.99, 36.54], Cydonia: [24.02, 35.51], Chalcedon: [29.03, 40.99],
  // ...and the other raiders' holds (R502): Teuta's Rhizon on its gulf (Polybius 2.11.16), the Ingauni's Albingaunum
  // (Livy 40.28), the Balearic Isles, Sextus Pompeius' Messana (Appian, Civil Wars 5.84) and Gesoriacum on the Ocean
  // strait, where the fleet that hunted the Saxons lay (Eutropius 9.21)
  Rhizon: [18.7, 42.51], Albingaunum: [8.22, 44.05], 'the Balearic Isles': [2.95, 39.62], Messana: [15.55, 38.19], Gesoriacum: [1.61, 50.73],
  // —— R493: the far end of a merchant's road (engine/mercator.ts) ——
  // the amber beaches of the Aestii on the northern sea, where the amber road from Carnuntum ends (Tacitus, Germania 45);
  // the road's other ends are trading cities of data/emporia.ts (Berenice, Palmyra, Panticapaeum) or Bibracte above
  'the shore of the Aestii': [20.1, 54.9],
};
/** A trading city where a house keeps a freedman as its man (data/emporia.ts, R477): an exile can go to him there. */
const emporium = (name: string): [number, number] | undefined => {
  const e = EMPORIA.find((x) => x.name === name);
  return e ? [e.lon, e.lat] : undefined;
};
export const townAt = (name: string): [number, number] | undefined => TOWNS[name] ?? emporium(name);

/** A place as the map marks it in a year: a province at its seat, a court at its seat, or a named town. */
export interface PlaceAt { key: string; name: string; lon: number; lat: number; prov?: string; power?: string }
/** Where a journey's place lies in a year: a province id (at its seat), a power id (at its seat that year), a town of
 *  TOWNS, a court's seat by its name, or a trading city of data/emporia.ts; undefined for a place the map cannot mark. */
export function placeAt(place: string, year: number): PlaceAt | undefined {
  const p = PROVINCES[place];
  if (p) {
    const c = capitalIn(place, year);
    return { key: `prov:${place}`, name: provinceNameIn(place, year), lon: c ? c[1] : p.lon, lat: c ? c[2] : p.lat, prov: place };
  }
  const d = POWER_DEFS[place];
  if (d) { const at = seatIn(d, year); return { key: `town:${at.name}`, name: at.name, lon: at.lon, lat: at.lat, power: d.id }; }
  const t = TOWNS[place];
  if (t) return { key: `town:${place}`, name: place, lon: t[0], lat: t[1] };
  for (const def of Object.values(POWER_DEFS)) {
    const seats = def.seats?.length ? def.seats.map((x) => ({ name: x[1], lon: x[2], lat: x[3] })) : [def.capital];
    const hit = seats.find((x) => x.name === place);
    if (hit) return { key: `town:${hit.name}`, name: hit.name, lon: hit.lon, lat: hit.lat, power: def.id };
  }
  // last, so that a city that is also a court's seat (Antioch, Petra, Cirta) keeps its court
  const e = emporium(place);
  if (e) return { key: `town:${place}`, name: place, lon: e[0], lat: e[1] };
  return undefined;
}

export type LifeKind = 'born' | 'governed' | 'served' | 'fought' | 'envoy' | 'comes' | 'studied' | 'visited' | 'refuge' | 'exile' | 'captive';
/** One thing he did at a place: from its year, to its last where the record keeps it (`now` while it goes on). */
export interface LifeSpan { kind: LifeKind; from: number; to?: number; now?: boolean; text: string }
export interface LifePlace extends PlaceAt { first: number; spans: LifeSpan[] }
/** Someone his house knows abroad, at the town where he lives (engine/hospites.ts hostTown), and since when. R510: and
 *  what became of him, each from its year, as his records tell it (engine/exteri.ts fateYears), so the map draws him as
 *  he was in the year its slider shows (friendAt): `dead`, with the year he died where the house knows it (`year`) and
 *  the first year he is read as dead (`from`); `gone` for good, from that year, his whereabouts unknown; under your
 *  `roof` in Rome from that year (`camp`: in the tent-party with the head of the house, not in Rome). `rec` is his
 *  record, for the lines the map writes. */
export interface LifeFriend {
  name: string; power: string; town: string; lon: number; lat: number; since: number; guest: boolean;
  dead?: { year?: number; from: number }; gone?: { from: number }; roof?: { from: number; camp?: true };
  rec: Exterus;
}
export interface Life { who: string; from: number; to: number; places: LifePlace[]; friends: LifeFriend[] }

const KIND_OF: Record<Journey['what'], LifeKind> = { command: 'governed', staff: 'served', post: 'served', ranks: 'served', exile: 'exile', study: 'studied', embassy: 'envoy', captive: 'captive', comes: 'comes', season: 'visited' };
/** The weightier kinds first, for a mark that stands for several (its colour, the order of its lines). */
export const LIFE_ORDER: LifeKind[] = ['captive', 'exile', 'refuge', 'envoy', 'comes', 'governed', 'fought', 'served', 'studied', 'visited', 'born'];
const lower1 = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);
const island = (town: string): boolean => !!EXILE_SEATS.find((x) => x.name === town)?.island;

/** What a journey was, told after the place's name: "went out as proconsul", "studied at the Stoa". */
function journeyText(j: Journey, at: PlaceAt): string {
  switch (j.what) {
    case 'command': return j.note ? `went out as ${j.note}` : 'went out to govern it';
    case 'staff': return `served on the governor's staff${j.note ? ` as ${j.note}` : ''}`;
    case 'post': return j.note ? `held the post of ${j.note}` : 'held a post of Caesar\'s';
    case 'ranks': return 'served in the ranks';
    case 'exile': return island(at.name) ? 'was relegated to the island' : 'lived in exile';
    case 'study': return j.note ? `studied ${/^The Masters/.test(j.note) ? 'with' : 'at'} ${lower1(j.note)}` : 'studied';
    case 'embassy': return `went as envoy${j.note ? ` to ${j.note}` : ''}`;
    case 'captive': return `was held prisoner${j.note ? ` in ${j.note}` : ''}`;
    // in Caesar's company on a dated journey (engine/comitatus.ts): the note says what he did there
    case 'comes': return j.note ?? 'rode in Caesar\'s company';
    // a season abroad of his own choosing (engine/abroad.ts abroad_season, R465)
    case 'season': return `spent a season ${j.note ? `at ${j.note}` : 'abroad'}`;
  }
}

/** The year a chronicle line was written ("61 BC: …", "AD 14: …"), or undefined. */
function lineYear(t: string): number | undefined {
  const m = /^(?:(\d+) BC|AD (\d+)):/.exec(t);
  return m ? (m[1] ? -Number(m[1]) : Number(m[2])) : undefined;
}
/** A power named in a line of its year: the longest of the names and peoples it holds, among the powers that stand that
 *  year. Two powers may share a name: Spain's Iberians and Iberia under the Caucasus (data/powersEast.ts caucasus, since
 *  Round 508) both stand from 218 to 19 BC, so where the names tie, the power whose ruler's title the line uses wins
 *  ("King Artoces of Iberia", "the chief Indibilis of the Iberians"). */
function powerIn(t: string, year?: number): PowerDef | undefined {
  let best: { d: PowerDef; n: number; titled: boolean } | undefined;
  for (const d of Object.values(POWER_DEFS)) {
    if (year !== undefined && !powerExists(d, year)) continue;
    const titled = new RegExp(`\\b${d.title}`, 'i').test(t);
    for (const k of [d.name.replace(/^the /, ''), d.people.replace(/^the /, '')]) {
      if (k.length <= 3 || !t.includes(k)) continue;
      if (!best || k.length > best.n || (k.length === best.n && titled && !best.titled)) best = { d, n: k.length, titled };
    }
  }
  return best?.d;
}

/** His life, as the map draws it: where he was born, every place he went with its years and what he did there, and
 *  everyone his house knows abroad at their towns. Places are in the order he first came to them. Pure. */
export function lifeOf(s: GameState): Life {
  const pc = s.people[s.playerId];
  const from = Math.min(pc?.birthYear ?? s.year, s.year);
  const since = headSinceOf(s);
  const mine = (y: number) => y >= since && y >= from;
  const places = new Map<string, LifePlace>();
  const put = (at: PlaceAt | undefined, sp: LifeSpan) => {
    if (!at) return;
    const p = places.get(at.key) ?? { ...at, first: sp.from, spans: [] };
    if (p.spans.some((q) => q.kind === sp.kind && q.from === sp.from && q.text === sp.text)) return;
    p.spans.push(sp);
    p.first = Math.min(p.first, sp.from);
    places.set(at.key, p);
  };
  const has = (key: string | undefined, kind: LifeKind, y?: number) => !!key && !!places.get(key)?.spans.some((q) => q.kind === kind && (y === undefined || q.from === y));
  const hh = (s.player.houseHistory ?? []).map((t) => ({ y: lineYear(t), t })).filter((x): x is { y: number; t: string } => x.y !== undefined && mine(x.y));
  /** the year of the first chronicle line from `y` on that tells his return */
  const backBy = (y: number, says: (t: string) => boolean) => hh.find((x) => x.y >= y && says(x.t))?.y;

  // where he was born: Rome for a Roman of the city; a provincial's own province, an ally's Italy, at the start
  const bg = s.sflags.background;
  const first = (s.player.generation ?? 1) <= 1;
  const ranks = (s.player.journeys ?? []).find((j) => j.what === 'ranks' && (j.by ?? s.playerId) === s.playerId);
  const home = first && bg === 'provincial' ? placeAt(ranks?.place ?? s.player.soldier?.province ?? '', from) : undefined;
  const town = first ? ownTown(s) : undefined;
  const born: PlaceAt = town ? { key: `town_${town.id}`, name: town.name, lon: town.lon, lat: town.lat } : home ?? (first && bg === 'socius' ? { key: 'italy', name: 'Italy', lon: 14.6, lat: 41.6 } : { key: 'rome', name: 'Rome', lon: ROME_LONLAT[0], lat: ROME_LONLAT[1] });
  put(born, { kind: 'born', from, text: town ? 'was born here' : first && bg === 'libertus' ? 'was a slave, and was freed in the city' : home ? 'was born in the province' : born.key === 'italy' ? 'was born among the Italian allies' : 'was born in the city' });

  // the journeys he made (an heir keeps his father's in the record, under the father's name)
  for (const j of s.player.journeys ?? []) {
    if ((j.by ?? s.playerId) !== s.playerId || j.y < from) continue;
    const at = placeAt(j.place, j.y);
    if (!at) continue;
    const kind = KIND_OF[j.what];
    const sp: LifeSpan = { kind, from: j.y, text: journeyText(j, at) };
    const nm = PROVINCES[j.place]?.name ?? at.name;
    // how long it lasted, where the chronicle or the state keeps it
    if (j.what === 'command') {
      const back = backBy(j.y, (t) => t.endsWith(`returned from governing ${nm}.`));
      if (s.player.command?.province === j.place && back === undefined) { sp.now = true; sp.to = s.year; } else sp.to = back;
    } else if (j.what === 'staff') {
      if ((s.player.staffPost ?? s.player.aide)?.province === j.place) { sp.now = true; sp.to = s.year; } else sp.to = backBy(j.y, (t) => t.includes('returned from service as') && (t.endsWith(` in ${at.name}.`) || t.endsWith(` in ${nm}.`)));
    } else if (j.what === 'post') {
      if (s.player.post?.province === j.place && !(s.player.journeys ?? []).some((k) => k !== j && k.what === 'post' && (k.by ?? s.playerId) === s.playerId && k.y * 12 + k.m > j.y * 12 + j.m)) { sp.now = true; sp.to = s.year; }
    } else if (j.what === 'ranks') {
      if (s.player.soldier?.province === j.place && !(s.player.journeys ?? []).some((k) => k !== j && k.what === 'ranks' && (k.by ?? s.playerId) === s.playerId && k.y * 12 + k.m > j.y * 12 + j.m)) { sp.now = true; sp.to = s.year; }
    } else if (j.what === 'exile') {
      if (pc?.exiled && !(s.player.journeys ?? []).some((k) => k !== j && k.what === 'exile' && (k.by ?? s.playerId) === s.playerId && k.y * 12 + k.m > j.y * 12 + j.m)) { sp.now = true; sp.to = s.year; }
    } else if (j.what === 'captive') {
      // a prisoner still (engine/captivitas.ts), or home by the chronicle's line of his return
      const latest = !(s.player.journeys ?? []).some((k) => k !== j && k.what === 'captive' && (k.by ?? s.playerId) === s.playerId && k.y * 12 + k.m > j.y * 12 + j.m);
      if (latest && s.sflags.capt && s.sflags.captId === s.playerId) { sp.now = true; sp.to = s.year; } else sp.to = backBy(j.y, (t) => t.includes(' captivity in '));
    } else if (j.what === 'study') {
      const c = Object.values(COURSES).find((x) => x.name === j.note);
      // studying there now only while the course's city holds him (engine/place.ts, R483)
      if (c && s.player.schooling?.course === c.id && studyingAt(s)) { sp.now = true; sp.to = s.year; } else if (c) sp.to = s.log.find((l) => l.year >= j.y && l.text === `You finish your studies: ${c.name} (${c.latin}).`)?.year;
    }
    if (sp.to !== undefined && sp.to < sp.from) delete sp.to;
    put(at, sp);
  }

  // what the save holds that no journey noted: the provinces he governed (the house's record, from his own years), the
  // command, staff post, post and ranks he holds now, the exile he lives in, the embassy he is on, the course he studies
  for (const [id, ps] of Object.entries(s.provinces ?? {})) {
    if (!PROVINCES[id]) continue;
    for (const y of ps.governed ?? []) {
      const at = placeAt(id, y);
      if (!mine(y) || has(at?.key, 'governed', y)) continue;
      const now = s.player.command?.province === id && y === Math.max(...ps.governed);
      put(at, { kind: 'governed', from: y, ...(now ? { now: true, to: s.year } : {}), text: 'governed it' });
    }
    // the battles he fought there in command
    for (const b of ps.battles ?? []) if (mine(b.year)) put(placeAt(id, b.year), { kind: 'fought', from: b.year, text: b.won ? `won a battle against ${b.enemy}` : `lost a battle to ${b.enemy}` });
  }
  const sp = s.player.staffPost ?? s.player.aide;
  if (sp && !has(placeAt(sp.province, s.year)?.key, 'served')) put(placeAt(sp.province, s.year), { kind: 'served', from: s.year, now: true, to: s.year, text: s.player.staffPost ? 'serves on the governor\'s staff' : 'is in the general\'s tent' });
  const sol = s.player.soldier;
  if (sol && !has(placeAt(sol.province, s.year)?.key, 'served')) put(placeAt(sol.province, s.year), { kind: 'served', from: Math.max(from, sol.enlistedYear), now: true, to: s.year, text: 'serves in the ranks' });
  const post = s.player.post;
  if (post?.province && !has(placeAt(post.province, s.year)?.key, 'served')) put(placeAt(post.province, s.year), { kind: 'served', from: Math.floor(post.since / 12), now: true, to: s.year, text: 'holds a post of Caesar\'s' });
  if (pc?.exiled && s.sflags.exsAt) {
    const town = s.sflags.exsAt.startsWith('town:') ? s.sflags.exsAt.slice(5) : SEAT_BY_ID[s.sflags.exsAt]?.name;
    const at = town ? placeAt(town, s.year) : undefined;
    const y0 = s.flags.exsExileAt !== undefined ? Math.floor(s.flags.exsExileAt / 12) : s.year;
    if (at && !has(at.key, 'exile')) put(at, { kind: 'exile', from: y0, now: true, to: s.year, text: island(at.name) ? 'is relegated to the island' : 'lives in exile' });
  }
  const mission = s.sflags.abroadMission;
  if (mission && POWER_DEFS[mission] && !has(placeAt(mission, s.year)?.key, 'envoy')) put(placeAt(mission, s.year), { kind: 'envoy', from: s.year, now: true, to: s.year, text: `is on an embassy to ${POWER_DEFS[mission].people}` });
  const sch = s.player.schooling ? COURSES[s.player.schooling.course] : undefined;
  if (sch?.abroad && studyingAt(s) && !has(placeAt(sch.abroad, s.year)?.key, 'studied')) put(placeAt(sch.abroad, s.year), { kind: 'studied', from: s.year, now: true, to: s.year, text: `studies ${/^The Masters/.test(sch.name) ? 'with' : 'at'} ${lower1(sch.name)}` });
  // the courts that took him in exile (engine/abroadState.ts houseRefuges: the house's record, from his own years)
  for (const r of houseRefuges(s)) {
    const d = POWER_DEFS[r.id];
    if (!d || !mine(r.from)) continue;
    const open = r.to === undefined && s.sflags.refugeCourt === r.id;
    put(placeAt(r.id, r.from), { kind: 'refuge', from: r.from, ...(r.to !== undefined ? { to: r.to } : open ? { now: true, to: s.year } : {}), text: `found refuge at the court${r.king ? ` of ${r.king}` : ` of ${d.people}`}` });
  }

  // everyone his house knows abroad, at the town where each lives this year; R510: the dead, the gone and the men under
  // your roof too, each with what became of him and when, for the map to draw him as he was in its year (friendAt), but
  // not a man dead or gone before this head of the house was born, whom he never knew
  for (const p of places.values()) p.spans.sort((a, b) => a.from - b.from || LIFE_ORDER.indexOf(a.kind) - LIFE_ORDER.indexOf(b.kind));
  const friends = friendsOf(s).filter((f) => !(f.dead && f.dead.from < from) && !(f.gone && f.gone.from < from));
  return { who: pc ? shortName(pc) : '', from, to: s.year, places: [...places.values()].sort((a, b) => a.first - b.first), friends };
}

// —— R510: the people his house knows abroad, as they were in each year of the life ——
/** Everyone the house knows abroad, one entry a man however many records the scenes kept of him (engine/exteri.ts
 *  recordsNamed), oldest acquaintance first: at the town where he lives this year (engine/hospites.ts hostTown), with
 *  what became of him and when (engine/exteri.ts fateYears). A court's guest-friend no scene has recorded is read from
 *  ForeignPower.friend. Pure. */
export function friendsOf(s: GameState): LifeFriend[] {
  const out: LifeFriend[] = [];
  const seen = new Set<string>();
  const recs = [...Object.values(s.exteri ?? {}), ...Object.keys(s.foreign ?? {}).map((id) => friendRecord(s, id)).filter((x): x is Exterus => !!x)];
  for (const x of recs.sort((a, b) => a.since - b.since)) {
    const d = POWER_DEFS[x.power];
    const key = `${x.power}|${bareName(x.name)}`;
    if (!d || seen.has(key)) continue;
    seen.add(key);
    const town = hostTown(x.power, x.name, s.year);
    const seat = seatIn(d, s.year);
    const ll: [number, number] = TOWNS[town] ?? [seat.lon, seat.lat];
    const friend = s.foreign?.[x.power]?.friend;
    const f = fateYears(s, x);
    out.push({
      name: x.name, power: x.power, town, lon: ll[0], lat: ll[1], since: f.since, guest: !!friend && bareName(friend) === bareName(x.name), rec: x,
      ...(f.dead ? { dead: { ...(f.dead.year !== undefined ? { year: f.dead.year } : {}), from: f.dead.from } } : {}),
      ...(f.gone ? { gone: f.gone } : {}), ...(f.roof ? { roof: f.roof } : {}),
    });
  }
  return out;
}
/** Where the map draws one the house knows abroad. */
export type FriendAt = 'abroad' | 'dead' | 'roof' | 'roofDead';
/** Where the map draws him in a year of the life (R510): at his town, living ('abroad') or greyed in death ('dead'); in
 *  Rome under your roof ('roof'), or greyed there once he has died under it ('roofDead'). Undefined (not drawn) before
 *  the house knew him, from the year he was gone for good (no one knows where), and while he is in the tent-party in the
 *  camp. A year before his death shows him living, a year before he came to your roof at his own town. Pure. */
export function friendAt(f: LifeFriend, year: number): FriendAt | undefined {
  if (year < f.since || (f.gone && year >= f.gone.from)) return undefined;
  const dead = !!f.dead && year >= f.dead.from;
  if (f.roof && year >= f.roof.from) return f.roof.camp ? undefined : dead ? 'roofDead' : 'roof';
  return dead ? 'dead' : 'abroad';
}
/** One under your roof in Rome, for the mark's hover (R510): "Tiridates, of the Parthians: under your roof in Rome since
 *  35 BC"; once he has died there, "Tiridates, of the Parthians: lived under your roof in Rome from 35 BC; died in 6 BC". */
export function roofLine(f: LifeFriend, year: number): string {
  const head = `${f.name}, of ${POWER_DEFS[f.power]?.people ?? 'a people beyond the frontier'}`;
  const from = yearLabel(f.roof?.from ?? f.since);
  return f.dead && year >= f.dead.from ? `${head}: lived under your roof in Rome from ${from}; ${deathWords(f.dead.year)}` : `${head}: under your roof in Rome since ${from}`;
}
/** The men of a people your house knew who are gone for good by that year, no one knows where (R510), for its land's
 *  hover: "Bicilis, whom your house knew, is gone, and no one knows where". Empty when there is none. */
export function goneLine(friends: LifeFriend[], power: string, year: number): string {
  const names = friends.filter((f) => f.power === power && f.gone && year >= f.gone.from && year >= f.since).map((f) => f.name);
  if (!names.length) return '';
  return `${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]}, whom your house knew, ${names.length > 1 ? 'are' : 'is'} ${GONE_WORDS}`;
}

/** The slider's bounds: his own lifetime, from the year he was born to this one, in whole years (no year 0). */
export function lifeBounds(s: GameState): { from: number; to: number; steps: number } {
  const pc = s.people[s.playerId];
  const from = Math.min(pc?.birthYear ?? s.year, s.year);
  return { from, to: s.year, steps: yearsBetween(from, s.year) };
}
/** The year at a step of the slider (0 = the year he was born), kept inside his lifetime. */
export function lifeYear(s: GameState, step: number): number {
  const b = lifeBounds(s);
  return addYears(b.from, Math.max(0, Math.min(b.steps, Math.round(step))));
}

/** A span's years as its mark writes them: "61 BC", "61–59 BC", "AD 5–9", "since 58 BC" while it goes on. */
export function spanYears(sp: LifeSpan): string {
  if (sp.now) return sp.from === sp.to || sp.to === undefined ? yearLabel(sp.from) : `since ${yearLabel(sp.from)}`;
  if (sp.to === undefined || sp.to === sp.from) return yearLabel(sp.from);
  if (sp.from < 0 && sp.to < 0) return `${-sp.from}–${-sp.to} BC`;
  if (sp.from > 0) return `AD ${sp.from}–${sp.to}`;
  return `${yearLabel(sp.from)}–${yearLabel(sp.to)}`;
}
/** The years a place's mark writes: each going-out once, oldest first ("61 BC, 55–54 BC"); past three, the first, the
 *  count and the last ("78 BC … 4 times … 49 BC"). The battles fought there count with the command they belong to. */
/** Spans at one place merged where their years touch (no year 0 between 1 BC and AD 1), so the summary says "211–208 BC"
 *  and not "211–210 BC, 209 BC, 208 BC". A span still running stands alone. */
export function mergeSpans(spans: LifeSpan[]): LifeSpan[] {
  const out: LifeSpan[] = [];
  for (const sp of [...spans].sort((a, b) => a.from - b.from)) {
    const last = out[out.length - 1];
    const lastTo = last ? last.to ?? last.from : 0;
    if (last && !last.now && !sp.now && sp.from <= addYears(lastTo, 1)) out[out.length - 1] = { ...last, to: Math.max(lastTo, sp.to ?? sp.from) };
    else out.push(sp);
  }
  return out;
}
export function placeYears(p: LifePlace): string {
  const spans = p.spans.filter((x) => x.kind !== 'fought' || !p.spans.some((y) => y.kind === 'governed' && y.from <= x.from && x.from <= (y.to ?? y.from)));
  const texts = [...new Set(spans.map(spanYears))];
  if (texts.length <= 3) return texts.join(', ');
  return `${texts[0]} … ${texts.length} times … ${texts[texts.length - 1]}`;
}
/** The span's last year for "where was he": its end, or this year while it goes on, or its first. */
const lastOf = (s: GameState, sp: LifeSpan): number => sp.to ?? (sp.now ? s.year : sp.from);
/** Where he was in a year: the place of the latest going-out that held him then (not his birth, nor a battle on its
 *  own); undefined for a year at home in Rome, or before he went anywhere. */
export function whereIn(s: GameState, life: Life, year: number): LifePlace | undefined {
  let best: { p: LifePlace; from: number } | undefined;
  for (const p of life.places) {
    for (const sp of p.spans) {
      if (sp.kind === 'born' || sp.kind === 'fought') continue;
      if (sp.from <= year && year <= lastOf(s, sp) && (!best || sp.from >= best.from)) best = { p, from: sp.from };
    }
  }
  return best?.p;
}

/** The names a line about the place may use in a year: the place's own, its province's names, its court's people (but
 *  not a name another power standing that year shares: Spain's Iberians and Iberia under the Caucasus, Round 508). */
function namesOf(p: LifePlace, year: number): string[] {
  const out = [p.name];
  if (p.prov) out.push(PROVINCES[p.prov].name, provinceNameIn(p.prov, year), capitalIn(p.prov, year)?.[0] ?? '');
  const d = p.power ? POWER_DEFS[p.power] : undefined;
  const bare = (x: PowerDef) => [x.name.replace(/^the /, ''), x.people.replace(/^the /, '')];
  const shared = new Set(Object.values(POWER_DEFS).filter((x) => x !== d && powerExists(x, year)).flatMap(bare));
  if (d) out.push(...bare(d).filter((k) => !shared.has(k)));
  if (p.key === 'rome') out.push('Rome');
  return [...new Set(out.filter((k) => k.length > 3))];
}
/** That year's lines about the place, for a click on its mark: what he did there in the year, then the log's lines of
 *  the year that name it and the annals' (engine/annals.ts), oldest first, at most n. */
export function lifeLines(s: GameState, p: LifePlace, year: number, n = 5): string[] {
  const keys = namesOf(p, year);
  const own = p.spans.filter((sp) => sp.from <= year && year <= lastOf(s, sp)).map((sp) => `${sp.text.charAt(0).toUpperCase()}${sp.text.slice(1)} (${spanYears(sp)}).`);
  const logged = s.log.filter((l) => l.year === year && keys.some((k) => l.text.includes(k))).map((l) => l.text);
  const annal = (s.annals ?? []).find((a) => a.year === year)?.lines.filter((t) => keys.some((k) => t.includes(k))) ?? [];
  const rest = [...new Set([...logged, ...annal])].filter((t) => !own.includes(t));
  return [...own, ...rest.slice(0, Math.max(0, n - own.length))];
}

const KIND_WORD: Record<LifeKind, string> = { born: 'born', governed: 'governed', served: 'served in', fought: 'fought in', envoy: 'envoy to', comes: 'with Caesar in', studied: 'studied at', visited: 'a season at', refuge: 'refuge at the court of', exile: 'exile at', captive: 'prisoner at' };
/** The "Your life" view's line when nothing is picked: born where and when, then each kind of going-out with its places
 *  and years, and the people his house knows abroad. */
export function lifeSummary(s: GameState, life: Life = lifeOf(s)): string {
  const born = life.places.find((p) => p.spans.some((x) => x.kind === 'born'));
  const parts: string[] = [];
  for (const k of ['governed', 'served', 'fought', 'envoy', 'comes', 'studied', 'visited', 'refuge', 'exile'] as LifeKind[]) {
    // an embassy and a refuge go to a court, named by its kingdom; the rest to the place the mark stands on
    const nm = (p: LifePlace) => ((k === 'envoy' || k === 'refuge') && p.power ? POWER_DEFS[p.power].name : p.name);
    // Round 490: a companion under the Republic rode in a general's company (engine/comitatus.ts), not with Caesar
    const groups: [string, (x: LifeSpan) => boolean][] = k === 'comes'
      ? [['in a general\'s company in', (x) => x.from < -49], [KIND_WORD.comes, (x) => x.from >= -49]]
      : [[KIND_WORD[k], () => true]];
    for (const [word, keep] of groups) {
      const mine = (x: LifeSpan) => x.kind === k && keep(x);
      const at = life.places.filter((p) => p.spans.some(mine)).map((p) => `${nm(p)} (${[...new Set(mergeSpans(p.spans.filter(mine)).map(spanYears))].join(', ')})`);
      if (at.length) parts.push(`${word} ${at.length > 1 ? `${at.slice(0, -1).join(', ')} and ${at[at.length - 1]}` : at[0]}`);
    }
  }
  // the living abroad, among peoples that stand this year (R510: not the dead, the gone or the men under your roof)
  const stands = (id: string) => { const d = POWER_DEFS[id]; return !!d && powerExists(d, s.year) && !s.foreign?.[id]?.gone; };
  const abroad = life.friends.filter((f) => friendAt(f, s.year) === 'abroad' && stands(f.power));
  // "at Ctesiphon", "in the northern mountains": each town as atSeat words it
  const towns = [...new Set(abroad.map((f) => f.town))].map(atSeat);
  const friends = abroad.length ? `; your house knows ${abroad.length === 1 ? 'one man' : `${abroad.length} people`} abroad, ${towns.length > 1 ? `${towns.slice(0, -1).join(', ')} and ${towns[towns.length - 1]}` : towns[0]}` : '';
  const roof = life.friends.filter((f) => friendAt(f, s.year) === 'roof');
  const under = roof.length === 1 ? `; ${roof[0].name} of ${POWER_DEFS[roof[0].power]?.people ?? 'a people abroad'} lives under your roof in Rome` : roof.length ? `; ${roof.length} men of peoples abroad live under your roof in Rome` : '';
  const head = `${life.who ? `${life.who}: ` : ''}born in ${born?.name ?? 'Rome'}, ${yearLabel(life.from)}`;
  return `${head}${parts.length ? `; ${parts.join('; ')}` : '; he has not yet gone abroad'}${friends}${under}.`;
}

/** An absolute month (year × 12 + month) as a year and month; the year that is not (0) is 1 BC. */
function fromAbs(a: number): { y: number; m: number } {
  const y = Math.floor(a / 12);
  return { y: y === 0 ? -1 : y, m: a - y * 12 };
}
/** The journeys an old save knows of its head (SAVE_VERSION 16, game.ts migrate): the provinces governed since he
 *  became head, the command, staff post, post abroad and ranks he holds, his place of exile, the courses abroad he
 *  finished (the log's year) or is studying, and his embassies (the chronicle's "went as envoy to …", and the one he is
 *  on). Oldest first. */
export function seedJourneys(s: GameState): Journey[] {
  const out: Journey[] = [];
  const by = s.playerId;
  const pc = s.people[by];
  const since = Math.max(headSinceOf(s), pc?.birthYear ?? -Infinity);
  const add = (y: number, m: number, place: string, what: Journey['what'], note?: string) => {
    if (!place || out.some((j) => j.place === place && j.what === what && j.y === y)) return;
    out.push({ y, m, place, what, ...(note ? { note } : {}), by });
  };
  for (const [id, ps] of Object.entries(s.provinces ?? {})) for (const y of ps.governed ?? []) if (PROVINCES[id] && y >= since) add(y, 0, id, 'command');
  const p = s.player;
  if (p.command && !out.some((j) => j.what === 'command' && j.place === p.command!.province)) add(s.year, s.month, p.command.province, 'command');
  if (p.staffPost) add(s.year, s.month, p.staffPost.province, 'staff', p.staffPost.role === 'tribune' ? 'military tribune' : p.staffPost.role);
  if (p.aide) { const a = fromAbs(p.aide.since); add(a.y, a.m, p.aide.province, 'staff', 'a general\'s aide'); }
  if (p.post?.province) { const a = fromAbs(p.post.since); add(a.y, a.m, p.post.province, 'post'); }
  if (p.soldier) add(Math.max(since, p.soldier.enlistedYear), 0, p.soldier.province, 'ranks');
  if (pc?.exiled && s.sflags.exsAt) {
    const town = s.sflags.exsAt.startsWith('town:') ? s.sflags.exsAt.slice(5) : SEAT_BY_ID[s.sflags.exsAt]?.name;
    const a = s.flags.exsExileAt !== undefined ? fromAbs(s.flags.exsExileAt) : { y: s.year, m: s.month };
    if (town) add(a.y, a.m, town, 'exile');
  }
  for (const id of p.diplomas ?? []) {
    const c = COURSES[id];
    const done = c?.abroad ? s.log.find((l) => l.text === `You finish your studies: ${c.name} (${c.latin}).`) : undefined;
    // the course took its months, one a month, up to the line that ends it
    if (c?.abroad && done) { const a = fromAbs(done.year * 12 + done.month - (c.months - 1)); add(a.y, a.m, c.abroad, 'study', c.name); }
  }
  const sch = p.schooling ? COURSES[p.schooling.course] : undefined;
  if (sch?.abroad) add(s.year, s.month, sch.abroad, 'study', sch.name);
  for (const t of p.houseHistory ?? []) {
    const y = lineYear(t);
    const m = /went as envoy to (.+)\.$/.exec(t);
    const d = m ? powerIn(m[1], y) : undefined;
    if (y !== undefined && y >= since && d) add(y, 0, d.id, 'embassy', m![1]);
  }
  const mission = s.sflags.abroadMission;
  if (mission && POWER_DEFS[mission]) {
    const back = s.flags.abroadFrom !== undefined ? Math.max(0, s.stats.monthsPlayed - s.flags.abroadFrom) : 0;
    const a = fromAbs(s.year * 12 + s.month - back);
    add(a.y, a.m, mission, 'embassy');
  }
  return out.sort((a, b) => a.y * 12 + a.m - (b.y * 12 + b.m));
}
