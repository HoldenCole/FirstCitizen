// The world comes to Rome. Kings and envoys from beyond the frontier were a sight of the city, and a man in Rome that
// year saw them for himself: Prusias II of Bithynia in a freedman's cap at the Senate's door (167 BC), the captive
// Caratacus before Claudius (AD 51), two Frisian chiefs taking their seats among the senators in Pompey's theatre
// (AD 58), Tiridates crowned in the Forum (AD 66), and Indian envoys at Trajan's games (AD 107). Each comes once, in its
// year, to a player in Rome while the history still holds (its Caesar reigns, its people stand); a man away from Rome
// hears of it in a line instead. Every choice moves that people's regard for you (foreignState.ts), and some Caesar's.
// Round 407 gave every start date at least two such days inside a first life (16 to 60): Eumenes II before the Senate
// after Magnesia (189 BC: Livy 37.52–56; Polybius 21.18–24) and Philip's son Demetrius forgiven for his own sake (183:
// Polybius 23.1–3; Livy 39.47) for the 218 BC start; the envoys of Mithridates and Nicomedes paying both sides of a law
// on Phrygia (123: Gellius 11.10; Appian, Mithridatic Wars 57) and Mithridates' envoys insulted by Saturninus (101:
// Diodorus 36.15) for 140 BC; the Syrian princes who waited two years for Egypt and lost their lampstand to Verres (73:
// Cicero, Verrines 2.4.61–68) and Ptolemy the Piper buying his way home (57: Dio 39.12–16; Cicero, Pro Rabirio Postumo)
// for 91 BC; Cleopatra in Caesar's gardens (46: Suetonius, Julius 52; Dio 43.27.3; Cicero, Ad Atticum 15.15.2) and
// Herod made king by the Senate (40: Josephus, Antiquities 14.370–389) for 63 BC; Diegis crowned by Domitian (AD 89:
// Dio 67.7.2–4; Martial 5.3) and Decebalus' envoys before the Senate (102: Dio 68.10.1) for AD 68; Parthamasiris at
// Elegeia (114: Dio 68.19–20), seen in the camp by a man serving in the east or read in Caesar's letter to the House,
// for AD 98; Pipa, the Marcomannic king's daughter at Gallienus' side (262: Aurelius Victor 33.6; Epitome de Caesaribus
// 33.1) and Zenobia in Aurelian's triumph (274: Historia Augusta, Aurelian 33–34) for AD 250; and Hormizd, the Persian
// prince who fled to Constantine (326: Zosimus 2.27), with the envoys of India and Ethiopia at Constantine's thirtieth
// year (336: Eusebius, Life of Constantine 4.7, 4.50) for the starts of AD 303 and 312.
// Round 417 put the days that tell a great war's beat on the war's clock (`after`, engine/histwars.ts beatDue): where the
// war burns they wait for its chapter, so Decebalus' envoys come after the first war's last battle (Dio 68.9–10), the
// Indians at the games of the Dacian triumph after Sarmizegetusa (Dio 68.14–15), and Parthamasiris after Trajan's march
// into Armenia (Dio 68.19–20); a war that ends without that beat takes the day with it.
import type { ForeignPower, GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { FOREIGN_NEWS } from '../data/foreignNews';
import type { WarBeat } from '../data/histwars';
import { foreignOf, rulerNow } from './foreignState';
import { newsMonth } from './foreign';
import { beatDue } from './histwars';
import { reigningPrinceps } from './court';
import { addOpinion, log, player, sgn } from './util';
import { knowExterus } from './exteri';
import { RR } from './regesRedeuntes';
import { chance, clamp } from './rng';
import * as fx from './effects';

interface Visit {
  id: string;
  year: number;
  /** the month it comes: its own, or the month after the world's news of it (data/foreignNews.ts) */
  month: number | string;
  power: string;
  /** the Caesar (his `hist` key) whose day it was: no visit when another holds the throne */
  caesar?: string;
  /** the line a man away from Rome hears ('' when the world's news already tells it) */
  away: string;
  /** who sees it: anyone in Rome (unset), a senator in Rome, or 'east' (a man serving in Syria or Cilicia sees it in
   *  the camp, a senator in Rome hears it read in the House) */
  who?: 'senator' | 'east';
  /** a famous man (his `hist` key) the day needs: no visit once he is known to be dead */
  needs?: string;
  /** the great war's beat the day follows (data/histwars.ts): while that war burns and the beat has not come, the day
   *  waits, and comes in the month the beat is fought; a war that ends without it means no day at all */
  after?: WarBeat;
}
export const VISITS: Visit[] = [
  // Livy 45.44; Polybius 30.18
  { id: 'vis_prusias', year: -167, month: 4, power: 'bithynia', away: 'King Prusias of Bithynia has come to Rome in the cap of a freedman, kissed the threshold of the Senate house and called the senators his saviour gods.' },
  // Tacitus, Annals 12.36–37
  { id: 'vis_caratacus', year: 51, month: 'caratacus', power: 'britons', caesar: 'claudius_e', away: 'Caratacus has been led in chains before Claudius on the parade ground of the Praetorian camp, spoken for his life, and been pardoned with his wife and brothers.' },
  // Tacitus, Annals 13.54
  { id: 'vis_frisii', year: 58, month: 5, power: 'germans', caesar: 'nero_f', away: 'Two chiefs of the Frisii, Verritus and Malorix, shown the sights of Rome, walked down into the orchestra of Pompey\'s theatre and sat among the senators. Nero made them citizens.' },
  // Suetonius, Nero 13; Dio 63.4–6
  { id: 'vis_tiridates', year: 66, month: 'tiridates_rome', power: 'armenia', caesar: 'nero_f', away: '' },
  // Dio 68.15.1
  { id: 'vis_indians', year: 107, month: 6, power: 'india', caesar: 'trajan_f', after: { war: 'dacia', chapter: 'sarmizegetusa' }, away:'Envoys from India have watched Trajan\'s games for the Dacian triumph from the senators\' seats.' },
  // Livy 37.52–56; Polybius 21.18–24
  { id: 'vis_eumenes', year: -189, month: 2, power: 'pergamon', away: 'King Eumenes of Pergamon has come to Rome himself after Magnesia. He asked for nothing and let the fathers choose, and the Senate has given him most of what Antiochus held this side of the Taurus.' },
  // Polybius 23.1–3; Livy 39.47, 40.5–24
  { id: 'vis_demetrius', year: -183, month: 1, power: 'macedon', away: 'Demetrius, King Philip\'s younger son, has answered the Greeks\' complaints before the Senate, and the fathers have told him they forgive his father for his sake.' },
  // Gellius 11.10; Appian, Mithridatic Wars 12, 57
  { id: 'vis_phrygia', year: -123, month: 4, power: 'pontus', away: 'Envoys of Mithridates of Pontus and of Nicomedes of Bithynia are both in Rome over a law on Phrygia, and both are paying.' },
  // Diodorus 36.15
  { id: 'vis_saturninus', year: -101, month: 3, power: 'pontus', needs: 'saturninus', away: 'Envoys of King Mithridates came to Rome with money for the Senate, and Saturninus insulted them in the Forum. The fathers urged them to prosecute him; the people acquitted him.' },
  // Cicero, Verrines 2.4.61–68
  { id: 'vis_syrians', year: -73, month: 4, power: 'seleucids', away: 'The two young princes of Syria, sons of Queen Selene, have left Rome after two years without an answer on Egypt, going home by way of Sicily.' },
  // Dio 39.12–16; Cicero, Pro Rabirio Postumo 4–6, Pro Caelio 23–24
  { id: 'vis_auletes', year: -57, month: 1, power: 'ptolemies', away: 'Ptolemy of Egypt, driven out by his people, is in Rome borrowing and bribing to be restored; the Alexandrian envoys sent against him have been murdered on the road from Puteoli.' },
  // Suetonius, Julius 52; Dio 43.27.3; Appian, Civil Wars 2.102; Cicero, Ad Atticum 15.15.2
  { id: 'vis_cleopatra', year: -46, month: 8, power: 'ptolemies', needs: 'caesar', away: 'Cleopatra, Queen of Egypt, is in Rome, lodged by Caesar in his gardens across the Tiber.' },
  // Josephus, Antiquities 14.370–389; Jewish War 1.282–285
  { id: 'vis_herod', year: -40, month: 11, power: 'judaea', needs: 'antony', away: 'Herod the Idumaean, a fugitive from the Parthians, has been made king of the Jews by the Senate on the motion of Antony and young Caesar.' },
  // Dio 67.7.2–4; Martial 5.3
  { id: 'vis_diegis', year: 89, month: 10, power: 'dacians', caesar: 'domitian', away: 'Caesar has set a diadem on the head of Diegis, brother of King Decebalus, as if he could give the Dacians a king, and writes of victory.' },
  // Dio 68.9.4–7, 68.10.1
  { id: 'vis_dacians', year: 102, month: 11, power: 'dacians', caesar: 'trajan_f', after: { war: 'dacia', chapter: 'winter_raid' }, away:'Decebalus\' envoys have laid down their arms in the Senate house and begged for peace, and the fathers have ratified it.' },
  // Dio 68.19–20
  { id: 'vis_parthamasiris', year: 114, month: 5, power: 'armenia', caesar: 'trajan_f', who: 'east', after: { war: 'parthia2', chapter: 'armenia' }, away:'At Elegeia in Armenia Parthamasiris laid his diadem at Caesar\'s feet and was not given it back. Armenia is to be a province, and the prince has died on the road.' },
  // Aurelius Victor 33.6; Epitome de Caesaribus 33.1; Historia Augusta, Gallieni 21.3
  { id: 'vis_pipa', year: 262, month: 8, power: 'germans', caesar: 'gallienus', away: 'Caesar keeps beside him Pipa, daughter of a king of the Marcomanni, given with a treaty, and Rome talks of nothing else.' },
  // Historia Augusta, Aurelian 33–34; Tyranni Triginta 30.24–27
  { id: 'vis_zenobia', year: 274, month: 3, power: 'persia', caesar: 'aurelian', away: 'Aurelian has triumphed over the East and the Gauls: Zenobia of Palmyra walked before her own chariot in chains of gold, behind the envoys of Persia, India and Axum.' },
  // Zosimus 2.27, 2.29
  { id: 'vis_hormizd', year: 326, month: 6, power: 'persia', caesar: 'constantine', away: 'Caesar has kept his twentieth year in Rome. In his train rode Hormizd, a Persian prince who escaped King Shapur\'s prison and fled to him.' },
  // Eusebius, Life of Constantine 4.7, 4.50
  { id: 'vis_tricennalia', year: 336, month: 6, power: 'india', caesar: 'constantine', who: 'senator', away: 'At Caesar\'s thirtieth year in Constantinople the court was full of envoys from India and Ethiopia, each with gifts and each asking for his friendship.' },
];
export const VISIT = { prusiasLaugh: -5, prusiasGift: 8, prusiasScorn: -10, carDeath: -10, carPop: 2, carPraise: 3, carSeek: 10, carSeekCaesar: -2, friRoom: 10, friRoomDig: -1, friUsher: -10, friUsherDig: 1, friCheer: 5, tirForum: 3, tirForumYou: 5, tirFeast: 5000, tirFeastYou: 15, tirFeastParthia: 5, indTalk: 10, indMock: -5,
  eumSpeak: 10, eumAtt: 3, eumGreeks: -8, eumDinner: 3_000, eumHost: 12,
  demVote: 8, demAtt: 3, demWarn: -3, demDinner: 1_500, demHost: 10,
  phrSilver: 3_000, phrFor: 10, phrAgainst: -8, phrRefuse: -3, phrBoth: 5_000,
  satEnvoys: 10, satTribune: -10, satAtt: -2, satGift: 2_500, satGiftRegard: 5,
  syrSpeak: 10, syrEgypt: -8, syrLoan: 4_000, syrLoanRegard: 15, syrWarn: 5,
  audLoan: 10_000, audLoanRegard: 10, audBack: 16_000, audPay: 0.6, audFor: 10, audSibyl: -10,
  cleCall: 10, cleStatue: -10, cleBooks: 5,
  herVote: 8, herAgainst: -8, herLoan: 5_000, herLoanRegard: 12,
  diegTriumph: 3, diegTriumphRegard: -5, diegTalk: 8, diegWord: 0.3, diegWordCaesar: -5,
  dacVote: 5, dacAtt: 3, dacDoubt: -8, dacSeek: 10,
  parShout: 2, parShoutRegard: -5, parCrown: 10, parCrownParthia: 5, parCrownCaesar: -3, parThanks: 2, parThanksRegard: -3, parAsk: 5, parAskCaesar: -2,
  pipCourt: 1_000, pipCourtRegard: 8, pipCourtCaesar: 2, pipMock: -3, pipMockRegard: -5,
  zenCheer: 2, zenPersians: 8, zenTibur: -1,
  horDinner: 2_000, horDinnerCaesar: 2, horDinnerRegard: -5, horRoads: -3, horAgainst: 5, horAgainstCaesar: -3,
  triIndia: 10, triKush: 10, triCrown: 2 };

const monthOf = (v: Visit): number => {
  if (typeof v.month === 'number') return v.month;
  const n = FOREIGN_NEWS.find((x) => x.id === v.month);
  return n ? Math.min(11, newsMonth(n) + 1) : 6;
};
const EAST = ['syria', 'cilicia'];
/** Serving in the east this year: a command, a governor's staff or Caesar's post in Syria or Cilicia. */
const inEast = (s: GameState): boolean => [s.player.command?.province, s.player.staffPost?.province, s.player.post?.province].some((p) => !!p && EAST.includes(p));
const inHouse = (s: GameState): boolean => s.player.inRome && player(s).senator;
const present = (s: GameState, v?: Visit): boolean => {
  const pc = player(s);
  if (!pc.alive || pc.exiled || s.princepsId === s.playerId) return false;
  if (v?.who === 'east') return inEast(s) || inHouse(s);
  return v?.who === 'senator' ? inHouse(s) : s.player.inRome;
};
/** A famous man the day needs is known to be dead (a man the game never brought on does not stop it). */
const fallen = (s: GameState, key?: string): boolean => {
  if (!key) return false;
  const men = Object.values(s.people).filter((p) => p.hist === key);
  return men.length > 0 && !men.some((p) => p.alive);
};
const holds = (s: GameState, v: Visit): boolean => {
  const def = POWER_DEFS[v.power];
  if (!def || !powerExists(def, s.year) || s.foreign?.[v.power]?.gone || fallen(s, v.needs)) return false;
  return !v.caesar || reigningPrinceps(s)?.hist === v.caesar;
};

/** Each month: a visit due this month comes to a player in Rome (whatever else waits, unless the month is crowded),
 *  or is told in a line to one away. A day that follows a great war's beat waits for it while the war burns (flags
 *  visWait_<id> = the year it fell due), and comes in the month the beat is fought. */
export function visitorsMonthly(s: GameState): void {
  if (s.gameOver) return;
  auletesDebt(s);
  for (const v of VISITS) {
    if (s.flags[v.id] !== undefined) continue;
    const wait = `visWait_${v.id}`;
    if (s.flags[wait] === undefined && (v.year !== s.year || s.month < monthOf(v))) continue;
    const beat = beatDue(s, v.after);
    if (beat === 'wait') { s.flags[wait] ??= s.year; continue; }
    delete s.flags[wait];
    s.flags[v.id] = s.year;
    if (beat === 'never' || !holds(s, v)) continue;
    if (present(s, v) && s.pending.length <= 2) s.pending.push({ eventId: v.id, ctx: {} });
    else if (v.away) log(s, v.away, 'world');
  }
}

/** The Piper's debt: when Ptolemy XII reigns again (55 BC) he repays a lender of 57 BC, or does not; the debt dies
 *  with his reign or his kingdom. */
function auletesDebt(s: GameState): void {
  const lent = s.flags.visAuletesLoan;
  if (!lent) return;
  const gone = !!s.foreign?.ptolemies?.gone;
  if (!gone && s.year >= -55 && s.year <= -51 && rulerNow(s, 'ptolemies') === 'Ptolemy XII') {
    delete s.flags.visAuletesLoan;
    if (chance(s, VISIT.audPay)) log(s, fx.join('King Ptolemy sits again in Alexandria, Gabinius\' soldiers round his palace, and his steward sends what he owes you', fx.money(s, VISIT.audBack)), 'good');
    else log(s, 'King Ptolemy sits again in Alexandria, and his steward writes that the treasury is empty and the Alexandrians are rioting over the taxes. The money you lent him in Rome is gone.', 'bad');
  } else if (gone || s.year > -51) {
    delete s.flags.visAuletesLoan;
    log(s, 'King Ptolemy\'s debts to his Roman lenders die with his reign. What you lent him in Rome is gone.', 'bad');
  }
}

const nudge = (f: ForeignPower, d: number): number => {
  const before = f.you ?? 0;
  f.you = clamp(before + d, -100, 100);
  return f.you - before;
};
const regard = (s: GameState, power: string, d: number): string => `their regard for you ${sgn(nudge(foreignOf(s, power), d))}`;
const caesar = (s: GameState, d: number): string => {
  const pr = reigningPrinceps(s);
  if (!pr) return '';
  addOpinion(pr, d);
  return `Caesar's opinion ${sgn(d)}`;
};
/** A named people's regard, for a scene that moves two: "Pontus' regard for you +10". */
const regardOf = (s: GameState, power: string, label: string, d: number): string => `${label} regard for you ${sgn(nudge(foreignOf(s, power), d))}`;
const attitude = (s: GameState, power: string, d: number): string => {
  const f = foreignOf(s, power);
  const before = f.attitude;
  f.attitude = clamp(before + d, -100, 100);
  return `their attitude to Rome ${sgn(f.attitude - before)}`;
};
/** A noble of that court becomes your guest-friend, if you have none there yet. */
const befriend = (s: GameState, power: string, name: string): string => {
  const f = foreignOf(s, power);
  if (f.friend) return '';
  f.friend = name;
  return `${name}${name.includes(',') ? ',' : ''} is your guest-friend`;
};
const pct = (p: number) => `${Math.round(p * 100)}%`;
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const costs = (n: number) => (s: GameState): string | null => (s.player.money < n ? `Needs ${den(n)}.` : null);
const senatorOnly = (s: GameState): string | null => (player(s).senator ? null : 'Only a senator has a seat there.');
const campOnly = (s: GameState): string | null => (inEast(s) ? null : 'Only a man in the camp at Elegeia can.');
const houseOnly = (s: GameState): string | null => (inHouse(s) && !inEast(s) ? null : 'Only a senator in the House hears the letter read.');
const stillHolds = (id: string) => (s: GameState) => { const v = VISITS.find((x) => x.id === id)!; return holds(s, v) && present(s, v); };

/** Antiochus, the elder of the Syrian princes, goes into the house's record, and what the house did is kept as
 *  engine/regesRedeuntes.ts reads it (sflags rrDid_antiochus), for its echoes: Verres' trial, and his crowning. */
function syrianMet(s: GameState, choice: string, note: string): void {
  knowExterus(s, 'seleucids', 'Antiochus XIII', 'envoy', { note });
  s.sflags.rrDid_antiochus = `${choice}|${s.playerId}`;
}

const EV: Record<string, EventDef> = {
  vis_prusias: {
    id: 'vis_prusias', image: '🎓', title: () => 'A King in a Freedman\'s Cap', valid: stillHolds('vis_prusias'),
    text: () => 'King Prusias of Bithynia has come to Rome with his son Nicomedes. At the doors of the Senate house he stops, takes off his diadem, puts on the felt cap of a slave lately freed, and kisses the threshold. Inside, he greets the fathers as his saviour gods, and calls himself their freedman.\n\nThe young men on the steps are laughing behind their hands. The old men are deciding what such a king is worth.',
    options: [
      { label: 'Laugh with the young men on the steps.', hint: () => `Bithynia's regard for you ${sgn(VISIT.prusiasLaugh)}; popularity +1`,
        effect: (s) => fx.join('You laugh, and someone tells the king who laughed', fx.popularity(s, 1), regard(s, 'bithynia', VISIT.prusiasLaugh)) },
      { label: 'Vote him the Senate\'s gifts and a house in Rome.', hint: () => `Bithynia's regard for you +${VISIT.prusiasGift}; +1 standing with the Optimates`, blocked: senatorOnly,
        effect: (s) => fx.join('The House gives him a house, gifts and a sacrifice on the Capitol, and you speak for all three. A king who calls himself your freedman is cheap to keep', fx.standing(s, 'optimates', 1), regard(s, 'bithynia', VISIT.prusiasGift)) },
      { label: 'Say aloud that a king who grovels so will betray anyone.', hint: () => `Dignitas +2; Bithynia's regard for you ${sgn(VISIT.prusiasScorn)}`,
        effect: (s) => fx.join('You say it on the steps, loudly enough. It is repeated in the Forum by nightfall, and in Nicomedia within the month', fx.dignitas(s, 2), regard(s, 'bithynia', VISIT.prusiasScorn)) },
    ],
  },
  vis_caratacus: {
    id: 'vis_caratacus', image: '⛓', title: () => 'Caratacus Before Caesar', valid: stillHolds('vis_caratacus'),
    text: () => 'The Praetorian cohorts stand under arms on the parade ground before their camp, and the people crowd in to see the man who fought Rome for nine years. His followers are led past first, then his brothers, his wife and his daughter, all begging. Caratacus does not beg. Before Caesar\'s tribunal he speaks: had he been less great a king, he would have come to Rome as a friend and not a captive; if Rome wishes to rule the world, must the world welcome slavery?\n\nCaesar is moved. The crowd waits to see which way.',
    options: [
      { label: 'Shout for his death with the crowd.', hint: () => `Popularity +${VISIT.carPop}; the Britons' regard for you ${sgn(VISIT.carDeath)}`,
        effect: (s) => fx.join('You shout with the rest. Caesar pardons him all the same, and the Briton looks along the benches as if to remember faces', fx.popularity(s, VISIT.carPop), regard(s, 'britons', VISIT.carDeath)) },
      { label: 'Praise Caesar\'s mercy in the House, as worthy of the Scipios.', hint: () => `Caesar's opinion +${VISIT.carPraise}`, blocked: senatorOnly,
        effect: (s) => fx.join('You compare it to Syphax shown by Scipio and Perseus by Paullus, and the House takes up the comparison. Caesar hears that you made it', caesar(s, VISIT.carPraise)) },
      { label: 'Seek him out afterwards, as one man of rank to another.', hint: () => `The Britons' regard for you +${VISIT.carSeek}; Caesar's opinion ${sgn(VISIT.carSeekCaesar)}`,
        effect: (s) => fx.join('You find him in the house where he is kept, and talk with him of horses and rivers. Word of the visit reaches the Palace, where it is not admired', regard(s, 'britons', VISIT.carSeek), caesar(s, VISIT.carSeekCaesar)) },
      { label: 'Watch, and say nothing.', hint: () => 'Nothing changes', effect: () => 'You watch a king spared, and go home thinking about it' },
    ],
  },
  vis_frisii: {
    id: 'vis_frisii', image: '🎭', title: () => 'Two Frisians in the Orchestra', valid: stillHolds('vis_frisii'),
    text: () => 'Two chiefs of the Frisii, Verritus and Malorix, have come to Rome to plead for their lands on the Rhine, and while they wait for Caesar they are shown the sights. In Pompey\'s theatre they ask who the men in the orchestra are, and are told: the senators, and the envoys of peoples who are brave and loyal to Rome. "No people on earth is braver or more loyal than the Germans," says one of them, and the two walk down and sit among the senators.\n\nThe theatre holds its breath; the senators look at one another.',
    options: [
      { label: 'Make room for them on your bench.', hint: () => `The Germans' regard for you +${VISIT.friRoom}; dignitas ${sgn(VISIT.friRoomDig)}`, blocked: senatorOnly,
        effect: (s) => fx.join('You move along and make room. The crowd cheers the rough, proud gesture, and two Frisians remember the Roman who moved first', fx.dignitas(s, VISIT.friRoomDig), regard(s, 'germans', VISIT.friRoom)) },
      { label: 'Call for the ushers.', hint: () => `Dignitas +${VISIT.friUsherDig}; the Germans' regard for you ${sgn(VISIT.friUsher)}`, blocked: senatorOnly,
        effect: (s) => fx.join('You beckon the ushers, but the crowd is on the Germans\' side and the ushers take their time. The Frisians have seen who called them', fx.dignitas(s, VISIT.friUsherDig), regard(s, 'germans', VISIT.friUsher)) },
      { label: 'Cheer them from the upper seats.', hint: () => `Popularity +1; the Germans' regard for you +${VISIT.friCheer}`,
        effect: (s) => fx.join('You cheer with the theatre. Nero, when he hears of it, makes them both citizens', fx.popularity(s, 1), regard(s, 'germans', VISIT.friCheer)) },
    ],
  },
  vis_tiridates: {
    id: 'vis_tiridates', image: '👑', title: () => 'The Golden Day', valid: stillHolds('vis_tiridates'),
    text: () => 'At dawn the Forum is full: the people in white on every roof, the cohorts in armour around the temples, the senators in their places by the Rostra. Tiridates of Armenia, brother of the King of Kings, comes up between the soldiers, kneels before Caesar on his curule chair, and calls him his god and master. Caesar lifts him up and sets the diadem on his head. The theatre of Pompey is gilded inside and out for the day, and the people call it golden.\n\nHis three thousand Parthian horsemen will be in Rome for weeks, at the treasury\'s cost.',
    options: [
      { label: 'Stand among the senators by the Rostra.', hint: () => `Caesar's opinion +${VISIT.tirForum}; Armenia's regard for you +${VISIT.tirForumYou}`, blocked: senatorOnly,
        effect: (s) => fx.join('You stand in your place in the purple-striped ranks while the world kneels to Rome. Caesar looks along the senators and sees you there', caesar(s, VISIT.tirForum), regard(s, 'armenia', VISIT.tirForumYou)) },
      { label: 'Feast his Parthian horsemen at your house.', hint: () => `−${VISIT.tirFeast.toLocaleString('en-US')} denarii; Armenia's regard for you +${VISIT.tirFeastYou}, Parthia's +${VISIT.tirFeastParthia}`,
        blocked: (s) => (s.player.money < VISIT.tirFeast ? `Needs ${VISIT.tirFeast.toLocaleString('en-US')} denarii.` : null),
        effect: (s) => fx.join('Forty Parthian nobles eat lying down at your tables, admire your silver and drink your wine unmixed. One of them is the king\'s cousin', fx.money(s, -VISIT.tirFeast), regard(s, 'armenia', VISIT.tirFeastYou), regard(s, 'parthia', VISIT.tirFeastParthia)) },
      { label: 'Watch from a rooftop, and count the cost.', hint: () => 'Nothing changes', effect: () => 'You watch the gilded day from a rooftop on the Velia and reckon what it costs: the treasury pays for every horse and every horseman, every day' },
    ],
  },
  vis_indians: {
    id: 'vis_indians', image: '🐘', title: () => 'Envoys from India', valid: stillHolds('vis_indians'),
    text: () => 'Trajan\'s games for the Dacian triumph go on for months, and among the guests in the senators\' seats are envoys from India, dark men in fine white cotton with gold at their ears, who have come by sea from Barygaza and up the Nile. They watch ten thousand gladiators and eleven thousand beasts with polite faces. One of them speaks a little Greek.',
    options: [
      { label: 'Talk with them through an interpreter about pepper and pearls.', hint: () => `India's regard for you +${VISIT.indTalk}`,
        effect: (s) => fx.join('You talk an afternoon away about the monsoon, the pepper coast and the price of pearls at Muziris. They promise to remember your name to their king', regard(s, 'india', VISIT.indTalk)) },
      { label: 'Laugh at their dress with your neighbours.', hint: () => `Popularity +1; India's regard for you ${sgn(VISIT.indMock)}`,
        effect: (s) => fx.join('Your neighbours laugh; the envoy who speaks Greek does not', fx.popularity(s, 1), regard(s, 'india', VISIT.indMock)) },
      { label: 'Watch the games.', hint: () => 'Nothing changes', effect: () => 'You watch the beasts die, and the Indians watching them' },
    ],
  },
};
Object.assign(EVENTS, EV);

// Round 407: a day with a king for every start date (see the header for the sources).
const EV2: Record<string, EventDef> = {
  vis_eumenes: {
    id: 'vis_eumenes', image: '👑', title: () => 'King Eumenes Asks for Nothing', valid: stillHolds('vis_eumenes'),
    text: () => `King Eumenes of Pergamon has come to Rome in person, the first king to come since the war was won at Magnesia, where his horsemen broke the Syrian line. Before the Senate he will not say what he wants: let the fathers decide, he says, what a faithful friend has earned. Behind him wait the Rhodians, asking that the Greek cities of Asia be set free and not handed to a king.\n\nWhat the House decides will draw the map of Asia for a generation.`,
    options: [
      { label: 'Speak for giving him the lands of Antiochus this side of the Taurus.', hint: () => `Pergamon's regard for you +${VISIT.eumSpeak}; their attitude to Rome +${VISIT.eumAtt}`, blocked: senatorOnly,
        effect: (s) => fx.join('The House gives him Lycaonia, both Phrygias, Mysia and Lydia, and the king thanks you by name in the porch', regard(s, 'pergamon', VISIT.eumSpeak), attitude(s, 'pergamon', VISIT.eumAtt)) },
      { label: 'Speak for the Rhodians and the freedom of the Greek cities.', hint: () => `Dignitas +2; Pergamon's regard for you ${sgn(VISIT.eumGreeks)}`, blocked: senatorOnly,
        effect: (s) => fx.join('Some cities are freed on your motion, and the king learns whose motion it was', fx.dignitas(s, 2), regard(s, 'pergamon', VISIT.eumGreeks)) },
      { label: 'Give the king a dinner worthy of him.', hint: () => `−${den(VISIT.eumDinner)}; Pergamon's regard for you +${VISIT.eumHost}, and his brother Philetaerus your guest-friend if you have none at his court`, blocked: costs(VISIT.eumDinner),
        effect: (s) => fx.join('The king eats sparingly, praises your cook and talks of books; his brother Philetaerus stays late and talks of horses', fx.money(s, -VISIT.eumDinner), regard(s, 'pergamon', VISIT.eumHost), befriend(s, 'pergamon', 'Philetaerus, the king\'s brother')) },
      { label: 'Keep away from kings and their bargains.', hint: () => 'Nothing changes', effect: () => 'You let the great men divide Asia without you' },
    ],
  },
  vis_demetrius: {
    id: 'vis_demetrius', image: '📜', title: () => 'Forgiven for His Sake', valid: stillHolds('vis_demetrius'),
    text: () => `Demetrius, King Philip's younger son, has come back to Rome, where he lived as a hostage after Cynoscephalae and made friends in the best houses. His father has sent him to answer the complaints of half Greece: Thessalians, Athamanians, Perrhaebians and the Thracian towns, each with a list of wrongs. The young man has a little book of his father's answers and loses his way in it, and the fathers, who like him, are minded to say that they forgive Philip for his son's sake.\n\nIn Pella his elder brother Perseus will read every word of the decree.`,
    options: [
      { label: 'Vote the decree: forgiven, for the son\'s sake.', hint: () => `Macedon's regard for you +${VISIT.demVote}; their attitude to Rome +${VISIT.demAtt}`, blocked: senatorOnly,
        effect: (s) => fx.join('The decree passes while the young man blushes. Kindness to a younger son is a dangerous gift, and nobody in the House says so', regard(s, 'macedon', VISIT.demVote), attitude(s, 'macedon', VISIT.demAtt)) },
      { label: 'Warn the House that praise of the son is a sword for his brother.', hint: () => `Dignitas +2; Macedon's regard for you ${sgn(VISIT.demWarn)}`, blocked: senatorOnly,
        effect: (s) => fx.join('You say the House will make Demetrius a Roman in his father\'s eyes and his brother\'s enemy. They vote the decree anyway, and remember who warned them', fx.dignitas(s, 2), regard(s, 'macedon', VISIT.demWarn)) },
      { label: 'Dine with him, as a friend from his hostage years.', hint: () => `−${den(VISIT.demDinner)}; Macedon's regard for you +${VISIT.demHost}, and Antigonus, son of Echecrates, your guest-friend if you have none at Pella`, blocked: costs(VISIT.demDinner),
        effect: (s) => fx.join('He talks half the night about Rome, and his friend Antigonus watches the door and says little', fx.money(s, -VISIT.demDinner), regard(s, 'macedon', VISIT.demHost), befriend(s, 'macedon', 'Antigonus, son of Echecrates')) },
      { label: 'Keep away.', hint: () => 'Nothing changes', effect: () => 'You let the Macedonian prince be praised by other men' },
    ],
  },
  vis_phrygia: {
    id: 'vis_phrygia', image: '💰', title: () => 'Two Kings Buying One Law', valid: stillHolds('vis_phrygia'),
    text: () => `There is a law before the people on the kingdoms of Asia, and Phrygia is in it, which Manius Aquillius sold to the King of Pontus. The envoys of Mithridates of Pontus and of Nicomedes of Bithynia are both in Rome, and both are paying. On the Rostra a tribune says it aloud: "Those who speak against this law are asking Nicomedes for money, and those who speak for it are asking Mithridates. Those who say nothing are the cleverest of all: they take money from both, and deceive everyone."\n\nThat evening a Pontic envoy and a Bithynian one each find their way to your door.`,
    options: [
      { label: 'Take Mithridates\' silver and speak for the law.', hint: () => `+${den(VISIT.phrSilver)}; Pontus' regard for you +${VISIT.phrFor}, Bithynia's ${sgn(VISIT.phrAgainst)}; standing with the Populares −2`, blocked: senatorOnly,
        effect: (s) => fx.join('You speak for the law and the King of Pontus pays as promised. The tribune looks at you while he talks of bought men', fx.money(s, VISIT.phrSilver), regardOf(s, 'pontus', 'Pontus\'', VISIT.phrFor), regardOf(s, 'bithynia', 'Bithynia\'s', VISIT.phrAgainst), fx.standing(s, 'populares', -2)) },
      { label: 'Take Nicomedes\' silver and speak against it.', hint: () => `+${den(VISIT.phrSilver)}; Bithynia's regard for you +${VISIT.phrFor}, Pontus' ${sgn(VISIT.phrAgainst)}; standing with the Populares −2`, blocked: senatorOnly,
        effect: (s) => fx.join('You speak against the law and the King of Bithynia pays as promised. The tribune looks at you while he talks of bought men', fx.money(s, VISIT.phrSilver), regardOf(s, 'bithynia', 'Bithynia\'s', VISIT.phrFor), regardOf(s, 'pontus', 'Pontus\'', VISIT.phrAgainst), fx.standing(s, 'populares', -2)) },
      { label: 'Send both away, and tell the Forum you did.', hint: () => `Standing with the Populares +2; Pontus' and Bithynia's regard for you ${sgn(VISIT.phrRefuse)} each`,
        effect: (s) => fx.join('You send both envoys away with their purses, and say so in the Forum next morning', fx.standing(s, 'populares', 2), regardOf(s, 'pontus', 'Pontus\'', VISIT.phrRefuse), regardOf(s, 'bithynia', 'Bithynia\'s', VISIT.phrRefuse)) },
      { label: 'Say nothing, and take from both, as the tribune said.', hint: () => `+${den(VISIT.phrBoth)}; dignitas −3, for such things are known`, blocked: senatorOnly,
        effect: (s) => fx.join('You keep your seat and your silence, and two purses. By the market day half the Forum knows the joke was about you', fx.money(s, VISIT.phrBoth), fx.dignitas(s, -3)) },
    ],
  },
  vis_saturninus: {
    id: 'vis_saturninus', image: '⚖', title: () => 'The King\'s Envoys and the Tribune', valid: stillHolds('vis_saturninus'),
    text: () => `Envoys of King Mithridates of Pontus have come to Rome with a great deal of money for the Senate, and Lucius Appuleius Saturninus met them in the Forum with insults, before a crowd, as men come to buy the Republic. The fathers have urged the envoys to charge him with violating ambassadors, which is a capital charge, and promised to stand behind them.\n\nThe people are gathering to try the man who was their tribune.`,
    options: [
      { label: 'Stand with the envoys and the fathers against him.', hint: () => `Pontus' regard for you +${VISIT.satEnvoys}; standing with the Optimates +2, with the Populares −2`, blocked: senatorOnly,
        effect: (s) => fx.join('You sit with the envoys at the trial. The people acquit Saturninus all the same, and he remembers the faces on the envoys\' bench', regard(s, 'pontus', VISIT.satEnvoys), fx.standing(s, 'optimates', 2), fx.standing(s, 'populares', -2)) },
      { label: 'Stand with Saturninus before the people.', hint: () => `Standing with the Populares +2; Pontus' regard for you ${sgn(VISIT.satTribune)}, their attitude to Rome ${sgn(VISIT.satAtt)}`,
        effect: (s) => fx.join('You speak for him from the crowd, and the people acquit him by acclamation. The envoys go home and tell their king what Rome thinks of kings', fx.standing(s, 'populares', 2), regard(s, 'pontus', VISIT.satTribune), attitude(s, 'pontus', VISIT.satAtt)) },
      { label: 'Take the envoys\' gift, and say nothing.', hint: () => `+${den(VISIT.satGift)}; Pontus' regard for you +${VISIT.satGiftRegard}; dignitas −1`, blocked: senatorOnly,
        effect: (s) => fx.join('A cup of Pontic silver comes to your house, full', fx.money(s, VISIT.satGift), regard(s, 'pontus', VISIT.satGiftRegard), fx.dignitas(s, -1)) },
      { label: 'Keep away from the trial.', hint: () => 'Nothing changes', effect: () => 'The people acquit Saturninus, and the envoys go home thinking Rome a strange place to buy' },
    ],
  },
  vis_syrians: {
    id: 'vis_syrians', image: '🕯', title: () => 'The Princes of Syria', valid: stillHolds('vis_syrians'),
    text: () => `Two young princes of Syria, sons of King Antiochus Eusebes and Queen Selene, have been in Rome for two years asking the Senate to give their mother the throne of Egypt. They keep a household fit for kings, and the elder, Antiochus, carries among his treasures a lampstand of gold and gems that he means to dedicate on the Capitol when the temple is rebuilt. The Senate keeps putting off its answer. Now, with nothing to show, they are going home by way of Sicily, where Verres is governor.`,
    options: [
      { label: 'Speak in the House for their mother\'s claim to Egypt.', hint: () => `The Syrians' regard for you +${VISIT.syrSpeak}; Egypt's ${sgn(VISIT.syrEgypt)}`, blocked: senatorOnly,
        effect: (s) => {
          syrianMet(s, 'press', 'went home from Rome without a hearing; you spoke for his mother\'s claim in the House');
          return fx.join('You speak for Queen Selene, and the House puts off its answer again. In Alexandria they hear who spoke', regardOf(s, 'seleucids', 'The Syrians\'', VISIT.syrSpeak), regardOf(s, 'ptolemies', 'Egypt\'s', VISIT.syrEgypt));
        } },
      // the loan is settled when Antiochus reigns, or is lost (engine/regesRedeuntes.ts rrEchoAntiochus)
      { label: 'Lend them money for the road home.', hint: () => `−${den(VISIT.syrLoan)}; the Syrians' regard for you +${VISIT.syrLoanRegard}, and Prince Seleucus, his brother, your guest-friend if you have none at their court; Antiochus swears to repay ${den(RR.anBack)}: a ${pct(RR.anPay)} chance he does, if he ever reigns`, blocked: costs(VISIT.syrLoan),
        effect: (s) => {
          syrianMet(s, 'loan', 'went home from Rome without a hearing; you lent the princes money for the road');
          s.flags.rrLoan_antiochus = VISIT.syrLoan;
          return fx.join('The princes take your money with royal grace and a receipt in Greek, and Antiochus swears to repay it with a king\'s interest when he reigns', fx.money(s, -VISIT.syrLoan), regard(s, 'seleucids', VISIT.syrLoanRegard), befriend(s, 'seleucids', 'Prince Seleucus, his brother'));
        } },
      // Verres' trial tells the story in 70 BC (engine/regesRedeuntes.ts rrEchoVerres)
      { label: 'Warn them about the governor of Sicily.', hint: () => `The Syrians' regard for you +${VISIT.syrWarn}; when the story is told in court (70 BC), Dignitas +${RR.anWarnDig}`,
        effect: (s) => {
          syrianMet(s, 'warn', 'went home from Rome without a hearing; you warned him of Verres');
          return fx.join(`They thank you and go by Sicily anyway. In Syracuse Verres asks to see the lampstand, and keeps it. If that story is ever told in court, men will remember who warned them (Dignitas +${RR.anWarnDig} in 70 BC)`, regard(s, 'seleucids', VISIT.syrWarn));
        } },
      { label: 'Keep away.', hint: () => 'Nothing changes', effect: () => 'You let the princes go home with nothing, as the Senate does' },
    ],
  },
  vis_auletes: {
    id: 'vis_auletes', image: '🎶', title: () => 'The Piper Comes to Rome', valid: stillHolds('vis_auletes'),
    text: () => `Ptolemy, King of Egypt, whom the Alexandrians call the Piper, has been driven out by his own people and has come to Rome to buy his way back. He lodges in Pompey's villa in the Alban hills, borrows from the banker Rabirius Postumus at ruinous interest and spends it on the Senate. When a hundred Alexandrian envoys came to speak against him, most were murdered on the road from Puteoli.\n\nThe House must decide who will restore him, and the Sibylline books, consulted, say that a king of Egypt is not to be helped with a multitude.`,
    options: [
      { label: 'Lend the king money, as Rabirius does.', hint: () => `−${den(VISIT.audLoan)} now; Egypt's regard for you +${VISIT.audLoanRegard}; when he reigns again, ${pct(VISIT.audPay)} he repays ${den(VISIT.audBack)}, otherwise nothing`, blocked: costs(VISIT.audLoan),
        effect: (s) => { s.flags.visAuletesLoan = VISIT.audLoan; return fx.join('The king signs for it with a flourish and a promise of Egyptian interest', fx.money(s, -VISIT.audLoan), regard(s, 'ptolemies', VISIT.audLoanRegard)); } },
      { label: 'Speak for his restoration.', hint: () => `Egypt's regard for you +${VISIT.audFor}; standing with the Optimates −2`, blocked: senatorOnly,
        effect: (s) => fx.join('You speak for the king, and men who have taken his money nod along with you', regard(s, 'ptolemies', VISIT.audFor), fx.standing(s, 'optimates', -2)) },
      { label: 'Read the Sibyl\'s verse to the House: no army for a king.', hint: () => `Standing with the Optimates +2; Egypt's regard for you ${sgn(VISIT.audSibyl)}`, blocked: senatorOnly,
        effect: (s) => fx.join('The verse is read and the House takes fright. The king leaves for Ephesus to wait, and does not forget your name', fx.standing(s, 'optimates', 2), regard(s, 'ptolemies', VISIT.audSibyl)) },
      { label: 'Keep away from the king and his creditors.', hint: () => 'Nothing changes', effect: () => 'You keep your money and your vote, and watch the bankers grow nervous' },
    ],
  },
  vis_cleopatra: {
    id: 'vis_cleopatra', image: '🐍', title: () => 'The Queen Across the Tiber', valid: stillHolds('vis_cleopatra'),
    text: () => `Cleopatra, Queen of Egypt, has come to Rome with her young brother and husband Ptolemy, and Caesar has lodged her in his own gardens across the Tiber, with the title of friend and ally of the Roman people. The great men cross the river to call on her, and Caesar has set her gilded statue beside Venus in his new temple. Her people promise books and favours to anyone useful, and do not always deliver.`,
    options: [
      { label: 'Cross the river and call on the queen.', hint: () => `Egypt's regard for you +${VISIT.cleCall}; standing with the Optimates −2`,
        effect: (s) => fx.join('She receives you among her Greeks and asks about your estates as if she meant to buy them. The old Republicans hear where you have been', regard(s, 'ptolemies', VISIT.cleCall), fx.standing(s, 'optimates', -2)) },
      { label: 'Speak against a queen\'s statue in a Roman temple.', hint: () => `Dignitas +2; standing with the Populares −1; Egypt's regard for you ${sgn(VISIT.cleStatue)}`, blocked: senatorOnly,
        effect: (s) => fx.join('You say it in the House, briefly. The statue stays, and so does the memory of who spoke', fx.dignitas(s, 2), fx.standing(s, 'populares', -1), regard(s, 'ptolemies', VISIT.cleStatue)) },
      { label: 'Ask her librarian for books, as a man of letters.', hint: () => `Egypt's regard for you +${VISIT.cleBooks}`,
        effect: (s) => fx.join('Her man Ammonius promises you rare books from Alexandria. They never come', regard(s, 'ptolemies', VISIT.cleBooks)) },
      { label: 'Keep away.', hint: () => 'Nothing changes', effect: () => 'You stay on your side of the river' },
    ],
  },
  vis_herod: {
    id: 'vis_herod', image: '🏛', title: () => 'A King Made in Seven Days', valid: stillHolds('vis_herod'),
    text: () => `Herod the Idumaean, son of Antipater, has come to Rome with nothing. Antigonus and the Parthians hold Jerusalem, his brother is dead, his family is besieged on the rock of Masada, and he crossed from Egypt in the winter storms. He came to ask that the crown of Judaea go to the young brother of the girl he is to marry. Instead Antony and young Caesar mean to give it to him, and have called the Senate.`,
    options: [
      { label: 'Vote him king of the Jews.', hint: () => `The Jews' regard for you +${VISIT.herVote}; standing with the Populares +1`, blocked: senatorOnly,
        effect: (s) => fx.join('The House votes it in an afternoon. Herod walks out between Antony and young Caesar to sacrifice on the Capitol, a king for seven days\' work', regard(s, 'judaea', VISIT.herVote), fx.standing(s, 'populares', 1)) },
      { label: 'Speak against crowning a commoner while Antigonus holds the city.', hint: () => `Dignitas +2; the Jews' regard for you ${sgn(VISIT.herAgainst)}`, blocked: senatorOnly,
        effect: (s) => fx.join('You say a crown should follow a kingdom, not a fugitive. The House crowns him anyway, and he looks for your face as he goes out', fx.dignitas(s, 2), regard(s, 'judaea', VISIT.herAgainst)) },
      { label: 'Lend him money for ships and soldiers.', hint: () => `−${den(VISIT.herLoan)}; the Jews' regard for you +${VISIT.herLoanRegard}, and his brother Pheroras your guest-friend if you have none at their court`, blocked: costs(VISIT.herLoan),
        effect: (s) => fx.join('Herod counts it twice and embraces you. Kings who begin with nothing remember who gave them the first ship', fx.money(s, -VISIT.herLoan), regard(s, 'judaea', VISIT.herLoanRegard), befriend(s, 'judaea', 'Pheroras, Herod\'s brother')) },
      { label: 'Keep away.', hint: () => 'Nothing changes', effect: () => 'You leave the making of kings to Antony and young Caesar' },
    ],
  },
  vis_diegis: {
    id: 'vis_diegis', image: '👑', title: () => 'A Diadem for Diegis', valid: stillHolds('vis_diegis'),
    text: () => `Diegis, brother of King Decebalus of Dacia, has come to Caesar with a few captives and a cartload of old arms, the price of a peace. Caesar sets a diadem on his head with his own hands, as if he had conquered Dacia and could give it any king he pleased, and writes to the Senate of victory. Diegis is heard to say that his lot is better than his brother's: Decebalus worships Caesar from far away, and he has seen the god close.\n\nWhat the letters do not say is that Rome will pay the Dacians money every year, and send them engineers.`,
    options: [
      { label: 'Vote Caesar a triumph for his Dacian victory.', hint: () => `Caesar's opinion +${VISIT.diegTriumph}; the Dacians' regard for you ${sgn(VISIT.diegTriumphRegard)}`, blocked: senatorOnly,
        effect: (s) => fx.join('The House votes the triumph, and the Dacians in the gallery smile at one another', caesar(s, VISIT.diegTriumph), regard(s, 'dacians', VISIT.diegTriumphRegard)) },
      { label: 'Talk with Diegis\' men about the river and the passes.', hint: () => `The Dacians' regard for you +${VISIT.diegTalk}, and Vezinas, of the king's council, your guest-friend if you have none in Dacia`,
        effect: (s) => fx.join('They talk of the Danube crossings and the gold of the mountains, and one of them carries your name home to Vezinas, who sits beside the king', regard(s, 'dacians', VISIT.diegTalk), befriend(s, 'dacians', 'Vezinas, of the king\'s council')) },
      { label: 'Tell your friends what the peace really costs.', hint: () => `Dignitas +1; ${pct(VISIT.diegWord)} Caesar hears of it: his opinion ${sgn(VISIT.diegWordCaesar)}`,
        effect: (s) => fx.join('You tell a few friends over dinner what the treaty pays the Dacians', fx.dignitas(s, 1), chance(s, VISIT.diegWord) ? fx.join('One of them is not a friend, and the Palace hears it', caesar(s, VISIT.diegWordCaesar)) : 'It goes no further') },
      { label: 'Watch.', hint: () => 'Nothing changes', effect: () => 'You watch a peace dressed as a victory' },
    ],
  },
  vis_dacians: {
    id: 'vis_dacians', image: '🛡', title: () => 'The Dacians Lay Down Their Arms', valid: stillHolds('vis_dacians'),
    text: () => `Envoys of King Decebalus stand in the Senate house. At a sign they lay down their arms, clasp their hands like captives, say a few words and beg for peace. The king has agreed to give up his engineers and deserters, pull down his forts and count Rome's friends and enemies as his own, and Caesar has sent the terms for the fathers to ratify.`,
    options: [
      { label: 'Vote the peace.', hint: () => `The Dacians' regard for you +${VISIT.dacVote}; their attitude to Rome +${VISIT.dacAtt}; Caesar's opinion +1`, blocked: senatorOnly,
        effect: (s) => fx.join('The peace is ratified and the envoys take up their arms again', regard(s, 'dacians', VISIT.dacVote), attitude(s, 'dacians', VISIT.dacAtt), caesar(s, 1)) },
      { label: 'Say Decebalus will break it within three years.', hint: () => `Dignitas +2; the Dacians' regard for you ${sgn(VISIT.dacDoubt)}`, blocked: senatorOnly,
        effect: (s) => fx.join('You say it plainly. The House ratifies the peace, and some write down what you said', fx.dignitas(s, 2), regard(s, 'dacians', VISIT.dacDoubt)) },
      { label: 'Seek out the envoys after the sitting.', hint: () => `The Dacians' regard for you +${VISIT.dacSeek}, and Bicilis, the king's companion, your guest-friend if you have none in Dacia`,
        effect: (s) => fx.join('You find them at their lodging, and one of them, Bicilis, who has the king\'s ear, drinks with you until late', regard(s, 'dacians', VISIT.dacSeek), befriend(s, 'dacians', 'Bicilis, the king\'s companion')) },
      { label: 'Watch from the doors.', hint: () => 'Nothing changes', effect: () => 'You watch a king\'s pride laid on the floor of the Senate house' },
    ],
  },
  vis_parthamasiris: {
    id: 'vis_parthamasiris', image: '👑', title: () => 'The Diadem at Elegeia', valid: stillHolds('vis_parthamasiris'),
    text: (s) => (inEast(s)
      ? `In the camp at Elegeia, in Armenia, Caesar sits on a tribunal before the whole army. Parthamasiris, nephew of the Parthian king, who took the throne of Armenia without Rome's leave, walks up, takes the diadem from his head, lays it at Caesar's feet and waits in silence to be given it back. The soldiers roar and hail Caesar imperator, as for a victory. Caesar does not pick up the diadem: Armenia, he says, belongs to the Romans now.`
      : `Caesar's letter from Armenia is read in the House. At Elegeia Parthamasiris, nephew of the Parthian king, who took the throne of Armenia without Rome's leave, laid his diadem at Caesar's feet before the army and waited to be given it back. Caesar kept it, and Armenia is to be a province. The prince was sent away under escort, and the letter does not say what became of him on the road.`),
    options: [
      { label: 'Join the shout: imperator!', hint: () => `Caesar's opinion +${VISIT.parShout}; Armenia's regard for you ${sgn(VISIT.parShoutRegard)}`, blocked: campOnly,
        effect: (s) => fx.join('You shout with the legions until the hills ring', caesar(s, VISIT.parShout), regard(s, 'armenia', VISIT.parShoutRegard)) },
      { label: 'Ask Caesar, in council, to give him back his crown.', hint: () => `Armenia's regard for you +${VISIT.parCrown}, Parthia's +${VISIT.parCrownParthia}; Caesar's opinion ${sgn(VISIT.parCrownCaesar)}`, blocked: campOnly,
        effect: (s) => fx.join('Caesar hears you out and keeps the diadem. The Armenian nobles in the camp hear who asked', regardOf(s, 'armenia', 'Armenia\'s', VISIT.parCrown), regardOf(s, 'parthia', 'Parthia\'s', VISIT.parCrownParthia), caesar(s, VISIT.parCrownCaesar)) },
      { label: 'Vote the thanksgiving.', hint: () => `Caesar's opinion +${VISIT.parThanks}; Armenia's regard for you ${sgn(VISIT.parThanksRegard)}`, blocked: houseOnly,
        effect: (s) => fx.join('The House votes the gods their thanks for a kingdom taken without a battle', caesar(s, VISIT.parThanks), regard(s, 'armenia', VISIT.parThanksRegard)) },
      { label: 'Ask in the House what became of the prince on the road.', hint: () => `Dignitas +2; Caesar's opinion ${sgn(VISIT.parAskCaesar)}; Armenia's regard for you +${VISIT.parAsk}`, blocked: houseOnly,
        effect: (s) => fx.join('Nobody answers. Within the month the House knows he was killed, trying to escape, the escort says', fx.dignitas(s, 2), caesar(s, VISIT.parAskCaesar), regard(s, 'armenia', VISIT.parAsk)) },
      { label: 'Say nothing.', hint: () => 'Nothing changes', effect: () => 'You keep your thoughts about the diadem to yourself' },
    ],
  },
  vis_pipa: {
    id: 'vis_pipa', image: '💐', title: () => 'The King\'s Daughter at Caesar\'s Side', valid: stillHolds('vis_pipa'),
    text: () => `Caesar keeps beside him a German woman called Pipa, daughter of a king of the Marcomanni, given to him with a treaty that let her father's people settle across the Danube in Upper Pannonia. He loves her openly and sprinkles gold dust in his hair, and the wits of the Senate say Rome is ruled from a barbarian's bed. Her father's people watch to see how Rome treats her.`,
    options: [
      { label: 'Pay court to her, and send gifts to her father\'s people.', hint: () => `−${den(VISIT.pipCourt)}; the Germans' regard for you +${VISIT.pipCourtRegard}; Caesar's opinion +${VISIT.pipCourtCaesar}`, blocked: costs(VISIT.pipCourt),
        effect: (s) => fx.join('She thanks you in careful Latin, and Caesar notices who is kind to her', fx.money(s, -VISIT.pipCourt), regard(s, 'germans', VISIT.pipCourtRegard), caesar(s, VISIT.pipCourtCaesar)) },
      { label: 'Laugh with the wits in the House.', hint: () => `Dignitas +1; Caesar's opinion ${sgn(VISIT.pipMock)}; the Germans' regard for you ${sgn(VISIT.pipMockRegard)}`, blocked: senatorOnly,
        effect: (s) => fx.join('Your joke goes round the Senate house, and then round the Palace', fx.dignitas(s, 1), caesar(s, VISIT.pipMock), regard(s, 'germans', VISIT.pipMockRegard)) },
      { label: 'Keep away from the Palace.', hint: () => 'Nothing changes', effect: () => 'You leave Caesar\'s heart to Caesar' },
    ],
  },
  vis_zenobia: {
    id: 'vis_zenobia', image: '⛓', title: () => 'The Queen in Golden Chains', valid: stillHolds('vis_zenobia'),
    text: () => `Aurelian's triumph fills the city: elephants and tamed beasts, Goths, Alans and Vandals with their hands bound, and Tetricus, who ruled the Gauls, in a Gallic cloak. Before them walk the envoys of the Persians, the Axumites, the Arabs of the south and the Indians with their gifts. On foot before her own chariot comes Zenobia, Queen of Palmyra, who took Egypt and half of Asia from Rome, so loaded with jewels that she can hardly walk, her hands and neck in chains of gold, and a Persian jester holding up the chain.`,
    options: [
      { label: 'Cheer Caesar with the crowd.', hint: () => `Caesar's opinion +${VISIT.zenCheer}; popularity +1`,
        effect: (s) => fx.join('You cheer the conqueror of the East until you are hoarse', caesar(s, VISIT.zenCheer), fx.popularity(s, 1)) },
      { label: 'Speak with the Persian envoys about their king\'s gifts.', hint: () => `Persia's regard for you +${VISIT.zenPersians}`,
        effect: (s) => fx.join('The Persians admire the procession politely and tell you, more politely still, that their king has a long memory', regard(s, 'persia', VISIT.zenPersians)) },
      { label: 'Speak in the House for a house at Tibur for her, not the rope.', hint: () => `Dignitas +2; Caesar's opinion ${sgn(VISIT.zenTibur)}`, blocked: senatorOnly,
        effect: (s) => fx.join('Caesar spares her and gives her a villa near Tibur, where she lives on as a Roman lady. Whether he listened to you, nobody can say', fx.dignitas(s, 2), caesar(s, VISIT.zenTibur)) },
      { label: 'Watch.', hint: () => 'Nothing changes', effect: () => 'You watch a queen walk in gold through a city she nearly broke' },
    ],
  },
  vis_hormizd: {
    id: 'vis_hormizd', image: '🐟', title: () => 'The Persian Prince', valid: stillHolds('vis_hormizd'),
    text: () => `Caesar has come to Rome for his twentieth year, and in his train rides a Persian prince: Hormizd, of the blood of the Persian kings, whom the nobles kept in chains when they made the child Shapur king. His wife sent him a file hidden in the belly of a fish, and he escaped and fled to Constantine. He has a Roman house now, a Roman pension and opinions about the roads to Ctesiphon.`,
    options: [
      { label: 'Dine with the prince.', hint: () => `−${den(VISIT.horDinner)}; Caesar's opinion +${VISIT.horDinnerCaesar}; Persia's regard for you ${sgn(VISIT.horDinnerRegard)}, for Shapur's spies count his friends`, blocked: costs(VISIT.horDinner),
        effect: (s) => fx.join('He eats like a king and talks like a soldier, and Caesar is pleased that a Roman house was opened to him', fx.money(s, -VISIT.horDinner), caesar(s, VISIT.horDinnerCaesar), regard(s, 'persia', VISIT.horDinnerRegard)) },
      { label: 'Ask him about the roads to Ctesiphon, and write it down.', hint: () => `Dignitas +1; Persia's regard for you ${sgn(VISIT.horRoads)}`,
        effect: (s) => fx.join('He draws the Tigris in wine on your table and names every fort on it', fx.dignitas(s, 1), regard(s, 'persia', VISIT.horRoads)) },
      { label: 'Speak against feeding a Persian deserter at the treasury\'s cost.', hint: () => `Persia's regard for you +${VISIT.horAgainst}; Caesar's opinion ${sgn(VISIT.horAgainstCaesar)}`, blocked: senatorOnly,
        effect: (s) => fx.join('The House hears you in silence. The Persian envoys hear of it with pleasure, and so, with none, does Caesar', regard(s, 'persia', VISIT.horAgainst), caesar(s, VISIT.horAgainstCaesar)) },
      { label: 'Keep away.', hint: () => 'Nothing changes', effect: () => 'You leave the Persian prince to the court' },
    ],
  },
  vis_tricennalia: {
    id: 'vis_tricennalia', image: '💎', title: () => 'Envoys from the Ends of the Earth', valid: stillHolds('vis_tricennalia'),
    text: () => `The Senate has sent you with its delegation and its crown of gold to Constantinople, for Caesar's thirtieth year. In the palace by the sea the court is full of strangers: envoys from India with bright jewels and beasts never seen in Rome, Ethiopians and Blemmyes from beyond Egypt, each bringing gifts and each asking for Caesar's friendship.`,
    options: [
      { label: 'Talk with the Indians about the sea road.', hint: () => `India's regard for you +${VISIT.triIndia}`,
        effect: (s) => fx.join('You talk of the monsoon and the pepper coast, and the Indians promise to speak your name at home', regardOf(s, 'india', 'India\'s', VISIT.triIndia)) },
      { label: 'Make friends with the Ethiopians from beyond Egypt.', hint: () => `The Aethiopians' regard for you +${VISIT.triKush}`,
        effect: (s) => fx.join('The Ethiopians laugh at your Greek and like you for trying', regardOf(s, 'kush', 'The Aethiopians\'', VISIT.triKush)) },
      { label: 'Present the Senate\'s crown, and say nothing else.', hint: () => `Caesar's opinion +${VISIT.triCrown}`,
        effect: (s) => fx.join('Caesar takes the crown from your hands and thanks the Senate of the old city', caesar(s, VISIT.triCrown)) },
    ],
  },
};
Object.assign(EVENTS, EV2);
