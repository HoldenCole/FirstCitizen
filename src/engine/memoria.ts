// The world remembers your house (R411). Three debts abroad that came back as single lines of the chronicle become
// scenes the player plays:
// - The king who grew up in your house (engine/regii.ts): when the prince reigns, his first letter or embassy as king
//   comes to you in his people's voice. Antiochus IV canvassed at Antioch in a white toga as he had seen Roman
//   candidates do (Polybius 26.1; Livy 41.20); Demetrius' flight was dressed as a hunt at Circeii (Polybius 31.14); Juba
//   II, "the most learned of kings" (Plutarch, Caesar 55), wrote of Rome and of Libya (Pliny, Natural History 5.16);
//   the Parthians despised Vonones for his litter, his Greek friends and his scorn of their feasts (Tacitus, Annals 2.2);
//   Agrippa left Rome owing half the Forum (Josephus, Antiquities 18.143–167); Tiridates III came home from the empire a
//   soldier (Agathangelos 34–46). His court's regard and attitude move when he reigns, as before (regii.ts REMEMBER, the
//   one chronicle line there); the letter adds only its own choices.
// - The hostage comes home (engine/hostage.ts): a year or more after the boy you raised went home, a gift and a request
//   from him; or, if he turned, a message across the frontier: a challenge, an offer, a warning to your son. The effects
//   of his homecoming or his turning stay where they were; the message adds only its own.
// - A king remembers your father (engine/abroadState.ts abroadSuccession): when the house passes to the heir, each
//   guest-friend abroad still standing (the house's inherited tie first, at most two) writes to him in his first months,
//   as a guest-friend wrote to the son of a house when the father died (Cicero, For King Deiotarus 39–41): he may renew
//   the bond with a gift his purse allows, which wins back the regard the succession halved, write back warmly, or let
//   it lapse, and the friend is lost. A ward's guardian answers for him, and spends nothing of a ward's estate abroad.
// Round 431: a king your house raised (engine/regii.ts raisedKings, from the record of the people your house knows
// abroad) writes to the heir too when the head of the house changes, once per king, through the heir's letter scene
// (sflags.memHeir entries "pid:lost:rex"; sflags.memRexHeir lists the kings who have written); the warm answer speaks
// of the right dead man (father, grandfather or kinsman); and no hint or result shows a change that does not happen
// ("+10 (100 → 100)" is gone: the clause is left out when the number is already at its bound).
// Wire memoriaMonthly into turn.ts beside tieLetterMonthly; game.ts imports this module for its scenes.
import type { GameState, Person } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { chance, clamp } from './rng';
import { addOpinion, age, log, playerFamilyMembers } from './util';
import { forYears } from './house';
import * as fx from './effects';
import { atWarWithRome, foreignOf, foreignView, powersNow, rulerNow } from './foreignState';
import { atSeat, POWER_DEFS } from '../data/powers';
import { rulerMid } from './abroad';
import { REGII, raisedKings, type RegiusDef } from './regii';
import { exterus, noteExterus } from './exteri';
import { inheritedTie } from './tieAbroad';
import { tieGift, tieKind } from './tieLetter';
import { hostTown } from './hospites';

type Ctx = Record<string, string | number>;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** The king's first letter: what each request brings. A gift (and a friend who asks is a little less a friend); his
 *  horse for your army (a command's loyalty; with no command, his promise: regard); a word for Rome (his court's
 *  attitude, and your name in the Senate); a place at his court for a young kinsman; or nothing asked (regard). */
export const REX = { gift: 5_000, giftRegard: -5, horse: 5, promise: 5, word: 8, wordDignitas: 2, kinDignitas: 5, kinOpinion: 10, clean: 10 } as const;
/** The cold letter: mend it with a gift, answer as a Roman, or let it pass. */
export const COLD = { mend: 1_000, mendRegard: 10, proudDignitas: 2, proudRegard: -5 } as const;
/** The hostage's gift, and what each answer to his request does. */
export const HOSTAGE_WORD = { gift: 2_000, speakInfluence: -5, speakAttitude: 5, speakRegard: 5, keepRegard: -5, returnDignitas: 2, returnRegard: 10, senateDignitas: 2, senateRegard: -5, answerRegard: 10, answerDignitas: -2 } as const;
/** The heir's letters: a warm answer's regard; the gift wins back what the succession halved, and never less than this. */
export const HEIR_WARM = 3;
export const HEIR_GIFT_MIN = 6;
/** Timing, in months: the king's letter waits this long for a quiet month; the hostage's word comes from a year after
 *  he went home (a chance each month) and by three years; the heir's letters from the second month after the succession,
 *  spaced, each waiting a few months for a quiet one, and none after two years. */
const REX_WAIT = 3;
const HOSTAGE_FROM = 12, HOSTAGE_BY = 36, HOSTAGE_CHANCE = 0.15;
const HEIR_FROM = 2, HEIR_GAP = 3, HEIR_WAIT = 4, HEIR_LAST = 24;

const pidOf = (c: Ctx) => String(c.pid ?? '');
const standsNow = (s: GameState, id: string) => !!id && powersNow(s).some((d) => d.id === id);
const youNow = (s: GameState, id: string) => foreignView(s, id)?.you ?? 0;
const attNow = (s: GameState, id: string) => foreignView(s, id)?.attitude ?? 0;
const people = (id: string) => POWER_DEFS[id]?.people ?? 'his people';
const alive = (s: GameState) => !!s.people[s.playerId]?.alive;
/** A ward: his guardian answers letters for him and spends nothing abroad. */
const ward = (s: GameState) => !!s.sflags.ward && s.sflags.ward === s.playerId;
const WARD_GIFT = 'Your guardian will not spend a ward\'s estate on gifts abroad.';

/** Move a court's regard for you and say so, with its numbers. */
/** Move a court's regard for you and say so, with its numbers; nothing at all when it is already at its bound. */
function moveRegard(s: GameState, id: string, d: number): string {
  const f = foreignOf(s, id);
  const y0 = f.you ?? 0;
  f.you = clamp(y0 + d, -100, 100);
  return f.you === y0 ? '' : `their regard for you ${sg(f.you - y0)} (now ${num(f.you)})`;
}
function moveAttitude(s: GameState, id: string, d: number): string {
  const f = foreignOf(s, id);
  const a0 = f.attitude;
  f.attitude = clamp(a0 + d, -100, 100);
  return f.attitude === a0 ? '' : `their attitude to Rome ${sg(f.attitude - a0)} (now ${num(f.attitude)})`;
}
/** The hint's clause for a move, or '' when the number is already at its bound and nothing would change. */
const regardHint = (s: GameState, id: string, d: number) => { const a = youNow(s, id), b = clamp(a + d, -100, 100); return a === b ? '' : `their regard for you ${sg(b - a)} (${num(a)} → ${num(b)})`; };
const attitudeHint = (s: GameState, id: string, d: number) => { const a = attNow(s, id), b = clamp(a + d, -100, 100); return a === b ? '' : `their attitude to Rome ${sg(b - a)} (${num(a)} → ${num(b)})`; };
/** "A; b" with the empty parts left out, and a capital at the start. */
const semi = (...parts: string[]) => cap(parts.filter(Boolean).join('; '));

// —— 1. The king who grew up in your house ——
const defOf = (id: unknown): RegiusDef | undefined => REGII.find((r) => r.id === id);
/** He still reigns over a court that stands. */
const reigns = (s: GameState, c: Ctx) => { const d = defOf(c.id); return !!d && standsNow(s, d.power) && rulerNow(s, d.power) === d.ruler; };
/** A young man of the house a king could take into his court: a son or nephew of 14 to 30, the eldest of them. */
function youngKin(s: GameState): Person | undefined {
  return playerFamilyMembers(s).filter((p) => p.gender === 'm' && p.id !== s.playerId && age(s, p) >= 14 && age(s, p) <= 30).sort((a, b) => a.birthYear - b.birthYear || a.birthMonth - b.birthMonth)[0];
}
const kinOf = (s: GameState, c: Ctx) => { const p = c.kin ? s.people[String(c.kin)] : undefined; return p?.alive ? p : undefined; };
const KING = (_s: GameState, c: Ctx) => String(c.id);
const REX_COURTS = ['antiochus', 'demetrius', 'juba', 'vonones', 'antigonus', 'agrippa', 'tiridates', 'tigranes'];

const REX_OPEN: Opening[] = [
  { ok: (s, c) => KING(s, c) === 'antiochus', text: (s, c) => `An embassy from Antioch comes up the Sacred Way with a crown of gold for your house, and a letter in the hand of ${rulerMid(s, pidOf(c))}: "I learned under your roof how Romans ask the people for their votes. At Antioch I put on a white toga and go round the market taking men by the hand, as I saw your candidates do, and my courtiers think me mad. Tell me what my old host would have of me."` },
  { ok: (s, c) => KING(s, c) === 'antiochus', text: (s, c) => `A Syrian ship brings you a letter and twenty jars of the wine of Laodicea. ${cap(rulerMid(s, pidOf(c)))} writes in good Latin: "I stood at the open doors of your Senate-house as a hostage and listened to a free people argue. I have built a council-house at Antioch, and no one in it dares argue with me. Ask what you will of a king who remembers your house."` },
  { ok: (s, c) => KING(s, c) === 'demetrius', text: (s, c) => `A Syrian ship puts in at Ostia, on the road he left by, with a letter from ${rulerMid(s, pidOf(c))}: "We used to say we were going hunting. Now I hunt lions in the hills above Antioch, and think of the boar we chased at Circeii. Your house kept me when the Senate would not let me go. Ask what you will of a king."` },
  { ok: (s, c) => KING(s, c) === 'demetrius', text: (s, c) => `An envoy from Antioch waits in your atrium with a letter sealed with the anchor of the house of Seleucus. ${cap(rulerMid(s, pidOf(c)))} writes that he drinks too much and sleeps too little, as kings do, and that the only nights he remembers sleeping well were under your roof: "Tell me what a friend in Syria can do for you."` },
  { ok: (s, c) => KING(s, c) === 'juba', text: (s, c) => `A ship from Iol, which the king now calls Caesarea, brings a chest of books and a letter in a scholar's Greek from ${rulerMid(s, pidOf(c))}: "I am writing a history of the Romans for the Greeks, and every custom in it I first saw at your table. My library grows faster than my army. Write and tell me what you need, and what you are reading."` },
  { ok: (s, c) => KING(s, c) === 'juba', text: (s, c) => `${cap(rulerMid(s, pidOf(c)))} sends you a tusk of ivory, a table of citrus-wood from the Atlas and a book he has written on the sources of the Nile. "My Moors think a king should ride and hunt," he writes, "and I would rather read. You taught me a man may do both. Ask me for anything but my books."` },
  { ok: (s, c) => KING(s, c) === 'vonones', text: (s, c) => `An envoy in Parthian trousers and a Roman cloak brings you a letter from ${rulerMid(s, pidOf(c))}: "The nobles who begged Caesar for me now mock me. I go by litter and not on horseback, I keep Greek friends at my table, and I laugh at their feasts. They say I learned my habits in your house, and they are right. Write to me, friend: I have few here."` },
  { ok: (s, c) => KING(s, c) === 'vonones', text: (s, c) => `A caravan from the Euphrates brings silk to your door, and a letter under the seal of the Arsacids. ${cap(rulerMid(s, pidOf(c)))} has written it in Latin, which no one at his court can read: "I am a king among men who think me a Roman. Remind me what your house taught me, and ask what you will while I still have it to give."` },
  { ok: (s, c) => KING(s, c) === 'antigonus', text: (s, c) => `A letter comes from Jerusalem, from ${rulerMid(s, pidOf(c))}: "My father and I left your city by night, and I have not forgotten whose roof we left. Rome and I may yet be enemies; your house and mine need not be. Ask what you will."` },
  { ok: (s, c) => KING(s, c) === 'agrippa', text: (s, c) => `A letter comes from ${rulerMid(s, pidOf(c))}, written large and laughing: "I owed half of Rome money when I left it, and the other half would not lend to me. Your house fed me and never asked for a coin. Now I am a king, and the bankers of the Forum write to me with bows. Ask me for something before I spend it all."` },
  { ok: (s, c) => KING(s, c) === 'agrippa', text: (s, c) => `${cap(rulerMid(s, pidOf(c)))} sends an envoy with a chest of Tyrian purple and a letter: "When I sailed from Italy I had nothing but debts and the memory of your table. God has given me my grandfather's kingdom. A king who forgets the house that fed him deserves to lose it; ask what you will."` },
  { ok: (s, c) => KING(s, c) === 'tiridates', text: (s, c) => `A letter comes over the mountains from ${rulerMid(s, pidOf(c))}, in a soldier's Latin: "The Persians are gone from my father's country, and I sit where he sat. I learned to read in your house, and to fight, and I have not forgotten which I learned first. Tell me what my old host would have of me."` },
  { ok: (s, c) => KING(s, c) === 'tiridates', text: (s, c) => `An Armenian noble rides into Rome with a gift of horses for your house and a letter from ${rulerMid(s, pidOf(c))}: "They say in Armenia that I wrestled bulls in Rome. I wrestled your sons, and lost. Ask what you will of the king you raised."` },
  // Tiberius set the diadem on Tigranes' head from the tribunal (Suetonius, Tiberius 9.1); his brother Artaxias had held
  // the throne the ten years he waited in Rome (Cassius Dio 51.16.2, 54.9.4–5) (R484)
  { ok: (s, c) => KING(s, c) === 'tigranes', text: (s, c) => `A letter comes from Artaxata, from ${rulerMid(s, pidOf(c))}: "Tiberius set the diadem on my head from a tribunal before his legions, and the Armenians cheered him louder than they cheered me. I learned in your house that a crown from Rome is a heavy thing to wear. Ask what you will of a king who remembers who fed him while he waited."` },
  { ok: (s, c) => KING(s, c) === 'tigranes', text: (s, c) => `A caravan from Armenia brings a gift of horses to your door, and a letter in careful Latin from ${rulerMid(s, pidOf(c))}: "Ten years I waited in Rome while my brother sat on my father's throne. Your house made the waiting bearable. I sit there now; ask what you will."` },
  { ok: (s, c) => !REX_COURTS.includes(KING(s, c)), text: (s, c) => `A letter comes from ${rulerMid(s, pidOf(c))}, who grew up in your house: "I am a king now, and I remember your table. Ask what you will."` },
];
const COLD_OPEN: Opening[] = [
  { text: (s, c) => `A letter comes from ${rulerMid(s, pidOf(c))}: three lines in a secretary's Greek, thanking the Senate and People of Rome for their friendship. It names no one in your house. His envoy tells your steward, when pressed, that the king remembers the years he spent in Rome, and the house he spent them in.` },
  { text: (s, c) => `The freedman you sent east with your house's greetings to ${rulerMid(s, pidOf(c))} comes home after five months. He was kept forty days at the palace gate and sent away without an audience, and your gift came back unopened.` },
  { text: (s, c) => `The envoys of ${rulerMid(s, pidOf(c))} come to Rome to renew their king's friendship with the Roman people. They call at every great house on the Palatine but yours, and they make sure it is noticed.` },
];

/** Queue the king's first letter, once he reigns (regii.ts sets sflags.memRex = "id|good" or "id|bad"). */
function kingLetter(s: GameState, m: number): boolean {
  const v = s.sflags.memRex;
  if (!v) return false;
  const [id, mood] = v.split('|');
  const d = defOf(id);
  const k = m - (s.flags.memRexAt ?? m);
  if (!d || !reigns(s, { id })) { delete s.sflags.memRex; delete s.flags.memRexAt; return false; }
  if (s.pending.length && k < REX_WAIT) return false;
  delete s.sflags.memRex; delete s.flags.memRexAt;
  const kin = youngKin(s);
  const c: Ctx = { id, pid: d.power, kin: kin?.id ?? '' };
  const ev = mood === 'bad' ? 'memoria_rex_cold' : 'memoria_rex';
  c.o = rollOpening(s, ev, mood === 'bad' ? COLD_OPEN : REX_OPEN, c);
  s.pending.push({ eventId: ev, ctx: c });
  return true;
}

// —— 2. The hostage comes home ——
/** hostage.ts sets sflags.memHostage = "friend|name|pid|adj|lord" (or "turned|…"), flags.memHostageAt and memHostageGen,
 *  and sflags.memHostageWhy for a boy who came by a peace or a frontier post rather than a war. */
const hostageOf = (_s: GameState, c: Ctx) => String(c.name || '') || 'The boy you raised';
const hostageCourt = (s: GameState, c: Ctx) => (pidOf(c) && standsNow(s, pidOf(c)) ? pidOf(c) : '');
const whose = (c: Ctx) => (c.adj ? `${String(c.adj)} ` : '');
const GIFT_OPEN: Opening[] = [
  { text: (s, c) => `A string of horses comes up the road to your door, led by men in ${whose(c)}cloaks: a gift from ${hostageOf(s, c)}, who rules his people now. With them comes a letter in the careful Latin you had him taught, and it begins, "To the Roman who raised me."` },
  // a boy given for a frontier peace (hostage.ts, ctx.why 'post') came from no war
  { ok: (_s, c) => c.why !== 'post', text: (s, c) => `${hostageOf(s, c)}'s envoy, a grey chief who fought against Rome in the war that brought the boy to you, stands in your atrium with a chest of silver and a message learned by heart: "He who rules his people now sends the house that fed him what a son sends."` },
  { text: (s, c) => `A trader from the frontier brings you a letter and a gift of silver from ${hostageOf(s, c)}. He rules his people now, he writes, and he has not forgotten whose bread he ate as a boy.` },
];
const sonName = (s: GameState, c: Ctx) => s.people[String(c.son ?? '')]?.praenomen ?? '';
const WORD_OPEN: Opening[] = [
  { text: (s, c) => `A Roman trader, freed after a winter in chains${hostageCourt(s, c) ? ` among ${people(pidOf(c))}` : ''}, brings you a message he was made to learn by heart: "${hostageOf(s, c)} to the man who raised him. You taught me how a legion marches. Tell your Senate to send me another, and I will show them how well I learned."` },
  { text: (s, c) => `A message comes across the frontier tied to a spear-shaft: ${hostageOf(s, c)} will hear terms, but only from the Roman whose house raised him. "The others lie," it says. "You never did."` },
  { ok: (s, c) => !!sonName(s, c), text: (s, c) => `A letter in a hand you know, the Latin you had him taught, comes across the frontier: "${hostageOf(s, c)} to your son ${sonName(s, c)}. We grew up under one roof. Do not serve on this frontier. I would not want to meet you in the forest."` },
];

function hostageWord(s: GameState, m: number): boolean {
  const v = s.sflags.memHostage;
  if (!v) return false;
  const [way, name, pid, adj, lord] = v.split('|');
  const why = s.sflags.memHostageWhy ?? '';
  const clear = () => { delete s.sflags.memHostage; delete s.sflags.memHostageWhy; delete s.flags.memHostageAt; delete s.flags.memHostageGen; };
  // his word is for the man who raised him: an heir does not get it, and a court that has fallen sends none
  if ((s.flags.memHostageGen ?? s.player.generation) !== s.player.generation || (pid && !standsNow(s, pid))) { clear(); return false; }
  const k = m - (s.flags.memHostageAt ?? m);
  if (k < HOSTAGE_FROM || (k < HOSTAGE_BY && (s.pending.length || !chance(s, HOSTAGE_CHANCE)))) return false;
  clear();
  const son = playerFamilyMembers(s).filter((p) => p.gender === 'm' && s.people[s.playerId]?.childrenIds.includes(p.id) && age(s, p) >= 14).sort((a, b) => a.birthYear - b.birthYear)[0];
  const c: Ctx = { name, pid, adj, lord, gen: s.player.generation, ...(son ? { son: son.id } : {}), ...(why ? { why } : {}) };
  const ev = way === 'turned' ? 'memoria_hostage_word' : 'memoria_hostage_gift';
  c.o = rollOpening(s, ev, way === 'turned' ? WORD_OPEN : GIFT_OPEN, c);
  s.pending.push({ eventId: ev, ctx: c });
  return true;
}
const hostageValid = (s: GameState, c: Ctx) => alive(s) && Number(c.gen ?? s.player.generation) === s.player.generation && (!pidOf(c) || standsNow(s, pidOf(c)));

// —— 3. A king remembers your father ——
/** The dead head of the house the letter mourns, and what he was to the heir. */
const deadOf = (s: GameState, c: Ctx) => s.people[String(c.dead ?? '')];
function deadName(s: GameState, c: Ctx): string {
  const p = deadOf(s, c);
  if (!p) return 'your father';
  const heir = s.people[s.playerId];
  const name = `${p.praenomen} ${p.nomen}${p.cognomen ? ` ${p.cognomen}` : ''}`;
  if (heir?.fatherId === p.id) return `your father, ${name}`;
  const f = heir?.fatherId ? s.people[heir.fatherId] : undefined;
  if (f?.fatherId === p.id) return `your grandfather, ${name}`;
  return name;
}
/** The dead man in mid-sentence, with the comma that closes "your father, Gaius Vibius," before the sentence goes on. */
const deadMid = (s: GameState, c: Ctx) => { const n = deadName(s, c); return /, /.test(n) ? `${n},` : n; };
const deadPlain = (s: GameState, c: Ctx) => { const p = deadOf(s, c); return p ? `${p.praenomen} ${p.nomen}${p.cognomen ? ` ${p.cognomen}` : ''}` : 'the head of your house'; };
/** The dead man's last days, as the heir's answer speaks of them: his father's, his grandfather's, or a kinsman's by
 *  name (deadName). Pure. */
export function deadDays(s: GameState, c: Ctx): string {
  const n = deadName(s, c);
  if (n.startsWith('your father')) return 'your father\'s last days';
  if (n.startsWith('your grandfather')) return 'your grandfather\'s last days';
  return `the last days of ${n}, your kinsman`;
}
const heirWord = (s: GameState, c: Ctx) => { const p = deadOf(s, c); const heir = s.people[s.playerId]; return p && heir?.fatherId === p.id ? 'son' : 'heir'; };
const writerOf = (c: Ctx) => String(c.name || '') || 'A secretary of the court';
const townOf = (s: GameState, c: Ctx) => hostTown(pidOf(c), String(c.name || '') || undefined, s.year);
/** The friend as a log line names him: "Adiatorix at the court of King Deiotarus of Galatia", or the king himself. */
const friendAt = (s: GameState, c: Ctx) => (c.kind === 'king' ? rulerMid(s, pidOf(c)) : `${writerOf(c)} at the court of ${rulerMid(s, pidOf(c))}`);
const kingName = (c: Ctx) => String(c.name || '').replace(/^King /, '');
/** "Marcus Lucilius for twenty years"; a man who died young had time for less, and a boy for nothing: then it was the house. */
export function tradedWith(s: GameState, c: Ctx): string {
  const p = deadOf(s, c), n = p ? age(s, p) : 60;
  const years = n < 20 ? '' : forYears(20, n);
  return years ? `${deadPlain(s, c)} ${years}` : `your house before ${deadPlain(s, c)} had the seal`;
}
const HEIR_OPEN: Opening[] = [
  { ok: (_s, c) => c.kind === 'old', text: (s, c) => `A letter comes from ${townOf(s, c)}, sealed in black wax. "${writerOf(c)} to the ${heirWord(s, c)} of ${deadPlain(s, c)}, greeting, and grief," it begins. "The half of the token our forebears broke is in your house now. He kept it faithfully, and I mourn him as a brother. Tell me you will keep it as he did."` },
  { ok: (_s, c) => c.kind === 'old', text: (s, c) => `Among the letters of mourning is one in a fine Greek hand from ${townOf(s, c)}. ${writerOf(c)} has heard of the death of ${deadMid(s, c)} from a Roman trader, and poured a libation for him at his own hearth: "Our houses have been friends for longer than either of us has lived. Do not let it end with him."` },
  { ok: (_s, c) => c.kind === 'trade', text: (s, c) => `A letter comes with the first ships of the season, from ${writerOf(c)} ${atSeat(townOf(s, c))}. There are no prices in it this time. "I traded with ${tradedWith(s, c)} and never needed a witness. They tell me his ${heirWord(s, c)} holds the house now. Will you trust me as he did?"` },
  { ok: (_s, c) => c.kind === 'trade', text: (s, c) => `${writerOf(c)}, ${atSeat(townOf(s, c))}, has heard that ${deadMid(s, c)} is dead, and sends a jar of the best he has for the funeral feast and a letter: "Your house has never cheated mine by a single jar. I would go on as we were, if you will."` },
  { ok: (_s, c) => c.kind === 'soldier', text: (s, c) => `A letter in rough Latin comes by a veteran's hand from ${writerOf(c)}, among ${people(pidOf(c))}: "I have heard that ${deadPlain(s, c)} is dead. Your house and mine have kept faith since our fathers shared their bread on campaign. If you are the man he was, write to me."` },
  { ok: (_s, c) => c.kind === 'kin', text: (s, c) => `Your kin across the frontier have heard of the death of ${deadName(s, c)}, and ${writerOf(c)} writes for them, by a scribe who knows Latin: "We mourn him with you. You are of our blood as well as Rome's. Do not forget the hearth among ${people(pidOf(c))} where you are kin."` },
  { ok: (s, c) => c.kind === 'king' && (!c.rex || raisedByDead(s, c)), text: (s, c) => `A letter comes from ${rulerMid(s, pidOf(c))} in his own hand: ${c.rex ? `"I grew up under the roof of ${deadPlain(s, c)}, and I mourn him as a son mourns. His house is my house still, if you will have it so."` : `"A king has many friends at Rome while he has gifts to send. ${cap(deadPlain(s, c))} was one before that, and stayed one after. I mourn him as one mourns a brother. His house is my friend's house still, if you will have it so."`}` },
  // the king your house raised writes to the heir (regii.ts raisedKings): under the dead man's roof, or an earlier head's
  { ok: (s, c) => !!c.rex && raisedByDead(s, c), text: (s, c) => `An envoy of ${rulerMid(s, pidOf(c))} rides into Rome with his king's seal and a letter in Latin, the Latin he learned in your house: "They tell me ${deadPlain(s, c)} is dead, who kept me when I was a boy far from home. I have ordered mourning at my court as for a father. Tell me that his ${heirWord(s, c)} will be to me what he was."` },
  { ok: (s, c) => !!c.rex && !raisedByDead(s, c), text: (s, c) => `A letter comes from ${rulerMid(s, pidOf(c))} in his own hand: "I grew up in your house, in the days of ${raiserName(s, c)}, and I hear that ${deadPlain(s, c)} is dead. I mourn with your house as a son of it. Its door was open to me once; mine is open to you."` },
  { ok: (s, c) => !!c.rex && !raisedByDead(s, c), text: (s, c) => `An envoy from ${rulerMid(s, pidOf(c))} brings your house a gift for the tomb of ${deadPlain(s, c)} and a letter: "Your house raised me, and a king who forgets the roof he grew up under deserves to lose his own. I would be the friend of its new head, as I was of the old."` },
  { ok: (_s, c) => c.kind === 'guest', text: (s, c) => `A letter comes from ${townOf(s, c)}, from ${writerOf(c)}, your house's guest-friend at the court of ${rulerMid(s, pidOf(c))}: "${cap(deadPlain(s, c))} and I swore friendship over bread and salt, and I hear that he is dead. I mourn him. Write to me, and let the friendship pass to you, as such things pass among us."` },
  { ok: (_s, c) => c.kind === 'guest', text: (s, c) => `${writerOf(c)}, of ${townOf(s, c)}, sends a letter of mourning for ${deadName(s, c)}, and a small gift for the tomb. "He was my guest, and I was his," he writes. "They tell me the friendship is yours now, if you want it."` },
];

/** The king your house raised, as the heir's letter names him: his record, and whether the dead man raised him. */
const rexRec = (s: GameState, c: Ctx) => exterus(s, pidOf(c), kingName(c));
const raisedByDead = (s: GameState, c: Ctx) => !!c.rex && rexRec(s, c)?.by === String(c.dead ?? '');
/** The head of your house the king grew up under, by name (or "your forebears"). */
const raiserName = (s: GameState, c: Ctx) => { const p = s.people[rexRec(s, c)?.by ?? '']; return p ? `${p.praenomen} ${p.nomen}${p.cognomen ? ` ${p.cognomen}` : ''}` : 'your forebears'; };

/** When the head of the house changes, each king your house raised who reigns now writes to the heir, once per king:
 *  his court's entry in the heir's letters is marked "rex" (or added, "pid:0:rex"). */
function rexToHeir(s: GameState): void {
  const kings = raisedKings(s);
  if (!kings.length) return;
  const list = (s.sflags.memHeir ?? '').split(',').filter(Boolean);
  for (const k of kings) {
    const friend = foreignView(s, k.power)?.friend ?? '';
    const i = list.findIndex((e) => e.split(':')[0] === k.power && kingName({ name: friend }) === k.name);
    if (i >= 0) list[i] = `${list[i].split(':').slice(0, 2).join(':')}:rex`;
    else list.push(`${k.power}:0:rex`);
  }
  s.sflags.memRexHeir = [...(s.sflags.memRexHeir ?? '').split(',').filter(Boolean), ...kings.map((k) => k.key)].join(',');
  s.sflags.memHeir = list.join(',');
  if (s.flags.memHeirAt === undefined) s.flags.memHeirAt = s.stats.monthsPlayed;
  if (!s.sflags.memHeirOf && s.sflags.memHead) s.sflags.memHeirOf = s.sflags.memHead;
}

/** The friends abroad abroadSuccession named for the heir (sflags.memHeir = "pid:lost,…", the inherited tie first). */
function heirLetters(s: GameState, m: number): boolean {
  const list = (s.sflags.memHeir ?? '').split(',').filter(Boolean);
  if (!list.length) return false;
  const k = m - (s.flags.memHeirAt ?? m);
  const clear = () => { delete s.sflags.memHeir; delete s.flags.memHeirAt; delete s.flags.memHeirNext; delete s.sflags.memHeirOf; };
  if (k > HEIR_LAST) { clear(); return false; }
  const next = s.flags.memHeirNext ?? HEIR_FROM;
  if (k < next || (s.pending.length && k < next + HEIR_WAIT)) return false;
  const [pid, lost, rex] = list[0].split(':');
  const dead = s.sflags.memHeirOf ?? '';
  const rest = list.slice(1);
  if (rest.length) { s.sflags.memHeir = rest.join(','); s.flags.memHeirNext = k + HEIR_GAP; } else clear();
  // the king your house raised writes in his own name, whoever is the house's guest-friend at his court
  const king = rex ? rulerNow(s, pid) : undefined;
  const name = king ? `King ${king}` : foreignView(s, pid)?.friend ?? '';
  const t = inheritedTie(s);
  const kind = king ? 'king' : t && t.power === pid ? tieKind(t) : /^King /.test(name) ? 'king' : 'guest';
  const c: Ctx = { pid, name, dead, lost: Number(lost) || 0, kind, ...(king ? { rex: 1 } : {}) };
  if (!heirValid(s, c)) return false;
  c.o = rollOpening(s, 'memoria_heir', HEIR_OPEN, c);
  s.pending.push({ eventId: 'memoria_heir', ctx: c });
  return true;
}
function heirValid(s: GameState, c: Ctx): boolean {
  const pid = pidOf(c);
  if (!alive(s) || !c.name || !standsNow(s, pid) || atWarWithRome(s, pid)) return false;
  // the king your house raised writes while he reigns, guest-friend or not
  if (c.rex) return rulerNow(s, pid) === kingName(c) && rexRec(s, c)?.role === 'prince';
  if (foreignView(s, pid)?.friend !== c.name) return false;
  return c.kind !== 'king' || rulerNow(s, pid) === kingName(c);
}
/** The raised king who is not the house's guest-friend at his court: his letter has no friendship to lapse. */
const rexOnly = (s: GameState, c: Ctx) => !!c.rex && foreignView(s, pidOf(c))?.friend !== c.name;
/** The gift wins back what the succession halved, and never less than HEIR_GIFT_MIN. */
export const heirGiftRegard = (c: Ctx) => Math.max(Number(c.lost) || 0, HEIR_GIFT_MIN);

/** Wire into turn.ts beside tieLetterMonthly: one scene a month at most, the heir's letters first. It also keeps the
 *  head of the house it saw last (sflags.memHead), so that abroadSuccession can name the dead man. */
export function memoriaMonthly(s: GameState): void {
  if (s.gameOver) return;
  // the head of the house has changed since last month: the kings your house raised write to the heir too
  if (alive(s) && s.sflags.memHead && s.sflags.memHead !== s.playerId) rexToHeir(s);
  if (alive(s)) {
    const m = s.stats.monthsPlayed;
    if (!heirLetters(s, m)) if (!kingLetter(s, m)) hostageWord(s, m);
  }
  s.sflags.memHead = s.playerId;
}

const EV: Record<string, EventDef> = {
  memoria_rex: {
    id: 'memoria_rex', image: '👑', title: () => 'A Letter from the King You Raised',
    valid: (s, c) => alive(s) && reigns(s, c),
    text: (s, c) => `${openingText(REX_OPEN, s, c)} ${cap(people(pidOf(c)))}' regard for you stands at ${num(youNow(s, pidOf(c)))}, their attitude to Rome at ${num(attNow(s, pidOf(c)))}.${ward(s) ? ' Your guardian reads it to you: a ward may thank a king, but not ask him for anything.' : ''}`,
    options: [
      { label: 'Ask him for a gift worthy of a king.',
        hint: (s, c) => semi(`+${den(REX.gift)}`, regardHint(s, pidOf(c), REX.giftRegard) && `${regardHint(s, pidOf(c), REX.giftRegard)}, for a friend who asks is a little less a friend`),
        blocked: (s) => (ward(s) ? 'A ward cannot ask favours of a king.' : null),
        effect: (s, c) => { log(s, `${cap(rulerMid(s, pidOf(c)))}, who grew up in your house, sends your house a king's gift.`, 'good'); return fx.join('The gift comes by the next ship, with a letter that does not mention it', fx.money(s, REX.gift), moveRegard(s, pidOf(c), REX.giftRegard)); } },
      { label: 'Ask for his horsemen to ride with your army.',
        hint: (s, c) => (s.player.command
          ? (s.player.command.loyalty < 100 ? `Your army's loyalty ${sg(Math.min(100, s.player.command.loyalty + REX.horse) - s.player.command.loyalty)} (${s.player.command.loyalty} → ${Math.min(100, s.player.command.loyalty + REX.horse)}), for his horse rides with your legions` : 'His horse rides with your legions')
          : `You hold no command: he promises his horse for the day Rome sends you to war${regardHint(s, pidOf(c), REX.promise) ? `, and ${regardHint(s, pidOf(c), REX.promise)}` : ''}`),
        blocked: (s) => (ward(s) ? 'A ward cannot ask favours of a king.' : null),
        effect: (s, c) => {
          log(s, `${cap(rulerMid(s, pidOf(c)))}, who grew up in your house, ${s.player.command ? 'sends his horsemen to your army' : 'promises you his horsemen'}.`, 'good');
          const cmd = s.player.command;
          if (cmd) { const l0 = cmd.loyalty; cmd.loyalty = clamp(l0 + REX.horse, 0, 100); return fx.join('His horsemen ride into your camp within the season, and your legionaries eat their dates and learn their songs', cmd.loyalty !== l0 ? `your army's loyalty ${sg(cmd.loyalty - l0)} (now ${cmd.loyalty})` : ''); }
          return fx.join('He swears by his gods that his horse will ride with you whenever Rome sends you to war', moveRegard(s, pidOf(c), REX.promise));
        } },
      { label: 'Ask him to speak for Rome among his people.',
        hint: (s, c) => semi(attitudeHint(s, pidOf(c), REX.word), `dignitas +${REX.wordDignitas}, for the Senate hears whose friend he is`),
        blocked: (s) => (ward(s) ? 'A ward cannot ask favours of a king.' : null),
        effect: (s, c) => { log(s, `${cap(rulerMid(s, pidOf(c)))}, who grew up in your house, speaks for Rome at his court.`, 'world'); return fx.join('He speaks for the Roman people before his nobles, and says where he learned to', moveAttitude(s, pidOf(c), REX.word), fx.dignitas(s, REX.wordDignitas)); } },
      { label: 'Ask a place at his court for a young man of your house.',
        hint: (s, c) => { const k = kinOf(s, c); if (!k) return `A son or nephew of 14 to 30: his dignitas +${REX.kinDignitas}, his opinion of you ${sg(REX.kinOpinion)}`; const o1 = clamp(k.opinion + REX.kinOpinion, -100, 100); return `${k.praenomen}: his dignitas +${REX.kinDignitas}${o1 !== k.opinion ? `, his opinion of you ${sg(o1 - k.opinion)} (${num(k.opinion)} → ${num(o1)})` : ''}, for a year at a king's court`; },
        blocked: (s, c) => (ward(s) ? 'A ward cannot ask favours of a king.' : kinOf(s, c) ? null : 'No son or nephew of your house is of an age to go (14 to 30).'),
        effect: (s, c) => {
          const k = kinOf(s, c)!;
          const d0 = k.dignitas;
          k.dignitas += REX.kinDignitas;
          const o0 = k.opinion;
          addOpinion(k, REX.kinOpinion, 'A place at a king\'s court');
          log(s, `${k.praenomen} of your house goes to the court of ${rulerMid(s, pidOf(c))}, who grew up in your house.`, 'good');
          return fx.join(`${k.praenomen} sets out with letters of introduction and a new cloak, and comes back a year later speaking of kings as other young men speak of horses`, `his dignitas ${sg(k.dignitas - d0)}`, k.opinion !== o0 ? `his opinion of you ${sg(k.opinion - o0)} (now ${num(k.opinion)})` : '');
        } },
      { label: 'Ask nothing, and keep the friendship clean.',
        hint: (s, c) => (regardHint(s, pidOf(c), REX.clean) ? `${cap(regardHint(s, pidOf(c), REX.clean))}: a king remembers the friend who asked for nothing` : 'A king remembers the friend who asked for nothing'),
        effect: (s, c) => { log(s, `${cap(rulerMid(s, pidOf(c)))}, who grew up in your house, keeps it as a friend who asks for nothing.`, 'good'); return fx.join('You write that you want nothing but his letters, and he writes back by return', moveRegard(s, pidOf(c), REX.clean)); } },
    ],
  },
  memoria_rex_cold: {
    id: 'memoria_rex_cold', image: '❄️', title: () => 'A Cold Letter from a King',
    valid: (s, c) => alive(s) && reigns(s, c),
    text: (s, c) => `${openingText(COLD_OPEN, s, c)} ${cap(people(pidOf(c)))}' regard for you stands at ${num(youNow(s, pidOf(c)))}.`,
    options: [
      { label: 'Send a gift to mend it.',
        hint: (s, c) => semi(`−${den(COLD.mend)}`, regardHint(s, pidOf(c), COLD.mendRegard)),
        blocked: (s) => (ward(s) ? WARD_GIFT : s.player.money < COLD.mend ? `You need ${den(COLD.mend)}.` : null),
        effect: (s, c) => { log(s, `Your house sends a gift to ${rulerMid(s, pidOf(c))}, who remembers it coldly.`, 'world'); return fx.join('The gift is received, and a letter of thanks comes, a little warmer than the first', fx.money(s, -COLD.mend), moveRegard(s, pidOf(c), COLD.mendRegard)); } },
      { label: 'Answer as a Roman: Rome does not court kings.',
        hint: (s, c) => semi(`Dignitas +${COLD.proudDignitas}`, regardHint(s, pidOf(c), COLD.proudRegard)),
        effect: (s, c) => { log(s, `${cap(rulerMid(s, pidOf(c)))} and your house part coldly.`, 'bad'); return fx.join('You tell the Senate what a king owes the house that kept him, and the fathers approve', fx.dignitas(s, COLD.proudDignitas), moveRegard(s, pidOf(c), COLD.proudRegard)); } },
      { label: 'Let it pass.',
        hint: (s, c) => `Nothing changes: their regard for you stays ${num(youNow(s, pidOf(c)))}`,
        effect: (_s, c) => `You say nothing. In ${POWER_DEFS[pidOf(c)]?.name ?? 'his kingdom'} they will take that as an answer too` },
    ],
  },
  memoria_hostage_gift: {
    id: 'memoria_hostage_gift', image: '🐎', title: (_s, c) => `A Gift from ${String(c.name || 'the Boy You Raised')}`,
    valid: hostageValid,
    text: (s, c) => `${openingText(GIFT_OPEN, s, c)} He asks one thing in return: that you speak for his people when their envoys next come before the Senate about the lands along the frontier.`,
    options: [
      { label: 'Take the gift, and speak for his people in the Senate.',
        hint: (s, c) => `+${den(HOSTAGE_WORD.gift)}; influence ${sg(HOSTAGE_WORD.speakInfluence)} (${Math.round(s.player.influence)} → ${Math.max(0, Math.round(s.player.influence + HOSTAGE_WORD.speakInfluence))})${hostageCourt(s, c) && fx.join(attitudeHint(s, pidOf(c), HOSTAGE_WORD.speakAttitude), regardHint(s, pidOf(c), HOSTAGE_WORD.speakRegard)) ? `; ${people(pidOf(c))}: ${fx.join(attitudeHint(s, pidOf(c), HOSTAGE_WORD.speakAttitude), regardHint(s, pidOf(c), HOSTAGE_WORD.speakRegard))}` : ''}`,
        effect: (s, c) => {
          const id = hostageCourt(s, c);
          log(s, `You speak in the Senate for the people of ${hostageOf(s, c)}, the boy your house raised.`, 'world');
          return fx.join('You speak for his people when their envoys come, and the fathers listen to the man who raised their king', fx.money(s, HOSTAGE_WORD.gift), fx.influence(s, HOSTAGE_WORD.speakInfluence), id ? moveAttitude(s, id, HOSTAGE_WORD.speakAttitude) : '', id ? moveRegard(s, id, HOSTAGE_WORD.speakRegard) : '');
        } },
      { label: 'Take the gift with thanks, and promise nothing.',
        hint: (s, c) => `+${den(HOSTAGE_WORD.gift)}${hostageCourt(s, c) && regardHint(s, pidOf(c), HOSTAGE_WORD.keepRegard) ? `; ${people(pidOf(c))}: ${regardHint(s, pidOf(c), HOSTAGE_WORD.keepRegard)}` : ''}`,
        effect: (s, c) => { const id = hostageCourt(s, c); return fx.join('You thank him warmly and promise nothing. His envoy bows and goes', fx.money(s, HOSTAGE_WORD.gift), id ? moveRegard(s, id, HOSTAGE_WORD.keepRegard) : ''); } },
      { label: 'Send the gift back: a father takes nothing from his son.',
        hint: (s, c) => `Dignitas +${HOSTAGE_WORD.returnDignitas}${hostageCourt(s, c) && regardHint(s, pidOf(c), HOSTAGE_WORD.returnRegard) ? `; ${people(pidOf(c))}: ${regardHint(s, pidOf(c), HOSTAGE_WORD.returnRegard)}` : ''}`,
        effect: (s, c) => { const id = hostageCourt(s, c); log(s, `${hostageOf(s, c)}, raised in your house, is sent his gift back with your blessing.`, 'good'); return fx.join('You send the gift back with your blessing. Men in the Forum say you raised a king and asked nothing for it', fx.dignitas(s, HOSTAGE_WORD.returnDignitas), id ? moveRegard(s, id, HOSTAGE_WORD.returnRegard) : ''); } },
    ],
  },
  memoria_hostage_word: {
    id: 'memoria_hostage_word', image: '🗡️', title: (_s, c) => `A Message from ${String(c.name || 'the Frontier')}`,
    valid: hostageValid,
    text: (s, c) => `${openingText(WORD_OPEN, s, c)} The boy who turned on Rome has not forgotten whose house raised him.`,
    options: [
      { label: 'Lay his message before the Senate.',
        hint: (s, c) => `Dignitas +${HOSTAGE_WORD.senateDignitas}${hostageCourt(s, c) && regardHint(s, pidOf(c), HOSTAGE_WORD.senateRegard) ? `; ${people(pidOf(c))}: ${regardHint(s, pidOf(c), HOSTAGE_WORD.senateRegard)}` : ''}`,
        effect: (s, c) => { const id = hostageCourt(s, c); log(s, `You lay before the Senate the message of ${hostageOf(s, c)}, who turned on Rome.`, 'world'); return fx.join('The fathers hear it read, and see that you hide nothing', fx.dignitas(s, HOSTAGE_WORD.senateDignitas), id ? moveRegard(s, id, HOSTAGE_WORD.senateRegard) : ''); } },
      { label: 'Answer him yourself, as the man who raised him.',
        hint: (s, c) => `Dignitas ${sg(HOSTAGE_WORD.answerDignitas)}, for men say you write to Rome's enemies${hostageCourt(s, c) && regardHint(s, pidOf(c), HOSTAGE_WORD.answerRegard) ? `; ${people(pidOf(c))}: ${regardHint(s, pidOf(c), HOSTAGE_WORD.answerRegard)}` : ''}`,
        effect: (s, c) => { const id = hostageCourt(s, c); log(s, `You write to ${hostageOf(s, c)}, who turned on Rome, as the man who raised him.`, 'bad'); return fx.join('You write to him as a father writes to a son gone wrong, and he answers', fx.dignitas(s, HOSTAGE_WORD.answerDignitas), id ? moveRegard(s, id, HOSTAGE_WORD.answerRegard) : ''); } },
      { label: 'Burn it unanswered.',
        hint: (s, c) => (hostageCourt(s, c) ? `Nothing changes: ${people(pidOf(c))}' regard for you stays ${num(youNow(s, pidOf(c)))}` : 'Nothing changes'),
        effect: () => 'The message goes into the brazier, and you tell no one it came' },
    ],
  },
  memoria_heir: {
    id: 'memoria_heir', image: '🕯️', title: () => 'A Letter of Mourning from Abroad',
    valid: heirValid,
    text: (s, c) => `${openingText(HEIR_OPEN, s, c)} Their regard for your house stands at ${num(youNow(s, pidOf(c)))}${Number(c.lost) > 0 ? `, ${num(Number(c.lost))} less than it was before the house passed to you` : ''}.${ward(s) ? ' Your guardian reads it to you, and will write whatever you choose; a ward\'s estate sends no gifts abroad.' : ''}`,
    options: [
      { label: 'Renew the bond with a gift the house can afford.',
        hint: (s, c) => `Costs ${den(tieGift(s))} (a tenth of your purse, and never more than 500).${regardHint(s, pidOf(c), heirGiftRegard(c)) ? ` ${cap(regardHint(s, pidOf(c), heirGiftRegard(c)))}${Number(c.lost) > HEIR_GIFT_MIN ? ': what the house lost there at the succession' : ''}` : ''}`,
        blocked: (s) => (ward(s) ? WARD_GIFT : s.player.money < tieGift(s) ? `You need ${den(tieGift(s))}.` : null),
        effect: (s, c) => { log(s, `The bond with ${friendAt(s, c)} is renewed for a new generation.`, 'good'); return fx.join(c.rex ? 'You send your answer with a gift, and the king writes back that your house is his house' : 'You send your answer with a gift, and the half of the token goes on being kept in two houses', fx.money(s, -tieGift(s)), moveRegard(s, pidOf(c), heirGiftRegard(c))); } },
      { label: 'Write back warmly.',
        hint: (s, c) => `Free.${regardHint(s, pidOf(c), HEIR_WARM) ? ` ${cap(regardHint(s, pidOf(c), HEIR_WARM))}` : ''}`,
        effect: (s, c) => fx.join(ward(s) ? 'Your guardian writes back in your name, warmly, and you add a line in your own hand' : `You write back at length, of ${deadDays(s, c)} and your own hopes, and seal it with the family ring`, moveRegard(s, pidOf(c), HEIR_WARM)) },
      { label: 'Let the friendship lapse.',
        hint: (s, c) => (rexOnly(s, c) ? `The king will not write again; their regard for you stays ${num(youNow(s, pidOf(c)))}` : `${writerOf(c)} is no longer your guest-friend; their regard for you stays ${num(youNow(s, pidOf(c)))}`),
        effect: (s, c) => {
          const f = foreignOf(s, pidOf(c));
          if (rexOnly(s, c)) {
            const x = rexRec(s, c);
            if (x) noteExterus(s, x, 'wrote to your house\'s new head, and had no answer');
            log(s, `${cap(rulerMid(s, pidOf(c)))}, who grew up in your house, writes on the death of ${deadPlain(s, c)} and has no answer.`, 'world');
            return 'The letter goes unanswered. The king will not write again';
          }
          if (f.friend === c.name) delete f.friend;
          log(s, `The friendship of ${friendAt(s, c)} lapses with the death of ${deadPlain(s, c)}.`, 'world');
          return `The letter goes unanswered. ${writerOf(c)} is no longer your guest-friend`;
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
