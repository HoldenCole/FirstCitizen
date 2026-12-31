// Where the head of the house is (R483): one answer, read from what the save already keeps, for the line under the date,
// the World map's pin, the life map's "now", the letters that come to his door and the courses abroad. Before it each
// of those asked its own question (inRome, a home-town background, a list of flags) and they disagreed: a kinsman sat
// "at your table" in Rome while his host was at a king's court in the East, and a man studied at Athens while serving
// as a military tribune in Spain.
//
// Every way the save keeps him away from his house, in the order placeOf reads them (the first that holds wins):
//   prisoner  s.sflags.capt + captId (his own captivity; captAt the place he is held, captWho the captor; s.flags.captFrom,
//             an absolute month; the journey 'captive' marks the map) — engine/captivitas.ts; or s.flags.cannaeCaptive,
//             a prisoner in Hannibal's camp after Cannae — engine/arcCannae.ts
//   court     s.sflags.refugeCourt: an exile at a king's court that took him in (s.flags.refugeFrom in months played;
//             refugeVisit for a short withdrawal's season) — engine/abroad.ts, engine/abroadState.ts
//   road      s.sflags.cmIter + cmWho (riding in Caesar's company, s.sflags.cmCaesar his name; s.flags.cmFrom in months
//             played; flags.cmPost when he joined from his post and stays there) — engine/comitatus.ts, data/itinera.ts
//   province  s.player.command (governing, or a war command; untilYear) — engine/military.ts, engine/provinces.ts
//   staff     s.player.staffPost (legate, quaestor or military tribune to a governor; untilYear) — engine/provinces.ts
//   post      s.player.post with a province (a post of Caesar's abroad; since and until in absolute months) —
//             engine/imperial.ts; without a province it is held in Rome, and he is home
//   camp      s.player.soldier (in the ranks, in his province since enlistedYear) — engine/soldierState.ts
//   exile     player(s).exiled: at the place of his sentence or the town he moved to (s.sflags.exsAt, a seat's id or
//             "town:<name>"; s.flags.exsExileAt), or withdrawn where he pleased (s.flags.withdrawn, no exsAt) until
//             the January of his term (exiledUntil or s.flags.exileUntil) — engine/exsiliumState.ts, engine/arcs.ts,
//             engine/courts.ts
//   embassy   s.sflags.abroadMission (envoy to a court; s.flags.abroadFrom, abroadReturnAt in months played) —
//             engine/abroad.ts; or the Senate's commission judging a quarrel on the ground (s.sflags.arbOn + arbWho,
//             s.flags.arbStage away, arbFrom, arbBack) — engine/arbitri.ts
//   wedding   s.sflags['nup:at'] + 'nup:who' (a royal wedding; s.flags['nup:from'], 'nup:m'; the journey 'season'
//             names the pair) — engine/nuptiaeRegum.ts
//   season    s.sflags.seasonAt + seasonWho (a season at Alexandria, Athens, Rhodes, Delphi or Ilium, or at a
//             guest-friend's court, "court:<id>"; s.flags.seasonFrom, seasonMonths) — engine/abroad.ts
//   school    s.sflags.studyAt: the course abroad he is enrolled in (s.flags.studyFrom, an absolute month), which keeps
//             him in its city for its months — engine/education.ts. An old save's course abroad, from before the
//             course took him out of Rome, reads as his school while nothing else holds him.
// And at home: a post of Caesar's in Rome; a man of a home-town background (a soldier's son, a provincial, an Italian
// ally) at his own town, not Rome, until the Senate or an office makes him a man of the city; a man retired from public
// life (s.flags.otium) in the country; everyone else in Rome.
// Pure: reads the save, rolls no dice and changes nothing. It registers no events, so the engine's modules can call it.
import type { GameState, Journey, Person } from './types';
import { COURSES, type CourseDef } from '../data/schools';
import { MONTHS_EN, PROVINCES, ROME_LONLAT, provinceNameIn } from '../data/world';
import { capitalIn } from '../data/mapRegions';
import { POWER_DEFS, atSeat, rulerIn, seatIn } from '../data/powers';
import { ITINERA, ymIndex } from '../data/itinera';
import { hearingOf } from '../data/arbitria';
import { rulerNow } from './foreignState';
import { hostTown } from './hospites';
import { SEAT_BY_ID, SERVICE_NAMES, campLine, exileTerm, inExileCamp } from './exsiliumState';
import { ownTown } from './origoState';
import { placeAt, type PlaceAt } from './iterVitae';
import { governorOf } from './provstate';
import { onTheMarch, shortName, yearLabel } from './util';
import { staffWord } from './station';
import { tripPlace } from './mercatorState';
import { isCitizen } from './citizenState';
import { lisOf } from './lisState';
import { caesarsWar } from './timeline';

export type PlaceKind = 'rome' | 'home' | 'province' | 'camp' | 'staff' | 'post' | 'embassy' | 'season' | 'school' | 'court' | 'road' | 'wedding' | 'prisoner' | 'exile';
/** A month of the calendar (no year 0); a date with no month is a whole year ("until the end of 136 BC"). */
export interface PlaceDate { year: number; month?: number }
export interface Place {
  kind: PlaceKind;
  /** the place's own name: "Rome", "Athens", "Hispania Citerior", "the Carthaginian camp" */
  at: string;
  /** the place with its word, for a sentence: "in Rome", "at Athens", "on Pandateria", "in Hispania Citerior" */
  where: string;
  /** at his own house: in Rome, at his home town or in the country, or on a post of Caesar's in the city */
  home: boolean;
  /** the province he is in (data/world.ts id), when it is one */
  prov?: string;
  /** the court he is at or near (data/powers.ts id), when it is one */
  power?: string;
  /** where the map pins him (engine/iterVitae.ts placeAt); none for a place it cannot mark */
  pin?: PlaceAt;
  /** the man he serves, visits or is held by, as the line names him */
  with?: string;
  since?: PlaceDate;
  until?: PlaceDate;
  /** the course he studies abroad (kind 'school', or an exile who studies in his city) */
  course?: string;
  /** the line's words before its dates ('' for Rome) */
  text: string;
  /** what the line ends with in place of a date ("month 5 of 10") */
  note?: string;
}

const ROME_PIN: PlaceAt = { key: 'rome', name: 'Rome', lon: ROME_LONLAT[0], lat: ROME_LONLAT[1] };
/** Italy, where the map of a life marks an ally's birth (engine/iterVitae.ts lifeOf). */
const ITALY_PIN: PlaceAt = { key: 'italy', name: 'Italy', lon: 14.6, lat: 41.6 };
/** The towns of a season abroad (engine/abroad.ts PLACES; the map's towns, engine/iterVitae.ts). */
const SEASON_TOWNS: Record<string, string> = { alexandria: 'Alexandria', athens: 'Athens', rhodes: 'Rhodes', delphi: 'Delphi', troy: 'Ilium' };
/** He lives in this town now, as an exile, a guest or an envoy: what happens there he sees, and nobody there writes to him. */
export const livesAt = (s: GameState, town: string): boolean => { if (s.player.inRome) return false; const p = placeOf(s); return p.kind !== 'prisoner' && p.at === town; };
/** Massilia was shut in by Caesar's legate Trebonius from April to September of 49 BC (Caesar, Civil War 1.34-36, 2.1-22). */
export const townShut = (s: GameState, power: string): boolean => power === 'massilia' && s.year === -49 && s.month >= 3 && s.month <= 8 && caesarsWar(s);
/** The backgrounds whose man lives at his own town, not Rome (engine/tieLetter.ts guestPlace). */
const HOME_TOWN = new Set(['miles', 'provincial', 'socius']);

const cap1 = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const lower1 = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);
/** An absolute month (year × 12 + month, as engine/courts.ts absMonth keeps it) as a date; there is no year 0. */
function absDate(n: number): PlaceDate {
  const y = Math.floor(n / 12);
  return { year: y === 0 ? 1 : y, month: n - y * 12 };
}
/** A month counted in months played (s.stats.monthsPlayed, as engine/abroad.ts and others keep it) as a date. */
function playedDate(s: GameState, m: number): PlaceDate {
  const t = (s.year < 0 ? s.year + 1 : s.year) * 12 + s.month + (m - s.stats.monthsPlayed);
  const y = Math.floor(t / 12);
  return { year: y <= 0 ? y - 1 : y, month: t - y * 12 };
}
/** A month's name in English, as the year knew it: Quintilis became July in 44 BC, Sextilis August in 8 BC. */
const monthName = (m: number, y: number): string => (m === 6 && y < -44 ? 'Quintilis' : m === 7 && y < -8 ? 'Sextilis' : MONTHS_EN[m]);
/** "March 62 BC"; a year alone for a date with no month. */
export const dateLabel = (d: PlaceDate): string => (d.month === undefined ? yearLabel(d.year) : `${monthName(d.month, d.year)} ${yearLabel(d.year)}`);
const untilText = (d: PlaceDate): string => (d.month === undefined ? `until the end of ${yearLabel(d.year)}` : `until ${dateLabel(d)}`);

/** The ruler of a power named as a line names him: "King Aretas III", "Queen Cleopatra", "Orodes II" for a title that is
 *  a name of its own ("King of Kings"), "the chief Vercingetorix"; undefined while no one rules. */
export function rulerTitle(s: GameState, id: string): string | undefined {
  const d = POWER_DEFS[id];
  const name = rulerNow(s, id);
  if (!d || !name) return undefined;
  if (/^(King|Queen) /.test(name)) return name;
  const h = rulerIn(d, s.year, s.month);
  const listed = h?.name === name;
  const title = (listed && h?.title) || d.title;
  if (/^(king|queen)$/i.test(title)) return `${listed && h?.queen ? 'Queen' : 'King'} ${name}`;
  if (/^[A-Z]/.test(title)) return name;
  return `the ${title.toLowerCase()} ${name}`;
}
/** His latest journey of this errand (engine/iterVitae.ts noteJourney), his own and not his father's. */
function lastJourney(s: GameState, what: Journey['what'], ok: (note: string) => boolean = () => true): Journey | undefined {
  let best: Journey | undefined;
  for (const j of s.player.journeys ?? []) {
    if (j.what !== what || (j.by ?? s.playerId) !== s.playerId || !ok(j.note ?? '')) continue;
    if (!best || j.y * 12 + j.m >= best.y * 12 + best.m) best = j;
  }
  return best;
}
/** The name in a phrase of Caesar's road ("at Antioch", "in his camp at Carnuntum"), if it names a town. */
const townIn = (phrase: string): string | undefined => /\bat ([A-Z][A-Za-z]+(?: [A-Z][A-Za-z]+)*)/.exec(phrase)?.[1];
/** The man he serves under in the ranks: the general of a war in his province, else its governor. */
export function generalIn(s: GameState, prov: string): string | undefined {
  const w = s.world.wars.find((x) => x.province === prov && x.commanderId && x.commanderId !== s.playerId);
  const g = (w && s.people[w.commanderId!]) || governorOf(s, prov);
  return g?.alive ? shortName(g) : undefined;
}
/** Caesar has given him a post in the city, now or once: he has a house there, and does not go back to the farm between
 *  one office and the next (R701b: a Praetorian Prefect of thirty years' service was still "at home in Pannonia"). */
const CITY_POSTS = new Set(['praef_classis', 'praef_annonae', 'praef_praetorio', 'praef_urbi', 'vicarius_urbis', 'curator_aquarum']);
const livedInRome = (s: GameState): boolean => [...(s.player.postsHeld ?? []), s.player.post?.id ?? ''].some((id) => CITY_POSTS.has(id));
/** He was born in Rome: not at a home town of his own (a provincial, an ally, a soldier's son), and not a slave there. */
export const bornInRome = (s: GameState): boolean => s.player.generation > 1 || (s.sflags.patria ? s.sflags.patria === 'roma' : !(HOME_TOWN.has(s.sflags.background ?? '') || s.sflags.background === 'libertus'));
/** A man of a home-town background (a soldier's son, a provincial, an Italian ally) whose house is at his own town, not
 *  Rome, until the Senate, an office or a candidacy makes him a man of the city. A veteran who left the ranks a Roman
 *  went to Rome (engine/soldier.ts endService), and his heirs were born there. */
export function homeTownMan(s: GameState): boolean {
  const pc = s.people[s.playerId] as Person | undefined;
  if ((s.flags.veteran && isCitizen(s)) || s.player.generation > 1) return false;
  if (livedInRome(s)) return false;
  return HOME_TOWN.has(s.sflags.background ?? '') && !!pc && !pc.senator && !pc.currentOffice && !s.player.candidacy;
}
/** The course abroad he is enrolled in (data/schools.ts `abroad`), if any. */
export function courseAbroad(s: GameState): CourseDef | undefined {
  const c = s.player.schooling ? COURSES[s.player.schooling.course] : undefined;
  return c?.abroad ? c : undefined;
}
/** An exile may study in the city he lives in: at the place of his sentence or the town he moved to, or anywhere if he
 *  withdrew and went where he pleased; not at a court abroad, not in the service of Rome, and not as a prisoner. */
export function exileMayStudy(s: GameState, c: CourseDef): boolean {
  const pc = s.people[s.playerId] as Person | undefined;
  if (!pc?.exiled || s.sflags.refugeCourt || s.flags.cannaeCaptive || (s.sflags.capt && s.sflags.captId === s.playerId)) return false;
  if (s.player.command || s.player.staffPost || s.player.aide || s.player.post || s.player.soldier) return false;
  const at = s.sflags.exsAt;
  if (!at) return true;
  return (at.startsWith('town:') ? at.slice(5) : SEAT_BY_ID[at]?.name) === c.abroad;
}
const schoolNote = (s: GameState, c: CourseDef): string => `month ${Math.min(c.months, (s.player.schooling?.months ?? 0) + 1)} of ${c.months}`;
const studyText = (c: CourseDef): string => `studying ${/^The Masters/.test(c.name) ? 'with' : 'at'} ${lower1(c.name)}`;

/** Where a scene is told. The sentence of exile moves him at once; his packing, his last dinner and night and the gate are
 *  still in Rome (R547). */
export function scenePlace(s: GameState, id: string | undefined, ctx: Record<string, unknown> = {}): Place {
  if (id === 'ver_damno' || (id === 'ruina' && ctx.k === 'exile')) return romeItself();
  const farm = id && /^lis_(test_2|limes_[2-4])$/.test(id) ? lisOf(s)?.town : undefined; // his father's farm, outside a town of Latium
  const here = placeOf(s), told = farm ? { where: `at ${farm}`, at: farm } as ToldAt : id ? toldAt(id, ctx) : undefined;
  if (!told) return here;
  const pin = told.pin ? placeAt(told.pin, s.year) : undefined;
  return { ...here, kind: here.home ? 'road' : here.kind, home: false, at: told.at ?? here.at, where: told.where, pin: pin ?? here.pin };
}
interface ToldAt { where: string; at?: string; pin?: string }
/** Scenes whose own words stand him on other ground than his post or his house: beside Caesar at Alexandria, on the high
 *  road between Rome and his province. The head of the page says that ground. */
const TOLD: Record<string, ToldAt> = {
  hg_cann_quarrel: { where: 'in the camp by the Aufidus', pin: 'Cannae' }, hg_cann_water: { where: 'by the Aufidus', pin: 'Cannae' }, hg_cann_horse: { where: 'at Cannae', pin: 'Cannae' }, han_field: { where: 'at Cannae', pin: 'Cannae' }, han_field_won: { where: 'at Cannae', pin: 'Cannae' }, hg_cann_busa: { where: 'at Canusium' }, cann_oath: { where: 'at Canusium', pin: 'Cannae' },
  fo_ms_light: { where: 'on the shore road' }, fo_dead_whale: { where: 'at Ostia' },
  colq_island: { where: 'on the Euphrates' }, colq_bridge: { where: 'on the Euphrates' }, colq_osroes: { where: 'on the Euphrates' },
  colq_kings: { where: 'in Cappadocia', pin: 'cappadocia' }, colq_zanticus: { where: 'on the Danube' }, colq_juthungi: { where: 'on the upper Danube' },
  colq_nisibis: { where: 'at Nisibis', pin: 'Nisibis' }, colq_alexandria: { where: 'at Alexandria', pin: 'Alexandria' }, colq_emesa: { where: 'at Emesa', pin: 'Emesa' }, colq_persae: { where: 'at Nicomedia', pin: 'Nicomedia' },
  edge_samos: { where: 'on Samos', pin: 'Samos' }, edge_oceanus: { where: 'at the mouth of the Tigris' }, edge_philae: { where: 'at Philae', pin: 'aegyptus' },
  vis_tricennalia: { where: 'at Constantinople', pin: 'Constantinople' }, nicaea: { where: 'at Nicaea', pin: 'Nicaea' }, contub_home: { where: 'in the hills' },
  hora_laelius: { where: 'on the beach at Caieta' }, hora_scaevola: { where: 'on the road to his farm' }, hora_cato_e: { where: 'in the Sabine country' }, hora_pliny: { where: 'at his Tuscan farm' }, hora_spurinna: { where: 'at his country house' }, hora_frontinus: { where: 'at the fifth mile' }, iter_tempestas: { where: 'at sea' },
};
/** Seers who are a day or two from Rome, or have a place of their own in a province (data/vates.ts) */
const SEERS_AT: Record<string, ToldAt> = {
  praeneste: { where: 'at Praeneste' }, cumae: { where: 'at Cumae' }, basilides: { where: 'on Mount Carmel' }, baptist: { where: 'by the Jordan' }, simeon: { where: 'on a hill near Antioch' }, antony: { where: 'in the desert beyond the Nile' }, martin: { where: 'at Tours' }, polycarp: { where: 'at Smyrna' }, cyprian: { where: 'at Carthage' }, augustine: { where: 'at Hippo' }, ambrose: { where: 'at Milan' }, veleda: { where: 'on the river Lippe' },
};
const ROAD: Record<string, string> = { appia: 'on the Appian Way', flaminia: 'on the Flaminian Way', aurelia: 'on the Aurelian Way', rhegium: 'on the road to Rhegium' };
function toldAt(id: string, ctx: Record<string, unknown>): ToldAt | undefined {
  if (/^iter_(caupona|viator|latrones|diploma)$/.test(id)) return { where: ROAD[String(ctx.road)] ?? 'on the road' };
  if (id === 'vates_met') return SEERS_AT[String(ctx.id)];
  if (id === 'iter_mare_clausum') return ctx.port ? { where: `at ${String(ctx.port)}`, pin: String(ctx.port) } : { where: 'on the coast' };
  if (/^fo_navis_(chest|lots|sail|drunk|over)$/.test(id)) return { where: 'at sea' };
  if (id === 'mors_subita' && ctx.ev === 'road') return { where: 'on the road' };
  if (id === 'mors_subita' && /^(?:at|before|in|on) [A-Z]|^(?:in|on) the /.test(String(ctx.eAt ?? ''))) return { where: String(ctx.eAt) };
  return TOLD[id];
}
const romeItself = (): Place => ({ kind: 'rome', at: 'Rome', where: 'in Rome', home: true, pin: ROME_PIN, text: '' });

/** Where the head of the house is now, what he is doing there, and since or until when, as far as the save keeps it.
 *  Pure. */
/** He said that he would ride with the consuls against Hannibal, and the column has left: June 216 BC until the battle. */
export const withTheEight = (s: GameState): boolean => s.flags.cannaeArmy === 1 && s.flags.cannAway === 1 && !(s.player.command || s.player.staffPost || s.player.aide || s.player.soldier) && !s.people[s.playerId]?.exiled;
export function placeOf(s: GameState): Place {
  const pc = s.people[s.playerId] as Person | undefined;
  const rome = romeItself();
  if (!pc) return rome;
  const y = s.year;

  // a prisoner
  if (s.sflags.capt && s.sflags.captId === s.playerId) {
    const j = lastJourney(s, 'captive');
    const pin = j ? placeAt(j.place, y) : undefined;
    const held = s.sflags.captAt ?? 'the enemy\'s camp', who = s.sflags.captWho ?? 'the enemy';
    return { kind: 'prisoner', at: held, where: `in ${held}`, home: false, pin, prov: pin?.prov, power: pin?.power, with: who,
      since: s.flags.captFrom !== undefined ? absDate(s.flags.captFrom) : undefined, text: `Prisoner of ${who}, held in ${held}` };
  }
  if (s.flags.cannaeCaptive === 1) {
    const pin = placeAt('Cannae', y);
    return { kind: 'prisoner', at: 'Hannibal\'s camp', where: 'in Hannibal\'s camp at Cannae', home: false, pin, power: 'carthage', with: 'Hannibal', text: 'Prisoner of Hannibal, held in his camp at Cannae' };
  }

  // with the eight legions, on the road to Cannae (engine/arcCannae.ts, R846)
  if (withTheEight(s)) return { kind: 'road', at: 'Apulia', where: 'on the march in Apulia', home: false, pin: placeAt('Cannae', y), prov: 'italia', text: 'On the march in Apulia, with the eight legions' };

  // an exile at a king's court that took him in
  const refuge = s.sflags.refugeCourt;
  if (refuge && pc.exiled && POWER_DEFS[refuge]) {
    const friend = s.foreign?.[refuge]?.friend;
    const town = hostTown(refuge, friend, y);
    const pin = placeAt(town, y) ?? placeAt(refuge, y);
    const host = rulerTitle(s, refuge) ?? friend;
    const term = exileTerm(s);
    return { kind: 'court', at: town, where: atSeat(town), home: false, pin, power: refuge, with: host,
      since: s.flags.refugeFrom !== undefined ? playedDate(s, s.flags.refugeFrom) : undefined, until: term !== undefined ? { year: term, month: 0 } : undefined,
      text: `${cap1(atSeat(town))}, ${host ? `guest of ${host}` : `a guest at the court of ${POWER_DEFS[refuge].people}`}` };
  }

  // in Caesar's company on the road (a man who joined from his post stays at it, and reads as on it below)
  const leg = s.sflags.cmIter && s.sflags.cmWho === s.playerId && !s.flags.cmPost ? ITINERA.find((x) => x.id === s.sflags.cmIter) : undefined;
  if (leg && leg.route.length) {
    const t = ymIndex(y, s.month);
    let stop = leg.route[0];
    for (const r of leg.route) if (ymIndex(r[0], r[1]) <= t) stop = r;
    const town = townIn(stop[2]);
    const pin = (town ? placeAt(town, y) : undefined) ?? placeAt(stop[3], y);
    const caesar = s.sflags.cmCaesar ?? 'Caesar';
    return { kind: 'road', at: town ?? provinceNameIn(stop[3], y), where: stop[2], home: false, pin, prov: stop[3], with: caesar,
      since: s.flags.cmFrom !== undefined ? playedDate(s, s.flags.cmFrom) : undefined, until: { year: leg.home[0], month: leg.home[1] },
      text: `With ${caesar} ${stop[2]}` };
  }

  // in command of a province
  const cmd = s.player.command;
  if (cmd) {
    const name = provinceNameIn(cmd.province, y);
    const seat = capitalIn(cmd.province, y)?.[0];
    const war = !!cmd.war || !!PROVINCES[cmd.province]?.theatre;
    if (onTheMarch(s) && cmd.province === 'italia') return { kind: 'province', at: name, where: 'in the field', home: false, pin: placeAt(cmd.province, y), prov: cmd.province, text: 'In the field against the Senate, with your legions' };
    return { kind: 'province', at: name, where: `in ${name}`, home: false, pin: placeAt(cmd.province, y), prov: cmd.province, until: cmd.untilYear !== undefined ? { year: cmd.untilYear } : undefined,
      text: war || !seat ? `In command in ${name}` : `Governing ${name} from ${seat}` };
  }

  // in a general's tent, and no officer (engine/tabernaculum.ts, R876)
  const ai = s.player.aide;
  if (ai) {
    const name = provinceNameIn(ai.province, y), gov = s.people[ai.general], boy = s.sflags.ward === s.playerId, g = gov ? shortName(gov) : 'the general';
    return { kind: 'staff', at: name, where: `in ${name}`, home: false, pin: placeAt(ai.province, y), prov: ai.province, with: gov ? g : undefined, text: `${boy ? `The boy in ${g}${g.endsWith('s') ? '\'' : '\'s'} tent,` : `Aide to ${g}`} in ${name}` };
  }

  // on a governor's staff
  const sp = s.player.staffPost;
  if (sp) {
    const name = provinceNameIn(sp.province, y);
    const gov = s.people[sp.governorId];
    const g = gov ? shortName(gov) : 'the governor';
    const role = sp.role === 'legate' ? `${cap1(staffWord(s, 'legate'))} to ${g}` : sp.role === 'quaestor' ? `Quaestor to ${g}` : `Military tribune with ${g}`;
    return { kind: 'staff', at: name, where: `in ${name}`, home: false, pin: placeAt(sp.province, y), prov: sp.province, with: gov ? g : undefined, until: sp.untilYear !== undefined ? { year: sp.untilYear } : undefined, text: `${role} in ${name}` };
  }

  // on a post of Caesar's abroad
  const post = s.player.post;
  if (post?.province) {
    const name = provinceNameIn(post.province, y);
    const title = SERVICE_NAMES.post?.(post.id) ?? 'On a post of Caesar\'s';
    const text = title.includes(name) ? title : / of a Province$/.test(title) ? title.replace(/ of a Province$/, ` of ${name}`) : `${title} in ${name}`;
    return { kind: 'post', at: name, where: `in ${name}`, home: false, pin: placeAt(post.province, y), prov: post.province, since: absDate(post.since), until: absDate(post.until), text };
  }

  // in the ranks
  const sol = s.player.soldier;
  if (sol) {
    const name = provinceNameIn(sol.province, y);
    const rank = sol.rank > 0 ? (SERVICE_NAMES.rank?.(sol.rank) ?? '').split(',')[0] : '';
    const gen = generalIn(s, sol.province);
    return { kind: 'camp', at: name, where: `in ${name}`, home: false, pin: placeAt(sol.province, y), prov: sol.province, with: gen, since: sol.enlistedYear !== undefined ? { year: sol.enlistedYear } : undefined,
      text: `${rank ? `${cap1(rank)} in ${name}` : `In the ranks in ${name}`}${gen ? ` under ${gen}` : ''}` };
  }

  // in exile
  if (pc.exiled) {
    const term = exileTerm(s);
    const until = term !== undefined ? { year: term, month: 0 } : undefined;
    const since = s.flags.exsExileAt !== undefined ? absDate(s.flags.exsExileAt) : undefined;
    const at = s.sflags.exsAt;
    const seat = SEAT_BY_ID[at ?? ''];
    const town = at?.startsWith('town:') ? at.slice(5) : seat?.name;
    const c = courseAbroad(s);
    const studies = c && exileMayStudy(s, c) ? c : undefined;
    if (town) {
      const island = !!seat?.island;
      return { kind: 'exile', at: town, where: island ? `on ${town}` : atSeat(town), home: false, pin: placeAt(town, y), since, until, course: studies?.id, text: inExileCamp(s) ? campLine(s) : island ? `Relegated to ${town}` : `In exile ${atSeat(town)}` };
    }
    // withdrawn where he pleased: at his course abroad if he studies, else no place the save keeps
    if (studies) return { kind: 'exile', at: studies.abroad!, where: atSeat(studies.abroad!), home: false, pin: placeAt(studies.abroad!, y), since, until, course: studies.id, text: `Away from Rome, ${studyText(studies)} ${atSeat(studies.abroad!)}` };
    return { kind: 'exile', at: 'away from Rome', where: 'away from Rome', home: false, since, until, text: 'Away from Rome' };
  }

  // an envoy at a court
  const mission = s.sflags.abroadMission;
  if (mission && POWER_DEFS[mission]) {
    const d = POWER_DEFS[mission];
    const seat = seatIn(d, y).name;
    const king = rulerTitle(s, mission);
    return { kind: 'embassy', at: seat, where: atSeat(seat), home: false, pin: placeAt(mission, y), power: mission, with: king,
      since: s.flags.abroadFrom !== undefined ? playedDate(s, s.flags.abroadFrom) : undefined, until: s.flags.abroadReturnAt !== undefined ? playedDate(s, s.flags.abroadReturnAt) : undefined,
      text: `Envoy to ${king ?? d.people} ${atSeat(seat)}` };
  }
  // the Senate's commission, judging a quarrel on the ground (engine/arbitri.ts ARB_STAGE: rule 4, away 6, ruled 7)
  const h = hearingOf(s.sflags.arbOn);
  const st = s.flags.arbStage ?? 0;
  if (h && h.venue === 'ground' && s.sflags.arbWho === s.playerId && (st === 4 || st === 6 || st === 7) && s.flags.arbFrom !== undefined) {
    const where = h.at ?? `in ${h.groundTo ?? 'the East'}`;
    const town = townIn(where);
    const pin = (town ? placeAt(town, y) : undefined) ?? placeAt(h.a.power, y);
    return { kind: 'embassy', at: town ?? h.groundTo ?? 'abroad', where, home: false, pin, power: h.a.power,
      since: playedDate(s, s.flags.arbFrom), until: s.flags.arbBack !== undefined ? playedDate(s, s.flags.arbBack) : undefined, text: `On the Senate's commission ${where}` };
  }

  // a guest at a royal wedding
  if (s.sflags['nup:at'] && s.sflags['nup:who'] === s.playerId) {
    const j = lastJourney(s, 'season', (n) => n.startsWith('the wedding of '));
    const pin = j ? placeAt(j.place, y) : undefined;
    const town = pin?.name;
    const from = s.flags['nup:from'], m = s.flags['nup:m'];
    return { kind: 'wedding', at: town ?? 'a royal wedding', where: town ? atSeat(town) : 'abroad', home: false, pin, power: pin?.power,
      since: from !== undefined ? playedDate(s, from) : undefined, until: from !== undefined && m !== undefined ? playedDate(s, from + m) : undefined,
      text: town && j?.note ? `${cap1(atSeat(town))} for ${j.note}` : 'Away at a royal wedding' };
  }

  // a merchant away with his own cargo (engine/mercator.ts, R493)
  const trip = tripPlace(s);
  if (trip) return trip;

  // gone east to Theodosius until the war with Eugenius is decided (engine/constantinopolis.ts)
  if (s.sflags.eugenius === 'fled' && s.sflags.fledWho === s.playerId && !s.player.inRome) return { kind: 'season', at: 'Thessalonica', where: 'at Thessalonica', home: false, pin: placeAt('Thessalonica', y), prov: 'macedonia', with: 'Theodosius', text: 'At Thessalonica, waiting on Theodosius' };

  // a season abroad
  if (s.sflags.seasonAt && s.sflags.seasonWho === s.playerId) {
    const at = s.sflags.seasonAt;
    const from = s.flags.seasonFrom, m = s.flags.seasonMonths;
    const since = from !== undefined ? playedDate(s, from) : undefined;
    const until = from !== undefined && m !== undefined ? playedDate(s, from + m) : undefined;
    if (at.startsWith('court:')) {
      const id = at.slice(6);
      const friend = s.foreign?.[id]?.friend;
      const town = hostTown(id, friend, y);
      return { kind: 'season', at: town, where: atSeat(town), home: false, pin: placeAt(town, y) ?? placeAt(id, y), power: id, with: friend, since, until,
        text: `${cap1(atSeat(town))} for the season${friend ? `, guest of ${friend}` : ''}` };
    }
    const town = SEASON_TOWNS[at] ?? 'Athens';
    // Alexandria under its kings: a guest there is the king's guest (engine/abroad.ts kingsAlexandria)
    const king = at === 'alexandria' && y < -30 ? rulerTitle(s, 'ptolemies') : undefined;
    return { kind: 'season', at: town, where: atSeat(town), home: false, pin: placeAt(town, y), power: king ? 'ptolemies' : undefined, with: king, since, until,
      text: `${cap1(atSeat(town))} for the season${king ? `, guest of ${king}` : ''}` };
  }

  // at his studies abroad: the course he enrolled in, or an old save's course, while nothing else holds him (an office
  // or a candidacy keeps him in Rome, and the course ends: engine/education.ts studyMonthly)
  const c = courseAbroad(s);
  if (c && !pc.currentOffice && !s.player.candidacy && (!s.sflags.studyAt || s.sflags.studyAt === c.id)) {
    return { kind: 'school', at: c.abroad!, where: atSeat(c.abroad!), home: false, pin: placeAt(c.abroad!, y), course: c.id,
      since: s.flags.studyFrom !== undefined ? absDate(s.flags.studyFrom) : undefined, text: `${cap1(atSeat(c.abroad!))}, ${studyText(c)}`, note: schoolNote(s, c) };
  }

  // at home: a post of Caesar's in the city
  if (post) {
    const title = SERVICE_NAMES.post?.(post.id) ?? 'On a post of Caesar\'s';
    return { ...rome, kind: 'post', since: absDate(post.since), until: absDate(post.until), text: title };
  }
  // a man of a home-town background at his own town, until the Senate or an office makes him a man of the city
  if (homeTownMan(s)) {
    // the town that he chose to be born in (engine/origo.ts, R870), while it stands
    const town = s.flags.patriaGone ? undefined : ownTown(s);
    if (town) return { kind: 'home', at: town.name, where: `at ${town.name}`, home: true, pin: { key: `town_${town.id}`, name: town.name, lon: town.lon, lat: town.lat, ...(town.kind === 'province' ? { prov: town.prov } : {}) }, ...(town.kind === 'province' ? { prov: town.prov } : {}), text: `At home at ${town.name}` };
    if (s.sflags.background === 'provincial') {
      // his province: where the levy that took him (or his father) found the house (as engine/iterVitae.ts lifeOf has it)
      const ranks = (s.player.journeys ?? []).find((j) => j.what === 'ranks');
      const pin = ranks ? placeAt(ranks.place, y) : undefined;
      const name = pin?.name ?? 'your province';
      return { kind: 'home', at: name, where: `in ${name}`, home: true, pin, prov: pin?.prov, text: `At home in ${name}` };
    }
    return { kind: 'home', at: 'Italy', where: 'in Italy', home: true, pin: ITALY_PIN, text: 'At home in Italy' };
  }
  if (s.flags.otium) return { ...rome, kind: 'home', at: 'the country', where: 'in the country', text: 'Retired to the country, out of public life' };
  return rome;
}

/** Rome's law reaches him: not a guest or an envoy at a foreign court, an exile beyond the frontier, nor the enemy's
 *  prisoner. No Roman magistrate summons a man elsewhere (R536). */
export function onRomanSoil(s: GameState): boolean {
  const p = placeOf(s);
  if (p.kind === 'court' || p.kind === 'prisoner' || p.kind === 'embassy' || p.kind === 'wedding') return false;
  return !(p.power ?? p.pin?.power) || !!(p.prov ?? p.pin?.prov);
}

/** The line under the date: what he is doing and where, and since or until when ("At Petra, guest of King Aretas III,
 *  since March 62 BC"; "Military tribune with Q. Fabius in Hispania Citerior, until the end of 136 BC"); '' in Rome. */
export function placeLine(s: GameState): string {
  const p = placeOf(s);
  if (!p.text || s.pending[0]?.eventId === 'debt_gate') return ''; // his baggage is loaded, and he is still in Rome (R835)
  const sinceFirst = p.kind === 'court' || p.kind === 'exile' || p.kind === 'camp' || p.kind === 'prisoner';
  const tail = p.note ?? (sinceFirst && p.since && !(p.kind === 'exile' && p.until) /* the day he may go home is what he counts (R839) */ ? `since ${dateLabel(p.since)}` : p.until ? untilText(p.until) : p.since ? `since ${dateLabel(p.since)}` : '');
  return tail ? `${p.text}, ${tail}` : p.text;
}

/** The course abroad he is studying where he is now: at his school's city, or in exile in that city (or withdrawn where
 *  he pleased); undefined when he is not there. Pure. */
export function studyingAt(s: GameState): CourseDef | undefined {
  const c = courseAbroad(s);
  if (!c) return undefined;
  const p = placeOf(s);
  return p.kind === 'school' || (p.kind === 'exile' && p.course === c.id) ? c : undefined;
}
