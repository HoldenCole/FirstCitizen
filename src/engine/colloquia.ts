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
// A senator of twenty-five or more whom the reigning Caesar regards well (his opinion 20 or more, or his friendship)
// goes in his company, unless a post holds him elsewhere (a governor or commander of the frontier province beside the
// river may come); everyone else is told in a line. Each is once in a game, in its year, while its people stand, its
// king reigns and its Caesar sits on the throne. The men met are written into the house's record of the world
// (engine/exteri.ts), and two echoes keep what was done: Darius rides behind Caligula over the bridge at Baiae in AD 39,
// and the Alans come in AD 135.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { atWarWithRome, foreignOf, rulerNow } from './foreignState';
import { reigningPrinceps } from './court';
import { isAmicus } from './amicusCaesaris';
import { caesarName } from './convivaCaesar';
import { knowExterus } from './exteri';
import { addOpinion, age, log, player, rankOf, shortName } from './util';
import { clamp } from './rng';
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
  /** what else must be true in this game's history (Trajan took Ctesiphon, for Osroes' daughter) */
  needs?: (s: GameState) => boolean;
  /** the line everyone else hears */
  away: string;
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
  // Historia Augusta, Hadrian 12.8
  { id: 'colq_osroes', year: 123, month: 5, power: 'parthia', ruler: 'Osroes', court: 'the Parthian court', caesar: ['hadrian'], provinces: ['syria'], needs: trajanTook,
    away: 'The Parthians were arming on the Euphrates, but Hadrian has gone east in haste and talked with King Osroes face to face, and the war that was only in the preparing goes no further.' },
  // Historia Augusta, Hadrian 13.8–9, 17.11–12, 21.13
  { id: 'colq_kings', year: 129, month: 6, power: 'caucasus', ruler: 'Pharasmanes II', court: 'the Iberian court', caesar: ['hadrian'], provinces: ['syria'], needs: trajanTook,
    away: 'Hadrian has called the kings and princes of the East to Cappadocia to be his friends, and sent King Osroes of Parthia back the daughter Trajan took. Pharasmanes of Iberia would not come; he sent presents instead, cloaks of gold among them, and Hadrian is said to be planning a use for them.' },
  // Dio 72.16–17
  { id: 'colq_zanticus', year: 175, month: 4, power: 'sarmatians', ruler: 'Zanticus', court: 'the Iazyges', caesar: ['marcus'], provinces: ['pannonia', 'moesia'],
    away: 'Zanticus, king of the Iazyges, has come into Marcus\' camp on the Danube as a suppliant. He gives back a hundred thousand Roman captives and sends eight thousand horsemen to serve Rome, and Marcus, with Avidius Cassius risen in Syria, has taken his terms.' },
  // Peter the Patrician, fragments 13–14
  { id: 'colq_nisibis', year: 298, month: 9, power: 'persia', ruler: 'Narseh', court: 'the Persian court', caesar: ['diocletian'], provinces: ['syria'],
    away: 'At Nisibis, Diocletian has made peace with King Narseh. The Persians give up five provinces beyond the Tigris, the river is the frontier, Rome crowns the king of Iberia, and all trade between the two empires is to pass through Nisibis. Narseh gets back his wives and children.' },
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
} as const;

const colOf = (id: string): Colloquium => COLLOQUIA.find((c) => c.id === id)!;

/** The summit can happen this year: its people stand and are not at war with Rome, its king reigns, and its Caesar
 *  sits on the throne (never when the player is Caesar himself). */
export function holds(s: GameState, c: Colloquium): boolean {
  const def = POWER_DEFS[c.power];
  if (!def || !powerExists(def, s.year) || s.foreign?.[c.power]?.gone || atWarWithRome(s, c.power)) return false;
  if (c.ruler && rulerNow(s, c.power) !== c.ruler) return false;
  if (c.needs && !c.needs(s)) return false;
  const pr = reigningPrinceps(s);
  return !!pr?.hist && c.caesar.includes(pr.hist);
}

/** The player goes in Caesar's company: a senator of 25 or more, not in exile, whom Caesar regards well (opinion 20 or
 *  more, or his friendship), and free of any post but one in the province beside the river. */
export function canGo(s: GameState, c: Colloquium): boolean {
  const pc = player(s);
  if (!pc.alive || pc.exiled || age(s, pc) < COLQ.minAge || rankOf(s, pc) < 2) return false;
  const pr = reigningPrinceps(s);
  if (!pr || !(pr.opinion >= COLQ.favour || isAmicus(s))) return false;
  const p = s.player;
  if (p.command || p.post || p.staffPost) {
    const here = p.command?.province ?? p.post?.province;
    return !!here && c.provinces.includes(here);
  }
  return true;
}

const stillOn = (id: string) => (s: GameState): boolean => holds(s, colOf(id)) && canGo(s, colOf(id));

// ————— the words and the effects —————

/** "Hadrian" (Diocletian too, whom the dinner table never needed). */
function caesarOf(s: GameState): { pr?: Person; name: string } {
  const pr = reigningPrinceps(s);
  return { pr, name: pr?.hist === 'diocletian' ? 'Diocletian' : caesarName(s, pr) };
}
const poss = (name: string) => (name.endsWith('s') ? `${name}'` : `${name}'s`);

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
  return `${cap(c.court)}'s regard for you ${sg(f.you - before)} (${before} → ${f.you})`;
}
const regardHint = (s: GameState, c: Colloquium, d: number): string => {
  const now = Math.round(s.foreign?.[c.power]?.you ?? 0);
  return `${c.court}'s regard for you ${sg(d)} (${now} → ${clamp(now + d, -100, 100)})`;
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
    id: 'colq_bridge', image: '🌊', title: () => 'The Bridge of Boats', valid: stillOn('colq_bridge'),
    text: () => 'Lucius Vitellius, legate of Syria, has done what years of war in Armenia could not. Artabanus, King of Kings, who once wrote to Tiberius telling him to kill himself, has come to the Euphrates to make his peace. A bridge of boats spans the river, and the king and the legate meet at its middle, each with a guard. On the Roman bank the king does homage to the eagles and the standards and to the images of the Caesars, and he hands over his son Darius as a hostage. Herod Antipas, who rules Galilee for Rome, has pitched a pavilion on the bridge and feasts them both.\n\nYou came east on Caesar\'s business and stand among Vitellius\' companions. As the feast ends you see Antipas\' courier saddling a horse for the coast.',
    options: [
      { label: 'Get your own letter to Caesar first.', hint: (s) => joinHint(`Intrigue check (${pct(fx.checkChance(s, 'intrigue', C.brRaceDc))}): your letter is first, ${caesarHint(s, C.brRaceCaesar)} and Dignitas ${sg(C.brRaceDig)}`, `or Antipas' is, and Vitellius blames you for the race (Dignitas ${sg(C.brRaceFailDig)})`),
        effect: (s) => {
          knowExterus(s, 'parthia', 'Artabanus II', 'king', { note: 'made his peace with Rome on the Euphrates bridge' });
          if (fx.roll(s, fx.checkChance(s, 'intrigue', C.brRaceDc))) {
            return fx.join(`You write it all down at the feast and pay a man of the Syrian post to ride through the night. Your letter is in ${poss(caesarOf(s).name)} hands a day before Antipas', with the legate's name honoured in it, and Vitellius hears that you did not forget him`, caesarOp(s, C.brRaceCaesar), fx.dignitas(s, C.brRaceDig));
          }
          return fx.join('Your rider is fast, but Antipas\' is faster and left first. Caesar writes back to Vitellius that he has heard it all already; Vitellius learns that two men raced him to his own news, and he never forgives either', fx.dignitas(s, C.brRaceFailDig));
        } },
      { label: 'Leave the news to Vitellius: it is his peace.', hint: () => `Dignitas ${sg(C.brLeaveDig)}`,
        effect: (s) => {
          knowExterus(s, 'parthia', 'Artabanus II', 'king', { note: 'made his peace with Rome on the Euphrates bridge' });
          return fx.join('You let the legate write his own dispatch. Antipas\' courier is in Caesar\'s hands days before it, and Caesar writes to Vitellius that he has heard it all already. Vitellius never forgives Antipas, and he remembers who stood by him', fx.dignitas(s, C.brLeaveDig));
        } },
      { label: 'Take charge of the boy Darius on the road to Rome.', hint: (s) => joinHint(`−${den(C.brBoyCost)} for his household on the road`, regardHint(s, brg, C.brBoyRegard), caesarHint(s, C.brBoyCaesar)),
        effect: (s) => {
          knowExterus(s, 'parthia', 'Artabanus II', 'king', { note: 'made his peace on the Euphrates bridge and gave you his son to bring to Rome' });
          knowExterus(s, 'parthia', 'Darius', 'hostage', { note: 'handed over as a hostage on the Euphrates bridge; you brought him to Rome' });
          did(s, 'colqDarius', 'took');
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
    text: (s) => `${caesarOf(s).name} is in Cappadocia and has invited the kings and princes of the East to come and be his friends. Most come. King Osroes of Parthia is sent back the daughter Trajan took, with a promise of the throne. But Pharasmanes, king of the Iberians under the Caucasus, does not come. He sends a train of presents instead, and among them cloaks of cloth of gold.\n\n${caesarOf(s).name} turns one of the cloaks over in his hands and asks his companions what a king who will not come is owed.`,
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
};

// ————— the echoes —————

interface Echo { id: string; year: number; month: number; key: string; when: (s: GameState) => boolean; line: (choice: string, who: string) => string }
const ECHOES: Echo[] = [
  // Suetonius, Gaius 19.2
  { id: 'colqEchoBaiae', year: 39, month: 6, key: 'colqDarius', when: (s) => reigningPrinceps(s)?.hist === 'caligula',
    line: (_c, who) => `Caligula has ridden across the bay of Baiae on a bridge of boats three miles long, in what he says is the breastplate of Alexander, and behind him, among his friends, rode Darius, son of Artabanus. ${who} brought the boy from the Euphrates. He is a young man now, and he did not look at the water.` },
  // Dio 69.15.1
  { id: 'colqEchoAlans', year: 135, month: 5, key: 'colqCloaks', when: (s) => { const d = POWER_DEFS.caucasus; return !!d && powerExists(d, s.year) && !s.foreign?.caucasus?.gone && rulerNow(s, 'caucasus') === 'Pharasmanes II'; },
    line: (c, who) => `The Alans have come down through the Caucasus into Albania and Media, Armenia and Cappadocia, and men say Pharasmanes of Iberia opened the passes for them. Flavius Arrianus, governor of Cappadocia, has marched out against them with his legions, and they have turned back. ${c === 'mock' ? `${who} sent his gold cloaks into the arena. He has not forgotten.` : c === 'gates' ? `${who} told Caesar he kept the gates shut. He kept the key, too.` : `${who} sent him an elephant. He has sent back the Alans.`}` },
];

/** Each month: a summit due this month comes to a companion as a scene, or is told to anyone else in a line; and an
 *  echo due this month reminds the man who was there. */
export function colloquiaMonthly(s: GameState): void {
  if (s.gameOver) return;
  for (const c of COLLOQUIA) {
    if (c.year !== s.year || s.month < c.month || s.flags[c.id] !== undefined) continue;
    s.flags[c.id] = s.year;
    if (!holds(s, c)) continue;
    if (canGo(s, c)) s.pending.push({ eventId: c.id, ctx: {} });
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
