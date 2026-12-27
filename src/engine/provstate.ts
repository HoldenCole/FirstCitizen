// Province state helpers with no heavy imports, so saves and the UI can use them freely.
import { thisMove } from './memo';
import { magYear } from './romanYear';
import type { Command, GameState, Person, ProvinceState } from './types';
import { clamp } from './rng';
import { log, yearsBetween } from './util';
import { passedIn } from './fastiPassed';
import { sullaTakesNoProvince } from './sullaAway';
import { WHEREABOUTS } from '../data/whereabouts';
import { apartKey, obeysRome } from './galliae';
import { PROVINCES, isRomanIn, joinedToItaly, type ProvinceDef } from '../data/world';

export function provState(s: GameState, id: string): ProvinceState {
  if (!s.provinces) s.provinces = {};
  let p = s.provinces[id];
  if (!p) {
    const w = PROVINCES[id]?.wealth ?? 8000;
    p = { prosperity: Math.round(35 + w / 500), unrest: Math.round(20 + (PROVINCES[id]?.warRisk ?? 0.1) * 100), publicani: 40, rep: 0, works: [], governed: [] };
    s.provinces[id] = p;
  }
  return p;
}

/** Last year's praetors and consuls go out to the provinces; this pairs them up deterministically. */
const govCache = new WeakMap<GameState, { key: string; value: Record<string, Person> }>();

export function npcGovernors(s: GameState): Record<string, Person> {
  const key = `${thisMove()}:${apartKey(s)}:${magYear(s)}:${s.princepsId ?? ''}:${s.player.command?.province ?? ''}:${s.world.wars.some((w) => PROVINCES[w.province]?.theatre) ? 'T' : ''}:${SENT.filter((x) => x.month !== undefined && x.from === s.year && s.month >= x.month).length}`;
  const hit = govCache.get(s);
  if (hit && hit.key === key && Object.values(hit.value).every((p) => p.alive)) return hit.value;
  const value = computeGovernors(s);
  govCache.set(s, { key, value });
  return value;
}

/** Years a general handed over to the enemy for his treaty is given no army or province. (Mancinus of 137 BC came home
 *  with his citizenship in question, and held no magistracy until long after.) */
export const HANDED_OVER_YEARS = 10;
export const handOver = (s: GameState, id: string): void => { s.flags[`handedOver_${id}`] = s.year; };
const noCommand = (s: GameState, id: string): boolean => { const y = s.flags[`handedOver_${id}`]; return y !== undefined && yearsBetween(y, s.year) < HANDED_OVER_YEARS; };

/** The generals history sent to a war of the game, by province and year, each known by the consulship that sent him: the
 *  man goes himself in his consul's year and stays while he is listed. Numantia: Appian, Iberica 76-84 (Pompeius,
 *  Popillius Laenas, Mancinus, Lepidus Porcina, Piso, Aemilianus); Brutus in the west, 71-73. Italy against Hannibal:
 *  Livy 21.51-56 (Longus), 22.3-7 (Flaminius), 22.8 (Fabius), 22.35-49 (Varro and Paullus). Sicily: Marcellus, Livy
 *  24.21-25.40. Asia: Sulla, Appian, Mithridatic Wars 22-60. Italy against Spartacus: Crassus, praetor in 73, from the
 *  autumn of 72 (Plutarch, Crassus 10). Syria: Crassus (Dio 40.12-27) and Bibulus, Cilicia: Cicero (Letters to Friends
 *  15.1-4). `praetor`: known by that office instead; `month`: he came in that month of `from`. */
const SENT: { province: string; from: number; to: number; nomen: string; cognomen?: string; consul?: number; praetor?: number; month?: number }[] = [
  { province: 'sicilia', from: -213, to: -211, nomen: 'Claudius', cognomen: 'Marcellus', consul: -214 },
  { province: 'asia', from: -87, to: -84, nomen: 'Cornelius', cognomen: 'Sulla', consul: -88 },
  { province: 'italia', from: -72, to: -71, month: 8, nomen: 'Licinius', cognomen: 'Crassus', praetor: -73 },
  // Gabinius in Syria (Dio 39.55-59; Josephus, Jewish Antiquities 14.82-104), Piso in Macedonia (Cicero, Against Piso),
  // Spinther and then Appius Claudius in Cilicia (Cicero, Letters to Friends 1 and 3)
  { province: 'syria', from: -57, to: -55, nomen: 'Gabinius', consul: -58 },
  { province: 'macedonia', from: -57, to: -56, nomen: 'Calpurnius', cognomen: 'Piso Caesoninus', consul: -58 },
  { province: 'cilicia', from: -56, to: -54, nomen: 'Cornelius', cognomen: 'Lentulus Spinther', consul: -57 },
  { province: 'cilicia', from: -53, to: -52, nomen: 'Claudius', cognomen: 'Pulcher', consul: -54 },
  { province: 'syria', from: -54, to: -53, nomen: 'Licinius', cognomen: 'Crassus', consul: -55 },
  { province: 'cilicia', from: -51, to: -50, nomen: 'Tullius', cognomen: 'Cicero', consul: -63 },
  { province: 'syria', from: -51, to: -50, nomen: 'Calpurnius', cognomen: 'Bibulus', consul: -59 },
  { province: 'italia', from: -218, to: -218, nomen: 'Sempronius', cognomen: 'Longus', consul: -218 },
  { province: 'italia', from: -217, to: -217, nomen: 'Flaminius', consul: -217 },
  { province: 'italia', from: -217, to: -217, nomen: 'Fabius', cognomen: 'Maximus', consul: -233 },
  { province: 'italia', from: -216, to: -216, nomen: 'Terentius', cognomen: 'Varro', consul: -216 },
  { province: 'hispania_citerior', from: -140, to: -140, nomen: 'Pompeius', consul: -141 },
  { province: 'hispania_citerior', from: -139, to: -138, nomen: 'Popillius', cognomen: 'Laenas', consul: -139 },
  { province: 'hispania_citerior', from: -137, to: -137, nomen: 'Hostilius', cognomen: 'Mancinus', consul: -137 },
  { province: 'hispania_citerior', from: -136, to: -136, nomen: 'Aemilius', cognomen: 'Lepidus Porcina', consul: -137 },
  { province: 'hispania_citerior', from: -135, to: -135, nomen: 'Calpurnius', cognomen: 'Piso', consul: -135 },
  { province: 'hispania_citerior', from: -134, to: -133, nomen: 'Cornelius', cognomen: 'Scipio Aemilianus', consul: -134 },
  // Eunus' war: Orosius 5.9.6; Livy, Summary 56-59; Diodorus 34/35.2.20-23. Aristonicus' war: Strabo 14.1.38; Livy, Summary 59
  { province: 'sicilia', from: -134, to: -134, nomen: 'Fulvius', cognomen: 'Flaccus', consul: -134 },
  { province: 'sicilia', from: -133, to: -133, nomen: 'Calpurnius', cognomen: 'Piso Frugi', consul: -133 },
  { province: 'sicilia', from: -132, to: -131, nomen: 'Rupilius', consul: -132 },
  { province: 'asia', from: -131, to: -130, nomen: 'Licinius', cognomen: 'Crassus Mucianus', consul: -131 },
  { province: 'asia', from: -130, to: -130, nomen: 'Perperna', consul: -130 },
  { province: 'asia', from: -129, to: -126, nomen: 'Aquillius', consul: -129 },
  // Caesar went out in March 58 BC and kept the command through 50 (Caesar, Gallic War 1.7, 8.49-52)
  { province: 'gallia_transalpina', from: -58, to: -50, nomen: 'Julius', cognomen: 'Caesar', consul: -59 },
  { province: 'hispania_ulterior', from: -138, to: -136, nomen: 'Junius', cognomen: 'Brutus', consul: -138 },
];
function sent(s: GameState, provId: string): Person | undefined {
  // the consul who swore a treaty has his army until his year is out; the day at the enemy's gate comes after it
  const barred = (id: string, x: { consul?: number }): boolean => noCommand(s, id) && !(x.consul === s.year && s.flags[`handedOver_${id}`] === s.year);
  const year = magYear(s); // a general holds his army until the magistrates' year turns (engine/romanYear.ts)
  for (const x of SENT) {
    if (x.province !== provId || year < x.from || year > x.to || (x.month !== undefined && year === x.from && s.month < x.month)) continue;
    const p = Object.values(s.people).find((q) => q.alive && !q.exiled && q.id !== s.playerId && q.nomen === x.nomen && (x.cognomen === undefined || q.cognomen === x.cognomen) && q.offices.some((o) => (x.praetor !== undefined ? o.office === 'praetor' && o.year === x.praetor : o.office === 'consul' && o.year === x.consul)) && !barred(q.id, x));
    if (p) return p;
    // another man sat in that consul's chair here, and the command went with it (engine/fastiPassed.ts)
    const lost = x.consul !== undefined ? passedIn(s, x.consul).find((y) => { const [, nomen, cog] = y.name.split('|'); return nomen === x.nomen && (x.cognomen === undefined || cog === x.cognomen); }) : undefined;
    const in_ = lost && s.people[lost.holder];
    if (in_?.alive && !in_.exiled && in_.id !== s.playerId && !barred(in_.id, x)) return in_;
  }
  return undefined;
}

/** His own history has him in one place for this whole year (data/whereabouts.ts), as far as this game has kept to it with
 *  him: he draws no other province by lot. */
function placedElsewhere(s: GameState, p: Person): boolean {
  if (!p.hist || s.sflags[`tl_off_${p.hist}`] !== undefined) return false;
  const t = magYear(s) * 12 + 6; // the summer, when a governor is in his province
  return !!WHEREABOUTS[p.hist]?.some((r) => t >= r.from[0] * 12 + r.from[1] && t <= r.to[0] * 12 + r.to[1]);
}

/** What Maxentius held from Rome, 306 to 312: Italy, the islands and Africa. The governors of the rest were sent by Constantine
 *  and the emperors of the East. */
const MAXENTIUS_HAD = new Set(['italia', 'gallia_cisalpina', 'sicilia', 'sardinia', 'africa']);
const anothersNow = (s: GameState, prov: string): boolean => !!s.princepsId && s.people[s.princepsId]?.hist === 'maxentius' && !MAXENTIUS_HAD.has(prov) && !s.world.wars.some((w) => w.province === prov);

function computeGovernors(s: GameState): Record<string, Person> {
  const last = magYear(s) - 1; // the men whose year of office is over
  const active = Object.values(PROVINCES).filter((p) => provinceActive(s, p) && !anothersNow(s, p.id) && !(p.id === 'aegyptus' && s.year < 284) && // a knight governs Egypt, and no senator (engine/galliae.ts senatorsShut, R835)
     !joinedToItaly(p.id, s.year) && p.id !== s.player.command?.province);
  const out: Record<string, Person> = {};
  for (const p of active) { const g = sent(s, p.id); if (g) out[p.id] = g; }
  const gone = new Set(Object.values(out).map((p) => p.id));
  // the consul of 140 went to no province that history knows
  // nor did Cato, praetor in 54, until the civil war
  if (s.year >= -54 && s.year <= -50) for (const p of Object.values(s.people)) if (p.hist === 'cato') gone.add(p.id);
  // Fabius came home from his dictatorship and stayed there (Livy 22.31, 22.40)
  if (s.year === -216) for (const p of Object.values(s.people)) if (p.hist === 'fabius') gone.add(p.id);
  if (s.year === -139) for (const p of Object.values(s.people)) if (p.hist === 'laelius') gone.add(p.id);
  const men = Object.values(s.people)
    .filter((p) => p.alive && !p.exiled && p.id !== s.playerId && p.id !== s.princepsId && !gone.has(p.id) && p.currentOffice !== 'censor' && !noCommand(s, p.id) && !sullaTakesNoProvince(s, p) && !placedElsewhere(s, p) && p.offices.some((o) => (o.office === 'consul' || o.office === 'praetor') && o.year === last)) // a sitting censor stays in Rome to take the census
    .sort((a, b) => Number(b.offices.some((o) => o.office === 'consul' && o.year === last)) - Number(a.offices.some((o) => o.office === 'consul' && o.year === last)) || (a.id < b.id ? -1 : 1));
  const consular = active.filter((p) => p.consular);
  const rest = active.filter((p) => !p.consular);
  const order = [...consular, ...rest].filter((p) => !out[p.id]);
  order.forEach((p, i) => { if (men[i]) out[p.id] = men[i]; });
  return out;
}

/** Roman this year, and for a theatre of war (Italy), only while a war is fought there. */
export function provinceActive(s: GameState, p: ProvinceDef): boolean {
  if (p.armies !== undefined && s.year < p.from) return s.year >= p.armies && s.world.wars.some((w) => w.province === p.id);
  return isRomanIn(p, s.year) && obeysRome(s, p.id) && (!p.theatre || s.world.wars.some((w) => w.province === p.id));
}

export function governorOf(s: GameState, provId: string): Person | undefined {
  return npcGovernors(s)[provId];
}

/** Away from Rome on service this year: a governor, a general in the field, or one of your own legates. */
export function inTheField(s: GameState, id: string): boolean {
  return Object.values(npcGovernors(s)).some((p) => p.id === id) || s.world.wars.some((w) => w.commanderId === id)
    || !!s.player.command?.staff?.includes(id) || s.player.staffPost?.governorId === id;
}

/** You refused the man whose legions rose in your province, and he keeps you under guard until the war is decided
 *  (engine/eraEvents.ts tl_rising): no cohorts and no general's place for you while it lasts. */
export function heldByRising(s: GameState): boolean {
  const by = s.sflags.risingHeld;
  return !!by && !!s.people[by]?.alive && s.princepsId !== by && s.player.staffPost?.governorId === by;
}

const PROSPERITY_WORDS = ['ruined', 'impoverished', 'struggling', 'steady', 'prosperous', 'flourishing'];
export function prosperityWord(v: number): string {
  return PROSPERITY_WORDS[Math.max(0, Math.min(5, Math.floor(v / 17)))];
}

/** When a command ends: the province remembers you. Patronage for the good, accusers for the bad. */
export function recordHomecoming(s: GameState, cmd: Command): void {
  const ps = provState(s, cmd.province);
  const name = PROVINCES[cmd.province]?.name ?? cmd.province;
  if (ps.rep >= 45 && !ps.patron) {
    ps.patron = true;
    // one honour, one scene: if their envoys were on the road with a tablet (patronCity.ts), this is what they bring
    if (s.pending.some((e) => e.eventId === 'patron_city' && e.ctx.prov === cmd.province)) {
      s.pending = s.pending.filter((e) => e.eventId !== 'patron_city' || e.ctx.prov !== cmd.province);
      s.sflags.patronOf ??= cmd.province;
    }
    s.pending.push({ eventId: 'province_patron', ctx: { province: cmd.province } });
  } else if (ps.rep <= -30) {
    s.player.repetundaeRisk += Math.round(-ps.rep / 2);
    log(s, `An embassy from ${name} follows you to Rome, carrying complaints against your government.`, 'bad');
  }
  if (ps.rep >= 45 || ps.rep <= -30) s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: the province of ${name} remembered its governor ${ps.rep >= 45 ? 'as its patron' : 'with hatred'}.`);
  ps.rep = clamp(Math.round(ps.rep * 0.8), -100, 100);
}
