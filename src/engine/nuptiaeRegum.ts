// Royal weddings (Round 474): the courts beyond the frontier marry among themselves (the 'kin' bonds of
// data/alliances.ts), and a Roman house with a tie at one of the two courts hears of it before the Senate does.
//   - A wedding at a court you know (regum_nuptiae): in a royal marriage's first year, your guest-friend at one of the
//     two courts, a man of either court your house knows (his own regard for you 20 or better), or the court itself (its
//     regard for you 40 or better) writes with the news. Send a gift, go to the wedding yourself (months away from Rome,
//     on the map of your life) or send good wishes; the writer remembers your answer in a letter a year later.
//   - Rome's suspicion (regum_suspicio): a senator in Rome under the Republic, in the first year of a royal marriage that
//     joins a court Rome is wary of, hostile to or at war with: move that envoys go to ask what it means, speak for the
//     kings, or keep silent. The marriage holds whatever the House says: only your standing and the courts' regard move.
//   - The bride's road (regum_pompa): a governor or legate whose province lies on a royal bride's road (BondDef.road)
//     meets her train: an escort and quarters, the customs on her dowry, or let it pass. Glaphyra through Syria to
//     Jerusalem, 17 BC; and Archelaus on his way through Syria to marry Queen Berenice of Egypt, 56 BC.
// Jonathan the high priest went down to the wedding at Ptolemais with silver and gold for the two kings and their
// friends, and was honoured at the feast (1 Maccabees 10.58–65); the head of Crassus was brought in at the wedding feast
// at Artaxata (Plutarch, Crassus 33). King Eumenes laid Perseus' marriages before the Senate among his crimes, 172 BC
// (Livy 42.11–13), and the Senate sent envoys to Perseus to ask for satisfaction (Livy 42.25). Archelaus, who called
// himself a son of Mithridates, was with Gabinius in Syria when the Alexandrians offered him their queen, and Gabinius
// held him and let him go (Strabo 12.3.34, 17.1.11; Dio 39.57–58); Antony, his guest-friend, buried him royally
// (Plutarch, Antony 3). Herod saw Archelaus of Cappadocia home from Jerusalem as far as Antioch (Josephus, Antiquities
// 16.270). Goods crossing a province's bounds paid its customs (the customs law of Asia, the Monumentum Ephesenum).
// State, all in flags and sflags under 'nup:' (no new GameState fields): flags nup:on:<bond> (the month a marriage came
// into force here), nup:d / nup:s / nup:r:<id> (a scene queued once), nup:e:<bond> (the month the writer's later letter
// is due), nup:from and nup:m (a journey to a wedding); sflags nup:w:<bond> (the answer the writer will remember),
// nup:p / nup:q / nup:t:<id> (the house's part at the wedding, in the Senate, on the road), nup:at and nup:who (the
// wedding the head of the house is away at). Wire nuptiaeRegumMonthly into turn.ts after foreignWarsMonthly, which
// brings the bonds into force.
import type { Exterus, GameState } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import * as fx from './effects';
import { clamp } from './rng';
import { log, player, sgn, yearLabel } from './util';
import { atWarWithRome, foreignOf, foreignView, powersNow, rulerNow } from './foreignState';
import { POWER_DEFS, atSeat, footingIn, rulerIn, seatIn } from '../data/powers';
import { BONDS, type BondDef } from '../data/alliances';
import { knownToRome } from '../data/firstContact';
import { provinceNameIn } from '../data/world';
import { bondInForce } from './foreignBonds';
import { exterus, exteriOf, isHouseFriend, isWoman, knowExterus, moveRegard, noteExterus, plainName, regardOf } from './exteri';
import { hostTown } from './hospites';
import { noteJourney } from './iterVitae';
import { postedAway, serving } from './exsiliumState';
import { kmFromRome } from './amiciExteri';
import { seaSeason } from './iter';
import { crossingHint } from './praedones';
import { factionName, imperialNames } from './factionNames';

type Ctx = Record<string, string | number>;

/** What each answer does. */
export const NUP = {
  /** a wedding gift: the wedding court's regard for you, the other court's, the writer's own */
  giftHost: 6, giftOther: 3, giftOwn: 5,
  /** going to the wedding yourself */
  wentHost: 12, wentOther: 8, wentOwn: 10,
  /** good wishes */
  wishHost: 2,
  /** the writer's later letter: months after the answer, and what it does to his court's regard */
  echoGap: 12, echoWent: 3, echoGift: 2,
  /** the motion for envoys: its difficulty (oratory), and what it does */
  moveDiff: 12, moveDig: 2, moveOpt: 2, moveRegard: -5, moveFailDig: -1,
  /** speaking for the kings */
  speakRegard: 8, speakOpt: -3,
  /** the bride's road: an escort's cost and what it wins; the customs on a dowry; what a groom pays to go on */
  escort: 1500, escortRegard: 10, toll: 2000, ransom: 3000, tollRegard: -10,
  /** the ties that bring a wedding letter: a man's own regard for your house, or his court's */
  minOwn: 20, minYou: 40,
} as const;

/** A royal marriage told as a wedding: where it is held, and who marries whom. */
export interface Wedding {
  /** the court the wedding is held at */
  host: string;
  /** the town, where it is not the king's seat */
  place?: string;
  /** who marries whom, as a letter tells it: a capital first, no full stop */
  couple: string;
  /** the two, short */
  pair: string;
}
/** The kin bonds that begin with a wedding whose place is known or follows the custom (the bride goes to her husband's
 *  court). Left out: an oath between kings already kin (Bocchus), a marriage told years after (Prusias), a bride sent
 *  with an army to a king who had not yet taken his capital (Tryphaena), and brothers set on thrones. */
export const WEDDINGS: Record<string, Wedding> = {
  // at Raphia (Livy 35.13.4)
  cleopatra_syra: { host: 'seleucids', place: 'Raphia', couple: 'King Antiochus is giving his daughter Cleopatra to the young King Ptolemy of Egypt', pair: 'King Ptolemy and Cleopatra' },
  antiochis: { host: 'cappadocia', couple: 'King Antiochus is giving his daughter Antiochis to King Ariarathes of Cappadocia', pair: 'King Ariarathes and Antiochis' },
  stratonice: { host: 'pergamon', couple: 'King Eumenes of Pergamon is to marry Stratonice, daughter of King Ariarathes of Cappadocia', pair: 'King Eumenes and Stratonice' },
  laodice_perseus: { host: 'macedon', couple: 'King Seleucus of Syria is sending his daughter Laodice across the sea to marry King Perseus of Macedon', pair: 'King Perseus and Laodice' },
  // at Ptolemais (1 Maccabees 10.57–58)
  cleopatra_thea: { host: 'seleucids', place: 'Ptolemais', couple: 'King Ptolemy of Egypt is giving his daughter Cleopatra to Alexander, the new king of Syria', pair: 'King Alexander and Cleopatra' },
  tigranes_cleopatra: { host: 'armenia', couple: 'King Mithridates of Pontus is giving his daughter Cleopatra to King Tigranes of Armenia', pair: 'King Tigranes and Cleopatra' },
  glaphyra: { host: 'judaea', couple: 'King Archelaus of Cappadocia is giving his daughter Glaphyra to Alexander, son of King Herod of Judaea', pair: 'Alexander and Glaphyra' },
};

/** A train on the road through a Roman province: a bride's (a bond with `road`), or Archelaus going to his wedding. */
export interface RoadCase {
  id: string;
  /** the courts whose regard its passing moves */
  courts: string[];
  road: string[];
}
/** Archelaus on his way to Alexandria, from the summer of 56 BC (his six months' reign ended in the spring of 55 BC). */
export const ARCHELAUS = { id: 'archelaus_berenice', year: -56, month: 5, road: ['syria'], courts: ['ptolemies'], queen: 'Berenice IV' } as const;
/** Every road a train can come by. Pure. */
export const ROAD_CASES: RoadCase[] = [
  ...BONDS.filter((b) => b.road?.length).map((b) => ({ id: b.id, courts: [b.a, b.b], road: [...(b.road ?? [])] })),
  { id: ARCHELAUS.id, courts: [...ARCHELAUS.courts], road: [...ARCHELAUS.road] },
];

// —— small helpers ——
const now = (s: GameState): number => s.stats.monthsPlayed;
const den = (n: number): string => `${Math.round(n).toLocaleString('en-US')} denarii`;
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const num = (n: number): string => (n < 0 ? `−${-Math.round(n)}` : `${Math.round(n)}`);
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const poss = (n: string): string => (n.endsWith('s') ? `${n}'` : `${n}'s`);
const stands = (s: GameState, id: string): boolean => powersNow(s).some((d) => d.id === id);
/** At war with Rome: a war in the field, or history's footing of war. */
const atWar = (s: GameState, id: string): boolean => atWarWithRome(s, id) || (!!POWER_DEFS[id] && footingIn(POWER_DEFS[id], s.year) === 'war');
/** History's own king reigns, so the dated words of the bond and the letters still fit. */
const histKing = (s: GameState, id: string): boolean => { const d = POWER_DEFS[id]; const r = rulerNow(s, id); return !!d && !!r && r === rulerIn(d, s.year)?.name; };
/** The court's seat this year ("Antioch"), or "The court" where there is none to name. */
const seatName = (s: GameState, id: string): string => (POWER_DEFS[id] ? seatIn(POWER_DEFS[id], s.year).name : 'The court');
const youAt = (s: GameState, id: string): number => Math.round(foreignView(s, id)?.you ?? 0);
/** "King Bocchus", "Queen Berenice IV": a king named as a sentence names him. */
function kingName(s: GameState, id: string): string {
  const d = POWER_DEFS[id], r = rulerNow(s, id);
  if (!d || !r) return 'the king';
  const queen = !!d.rulers.find((x) => x.name === r && x.queen);
  return /^king$/i.test(d.title) ? `${queen ? 'Queen' : 'King'} ${r}` : r;
}
const nudge = (s: GameState, id: string, d: number): number => {
  if (!POWER_DEFS[id]) return 0;
  const f = foreignOf(s, id);
  const before = f.you ?? 0;
  f.you = clamp(before + d, -100, 100);
  return f.you - before;
};
/** "Antioch's regard for you +6", moving it. */
const regardAt = (s: GameState, id: string, d: number): string => (POWER_DEFS[id] ? `${poss(seatName(s, id))} regard for you ${sgn(nudge(s, id, d))}` : '');
/** "Antioch's and Alexandria's regard for you", for a hint over several courts. */
const regardWords = (s: GameState, ids: string[]): string => {
  const names = ids.filter((id) => POWER_DEFS[id]).map((id) => poss(seatName(s, id)));
  return `${names.length ? names.join(' and ') : 'Their'} regard for you`;
};
const bondOf = (c: Ctx): BondDef | undefined => BONDS.find((b) => b.id === String(c?.b ?? ''));

// —— a wedding at a court you know ——
const wedOf = (c: Ctx): Wedding | undefined => WEDDINGS[String(c?.b ?? '')];
const hostOf = (c: Ctx): string => wedOf(c)?.host ?? '';
const otherOf = (c: Ctx): string => { const b = bondOf(c), h = hostOf(c); return b ? (b.a === h ? b.b : b.a) : ''; };
/** Where the wedding is held: its town, or the host king's seat. */
const placeOf = (s: GameState, c: Ctx): string => wedOf(c)?.place ?? seatName(s, hostOf(c));
/** The gift a Roman sends to a king's wedding: 1,000 denarii and 20 for each point of the court's strength, to the 100
 *  (a silver service, worked in Rome). Pure. */
export const weddingGift = (s: GameState, c: Ctx): number => Math.round((1000 + 20 * (foreignView(s, hostOf(c))?.might ?? 40)) / 100) * 100;
/** Months away for a wedding: two and one for each thousand kilometres to the court (at least three, at most seven). */
export const weddingMonths = (c: Ctx): number => clamp(2 + Math.ceil(kmFromRome(hostOf(c)) / 1000), 3, 7);
/** The journey (1,000 denarii and one for each kilometre, to the 500, as a season at a court costs) and the gift. */
export const weddingCost = (s: GameState, c: Ctx): number => Math.round((1000 + kmFromRome(hostOf(c))) / 500) * 500 + weddingGift(s, c);

/** Both courts known to Rome (R461: no scene names a court Rome has not met), neither at war with it, history's kings on
 *  both thrones, and the marriage in force. Pure. */
function weddingOpen(s: GameState, b: BondDef): boolean {
  return bondInForce(s, b) && knownToRome(s, b.a) && knownToRome(s, b.b) && !atWar(s, b.a) && !atWar(s, b.b) && histKing(s, b.a) && histKing(s, b.b);
}
/** The writer is still among the living, and still of his court. */
function writerAlive(s: GameState, pid: string, w: string): boolean {
  const x = exterus(s, pid, w);
  if (x) return x.at !== 'dead' && x.at !== 'gone';
  return isHouseFriend(s, pid, w);
}

/** Who writes of the wedding: your guest-friend at its court, then at the other; then a man of either court your house
 *  knows (not its king, not under your roof), his own regard for you 20 or better; then the court itself, its regard for
 *  you 40 or better. Undefined: no one there would think of you. Pure. */
export function weddingTie(s: GameState, b: BondDef): { pid: string; w: string } | undefined {
  const W = WEDDINGS[b.id];
  if (!W) return undefined;
  const courts = W.host === b.b ? [b.b, b.a] : [b.a, b.b];
  const king = (pid: string) => plainName(rulerNow(s, pid) ?? '');
  for (const pid of courts) {
    const f = s.foreign?.[pid]?.friend;
    if (f && !/^(King|Queen) /.test(f) && plainName(f) !== king(pid) && writerAlive(s, pid, plainName(f))) return { pid, w: plainName(f) };
  }
  for (const pid of courts) {
    const x = exteriOf(s, pid).find((e) => e.at !== 'house' && e.name !== king(pid) && regardOf(s, e) >= NUP.minOwn);
    if (x) return { pid, w: x.name };
  }
  for (const pid of courts) if (youAt(s, pid) >= NUP.minYou) return { pid, w: '' };
  return undefined;
}

const writerOf = (c: Ctx): string => String(c?.w ?? '');
const tieOf = (c: Ctx): string => String(c?.tie ?? '');
const writerRec = (s: GameState, c: Ctx): Exterus | undefined => {
  const w = writerOf(c), pid = tieOf(c);
  if (!w || !POWER_DEFS[pid]) return undefined;
  return exterus(s, pid, w) ?? knowExterus(s, pid, w, isHouseFriend(s, pid, w) ? 'friend' : 'met');
};
const sheOf = (s: GameState, c: Ctx): boolean => { const x = exterus(s, tieOf(c), writerOf(c)); return !!x && isWoman(x); };
const heOf = (s: GameState, c: Ctx): string => (sheOf(s, c) ? 'she' : 'he');
const hisOf = (s: GameState, c: Ctx): string => (sheOf(s, c) ? 'her' : 'his');
const townOf = (s: GameState, c: Ctx): string => hostTown(tieOf(c), writerOf(c), s.year);
/** The writer's own regard, moved, in words: "Kallias' own regard for your house +5". */
function ownRegard(s: GameState, c: Ctx, d: number, note: string): string {
  const x = writerRec(s, c);
  if (!x) return '';
  noteExterus(s, x, note, { regard: false });
  return `${poss(x.name)} own regard for your house ${sgn(moveRegard(s, x, d))}`;
}
/** Keep the answer: the house's part (the World tab, the map) and the writer's later letter. */
function remember(s: GameState, c: Ctx, answer: 'gift' | 'went' | 'wish'): void {
  const id = String(c.b);
  s.sflags[`nup:p:${id}`] = answer;
  s.sflags[`nup:w:${id}`] = [answer, tieOf(c), writerOf(c), s.playerId].join('|');
  s.flags[`nup:e:${id}`] = now(s) + NUP.echoGap;
}
/** The scene still stands: you live free, the marriage holds, neither court is at war with Rome, the writer lives. */
function weddingLive(s: GameState, c: Ctx): boolean {
  const b = bondOf(c), pc = player(s);
  if (!b || !wedOf(c) || !pc?.alive || pc.exiled || s.sflags.capt) return false;
  if (!bondInForce(s, b) || atWar(s, b.a) || atWar(s, b.b)) return false;
  return !writerOf(c) || writerAlive(s, tieOf(c), writerOf(c));
}
/** Why you cannot go to the wedding yourself now, or null (as a season abroad is barred: engine/abroad.ts). */
export function weddingBar(s: GameState, c: Ctx): string | null {
  const pc = player(s);
  if (s.princepsId === s.playerId) return 'Caesar does not cross the sea for a king\'s wedding: he sends a gift.';
  if ((s.sflags.seasonAt && s.sflags.seasonWho === s.playerId) || s.sflags['nup:at']) return 'You are abroad already.';
  if (pc.currentOffice) return 'You hold an office: it keeps you in Rome until your year is out.';
  if (Object.values(s.electedNext ?? {}).some((ids) => ids.includes(s.playerId))) return 'You are elected to office for next year: a magistrate-designate stays in Rome.';
  if (s.player.candidacy) return 'You are standing for office: a candidate is seen in the Forum, not at a king\'s feast.';
  if (serving(s)) return 'You are in Rome\'s service, and it keeps you where it sent you.';
  if (s.player.trial) return 'You have a case before the courts: it will not wait for you.';
  if (!s.player.inRome || s.sflags.capt) return 'You are away from Rome already.';
  if (seaSeason(s.month) === 'closed') return 'The sea is shut from November to the end of March, and the wedding will not wait for April.';
  const cost = weddingCost(s, c);
  if (s.player.money < cost) return `You need ${den(cost)} for the journey and a gift, and you have ${den(Math.max(0, Math.floor(s.player.money)))}.`;
  return null;
}

const OPEN_WED: Opening[] = [
  { ok: (_s, c) => !!writerOf(c), text: (s, c) => `A letter from ${writerOf(c)} ${atSeat(townOf(s, c))}, carried by a trader's ship and sealed with ${hisOf(s, c)} ring` },
  { ok: (_s, c) => !!writerOf(c), text: (s, c) => `${writerOf(c)} writes from ${townOf(s, c)} in ${hisOf(s, c)} own hand, with news Rome will hear later from envoys` },
  { ok: (_s, c) => !!writerOf(c), text: (s, c) => `A slave of ${poss(writerOf(c))} household comes to your door with a letter from ${townOf(s, c)}, and waits for your answer` },
  { ok: (_s, c) => !writerOf(c), text: (s, c) => `A letter comes under the royal seal from the court at ${seatName(s, tieOf(c))}, brought by one of the king's own couriers` },
  { ok: (_s, c) => !writerOf(c), text: (s, c) => `The court at ${seatName(s, tieOf(c))} writes to your house in the king's name, in a secretary's fair hand` },
];

// —— Rome's suspicion ——
const RANK: Record<string, number> = { war: 3, hostile: 2, wary: 1 };
/** The court of the two that Rome distrusts most this year (at war, then hostile, then wary), or undefined. Pure. */
export function suspectOf(s: GameState, b: BondDef): string | undefined {
  let best: string | undefined, r = 0;
  for (const id of [b.a, b.b]) {
    const d = POWER_DEFS[id];
    const k = atWarWithRome(s, id) ? 3 : d ? RANK[footingIn(d, s.year)] ?? 0 : 0;
    if (k > r) { r = k; best = id; }
  }
  return best;
}
/** The kings a senator can speak for, or send envoys to: those of the two not at war with Rome. */
const kingsOf = (s: GameState, c: Ctx): string[] => { const b = bondOf(c); return b ? [b.a, b.b].filter((id) => !atWar(s, id)) : []; };
const suspectId = (c: Ctx): string => String(c?.w ?? '');
const optName = (s: GameState): string => factionName(s, 'optimates');
/** The House still sits for you: a living senator in Rome, under the Republic, and the marriage holds. */
function suspicionLive(s: GameState, c: Ctx): boolean {
  const b = bondOf(c), pc = player(s);
  return !!b && !!pc?.alive && !pc.exiled && pc.senator && s.player.inRome && !imperialNames(s) && bondInForce(s, b);
}
const OPEN_SUS: Opening[] = [
  { text: () => 'The news is read out in the House before the day\'s business' },
  { text: () => 'In the Senate house the talk before the session is all of one letter' },
  { text: () => 'A consul lays a dispatch before the fathers, and asks what they make of it' },
];
/** What the House hears: Eumenes' speech in 172 BC, the Rhodian escort in 178 BC, else the bond's own line. */
function suspicionNews(s: GameState, c: Ctx): string {
  const b = bondOf(c);
  if (!b) return '';
  if (b.id === 'prusias_perseus') return 'King Eumenes of Pergamon has come to Rome himself and spoken to the Senate behind closed doors. He lays out Perseus\' doings one by one: the Thracian chiefs he courts, the Greek cities he buys, the army and the grain he gathers, and his marriages, Seleucus\' daughter for himself and his own sister for King Prusias of Bithynia, who begged him for her. Half the House is persuaded already.';
  if (b.id === 'laodice_perseus') return 'King Perseus of Macedon has married Laodice, daughter of King Seleucus of Syria, and the Rhodians, Rome\'s friends, lent their fleet to bring her to him. Men who have watched Macedon since his father\'s wars ask what Perseus wants with a Syrian bride and a Rhodian escort.';
  const w = suspectId(c), d = POWER_DEFS[w];
  const people = d?.people ?? 'that people';
  const f = atWarWithRome(s, w) ? 'war' : d ? footingIn(d, s.year) : 'wary';
  const worry = f === 'war' ? `Rome is at war with ${people}, and men in the House say a marriage is an alliance by another name.`
    : f === 'hostile' ? `Rome is on hostile terms with ${people} already, and men in the House ask what the marriage is for.`
      : `Rome is wary of ${people}, and men in the House ask what the marriage means for Rome.`;
  return `${b.how} ${worry}`;
}

// —— the bride's road ——
const roadOf = (c: Ctx): RoadCase | undefined => ROAD_CASES.find((r) => r.id === String(c?.r ?? ''));
const roadCourts = (c: Ctx): string[] => roadOf(c)?.courts ?? [];
const isArchelaus = (c: Ctx): boolean => String(c?.r ?? '') === ARCHELAUS.id;
/** The province the head of the house holds a post in, and how: governing it, on a governor's staff, or on Caesar's
 *  business. */
function postOf(s: GameState): { prov: string; as: 'cmd' | 'staff' | 'post' } | undefined {
  if (s.player.command) return { prov: s.player.command.province, as: 'cmd' };
  if (s.player.staffPost) return { prov: s.player.staffPost.province, as: 'staff' };
  if (s.player.post?.province) return { prov: s.player.post.province, as: 'post' };
  return undefined;
}
/** The train is on the road now: a bride's in her marriage's first months, both courts known and at peace with Rome and
 *  history's kings on their thrones; Archelaus from the summer of 56 BC while Queen Berenice reigns. Pure. */
function roadOpen(s: GameState, r: RoadCase): boolean {
  if (r.id === ARCHELAUS.id) return s.year === ARCHELAUS.year && s.month >= ARCHELAUS.month && stands(s, 'ptolemies') && rulerNow(s, 'ptolemies') === ARCHELAUS.queen && !atWar(s, 'ptolemies');
  const b = BONDS.find((x) => x.id === r.id);
  return !!b && windowOpen(s, b.id) && bondInForce(s, b) && knownToRome(s, b.a) && knownToRome(s, b.b) && !atWar(s, b.a) && !atWar(s, b.b) && histKing(s, b.a) && histKing(s, b.b);
}
function roadLive(s: GameState, c: Ctx): boolean {
  const pc = player(s), r = roadOf(c), p = postOf(s);
  return !!r && !!pc?.alive && !pc.exiled && !!p && p.prov === String(c.prov) && r.courts.every((id) => stands(s, id) && !atWar(s, id));
}
const OPEN_ROAD: Opening[] = [
  { text: () => 'Riders from a post on the high road bring word ahead of the dust' },
  { text: () => 'The magistrates of a town on the road send to you in a fluster' },
  { text: () => 'Your quartermaster brings the news in before the morning\'s business' },
];

/** The marriage came into force here this many months ago, and its first months are not yet out. */
function windowOpen(s: GameState, id: string): boolean {
  const on = s.flags[`nup:on:${id}`];
  return on !== undefined && now(s) - on >= 1 && now(s) - on <= 11;
}

const EV: Record<string, EventDef> = {
  regum_nuptiae: {
    id: 'regum_nuptiae', image: '💍',
    title: (s, c) => `A Royal Wedding at ${placeOf(s, c)}`,
    valid: (s, c) => weddingLive(s, c),
    text: (s, c) => {
      const W = wedOf(c);
      if (!W) return '';
      const w = writerOf(c);
      const invite = w ? `${cap(heOf(s, c))} will be among the guests, and writes that a gift from a Roman friend would be noticed at the feast, and a Roman friend in person more so.`
        : 'The court asks whether your house will send a gift, or come to the feast itself.';
      return `${openingText(OPEN_WED, s, c)}: ${W.couple}, and the wedding is to be held at ${placeOf(s, c)}. ${invite} The court at ${seatName(s, hostOf(c))} regards your house at ${num(youAt(s, hostOf(c)))}, the court at ${seatName(s, otherOf(c))} at ${num(youAt(s, otherOf(c)))}.`;
    },
    options: [
      { label: 'Send a wedding gift.',
        labelFn: (_s, c) => (writerOf(c) ? `Send a wedding gift by ${poss(writerOf(c))} hand.` : 'Send a wedding gift to the court.'),
        hint: (s, c) => {
          const w = writerOf(c);
          return `Costs ${den(weddingGift(s, c))}. ${poss(seatName(s, hostOf(c)))} regard for you ${sgn(NUP.giftHost)}, ${poss(seatName(s, otherOf(c)))} ${sgn(NUP.giftOther)}${w ? `; ${poss(w)} own regard for your house ${sgn(NUP.giftOwn)}` : ''}. ${w || 'The court'} will remember it in a letter next year`;
        },
        blocked: (s, c) => (s.player.money < weddingGift(s, c) ? `You need ${den(weddingGift(s, c))} for a gift fit for a king's wedding.` : null),
        effect: (s, c) => {
          const W = wedOf(c), w = writerOf(c), place = placeOf(s, c);
          const g = fx.money(s, -weddingGift(s, c));
          const own = ownRegard(s, c, NUP.giftOwn, `wrote to your house of the wedding at ${place}, and carried its gift to the feast`);
          remember(s, c, 'gift');
          const said = w ? `${w} carries your gift into the feast at ${place}: a silver service worked in Rome, with your house's name on the cups, set before ${W?.pair ?? 'the bride and groom'}`
            : `The king's chamberlain writes to say your gift has come to ${place}: a silver service worked in Rome, with your house's name on the cups`;
          return fx.join(said, g, regardAt(s, hostOf(c), NUP.giftHost), regardAt(s, otherOf(c), NUP.giftOther), own);
        } },
      { label: 'Go to the wedding yourself.',
        labelFn: (s, c) => `Go to ${placeOf(s, c)} for the wedding yourself.`,
        hint: (s, c) => {
          const w = writerOf(c);
          return `Costs ${den(weddingCost(s, c))}: the journey and the gift you bring. You are away ${weddingMonths(c)} months, with no Forum and no say in Rome's affairs until you are home, and the journey goes on the map of your life. ${poss(seatName(s, hostOf(c)))} regard for you ${sgn(NUP.wentHost)}, ${poss(seatName(s, otherOf(c)))} ${sgn(NUP.wentOther)}${w ? `; ${poss(w)} own regard for your house ${sgn(NUP.wentOwn)}` : ''}${crossingHint(s, hostOf(c), 'the crossing')}`;
        },
        blocked: (s, c) => weddingBar(s, c),
        effect: (s, c) => {
          const bar = weddingBar(s, c);
          if (bar) return bar;
          const W = wedOf(c), host = hostOf(c), place = placeOf(s, c), m = weddingMonths(c);
          const g = fx.money(s, -weddingCost(s, c));
          s.sflags['nup:at'] = String(c.b);
          s.sflags['nup:who'] = s.playerId;
          s.flags['nup:from'] = now(s);
          s.flags['nup:m'] = m;
          s.player.inRome = false;
          // the map of a life (engine/iterVitae.ts): the wedding's town, or the host king's seat
          noteJourney(s, W?.place ?? host, 'season', `the wedding of ${W?.pair ?? 'a king'}`);
          const king = rulerNow(s, host);
          if (king) noteExterus(s, knowExterus(s, host, king, 'king'), `had you among the guests at the wedding at ${place}`, { regard: false });
          const own = ownRegard(s, c, NUP.wentOwn, `wrote to your house of the wedding at ${place}, and sat beside you at the feast`);
          remember(s, c, 'went');
          return fx.join(`You take ship with your slaves, your baggage and a gift fit for a king's feast, and sit among the guests at ${place} when ${W?.pair ?? 'the two'} are married. You will be away ${m} months: no Forum and no say in Rome's affairs until you are home`,
            g, regardAt(s, host, NUP.wentHost), regardAt(s, otherOf(c), NUP.wentOther), own);
        } },
      { label: 'Send your good wishes, and no more.',
        hint: (s, c) => `Free. ${poss(seatName(s, hostOf(c)))} regard for you ${sgn(NUP.wishHost)}`,
        effect: (s, c) => {
          remember(s, c, 'wish');
          const w = writerOf(c);
          return fx.join(w ? `You write back to ${w} with your good wishes for the bride and groom, and send nothing with the letter` : 'You write to the court with your good wishes for the bride and groom, and send nothing with the letter',
            regardAt(s, hostOf(c), NUP.wishHost));
        } },
    ],
  },
  regum_suspicio: {
    id: 'regum_suspicio', image: '🏛',
    title: () => 'A Marriage of Kings',
    valid: (s, c) => suspicionLive(s, c),
    text: (s, c) => {
      const b = bondOf(c);
      if (!b) return '';
      return `${openingText(OPEN_SUS, s, c)}: ${suspicionNews(s, c)} Your standing with the ${optName(s)} is ${num(s.player.standing.optimates)}. The court at ${seatName(s, b.a)} regards your house at ${num(youAt(s, b.a))}, the court at ${seatName(s, b.b)} at ${num(youAt(s, b.b))}.`;
    },
    options: [
      { label: 'Move that envoys go to ask the kings what the marriage means.',
        labelFn: (s, c) => { const k = kingsOf(s, c); return k.length === 1 ? `Move that envoys go to ${kingName(s, k[0])} to warn him off.` : 'Move that envoys go to ask the kings what the marriage means.'; },
        hint: (s, c) => {
          const k = kingsOf(s, c);
          return `${pct(fx.checkChance(s, 'oratory', NUP.moveDiff))} that the House agrees: Dignitas ${sgn(NUP.moveDig)}, standing with the ${optName(s)} ${sgn(NUP.moveOpt)}${k.length ? `, ${regardWords(s, k)} ${sgn(NUP.moveRegard)}` : ''}. Otherwise Dignitas ${sgn(NUP.moveFailDig)}. The marriage holds whatever the House does`;
        },
        effect: (s, c) => {
          const k = kingsOf(s, c);
          s.sflags[`nup:q:${String(c.b)}`] = 'move';
          if (fx.roll(s, fx.checkChance(s, 'oratory', NUP.moveDiff))) {
            const to = k.length === 1 ? kingName(s, k[0]) : 'the kings';
            const men = k.length === 1 ? 'the king\'s men' : 'the kings\' men';
            return fx.join(`The House votes it, and envoys are named to go to ${to}. They come back months later with courteous answers and royal gifts, and the marriage stands as it was; but ${men} in Rome know whose motion it was`,
              fx.dignitas(s, NUP.moveDig), fx.standing(s, 'optimates', NUP.moveOpt), ...k.map((id) => regardAt(s, id, NUP.moveRegard)));
          }
          return fx.join('The House hears you out and lets the motion drop: the fathers would rather not insult a king over a wedding', fx.dignitas(s, NUP.moveFailDig));
        } },
      { label: 'Speak for the kings: a marriage is not a war.',
        labelFn: (s, c) => {
          const b = bondOf(c), k = kingsOf(s, c);
          if (b && k.length === 1) return `Speak for treating with ${kingName(s, k[0])}: he can still be won from ${POWER_DEFS[k[0] === b.a ? b.b : b.a]?.people ?? 'Rome\'s enemy'}.`;
          return 'Speak for the kings: a marriage is not a war.';
        },
        hidden: (s, c) => kingsOf(s, c).length === 0,
        blocked: (s, c) => (kingsOf(s, c).length === 0 ? 'Rome is at war with both courts: there is no king left to speak for.' : null),
        hint: (s, c) => `${regardWords(s, kingsOf(s, c))} ${sgn(NUP.speakRegard)}; standing with the ${optName(s)} ${sgn(NUP.speakOpt)}: the hardest men on the benches mark who spoke`,
        effect: (s, c) => {
          const k = kingsOf(s, c);
          s.sflags[`nup:q:${String(c.b)}`] = 'speak';
          const said = k.length === 1 ? `You tell the House that ${kingName(s, k[0])} is a father-in-law before he is an enemy, and that a king can be talked out of a war he was married into. The hardest men on the benches mark it; his men in Rome write home that night`
            : 'You tell the House that kings have married their daughters to each other since there were kings, and that a wedding is not a war. The hardest men on the benches mark it; the kings\' men in Rome write home that night';
          return fx.join(said, ...k.map((id) => regardAt(s, id, NUP.speakRegard)), fx.standing(s, 'optimates', NUP.speakOpt));
        } },
      { label: 'Keep silent.',
        hint: (s) => `No change: your standing with the ${optName(s)} stays at ${num(s.player.standing.optimates)}`,
        effect: (s, c) => {
          s.sflags[`nup:q:${String(c.b)}`] = 'silent';
          return 'You hold your tongue. The House talks itself out, and the marriage goes ahead as the marriages of kings do.';
        } },
    ],
  },
  regum_pompa: {
    id: 'regum_pompa', image: '🐎',
    title: (_s, c) => (isArchelaus(c) ? 'A Bridegroom on the Road' : 'A Bride on the Road'),
    valid: (s, c) => roadLive(s, c),
    text: (s, c) => {
      const prov = provinceNameIn(String(c.prov), s.year);
      const as = String(c.as);
      const role = as === 'cmd' ? `As governor of ${prov}, how the train passes is yours to decide.`
        : as === 'staff' ? 'The governor leaves it to you: you are on his staff, and that stretch of road is yours to watch.'
          : `On Caesar's business in ${prov}, you decide how the train passes.`;
      const courts = roadCourts(c);
      // "The court at Mazaca regards your house at 5, the court at Jerusalem at 0."
      const regard = `${cap(courts.map((id, i) => `the court at ${seatName(s, id)}${i ? '' : ' regards your house'} at ${num(youAt(s, id))}`).join(', '))}.`;
      if (isArchelaus(c)) {
        return `${openingText(OPEN_ROAD, s, c)}: Archelaus, who calls himself a son of Mithridates, is on the road south through ${prov} with a small following. The Alexandrians have offered him the hand of Queen Berenice, who has held the throne of Egypt since her father fled to Rome, and the Senate has not yet decided whether to put her father back. ${role} ${regard}`;
      }
      return `${openingText(OPEN_ROAD, s, c)}: the train of Glaphyra, daughter of King Archelaus of Cappadocia, is coming down the road through ${prov} on its way to Jerusalem, where she is to marry Alexander, son of King Herod: litters, mules under her dowry and a guard of Cappadocian horse. ${role} ${regard}`;
    },
    options: [
      { label: 'Give the train an escort and quarters.',
        labelFn: (_s, c) => (isArchelaus(c) ? 'Give him an escort and quarters as far as the border of Egypt.' : 'Give the bride an escort and quarters through the province.'),
        hint: (s, c) => `Costs ${den(NUP.escort)}. ${regardWords(s, roadCourts(c))} ${sgn(NUP.escortRegard)}`,
        blocked: (s) => (s.player.money < NUP.escort ? `You need ${den(NUP.escort)} for the horsemen's pay and the quarters.` : null),
        effect: (s, c) => {
          s.sflags[`nup:t:${String(c.r)}`] = 'escort';
          const said = isArchelaus(c) ? 'You give him quarters for the night and a troop of horse as far as the sands at the border of Egypt. He goes south to his wedding with a Roman name to remember'
            : 'You meet the bride at the edge of the province with a troop of horse, and see her lodged and fed at every stage to its far border. Her people write home of it, and so do the bridegroom\'s';
          return fx.join(said, fx.money(s, -NUP.escort), ...roadCourts(c).map((id) => regardAt(s, id, NUP.escortRegard)));
        } },
      { label: 'Levy the customs on the train, and keep your share.',
        labelFn: (_s, c) => (isArchelaus(c) ? 'Hold him at the frontier until he pays to go on.' : 'Levy the customs on her dowry, and keep your share.'),
        hint: (s, c) => `+${den(isArchelaus(c) ? NUP.ransom : NUP.toll)}. ${regardWords(s, roadCourts(c))} ${sgn(NUP.tollRegard)}`,
        effect: (s, c) => {
          s.sflags[`nup:t:${String(c.r)}`] = 'toll';
          const said = isArchelaus(c) ? 'You hold him at the frontier for some days, until he finds the gold to go on. He pays, and goes south to his wedding with your leave and a grudge'
            : 'The customs men open every chest of the dowry at the province\'s bounds and count the plate, and your share comes to you that evening. The bride\'s people pay, and remember it';
          return fx.join(said, fx.money(s, isArchelaus(c) ? NUP.ransom : NUP.toll), ...roadCourts(c).map((id) => regardAt(s, id, NUP.tollRegard)));
        } },
      { label: 'Let it pass.',
        hint: (s, c) => `Free: ${roadCourts(c).map((id) => `${poss(seatName(s, id))} regard for you stays at ${num(youAt(s, id))}`).join(', ') || 'their regard for you stays as it is (0 change)'}`,
        effect: (s, c) => {
          s.sflags[`nup:t:${String(c.r)}`] = 'pass';
          return isArchelaus(c) ? 'You let him go his way. He is out of the province in a few days, and the road south is his own affair.'
            : 'You let the train go its way. It is out of the province in a fortnight, and your soldiers have stories of the bride\'s litter to tell.';
        } },
    ],
  },
};
Object.assign(EVENTS, EV);

// —— the month ——
/** The writer's letter a year after your answer: he remembers what your house did. */
function echoMonth(s: GameState): void {
  for (const k of Object.keys(s.sflags)) {
    if (!k.startsWith('nup:w:')) continue;
    const id = k.slice(6);
    if (now(s) < (s.flags[`nup:e:${id}`] ?? 0)) continue;
    const [answer, pid, w, by] = (s.sflags[k] ?? '').split('|');
    delete s.sflags[k];
    delete s.flags[`nup:e:${id}`];
    const pc = player(s), W = WEDDINGS[id];
    if (by !== s.playerId || !pc?.alive || !W || !POWER_DEFS[pid] || !stands(s, pid) || atWarWithRome(s, pid)) continue;
    if (w && !writerAlive(s, pid, w)) continue;
    const seat = seatName(s, pid), town = hostTown(pid, w, s.year);
    const x = w ? exterus(s, pid, w) : undefined;
    const he = x && isWoman(x) ? 'she' : 'he';
    if (answer === 'went') {
      const from = w ? `A letter from ${w} ${atSeat(town)}: they still talk at court of the Roman who crossed the sea for the wedding of ${W.pair}, and ${he} says your house has friends there it has never met`
        : `A letter from the court at ${seat}: the king remembers the Roman who crossed the sea for the wedding of ${W.pair}, and sends his greetings to your house`;
      log(s, fx.join(from, regardAt(s, pid, NUP.echoWent)), 'good');
    } else if (answer === 'gift') {
      const from = w ? `${w} writes from ${town}: your silver is still set out at the court's feasts, and the king asked after your house by name`
        : `A letter from the court at ${seat} thanks your house again for its gift at the wedding of ${W.pair}`;
      log(s, fx.join(from, regardAt(s, pid, NUP.echoGift)), 'good');
    } else {
      log(s, w ? `${w} writes from ${town}, briefly, as one writes to a house that sent good wishes to a wedding and nothing more.`
        : `The court at ${seat} sends your house a short letter of thanks for its good wishes at the wedding of ${W.pair}.`, 'info');
    }
  }
}
function clearJourney(s: GameState): void {
  delete s.sflags['nup:at'];
  delete s.sflags['nup:who'];
  delete s.flags['nup:from'];
  delete s.flags['nup:m'];
}
/** Home from the wedding: in Rome again (unless a sentence or Rome's service has taken him elsewhere), and the house's
 *  chronicle keeps it. A case in Rome brings him home early. */
function comeHome(s: GameState, trial = false): void {
  const pc = player(s);
  const W = WEDDINGS[s.sflags['nup:at'] ?? ''];
  const place = W ? (W.place ?? seatName(s, W.host)) : 'the wedding';
  const months = now(s) - (s.flags['nup:from'] ?? now(s));
  if (!pc.exiled && !postedAway(s)) s.player.inRome = true;
  const accused = s.player.trial?.playerRole === 'defendant';
  log(s, trial ? `Word reaches you at ${place} that ${accused ? 'you are accused in Rome' : 'the case you are bringing in Rome is called'}, and you take the first ship home.`
    : `You are home from the wedding at ${place} after ${months} months.`, 'info');
  if (W) s.player.houseHistory.push(`${yearLabel(s.year)}: ${pc.praenomen} ${pc.nomen} was a guest at the wedding of ${W.pair} at ${place}.`);
  clearJourney(s);
}
/** Every month while he is away at a wedding: home when its months are out (or a case calls him back), and away from
 *  Rome until then; a journey that is no longer his (a new head of the house, a sentence, Rome's service) is dropped. */
function journeyMonth(s: GameState): void {
  if (!s.sflags['nup:at']) return;
  const pc = player(s);
  if (s.sflags['nup:who'] !== s.playerId || !pc?.alive || pc.exiled || postedAway(s) || s.player.post) { clearJourney(s); return; }
  if (s.player.trial) { comeHome(s, true); return; }
  if (now(s) - (s.flags['nup:from'] ?? now(s)) >= (s.flags['nup:m'] ?? 0)) { comeHome(s); return; }
  s.player.inRome = false; // still away: a reload's repair (game.ts migrate) may have brought him home early
}

function queueSuspicion(s: GameState): boolean {
  const pc = player(s);
  if (imperialNames(s) || !pc.senator || !s.player.inRome) return false;
  for (const b of BONDS) {
    if (b.kind !== 'kin' || s.flags[`nup:s:${b.id}`] || !windowOpen(s, b.id)) continue;
    if (!bondInForce(s, b) || !knownToRome(s, b.a) || !knownToRome(s, b.b) || !histKing(s, b.a) || !histKing(s, b.b)) continue;
    const w = suspectOf(s, b);
    if (!w) continue;
    s.flags[`nup:s:${b.id}`] = 1;
    const c: Ctx = { b: b.id, w };
    c.o = rollOpening(s, 'regum_suspicio', OPEN_SUS, c);
    s.pending.push({ eventId: 'regum_suspicio', ctx: c });
    return true;
  }
  return false;
}
function queueWedding(s: GameState): boolean {
  for (const b of BONDS) {
    const W = WEDDINGS[b.id];
    if (!W || s.flags[`nup:d:${b.id}`] || !windowOpen(s, b.id) || !weddingOpen(s, b)) continue;
    const tie = weddingTie(s, b);
    if (!tie) continue;
    s.flags[`nup:d:${b.id}`] = 1;
    const c: Ctx = { b: b.id, tie: tie.pid, w: tie.w };
    c.o = rollOpening(s, 'regum_nuptiae', OPEN_WED, c);
    s.pending.push({ eventId: 'regum_nuptiae', ctx: c });
    return true;
  }
  return false;
}
function queueRoad(s: GameState): boolean {
  const p = postOf(s);
  if (!p) return false;
  for (const r of ROAD_CASES) {
    if (s.flags[`nup:r:${r.id}`] || !r.road.includes(p.prov) || !roadOpen(s, r)) continue;
    s.flags[`nup:r:${r.id}`] = 1;
    const c: Ctx = { r: r.id, prov: p.prov, as: p.as };
    c.o = rollOpening(s, 'regum_pompa', OPEN_ROAD, c);
    s.pending.push({ eventId: 'regum_pompa', ctx: c });
    return true;
  }
  return false;
}

/** Every month: the journey to a wedding and the writers' later letters; the months each royal marriage came into force
 *  here; then, when nothing else waits, one scene: the Senate first, then a wedding letter or a train on the road, in
 *  the months ships and royal trains travel (April to October). */
export function nuptiaeRegumMonthly(s: GameState): void {
  if (s.gameOver) return;
  journeyMonth(s);
  echoMonth(s);
  for (const b of BONDS) {
    if (b.kind === 'kin' && s.flags[`fbOn_${b.id}`] === s.year && s.flags[`nup:on:${b.id}`] === undefined && bondInForce(s, b)) s.flags[`nup:on:${b.id}`] = now(s);
  }
  const pc = player(s);
  if (!pc?.alive || pc.exiled || s.sflags.capt || s.princepsId === s.playerId || s.pending.length) return;
  if (queueSuspicion(s)) return;
  if (seaSeason(s.month) === 'closed') return;
  if (!queueWedding(s)) queueRoad(s);
}

/** The house's part in a royal marriage, for the World tab and the map: "Your house sent a gift to the wedding." Pure. */
export function houseInBond(s: GameState, id: string): string | undefined {
  const parts: string[] = [];
  const p = s.sflags?.[`nup:p:${id}`], q = s.sflags?.[`nup:q:${id}`], t = s.sflags?.[`nup:t:${id}`];
  if (p === 'went') parts.push('your house was among the guests at the wedding');
  else if (p === 'gift') parts.push('your house sent a gift to the wedding');
  else if (p === 'wish') parts.push('your house sent its good wishes to the wedding');
  if (q === 'move') parts.push('in the Senate your house moved that envoys go to ask what it meant');
  else if (q === 'speak') parts.push('in the Senate your house spoke for the kings');
  if (t === 'escort') parts.push('your house gave the bride an escort on her road');
  else if (t === 'toll') parts.push('your house levied the customs on her dowry');
  return parts.length ? `${cap(parts.join('; '))}.` : undefined;
}
