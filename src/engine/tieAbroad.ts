// An inherited tie abroad (R401). A Roman house of any standing had its friendships beyond the frontier, and a son
// came into them with the house: an old guest-friendship (hospitium, sealed with a bronze token broken in two, each
// family keeping half) or a king's regard won by a forebear's service, trade or embassy. At the start of a game the
// player's house holds one, drawn from its background and the year: the old houses' friendships with kings, the
// traders' partners at Alexandria, Petra or Panticapaeum, a soldier father's comrade among the Numidian horse.
// The choice is read from the state of the dice without rolling them, so a seed gives the same world it always gave.
// R468: a house holds no tie with a people Rome has not met (data/firstContact.ts knownToRome); a merchant's partner, a
// soldier's comrade and a kinsman bear their people's plain names, never a man history names in his years; and the
// trading houses of the empire's starts have more partners than the Bosporan grain factor: the amber road, the myrrh
// of Muza and, after the peace of AD 298, the silk of Nisibis.
import type { Background, GameState } from './types';
import { POWER_DEFS, footingIn, powerExists } from '../data/powers';
import { knownToRome } from '../data/firstContact';
import { foreignOf } from './foreignState';
import { hostNames, hostTown, plainHosts } from './hospites';
import { OLD_TIE_NOTE, knowExterus } from './exteri';
import { log } from './util';

const OLD: Background[] = ['patrician', 'nobilis', 'heir'];
const TRADE: Background[] = ['novus', 'plebs'];

/** Who in the house did it, by how long ago it was: "your father", "your grandfather", … */
export function forebear(start: number, then: number): string {
  const y = start - then;
  return y <= 1 ? 'an uncle of yours' : y <= 40 ? 'your father' : y <= 70 ? 'your grandfather' : y <= 100 ? 'your great-grandfather' : 'a forebear of your house';
}
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export interface Tie {
  id: string;
  power: string;
  /** the years a game may open in with this tie */
  from: number;
  to: number;
  bgs: Background[];
  /** the court's regard for the house at the start (data/powers.ts regard, −100…100) */
  regard: number;
  /** a noble of that court is the house's guest-friend */
  friend: boolean;
  /** the friend is a private man (a merchant, a soldier's comrade, a kinsman), not a noble of the court: he bears one of
   *  his people's plain names (engine/hospites.ts plainHosts), never a man history names in his years */
  plain?: boolean;
  /** how the house came by it, as a sentence without its full stop */
  how: (s: GameState, bg: Background, friend: string, town: string) => string;
}

export const TIES: Tie[] = [
  // the ten legates who settled Asia after Magnesia and gave Eumenes II the lands of Antiochus (Livy 37.55–56, 38.38–39).
  // Listed first since R468: a start takes the tie at rng % n, and this order keeps the ties the tests' seeds read at the
  // 140 and 91 BC starts now that the Seleucid letter opens there too
  { id: 'asia_ten', power: 'pergamon', from: -188, to: -134, bgs: OLD, regard: 20, friend: true,
    how: (s, _b, f, t) => `${cap(forebear(s.year, -188))} sat among the ten legates who settled Asia after Magnesia in 188 BC and gave King Eumenes the lands Antiochus lost; the Attalids have counted your house among their friends ever since, and ${f} of ${t} is your guest-friend` },
  // Rome and Ptolemy II exchanged embassies in 273 BC (Livy, Periochae 14; Dionysius of Halicarnassus 20.14)
  { id: 'alexandria_envoys', power: 'ptolemies', from: -218, to: -31, bgs: OLD, regard: 20, friend: true,
    how: (s, _b, f, t) => `${cap(forebear(s.year, -273))} was among the envoys Rome sent to Alexandria in 273 BC, when King Ptolemy first asked for the friendship of the Roman people, and the court has written to your house in Greek in every generation since; ${f} of ${t} keeps the other half of your house's guest-token` },
  // Masinissa's horse on Scipio's wings at Zama (Livy 30.33–35; Polybius 15.9–14). The friend bears a plain name: the
  // court's dated men include Masintha, the "young noble" Caesar defended in 62 BC (Suetonius, Julius 71), and an
  // inherited guest-friend is a man of forty or fifty
  { id: 'zama', power: 'numidia', from: -201, to: -47, bgs: OLD, regard: 20, friend: true, plain: true,
    how: (s, _b, f) => `${cap(forebear(s.year, -202))} fought beside Masinissa's horsemen at Zama in 202 BC, and the kings of Numidia still send your house a lion's skin at the Saturnalia; ${f}, a noble of their court, is your guest-friend` },
  // the envoys of Judas Maccabaeus and the treaty cut in bronze (1 Maccabees 8.17–32)
  { id: 'maccabees', power: 'judaea', from: -161, to: -64, bgs: OLD, regard: 15, friend: true,
    how: (s, _b, f, t) => `${cap(forebear(s.year, -161))} sat in the Senate in 161 BC when Eupolemus and Jason came from Judas Maccabaeus to ask for the friendship of the Roman people, and spoke for the treaty that was cut in bronze; the high priests have remembered your house since, and ${f} of ${t} is your guest-friend` },
  // Sulla on the Euphrates receives Orobazus, the first Parthian envoy to Rome (Plutarch, Sulla 5)
  { id: 'euphrates', power: 'parthia', from: -96, to: -70, bgs: OLD, regard: 10, friend: false,
    how: (s) => `${cap(forebear(s.year, -96))} stood behind Sulla on the bank of the Euphrates in 96 BC when Orobazus, the first envoy of the Parthian king to treat with Rome, was received there, and the court of the King of Kings has not forgotten the names of the Romans who were present` },
  // Deiotarus' Galatians, drilled and armed in the Roman manner, fought for Rome against Mithridates (Cicero, For King
  // Deiotarus 24–27; Caesar, Alexandrian War 34)
  { id: 'deiotarus', power: 'galatians', from: -70, to: -26, bgs: [...OLD, 'miles'], regard: 15, friend: true,
    how: (s, b, f, t) => `${cap(forebear(s.year, -73))} served ${b === 'miles' ? 'in the ranks' : 'as a tribune'} under Lucullus in the war against Mithridates beside King Deiotarus' Galatians, who drilled in the Roman manner, and ${f} of ${t} has been your house's guest-friend since` },
  // Rhandeia, AD 63: Tiridates lays his diadem before Nero's statue in Corbulo's camp (Tacitus, Annals 15.28–29)
  { id: 'corbulo', power: 'armenia', from: 63, to: 113, bgs: [...OLD, 'miles'], regard: 15, friend: true,
    how: (s, b, f, t) => `${cap(forebear(s.year, 63))} served under Corbulo in Armenia${b === 'miles' ? ' with the Third Gallica' : ''}, and was at Rhandeia in AD 63 when Tiridates laid his diadem at the foot of Nero's statue to receive it again from Rome; ${f}, a noble of the court at ${t}, has been your house's guest-friend since` },
  // Trajan's march into Armenia in AD 114 (Dio 68.19–20)
  { id: 'armenia_old', power: 'armenia', from: 117, to: 286, bgs: [...OLD, 'miles', 'provincial'], regard: 15, friend: true,
    how: (s, _b, f, t) => `Since ${forebear(s.year, 114)} rode with Trajan into Armenia in AD 114, the Arsacid kings of Armenia have counted your house among their friends, and ${f} of ${t} keeps the other half of your guest-token` },
  // the peace of Nisibis, AD 298, gives Armenia back to Tiridates III (Peter the Patrician, fr. 14)
  { id: 'tiridates_iii', power: 'armenia', from: 298, to: 330, bgs: [...OLD, 'miles', 'provincial'], regard: 15, friend: true,
    how: (s, _b, f, t) => `${cap(forebear(s.year, 298))} marched with Galerius when the peace of AD 298 gave Armenia back to King Tiridates, and ${f} of ${t}, who rode in the king's guard, has been your house's guest-friend since` },
  // The peace of Apamea, 188 BC: "friendship between Antiochus and the Romans for all time" (Polybius 21.42.1), the
  // king's oath taken by legates sent to him (Livy 38.39.1), and Rhoeteum and Gergithus given to Ilium, not for any
  // service but in memory of the kinship (Livy 38.39.10). R454's tie was the Senate's letter to King Seleucus about Ilium
  // (Suetonius, Claudius 25.3), a letter that is doubted; Rome first dealt with the Seleucids in 200 BC
  // (data/firstContact.ts), so since R468 the tie opens at Apamea, not in 218 BC (the Bargusii take its place), and keeps
  // its id for saves
  { id: 'ilium_letter', power: 'seleucids', from: -188, to: -84, bgs: OLD, regard: 10, friend: true,
    how: (s, _b, f, t) => `${cap(forebear(s.year, -188))} went with the legates who took King Antiochus' oath to the peace of Apamea in 188 BC, which wrote friendship between the king and the Roman people for all time, and heard them give the men of Ilium, Rome's kin, two towns of the Troad in memory of their common blood; the court at ${t} keeps the names of the Romans who took the oath, and ${f} is your house's guest-friend there` },
  // R468: after Saguntum fell, the envoys who declared war at Carthage crossed into Spain to seek friends: the Bargusii,
  // weary of Punic rule, received them kindly, and the Volciani sent them away (Livy 21.19.6–11; Polybius 3.20)
  { id: 'bargusii', power: 'iberians', from: -218, to: -206, bgs: OLD, regard: 12, friend: true,
    how: (s, _b, f) => `${cap(forebear(s.year, -218))} went with the envoys Rome sent to Carthage when Saguntum fell, and crossed with them into Spain to seek friends there: the Volciani sent them away, but the Bargusii, weary of Carthage's rule, received them kindly, and ${f}, who lodged him among the Bargusii, has been your house's guest-friend since` },
  // R454: more than one tie where a start offered only one.
  // Phraates IV sent his four sons, with their wives and sons, to Augustus as pledges in 10 BC (Strabo 16.1.28; Res
  // Gestae 32; Tacitus, Annals 2.1–2)
  { id: 'phraates_sons', power: 'parthia', from: -9, to: 113, bgs: OLD, regard: 10, friend: true,
    how: (s, _b, f, t) => `${cap(forebear(s.year, -10))} lodged one of the four sons of King Phraates when the king sent them to Augustus in 10 BC as pledges of his good faith, and the Arsacid court has counted your house a friend since; ${f} of ${t} keeps the other half of your guest-token` },
  // Gaius gave Antiochus IV back Commagene in AD 38, with the revenues of its years as a province (Dio 59.8.2); the
  // king's troops fought for Corbulo in Armenia (Tacitus, Annals 13.7, 13.37) until Vespasian took the kingdom in AD 72
  // (Josephus, Jewish War 7.219–243)
  { id: 'commagene_restored', power: 'commagene', from: 38, to: 71, bgs: [...OLD, 'miles'], regard: 15, friend: true,
    how: (s, b, f, t) => b === 'miles'
      ? `${cap(forebear(s.year, 58))} served with Corbulo's army in Armenia beside the troops King Antiochus of Commagene sent him, and ${f} of ${t}, who led a company of them, has been your house's guest-friend since`
      : `${cap(forebear(s.year, 38))} sat in the Senate in AD 38 when Gaius gave King Antiochus back his father's kingdom of Commagene, with the revenues of the years it had been a province; ${f}, of the king's household at ${t}, has been your house's guest-friend since` },
  // Julius Aquila held the Bosporus for Cotys with a few cohorts against his brother Mithridates, AD 49 (Tacitus,
  // Annals 12.15–21); Cotys' line reigned there as Rome's clients for two centuries
  { id: 'cotys_aquila', power: 'bosporus', from: 49, to: 254, bgs: [...OLD, 'miles'], regard: 12, friend: true,
    how: (s, b, f, t) => `${cap(forebear(s.year, 49))} served ${b === 'miles' ? 'in one of the few cohorts' : 'as a tribune of the few cohorts'} Julius Aquila kept on the Bosporus in AD 49 to hold the throne for King Cotys against his brother Mithridates, and the court at ${t} has counted your house a friend since; ${f} is your guest-friend there` },
  // King Malichus of the Nabataeans sent Vespasian a thousand horse and five thousand foot, most of them archers, in
  // AD 67 (Josephus, Jewish War 3.68)
  { id: 'malichus_archers', power: 'nabataeans', from: 68, to: 105, bgs: [...OLD, 'miles'], regard: 12, friend: true,
    how: (s, b, f, t) => `${cap(forebear(s.year, 67))} served ${b === 'miles' ? 'in the ranks' : 'as a tribune'} with Vespasian's army in Galilee in AD 67, beside the archers King Malichus sent from ${t}, and ${f}, who led a troop of them, has been your house's guest-friend since` },
  // Pharasmanes of Iberia came to Rome with his queen; Antoninus let him sacrifice on the Capitol and set up his statue
  // on horseback in the temple of Bellona (Dio 70.2.1)
  { id: 'pharasmanes_rome', power: 'caucasus', from: 141, to: 330, bgs: OLD, regard: 12, friend: true,
    how: (s, _b, f, t) => `${cap(forebear(s.year, 141))} was among the senators who watched King Pharasmanes of Iberia sacrifice on the Capitol in the reign of Antoninus, when his statue on horseback was set up in the temple of Bellona, and the court has kept your house's name since; ${f} of ${t} is your guest-friend there` },
  // Galerius took Narseh's wives, sisters and children in the Persian camp, and the king's envoy Apharban begged for
  // them; the peace of AD 298 sent them home (Peter the Patrician, fragments 13–14; Festus, Breviarium 25)
  { id: 'narseh_queens', power: 'persia', from: 298, to: 336, bgs: [...OLD, 'miles'], regard: 10, friend: true,
    how: (s, b, f) => `${cap(forebear(s.year, 298))} ${b === 'miles' ? 'stood guard' : 'had charge'} over King Narseh's wives and children after Galerius took the Persian camp, and kept them with honour until the peace of AD 298 sent them home; ${f}, who came for them with the king's embassy, has been your house's guest-friend since` },
  // the Celtiberians vie with each other to lodge a stranger (Diodorus 5.34.1), and swore hospitality on bronze tokens
  // cut as clasped hands or beasts, each house keeping half (the hospitality tokens of Celtiberia)
  { id: 'celtiberian_token', power: 'iberians', from: -132, to: -81, bgs: ['miles'], regard: 12, friend: true, plain: true,
    how: (s, _b, f) => `${cap(forebear(s.year, -133))} served at Numantia under Scipio and stayed in Spain after it fell, and he and ${f}, a Celtiberian, broke a bronze token cut in the shape of two clasped hands, as the Celtiberians do when they swear to lodge each other; ${f} still keeps his half` },
  // the soldier's father and the Numidian horse that served with every Roman army in Africa and Spain
  { id: 'numidian_horse', power: 'numidia', from: -150, to: -47, bgs: ['miles'], regard: 15, friend: true, plain: true,
    how: (_s, _b, f) => `Your father served in Africa beside the Numidian horse, and shared his bread with ${f} when their column was cut off in the hills; the Numidian swore to repay it, and his letters still find your mother's door` },
  // (a man of the plebs has it from an uncle: what his own father did is told in the story of his name, data/lis.ts, R850)
  // wine up the Rhône and the Saône, "a slave for a jar" (Diodorus 5.26)
  { id: 'rhone_wine', power: 'gauls', from: -150, to: -51, bgs: TRADE, regard: 15, friend: true, plain: true,
    how: (_s, b, f, t) => `${b === 'plebs' ? 'Your father\'s brother carried' : 'Your father sold'} Campanian wine up the Rhône and the Saône, where the Gauls pay a slave for a jar, and ${f}, at ${t}, still owes your house the price of forty jars and a friendship he means to repay` },
  { id: 'alexandria_oil', power: 'ptolemies', from: -218, to: -31, bgs: TRADE, regard: 10, friend: true, plain: true,
    how: (_s, b, f) => `${b === 'plebs' ? 'Your father\'s brother loaded' : "Your father's ships carried"} Campanian oil and wine for Alexandria, and ${f}, who bought it for the king's table, counts your house a friend` },
  { id: 'antioch_glass', power: 'seleucids', from: -160, to: -65, bgs: TRADE, regard: 8, friend: true, plain: true,
    how: (_s, b, f, t) => `A Syrian glass-seller lodged ${b === 'plebs' ? "above your uncle's shop in the Subura" : "in your father's house"} for twelve years before he went home rich; ${f} still writes from ${t}, and your house is welcome at his door` },
  // from 65 BC, when Rome first dealt with the Nabataeans (data/firstContact.ts; R468)
  { id: 'incense', power: 'nabataeans', from: -65, to: 105, bgs: TRADE, regard: 10, friend: true, plain: true,
    how: (_s, b, f, t) => `${b === 'plebs' ? 'Your father\'s brother' : 'Your father'} bought frankincense and myrrh at Puteoli from the Nabataean caravan-men for twenty years, and ${f}, a merchant of ${t}, calls your house friend` },
  // the monsoon run from Myos Hormos to India (Strabo 2.5.12: 120 ships a year under Augustus)
  { id: 'pepper', power: 'india', from: -20, to: 400, bgs: TRADE, regard: 10, friend: true, plain: true,
    how: (_s, _b, f, t) => `Your uncle sailed with the monsoon from Myos Hormos to the pepper coast and came home rich enough to buy a farm, and ${f}, a merchant of ${t}, still writes to your house` },
  { id: 'bosporus_grain', power: 'bosporus', from: -63, to: 400, bgs: TRADE, regard: 10, friend: true, plain: true,
    how: (_s, b, f, t) => `${b === 'plebs' ? 'Your father\'s brother unloaded the ships that brought' : 'Your father shipped'} Bosporan wheat and salt fish from ${t}, and ${f}, the king's factor at the harbour there, counts your house a friend` },
  // R468: the trades of the empire's starts beside the grain of the Bosporus.
  // The amber road: a Roman knight sent by the man who gave Nero's games went from Carnuntum to the amber coast, some
  // 600 miles, and brought back amber enough to stud the nets of the arena (Pliny, Natural History 37.45); the Aestii
  // gather it in the shallows and marvel at the price they are paid (Tacitus, Germania 45.4–5)
  { id: 'amber', power: 'germans', from: 14, to: 350, bgs: TRADE, regard: 10, friend: true, plain: true,
    how: (_s, b, f) => `${b === 'plebs' ? 'Your father\'s brother drove the wagons' : "Your father's agents went"} north from Carnuntum on the amber road to the shore of the northern sea, where amber is gathered from the shallows, and ${f}, the German whose people saw the wagons safely through their country, still sends word by the traders who come down to the Danube` },
  // Muza, the Arab port of the Red Sea, "crowded with Arab shipowners and seamen", selling myrrh and frankincense to the
  // ships from Egypt (Periplus of the Erythraean Sea 21–24); the ships sailed from Myos Hormos and Berenice (Strabo
  // 2.5.12, 17.1.45)
  { id: 'myrrh', power: 'arabia_felix', from: -20, to: 400, bgs: TRADE, regard: 10, friend: true, plain: true,
    how: (_s, b, f, t) => `${b === 'plebs' ? 'Your father\'s brother sailed' : "Your father's ships sailed"} from Berenice down the Red Sea to Muza, the Arab port crowded with shipowners and seamen, for myrrh and frankincense, and ${f}, a merchant of ${t}, still sends your house the first myrrh of the year` },
  // the peace of AD 298 made Nisibis the one place where the two empires traded (Peter the Patrician, fragment 14)
  { id: 'nisibis_silk', power: 'persia', from: 299, to: 336, bgs: TRADE, regard: 8, friend: true, plain: true,
    how: (_s, b, f, t) => `${b === 'plebs' ? 'Your father\'s brother kept a stall' : 'Your father kept a counting-house'} at Nisibis, where since the peace of AD 298 all trade between the empires must pass, and bought silk there from ${f}, a merchant of ${t}, who counts your house a friend` },
  // the Italians of Delos, a free port from 166 BC (Polybius 30.31; Strabo 10.5.4)
  ...(['seleucids', 'pontus', 'bithynia', 'ptolemies'] as const).map((power): Tie => ({
    id: `delos_${power}`, power, from: -166, to: -89, bgs: ['socius'], regard: 10, friend: true, plain: true,
    how: (_s, _b, f, t) => `Your uncle's freedmen keep a counting-house on Delos among the Italians who have traded there since it was made a free port, and ${f}, an agent of the court at ${t}, is your family's old friend`,
  })),
  // the first Illyrian war: the consul Gnaeus Fulvius sailed against Queen Teuta, and the Parthini and Atintani gave
  // themselves into the friendship of the Roman people (Polybius 2.11)
  { id: 'illyrian_parthini', power: 'illyrians', from: -228, to: -200, bgs: [...OLD, 'miles'], regard: 15, friend: true,
    how: (s, b, f) => `${cap(forebear(s.year, -229))} served ${b === 'miles' ? 'in the ranks' : 'as a military tribune'} under the consul Gnaeus Fulvius when the fleet sailed against Queen Teuta in 229 BC, and lay sick through the winter among the Parthini after they gave themselves into the friendship of the Roman people; ${f}, in whose house he lay, still sends a jar of honey every spring` },
  // Brundisium, a Latin colony from 244 BC (Livy, Periochae 19), and the friendship Ptolemy II sought in 273
  { id: 'brundisium_alexandria', power: 'ptolemies', from: -218, to: -167, bgs: ['socius'], regard: 10, friend: true, plain: true,
    how: (_s, _b, f, t) => `Your family's ships have sailed from Brundisium to Alexandria since King Ptolemy first sought the friendship of the Roman people, with Apulian wool and wine out and linen and papyrus home, and ${f}, an agent of the king's household at ${t}, is your family's old friend` },
  // the Batavians, who were once a people of the Chatti and crossed the Rhine to the island, and gave Rome men and
  // arms in place of tribute (Tacitus, Histories 4.12; Germania 29)
  { id: 'batavian_kin', power: 'germans', from: 14, to: 69, bgs: ['provincial'], regard: 12, friend: true, plain: true,
    how: (_s, _b, f) => `Your father served his twenty-five years in a Batavian cohort on the Rhine and married a Batavian wife, whose people crossed the river from the Chatti long ago and still have kin on the far bank; her cousin ${f} is a man of weight among the free Germans there, and sends word by the traders who cross the river` },
  // the frontier families with kin across the Danube
  { id: 'across_danube', power: 'dacians', from: 89, to: 105, bgs: ['provincial'], regard: 15, friend: true, plain: true,
    how: (_s, _b, f, t) => `Your mother's people live across the Danube among the Dacians, and her brother's son ${f} sits in the king's council at ${t}` },
];

/** The ties the house could have inherited, as the game opens: its background's, in the year, at a court that stands,
 *  that Rome has met (R468: not a people Rome knows only by rumour) and that is not at war with Rome. */
export function tiesFor(s: GameState, bg: Background): Tie[] {
  return TIES.filter((t) => {
    const d = POWER_DEFS[t.power];
    return t.bgs.includes(bg) && s.year >= t.from && s.year <= t.to && !!d && powerExists(d, s.year) && !s.foreign?.[t.power]?.gone && knownToRome(s, t.power) && footingIn(d, s.year) !== 'war';
  });
}

/** A guest-friend at a king's court belongs to a house that Rome's envoys came from, or to one that traded there. A man from
 *  the ranks, an ally's or a provincial's son or a shopkeeper's boy has at most a private man for his friend, a father's
 *  comrade, a lodger or a cousin; the others earn theirs in play (R545e). The draw is not changed, so a seed that had such a
 *  private friend still has him. */
export const wouldHold = (bg: Background, t: Tie): boolean => [...OLD, 'novus'].includes(bg) || !!t.plain;

/** Give the house its inherited tie: the court's regard, the guest-friend, a line in the chronicle. Rolls no dice. */
export function inheritTie(s: GameState, bg: Background): Tie | undefined {
  const list = tiesFor(s, bg);
  if (!list.length) return undefined;
  const h = s.rng >>> 0;
  const t = list[h % list.length];
  if (!wouldHold(bg, t)) return undefined;
  const f = foreignOf(s, t.power);
  // a private man bears his people's plain names; a noble of the court may be the man history names in his years
  const names = t.plain ? plainHosts(s, t.power) : hostNames(s, t.power);
  const friend = t.friend && names.length ? names[(h >>> 8) % names.length] : '';
  const town = hostTown(t.power, friend, s.year);
  f.you = Math.max(f.you ?? 0, t.regard);
  // the friend is of the father's generation: 42–51 years old as the game opens (engine/senectus.ts ages him)
  if (friend) { f.friend = friend; knowExterus(s, t.power, friend, 'friend', { note: OLD_TIE_NOTE, born: s.year - 42 - ((h >>> 16) % 10) }); }
  s.sflags.tieAbroad = t.id;
  log(s, `${t.how(s, bg, friend, town)} (their regard for you +${f.you}${friend ? `; your guest-friend: ${friend}` : ''}).`, 'world');
  return t;
}

/** The inherited tie, if the house still holds the court it was with: for the World tab. */
export function inheritedTie(s: GameState): Tie | undefined {
  const id = s.sflags.tieAbroad;
  return id ? TIES.find((t) => t.id === id) : undefined;
}
