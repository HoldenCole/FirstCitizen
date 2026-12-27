// The Greek world at Rome's door (R471): the days on which Massilia, Syracuse, the Aetolians and the Achaeans came
// before the Senate, and the one Achaean of the thousand a Roman house might keep. A senator in his seat hears each day
// as a scene, one away on a post by a friend's letter (engine/litteraeCuriae.ts), anyone else in a line:
// - 218 BC: the envoys sent to Carthage after Saguntum came home by Spain and Gaul, and only the Massiliots welcomed
//   them, warning that Hannibal had bought the Gauls (Livy 21.20.7–9); the consul Publius Scipio's fleet ran from Pisa
//   along the coast to Massilia (Livy 21.26.3; Polybius 3.41.4–9), while the other consul gathered ships at Lilybaeum
//   for Africa (Livy 21.17.6);
// - 216 BC: Hiero of Syracuse sent 300,000 measures of wheat, 200,000 of barley, a thousand archers and slingers "against
//   the Balearians and Moors", and a golden Victory of 220 pounds after the disaster at the lake, and the Senate set her
//   up in the temple of Jupiter on the Capitol (Livy 22.37);
// - 191 BC: the Aetolians gave themselves into the "faith" of the Roman people, and the consul Manius Acilius Glabrio
//   showed their general Phaeneas what Romans meant by it with a chain and an iron collar, until the men about him
//   begged him to remember the envoys' office and he gave them ten days' truce (Polybius 20.9–10; Livy 36.27–29);
// - 150 BC: the three hundred left of the thousand Achaeans held in Italy were sent home after Cato, whom Scipio
//   Aemilianus had asked to speak for his friend Polybius, asked whether some old Greeks were to be buried by Roman
//   undertakers or Achaean ones (Polybius 35.6; Plutarch, Cato Maior 9.2–3; Pausanias 7.10.12);
// - 125 BC: Massilia asked help against the Salluvii, and the Senate sent the consul Marcus Fulvius Flaccus, whose
//   bill to make the Italian allies citizens went over the Alps with him; Fregellae rose the same year (Livy,
//   Periochae 60; Appian, Civil Wars 1.34; Valerius Maximus 9.5.1).
// The thousand Achaeans Callicrates named as Rome's enemies were brought to Italy in 167 BC and shared out among the
// towns of Etruria, untried (Pausanias 7.10.7–11; Polybius 30.13, 30.32); Polybius alone stayed in Rome, because the
// sons of Aemilius Paullus asked the praetor for him, and he taught young Scipio Aemilianus and hunted with him
// (Polybius 31.23–25, 31.29). A senator of standing in Rome in 167–166 BC may ask for one of them in the same way: he
// lives in the house, asks how Rome is governed (Polybius 6.11.11), waits through the embassies the Senate turns away
// (in 155 BC the praetor Aulus Postumius put the question three ways and the release failed: Polybius 33.1.3–8), goes
// home in 150 with the rest, and writes in 146 when Critolaus has taken the League to war (Polybius 38.10–13;
// Pausanias 7.14–15). The siege of Massilia in 49 BC (Caesar, Civil War 1.34–36, 2.1–22) is a scene for a man in the
// siege lines, or for an exile living in the city. Rhodes before the House in 167 BC is engine/patresGentes.ts'
// pg_rhodes; this module tells it in a line when that day cannot be held.
import type { GameState, Person } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { foreignOf } from './foreignState';
import { living } from './arcs';
import { addOpinion, houseHasMasks, log, player, playerFamilyMembers, rankOf } from './util';
import { caesarsWar } from './timeline';
import { livesAt } from './place';
import { chance, clamp, pick } from './rng';
import * as fx from './effects';
import { held, houseDay, registerDays, type LetterDay } from './litteraeCuriae';
import { knowExterus } from './exteri';
import { HOME_REGARD } from './hostage';
import { exileSeat } from './exsiliumState';
import { SENTENTIAE, holds as pgHolds } from './patresGentes';

type Ctx = Record<string, string | number>;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const cap = (t: string) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

/** The effects of each choice (the hints read these). */
export const GRAECIA = {
  // 218 BC: Massilia's warning
  maScipioDig: 1, maScipioRegard: 5,
  maThankRegard: 10,
  maDoubtOpt: 1, maDoubtRegard: -5,
  // 216 BC: Hiero's gifts
  hiVictoryDig: 1, hiVictoryRegard: 10,
  hiArchersInf: 1, hiArchersRegard: 5,
  hiGoldPop: 1, hiGoldRegard: -10,
  // 191 BC: the faith of the Romans
  aeBackOpt: 1, aeBackRegard: -10,
  aeFaithDig: 1, aeFaithOpt: -1, aeFaithRegard: 10,
  // 125 BC: Flaccus sent to Massilia
  flSendOpt: 2, flSendRegard: 5,
  flBillPop: 2, flBillOpt: -2, flBillRegard: -5,
  // 150 BC: the old Greeks
  ogHomeCato: 3, ogHomeRegard: 5, ogHomeMem: 1,
  ogKeepOpt: 1, ogKeepRegard: -10, ogKeepMem: -2,
  // the Achaean in your house: a month's chance of the offer, and of his scene in the years after
  offerChance: 0.1, sceneChance: 0.1,
  keep: 1_500, keepMem: 1, keepCato: -2,
  huntStress: -3, huntMem: 1, booksDig: 1, booksMem: -1,
  talkLearn: 1, talkMem: 1, curtOpt: 1, curtMem: -1,
  // 155 BC: the vote on the thousand
  voteFreeMem: 2, voteFreeOpt: -1, voteFreeRegard: 5,
  voteKeepMem: -2, voteKeepOpt: 1, voteAwayMem: -1,
  /** the Achaeans' regard when he goes home with no love for your house (HOME_REGARD when he goes its friend) */
  homeBad: -10,
  // 146 BC: his letter
  speakOpt: -2, speakRegard: 10,
  writeInf: 2, writeRegard: 5,
  // 49 BC: the siege of Massilia
  towerSkill: 9, towerRenown: 4, towerDig: 2, towerHurt: -10,
  coverStress: 2,
  wallRegard: 10, wallRisk: 0.25, wallHurt: -10,
} as const;
const G = GRAECIA;

const CATO = ['cato_e'];
/** A people that stands this year (and has not fallen in this game). */
const stands = (s: GameState, id: string): boolean => !!POWER_DEFS[id] && powerExists(POWER_DEFS[id], s.year) && !s.foreign?.[id]?.gone;
/** A senator in his seat: in Rome, not in exile, not away with an army or on a post. */
const inHouse = (s: GameState): boolean => {
  const pc = player(s);
  return !!pc?.alive && !pc.exiled && pc.senator && s.player.inRome && !s.player.command && !s.player.post && !s.player.staffPost;
};
const manOf = (s: GameState, keys: string[]): Person | undefined => keys.map((k) => living(s, k)).find((p): p is Person => !!p);
const joinHint = (...parts: string[]) => cap(parts.filter(Boolean).join('; ')) || 'Nothing changes';

// ————— effects —————

/** A people's regard for you moves (while it stands). */
function regard(s: GameState, id: string, label: string, d: number): string {
  if (!stands(s, id)) return '';
  const f = foreignOf(s, id);
  const before = f.you ?? 0;
  f.you = clamp(before + d, -100, 100);
  return `${label} regard for you ${sg(f.you - before)}`;
}
const regardHint = (s: GameState, id: string, label: string, d: number): string => (stands(s, id) ? `${label} regard for you ${sg(d)}` : '');
function opinion(s: GameState, keys: string[], name: string, d: number): string {
  const p = manOf(s, keys);
  if (!p) return '';
  addOpinion(p, d, 'what you said in the House');
  return `${name}'s opinion of you ${sg(d)}`;
}
const opHint = (s: GameState, keys: string[], name: string, d: number): string => (manOf(s, keys) ? `${name}'s opinion of you ${sg(d)}` : '');

// ————— the House's days —————

interface Dies {
  id: string;
  year: number;
  /** the month the House hears it (0 January … 11 December), and the last month it may wait for a senator out of his seat */
  month: number;
  until: number;
  /** the people it is about: it must stand */
  power: string;
  /** the line a man not in the House hears */
  away: (s: GameState) => string;
}
export const DIES: Dies[] = [
  // Livy 21.20.7–9, 21.26.3
  { id: 'gr_massilia_218', year: -218, month: 5, until: 8, power: 'massilia',
    away: () => 'The envoys the Senate sent to Carthage after Saguntum fell have come home by way of Spain and Gaul. Only the Massiliots welcomed them as friends, and warned them that Hannibal has bought the Gauls with gold as far as the Rhône and the Alps.' },
  // Livy 22.37
  { id: 'gr_hiero_216', year: -216, month: 1, until: 5, power: 'syracuse',
    away: () => 'King Hiero of Syracuse has sent grain, a thousand archers and slingers, and a golden Victory of two hundred and twenty pounds, to comfort Rome for the army lost at the lake. The Senate has set her up in the temple of Jupiter on the Capitol.' },
  // Polybius 20.9–10; Livy 36.27–29
  { id: 'gr_fides_191', year: -191, month: 7, until: 11, power: 'aetolians',
    away: () => 'The Aetolians gave themselves into the faith of the Roman people, and learned too late what Romans mean by it: when their general Phaeneas refused the consul Glabrio\'s terms, the consul sent for a chain. They have ten days\' truce to decide.' },
  // Livy, Periochae 60; Appian, Civil Wars 1.34
  { id: 'gr_flaccus_125', year: -125, month: 2, until: 6, power: 'massilia',
    away: () => 'Massilia has asked Rome for help against the Salluvii, who burn its farms up to the walls, and the Senate has sent the consul Fulvius Flaccus over the Alps to give it. His bill to make the Italian allies citizens goes with him.' },
  // Polybius 35.6; Plutarch, Cato Maior 9.2–3; Pausanias 7.10.12
  { id: 'gr_graeci_150', year: -150, month: 2, until: 8, power: 'achaeans',
    away: (s) => `The Senate has sent home the Achaeans held in Italy since the war with Perseus: about three hundred are left of the thousand.${manOf(s, CATO) ? ' Old Cato settled it, asking whether some old Greeks were to be buried by Roman undertakers or Achaean ones.' : ''}` },
];
const diesOf = (id: string): Dies => DIES.find((d) => d.id === id)!;
/** The day's premise holds: its people stand, and the Republic is not at war with itself. */
const dayHolds = (s: GameState, d: Dies): boolean => stands(s, d.power) && s.era !== 'civil_war' && !(d.id === 'gr_hiero_216' && s.sflags.hwc_hannibal_trasimene === 'won'); // no comfort is sent for an army that was not lost (R848)
const stillHolds = (id: string) => (s: GameState): boolean => dayHolds(s, diesOf(id)) && inHouse(s);

// ————— the Achaean in your house —————

/** The men a house might take in, and their cities (none of them a general of the League in these years). */
const ACHAEANS: [string, string][] = [['Lycon', 'Megalopolis'], ['Archippus', 'Aegium'], ['Stratius', 'Tritaea'], ['Theodoridas', 'Sicyon'], ['Agesias', 'Dyme'], ['Callistratus', 'Patrae']];
interface Achaean { name: string; city: string }
/** He lives in your house ("name|city" in sflags.grAchaios), or has gone home from it (sflags.grAchaiosHome). */
const guest = (s: GameState, key: 'grAchaios' | 'grAchaiosHome' = 'grAchaios'): Achaean | undefined => {
  const [name, city] = (s.sflags[key] ?? '').split('|');
  return name ? { name, city: city || 'Achaea' } : undefined;
};
const bondOf = (s: GameState) => s.flags.grAchaiosBond ?? 0;
const memory = (s: GameState, d: number): string => { s.flags.grAchaiosBond = bondOf(s) + d; return `his memory of your house ${sg(d)} (now ${num(bondOf(s))})`; };
const mem = (d: number) => `his memory of your house ${sg(d)}`;
/** The years he has lived in your house. */
const yearsWith = (s: GameState): number => Math.max(1, s.year - (s.flags.grAchaiosFrom ?? s.year));
/** What his memory of your house is worth when the Senate lets the thousand go. */
const worth = () => `when the Senate lets the thousand go, a memory of 0 or more: the Achaeans' regard for you +${HOME_REGARD}, and he your guest-friend; below 0: their regard ${sg(G.homeBad)}`;
/** A son of the house between eight and twenty-two, at home. */
const sonOf = (s: GameState): Person | undefined =>
  playerFamilyMembers(s).find((p) => p.gender === 'm' && p.id !== s.playerId && s.year - p.birthYear >= 8 && s.year - p.birthYear <= 22);

/** May one of the thousand be offered to you: a senator of praetorian rank or higher, at home in Rome, in the months the
 *  thousand were brought to Italy and shared out, with no king's son already lodged with you (engine/regii.ts). */
function offerable(s: GameState): boolean {
  const pc = player(s);
  if (!pc?.alive || !pc.senator || pc.exiled || rankOf(s, pc) < 3 || !s.player.inRome || s.player.command) return false;
  if (s.sflags.regius || s.flags.grAchaiosOffered !== undefined || !stands(s, 'achaeans')) return false;
  return (s.year === -167 && s.month >= 8) || s.year === -166;
}

const OPEN: Opening[] = [
  { text: (_s, c) => `The thousand Achaeans whom their own countrymen named as Rome's enemies have been brought to Italy, and the Senate, without trying one of them, has ordered them shared out among the towns of Etruria. A friend of yours who served in Greece brings one of them to your door: ${String(c.n)} of ${String(c.t)}, a cavalry officer of the League who has read every historian worth reading.` },
  { text: (_s, c) => `A man in a grey Greek cloak is waiting in your atrium with a letter from the praetor: ${String(c.n)} of ${String(c.t)}, one of the thousand Achaeans sent to Italy after the war with Perseus, a cavalry officer of the League who has read every historian worth reading.` },
  { text: (_s, c) => `The carts that will take the Achaean hostages north to the towns of Etruria leave from the Campus tomorrow. Tonight one of them, ${String(c.n)} of ${String(c.t)}, a cavalry officer of the League who has read every historian worth reading, has been brought to your house by a senator who knew him in Greece.` },
];

/** He goes home with the rest: his record and his court remember how your house kept him. */
function goHome(s: GameState, g: Achaean): void {
  const b = bondOf(s);
  const years = yearsWith(s);
  delete s.sflags.grAchaios; delete s.flags.grAchaiosFrom; delete s.flags.grAchaiosStage; delete s.flags.grAchaiosBond;
  const f = stands(s, 'achaeans') ? foreignOf(s, 'achaeans') : undefined;
  const y0 = f?.you ?? 0;
  if (b >= 0) {
    knowExterus(s, 'achaeans', g.name, 'hostage', { at: 'home', note: 'went home from your house Rome\'s friend' });
    s.sflags.grAchaiosHome = `${g.name}|${g.city}`;
    let tie = '';
    if (f) {
      f.you = clamp(y0 + HOME_REGARD, -100, 100);
      if (!f.friend) { f.friend = g.name; tie = `; ${g.name} is your guest-friend among the Achaeans`; }
    }
    const dy = (f?.you ?? y0) - y0;
    log(s, `${g.name} goes home to ${g.city} with the rest of the Achaeans the Senate has let go, after ${years} years in your house. He goes Rome's friend, and yours${dy ? `: the Achaeans' regard for you ${sg(dy)}` : ''}${tie}.`, 'good');
  } else {
    knowExterus(s, 'achaeans', g.name, 'hostage', { at: 'home', note: 'went home from your house glad to be gone' });
    if (f) f.you = clamp(y0 + G.homeBad, -100, 100);
    const dy = (f?.you ?? y0) - y0;
    log(s, `${g.name} goes home to ${g.city} with the rest of the Achaeans the Senate has let go, after ${years} years in your house, and does not look back at your door${dy ? `: the Achaeans' regard for you ${sg(dy)}` : ''}.`, 'bad');
  }
}
/** A line in his record, while your house knows him. */
const noteHim = (s: GameState, name: string, note: string) => { knowExterus(s, 'achaeans', name, 'hostage', { note }); };

function achaios(s: GameState): void {
  const pc = player(s);
  const g = guest(s);
  // he goes home with the rest when the House has let them go (whatever was said), and no later than 149 BC
  if (g && ((s.flags.gr_graeci_150 !== undefined && !s.pending.some((p) => p.eventId === 'gr_graeci_150')) || s.year > -150)) { goHome(s, g); return; }
  if (!pc?.alive) return;
  // his letter in the year of Corinth, before the city falls; and his last word after it
  const home = guest(s, 'grAchaiosHome');
  if (home && s.year === -146 && s.month >= 2 && s.month <= 7 && s.flags.grAchaiosPlea === undefined && stands(s, 'achaeans') && s.pending.length <= 2) {
    s.flags.grAchaiosPlea = s.year;
    s.pending.push({ eventId: 'gr_achaios_plea', ctx: { n: home.name, t: home.city } });
    return;
  }
  if (home && (s.year > -146 || (s.year === -146 && s.month >= 9))) {
    delete s.sflags.grAchaiosHome;
    if (s.year === -146) log(s, `A last letter comes from ${home.name} in ${home.city}. Corinth is burned, its men killed and its women and children sold, and the League is broken up into its cities. ${home.city} stands, he writes, and he is alive; he does not say what it cost him.`, 'world');
    return;
  }
  if (s.pending.length) return;
  if (g) {
    // 155 BC: the House votes on the thousand again (a man out of his seat that year misses it)
    if (s.year === -155 && s.month >= 3 && s.flags.grAchaiosVote === undefined) {
      if (inHouse(s)) { s.flags.grAchaiosVote = s.year; s.pending.push({ eventId: 'gr_achaios_vote', ctx: { n: g.name, t: g.city } }); return; }
      if (s.month >= 10) s.flags.grAchaiosVote = s.year;
    }
    // a year or more after he came: the hunt with your son, or his questions about Rome
    if ((s.flags.grAchaiosStage ?? 0) < 1 && s.year - (s.flags.grAchaiosFrom ?? s.year) >= 1 && chance(s, G.sceneChance)) {
      s.flags.grAchaiosStage = 1;
      const son = sonOf(s);
      s.pending.push(son ? { eventId: 'gr_achaios_hunt', ctx: { n: g.name, t: g.city, son: son.id } } : { eventId: 'gr_achaios_talk', ctx: { n: g.name, t: g.city } });
    }
    return;
  }
  if (offerable(s) && chance(s, G.offerChance)) {
    s.flags.grAchaiosOffered = s.year;
    const [n, t] = pick(s, ACHAEANS);
    const ctx: Ctx = { n, t };
    ctx.o = rollOpening(s, 'gr_achaios', OPEN, ctx);
    s.pending.push({ eventId: 'gr_achaios', ctx });
  }
}
/** He came to live in your house. */
function takeIn(s: GameState, c: Ctx): void {
  s.sflags.grAchaios = `${String(c.n)}|${String(c.t)}`;
  s.flags.grAchaiosFrom = s.year;
  s.flags.grAchaiosBond = 0;
  knowExterus(s, 'achaeans', String(c.n), 'hostage', { born: s.year - 30, at: 'house', note: 'lodged in your house as one of the thousand Achaeans held in Italy' });
}
const here = (s: GameState, c: Ctx) => guest(s)?.name === String(c.n);

// ————— Rhodes, 167 BC, when the House's own day cannot be held —————

const RHODES = SENTENTIAE.find((c) => c.id === 'pg_rhodes');
function rhodesLine(s: GameState): void {
  if (s.year !== -167 || s.month < 4 || s.flags.grRhodes !== undefined) return;
  s.flags.grRhodes = s.year;
  // the House's own day tells it (engine/patresGentes.ts); Gellius 6.3; Livy 45.20–25; Polybius 30.31
  if (!stands(s, 'rhodes') || (RHODES && pgHolds(s, RHODES))) return;
  log(s, 'The House has punished Rhodes, which offered to make peace between Rome and Perseus while the war was in doubt. There will be no war on the Rhodians, but Caria and Lycia are taken from them, and Delos is given to Athens as a free port to empty their harbour.', 'world');
}

// ————— the siege of Massilia, 49 BC —————

/** In the siege lines before Massilia: a soldier or an officer of the army in Transalpine Gaul. */
const inLines = (s: GameState): boolean => s.player.soldier?.province === 'gallia_transalpina' || s.player.staffPost?.province === 'gallia_transalpina';
/** Living at Massilia: an exile (engine/exsiliumState.ts), or a guest for the season (engine/abroad.ts). */
const exileThere = (s: GameState): boolean => (!!player(s)?.exiled && exileSeat(s)?.id === 'massilia') || livesAt(s, 'Massilia');
function siege(s: GameState): void {
  if (s.year !== -49 || s.month < 3 || s.month > 8 || s.flags.grSiege !== undefined || s.pending.length > 2) return;
  if (!player(s)?.alive || !stands(s, 'massilia') || !living(s, 'caesar') || !caesarsWar(s)) return;
  if (exileThere(s)) { s.flags.grSiege = s.year; s.pending.push({ eventId: 'gr_massilia_exile', ctx: {} }); return; }
  if (inLines(s)) { s.flags.grSiege = s.year; s.pending.push({ eventId: 'gr_massilia_siege', ctx: {} }); }
}
const towerOdds = (s: GameState) => fx.checkChance(s, 'martial', G.towerSkill);
const towerWin = (s: GameState) => (s.player.soldier ? `renown +${G.towerRenown}` : `dignitas +${G.towerDig}`);

/** Each month: a House day due this month comes to a senator in his seat as a scene, to one on a post as a letter, or
 *  to anyone else as a line; and the Achaean, the Rhodian line and the siege of Massilia when their time comes. */
export function graeciaMonthly(s: GameState): void {
  if (s.gameOver) return;
  for (const d of DIES) {
    const due = held(s, d.id) || (d.year === s.year && s.month >= d.month);
    if (!due || s.flags[d.id] !== undefined) continue;
    if (!dayHolds(s, d)) { s.flags[d.id] = s.year; delete s.flags[`lcWait_${d.id}`]; continue; }
    const way = houseDay(s, d.id, inHouse(s), d.year * 12 + d.until);
    if (way === 'wait') continue;
    s.flags[d.id] = s.year;
    if (way === 'scene') s.pending.push({ eventId: d.id, ctx: {} });
    else if (way === 'line') log(s, d.away(s), 'world');
  }
  rhodesLine(s);
  achaios(s);
  siege(s);
}

const EV: Record<string, EventDef> = {
  gr_massilia_218: {
    id: 'gr_massilia_218', image: '✉', title: () => 'Word from Massilia', valid: stillHolds('gr_massilia_218'),
    text: () => 'The envoys the Senate sent to Carthage after Saguntum fell have come home by way of Spain and Gaul, and their report is read in the House. In Spain the tribes laughed at them. In Gaul the young men came armed to the council to hear them, and the old men told them to look for friends elsewhere. Only at Massilia were they welcomed as friends: the Massiliots, who helped pay Rome\'s ransom to the Gauls a hundred and seventy years ago, had asked along every road into the interior, and told them plainly that Hannibal has bought the tribes with gold as far as the Rhône and the Alps.\n\nThe consuls have gone to their provinces. Publius Scipio is putting his legions on board at Pisa for Spain, where the House expects the war to be fought.',
    options: [
      { label: 'Move that Scipio\'s fleet put in at Massilia on its way to Spain.', hint: (s) => joinHint(`Dignitas +${G.maScipioDig}`, regardHint(s, 'massilia', 'Massilia\'s', G.maScipioRegard)),
        effect: (s) => fx.join('The fleet must sail along that coast anyway, you say, and the Massiliots will know where Hannibal is before anyone in Spain does. The House agrees: it costs the consul a day. In Massilia the six hundred hear that a Roman senator took their word', fx.dignitas(s, G.maScipioDig), regard(s, 'massilia', 'Massilia\'s', G.maScipioRegard)) },
      { label: 'Move a vote of thanks to the Massiliots, and a gift for their council.', hint: (s) => joinHint(regardHint(s, 'massilia', 'Massilia\'s', G.maThankRegard)),
        effect: (s) => fx.join('The House thanks the Massiliots for their faith and votes a gift of silver plate for their council house, where the six hundred have the decree read out', regard(s, 'massilia', 'Massilia\'s', G.maThankRegard)) },
      { label: 'Say no army can cross the Alps: the war will be fought in Spain.', hint: (s) => joinHint(`standing with the Optimates +${G.maDoubtOpt}`, regardHint(s, 'massilia', 'Massilia\'s', G.maDoubtRegard)),
        effect: (s) => fx.join('Most of the House thinks as you do. Hannibal will be fought in Spain, and in Africa, where the other consul is gathering ships at Lilybaeum. In Massilia they hear that a Roman senator thinks they cry wolf', fx.standing(s, 'optimates', G.maDoubtOpt), regard(s, 'massilia', 'Massilia\'s', G.maDoubtRegard)) },
    ],
  },
  gr_hiero_216: {
    id: 'gr_hiero_216', image: '🎁', title: () => 'King Hiero\'s Gifts', valid: stillHolds('gr_hiero_216'),
    text: () => 'A fleet from Syracuse has put in at Ostia with grain, and King Hiero\'s envoys stand before the House. Their king has heard of the consul Flaminius and his army lost by the lake, they say, and grieves as if the loss were his own. He sends three hundred thousand measures of wheat and two hundred thousand of barley, and will send more wherever the Senate wishes; a thousand archers and slingers, to answer the Balearic slingers and the Moorish javelin-men in Hannibal\'s army; and a Victory of gold weighing two hundred and twenty pounds. Let the Romans take her as an omen, and keep her for ever.\n\nHiero fought Rome once, in the first war with Carthage, and has kept faith with it for forty-seven years since.',
    options: [
      { label: 'Move that the Victory be set up in Jupiter\'s temple on the Capitol.', hint: (s) => joinHint(`Dignitas +${G.hiVictoryDig}`, regardHint(s, 'syracuse', 'Syracuse\'s', G.hiVictoryRegard)),
        effect: (s) => fx.join('The House accepts the omen. The Victory goes up the Capitol and is set in the temple of Jupiter Best and Greatest, and the envoys are told she will stand there as long as the city does. The grain goes to the consuls, and the archers with it', fx.dignitas(s, G.hiVictoryDig), regard(s, 'syracuse', 'Syracuse\'s', G.hiVictoryRegard)) },
      { label: 'Ask that the archers and slingers go to the consuls before the summer.', hint: (s) => joinHint(`Influence +${G.hiArchersInf}`, regardHint(s, 'syracuse', 'Syracuse\'s', G.hiArchersRegard)),
        effect: (s) => fx.join('Rome has spearmen enough, you say, and too few men who can answer Hannibal\'s slingers. The House sends the thousand straight to the consuls\' camp with the grain, and sets the Victory on the Capitol', fx.influence(s, G.hiArchersInf), regard(s, 'syracuse', 'Syracuse\'s', G.hiArchersRegard)) },
      { label: 'Say the Roman people pay for their own wars.', hint: (s) => joinHint(`Popularity +${G.hiGoldPop}`, regardHint(s, 'syracuse', 'Syracuse\'s', G.hiGoldRegard)),
        effect: (s) => fx.join('Rome has never yet been paid to fight, you say, and the crowd at the doors likes it. The House takes the Victory all the same, as an omen no one dares refuse, and the envoys go home and tell their king who spoke against his gift', fx.popularity(s, G.hiGoldPop), regard(s, 'syracuse', 'Syracuse\'s', G.hiGoldRegard)) },
    ],
  },
  gr_fides_191: {
    id: 'gr_fides_191', image: '⛓', title: () => 'The Faith of the Romans', valid: stillHolds('gr_fides_191'),
    text: () => 'A dispatch from the consul Manius Acilius Glabrio is read in the House. Heraclea has fallen, and the Aetolians sent their general Phaeneas to his camp to ask for peace. They gave themselves, they said, into the faith of the Roman people, and thought the words would win them mercy, as they would among Greeks. The consul took them as a Roman means them: a surrender without conditions. He ordered the Aetolians to hand over the men who had brought King Antiochus into Greece, and when Phaeneas answered that this was not the custom of the Greeks, Glabrio sent for a chain and an iron collar and had his lictors stand round the envoy. The officers about him begged him to remember that the man was an envoy, and he let the Aetolians go with ten days\' truce to think it over.\n\nThe fathers are asked to approve what their consul has done.',
    options: [
      { label: 'Back the consul: the Aetolians brought Antiochus into Greece.', hint: (s) => joinHint(`standing with the Optimates +${G.aeBackOpt}`, regardHint(s, 'aetolians', 'the Aetolians\'', G.aeBackRegard)),
        effect: (s) => fx.join('A people that invited a king into Greece against Rome should not haggle over the meaning of words, you say. The House approves its consul, and in Thermum they hear who spoke against them', fx.standing(s, 'optimates', G.aeBackOpt), regard(s, 'aetolians', 'the Aetolians\'', G.aeBackRegard)) },
      { label: 'Say the faith of the Romans is a promise, not a chain.', hint: (s) => joinHint(`Dignitas +${G.aeFaithDig}`, `standing with the Optimates ${sg(G.aeFaithOpt)}`, regardHint(s, 'aetolians', 'the Aetolians\'', G.aeFaithRegard)),
        effect: (s) => fx.join('Our fathers built a temple to Faith on the Capitol, you say, and men who trust her should find her a shelter. The House approves its consul all the same, but your words reach Thermum', fx.dignitas(s, G.aeFaithDig), fx.standing(s, 'optimates', G.aeFaithOpt), regard(s, 'aetolians', 'the Aetolians\'', G.aeFaithRegard)) },
      { label: 'Say nothing.', hint: () => 'Nothing changes',
        effect: () => 'The House approves its consul, and the Aetolians have their ten days to choose.' },
    ],
  },
  gr_flaccus_125: {
    id: 'gr_flaccus_125', image: '🛡️', title: () => 'Massilia Asks for Help', valid: stillHolds('gr_flaccus_125'),
    text: () => 'Envoys from Massilia, Rome\'s oldest friend beyond the Alps, stand before the House: the Salluvii, the Gauls of the hills behind their city, are burning their farms up to the walls, and the six hundred ask for a Roman army. In the same month the consul Marcus Fulvius Flaccus, a friend of the Gracchi, has laid a bill before the people to give the Italian allies the citizenship, and the right of appeal to those who would rather keep their own.\n\nHalf the House sees a way to be rid of both troubles at once: send the consul to Massilia.',
    options: [
      { label: 'Vote to send the consul Flaccus to help Massilia.', hint: (s) => joinHint(`standing with the Optimates +${G.flSendOpt}`, regardHint(s, 'massilia', 'Massilia\'s', G.flSendRegard)),
        effect: (s) => fx.join('The House votes him the war, and a consul must go where he is sent: his bill goes over the Alps with him and dies there. The Massiliots remember who voted them their army', fx.standing(s, 'optimates', G.flSendOpt), regard(s, 'massilia', 'Massilia\'s', G.flSendRegard)) },
      { label: 'Say the allies have waited long enough: hear the bill first.', hint: (s) => joinHint(`standing with the Populares +${G.flBillPop}`, `standing with the Optimates ${sg(G.flBillOpt)}`, regardHint(s, 'massilia', 'Massilia\'s', G.flBillRegard)),
        effect: (s) => fx.join('The allies have waited for an answer since Tiberius Gracchus, you say, and Massilia has walls. The House sends Flaccus anyway, and his bill is never voted. At Fregellae, men who were promised the citizenship begin to talk of taking it', fx.standing(s, 'populares', G.flBillPop), fx.standing(s, 'optimates', G.flBillOpt), regard(s, 'massilia', 'Massilia\'s', G.flBillRegard)) },
      { label: 'Vote with the House, and say nothing.', hint: () => 'Nothing changes',
        effect: () => 'The House sends Flaccus to Massilia, and his bill goes with him.' },
    ],
  },
  gr_graeci_150: {
    id: 'gr_graeci_150', image: '📜', title: () => 'Old Greeks', valid: stillHolds('gr_graeci_150'),
    text: (s) => {
      const g = guest(s);
      const cato = manOf(s, CATO)
        ? 'The House argues about it all morning. Then old Cato rises. "As if we had nothing to do," he says, "we sit here all day debating whether some old Greeks are to be buried by our undertakers or by the Achaeans."'
        : 'The House argues about it all morning, and the fathers grow tired of the subject.';
      return `The Achaeans who were brought to Italy seventeen years ago, after the war with Perseus, are still held in the towns of Etruria, those of them who are left: about three hundred of the thousand. Their League has asked for them again, and young Scipio Aemilianus, whose friend Polybius is one of them, has asked the oldest men in the House to speak for them.\n\n${cato}${g ? `\n\n${g.name} of ${g.city}, who has lived in your house these ${yearsWith(s)} years, waits at home for the news.` : ''}`;
    },
    options: [
      { label: 'Vote to send them home.', hint: (s) => joinHint(opHint(s, CATO, 'Cato', G.ogHomeCato), regardHint(s, 'achaeans', 'the Achaeans\'', G.ogHomeRegard), guest(s) ? mem(G.ogHomeMem) : ''),
        effect: (s) => fx.join(manOf(s, CATO) ? 'The House laughs, and votes to send them home. Polybius, it is said, meant to ask next that they be given back their old honours in Achaea, until Cato told him with a smile that he was like Odysseus going back into the Cyclops\' cave for the cap and belt he had left behind' : 'The House votes to send them home', opinion(s, CATO, 'Cato', G.ogHomeCato), regard(s, 'achaeans', 'the Achaeans\'', G.ogHomeRegard), guest(s) ? memory(s, G.ogHomeMem) : '') },
      { label: 'Speak to keep them: their League is restless again.', hint: (s) => joinHint(`standing with the Optimates +${G.ogKeepOpt}`, regardHint(s, 'achaeans', 'the Achaeans\'', G.ogKeepRegard), guest(s) ? mem(G.ogKeepMem) : ''),
        effect: (s) => fx.join('Sparta and the League are quarrelling again, you say, and three hundred bitter men are three hundred reasons for a war. The House hears you out, and sends them home all the same', fx.standing(s, 'optimates', G.ogKeepOpt), regard(s, 'achaeans', 'the Achaeans\'', G.ogKeepRegard), guest(s) ? memory(s, G.ogKeepMem) : '') },
      { label: 'Wait for the vote, and say nothing.', hint: () => 'Nothing changes',
        effect: () => 'The House votes to send them home.' },
    ],
  },
  gr_achaios: {
    id: 'gr_achaios', image: '🤝', title: () => 'One of the Thousand',
    valid: (s) => { const pc = player(s); return !!pc?.alive && pc.senator && !pc.exiled && stands(s, 'achaeans') && !s.sflags.grAchaios; },
    text: (s, c) => `${openingText(OPEN, s, c)} He asks no favour for himself but this: that a Roman house keep him in the city, where there are books, and not in some Etruscan hill town where there is nothing but wine. He would teach its sons Greek in return. The praetor will let him stay if a senator asks for him.`,
    options: [
      { label: 'Ask for him, and give him your sons to teach.', hint: (s) => joinHint(`−${den(G.keep)}`, mem(G.keepMem), opHint(s, CATO, 'Cato', G.keepCato), worth()),
        blocked: (s) => (s.player.money < G.keep ? `You need ${den(G.keep)}.` : null),
        effect: (s, c) => { takeIn(s, c); return fx.join(`${String(c.n)} moves into the room over the garden with a chest of books, and by the end of the month your household is saying its good mornings in Greek`, fx.money(s, -G.keep), memory(s, G.keepMem), opinion(s, CATO, 'Cato', G.keepCato)); } },
      { label: 'Ask for him, and lodge him as the praetor asks, correctly and no more.', hint: () => `${cap(mem(0))}; ${worth()}`,
        effect: (s, c) => { takeIn(s, c); return `${String(c.n)} is given a room off the second courtyard and a slave to see he wants for nothing: his memory of your house +0 (now 0).`; } },
      { label: 'Let him go to Etruria with the rest.', hint: () => 'Nothing changes',
        effect: (_s, c) => `${String(c.n)} goes north with the others in the morning, in a cart, under guard.` },
    ],
  },
  gr_achaios_hunt: {
    id: 'gr_achaios_hunt', image: '🐎', title: (_s, c) => `${String(c.n)} and Your Son`,
    valid: (s, c) => here(s, c) && !!s.people[String(c.son)]?.alive,
    text: (s, c) => `${String(c.n)} has taken your son ${s.people[String(c.son)]?.praenomen ?? ''} hunting in the hills beyond the Anio, with your huntsmen and your dogs. In Achaea, he says, a young man of good family learns to ride and hunt before he learns to speak in the assembly, and a boy who has never stood up to a boar has no business standing in a battle line. They come home after dark, muddy and pleased with themselves, and the boy talks of nothing but Greek horsemen. Your steward says a Greek hostage is no fit company for a son of the house.`,
    options: [
      { label: 'Let them hunt. The boy could have worse teachers.', hint: () => `Stress ${sg(G.huntStress)}; ${mem(G.huntMem)}; ${worth()}`,
        effect: (s) => fx.join('By winter the boy rides like a Thessalian and argues about cavalry at dinner', fx.stress(s, G.huntStress), memory(s, G.huntMem)) },
      { label: 'Keep your son to his books, and the Greek to his.', hint: () => `Dignitas +${G.booksDig}; ${mem(G.booksMem)}; ${worth()}`,
        effect: (s, c) => fx.join(`Your son obeys, and sulks. ${String(c.n)} hunts alone after that, when he hunts at all`, fx.dignitas(s, G.booksDig), memory(s, G.booksMem)) },
    ],
  },
  gr_achaios_talk: {
    id: 'gr_achaios_talk', image: '📜', title: (_s, c) => `${String(c.n)} Asks About Rome`,
    valid: (s, c) => here(s, c),
    text: (_s, c) => `${String(c.n)} has been in your house a year, and he has not wasted it: he has your Latin, your steward's accounts, the names of every senator who dines with you, and a great many questions. Tonight, over the wine, he asks the one he has been saving. A Greek city, he says, is ruled by one man, or by the few, or by the many, and each in time goes bad. Rome has consuls like kings, a Senate like a council of the best men, and a people that votes like a democracy. Which of them rules? And how did a city of farmers on the Tiber come to be master of the world in his own lifetime?`,
    options: [
      { label: 'Open your house\'s records to him, and talk it through all winter.', hint: () => `Learning +${G.talkLearn}; ${mem(G.talkMem)}; ${worth()}`,
        effect: (s) => fx.join(houseHasMasks(s) ? 'You give him the tablets of your house, the lists of its magistrates and your father\'s notes on the war with Hannibal, and argue with him over the brazier until spring. He writes it all down' : 'You have no tablets of your house to give him. You take him to an old centurion of your street who was at Zama, and to a clerk of the Treasury who drinks, and you argue with him over the brazier until spring. He writes it all down', fx.improve(s, 'learning', G.talkLearn), memory(s, G.talkMem)) },
      { label: 'Tell him the business of the Republic is not for a Greek\'s notebook.', hint: () => `Standing with the Optimates +${G.curtOpt}; ${mem(G.curtMem)}; ${worth()}`,
        effect: (s) => fx.join('He bows, and asks no more questions at your table. He asks them at other men\'s', fx.standing(s, 'optimates', G.curtOpt), memory(s, G.curtMem)) },
    ],
  },
  gr_achaios_vote: {
    id: 'gr_achaios_vote', image: '🏛', title: () => 'The Achaeans Ask Again',
    valid: (s, c) => here(s, c) && inHouse(s),
    text: (s, c) => `The Achaeans have sent envoys again, Xenon and Telecles, to ask for the men held in Italy these twelve years, and this time the House is minded to let them go. But the praetor Aulus Postumius, who presides, puts the question three ways instead of two: to send them home, to keep them, or to keep them for the present. ${String(c.n)}, who has lived in your house ${yearsWith(s)} years, waits in your atrium for the news.`,
    options: [
      { label: 'Vote to send them home, and say why.', hint: (s) => joinHint(mem(G.voteFreeMem), `standing with the Optimates ${sg(G.voteFreeOpt)}`, regardHint(s, 'achaeans', 'the Achaeans\'', G.voteFreeRegard), worth()),
        effect: (s, c) => fx.join(`The vote divides three ways, and those for sending them home lose to the other two by a handful. You tell ${String(c.n)} yourself at the door. He thanks you for your vote, and goes to his room`, memory(s, G.voteFreeMem), fx.standing(s, 'optimates', G.voteFreeOpt), regard(s, 'achaeans', 'the Achaeans\'', G.voteFreeRegard)) },
      { label: 'Vote to keep them for the present.', hint: () => joinHint(mem(G.voteKeepMem), `standing with the Optimates +${G.voteKeepOpt}`, worth()),
        effect: (s, c) => fx.join(`The House keeps them for the present, by a few votes. ${String(c.n)} hears how you voted from someone else, and says nothing about it at dinner`, memory(s, G.voteKeepMem), fx.standing(s, 'optimates', G.voteKeepOpt)) },
      { label: 'Stay away from the House that day.', hint: () => joinHint(mem(G.voteAwayMem), worth()),
        effect: (s, c) => fx.join(`The House keeps them for the present, by a handful of votes. ${String(c.n)} notices where you were`, memory(s, G.voteAwayMem)) },
    ],
  },
  gr_achaios_plea: {
    id: 'gr_achaios_plea', image: '✉', title: (_s, c) => `A Letter from ${String(c.t)}`,
    valid: (s) => stands(s, 'achaeans') && !!player(s)?.alive,
    text: (_s, c) => `A letter comes from ${String(c.t)}, from ${String(c.n)}, who lived in your house as one of the thousand. The League has gone to war with Rome. Its general Critolaus told the assembly at Corinth that Rome's envoys came as masters, not friends, and the crowd drove the envoys out; now Metellus is marching down from Macedonia, and a consul is coming from Italy with an army. Half the cities never wanted the war, ${String(c.n)} writes, and the other half were made drunk by it. He asks you, by the salt you ate together, to speak for the cities that will be left when it is over.`,
    options: [
      { label: 'Speak in the House for the cities that did not want the war.', hint: (s) => joinHint(`standing with the Optimates ${sg(G.speakOpt)}`, regardHint(s, 'achaeans', 'the Achaeans\'', G.speakRegard), 'his own regard for your house rises'),
        blocked: (s) => (inHouse(s) ? null : 'You must be in your seat in the House, in Rome.'),
        effect: (s, c) => { noteHim(s, String(c.n), 'you spoke for his people in the year of Corinth'); return fx.join('The House hears you out in silence. No one will talk of peace while Critolaus has an army in the field, but the consul is told to deal with each city as it dealt with Rome, and some of the fathers remember your words when the cities send to surrender', fx.standing(s, 'optimates', G.speakOpt), regard(s, 'achaeans', 'the Achaeans\'', G.speakRegard)); } },
      { label: 'Write to your friends with the army.', hint: (s) => joinHint(`Influence −${G.writeInf}`, regardHint(s, 'achaeans', 'the Achaeans\'', G.writeRegard), 'his own regard for your house rises'),
        blocked: (s) => (s.player.influence < G.writeInf ? `Needs ${G.writeInf} influence.` : null),
        effect: (s, c) => { noteHim(s, String(c.n), 'you worked for them in the year of Corinth'); return fx.join(`You write to two officers you know with the army, commending ${String(c.t)} and its people to their faith. Whether the letters reach them before the legions reach ${String(c.t)} is in the hands of the gods`, fx.influence(s, -G.writeInf), regard(s, 'achaeans', 'the Achaeans\'', G.writeRegard)); } },
      { label: 'Burn the letter. There is nothing to be done.', hint: () => 'Nothing changes',
        effect: () => 'You put the letter in the brazier. A senator known to write to the enemy in wartime does his friends no good.' },
    ],
  },
  gr_massilia_siege: {
    id: 'gr_massilia_siege', image: '🔥', title: () => 'The Siege of Massilia',
    valid: (s) => inLines(s) && stands(s, 'massilia') && !!player(s)?.alive,
    text: () => 'Massilia has shut its gates against Caesar. The six hundred say they owe as much to Pompey as to Caesar and will take neither side, but they have let in Domitius Ahenobarbus with his ships, and hired the Albici from the hills behind the city. Caesar has gone on to Spain, leaving three legions under his legate Trebonius to take the city by land, and twelve warships, built at Arelate in thirty days, under Decimus Brutus to shut its harbour.\n\nYou have been put to the siege works: a ramp eighty feet high, a tower of brick under the wall, and a long roofed gallery to bring the rams up to it. From the walls the Massiliots\' engines shoot beams twelve feet long, tipped with iron, that go through four layers of wicker and into the ground.',
    options: [
      { label: 'Volunteer for the brick tower under the wall.', hint: (s) => `Martial check ${pct(towerOdds(s))}: ${towerWin(s)}; else health ${sg(G.towerHurt)}`,
        effect: (s) => {
          if (!fx.roll(s, towerOdds(s))) return fx.join('A stone from the wall finds the gap in the roof where you are standing, and you are carried down the ramp on a shield', fx.health(s, G.towerHurt));
          const won = s.player.soldier ? (() => { s.player.soldier!.renown += G.towerRenown; return `Renown +${G.towerRenown}`; })() : fx.dignitas(s, G.towerDig);
          return fx.join('The tower goes up a storey at a time under a roof of beams and wet hides, and you are on it every night until it stands six storeys high against the wall. The stones and fire the Massiliots throw down slide off it into the ditch', won);
        } },
      { label: 'Do your share behind the wicker, and no more.', hint: () => `Stress +${G.coverStress}`,
        effect: (s) => fx.join('You dig, carry and keep your head down. Better men than you are killed on the ramp that summer, and you think of them at night', fx.stress(s, G.coverStress)) },
    ],
  },
  gr_massilia_exile: {
    id: 'gr_massilia_exile', image: '🛡️', title: () => 'Massilia Shuts Its Gates',
    valid: (s) => exileThere(s) && stands(s, 'massilia'),
    text: () => 'The city that took you in has shut its gates against Caesar. The six hundred say they will take neither side in Rome\'s quarrel, but they have let Domitius Ahenobarbus in with his ships, and now Caesar\'s legate Trebonius is building a ramp against the walls, and Decimus Brutus\' new warships lie off the harbour. Every man in the city who can carry a stone is wanted on the walls.',
    options: [
      { label: 'Carry stones to the walls with the citizens.', hint: (s) => joinHint(regardHint(s, 'massilia', 'Massilia\'s', G.wallRegard), `a ${pct(G.wallRisk)} chance of a wound: health ${sg(G.wallHurt)}`),
        effect: (s) => fx.join('You carry stones and water up the ladders with the shopkeepers of Massilia, and duck when the engines on the ramp let fly', fx.roll(s, G.wallRisk) ? fx.join('A stone from the ramp catches you on the stair', fx.health(s, G.wallHurt)) : '', regard(s, 'massilia', 'Massilia\'s', G.wallRegard)) },
      { label: 'Keep to your house and your books until it is over.', hint: () => 'Nothing changes',
        effect: () => 'You keep indoors, and hear the engines at night.' },
    ],
  },
};

// ————— by letter, for a senator away —————

const day = (id: string, d: Omit<LetterDay, 'holds'>): LetterDay => ({ ...d, holds: (s) => dayHolds(s, diesOf(id)) });
registerDays({
  gr_massilia_218: day('gr_massilia_218', {
    motion: () => 'The envoys sent to Carthage have come home by Spain and Gaul with the Massiliots\' warning: Hannibal has bought the Gauls with gold as far as the Alps. The House meets this month on whether the consul Scipio\'s fleet should put in at Massilia on its way to Spain.',
    outcome: 'Scipio\'s fleet sails along the coast to Massilia on its way to Spain.',
    pro: [{ k: 'dig', n: G.maScipioDig }, { k: 'regard', power: 'massilia', label: 'Massilia\'s', n: G.maScipioRegard }],
    con: [{ k: 'standing', f: 'optimates', n: G.maDoubtOpt }, { k: 'regard', power: 'massilia', label: 'Massilia\'s', n: G.maDoubtRegard }],
  }),
  gr_hiero_216: day('gr_hiero_216', {
    motion: () => 'King Hiero\'s envoys are in Rome with grain, a thousand archers and slingers, and a golden Victory of two hundred and twenty pounds, sent after the army was lost at the lake. The House will vote this month on setting her up in the temple of Jupiter on the Capitol.',
    outcome: 'The House accepts the omen: the Victory is set up in the temple of Jupiter on the Capitol, and the grain and the archers go to the consuls.',
    pro: [{ k: 'dig', n: G.hiVictoryDig }, { k: 'regard', power: 'syracuse', label: 'Syracuse\'s', n: G.hiVictoryRegard }],
    con: [{ k: 'pop', n: G.hiGoldPop }, { k: 'regard', power: 'syracuse', label: 'Syracuse\'s', n: G.hiGoldRegard }],
  }),
  gr_fides_191: day('gr_fides_191', {
    motion: () => 'The consul Glabrio writes that the Aetolians gave themselves into the faith of the Roman people, not knowing what Romans mean by it, and that when their general Phaeneas refused his terms he sent for a chain. The House will be asked this month to approve what he has done.',
    outcome: 'The House approves its consul, and the Aetolians have their ten days\' truce to choose.',
    pro: [{ k: 'standing', f: 'optimates', n: G.aeBackOpt }, { k: 'regard', power: 'aetolians', label: 'the Aetolians\'', n: G.aeBackRegard }],
    con: [{ k: 'dig', n: G.aeFaithDig }, { k: 'standing', f: 'optimates', n: G.aeFaithOpt }, { k: 'regard', power: 'aetolians', label: 'the Aetolians\'', n: G.aeFaithRegard }],
  }),
  gr_flaccus_125: day('gr_flaccus_125', {
    motion: () => 'Massilia asks for help against the Salluvii, who burn its farms to the walls, while the consul Fulvius Flaccus has a bill before the people to give the Italian allies the citizenship. Half the House would answer both at once by sending Flaccus over the Alps, and the fathers will vote on it this month.',
    outcome: 'The House sends Flaccus to help Massilia, and his bill goes with him.',
    pro: [{ k: 'standing', f: 'optimates', n: G.flSendOpt }, { k: 'regard', power: 'massilia', label: 'Massilia\'s', n: G.flSendRegard }],
    con: [{ k: 'standing', f: 'populares', n: G.flBillPop }, { k: 'standing', f: 'optimates', n: G.flBillOpt }, { k: 'regard', power: 'massilia', label: 'Massilia\'s', n: G.flBillRegard }],
  }),
  gr_graeci_150: day('gr_graeci_150', {
    motion: () => 'The three hundred Achaeans still held in Etruria, of the thousand brought to Italy seventeen years ago, have asked again to go home, and young Scipio Aemilianus has asked the oldest men in the House to speak for them. The fathers will vote on it this month.',
    outcome: 'The House votes to send the Achaeans home.',
    pro: [{ k: 'man', keys: CATO, name: 'Cato', n: G.ogHomeCato }, { k: 'regard', power: 'achaeans', label: 'the Achaeans\'', n: G.ogHomeRegard }],
    con: [{ k: 'standing', f: 'optimates', n: G.ogKeepOpt }, { k: 'regard', power: 'achaeans', label: 'the Achaeans\'', n: G.ogKeepRegard }],
  }),
});

Object.assign(EVENTS, EV);
