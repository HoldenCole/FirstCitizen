// Caesar's road from every start (Round 490): the stops of the legs data/itinera.ts adds so that every start meets the
// road within a lifetime. Under the Republic a general goes in Caesar's place and his friends go with him: Scipio at New
// Carthage, at Baecula, at Syphax's table and in Africa; Scipio Aemilianus before Numantia; Pompey in Armenia, the
// Caucasus and Syria; Caesar at Alexandria, on the Nile and at Zela. Under the emperors: Vespasian at Alexandria, Titus
// on the road from Jerusalem, Domitian's three wars, Decius against the Goths, Valerian's last campaign, Diocletian's
// last journey, Constantine's march on Rome and his two wars with Licinius. engine/comitatus.ts asks the companions,
// takes them on the road and brings them home; this module fills its registries: whether each general is in power for
// his leg (LEAD_OK), whether each stop can happen (HOLDS), the invitation's words (CALL) and the departure line (OUT).
//
// History holds: a general's leg lasts only while he is alive, free and in power, and its stops wait on the game's
// chapters of the great wars (engine/histwars.ts beatDue). A companion holds no command and fights none of them: they go
// as history (Round 481), and a chapter the player fought himself (sflags hwy_<war>_<chapter>) was not the general's.
// The days other modules tell on the same roads are `met` stops in data/itinera.ts: Pompey before the curtain at
// Jerusalem (hierosolyma.ts), the Parthian envoys at Alexandria and the seer of the Semnones (colloquia.ts); Jugurtha
// before Numantia is engine/jugurtha.ts's scene for a man in Scipio's train.
//
// Sources by each scene. Scene text names no source.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { CALL, HOLDS, JOIN_OK, LEAD_OK, OUT, leadHint, leadOp, legFromRome, meetRuler, regard, regardHint, roadLeader, stands, still } from './comitatus';
import { ON_LEG } from './colloquia';
import { beatDue } from './histwars';
import { asHistory } from '../data/histwars';
import { reigningPrinceps } from './court';
import { atWarWithRome, rulerNow } from './foreignState';
import * as fx from './effects';
import { caesarsWar, premise, ruler } from './timeline';

// ————— the numbers the hints state —————

export const DUCES = {
  // New Carthage, 209 BC
  stMarineLead: 2, stMarineDig: 2, stBothDc: 12, stBothLead: 5, stBothDig: 3, stBothFailStress: 2, stAskLead: -3,
  // Baecula, 208 BC
  rxTakeLead: -4, rxTakeRegard: 4, rxNoDc: 12, rxNoDig: 3, rxNoLead: 3, rxNoFailDig: 1, rxBoyCost: 300, rxBoyLead: 3, rxBoyDig: 1,
  // Syphax's table, 206 BC
  syTalkDc: 13, syTalkLead: 4, syTalkFailStress: 2, syKingDig: 2, syKingStress: -2, syGuardLead: 2,
  // the mutiny of Sucro, 206 BC
  suFewDc: 13, suFewDig: 3, suFewLead: 2, suFewFailLead: -2, suListLead: 4, suListStress: 3, suRideDc: 12, suRideDig: 3,
  suRideLead: 3, suRideFailHealth: -8, suRideRegard: -3,
  // Sophonisba, 203 BC
  soTellLead: 4, soTellRegard: -3, soPleadDc: 15, soPleadRegard: 4, soPleadLead: -3, soPleadFailLead: -5, soCrownRegard: 2, soCrownDig: 2,
  // the council at Tunes, 202 BC
  caRazeRegard: -6, caRazeLead: -2, caRazeDig: 1, caPeaceDc: 12, caPeaceLead: 6, caPeaceDig: 3, caPeaceFailLead: 2,
  caTermsRegard: 3, caTermsStress: 3,
  // Numantia, 134–133 BC
  diSellLead: 5, diSellMoney: 200, diSellStress: 2, diKeepCost: 100, diKeepDc: 14, diKeepStress: -3, diKeepFailLead: -5, diKeepFailDig: -2,
  diDigHealth: -3, diDigDig: 2,
  maDrinkDig: 2, maLaughLead: -3, maLaughDig: 1, maAskLead: 2,
  nuFreeRegard: 4, nuFreeLead: -3, nuFiftyDig: 3, nuFiftyLead: 3, nuFiftyStress: 2, nuBuyCost: 600, nuBuyRegard: 5, nuBuyDig: 1,
  // Pompey, 66–65 BC
  luOmenLead: 2, luOmenDig: 2, luCalmDc: 13, luCalmLead: 3, luCalmDig: 2, luCalmFailLead: -2, luArmyStress: 1,
  tiLiftRegard: 6, tiLiftLead: 2, tiSonLead: 3, tiSonRegard: -2, tiShareMoney: 2000, tiShareDig: -1,
  cuShieldCost: 100, cuRideDc: 13, cuRideDig: 3, cuRideFailHealth: -10, cuTreatRegard: 5, cuTreatLead: 2,
  // Pompey, 63–62 BC
  peSaddleLead: 3, peSaddleDig: 1, pePetraDc: 13, pePetraRegard: -4, pePetraLead: 2, pePetraFailLead: -2, peAretasRegard: 5, peAretasStress: 2,
  amLookStress: 2, amSinopeRegard: 3, amSinopeLead: 2, amTellDc: 13, amTellLead: 4, amTellFailLead: -2,
  myVerseDc: 12, myVerseDig: 3, myVerseLead: 3, myVerseFailDig: -1, myVerseFailStress: 2, myPlanLead: 3, myTalkStress: -2, myTalkDig: 1,
  // Caesar, 48–47 BC
  sgPassRegard: 5, sgPassLead: 3, sgOpenRegard: -3, sgOpenDig: -1, sgWarnLead: 2,
  phSwimDc: 13, phSwimLead: 6, phSwimDig: 3, phSwimFailHealth: -12, phHoldDc: 14, phHoldDig: 4, phHoldLead: 4, phHoldFailHealth: -15,
  phBoatStress: 3, phBoatDig: -2,
  thSoldiersDc: 13, thSoldiersLead: 2, thSoldiersDig: 3, thSoldiersFailLead: -4, thTableRegard: 4, thTableStress: -4, thTableDig: -1, thPriestsCost: 100,
  zeLineDc: 13, zeLineDig: 4, zeLineLead: 4, zeLineFailHealth: -12, zeLetterLead: 3, zeChaseRegard: -4, zeChaseHealth: -5, zeChaseDig: 2,
  // Vespasian, AD 70
  seDoLead: 4, seDoDig: 1, seDoctorsLead: 2, seWarnLead: -1,
  baRideLead: 4, baRideHealth: -3, baRideDig: 1, baNameLead: 3, baPriestsLead: -2,
  // Titus, AD 71
  zuFeastRegard: 5, zuFeastLead: 1, zuCrownDc: 12, zuCrownLead: 3, zuCrownDig: 2, zuCrownFailLead: -2, zuRoadsRegard: 2,
  anJewsDig: 2, anJewsLead: 2, anCityLead: -2, anCityDig: 1, anElderStress: -2, anElderDig: 1,
  apBegDc: 14, apBegLead: 2, apBegDig: 2, apBegFailLead: -3, apSailLead: 4, apSailStress: 2, apSailHealth: -3, apWatchDig: 1,
  // Domitian, AD 83
  ceKeepLead: 3, ceTradersDc: 13, ceTradersLead: 4, ceTradersFailLead: -1, ceClerkDc: 14, ceClerkDig: 2, ceClerkFailLead: -4,
  liFairRegard: 5, liFairLead: 2, liShortMoney: 800, liShortRegard: -5, liShortDig: -1, liRoadDc: 13, liRoadDig: 3, liRoadFailHealth: -10,
  // Domitian, AD 85–86
  saFieldDc: 14, saFieldDig: 2, saFieldLead: 1, saFieldFailHealth: -8, saBuryDig: 3, saBuryStress: 3, saEnvoyRegard: 4, saEnvoyLead: 2,
  fuCrossDc: 15, fuCrossHealth: -8, fuCrossDig: 3, fuCrossFailHealth: -18, fuCrossFailDig: 1, fuWarnDc: 14, fuWarnLead: 2,
  fuWarnFailLead: -4, fuStayStress: 3, fuStayDig: -1,
  // Domitian, AD 92
  loSendLead: 4, loSendRegard: -2, loCopyLead: 2, loCaptiveRegard: 5,
  laPraiseLead: 3, laTriumphDc: 13, laTriumphLead: 1, laTriumphDig: 1, laTriumphFailLead: -3, laAheadDig: 2, laAheadStress: -2, laAheadLead: 1,
  // Decius, AD 250
  oeDrillLead: 3, oeDrillStress: 2, oeTellDc: 13, oeTellLead: 3, oeTellDig: 2, oeTellFailLead: -3, oePassDc: 13, oePassDig: 3,
  oePassFailHealth: -12, oePassRegard: -2,
  prSenateDig: 3, prSenateLead: 2, prRefugeeStress: 2, prUrgeLead: 3, prUrgeStress: 1,
  // Valerian, AD 259–260
  lsTendOdds: 0.35, lsTendHealth: -15, lsTendDig: 3, lsTendLead: 2, lsApartStress: 2, lsRestDc: 13, lsRestLead: 2, lsRestFailLead: -2,
  spBegDc: 15, spBegDig: 3, spBegFailLead: -4, spRideDc: 15, spRideHealth: -8, spRideDig: 4, spRideFailHealth: -18, spRideFailDig: 2,
  spCampStress: 3,
  // Diocletian, AD 304
  raWaitDc: 14, raWaitLead: 2, raWaitFailLead: -3, raDoctorCost: 300, raDoctorLead: 3, raAheadHealth: -4, raAheadLead: 2,
  leReadLead: 3, leFortsLead: 2, lePetitionsDig: 2,
  ciWatchStress: 3, ciWatchLead: 2, ciGaleriusDig: 2, ciGaleriusLead: -2, ciPrayDig: 1, ciPrayStress: -2,
  // Constantine, AD 312
  poSenateDig: 2, poSenateLead: 1, poSpareDc: 13, poSpareDig: 3, poSpareLead: 1, poSpareFailLead: -3, poHuntLead: 3, poHuntStress: 2,
  csSpeakDig: 2, csSpeakLead: 1, csWallLead: 3, csWallStress: 2, csMenDc: 14, csMenLead: 4, csMenDig: 2, csMenFailLead: -2,
  // Constantine, AD 316
  cbChargeDc: 14, cbChargeDig: 4, cbChargeLead: 4, cbChargeFailHealth: -15, cbBaggageStress: 2, cbBaggageLead: 1,
  cbNightDc: 13, cbNightDig: 3, cbNightFailHealth: -10,
  vaPeaceDc: 13, vaPeaceLead: 2, vaPeaceDig: 2, vaPeaceFailLead: -3, vaBackLead: 3, vaBackStress: 1, vaTalkDc: 13, vaTalkLead: 4, vaTalkFailLead: -3,
  // Constantine, AD 324
  haRiverDc: 14, haRiverDig: 4, haRiverLead: 4, haRiverFailHealth: -14, haSideLead: 3, haCountStress: 1,
  coPleaDig: 2, coPleaLead: 1, coWarnLead: 3, coWarnStress: 2, coEscortLead: 2, coEscortStress: 2,
} as const;
const D = DUCES;

// ————— small words —————

const sg = (n: number): string => (n < 0 ? `−${-n}` : `+${n}`);
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const den = (n: number): string => `${n.toLocaleString('en-US')} denarii`;
const cap = (t: string): string => t.replace(/^./, (x) => x.toUpperCase());
const poss = (name: string): string => (name.endsWith('s') ? `${name}'` : `${name}'s`);
const joinHint = (...parts: string[]): string => cap(parts.filter(Boolean).join('; ')) || 'Nothing changes';
type Stat = 'oratory' | 'martial' | 'intrigue' | 'stewardship' | 'learning';
const check = (s: GameState, k: Stat, dc: number): string => `${cap(k)} check (${pct(fx.checkChance(s, k, dc))})`;
const passes = (s: GameState, k: Stat, dc: number): boolean => fx.roll(s, fx.checkChance(s, k, dc));
/** The man he rides with, by the name his friends used, and its possessive. */
const L = (s: GameState): string => roadLeader(s).name;
const LP = (s: GameState): string => poss(L(s));
const dig = (d: number): string => `Dignitas ${sg(d)}`;
const str = (d: number): string => `Stress ${sg(d)}`;
const hp = (d: number): string => `Health ${sg(d)}`;
const plus = (k: Stat): string => `${cap(k)} +1`;
const costs = (n: number) => (s: GameState): string | null => (s.player.money < n ? `Needs ${den(n)}.` : null);

// ————— who is in power for his leg —————

const ZAMA = { war: 'hannibal', chapter: 'zama' };
const FALL = { war: 'numantia', chapter: 'fall' };
const LYCUS = { war: 'lucullus', chapter: 'lycus' };
const findHist = (s: GameState, h: string): Person | undefined => Object.values(s.people).find((p) => p.hist === h);
/** The player commands that great war now: its general is not the man history names. */
const youCommand = (s: GameState, war: string): boolean => {
  const c = s.player.command;
  return !!c?.war && s.world.wars.some((w) => w.id === c.war && w.hist === war);
};
/** The player fought that chapter himself (engine/histwars.ts applyChapter): the day was not the general's. */
const yours = (s: GameState, b: { war: string; chapter: string }): boolean => s.sflags[`hwy_${b.war}_${b.chapter}`] === '1';
/** Caesar is master in 48–47 BC as the game has it: Caesar on the throne, dictator, the rebel of a civil war, or consul or
 *  dictator since 49 BC; and Pompey, whom he followed to Egypt, is dead. */
function caesarMaster(s: GameState, c: Person): boolean {
  if (['pompey', 'pompey_m'].some((h) => findHist(s, h)?.alive)) return false;
  return s.princepsId === c.id || s.sflags.dictator === c.id || (s.era === 'civil_war' && s.sflags.cwRebel === c.id)
    || c.offices.some((o) => (o.office === 'consul' || o.office === 'dictator') && o.year >= -49);
}
// The premises of the generals' legs (R526, engine/timeline.ts): Pompey goes East while the Republic stands and no First
// Citizen holds Rome; Caesar is at Alexandria only after Pompey died history's death (stabbed at Pelusium in 48 BC, never
// having worn a purple history never gave him), and while no man but Caesar holds the throne. Before, Pompey could rule
// Rome from 52 BC as Princeps and Caesar's leg still opened on "Pompey is dead, stabbed on the beach at Pelusium".
const POMPEY_EAST = premise('it_pompeius', { republic: true });
premise('it_pompeius2', { republic: true });
const PELUSIUM = premise('it_caesar', { deadAsHistory: ['pompey', 'pompey_m'], test: (s) => { const r = ruler(s); return caesarsWar(s) && (!r || r.hist === 'caesar'); } });
/** Beroe has been fought and went as history has it: Decius surprised and beaten, not by the player in his place. */
const beroeLost = (s: GameState): boolean => beatDue(s, { war: 'goths', chapter: 'beroe' }) === 'due' && asHistory(s, 'goths', 'beroe');
/** Licinius, if the game seats him, is alive (the wars with him are fought with a living man). */
const licinius = (s: GameState): boolean => { const l = findHist(s, 'licinius'); return !l || l.alive; };

Object.assign(LEAD_OK, {
  // Scipio holds his command while the war with Hannibal is not lost; in Africa, while Zama is his to fight
  it_scipio: (s: GameState) => beatDue(s, ZAMA) !== 'never',
  it_scipio2: (s: GameState) => beatDue(s, ZAMA) !== 'never',
  it_scipio3: (s: GameState) => beatDue(s, ZAMA) !== 'never' && !youCommand(s, 'hannibal') && !yours(s, ZAMA),
  // Scipio Aemilianus holds his while Numantia stands or has fallen to him
  it_aemilianus: (s: GameState) => beatDue(s, FALL) !== 'never' && !youCommand(s, 'numantia') && !yours(s, FALL),
  // Pompey takes the war from Lucullus while it is not lost, and settles the East once he has won it (or the game began after)
  it_pompeius: (s: GameState) => POMPEY_EAST(s) && beatDue(s, LYCUS) !== 'never' && !youCommand(s, 'lucullus') && !yours(s, LYCUS),
  it_pompeius2: (s: GameState) => POMPEY_EAST(s) && beatDue(s, LYCUS) === 'due' && !yours(s, LYCUS),
  it_caesar: (s: GameState, p: Person) => PELUSIUM(s) && caesarMaster(s, p),
  // Titus goes on from Jerusalem while his father reigns, once Jerusalem is taken (or the game began after the war)
  it_titus: (s: GameState) => reigningPrinceps(s)?.hist === 'vespasian' && beatDue(s, { war: 'jewish', chapter: 'jerusalem' }) === 'due'
    && s.sflags.hwc_jewish_jerusalem !== 'lost',
  // Constantine marches on Rome as the rebel against Maxentius (not with a man who took Maxentius' side), or holds it
  it_constantinus: (s: GameState, p: Person) => s.princepsId === p.id || (s.era === 'civil_war' && s.sflags.cwRebel === p.id && s.sflags.cwSide !== 'loyalist'),
});

/** He asks men to ride with him while the war with Maxentius is still being fought. */
JOIN_OK.it_constantinus = (s) => s.era === 'civil_war' && s.people[s.sflags.cwRebel ?? '']?.hist === 'constantine';

// ————— whether each stop can happen —————

Object.assign(HOLDS, {
  comes_stagnum: () => true,
  comes_rex: (s: GameState) => stands(s, 'iberians'),
  comes_syphax: () => true,
  comes_sucro: (s: GameState) => stands(s, 'iberians'),
  // before Zama; after Zama is won
  comes_sophonisba: (s: GameState) => stands(s, 'numidia') && beatDue(s, ZAMA) === 'wait',
  comes_carthago: (s: GameState) => stands(s, 'carthage') && beatDue(s, ZAMA) === 'due' && !yours(s, ZAMA),
  // while Numantia stands; once it has fallen (by October of 133 BC at the latest, histwars.ts heldBy)
  comes_disciplina: (s: GameState) => beatDue(s, FALL) === 'wait',
  comes_marius: (s: GameState) => beatDue(s, FALL) === 'wait',
  comes_numantia: (s: GameState) => beatDue(s, FALL) === 'due' && !yours(s, FALL),
  comes_lucullus: (s: GameState) => { const l = findHist(s, 'lucullus'); return (!l || l.alive) && beatDue(s, LYCUS) !== 'never'; },
  // once the Lycus is won (by October of 66 BC at the latest)
  comes_tiara: (s: GameState) => stands(s, 'armenia') && beatDue(s, LYCUS) === 'due',
  // the Iberians beaten, then the Albanians by the Abas: both kingdoms must stand (Round 508 parted them)
  comes_caucasus: (s: GameState) => stands(s, 'caucasus') && stands(s, 'albania') && beatDue(s, LYCUS) === 'due',
  comes_petra: (s: GameState) => stands(s, 'nabataeans') && beatDue(s, LYCUS) === 'due',
  comes_amisus: (s: GameState) => beatDue(s, LYCUS) === 'due',
  comes_mytilene: () => true,
  comes_stragulum: (s: GameState) => stands(s, 'ptolemies'),
  comes_pharos: (s: GameState) => stands(s, 'ptolemies'),
  comes_thalamegos: (s: GameState) => stands(s, 'ptolemies'),
  comes_zela: (s: GameState) => stands(s, 'bosporus'),
  comes_serapis: () => true,
  comes_basilides: () => true,
  comes_zeugma: (s: GameState) => stands(s, 'parthia') && !atWarWithRome(s, 'parthia'),
  comes_antiochia: () => true,
  comes_apis: () => true,
  comes_census: (s: GameState) => stands(s, 'germans'),
  comes_limites: (s: GameState) => stands(s, 'germans'),
  comes_sabinus: (s: GameState) => stands(s, 'dacians'),
  comes_fuscus: (s: GameState) => stands(s, 'dacians'),
  comes_lorica: (s: GameState) => stands(s, 'sarmatians'),
  comes_laurea: () => true,
  // after Beroe, lost as history has it (Decius beaten, Philippopolis left to its fate), and before Abritus
  comes_oescus: (s: GameState) => stands(s, 'goths') && beroeLost(s) && beatDue(s, { war: 'goths', chapter: 'abritus' }) === 'wait',
  comes_priscus: (s: GameState) => stands(s, 'goths') && beroeLost(s) && beatDue(s, { war: 'goths', chapter: 'abritus' }) === 'wait',
  comes_lues: () => true,
  comes_sapor: (s: GameState) => stands(s, 'persia'),
  comes_ravenna: () => true,
  comes_lectica: () => true,
  comes_circus: () => true,
  // after the battle at the Milvian Bridge is won (christianEmpire.ts)
  comes_pons: (s: GameState) => reigningPrinceps(s)?.hist === 'constantine',
  comes_castra: (s: GameState) => reigningPrinceps(s)?.hist === 'constantine',
  comes_cibalae: licinius,
  comes_valens: licinius,
  comes_hadrianopolis: licinius,
  comes_constantia: licinius,
});

// A young man in a kinsman's train is at the days other modules tell on his leg (colloquia.ts), as a senator would be
ON_LEG.at = (s: GameState, id: string): boolean => {
  const it = legFromRome(s);
  return !!it?.young && it.stops.some((st) => st.met && st.id === id);
};

// ————— the invitation's words, and the line everyone hears —————

Object.assign(CALL, {
  it_scipio: () => 'Publius Scipio has the command in Spain in which his father and his uncle died, though he has held no office higher than the aedileship. He has wintered at Tarraco, and in the spring he means to march south with the army, nobody knows where, while his friend Laelius takes the fleet down the coast.',
  it_scipio2: () => 'Scipio has beaten Hasdrubal son of Gisgo at Ilipa, and the Carthaginians are all but gone from Spain. Now he looks across the sea to Africa: Laelius has been to Syphax, king of the western Numidians, and the king will make a treaty with no one but Scipio himself.',
  it_scipio3: () => 'Scipio is sailing from Lilybaeum for Africa with forty warships and four hundred transports, the legions of Cannae among them, to carry the war to Carthage while Hannibal is still in Italy.',
  it_aemilianus: () => 'Scipio, the man who destroyed Carthage, is consul again, and he has been given Spain and Numantia, where Roman armies have been beaten and shamed for ten years. The Senate would give him no new levy, so he has raised four thousand volunteers from the cities and kings who are his friends, and formed five hundred of his friends and clients into a troop of their own.',
  it_pompeius: () => 'The people have given Pompey the war against Mithridates and Tigranes, with a command over the whole East such as no Roman has held before. He is going up into Galatia to take over Lucullus\' army from Lucullus himself.',
  it_pompeius2: () => 'Mithridates has fled north beyond the Caucasus, and Pompey is settling the East. Syria is to be a province, and the two brothers who fight over the throne of Judaea are to come before him at Damascus in the spring.',
  it_caesar: () => 'Pompey is dead, stabbed on the beach at Pelusium as he stepped from a boat, by order of the boy king\'s ministers. Caesar followed him to Egypt with two weak legions and eight hundred horse, and now he sits in the palace at Alexandria, demanding the money the king\'s father owed him. The city is growing ugly.',
  it_vespasianus: (s: GameState) => (s.year < 70
    ? 'Vespasian has come to Alexandria to hold Egypt and its grain while his generals march on Rome against Vitellius. When the war is over he means to wait there for the summer winds before he sails, and he has sent for friends to fill out his court.'
    : 'Vitellius is dead and Rome is Vespasian\'s, but he is waiting at Alexandria for the summer winds before he sails, and he has sent for friends to fill out his court.'),
  it_titus: () => 'Jerusalem has fallen and its Temple has burned. Titus, who took it, is to go north through Caesarea and Berytus to Antioch, giving games for his brother\'s birthday and his father\'s, and then down to Egypt before he sails for home.',
  it_domitianus: () => 'Domitian is leaving for Gaul, to take a census of the province, it is said. His friends know better: the legions on the Rhine have been told to be ready, and the Chatti over the river are not to hear of it until it is too late.',
  it_domitianus2: (s: GameState) => { const k = rulerNow(s, 'dacians'); return `The Dacians${k ? ` of King ${k}` : ''} have come over the Danube into Moesia, and the reports from the province grow worse. Domitian is going to the Danube with Cornelius Fuscus, the prefect of his guard, to see to the war himself.`; },
  it_domitianus3: () => 'A legion has been cut to pieces with its legate by the Sarmatians of the plain beyond Pannonia, who crossed the Danube with the Suebi. Domitian is going to the Danube himself.',
  it_decius: (s: GameState) => { const k = rulerNow(s, 'goths'); return `The Goths${k ? ` of King ${k}` : ''} are over the Danube, besieging the cities of Moesia and Thrace, and Decius is going to the war himself, with his son Herennius Etruscus.`; },
  it_valerianus: (s: GameState) => { const k = rulerNow(s, 'persia'); return `The Goths have burned the cities of Bithynia, and ${k ? `King ${k}` : 'the Persian king'} is coming into Mesopotamia again. Valerian has marched for Cappadocia to meet the Goths, and means to turn south against the Persians after.`; },
  it_diocletianus: (s: GameState) => (s.year > 303 ? 'Diocletian has left Rome. He came for the twentieth year of his reign, and could not bear the people\'s jokes and their freedom of speech; and in the last days of December, with thirteen days to wait before he took up his ninth consulship here, he went off through the cold and the rain to take it up at Ravenna. He is ill, they say, and means to go on to the Danube all the same.' : 'Diocletian has come to Rome for the twentieth year of his reign. He and Maximian have triumphed together and the games are being given; but the Roman people\'s jokes and their freedom of speech gall him, and he means to leave before the Kalends of January rather than take up his ninth consulship here.'),
  it_constantinus: () => 'Constantine has crossed the Alps against Maxentius, stormed Segusium, beaten Maxentius\' armoured horsemen before Turin and taken Verona after a hard siege. Now he marches on Rome, and men who have declared for him are riding north to join him.',
  it_constantinus2: () => 'Constantine and Licinius, his colleague in the East and his sister\'s husband, have broken with each other. Constantine is marching into Pannonia with the army of Gaul.',
  it_constantinus3: () => 'Constantine and Licinius are at war again. Constantine has gathered his army at Thessalonica and his fleet at the Piraeus under his son Crispus, and he marches for Thrace.',
});
Object.assign(OUT, {
  it_domitianus: 'for Gaul, to take a census of the province',
  it_domitianus2: 'for the Danube',
  it_decius: 'for Moesia, against the Goths',
  it_diocletianus: 'for Ravenna, before the Kalends of January',
});

// ————— the scenes —————

/** Sophonisba's death, as Masinissa sent it (Livy 30.15.4–8). */
const POISON = 'That evening Masinissa sends a slave to the queen with a cup of poison and a message: he would have kept the first promise a husband makes, if those who have the power had let him; he keeps the second, that she shall not come alive into the hands of the Romans. Sophonisba takes the cup and says: "I accept this wedding gift, and gladly, if my husband could give his wife nothing better. But tell him I should have died more honourably had I not married on the day of my funeral." Then she drinks it';
/** Hannibal at Carthage after the terms were read (Livy 30.37.7–10; Polybius 15.19.2–5): while he is alive. */
const gisgo = (s: GameState): string => (/Hannibal/.test(rulerNow(s, 'carthage') ?? '')
  ? ' Word comes back from Carthage that when one Gisgo spoke against the peace in their senate, Hannibal himself pulled him down from the platform, and then begged their pardon: he had left the city a boy of nine and come home a man of forty-five, and did not know its manners.'
  : '');
/** Tiberius Gracchus, killed on the Capitol in 133 BC (arcGracchi.ts), and Scipio's line of Homer (Plutarch, Tiberius
 *  Gracchus 21.4; Odyssey 1.47). */
const tiberiusDead = (s: GameState): boolean => { const t = findHist(s, 'tiberius'); return !!t && !t.alive && t.deathYear === -133; };
/** Galerius, the Caesar whom Diocletian's illness concerned most (Lactantius, Deaths of the Persecutors 18), alive in this game. */
const galerius = (s: GameState): boolean => !!findHist(s, 'galerius')?.alive;

const EV: Record<string, EventDef> = {
  // 209 BC. Polybius 10.8.6–7 (the fishermen of Tarraco, the ebb), 10.9.7 (seven days' march), 10.11.7 (Neptune), 10.14
  // (five hundred men with ladders through the lagoon); Livy 26.45.8–9; 26.48.5–14 (Quintus Trebellius of the fourth
  // legion and Sextus Digitius of the fleet both claim the mural crown; Laelius and Sempronius Tuditanus take sides;
  // Scipio crowns both)
  comes_stagnum: {
    id: 'comes_stagnum', image: '🏰', title: () => 'The Lagoon at New Carthage', valid: still('comes_stagnum'),
    text: (s) => `New Carthage has fallen in a single day. ${L(s)} marched the army down from the Ebro in seven days and told no one where he was going but Laelius, who brought the fleet along the coast. In the winter fishermen from Tarraco had told him that the lagoon behind the city runs shallow in the evening, when the water draws off. He told the soldiers that Neptune had come to him in his sleep and promised his help, and in the afternoon five hundred men waded through the lagoon with ladders and found the wall on that side unguarded. By nightfall the city, its arsenal, its silver and the Spanish hostages Carthage kept there were his.\n\nNow two men claim the mural crown, the gold crown for the first man over the wall: Quintus Trebellius, a centurion of the fourth legion, and Sextus Digitius, a marine of the fleet. Laelius speaks for the marines and Sempronius Tuditanus for the legion, the two camps are close to blows over it, and ${L(s)} asks his friends what they think.`,
    options: [
      { label: 'Speak for the marine: the fleet took the city as much as the legion did.', hint: (s) => joinHint(leadHint(s, D.stMarineLead), dig(D.stMarineDig)),
        effect: (s) => fx.join(`You say it plainly: the fleet that kept the harbour shut won the city too. Laelius claps you on the back, and the legion's centurions do not forget your face. ${L(s)} hears you out and thanks you`, leadOp(s, D.stMarineLead), fx.dignitas(s, D.stMarineDig)) },
      { label: 'Propose that both men be crowned, so that neither side loses.', hint: (s) => joinHint(`${check(s, 'oratory', D.stBothDc)}: ${leadHint(s, D.stBothLead)} and ${dig(D.stBothDig)}, or ${str(D.stBothFailStress)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.stBothDc)) return fx.join(`You put it to him before the council: let both men have the crown, and let it be said that they came over the wall together. ${L(s)} looks at you a long moment, then announces exactly that from the tribunal, and both camps cheer. Afterwards he tells you he had thought of it himself, but that it sounded better from a friend`, leadOp(s, D.stBothLead), fx.dignitas(s, D.stBothDig));
          return fx.join(`You begin to say it, but the marines and the legionaries are shouting over each other and nobody hears you. ${L(s)} settles it his own way the next morning, crowning both men`, fx.stress(s, D.stBothFailStress));
        } },
      { label: 'Ask him, quietly, whether Neptune really spoke to him.', hint: (s) => joinHint(plus('learning'), leadHint(s, D.stAskLead)),
        effect: (s) => fx.join('He smiles. The fishermen of Tarraco told him about the ebb in the winter, he says, and Neptune told the soldiers: a general who knows the water and lets the god have the credit has two allies instead of one. He does not much like being asked', fx.improve(s, 'learning', 1), leadOp(s, D.stAskLead)) },
    ],
  },

  // 208 BC. Livy 27.17.1–3 (chiefs come over before the battle, Indibilis among them), 27.18–19 (Baecula; Hasdrubal goes
  // north with his money and elephants; the Spaniards hail Scipio king and the herald answers that the name of king, great
  // elsewhere, cannot be borne at Rome; the Numidian boy Massiva, Masinissa's nephew, taken when his horse fell, sent home
  // with a gold ring, a broad-striped tunic, a Spanish cloak with a gold clasp, a horse and an escort); Polybius 10.40
  comes_rex: {
    id: 'comes_rex', image: '👑', title: () => 'The Name of King', valid: still('comes_rex'),
    text: (s) => { const k = rulerNow(s, 'iberians'); return `Hasdrubal, Hannibal's brother, has been beaten at Baecula and has gone north with what was left of his army, his elephants and his money, towards the Pyrenees and Italy. The Spaniards who surrendered and those taken in the battle crowd round ${LP(s)} tent, and with them the chiefs who came over to Rome this spring${k ? `, ${k} of the Ilergetes among them` : ''}. They hail him as their king, all together, again and again.\n\n${L(s)} has the herald call for silence. Among the prisoners stands a Numidian boy who rode into his first battle against his uncle's wishes and was taken when his horse fell. He says he is Massiva, nephew of the prince Masinissa, and he is not afraid.`; },
    options: [
      { label: 'Urge him to take the name: these men want a king, and they keep faith with kings.', hint: (s) => joinHint(leadHint(s, D.rxTakeLead), regardHint(s, 'iberians', D.rxTakeRegard)),
        effect: (s) => {
          meetRuler(s, 'iberians', 'hailed Scipio as king after Baecula in 208 BC; you urged him to take the name');
          return fx.join(`You say it to him in the tent: a king is a thing these people understand. ${L(s)} answers that the name of king, great everywhere else, cannot be borne at Rome; let them call him what his soldiers call him, imperator, and think him kingly if they like. The chiefs hear what you urged`, leadOp(s, D.rxTakeLead), regard(s, 'iberians', D.rxTakeRegard));
        } },
      { label: 'Tell the chiefs for him that Romans have no kings.', hint: (s) => joinHint(`${check(s, 'oratory', D.rxNoDc)}: ${dig(D.rxNoDig)} and ${leadHint(s, D.rxNoLead)}, or ${dig(D.rxNoFailDig)}`),
        effect: (s) => {
          meetRuler(s, 'iberians', 'hailed Scipio as king after Baecula in 208 BC, when you were in his train');
          if (passes(s, 'oratory', D.rxNoDc)) return fx.join(`You speak through the interpreters: Rome drove out her kings three hundred years ago, and the greatest honour she has is the one her soldiers give, to be called imperator. The chiefs take it well, and ${L(s)} has the herald say the same in his own words`, fx.dignitas(s, D.rxNoDig), leadOp(s, D.rxNoLead));
          return fx.join(`The interpreters make a muddle of it and the chiefs look puzzled, until the herald gives them ${LP(s)} own answer: he will be called imperator, not king`, fx.dignitas(s, D.rxNoFailDig));
        } },
      { label: 'Take charge of the Numidian boy and see him home with gifts.', hint: (s) => joinHint(`−${den(D.rxBoyCost)} for his escort`, leadHint(s, D.rxBoyLead), dig(D.rxBoyDig)), blocked: costs(D.rxBoyCost),
        effect: (s) => fx.join(`${L(s)} likes the idea. The boy goes home to his uncle with a gold ring, a tunic with a broad stripe, a Spanish cloak with a gold clasp and a horse, and with horsemen to see him safe, part of them at your cost. Masinissa will hear how Rome treats her prisoners`, fx.money(s, -D.rxBoyCost), leadOp(s, D.rxBoyLead), fx.dignitas(s, D.rxBoyDig)) },
    ],
  },

  // 206 BC. Livy 28.17.10–28.18.12 (two quinqueremes; Hasdrubal son of Gisgo already in the harbour with seven triremes,
  // and a wind brings the Romans in before he can put out; one couch at the king's table; Hasdrubal finds Scipio more to
  // be wondered at face to face than for his deeds in war; the treaty); Polybius 11.24a
  comes_syphax: {
    id: 'comes_syphax', image: '🍷', title: () => 'Two Enemies at One Table', valid: still('comes_syphax'),
    text: (s) => `${L(s)} has crossed to Africa with two quinqueremes to see King Syphax, and found Hasdrubal son of Gisgo, beaten in Spain, already riding at anchor in the king's harbour with seven triremes on the same errand. Only a fair wind brought the two Roman ships in before the Carthaginians could put out against them, and in the king's harbour neither side may fight. Syphax, delighted to have both of them, has asked them to dinner, and they lie on the same couch, the Roman and the Carthaginian, while the king watches them talk.\n\nHasdrubal is charming. He says aloud that ${L(s)} is even more to be wondered at face to face than for anything he has done in war. You are on the couch below, and the Carthaginian officers are across the room.`,
    options: [
      { label: 'Get the Carthaginian officers talking.', hint: (s) => joinHint(`${check(s, 'intrigue', D.syTalkDc)}: ${leadHint(s, D.syTalkLead)}, or ${str(D.syTalkFailStress)}`),
        effect: (s) => {
          if (passes(s, 'intrigue', D.syTalkDc)) return fx.join(`The wine helps. By the end of the night you know which of the king's counsellors have taken Carthage's gifts, and that Hasdrubal means to stay on after the Romans sail. You tell ${L(s)} on the ship. He thanks you and says nothing more, but he has the names`, leadOp(s, D.syTalkLead));
          return fx.join('They drink your wine and tell you about horses. You learn nothing, and you lie awake wondering what they learned from you', fx.stress(s, D.syTalkFailStress));
        } },
      { label: 'Sit by the king and talk to him of horses and hunting.', hint: () => joinHint(dig(D.syKingDig), str(D.syKingStress)),
        effect: (s) => fx.join(`Syphax likes you. He talks for an hour about his horsemen, who ride without bridles, and promises to show you how they hunt lions. When ${L(s)} makes his treaty with the king the next day, you stand beside him`, fx.dignitas(s, D.syKingDig), fx.stress(s, D.syKingStress)) },
      { label: 'Go back to the harbour and keep watch over the two ships.', hint: (s) => joinHint(plus('martial'), leadHint(s, D.syGuardLead)),
        effect: (s) => fx.join(`You spend the night on the mole with the crews, watching the seven triremes. Nothing happens. In the morning ${L(s)} finds you there and says that two quinqueremes were all he had, and he is glad someone remembered it`, fx.improve(s, 'martial', 1), leadOp(s, D.syGuardLead)) },
    ],
  },

  // 206 BC. Livy 28.24–29 (Scipio's illness and the rumour of his death; Indibilis and Mandonius in arms; eight thousand
  // men at Sucro drive out their tribunes and give the rods and axes to Gaius Albius of Cales and Gaius Atrius the
  // Umbrian; called to New Carthage for their pay, surrounded by the army that is to march against Indibilis; thirty-five
  // ringleaders scourged and beheaded, the rest paid and sworn again); 28.31–34 (across the Ebro in ten days' march, the
  // Ilergetes beaten in a valley, Mandonius pardoned for a payment); Polybius 11.25–33
  comes_sucro: {
    id: 'comes_sucro', image: '🗡', title: () => 'The Mutineers of Sucro', valid: still('comes_sucro'),
    text: (s) => `${L(s)} has been ill at New Carthage, so ill that word went round Spain that he was dead. Indibilis and Mandonius took up arms again at once, and in the camp on the river Sucro eight thousand Roman soldiers, idle and unpaid, drove out their tribunes and gave the rods and axes to two common soldiers, Gaius Albius of Cales and Gaius Atrius the Umbrian. Now ${L(s)} is on his feet again, and he sent word to the mutineers to come to New Carthage for their pay.\n\nThey have come in. Tonight he tells his friends what will happen in the morning: the army that is to march against Indibilis will close round them in the forum, and thirty-five men, the ringleaders, will die.`,
    options: [
      { label: 'Ask him to stop at the thirty-five, and pay the rest in full.', hint: (s) => joinHint(`${check(s, 'oratory', D.suFewDc)}: ${dig(D.suFewDig)} and ${leadHint(s, D.suFewLead)}, or ${leadHint(s, D.suFewFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.suFewDc)) return fx.join('It is what he meant to do, and he is glad a friend sees why. In the morning the thirty-five are bound to stakes in the forum, scourged and beheaded; the rest are paid to the last coin, and each man swears the oath again by name', fx.dignitas(s, D.suFewDig), leadOp(s, D.suFewLead));
          return fx.join(`You say it too loudly, in front of the officers, and ${L(s)} tells you coldly that he needs no lessons in mercy. In the morning the thirty-five die in the forum, and the rest are paid`, leadOp(s, D.suFewFailLead));
        } },
      { label: 'Help the tribunes draw up the list of names.', hint: (s) => joinHint(leadHint(s, D.suListLead), str(D.suListStress)),
        effect: (s) => fx.join('You sit up half the night with the tribunes and the informers, putting names to faces. In the morning you watch the men on your list bound to stakes in the forum, scourged and beheaded, while the rest stand silent inside a ring of their own comrades', leadOp(s, D.suListLead), fx.stress(s, D.suListStress)) },
      { label: 'Ask to ride with the army against Indibilis when it marches.', hint: (s) => joinHint(`${check(s, 'martial', D.suRideDc)}: ${dig(D.suRideDig)} and ${leadHint(s, D.suRideLead)}, or ${hp(D.suRideFailHealth)}`, regardHint(s, 'iberians', D.suRideRegard)),
        effect: (s) => {
          const head = `The army crosses the Ebro in ten days' march, and in a valley in the country of the Ilergetes the Spaniards are penned between the hills and cut to pieces. Mandonius comes to the camp to beg for peace, and ${L(s)} lets them off with a payment`;
          if (passes(s, 'martial', D.suRideDc)) return fx.join(`${head}. You rode in the first charge and came out whole`, fx.dignitas(s, D.suRideDig), leadOp(s, D.suRideLead), regard(s, 'iberians', D.suRideRegard));
          return fx.join(`${head}. A Spanish javelin found you in the first charge`, fx.health(s, D.suRideFailHealth), regard(s, 'iberians', D.suRideRegard));
        } },
    ],
  },

  // 203 BC. Livy 30.11–12 (Syphax taken; at Cirta his queen Sophonisba, Hasdrubal's daughter, meets Masinissa at the
  // palace door and he marries her that day), 30.13.11–14 (Syphax blames her), 30.14 (Scipio tells Masinissa she belongs
  // to the Roman people; he goes to his tent groaning), 30.15 (the poison and her answer; the next day Scipio hails
  // Masinissa king and gives him a golden crown, a golden bowl, a curule chair, an ivory sceptre, an embroidered toga and
  // a palm tunic); Ovid, Fasti 6.769–770 (Syphax beaten in June)
  comes_sophonisba: {
    id: 'comes_sophonisba', image: '💍', title: () => 'A Wedding Gift', valid: still('comes_sophonisba'),
    text: (s) => `Laelius and Masinissa have come back to the camp from Cirta, bringing King Syphax in chains, and Masinissa has brought something else: a wife. At Cirta, Syphax's queen Sophonisba, the daughter of Hasdrubal son of Gisgo, met him at the palace door and begged him not to give her up to the Romans, and he married her that same day. Syphax, brought before ${L(s)}, says that she drove him into the war against Rome, and that his one comfort is to see her in his enemy's bed.\n\n${L(s)} has taken Masinissa aside and told him, gently and plainly, that the queen is a prisoner of the Roman people and must go to Rome. Masinissa has gone back to his tent, and the camp can hear him groaning. Everyone waits to see what he will do.`,
    options: [
      { label: 'Tell Scipio she will turn Masinissa as she turned Syphax.', hint: (s) => joinHint(leadHint(s, D.soTellLead), regardHint(s, 'numidia', D.soTellRegard)),
        effect: (s) => fx.join(`${L(s)} nods: he thinks so too. Masinissa's men hear what you said.`, POISON, leadOp(s, D.soTellLead), regard(s, 'numidia', D.soTellRegard)) },
      { label: 'Plead with Scipio to let Masinissa keep her.', hint: (s) => joinHint(`${check(s, 'oratory', D.soPleadDc)}: ${regardHint(s, 'numidia', D.soPleadRegard)} and ${leadHint(s, D.soPleadLead)}, or ${leadHint(s, D.soPleadFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.soPleadDc)) return fx.join(`You plead well, and ${L(s)} hears you out; but the answer is the same, and he does not thank you for asking. Masinissa hears that one Roman spoke for her.`, POISON, regard(s, 'numidia', D.soPleadRegard), leadOp(s, D.soPleadLead));
          return fx.join(`${L(s)} cuts you short: the queen belongs to the Roman people, and that is the end of it.`, POISON, leadOp(s, D.soPleadFailLead));
        } },
      { label: 'Stand by Masinissa the next morning, when Scipio crowns him king.', hint: (s) => joinHint(regardHint(s, 'numidia', D.soCrownRegard), dig(D.soCrownDig)),
        effect: (s) => {
          meetRuler(s, 'numidia', 'was hailed king by Scipio in 203 BC, the morning after Sophonisba died; you stood beside him');
          return fx.join(`In the night the queen drinks the poison her husband sent her, rather than come alive into Roman hands. In the morning ${L(s)} calls the army together, praises Masinissa before it and hails him as king for the first time, with a golden crown, a golden bowl, a curule chair, an ivory sceptre, an embroidered toga and a tunic worked with palms. You stand at Masinissa's side, and he sees it`, regard(s, 'numidia', D.soCrownRegard), fx.dignitas(s, D.soCrownDig));
        } },
    ],
  },

  // 202 BC. Livy 30.36.4–11 (ten envoys in a ship hung with wool and olive branches; thirty at Tunes; the council would
  // raze the city, but the length of a siege and a successor coming for the glory turn it to peace), 30.37.1–6 (the
  // terms); Polybius 15.18 (the terms)
  comes_carthago: {
    id: 'comes_carthago', image: '🕊', title: () => 'The Council at Tunes', valid: still('comes_carthago'),
    text: (s) => `Zama has been fought and won, and Carthage has sued for peace. Ten envoys came out to meet ${L(s)} in a ship hung with wool and olive branches, and he told them to come to him at Tunes. Thirty of the chief men of Carthage are here now, and ${L(s)} has called his council. Everyone's blood is up: raze the city, they say, and end it for ever. But the siege of a city that size would last for years, the consul of the year is already hoping to be sent out to take the war over, and ${L(s)} looks round the tent for an answer.`,
    options: [
      { label: 'Speak for razing Carthage.', hint: (s) => joinHint(regardHint(s, 'carthage', D.caRazeRegard), leadHint(s, D.caRazeLead), dig(D.caRazeDig)),
        effect: (s) => fx.join(`Half the council cheers you. ${L(s)} hears you out and asks how many years you would give to the siege, and whose name would be on the triumph at the end of it. The envoys learn who spoke against them`, regard(s, 'carthage', D.caRazeRegard), leadOp(s, D.caRazeLead), fx.dignitas(s, D.caRazeDig)) },
      { label: 'Speak for peace now, before the consul comes to take the war from him.', hint: (s) => joinHint(`${check(s, 'oratory', D.caPeaceDc)}: ${leadHint(s, D.caPeaceLead)} and ${dig(D.caPeaceDig)}, or ${leadHint(s, D.caPeaceFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.caPeaceDc)) return fx.join(`You say what he is thinking, and say it well, and the council comes round to peace.${gisgo(s)}`, leadOp(s, D.caPeaceLead), fx.dignitas(s, D.caPeaceDig));
          return fx.join(`You say it badly, but it is what he wanted said, and the council comes round to peace in the end.${gisgo(s)}`, leadOp(s, D.caPeaceFailLead));
        } },
      { label: 'Help him write the terms for the envoys.', hint: (s) => joinHint(regardHint(s, 'carthage', D.caTermsRegard), str(D.caTermsStress)),
        effect: (s) => fx.join(`You sit up with his secretaries over the terms. Carthage keeps her own laws and her land in Africa; she gives up the deserters and the prisoners, all her warships but ten, and all her elephants; she makes no war outside Africa, and none in it without Rome's leave; she gives back to Masinissa all that was his; she pays ten thousand talents in fifty years, and gives a hundred hostages of ${LP(s)} choosing. The envoys read them twice and do not argue.${gisgo(s)}`, regard(s, 'carthage', D.caTermsRegard), fx.stress(s, D.caTermsStress)) },
    ],
  },

  // 134 BC. Appian, Iberica 84 (four thousand volunteers; the troop of five hundred friends and clients), 85 (the traders,
  // prostitutes and soothsayers driven out; carts and spare mules sold; a spit, a bronze pot and a cup; beds forbidden,
  // he sleeps on straw; "mules need others to rub them, having no hands"), 86 (ditches dug and filled in, walls built and
  // pulled down); Livy, Periochae 57 (two thousand prostitutes); Velleius 2.9.4 (Lucilius served under him at Numantia as
  // a knight)
  comes_disciplina: {
    id: 'comes_disciplina', image: '🏕', title: () => 'A General Who Means It', valid: still('comes_disciplina'),
    text: (s) => `${L(s)} has come to the camp before Numantia and found an army that has forgotten how to be one: two thousand prostitutes, crowds of traders and fortune-tellers, soldiers riding on carts, sleeping in beds and rubbed down by bath slaves. He has driven out the women and the traders, sold the carts and the spare mules, and allowed each man a spit, a bronze pot and one cup. Beds are forbidden; he sleeps on straw himself. When he saw a soldier being rubbed down by a slave, he said that mules need others to rub them, having no hands. Every day the army marches, digs ditches and builds walls, then fills them in and pulls them down.\n\nYou ride in his troop of friends, five hundred strong; Gaius Lucilius, the rich knight from Suessa who writes verses, rides in it too. The troop's carts and baggage are to be sold with everyone else's.`,
    options: [
      { label: 'Sell your own cart and mules first, where everyone can see.', hint: (s) => joinHint(leadHint(s, D.diSellLead), `+${den(D.diSellMoney)}`, str(D.diSellStress)),
        effect: (s) => fx.join(`You sell the lot to a trader on his way out of the camp, and carry your own pack the next morning. ${L(s)} notices, and says nothing, which from him is praise`, leadOp(s, D.diSellLead), fx.money(s, D.diSellMoney), fx.stress(s, D.diSellStress)) },
      { label: 'Keep your bed and your bath slave, and pay the camp prefect to look away.', hint: (s) => joinHint(`−${den(D.diKeepCost)}`, `${check(s, 'intrigue', D.diKeepDc)}: ${str(D.diKeepStress)}, or ${leadHint(s, D.diKeepFailLead)} and ${dig(D.diKeepFailDig)}`), blocked: costs(D.diKeepCost),
        effect: (s) => {
          const paid = fx.money(s, -D.diKeepCost);
          if (passes(s, 'intrigue', D.diKeepDc)) return fx.join('The prefect takes your money, and nobody looks in your tent. You sleep soft all summer, and feel a little ashamed of it', paid, fx.stress(s, D.diKeepStress));
          return fx.join(`${L(s)} looks in your tent himself one evening, sees the bed and the slave with the oil flask, and asks you, in front of your friends, whether you are a mule`, paid, leadOp(s, D.diKeepFailLead), fx.dignitas(s, D.diKeepFailDig));
        } },
      { label: 'Dig with the soldiers every day.', hint: () => joinHint(hp(D.diDigHealth), dig(D.diDigDig)),
        effect: (s) => fx.join('Your hands blister and then harden. By midsummer the soldiers have stopped laughing at the young gentleman with the spade, and started to call you by your name', fx.health(s, D.diDigHealth), fx.dignitas(s, D.diDigDig)) },
    ],
  },

  // 134 BC. Appian, Iberica 90–92 (the wall of forty-eight stades, its towers, the boom across the Durius); Plutarch,
  // Marius 3.2–3 (Marius noticed for courage and for taking to the new discipline; at dinner, asked where Rome would find
  // such another general, Scipio taps him on the shoulder: "Perhaps this man")
  comes_marius: {
    id: 'comes_marius', image: '🍽', title: () => 'Perhaps This Man', valid: still('comes_marius'),
    text: (s) => `The wall is round Numantia now, six miles of it, with towers along it and a boom across the river, and the city is shut in to starve. In the evenings ${L(s)} dines with his friends and his officers. Tonight the talk at table turns to generals, and someone asks, to flatter him or because he really wants to know, where the Roman people will find such another general and champion when ${L(s)} is gone.\n\n${L(s)} says nothing for a moment. Then he taps on the shoulder the man lying next to him, a young soldier from Arpinum named Gaius Marius, whom the army has noticed for his courage and for taking to the new rules of the camp better than anyone, and says: "Perhaps this man."`,
    options: [
      { label: 'Raise your cup to the young man from Arpinum.', hint: () => dig(D.maDrinkDig),
        effect: (s) => fx.join('The table drinks with you, some of them gladly. Marius looks at you as if he were writing your name down somewhere, and perhaps he is', fx.dignitas(s, D.maDrinkDig)) },
      { label: 'Laugh: a farmer\'s son from Arpinum, to follow Scipio?', hint: (s) => joinHint(leadHint(s, D.maLaughLead), dig(D.maLaughDig)),
        effect: (s) => fx.join(`The young nobles at the table laugh with you. ${L(s)} does not, and Marius does not either; he goes on eating`, leadOp(s, D.maLaughLead), fx.dignitas(s, D.maLaughDig)) },
      { label: 'Ask Scipio afterwards what he sees in him.', hint: (s) => joinHint(leadHint(s, D.maAskLead), plus('martial')),
        effect: (s) => fx.join(`A man who obeys a hard order cheerfully, ${L(s)} says, will one day give hard orders and be obeyed; and that one would rather die than be second. He talks to you for an hour about war`, leadOp(s, D.maAskLead), fx.improve(s, 'martial', 1)) },
    ],
  },

  // 133 BC. Appian, Iberica 94 (Rhetogenes over the wall with five friends; the hands of four hundred young men of Lutia),
  // 95–98 (the famine, the suicides, the surrender; fifty kept for the triumph, the rest sold, the city razed without
  // waiting for the Senate); Plutarch, Tiberius Gracchus 21.4 (the news of Gracchus' death, and the line of Homer). The
  // game takes the city by October of 133 at the latest, so the scene waits for October.
  comes_numantia: {
    id: 'comes_numantia', image: '🔥', title: () => 'The End of Numantia', valid: still('comes_numantia'),
    text: (s) => `Numantia has surrendered. Behind ${LP(s)} wall the Numantines ate their leather, then their dead, and at the last each other. During the siege a man named Rhetogenes got over the wall with five friends to beg help from the other towns; at Lutia the young men wanted to go, and ${L(s)} had the hands of four hundred of them cut off. When at last the Numantines sent to ask for terms, he would hear of nothing but surrender, and many of them killed themselves rather than come out. Those who came out on the appointed day were barely men any longer: filthy, their hair and nails long, their eyes wild.\n\n${L(s)} has picked out fifty of them to walk in his triumph. The rest are to be sold, and the city razed to the ground, without waiting for the Senate to decide.${tiberiusDead(s) ? `\n\nNews has come from Rome: Tiberius Gracchus, tribune of the plebs and ${LP(s)} own brother-in-law, has been clubbed to death on the Capitol with three hundred of his followers. ${L(s)} hears it out and answers with a line of Homer: "So perish whoever else does such things."` : ''}`,
    options: [
      { label: 'Ask him to let the women and children go free.', hint: (s) => joinHint(regardHint(s, 'iberians', D.nuFreeRegard), leadHint(s, D.nuFreeLead)),
        effect: (s) => fx.join('He hears you out and says no: Numantia has cost Rome ten years and two armies, and its people will be sold like any others. The Spaniards hear who asked', regard(s, 'iberians', D.nuFreeRegard), leadOp(s, D.nuFreeLead)) },
      { label: 'Help him choose the fifty for the triumph.', hint: (s) => joinHint(dig(D.nuFiftyDig), leadHint(s, D.nuFiftyLead), str(D.nuFiftyStress)),
        effect: (s) => fx.join('You walk the lines of prisoners with his officers, picking the tallest and the proudest, the ones the people of Rome will want to see. Some of them look at you; most do not look at anything', fx.dignitas(s, D.nuFiftyDig), leadOp(s, D.nuFiftyLead), fx.stress(s, D.nuFiftyStress)) },
      { label: 'Buy a Numantine family from the dealers and set them free.', hint: (s) => joinHint(`−${den(D.nuBuyCost)}`, regardHint(s, 'iberians', D.nuBuyRegard), dig(D.nuBuyDig)), blocked: costs(D.nuBuyCost),
        effect: (s) => fx.join('A dealer sells you a man, his wife and two children for more than they are worth. You set them free on the road to the Durius, and they walk away without a word, as if they did not believe it', fx.money(s, -D.nuBuyCost), regard(s, 'iberians', D.nuBuyRegard), fx.dignitas(s, D.nuBuyDig)) },
    ],
  },

  // 66 BC. Plutarch, Pompey 31 (a village of Galatia; the lictors' withered laurels and Lucullus' fresh ones; compliments
  // that turned to insults: a lazy bird of prey on others' kills, stage kings); Lucullus 34 (Publius Clodius turns the
  // soldiers against him), 36.1–4; Strabo 12.5.2 (Danala)
  comes_lucullus: {
    id: 'comes_lucullus', image: '🌿', title: () => 'The Withered Laurels', valid: still('comes_lucullus'),
    text: (s) => `In a village of Galatia ${L(s)} has met Lucullus, whose command he has come to take. Both men's lictors carried their rods wreathed in laurel for their victories; but ${LP(s)} laurels had withered on the long march through dry country, and Lucullus' lictors, in courtesy, gave his some of their own fresh ones. ${LP(s)} friends are saying it is an omen: he has come to carry off the laurels Lucullus won.\n\nThe two generals began with compliments. Now, in the tent, their voices are rising. Lucullus says that ${L(s)} is a carrion bird who comes down on wars that others have killed; ${L(s)} answers that Lucullus fought kings of the stage, painted and gilded.`,
    options: [
      { label: 'Tell the omen of the laurels to everyone who will listen.', hint: (s) => joinHint(leadHint(s, D.luOmenLead), dig(D.luOmenDig)),
        effect: (s) => fx.join(`By evening the whole camp is telling it, and ${L(s)} hears it from three men before he hears it from you`, leadOp(s, D.luOmenLead), fx.dignitas(s, D.luOmenDig)) },
      { label: 'Try to turn the talk before it ends in insults.', hint: (s) => joinHint(`${check(s, 'oratory', D.luCalmDc)}: ${leadHint(s, D.luCalmLead)} and ${dig(D.luCalmDig)}, or ${leadHint(s, D.luCalmFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.luCalmDc)) return fx.join(`You ask Lucullus about Tigranocerta, and for a while he forgets to be angry. The two of them part coldly but not as enemies, and ${L(s)} is grateful to be spared a scene`, leadOp(s, D.luCalmLead), fx.dignitas(s, D.luCalmDig));
          return fx.join(`Nobody hears you. They part as enemies, and ${L(s)} gives orders that no one is to obey Lucullus any longer`, leadOp(s, D.luCalmFailLead));
        } },
      { label: 'Go and talk to Lucullus\' soldiers.', hint: () => joinHint(plus('intrigue'), str(D.luArmyStress)),
        effect: (s) => fx.join('They hate him. He kept them from plunder and in the field winter after winter, and two winters ago his own wife\'s brother, Publius Clodius, told them so until they mutinied. They will cheer the new general, they say, for a month, and then see', fx.improve(s, 'intrigue', 1), fx.stress(s, D.luArmyStress)) },
    ],
  },

  // 66 BC. Plutarch, Pompey 33 (Tigranes made to dismount by the lictors, walks into the camp, lays his tiara at Pompey's
  // feet; Pompey raises him and gives back his kingdom; six thousand talents, and fifty drachmas a soldier, a thousand a
  // centurion, ten thousand a tribune; the son, angry, put in chains for the triumph); Dio 36.52; Velleius 2.37.3–4. The
  // game wins the Lycus by October of 66 at the latest, so the scene waits for October.
  comes_tiara: {
    id: 'comes_tiara', image: '👑', title: () => 'The Tiara at His Feet', valid: still('comes_tiara'),
    text: (s) => { const k = rulerNow(s, 'armenia'); return `The war is over. ${k ? `${k}, King of Kings,` : 'The King of Armenia,'} who held half of Asia, has come down to ${LP(s)} camp before Artaxata to give himself up. ${LP(s)} lictors would not let him ride into the camp, so he got down from his horse at the gate and walked in. Now, before the whole army, he takes off his tiara and makes to lay it at ${LP(s)} feet, and to throw himself down after it. His son and namesake, who went over to the Romans this summer, watches from among ${LP(s)} officers.`; },
    options: [
      { label: 'Step forward to help the old king to his feet.', hint: (s) => joinHint(regardHint(s, 'armenia', D.tiLiftRegard), leadHint(s, D.tiLiftLead)),
        effect: (s) => {
          meetRuler(s, 'armenia', 'laid his tiara at Pompey\'s feet before Artaxata in 66 BC; you helped him up');
          return fx.join(`${L(s)} is quicker. He takes the king by the right hand, puts the tiara back on his head and seats him at his side, and you hold the old man's arm as he rises. He keeps Armenia; the lands he conquered go to Rome, and he pays six thousand talents. He will remember who held his arm`, regard(s, 'armenia', D.tiLiftRegard), leadOp(s, D.tiLiftLead));
        } },
      { label: 'Keep an eye on the son.', hint: (s) => joinHint(leadHint(s, D.tiSonLead), regardHint(s, 'armenia', D.tiSonRegard)),
        effect: (s) => fx.join(`The young Tigranes is furious that his father keeps the kingdom. You hear him say so to his friends, and tell ${L(s)}, who has him watched; before the winter he is in chains, kept to walk in the triumph`, leadOp(s, D.tiSonLead), regard(s, 'armenia', D.tiSonRegard)) },
      { label: 'Take your share of the king\'s gift.', hint: () => joinHint(`+${den(D.tiShareMoney)}`, dig(D.tiShareDig)),
        effect: (s) => fx.join(`The king pays six thousand talents into the war chest, and gives fifty drachmas to every soldier, a thousand to every centurion and ten thousand to every tribune. ${LP(s)} friends are not forgotten either, and some of them are seen counting`, fx.money(s, D.tiShareMoney), fx.dignitas(s, D.tiShareDig)) },
    ],
  },

  // 65 BC. Plutarch, Pompey 34–36.1 (the Iberians beaten; the Albanians at the Abas, sixty thousand foot and twelve thousand
  // horse, badly armed and mostly in skins; Amazon shields and boots among the spoils but no woman among the dead; turned
  // back three days short of the Caspian by the snakes); Dio 37.3–5
  comes_caucasus: {
    id: 'comes_caucasus', image: '🐍', title: () => 'Three Days from the Caspian', valid: still('comes_caucasus'),
    text: (s) => `${L(s)} has followed Mithridates into the Caucasus. The Iberians of the mountains fought and were broken. Then the Albanians came against him at the river Abas with sixty thousand foot and twelve thousand horse, badly armed and mostly dressed in the skins of beasts, and they were broken too. Among the spoils the soldiers found shields and boots of the kind the Amazons are said to wear, though no woman was found among the dead. Now the army is marching east toward the Caspian Sea, and the guides talk of nothing but snakes.`,
    options: [
      { label: 'Buy one of the Amazon shields from a soldier.', hint: () => joinHint(`−${den(D.cuShieldCost)}`, plus('learning')), blocked: costs(D.cuShieldCost),
        effect: (s) => fx.join('It is small and crescent-shaped, light enough for a woman\'s arm, and the soldier who sells it swears he saw its owner ride away. You will hang it in your atrium and tell the story for the rest of your life', fx.money(s, -D.cuShieldCost), fx.improve(s, 'learning', 1)) },
      { label: 'Ride ahead with the scouts toward the Caspian.', hint: (s) => joinHint(`${check(s, 'martial', D.cuRideDc)}: ${dig(D.cuRideDig)}, or ${hp(D.cuRideFailHealth)}`),
        effect: (s) => {
          if (passes(s, 'martial', D.cuRideDc)) return fx.join(`You ride three days into country full of deadly snakes and bring back word that the sea is three days further. ${L(s)} hears you, and turns the army back`, fx.dignitas(s, D.cuRideDig));
          return fx.join(`On the second day a snake strikes your horse and then you. The scouts bring you back across a saddle, and ${L(s)} turns the army back three days short of the sea`, fx.health(s, D.cuRideFailHealth));
        } },
      // the Albanians' own court since Round 508 (data/powersEast.ts albania): their king in 65 BC is Oroeses
      { label: 'Sit with the Albanian envoys when they come to ask for peace.', hint: (s) => joinHint(regardHint(s, 'albania', D.cuTreatRegard), leadHint(s, D.cuTreatLead)),
        effect: (s) => {
          meetRuler(s, 'albania', 'made peace with Pompey after the battle by the Abas in 65 BC; you sat with his envoys');
          return fx.join(`The envoys bring gifts and hostages, and you help them say what their king will give and what he will not. ${L(s)} grants them peace`, regard(s, 'albania', D.cuTreatRegard), leadOp(s, D.cuTreatLead));
        } },
    ],
  },

  // 63 BC. Plutarch, Pompey 41.3–42.1 (on the march to Petra, messengers with laurelled spears; the soldiers make him read
  // the letters at once from a heap of pack-saddles, the camp being unfinished; Mithridates dead after his son Pharnaces
  // rose against him); Appian, Mithridatic Wars 111 (poison would not kill him, and a Gallic officer ran him through);
  // Josephus, Antiquities 14.80 (Scaurus against Aretas and Petra). Josephus, Antiquities 14.53 has the news reach
  // Pompey near Jericho.
  comes_petra: {
    id: 'comes_petra', image: '📨', title: () => 'Laurel on the Spears', valid: still('comes_petra'),
    text: (s) => { const k = rulerNow(s, 'nabataeans'); return `${L(s)} is marching on Petra, to bring ${k ? `${k}, King of the Nabataeans,` : 'the King of the Nabataeans'} to heel. This morning, while he was out riding near the half-built camp, messengers came up from Pontus with laurel on the points of their spears, the sign of good news. The soldiers crowded round, begging him to read the letters at once, and since there is no tribunal yet in the unfinished camp they have piled up the pack-saddles into a heap for him to stand on.\n\nThe letters say that Mithridates is dead. His son Pharnaces rose against him, and the old king, who had made himself proof against poison, had to ask an officer of his guard to run him through.`; },
    options: [
      { label: 'Help heap up the saddles, and hold his horse.', hint: (s) => joinHint(leadHint(s, D.peSaddleLead), dig(D.peSaddleDig)),
        effect: (s) => fx.join(`You are at his stirrup when he climbs the saddles, and the whole army sees it. When he reads out the news they cheer until they are hoarse, and the camp spends the night sacrificing and feasting`, leadOp(s, D.peSaddleLead), fx.dignitas(s, D.peSaddleDig)) },
      { label: 'Urge him to go on to Petra all the same.', hint: (s) => joinHint(`${check(s, 'oratory', D.pePetraDc)}: ${leadHint(s, D.pePetraLead)} and ${regardHint(s, 'nabataeans', D.pePetraRegard)}, or ${leadHint(s, D.pePetraFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.pePetraDc)) return fx.join(`${L(s)} turns north for Pontus, but he hears you: Aemilius Scaurus is to take the war to Petra in his place. The Nabataeans hear who urged it`, leadOp(s, D.pePetraLead), regard(s, 'nabataeans', D.pePetraRegard));
          return fx.join(`${L(s)} laughs at you. Mithridates is dead, Petra can wait, and he has a kingdom to settle in Pontus`, leadOp(s, D.pePetraFailLead));
        } },
      { label: 'Offer to go to the king of the Nabataeans as an envoy.', hint: (s) => joinHint(regardHint(s, 'nabataeans', D.peAretasRegard), str(D.peAretasStress)),
        effect: (s) => {
          meetRuler(s, 'nabataeans', 'received you as Pompey\'s envoy in 63 BC, the spring Mithridates died');
          return fx.join('You ride south for a week with a small escort through the desert to the rock city, and the king receives you in a hall cut out of the red cliff. He listens politely, gives you incense and a gold cup, and promises nothing', regard(s, 'nabataeans', D.peAretasRegard), fx.stress(s, D.peAretasStress));
        } },
    ],
  },

  // 62 BC. Plutarch, Pompey 42.2–3 (at Amisus Pharnaces' gifts and the royal bodies; Mithridates' face unknowable, as the
  // embalmers had not taken out the brain, but known by his scars; Pompey will not look, and sends the body to Sinope; the
  // sword-belt worth four hundred talents stolen by Publius and sold to Ariarathes; the tiara given by Gaius, the king's
  // foster brother, to Faustus, Sulla's son); Dio 37.14.1
  comes_amisus: {
    id: 'comes_amisus', image: '⚰', title: () => 'The Body of Mithridates', valid: still('comes_amisus'),
    text: (s) => `At Amisus gifts have come in from Pharnaces, the new king, and with them the bodies of many of the royal family, and the body of Mithridates himself, sent to show that he is really dead. The face cannot be known, for the embalmers did not take out the brain, but those who want to look know him by his scars. ${L(s)} will not look at it at all. He has the dead king's armour brought out instead, and marvels at its size and splendour.\n\nYou have heard something he has not: the sword-belt, worth four hundred talents, has been stolen by a man named Publius and sold to the king of Cappadocia, and the dead king's foster brother has given his tiara secretly to Faustus, Sulla's son, who asked for it.`,
    options: [
      { label: 'Go and look at the body.', hint: () => joinHint(str(D.amLookStress), plus('learning')),
        effect: (s) => fx.join('It lies in a room by itself, under a cloth. You lift the cloth. The old scars are there, on the face and the thigh, and you put the cloth back', fx.stress(s, D.amLookStress), fx.improve(s, 'learning', 1)) },
      { label: 'Offer to take the body to Sinope, to lie with his fathers.', hint: (s) => joinHint(regardHint(s, 'bosporus', D.amSinopeRegard), leadHint(s, D.amSinopeLead)),
        effect: (s) => {
          meetRuler(s, 'bosporus', 'sent his father Mithridates\' body to Pompey at Amisus in 62 BC; you took it to Sinope');
          return fx.join(`${L(s)} is glad to have it out of his sight. You take the body by sea to Sinope, and see it buried with the kings of Pontus at ${LP(s)} cost`, regard(s, 'bosporus', D.amSinopeRegard), leadOp(s, D.amSinopeLead));
        } },
      { label: 'Tell him about the sword-belt and the tiara.', hint: (s) => joinHint(`${check(s, 'intrigue', D.amTellDc)}: ${leadHint(s, D.amTellLead)}, or ${leadHint(s, D.amTellFailLead)}`),
        effect: (s) => {
          if (passes(s, 'intrigue', D.amTellDc)) return fx.join(`You tell him quietly, with names. He says nothing about Faustus, who is Sulla's son; but he remembers who told him`, leadOp(s, D.amTellLead));
          return fx.join(`${L(s)} does not want to hear it, today of all days, and says so`, leadOp(s, D.amTellFailLead));
        } },
    ],
  },

  // 62 BC. Plutarch, Pompey 42.4 (Mytilene made free for Theophanes' sake; the poets' contest whose only subject was his
  // deeds; the theatre drawn, to build one like it in Rome but larger); Strabo 13.2.3 (Theophanes)
  comes_mytilene: {
    id: 'comes_mytilene', image: '🎭', title: () => 'The Poets of Mytilene', valid: still('comes_mytilene'),
    text: (s) => `${L(s)} has come to Mytilene on his way home, and given the city its freedom for the sake of his friend Theophanes, the Mytilenean who is writing the history of his wars. In the theatre the city holds its old contest of poets, and this year there is only one subject: ${LP(s)} own deeds. He is delighted with the theatre too, and is having its plan drawn, to build one like it in Rome, only larger and finer.`,
    options: [
      { label: 'Enter the contest with verses of your own.', hint: (s) => joinHint(`${check(s, 'learning', D.myVerseDc)}: ${dig(D.myVerseDig)} and ${leadHint(s, D.myVerseLead)}, or ${dig(D.myVerseFailDig)} and ${str(D.myVerseFailStress)}`),
        effect: (s) => {
          if (passes(s, 'learning', D.myVerseDc)) return fx.join(`Your Greek holds, and your lines on the tiara laid at his feet get a cheer from the benches. ${L(s)} asks for a copy`, fx.dignitas(s, D.myVerseDig), leadOp(s, D.myVerseLead));
          return fx.join('Your Greek does not hold. A Mytilenean boy corrects your metre from the third row, and the theatre laughs', fx.dignitas(s, D.myVerseFailDig), fx.stress(s, D.myVerseFailStress));
        } },
      { label: 'Help his architects take the plan of the theatre.', hint: (s) => joinHint(leadHint(s, D.myPlanLead), plus('stewardship')),
        effect: (s) => fx.join(`You spend three days with the architects, pacing out the benches and the stage. ${L(s)} looks at the drawings for a long time and says he will build it in stone, which no one in Rome has ever dared`, leadOp(s, D.myPlanLead), fx.improve(s, 'stewardship', 1)) },
      { label: 'Spend the evening talking history with Theophanes.', hint: () => joinHint(str(D.myTalkStress), plus('learning'), dig(D.myTalkDig)),
        effect: (s) => fx.join('He reads you what he has written of Armenia and the Caucasus, and asks you what you saw. Before you leave he promises to put your name in his history', fx.stress(s, D.myTalkStress), fx.improve(s, 'learning', 1), fx.dignitas(s, D.myTalkDig)) },
    ],
  },

  // 48 BC. Plutarch, Caesar 48.4–49.3 (the debt of Ptolemy's father; Pothinus and Achillas; Cleopatra brought by
  // Apollodorus the Sicilian in a small boat at dusk, carried in in a bedding sack tied with a strap; Caesar reconciles her
  // with her brother); Caesar, Civil War 3.103–108 (the queen driven out by her brother's guardians, in arms in the east)
  comes_stragulum: {
    id: 'comes_stragulum', image: '🧺', title: () => 'A Bundle of Bedding', valid: still('comes_stragulum'),
    text: (s) => `${L(s)} holds the palace at Alexandria with a few thousand men, and the city is turning against him. The boy king Ptolemy is in his hands, but the king's guardian, the eunuch Pothinus, plots with the general Achillas; and the king's sister Cleopatra, whom they drove out, waits with an army in the east and cannot come through the city to plead her case. Tonight, at dusk, a Sicilian named Apollodorus comes to the palace door with a bundle of bedding over his shoulder, tied with a strap, and asks to carry it in to ${L(s)}. You are on watch at the door.`,
    options: [
      { label: 'Wave him through.', hint: (s) => joinHint(regardHint(s, 'ptolemies', D.sgPassRegard), leadHint(s, D.sgPassLead)),
        effect: (s) => {
          meetRuler(s, 'ptolemies', 'was carried into the palace at Alexandria in a bundle of bedding in 48 BC, past your watch');
          return fx.join(`The bundle is unrolled in ${LP(s)} room, and out of it climbs Cleopatra. By morning he has decided that she and her brother shall rule Egypt together, and Pothinus is beside himself`, regard(s, 'ptolemies', D.sgPassRegard), leadOp(s, D.sgPassLead));
        } },
      { label: 'Make him open it first.', hint: (s) => joinHint(regardHint(s, 'ptolemies', D.sgOpenRegard), dig(D.sgOpenDig)),
        effect: (s) => fx.join('Apollodorus sighs and loosens the strap, and a young woman sits up in the bedding and looks at you as a queen looks at a doorkeeper. You let her through. She will not forget it, and neither will the guards', regard(s, 'ptolemies', D.sgOpenRegard), fx.dignitas(s, D.sgOpenDig)) },
      { label: 'Go ahead of him and tell Caesar what is coming.', hint: (s) => leadHint(s, D.sgWarnLead),
        effect: (s) => fx.join(`${L(s)} laughs, and tells you to show the man in`, leadOp(s, D.sgWarnLead)) },
    ],
  },

  // 47 BC. Caesar, Civil War 3.111–112 (the Egyptian fleet burned, Pharos taken); Bellum Alexandrinum 17–21 (the fight on
  // the mole; Caesar's overloaded boat sinks and he swims; about four hundred legionaries lost, and more sailors);
  // Suetonius, Julius 64 (two hundred paces to the nearest ship, his papers held up in his left hand and his general's
  // cloak dragged in his teeth); Plutarch, Caesar 49.4
  comes_pharos: {
    id: 'comes_pharos', image: '🌊', title: () => 'The Mole at Pharos', valid: still('comes_pharos'),
    text: (s) => `The war in Alexandria goes on through the winter. ${L(s)} has burned the Egyptian fleet in the harbour, taken the island of Pharos, and today he is fighting for the long mole that joins it to the city. In the afternoon the Egyptians come at the men on the mole from the city and from boats on both sides at once, and the line breaks. Men are jumping into the water, the boats at the end of the mole are crowded and sinking, and ${L(s)} himself has just leapt from one of them into the sea.`,
    options: [
      { label: 'Jump in after him and swim at his side.', hint: (s) => joinHint(`${check(s, 'martial', D.phSwimDc)}: ${leadHint(s, D.phSwimLead)} and ${dig(D.phSwimDig)}, or ${hp(D.phSwimFailHealth)}`),
        effect: (s) => {
          if (passes(s, 'martial', D.phSwimDc)) return fx.join(`You swim beside him two hundred paces to the nearest ship, under a rain of missiles. He holds his papers above the water in his left hand the whole way, and drags his general's cloak behind him in his teeth so that the enemy shall not have it. On the deck he looks at you and laughs`, leadOp(s, D.phSwimLead), fx.dignitas(s, D.phSwimDig));
          return fx.join('A wave of men goes over you as you jump. You come up half drowned, and a sailor hauls you out by the hair long after the ship has picked him up', fx.health(s, D.phSwimFailHealth));
        } },
      { label: 'Hold the end of the mole with the soldiers who are left.', hint: (s) => joinHint(`${check(s, 'martial', D.phHoldDc)}: ${dig(D.phHoldDig)} and ${leadHint(s, D.phHoldLead)}, or ${hp(D.phHoldFailHealth)}`),
        effect: (s) => {
          if (passes(s, 'martial', D.phHoldDc)) return fx.join('You hold a knot of legionaries together at the end of the mole long enough for the last boats to get off, and swim for it at the end. Four hundred legionaries are lost today, and more sailors; it would have been more', fx.dignitas(s, D.phHoldDig), leadOp(s, D.phHoldLead));
          return fx.join('The Egyptians come over the barricade and you go into the sea with a cut across the ribs. Four hundred legionaries are lost today, and more sailors', fx.health(s, D.phHoldFailHealth));
        } },
      { label: 'Get into a boat while there is still room.', hint: () => joinHint(str(D.phBoatStress), dig(D.phBoatDig)),
        effect: (s) => fx.join('You find a place in a boat that does not sink, and are back in the palace before dark. Men notice who came back dry', fx.stress(s, D.phBoatStress), fx.dignitas(s, D.phBoatDig)) },
    ],
  },

  // 47 BC. Bellum Alexandrinum 31–33 (the king drowned in the Nile; Egypt to Cleopatra and her younger brother); Suetonius,
  // Julius 52.1 (up the Nile in her state barge nearly to Ethiopia, until the army would not follow); Appian, Civil Wars
  // 2.90 (four hundred ships)
  comes_thalamegos: {
    id: 'comes_thalamegos', image: '⛵', title: () => 'Up the Nile with the Queen', valid: still('comes_thalamegos'),
    text: (s) => `The war is over. The boy king drowned in the Nile when his army broke, and ${L(s)} has given Egypt to Cleopatra and her younger brother. Now, instead of going home to a Rome that has not seen him for more than a year, he is sailing up the Nile with the queen in her great state barge, a floating palace, with four hundred ships behind, to see the country. There is feasting every night. Far up the river the soldiers have begun to grumble: there is talk of going on to Ethiopia, and they will not.`,
    options: [
      { label: 'Speak for the soldiers: the army must go home.', hint: (s) => joinHint(`${check(s, 'oratory', D.thSoldiersDc)}: ${leadHint(s, D.thSoldiersLead)} and ${dig(D.thSoldiersDig)}, or ${leadHint(s, D.thSoldiersFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.thSoldiersDc)) return fx.join(`You choose your moment, at the end of a long dinner, and put it as a joke about the price of Ethiopian elephants. ${L(s)} laughs, and the fleet turns downstream the next morning`, leadOp(s, D.thSoldiersLead), fx.dignitas(s, D.thSoldiersDig));
          return fx.join(`You choose your moment badly, in front of the queen. The fleet turns back anyway, because the soldiers will go no further, but ${L(s)} remembers who spoke`, leadOp(s, D.thSoldiersFailLead));
        } },
      { label: 'Enjoy the queen\'s table.', hint: (s) => joinHint(regardHint(s, 'ptolemies', D.thTableRegard), str(D.thTableStress), dig(D.thTableDig)),
        effect: (s) => fx.join('You eat from gold, drink wine cooled with snow brought down from the mountains, and listen to the queen talk in six languages. Somebody in Rome is writing down the names of the men who are enjoying themselves', regard(s, 'ptolemies', D.thTableRegard), fx.stress(s, D.thTableStress), fx.dignitas(s, D.thTableDig)) },
      { label: 'Go ashore with the priests at the temples.', hint: () => joinHint(`−${den(D.thPriestsCost)} for an offering`, plus('learning')), blocked: costs(D.thPriestsCost),
        effect: (s) => fx.join('At Thebes the priests take you through halls of painted columns older than Rome, and read you the names of kings no Greek ever heard of. You leave an offering', fx.money(s, -D.thPriestsCost), fx.improve(s, 'learning', 1)) },
    ],
  },

  // 47 BC. Bellum Alexandrinum 65–77 (the march from Syria; Pharnaces attacks uphill while the legions are entrenching,
  // with scythed chariots; Zela, where Mithridates had beaten Triarius); Suetonius, Julius 35.2 (within four hours of
  // seeing him), 37.2 ("I came, I saw, I conquered"); Plutarch, Caesar 50.2–3; Appian, Civil Wars 2.91
  comes_zela: {
    id: 'comes_zela', image: '⚔', title: () => 'The Hill at Zela', valid: still('comes_zela'),
    text: (s) => { const k = rulerNow(s, 'bosporus')?.replace(/ [IVX]+$/, '').replace('Asander', 'Pharnaces'); return `${L(s)} has come up from Syria into Pontus by forced marches, for ${k ?? 'the king of the Bosporus'}, the son of Mithridates, has taken back his father's kingdom while Rome fought itself, and beaten a Roman army. Now the two armies face each other at Zela, where Mithridates once beat a Roman army too. While the legions are digging their camp on the hill, the king attacks uphill, against all sense, with scythed chariots in front.`; },
    options: [
      { label: 'Go into the line where the chariots are coming.', hint: (s) => joinHint(`${check(s, 'martial', D.zeLineDc)}: ${dig(D.zeLineDig)} and ${leadHint(s, D.zeLineLead)}, or ${hp(D.zeLineFailHealth)}`),
        effect: (s) => {
          if (passes(s, 'martial', D.zeLineDc)) return fx.join(`The chariots break on the javelins, and the king's line breaks behind them. In four hours from the moment ${L(s)} first saw the enemy it is over, and you were in the front of it`, fx.dignitas(s, D.zeLineDig), leadOp(s, D.zeLineLead));
          return fx.join('A scythed wheel goes past you close enough to take the skin off your leg. The battle is won in four hours without you', fx.health(s, D.zeLineFailHealth));
        } },
      { label: 'Stay at his side, and take down his letter to Rome afterwards.', hint: (s) => leadHint(s, D.zeLetterLead),
        effect: (s) => fx.join(`That evening he dictates a letter to a friend in Rome, and it is three words long: "I came, I saw, I conquered." You write it down and seal it`, leadOp(s, D.zeLetterLead)) },
      { label: 'Ride after the king when his army breaks.', hint: (s) => joinHint(regardHint(s, 'bosporus', D.zeChaseRegard), hp(D.zeChaseHealth), dig(D.zeChaseDig)),
        effect: (s) => fx.join('You ride after the royal horse for half a day and lose them in the hills; the king gets away to Sinope with a handful of horsemen. You come back bruised, with a captured standard across your saddle', regard(s, 'bosporus', D.zeChaseRegard), fx.health(s, D.zeChaseHealth), fx.dignitas(s, D.zeChaseDig)) },
    ],
  },

  // AD 70. Tacitus, Histories 4.81 (the months at Alexandria waiting for the summer winds; a blind man and a man with a
  // crippled hand sent by Serapis; Vespasian laughs, then asks the doctors, then does it before the crowd; eyewitnesses
  // still told it); Suetonius, Vespasian 7.2–3
  comes_serapis: {
    id: 'comes_serapis', image: '👁', title: () => 'The God Sent Them', valid: still('comes_serapis'),
    text: (s) => `${L(s)} is waiting at Alexandria for the summer winds and a calm sea. This morning two men of the common people threw themselves at his feet as he passed. One, known in the city to be blind, begs him to wet his eyes with spittle; the other, whose hand is crippled, begs him to tread on it. The god Serapis, they say, told them in their sleep that Caesar would heal them. ${L(s)} laughed at first and refused. Now they will not let go of his knees, his flatterers are urging him on, and he looks round at his friends.`,
    options: [
      { label: 'Urge him to try: the god has sent them.', hint: (s) => joinHint(leadHint(s, D.seDoLead), dig(D.seDoDig)),
        effect: (s) => fx.join(`He looks at you, shrugs, and with the whole crowd watching does as they ask. The hand moves again, and the blind man sees the day. Men who were there will go on telling it long after there is nothing to be gained by lying`, leadOp(s, D.seDoLead), fx.dignitas(s, D.seDoDig)) },
      { label: 'Ask the doctors first.', hint: (s) => joinHint(leadHint(s, D.seDoctorsLead), plus('learning')),
        effect: (s) => fx.join(`The doctors take their time: in the one the sight is not destroyed and might come back if what blocks it were taken away; in the other the joints have slipped and might be set right by pressure. If it works, the glory is Caesar's; if not, the laughter falls on the poor men. ${L(s)} smiles, and does it, and the hand moves and the blind man sees`, leadOp(s, D.seDoctorsLead), fx.improve(s, 'learning', 1)) },
      { label: 'Warn him quietly that Alexandria laughs at failures.', hint: (s) => joinHint(leadHint(s, D.seWarnLead), plus('intrigue')),
        effect: (s) => fx.join(`"Then let them laugh at me," he says, and does it. The hand moves, the blind man sees, and Alexandria does not laugh. He does not let you forget that you doubted`, leadOp(s, D.seWarnLead), fx.improve(s, 'intrigue', 1)) },
    ],
  },

  // AD 70. Tacitus, Histories 4.82 (alone in the temple of Serapis he sees behind him Basilides, a leading Egyptian whom
  // he knew to be lying sick far away; the priests, the city, then horsemen: Basilides was eighty miles off; he took the
  // name for the god's answer)
  comes_basilides: {
    id: 'comes_basilides', image: '🔮', title: () => 'The Man in the Temple', valid: still('comes_basilides'),
    text: (s) => `${L(s)} went into the temple of Serapis alone, to ask the god about the empire, and ordered everyone out. He came out shaken. Behind him in the temple, he says, he saw one of the leading men of Egypt, Basilides; and Basilides, as everyone knows, lies sick many days' journey from Alexandria. The priests swear that no one came in. ${L(s)} wants to know the truth of it.`,
    options: [
      { label: 'Ride out yourself to find where Basilides is.', hint: (s) => joinHint(leadHint(s, D.baRideLead), hp(D.baRideHealth), dig(D.baRideDig)),
        effect: (s) => fx.join('You ride hard for two days. Eighty miles from Alexandria you find Basilides in his bed, too sick to stand, and his household swears he has not left it. You ride back with the news', leadOp(s, D.baRideLead), fx.health(s, D.baRideHealth), fx.dignitas(s, D.baRideDig)) },
      { label: 'Tell him what the name means.', hint: (s) => leadHint(s, D.baNameLead),
        effect: (s) => fx.join(`Basilides: in Greek, the son of a king. You say it, and ${L(s)} is silent a long while. He asked the god about the empire, and the god answered with a name`, leadOp(s, D.baNameLead)) },
      { label: 'Ask the priests who could have come in after the doors were shut.', hint: (s) => joinHint(leadHint(s, D.baPriestsLead), plus('intrigue')),
        effect: (s) => fx.join(`The priests look at you with great patience. ${L(s)} sends horsemen out all the same, and they find Basilides eighty miles away, in his bed. He does not thank you for your doubts`, leadOp(s, D.baPriestsLead), fx.improve(s, 'intrigue', 1)) },
    ],
  },

  // AD 71. Josephus, Jewish War 7.105–106 (at Zeugma the envoys of Vologaeses bring a golden crown for the victory over
  // the Jews; Titus feasts them)
  comes_zeugma: {
    id: 'comes_zeugma', image: '🏆', title: () => 'A Crown from the King of Kings', valid: still('comes_zeugma'),
    text: (s) => { const k = rulerNow(s, 'parthia'); return `At Zeugma, where the road from Antioch crosses the Euphrates, envoys have come to ${L(s)} from ${k ? `${k}, King of Kings` : 'the Parthian king'}, bringing a crown of gold for his victory over the Jews. ${L(s)} has accepted it, and is giving the king's men a feast before they go home.`; },
    options: [
      { label: 'Sit with the envoys at the feast.', hint: (s) => joinHint(regardHint(s, 'parthia', D.zuFeastRegard), leadHint(s, D.zuFeastLead)),
        effect: (s) => {
          meetRuler(s, 'parthia', 'sent Titus a golden crown at Zeugma in AD 71; you sat with his envoys');
          return fx.join('They drink sparingly and watch everything. By the end of the night one of them has told you the names of his horses and you have told him nothing that matters', regard(s, 'parthia', D.zuFeastRegard), leadOp(s, D.zuFeastLead));
        } },
      { label: 'Answer for him in Greek when the crown is presented.', hint: (s) => joinHint(`${check(s, 'oratory', D.zuCrownDc)}: ${leadHint(s, D.zuCrownLead)} and ${dig(D.zuCrownDig)}, or ${leadHint(s, D.zuCrownFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.zuCrownDc)) return fx.join(`You thank the King of Kings in good Greek for his crown and his friendship, and say nothing about Armenia. ${L(s)} nods at you over the envoys' heads`, leadOp(s, D.zuCrownLead), fx.dignitas(s, D.zuCrownDig));
          return fx.join(`You stumble over the king's titles, and ${L(s)} finishes the speech himself`, leadOp(s, D.zuCrownFailLead));
        } },
      { label: 'Ask the envoys about the roads to the east.', hint: (s) => joinHint(regardHint(s, 'parthia', D.zuRoadsRegard), plus('learning')),
        effect: (s) => fx.join('They tell you about the royal road to Ctesiphon, the caravans to the far east, and what silk costs at each city along the way, and enjoy your surprise', regard(s, 'parthia', D.zuRoadsRegard), fx.improve(s, 'learning', 1)) },
    ],
  },

  // AD 71. Josephus, Jewish War 7.100–111 (the Antiochenes ask Titus to drive out the Jews, and he answers that their own
  // country is destroyed and no other place would take them; in the theatre they ask that the bronze tablets of the
  // Jews' rights be taken down, and he refuses)
  comes_antiochia: {
    id: 'comes_antiochia', image: '🏟', title: () => 'The Bronze Tablets', valid: still('comes_antiochia'),
    text: (s) => `When ${L(s)} came through Antioch in the winter, the city begged him to drive its Jews out, and he answered that their own country, where they would have to go, was destroyed, and no other place would take them. Now he is back, and in the theatre the whole people of Antioch asks a second thing, shouted from every bench: at least take down the bronze tablets on which the rights of the Jews of Antioch are written. The Jews of the city stand silent at the back.`,
    options: [
      { label: 'Speak for leaving the Jews\' rights as they stand.', hint: (s) => joinHint(dig(D.anJewsDig), leadHint(s, D.anJewsLead)),
        effect: (s) => fx.join(`It is what he means to do. The tablets stay where they are, the Jews of Antioch keep the rights they had, and the theatre goes home sullen`, fx.dignitas(s, D.anJewsDig), leadOp(s, D.anJewsLead)) },
      { label: 'Speak for the city: Antioch has suffered from them.', hint: (s) => joinHint(leadHint(s, D.anCityLead), dig(D.anCityDig)),
        effect: (s) => fx.join(`The benches cheer you. ${L(s)} hears you out and refuses all the same: the tablets stay, and the Jews keep their rights`, leadOp(s, D.anCityLead), fx.dignitas(s, D.anCityDig)) },
      { label: 'Go to the Jewish quarter and tell the elders what he decided.', hint: () => joinHint(str(D.anElderStress), dig(D.anElderDig)),
        effect: (s) => fx.join('The elders hear you in silence, thank you, and ask you to thank him. One of them asks whether it is true that the Temple is gone, and you tell him it is', fx.stress(s, D.anElderStress), fx.dignitas(s, D.anElderDig)) },
    ],
  },

  // AD 71. Suetonius, Titus 5.3 (the soldiers beg him to stay or take them; at the consecration of the Apis bull at Memphis
  // he wears a diadem, as the old religion requires, and the talk that he means to make himself king of the East grows;
  // he hurries to Italy on a merchant ship by Rhegium and Puteoli, and surprises his father: "I am here, father, I am
  // here")
  comes_apis: {
    id: 'comes_apis', image: '🐂', title: () => 'The Diadem at Memphis', valid: still('comes_apis'),
    text: (s) => `At Memphis the sacred bull Apis is being consecrated, and ${L(s)} is to attend the rites. The priests have dressed him in the diadem of the ancient kings of Egypt, as their old religion requires, and he is wearing it. The army's love for him is no secret: before Jerusalem the soldiers begged him to stay with them or take them all with him, and men are already whispering that he means to break with his father and make himself king of the East.`,
    options: [
      { label: 'Beg him to take the diadem off before the rites begin.', hint: (s) => joinHint(`${check(s, 'oratory', D.apBegDc)}: ${leadHint(s, D.apBegLead)} and ${dig(D.apBegDig)}, or ${leadHint(s, D.apBegFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.apBegDc)) return fx.join(`He sees the danger as soon as you say it, but the priests will not consecrate the bull without it. He wears it for the rites and takes it off at the temple door, in front of everyone`, leadOp(s, D.apBegLead), fx.dignitas(s, D.apBegDig));
          return fx.join(`He tells you sharply that he knows what he is doing, and wears it. By the time the news reaches Rome it has grown in the telling`, leadOp(s, D.apBegFailLead));
        } },
      { label: 'Urge him to sail for Italy at once, on the first ship.', hint: (s) => joinHint(leadHint(s, D.apSailLead), str(D.apSailStress), hp(D.apSailHealth)),
        effect: (s) => fx.join(`He takes the advice. You sail with him on a merchant ship by Rhegium and Puteoli, a hard crossing, and go straight on to Rome, where he walks in on his father unannounced: "I am here, father, I am here." The whispers stop`, leadOp(s, D.apSailLead), fx.stress(s, D.apSailStress), fx.health(s, D.apSailHealth)) },
      { label: 'Watch the rites.', hint: () => joinHint(plus('learning'), dig(D.apWatchDig)),
        effect: (s) => fx.join('The bull is black with a white mark on its forehead, and the priests lead it in with singing older than Greece. You stand very still, and the priests remember the Roman who did', fx.improve(s, 'learning', 1), fx.dignitas(s, D.apWatchDig)) },
    ],
  },

  // AD 83. Frontinus, Stratagems 1.1.8 (Domitian hides his march under a census of the Gauls, then falls on the Germans
  // unawares); Suetonius, Domitian 6.1
  comes_census: {
    id: 'comes_census', image: '🧾', title: () => 'The Census of Gaul', valid: still('comes_census'),
    text: (s) => `${L(s)} is in Gaul, and the census of the province goes forward with great show: magistrates summoned, lists drawn up, clerks busy in every city. It is a cover. The legions on the Rhine are being made ready, and when they are, ${L(s)} means to fall on the Chatti across the river before they know he is coming. The secret holds so far, but Gaul is full of traders who cross the Rhine every week.`,
    options: [
      { label: 'Talk of nothing but the census, to anyone.', hint: (s) => leadHint(s, D.ceKeepLead),
        effect: (s) => fx.join(`You bore three dinner parties with the taxable value of Gallic sheep. ${L(s)} hears of it and is pleased`, leadOp(s, D.ceKeepLead)) },
      { label: 'Watch the traders who cross the river.', hint: (s) => joinHint(`${check(s, 'intrigue', D.ceTradersDc)}: ${leadHint(s, D.ceTradersLead)}, or ${leadHint(s, D.ceTradersFailLead)}`),
        effect: (s) => {
          if (passes(s, 'intrigue', D.ceTradersDc)) return fx.join('You find the trader who has been selling more than amber to the Chatti, and he is kept quietly on the Roman bank until the legions have crossed', leadOp(s, D.ceTradersLead));
          return fx.join('You watch the wrong men for a month. Nothing comes of it, and nothing is lost', leadOp(s, D.ceTradersFailLead));
        } },
      { label: 'Help the clerks with the real census.', hint: (s) => joinHint(`${check(s, 'stewardship', D.ceClerkDc)}: ${dig(D.ceClerkDig)}, or ${leadHint(s, D.ceClerkFailLead)}`),
        effect: (s) => {
          if (passes(s, 'stewardship', D.ceClerkDc)) return fx.join('The lists of three cities are yours, and they are the best kept in the province. Nobody suspects a man so plainly interested in sheep', fx.dignitas(s, D.ceClerkDig));
          return fx.join(`Your questions about the river crossings are sharper than a census needs, and a Gallic magistrate asks why. ${L(s)} hears of it`, leadOp(s, D.ceClerkFailLead));
        } },
    ],
  },

  // AD 83. Frontinus, Stratagems 1.3.10 (a hundred and twenty miles of roads cut through the forest lay the Germans'
  // hiding places open), 2.11.7 (where his forts stood on farmland he paid for the crops, and won a name for justice)
  comes_limites: {
    id: 'comes_limites', image: '🌾', title: () => 'Roads Through the Forest', valid: still('comes_limites'),
    text: (s) => `The army is across the Rhine, in the country of the Chatti. The Germans will not stand and fight: they come out of the forests, strike, and vanish back into them. So ${L(s)} is cutting roads through the forest, a hundred and twenty miles of them, to lay their hiding places open, and building forts along them. Where the forts stand on farmland, he has ordered that the owners be paid for their crops, and men are needed to see it done.`,
    options: [
      { label: 'Pay the farmers fairly for every field.', hint: (s) => joinHint(regardHint(s, 'germans', D.liFairRegard), leadHint(s, D.liFairLead)),
        effect: (s) => fx.join(`You walk the fields with the farmers and pay what they ask, near enough. Word goes up and down the river that the Romans pay for what they take, and ${L(s)} is pleased with the name it gives him`, regard(s, 'germans', D.liFairRegard), leadOp(s, D.liFairLead)) },
      { label: 'Pay them short and keep the difference.', hint: (s) => joinHint(`+${den(D.liShortMoney)}`, regardHint(s, 'germans', D.liShortRegard), dig(D.liShortDig)),
        effect: (s) => fx.join('The farmers take what you give them; they have no choice. Some of them go over the river to the Chatti that winter', fx.money(s, D.liShortMoney), regard(s, 'germans', D.liShortRegard), fx.dignitas(s, D.liShortDig)) },
      { label: 'Go out with the road-cutters into the forest.', hint: (s) => joinHint(`${check(s, 'martial', D.liRoadDc)}: ${dig(D.liRoadDig)}, or ${hp(D.liRoadFailHealth)}`),
        effect: (s) => {
          if (passes(s, 'martial', D.liRoadDc)) return fx.join('The Chatti come out of the trees twice while the axes are working, and twice you drive them back. The road goes through', fx.dignitas(s, D.liRoadDig));
          return fx.join('A German spear comes out of the undergrowth and finds your shoulder. The road goes through without you', fx.health(s, D.liRoadFailHealth));
        } },
    ],
  },

  // AD 85. Suetonius, Domitian 6.1 (Oppius Sabinus, a consular, killed with his army); Dio 67.6.3–5 (Domitian stays in a
  // city of Moesia and sends others to fight; the Dacian king's offer of peace, and Fuscus sent against him); Jordanes,
  // Getica 76; Eutropius 7.23.4
  comes_sabinus: {
    id: 'comes_sabinus', image: '🦅', title: () => 'What the Dacians Left', valid: still('comes_sabinus'),
    text: (s) => `${L(s)} has come down into Moesia, and found the province wrecked. The Dacians came over the Danube, and the governor, Oppius Sabinus, a man who had been consul, was killed with a great part of his army; forts and towns are burned all along the river. ${L(s)} has stopped in a city of the province and does not go near the river himself; his generals are to do the fighting. Envoys have come from the Dacian king, offering peace.`,
    options: [
      { label: 'Ride out with the cavalry to the field where Sabinus fell.', hint: (s) => joinHint(`${check(s, 'martial', D.saFieldDc)}: ${dig(D.saFieldDig)} and ${leadHint(s, D.saFieldLead)}, or ${hp(D.saFieldFailHealth)}`),
        effect: (s) => {
          if (passes(s, 'martial', D.saFieldDc)) return fx.join('You find the field, the bones and the burned wagons, and bring back what can be brought back, a governor\'s ring among it', fx.dignitas(s, D.saFieldDig), leadOp(s, D.saFieldLead));
          return fx.join('Dacian horsemen are watching the field. You get back, but with an arrow in your arm', fx.health(s, D.saFieldFailHealth));
        } },
      { label: 'Help bury the dead the cavalry bring in.', hint: () => joinHint(dig(D.saBuryDig), str(D.saBuryStress)),
        effect: (s) => fx.join('It takes a week. The soldiers see who works beside them', fx.dignitas(s, D.saBuryDig), fx.stress(s, D.saBuryStress)) },
      { label: 'Sit in on the talks with the Dacian envoys.', hint: (s) => joinHint(regardHint(s, 'dacians', D.saEnvoyRegard), leadHint(s, D.saEnvoyLead)),
        effect: (s) => fx.join(`The envoys are proud and polite. ${L(s)} sends them home without an answer, and gives the war to Cornelius Fuscus, the prefect of his guard`, regard(s, 'dacians', D.saEnvoyRegard), leadOp(s, D.saEnvoyLead)) },
    ],
  },

  // AD 86. Suetonius, Domitian 6.1 (Cornelius Fuscus killed with his army); Tacitus, Histories 2.86 (Fuscus loved danger
  // for itself); Dio 67.6.5 (the king's mocking offer: peace if every Roman paid him two obols a year), 68.9.3 (the
  // standard taken under Fuscus); Jordanes, Getica 77–78
  comes_fuscus: {
    id: 'comes_fuscus', image: '🏴', title: () => 'Two Obols a Head', valid: still('comes_fuscus'),
    text: (s) => `Cornelius Fuscus, the prefect of the guard, has the conduct of the war: a man who loves danger more for its own sake than for what it wins. He has bridged the Danube with boats and means to take the army across into Dacia, while ${L(s)} stays behind in his camp. The Dacian king has sent word, mocking: he will make peace, if every Roman will pay him two obols a year.`,
    options: [
      { label: 'Cross with Fuscus.', hint: (s) => joinHint(`${check(s, 'martial', D.fuCrossDc)}: ${hp(D.fuCrossHealth)} and ${dig(D.fuCrossDig)}, or ${hp(D.fuCrossFailHealth)} and ${dig(D.fuCrossFailDig)}`),
        effect: (s) => {
          if (passes(s, 'martial', D.fuCrossDc)) return fx.join('The Dacians wait until the army is deep in the hills. Fuscus is killed, his camp is taken with a standard, and the legions are cut to pieces; you fight your way back to the river with a few hundred men, wounded but on your feet', fx.health(s, D.fuCrossHealth), fx.dignitas(s, D.fuCrossDig));
          return fx.join('The Dacians wait until the army is deep in the hills. Fuscus is killed, his camp taken with a standard; you are carried back over the river by men who did not know your name', fx.health(s, D.fuCrossFailHealth), fx.dignitas(s, D.fuCrossFailDig));
        } },
      { label: 'Warn Fuscus that the crossing is what the king wants.', hint: (s) => joinHint(`${check(s, 'oratory', D.fuWarnDc)}: ${leadHint(s, D.fuWarnLead)}, or ${leadHint(s, D.fuWarnFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.fuWarnDc)) return fx.join(`Fuscus laughs and crosses. When the news comes back, that he is dead and his army destroyed, ${L(s)} remembers who warned him`, leadOp(s, D.fuWarnLead));
          return fx.join(`Fuscus laughs and crosses, and tells ${L(s)} you are afraid of rivers. When the news comes back that Fuscus is dead, nobody remembers what you said`, leadOp(s, D.fuWarnFailLead));
        } },
      { label: 'Stay in the camp with him.', hint: () => joinHint(str(D.fuStayStress), dig(D.fuStayDig)),
        effect: (s) => fx.join('You wait in the camp. The news comes back in pieces over a week: Fuscus killed, his camp taken with a standard, the legions cut to pieces in the hills', fx.stress(s, D.fuStayStress), fx.dignitas(s, D.fuStayDig)) },
    ],
  },

  // AD 92. Pausanias 1.21.5–6 (the Sarmatian breastplate of horses' hooves, split and laid like a snake's scales, as strong
  // as Greek plate); Martial 7.2 (Domitian's breastplate of boar's hooves, proof against Sarmatian arrows)
  comes_lorica: {
    id: 'comes_lorica', image: '🛡', title: () => 'Armour of Hooves', valid: still('comes_lorica'),
    text: (s) => `The Sarmatians fight from horseback, and they wear a strange armour that the soldiers have stripped from their dead: breastplates of horses' hooves, cleaned, split and stitched on like the scales of a snake, as strong as any Greek plate and lighter. ${LP(s)} armourers have made him one of the same kind from the hooves of wild boar, and he wears it against the Sarmatian arrows.`,
    options: [
      { label: 'Send him the best of the captured breastplates.', hint: (s) => joinHint(leadHint(s, D.loSendLead), regardHint(s, 'sarmatians', D.loSendRegard)),
        effect: (s) => fx.join(`He turns it over in his hands for a long time, and has it hung in his tent beside his own. The prisoners see their chief's armour go by`, leadOp(s, D.loSendLead), regard(s, 'sarmatians', D.loSendRegard)) },
      { label: 'Have the armourers copy it for the cavalry.', hint: (s) => joinHint(leadHint(s, D.loCopyLead), plus('stewardship')),
        effect: (s) => fx.join('The armourers grumble at the smell, and a hundred breastplates are ready by the end of the summer', leadOp(s, D.loCopyLead), fx.improve(s, 'stewardship', 1)) },
      { label: 'See the Sarmatian prisoners fed and their wounds dressed.', hint: (s) => regardHint(s, 'sarmatians', D.loCaptiveRegard),
        effect: (s) => fx.join('They are horsemen without horses now, and they take your bread without a word. One of them, a chief\'s son, asks your name', regard(s, 'sarmatians', D.loCaptiveRegard)) },
    ],
  },

  // AD 92–93. Suetonius, Domitian 6.1 (for the Sarmatians only a laurel to Jupiter on the Capitol, and no triumph);
  // Martial 8.15 (his return)
  comes_laurea: {
    id: 'comes_laurea', image: '🌿', title: () => 'A Laurel for Jupiter', valid: still('comes_laurea'),
    text: (s) => `The war on the Danube is won, and ${L(s)} is going home. He will not take a triumph for it, though the Senate would vote him one gladly; he means only to carry a laurel to Jupiter on the Capitol, as generals did of old for a lesser victory, and the poets are already writing of his modesty.`,
    options: [
      { label: 'Praise his modesty.', hint: (s) => leadHint(s, D.laPraiseLead),
        effect: (s) => fx.join(`He listens to you with his head on one side, as if weighing every word for something else. Then he smiles`, leadOp(s, D.laPraiseLead)) },
      { label: 'Urge him to take the triumph after all.', hint: (s) => joinHint(`${check(s, 'oratory', D.laTriumphDc)}: ${leadHint(s, D.laTriumphLead)} and ${dig(D.laTriumphDig)}, or ${leadHint(s, D.laTriumphFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.laTriumphDc)) return fx.join('He is pleased to be asked, and pleased to refuse. The laurel goes up to the Capitol as he meant', leadOp(s, D.laTriumphLead), fx.dignitas(s, D.laTriumphDig));
          return fx.join(`He asks you coldly whether you think he needs another triumph. The laurel goes up to the Capitol as he meant`, leadOp(s, D.laTriumphFailLead));
        } },
      { label: 'Ride ahead to Rome with the news.', hint: (s) => joinHint(dig(D.laAheadDig), str(D.laAheadStress), leadHint(s, D.laAheadLead)),
        effect: (s) => fx.join('You are in Rome ten days ahead of him, and for ten days every senator wants to dine with you', fx.dignitas(s, D.laAheadDig), fx.stress(s, D.laAheadStress), leadOp(s, D.laAheadLead)) },
    ],
  },

  // AD 250. Jordanes, Getica 101–103 (Cniva at Nicopolis; Decius comes up and Cniva crosses the mountains to Beroe, falls on
  // the Romans while they rest their horses and drives the emperor with a few survivors back over the mountains into
  // Moesia, where Gallus was stationed with a large force guarding the frontier; an army gathered there and from Oescus;
  // Philippopolis besieged); Zosimus 1.23
  comes_oescus: {
    id: 'comes_oescus', image: '🏕', title: () => 'The New Army', valid: still('comes_oescus'),
    text: (s) => { const k = rulerNow(s, 'goths'); if (s.flags.hg_dec_beroe !== undefined) return `Everyone who is going to come back over the mountains from Beroe has come. ${L(s)} has counted them, and has told nobody the figure. Gallus guards the frontier here with a strong force, and has not had to be asked twice for the loan of his drill-masters. A new army is being gathered from the country round and from Oescus. Philippopolis, the great city of Thrace, is still besieged, and no one can reach it.`; return `${L(s)} has been beaten at Beroe. He followed ${k ? `King ${k}` : 'the Gothic king'} over the mountains into Thrace and halted to rest the men and horses after the long march, and the Goths fell on the camp without warning. He got away with a few survivors back over the mountains into Moesia, where Gallus guards the frontier with a strong force, and here he is gathering a new army from the country round and from Oescus. Philippopolis, the great city of Thrace, is besieged, and no one can reach it.`; },
    options: [
      { label: 'Help drill the new levies.', hint: (s) => joinHint(leadHint(s, D.oeDrillLead), str(D.oeDrillStress)),
        effect: (s) => fx.join('Farm boys from the river valleys and veterans called back to the standards march up and down the drill field from dawn until dark. By the first frost they can hold a line', leadOp(s, D.oeDrillLead), fx.stress(s, D.oeDrillStress)) },
      { label: 'Tell him plainly what went wrong at Beroe.', hint: (s) => joinHint(`${check(s, 'oratory', D.oeTellDc)}: ${leadHint(s, D.oeTellLead)} and ${dig(D.oeTellDig)}, or ${leadHint(s, D.oeTellFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.oeTellDc)) return fx.join(`You say what the officers only whisper: that the army rested without scouts out, in country the Goths knew better than the Romans. ${L(s)} hears you to the end, and from then on the camp keeps its pickets out a mile in every direction`, leadOp(s, D.oeTellLead), fx.dignitas(s, D.oeTellDig));
          return fx.join('You begin, and see his face, and finish badly. He does not ask your opinion again for a month', leadOp(s, D.oeTellFailLead));
        } },
      { label: 'Ride south with the scouts for news of Philippopolis.', hint: (s) => joinHint(`${check(s, 'martial', D.oePassDc)}: ${dig(D.oePassDig)}, or ${hp(D.oePassFailHealth)}`, regardHint(s, 'goths', D.oePassRegard)),
        effect: (s) => {
          const ok = passes(s, 'martial', D.oePassDc);
          const r = regard(s, 'goths', D.oePassRegard);
          if (ok) return fx.join('You get through the passes and back, with two Gothic prisoners and word that Philippopolis still holds out', fx.dignitas(s, D.oePassDig), r);
          return fx.join('A Gothic war band catches the scouts in the passes. You get back, but with a spear wound in your side', fx.health(s, D.oePassFailHealth), r);
        } },
    ],
  },

  // AD 250. Jordanes, Getica 103 (Cniva takes Philippopolis after a long siege and allies himself with Priscus, the
  // commander there, against Decius); Ammianus 31.5.17 (a hundred thousand killed within the walls, if the annals do not
  // lie); Aurelius Victor 29.3 (Priscus takes power; the Senate declares him an enemy, and he is soon killed)
  comes_priscus: {
    id: 'comes_priscus', image: '📜', title: () => 'Philippopolis', valid: still('comes_priscus'),
    text: (s) => `${s.flags.hg_dec_philippopolis !== undefined ? 'People are still coming in from Philippopolis, a month after it fell, in twos and threes, over the snow. They all say the same of Priscus, who commanded in the city for Rome. He is alive. He went over to the Goths' : 'Philippopolis has fallen. The Goths took it after a long siege, and men who got out say a hundred thousand people were killed within the walls. Worse is told of Priscus, who commanded in the city for Rome: he has made an alliance with the Goths'} against ${L(s)}, and men say he means to be emperor. Refugees from Thrace fill the camp, and ${L(s)}, his new army not yet ready, is writing to the Senate.`,
    options: [
      { label: 'Help him write to the Senate.', hint: (s) => joinHint(dig(D.prSenateDig), leadHint(s, D.prSenateLead)),
        effect: (s) => fx.join('The letter goes to Rome by the fastest couriers, and the Senate declares Priscus an enemy of the state. Before long he is dead, and nobody is quite sure whether the Goths killed him or his own men', fx.dignitas(s, D.prSenateDig), leadOp(s, D.prSenateLead)) },
      { label: 'Go among the refugees from Thrace.', hint: () => joinHint(str(D.prRefugeeStress), plus('learning')),
        effect: (s) => fx.join('They talk to you for days: of the siege, of the walls, of the night the city fell, of the long lines of captives driven north towards the Danube. You write down what they say', fx.stress(s, D.prRefugeeStress), fx.improve(s, 'learning', 1)) },
      { label: 'Urge him to strike at the Goths when they go home.', hint: (s) => joinHint(leadHint(s, D.prUrgeLead), str(D.prUrgeStress)),
        effect: (s) => fx.join('He means to. When the Goths turn north for the Danube with their plunder and their captives, he says, he will be waiting for them, and not one of them will cross the river', leadOp(s, D.prUrgeLead), fx.stress(s, D.prUrgeStress)) },
    ],
  },

  // AD 259. Zosimus 1.36.1 (Valerian goes as far as Cappadocia, doing nothing but burden the cities on his road, and turns
  // back; plague falls on the army and carries off most of it). Zosimus gives no year: the plague is set in 259
  comes_lues: {
    id: 'comes_lues', image: '🤒', title: () => 'Plague in the Camp', valid: still('comes_lues'),
    text: (s) => `${L(s)} went up as far as Cappadocia against the Goths and found them gone; the cities on his road suffered more from his own army than from the enemy. Now, on the road back, the plague has come into the camp. Men who marched in the morning are dead within days, and the lines of the sick grow longer every evening. ${L(s)} is old and tired, and the Persians are coming.`,
    options: [
      { label: 'Nurse the sick men of your tent yourself.', hint: (s) => joinHint(`${pct(D.lsTendOdds)} chance you catch it (${hp(D.lsTendHealth)})`, dig(D.lsTendDig), leadHint(s, D.lsTendLead)),
        effect: (s) => {
          const caught = fx.roll(s, D.lsTendOdds);
          return fx.join(caught ? 'You nurse them for a week, and then you are one of them: you lie a fortnight in the fever, and live' : 'You nurse them for a fortnight, and the sickness passes you by. Two of them live',
            caught ? fx.health(s, D.lsTendHealth) : '', fx.dignitas(s, D.lsTendDig), leadOp(s, D.lsTendLead));
        } },
      { label: 'Keep your people apart from the sick.', hint: () => str(D.lsApartStress),
        effect: (s) => fx.join('You pitch your tents upwind of the camp and let no one near them. Your people live. Men notice who stayed away', fx.stress(s, D.lsApartStress)) },
      { label: 'Urge him to rest the army at Antioch before he goes on.', hint: (s) => joinHint(`${check(s, 'oratory', D.lsRestDc)}: ${leadHint(s, D.lsRestLead)}, or ${leadHint(s, D.lsRestFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.lsRestDc)) return fx.join('He agrees. The army goes into its winter quarters at Antioch, and the sickness slackens with the cold', leadOp(s, D.lsRestLead));
          return fx.join('He says the Persians will not wait for the army to get well. The march goes on, and the sick are left in the towns along the road', leadOp(s, D.lsRestFailLead));
        } },
    ],
  },

  // AD 260. Zosimus 1.36.2 (in despair Valerian sends envoys with gold to end the war; Shapur sends them back with nothing
  // and asks for the emperor himself; he goes with a few men and is seized); Res Gestae Divi Saporis (taken by Shapur's
  // own hands, beyond Carrhae and Edessa); Lactantius, Deaths of the Persecutors 5
  comes_sapor: {
    id: 'comes_sapor', image: '⛓', title: () => 'The Parley', valid: still('comes_sapor'),
    text: (s) => { const k = rulerNow(s, 'persia'); return `The plague has wasted the army, and near Edessa the Persians are closing round it. ${L(s)} sent envoys to ${k ? `King ${k}` : 'the Persian king'} with gold to buy an end to the war; the king sent them back with nothing and a message: if the emperor wants peace, let him come himself and talk of it. ${L(s)} means to go, with only a few men. He can see no other way out.`; },
    options: [
      { label: 'Beg him not to go.', hint: (s) => joinHint(`${check(s, 'oratory', D.spBegDc)}: ${dig(D.spBegDig)}, or ${leadHint(s, D.spBegFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.spBegDc)) return fx.join('He hears you out, thanks you, and goes all the same: the army cannot hold out another month. He does not come back. At the meeting place the king\'s horsemen close round the little party, and the emperor of the Romans is led away a prisoner. The officers remember that you spoke', fx.dignitas(s, D.spBegDig));
          return fx.join('He tells you that he did not ask for your advice. He goes, and does not come back: at the meeting place the king\'s horsemen close round the little party, and the emperor of the Romans is led away a prisoner', leadOp(s, D.spBegFailLead));
        } },
      { label: 'Ride with him to the parley.', hint: (s) => joinHint(`${check(s, 'martial', D.spRideDc)}: ${hp(D.spRideHealth)} and ${dig(D.spRideDig)}, or ${hp(D.spRideFailHealth)} and ${dig(D.spRideFailDig)}`),
        effect: (s) => {
          const told = 'At the meeting place the king\'s horsemen close round the little party, and the emperor of the Romans is seized and led away a prisoner';
          if (passes(s, 'martial', D.spRideDc)) return fx.join(`${told}. You cut your way out with two others and ride for the camp with the news`, fx.health(s, D.spRideHealth), fx.dignitas(s, D.spRideDig));
          return fx.join(`${told}. You are ridden down and left for dead, and crawl back to the camp two nights later`, fx.health(s, D.spRideFailHealth), fx.dignitas(s, D.spRideFailDig));
        } },
      { label: 'Stay in the camp.', hint: () => str(D.spCampStress),
        effect: (s) => fx.join('You wait in the camp. At evening a rider comes in alone: at the meeting place the king\'s horsemen closed round the little party, and the emperor of the Romans has been led away a prisoner', fx.stress(s, D.spCampStress)) },
    ],
  },

  // AD 304. Lactantius, Deaths of the Persecutors 17.1–3 (unable to bear the Roman people's free speech, he would not stay
  // thirteen days more in Rome for the Kalends of January and took up his ninth consulship at Ravenna; setting out in
  // winter, in great cold and endless rain, he caught a slight but lingering illness, and was carried for the most part in
  // a litter)
  comes_ravenna: {
    id: 'comes_ravenna', image: '⛈', title: () => 'The Ninth Consulship', valid: still('comes_ravenna'),
    text: (s) => `${L(s)} would not stay thirteen days more in Rome for the Kalends of January, and has taken up his ninth consulship at Ravenna instead. The journey was made in the depth of winter, in hard cold and endless rain, and he has caught a chill: a slight thing, the doctors say, but it does not go away. He means to go on all the same, round by the Danube and back to Nicomedia, and to be carried in a litter if he must.`,
    options: [
      { label: 'Urge him to rest at Ravenna until the weather turns.', hint: (s) => joinHint(`${check(s, 'oratory', D.raWaitDc)}: ${leadHint(s, D.raWaitLead)}, or ${leadHint(s, D.raWaitFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.raWaitDc)) return fx.join('He stays some weeks longer than he meant, and is grateful, though he would not say so. The cough does not leave him', leadOp(s, D.raWaitLead));
          return fx.join('He tells you that he has ruled the world for twenty years without being told when to travel. The cough does not leave him', leadOp(s, D.raWaitFailLead));
        } },
      { label: 'Send to Rome for a good doctor, at your own cost.', hint: (s) => joinHint(`−${den(D.raDoctorCost)}`, leadHint(s, D.raDoctorLead)), blocked: costs(D.raDoctorCost),
        effect: (s) => fx.join('The doctor comes up the road from Rome in five days, examines him, prescribes rest, warmth and a light diet, and is ignored on all three. But the emperor knows who sent for him', fx.money(s, -D.raDoctorCost), leadOp(s, D.raDoctorLead)) },
      { label: 'Ride ahead to see the road made ready.', hint: (s) => joinHint(hp(D.raAheadHealth), leadHint(s, D.raAheadLead)),
        effect: (s) => fx.join('You ride ahead through the sleet, and at every posting station there are fresh mules, a warm room and a fire waiting when his litter comes in', fx.health(s, D.raAheadHealth), leadOp(s, D.raAheadLead)) },
    ],
  },

  // AD 304. Lactantius, Deaths of the Persecutors 17.3–4 (carried in a litter; as the summer ended he went round by the
  // bank of the Danube to Nicomedia, the illness growing)
  comes_lectica: {
    id: 'comes_lectica', image: '📖', title: () => 'The Litter on the Danube', valid: still('comes_lectica'),
    text: (s) => `The chill ${L(s)} caught on the road to Ravenna has never left him. The summer is ending, and he travels in a closed litter along the road that follows the bank of the Danube from fort to fort, on his way home to Nicomedia. At every halt there are officers to see and petitions to hear. The illness grows, and he will not stop.`,
    options: [
      { label: 'Ride beside the litter and read him the dispatches.', hint: (s) => leadHint(s, D.leReadLead),
        effect: (s) => fx.join('You read him the reports from the frontier and the letters from the Caesars, mile after mile. Sometimes he dictates an answer; sometimes he sleeps, and you go on reading quietly until he wakes', leadOp(s, D.leReadLead)) },
      { label: 'Ride round the river forts and bring him their reports.', hint: (s) => joinHint(leadHint(s, D.leFortsLead), plus('martial')),
        effect: (s) => fx.join('You ride ahead from fort to fort, look at the walls, the granaries and the boats, and tell him what you saw before the commanders can tell him what they wish he would see', leadOp(s, D.leFortsLead), fx.improve(s, 'martial', 1)) },
      { label: 'Take the petitions of the towns along the road.', hint: () => joinHint(dig(D.lePetitionsDig), plus('stewardship')),
        effect: (s) => fx.join('You sort a thousand petitions, from water rights to murdered husbands, and see that the ones that matter reach him', fx.dignitas(s, D.lePetitionsDig), fx.improve(s, 'stewardship', 1)) },
    ],
  },

  // AD 304. Lactantius, Deaths of the Persecutors 17.4–9 (when his twentieth year was complete he was brought out, very
  // sick, to dedicate the circus he had built at Nicomedia; prayers were offered to all the gods for his life; on the Ides
  // of December weeping in the palace, men said he was dead and even buried, and the next morning that he lived);
  // Lactantius 18 (Galerius comes to Nicomedia)
  comes_circus: {
    id: 'comes_circus', image: '🏇', title: () => 'The Circus at Nicomedia', valid: still('comes_circus'),
    text: (s) => `The twentieth year of ${LP(s)} reign is complete, and he has come out, sick as he is, to dedicate the circus he built at Nicomedia. He sat it out, and was carried back to the palace afterwards so weak that prayers are being offered to all the gods for his life. Doctors come and go; the household whispers in the corridors, and nobody tells the city anything.`,
    options: [
      { label: 'Keep watch at his door.', hint: (s) => joinHint(str(D.ciWatchStress), leadHint(s, D.ciWatchLead)),
        effect: (s) => fx.join('You keep watch for weeks. On the Ides of December the palace fills with weeping, and the word goes round the city that he is dead, and even that he has been buried; the next morning the word is that he lives. You saw him that night, breathing, and say nothing to anyone', fx.stress(s, D.ciWatchStress), leadOp(s, D.ciWatchLead)) },
      { label: 'Send word of his illness to the Caesar Galerius.', labelFn: (s) => (galerius(s) ? 'Send word of his illness to the Caesar Galerius.' : 'Send word of his illness to the Caesars.'),
        hint: (s) => joinHint(dig(D.ciGaleriusDig), leadHint(s, D.ciGaleriusLead)),
        effect: (s) => fx.join(`${galerius(s) ? 'Galerius thanks you for the news and asks to be told more' : 'The Caesars thank you for the news and ask to be told more'}. Your letters travel faster than anyone's, and on the Ides of December, when the palace fills with weeping and the city says ${L(s)} is dead, it is you who write that he lives. He learns, later, who has been writing`, fx.dignitas(s, D.ciGaleriusDig), leadOp(s, D.ciGaleriusLead)) },
      { label: 'Join the prayers for his life.', hint: () => joinHint(dig(D.ciPrayDig), str(D.ciPrayStress)),
        effect: (s) => fx.join('You make the offerings with the rest of his court. On the Ides of December the palace fills with weeping and the city says he is dead; the next morning the word is that he lives, and the altars are crowded again', fx.dignitas(s, D.ciPrayDig), fx.stress(s, D.ciPrayStress)) },
    ],
  },

  // AD 312. Lactantius, Deaths of the Persecutors 44.4–11 (the battle at the end of October; the bridge broken behind
  // Maxentius; the Senate gives Constantine the title of the first name); Eusebius, Church History 9.9.5–7 (the bridge of
  // boats gives way); Panegyrici Latini 12(9).17–18 (the Tiber; the body found), 20 (the Senate's ancient authority
  // restored); Anonymus Valesianus 4.12 and Zosimus 2.17.1 (the head carried on a spear); Zosimus 2.17.2 (only a few of
  // Maxentius' closest friends punished); Theodosian Code 10.10.2 (Constantine to the people of Rome, 312: the informers,
  // the greatest evil of human life, are to be suppressed)
  comes_pons: {
    id: 'comes_pons', image: '🗡', title: () => 'After the Bridge', valid: still('comes_pons'),
    text: (s) => `Maxentius is dead. At the end of October he came out across the Tiber to fight with the river at his back, and when his line broke, the bridge of boats gave way under the crowd of men fleeing back across it, and he went down into the river in his armour. His body was found the next day, and his head was carried on a spear before the army when ${L(s)} rode into Rome. Now the Senate meets to vote ${L(s)} honours, and the men who served Maxentius wait to learn what will become of them.`,
    options: [
      { label: 'Go with him to the Senate house.', hint: (s) => joinHint(dig(D.poSenateDig), leadHint(s, D.poSenateLead)),
        effect: (s) => fx.join(`He speaks to the senators with great courtesy and promises them their ancient authority again. They vote him the first rank among the emperors, above his colleagues in the East, and ${L(s)} sees who came in with him`, fx.dignitas(s, D.poSenateDig), leadOp(s, D.poSenateLead)) },
      { label: 'Plead for the men who served Maxentius.', hint: (s) => joinHint(`${check(s, 'oratory', D.poSpareDc)}: ${dig(D.poSpareDig)} and ${leadHint(s, D.poSpareLead)}, or ${leadHint(s, D.poSpareFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.poSpareDc)) return fx.join('He hears you, and punishes only a handful of Maxentius\' closest friends. The rest keep their lives and their property, and some of them remember who spoke for them', fx.dignitas(s, D.poSpareDig), leadOp(s, D.poSpareLead));
          return fx.join('He tells you shortly that mercy is his to give, not yours to ask for. He punishes only a handful of Maxentius\' closest friends all the same', leadOp(s, D.poSpareFailLead));
        } },
      { label: 'Bring him the names of the informers who served Maxentius.', hint: (s) => joinHint(leadHint(s, D.poHuntLead), str(D.poHuntStress)),
        effect: (s) => fx.join('He reads your list in silence. Before the year is out an edict goes up for the people of Rome, calling the informers the greatest evil of human life and ordering them put down at their first attempt. Several men on your list leave the city that week', leadOp(s, D.poHuntLead), fx.stress(s, D.poHuntStress)) },
    ],
  },

  // AD 312. Aurelius Victor 40.25 (the praetorian legions and their auxiliaries, fitter for faction than for the city,
  // done away with entirely, with their arms and dress); Zosimus 2.17.2 (the praetorians abolished and the fort they lived
  // in pulled down); the camp built under Tiberius (Tacitus, Annals 4.2; Suetonius, Tiberius 37.1)
  comes_castra: {
    id: 'comes_castra', image: '🧱', title: () => 'The Camp of the Guard', valid: still('comes_castra'),
    text: (s) => `${L(s)} has done away with the Praetorian Guard. The cohorts fought for Maxentius at the bridge, and now they are dissolved, their arms and their dress taken from them. Their great camp on the edge of the city, from which the guard has made and unmade emperors for nearly three hundred years, stands empty, and Rome talks of nothing else.`,
    options: [
      { label: 'Say in the Senate that Rome is free of the guard at last.', hint: (s) => joinHint(dig(D.csSpeakDig), leadHint(s, D.csSpeakLead)),
        effect: (s) => fx.join('The senators applaud: many of them had fathers and brothers killed on a guardsman\'s word. The motion to thank him passes without a voice against it', fx.dignitas(s, D.csSpeakDig), leadOp(s, D.csSpeakLead)) },
      { label: 'Urge him to pull the camp down, so that no one can use it again.', hint: (s) => joinHint(leadHint(s, D.csWallLead), str(D.csWallStress)),
        effect: (s) => fx.join('He gives the order. The wall that faces the city comes down, stone by stone, and the camp of the guard is a camp no longer', leadOp(s, D.csWallLead), fx.stress(s, D.csWallStress)) },
      { label: 'Ask that the guardsmen be given new service, not turned loose in Rome.', hint: (s) => joinHint(`${check(s, 'oratory', D.csMenDc)}: ${leadHint(s, D.csMenLead)} and ${dig(D.csMenDig)}, or ${leadHint(s, D.csMenFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.csMenDc)) return fx.join('He sees the sense of it: men turned out of the guard with nothing would be a danger in the city, and on the frontiers they will be useful. They march north in companies', leadOp(s, D.csMenLead), fx.dignitas(s, D.csMenDig));
          return fx.join('He says the guard has been forgiven enough already, and what becomes of its men is no concern of yours', leadOp(s, D.csMenFailLead));
        } },
    ],
  },

  // AD 316. Anonymus Valesianus 5.16 (at Cibalae Constantine with twenty thousand foot and horse against Licinius'
  // thirty-five thousand; twenty thousand of Licinius' foot and part of his armoured horse lost; he escapes by night to
  // Sirmium with much of his cavalry); Zosimus 2.18 (the town on its hill, the narrow road beside a deep marsh, the plain;
  // the fight from morning to night, and Constantine's right wing breaking the enemy); the date, 8 October 316, from the
  // Consularia Constantinopolitana
  comes_cibalae: {
    id: 'comes_cibalae', date: [316, 9], image: '⚔', title: () => 'Cibalae', valid: still('comes_cibalae'),
    text: (s) => `It is the eighth of October, and ${L(s)} has found Licinius near Cibalae in Pannonia, drawn up on the plain below the hill on which the town stands, where the road runs narrow beside a deep marsh. Licinius has thirty-five thousand men, foot and horse; ${L(s)} has twenty thousand. The armies have fought since morning, and neither line has given way.`,
    options: [
      { label: 'Ride with the right wing when it charges.', hint: (s) => joinHint(`${check(s, 'martial', D.cbChargeDc)}: ${dig(D.cbChargeDig)} and ${leadHint(s, D.cbChargeLead)}, or ${hp(D.cbChargeFailHealth)}`),
        effect: (s) => {
          if (passes(s, 'martial', D.cbChargeDc)) return fx.join(`Late in the day ${L(s)} sends the right wing forward, and you ride in its front rank. Licinius' line breaks; by nightfall he has lost twenty thousand foot and part of his armoured horse, and escapes in the dark to Sirmium`, fx.dignitas(s, D.cbChargeDig), leadOp(s, D.cbChargeLead));
          return fx.join('The charge breaks Licinius\' line, but a lance takes you out of the saddle in the first clash. By nightfall he has lost twenty thousand men and escaped to Sirmium, and you are lying in a surgeon\'s tent', fx.health(s, D.cbChargeFailHealth));
        } },
      { label: 'Hold the camp and the baggage.', hint: (s) => joinHint(str(D.cbBaggageStress), leadHint(s, D.cbBaggageLead)),
        effect: (s) => fx.join('You hold the camp all day with the baggage guard, listening to the noise of the battle beyond the marsh. At nightfall the news comes: Licinius has lost twenty thousand men and escaped in the dark to Sirmium', fx.stress(s, D.cbBaggageStress), leadOp(s, D.cbBaggageLead)) },
      { label: 'Ride in the pursuit when night falls.', hint: (s) => joinHint(`${check(s, 'martial', D.cbNightDc)}: ${dig(D.cbNightDig)}, or ${hp(D.cbNightFailHealth)}`),
        effect: (s) => {
          if (passes(s, 'martial', D.cbNightDc)) return fx.join('Licinius\' line breaks at dusk, with twenty thousand of his men lost. You ride after him in the dark towards Sirmium and bring in a string of prisoners at dawn', fx.dignitas(s, D.cbNightDig));
          return fx.join('Licinius\' line breaks at dusk, with twenty thousand of his men lost. In the dark your horse goes into a ditch, and you with it', fx.health(s, D.cbNightFailHealth));
        } },
    ],
  },

  // AD 316. Anonymus Valesianus 5.17–18 (Licinius raises Valens, commander on the frontier; the long and indecisive battle
  // on the plain of Mardia, where night lets Licinius' men get away; Mestrianus sent to ask for peace in Licinius' name,
  // promising to do as he was bidden; Valens ordered back to private life; the peace, Licinius keeping the East, Asia,
  // Thrace, Moesia and Lesser Scythia); Petrus Patricius, fr. 15 (Constantine's
  // anger at Valens' elevation: Licinius' worthless slave admitted to the imperial college); Zosimus 2.19–20
  comes_valens: {
    id: 'comes_valens', image: '✉', title: () => 'The Envoy from Licinius', valid: still('comes_valens'),
    text: (s) => `After Cibalae Licinius raised one of his generals, Valens, a commander on the frontier, to share the purple with him, and gathered a new army in Thrace. On the plain of Mardia the two armies fought a long day with nothing decided, until night let Licinius' men get away. Now Licinius' envoy, Mestrianus, has come to ${LP(s)} camp to ask for peace, and promises that his master will do as he is bidden. ${L(s)} has not forgiven the news of Valens: his anger showed in his face, and he would not, he said, have Licinius' worthless slave sit beside him as an emperor.`,
    options: [
      { label: 'Speak for making peace now.', hint: (s) => joinHint(`${check(s, 'oratory', D.vaPeaceDc)}: ${leadHint(s, D.vaPeaceLead)} and ${dig(D.vaPeaceDig)}, or ${leadHint(s, D.vaPeaceFailLead)}`),
        effect: (s) => {
          if (passes(s, 'oratory', D.vaPeaceDc)) return fx.join(`You say that the army is tired and the winter is coming, and that Licinius beaten twice will give what he is asked. ${L(s)} agrees, on terms: Valens goes back to private life, and Licinius keeps the East, Thrace and the lower Danube and gives up the rest of his provinces in Europe`, leadOp(s, D.vaPeaceLead), fx.dignitas(s, D.vaPeaceDig));
          return fx.join(`${L(s)} hears you coldly. Peace is made in the end on his terms all the same: Valens goes back to private life, and Licinius keeps the East, Thrace and the lower Danube and gives up the rest of his provinces in Europe`, leadOp(s, D.vaPeaceFailLead));
        } },
      { label: 'Back his demand that Valens be put down.', hint: (s) => joinHint(leadHint(s, D.vaBackLead), str(D.vaBackStress)),
        effect: (s) => fx.join('You say it before the council: there can be no talk of peace while Valens wears the purple. Mestrianus carries the answer back, and Licinius gives way. Valens is sent back to private life, and it is said Licinius has him put to death', leadOp(s, D.vaBackLead), fx.stress(s, D.vaBackStress)) },
      { label: 'Talk with Mestrianus alone.', hint: (s) => joinHint(`${check(s, 'intrigue', D.vaTalkDc)}: ${leadHint(s, D.vaTalkLead)}, or ${leadHint(s, D.vaTalkFailLead)}`),
        effect: (s) => {
          if (passes(s, 'intrigue', D.vaTalkDc)) return fx.join(`Over wine Mestrianus lets slip how little Licinius has left: he will give up Valens, and every province in Europe but Thrace and the lower Danube, if he must. You carry it to ${L(s)} that night, and the terms are set accordingly`, leadOp(s, D.vaTalkLead));
          return fx.join(`Mestrianus is the better at this game, and goes away knowing more than you do. ${L(s)} hears of the talk and is not pleased`, leadOp(s, D.vaTalkFailLead));
        } },
    ],
  },

  // AD 324. Anonymus Valesianus 5.24 (Licinius' army on the heights near Hadrianopolis; Constantine slightly wounded in the
  // thigh); Zosimus 2.22 (Constantine has timber cut on the mountain and roped as if to bridge the Hebrus, hides five
  // thousand archers and eight hundred horse on a wooded hill, and crosses where the river is narrow; Licinius' army
  // routed); the date, 3 July 324, from the Consularia Constantinopolitana
  comes_hadrianopolis: {
    id: 'comes_hadrianopolis', image: '🏹', title: () => 'The Crossing of the Hebrus', valid: still('comes_hadrianopolis'),
    text: (s) => `Licinius has covered the heights near Hadrianopolis with a huge army, and the river Hebrus runs between the two camps. For days ${LP(s)} men have been cutting timber on the mountain and tying ropes round it in plain sight, as if he meant to bridge the river there. Meanwhile five thousand archers and eight hundred horse lie hidden on a wooded hill upstream, where the river runs narrow. Tonight, the third of July, they cross.`,
    options: [
      { label: 'Cross with the archers.', hint: (s) => joinHint(`${check(s, 'martial', D.haRiverDc)}: ${dig(D.haRiverDig)} and ${leadHint(s, D.haRiverLead)}, or ${hp(D.haRiverFailHealth)}`),
        effect: (s) => {
          if (passes(s, 'martial', D.haRiverDc)) return fx.join(`You are across before Licinius' scouts know it, and by morning his army is coming apart, men running for the hills and the road to Byzantium. ${L(s)} is wounded in the thigh, slightly, and laughs at it`, fx.dignitas(s, D.haRiverDig), leadOp(s, D.haRiverLead));
          return fx.join('The river is narrow but fast, and a Licinian arrow finds you as you climb the far bank. You see the rout from the ground, where men step over you', fx.health(s, D.haRiverFailHealth));
        } },
      { label: 'Stay at his side.', hint: (s) => leadHint(s, D.haSideLead),
        effect: (s) => fx.join(`You ride at his side all day. When a blade catches his thigh you are the first to him, and he waves you off: it is a scratch. By evening Licinius' army is broken, and he has fled towards Byzantium`, leadOp(s, D.haSideLead)) },
      { label: 'Go over the field after the battle and count the dead.', hint: () => joinHint(str(D.haCountStress), plus('stewardship')),
        effect: (s) => fx.join('You go over the field for two days with the clerks. The count of Licinius\' dead runs into the tens of thousands; the prisoners are counted too, and their names sent back to the camp', fx.stress(s, D.haCountStress), fx.improve(s, 'stewardship', 1)) },
    ],
  },

  // AD 324. Anonymus Valesianus 5.27–29 (beaten again at Chrysopolis, Licinius flees to Nicomedia; his wife Constantia,
  // Constantine's sister, comes to her brother's camp and begs for her husband's life, which is granted; Licinius sent to
  // Thessalonica); Zosimus 2.26–28; the date of Chrysopolis, 18 September 324, from the Consularia Constantinopolitana
  comes_constantia: {
    id: 'comes_constantia', image: '🙏', title: () => 'Constantia', valid: still('comes_constantia'),
    text: (s) => `Licinius has been beaten again, at Chrysopolis across the strait from Byzantium, on the eighteenth of September, and has fled to Nicomedia with what is left of his army. Now his wife Constantia, ${LP(s)} sister, has come out of the city to her brother's camp to beg for her husband's life.`,
    options: [
      { label: 'Speak for her plea.', hint: (s) => joinHint(dig(D.coPleaDig), leadHint(s, D.coPleaLead)),
        effect: (s) => fx.join(`${L(s)} grants it: Licinius may live, as a private man, at Thessalonica. The next day Licinius comes out of Nicomedia and lays the purple at his brother-in-law's feet`, fx.dignitas(s, D.coPleaDig), leadOp(s, D.coPleaLead)) },
      { label: 'Warn him that a living Licinius is a danger.', hint: (s) => joinHint(leadHint(s, D.coWarnLead), str(D.coWarnStress)),
        effect: (s) => fx.join(`He hears you out, and grants his sister's plea all the same: Licinius may live, as a private man, at Thessalonica. But he does not forget what you said`, leadOp(s, D.coWarnLead), fx.stress(s, D.coWarnStress)) },
      { label: 'Ask to ride with the escort that takes Licinius to Thessalonica.', hint: (s) => joinHint(leadHint(s, D.coEscortLead), str(D.coEscortStress)),
        effect: (s) => fx.join(`${L(s)} grants his sister's plea, and you ride with the guard that takes Licinius to Thessalonica. He hardly speaks on the road, and at the end of it he thanks you for your courtesy`, leadOp(s, D.coEscortLead), fx.stress(s, D.coEscortStress)) },
    ],
  },
};
Object.assign(EVENTS, EV);
