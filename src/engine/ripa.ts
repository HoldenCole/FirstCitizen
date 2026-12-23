// Beyond the river (R491, consultant review 36, proposal 2). A man on a frontier post (a governor, the legate of a
// legion, a prefect of a cohort or a wing, the procurator, a broad- or narrow-stripe tribune, a centurion of the line)
// knew the peoples beyond his river or wall by name, and they came to him: for markets, for land, for craftsmen, for a
// son's place in the cohorts, with raiders and with old complaints. Rome's frontiers were mostly such everyday dealings:
// the chiefs of the Frisii asking for the empty fields (Tacitus, Annals 13.54–56), the Hermunduri trading deep inside
// the province (Germania 41), King Decebalus' craftsmen (Dio 67.7.4), the hundred thousand Plautius Silvanus brought over
// the Danube (ILS 986), the fort's note on the Britons (Tab. Vindol. II 164), Arrian among the kings of the Black Sea coast
// (Periplus of the Euxine 11).
// Pure parts: ripaPost (the post, if it is on a frontier that stands that year) and ripaCard (what the province view's
// "Beyond the river" card shows: two or three chiefs or kings of the dated peoples beyond, never one at war with Rome
// or one that does not stand that year; the market, the ford and a standing grievance; the post's raid odds and trade;
// what the house remembers). The monthly hook (turn.ts) brings about one scene a season on such a post, chosen from
// what fits the frontier and the year, each with its odds stated; the chiefs met join the house's record of people
// abroad (engine/exteri.ts), and a successor of the house on that frontier, or the heir, hears of them.
// State, all optional (no save change): sflags.ripaKey (kind|province), ripaWho (the head of the house who holds it),
// ripaLine, ripaDone (the post's scenes, in order), ripaChiefs (record keys met or remembered on this post), ripaHist
// (the dated scenes the house has had), ripaMem_<province> (the house's memory of that frontier:
// "start|person|key;key"); flags.ripaStart / ripaLast (absolute months), ripaAt / ripaTick (season indexes), ripaRaid
// (the post's raid odds, in points), ripaTrade (0–100).
// Sources are given in the comments by each line, never in what the player reads.
import type { Exterus, GameState, StatKey } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, bordersIn, footingIn, powerExists } from '../data/powers';
import { PROVINCES, isRomanIn, provinceNameIn } from '../data/world';
import { atWarWithRome, foreignOf, foreignView, rulerNow, warPower } from './foreignState';
import { hostNames } from './hospites';
import { WAR_PEOPLE } from './limes';
import { provState } from './provstate';
import { imperialNames } from './factionNames';
import { chance, clamp, rand } from './rng';
import { addOpinion, log, sgn, shortName, vary } from './util';
import { staffWord } from './station';
import * as fx from './effects';
import { exterKey, exterus, knowExterus, moveRegard, noteExterus, regardOf, regardWordOf } from './exteri';

type Ctx = Record<string, string | number>;

// ————————————————— Tuning —————————————————
/** months on the post before its first scene; the chance of a scene in the first, second and last month of a season
 *  that has had none (so a quiet season nearly always brings one); months since the people's last scene with you; the
 *  raid odds a post's choices can move, in points either way; an everyday scene waits until `gap` others have come;
 *  raiders come at most `raidsIn` times in the post's last `raidWindow` scenes (so a long post keeps its seasons full
 *  without the same scene twice running) */
export const RIPA = { first: 2, monthChance: [0.4, 0.6, 1] as readonly number[], courtGap: 2, raidMax: 20, gap: 2, raidWindow: 8, raidsIn: 2 } as const;
/** the trade of a post, 0–100, and what it does to the province each season */
export const TRADE = { brisk: 70, steady: 50, thin: 25 } as const;

export type RipaKind = 'governor' | 'legate' | 'prefect' | 'procurator' | 'tribune' | 'centurion';
export interface RipaPost { kind: RipaKind; prov: string; title: string }

// ————————————————— The frontiers —————————————————
/** a dated line; "who" limits it to some of the peoples beyond (a grievance only they have) */
interface Dated { from: number; to: number; t: string; who?: string[] }
interface Front {
  /** the years the frontier stands as written (the province must also be Rome's, and a people stand beyond it) */
  from: number; to: number;
  /** the peoples beyond it, in the order the card names them */
  powers: string[];
  line: Dated[];
  /** "across the Rhine": where they come from */
  beyond: string;
  /** what the peoples on this stretch are called in those years ("|" separates names: one is chosen for the post) */
  tribes: Record<string, Dated[]>;
  market: Dated[];
  ford: Dated[];
  grievance: Dated[];
  /** generally true of the frontier, where no dated line is given */
  marketElse: string; fordElse: string; grievanceElse: string;
  /** what comes over to the market */
  goods: string;
  /** the river that freezes in the winter, where one does */
  ice?: string;
  /** a river divides Rome from them (the scenes say "over the water"); else a wall, forts or a border */
  water?: boolean;
  /** a people's own standing grievance, where the frontier's general one is not theirs */
  grievanceBy?: Record<string, string>;
}
const D = (from: number, to: number, t: string, who?: string[]): Dated => ({ from, to, t, ...(who ? { who } : {}) });

const FRONTIERS: Record<string, Front> = {
  // The Rhine. Caesar's Gaul from 58 BC to the crossing of AD 406. The peoples across it: the Sugambri, Usipetes and
  // Tencteri of Caesar's day (Gallic War 4.1, 4.16, 6.35); the Tencteri, Usipi, Chatti, Bructeri, Frisii and Chauci of
  // the first century (Histories 4.64; Germania 32–35; Annals 1.51, 4.72, 11.18); the Franks and Alamanni after 260.
  gallia_transalpina: {
    from: -58, to: 406, powers: ['germans'], beyond: 'across the Rhine', goods: 'hides, cattle and amber', ice: 'the Rhine', water: true,
    line: [D(-58, 406, 'the Rhine')],
    tribes: { germans: [D(-58, -9, 'the Sugambri|the Usipetes|the Tencteri'), D(-8, 259, 'the Tencteri|the Usipi|the Chatti|the Bructeri|the Frisii'), D(260, 406, 'the Franks|the Alamanni')] },
    market: [
      // the Ubii alone sent envoys to Caesar and had traders among them; the Suebi admit traders to buy their plunder
      // and allow no wine to be brought in (Gallic War 4.2–3)
      D(-58, -39, 'Traders cross to the Ubii, the one people over the river that deals with Rome; further in, the Suebi let traders come only to buy their plunder, and will have no wine brought in.'),
      // "that we should meet unarmed and almost naked, under a guard and for a price" (Histories 4.64)
      D(-38, 69, 'They come over to the Ubian town to trade unarmed, under guard, and paying at the gate, which men born to bear arms count an insult.'),
      // the nearer Germans value gold and silver for trade and know our coins; they like old money, the serrati and
      // bigati; the inner peoples barter (Germania 5)
      D(70, 287, 'Across the river they know Roman money and pick it over: they want the old silver with the notched edge and the two-horse chariot; further in, men still barter.'),
      // "the Chamavian and the Frisian plough for me ... and the barbarian farmer lowers the price of grain"
      // (Panegyrici Latini 8(5).9.3, AD 297)
      D(288, 356, 'Franks settled on the empty fields of this bank plough for Rome now, and their grain coming to market has lowered its price.'),
      // Julian's treaties bound the Alamannic kings to send timber and wagons for rebuilding (Ammianus 17.10.9, 18.2.6)
      D(357, 369, 'The Alamannic kings send timber and wagons for the rebuilding of the river towns, as their treaties bind them.'),
      // no wine, oil or fish-sauce to the barbarians, not even to taste or for trade (Codex Justinianus 4.41.1)
      D(370, 406, 'No wine, oil or fish-sauce may go over to the barbarians, not even for a taste: the law forbids it.'),
    ],
    ford: [
      // Caesar's bridge, built in ten days and broken down behind him (Gallic War 4.17–19); the Usipetes and Tencteri
      // crossed in the Menapii's boats (4.4)
      D(-58, -51, 'Caesar bridged the river in ten days and broke the bridge down behind him; the Germans cross in boats where the cavalry cannot see them.'),
      // the Ubii offered boats enough to carry the army over (Gallic War 4.16.8)
      D(-50, -39, 'The Ubii have boats enough to ferry an army over, and offered them to Caesar.'),
      // Agrippa brought the Ubii over at their own wish (Strabo 4.3.4); "placed on the bank itself to keep others out,
      // not to be watched" (Germania 28)
      D(-38, 69, 'The Ubii, brought over to this bank at their own asking, live on the river itself, to keep the others out, not to be watched.'),
      // the fleet of the Rhine and the forts; crossing by day, unarmed, under guard (Histories 4.64–65)
      D(70, 309, 'The river is watched from the forts and by the fleet\'s boats; a German crosses at the gate in daylight, unarmed, with a soldier beside him.'),
      // Constantine's bridge from Cologne to the fort of Divitia (Panegyrici Latini 6(7).13; CIL XIII 8502)
      D(310, 406, 'A bridge joins the Agrippinensian town to the new fort at Divitia on the far bank.'),
    ],
    grievance: [
      // the Sugambri: the Roman people's power ends at the Rhine (Gallic War 4.16.4)
      D(-58, -13, 'Rome\'s power, they say, ends at the Rhine: what right has a Roman on their side of it?'),
      // the fields along the bank kept empty for the soldiers' use (Annals 13.54–55)
      D(17, 69, 'The fields along the bank lie empty, kept for the soldiers\' cattle, while their own people have no land.'),
      // "unarmed and almost naked, under a guard and for a price" (Histories 4.64)
      D(70, 259, 'Men born to bear arms must cross unarmed, watched, and paying at the gate.'),
      // their kings thrown to the beasts at Trier (Panegyrici Latini 6(7).10.2; Eutropius 10.3)
      D(310, 330, 'Their kings were thrown to the beasts in the arena at Trier.'),
      // the gifts owed by custom, given smaller and cheaper (Ammianus 26.5.7)
      D(364, 364, 'The gifts owed them by custom were given smaller and cheaper this year.'),
    ],
    marketElse: 'On market days they bring hides, cattle and amber to the bank.',
    fordElse: 'The crossings are watched from the forts on this side of the river.',
    // the strips kept empty along the rivers (Annals 13.54; Dio 72.15–16)
    grievanceElse: 'Rome keeps a strip along the river empty of their settlements.',
  },
  // Raetia and the upper Danube (the game folds Raetia into northern Italy): the Hermunduri and the Naristi beyond it
  // (Germania 41–42), the Alamanni from 213 (Dio 78.13.4) and the Iuthungi after 260 (the Augsburg victory altar).
  gallia_cisalpina: {
    from: -15, to: 406, powers: ['germans'], beyond: 'across the Danube', goods: 'hides, cattle and amber', ice: 'the Danube', water: true,
    // Hadrian's palisade of great stakes where no river divides Rome from the barbarians (Historia Augusta, Hadrian 12.6)
    line: [D(-15, 120, 'the upper Danube'), D(121, 259, 'the palisade and the Danube'), D(260, 406, 'the upper Danube')],
    tribes: { germans: [D(-15, 212, 'the Hermunduri|the Naristi'), D(213, 259, 'the Alamanni|the Hermunduri'), D(260, 406, 'the Iuthungi|the Alamanni')] },
    market: [
      // "the Hermunduri alone of the Germans trade not on the bank but deep inside, in the most splendid colony of the
      // province of Raetia; they cross everywhere without a guard" (Germania 41)
      D(20, 165, 'The Hermunduri alone of the Germans trade not on the bank but deep inside the province, in the great colony of Raetia, and cross where they like without a guard.'),
      D(370, 406, 'No wine, oil or fish-sauce may go over to the barbarians, not even for a taste: the law forbids it.'),
    ],
    ford: [
      D(121, 259, 'Where no river divides them from Rome, great stakes are driven deep and bound together like a wall.'),
    ],
    grievance: [
      D(364, 364, 'The gifts owed them by custom were given smaller and cheaper this year.'),
    ],
    marketElse: 'On market days they bring hides, cattle and amber to the forts.',
    fordElse: 'The forts of Raetia watch the crossings from the near bank.',
    grievanceElse: 'Rome keeps a strip along the frontier empty of their settlements.',
  },
  // Pannonia: the middle Danube (from AD 9), the Marcomanni and Quadi beyond it, the Iazyges in the plain from about
  // AD 20 (Pliny, Natural History 4.80), the Dacians to the east until AD 106.
  pannonia: {
    from: 9, to: 406, powers: ['germans', 'sarmatians', 'dacians'], beyond: 'across the Danube', goods: 'hides, horses and amber', ice: 'the Danube', water: true,
    line: [D(9, 406, 'the Danube')],
    tribes: { germans: [D(9, 406, 'the Marcomanni|the Quadi')], sarmatians: [D(9, 406, 'the Iazyges')], dacians: [D(9, 106, 'the Dacians')] },
    market: [
      // Roman sutlers and traders found at Maroboduus' seat, drawn by the right of trade (Annals 2.62)
      D(9, 19, 'Roman traders live at King Maroboduus\' seat beyond the river, drawn there by the right of trade and the hope of gain.'),
      // Vannius grew rich on plunder and tolls (Annals 12.29)
      D(22, 50, 'King Vannius\' kingdom beyond the river grows rich on plunder and on the tolls of the traders who pass through it.'),
      // the amber road from Carnuntum to the coast, 600 miles; Nero's knight sent to buy amber (Pliny, NH 37.45)
      D(51, 165, 'The amber road runs north from Carnuntum to the shore of the northern sea, six hundred miles; traders come down it with amber for Rome.'),
      // Marcus fixed their market places and days (Dio 72.15)
      D(175, 179, 'Marcus has fixed the places and days of their markets, which were never fixed before.'),
      // once a month, in one place, before a Roman centurion (Dio 73.2.4)
      D(180, 260, 'Under the peace Commodus made, they may gather only once a month, in one place, with a Roman centurion present.'),
      // the burgus "called Commercium, for which reason it was built" (CIL III 3653, AD 371)
      D(371, 406, 'A new tower on the bank, called Commercium, was built for one purpose: trade.'),
    ],
    ford: [
      // the fleet on the Danube (Annals 12.30)
      D(9, 406, 'The boats of the Danube fleet watch the river between the legions\' camps.'),
    ],
    grievance: [
      // Vannius, a king given the Quadi by Rome (Annals 2.63)
      D(22, 50, 'Their king was given them by Rome, and they would choose their own.', ['germans']),
      // their kings' strength is from Roman authority, helped more often with money than with arms (Germania 42)
      D(51, 165, 'Their kings, the people say, are Rome\'s men: strong by Rome\'s authority, and paid with Roman money.', ['germans']),
      D(180, 260, 'They may not gather but once a month, in one place, before a Roman centurion.', ['germans']),
      // Valentinian's fort on Quadi land (Ammianus 29.6.2)
      D(373, 374, 'A Roman fort is being built on their side of the river, on Quadi land.', ['germans']),
    ],
    marketElse: 'On market days they bring hides, horses and amber to the bank.',
    fordElse: 'The crossings are watched from the forts on this side of the river.',
    grievanceElse: 'Rome keeps a strip along the river empty of their settlements.',
  },
  // Moesia: the lower Danube (from AD 6), the Dacians until 106, the Roxolani (Strabo 7.3.17), the Goths from 238.
  moesia: {
    from: 6, to: 406, powers: ['dacians', 'sarmatians', 'goths'], beyond: 'across the Danube', goods: 'hides, horses and slaves', ice: 'the Danube', water: true,
    line: [D(6, 406, 'the Danube')],
    tribes: { dacians: [D(6, 106, 'the Dacians')], sarmatians: [D(6, 406, 'the Roxolani')], goths: [D(238, 406, 'the Goths')] },
    market: [
      // money and craftsmen of every trade for Decebalus under Domitian's peace (Dio 67.7.4)
      D(89, 100, 'Under the peace, Caesar pays King Decebalus money and has sent him craftsmen of every trade.'),
      // the Roxolani's yearly payments (Historia Augusta, Hadrian 6.8)
      D(118, 246, 'The king of the Roxolani has a yearly payment from Rome, and his traders come to the river forts.'),
      // Philip stopped the Goths' payments (Jordanes, Getica 89)
      D(247, 249, 'Caesar has stopped the payments the Goths had from Rome.'),
      // after Constantine's treaty of 332 (Origo Constantini 31; Eusebius, Life of Constantine 4.5)
      D(333, 366, 'Since the treaty of 332 the Goths serve Rome for pay, and trade along the river.'),
      // trade with the Goths at two towns only (Themistius, Oration 10)
      D(370, 406, 'Trade with the Goths is allowed only at two towns on the river.'),
    ],
    ford: [
      // kings unknown or hostile to Rome brought to the bank to worship the standards (ILS 986)
      D(60, 67, 'Kings no one in Rome had heard of come to this bank to do homage to the Roman standards.'),
      // Constantine's bridge at Oescus (Aurelius Victor 41.18; Chronicon Paschale, AD 328)
      D(328, 406, 'Constantine\'s stone bridge crosses the river at Oescus.'),
    ],
    grievance: [
      // the kings' sons and brothers held by Rome (ILS 986)
      D(6, 67, 'Rome holds their kings\' sons and brothers, captured or taken from their enemies.'),
      // the payments cut (Historia Augusta, Hadrian 6.8); the Goths' stopped (Jordanes, Getica 89)
      D(117, 117, 'Their yearly payments from Rome have been cut.', ['sarmatians']),
      D(247, 249, 'The payments they had from Rome have been stopped.', ['goths']),
    ],
    marketElse: 'On market days they bring hides, horses and slaves to the bank.',
    fordElse: 'The crossings are watched from the forts on this side of the river.',
    grievanceElse: 'Rome keeps a strip along the river empty of their settlements.',
  },
  // Dacia, AD 106–271: the Iazyges to the west, the Roxolani to the east, the Goths from 238.
  dacia: {
    from: 106, to: 271, powers: ['sarmatians', 'goths'], beyond: 'over the frontier', goods: 'hides, horses and salt fish',
    line: [D(106, 271, 'the Dacian frontier')],
    tribes: { sarmatians: [D(106, 271, 'the Iazyges|the Roxolani')], goths: [D(238, 271, 'the Goths')] },
    market: [
      // the Iazyges may cross Dacia to the Roxolani as often as the governor allows (Dio 72.19.2)
      D(180, 235, 'The Iazyges may cross Dacia to deal with the Roxolani, as often as the governor gives them leave.'),
    ],
    ford: [],
    grievance: [
      D(117, 117, 'Their yearly payments from Rome have been cut.', ['sarmatians']),
      // the Iazyges may cross Dacia to the Roxolani only with the governor's leave (Dio 72.19.2)
      D(180, 235, 'They must ask leave at the forts to cross Dacia to their kin.', ['sarmatians']),
      D(247, 249, 'The payments they had from Rome have been stopped.', ['goths']),
    ],
    marketElse: 'On market days they bring hides and horses to the forts.',
    fordElse: 'The passes and the roads into the province are watched from the forts.',
    // the land Decebalus took from the Iazyges, which Trajan would not give back when they asked (Dio 68.10.3)
    grievanceElse: 'Rome kept the land Decebalus took from the Iazyges, and will not give it back.',
    grievanceBy: { goths: 'They want land inside the province, and the forts on the passes keep them out.' },
  },
  // Britain: the Britons beyond the conquered south (to AD 61), the Caledonians from Agricola's war (79).
  britannia: {
    from: 43, to: 406, powers: ['britons', 'caledonians'], beyond: 'from the north', goods: 'hides, hunting dogs and slaves',
    // "he was the first to build a wall, eighty miles long, to divide the barbarians from the Romans" (Historia Augusta,
    // Hadrian 11.2); the turf wall of Antoninus (Antoninus 5.4)
    line: [D(43, 121, 'the frontier'), D(122, 141, 'the Wall'), D(142, 162, 'the turf wall'), D(163, 406, 'the Wall')],
    // the Brigantes of Cartimandua (Annals 12.36, 12.40); the Caledonians and the Maeatae, who live by the cross-wall
    // (Dio 76.12.1); "the Caledonians and other Picts" (Panegyrici Latini 6(7).7.2)
    tribes: { britons: [D(43, 61, 'the Brigantes')], caledonians: [D(79, 196, 'the Caledonians'), D(197, 296, 'the Maeatae|the Caledonians'), D(297, 406, 'the Picts')] },
    market: [
      // Britain sends grain, cattle, gold, silver and iron, hides, slaves and hunting dogs (Strabo 4.5.2)
      D(43, 406, 'The north sends hides, cattle, slaves and hunting dogs to the forts\' markets, and wants wine and bronze.'),
    ],
    ford: [
      // Ostorius' forts as far as the Trent and the Severn (Annals 12.31)
      D(47, 60, 'Forts on the Trent and the Severn hold the line, and the peoples behind it have been disarmed.'),
      D(122, 141, 'The Wall runs eighty miles from sea to sea; men cross at its gates under the soldiers\' eyes.'),
      D(142, 162, 'The new turf wall runs between the firths; the old Wall to the south stands empty.'),
      D(163, 406, 'The Wall runs eighty miles from sea to sea; men cross at its gates under the soldiers\' eyes.'),
    ],
    grievance: [
      // the Maeatae bought off (Dio 75.5.4)
      D(197, 207, 'Rome bought peace from them once, and they expect to be paid again.', ['caledonians']),
    ],
    marketElse: 'The north sends hides, cattle and slaves to the forts\' markets.',
    fordElse: 'The crossings are watched from the forts.',
    grievanceElse: 'Rome keeps forts on their land, north of the line.',
    // Ostorius disarmed the peoples he suspected on Rome's side of the Trent and the Severn (Annals 12.31)
    grievanceBy: { britons: 'Rome has taken the weapons of the peoples on its side of the line, and they fear they are next.' },
  },
  // Syria: the Euphrates (Pompey's Syria from 64 BC), Parthia to 224 and Persia after, and Armenia. (The Nabataeans, to
  // the south and not across the river, come to the governor through the go-between: engine/vicinus.ts.)
  syria: {
    from: -64, to: 406, powers: ['parthia', 'persia', 'armenia'], beyond: 'across the Euphrates', goods: 'silk, pepper and pearls', water: true,
    line: [D(-64, 406, 'the Euphrates')],
    tribes: { parthia: [D(-64, 224, 'the Parthians')], persia: [D(224, 406, 'the Persians')], armenia: [D(-64, 406, 'the Armenians')] },
    market: [
      // Palmyra, "between two empires ... always the first care of both" (Pliny, NH 5.88)
      D(1, 272, 'The caravans come through Palmyra, which stands between the two empires and is courted by both.'),
      // Nisibis the one place of trade between the empires (Peter the Patrician, fragment 14)
      D(299, 362, 'By the treaty, all trade between the two empires goes through Nisibis.'),
    ],
    ford: [
      // Zeugma, famous for its crossing of the Euphrates (Pliny, NH 5.86)
      D(-64, 252, 'The bridge of boats at Zeugma carries the road over the Euphrates.'),
      // Circesium, walled by Diocletian at the frontier (Ammianus 23.5.1–2)
      D(297, 406, 'Circesium, where the Khabur meets the Euphrates, has been walled to bar the way into Syria.'),
    ],
    grievance: [
      // the golden throne Trajan took, promised back by Hadrian, refused by Antoninus (Historia Augusta, Hadrian 13.8;
      // Antoninus 9.7)
      D(117, 160, 'Their king wants back the golden throne Trajan carried off from Ctesiphon.', ['parthia']),
      // Severus' Mesopotamia (Dio 75.3.2–3)
      D(198, 223, 'Rome holds the land between the rivers that Severus took from them.', ['parthia']),
      // Ardashir claims all his forefathers held, as far as the Greek sea (Dio 80.4.1)
      D(224, 297, 'Their King of Kings claims all his forefathers held, as far as the sea of the Greeks.', ['persia']),
    ],
    marketElse: 'Caravans bring silk, pepper and pearls over the river.',
    fordElse: 'The crossings of the river are watched from the forts.',
    grievanceElse: 'Rome wants a say in who wears the crown of Armenia.',
  },
  // Egypt: the first cataract at Syene, the Aethiopians of Meroë beyond it (Strabo 17.1.12, 17.1.49, 17.1.53–54), until
  // Diocletian drew the frontier back to Philae (AD 298).
  aegyptus: {
    from: -30, to: 297, powers: ['kush'], beyond: 'from above the cataract', goods: 'ivory, ebony and hides', water: true,
    line: [D(-30, 297, 'the cataract at Syene')],
    tribes: { kush: [D(-30, 297, 'the Aethiopians')] },
    market: [
      // Philae, a common settlement of Aethiopians and Egyptians (Strabo 17.1.49)
      D(-30, 297, 'Philae, the island above the cataract, is shared by Aethiopians and Egyptians, and the market is held there.'),
    ],
    ford: [
      // three cohorts at Syene on the borders of Aethiopia (Strabo 17.1.12)
      D(-30, 297, 'Three cohorts at Syene guard the cataract and the road along the river.'),
    ],
    grievance: [],
    marketElse: 'Philae, the island above the cataract, is shared by Aethiopians and Egyptians.',
    fordElse: 'The road along the river is watched from Syene.',
    // the Twelve-Mile Land above the cataract, to the Holy Sycamore (Ptolemy, Geography 4.7)
    grievanceElse: 'Rome holds the land above the cataract, as far as the Holy Sycamore.',
  },
  // Africa: the Moorish kingdom of Juba II and Ptolemy beside the province (until AD 40).
  africa: {
    from: -46, to: 40, powers: ['mauri'], beyond: 'from the Moorish country', goods: 'horses, citrus wood and purple',
    line: [D(-46, 40, 'the Moorish border')],
    tribes: { mauri: [D(-46, 40, 'the Moors')] },
    market: [
      // Juba's purple-dye works on the islands off his coast (Pliny, NH 6.201); citrus-wood tables (NH 13.91–95)
      D(-25, 40, 'King Juba\'s purple-works on the islands off his coast, and the citrus wood of the Moorish hills, come to the province\'s markets.'),
    ],
    ford: [],
    grievance: [],
    marketElse: 'Moorish horses and citrus wood come to the province\'s markets.',
    fordElse: 'The roads into the kingdom are watched from the forts.',
    // the colonists' fields and the herdsmen's grazing: Tacfarinas' Musulamii (Annals 2.52)
    grievanceElse: 'The colonists\' fields take the grazing of their herds.',
  },
};

// ————————————————— Chiefs history names —————————————————
// Men of the peoples beyond each frontier whom history names, offered in their own years on their own frontier, before
// the court's plain names (engine/hospites.ts). None shares a ruler's name in that ruler's years (tests/r491.test.ts,
// as tests/r468.test.ts for the guest-friend pools).
export interface Chief { name: string; power: string; tribe: string; from: number; to: number; provs: string[]; king?: boolean; she?: boolean }
export const CHIEFS: Chief[] = [
  // Cruptorix, a Frisian who had once served Rome for pay (Annals 4.73)
  { name: 'Cruptorix', power: 'germans', tribe: 'the Frisii', from: 17, to: 28, provs: ['gallia_transalpina'] },
  // Gannascus, a Canninefas who had served in the auxilia and raided the coast of Gaul (Annals 11.18–19)
  { name: 'Gannascus', power: 'germans', tribe: 'the Chauci', from: 41, to: 47, provs: ['gallia_transalpina'] },
  // Verritus and Malorix, who ruled the Frisii "in so far as Germans are ruled" (Annals 13.54)
  { name: 'Verritus', power: 'germans', tribe: 'the Frisii', from: 54, to: 58, provs: ['gallia_transalpina'] },
  { name: 'Malorix', power: 'germans', tribe: 'the Frisii', from: 54, to: 58, provs: ['gallia_transalpina'] },
  // Boiocalus of the Ampsivarii, fifty years obedient to Rome (Annals 13.55)
  { name: 'Boiocalus', power: 'germans', tribe: 'the Ampsivarii', from: 50, to: 58, provs: ['gallia_transalpina'] },
  // Gennobaudes, the Frankish king who had his kingdom from Maximian (Panegyrici Latini 10(2).10.3–4)
  { name: 'Gennobaudes', power: 'germans', tribe: 'the Franks', from: 288, to: 292, provs: ['gallia_transalpina'], king: true },
  // Alamannic kings: Gundomadus, Vadomarius' brother (Ammianus 14.10.1, 16.12.17); Hortarius and Suomarius of Julian's
  // treaties (17.10.3–10, 18.2.8); Urius and Vestralpus (18.2.18); Rando, who took Mogontiacum (27.10.1); Fraomarius,
  // made king of the Bucinobantes (29.4.7)
  { name: 'Gundomadus', power: 'germans', tribe: 'the Alamanni', from: 354, to: 357, provs: ['gallia_transalpina', 'gallia_cisalpina'], king: true },
  { name: 'Hortarius', power: 'germans', tribe: 'the Alamanni', from: 357, to: 361, provs: ['gallia_transalpina', 'gallia_cisalpina'], king: true },
  { name: 'Suomarius', power: 'germans', tribe: 'the Alamanni', from: 357, to: 361, provs: ['gallia_transalpina', 'gallia_cisalpina'], king: true },
  { name: 'Urius', power: 'germans', tribe: 'the Alamanni', from: 357, to: 359, provs: ['gallia_transalpina', 'gallia_cisalpina'], king: true },
  { name: 'Vestralpus', power: 'germans', tribe: 'the Alamanni', from: 357, to: 359, provs: ['gallia_transalpina', 'gallia_cisalpina'], king: true },
  { name: 'Rando', power: 'germans', tribe: 'the Alamanni', from: 365, to: 368, provs: ['gallia_transalpina', 'gallia_cisalpina'] },
  { name: 'Fraomarius', power: 'germans', tribe: 'the Alamanni', from: 372, to: 374, provs: ['gallia_transalpina', 'gallia_cisalpina'], king: true },
  // Vibilius, who led the Hermunduri against Catualda (Annals 2.63) and as their king against Vannius (12.29)
  { name: 'Vibilius', power: 'germans', tribe: 'the Hermunduri', from: 19, to: 50, provs: ['pannonia', 'gallia_cisalpina'], king: true },
  // Vangio and Sido, Vannius' sister's sons, who divided his kingdom, loyal to Rome (Annals 12.29–30); Sido was still
  // king of the Suebi in 69 (Histories 3.5, 3.21)
  { name: 'Vangio', power: 'germans', tribe: 'the Quadi', from: 50, to: 60, provs: ['pannonia'], king: true },
  { name: 'Sido', power: 'germans', tribe: 'the Quadi', from: 50, to: 69, provs: ['pannonia'], king: true },
  // Gabinius, king of the Quadi (Ammianus 29.6.5)
  { name: 'Gabinius', power: 'germans', tribe: 'the Quadi', from: 371, to: 374, provs: ['pannonia'], king: true },
  // Rasparaganus, king of the Roxolani, who took Hadrian's name (CIL V 32)
  { name: 'Rasparaganus', power: 'sarmatians', tribe: 'the Roxolani', from: 117, to: 138, provs: ['moesia', 'dacia'], king: true },
  // the Sarmatian under-kings of 358: Rumo, Zinafer and Fragiledus; Araharius and Usafer (Ammianus 17.12.11–12)
  { name: 'Rumo', power: 'sarmatians', tribe: 'the Sarmatians', from: 358, to: 360, provs: ['pannonia', 'moesia'], king: true },
  { name: 'Zinafer', power: 'sarmatians', tribe: 'the Sarmatians', from: 358, to: 360, provs: ['pannonia', 'moesia'], king: true },
  { name: 'Fragiledus', power: 'sarmatians', tribe: 'the Sarmatians', from: 358, to: 360, provs: ['pannonia', 'moesia'], king: true },
  { name: 'Araharius', power: 'sarmatians', tribe: 'the Quadi', from: 358, to: 360, provs: ['pannonia'] },
  { name: 'Usafer', power: 'sarmatians', tribe: 'the Sarmatians', from: 358, to: 360, provs: ['pannonia'] },
  // Cartimandua, queen of the Brigantes, Venutius her husband (Annals 12.36, 12.40)
  { name: 'Cartimandua', power: 'britons', tribe: 'the Brigantes', from: 43, to: 60, provs: ['britannia'], king: true, she: true },
  { name: 'Venutius', power: 'britons', tribe: 'the Brigantes', from: 51, to: 57, provs: ['britannia'] },
  // the kings of the Black Sea coast in Arrian's Periplus (11): Malassas of the Lazi, Rhesmagas of the Abasgi and
  // Spadagas of the Sanigae, who had their kingdoms from Hadrian, Julianus of the Apsilae from Trajan, Anchialus of the
  // Heniochi. They are met in the one scene (ripa_arrian), not across any river of the game's provinces.
  { name: 'Malassas', power: 'caucasus', tribe: 'the Lazi', from: 130, to: 132, provs: [], king: true },
  { name: 'Rhesmagas', power: 'caucasus', tribe: 'the Abasgi', from: 130, to: 132, provs: [], king: true },
  { name: 'Spadagas', power: 'caucasus', tribe: 'the Sanigae', from: 130, to: 132, provs: [], king: true },
  { name: 'Julianus', power: 'caucasus', tribe: 'the Apsilae', from: 117, to: 132, provs: [], king: true },
  { name: 'Anchialus', power: 'caucasus', tribe: 'the Heniochi', from: 130, to: 132, provs: [], king: true },
];

/** The rulers of the peoples with more than one frontier, and the frontier each ruled beyond: Maroboduus and Vannius
 *  beyond the middle Danube (Annals 2.62–63), Arminius and Civilis on the Rhine, Ballomar of the Marcomanni (Dio
 *  72.3.1a), the Alamannic kings on the Rhine and in Raetia (Ammianus 16.12, 18.2, 30.3); the Iazyges' kings Banadaspus
 *  and Zanticus (Dio 72.16), Rausimod (Zosimus 2.21) and Zizais (Ammianus 17.12.9) on the middle Danube. */
const RULER_TRIBE: Record<string, [string, string[]]> = {
  Teutobod: ['the Teutones', ['gallia_transalpina']], Boiorix: ['the Cimbri', ['gallia_transalpina']], Ariovistus: ['the Suebi', ['gallia_transalpina']],
  Maroboduus: ['the Marcomanni', ['pannonia']], Arminius: ['the Cherusci', ['gallia_transalpina']], Vannius: ['the Quadi', ['pannonia']],
  'Julius Civilis': ['the Batavi', ['gallia_transalpina']], Ballomar: ['the Marcomanni', ['pannonia']],
  Chnodomar: ['the Alamanni', ['gallia_transalpina', 'gallia_cisalpina']], Vadomarius: ['the Alamanni', ['gallia_transalpina', 'gallia_cisalpina']], Macrianus: ['the Alamanni', ['gallia_transalpina', 'gallia_cisalpina']],
  Banadaspus: ['the Iazyges', ['pannonia', 'dacia']], Zanticus: ['the Iazyges', ['pannonia', 'dacia']], Rausimod: ['the Sarmatians', ['pannonia', 'moesia']], Zizais: ['the Sarmatians', ['pannonia']],
};

// ————————————————— Small helpers —————————————————
const absMonth = (s: GameState): number => s.year * 12 + s.month;
/** the season a month falls in: winter is December to February, so December joins the next year's first season */
export const seasonOf = (am: number): number => Math.floor((am + 1) / 3);
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const den = (n: number): string => `${Math.abs(n).toLocaleString('en-US')} denarii`;
const cap1 = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const poss = (n: string): string => (/s$/.test(n) ? `${n}'` : `${n}'s`);
const dated = (list: Dated[], y: number, id?: string): string | undefined => list.find((d) => y >= d.from && y <= d.to && (!d.who || !id || d.who.includes(id)))?.t;
/** A people's standing grievance on a frontier this year: a dated one of theirs, their own, or the frontier's. */
const grievanceFor = (f: Front, y: number, id: string | undefined): string => dated(f.grievance, y, id) ?? (id ? f.grievanceBy?.[id] : undefined) ?? f.grievanceElse;
const hash = (x: string): number => { let h = 2166136261; for (let i = 0; i < x.length; i++) h = Math.imul(h ^ x.charCodeAt(i), 16777619); return h >>> 0; };
const list = (k: string | undefined): string[] => (k ? k.split(',').filter(Boolean) : []);
const rome = (s: GameState): string => (imperialNames(s) && s.princepsId !== s.playerId ? 'Caesar' : 'the Senate');

/** The frontier of a province this year: written for that year, the province Rome's, and a people standing beyond it. */
export function frontierOf(s: GameState, prov: string): Front | undefined {
  const f = FRONTIERS[prov];
  const p = PROVINCES[prov];
  if (!f || !p || s.year < f.from || s.year > f.to || !isRomanIn(p, s.year)) return undefined;
  return beyondOf(s, prov).length ? f : undefined;
}
/** The peoples beyond a province's frontier this year, in the card's order: standing, not broken, bordering it. */
export function beyondOf(s: GameState, prov: string): string[] {
  const f = FRONTIERS[prov];
  if (!f) return [];
  return f.powers.filter((id) => { const d = POWER_DEFS[id]; return !!d && powerExists(d, s.year) && !s.foreign?.[id]?.gone && bordersIn(d, s.year).includes(prov); });
}
const warIn = (s: GameState, prov: string): boolean => s.world.wars.some((w) => w.province === prov);
/** Rome is fighting this people this year: its footing, a war under its name, or a war in the province against it. */
export function atWarHere(s: GameState, id: string, prov: string): boolean {
  const d = POWER_DEFS[id];
  if (!d) return true;
  if (footingIn(d, s.year) === 'war' || atWarWithRome(s, id)) return true;
  return s.world.wars.some((w) => w.province === prov && (warPower(s, w) ?? WAR_PEOPLE[w.name]) === id);
}
/** The peoples beyond who are at peace with Rome this year. */
const peaceful = (s: GameState, prov: string): string[] => beyondOf(s, prov).filter((id) => !atWarHere(s, id, prov));

/** The post a man holds on a frontier, if any: his command, his post of Caesar's, his place on a governor's staff (a
 *  legate or a tribune), or his century (a centurion and above). */
export function ripaPost(s: GameState): RipaPost | undefined {
  const pc = s.people[s.playerId];
  if (!pc?.alive || pc.exiled) return undefined;
  const at = (kind: RipaKind, prov: string | undefined, title: string): RipaPost | undefined => (prov && frontierOf(s, prov) ? { kind, prov, title } : undefined);
  const cmd = s.player.command;
  if (cmd && !cmd.legions) return undefined; // he governs the towns; the bank has a commander of its own (R545d)
  if (cmd) return at('governor', cmd.province, cmd.imperial ? 'Caesar\'s legate' : 'governor');
  const post = s.player.post;
  if (post?.province) {
    const id = post.id;
    if (id === 'leg_legionis') return at('legate', post.province, 'legate of the legion');
    if (id === 'trib_lat') return at('tribune', post.province, 'broad-stripe tribune');
    if (id === 'trib_ang') return at('tribune', post.province, 'narrow-stripe tribune');
    if (id === 'praef_coh') return at('prefect', post.province, 'prefect of the cohort');
    if (id === 'praef_alae') return at('prefect', post.province, 'prefect of the horse');
    if (id === 'praef_aegypti') return at('prefect', post.province, 'Prefect of Egypt');
    if (id === 'procurator') return at('procurator', post.province, 'procurator');
    return undefined;
  }
  const sp = s.player.staffPost;
  if (sp) return sp.role === 'legate' ? at('legate', sp.province, `the governor's ${staffWord(s, 'legate')}`) : sp.role === 'tribune' ? at('tribune', sp.province, 'military tribune') : undefined;
  const sol = s.player.soldier;
  if (sol && sol.rank >= 3) return at('centurion', sol.province, sol.rank >= 5 ? 'first spear of the legion' : sol.rank === 4 ? 'senior centurion' : 'centurion');
  return undefined;
}

/** The men under him, as the scenes say it. */
function menOf(s: GameState, kind: RipaKind): string {
  const id = s.player.post?.id;
  if (kind === 'governor') return 'the army of the province';
  if (kind === 'legate') return 'the legion';
  if (kind === 'prefect') return id === 'praef_alae' ? 'your horsemen' : id === 'praef_aegypti' ? 'the garrison' : 'your cohort';
  if (kind === 'procurator') return 'your customs men';
  if (kind === 'tribune') return 'your cohort';
  return 'your century';
}
const lineOf = (s: GameState, prov: string): string => dated(FRONTIERS[prov]?.line ?? [], s.year) ?? 'the frontier';
const beyondPhrase = (prov: string): string => FRONTIERS[prov]?.beyond ?? 'beyond the frontier';
/** The name a people goes by on this stretch for this post ("the Chatti"), stable for the post. */
function tribeOf(s: GameState, prov: string, id: string, seed = ''): string {
  const t = dated(FRONTIERS[prov]?.tribes[id] ?? [], s.year);
  const names = t ? t.split('|') : [POWER_DEFS[id]?.people ?? 'the people beyond'];
  return names[hash(`${s.sflags.ripaKey ?? ''}|${s.flags.ripaStart ?? 0}|${id}|${seed}`) % names.length];
}

// ————————————————— The chiefs of the card —————————————————
export interface RipaChief { name: string; power: string; people: string; king: boolean; she: boolean; ruler: boolean; met: boolean; regard?: string }

/** A ruler's place: undefined when he reigns beyond another frontier of his people's. */
function rulerHere(s: GameState, id: string, prov: string): { name: string; tribe?: string } | undefined {
  const r = rulerNow(s, id);
  if (!r) return undefined;
  const placed = RULER_TRIBE[r];
  if (placed && !placed[1].includes(prov)) return undefined;
  return { name: r, tribe: placed?.[0] };
}
/** The candidates for chief of one people on this post, in order: men met or remembered here, the ruler, the men
 *  history names, the court's nobles (one chosen for the post). Pure. */
function candidates(s: GameState, prov: string, id: string): RipaChief[] {
  const d = POWER_DEFS[id];
  const people = d?.people ?? 'the people beyond';
  const out: RipaChief[] = [];
  const add = (c: RipaChief) => { if (!out.some((o) => o.name === c.name)) out.push(c); };
  const known = (name: string): Exterus | undefined => exterus(s, id, name);
  const regard = (name: string): string | undefined => { const x = known(name); return x ? regardWordOf(regardOf(s, x)) : undefined; };
  for (const k of list(s.sflags.ripaChiefs)) {
    const x = s.exteri?.[k];
    if (!x || x.power !== id || x.at === 'dead' || x.at === 'gone') continue;
    add({ name: x.name, power: id, people: chiefTribe(s, prov, id, x.name), king: x.role === 'king', she: !!x.she, ruler: rulerNow(s, id) === x.name, met: true, regard: regard(x.name) });
  }
  const r = rulerHere(s, id, prov);
  if (r) add({ name: r.name, power: id, people: r.tribe ?? people, king: true, she: !!d?.rulers.find((x) => x.name === r.name)?.queen, ruler: true, met: !!known(r.name), regard: regard(r.name) });
  for (const c of CHIEFS) if (c.power === id && c.provs.includes(prov) && s.year >= c.from && s.year <= c.to) add({ name: c.name, power: id, people: c.tribe, king: !!c.king, she: !!c.she, ruler: false, met: !!known(c.name), regard: regard(c.name) });
  // the plain pool holds some names of real chiefs: out of their years no man here answers to them
  const pool = hostNames(s, id).filter((n) => n !== rulerNow(s, id));
  const plain = pool.filter((n) => !CHIEFS.some((c) => c.power === id && c.name === n));
  const nobles = plain.length ? plain : pool;
  if (nobles.length) {
    const start = hash(`${s.sflags.ripaKey ?? prov}|${s.flags.ripaStart ?? 0}|${id}`) % nobles.length;
    for (let i = 0; i < Math.min(2, nobles.length); i++) { const n = nobles[(start + i) % nobles.length]; add({ name: n, power: id, people: tribeOf(s, prov, id, n), king: false, she: false, ruler: false, met: !!known(n), regard: regard(n) }); }
  }
  return out;
}
/** The people a man is of on this frontier: his line in the chiefs' list, else the stretch's name for his people. */
function chiefTribe(s: GameState, prov: string, id: string, name: string): string {
  // a real chief in his own years, or remembered from them; a man of the same name long before him is another
  const c = CHIEFS.find((x) => x.power === id && x.name === name && s.year >= x.from - 1 && s.year <= x.to + 40);
  if (c) return c.tribe;
  const r = RULER_TRIBE[name];
  if (r) return r[0];
  if (rulerNow(s, id) === name) return POWER_DEFS[id]?.people ?? 'the people beyond';
  return tribeOf(s, prov, id, name);
}
/** Two or three chiefs or kings of the peoples beyond the frontier who are at peace with Rome this year. Pure. */
export function chiefsBeyond(s: GameState, prov: string): RipaChief[] {
  const ids = peaceful(s, prov);
  const per = ids.map((id) => candidates(s, prov, id));
  const out: RipaChief[] = [];
  for (const c of per) if (c[0] && out.length < 3) out.push(c[0]);
  for (let i = 1; out.length < 3 && i < 3; i++) for (const c of per) if (c[i] && out.length < 3 && !out.some((o) => o.name === c[i].name && o.power === c[i].power)) out.push(c[i]);
  return out;
}

// ————————————————— Raids and trade —————————————————
/** The chance a season brings raiders over: the most hostile people at peace beyond (kingdoms without war-bands raid
 *  less), and what the post's choices have done (flags.ripaRaid, in points). Pure. */
export function raidOdds(s: GameState, prov: string): number {
  const ids = peaceful(s, prov);
  if (!ids.length || warIn(s, prov)) return 0;
  const worst = Math.min(...ids.map((id) => foreignView(s, id)?.attitude ?? 0));
  const bands = ids.some((id) => !!POWER_DEFS[id]?.warName);
  const base = (bands ? 0.08 : 0.04) + Math.max(0, -worst) / 400;
  return clamp(base + (s.flags.ripaRaid ?? 0) / 100, 0.02, 0.5);
}
/** The post's trade, 0–100, as it starts: the temper of the people with the market. */
function tradeStart(s: GameState, prov: string): number {
  const ids = peaceful(s, prov);
  const att = ids.length ? Math.max(...ids.map((id) => foreignView(s, id)?.attitude ?? 0)) : -40;
  return clamp(Math.round(40 + att / 5), 10, 80);
}
/** What trade does to the province each season. */
export const tradeProsperity = (t: number): number => (t >= TRADE.brisk ? 2 : t >= TRADE.steady ? 1 : t < TRADE.thin ? -1 : 0);
export const tradeWord = (t: number): string => (t >= TRADE.brisk ? 'brisk' : t >= TRADE.steady ? 'steady' : t >= TRADE.thin ? 'thin' : 'all but shut');

// ————————————————— The card —————————————————
export interface RipaCard {
  title: string; post: string; province: string; line: string;
  chiefs: RipaChief[];
  /** peoples beyond who are at war with Rome this year (their chiefs do not come) */
  war: string[];
  market: string; ford: string; grievance: string;
  /** what the card calls the crossing ("The ford", or "The crossings" where no river divides) and the place the
   *  peoples beyond come to ("the bank", or "the forts") */
  crossing: string; bank: string;
  raid: number; trade: number; tradeNote: string;
  memory?: string;
}
/** The "Beyond the river" card of the province view (ui/province.tsx renders it). Pure: reads the state only. */
export function ripaCard(s: GameState): RipaCard | undefined {
  const post = ripaPost(s);
  if (!post) return undefined;
  const f = FRONTIERS[post.prov];
  const y = s.year;
  const line = lineOf(s, post.prov);
  const ids = beyondOf(s, post.prov);
  const trade = s.sflags.ripaKey === `${post.kind}|${post.prov}` ? s.flags.ripaTrade ?? tradeStart(s, post.prov) : tradeStart(s, post.prov);
  const dp = tradeProsperity(trade);
  const mem = memoryOf(s, post.prov);
  return {
    title: `Beyond ${line}`,
    post: cap1(post.title),
    province: provinceNameIn(post.prov, y),
    line,
    chiefs: chiefsBeyond(s, post.prov),
    war: ids.filter((id) => atWarHere(s, id, post.prov)).map((id) => POWER_DEFS[id]?.people ?? id),
    market: dated(f.market, y) ?? f.marketElse,
    ford: dated(f.ford, y) ?? f.fordElse,
    grievance: grievanceFor(f, y, peaceful(s, post.prov)[0] ?? ids[0]),
    crossing: f.water ? 'The ford' : 'The crossings',
    bank: f.water ? 'the bank' : 'the forts',
    raid: raidOdds(s, post.prov),
    trade,
    tradeNote: `${tradeWord(trade)}: the province's prosperity ${dp ? sgn(dp) : 'unchanged'} a season`,
    memory: mem ? `Your house remembers ${mem}.` : undefined,
  };
}

// ————————————————— The house's memory of a frontier —————————————————
interface Mem { start: number; by: string; keys: string[] }
const memKey = (prov: string): string => `ripaMem_${prov}`;
function readMem(s: GameState, prov: string): Mem | undefined {
  const v = s.sflags[memKey(prov)];
  if (!v) return undefined;
  // "start|person|key;key": the record keys ("power|name") hold a "|" of their own, so only the first two divide
  const i = v.indexOf('|'), j = v.indexOf('|', i + 1);
  if (i < 0 || j < 0) return undefined;
  return { start: Number(v.slice(0, i)), by: v.slice(i + 1, j), keys: v.slice(j + 1).split(';').filter(Boolean) };
}
function writeMem(s: GameState, prov: string, m: Mem): void {
  s.sflags[memKey(prov)] = `${m.start}|${m.by}|${m.keys.slice(-6).join(';')}`;
}
/** "Boiocalus of the Ampsivarii (warm) and Cruptorix of the Frisii (hostile)": the men a record names, living. */
function namesOf(s: GameState, keys: string[], prov: string): string {
  const xs = keys.map((k) => s.exteri?.[k]).filter((x): x is Exterus => !!x && x.at !== 'dead' && x.at !== 'gone');
  const parts = xs.map((x) => `${x.name} of ${chiefTribe(s, prov, x.power, x.name)} (${regardWordOf(regardOf(s, x))})`);
  return parts.length <= 1 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}
/** Whose notes they are, from the present head of the house: his own, his father's, his grandfather's, a kinsman's. */
function whose(s: GameState, by: string): string {
  if (by === s.playerId) return 'your own';
  const pc = s.people[s.playerId];
  const father = pc?.fatherId ? s.people[pc.fatherId] : undefined;
  if (father && father.id === by) return 'your father\'s';
  if (father?.fatherId === by) return 'your grandfather\'s';
  const p = s.people[by];
  return p ? `${poss(shortName(p))}` : 'a kinsman\'s';
}
/** The card's line: the men of this frontier the house knows, and who knew them. */
function memoryOf(s: GameState, prov: string): string | undefined {
  const m = readMem(s, prov);
  if (!m || !m.keys.length) return undefined;
  const names = namesOf(s, m.keys, prov);
  if (!names) return undefined;
  return `${names}, from ${whose(s, m.by)} years on ${lineOf(s, prov)}`;
}

// ————————————————— The post: its start, its seasons, its end —————————————————
const POST_SFLAGS = ['ripaKey', 'ripaWho', 'ripaLine', 'ripaDone', 'ripaChiefs'];
const POST_FLAGS = ['ripaStart', 'ripaLast', 'ripaAt', 'ripaTick', 'ripaRaid', 'ripaTrade'];
function clearPost(s: GameState): void {
  for (const k of POST_SFLAGS) delete s.sflags[k];
  for (const k of POST_FLAGS) delete s.flags[k];
}
/** A new post: its state, and the house's memory of the frontier told to the man who takes it up. */
function startPost(s: GameState, post: RipaPost, am: number): void {
  clearPost(s);
  s.sflags.ripaKey = `${post.kind}|${post.prov}`;
  s.sflags.ripaWho = s.playerId;
  s.sflags.ripaLine = lineOf(s, post.prov);
  s.flags.ripaStart = am;
  s.flags.ripaLast = am;
  s.flags.ripaTick = seasonOf(am);
  s.flags.ripaRaid = 0;
  s.flags.ripaTrade = tradeStart(s, post.prov);
  const m = readMem(s, post.prov);
  if (!m || m.start === am) return;
  // the men your house knew here who still stand beyond this frontier come first on the card
  const here = beyondOf(s, post.prov);
  const keep = m.keys.filter((k) => { const x = s.exteri?.[k]; return !!x && here.includes(x.power) && x.at !== 'dead' && x.at !== 'gone' && s.year - x.since <= 40; });
  if (!keep.length) return;
  s.sflags.ripaChiefs = keep.join(',');
  log(s, `${cap1(whose(s, m.by))} notes from ${lineOf(s, post.prov)} name the men beyond it who know your house: ${namesOf(s, keep, post.prov)}.`, 'event');
}
/** The heir: the men the dead head of the house dealt with on his frontier, told once, then the post is closed. */
function heirLine(s: GameState): void {
  const by = s.sflags.ripaWho;
  const keys = list(s.sflags.ripaChiefs);
  const prov = s.sflags.ripaKey?.split('|')[1];
  if (!by || !keys.length || !prov) return;
  const names = namesOf(s, keys, prov);
  if (!names) return;
  const p = s.people[by];
  const who = whose(s, by) === 'your father\'s' ? 'your father' : p ? shortName(p) : 'the last head of your house';
  log(s, `Among the papers ${who} kept on ${s.sflags.ripaLine ?? lineOf(s, prov)}: the men beyond it he dealt with, ${names}. They will know your name.`, 'event');
}
/** Each season on the post: trade moves the province's prosperity, and the raid odds drift back a point. */
function seasonTick(s: GameState, post: RipaPost, am: number): void {
  const si = seasonOf(am);
  if (s.flags.ripaTick === si) return;
  s.flags.ripaTick = si;
  const dp = tradeProsperity(s.flags.ripaTrade ?? 40);
  if (dp) { const ps = provState(s, post.prov); ps.prosperity = clamp(ps.prosperity + dp, 0, 100); }
  const r = s.flags.ripaRaid ?? 0;
  if (r) s.flags.ripaRaid = r > 0 ? r - 1 : r + 1;
}

// ————————————————— Which scene fits —————————————————
/** A dated scene's premise this month on this post: its context (power, chief, variant), or undefined. */
type Fit = (s: GameState, p: RipaPost) => Ctx | undefined;
const chief = (s: GameState, p: RipaPost, id: string, name: string, extra: Ctx = {}): Ctx => {
  const c = CHIEFS.find((x) => x.power === id && x.name === name);
  return { power: id, name, tribe: chiefTribe(s, p.prov, id, name), king: c?.king || rulerNow(s, id) === name ? 1 : 0, she: c?.she ? 1 : 0, ...extra };
};
/** One of the post's chiefs of a people (the card's, so the scene meets the man the card names), drawn at queuing. */
function chiefOf(s: GameState, p: RipaPost, id: string, noRuler = false): Ctx | undefined {
  const all = candidates(s, p.prov, id).filter((c) => !noRuler || !c.ruler);
  if (!all.length) return undefined;
  const c = all[Math.floor(rand(s) * Math.min(all.length, 3))];
  return { power: id, name: c.name, tribe: c.people, king: c.king ? 1 : 0, she: c.she ? 1 : 0 };
}
const peace = (s: GameState, p: RipaPost, id: string): boolean => peaceful(s, p.prov).includes(id);
const yearIn = (s: GameState, a: number, b: number): boolean => s.year >= a && s.year <= b;
/** A court noble's name for a scene's envoy: a man history names in his years first, never the ruler. */
const noble = (s: GameState, id: string, salt: string): string => {
  const n = hostNames(s, id).filter((x) => x !== rulerNow(s, id));
  return n.length ? n[hash(`${salt}|${s.year}`) % n.length] : 'Cotuatus';
};

const HIST_FITS: Record<string, Fit> = {
  // AD 58: the Frisii in the first half of the year, the Ampsivarii after (Annals 13.54–56)
  land: (s, p) => (p.prov === 'gallia_transalpina' && s.year === 58 && peace(s, p, 'germans') ? (s.month < 6 ? chief(s, p, 'germans', 'Verritus', { v: 'frisii' }) : chief(s, p, 'germans', 'Boiocalus', { v: 'ampsivarii' })) : undefined),
  // the ox-hide tribute of the Frisii, until their rising of AD 28 (Annals 4.72)
  hides: (s, p) => (p.prov === 'gallia_transalpina' && yearIn(s, 17, 27) && peace(s, p, 'germans') ? chief(s, p, 'germans', 'Cruptorix') : undefined),
  // the Hermunduri, who trade inside Raetia, ask the same of Pannonia (Germania 41)
  hermunduri: (s, p) => (p.prov === 'pannonia' && yearIn(s, 20, 165) && peace(s, p, 'germans') ? (yearIn(s, 19, 50) ? chief(s, p, 'germans', 'Vibilius') : { power: 'germans', name: noble(s, 'germans', 'herm'), tribe: 'the Hermunduri', king: 0, she: 0 }) : undefined),
  // AD 50: Vannius driven out; his people cross to the bank (Annals 12.29–30)
  vannius: (s, p) => (p.prov === 'pannonia' && s.year === 50 && peace(s, p, 'germans') ? chief(s, p, 'germans', 'Vangio') : undefined),
  // Domitian's craftsmen for Decebalus (Dio 67.7.4)
  crafts: (s, p) => ((p.prov === 'moesia' || p.prov === 'pannonia') && yearIn(s, 89, 100) && peace(s, p, 'dacians') && rulerNow(s, 'dacians') === 'Decebalus' ? chief(s, p, 'dacians', 'Decebalus', { envoy: noble(s, 'dacians', 'crafts') }) : undefined),
  // Plautius Silvanus' hundred thousand (ILS 986), in his years in Moesia
  transdanubians: (s, p) => (p.prov === 'moesia' && yearIn(s, 60, 67) && peace(s, p, 'dacians') && peace(s, p, 'sarmatians') ? { power: 'dacians', name: noble(s, 'dacians', 'trans'), tribe: 'the peoples beyond the Danube', king: 0, she: 0 } : undefined),
  // the Vindolanda note, for an officer (a soldier in the fort has his own scene: engine/limes.ts)
  brittunculi: (s, p) => (p.prov === 'britannia' && yearIn(s, 92, 105) && p.kind !== 'centurion' && peace(s, p, 'caledonians') ? chiefOf(s, p, 'caledonians', true) : undefined),
  // Arrian's inspection, AD 131–132: a detachment of the eastern army goes with him
  arrian: (s, p) => (p.prov === 'syria' && yearIn(s, 131, 132) && p.kind !== 'governor' && powerExists(POWER_DEFS.caucasus, s.year) && footingIn(POWER_DEFS.caucasus, s.year) !== 'war' && !atWarWithRome(s, 'caucasus') ? chief(s, p, 'caucasus', 'Malassas') : undefined),
  // Vologaeses' hostages, AD 54–55 (Annals 13.9)
  hostages: (s, p) => (p.prov === 'syria' && yearIn(s, 54, 55) && peace(s, p, 'parthia') && rulerNow(s, 'parthia') === 'Vologaeses I' ? { power: 'parthia', name: noble(s, 'parthia', 'hostage'), tribe: 'the Arsacids', king: 0, she: 0 } : undefined),
  // the payments cut: the Roxolani in 118–119 (Historia Augusta, Hadrian 6.8), the Goths in 247–249 (Jordanes,
  // Getica 89), the Alamanni in 364 (Ammianus 26.5.7)
  subsidy: (s, p) => {
    if ((p.prov === 'moesia' || p.prov === 'dacia') && yearIn(s, 118, 119) && peace(s, p, 'sarmatians')) return chief(s, p, 'sarmatians', 'Rasparaganus', { v: 'roxolani' });
    if ((p.prov === 'moesia' || p.prov === 'dacia') && yearIn(s, 247, 249) && peace(s, p, 'goths')) { const r = rulerNow(s, 'goths'); return r ? chief(s, p, 'goths', r, { v: 'goths' }) : { power: 'goths', name: noble(s, 'goths', 'sub'), tribe: 'the Goths', king: 0, she: 0, v: 'goths' }; }
    if ((p.prov === 'gallia_transalpina' || p.prov === 'gallia_cisalpina') && s.year === 364 && peace(s, p, 'germans')) return { power: 'germans', name: noble(s, 'germans', 'sub'), tribe: 'the Alamanni', king: 0, she: 0, v: 'alamanni' };
    return undefined;
  },
  // once a month, before a centurion (Dio 73.2.4)
  centmarket: (s, p) => (p.prov === 'pannonia' && yearIn(s, 180, 211) && peace(s, p, 'germans') ? { power: 'germans', name: noble(s, 'germans', 'cent'), tribe: 'the Marcomanni', king: 0, she: 0 } : undefined),
  // the Maeatae bought off (Dio 75.5.4)
  maeatae: (s, p) => (p.prov === 'britannia' && yearIn(s, 197, 205) && peace(s, p, 'caledonians') ? { power: 'caledonians', name: noble(s, 'caledonians', 'maeatae'), tribe: 'the Maeatae', king: 0, she: 0, v: s.year <= 197 ? 'gaul' : 'east' } : undefined),
  // Nero's centurions to the source of the Nile (Seneca, Natural Questions 6.8.3–4; Pliny, NH 6.181)
  nile: (s, p) => (p.prov === 'aegyptus' && yearIn(s, 61, 63) && peace(s, p, 'kush') ? { power: 'kush', name: noble(s, 'kush', 'nile'), tribe: 'the Aethiopians', king: 0, she: 0 } : undefined),
  // the golden throne (Historia Augusta, Hadrian 13.8; Antoninus 9.7)
  throne: (s, p) => (p.prov === 'syria' && yearIn(s, 118, 160) && peace(s, p, 'parthia') ? { power: 'parthia', name: noble(s, 'parthia', 'throne'), tribe: 'the Parthians', king: 0, she: 0, v: s.year >= 138 ? 'pius' : 'hadrian' } : undefined),
  // Nisibis the one market (Peter the Patrician, fragment 14)
  nisibis: (s, p) => (p.prov === 'syria' && yearIn(s, 299, 336) && peace(s, p, 'persia') ? { power: 'persia', name: noble(s, 'persia', 'nisibis'), tribe: 'the Persians', king: 0, she: 0 } : undefined),
  // AD 24: the ivory sceptre for Ptolemy (Annals 4.26)
  ptolemy: (s, p) => (p.prov === 'africa' && s.year === 24 && peace(s, p, 'mauri') && rulerNow(s, 'mauri') === 'Ptolemy' ? chief(s, p, 'mauri', 'Ptolemy', { envoy: noble(s, 'mauri', 'ptol') }) : undefined),
  // the Iazyges' road through Dacia (Dio 72.19.2)
  iazyges: (s, p) => (p.prov === 'dacia' && yearIn(s, 180, 235) && peace(s, p, 'sarmatians') ? { power: 'sarmatians', name: noble(s, 'sarmatians', 'iaz'), tribe: 'the Iazyges', king: 0, she: 0 } : undefined),
};
export const HIST_SCENES = Object.keys(HIST_FITS);

const ALL: RipaKind[] = ['governor', 'legate', 'prefect', 'procurator', 'tribune', 'centurion'];
const MILITARY: RipaKind[] = ['governor', 'legate', 'prefect', 'tribune', 'centurion'];
/** The everyday scenes and who has them: the governor's own market is the go-between's (engine/vicinus.ts). */
const STANDING: Record<string, RipaKind[]> = {
  raid: ALL, market: ['legate', 'prefect', 'procurator', 'tribune', 'centurion'], son: MILITARY, feast: ALL, grievance: ALL, ice: MILITARY, toll: ['procurator', 'prefect'],
  bride: MILITARY, interpreter: ALL, horse: ALL, surgeon: MILITARY, trader: ALL, grain: ALL, games: MILITARY, coin: ALL, captive: ALL, stone: ALL,
};
/** No everyday scene comes to one man more than twice, however long he stands there (R586; flags ripaN_<kind>, his own). */
export const RIPA_TWICE = 2;
const spent = (s: GameState, k: string): boolean => (s.flags[`ripaN_${k}`] ?? 0) >= RIPA_TWICE;
export const STANDING_SCENES = Object.keys(STANDING);

/** The people a standing scene is with: raiders from the most hostile, the market and the toll from the friendliest,
 *  the rest from any at peace. */
function peopleFor(s: GameState, p: RipaPost, k: string): string | undefined {
  const ids = peaceful(s, p.prov);
  if (!ids.length) return undefined;
  const att = (id: string) => foreignView(s, id)?.attitude ?? 0;
  if (k === 'raid') return [...ids].sort((a, b) => att(a) - att(b))[0];
  if (k === 'market' || k === 'toll') return [...tradersOf(s, p)].sort((a, b) => att(b) - att(a))[0];
  if (k === 'son') { const sons = sonPeoples(s, p); return sons[Math.floor(rand(s) * sons.length)]; }
  return ids[Math.floor(rand(s) * ids.length)];
}
/** Whether a standing scene can come now (pure, but for the people drawn in peopleFor). */
function standingFits(s: GameState, p: RipaPost, k: string): boolean {
  if (!STANDING[k].includes(p.kind) || spent(s, k)) return false;
  if (k === 'ice') return !!FRONTIERS[p.prov]?.ice && [11, 0, 1].includes(s.month);
  if (k === 'son') return sonPeoples(s, p).length > 0;
  if (k === 'market' || k === 'toll') return tradersOf(s, p).length > 0;
  return true;
}
const count = (done: string[], k: string): number => done.filter((x) => x === k).length;
/** The peoples whose chiefs send sons to serve Rome's horse: peoples of war-bands and chiefs, and the Moors (Tacitus,
 *  Histories 4.13 on the Batavian royal stock; the Moorish horse of Lusius Quietus, Dio 68.32.4). */
const sonPeoples = (s: GameState, p: RipaPost): string[] => peaceful(s, p.prov).filter((id) => POWER_DEFS[id]?.kind === 'tribes' || id === 'mauri');
/** The peoples who may trade at the post: after the treaty of 299 the Persians trade only at Nisibis (Peter the
 *  Patrician, fragment 14), so they bring no market or toll to a post on the river. */
const tradersOf = (s: GameState, p: RipaPost): string[] => peaceful(s, p.prov).filter((id) => !(id === 'persia' && p.prov === 'syria' && s.year >= 299 && s.year <= 362));

/** The openings each standing scene can have, chosen when it is queued, never the last two shown in a life. */
const OPENINGS: Record<string, number> = { raid: 3, market: 3, son: 2, feast: 2, grievance: 2, ice: 2, toll: 2,
  bride: 2, interpreter: 2, horse: 2, surgeon: 2, trader: 2, grain: 2, games: 2, coin: 2, captive: 2, stone: 2 };
function rollOpen(s: GameState, k: string): number {
  const n = OPENINGS[k] ?? 1;
  const last = s.flags[`open_ripa_${k}`], before = s.flags[`open_ripa_${k}2`];
  const pool = [...Array(n).keys()].filter((i) => n < 3 ? i !== last : i !== last && i !== before);
  const v = pool.length ? pool[Math.floor(rand(s) * pool.length)] : 0;
  if (last !== undefined) s.flags[`open_ripa_${k}2`] = last;
  s.flags[`open_ripa_${k}`] = v;
  return v;
}

/** Queue the season's scene, if one is due and the month is free: raiders at the post's odds, else a dated scene of
 *  this frontier and year the house has not had, else an everyday one. */
function maybeScene(s: GameState, post: RipaPost, am: number): void {
  if (am - (s.flags.ripaStart ?? am) < RIPA.first) return;
  const si = seasonOf(am);
  if (s.flags.ripaAt !== undefined && s.flags.ripaAt >= si) return;
  if (warIn(s, post.prov)) return;
  const ids = peaceful(s, post.prov);
  if (!ids.length) return;
  // the go-between, the friendly courts and the soldier's own frontier scenes have their months: none of the peoples
  // beyond came to you in the last two
  if (ids.some((id) => am - (s.foreign?.[id]?.lastAt ?? -1e9) < RIPA.courtGap)) return;
  if (post.kind === 'centurion' && s.flags.limesAt !== undefined && s.stats.monthsPlayed - s.flags.limesAt < RIPA.courtGap) return;
  if (!chance(s, RIPA.monthChance[(am + 1) % 3])) return;
  const done = list(s.sflags.ripaDone);
  let k: string | undefined;
  let c: Ctx | undefined;
  if (standingFits(s, post, 'raid') && count(done.slice(-RIPA.raidWindow), 'raid') < RIPA.raidsIn && chance(s, raidOdds(s, post.prov))) {
    k = 'raid';
  } else {
    const had = list(s.sflags.ripaHist);
    for (const h of HIST_SCENES) {
      if (had.includes(h)) continue;
      const fit = HIST_FITS[h](s, post);
      if (fit) { k = h; c = fit; break; }
    }
    if (!k) {
      const recent = done.slice(-RIPA.gap);
      const open = STANDING_SCENES.filter((x) => x !== 'raid' && !recent.includes(x) && standingFits(s, post, x));
      if (open.length) k = open[Math.floor(rand(s) * open.length)];
    }
  }
  if (!k) return;
  if (!c) {
    const id = peopleFor(s, post, k);
    if (!id) return;
    c = chiefOf(s, post, id, k === 'son' || k === 'feast' || k === 'raid');
    if (!c) return;
    c.o = rollOpen(s, k);
    s.flags[`ripaN_${k}`] = (s.flags[`ripaN_${k}`] ?? 0) + 1;
  }
  c.prov = post.prov;
  c.kind = post.kind;
  if (HIST_SCENES.includes(k)) s.sflags.ripaHist = [...list(s.sflags.ripaHist), k].join(',');
  s.sflags.ripaDone = [...done, k].slice(-20).join(',');
  s.flags.ripaAt = si;
  foreignOf(s, String(c.power)).lastAt = am;
  s.pending.push({ eventId: `ripa_${k}`, ctx: c });
}

/** Monthly (turn.ts story hook): the heir told of his father's frontier, a post noticed (and the house's memory told),
 *  its season's trade, and at most one scene a season. */
export function ripaMonthly(s: GameState): void {
  if (s.gameOver || !s.people[s.playerId]) return;
  const am = absMonth(s);
  if (s.sflags.ripaWho && s.sflags.ripaWho !== s.playerId) { heirLine(s); clearPost(s); }
  const post = ripaPost(s);
  if (!post) { if (s.sflags.ripaKey) clearPost(s); return; }
  if (s.sflags.purple) return; // he is marching on Rome: the river, and the letters to Caesar about it, wait
  if (s.sflags.ripaKey !== `${post.kind}|${post.prov}` || (s.flags.ripaLast ?? -1e9) < am - 1) startPost(s, post, am);
  s.flags.ripaLast = am;
  seasonTick(s, post, am);
  if (s.pending.length) return;
  maybeScene(s, post, am);
}

// ————————————————— What a choice does —————————————————
interface Fx { regard?: number; raid?: number; trade?: number; money?: number; dignitas?: number; merit?: number; stress?: number; health?: number; clients?: number; influence?: number; prosp?: number; unrest?: number; att?: number; learning?: number }
interface Answer {
  label: string;
  labelFn?: (s: GameState, c: Ctx) => string;
  /** what happens for certain */
  d?: Fx;
  /** a check of a stat against a difficulty, and what follows each way */
  k?: StatKey; dc?: number; win?: Fx; lose?: Fx;
  /** a risk after the rest: its chance, what it does and what it is (riskFn where the post changes it) */
  p?: number; risk?: Fx; riskText?: string; riskFn?: (s: GameState, c: Ctx) => string;
  /** his record's line (his name is the record's), and the line on a lost check */
  note: string; noteLose?: string;
  /** the result, before its numbers */
  says: (s: GameState, c: Ctx) => string;
  saysLose?: (s: GameState, c: Ctx) => string;
  /** a scene without a man of theirs met (the Vindolanda note) */
  noChief?: boolean;
}
const name = (c: Ctx): string => (c.name ? String(c.name) : 'the chief');
const tribe = (c: Ctx): string => (c.tribe ? String(c.tribe) : 'his people');
const he = (c: Ctx): string => (Number(c.she) ? 'she' : 'he');
const his = (c: Ctx): string => (Number(c.she) ? 'her' : 'his');
const pid = (c: Ctx): string => String(c.power ?? '');
const provOf = (c: Ctx): string => String(c.prov ?? '');
const kindOf = (c: Ctx): RipaKind => (String(c.kind ?? 'legate') as RipaKind);

/** "merit" as the post has it: Caesar's officers are judged on merit, a centurion by his officers, a staff officer by
 *  his governor; a governor answers to no one on the bank. */
function meritWord(s: GameState): string | undefined {
  if (s.player.command) return undefined;
  if (s.player.post) return 'merit in the post';
  if (s.player.soldier) return 'officers\' regard';
  if (s.player.staffPost) return 'the governor\'s opinion of you';
  return undefined;
}
/** The deltas in words, as the hint states them (before the dice). */
function fxHint(s: GameState, c: Ctx, f: Fx | undefined): string[] {
  if (!f) return [];
  const out: string[] = [];
  if (f.regard) out.push(`${poss(name(c))} regard ${sgn(f.regard)}`);
  if (f.raid) out.push(`raid odds ${sgn(f.raid)} points a season`);
  if (f.trade) out.push(`trade ${sgn(f.trade)}`);
  if (f.money) out.push(`${f.money < 0 ? '−' : '+'}${den(f.money)}`);
  if (f.dignitas) out.push(`Dignitas ${sgn(f.dignitas)}`);
  if (f.influence) out.push(`Influence ${sgn(f.influence)}`);
  if (f.clients) out.push(`Clients ${sgn(f.clients)}`);
  if (f.stress) out.push(`Stress ${sgn(f.stress)}`);
  if (f.health) out.push(`Health ${sgn(f.health)}`);
  if (f.learning) out.push(`Learning ${sgn(f.learning)}`);
  if (f.merit) { const w = meritWord(s); if (w) out.push(`${w} ${sgn(f.merit)}`); }
  if (f.prosp) out.push(`the province's prosperity ${sgn(f.prosp)}`);
  if (f.unrest) out.push(`the province's unrest ${sgn(f.unrest)}`);
  if (f.att) out.push(`${poss(POWER_DEFS[pid(c)]?.people ?? 'their people')} temper towards Rome ${sgn(f.att)}`);
  return out;
}
const riskOf = (s: GameState, c: Ctx, a: Answer): string => a.riskFn?.(s, c) ?? a.riskText ?? 'it goes wrong';
function hintOf(s: GameState, c: Ctx, a: Answer): string {
  const parts: string[] = [];
  const sure = fxHint(s, c, a.d);
  if (sure.length) parts.push(sure.join(', '));
  if (a.k) {
    const p = fx.checkChance(s, a.k, a.dc ?? 10);
    parts.push(`${cap1(a.k)} check ${pct(p)}: ${fxHint(s, c, a.win).join(', ') || 'no change'}; failing: ${fxHint(s, c, a.lose).join(', ') || 'no change'}`);
  }
  if (a.p) parts.push(`${pct(a.p)} chance ${riskOf(s, c, a)}: ${fxHint(s, c, a.risk).join(', ')}`);
  return cap1(parts.join('; ') || 'No change');
}
function moneyBlock(s: GameState, a: Answer): string | null {
  const cost = Math.min(a.d?.money ?? 0, 0);
  return cost < 0 && s.player.money < -cost ? `You need ${den(cost)}.` : null;
}
/** Apply a set of deltas; the numbers as they really fell. */
function applyFx(s: GameState, c: Ctx, f: Fx | undefined, x: Exterus | undefined): string[] {
  if (!f) return [];
  const out: string[] = [];
  if (f.regard && x) { const d = moveRegard(s, x, f.regard); out.push(`${poss(x.name)} regard ${sgn(d)} (now ${regardWordOf(regardOf(s, x))})`); }
  if (f.raid) {
    const before = s.flags.ripaRaid ?? 0;
    s.flags.ripaRaid = clamp(before + f.raid, -RIPA.raidMax, RIPA.raidMax);
    out.push(`raid odds ${sgn(s.flags.ripaRaid - before)} points (now ${pct(raidOdds(s, provOf(c)))} a season)`);
  }
  if (f.trade) {
    const before = s.flags.ripaTrade ?? 40;
    s.flags.ripaTrade = clamp(before + f.trade, 0, 100);
    out.push(`trade ${sgn(s.flags.ripaTrade - before)} (now ${s.flags.ripaTrade}, ${tradeWord(s.flags.ripaTrade)})`);
  }
  if (f.money) out.push(fx.money(s, f.money));
  if (f.dignitas) out.push(fx.dignitas(s, f.dignitas));
  if (f.influence) out.push(fx.influence(s, f.influence));
  if (f.clients) out.push(fx.clients(s, f.clients));
  if (f.stress) out.push(fx.stress(s, f.stress));
  if (f.health) out.push(fx.health(s, f.health));
  if (f.learning) out.push(fx.improve(s, 'learning', f.learning));
  if (f.merit) {
    const post = s.player.post, sol = s.player.soldier, sp = s.player.staffPost;
    if (!s.player.command && post) { const b = post.merit; post.merit = clamp(b + f.merit, 0, 100); out.push(`merit in the post ${sgn(Math.round(post.merit - b))}`); }
    else if (!s.player.command && sol) { const b = sol.regard; sol.regard = clamp(b + f.merit, 0, 100); out.push(`officers' regard ${sgn(Math.round(sol.regard - b))}`); }
    else if (!s.player.command && sp && s.people[sp.governorId]) { addOpinion(s.people[sp.governorId], f.merit); out.push(`the governor's opinion of you ${sgn(f.merit)}`); }
  }
  if (f.prosp || f.unrest) {
    const ps = provState(s, provOf(c));
    if (f.prosp) { const b = ps.prosperity; ps.prosperity = clamp(b + f.prosp, 0, 100); out.push(`the province's prosperity ${sgn(Math.round(ps.prosperity - b))}`); }
    if (f.unrest) { const b = ps.unrest; ps.unrest = clamp(b + f.unrest, 0, 100); out.push(`the province's unrest ${sgn(Math.round(ps.unrest - b))}`); }
  }
  if (f.att && POWER_DEFS[pid(c)]) { const fp = foreignOf(s, pid(c)); const b = fp.attitude; fp.attitude = clamp(b + f.att, -100, 100); out.push(`${poss(POWER_DEFS[pid(c)].people)} temper towards Rome ${sgn(Math.round(fp.attitude - b))}`); }
  return out.filter(Boolean);
}
/** His record: known now if he was not (a king as a king, else a man met on the frontier), with the post's line. */
function recordChief(s: GameState, c: Ctx): Exterus | undefined {
  const id = pid(c);
  if (!POWER_DEFS[id] || !c.name) return undefined;
  const fresh = !exterus(s, id, String(c.name));
  const x = knowExterus(s, id, String(c.name), Number(c.king) ? 'king' : 'met', { she: !!Number(c.she) });
  if (fresh) noteExterus(s, x, `met on ${lineOf(s, provOf(c))} as one of ${tribe(c)}`, { regard: false });
  const key = exterKey(id, String(c.name));
  const mine = list(s.sflags.ripaChiefs);
  if (!mine.includes(key)) s.sflags.ripaChiefs = [...mine, key].join(',');
  const prov = provOf(c);
  if (FRONTIERS[prov]) {
    const m = readMem(s, prov) ?? { start: s.flags.ripaStart ?? absMonth(s), by: s.playerId, keys: [] };
    m.start = s.flags.ripaStart ?? m.start;
    m.by = s.playerId;
    if (!m.keys.includes(key)) m.keys.push(key);
    writeMem(s, prov, m);
  }
  return x;
}
function runAnswer(s: GameState, c: Ctx, a: Answer): string {
  const x = a.noChief ? undefined : recordChief(s, c);
  let ok = true;
  const parts: string[] = [...applyFx(s, c, a.d, x)];
  if (a.k) { ok = fx.roll(s, fx.checkChance(s, a.k, a.dc ?? 10)); parts.push(...applyFx(s, c, ok ? a.win : a.lose, x)); }
  let risk = '';
  if (a.p && fx.roll(s, a.p)) { risk = cap1(riskOf(s, c, a)); parts.push(...applyFx(s, c, a.risk, x)); }
  // the record's line is written of a man; a queen's says "her"
  const line = ok ? a.note : a.noteLose ?? a.note;
  if (x) noteExterus(s, x, Number(c.she) ? line.replace(/\bhis\b/g, 'her').replace(/\bhe\b/g, 'she') : line, { regard: false });
  const said = ok ? a.says(s, c) : (a.saysLose ?? a.says)(s, c);
  return fx.join(`${said}${risk ? ` ${risk}.` : ''}`, ...parts);
}

// ————————————————— The scenes —————————————————
interface Scene { id: string; image: string; title: (s: GameState, c: Ctx) => string; text: (s: GameState, c: Ctx) => string; answers: Answer[] }
const live = (s: GameState, c: Ctx): boolean => {
  const p = ripaPost(s);
  return !!p && p.prov === provOf(c) && p.kind === kindOf(c) && !warIn(s, p.prov) && (pid(c) === 'caucasus' || peaceful(s, p.prov).includes(pid(c)));
};
const oddsLine = (s: GameState, c: Ctx): string => `\n\nRaiders come ${beyondPhrase(provOf(c))} in ${pct(raidOdds(s, provOf(c)))} of seasons on this stretch; trade stands at ${s.flags.ripaTrade ?? 40} (${tradeWord(s.flags.ripaTrade ?? 40)}).`;
const goods = (c: Ctx): string => FRONTIERS[provOf(c)]?.goods ?? 'hides and horses';
const iceOf = (c: Ctx): string => FRONTIERS[provOf(c)]?.ice ?? 'the river';
const grievance = (s: GameState, c: Ctx): string => { const f = FRONTIERS[provOf(c)]; return f ? grievanceFor(f, s.year, pid(c)) : 'Rome\'s terms are hard.'; };
/** a river divides them from Rome here (else a wall, forts or a border), and the words for going back over it */
const wet = (c: Ctx): boolean => !!FRONTIERS[provOf(c)]?.water;
const overTo = (c: Ctx): string => (wet(c) ? 'over the water' : 'over the border');
const sideOf = (c: Ctx): string => (wet(c) ? 'the water' : 'the border');
/** a chief's hall among the peoples of war-bands, the Moors and the Dacians; a lord's house in the kingdoms and empires */
const seat = (c: Ctx): string => (POWER_DEFS[pid(c)]?.kind === 'tribes' || pid(c) === 'mauri' || pid(c) === 'dacians' ? 'hall' : 'house');
const kingly = (c: Ctx): boolean => !!Number(c.king);
const kingWord = (c: Ctx): string => (Number(c.she) ? 'queen' : 'king');
const parent = (c: Ctx): string => (Number(c.she) ? 'mother' : 'father');
const pursueLabel = (_s: GameState, c: Ctx): string => (kindOf(c) === 'procurator' ? 'Send the customs guard after them.' : kindOf(c) === 'governor' ? 'Send the auxiliary horse after them.' : 'Ride after them yourself.');

const SCENES: Scene[] = [
  { id: 'raid', image: '⚔', title: (_s, c) => (wet(c) ? 'Raiders at the Ford' : 'Raiders on the Border'),
    text: (s, c) => [
      `Young men of ${tribe(c)} came ${beyondPhrase(provOf(c))} in the night and drove off cattle from the farms below the forts. The trail is fresh, and it leads back towards the ${seat(c)} of ${name(c)}, who swears ${his(c)} people had no part in it.`,
      `A patrol finds a watch-post on ${lineOf(s, provOf(c))} burned and two of its men wounded: raiders of ${tribe(c)}, the survivors say, and they knew the paths. ${name(c)} sends word that the young men acted without ${his(c) === 'her' ? 'her' : 'him'}.`,
      `Traders coming in ${beyondPhrase(provOf(c))} were robbed within sight of the forts. The thieves were young men of ${tribe(c)}, and everyone on ${wet(c) ? 'the bank' : 'the border'} knows ${seat(c) === 'hall' ? 'whose hall they drink in' : 'whose men they are'}: ${poss(name(c))}.`,
    ][Number(c.o) % 3 || 0] + oddsLine(s, c),
    answers: [
      { label: 'Ride after them yourself.', labelFn: pursueLabel, k: 'martial', dc: 10, win: { regard: -6, raid: -6, merit: 5, dignitas: 2 }, lose: { regard: -3, raid: 3, health: -8, merit: -2 },
        note: 'lost young men to your pursuit after a raid', noteLose: 'saw your pursuit of his raiders fail',
        says: (_s, c) => `You catch them ${wet(c) ? 'at the water' : 'short of the border'} with what they took, and few of ${tribe(c)} get home. ${name(c)} sends no complaint.`,
        saysLose: (_s, c) => `The raiders scatter into country they know and you do not; you come back with nothing but a wound. On the far side, ${name(c)} is said to have laughed.` },
      { label: 'Demand back what was taken, and a fine.', labelFn: (_s, c) => `Demand back from ${name(c)} what was taken, and a fine.`, k: 'oratory', dc: 9, win: { regard: 2, raid: -4, money: 300 }, lose: { regard: -4, raid: 2 },
        note: 'paid a fine for his young men\'s raid', noteLose: 'refused you a fine for his young men\'s raid',
        says: (_s, c) => `${name(c)} sends back what was taken, with a fine of ${den(300)} and the names of the young men, and says ${he(c)} will deal with them.`,
        saysLose: (_s, c) => `${name(c)} says that nothing taken is on ${his(c)} side of ${sideOf(c)}, and never was.` },
      { label: 'Double the watch at the crossings and let it go.', d: { raid: -3, trade: -5, stress: 2 },
        note: 'found the crossings watched twice over after a raid',
        says: () => 'The watch is doubled. The traders grumble at the delays.' },
    ] },
  { id: 'market', image: '🪙', title: (_s, c) => (wet(c) ? 'Market Day at the Bank' : 'Market Day at the Fort'),
    text: (s, c) => [
      `${name(c)} of ${tribe(c)} ${kingly(c) ? `sends ${his(c)} traders down` : 'comes down'} on market day with ${goods(c)}, and a request: two market days a month instead of one, and the soldiers' spears kept further from ${his(c)} people's goods.`,
      `The market on ${lineOf(s, provOf(c))} has outgrown its day. ${name(c)} of ${tribe(c)} asks that ${his(c)} people may come over twice a month, and not be searched to the skin at the gate.`,
      `The traders of ${tribe(c)} want to sell further in than the forts, in the towns where the prices are better, and ${name(c)} asks your leave for them.`,
    ][Number(c.o) % 3 || 0] + oddsLine(s, c),
    answers: [
      { label: 'Grant what he asks.', labelFn: (_s, c) => `Grant what ${he(c)} asks.`, d: { regard: 6, trade: 10, raid: 2 }, note: 'was granted what he asked for his traders',
        says: () => 'It is granted. The market is busier from now on, and there are more men to watch.' },
      { label: 'Keep the market as it is.', d: { regard: -2 }, note: 'was told the market stays as it is',
        says: (_s, c) => (kingly(c) ? `${poss(name(c))} men take the answer back ${overTo(c)}.` : `${name(c)} takes the answer back ${overTo(c)} without a word.`) },
      { label: 'Grant it, for a consideration to you.', d: { money: 400, regard: 2, trade: 6 }, p: 0.2, risk: { dignitas: -3, merit: -4 }, riskText: 'word of what you took reaches your superiors',
        note: 'paid you for what he asked for his traders', says: () => `It is granted, and ${den(400)} finds its way to your strongbox.` },
    ] },
  { id: 'son', image: '👦', title: (_s, c) => `A Son of ${tribe(c)}`,
    text: (s, c) => [
      `${name(c)} of ${tribe(c)} brings ${his(c)} second son to the gate: a tall boy of seventeen with a spear he will not put down. ${cap1(his(c))} people's chiefs have sent sons to serve Rome before and come home men with a name; ${he(c)} asks a place for this one in the horse that serve under the standards.`,
      `${name(c)} of ${tribe(c)} offers a son as a pledge of ${his(c)} people's good faith, to be kept on this side of ${lineOf(s, provOf(c))} as long as you hold the post.`,
    ][Number(c.o) % 2 || 0] + oddsLine(s, c),
    answers: [
      { label: 'Enrol him in the auxiliary horse.', d: { regard: 8, raid: -3, merit: 2 }, note: 'had a son enrolled in the Roman horse',
        says: (_s, c) => `The boy takes the oath under the standards. His ${parent(c)}'s young men will think twice before they raid where he serves.` },
      { label: 'Keep him as a hostage.', d: { regard: -4, raid: -6 }, note: 'left a son with you as a pledge',
        says: (_s, c) => `The boy stays, under guard and well fed. ${name(c)} goes home with a long face.` },
      { label: 'Send the boy home with a gift.', d: { money: -300, regard: 4 }, note: 'had a son sent home with a gift',
        says: (_s, c) => `The boy goes home with a sword of Roman make, and his ${parent(c)} with a good word for you.` },
    ] },
  { id: 'feast', image: '🍷', title: (_s, c) => (wet(c) ? 'An Invitation Across the River' : 'An Invitation Across the Border'),
    text: (s, c) => [
      `${name(c)} of ${tribe(c)} invites you across to ${his(c)} ${seat(c)} for a feast.${pid(c) === 'germans' ? ' Among the Germans, it is said, peace and war and the choosing of chiefs are talked over at the drinking.' : ` ${cap1(he(c))} would have you at ${his(c)} table, as a friend.`}`,
      `A rider comes ${beyondPhrase(provOf(c))} with an ox for your table and an invitation: there is to be a wedding in the house of ${name(c)} of ${tribe(c)}, and ${he(c)} would have the Roman at the feast.`,
    ][Number(c.o) % 2 || 0] + oddsLine(s, c),
    answers: [
      { label: 'Cross over with a small escort, and go.', d: { regard: 10, raid: -4 }, p: 0.15, risk: { health: -8, regard: -6 }, riskText: 'a quarrel at the drinking ends with knives drawn',
        note: 'feasted you in his hall', says: (s, c) => `You drink in ${poss(name(c))} ${seat(c)} until the fires burn low, and learn more of what goes on beyond ${lineOf(s, provOf(c))} than a year of scouts' reports.` },
      { label: 'Send gifts and your excuses.', d: { money: -400, regard: 4 }, note: 'had your gifts in place of your company',
        says: (_s, c) => `Your gifts go ${overTo(c)} in your place. They are well received.` },
      { label: 'Refuse: an officer of Rome does not drink in a barbarian\'s hall.', labelFn: (_s, c) => `Refuse: an officer of Rome does not drink in a barbarian's ${seat(c)}.`, d: { regard: -6, raid: 2 }, note: 'was refused your company at his feast',
        says: (_s, c) => `${name(c)} hears the answer, and remembers it.` },
    ] },
  { id: 'grievance', image: '🗣', title: (_s, c) => `The Complaint of ${tribe(c)}`,
    text: (s, c) => [
      kingly(c)
        ? `Envoys of ${name(c)}, ${kingWord(c)} of ${tribe(c)}, lay ${his(c)} people's old complaint before you. ${grievance(s, c)} They ask you to carry it to ${rome(s)}.`
        : `${name(c)} of ${tribe(c)} comes with the elders and lays ${his(c)} people's old complaint before you. ${grievance(s, c)} They ask you to carry it to ${rome(s)}.`,
      kingly(c)
        ? `Envoys of ${tribe(c)} are at the gate with a letter from ${name(c)}, and it is the old complaint. ${grievance(s, c)}`
        : `Envoys of ${tribe(c)} are at the gate, and ${name(c)} speaks for them. It is the old complaint. ${grievance(s, c)}`,
    ][Number(c.o) % 2 || 0] + oddsLine(s, c),
    answers: [
      { label: 'Write to Rome and speak for them.', labelFn: (s) => `Write to ${rome(s)} and speak for them.`, d: { regard: 8, raid: -2, influence: -2 }, note: 'had his people\'s complaint carried to Rome by you',
        says: (s, c) => `Your letter goes to ${rome(s)}. Whatever comes of it, the men beyond ${lineOf(s, provOf(c))} know who wrote it.` },
      { label: 'Promise to look into it.', d: { regard: -2 }, p: 0.3, risk: { raid: 4 }, riskText: 'they learn the promise was empty',
        note: 'was promised an answer', says: () => 'They go home with a promise.' },
      { label: 'Tell them Rome\'s terms are Rome\'s terms.', d: { regard: -6, raid: 3, dignitas: 1 }, note: 'was told that Rome\'s terms stand',
        says: (_s, c) => (kingly(c) ? `${poss(name(c))} envoys hear you out, and go back ${overTo(c)}.` : `${name(c)} hears you out, and leads the elders back ${overTo(c)}.`) },
    ] },
  { id: 'ice', image: '🏰', title: (_s, c) => `${cap1(iceOf(c))} Freezes`,
    text: (s, c) => [
      `${cap1(iceOf(c))} has frozen from bank to bank, hard enough to bear horses, and the scouts say ${tribe(c)} are gathering on the far side: on the ice, men can cross where there was never a ford. ${name(c)} sends word that it is only the young men, and only the cold.`,
      `A hard frost has turned ${iceOf(c)} into a road. Tracks of horses and of wagons come down to the far bank in the snow, and ${name(c)} of ${tribe(c)} has not sent the usual word for a month.`,
    ][Number(c.o) % 2 || 0] + oddsLine(s, c),
    answers: [
      { label: 'Keep the men on the bank through the nights.', d: { raid: -5, health: -3, merit: 3 }, note: 'found the bank watched all winter',
        says: () => 'Your men stamp their feet on the bank through the long nights. Nothing crosses that you do not see.' },
      { label: 'Send to the chief: if his people cross, he answers for it.', labelFn: (_s, c) => `Send to ${name(c)}: if ${his(c)} people cross, ${he(c)} answers for it.`, d: { regard: -2, raid: -3 }, note: 'was told he would answer for his people on the ice',
        says: (_s, c) => `${name(c)} sends back that ${he(c)} understands.` },
      { label: 'Hold the forts, and let the farms fend for themselves.', d: { raid: 3, unrest: 3 }, note: 'saw the farms on the bank left to themselves in the frost',
        says: () => 'The forts are held. Out on the farms, people bar their doors.' },
    ] },
  { id: 'toll', image: '🧾', title: () => 'The Toll at the Gate',
    text: (_s, c) => [
      `The customs men at the crossing have seized a cart of ${goods(c)} from traders of ${tribe(c)}: undeclared, they say. ${name(c)} writes that ${his(c)} people paid the duty at the gate as always, and that the men at the gate want more than the duty.`,
      `${name(c)} of ${tribe(c)} complains that ${his(c)} traders are charged at your gate twice over, once by the law and once by the men who keep it.`,
    ][Number(c.o) % 2 || 0],
    answers: [
      { label: 'Give the goods back, and fine your own men.', d: { regard: 6, trade: 8, merit: -2 }, note: 'had his traders\' goods given back',
        says: (s, c) => vary(s, [`The goods go back ${overTo(c)}, and two of the gatekeepers lose a month's pay.`,
          `The cart goes back ${overTo(c)} with everything in it but one bale, which nobody can account for. You pay for the bale, and take it out of the gatekeepers.`,
          `You have the men who keep the gate count the goods back onto the cart themselves, aloud, with the traders standing by. Then you fine them.`,
          `The goods go back ${overTo(c)}. The oldest of the gatekeepers says that it has always been done like this. You fine him double.`,
          `You have the lawful duty painted up on a board beside the gate, in two languages, and fine the men under it. The cart goes home ${overTo(c)}.`], 3) },
      { label: 'Keep the goods for the treasury.', d: { regard: -6, trade: -6, merit: 4 }, note: 'lost his traders\' goods at your gate',
        says: (s) => vary(s, ['The goods are sold for the treasury, and the ledger looks well.', 'They fetch a fair price in the market behind the camp, and it is written down on the right page. Nobody comes across to trade for a while.', 'The clerk enters them as undeclared, and the matter is closed on your side of the gate.'], 5) },
      { label: 'Give them back, for a private consideration.', d: { money: 500, regard: 2, trade: 4 }, p: 0.25, risk: { merit: -8, dignitas: -3 }, riskText: 'the governor hears of it',
        // the Prefect of Egypt is the governor there: it is Caesar who would hear
        riskFn: (s) => (s.player.post?.id === 'praef_aegypti' ? 'word of it reaches Caesar' : 'the governor hears of it'),
        note: 'paid you to have his traders\' goods back', says: (_s, c) => `The goods go back ${overTo(c)}, and ${den(500)} into your strongbox.` },
    ] },
  // ——— the second half of the everyday scenes (R586): one man on a river for twenty-five years had the same feast eight times ———
  { id: 'bride', image: '💍', title: () => 'She Will Not Go Home',
    text: (_s, c) => [
      `A girl came in at the gate last night with one shoe. She is of ${tribe(c)}, and of ${poss(name(c))} own kin, and she has walked eleven miles to marry a trooper called Vitalis, who has gone the colour of cheese. This morning there are four horsemen outside. They are very polite. ${name(c)} would like her back, and says that there has been a misunderstanding about a loom.`,
      `Trooper Vitalis has been learning the language of ${tribe(c)}, and everybody had been pleased with him. It turns out that he had a teacher. She is a niece of ${name(c)}, and she is sitting in your office with a bundle, and will not say anything to anybody but him. ${name(c)} has sent to ask, quite mildly, whether you have counted your guests.`,
    ][Number(c.o) % 2 || 0],
    answers: [
      { label: 'Let her stay, and send the family a bride-price.', d: { money: -200, regard: 5 }, p: 0.2, risk: { raid: 4 }, riskText: 'her brothers do not think it enough', note: 'had a bride-price of you for a girl of his kin',
        says: (_s, c) => `Two hundred denarii and a bronze pan go ${overTo(c)}. ${name(c)} keeps the pan by the door, and shows it to people.` },
      { label: 'Send her home with an old soldier to see that she gets there.', d: { regard: 3, raid: -2 }, note: 'had a girl of his kin sent home by you',
        says: () => 'She walks the whole way in front of him, and does not limp until she is out of sight of the gate. Vitalis is no use to anyone until the spring.' },
      { label: 'Say that you have no such girl.', d: { regard: -7, raid: 3, stress: 2 }, note: 'was told by you that there was no such girl',
        says: () => 'The horsemen look at the shoe, which is on your table. They thank you for your time.' },
    ] },
  { id: 'interpreter', image: '🗣', title: () => 'What Did He Say?',
    text: (_s, c) => [
      `${name(c)} of ${tribe(c)} has sent a man to speak about the grazing, and he speaks for as long as it takes to burn an inch of lamp-oil. "He says yes," says your interpreter. You have a groom from the far side who was holding the door. He tells you afterwards that the word for yes was not in it.`,
      `You have paid the same interpreter for three years. Today there was a pedlar in the room who knows the speech of ${tribe(c)}, and he laughed in the wrong place. It appears that when ${name(c)} asks for something, you are told that it is a demand, and when you refuse it, ${he(c)} is told what it would cost.`,
    ][Number(c.o) % 2 || 0],
    answers: [
      { label: 'Dismiss him, and learn enough of it yourself.', d: { regard: 6, stress: 3, learning: 1 }, note: 'was greeted by you in his own speech',
        says: (_s, c) => `By the winter you can say good day, how much, and that is a lie. ${name(c)} makes you say the last one again, for ${his(c)} friends.` },
      { label: 'Keep him, and have the groom hold the door every time.', d: { raid: -4, money: -60 }, note: 'found that you knew more of his talk than you let be seen',
        says: () => 'You now hear everything twice, and the difference between the two is the most useful thing that you are told all year.' },
      { label: 'Tell him that you know, and have his fees from him.', d: { money: 250, regard: -3 }, p: 0.25, risk: { raid: 4 }, riskText: 'he goes over to them with what he knows of the forts', note: 'heard you through a frightened interpreter',
        says: () => 'He has it in a stocking. He becomes extremely exact, and tells you every time that a man coughs.' },
    ] },
  { id: 'horse', image: '🐎', title: () => 'Whose Horse Is It?',
    text: (s, c) => [
      `There is a grey mare in the yard, and two men who own her. One is a farmer from this side, who bred her. The other is of ${tribe(c)}, and has ridden her for two years, and bought her from a man who is dead. ${name(c)} has let it be known that ${he(c)} would be interested to see how Romans do this. The mare is eating the hedge.`,
      `A trooper has known his own horse on ${lineOf(s, provOf(c))}, under somebody else. She was taken in a raid four years ago. The man on her back is of ${poss(name(c))} household, and says that she was a present. The mare has heard the trooper's voice, and is trying to get to him, and there are now some thirty people watching.`,
    ][Number(c.o) % 2 || 0],
    answers: [
      { label: 'Turn her loose, and see whom she goes to.', d: { regard: 3, dignitas: 1 }, p: 0.3, risk: { regard: -5 }, riskText: 'she goes to a third man, who has a carrot', note: 'saw a horse judge her own case before you',
        says: () => 'They stand at the two ends of the yard, and nobody is to call. It is talked of on both sides for years, and in most of the tellings you are taller.' },
      { label: 'Give judgment by the law: what is stolen is never sold.', d: { regard: -4, merit: 3 }, note: 'lost a horse by the law of Rome',
        says: () => 'It is a good law, and you read it out. The other man asks what he is to go home on.' },
      { label: 'Buy her from both of them.', d: { money: -350, regard: 5 }, note: 'was paid by you for a horse that may not have been his',
        says: () => 'They both go home content, and you have a grey mare. She bites.' },
    ] },
  { id: 'surgeon', image: '👁', title: () => 'The Loan of a Surgeon',
    text: (_s, c) => [
      `${poss(name(c))} mother has something in her eye, and it has been there for a year. ${cap1(he(c))} has heard that you have a man in the camp who cuts them out with a needle. ${cap1(he(c))} does not say please, since that would be to ask; ${he(c)} says that it would be a pity if your surgeon never saw the country on the other side.`,
      `A boy of ${tribe(c)} has a broken thigh, eight days old, and it has been set by an uncle. ${name(c)} asks for the loan of your surgeon. The surgeon says that he can do it. He also says that he has nineteen men in the hospital, and that if the boy dies he would like it in writing whose idea it was.`,
    ][Number(c.o) % 2 || 0],
    answers: [
      { label: 'Send him, with his instruments and two orderlies.', d: { regard: 7, raid: -3 }, p: 0.2, risk: { regard: -10, stress: 4 }, riskText: 'it goes wrong under his hands', note: 'had the loan of your surgeon',
        says: () => 'He is gone for five days. He comes back with a cheese the size of a shield, and tells you what they do for toothache.' },
      { label: 'Let them bring the patient here.', d: { regard: 3, merit: 1 }, note: 'brought his sick to your hospital',
        says: () => 'They come on a cart, with eleven relations. The relations camp under the wall and sing, softly, all night, so as to be no trouble.' },
      { label: 'He is the army\'s surgeon, and he stays with the army.', d: { regard: -5 }, note: 'was refused your surgeon',
        says: () => 'It is quite true. The surgeon says that it is quite true. He is short with everybody for a week.' },
    ] },
  { id: 'trader', image: '⚖', title: () => 'A Trader Does Not Come Back',
    text: (_s, c) => [
      `A trader called Epictas went over with a mule-load of cups, and the mule has come back. ${name(c)} of ${tribe(c)} sends you his ring, and the cups, which have been counted, and the names of two men. ${cap1(he(c))} asks whether you want the men or the fine. In ${his(c)} country one pays for a man in cattle, and it is thought the better way, since the widow can milk them.`,
      `They have found Epictas the trader in a ditch, on the far side, with his purse still on him. So it was not for money. The word among ${tribe(c)} is that it was about a pair of scales. ${name(c)} says that ${he(c)} is sorry for it, and that ${he(c)} has a pair of the man's scales here, if you would like to try them.`,
    ][Number(c.o) % 2 || 0],
    answers: [
      { label: 'Take the fine in cattle, for the widow.', d: { regard: 6, trade: 3, merit: -1 }, note: 'paid you in cattle for a dead trader',
        says: () => 'It comes to fourteen head and a bull. The widow has never had anything to do with a cow. By the next summer she is selling you your own butter.' },
      { label: 'Ask for the two men.', k: 'oratory', dc: 10, win: { raid: -4, merit: 3, regard: -2 }, lose: { regard: -6, raid: 2 }, note: 'gave up two men to you for a dead trader', noteLose: 'would not give up two men to you for a dead trader',
        says: () => 'They come in by themselves, on foot. One of them has brought his own rope, in case there should be a charge for it.',
        saysLose: (_s, c) => `${name(c)} regrets that they have gone to see an aunt. ${cap1(he(c))} does not know when they will be back. It is a very old aunt.` },
      { label: 'Try the scales.', d: { trade: 5, regard: 3 }, p: 0.25, risk: { merit: -4 }, riskText: 'the other traders complain of you to your betters', note: 'saw you try a dead trader\'s scales',
        says: () => 'They are an ounce out in every pound. You have a true pair hung up at the market, on a chain, and people come from some way off to weigh their children.' },
    ] },
  { id: 'grain', image: '🌾', title: () => 'A Thin Year Beyond',
    text: (_s, c) => [
      `It has rained since May, and on the far side the corn has gone black in the ear. ${name(c)} of ${tribe(c)} asks to buy grain. ${cap1(he(c))} does not say how bad it is. But the children who come to the gate to sell eggs have been coming without the eggs, and just standing there.`,
      `${name(c)} of ${tribe(c)} sends to ask what you do with the barley that the horses leave. Your quartermaster says that he has corn for fourteen months, and that the book says twelve. Hungry people, he says, either go away or come over. He has seen both.`,
    ][Number(c.o) % 2 || 0],
    answers: [
      { label: 'Sell them the two months over, at the army\'s price.', d: { regard: 8, raid: -4, money: 150 }, p: 0.2, risk: { merit: -6 }, riskText: 'an inspector comes to count the granary that very month', note: 'was sold army corn by you in a hungry year',
        says: () => 'It goes over in forty loads. The first woman to get hers sits down on the sack, and will not get up until she has finished crying, and holds up all the rest.' },
      { label: 'Let the dealers sell to them, at the dealers\' price.', d: { trade: 8, regard: -3 }, note: 'bought dear corn from the dealers behind your fort',
        says: () => 'It is dealers\' business. They have never been so busy. One of them gives his wife a gold hairpin, and she is wise enough not to wear it on market days.' },
      { label: 'Not a sack. Strengthen the guard on the granary.', d: { regard: -6, raid: 5, merit: 2 }, note: 'was refused corn by you in a hungry year',
        says: () => 'The quartermaster writes down fourteen months. In the winter it is thirteen, and there are holes under the wall that no rat made.' },
    ] },
  { id: 'games', image: '🏆', title: () => 'Their Man and Yours',
    text: (_s, c) => [
      `It began with a remark about Roman legs. Now ${name(c)} of ${tribe(c)} has a cousin who can throw any man in the fort, for forty head of cattle against forty amphoras of the bad wine. The cousin has been to look at the ground. He had to turn sideways at the gate. Your best wrestler is a baker, and he has asked to be excused.`,
      `They have been running, jumping and throwing stones against your men on market days for a month, and it has been kept very friendly, and nobody has yet slept in his boots. ${name(c)} now offers a wrestling match, to settle it. ${cap1(his(c))} cousin is said to have killed a bull. The bull is said to have been elderly.`,
    ][Number(c.o) % 2 || 0],
    answers: [
      { label: 'Go in yourself.', k: 'martial', dc: 11, win: { regard: 8, dignitas: 2, money: 300 }, lose: { regard: 6, health: -6, dignitas: -1 }, note: 'saw you throw his cousin', noteLose: 'saw his cousin throw you',
        says: () => 'You get him on the wet patch by the trough. He lies there and laughs until people begin to be anxious about him. He will not let go of your hand.',
        saysLose: () => 'You see the sky, the gate, the sky, and a number of faces. He picks you up himself, and dusts you, rather hard. Nobody on either side has a word to say against you after that.' },
      { label: 'Send the baker.', d: { regard: 3, clients: 2 }, p: 0.55, risk: { money: -200 }, riskText: 'the baker is thrown and the wine is lost', note: 'matched his cousin against your baker',
        says: () => 'The baker goes in with his eyes shut. The whole fort eats black bread for a week, out of respect.' },
      { label: 'Forbid it: somebody will draw a knife.', d: { regard: -3, raid: -1, stress: -2 }, note: 'was refused a wrestling match by you',
        says: () => 'It is very sensible, and you can hear everybody thinking so.' },
    ] },
  { id: 'coin', image: '🪙', title: () => 'It Does Not Ring',
    text: (_s, c) => [
      `${name(c)} of ${tribe(c)} has sent back a bag of coins. ${cap1(his(c))} people have been biting them. There are sixty that will bend, and one that floats. They were paid out at your market for hides, and the men who make them, ${he(c)} thinks, live a good deal nearer to you than to ${his(c)} own ${seat(c)}. ${cap1(he(c))} would like sixty good ones.`,
      `At the market the traders of ${tribe(c)} have begun to drop every coin on a stone and listen to it. It takes all morning. It has come out that somebody in the huts behind the fort is casting denarii out of tin and lamp-black, and doing the head on them very well, down to the nose.`,
    ][Number(c.o) % 2 || 0],
    answers: [
      { label: 'Make the sixty good, out of your own chest.', d: { money: -60, regard: 6, trade: 6 }, note: 'had good silver of you for bad',
        says: (_s, c) => `They are counted out one at a time on the stone, and every one of them rings. ${name(c)} keeps the one that floats.` },
      { label: 'Search the huts.', k: 'intrigue', dc: 9, win: { merit: 5, trade: 4 }, lose: { stress: 3, clients: -1 }, note: 'had the false coiners found by you', noteLose: 'saw you search for coiners and find none',
        says: () => 'It is the man who mends pots. The mould is in the baby\'s cradle, under the baby. He asks you what you think of the nose.',
        saysLose: () => 'You turn over thirty huts and find a still, two wives of the same man, and a goose that belongs to you.' },
      { label: 'Say that it is for the buyer to look at what he is given.', d: { regard: -5, trade: -8 }, note: 'was left by you with a bag of bad silver',
        says: () => 'They go back to bartering. Three hides are now worth one iron pan, and nobody can say what a pan is worth.' },
    ] },
  { id: 'captive', image: '👴', title: () => 'She Was Taken as a Child',
    text: (_s, c) => [
      `${name(c)} of ${tribe(c)} is giving back what was carried off from this side in the old raids, as a kindness, and it comes to nine cows, a bell, and a woman of thirty. She was taken when she was six. She has been told that you are her people. She has three children over there, and she does not know one word of what you are saying to her.`,
      `An old farmer has come every market day for twenty years to look at the women of ${tribe(c)}, and today he has found her. It is the ear; his wife had it. She was carried off from the yard with the washing. She looks at him as one would at any old man who was holding one's sleeve. ${name(c)}, whose sister-in-law she is, says that it is for you to say.`,
    ][Number(c.o) % 2 || 0],
    answers: [
      { label: 'Ask her.', d: { regard: 7, stress: 2 }, note: 'saw you ask a captive woman where she would live',
        says: () => 'It has to go through two interpreters. She thinks about it for some time. Then she goes home to her children, and comes over every market day afterwards with a cheese, for the old man, and lets him hold her sleeve.' },
      { label: 'She was born free on this side, and she stays on it.', d: { regard: -6, merit: 3, dignitas: 1 }, p: 0.4, risk: { stress: 4 }, riskText: 'she is gone within the month, over the wall, in the dark', note: 'lost a sister-in-law to your law',
        says: () => 'The law has a word for it, and the word means that everything is as it was. They give her a stola. She folds it up, and sits beside it.' },
      { label: 'Send for the children, and give them all a farm.', d: { money: -500, regard: 4, clients: 3 }, note: 'gave up three children to you with their mother',
        says: () => 'The youngest bites the clerk. In ten years he will be the clerk. His mother never learns to like the houses here, and sleeps in the yard whenever it is dry.' },
    ] },
  { id: 'stone', image: '🪨', title: () => 'The Stone Has Moved',
    text: (s, c) => [
      `There is a stone that says where Rome stops. It is a big one, and has been there since before anybody's time, and yesterday it was forty paces nearer to you. ${name(c)} of ${tribe(c)} has heard about it with astonishment. ${cap1(he(c))} has had a look, and ${he(c)} thinks that the ground must have moved.`,
      `The surveyor has been along ${lineOf(s, provOf(c))} with his rod, and has gone very quiet. The marker by the three oaks is forty paces out, and it is out in your favour. It seems that some of your own men have a bean-field there. ${name(c)} of ${tribe(c)} has not mentioned it. ${cap1(he(c))} has only had a man sit beside it, every day, with his arms folded.`,
    ][Number(c.o) % 2 || 0],
    answers: [
      { label: 'Walk out and put it back, with their elders watching.', d: { regard: 5, raid: -3, health: -2 }, note: 'saw you carry a boundary stone',
        says: () => 'It takes eight men and a song. The elders have brought stools. When it is down, the oldest of them comes over and moves it by the width of a hand, and is satisfied.' },
      { label: 'Leave it, and have a second one cut.', d: { merit: 2, regard: -3, trade: 2 }, note: 'woke to find two boundary stones where there had been one',
        says: () => 'There are now two stones, forty paces apart, and nobody knows what to call the piece in between. A man opens a tavern on it. He pays no tax to anyone.' },
      { label: 'Say nothing, and post a sentry on it.', d: { raid: -2, stress: 1, regard: -1 }, note: 'found a sentry of yours sitting on a stone',
        says: () => 'He sits on it for eleven weeks. On the other side they put a man out too, for company, and the two of them become very good at a game with beans.' },
    ] },
  // ——— the dated scenes ———
  { id: 'land', image: '🌾', title: () => 'The Empty Fields',
    text: (_s, c) => (c.v === 'frisii'
      ? 'The Frisii have come down to the river with their young men, their women and their herds, and settled the fields along the bank that are kept empty for the soldiers\' use: they are building houses and sowing as if the land were theirs. Their leaders, Verritus and Malorix, who rule them in so far as anyone rules a German people, ask you to leave them there until Caesar has heard them.'
      : 'The Ampsivarii, driven from their own country by the Chauci, have taken the empty fields along the river, the strip kept for the soldiers\' cattle. Their chief Boiocalus comes to you himself. For fifty years, he says, he has obeyed Rome, and he was put in chains in the Cheruscan rising for refusing to break faith. "The land lies empty so that some day the soldiers\' cattle may be driven over it. Let men have it rather than beasts."'),
    answers: [
      { label: 'Let them stay until Caesar decides, and write for them.', d: { regard: 12, raid: -3, influence: -2 }, note: 'had you write to Caesar for his people\'s fields',
        says: (_s, c) => (c.v === 'frisii' ? 'You write for them. Caesar\'s answer, when it comes, is that the Frisii must go back; but they know who wrote.' : 'You write for them. Caesar\'s answer, when it comes, is that they must go; but Boiocalus knows who wrote.') },
      { label: 'Offer land to the chief alone, not to his people.', labelFn: (_s, c) => (c.v === 'frisii' ? 'Send the two leaders to Rome to ask Caesar themselves.' : 'Offer land to Boiocalus alone, not to his people.'),
        d: { regard: -4, raid: 2, dignitas: 1 }, note: 'was offered land for himself alone',
        says: (_s, c) => (c.v === 'frisii' ? 'Verritus and Malorix set out for Rome. In the theatre there they will sit themselves among the senators, and be made citizens, and still be told their people must go.' : 'Boiocalus answers that a man may lack land to live on, but not land to die in, and goes back to his people.') },
      { label: 'Drive them off the fields with the auxiliary horse.', d: { regard: -20, raid: 6, merit: 4 }, note: 'was driven off the empty fields by your horse',
        says: () => 'The auxiliary horse ride through the new houses and the half-sown fields. Those who resist are taken or cut down; the rest go back over the river.' },
    ] },
  { id: 'hides', image: '🧾', title: () => 'The Ox-Hides',
    text: (_s, c) => `The Frisii pay their tribute in ox-hides for the army's use, a light tribute laid on a poor people long ago by Drusus; nobody ever said how large or how thick a hide must be. Now the officer who receives them has chosen the hide of a wild ox as the measure, and ${name(c)} of the Frisii stands before you with a cart of honest hides that were refused. ${cap1(his(c))} people, ${he(c)} says, have begun to sell their cattle to pay; next it will be their land.`,
    answers: [
      { label: 'Take the hides as Drusus meant them.', d: { regard: 10, raid: -4, trade: 4, merit: -2 }, note: 'had his people\'s hides taken at the old measure',
        says: () => 'The hides are taken at the old measure. The quartermaster complains; the Frisii go home.' },
      { label: 'The new measure stands.', d: { regard: -10, raid: 6, merit: 3 }, p: 0.3, risk: { raid: 6 }, riskText: 'the next collectors are seized in the villages',
        note: 'had his people\'s hides refused at the new measure', says: () => 'The hides are refused. The Frisii go home without a word.' },
      { label: 'Take a lighter hide, and a gift for yourself.', d: { money: 400, regard: 2 }, p: 0.25, risk: { merit: -6, dignitas: -2 }, riskText: 'Rome hears of the gifts',
        note: 'paid you to take his people\'s hides', says: () => `The hides are taken, and ${den(400)} with them.` },
    ] },
  { id: 'hermunduri', image: '🪙', title: () => 'The Hermunduri',
    text: (_s, c) => `The Hermunduri have always kept faith with Rome; in Raetia they trade not on the bank but deep inside the province, in its great colony, and cross where they like without a guard. ${name(c)} comes to ask the same here: to bring ${his(c)} people's goods into the towns behind the Danube, unwatched, as friends do.`,
    answers: [
      { label: 'Open the province to them, unguarded.', d: { regard: 12, trade: 15, raid: 2, att: 3 }, note: 'was granted an open way into the province',
        says: () => 'The Hermunduri come and go as they please. Rome shows other peoples its weapons and its camps; to these it opens its houses.' },
      { label: 'Let them trade in the towns, but cross at the guarded gates.', d: { regard: 5, trade: 8 }, note: 'was granted the towns, crossing under guard',
        says: () => 'They may trade in the towns, and cross at the gates under guard, like everyone else.' },
      { label: 'No: the bank is the market for every people alike.', d: { regard: -8, trade: -4 }, note: 'was refused the towns behind the river',
        says: (_s, c) => `${name(c)} goes home surprised: ${his(c)} people are not used to being refused.` },
    ] },
  { id: 'vannius', image: '⚓', title: () => 'Vannius\' People',
    text: () => 'Vannius, king of the Quadi since Drusus set him over them thirty years ago, has been driven out by his sister\'s sons Vangio and Sido and by Vibilius of the Hermunduri. Caesar would not send the legions to save him, but promised him refuge. The king has fled to the fleet on the river, and his people are crossing after him with their families and herds, to the bank you hold. Envoys of Vangio, the new king, are already at your gate.',
    answers: [
      { label: 'Receive them and give them land, as Caesar promised.', d: { regard: -2, prosp: 2, merit: 3 }, note: 'saw Vannius\' people given land on your bank',
        says: () => 'Vannius\' people are given land on this side of the river. Vangio\'s envoys take the news home without a quarrel.' },
      { label: 'Send them back to Vangio.', d: { regard: 8, merit: -4, dignitas: -2 }, note: 'had Vannius\' people sent back to him',
        says: () => 'The refugees are turned back at the water. Vangio is grateful; Caesar, who promised refuge, will not be.' },
      { label: 'Take the fighting men into the auxilia, and settle the rest.', d: { regard: -2, raid: -3, merit: 4 }, note: 'saw Vannius\' warriors take Rome\'s oath',
        says: () => 'Vannius\' warriors take the oath under the standards; their families are given land behind the forts.' },
    ] },
  { id: 'crafts', image: '🏰', title: () => 'King Decebalus\' Request',
    text: (_s, c) => `Under the peace Caesar made with him, King Decebalus has had money from Rome and the promise of craftsmen of every trade, for peace and for war. His envoy ${String(c.envoy ?? 'a Dacian noble')} comes to you with a list: masons, smiths, carpenters who can build a wall of squared stone, and men who know how to make the engines that throw stones.`,
    answers: [
      { label: 'Send the craftsmen the treaty promised, of every kind.', d: { regard: 12, raid: -5, trade: 6 }, note: 'had Roman craftsmen of every trade from you',
        says: () => 'The craftsmen go north over the river with their tools. In the Dacian hills the walls will rise faster now.' },
      { label: 'Send masons and smiths, but no engine-makers.', d: { regard: 4, raid: -2 }, note: 'had masons and smiths from you, but no engine-makers',
        says: () => 'Masons and smiths go over the river; the men who know the engines stay in camp.' },
      { label: 'Refuse, and write to Caesar that the treaty must wait.', d: { regard: -10, raid: 5, merit: 2 }, note: 'was refused the craftsmen of the treaty',
        says: () => 'The envoy goes home empty-handed, and the king will hear why.' },
    ] },
  { id: 'transdanubians', image: '🌾', title: () => 'A Hundred Thousand Across the River',
    text: (s, c) => (kindOf(c) === 'governor'
      ? `The chiefs of the peoples beyond the Danube ask to bring them over to this bank, to live under Rome and pay tribute: more than a hundred thousand, with their wives and children and their chiefs or kings. ${name(c)}, one of the chiefs, waits at the crossing for your answer and asks where they will live and what they must pay.`
      : `The governor has decided to bring the peoples beyond the Danube over to this bank to pay tribute: more than a hundred thousand of them, with their wives and children and their chiefs or kings. You and ${menOf(s, kindOf(c))} are to receive them at the crossing and count them onto the land. ${name(c)}, one of their chiefs, comes over first, and asks where his people will live and what they must pay.`),
    answers: [
      { label: 'Give them good land and count the tribute fairly.', d: { regard: 10, raid: -6, prosp: 3, merit: 3 }, note: 'was counted onto good land by you',
        says: () => 'They come over in their thousands, family by family, and are counted onto land that will feed them.' },
      { label: 'Take the chiefs\' sons as hostages before they cross.', d: { regard: -4, raid: -8, merit: 2 }, note: 'gave you his son before his people crossed',
        says: () => 'The chiefs\' sons cross first, and stay behind the forts as pledges.' },
      { label: 'Count them hard, and take your share.', d: { money: 1000, regard: -12, raid: 5 }, p: 0.25, risk: { merit: -6, dignitas: -3 }, riskText: 'the governor\'s clerks find the counts do not agree',
        note: 'was counted hard by you at the crossing', says: () => `The count is hard and slow, and ${den(1000)} sticks to your fingers.` },
    ] },
  { id: 'brittunculi', image: '🧾', title: () => 'A Note on the Britons',
    text: (s, c) => `Among the papers your predecessor left in the fort is a note on the Britons, written by an officer who had fought them: "The Britons have no armour. There are very many horsemen. The horsemen do not use swords, nor do the wretched little Britons mount to throw javelins." Beyond ${lineOf(s, provOf(c))}, the young men of ${name(c)} ride the moors where it was written.`,
    answers: [
      { label: 'Drill your men against horsemen who will not close.', d: { raid: -6, merit: 4, stress: 2 }, noChief: true, note: '',
        says: () => 'All summer the men drill against riders who throw from a distance and will not close.' },
      { label: 'Copy it out for the governor, with your own notes.', d: { merit: 3, dignitas: 1, learning: 1 }, noChief: true, note: '',
        says: () => 'The note goes to the governor in your own hand, with a page of your own on the country.' },
      { label: 'Leave it in the box with the duty rosters.', d: { stress: -2 }, noChief: true, note: '',
        says: () => 'The note goes back in the box. Someone else can read it.' },
    ] },
  { id: 'arrian', image: '⚓', title: () => 'The Forts of the Black Sea',
    text: (_s, c) => `Flavius Arrianus, Caesar's legate in Cappadocia, is to inspect the forts along the Black Sea, and men of the eastern army must go with him: you are one of them. The road runs from Trapezus to Apsarus, where five cohorts wait for the pay that comes with you, and on to Phasis, where four hundred picked men hold the fort at the river's mouth. Along the coast every people has a king, and every king holds his throne from Caesar: Malassas of the Lazi, Rhesmagas of the Abasgi and Spadagas of the Sanigae from Hadrian himself, Julianus of the Apsilae from his father. ${name(c)} comes down to the shore to greet the legate's party.`,
    answers: [
      { label: 'Sit with the kings and hear their troubles.', d: { regard: 10, learning: 1 }, note: 'sat with you on the shore at Phasis',
        says: () => 'You hear of mountain feuds, of the Alans beyond the passes, of which king owes which a daughter. Malassas presses your hand when you part.' },
      { label: 'Go over the forts\' walls and ditches with the legate.', d: { merit: 5, dignitas: 1 }, noChief: true, note: '',
        says: () => 'You walk every rampart with the legate, and he writes your name into his report to Caesar.' },
      { label: 'Take the kings\' gifts and promise to speak for them.', d: { money: 600, regard: 4 }, p: 0.2, risk: { merit: -5 }, riskText: 'the legate notes the gifts in his report',
        note: 'gave you gifts on the shore at Phasis', says: () => `The kings' gifts are generous: ${den(600)} in gold and silver.` },
    ] },
  { id: 'hostages', image: '⛓', title: () => 'The Arsacid Hostages',
    text: (_s, c) => {
      const who = kindOf(c) === 'centurion' ? 'You received them first at the river, on the governor\'s orders' : kindOf(c) === 'governor' ? 'Your centurion received them first at the river' : 'A centurion sent by the governor of Syria received them first at the river';
      return `King Vologaeses, to keep the peace and rid himself of rivals, is giving up the noblest of the Arsacids as hostages. ${who}; now a prefect of Corbulo's has come to take them to Corbulo, and the two sides are quarrelling at the crossing while the hostages and the king's envoys look on. ${name(c)}, the eldest of the hostages, asks you whose prisoners they are.`;
    },
    answers: [
      { label: 'Hand them to Corbulo\'s prefect.', d: { regard: 2, merit: -2, dignitas: 2 }, note: 'was handed to Corbulo by you',
        says: () => 'The hostages go to Corbulo, and so does the credit.' },
      { label: 'Hold them for the governor of Syria.', d: { regard: -4, merit: 4 }, note: 'was held for the governor of Syria by you',
        says: () => 'You hold them. Corbulo\'s prefect rides off to complain.' },
      { label: 'Let the hostages and the envoys choose.', d: { regard: 8, dignitas: 1 }, note: 'was let choose by you, and chose Corbulo',
        says: () => 'They choose Corbulo, for his fame; but they will remember who let them choose.' },
    ] },
  { id: 'subsidy', image: '💰', title: () => 'The Payments Are Cut',
    text: (_s, c) => (c.v === 'roxolani'
      ? `${name(c)}, king of the Roxolani, complains that the yearly payments Rome made his people have been cut, and he sends to you before he sends to Caesar.`
      : c.v === 'goths'
        ? `Caesar has stopped the payments the Goths had from Rome, and ${name(c)} has come ${wet(c) ? 'down to the river' : 'to the frontier'} to ask why, with more warriors behind him than an envoy needs.`
        : `The Alamanni's envoys went to the court for the gifts owed them by custom, and were given less than the custom, and cheap things. ${name(c)} has brought the gifts to your gate and thrown them on the ground.`),
    answers: [
      { label: 'Write to Caesar for the payments in full.', d: { regard: 10, raid: -6, influence: -2 }, note: 'had you write to Caesar for his people\'s payments',
        says: (_s, c) => `Your letter goes to Caesar. On the far ${wet(c) ? 'bank' : 'side'} they wait for the answer, and keep their young men at home.` },
      { label: 'Make up part of it from your own purse.', d: { money: -1000, regard: 6, raid: -3 }, note: 'had part of his people\'s payment from your own purse',
        says: () => 'You pay part of it yourself. It buys a season\'s quiet, perhaps more.' },
      { label: 'Tell him Rome pays what it pleases.', d: { regard: -12, raid: 8 }, note: 'was told Rome pays what it pleases',
        says: (_s, c) => `${name(c)} goes back ${overTo(c)}. The young men will hear what you said.` },
    ] },
  { id: 'centmarket', image: '🪙', title: () => 'Once a Month, Before a Centurion',
    text: (_s, c) => `Under the peace Commodus made, the Marcomanni may gather only once a month, in one place, with a Roman centurion present.${kindOf(c) === 'centurion' ? ' This month the centurion is you.' : ''} ${name(c)} asks leave for a second gathering this month: ${his(c)} father is dead, and ${his(c)} people must come together to burn him and drink to his name.`,
    answers: [
      { label: 'Allow it, with a centurion there.', labelFn: (_s, c) => (kindOf(c) === 'centurion' ? 'Allow it, and be there yourself.' : 'Allow it, with a centurion there.'), d: { regard: 8, trade: 3, raid: 1 }, note: 'was allowed a gathering for his father\'s pyre',
        says: () => 'The pyre burns on the far side, and a Roman watches the drinking from the edge of the firelight.' },
      { label: 'Allow it, without a Roman watching.', d: { regard: 12, raid: 4 }, note: 'was allowed to gather unwatched for his father\'s pyre',
        says: () => 'They burn the dead man and drink to him with no Roman there. What else was said around that fire, you will never know.' },
      { label: 'The terms are the terms.', d: { regard: -6, raid: -2, merit: 2 }, note: 'was refused a gathering for his father\'s pyre',
        says: (_s, c) => `${name(c)} burns ${his(c)} father on the next monthly gathering, under Roman eyes.` },
    ] },
  { id: 'maeatae', image: '💰', title: () => 'The Price of Peace',
    text: (_s, c) => `The Maeatae, who live by the cross-wall that cuts the island in two, are arming, and the Caledonians beyond them have broken their promises and will help them. The governor has no men to spare ${c.v === 'gaul' ? 'while Caesar fights for the empire in Gaul' : 'while Caesar is far away in the East'}. ${name(c)} of the Maeatae offers peace, for a great sum, and a few captives returned.`,
    answers: [
      { label: 'Urge the governor to pay.', d: { raid: -8, regard: 6, merit: -2 }, note: 'was paid for peace on your counsel',
        says: () => 'The governor pays. The captives come home thin, and the north is quiet for a while.' },
      { label: 'Refuse, and hold the forts.', d: { raid: 6, regard: -6, merit: 3 }, note: 'was refused his price by you',
        says: () => 'No money goes north. The forts are put in order for what comes.' },
      { label: 'Pay for the captives from your own purse.', d: { money: -1000, dignitas: 3, clients: 2, regard: 2 }, note: 'sold you back the captives',
        says: () => 'You buy the captives back yourself, and they will not forget whose money it was.' },
    ] },
  { id: 'nile', image: '⚓', title: () => 'To the Source of the Nile',
    text: (_s, c) => `Two centurions have come up the river with Caesar's orders to find the source of the Nile: Nero, they say, loves the truth above everything. They need boats beyond the cataract, guides, and letters to the king of the Aethiopians, whose envoy ${name(c)} is at Philae for the market.`,
    answers: [
      { label: 'Give them boats and your own letters to the king.', d: { money: -500, regard: 8, dignitas: 2 }, note: 'carried your letters to his king for Caesar\'s explorers',
        says: () => 'They come back down the river before the year is out with a tale of marshes so vast that no boat could pass and no man on foot, and of two rocks with a great river pouring between them.' },
      { label: 'Send them on with what they brought.', d: { stress: -1 }, noChief: true, note: '',
        says: () => 'They go on up the river with what they brought. You do not hear of them again for a long time.' },
      { label: 'Ask the king\'s envoy to see them safely through.', d: { regard: 4, learning: 1 }, note: 'saw Caesar\'s explorers through his king\'s country for you',
        says: () => 'The king equips them and commends them to the kings beyond him, and they go further than any Roman has gone.' },
    ] },
  { id: 'throne', image: '👑', title: () => 'The Golden Throne',
    text: (s, c) => `Envoys of ${rulerNow(s, 'parthia') ?? 'the King of Kings'} wait at the crossing with a letter for Caesar, and ${name(c)}, the first of them, asks you to send it on: their king wants back the golden throne of the Arsacids, which Trajan carried off from Ctesiphon, ${c.v === 'pius' ? 'and which Caesar now refuses to give back at all.' : 'and which Rome has promised to return.'}`,
    answers: [
      { label: 'Send it on, with a word for them.', d: { regard: 6, att: 2, influence: -1 }, note: 'had you speak for the throne\'s return',
        says: () => 'The letter goes to Caesar with a line of yours on top.' },
      { label: 'Send it on, and nothing more.', d: { regard: 1 }, note: 'had his king\'s letter sent on by you',
        says: () => 'The letter goes on to Caesar.' },
      { label: 'Send them home: the throne was won in war.', d: { regard: -6, att: -2, dignitas: 1 }, note: 'was sent home from the river by you',
        says: () => 'The envoys go home with their letter.' },
    ] },
  { id: 'nisibis', image: '🏺', title: () => 'Trade Only at Nisibis',
    text: (_s, c) => `By the treaty Narseh signed, all trade between the two empires goes through Nisibis, where the customs men of both sides can watch it. ${name(c)}, a Persian of rank with a train of silk and pepper behind him, asks to cross at your post instead and save the long road round.`,
    answers: [
      { label: 'Let him cross here, this once.', d: { regard: 8, trade: 6, merit: -4 }, p: 0.2, risk: { merit: -6 }, riskText: 'the customs men at Nisibis complain',
        note: 'was let cross by you, outside the treaty', says: () => 'His camels cross at your post, and the silk is in the markets of Syria a month early.' },
      { label: 'Send him on to Nisibis with an escort.', d: { regard: 3, merit: 2 }, note: 'was escorted to Nisibis by your men',
        says: () => 'He goes the long way round, with your men to see him there safely.' },
      { label: 'Seize the goods as smuggled.', d: { regard: -12, trade: -6, money: 600, merit: 2 }, note: 'lost his goods to you at the river',
        says: () => `The silk is seized, and ${den(600)} of it is your share.` },
    ] },
  { id: 'ptolemy', image: '👑', title: () => 'An Ivory Sceptre',
    text: (s, c) => `Tacfarinas is dead, and the Senate, remembering King Ptolemy's help in the war, has revived an old honour: a senator is on his way with an ivory sceptre and an embroidered toga, to greet Ptolemy as king, ally and friend. You are to see the envoy to the king's frontier with ${menOf(s, kindOf(c))}, and the king has sent ${String(c.envoy ?? 'a noble of his court')} to meet you.`,
    answers: [
      { label: 'Escort the envoy yourself, with all ceremony.', d: { regard: 10, merit: 3 }, note: 'was honoured by Rome under your escort',
        says: () => 'You ride with the envoy to the frontier, and the king receives the sceptre with all his court around him.' },
      { label: 'Ask the king for Moorish horse for the frontier.', d: { regard: -2, raid: -6 }, note: 'lent you Moorish horse for the frontier',
        says: () => 'The king lends you a troop of his horsemen, as a friend should.' },
      { label: 'Send a centurion with the envoy.', d: { regard: -4, stress: -2 }, note: 'was honoured by Rome under a centurion\'s escort',
        says: () => 'A centurion escorts the envoy. The king notices who did not come.' },
    ] },
  { id: 'iazyges', image: '🐎', title: () => 'The Road Through Dacia',
    text: (_s, c) => `Since the peace with Marcus, the Iazyges may cross Dacia to deal with their kin the Roxolani, as often as the governor gives them leave. ${name(c)} of the Iazyges is at your post with forty horsemen and a herd of horses for the Roxolani, and asks to ride through.`,
    answers: [
      { label: 'Let them through.', d: { regard: 8, trade: 6, raid: 2 }, note: 'was let through Dacia by you',
        says: () => 'The horsemen ride through, and are back in a month with Roxolan silver.' },
      { label: 'Let them through, with an escort of your men.', d: { regard: 4, trade: 4, stress: 1 }, note: 'was escorted through Dacia by your men',
        says: () => 'They ride through with your men beside them every mile.' },
      { label: 'Not this time.', d: { regard: -8, raid: 3 }, note: 'was refused the road through Dacia',
        says: (_s, c) => `${name(c)} turns ${his(c)} horses round.` },
    ] },
];

const EV: Record<string, EventDef> = {};
for (const sc of SCENES) {
  EV[`ripa_${sc.id}`] = {
    id: `ripa_${sc.id}`, image: sc.image,
    title: sc.title,
    valid: (s, c) => live(s, c),
    text: sc.text,
    options: sc.answers.map((a) => ({
      label: a.label,
      labelFn: a.labelFn,
      hint: (s: GameState, c: Ctx) => hintOf(s, c, a),
      blocked: (s: GameState) => moneyBlock(s, a),
      effect: (s: GameState, c: Ctx) => runAnswer(s, c, a),
    })),
  };
}
Object.assign(EVENTS, EV);

/** For the tests: the scenes' ids (each is the event ripa_<id>), the answers of one with what each does, and a dated
 *  scene's premise on the post the state holds now (its context, or undefined). */
export const RIPA_SCENES = SCENES.map((x) => x.id);
export type { Fx as RipaFx, Answer as RipaAnswer };
export const ripaAnswers = (id: string): Answer[] => SCENES.find((x) => x.id === id)?.answers ?? [];
export function ripaFit(s: GameState, id: string): Ctx | undefined {
  const p = ripaPost(s);
  return p && HIST_FITS[id] ? HIST_FITS[id](s, p) : undefined;
}
/** For the tests and the card: the provinces a frontier is written for. */
export const FRONTIER_PROVS = Object.keys(FRONTIERS);
