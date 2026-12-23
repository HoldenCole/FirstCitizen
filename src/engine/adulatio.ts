// The Senate's honours. Under the emperors much of the Senate's business was voting honours, and every senator had to
// decide how loudly to flatter. In AD 52 Claudius brought a decree against free women who lived with other men's
// slaves and named its author, his freedman Pallas; the consul-designate Barea Soranus moved that Pallas be voted the
// insignia of a praetor and fifteen million sesterces, Cornelius Scipio added the thanks of the State because a
// descendant of the kings of Arcadia let himself be counted among Caesar's servants, Claudius answered that Pallas was
// content with the honour and would stay in his former poverty, and a decree praising a freedman worth three hundred
// million sesterces for the frugality of the ancients was fixed up in public bronze (Tacitus, Annals 12.53). Half a
// century later Pliny read the inscription on Pallas' tomb by the road to Tibur, looked up the decree, which had been
// set beside the armoured statue of the deified Julius, and was furious (Pliny, Letters 7.29, 8.6). Narcissus had been
// voted a quaestor's insignia in AD 48 (Annals 11.38); "most princes, masters of the citizens, were the slaves of their
// freedmen" (Pliny, Panegyricus 88). In AD 48 Claudius, as censor, asked the Senate to admit the chiefs of Gallia
// Comata; in his council the old houses said Italy could still fill its own Senate, and the grandsons of the men who
// besieged the deified Julius at Alesia should not wear the broad stripe; Claudius answered that the Julii came from
// Alba and the Porcii from Tusculum, that "everything now held most ancient was once new", and the Aedui were
// admitted first; his speech survives on the bronze tablet of Lugdunum (Annals 11.23-25; ILS 212). Tiberius, leaving
// the Curia after a flood of flattering motions, used to say in Greek "O men fit to be slaves!" (Annals 3.65); he
// refused the title Father of his Country, and asked what the House would do when there were thirteen Caesars if it
// named a month after him (Annals 1.72, 2.87; Suetonius, Tiberius 26-27; Dio 57.18.2). After Agrippina's death in AD 59
// the leading men vied in voting thanksgivings at every shrine, games at the Quinquatrus, a golden Minerva in the Curia
// with Nero's image beside her, and her birthday a day of ill omen; Thrasea Paetus, who used to let flattery pass in
// silence or with a brief assent, walked out, "made danger for himself and gave the others no start of freedom"
// (Annals 14.12). After Piso's conspiracy in AD 65 the House voted gifts to the gods, an honour to the Sun, April named
// for Nero, and the consul-designate Anicius Cerialis moved a temple to the deified Nero, which Nero forbade lest it be
// read as an omen of his death (Annals 15.74). Honours for the dead of Caesar's house follow Germanicus' (Annals 2.83).
// The Senate as a treason court and Thrasea's walkout from a trial are in maiestas.ts; the informers in
// amicusCaesaris.ts; the Senate's elections in suffragium.ts. Registered into EVENTS on import.
import type { Family, GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick, randInt, weightedPick } from './rng';
import * as fx from './effects';
import { addOpinion, addRelation, gentes, log, player, shortName, signed, yearLabel } from './util';
import { reigningPrinceps } from './court';
import { temperOf, type Temper } from './maiestas';
import { factionName } from './factionNames';
import { provState } from './provstate';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;

/** Months between scenes of the Senate's honours, and the monthly chance once they have passed. */
export const GAP = 24;
export const CHANCE = 0.02;
/** In the months history dates a scene (the Gauls, Pallas, Agrippina, Piso) it comes far oftener, once a game. */
export const DATED_CHANCE = 0.15;

// 1. The freedman's honours
export const MOVE = { caesar: 10, dignitas: 5, influence: 4, court: 3, trad: -5 };
export const WITH_HOUSE = { caesar: 2, trad: -1 };
export const AGAINST = { trad: 4, won: 4, lost: -2 };
/** Caesar reads who spoke against his freedman: a harsh Caesar takes it worst. */
export const AGAINST_CAESAR: Record<Temper, number> = { harsh: -12, ambiguous: -8, mild: -4 };
/** How hard the House is to move against Caesar's freedman: fear keeps men in their seats. */
export const HOUSE_FEAR: Record<Temper, number> = { harsh: 13, ambiguous: 10, mild: 8 };
/** Speaking against the money: an oratory check against the House's fear of Caesar. */
export const againstOdds = (s: GameState) => fx.checkChance(s, 'oratory', HOUSE_FEAR[temperOf(reigningPrinceps(s))]);

// 2. The Gauls in the Senate
export const GAULS = { forCaesar: 8, againstCaesar: -6, regard: 10, clients: 4, houses: 5 };
export const GAUL_PROVINCE = 'gallia_transalpina';

// 3. The flood of flattery
export const OUTDO = { caesar: 8, dignitas: 3, trad: -2 };
/** Tiberius and the month named for him: "What will you do if there are thirteen Caesars?" */
export const REBUKE = { caesar: -5, dignitas: -3 };
export const MODEST = { caesar: 3, tiberius: 6 };
/** Silence while the House outbids itself: a harsh Caesar notices, and notices twice if you were silent before. */
export const SILENT = { trad: 2, harsh: -6, again: -4 };

// 4. Thanksgiving after a plot, or honours for a death in Caesar's house
export const SECOND = { caesar: 4 };
export const EXTRA = { caesar: 8, dignitas: 2, trad: -3 };
export const THRASEA = { dignitas: 2, trad: 3, harsh: -8 };

/** The man now playing moved a freedman's honours (other modules may read this). */
export const movedHonours = (s: GameState): boolean => s.sflags.adulatioMovedBy === s.playerId;
/** The man now playing sat silent (or walked out) while the Senate voted thanks or honours to Caesar's house. */
export const keptSilent = (s: GameState): boolean => s.sflags.adulatioSilentBy === s.playerId;

const isNero = (p: Person) => p.hist === 'nero_f' || (p.praenomen === 'Nero' && p.nomen === 'Claudius');
const isTiberius = (p?: Person) => p?.hist === 'tiberius_c';
/** He left Rome in 26, and from 27 lived on the island; he never came back into the city (Annals 4.57, 4.67, 6.1). */
const onCapri = (s: GameState) => s.year >= 27 && s.year <= 37;
const NAMES: Record<string, string> = {
  tiberius_c: 'Tiberius', caligula: 'Gaius', claudius_e: 'Claudius', nero_f: 'Nero', vespasian: 'Vespasian', titus: 'Titus', domitian: 'Domitian', nerva: 'Nerva',
  trajan_f: 'Trajan', hadrian: 'Hadrian', antoninus: 'Antoninus', marcus: 'Marcus', commodus: 'Commodus', pertinax: 'Pertinax', severus: 'Severus', severus_a: 'Alexander', gordian: 'Gordian', philip_e: 'Philip', elagabal: 'Antoninus',
};
const nameOf = (p?: Person): string => (!p ? 'Caesar' : NAMES[p.hist ?? ''] ?? (isNero(p) ? 'Nero' : 'Caesar'));
/** "Claudius'", "Nero's". */
const poss = (name: string) => (name.endsWith('s') ? `${name}'` : `${name}'s`);

/** Freedmen who ran the palace offices, by emperor, with the last year each held his place (Pallas has his own scene). */
const FREEDMEN_OF: Record<string, [name: string, post: string, until: number][]> = {
  caligula: [['Callistus', 'has Caesar\'s ear', 41], ['Helicon', 'keeps the door of Caesar\'s bedchamber', 41]],
  claudius_e: [['Polybius', 'reads to Caesar and keeps his books', 47], ['Callistus', 'answers Caesar\'s petitions', 51], ['Narcissus', 'writes Caesar\'s letters', 54]],
  nero: [['Doryphorus', 'answers Caesar\'s petitions', 62], ['Epaphroditus', 'answers Caesar\'s petitions', 68]],
  commodus: [['Cleander', 'keeps the door of Caesar\'s bedchamber', 190], ['Eclectus', 'keeps the door of Caesar\'s bedchamber', 192]],
};
/** An emperor of no history whose nature leaves the palace to his freedmen. */
const RULED = ['craven', 'lazy', 'epicurean', 'drunkard'];
const GENERIC_FREEDMEN: [string, string][] = [['Eutychus', 'keeps Caesar\'s accounts'], ['Hermeros', 'writes Caesar\'s letters'], ['Onesimus', 'answers Caesar\'s petitions'], ['Philetus', 'keeps the door of Caesar\'s bedchamber']];

/** The freedmen powerful enough under this Caesar to be voted honours (none under a Tiberius or a Trajan). */
export function freedmenOf(s: GameState, pr: Person): [string, string][] {
  const known = FREEDMEN_OF[isNero(pr) ? 'nero' : pr.hist ?? ''];
  if (known) return known.filter(([, , until]) => s.year <= until).map(([n, p]) => [n, p]);
  if (pr.hist) return []; // an emperor of history who kept his freedmen in their place
  return pr.traits.some((t) => RULED.includes(t)) ? GENERIC_FREEDMEN : [];
}

/** The old houses of the Senate, not yours and not Caesar's: the men who fought the Gauls' petition in his council. */
export function oldHouses(s: GameState, pr?: Person): Family[] {
  const sitting = new Set(Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator).map((p) => p.familyId));
  return Object.values(s.families)
    .filter((f) => !f.isPlayer && f.id !== s.playerFamilyId && f.id !== pr?.familyId && (f.patrician || f.prestige >= 60) && sitting.has(f.id))
    .sort((a, b) => b.prestige - a.prestige || (a.id < b.id ? -1 : 1))
    .slice(0, 3);
}
const housesText = (hs: Family[]) => hs.map((f) => `the ${gentes(f.nomen)}`).join(', ');

/** A death in Caesar's house this year or last: his wife, child, parent or kin (never a dead emperor, who has his apotheosis). */
function imperialDead(s: GameState, pr: Person): Person | undefined {
  return Object.values(s.people).find((p) => !p.alive && p.id !== pr.id && (p.deathYear ?? -9999) >= s.year - 1 && p.familyId !== s.playerFamilyId
    && !p.offices.some((o) => o.office === 'princeps')
    && (p.id === pr.spouseId || pr.childrenIds.includes(p.id) || p.id === pr.motherId || p.id === pr.fatherId || p.familyId === pr.familyId));
}
function kinWord(pr: Person, p: Person): string {
  const f = p.gender === 'f';
  if (p.id === pr.spouseId) return f ? 'wife' : 'husband';
  if (pr.childrenIds.includes(p.id)) return f ? 'daughter' : 'son';
  if (p.id === pr.motherId) return 'mother';
  if (p.id === pr.fatherId) return 'father';
  return f ? 'kinswoman' : 'kinsman';
}

const TOPICS = ['a victory on the frontier', 'his recovery from a fever', 'the dedication of a new temple', 'the safe arrival of the grain fleet from Alexandria'];
const PROPOSALS = [
  'a gilded statue of him in the Curia',
  'that his birthday be kept with games in the Circus',
  'an arch over the Sacred Way',
  'a golden shield inscribed with his virtues, like the shield of the deified Augustus',
  'that the Senate swear each January to uphold all his acts',
  'that he be called Father of his Country',
];
/** Proposals the House makes once to a Caesar: his birthday games, the oath to his acts, the title Father of his Country. */
const ONCE_PROPOSALS = [1, 4, 5];
/** The honours that outdo all the rest, in the order the House reaches for them: each is voted to a Caesar once.
 *  (Nero had April, May and June renamed; Domitian September and October; Commodus all twelve: Suetonius, Nero 55,
 *  Domitian 13; Dio 72.15.) */
const OUTDO_MOTIONS = [
  'move that the month of his birth bear his name',
  'move a temple to his Genius, with priests from the first houses of Rome',
  'move that his image ride among the images of the gods in the procession at the Circus games',
];
const OUTDO_DONE = [
  'the month of his birth will bear his name',
  'his Genius will have a temple, and priests from the first houses of Rome',
  'his image will ride among the gods\' at the Circus games',
];
/** Per Caesar: which of the outdoing honours you have moved, which once-only proposals the House has made, which freedmen it has honoured. */
const outdoKey = (pid: string) => `adulatioOutdo_${pid}`;
const proposedKey = (pid: string) => `adulatioProposed_${pid}`;
const honouredKey = (pid: string) => `adulatioHonoured_${pid}`;
const listOf = (s: GameState, k: string) => (s.sflags[k] ?? '').split(',').filter(Boolean);
const addTo = (s: GameState, k: string, v: string) => { const l = listOf(s, k); if (!l.includes(v)) s.sflags[k] = [...l, v].join(','); };
/** How many outdoing honours you have already moved for this Caesar (his month first). */
export const outdone = (s: GameState, pid: string): number => s.flags[outdoKey(pid)] ?? 0;
/** A freedman already voted honours under this Caesar is not voted them again. */
export const honoured = (s: GameState, pid: string, name: string): boolean => listOf(s, honouredKey(pid)).includes(name);
const PLOTTERS = ['two knights and a tribune of the Guard', 'a senator\'s son and his astrologer', 'a freedman of the palace and three soldiers', 'an ex-praetor and his wife\'s brother'];

/** `last`: the window's last month, when the scene comes for certain (Pallas's ends in December 53: Claudius dies in October 54). */
function datedScene(s: GameState, pr: Person): { eventId: string; flag: string; ctx: Ctx; last?: boolean } | undefined {
  const pid = pr.id;
  const dec = (y: number) => s.year === y && s.month === 11;
  if (pr.hist === 'claudius_e') {
    if (s.year >= 47 && s.year <= 48 && !s.flags.adulatioGauls) return { eventId: 'adulatio_gauls', flag: 'adulatioGauls', ctx: { pid }, last: dec(48) };
    if (s.year >= 51 && s.year <= 54 && !s.flags.adulatioPallas) return { eventId: 'adulatio_freedman', flag: 'adulatioPallas', ctx: { pid, name: 'Pallas', post: 'keeps Caesar\'s accounts', pallas: 1 }, last: dec(53) };
  }
  if (pr.hist === 'nero_f' && s.month >= 3) { // Agrippina died at the Quinquatrus in March 59; Piso's plot broke in April 65
    if (s.year === 59 && !s.flags.adulatioAgrippina) return { eventId: 'adulatio_thanks', flag: 'adulatioAgrippina', ctx: { pid, kind: 'agrippina' }, last: dec(59) };
    if (s.year === 65 && !s.flags.adulatioPiso) return { eventId: 'adulatio_thanks', flag: 'adulatioPiso', ctx: { pid, kind: 'piso' }, last: dec(65) };
  }
  return undefined;
}

const queue = (s: GameState, eventId: string, ctx: Ctx) => { s.flags.adulatioAt = s.stats.monthsPlayed; s.pending.push({ eventId, ctx }); };

export function adulatioMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled) return;
  const pr = reigningPrinceps(s);
  // a senator in Rome under another man's rule, from Tiberius to the soldier-emperors; the consul presides and puts the question
  if (!pr || !pc.senator || !s.player.inRome || s.year < 14 || s.year > 235 || pc.currentOffice === 'consul') return;
  // a scene history dates keeps its date: it does not wait for a quiet month or for the gap since the last vote, only for
  // another of these scenes still waiting, and in the last month of its window it comes for certain
  const dated = datedScene(s, pr);
  if (dated) {
    if (s.pending.some((p) => p.eventId.startsWith('adulatio_'))) return;
    if (!dated.last && !chance(s, DATED_CHANCE)) return;
    s.flags[dated.flag] = 1;
    queue(s, dated.eventId, dated.ctx);
    return;
  }
  if (s.pending.length) return;
  if (s.flags.adulatioAt !== undefined && s.stats.monthsPlayed - s.flags.adulatioAt < GAP) return;
  if (!chance(s, CHANCE)) return;
  const men = freedmenOf(s, pr).filter(([n]) => !honoured(s, pr.id, n));
  const dead = imperialDead(s, pr);
  const kind = weightedPick(s, ['flood', 'thanks', 'freedman'], (k) => (k === 'flood' ? 2 : k === 'thanks' ? (dead ? 3 : 1) : men.length ? 1.5 : 0));
  if (kind === 'freedman') {
    const [name, post] = men[randInt(s, 0, men.length - 1)];
    queue(s, 'adulatio_freedman', { pid: pr.id, name, post });
  } else if (kind === 'thanks') {
    queue(s, 'adulatio_thanks', dead ? { pid: pr.id, kind: 'death', dead: dead.id, rel: kinWord(pr, dead) } : { pid: pr.id, kind: 'plot', who: pick(s, PLOTTERS) });
  } else {
    // a title or an oath voted once is not proposed again to the same Caesar
    const used = listOf(s, proposedKey(pr.id));
    const open = PROPOSALS.map((_, i) => i).filter((i) => !(ONCE_PROPOSALS.includes(i) && used.includes(String(i))));
    const ai = randInt(s, 0, open.length - 1), a = open[ai];
    const b = open[(ai + randInt(s, 1, open.length - 1)) % open.length];
    for (const i of [a, b]) if (ONCE_PROPOSALS.includes(i)) addTo(s, proposedKey(pr.id), String(i));
    queue(s, 'adulatio_flood', { pid: pr.id, t: randInt(s, 0, TOPICS.length - 1), a, b });
  }
}

// ————— shared helpers —————
const caesar = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid)] ?? reigningPrinceps(s);
const temper = (s: GameState, c: Ctx): Temper => temperOf(caesar(s, c));
const stillCaesar = (s: GameState, c: Ctx) => reigningPrinceps(s)?.id === String(c.pid);
const sitting = (s: GameState, c: Ctx) => stillCaesar(s, c) && player(s).senator && s.player.inRome && !player(s).exiled;
const trad = (s: GameState) => factionName(s, 'optimates');
const court = (s: GameState) => factionName(s, 'populares');
/** Caesar's opinion of you moves; the text states the change. */
function caesarOp(s: GameState, c: Ctx, d: number, why: string): string {
  const pr = caesar(s, c);
  if (!pr || !d) return '';
  addOpinion(pr, d, why);
  return `Caesar's opinion ${signed(d)}`;
}
const chronicle = (s: GameState, text: string) => s.player.houseHistory.push(`${yearLabel(s.year)}: ${text}`);

// ————— 1. the freedman's honours —————
const N = (c: Ctx) => String(c.name);
const isPallas = (c: Ctx) => Number(c.pallas) === 1;
const againstCaesar = (s: GameState, c: Ctx) => AGAINST_CAESAR[temper(s, c)];
/** The decree is news, whatever you said. */
const decreeLog = (s: GameState, c: Ctx, struck: boolean) => (addTo(s, honouredKey(String(c.pid)), N(c)), log(s, isPallas(c)
  ? `The Senate votes Claudius' freedman Pallas the insignia of a praetor${struck ? '; the fifteen million sesterces are struck from the decree' : ' and fifteen million sesterces; he takes the honour and declines the money'}.`
  : `The Senate votes Caesar's freedman ${N(c)} the insignia of a quaestor${struck ? ', without the money' : ' and a gift from the treasury'}.`, 'politics'));

// ————— 3. the flood —————
export const modestCaesar = (s: GameState, c: Ctx) => (isTiberius(caesar(s, c)) ? MODEST.tiberius : MODEST.caesar);
/** What silence costs with Caesar: nothing unless he is harsh; more if he has seen you silent before. */
export function floodSilence(s: GameState, c: Ctx): number {
  const pr = caesar(s, c);
  if (temperOf(pr) !== 'harsh') return 0;
  return SILENT.harsh + (keptSilent(s) && s.sflags.adulatioSilentUnder === pr?.id ? SILENT.again : 0);
}
function remembered(s: GameState, c: Ctx): string {
  const out: string[] = [];
  if (movedHonours(s) && s.sflags.adulatioMovedUnder === String(c.pid)) out.push(`Heads turn toward you: you moved the honours of ${s.sflags.adulatioMovedFor}, and the House expects you to lead.`);
  if (keptSilent(s) && s.sflags.adulatioSilentUnder === String(c.pid)) out.push(`${nameOf(caesar(s, c))} has not forgotten that you ${s.sflags.adulatioSilentOn}.`);
  return out.join(' ');
}

// ————— 4. thanksgiving —————
const thraseaCaesar = (s: GameState, c: Ctx) => (temper(s, c) === 'harsh' ? THRASEA.harsh : 0);
const K = (c: Ctx) => String(c.kind);
const deadOf = (s: GameState, c: Ctx): Person | undefined => (c.dead ? s.people[String(c.dead)] : undefined);
const deadName = (s: GameState, c: Ctx) => { const d = deadOf(s, c); return d ? shortName(d) : 'the dead'; };
const herHis = (s: GameState, c: Ctx) => (deadOf(s, c)?.gender === 'f' ? 'her' : 'his');
/** What the House voted, in a few words (for the chronicle, and for the flood's memory of your silence). */
function voted(s: GameState, c: Ctx): string {
  switch (K(c)) {
    case 'agrippina': return 'thanks for the death of Agrippina';
    case 'piso': return 'thanks to the gods for the discovery of Piso\'s conspiracy';
    case 'death': return `honours for ${deadName(s, c)}`;
    default: return 'thanksgivings for Caesar\'s safety';
  }
}

const EV: Record<string, EventDef> = {
  adulatio_freedman: {
    id: 'adulatio_freedman', image: '🏛', title: (_s, c) => (isPallas(c) ? 'The Honours of Pallas' : `Honours for ${N(c)}`),
    valid: sitting,
    text: (s, c) => {
      if (isPallas(c)) {
        return 'Caesar has brought the Senate a decree against free women who live with other men\'s slaves: one who does it without the master\'s knowledge is to become a slave herself. Then he tells the House whose idea it was: Pallas, the freedman who keeps his accounts.\n\n'
          + 'The consul-designate, Barea Soranus, moves that Pallas be voted the insignia of a praetor and fifteen million sesterces from the treasury. Cornelius Scipio adds that the State should thank him publicly, because a man descended from the kings of Arcadia has set his ancient nobility below the public good and lets himself be counted among Caesar\'s servants. '
          + 'Pallas made Agrippina\'s marriage to Caesar and her son\'s adoption. Nobody laughs. The consul turns to you.';
      }
      return `${N(c)}, the freedman who ${String(c.post)}, has let it be known through friends that a mark of the Senate's regard would not be unwelcome. A consular rises to move that he be voted the insignia of a quaestor and a gift from the treasury, for his loyalty to his patron.\n\nNobody laughs. Half the House owes ${N(c)} a favour, and the other half is afraid of him. ${nameOf(caesar(s, c))} has said nothing, which everyone takes to mean yes. The consul looks along the benches for a seconder.`;
    },
    options: [
      { label: 'Move the honours yourself.', labelFn: (_s, c) => (isPallas(c) ? 'Move it with Barea Soranus: the insignia, the money, and your name on the decree.' : `Move the honours for ${N(c)} yourself.`),
        hint: (s) => `Caesar's opinion ${signed(MOVE.caesar)}, dignitas ${signed(MOVE.dignitas)}, influence ${signed(MOVE.influence)} (the freedman remembers his friends); standing with the ${court(s)} ${signed(MOVE.court)}, with the ${trad(s)} ${signed(MOVE.trad)}. Your name goes on the decree as its mover, and your house chronicle will keep it`,
        effect: (s, c) => {
          const pc = player(s), pr = caesar(s, c);
          s.sflags.adulatioMovedBy = s.playerId;
          s.sflags.adulatioMovedFor = N(c);
          if (pr) s.sflags.adulatioMovedUnder = pr.id;
          s.flags.adulatioMovedYear = s.year;
          let intro: string;
          if (isPallas(c)) {
            chronicle(s, `on the motion of Barea Soranus and ${shortName(pc)}, the Senate voted Pallas, Claudius' freedman, the insignia of a praetor and fifteen million sesterces; the decree was cut in bronze.`);
            intro = 'You rise after Barea and make the motion yours as well: the insignia, the fifteen million, the thanks of the State. Claudius tells the House that Pallas will take the honour and leave the money, content with his former poverty; and a decree praising a freedman worth three hundred million sesterces for the frugality of the ancients is fixed up in bronze beside the armoured statue of the deified Julius, with your name on it.';
          } else {
            chronicle(s, `${shortName(pc)} moved in the Senate that ${N(c)}, Caesar's freedman, be voted the insignia of a quaestor.`);
            intro = `On your motion the House votes ${N(c)} the insignia of a quaestor and a gift from the treasury. He sends you a note of thanks in a beautiful hand, and the next petition you send up to the Palatine is answered within the week.`;
          }
          decreeLog(s, c, false);
          return fx.join(intro, caesarOp(s, c, MOVE.caesar, `You moved the honours of his freedman ${N(c)}`), fx.dignitas(s, MOVE.dignitas), fx.influence(s, MOVE.influence), fx.standing(s, 'populares', MOVE.court), fx.standing(s, 'optimates', MOVE.trad));
        } },
      { label: 'Vote with the House.',
        hint: (s) => `Caesar's opinion ${signed(WITH_HOUSE.caesar)}; standing with the ${trad(s)} ${signed(WITH_HOUSE.trad)}`,
        effect: (s, c) => (decreeLog(s, c, false), fx.join(isPallas(c) ? 'The House votes it without a division. Claudius says Pallas is content with the honour and declines the money, and the decree goes up in bronze.' : `The House votes ${N(c)} the insignia of a quaestor without a division.`,
          caesarOp(s, c, WITH_HOUSE.caesar, 'You voted the honours of his freedman'), fx.standing(s, 'optimates', WITH_HOUSE.trad))) },
      { label: 'Speak against it.', labelFn: (_s, c) => (isPallas(c) ? 'Speak against the money: a freedman worth three hundred million sesterces needs no gift from the treasury.' : `Speak against the money: ${N(c)} is rich enough already.`),
        hint: (s, c) => `Oratory check ${pct(againstOdds(s))} against the House's fear of Caesar: the money is struck from the decree (dignitas ${signed(AGAINST.won)}); otherwise it passes as moved (dignitas ${signed(AGAINST.lost)}). Either way Caesar's opinion ${signed(againstCaesar(s, c))}, standing with the ${trad(s)} ${signed(AGAINST.trad)}`,
        effect: (s, c) => {
          const won = fx.roll(s, againstOdds(s));
          decreeLog(s, c, won);
          const story = won
            ? (isPallas(c) ? 'You speak of the laws of the ancestors and the treasury\'s debts, and enough men cross the floor that the consul strikes the money from the decree. The insignia stand. Within the hour Claudius lets it be known that Pallas never wanted the money: he is content with his former poverty.' : `Enough men cross the floor that the money is struck out. ${N(c)} gets his insignia and nothing else, and he knows whose speech it was.`)
            : (isPallas(c) ? 'One or two men nod. The rest vote the decree as moved, and the clerks note who spoke against it.' : `The House hears you in silence and votes ${N(c)} everything. The clerks note who spoke against it.`);
          return fx.join(story, fx.dignitas(s, won ? AGAINST.won : AGAINST.lost), caesarOp(s, c, againstCaesar(s, c), `You spoke against the honours of his freedman ${N(c)}`), fx.standing(s, 'optimates', AGAINST.trad));
        } },
    ],
  },
  adulatio_gauls: {
    id: 'adulatio_gauls', image: '🗺', title: () => 'The Gauls in the Senate',
    valid: sitting,
    text: () => 'Caesar is censor, and the chiefs of Gallia Comata, long-haired Gaul, whose fathers have held treaties and the citizenship for a generation, ask for the right to hold office in Rome and to sit in this House. In Caesar\'s council the old houses fought it: Italy is not so sick that she cannot fill her own Senate, and the grandsons of the men who besieged the deified Julius at Alesia should not wear the broad stripe.\n\n'
      + 'Now Claudius rises and reads a long speech. His own ancestor Clausus was a Sabine, made a patrician in a day; the Julii came from Alba, the Coruncanii from Camerium, the Porcii from Tusculum; Sparta and Athens fell because they kept the conquered as foreigners. "Everything, Fathers, that is now held most ancient was once new." The consul asks for opinions.',
    options: [
      { label: 'Speak for the Gauls.',
        hint: (s, c) => { const hs = oldHouses(s, caesar(s, c)); return `Caesar's opinion ${signed(GAULS.forCaesar)}; the regard of Gaul for your house ${signed(GAULS.regard)}, clients ${signed(GAULS.clients)} (Gallic chiefs at your door in the mornings)${hs.length ? `; ${housesText(hs)} ${signed(-GAULS.houses)} each` : ''}`; },
        effect: (s, c) => {
          const hs = oldHouses(s, caesar(s, c));
          for (const f of hs) addRelation(s, f.id, -GAULS.houses);
          const ps = provState(s, GAUL_PROVINCE);
          ps.rep = clamp(ps.rep + GAULS.regard, -100, 100);
          log(s, 'The Senate admits the chiefs of Gallia Comata to its ranks; the Aedui are the first.', 'politics');
          return fx.join('You rise after Caesar and remind the House where its own oldest houses came from. The decree passes; the Aedui are the first, the only Gauls ever called brothers of the Roman people. Lugdunum will cut Caesar\'s speech in bronze',
            caesarOp(s, c, GAULS.forCaesar, 'You spoke for his Gauls in the Senate'), `the regard of Gaul for your house ${signed(GAULS.regard)}`, fx.clients(s, GAULS.clients), hs.length ? `${housesText(hs)} ${signed(-GAULS.houses)} each` : '');
        } },
      { label: 'Speak for Italy: let her fill her own Senate.',
        hint: (s, c) => { const hs = oldHouses(s, caesar(s, c)); return `Caesar's opinion ${signed(GAULS.againstCaesar)}${hs.length ? `; ${housesText(hs)} ${signed(GAULS.houses)} each` : ''}; the regard of Gaul for your house ${signed(-GAULS.regard)}`; },
        effect: (s, c) => {
          const hs = oldHouses(s, caesar(s, c));
          for (const f of hs) addRelation(s, f.id, GAULS.houses);
          const ps = provState(s, GAUL_PROVINCE);
          ps.rep = clamp(ps.rep - GAULS.regard, -100, 100);
          log(s, 'The Senate admits the chiefs of Gallia Comata to its ranks; the Aedui are the first.', 'politics');
          return fx.join('You speak for the old Senate: let the Gauls be citizens, but not cheapen the broad stripe and the honours of the magistrates. The old benches murmur. The decree passes anyway, and the Aedui are the first',
            caesarOp(s, c, GAULS.againstCaesar, 'You spoke against his Gauls in the Senate'), hs.length ? `${housesText(hs)} ${signed(GAULS.houses)} each` : '', `the regard of Gaul for your house ${signed(-GAULS.regard)}`);
        } },
      { label: 'Keep your seat, and vote as Caesar wishes.', hint: () => 'Nothing changes for you: the decree passes either way',
        effect: (s) => { log(s, 'The Senate admits the chiefs of Gallia Comata to its ranks; the Aedui are the first.', 'politics'); return 'The decree passes without a word from you. The Aedui are the first, the only Gauls ever called brothers of the Roman people.'; } },
    ],
  },
  adulatio_flood: {
    id: 'adulatio_flood', image: '🏅', title: () => 'Honours for Caesar',
    valid: sitting,
    text: (s, c) => {
      const pr = caesar(s, c), nm = nameOf(pr);
      const tib = isTiberius(pr) && onCapri(s) ? '\n\nHe has been on Capri for a long time now. Everything that is said here is written down, and goes to him by the next boat. He has refused the title Father of his Country, and he does not like to be called lord.' : isTiberius(pr) ? `\n\n${nm} sits between the consuls with a face like a shut door. He has refused the title Father of his Country, and he does not like to be called lord.` : '';
      const mem = remembered(s, c);
      return `The consul reads a letter from ${nm} about ${TOPICS[Number(c.t)] ?? TOPICS[0]}, and the House is on its feet before he has finished. One consular proposes ${PROPOSALS[Number(c.a)] ?? PROPOSALS[0]}; the next, not to be outdone, ${PROPOSALS[Number(c.b)] ?? PROPOSALS[1]}; a third is already rising. The clerks write as fast as they can. The consul turns to you.${tib}${mem ? `\n\n${mem}` : ''}`;
    },
    options: [
      { label: 'Outdo them all: move that the month of his birth bear his name.',
        // his month is named once: the next flood reaches for a temple, then for the gods' procession, then for nothing
        labelFn: (s, c) => `Outdo them all: ${OUTDO_MOTIONS[isTiberius(caesar(s, c)) ? 0 : Math.min(outdone(s, String(c.pid)), OUTDO_MOTIONS.length - 1)]}.`,
        hidden: (s, c) => outdone(s, String(c.pid)) >= OUTDO_MOTIONS.length,
        blocked: (s, c) => (outdone(s, String(c.pid)) >= OUTDO_MOTIONS.length ? 'The House has already voted him every honour there is to outdo.' : null),
        hint: (s, c) => (isTiberius(caesar(s, c))
          ? `Tiberius will have none of it: Caesar's opinion ${signed(REBUKE.caesar)}, dignitas ${signed(REBUKE.dignitas)}; standing with the ${trad(s)} ${signed(OUTDO.trad)}`
          : `Caesar's opinion ${signed(OUTDO.caesar)}, dignitas ${signed(OUTDO.dignitas)}; standing with the ${trad(s)} ${signed(OUTDO.trad)}`),
        effect: (s, c) => {
          const pr = caesar(s, c);
          if (isTiberius(pr)) {
            return fx.join(onCapri(s) ? 'It goes to Capri with the rest. A letter comes back in ten days. It asks the House what it will do when there are thirteen Caesars, and says that he used to have a phrase, in Greek, for when he came out of the Curia: "O men fit to be slaves!" It does not say who had made him think of it.' : 'Tiberius hears you out with his face like a shut door, then asks the House what it will do when there are thirteen Caesars. The motion dies. On his way out of the Curia he says in Greek, loud enough for the door-keepers to hear: "O men fit to be slaves!" Everyone knows whom he means.',
              caesarOp(s, c, REBUKE.caesar, 'You flattered him in the Senate'), fx.dignitas(s, REBUKE.dignitas), fx.standing(s, 'optimates', OUTDO.trad));
          }
          const k = Math.min(outdone(s, String(c.pid)), OUTDO_MOTIONS.length - 1);
          s.flags[outdoKey(String(c.pid))] = k + 1;
          return fx.join(`You move it with a straight face, and the House, not to be outdone, votes it with a roar: ${OUTDO_DONE[k]}. ${nameOf(pr)} writes to thank the Senate, and names you.`,
            caesarOp(s, c, OUTDO.caesar, k === 0 ? 'You moved that a month bear his name' : 'You moved great honours for him in the Senate'), fx.dignitas(s, OUTDO.dignitas), fx.standing(s, 'optimates', OUTDO.trad));
        } },
      { label: 'Propose something moderate: the thanks of the House and a gilded shield.',
        hint: (s, c) => `Caesar's opinion ${signed(modestCaesar(s, c))}${isTiberius(caesar(s, c)) ? ' (he likes restraint)' : ''}`,
        effect: (s, c) => fx.join(isTiberius(caesar(s, c)) && onCapri(s) ? 'His answer from Capri takes one line. It thanks you for being short.' : isTiberius(caesar(s, c)) ? 'Tiberius gives you a short nod, the nearest thing to praise the House has had from him all year.' : 'The House votes your shield along with everything else, and Caesar thanks the Senate.',
          caesarOp(s, c, modestCaesar(s, c), 'You spoke with restraint in the Senate')) },
      { label: 'Stay silent.',
        hint: (s, c) => { const d = floodSilence(s, c); return `Standing with the ${trad(s)} ${signed(SILENT.trad)}${d ? `; Caesar's opinion ${signed(d)}: a suspicious Caesar reads the list of the men who did not speak${d < SILENT.harsh ? ', and you have kept silent before' : ''}` : ''}`; },
        effect: (s, c) => {
          const d = floodSilence(s, c);
          return fx.join(d ? 'You sit with your hands in your lap while the House outbids itself. Someone near the consul is writing down the names of the men who did not speak.' : 'You let the flood go past you. Nobody seems to mind except the men who want to be noticed.',
            fx.standing(s, 'optimates', SILENT.trad), caesarOp(s, c, d, 'You sat silent while the Senate honoured him'));
        } },
    ],
  },
  adulatio_thanks: {
    id: 'adulatio_thanks', image: '🕯', title: (_s, c) => (K(c) === 'death' ? 'Honours for the Dead' : 'Thanksgiving for Caesar\'s Safety'),
    valid: sitting,
    text: (s, c) => {
      const nm = nameOf(caesar(s, c));
      switch (K(c)) {
        case 'agrippina':
          return 'A letter from Caesar at Naples is read to the Senate. His mother Agrippina, it says, sent her freedman with a sword to kill him, and when the plot was found out she paid for it with her life; it adds her crimes in Claudius\' reign. Everyone knows Seneca wrote it.\n\n'
            + 'The leading men vie with each other: thanksgivings at every shrine; the Quinquatrus, on which the plot was found, to be kept with games every year; a golden Minerva in the Curia, with Caesar\'s image beside her; Agrippina\'s birthday to be numbered among the days of ill omen. Thrasea Paetus, who lets most flattery pass in silence or with a word, is gathering his toga.';
        case 'piso':
          return 'Gaius Piso\'s conspiracy is broken. Piso has opened his veins, and the poet Lucan after him; the freedman who betrayed his master is rich, and the dagger that was to strike Caesar is to be dedicated on the Capitol to Jupiter the Avenger.\n\n'
            + 'The Senate is voting gifts and thanks to the gods, an honour to the Sun, who has an old temple by the Circus where the deed was to be done, for bringing the plot to light, and the month of April to bear Caesar\'s name. The consul-designate, Anicius Cerialis, is on his feet to move a temple to the deified Nero, at public cost, as soon as may be.';
        case 'death':
          return `${deadName(s, c)}, ${poss(nm)} ${String(c.rel)}, is dead, and the Senate meets in mourning. The consul-designate moves the honours the House votes the dead of Caesar's house${s.year > 19 ? ', as it voted them for Germanicus' : ''}: statues in the Forum and on the Palatine, the games put off, days of public grief.\n\nOthers are already rising to add more. ${nm} is watching who rises.`;
        default:
          return `A letter from ${nm} is read in the Senate: a plot against his life has been found out in time. ${String(c.who ?? PLOTTERS[0]).replace(/^./, (x) => x.toUpperCase())} are dead, and the informer who betrayed them has been paid. The consul-designate moves thanksgivings at every shrine for Caesar's safety. Others are already rising with more.`;
      }
    },
    options: [
      { label: 'Second the motion.', labelFn: (_s, c) => ({ agrippina: 'Second the thanksgivings at every shrine.', piso: 'Second the thanks to the gods.', death: 'Second the honours for the dead.' } as Record<string, string>)[K(c)] ?? 'Second the thanksgivings for Caesar\'s safety.',
        hint: () => `Caesar's opinion ${signed(SECOND.caesar)}`,
        effect: (s, c) => fx.join(K(c) === 'death' ? 'The honours are voted without a division, and you are among the first on your feet.' : 'The thanksgivings are voted without a division, and you are among the first on your feet.',
          caesarOp(s, c, SECOND.caesar, 'You seconded the Senate\'s thanks')) },
      { label: 'Move more.', labelFn: (s, c) => ({
          agrippina: 'Outbid them: the golden Minerva in the Curia, with Caesar beside her.',
          piso: 'Rise with Anicius Cerialis: a temple to the deified Nero.',
          death: `Move more: an arch of marble, and ${herHis(s, c)} name in the hymn of the Salii.`,
        } as Record<string, string>)[K(c)] ?? 'Move more: a temple to Caesar\'s Safety where the plot was found.',
        hint: (s) => `Caesar's opinion ${signed(EXTRA.caesar)}, dignitas ${signed(EXTRA.dignitas)}; standing with the ${trad(s)} ${signed(EXTRA.trad)}`,
        effect: (s, c) => {
          const story = ({
            agrippina: 'On your motion and theirs the House votes everything: thanksgivings at every shrine, games at the Quinquatrus, a golden Minerva in the Curia with Caesar\'s image beside her, and Agrippina\'s birthday among the days of ill omen.',
            piso: 'Nero forbids the temple: a god\'s honours are paid to a Princeps only when he has ceased to live among men, and some would read it as an omen of his death. He is pleased all the same.',
            death: `The House votes it all: the arch, the hymn, and a gilded image of ${deadName(s, c)} to lead the procession at the games.`,
          } as Record<string, string>)[K(c)] ?? 'The House votes a temple to Caesar\'s Safety, and the day the plot was found is to be kept as a festival for ever.';
          return fx.join(story, caesarOp(s, c, EXTRA.caesar, 'You moved great honours in the Senate'), fx.dignitas(s, EXTRA.dignitas), fx.standing(s, 'optimates', EXTRA.trad));
        } },
      { label: 'Keep silent.', labelFn: (s, c) => (K(c) === 'agrippina' ? 'Walk out of the Curia behind Thrasea Paetus.' : s.year > 59 ? 'Keep silent, as Thrasea Paetus did.' : 'Keep silent.'),
        hint: (s, c) => { const d = thraseaCaesar(s, c); return `Dignitas ${signed(THRASEA.dignitas)}; standing with the ${trad(s)} ${signed(THRASEA.trad)}${d ? `; Caesar's opinion ${signed(d)}: a harsh Caesar reads the list of the men who did not speak, and if you sit silent again while the House honours him, his opinion falls ${-SILENT.again} more` : ''}. It is remembered: your house chronicle will keep it`; },
        effect: (s, c) => {
          const pc = player(s), pr = caesar(s, c);
          const what = voted(s, c), walk = K(c) === 'agrippina';
          s.sflags.adulatioSilentBy = s.playerId;
          s.sflags.adulatioSilentOn = walk ? `walked out of the Curia rather than vote ${what}` : `kept silent while the House voted ${what}`;
          if (pr) s.sflags.adulatioSilentUnder = pr.id;
          s.flags.adulatioSilentYear = s.year;
          chronicle(s, walk ? `${shortName(pc)} walked out of the Senate with Thrasea Paetus rather than vote thanks for the death of Agrippina.` : `${shortName(pc)} kept silent while the Senate voted ${what}.`);
          return fx.join(walk ? 'Thrasea gathers his toga and walks the length of the Curia to the bronze doors, and you walk behind him. Nobody else moves. You have made danger for yourselves, and given the rest no start of freedom.' : 'You keep your seat and your silence while the House votes. It is noticed.',
            fx.dignitas(s, THRASEA.dignitas), fx.standing(s, 'optimates', THRASEA.trad), caesarOp(s, c, thraseaCaesar(s, c), 'You kept silent while the Senate thanked the gods for him'));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
