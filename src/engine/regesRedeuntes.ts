// The prince met in Rome comes back a king (Round 439; consultant review 33, proposal 3). Rome kept kings' sons as
// hostages and guests, sent them out to their thrones, and saw some of them come back as kings. Each day below comes
// once in a game, in its year, while its people stand and its Caesar reigns: to the player as a scene where he can be
// there (in Rome, in his seat in the House, on a post in the province beside the river, or in Caesar's company), to a
// senator away from Rome as a friend's letter, and to anyone else as a line. The man is written into the house's record
// of the world (engine/exteri.ts), and an echo some years on finds him there: it greets the man who knew him, or his
// heir, and a man the house slighted remembers it. Money lent for his journey is repaid or not, at the odds the choice
// showed. A prince raised in the house (engine/regii.ts) has his leaving and his letter told there, so his day here
// passes that house by; the echoes find him all the same.
// - 73 BC: the two sons of King Antiochus X and Queen Selene go home from Rome without the hearing they came for on
//   their mother's claim to Egypt, the elder, Antiochus, by Sicily, where Verres takes the candelabrum of jewels they
//   had brought for Jupiter's temple on the Capitol and orders him out of the province (Cicero, Verrines 2.4.61–71).
//   Their day is engine/romeVisitors.ts vis_syrians, which writes Antiochus into the house's record and keeps what the
//   house did as this module reads it (sflags rrDid_antiochus, flags rrLoan_antiochus); the echoes here follow him to
//   Verres' trial in 70 BC and to the throne of Syria, where Lucullus set him in 69 BC and Pompey would not keep him
//   (Appian, Syrian Wars 49, 70; Justin 40.2).
// - 25 BC: Juba, son of the last king of Numidia, carried as a baby in Caesar's African triumph and raised in Rome
//   (Plutarch, Caesar 55.2), is given the kingdoms of Bocchus and Bogud and part of the Gaetulians (Dio 53.26.2), and
//   Antony's daughter Cleopatra Selene, raised by Octavia, for his queen (Plutarch, Antony 87.1; Dio 51.15.6); he renamed
//   Iol Caesarea (Strabo 17.3.12), and the citrus-wood of the Atlas was the dearest timber in Rome (Pliny, Natural
//   History 13.91–95). The year of the wedding is not known: the game sets it as he goes.
// - AD 8: the Parthian nobles ask Augustus for Vonones, Phraates' eldest son, a hostage in Rome (Res Gestae 32–33;
//   Strabo 16.1.28); they soon despise him for his litter, his Greek friends and his scorn of their hunts and feasts, and
//   call in Artabanus, who drives him out to Armenia (Tacitus, Annals 2.1–4); trying to escape Rome's keeping, he is
//   killed at the river Pyramus in AD 19 (Annals 2.58, 2.68). The year he went is about AD 8, as the data dates his reign.
// - AD 49: the Parthian envoys ask Claudius for Meherdates, Vonones' son, a hostage in Rome; Claudius commends him to
//   them in the House as "a son of the city", and Gaius Cassius takes him to the Euphrates; he lingers at Edessa, is
//   beaten by Gotarzes, and lives on with his ears cut off (Tacitus, Annals 12.10–14).
// - AD 75: King Agrippa, raised at Claudius' court (Josephus, Antiquities 19.360–362), comes back to Rome with his
//   sister Berenice and is given a praetor's rank; she lives on the Palatine with Titus, and the Cynics who denounce them
//   in the theatre are flogged or beheaded (Dio 66.15.3–5). Titus sends her away when he reigns (Suetonius, Titus 7.1–2).
// - AD 116: at Ctesiphon Trajan crowns Parthamaspates king of the Parthians from a high platform (Dio 68.30.3); when the
//   Parthians will not have him, Hadrian makes him king of the peoples next to the province (Historia Augusta, Hadrian
//   5.4). Only in a game where Trajan took Ctesiphon (data/histwars.ts parthia2).
// - AD 140: Pharasmanes of Iberia, who would not come when Hadrian called the kings of the East, comes to Rome with his
//   wife and son, sacrifices on the Capitol and is given a statue on horseback in the temple of Bellona (Dio 69.15.3),
//   and shows Antoninus more deference than he showed Hadrian (Historia Augusta, Antoninus Pius 9.6). Dio's epitome tells
//   the visit under Hadrian and the Historia Augusta under Antoninus: the year is a guess, early in Antoninus' reign,
//   while the data keeps Pharasmanes on his throne.
// - AD 287: Tiridates, son of King Khosrov of Armenia, raised in the Roman empire after his father's murder, is given an
//   army to take back his father's throne (Agathangelos 34–46; Movses Khorenatsi 2.76–82). The year is disputed: AD 287
//   by the old reckoning, which the data follows, or after Galerius' victory of AD 298.
// - AD 332: King Ariaric gives his own son among the hostages of Constantine's peace (Origo Constantini 31, the
//   Anonymus Valesianus). The game calls him Aoric, a king Jordanes names after Ariaric (Getica 112): that he was the
//   hostage is a modern guess, and so is the year he went home, which the game sets at AD 337.
import type { Exterus, GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { foreignOf, rulerNow } from './foreignState';
import { reigningPrinceps } from './court';
import { isAmicus } from './amicusCaesaris';
import { caesarName } from './convivaCaesar';
import { exterus, knowExterus, noteExterus } from './exteri';
import { addOpinion, age, log, player, rankOf, shortName } from './util';
import { chance, clamp } from './rng';
import { cannotGive } from './house';
import { ofStanding } from './station';
import * as fx from './effects';

const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const den = (n: number): string => `${n.toLocaleString('en-US')} denarii`;
const cap = (t: string) => t.replace(/^./, (x) => x.toUpperCase());
const joinHint = (...parts: string[]) => cap(parts.filter(Boolean).join('; ')) || 'Nothing changes';

/** Where the player must be to see the day: in Rome, in his seat in the House, or in Caesar's company (or on a post in
 *  one of the day's provinces). */
export type Where = 'rome' | 'house' | 'company';

export interface Reditus {
  id: string;
  year: number;
  /** the month it happens (0 January … 11 December) */
  month: number;
  /** the people he belongs to (a key of POWER_DEFS) and the name his record is kept under (engine/exteri.ts) */
  power: string;
  name: string;
  /** a court that must stand that year (not gone), and the king who must reign there, where the data names him */
  court?: string;
  ruler?: string;
  /** the Caesars (`hist` keys) one of whom must reign; absent: any Caesar but the player (none in the Republic) */
  caesar?: string[];
  /** the day needs a reigning Caesar who is not the player, whoever he is */
  anyCaesar?: boolean;
  /** what else must be true in this game's history */
  needs?: (s: GameState) => boolean;
  who: Where;
  /** provinces whose governor, commander or staff may come from his post (for a day in Caesar's company) */
  provinces?: string[];
  /** a senator living in the New Rome is at Caesar's court for it */
  newRome?: boolean;
  /** the line everyone else hears, or the friend's letter tells */
  away: string;
}

/** The odds and effects (the hints read these). */
export const RR = {
  minAge: 25, favour: 20, friendMin: 20,
  // Antiochus, 73 BC
  // (their day is engine/romeVisitors.ts vis_syrians, whose loan and warning these settle)
  anBack: 6_000, anPay: 0.6, anWarnDig: 3,
  // Juba, 25 BC
  juGift: 2_000, juGiftCaesar: 2, juGiftRegard: 8, juTableDig: 2,
  juBooks: 1_000, juBooksDig: 1, juBooksRegard: 5, juLetterDig: 1,
  juAgainstDig: 2, juAgainstCaesar: -5, juAgainstRegard: -8,
  // Vonones, AD 8
  voDropRegard: 6, voKeepCaesar: 3, voKeepRegard: -4,
  voLoan: 5_000, voBack: 7_500, voPay: 0.5,
  // Meherdates, AD 49
  meForCaesar: 5, meForRegard: -5,
  meAgainstDig: 2, meAgainstCaesar: -6, meAgainstRegard: 5,
  meHasteDig: 1,
  // Agrippa, AD 75
  agVoteCaesar: 4, agGift: 2_000, agGiftTitus: 5,
  agCynicPop: 3, agCynicOdds: 0.3, agCynicTitus: -8,
  // Parthamaspates, AD 116
  paLoan: 5_000, paBack: 7_500, paPay: 0.4,
  paAgainstDig: 2, paAgainstCaesar: -6, paAgainstRegard: 5,
  paCheerCaesar: 3, paCheerRegard: -5,
  // Pharasmanes, AD 140
  phVoteCaesar: 3, phVoteRegard: 6, phLodge: 3_000, phLodgeRegard: 10,
  phCloakDig: 1, phCloakCaesar: -4, phCloakRegard: -8,
  // Tiridates, AD 287
  tiLoan: 5_000, tiBack: 8_000, tiPay: 0.6,
  tiArmyDc: 14, tiArmyCaesar: 4, tiArmyRegard: 8, tiArmyFail: -2,
  tiAgainstCaesar: -4, tiAgainstRegard: -10, tiAgainstPersia: 5,
  // Aoric, AD 332 (born about AD 314: a guess, a young man when he was given)
  aoBorn: 314, aoLodge: 3_000, aoLodgeCaesar: 3, aoLodgeRegard: 8, aoHomeRegard: 5,
  aoRomanCaesar: 3, aoRomanRegard: -3, aoGothCaesar: -2, aoGothRegard: 6,
  aoGuardCaesar: 2, aoGuardRegard: -8,
} as const;
const R = RR;

export const REDITUS: Reditus[] = [
  // Dio 53.26.2; Plutarch, Caesar 55.2, Antony 87.1
  { id: 'rr_juba', year: -25, month: 5, power: 'mauri', name: 'Juba II', court: 'mauri', ruler: 'Juba II', caesar: ['octavian'], who: 'rome',
    away: 'Augustus has given Juba, son of the last king of Numidia, who grew up in Rome, the kingdoms of Bocchus and Bogud and a part of the Gaetulians, and Octavia has given him Antony\'s daughter Cleopatra Selene for his queen. They sail for Mauretania this summer.' },
  // Tacitus, Annals 2.1–2; Res Gestae 33
  { id: 'rr_vonones', year: 8, month: 3, power: 'parthia', name: 'Vonones I', court: 'parthia', ruler: 'Vonones I', caesar: ['octavian'], who: 'rome',
    away: 'The Parthian nobles have asked Augustus for Vonones, son of King Phraates, who has lived in Rome as a hostage since he was a boy, and Augustus has sent him east loaded with gifts to be their king.' },
  // Tacitus, Annals 12.10–11
  { id: 'rr_meherdates', year: 49, month: 3, power: 'parthia', name: 'Meherdates', court: 'parthia', ruler: 'Gotarzes II', caesar: ['claudius_e'], who: 'house',
    away: 'The Parthian nobles have asked Claudius for Meherdates, son of Vonones, a hostage in Rome all his life, to be their king against Gotarzes. Claudius commended him to the envoys in the House as a son of the city, and Gaius Cassius, governor of Syria, is to take him to the Euphrates.' },
  // Dio 66.15.3–5; Josephus, Antiquities 19.360–362
  { id: 'rr_agrippa', year: 75, month: 4, power: 'judaea', name: 'Agrippa II', caesar: ['vespasian'], who: 'rome', needs: (s) => !fallen(s, 'titus'),
    away: 'King Agrippa, who grew up at Claudius\' court, has come back to Rome with his sister Queen Berenice and been given a praetor\'s rank. Berenice lives on the Palatine with Titus, and a Cynic who denounced the pair of them in the theatre has been flogged.' },
  // Dio 68.30: at Babylon Trajan heard the country had risen behind him, and crowned Parthamaspates when he came back to
  // Ctesiphon, so the coronation comes after comes_babylon and before Hatra (data/itinera.ts)
  { id: 'rr_parthamaspates', year: 116, month: 9, power: 'parthia', name: 'Parthamaspates', court: 'parthia', caesar: ['trajan_f'], who: 'company', provinces: ['syria', 'cilicia'],
    needs: (s) => s.sflags.hwc_parthia2_ctesiphon === 'won',
    away: 'At Ctesiphon, Trajan has set the diadem on the head of Parthamaspates, a prince of the Arsacid house who fought on Rome\'s side, and named him king of the Parthians, while the towns of Mesopotamia rise behind the army.' },
  // Dio 69.15.3; Historia Augusta, Antoninus Pius 9.6 (the year is guessed)
  { id: 'rr_pharasmanes', year: 140, month: 4, power: 'caucasus', name: 'Pharasmanes II', court: 'caucasus', ruler: 'Pharasmanes II', caesar: ['antoninus'], who: 'rome',
    away: 'King Pharasmanes of Iberia, who would not come when Hadrian called the kings of the East, has come to Rome with his wife and his son, sacrificed on the Capitol and been given a statue on horseback in the temple of Bellona. He shows Antoninus more deference than he ever showed Hadrian.' },
  // Agathangelos 34–46; Movses Khorenatsi 2.76–82 (AD 287 or 298)
  { id: 'rr_tiridates', year: 287, month: 3, power: 'armenia', name: 'Tiridates III', court: 'armenia', ruler: 'Tiridates III', anyCaesar: true, who: 'company', provinces: ['syria', 'cilicia'],
    away: 'Tiridates, son of the murdered King Khosrov of Armenia, who grew up among the Romans, has been given an army by Caesar, and rides east to take back his father\'s throne from the Persians.' },
  // Origo Constantini 31 (his name and his years are guessed)
  { id: 'rr_aoric', year: 332, month: 6, power: 'goths', name: 'Aoric', court: 'goths', anyCaesar: true, who: 'company', newRome: true,
    away: 'King Ariaric\'s son has come to Caesar\'s court among the Gothic hostages, to be kept in comfort under Roman eyes, as Rome has always kept kings\' sons.' },
];

const byId = (id: string): Reditus => REDITUS.find((r) => r.id === id)!;

/** The days a first life from a start can reach: a man of sixteen in the start year lives to sixty or so. */
export const LIFE_YEARS = 44;
export const reditusInLife = (start: number): Reditus[] => REDITUS.filter((r) => r.year >= start && r.year <= start + LIFE_YEARS);

// ————— who is there —————

/** A famous man the day needs is known to be dead (a man the game never brought on does not stop it). */
function fallen(s: GameState, key: string): boolean {
  const men = Object.values(s.people).filter((p) => p.hist === key);
  return men.length > 0 && !men.some((p) => p.alive);
}

/** The day can happen this year: its court stands with its king, its Caesar reigns (never the player himself), and
 *  whatever else it needs is true. */
export function holds(s: GameState, r: Reditus): boolean {
  if (r.court) {
    const def = POWER_DEFS[r.court];
    if (!def || !powerExists(def, s.year) || s.foreign?.[r.court]?.gone) return false;
    if (r.ruler && rulerNow(s, r.court) !== r.ruler) return false;
  }
  if (r.needs && !r.needs(s)) return false;
  if (r.caesar || r.anyCaesar) {
    const pr = reigningPrinceps(s);
    if (!pr) return false;
    if (r.caesar && !(pr.hist && r.caesar.includes(pr.hist))) return false;
  }
  return true;
}

const newRome = (s: GameState): boolean => s.sflags.novaRoma === 'went' && s.year >= 330;
const city = (s: GameState): string => (newRome(s) ? 'the New Rome' : 'Rome');

/** In Caesar's company: on a post in one of the day's provinces, or (for the court) a senator living in the New Rome,
 *  or a senator of 25 or more whom Caesar regards well (opinion 20 or more, or his friendship) and no post holds. */
function inCompany(s: GameState, r: Reditus): boolean {
  const p = s.player;
  const posts = [p.command?.province, p.staffPost?.province, p.post?.province].filter((x): x is string => !!x);
  if (r.provinces && posts.some((x) => r.provinces!.includes(x))) return true;
  if (p.command || p.staffPost || p.post) return false;
  const pc = player(s);
  if (rankOf(s, pc) < 2) return false;
  if (r.newRome && newRome(s) && p.inRome) return true;
  if (age(s, pc) < R.minAge) return false;
  const pr = reigningPrinceps(s);
  return !!pr && (pr.opinion >= R.favour || isAmicus(s));
}

/** The player can be there: alive, not in exile, not Caesar, and where the day needs him. */
export function present(s: GameState, r: Reditus): boolean {
  const pc = player(s);
  if (!pc.alive || pc.exiled || s.princepsId === s.playerId) return false;
  if (r.who === 'company') return inCompany(s, r);
  if (r.who === 'house') return s.player.inRome && pc.senator;
  return s.player.inRome;
}

/** On a post in one of the day's provinces (the scene meets him on his road). */
const onPostThere = (s: GameState, r: Reditus): boolean => !!r.provinces && [s.player.command?.province, s.player.staffPost?.province, s.player.post?.province].some((x) => !!x && r.provinces!.includes(x));

const stillOn = (id: string) => (s: GameState): boolean => holds(s, byId(id)) && present(s, byId(id));

// ————— the man who knew him —————

/** The head of the house who did a thing, as the present head speaks of him: you, your father, your grandfather, or a
 *  kinsman by name. */
export interface Knew { who: string; Who: string; whose: string }
function whoOf(s: GameState, id?: string): Knew {
  if (!id || id === s.playerId) return { who: 'you', Who: 'You', whose: 'your' };
  const p = s.people[id];
  const heir = s.people[s.playerId];
  let who = p ? `${shortName(p)} of your house` : 'the head of your house before you';
  if (p && heir?.fatherId === p.id) who = 'your father';
  else if (p && heir?.fatherId && s.people[heir.fatherId]?.fatherId === p.id) who = 'your grandfather';
  return { who, Who: cap(who), whose: who === 'you' ? 'your' : `${who}'s` };
}

/** What the house did on the day, kept as "choice|personId" for the echoes. */
const did = (s: GameState, id: string, choice: string): void => { s.sflags[`rrDid_${id}`] = `${choice}|${s.playerId}`; };
function doneOf(s: GameState, id: string): { choice: string; k: Knew } | undefined {
  const [choice, pid] = (s.sflags[`rrDid_${id}`] ?? '').split('|');
  return choice ? { choice, k: whoOf(s, pid) } : undefined;
}

/** A line of his record says the house slighted him. */
const SLIGHT = /went into the arena on your word|was asked about his gold cloaks|remembers who would have kept him/;
const slighted = (x?: Exterus): boolean => !!x && x.notes.some((n) => SLIGHT.test(n.t));
const WARM = /you spoke for gifts|you spoke for him/;

/** What a man already in the house's record says to it on his day (or, away, what the house hears of him). */
function known(s: GameState, r: Reditus, here: boolean): string {
  if (r.id === 'rr_agrippa') {
    const f = exterus(s, 'judaea', 'Agrippa I');
    if (f?.role === 'prince') return here ? ' His father, the elder Agrippa, grew up in your house, and the king greets you as a friend of his family.' : ' His father, the elder Agrippa, grew up in your house.';
  }
  if (r.id === 'rr_pharasmanes') {
    const x = exterus(s, 'caucasus', 'Pharasmanes II');
    if (!x) return '';
    const k = whoOf(s, x.by);
    if (slighted(x)) return here ? ` He has not forgotten that his gold cloaks went into the arena on ${k.whose} word, and his eyes find you across the hall.` : ` He has not forgotten that his gold cloaks went into the arena on ${k.whose} word.`;
    if (x.notes.some((n) => WARM.test(n.t))) return ` He remembers that ${k.who} spoke for him in Cappadocia${here ? ', and greets you by name' : ''}.`;
  }
  return '';
}

// ————— the words and the effects —————

/** Caesar as the scenes name him (Constantine and Diocletian too, whom the dinner table never needed). */
function caesarOf(s: GameState): { pr?: Person; name: string } {
  const pr = reigningPrinceps(s);
  const name = pr?.hist === 'constantine' ? 'Constantine' : pr?.hist === 'diocletian' || pr?.hist === 'diocletian_r' ? 'Diocletian' : caesarName(s, pr);
  return { pr, name };
}
const poss = (name: string) => (name.endsWith('s') ? `${name}'` : `${name}'s`);
function caesarOp(s: GameState, d: number): string {
  const { pr, name } = caesarOf(s);
  if (!pr || d === 0) return '';
  const before = pr.opinion;
  addOpinion(pr, d, 'what you did when a king went out from Rome');
  return `${poss(name)} opinion of you ${sg(pr.opinion - before)}`;
}
const caesarHint = (s: GameState, d: number): string => `${poss(caesarOf(s).name)} opinion of you ${sg(d)}`;

/** Titus, Caesar's son, whose Berenice is the talk of Rome in AD 75. */
const titusOf = (s: GameState): Person | undefined => Object.values(s.people).find((p) => p.hist === 'titus' && p.alive);
function titusOp(s: GameState, d: number): string {
  const t = titusOf(s);
  if (!t || d === 0) return '';
  const before = t.opinion;
  addOpinion(t, d, 'what you did when Berenice came to Rome');
  return `Titus' opinion of you ${sg(t.opinion - before)}`;
}
const titusHint = (s: GameState, d: number): string => (titusOf(s) ? `Titus' opinion of you ${sg(d)}` : '');

/** The courts whose regard the days move, as the scenes name them. */
const COURT: Record<string, string> = {
  seleucids: 'the Syrian court', ptolemies: 'the Egyptian court', mauri: 'the Moorish court', parthia: 'the Parthian court',
  caucasus: 'the Iberian court', armenia: 'the Armenian court', persia: 'the Persian court', goths: 'the Goths',
};
const standing = (s: GameState, power: string): boolean => {
  const def = POWER_DEFS[power];
  return !!def && powerExists(def, s.year) && !s.foreign?.[power]?.gone;
};
/** A court's regard for you moves, while its people stand: the words, with the value before and after. */
function regard(s: GameState, power: string, d: number): string {
  if (!standing(s, power) || d === 0) return '';
  const f = foreignOf(s, power);
  const before = Math.round(f.you ?? 0);
  f.you = clamp(before + d, -100, 100);
  const label = COURT[power] ?? 'the court';
  return `${cap(poss(label))} regard for you ${sg(f.you - before)} (${num(before)} → ${num(f.you)})`;
}
function regardHint(s: GameState, power: string, d: number): string {
  if (!standing(s, power) || d === 0) return '';
  const now = Math.round(s.foreign?.[power]?.you ?? 0);
  return `${poss(COURT[power] ?? 'the court')} regard for you ${sg(d)} (${num(now)} → ${num(clamp(now + d, -100, 100))})`;
}

/** Write him into the house's record (or add to it): the role he is known by and what passed on his day. */
const meet = (s: GameState, r: Reditus, note: string, role: Exterus['role'] = 'king'): Exterus => knowExterus(s, r.power, r.name, role, { note });

/** Lend him money for his journey: the money goes, and the echo settles it (flags.rrLoan_<id> holds the sum). */
function lend(s: GameState, id: string, sum: number): string {
  s.flags[`rrLoan_${id}`] = sum;
  return fx.money(s, -sum);
}
const cost = (sum: number) => `−${den(sum)}`;
const loanHint = (sum: number, back: number, p: number, when: string) => `${cost(sum)}; he swears to repay ${den(back)}: a ${pct(p)} chance he does, ${when}`;

/** Pharasmanes, slighted by the house in Cappadocia, gives back half the regard any kindness earns. */
const phGain = (s: GameState, d: number): number => (slighted(exterus(s, 'caucasus', 'Pharasmanes II')) ? Math.round(d / 2) : d);
const phNote = (s: GameState): string => (slighted(exterus(s, 'caucasus', 'Pharasmanes II')) ? ' (halved: he remembers the gold cloaks)' : '');

const senatorBlock = (s: GameState): string | null => (player(s).senator && s.player.inRome ? null : 'Only a senator in his seat votes in the House.');

const jub = byId('rr_juba');
const von = byId('rr_vonones');
const meh = byId('rr_meherdates');
const agr = byId('rr_agrippa');
const pms = byId('rr_parthamaspates');
const phr = byId('rr_pharasmanes');
const tir = byId('rr_tiridates');
const aor = byId('rr_aoric');

const EV: Record<string, EventDef> = {
  rr_juba: {
    id: 'rr_juba', image: '⛵', title: () => 'A King for Mauretania', valid: stillOn('rr_juba'),
    text: () => 'Juba was a baby when he was carried in Caesar\'s African triumph behind the spoils of his father\'s kingdom. He grew up in Rome, and has turned out the most learned young man in it: he writes histories in Greek, and he has ridden in Augustus\' wars. Now Augustus has written from Spain to give him a kingdom of his own: the lands of Bocchus and Bogud in Mauretania, and a part of the Gaetulians. Octavia gives him for his queen Cleopatra Selene, the daughter of Antony and Cleopatra, who grew up in her house.\n\nHalf of Rome comes to the house where the young pair are packing for Africa.',
    options: [
      { label: 'Send the bride a wedding gift.', blocked: (s) => cannotGive(s, R.juGift), hint: (s) => joinHint(cost(R.juGift), caesarHint(s, R.juGiftCaesar), regardHint(s, 'mauri', R.juGiftRegard), `in two years, if he still reigns, Dignitas ${sg(R.juTableDig)} when the queen's thanks come`),
        effect: (s) => {
          meet(s, jub, 'went out from Rome to his throne and parted from you with your gift');
          did(s, 'juba', 'gift');
          return fx.join('You send a necklace of Red Sea pearls to Octavia\'s house for the bride. Octavia sends her thanks, and her brother hears of it', fx.money(s, -R.juGift), caesarOp(s, R.juGiftCaesar), regard(s, 'mauri', R.juGiftRegard));
        } },
      { label: 'Give him books for the library he means to build.', hint: (s) => joinHint(cost(R.juBooks), `Dignitas ${sg(R.juBooksDig)}`, regardHint(s, 'mauri', R.juBooksRegard), `in two years, if he still reigns, Dignitas ${sg(R.juLetterDig)} when his letter comes`),
        effect: (s) => {
          meet(s, jub, 'went out from Rome to his throne with books from your house for his library');
          did(s, 'juba', 'books');
          return fx.join('You send him a case of Greek histories copied in your own house. He writes back the same day, in Greek, to say he will read them on the ship', fx.money(s, -R.juBooks), fx.dignitas(s, R.juBooksDig), regard(s, 'mauri', R.juBooksRegard));
        } },
      { label: 'Say what many think: Antony\'s daughter should wear no crown.', hint: (s) => joinHint(`Dignitas ${sg(R.juAgainstDig)}`, caesarHint(s, R.juAgainstCaesar), regardHint(s, 'mauri', R.juAgainstRegard)),
        effect: (s) => {
          meet(s, jub, 'went out from Rome to his throne; heard you say Antony\'s daughter should wear no crown');
          did(s, 'juba', 'against');
          return fx.join('Men who fought at Actium nod over their wine. It reaches Octavia, and Octavia\'s brother, and the young king', fx.dignitas(s, R.juAgainstDig), caesarOp(s, R.juAgainstCaesar), regard(s, 'mauri', R.juAgainstRegard));
        } },
      { label: 'Watch the ship go from the quay at Ostia.', hint: () => 'Nothing changes',
        effect: (s) => { meet(s, jub, 'went out from Rome to his throne'); did(s, 'juba', 'none'); return 'The ship goes down the river with the tide, and the crowd on the quay cheers the queen more than the king.'; } },
    ],
  },

  rr_vonones: {
    id: 'rr_vonones', image: '🐎', title: () => 'A King for the Parthians', valid: stillOn('rr_vonones'),
    text: () => 'Envoys of the Parthian nobles are in Rome. King Phraates is dead, and the kings who followed him have been killed in their turn; the nobles have asked Augustus for Phraates\' eldest son, Vonones, whom his father sent to Rome as a hostage long ago. Augustus counts it an honour to Rome, and sends him off loaded with gifts.\n\nVonones has lived in Rome since he was a boy. He goes about the city in a litter, keeps Greek friends at his table, hunts seldom and cares little for horses. The envoys watch all this, and say nothing.',
    options: [
      { label: 'Tell him to leave his litter and his Greeks behind.', hint: (s) => joinHint(regardHint(s, 'parthia', R.voDropRegard)),
        effect: (s) => {
          meet(s, von, 'went out from Rome to be King of Kings; was told by your house to leave his Roman ways behind');
          did(s, 'vonones', 'drop');
          return fx.join('He laughs, and says a king may ride as he pleases. But the envoys heard you, and they remember the Roman who knew what Parthians are', regard(s, 'parthia', R.voDropRegard));
        } },
      { label: 'Tell him Rome\'s ways are his strength.', hint: (s) => joinHint(caesarHint(s, R.voKeepCaesar), regardHint(s, 'parthia', R.voKeepRegard)),
        effect: (s) => {
          meet(s, von, 'went out from Rome to be King of Kings; was told by your house that Rome\'s ways were his strength');
          did(s, 'vonones', 'keep');
          return fx.join('Augustus, who chose him for those ways, hears that you said so. The envoys hear it too', caesarOp(s, R.voKeepCaesar), regard(s, 'parthia', R.voKeepRegard));
        } },
      { label: 'Lend him money for the journey.', hint: () => loanHint(R.voLoan, R.voBack, R.voPay, 'while he keeps a throne'),
        effect: (s) => {
          meet(s, von, 'went out from Rome to be King of Kings; you lent him what he asked for his journey');
          did(s, 'vonones', 'loan');
          return fx.join(`He takes it graciously, as kings take everything, and writes you a note for ${den(R.voBack)} under his new seal`, lend(s, 'vonones', R.voLoan));
        } },
      { label: 'Watch the envoys take him.', hint: () => 'Nothing changes',
        effect: (s) => { meet(s, von, 'went out from Rome to be King of Kings'); did(s, 'vonones', 'none'); return 'The litter goes down the Appian Way with the envoys riding behind it.'; } },
    ],
  },

  rr_meherdates: {
    id: 'rr_meherdates', image: '🏛', title: () => 'A Son of the City', valid: stillOn('rr_meherdates'),
    text: () => 'Envoys of the Parthian nobles stand in the House. They have had enough of King Gotarzes, who has killed his brothers and his kinsmen one after another, and they ask Caesar for Meherdates, son of Vonones and grandson of King Phraates, who has lived in Rome as a hostage all his life.\n\nClaudius speaks of the greatness of Rome and the homage of Parthia, and likens himself to Augustus, from whom the Parthians also asked a king. He tells the young man to think of himself not as a master among slaves but as a ruler among citizens, and to practise the mercy and justice that barbarians know too little of. Then he turns to the envoys and commends to them a son of the city, whose restraint Rome has tested. Gaius Cassius, governor of Syria, is to take him to the Euphrates.',
    options: [
      { label: 'Rise after Caesar and praise the son of the city.', hint: (s) => joinHint(caesarHint(s, R.meForCaesar), regardHint(s, 'parthia', R.meForRegard)),
        effect: (s) => {
          meet(s, meh, 'went out from Rome to claim his throne; you spoke for him in the House');
          did(s, 'meherdates', 'for');
          return fx.join('Claudius beams at you over the heads of the envoys. In Parthia, King Gotarzes will hear who spoke', caesarOp(s, R.meForCaesar), regard(s, 'parthia', R.meForRegard));
        } },
      { label: 'Remind the House what the Parthians did to his father.', hint: (s) => joinHint(`Dignitas ${sg(R.meAgainstDig)}`, caesarHint(s, R.meAgainstCaesar), regardHint(s, 'parthia', R.meAgainstRegard)),
        effect: (s) => {
          meet(s, meh, 'went out from Rome to claim his throne; heard you tell the House the Parthians would not keep him');
          did(s, 'meherdates', 'against');
          return fx.join('The House goes quiet: Vonones, raised in Rome, lasted four years among them. Caesar\'s freedmen remember your name, and so, in time, does Gotarzes', fx.dignitas(s, R.meAgainstDig), caesarOp(s, R.meAgainstCaesar), regard(s, 'parthia', R.meAgainstRegard));
        } },
      { label: 'Tell him to march for the Tigris and not stop.', hint: () => `Dignitas ${sg(R.meHasteDig)}`,
        effect: (s) => {
          meet(s, meh, 'went out from Rome to claim his throne; was told by your house to march without stopping');
          did(s, 'meherdates', 'haste');
          return fx.join('He nods, as young men nod at advice. Cassius will tell him the same at the Euphrates: the zeal of barbarians is hot, and soon cools', fx.dignitas(s, R.meHasteDig));
        } },
      { label: 'Keep your seat.', hint: () => 'Nothing changes',
        effect: (s) => { meet(s, meh, 'went out from Rome to claim his throne'); did(s, 'meherdates', 'none'); return 'The House votes Caesar its thanks, and the envoys bow their way out with their king.'; } },
    ],
  },

  rr_agrippa: {
    id: 'rr_agrippa', image: '🎭', title: () => 'The King and the Queen', valid: stillOn('rr_agrippa'),
    text: (s) => `King Agrippa has come back to Rome, and his sister Queen Berenice with him. He grew up here, at Claudius' court, where he was kept when his father died because he was thought too young to rule; he holds lands now in Galilee and beyond the Jordan, and he stood by Titus through the Jewish war. Caesar is giving him the rank of a praetor. Berenice lives on the Palatine with Titus as if she were his wife already, and Rome talks of nothing else.${known(s, agr, true)}\n\nIn the theatre a Cynic called Diogenes has stood up before the full benches and denounced the pair of them at length.`,
    options: [
      { label: 'Vote him a praetor\'s insignia in the House.', blocked: senatorBlock, hint: (s) => joinHint(caesarHint(s, R.agVoteCaesar)),
        effect: (s) => {
          meet(s, agr, 'came back to Rome a king; you spoke for his honours in the House');
          did(s, 'agrippa', 'vote');
          return fx.join('The motion passes without a voice against it, and the king thanks you on the steps', caesarOp(s, R.agVoteCaesar));
        } },
      { label: 'Call on the king and the queen with a gift.', blocked: (s) => (ofStanding(s) ? cannotGive(s, R.agGift) : 'The queen\'s ushers do not know your name, and there are forty men before you who have one.'), hint: (s) => joinHint(cost(R.agGift), titusHint(s, R.agGiftTitus)),
        effect: (s) => {
          meet(s, agr, 'came back to Rome a king and parted from you with your gift');
          did(s, 'agrippa', 'gift');
          return fx.join('You bring the queen a cup of Corinthian bronze. Titus is in the room, and remembers who came', fx.money(s, -R.agGift), titusOp(s, R.agGiftTitus));
        } },
      { label: 'Cheer the Cynic.', hint: (s) => joinHint(`Popularity ${sg(R.agCynicPop)}`, titusOf(s) ? `a ${pct(R.agCynicOdds)} chance Titus hears your name (then ${titusHint(s, R.agCynicTitus)})` : ''),
        effect: (s) => {
          meet(s, agr, 'came back to Rome a king; you cheered the Cynic who railed at his sister');
          did(s, 'agrippa', 'cynic');
          const pop = fx.popularity(s, R.agCynicPop);
          if (titusOf(s) && fx.roll(s, R.agCynicOdds)) return fx.join('The Cynic is flogged, and the benches that cheered him are noted. Your name is on the list Titus reads', pop, titusOp(s, R.agCynicTitus));
          return fx.join('The Cynic is flogged. The crowd loved him, and loved you for cheering him, and nobody wrote your name down', pop);
        } },
      { label: 'Keep away from the Palatine.', hint: () => 'Nothing changes',
        effect: (s) => { meet(s, agr, 'came back to Rome a king'); did(s, 'agrippa', 'none'); return 'You hear it all at second hand, which in Rome is soon enough.'; } },
    ],
  },

  rr_parthamaspates: {
    id: 'rr_parthamaspates', image: '👑', title: () => 'A King Given to the Parthians', valid: stillOn('rr_parthamaspates'),
    text: () => 'On a great plain by Ctesiphon, Trajan has called together the Romans and such Parthians as are left there. From a high platform he tells them all that he has done, and then he sets the diadem on the head of Parthamaspates, a prince of the Arsacid house who has fought on Rome\'s side, and names him king of the Parthians. The coins will say it: a king given to the Parthians.\n\nYou stand among Caesar\'s companions below the platform. Behind the cheering, Mesopotamia is burning: the towns Trajan took are rising one after another.',
    options: [
      { label: 'Lend the new king money to pay his men.', hint: () => loanHint(R.paLoan, R.paBack, R.paPay, 'if he keeps a crown'),
        effect: (s) => {
          meet(s, pms, 'was crowned by Trajan at Ctesiphon; you lent him what he asked to pay his men');
          did(s, 'parthamaspates', 'loan');
          return fx.join('His men are paid for a month, and he swears by his ancestors to repay you from the treasury of Ctesiphon', lend(s, 'parthamaspates', R.paLoan));
        } },
      { label: 'Tell Caesar a king crowned by Roman hands will not last a year.', hint: (s) => joinHint(`Dignitas ${sg(R.paAgainstDig)}`, caesarHint(s, R.paAgainstCaesar), regardHint(s, 'parthia', R.paAgainstRegard)),
        effect: (s) => {
          meet(s, pms, 'was crowned by Trajan at Ctesiphon; heard you tell Caesar he would not last a year');
          did(s, 'parthamaspates', 'against');
          return fx.join('Trajan hears you out, and does not ask your opinion again this year. Older officers say you are right, quietly. Word of it reaches the Parthian court in the hills', fx.dignitas(s, R.paAgainstDig), caesarOp(s, R.paAgainstCaesar), regard(s, 'parthia', R.paAgainstRegard));
        } },
      { label: 'Cheer with the legions.', hint: (s) => joinHint(caesarHint(s, R.paCheerCaesar), regardHint(s, 'parthia', R.paCheerRegard)),
        effect: (s) => {
          meet(s, pms, 'was crowned by Trajan at Ctesiphon; you cheered with the legions');
          did(s, 'parthamaspates', 'cheer');
          return fx.join('The legions roar, and Trajan looks down and sees who roared loudest. The Parthian court in the hills hears of the Romans who cheered', caesarOp(s, R.paCheerCaesar), regard(s, 'parthia', R.paCheerRegard));
        } },
    ],
  },

  rr_pharasmanes: {
    id: 'rr_pharasmanes', image: '🗿', title: () => 'The King of Iberia in Rome', valid: stillOn('rr_pharasmanes'),
    text: (s) => `King Pharasmanes of Iberia, who would not come when Hadrian called the kings of the East to him, has come to Rome of his own accord, with his wife, his son and the leading men of Iberia. He shows ${caesarOf(s).name} more deference than he ever showed Hadrian, and Caesar is to let him sacrifice on the Capitol, give him more land, and set up his statue on horseback in the temple of Bellona. Caesar and the Senate are to watch the king's son and the Iberian lords at their exercises.${known(s, phr, true)}`,
    options: [
      { label: 'Vote him his statue and his sacrifice in the House.', blocked: senatorBlock,
        hint: (s) => joinHint(caesarHint(s, R.phVoteCaesar), `${regardHint(s, 'caucasus', phGain(s, R.phVoteRegard))}${phNote(s)}`),
        effect: (s) => {
          meet(s, phr, 'came to Rome; you spoke for his honours in the House');
          did(s, 'pharasmanes', 'vote');
          return fx.join('The House votes it all, and the king bows to the benches as if he had always meant to come', caesarOp(s, R.phVoteCaesar), regard(s, 'caucasus', phGain(s, R.phVoteRegard)));
        } },
      { label: 'Lodge his Iberian lords in your house.', hint: (s) => joinHint(cost(R.phLodge), `${regardHint(s, 'caucasus', phGain(s, R.phLodgeRegard))}${phNote(s)}`),
        effect: (s) => {
          const gain = phGain(s, R.phLodgeRegard);
          meet(s, phr, 'came to Rome, and his lords lodged in your house');
          did(s, 'pharasmanes', 'lodge');
          return fx.join('For a month your house is full of tall men in felt hats who drink your wine and ride your horses into the ground. Their king hears of it', fx.money(s, -R.phLodge), regard(s, 'caucasus', gain));
        } },
      { label: 'Ask him, at dinner, how he liked the gold cloaks.', hint: (s) => joinHint(`Dignitas ${sg(R.phCloakDig)}`, caesarHint(s, R.phCloakCaesar), regardHint(s, 'caucasus', R.phCloakRegard)),
        effect: (s) => {
          meet(s, phr, 'came to Rome, and was asked about his gold cloaks by your house');
          did(s, 'pharasmanes', 'cloaks');
          return fx.join('The young men at the end of the table laugh. Antoninus does not, and the king smiles the smile of a man who will remember', fx.dignitas(s, R.phCloakDig), caesarOp(s, R.phCloakCaesar), regard(s, 'caucasus', R.phCloakRegard));
        } },
      { label: 'Watch the Iberians at their exercises.', hint: () => 'Nothing changes',
        effect: (s) => { meet(s, phr, 'came to Rome with his wife and his son'); did(s, 'pharasmanes', 'none'); return 'The Iberians ride and throw like men born on horseback, and the king\'s son rides best of all.'; } },
    ],
  },

  rr_tiridates: {
    id: 'rr_tiridates', image: '⚔', title: () => 'The Heir of Armenia', valid: stillOn('rr_tiridates'),
    text: (s) => `Tiridates was a child when his father, King Khosrov of Armenia, was murdered and the Persians took his kingdom. He was carried to safety among the Romans and grew up in the empire, a soldier in its armies. Now ${caesarOf(s).name} has given him an army to take back his father's throne, and he rides east to Armenia with Roman soldiers behind him.\n\n${onPostThere(s, tir) ? 'He comes through your province on his way to the mountains, and calls on you.' : 'You are with Caesar when the prince comes to take his leave.'}`,
    options: [
      { label: 'Lend him money for his journey.', hint: () => loanHint(R.tiLoan, R.tiBack, R.tiPay, 'if he holds his throne'),
        effect: (s) => {
          meet(s, tir, 'rode east to take back his father\'s throne; you lent him what he asked for his journey');
          did(s, 'tiridates', 'loan');
          return fx.join(`He embraces you like a soldier and promises ${den(R.tiBack)} from his father's treasury, when he has it back`, lend(s, 'tiridates', R.tiLoan));
        } },
      { label: 'Speak for giving him a real army, not a token one.', hint: (s) => joinHint(`Oratory check (${pct(fx.checkChance(s, 'oratory', R.tiArmyDc))}): ${caesarHint(s, R.tiArmyCaesar)} and ${regardHint(s, 'armenia', R.tiArmyRegard)}`, `or Dignitas ${sg(R.tiArmyFail)}`),
        effect: (s) => {
          meet(s, tir, 'rode east to take back his father\'s throne; you spoke for his army');
          did(s, 'tiridates', 'army');
          if (fx.roll(s, fx.checkChance(s, 'oratory', R.tiArmyDc))) {
            return fx.join('Half-measures, you tell the council, are how Rome lost Armenia before. Caesar gives the prince two more cohorts and remembers who asked', caesarOp(s, R.tiArmyCaesar), regard(s, 'armenia', R.tiArmyRegard));
          }
          return fx.join('The council has counted the cost already, and does not thank you for counting it again', fx.dignitas(s, R.tiArmyFail));
        } },
      { label: 'Say Armenia is not worth a war with Persia.', hint: (s) => joinHint(caesarHint(s, R.tiAgainstCaesar), regardHint(s, 'armenia', R.tiAgainstRegard), regardHint(s, 'persia', R.tiAgainstPersia)),
        effect: (s) => {
          meet(s, tir, 'rode east to take back his father\'s throne; heard you say Armenia was not worth a war');
          did(s, 'tiridates', 'against');
          return fx.join('Caesar has made up his mind, and does not like to hear it unmade. The prince hears what you said, and so, in time, do the Persians', caesarOp(s, R.tiAgainstCaesar), regard(s, 'armenia', R.tiAgainstRegard), regard(s, 'persia', R.tiAgainstPersia));
        } },
      { label: 'Wish him well, and keep out of it.', hint: () => 'Nothing changes',
        effect: (s) => { meet(s, tir, 'rode east to take back his father\'s throne'); did(s, 'tiridates', 'none'); return 'He rides out at dawn with the eagles ahead of him.'; } },
    ],
  },

  rr_aoric: {
    id: 'rr_aoric', image: '🏠', title: () => 'The Gothic King\'s Son', valid: stillOn('rr_aoric'),
    text: (s) => `Among the hostages King Ariaric gave when the Goths were beaten is his own son, Aoric, a young man. He has come to Caesar's court${newRome(s) ? ' in the New Rome' : ''} with a handful of his father's men, and Caesar means to keep him as Rome has always kept kings' sons: in comfort, under Roman eyes, and in the houses of Caesar's friends.`,
    options: [
      { label: 'Take his household into your house.', hint: (s) => joinHint(cost(R.aoLodge), caesarHint(s, R.aoLodgeCaesar), regardHint(s, 'goths', R.aoLodgeRegard), `when he goes home, the Goths' regard ${sg(R.aoHomeRegard)} more`),
        effect: (s) => {
          knowExterus(s, aor.power, aor.name, 'hostage', { born: R.aoBorn, at: 'house', note: 'lodged in your house as Caesar\'s hostage' });
          did(s, 'aoric', 'lodge');
          return fx.join('The young Goth and his men take the rooms over the garden. They eat a great deal, sing at night, and are very polite to your wife', fx.money(s, -R.aoLodge), caesarOp(s, R.aoLodgeCaesar), regard(s, 'goths', R.aoLodgeRegard));
        } },
      { label: 'Ask Caesar to have him taught as a Roman.', hint: (s) => joinHint(caesarHint(s, R.aoRomanCaesar), regardHint(s, 'goths', R.aoRomanRegard)),
        effect: (s) => {
          meet(s, aor, 'came to Caesar\'s court as a hostage, and was taught as a Roman at your asking');
          did(s, 'aoric', 'roman');
          return fx.join('Caesar finds him a grammarian and a riding master. His father\'s men do not like it', caesarOp(s, R.aoRomanCaesar), regard(s, 'goths', R.aoRomanRegard));
        } },
      { label: 'Ask that he keep his own men and his own ways.', hint: (s) => joinHint(caesarHint(s, R.aoGothCaesar), regardHint(s, 'goths', R.aoGothRegard)),
        effect: (s) => {
          meet(s, aor, 'came to Caesar\'s court as a hostage, and kept his own men at your asking');
          did(s, 'aoric', 'gothic');
          return fx.join('Caesar allows it, with a look at you. Beyond the Danube the Goths hear that a Roman spoke for the king\'s son', caesarOp(s, R.aoGothCaesar), regard(s, 'goths', R.aoGothRegard));
        } },
      { label: 'Say a king\'s son should be kept under guard.', hint: (s) => joinHint(caesarHint(s, R.aoGuardCaesar), regardHint(s, 'goths', R.aoGuardRegard)),
        effect: (s) => {
          meet(s, aor, 'came to Caesar\'s court as a hostage, and was kept under guard at your word');
          did(s, 'aoric', 'guard');
          return fx.join('A guard is set at his door, and the young man learns which Roman asked for it', caesarOp(s, R.aoGuardCaesar), regard(s, 'goths', R.aoGuardRegard));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);

// ————— the echoes —————

/** Settle a loan for his journey: repaid at the odds the choice showed while `ok` (he holds a throne), else lost. The
 *  record notes which. Returns the words. */
function settle(s: GameState, id: string, back: number, p: number, ok: boolean, x: Exterus | undefined, k: Knew): string {
  const key = `rrLoan_${id}`;
  const lent = s.flags[key];
  if (!lent) return '';
  delete s.flags[key];
  if (ok && chance(s, p)) {
    if (x) noteExterus(s, x, 'repaid what your house lent him');
    return fx.join(`His treasurer sends what ${k.who === 'you' ? 'he owed you' : `he owed ${k.who}`}`, fx.money(s, back));
  }
  if (x && ok) noteExterus(s, x, 'would not own the debt to your house');
  return ok ? `He writes warmly, and sends nothing: the ${den(lent)} lent him are gone.` : `The ${den(lent)} your house lent ${bare(x?.name ?? 'the prince')} are gone: he holds no throne to pay them from.`;
}
/** His name without the number the moderns give him ("Antiochus", not "Antiochus XIII"). */
const bare = (name: string): string => name.replace(/ [IVX]+$/, '');

export interface ReditusEcho {
  id: string; year: number; month: number;
  /** the day it follows, and the man whose record it looks for */
  of: string; power: string; name: string;
  /** the history it tells still holds in this game */
  when?: (s: GameState) => boolean;
  /** the words (and any effect) for the house that knew him: his record, and what the house did on his day */
  line: (s: GameState, x: Exterus, done?: { choice: string; k: Knew }) => string;
  /** a loan to settle in this echo: [the sum back, the odds, whether he holds a throne] */
  loan?: (s: GameState) => [number, number, boolean];
  kind?: 'world' | 'good' | 'bad';
}
const raisedHere = (x: Exterus) => x.role === 'prince';
const reigns = (s: GameState, power: string, name: string) => standing(s, power) && rulerNow(s, power) === name;

export const REDITUS_ECHOES: ReditusEcho[] = [
  // Cicero, Verrines 2.4.64–67
  { id: 'rrEchoVerres', year: -70, month: 7, of: 'rr_antiochus', power: 'seleucids', name: 'Antiochus XIII',
    line: (s, x, d) => {
      const base = 'At the trial of Gaius Verres, Cicero has told the court how the governor of Sicily kept the candelabrum of jewels that young Antiochus, son of King Antiochus, was carrying home for Jupiter\'s temple, and ordered the prince out of the province. The prince stood in the forum of Syracuse before the crowd and gave it to Jupiter there, since he could not give it on the Capitol.';
      if (d?.choice === 'warn') return fx.join(base, `${d.k.Who} warned him in Rome to keep out of Sicily, and men remember it`, fx.dignitas(s, R.anWarnDig));
      return `${base} ${(d?.k ?? whoOf(s, x.by)).Who} knew the young man in Rome.`;
    } },
  // Appian, Syrian Wars 49, 70; Justin 40.2.2
  { id: 'rrEchoAntiochus', year: -69, month: 6, of: 'rr_antiochus', power: 'seleucids', name: 'Antiochus XIII',
    when: (s) => reigns(s, 'seleucids', 'Antiochus XIII'),
    loan: (s) => [R.anBack, R.anPay, reigns(s, 'seleucids', 'Antiochus XIII')],
    line: (_s, _x, d) => `Lucullus, who has beaten Tigranes, has set Antiochus, son of King Antiochus, on the throne of Syria. ${d ? `${d.k.Who} knew him in Rome when he had nothing.` : 'Your house knew him in Rome when he had nothing.'}` },
  // Strabo 17.3.12; Pliny, Natural History 13.91–95
  { id: 'rrEchoJuba', year: -23, month: 4, of: 'rr_juba', power: 'mauri', name: 'Juba II',
    when: (s) => reigns(s, 'mauri', 'Juba II'),
    line: (s, x, d) => {
      const at = 'King Juba is building at Iol, which he now calls Caesarea: a palace, a harbour and a library.';
      if (raisedHere(x)) return `${at} He grew up in your house, and the library has your books in it.`;
      if (d?.choice === 'gift') return fx.join(`${at} A ship from Caesarea brings ${d.k.who === 'you' ? 'you' : 'your house'} a table of citrus-wood from the forests of the Atlas, with the thanks of a queen who remembers her wedding gifts`, fx.dignitas(s, R.juTableDig));
      if (d?.choice === 'books') return fx.join(`${at} A ship from Caesarea brings ${d.k.who === 'you' ? 'you' : 'your house'} a letter in Greek from the king, and a case of books copied in his new library`, fx.dignitas(s, R.juLetterDig));
      if (d?.choice === 'against') return `${at} His ships put in at Ostia with purple and citrus-wood for half the houses of Rome. None comes to yours: he has not forgotten what ${d.k.who} said of his queen.`;
      return at;
    } },
  // Tacitus, Annals 2.3–4
  { id: 'rrEchoVonones', year: 12, month: 5, of: 'rr_vonones', power: 'parthia', name: 'Vonones I',
    loan: (s) => [R.voBack, R.voPay, reigns(s, 'armenia', 'Vonones') || reigns(s, 'parthia', 'Vonones I')],
    line: (_s, x, d) => {
      const base = 'The Parthians have tired of Vonones, who rode in a litter, kept Greek friends and scorned their hunts and feasts. They called in Artabanus, who has beaten him, and Vonones has fled to Armenia with his treasure, where the Armenians, who had no king, have taken him for theirs.';
      if (raisedHere(x)) return `${base} He grew up in your house.`;
      if (d?.choice === 'drop') return `${base} ${d.k.Who} told him to leave his Roman ways behind. He did not.`;
      if (d?.choice === 'keep') return `${base} ${d.k.Who} told him Rome's ways were his strength.`;
      return base;
    } },
  // Tacitus, Annals 2.58, 2.68
  { id: 'rrEchoPyramus', year: 19, month: 6, of: 'rr_vonones', power: 'parthia', name: 'Vonones I',
    line: (s, x, d) => `Vonones, once King of Kings and then king in Armenia, has been killed at the river Pyramus in Cilicia. Rome had kept him at Pompeiopolis; he bribed his guards and rode for the Armenians, and the veteran who had charge of him ran him through at the river, as if in anger. ${raisedHere(x) ? 'He grew up in your house.' : `${(d?.k ?? whoOf(s, x.by)).Who} knew him in Rome before he was a king.`}` },
  // Tacitus, Annals 12.12–14
  { id: 'rrEchoMeherdates', year: 50, month: 4, of: 'rr_meherdates', power: 'parthia', name: 'Meherdates',
    line: (_s, _x, d) => {
      const base = 'Meherdates lingered for days at Edessa, where King Abgar feasted him and meant to betray him, and then in the snows of Armenia. His allies left him, and Gotarzes beat him beyond the Tigris. The king did not kill him: he cut off his ears and let him live, to show his own mercy and Rome\'s shame.';
      if (d?.choice === 'haste') return `${base} ${d.k.Who} told him not to stop. He stopped.`;
      if (d?.choice === 'for') return `${base} ${d.k.Who} praised him in the House as a son of the city.`;
      if (d?.choice === 'against') return `${base} ${d.k.Who} told the House as much.`;
      return base;
    } },
  // Suetonius, Titus 7.1–2
  { id: 'rrEchoBerenice', year: 79, month: 9, of: 'rr_agrippa', power: 'judaea', name: 'Agrippa II',
    when: (s) => reigningPrinceps(s)?.hist === 'titus',
    line: (_s, _x, d) => {
      const base = 'Titus Caesar has sent Queen Berenice away from Rome, against his will and against hers.';
      if (d?.choice === 'gift') return `${base} ${d.k.Who} brought her a gift on the Palatine, and King Agrippa writes to thank ${d.k.who} for kindness to his sister.`;
      if (d?.choice === 'cynic') return `${base} ${d.k.Who} cheered the Cynic who railed at her, and Rome has had its way.`;
      if (d?.choice === 'vote') return `${base} Her brother, whose honours ${d.k.who} voted, goes home with her.`;
      return base;
    } },
  // Historia Augusta, Hadrian 5.4
  { id: 'rrEchoOsroene', year: 118, month: 5, of: 'rr_parthamaspates', power: 'parthia', name: 'Parthamaspates',
    when: (s) => reigningPrinceps(s)?.hist === 'hadrian',
    loan: (s) => [R.paBack, R.paPay, reigningPrinceps(s)?.hist === 'hadrian'],
    line: (_s, _x, d) => {
      const base = 'The Parthians would not have Parthamaspates once Trajan was dead. Hadrian, who has given up Trajan\'s conquests beyond the Euphrates, has made him king of the peoples next to the province instead.';
      if (d?.choice === 'against') return `${base} ${d.k.Who} told Trajan he would not last a year.`;
      if (d?.choice === 'cheer') return `${base} ${d.k.Who} cheered him at Ctesiphon.`;
      return base;
    } },
  // Agathangelos 34–46
  { id: 'rrEchoTiridates', year: 290, month: 5, of: 'rr_tiridates', power: 'armenia', name: 'Tiridates III',
    when: (s) => reigns(s, 'armenia', 'Tiridates III'),
    loan: (s) => [R.tiBack, R.tiPay, reigns(s, 'armenia', 'Tiridates III')],
    line: (_s, x, d) => {
      const base = 'King Tiridates holds his father\'s throne in Armenia, and his Roman friends are remembered there.';
      if (raisedHere(x)) return `${base} He grew up in your house, and writes to it as to his own.`;
      if (d?.choice === 'army') return `${base} ${d.k.Who} spoke for his army, and a letter in his own hand comes to thank ${d.k.who}.`;
      if (d?.choice === 'against') return `${base} ${d.k.Who} said in Caesar's council that Armenia was not worth a war. The king knows it, and no letter comes.`;
      return base;
    } },
  // Jordanes, Getica 112 (the year, and that the hostage is his Aoric, are guesses)
  { id: 'rrEchoAoric', year: 337, month: 9, of: 'rr_aoric', power: 'goths', name: 'Aoric',
    when: (s) => standing(s, 'goths'),
    line: (s, x, d) => {
      const base = 'Aoric, son of Ariaric, has gone home from Caesar\'s court to his people beyond the Danube, and the Goths call him king.';
      if (d?.choice === 'lodge') {
        knowExterus(s, x.power, x.name, x.role, { at: 'home', note: 'went home from your house Rome\'s friend' });
        return fx.join(`${base} He leaves your house with a Gothic sword for its master`, regard(s, 'goths', R.aoHomeRegard));
      }
      if (d?.choice === 'guard') return `${base} He has not forgotten the guard at his door, or who asked for it.`;
      if (d?.choice === 'roman') return `${base} He speaks good Latin now, and wears a Roman cloak over his Gothic trousers.`;
      if (d?.choice === 'gothic') return `${base} His own men ride home with him, and they speak well of the Roman who let them stay.`;
      return base;
    } },
];

// ————— the month —————

/** A living senator in Rome who likes you (the warmest first), to write you the news. */
function friendIn(s: GameState): Person | undefined {
  return Object.values(s.people)
    .filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== s.princepsId && p.id !== s.playerId && p.opinion >= R.friendMin)
    .sort((a, b) => b.opinion - a.opinion || a.id.localeCompare(b.id))[0];
}

/** The day as the player hears it when he is not there: a friend's letter to a senator away from the city (for a day
 *  in Rome or the House), else the line; either way with what the house's record says of the man. */
function awayLine(s: GameState, r: Reditus): string {
  const text = `${r.away}${known(s, r, false)}`;
  const pc = player(s);
  if (r.who !== 'company' && pc.senator && !pc.exiled && !s.player.inRome) {
    const f = friendIn(s);
    if (f) return `${shortName(f)} writes to you from ${city(s)}: ${text}`;
  }
  return text;
}

/** How an echo is filed: good news when it brings something (+), bad when money is lost or he would not pay, else a
 *  line of the world. */
const kindOf = (words: string, kind?: 'world' | 'good' | 'bad'): 'world' | 'good' | 'bad' =>
  /are gone|no letter comes/.test(words) ? 'bad' : /(^|[ (])\+\d/.test(words) ? 'good' : (kind ?? 'world');

/** Each month: a day due this month comes to the player as a scene where he can be there (unless the month is already
 *  crowded), or as a letter or a line; and an echo due this month finds the man in the house's record. */
export function regesMonthly(s: GameState): void {
  if (s.gameOver) return;
  for (const r of REDITUS) {
    if (r.year !== s.year || s.month < r.month || s.flags[r.id] !== undefined) continue;
    s.flags[r.id] = s.year;
    if (!holds(s, r) || !player(s).alive) continue;
    // a prince raised in the house: engine/regii.ts tells his leaving and engine/memoria.ts his first letter
    if (exterus(s, r.power, r.name)?.role === 'prince') continue;
    if (present(s, r) && s.pending.length <= 2) s.pending.push({ eventId: r.id, ctx: {} });
    else log(s, awayLine(s, r), 'world');
  }
  for (const e of REDITUS_ECHOES) {
    if (e.year !== s.year || s.month < e.month || s.flags[e.id] !== undefined) continue;
    s.flags[e.id] = s.year;
    const x = exterus(s, e.power, e.name);
    const done = doneOf(s, e.of.replace(/^rr_/, ''));
    const k = done?.k ?? whoOf(s, x?.by);
    const ok = !e.when || e.when(s);
    const loan = e.loan ? e.loan(s) : undefined;
    const paid = loan ? settle(s, e.of.replace(/^rr_/, ''), loan[0], loan[1], loan[2], x, k) : '';
    if (!player(s).alive || !x) continue;
    if (!ok) { if (paid) log(s, paid, 'bad'); continue; }
    const words = fx.join(e.line(s, x, done), paid);
    log(s, words, kindOf(words, e.kind));
  }
}
