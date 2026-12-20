// The player's own life abroad: the letters he writes to kings, the guest-friend he keeps at a foreign court, and the
// embassies he is sent on. Rome dealt with kings through men. The Senate sent its envoys in threes (three young
// senators went to Jugurtha in 112 BC: Sallust, Jugurtha 21; Popillius Laenas went to Antiochus IV with two colleagues
// in 168: Livy 44.19, 45.12); a great man wrote to kings and took their gifts (Cicero spoke for King Deiotarus before
// Caesar in 45 BC: Pro Rege Deiotaro); and the tie of guest-friendship ran across the frontier as it ran between Roman
// towns (Diviciacus the Aeduan druid was Cicero's guest: Cicero, On Divination 1.90). Under the emperors a man went
// abroad as one of Caesar's companions on Caesar's business (Velleius 2.101, who rode with Gaius Caesar to meet the
// Parthian king on an island in the Euphrates, AD 2). A Roman who fled to a king was not forgotten at home: Quintus
// Labienus went to Orodes of Parthia and came back at the head of a Parthian army (Dio 48.24–26).
// The world's own movements (successions, raids, envoys heard in the Senate) are engine/foreign.ts; the old
// consular's circle in the sand is engine/embassy.ts, a great man's client king engine/kings.ts, a chief's son raised
// in your house engine/hostage.ts, and guest-friendship with Italian houses engine/hospitium.ts.
import type { GameState, Person } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { ACTIONS } from './actions';
import { chance, clamp, pick } from './rng';
import { addOpinion, age, log, netWorth, player, stat } from './util';
import { factionName } from './factionNames';
import * as fx from './effects';
import { atWarWithRome, attitudeWord, foreignOf, foreignView, mightWord, powersNow, regardWord, rulerNow } from './foreignState';
import { POWER_DEFS, footingIn, rulerIn, type PowerDef } from '../data/powers';
import { arcSoon } from './arcs';

type Ctx = Record<string, string | number>;

const pct = (p: number) => `${Math.round(p * 100)}%`;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const now = (s: GameState) => s.stats.monthsPlayed;
const absAt = (s: GameState) => s.year * 12 + s.month; // ForeignPower.lastAt counts absolute months
const cap1 = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const yl = (s: GameState) => (s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`);
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
/** A number for a line of text, with a true minus sign. */
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);

/** Months between two letters to the same court. */
export const LETTER_GAP = 12;
/** A court's regard for you at which one of its nobles may offer you guest-friendship. */
export const HOSPES_REGARD = 40;
/** How long an embassy keeps you from Rome, and how long a hostile court can keep you waiting on top of it. */
export const MISSION_MONTHS = 4;
export const WAIT_MONTHS = 2;
/** At a hostile court a refusal keeps you waiting this often (once); otherwise you are sent home insulted. */
export const HOSTILE_WAIT = 0.5;
/** Months after one embassy offer before the next can come; then about one chance in twelve a month. */
const OFFER_GAP = 24;
const OFFER_CHANCE = 1 / 12;
/** The flags an embassy in hand keeps (cleared when it ends, or when the player dies). */
const MISSION_FLAGS = ['abroadFrom', 'abroadImp', 'abroadAudienceAt', 'abroadReturnAt', 'abroadQueued', 'abroadDone', 'abroadWaited', 'abroadAtt', 'abroadYou', 'abroadDig'];

/** The emperor whose business you go on: from 27 BC, a living princeps who is not you. */
export function emperor(s: GameState): Person | undefined {
  if (s.year < -27 || !s.princepsId || s.princepsId === s.playerId) return undefined;
  const p = s.people[s.princepsId];
  return p?.alive ? p : undefined;
}

// —— Naming the ruler ——
/** A queen reigning in her own right, as the dated list gives her. */
const isQueen = (s: GameState, id: string) => { const d = POWER_DEFS[id]; const h = d ? rulerIn(d, s.year) : undefined; return !!h?.queen && h.name === rulerNow(s, id); };
const his = (s: GameState, id: string) => (isQueen(s, id) ? 'her' : 'his');
const he = (s: GameState, id: string) => (isQueen(s, id) ? 'she' : 'he');
const him = (s: GameState, id: string) => (isQueen(s, id) ? 'her' : 'him');
function titleOf(s: GameState, id: string): string {
  const d = POWER_DEFS[id];
  if (!d) return 'king';
  return isQueen(s, id) ? d.title.replace(/king/i, (m) => (m[0] === 'K' ? 'Queen' : 'queen')) : d.title;
}
/** How a line names the ruler of a power now: "King Jugurtha of Numidia"; a title that is a name of its own ("King of
 *  Kings") is left to theTitle, so the name reads in any sentence: "Orodes II of Parthia". */
export function rulerStyle(s: GameState, id: string): string {
  const d = POWER_DEFS[id];
  if (!d) return id;
  const name = rulerNow(s, id);
  if (!name) return `the chiefs of ${d.people}`;
  const t = titleOf(s, id);
  return /^[A-Z]/.test(t) ? `${name} of ${d.name}` : `${cap1(t)} ${name} of ${d.name}`;
}
/** "the king", "the queen", "the King of Kings"; "the chiefs" for a people with no single ruler. */
const theTitle = (s: GameState, id: string) => (rulerNow(s, id) ? `the ${titleOf(s, id)}` : 'the chiefs');
/** The court a noble belongs to: "the court of King Jugurtha of Numidia", or the people itself. */
const courtOf = (s: GameState, id: string) => (rulerNow(s, id) ? `the court of ${rulerStyle(s, id)}` : POWER_DEFS[id]?.people ?? id);
/** The powers with a ruler now, who can read a letter and receive an embassy. */
const courts = (s: GameState): PowerDef[] => powersNow(s).filter((d) => !!rulerNow(s, d.id));
const standsNow = (s: GameState, id: string) => powersNow(s).some((d) => d.id === id);
/** "hostile towards Rome", "allies of Rome": the attitude word as the end of a sentence about a people. */
const towards = (a: number) => { const w = attitudeWord(a); return /Rom/.test(w) ? w : `${w} towards Rome`; };
/** "their kingdom is strong", "their empire is at the height of its power". */
const strength = (d: PowerDef, might: number) => `their ${d.kind === 'tribes' ? 'people' : d.kind} is ${mightWord(might)}`;

// —— Senate favour, or Caesar's ——
const favourWord = (s: GameState, imp: boolean, d: number) => (imp && emperor(s) ? `Caesar's opinion ${sg(d)}` : `standing with the ${factionName(s, 'optimates')} ${sg(d)}`);
function favour(s: GameState, imp: boolean, d: number): string {
  const e = imp ? emperor(s) : undefined;
  if (e) { addOpinion(e, d, 'an embassy abroad'); return `Caesar's opinion ${sg(d)}`; }
  return fx.standing(s, 'optimates', d);
}

// —— The letter to a king ——
/** The gift that goes with a letter: 2,000 denarii to a broken people, 15,000 to a power at its height. */
export const letterGift = (s: GameState, id: string): number => Math.round((2000 + 130 * (foreignView(s, id)?.might ?? 40)) / 500) * 500;
/** How much a letter raises a court's regard for you: 8, and half your oratory. */
export const letterRegard = (s: GameState): number => 8 + Math.floor(stat(player(s), 'oratory') / 2);
/** The chance the ruler answers a letter in kind (a gift of his own, or a guest-friend at his court): better when his
 *  court already thinks well of you and of Rome, and when your name is great. Without a court: a court that does not
 *  know you. */
export function letterAnswerOdds(s: GameState, id?: string): number {
  const f = id ? foreignView(s, id) : undefined;
  return clamp(0.2 + (f?.you ?? 0) / 300 + (f?.attitude ?? 0) / 500 + Math.min(0.1, player(s).dignitas / 2000), 0.05, 0.6);
}
/** The coin a king sends back when he answers with money: three-quarters of your gift. */
export const letterReturn = (s: GameState, id: string): number => Math.round((letterGift(s, id) * 0.75) / 100) * 100;
function letterBar(s: GameState, d: PowerDef): string | undefined {
  if (atWarWithRome(s, d.id)) return `Rome is at war with ${d.people}: a letter to their court now would be read as treason.`;
  const at = s.flags[`abroadLetter_${d.id}`];
  if (at !== undefined && now(s) - at < LETTER_GAP) {
    const ago = now(s) - at, wait = LETTER_GAP - ago;
    return `You wrote to ${d.name} ${ago === 0 ? 'this month' : `${ago} month${ago === 1 ? '' : 's'} ago`}: another letter so soon would read as begging (wait ${wait} more month${wait === 1 ? '' : 's'}).`;
  }
  const g = letterGift(s, d.id);
  if (s.player.money < g) return `The gift costs ${den(g)}.`;
  return undefined;
}
function letterDetail(s: GameState, d: PowerDef): string {
  const f = foreignView(s, d.id)!;
  const y = f.you ?? 0;
  const to = Math.min(100, y + letterRegard(s));
  const tie = !f.friend && to >= HOSPES_REGARD ? `, or the offer of a guest-friend at ${his(s, d.id)} court` : '';
  return `Gift ${den(letterGift(s, d.id))}. Their regard for you ${f.you === undefined ? 'none yet' : num(y)} → ${num(to)}. ${pct(letterAnswerOdds(s, d.id))} ${theTitle(s, d.id)} answers in kind: coin (+${den(letterReturn(s, d.id))}) or goods of ${his(s, d.id)} country (+2 dignitas), even chances${tie}. ${regardWord(f.you)}`;
}
function letterAnswer(s: GameState, d: PowerDef): string {
  const f = foreignOf(s, d.id);
  const who = rulerNow(s, d.id) ?? d.people;
  if (!f.friend && (f.you ?? 0) >= HOSPES_REGARD && s.flags.abroadHospesYear !== s.year) {
    queueHospes(s, d.id);
    return `${who} answers within the season, and the letter names a man of ${his(s, d.id)} court who would be your guest-friend`;
  }
  if (chance(s, 0.5)) return fx.join(`${who} answers with a gift of coin, and a letter in Greek full of compliments`, fx.money(s, letterReturn(s, d.id)));
  const goods = d.goods.length ? pick(s, d.goods) : `the best ${his(s, d.id)} country makes`;
  return fx.join(`${who} answers with a gift: ${goods}, carried to your house through the streets where all Rome can see it`, fx.dignitas(s, 2));
}

ACTIONS.push({
  id: 'abroad_letter', name: 'Write to a King', category: 'social',
  desc: 'Write to a ruler beyond the frontier, and send a gift worthy of his court. Kings remember the Romans who remember them, and a name known at a foreign court is worth something in the Senate and more in an embassy.',
  visible: (s) => { const pc = player(s); return pc.alive && age(s, pc) >= 16 && (pc.senator || netWorth(s) >= 50_000); },
  blocked: (s) => (courts(s).length ? null : 'No king reigns beyond the frontier this year to read a letter from you.'),
  odds: (s, arg) => letterAnswerOdds(s, arg),
  gain: (s) => `Their regard for you +${letterRegard(s)} (8, and half your oratory; at most 100). The gift is 2,000–15,000 denarii by the court's might. If the ruler answers: coin worth three-quarters of your gift, or goods (+2 dignitas), or a guest-friend at his court once their regard reaches ${HOSPES_REGARD}.`,
  arg: {
    kind: 'route', label: 'To which court?',
    options: (s) => courts(s).map((d) => ({ value: d.id, label: `${rulerStyle(s, d.id)} (gift ${den(letterGift(s, d.id))})`, detail: letterDetail(s, d), disabled: letterBar(s, d) })),
  },
  run: (s, arg) => {
    const d = arg ? POWER_DEFS[arg] : undefined;
    if (!d || !courts(s).some((x) => x.id === d.id)) return 'That court is not open to you now.';
    const bar = letterBar(s, d);
    if (bar) return bar;
    const g = letterGift(s, d.id);
    const p = letterAnswerOdds(s, d.id); // the odds the player was shown, before the letter changes them
    const f = foreignOf(s, d.id);
    const before = f.you ?? 0;
    f.you = Math.min(100, before + letterRegard(s));
    f.lastAt = absAt(s);
    s.flags[`abroadLetter_${d.id}`] = now(s);
    const head = fx.join(`You write to ${rulerStyle(s, d.id)} at ${d.capital.name}, and send a gift worthy of the court`, fx.money(s, -g), `their regard for you ${sg(f.you - before)} (now ${num(f.you)})`);
    return chance(s, p) ? fx.join(head, letterAnswer(s, d)) : fx.join(head, `No answer comes this season: ${theTitle(s, d.id)} keeps ${his(s, d.id)} own counsel (${pct(p)} chance of a reply)`);
  },
});

// —— A guest-friend across the frontier ——
// Names for a noble of each court: [name, first year, last year] marks a man history knows, offered only in his own
// years; plain names are names of that people, for any year. A court not listed borrows its region's names.
type Host = string | [name: string, from: number, to: number];
const HOSPITES: Record<string, Host[]> = {
  carthage: ['Hanno', 'Bomilcar', 'Himilco', 'Gisgo', 'Bostar'],
  // Masgaba, Masinissa's son, came to Rome as his father's envoy in 168 BC (Livy 45.13); Nabdalsa was a Numidian
  // noble of great wealth and much loved by his people (Sallust, Jugurtha 70)
  numidia: [['Masgaba', -172, -150], ['Nabdalsa', -112, -106], 'Gulussa', 'Mastanabal', 'Massiva'],
  // Diviciacus the Aeduan druid, Caesar's friend and Cicero's guest (Caesar, Gallic War 1.16–20; Cicero, On Divination 1.90)
  gauls: [['Diviciacus', -63, -53], 'Eporedorix', 'Cotus', 'Moritasgus'],
  // Segestes, the Cheruscan noble who warned Varus and was rescued by Germanicus (Tacitus, Annals 1.55–58)
  germans: [['Segestes', 1, 15], 'Segimer', 'Catumerus', 'Mallovendus'],
  // Allucius, the Celtiberian prince whose bride Scipio gave back untouched, and who brought him horsemen (Livy 26.50)
  iberians: [['Allucius', -210, -205], 'Corbis', 'Orsua', 'Moericus'],
  // Dabar, of Masinissa's blood, dear to King Bocchus and a friend to the Romans (Sallust, Jugurtha 108)
  mauri: [['Dabar', -107, -104], 'Massugrada', 'Volux', 'Mastanesosus'],
  macedon: ['Philotas', 'Pantauchus', 'Nicanor', 'Hippias'],
  illyrians: ['Epicadus', 'Bato', 'Plator'],
  thracians: ['Seuthes', 'Teres', 'Bithys'],
  dacians: ['Vezinas', 'Diegis', 'Comosicus'],
  // Mandubracius of the Trinovantes, who came to Caesar in Gaul for protection (Caesar, Gallic War 5.20)
  britons: [['Mandubracius', -54, -50], 'Adminius', 'Dubnovellaunus'],
  caledonians: ['Argentocoxus', 'Vepogenus', 'Calgacus'],
  celts: ['Cincibilus', 'Voccio', 'Critasirus'],
  sarmatians: ['Zanticus', 'Banadaspus', 'Inismeus'],
  goths: ['Argaithus', 'Guntheric', 'Respa'],
  pergamon: ['Athenaeus', 'Menogenes', 'Craterus'],
  seleucids: ['Menippus', 'Hegesianax', 'Apollophanes'],
  // Ammonius, the envoy of Ptolemy XII in Rome (Cicero, Letters to Friends 1.1)
  ptolemies: [['Ammonius', -57, -55], 'Dioscurides', 'Sosibius'],
  // Archelaus, Mithridates' general, who made the peace with Sulla and became his friend (Plutarch, Sulla 22–23)
  pontus: [['Archelaus', -86, -84], 'Dorylaus', 'Menophanes', 'Neoptolemus'],
  bithynia: ['Ziaelas', 'Boteiras', 'Dydalsus'],
  // Eposognatus, the one Galatian chief who kept faith with Eumenes and Rome in 189 BC (Livy 38.18)
  galatians: [['Eposognatus', -190, -186], 'Ortiagon', 'Brogitarus'],
  cappadocia: ['Ariaramnes', 'Mithrobuzanes', 'Gordius'],
  commagene: ['Mithradates', 'Samos', 'Epiphanes'],
  armenia: ['Megabates', 'Bagadates', 'Mithrobarzanes'],
  caucasus: ['Cosis', 'Pharasmanes', 'Artaces'],
  bosporus: ['Satyrus', 'Leucon', 'Aspurgus'],
  // Eupolemus, the envoy Judas Maccabaeus sent to Rome in 161 BC (1 Maccabees 8.17)
  judaea: [['Eupolemus', -162, -158], 'Numenius', 'Antipater'],
  nabataeans: ['Syllaeus', 'Malichus', 'Obodas'],
  arabia_felix: ['Charibael', 'Ilasaros', 'Shamir'],
  kush: ['Akinidad', 'Arkamani', 'Teriteqas'],
  cretans: ['Lasthenes', 'Panares', 'Polyclitus'],
  palmyra: ['Zabdas', 'Worod', 'Malku'],
  persia: ['Papak', 'Narseh', 'Abursam'],
  india: ['Abisares', 'Sophytes', 'Phegeus'],
  parthia: ['Monaeses', 'Silaces', 'Sinnaces', 'Abdagaeses'],
};
/** Names by region for a court with no list of its own: Celtic in the north, Greek (the court tongue of the East)
 *  in the east, Punic in Africa and the west. */
const REGION_NAMES: Record<'north' | 'east' | 'south', string[]> = {
  north: ['Cotuatus', 'Segovax', 'Boduognatus'],
  east: ['Apollonius', 'Dionysius', 'Menippus'],
  south: ['Hanno', 'Bomilcar', 'Mago'],
};
const regionOf = (d: PowerDef | undefined): 'north' | 'east' | 'south' => (!d ? 'east' : d.capital.lat >= 43 ? 'north' : d.capital.lon >= 20 ? 'east' : 'south');
/** The names a noble of this court could bear this year: a man history knows, in his years, before any other. */
export function hostNames(s: GameState, id: string): string[] {
  const list = HOSPITES[id] ?? REGION_NAMES[regionOf(POWER_DEFS[id])];
  const known = list.filter((h): h is [string, number, number] => typeof h !== 'string' && s.year >= h[1] && s.year <= h[2]).map((h) => h[0]);
  if (known.length) return known;
  const plain = list.filter((h): h is string => typeof h === 'string');
  return plain.length ? plain : REGION_NAMES[regionOf(POWER_DEFS[id])];
}

const HOSPES_OPEN: Opening[] = [
  { text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${String(c.name)}, a noble of ${courtOf(s, d.id)}, writes to you from ${d.capital.name}. Your name is spoken well there, he says, and he would count it an honour to be your guest-friend, as great men of his country and of Rome have been before. With the letter comes half of a small bronze token, cut to fit the half he keeps.`; } },
  { ok: (s) => s.player.inRome, text: (_s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${String(c.name)} comes to Rome among the envoys of ${d.people}, and calls at your house the morning after the Senate hears them. He has heard your name in ${d.capital.name}. Before he leaves he takes out a little bronze tablet shaped like two clasped hands, breaks it cleanly in two, and holds out one half.`; } },
  { text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `A traveller from ${d.capital.name} brings you a letter and a gift of the country: ${String(c.name)}, a man of rank at ${courtOf(s, d.id)}, offers you his house as yours, and asks for yours as his. "Let our sons be friends, as we will be," he writes, and seals it with half of a broken token.`; } },
];

function queueHospes(s: GameState, id: string): void {
  s.flags.abroadHospesYear = s.year; // at most one such offer a year, from any court
  const c: Ctx = { pid: id, name: pick(s, hostNames(s, id)) };
  c.o = rollOpening(s, 'abroad_hospes', HOSPES_OPEN, c);
  s.pending.push({ eventId: 'abroad_hospes', ctx: c });
}

// —— The embassy ——
/** A court the Senate (or Caesar) would send envoys to: wary or hostile to Rome, or a client of Rome, and not at war. */
export function embassyCourts(s: GameState): PowerDef[] {
  return courts(s).filter((d) => !atWarWithRome(s, d.id) && ((foreignView(s, d.id)?.attitude ?? 0) <= -10 || footingIn(d, s.year) === 'client'));
}
/** A senator of 30 or more in Rome, free of office, command, posts and candidacy, whom the House could send. */
export function envoyReady(s: GameState): boolean {
  const pc = player(s);
  return pc.alive && pc.senator && age(s, pc) >= 30 && !pc.exiled && s.player.inRome && !s.player.command && !s.player.soldier && !s.player.post && !s.player.staffPost
    && !s.player.candidacy && !pc.currentOffice && s.princepsId !== s.playerId;
}
const friendEdge = (s: GameState, id: string) => (foreignView(s, id)?.friend ? 0.1 : 0);
/** Speak plainly, as instructed: oratory, against a court's pride and its strength. Your guest-friend there +10%. */
export function plainOdds(s: GameState, id: string): number {
  const f = foreignView(s, id);
  return clamp(0.35 + stat(player(s), 'oratory') * 0.03 + (f?.attitude ?? 0) / 400 - ((f?.might ?? 40) - 40) / 400 + friendEdge(s, id), 0.05, 0.9);
}
/** Flatter the ruler and his ministers: intrigue, and what the court already thinks of you. Guest-friend +10%. */
export function flatterOdds(s: GameState, id: string): number {
  const f = foreignView(s, id);
  return clamp(0.3 + stat(player(s), 'intrigue') * 0.035 + (f?.you ?? 0) / 400 + friendEdge(s, id), 0.05, 0.9);
}
/** Threaten him with Rome's legions: martial and dignitas, much worse at a strong court. Guest-friend +10%. */
export function threatOdds(s: GameState, id: string): number {
  const f = foreignView(s, id);
  return clamp(0.25 + stat(player(s), 'martial') * 0.025 + Math.min(0.2, player(s).dignitas / 1000) - ((f?.might ?? 40) - 40) / 150 + friendEdge(s, id), 0.05, 0.85);
}
/** A gift of your own at the audience: 3,000 denarii to a broken court, 18,000 to one at its height. Certain. */
export const audienceGift = (s: GameState, id: string): number => Math.round((3000 + 150 * (foreignView(s, id)?.might ?? 40)) / 500) * 500;
/** Every chance the scenes of this file roll with, for the hints and the UI. */
export const abroadOdds = { letter: letterAnswerOdds, plain: plainOdds, flatter: flatterOdds, threat: threatOdds, wait: HOSTILE_WAIT };
const hostileCourt = (s: GameState, id: string) => (foreignView(s, id)?.attitude ?? 0) <= -30;

const OFFER_OPEN: Opening[] = [
  { ok: (_s, c) => !c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `The Senate has heard enough about ${d.people}, and likes none of it. It votes to send three envoys to ${rulerStyle(s, d.id)} at ${d.capital.name}, to tell ${him(s, d.id)} in person what the Roman people expect of ${him(s, d.id)}; and when the consul reads out the names, yours is the second.`; } },
  { ok: (_s, c) => !c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `A lictor finds you at the baths: the consul asks for you at the Senate house. The conduct of ${rulerStyle(s, d.id)} is before the House, and the fathers want it told to ${his(s, d.id)} face. Three envoys are to go, and the consul proposes you; nobody objects, which is how such honours are given.`; } },
  { ok: (_s, c) => !c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `"Who here knows ${d.people}?" asks the presiding consul, and an old senator who owes you a favour says your name. Before the light goes, the House has voted three envoys to ${rulerStyle(s, d.id)}, with you among them.`; } },
  { ok: (_s, c) => !!c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `Caesar is sending a mission to ${rulerStyle(s, d.id)} at ${d.capital.name}, and the word comes from the Palace: he wants you among the companions who go with his envoy.`; } },
  { ok: (_s, c) => !!c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `A freedman of Caesar's household brings a note in Caesar's own hand. ${cap1(courtOf(s, d.id))} needs watching, and Caesar's envoy needs men of rank about him. You are to be one of his companions.`; } },
  { ok: (_s, c) => !!c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `At the morning greeting Caesar draws you aside. Envoys are going to ${rulerStyle(s, d.id)}, and he wants a man at their side whose report he can trust. "Go with them, and tell me what you see."`; } },
];

const AUDIENCE_OPEN: Opening[] = [
  { ok: (_s, c) => !c.w, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${d.capital.name}. You are received in a long hall full of courtiers, and ${rulerStyle(s, d.id)} hears you from a raised throne, with ${his(s, d.id)} ministers about ${him(s, d.id)} and ${his(s, d.id)} guards along the walls.`; } },
  { ok: (_s, c) => !c.w, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${rulerStyle(s, d.id)} receives you not in ${his(s, d.id)} palace but on the road to a hunt, on horseback, as though Rome's envoys were one more amusement of the season. ${cap1(his(s, d.id))} nobles rein in around you to listen.`; } },
  { ok: (s, c) => !c.w && (foreignView(s, String(c.pid))?.attitude ?? 0) <= -10, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `You are kept three days among the petitioners at ${d.capital.name} before you are called in, and when you are, ${rulerStyle(s, d.id)} keeps you standing.`; } },
  { ok: (s, c) => !c.w && (foreignView(s, String(c.pid))?.attitude ?? 0) > -10, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${rulerStyle(s, d.id)} comes down from ${his(s, d.id)} throne to greet you and has you seated beside ${him(s, d.id)}; every courtier in the hall at ${d.capital.name} watches how ${he(s, d.id)} treats Rome.`; } },
  { ok: (_s, c) => !!c.w, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `Two months on, after the presents of every other embassy have been received and admired, ${rulerStyle(s, d.id)} sends for you at last.`; } },
];

function queueAudience(s: GameState, id: string): void {
  const c: Ctx = { pid: id, w: s.flags.abroadWaited ? 1 : 0 };
  c.o = rollOpening(s, 'abroad_audience', AUDIENCE_OPEN, c);
  s.flags.abroadQueued = 1;
  s.pending.push({ eventId: 'abroad_audience', ctx: c });
}

/** Move a court's attitude to Rome and its regard for you, and your dignitas, keeping the embassy's totals. */
function moveCourt(s: GameState, id: string, att: number, you: number, dig: number): string {
  const d = POWER_DEFS[id];
  const f = foreignOf(s, id);
  const a0 = f.attitude, y0 = f.you ?? 0, d0 = player(s).dignitas;
  f.attitude = clamp(a0 + att, -100, 100);
  f.you = clamp(y0 + you, -100, 100);
  f.lastAt = absAt(s);
  const dg = fx.dignitas(s, dig);
  if (s.sflags.abroadMission === id) {
    s.flags.abroadAtt = (s.flags.abroadAtt ?? 0) + (f.attitude - a0);
    s.flags.abroadYou = (s.flags.abroadYou ?? 0) + (f.you - y0);
    s.flags.abroadDig = (s.flags.abroadDig ?? 0) + (player(s).dignitas - d0);
  }
  return fx.join(`attitude of ${d.people} to Rome ${sg(f.attitude - a0)} (now ${num(f.attitude)})`, `their regard for you ${sg(f.you - y0)} (now ${num(f.you)})`, dg);
}

/** A refusal at a hostile court: kept waiting (once) or sent home insulted. `hostile` is read before the refusal. */
function refusedAt(s: GameState, c: Ctx, hostile: boolean): string {
  const id = String(c.pid);
  const d = POWER_DEFS[id];
  if (!hostile) { s.flags.abroadDone = 1; return ''; }
  if (!c.w && chance(s, HOSTILE_WAIT)) {
    s.flags.abroadWaited = 1;
    delete s.flags.abroadQueued;
    s.flags.abroadAudienceAt = now(s) + WAIT_MONTHS;
    s.flags.abroadReturnAt = (s.flags.abroadReturnAt ?? now(s)) + WAIT_MONTHS;
    return `${cap1(theTitle(s, id))} will not see you again for ${WAIT_MONTHS} months: you wait at ${d.capital.name}, and Rome waits for you (home ${WAIT_MONTHS} months later)`;
  }
  s.flags.abroadDone = 1;
  s.flags.abroadReturnAt = Math.min(s.flags.abroadReturnAt ?? now(s) + 1, now(s) + 1);
  return fx.join('You are sent home insulted, with your gifts returned unopened and a jeer from the guards at the gate', moveCourt(s, id, -5, 0, -6));
}
const failTail = (s: GameState, c: Ctx) => (!hostileCourt(s, String(c.pid)) ? ''
  : c.w ? '. Already kept waiting once: a refusal now sends you home insulted (attitude −5, dignitas −6 more)'
    : `. At a hostile court a refusal means ${pct(HOSTILE_WAIT)} ${he(s, String(c.pid))} keeps you waiting ${WAIT_MONTHS} more months for another audience, else you are sent home insulted (attitude −5, dignitas −6 more)`);
const missionOn = (s: GameState, c: Ctx) => s.sflags.abroadMission === String(c.pid);
const imperial = (s: GameState) => !!s.flags.abroadImp && !!emperor(s);
const masters = (s: GameState) => (imperial(s) ? 'Caesar' : 'the Senate');

function startMission(s: GameState, c: Ctx): string {
  const id = String(c.pid);
  const d = POWER_DEFS[id];
  for (const k of MISSION_FLAGS) delete s.flags[k];
  s.sflags.abroadMission = id;
  s.flags.abroadFrom = now(s);
  s.flags.abroadImp = c.imp ? 1 : 0;
  s.flags.abroadAudienceAt = now(s) + 1;
  s.flags.abroadReturnAt = now(s) + MISSION_MONTHS;
  s.player.inRome = false;
  return fx.join(`You set out for ${d.capital.name} with the other envoys, a train of slaves and the gifts of ${c.imp ? 'Caesar' : 'the Roman people'}. You will be away ${MISSION_MONTHS} months`, fx.health(s, -3));
}

function clearMission(s: GameState): void {
  delete s.sflags.abroadMission;
  for (const k of MISSION_FLAGS) delete s.flags[k];
}

function comeHome(s: GameState): void {
  const id = s.sflags.abroadMission!;
  const d = POWER_DEFS[id];
  const pc = player(s);
  if (!pc.exiled && !s.player.command && !s.player.soldier && !s.player.post && !s.player.staffPost) s.player.inRome = true;
  const months = now(s) - (s.flags.abroadFrom ?? now(s));
  const f = foreignView(s, id);
  if (!d || !f) { clearMission(s); return; }
  if (s.flags.abroadDone) {
    const att = s.flags.abroadAtt ?? 0, you = s.flags.abroadYou ?? 0, dig = s.flags.abroadDig ?? 0;
    log(s, `You are home from ${d.name} after ${months} months. The embassy all told: the attitude of ${d.people} to Rome ${sg(att)} (now ${num(f.attitude)}, ${attitudeWord(f.attitude)}), their regard for you ${sg(you)} (now ${num(f.you ?? 0)}), your dignitas ${sg(dig)}.`, att >= 0 ? 'good' : 'bad');
    s.player.houseHistory.push(`${yl(s)}: ${pc.praenomen} ${pc.nomen} went as envoy to ${rulerStyle(s, id)}.`);
  } else log(s, `You are home from ${d.name} after ${months} months, with nothing done: the embassy came to nothing before you were ever heard.`, 'info');
  clearMission(s);
}

function missionMonth(s: GameState): void {
  const id = s.sflags.abroadMission!;
  const pc = player(s);
  if (pc.exiled) { clearMission(s); return; } // a sentence at home ends any embassy
  const t = now(s);
  const waiting = s.pending.some((e) => e.eventId === 'abroad_audience');
  if (!s.flags.abroadQueued && !s.flags.abroadDone && t >= (s.flags.abroadAudienceAt ?? t)) {
    if (standsNow(s, id) && rulerNow(s, id) && !atWarWithRome(s, id)) {
      if (s.pending.length <= 1) queueAudience(s, id); // a dated scene: it may queue beside one other
    } else { comeHome(s); return; }
  } else if (s.flags.abroadQueued && !waiting && !s.flags.abroadDone) { comeHome(s); return; } // the audience lapsed: the king died, or war came
  if (t >= (s.flags.abroadReturnAt ?? t) && s.flags.abroadDone && !waiting) { comeHome(s); return; }
  // still abroad: a reload's repair (game.ts migrate) may have brought him home early
  if (!s.player.command && !s.player.soldier && !s.player.post && !s.player.staffPost) s.player.inRome = false;
}

// —— News from a guest-friend, and a refuge ——
function newsFromFriends(s: GameState): void {
  for (const d of powersNow(s)) {
    const f = s.foreign?.[d.id];
    if (!f?.friend) continue;
    const r = rulerNow(s, d.id) ?? '';
    const k = `abroadNews_${d.id}`;
    const old = s.sflags[k];
    if (old === undefined) s.sflags[k] = r;
    else if (old !== r) {
      s.sflags[k] = r;
      log(s, r
        ? `A letter from ${f.friend} at ${d.capital.name}, weeks before the news reaches the Senate: ${old ? `${old} reigns no longer` : 'there is a ruler again'}, and ${rulerStyle(s, d.id)} holds the throne.`
        : `A letter from ${f.friend} at ${d.capital.name}, weeks before the news reaches the Senate: ${old} reigns no longer, and no one man rules ${d.people} now.`, 'politics');
    }
    const hk = `abroadWarned_${d.id}`;
    if (f.attitude <= -30 && !s.flags[hk]) {
      s.flags[hk] = 1;
      log(s, `${f.friend} writes from ${d.capital.name} in haste: the court has turned against Rome (attitude ${num(f.attitude)}, ${attitudeWord(f.attitude)}). You know it before the Senate does.`, 'politics');
    } else if (f.attitude > -20 && s.flags[hk]) delete s.flags[hk];
  }
}

/** The courts where your guest-friend could take you in: standing, not at war with Rome. */
const refuges = (s: GameState): PowerDef[] => powersNow(s).filter((d) => !!s.foreign?.[d.id]?.friend && !atWarWithRome(s, d.id));

/** Wire into turn.ts: news from your guest-friends, the refuge in exile, the embassy in hand, and the offers. */
export function abroadMonthly(s: GameState): void {
  if (s.gameOver) return;
  const pc = player(s);
  if (!pc?.alive) return;
  newsFromFriends(s);
  if (s.sflags.abroadMission) { missionMonth(s); return; }
  if (pc.exiled) {
    const key = s.flags.exileUntil ?? s.year;
    const list = refuges(s);
    if (list.length && s.flags.abroadRefuge !== key && s.pending.length <= 1) {
      s.flags.abroadRefuge = key; // once in each exile
      s.pending.push({ eventId: 'abroad_refuge', ctx: { pid: pick(s, list).id } });
    }
    return;
  }
  if (age(s, pc) < 18 || s.pending.length) return;
  if (s.flags.abroadHospesYear !== s.year) {
    const ready = powersNow(s).filter((d) => { const f = s.foreign?.[d.id]; return !!f && !f.friend && (f.you ?? 0) >= HOSPES_REGARD && !atWarWithRome(s, d.id); });
    if (ready.length && chance(s, 0.25)) { queueHospes(s, pick(s, ready).id); return; }
  }
  // an embassy takes most of a year: it is not offered when one of the age's crises is due in Rome (arcs.ts)
  if (envoyReady(s) && now(s) - (s.flags.abroadLegatioAt ?? -999) >= OFFER_GAP && !arcSoon(s, 12)) {
    const list = embassyCourts(s);
    if (list.length && chance(s, OFFER_CHANCE)) {
      s.flags.abroadLegatioAt = now(s);
      const c: Ctx = { pid: pick(s, list).id, imp: emperor(s) ? 1 : 0 };
      c.o = rollOpening(s, 'abroad_legatio_offer', OFFER_OPEN, c);
      s.pending.push({ eventId: 'abroad_legatio_offer', ctx: c });
    }
  }
}

/** One line on your ties with a court, for the World tab. */
export function foreignTieHint(s: GameState, id: string): string {
  const f = foreignView(s, id);
  const d = POWER_DEFS[id];
  if (!f || !d) return '';
  const parts = [f.you === undefined ? 'Your name is not known at their court' : `Their regard for you ${num(f.you)}: ${regardWord(f.you).replace(/\.$/, '').toLowerCase()}`];
  if (f.friend) parts.push(`your guest-friend there is ${f.friend}`);
  const at = s.flags[`abroadLetter_${id}`];
  if (at !== undefined && now(s) - at < LETTER_GAP) parts.push(`you wrote ${now(s) === at ? 'this month' : `${now(s) - at} month${now(s) - at === 1 ? '' : 's'} ago`}`);
  if (s.sflags.abroadMission === id) parts.push('you are on an embassy there now');
  return parts.join('; ') + '.';
}

/** When the player dies and his heir takes the house: the letters, the embassy in hand and the refuge die with him.
 *  The courts remember the son at half his father's regard; a guest-friend abroad passes to the heir, as hospitium
 *  passed from father to son. (Recommended for engine/family.ts on succession; it touches nothing else.) */
export function abroadSuccession(s: GameState): void {
  for (const k of Object.keys(s.flags)) if (k.startsWith('abroadLetter_')) delete s.flags[k];
  clearMission(s);
  delete s.flags.abroadRefuge;
  for (const f of Object.values(s.foreign ?? {})) if (f.you !== undefined) f.you = Math.round(f.you / 2);
}

const pOf = (c: Ctx) => POWER_DEFS[String(c.pid)];
const youNow = (s: GameState, c: Ctx) => foreignView(s, String(c.pid))?.you ?? 0;

const EV: Record<string, EventDef> = {
  abroad_hospes: {
    id: 'abroad_hospes', image: '🤝', title: (_s, c) => `A Guest-Friend among ${pOf(c)?.people ?? 'a Foreign People'}`,
    valid: (s, c) => standsNow(s, String(c.pid)) && !foreignView(s, String(c.pid))?.friend,
    text: (s, c) => `${openingText(HOSPES_OPEN, s, c)} If you take it, ${pOf(c).people} will count you a friend of one of their own; news of their court will reach you before it reaches the Senate; and if Rome ever turns you out, there is a house beyond the frontier that will open its door.`,
    options: [
      { label: 'Take the half-token: my house to yours.',
        hint: (s, c) => `Their regard for you +10 (now ${num(youNow(s, c))} → ${num(Math.min(100, youNow(s, c) + 10))}); from now on news of their court reaches you first; if you are ever exiled, a refuge at their court; +10% to your odds in any embassy there`,
        effect: (s, c) => {
          const id = String(c.pid);
          const d = POWER_DEFS[id];
          const f = foreignOf(s, id);
          const y0 = f.you ?? 0;
          f.friend = String(c.name);
          f.you = Math.min(100, y0 + 10);
          s.sflags[`abroadNews_${id}`] = rulerNow(s, id) ?? '';
          s.player.houseHistory.push(`${yl(s)}: guest-friendship was sworn with ${String(c.name)}, a noble of ${d.people}.`);
          return fx.join(`The half-token goes into the box by the household gods. ${String(c.name)} of ${d.people} is your guest-friend, and his house is yours`, `their regard for you ${sg(f.you - y0)} (now ${num(f.you)})`);
        } },
      { label: 'Thank him, and keep your house to yourself.',
        hint: (s, c) => `Nothing is sworn and nothing lost: their regard for you stays at ${num(youNow(s, c))}`,
        effect: (_s, c) => `${String(c.name)} puts the halves of the token away with a good grace. There is no offence taken, and no tie made.` },
    ],
  },
  abroad_legatio_offer: {
    id: 'abroad_legatio_offer', image: '📜', title: (s, c) => (c.imp && emperor(s) ? 'Caesar\'s Companion' : 'Named an Envoy'),
    valid: (s, c) => standsNow(s, String(c.pid)) && !!rulerNow(s, String(c.pid)) && !atWarWithRome(s, String(c.pid)) && envoyReady(s) && !s.sflags.abroadMission,
    text: (s, c) => {
      const d = pOf(c), f = foreignView(s, d.id)!;
      const client = footingIn(d, s.year) === 'client';
      return `${openingText(OFFER_OPEN, s, c)} ${cap1(d.people)} are ${towards(f.attitude)}${client ? ', and clients of the Roman people who must be reminded what that means' : ''}, and ${strength(d, f.might)}. It means ${MISSION_MONTHS} months away from Rome: no vote in the Senate, no morning crowd at your door, no cases in the Forum.${f.friend ? ` Your guest-friend ${f.friend} is at that court.` : ''}`;
    },
    options: [
      { label: 'Accept, and go.',
        hint: (s, c) => { const id = String(c.pid); return `Away from Rome ${MISSION_MONTHS} months (what can only be done in Rome waits); health −3 for the journey. After a month, an audience: plain words ${pct(plainOdds(s, id))}, flattery ${pct(flatterOdds(s, id))}, threats ${pct(threatOdds(s, id))}, or a gift of ${den(audienceGift(s, id))} (certain)`; },
        effect: (s, c) => startMission(s, c) },
      { label: 'Decline: your affairs keep you in Rome.',
        hint: (s, c) => `${cap1(favourWord(s, !!c.imp, -3))}; another man goes in your place`,
        effect: (s, c) => fx.join(`Another senator goes in your place, and ${c.imp && emperor(s) ? 'Caesar notes who would not leave Rome for him' : 'the House notes who would not leave Rome for it'}`, favour(s, !!c.imp, -3)) },
    ],
  },
  abroad_audience: {
    id: 'abroad_audience', image: '🏛', title: (s, c) => `Before ${rulerStyle(s, String(c.pid))}`,
    valid: (s, c) => missionOn(s, c) && standsNow(s, String(c.pid)) && !!rulerNow(s, String(c.pid)) && !atWarWithRome(s, String(c.pid)),
    text: (s, c) => {
      const d = pOf(c), f = foreignView(s, d.id)!;
      const client = footingIn(d, s.year) === 'client';
      const ask = client ? 'a client of the Roman people is to keep faith with Rome\'s friends, pay what it owes, and ask Rome\'s leave before it makes war' : `${theTitle(s, d.id)} is to keep ${his(s, d.id)} armies back from Rome's frontier and give no shelter to Rome's enemies`;
      return `${openingText(AUDIENCE_OPEN, s, c)} ${cap1(masters(s))}'s message is plain: ${ask}. ${cap1(d.people)} are ${towards(f.attitude)}, and ${strength(d, f.might)}.${f.friend ? ` Your guest-friend ${f.friend} stands among the nobles, and catches your eye.` : ''}`;
    },
    options: [
      { label: 'Speak plainly, as the Senate instructed.', labelFn: (s) => `Speak plainly, as ${masters(s)} instructed.`,
        hint: (s, c) => `${pct(plainOdds(s, String(c.pid)))} (oratory): attitude to Rome +10, their regard for you +5, dignitas +4, ${favourWord(s, imperial(s), 3)}; if ${he(s, String(c.pid))} refuses: attitude −5, regard −5, dignitas −2${failTail(s, c)}`,
        effect: (s, c) => {
          const id = String(c.pid), hostile = hostileCourt(s, id);
          if (chance(s, plainOdds(s, id))) { s.flags.abroadDone = 1; return fx.join(`You say what ${masters(s)} sent you to say, without ornament, and ${theTitle(s, id)} hears it out and agrees to it`, moveCourt(s, id, 10, 5, 4), favour(s, imperial(s), 3)); }
          return fx.join(`${cap1(theTitle(s, id))} hears you out and refuses every point`, moveCourt(s, id, -5, -5, -2), refusedAt(s, c, hostile));
        } },
      { label: 'Flatter the king and his ministers.', labelFn: (s, c) => `Flatter ${theTitle(s, String(c.pid))} and the ministers.`,
        hint: (s, c) => `${pct(flatterOdds(s, String(c.pid)))} (intrigue): attitude to Rome +8, their regard for you +12, dignitas +2; if they see through it: attitude −5, regard −3, dignitas −4 (Rome hears that you fawned)${failTail(s, c)}`,
        effect: (s, c) => {
          const id = String(c.pid), hostile = hostileCourt(s, id);
          if (chance(s, flatterOdds(s, id))) { s.flags.abroadDone = 1; return fx.join('You praise the wisdom of the throne and the wit of the ministers, a little more for the ones who matter, and get what you came for', moveCourt(s, id, 8, 12, 2)); }
          return fx.join('The ministers smile at each other while you speak. Word of the fawning Roman reaches Rome before you do', moveCourt(s, id, -5, -3, -4), refusedAt(s, c, hostile));
        } },
      { label: 'Threaten him with Rome\'s legions.', labelFn: (s, c) => `Threaten ${theTitle(s, String(c.pid))} with Rome's legions.`,
        hint: (s, c) => `${pct(threatOdds(s, String(c.pid)))} (martial and dignitas; harder at a strong court): attitude to Rome +12, their regard for you −5, dignitas +8, ${favourWord(s, imperial(s), 4)}; if ${he(s, String(c.pid))} calls your bluff: attitude −20, regard −10, dignitas −5${failTail(s, c)}`,
        effect: (s, c) => {
          const id = String(c.pid), hostile = hostileCourt(s, id);
          if (chance(s, threatOdds(s, id))) { s.flags.abroadDone = 1; return fx.join(`You remind ${theTitle(s, id)} what became of the kings who tried Rome's patience. There is a long silence, and then ${he(s, id)} yields`, moveCourt(s, id, 12, -5, 8), favour(s, imperial(s), 4)); }
          return fx.join(`${cap1(theTitle(s, id))} laughs, and asks where these legions are. ${cap1(his(s, id))} nobles laugh with ${him(s, id)}`, moveCourt(s, id, -20, -10, -5), refusedAt(s, c, hostile));
        } },
      { label: 'Give him a gift of your own.', labelFn: (s, c) => `Give a gift of your own (${den(audienceGift(s, String(c.pid)))}).`,
        hint: (s, c) => `Costs ${den(audienceGift(s, String(c.pid)))}. Certain: attitude to Rome +6, their regard for you +12, dignitas +1`,
        blocked: (s, c) => (s.player.money < audienceGift(s, String(c.pid)) ? `You need ${den(audienceGift(s, String(c.pid)))}.` : null),
        effect: (s, c) => {
          const id = String(c.pid);
          s.flags.abroadDone = 1;
          return fx.join('A gift from your own purse, beyond the gifts of the state, and chosen for the man: the court talks of nothing else for a week, and the business goes through', fx.money(s, -audienceGift(s, id)), moveCourt(s, id, 6, 12, 1));
        } },
    ],
  },
  abroad_refuge: {
    id: 'abroad_refuge', image: '🏺', title: () => 'A Door beyond the Frontier',
    valid: (s, c) => !!player(s).exiled && standsNow(s, String(c.pid)) && !!foreignView(s, String(c.pid))?.friend && !atWarWithRome(s, String(c.pid)),
    text: (s, c) => { const d = pOf(c), f = foreignView(s, d.id)!; return `Your guest-friend ${f.friend} has heard of your sentence almost before you have. His letter offers you a house at ${d.capital.name}, a place at ${rulerNow(s, d.id) ? `the table of ${rulerStyle(s, d.id)}` : 'the fires of his people'}, and the protection of a power Rome cannot reach. Roman exiles have gone to kings before, and Rome did not forget it.`; },
    options: [
      { label: 'Go to your guest-friend\'s country.',
        hint: (s) => `Stress −12; his purse +1,500 denarii; their regard for you +5; ${favourWord(s, !!emperor(s), -3)} (men say you have gone over to a foreign court)`,
        effect: (s, c) => { const id = String(c.pid); const f = foreignOf(s, id); const y0 = f.you ?? 0; f.you = Math.min(100, y0 + 5); return fx.join(`${f.friend} meets you at the frontier with horses and a purse. Exile among friends is still exile, but it is warmer`, fx.stress(s, -12), fx.money(s, 1500), `their regard for you ${sg(f.you - y0)} (now ${num(f.you)})`, favour(s, !!emperor(s), -3)); } },
      { label: 'Stay where the sentence sends you, and thank him.',
        hint: () => 'Stress −3: it is something, to be wanted somewhere',
        effect: (s, c) => fx.join(`You write back to ${foreignView(s, String(c.pid))?.friend ?? 'him'} with thanks, and stay where Rome can see you`, fx.stress(s, -3)) },
    ],
  },
};
Object.assign(EVENTS, EV);
