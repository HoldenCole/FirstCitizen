// A life for the freedman (background 'libertus'): a year of his own from the morning of the cap and the rod, a patron
// with a will, a promise and a grudge, the one of his own who is still a slave, the tomb he builds for people who will
// not ask him to dinner, and a son who may stand for what he cannot. What the law shuts to him is libertusState.ts.
//
// The models: Horace's father, who took his son to school himself (Satires 1.6.71-88); the tombs of the Via Appia, and
// the baker Eurysaces', made of kneading-bins; Trimalchio's friends (Petronius 38, 57, 71, 74); the great man's table
// with two kinds of wine (Pliny, Letters 2.6; Juvenal 5); the days of work sworn to a patron (Digest 38.1); the charge of
// ingratitude after AD 4 (Digest 40.9.30; Suetonius, Claudius 25; Tacitus, Annals 13.26-27); the masters of the ward in
// their bordered togas (Livy 34.7.2); the seviri Augustales of the towns, not of Rome.
//
// The scenes run in the story's own order, one a month at most, and give way to anything already waiting. No dice but
// the options'.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { DECISIONS } from './decisions';
import { absMonth } from './courts';
import { isWard } from './childState';
import { makePerson } from './newgame';
import { recordDowry } from './dowryState';
import { grantCitizenship } from './citizenState';
import { femaleName } from '../data/names';
import { TALK } from './togaDay';
import { OFFICES } from '../data/offices';
import { addOpinion, age, fullName, log, netWorth, player, sgn, shortName, yearLabel } from './util';
import { freedHouse, isFreedman, isFreedSon, isLatin, mindOf, NO_OFFICE, patronOf, urbanTribe } from './libertusState';
import * as fx from './effects';
import { waits } from './primordiaState';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const n0 = (n: number) => n.toLocaleString('en-US');
const pick = <T>(xs: readonly T[], n: number): T => xs[((n % xs.length) + xs.length) % xs.length];
const seed = (s: GameState): number => [...player(s).nomen, ...(player(s).cognomen ?? '')].reduce((a, c) => a + c.charCodeAt(0), s.seed % 97);

/** The effects (the hints read these). */
export const LIB = {
  gap: 7, callGap: 15, nobody: 200, motherEase: -6, wifePop: 1, girlStress: 3,
  oath: 8, oathDays: 20, fewDays: 10, haggleFail: -6, buyOff: 150, buyOffOp: 3,
  promise: 25, promiseWork: 6, promiseWorkOff: 0.75, promiseAsk: -2, demand: -8,
  swallow: 4, swallowOp: 4, jestInf: 3, jestPop: 2, jestFail: -5, leaveDig: 2, leaveOp: -8,
  loan: 1_500, loanBack: 600, loanOp: 6, stall: 200, stallWin: 700, clubCost: 100, clubInf: 2, clubPop: 3,
  bathDig: 2, bathStress: 3, bathPop: 2, bathCost: 30,
  voteOp: 5, votePop: 2, voteOwnOp: -6, ticketMoney: 60, ticketDig: 1,
  tombPlot: 60, tombBig: 300, tombPlan: -4, tomb: 6_000, tombDig: 8, tombPrestige: 5, stoneCost: 500, stoneDig: 4, stonePop: 4, stonePrestige: 3,
  youngGift: 80, youngOp: 15, youngCold: -10, youngDig: 1,
  service: 4, serviceOp: 6, sendCost: 80, sendOp: 1, refuseOp: -12,
  schoolCost: 600, schoolDig: 2, schoolOp: 10, schoolCheap: 100, schoolSlave: 250,
  censusDig: 6, censusPop: 4, censusGift: 2_000,
  fleetPop: 6, fleetDig: 4, fleetHealth: -8, fleetPay: 300, fleetStay: -3,
  heirGift: 200, heirOp: 15, heirCold: -10,
  sorryOp: 20, sorryStress: 8, fightOdds: 0.55, fightFine: 0.25, fightDig: 4, gone: -6,
  masterCost: 400, masterPop: 8, masterInf: 3, masterDig: 3, sevirCost: 1_200, sevirDig: 8, sevirPop: 5, sevirInf: 4,
  runDig: 4, runPop: 6, runCost: 1_000, runHome: 3,
  horaceDig: 6, horacePop: 5, horaceOpt: -3, hideOdds: 0.5, hideInf: 3, hideDig: -6, askOp: 10, askInf: 6,
  seatDig: 5, seatStress: -8, seatInf: 5, visit: 10,
} as const;

const PATRONUS = (s: GameState): Person => patronOf(s)!;
const pname = (s: GameState): string => { const p = patronOf(s); return p ? shortName(p) : 'your patron'; };
const regard = (s: GameState, d: number, why: string): string => { const p = patronOf(s); if (!p) return ''; addOpinion(p, d, why); return `${shortName(p)}'s opinion ${sgn(d)}`; };
const grudge = (s: GameState): void => { s.flags.libGrudge = (s.flags.libGrudge ?? 0) + 1; };
const ownName = (s: GameState): string => player(s).cognomen ?? player(s).nomen;
const by = (s: GameState, a: string, g: string, o: string): string => ({ avarus: a, gloriosus: g, senex: o })[mindOf(s)];
const free = (s: GameState): boolean => { const pc = player(s); return !s.gameOver && pc.alive && !pc.exiled && s.player.inRome && !isWard(s) && !s.player.soldier && !s.player.command && !s.player.staffPost; };
const mine = (s: GameState): boolean => free(s) && isFreedman(s);
const withPatron = (s: GameState): boolean => mine(s) && !!patronOf(s);
const need = (s: GameState, n: number): string | null => (s.player.money < n ? `You need ${n0(n)} denarii.` : null);
const year = (s: GameState): string => (s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`);
const chronicle = (s: GameState, t: string): void => { s.player.houseHistory.push(`${year(s)}: ${t}`); };

// —— the one still in slavery ——
type Kin = 'mater' | 'uxor' | 'filia';
const KIN: Record<Kin, { is: string; short: string; names: readonly string[]; price: number }> = {
  mater: { is: 'your mother', short: 'Your mother', names: ['Chreste', 'Prima', 'Helena'], price: 400 },
  uxor: { is: 'the woman you call your wife', short: 'Your wife', names: ['Arethusa', 'Thallusa', 'Fortunata'], price: 600 },
  filia: { is: 'your little girl', short: 'Your daughter', names: ['Spes', 'Successa', 'Nebris'], price: 300 },
};
const kin = (s: GameState): Kin | undefined => (s.sflags.libKin && s.sflags.libKin in KIN ? (s.sflags.libKin as Kin) : undefined);
/** One of his own is still the property of his patron's house. */
export const stillSlave = (s: GameState): boolean => isFreedman(s) && !!kin(s) && !s.sflags.libKinId && !s.sflags.libKinEnd && !!(patronOf(s) || s.sflags.libOwner);
/** Her name is fixed when he first says who she is: his heir has other names of his own. */
export const kinName = (s: GameState): string => s.sflags.libKinName ?? pick(KIN[kin(s)!].names, seed(s));
/** Where she is a slave now: "in Varro's house", until she is given, sold or left to somebody (engine/libertusKin.ts). */
export const kinWhere = (s: GameState): string => s.sflags.libOwner ?? `in ${pname(s)}'s house`;
/** What the patron asks for her now: a promise kept halves it, a promise broken puts half as much again on it. */
export function kinPrice(s: GameState): number {
  const k = kin(s); if (!k) return 0;
  const p = s.flags.libPromise ?? 0;
  return Math.round((KIN[k].price * (mindOf(s) === 'avarus' ? 1.25 : 1) * (s.flags.libWork ? LIB.promiseWorkOff : 1) * (p === 2 ? 0.5 : p === 3 ? 1.5 : 1) * ((s.flags.libKinPct ?? 100) / 100)) / 10) * 10;
}
/** He buys her and frees her the same day: she comes into the house as a freedwoman, with the same name as his. */
export function buyKin(s: GameState): string {
  const k = kin(s)!, cost = kinPrice(s), where = s.sflags.libOwner;
  s.flags.libKinPaid = cost;
  const tail = freeKin(s), paid = fx.money(s, -cost);
  return fx.join(`${where ? 'You count it out for them, twice over, since they want it counted twice, and the bill of sale is pushed across to you' : `You count it out on ${pname(s)}'s table, and he pushes the bill of sale across to you`}. For the length of one street you own ${KIN[k].is}. Then you say the words. ${tail}`, paid);
}
/** She comes into the house as a freedwoman with his own name. The answer is what she says. */
export function freeKin(s: GameState): string {
  const k = kin(s)!, pc = player(s), name = kinName(s), a = age(s, pc);
  const p = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: 0, nomen: femaleName(pc.nomen), cognomen: name, opinion: 85, ambition: 0.2, faction: pc.faction });
  const old = k === 'mater' ? a + 19 : k === 'uxor' ? Math.max(18, a - 3) : 5 + Math.floor((s.stats.monthsPlayed ?? 0) / 12);
  const y = s.year - old; p.birthYear = y <= 0 && s.year > 0 ? y - 1 : y; p.birthMonth = 0;
  s.flags[`freed_${p.id}`] = 1; s.sflags.libKinId = p.id;
  s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
  if (k === 'mater') { pc.motherId = p.id; p.childrenIds.push(pc.id); }
  if (k === 'filia') { p.fatherId = pc.id; pc.childrenIds.push(p.id); }
  if (k === 'uxor' && !pc.spouseId) { pc.spouseId = p.id; p.spouseId = pc.id; s.flags[`wed_${p.id}`] = s.year * 12 + s.month; recordDowry(s, p.id, 0); }
  s.flags.libKinFree = absMonth(s);
  const tail = k === 'mater' ? 'She says that you are thin'
    : k === 'uxor' ? (pc.spouseId === p.id ? 'She is your wife in law now, and any child she bears from today is born free' : 'You have a wife already, and she knows it. She takes a room in the next street, and is civil to you')
      : 'She asks whose she is now. You tell her: her own. She thinks about that';
  chronicle(s, `${fullName(pc)} bought ${k === 'uxor' ? `${name}, the woman he called his wife,` : `his ${k === 'mater' ? 'mother' : 'daughter'}, ${name},`} out of slavery, and set her free.`);
  log(s, `${fullName(p)}, ${KIN[k].is}, is free.`, 'family');
  return tail;
}

// —— when each scene comes ——
/** The first year, in order: the scene, and the month of the life it may come from. */
export const FIRST_YEAR: readonly (readonly [string, number])[] = [
  ['lib_iusiurandum', 1], ['lib_pretium', 2], ['lib_cena', 3], ['lib_negotium', 4], ['lib_balneum', 6], ['lib_tessera', 7], ['lib_sepulcrum', 8], ['lib_iuvenis', 10], ['lib_annus', 12],
];
const seen = (s: GameState, id: string): boolean => s.flags[id] !== undefined;
const sons = (s: GameState): Person[] => player(s).childrenIds.map((id) => s.people[id]).filter((k): k is Person => !!k?.alive && k.gender === 'm' && k.familyId === s.playerFamilyId);
/** The eldest of his sons who was born free. */
const bornFree = (s: GameState): Person | undefined => sons(s).filter((k) => !s.flags[`freed_${k.id}`]).sort((a, b) => age(s, b) - age(s, a))[0];
const freebornKids = (s: GameState): Person[] => player(s).childrenIds.map((id) => s.people[id]).filter((k): k is Person => !!k?.alive && !s.flags[`freed_${k.id}`]);
const schoolboy = (s: GameState): Person | undefined => sons(s).find((k) => age(s, k) >= 7 && age(s, k) <= 12 && !s.flags[`freed_${k.id}`]);
/** A son of his who is standing for office, or has been elected to one. */
const runner = (s: GameState): { p: Person; office: string; won: boolean } | undefined => {
  const run = s.player.kinRun; const kid = run ? sons(s).find((k) => k.id === run.pid) : undefined;
  if (run && kid) return { p: kid, office: run.office, won: false };
  for (const k of sons(s)) { const o = k.offices.find((x) => OFFICES[x.office]); if (o) return { p: k, office: o.office, won: true }; }
  return undefined;
};
/** The road by which a Junian Latin has earned the citizenship, if he has (Gaius 1.29-34; Ulpian, Rules 3). */
export function latinRoad(s: GameState): 'child' | 'watch' | 'mill' | 'patron' | undefined {
  if (!isFreedman(s) || !isLatin(s)) return undefined;
  const pc = player(s);
  if (pc.spouseId && freebornKids(s).some((k) => age(s, k) >= 1)) return 'child';
  if (s.player.postsHeld?.includes('vigil')) return 'watch';
  if (s.year >= 100 && s.player.properties.some((p) => p.type === 'bakery' && s.year - p.boughtYear >= 3)) return 'mill';
  if (age(s, pc) >= 30 && (patronOf(s)?.opinion ?? -100) >= 45) return 'patron';
  return undefined;
}

let uxorNext: ((s: GameState, now: number) => string | { id: string; ctx: Ctx } | undefined) | undefined;
/** libertusUxor.ts reads this file, so it puts its scenes in the calendar from its own side. */
export const setUxor = (f: NonNullable<typeof uxorNext>): void => { uxorNext = f; };
/** He has died without a son, and she has gone with the house to whoever takes it. */
const stillSlaveOf = (s: GameState): boolean => !!kin(s) && !s.sflags.libKinId && !s.sflags.libKinEnd && !s.sflags.libOwner;
/** The oath, and the price of the one he said was his own, come before the story scenes: with those ahead of it the price
 *  waited for a year and more, and the girl he had chosen in the first minute was on no page (R900). */
export function libertusFirst(s: GameState): void {
  if (!isFreedman(s) || s.pending.length || !free(s) || !patronOf(s)) return;
  const now = absMonth(s), next = FIRST_YEAR.slice(0, 2).find(([id, at]) => !seen(s, id) && s.stats.monthsPlayed >= at);
  if (!next || waits(s, next[0]) || (next[0] === 'lib_pretium' && !stillSlave(s))) return;
  s.flags[next[0]] = now; s.flags.libAt = now; s.pending.push({ eventId: next[0], ctx: {} });
}
/** The one of his own who is still a slave, for the page of the house. */
export const enslaved = (s: GameState): { name: string; is: string; where: string; price: number } | undefined => (stillSlave(s) ? { name: kinName(s), is: KIN[kin(s)!].is, where: kinWhere(s), price: kinPrice(s) } : undefined);
export function libertusMonthly(s: GameState): void {
  if (!freedHouse(s) || s.pending.length || !free(s)) return;
  const now = absMonth(s), m = s.stats.monthsPlayed, since = now - (s.flags.libAt ?? -1e6);
  const push = (id: string, ctx: Ctx = {}) => { s.flags[id] = now; s.flags.libAt = now; s.pending.push({ eventId: id, ctx }); };
  if (isFreedSon(s)) return sonMonthly(s, push, since);
  if (!isFreedman(s)) return;
  // the patron is dead: his son has the rights, or there is no one, and the freedman is his own man
  const p = s.people[s.sflags.libPatron ?? ''];
  if (s.sflags.libPatron && !patronOf(s)) {
    const next = (p?.childrenIds ?? []).map((id) => s.people[id]).find((x) => x?.alive && x.gender === 'm' && !x.exiled);
    const dead = p ? shortName(p) : 'your patron';
    if (next) { s.sflags.libPatron = next.id; s.sflags.libMind = mindOf(s) === 'avarus' ? 'gloriosus' : 'avarus'; s.flags.libPromise = s.flags.libPromise === 1 ? 3 : s.flags.libPromise ?? 0; }
    else { if (stillSlaveOf(s)) s.sflags.libOwner = `in the house that was ${dead}'s`; delete s.sflags.libPatron; }
    delete s.flags.libGrudge;
    const n = s.flags.libHeirs = (s.flags.libHeirs ?? 0) + 1;
    return push('lib_heres', { dead, heir: next ? 1 : 0, n });
  }
  for (const [id, at] of FIRST_YEAR) if (!seen(s, id) && m >= at && !waits(s, id)) {
    if (id === 'lib_pretium' && !stillSlave(s)) { s.flags[id] = now; continue; }
    if (['lib_iusiurandum', 'lib_iuvenis', 'lib_annus', 'lib_cena', 'lib_negotium', 'lib_pretium'].includes(id) && !patronOf(s)) { s.flags[id] = now; continue; }
    return push(id);
  }
  const uxor = uxorNext?.(s, now); // the one he calls his wife (engine/libertusUxor.ts)
  if (uxor) return typeof uxor === 'string' ? push(uxor) : push(uxor.id, uxor.ctx);
  const how = latinRoad(s);
  if (how) return push('lib_ius', { how });
  const war = s.year === -217 && s.month >= 6 ? 'classis' : s.year === -90 && s.month >= 2 ? 'cohors' : '';
  if (war && !seen(s, 'lib_delectus') && age(s, player(s)) <= 50) return push('lib_delectus', { war });
  if (!seen(s, 'lib_census') && netWorth(s) >= 100_000 && !s.flags.equestrian && !isLatin(s)) return push('lib_census');
  const run = runner(s);
  if (run && !seen(s, 'lib_candida')) return push('lib_candida', { pid: run.p.id, office: run.office, won: run.won ? 1 : 0 });
  if (since < LIB.gap) return;
  const pt = patronOf(s);
  if (pt && !seen(s, 'lib_ingratus') && s.year >= 4 && pt.opinion <= -20 && (s.flags.libGrudge ?? 0) >= 2) return push('lib_ingratus');
  const boy = schoolboy(s);
  if (boy && !seen(s, 'lib_ludus')) return push('lib_ludus', { pid: boy.id });
  if (pt && !pt.exiled && now - (s.flags.lib_vocat ?? now) >= LIB.callGap && (s.flags.libCalls ?? 0) < CALLS.avarus.length) { const k = s.flags.libCalls ?? 0; s.flags.libCalls = k + 1; return push('lib_vocat', { k, mind: mindOf(s), g: risen(s) ? 1 : 0 }); }
  if (s.flags.lib_vocat === undefined) s.flags.lib_vocat = now;
}
/** Years since the freedman died: the game's years have no nought. */
const sinceFather = (s: GameState): number => { const y = s.people[player(s).fatherId ?? '']?.deathYear; return y === undefined ? 0 : s.year - y - (y < 0 && s.year > 0 ? 1 : 0); };
function sonMonthly(s: GameState, push: (id: string, ctx?: Ctx) => void, since: number): void {
  const pc = player(s);
  if (!seen(s, 'lib_titulus') && since >= 2) return push('lib_titulus');
  if (age(s, pc) < 17) return;
  const she = since >= 5 ? uxorNext?.(s, absMonth(s)) : undefined; // his father never bought her (engine/libertusKin.ts)
  if (she && typeof she !== 'string') return push(she.id, she.ctx);
  if (!seen(s, 'lib_petitor') && s.player.candidacy) return push('lib_petitor', { office: s.player.candidacy.office });
  if (!seen(s, 'lib_curia') && pc.offices.some((o) => OFFICES[o.office]?.senator)) return push('lib_curia');
}

/** What the patron sends for, by his temper: three calls each, a year and more apart. */
export const CALLS: Record<'avarus' | 'gloriosus' | 'senex', readonly string[]> = {
  avarus: [
    'He is buying a cargo of hides at the wharves, and wants somebody at his elbow who can count and will not be paid for it.',
    'A tenant on the Caelian has not paid since the winter. He wants you to stand in the doorway while he talks. "You need not say anything," he tells the messenger to tell you. "He knows where you come from."',
    'He has lent money to a man who has gone to live with his brother at Ostia, and somebody must go down there and sit on the step until it is paid.',
  ],
  gloriosus: [
    'He is walking down to the Forum to speak for a friend, and he likes a crowd behind him. He has counted, and he is four short.',
    'He gives a dinner to people who matter, and his steward has the fever. You used to carry the wine in that room. He would like you to stand beside the boy who does it now, and see that he does it right.',
    'His name is to be cut on a repaired fountain, and he wants the street full when they take the cloth off. He has asked that you should bring your friends. He has asked that they should shout.',
  ],
  senex: [
    'He is not well, and he cannot sleep. He says that nobody else in that house reads aloud without yawning.',
    'He wants to see the farm at Nomentum once more, and he wants you in the carriage, because you remember where the old dog is buried and his son does not.',
    'He has lost at the board to everyone who still visits him. He would like to win a game tonight.',
  ],
};
/** What he sends for when the man he freed has a knight's ring, a post or a knight's fortune: he does not want his hands now. */
export const GREAT_CALLS: Record<'avarus' | 'gloriosus' | 'senex', readonly string[]> = {
  avarus: [
    'He is selling a piece of land at Nomentum, and the buyer is slow to come to the point. He would like you beside him at the table. "You need not say anything," he tells the messenger to tell you. "He knows who you are now."',
    'He has a quarrel about a party wall, and it comes on before the judge today. He wants you on his bench, near the front, where the judge can see what has become of his freedman.',
    'He has lent money to a man who has gone to live with his brother at Ostia. He asks you to go down there with him. He thinks that the man will find it quickly, if it is you who are looking at him.',
  ],
  gloriosus: [
    'He is walking down to the Forum to speak for a friend. He has people enough to walk behind him. What he wants is you beside him, so that men will ask who that is, and he can tell them.',
    'He gives a dinner to people who matter. You used to carry the wine in that room. He wants you on the middle couch tonight, so that he can say across the table that you have your name from him.',
    'His name is to be cut on a repaired fountain, and he wants you in the front row when they take the cloth off, next to him, in whatever you have that shines.',
  ],
  senex: [
    'He is not well, and he cannot sleep. He knows that you are a busy man now. But he says that nobody else in that house reads aloud without yawning.',
    'He wants to see the farm at Nomentum once more, and he wants you in the carriage, because you remember where the old dog is buried and his son does not. He has asked whether you would mind going in his carriage. Yours is the better one.',
    'He has lost at the board to everyone who still visits him. He would like to win a game tonight, and it would be something, he says, to win it from you.',
  ],
};
/** He has risen past the door he came out of: the ring, a post of Caesar's above the street's, or a knight's fortune. */
const risen = (s: GameState): boolean => !!s.flags.equestrian || netWorth(s) >= 100_000 || [...(s.player.postsHeld ?? []), ...(s.player.post ? [s.player.post.id] : [])].some((id) => !STREET_POSTS.has(id));
const STREET_POSTS = new Set(['vigil', 'viator', 'optio_vigilum', 'lictor', 'scriba_q']);
const callOf = (c: Ctx): string => { const l = Number(c.g) ? GREAT_CALLS : CALLS; return (l[String(c.mind ?? 'avarus') as 'avarus'] ?? l.avarus)[Number(c.k ?? 0) % CALLS.avarus.length]; };
/** How the call comes: a boy, the same boy grown, a line in the patron's own hand. */
const summons = (s: GameState, c: Ctx): string => [
  `The messenger is a boy you do not know. There are new ones now. He says, "${pname(s)} wants ${ownName(s)}," and then he remembers, and says all three names.`,
  `It is not yet light, and there is somebody at the door. "From ${pname(s)}," he says. He has run all the way, and he has been told to run back with you.`,
  `Nobody comes this time. There is a tablet at your door, tied with a thread, with ${pname(s)}'s seal on it and three lines in his own hand.`,
][Number(c.k ?? 0) % 3];
const serviceStress = (s: GameState): number => ((s.flags.libDays ?? LIB.oathDays) > LIB.fewDays ? LIB.service : LIB.service / 2);

const haggle = (s: GameState) => fx.checkChance(s, 'intrigue', 6);
const stallOdds = (s: GameState) => fx.checkChance(s, 'stewardship', 6);
const jest = (s: GameState) => fx.checkChance(s, 'intrigue', 7);
const promiseOdds = (s: GameState): number => Math.max(0.1, Math.min(0.9, 0.4 + (patronOf(s)?.opinion ?? 0) / 100 + (mindOf(s) === 'senex' ? 0.15 : 0)));
const keeps = (s: GameState): boolean => (patronOf(s)?.opinion ?? -100) >= LIB.promise;
const setKin = (s: GameState, k: Kin | 'nemo'): void => { s.sflags.libKin = k; if (k !== 'nemo') s.sflags.libKinName = pick(KIN[k].names, seed(s)); };
const officeName = (c: Ctx): string => (OFFICES[String(c.office)]?.name ?? 'office').toLowerCase();

const EV: Record<string, EventDef> = {
  intro_libertus: {
    id: 'intro_libertus', image: '🎩', title: (s) => (isLatin(s) ? 'Free, Among Friends' : 'The Cap and the Rod'),
    text: (s) => {
      const pc = player(s), p = patronOf(s), was = ownName(s), a = age(s, pc);
      const rite = isLatin(s)
        ? `There is no praetor in it. Your master has five friends to dinner, and between the fish and the birds he puts down his cup and says that ${was} is to be free. They clap. Somebody finds a felt cap. You are ${a}, and the law wants thirty for a citizen, so what you are now is a Latin: free as long as you live, and when you die, everything you have goes back to him. There are ways out of that, and you have begun to ask about them.`
        : `The praetor is hearing a case about a drain, and does not look up. A lictor lays a rod on your shoulder. Your master says the words, takes hold of you, turns you round once and lets go. That is all. You have a felt cap on a shaved head, you are ${a} years old, and you are a citizen of Rome.`;
      return `${yearLabel(s.year)}. ${rite} The people ${isLatin(s) ? 'at the next table' : 'waiting behind you'} are talking ${TALK[s.sflags.scenario ?? ''] ?? 'about the price of corn'}.\n\nThis morning your name was ${was}. Tonight it is ${fullName(pc)}: his two names, and yours at the end where people can see it. ${p ? fullName(p) : 'He'} is your patron now. He kept you, he let you save, and he wishes everyone to know that he is a generous man. You have ${n0(s.player.money)} denarii.\n\nAt the back stand the people who are still his. One of them is looking at you. Who is it?`;
    },
    options: [
      { label: 'Your mother.', hint: () => `She is still a slave, and her price will be near ${KIN.mater.price} denarii; stress ${sgn(LIB.motherEase)}`, effect: (s) => { setKin(s, 'mater'); return fx.join(`${kinName(s)} was born in that house, and you were born to her in the room behind the kitchen. She has not cried. She looks as she looks when a pot has come out right`, fx.stress(s, LIB.motherEase)); } },
      { label: 'The woman you would call your wife.', hint: () => `She is still a slave, and her price will be near ${KIN.uxor.price} denarii; no slave can marry, and a child of hers is born a slave until she is free. Popularity ${sgn(LIB.wifePop)}`, effect: (s) => { setKin(s, 'uxor'); return fx.join(`${kinName(s)} puts two fingers to her own hair, where the cap would be. In the kitchen they have called you man and wife for three years. In law there is no word for it`, fx.popularity(s, LIB.wifePop)); } },
      { label: 'Your little girl.', hint: () => `She is still a slave, and her price will be near ${KIN.filia.price} denarii; her mother is dead. Stress ${sgn(LIB.girlStress)}`, effect: (s) => { setKin(s, 'filia'); return fx.join(`${kinName(s)} is five, and has been told that it is a feast. She waves. She belongs to him as the pots do, and will be put to work next year or the year after`, fx.stress(s, LIB.girlStress)); } },
      { label: 'Nobody. You were bought alone.', hint: () => `You have no one to buy out, and your savings are whole: +${LIB.nobody} denarii`, effect: (s) => { setKin(s, 'nemo'); return fx.join('It was only the doorkeeper, who wanted to know whether you would be needing your bed. You walk out through the front of the house. You have never used that door before', fx.money(s, LIB.nobody)); } },
    ],
  },
  lib_iusiurandum: {
    id: 'lib_iusiurandum', image: '📜', title: () => 'The Days You Swore',
    valid: withPatron,
    text: (s) => `${pname(s)} has had it written out by a clerk. You will do no harm to him or his; you will come when he is ill and stand when he enters; and you will give him days of work, the number to be filled in. You swore to all this as a slave, when an oath bound nobody. Now that you are free you must swear it again, so that it does.\n\n${by(s, '"Twenty," he says. "I asked my neighbour what he takes, and he takes twenty-five." He has the pen in his hand.', '"Twenty, shall we say? You will hardly notice them. I like to have my own people about me when I go down to the Forum, and it does you no harm to be seen there."', '"I put twenty because my father put twenty," he says. "You may bring a book. You may bring the board. I do not suppose that I shall think of anything for you to do."')}`,
    options: [
      { label: `Swear to the ${LIB.oathDays} days.`, hint: () => `His opinion ${sgn(LIB.oath)}; each time he sends for you it will cost you stress +${LIB.service}`, effect: (s) => { s.flags.libDays = LIB.oathDays; return fx.join('You say it after the clerk, a line at a time. It takes less time than the cap did', regard(s, LIB.oath, 'You swore him his days')); } },
      { label: `Say that you had thought of ${LIB.fewDays}.`, hint: (s) => `Intrigue check ${pct(haggle(s))}: ${LIB.fewDays} days, and his calls cost you half the stress; otherwise twenty, and his opinion ${sgn(LIB.haggleFail)}`,
        effect: (s) => { if (fx.roll(s, haggle(s))) { s.flags.libDays = LIB.fewDays; return 'You talk about the harvest, and about how much more a man is worth who has a trade to go to. He writes ten. He looks at it as if somebody else had written it'; } s.flags.libDays = LIB.oathDays; return fx.join('"I could have had you taught to read," he says, "or I could have had you taught to dig." It is twenty', regard(s, LIB.haggleFail, 'You haggled over the oath')); } },
      { label: 'Offer him money for them.', blocked: (s) => need(s, LIB.buyOff), hint: () => `−${LIB.buyOff} denarii; no days sworn, half the stress when he calls; his opinion ${sgn(LIB.buyOffOp)}`, effect: (s) => { s.flags.libDays = 0; return fx.join('He is surprised, and then he is a little hurt, and then he counts it', fx.money(s, -LIB.buyOff), regard(s, LIB.buyOffOp, 'You paid for your days')); } },
    ],
  },
  lib_pretium: {
    id: 'lib_pretium', image: '💰', title: (s) => (kin(s) ? `What He Wants for ${kinName(s)}` : 'What He Wants'),
    valid: (s) => withPatron(s) && stillSlave(s),
    text: (s) => `You still go to that house, and now you go to the front. ${kinName(s)}, ${KIN[kin(s)!].is}, opens the door to you, because it is her work to open it, and stands aside with her eyes down, because he is watching.\n\nYou ask him what he would take. ${by(s, `He has a figure at once, so he had thought about it before you did. "${n0(kinPrice(s))}. She eats very little."`, `He puts his hand on your shoulder in front of two callers. "My dear ${ownName(s)}, we will not quarrel about money in this house. ${n0(kinPrice(s))}." The callers murmur.`, `He looks quite put out. "But she lives here," he says. Then he sees your face. "${n0(kinPrice(s))}, I suppose. My son will say that I was robbed."`)}`,
    options: [
      { label: 'Pay it now.', blocked: (s) => need(s, kinPrice(s)), hint: (s) => `−${n0(kinPrice(s))} denarii: she is free, and lives under your roof`, effect: buyKin },
      { label: 'Ask him to promise her to you at half, for a year\'s good service.', hint: (s) => `${pct(promiseOdds(s))} he gives his word; he keeps it at the year's turn if his opinion of you is ${LIB.promise} or better (now ${Math.round(patronOf(s)?.opinion ?? 0)}). Otherwise his opinion ${sgn(LIB.promiseAsk)}`,
        effect: (s) => { if (fx.roll(s, promiseOdds(s))) { s.flags.libPromise = 1; return `"You have my word," says ${pname(s)}. He says it easily. You repeat the sum to him, and the month, so that he has heard himself agree to it`; } return fx.join('"Let us see how we go on," he says, which is what he says to tradesmen', regard(s, LIB.promiseAsk, 'You asked him for a promise')); } },
      { label: 'Offer him your evenings against part of the price.', hint: () => `Her price falls by a quarter for good; stress +${LIB.promiseWork}`, effect: (s) => { s.flags.libWork = 1; return fx.join(`You do his accounts by lamplight until the Kalends, at the same table and with the same ink as before. Her price is ${n0(kinPrice(s))} denarii now`, fx.stress(s, LIB.promiseWork)); } },
      { label: 'Tell him that it is a shameful thing to sell.', hint: () => `Dignitas +1; his opinion ${sgn(LIB.demand)}, and he will remember it`, effect: (s) => { grudge(s); return fx.join(`${kin(s) === 'mater' ? '"You were born under this roof," he says, quite mildly' : s.flags.libHeirs ? '"My father bought you," he says, quite mildly' : '"I bought you," he says, quite mildly'}, "and you did not think it shameful to be fed." You find that you are in the street`, fx.dignitas(s, 1), regard(s, LIB.demand, 'You called him a dealer in his own house')); } },
    ],
  },
  lib_cena: {
    id: 'lib_cena', image: '🍷', title: () => 'The Third Couch',
    valid: withPatron,
    text: (s) => `${pname(s)} has asked you to dinner. It is the first time in your life that you have lain down in that room. You are on the lowest place of the lowest couch, by the door the draught comes through, and the boy fills your cup from a different jar.\n\n"${ownName(s)}!" says a man above you with a ring on his hand. "I remember you. You used to bring the water for our feet." He holds his foot out a little way, and looks round to see who is laughing. ${by(s, 'Your patron is telling somebody the price of the fish.', 'Your patron laughs first, and longest.', 'Your patron has not heard. He asks what was said, and nobody will tell him.')}`,
    options: [
      { label: 'Say nothing, and drink the wine you are given.', hint: () => `Stress +${LIB.swallow}; your patron's opinion ${sgn(LIB.swallowOp)}`, effect: (s) => fx.join('It is thin, and tastes of the jar. You eat everything, slowly, and thank him at the door. He tells people afterwards that you know how to behave', fx.stress(s, LIB.swallow), regard(s, LIB.swallowOp, 'You behaved well at his table')) },
      { label: 'Say that you remember the feet.', hint: (s) => `Intrigue check ${pct(jest(s))}: influence ${sgn(LIB.jestInf)}, popularity ${sgn(LIB.jestPop)}; otherwise your patron's opinion ${sgn(LIB.jestFail)}`,
        effect: (s) => (fx.roll(s, jest(s)) ? fx.join('You say it kindly, as one speaks of an old illness. There is a silence, and then the top couch begins to shake. The man with the ring draws his foot in. Two people ask your name on the way out, and use all of it', fx.influence(s, LIB.jestInf), fx.popularity(s, LIB.jestPop))
          : fx.join('It comes out louder than you had meant. Nobody laughs. The boy is told not to fill your cup again', regard(s, LIB.jestFail, 'You insulted his guest'))) },
      { label: 'Ask for your shoes, and go.', hint: () => `Dignitas ${sgn(LIB.leaveDig)}; your patron's opinion ${sgn(LIB.leaveOp)}, and he will remember it`, effect: (s) => { grudge(s); return fx.join('The boy who brings your shoes slept beside you for six years. He ties them for you before you can stop him, and does it very well', fx.dignitas(s, LIB.leaveDig), regard(s, LIB.leaveOp, 'You walked out of his dinner')); } },
    ],
  },
  lib_negotium: {
    id: 'lib_negotium', image: '⚖', title: () => 'Something of Your Own',
    valid: withPatron,
    text: (s) => `You have been free for months, and you still wake before dawn and listen for the bell. It is time to earn something. You know what he taught you: weights, oil, wool, who lies and who pays.\n\n${by(s, `${pname(s)} has an offer. He may not be seen in a shop, and you may. He will put in the money, you will put in the days, and he would like that written down.`, `${pname(s)} has an offer. A friend of his has a cargo and no wish to be seen selling it. "One does not touch these things oneself," he says. "One has people."`, `${pname(s)} has an offer. He would like to set you up. He has asked his steward how one does it, and he has brought the money with him in his own hands, and does not know where to put it down.`)} In the wool-market there is a stall to let, in a poor place, next to a drain. And there is the club of the freedmen of your street, who bury one another, and lend to one another too.`,
    options: [
      { label: 'Take your patron\'s money.', hint: () => `+${n0(LIB.loan)} denarii; his opinion ${sgn(LIB.loanOp)}; at the year's turn his share is ${LIB.loanBack} denarii`, effect: (s) => { s.flags.libSocius = 1; return fx.join('You sign with his two names and your own, and for a moment, looking at the page, you cannot tell which of you is which', fx.money(s, LIB.loan), regard(s, LIB.loanOp, 'You traded with his money')); } },
      { label: 'Take the stall by the drain.', blocked: (s) => need(s, LIB.stall), hint: (s) => `−${LIB.stall} denarii; stewardship check ${pct(stallOdds(s))}: +${LIB.stallWin} by the summer; otherwise the money is gone`,
        effect: (s) => { const paid = fx.money(s, -LIB.stall); return fx.roll(s, stallOdds(s)) ? fx.join('You sell cloaks to carters, who do not mind the smell and come back when the first one wears well. By the summer you have taken the stall on the dry side', paid, fx.money(s, LIB.stallWin)) : fx.join('The drain rises in the spring rains. A wet fleece is worth what it weighs, and nobody will let you weigh it', paid); } },
      { label: 'Join the club of the street.', blocked: (s) => need(s, LIB.clubCost), hint: () => `−${LIB.clubCost} denarii; influence ${sgn(LIB.clubInf)}, popularity ${sgn(LIB.clubPop)}`, effect: (s) => fx.join('They were all something else once: a cook, a litter-bearer, a man who read Homer to a senator. They ask you what you were, and nod, and move along the bench', fx.money(s, -LIB.clubCost), fx.influence(s, LIB.clubInf), fx.popularity(s, LIB.clubPop)) },
    ],
  },
  lib_balneum: {
    id: 'lib_balneum', image: '🏺', title: () => 'At the Baths',
    valid: mine,
    text: () => 'In your clothes you are a man like another. In the hot room you have only your back, and there are four long marks across it from the summer you were fourteen. You have learned to sit against the wall.\n\nToday the room is full, and an old soldier on the bench opposite, with marks of his own, leans over and asks what campaign you had those in. He is not joking. He makes room for you beside him. Three or four others have stopped talking to hear.',
    options: [
      { label: 'Tell him where you got them.', hint: () => `Dignitas ${sgn(LIB.bathDig)}; stress +${LIB.bathStress}`, effect: (s) => fx.join('"I broke a jar," you say. He thinks about it. "I ran away once," he says. "Outside a town in the hills. They never found out." He does not move his towel', fx.dignitas(s, LIB.bathDig), fx.stress(s, LIB.bathStress)) },
      { label: 'Give him the name of a campaign.', hint: () => `Popularity ${sgn(LIB.bathPop)}, for as long as nobody asks who your centurion was`, effect: (s) => fx.join('You choose one that was a long time ago and went badly. He pats your arm. You do not go to those baths again, which is a pity, because the water was good', fx.popularity(s, LIB.bathPop)) },
      { label: 'Call for wine for the bench, and talk of something else.', blocked: (s) => need(s, LIB.bathCost), hint: () => `−${LIB.bathCost} denarii; influence +1`, effect: (s) => fx.join('By the second jug they are arguing about a horse. The old soldier looks at your back once more as you go, and says nothing, and you see that he knew', fx.money(s, -LIB.bathCost), fx.influence(s, 1)) },
    ],
  },
  lib_tessera: {
    id: 'lib_tessera', image: '🗳', title: (s) => (isLatin(s) ? 'Not on the List' : s.year < 14 ? 'Your First Vote' : 'A Ticket for the Corn'),
    valid: mine,
    text: (s) => (isLatin(s)
      ? 'At the corn office there are forty-five arches, and at every one of them a list. You stand in the line with your bag. The clerk runs a finger down, and then he runs it down again. "Citizens," he says, not unkindly. You say that you are free. "I dare say," he says. Behind you a woman with three children looks to see what sort of man has been holding her up.'
      : s.year < 14
        ? `They have enrolled you in the ${urbanTribe(s, player(s).nomen)}, one of the four tribes of the city, where they put the freedmen and the actors, so that all of you together weigh as much as a few hundred farmers. Still, it is a vote. You stand in a pen on the Campus among people who all smell of their trades, ${s.year < -138 ? 'and at the end of a plank you say your choice aloud to a man who pricks it on a list' : 'with a waxed tablet in your hand, and at the end of a plank there is a basket for it'}.\n\n${patronOf(s) ? `${pname(s)} has told you whom he likes. He has a man at the end of the plank, in a cloak he gave him, who seems to be counting.` : 'Nobody has told you whom to vote for. It is a curious feeling.'}`
        : `They have enrolled you in the ${urbanTribe(s, player(s).nomen)}, one of the four tribes of the city, where they put the freedmen. The tribes elect nobody now. What a tribe is good for is a ticket: a square of bone with a number, and your name on the list at the corn office, where every month a citizen may fill his bag and pay nothing.\n\n"Profession?" says the clerk. The man in front of you has said "gentleman", with a straight face.`),
    options: [
      { label: 'Do what is expected of you.', labelFn: (s) => (isLatin(s) ? 'Ask him how a Latin gets on the list.' : s.year < 14 ? 'Vote for your patron\'s man.' : 'Take the ticket, and fill the bag.'),
        hint: (s) => (isLatin(s) ? 'Influence +1: he has been asked before, and he knows the ways' : s.year < 14 ? `Your patron's opinion ${sgn(LIB.voteOp)}` : `+${LIB.ticketMoney} denarii saved on bread`),
        effect: (s) => (isLatin(s)
          ? fx.join(`He counts on his fingers. "A wife who is a citizen, and a child a year old. Or serve in the watch. ${s.year >= 100 ? 'Or a mill in the city, three years. ' : ''}Or be thirty, and have your patron do it again properly." He looks up. "Most of them forget," he says, "until they are ill"`, fx.influence(s, 1))
          : s.year < 14 ? fx.join('It is done in the time it takes to sneeze. The man in the cloak moves a pebble from one hand to the other', regard(s, LIB.voteOp, 'You voted as he asked'))
            : fx.join('It is good corn. You carry it home on your shoulder through the middle of the Forum, and hope to be seen', fx.money(s, LIB.ticketMoney))) },
      { label: 'Please yourself.', labelFn: (s) => (isLatin(s) ? 'Buy your bread, like anybody else.' : s.year < 14 ? 'Vote for the man who mended the drain.' : 'Say "gentleman", and leave the corn to those who need it.'),
        hint: (s) => (isLatin(s) ? 'Dignitas +1' : s.year < 14 ? `Popularity ${sgn(LIB.votePop)}, dignitas +1; your patron's opinion ${sgn(LIB.voteOwnOp)}` : `Dignitas ${sgn(LIB.ticketDig)}, popularity ${sgn(LIB.votePop)}`),
        effect: (s) => (isLatin(s) ? fx.join('You give the woman your place, since you have no use for it', fx.dignitas(s, 1))
          : s.year < 14 ? fx.join('He comes in last but one. He finds out your name from somebody, and thanks you by it, and so your patron hears of it as well', fx.popularity(s, LIB.votePop), fx.dignitas(s, 1), regard(s, LIB.voteOwnOp, 'You voted against his man'))
            : fx.join('The clerk writes it down. He has written stranger things today. The bag goes to the woman behind you', fx.dignitas(s, LIB.ticketDig), fx.popularity(s, LIB.votePop))) },
    ],
  },
  lib_sepulcrum: {
    id: 'lib_sepulcrum', image: '⚱', title: () => 'A Place by the Road',
    valid: mine,
    text: (s) => `A slave is put in the ground where there is room. You have walked out along the Appian Way on a rest day to see how the others do it, and you find that it is a street like any other, with good addresses and bad ones. A family looks out of a stone window, husband, wife and boy, holding one another's hands. A dyer has had his vats carved. ${s.year >= -20 ? 'A baker has built his tomb out of kneading-bins, and nobody who goes in or out by that gate has been able to think of anything else since.' : 'A ropemaker has put up a stone taller than the consul\'s next to it.'}\n\nNo one will carry wax faces before your bier. You have no ancestors: the law says so. But the road does not ask. There is a plot to be had, twelve feet by twelve.`,
    options: [
      { label: 'Take the plot, and begin on the drawings.', blocked: (s) => need(s, LIB.tombBig), hint: () => `−${LIB.tombBig} denarii; dignitas +2; you may build on it when you can afford to (Actions, Self)`, effect: (s) => { s.flags.libPlot = 1; return fx.join('You pay for the corner, where the carts slow down. "Everybody will see you there," says the seller. That is what you are paying for', fx.money(s, -LIB.tombBig), fx.dignitas(s, 2)); } },
      { label: 'Buy a niche with the burial club.', blocked: (s) => need(s, LIB.tombPlot), hint: () => `−${LIB.tombPlot} denarii; clients +1; you may still build later (Actions, Self)`, effect: (s) => { s.flags.libPlot = 1; return fx.join('Your urn will stand in a wall among two hundred others, each with its name on a strip of marble. They show you the hole. The man in the next one, they tell you, was a barber, and good company', fx.money(s, -LIB.tombPlot), fx.clients(s, 1)); } },
      { label: 'Walk home. There is time.', hint: () => `Stress ${sgn(LIB.tombPlan)}; you may still build later (Actions, Self)`, effect: (s) => { s.flags.libPlot = 1; return fx.join('On the way back you catch yourself measuring people\'s doorways', fx.stress(s, LIB.tombPlan)); } },
    ],
  },
  lib_iuvenis: {
    id: 'lib_iuvenis', image: '🎲', title: () => 'The Young Master',
    valid: (s) => withPatron(s) && !!heirOf(s),
    text: (s) => { const h = heirOf(s)!; return `${shortName(h)}, your patron's son, comes to your door by himself, which he has never done. ${elder(s, h) ? 'You taught him to swim. He was carried on your shoulders until he was too heavy, and then he was told that one does not do that.' : 'You are almost of an age. You carried his books to school and waited for him in the street, and the two of you played at knucklebones on the way home, until he was told that one does not do that.'}\n\nHe has lost ${LIB.youngGift} denarii at dice to a man who will not wait, and his father is not to know. He does not ask you to sit down in your own house, and then he sees that he has not, and goes red. When the old man dies, everything you owe to the father you will owe to him.`; },
    options: [
      { label: 'Give him the money.', blocked: (s) => need(s, LIB.youngGift), hint: () => `−${LIB.youngGift} denarii; the son's opinion ${sgn(LIB.youngOp)}`, effect: (s) => { const h = heirOf(s)!; addOpinion(h, LIB.youngOp, 'You paid his debt'); return fx.join('He says that he will pay you back, and you both know what that is worth. At the corner he turns round and lifts his hand', fx.money(s, -LIB.youngGift), `${shortName(h)}'s opinion ${sgn(LIB.youngOp)}`); } },
      { label: 'Go with him to his father.', hint: () => `Your patron's opinion ${sgn(LIB.oath)}; the son's opinion ${sgn(LIB.youngCold)}`, effect: (s) => { const h = heirOf(s)!; addOpinion(h, LIB.youngCold, 'You took him to his father'); return fx.join('It is a short interview. The father thanks you, and pays. The son looks at you across the table the whole time, and you see him write it down in his head', regard(s, LIB.oath, 'You brought his son home'), `${shortName(h)}'s opinion ${sgn(LIB.youngCold)}`); } },
      { label: 'Ask him to sit down, and give him no money.', hint: () => `Dignitas ${sgn(LIB.youngDig)}; nothing else changes`, effect: (s) => fx.join('You pour for him. He drinks it standing, and then he sits. He tells you about a girl. The man with the dice does wait, as it turns out: they generally do', fx.dignitas(s, LIB.youngDig)) },
    ],
  },
  lib_annus: {
    id: 'lib_annus', image: '🕯', title: (s) => (s.stats.monthsPlayed <= 13 ? 'A Year Since the Cap' : 'The First Year'),
    valid: withPatron,
    text: (s) => {
      const p = PATRONUS(s), lines = [`${s.stats.monthsPlayed <= 13 ? `It is a year since they put the cap on you. ${shortName(p)} has remembered the day, and has you in` : `It is more than a year since they put the cap on you. ${shortName(p)} let the day go by, and has thought of it since. He has you in`} after the other callers have gone.`];
      if (s.flags.libSocius) lines.push(`First there is the matter of his money. His steward has the figure: ${LIB.loanBack} denarii, his share.`);
      if (s.flags.libPromise === 1) lines.push(keeps(s) ? `Then there is ${kinName(s)}. "I gave you my word," he says. He says it to the room as much as to you, though there is nobody in it. "Half. Bring the money when you like."` : `Then there is ${kinName(s)}. He looks at the window. "I said that we would see," he says. That is not what he said. You remember every word, and he can see you remembering. "Prices have gone up."`);
      else if (stillSlave(s)) lines.push(`${kinName(s)} is standing behind his chair with a jug. Neither of you has mentioned her.`);
      lines.push(by(s, '"You have cost me less than I expected," he says. It is the highest praise he has.', '"People ask me about you," he says. "I tell them that I have an eye."', '"I have been thinking who will come to my funeral," he says, "and it is a short list. You are on it."'));
      return lines.join('\n\n');
    },
    options: [
      { label: 'Thank him, and kiss his hand.', hint: (s) => `His opinion ${sgn(LIB.oath)}; stress +2${settle(s)}`, effect: (s) => fx.join('It is an old hand, with a scar on it that you saw him get', year1(s), regard(s, LIB.oath, 'You thanked him for your freedom'), fx.stress(s, 2)) },
      { label: 'Thank him, standing up.', hint: (s) => `Dignitas +2${settle(s)}`, effect: (s) => fx.join('He nods. He looks at you for rather longer than usual, as a man looks at a wall he has had built, to see whether it is straight', year1(s), fx.dignitas(s, 2)) },
      { label: 'Tell him that a free man does not count the years.', hint: (s) => `Dignitas +3, popularity +2; his opinion ${sgn(LIB.leaveOp)}, and he will remember it${settle(s)}`, effect: (s) => { const y1 = year1(s); grudge(s); return fx.join('It is all over the kitchen before you have reached the street, and all over the street by dark', y1, fx.dignitas(s, 3), fx.popularity(s, 2), regard(s, LIB.leaveOp, 'You told him what you owed him')); } },
    ],
  },
  lib_vocat: {
    id: 'lib_vocat', image: '🚪', title: () => 'Your Patron Sends for You',
    valid: withPatron,
    text: (s, c) => `${summons(s, c)}\n\n${callOf(c)}`,
    options: [
      { label: 'Go.', hint: (s) => `His opinion ${sgn(LIB.serviceOp)}; stress +${serviceStress(s)}`, effect: (s, c) => fx.join(String(c.mind) === 'senex' ? 'You stay until the lamps are out. He falls asleep in the middle of a sentence, and you finish it for him, in case he is listening' : Number(c.g) ? 'It takes the whole day. When you come home the people who wanted you have gone away again, and somebody has written down their names' : s.player.ventures?.length || s.player.calling || s.player.properties.some((p) => ['bakery', 'workshop', 'ship', 'horrea', 'baths', 'brickworks'].includes(p.type)) ? 'It takes the whole day. Your own door has been shut since morning, and two customers have written what they think of it on the wall' : 'It takes the whole day. He thanks you when it is over, in front of people, and asks whether you have eaten', regard(s, LIB.serviceOp, 'You came when he called'), fx.stress(s, serviceStress(s))) },
      { label: 'Send a man you pay to do it.', blocked: (s) => need(s, LIB.sendCost), hint: () => `−${LIB.sendCost} denarii; his opinion ${sgn(LIB.sendOp)}`, effect: (s) => fx.join('It is what he would have done himself, and he can find nothing to say against it. He says that the man was very good', fx.money(s, -LIB.sendCost), regard(s, LIB.sendOp, 'You sent a man in your place')) },
      { label: 'Say that you are busy.', hint: (s) => `Dignitas +2; his opinion ${sgn(LIB.refuseOp)}, and he will remember it${s.year >= 4 ? ': a patron may accuse an ungrateful freedman before the magistrate' : ''}`, effect: (s, c) => { grudge(s); return fx.join(['The boy\'s mouth falls open. He asks you to say it again, slowly, so that he has it right', 'He stands there for a while, getting his breath, in case there is more. Then he walks back. He does not run', 'You write it underneath, on his own wax, and tie the thread again, and send it back. It is the shortest letter that he has ever had from you'][Number(c.k ?? 0) % 3], fx.dignitas(s, 2), regard(s, LIB.refuseOp, 'You would not come when he called')); } },
    ],
  },
  lib_heres: {
    id: 'lib_heres', image: '⚱', title: (_s, c) => (Number(c.heir) ? 'He Is Dead, and You Are Inherited' : 'He Is Dead, and You Are Nobody\'s'),
    valid: (s, c) => mine(s) && (!Number(c.heir) || !!patronOf(s)),
    text: (s, c) => `${String(c.dead)} is dead. ${again(c) ? 'You walk behind the bier in your cap, as you walked behind his father\'s. ' + (Number(c.n) > 2 ? 'There were eleven of you the first time that you did it for this house. You look round for the others, and there is nobody else in a cap.' : 'There were eleven of you that day, and now there are four, and one of them is carried.') : 'You walk behind the bier with the other freedmen, in your cap, eleven of you, as a proof of what a good master he was.'} ${Number(c.heir)
      ? again(c)
        ? `He was never your master. You were left to him with the spoons, and you had got used to one another.\n\nWhat you owed to him you owe to ${pname(s)} now, who was not born when you wore no cap, or was too small to know it. ${(patronOf(s)?.opinion ?? 0) >= 10 ? '"My grandfather had an eye," he says, when he comes to you. "My father always said so."' : 'He has a list, and he finds you on it, and makes a mark beside your name.'}`
        : `You had not expected to mind, and you do.\n\nWhat you owed to him you owe to ${pname(s)} now. The son goes along the line afterwards and has a word for each of you. ${(patronOf(s)?.opinion ?? 0) >= 10 ? (patronOf(s) && elder(s, patronOf(s)!) ? '"You taught me to swim," he says.' : '"You used to carry my books," he says.') : '"We shall have to go through all that," he says, "you and I," and passes on to the next man.'}${s.flags.libPromise === 3 ? ' Whatever his father promised you, he has not heard of it.' : ''}${stillSlave(s) && !s.sflags.libOwner ? ` ${kinName(s)} is his too now. She is on the same list, further down.` : ''}`
      : 'There is no son, and nobody else the law would hear. You had not expected to mind, and you do. On the way home it comes to you that there is no one left alive to whom you must go when he calls.'}${!Number(c.heir) && stillSlave(s) ? ` ${kinName(s)} has gone with the house, the couches and the dog, to a cousin of whom nobody had heard. One can still ask him what he wants for her.` : ''}`,
    options: [
      { label: 'Pay your share of the funeral.', blocked: (s) => need(s, LIB.heirGift), hint: (s) => `−${LIB.heirGift} denarii; dignitas +2${patronOf(s) ? `; the heir's opinion ${sgn(LIB.heirOp)}` : ''}`, effect: (s) => fx.join('Your name is on the list of those who gave, between a cousin and a fishmonger', fx.money(s, -LIB.heirGift), fx.dignitas(s, 2), regard(s, LIB.heirOp, 'You paid for his father\'s funeral')) },
      { label: 'Go home, and take the cap off.', hint: (s) => `Stress −5${patronOf(s) ? `; the heir's opinion ${sgn(LIB.heirCold)}` : ''}`, effect: (s) => fx.join('You put it in the chest, under the winter blankets. You find that you can sleep past dawn', fx.stress(s, -5), regard(s, LIB.heirCold, 'You left his father\'s funeral early')) },
    ],
  },
  lib_ius: {
    id: 'lib_ius', image: '📜', title: () => 'A Citizen After All',
    valid: (s) => mine(s) && isLatin(s),
    text: (s, c) => `${({
      child: 'You bring your wife to the praetor, and the child, who is a year old and has eaten part of the petition. The law asks for seven witnesses that you married to have children, and here is the child. He asks its name. The child tells him, more or less.',
      watch: 'You have carried ladders for the watch and slept with your boots on, and there is a law that pays for it. An officer reads your name off a list on a wall that is still black from the last fire.',
      mill: `Your mill has ground corn in the city for three years, a hundred measures a day and more. ${s.year < 118 ? 'The emperor needs bread more than he needs Latins' : 'Trajan made it the law, since a city needs bread more than it needs Latins'}, and there is a form for it.`,
      patron: `You are past thirty, and ${pname(s)} has at last been brought to do it properly. You stand in front of the praetor. The lictor lays the rod on your shoulder, as if you had never been free before, and your patron turns you round. "I thought that I had done this," he says.`,
    } as Record<string, string>)[String(c.how ?? 'child')] ?? ''}\n\nUntil this morning everything you had would have gone to your patron on the day you died. From this morning it is your children's.`,
    options: [
      { label: 'Make a will the same afternoon.', hint: () => 'You are a citizen: what you leave is your children\'s. Dignitas +3; −20 denarii for the notary', effect: (s, c) => fx.join('You have wanted to say the words "my heir" for so long that you say them twice, and the notary writes them twice, and charges for it', grantCitizenship(s, String(c.how) === 'child' ? 'by a wife and a child a year old' : String(c.how) === 'watch' ? 'by service in the watch' : String(c.how) === 'mill' ? 'by a mill that feeds the city' : 'freed a second time, with the rod'), fx.dignitas(s, 3), fx.money(s, -20)) },
      { label: 'Go back to the corn office, and stand in the line.', hint: () => 'You are a citizen: what you leave is your children\'s. Popularity +4, stress −6', effect: (s, c) => fx.join('It is the same clerk. He runs his finger down the list and it stops. "There you are," he says', grantCitizenship(s, String(c.how) === 'watch' ? 'by service in the watch' : String(c.how) === 'mill' ? 'by a mill that feeds the city' : String(c.how) === 'patron' ? 'freed a second time, with the rod' : 'by a wife and a child a year old'), fx.popularity(s, 4), fx.stress(s, -6)) },
    ],
  },
  lib_census: {
    id: 'lib_census', image: '🐎', title: () => 'A Knight\'s Money',
    valid: mine,
    text: (s) => `You have done the sum three times. It comes to more than a hundred thousand denarii, and that is what a knight must have. You put on a clean toga and go to the ${s.year >= -27 ? 'office where Caesar\'s list is kept' : 'censors\' clerk'}.\n\nHe is very pleasant about the money. He has not seen so much of it in one hand all week. Then he comes to the line below. "Father?" he says. You say that you have none. He puts his pen down. No sum will do it: the order takes the freeborn, and you were born a slave. ${s.year >= 23 ? 'Only Caesar can give the gold ring to a man like you, and it has been known.' : bornFree(s) ? `"But you have a son," he says, and turns the tablet round to read it. ${bornFree(s)!.praenomen} was born free. ${age(s, bornFree(s)!) >= 17 ? 'He could walk in here tomorrow and be written down.' : 'When he is a man he may walk in here and be written down.'}` : 'If you had a son, he says, and does not finish. A son born to you now could walk in here one day and be written down.'}`,
    options: [
      { label: 'Buy the shops on both sides of his office.', hint: () => `Popularity ${sgn(LIB.censusPop)}; influence +4`, effect: (s) => fx.join('It takes you a month. You do not raise his rent. You only send your man round for it on the first of the month, punctually, with a bow', fx.popularity(s, LIB.censusPop), fx.influence(s, 4)) },
      { label: 'Feed your street for a week.', blocked: (s) => need(s, LIB.censusGift), hint: () => `−${n0(LIB.censusGift)} denarii; popularity ${sgn(LIB.censusPop * 2)}, dignitas ${sgn(LIB.censusDig)}`, effect: (s) => fx.join('There are tables from the fountain to the fuller\'s. Nobody there asks you where you began. Half of them began in the same place', fx.money(s, -LIB.censusGift), fx.popularity(s, LIB.censusPop * 2), fx.dignitas(s, LIB.censusDig)) },
      { label: 'Put your ring on the inside of your hand, and go home.', hint: () => 'Stress +4; stewardship +1: you will have the rest of it out of them in business', effect: (s) => fx.join('It is gold, but washed with iron, so that the law can have nothing to say to it. You look at it a good deal that evening', fx.stress(s, 4), fx.improve(s, 'stewardship')) },
    ],
  },
  lib_delectus: {
    id: 'lib_delectus', image: '⚓', title: (_s, c) => (c.war === 'cohors' ? 'Twelve Cohorts of Freedmen' : 'Even the Freedmen'),
    valid: mine,
    text: (_s, c) => (c.war === 'cohors'
      ? 'Rome is at war with Italy, and has run out of Romans. The Senate has done what it swore it would never do. There is a table in the Forum for freedmen, twelve cohorts of them, to hold the coast between Cumae and the city and let the real soldiers go inland.\n\n"You will be paid like men," says the officer at the table. He hears it himself, a moment afterwards.'
      : 'The army is at the bottom of Lake Trasimene, and Rome has run out of Romans. The praetor is enrolling men for the ships at Ostia, and he is taking freedmen, if they have children, or are of an age to have them, and he does not look very closely at that.\n\n"The sea does not care who your father was," says the officer at the table. He has said it to everyone.'),
    options: [
      { label: 'Give your name.', hint: () => `A summer's service: +${LIB.fleetPay} denarii, dignitas ${sgn(LIB.fleetDig)}, popularity ${sgn(LIB.fleetPop)}; health ${sgn(LIB.fleetHealth)}`, effect: (s, c) => { chronicle(s, `${fullName(player(s))} served with the freedmen ${c.war === 'cohors' ? 'who held the coast against the allies' : 'who manned the fleet against Hannibal'}.`); return fx.join(c.war === 'cohors' ? 'You hold a tower and a beach for five months. Once there are sails, and they are fishermen. You come home burnt black, with a sword you are allowed to keep' : 'You row, and are sick, and row. Off Sicily you see a Punic sail, a long way off, and it goes away. When you come home the fuller takes his cap off to you, and he has never taken it off to anyone', fx.money(s, LIB.fleetPay), fx.dignitas(s, LIB.fleetDig), fx.popularity(s, LIB.fleetPop), fx.health(s, LIB.fleetHealth)); } },
      { label: 'Remind him that the law has always said no.', hint: () => `Popularity ${sgn(LIB.fleetStay)}`, effect: (s) => fx.join('"So it has," he says, and looks past you for the next. It is a fair answer. You are asked about it in the wine-shop all the same', fx.popularity(s, LIB.fleetStay)) },
    ],
  },
  lib_ludus: {
    id: 'lib_ludus', image: '📚', title: (s, c) => `${s.people[String(c.pid)]?.praenomen ?? 'The Boy'} Goes to School`,
    valid: (s, c) => mine(s) && !!s.people[String(c.pid)]?.alive,
    text: (s, c) => { const k = s.people[String(c.pid)]; return `${k.praenomen} is ${age(s, k)}. He wears the leather bulla of a freeborn boy, and you have never got used to the sight of it. Down the street there is a master who teaches reckoning to the sons of centurions for eight coppers a month. Across the city there is another, who teaches the sons of senators, and whose stick is famous.\n\nHe came home yesterday with his lip cut. It was about his father, he said. He asked you what a slave is. You told him to wash his face.`; },
    options: [
      { label: 'The senators\' school, and walk him there yourself.', blocked: (s) => need(s, LIB.schoolCost), hint: () => `−${LIB.schoolCost} denarii; his learning +2 and oratory +1, his opinion ${sgn(LIB.schoolOp)}; dignitas ${sgn(LIB.schoolDig)}`, effect: (s, c) => { const k = s.people[String(c.pid)]; k.stats.learning += 2; k.stats.oratory += 1; addOpinion(k, LIB.schoolOp, 'You walked him to school'); s.flags.libSchool = 1; return fx.join(`Other boys have a slave to carry their books. ${k.praenomen} has you. You sit at the back of every lesson with the other men's slaves, and by the summer you know some Homer. He is asked who you are, and he says it, quite loudly`, fx.money(s, -LIB.schoolCost), 'his learning +2, his oratory +1', `his opinion ${sgn(LIB.schoolOp)}`, fx.dignitas(s, LIB.schoolDig)); } },
      { label: 'The senators\' school, with a slave to carry his books.', blocked: (s) => need(s, LIB.schoolCost + LIB.schoolSlave), hint: () => `−${LIB.schoolCost + LIB.schoolSlave} denarii; his learning +2 and intrigue +1; influence +2`, effect: (s, c) => { const k = s.people[String(c.pid)]; k.stats.learning += 2; k.stats.intrigue += 1; return fx.join(`You go to the dealers by the temple of Castor to buy him one. ${kin(s) === 'mater' ? 'You were born in a kitchen, and nobody ever had to stand you on that platform. You look at it for some time.' : 'You have not been there since you were the one on the platform.'} You take the first who can read, and pay what they ask, and walk home behind him. The boys take ${k.praenomen} for somebody's son`, fx.money(s, -(LIB.schoolCost + LIB.schoolSlave)), 'his learning +2, his intrigue +1', fx.influence(s, 2)); } },
      { label: 'The master down the street. He must learn to earn.', blocked: (s) => need(s, LIB.schoolCheap), hint: () => `−${LIB.schoolCheap} denarii; his stewardship +2; popularity +2`, effect: (s, c) => { const k = s.people[String(c.pid)]; k.stats.stewardship += 2; return fx.join('Take one twelfth from five twelfths, and what is left? A third. By the winter he does it faster than you, and he has beaten the boy who cut his lip, a centurion\'s son, and is friends with him', fx.money(s, -LIB.schoolCheap), 'his stewardship +2', fx.popularity(s, 2)); } },
    ],
  },
  lib_ingratus: {
    id: 'lib_ingratus', image: '⚖', title: () => 'The Charge Is Ingratitude',
    valid: withPatron,
    text: (s) => `There is a law for it. ${pname(s)} has gone before the ${s.year >= 100 ? 'prefect of the city' : 'consuls'} and named you an ungrateful freedman. He has a list: a dinner you walked out of, a day you were busy, a thing you said to him in front of his own steward. He has kept it very neatly, with the dates.\n\nIf it goes against you, you may be sent a hundred miles out of Rome, or lose part of what you have. ${s.year >= 41 ? 'There are men who say that you might be made a slave again. Claudius did it, to one or two.' : ''}`,
    options: [
      { label: 'Go to his door in your cap, and ask his pardon.', hint: () => `He withdraws it: his opinion ${sgn(LIB.sorryOp)}; stress +${LIB.sorryStress}, dignitas −3`, effect: (s) => { delete s.flags.libGrudge; return fx.join('He lets you stand there while he finishes a letter. Then he tears up the list, and you see that he had been enjoying it, and that he will miss it', regard(s, LIB.sorryOp, 'You begged his pardon'), fx.stress(s, LIB.sorryStress), fx.dignitas(s, -3)); } },
      { label: 'Answer him in court.', hint: (s) => `${pct(answerOdds(s))}: you are cleared, dignitas ${sgn(LIB.fightDig)}; otherwise you pay a quarter of your money (${n0(fine(s))} denarii) and spend a season away from Rome, dignitas ${sgn(LIB.gone)}`,
        effect: (s) => { delete s.flags.libGrudge; if (fx.roll(s, answerOdds(s))) return fx.join('You have a list too. You read yours: the days, the money, the nights with his accounts. The magistrate asks your patron whether it is true, and he says that it is not the point', fx.dignitas(s, LIB.fightDig), fx.popularity(s, 3)); const f = fine(s); return fx.join('He is a sad old man at the hearing, and very good at it. You spend a season at an inn on the coast of Campania, beyond the hundredth milestone, where there is nothing to do but count carts', fx.money(s, -f), fx.dignitas(s, LIB.gone), fx.stress(s, 6)); } },
    ],
  },
  lib_candida: {
    id: 'lib_candida', image: '🗳', title: (s, c) => (Number(c.won) ? `${s.people[String(c.pid)]?.praenomen ?? 'Your Son'} Has ${/consul|praetor|aedile/.test(String(c.office)) ? 'a Chair of Office' : 'an Office'}` : 'The White Toga'),
    valid: (s, c) => mine(s) && !!s.people[String(c.pid)]?.alive,
    text: (s, c) => { const k = s.people[String(c.pid)]; return Number(c.won)
      ? `${fullName(k)} is ${officeName(c)}. You have said it to the man who sells you fish. You have said it to a mule.\n\nThis morning he goes down to the Forum with his attendants, and people move aside for him, and you are among the people. In all your life you never heard of a law that let you stand where he is standing. You had only to stay alive, and be free, and have him.`
      : `${fullName(k)} is standing for ${officeName(c)}. He has had his toga chalked, and he has come to show it to you before he goes down. There is a smear of chalk on your doorpost, and you have told them to leave it.\n\n"They will ask who my father is," he says. He is not ashamed. He wants to know what you would like him to say.`; },
    options: [
      { label: '"Say what I was."', labelFn: (_s, c) => (Number(c.won) ? 'Walk behind him, with the clients.' : '"Say what I was."'), hint: () => `Dignitas ${sgn(LIB.runDig)}; his opinion +10`, effect: (s, c) => { const k = s.people[String(c.pid)]; addOpinion(k, 10, 'You let him say whose son he is'); return fx.join(Number(c.won) ? 'He looks round, and stops, and waits until you are beside him. It holds up a street full of carts' : 'He says it from the steps, in the first breath, and gets it over with. An old senator who has known everyone\'s father for fifty years is heard to say that he had wondered', fx.dignitas(s, LIB.runDig), 'his opinion +10'); } },
      { label: 'Spend money on it.', blocked: (s) => need(s, LIB.runCost), hint: () => `−${n0(LIB.runCost)} denarii; popularity ${sgn(LIB.runPop)}`, effect: (s) => fx.join('You are careful to have it given by other people. The whole of your street is drunk by noon, and is for him to a man', fx.money(s, -LIB.runCost), fx.popularity(s, LIB.runPop)) },
      { label: 'Stay at home. He will do better without you.', hint: () => `Stress +${LIB.runHome}; influence +2`, effect: (s) => fx.join('You mend a chair. You hear the noise of the crowd go down towards the Forum, and you try to tell from the noise', fx.stress(s, LIB.runHome), fx.influence(s, 2)) },
    ],
  },
  // —— the son ——
  lib_titulus: {
    id: 'lib_titulus', image: '⚱', title: () => 'What to Cut on the Stone',
    valid: (s) => free(s) && isFreedSon(s),
    text: (s) => `${sinceFather(s) <= 2 ? `The mason wants the words. ${s.flags.libTomb ? 'The tomb is there already: your father saw to it, and stood over them, and sent back a cornice.' : 'There is a plain stone, and your father\'s ashes in a jar beside it.'} There is one place left on it, after the name.` : `Your father has been dead ${sinceFather(s)} years. ${s.flags.libTomb ? 'He saw to the tomb himself, and stood over them, and sent back a cornice' : 'There is a plain stone over him'}, and one place on it, after the name, was left empty when he was laid there. Nobody asked you for the words at the time, and you did not ask yourself. This morning you have come out with a mason.`}\n\nA free man writes there whose son he was. Your father was nobody's. The custom is to write whose freedman, with a single letter for it, and everyone who passes on that road can read that letter. ${player(s).praenomen}, the mason says, looking at you and not at the stone, there are gentlemen who leave it out.`,
    options: [
      { label: '"Freedman." Cut it deep.', hint: () => `−${LIB.stoneCost} denarii; popularity ${sgn(LIB.stonePop)}, dignitas ${sgn(LIB.stoneDig)}`, blocked: (s) => need(s, LIB.stoneCost), effect: (s) => fx.join('Under it you put what he was: that he was honest, that he paid, that he took his son to school. It runs to more lines than you had meant, and the mason charges by the letter', fx.money(s, -LIB.stoneCost), fx.popularity(s, LIB.stonePop), fx.dignitas(s, LIB.stoneDig)) },
      { label: 'Leave the place empty.', hint: () => `House prestige ${sgn(LIB.stonePrestige)}; stress +4`, effect: (s) => { s.families[s.playerFamilyId].prestige += LIB.stonePrestige; return fx.join('It looks quite natural. You find, when you visit it, that you stand so that nobody can see where the letter would have been', `house prestige ${sgn(LIB.stonePrestige)}`, fx.stress(s, 4)); } },
      { label: 'Only his own name, the one his mother gave him.', hint: () => 'Stress −6', effect: (s) => fx.join('One word. The mason asks whether you are sure, and you say that it was the only thing he ever had that nobody sold him', fx.stress(s, -6)) },
    ],
  },
  lib_petitor: {
    id: 'lib_petitor', image: '🗳', title: () => 'Whose Father Was a Slave',
    valid: (s) => free(s) && isFreedSon(s) && !!s.player.candidacy,
    text: (_s, c) => `You are standing for ${officeName(c)}, in a toga that has been whitened until it hurts the eyes. You have shaken two hundred hands. At the foot of the Rostra one of the other candidates' friends has a question for you, and a voice to put it in.\n\n"We know your name," he calls out. "We know whose name it was, too, before he lent it to your father. Tell them what he paid for it. Tell them what he fetched."\n\nIt has gone quite quiet. Your father wanted to be alive for this day, and you are glad, for the length of one breath, that he is not.`,
    options: [
      { label: '"He took me to school himself. I would not choose another."', hint: () => `Dignitas ${sgn(LIB.horaceDig)}, popularity ${sgn(LIB.horacePop)}; optimates ${sgn(LIB.horaceOpt)}`, effect: (s) => fx.join('You say it in your ordinary voice, so that they have to lean in to hear. If every man were let choose his parents again, you say, let the others choose what they please, consuls, if they like. You would keep yours. Somebody at the back, a fuller by his hands, begins to stamp his feet', fx.dignitas(s, LIB.horaceDig), fx.popularity(s, LIB.horacePop), fx.standing(s, 'optimates', LIB.horaceOpt)) },
      { label: 'Say that he has the wrong man.', hint: () => `${pct(LIB.hideOdds)}: it passes, influence ${sgn(LIB.hideInf)}; otherwise dignitas ${sgn(LIB.hideDig)} and stress +5`, effect: (s) => (fx.roll(s, LIB.hideOdds) ? fx.join('There are a good many people of your name. He is not quite sure of his facts, and he hesitates, and the crowd goes on to the next man. You shake the two hundred and first hand', fx.influence(s, LIB.hideInf)) : fx.join('"The wrong man!" he says, delighted, and brings forward an old cook, who looks into your face and says that you have your father\'s ears', fx.dignitas(s, LIB.hideDig), fx.stress(s, 5))) },
      { label: 'Look for your father\'s patron in the crowd.', blocked: (s) => (patronOf(s) && !patronOf(s)!.exiled ? null : 'There is no one left of that house to stand by you.'), hint: () => `The house that freed your father speaks for you: influence ${sgn(LIB.askInf)}; its opinion ${sgn(LIB.askOp)}; dignitas −2, for you are seen to need it`, effect: (s) => fx.join(`${pname(s)} comes up on the step beside you. "He was ours," he says, "and we were proud of him, and I am voting for the son." It is well said. You notice the "ours"`, fx.influence(s, LIB.askInf), regard(s, LIB.askOp, 'He spoke for you at the Rostra'), fx.dignitas(s, -2)) },
    ],
  },
  lib_curia: {
    id: 'lib_curia', image: '🏛', title: () => 'The Broad Stripe',
    valid: (s) => free(s) && isFreedSon(s) && !!player(s).senator,
    text: (s) => `The tunic with the broad stripe comes home from the tailor, and you put it on in the room where your father kept his accounts. His hooks are still in the wall.\n\nIn the Curia you find a place on the back benches. The man on your left asks who your people are. He is only being civil: he has never before met anyone whose people he did not know. Seventy years ago, for all you can tell, his grandfather was in the market, looking at teeth. ${s.year < -44 ? 'You remember that censors have struck men from this list for no more than what your father was.' : s.year >= 41 ? 'You remember that Claudius, who let a man like you in, first made him find a knight to adopt him.' : ''}`,
    options: [
      { label: 'Tell him.', hint: () => `Dignitas ${sgn(LIB.seatDig)}; stress ${sgn(LIB.seatStress)}`, effect: (s) => { chronicle(s, `${fullName(player(s))}, a freedman's son, took his seat in the Senate.`); return fx.join('He is silent for some time. "Mine drank," he says', fx.dignitas(s, LIB.seatDig), fx.stress(s, LIB.seatStress)); } },
      { label: 'Say that they were in trade, in a large way.', hint: () => `Influence ${sgn(LIB.seatInf)}`, effect: (s) => { chronicle(s, `${fullName(player(s))}, a freedman's son, took his seat in the Senate.`); return fx.join('"Ah," he says, relieved. And then, a moment later, not quite so relieved, he moves a fold of his toga', fx.influence(s, LIB.seatInf)); } },
      { label: 'Go out to the tomb afterwards, in the tunic.', hint: () => `House prestige ${sgn(LIB.stonePrestige)}; stress ${sgn(LIB.seatStress)}`, effect: (s) => { chronicle(s, `${fullName(player(s))}, a freedman's son, took his seat in the Senate, and went the same day to his father's tomb.`); s.families[s.playerFamilyId].prestige += LIB.stonePrestige; return fx.join('You had thought that you would say something. You stand there so that he can see it. The carts slow down at that corner, as he said they would', `house prestige ${sgn(LIB.stonePrestige)}`, fx.stress(s, LIB.seatStress)); } },
    ],
  },
};
/** Old enough, when the other was small, to have carried him. */
const elder = (s: GameState, h: Person): boolean => age(s, player(s)) - age(s, h) >= 8;
function heirOf(s: GameState): Person | undefined { const p = patronOf(s); return p?.childrenIds.map((id) => s.people[id]).find((x) => x?.alive && x.gender === 'm' && !x.exiled); }
/** The second patron he has buried, or a later one. */
const again = (c: Ctx): boolean => Number(c.n ?? 1) > 1;
const settle = (s: GameState): string => (s.flags.libSocius ? `; his share, −${LIB.loanBack} denarii${s.player.money < LIB.loanBack ? ' (you have not got it all: the rest is a debt)' : ''}` : '') + (s.flags.libPromise === 1 ? (keeps(s) ? '; he keeps his promise' : '; he breaks his promise') : '');
/** What the year's turn settles: his share of the trade, and whether he keeps his word. */
function year1(s: GameState): string {
  const out: string[] = [];
  if (s.flags.libSocius) { delete s.flags.libSocius; out.push(fx.money(s, -LIB.loanBack)); }
  if (s.flags.libPromise === 1) { s.flags.libPromise = keeps(s) ? 2 : 3; out.push(`her price is ${n0(kinPrice(s))} denarii now`); }
  return fx.join(...out);
}
const answerOdds = (s: GameState): number => Math.max(0.15, Math.min(0.85, LIB.fightOdds + (fx.checkChance(s, 'oratory', 6) - 0.5) - ((s.flags.libGrudge ?? 0) > 2 ? 0.1 : 0)));
const fine = (s: GameState): number => Math.max(0, Math.round(s.player.money * LIB.fightFine));
Object.assign(EVENTS, EV);

// —— what he can do in any month ——
ACTIONS.push(
  {
    id: 'lib_redime', name: 'Buy Her Out of Slavery', category: 'self',
    nameNow: (s) => (kin(s) ? `Buy ${kinName(s)}, ${KIN[kin(s)!].is}` : 'Buy Her Out of Slavery'),
    desc: 'One of your own is still a slave in another man\'s house. Pay what is asked, and free her the same day.',
    visible: (s) => stillSlave(s) && s.player.inRome,
    cost: kinPrice, blocked: (s) => need(s, kinPrice(s)),
    gain: (s) => (kin(s) === 'uxor' ? player(s).spouseId ? 'She is free, and takes a room of her own: you have a wife already.' : 'She is free, and your wife in law; children born from then on are freeborn.' : 'She is free, and lives under your roof.'),
    run: buyKin,
  },
  {
    id: 'lib_salutat', name: 'Wait on Your Patron', category: 'social',
    desc: 'Go to his door in the morning with the others, walk behind him, and ask after his chest. A patron who thinks well of you keeps his promises, and brings no charges.',
    visible: (s) => withPatron(s) && !patronOf(s)!.exiled,
    gain: (s) => `${pname(s)}'s opinion +3 to +5 (now ${Math.round(patronOf(s)!.opinion)}); a coin or two at the door.`,
    run: (s) => { const d = 3 + (s.month % 3); const old = s.flags.libWaited === s.year; s.flags.libWaited = s.year; return fx.join(pick([`${pname(s)} has a word for you, between a man who wants a loan and a man who has brought a hare`, `You stand in the line you used to keep in order. ${pname(s)} tells the man beside you that you were always clean`, `He leans on your arm as far as the temple of Castor. ${s.flags.libHeirs ? '"My father used to do this," he says, "and I used to laugh at him"' : kin(s) === 'mater' ? '"You were no weight at all," he says, "the first time I saw you"' : '"You were heavier," he says, "when I bought you"'}`], s.month), regard(s, d, 'You waited on him in the mornings'), old ? '' : fx.money(s, 5)); },
  },
  {
    id: 'lib_monumentum', name: 'Build Your Tomb', category: 'self',
    desc: 'On the road out of the city, where everyone must pass it: your trade carved round the frieze, your face in a window, and your name in letters a man can read from a cart. You will have no wax masks. You can have this.',
    visible: (s) => isFreedman(s) && !!s.flags.libPlot && !s.flags.libTomb && s.player.inRome,
    cost: () => LIB.tomb, blocked: (s) => need(s, LIB.tomb),
    gain: () => `Dignitas +${LIB.tombDig}; house prestige +${LIB.tombPrestige}, and 6 more when you are laid in it.`,
    run: (s) => { s.flags.libTomb = s.year; s.flags[`tomb_${s.playerId}`] = 1; s.families[s.playerFamilyId].prestige += LIB.tombPrestige; chronicle(s, `${fullName(player(s))} built his tomb on the road out of Rome, in his own lifetime.`); return fx.join('It is eighteen months in the building, and you are there most mornings, moving the masons an inch to the left. They have made your nose too small. You let it stand', fx.money(s, -LIB.tomb), fx.dignitas(s, LIB.tombDig), `house prestige +${LIB.tombPrestige}`); },
  },
  {
    id: 'lib_magister', name: 'Stand for Master of the Ward', category: 'politics',
    desc: 'The one office at Rome that a freedman can hold. The masters of the ward keep the shrine at the crossroads and give its games, and on that day they wear a bordered toga like a magistrate\'s, with a man walking before them.',
    visible: (s) => isFreedman(s) && !s.flags.libMagister && s.player.inRome,
    cost: () => LIB.masterCost,
    blocked: (s) => (clubsShut(s) ? 'The Senate has shut the clubs of the crossroads.' : s.player.popularity < 15 ? 'The neighbours must know you first (popularity 15).' : need(s, LIB.masterCost)),
    gain: () => `Popularity +${LIB.masterPop}, influence +${LIB.masterInf}, dignitas +${LIB.masterDig}.`,
    run: (s) => { s.flags.libMagister = s.year; chronicle(s, `${fullName(player(s))} was master of his ward, and gave the games at the crossroads.`); return fx.join('For one day you wear the purple border. It is hired, and too long. You sacrifice at the corner, and there is a boxing match and a great deal of cake, and in the evening you give the toga back', fx.money(s, -LIB.masterCost), fx.popularity(s, LIB.masterPop), fx.influence(s, LIB.masterInf), fx.dignitas(s, LIB.masterDig)); },
  },
  {
    id: 'lib_sevir', name: 'Become a Sevir Augustalis at Ostia', category: 'politics',
    desc: 'Rome has none, but the harbour towns have: six rich men a year, nearly all of them freedmen, who pay for the honours of the emperor\'s house. The town council votes it, and you pay on entry. It is the highest thing a man born a slave can be by any vote.',
    visible: (s) => isFreedman(s) && s.year >= 14 && s.year < 260 && !s.flags.libSevir && s.player.inRome,
    cost: () => LIB.sevirCost,
    blocked: (s) => (isLatin(s) ? 'You must be a Roman citizen first.' : netWorth(s) < 10_000 ? 'The council takes only men of substance (10,000 denarii in all you own).' : need(s, LIB.sevirCost)),
    gain: () => `Dignitas +${LIB.sevirDig}, popularity +${LIB.sevirPop}, influence +${LIB.sevirInf}, and a front seat in the theatre there.`,
    run: (s) => { s.flags.libSevir = s.year; chronicle(s, `${fullName(player(s))} was made sevir Augustalis at Ostia by vote of the town council.`); return fx.join('You have a front seat in the theatre at Ostia, a bordered toga, two attendants with bundles of rods and nothing in them, and your name on a marble slab with five others. You go down to read it more often than you have business there', fx.money(s, -LIB.sevirCost), fx.dignitas(s, LIB.sevirDig), fx.popularity(s, LIB.sevirPop), fx.influence(s, LIB.sevirInf)); },
  },
);
/** The Senate put the clubs down in 64 BC, and Clodius' law gave them back in January 58 (Asconius, on Cicero's Against Piso 8). */
const clubsShut = (s: GameState): boolean => s.year >= -64 && s.year < -58;

/** The next thing a freedman can truly do, for the Overview; and, for his son, what is open to him now. */
export function libertusRung(s: GameState): string | undefined {
  if (!isFreedman(s) || player(s).exiled || s.player.soldier) return undefined;
  if (stillSlave(s)) return `${kin(s) === 'uxor' && player(s).spouseId ? 'The woman you used to call your wife' : KIN[kin(s)!].short}, ${kinName(s)}, is still a slave ${kinWhere(s)}. Her price is ${n0(kinPrice(s))} denarii (Actions, Self).`;
  if (isLatin(s)) return `You are a Latin, not a citizen: when you die, all you have goes to your patron. The ways to the citizenship are a wife and a child a year old, a term in the watch,${s.year >= 100 ? ' a bakery kept three years,' : ''} or, from the age of thirty, a patron who thinks well enough of you (45) to free you again with the rod.`;
  const boys = sons(s).filter((k) => !s.flags[`freed_${k.id}`]);
  const shut = `No magistracy, no Senate and no legion is open to a man born a slave.${s.flags.equestrian && s.era === 'principate' ? ' But you wear the ring, and Caesar may give a knight\'s post outside the legions to whom he likes.' : ''}`;
  if (!boys.length) return `${shut} They are open to a son born to you now. ${player(s).spouseId ? 'You have none yet.' : 'Find a wife in your own street (Family page).'}`;
  if (!s.flags.libMagister && !clubsShut(s)) return `${shut} The ward will have you for its master (Actions, Politics), and your son ${boys[0].praenomen} may have the rest.`;
  if (!s.flags.libTomb && s.flags.libPlot) return `${shut} Make a fortune for ${boys[0].praenomen}, who may have them all, and build something on the road that people will read (Actions, Self).`;
  return `${shut} Your son ${boys[0].praenomen} may have them all: teach him, and leave him money.`;
}

// —— what the rest of the game offers to men born free ——
const OF_FAMILY = 'You were born a slave: this place is for young men of family.';
/** Actions he sees and may not take, with the reason. */
export const SHUT_ACTIONS: Readonly<Record<string, string>> = {
  tirocinium: OF_FAMILY, contubernium: OF_FAMILY, seek_staff_post: OF_FAMILY,
  seek_board: NO_OFFICE, speech_rostra: 'No magistrate will call up a man who was born a slave to speak from the Rostra. Your son may be called.',
};
/** Decisions that mean nothing for a man with no father in law and no ancestors, or that his own scenes and actions do better. */
export const SHUT_DECISIONS: readonly string[] = ['tomb', 'parentalia', 'forged_pedigree', 'divine_ancestry', 'transitio', 'ask_father', 'latus_clavus', 'apprentice_advocate', 'petition_citizenship', 'rex_sacrorum', 'tirocinium_fori', 'adopt_bought', 'adopt_heir'];
/** Lines written for a man with a father and a childhood in his own house, as they are told to one who had neither. */
export const RETOLD: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  mother_marriage: [['Your father had two sons by your age.', 'I had you at nineteen, with their pots still to wash.'], ['Your father was a married man by your age, with you on his knee.', 'I had you at nineteen, with their pots still to wash.'], ['Your father was a married man at your age.', 'I had you at nineteen, with their pots still to wash.']],
  sec_slave: [["the son of your father's cook", 'the son of a cook you used to know']],
  horoscope_cast: [["with your father's will", 'with the cap they freed you in']],
  last_accounts: [['Your father used to say', 'Your old master used to say']],
  promise_ask: [["Your father said a Roman's word", "Your old master said a Roman's word"]],
  nuptiae_meae: [['what your father never had', 'what nobody you came from ever had'], ['it is what your grandfather did', 'it is the old way']],
  aemulus_slight: [['your grandfather, a mule, and an election', 'your old master, a mule, and what each of them cost']],
  hum_libertus: [['He was born a slave and he has a ring', 'He was born a slave, as you were, and he has a ring']],
  portrait: [['the masks of the ancestors are enough', 'you know what you look like']],
  domus_auction: [["Stay in your father's house.", 'Stay in the house you have.']],
  dream: [["wearing your father\'s face", "wearing your old master's face"], ["wearing your father's face", "wearing your old master's face"], ['your dead father sits', 'your old master sits']],
  haruspices: [["in your grandfather's day", "in his grandfather's day"]],
  intro_faith: [["Your father's house kept", 'The house you were a slave in kept'], ["Your mother's freedwoman sang", 'An old woman in the kitchen sang'], ['as your father did', 'as they did there']],
  athens_letter: [['your grandfather, who owned one cloak', 'a man who owns one cloak']],
  casus_contio: [['not been seen since your grandfather', 'not been seen since your old master was a boy']],
  casus_cliens: [['has written four hundred lines on your ancestors', 'has written four hundred lines on where you come from'], ['There is one ancestor in it whom you have never heard of', 'There is a king in it whom you have never heard of']],
};
/** A wrapped option keeps the source it was written with: the tests read it. */
const keep = <F extends (...a: never[]) => unknown>(f: F, from: unknown): F => { const src = String(from); f.toString = () => src; return f; };
let laid = false;
/** Laid over the finished lists of actions and decisions (game.ts), so that each closes in one place. */
export function layFreed(): void {
  if (laid) return;
  laid = true;
  for (const [id, why] of Object.entries(SHUT_ACTIONS)) {
    const a = ACTIONS.find((x) => x.id === id);
    if (!a) throw new Error(`libertus: no action ${id}`);
    const was = a.blocked;
    a.blocked = (s) => (isFreedman(s) ? why : was?.(s) ?? null);
  }
  for (const [id, pairs] of Object.entries(RETOLD)) {
    const ev = EVENTS[id];
    if (!ev) throw new Error(`libertus: no event ${id}`);
    const tell = (s: GameState, t: string): string => (isFreedman(s) ? pairs.reduce((a, [x, y]) => a.replace(x, y), t) : t);
    const { text } = ev;
    ev.text = keep((s, c) => tell(s, text(s, c)), text);
    for (const o of ev.options) {
      const { hint, effect, labelFn, label } = o;
      if (hint) o.hint = keep((s, c) => tell(s, hint(s, c)), hint);
      if (pairs.some(([x]) => label.includes(x))) o.labelFn = (s, c) => tell(s, labelFn?.(s, c) ?? label);
      o.effect = keep((s, c) => { const freed = isFreedman(s), out = effect(s, c); return freed ? pairs.reduce((a, [x, y]) => a.replace(x, y), out) : out; }, effect);
    }
  }
  const petition = ACTIONS.find((x) => x.id === 'petition_citizenship'), seen0 = petition?.visible;
  if (petition) petition.visible = (s) => !isFreedman(s) && (seen0?.(s) ?? true); // a Latin has his own roads (latinRoad)
  for (const id of SHUT_DECISIONS) {
    const d = DECISIONS.find((x) => x.id === id);
    if (!d) throw new Error(`libertus: no decision ${id}`);
    const was = d.shown;
    d.shown = (s) => !isFreedman(s) && (was?.(s) ?? true);
  }
  const will = DECISIONS.find((x) => x.id === 'make_will'), had = will?.shown;
  if (will) will.shown = (s) => !(isFreedman(s) && isLatin(s)) && (had?.(s) ?? true); // a Latin makes no will
}
