// Who can be standing in front of you (round 537): the one answer to "is this man alive, free, no enemy of the state,
// and in Rome this month?", for every scene, picker and visit that sets a named man in the city. Before it each part of
// the game asked its own question or none, and Catiline kept his morning salutatio in Rome after he had left for his
// army, Vespasian received there from Judaea, and Diocletian from Nicomedia.
//
// It reads, in this order: whether he lives; an exile or a flight (engine/timeline.ts); the emperors' journeys and courts
// (data/itinera.ts) for the man on the throne; the famous men's dated absences (data/whereabouts.ts); then what this
// game itself has made of him, a governor, a general in the field, one of your own legates (engine/provstate.ts).
//
// The scenes themselves are listed in engine/truthGate.ts. Pure: no dice, and no event-registering imports.
import type { GameState, Person } from './types';
import { ITINERA, awayInYear, caesarAwayAt, ymIndex } from '../data/itinera';
import { ROMAN_VISITS, WHEREABOUTS, WITH_POMPEY, type Absence } from '../data/whereabouts';
import { inTheField, npcGovernors } from './provstate';
import { viaAway } from './viaState';
import { caesarLost, caesarsWar, hasFled, idesCame, offScript, offScriptRuler } from './timeline';
import { age, byFamily, wearsPurple } from './util';
import { imperialNames } from './factionNames';

/** From this year the emperors kept their courts at Nicomedia, Treveri, Milan or Constantinople, and came to Rome only
 *  for a festival (data/whereabouts.ts ROMAN_VISITS); Maxentius alone lived there. */
export const LATE_COURT = 285;

/** Offices that keep a man in the city while he holds them. */
const CITY_OFFICES = new Set(['consul', 'praetor', 'aedile', 'curule_aedile', 'plebeian_aedile', 'tribune_plebs', 'censor', 'quaestor']);

/** His key in the lists: the famous man's own, or a scenario's man known by his name (Galba, Nero). */
export function keyOf(s: GameState, p: Person): string | undefined {
  if (p.hist) return p.hist;
  if (p.praenomen === 'Nero' && p.nomen === 'Claudius') return 'nero_f';
  if (p.cognomen === 'Galba' && (p.id === s.princepsId || p.nomen === 'Sulpicius') && s.year >= 60 && s.year <= 70) return 'galba';
  return undefined;
}
const within = (t: number, from: [number, number], to: [number, number]): boolean => t >= ymIndex(...from) && t <= ymIndex(...to);
/** On one of his dated returns to Rome. */
export const visitsRome = (year: number, month: number, key: string | undefined): boolean => !!key && !!ROMAN_VISITS[key]?.some(([a, b]) => within(ymIndex(year, month), a, b));

/** The row of data/whereabouts.ts he is on this month, as far as this game has kept to history with him. */
function rowOf(s: GameState, p: Person, key: string): Absence | undefined {
  if (offScript(s, key) !== undefined) return undefined;
  // what took them abroad in these years was Caesar, and then his murder: not in a game where he lost his war (R584)
  if ((key === 'brutus' || key === 'antony' || key === 'octavian') && s.year >= -46 && s.year <= -30 && (caesarLost(s) || (s.year > -44 && !idesCame(s)))) return undefined;
  const t = ymIndex(s.year, s.month);
  const row = WHEREABOUTS[key]?.find((r) => within(t, r.from, r.to));
  if (!row) return undefined;
  if (!row.duty && p.currentOffice && CITY_OFFICES.has(p.currentOffice)) return undefined;
  return row;
}

/** Where the man on the throne is if not in Rome, as a phrase ("at Nicomedia"); undefined while he is there. */
export function caesarAwayNow(s: GameState, pr: Person): string | undefined {
  const h = keyOf(s, pr), y = s.year;
  if (visitsRome(y, s.month, h)) return undefined;
  const at = h ? caesarAwayAt(y, s.month, h) : undefined;
  if (at) return at;
  if (h === 'galba' && y === 68 && s.month < 9) return s.month < 6 ? 'in Spain' : 'on the road from Spain';
  if (y >= LATE_COURT) return h === 'maxentius' || h === 'maxentius_y' ? undefined : 'at his court far from Rome';
  const row = h && offScriptRuler(s)?.id !== pr.id ? rowOf(s, pr, h) : undefined;
  if (row) return row.at;
  if (h === 'maximinus') return 'in his camp on the frontier'; // he never came to Rome (Herodian 7.1-8)
  if (h === 'trajan_f' && y >= 114) return 'in the East';
  if (h === 'severus' && (y >= 198 && y <= 201)) return 'in the East';
  return undefined;
}
/** Caesar is in Rome this month. */
export const caesarInRome = (s: GameState, pr: Person): boolean => pr.alive && caesarAwayNow(s, pr) === undefined;

/** Late emperors and their colleagues keep to their courts whether or not the game has them on the throne. */
const COURTS_AWAY = new Set(['galerius', 'constantius', 'licinius', 'constantine', 'constantine_y', 'constantius_ii', 'constans', 'magnentius', 'diocletian', 'diocletian_r', 'julian', 'jovian', 'valentinian', 'gratian', 'valentinian_ii', 'maximus_e', 'eugenius', 'theodosius', 'honorius', 'johannes', 'valentinian_iii']);

/** He leads the legions against Rome in a civil war that is not yet decided. */
const marching = (s: GameState, p: Person): boolean => s.era === 'civil_war' && s.sflags.cwRebel === p.id && s.princepsId !== p.id;

/** Why he cannot be met in Rome this month, as a phrase ("in exile", "governing Asia", "at Nicomedia"); undefined when he
 *  is there. A dead man is "dead". The player's own whereabouts are engine/place.ts's. */
export function awayFromRome(s: GameState, p: Person): string | undefined {
  if (!p.alive) return 'dead';
  if (p.exiled || (p.hist && hasFled(s, p.hist))) return 'in exile';
  if (marching(s, p)) return 'in arms, on the march';
  const key = keyOf(s, p);
  if (p.id === s.princepsId) return caesarAwayNow(s, p);
  // he laid the purple down and went home: Diocletian grew cabbages at Spalatum, and was not seen at Rome again
  if (p.id === s.sflags.retiredPrinceps) return key?.startsWith('diocletian') ? 'in his palace at Spalatum' : 'in retirement, far from Rome';
  if (key && !visitsRome(s.year, s.month, key)) {
    const row = rowOf(s, p, key);
    if (row) return row.at;
    if (COURTS_AWAY.has(key)) { const at = awayInYear(s.year, key); if (at) return at; }
    const t = ymIndex(s.year, s.month);
    const lead = offScript(s, key) === undefined && !(p.currentOffice && CITY_OFFICES.has(p.currentOffice)) ? ITINERA.find((it) => it.lead?.hist.includes(key) && t >= ymIndex(...it.from) && t < ymIndex(...it.to)) : undefined;
    if (lead) return 'with his army';
  }
  if (!key && s.year >= -49 && s.year <= -46 && caesarsWar(s)) {
    const row = WITH_POMPEY[`${p.praenomen}|${p.nomen}|${p.cognomen ?? ''}`], t = ymIndex(s.year, s.month);
    if (row && t >= ymIndex(...row.from) && t <= ymIndex(...row.to) && s.year - p.birthYear >= 35 && p.senator) return row.at; // not a young man of the name
  }
  if (inTheField(s, p.id)) {
    const governs = Object.values(npcGovernors(s)).some((g) => g.id === p.id);
    // under the emperors a consul's work is at Rome: he goes to a province after his year, and not in it (R848)
    if (governs && p.currentOffice === 'consul' && s.year >= -26 && imperialNames(s)) return undefined;
    return governs ? 'governing a province' : 'in the field';
  }
  return p.familyId === s.playerFamilyId ? viaAway(p) : undefined; // a son with a general, or on a staff (R872)
}
/** Alive, free and in Rome this month: he can receive you, dine with you, stand beside you in the Forum. */
export const inRomeNow = (s: GameState, p: Person | undefined): boolean => !!p && awayFromRome(s, p) === undefined;

/** In arms against the state, or declared its enemy: he has no friends in Rome who will own to it, no visits from decent
 *  men and no public funeral. A man killed as one stays one. */
export function stateEnemy(s: GameState, p: Person): boolean {
  if ((s.sflags.pretender === p.id && s.princepsId !== p.id) || marching(s, p)) return true;
  const key = p.hist;
  if (!key || offScript(s, key) !== undefined) return false;
  const t = ymIndex(s.year, s.month);
  return !!WHEREABOUTS[key]?.some((r) => r.foe && t >= ymIndex(...r.from) && t <= ymIndex(r.to[0] + 1, r.to[1]));
}

/** The man who speaks and dines for a house in Rome this month: the greatest of its men who is there and wears no purple;
 *  undefined when all of them are away. */
export function houseManInRome(s: GameState, familyId: string | undefined): Person | undefined {
  const f = familyId ? s.families[familyId] : undefined;
  if (!f) return undefined;
  let best: Person | undefined;
  for (const p of byFamily(s)[f.id] ?? []) {
    if (p.familyId !== f.id || !p.alive || p.gender !== 'm' || p.exiled || age(s, p) < 20 || (best && best.dignitas >= p.dignitas)) continue;
    if (!wearsPurple(s, p) && inRomeNow(s, p) && !stateEnemy(s, p)) best = p;
  }
  return best;
}

/** The chief priests who are not among the game's men, by years: while one of them holds the office it is not vacant, and
 *  the tribes choose nobody. L. Cornelius Lentulus Caudinus to 213 BC (Livy 22.10, 25.2), Q. Mucius Scaevola's
 *  predecessor Cn. Domitius Ahenobarbus and Scaevola himself, killed in 82 (Livy, Periochae 67, 86), Q. Metellus Pius to
 *  63 (Dio 37.37). Caesar's election that year is told in engine/onTheDay.ts. */
const HELD_BY: [from: number, to: number][] = [[-221, -214], [-103, -83], [-81, -64]];
export const heldElsewhere = (s: GameState): boolean => HELD_BY.some(([a, b]) => s.year >= a && s.year <= b) || (s.year === -63 && s.month < 7);
