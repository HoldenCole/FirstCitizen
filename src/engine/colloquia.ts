// Caesar meets a king (Round 433): the days of the Principate on which a Caesar, or the man he sent, met a foreign king
// face to face on the frontier, and the senators who stood behind him:
// - AD 2: Gaius Caesar, Augustus' grandson, and the young King of Kings Phraataces on an island in the Euphrates, the
//   two armies on the banks and equal retinues on the island, each dining in turn on the other's bank; the king tells
//   Gaius which of his friends took the kings' gold, and Marcus Lollius is dead within days (Velleius 2.101–102, who was
//   there; Pliny, Natural History 9.118). Phraates IV had sent four of his sons to Rome (Strabo 16.1.28).
// - AD 37: Lucius Vitellius, legate of Syria, and Artabanus II on a bridge of boats over the Euphrates; the king does
//   homage to the eagles and the images of the Caesars and gives his son Darius as a hostage (Suetonius, Gaius 14.3,
//   19.2; Dio 59.27.3); Herod Antipas feasts them in a pavilion on the bridge and gets his own report to Caesar before
//   the legate's (Josephus, Antiquities 18.101–105, who puts the meeting under Tiberius: the game follows Suetonius and
//   Dio for the year and lets the letter go to whichever Caesar reigns).
// - AD 123: a Parthian war "only in the preparing" is stopped by Hadrian's talk with the king (Historia Augusta,
//   Hadrian 12.8); Trajan had carried off Osroes' daughter and the Arsacid throne (13.8).
// - AD 129: in Cappadocia Hadrian invites the kings of the East to be his friends, sends Osroes his daughter back with
//   a promise of the throne, and those who would not come regret it, above all Pharasmanes of Iberia; Hadrian gave him an
//   elephant and fifty men, and when Pharasmanes sent cloaks of gold among his presents, put three hundred condemned men
//   into the arena in gold cloaks to mock them (Historia Augusta, Hadrian 13.8–9, 17.11–12, 21.13). In AD 135 the Alans
//   came through the Caucasus, men said at Pharasmanes' bidding, until Arrian, governor of Cappadocia, turned them back
//   (Dio 69.15.1).
// - AD 175: Zanticus, king of the Iazyges, comes to Marcus as a suppliant with a hundred thousand captives to give back
//   and eight thousand horsemen to serve, five thousand five hundred of them sent to Britain; Marcus had meant to root
//   them out, but Avidius Cassius had risen in Syria (Dio 72.16–17).
// - AD 298: after Galerius has broken Narseh in Armenia, the king's envoy Apharban calls Rome and Persia the two eyes of
//   the world; Diocletian at Nisibis sends his secretary Sicorius Probus to the king in Media with the terms: five
//   provinces beyond the Tigris, the river for a frontier, the crowning of Iberia's king, and Nisibis the one market
//   between the empires, the only clause Narseh fought (Peter the Patrician, fragments 13–14).
// Round 442 gave the later starts theirs:
// - AD 70: at Alexandria, envoys of Vologaeses I offer Vespasian forty thousand Parthian horsemen; it was a fine and
//   happy thing to be courted with such help and to need none, and the king is thanked and told to send his envoys to
//   the Senate and to know that there is peace (Tacitus, Histories 4.51; Suetonius, Vespasian 6.4).
// - AD 92: Masyus, king of the Semnones, and Ganna, the virgin seer who spoke for the gods among the Germans after
//   Veleda, come to Domitian and go home honoured (Dio 67.5.3; Tacitus, Germania 8, 39; Statius, Silvae 1.4.89–90 for
//   Veleda a captive); Domitian killed a senator for an imperial horoscope and feared the hour foretold him (Suetonius,
//   Domitian 10.3, 14.1, 16–17).
// - AD 270: the envoys of the Juthungi, beaten on the Danube, find Aurelian on a high tribunal in purple, the army in
//   battle order and the eagles and the emperors' images behind him; they stand long silent, then ask for peace and the
//   old subsidies, and get neither (Dexippus, Scythica, fragment 6, whose speeches are the historian's own; the year, 270
//   or 271, is disputed). They came into
//   Italy, beat him near Placentia, and Rome got walls again (Historia Augusta, Aurelian 18.3–21.9; Zosimus 1.49).
// - AD 272: Zenobia, taken at the Euphrates on a racing camel, before Aurelian at Emesa: she knows him for an emperor
//   because he conquers (Historia Augusta, Thirty Tyrants 30.23); she blames her counsellors, and Longinus, her teacher of
//   Greek letters (Aurelian 30.3), "a living library and a walking museum" (Eunapius, Lives of the Sophists 456), dies
//   comforting those who weep for him (Zosimus 1.55–56). Palmyra rose in 273 and killed the six hundred archers Aurelian
//   had left there (Zosimus 1.60–61).
// - AD 325: Shapur II's envoys at Nicomedia; Constantine sends back richer gifts and a letter commending the Christians
//   of Persia to the king (Eusebius, Life of Constantine 4.8–13, which gives no year). Shapur later turned on them as the
//   Romans' friends, and Simeon, bishop of Seleucia-Ctesiphon, died with his clergy (Sozomen 2.9–10).
// Diegis' diadem (AD 89), Zenobia's triumph (274) and the Indian envoys (336) are told in Rome by engine/romeVisitors.ts,
// the Alans (75) and the Sarmatian exiles (334) in the House by engine/curiaGentium.ts.
//
// A man of twenty-five or more whom the reigning Caesar regards well (his opinion 20 or more, or his friendship) goes
// in his company: from Rome a senator; from a post, a man serving in the province where it happens, a knight too (the
// prefect of Egypt stood beside Vespasian at Alexandria; Velleius was a tribune on Gaius' island). Everyone else is told
// in a line. Envoys of a beaten people and a captive queen come while the war still burns (`duringWar`). Each is once in a game, in its year, while its people stand, its
// king reigns and its Caesar sits on the throne. The men met are written into the house's record of the world
// (engine/exteri.ts), and echoes keep what was done: Darius rides behind Caligula over the bridge at Baiae in AD 39,
// the Alans come in AD 135, Domitian dies as the seer said, the Juthungi come into Italy, Palmyra rises again, and Shapur
// turns on the Christians.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { atWarWithRome, foreignOf, rulerNow } from './foreignState';
import { reigningPrinceps } from './court';
import { isAmicus } from './amicusCaesaris';
import { caesarName } from './convivaCaesar';
import { knowExterus } from './exteri';
import { addOpinion, age, log, player, rankOf, shortName } from './util';
import { commandTitle } from './military';
import { clamp } from './rng';
import { liveMen } from './institorState';
import * as fx from './effects';

const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const den = (n: number): string => `${n.toLocaleString('en-US')} denarii`;

export interface Colloquium {
  id: string;
  year: number;
  /** the month it happens (0 January … 11 December) */
  month: number;
  /** the people across the river (a key of POWER_DEFS), which must stand and not be at war with Rome */
  power: string;
  /** the king who must reign there (rulerNow), where the data names him */
  ruler?: string;
  /** whose court's regard moves: "the Parthian court" */
  court: string;
  /** the Caesars (`hist` keys) one of whom must reign */
  caesar: string[];
  /** provinces whose governor or commander may come from his post */
  provinces: string[];
  /** the youngest a man on a post, a staff or a command in one of `provinces` may come at, where it is not COLQ.minAge
   *  (Round 451): a tribune of the eastern legions at eighteen stood among Vespasian's officers at Alexandria */
  postAge?: number;
  /** what else must be true in this game's history (Trajan took Ctesiphon, for Osroes' daughter) */
  needs?: (s: GameState) => boolean;
  /** a meeting at the end of a fight (envoys of a beaten people, a captive queen): it may come while a war with the
   *  people still burns */
  duringWar?: boolean;
  /** the line everyone else hears */
  away: string;
  /** a line of the world's news (data/foreignNews.ts) that tells the same day: once the summit is held or told, that
   *  line is kept as heard (flags fn_<id>) and not told again (R514) */
  tells?: string;
}

/** Trajan took Ctesiphon in this game's war (data/histwars.ts parthia2), and with it Osroes' daughter and the Arsacid
 *  throne (Historia Augusta, Hadrian 13.8): without it Hadrian has nothing to give back. */
export const trajanTook = (s: GameState): boolean => s.sflags.hwc_parthia2_ctesiphon === 'won';

export const COLLOQUIA: Colloquium[] = [
  // Velleius 2.101–102
  { id: 'colq_island', year: 2, month: 4, power: 'parthia', ruler: 'Phraataces', court: 'the Parthian court', caesar: ['octavian'], provinces: ['syria'],
    away: 'On an island in the Euphrates, Gaius Caesar has met the young King of Kings Phraataces, each with an equal retinue and the two armies watching from the banks. The king has given up Armenia, and told Gaius which of his friends took the kings\' gold: Marcus Lollius, who took the most, was dead within days.' },
  // Suetonius, Gaius 14.3; Dio 59.27.3; Josephus, Antiquities 18.101–105
  { id: 'colq_bridge', year: 37, month: 6, power: 'parthia', ruler: 'Artabanus II', court: 'the Parthian court', caesar: ['caligula', 'tiberius_c'], provinces: ['syria'],
    away: 'On a bridge of boats over the Euphrates, Lucius Vitellius, legate of Syria, has met Artabanus, King of Kings. The king did homage to the eagles and to the images of the Caesars and gave his son Darius as a hostage, and Herod Antipas, who feasted them both on the bridge, got his own report to Caesar before the legate\'s.' },
  // Tacitus, Histories 4.51; Suetonius, Vespasian 6.4. Vespasian's officers were the men of the eastern armies: a
  // senator's son served as a legion's tribune from the start of his service (Suetonius, Augustus 38.2), Agricola at
  // about twenty (Tacitus, Agricola 5), so a tribune of eighteen on a staff in Syria (and Judaea, which answers to it in
  // the game) or Egypt may come (Round 451; the AD 68 start's way there: engine/postings.ts tribune_vespasian)
  { id: 'colq_alexandria', year: 70, month: 1, power: 'parthia', ruler: 'Vologaeses I', court: 'the Parthian court', caesar: ['vespasian'], provinces: ['aegyptus', 'syria'], postAge: 18,
    away: 'At Alexandria, envoys of Vologaeses, King of Kings, have offered Vespasian forty thousand Parthian horsemen. He has thanked the king, told him to send his envoys to the Senate, and to know that there is peace.' },
  // Dio 67.5.3, who gives no year (after the Chatti war of AD 83; some put it in 86): the game sets it beside the Lugians'
  // embassy of 92 (67.5.2). Tacitus, Germania 8 and 39; Statius, Silvae 1.4.89–90 (Veleda a captive)
  { id: 'colq_ganna', year: 92, month: 5, power: 'germans', court: 'the Semnones', caesar: ['domitian'], provinces: [],
    away: 'Masyus, king of the Semnones, and Ganna, the virgin who speaks for the gods among the Germans since Veleda was taken, have come to Domitian. He has received them with honour and sent them home.' },
  // Historia Augusta, Hadrian 12.8
  { id: 'colq_osroes', year: 123, month: 5, power: 'parthia', ruler: 'Osroes', court: 'the Parthian court', caesar: ['hadrian'], provinces: ['syria'], needs: trajanTook,
    away: 'The Parthians were arming on the Euphrates, but Hadrian has gone east in haste and talked with King Osroes face to face, and the war that was only in the preparing goes no further.' },
  // Historia Augusta, Hadrian 13.8–9, 17.11–12, 21.13
  { id: 'colq_kings', year: 129, month: 6, power: 'caucasus', ruler: 'Pharasmanes II', court: 'the Iberian court', caesar: ['hadrian'], provinces: ['syria'], needs: (s) => trajanTook(s) && !atWarWithRome(s, 'parthia'),
    away: 'Hadrian has called the kings and princes of the East to Cappadocia to be his friends, and sent home to Parthia the daughter Trajan took from King Osroes. Pharasmanes of Iberia would not come; he sent presents instead, cloaks of gold among them, and Hadrian is said to be planning a use for them.' },
  // Dio 72.16–17
  { id: 'colq_zanticus', year: 175, month: 4, power: 'sarmatians', ruler: 'Zanticus', court: 'the Iazyges', caesar: ['marcus'], provinces: ['pannonia', 'moesia'],
    away: 'Zanticus, king of the Iazyges, has come into Marcus\' camp on the Danube as a suppliant. He gives back a hundred thousand Roman captives and sends eight thousand horsemen to serve Rome, and Marcus, with Avidius Cassius risen in Syria, has taken his terms.' },
  // Dexippus, Scythica, fragment 6 (the year, 270 or 271, is disputed)
  { id: 'colq_juthungi', year: 270, month: 10, power: 'germans', court: 'the Juthungi', caesar: ['aurelian'], provinces: ['pannonia', 'moesia'], duringWar: true,
    away: 'Beaten on the Danube, the Juthungi have sent envoys to Aurelian to ask for peace, and for the gold Rome used to pay them. He received them on a high tribunal in purple, the whole army drawn up round him, and sent them home with neither.' },
  // Zosimus 1.55–56; Historia Augusta, Thirty Tyrants 30.23, Aurelian 30.3; Eunapius, Lives of the Sophists 456
  { id: 'colq_emesa', year: 272, month: 7, power: 'palmyra', ruler: 'Zenobia', court: 'the Palmyrene court', caesar: ['aurelian'], provinces: ['syria', 'aegyptus'], duringWar: true, tells: 'palmyra_falls',
    away: 'Palmyra has opened its gates to the legions. Zenobia, who called herself Augusta and held the East from Egypt to Ancyra, fled for the Euphrates, was taken at the river, and has been brought before Aurelian at Emesa. She laid the blame on her counsellors, and Cassius Longinus, the great critic, has been put to death; she is kept for Caesar\'s triumph.' },
  // Peter the Patrician, fragments 13–14
  { id: 'colq_nisibis', year: 298, month: 9, power: 'persia', ruler: 'Narseh', court: 'the Persian court', caesar: ['diocletian', 'diocletian_r'], provinces: ['syria'],
    away: 'At Nisibis, Diocletian has made peace with King Narseh. The Persians give up five provinces beyond the Tigris, the river is the frontier, Rome crowns the king of Iberia, and all trade between the two empires is to pass through Nisibis. Narseh gets back his wives and children.' },
  // Eusebius, Life of Constantine 4.8–13 (no year is given: after the victory over Licinius in 324)
  { id: 'colq_persae', year: 325, month: 2, power: 'persia', ruler: 'Shapur II', court: 'the Persian court', caesar: ['constantine'], provinces: ['syria'],
    away: 'Envoys of Shapur, King of Kings, have come to Constantine at Nicomedia with gifts and words of friendship. Caesar has sent back gifts far richer, and a letter in his own hand commending to the king the Christians who live in Persia.' },
];

/** The odds and effects (the hints read these). */
export const COLQ = {
  favour: 20, minAge: 25,
  // the island, AD 2
  isPlaceDig: 3, isPlaceRegard: -3,
  isGift: 20000, isGiftRegard: 10, isGiftOdds: 0.3, isGiftDig: -8, isGiftCaesar: -15,
  isTermsDc: 14, isTermsDig: 4, isTermsCaesar: 8, isTermsFailDig: -2, isTermsRegard: -5,
  // the bridge, AD 37
  brRaceDc: 13, brRaceCaesar: 8, brRaceDig: 3, brRaceFailDig: -3,
  brLeaveDig: 2,
  brBoyCost: 2000, brBoyRegard: 8, brBoyCaesar: 3,
  // Osroes, AD 123
  osDaughterRegard: 10, osDaughterCaesar: -3,
  osPromiseCaesar: 6, osPromiseRegard: -3,
  // the kings in Cappadocia, AD 129
  kgGiftsCaesar: 3, kgGiftsRegard: 8,
  kgMockCaesar: 6, kgMockRegard: -10,
  kgGatesDc: 14, kgGatesCaesar: 4, kgGatesRegard: 10, kgGatesFailCaesar: -4,
  // Zanticus, AD 175
  zaTermsCaesar: 5, zaTermsRegard: 8,
  zaFinishDig: 2, zaFinishCaesar: -4, zaFinishRegard: -10,
  zaCountDc: 13, zaCountDig: 3, zaCountCaesar: 4,
  // Nisibis, AD 298
  niHoldCaesar: 6, niHoldDig: 2, niHoldRegard: -8,
  niMarketRegard: 8, niMarketCaesar: -6,
  niEyesDc: 15, niEyesDig: 4, niEyesCaesar: 4, niEyesFailDig: -2, niEyesRegard: -4,
  // Alexandria, AD 70
  alHorseCaesar: -5, alHorseRegard: 8,
  alSenateCaesar: 5, alSenateRegard: 3,
  alAlansDc: 13, alAlansDig: 3, alAlansCaesar: 3, alAlansFailDig: -1,
  // Masyus and Ganna, AD 92
  gaAskOdds: 0.5, gaAskGood: 4, gaAskBad: -10, gaAskStress: 3,
  gaGift: 3000, gaGiftRegard: 8,
  gaAwayCaesar: 2,
  // the Juthungi, AD 270
  juStandDig: 2, juStandCaesar: 3,
  juPayCaesar: -6, juPayRegard: 8,
  juReadDc: 13, juReadCaesar: 4, juReadDig: 2,
  // Emesa, AD 272
  emLonginusDig: 3, emLonginusCaesar: -2, emLonginusMore: -8, emLonginusRisk: 0.35,
  emTriumphCaesar: 5,
  emAskDc: 14, emAskCaesar: 4, emAskDig: 3, emAskFailDig: -1,
  // Shapur's envoys, AD 325
  peGiftsCaesar: 4, peGiftsRegard: 6,
  peWarnCaesar: -5, peWarnDig: 2,
  peAskDc: 13, peAskDig: 3, peAskCaesar: 3, peAskFailDig: -1,
} as const;

const colOf = (id: string): Colloquium => COLLOQUIA.find((c) => c.id === id)!;

/** The summit can happen this year: its people stand and are not at war with Rome, its king reigns, and its Caesar
 *  sits on the throne (never when the player is Caesar himself). */
export function holds(s: GameState, c: Colloquium): boolean {
  const def = POWER_DEFS[c.power];
  if (!def || !powerExists(def, s.year) || s.foreign?.[c.power]?.gone || (!c.duringWar && atWarWithRome(s, c.power))) return false;
  if (c.ruler && rulerNow(s, c.power) !== c.ruler) return false;
  if (c.needs && !c.needs(s)) return false;
  const pr = reigningPrinceps(s);
  return !!pr?.hist && c.caesar.includes(pr.hist);
}

/** The player goes in Caesar's company: a man of 25 or more, not in exile, whom Caesar regards well (opinion 20 or
 *  more, or his friendship). From Rome only a senator goes; a man serving in the province where it happens may come from
 *  his post, a knight too (the prefect of Egypt stood beside Vespasian at Alexandria), and from the meeting's `postAge`
 *  where it has one; a man on any other post may not. */
export function canGo(s: GameState, c: Colloquium): boolean {
  return withCaesar(s, c.provinces, c.postAge) || !!ON_LEG.at?.(s, c.id);
}
/** Round 490: the player rides on a leg of Caesar's road that lists this day among its stops (data/itinera.ts `met`), as
 *  a young man in a kinsman's train who could not have been asked from Rome. Filled by engine/comitatusDuces.ts: a hook
 *  rather than an import, since engine/comitatus.ts reads this module. */
export const ON_LEG: { at?: (s: GameState, id: string) => boolean } = {};

/** In Caesar's company on a journey through these provinces, by the rule canGo states (hierosolyma.ts uses it for
 *  Hadrian at Jerusalem). `postAge`: the youngest a man serving in one of them may come at (COLQ.minAge without it). */
export function withCaesar(s: GameState, provinces: readonly string[], postAge: number = COLQ.minAge): boolean {
  const pc = player(s);
  const p = s.player;
  const onPost = !!(p.command || p.post || p.staffPost);
  const here = p.command?.province ?? p.post?.province ?? p.staffPost?.province;
  const near = onPost && !!here && provinces.includes(here);
  if (!pc.alive || pc.exiled || age(s, pc) < (near ? Math.min(postAge, COLQ.minAge) : COLQ.minAge) || rankOf(s, pc) < 1) return false;
  const pr = reigningPrinceps(s);
  if (!pr || !(pr.opinion >= COLQ.favour || isAmicus(s))) return false;
  if (onPost) return near;
  // a magistrate keeps the city for his year, and a man in the whitened toga keeps the Campus
  if (pc.currentOffice || p.candidacy) return false;
  return rankOf(s, pc) >= 2;
}

const stillOn = (id: string) => (s: GameState): boolean => holds(s, colOf(id)) && canGo(s, colOf(id));

/** The player governs Syria himself in the year of the bridge (AD 37): the peace on the Euphrates is his to make, as it
 *  was Vitellius' (Josephus, Antiquities 18.101–105), and he is there whatever Caesar thinks of him (R465). */
export const govSyria = (s: GameState): boolean => s.player.command?.province === 'syria' && player(s).alive && !player(s).exiled;
/** His office, as the game names it ("the Princeps' legate (legatus Augusti pro praetore)"). */
const syriaTitle = (s: GameState): string => {
  const cmd = s.player.command;
  return commandTitle(s, 'consul', 'syria', { imperial: !!cmd?.imperial, extraordinary: !!cmd?.extraordinary });
};
/** The summit comes to him as a scene: in Caesar's company (canGo), or as the governor of Syria at the bridge. */
const goes = (s: GameState, c: Colloquium): boolean => canGo(s, c) || (c.id === 'colq_bridge' && govSyria(s));

// ————— the words and the effects —————

/** The Caesars of the third and fourth centuries, whom the dinner table never needed. */
const LATER: Record<string, string> = { valerian: 'Valerian', gallienus: 'Gallienus', claudius_g: 'Claudius', aurelian: 'Aurelian', tacitus_e: 'Tacitus', florian: 'Florian', probus: 'Probus', carus: 'Carus', carinus: 'Carinus', diocletian: 'Diocletian', diocletian_r: 'Diocletian', constantine: 'Constantine' };
/** "Hadrian", "Aurelian". */
function caesarOf(s: GameState): { pr?: Person; name: string } {
  const pr = reigningPrinceps(s);
  return { pr, name: (pr?.hist && LATER[pr.hist]) || caesarName(s, pr) };
}
const poss = (name: string) => (name.endsWith('s') ? `${name}'` : `${name}'s`);
/** A count with the minus sign: "(0 → −3)". */
const num = (n: number): string => (n < 0 ? `−${-n}` : `${n}`);
/** Osroes' daughter at Hadrian's meeting of the kings (Historia Augusta, Hadrian 13.8): back to her father with a promise
 *  of the throne while he reigns; home to Parthia under the king who reigns instead, the golden throne kept in Rome (it was
 *  never returned: Historia Augusta, Antoninus Pius 9.7). */
function daughterLine(s: GameState): string {
  const r = rulerNow(s, 'parthia');
  if (r === 'Osroes') return 'King Osroes of Parthia is sent back the daughter Trajan took, with a promise of the throne.';
  return `The daughter Trajan took from Osroes is sent home to Parthia, where ${r ?? 'another king'} reigns now; the golden throne stays in Rome.`;
}

function caesarOp(s: GameState, d: number): string {
  const { pr, name } = caesarOf(s);
  if (!pr || d === 0) return '';
  const before = pr.opinion;
  addOpinion(pr, d, 'what you did when he met a king');
  return `${poss(name)} opinion of you ${sg(pr.opinion - before)}`;
}
const caesarHint = (s: GameState, d: number): string => `${poss(caesarOf(s).name)} opinion of you ${sg(d)}`;

/** The court's regard for you moves, while its people stand: the words, with the value before and after. */
function regard(s: GameState, c: Colloquium, d: number): string {
  const def = POWER_DEFS[c.power];
  if (!def || !powerExists(def, s.year) || s.foreign?.[c.power]?.gone) return '';
  const f = foreignOf(s, c.power);
  const before = Math.round(f.you ?? 0);
  f.you = clamp(before + d, -100, 100);
  return `${cap(poss(c.court))} regard for you ${sg(f.you - before)} (${num(before)} → ${num(f.you)})`;
}
const regardHint = (s: GameState, c: Colloquium, d: number): string => {
  const now = Math.round(s.foreign?.[c.power]?.you ?? 0);
  return `${poss(c.court)} regard for you ${sg(d)} (${num(now)} → ${num(clamp(now + d, -100, 100))})`;
};
const cap = (t: string) => t.replace(/^./, (x) => x.toUpperCase());
const joinHint = (...parts: string[]) => cap(parts.filter(Boolean).join('; ')) || 'Nothing changes';

/** What the house did, kept as "choice|personId" so an echo is told only to the man who did it, or in his name to his house. */
const did = (s: GameState, key: string, choice: string): void => { s.sflags[key] = `${choice}|${s.playerId}`; };
function doer(s: GameState, key: string): { choice: string; who: string } | undefined {
  const [choice, id] = (s.sflags[key] ?? '').split('|');
  if (!choice || !id) return undefined;
  if (id === s.playerId) return { choice, who: 'You' };
  const p = s.people[id];
  return p && p.familyId === player(s).familyId ? { choice, who: `${shortName(p)} of your house` } : undefined;
}

const C = COLQ;
const isl = colOf('colq_island');
const brg = colOf('colq_bridge');
const osr = colOf('colq_osroes');
const kgs = colOf('colq_kings');
const zan = colOf('colq_zanticus');
const nis = colOf('colq_nisibis');
const ale = colOf('colq_alexandria');
const gan = colOf('colq_ganna');
const jut = colOf('colq_juthungi');
const per = colOf('colq_persae');

const EV: Record<string, EventDef> = {
  colq_island: {
    id: 'colq_island', image: '⛵', title: () => 'The Island in the Euphrates', valid: stillOn('colq_island'),
    text: (s) => `Gaius Caesar, ${poss(caesarOf(s).name)} grandson and heir, is twenty-one and holds the whole East with power over every governor in it, and the young King of Kings Phraataces has agreed to meet him on an island in the Euphrates. You are among the companions chosen to guide the young man, with Marcus Lollius, who chose most of the rest. The Roman army stands on one bank and the Parthian on the other in equal numbers; the princes cross to the island with equal retinues; the king dines first with Gaius on the Roman bank, and then Gaius with the king on his.\n\nBetween the courses a chamberlain of the king comes to your couch with a small chest and a smile. The King of Kings, he says, honours the friends of Caesar.`,
    options: [
      { label: 'Send the chamberlain away, and keep your place.', hint: (s) => joinHint(`Dignitas ${sg(C.isPlaceDig)}`, regardHint(s, isl, C.isPlaceRegard)),
        effect: (s) => {
          knowExterus(s, 'parthia', 'Phraataces', 'king', { note: 'met Gaius Caesar on the Euphrates island; you sent his gold back' });
          return fx.join('You thank him and send the chest back unopened. The chamberlain bows as if nothing had happened, which at the Parthian court is how a slight is remembered. At the second dinner the king tells Gaius which of his friends took the kings\' gold, and Marcus Lollius, who took the most, is dead within days. Your name is not on the list', fx.dignitas(s, C.isPlaceDig), regard(s, isl, C.isPlaceRegard));
        } },
      { label: 'Take the chest: kings give, and Lollius takes more.', hint: (s) => joinHint(`+${den(C.isGift)}`, regardHint(s, isl, C.isGiftRegard), `but a ${pct(C.isGiftOdds)} chance the king names you to Gaius with Lollius (then Dignitas ${sg(C.isGiftDig)} and ${caesarHint(s, C.isGiftCaesar)})`),
        effect: (s) => {
          const named = fx.roll(s, C.isGiftOdds);
          knowExterus(s, 'parthia', 'Phraataces', 'king', { note: named ? 'met Gaius Caesar on the Euphrates island, and named you among those who took his gold' : 'met Gaius Caesar on the Euphrates island; you took his gold' });
          const got = fx.money(s, C.isGift);
          const reg = regard(s, isl, C.isGiftRegard);
          if (named) {
            return fx.join(`The chest holds ${den(C.isGift)} in gold. At the second dinner Phraataces tells Gaius which of his friends took the kings' gold, and your name is on the list below Lollius'. Lollius is dead within days. You keep your life and the gold, but Gaius will not look at you, and ${caesarOf(s).name} hears everything`, got, reg, fx.dignitas(s, C.isGiftDig), caesarOp(s, C.isGiftCaesar));
          }
          return fx.join(`The chest holds ${den(C.isGift)} in gold. At the second dinner the king tells Gaius which of his friends took the kings' gold, and Lollius is dead within days; your name, for whatever reason, is not on the list. Across the river the chamberlain smiles at you`, got, reg);
        } },
      { label: 'Tell the king\'s men what Rome expects in Armenia.', hint: (s) => joinHint(`Oratory check (${pct(fx.checkChance(s, 'oratory', C.isTermsDc))}): Dignitas ${sg(C.isTermsDig)} and ${caesarHint(s, C.isTermsCaesar)}, or Dignitas ${sg(C.isTermsFailDig)}`, `either way ${regardHint(s, isl, C.isTermsRegard)}`),
        effect: (s) => {
          knowExterus(s, 'parthia', 'Phraataces', 'king', { note: 'met Gaius Caesar on the Euphrates island, where you spoke for Armenia' });
          const opening = 'You tell the chamberlain, loudly enough for the king\'s interpreters, that the crown of Armenia is Rome\'s to give, and that the king\'s four half-brothers are living very comfortably in Rome';
          if (fx.roll(s, fx.checkChance(s, 'oratory', C.isTermsDc))) {
            return fx.join(`${opening}. At the second dinner Phraataces gives up Armenia. Gaius thanks you in front of the companions, and the story reaches ${caesarOf(s).name} with your name in it`, fx.dignitas(s, C.isTermsDig), caesarOp(s, C.isTermsCaesar), regard(s, isl, C.isTermsRegard));
          }
          return fx.join(`${opening}. Gaius flushes: it was his to say, not yours, and Lollius makes sure he remembers it. The king gives up Armenia all the same`, fx.dignitas(s, C.isTermsFailDig), regard(s, isl, C.isTermsRegard));
        } },
    ],
  },

  colq_bridge: {
    id: 'colq_bridge', image: '🌊', title: () => 'The Bridge of Boats', valid: (s) => holds(s, brg) && goes(s, brg),
    // the governor of Syria makes the peace himself: the scene names his own office, not Vitellius'
    text: (s) => (govSyria(s)
      ? `As ${syriaTitle(s)} in Syria, you have done what years of war in Armenia could not. Artabanus, King of Kings, who once wrote to Tiberius telling him to kill himself, has come to the Euphrates to make his peace with you. A bridge of boats spans the river, and you and the king meet at its middle, each with a guard. On the Roman bank the king does homage to your eagles and standards and to the images of the Caesars, and he hands over his son Darius as a hostage. Herod Antipas, who rules Galilee for Rome, has pitched a pavilion on the bridge and feasts you both.\n\nAs the feast ends you see Antipas\' courier saddling a horse for the coast. The tetrarch means to be first with your news.`
      : 'Lucius Vitellius, legate of Syria, has done what years of war in Armenia could not. Artabanus, King of Kings, who once wrote to Tiberius telling him to kill himself, has come to the Euphrates to make his peace. A bridge of boats spans the river, and the king and the legate meet at its middle, each with a guard. On the Roman bank the king does homage to the eagles and the standards and to the images of the Caesars, and he hands over his son Darius as a hostage. Herod Antipas, who rules Galilee for Rome, has pitched a pavilion on the bridge and feasts them both.\n\nYou came east on Caesar\'s business and stand among Vitellius\' companions. As the feast ends you see Antipas\' courier saddling a horse for the coast.'),
    options: [
      { label: 'Get your own letter to Caesar first.', labelFn: (s) => (govSyria(s) ? 'Get your own dispatch to Caesar before the tetrarch\'s letter.' : 'Get your own letter to Caesar first.'),
        hint: (s) => joinHint(`Intrigue check (${pct(fx.checkChance(s, 'intrigue', C.brRaceDc))}): your ${govSyria(s) ? 'dispatch' : 'letter'} is first, ${caesarHint(s, C.brRaceCaesar)} and Dignitas ${sg(C.brRaceDig)}`, govSyria(s) ? `or Antipas' is, and Caesar has heard your peace from him (Dignitas ${sg(C.brRaceFailDig)})` : `or Antipas' is, and Vitellius blames you for the race (Dignitas ${sg(C.brRaceFailDig)})`),
        effect: (s) => {
          const gov = govSyria(s);
          knowExterus(s, 'parthia', 'Artabanus II', 'king', { note: gov ? 'made his peace with Rome on the Euphrates bridge, with you as governor of Syria' : 'made his peace with Rome on the Euphrates bridge' });
          if (gov) {
            if (fx.roll(s, fx.checkChance(s, 'intrigue', C.brRaceDc))) {
              return fx.join(`You write your dispatch at the feast and send it by the fastest rider of the Syrian post, through the night. It is in ${poss(caesarOf(s).name)} hands a day before Antipas' letter, and the peace Rome hears of first is yours, in your own words`, caesarOp(s, C.brRaceCaesar), fx.dignitas(s, C.brRaceDig));
            }
            return fx.join('Your rider is fast, but Antipas\' is faster and left first. Caesar writes back that he has heard it all already, from the tetrarch, and you never forgive Antipas', fx.dignitas(s, C.brRaceFailDig));
          }
          if (fx.roll(s, fx.checkChance(s, 'intrigue', C.brRaceDc))) {
            return fx.join(`You write it all down at the feast and pay a man of the Syrian post to ride through the night. Your letter is in ${poss(caesarOf(s).name)} hands a day before Antipas', with the legate's name honoured in it, and Vitellius hears that you did not forget him`, caesarOp(s, C.brRaceCaesar), fx.dignitas(s, C.brRaceDig));
          }
          return fx.join('Your rider is fast, but Antipas\' is faster and left first. Caesar writes back to Vitellius that he has heard it all already; Vitellius learns that two men raced him to his own news, and he never forgives either', fx.dignitas(s, C.brRaceFailDig));
        } },
      { label: 'Leave the news to Vitellius: it is his peace.', labelFn: (s) => (govSyria(s) ? 'Let the tetrarch\'s courier ride: the peace is yours, whoever tells it.' : 'Leave the news to Vitellius: it is his peace.'), hint: () => `Dignitas ${sg(C.brLeaveDig)}`,
        effect: (s) => {
          if (govSyria(s)) {
            knowExterus(s, 'parthia', 'Artabanus II', 'king', { note: 'made his peace with Rome on the Euphrates bridge, with you as governor of Syria' });
            return fx.join('You let Antipas\' man ride and write your own dispatch in the morning. His letter is in Caesar\'s hands days before yours, and Caesar writes that he has heard it all already; but the eagles the king bowed to were yours, and the army in Syria knows it', fx.dignitas(s, C.brLeaveDig));
          }
          knowExterus(s, 'parthia', 'Artabanus II', 'king', { note: 'made his peace with Rome on the Euphrates bridge' });
          return fx.join('You let the legate write his own dispatch. Antipas\' courier is in Caesar\'s hands days before it, and Caesar writes to Vitellius that he has heard it all already. Vitellius never forgives Antipas, and he remembers who stood by him', fx.dignitas(s, C.brLeaveDig));
        } },
      { label: 'Take charge of the boy Darius on the road to Rome.', labelFn: (s) => (govSyria(s) ? 'Send the boy Darius to Rome under an escort of your own choosing.' : 'Take charge of the boy Darius on the road to Rome.'),
        hint: (s) => joinHint(`−${den(C.brBoyCost)} for his household on the road`, regardHint(s, brg, C.brBoyRegard), caesarHint(s, C.brBoyCaesar)),
        effect: (s) => {
          const gov = govSyria(s);
          knowExterus(s, 'parthia', 'Artabanus II', 'king', { note: gov ? 'made his peace on the Euphrates bridge and gave you his son to send to Rome' : 'made his peace on the Euphrates bridge and gave you his son to bring to Rome' });
          knowExterus(s, 'parthia', 'Darius', 'hostage', { note: gov ? 'handed over as a hostage on the Euphrates bridge; you sent him to Rome' : 'handed over as a hostage on the Euphrates bridge; you brought him to Rome' });
          did(s, 'colqDarius', 'took');
          if (gov) return fx.join('The boy is perhaps twelve, and has never been out of sight of his father\'s guards. You choose his escort from your own staff, find him a tutor who speaks Greek and a horse at Antioch, and send him to Rome by the land road, where Caesar receives him as a guest. His father\'s court hears how he was treated', fx.money(s, -C.brBoyCost), regard(s, brg, C.brBoyRegard), caesarOp(s, C.brBoyCaesar));
          return fx.join('The boy is perhaps twelve, and has never been out of sight of his father\'s guards. You find him a tutor who speaks Greek, buy him a horse at Antioch, and bring him to Rome by the land road, where Caesar receives him as a guest. His father\'s court hears how he was treated', fx.money(s, -C.brBoyCost), regard(s, brg, C.brBoyRegard), caesarOp(s, C.brBoyCaesar));
        } },
    ],
  },

  colq_osroes: {
    id: 'colq_osroes', image: '🤝', title: () => 'Hadrian on the Euphrates', valid: stillOn('colq_osroes'),
    text: (s) => `Six years ago ${caesarOf(s).name} gave back everything Trajan had taken beyond the Euphrates, and now the Parthians are arming again. King Osroes wants more than land: Trajan carried off his daughter and the golden throne of the Arsacids, and both are still in Rome. ${caesarOf(s).name} has come east himself, fast, to talk to the king face to face on the river before anyone draws a sword. You ride in his company, and on the evening before the meeting he asks what you would give the king.`,
    options: [
      { label: 'Give back the daughter: a father remembers that.', hint: (s) => joinHint(regardHint(s, osr, C.osDaughterRegard), `${caesarHint(s, C.osDaughterCaesar)} (he likes advice only when he has asked for it, and he asked for less)`),
        effect: (s) => {
          knowExterus(s, 'parthia', 'Osroes', 'king', { note: 'talked with Hadrian on the Euphrates; you spoke for his daughter' });
          did(s, 'colqDaughter', 'y');
          return fx.join(`${caesarOf(s).name} hears you out and says nothing, which with him can mean anything. On the river he tells the king his daughter will come home, and the throne after her. The war that was only in the preparing goes no further, and the king's men ask the name of the companion who spoke for her`, regard(s, osr, C.osDaughterRegard), caesarOp(s, C.osDaughterCaesar));
        } },
      { label: 'Promise much, and give nothing yet.', hint: (s) => joinHint(caesarHint(s, C.osPromiseCaesar), regardHint(s, osr, C.osPromiseRegard)),
        effect: (s) => {
          knowExterus(s, 'parthia', 'Osroes', 'king', { note: 'talked with Hadrian on the Euphrates' });
          return fx.join(`${caesarOf(s).name} smiles: it is what he meant to do. On the river he promises the king his daughter and his throne, someday, and the king takes the promise because he must. The war that was only in the preparing goes no further`, caesarOp(s, C.osPromiseCaesar), regard(s, osr, C.osPromiseRegard));
        } },
      { label: 'Say nothing, and watch him work.', hint: () => 'Nothing changes',
        effect: (s) => {
          knowExterus(s, 'parthia', 'Osroes', 'king', { note: 'talked with Hadrian on the Euphrates' });
          return `${caesarOf(s).name} needs no one. He talks with the king for most of a day through two interpreters, and corrects them both. The war that was only in the preparing goes no further.`;
        } },
    ],
  },

  colq_kings: {
    id: 'colq_kings', image: '👑', title: () => 'The King Who Would Not Come', valid: stillOn('colq_kings'),
    text: (s) => `${caesarOf(s).name} is in Cappadocia and has invited the kings and princes of the East to come and be his friends. Most come. ${daughterLine(s)} But Pharasmanes, king of the Iberians under the Caucasus, does not come. He sends a train of presents instead, and among them cloaks of cloth of gold.\n\n${caesarOf(s).name} turns one of the cloaks over in his hands and asks his companions what a king who will not come is owed.`,
    options: [
      { label: 'Gifts bigger than his: an elephant, and fifty men.', hint: (s) => joinHint(caesarHint(s, C.kgGiftsCaesar), regardHint(s, kgs, C.kgGiftsRegard)),
        effect: (s) => {
          knowExterus(s, 'caucasus', 'Pharasmanes II', 'king', { note: 'would not come to Hadrian in Cappadocia; you spoke for gifts' });
          did(s, 'colqCloaks', 'gifts');
          return fx.join(`${caesarOf(s).name} likes it: a king who is outgiven is a king who owes. An elephant goes north to the Caucasus with a guard of fifty men, and Pharasmanes is told whose idea it was`, caesarOp(s, C.kgGiftsCaesar), regard(s, kgs, C.kgGiftsRegard));
        } },
      { label: 'Mock the gifts: dress the condemned in them.', hint: (s) => joinHint(caesarHint(s, C.kgMockCaesar), regardHint(s, kgs, C.kgMockRegard)),
        effect: (s) => {
          knowExterus(s, 'caucasus', 'Pharasmanes II', 'king', { note: 'would not come to Hadrian in Cappadocia; his gold cloaks went into the arena on your word' });
          did(s, 'colqCloaks', 'mock');
          return fx.join(`${caesarOf(s).name} laughs out loud, which few have seen. At the next games three hundred condemned men go into the arena in Pharasmanes' gold cloaks, and the king hears of it in Harmozica, and whose idea it was`, caesarOp(s, C.kgMockCaesar), regard(s, kgs, C.kgMockRegard));
        } },
      { label: 'Say he holds the Caucasus gates, and is worth his pride.', hint: (s) => joinHint(`Oratory check (${pct(fx.checkChance(s, 'oratory', C.kgGatesDc))}): ${caesarHint(s, C.kgGatesCaesar)} and ${regardHint(s, kgs, C.kgGatesRegard)}, or ${caesarHint(s, C.kgGatesFailCaesar)}`),
        effect: (s) => {
          knowExterus(s, 'caucasus', 'Pharasmanes II', 'king', { note: 'would not come to Hadrian in Cappadocia; you spoke for him' });
          did(s, 'colqCloaks', 'gates');
          if (fx.roll(s, fx.checkChance(s, 'oratory', C.kgGatesDc))) {
            return fx.join(`Behind Pharasmanes, you say, are the passes through the Caucasus, and behind the passes the Alans; a proud king who keeps them shut is worth ten humble ones who do not. ${caesarOf(s).name} looks at you a long while, and folds the cloak`, caesarOp(s, C.kgGatesCaesar), regard(s, kgs, C.kgGatesRegard));
          }
          return fx.join(`${caesarOf(s).name} hears you out and asks whether you have been paid in cloaks too. The companions laugh, and you do not`, caesarOp(s, C.kgGatesFailCaesar));
        } },
    ],
  },

  colq_zanticus: {
    id: 'colq_zanticus', image: '🐎', title: () => 'The King of the Iazyges', valid: stillOn('colq_zanticus'),
    text: (s) => `For three years ${caesarOf(s).name} has fought the Iazyges on the frozen Danube and on their own plains, and he swore he would root them out. Now Zanticus, their king, comes into the camp as a suppliant. He offers to give back a hundred thousand Roman captives, and eight thousand horsemen to serve in Caesar's armies. But word has come from Syria that Avidius Cassius has proclaimed himself emperor, and ${caesarOf(s).name} asks his council whether to take the king's terms or finish the war.`,
    options: [
      { label: 'Take the terms: Cassius matters more.', hint: (s) => joinHint(caesarHint(s, C.zaTermsCaesar), regardHint(s, zan, C.zaTermsRegard)),
        effect: (s) => {
          knowExterus(s, 'sarmatians', 'Zanticus', 'king', { note: 'came to Marcus as a suppliant on the Danube; you spoke for his terms' });
          return fx.join(`${caesarOf(s).name} nods: he had come to the same place by himself, and is glad of company in it. The captives come home in their thousands, the eight thousand horsemen ride in, and five thousand five hundred of them are sent as far as Britain`, caesarOp(s, C.zaTermsCaesar), regard(s, zan, C.zaTermsRegard));
        } },
      { label: 'Finish them: Caesar swore it.', hint: (s) => joinHint(`Dignitas ${sg(C.zaFinishDig)}`, `${caesarHint(s, C.zaFinishCaesar)} (he has already decided)`, regardHint(s, zan, C.zaFinishRegard)),
        effect: (s) => {
          knowExterus(s, 'sarmatians', 'Zanticus', 'king', { note: 'came to Marcus as a suppliant on the Danube; you asked for his people to be rooted out' });
          return fx.join(`The hard men of the council nod with you. ${caesarOf(s).name} takes the terms anyway, because Cassius holds Syria and Egypt, and the Iazyges remember the Roman who wanted them rooted out`, fx.dignitas(s, C.zaFinishDig), caesarOp(s, C.zaFinishCaesar), regard(s, zan, C.zaFinishRegard));
        } },
      { label: 'Ask to count the captives before the horsemen ride.', hint: (s) => joinHint(`Stewardship check (${pct(fx.checkChance(s, 'stewardship', C.zaCountDc))}): more of them come home, Dignitas ${sg(C.zaCountDig)} and ${caesarHint(s, C.zaCountCaesar)}`, 'or the count is lost in the hurry, and nothing changes'),
        effect: (s) => {
          knowExterus(s, 'sarmatians', 'Zanticus', 'king', { note: 'came to Marcus as a suppliant on the Danube' });
          if (fx.roll(s, fx.checkChance(s, 'stewardship', C.zaCountDc))) {
            return fx.join(`You sit by the river with three clerks and the tribes' headmen for nine days. Many thousands more come out of the steppe than the headmen first owned to, and ${caesarOf(s).name} reads your lists himself`, fx.dignitas(s, C.zaCountDig), caesarOp(s, C.zaCountCaesar));
          }
          return 'You begin the count, but Cassius is marching and the camp breaks up for the East before the lists are half done. The headmen smile at the clerks.';
        } },
    ],
  },

  colq_nisibis: {
    id: 'colq_nisibis', image: '📜', title: () => 'The Peace of Nisibis', valid: stillOn('colq_nisibis'),
    text: (s) => `Galerius Caesar has broken King Narseh in the mountains of Armenia and taken his camp, his treasure, his wives and his children. Narseh's envoy Apharban told Galerius that Rome and Persia are the two eyes of the world, which ought to light each other and not put each other out; Galerius reminded him how the Persians had treated Valerian.\n\nNow ${caesarOf(s).name} has come to Nisibis to settle the peace, and he sends his secretary Sicorius Probus to the king, who waits beyond the Tigris in Media, with the terms: five provinces beyond the Tigris, the river for a frontier, the crowning of Iberia's king, and Nisibis as the only market between the two empires. You ride with Probus.`,
    options: [
      { label: 'Hold to every clause, Nisibis too.', hint: (s) => joinHint(caesarHint(s, C.niHoldCaesar), `Dignitas ${sg(C.niHoldDig)}`, regardHint(s, nis, C.niHoldRegard)),
        effect: (s) => {
          knowExterus(s, 'persia', 'Narseh', 'king', { note: 'made peace with Diocletian at Nisibis; you held him to every clause' });
          knowExterus(s, 'persia', 'Apharban', 'envoy', { note: 'Narseh\'s envoy, who called Rome and Persia the two eyes of the world' });
          return fx.join('Narseh fights only the market: all the trade of two empires through one Roman town. Probus says it is not his to change, and you say it louder. The king gives way, and Probus writes your name into his report', caesarOp(s, C.niHoldCaesar), fx.dignitas(s, C.niHoldDig), regard(s, nis, C.niHoldRegard));
        } },
      { label: 'Let the market go, to bring home the rest.', hint: (s) => joinHint(regardHint(s, nis, C.niMarketRegard), caesarHint(s, C.niMarketCaesar)),
        effect: (s) => {
          knowExterus(s, 'persia', 'Narseh', 'king', { note: 'made peace with Diocletian at Nisibis; you would have let him keep his markets' });
          knowExterus(s, 'persia', 'Apharban', 'envoy', { note: 'Narseh\'s envoy, who called Rome and Persia the two eyes of the world' });
          return fx.join('Probus will not hear of it, and the king gives way on the market anyway. But the Persians remember the Roman who would have let them keep it, and Probus remembers too, in his report', regard(s, nis, C.niMarketRegard), caesarOp(s, C.niMarketCaesar));
        } },
      { label: 'Answer Apharban\'s two eyes: Rome means to keep both.', hint: (s) => joinHint(`Oratory check (${pct(fx.checkChance(s, 'oratory', C.niEyesDc))}): Dignitas ${sg(C.niEyesDig)} and ${caesarHint(s, C.niEyesCaesar)}, or Dignitas ${sg(C.niEyesFailDig)}`, `either way ${regardHint(s, nis, C.niEyesRegard)}`),
        effect: (s) => {
          knowExterus(s, 'persia', 'Narseh', 'king', { note: 'made peace with Diocletian at Nisibis' });
          knowExterus(s, 'persia', 'Apharban', 'envoy', { note: 'Narseh\'s envoy, who called Rome and Persia the two eyes of the world; you answered him' });
          if (fx.roll(s, fx.checkChance(s, 'oratory', C.niEyesDc))) {
            return fx.join('Two eyes, you tell the king\'s council, see best when they look the same way, and Rome will tell them which way that is. Probus has the line copied into his report, and it goes round Nisibis before you are back', fx.dignitas(s, C.niEyesDig), caesarOp(s, C.niEyesCaesar), regard(s, nis, C.niEyesRegard));
          }
          return fx.join('You make your answer, and Apharban makes a better one, about one-eyed men. The Persian council laughs politely, and Probus does not', fx.dignitas(s, C.niEyesFailDig), regard(s, nis, C.niEyesRegard));
        } },
    ],
  },
  colq_alexandria: {
    id: 'colq_alexandria', image: '🏹', title: () => 'Forty Thousand Horsemen', valid: stillOn('colq_alexandria'),
    text: (s) => `${caesarOf(s).name} is at Alexandria, waiting for the sailing season and the news from Italy, and the news has come: the war is over, and the Senate has voted him everything a Caesar holds. You are among the friends who wait on him in the palace above the harbour.\n\nThis morning envoys of Vologaeses, King of Kings, came before him with an offer from their master: forty thousand Parthian horsemen, for whatever war Caesar still has to fight. ${caesarOf(s).name} turns to his friends before he answers.`,
    options: [
      { label: 'Advise him to take them: a new Caesar has enemies yet.', hint: (s) => joinHint(caesarHint(s, C.alHorseCaesar), regardHint(s, ale, C.alHorseRegard)),
        effect: (s) => {
          knowExterus(s, 'parthia', 'Vologaeses I', 'king', { note: 'offered Vespasian forty thousand horsemen at Alexandria; you would have taken them' });
          return fx.join(`${caesarOf(s).name} hears you out and shakes his head. It is a fine thing, he says, to be courted with such help, and a finer one to need none. The envoys go home with thanks and without a war, and they tell their king which of Caesar's friends would have taken his horsemen`, caesarOp(s, C.alHorseCaesar), regard(s, ale, C.alHorseRegard));
        } },
      { label: 'Advise him to thank the king, and send his envoys to the Senate.', hint: (s) => joinHint(caesarHint(s, C.alSenateCaesar), regardHint(s, ale, C.alSenateRegard)),
        effect: (s) => {
          knowExterus(s, 'parthia', 'Vologaeses I', 'king', { note: 'offered Vespasian forty thousand horsemen at Alexandria; you found the words of the answer' });
          return fx.join(`It is what ${caesarOf(s).name} meant to say, and he says it in your words: Vologaeses is thanked, told to send his envoys to the Senate, and to know that there is peace. The envoys bow lowest to the man who found the words`, caesarOp(s, C.alSenateCaesar), regard(s, ale, C.alSenateRegard));
        } },
      { label: 'Ask the envoys what their king fears beyond the Caspian Gates.', hint: (s) => joinHint(`Learning check (${pct(fx.checkChance(s, 'learning', C.alAlansDc))}): Dignitas ${sg(C.alAlansDig)} and ${caesarHint(s, C.alAlansCaesar)}`, `or Dignitas ${sg(C.alAlansFailDig)}`),
        effect: (s) => {
          knowExterus(s, 'parthia', 'Vologaeses I', 'king', { note: 'offered Vespasian forty thousand horsemen at Alexandria' });
          if (fx.roll(s, fx.checkChance(s, 'learning', C.alAlansDc))) {
            return fx.join(`You ask in Greek, and they are slow to answer and then answer at length: the Alans, horsemen of the steppe beyond the Caucasus, who come through the passes when they please and cannot be bought for long. You write it down, and ${caesarOf(s).name} reads it that night`, fx.dignitas(s, C.alAlansDig), caesarOp(s, C.alAlansCaesar));
          }
          return fx.join('The envoys smile and say that their king fears nothing under heaven, and the friends of Caesar smile at you', fx.dignitas(s, C.alAlansFailDig));
        } },
    ],
  },

  colq_ganna: {
    id: 'colq_ganna', image: '🔮', title: () => 'The Seer of the Semnones', valid: stillOn('colq_ganna'),
    text: (s) => `Two strangers have come to ${caesarOf(s).name} from beyond the Rhine: Masyus, king of the Semnones, who call themselves the oldest and noblest of the Suebi, and Ganna, a virgin who speaks for the gods among the Germans now that Veleda is a captive. The Germans believe there is something holy in their women, a gift of seeing what is to come, and they do not scorn their answers. ${caesarOf(s).name} receives the pair with honour, and they are to go home with gifts.\n\nYou are at the reception among Caesar's friends, and the seer is looking at you. Everyone in Rome knows that ${caesarOf(s).name} put a senator to death for owning a horoscope that promised him an empire, and that he fears the day and the hour the Chaldaeans once told him.`,
    options: [
      { label: 'Ask Ganna what she sees for Caesar.', hint: (s) => `At a ${pct(C.gaAskOdds)} chance she sees a long reign and he is pleased (${caesarHint(s, C.gaAskGood)}); else she sees an end, and he hears that you asked (${caesarHint(s, C.gaAskBad)}, Stress +${C.gaAskStress})`,
        effect: (s) => {
          const good = fx.roll(s, C.gaAskOdds);
          knowExterus(s, 'germans', 'Ganna', 'met', { she: true, note: `the seer of the Germans after Veleda, who came to Domitian with King Masyus; you asked her what she saw for Caesar, and she saw ${good ? 'a long reign' : 'an end'}` });
          did(s, 'colqGanna', good ? 'long' : 'end');
          if (good) return fx.join(`She takes your hand, looks a long time at the palm, and says through the interpreter that she sees many years and many triumphs. Someone repeats it to ${caesarOf(s).name} before the wine is poured, and he sends you a dish from his own table`, caesarOp(s, C.gaAskGood));
          return fx.join(`She looks at you, not at your hand, and says through the interpreter that she sees an end, and a door, and a small knife. The interpreter goes pale, and before the evening is over ${caesarOf(s).name} knows who asked her`, caesarOp(s, C.gaAskBad), fx.stress(s, C.gaAskStress));
        } },
      { label: 'Send King Masyus a gift worthy of a king.', hint: (s) => joinHint(`−${den(C.gaGift)}`, regardHint(s, gan, C.gaGiftRegard)),
        blocked: (s) => (s.player.money < C.gaGift ? `Needs ${den(C.gaGift)}.` : null),
        effect: (s) => {
          knowExterus(s, 'germans', 'Masyus', 'king', { note: 'king of the Semnones, who came to Domitian with the seer Ganna; you sent him a gift' });
          return fx.join('You send him a silver drinking set and a Spanish sword, and he sends back word that the Semnones will remember the Roman who treated their king as a king', fx.money(s, -C.gaGift), regard(s, gan, C.gaGiftRegard));
        } },
      { label: 'Keep away from the seer: Caesar counts who consults whom.', hint: (s) => caesarHint(s, C.gaAwayCaesar),
        effect: (s) => fx.join(`You keep to the far end of the hall while the Germans are honoured and sent home. ${caesarOf(s).name}, who has men to count such things, counts you among the careful`, caesarOp(s, C.gaAwayCaesar)) },
    ],
  },

  colq_juthungi: {
    id: 'colq_juthungi', image: '🦅', title: () => 'The Envoys of the Juthungi', valid: stillOn('colq_juthungi'),
    text: (s) => `The Juthungi, a German people from beyond the upper Danube, came over the river for plunder and were beaten going back across it. Now they have sent envoys to ask for peace, and ${caesarOf(s).name} means them to remember what they saw. The army is drawn up round him as if for battle; ${caesarOf(s).name} sits on a high tribunal in purple, his officers mounted on either side, and behind him stand the golden eagles and the images of the emperors.\n\nThe envoys stand a long time without a word. When at last they speak, they ask for peace, and for the gold and silver Rome used to send them. You stand on the tribunal among Caesar's friends.`,
    options: [
      { label: 'Stand like a statue at Caesar\'s side.', hint: (s) => joinHint(`Dignitas ${sg(C.juStandDig)}`, caesarHint(s, C.juStandCaesar)),
        effect: (s) => fx.join(`You do not move, and nobody on the tribunal does. ${caesarOf(s).name} answers them in a few hard sentences and sends them away with nothing. At dinner he says the army looked as an army ought to, and looks at you as he says it`, fx.dignitas(s, C.juStandDig), caesarOp(s, C.juStandCaesar)) },
      { label: 'Tell him quietly that the gold is cheaper than a war in Italy.', hint: (s) => joinHint(caesarHint(s, C.juPayCaesar), regardHint(s, jut, C.juPayRegard)),
        effect: (s) => {
          did(s, 'colqJuthungi', 'pay');
          return fx.join(`${caesarOf(s).name} hears you without turning his head, and refuses them all the same: Rome, he tells the envoys, pays tribute to no one. They hear later which of his friends spoke for their gold`, caesarOp(s, C.juPayCaesar), regard(s, jut, C.juPayRegard));
        } },
      { label: 'Watch the envoys, and tell Caesar what they want most.', hint: (s) => joinHint(`Intrigue check (${pct(fx.checkChance(s, 'intrigue', C.juReadDc))}): ${caesarHint(s, C.juReadCaesar)} and Dignitas ${sg(C.juReadDig)}`, 'or nothing changes'),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'intrigue', C.juReadDc))) {
            return fx.join('Their eyes keep going past Caesar to the eagles, and to the gaps between the cohorts: they want to know how many men he has left, not how much gold. You tell him so, and he has the ranks drawn out wider for their going', caesarOp(s, C.juReadCaesar), fx.dignitas(s, C.juReadDig));
          }
          return 'You watch them a long while, and learn only that they are tired. So is everyone on the tribunal.';
        } },
    ],
  },

  colq_emesa: {
    id: 'colq_emesa', image: '⛓', title: () => 'The Queen at Emesa', valid: stillOn('colq_emesa'),
    text: (s) => `Palmyra has opened its gates. Zenobia, who called herself Augusta and held the East in her son's name from Egypt to Ancyra, fled for the Euphrates on a racing camel and was taken at the river. Now ${caesarOf(s).name} sits in judgement at Emesa, and you stand among his council as she is brought in.\n\n${caesarOf(s).name} asks her how she dared to insult the emperors of Rome. She answers that she knows him for an emperor, because he conquers; Gallienus and the others she never thought worthy of the name. Then, when the hearing turns to who counselled her, she names her advisers, and first among them Cassius Longinus, who taught her Greek letters: the critic men call a living library.`,
    options: [
      { label: 'Speak for Longinus: a scholar, not a soldier.', hint: (s) => joinHint(`Dignitas ${sg(C.emLonginusDig)}`, `${caesarHint(s, C.emLonginusCaesar)}, or ${caesarHint(s, C.emLonginusCaesar + C.emLonginusMore)} at a ${pct(C.emLonginusRisk)} chance`),
        effect: (s) => {
          const worse = fx.roll(s, C.emLonginusRisk);
          knowExterus(s, 'palmyra', 'Zenobia', 'met', { note: 'the queen of Palmyra, brought before Aurelian at Emesa, where you spoke for her teacher Longinus' });
          return fx.join(`Rome does not kill men, you say, for the letters they write for queens. ${caesarOf(s).name} hears you${worse ? ' with a face you will remember' : ''}, and Longinus dies all the same. He goes to it so calmly that he comforts the men who weep for him`, fx.dignitas(s, C.emLonginusDig), caesarOp(s, C.emLonginusCaesar + (worse ? C.emLonginusMore : 0)));
        } },
      { label: 'Say she should live, to walk in Caesar\'s triumph.', hint: (s) => caesarHint(s, C.emTriumphCaesar),
        effect: (s) => {
          knowExterus(s, 'palmyra', 'Zenobia', 'met', { note: 'the queen of Palmyra, brought before Aurelian at Emesa, where you said she should walk in his triumph' });
          return fx.join(`${caesarOf(s).name} means her for Rome, in chains, before his chariot, and he is glad to hear a friend say it first. Longinus is put to death the next morning, and goes to it so calmly that he comforts the men who weep for him`, caesarOp(s, C.emTriumphCaesar));
        } },
      { label: 'Ask her, in Greek, what Palmyra will do when the legions go.', hint: (s) => joinHint(`Learning check (${pct(fx.checkChance(s, 'learning', C.emAskDc))}): ${caesarHint(s, C.emAskCaesar)} and Dignitas ${sg(C.emAskDig)}`, `or Dignitas ${sg(C.emAskFailDig)}`),
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'learning', C.emAskDc))) {
            knowExterus(s, 'palmyra', 'Zenobia', 'met', { note: 'the queen of Palmyra, brought before Aurelian at Emesa; she told you what her city would do' });
            did(s, 'colqPalmyra', 'ask');
            return fx.join(`She looks at you as if you were the first man in the room to ask her a real question. A city does what cities do, she says, when the soldiers leave. You tell ${caesarOf(s).name} to leave a garrison, and he leaves six hundred archers in Palmyra`, caesarOp(s, C.emAskCaesar), fx.dignitas(s, C.emAskDig));
          }
          knowExterus(s, 'palmyra', 'Zenobia', 'met', { note: 'the queen of Palmyra, brought before Aurelian at Emesa' });
          return fx.join('She answers you in better Greek than your own, and says nothing at all. The council smiles', fx.dignitas(s, C.emAskFailDig));
        } },
    ],
  },

  colq_persae: {
    id: 'colq_persae', image: '✉', title: () => 'A Letter to the King of Kings', valid: stillOn('colq_persae'),
    text: (s) => `Envoys of Shapur, King of Kings, have come to Nicomedia with gifts and words of friendship for the man who now rules the whole Roman world. ${caesarOf(s).name} means to answer with gifts far richer than the king's, and with a letter in his own hand. You have heard parts of it read aloud: the God he serves; the persecutors whose ends he has seen, Valerian among them, who died a captive in Persia; and at the end the Christians who live under the king, whom ${caesarOf(s).name} commends to his care as if they were his own.`,
    options: [
      { label: 'Help choose the gifts, so that they outshine the king\'s.', hint: (s) => joinHint(caesarHint(s, C.peGiftsCaesar), regardHint(s, per, C.peGiftsRegard)),
        effect: (s) => {
          knowExterus(s, 'persia', 'Shapur II', 'king', { note: 'sent envoys to Constantine at Nicomedia; you chose the gifts that went back' });
          return fx.join('You go through the treasury with the chamberlains for three days. What goes east is more than the king sent, by a good deal, and his envoys know it to the last cup', caesarOp(s, C.peGiftsCaesar), regard(s, per, C.peGiftsRegard));
        } },
      { label: 'Warn him: a king does not like to be told whom to love among his own people.', hint: (s) => joinHint(caesarHint(s, C.peWarnCaesar), `Dignitas ${sg(C.peWarnDig)}`),
        effect: (s) => {
          knowExterus(s, 'persia', 'Shapur II', 'king', { note: 'sent envoys to Constantine at Nicomedia; you warned Caesar against commending the Christians of Persia to him' });
          did(s, 'colqShapur', 'warn');
          return fx.join(`${caesarOf(s).name} hears you out. He has written what God put into his mind, he says, and the letter goes as it is`, caesarOp(s, C.peWarnCaesar), fx.dignitas(s, C.peWarnDig));
        } },
      { label: 'Ask the envoys about the Christians beyond the Tigris.', hint: (s) => joinHint(`Learning check (${pct(fx.checkChance(s, 'learning', C.peAskDc))}): Dignitas ${sg(C.peAskDig)} and ${caesarHint(s, C.peAskCaesar)}`, `or Dignitas ${sg(C.peAskFailDig)}`),
        effect: (s) => {
          knowExterus(s, 'persia', 'Shapur II', 'king', { note: 'sent envoys to Constantine at Nicomedia' });
          if (fx.roll(s, fx.checkChance(s, 'learning', C.peAskDc))) {
            return fx.join(`They tell you more than they mean to: churches in the cities of the Tigris, a bishop in the royal city itself, and Magi who watch them all. ${caesarOf(s).name} has your notes read to him twice`, fx.dignitas(s, C.peAskDig), caesarOp(s, C.peAskCaesar));
          }
          return fx.join('They tell you nothing, very courteously, and the chamberlains wonder why you asked', fx.dignitas(s, C.peAskFailDig));
        } },
    ],
  },
};

// ————— the echoes —————

interface Echo { id: string; year: number; month: number; key: string; when: (s: GameState) => boolean; line: (choice: string, who: string) => string }
const ECHOES: Echo[] = [
  // Suetonius, Gaius 19.2
  { id: 'colqEchoBaiae', year: 39, month: 6, key: 'colqDarius', when: (s) => reigningPrinceps(s)?.hist === 'caligula',
    line: (_c, who) => `Gaius Caesar has ridden across the bay of Baiae on a bridge of boats three miles long, in what he says is the breastplate of Alexander, and behind him, among his friends, rode Darius, son of Artabanus. ${who} brought the boy from the Euphrates. He is taller now, and he did not look at the water.` },
  // Dio 69.15.1
  { id: 'colqEchoAlans', year: 135, month: 5, key: 'colqCloaks', when: (s) => { const d = POWER_DEFS.caucasus; return !!d && powerExists(d, s.year) && !s.foreign?.caucasus?.gone && rulerNow(s, 'caucasus') === 'Pharasmanes II'; },
    line: (c, who) => `The Alans have come down through the Caucasus into Albania and Media, Armenia and Cappadocia, and men say Pharasmanes of Iberia opened the passes for them. Flavius Arrianus, governor of Cappadocia, has marched out against them with his legions, and they have turned back. ${c === 'mock' ? `${who} sent his gold cloaks into the arena. He has not forgotten.` : c === 'gates' ? `${who} told Caesar he kept the gates shut. He kept the key, too.` : `${who} sent him an elephant. He has sent back the Alans.`}` },
  // Suetonius, Domitian 16–17: the end comes as he feared, in his bedroom, from a freedman's dagger
  { id: 'colqEchoGanna', year: 96, month: 9, key: 'colqGanna', when: (s) => Object.values(s.people).some((p) => p.hist === 'domitian' && !p.alive),
    line: (c, who) => (c === 'end'
      ? `Domitian is dead. ${who} heard Ganna, the seer of the Germans, say four years ago that she saw an end for him, and a door, and a small knife; Caesar never forgot who had asked her.`
      : `Domitian is dead, whatever Ganna saw for him. ${who} asked her four years ago, and she promised him many years: the seers of the Germans are not always right.`) },
  // Historia Augusta, Aurelian 18.3–21.9; Zosimus 1.49 (the walls of Rome)
  { id: 'colqEchoJuthungi', year: 271, month: 1, key: 'colqJuthungi', when: (s) => reigningPrinceps(s)?.hist === 'aurelian',
    line: (_c, who) => `The Juthungi have come over the Alps into Italy and beaten Aurelian near Placentia before he turned and broke them, and Rome is to have walls again. ${who} told Caesar on the Danube that their gold was cheaper.` },
  // Zosimus 1.60–61. A man of the house trading at Palmyra lives through the sack itself that month (data/emporia.ts
  // CLADES 'palmyra', engine/institor.ts inst_clades), and that scene tells it: the echo stays silent then.
  { id: 'colqEchoPalmyra', year: 273, month: 3, key: 'colqPalmyra', when: (s) => reigningPrinceps(s)?.hist === 'aurelian' && !liveMen(s).some((m) => m.city.id === 'palmyra'),
    line: (_c, who) => `The Palmyrenes have risen again and killed the six hundred archers Aurelian left them, and he has come back and taken the city a second time. ${who} asked Zenobia at Emesa what her city would do when the legions went, and she told the truth.` },
  // Sozomen, Church History 2.9–10
  { id: 'colqEchoShapur', year: 344, month: 3, key: 'colqShapur', when: (s) => { const d = POWER_DEFS.persia; return !!d && powerExists(d, s.year) && !s.foreign?.persia?.gone && rulerNow(s, 'persia') === 'Shapur II'; },
    line: (_c, who) => `Shapur has turned on the Christians of his kingdom, calling them friends of the Romans, and Simeon, bishop of Seleucia and Ctesiphon, is dead with many of his clergy. ${who} warned Constantine at Nicomedia that a king does not like to be told whom to love among his own people.` },
];

/** Each month: a summit due this month comes to a companion as a scene, or is told to anyone else in a line; and an
 *  echo due this month reminds the man who was there. */
export function colloquiaMonthly(s: GameState): void {
  if (s.gameOver) return;
  for (const c of COLLOQUIA) {
    if (c.year !== s.year || s.month < c.month || s.flags[c.id] !== undefined) continue;
    s.flags[c.id] = s.year;
    if (!holds(s, c)) continue;
    if (c.tells && s.flags[`fn_${c.tells}`] === undefined) s.flags[`fn_${c.tells}`] = s.year;
    if (goes(s, c)) s.pending.push({ eventId: c.id, ctx: {} });
    else if (player(s).alive) log(s, c.away, 'world');
  }
  for (const e of ECHOES) {
    if (e.year !== s.year || s.month < e.month || s.flags[e.id] !== undefined) continue;
    s.flags[e.id] = s.year;
    const d = doer(s, e.key);
    if (!d || !player(s).alive || !e.when(s)) continue;
    log(s, e.line(d.choice, d.who), 'world');
  }
}

Object.assign(EVENTS, EV);
