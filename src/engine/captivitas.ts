// Taken by the enemy (consultant review 35, proposal 10). A captive is not an exile: he has no sentence, and his house
// can buy him back. When a great war's chapter (data/histwars.ts) is lost and a man of that army was there (in its
// ranks, or on its general's staff), the rout is his to live: cut his way out, hide among the dead until dark, or lay
// down his arms, each with its odds stated. A man taken lives where his captor holds him until he is ransomed, escapes,
// is set free by the war's peace, or comes home on history's date; he is away from Rome the whole while
// (s.player.inRome, which every Rome-only scene and action reads), and his service ends with his capture. His rights
// at law come back with him by the law of return (postliminium: Gaius, Institutes 1.129; Digest 49.15).
// The captors, as history knew them:
// - Hannibal held the captives of Cannae for ransom (500 denarii a horseman, 300 a foot soldier: Livy 22.52, 22.58).
//   The Senate would not buy them back (Livy 22.58–61; Polybius 6.58), and he sold them; in 194 BC the Achaeans
//   bought back the Romans enslaved in their cities, 1,200 of them, at 500 denarii a head, and gave them to Flamininus,
//   who led them in his triumph with their heads shaved like freedmen (Livy 34.50, 34.52; Plutarch, Flamininus 13).
//   The peace of 201 BC made Carthage give back every prisoner it still held (Polybius 15.18; Livy 30.37). At Cannae
//   the tribune Sempronius Tuditanus led the men of the lesser camp through the enemy to Canusium (Livy 22.50); at
//   the Trebia ten thousand cut through the Carthaginian centre to Placentia (Polybius 3.74); at Trasimene six
//   thousand surrendered to Maharbal on a promise of freedom that Hannibal did not keep (Livy 22.6; Polybius 3.85).
// - The Cimbri at Arausio vowed all the spoil to their gods: they hanged the men they took and threw the gold into the
//   Rhône (Orosius 5.16.5–6). Their grey-haired priestesses cut the throats of prisoners over a bronze cauldron to read
//   the future in the blood (Strabo 7.2.3).
// - The Parthians settled the ten thousand taken at Carrhae as a garrison at Merv, in Margiana, where they married
//   (Pliny, Natural History 6.47; Plutarch, Crassus 31.7; Horace, Odes 3.5.5–12); Cassius rode out to Syria with five
//   hundred horse (Plutarch, Crassus 29). The standards and the men still alive came home in 20 BC (Res Gestae 29;
//   Dio 54.8).
// - Spartacus made three hundred Roman prisoners fight one another at Crixus' funeral in 72 BC (Appian, Civil Wars
//   1.117).
// - The Gauls burned men in great wicker figures to their gods (Caesar, Gallic War 6.16); Valerius Procillus saw the
//   lots cast three times whether he should be burned at once or kept for later (Gallic War 1.53).
// - Decebalus seized the legate Pompeius Longinus and offered him back for peace; Longinus sent his freedman to
//   Trajan with a letter and took poison, so that Caesar's hands were free (Dio 68.12).
// - Civilis' Batavians: the garrison of Vetera marched out on his word and was cut down; its legate was sent as a gift
//   to the seeress Veleda (Tacitus, Histories 4.60–61).
// - Abritus, AD 251: Decius and his son died in the marsh (Aurelius Victor 29.4–5; Jordanes, Getica 103), and Gallus let
//   the Goths go home with their plunder and their prisoners (Zosimus 1.24).
import type { Exterus, GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import * as fx from './effects';
import { age, fullName, log, player, shortName, yearLabel, inHand } from './util';
import { absMonth } from './courts';
import { quitService } from './exsiliumState';
import { playerDies } from './family';
import { isCitizen } from './citizenState';
import { exteriOf, moveRegard, noteExterus, regardOf } from './exteri';
import { HIST_BY_ID } from '../data/histwars';
import { EXTRA, captiveDoor, leavesChain, lifeScene } from './captivi'; // the man at the other end of the chain (R593)
import { spanWords } from './linguae';
import { noteJourney } from './iterVitae'; // the map of a life (R463): where he was held
import { whose as captorOwn } from '../data/whose';

export type CaptSeat = 'ranks' | 'staff';
/** How a captivity ends: the man's own escape, his house's ransom, a friend at the captor's court, the war's peace,
 *  history's date, or an exchange of prisoners after long years. */
export type CaptEnd = 'escape' | 'ransom' | 'friend' | 'peace' | 'dated' | 'exchange';

/** Who holds a man taken in one of Rome's great wars, and on what terms. */
export interface Captor {
  who: string;
  /** the power (data/powers.ts) whose court a friend of the house could ask for him */
  power?: string;
  /** where he is held */
  camp: string;
  /** where the map of a life pins him, when the camp is not at the captor's seat (a town of engine/iterVitae.ts TOWNS,
   *  a province or a power): Hannibal kept his prisoners in his camp in Italy, not at Carthage (R480) */
  held?: string;
  /** whether the house can buy him back */
  ransom: 'house' | 'none' | 'forbidden';
  /** why it cannot */
  why?: string;
  /** what a man of the ranks is worth to the captor, in denarii (a centurion twice, an officer ten times) */
  price: number;
  /** the difficulty of an escape (effects.ts checkChance) */
  escape: number;
  /** sold on after so many months to a master the house can buy him from (the captives of Cannae, sold into Greece) */
  sold?: { after: number; to: string; price: number; line: string; at?: string };
  /** set free on a date in history, if still held (sold on, where he was) */
  freed?: { year: number; line: string };
  /** set free when the war is over, by its peace or its end (default true) */
  peace?: boolean;
  /** set free in an exchange of prisoners after so many years */
  maxYears?: number;
  /** the captor's service, which the man may take */
  serve?: { label: string; line: string };
  /** a danger of the place, once a captivity or with a chance each half-year */
  peril?: { id: string; p: number; once?: boolean; staff?: boolean; from?: number; to?: number };
}

export const CAPTORS: Record<string, Captor> = {
  /** Hannibal's prisoners before Cannae (Livy 22.23: Fabius bought two hundred and forty-seven back in 217 BC out of a farm
   *  of his own, since the Senate voted nothing). The refusal is of August 216 (whyOf). */
  hannibal: {
    who: 'Hannibal', power: 'carthage', camp: 'the Carthaginian camp', held: 'Cannae', ransom: 'forbidden', price: 300, escape: 10,
    why: 'The Senate has refused to buy back the men taken by Hannibal: a Roman soldier conquers or dies.',
    sold: { after: 24, to: 'a farm in Achaea', at: 'Aegium', price: 500, line: 'Hannibal sells the prisoners Rome would not buy back. You are shipped across the sea and sold to a landowner of Achaea, and you work his olives with a chain on your ankle. Your house may buy you from him, if it can find you.' },
    freed: { year: -194, line: 'The Achaeans buy back every Roman slave in their cities at five hundred denarii a head and give them all to Flamininus as a gift. You march in his triumph through Rome with your head shaved like a freedman\'s, behind the wagons of Greek silver.' },
  },
  cimbri: {
    who: 'the Cimbri', camp: 'the wagon-camp of the Cimbri', ransom: 'none', price: 0, escape: 9,
    why: 'The Cimbri take no ransom: what they win in war belongs to their gods.',
    peril: { id: 'cimbri', p: 0.15 },
  },
  carrhae: {
    who: 'the King of Kings', power: 'parthia', camp: 'Merv, in the far oasis of Margiana', ransom: 'none', price: 0, escape: 13, peace: false,
    why: 'The King of Kings sells no Romans back: he has settled the prisoners of Carrhae at Merv, to guard his eastern frontier.',
    serve: { label: 'Take the King\'s service in the garrison of Merv, and a wife there.', line: 'You stand the King\'s watch on the wall of Merv with the other Romans of Carrhae, and you take a wife from the oasis. The Parthian officers stop counting you at night' },
    freed: { year: -20, line: 'Augustus has made his peace with the King of Kings: the eagles lost at Carrhae come back to Rome, and with them the prisoners still alive. You come home an old man, thirty years and more after the battle, to a city you hardly know.' },
  },
  spartacus: {
    who: 'Spartacus', camp: 'the camp of the slave army', ransom: 'none', price: 0, escape: 8,
    why: 'Runaway slaves sell no Romans back to their masters.',
    peril: { id: 'crixus', p: 1, once: true, from: -72, to: -72 },
  },
  gaul: {
    who: 'the Gauls', power: 'gauls', camp: 'a hill-fort of the Gauls', ransom: 'house', price: 400, escape: 9,
    peril: { id: 'fire', p: 0.12 },
  },
  dacia: {
    who: 'Decebalus', power: 'dacians', camp: 'a fortress in the mountains of Dacia', ransom: 'none', price: 0, escape: 10,
    why: 'Decebalus will give you back only for a peace on his own terms.',
    peril: { id: 'longinus', p: 0.5, once: true, staff: true, from: 102 },
  },
  goths: {
    who: 'Cniva\'s Goths', power: 'goths', camp: 'a Gothic village beyond the Danube', ransom: 'house', price: 500, escape: 10, peace: false, maxYears: 5,
  },
  mithridates: { who: 'King Mithridates', power: 'pontus', camp: 'a fortress of Pontus', ransom: 'none', price: 0, escape: 10, why: 'The King holds Romans as hostages for his war, not for silver.' },
  lucullus: { who: 'King Mithridates', power: 'pontus', camp: 'a fortress of Pontus', ransom: 'none', price: 0, escape: 10, why: 'The King holds Romans as hostages for his war, not for silver.' },
  jugurtha: { who: 'Jugurtha', power: 'numidia', camp: 'a Numidian fortress', ransom: 'house', price: 500, escape: 9 },
  numantia: { who: 'the Numantines', power: 'iberians', camp: 'Numantia', ransom: 'house', price: 300, escape: 9 },
  servile: { who: 'the slave king Antiochus', camp: 'Enna', ransom: 'none', price: 0, escape: 8, why: 'The slaves sell no masters back.' },
  aristonicus: { who: 'Aristonicus', camp: 'Leucae', ransom: 'house', price: 400, escape: 8 },
  social: { who: 'the Italian rebels', camp: 'Corfinium, the rebels\' capital', ransom: 'house', price: 400, escape: 8 },
  sertorius: { who: 'Sertorius', camp: 'Osca', ransom: 'house', price: 400, escape: 9 },
  jewish: { who: 'the rebels', power: 'judaea', camp: 'Jerusalem', ransom: 'none', price: 0, escape: 10, why: 'The rebels hold no Roman for silver.' },
  batavi: { who: 'Civilis\' Batavians', camp: 'the Batavian camp beyond the Rhine', ransom: 'house', price: 400, escape: 9 },
  parthia2: { who: 'the Parthians', power: 'parthia', camp: 'a Parthian fortress beyond the Tigris', ransom: 'house', price: 800, escape: 11,
    serve: { label: 'Take the service of the Parthian lord who holds you.', line: 'You train the Parthian lord\'s spearmen in the Roman way, and eat at his table' } },
};
/** Any other captor: the enemy of the war, who sells his prisoners back. */
const ANY: Captor = { who: 'the enemy', camp: 'the enemy\'s camp', ransom: 'house', price: 400, escape: 9, maxYears: 4 };
/** A captor who is many (the Gauls, Cniva's Goths, Civilis' Batavians), not one man or "the enemy": "Cniva's Goths hold
 *  you", not "holds" (consultant review 37). */
export const captorMany = (who: string): boolean => /^(?:the (?!King\b|slave king\b|enemy\b)|\S+'s? )/.test(who);
export const captorOf = (hw: string | undefined): Captor => (hw && CAPTORS[hw]) || ANY;

/** The chapters lost in which a man may be caught in the rout: the battles and the sieges, not the marches, the
 *  mutinies or the treaties; with the chance that the rout reaches him (a great disaster always does). */
export const ROUT_CHAPTERS: Record<string, number> = {
  'numantia.wall': 0.5, 'numantia.fall': 0.5, 'servile.tauromenium': 0.5, 'servile.enna': 0.5,
  'aristonicus.leucae': 1, 'aristonicus.stratonicea': 0.5,
  'jugurtha.muthul': 0.5, 'jugurtha.thala': 0.5,
  'cimbri.noreia': 1, 'cimbri.arausio': 1, 'cimbri.aquae': 0.5, 'cimbri.vercellae': 0.5,
  'mithridates.athens': 0.5, 'mithridates.chaeronea': 0.5,
  'lucullus.chalcedon': 0.5, 'lucullus.cyzicus': 0.5, 'lucullus.cabira': 0.5, 'lucullus.tigranocerta': 0.5, 'lucullus.lycus': 0.5,
  'gaul.helvetii': 0.5, 'gaul.sambre': 0.5, 'gaul.revolt': 0.5, 'gaul.alesia': 0.5,
  'hannibal.trebia': 1, 'hannibal.trasimene': 1, 'hannibal.cannae': 1, 'hannibal.metaurus': 0.5, 'hannibal.zama': 0.5,
  'social.asculum': 0.5, 'social.consul_dead': 0.5, 'social.samnium': 0.5,
  'spartacus.vesuvius': 0.5, 'spartacus.consuls_beaten': 1, 'spartacus.silarus': 0.5,
  'sertorius.lauro': 0.5, 'sertorius.sucro': 0.5,
  'batavi.vetera': 1, 'batavi.cerialis': 0.5,
  'carrhae.carrhae': 1, 'dacia.tapae': 0.5, 'dacia.winter_raid': 0.5, 'dacia.sarmizegetusa': 0.5,
  'parthia2.ctesiphon': 0.5, 'parthia2.revolt': 0.5, 'goths.beroe': 1, 'goths.abritus': 1,
};

/** The rout, as the day of the battle saw it. */
const ROUT_LINES: Record<string, string> = {
  'hannibal.trebia': 'The wings have gone into the river and the sleet. In the centre ten thousand men are cutting their way through the enemy toward Placentia.',
  'hannibal.trasimene': 'The column is caught between the hills and the lake in the fog. The vanguard has fought its way out to a village on a hill, and Maharbal\'s horsemen have surrounded it; he promises the men their lives and their freedom if they give up their arms.',
  'hannibal.cannae': 'The army is gone. In the lesser camp the tribune Sempronius Tuditanus is telling the men that he will cut his way through to Canusium before dawn, and asking who will follow him. Most of them are waiting for Hannibal\'s terms.',
  'cimbri.noreia': 'The army is broken among the hills of Noricum, and the Cimbri are hunting down the men who run. A storm is coming up over the field.',
  'cimbri.arausio': 'Both armies are broken against the Rhône. The Cimbri are killing every man they catch: they have vowed all the spoil of the day to their gods.',
  'carrhae.carrhae': 'The general has gone down to the Parthian commander to treat, and he has not come back. Cassius is riding for Syria with five hundred horsemen; the rest of the army waits on the hill for the Parthians\' terms.',
  'spartacus.consuls_beaten': 'The consul\'s army is broken in the Apennines, and the slave army is rounding up the men who could not run.',
  'aristonicus.leucae': 'The column is broken between the hills and the sea. The general has been dragged off his horse, and the carts are burning with the statues still in them.',
  'batavi.vetera': 'Vetera has held through the winter, and there is nothing left to eat. Civilis offers the garrison its lives if it marches out without its arms.',
  'goths.beroe': 'The Goths have fallen on the camp at Beroe out of nowhere, and the army is scattering into the hills.',
  'goths.abritus': 'The army is caught in the marsh of Abritus. Decius and his son are dead in it, and the Goths are closing round the men stuck in the mud.',
  'gaul.sambre': 'The Nervii have come out of the woods and across the river, and they are in the camp before the ditch is dug.',
};
/** The man who cuts his way out, where the day had one to follow. */
const BREAK_LABELS: Record<string, string> = {
  'hannibal.trebia': 'Push through the enemy\'s centre with the ten thousand.',
  'hannibal.cannae': 'Go with Tuditanus, and cut through to Canusium before dawn.',
  'carrhae.carrhae': 'Ride for Syria with Cassius\' horsemen.',
};
const SURRENDER_LABELS: Record<string, string> = {
  'hannibal.trasimene': 'Take Maharbal\'s word, and give up your arms.',
  'batavi.vetera': 'March out of Vetera without your arms, on Civilis\' word.',
};

/** The tuning, for the hints and the tests. */
export const CAPT = {
  breakDiff: 10, hideDiff: 9, breakWound: -15, breakDig: 3, breakPop: 2, breakStress: 5, hideStress: 8,
  escapeFailHealth: -6, escapeFailStress: 8, escapeWatch: 1, escapeWatchMax: 4, escapeDig: 3, escapePop: 2,
  serveStress: -10, serveDig: -2, servedHomeDig: -3, waitStress: 2, ransomDig: -1, peacePop: 1, homeStress: -5,
  friendP: 0.3, friendCost: -10, friendFail: -3, friendMin: 40, season: 6,
} as const;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const sgn = (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(n)}`;

// —— the state (s.sflags.capt*, s.flags.capt*: a captive's life is his own, and his heir's house is free) ——
const SFLAGS = ['capt', 'captAt', 'captSeat', 'captId', 'captWho'];
const FLAGS = ['captFrom', 'captNext', 'captPrice', 'captTries', 'captSold', 'captServed', 'captPeril', 'captFriend', 'captSoldNews', 'captCannae', 'captEdge', 'captTryAt', 'captD_guard', 'captD_tongue', 'captD_strength', 'captD_others', 'captD_price', 'captN_guard', 'captN_tongue', 'captN_strength', 'captN_others', 'captN_price'];
/** The man is a captive now: his captor's war (its data/histwars.ts id, or '-' for any other). */
export const captive = (s: GameState): boolean => !!s.sflags.capt && s.sflags.captId === s.playerId;
export function clearCapt(s: GameState): void {
  for (const k of SFLAGS) delete s.sflags[k];
  for (const k of FLAGS) delete s.flags[k];
}
const heldMonths = (s: GameState): number => absMonth(s) - (s.flags.captFrom ?? absMonth(s));
function heldFor(s: GameState): string {
  const m = heldMonths(s);
  if (m < 12) return m <= 1 ? 'a month' : `${m} months`;
  return spanWords(m);
}
const seasonOf = (m: number): string => (m >= 2 && m <= 4 ? 'Spring' : m >= 5 && m <= 7 ? 'Summer' : m >= 8 && m <= 10 ? 'Autumn' : 'Winter');

/** What the captor asks for this man: a centurion is worth twice a soldier, an officer of the general's staff ten times. */
export function priceFor(s: GameState, base: number, seat: CaptSeat): number {
  const mult = seat === 'staff' ? 10 : (s.player.soldier?.rank ?? 0) >= 3 ? 2 : 1;
  return Math.round((base * mult) / 100) * 100;
}

// —— the rout ——
/** A chapter lost without the player in command, with him in its army (engine/histwars.ts leaves s.sflags.hwLost:
 *  the war, the great war, the chapter and where he stood): the rout may reach him. */
export function maybeRout(s: GameState): void {
  const lost = s.sflags.hwLost;
  if (!lost) return;
  delete s.sflags.hwLost;
  const [war, hw, ch, seat, train] = lost.split('|');
  const p = ROUT_CHAPTERS[`${hw}.${ch}`];
  if (!p || (seat !== 'ranks' && seat !== 'staff') || captive(s) || !player(s)?.alive || player(s).exiled) return;
  if (hw === 'hannibal' && ch === 'cannae' && s.flags.cannaeArmy) return; // the Cannae arc's own field scene tells his day (engine/arcCannae.ts)
  if (s.pending.some((e) => e.eventId === 'capt_rout') || !chance(s, p)) return;
  s.pending.push({ eventId: 'capt_rout', at: [s.year, s.month], ctx: { war, hw, ch, seat, ...(train ? { train: 1 } : {}) } });
}

/** He is taken: his service ends, he is away from Rome, and the captor names his terms. */
export function takeCaptive(s: GameState, hw: string, seat: CaptSeat, ch?: string): string {
  const pc = player(s);
  const c = captorOf(hw);
  const price = priceFor(s, c.price, seat);
  s.flags.sawBattle = 1; // taken in arms: nobody can say that he never stood in a line (engine/rivalCands.ts)
  quitService(s); // its lines are an exile's; the captive's are below
  if (pc.currentOffice === 'military_tribune') {
    pc.currentOffice = undefined;
    for (const [o, ids] of Object.entries(s.magistrates)) s.magistrates[o] = ids.filter((id) => id !== pc.id);
  }
  s.player.candidacy = undefined;
  s.player.inRome = false;
  clearCapt(s);
  s.sflags.capt = CAPTORS[hw] ? hw : '-';
  s.sflags.captAt = c.camp;
  s.sflags.captSeat = seat;
  s.sflags.captId = s.playerId;
  s.sflags.captWho = c.who;
  s.flags.captFrom = absMonth(s);
  noteJourney(s, (preCannae(s) && c.held === 'Cannae' ? 'italia' : c.held) ?? c.power ?? HIST_BY_ID[hw]?.province ?? '', 'captive', c.camp);
  s.flags.captNext = absMonth(s) + CAPT.season;
  s.flags.captPrice = price;
  if (hw === 'hannibal' && ch === 'cannae') s.flags.captCannae = 1; // a man of Cannae: the decree waits for him at home (engine/cannenses.ts, R489)
  const battle = ch ? HIST_BY_ID[hw]?.chapters.find((x) => x.id === ch)?.title : undefined;
  log(s, `${fullName(pc)} is taken prisoner by ${c.who}${battle ? ` (${battle})` : ''}.`, 'bad');
  const at = /^[A-Z][a-z]+$/.test(battle ?? '') ? battle : battle?.match(/ (?:at|of) ([A-Z][a-z]+)$/)?.[1]; // the place, if the day's name has one ("A Consul Falls" has none)
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(pc)} was taken prisoner by ${c.who}${at ? ` at ${at}` : ''}.`);
  const terms = c.ransom === 'house' ? `${capFirst(c.who)} will sell you back to your house for ${den(price)}.` : whyOf(s, c) ?? '';
  return `You are taken, and led away to ${c.camp}. ${terms}`.trim();
}
/** Taken by Hannibal before Cannae, when the Senate had refused nobody yet, but had voted nothing either. */
const preCannae = (s: GameState): boolean => absMonth(s) < -216 * 12 + 7;
const whyOf = (s: GameState, c: Captor): string | undefined => (c === CAPTORS.hannibal && preCannae(s) ? 'Hannibal will let his Romans go for silver, and the Senate has voted none: the generals talk of changing man for man.' : c.why);
const capFirst = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

// —— the months of a captivity ——
/** How the captivity ends this month without his doing, if it does: history's date, the war's peace, an exchange. */
export function releaseOf(s: GameState): CaptEnd | undefined {
  const hw = s.sflags.capt;
  const c = captorOf(hw);
  if (c.freed && s.year >= c.freed.year && (!c.sold || s.flags.captSold !== undefined)) return 'dated';
  if (c.peace !== false && s.flags.captSold === undefined && hw !== '-' && !s.world.wars.some((w) => w.hist === hw)) return 'peace';
  if (hw === '-' && !s.world.wars.length) return 'peace';
  if (c.maxYears && heldMonths(s) >= c.maxYears * 12) return 'exchange';
  return undefined;
}
/** The danger of the place, if it can come to him now. */
function perilOpen(s: GameState, c: Captor): boolean {
  const p = c.peril;
  if (!p || (p.once && s.flags.captPeril) || (p.staff && s.sflags.captSeat !== 'staff')) return false;
  return (p.from === undefined || s.year >= p.from) && (p.to === undefined || s.year <= p.to);
}

/** His captor sells him on to a master his house can buy him from (Hannibal's captives, into Greece). */
export function soldIntoGreece(s: GameState): void {
  const c = captorOf(s.sflags.capt);
  if (!c.sold || s.flags.captSold !== undefined) return;
  s.flags.captSold = absMonth(s);
  s.sflags.captAt = c.sold.to;
  if (c.sold.at) noteJourney(s, c.sold.at, 'captive', c.sold.to); // the map follows him across the sea
  s.flags.captPrice = priceFor(s, c.sold.price, s.sflags.captSeat === 'staff' ? 'staff' : 'ranks');
  log(s, `${shortName(player(s))} is sold as a slave to ${c.sold.to}.`, 'bad');
}

/** Wired into turn.ts: the captive's half-years, the dangers of the place, and his release. */
export function captivitasMonthly(s: GameState): void {
  if (s.gameOver) return;
  maybeRout(s);
  if (!s.sflags.capt) { captiveDoor(s); return; }
  // the captive died in captivity: his heir's house is free (playerDies keeps none of his business)
  if (s.sflags.captId !== s.playerId) {
    const dead = s.people[s.sflags.captId ?? ''];
    if (dead && !dead.alive) log(s, `${fullName(dead)} died a prisoner of ${s.sflags.captWho ?? 'the enemy'}, in ${s.sflags.captAt ?? 'captivity'}.`, 'family');
    clearCapt(s);
    return;
  }
  if (!player(s)?.alive) return;
  s.player.inRome = false;
  if (s.pending.some((e) => e.eventId.startsWith('capt_'))) return;
  const c = captorOf(s.sflags.capt);
  if (c.sold && s.flags.captSold === undefined && heldMonths(s) >= c.sold.after) {
    soldIntoGreece(s);
    s.flags.captSoldNews = 1;
  }
  const free = releaseOf(s);
  if (free) { s.pending.push({ eventId: 'capt_home', ctx: { how: free } }); return; }
  if (s.flags.captNext !== undefined && absMonth(s) < s.flags.captNext) {
    const own = s.flags.captSold === undefined ? lifeScene(s, heldMonths(s)) : undefined;
    if (own) s.pending.push(own);
    return;
  }
  s.flags.captNext = absMonth(s) + CAPT.season;
  if (c.peril && perilOpen(s, c) && chance(s, c.peril.p)) {
    s.flags.captPeril = absMonth(s);
    s.pending.push({ eventId: `capt_peril_${c.peril.id}`, ctx: {} });
    return;
  }
  s.pending.push({ eventId: 'capt_season', ctx: {} });
}

/** He comes home: free, in Rome, his rights restored by the law of return; what he was is what he did to get there. */
export function comeHome(s: GameState, how: CaptEnd): string {
  const c = captorOf(s.sflags.capt);
  const pc = player(s);
  const served = !!s.flags.captServed, ranks = s.sflags.captSeat === 'ranks';
  const held = heldFor(s);
  const where = s.sflags.captAt ?? c.camp;
  const cannae = !!s.flags.captCannae;
  leavesChain(s);
  clearCapt(s);
  s.player.inRome = true;
  if (cannae) s.flags.cannHome = 2; // home from Hannibal's camp in the war's years, the decree finds him (engine/cannenses.ts, R489)
  const parts: string[] = [isCitizen(s) ? 'By the law of return your rights as a citizen come back to you, as if you had never been taken' : 'You are nobody\'s prisoner now, and no Roman yet. What you were before you were taken, you are again'];
  if (ranks) parts.push(`Your ${isCitizen(s) ? 'legion' : 'cohort'} struck you off its roll when you were taken, and has filled the place, and nobody asks you to come back to it`);
  if (how === 'escape') parts.push(fx.dignitas(s, CAPT.escapeDig), fx.popularity(s, CAPT.escapePop));
  if (how === 'ransom') parts.push(fx.dignitas(s, CAPT.ransomDig));
  if (how === 'peace') parts.push(fx.popularity(s, CAPT.peacePop));
  if (served) parts.push('Men in the Forum ask whether a Roman should have served a foreign master', fx.dignitas(s, CAPT.servedHomeDig));
  parts.push(fx.stress(s, CAPT.homeStress));
  const verb = { escape: 'escaped from', ransom: 'was ransomed from', friend: 'was set free from', peace: 'came home by the peace from', dated: 'came home from', exchange: 'was exchanged from' }[how];
  log(s, `${fullName(pc)} comes home to Rome after ${held} a prisoner of ${c.who}.`, 'good');
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(pc)} ${verb} captivity in ${where}, after ${held}.`);
  return fx.join(...parts);
}

// —— a friend at the captor's court ——
/** A friend of the house at the captor's court who may ask for him: the warmest, at home among his people. */
export function friendAtCourt(s: GameState): Exterus | undefined {
  const power = captorOf(s.sflags.capt).power;
  if (!power || s.flags.captFriend) return undefined;
  return exteriOf(s, power).filter((x) => !x.at && regardOf(s, x) >= CAPT.friendMin).sort((a, b) => regardOf(s, b) - regardOf(s, a))[0];
}
export const friendOdds = (s: GameState, x: Exterus): number => clamp(CAPT.friendP + (regardOf(s, x) - CAPT.friendMin) / 100, CAPT.friendP, 0.8);

/** His chance of escape: the better of his martial and his intrigue, against the place and how closely he is watched. */
export function escapeOdds(s: GameState): number {
  const d = captorOf(s.sflags.capt).escape + Math.min(CAPT.escapeWatchMax, (s.flags.captTries ?? 0) * CAPT.escapeWatch);
  return clamp(Math.max(fx.checkChance(s, 'martial', d), fx.checkChance(s, 'intrigue', d)) + (s.flags.captEdge ?? 0) / 100, 0.05, 0.95); // …and what he has made ready (engine/cella.ts)
}
/** What a man who served his captor will hear in the Forum when he comes home, for the hints. */
const servedNote = (s: GameState): string => (s.flags.captServed ? `; at Rome, dignitas ${sgn(CAPT.servedHomeDig)} for the master you served` : '');
function ransomBlock(s: GameState): string | null {
  const c = captorOf(s.sflags.capt);
  if (c.ransom !== 'house' && s.flags.captSold === undefined) return whyOf(s, c) ?? 'No ransom is asked.';
  const price = s.flags.captPrice ?? 0;
  return s.player.money < price ? `Your house ${inHand(s, 'has')}; the price is ${den(price)}.` : null;
}

/** Out of the rout alive. A man of Cannae has the Senate's judgement still to face: the soldier is held for the decree
 *  that sends the survivors to Sicily, and the staff officer reaches Canusium the night Scipio draws his sword
 *  (engine/cannenses.ts, R469). */
function survived(s: GameState, c: { hw?: unknown; ch?: unknown; seat?: unknown }): void {
  if (c.hw !== 'hannibal' || c.ch !== 'cannae') return;
  if (c.seat === 'ranks' && s.player.soldier) s.flags.cannRanks = 1;
  else if (c.seat === 'staff' && !s.pending.some((e) => e.eventId === 'cann_oath')) s.pending.push({ eventId: 'cann_oath', ctx: {} });
}

EXTRA.odds = escapeOdds; EXTRA.home = (s) => comeHome(s, 'escape');
EXTRA.free = (s) => `dignitas ${sgn(CAPT.escapeDig)}, popularity ${sgn(CAPT.escapePop)}${s.flags.captServed ? `, dignitas ${sgn(CAPT.servedHomeDig)} for the master you served` : ''}`;

// —— the scenes ——
const ev: Record<string, EventDef> = {};

ev.capt_rout = {
  id: 'capt_rout', image: '⚔', title: () => 'The Rout',
  valid: (s) => !captive(s) && player(s).alive && !player(s).exiled,
  text: (s, c) => {
    const key = `${c.hw}.${c.ch}`;
    const day = ROUT_LINES[key] ?? `The day is lost. The line has broken, and ${captorOwn(captorOf(String(c.hw)).who)} men are riding down the Romans who run.`;
    const you = c.train ? 'You hold no rank here. You rode with him as a friend, on a good horse, in a good cloak, and there is a price on a man like that; the enemy can see it from the other side of the field.' : c.seat === 'staff' ? 'As one of the general\'s officers you are a prize worth a ransom, and the enemy knows a red cloak when he sees one.'
      : (s.player.soldier?.rank ?? 0) >= 3 ? 'The men of your century who are still on their feet are looking to you.' : 'A few men of your tent are still with you.';
    return `${day}\n\n${you}`;
  },
  options: [
    {
      label: 'Gather the men who will follow, and cut your way out tonight.',
      labelFn: (_s, c) => BREAK_LABELS[`${c.hw}.${c.ch}`] ?? 'Gather the men who will follow, and cut your way out tonight.',
      hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', CAPT.breakDiff))}: you break out with a band of men (dignitas ${sgn(CAPT.breakDig)}, popularity ${sgn(CAPT.breakPop)}, stress ${sgn(CAPT.breakStress)}); otherwise you are wounded (${sgn(CAPT.breakWound)} Health) and taken`,
      effect: (s, c) => {
        if (fx.roll(s, fx.checkChance(s, 'martial', CAPT.breakDiff))) {
          survived(s, c);
          return fx.join('You go out through the enemy in the dark with the men who would follow, and you are in a Roman camp by morning', fx.dignitas(s, CAPT.breakDig), fx.popularity(s, CAPT.breakPop), fx.stress(s, CAPT.breakStress));
        }
        return fx.join('You do not get through. A spear-shaft takes you across the head, and you wake with your hands tied', fx.health(s, CAPT.breakWound), takeCaptive(s, String(c.hw), c.seat === 'staff' ? 'staff' : 'ranks', String(c.ch)));
      },
    },
    {
      label: 'Lie among the dead until dark, and slip away alone.',
      hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', CAPT.hideDiff))}: you reach the Roman lines alone (stress ${sgn(CAPT.hideStress)}); otherwise you are found at dawn and taken`,
      effect: (s, c) => {
        if (fx.roll(s, fx.checkChance(s, 'intrigue', CAPT.hideDiff))) { survived(s, c); return fx.join('You lie among the dead until the enemy\'s fires burn low, then crawl out of the field and walk all night', fx.stress(s, CAPT.hideStress)); }
        return fx.join('At first light the enemy\'s boys come through the field to strip the dead, and one of them finds you breathing', takeCaptive(s, String(c.hw), c.seat === 'staff' ? 'staff' : 'ranks', String(c.ch)));
      },
    },
    {
      label: 'Lay down your arms with the rest.',
      labelFn: (_s, c) => SURRENDER_LABELS[`${c.hw}.${c.ch}`] ?? 'Lay down your arms with the rest.',
      hint: (s, c) => {
        const k = captorOf(String(c.hw));
        const seat: CaptSeat = c.seat === 'staff' ? 'staff' : 'ranks';
        return `You are taken unhurt (100%): ${k.who} ${captorMany(k.who) ? 'hold' : 'holds'} you${k.ransom === 'house' ? `, and will sell you back for ${den(priceFor(s, k.price, seat))}` : ', and will not sell you back'}`;
      },
      effect: (s, c) => takeCaptive(s, String(c.hw), c.seat === 'staff' ? 'staff' : 'ranks', String(c.ch)),
    },
  ],
};

ev.capt_season = {
  id: 'capt_season', image: '⛓', title: () => 'A Prisoner',
  valid: (s) => captive(s) && player(s).alive,
  text: (s) => {
    const c = captorOf(s.sflags.capt);
    const sold = s.flags.captSoldNews && c.sold ? `${c.sold.line}\n\n` : '';
    const served = s.flags.captServed && c.serve ? ` ${c.serve.line}.` : '';
    const a = age(s, player(s));
    return `${seasonOf(s.month)} of ${yearLabel(s.year)}, ${heldFor(s)} after you were taken. You are ${a} years old.\n\n${sold}You are held in ${s.sflags.captAt ?? c.camp}.${served} Your house ${inHand(s, 'has')}.`;
  },
  options: [
    {
      label: 'Send word to your house to pay the ransom.',
      blocked: (s) => ransomBlock(s),
      hint: (s) => {
        const c = captorOf(s.sflags.capt);
        if (c.ransom !== 'house' && s.flags.captSold === undefined) return `No price is asked (0 denarii); ${heldFor(s)} held so far`;
        return `${den(s.flags.captPrice ?? 0)} from your house: you are home within two months (dignitas ${sgn(CAPT.ransomDig)}: a man who was bought back)${servedNote(s)}; ${heldFor(s)} held so far`;
      },
      effect: (s) => {
        const price = s.flags.captPrice ?? 0;
        return fx.join('Your freedman comes with the silver and a letter from home, and you go down to the coast with him', fx.money(s, -price), comeHome(s, 'ransom'));
      },
    },
    {
      label: 'Try to escape.',
      hint: (s) => `${pct(escapeOdds(s))} (the better of your martial and intrigue): you reach Roman ground (dignitas ${sgn(CAPT.escapeDig)}, popularity ${sgn(CAPT.escapePop)}${servedNote(s)}); otherwise you are caught and beaten (${sgn(CAPT.escapeFailHealth)} Health, stress ${sgn(CAPT.escapeFailStress)}) and watched more closely`,
      effect: (s) => {
        if (fx.roll(s, escapeOdds(s))) return fx.join('You go over the wall on a moonless night and walk by the stars until you reach Roman ground', comeHome(s, 'escape'));
        s.flags.captTries = (s.flags.captTries ?? 0) + 1;
        return fx.join('You are run down before morning and dragged back, and they beat you in front of the other prisoners', fx.health(s, CAPT.escapeFailHealth), fx.stress(s, CAPT.escapeFailStress));
      },
    },
    {
      label: 'Send word to the friend of your house at the court.',
      labelFn: (s) => { const x = friendAtCourt(s); return x ? `Send word to ${x.name}, the friend of your house at the court.` : 'Send word to the friend of your house at the court.'; },
      hidden: (s) => !friendAtCourt(s),
      blocked: (s) => (friendAtCourt(s) ? null : 'No friend of your house is at the court.'),
      hint: (s) => { const x = friendAtCourt(s); return x ? `${pct(friendOdds(s, x))} he wins your release (his regard for your house ${sgn(CAPT.friendCost)}: he spends his credit${servedNote(s)}); otherwise his regard ${sgn(CAPT.friendFail)}` : 'No one to ask (0%)'; },
      effect: (s) => {
        const x = friendAtCourt(s)!;
        s.flags.captFriend = 1;
        if (fx.roll(s, friendOdds(s, x))) {
          const d = moveRegard(s, x, CAPT.friendCost);
          noteExterus(s, x, 'won a Roman of your house his release from captivity', { regard: false });
          return fx.join(`${x.name} goes to the court for you, and one morning the guards unlock your door and give you a horse`, `${x.name}'s regard for your house ${sgn(d)}`, comeHome(s, 'friend'));
        }
        const d = moveRegard(s, x, CAPT.friendFail);
        noteExterus(s, x, 'could not win a Roman of your house his release from captivity', { regard: false });
        return fx.join(`${x.name} writes that he has tried and cannot move them, and that he is sorry`, `${x.name}'s regard for your house ${sgn(d)}`);
      },
    },
    {
      label: 'Take your captor\'s service.',
      labelFn: (s) => captorOf(s.sflags.capt).serve?.label ?? 'Take your captor\'s service.',
      hidden: (s) => !captorOf(s.sflags.capt).serve || !!s.flags.captServed,
      blocked: (s) => (!captorOf(s.sflags.capt).serve ? 'No service is offered here.' : s.flags.captServed ? 'You serve already.' : null),
      hint: () => `Stress ${sgn(CAPT.serveStress)}, dignitas ${sgn(CAPT.serveDig)}; at Rome, if you ever come home, dignitas ${sgn(CAPT.servedHomeDig)}`,
      effect: (s) => {
        s.flags.captServed = 1;
        return fx.join(captorOf(s.sflags.capt).serve!.line, fx.stress(s, CAPT.serveStress), fx.dignitas(s, CAPT.serveDig));
      },
    },
    {
      label: 'Endure it, and wait.',
      hint: (s) => `Stress ${sgn(CAPT.waitStress)}: another ${CAPT.season} months (${heldFor(s)} held so far)`,
      effect: (s) => fx.join('You keep your head down, count the days, and teach the younger prisoners to do the same', fx.stress(s, CAPT.waitStress)),
    },
  ],
};
// the news of a sale is told once, in the next half-year's scene
const seasonEffects = ev.capt_season.options.map((o) => o.effect);
ev.capt_season.options.forEach((o, i) => { o.effect = (s, c) => { delete s.flags.captSoldNews; return seasonEffects[i](s, c); }; });

/** Held where the road home is a sea; from the rest one walks. */
const BY_SEA = new Set(['hannibal', 'carrhae', 'mithridates', 'lucullus', 'jugurtha', 'numantia', 'servile', 'aristonicus', 'sertorius', 'jewish', 'parthia2']);
ev.capt_home = {
  id: 'capt_home', image: '🏛', title: () => 'Home from Captivity',
  valid: (s) => captive(s) && player(s).alive,
  text: (s, c) => {
    const k = captorOf(s.sflags.capt);
    const where = s.sflags.captAt ?? k.camp;
    if (c.how === 'dated' && k.freed) return k.freed.line;
    if (c.how === 'exchange') return `After ${heldFor(s)} in ${where} you are brought down to the frontier with a column of prisoners, and exchanged for men of ${k.who} on a riverbank.`;
    return `The war is over, and by its peace Rome's prisoners come home. After ${heldFor(s)} in ${where} ${BY_SEA.has(s.sflags.capt ?? '') ? 'you are marched down to the coast with the others and put on a ship for Italy' : 'you are marched down to the frontier with the others, and counted over to a Roman officer, and set on the road to Italy'}.`;
  },
  options: [{
    label: 'Go home to Rome.',
    hint: (s, c) => `${isCitizen(s) ? 'Your rights as a citizen are restored' : 'You are free'}; stress ${sgn(CAPT.homeStress)}${c.how === 'dated' || c.how === 'exchange' ? '' : `, popularity ${sgn(CAPT.peacePop)}`}${servedNote(s).replace('; at Rome,', ',')}`,
    effect: (s, c) => comeHome(s, c.how === 'dated' || c.how === 'exchange' ? c.how : 'peace'),
  }],
};

// — the dangers of the places —
const dies = (s: GameState, cause: string): string => { clearCapt(s); playerDies(s, cause); return 'You die'; };
/** The priestesses of the Cimbri (Strabo 7.2.3). */
const CIMBRI = { pass: 0.7, fightDiff: 10 } as const;
ev.capt_peril_cimbri = {
  id: 'capt_peril_cimbri', image: '⚱', title: () => 'The Priestesses',
  valid: (s) => captive(s) && player(s).alive,
  text: () => 'The priestesses of the Cimbri come through the camp for prisoners: grey-haired women, barefoot, in white linen with bronze girdles. The men they choose are garlanded and led up a ladder to a great bronze cauldron, and their throats are cut over its rim so that the women can read the future in the blood. They are walking along the line of prisoners now, looking at each man\'s face.',
  options: [
    { label: 'Stand still, look at the ground, and trust your gods.', hint: () => `${pct(CIMBRI.pass)} they pass you by; otherwise you are chosen, and you die`,
      effect: (s) => (fx.roll(s, CIMBRI.pass) ? fx.join('An old woman stops in front of you, looks at you for a long moment, and walks on', fx.stress(s, 10)) : dies(s, 'over the cauldron of the priestesses of the Cimbri')) },
    { label: 'Break from the line and run for the river.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', CIMBRI.fightDiff))}: you escape into the reeds and reach Roman ground; otherwise they cut you down`,
      effect: (s) => (fx.roll(s, fx.checkChance(s, 'martial', CIMBRI.fightDiff)) ? fx.join('You knock down the warrior beside you and run, and you are in the reeds before they find their spears', comeHome(s, 'escape')) : dies(s, 'cut down by the Cimbri as he ran for the river')) },
  ],
};
/** Crixus' funeral games (Appian, Civil Wars 1.117). */
const CRIXUS = { fightDiff: 9, fightDie: 0.5, fightWound: -20, runDiff: 9 } as const;
ev.capt_peril_crixus = {
  id: 'capt_peril_crixus', image: '🗡', title: () => 'The Funeral of Crixus',
  valid: (s) => captive(s) && player(s).alive,
  text: () => 'Crixus is dead, and Spartacus holds funeral games for him in the Roman way, with Romans for gladiators. Three hundred of the prisoners are given swords and set to fight one another in pairs before the slave army, as Romans once made slaves fight at the funerals of their great men. The man you are paired with was a baker in Capua. He is shaking.',
  options: [
    { label: 'Fight him.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', CRIXUS.fightDiff))}: you live, and he does not (stress +15); otherwise ${pct(CRIXUS.fightDie)} you die, else you are badly wounded (${sgn(CRIXUS.fightWound)} Health)`,
      effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'martial', CRIXUS.fightDiff))) return fx.join('You kill the baker from Capua, and the slaves cheer', fx.stress(s, 15));
        return fx.roll(s, CRIXUS.fightDie) ? dies(s, 'in the funeral games of Crixus, fighting a fellow Roman for the slaves\' entertainment') : fx.join('He is luckier than you are, and the slaves carry you off the field still breathing', fx.health(s, CRIXUS.fightWound));
      } },
    { label: 'Break for the hills in the noise of the games.', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', CRIXUS.runDiff))}: you get away to a Roman camp; otherwise you are caught, and killed`,
      effect: (s) => (fx.roll(s, fx.checkChance(s, 'intrigue', CRIXUS.runDiff)) ? fx.join('While every eye is on the sand you slip behind the wagons and away into the hills', comeHome(s, 'escape')) : dies(s, 'caught running from the funeral games of Crixus')) },
  ],
};
/** The lots for the fire (Caesar, Gallic War 1.53, 6.16). */
const FIRE = { spared: 0.75, runDiff: 10 } as const;
ev.capt_peril_fire = {
  id: 'capt_peril_fire', image: '🔥', title: () => 'The Lots',
  valid: (s) => captive(s) && player(s).alive,
  text: () => 'The Gauls are building a great figure of wicker for their gods, to be filled with men and burned. In front of you, three times, their priests cast lots whether you are to go into it now or be kept for another day.',
  options: [
    { label: 'Watch the lots fall.', hint: () => `${pct(FIRE.spared)} you are kept for another day; otherwise you are burned`,
      effect: (s) => (fx.roll(s, FIRE.spared) ? fx.join('Three times the lot falls the same way: you are to be kept', fx.stress(s, 12)) : dies(s, 'burned in a wicker figure to the gods of the Gauls')) },
    { label: 'Break free while they argue over the lots.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', FIRE.runDiff))}: you get away to a Roman camp; otherwise they throw you into the wicker with the rest`,
      effect: (s) => (fx.roll(s, fx.checkChance(s, 'martial', FIRE.runDiff)) ? fx.join('You are over the rampart before the priests can call out, and in a Roman camp by night', comeHome(s, 'escape')) : dies(s, 'burned in a wicker figure to the gods of the Gauls')) },
  ],
};
/** Decebalus' prisoner (Dio 68.12). */
const LONGINUS = { prestige: 10, dig: 3, runDiff: 11, runFail: -15 } as const;
ev.capt_peril_longinus = {
  id: 'capt_peril_longinus', image: '⚱', title: () => 'Decebalus\' Bargain',
  valid: (s) => captive(s) && player(s).alive,
  text: () => 'Decebalus has sent to Caesar: he will give you back alive if Caesar grants him peace, the land as far as the Danube, and the cost of the war. He has had you brought before him to tell you so, and he is pleased with himself. Your freedman has been allowed to come to you, and he has brought a small jar from your baggage.',
  options: [
    { label: 'Write to Caesar that Rome must not buy you back.', hint: () => `Dignitas ${sgn(LONGINUS.dig)}: Decebalus keeps you`,
      effect: (s) => fx.join('Your letter goes to Caesar by your freedman. Decebalus reads it first, and laughs, and keeps you', fx.dignitas(s, LONGINUS.dig)) },
    { label: 'Drink what is in the jar, so that Caesar\'s hands are free.', hint: () => `You die by your own hand (100%); your house's prestige ${sgn(LONGINUS.prestige)}`,
      effect: (s) => { s.families[s.playerFamilyId].prestige += LONGINUS.prestige; s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(player(s))}, a prisoner of Decebalus, took poison so that Caesar would not have to bargain for him.`); return fx.join(`House prestige ${sgn(LONGINUS.prestige)}`, dies(s, 'by poison in the hands of Decebalus, so that Caesar would not have to bargain for him')); } },
    { label: 'Send your freedman away, and try to get out the same night.', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', LONGINUS.runDiff))}: you reach the Roman lines; otherwise you are caught and beaten (${sgn(LONGINUS.runFail)} Health)`,
      effect: (s) => (fx.roll(s, fx.checkChance(s, 'intrigue', LONGINUS.runDiff)) ? fx.join('You go out of the fortress in your freedman\'s cloak while he sits in your place', comeHome(s, 'escape')) : fx.join('The guards catch you at the gate', fx.health(s, LONGINUS.runFail))) },
  ],
};

Object.assign(EVENTS, ev);
