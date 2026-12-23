// The neighbour across the river. Rome's frontiers were mostly everyday dealings, not wars: markets on the bank, raids by
// young men, hostages, chiefs who came to the governor's tribunal. When the Tencteri across the Rhine demanded free trade
// at Cologne, the Ubii answered: by day, unarmed, under guard, and paying toll (Tacitus, Histories 4.64–65); the
// Hermunduri alone of the Germans traded deep inside the province, unguarded (Germania 41); Marcus Aurelius fixed the
// days and places of the Marcomanni's and the Quadi's markets, and took them away as a punishment (Dio 72.11.3, 72.15,
// 72.19; Caesar, Gallic War 4.2–3, on what the Germans would and would not buy from traders). Among the Germans a raid
// beyond their own borders was no disgrace, done to train the young (Gallic War 6.23); in AD 50 Chattan raiders came
// into Upper Germany and Pomponius sent the auxiliaries after them (Tacitus, Annals 12.27–28); and in AD 47 Claudius
// called Corbulo back across the Rhine with the Chauci on the run ("happy the Roman generals of old": Annals 11.19–20).
// Guest-friends sealed the tie with a token of bronze, two clasped hands, broken between them (tesserae hospitales).
// Once a command, a governor whose province borders a standing power at peace with Rome comes to know one noble of that
// people, the go-between, and has up to three scenes with him: a market, a raid by the young men, and late in the
// command a request of his own; when the command ends, once he has come at least once, a parting, which may make him a
// guest-friend. The state is sflags.vicProv / vicPower / vicName / vicWho / vicTie / vicOf / vicTown and flags.vicStart /
// vicAt / vicBeats / vicHostage / vicEndAt (the first ones cleared in the heir's reset; the others are set afresh when
// a command begins).
// Round 431 ("the people who come back"): the go-between is read from the house's record of the people it knows
// abroad (engine/exteri.ts). Where your house has a guest-friend at the neighbour's court, or knows a man there, he is
// the one who comes (or, when he reigns, is dead, or was known more than VIC_SON_AFTER years ago, his son or kinsman),
// greeted as a friend with openings that name the tie and the last thing that passed, and his people's regard counted
// from the friendship. The parting waits for a quiet month as long as it takes, up to VIC_PART_WAIT months (then a
// letter instead), and the record keeps him whatever happens. The boy taken in at the go-between's request is a record
// (role 'boy', at 'house'; sflags.vicBoy, flags.vicBoyStage / vicBoyKept, kept from heir to heir): his Latin, a quarrel
// with a son of the house or a fever, and his going home at about 18. The raid hostage is a record too (sflags.vicHost),
// and goes home when the command's business ends. Years later, between TOKEN_FROM and TOKEN_TO years after the token
// was broken (or 3 to 30 years after the boy went home), the man with the other half of the token, or the boy grown,
// comes to Rome or to your province once (sflags.vicRediit lists the records that came) and asks what a guest-friend
// may ask: a hearing in the Senate, a place for a brother among the horse that serve Rome, a loan. Hanno matched his
// half of the tessera to find his guest-friend's house (Plautus, Poenulus 1047–1052); the Ubii and their kin across
// the Rhine (Tacitus, Histories 4.64); kings' and chiefs' sons raised in Roman houses (Livy 42.19.3–6; Suetonius,
// Augustus 48: Augustus raised many kings' children with his own).
// R501 (consultant review 37, L11 and L3): the parting reads where the governor is (engine/place.ts placeOf). A man
// condemned and sent into exile, or relegated to an island, has no baggage to pack and no milestone to ride to: the
// go-between's leave-taking is the late one, "there was never an hour for leave-taking", as a letter to his island,
// or a visit to the town of his exile for a man who is his friend. A prisoner of the enemy has no parting at all. And a
// father who is dead writes no letters: the boy raised in your house is sent for by his kinsmen, and the father's
// name is his own (bareName), not the label a scene in Rome gave him. The go-between's name is never one the house
// knows under another label (recordsNamed).
import { condemned } from './exsilium';
import { inExileCamp } from './exsiliumState';
import { imperialNames } from './factionNames';
import type { Exterus, GameState } from './types';
import { lateWest } from './galliae';
import { EVENTS, fitting, openingText, type EventDef, type Opening } from './events';
import { POWER_DEFS, bordersIn, footingIn, rulerIn } from '../data/powers';
import { atWarWithRome, foreignOf, powersNow, rulerNow } from './foreignState';
import { hostNames, hostTown } from './hospites';
import { rulerMid } from './abroad';
import { provState } from './provstate';
import { provinceNameIn } from '../data/world';
import { reigningPrinceps } from './court';
import { chance, clamp, pick, rand, weightedPick } from './rng';
import { addOpinion, age, log, player, playerFamilyMembers, sgn, vary, yearLabel } from './util';
import * as fx from './effects';
import { DEATH_LINE, bareName, exterKey, exteriOf, exterus, fateOf, friendRecord, guestRole, isHouseFriend, knowExterus, noteExterus, recordsNamed } from './exteri';
import { placeOf } from './place';
import { TONGUE_MARKET, levelWith, tongueName, tongueOf } from './linguae';

type Ctx = Record<string, string | number>;

/** The monthly chances of his scenes once each is due: the market, the young men's raid, and his own request (that
 *  one only in the second half of the command's last year, after another of his scenes). */
export const MARKET_CHANCE = 1 / 8;
export const RAID_CHANCE = 1 / 10;
export const ASK_CHANCE = 1 / 4;
/** Months into the command before his first scene; months between his scenes; months after any other scene of his
 *  court (envoys, letters, embassies: ForeignPower.lastAt) before one of his. */
export const VIC_FIRST = 2;
export const VIC_GAP = 6;
export const VIC_COURT_GAP = 3;
/** Months the parting waits for a quiet month (as long as it takes, up to this); then he writes instead. A parting
 *  that comes VIC_LATE months or more after the command ended is told as a late leave-taking. */
export const VIC_PART_WAIT = 36;
export const VIC_LATE = 4;
/** His people's regard for you when a man your house knows comes as the go-between: counted from the friendship, at
 *  least this much for the house's guest-friend (or his kin), and for any other man your house knows. */
export const VIC_TIE_REGARD = { friend: 20, known: 10 } as const;
/** A man your house first knew more than this many years ago sends his son in his place. */
export const VIC_SON_AFTER = 30;
/** The boy taken in: the monthly chance of each of his two scenes once due (a year, then three years, in the house);
 *  he goes home at VIC_BOY_HOME (two years later if kept); and what each answer does. */
export const BOY_SCENE_CHANCE = 0.08;
export const VIC_BOY_HOME = 18;
export const BOY = { tutor: 500, tutorYou: 4, sonYou: 4, sonOpinion: -5, boyYou: -4, boyDig: 1, doctor: 800, doctorYou: 3, careOdds: 0.8, deathYou: -15, giftCost: 1000, giftYou: 10, askAtt: 6, askYou: -2, keepYou: -4 } as const;
/** The token comes back: the window (years after the token was broken, or after the boy went home), the monthly chance
 *  in it, and what each answer does. */
export const TOKEN_FROM = 5;
export const TOKEN_TO = 30;
export const BOY_BACK_FROM = 3;
export const TOKEN_CHANCE = 1 / 36;
export const TOKEN = { hearingInf: -3, hearingAtt: 5, brotherInf: -2, loan: 2000, grantYou: 8, loanYou: 10, welcome: 300, welcomeYou: 2, refuseYou: -10 } as const;
/** Their regard for you at the parting that makes him your guest-friend there, when you have none among them. */
export const VIC_FRIEND = 30;
/** What each answer does (regard for you and attitude to Rome of his people; the province's prosperity and regard). */
export const MARKET = { guardYou: 5, guardAtt: 3, guardProsp: 2, toll: 2000, openYou: 12, openAtt: 6, openProsp: 5, openRisk: 0.25, openRiskRep: -4, openRiskUnrest: 6, shutYou: -8, shutAtt: -4, shutRep: 2 } as const;
export const RAID = { payYou: 6, payAtt: 2, payRep: 3, payProsp: 2, hostYou: -4, hostAtt: 5, hostDig: 2, strikeDc: 12, winDig: 5, winLoyalty: 5, winYou: -10, winAtt: -8, failDig: -4, failLoyalty: -8, failYou: -5, failProsp: -3, recall: 0.3, recallOp: -5, passRep: -5, passYou: 2 } as const;
export const ASK = { grantYou: 10, grantAtt: 5, wordInf: -3, sonCost: 1000, quarrelLoyalty: -3, offYou: -3 } as const;
export const PART = { tokenYou: 5, gift: 500, giftYou: 4 } as const;
/** The odds that a strike across the border catches the raiders: martial against 12. */
export const strikeOdds = (s: GameState): number => fx.checkChance(s, 'martial', RAID.strikeDc);
/** The chance that Caesar calls you back after a strike that succeeds (none under the Republic, or with no Caesar). */
export const recallOdds = (s: GameState): number => (s.era === 'principate' && reigningPrinceps(s) ? RAID.recall : 0);

const BIT = { market: 1, raid: 2, ask: 4 } as const;
type Beat = keyof typeof BIT;
const ASKS = ['word', 'son', 'quarrel'] as const;

const pct = (p: number): string => `${Math.round(p * 100)}%`;
const now = (s: GameState): number => s.stats.monthsPlayed;
const absMonth = (s: GameState): number => s.year * 12 + s.month; // ForeignPower.lastAt counts absolute months
const cap1 = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const den = (n: number): string => `${n.toLocaleString('en-US')} denarii`;
const pid = (c: Ctx): string => String(c.power);
/** The open market's risk: less when the governor speaks their tongue and hears for himself who is who (engine/linguae.ts). */
const openRisk = (s: GameState, c: Ctx): number => Math.max(0, MARKET.openRisk - (levelWith(s, pid(c)) >= 1 ? TONGUE_MARKET : 0));
const riskNote = (s: GameState, c: Ctx): string => (levelWith(s, pid(c)) >= 1 ? `; you speak ${tongueName(tongueOf(pid(c))!, s.year)} and know a trader from a scout: ${sgn(-Math.round(TONGUE_MARKET * 100))}%` : '');
const people = (c: Ctx): string => POWER_DEFS[pid(c)]?.people ?? 'the people across the border';
const town = (s: GameState, c: Ctx): string => (c.town ? String(c.town) : hostTown(pid(c), String(c.name), s.year));
const provN = (s: GameState, c: Ctx): string => provinceNameIn(String(c.prov), s.year);
/** The river that is the frontier, where it is one in that year; else none. */
function river(s: GameState, c: Ctx): string | undefined {
  const id = pid(c), prov = String(c.prov);
  if (id === 'germans' && prov.startsWith('gallia') && s.year >= -51) return 'the Rhine';
  if (id === 'germans' && ['pannonia', 'dacia', 'moesia'].includes(prov) && s.year >= 9) return 'the Danube'; // the Marcomanni and the Quadi look over at Carnuntum and Aquincum
  if (id === 'parthia' && prov === 'syria' && s.year >= -64) return 'the Euphrates';
  if (['dacians', 'sarmatians', 'goths'].includes(id) && ['pannonia', 'dacia', 'moesia'].includes(prov) && s.year >= 9) return 'the Danube';
  return undefined;
}
/** The ruler named mid-sentence (abroad.ts rulerMid); in a year with no one ruler a city's council speaks for it (R462:
 *  not "the chiefs of the Carthaginians"), a people's chiefs for a people. */
const lordMid = (s: GameState, c: Ctx): string => (!rulerNow(s, pid(c)) && kindOf(c) === 'city' ? `the council of ${POWER_DEFS[pid(c)]?.name ?? 'the city'}` : rulerMid(s, pid(c)));
/** "King Juba of Numidia stands", "the council of Carthage stands" or "the chiefs of the Gauls stand": the ruler as
 *  the subject of a verb. */
const rulerDoes = (s: GameState, c: Ctx, one: string, many: string): string => `${lordMid(s, c)} ${rulerNow(s, pid(c)) || kindOf(c) === 'city' ? one : many}`;
/** Neighbours who lie across the sea from the province (R470), and the crossing as the scenes say it: Carthage from
 *  Sicily and Sardinia; the Moors, whose raiders crossed the straits into Baetica (Historia Augusta, Marcus 21.1; Severus
 *  2.4); the Britons across the Ocean from Gaul; the Goths, whose ships crossed the Black Sea to Asia (Zosimus 1.32–35);
 *  and the Cretans from Greece and Asia. */
const SEA: Record<string, Record<string, string>> = {
  carthage: { sicilia: 'across the sea from Africa', sardinia: 'across the sea from Africa' },
  mauri: { hispania_ulterior: 'across the straits' },
  britons: { gallia_transalpina: 'across the Ocean' },
  goths: { asia: 'across the Black Sea' },
  cretans: { macedonia: 'across the sea from Crete', asia: 'across the sea from Crete' },
  rhodes: { asia: 'across the strait from Rhodes' },
};
/** The sea crossing between his people and the province, if they lie across the sea; else undefined. */
export const seaBetween = (power: string, prov: string): string | undefined => SEA[power]?.[prov];
const sea = (c: Ctx): string | undefined => seaBetween(pid(c), String(c.prov));
/** How his go-between arrives: on a horse, or out of a boat. */
const comesIn = (c: Ctx): string => (sea(c) ? 'lands' : 'rides in');
const tookOff = (c: Ctx): string => (sea(c) ? 'driven the cattle down to their boats' : 'driven off the cattle');
const across = (s: GameState, c: Ctx): string => { const w = sea(c); if (w) return w; const r = river(s, c); return r ? `across ${r}` : 'across the border'; };
const bank = (s: GameState, c: Ctx): string => { if (sea(c)) return 'in a harbour'; const r = river(s, c); return r ? `on the bank of ${r}` : 'at the border'; };
/** How a man looks who has just come over: mud to the knees from the fords, or salt from the crossing. */
const worn = (c: Ctx): string => (sea(c) ? 'still salt-stained from the crossing' : 'mud to the knees');
/** "a noble of the Germans", "a noble of Pontus" (not "of the men of Pontus"), "a leading man of Carthage". */
const nobleOf = (c: Ctx): string => {
  const d = POWER_DEFS[pid(c)];
  if (!d) return 'a noble of the people across the border';
  if (kindOf(c) === 'city') return `a leading man of ${d.name}`;
  return /^the men of /.test(d.people) ? `a noble of ${d.name}` : `a noble of ${d.people}`;
};
/** What the boy's father is asked to keep at home, as his court is. */
const keepHome = (c: Ctx, dead = false): string => {
  const k = kindOf(c);
  const asked = dead ? 'his kinsmen' : 'his father';
  if (k === 'city') return `Ask ${asked} to keep his city's outlaws and hired men at home.`;
  const who = k === 'tribes' ? (dead ? 'their young men' : 'his young men') : 'the border lords of his country';
  return `Ask ${asked} to keep ${who} ${sea(c) ? 'from crossing the sea to raid' : 'on their own side of the border'}.`;
};

/** The powers beside a province that could send a go-between: standing, at peace with Rome, not on a war footing. */
export function neighbours(s: GameState, prov: string): string[] {
  return powersNow(s).filter((d) => bordersIn(d, s.year).includes(prov) && !atWarWithRome(s, d.id) && footingIn(d, s.year) !== 'war').map((d) => d.id);
}
/** His people still stand and are at peace with Rome. */
const standing = (s: GameState, id: string): boolean => !!POWER_DEFS[id] && powersNow(s).some((d) => d.id === id) && !atWarWithRome(s, id) && footingIn(POWER_DEFS[id], s.year) !== 'war';
/** Rome is fighting in the province. */
const warHere = (s: GameState, prov: string): boolean => !!s.player.command?.war || s.world.wars.some((w) => w.province === prov);
/** The scene's premise still holds: the command in that province, no war in it, his people at peace with Rome. */
const live = (s: GameState, c: Ctx): boolean => s.player.command?.province === String(c.prov) && !warHere(s, String(c.prov)) && standing(s, pid(c)) && !goneMan(s, pid(c), String(c.name));

/** Weighs the neighbours: a people whose young men raid (one with a war name) three times, a court that knows your name
 *  twice, and a court where your house knows a man (a guest-friend, a go-between of old, a boy it raised) three times. */
export const neighbourWeight = (s: GameState, id: string): number => (POWER_DEFS[id]?.warName ? 3 : 1) * (s.foreign?.[id]?.you !== undefined ? 2 : 1) * (knownGo(s, id) ? 3 : 1);

/** He reigns, or is a king: he does not come to a governor's tribunal himself. */
const reignsNow = (s: GameState, x: Exterus): boolean => x.role === 'king' || rulerNow(s, x.power) === x.name || (x.role === 'prince' && x.at !== 'house');
/** A name of his court that your house does not know yet and that is not the ruler's (or undefined). */
function freshName(s: GameState, id: string, not: string[] = []): string | undefined {
  // not a man the house knows under any label ("Bicilis, the king's companion" is Bicilis): R501
  const nots = not.map(bareName);
  const free = hostNames(s, id).filter((n) => !recordsNamed(s, id, n).length && !nots.includes(bareName(n)) && n !== rulerNow(s, id));
  return free.length ? pick(s, free) : undefined;
}
/** The man your house knows at this court who would come to the governor's tribunal: the court's guest-friend first,
 *  then the oldest acquaintance at home among his people (not a boy under your roof, not one under 18). `tie` says
 *  whether he comes himself, or his son (known more than VIC_SON_AFTER years ago), or a kinsman (he reigns or is dead).
 *  Pure: the kinsman's name is drawn when the command begins. */
export function knownGo(s: GameState, id: string): { who: Exterus; tie: 'self' | 'son' | 'kin' } | undefined {
  const f = friendRecord(s, id);
  // not a man under your roof, a boy not yet grown, or one who turned on Rome or was turned from your door
  const others = exteriOf(s, id).filter((x) => x.at !== 'house' && (x.role !== 'boy' || x.born === undefined || s.year - x.born >= VIC_BOY_HOME) && (!f || x.name !== f.name)
    && !x.notes.some((n) => /turned on Rome|was turned away/.test(n.t)));
  const who = f ?? others[0];
  if (!who) return undefined;
  const tie = who.at === 'dead' || reignsNow(s, who) ? 'kin' : s.year - who.since > VIC_SON_AFTER ? 'son' : 'self';
  return { who, tie };
}

const VIC_SFLAGS = ['vicProv', 'vicPower', 'vicName', 'vicWho', 'vicTie', 'vicOf', 'vicTown'];
const VIC_FLAGS = ['vicStart', 'vicAt', 'vicBeats', 'vicHostage', 'vicEndAt'];
function forget(s: GameState): void {
  // the raid hostage goes home when the command's business with his people is over, however it ends
  homeHostage(s, 'went home to his people when your command ended');
  for (const k of VIC_SFLAGS) delete s.sflags[k];
  for (const k of VIC_FLAGS) delete s.flags[k];
}
/** The raid hostage's record goes home (sflags.vicHost), with a line. */
function homeHostage(s: GameState, note: string): void {
  const k = s.sflags.vicHost;
  if (!k) return;
  delete s.sflags.vicHost;
  const x = s.exteri?.[k];
  if (x && x.at === 'house') knowExterus(s, x.power, x.name, x.role, { at: 'home', note });
}

/** Choose a go-between's opening: never one of the last two of the same beat shown in a life (as abroad.ts
 *  rollAudience), else never the last, else any that fits. */
export function rollVic(s: GameState, key: string, list: Opening[], c: Ctx): number {
  const fits = fitting(list, s, c);
  const last = s.flags[`open_${key}`], before = s.flags[`open_${key}2`];
  const fresh = fits.filter((i) => i !== last && i !== before);
  const pool = fresh.length ? fresh : fits.length > 1 ? fits.filter((i) => i !== last) : fits;
  const v = pool.length ? pool[Math.floor(rand(s) * pool.length)] : 0;
  if (last !== undefined) s.flags[`open_${key}2`] = last;
  s.flags[`open_${key}`] = v;
  return v;
}

/** Name the go-between when the command begins: the man your house knows there (or his son or kinsman), else a noble
 *  of the court your house does not know yet. A friend's coming raises his people's regard to what the friendship is
 *  worth (VIC_TIE_REGARD), told in a line. */
function nameGo(s: GameState, id: string, prov: string): void {
  for (const k of ['vicTie', 'vicOf', 'vicTown']) delete s.sflags[k];
  const k = knownGo(s, id);
  let name: string | undefined;
  if (k) {
    name = k.tie === 'self' ? k.who.name : freshName(s, id, [k.who.name]);
    if (!name && k.tie === 'son' && !reignsNow(s, k.who) && k.who.at !== 'dead') { name = k.who.name; k.tie = 'self'; }
    if (name) {
      s.sflags.vicTie = k.tie;
      s.sflags.vicOf = exterKey(id, k.who.name);
      if (k.tie !== 'self' && !reignsNow(s, k.who)) s.sflags.vicTown = hostTown(id, k.who.name, s.year);
    }
  }
  if (!name) {
    const names = hostNames(s, id);
    const fresh = names.filter((n) => !recordsNamed(s, id, n).length && !isHouseFriend(s, id, n));
    name = fresh.length ? pick(s, fresh) : names.length ? pick(s, names) : 'Cotuatus';
  }
  s.sflags.vicName = name;
  if (!k || !s.sflags.vicTie) return;
  const f = foreignOf(s, id);
  const floor = isHouseFriend(s, id, k.who.name) ? VIC_TIE_REGARD.friend : VIC_TIE_REGARD.known;
  const y0 = f.you ?? 0;
  if (y0 >= floor) return;
  f.you = floor;
  const c = goCtx(s, prov);
  log(s, `${String(name)} of ${town(s, c)}, ${tieWho(s, c)}, sends word that he will speak for ${people(c)} to the governor of ${provN(s, c)}: their regard for you ${sgn(floor - y0)} (now ${floor}), for the friendship's sake.`, 'world');
}

/** Each month: notice the command, name the neighbour and his go-between once, queue his scenes, and part at the end;
 *  then the boy your house took in (his scenes and his going home) and the token's return, each into a quiet month. */
export function vicinusMonthly(s: GameState): void {
  if (s.gameOver) return;
  goMonthly(s);
  if (!boyMonthly(s)) tokenMonthly(s);
}
/** His record says he is dead. */
const goneMan = (s: GameState, id: string, name: string): boolean => exterus(s, id, name)?.at === 'dead';
function goMonthly(s: GameState): void {
  // an heir's reset clears the command's state but not the raid hostage's: with no command's business left, he goes home
  if (s.sflags.vicHost && !s.sflags.vicProv) homeHostage(s, 'went home to his people when your command ended');
  const cmd = s.player.command;
  const prov = s.sflags.vicProv;
  if (prov && (!cmd || cmd.province !== prov)) {
    if (!parting(s)) return; // the parting waits for a quiet month
  }
  if (!cmd || s.player.inRome || warHere(s, cmd.province) || lateWest(s, cmd.province)) return;
  if (!s.sflags.vicProv) {
    const ids = neighbours(s, cmd.province);
    if (!ids.length) return;
    const id = weightedPick(s, ids, (x) => neighbourWeight(s, x)) ?? ids[0];
    s.sflags.vicProv = cmd.province;
    s.sflags.vicPower = id;
    nameGo(s, id, cmd.province);
    s.sflags.vicWho = s.playerId;
    s.flags.vicStart = now(s);
    s.flags.vicBeats = 0;
    return;
  }
  const id = String(s.sflags.vicPower);
  if (s.pending.length || !standing(s, id)) return;
  // a ruler of the game's making may come to bear his name: the go-between is never the man who reigns
  if (rulerNow(s, id) === s.sflags.vicName) { const alt = hostNames(s, id).filter((n) => n !== rulerNow(s, id)); if (!alt.length) return; s.sflags.vicName = alt[0]; for (const k of ['vicTie', 'vicOf', 'vicTown']) delete s.sflags[k]; }
  // he has died since: a son of his or a kinsman, or another noble of the court, comes in his place (R536)
  if (goneMan(s, id, String(s.sflags.vicName))) { nameGo(s, id, cmd.province); if (goneMan(s, id, String(s.sflags.vicName))) return; }
  const t = now(s);
  if (t - (s.flags.vicStart ?? t) < VIC_FIRST) return;
  if (s.flags.vicAt !== undefined && t - s.flags.vicAt < VIC_GAP) return;
  if (absMonth(s) - (s.foreign?.[id]?.lastAt ?? -1e9) < VIC_COURT_GAP) return;
  const done = s.flags.vicBeats ?? 0;
  const late = s.year >= cmd.untilYear && s.month >= 6;
  let beat: Beat | undefined;
  if (late && done && !(done & BIT.ask) && chance(s, ASK_CHANCE)) beat = 'ask';
  else if (!(done & BIT.market) && chance(s, MARKET_CHANCE)) beat = 'market';
  else if (!(done & BIT.raid) && chance(s, RAID_CHANCE)) beat = 'raid';
  if (!beat) return;
  const c = goCtx(s, cmd.province);
  if (beat === 'ask') {
    // no cohort sits on a border that is the sea
    c.ask = pick(s, ASKS.filter((a) => (a !== 'son' || (!s.flags.vicHostage && !s.sflags.vicBoy)) && (a !== 'quarrel' || !sea(c))));
    if (c.ask === 'son') { const b = freshName(s, id, [String(c.name)]); if (b) c.boy = b; else c.ask = 'word'; }
  }
  c.o = rollVic(s, `vic_${beat}`, OPENS[beat], c);
  s.flags.vicBeats = done | BIT[beat];
  s.flags.vicAt = t;
  foreignOf(s, id).lastAt = absMonth(s);
  // he is a record from his first coming (engine/exteri.ts): a man your house knew already keeps his own; a son or a
  // kinsman of his is recorded with `of`
  if (!done) knowExterus(s, id, String(c.name), c.tie === 'self' && isHouseFriend(s, id, String(c.name)) ? 'friend' : 'go', { ...(c.tie && c.tie !== 'self' && s.sflags.vicOf ? { of: s.sflags.vicOf } : {}), note: `came to your tribunal when you governed ${provN(s, c)}` });
  // what the tablets say of him is read out once, until there is something new in them
  if (c.tie) {
    const k = `told_past_${pid(c)}`, n = (ofRec(s, c)?.notes.filter((m) => !m.t.includes(`when you governed ${provN(s, c)}`)).length ?? 0) + 1;
    if (s.flags[k] === n) c.again = 1;
    s.flags[k] = n;
  }
  s.pending.push({ eventId: `vicinus_${beat}`, ctx: c });
}
/** The scene's ctx: his people, his name, the province, and the tie (vicTie, vicOf, vicTown) when your house knows him. */
function goCtx(s: GameState, prov: string): Ctx {
  const c: Ctx = { power: String(s.sflags.vicPower), name: String(s.sflags.vicName), prov };
  if (s.sflags.vicTie) { c.tie = s.sflags.vicTie; c.of = String(s.sflags.vicOf ?? ''); }
  if (s.sflags.vicTown) c.town = s.sflags.vicTown;
  return c;
}

/** The command is over: queue the parting if he ever came and his people stand at peace (true when the state is
 *  cleared, false while the parting waits for a quiet month). */
function parting(s: GameState): boolean {
  const id = String(s.sflags.vicPower ?? '');
  const met = (s.flags.vicBeats ?? 0) > 0;
  const name = String(s.sflags.vicName ?? '');
  const rec = met && POWER_DEFS[id] ? exterus(s, id, name) : undefined;
  // an heir does not take his father's leave of a man he never met
  if (!met || !POWER_DEFS[id] || s.sflags.vicWho !== s.playerId || rec?.at === 'dead') { forget(s); return true; }
  // his people at war with Rome, or fallen: no parting, but the record keeps him and what came between you
  if (!standing(s, id)) {
    if (rec) noteExterus(s, rec, powersNow(s).some((d) => d.id === id) ? 'there was no parting: his people went to war with Rome' : 'there was no parting: his people were no more');
    forget(s);
    return true;
  }
  s.flags.vicEndAt ??= now(s);
  const waited = now(s) - s.flags.vicEndAt;
  // a prisoner of the enemy has no hour for leave-taking: the parting waits, and lapses unseen when the wait runs out
  if (placeOf(s).kind === 'prisoner') {
    if (waited < VIC_PART_WAIT) return false;
    if (rec) noteExterus(s, rec, `there was no parting after your command in ${provN(s, goCtx(s, String(s.sflags.vicProv)))}: you were a prisoner of the enemy`);
    forget(s);
    return true;
  }
  // a governor whom his legions made emperor sends in no accounts and takes no governor's leave
  if (s.princepsId === s.playerId) { forget(s); return true; }
  const exile = exileWhere(s);
  if (s.pending.length) {
    if (waited < VIC_PART_WAIT) return false;
    // a few years and still no quiet month: he writes instead
    const c = goCtx(s, String(s.sflags.vicProv));
    log(s, `${name} of ${town(s, c)} writes from among ${people(c)}${exile ? ` to you ${exile}` : ''}: there was never an hour to take leave of you after your command in ${provN(s, c)}, and he sends his greeting and asks to be remembered.`, 'world');
    if (rec) noteExterus(s, rec, `wrote his farewell, when there was no hour to part after your command in ${provN(s, c)}`);
    forget(s);
    return true;
  }
  const c = goCtx(s, String(s.sflags.vicProv));
  c.hostage = s.flags.vicHostage ? 1 : 0;
  // condemned and sent away, the governor gets the late parting wherever his sentence put him (R501)
  // and the baggage is packed only in the month he leaves, wherever he has gone since
  if (waited >= 1 || exile) { c.late = 1; c.ago = waited; }
  c.o = rollVic(s, 'vic_part', PART_OPEN, c);
  // the hostage rides home with him (the parting says so): his record goes home now
  homeHostage(s, 'went home to his people at the parting');
  s.pending.push({ eventId: 'vicinus_farewell', ctx: c });
  forget(s);
  return true;
}

// —— the boy your house took in, and the token that comes back ——
const alive = (s: GameState): boolean => !!s.people[s.playerId]?.alive;
/** A son of your house within four years of the boy's age, alive (for the quarrel). */
const sonNear = (s: GameState, x: Exterus) => playerFamilyMembers(s).find((p) => p.gender === 'm' && p.alive && p.id !== s.playerId && Math.abs(p.birthYear - (x.born ?? s.year - 12)) <= 4 && age(s, p) >= 10);
const boyRec = (s: GameState, c: Ctx): Exterus | undefined => { const x = s.exteri?.[String(c.key ?? '')]; return x && x.at === 'house' && s.sflags.vicBoy === c.key ? x : undefined; };
/** The boy's age when he goes home: 18, or 20 if you kept him. */
const homeAge = (s: GameState): number => VIC_BOY_HOME + (s.flags.vicBoyKept ? 2 : 0);
function clearBoy(s: GameState): void { delete s.sflags.vicBoy; delete s.flags.vicBoyStage; delete s.flags.vicBoyKept; }

/** The boy's years in your house: his Latin after a year, a quarrel with a son of the house (or a fever) after three,
 *  and his going home at 18 (20 if kept), once his people are at peace with Rome. True when a scene was queued. */
function boyMonthly(s: GameState): boolean {
  const key = s.sflags.vicBoy;
  if (!key) return false;
  const x = s.exteri?.[key];
  if (!x || x.at !== 'house') { clearBoy(s); return false; }
  if (!powersNow(s).some((d) => d.id === x.power)) { knowExterus(s, x.power, x.name, x.role, { at: 'gone', note: 'stayed in Rome, for his people were no more' }); clearBoy(s); return false; }
  if (s.pending.length || !alive(s)) return false;
  const c: Ctx = { key, power: x.power, name: x.name };
  if (s.year - (x.born ?? s.year - 12) >= homeAge(s)) {
    if (atWarWithRome(s, x.power)) return false; // he waits for the peace
    // his father fled Rome's war to your house (engine/profugi.ts): no one sends for the boy, who stays with him (R501)
    if (x.of && fateOf(s, x.power, x.of.split('|')[1] ?? '') === 'house') return false;
    c.o = rollVic(s, 'vic_boy_home', BOY_HOME_OPEN, c);
    s.pending.push({ eventId: 'vicinus_boy_home', ctx: c });
    return true;
  }
  const stage = s.flags.vicBoyStage ?? 0;
  if (stage >= 2 || s.year - x.since < (stage ? 3 : 1) || !chance(s, BOY_SCENE_CHANCE)) return false;
  s.flags.vicBoyStage = stage + 1;
  const son = stage ? sonNear(s, x) : undefined;
  if (son) c.son = son.id;
  s.pending.push({ eventId: stage === 0 ? 'vicinus_boy_latin' : son ? 'vicinus_boy_quarrel' : 'vicinus_boy_fever', ctx: c });
  return true;
}
/** He goes home: his record moves, with a line, and the boy's state is cleared. */
function sendHome(s: GameState, c: Ctx, text: string): void {
  const x = boyRec(s, c);
  if (x) knowExterus(s, x.power, x.name, x.role, { at: 'home', note: text });
  clearBoy(s);
  log(s, `${String(c.name)}, raised in your house, goes home to ${people(c)}.`, 'world');
}
/** His father's name, from the record's `of`: his own name, not a label a scene gave him (R501). */
const fatherOf = (s: GameState, c: Ctx): string => { const x = s.exteri?.[String(c.key ?? '')]; const n = x?.of?.split('|')[1]; return n ? bareName(n) : 'his father'; };
/** His father is dead (his record says so, under any label): no letter comes from him (R501). */
export const fatherDead = (s: GameState, c: Ctx): boolean => {
  const x = s.exteri?.[String(c.key ?? '')];
  const k = x?.of;
  if (!k) return false;
  const f = s.exteri?.[k];
  const [power, name] = k.split('|');
  return f?.at === 'dead' || fateOf(s, f?.power ?? power, f?.name ?? name ?? '') === 'dead';
};
const ofFather = (s: GameState, c: Ctx): string => (fatherDead(s, c) ? `the late ${fatherOf(s, c)}` : fatherOf(s, c));
const yearsIn = (s: GameState, c: Ctx): string => { const x = s.exteri?.[String(c.key ?? '')]; const n = x ? s.year - x.since : 0; return n <= 1 ? 'a year' : `${n} years`; };
const BOY_HOME_OPEN: Opening[] = [
  { ok: (s, c) => !fatherDead(s, c), text: (s, c) => `${String(c.name)} is a man, and ${fatherOf(s, c)} has sent kinsmen and a string of horses to bring him home to ${people(c)}.` },
  { ok: (s, c) => !fatherDead(s, c), text: (s, c) => `A letter comes for ${String(c.name)} from ${fatherOf(s, c)}, and he brings it to you unopened: his father wants him home, now that he is a man.` },
  // R501: a dead father sends no kinsmen and writes no letter; his kin do
  { ok: (s, c) => fatherDead(s, c), text: (s, c) => `${String(c.name)} is a man, and his father's kinsmen have sent a string of horses to bring him home to ${people(c)}. ${fatherOf(s, c)} is dead, and his son's place among his people has stood empty long enough.` },
  { ok: (s, c) => fatherDead(s, c), text: (s, c) => `A letter comes for ${String(c.name)} from his father's brother, and he brings it to you unopened: ${fatherOf(s, c)} is dead, and his kinsmen want his son home, now that he is a man.` },
];

/** The line of his record that says he took up a dead friend's half of the token (engine/senectus.ts takeUp). */
const TOOK_UP = /took up (.+?)(?:'s|') half of the guest-token/;
const tookUp = (x: Exterus): { y: number; t: string } | undefined => x.notes.find((m) => TOOK_UP.test(m.t));
/** The year the token came into his hands (R462): the year he took up a dead friend's half, else the year your house
 *  came to know him, when he broke it with your house. Pure. */
export function tokenYear(x: Exterus): number {
  return tookUp(x)?.y ?? x.since;
}
/** The friend whose half he took up, if he took one up: "Sosibius". Pure. */
export const tokenFrom = (x: Exterus): string | undefined => tookUp(x)?.t.match(TOOK_UP)?.[1];
/** A record that may come back with the other half of the token: a man your house broke a token with, between
 *  TOKEN_FROM and TOKEN_TO years after it was first known, or after he took up a dead friend's half (tokenYear); or the
 *  boy your house raised, BOY_BACK_FROM to TOKEN_TO years after he went home. At home among his people, who stand at
 *  peace with Rome; never a king. Pure. */
export function tokenBackDue(s: GameState, x: Exterus): boolean {
  if (x.at || !standing(s, x.power) || reignsNow(s, x)) return false;
  if (x.role === 'boy' && x.born !== undefined) { const home = x.born + VIC_BOY_HOME; return s.year - home >= BOY_BACK_FROM && s.year - home <= TOKEN_TO; }
  const held = s.year - tokenYear(x);
  return !!x.token && held >= TOKEN_FROM && held <= TOKEN_TO;
}
/** Once a month at TOKEN_CHANCE: the oldest record due comes, to Rome if you are there, or to your province if it
 *  borders his people. Once per record, whoever heads the house (sflags.vicRediit). True when a scene was queued. */
function tokenMonthly(s: GameState): boolean {
  if (s.pending.length || !alive(s) || player(s).exiled) return false;
  const cmd = s.player.command;
  const done = (s.sflags.vicRediit ?? '').split(',').filter(Boolean);
  const near = (id: string) => (s.player.inRome ? true : !!cmd && !!POWER_DEFS[id] && bordersIn(POWER_DEFS[id], s.year).includes(cmd.province));
  // not the man who is your go-between now (he is at your tribunal already)
  const due = Object.entries(s.exteri ?? {}).filter(([k, x]) => !done.includes(k) && tokenBackDue(s, x) && near(x.power) && !(x.power === s.sflags.vicPower && x.name === s.sflags.vicName));
  if (!due.length || !chance(s, TOKEN_CHANCE)) return false;
  const [key, x] = due.sort((a, b) => a[1].since - b[1].since)[0];
  s.sflags.vicRediit = [...done, key].join(',');
  const c: Ctx = { key, power: x.power, name: x.name, ask: pick(s, ['hearing', 'brother', 'loan']), place: s.player.inRome || !cmd ? 'rome' : 'prov' };
  if (c.place === 'prov' && cmd) c.prov = cmd.province;
  c.o = rollVic(s, 'vic_token', TOKEN_OPEN, c);
  s.pending.push({ eventId: 'vicinus_token', ctx: c });
  return true;
}
const backRec = (s: GameState, c: Ctx): Exterus | undefined => s.exteri?.[String(c.key ?? '')];
const isBoy = (s: GameState, c: Ctx): boolean => backRec(s, c)?.role === 'boy';
/** "you" or "your father" or "your house": who broke the token with him (the head of the house who knew him). */
function brokeWith(s: GameState, c: Ctx): string {
  const x = backRec(s, c);
  if (!x || x.by === s.playerId) return 'you';
  return s.people[s.playerId]?.fatherId === x.by ? 'your father' : 'a head of your house before you';
}
/** The boy grown carries his father's half of the token, if his father broke one with your house. */
const fatherHalf = (s: GameState, c: Ctx): boolean => { const x = backRec(s, c); return !!(x?.of && s.exteri?.[x.of]?.token); };
/** He took up a dead friend's half of the token, and did not break it with your house himself. */
const inherited = (s: GameState, c: Ctx): boolean => { const x = backRec(s, c); return !!x && !!tokenFrom(x); };
/** He broke the token with your house himself (a man, not the boy it raised, nor an heir who took up his half). */
const brokeIt = (s: GameState, c: Ctx): boolean => !isBoy(s, c) && !inherited(s, c);
/** "Sosibius'" or "Antigonus'" or "Hanno's". */
const poss = (n: string): string => (n.endsWith('s') ? `${n}'` : `${n}'s`);
/** The friend whose half he took up, and the year. */
const fromOf = (s: GameState, c: Ctx): string => { const x = backRec(s, c); return (x && tokenFrom(x)) || 'his kinsman'; };
const tokenYearOf = (s: GameState, c: Ctx): number => { const x = backRec(s, c); return x ? tokenYear(x) : s.year; };
const TOKEN_OPEN: Opening[] = [
  { ok: (s, c) => brokeIt(s, c) && c.place === 'rome', text: (s, c) => `A stranger in a travel-stained cloak is at your door with half of a bronze token, two hands clasped and broken at the wrists, and asks your steward to match it. The half your house keeps fits: ${String(c.name)} of ${town(s, c)}, of ${people(c)}, who broke it with ${brokeWith(s, c)} in ${yearLabel(backRec(s, c)?.since ?? s.year)}, has come to Rome.` },
  // greyer: only a man who broke it with your house ten years ago or more
  { ok: (s, c) => brokeIt(s, c) && c.place === 'rome' && s.year - tokenYearOf(s, c) >= 10, text: (s, c) => `Your steward comes in holding half of a bronze token and the half your house keeps, and they fit. The man who brought it waits in the atrium: ${String(c.name)} of ${town(s, c)}, of ${people(c)}, greyer than when he broke it with ${brokeWith(s, c)}, who has come a long way to Rome.` },
  { ok: (s, c) => brokeIt(s, c) && c.place === 'prov', text: (s, c) => `A rider comes to your camp in ${provN(s, c)} under a green branch and asks for the governor by his family's name. In his hand is half of a bronze token, and the other half is in your baggage: ${String(c.name)} of ${town(s, c)}, who broke it with ${brokeWith(s, c)}, has heard who governs beside his people.` },
  { ok: (s, c) => isBoy(s, c) && c.place === 'rome', text: (s, c) => `${String(c.name)} of ${town(s, c)}, the boy your house raised, is at your door: a bearded man now, with a sword-belt and the Latin your house taught him${fatherHalf(s, c) ? `, and in his hand his father's half of the token` : ''}.` },
  { ok: (s, c) => isBoy(s, c) && c.place === 'prov', text: (s, c) => `${String(c.name)}, the boy your house raised, rides into your camp in ${provN(s, c)} at the head of a dozen of his people's horsemen and greets you in good Latin${fatherHalf(s, c) ? `, his father's half of the token on a cord at his neck` : ''}.` },
  // an heir who took up a dead friend's half (engine/senectus.ts): he never broke it with your house himself
  { ok: (s, c) => inherited(s, c) && c.place === 'rome', text: (s, c) => `A stranger in a travel-stained cloak is at your door with half of a bronze token, two hands clasped and broken at the wrists, and asks your steward to match it. The half your house keeps fits: ${String(c.name)} of ${town(s, c)}, of ${people(c)}, who took up ${poss(fromOf(s, c))} half of the token when ${fromOf(s, c)} died in ${yearLabel(tokenYearOf(s, c))}, has come to Rome to see the house ${fromOf(s, c)} kept faith with.` },
  { ok: (s, c) => inherited(s, c) && c.place === 'prov', text: (s, c) => `A rider comes to your camp in ${provN(s, c)} under a green branch and asks for the governor by his family's name. In his hand is half of a bronze token, and the other half is in your baggage: ${String(c.name)} of ${town(s, c)}, who took up ${poss(fromOf(s, c))} half when ${fromOf(s, c)} died, has heard who governs beside his people.` },
];
const tokenAsk = (c: Ctx): 'hearing' | 'brother' | 'loan' => (c.ask === 'brother' || c.ask === 'loan' ? c.ask : 'hearing');
/** His people's horsemen ride beside Rome's armies this year: a people or a king that is Rome's ally or client. */
const ridesWithRome = (s: GameState, c: Ctx): boolean => { const d = POWER_DEFS[pid(c)]; return !!d && ['ally', 'client'].includes(footingIn(d, s.year)); };
const tokenAskText = (s: GameState, c: Ctx): string => {
  const a = tokenAsk(c);
  if (a === 'brother') {
    // the horse of an allied people or king rode with Rome's armies (Numidians, Gauls, Galatians); a young man of any
    // other court could only learn war in a Roman commander's company
    if (!ridesWithRome(s, c)) return `He has come for his younger brother, who wants to learn war in a Roman camp, and asks you, by the token, to write to a commander who will take the young man into his company. A word like that is a favour asked of the men who give such places.`;
    if (kindOf(c) !== 'tribes') return `He has come for his younger brother, who wants to ride with the horsemen ${lordMid(s, c)} sends to serve beside Rome's armies, and asks you, by the token, to write the letter that gets the young man a place among them. A word like that is a favour asked of the men who give such places.`;
    return `He has come for his younger brother, who wants to serve with the horsemen of his people who ride beside Rome's armies, and asks you, by the token, to write the letter that gets the young man a place. A word like that is a favour asked of the men who give such places.`;
  }
  if (a === 'loan') return `He has come because a creditor holds his family's pastures, and among his people a man without land is no one. He asks you, by the token, for a loan of ${den(TOKEN.loan)}, and gives his word for it, which is all he has.`;
  return `He has come for his people: their envoys wait to be heard by ${whoseHouse(s)}, and he asks you, by the token, to see that they are. It will cost you credit with men who think every one of ${people(c)} a raider.`;
};
const tokenGrantHint = (c: Ctx): string => {
  const a = tokenAsk(c);
  if (a === 'brother') return fx.join(`Influence ${sgn(TOKEN.brotherInf)}`, courtHint(TOKEN.grantYou));
  if (a === 'loan') return fx.join(`−${den(TOKEN.loan)}`, courtHint(TOKEN.loanYou));
  return fx.join(`Influence ${sgn(TOKEN.hearingInf)}`, courtHint(TOKEN.grantYou, TOKEN.hearingAtt));
};
/** The token scene still stands: you live, and his people stand at peace with Rome. */
const backLive = (s: GameState, c: Ctx): boolean => alive(s) && !!backRec(s, c) && standing(s, pid(c));

// —— effects ——
/** Move his people's regard for you and attitude to Rome; the text gives the change that really happened. */
function court(s: GameState, c: Ctx, you: number, att = 0): string {
  const f = foreignOf(s, pid(c));
  const y0 = f.you ?? 0, a0 = f.attitude;
  f.you = clamp(y0 + you, -100, 100);
  if (att) f.attitude = clamp(a0 + att, -100, 100);
  return fx.join(`their regard for you ${sgn(f.you - y0)}`, att ? `their attitude to Rome ${sgn(f.attitude - a0)}` : '');
}
const courtHint = (you: number, att = 0): string => fx.join(`their regard for you ${sgn(you)}`, att ? `their attitude to Rome ${sgn(att)}` : '');
/** The province you govern: its prosperity, its regard for your house, its unrest. */
function province(s: GameState, c: Ctx, k: 'prosperity' | 'rep' | 'unrest', d: number): string {
  const ps = provState(s, String(c.prov));
  ps[k] = clamp(ps[k] + d, k === 'rep' ? -100 : 0, 100);
  return `${k === 'rep' ? 'the province\'s regard' : k === 'prosperity' ? 'the province\'s prosperity' : 'the province\'s unrest'} ${sgn(d)}`;
}
/** Whose loyalty it is: the proconsul of Asia had soldiers, and no legion. */
const ranks = (s: GameState): string => (s.player.command?.legions ? 'the legions\'' : 'your soldiers\'');
function loyalty(s: GameState, d: number): string {
  const cmd = s.player.command;
  if (!cmd) return '';
  const before = cmd.loyalty;
  cmd.loyalty = clamp(before + d, 0, 100);
  return `${ranks(s)} loyalty ${sgn(cmd.loyalty - before)}`;
}

/** Add a line to his record (made if an old save's scene has none): what passed between him and your house. */
function note(s: GameState, c: Ctx, text: string): void {
  knowExterus(s, pid(c), String(c.name), 'go', { note: text });
}

// —— the tie: what he is to your house, and the last thing that passed ——
/** The man the go-between is, or comes for: his name, from the record's key in ctx.of. */
const ofName = (c: Ctx): string => String(c.of ?? '').split('|')[1] ?? '';
const ofRec = (s: GameState, c: Ctx): Exterus | undefined => (c.of ? s.exteri?.[String(c.of)] : undefined);
const ROLE_ONCE: Partial<Record<Exterus['role'], string>> = {
  go: 'who has dealt with your house before', boy: 'the boy your house raised', hostage: 'once a hostage in your house',
  guest: 'once lodged in your house', envoy: 'who once came to your door in Rome', friend: 'once your house\'s guest-friend',
};
/** "your guest-friend" (you swore it) or "your house's guest-friend" (an heir's). */
const friendWord = (s: GameState, x: Exterus | undefined): string => (x && x.by === s.playerId ? 'your guest-friend' : 'your house\'s guest-friend');
/** What he is to your house, as an appositive after his name ("your house's guest-friend", "the son of Sosibius, your
 *  father's guest-friend", "a kinsman of King Juba II, who grew up in your house"). Pure. */
function tieWho(s: GameState, c: Ctx): string {
  const n = ofName(c), x = ofRec(s, c), friend = isHouseFriend(s, pid(c), n);
  if (c.tie === 'self') return friend ? friendWord(s, x) : (x && (x.role === 'guest' ? `once ${guestRole(x)}` : ROLE_ONCE[x.role])) || 'a man your house knows';
  if (c.tie === 'son') return `the son of ${n}, ${friend ? friendWord(s, x) : 'whom your house knew'}`;
  const king = rulerNow(s, pid(c)) === n ? rulerMid(s, pid(c)) : n;
  if (x?.at === 'dead') return `a kinsman of the late ${n}, ${friend ? friendWord(s, x) : 'whom your house knew'}`;
  return `a kinsman of ${king}, ${x?.role === 'prince' ? 'who grew up in your house' : friend ? friendWord(s, x) : 'whom your house knows'}`;
}
/** The last thing that passed between your house and the man (not this command's own business), as your steward
 *  finds it in the house's tablets. Pure. */
function pastLine(s: GameState, c: Ctx): string {
  const x = ofRec(s, c);
  const n = ofName(c);
  const whose = c.tie === 'self' ? 'his' : `${n}'s`;
  if (!x) return `Your steward finds ${whose} name in your house's tablets of guest-friends.`;
  const old = x.notes.filter((m) => !DEATH_LINE.test(m.t) && !m.t.includes(`when you governed ${provN(s, c)}`));
  const m = old[old.length - 1];
  // the same fact a second time is not the same sentence
  if (m && c.again) return vary(s, [`You do not send for the tablets this time. You know what stands in them under ${whose} name, ${yearLabel(m.y)}: ${m.t}.`, `The steward has the old entry by heart now (${yearLabel(m.y)}: ${m.t}), and begins to say it, and you hold up your hand.`, `There is nothing newer under ${whose} name in your house's tablets than ${yearLabel(m.y)}: ${m.t}.`], 7);
  return m ? `Your steward finds ${whose} name in your house's tablets, ${yearLabel(m.y)}: ${m.t}.` : `Your steward finds ${whose} name in your house's tablets, since ${yearLabel(x.since)}.`;
}
const tied = (_s: GameState, c: Ctx): boolean => !!c.tie;
const stranger = (_s: GameState, c: Ctx): boolean => !c.tie;

// —— the kind of court across the border (R462): a raid reads as the court is. Among the Germans a raid beyond their
// own borders was no disgrace, done to train the young (Caesar, Gallic War 6.23); a king answers for his border lords,
// and a city's council for its outlaws and its hired men out of work. ——
/** A people of tribes, a kingdom (an empire, or a city with a king), or a city or league of cities. */
const kindOf = (c: Ctx): 'tribes' | 'kingdom' | 'city' => {
  const d = POWER_DEFS[pid(c)];
  if (!d || d.kind === 'tribes') return 'tribes';
  return (d.kind === 'city' || d.kind === 'league') && !/king|queen/i.test(d.title) ? 'city' : 'kingdom';
};
const strangerOf = (k: 'tribes' | 'kingdom' | 'city') => (s: GameState, c: Ctx): boolean => stranger(s, c) && kindOf(c) === k;
/** Where the raiders came from: "the Germans" for a people, "Pontus" or "Carthage" for a state. */
const homeOf = (c: Ctx): string => { const d = POWER_DEFS[pid(c)]; return !d ? 'across the border' : kindOf(c) === 'tribes' || d.name === d.people ? d.people : d.name; };
/** Who did not send them: "the elders" of a people (or its king, in a year one king rules it: Deiotarus of the
 *  Galatians), "the king" (or "the King of Kings") of a kingdom, "the council" of a city. */
function lordOf(s: GameState, c: Ctx): string {
  const k = kindOf(c);
  if (k === 'city') return 'the council';
  const d = POWER_DEFS[pid(c)], name = rulerNow(s, pid(c));
  if (!d || !name) return k === 'tribes' ? 'the elders' : 'the court';
  const r = rulerIn(d, s.year, s.month);
  const mine = !!r && r.name === name;
  const t0 = (mine && r.title) || d.title;
  const t = mine && r.queen ? t0.replace(/king/g, 'queen').replace(/King/g, 'Queen') : t0;
  if (k === 'tribes') return /^(king|queen)$/i.test(t) ? `the ${t.toLowerCase()}` : 'the elders';
  return `the ${t}`;
}
/** "the elders'", "the king's", "the King of Kings'": who did not send them, as the owner of a word or a peace. */
const lordsOwn = (s: GameState, c: Ctx): string => { const l = lordOf(s, c); return l.endsWith('s') ? `${l}'` : `${l}'s`; };
/** "send" or "sends", after lordOf. */
const lordVerb = (s: GameState, c: Ctx, one: string, many: string): string => (lordOf(s, c) === 'the elders' ? many : one);
/** The raiders: "young men of the Germans", "horsemen of a border lord from Pontus", "armed men out of Carthage". */
const raiders = (c: Ctx): string => (kindOf(c) === 'tribes' ? `young men of ${people(c)}` : kindOf(c) === 'city' ? `armed men out of ${homeOf(c)}` : `horsemen of a border lord from ${homeOf(c)}`);
/** The raiders as the man who comes to make amends speaks of them. */
const hisRaiders = (c: Ctx): string => (kindOf(c) === 'tribes' ? 'his people\'s young men' : kindOf(c) === 'city' ? 'outlaws from his city' : 'the riders of a border lord');

// —— openings ——
const MARKET_OPEN: Opening[] = [
  { ok: stranger, text: (s, c) => `${String(c.name)} of ${town(s, c)}, ${nobleOf(c)}, comes to your tribunal with a dozen kinsmen in their best cloaks. They ask for what their fathers had: a market ${bank(s, c)}, where they can sell what they have and buy wine and iron. ${cap1(rulerDoes(s, c, 'stands', 'stand'))} behind the request, he says.` },
  { ok: stranger, text: (s, c) => `${sea(c) ? 'A ship comes' : 'A rider comes'} ${across(s, c)} under a green branch: ${String(c.name)} of ${town(s, c)}, who speaks for ${lordMid(s, c)}. ${cap1(people(c))} want a market on your side, with days and a place, as between neighbours who mean to stay neighbours.` },
  { ok: stranger, text: (s, c) => `Your quaestor reports that traders of ${people(c)} have been selling ${bank(s, c)} in ${provN(s, c)} without leave, and the customs men want them flogged. The next morning ${String(c.name)} of ${town(s, c)} is at your door: let there be a market, he says, and let it be lawful.` },
  { ok: tied, text: (s, c) => `${String(c.name)} of ${town(s, c)}, ${tieWho(s, c)}, comes to your tribunal as a friend comes, with no green branch and no interpreter. ${pastLine(s, c)} He has come about a market ${bank(s, c)}: ${people(c)} want days and a place to trade, and he would rather ask it of you than of any governor Rome could send.` },
  { ok: tied, text: (s, c) => `A letter in a hand your house knows comes ${across(s, c)} before the man himself: ${String(c.name)} of ${town(s, c)}, ${tieWho(s, c)}, greets the governor of ${provN(s, c)} as a friend. ${pastLine(s, c)} ${cap1(people(c))} want a market on your side, he writes, and he has told them you are a man who keeps faith.` },
];
const RAID_OPEN: Opening[] = [
  // a people of tribes: the young men's raid
  { ok: strangerOf('tribes'), text: (s, c) => `Smoke on the skyline: young men of ${people(c)} have come ${across(s, c)}, burned two farms in ${provN(s, c)} and ${tookOff(c)}. Before your horsemen can saddle, ${String(c.name)} of ${town(s, c)} ${comesIn(c)} under a green branch. ${cap1(lordOf(s, c))} did not send them, he swears; among his people a raid beyond their own borders is no disgrace, only a young man's schooling, and he has come to settle it.` },
  { ok: strangerOf('tribes'), text: (s, c) => `${String(c.name)} of ${town(s, c)} is waiting in your courtyard at dawn, ${worn(c)}. Thirty of his people's young men crossed in the night against ${lordsOwn(s, c)} word and are out among the farms of ${provN(s, c)}; he has come to make amends before you make war, and ${rulerDoes(s, c, 'wants', 'want')} no war with Rome.` },
  { ok: strangerOf('tribes'), text: (s, c) => `The village headmen of ${provN(s, c)} come to you in a body: raiders from ${across(s, c)} have taken their cattle and burned a granary. That afternoon ${String(c.name)} of ${town(s, c)} follows them into your tribunal with an offer. The young men are hot-headed, he says, and ${lordOf(s, c)} ashamed.` },
  { ok: tied, text: (s, c) => `${cap1(raiders(c))} have come ${across(s, c)} and burned farms in ${provN(s, c)}, and before the smoke clears ${String(c.name)} of ${town(s, c)}, ${tieWho(s, c)}, ${comesIn(c)} to settle it himself, for your house's sake. ${pastLine(s, c)}` },
  { ok: tied, text: (s, c) => `${String(c.name)} of ${town(s, c)}, ${tieWho(s, c)}, waits in your courtyard at dawn, ashamed to come on such business: ${hisRaiders(c)} crossed in the night against ${lordsOwn(s, c)} word and are out among the farms of ${provN(s, c)}. ${pastLine(s, c)} He asks you, as a friend of your house, to let him make it good.` },
  // a kingdom: a border lord's men, riding against the king's peace
  { ok: strangerOf('kingdom'), text: (s, c) => `Smoke on the skyline: horsemen from ${homeOf(c)} have come ${across(s, c)}, burned two farms in ${provN(s, c)} and ${tookOff(c)}. Before your own horsemen can saddle, ${String(c.name)} of ${town(s, c)} ${comesIn(c)} under a green branch. ${cap1(lordOf(s, c))} did not send them, he swears: they are the men of a border lord who thinks ${lordsOwn(s, c)} peace ends at his own gate, and he has come to settle it.` },
  { ok: strangerOf('kingdom'), text: (s, c) => `${String(c.name)} of ${town(s, c)} is waiting in your courtyard at dawn, ${worn(c)}. Thirty riders of a border lord's household crossed in the night against ${lordsOwn(s, c)} peace and are out among the farms of ${provN(s, c)}; he has come to make amends before you make war, and ${rulerDoes(s, c, 'wants', 'want')} no war with Rome.` },
  { ok: strangerOf('kingdom'), text: (s, c) => `The village headmen of ${provN(s, c)} come to you in a body: raiders from ${across(s, c)} have taken their cattle and burned a granary. That afternoon ${String(c.name)} of ${town(s, c)} follows them into your tribunal with an offer from ${lordMid(s, c)}. The raiders are outlaws, he says, whom ${lordsOwn(s, c)} own officers are hunting, and the court is ashamed.` },
  // a city or a league of cities: outlaws and hired men whom the council disowns
  { ok: strangerOf('city'), text: (s, c) => `Smoke on the skyline: armed men out of ${homeOf(c)} have come ${across(s, c)}, burned two farms in ${provN(s, c)} and ${tookOff(c)}. Before your horsemen can saddle, ${String(c.name)} of ${town(s, c)} ${comesIn(c)} under a green branch. The council did not send them, he swears: they are outlaws and hired men who answer to no magistrate, and he has come in the council's name to settle it.` },
  { ok: strangerOf('city'), text: (s, c) => `${String(c.name)} of ${town(s, c)} is waiting in your courtyard at dawn, ${worn(c)}. A band of hired men, out of work since the last war, crossed in the night and are out among the farms of ${provN(s, c)}; the council disowns them, and he has come in its name to make amends before you make war.` },
];
const ASK_OPEN: Opening[] = [
  { ok: stranger, text: (s, c) => `Your command is nearly over, and ${String(c.name)} of ${town(s, c)} knows it. He comes one last time, on business of his own.` },
  { ok: stranger, text: (s, c) => `${String(c.name)} of ${town(s, c)} asks to see you alone, without the interpreters, which means it matters to him.` },
  { ok: stranger, text: (s, c) => `A letter in careful, bad Greek, and then the man himself: ${String(c.name)} of ${town(s, c)} has a favour to ask before Rome sends a governor who does not know him.` },
  { ok: tied, text: (s, c) => `Your command is nearly over, and ${String(c.name)} of ${town(s, c)}, ${tieWho(s, c)}, comes one last time as a friend, on business of his own. ${pastLine(s, c)}` },
  { ok: tied, text: (s, c) => `${String(c.name)} of ${town(s, c)}, ${tieWho(s, c)}, sends the interpreters away, as he always does with you, and asks a favour as between your houses. ${pastLine(s, c)}` },
];
/** "eight months" or "two years": how long ago the command ended, for a late parting. */
const agoText = (c: Ctx): string => { const m = Number(c.ago) || 0; if (m <= 1) return 'a month'; if (m < 12) return `${m} months`; const y = Math.round(m / 12); return y === 1 ? 'a year' : `${['', '', 'two', 'three', 'four'][y] ?? y} years`; };
/** Where the head of the house serves his sentence, for a parting he never had (R501): "on Amorgos", "at Massilia",
 *  "in your exile" where the save keeps no place; undefined when he is not in exile. */
export function exileWhere(s: GameState): string | undefined {
  if (!player(s)?.exiled) return undefined;
  const p = placeOf(s);
  if ((p.kind !== 'exile' && p.kind !== 'court') || p.at === 'away from Rome') return 'in your exile';
  return p.where;
}
/** Relegated to an island: no one comes without Caesar's leave, and his friends write. */
const onIsland = (s: GameState): boolean => { const p = placeOf(s); return p.kind === 'exile' && p.where.startsWith('on '); };
const exiled = (s: GameState): boolean => !!exileWhere(s);
/** He comes to the town of your exile himself: a friend of your house, or a man whose regard runs high, unless you are
 *  on an island; anyone else writes, or (his regard below 0) sends word by a trader. */
const exileVisit = (s: GameState, c: Ctx): boolean => exiled(s) && !onIsland(s) && regard(s, c) >= 0 && (!!c.tie || regard(s, c) >= VIC_FRIEND || s.foreign?.[pid(c)]?.friend === String(c.name));
const agoClause = (c: Ctx): string => (Number(c.ago) ? ` ${agoText(c)} ago` : '');
const notLate = (s: GameState, c: Ctx): boolean => !exiled(s) && !Number(c.late);
/** A late parting from a man who comes himself (his regard not below 0): the opening names him, so the body says "he". */
const cameLate = (s: GameState, c: Ctx): boolean => !!Number(c.late) && (s.foreign?.[pid(c)]?.you ?? 0) >= 0;
const PART_OPEN: Opening[] = [
  { ok: notLate, text: (s, c) => `Your command in ${provN(s, c)} is over, and the baggage is packed.` },
  { ok: notLate, text: (s, c) => `Your successor has his lictors and his edict, and you are no longer the governor of ${provN(s, c)}.` },
  { ok: notLate, text: (s, c) => `The last of your accounts for ${provN(s, c)} are sealed and the road home is open.` },
  { ok: (s, c) => !exiled(s) && cameLate(s, c), text: (s, c) => `Your command in ${provN(s, c)} ended ${agoText(c)} ago, and there was never an hour for leave-taking; ${String(c.name)} of ${town(s, c)} has waited for one, and it has come.` },
  { ok: (s, c) => !exiled(s) && cameLate(s, c), text: (s, c) => `${String(c.name)} of ${town(s, c)} has come a long road with traders of his people, ${agoText(c)} after your command in ${provN(s, c)} ended, to take his leave of you as it should have been taken.` },
  // a late parting from a man who will not come: the body says he sends a boy instead
  { ok: (s, c) => !exiled(s) && !!Number(c.late) && !cameLate(s, c), text: (s, c) => `Your command in ${provN(s, c)} ended ${agoText(c)} ago, and there was never an hour for leave-taking.` },
  // R501: the governor condemned and sent away: the late parting, where his sentence put him
  { ok: (s, c) => exileVisit(s, c), text: (s, c) => `${String(c.name)} of ${town(s, c)} has come a long road to find you ${exileWhere(s)}. Your command in ${provN(s, c)} ended${agoClause(c)}, and there was never an hour for leave-taking; he would not let ${condemned(s) && !inExileCamp(s) ? "Rome's sentence" : 'the length of it'} stand in the way of one.` },
  { ok: (s, c) => exiled(s) && !exileVisit(s, c) && regard(s, c) >= 0, text: (s, c) => `A letter finds you ${exileWhere(s)}, carried by traders of his people: ${String(c.name)} of ${town(s, c)} has heard ${condemned(s) && !inExileCamp(s) ? 'of your sentence' : 'that you have left Rome'}. Your command in ${provN(s, c)} ended${agoClause(c)}, and there was never an hour for leave-taking.` },
  { ok: (s, c) => exiled(s) && regard(s, c) < 0, text: (s, c) => `Your command in ${provN(s, c)} ended${agoClause(c)}, and there was never an hour for leave-taking. Word of ${String(c.name)} of ${town(s, c)} finds you ${exileWhere(s)}, by a trader's mouth.` },
];
const OPENS: Record<Beat, Opening[]> = { market: MARKET_OPEN, raid: RAID_OPEN, ask: ASK_OPEN };

const askOf = (c: Ctx): (typeof ASKS)[number] => (ASKS as readonly string[]).includes(String(c.ask)) ? (c.ask as (typeof ASKS)[number]) : 'word';
const whoseHouse = (s: GameState): string => (imperialNames(s) ? 'Caesar' : 'the Senate');
const askText = (s: GameState, c: Ctx): string => {
  const a = askOf(c);
  if (a === 'son') return `He asks you to take his son${c.boy ? `, ${String(c.boy)},` : ''} a boy of twelve, into your house, to learn Latin and Roman ways and come home a man Rome knows. The boy's keep and tutors will cost you ${den(ASK.sonCost)}, and he will live under your roof until he is a man.`;
  // the feud reads as the court is (R470): a chief's house among tribes, a rebel lord in a kingdom, a town at odds with a city
  if (a === 'quarrel') {
    const k = kindOf(c);
    if (k === 'kingdom') return `A lord in the hills has defied ${lordOf(s, c)} and steals horses and men from the king's country along your border. He asks you to send a centurion and a cohort to sit on the border for a season and show whose friend ${lordOf(s, c)} is. The soldiers will grumble at the duty.`;
    if (k === 'city') return `A neighbouring town is at odds with ${POWER_DEFS[pid(c)]?.name ?? 'his city'} and lifts its herds along your border. He asks you to send a centurion and a cohort to sit on the border for a season and show whose friend the city is. The soldiers will grumble at the duty.`;
    return `His lord's house is at feud with a neighbouring house that steals horses and men across the valleys. He asks you to send a centurion and a cohort to sit on the border for a season and show whose friend his lord is. The soldiers will grumble at the duty.`;
  }
  return `He asks you to speak for ${people(c)} in Rome: that ${whoseHouse(s)} hear their envoys and count them friends of the Roman people. It will cost you credit with men who think every one of ${people(c)} a raider.`;
};
const grantHint = (s: GameState, c: Ctx): string => {
  const a = askOf(c);
  const cost = a === 'son' ? `−${den(ASK.sonCost)}` : a === 'quarrel' ? `${ranks(s)} loyalty ${sgn(ASK.quarrelLoyalty)}` : `influence ${sgn(ASK.wordInf)}`;
  return fx.join(cost, courtHint(ASK.grantYou, ASK.grantAtt));
};

/** Their regard for you now (0 while they do not know your name). */
const regard = (s: GameState, c: Ctx): number => s.foreign?.[pid(c)]?.you ?? 0;
/** He may become your guest-friend at the parting: regard high enough, and no guest-friend among them yet. */
export const tokenDue = (s: GameState, c: Ctx): boolean => regard(s, c) >= VIC_FRIEND && !s.foreign?.[pid(c)]?.friend;
/** The boy of his your house took in, if he is under your roof now (sflags.vicBoy). */
function sonOfHis(s: GameState, c: Ctx): Exterus | undefined {
  const x = s.sflags.vicBoy ? s.exteri?.[s.sflags.vicBoy] : undefined;
  return x && x.at === 'house' && x.power === pid(c) && x.of === exterKey(pid(c), String(c.name)) ? x : undefined;
}
/** Whom else he greets there: your guest-friend among his people, unless that is his own father, who is at home (R701b). */
const rememberTo = (s: GameState, c: Ctx): string => {
  const f = s.foreign?.[pid(c)]?.friend;
  return !f || f === String(c.name) ? '' : c.tie === 'son' && f === ofName(c) ? ', and takes your greeting home to his father' : ` and to ${f}`;
};
/** How he sees you off: to the last milestone, or (a late parting) out to the gate. */
const seeOff = (c: Ctx): string => (Number(c.late) ? 'walks out with you to the gate' : 'rides with you to the last milestone');
/** The parting in exile (R501): a visit to the town of your exile, a letter to your island, or a trader's word. */
const exileBody = (s: GameState, c: Ctx): string => {
  const y = regard(s, c);
  const kid = sonOfHis(s, c);
  const boy = Number(c.hostage) ? ' The boy you took as a hostage went home to his people when your command ended.' : '';
  const son = kid ? ` His son ${kid.name} is still in your house in Rome, and he asks you to be a father to the boy until he is a man, exile or no exile.` : '';
  if (exileVisit(s, c)) {
    if (isHouseFriend(s, pid(c), String(c.name))) return `He stays a day and a night with you and embraces you at the parting, as old friends part: the half of the token your houses keep says the rest. Rome's sentence, he says, is Rome's business, not his.${boy}${son}`;
    if (tokenDue(s, c)) return `He stays a day and a night with you, and before he goes asks why your houses have never broken a token between them. He takes from his belt a little bronze token, two hands clasped, and holds it out to be broken between you: a man in exile, he says, has need of friends.${boy}${son}`;
    return `He stays a day and a night with you, embraces you at the parting, and asks to be remembered to your house${rememberTo(s, c)}.${boy}${son}`;
  }
  if (y >= 0) {
    if (tokenDue(s, c)) return `He sends with it half of a little bronze token, two hands clasped, and asks you to keep it: when Rome lets you go home, his house and yours will know each other by it.${boy}${son}`;
    return `You were a fair neighbour, he writes; he is sorry for your fortune, sends his greeting, and asks to be remembered.${boy}${son}`;
  }
  return `He does not write. ${kindOf(c) === 'tribes' ? `The young men of ${people(c)}` : `The men of ${homeOf(c)} who ride on the border`} remember the governor of ${provN(s, c)}, the trader says, and they have heard where Rome has sent him.${boy}${son}`;
};
const partBody = (s: GameState, c: Ctx): string => {
  if (exiled(s)) return exileBody(s, c);
  const y = regard(s, c);
  // the late opening has named him already: the body does not name him twice
  const late = cameLate(s, c);
  const him = late ? 'He' : `${String(c.name)} of ${town(s, c)}`;
  const boy = Number(c.hostage) ? (y < 0 ? ' The boy you took as a hostage goes home with the messenger.' : ' The boy you took as a hostage rides home beside him.') : '';
  const kid = sonOfHis(s, c);
  const son = kid ? ` His son ${kid.name} stays in your house to finish his Latin, and he asks you to be a father to the boy until he is a man.` : '';
  const f = s.foreign?.[pid(c)];
  // old friends part as old friends: the house's guest-friend, a man it knew, or his son or kinsman
  if (c.tie && y >= 0) {
    if (isHouseFriend(s, pid(c), String(c.name))) return `${him}, ${tieWho(s, c)}, ${seeOff(c)} and embraces you at the parting, as old friends part: the half of the token your houses keep says the rest, and the next governor, he says, will have to earn what you were given.${boy}${son}`;
    if (tokenDue(s, c)) return `${him}, ${tieWho(s, c)}, ${seeOff(c)}, and at the parting asks why your houses have never broken a token between them. He takes from his belt a little bronze token, two hands clasped, and holds it out to be broken between you.${boy}${son}`;
    return `${him}, ${tieWho(s, c)}, ${seeOff(c)} and embraces you at the parting, as old friends part, and asks to be remembered to your house${rememberTo(s, c)}.${boy}${son}`;
  }
  if (y >= 0 && f?.friend === String(c.name)) return `${him}, your guest-friend, ${seeOff(c)} and embraces you at the parting: the next governor, he says, will have to earn what you were given.${boy}${son}`;
  if (y >= VIC_FRIEND && f?.friend) return `${him} ${seeOff(c)}, and asks to be remembered to your guest-friend among ${people(c)}, ${f.friend}.${boy}${son}`;
  if (y >= VIC_FRIEND) return `${him} ${seeOff(c)}. At the parting he takes from his belt a little bronze token, two hands clasped, the sign of guest-friendship that his people and yours both know, and holds it out to be broken between you.${boy}${son}`;
  if (y >= 0) return `${late ? 'He takes his leave of you' : `${him} comes to see you off`}, correct and cool. You were a fair neighbour, he says; the next governor may be worse.${boy}${son}`;
  return `${String(c.name)} of ${town(s, c)} does not come himself. A boy brings his message: ${kindOf(c) === 'tribes' ? `the young men of ${people(c)}` : `the men of ${homeOf(c)} who ride on the border`} remember the governor of ${provN(s, c)}, and ${sea(c) ? 'the sea' : 'the border'} is not wide.${boy}${son}`;
};

const EV: Record<string, EventDef> = {
  vicinus_market: {
    id: 'vicinus_market', image: '⚖',
    title: (s, c) => (sea(c) ? 'A Market at the Harbour' : river(s, c) ? 'A Market on the River' : 'A Market on the Border'),
    valid: (s, c) => live(s, c),
    text: (s, c) => `${openingText(MARKET_OPEN, s, c)}\n\nSome governors let their neighbours in by day, unarmed, under guard and paying toll; some trust a friendly people to trade deep in the province with no guard at all. A market feeds a province and binds a people, and it also shows them where the forts are.`,
    options: [
      { label: 'A market under guard, by day, with a toll.',
        hint: () => fx.join(`The treasury +${den(MARKET.toll)}`, `the province's prosperity ${sgn(MARKET.guardProsp)}`, courtHint(MARKET.guardYou, MARKET.guardAtt)),
        effect: (s, c) => {
          s.world.treasury += MARKET.toll;
          log(s, `${cap1(people(c))} come to trade ${bank(s, c)} in ${provN(s, c)} on fixed days, unarmed and under guard, and pay the toll.`, 'world');
          note(s, c, `was granted a market under guard, with a toll, in ${provN(s, c)}`);
          return fx.join('The market opens on the day you fix, with your soldiers at the gate and the customs men at their tables. They grumble at the toll and pay it', `the treasury +${den(MARKET.toll)}`, province(s, c, 'prosperity', MARKET.guardProsp), court(s, c, MARKET.guardYou, MARKET.guardAtt));
        } },
      { label: 'Open the border to their traders freely.',
        hint: (s, c) => fx.join(`The province's prosperity ${sgn(MARKET.openProsp)}`, courtHint(MARKET.openYou, MARKET.openAtt), `but a ${pct(openRisk(s, c))} chance raiders come in with the traders (the province's regard ${sgn(MARKET.openRiskRep)}, its unrest ${sgn(MARKET.openRiskUnrest)})${riskNote(s, c)}`),
        effect: (s, c) => {
          const bad = fx.roll(s, openRisk(s, c));
          log(s, `${cap1(people(c))} trade freely in ${provN(s, c)}, by the governor's leave.`, 'world');
          note(s, c, `was granted an open border for his people's traders in ${provN(s, c)}`);
          const head = fx.join('Their traders come and go as they please, and the towns of the province fill with cattle, hides and strangers', province(s, c, 'prosperity', MARKET.openProsp), court(s, c, MARKET.openYou, MARKET.openAtt));
          return bad
            ? fx.join(head, 'Some of the strangers were not traders: a farm is robbed by men who knew the road', province(s, c, 'rep', MARKET.openRiskRep), province(s, c, 'unrest', MARKET.openRiskUnrest))
            : fx.join(head, 'No one comes with them who should not');
        } },
      { label: 'Refuse: the border is the border.',
        hint: () => fx.join(courtHint(MARKET.shutYou, MARKET.shutAtt), `the province's regard ${sgn(MARKET.shutRep)} (its towns want no strangers)`),
        effect: (s, c) => {
          log(s, `The governor of ${provN(s, c)} refuses ${people(c)} a market.`, 'world');
          note(s, c, `was refused a market in ${provN(s, c)}`);
          return fx.join('You tell him the border stays shut. The townsmen of the province are glad of it; his kinsmen ride home in silence', court(s, c, MARKET.shutYou, MARKET.shutAtt), province(s, c, 'rep', MARKET.shutRep));
        } },
    ],
  },
  vicinus_raid: {
    id: 'vicinus_raid', image: '🔥',
    title: (_s, c) => (kindOf(c) === 'tribes' ? 'The Young Men' : kindOf(c) === 'city' ? (sea(c) ? 'Outlaws from Across the Sea' : 'Outlaws Across the Border') : 'A Border Lord\'s Riders'),
    valid: (s, c) => live(s, c),
    text: (s, c) => `${openingText(RAID_OPEN, s, c)}\n\nHe offers cattle for the farms that were burned. A governor may take them, ask for a hostage to keep the peace, or go after the raiders himself${s.year >= 47 ? '; Claudius called Corbulo back across the Rhine for that, and Corbulo said only: "Happy the Roman generals of old."' : '.'}`,
    options: [
      { label: 'Take his cattle for the burned farms.',
        hint: () => fx.join(`The province's regard ${sgn(RAID.payRep)}`, `its prosperity ${sgn(RAID.payProsp)}`, courtHint(RAID.payYou, RAID.payAtt)),
        effect: (s, c) => {
          log(s, `${cap1(people(c))} pay for a raid on ${provN(s, c)} in cattle, as the governor asked.`, 'world');
          note(s, c, `paid in cattle for ${kindOf(c) === 'tribes' ? 'his young men\'s' : kindOf(c) === 'city' ? 'the outlaws\'' : 'a border lord\'s'} raid on ${provN(s, c)}`);
          return fx.join(`The cattle are driven in and shared among the burned farms, and ${kindOf(c) === 'tribes' ? 'the young men are beaten by their own fathers' : kindOf(c) === 'city' ? 'the council outlaws the men who did it' : `the border lord answers for it to ${lordOf(s, c)}`}`, province(s, c, 'rep', RAID.payRep), province(s, c, 'prosperity', RAID.payProsp), court(s, c, RAID.payYou, RAID.payAtt));
        } },
      { label: 'Demand a boy of a noble house as a hostage.',
        hint: () => fx.join(`Dignitas +${RAID.hostDig}`, courtHint(RAID.hostYou, RAID.hostAtt), 'a boy of their nobles lives in your household until the command ends'),
        effect: (s, c) => {
          s.flags.vicHostage = 1;
          log(s, `${cap1(people(c))} give a boy of a noble house to the governor of ${provN(s, c)} as a hostage.`, 'world');
          note(s, c, `gave a boy of a noble house as a hostage for the raids on ${provN(s, c)}`);
          // the hostage is a record of his own while he lives in your household (sflags.vicHost), and goes home after
          const hn = freshName(s, pid(c), [String(c.name)]);
          if (hn) { knowExterus(s, pid(c), hn, 'hostage', { born: s.year - 12, at: 'house', note: `was given to you as a hostage for his people's raids on ${provN(s, c)}` }); s.sflags.vicHost = exterKey(pid(c), hn); }
          return fx.join(`A boy of twelve${hn ? `, ${hn},` : ''} comes in with his tutor and a pony, and lives in your household; the raids stop. His people resent it, and fear Rome a little more`, fx.dignitas(s, RAID.hostDig), court(s, c, RAID.hostYou, RAID.hostAtt));
        } },
      // raiders who came by sea are caught on the shore before they sail (R470): no frontier is crossed, so no recall
      { label: 'Cross the border after the raiders.',
        labelFn: (_s, c) => (sea(c) ? 'Catch the raiders on the shore before they sail.' : 'Cross the border after the raiders.'),
        hint: (s, c) => fx.join(`Martial check (${pct(strikeOdds(s))}): you catch them (dignitas +${RAID.winDig}, ${ranks(s)} loyalty ${sgn(RAID.winLoyalty)}, ${courtHint(RAID.winYou, RAID.winAtt)}${recallOdds(s) && !sea(c) ? `; then a ${pct(recallOdds(s))} chance Caesar calls you back across the border${s.year >= 47 ? ', as Claudius called Corbulo' : ''}: Caesar's opinion ${sgn(RAID.recallOp)}` : ''})`, `or ${sea(c) ? 'they get away to their ships' : 'they lead you into the woods'} (dignitas ${sgn(RAID.failDig)}, ${ranks(s)} loyalty ${sgn(RAID.failLoyalty)}, the province's prosperity ${sgn(RAID.failProsp)}, ${courtHint(RAID.failYou)})`),
        effect: (s, c) => {
          if (sea(c)) {
            if (fx.roll(s, strikeOdds(s))) {
              log(s, `The governor of ${provN(s, c)} catches the ${raiders(c)} who raided his province on the shore, before they can sail.`, 'world');
              note(s, c, 'saw your horsemen catch his people\'s raiders on the shore');
              return fx.join(`Your horsemen ride all night and catch the raiders on the beach, driving the cattle into their boats. The survivors are sold, and ${lordOf(s, c)} ${lordVerb(s, c, 'sends', 'send')} to ask for peace`, fx.dignitas(s, RAID.winDig), loyalty(s, RAID.winLoyalty), court(s, c, RAID.winYou, RAID.winAtt));
            }
            log(s, `${cap1(raiders(c))} get away to their ships before the governor of ${provN(s, c)}'s men can reach the shore.`, 'world');
            note(s, c, `saw ${hisRaiders(c)} get away from your horsemen to their ships`);
            return fx.join('The raiders know the coves and you do not. Their boats are standing out to sea when your column reaches the shore, and an ambush in the dunes sends it home with its wounded and without the cattle', fx.dignitas(s, RAID.failDig), loyalty(s, RAID.failLoyalty), province(s, c, 'prosperity', RAID.failProsp), court(s, c, RAID.failYou));
          }
          if (fx.roll(s, strikeOdds(s))) {
            const pr = recallOdds(s) ? reigningPrinceps(s) : undefined;
            const back = !!pr && fx.roll(s, RAID.recall);
            if (back && pr) addOpinion(pr, RAID.recallOp, 'a raid across the border');
            log(s, `The governor of ${provN(s, c)} crosses the border and catches the ${raiders(c)} who raided his province.`, 'world');
            note(s, c, `saw your horsemen cross the border and catch his people's raiders`);
            const head = fx.join(`Your horsemen cross at first light and catch the raiders at their fires with the cattle still lowing. The survivors are sold, and ${lordOf(s, c)} ${lordVerb(s, c, 'sends', 'send')} to ask for peace`, fx.dignitas(s, RAID.winDig), loyalty(s, RAID.winLoyalty), court(s, c, RAID.winYou, RAID.winAtt));
            return back ? fx.join(head, `A letter from Caesar overtakes you: come back across the border and leave his frontier as you found it. You obey${s.year >= 47 ? ', and say what Corbulo said' : ', and say nothing'}`, `Caesar's opinion ${sgn(RAID.recallOp)}`) : head;
          }
          log(s, `${cap1(raiders(c))} lead the governor of ${provN(s, c)}'s men into an ambush beyond the border.`, 'world');
          note(s, c, `saw ${hisRaiders(c)} ambush your horsemen beyond the border`);
          return fx.join('The raiders know the woods and you do not. Your column is ambushed at a ford and comes home with its wounded and without the cattle', fx.dignitas(s, RAID.failDig), loyalty(s, RAID.failLoyalty), province(s, c, 'prosperity', RAID.failProsp), court(s, c, RAID.failYou));
        } },
      { label: 'Let it pass.',
        hint: () => fx.join(`The province's regard ${sgn(RAID.passRep)} (the farms burned unanswered)`, courtHint(RAID.passYou)),
        effect: (s, c) => { note(s, c, `saw his people's raid on ${provN(s, c)} let pass with a warning`); return fx.join(`You send him away with a warning and nothing else. ${cap1(lordOf(s, c))} ${lordVerb(s, c, 'thinks', 'think')} you a reasonable man; the burned farms think otherwise`, province(s, c, 'rep', RAID.passRep), court(s, c, RAID.passYou)); } },
    ],
  },
  vicinus_ask: {
    id: 'vicinus_ask', image: '🤝',
    title: () => 'His Own Hour',
    valid: (s, c) => live(s, c),
    text: (s, c) => `${openingText(ASK_OPEN, s, c)}\n\n${askText(s, c)}`,
    options: [
      { label: 'Grant what he asks.',
        blocked: (s, c) => (askOf(c) === 'son' && s.player.money < ASK.sonCost ? 'You cannot afford the boy\'s keep.' : null),
        hint: (s, c) => grantHint(s, c),
        effect: (s, c) => {
          const a = askOf(c);
          const cost = a === 'son' ? fx.money(s, -ASK.sonCost) : a === 'quarrel' ? loyalty(s, ASK.quarrelLoyalty) : fx.influence(s, ASK.wordInf);
          const what = a === 'son' ? `The boy${c.boy ? `, ${String(c.boy)},` : ''} comes to your house with a bundle and a hunting knife, and is set to his Latin` : a === 'quarrel' ? 'A centurion and his cohort camp on the border for a season, and the horse-thieves find other valleys' : `You write to Rome for ${people(c)}, and men who owe you favours are asked to remember them`;
          log(s, `The governor of ${provN(s, c)} does a favour for ${String(c.name)} of ${people(c)}.`, 'world');
          if (a === 'son' && c.boy) {
            // the boy is a record of his own, under your roof until he is a man (sflags.vicBoy, kept from heir to heir)
            note(s, c, `gave his son ${String(c.boy)} to your house to raise`);
            knowExterus(s, pid(c), String(c.boy), 'boy', { born: s.year - 12, of: exterKey(pid(c), String(c.name)), at: 'house', note: `came to your house at twelve, the son of ${String(c.name)}, to learn Latin` });
            s.sflags.vicBoy = exterKey(pid(c), String(c.boy));
            delete s.flags.vicBoyStage; delete s.flags.vicBoyKept;
          } else note(s, c, a === 'quarrel' ? 'asked for a cohort on his lord\'s border, and had it' : 'asked you to speak for his people in Rome, and you did');
          return fx.join(what, cost, court(s, c, ASK.grantYou, ASK.grantAtt));
        } },
      { label: 'Put him off: that is for the next governor.',
        hint: () => courtHint(ASK.offYou),
        effect: (s, c) => { note(s, c, 'asked a favour of you, and was put off'); return fx.join('He hears you out, bows, and does not ask again', court(s, c, ASK.offYou)); } },
    ],
  },
  vicinus_farewell: {
    id: 'vicinus_farewell', image: '🤝',
    title: () => 'The Parting',
    valid: (s, c) => !!POWER_DEFS[pid(c)] && powersNow(s).some((d) => d.id === pid(c)) && !atWarWithRome(s, pid(c)),
    text: (s, c) => `${openingText(PART_OPEN, s, c)} ${partBody(s, c)}`,
    options: [
      { label: 'Break the bronze token with him.',
        // in exile, a token sent in a letter is kept, not broken (R501)
        labelFn: (s, c) => (exiled(s) && !exileVisit(s, c) ? 'Keep the half of the token he sent.' : 'Break the bronze token with him.'),
        hidden: (s, c) => !tokenDue(s, c),
        blocked: (s, c) => (tokenDue(s, c) ? null : 'He offers no token.'),
        hint: () => fx.join('He becomes your guest-friend among his people', courtHint(PART.tokenYou)),
        effect: (s, c) => {
          const f = foreignOf(s, pid(c));
          if (!f.friend) f.friend = String(c.name);
          const away = exileWhere(s);
          knowExterus(s, pid(c), String(c.name), 'go', { token: true, note: away ? `broke a guest-token with you in your exile, after your command in ${provN(s, c)}` : `broke a guest-token with you when your command in ${provN(s, c)} ended` });
          log(s, `${String(c.name)} of ${town(s, c)}, ${nobleOf(c)}, is your guest-friend: ${away ? `he sent you half of a bronze token of clasped hands ${away}` : `you broke a bronze token of clasped hands between you when your command in ${provN(s, c)} ended`}.`, 'world');
          return fx.join(away && !exileVisit(s, c) ? `You keep his half of the token with your few things. ${String(c.name)} is your guest-friend among ${people(c)}, and his sons will be your sons' guest-friends` : `You break the token and each keep a hand. ${String(c.name)} is your guest-friend among ${people(c)}, and his sons will be your sons' guest-friends`, court(s, c, PART.tokenYou));
        } },
      { label: 'Leave him a parting gift.',
        labelFn: (s, c) => (!exiled(s) ? 'Leave him a parting gift.' : exileVisit(s, c) ? 'Give him a parting gift.' : 'Send him a parting gift.'),
        blocked: (s) => (s.player.money < PART.gift ? 'You cannot spare it.' : null),
        hint: () => fx.join(`−${den(PART.gift)}`, courtHint(PART.giftYou)),
        effect: (s, c) => { note(s, c, 'parted from you with your gift of a silver cup and a sword'); return fx.join('You send him a silver cup and a good sword, and he sends back his thanks', fx.money(s, -PART.gift), court(s, c, PART.giftYou)); } },
      { label: 'Ride on.',
        labelFn: (s, c) => (!exiled(s) ? 'Ride on.' : exileVisit(s, c) ? 'See him off, and let him go.' : 'Let the letter lie.'),
        hint: () => 'Nothing changes',
        effect: (s, c) => {
          if (exiled(s)) {
            note(s, c, exileVisit(s, c) ? `came to you in your exile, after your command in ${provN(s, c)}, and parted from you there` : `wrote to you in your exile, after your command in ${provN(s, c)}`);
            return exileVisit(s, c) ? 'He rides away in the morning, and you go back to your exile.' : 'The letter goes into the chest with the others from the world you have left.';
          }
          log(s, `The governor of ${provN(s, c)} leaves his province; ${people(c)} watch him go.`, 'world'); note(s, c, `saw you ride on when your command in ${provN(s, c)} ended`); return 'You ride on, and the frontier is someone else\'s now.';
        } },
    ],
  },
  vicinus_boy_latin: {
    id: 'vicinus_boy_latin', image: '📜',
    title: (_s, c) => `${String(c.name)}'s Latin`,
    valid: (s, c) => !!boyRec(s, c) && alive(s),
    text: (s, c) => `${String(c.name)}, the son of ${ofFather(s, c)} of ${people(c)}, has been ${yearsIn(s, c)} in your house. His Latin is the Latin of your grooms and muleteers, salted with oaths that send the women from the room; his tutor wants a rod for him, and he wants a horse.`,
    options: [
      { label: 'Hire him a proper tutor, a Greek of learning.',
        blocked: (s) => (s.player.money < BOY.tutor ? 'You cannot spare it.' : null),
        hint: (s, c) => fx.join(`−${den(BOY.tutor)}`, `${courtHint(BOY.tutorYou)} (${fatherDead(s, c) ? 'his kin hear' : 'his father hears'} that his son writes like a Roman)`),
        effect: (s, c) => { const x = boyRec(s, c); if (x) noteExterus(s, x, 'was given a Greek tutor in your house, and learned to write a good Latin'); return fx.join(`The Greek is hired, the oaths grow rarer, and ${String(c.name)} writes ${fatherDead(s, c) ? 'his mother a letter in Latin that she has read to her by a trader' : 'his father a letter in Latin that his father has read to him by a trader'}`, fx.money(s, -BOY.tutor), court(s, c, BOY.tutorYou)); } },
      { label: 'Let him learn it in the stable and the street.',
        hint: () => 'Nothing changes',
        effect: (s, c) => { const x = boyRec(s, c); if (x) noteExterus(s, x, 'learned his Latin in your stables'); return `${String(c.name)} learns his Latin where he likes, and swears in it beautifully`; } },
    ],
  },
  vicinus_boy_quarrel: {
    id: 'vicinus_boy_quarrel', image: '👦',
    title: () => 'A Fight in the Courtyard',
    valid: (s, c) => !!boyRec(s, c) && alive(s) && !!s.people[String(c.son)]?.alive,
    text: (s, c) => `${String(c.name)} and your son ${s.people[String(c.son)]?.praenomen ?? ''} have fought in the courtyard, over a horse or the honour of their peoples; your son has a split lip, ${String(c.name)} a black eye, and each says the other began it. The household waits to see whose side you take.`,
    options: [
      { label: 'Punish your son: a guest is sacred.',
        hint: (s, c) => { const p = s.people[String(c.son)]; return fx.join(p && p.opinion > -100 ? `${p.praenomen}'s opinion of you ${sgn(Math.max(-100, p.opinion + BOY.sonOpinion) - p.opinion)}` : '', courtHint(BOY.sonYou)); },
        effect: (s, c) => {
          const p = s.people[String(c.son)];
          let op = '';
          if (p) { const o0 = p.opinion; addOpinion(p, BOY.sonOpinion, 'punished for a guest'); if (p.opinion !== o0) op = `${p.praenomen}'s opinion of you ${sgn(p.opinion - o0)} (now ${p.opinion})`; }
          const x = boyRec(s, c); if (x) noteExterus(s, x, 'fought with a son of your house, and was taken as the wronged guest');
          return fx.join(`Your son is beaten and sent to apologise, and ${String(c.name)} tells his father that the Romans keep the law of guests`, op, court(s, c, BOY.sonYou));
        } },
      { label: 'Punish the boy: he lives under your roof and your rules.',
        hint: () => fx.join(`Dignitas +${BOY.boyDig}`, courtHint(BOY.boyYou)),
        effect: (s, c) => { const x = boyRec(s, c); if (x) noteExterus(s, x, 'fought with a son of your house, and was punished for it'); return fx.join(`${String(c.name)} takes his punishment without a word and writes home about it`, fx.dignitas(s, BOY.boyDig), court(s, c, BOY.boyYou)); } },
    ],
  },
  vicinus_boy_fever: {
    id: 'vicinus_boy_fever', image: '🤒',
    title: (_s, c) => `${String(c.name)} Has the Fever`,
    valid: (s, c) => !!boyRec(s, c) && alive(s),
    text: (s, c) => `${s.month >= 5 && s.month <= 9 ? `The fever of the Roman summer has found ${String(c.name)}, who grew up where the air is clean, and men of his country die of it.` : s.month >= 10 || s.month <= 1 ? `The winter coughs of the city have found ${String(c.name)}, who never knew a damp wall or a crowded street, and it has gone to his chest. He burns all night.` : `A spring fever has found ${String(c.name)}, who grew up where the air is clean, and men of his country die of such things in Rome.`} ${fatherDead(s, c) ? `He asks in his sleep for his father, who is dead.` : `He asks for ${fatherOf(s, c)} in his sleep.`}`,
    options: [
      { label: 'Send for the best physician in Rome, whatever he costs.',
        blocked: (s) => (s.player.money < BOY.doctor ? 'You cannot afford him.' : null),
        hint: () => fx.join(`−${den(BOY.doctor)}`, 'he recovers', courtHint(BOY.doctorYou)),
        effect: (s, c) => { const x = boyRec(s, c); if (x) noteExterus(s, x, 'had the Roman fever, and your physician saved him'); return fx.join(`The Greek bleeds him, starves him and sits by him for nine nights, and ${String(c.name)} lives`, fx.money(s, -BOY.doctor), court(s, c, BOY.doctorYou)); } },
      { label: 'Trust to your household\'s care and the gods.',
        hint: () => `${pct(BOY.careOdds)}: he recovers (nothing changes); ${pct(1 - BOY.careOdds)}: he dies (${courtHint(BOY.deathYou)})`,
        effect: (s, c) => {
          if (fx.roll(s, BOY.careOdds)) { const x = boyRec(s, c); if (x) noteExterus(s, x, 'had the Roman fever, and lived'); return `Your household nurses him, and the fever breaks on the seventh night`; }
          const x = boyRec(s, c);
          if (x) knowExterus(s, x.power, x.name, x.role, { at: 'dead', note: 'died of the Roman fever in your house' });
          clearBoy(s);
          log(s, `${String(c.name)}, the son of ${ofFather(s, c)} of ${people(c)}, dies of fever in your house.`, 'bad');
          return fx.join(`The fever does not break. ${String(c.name)} is burned on a pyre by the Tiber, and his ashes go home in an urn`, court(s, c, BOY.deathYou));
        } },
    ],
  },
  vicinus_boy_home: {
    id: 'vicinus_boy_home', image: '🐎',
    title: (_s, c) => `${String(c.name)} Goes Home`,
    valid: (s, c) => !!boyRec(s, c) && alive(s) && standing(s, pid(c)),
    text: (s, c) => `${openingText(BOY_HOME_OPEN, s, c)} ${cap1(yearsIn(s, c))} in your house have made him half a Roman, and his people will want to see which half came home.`,
    options: [
      { label: 'Send him home with gifts: a horse, a sword and books.',
        blocked: (s) => (s.player.money < BOY.giftCost ? 'You cannot spare it.' : null),
        hint: () => fx.join(`−${den(BOY.giftCost)}`, courtHint(BOY.giftYou)),
        effect: (s, c) => { const r = court(s, c, BOY.giftYou); sendHome(s, c, 'went home a man, with your gifts'); return fx.join(`${String(c.name)} rides away on your horse with your sword at his side, and turns twice in the saddle to wave`, fx.money(s, -BOY.giftCost), r); } },
      { label: 'Ask his father to keep his young men on their own side of the border.',
        labelFn: (s, c) => keepHome(c, fatherDead(s, c)),
        hint: () => courtHint(BOY.askYou, BOY.askAtt),
        effect: (s, c) => { const dead = fatherDead(s, c); const r = court(s, c, BOY.askYou, BOY.askAtt); sendHome(s, c, dead ? 'went home a man, carrying your word to his kinsmen' : 'went home a man, carrying your word to his father'); return fx.join(`${String(c.name)} carries your words home, and ${dead ? 'his kinsmen swear' : 'his father swears'} to them; a friend who asks is a little less a friend`, r); } },
      { label: 'Keep him two more years: he is not finished.',
        hidden: (s) => !!s.flags.vicBoyKept,
        blocked: (s) => (s.flags.vicBoyKept ? 'He has been kept two years already.' : null),
        hint: () => `${courtHint(BOY.keepYou)}; he goes home at ${VIC_BOY_HOME + 2}`,
        effect: (s, c) => { s.flags.vicBoyKept = 1; const x = boyRec(s, c); if (x) noteExterus(s, x, 'was kept two more years in your house'); return fx.join(fatherDead(s, c) ? 'His father\'s kinsmen ride home without him' : `${fatherOf(s, c)}'s kinsmen ride home without him`, court(s, c, BOY.keepYou)); } },
    ],
  },
  vicinus_token: {
    id: 'vicinus_token', image: '🤝',
    title: () => 'The Other Half of the Token',
    valid: (s, c) => backLive(s, c),
    text: (s, c) => `${openingText(TOKEN_OPEN, s, c)}\n\n${tokenAskText(s, c)}`,
    options: [
      { label: 'Honour the token: grant what he asks.',
        blocked: (s, c) => (tokenAsk(c) === 'loan' && s.player.money < TOKEN.loan ? 'You cannot spare the sum.' : null),
        hint: (_s, c) => tokenGrantHint(c),
        effect: (s, c) => {
          const a = tokenAsk(c);
          const x = backRec(s, c);
          if (x) noteExterus(s, x, a === 'hearing' ? 'came back with the other half of the token, and you had his people heard' : a === 'brother' ? 'came back with the other half of the token, and you found his brother a place' : 'came back with the other half of the token, and you lent him what he asked');
          log(s, `${String(c.name)} of ${people(c)} comes to your house with the other half of the token, and is given what he asks.`, 'good');
          if (a === 'loan') return fx.join('You count out the silver yourself, and he goes home to buy back his pastures', fx.money(s, -TOKEN.loan), court(s, c, TOKEN.loanYou));
          if (a === 'brother') return fx.join(ridesWithRome(s, c) ? 'You write the letter, and his brother rides with Rome\'s horse before the year is out' : 'You write the letter, and his brother rides in a Roman commander\'s company before the year is out', fx.influence(s, TOKEN.brotherInf), court(s, c, TOKEN.grantYou));
          return fx.join(`You speak for his people, and their envoys are heard by ${whoseHouse(s)}`, fx.influence(s, TOKEN.hearingInf), court(s, c, TOKEN.grantYou, TOKEN.hearingAtt));
        } },
      { label: 'Welcome him as a guest-friend, and grant nothing.',
        blocked: (s) => (s.player.money < TOKEN.welcome ? 'You cannot spare it.' : null),
        hint: () => fx.join(`−${den(TOKEN.welcome)}`, courtHint(TOKEN.welcomeYou)),
        effect: (s, c) => { const x = backRec(s, c); if (x) noteExterus(s, x, 'came back with the other half of the token, and was feasted and sent home with nothing'); return fx.join('He dines in your house and sleeps in your best room, and goes home with a gift and without what he came for', fx.money(s, -TOKEN.welcome), court(s, c, TOKEN.welcomeYou)); } },
      { label: 'Turn him away.',
        hint: (s, c) => fx.join(courtHint(TOKEN.refuseYou), isBoy(s, c) ? 'he is no friend of your house after this' : 'the token is void', isHouseFriend(s, pid(c), String(c.name)) ? 'and he is no longer your guest-friend' : ''),
        effect: (s, c) => {
          const x = backRec(s, c);
          if (x) { delete x.token; noteExterus(s, x, 'came back with the other half of the token, and was turned away'); }
          const f = foreignOf(s, pid(c));
          const lost = isHouseFriend(s, pid(c), String(c.name));
          if (lost) delete f.friend;
          log(s, `${String(c.name)} of ${people(c)} is turned away from your door with the other half of the token.`, 'world');
          return fx.join('Your steward hands back his half of the token at the door', court(s, c, TOKEN.refuseYou), lost ? `${String(c.name)} is no longer your guest-friend` : '');
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
