// The web of obligation. A Roman life was held together by bonds with names: amicitia (sworn political friendship),
// gratia (a service done that must be repaid), fides (your word, your protection). Other modules make bonds and
// test them; breaking one is a named breach that the man, his house and all your other friends hear about.
// This is a state module: it pushes no events, so any module (core ones included) can import it.
import type { Bond, BondKind, GameState, Person } from './types';
import { addOpinion, addRelation, age, kinSenators, log, player, shortName } from './util';
import { chance } from './rng';
import { rel } from './religionState';

export const BOND_NAME: Record<BondKind, string> = { amicitia: 'Sworn friend (amicitia)', gratia: 'You owe him (gratia)', beneficium: 'He owes you (beneficium)', fides: 'Your word given (fides)' };
/** What a breach costs. */
export const BREACH = { opinion: -25, house: -15, dignitas: -4, others: -5 };

export const bonds = (s: GameState): Bond[] => s.player.bonds ?? [];
/** Live (unbroken) bonds with a man, of any kind or of one kind. */
export const bondsWith = (s: GameState, pid: string, kind?: BondKind): Bond[] => bonds(s).filter((b) => b.pid === pid && b.broken === undefined && (!kind || b.kind === kind));
/** A friend of his: a bond still kept, or a friend of his boyhood. Nobody picks such a man to accuse him in court. */
export const friendly = (s: GameState, pid: string): boolean => bondsWith(s, pid).length > 0 || (s.player.friends ?? []).includes(pid);
export const bonded = (s: GameState, pid: string, kind?: BondKind): boolean => bondsWith(s, pid, kind).length > 0;

/** Whole years this bond has stood, and whether these two made it themselves: a bond can be older than either of them,
 *  for it passes from father to son on both sides. */
export function bondYears(s: GameState, b: Bond): { years: number; own: boolean } {
  const years = Math.floor((s.stats.monthsPlayed - b.since) / 12);
  const mine = Math.min(age(s, player(s)), s.people[b.pid] ? age(s, s.people[b.pid]) : 99) - 14;
  return { years, own: years <= mine && !/\b(your|his) (father|grandfather|great-grandfather|kinsman)\b|between .+ and yours/.test(b.why) };
}

/** Make a bond (one of each kind per man). */
export function addBond(s: GameState, kind: BondKind, pid: string, why: string): void {
  if (!s.people[pid] || pid === s.playerId || bonded(s, pid, kind)) return;
  (s.player.bonds ??= []).push({ kind, pid, since: s.stats.monthsPlayed, why });
  // the first bond of each kind explains itself, once a life
  const seen = `bondSeen_${kind}`;
  if (!s.flags[seen]) { s.flags[seen] = 1; log(s, `${BOND_NAME[kind]}: ${shortName(s.people[pid])}. ${EXPLAIN[kind]} (What is still open, on the Overview, keeps the ledger.)`, 'event'); }
}
/** What each kind of bond means, said once, the first time you make one. */
export const EXPLAIN: Record<BondKind, string> = {
  amicitia: 'A sworn friend canvasses for you, sits on your benches at trial and remembers you in his will. Votes against him cost his regard; prosecute him or savage him in the Senate and you break faith, which every man bound to you hears about.',
  gratia: 'After a year he may call in the service: a vote, his son brought forward, money. Refusing is ingratitude, a breach. If he dies, his son inherits the claim.',
  fides: 'Abandon him and you break faith.',
  beneficium: 'Call it in from Politics: votes at your election, his following, or a purse. He sits on your benches at trial.',
};

/** A debt of gratia repaid: the bond is discharged with honour. */
export function repay(s: GameState, pid: string): string {
  const b = bondsWith(s, pid, 'gratia')[0];
  if (!b) return '';
  s.player.bonds = bonds(s).filter((x) => x !== b);
  const p = s.people[pid];
  if (p) addOpinion(p, 5, 'You repaid what you owed him');
  return p ? `your debt to ${shortName(p)} is repaid (his opinion +5)` : '';
}

/** You have broken faith with a man you were bound to. Returns the effect text, or '' if there was no bond. */
/** A bond sworn before the gods (an oath, a marriage) broken is perjury: the pietas lost, and the percent chance that
 *  Fides sends a sign (a prodigy to expiate). */
export const FIDES_PIETAS = 6;
export const FIDES_SIGN = 35;
export function breach(s: GameState, pid: string, how: string): string {
  const live = bondsWith(s, pid);
  const p = s.people[pid];
  if (!live.length || !p) return '';
  for (const b of live) b.broken = s.stats.monthsPlayed;
  addOpinion(p, BREACH.opinion, `You broke faith with him: ${how}`);
  addRelation(s, p.familyId, BREACH.house);
  const pc = player(s);
  pc.dignitas = Math.max(0, pc.dignitas + BREACH.dignitas);
  const others = bonds(s).filter((b) => b.broken === undefined && b.pid !== pid).map((b) => s.people[b.pid]).filter((q): q is Person => !!q?.alive);
  for (const q of new Set(others)) addOpinion(q, BREACH.others, `You broke faith with ${shortName(p)}`);
  // Fides had a temple on the Capitol: a bond sworn before the gods (an oath, a marriage) broken is perjury
  const sworn = live.some((b) => /oath|marriage|swore|sworn/.test(b.why));
  let god = '';
  if (sworn) {
    const r = rel(s);
    const before = r.pietas;
    r.pietas = Math.max(0, r.pietas - FIDES_PIETAS);
    if (s.flags.prodigyAt === undefined && chance(s, FIDES_SIGN / 100)) { s.flags.prodigyOwed = Math.max(s.flags.prodigyOwed ?? 0, 3_000); s.flags.prodigyAt = s.stats.monthsPlayed + 4; }
    god = `; it was sworn before the gods, and Fides is a goddess (pietas −${Math.round(before - r.pietas)}${s.flags.prodigyAt !== undefined ? '; the household waits for a sign' : ''})`;
  }
  const kinds = live.map((b) => b.kind).join(' and ');
  log(s, `You broke your ${kinds} with ${shortName(p)}: ${how}. Rome remembers who keeps faith.`, 'bad');
  return `You have broken your ${kinds} with ${shortName(p)}: his opinion −${-BREACH.opinion}, his house −${-BREACH.house}, dignitas −${-BREACH.dignitas}${others.length ? `, and every man bound to you hears of it (opinion −${-BREACH.others})` : ''}${god}`;
}

/** A bond that ends without fault on your side (he broke it, or the pact dissolved): removed, no breach. */
export function dissolve(s: GameState, pid: string, kind?: BondKind): void {
  s.player.bonds = bonds(s).filter((b) => b.pid !== pid || b.broken !== undefined || (kind !== undefined && b.kind !== kind));
}

/** At the heir's succession: friendships become the house's, debts pass to the son, broken faith is remembered, fides lapses.
 *  The reason is told of your father now ("how your father saved him from ruin"), built once by inheritWhy. */
export function inheritBonds(s: GameState, tie?: string): void {
  s.player.bonds = bonds(s).filter((b) => b.kind !== 'fides' && s.people[b.pid]?.alive).map((b) => ({ ...b, why: tie ? kinWhy(b.why, tie) : inheritWhy(b.why, 'yours') }));
}
/** The dead man was no father of yours, but a brother, an uncle, a cousin: "you" is he, and your father stays your father. */
export function kinWhy(why: string, tie: string): string {
  const brother = tie === 'brother' || tie === 'half-brother';
  return cleanWhy(why).replace(/\b(your (?:great-)*(?:grand)?father|you were|you are|you have|yourself|yours|your|you)\b/gi, (w) => {
    const k = w.toLowerCase();
    if (/father$/.test(k)) return brother ? w : cap1(`your ${tie}'s ${k.slice(5)}`, w);
    const to = k === 'you were' ? `your ${tie} was` : k === 'you are' ? `your ${tie} is` : k === 'you have' ? `your ${tie} has` : k === 'yourself' ? 'in person' : k === 'you' ? `your ${tie}` : `your ${tie}'s`;
    return cap1(to, w);
  });
}

// ——— an inherited bond's reason, in plain words ———
// A bond's reason (Bond.why) is told from the side of the two men who made it: "he took your son Lucius into his
// following", "a pact made in the warm room of the baths". When it passes to an heir it is retold once, cleanly, for
// the men who hold it now, so that every reader (officia.ts "because of …", the ledger, the trial scenes) reads plain
// English: "how his father took your father's son Lucius into his father's following"; "a pact made in the warm room
// of the baths, between his father and yours". Whose side passed it on:
//   'yours': you inherited it from your father (inheritBonds);
//   'his':   he inherited it from his father (officia.ts deadBonds, a son);
//   'kin':   it passed to the head of his house, a kinsman of the man who made it (officia.ts deadBonds).
export type BondHeir = 'yours' | 'his' | 'kin';

/** Who stands where: 0 is the man himself, 1 his father, 2 his grandfather, 3 his great-grandfather; 'kin' a kinsman. */
type Gen = number | 'kin';
const YOURS = ['you', 'your father', 'your grandfather', 'your great-grandfather'];
const HIS = ['him', 'his father', 'his grandfather', 'his great-grandfather'];
const genOf = (term: string, list: string[]): Gen | undefined => (term === 'his kinsman' && list === HIS ? 'kin' : list.indexOf(term) >= 0 ? list.indexOf(term) : undefined);
const termOf = (g: Gen, list: string[]): string => (g === 'kin' ? 'his kinsman' : list[Math.min(g, list.length - 1)]);
/** ", between his father and yours": the two men who hold a bond whose reason names neither of them. */
function between(mine: Gen, his: Gen): string {
  if (typeof mine === 'number' && mine === his && mine > 0) return `, between ${HIS[Math.min(mine, 3)]} and yours`; // "his father and yours"
  if (mine === 0) return `, between ${termOf(his, HIS)} and you`;
  if (his === 0) return `, between ${termOf(mine, YOURS)} and him`;
  return `, between ${termOf(his, HIS)} and ${termOf(mine, YOURS)}`;
}
/** Read back a "between" ending (either order, "yours" standing for the same generation as his side). */
function parseBetween(why: string): { deed: string; mine: Gen; his: Gen } | undefined {
  const m = /^(.*), between (.+?) and (.+)$/.exec(why);
  if (!m) return undefined;
  const [x, y] = [m[2], m[3]];
  for (const [h, me] of [[x, y], [y, x]] as const) {
    const hg = genOf(h, HIS);
    if (hg === undefined) continue;
    const mg = me === 'yours' ? (typeof hg === 'number' ? hg : undefined) : genOf(me, YOURS);
    if (mg !== undefined) return { deed: m[1], mine: mg, his: hg };
  }
  return undefined;
}
const cap1 = (w: string, like: string) => (/^[A-Z]/.test(like) ? w.charAt(0).toUpperCase() + w.slice(1) : w);
/** "your father's father" is your grandfather, and so on up. */
const tidyGen = (t: string) => t
  .replace(/\b(your|his) father's great-grandfather/gi, '$1 great-great-grandfather')
  .replace(/\b(your|his) father's grandfather/gi, '$1 great-grandfather')
  .replace(/\b(your|his) father's father/gi, '$1 grandfather')
  .replace(/\bhis father's kinsman/gi, 'his kinsman');
/** Retell a deed one generation on, for one side: the man who did it is now the holder's father (or his kinsman). */
function retell(deed: string, side: BondHeir): string {
  let out: string;
  if (side === 'yours') {
    out = deed.replace(/\bthe oath you swore as boys\b/, 'the oath your father swore with him as a boy').replace(/\b(you were|you are|you have|yourself|yours|your|you)\b/gi, (w) => {
      const k = w.toLowerCase();
      const to = k === 'you were' ? 'your father was' : k === 'you are' ? 'your father is' : k === 'you have' ? 'your father has' : k === 'yourself' ? 'in person' : k === 'you' ? 'your father' : "your father's";
      return cap1(to, w);
    });
  } else if (side === 'his') {
    out = deed.replace(/\b(himself|him|his|he)\b/gi, (w) => cap1(w.toLowerCase() === 'his' ? "his father's" : 'his father', w));
  } else {
    // the man who did it, however he is named now ("he", "his father"), is the holder's kinsman
    out = deed.replace(/\bhis (?:great-)*(?:grand)?father('s)?/gi, (w, poss) => cap1(`his kinsman${poss ?? ''}`, w))
      .replace(/\b(himself|him|his|he)\b(?! kinsman)/gi, (w) => cap1(w.toLowerCase() === 'his' ? "his kinsman's" : 'his kinsman', w));
  }
  return tidyGen(out);
}
/** Old saves wrote "your father's: …", "his father's: …", "his kinsman's: …" in front of the reason, nested. */
const LEGACY: [RegExp, BondHeir][] = [[/^your father's: /, 'yours'], [/^his father's: /, 'his'], [/^his kinsman's: /, 'kin']];
function unprefix(why: string): { base: string; sides: BondHeir[] } {
  const sides: BondHeir[] = [];
  let base = why;
  for (let hit = true; hit;) {
    hit = false;
    for (const [re, side] of LEGACY) if (re.test(base)) { base = base.replace(re, ''); sides.unshift(side); hit = true; }
  }
  return { base, sides };
}

/**
 * A bond's reason, retold for the heir who takes it over (see the note above). Built once, when the bond passes: a
 * deed that names its men ("he lent you…") is retold of their fathers; one that names neither ("a pact made in the
 * warm room of the baths") gains an ending that says who holds it now (", between his father and yours").
 */
export function inheritWhy(why: string, side: BondHeir): string {
  const { base, sides } = unprefix(why);
  let out = sides.reduce((w, sd) => step(w, sd), base);
  out = step(out, side);
  return out;
}
/** A reason in plain words: the old prefixes ("his father's: your father's: …") retold as inheritWhy would have. */
export function cleanWhy(why: string): string {
  const { base, sides } = unprefix(why);
  return sides.reduce((w, sd) => step(w, sd), base);
}
function step(why: string, side: BondHeir): string {
  const b = parseBetween(why);
  const deed = b ? b.deed : why;
  const told = retell(deed, side);
  // a leading pronoun is lower-cased, so the readers' "how …" finds it ("You gave him…" → "your father gave him…")
  const lower = told.replace(/^(Your|His|He|You)\b/, (w) => w.toLowerCase());
  if (b) {
    const mine: Gen = side === 'yours' ? (typeof b.mine === 'number' ? b.mine + 1 : b.mine) : b.mine;
    const his: Gen = side === 'his' ? (typeof b.his === 'number' ? b.his + 1 : 'kin') : side === 'kin' ? 'kin' : b.his;
    return `${lower}${between(mine, his)}`;
  }
  if (told !== deed) return lower; // the deed names the man whose side passed it on: retold, it says so itself
  // a deed that names neither man: say who holds it now, read from what the deed already says of the other side
  const mineNow: Gen = side === 'yours' ? 1 : /\byour great-grandfather/i.test(deed) ? 3 : /\byour grandfather/i.test(deed) ? 2 : /\byour father\b/i.test(deed) ? 1 : 0;
  const hisNow: Gen = side === 'his' ? 1 : side === 'kin' ? 'kin' : /\bhis kinsman\b/i.test(deed) ? 'kin' : /\bhis great-grandfather/i.test(deed) ? 3 : /\bhis grandfather/i.test(deed) ? 2 : /\bhis father\b/i.test(deed) ? 1 : 0;
  return `${lower}${between(mineNow, hisNow)}`;
}

/** Called when the Senate votes (senate.ts#resolveMotion): a promised vote is kept, or faith is broken. */
export function keepPledge(s: GameState, motionId: string, vote: 'for' | 'against' | 'abstain'): string {
  const pl = s.sflags.officiaPledge;
  if (!pl) return '';
  const [pid, stance, mid] = pl.split('|');
  if (mid !== motionId) return '';
  delete s.sflags.officiaPledge;
  if (vote === stance) return repay(s, pid);
  return breach(s, pid, vote === 'abstain' ? 'you stayed away from the vote you promised him' : 'you voted against him after giving your word');
}

/** Senators bound to you (sworn friends and men who owe you, still well disposed) who follow your vote. */
export function boundSenators(s: GameState, except?: string): Person[] {
  const kin = new Set(kinSenators(s).map((k) => k.id)); // kinsmen by marriage are counted as kin already
  const ids = new Set(bonds(s).filter((b) => b.broken === undefined && (b.kind === 'amicitia' || b.kind === 'beneficium')).map((b) => b.pid));
  return [...ids].map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && !!p.senator && !p.exiled && p.opinion >= 0 && p.familyId !== s.playerFamilyId && !kin.has(p.id) && p.id !== except);
}

/** A vote you promised a creditor on the motion now before the House (engine/officia.ts), if any. */
export function pledgeOf(s: GameState): { pid: string; stance: 'for' | 'against' } | undefined {
  const pl = s.sflags.officiaPledge;
  if (!pl) return undefined;
  const [pid, stance, mid] = pl.split('|');
  return mid === s.senate.motion?.id ? { pid, stance: stance as 'for' | 'against' } : undefined;
}
