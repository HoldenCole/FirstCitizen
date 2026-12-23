// Caesar's road (Round 460): when the reigning Caesar leaves Rome on a dated journey or war (data/itinera.ts), a man in
// his favour is asked to go with him as one of his companions (comites). He goes, stays, or sends a grown son; on the
// road he meets the courts and frontiers Caesar visits, each stop a scene of three choices; and he comes home at the
// journey's end. Caesar's companions ate at his table and travelled at his cost, and Tiberius gave them nothing more
// (Suetonius, Tiberius 46); his council sat wherever he was, as Trajan's did at Centum Cellae (Pliny, Letters 6.31).
//
// Who is asked: the rule of colloquia.ts withCaesar (25 or more, not in exile, Caesar's opinion 20 or more or his
// friendship; from Rome a senator, from a post a man serving in a province on the road), and free to go: no candidacy,
// no office held in Rome, no trial pending, no embassy, not in the ranks. Never under the Republic, never when the
// player is Caesar (court.ts reigningPrinceps). Each leg asks once in a game. The man who goes is away from Rome
// (s.player.inRome false, as an envoy is in abroad.ts) until the leg's `home` month, or until Caesar dies, he is
// exiled, or he is given a post; a man who joined from his post stays on it. The road's dangers (a storm on the
// crossing out, fever in the camps, an ambush) fall at their stated odds. A son sent in his place earns his own name.
//
// The stops (sources in the comments by each scene):
// - 20 BC: the eagles of Carrhae come back from Phraates (Dio 54.8.1–3; Res Gestae 29; Suetonius, Tiberius 9.1; Horace,
//   Odes 3.5.5–12); Herod and the Gadarenes before Augustus in Syria (Josephus, Antiquities 15.354–360); the Indian
//   envoys at Daphne (Strabo 15.1.73; Dio 54.9.8–10), and Zarmarus' pyre at Athens in 19 BC.
// - AD 66–67: no one leaves Nero's theatre, and Vespasian dozes (Suetonius, Nero 23.2, Vespasian 4.4, 14); Corbulo at
//   Cenchreae (Dio 63.17.5–6); the freedom of Greece and the canal (Suetonius, Nero 19.2, 24.1–2; Josephus, Jewish War
//   3.540; Pausanias 7.17.3).
// - AD 102: Fuscus' standard found in the mountain forts, and the king's sister taken (Dio 68.9.3–4); Decebalus on his
//   knees before the tribunal (Dio 68.9.4–7).
// - AD 105: the deserters sent to kill Trajan in Moesia (Dio 68.11.3; Eutropius 8.5 for his open door); the price of
//   Longinus (Dio 68.12).
// - AD 113–116: Osroes' envoys at Athens (Dio 68.17.2–3); the kings at Satala (Dio 68.18–19; Eutropius 8.3); Abgar and
//   Arbandes at Edessa (Dio 68.21); the earthquake at Antioch (Dio 68.24–25); Alexander's room at Babylon and the
//   revolt (Dio 68.30).
// - AD 121–122: Hadrian's discipline and the palisade, a king for the Germans (Historia Augusta, Hadrian 10.2–11.1,
//   12.6–7; Dio 69.9.4); the wall in Britain, and Suetonius and Septicius dismissed (Historia Augusta, Hadrian 11.2–3).
// - AD 130: the lion hunt in the Libyan desert (Athenaeus 15.677d–f); Antinous in the Nile (Dio 69.11.2–4; Historia
//   Augusta, Hadrian 14.5–7).
// - AD 171–172: the embassies at Carnuntum, Battarius and Tarbus, the Quadi's captives (Dio 72.11, 72.13); the rain in
//   the country of the Quadi (Dio 72.8–10).
// - AD 179–180: the Quadi try to go to the Semnones (Dio 72.20); the Iazyges' terms (Dio 72.19); Commodus goes home
//   (Herodian 1.6; Dio 73.1–2).
// - AD 198–199: Ctesiphon sacked (Dio 75.9.3–5); the second siege of Hatra (Dio 75.10–12; Herodian 3.9).
// - AD 209: Caledonia (Dio 76.13); the drawn sword (Dio 76.14.3–7); the Caledonian's wife (Dio 76.16.5).
// - AD 272: Tyana and Apollonius (Historia Augusta, Aurelian 22.5–24.9); the queen's answer at Palmyra (Aurelian
//   26–28; Zosimus 1.54–55).
// The days other modules tell on the same roads (Samos, Elegeia, the Ocean, Parthamaspates, Osroes, the kings in
// Cappadocia, Jerusalem, Zanticus, Emesa) are listed as `met` stops in data/itinera.ts and keep their own rules.
//
// Round 490 carries the road to every start: legs led by a man who is not the reigning Caesar (Scipio in Spain and
// Africa, Scipio before Numantia, Pompey in the East, Caesar in Egypt, Titus from Jerusalem, Constantine on the march
// to Rome: `lead` in data/itinera.ts, alive and in power by LEAD_OK), and a young man's way in: a man of 16 to 30 not
// yet in the Senate goes in a kinsman's or friend's train if the general takes him, at stated odds (comes_contubernium),
// as Agricola went with Suetonius Paulinus (Tacitus, Agricola 5.1). A general's friends are asked by his own regard
// (opinion 20 or more, or attachment to him: dynastState.ts dynastOf), as Caesar's are by his. The scenes of those legs
// are engine/comitatusDuces.ts, which fills the registries below (HOLDS, CALL, OUT, LEAD_OK).
//
// State: sflags cmIter (the leg he is on), cmWho (the head of the house who went), cmCaesar / cmCaesarId (Caesar's
// name and person then), cmSon / cmSonIter (a son sent), cmd_<scene> ("choice|personId", for the echoes); flags
// cmFrom / cmSonFrom (month set out, monthsPlayed), cmPost (joined from his post), cmPeril (the month the road's
// dangers fall), cmAsk_<leg> and cmOut_<leg> (once a game), each stop's event id (once a game), cme_<scene> (an echo
// told), cmYoung (he went as a young man in a kinsman's train). The life map (engine/iterVitae.ts noteJourney, kind
// 'comes') marks where he joined Caesar and each court or frontier met on the road.
import { fieldBar } from './oldAgeState';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ITINERA, caesarAway, iterAt, ymIndex, type Iter, type IterStop, type YM } from '../data/itinera';
import { POWER_DEFS, powerExists } from '../data/powers';
import { FOREIGN_NEWS } from '../data/foreignNews';
import { provinceNameIn } from '../data/world';
import { atWarWithRome, foreignOf, rulerNow } from './foreignState';
import { footingNow } from './paxSenatus';
import { reigningPrinceps } from './court';
import { caesarName } from './convivaCaesar';
import { COLQ, trajanTook, withCaesar } from './colloquia';
import { beatDue } from './histwars';
import { dayStands } from '../data/histwars';
import { exterus, knowExterus, noteExterus } from './exteri';
import { noteJourney } from './iterVitae';
import { dateLabel } from './place';
import { addOpinion, age, log, player, rankOf, shortName, yearLabel, yearsBetween } from './util';
import { greatKinsman, ofStanding, wellBorn } from './station';
import { chance, clamp } from './rng';
import { triumphPending } from './triumphState';
import * as fx from './effects';
import { postedAway } from './exsiliumState';

// Where Rome won Carrhae in this game (Round 495, data/histwars.ts dayStands), the standards Phraates gave back in 20 BC
// are those Decidius Saxa lost in 40 BC and those of Antony's legions in Media in 36 BC (Augustus, Res Gestae 29; Dio
// 48.25, 49.25-26, 54.8), and the prisoners who stayed have lived in Parthia sixteen years, not thirty (R506)
const carrhaeWon = (s: GameState) => dayStands(s, 'carrhae', 'carrhae') === 'other';
const sgYears = (s: GameState) => (carrhaeWon(s) ? 'sixteen' : 'thirty');
const sgOf = (s: GameState) => (carrhaeWon(s) ? 'Media' : 'Carrhae');

// ————— the numbers the hints state —————

export const COMES = {
  // the invitation
  goOp: 6, stayOp: -3, sonOp: 3, train: 1000, homeDig: 3, sonDig: 5, sonAge: 18,
  // the road: the storm on the crossing out, fever in the camps, an ambush (each at the leg's own odds)
  storm: -8, fever: -12, feverStress: 5, ambush: -15,
  // the eagles, 20 BC
  sgOldRegard: 6, sgOldCaesar: -3, sgRiverDig: 4, sgRiverCaesar: 3, sgRiverStress: 2,
  sgTempleDc: 13, sgTempleCaesar: 6, sgTempleDig: 3, sgTempleFailDig: -1,
  // Herod and the Gadarenes, 20 BC
  heGadDig: 3, heGadRegard: -8, heGadCaesar: -4, heKingRegard: 8, heKingCaesar: 2, heKingDig: -2, heWatchStress: -2,
  // the Indian envoys, 20 BC
  inSitRegard: 8, inTigerCaesar: 4, inTigerStress: 3, inTigerOdds: 0.1, inTigerHealth: -15,
  inLetterDc: 13, inLetterCaesar: 4, inLetterRegard: 6, inLetterDig: 2, inLetterFailDig: -1,
  // Nero's theatre, AD 66
  thWakeOdds: 0.2, thWakeCaesar: -4, thWakeStress: 2, thVespasian: 8, thClapCaesar: 5, thClapStress: 4, thClapDig: -2,
  thSlipOdds: 0.35, thSlipCaesar: -8, thSlipDig: -3, thSlipStress: -5,
  // Corbulo, AD 67
  coWarnOdds: 0.4, coWarnCaesar: -15, coWarnStress: 10, coWarnDig: 3, coQuayCaesar: 4, coQuayStress: 6, coQuayDig: -3,
  coBodyCaesar: -3, coBodyDig: 3,
  // the Isthmus, AD 67
  isBasketCaesar: 5, isBasketHealth: -2, isStatueCost: 1500, isStatueDig: 4, isStatueOdds: 0.2, isStatueCaesar: -5,
  isTributeDc: 14, isTributeCaesar: 2, isTributeDig: 3, isTributeFailCaesar: -6,
  // Fuscus' standard, AD 102
  fsParadeCaesar: 4, fsParadeDig: 2, fsAskDc: 13, fsAskCaesar: 5, fsAskDig: 2, fsAskFailStress: 3,
  fsSisterRegard: 6, fsSisterCaesar: -2,
  // the king on his knees, AD 102
  knHardCaesar: -3, knHardDig: 2, knTermsCaesar: 4, knTermsRegard: 4,
  knWatchDc: 13, knWatchCaesar: 3, knWatchDig: 3, knWatchFailStress: 2,
  // the deserters, AD 105
  dsHuntDc: 13, dsHuntCaesar: 6, dsHuntDig: 3, dsHuntFailStress: 4, dsDoorCaesar: -3, dsDoorDig: 2,
  dsWatchOdds: 0.2, dsWatchHealth: -12, dsWatchCaesar: 5,
  // the price of Longinus, AD 105
  lgAnswerCaesar: 4, lgAnswerDig: 2, lgPayCaesar: -5, lgPayRegard: 6,
  lgWordDc: 14, lgWordCaesar: 3, lgWordDig: 3, lgWordFailStress: 4,
  // Osroes' envoys at Athens, AD 113
  atDineRegard: 8, atDineOdds: 0.3, atDineCaesar: -6, atGiftsCaesar: -4, atGiftsRegard: 6,
  atDeedsCaesar: 5, atDeedsRegard: -5, atDeedsDig: 2,
  // the kings at Satala, AD 114
  saKingsRegard: 8, saKingsCaesar: 2, saScoutOdds: 0.15, saScoutHealth: -12, saScoutCaesar: 5, saScoutDig: 3,
  saCrownCaesar: -5, saCrownRegard: 8,
  // Edessa, AD 115
  edSpeakCaesar: 2, edSpeakDig: 2, edHorses: 3000, edHorsesOdds: 0.25, edHorsesCaesar: -5, edDanceStress: -4,
  // the earthquake, AD 115
  tmDigOdds: 0.2, tmDigHealth: -12, tmDigDig: 4, tmFindCaesar: 5, tmFindStress: 3, tmOwnStress: -3,
  // Babylon, AD 116
  baRideDc: 13, baRideDig: 5, baRideCaesar: 5, baRideFailHealth: -15, baRideFailDig: 1,
  baCrownCaesar: -4, baCrownRegard: 6, baCrownDig: 2, baSpareCaesar: -2, baSpareDig: 2, baSpareRegard: 4,
  // the palisade, AD 121
  liMarchDc: 12, liMarchCaesar: 6, liMarchFailHealth: -5, liMarchFailCaesar: 1, liKingRegard: 8, liKingCaesar: 2,
  liDiningCaesar: -5, liDiningDig: 3,
  // the wall, AD 122
  vaNorthOdds: 0.15, vaNorthHealth: -15, vaNorthDig: 3, vaNorthCaesar: 3, vaWarnOdds: 0.3, vaWarnCaesar: -6, vaWarnDig: 2,
  vaLineCaesar: 3,
  // the lion, AD 130
  leSpearDc: 13, leSpearCaesar: 6, leSpearDig: 4, leSpearFailHealth: -15, leSpearFailCaesar: 2, leHorsesCaesar: 1,
  leVerseCaesar: 4, leVerseDig: -1,
  // Antinous, AD 130
  niStarCaesar: 6, niStarDig: -3, niSilentCaesar: 3, niSilentStress: 3,
  niEpitaphDc: 13, niEpitaphCaesar: 5, niEpitaphDig: 2, niEpitaphFailCaesar: -2,
  // Carnuntum, AD 171
  caBoyRegard: 6, caBoyCaesar: 2, caMarketRegard: 8, caMarketCaesar: -4,
  caCountDc: 12, caCountCaesar: 5, caCountDig: 2, caCountFailStress: 4,
  // the rain, AD 172
  plHoldDc: 13, plHoldDig: 4, plHoldCaesar: 4, plHoldFailHealth: -10, plHermesCaesar: 3, plImpCaesar: 4, plImpDig: -1,
  // the Quadi and the Semnones, AD 179
  seRoadsOdds: 0.15, seRoadsHealth: -12, seRoadsCaesar: 5, seRoadsDig: 3, seGoRegard: 8, seGoCaesar: -5,
  sePastureDc: 13, sePastureRegard: 5, sePastureCaesar: 2, sePastureFailCaesar: -2,
  // the Iazyges, AD 179
  iaRoadRegard: 8, iaRoadCaesar: 1, iaClauseRegard: -8, iaClauseCaesar: 2, iaCaptCaesar: 4, iaCaptRegard: -3, iaCaptDig: 2,
  // Commodus, AD 180
  cmStayCaesar: -6, cmStayDig: 4, cmHomeCaesar: 6, cmHomeDig: -2,
  cmPeaceDc: 13, cmPeaceCaesar: 3, cmPeaceRegard: 6, cmPeaceDig: 2, cmPeaceFailCaesar: -2,
  // Ctesiphon, AD 198
  ctPlunder: 5000, ctPlunderDig: -2, ctPlunderRegard: -6, ctRansom: 1000, ctRansomRegard: 5, ctRansomDig: 2,
  ctArchiveDc: 13, ctArchiveCaesar: 5, ctArchiveDig: 2, ctArchiveFailStress: 4,
  // Hatra, AD 199
  haAssaultCaesar: -5, haAssaultDig: 3, haRecallCaesar: 4, haRecallDig: -1,
  haTruceOdds: 0.25, haTruceHealth: -15, haTruceCaesar: 3, haTruceDig: 2,
  // Caledonia, AD 209
  clForageOdds: 0.25, clForageHealth: -18, clForageDig: 3, clForageCaesar: 2, clWarnCaesar: 2, clWarnStress: 2,
  clLitterCaesar: 4, clLitterStress: 3,
  // the drawn sword, AD 209
  glToldCaesar: 5, glToldDig: 2, glToldLater: -15, glNothingCaesar: -2, glNothingLater: 6,
  glSpokeDc: 14, glSpokeCaesar: 2, glSpokeLater: 4, glSpokeFailCaesar: -4, glSpokeFailStress: 5,
  // Argentocoxus' wife, AD 209
  arLaughRegard: 6, arLaughDig: -1, arTermsDc: 13, arTermsRegard: 4, arTermsCaesar: 3, arTermsFailCaesar: -1,
  arNorthRegard: 4,
  // Tyana, AD 272
  tyDogsDc: 13, tyDogsCaesar: 5, tyDogsDig: 3, tyDogsFailCaesar: -2, tyHeraCaesar: -4, tyHeraDig: 2,
  tySilentCaesar: 1, tySilentStress: 2,
  // Palmyra, AD 272
  paBuyDc: 13, paBuyCaesar: 6, paBuyDig: 3, paBuyFailHealth: -10,
  paLetterOdds: 0.2, paLetterHealth: -15, paLetterRegard: 6, paLetterDig: 2,
  paTrenchDc: 12, paTrenchDig: 3, paTrenchCaesar: 3, paTrenchFailHealth: -12,
  // Round 490: a young man's way in, in a kinsman's train: his age, the odds the general takes him (more for a house of
  // standing, for a man he already regards, for one who brings his own horses), the cost of his small train
  youngMin: 16, youngMax: 30, youngBase: 0.45, youngDigAt: 30, youngDig: 0.15, youngFavour: 0.2, youngPay: 0.2,
  youngPayCost: 2000, youngTrain: 400, youngFailStress: 1, youngStayStress: -1,
} as const;
const N = COMES;

// ————— small words —————

const sg = (n: number): string => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number): string => (n < 0 ? `−${-n}` : `${n}`);
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const den = (n: number): string => `${n.toLocaleString('en-US')} denarii`;
const cap = (t: string): string => t.replace(/^./, (x) => x.toUpperCase());
const joinHint = (...parts: string[]): string => cap(parts.filter(Boolean).join('; ')) || 'Nothing changes';
const poss = (name: string): string => (name.endsWith('s') ? `${name}'` : `${name}'s`);
const now = (s: GameState): number => s.stats.monthsPlayed;
const tNow = (s: GameState): number => ymIndex(s.year, s.month);
/** "March 62 BC", with the month's name as the year knew it (Quintilis before 44 BC, Sextilis before 8 BC). */
const ymLabel = ([year, month]: YM): string => dateLabel({ year, month });
const check = (s: GameState, k: 'oratory' | 'martial' | 'intrigue' | 'stewardship' | 'learning', dc: number): string =>
  `${cap(k)} check (${pct(fx.checkChance(s, k, dc))})`;

const K = {
  iter: 'cmIter', who: 'cmWho', caesar: 'cmCaesar', caesarId: 'cmCaesarId', son: 'cmSon', sonIter: 'cmSonIter',
  from: 'cmFrom', post: 'cmPost', peril: 'cmPeril', sonFrom: 'cmSonFrom', young: 'cmYoung',
} as const;
const askKey = (it: Iter): string => `cmAsk_${it.id}`;
const outKey = (it: Iter): string => `cmOut_${it.id}`;

/** Nero of the AD 68 start has no history key, but he is Nero (as convivaCaesar.ts reads him). */
const histOf = (p?: Person): string | undefined => p?.hist ?? (p && p.praenomen === 'Nero' && p.nomen === 'Claudius' ? 'nero_f' : undefined);
/** Aurelian, whom the dinner table never needed; and the Caesars of Round 490's legs, by the names their friends used. */
const LATER: Record<string, string> = {
  aurelian: 'Aurelian', decius: 'Decius', valerian: 'Valerian', diocletian: 'Diocletian', constantine: 'Constantine',
};
function caesarOf(s: GameState): { pr?: Person; name: string } {
  const pr = reigningPrinceps(s);
  const h = histOf(pr);
  return { pr, name: (h && LATER[h]) || caesarName(s, pr) };
}
const cname = (s: GameState): string => caesarOf(s).name;

/** A man's opinion of you moves: the words, with the cap stated when it cannot move. */
function personOp(p: Person | undefined, name: string, d: number): string {
  if (!p || d === 0) return '';
  const before = p.opinion;
  addOpinion(p, d, 'what you did on his journey');
  const got = Math.round(p.opinion - before);
  if (got === 0) return `${poss(name)} opinion of you can ${d > 0 ? 'rise no higher' : 'fall no lower'} (${num(Math.round(p.opinion))})`;
  return `${poss(name)} opinion of you ${sg(got)}`;
}
function caesarOp(s: GameState, d: number): string {
  const { pr, name } = caesarOf(s);
  return personOp(pr, name, d);
}
const caesarHint = (s: GameState, d: number): string => `${poss(cname(s))} opinion of you ${sg(d)}`;

/** The court that minds what a companion does, by the power. */
const COURT: Record<string, string> = {
  parthia: 'the Parthian court', judaea: 'Herod\'s court', india: 'the Indian court', caucasus: 'the kings of the Caucasus',
  albania: 'the Albanian court',
  armenia: 'the Armenian court', germans: 'the German chiefs', caledonians: 'the Caledonian chiefs', sarmatians: 'the Iazyges',
  palmyra: 'the Palmyrene court', dacians: 'the Dacian court',
  // Round 490's legs
  iberians: 'the Spanish chiefs', numidia: 'the Numidian court', nabataeans: 'the Nabataean court', bosporus: 'the Bosporan court',
  ptolemies: 'the court of Alexandria', goths: 'the Gothic chiefs', persia: 'the Persian court',
};
export const stands = (s: GameState, id: string): boolean => { const d = POWER_DEFS[id]; return !!d && powerExists(d, s.year) && !s.foreign?.[id]?.gone; };
/** The court's regard for you moves, while its people stand: the words, with the value before and after. */
export function regard(s: GameState, power: string, d: number): string {
  if (!stands(s, power)) return '';
  const f = foreignOf(s, power);
  const before = Math.round(f.you ?? 0);
  f.you = clamp(before + d, -100, 100);
  return `${cap(poss(COURT[power] ?? POWER_DEFS[power].people))} regard for you ${sg(f.you - before)} (${num(before)} → ${num(f.you)})`;
}
export const regardHint = (s: GameState, power: string, d: number): string => {
  const nowR = Math.round(s.foreign?.[power]?.you ?? 0);
  return `${poss(COURT[power] ?? POWER_DEFS[power]?.people ?? 'their court')} regard for you ${sg(d)} (${num(nowR)} → ${num(clamp(nowR + d, -100, 100))})`;
};
/** The ruler who reigns there this year goes into the house's record, if the list names one. */
export function meetRuler(s: GameState, power: string, note: string): void {
  const r = rulerNow(s, power);
  if (r && stands(s, power)) knowExterus(s, power, r, 'king', { note });
}
const footing = (s: GameState, id: string): string => (POWER_DEFS[id] ? footingNow(s, POWER_DEFS[id]) : 'neutral');
const atWar = (s: GameState, id: string): boolean => atWarWithRome(s, id) || footing(s, id) === 'war';

/** What the house did, kept as "choice|personId" so an echo finds the man who did it (or his house). */
export const did = (s: GameState, scene: string, choice: string): void => { s.sflags[`cmd_${scene}`] = `${choice}|${s.playerId}`; };
export function doer(s: GameState, scene: string): { choice: string; who: string; self: boolean } | undefined {
  const [choice, id] = (s.sflags[`cmd_${scene}`] ?? '').split('|');
  if (!choice || !id) return undefined;
  if (id === s.playerId) return { choice, who: 'You', self: true };
  const p = s.people[id];
  return p && p.familyId === player(s).familyId ? { choice, who: `${shortName(p)} of your house`, self: false } : undefined;
}

// ————— who goes —————

const onPost = (s: GameState): boolean => !!(s.player.command || s.player.post || s.player.staffPost);
const postProvince = (s: GameState): string | undefined => s.player.command?.province ?? s.player.post?.province ?? s.player.staffPost?.province;
const iterById = (id: string | number | undefined): Iter | undefined => ITINERA.find((x) => x.id === id);
/** Where the leg's road is in a month (its route), with the province it lies in. */
function routeAt(it: Iter, t: number): { at: string; province: string } | undefined {
  let at: { at: string; province: string } | undefined;
  for (const [y, m, p, prov] of it.route) if (ymIndex(y, m) <= t) at = { at: p, province: prov };
  return at;
}

// ————— whose road it is (Round 490) —————

/** Whether a general's leg can be travelled now, by leg id: the man is in power for it (filled by
 *  engine/comitatusDuces.ts; a leg without an entry needs only its man alive and free). */
export const LEAD_OK: Record<string, (s: GameState, p: Person) => boolean> = {};
/** Whether a man can still set out to join a leg, by leg id, where that ends before the leg does (the march on Rome is
 *  over the day Maxentius drowns, though the men on it stay a while in the city). */
export const JOIN_OK: Record<string, (s: GameState) => boolean> = {};
/** The man whose road it is, while it can be travelled: the reigning Caesar of the leg, or (`lead`) its general, alive,
 *  free, not of the player's house and in power by LEAD_OK. No one when the player is Caesar. */
export function leaderOf(s: GameState, it: Iter): Person | undefined {
  if (s.princepsId === s.playerId) return undefined;
  if (!it.lead) {
    const pr = reigningPrinceps(s);
    return pr && it.caesar.includes(histOf(pr) ?? '') ? pr : undefined;
  }
  const hs = it.lead.hist;
  const p = Object.values(s.people).find((x) => x.alive && !x.exiled && !!x.hist && hs.includes(x.hist) && x.familyId !== s.playerFamilyId);
  return p && (LEAD_OK[it.id]?.(s, p) ?? true) ? p : undefined;
}
/** The leg's man as his friends named him: the general, or the reigning Caesar as the dinner table knows him. */
const leadName = (s: GameState, it: Iter): string => it.lead?.name ?? cname(s);
const leadHintFor = (s: GameState, it: Iter, d: number): string => `${poss(leadName(s, it))} opinion of you ${sg(d)}`;
/** The legs on the road this month that could take him: the reigning Caesar's, and any general's in power. */
function legsNow(s: GameState): Iter[] {
  const t = tNow(s);
  const out: Iter[] = [];
  const own = caesarIter(s);
  if (own) out.push(own);
  for (const it of ITINERA) if (it.lead && t >= ymIndex(...it.from) && t < ymIndex(...it.to) && leaderOf(s, it)) out.push(it);
  return out;
}
/** The man he rides with now and his name, as they were when he set out (for the scenes on the road). */
export function roadLeader(s: GameState): { p?: Person; name: string } {
  const p = s.people[s.sflags[K.caesarId] ?? ''];
  return { p: p?.alive ? p : undefined, name: s.sflags[K.caesar] ?? 'Caesar' };
}
/** His opinion of you moves (the words, with the cap stated), and the hint for it. */
export const leadOp = (s: GameState, d: number): string => { const r = roadLeader(s); return personOp(r.p, r.name, d); };
export const leadHint = (s: GameState, d: number): string => `${poss(roadLeader(s).name)} opinion of you ${sg(d)}`;

/** The leg of a journey the reigning Caesar is on this month, if any. */
export function caesarIter(s: GameState): Iter | undefined {
  const pr = reigningPrinceps(s);
  return pr ? iterAt(s.year, s.month, histOf(pr)) : undefined;
}

/** Where the reigning Caesar is this month while a dated journey has him away from Rome ("at Antioch", "on the Danube
 *  at Carnuntum"); undefined while he is not on one, under the Republic, or when the player is Caesar. Pure. */
export function caesarAbroad(s: GameState): string | undefined {
  const pr = reigningPrinceps(s);
  return pr ? caesarAway(s.year, s.month, histOf(pr)) : undefined;
}

/** The head of the house is on the road in Caesar's company now (for Caesar's council abroad, and the days other modules
 *  tell on his road). */
export function onCaesarsRoad(s: GameState): boolean {
  return !!s.sflags[K.iter] && s.sflags[K.who] === s.playerId && !!iterById(s.sflags[K.iter]);
}

/** The leg he rides on now, if he set out from Rome rather than from a post: for the days other modules tell on it (R490). */
export function legFromRome(s: GameState): Iter | undefined {
  return onCaesarsRoad(s) && !s.flags[K.post] ? iterById(s.sflags[K.iter]) : undefined;
}

/** On the road in Caesar's company through this province now (romeVisitors.ts' camp at Elegeia, for one). */
export function comesIn(s: GameState, province: string): boolean {
  const it = onCaesarsRoad(s) ? iterById(s.sflags[K.iter]) : undefined;
  if (!it || !it.provinces.includes(province)) return false;
  return !s.flags[K.post] || postProvince(s) === province;
}

/** A stop of this module's own still to come for him on the leg (a man on a post meets only those in his province). */
function stopsAhead(s: GameState, it: Iter): IterStop[] {
  const t = tNow(s);
  const prov = onPost(s) ? postProvince(s) : undefined;
  return it.stops.filter((st) => !st.met && s.flags[st.id] === undefined && (onPost(s) ? ymIndex(st.year, st.month) >= t : ymIndex(st.year, st.month) > t) && (!prov || st.province === prov));
}

/** Free to go: not in the ranks, standing, on trial, on an embassy or on the road; from Rome, in the city and holding no
 *  office or seat on a board. */
function free(s: GameState): boolean {
  const pc = player(s), p = s.player;
  if (p.soldier || p.candidacy || p.trial || s.sflags.abroadMission || s.sflags[K.iter]) return false;
  return onPost(s) || (p.inRome && !pc.currentOffice && !Object.values(s.electedNext).some((x) => x.includes(s.playerId)) && !(p.board && p.board.until > s.year * 12 + s.month));
}
/** A general takes a man of 25 or more and some standing whom he regards well (opinion 20 or more) or who is attached to
 *  him (dynastState.ts dynastOf): from Rome a senator, from a post a man serving in a province on the road. */
function withLead(s: GameState, it: Iter, ld: Person): boolean {
  const pc = player(s);
  if (!pc.alive || pc.exiled || age(s, pc) < COLQ.minAge || rankOf(s, pc) < 1) return false;
  if (!(ld.opinion >= COLQ.favour || s.sflags.dynastOf === ld.id)) return false;
  if (onPost(s)) { const here = postProvince(s); return !!here && it.provinces.includes(here); }
  return rankOf(s, pc) >= 2;
}

/** Caesar (or the leg's general) would take the head of the house on this leg now, and he is free to go. */
export function invitable(s: GameState, it: Iter): boolean {
  const ld = leaderOf(s, it);
  if (!ld || fieldBar(s) || JOIN_OK[it.id]?.(s) === false || !(it.lead ? withLead(s, it, ld) : withCaesar(s, it.provinces)) || !free(s)) return false;
  return stopsAhead(s, it).length > 0;
}

/** Round 490: a young man of the house (16 to 30, not yet in the Senate), free in Rome, may go on a leg that takes young
 *  men, in a kinsman's or friend's train, if the man whose road it is will have him (youngOdds). */
export function youngInvitable(s: GameState, it: Iter): boolean {
  if (!it.young || !leaderOf(s, it) || JOIN_OK[it.id]?.(s) === false) return false;
  const pc = player(s);
  const a = age(s, pc);
  if (!pc.alive || pc.exiled || a < N.youngMin || a > N.youngMax || rankOf(s, pc) >= 2 || onPost(s)) return false;
  // Round 530: someone must write for him: a kinsman of rank, a great man he follows, or his father's friends among the
  // knights. A shopkeeper's son with none of these is not asked.
  if (!sponsorOf(s)) return false;
  return free(s) && stopsAhead(s, it).length > 0;
}

/** Round 530: who puts a young man's name to the general, said truly: a kinsman only if the house has one. */
interface Sponsor { /** "A kinsman of yours", "Q. Mucius, whose man you are," */ who: string; /** he rides among the general's friends */ rides: boolean; /** "your kinsman", "Q. Mucius" */ short: string; /** "a kinsman's", "a patron's" */ train: string }
export function sponsorOf(s: GameState): Sponsor | undefined {
  const k = greatKinsman(s);
  if (k) return { who: `Your kinsman ${shortName(k)}`, rides: true, short: shortName(k), train: 'a kinsman\'s' };
  if (wellBorn(s)) return { who: 'A kinsman of yours', rides: true, short: 'your kinsman', train: 'a kinsman\'s' };
  const pat = [s.sflags.tiroPatron, s.sflags.prodigyPatron].map((id) => (id ? s.people[id] : undefined)).find((p) => p?.alive && !p.exiled);
  if (pat) return { who: `${shortName(pat)}, whose man you are,`, rides: false, short: shortName(pat), train: 'a patron\'s' };
  if (ofStanding(s)) return { who: 'An old friend of your father\'s', rides: true, short: 'your father\'s friend', train: 'a friend\'s' };
  return undefined;
}
const sponsor = (s: GameState): Sponsor => sponsorOf(s) ?? { who: 'A friend', rides: true, short: 'your friend', train: 'a friend\'s' };
/** The odds he is taken: more for a house of standing (dignitas 30 or more), for a man the general already regards, and
 *  for one who brings his own horses and slaves. */
export function youngOdds(s: GameState, it: Iter, pay = false): number {
  const ld = leaderOf(s, it);
  const pc = player(s);
  return clamp(N.youngBase + (pc.dignitas >= N.youngDigAt ? N.youngDig : 0) + ((ld?.opinion ?? 0) >= COLQ.favour ? N.youngFavour : 0) + (pay ? N.youngPay : 0), 0.05, 0.95);
}

/** The eldest grown son of the house, at home and free, who could go in his father's place. */
export function grownSon(s: GameState): Person | undefined {
  return player(s).childrenIds.map((id) => s.people[id])
    .filter((p): p is Person => !!p && p.alive && p.gender === 'm' && p.familyId === s.playerFamilyId && !p.exiled && !p.currentOffice
      && p.id !== s.playerId && age(s, p) >= N.sonAge)
    .sort((a, b) => a.birthYear - b.birthYear || a.birthMonth - b.birthMonth)[0];
}

const monthsLeft = (s: GameState, it: Iter): number => clamp(ymIndex(...it.home) - tNow(s), 1, 48);
/** "a month", "5 months". */
const mo = (n: number): string => (n <= 1 ? 'a month' : `${n} months`);

function perilHint(it: Iter, who: 'you' | 'son'): string {
  const P = it.perils;
  const h = who === 'you' ? 'Health' : 'his health';
  const parts: string[] = [];
  if (P.storm) parts.push(`${pct(P.storm)} a storm on the crossing (${h} ${sg(N.storm)})`);
  if (P.fever) parts.push(`${pct(P.fever)} fever in the camps (${h} ${sg(N.fever)}${who === 'you' ? `, Stress ${sg(N.feverStress)}` : ''})`);
  if (P.ambush) parts.push(`${pct(P.ambush)} an ambush on the road (${h} ${sg(N.ambush)})`);
  return parts.length ? `the road's dangers: ${parts.join(', ')}` : '';
}

// ————— the invitation —————

/** What takes Caesar out of Rome, in the words of the year. */
export const CALL: Record<string, (s: GameState) => string> = {
  it_augustus: (s) => { const k = rulerNow(s, 'parthia'); return `${cname(s)} left Rome last year for Sicily and has spent the summer in Greece, where he gave Cythera to the Spartans and took Aegina and Eretria from the Athenians, who had courted Antony. He means to winter on Samos and go on through Asia to Syria in the spring, and it is said in Rome that ${k ? `King ${k}` : 'the Parthian king'}, who has kept Crassus' eagles for thirty-two years, is afraid of his coming. A letter in his own hand asks you to join his companions.`; },
  it_nero: (s) => { const t = rulerNow(s, 'armenia'); return `${t ? `${t}, King of Armenia,` : 'The King of Armenia'} has gone home crowned, and Nero is leaving for Greece, the one country, he says, whose people know how to listen and are worthy of his art. The Greek cities have sent him the crowns of their contests for the lyre, and he means to win every one of them in person, in a single year; Helius the freedman will govern Rome while he is away. Half the court is going with him, and a letter asks you to be one of them.`; },
  it_dacicus: (s) => { const k = rulerNow(s, 'dacians'); return `${cname(s)} is going to the Danube himself. Since the peace Domitian made with him, ${k ? `King ${k}` : 'the Dacian king'} has been paid a sum every year out of Rome's treasury and has kept the engineers Domitian lent him, and his pride grows with every payment; ${cname(s)} means to pay him no longer. On the Capitol the Arval Brothers have made their vows for Caesar's safe return. He wants friends about him who can sit a horse in the mountains.`; },
  it_dacicus2: (s) => { const k = rulerNow(s, 'dacians'); return `The Senate has declared ${k ? `King ${k}` : 'the Dacian king'} an enemy of the Roman people again, and ${cname(s)} is leaving for the Danube a second time.${atWar(s, 'dacians') ? ' The war has begun without him, and the garrisons left in Dacia after the last peace are holding out in their forts.' : ''} At Drobeta the stone bridge his architect Apollodorus is throwing across the river is nearly done. ${cname(s)} asks for friends to sit in his council in the camps.`; },
  it_traianus: (s) => { const k = rulerNow(s, 'parthia'), a = rulerNow(s, 'armenia'); return `${cname(s)} is leaving Rome for the East. ${k ? `${k}, King of Kings,` : 'The Parthian king'} has put ${a ? `his nephew ${a}` : 'a prince of his own house'} on the throne of Armenia without Rome's leave, and ${cname(s)}, who is sixty and has been a soldier all his life, means to settle it himself.${atWarWithRome(s, 'parthia') ? ' The war has already begun on the frontier.' : ''} He goes by sea to Athens and on to Syria, and he has asked for companions who can ride.`; },
  it_traianus2: (s) => `${cname(s)} has come back to Antioch for the winter. ${s.sflags.hwc_parthia2_armenia === 'won' ? 'Armenia is a province now, and northern Mesopotamia is his. ' : atWarWithRome(s, 'parthia') ? 'The war with Parthia goes on. ' : ''}In the spring he means to go down the Tigris to Ctesiphon, the Parthian capital, where no Roman army has ever stood, and he has written to Rome for friends to fill the places of those the road and the fevers have taken.`,
  it_hadrianus: (s) => `${cname(s)} laid the first stone of the Temple of Venus and Rome on the city's birthday, and now he is leaving for the frontiers. He means to see every army of the empire with his own eyes, beginning with Gaul and the Rhine, and he travels light: he walks with the soldiers, eats what they eat and goes bareheaded in the rain. ${atWar(s, 'germans') ? 'The Germans beyond the Rhine are at war with Rome.' : 'The Germans beyond the Rhine are quiet.'} He asks for companions who can keep up.`,
  it_hadrianus2: (s) => { const k = rulerNow(s, 'parthia'); return `${cname(s)} has been in the East for a year: at Athens, in Asia, among the kings in Cappadocia, at Antioch. ${k ? `King ${k} keeps the peace beyond the Euphrates. ` : ''}He means to winter at Gerasa and go on to Judaea and Egypt in the spring, and he asks for friends to fill out his train. The Empress Sabina travels with him, and the poet Julia Balbilla, and the young Bithynian Antinous, whom he loves.`; },
  it_marcus: (s) => `${cname(s)} has been on the Danube since the autumn of 169, when he sold the palace furniture and the Empress's silk dresses at auction in Trajan's Forum to pay for the war rather than tax the provinces. His headquarters are at Carnuntum now; the plague is in the camps, and the embassies of the tribes come to him there.${atWar(s, 'germans') ? ' The Marcomanni and the Quadi are at war with Rome.' : ''} He asks for friends to sit in his council.`,
  it_marcus2: (s) => `${cname(s)} is going back to the Danube with his son Commodus. Before he left he went to the temple of Bellona and threw the bloodied spear into the ground kept there as enemy country, as the old law of the fetials demands${atWar(s, 'germans') ? ': the Marcomanni and the Quadi have broken the peace' : ''}. He asks for friends to go with him.`,
  it_severus: (s) => { const k = rulerNow(s, 'parthia'); return `${cname(s)} has beaten Albinus at Lugdunum and put twenty-nine senators to death for taking his side. Now he goes east against the Parthians, who besieged Nisibis while Rome fought itself; ${k ? `${k}, King of Kings,` : 'the Parthian king'} is said to be gathering his army. He goes by Brundisium to Syria and means to go down the Euphrates in boats.`; },
  it_severus2: (s) => `${cname(s)} is going to Britain, where the governor writes that the barbarians are overrunning the province. He is sixty-three and so crippled with gout that he travels in a litter, but he is taking both his sons, Antoninus and Geta, partly to get them away from the pleasures of Rome.${atWar(s, 'caledonians') ? ' The Caledonians and the Maeatae are in arms.' : ''} He asks for friends who can bear a northern winter.`,
  it_aurelianus: (s) => { const q = rulerNow(s, 'palmyra'); return `${cname(s)} has begun to wall Rome and has beaten the Juthungi, and now he goes against ${q ?? 'the queen of Palmyra'}, who calls herself Augusta and holds the East from Egypt to Ancyra in the name of her son Vaballathus. He marches through Illyricum and Thrace to Byzantium, and on into Asia. He asks for companions who can ride.`; },
};
/** The line everyone hears in the month Caesar leaves Rome (a leg that begins abroad has none). */
export const OUT: Record<string, string> = {
  it_augustus: 'for Sicily, and the East after it', it_nero: 'for Greece', it_dacicus: 'for the Danube, against King Decebalus',
  it_dacicus2: 'for the Danube again, against King Decebalus', it_traianus: 'for the East', it_hadrianus: 'for Gaul and the frontiers',
  it_hadrianus2: 'for Athens and the East', it_marcus: 'for the Danube', it_marcus2: 'for the Danube again, with Commodus',
  it_severus: 'for the East', it_severus2: 'for Britain, with both his sons', it_aurelianus: 'for the East, against the queen of Palmyra',
};

/** A man on a post is asked when the road nears his province, which can be a year after Caesar set out: he is not "leaving". */
function longGone(s: GameState, it: Iter): string | undefined {
  const gone = tNow(s) - ymIndex(...it.from);
  if (!onPost(s) || !OUT[it.id] || gone < 3) return undefined;
  const y = yearsBetween(it.from[0], s.year);
  return `${leadName(s, it)} left Rome ${y === 0 ? 'this year' : y === 1 ? 'last year' : `${y} years ago`} ${OUT[it.id]}, and a rider has come ahead of him with letters for the men who serve along the road. One of them is for you.`;
}

/** The call as it stands this month (R547). CALL is written for the setting out; once he has gone on to the next place of his
 *  road, he is written of from there. */
const lateCall = (s: GameState, it: Iter): boolean => {
  const next = it.route.map((r) => ymIndex(r[0], r[1])).find((x) => x > ymIndex(...it.join));
  return tNow(s) >= Math.max(ymIndex(...it.join) + 2, next ?? 0);
};
export function callText(s: GameState, it: Iter): string | undefined {
  if (!lateCall(s, it)) return CALL[it.id]?.(s);
  const at = it.route.filter((r) => ymIndex(r[0], r[1]) <= tNow(s)).pop()?.[2];
  return at && `${leadName(s, it)} is still away. His last letter to Rome was written ${at}, and says that a friend who wants to come out to him now will be welcome.`;
}
/** Too late to be asked: he is on his way home within three months, or the war he went to has ended in this game. */
const tooLate = (s: GameState, it: Iter): boolean => {
  const t = tNow(s);
  return t > ymIndex(...it.join) + 1 && (t >= ymIndex(...it.home) - 3 || (it.id === 'it_aemilianus' && !s.world.wars.some((w) => w.hist === 'numantia')));
};
function terms(s: GameState, it: Iter): string {
  // the legs of Round 490 tell the situation in CALL and ask here, so that a young man's letter can ask otherwise
  const ask = !it.young ? '' : lateCall(s, it) ? `${leadName(s, it)} asks you to come out to him. ` : `${leadName(s, it)} asks you to go with him. `;
  const his = it.lead ? poss(it.lead.name) : 'Caesar\'s';
  if (onPost(s)) {
    const id = postProvince(s);
    const prov = id ? provinceNameIn(id, s.year) : 'your province';
    return `${ask}${his} road runs through ${prov}, where you serve, and he asks you to ride in his company while he is there. Your post goes on; your staff will manage.`;
  }
  return `${ask}${it.lead ? `${his} friends` : 'Caesar\'s companions'} eat at his table and travel at his cost; beyond that he pays them nothing. If you go you will be away from Rome about ${mo(monthsLeft(s, it))}, until ${ymLabel(it.home)}, and your affairs in the city must wait for you.`;
}
/** What a young man's kinsman (or patron, or his father's friend) writes (Round 490; Round 530 for who writes). */
function youngTerms(s: GameState, it: Iter): string {
  const name = leadName(s, it);
  const as = age(s, player(s)) <= 22
    ? (wellBorn(s) ? ' as a contubernalis, a young man of good family who shares the general\'s tent and learns war at his side' : ' as a contubernalis, one of the young men who share the general\'s tent and learn war at his side')
    : ', to learn war and the world at his side';
  const sp = sponsor(s);
  const ask = s.sflags.comesAsked === `${s.playerId}|${name}`, rode = s.sflags.comesRode === `${s.playerId}|${name}`;
  const away = ` You would go at your own cost and be away from Rome about ${mo(monthsLeft(s, it))}, until ${ymLabel(it.home)}.`;
  if (rode) return `${sp.who} writes that ${name} has asked after you, and what became of the young man who used to ride in his train. There is a place for you in it again, if you want one.${away}`;
  if (ask) return `${sp.who} writes again, and wastes no words this time: ${name} is making up his train, young men are wanted in it, and he will put your name forward if you tell him to.${away}`;
  return `${sp.who}${sp.rides ? `, who rides among ${poss(name)} friends,` : ''} writes that he could ask ${name} to take you in his train${as}. You would go at your own cost and be away from Rome about ${mo(monthsLeft(s, it))}, until ${ymLabel(it.home)}.`;
}

function setOut(s: GameState, it: Iter, young = false): string {
  const fromPost = onPost(s);
  const ld = leaderOf(s, it);
  const name = leadName(s, it);
  if (young) s.sflags.comesRode = `${s.playerId}|${name}`;
  s.sflags[K.iter] = it.id;
  s.sflags[K.who] = s.playerId;
  s.sflags[K.caesar] = name;
  if (ld) s.sflags[K.caesarId] = ld.id;
  if (young) s.flags[K.young] = 1; else delete s.flags[K.young];
  s.flags[K.from] = now(s);
  if (fromPost) s.flags[K.post] = 1; else delete s.flags[K.post];
  const left = monthsLeft(s, it);
  if (fromPost) delete s.flags[K.peril]; else s.flags[K.peril] = now(s) + Math.max(1, Math.floor(left / 2));
  // the stops already past are past for him
  for (const st of it.stops) if (!st.met && s.flags[st.id] === undefined && (fromPost ? ymIndex(st.year, st.month) < tNow(s) : ymIndex(st.year, st.month) <= tNow(s))) s.flags[st.id] = s.year; // (he is still on the road in the month he sets out)
  const here = routeAt(it, tNow(s));
  const where = here?.at;
  const op = young ? '' : personOp(ld, name, N.goOp);
  if (fromPost) return fx.join(`Word comes that ${name} is on his way into ${provinceNameIn(postProvince(s) ?? 'syria', s.year)}. You ride out with your staff to meet him, and he takes you into his company while he is in your province`, op);
  s.player.inRome = false;
  noteJourney(s, here?.province ?? it.provinces[0], 'comes', young ? `rode out to join ${name}, in ${sponsor(s).train} train` : `rode out with ${name}, one of his companions`);
  const parts = young
    ? [`You set out to join ${name}${where ? ` ${where}` : ''}, with a horse, two slaves and a tent. You will be away about ${mo(left)}, until ${ymLabel(it.home)}`, fx.money(s, -N.youngTrain)]
    : [`You set out to join ${name}${where ? ` ${where}` : ''}, with a train of slaves, horses and tents. You will be away about ${mo(left)}, until ${ymLabel(it.home)}`, op, fx.money(s, -N.train)];
  if (it.perils.storm) {
    if (fx.roll(s, it.perils.storm)) parts.push('The crossing is rough, and you come ashore sick and bruised', fx.health(s, N.storm));
    else parts.push('The crossing is calm');
  }
  return fx.join(...parts);
}

function sendSon(s: GameState, it: Iter): string {
  const son = grownSon(s);
  if (!son) return 'You have no grown son to send.';
  s.sflags[K.son] = son.id;
  s.sflags[K.sonIter] = it.id;
  s.flags[K.sonFrom] = now(s);
  const parts = [`${shortName(son)} sets out in your place to join ${leadName(s, it)}, to be away about ${mo(monthsLeft(s, it))}`, personOp(leaderOf(s, it), leadName(s, it), N.sonOp)];
  if (it.perils.storm && fx.roll(s, it.perils.storm)) parts.push('His crossing is rough', sonHealth(son, N.storm));
  return fx.join(...parts);
}
function sonHealth(son: Person, d: number): string {
  const before = son.health;
  son.health = clamp(son.health + d, 1, 100);
  return `${poss(shortName(son))} health ${sg(Math.round(son.health - before))}`;
}

const iterOf = (c: Record<string, string | number>): Iter => iterById(c.it) ?? ITINERA[0];

// ————— the stops: whether each can happen this year —————

const caracallaLives = (s: GameState): boolean => Object.values(s.people).some((p) => p.alive && p.hist === 'caracalla');
export const HOLDS: Record<string, (s: GameState) => boolean> = {
  comes_signa: (s) => stands(s, 'parthia') && !atWarWithRome(s, 'parthia') && footing(s, 'parthia') !== 'war',
  comes_herodes: (s) => stands(s, 'judaea') && !!rulerNow(s, 'judaea'),
  comes_indi: (s) => stands(s, 'india'),
  comes_theatrum: () => true,
  comes_corbulo: () => true,
  comes_isthmus: () => true,
  // the first war is still being fought (or its peace made this month); the king kneels once the winter raid is fought
  comes_signum: (s) => stands(s, 'dacians') && beatDue(s, { war: 'dacia', chapter: 'winter_raid' }) !== 'never',
  comes_supplex: (s) => stands(s, 'dacians') && beatDue(s, { war: 'dacia', chapter: 'winter_raid' }) === 'due',
  comes_insidiae: (s) => stands(s, 'dacians') && atWar(s, 'dacians'),
  comes_longinus: (s) => stands(s, 'dacians') && atWar(s, 'dacians'),
  comes_athenae: (s) => stands(s, 'parthia') && !!rulerNow(s, 'parthia'),
  comes_satala: () => true,
  comes_edessa: (s) => stands(s, 'parthia') && beatDue(s, { war: 'parthia2', chapter: 'armenia' }) !== 'never',
  comes_terrae_motus: () => true,
  comes_babylon: (s) => stands(s, 'parthia') && beatDue(s, { war: 'parthia2', chapter: 'ctesiphon' }) !== 'never',
  comes_limes: (s) => stands(s, 'germans'),
  comes_vallum: () => true,
  comes_leo: () => true,
  comes_nilus: () => true,
  comes_battarius: (s) => stands(s, 'germans'),
  comes_pluvia: (s) => stands(s, 'germans') && atWar(s, 'germans'),
  comes_semnones: (s) => stands(s, 'germans') && atWar(s, 'germans'),
  comes_iazyges: (s) => stands(s, 'sarmatians'),
  comes_commodus: (s) => histOf(reigningPrinceps(s)) === 'commodus',
  comes_ctesiphon: (s) => stands(s, 'parthia') && atWar(s, 'parthia'),
  comes_hatra: (s) => stands(s, 'parthia'),
  comes_caledonia: (s) => stands(s, 'caledonians') && atWar(s, 'caledonians'),
  comes_gladius: (s) => stands(s, 'caledonians') && histOf(reigningPrinceps(s)) === 'severus' && caracallaLives(s),
  comes_argentocoxus: (s) => stands(s, 'caledonians'),
  comes_tyana: (s) => stands(s, 'palmyra') && !!rulerNow(s, 'palmyra'),
  comes_palmyra: (s) => stands(s, 'palmyra') && !!rulerNow(s, 'palmyra'),
};
export const stopHolds = (s: GameState, st: IterStop): boolean => !st.met && (HOLDS[st.id]?.(s) ?? false);
const legOfStop = (id: string): Iter | undefined => ITINERA.find((it) => it.stops.some((st) => st.id === id));
/** The scene still stands: he is on its leg, and its premise holds. */
export const still = (id: string) => (s: GameState): boolean => {
  const it = legOfStop(id);
  const st = it?.stops.find((x) => x.id === id);
  return !!it && !!st && s.sflags[K.iter] === it.id && s.sflags[K.who] === s.playerId && player(s).alive && stopHolds(s, st);
};

/** A world-news line this module tells as a scene is marked heard, with its effect on the power (extremaOrbis.ts heard). */
export function heard(s: GameState, newsId: string): void {
  const n = FOREIGN_NEWS.find((x) => x.id === newsId);
  if (!n || s.flags[`fn_${n.id}`] !== undefined || !stands(s, n.power)) return;
  s.flags[`fn_${n.id}`] = s.year;
  const f = foreignOf(s, n.power);
  if (n.attitude) f.attitude = clamp(Math.round(f.attitude + n.attitude), -100, 100);
}

/** How Longinus' captivity ended, whatever the companion did (Dio 68.12.4–5). */
const longinusEnd = (s: GameState): string => `Some weeks later his freedman walks into the Roman camp with a letter from him, full of entreaties to Caesar. Longinus had got poison through the man, sent him away with the letter so that he at least would be safe, and drunk it in the night. The king offers the body and ten Roman captives for the freedman, and ${cname(s)} keeps him: the man's safety, he says, matters more to Rome's honour than a burial`;

// ————— the scenes —————

const EV: Record<string, EventDef> = {
  comes_invitatio: {
    id: 'comes_invitatio', image: '✉', title: (_s, c) => { const it = iterById(c.it); return it?.lead ? `In ${poss(it.lead.name)} Company` : 'In Caesar\'s Company'; },
    valid: (s, c) => { const it = iterById(c.it); return !!it && invitable(s, it); },
    text: (s, c) => { const it = iterOf(c); return `${longGone(s, it) ?? callText(s, it) ?? `${leadName(s, it)} is leaving Rome, and asks you to go with him.`}\n\n${terms(s, it)}`; },
    options: [
      { label: 'Go with Caesar.',
        labelFn: (_s, c) => { const it = iterById(c.it); return it?.lead ? `Go with ${it.lead.name}.` : 'Go with Caesar.'; },
        hint: (s, c) => {
          const it = iterOf(c);
          if (onPost(s)) return joinHint(leadHintFor(s, it, N.goOp), `Dignitas ${sg(N.homeDig)} when he moves on`, 'your post goes on');
          return joinHint(`Away from Rome about ${mo(monthsLeft(s, it))}`, leadHintFor(s, it, N.goOp), `−${den(N.train)} for your train`, `Dignitas ${sg(N.homeDig)} on your return`, perilHint(it, 'you'));
        },
        effect: (s, c) => setOut(s, iterOf(c)) },
      { label: 'Send your regrets, and stay.',
        hint: (s, c) => leadHintFor(s, iterOf(c), N.stayOp),
        effect: (s, c) => { const it = iterOf(c); return fx.join(`You write that ${s.player.inRome ? 'your affairs keep you in Rome' : 'you cannot leave the place where you are'}, and wish ${leadName(s, it)} a good journey. He has other friends`, personOp(leaderOf(s, it), leadName(s, it), N.stayOp)); } },
      { label: 'Send a grown son in your place.',
        labelFn: (s) => { const son = grownSon(s); return son ? `Send your son ${shortName(son)} in your place.` : 'Send a grown son in your place.'; },
        hidden: (s) => !grownSon(s),
        blocked: (s) => (grownSon(s) ? null : 'You have no grown son at home to send.'),
        hint: (s, c) => { const it = iterOf(c), son = grownSon(s); return joinHint(`${son ? shortName(son) : 'Your son'} goes for about ${mo(monthsLeft(s, it))} and comes home with dignitas ${sg(N.sonDig)}`, leadHintFor(s, it, N.sonOp), perilHint(it, 'son')); },
        effect: (s, c) => sendSon(s, iterOf(c)) },
    ],
  },

  // Round 490: a young man's way in. Agricola served his first campaign in Britain in the tent of Suetonius Paulinus, who
  // chose him to be his contubernalis (Tacitus, Agricola 5.1); young men of good family went in a kinsman's or a friend's
  // train, at their own cost.
  comes_contubernium: {
    id: 'comes_contubernium', image: '✉', title: (s, c) => `In ${poss(leadName(s, iterOf(c)))} Train`,
    valid: (s, c) => { const it = iterById(c.it); return !!it && youngInvitable(s, it); },
    text: (s, c) => { const it = iterOf(c); return `${callText(s, it) ?? `${leadName(s, it)} is leaving Rome.`}\n\n${youngTerms(s, it)}`; },
    options: [
      { label: 'Ask him to put your name to the general.',
        labelFn: (s) => `Ask ${sponsor(s).short} to put your name to him.`,
        blocked: (s) => (s.player.money < N.youngTrain ? `You need ${den(N.youngTrain)} for a horse and two slaves` : null),
        hint: (s, c) => { const it = iterOf(c); return joinHint(`${pct(youngOdds(s, it))} he takes you: away about ${mo(monthsLeft(s, it))}, −${den(N.youngTrain)} for your horse and slaves, Dignitas ${sg(N.homeDig)} on your return`, perilHint(it, 'you'), `otherwise Stress ${sg(N.youngFailStress)}`); },
        effect: (s, c) => {
          const it = iterOf(c);
          if (fx.roll(s, youngOdds(s, it))) return fx.join(`${cap(poss(sponsor(s).short))} letter comes back: ${leadName(s, it)} will have you`, setOut(s, it, true));
          return fx.join(`${cap(poss(sponsor(s).short))} letter comes back: ${leadName(s, it)} has more young men than he can feed, and will not take another this year`, fx.stress(s, N.youngFailStress));
        } },
      { label: 'Offer to bring your own horses and slaves, and pay for them.',
        blocked: (s) => (s.player.money < N.youngTrain + N.youngPayCost ? `You need ${den(N.youngTrain + N.youngPayCost)} for the horses and the train` : null),
        hint: (s, c) => { const it = iterOf(c); return joinHint(`${pct(youngOdds(s, it, true))} he takes you: −${den(N.youngPayCost + N.youngTrain)} for the horses and the train, away about ${mo(monthsLeft(s, it))}, Dignitas ${sg(N.homeDig)} on your return`, `otherwise Stress ${sg(N.youngFailStress)} and nothing spent`); },
        effect: (s, c) => {
          const it = iterOf(c);
          if (fx.roll(s, youngOdds(s, it, true))) return fx.join(`A young man who brings his own horses is welcome anywhere. ${leadName(s, it)} will have you`, fx.money(s, -N.youngPayCost), setOut(s, it, true));
          return fx.join(`Even horses at your own cost do not buy a place: ${leadName(s, it)} has his young men already`, fx.stress(s, N.youngFailStress));
        } },
      { label: 'Stay in Rome.',
        hint: () => `Stress ${sg(N.youngStayStress)}; nothing else changes`,
        effect: (s, c) => fx.join(`You thank ${sponsor(s).short} and stay in Rome. There are other young men to fill ${poss(leadName(s, iterOf(c)))} tents`, fx.stress(s, N.youngStayStress)) },
    ],
  },

  // 20 BC. Dio 54.8.1–3 (Phraates sent back the standards and the prisoners for fear of Augustus' coming; some prisoners
  // killed themselves or hid; a temple of Mars Ultor on the Capitol was voted); Res Gestae 29; Suetonius, Tiberius 9.1
  // (Tiberius, 21, took them); Suetonius, Augustus 29.2 (Mars Ultor vowed at Philippi); Horace, Odes 3.5.5–12 (Crassus'
  // soldiers living with barbarian wives)
  comes_signa: {
    id: 'comes_signa', image: '🦅', title: () => 'The Eagles Come Back', valid: still('comes_signa'),
    text: (s) => { const k = rulerNow(s, 'parthia'); const won = carrhaeWon(s); return `Word comes down from the Euphrates to ${poss(cname(s))} camp in Syria: ${k ? `King ${k}` : 'the King of Kings'} has given in without a fight. ${won ? 'The standards Decidius Saxa lost in Syria twenty years ago, and the eagles' : 'The eagles Crassus lost at Carrhae thirty-three years ago, and those'} Antony's legions lost in Media, are coming back, with every Roman prisoner still living in Parthia. Tiberius, who is twenty-one, rides to the river to take them from the king's officers.\n\nNot all the prisoners want to come. Some have lived in Parthia since ${won ? 'Antony\'s retreat' : 'Carrhae'}; they have served the king, married Parthian wives and raised sons who speak no Latin, and a few have hanged themselves rather than be brought back. Caesar's freedman reads the list aloud in the camp, and an old man who ${won ? 'marched with Antony' : 'stood in Crassus\' ranks'} asks to speak to one of Caesar's friends.`; },
    options: [
      { label: 'Speak for the old soldier: let a man who has lived thirty years in Parthia stay there.',
        labelFn: (s) => `Speak for the old soldier: let a man who has lived ${sgYears(s)} years in Parthia stay there.`,
        hint: (s) => joinHint(regardHint(s, 'parthia', N.sgOldRegard), caesarHint(s, N.sgOldCaesar)),
        effect: (s) => {
          meetRuler(s, 'parthia', `gave back the eagles of ${sgOf(s)} in 20 BC; you asked that the prisoners who had made their lives in Parthia be let stay`);
          return fx.join(`You say it to ${cname(s)} at dinner: a man who has lived in Parthia ${sgYears(s)} years and raised sons there is no deserter, and the king will think the better of Rome for leaving him be. ${cname(s)} hears you out and says he will have every Roman back, so that no one can ever say the Parthians kept any. The old man goes home to Italy with the rest. Across the river the king's officers hear what you asked`, regard(s, 'parthia', N.sgOldRegard), caesarOp(s, N.sgOldCaesar));
        } },
      { label: 'Ride to the Euphrates with Tiberius and see the eagles handed over.', hint: (s) => joinHint(`Dignitas ${sg(N.sgRiverDig)}`, caesarHint(s, N.sgRiverCaesar), `Stress ${sg(N.sgRiverStress)}`),
        effect: (s) => {
          meetRuler(s, 'parthia', `gave back the eagles of ${sgOf(s)} in 20 BC; you were on the riverbank when his officers carried them across`);
          return fx.join(`You ride east with Tiberius and a squadron of horse, three days through the heat, and on the riverbank you watch the king's officers carry the eagles across, green with age, and give them into the young man's hands. Tiberius says nothing, but his eyes are wet. ${cname(s)} will have the coins show a Parthian on his knees`, fx.dignitas(s, N.sgRiverDig), caesarOp(s, N.sgRiverCaesar), fx.stress(s, N.sgRiverStress));
        } },
      { label: 'Propose that the eagles hang in a temple of Mars the Avenger.', hint: (s) => joinHint(`${check(s, 'oratory', N.sgTempleDc)}: ${caesarHint(s, N.sgTempleCaesar)} and Dignitas ${sg(N.sgTempleDig)}, or Dignitas ${sg(N.sgTempleFailDig)}`),
        effect: (s) => {
          meetRuler(s, 'parthia', `gave back the eagles of ${sgOf(s)} in 20 BC, when you were in Caesar's train in Syria`);
          if (fx.roll(s, fx.checkChance(s, 'oratory', N.sgTempleDc))) {
            return fx.join(`You put it to ${cname(s)} at dinner, in the hearing of his friends: let Mars the Avenger, who was promised a temple at Philippi, keep the eagles he has brought home. He likes it. The Senate will vote a small round temple on the Capitol to hold them until the great one in his Forum is finished, and the story of who said it first goes round the camp`, caesarOp(s, N.sgTempleCaesar), fx.dignitas(s, N.sgTempleDig));
          }
          return fx.join(`You put it to ${cname(s)} at dinner. He smiles: he vowed a temple to Mars the Avenger at Philippi, long before you thought of it, and his friends laugh`, fx.dignitas(s, N.sgTempleFailDig));
        } },
    ],
  },

  // 20 BC. Josephus, Antiquities 15.187–195 (Herod before Octavian at Rhodes, 30 BC), 15.217 (Gadara given him), 15.354–360
  // (the Gadarenes accuse him before Caesar in Syria and kill themselves when he will not hear them; Zenodorus dies at
  // Antioch and his country goes to Herod)
  comes_herodes: {
    id: 'comes_herodes', image: '👑', title: () => 'Herod and the Gadarenes', valid: still('comes_herodes'),
    text: (s) => {
      const h = rulerNow(s, 'judaea') ?? 'Herod';
      const came = h === 'Herod' ? `King Herod of the Jews has come up to wait on him, as he waited on him at Rhodes ten years ago with his diadem in his hand` : `${h}, who rules the Jews, has come up to wait on him`;
      return `${cname(s)} holds court in Syria, and ${came}. Men of Gadara have come too, from the Greek city ${cname(s)} gave the king after Actium, to accuse him of violence, plunder and the pulling down of their temples. Zenodorus, whose lands beyond the Jordan the king wants, is said to have put them up to it; he lies sick at Antioch. ${cname(s)} hears them in his tent. The king does not answer them. He sits beside Caesar while they speak, and his friends watch who is listening.`;
    },
    options: [
      { label: 'Take the Gadarenes\' part: a Greek city deserves a hearing.', hint: (s) => joinHint(`Dignitas ${sg(N.heGadDig)}`, regardHint(s, 'judaea', N.heGadRegard), caesarHint(s, N.heGadCaesar)),
        effect: (s) => {
          meetRuler(s, 'judaea', 'was accused by the Gadarenes before Augustus in 20 BC; you took their part');
          return fx.join(`You ask ${cname(s)}, in the hearing of the tent, whether the Gadarenes may at least be heard to the end. They are, and it changes nothing: he has made up his mind about the king. That night some of the Gadarenes, seeing which way he leans, cut their own throats or throw themselves from the cliffs into the river rather than go home. The Greek cities of the coast remember who asked for them`, fx.dignitas(s, N.heGadDig), regard(s, 'judaea', N.heGadRegard), caesarOp(s, N.heGadCaesar));
        } },
      { label: 'Stand with the king\'s friends: he keeps Judaea quiet for Rome.', hint: (s) => joinHint(regardHint(s, 'judaea', N.heKingRegard), caesarHint(s, N.heKingCaesar), `Dignitas ${sg(N.heKingDig)}`),
        effect: (s) => {
          meetRuler(s, 'judaea', 'came to Augustus in Syria in 20 BC; you stood with his friends against the Gadarenes');
          return fx.join(`You stand among the king's friends while the Gadarenes speak, and say afterwards that he has kept Judaea quiet for Rome for seventeen years. ${cname(s)} dismisses the accusers, and some of them kill themselves that night rather than go home. When Zenodorus dies at Antioch, ${cname(s)} gives the king his country`, regard(s, 'judaea', N.heKingRegard), caesarOp(s, N.heKingCaesar), fx.dignitas(s, N.heKingDig));
        } },
      { label: 'Keep silent, and watch how Caesar does it.', hint: () => `Intrigue +1, Stress ${sg(N.heWatchStress)}`,
        effect: (s) => {
          meetRuler(s, 'judaea', 'came to Augustus in Syria in 20 BC, when you were in Caesar\'s train');
          return fx.join(`You watch. ${cname(s)} lets the Gadarenes talk themselves out and says nothing until they have done; then he turns to the king and asks about the harvest. That is the whole judgment, and everyone in the tent understands it. Some of the Gadarenes kill themselves that night rather than go home, and when Zenodorus dies at Antioch, ${cname(s)} gives his country to the king`, fx.improve(s, 'intrigue', 1), fx.stress(s, N.heWatchStress));
        } },
    ],
  },

  // 20 BC. Strabo 15.1.73 (Nicolaus of Damascus saw the envoys at Daphne by Antioch: a letter in Greek on a skin from a king
  // of six hundred kings; three envoys left of many; naked, perfumed servants; the armless boy, snakes of ten cubits, a
  // river turtle of three, a partridge bigger than a vulture; the holy man of Bargosa who burned himself at Athens);
  // Dio 54.9.8–10 (tigers first seen by Romans; the boy who used his feet as hands; Zarmarus' pyre); Pliny, Natural
  // History 8.65 (Augustus first showed a tame tiger at the dedication of the theatre of Marcellus)
  comes_indi: {
    id: 'comes_indi', image: '🎁', title: () => 'The Envoys from India', valid: still('comes_indi'),
    text: (s) => { const k = rulerNow(s, 'india'); return `At Daphne, among the laurels outside Antioch, the strangest embassy ${poss(cname(s))} companions have ever seen has stopped to rest on its way to him. It comes from an Indian king${k ? `, ${k},` : ''} who writes in Greek on a skin that he rules six hundred kings and wishes to be Caesar's friend, and will let him pass through his country wherever he likes. Many set out; three are left. Their servants, naked but for loincloths and smelling of perfume, lead the gifts: tigers, which no Roman has ever seen, a snake ten cubits long, a river turtle of three cubits, a partridge bigger than a vulture, and a boy born without arms who draws a bow and throws a javelin with his feet. One of the three envoys, a holy man named Zarmarus, says little and sits watching the fires.`; },
    options: [
      { label: 'Sit with Zarmarus, and ask him about his country.', hint: (s) => joinHint(regardHint(s, 'india', N.inSitRegard), 'Learning +1'),
        effect: (s) => {
          did(s, 'indi', 'sat');
          if (stands(s, 'india')) knowExterus(s, 'india', 'Zarmarus', 'envoy', { note: 'came with the Indian embassy to Augustus in 20 BC; you sat with him at Daphne' });
          return fx.join('You sit with him by the fire through an evening, with an interpreter who knows Greek and his tongue. He asks more than he answers: what Romans believe happens after death, and why they fear it. He says that he has lived well and wants nothing more, and smiles when you ask him what he means', regard(s, 'india', N.inSitRegard), fx.improve(s, 'learning', 1));
        } },
      { label: 'Take charge of the tigers for Caesar\'s games.', hint: (s) => joinHint(caesarHint(s, N.inTigerCaesar), `Stress ${sg(N.inTigerStress)}`, `a ${pct(N.inTigerOdds)} chance a tiger mauls you (Health ${sg(N.inTigerHealth)})`),
        effect: (s) => {
          did(s, 'indi', 'tiger');
          const mauled = fx.roll(s, N.inTigerOdds);
          return fx.join(`You take over the tigers, their keepers and their cages, and learn more than you wanted about what a tiger eats. ${cname(s)} means to show one in Rome, tamed, on the stage of a new theatre`, mauled ? 'One evening a keeper is careless with a cage door, and a paw opens your arm to the bone' : '', mauled ? fx.health(s, N.inTigerHealth) : '', caesarOp(s, N.inTigerCaesar), fx.stress(s, N.inTigerStress));
        } },
      { label: 'Help Caesar\'s secretaries answer the king\'s letter in Greek.', hint: (s) => joinHint(`${check(s, 'learning', N.inLetterDc)}: ${caesarHint(s, N.inLetterCaesar)}, ${regardHint(s, 'india', N.inLetterRegard)} and Dignitas ${sg(N.inLetterDig)}, or Dignitas ${sg(N.inLetterFailDig)}`),
        effect: (s) => {
          did(s, 'indi', 'letter');
          if (fx.roll(s, fx.checkChance(s, 'learning', N.inLetterDc))) {
            meetRuler(s, 'india', 'wrote to Augustus in 20 BC asking to be his friend; you helped write the answer');
            return fx.join(`You find the words: Caesar thanks the king for his friendship and his gifts, and is glad to hear that the roads of India are open to his people. ${cname(s)} reads it twice and changes nothing`, caesarOp(s, N.inLetterCaesar), regard(s, 'india', N.inLetterRegard), fx.dignitas(s, N.inLetterDig));
          }
          return fx.join('Your Greek is good enough for Rome and not for a king; a secretary corrects you twice in front of the others, and the letter goes out in his words', fx.dignitas(s, N.inLetterFailDig));
        } },
    ],
  },

  // AD 66. Suetonius, Nero 20.3 (the Augustiani and the kinds of applause), 21.3 (Hercules mad, in chains), 22.3
  // (Corcyra), 23.2 (no one might leave the theatre; births on the benches, men carried out as dead); Vespasian 4.4
  // (he slept while Nero sang in Greece and was disgraced), 14 (Phoebus); 4.1 (thirty battles in Britain)
  comes_theatrum: {
    id: 'comes_theatrum', image: '🎭', title: () => 'No One Leaves the Theatre', valid: still('comes_theatrum'),
    text: (s) => `${cname(s)} is singing. He sang at Corcyra before the altar of Jupiter as soon as he landed, and he has sung at every festival in Greece since; today it is a tragedy, the madness of Hercules, and he plays it in the mask and the chains himself. While Caesar performs the doors are shut and no one may leave for any reason: women have given birth on the benches, and men have pretended to be dead to be carried out. His freedmen walk the rows to see who claps and who does not. Beside you Flavius Vespasianus, a consular of fifty-seven who fought thirty battles in Britain for Claudius, is nodding over his knees, and the freedman Phoebus is coming down the steps.`,
    options: [
      { label: 'Nudge Vespasian awake before Phoebus reaches him.', hint: (s) => joinHint(`Stress ${sg(N.thWakeStress)}`, `a ${pct(N.thWakeOdds)} chance Phoebus sees you do it (${caesarHint(s, N.thWakeCaesar)})`, 'Vespasian will be grateful'),
        effect: (s) => {
          did(s, 'theatrum', 'woke');
          const seen = fx.roll(s, N.thWakeOdds);
          return fx.join('You put an elbow into Vespasian\'s ribs. He wakes with a grunt, sees Phoebus three rows away and claps like a man who has been listening all along. He says nothing afterwards, but he gives you a long look, and nods', fx.stress(s, N.thWakeStress), seen ? `Phoebus saw your elbow, and ${cname(s)} hears of it` : '', seen ? caesarOp(s, N.thWakeCaesar) : '');
        } },
      { label: 'Applaud louder than anyone, so the freedmen remember your face.', hint: (s) => joinHint(caesarHint(s, N.thClapCaesar), `Stress ${sg(N.thClapStress)}`, `Dignitas ${sg(N.thClapDig)}`),
        effect: (s) => {
          did(s, 'theatrum', 'clap');
          return fx.join(`You clap until your hands sting, in the rhythms the Augustiani lead, the young men ${cname(s)} keeps to start the applause: the buzz, the tiles and the jars. Phoebus marks you down as a man of taste. Vespasian beside you is not so lucky: he is found asleep and told to keep out of Caesar's sight`, caesarOp(s, N.thClapCaesar), fx.stress(s, N.thClapStress), fx.dignitas(s, N.thClapDig));
        } },
      { label: 'Slip out with the men who are carried out as dead.', hint: (s) => joinHint(`a ${pct(N.thSlipOdds)} chance you are found out (${caesarHint(s, N.thSlipCaesar)}, Dignitas ${sg(N.thSlipDig)})`, `otherwise Stress ${sg(N.thSlipStress)}`),
        effect: (s) => {
          did(s, 'theatrum', 'slip');
          if (fx.roll(s, N.thSlipOdds)) return fx.join(`You lie down on a bier among the dead and are carried out past the guards with a cloak over your face. At the gate a freedman lifts the cloak. ${cname(s)} is told by evening`, caesarOp(s, N.thSlipCaesar), fx.dignitas(s, N.thSlipDig));
          return fx.join('You lie down on a bier among the dead and are carried out into the sunlight, where you walk off to the baths and a long cup of wine. Vespasian is less lucky: found asleep, he is told to keep out of Caesar\'s sight', fx.stress(s, N.thSlipStress));
        } },
    ],
  },

  // AD 67. Dio 63.17.5–6 (Nero called Corbulo father and benefactor and summoned him; at Cenchreae he was ordered to die and
  // struck himself, saying "Axios"); Suetonius, Nero 36.1 (Vinicianus' plot at Beneventum); Tacitus, Annals 15.29
  // (Tiridates laid his diadem before Nero's statue)
  comes_corbulo: {
    id: 'comes_corbulo', image: '🗡', title: () => 'Corbulo at Cenchreae', valid: still('comes_corbulo'),
    text: (s) => { const t = rulerNow(s, 'armenia'); return `Gnaeus Domitius Corbulo has come to Greece. ${cname(s)} wrote to him in Syria in the warmest words, calling him father and benefactor and asking him to come, and now his ship is in at Cenchreae, the harbour of Corinth on the eastern sea. It was Corbulo who held Armenia against the Parthians and made ${t ? `${t}, who rules it now as Rome's friend,` : 'its king'} lay his diadem at the feet of Caesar's statue; the soldiers say he is the best general alive. His son-in-law Annius Vinicianus is said to have plotted against Caesar at Beneventum. Corbulo comes ashore with his staff, expecting to be received. Caesar's men are on the quay with other orders, and you are among the friends sent to greet him.`; },
    options: [
      { label: 'Get to him first, and tell him what waits on the quay.', hint: (s) => joinHint(`a ${pct(N.coWarnOdds)} chance Caesar's men see you (${caesarHint(s, N.coWarnCaesar)}, Stress ${sg(N.coWarnStress)})`, `Dignitas ${sg(N.coWarnDig)} among his officers either way`),
        effect: (s) => {
          const seen = fx.roll(s, N.coWarnOdds);
          return fx.join('You push through to the gangway and say it in three words, low. Corbulo looks at you, and at the men on the quay, and understands. He takes a sword from the nearest of his officers and drives it into his own breast, saying one Greek word: Axios, I deserved it. His officers will not forget who warned him', seen ? 'Nor will Caesar\'s men' : '', seen ? caesarOp(s, N.coWarnCaesar) : '', seen ? fx.stress(s, N.coWarnStress) : '', fx.dignitas(s, N.coWarnDig));
        } },
      { label: 'Stand with Caesar\'s men, and say nothing.', hint: (s) => joinHint(caesarHint(s, N.coQuayCaesar), `Stress ${sg(N.coQuayStress)}`, `Dignitas ${sg(N.coQuayDig)}`),
        effect: (s) => fx.join(`You stand with the others in the morning sun. Corbulo sees the soldiers and the faces of Caesar's friends, and understands before anyone speaks. He takes a sword from the nearest of his officers and drives it into his own breast, saying one Greek word: Axios, I deserved it. You are among the men who write to ${cname(s)} that it is done`, caesarOp(s, N.coQuayCaesar), fx.stress(s, N.coQuayStress), fx.dignitas(s, N.coQuayDig)) },
      { label: 'Ask that his freedmen take his body home to his widow and daughters.', hint: (s) => joinHint(caesarHint(s, N.coBodyCaesar), `Dignitas ${sg(N.coBodyDig)}`),
        effect: (s) => fx.join(`He dies on the quay by his own hand, with one Greek word: Axios, I deserved it. You ask Caesar's men to let his freedmen take the body home to his widow and his daughters, and they look at each other and allow it. ${cname(s)} hears that you asked`, caesarOp(s, N.coBodyCaesar), fx.dignitas(s, N.coBodyDig)) },
    ],
  },

  // AD 67. Suetonius, Nero 19.2 (the golden mattock, the first basket), 24.1 (victors' statues thrown down), 24.2 (the
  // freedom of Greece at the Isthmian games); Pausanias 7.17.3 (Sardinia to the Senate instead); ILS 8794 (28 November
  // 67); Plutarch, Flamininus 10 (196 BC); Josephus, Jewish War 3.540 (six thousand young prisoners sent to the Isthmus)
  comes_isthmus: {
    id: 'comes_isthmus', image: '🧺', title: () => 'The Freedom of Greece', valid: still('comes_isthmus'),
    text: (s) => {
      const judaea = !!s.sflags.hw_jewish && s.sflags.hw_jewish !== 'missed';
      return `At the Isthmian Games ${cname(s)} stands up in the stadium and proclaims, in his own voice, that all Greece is free and shall pay no tribute, as Flamininus proclaimed it on the same ground two hundred and sixty-two years ago; the Senate will have Sardinia instead of the province. The Greeks weep, throw flowers and shout his name. The next day he digs the first earth of a canal through the Isthmus with a golden mattock, to the sound of trumpets, and carries the first basket away on his own shoulders. The digging is done by convicts${judaea ? ' and by six thousand young Jewish prisoners whom Vespasian has sent from Galilee' : ' from every province'}.`;
    },
    options: [
      { label: 'Take a basket, and carry earth after Caesar.', hint: (s) => joinHint(caesarHint(s, N.isBasketCaesar), `Health ${sg(N.isBasketHealth)}`),
        effect: (s) => fx.join(`You take a basket from a guardsman, fill it at the trench and carry it after Caesar, to cheers from the Greeks. ${cname(s)} laughs and calls you a true friend of the work. Your back reminds you of it for a week`, caesarOp(s, N.isBasketCaesar), fx.health(s, N.isBasketHealth)) },
      { label: 'Let the council of Corinth put up your statue beside Caesar\'s.', hint: (s) => joinHint(`−${den(N.isStatueCost)} for the base and the feast`, `Dignitas ${sg(N.isStatueDig)}`, `a ${pct(N.isStatueOdds)} chance Caesar takes it ill (${caesarHint(s, N.isStatueCaesar)})`),
        effect: (s) => {
          const ill = fx.roll(s, N.isStatueOdds);
          return fx.join('The council of Corinth votes you a statue in bronze, and you pay for the base and the feast. The Greeks are good at this', fx.money(s, -N.isStatueCost), fx.dignitas(s, N.isStatueDig), ill ? `${cname(s)} has had the statues of every past victor of the games thrown down so that no name shines beside his, and somebody tells him about yours` : '', ill ? caesarOp(s, N.isStatueCaesar) : '');
        } },
      { label: 'Tell Caesar in private that the treasury will miss Greece\'s tribute.', hint: (s) => joinHint(`${check(s, 'oratory', N.isTributeDc)}: ${caesarHint(s, N.isTributeCaesar)} and Dignitas ${sg(N.isTributeDig)}, or ${caesarHint(s, N.isTributeFailCaesar)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'oratory', N.isTributeDc))) return fx.join(`You choose your moment after dinner and put it as a joke: the Greeks' gratitude is the only tax they pay now. ${cname(s)} laughs and says the Greeks have earned it by having ears. But he looks at you afterwards as a man who dares, and so do his friends`, caesarOp(s, N.isTributeCaesar), fx.dignitas(s, N.isTributeDig));
          return fx.join(`You choose your moment badly. ${poss(cname(s))} face goes red, and he asks whether you are counting coins while he gives a nation its freedom. The friends around him look away from you`, caesarOp(s, N.isTributeFailCaesar));
        } },
    ],
  },

  // AD 102. Dio 68.9.3–4 (Trajan took walled forts on the mountains and found in them the arms, the engines, the captives
  // and the standard lost under Fuscus; Maximus took the king's sister and a strong place); Dio 67.6.5 (Fuscus killed with
  // his army), 67.7.4 (Domitian gave Decebalus craftsmen of every art of peace and war)
  comes_signum: {
    id: 'comes_signum', image: '🦅', title: () => 'Fuscus\' Standard', valid: still('comes_signum'),
    text: (s) => { const k = rulerNow(s, 'dacians') ?? 'the king'; return `${cname(s)} is taking the strongholds of ${k} one by one: walled forts on the mountain tops, reached by tracks a mule can hardly climb. In one of them the soldiers have found the arms and the siege engines the Dacians took from Roman armies, Roman prisoners in chains, and a standard that was lost when Cornelius Fuscus, prefect of Domitian's guard, was cut down with his army beyond the Danube. Among the prisoners are some of the engineers Domitian sent the king under his peace, who built those engines for him. And a rider has come from Laberius Maximus, governor of Lower Moesia: he has stormed a strong place in the hills and taken the king's own sister in it.`; },
    options: [
      { label: 'Ask to carry the standard down to the camp.', hint: (s) => joinHint(caesarHint(s, N.fsParadeCaesar), `Dignitas ${sg(N.fsParadeDig)}`),
        effect: (s) => fx.join(`You carry it down the mountain at the head of the column, its cloth black with old smoke, and the legions cheer it into the camp. ${cname(s)} has it set up before his tent and makes the sacrifice himself`, caesarOp(s, N.fsParadeCaesar), fx.dignitas(s, N.fsParadeDig)) },
      { label: 'Talk engines with the engineers, and learn what they built for the king.', hint: (s) => joinHint(`${check(s, 'learning', N.fsAskDc)}: ${caesarHint(s, N.fsAskCaesar)} and Dignitas ${sg(N.fsAskDig)}, or Stress ${sg(N.fsAskFailStress)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'learning', N.fsAskDc))) return fx.join(`You sit with them in the prisoners' pen and talk of torsion springs and counterweights until they forget to be afraid of you. They tell you which forts have springs of their own, which walls they built and where they skimped, and you carry it all to ${cname(s)}`, caesarOp(s, N.fsAskCaesar), fx.dignitas(s, N.fsAskDig));
          return fx.join('They are frightened men who built engines for a barbarian king, and they know what Rome does to deserters. They tell you nothing you can use', fx.stress(s, N.fsAskFailStress));
        } },
      { label: 'See that the king\'s sister is treated with honour.', hint: (s) => joinHint(regardHint(s, 'dacians', N.fsSisterRegard), caesarHint(s, N.fsSisterCaesar)),
        effect: (s) => {
          meetRuler(s, 'dacians', 'king of the Dacians; his sister was taken by Laberius Maximus in AD 102, and you saw that she was treated with honour');
          return fx.join(`You ride to Maximus' camp and see her lodged in a tent of her own, with her women about her and a guard to keep the soldiers away. ${cname(s)} thinks you soft and says so; her brother hears of it`, regard(s, 'dacians', N.fsSisterRegard), caesarOp(s, N.fsSisterCaesar));
        } },
    ],
  },

  // AD 102. Dio 68.9.4–7 (Decebalus' envoys, the capped nobles, agreed to all; he came before Trajan, threw away his arms
  // and fell on the ground in obeisance; envoys were sent to the Senate to have the peace ratified; a garrison was left at
  // Sarmizegetusa and in the rest of the country), 68.10.3 (he broke the terms soon after)
  comes_supplex: {
    id: 'comes_supplex', image: '👑', title: () => 'The King on His Knees', valid: still('comes_supplex'),
    text: (s) => { const k = rulerNow(s, 'dacians') ?? 'the king'; return `${cap(k)} has come in person. Before the army drawn up in its ranks he walks to the tribunal where ${cname(s)} sits, flings away his sword and his spear and goes down on his face in the dust. His envoys, the nobles who wear the felt cap, have already sworn to everything Caesar asked; now they will be sent to Rome, so that the Senate may make the peace. Roman soldiers are to stay at Sarmizegetusa, the king's own capital, and in forts across his country. In the council tent afterwards the officers are divided: some say that a king who kneels so easily will get up as easily.`; },
    options: [
      { label: 'Say in council that the war should go on to Sarmizegetusa.', hint: (s) => joinHint(caesarHint(s, N.knHardCaesar), `Dignitas ${sg(N.knHardDig)}`),
        effect: (s) => {
          meetRuler(s, 'dacians', 'knelt before Trajan in AD 102; you said in council that the war should go on');
          return fx.join(`You say it plainly: a king who kneels with his capital still standing behind him is resting, not beaten. ${cname(s)} has made up his mind for peace and does not thank you for it, but the old officers remember who said it`, caesarOp(s, N.knHardCaesar), fx.dignitas(s, N.knHardDig));
        } },
      { label: 'Speak for the peace: the legions have earned their winter.', hint: (s) => joinHint(caesarHint(s, N.knTermsCaesar), regardHint(s, 'dacians', N.knTermsRegard)),
        effect: (s) => {
          meetRuler(s, 'dacians', 'knelt before Trajan in AD 102; you spoke for his peace in council');
          return fx.join(`You say that the king has given up everything Rome went to war for, and that the men have earned their winter quarters. ${cname(s)} nods, since it is what he means to do. The king's envoys learn who spoke for them`, caesarOp(s, N.knTermsCaesar), regard(s, 'dacians', N.knTermsRegard));
        } },
      { label: 'Watch the king\'s face while he kneels.', hint: (s) => joinHint(`${check(s, 'intrigue', N.knWatchDc)}: ${caesarHint(s, N.knWatchCaesar)} and Dignitas ${sg(N.knWatchDig)}, or Stress ${sg(N.knWatchFailStress)}`),
        effect: (s) => {
          meetRuler(s, 'dacians', 'knelt before Trajan in AD 102; you watched his face');
          if (fx.roll(s, fx.checkChance(s, 'intrigue', N.knWatchDc))) return fx.join(`He keeps his eyes down, but you see where they go when he gets up: to the Roman engines, to the bridges of boats, to the forts on the ridges. That evening you tell ${cname(s)} that the man was counting, not grieving. He says he thought so too, and that the garrisons will stay`, caesarOp(s, N.knWatchCaesar), fx.dignitas(s, N.knWatchDig));
          return fx.join('You watch him the whole morning and see only a tired man in the dust. You cannot tell what he is thinking, and it troubles your sleep', fx.stress(s, N.knWatchFailStress));
        } },
    ],
  },

  // AD 105. Dio 68.11.3 (Decebalus sent deserters into Moesia to kill Trajan, who was easy to approach and saw anyone who
  // asked; one was arrested on suspicion and under torture told the plot); Eutropius 8.5 (Trajan answered friends who
  // blamed his openness that he would be the emperor to private men that he had wished for when he was one)
  comes_insidiae: {
    id: 'comes_insidiae', image: '🗡', title: () => 'The Deserters', valid: still('comes_insidiae'),
    text: (s) => `${cname(s)} lives in his camp on the Danube as he lived in Rome, with his door open: soldiers, traders and men with petitions come and go all day. One of the Dacian deserters who came over this summer has been taken by the guards on suspicion, and under torture he has told them everything. The king sent him and others into Moesia to kill Caesar, and the others are still somewhere in the camp.`,
    options: [
      { label: 'Help the guards find the others.', hint: (s) => joinHint(`${check(s, 'intrigue', N.dsHuntDc)}: ${caesarHint(s, N.dsHuntCaesar)} and Dignitas ${sg(N.dsHuntDig)}, or Stress ${sg(N.dsHuntFailStress)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'intrigue', N.dsHuntDc))) return fx.join(`You go through the camp with the guards and the prisoner's own words: who came over with him, where they ate, who asked about Caesar's hours. By the third night two more are in chains, and one of them has a knife sewn into the lining of his cloak. ${cname(s)} hears whose questions found them`, caesarOp(s, N.dsHuntCaesar), fx.dignitas(s, N.dsHuntDig));
          return fx.join('You question cooks, grooms and traders for a week and catch nobody. The others, if there were others, have slipped back over the river, and you sleep badly the whole time', fx.stress(s, N.dsHuntFailStress));
        } },
      { label: 'Beg Caesar to shut his door until the war is over.', hint: (s) => joinHint(caesarHint(s, N.dsDoorCaesar), `Dignitas ${sg(N.dsDoorDig)}`),
        effect: (s) => fx.join(`You say it in front of his friends: Rome cannot afford a Caesar who lets any Dacian with a petition into his tent. ${cname(s)} answers that he means to be the Caesar to private men that he wished for when he was one of them, and keeps his door open. The others saw you dare to say it`, caesarOp(s, N.dsDoorCaesar), fx.dignitas(s, N.dsDoorDig)) },
      { label: 'Sleep across the door of his tent.', hint: (s) => joinHint(caesarHint(s, N.dsWatchCaesar), `a ${pct(N.dsWatchOdds)} chance a knife finds you in the dark (Health ${sg(N.dsWatchHealth)})`),
        effect: (s) => {
          const hit = fx.roll(s, N.dsWatchOdds);
          return fx.join(`You lay your blankets across the entrance of his tent for a month, with a sword by your hand. ${cname(s)} steps over you every morning and pretends not to be touched`, hit ? 'On the ninth night a man steps over you in the dark. You catch his ankle, and his knife catches your arm before the guards drag him off' : '', hit ? fx.health(s, N.dsWatchHealth) : '', caesarOp(s, N.dsWatchCaesar));
        } },
    ],
  },

  // AD 105. Dio 68.12.1–5 (Decebalus lured Longinus, commander of the troops in Dacia, to a parley, seized him and questioned
  // him publicly; asked for his country to the Danube and his war costs back as the price; Trajan answered ambiguously;
  // Longinus got poison through his freedman, sent him to Trajan with a letter of entreaty, and drank it at night;
  // Decebalus offered the body and ten captives for the freedman; Trajan kept him, his safety weighing more with the
  // empire's dignity than Longinus' burial)
  comes_longinus: {
    id: 'comes_longinus', image: '✉', title: () => 'The Price of Longinus', valid: still('comes_longinus'),
    text: (s) => { const k = rulerNow(s, 'dacians') ?? 'the king'; return `${cap(k)} has played an old trick. He asked Pompeius Longinus, who commands the troops in Dacia and has given the king more trouble than any other Roman, to come and talk terms, and when Longinus came he had him seized and questioned before his nobles about Caesar's plans. Longinus told him nothing. Now the king's envoy is in the camp with his price for Longinus' life: all the country back to the Danube, and every denarius the king has spent on the war paid back to him. ${cname(s)} turns it over in council and asks his friends what he should answer.`; },
    options: [
      { label: 'Help Caesar word an answer that promises nothing.', hint: (s) => joinHint(caesarHint(s, N.lgAnswerCaesar), `Dignitas ${sg(N.lgAnswerDig)}`),
        effect: (s) => fx.join(`You and ${cname(s)} write it together, word by word: an answer from which the king can learn neither that Rome prizes Longinus too highly to let him die, nor so little that he is worth keeping alive. The envoy reads it twice and rides away puzzled`, longinusEnd(s), caesarOp(s, N.lgAnswerCaesar), fx.dignitas(s, N.lgAnswerDig)) },
      { label: 'Urge Caesar to pay: a consular is worth a strip of riverbank.', hint: (s) => joinHint(caesarHint(s, N.lgPayCaesar), regardHint(s, 'dacians', N.lgPayRegard)),
        effect: (s) => {
          meetRuler(s, 'dacians', 'seized Pompeius Longinus at a parley in AD 105; you urged Trajan to pay his price');
          return fx.join(`You say it: Longinus has served Rome all his life, and Rome can buy him back. ${cname(s)} hears you out coldly. He will not buy his officers from a king who breaks his word, and the envoy hears who spoke for paying`, longinusEnd(s), caesarOp(s, N.lgPayCaesar), regard(s, 'dacians', N.lgPayRegard));
        } },
      { label: 'Get word to Longinus in the king\'s camp.', hint: (s) => joinHint(`${check(s, 'intrigue', N.lgWordDc)}: ${caesarHint(s, N.lgWordCaesar)} and Dignitas ${sg(N.lgWordDig)}, or Stress ${sg(N.lgWordFailStress)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'intrigue', N.lgWordDc))) return fx.join('A Dacian trader who sells to both camps carries your few lines across in the sole of his boot: Caesar has not forgotten him. Longinus reads them, and burns them', longinusEnd(s), caesarOp(s, N.lgWordCaesar), fx.dignitas(s, N.lgWordDig));
          return fx.join('Your messenger never comes back, and you never learn whether your letter reached him', longinusEnd(s), fx.stress(s, N.lgWordFailStress));
        } },
    ],
  },

  // AD 113. Dio 68.17.1–3 (Trajan's war for glory; Osroes' envoys met him at Athens asking peace, saying he had deposed
  // Exedares and asking Armenia for Parthamasiris; Trajan took no gifts and answered that friendship is judged by deeds)
  comes_athenae: {
    id: 'comes_athenae', image: '🤝', title: () => 'The Envoys at Athens', valid: still('comes_athenae'),
    text: (s) => { const k = rulerNow(s, 'parthia'); return `At Athens, on ${poss(cname(s))} way east, envoys meet him from ${k ? `${k}, King of Kings` : 'the King of Kings'}. They bring gifts and a letter. The king asks for peace${atWarWithRome(s, 'parthia') ? ', though the war on the frontier has already begun,' : ''} and says he has deposed Exedares, the king of Armenia whom Rome disliked, and asks that Armenia be given to his nephew Parthamasiris, who will ask Rome for the diadem as the custom is. ${cname(s)} will not take the gifts and gives no answer to the letter, except that friendship is judged by deeds and not by words, and that when he reaches Syria he will do what is right. The envoys are lodged in the city, and their leader sends to ask whether any of Caesar's friends will dine with him.`; },
    options: [
      { label: 'Dine with the envoys, and tell them what Trajan would take.', hint: (s) => joinHint(regardHint(s, 'parthia', N.atDineRegard), `a ${pct(N.atDineOdds)} chance ${cname(s)} hears of it and takes it ill (${caesarHint(s, N.atDineCaesar)})`),
        effect: (s) => {
          meetRuler(s, 'parthia', 'sent envoys to Trajan at Athens in AD 113; you dined with them');
          const heardOf = fx.roll(s, N.atDineOdds);
          return fx.join(`You dine with them in the house they have been lent, and tell them over the wine what everyone at Caesar's table knows: that a prince who asks Rome for Armenia's diadem may get it, and one who takes it will not. They listen very carefully`, regard(s, 'parthia', N.atDineRegard), heardOf ? `${cname(s)} hears whom you dined with, and asks you coldly who sent you` : '', heardOf ? caesarOp(s, N.atDineCaesar) : '');
        } },
      { label: 'Urge Caesar to take the gifts, and let the king keep his face.', hint: (s) => joinHint(caesarHint(s, N.atGiftsCaesar), regardHint(s, 'parthia', N.atGiftsRegard)),
        effect: (s) => {
          meetRuler(s, 'parthia', 'sent envoys to Trajan at Athens in AD 113; you urged that his gifts be taken');
          return fx.join(`You say it in council: a king who sends gifts and asks for peace has already given in, and need not be made to kneel. ${cname(s)} hears you without a word and sends the gifts back. The envoys hear who spoke for taking them`, caesarOp(s, N.atGiftsCaesar), regard(s, 'parthia', N.atGiftsRegard));
        } },
      { label: 'Say, as Trajan does, that friendship is judged by deeds.', hint: (s) => joinHint(caesarHint(s, N.atDeedsCaesar), regardHint(s, 'parthia', N.atDeedsRegard), `Dignitas ${sg(N.atDeedsDig)}`),
        effect: (s) => {
          meetRuler(s, 'parthia', 'sent envoys to Trajan at Athens in AD 113, and was sent back his gifts');
          return fx.join(`You say it in the hearing of the envoys, and ${cname(s)} gives you a soldier's nod. The envoys go home with their gifts and their letter, and with your name`, caesarOp(s, N.atDeedsCaesar), regard(s, 'parthia', N.atDeedsRegard), fx.dignitas(s, N.atDeedsDig));
        } },
    ],
  },

  // AD 114. Dio 68.18.2–68.19.2 (Parthamasiris' letters, signed king and then not; Anchialus, king of the Heniochi and
  // Machelones, given gifts at Satala); Eutropius 8.3 (the kings of the Iberians, Sauromatae, Bosporans, Arabs, Osroeni
  // and Colchians taken into submission; 8.3.1, a king given to the Albanians). Anchialus is written into the record
  // under Iberia's court (caucasus), which keeps the peoples of the Caucasus coast; the Albanians are their own court.
  comes_satala: {
    id: 'comes_satala', image: '👑', title: () => 'The Kings at Satala', valid: still('comes_satala'),
    text: (s) => {
      const bos = rulerNow(s, 'bosporus'), ib = rulerNow(s, 'caucasus'), arm = rulerNow(s, 'armenia');
      // Iberia and Albania each by its own footing (two powers since Round 508)
      const friendly = (id: string): boolean => stands(s, id) && ['ally', 'client', 'friend'].includes(footing(s, id));
      const ibF = friendly('caucasus'), alF = friendly('albania');
      const iberians = ib ? `${ib}, king of the Iberians, and the princes of the Colchians` : 'The princes of the Iberians and the Colchians';
      const north = ibF && alF ? `${ib ? `${ib}, king of the Iberians, and the princes of the Colchians and the Albanians` : 'The princes of the Iberians, the Colchians and the Albanians'} send men to say they are Rome's friends.`
        : ibF ? `${iberians} send men to say they are Rome's friends. The Albanians send no one.`
        : alF ? 'The princes of the Colchians and the Albanians send men to say they are Rome\'s friends. The Iberians send no one.'
        : 'The Iberians and the Albanians send no one.';
      return `At Satala, where the Armenian highlands begin, ${cname(s)} has gathered his army, and the kings of the north come in to him. Anchialus, king of the Heniochi and the Machelones, who live along the Black Sea coast under the Caucasus, comes in person with gifts and is given gifts in return. ${bos && stands(s, 'bosporus') ? `Envoys of ${bos}, king of the Bosporus, have crossed the sea from Panticapaeum. ` : ''}${north} ${arm ? `The Parthian prince ${arm} has written asking to be received as king of Armenia, signing himself king; ${cname(s)} has not answered him.` : 'Armenia has no king to write to him.'}`;
    },
    options: [
      { label: 'Take charge of Anchialus and his gifts.', hint: (s) => joinHint(regardHint(s, 'caucasus', N.saKingsRegard), caesarHint(s, N.saKingsCaesar)),
        effect: (s) => {
          if (stands(s, 'caucasus')) knowExterus(s, 'caucasus', 'Anchialus', 'king', { note: 'king of the Heniochi and the Machelones, who came to Trajan at Satala in AD 114; you received him in the camp' });
          return fx.join('You see to the king\'s tents, his horses and his interpreters, and sit beside him when Caesar gives him his gifts: a cup, a robe and a horse with silver trappings. He has a long memory for kindnesses, he tells you, and a short road home', regard(s, 'caucasus', N.saKingsRegard), caesarOp(s, N.saKingsCaesar));
        } },
      { label: 'Ride out with the scouts towards Elegeia, where the prince waits.', hint: (s) => joinHint(caesarHint(s, N.saScoutCaesar), `Dignitas ${sg(N.saScoutDig)}`, `a ${pct(N.saScoutOdds)} chance of an ambush in the passes (Health ${sg(N.saScoutHealth)})`),
        effect: (s) => {
          const hit = fx.roll(s, N.saScoutOdds);
          return fx.join(`You ride east with the scouts through high, cold valleys and bring back word of the roads, the fords and the prince's camp at Elegeia`, hit ? 'In a narrow pass Armenian horsemen fall on the column, and you take a lance in the shoulder before they are driven off' : '', hit ? fx.health(s, N.saScoutHealth) : '', caesarOp(s, N.saScoutCaesar), fx.dignitas(s, N.saScoutDig));
        } },
      { label: 'Advise Caesar to receive the prince as king, as Nero received Tiridates.', hint: (s) => joinHint(caesarHint(s, N.saCrownCaesar), regardHint(s, 'armenia', N.saCrownRegard)),
        effect: (s) => {
          const arm = rulerNow(s, 'armenia') ?? 'Parthamasiris';
          if (stands(s, 'armenia')) knowExterus(s, 'armenia', arm, 'king', { note: 'asked Trajan for the diadem of Armenia in AD 114; you would have let him keep it' });
          return fx.join(`You say it in council: let the prince come and kneel and take his diadem from Caesar's hand, as Tiridates did from Nero's, and Armenia is Rome's without a war. ${cname(s)} hears you out, and you can see he has made up his mind otherwise. The Armenians hear who spoke for their prince`, caesarOp(s, N.saCrownCaesar), regard(s, 'armenia', N.saCrownRegard));
        } },
    ],
  },

  // AD 115. Dio 68.21.1–3 (Abgar of Osroene had sent gifts but feared to come; his son Arbandes, handsome and in Trajan's
  // favour, won him over; he met Trajan on the road with 250 horses, armour for horse and rider and 60,000 arrows;
  // Trajan kept three suits; at dinner the boy danced a barbarian dance). Edessa was a kingdom under the Parthian crown,
  // so its king is written into the record under Parthia.
  comes_edessa: {
    id: 'comes_edessa', image: '🐎', title: () => 'The King of Edessa\'s Son', valid: still('comes_edessa'),
    text: (s) => { const k = rulerNow(s, 'parthia'); const kk = k ? `King ${k}` : 'the King of Kings'; return `${cname(s)} comes down into Mesopotamia, and at Edessa its king, Abgar, meets him on the road at last. He sent gifts last year but would not come in person, afraid of ${cname(s)} and of ${kk} alike; it was his son Arbandes, a tall and handsome youth who has won ${poss(cname(s))} favour, who talked him round. He brings two hundred and fifty horses, armour for horse and rider, and sixty thousand arrows, and begs pardon for coming late. ${atWarWithRome(s, 'parthia') ? 'Beyond the Tigris the war with Parthia goes on.' : `${cap(kk)} has not met Caesar in the field.`} That night Abgar gives a dinner for ${cname(s)} and his companions, and at the end of it Arbandes dances one of his country's dances for them.`; },
    options: [
      { label: 'Speak for Abgar to Caesar: a king who comes late still comes.', hint: (s) => joinHint(caesarHint(s, N.edSpeakCaesar), `Dignitas ${sg(N.edSpeakDig)}`, 'Abgar will be grateful'),
        effect: (s) => {
          if (stands(s, 'parthia')) knowExterus(s, 'parthia', 'Abgar', 'king', { note: 'king of Edessa, who came to Trajan on the road in AD 115; you spoke for him' });
          return fx.join(`You say it to ${cname(s)} while the horses are led past: Abgar came, and kings who come late are still kings who come. ${cname(s)}, who has already made up his mind to forgive him, is pleased to have been asked. He keeps three suits of armour and tells Abgar to keep the rest, and the king looks for your face in the crowd`, caesarOp(s, N.edSpeakCaesar), fx.dignitas(s, N.edSpeakDig));
        } },
      { label: 'Ask Abgar for a few of the horses Caesar does not take.', hint: (s) => joinHint(`+${den(N.edHorses)}`, `a ${pct(N.edHorsesOdds)} chance ${cname(s)} hears of it (${caesarHint(s, N.edHorsesCaesar)})`),
        effect: (s) => {
          if (stands(s, 'parthia')) knowExterus(s, 'parthia', 'Abgar', 'king', { note: 'king of Edessa, who gave you three of his horses in AD 115' });
          const heardOf = fx.roll(s, N.edHorsesOdds);
          return fx.join('Abgar is glad to give a friend of Caesar three horses with their armour; you sell two of them in Antioch', fx.money(s, N.edHorses), heardOf ? `${cname(s)} hears of it, and says in front of the others that his friends need not beg from kings` : '', heardOf ? caesarOp(s, N.edHorsesCaesar) : '');
        } },
      { label: 'Watch Arbandes dance, and leave the king\'s business to Caesar.', hint: () => `Stress ${sg(N.edDanceStress)}`,
        effect: (s) => {
          if (stands(s, 'parthia')) knowExterus(s, 'parthia', 'Arbandes', 'met', { note: 'son of the king of Edessa, who danced for Trajan in AD 115' });
          return fx.join('You lie back on your couch and watch the dance: a slow beginning, a whirl of sleeves and bells, and a leap that brings the soldiers to their feet. For one evening the war is somewhere else', fx.stress(s, N.edDanceStress));
        } },
    ],
  },

  // AD 115. Dio 68.24–25 (the city full for Trajan's winter; a roar and the earth heaving; trees uprooted; Mount Casius
  // seemed to lean; the consul Pedo killed; Trajan out through a window, led by a figure of more than human stature, and
  // living in the hippodrome; a woman found alive with her suckling child). Malalas 11.275 gives the morning of 13 December.
  comes_terrae_motus: {
    id: 'comes_terrae_motus', image: '🏛', title: () => 'The Earthquake at Antioch', valid: still('comes_terrae_motus'),
    text: (s) => `Antioch is full for the winter. Soldiers, envoys, merchants and men with lawsuits have come from every province to be near ${cname(s)}, and the city has never been so crowded. One morning before dawn there is a roar like a bull's, and the ground heaves. Colonnades fall, houses come down into the streets, trees are torn out by the roots, and Mount Casius above the city seems to lean over and break. Marcus Pedo Vergilianus, one of the consuls, is killed in the ruins. ${cname(s)} gets out through a window with a few cuts, led, he says, by a figure taller than a man. You come to yourself in the street, white with dust, with the cries of the buried coming up out of the rubble.${atWarWithRome(s, 'parthia') ? ' The war beyond the Tigris will have to wait for the spring.' : ''}`,
    options: [
      { label: 'Dig for the buried.', hint: () => joinHint(`Dignitas ${sg(N.tmDigDig)}`, `a ${pct(N.tmDigOdds)} chance of a second shock while you dig (Health ${sg(N.tmDigHealth)})`),
        effect: (s) => {
          const shock = fx.roll(s, N.tmDigOdds);
          return fx.join('You dig with your hands and then with a soldier\'s spade, with anyone who will dig beside you. For days the soldiers go on finding the living under the stones; on the last day a woman is brought out alive with her baby at her breast, having kept it alive on her own milk', shock ? 'A second shock brings a wall down beside you, and a beam catches you across the back' : '', shock ? fx.health(s, N.tmDigHealth) : '', fx.dignitas(s, N.tmDigDig));
        } },
      { label: 'Go and find Caesar.', hint: (s) => joinHint(caesarHint(s, N.tmFindCaesar), `Stress ${sg(N.tmFindStress)}`),
        effect: (s) => fx.join(`You find him in the hippodrome, where he will live in a tent for days for fear of another shock, with a bandaged arm and a soldier's calm. He is glad to see a friend alive and puts you to work: lists of the dead, rations, guards on the ruins`, caesarOp(s, N.tmFindCaesar), fx.stress(s, N.tmFindStress)) },
      { label: 'Get your own household out to the open fields.', hint: () => `Stress ${sg(N.tmOwnStress)}`,
        effect: (s) => fx.join('You count your people in the street, get them out past the falling cornices to the open ground by the river and keep them there for days. All of them live, which not every friend of Caesar can say', fx.stress(s, N.tmOwnStress)) },
    ],
  },

  // AD 116. Dio 68.30.1–2 (Babylon: mounds and ruins; Trajan sacrificed to Alexander in the room where he died; the
  // conquered peoples rose, Seleucia, Nisibis and Edessa; Lusius Quietus and Maximus sent; Maximus beaten and killed;
  // Quietus took Nisibis and burned Edessa)
  comes_babylon: {
    id: 'comes_babylon', image: '⚱', title: () => 'Alexander\'s Room', valid: still('comes_babylon'),
    text: (s) => { const k = rulerNow(s, 'parthia'); return `${cname(s)} has gone to Babylon for its fame, and found nothing worthy of it but mounds, stones and ruins. He sacrifices to the spirit of Alexander in the room of the palace where Alexander died${trajanTook(s) ? ', with Ctesiphon taken behind him' : ''}. While he is there the riders come in one after another: the country behind him has risen. Seleucia has driven out its garrison, Nisibis and Edessa have rebelled, and the soldiers left to hold the new provinces are being killed or thrown out. ${k ? `${k}, King of Kings,` : 'The King of Kings'} is said to be gathering an army again. ${cname(s)} sends for Lusius Quietus and Appius Maximus and gives each of them an army to put it down.`; },
    options: [
      { label: 'Ride with Maximus against the rebels.', hint: (s) => joinHint(`${check(s, 'martial', N.baRideDc)}: Dignitas ${sg(N.baRideDig)} and ${caesarHint(s, N.baRideCaesar)}, or Health ${sg(N.baRideFailHealth)} and Dignitas ${sg(N.baRideFailDig)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'martial', N.baRideDc))) return fx.join(`Maximus is beaten and killed in the hills, but your squadron holds the road open and brings the survivors out, and ${cname(s)} hears your name from every one of them`, fx.dignitas(s, N.baRideDig), caesarOp(s, N.baRideCaesar));
          return fx.join('Maximus is beaten and killed in the hills, and you get out with a spear wound and a handful of men', fx.health(s, N.baRideFailHealth), fx.dignitas(s, N.baRideFailDig));
        } },
      { label: 'Advise Caesar to crown a Parthian prince, and go home while he can.', hint: (s) => joinHint(caesarHint(s, N.baCrownCaesar), regardHint(s, 'parthia', N.baCrownRegard), `Dignitas ${sg(N.baCrownDig)}`),
        effect: (s) => fx.join(`You say it when the others will not: the country cannot be held, and a Parthian prince who owes Rome his crown will hold it better than a garrison. ${cname(s)} does not like to hear it, and he does not forget it either`, caesarOp(s, N.baCrownCaesar), regard(s, 'parthia', N.baCrownRegard), fx.dignitas(s, N.baCrownDig)) },
      { label: 'Ask that Edessa be spared when it is taken again.', hint: (s) => joinHint(caesarHint(s, N.baSpareCaesar), `Dignitas ${sg(N.baSpareDig)}`, regardHint(s, 'parthia', N.baSpareRegard)),
        effect: (s) => {
          const ab = exterus(s, 'parthia', 'Abgar');
          if (ab) noteExterus(s, ab, 'lost his city when Edessa rose and was burned in AD 116', { regard: false });
          return fx.join(`Lusius Quietus takes back Nisibis, besieges Edessa and burns it. Your words were heard and set aside${ab ? '. Of Abgar and his son nothing more is heard' : ''}`, caesarOp(s, N.baSpareCaesar), fx.dignitas(s, N.baSpareDig), regard(s, 'parthia', N.baSpareRegard));
        } },
    ],
  },

  // AD 121. Historia Augusta, Hadrian 10.2–11.1 (he lived as a soldier, on bacon, cheese and posca; marched twenty miles
  // armed; pulled down dining rooms, porticoes and gardens in the camps), 12.6–7 (the palisade of great stakes; a king
  // set over the Germans); Dio 69.9.4 (bareheaded in the snows of the Celts)
  comes_limes: {
    id: 'comes_limes', image: '🏰', title: () => 'The Palisade', valid: still('comes_limes'),
    text: (s) => `On the German frontier ${cname(s)} lives as his soldiers live. He marches twenty miles in full armour, eats bacon, cheese and sour wine in the open, sleeps in a tent and goes bareheaded in the rain. He looks into everything: the arms, the ditches, the soldiers' rations and the officers' dining rooms, and he has the gardens and colonnades of the camps pulled down. Where there is no river to keep the tribes out he has the soldiers drive great stakes deep into the ground and bind them together into a palisade, mile after mile through the forest. ${atWarWithRome(s, 'germans') ? 'Beyond it the Germans are at war with Rome.' : footing(s, 'germans') === 'hostile' ? 'Beyond it the Germans watch, hostile.' : 'Beyond it the Germans are quiet for now.'} Today envoys of a German people come to the line to ask Caesar to recognise the king they have chosen.`,
    options: [
      { label: 'March the twenty miles in armour beside Caesar.', hint: (s) => joinHint(`${check(s, 'martial', N.liMarchDc)}: ${caesarHint(s, N.liMarchCaesar)}, or Health ${sg(N.liMarchFailHealth)} and ${caesarHint(s, N.liMarchFailCaesar)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'martial', N.liMarchDc))) return fx.join(`You march the whole of it at his side, in the mud, under a soldier's load, and at the end ${cname(s)} slaps your shoulder in front of the legion`, caesarOp(s, N.liMarchCaesar));
          return fx.join('You march as far as you can and finish the day in a baggage cart with a fever and bleeding feet; he notices that you tried', fx.health(s, N.liMarchFailHealth), caesarOp(s, N.liMarchFailCaesar));
        } },
      { label: 'Speak for the king the Germans have chosen.', hint: (s) => joinHint(regardHint(s, 'germans', N.liKingRegard), caesarHint(s, N.liKingCaesar)),
        effect: (s) => fx.join(`You say in council that a king who owes Rome his title will keep his people on their side of the stakes. ${cname(s)} gives the Germans the king they asked for, and they go home with presents and the name of Rome's friend, and with yours`, regard(s, 'germans', N.liKingRegard), caesarOp(s, N.liKingCaesar)) },
      { label: 'Defend the officers\' dining rooms: men fight better for a good dinner.', hint: (s) => joinHint(caesarHint(s, N.liDiningCaesar), `Dignitas ${sg(N.liDiningDig)}`),
        effect: (s) => fx.join(`${cname(s)} hears you out, then has the dining room in front of you pulled down by the men who built it. The officers remember who stood up for them`, caesarOp(s, N.liDiningCaesar), fx.dignitas(s, N.liDiningDig)) },
    ],
  },

  // AD 122. Historia Augusta, Hadrian 11.2 (he went to Britain, set many things right, and first drew a wall eighty miles
  // long to divide the barbarians from the Romans), 11.3 (Septicius Clarus and Suetonius Tranquillus dismissed for being
  // too familiar with Sabina); Aulus Platorius Nepos came as governor in 122. Suetonius dedicated his Caesars to Septicius
  // (John the Lydian, On Magistracies 2.6).
  comes_vallum: {
    id: 'comes_vallum', image: '🏕', title: () => 'The Wall', valid: still('comes_vallum'),
    text: (s) => `${cname(s)} has crossed to Britain and put right a great deal that was wrong there. Now he rides the line of a wall eighty miles long, from sea to sea, that is to divide the Romans from the barbarians: a ditch, a wall of stone, a fort at every mile and turrets between, built by the legions. Aulus Platorius Nepos, the new governor, rides beside him with the surveyors. To the north lie the hills of the Caledonians${atWarWithRome(s, 'caledonians') ? ', who are at war with Rome' : footing(s, 'caledonians') === 'hostile' ? ', who have never been beaten for long' : ''}. At dinner the talk is of other things: the secretary for letters, Suetonius Tranquillus, and Septicius Clarus, the prefect of the guard, have been too familiar with the Empress Sabina, and ${cname(s)} has heard of it.`,
    options: [
      { label: 'Ride north beyond the line with the scouts.', hint: (s) => joinHint(`Dignitas ${sg(N.vaNorthDig)}`, caesarHint(s, N.vaNorthCaesar), `a ${pct(N.vaNorthOdds)} chance of an ambush in the hills (Health ${sg(N.vaNorthHealth)})`),
        effect: (s) => {
          const hit = fx.roll(s, N.vaNorthOdds);
          return fx.join('You ride north with the scouts into the hills, past burned farms and empty hill forts, and bring back a map of the valleys in your head', hit ? 'In a wooded glen the Caledonians are waiting, and you are carried back to the line with a spear wound' : '', hit ? fx.health(s, N.vaNorthHealth) : '', fx.dignitas(s, N.vaNorthDig), caesarOp(s, N.vaNorthCaesar));
        } },
      { label: 'Warn Suetonius that Caesar has heard.', hint: (s) => joinHint(`Dignitas ${sg(N.vaWarnDig)}`, `a ${pct(N.vaWarnOdds)} chance ${cname(s)} learns you warned him (${caesarHint(s, N.vaWarnCaesar)})`),
        effect: (s) => {
          const learnt = fx.roll(s, N.vaWarnOdds);
          return fx.join(`He thanks you, pale, and goes on with his letters. A month later ${cname(s)} dismisses him and Septicius both. Suetonius will go home to his books and write the lives of the Caesars, and dedicate them to Septicius`, fx.dignitas(s, N.vaWarnDig), learnt ? `${cname(s)} learns who warned him` : '', learnt ? caesarOp(s, N.vaWarnCaesar) : '');
        } },
      { label: 'Hold your tongue, and help the surveyors with the line.', hint: (s) => joinHint(caesarHint(s, N.vaLineCaesar), 'Stewardship +1'),
        effect: (s) => fx.join('You spend a month with the surveyors and their groma, staking out the line over the crags, and learn how a legion builds a wall. Caesar likes a friend who knows the work', caesarOp(s, N.vaLineCaesar), fx.improve(s, 'stewardship', 1)) },
    ],
  },

  // AD 130. Athenaeus 15.677d–f (Pancrates' poem on the lion Hadrian killed in Libya, and the red lotus named for
  // Antinous); Historia Augusta, Hadrian 26.3 (a lion killed); the hunting medallions of Hadrian
  comes_leo: {
    id: 'comes_leo', image: '🦁', title: () => 'The Lion in the Libyan Desert', valid: still('comes_leo'),
    text: (s) => `A lion has been killing in the desert west of Alexandria, a huge beast that has laid waste the country, and ${cname(s)} goes out to hunt it himself, with Antinous riding at his side and a train of huntsmen. They find it among the rocks. ${cname(s)} wounds it with his spear; the lion turns on Antinous' horse, and the hunt is suddenly very close to Caesar. The horses are mad with fear, and the huntsmen are too far behind.`,
    options: [
      { label: 'Ride in with your spear.', hint: (s) => joinHint(`${check(s, 'martial', N.leSpearDc)}: ${caesarHint(s, N.leSpearCaesar)} and Dignitas ${sg(N.leSpearDig)}, or Health ${sg(N.leSpearFailHealth)} and ${caesarHint(s, N.leSpearFailCaesar)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'martial', N.leSpearDc))) return fx.join(`You ride in on the beast's blind side and put your spear behind its shoulder as it rears, and ${cname(s)} finishes it. The poet Pancrates will make a poem of the hunt and say that a red lotus sprang from the lion's blood, and ${cname(s)} will give the flower Antinous' name`, caesarOp(s, N.leSpearCaesar), fx.dignitas(s, N.leSpearDig));
          return fx.join(`You ride in, and the lion turns on you instead. Its claws open your thigh before ${poss(cname(s))} spear finds its heart`, fx.health(s, N.leSpearFailHealth), caesarOp(s, N.leSpearFailCaesar));
        } },
      { label: 'Hold back, and keep the horses from bolting.', hint: (s) => caesarHint(s, N.leHorsesCaesar),
        effect: (s) => fx.join(`You catch Antinous' horse by the bridle as it bolts and hold it while ${cname(s)} finishes the lion himself. No one is hurt, and no poem will mention you`, caesarOp(s, N.leHorsesCaesar)) },
      { label: 'Praise the kill afterwards, in verse.', hint: (s) => joinHint(caesarHint(s, N.leVerseCaesar), `Dignitas ${sg(N.leVerseDig)}`),
        effect: (s) => fx.join(`That night you give Caesar some lines on the lion that dared to face Antinous. ${cname(s)} is pleased; Pancrates the poet, who means to write the real poem, looks sour, and the courtiers smile behind their hands`, caesarOp(s, N.leVerseCaesar), fx.dignitas(s, N.leVerseDig)) },
    ],
  },

  // AD 130. Dio 69.11.2–4 (Antinous died in Egypt, falling into the Nile as Hadrian wrote, or given in sacrifice; a city
  // founded where he died; the star Hadrian said was his, and the companions' tales); Historia Augusta, Hadrian 14.5–7
  // (he wept for him like a woman). Antinoopolis was founded on 30 October 130, opposite Hermopolis.
  comes_nilus: {
    id: 'comes_nilus', image: '✨', title: () => 'Antinous', valid: still('comes_nilus'),
    text: (s) => `The court is going up the Nile in a fleet of barges at the season of the festival of Osiris, when the river is high. One morning, near Hermopolis, Antinous is gone, and his body is found in the river. He fell in, ${cname(s)} writes; others say he gave himself to the river of his own will, so that his life might lengthen Caesar's, as the priests of Egypt teach that a life freely given can. ${cname(s)} weeps for him like a woman, and does not hide it. On the bank opposite Hermopolis, where the body was found, he means to found a city in the young man's name, and at night he looks for a new star.`,
    options: [
      { label: 'Tell Caesar you too have seen a new star, and that it is Antinous.', hint: (s) => joinHint(caesarHint(s, N.niStarCaesar), `Dignitas ${sg(N.niStarDig)}`),
        effect: (s) => fx.join(`You point it out to him from the deck, low in the south: a star no one has noticed before. ${cname(s)} grips your arm and does not let go. The others hear of it, and some of them smile`, caesarOp(s, N.niStarCaesar), fx.dignitas(s, N.niStarDig)) },
      { label: 'Stay with him, and say nothing.', hint: (s) => joinHint(caesarHint(s, N.niSilentCaesar), `Stress ${sg(N.niSilentStress)}`),
        effect: (s) => fx.join(`You sit with him on the deck through a long night while the barge rocks at its moorings. He talks of Bithynia, and of hunting, and once of Trajan, and you say nothing at all. In the morning he thanks you`, caesarOp(s, N.niSilentCaesar), fx.stress(s, N.niSilentStress)) },
      { label: 'Ask leave to write the young man\'s epitaph in Greek.', hint: (s) => joinHint(`${check(s, 'learning', N.niEpitaphDc)}: ${caesarHint(s, N.niEpitaphCaesar)} and Dignitas ${sg(N.niEpitaphDig)}, or ${caesarHint(s, N.niEpitaphFailCaesar)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'learning', N.niEpitaphDc))) return fx.join(`You write four lines in the old style, plain and without flattery. ${cname(s)} reads them, turns away, and has them cut on the first altar of the new city`, caesarOp(s, N.niEpitaphCaesar), fx.dignitas(s, N.niEpitaphDig));
          return fx.join(`Your lines are correct and cold. ${cname(s)}, who writes better Greek than anyone at court, hands them back without a word`, caesarOp(s, N.niEpitaphFailCaesar));
        } },
    ],
  },

  // AD 171. Dio 72.11.1–5 (Marcus in Pannonia hearing embassies; Battarius, a boy of twelve, promised alliance and got
  // money, and kept Tarbus, who had come into Dacia demanding money, out; the Quadi given peace to part them from the
  // Marcomanni, giving horses and cattle and 13,000 captives at first, the rest later; they were kept from the markets),
  // 72.13.2–3 (they kept back the captives they could sell or use)
  comes_battarius: {
    id: 'comes_battarius', image: '🤝', title: () => 'The Embassies at Carnuntum', valid: still('comes_battarius'),
    text: (s) => { const k = rulerNow(s, 'germans'); return `At Carnuntum ${cname(s)} sits from morning to night hearing the envoys of the peoples beyond the Danube, and you sit in his council. The Quadi ask for peace: they will part from the Marcomanni, give back thirteen thousand captives at once and the rest later, and supply horses and cattle. A boy of twelve named Battarius, a chief's son, has come to promise alliance and asks for money; a chief named Tarbus has come down into Dacia demanding money too, and threatening war if he does not get it. ${k ? `${k} of the Marcomanni sends no one.` : 'The Marcomanni send no one.'}${atWar(s, 'sarmatians') ? ' On the plain to the east the Iazyges are still at war with Rome.' : ''}`; },
    options: [
      { label: 'Speak for giving the boy his money: he will keep Tarbus quiet.', hint: (s) => joinHint(regardHint(s, 'germans', N.caBoyRegard), caesarHint(s, N.caBoyCaesar)),
        effect: (s) => {
          if (stands(s, 'germans')) knowExterus(s, 'germans', 'Battarius', 'met', { born: 159, note: 'a chief\'s son of twelve who came to Marcus at Carnuntum in AD 171; you spoke for him' });
          return fx.join(`You say in council that the boy's people sit between Tarbus and Dacia, and that a little gold now saves a legion later. ${cname(s)} gives Battarius his money, and the boy keeps Tarbus out of Dacia`, regard(s, 'germans', N.caBoyRegard), caesarOp(s, N.caBoyCaesar));
        } },
      { label: 'Speak for letting the Quadi trade at the Roman markets.', hint: (s) => joinHint(regardHint(s, 'germans', N.caMarketRegard), caesarHint(s, N.caMarketCaesar)),
        effect: (s) => fx.join(`${cname(s)} will not have it: the Iazyges and the Marcomanni would mingle with them at the markets and spy out the Roman camps. The Quadi envoys hear that you asked`, regard(s, 'germans', N.caMarketRegard), caesarOp(s, N.caMarketCaesar)) },
      { label: 'Ask to count the captives the Quadi give back.', hint: (s) => joinHint(`${check(s, 'stewardship', N.caCountDc)}: ${caesarHint(s, N.caCountCaesar)} and Dignitas ${sg(N.caCountDig)}, or Stress ${sg(N.caCountFailStress)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'stewardship', N.caCountDc))) return fx.join(`You count them yourself at the river: the old, the sick and the children. The strong men are missing. The Quadi have kept back everyone they can sell or set to work, and ${cname(s)} thanks you and tells them to send the rest`, caesarOp(s, N.caCountCaesar), fx.dignitas(s, N.caCountDig));
          return fx.join('You count them for three days in the rain and lose the tally twice. The Quadi swear these are all, and you cannot prove otherwise', fx.stress(s, N.caCountFailStress));
        } },
    ],
  },

  // AD 172. Dio 72.8–10 (the army hemmed in by the Quadi, sick with heat and thirst; Arnuphis the Egyptian called on
  // Hermes of the air; the rain, drunk from helmets and shields as the enemy charged; hail and lightning on the enemy;
  // Marcus hailed imperator for the seventh time and taking it before the Senate voted it); Xiphilinus on Dio 72.9 (the
  // Christians of the legion from Melitene); the RELIG AVG coins of 173 with Mercury in his temple
  comes_pluvia: {
    id: 'comes_pluvia', image: '🌩', title: () => 'The Rain in the Country of the Quadi', valid: still('comes_pluvia'),
    text: (s) => `Deep in the country of the Quadi the army is caught on open ground in the summer heat. The Quadi will not fight; they hold the springs and wait for thirst to do their work. The men stand in their ranks with shields raised, sick with heat and wounds, and some fall where they stand. An Egyptian magician named Arnuphis, who travels with ${cname(s)}, is calling on Hermes of the air, and the Christians of the Twelfth Legion are kneeling in their ranks to pray. Then the sky goes black and the rain comes down in sheets. The soldiers tip back their heads and drink, then catch it in their shields and helmets, and the Quadi come on at last.`,
    options: [
      { label: 'Drink, and hold the line.', hint: (s) => joinHint(`${check(s, 'martial', N.plHoldDc)}: Dignitas ${sg(N.plHoldDig)} and ${caesarHint(s, N.plHoldCaesar)}, or Health ${sg(N.plHoldFailHealth)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'martial', N.plHoldDc))) return fx.join('You drink from your helmet with one hand and hold your shield with the other as the Quadi come on, and then the hail and the lightning fall on them and not on you. They break, and your part of the line is the first to follow', fx.dignitas(s, N.plHoldDig), caesarOp(s, N.plHoldCaesar));
          return fx.join('You drink, and a Quadian spear finds the gap above your shield. Then the hail and the lightning fall on them, and they break', fx.health(s, N.plHoldFailHealth));
        } },
      { label: 'Say afterwards that it was Arnuphis and Hermes of the air.', hint: (s) => caesarHint(s, N.plHermesCaesar),
        effect: (s) => fx.join(`${cname(s)} will put a temple of Mercury on his coins this year, and he is glad of a friend who saw what he saw`, caesarOp(s, N.plHermesCaesar)) },
      { label: 'Hail him imperator with the soldiers, before the Senate votes it.', hint: (s) => joinHint(caesarHint(s, N.plImpCaesar), `Dignitas ${sg(N.plImpDig)}`),
        effect: (s) => fx.join(`The soldiers hail him imperator for the seventh time, and you shout it with them. He takes it, which he does not usually do before the Senate has voted an honour, and you can see that he is moved`, caesarOp(s, N.plImpCaesar), fx.dignitas(s, N.plImpDig)) },
    ],
  },

  // AD 179. Dio 72.20.1–2 (twenty thousand soldiers in forts among the Quadi and Marcomanni, with baths; the Quadi tried to
  // go off to the Semnones, and Marcus shut the roads: he wanted to punish the men, not take their land)
  comes_semnones: {
    id: 'comes_semnones', image: '🛡', title: () => 'The Quadi Try to Leave', valid: still('comes_semnones'),
    text: (s) => `Twenty thousand Roman soldiers are quartered in forts in the country of the Quadi and the Marcomanni now, with bath-houses and everything else they need, and the Quadi can neither pasture their flocks nor work their fields in peace. Word comes that the whole people means to slip away north by night to the Semnones, with their wives, cattle and carts. ${cname(s)} has learned of it in time and means to shut the roads: he wants to punish the men, not to take an empty country. ${atWarWithRome(s, 'germans') ? 'The war is still being fought.' : 'The peace they broke is not yet mended.'} The officers would rather fall on them on the march.`,
    options: [
      { label: 'Ride with the horsemen to shut the roads north.', hint: (s) => joinHint(caesarHint(s, N.seRoadsCaesar), `Dignitas ${sg(N.seRoadsDig)}`, `a ${pct(N.seRoadsOdds)} chance of a fight in the forest (Health ${sg(N.seRoadsHealth)})`),
        effect: (s) => {
          const hit = fx.roll(s, N.seRoadsOdds);
          return fx.join('You ride north with the horsemen and hold the forest roads for a week, turning back cart after cart', hit ? 'On the third night a band of young men tries to break through, and you are hurt in the fight' : '', hit ? fx.health(s, N.seRoadsHealth) : '', caesarOp(s, N.seRoadsCaesar), fx.dignitas(s, N.seRoadsDig));
        } },
      { label: 'Urge him to let them go: a people that leaves is no longer an enemy.', hint: (s) => joinHint(regardHint(s, 'germans', N.seGoRegard), caesarHint(s, N.seGoCaesar)),
        effect: (s) => fx.join(`You say it in council. ${cname(s)} hears you out and shuts the roads all the same. The Quadi hear that one of Caesar's friends would have let them go`, regard(s, 'germans', N.seGoRegard), caesarOp(s, N.seGoCaesar)) },
      { label: 'Ask that the garrisons let the Quadi pasture their herds under guard.', hint: (s) => joinHint(`${check(s, 'oratory', N.sePastureDc)}: ${regardHint(s, 'germans', N.sePastureRegard)} and ${caesarHint(s, N.sePastureCaesar)}, or ${caesarHint(s, N.sePastureFailCaesar)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'oratory', N.sePastureDc))) return fx.join('You make the case that a people with grass for its cattle has less reason to run, and the garrisons are told to let the herds out under guard', regard(s, 'germans', N.sePastureRegard), caesarOp(s, N.sePastureCaesar));
          return fx.join(`${cname(s)} hears you out and says that the Quadi will have grass when they have given back every prisoner they hold`, caesarOp(s, N.sePastureFailCaesar));
        } },
    ],
  },

  // AD 179. Dio 72.19.1–2 (the Iazyges asked to be freed from some of their terms; Marcus granted most, as they were useful
  // to him, but not the gatherings and trade, nor boats on the Danube or landing on its islands; they might go through
  // Dacia to the Roxolani when the governor of Dacia allowed); Dio 72.16 (Zanticus, AD 175)
  comes_iazyges: {
    id: 'comes_iazyges', image: '🐎', title: () => 'The Iazyges Ask for Terms', valid: still('comes_iazyges'),
    text: (s) => { const z = exterus(s, 'sarmatians', 'Zanticus'); return `The Iazyges, whose king Zanticus came into the Roman camp as a suppliant four years ago, have sent envoys to ask to be freed from some of the terms he swore to. ${cname(s)} is minded to grant most of what they ask, now that they are useful to him against the Quadi. They are still not to settle near the river, keep boats on the Danube or land on its islands; but they may go through Dacia to trade with the Roxolani beyond, whenever the governor of Dacia gives them leave.${atWarWithRome(s, 'sarmatians') ? ' The war with them is not yet over.' : ''} The envoys look round the council for a friend${z ? '; one of them knows your face from the day their king knelt' : ''}.`; },
    options: [
      { label: 'Speak for their road to the Roxolani.', hint: (s) => joinHint(regardHint(s, 'sarmatians', N.iaRoadRegard), caesarHint(s, N.iaRoadCaesar)),
        effect: (s) => {
          const z = exterus(s, 'sarmatians', 'Zanticus');
          if (z) noteExterus(s, z, 'his envoys asked Marcus for easier terms in AD 179, and you spoke for them');
          return fx.join('You say that a people with a road to trade along has less need of a road to raid along. The road through Dacia is granted, and the envoys bow to you as they go', regard(s, 'sarmatians', N.iaRoadRegard), caesarOp(s, N.iaRoadCaesar));
        } },
      { label: 'Hold them to every clause.', hint: (s) => joinHint(regardHint(s, 'sarmatians', N.iaClauseRegard), caesarHint(s, N.iaClauseCaesar)),
        effect: (s) => {
          const z = exterus(s, 'sarmatians', 'Zanticus');
          if (z) noteExterus(s, z, 'his envoys asked Marcus for easier terms in AD 179, and you held him to every clause');
          return fx.join(`You say the terms were sworn, and should be kept. The hard men of the council agree with you; ${cname(s)} grants the road all the same, and the envoys remember who stood against it`, regard(s, 'sarmatians', N.iaClauseRegard), caesarOp(s, N.iaClauseCaesar));
        } },
      { label: 'Ask that they send back the last Roman captives first.', hint: (s) => joinHint(caesarHint(s, N.iaCaptCaesar), regardHint(s, 'sarmatians', N.iaCaptRegard), `Dignitas ${sg(N.iaCaptDig)}`),
        effect: (s) => fx.join('You ask for the captives still held on the plain, and the council takes it up. Some hundreds of men come back over the river that summer, grey and lame, and some of them ask your name', caesarOp(s, N.iaCaptCaesar), regard(s, 'sarmatians', N.iaCaptRegard), fx.dignitas(s, N.iaCaptDig)) },
    ],
  },

  // AD 180. Herodian 1.6.1–7 (Commodus' courtiers urged Rome's pleasures; Pompeianus, his sister's husband, urged him to
  // finish the war; he went); Dio 73.1–2 (the peace with the Marcomanni and the Quadi: grain, arms, hostages and soldiers)
  comes_commodus: {
    id: 'comes_commodus', image: '🗣', title: () => 'Commodus Wants to Go Home', valid: still('comes_commodus'),
    text: (s) => `Marcus is dead, and Commodus, who is not yet nineteen, is Caesar. He wants to go home. His friends in the camp talk to him of the baths and the theatres of Rome, of the cold and the mud of the Danube, and of how little is left to win. Claudius Pompeianus, his sister's husband and the best of his father's generals, tells him in council that the war is all but won, that to leave now throws away the work of ten years, and that the tribes will laugh at Rome. ${atWar(s, 'germans') ? 'The Marcomanni and the Quadi are still in arms.' : 'The Marcomanni and the Quadi are already asking for terms.'} Commodus looks round the council to see who will speak.`,
    options: [
      { label: 'Stand with Pompeianus: finish the war.', hint: (s) => joinHint(caesarHint(s, N.cmStayCaesar), `Dignitas ${sg(N.cmStayDig)}`),
        effect: (s) => fx.join('You stand up beside the old general and say it plainly. Commodus hears you with a sulky face, and goes home all the same, after a peace made in a hurry', caesarOp(s, N.cmStayCaesar), fx.dignitas(s, N.cmStayDig)) },
      { label: 'Tell Commodus that Rome needs its Caesar.', hint: (s) => joinHint(caesarHint(s, N.cmHomeCaesar), `Dignitas ${sg(N.cmHomeDig)}`),
        effect: (s) => fx.join('You say what he wants to hear: Rome has waited long enough for its Caesar. He smiles at you for the first time, and the old generals look at you as they would at a deserter', caesarOp(s, N.cmHomeCaesar), fx.dignitas(s, N.cmHomeDig)) },
      { label: 'Speak for a peace that holds: hostages, grain and soldiers from the tribes.', hint: (s) => joinHint(`${check(s, 'oratory', N.cmPeaceDc)}: ${caesarHint(s, N.cmPeaceCaesar)}, ${regardHint(s, 'germans', N.cmPeaceRegard)} and Dignitas ${sg(N.cmPeaceDig)}, or ${caesarHint(s, N.cmPeaceFailCaesar)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'oratory', N.cmPeaceDc))) return fx.join('You say that Caesar may go home with honour if the peace is a hard one: grain every year, their arms given up, hostages, and thousands of their young men to serve in the Roman army. That is very nearly the peace that is made', caesarOp(s, N.cmPeaceCaesar), regard(s, 'germans', N.cmPeaceRegard), fx.dignitas(s, N.cmPeaceDig));
          return fx.join('You talk of terms and clauses while Commodus fidgets. He has heard enough of the Danube', caesarOp(s, N.cmPeaceFailCaesar));
        } },
    ],
  },

  // AD 198. Dio 75.9.3–5 (boats built on the Euphrates; Seleucia and Babylon found abandoned; Ctesiphon taken and given to
  // the soldiers to plunder, a great slaughter and 100,000 captives; the king not pursued; the soldiers ate roots and fell
  // sick); Historia Augusta, Severus 16.1–2 (Vologaeses fled)
  comes_ctesiphon: {
    id: 'comes_ctesiphon', image: '⚔', title: () => 'Ctesiphon', valid: still('comes_ctesiphon'),
    text: (s) => { const k = rulerNow(s, 'parthia'); return `The boats ${cname(s)} had built on the Euphrates have carried the army down the river, past Seleucia and Babylon, both found empty, and over to the Tigris, and now Ctesiphon has fallen. ${k ? `${k}, King of Kings,` : 'The King of Kings'} has fled with a few horsemen. ${cname(s)} has given the city to the soldiers: they kill every man they find and take a hundred thousand women and children to be sold. He will not chase the king. There is not enough food in the country, and the men are already eating roots and falling sick of them.`; },
    options: [
      { label: 'Take your share of the plunder.', hint: (s) => joinHint(`+${den(N.ctPlunder)}`, `Dignitas ${sg(N.ctPlunderDig)}`, regardHint(s, 'parthia', N.ctPlunderRegard)),
        effect: (s) => fx.join('Your slaves come back from the palace quarter with silver cups, a carpet worked with hunting scenes and a chest of coins with the king\'s head on them. You do not ask where the owners are', fx.money(s, N.ctPlunder), fx.dignitas(s, N.ctPlunderDig), regard(s, 'parthia', N.ctPlunderRegard)) },
      { label: 'Buy a family out of the slave lines, and send them home.', hint: (s) => joinHint(`−${den(N.ctRansom)}`, regardHint(s, 'parthia', N.ctRansomRegard), `Dignitas ${sg(N.ctRansomDig)}`),
        effect: (s) => fx.join('You buy a merchant\'s wife and her three children from a centurion for more than he could get in Antioch, and send them across the river with a pass. It is one family out of a hundred thousand', fx.money(s, -N.ctRansom), regard(s, 'parthia', N.ctRansomRegard), fx.dignitas(s, N.ctRansomDig)) },
      { label: 'Look for the king\'s archive and treasury before the soldiers burn them.', hint: (s) => joinHint(`${check(s, 'intrigue', N.ctArchiveDc)}: ${caesarHint(s, N.ctArchiveCaesar)} and Dignitas ${sg(N.ctArchiveDig)}, or Stress ${sg(N.ctArchiveFailStress)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'intrigue', N.ctArchiveDc))) return fx.join(`A eunuch of the palace shows you the way for his life. You find the treasury half emptied and the archive whole: letters from the vassal kings, the tribute rolls of Mesopotamia. ${cname(s)} reads them for a week`, caesarOp(s, N.ctArchiveCaesar), fx.dignitas(s, N.ctArchiveDig));
          return fx.join('By the time you find the archive, the soldiers have found it first and are using the rolls to cook with', fx.stress(s, N.ctArchiveFailStress));
        } },
    ],
  },

  // AD 199. Dio 75.10.2 (Julius Crispus, a tribune of the guard, quoted Virgil and was put to death), 75.11–12 (the engines
  // burned; a stretch of the outer wall fell and Severus held the soldiers back, wanting the city's treasures and the Sun
  // god's offerings and expecting surrender; next day the wall was rebuilt, the European soldiers were dead and the
  // Syrians would not go in); Herodian 3.9.3–7 (Barsemius, king of Hatra, had sent archers to Niger; jars of venomous
  // insects). Hatra paid homage to the Parthian crown, so its king is written into the record under Parthia.
  comes_hatra: {
    id: 'comes_hatra', image: '🏰', title: () => 'Before Hatra', valid: still('comes_hatra'),
    text: (s) => { const k = rulerNow(s, 'parthia'); return `For the second time ${cname(s)} has brought the army before Hatra, the desert city of the Sun god behind its round walls, which pays homage to ${k ? `${k}, King of Kings` : 'the King of Kings'}. Its king, Barsemius, sent archers to help Niger against ${cname(s)}. Its engines shoot bolts that kill two men at once, it pours burning bitumen on the siege engines and throws down jars full of stinging insects on the men below. Last year a tribune of the guard, Julius Crispus, muttered some lines of Virgil about soldiers dying for a king's pride, and ${cname(s)} had him killed. Now a stretch of the outer wall is down and the soldiers are ready to go in, when ${cname(s)} has the trumpets sound the recall: he expects the city to surrender, and he wants the Sun god's treasure untouched.`; },
    options: [
      { label: 'Tell Caesar the men will go in now if he lets them.', hint: (s) => joinHint(caesarHint(s, N.haAssaultCaesar), `Dignitas ${sg(N.haAssaultDig)}`),
        effect: (s) => fx.join(`${cname(s)} looks at you as he looked at Crispus, and says the trumpets have sounded. By morning the breach is built up again, the European soldiers who alone would go in are dead or sullen, and the Syrians will not attack. The soldiers know who spoke for them`, caesarOp(s, N.haAssaultCaesar), fx.dignitas(s, N.haAssaultDig)) },
      { label: 'Back the recall.', hint: (s) => joinHint(caesarHint(s, N.haRecallCaesar), `Dignitas ${sg(N.haRecallDig)}`),
        effect: (s) => fx.join(`You say the city will open its gates. It does not. By morning the breach is built up again, and when the order comes the Syrians will not go in. ${cname(s)} gives up the siege, and remembers who stood by him`, caesarOp(s, N.haRecallCaesar), fx.dignitas(s, N.haRecallDig)) },
      { label: 'Ride to the gate under a truce, to ask the king for terms.', hint: (s) => joinHint(caesarHint(s, N.haTruceCaesar), `Dignitas ${sg(N.haTruceDig)}`, `a ${pct(N.haTruceOdds)} chance the archers shoot anyway (Health ${sg(N.haTruceHealth)})`),
        effect: (s) => {
          if (stands(s, 'parthia')) knowExterus(s, 'parthia', 'Barsemius', 'king', { note: 'king of Hatra, who held his walls against Severus in AD 199; you rode to his gate under a truce' });
          const shot = fx.roll(s, N.haTruceOdds);
          return fx.join('You ride to the gate with a green branch and a herald. Barsemius answers from the wall that the Sun protects his city, and that he will keep his treasure and his gates', shot ? 'As you turn your horse an arrow takes you in the side' : '', shot ? fx.health(s, N.haTruceHealth) : '', `By morning the breach is built up again, and ${cname(s)} gives up the siege`, caesarOp(s, N.haTruceCaesar), fx.dignitas(s, N.haTruceDig));
        } },
    ],
  },

  // AD 209. Dio 76.13.1–4 (forests cut, heights levelled, marshes filled, rivers bridged; sheep and cattle set out as bait;
  // the men who could not keep up killed by their own; Severus carried in a covered litter; a large part of their country
  // given up in the treaty)
  comes_caledonia: {
    id: 'comes_caledonia', image: '🏹', title: () => 'Beyond the Wall', valid: still('comes_caledonia'),
    text: (s) => `${cname(s)} has taken the army north of the wall into Caledonia, carried most of the way in a covered litter, for his gout is bad. The soldiers cut down forests, level hills, fill in marshes and bridge rivers as they go. The Caledonians do not stand and fight. They leave sheep and cattle in the open for the soldiers to drive off, and when the foragers go after them they fall on them from the woods and the bogs; men who cannot keep up are killed by their own comrades rather than left to the enemy. ${atWarWithRome(s, 'caledonians') ? 'The war has gone on all summer.' : 'No one in the column believes in a peace.'} Today a herd of cattle is grazing on an open hillside below the line of march, and the quartermaster is calling for volunteers.`,
    options: [
      { label: 'Lead the foragers after the cattle.', hint: (s) => joinHint(`Dignitas ${sg(N.clForageDig)}`, caesarHint(s, N.clForageCaesar), `a ${pct(N.clForageOdds)} chance of an ambush in the bog (Health ${sg(N.clForageHealth)})`),
        effect: (s) => {
          const hit = fx.roll(s, N.clForageOdds);
          return fx.join('You lead thirty men down the hillside after the cattle', hit ? 'At the edge of the bog the Caledonians rise out of the heather; half your men do not come back, and you are carried up the hill with a spear through your leg' : 'and drive them back to the column before the Caledonians can close the trap. The army eats beef that night', hit ? fx.health(s, N.clForageHealth) : '', fx.dignitas(s, N.clForageDig), caesarOp(s, N.clForageCaesar));
        } },
      { label: 'Warn the quartermaster that the cattle are bait.', hint: (s) => joinHint(caesarHint(s, N.clWarnCaesar), `Stress ${sg(N.clWarnStress)}`),
        effect: (s) => fx.join(`The quartermaster sends a few men anyway. None of them come back. ${cname(s)} hears that you saw it coming`, caesarOp(s, N.clWarnCaesar), fx.stress(s, N.clWarnStress)) },
      { label: 'Ride beside Caesar\'s litter, and talk of the old wars.', hint: (s) => joinHint(caesarHint(s, N.clLitterCaesar), `Stress ${sg(N.clLitterStress)}`),
        effect: (s) => fx.join(`You ride beside the litter through a long wet day while ${cname(s)} talks of Niger and Albinus and the walls of Byzantium, and curses his feet. He likes a listener; his temper is another matter`, caesarOp(s, N.clLitterCaesar), fx.stress(s, N.clLitterStress)) },
    ],
  },

  // AD 209. Dio 76.14.3–7 (Severus riding out to receive the Caledonians' arms and discuss terms; Antoninus drew his sword
  // behind him; the men cried out; Severus said nothing, finished the business from the tribunal, then called his son,
  // Papinian and Castor and had a sword laid within reach); Dio 77.1.1 (Castor killed when Antoninus reigned)
  comes_gladius: {
    id: 'comes_gladius', image: '🗡', title: () => 'The Drawn Sword', valid: still('comes_gladius'),
    text: (s) => `${cname(s)} rides out on horseback, for once, to meet the Caledonians, who have come to give up their arms and talk of terms, and his elder son Antoninus rides behind him. In sight of the whole army, and of the barbarians, Antoninus reins in his horse and draws his sword, as if to strike his father in the back. The men round them shout. ${cname(s)} turns and sees the blade; he says nothing, finishes the business with the Caledonians from the tribunal and goes back to his tent. That evening he sends for Antoninus, the prefect Papinian and the chamberlain Castor, and has a sword laid where his son can reach it. You were close enough to see the blade, and Castor is asking who will say what they saw.`,
    options: [
      { label: 'Tell Caesar plainly what you saw.', hint: (s) => joinHint(caesarHint(s, N.glToldCaesar), `Dignitas ${sg(N.glToldDig)}`, 'Antoninus will care who said it'),
        effect: (s) => {
          did(s, 'gladius', 'told');
          return fx.join(`You tell ${cname(s)} what you saw, word for word. He thanks you without looking at you. Antoninus, standing by the tent pole, looks at you for a long time`, caesarOp(s, N.glToldCaesar), fx.dignitas(s, N.glToldDig));
        } },
      { label: 'Say you saw nothing.', hint: (s) => joinHint(caesarHint(s, N.glNothingCaesar), `if Antoninus reigns, his opinion of you ${sg(N.glNothingLater)}`),
        effect: (s) => {
          did(s, 'gladius', 'nothing');
          return fx.join(`You say the dust was thick and you saw nothing. ${cname(s)} knows a lie when he hears one. Antoninus knows a friend`, caesarOp(s, N.glNothingCaesar));
        } },
      { label: 'Speak to Antoninus yourself that night.', hint: (s) => joinHint(`${check(s, 'intrigue', N.glSpokeDc)}: ${caesarHint(s, N.glSpokeCaesar)}, and if Antoninus reigns his opinion of you ${sg(N.glSpokeLater)}; or ${caesarHint(s, N.glSpokeFailCaesar)} and Stress ${sg(N.glSpokeFailStress)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'intrigue', N.glSpokeDc))) {
            did(s, 'gladius', 'spoke');
            return fx.join('You find him by the horse lines and tell him, as a friend of his father and of his, that the army saw, and that the army does not forget. He listens, which he seldom does, and thanks you. His father hears that someone talked sense to him', caesarOp(s, N.glSpokeCaesar));
          }
          did(s, 'gladius', 'failed');
          return fx.join(`He hears you out with his father's eyes and tells you to mind your own life. Someone tells ${cname(s)} you were seen with him that night`, caesarOp(s, N.glSpokeFailCaesar), fx.stress(s, N.glSpokeFailStress));
        } },
    ],
  },

  // AD 209. Dio 76.16.5 (after the treaty Julia Domna jested with the wife of Argentocoxus the Caledonian, who answered that
  // their women consorted openly with the best men, while Roman women were debauched in secret by the worst)
  comes_argentocoxus: {
    id: 'comes_argentocoxus', image: '🍷', title: () => 'The Caledonian\'s Wife', valid: still('comes_argentocoxus'),
    text: (s) => `The treaty is made, and the Caledonians have given up a large part of their country.${atWarWithRome(s, 'caledonians') ? ' Not every tribe has come in, and the war is not over.' : ''} Among the chiefs who have come in is Argentocoxus, and his wife sits among the ladies of the Empress Julia Domna. The Empress, who has read everything and is never at a loss, jests with her about the women of the north, who are said to share their beds freely. The Caledonian woman answers through the interpreter: "We satisfy the demands of nature far better than you Roman women do. We have dealings openly with the best men; you let yourselves be seduced in secret by the worst." The room goes quiet, and everyone looks at the Empress.`,
    options: [
      { label: 'Laugh, and tell her that her people would do well in Rome.', hint: (s) => joinHint(regardHint(s, 'caledonians', N.arLaughRegard), `Dignitas ${sg(N.arLaughDig)}`),
        effect: (s) => {
          if (stands(s, 'caledonians')) knowExterus(s, 'caledonians', 'Argentocoxus', 'met', { note: 'a Caledonian chief who came in to Severus in AD 209; you laughed with his wife' });
          return fx.join('You laugh first, and the Empress, after a moment, laughs too. Argentocoxus grins at you across the room like a man who has found a friend among wolves', regard(s, 'caledonians', N.arLaughRegard), fx.dignitas(s, N.arLaughDig));
        } },
      { label: 'Turn the talk to the terms of the treaty.', hint: (s) => joinHint(`${check(s, 'oratory', N.arTermsDc)}: ${regardHint(s, 'caledonians', N.arTermsRegard)} and ${caesarHint(s, N.arTermsCaesar)}, or ${caesarHint(s, N.arTermsFailCaesar)}`),
        effect: (s) => {
          if (stands(s, 'caledonians')) knowExterus(s, 'caledonians', 'Argentocoxus', 'met', { note: 'a Caledonian chief who came in to Severus in AD 209; you talked terms with him' });
          if (fx.roll(s, fx.checkChance(s, 'oratory', N.arTermsDc))) return fx.join('You ask Argentocoxus, easily, which valleys his people will keep, and the talk turns to rivers and grazing, and the Empress gives you a grateful look', regard(s, 'caledonians', N.arTermsRegard), caesarOp(s, N.arTermsCaesar));
          return fx.join(`Your question lands in the silence like a stone. ${cname(s)} hears later that one of his friends talked business at the Empress's table`, caesarOp(s, N.arTermsFailCaesar));
        } },
      { label: 'Ask Argentocoxus about the peoples farther north.', hint: (s) => joinHint(regardHint(s, 'caledonians', N.arNorthRegard), 'Learning +1'),
        effect: (s) => {
          if (stands(s, 'caledonians')) knowExterus(s, 'caledonians', 'Argentocoxus', 'met', { note: 'a Caledonian chief who told you of the peoples beyond his own in AD 209' });
          return fx.join('He tells you of the Maeatae by the wall and the Caledonians beyond them, of islands in a grey sea and a country where the summer night never quite falls. You write it down that night', regard(s, 'caledonians', N.arNorthRegard), fx.improve(s, 'learning', 1));
        } },
    ],
  },

  // AD 272. Historia Augusta, Aurelian 22.5–24.9 (Tyana shut its gates; "I will not leave a dog alive in this town";
  // Heraclammon betrayed it and was killed, his property left to his children; Aurelian bade the soldiers kill the dogs;
  // Apollonius appeared to him and told him in Latin to spare his fellow citizens)
  comes_tyana: {
    id: 'comes_tyana', image: '🚪', title: () => 'Not a Dog Left Alive', valid: still('comes_tyana'),
    text: (s) => { const q = rulerNow(s, 'palmyra'); return `Tyana, the first city of Cappadocia to hold out for ${q ?? 'the queen of Palmyra'}, has shut its gates against ${cname(s)}, and he has sworn in his anger that he will not leave a dog alive in it. A citizen named Heraclammon, afraid for his own skin, has shown the soldiers a way in, and the city is taken. Now the soldiers remind ${cname(s)} of his oath and wait for leave to sack it. ${cname(s)} says that last night, in his tent, he saw Apollonius, the holy man born in this city two hundred years ago, who told him in Latin that if he wished to conquer he must spare his fellow citizens.`; },
    options: [
      { label: 'Remind Caesar that he swore to leave no dog alive, not no man.', hint: (s) => joinHint(`${check(s, 'oratory', N.tyDogsDc)}: ${caesarHint(s, N.tyDogsCaesar)} and Dignitas ${sg(N.tyDogsDig)}, or ${caesarHint(s, N.tyDogsFailCaesar)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'oratory', N.tyDogsDc))) return fx.join(`${cname(s)} laughs out loud and turns to the soldiers: he swore not to leave a dog alive, so let them kill every dog in Tyana. The city is spared, and the army takes the joke with the grumbling that goes with it`, caesarOp(s, N.tyDogsCaesar), fx.dignitas(s, N.tyDogsDig));
          return fx.join(`${cname(s)} hears you with a cold face: he does not need his friends to find him a way out of his own oaths. All the same he spares the city, and the soldiers kill the dogs`, caesarOp(s, N.tyDogsFailCaesar));
        } },
      { label: 'Speak for Heraclammon, who opened the gate.', hint: (s) => joinHint(caesarHint(s, N.tyHeraCaesar), `Dignitas ${sg(N.tyHeraDig)}`),
        effect: (s) => fx.join(`${cname(s)} will not hear of it: a man who would not spare his own city will not keep faith with him. Heraclammon is put to death, but his property goes to his children, so that no one can say ${cname(s)} killed a rich man for his money`, caesarOp(s, N.tyHeraCaesar), fx.dignitas(s, N.tyHeraDig)) },
      { label: 'Say nothing, and keep your own men in hand.', hint: (s) => joinHint(caesarHint(s, N.tySilentCaesar), `Stress ${sg(N.tySilentStress)}`),
        effect: (s) => fx.join(`You keep your own escort out of the streets while the soldiers argue. ${cname(s)} spares the city and has the dogs killed instead, and notices whose men did as they were told`, caesarOp(s, N.tySilentCaesar), fx.stress(s, N.tySilentStress)) },
    ],
  },

  // AD 272. Historia Augusta, Aurelian 26.1–28.2 (Aurelian wounded by an arrow; the raiders on his supply; his letter
  // offering Zenobia her life; her answer: no one but he had asked such a thing by letter, Cleopatra chose to die a queen,
  // the Persians, the Saracens and the Armenians were with her; he cut off the Persian help and won over the Saracens and
  // Armenians); Zosimus 1.54–55
  comes_palmyra: {
    id: 'comes_palmyra', image: '🏹', title: () => 'The Queen\'s Answer', valid: still('comes_palmyra'),
    text: (s) => { const q = rulerNow(s, 'palmyra') ?? 'the queen'; return `${cname(s)} has followed the queen's army across the desert from Emesa and shut it up in Palmyra. The archers on the walls are the best in the East, and ${cname(s)} himself has been hit by an arrow; the desert horsemen fall on the supply columns. He has written to ${q} offering her life and a place to live if she surrenders, with her jewels and treasure, and the Palmyrenes their old rights. Her answer has come back from the walls: no one but ${cname(s)} has ever asked such a thing by letter; Cleopatra chose to die a queen rather than live in any rank; the Persians are coming to help her, and the Saracens and the Armenians are on her side.`; },
    options: [
      { label: 'Ride out to buy the Saracens\' horsemen away from the queen.', hint: (s) => joinHint(`${check(s, 'intrigue', N.paBuyDc)}: ${caesarHint(s, N.paBuyCaesar)} and Dignitas ${sg(N.paBuyDig)}, or Health ${sg(N.paBuyFailHealth)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'intrigue', N.paBuyDc))) return fx.join('You ride into the desert with gold and an Arab guide, and come back with the word of three sheikhs: their horsemen will not ride for the queen. The supply columns get through', caesarOp(s, N.paBuyCaesar), fx.dignitas(s, N.paBuyDig));
          return fx.join('The sheikh takes your gold and sends his young men after you on the way back. You reach the lines with an arrow in your arm', fx.health(s, N.paBuyFailHealth));
        } },
      { label: 'Carry Caesar\'s second letter to the gate.', hint: (s) => joinHint(regardHint(s, 'palmyra', N.paLetterRegard), `Dignitas ${sg(N.paLetterDig)}`, `a ${pct(N.paLetterOdds)} chance the archers shoot (Health ${sg(N.paLetterHealth)})`),
        effect: (s) => {
          meetRuler(s, 'palmyra', 'answered Aurelian from the walls of Palmyra in AD 272; you carried his letter to her gate');
          const shot = fx.roll(s, N.paLetterOdds);
          return fx.join('You ride to the gate under a green branch and hand the letter up on a spear. The queen\'s officers take it with grave courtesy', shot ? 'As you ride back an archer on the wall forgets the truce, and his arrow finds your thigh' : '', shot ? fx.health(s, N.paLetterHealth) : '', regard(s, 'palmyra', N.paLetterRegard), fx.dignitas(s, N.paLetterDig));
        } },
      { label: 'Stand in the siege lines with the soldiers.', hint: (s) => joinHint(`${check(s, 'martial', N.paTrenchDc)}: Dignitas ${sg(N.paTrenchDig)} and ${caesarHint(s, N.paTrenchCaesar)}, or Health ${sg(N.paTrenchFailHealth)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'martial', N.paTrenchDc))) return fx.join('You stand a month in the lines under the arrows, and beat off two sallies from the gates. The soldiers start to call you by name', fx.dignitas(s, N.paTrenchDig), caesarOp(s, N.paTrenchCaesar));
          return fx.join('A sally from the gates catches your trench at dawn, and you are carried out of it', fx.health(s, N.paTrenchFailHealth));
        } },
    ],
  },
};

// ————— the road, month by month —————

function clearRoad(s: GameState): void {
  for (const k of [K.iter, K.who, K.caesar, K.caesarId]) delete s.sflags[k];
  for (const k of [K.from, K.post, K.peril, K.young]) delete s.flags[k];
}
function clearSon(s: GameState): void {
  delete s.sflags[K.son]; delete s.sflags[K.sonIter]; delete s.flags[K.sonFrom];
}

function comeHome(s: GameState, it: Iter, ended: boolean): void {
  const pc = player(s);
  const fromPost = !!s.flags[K.post];
  const months = now(s) - (s.flags[K.from] ?? now(s));
  const name = s.sflags[K.caesar] ?? 'Caesar';
  const old = s.people[s.sflags[K.caesarId] ?? ''];
  const young = !!s.flags[K.young];
  // a general's road ends with his death or the loss of his command; Caesar's with his death or his throne
  const gone = `${name} ${old && old.alive ? (it.lead ? 'has lost his command' : 'is Caesar no longer') : 'is dead'}`;
  const pr = it.lead ? (old?.alive ? old : undefined) : reigningPrinceps(s);
  const prName = it.lead ? name : cname(s);
  if (fromPost) {
    log(s, fx.join(`${ended ? `${gone}, and his companions scatter` : `${name} has gone on his way`}; you go back to your duties after ${mo(months)} in his company`, fx.dignitas(s, N.homeDig)), 'good');
  } else {
    if (!pc.exiled && !postedAway(s)) s.player.inRome = true;
    const first = ended ? `${gone}, and his companions scatter for home. You are back in Rome after ${mo(months)}` : `You are home from ${it.title} after ${mo(months)}`;
    log(s, fx.join(first, !ended && pr ? `${poss(prName)} opinion of you is ${num(Math.round(pr.opinion))}` : '', fx.dignitas(s, N.homeDig)), 'good');
  }
  const what = young ? `rode in ${poss(name)} train on ${it.title}, a young man not yet in the Senate`
    : it.lead ? `was one of ${poss(name)} friends on ${it.title}` : `was one of Caesar's companions on ${it.title}`;
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${pc.praenomen} ${pc.nomen} ${what}.`);
  clearRoad(s);
}

function perils(s: GameState, it: Iter): void {
  const place = routeAt(it, tNow(s))?.at;
  const P = it.perils;
  if (P.fever && chance(s, P.fever)) log(s, fx.join(`In the camp${place ? ` ${place}` : ''} you fall sick with a fever and lie three weeks in a tent`, fx.health(s, N.fever), fx.stress(s, N.feverStress)), 'bad');
  if (P.ambush && chance(s, P.ambush)) log(s, fx.join(`Riding between the camps${place ? ` ${place}` : ''}, your escort is set upon by raiders, and you are hurt before they are driven off`, fx.health(s, N.ambush)), 'bad');
}

/** After Abritus nobody goes home from the Danube at once: Gallus is making his peace, and the dead man's friends stand on the
 *  bank and watch it (engine/annusDecii.ts hg_dec_terms, July 251). They leave when they have seen it. */
const staysBehind = (s: GameState, it: Iter): boolean => it.id === 'it_decius' && !s.flags[K.post] && s.flags.hg_dec_news === undefined
  && s.sflags.hwc_goths_abritus === 'lost' && tNow(s) <= ymIndex(251, 7) && s.people[s.sflags[K.caesarId] ?? '']?.alive === false;

function onTheRoad(s: GameState): void {
  const id = s.sflags[K.iter];
  if (!id) return;
  const it = iterById(id);
  const pc = player(s);
  // a new head of the house (the man who went is dead), a sentence, the purple: the road ends there
  if (!it || s.sflags[K.who] !== s.playerId || !pc.alive || pc.exiled || s.princepsId === s.playerId || s.sflags.capt) { clearRoad(s); return; }
  const fromPost = !!s.flags[K.post];
  if (!fromPost && (onPost(s) || s.player.soldier)) {
    log(s, `You leave ${poss(s.sflags[K.caesar] ?? 'Caesar')} company to take up your new post.`, 'info');
    clearRoad(s);
    return;
  }
  if (fromPost && !onPost(s)) { // his post is over: its own homecoming brings him back
    log(s, `Your post is over, and you take your leave of ${poss(s.sflags[K.caesar] ?? 'Caesar')} company.`, 'info');
    clearRoad(s);
    return;
  }
  if (staysBehind(s, it)) { s.player.inRome = false; return; }
  if (!leaderOf(s, it)) { comeHome(s, it, true); return; }
  const t = tNow(s);
  const prov = fromPost ? postProvince(s) : undefined;
  for (const st of it.stops) {
    if (st.met || s.flags[st.id] !== undefined || ymIndex(st.year, st.month) > t) continue;
    s.flags[st.id] = s.year;
    if (prov && st.province !== prov) continue;
    if (!stopHolds(s, st)) continue;
    if (st.news) heard(s, st.news); // the news line is this scene for the man who was there
    if (st.power) noteJourney(s, st.map ?? st.province, 'comes', `met ${COURT[st.power] ?? POWER_DEFS[st.power]?.people ?? 'a foreign court'} in ${it.lead ? poss(it.lead.name) : 'Caesar\'s'} company`);
    s.pending.push({ eventId: st.id, ctx: {} });
  }
  if (s.flags[K.peril] !== undefined && now(s) >= s.flags[K.peril]) {
    delete s.flags[K.peril];
    perils(s, it);
  }
  const waiting = s.pending.some((e) => it.stops.some((st) => st.id === e.eventId));
  // a man who joined from his post rides with Caesar until he has passed through the province
  const done = prov ? !it.stops.some((st) => !st.met && st.province === prov && s.flags[st.id] === undefined) : t >= ymIndex(...it.home);
  if (done && !waiting) { comeHome(s, it, false); return; }
  // still on the road: a reload's repair (game.ts migrate) may have brought him home early
  if (!fromPost && !onPost(s) && !s.player.soldier) s.player.inRome = false;
}

function sonOnRoad(s: GameState): void {
  const sid = s.sflags[K.son];
  if (!sid) return;
  const it = iterById(s.sflags[K.sonIter]);
  const son = s.people[sid];
  if (!it || !son || !son.alive) { clearSon(s); return; }
  if (son.id === s.playerId) {
    log(s, `You leave ${poss(leadName(s, it))} company and come home to take up your inheritance.`, 'info');
    clearSon(s);
    return;
  }
  const over = !leaderOf(s, it);
  if (!over && tNow(s) < ymIndex(...it.home)) return;
  const months = now(s) - (s.flags[K.sonFrom] ?? now(s));
  const P = it.perils;
  const parts: string[] = [`${shortName(son)} is home from ${it.title} after ${mo(months)}, his name known now to ${it.lead ? poss(it.lead.name) : 'Caesar\'s'} friends`];
  if (P.fever && chance(s, P.fever)) parts.push('He caught a fever in the camps', sonHealth(son, N.fever));
  if (P.ambush && chance(s, P.ambush)) parts.push('He was hurt when raiders fell on his escort', sonHealth(son, N.ambush));
  const before = son.dignitas;
  son.dignitas += N.sonDig;
  parts.push(`${poss(shortName(son))} dignitas ${sg(N.sonDig)} (${num(before)} → ${num(son.dignitas)})`);
  log(s, fx.join(...parts), 'good');
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${son.praenomen} ${son.nomen}, son of ${player(s).praenomen}, went with ${it.lead?.name ?? 'Caesar'} on ${it.title}.`);
  clearSon(s);
}

function invite(s: GameState): void {
  const pc = player(s);
  if (!pc.alive || triumphPending(s)) return; // nobody leaves the walls with another man while his own triumph is to come
  const legs = legsNow(s);
  const t = tNow(s);
  for (const it of legs) {
    if (OUT[it.id] && s.flags[outKey(it)] === undefined && t >= ymIndex(...it.from)) {
      s.flags[outKey(it)] = s.year;
      // the vows on the Capitol, or the news of them, have told it already this spring (traianusRomae.ts)
      if (it.id === 'it_dacicus' && s.flags.hg_tra_departure !== undefined) continue;
      log(s, `${leadName(s, it)} has left Rome ${OUT[it.id]}.`, 'world');
    }
  }
  if (s.sflags[K.iter] || s.pending.some((e) => e.eventId === 'comes_invitatio' || e.eventId === 'comes_contubernium')) return;
  for (const it of legs) {
    if (t < ymIndex(...it.join) || t >= ymIndex(...it.home) || s.flags[askKey(it)] !== undefined || tooLate(s, it)) continue;
    // a man of standing in his favour is asked as his companion; a young man not yet in the Senate may go in a train
    const senior = invitable(s, it);
    if (!senior && !youngInvitable(s, it)) continue;
    // a man on a post is asked when the road comes near his province (a stop there within two months)
    const next = onPost(s) ? stopsAhead(s, it)[0] : undefined;
    if (next && ymIndex(next.year, next.month) - t > 2) continue;
    s.flags[askKey(it)] = s.year;
    s.pending.push({ eventId: senior ? 'comes_invitatio' : 'comes_contubernium', ctx: { it: it.id } });
    return;
  }
}

function echoes(s: GameState): void {
  const pc = player(s);
  // Zarmarus' pyre at Athens, June 19 BC (Dio 54.9.10; Strabo 15.1.73, who gives the tomb's words)
  if (s.year === -19 && s.month >= 5 && s.flags.cme_indi === undefined) {
    s.flags.cme_indi = s.year;
    const d = doer(s, 'indi');
    if (d && pc.alive) {
      const met = d.choice === 'sat' ? `the Indian holy man ${d.who === 'You' ? 'you' : d.who} sat with at Daphne` : `the holy man of the Indian embassy ${d.who === 'You' ? 'you' : d.who} met at Daphne`;
      log(s, `At Athens, where ${cname(s)} has stopped on his way home, Zarmarus, ${met}, has been initiated into the Mysteries and then, naked, oiled and laughing, has leapt onto a burning pyre. His tomb reads: Zarmarus, an Indian of Bargosa, who made himself immortal after the custom of his country.`, 'world');
    }
  }
  const pr = reigningPrinceps(s);
  const h = histOf(pr);
  // Vespasian remembers the man who woke him in Nero's theatre
  if (pr && h === 'vespasian' && s.flags.cme_theatrum === undefined) {
    s.flags.cme_theatrum = s.year;
    const d = doer(s, 'theatrum');
    if (d?.choice === 'woke' && pc.alive) {
      const v = d.self ? N.thVespasian : Math.round(N.thVespasian / 2);
      const before = pr.opinion;
      addOpinion(pr, v, 'the morning he was woken in Nero\'s theatre');
      log(s, `Vespasian has not forgotten the morning in Greece when ${d.who === 'You' ? 'you' : d.who} woke him before Phoebus reached him. His opinion of you ${sg(Math.round(pr.opinion - before))}.`, 'good');
    }
  }
  // Antoninus remembers what was said about the drawn sword in Caledonia
  if (pr && h === 'caracalla' && s.flags.cme_gladius === undefined) {
    s.flags.cme_gladius = s.year;
    const d = doer(s, 'gladius');
    const base = d?.choice === 'told' ? N.glToldLater : d?.choice === 'nothing' ? N.glNothingLater : d?.choice === 'spoke' ? N.glSpokeLater : 0;
    if (d && base && pc.alive) {
      const v = d.self ? base : Math.round(base / 2);
      const before = pr.opinion;
      addOpinion(pr, v, 'what was said about the sword in Caledonia');
      const what = d.choice === 'told' ? 'who told his father about the sword in Caledonia. Castor is already dead' : d.choice === 'nothing' ? 'who saw nothing in Caledonia' : 'who talked to him by the horse lines in Caledonia';
      log(s, `Antoninus is Caesar now, and he has not forgotten ${d.who === 'You' ? 'you' : d.who}, ${what}. His opinion of you ${sg(Math.round(pr.opinion - before))}.`, v < 0 ? 'bad' : 'good');
    }
  }
}

/** Caesar's companions, month by month: the head of the house on the road, a son sent in his place, a new invitation,
 *  and the echoes. Turn order: before the world's news (foreign.ts), so a stop that tells a dated news line is told as
 *  a scene to the man who was there. */
export function comitatusMonthly(s: GameState): void {
  if (s.gameOver) return;
  onTheRoad(s);
  sonOnRoad(s);
  invite(s);
  echoes(s);
}

Object.assign(EVENTS, EV);
