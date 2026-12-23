// The House hears the nations under the emperors. Round 412 gave the imperial senator days on which the House takes
// part in a decision about a foreign people, at least two inside a first life of each imperial start: the case of
// Antiochus IV of Commagene, accused by Caesennius Paetus of plotting with Parthia (AD 72: Josephus, Jewish War
// 7.219–243) and Vologaeses I asking Vespasian for an army and one of his sons against the Alans (75: Suetonius,
// Domitian 2.2; Dio 66.15.3), Domitian's triumph and name over the Chatti (83: Tacitus, Agricola 39; Dio 67.4.1) for AD
// 68; Arabia made a province by Cornelius Palma (106: Dio 68.14.5) for AD 68 and 98; the triumphs voted to Trajan over
// peoples the House could not name, once he had taken Ctesiphon (116: Dio 68.28.2–29.2) for AD 98; Hadrian giving up Trajan's
// conquests beyond the Euphrates, Cato's Macedonians his example, in the spring the four consulars died (118: Historia
// Augusta, Hadrian 5.3, 6.3, 7.1–4, 9.1; Eutropius 8.6.2; Dio 69.2.5) for AD 98; Aurelian giving up Trajan's Dacia and
// settling its people in Moesia (271: Historia Augusta, Aurelian 39.7; Eutropius 9.15.1; the moneyers' rising and the
// senators put to death, Aurelian 21.5–6, 38.2–4) and Probus' letter of the nine German kings (278: Historia Augusta,
// Probus 14.7, 15) for AD 250; the Goths beaten and taken into treaty (332: Anonymus Valesianus 6.31; Eusebius, Life of
// Constantine 4.5) and the Sarmatian exiles settled in Thrace, Scythia, Macedonia and Italy (334: Anonymus Valesianus
// 6.32; Eusebius, Life of Constantine 4.6) for AD 303 and 312. Carus at Ctesiphon (283) is not told: the game has no
// Carus on its throne. Each comes once, in its year, to a senator in Rome (or, from AD 330, in the senate Constantine
// founded in his new city: Anonymus Valesianus 6.30) while its Caesar reigns and its people stand; anyone else hears it
// in a line of the world's news. Commagene's end is the House's scene for a senator in Rome and the world's dated line
// (data/foreignNews.ts 'commagene_ends') for anyone else, never both; Arabia's scene or line tells the Nabataeans' end,
// so the plain "no king of their own any longer" line is not told after it. R428: a senator away on a post hears each
// day by a friend's letter (engine/litteraeCuriae.ts); the days dated only by their year wait for a senator out of
// his seat until `until`; and Hadrian gives up no provinces Trajan never won in this game.
import type { ForeignPower, GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { foreignOf } from './foreignState';
import { reigningPrinceps } from './court';
import { addOpinion, log, player, sgn } from './util';
import { chance, clamp } from './rng';
import * as fx from './effects';
import { held, houseDay, litteraeMonthly, registerDays, type LetterDay } from './litteraeCuriae';

export interface Hearing {
  id: string;
  year: number;
  /** the month the House hears it (0 January … 11 December) */
  month: number;
  /** the last month of the same year the day may wait for a senator out of his seat, where the sources date it only by
   *  its year (R428); none where they give the month (Commagene with the world's June line, Hadrian in Rome in July
   *  118, the Gothic victory of 20 April 332) */
  until?: number;
  /** the people it is about (a key of POWER_DEFS): no hearing once it has fallen */
  power: string;
  /** the Caesar (his `hist` key) whose decision it was: no hearing when another holds the throne */
  caesar: string;
  /** a famous man (his `hist` key) the scene needs alive: none once he is known to be dead */
  needs?: string;
  /** the line a man not in the House hears ('' when the world's dated news tells it: `news`) */
  away: string;
  /** a data/foreignNews.ts line telling the same thing: the scene takes its place for a senator in the House */
  news?: string;
  /** the scene (or its line) tells the people's end: the plain line of their fall is not told after it */
  ends?: boolean;
  /** a great war (data/histwars.ts id) the decision followed: while it still burns the hearing waits, into later years
   *  if need be (R417's one clock; flags.cgWait_<id> marks it held) */
  waitWar?: string;
  /** chapters of that war (data/histwars.ts) that won what the decision gives up: when the war was fought in this game
   *  and none of them was won, or it never broke out, the hearing is silent (R428: no ending without its start) */
  won?: string[];
  /** a chapter of a great war that must have been won in this game for the day to come at all (Ctesiphon for the
   *  triumphs of AD 116) */
  after?: { war: string; chapter: string };
}
export const HEARINGS: Hearing[] = [
  // Josephus, Jewish War 7.219–243 (the world's line, data/foreignNews.ts 'commagene_ends', is heard in June)
  { id: 'cg_commagene', year: 72, month: 2, power: 'commagene', caesar: 'vespasian', news: 'commagene_ends', away: '' },
  // Suetonius, Domitian 2.2; Dio 66.15.3
  { id: 'cg_alans', year: 75, month: 4, until: 11, power: 'parthia', caesar: 'vespasian', needs: 'domitian',
    away: 'Vologaeses, King of Kings, asked Vespasian for Roman troops against the Alans and for one of his sons to lead them, and Caesar has refused him. Domitian wanted the command, men say, and is begging other kings of the East to ask for him.' },
  // Tacitus, Agricola 39.1; Dio 67.4.1
  { id: 'cg_chatti', year: 83, month: 10, until: 11, power: 'germans', caesar: 'domitian',
    away: 'The Senate has voted Caesar a triumph over the Chatti and the name Germanicus. Men say the captives in his procession were bought in the slave market and dressed as Germans.' },
  // Dio 68.14.5
  { id: 'cg_arabia', year: 106, month: 5, until: 11, power: 'nabataeans', caesar: 'trajan_f', ends: true,
    away: 'King Rabbel of the Nabataeans is dead, the last of his line, and Cornelius Palma, the governor of Syria, has made his kingdom the province of Arabia.' },
  // Dio 68.28.2–29.2: Parthicus, the Ocean and the ship for India, and the triumphs over peoples the House could not name
  { id: 'cg_parthicus', year: 116, month: 9, until: 11, power: 'parthia', caesar: 'trajan_f', after: { war: 'parthia2', chapter: 'ctesiphon' },
    away: 'Caesar has taken Ctesiphon and sailed down the Tigris to the Ocean, and his letters name so many new peoples that the Senate, which cannot pronounce them, has voted him as many triumphs as he likes.' },
  // Historia Augusta, Hadrian 5.3, 6.3, 7.1–4, 9.1; Eutropius 8.6.2; Dio 69.2.5
  { id: 'cg_euphrates', year: 118, month: 6, power: 'parthia', caesar: 'hadrian', waitWar: 'parthia2', won: ['armenia', 'ctesiphon'],
    away: 'Hadrian has given up Trajan\'s provinces beyond the Euphrates: they could not be held, he says, as Cato once declared the Macedonians free because Rome could not guard them.' },
  // Historia Augusta, Aurelian 39.7; Eutropius 9.15.1. Dated 271 with many modern accounts; others put it in 274–275.
  { id: 'cg_dacia', year: 271, month: 8, until: 11, power: 'goths', caesar: 'aurelian',
    away: 'Aurelian has given up the Dacia that Trajan won beyond the Danube, and brought its people back over the river to settle in the middle of Moesia, which he calls his Dacia.' },
  // Historia Augusta, Probus 14.7, 15
  { id: 'cg_probus', year: 278, month: 3, until: 11, power: 'germans', caesar: 'probus',
    away: 'Caesar has written to the Senate that nine German kings lay at his feet and the barbarians now plough for Rome, and the fathers have decreed thanksgivings.' },
  // Anonymus Valesianus 6.31; Eusebius, Life of Constantine 4.5; the Consularia Constantinopolitana give 20 April
  { id: 'cg_goths', year: 332, month: 4, power: 'goths', caesar: 'constantine',
    away: 'The Goths have been beaten in the lands of the Sarmatians, and nearly a hundred thousand of them have died of hunger and cold. King Ariaric has given hostages, his own son among them, and the Goths are bound by treaty.' },
  // Anonymus Valesianus 6.32; Eusebius, Life of Constantine 4.6
  { id: 'cg_sarmatians', year: 334, month: 5, until: 11, power: 'sarmatians', caesar: 'constantine',
    away: 'The slaves of the Sarmatians have risen and driven out their masters, and Caesar has taken in the exiles, more than three hundred thousand of them, to be settled in Thrace, Scythia, Macedonia and Italy.' },
];

export const CURIA = {
  comSpare: 10, comSpareCaesar: 2, comDoubtDig: 2, comDoubtCaesar: -3, comDoubtRegard: 5, comThanks: 3, comThanksRegard: -5,
  alaRefuse: 3, alaRefuseRegard: -3, alaDom: 8, alaDomCaesar: -2, alaDomRegard: 5, alaGifts: 5, alaGiftsAtt: 3,
  chaVote: 4, chaVoteDig: -1, chaQuiet: 1, chaAskDig: 3, chaAsk: -5, chaAskRisk: 0.3, chaAskMore: -10,
  araThanks: 3, araThanksRegard: -5, araTraders: 10, araTradersCaesar: -1, araRoad: 2,
  parVote: 4, parReadDc: 10, parReadDig: 3, parReadFail: -2, parHoldDig: 3, parHoldHadrian: 5, parHold: -3, parRisk: 0.25, parMore: -10,
  eupPraise: 4, eupPraiseRegard: 3, eupBloodDig: 3, eupBlood: -4, eupRisk: 0.25, eupMore: -10, eupImage: 2, eupImagePop: 1,
  dacPraise: 4, dacPraiseAtt: 5, dacAgainstDig: 3, dacAgainst: -5, dacRisk: 0.3, dacMore: -15, dacLandPop: 2, dacLandCaesar: 1,
  proThanks: 3, proThanksPop: 1, proKings: 8, proKingsCaesar: -1, proAskDig: 2, proAskCaesar: 1,
  gotThanks: 3, gotThanksRegard: -3, gotAllies: 8, gotAlliesAtt: 5, gotDeadDig: 1, gotDead: 5, gotDeadCaesar: -2,
  sarMercy: 3, sarSettle: 1_500, sarSettleRegard: 10, sarSettleCaesar: 1, sarAgainstDig: 2, sarAgainstPop: 1, sarAgainst: -3, sarRisk: 0.2, sarMore: -10,
} as const;

/** A senator in his seat: in Rome (or in the New Rome he moved to), not Caesar himself, not in exile. */
const inHouse = (s: GameState): boolean => {
  const pc = player(s);
  return pc.alive && !pc.exiled && pc.senator && s.player.inRome && s.princepsId !== s.playerId;
};
/** From AD 330 a senator who followed Caesar to the Bosporus sits in the senate Constantine founded there. */
const newRome = (s: GameState): boolean => s.sflags.novaRoma === 'went' && s.year >= 330;
/** A famous man the scene needs is known to be dead (a man the game never brought on does not stop it). */
const fallen = (s: GameState, key?: string): boolean => {
  if (!key) return false;
  const men = Object.values(s.people).filter((p) => p.hist === key);
  return men.length > 0 && !men.some((p) => p.alive);
};
/** `ended`: the people's end is the day's own news (a letter that told it already still stands while it waits). */
export const holds = (s: GameState, h: Hearing, ended = false): boolean => {
  const def = POWER_DEFS[h.power];
  if (!def || !powerExists(def, s.year) || (!ended && s.foreign?.[h.power]?.gone) || fallen(s, h.needs)) return false;
  // an ending told only after its start (R428, G5): Hadrian gives up no provinces Trajan never won in this game
  if (h.waitWar && h.won) {
    const fought = s.sflags[`hw_${h.waitWar}`];
    if (fought === 'missed') return false;
    if (fought && !s.world.wars.some((w) => w.hist === h.waitWar) && !h.won.some((ch) => s.sflags[`hwc_${h.waitWar}_${ch}`] === 'won')) return false;
  }
  if (h.after && s.sflags[`hwc_${h.after.war}_${h.after.chapter}`] !== 'won') return false;
  return reigningPrinceps(s)?.hist === h.caesar;
};
const hearingOf = (id: string): Hearing => HEARINGS.find((h) => h.id === id)!;
const stillHolds = (id: string) => (s: GameState): boolean => holds(s, hearingOf(id)) && inHouse(s);

/** Each month: a hearing due this month comes to a senator in the House as a scene (a crowded month waits, on a
 *  loosely dated day), to a senator away on a post as a friend's letter (engine/litteraeCuriae.ts), or is told in a
 *  line to anyone else; a day dated only by its year waits for a senator out of Rome until its `until` month. A scene
 *  or letter that takes the place of the world's dated line marks that line heard. */
export function curiaMonthly(s: GameState): void {
  if (s.gameOver) return;
  litteraeMonthly(s);
  for (const h of HEARINGS) {
    const due = s.flags[`cgWait_${h.id}`] !== undefined || held(s, h.id) || (h.year === s.year && s.month >= h.month);
    if (!due || s.flags[h.id] !== undefined) continue;
    // Trajan's war in the East still burns in this game: Hadrian gives nothing up until it is over
    if (h.waitWar && s.world.wars.some((w) => w.hist === h.waitWar)) { s.flags[`cgWait_${h.id}`] ??= s.year; continue; }
    // the world's line was heard already (a month that passed while the game was elsewhere): it is told
    if (h.news && s.flags[`fn_${h.news}`] !== undefined) { s.flags[h.id] = s.year; continue; }
    if (!holds(s, h)) { s.flags[h.id] = s.year; delete s.flags[`lcWait_${h.id}`]; continue; }
    // a hearing the war held is heard when the war ends, not held again for the man
    const last = s.flags[`cgWait_${h.id}`] !== undefined ? s.year * 12 + s.month : h.year * 12 + (h.until ?? h.month);
    const way = houseDay(s, h.id, inHouse(s), last);
    if (way === 'wait') continue;
    s.flags[h.id] = s.year;
    if (way === 'scene') {
      s.pending.push({ eventId: h.id, ctx: {} });
      if (h.news) s.flags[`fn_${h.news}`] = s.year;
    } else if (way === 'line' && h.away) {
      log(s, h.away, 'world');
      if (h.ends) foreignOf(s, h.power).gone = true;
    }
  }
}

// ————— effects —————

const nudge = (f: ForeignPower, d: number): number => {
  const before = f.you ?? 0;
  f.you = clamp(before + d, -100, 100);
  return f.you - before;
};
/** A named people's regard for you: "Commagene's regard for you +10". */
const regard = (s: GameState, power: string, label: string, d: number): string => `${label} regard for you ${sgn(nudge(foreignOf(s, power), d))}`;
/** A named people's attitude to Rome: "the Goths' attitude to Rome +5". */
const attitude = (s: GameState, power: string, label: string, d: number): string => {
  const f = foreignOf(s, power);
  const before = f.attitude;
  f.attitude = clamp(before + d, -100, 100);
  return `${label} attitude to Rome ${sgn(f.attitude - before)}`;
};
const caesar = (s: GameState, d: number): string => {
  const pr = reigningPrinceps(s);
  if (!pr) return '';
  addOpinion(pr, d);
  return `Caesar's opinion ${sgn(d)}`;
};
/** Speaking against Caesar's policy: a sure loss of his favour, and a chance of a worse one. */
const risky = (s: GameState, d: number, p: number, more: number): string => {
  const pr = reigningPrinceps(s);
  if (!pr) return '';
  const worse = chance(s, p);
  addOpinion(pr, worse ? d + more : d);
  return worse ? `Caesar's opinion ${sgn(d + more)}: he has heard exactly what you said, and who cheered it` : `Caesar's opinion ${sgn(d)}`;
};
const alive = (s: GameState, key: string): boolean => Object.values(s.people).some((x) => x.hist === key && x.alive);
/** A famous man's opinion of you, if he lives: "Domitian's opinion +8". */
const manOf = (s: GameState, key: string, name: string, d: number): string => {
  const p = Object.values(s.people).find((x) => x.hist === key && x.alive);
  if (!p) return '';
  addOpinion(p, d);
  return `${name}'s opinion ${sgn(d)}`;
};
/** The kingdom is a province now: its plain line of fall is not told after the scene. */
const ends = (s: GameState, power: string): string => {
  foreignOf(s, power).gone = true;
  return '';
};
const pct = (p: number) => `${Math.round(p * 100)}%`;
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const C = CURIA;
/** Where the House sits: the Curia of Rome, or the senate of the New Rome. */
const house = (s: GameState): string => (newRome(s) ? 'In the senate Caesar has founded in his new city on the Bosporus, whose members are called clari,' : 'In the Curia at Rome');

const EV: Record<string, EventDef> = {
  cg_commagene: {
    id: 'cg_commagene', image: '⚖', title: () => 'The King of Commagene', valid: stillHolds('cg_commagene'),
    text: () => 'Caesar\'s letter is read in the House. Caesennius Paetus, the governor of Syria, has written that King Antiochus of Commagene and his son Epiphanes are in league with the Parthian king, and Caesar has left him to act as he thinks best. The legions are across the border already, and Commagene is to be a province. The old king, the richest of Rome\'s friends, whose son brought his Macedonians to Titus at Jerusalem, has fled into Cilicia, and men say he will be brought to Rome in chains.\n\nWhether the charge is true no one in the House can say. The consul asks what the fathers think.',
    options: [
      { label: 'Move that the old king be spared, and kept in honour.', hint: () => `Commagene's regard for you +${C.comSpare}; Caesar's opinion +${C.comSpareCaesar}`,
        effect: (s) => fx.join('The House votes it gladly, and Caesar more gladly still: he has already sent word that the chains are to come off on the road. Antiochus will live in Lacedaemon on his revenues. Commagene is a province now', ends(s, 'commagene'), regard(s, 'commagene', 'Commagene\'s', C.comSpare), caesar(s, C.comSpareCaesar)) },
      { label: 'Say that the charge smells of a governor\'s ambition.', hint: () => `Dignitas +${C.comDoubtDig}; Caesar's opinion ${sgn(C.comDoubtCaesar)}; Commagene's regard for you +${C.comDoubtRegard}`,
        effect: (s) => fx.join('Paetus is the man who left his camp to the Parthians at Rhandeia, you remind them, and now he finds a war where there was none. The House is quiet; the Palace is not pleased. Commagene is a province all the same', ends(s, 'commagene'), fx.dignitas(s, C.comDoubtDig), caesar(s, C.comDoubtCaesar), regard(s, 'commagene', 'Commagene\'s', C.comDoubtRegard)) },
      { label: 'Vote thanks to Caesar and his legate for a province won.', hint: () => `Caesar's opinion +${C.comThanks}; Commagene's regard for you ${sgn(C.comThanksRegard)}`,
        effect: (s) => fx.join('You move the thanks, and the House carries them. The old king\'s sons, fled to the Parthians, hear who moved them. Commagene is a province now', ends(s, 'commagene'), caesar(s, C.comThanks), regard(s, 'commagene', 'Commagene\'s', C.comThanksRegard)) },
    ],
  },
  cg_alans: {
    id: 'cg_alans', image: '🏹', title: () => 'The King of Kings Asks for an Army', valid: stillHolds('cg_alans'),
    text: () => 'Envoys of Vologaeses, King of Kings, have come to Caesar. The Alans have broken through the Caspian Gates and are plundering Media and Armenia, and the King asks for Roman troops against them, with one of Caesar\'s sons to lead them. In the House the talk is of nothing else. Young Domitian wants the command and makes no secret of it. Caesar\'s answer, men say, is already written: it is not for Rome to meddle in other men\'s affairs.\n\nThe consul puts the question to the fathers before the answer goes.',
    options: [
      { label: 'Speak for Caesar\'s answer: Rome fights its own wars.', hint: () => `Caesar's opinion +${C.alaRefuse}; Parthia's regard for you ${sgn(C.alaRefuseRegard)}`,
        effect: (s) => fx.join('You say that Roman legions are not hired out to kings, and the old men nod. The envoys go home with Caesar\'s refusal and your name', caesar(s, C.alaRefuse), regard(s, 'parthia', 'Parthia\'s', C.alaRefuseRegard)) },
      { label: 'Speak for sending Domitian with an army.', hint: (s) => `${alive(s, 'domitian') ? `Domitian's opinion +${C.alaDom}; ` : ''}Caesar's opinion ${sgn(C.alaDomCaesar)}; Parthia's regard for you +${C.alaDomRegard}`,
        effect: (s) => fx.join('A prince of the blood at the head of Roman legions on the Caspian, you say, would teach the East whose friendship is worth having. Caesar refuses all the same, but his younger son remembers who spoke for him', manOf(s, 'domitian', 'Domitian', C.alaDom), caesar(s, C.alaDomCaesar), regard(s, 'parthia', 'Parthia\'s', C.alaDomRegard)) },
      { label: 'Urge that the envoys go home with gifts and kind words.', hint: () => `Parthia's regard for you +${C.alaGifts}; Parthia's attitude to Rome +${C.alaGiftsAtt}`,
        effect: (s) => fx.join('No soldiers, you say, but no insult either: let the King of Kings know Rome wishes him well against the horsemen of the steppe. The House agrees, and the envoys are given silver for the road', regard(s, 'parthia', 'Parthia\'s', C.alaGifts), attitude(s, 'parthia', 'Parthia\'s', C.alaGiftsAtt)) },
    ],
  },
  cg_chatti: {
    id: 'cg_chatti', image: '🦅', title: () => 'A Triumph Over the Chatti', valid: stillHolds('cg_chatti'),
    text: () => 'Caesar is back from the Rhine. He crossed the river against the Chatti, burned some villages and laid out a road through the forest, and he writes to the House of a great victory over Germany. The fathers are to vote him a triumph and the name Germanicus.\n\nThe captives for the procession are already in the city. A senator beside you whispers that he has seen them before, in the slave market by the Saepta, and that their hair has been dyed red and grown long for the day.',
    options: [
      { label: 'Speak loudest for the triumph and the name.', hint: () => `Caesar's opinion +${C.chaVote}; dignitas ${sgn(C.chaVoteDig)}`,
        effect: (s) => fx.join('You speak of the conqueror of Germany until the older men look at their sandals. Caesar is told who spoke best', caesar(s, C.chaVote), fx.dignitas(s, C.chaVoteDig)) },
      { label: 'Vote with the rest, and say nothing.', hint: () => `Caesar's opinion +${C.chaQuiet}`,
        effect: (s) => fx.join('You walk to the side of the House that votes the triumph, with everyone else', caesar(s, C.chaQuiet)) },
      { label: 'Ask aloud where the captives were taken.', hint: () => `Dignitas +${C.chaAskDig}; Caesar's opinion ${sgn(C.chaAskMore + C.chaAsk)} at a ${pct(C.chaAskRisk)} chance, else ${sgn(C.chaAsk)}`,
        effect: (s) => fx.join('The question falls into a silence. The triumph is voted all the same, but men look at you differently afterwards, some with admiration', fx.dignitas(s, C.chaAskDig), risky(s, C.chaAsk, C.chaAskRisk, C.chaAskMore)) },
    ],
  },
  cg_arabia: {
    id: 'cg_arabia', image: '🐪', title: () => 'The Province of Arabia', valid: stillHolds('cg_arabia'),
    text: () => 'King Rabbel of the Nabataeans is dead, the last of his line, and Cornelius Palma, the governor of Syria, has marched his legions into Petra and Bostra. Caesar, still on the Danube, writes to the House that the kingdom is a province now: Arabia.\n\nThe Nabataean traders of Puteoli, who have kept a shrine of their god Dushara by the harbour for generations, wait at the doors of the House to hear what becomes of them and of the incense road.',
    options: [
      { label: 'Move thanks to Caesar, and a statue for Palma.', hint: () => `Caesar's opinion +${C.araThanks}; the Nabataeans' regard for you ${sgn(C.araThanksRegard)}`,
        effect: (s) => fx.join('The House votes both. The traders at the door go home to Puteoli without a word for them', ends(s, 'nabataeans'), caesar(s, C.araThanks), regard(s, 'nabataeans', 'The Nabataeans\'', C.araThanksRegard)) },
      { label: 'Speak for the Nabataean traders and their shrine.', hint: () => `The Nabataeans' regard for you +${C.araTraders}; Caesar's opinion ${sgn(C.araTradersCaesar)}`,
        effect: (s) => fx.join('You ask that the new province leave its merchants their rights and their gods, and that Puteoli keep its Nabataeans. The House grants it with a shrug; the traders kiss your hand on the steps', ends(s, 'nabataeans'), regard(s, 'nabataeans', 'The Nabataeans\'', C.araTraders), caesar(s, C.araTradersCaesar)) },
      { label: 'Ask who will guard the incense road now.', hint: () => `Dignitas +${C.araRoad}`,
        effect: (s) => fx.join('The king\'s camel-riders kept the desert road, you say; who keeps it now? The House is glad someone asked, and Caesar\'s answer, when it comes, is a legion at Bostra and a road to the Red Sea', ends(s, 'nabataeans'), fx.dignitas(s, C.araRoad)) },
    ],
  },
  cg_parthicus: {
    id: 'cg_parthicus', image: '📜', title: () => 'Peoples Without Names', valid: stillHolds('cg_parthicus'),
    text: () => 'Another of Caesar\'s letters is read in the Curia. Ctesiphon has fallen and the golden throne of the Arsacids is his; he has sailed down the Tigris to the Ocean, where he watched a ship put out for India and said that if he were young he would go there too. The letter lists the peoples who have submitted to him, one after another, and the clerk reading it stumbles over every name. No one in the House can pronounce most of them, and no one knows where those peoples live.\n\nThe consul moves that Caesar be granted as many triumphs as he wishes, over whatever peoples he pleases.',
    options: [
      { label: 'Second the motion: let him triumph as often as he likes.', hint: () => `Caesar's opinion +${C.parVote}`,
        effect: (s) => fx.join('The House votes it with relief: no one will have to pronounce the names again. An arch is begun in his forum, with room on it for peoples not yet conquered', caesar(s, C.parVote)) },
      { label: 'Ask that the names be read again, slowly.', hint: (s) => `Learning check (${pct(fx.checkChance(s, 'learning', C.parReadDc))}): the House laughs with you, Dignitas +${C.parReadDig}; or at you, Dignitas ${sgn(C.parReadFail)}`,
        effect: (s) => (fx.roll(s, fx.checkChance(s, 'learning', C.parReadDc))
          ? fx.join('The clerk reads them again, and you put a river or a mountain to each from your Strabo, until the fathers are laughing and the motion passes in good humour. Somebody says you should write to Caesar for a map', fx.dignitas(s, C.parReadDig))
          : fx.join('The clerk reads them again, and you are no wiser than anyone else; when you guess at one, a man who served in Syria corrects you, and the House enjoys it', fx.dignitas(s, C.parReadFail))) },
      { label: 'Ask who will hold all these peoples when the legions go home.', hint: (s) => `Dignitas +${C.parHoldDig}; ${alive(s, 'hadrian') ? `Hadrian's opinion +${C.parHoldHadrian} (he serves with Caesar in the East, and thinks the same); ` : ''}Caesar's opinion ${sgn(C.parHold + C.parMore)} at a ${pct(C.parRisk)} chance, else ${sgn(C.parHold)}`,
        effect: (s) => fx.join('Armenia, Mesopotamia, Assyria, you say, all in three summers, and the Jews of Cyrene and Egypt already in arms behind the legions: who holds them when the legions go home? The House votes the triumphs anyway. In the East, Caesar\'s kinsman Hadrian hears what you said', fx.dignitas(s, C.parHoldDig), manOf(s, 'hadrian', 'Hadrian', C.parHoldHadrian), risky(s, C.parHold, C.parRisk, C.parMore)) },
    ],
  },
  cg_euphrates: {
    id: 'cg_euphrates', image: '🌊', title: () => 'Beyond the Euphrates', valid: stillHolds('cg_euphrates'),
    text: () => 'Caesar has come to Rome at last, a year after word came from Selinus that Trajan had adopted him and died, and his first business in the House is the East. Trajan\'s provinces beyond the Euphrates, Mesopotamia and Assyria, are given up, and Armenia has a king again. They could not be held, Caesar says, and he reminds the fathers that Cato declared the Macedonians free because Rome could not guard them.\n\nThe House is in a sombre mood. Four consulars, Palma, Celsus, Nigrinus and Quietus, were put to death this spring for a plot against him. Caesar says it was done against his wish, and he has sworn in this chamber that no senator will die again except by the fathers\' vote. No one quite believes him yet.',
    options: [
      { label: 'Praise his prudence, and Cato\'s example.', hint: () => `Caesar's opinion +${C.eupPraise}; Parthia's regard for you +${C.eupPraiseRegard}`,
        effect: (s) => fx.join('You say that a wise man knows the limits of his strength, as Cato did. Caesar looks at you a long moment, and nods. In Ctesiphon your words are repeated', caesar(s, C.eupPraise), regard(s, 'parthia', 'Parthia\'s', C.eupPraiseRegard)) },
      { label: 'Say that Trajan\'s provinces were bought with Roman blood.', hint: () => `Dignitas +${C.eupBloodDig}; Caesar's opinion ${sgn(C.eupBlood + C.eupMore)} at a ${pct(C.eupRisk)} chance, else ${sgn(C.eupBlood)}`,
        effect: (s) => fx.join('You speak of the legions who died at Hatra and in the rising of the Jews, and of the dead emperor whose ashes are not yet cold. Some of the old men murmur agreement; Caesar writes something down', fx.dignitas(s, C.eupBloodDig), risky(s, C.eupBlood, C.eupRisk, C.eupMore)) },
      { label: 'Move that Trajan\'s triumph be held, with his image in the chariot.', hint: () => `Caesar's opinion +${C.eupImage}; popularity +${C.eupImagePop}`,
        effect: (s) => fx.join('The House votes the triumph to the new Caesar, and he refuses it: the image of his father will ride in the chariot instead. It is what you meant, and he knows it', caesar(s, C.eupImage), fx.popularity(s, C.eupImagePop)) },
      { label: 'Keep your eyes on the floor.', hint: () => 'Nothing changes', effect: () => 'You say nothing. This spring four men who said things are dead' },
    ],
  },
  cg_dacia: {
    id: 'cg_dacia', image: '🏔', title: () => 'Trajan\'s Dacia Given Up', valid: stillHolds('cg_dacia'),
    text: () => 'A letter from Caesar on the Danube is read in the Curia. He has beaten the Goths beyond the river and killed their chief; now he writes that the province Trajan made across the Danube cannot be held, with Illyricum laid waste and Moesia lost. The legions and the people of the towns are to be brought back over the river and settled in the middle of Moesia, which is to be called Dacia still.\n\nThe fathers remember what this Caesar did to the senators he suspected after the moneyers\' rising this year, and nobody is eager to speak first.',
    options: [
      { label: 'Praise the wisdom of a shorter frontier.', hint: () => `Caesar's opinion +${C.dacPraise}; the Goths' attitude to Rome +${C.dacPraiseAtt}`,
        effect: (s) => fx.join('The river is a better wall than the mountains, you say, and the Goths will take the land and the peace together. Caesar\'s friends in the House nod', caesar(s, C.dacPraise), attitude(s, 'goths', 'The Goths\'', C.dacPraiseAtt)) },
      { label: 'Speak for holding what Trajan won.', hint: () => `Dignitas +${C.dacAgainstDig}; Caesar's opinion ${sgn(C.dacAgainst + C.dacMore)} at a ${pct(C.dacRisk)} chance, else ${sgn(C.dacAgainst)}`,
        effect: (s) => fx.join('You speak of the gold of Dacia and the column in Trajan\'s Forum, carved with the war that won it. The House hears you out in silence; then it votes as Caesar wishes', fx.dignitas(s, C.dacAgainstDig), risky(s, C.dacAgainst, C.dacRisk, C.dacMore)) },
      { label: 'Move a grant of land and seed for the settlers.', hint: () => `Popularity +${C.dacLandPop}; Caesar's opinion +${C.dacLandCaesar}`,
        effect: (s) => fx.join('The House votes the settlers land and seed in the new Dacia, and the people in Rome hear who moved it', fx.popularity(s, C.dacLandPop), caesar(s, C.dacLandCaesar)) },
    ],
  },
  cg_probus: {
    id: 'cg_probus', image: '📜', title: () => 'Nine Kings at His Feet', valid: stillHolds('cg_probus'),
    text: () => 'Caesar\'s letter from Gaul is read in the Curia. "I thank the immortal gods, conscript fathers. All Germany, as far as it stretches, is subdued; nine kings of different peoples have lain at my feet, or rather at yours. All the barbarians plough for you now, and serve you, and fight for you against the peoples further in. Decree thanksgivings, then, in your ancestral way." The gold crowns of the cities of Gaul, he writes, he has dedicated to the Senate\'s clemency, and sixteen thousand German recruits have been given to the army.',
    options: [
      { label: 'Move the thanksgivings, as Caesar asks.', hint: () => `Caesar's opinion +${C.proThanks}; popularity +${C.proThanksPop}`,
        effect: (s) => fx.join('The House decrees thanksgivings at every shrine, and the crowns are carried up to the Capitol', caesar(s, C.proThanks), fx.popularity(s, C.proThanksPop)) },
      { label: 'Speak for the nine kings: let them reign as friends of Rome.', hint: () => `The Germans' regard for you +${C.proKings}; Caesar's opinion ${sgn(C.proKingsCaesar)}`,
        effect: (s) => fx.join('Kings who keep their thrones by Rome\'s grace, you say, guard the Rhine better than kings in chains. The Germans hear of it beyond the river; Caesar thinks it a senator\'s view of war', regard(s, 'germans', 'The Germans\'', C.proKings), caesar(s, C.proKingsCaesar)) },
      { label: 'Ask how sixteen thousand Germans will be kept loyal.', hint: () => `Dignitas +${C.proAskDig}; Caesar's opinion +${C.proAskCaesar}`,
        effect: (s) => fx.join('Caesar answers in his next letter: they are spread through the provinces in fifties and sixties, for the help Rome has from barbarians should be felt, not seen. He thanks you for asking', fx.dignitas(s, C.proAskDig), caesar(s, C.proAskCaesar)) },
    ],
  },
  cg_goths: {
    id: 'cg_goths', image: '❄', title: () => 'The Goths Beaten', valid: stillHolds('cg_goths'),
    text: (s) => `${house(s)} Caesar's letter is read. On the twentieth of April his army, under his son the young Caesar Constantine, beat the Goths in the lands of the Sarmatians, whom they had attacked, and nearly a hundred thousand of them have died since of hunger and cold. King Ariaric has given hostages, his own son among them. The Goths are to be bound by treaty to the line of the Danube, and Caesar writes that Rome will pay them no tribute any more, as it used to.\n\nThe House is asked to give thanks for the victory.`,
    options: [
      { label: 'Vote thanksgivings for the victory.', hint: () => `Caesar's opinion +${C.gotThanks}; the Goths' regard for you ${sgn(C.gotThanksRegard)}`,
        effect: (s) => fx.join('The House gives thanks, and the hymns are sung in the churches as well as the temples', caesar(s, C.gotThanks), regard(s, 'goths', 'The Goths\'', C.gotThanksRegard)) },
      { label: 'Speak for terms that make the Goths allies, not beggars.', hint: () => `The Goths' regard for you +${C.gotAllies}; the Goths' attitude to Rome +${C.gotAlliesAtt}`,
        effect: (s) => fx.join('A people that sends its young men to Caesar\'s army is worth more than a people starved, you say. The treaty, when it is written, binds them as allies, and the Goths learn which senators wished it', regard(s, 'goths', 'The Goths\'', C.gotAllies), attitude(s, 'goths', 'The Goths\'', C.gotAlliesAtt)) },
      { label: 'Ask the House to remember the dead of hunger and cold.', hint: () => `Dignitas +${C.gotDeadDig}; the Goths' regard for you +${C.gotDead}; Caesar's opinion ${sgn(C.gotDeadCaesar)}`,
        effect: (s) => fx.join('A hundred thousand dead in the snow are not a thing to sing hymns for, you say. Some of the Christians in the House agree with you; Caesar\'s friends do not', fx.dignitas(s, C.gotDeadDig), regard(s, 'goths', 'The Goths\'', C.gotDead), caesar(s, C.gotDeadCaesar)) },
    ],
  },
  cg_sarmatians: {
    id: 'cg_sarmatians', image: '🐎', title: () => 'The Sarmatian Exiles', valid: stillHolds('cg_sarmatians'),
    text: (s) => `${house(s)} Caesar's letter is read. The slaves of the Sarmatians beyond the Danube have risen in arms against all their masters and driven them out, and the masters have fled over the river to Caesar for refuge. Caesar has taken them in gladly: more than three hundred thousand men, women and children, to be shared out among Thrace, Scythia, Macedonia and Italy, to farm the empty land and serve in the army.\n\nSome of the fathers own estates in Italy where the fields lie empty for want of hands.`,
    options: [
      { label: 'Praise Caesar\'s mercy to the exiles.', hint: () => `Caesar's opinion +${C.sarMercy}`,
        effect: (s) => fx.join('You speak of a Caesar whose mercy reaches beyond the Danube, and the House takes up the theme', caesar(s, C.sarMercy)) },
      { label: 'Take a band of them onto your estates in Italy.', hint: () => `−${den(C.sarSettle)}; the Sarmatians' regard for you +${C.sarSettleRegard}; Caesar's opinion +${C.sarSettleCaesar}`,
        blocked: (s) => (s.player.money < C.sarSettle ? `Needs ${den(C.sarSettle)}.` : null),
        effect: (s) => fx.join('Forty Sarmatian families come to your fields with their wagons and their horses, and you pay for their seed and their roofs. Their headman swears by his sword to be your man', fx.money(s, -C.sarSettle), regard(s, 'sarmatians', 'The Sarmatians\'', C.sarSettleRegard), caesar(s, C.sarSettleCaesar)) },
      { label: 'Say that barbarians should not be settled in Italy.', hint: () => `Dignitas +${C.sarAgainstDig}; popularity +${C.sarAgainstPop}; Caesar's opinion ${sgn(C.sarAgainst + C.sarMore)} at a ${pct(C.sarRisk)} chance, else ${sgn(C.sarAgainst)}`,
        effect: (s) => fx.join('Thrace and Macedonia, you say, by all means, but not the fields of Italy. The crowd outside likes it; the House votes as Caesar wishes', fx.dignitas(s, C.sarAgainstDig), fx.popularity(s, C.sarAgainstPop), risky(s, C.sarAgainst, C.sarRisk, C.sarMore)) },
    ],
  },
};
// ————— by letter, for a senator away (R428) —————

const day = (id: string, d: Omit<LetterDay, 'holds'>): LetterDay => ({ ...d, holds: (s) => holds(s, hearingOf(id), d.ends === hearingOf(id).power) });
const rk = (n: number, risk: number, more: number) => ({ k: 'caesar' as const, n, risk, more });
registerDays({
  cg_commagene: day('cg_commagene', {
    motion: () => 'Caesar\'s letter is to be read in the House this month: the governor of Syria says King Antiochus of Commagene is in league with the Parthians, the legions are across the border, and Commagene is to be a province. The fathers will be asked to vote thanks to Caesar and his legate.',
    outcome: 'The House votes the thanks, and Commagene is a province; the old king will live in Lacedaemon on his revenues.',
    news: 'commagene_ends', ends: 'commagene',
    pro: [{ k: 'caesar', n: C.comThanks }, { k: 'regard', power: 'commagene', label: 'Commagene\'s', n: C.comThanksRegard }],
    con: [{ k: 'dig', n: C.comDoubtDig }, { k: 'caesar', n: C.comDoubtCaesar }, { k: 'regard', power: 'commagene', label: 'Commagene\'s', n: C.comDoubtRegard }],
  }),
  cg_alans: day('cg_alans', {
    motion: () => 'Envoys of the King of Kings have asked Caesar for Roman troops against the Alans, with one of his sons to lead them. Caesar means to refuse, young Domitian wants the command, and the House will give its opinion before the envoys go.',
    outcome: 'Caesar refuses the King of Kings, and the envoys go home.',
    pro: [{ k: 'caesar', n: C.alaRefuse }, { k: 'regard', power: 'parthia', label: 'Parthia\'s', n: C.alaRefuseRegard }],
    con: [{ k: 'man', keys: ['domitian'], name: 'Domitian', n: C.alaDom }, { k: 'caesar', n: C.alaDomCaesar }, { k: 'regard', power: 'parthia', label: 'Parthia\'s', n: C.alaDomRegard }],
  }),
  cg_chatti: day('cg_chatti', {
    motion: () => 'Caesar is back from the Rhine and writes of a great victory over the Chatti. The fathers are to vote him a triumph and the name Germanicus this month, and men whisper that the captives were bought in the slave market.',
    outcome: 'The Senate votes Caesar his triumph and the name Germanicus.',
    pro: [{ k: 'caesar', n: C.chaVote }, { k: 'dig', n: C.chaVoteDig }],
    con: [{ k: 'dig', n: C.chaAskDig }, rk(C.chaAsk, C.chaAskRisk, C.chaAskMore)],
  }),
  cg_arabia: day('cg_arabia', {
    motion: () => 'King Rabbel of the Nabataeans is dead, the last of his line, and the governor of Syria has made his kingdom the province of Arabia. The House will vote thanks to Caesar and a statue for Palma; the Nabataean traders of Puteoli wait at its doors.',
    outcome: 'The House votes the thanks and the statue, and Arabia is a province.',
    ends: 'nabataeans',
    pro: [{ k: 'caesar', n: C.araThanks }, { k: 'regard', power: 'nabataeans', label: 'The Nabataeans\'', n: C.araThanksRegard }],
    con: [{ k: 'regard', power: 'nabataeans', label: 'The Nabataeans\'', n: C.araTraders }, { k: 'caesar', n: C.araTradersCaesar }],
  }),
  cg_parthicus: day('cg_parthicus', {
    motion: () => 'Caesar writes from the Ocean beyond Ctesiphon, naming peoples no one in the House can pronounce, and the consul will move this month that he may triumph as often as he wishes.',
    outcome: 'The Senate votes Caesar as many triumphs as he wishes, and an arch in his forum.',
    pro: [{ k: 'caesar', n: C.parVote }],
    con: [{ k: 'dig', n: C.parHoldDig }, { k: 'man', keys: ['hadrian'], name: 'Hadrian', n: C.parHoldHadrian }, rk(C.parHold, C.parRisk, C.parMore)],
  }),
  cg_euphrates: day('cg_euphrates', {
    motion: () => 'Caesar has come to Rome at last, and his first business in the House is the East: Trajan\'s provinces beyond the Euphrates are to be given up. The fathers will hear him this month, and four consulars who said too much are dead this spring.',
    outcome: 'The House approves, and the provinces beyond the Euphrates are given up.',
    pro: [{ k: 'caesar', n: C.eupPraise }, { k: 'regard', power: 'parthia', label: 'Parthia\'s', n: C.eupPraiseRegard }],
    con: [{ k: 'dig', n: C.eupBloodDig }, rk(C.eupBlood, C.eupRisk, C.eupMore)],
  }),
  cg_dacia: day('cg_dacia', {
    motion: () => 'Caesar writes from the Danube that Trajan\'s Dacia cannot be held: the legions and the townsfolk are to be brought back over the river and settled in Moesia. The letter will be read in the Curia this month.',
    outcome: 'The House votes as Caesar wishes, and Trajan\'s Dacia is given up.',
    pro: [{ k: 'caesar', n: C.dacPraise }, { k: 'att', power: 'goths', label: 'The Goths\'', n: C.dacPraiseAtt }],
    con: [{ k: 'dig', n: C.dacAgainstDig }, rk(C.dacAgainst, C.dacRisk, C.dacMore)],
  }),
  cg_probus: day('cg_probus', {
    motion: () => 'Caesar writes from Gaul that nine German kings have lain at his feet, and asks the fathers to decree thanksgivings. The letter will be read in the Curia this month.',
    outcome: 'The House decrees thanksgivings, and the crowns are carried up to the Capitol.',
    pro: [{ k: 'caesar', n: C.proThanks }, { k: 'pop', n: C.proThanksPop }],
    con: [{ k: 'regard', power: 'germans', label: 'The Germans\'', n: C.proKings }, { k: 'caesar', n: C.proKingsCaesar }],
  }),
  cg_goths: day('cg_goths', {
    motion: () => 'Caesar\'s army has beaten the Goths, nearly a hundred thousand of them have died of hunger and cold, and King Ariaric has given hostages. The House will vote thanksgivings this month and hear the terms of the treaty.',
    outcome: 'The House gives thanks, and the Goths are bound by treaty to the line of the Danube.',
    pro: [{ k: 'caesar', n: C.gotThanks }, { k: 'regard', power: 'goths', label: 'The Goths\'', n: C.gotThanksRegard }],
    con: [{ k: 'dig', n: C.gotDeadDig }, { k: 'regard', power: 'goths', label: 'The Goths\'', n: C.gotDead }, { k: 'caesar', n: C.gotDeadCaesar }],
  }),
  cg_sarmatians: day('cg_sarmatians', {
    motion: () => 'Caesar has taken in the Sarmatian masters driven out by their slaves, more than three hundred thousand of them, to be settled in Thrace, Scythia, Macedonia and Italy. The House will hear his letter this month.',
    outcome: 'The House votes as Caesar wishes, and the Sarmatians go to their new fields.',
    pro: [{ k: 'caesar', n: C.sarMercy }],
    con: [{ k: 'dig', n: C.sarAgainstDig }, { k: 'pop', n: C.sarAgainstPop }, rk(C.sarAgainst, C.sarRisk, C.sarMore)],
  }),
});
Object.assign(EVENTS, EV);
