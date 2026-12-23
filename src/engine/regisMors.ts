// The king is dying (R462). A Roman house with a guest-friend at a foreign court heard of a king's last illness before
// the Senate did, and what it did with the news was remembered at the new court. When Ptolemy IV died, his ministers
// Sosibius and Agathocles hid his death and ruled for the boy king until the Alexandrians tore Agathocles apart in the
// stadium (Polybius 15.25–33); when Antiochus IV died in Persis, his nephew Demetrius, a hostage in Rome, asked the
// Senate for his father's throne and was refused (Polybius 31.2); Herod's sons argued his wills before Augustus
// (Josephus, Jewish Antiquities 17.219–249, 17.299–323); and the Parthian nobles sent to Rome for Vonones, a hostage
// there since boyhood (Tacitus, Annals 2.1–3).
//  - In the last year a dying ruler's dated reign counts (data/powers*.ts), three to nine months before the January his
//    heir is first named, the house's guest-friend at that court writes that the ruler is failing and whom the court
//    looks to: the heir, and where there is one, the regent, minister, queen or rival the friend asks your house to
//    stand with. Only from a court that stands, is at peace with Rome and has met it (data/firstContact.ts metRome),
//    only while the friend lives, and once a succession. The successions in DEATHBEDS are the rulers who died of age or
//    sickness, or whose end their court saw coming; a king killed in battle or murdered without warning sends no letter.
//  - Send a gift to the heir (when he reigns his court's regard holds, and he knows your house), stand with the regent
//    or rival (R484: history goes as it went whatever your house does, and the line tells it either way; what the odds
//    shown decide is your house's own fate: whether the new court forgives the gold and thinks the better of your house,
//    its regard rising, or holds it against you, its regard halving, and whether your friend keeps his place), carry
//    the news to the Senate or to Caesar first (dignitas, or Caesar's opinion, at the cost of the friend's own regard:
//    he wrote in confidence), or keep the letter to yourself.
//  - What a new reign does to the court's regard for your house (engine/foreign.ts successions asks accessionRegard):
//    it halves, as it always has; with a living guest-friend at that court to speak for your house it loses a quarter;
//    it holds for an heir won over in the scene, and for a king your house helped in his exile, and the line says why
//    (oweHouse: the Piper's loan and Herod's crown in engine/romeVisitors.ts).
// The state: flags.rmDone_<power> (the heir's first year, once the letter has come), sflags.rmWon_<power> (the heir the
// house sent a gift), sflags.rmSide_<power> (the succession whose side it took: "king>heir") and sflags.rmOwed_<power>
// ("king|what he owes your house"). All of it belongs to the house, not the man, and outlives him.
// R492: the man your house backed at that court (engine/aula.ts) is the friend who writes where he fits, before the
// guest-friend and even without one: at court under the dying king, warm to your house, neither king nor heir, and kept
// by history until the new reign. sflags.rmBy_<power> names him until the new reign is told, so the new court hears
// him speak for your house; history decides his own fate (data/aulici.ts), never the dice of the side's stake.
import { imperialNames } from './factionNames';
import type { Exterus, GameState } from './types';
import { EVENTS, openingIndex, openingText, rollOpening, type EventDef, type Opening } from './events';
import { POWER_DEFS, atSeat, civicPower, footingIn, rulerIn, type PowerDef } from '../data/powers';
import { metRome } from '../data/firstContact';
import { atWarWithRome, foreignOf, foreignView, powersNow, rulerNow } from './foreignState';
import { reigningPrinceps } from './court';
import { exterus, isWoman, knowExterus, moveRegard, plainName, regardOf } from './exteri';
import { hostTown } from './hospites';
import { backedWriter } from './aulaState';
import { chance, clamp } from './rng';
import { addOpinion, age, player } from './util';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const poss = (n: string) => (n.endsWith('s') ? `${n}'` : `${n}'s`);

/** What the letter and the new reign do. `wait`: months the letter waits for a quiet month (never past its window). A
 *  gift is a fifteenth of the purse, rounded to 100, between giftMin and giftMax; standing with a side costs the same. */
export const REGIS = {
  wait: 2, giftMin: 300, giftMax: 3000, backWin: 10,
  senateDig: 3, caesarOp: 6, betray: -15,
  /** what is left of the court's regard (above 20) at a new reign: with a guest-friend at court to speak for you, else */
  friendKeeps: 0.75, fallsTo: 0.5,
} as const;
/** The letter comes this many months before the January the heir is first named: from the earlier to the later. */
export const AHEAD: readonly [number, number] = [9, 3];
export const giftFor = (s: GameState): number => clamp(Math.round(s.player.money / 15 / 100) * 100, REGIS.giftMin, REGIS.giftMax);

// —— the successions a court saw coming ——
/** A man of the dying ruler's court the friend asks your house to stand with: the regent who will rule for a boy, a
 *  minister, a queen, or a rival. What became of him is history's, told at the new reign whichever way the dice fall
 *  (R484: a rival who lost never wins here); the dice thrown then decide only your house's part in it. */
interface Side {
  name: string;
  /** who he is, after his name in the friend's question */
  who: string;
  /** when the friend who writes is one of these men (his short name first): what he writes of himself instead */
  alt?: readonly (readonly [string, string])[];
  /** a woman (Musa, the Parthian queen) */
  she?: boolean;
  /** the odds the new court forgives your house its gold and thinks the better of it, and the odds the friend loses his
   *  place at court when it does not */
  p: number;
  fall: number;
  /** what history did at the new reign, told whichever way it goes for your house */
  then: string;
  /** why the new court thinks the better of your house (inside history), and why it holds the gold against it */
  spared: string;
  marked: string;
  /** how the friend loses his place when the court holds it against your house ({friend}: his short name) */
  down: string;
  /** what became of the man himself, if the friend who writes is he: dead, gone from the court, or still in his place */
  end: 'dies' | 'falls' | 'keeps';
}
export interface Deathbed {
  power: string;
  /** the dying ruler and his heir, as the dated list names them */
  king: string;
  heir: string;
  /** what ails him, as the friend writes it (after the ruler's name) */
  ill: string;
  /** whom the court looks to (after "The court") */
  court: string;
  /** the heir is a child, or not yet born: the gift goes to the people who keep him */
  boy?: boolean;
  /** the gift as the option names it, and what comes of it ({friend}, {heir}), when the plain one will not do */
  gift?: [string, string];
  side?: Side;
}

export const DEATHBEDS: readonly Deathbed[] = [
  // Attalus I collapsed while speaking to the Boeotians at Thebes in 197 BC, was carried home and died at seventy-two
  // (Livy 33.2.1–3, 33.21.1–5); he left four grown sons who kept the kingdom in concord (Polybius 18.41.8–10).
  { power: 'pergamon', king: 'Attalus I', heir: 'Eumenes II', ill: 'is past seventy and failing: his physicians no longer speak of the summer',
    court: 'looks to his eldest son Eumenes, and his brothers Attalus and Philetaerus will stand behind him, as the sons of this house do' },
  // Attalus II ruled as guardian of his nephew (Strabo 13.4.2), and would not be tempted against his brother in Rome
  // (Polybius 30.1–3).
  { power: 'pergamon', king: 'Eumenes II', heir: 'Attalus II', ill: 'is failing: he has been sick for years, and his brother Attalus already does most of a king\'s work',
    court: 'looks to Attalus, who will hold the throne for the king\'s young son, as the brothers of this house have always kept faith with each other' },
  // Attalus II lived to eighty-two (Lucian, Octogenarians 12); Attalus III grew poisonous plants in the palace gardens
  // (Plutarch, Demetrius 20).
  { power: 'pergamon', king: 'Attalus II', heir: 'Attalus III', ill: 'is past eighty, and failing at last',
    court: 'looks to his nephew Attalus, Eumenes\' son, a strange young man who keeps to the palace gardens and grows plants no gardener will touch' },
  // Philip, sick with remorse for the son he had put to death, meant to leave the throne to Antigonus, son of Echecrates,
  // nephew of his guardian Antigonus Doson, and died at Amphipolis before he could; Perseus took it (Livy 40.54–56).
  { power: 'macedon', king: 'Philip V', heir: 'Perseus', ill: 'has been sick in body and in mind since he put his son Demetrius to death, and his physicians do not expect him to see the spring',
    court: 'is split: the king has been showing Antigonus to the cities as though he meant him for his heir, and Perseus means to be at his father\'s bedside before anyone else',
    // The physician Calligenes hid the king's death until Perseus came (Livy 40.56.8–11). Perseus at his accession called
    // home the exiles, freed the prisoners, forgave what was owed to the crown and courted the Greeks (Polybius 25.3), and
    // sent to Rome to renew his father's friendship (Livy 40.58.8): the reason the new court may forgive your house.
    side: { name: 'Antigonus', who: 'son of Echecrates, nephew of the Antigonus who was the king\'s guardian', alt: [['Antigonus', 'the king has been showing him to the cities as his heir']],
      p: 0.2, fall: 0.5, end: 'falls',
      then: 'Philip dies at Amphipolis before he can make Antigonus his heir; his physician hides the death until Perseus comes, and Perseus is crowned',
      spared: 'Perseus, new on his throne, calls home the exiles and forgives what is owed to the crown to win friends in Greece and in Rome, and writes to your house as though it had always stood with him',
      marked: 'Perseus remembers whose gold went to Antigonus\' friends',
      down: '{friend} is driven from the court with the rest of Antigonus\' friends' } },
  // Antiochus IV died at Tabae in Persis, sick after his attempt on a temple in Elymais failed (Polybius 31.9); dying, he
  // named his Friend Philip guardian of his son, while Lysias held Antioch and the boy (1 Maccabees 6.14–17, 6.55–63;
  // Appian, Syrian Wars 46); his nephew Demetrius asked the Senate for his father's throne (Polybius 31.2).
  { power: 'seleucids', king: 'Antiochus IV', heir: 'Antiochus V', boy: true, ill: 'is sick in Persis, where his army failed to plunder a temple in Elymais, and his physicians do not expect him to see Antioch again',
    court: 'looks to his son Antiochus, a boy of nine, and to Lysias, who holds Antioch and the boy; but men say the king means to name his Friend Philip guardian instead. And in Rome his nephew Demetrius, a hostage since boyhood, will ask the Senate for his father\'s throne',
    // Philip came back with the ring and took Antioch while Lysias was fighting in Judaea; Lysias made peace with the Jews,
    // hurried back and took the city from him by force (1 Maccabees 6.55–63; Josephus, Jewish Antiquities 12.379–386).
    side: { name: 'Lysias', who: 'who holds Antioch and the boy, and means to keep both', p: 0.6, fall: 0.4, end: 'keeps',
      then: 'Philip comes back from Persis with the dead king\'s ring and takes Antioch while Lysias is fighting in Judaea; Lysias makes his peace with the Jews, hurries back, takes the city from him by force and keeps the boy king',
      spared: 'Lysias remembers who stood with him while Philip held his city',
      marked: 'But your gold reached Antioch while Philip held it, and Lysias, taking the city back, finds Roman silver in Philip\'s strongroom and believes your house paid both sides',
      down: 'Lysias sends {friend} from the court for it' } },
  // Ptolemy IV's ministers hid his death and ruled for the boy until the Alexandrians, led by Tlepolemus, the general at
  // Pelusium, tore Agathocles and his kin apart in the stadium (Polybius 15.25–33; his court, 14.11–12).
  { power: 'ptolemies', king: 'Ptolemy IV', heir: 'Ptolemy V', boy: true, ill: 'is failing, worn out by his feasts, and his ministers let no one into his rooms',
    court: 'looks to his son Ptolemy, a boy of five, and to the men who will rule for him',
    // Agathocles sent an envoy to Rome to court the Romans (Polybius 15.25.14), and the men who ruled for the boy after him
    // looked to Rome too: the reason the court that comes after him may forgive your house.
    side: { name: 'Agathocles', who: 'the king\'s favourite, who means to rule for the boy with Sosibius',
      alt: [['Sosibius', 'he and Agathocles mean to rule for the boy themselves'], ['Agathocles', 'he and Sosibius mean to rule for the boy themselves']],
      p: 0.35, fall: 0.5, end: 'dies',
      then: 'Agathocles and Sosibius hide the king\'s death and rule for the boy, until the Alexandrians rise behind Tlepolemus, the general at Pelusium, and tear Agathocles and his kin apart in the stadium',
      spared: 'The men who rule for the boy after him want Rome\'s friendship more than revenge, and ask no questions about your gold',
      marked: 'Tlepolemus\' men find your gold in Agathocles\' accounts',
      down: '{friend} is driven out of Alexandria with what is left of Agathocles\' people' } },
  // Ptolemy VIII's will left the kingdom to Cleopatra III and whichever son she chose; she wanted the younger, and the
  // Alexandrians made her take the elder (Justin 39.3.1–2; Pausanias 1.9.1); his bulk, Diodorus 33.28b.
  { power: 'ptolemies', king: 'Ptolemy VIII', heir: 'Ptolemy IX', ill: 'is old and failing, and fatter than ever',
    court: 'waits on his will, which leaves the kingdom to the queen and whichever of her sons she chooses: she wants the younger, Alexander, and Alexandria shouts for the elder, Ptolemy' },
  // Ptolemy IX died in 81 BC; Sulla sent young Alexander from Rome to marry Queen Berenice, and he reigned nineteen days
  // (Appian, Civil Wars 1.102); then the Alexandrians took the old king's son by a concubine, the Piper, neither royal by
  // birth nor in spirit (Cicero, On the Agrarian Law 2.42).
  { power: 'ptolemies', king: 'Ptolemy IX', heir: 'Ptolemy XII', ill: 'is old and failing, in a palace that has seen too many brothers fight for it',
    court: 'looks to his daughter, Queen Berenice. Sulla means to send young Alexander from Rome to marry her and reign, and there are those in the palace who would rather have one of the old king\'s sons by a concubine' },
  // Ptolemy XII left his kingdom to Cleopatra and her brother together and asked the Roman people to see his will done;
  // the eunuch Pothinus kept the boy (Caesar, Civil War 3.103, 3.108).
  { power: 'ptolemies', king: 'Ptolemy XII', heir: 'Cleopatra VII', ill: 'is failing, and has had his will written: his daughter Cleopatra and his elder son, a boy of ten, are to reign together, and he asks the Roman people to see it done',
    court: 'is already dividing between the girl and the boy\'s eunuch Pothinus',
    side: { name: 'Pothinus', who: 'the eunuch who keeps the boy Ptolemy and means to rule through him', p: 0.45, fall: 0.5, end: 'keeps',
      then: 'Cleopatra and her brother reign together, as their father\'s will said, and Pothinus keeps the boy and rules his council',
      spared: 'Pothinus remembers who stood with him',
      marked: 'Cleopatra, who means to rule alone while she can, learns whose gold went to her brother\'s eunuch',
      down: 'her people drive {friend} from the palace' } },
  // the kings of Pontus and Bithynia as data/powersEast.ts gives them; how Pharnaces, Mithridates IV, Prusias I (the
  // Lame) and Nicomedes II died is not told
  { power: 'pontus', king: 'Pharnaces I', heir: 'Mithridates IV', ill: 'is old and failing', court: 'looks to his brother Mithridates' },
  { power: 'pontus', king: 'Mithridates IV', heir: 'Mithridates V', ill: 'is failing', court: 'looks to his nephew Mithridates, King Pharnaces\' son' },
  { power: 'bithynia', king: 'Prusias I', heir: 'Prusias II', ill: 'is old and failing, and lamer than ever', court: 'looks to his son Prusias' },
  { power: 'bithynia', king: 'Nicomedes II', heir: 'Nicomedes III', ill: 'is old and failing', court: 'looks to his son Nicomedes' },
  // Socrates the Good, set up by Mithridates against his brother Nicomedes IV (Appian, Mithridatic Wars 10, 13)
  { power: 'bithynia', king: 'Nicomedes III', heir: 'Nicomedes IV', ill: 'is old and failing',
    court: 'looks to his son Nicomedes; but the king\'s other son Socrates, whom they call the Good, has friends at the court of Mithridates' },
  // Ariarathes V was called Mithridates before he reigned (Diodorus 31.19.7–8)
  { power: 'cappadocia', king: 'Ariarathes IV', heir: 'Ariarathes V', ill: 'is old and failing', court: 'looks to his son Mithridates, who will take his father\'s name when he reigns' },
  // Ariobarzanes gave his kingdom to his son in Pompey's presence (Valerius Maximus 5.7 ext. 2)
  { power: 'cappadocia', king: 'Ariobarzanes I', heir: 'Ariobarzanes II', ill: 'is old and tired, and means to set the diadem on his son\'s head while he lives, before Pompey\'s eyes if Pompey will come to see it done',
    court: 'looks to his son Ariobarzanes' },
  // Tigranes lived eighty-five years (Lucian, Octogenarians 15); Artavasdes wrote tragedies (Plutarch, Crassus 33)
  { power: 'armenia', king: 'Tigranes II', heir: 'Artavasdes II', ill: 'is eighty-five, and failing at last', court: 'looks to his son Artavasdes, who writes tragedies in Greek' },
  // Josephus, Jewish Antiquities 13.299–302 (John Hyrcanus' wishes), 13.314–320 (Aristobulus' sickness; his widow frees
  // his brothers), 13.398–404 (Alexander's fever and his counsel to the queen), 13.405–432 and 14.4–7 (Alexandra's
  // sons; Hyrcanus gives way at Jericho), 17.168–199 (Herod's last illness), 17.188–190, 17.224–249, 17.299–323 (the
  // wills argued before Augustus).
  { power: 'judaea', king: 'John Hyrcanus', heir: 'Aristobulus I', ill: 'is old and failing',
    court: 'knows what he means to do: leave the government to his widow and the high priesthood to his eldest son Aristobulus, and Aristobulus does not mean to share' },
  { power: 'judaea', king: 'Aristobulus I', heir: 'Alexander Jannaeus', ill: 'is sick and spitting blood, and the palace says it is grief for his brother Antigonus, whom his guards killed on his word',
    court: 'looks to his widow, Queen Salome, who holds the keys of the prison where his brothers are kept, and to Alexander, the eldest of them' },
  { power: 'judaea', king: 'Alexander Jannaeus', heir: 'Salome Alexandra', ill: 'has had a quartan fever for three years and drinks too much, and is besieging Ragaba with what strength he has left',
    court: 'knows he means to leave the kingdom to the queen, and has told her to make her peace with the Pharisees' },
  { power: 'judaea', king: 'Salome Alexandra', heir: 'Aristobulus II', ill: 'is seventy-three, and failing',
    court: 'looks to her elder son Hyrcanus, whom she made high priest; but her younger son Aristobulus has been riding from fortress to fortress gathering men',
    side: { name: 'Hyrcanus', who: 'her elder son and the high priest, whom she means for her heir', p: 0.35, fall: 0.4, end: 'keeps',
      then: 'Hyrcanus\' men go over to his brother at Jericho, and Hyrcanus gives Aristobulus the crown and keeps his life and his house',
      spared: 'Aristobulus means to have friends in Rome, and does not ask which brother your house wrote to first',
      marked: 'Aristobulus remembers whose gold went to his brother\'s friends',
      down: '{friend} has to run for his life with the friends who stood with Hyrcanus' } },
  { power: 'judaea', king: 'Herod', heir: 'Archelaus', ill: 'is dying by inches at Jericho: his body rots, he cannot sleep, and the hot springs of Callirrhoe have done him no good',
    court: 'knows his last will: Archelaus to be king, Antipas and Philip tetrarchs, and all of it to wait on Caesar\'s word. But Antipas says an earlier will made him king',
    // Augustus promised Archelaus the name of king if he deserved it (Josephus, Jewish Antiquities 17.317).
    side: { name: 'Antipas', who: 'who will argue before Caesar that the earlier will made him king', p: 0.3, fall: 0.4, end: 'keeps',
      then: 'Caesar hears both sons out and divides the kingdom: Archelaus gets half of it and the lesser name of ethnarch, and Antipas Galilee and Peraea as tetrarch',
      spared: 'Archelaus, who must earn the name of king from Caesar, wants Roman friends more than revenge',
      marked: 'Archelaus remembers whose gold paid his brother\'s advocates',
      down: 'Archelaus sends {friend} from the court' } },
  { power: 'nabataeans', king: 'Malichus I', heir: 'Obodas III', ill: 'is old and failing', court: 'looks to his son Obodas' },
  // Syllaeus in Rome; Aeneas, who took the name Aretas, took the throne without asking Augustus (Josephus, Jewish
  // Antiquities 16.282–299)
  { power: 'nabataeans', king: 'Obodas III', heir: 'Aretas IV', ill: 'is failing, and men whisper about his minister Syllaeus, who is in Rome courting Caesar',
    court: 'looks to Aeneas, of the royal house, who will take the name Aretas when he reigns, and does not mean to wait for Caesar\'s leave' },
  { power: 'nabataeans', king: 'Aretas IV', heir: 'Malichus II', ill: 'has reigned nearly fifty years, and is failing at last', court: 'looks to his son Malichus' },
  // the coins of Rabbel II's first years show his mother Shaqilath beside him
  { power: 'nabataeans', king: 'Malichus II', heir: 'Rabbel II', boy: true, ill: 'is failing', court: 'looks to his son Rabbel, a boy, and to the queen mother Shaqilath, who will rule for him' },
  // Masinissa at ninety sent for Scipio Aemilianus to settle the kingdom among his sons (Appian, Punic Wars 105–106;
  // Polybius 36.16); Micipsa's will and the cousins' war (Sallust, Jugurtha 7–16); Gauda, sickly and feeble-minded
  // (Jugurtha 65.1); King Hiempsal's Punic books (Jugurtha 17.7).
  { power: 'numidia', king: 'Masinissa', heir: 'Micipsa', ill: 'is ninety, and has sent to the Roman camp before Carthage for Scipio Aemilianus to come and settle the kingdom among his sons',
    court: 'looks to his eldest son Micipsa, and to Gulussa and Mastanabal after him' },
  // The list makes Adherbal the king at Cirta from his father's death until Jugurtha took it in 112 BC (data/powers.ts,
  // consultant review 37), and Jugurtha the rival who meant to have it all. Adherbal fled to Rome and begged the Senate
  // for his kingdom; Jugurtha sent envoys with gold to buy the nobles before he could move it (Sallust, Jugurtha 12–16).
  { power: 'numidia', king: 'Micipsa', heir: 'Adherbal', ill: 'is old and sick, and has made his will: the kingdom to his sons Adherbal and Hiempsal and to his nephew Jugurtha, whom he adopted, all three together',
    court: 'looks to his elder son Adherbal, who will hold Cirta, and watches Jugurtha, whom Scipio praised before the army at Numantia',
    side: { name: 'Jugurtha', who: 'the king\'s nephew and adopted son, whom the army loves, and who means to have the whole kingdom', p: 0.35, fall: 0.5, end: 'keeps',
      then: 'Jugurtha\'s men murder Hiempsal in his bed at Thirmida, and Adherbal is beaten in the field and flees to Rome to beg the Senate for his kingdom, while Jugurtha\'s envoys follow him with gold',
      spared: 'Adherbal, who needs every friend in the Senate he can find against his cousin\'s gold, will not quarrel with a Roman house over a gift',
      marked: 'Adherbal remembers whose gold went to his cousin',
      down: '{friend} has to flee Cirta with Jugurtha\'s friends' } },
  { power: 'numidia', king: 'Gauda', heir: 'Hiempsal', ill: 'was never strong in body or in mind, and is failing now', court: 'looks to his son Hiempsal, a bookish man who writes in Punic' },
  { power: 'numidia', king: 'Hiempsal', heir: 'Juba', ill: 'is old and failing', court: 'looks to his son Juba' },
  // Juba's death (Strabo 17.3.7); his coins with his son Ptolemy from about AD 21
  { power: 'mauri', king: 'Juba II', heir: 'Ptolemy', ill: 'is past seventy, and failing among his books at Caesarea',
    court: 'looks to his son Ptolemy, Cleopatra Selene\'s son, who has shared the throne with him these last years' },
  // Sinatruces, brought back at eighty, reigned seven years (Lucian, Octogenarians 15)
  { power: 'parthia', king: 'Sinatruces', heir: 'Phraates III', ill: 'is past eighty-five, and failing', court: 'looks to his son Phraates' },
  // Musa, the Italian slave-girl Augustus sent Phraates, and her son Phraataces, who did away with the old king
  // (Josephus, Jewish Antiquities 18.39–43); the four elder sons sent to Rome (Strabo 16.1.28; Res Gestae 32).
  { power: 'parthia', king: 'Phraates IV', heir: 'Phraataces', ill: 'is old and failing, and there are those at court who say Musa\'s cups do him no good',
    court: 'looks to her son Phraataces, since the king sent his four elder sons to Rome long ago',
    side: { name: 'Musa', she: true, who: 'the Italian slave-girl Caesar sent the king, queen now, who means to rule beside her son', p: 0.6, fall: 0.4, end: 'keeps',
      then: 'Musa rules beside her son, and her face goes on the coins with his',
      spared: 'Musa remembers who stood with her',
      marked: 'The great houses, who will not forgive a slave-girl her crown, learn that Roman gold paid her friends, and the court turns cold to your house',
      down: 'the great houses send {friend} from the court' } },
  // Orodes was killed for his cruelty, and the Parthians asked Rome for Vonones (Tacitus, Annals 2.1–3; Josephus, Jewish
  // Antiquities 18.44–46; Res Gestae 33). The throne stands empty a year between them in the data.
  { power: 'parthia', king: 'Orodes III', heir: 'Vonones I', ill: 'is hated for his cruelty, the great houses have stopped coming to his hunts, and no one at court thinks he will see another spring',
    court: 'talks of sending to Caesar for Vonones, the eldest of Phraates\' sons, who has lived in Rome since he was a boy',
    gift: ['Call on Vonones in Rome with a gift.', 'You call on Vonones with your gift, and he talks of Parthia as of a country he barely remembers: a Roman house to remember if he is sent for'] },
  // Gotarzes died of a sickness; Vonones, who ruled the Medes, then his son Vologaeses (Tacitus, Annals 12.14)
  { power: 'parthia', king: 'Gotarzes II', heir: 'Vologaeses I', ill: 'is sick, and his physicians no longer hide it', court: 'looks to Vonones, who rules the Medes for him, and to Vonones\' son Vologaeses' },
  { power: 'parthia', king: 'Vologaeses I', heir: 'Pacorus II', ill: 'has reigned twenty-seven years, and is failing', court: 'looks to his son Pacorus' },
  { power: 'parthia', king: 'Vologaeses IV', heir: 'Vologaeses V', ill: 'has reigned more than forty years, and is failing', court: 'looks to his son Vologaeses' },
  // Shapur's inscription at the Kaaba of Zoroaster names his son Hormizd-Ardashir Great King of Armenia; Shapur II was
  // crowned before he was born (Agathias 4.25), and his brother Hormizd was put in chains and escaped to Constantine
  // (Zosimus 2.27); Shapur II reigned seventy years (Agathias 4.25–26).
  { power: 'persia', king: 'Shapur I', heir: 'Hormizd I', ill: 'is old and failing, and has not ridden out since the spring', court: 'looks to his son Hormizd, whom he made Great King of Armenia' },
  { power: 'persia', king: 'Narseh', heir: 'Hormizd II', ill: 'is old and failing', court: 'looks to his son Hormizd' },
  { power: 'persia', king: 'Hormizd II', heir: 'Shapur II', boy: true, ill: 'is failing',
    court: 'will not have his grown sons: the great lords mean to crown the child the queen carries, and the king\'s son Hormizd will not take it quietly',
    gift: ['Send a gift for the queen and the child she carries.', '{friend} sees your gift into the queen\'s own rooms, and her steward writes to thank your house: a Roman name to remember when the child reigns'],
    // the peace Narseh made with Rome in 299 (Petrus Patricius, fragment 14) held until Shapur II was grown
    side: { name: 'Hormizd', who: 'the king\'s son, who means to fight for his father\'s throne', p: 0.25, fall: 0.5, end: 'falls',
      then: 'The lords crown the child the queen carries, and throw Hormizd into a fortress in chains',
      spared: 'The men who rule for the child, at peace with Rome since Narseh\'s treaty, want no quarrel with a Roman house, and ask no questions about your gold',
      marked: 'The lords who rule for the child remember whose gold went to Hormizd\'s friends',
      down: 'the lords send {friend} from the court with Hormizd\'s friends' } },
  { power: 'persia', king: 'Shapur II', heir: 'Ardashir II', ill: 'has reigned seventy years, since before he was born, and is failing at last', court: 'looks to Ardashir, of the king\'s house' },
  // Asander starved himself at ninety-three when his soldiers went over to Scribonius (Lucian, Octogenarians 17; Dio
  // 54.24.4)
  { power: 'bosporus', king: 'Asander', heir: 'Dynamis', ill: 'is ninety-three and failing, and they say he will not eat since his soldiers went over to the adventurer Scribonius',
    court: 'looks to his queen, Dynamis, Mithridates\' granddaughter, and Scribonius means to marry her' },
  { power: 'bosporus', king: 'Cotys I', heir: 'Rhescuporis I', ill: 'is old and failing', court: 'looks to his son Rhescuporis' },
  { power: 'bosporus', king: 'Sauromates I', heir: 'Cotys II', ill: 'is old and failing', court: 'looks to his son Cotys' },
  // Augustus divided Thrace between Rhoemetalces' brother Rhescuporis and his son Cotys (Tacitus, Annals 2.64)
  { power: 'thracians', king: 'Rhoemetalces', heir: 'Rhescuporis', ill: 'is old and failing',
    court: 'is split between his brother Rhescuporis and his son Cotys, and both will ask Caesar to settle it' },
];

/** The entry's key in the state: "king>heir". */
export const deathbedKey = (e: Deathbed): string => `${e.king}>${e.heir}`;
const findBed = (power: string, key: string): Deathbed | undefined => DEATHBEDS.find((e) => e.power === power && deathbedKey(e) === key);

/** The last year the dying ruler's dated reign counts (L) and the first year his heir is named (T, one or two years
 *  later: the Parthian throne stands empty a year before Vonones). Undefined if the list does not give that
 *  succession. Pure; read once. */
const PLANS = new Map<Deathbed, { L: number; T: number } | null>();
export function planOf(e: Deathbed): { L: number; T: number } | undefined {
  if (!PLANS.has(e)) {
    let plan: { L: number; T: number } | null = null;
    const def = POWER_DEFS[e.power];
    if (def?.rulers.length) {
      const lo = Math.min(...def.rulers.map((r) => r.from)), hi = Math.max(...def.rulers.map((r) => r.to));
      for (let y = lo; y < hi && !plan; y++) {
        if (rulerIn(def, y)?.name !== e.king || rulerIn(def, y + 1)?.name === e.king) continue;
        for (let t = y + 1; t <= y + 3; t++) {
          const n = rulerIn(def, t)?.name;
          if (n === e.heir) { plan = { L: y, T: t }; break; }
          if (n) break;
        }
      }
    }
    PLANS.set(e, plan);
  }
  return PLANS.get(e) ?? undefined;
}

/** A number read from a word (FNV-1a), so the month of a letter rolls no dice. */
const hash = (t: string): number => {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
/** The absolute month (year × 12 + month) the letter of this succession is written: three to nine months before the
 *  January after the ruler's last year, read from the court and the year. Pure. */
export function letterMonth(e: Deathbed): number | undefined {
  const p = planOf(e);
  if (!p) return undefined;
  const jan = (p.L + 1) * 12;
  return jan - AHEAD[0] + (hash(`${e.power}|${p.L}`) % (AHEAD[0] - AHEAD[1] + 1));
}

// —— who writes ——
const queenOf = (power: string, name: string): boolean => !!POWER_DEFS[power]?.rulers.some((r) => r.name === name && r.queen);
/** The house's guest-friend at the court, if he lives, is at home and is not the old or the new ruler himself (a client
 *  king who is the house's friend cannot speak at his own heir's court). His name as the court knows him. Pure. */
export function livingFriend(s: GameState, power: string, old?: string, heir?: string): string | undefined {
  const name = s.foreign?.[power]?.friend;
  if (!name || /^(King|Queen) /.test(name)) return undefined;
  const x = exterus(s, power, name);
  if (x && (x.at === 'dead' || x.at === 'gone' || x.role === 'king')) return undefined;
  const n = plainName(name);
  if ((old && plainName(old) === n) || (heir && plainName(heir) === n)) return undefined;
  return name;
}
/** "Pheroras" from "Pheroras, Herod's brother": how the scene names him. */
const shortName = (name: string): string => name.split(',')[0].trim();

/** Wire into turn.ts after the old age of the friends abroad: one letter a month at most, in its window. */
export function regisMorsMonthly(s: GameState): void {
  if (s.gameOver) return;
  const pc = player(s);
  if (!pc?.alive || age(s, pc) < 16) return;
  const at = s.year * 12 + s.month;
  for (const e of DEATHBEDS) {
    const p = planOf(e);
    if (!p || s.year !== p.L) continue;
    const from = letterMonth(e) ?? 0, last = (p.L + 1) * 12 - AHEAD[1];
    if (at < from || at > last || s.flags[`rmDone_${e.power}`] === p.T) continue;
    if (s.pending.length && at < Math.min(last, from + REGIS.wait)) continue;
    const friend = writes(s, e);
    if (!friend) continue;
    s.flags[`rmDone_${e.power}`] = p.T;
    const x = exterus(s, e.power, friend);
    const c: Ctx = { pid: e.power, k: deathbedKey(e), king: e.king, heir: e.heir, friend, T: p.T, gift: giftFor(s), old: x && x.by !== s.playerId ? 1 : 0 };
    // R492: the courtier your house backed writes from the king's own town, and speaks for it at the new court
    const aul = courtierWrites(s, e);
    if (aul && aul.name === friend) { c.aul = 1; c.at = aul.at; s.sflags[`rmBy_${e.power}`] = friend; }
    c.o = rollOpening(s, 'regis_mors', OPEN, c);
    s.pending.push({ eventId: 'regis_mors', ctx: c });
    return;
  }
}

/** The friend who would write of this succession now, if the letter can come: the court stands, at peace with Rome and
 *  known to it, the old ruler reigns and his heir has not been told, and the house's guest-friend there lives. Pure. */
function writes(s: GameState, e: Deathbed): string | undefined {
  const def = POWER_DEFS[e.power];
  if (!def || !powersNow(s).some((d) => d.id === e.power)) return undefined;
  if (atWarWithRome(s, e.power) || footingIn(def, s.year) === 'war' || !metRome(s, e.power)) return undefined;
  const f = s.foreign?.[e.power];
  if (!f || rulerNow(s, e.power) !== e.king || (f.rulerSeen !== undefined && f.rulerSeen !== e.king)) return undefined;
  return courtierWrites(s, e)?.name ?? livingFriend(s, e.power, e.king, e.heir);
}
/** R492: the courtier your house backed at the dying king's court, if he can write of this succession (aulaState). */
function courtierWrites(s: GameState, e: Deathbed): { name: string; at: string } | undefined {
  const p = planOf(e);
  return p ? backedWriter(s, e.power, e.king, e.heir, p.T) : undefined;
}

// —— the scene ——
interface Pro { he: string; him: string; his: string }
const MAN: Pro = { he: 'he', him: 'him', his: 'his' };
const WOMAN: Pro = { he: 'she', him: 'her', his: 'her' };
const bedOf = (c: Ctx): Deathbed | undefined => findBed(String(c.pid), String(c.k));
const pidOf = (c: Ctx) => String(c.pid);
const kingOf = (c: Ctx) => String(c.king);
const heirOf = (c: Ctx) => String(c.heir);
const friendOf = (c: Ctx) => String(c.friend);
const friendShort = (c: Ctx) => shortName(friendOf(c));
const giftOf = (c: Ctx) => Number(c.gift) || REGIS.giftMin;
const heirPro = (c: Ctx): Pro => (queenOf(pidOf(c), heirOf(c)) ? WOMAN : MAN);
const friendRec = (s: GameState, c: Ctx): Exterus | undefined => exterus(s, pidOf(c), friendOf(c));
const friendPro = (s: GameState, c: Ctx): Pro => { const x = friendRec(s, c); return x && isWoman(x) ? WOMAN : MAN; };
const townOf = (s: GameState, c: Ctx) => (c.at ? String(c.at) : hostTown(pidOf(c), friendShort(c), s.year));
/** R492: the friend who writes is the courtier your house backed, not its guest-friend. */
const byCourtier = (c: Ctx): boolean => !!Number(c.aul);
const youNow = (s: GameState, c: Ctx) => foreignView(s, pidOf(c))?.you ?? 0;
/** The ruler's title as the list gives it ("king", "queen", "King of Kings", "high priest"). */
function titleOf(power: string, name: string): string {
  const def = POWER_DEFS[power];
  const r = def?.rulers.filter((x) => x.name === name).pop(); // a regent who became king is on the list twice: he died a king
  const t = r?.title ?? def?.title ?? 'king';
  return r?.queen ? t.replace(/king/g, 'queen').replace(/King/g, 'Queen') : t;
}
/** "King", "King of Kings", "High Priest": the title as a scene's title writes it. */
const titleCase = (t: string): string => t.split(' ').map((w) => (w === 'of' ? w : cap(w))).join(' ');
/** The ruler as the subject of the letter: "King Attalus I", "Sinatruces, the King of Kings,", "the high priest John Hyrcanus". */
function styled(power: string, name: string): string {
  const t = titleOf(power, name);
  if (/^(king|queen)$/i.test(t)) return `${cap(t)} ${name}`;
  if (/^[A-Z]/.test(t)) return `${name}, the ${t},`;
  return `the ${t} ${name}`;
}
/** The heir as the options name him: the boy, or the plain name. */
const heirName = (c: Ctx): string => (bedOf(c)?.boy ? `the boy ${heirOf(c)}` : heirOf(c));
/** What the friend is to the side: the man himself ('self'), one of the men who mean to rule with him ('with', an alt
 *  of the side), or neither (''). */
const friendPart = (friend: string, side: Side): 'self' | 'with' | '' => {
  const n = shortName(friend);
  return n === side.name ? 'self' : side.alt?.some(([a]) => a === n) ? 'with' : '';
};
/** The words the friend asks your house to stand with the side: of himself, when he is the man or one of his. */
function sideAsk(s: GameState, c: Ctx, side: Side): string {
  const own = side.alt?.find(([a]) => a === friendShort(c));
  if (own) return `${friendShort(c)} asks whether your house will stand with ${friendPro(s, c).him}: ${own[1]}.`;
  if (byCourtier(c)) return `${friendShort(c)} writes that some at court look to ${side.name}, ${side.who}.`;
  return `${friendShort(c)} asks whether your house will stand with ${side.name}, ${side.who}.`;
}
/** What the stand puts at stake for the friend, as the hint's last words say it: the man himself goes the way history
 *  took him whatever your house does; a man who means to rule with him loses his place when the court holds the gold
 *  against your house; any other friend at the side's odds. */
function friendStake(s: GameState, c: Ctx, side: Side): string {
  const part = friendPart(friendOf(c), side), his = friendPro(s, c).his;
  if (part === 'self') return side.end === 'keeps' ? `; ${friendShort(c)} keeps ${his} place at court either way` : `. Either way ${friendShort(c)} has staked ${his} ${side.end === 'dies' ? 'life' : 'place at court'} on it, and your house would lose its friend at that court`;
  // R492: a courtier's fate is history's (data/aulici.ts), not the stake's
  if (byCourtier(c)) return `; ${friendShort(c)} keeps ${his} place at court either way`;
  return `, and ${part === 'with' ? `${friendShort(c)} loses` : `${pct(side.fall)} that ${friendShort(c)} loses`} ${his} place at court: your house would have no friend there`;
}
/** What the court's regard would be after the new reign with no more done: a quarter off with the friend at court. */
const quarterOf = (y: number): number => (y > 20 ? Math.round(y * REGIS.friendKeeps) : y);
const halfOf = (y: number): number => (y > 20 ? Math.round(y * REGIS.fallsTo) : y);
/** "falls by a quarter (60 → 45)", or that it is too slight to fall. */
const fallWords = (y: number): string => (y > 20 ? `falls by a quarter (${num(y)} → ${num(quarterOf(y))}), not by half (→ ${num(halfOf(y))})` : `(${num(y)}) is too slight to fall`);

const OPEN: Opening[] = [
  { text: (s, c) => `A letter from ${friendShort(c)} ${atSeat(townOf(s, c))}, sealed twice and carried by ${friendPro(s, c).his} own man, not by the traders` },
  { text: (s, c) => `${friendShort(c)} writes from ${townOf(s, c)} in ${friendPro(s, c).his} own hand, and asks you to burn the letter once it is read` },
  { ok: (_s, c) => !!Number(c.old), text: (s, c) => `A letter comes from ${friendShort(c)} of ${townOf(s, c)}, who was a friend of your house before your time, and it is not meant for the Senate's ears` },
];

/** Carry the news to Caesar (a Caesar reigns who is not you), to the Senate, or (you are Caesar) nowhere. */
const route = (s: GameState): 'caesar' | 'senate' | 'self' => (reigningPrinceps(s) ? 'caesar' : imperialNames(s) && s.princepsId === s.playerId ? 'self' : 'senate');
/** The scene still stands: you live, his court stands at peace with Rome, the old ruler still reigns (the new reign has
 *  not been told) and the friend who wrote is still the house's friend there. */
function live(s: GameState, c: Ctx): boolean {
  const pid = pidOf(c);
  const f = s.foreign?.[pid];
  if (!player(s)?.alive || !f || !powersNow(s).some((d) => d.id === pid) || atWarWithRome(s, pid)) return false;
  if (rulerNow(s, pid) !== kingOf(c) || f.rulerSeen === heirOf(c)) return false;
  return byCourtier(c) ? backedWriter(s, pid, kingOf(c), heirOf(c), Number(c.T))?.name === friendOf(c) : livingFriend(s, pid, kingOf(c), heirOf(c)) === friendOf(c);
}

const EV: Record<string, EventDef> = {
  regis_mors: {
    id: 'regis_mors', image: '✉',
    title: (_s, c) => `The ${titleCase(titleOf(pidOf(c), kingOf(c)))} Is Failing`,
    valid: (s, c) => live(s, c) && !!bedOf(c),
    text: (s, c) => {
      const e = bedOf(c);
      if (!e) return '';
      const side = e.side ? ` ${sideAsk(s, c, e.side)}` : '';
      return `${openingText(OPEN, s, c)}: ${styled(pidOf(c), kingOf(c))} ${e.ill}. The court ${e.court}.${side} No one in Rome has the news yet. Their regard for your house stands at ${num(youNow(s, c))}.`;
    },
    options: [
      { label: 'Send a gift to the heir by your friend\'s hand.',
        labelFn: (_s, c) => bedOf(c)?.gift?.[0] ?? `Send a gift to ${heirName(c)} by ${poss(friendShort(c))} hand.`,
        hint: (s, c) => {
          const y = youNow(s, c), p = heirPro(c);
          return `Costs ${den(giftOf(c))}. When ${heirOf(c)} reigns, their regard for you holds at ${num(y)}${y > 20 ? ` instead of falling by a quarter (to ${num(quarterOf(y))})` : ''}, and ${p.he} will know your house's name`;
        },
        blocked: (s, c) => (s.player.money < giftOf(c) ? `You need ${den(giftOf(c))} for a gift fit for a king's heir.` : null),
        effect: (s, c) => {
          const e = bedOf(c), p = heirPro(c);
          const g = fx.money(s, -giftOf(c));
          s.sflags[`rmWon_${pidOf(c)}`] = heirOf(c);
          knowExterus(s, pidOf(c), heirOf(c), 'met', { note: e?.boy ? `was given a gift by your house before ${p.he} came to ${p.his} throne, and the men who kept ${p.him} wrote from home to thank it` : `took a gift from your house before ${p.he} came to ${p.his} throne, and wrote from home to thank it`, ...(p === WOMAN ? { she: true } : {}) });
          const done = e?.gift?.[1].replace(/\{friend\}/g, friendShort(c)).replace(/\{heir\}/g, heirOf(c))
            ?? (e?.boy ? `${friendShort(c)} puts your gift into the hands of the people who keep the boy ${heirOf(c)}, and they write to thank your house in his name: a Roman name to remember when he reigns`
              : `${friendShort(c)} puts your gift into ${poss(heirOf(c))} own hands, and ${heirOf(c)} writes to thank your house: a Roman name to remember when ${p.he} reigns`);
          return fx.join(done, g);
        } },
      { label: 'Stand with the man your friend names.',
        labelFn: (_s, c) => { const side = bedOf(c)?.side; return side ? `Stand with ${side.name}: send gold for ${side.she ? 'her' : 'his'} friends at court.` : 'Stand with the man your friend names.'; },
        hidden: (_s, c) => !bedOf(c)?.side,
        blocked: (s, c) => (!bedOf(c)?.side ? 'No one at that court asks it.' : s.player.money < giftOf(c) ? `You need ${den(giftOf(c))} for his friends at court.` : null),
        // R484: the gold cannot change who rules (the line at the new reign tells it as history has it); it changes how
        // the new court remembers your house, and whether your friend keeps his place there
        hint: (s, c) => {
          const side = bedOf(c)?.side;
          if (!side) return `Costs ${den(giftOf(c))}`;
          const y = youNow(s, c);
          return `Costs ${den(giftOf(c))}. Your gold will not decide who rules; it decides how the new court remembers your house. ${pct(side.p)}: it forgives your house, and when ${heirOf(c)} reigns their regard for you rises ${sg(REGIS.backWin)} (${num(y)} → ${num(clamp(y + REGIS.backWin, -100, 100))}). Otherwise it holds the gold against you: their regard ${y > 20 ? `halves (to ${num(halfOf(y))})` : `stays at ${num(y)}`}${friendStake(s, c, side)}`;
        },
        effect: (s, c) => {
          const side = bedOf(c)?.side;
          if (!side) return 'No one at that court asks it.';
          s.sflags[`rmSide_${pidOf(c)}`] = String(c.k);
          knowExterus(s, pidOf(c), side.name, 'met', { note: `your house spoke for ${side.she ? 'her' : 'him'} when ${kingOf(c)} was dying`, ...(side.she ? { she: true } : {}) });
          return fx.join(`You send the gold by ${poss(friendShort(c))} own man, with a letter that says your house stands with ${side.name}. What comes of it, you will know when ${kingOf(c)} is dead`, fx.money(s, -giftOf(c)));
        } },
      { label: 'Carry the news to the Senate before anyone else has it.',
        labelFn: (s) => (route(s) === 'caesar' ? 'Send the news to Caesar before anyone else has it.' : 'Carry the news to the Senate before anyone else has it.'),
        hidden: (s) => route(s) === 'self',
        blocked: (s) => (route(s) === 'self' ? 'You are Caesar: the letter is in the right hands already.' : route(s) === 'senate' && !player(s).senator ? 'Only a senator can lay it before the House.' : null),
        hint: (s, c) => {
          const x = friendRec(s, c);
          const r = x ? regardOf(s, x) : 30;
          const gain = route(s) === 'caesar' ? `Caesar's opinion ${sg(REGIS.caesarOp)}: he hears it from you before his own agents write` : `Dignitas ${sg(REGIS.senateDig)}: the House hears it from you before any envoy or dispatch`;
          return `${gain}. ${poss(friendShort(c))} own regard for your house ${sg(REGIS.betray)} (${num(r)} → ${num(clamp(r + REGIS.betray, -100, 100))}): ${friendPro(s, c).he} wrote in confidence. When ${kingOf(c)} dies, their regard for you still ${fallWords(youNow(s, c))}`;
        },
        effect: (s, c) => {
          const r = route(s);
          const x = knowExterus(s, pidOf(c), friendOf(c), 'friend', { note: `wrote to you in confidence that ${kingOf(c)} was failing; your house carried it to ${r === 'caesar' ? 'Caesar' : 'the Senate'}` });
          const d = moveRegard(s, x, REGIS.betray);
          const own = `${poss(friendShort(c))} own regard for your house ${sg(d)} (now ${num(x.regard ?? 0)})`;
          if (r === 'caesar') {
            const pr = reigningPrinceps(s);
            if (pr) addOpinion(pr, REGIS.caesarOp, 'brought him a foreign court\'s news before his own agents');
            return fx.join(`Your letter is on Caesar's desk before his own agents have written, and Caesar remembers who told him first`, pr ? `Caesar's opinion ${sg(REGIS.caesarOp)}` : '', own);
          }
          return fx.join(`You lay the letter before the House before any envoy or governor's dispatch can bring the news, and the fathers remember who told them first`, fx.dignitas(s, REGIS.senateDig), own);
        } },
      { label: 'Keep the letter to yourself, and wait.',
        hint: (s, c) => `Free. When ${kingOf(c)} dies, ${friendShort(c)} speaks for your house at the new court: their regard for you ${fallWords(youNow(s, c))}`,
        // only the letter in the friend's own hand asks to be burned (OPEN[1]); the others are locked away (R480)
        effect: (s, c) => `${openingIndex(OPEN, s, c) === 1 ? `You burn the letter, as ${friendShort(c)} would wish,` : 'You lock the letter away'} and say nothing to anyone. When ${kingOf(c)} dies, ${friendShort(c)} will speak for your house at the new court` },
    ],
  },
};
Object.assign(EVENTS, EV);

// —— the new reign (engine/foreign.ts successions) ——
/** What a new reign does to the court's regard for your house, and the words that say why: `line` to end the line that
 *  tells the new reign, `told` to end a line another system has told this month (a client king's end, a friend's
 *  letter). In order: a side the house stood with (the dice thrown here), a king who owes the house for his exile, an
 *  heir the house sent a gift; a king the house knows himself keeps his own friendship (undefined: nothing moves, as
 *  before); with a living guest-friend at court the regard (above 20) loses a quarter, else half. Undefined when nothing
 *  moves and there is nothing to say. Clears the house's stakes in the succession, whoever reigns. */
export function accessionRegard(s: GameState, def: PowerDef, now: string, old: string | undefined, before: number, known: boolean):
  { you: number; line: string; told: string } | undefined {
  const pid = def.id;
  const f = foreignOf(s, pid);
  const his = queenOf(pid, now) ? 'her' : 'his';
  const him = his === 'her' ? 'her' : 'him';
  const sideKey = s.sflags[`rmSide_${pid}`], won = s.sflags[`rmWon_${pid}`], owed = s.sflags[`rmOwed_${pid}`];
  delete s.sflags[`rmSide_${pid}`];
  delete s.sflags[`rmWon_${pid}`];
  // R492: the courtier your house backed, who wrote of the old king's illness (if he lives)
  const by = s.sflags[`rmBy_${pid}`];
  delete s.sflags[`rmBy_${pid}`];
  const byRec = by ? exterus(s, pid, by) : undefined;
  const courtier = byRec && byRec.at !== 'dead' && byRec.at !== 'gone' ? by : undefined;
  const was = old ?? 'the old king';
  // a side the house stood with in the dying king's scene
  const bed = sideKey ? findBed(pid, sideKey) : undefined;
  if (bed?.side && plainName(bed.heir) === plainName(now)) {
    // R484: what became of the side is history's and is told either way; the dice decide whether the new court forgives
    // your house its gold (its regard rises) or holds it against you (its regard halves, and your friend may lose his
    // place). The friend who is the side's man himself goes the way history took him, whatever your house did.
    const side = bed.side;
    const friend = courtier ?? (f.friend && !/^(King|Queen) /.test(f.friend) ? f.friend : undefined);
    const part = friend ? friendPart(friend, side) : '';
    const good = chance(s, side.p);
    // a courtier who is not the side's man keeps his place as history has it (data/aulici.ts tells his end)
    const lost = !!friend && (part === 'self' ? side.end !== 'keeps' : !courtier && !good && (part === 'with' || chance(s, side.fall)));
    let fate = '';
    if (lost && friend) {
      const still = !!f.friend && f.friend !== friend; // a guest-friend of the house's beside the courtier who wrote
      if (!still) delete f.friend;
      const n = shortName(friend);
      if (part === 'self') {
        knowExterus(s, pid, friend, still ? 'met' : 'friend', { at: side.end === 'dies' ? 'dead' : 'gone', note: side.end === 'dies' ? `was killed in the troubles after ${was} died` : `lost ${exterus(s, pid, friend)?.she ? 'her' : 'his'} place at court when ${now} came to the throne` });
        fate = still ? `${n}, whom your house backed at that court, is ${side.end === 'dies' ? 'dead' : 'driven from it'}` : side.end === 'dies' ? `${n} was your house's friend at that court, and it has none now` : `${n} is driven from the court: your house has no friend there now`;
      } else {
        knowExterus(s, pid, friend, 'friend', { at: 'gone', note: `lost his place at court when ${was} died, for the gold your house sent ${side.name}'s friends` });
        fate = `${side.down.replace(/\{friend\}/g, n)}: your house has no friend at that court now`;
      }
    }
    // the side's own record, where your house knows him, follows history too
    const man = side.name !== plainName(friend ?? '') ? exterus(s, pid, side.name) : undefined;
    if (man && side.end !== 'keeps') knowExterus(s, pid, side.name, man.role, { at: side.end === 'dies' ? 'dead' : 'gone', note: side.end === 'dies' ? `was killed in the troubles after ${was} died` : `lost his place at court when ${now} came to the throne` });
    const you = good ? clamp(before + REGIS.backWin, -100, 100) : halfOf(before);
    const moved = good ? `their regard for you rises from ${num(before)} to ${num(you)}` : you !== before ? `their regard for you falls from ${num(before)} to ${num(you)}` : `their regard for you stays at ${num(before)}`;
    const t = `${cap(side.then)}. ${cap(good ? side.spared : side.marked)}: ${moved}${fate ? `. ${cap(fate)}` : ''}.`;
    return { you, line: t, told: t };
  }
  // a king your house helped in his exile (oweHouse)
  if (owed) {
    const [name, what] = owed.split('|');
    if (plainName(name) === plainName(now)) {
      delete s.sflags[`rmOwed_${pid}`];
      return { you: before, line: `${now} remembers ${what}: their regard for you holds at ${num(before)}.`, told: `${now} remembers ${what}: ${his} court's regard for you holds at ${num(before)}.` };
    }
  }
  // the heir your house sent a gift before the old king died (a child's keepers remember it for him)
  if (won && plainName(won) === plainName(now)) {
    const child = DEATHBEDS.some((e) => e.power === pid && !!e.boy && plainName(e.heir) === plainName(now));
    const who = child ? `The men who rule for the boy ${now} remember the gift your house sent before ${was} died` : `${now} remembers the gift your house sent ${him} before ${was} died`;
    return { you: before, line: `${who}: their regard for you holds at ${num(before)}.`,
      told: `${who}: ${child ? 'the' : his} court's regard for you holds at ${num(before)}.` };
  }
  // a king the house knows himself (the prince it raised, its guest-friend) owes it his own friendship: nothing moves
  // a Greek city's or league's general of the year leads the same council and assembly the last one did: the regard of a
  // people that changes its magistrate every year does not go with him (R471)
  if (civicPower(def)) return undefined;
  if (known || before <= 20) return undefined;
  const friend = livingFriend(s, pid, old, now) ?? (courtier && plainName(courtier) !== plainName(now) ? courtier : undefined);
  if (friend) {
    const you = quarterOf(before);
    return { you, line: `${shortName(friend)} speaks for your house at the new court: their regard for you falls only by a quarter, from ${num(before)} to ${num(you)}.`,
      told: `${shortName(friend)} speaks for your house at the new court: ${his} court's regard for you falls only from ${num(before)} to ${num(you)}.` };
  }
  const you = halfOf(before);
  return { you, line: `${now} owes you nothing for the friendship of the last reign: their regard for you falls from ${num(before)} to ${num(you)}.`,
    told: `${cap(his)} court's regard for you falls from ${num(before)} to ${num(you)}.` };
}

/** A king your house helped while he was out of his kingdom (a loan in Rome, a speech or a vote in the Senate): his
 *  record, and what he owes, which his court remembers when he reigns (accessionRegard). `what` names it after "remembers"
 *  ("the loan your house made him in Rome"); `note` is the line in his record. */
export function oweHouse(s: GameState, power: string, king: string, what: string, note: string): void {
  knowExterus(s, power, king, 'king', { note });
  s.sflags[`rmOwed_${power}`] = `${king}|${what}`;
}

/** The heir the court looks to while its ruler fails (for the friend's news of the court, engine/tieLetter.ts): within
 *  three years of a succession in DEATHBEDS whose ruler reigns now. Pure. */
export function failingHeir(s: GameState, power: string): string | undefined {
  const now = rulerNow(s, power);
  const e = DEATHBEDS.find((d) => d.power === power && d.king === now && !!planOf(d) && s.year <= planOf(d)!.L && s.year >= planOf(d)!.L - 3);
  // Shapur II was crowned in his mother's womb: no man writes of the boy before he is born
  if (e?.boy && e.king === 'Hormizd II') return undefined;
  return e ? (e.boy ? `the boy ${e.heir}` : e.heir) : undefined;
}
