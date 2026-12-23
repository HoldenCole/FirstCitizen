// The dowry returned. A Roman dowry (dos) was the wife's, held by her husband while the marriage lasted; when the
// marriage ended it had to go back, and many a senator was ruined or saved by one. Divorce is settled where it
// happens (engine/family.ts#divorce pays the dowry back on the spot); this module follows the two endings nobody
// settles. When a wife died, a dowry her father had given went back to him, less a fifth for each child, which stayed
// with the husband; if her father was dead it stayed with the husband, unless whoever gave it had taken a promise of
// its return (dos recepticia) (Ulpian, Tituli 6.4-5). When a husband died, his widow had her dowry back from his
// heirs, whole. A dowry in money came back in three yearly instalments, "annua bima trima die" (Tituli 6.8):
// Scipio Aemilianus astonished Rome by paying dowries in full when the law gave him three years (Polybius 31.27),
// while Cicero's letters to Atticus fret for years over repaying Terentia's and dunning Dolabella for Tullia's.
// Aemilius Paullus left so little that his widow's dowry could barely be repaid (Plutarch, Aemilius 39).
// In a divorce the husband kept a sixth for each child, up to three, if the divorce was her fault or her father's,
// and a sixth more for adultery, an eighth for lesser misconduct (Tituli 6.10, 6.12; Cicero, Topica 19): oweDowry
// takes such a divorce from any caller that leaves the dowry to this module. A refusal went to an arbiter told to
// award "quod eius melius aequius erit", whatever is better and fairer (Cicero, De Officiis 3.61). Before Spurius
// Carvilius Ruga's divorce (about 230 BC) Rome knew no action or promise for a dowry at all (Gellius 4.3).
//
// The sum is noted at the wedding (engine/dowryState.ts). A marriage older than that note is estimated as
// engine/family.ts#marriageCandidates offers it (4% of her house's wealth, at least 2,000), when first seen here.
import type { Family, GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { houseOfBirth } from './gensName';
import { chance, clamp, randInt } from './rng';
import { addOpinion, addRelation, age, fmtMoney, fullName, gentes, log, player, shortName } from './util';
import { BREACH, breach } from './bonds';
import { remember } from './rivalState';
import { isWard } from './childState';
import { dowryOfWife } from './dowryState';
import * as fx from './effects';

type Kind = 'death' | 'stip' | 'widow' | 'divorce';
export type Mores = '' | 'adultery' | 'lesser';

/** No action or promise for a dowry before Carvilius Ruga's divorce (Gellius 4.3). */
export const DOS_LAW_YEAR = -230;
/** When her father is dead, the share of houses that took a promise of the dowry's return at the wedding. */
export const STIPULATED = 0.3;
/** A widowed mother under 45 asks for her dowry, to marry again, this often; older, she stays with her son. */
export const WIDOW_REMARRIES = 0.5;
/** A widow mourned ten months before she could marry again. */
const MOURNING = 10;
const HOUSE_PAID = 10;
const BY_PAID = 15;
const HOUSE_KEPT = -10;
const BY_KEPT = -15;
const HOUSE_REFUSED = -25;
const BY_REFUSED = -30;
const LOST = -4;

const pct = (x: number) => `${Math.round(x * 100)}%`;
/** hint fragments, joined with semicolons (names stay capitalised mid-hint) */
const semi = (...parts: string[]) => parts.filter(Boolean).join('; ');
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
/** a change as the player reads it: +10, −10 */
const sg = (d: number) => (d > 0 ? `+${d}` : `−${Math.abs(d)}`);
const he = (p?: Person) => (p?.gender === 'f' ? 'she' : 'he');
const his = (p?: Person) => (p?.gender === 'f' ? 'her' : 'his');
const round100 = (x: number) => Math.round(x / 100) * 100;
const now = (s: GameState) => s.stats.monthsPlayed;

/** The house she was born in: her father's, or the house that bears her name (engine/gensName.ts). */
export const birthHouse = (s: GameState, w: Person): Family | undefined => houseOfBirth(s, w);

/** The dowry she brought (engine/dowryState.ts dowryOfWife). */
export function dowryEstimate(s: GameState, w: Person): number {
  return dowryOfWife(s, w);
}

/** What the law let the husband keep back, as a share of the dowry (Ulpian, Tituli 6.4, 6.10, 6.12). */
export function retentionShare(kind: Kind, kids: number, fault = false, mores: Mores = ''): number {
  if (kind === 'death') return Math.min(1, kids / 5);
  if (kind === 'divorce') return Math.min(1, (fault ? Math.min(3, kids) : 0) / 6 + (mores === 'adultery' ? 1 / 6 : mores === 'lesser' ? 1 / 8 : 0));
  return 0;
}

/** A sum paid over `left` yearly instalments in round hundreds (the last takes what is left). */
export function payments(total: number, left: number): number[] {
  const out: number[] = [];
  for (; left > 0; left--) { const p = left === 1 ? total : Math.min(total, round100(total / left)); out.push(p); total -= p; }
  return out;
}

// —— the claim in hand: one at a time ——
interface Claim { kind: Kind; wid: string; by: string; fam: string; hid: string; mores: Mores; fault: boolean; sum: number; kids: number }
export function claimOf(s: GameState): Claim | undefined {
  const raw = s.sflags.dosClaim;
  if (!raw) return undefined;
  const [kind, wid, by, fam, hid, mores] = raw.split('|');
  return { kind: kind as Kind, wid, by, fam, hid, mores: (mores ?? '') as Mores, fault: !!s.flags.dosClaimFault, sum: s.flags.dosClaimSum ?? 0, kids: s.flags.dosClaimKids ?? 0 };
}
function setClaim(s: GameState, c: Claim, at: number): void {
  s.sflags.dosClaim = [c.kind, c.wid, c.by, c.fam, c.hid, c.mores].join('|');
  s.flags.dosClaimSum = c.sum; s.flags.dosClaimKids = c.kids; s.flags.dosClaimAt = at;
  if (c.fault) s.flags.dosClaimFault = 1; else delete s.flags.dosClaimFault;
}
function clearClaim(s: GameState): void {
  delete s.sflags.dosClaim; delete s.flags.dosClaimSum; delete s.flags.dosClaimKids; delete s.flags.dosClaimAt; delete s.flags.dosClaimFault;
}

/** The whole dowry claimed. */
export const sumOf = (s: GameState) => claimOf(s)?.sum ?? 0;
/** What the law lets you keep back of it. */
export const keepOf = (s: GameState) => { const c = claimOf(s); return c ? Math.min(c.sum, round100(c.sum * retentionShare(c.kind, c.kids, c.fault, c.mores))) : 0; };
/** The yearly payments you would make if `add` joined the instalments (any already running are merged in). */
export function scheduleWith(s: GameState, add: number): number[] {
  const left = s.flags.dosInstLeft ?? 0;
  return payments((left ? s.flags.dosInstOwed ?? 0 : 0) + add, Math.max(left, 3));
}
const seqText = (s: GameState, add: number) => `${(s.flags.dosInstLeft ?? 0) ? 'added to the dowry you are already paying off: ' : ''}${scheduleWith(s, add).map(fmtMoney).join(', ')} denarii a year`;

const house = (s: GameState, id: string): Family | undefined => (id ? s.families[id] : undefined);
const claimant = (s: GameState): Person | undefined => { const c = claimOf(s); return c ? s.people[c.by] : undefined; };
const byName = (s: GameState) => { const p = claimant(s); return p ? shortName(p) : 'her father'; };
const herName = (s: GameState, wid: string) => { const w = s.people[wid]; return w ? shortName(w) : 'your late wife'; };
const houseText = (s: GameState, id: string, d: number) => { const h = house(s, id); return h ? `the ${gentes(h.nomen)} ${sg(d)}` : ''; };

/** The men bound to you by her marriage (engine/bonds.ts), still alive and still in good faith. */
function marriageBonds(s: GameState, w: Person | undefined): string[] {
  if (!w) return [];
  return [...new Set((s.player.bonds ?? []).filter((b) => b.broken === undefined && b.why.includes('the marriage of') && b.why.includes(fullName(w)) && s.people[b.pid]?.alive).map((b) => b.pid))];
}
const bondHint = (s: GameState, wid: string) => {
  const pids = marriageBonds(s, s.people[wid]);
  if (!pids.length) return '';
  return `you break faith with ${pids.map((id) => shortName(s.people[id])).join(' and ')}, bound to you by the marriage (his opinion ${sg(BREACH.opinion)}, his house ${sg(BREACH.house)}, dignitas ${sg(BREACH.dignitas)}, your other sworn friends ${sg(BREACH.others)}; sworn before the gods, pietas −6, and Fides may send a sign)`;
};

// —— instalments: one schedule, paid each year on the month it fell due ——
function scheduleInstalments(s: GameState, amount: number, fam: string, wid: string): void {
  if (amount <= 0) return;
  const left = s.flags.dosInstLeft ?? 0;
  s.flags.dosInstOwed = (left ? s.flags.dosInstOwed ?? 0 : 0) + amount;
  s.flags.dosInstLeft = Math.max(left, 3);
  if (!left) s.flags.dosInstNext = now(s) + 12;
  s.sflags.dosInstFam = fam;
  s.sflags.dosInstW = wid;
}
function payInstalment(s: GameState): void {
  const left = s.flags.dosInstLeft ?? 0;
  if (!left || now(s) < (s.flags.dosInstNext ?? Infinity)) return;
  const owed = s.flags.dosInstOwed ?? 0;
  const p = payments(owed, left)[0];
  const short = s.player.money < p;
  s.player.money -= p;
  const h = house(s, s.sflags.dosInstFam ?? '');
  const to = h ? `the ${gentes(h.nomen)}` : herName(s, s.sflags.dosInstW ?? '');
  const ord = left === 1 ? 'last' : left === 2 ? 'second' : 'first';
  log(s, `The ${ord} instalment of ${herName(s, s.sflags.dosInstW ?? '')}'s dowry falls due: ${fmtMoney(p)} denarii go to ${to}${left > 1 ? ` (${fmtMoney(owed - p)} denarii still to come)` : '. The dowry is repaid in full'}.${short ? ' Your strongbox could not cover it, and your steward borrowed the rest.' : ''}`, 'family');
  if (left > 1) { s.flags.dosInstLeft = left - 1; s.flags.dosInstOwed = owed - p; s.flags.dosInstNext = (s.flags.dosInstNext ?? now(s)) + 12; return; }
  delete s.flags.dosInstLeft; delete s.flags.dosInstOwed; delete s.flags.dosInstNext; delete s.sflags.dosInstFam; delete s.sflags.dosInstW;
}

// —— the suit, when a claim is refused or what you kept back is contested ——
interface Suit { kind: 'refused' | 'retained'; fam: string; wid: string; by: string; claim: Kind; stake: number }
export function suitOf(s: GameState): Suit | undefined {
  const raw = s.sflags.dosSuit;
  if (!raw) return undefined;
  const [kind, fam, wid, by, claim] = raw.split('|');
  return { kind: kind as Suit['kind'], fam, wid, by, claim: (claim || 'death') as Kind, stake: s.flags.dosStake ?? 0 };
}
function setSuit(s: GameState, kind: Suit['kind'], c: Claim, stake: number): void {
  s.sflags.dosSuit = [kind, c.fam, c.wid, c.by, c.kind].join('|');
  s.flags.dosStake = stake;
  s.flags.dosSuitAt = now(s) + randInt(s, 3, 6);
}
function clearSuit(s: GameState): void { delete s.sflags.dosSuit; delete s.flags.dosStake; delete s.flags.dosSuitAt; }
const stakeOf = (s: GameState) => suitOf(s)?.stake ?? 0;
/** Your own speech before the arbiter: easy when the law is with you, hard when you refused outright. */
export const pleadOdds = (s: GameState) => fx.checkChance(s, 'oratory', suitOf(s)?.kind === 'retained' ? 8 : 13);
/** A jurist and an advocate in your place. */
export const advocateOdds = (s: GameState) => (suitOf(s)?.kind === 'retained' ? 0.65 : 0.4);
export const advocateFee = (s: GameState) => round100(Math.max(1000, stakeOf(s) * 0.1));
/** What you kept back goes to an arbiter: likelier the less the claimant thinks of you. */
export const contestOdds = (s: GameState) => clamp(0.35 - (claimant(s)?.opinion ?? 0) / 200, 0.1, 0.6);
const wonText = (s: GameState) => { const t = houseText(s, suitOf(s)?.fam ?? '', HOUSE_KEPT); return t ? ` (${t})` : ''; };
const suitBy = (s: GameState) => { const u = suitOf(s); const p = u ? s.people[u.by] : undefined; return p ? shortName(p) : 'her family'; };

// —— noticing the end of a marriage ——
function kidsOf(s: GameState, w: Person, hid: string): number {
  return w.childrenIds.filter((id) => { const k = s.people[id]; return !!k?.alive && k.fatherId === hid; }).length;
}

function owe(s: GameState, kind: 'death' | 'widow', w: Person, h: Person, sum: number): void {
  if (s.year < DOS_LAW_YEAR || sum <= 0) return;
  const home = birthHouse(s, w);
  const father = w.fatherId ? s.people[w.fatherId] : undefined;
  const kids = kidsOf(s, w, h.id);
  const yours = h.id === s.playerId ? 'you' : 'your house';
  if (kind === 'death') {
    if (father?.alive) {
      if (kids >= 5) { log(s, `${shortName(w)}'s dowry of ${fmtMoney(sum)} denarii stays with ${yours}: the law leaves the husband a fifth for each child, and she bore ${kids}.`, 'family'); return; }
      setClaim(s, { kind, wid: w.id, by: father.id, fam: home?.id ?? '', hid: h.id, mores: '', fault: false, sum, kids }, now(s) + randInt(s, 2, 4));
      return;
    }
    const head = home?.headId ? s.people[home.headId] : undefined;
    if (home && head?.alive && head.id !== s.playerId && chance(s, STIPULATED)) {
      setClaim(s, { kind: 'stip', wid: w.id, by: head.id, fam: home.id, hid: h.id, mores: '', fault: false, sum, kids }, now(s) + randInt(s, 2, 4));
      return;
    }
    log(s, `${shortName(w)}'s father is dead, so her dowry of ${fmtMoney(sum)} denarii stays with ${yours}: a wife's dowry goes back only to the father who gave it.`, 'family');
    return;
  }
  // the husband died: the widow, or her father for her, has it back from his heirs
  if (player(s).motherId === w.id && (age(s, w) >= 45 || !chance(s, WIDOW_REMARRIES))) {
    log(s, `Your mother ${shortName(w)} stays on in your house as a widow, and her dowry of ${fmtMoney(sum)} denarii stays in the estate.`, 'family');
    return;
  }
  const by = father?.alive ? father : w;
  setClaim(s, { kind, wid: w.id, by: by.id, fam: home?.id ?? '', hid: h.id, mores: '', fault: false, sum, kids }, now(s) + MOURNING);
}

/** Follow the head of the house's marriage; when it ends, see whether a dowry is owed. Pure bookkeeping: no dice unless it ended. */
function watch(s: GameState): void {
  const wid = s.sflags.dosWife;
  const pc = player(s);
  if (wid) {
    const hid = s.sflags.dosHusband ?? '';
    if (hid === s.playerId && pc.spouseId === wid && s.people[wid]?.alive) return; // still married
    if (s.sflags.dosClaim) return; // one claim at a time: this ending waits until the last claim is answered
    const w = s.people[wid];
    const h = s.people[hid];
    const sum = s.flags.dosSum ?? 0;
    delete s.sflags.dosWife; delete s.sflags.dosHusband; delete s.flags.dosSum;
    if (w && h && !w.alive && w.spouseId === h.id) owe(s, 'death', w, h, sum);
    else if (w && h && w.alive && !h.alive && h.spouseId === w.id) owe(s, 'widow', w, h, sum);
    // anything else was a divorce, and engine/family.ts#divorce settled the dowry there and then
  }
  const sp = pc.spouseId ? s.people[pc.spouseId] : undefined;
  if (!s.sflags.dosWife && sp?.alive && sp.gender === 'f') {
    s.sflags.dosWife = sp.id;
    s.sflags.dosHusband = s.playerId;
    s.flags.dosSum = dowryEstimate(s, sp);
  }
}

/**
 * A divorce whose caller leaves the dowry to this module (the game's own divorces settle it at once, in
 * engine/family.ts#divorce). `fault`: the divorce was her doing or her father's; `mores`: her proven adultery, or
 * lesser misconduct. Call it after the marriage is dissolved. Returns false if a claim is already in hand.
 */
export function oweDowry(s: GameState, w: Person, opts: { fault?: boolean; mores?: Mores } = {}): boolean {
  if (s.year < DOS_LAW_YEAR || s.sflags.dosClaim) return false;
  const home = birthHouse(s, w);
  const father = w.fatherId ? s.people[w.fatherId] : undefined;
  // a woman in her father's power sued with him; one in her own power sued herself (Tituli 6.6)
  const by = father?.alive ? father : w;
  const sum = dowryEstimate(s, w);
  if (s.sflags.dosWife === w.id) { delete s.sflags.dosWife; delete s.sflags.dosHusband; delete s.flags.dosSum; }
  setClaim(s, { kind: 'divorce', wid: w.id, by: by.id, fam: home?.id ?? '', hid: s.playerId, mores: opts.mores ?? '', fault: !!opts.fault, sum, kids: kidsOf(s, w, s.playerId) }, now(s) + randInt(s, 1, 3));
  return true;
}

/**
 * Monthly: instalments fall due and marriages are watched whatever else the month holds; the claim comes when its
 * time is up (after the funeral, or the widow's ten months), and the suit when the arbiter sits. Both are timed
 * consequences of what happened, not chance scenes, so they need no cooldown of their own.
 */
export function dosMonthly(s: GameState): void {
  if (s.gameOver) return;
  payInstalment(s);
  watch(s);
  if (s.pending.length || player(s).exiled) return;
  const c = claimOf(s);
  if (c && now(s) >= (s.flags.dosClaimAt ?? 0)) {
    const by = s.people[c.by];
    if (!by?.alive) {
      // the claim was his own: an action on a dowry passed to an heir only if the husband had already delayed (Tituli 6.7)
      clearClaim(s);
      log(s, `${by ? shortName(by) : 'Her father'} has died before ${by?.gender === 'f' ? 'she' : 'he'} could ask for ${c.by === c.wid ? 'her' : `${herName(s, c.wid)}'s`} dowry. It stays with your house.`, 'family');
      return;
    }
    if (isWard(s)) {
      // a boy's guardian takes every right the law gives and pays the rest as slowly as it allows
      const keep = keepOf(s);
      scheduleInstalments(s, c.sum - keep, c.fam, c.wid);
      clearClaim(s);
      log(s, `${shortName(by)} asks for ${by.id === c.wid ? 'her' : `${herName(s, c.wid)}'s`} dowry${by.id === c.wid ? ' back' : ''}. Your guardian ${keep ? `keeps back the ${fmtMoney(keep)} denarii the law allows and ` : ''}agrees to repay ${fmtMoney(c.sum - keep)} denarii in three yearly instalments.`, 'family');
      return;
    }
    s.pending.push({ eventId: 'dos_claim', ctx: { wid: c.wid } });
    return;
  }
  const u = suitOf(s);
  if (u && now(s) >= (s.flags.dosSuitAt ?? 0)) {
    if (isWard(s)) {
      clearSuit(s);
      s.player.money -= u.stake;
      log(s, `Your guardian will not fight a dowry suit with a boy's estate: he settles with ${suitBy(s)} for ${fmtMoney(u.stake)} denarii.`, 'family');
      return;
    }
    s.pending.push({ eventId: 'dos_suit', ctx: { wid: u.wid } });
  }
}

// —— the scenes ——
const WORDS = ['no', 'one', 'two', 'three'];
function claimText(s: GameState): string {
  const c = claimOf(s);
  if (!c) return '';
  const w = s.people[c.wid];
  const h = s.people[c.hid];
  const her = herName(s, c.wid);
  const by = byName(s);
  const sum = fmtMoney(c.sum);
  const mine = c.hid === s.playerId;
  const married = mine ? 'when she married you' : `when she married ${h ? shortName(h) : 'your predecessor'}`;
  const instal = 'A dowry in money may come back in three yearly instalments.';
  if (c.kind === 'death') {
    const kids = c.kids ? `The same law leaves a fifth of it with the husband for each child she bore: ${c.kids} living, so ${fmtMoney(keepOf(s))} denarii may stay with you, if you insist on it.` : 'She leaves no living children, so the law leaves the husband nothing of it.';
    const comes = s.player.inRome ? 'comes to your atrium in a dark toga, with a freedman carrying the marriage tablets. He does not sit.' : 'sends his freedman after you with the marriage tablets and a letter in his own hand.';
    return `The mourning for ${her} is barely over when ${by}, her father, ${comes} Her dowry, ${sum} denarii, came from his house ${married}, and with his daughter dead the law sends a dowry back to the father who gave it. ${kids} ${instal} ${mine ? 'He waits to hear what kind of son-in-law you were.' : 'He waits to hear what kind of heir you are.'}`;
  }
  if (c.kind === 'stip') {
    const home = house(s, c.fam);
    return `${her}'s father is dead, and when a wife dies, a dowry whose giver is dead stays with her husband. But ${by}, head of the ${home ? gentes(home.nomen) : 'house she was born in'}, has brought the tablet of the promise his house took ${married}: the dowry, ${sum} denarii, to come back to them when the marriage ended. A promised dowry comes back whole, with nothing kept back for children. ${instal}`;
  }
  if (c.kind === 'widow') {
    const dead = h ? shortName(h) : 'her husband';
    const whose = h && player(s).fatherId === h.id ? `your father, ${dead}` : dead;
    const who = w && player(s).motherId === w.id ? `Your mother has mourned ${whose} for the ten months a widow must, and means to marry again.` : `${her}, widow of ${whose}, has mourned him for the ten months a widow must.`;
    const asks = c.by === c.wid ? `She asks for her dowry back from the estate: ${sum} denarii.` : `Her father, ${by}, asks for her dowry back from the estate: ${sum} denarii.`;
    return `${who} ${asks} When a husband dies, his widow's dowry goes back to her whole: nothing is kept back for the children.${s.year >= -160 ? ' Aemilius Paullus, who conquered Macedon, left so little that his widow\'s dowry could barely be repaid from his estate.' : ''} ${instal}`;
  }
  const n = Math.min(3, c.kids);
  const fault = c.fault ? (n ? `The divorce was her doing, so the law lets you keep a sixth for each child, up to three: ${WORDS[n]} sixth${n > 1 ? 's' : ''}.` : 'The divorce was her doing, but she bore you no children to keep anything back for.') : 'The divorce was your doing, so nothing may be kept back for the children.';
  const mores = c.mores === 'adultery' ? ' Her adultery is proven: the law lets you keep a sixth more.' : c.mores === 'lesser' ? ' Her conduct lets you claim an eighth more.' : '';
  // a woman with no father living sues in her own name; and what the verdict (or the law) leaves with you is said here,
  // so the claim agrees with what you were told when the marriage ended
  const whose = c.by === c.wid ? 'her' : `${her}'s`;
  const owed = keepOf(s) > 0 ? ` So ${fmtMoney(keepOf(s))} denarii of it may stay with you, and ${fmtMoney(c.sum - keepOf(s))} denarii must go back.` : '';
  return `${by} asks for ${whose} dowry, ${sum} denarii when it was paid: the marriage is over, and a dowry outlives the marriage it was given for. ${fault}${mores}${owed} ${instal}${s.year >= -45 ? ' Cicero spent years paying back Terentia\'s.' : ''}`;
}

const keptWhy = (s: GameState) => {
  const c = claimOf(s);
  if (!c) return '';
  if (c.kind === 'death') return `a fifth for each of ${c.kids} children`;
  const n = c.fault ? Math.min(3, c.kids) : 0;
  return [n ? `${WORDS[n]} sixth${n > 1 ? 's' : ''} for the children` : '', c.mores === 'adultery' ? 'a sixth for her adultery' : c.mores === 'lesser' ? 'an eighth for her conduct' : ''].filter(Boolean).join(' and ');
};
function keepBlocked(s: GameState): string | null {
  const c = claimOf(s);
  if (!c) return 'Nothing is claimed.';
  if (c.kind === 'stip') return 'A promised dowry comes back whole: the law\'s retentions hold only in the action on a dowry.';
  if (c.kind === 'widow') return 'Nothing may be kept back from a widow\'s dowry: the retentions are for a wife\'s death, or a divorce that was her fault.';
  if (suitOf(s)) return 'You are already before an arbiter over a dowry.';
  if (!keepOf(s)) return c.kind === 'death' ? 'She left no living children: the law leaves you nothing to keep back.' : 'The divorce was not her fault, and nothing is proven against her: the law lets you keep nothing back.';
  return null;
}
const fam = (s: GameState) => claimOf(s)?.fam ?? '';

const EV: Record<string, EventDef> = {
  dos_claim: {
    id: 'dos_claim', image: '⚖', title: (s) => ({ death: 'Her Dowry Goes Home', stip: 'The Promise of Return', widow: 'The Widow\'s Dowry', divorce: 'The Dowry Returned' })[claimOf(s)?.kind ?? 'death'],
    valid: (s) => { const c = claimOf(s); return !!c && !!s.people[c.by]?.alive; },
    text: (s) => claimText(s),
    options: [
      { label: 'Give it all back, at once.', hint: (s) => semi(`−${fmtMoney(sumOf(s))} denarii now`, houseText(s, fam(s), HOUSE_PAID), `${byName(s)}'s opinion ${sg(BY_PAID)}`, 'dignitas +2'),
        blocked: (s) => (s.player.money < sumOf(s) ? `You need ${fmtMoney(sumOf(s))} denarii.` : null),
        effect: (s) => {
          const c = claimOf(s)!; const by = s.people[c.by]; const h = house(s, c.fam);
          clearClaim(s);
          addOpinion(by, BY_PAID, 'You gave back the dowry at once, and whole');
          if (h) addRelation(s, h.id, HOUSE_PAID);
          return fx.join(`The coin is counted out before witnesses, every denarius of it, when the law would have let you take three years. ${shortName(by)} has nothing to say against you, and Rome hears of it.`, cap(semi(fx.money(s, -c.sum), h ? `the ${gentes(h.nomen)} ${sg(HOUSE_PAID)}` : '', `${his(by)} opinion ${sg(BY_PAID)}`, fx.dignitas(s, 2))));
        } },
      { label: 'Pay it in three yearly instalments, as the law allows.', hint: (s) => `Nothing now; then ${seqText(s, sumOf(s))}, the first in 12 months`,
        effect: (s) => {
          const c = claimOf(s)!; const by = s.people[c.by];
          const seq = seqText(s, c.sum);
          scheduleInstalments(s, c.sum, c.fam, c.wid);
          clearClaim(s);
          return `Your steward and ${shortName(by)}'s freedman write it into both houses' account books: ${seq}, the first a year from now. It is what the law allows, and everyone knows it.`;
        } },
      { label: 'Keep back what the law allows, and pay the rest by instalments.', labelFn: (s) => (claimOf(s)?.kind === 'death' ? 'Keep a fifth for each child, and pay the rest by instalments.' : 'Keep back what the law allows, and pay the rest by instalments.'),
        hint: (s) => {
          const k = keepOf(s); const rest = sumOf(s) - k;
          if (!k) return 'You would keep 0 denarii: the law allows nothing to be kept back here';
          return semi(`You keep ${fmtMoney(k)} denarii (${keptWhy(s)})`, `the other ${fmtMoney(rest)} denarii as ${seqText(s, rest)}, the first in 12 months`, houseText(s, fam(s), HOUSE_KEPT), `${byName(s)}'s opinion ${sg(BY_KEPT)}`, `${pct(contestOdds(s))} ${he(claimant(s))} contests it before an arbiter (${fmtMoney(k)} denarii at stake)`);
        },
        blocked: keepBlocked,
        effect: (s) => {
          const c = claimOf(s)!; const by = s.people[c.by]; const h = house(s, c.fam);
          const keep = keepOf(s); const rest = c.sum - keep; const why = keptWhy(s);
          const contest = contestOdds(s); // before the opinion falls: the odds the hint showed
          const seq = seqText(s, rest);
          scheduleInstalments(s, rest, c.fam, c.wid);
          addOpinion(by, BY_KEPT, 'You kept back part of the dowry');
          if (h) addRelation(s, h.id, HOUSE_KEPT);
          const sued = chance(s, contest);
          if (sued) setSuit(s, 'retained', c, keep);
          clearClaim(s);
          const face = c.kind === 'death' ? `${shortName(by)} hears his grandchildren reckoned in coin, and his face closes.` : `${shortName(by)} hears the law read out like a charge, and does not forget it.`;
          return fx.join(`Your advocate reads the law aloud: ${why}.`, face, cap(semi(`you keep ${fmtMoney(keep)} denarii, and pay the rest as ${seq}`, h ? `the ${gentes(h.nomen)} ${sg(HOUSE_KEPT)}` : '', `${his(by)} opinion ${sg(BY_KEPT)}`)) + '.', sued ? `${cap(he(by))} goes to the praetor for an arbiter (${fmtMoney(keep)} denarii at stake).` : `${cap(he(by))} lets it lie.`);
        } },
      { label: 'Refuse. The money stays in your house.',
        hint: (s) => { const ht = houseText(s, fam(s), HOUSE_REFUSED); return semi(`The ${fmtMoney(sumOf(s))} denarii stay with you for now`, ht ? `${ht}, and your alliance with them ends` : '', `${byName(s)}'s opinion ${sg(BY_REFUSED)}`, bondHint(s, claimOf(s)?.wid ?? ''), `${he(claimant(s))} takes you before an arbiter within 3–6 months (${fmtMoney(sumOf(s))} denarii at stake)`); },
        blocked: (s) => (suitOf(s) ? 'You are already before an arbiter over a dowry.' : null),
        effect: (s) => {
          const c = claimOf(s)!; const by = s.people[c.by]; const h = house(s, c.fam); const w = s.people[c.wid];
          const bonds = marriageBonds(s, w).map((pid) => breach(s, pid, `you kept ${herName(s, c.wid)}'s dowry`)).filter(Boolean);
          addOpinion(by, BY_REFUSED, 'You refused to give back the dowry');
          if (h) {
            addRelation(s, h.id, HOUSE_REFUSED);
            h.alliance = false;
            delete s.flags[`alliance_${h.id}`];
            remember(s, h.id, `you kept the dowry of ${w ? fullName(w) : 'a daughter of their house'}`, 'insult');
          }
          setSuit(s, 'refused', c, c.sum);
          clearClaim(s);
          return fx.join(`"The dowry went on her household, and on her," you tell ${shortName(by)}, "and there is nothing left to give back." ${cap(he(by))} leaves without a word, and goes to the praetor for an arbiter.`, cap(semi(h ? `the ${gentes(h.nomen)} ${sg(HOUSE_REFUSED)}, and your alliance with them is over` : '', `${his(by)} opinion ${sg(BY_REFUSED)}`)) + '.', ...bonds);
        } },
    ],
  },
  dos_suit: {
    id: 'dos_suit', image: '🏛', title: () => 'Before the Arbiter',
    valid: (s) => !!suitOf(s),
    text: (s) => {
      const u = suitOf(s);
      if (!u) return '';
      const her = herName(s, u.wid);
      const what = u.kind === 'refused' ? `You refused to give back ${her}'s dowry, and ${suitBy(s)} means to have it, all of it.` : `You kept back part of ${her}'s dowry, as the law allows, and ${suitBy(s)} asks the arbiter to allow you none of it.`;
      return `The praetor has given ${suitBy(s)} an arbiter, and the arbiter sits on his folding chair under the portico with the formula before him: whatever is the better and fairer. ${what} Her house's freedmen fill one bench, your clients the other. ${fmtMoney(u.stake)} denarii are at stake.`;
    },
    options: [
      { label: 'Plead your own case.', hint: (s) => `Oratory check ${pct(pleadOdds(s))}: you keep the ${fmtMoney(stakeOf(s))}${wonText(s)}; otherwise the arbiter orders it paid at once (−${fmtMoney(stakeOf(s))} denarii) and dignitas ${sg(LOST)}`,
        effect: (s) => verdict(s, pleadOdds(s), 'You speak for yourself, an hour by the water-clock.') },
      { label: 'Retain a jurist and an advocate.', hint: (s) => `−${fmtMoney(advocateFee(s))} denarii${s.year >= 47 ? ' (the fee the law has allowed since Claudius)' : s.year >= -204 ? ' in gifts (the Cincian law forbids fees)' : ''}; ${pct(advocateOdds(s))}: you keep the ${fmtMoney(stakeOf(s))}${wonText(s)}; otherwise −${fmtMoney(stakeOf(s))} denarii and dignitas ${sg(LOST)}`,
        blocked: (s) => (s.player.money < advocateFee(s) ? `You need ${fmtMoney(advocateFee(s))} denarii.` : null),
        effect: (s) => { const p = advocateOdds(s); return fx.join(`${fx.money(s, -advocateFee(s))} to a jurist who knows every opinion on dowries since Carvilius, and an advocate who speaks for you.`, verdict(s, p, '')); } },
      { label: 'Settle before the hearing.', hint: (s) => { const u = suitOf(s); const by = u ? s.people[u.by] : undefined; return semi(`−${fmtMoney(stakeOf(s))} denarii now`, houseText(s, u?.fam ?? '', HOUSE_PAID), by?.alive ? `${shortName(by)}'s opinion +10` : ''); },
        blocked: (s) => (s.player.money < stakeOf(s) ? `You need ${fmtMoney(stakeOf(s))} denarii.` : null),
        effect: (s) => {
          const u = suitOf(s)!; const by = s.people[u.by]; const h = house(s, u.fam);
          clearSuit(s);
          if (by?.alive) addOpinion(by, 10, 'You settled the dowry suit');
          if (h) addRelation(s, h.id, HOUSE_PAID);
          return fx.join('Your steward meets their freedman on the steps of the basilica, and the arbiter goes home early.', cap(semi(fx.money(s, -u.stake), h ? `the ${gentes(h.nomen)} ${sg(HOUSE_PAID)}` : '', by?.alive ? `${shortName(by)}'s opinion +10` : '')));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);

function verdict(s: GameState, p: number, how: string): string {
  const u = suitOf(s)!;
  const h = house(s, u.fam);
  const won = chance(s, p);
  clearSuit(s);
  if (won) {
    if (h) addRelation(s, h.id, HOUSE_KEPT);
    const spent = u.claim === 'widow' ? 'on her own keeping all the years of the marriage' : u.claim === 'divorce' ? 'on her household' : 'on her household and her funeral';
    const why = u.kind === 'retained' ? 'The arbiter finds the law plain: what you kept back stays kept.' : `Your steward's accounts show the dowry spent ${spent}, and the arbiter, doing what is fairer, finds nothing more owed.`;
    return fx.join(how, why, h ? `The ${gentes(h.nomen)} ${sg(HOUSE_KEPT)}.` : '');
  }
  return fx.join(how, `The arbiter finds for ${h ? `the ${gentes(h.nomen)}` : 'her'} and orders the ${fmtMoney(u.stake)} denarii paid within thirty days.`, semi(fx.money(s, -u.stake), fx.dignitas(s, LOST)));
}
