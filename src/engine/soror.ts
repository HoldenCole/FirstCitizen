// The sister. A Roman woman's life ran through her brothers'. When the father was dead, the brother who headed the
// house gave his sister in marriage, and her dowry came out of the family estate; until Claudius abolished it, her
// nearest agnate, usually that brother, was her guardian, and she could promise no dowry without his authority (Gaius,
// Institutes 1.155, 1.157, 1.171; Cicero, Pro Flacco 84). A marriage made peace between houses: the young Caesar gave
// his sister Octavia to Antony to seal the pact of Brundisium in 40 BC (Plutarch, Antony 31; Appian, Civil Wars 5.64),
// at Tarentum in 37 BC she went between her brother and her husband and sent them away friends (Antony 35), and in
// 35 BC she brought Antony two thousand picked soldiers (Antony 53). Long before, the Sabine women had run between
// their fathers and their husbands and stopped a battle (Livy 1.13). A broken marriage made enemies: when Pompey
// divorced Mucia, half-sister of the Metelli, her brothers turned against him (Plutarch, Pompey 42; Cicero, ad Atticum
// 1.12.3; Dio 37.49). A divorce was spoken in the old words "keep your things to yourself" (Gaius, Digest 24.2.2.1),
// and the children stayed with their father: Drusus, born in Augustus' house three months after Livia married him, was
// sent home to his father (Dio 48.44). A sister's name was her brother's: in 56 BC Cicero, defending Caelius, made
// Clodia, sister of his enemy Clodius, the whole of the case, "the Medea of the Palatine" with her gardens on the Tiber,
// and slipped, on purpose, into calling Clodius her husband (Pro Caelio 18, 32-36); Catullus had sung her as Lesbia
// (Apuleius, Apology 10). The Twelve Tables punished an evil song (Cicero, Republic 4.12), the praetor's edict gave an
// action against a man who shamed another in public (Digest 47.10.15), and Augustus brought scandalous writings under
// the law of treason (Tacitus, Annals 1.72) and had them burned (Dio 56.27). Widows came home: Cato and his half-sister
// Servilia were brought up in the house of their mother's brother, Livius Drusus (Plutarch, Cato Minor 1), and
// Servilia's son Brutus was adopted by her brother and styled Q. Caepio Brutus (Cicero, Philippics 10.25-26). A boy in
// his own power could be adopted only by a vote of the people, and in the Republic not before puberty (Gaius 1.99-102).
// Constantine let a wife leave her husband only if he was a murderer, a poisoner or a violator of tombs (Codex
// Theodosianus 3.16.1, AD 331).
//
// What it keeps: sflags.soror_<her id> holds a letter for each scene she has had (S her match, I the go-between, F the
// scandal, V her widowhood), each once in her life, and flags.sororAt the month of the last scene. "Not yet" to her
// suitors takes the S away again and sets flags.sororWait_<her id>, the month the houses may send again; while it is
// set she may be asked for until LATE_MAX, and it goes when she marries, dies or leaves the house. A widow taken under
// your roof is listed in sflags.sororKept, with her yearly keep in flags.sorKeep_<id> and the month she came in
// flags.sorKeepAt_<id>; the keep stops by itself when she dies, marries again or leaves the house. Every key is hers,
// not the head's, so none needs clearing at a succession: a widowed aunt stays on, kept by the heir. Weddings are
// engine/family.ts#marry (it moves her into his house and pays the dowry engine/rivalDeals.ts#dowryOf shows), and an
// adoption is family.ts#adopt.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import * as fx from './effects';
import { addOpinion, addRelation, age, fmtMoney, fullName, gentes, hasHeld, log, player, playerFamilyMembers, rankOf, sgn, shortName, yearsBetween, wearsPurple, WED_AGE } from './util';
import { adopt, marry, relationLabel } from './family';
import { dowryOf } from './rivalDeals';
import { NO_WEDDING_MONTHS } from './nuptiae';
import { birthHouse } from './dos';
import { enemyOf, remember, rivals } from './rivalState';
import { BREACH, bonds, breach } from './bonds';
import { isWard } from './childState';
import { veiled } from './virgoState';

type Ctx = Parameters<EventDef['text']>[1];

/** The youngest head of the house these scenes come to (a boy's guardian settles his sisters' affairs). */
export const MIN_AGE = 18;
/** Months between two scenes of a sister's life; a widowhood, which follows a death, waits only WIDOW_GAP. */
export const COOLDOWN = 24;
export const WIDOW_GAP = 6;
/** Monthly chances, in a month when the scene's premise holds. */
export const MATCH_CHANCE = 0.04;
export const MEDIATE_CHANCE = 0.03;
export const FAMA_CHANCE = 0.004;
export const WIDOW_CHANCE = 0.2;
/** Her age for the match. */
export const MATCH_MIN = WED_AGE;
export const MATCH_MAX = 22;
/** "Not yet": the houses may send again after WAIT_YEARS, and a girl kept at home may be asked for until LATE_MAX. */
export const WAIT_YEARS = 2;
export const LATE_MAX = 24;
/** Below this, her husband's opinion of you, or his house's relation, puts her between two houses. */
export const STRAIN = -10;
/** A husband's death is fresh news for this many years. */
export const WIDOW_YEARS = 2;
/** The scandal: a grown woman, and a Rome of open courts and poets (the Republic and the Principate). */
export const FAMA_AGE = 20;
export const FAMA_UNTIL = 284;
/** A boy in his own power could be adopted only past puberty (Gaius 1.102). */
export const ADOPT_AGE = 14;
/** Constantine's law on divorce (Codex Theodosianus 3.16.1). */
export const NO_DIVORCE_FROM = 331;
/** By the end of Claudius' reign his law had ended the agnates' guardianship of women (Gaius 1.157, 1.171). */
const CLAUDIAN_LAW = 54;
/** A house with less than this is not sent suitors (as engine/nuptiae.ts has it for daughters). */
const MIN_MONEY = 3000;
/** A widow's keep a year, and each child's under sixteen. */
export const KEEP_HER = 600;
export const KEEP_CHILD = 300;
/** Her children's opinion of you, each year she lives under your roof. */
export const KEEP_KIDS_YEARLY = 5;
/** A widow's opinion lost in a year the house cannot pay her whole keep. */
export const KEEP_SHORT = 10;

// what each choice does, named once so that the hints and the effects cannot drift apart
// engine/family.ts#marry itself: his house, the groom, and each of his kin
const WED_HOUSE = 30;
const WED_HIM = 20;
const WED_KIN = 15;
const RICH_INF = 3;
const RICH_HER = -5;
const RIVAL_HOUSE = 15;
const RIVAL_HER = -10;
const CONS_DIG = 3;
const CONS_HER = -15;
const LOVE_HER = 25;
const LOVE_DIG = -1;
const WAIT_HER = 5;
const WAIT_HOUSE = -3;
const MED_HIM = 20;
const MED_HOUSE = 15;
const MED_HER = 10;
const MED_FAIL_HIM = -5;
const MED_FAIL_HER = 5;
const REFUSE_HER = -10;
const LEAVE_HIM = -30;
const LEAVE_HOUSE = -35;
const LEAVE_HER = -15;
const DEF_DIG = 3;
const DEF_HER = 20;
const DEF_FOE = -10;
const DEF_FAIL_DIG = -3;
const DEF_FAIL_HER = 10;
const HUSH_HER = 5;
const DISOWN_HER = -30;
const DISOWN_DIG = 1;
const DISOWN_POP = -3;
const TAKE_HER = 25;
const TAKE_KIDS = 15;
// engine/family.ts#adopt itself: the boy's opinion of you, and his father's house
const ADOPTED_OPINION = 70;
const ADOPTED_HOUSE = 15;
const STAY_HER = -10;
const STAY_HOUSE = 5;

const pct = (x: number) => `${Math.round(x * 100)}%`;
const now = (s: GameState) => s.stats.monthsPlayed;
const round100 = (x: number) => Math.round(x / 100) * 100;
const P = (s: GameState, id: unknown): Person | undefined => (id ? s.people[String(id)] : undefined);
const W = (s: GameState, c: Ctx) => P(s, c.sid);
const houseOf = (s: GameState, p: Person) => `the ${gentes(s.families[p.familyId]?.nomen ?? p.nomen)}`;
const Cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const WORDS = ['no', 'one', 'two', 'three', 'four'];

/** Your sisters, of both your parents or of one (Servilia was Cato's sister by their mother), wherever they live now. */
export function sisters(s: GameState): Person[] {
  const pc = player(s);
  const out = new Map<string, Person>();
  for (const pid of [pc.motherId, pc.fatherId]) {
    const parent = pid ? s.people[pid] : undefined;
    for (const id of parent?.childrenIds ?? []) {
      const p = s.people[id];
      if (!p || p.id === pc.id || p.gender !== 'f' || !p.alive || p.exiled || p.vestal !== undefined || veiled(s, p)) continue;
      if ((!!p.motherId && p.motherId === pc.motherId) || (!!p.fatherId && p.fatherId === pc.fatherId)) out.set(p.id, p);
    }
  }
  return [...out.values()];
}

/** Your father is dead, so the house is yours, and your sisters are yours to give in marriage. */
export function headsHouse(s: GameState): boolean {
  const pc = player(s);
  const f = pc.fatherId ? s.people[pc.fatherId] : undefined;
  return !f?.alive && !isWard(s);
}

const husbandOf = (s: GameState, w: Person): Person | undefined => { const h = w.spouseId ? s.people[w.spouseId] : undefined; return h?.alive ? h : undefined; };

/** The husband she was married to when he died, if she has not married again (the dead keep their spouseId). */
export function lateHusband(s: GameState, w: Person): Person | undefined {
  if (husbandOf(s, w)) return undefined;
  if (w.spouseId) { const h = s.people[w.spouseId]; if (h && !h.alive) return h; }
  let best: Person | undefined;
  for (const p of Object.values(s.people)) if (!p.alive && p.gender === 'm' && p.spouseId === w.id && (!best || (p.deathYear ?? -1e9) > (best.deathYear ?? -1e9))) best = p;
  return best;
}

/** Her husband has died within WIDOW_YEARS and she is still in his house, unmarried: the widowhood's premise. */
function freshWidow(s: GameState, w: Person): Person | undefined {
  if (w.familyId === s.playerFamilyId || husbandOf(s, w)) return undefined;
  const h = lateHusband(s, w);
  return h && yearsBetween(h.deathYear ?? s.year, s.year) <= WIDOW_YEARS ? h : undefined;
}

const childrenOf = (s: GameState, w: Person): Person[] => w.childrenIds.map((id) => s.people[id]).filter((k): k is Person => !!k?.alive);

/** What a widow and her children cost the house a year: KEEP_HER, and KEEP_CHILD for each child under sixteen. */
export const keepCost = (s: GameState, w: Person) => KEEP_HER + KEEP_CHILD * childrenOf(s, w).filter((k) => age(s, k) < 16).length;

/** Her son you could adopt as your heir, if you have no son of your own: past puberty, the head of no house, and not
 *  one of history's named men. The eldest such. */
export function adoptableSon(s: GameState, w: Person): Person | undefined {
  const pc = player(s);
  if (pc.childrenIds.some((id) => { const k = s.people[id]; return !!k?.alive && k.gender === 'm' && k.familyId === s.playerFamilyId; })) return undefined;
  return childrenOf(s, w)
    .filter((k) => { const f = s.families[k.familyId]; return k.gender === 'm' && !k.exiled && !k.hist && age(s, k) >= ADOPT_AGE && age(s, k) <= 30 && !!f && !f.isPlayer && f.headId !== k.id; })
    .sort((a, b) => a.birthYear - b.birthYear || a.birthMonth - b.birthMonth)[0];
}

/** How likely her husband is to be talked round: her standing with each of you, as Octavia had with both men. */
export const mediateOdds = (w: Person, h: Person) => clamp(0.4 + (w.opinion + h.opinion) / 300, 0.1, 0.8);
/** Your own speech for her name. */
export const defendOdds = (s: GameState) => clamp(fx.checkChance(s, 'oratory', 9), 0.1, 0.9);
/** What silence costs: 3% of your money, at least 1,500. */
export const hushCost = (s: GameState) => round100(Math.max(1500, s.player.money * 0.03));

/** A man who could marry her, by engine/family.ts#marriageCandidates' rules (alive, unmarried, unpromised, not exiled,
 *  of another house), and not one of history's named men or of a house at feud with yours. */
function freeMan(s: GameState, p: Person): boolean {
  if (!p.alive || p.gender !== 'm' || p.spouseId || p.betrothedTo || p.exiled || p.hist) return false;
  const f = s.families[p.familyId];
  return !!f && !f.isPlayer && s.sflags.nemesis !== f.id;
}
const isRivalHouse = (s: GameState, famId: string) => s.sflags.nemesis === famId || rivals(s).some((r) => r.famId === famId);

export interface Suitors { rival?: Person; cons?: Person; rich?: Person; loves: Person[] }
/** The men who would come for her, one house each: a man of a house that hates yours (a peace to be made), the most
 *  honoured consular old enough to be her father, the son of the richest house, and the young men she might love. */
export function matchSuitors(s: GameState, w: Person): Suitors {
  const her = age(s, w);
  const men = Object.values(s.people).filter((p) => freeMan(s, p));
  const rel = (p: Person) => s.families[p.familyId].relation;
  const used = new Set<string>();
  const take = (list: Person[]) => { const p = list[0]; if (p) used.add(p.familyId); return p; };
  const feud = (p: Person) => (isRivalHouse(s, p.familyId) ? 1 : 0);
  const rival = take(men.filter((p) => age(s, p) >= 18 && age(s, p) <= 45 && (feud(p) || rel(p) <= STRAIN) && rel(p) >= -60).sort((a, b) => feud(b) - feud(a) || rel(a) - rel(b)));
  const friendly = (p: Person) => !used.has(p.familyId) && rel(p) > STRAIN && !feud(p);
  const cons = take(men.filter((p) => friendly(p) && !wearsPurple(s, p) && hasHeld(p, 'consul') && age(s, p) - her >= 15 && age(s, p) <= 65).sort((a, b) => b.dignitas - a.dignitas));
  const rich = take(men.filter((p) => friendly(p) && age(s, p) >= 18 && age(s, p) <= 40).sort((a, b) => s.families[b.familyId].wealth - s.families[a.familyId].wealth));
  const loves = men.filter((p) => friendly(p) && age(s, p) >= 18 && age(s, p) <= 30);
  return { rival, cons, rich, loves };
}

/** Her husband and you have fallen out: he or his house thinks little of you, or his house is working against yours. */
function strained(s: GameState, h: Person): boolean {
  const f = s.families[h.familyId];
  if (!f || f.isPlayer) return false;
  return h.opinion < STRAIN || f.relation < STRAIN || isRivalHouse(s, f.id);
}

// —— each scene once in her life ——
const done = (s: GameState, w: Person, k: string) => (s.sflags[`soror_${w.id}`] ?? '').includes(k);
function open(s: GameState, w: Person, k: string, eventId: string, ctx: Ctx): void {
  s.sflags[`soror_${w.id}`] = (s.sflags[`soror_${w.id}`] ?? '') + k;
  s.flags.sororAt = now(s);
  s.pending.push({ eventId, ctx });
}

// —— "not yet": her match comes round again ——
const WAIT = 'sororWait_';
const waitKey = (id: string) => `${WAIT}${id}`;
/** The oldest she may be and still be sent suitors: MATCH_MAX, or LATE_MAX once you have kept her at home a while. */
export const matchMaxAge = (s: GameState, w: Person) => (s.flags[waitKey(w.id)] !== undefined ? LATE_MAX : MATCH_MAX);
/** Kept at home now, she would be past LATE_MAX before the houses could send again: "not yet" would be no for good. */
export const lastChance = (s: GameState, w: Person) => age(s, w) + WAIT_YEARS > LATE_MAX;
/** A wait is hers only while she is at home and free to be asked for. Bookkeeping, no dice. */
function tidyWaits(s: GameState): void {
  for (const k of Object.keys(s.flags)) {
    if (!k.startsWith(WAIT)) continue;
    const w = s.people[k.slice(WAIT.length)];
    if (!w?.alive || w.spouseId || w.betrothedTo || w.exiled || w.familyId !== s.playerFamilyId) delete s.flags[k];
  }
}

// —— a widow under your roof ——
const kept = (s: GameState) => (s.sflags.sororKept ?? '').split('|').filter(Boolean);
/** The year's keep falls due on the month she came; it ends when she dies, marries again or leaves your house. */
function keepTick(s: GameState): void {
  const ids = kept(s);
  if (!ids.length) return;
  const left: string[] = [];
  for (const id of ids) {
    const w = s.people[id];
    const amount = s.flags[`sorKeep_${id}`] ?? 0;
    if (!w?.alive || w.familyId !== s.playerFamilyId || w.spouseId || !amount) { delete s.flags[`sorKeep_${id}`]; delete s.flags[`sorKeepAt_${id}`]; continue; }
    left.push(id);
    const since = now(s) - (s.flags[`sorKeepAt_${id}`] ?? now(s));
    if (since <= 0 || since % 12) continue;
    // the keep is paid from what the house has: a year it cannot find the whole sum, she and her children go short
    const paid = Math.min(amount, Math.max(0, Math.floor(s.player.money)));
    s.player.money -= paid;
    const kids = childrenOf(s, w);
    if (paid < amount) {
      addOpinion(w, -KEEP_SHORT, 'Kept short');
      log(s, `You cannot find the whole year's keep of your ${relationLabel(s, w)} ${shortName(w)}: ${fmtMoney(paid)} denarii of ${fmtMoney(amount)} denarii, and her household goes short. Her opinion of you −${KEEP_SHORT}.`, 'family');
      continue;
    }
    for (const k of kids) addOpinion(k, KEEP_KIDS_YEARLY, 'Raised in your house');
    log(s, `The year's keep of your ${relationLabel(s, w)} ${shortName(w)}${kids.length ? ' and her children' : ''}: ${fmtMoney(amount)} denarii.${kids.length ? ` Her children's opinion of you +${KEEP_KIDS_YEARLY}.` : ''}`, 'family');
  }
  if (left.length) s.sflags.sororKept = left.join('|');
  else delete s.sflags.sororKept;
}

/**
 * Monthly: the keep of a widowed sister falls due whatever else the month holds; then, for a grown head of a citizen
 * house, at most one scene of a sister's life: her widowhood (soon after the death), her match, the go-between, or the
 * scandal.
 */
export function sororMonthly(s: GameState): void {
  if (s.gameOver) return;
  keepTick(s);
  tidyWaits(s);
  const pc = player(s);
  if (s.pending.length || pc.exiled || isWard(s) || s.flags.peregrinus || age(s, pc) < MIN_AGE) return;
  const since = now(s) - (s.flags.sororAt ?? -1e9);
  if (since < WIDOW_GAP) return;
  const sis = sisters(s);
  if (!sis.length) return;
  // her widowhood follows a death, and does not wait out the usual gap between scenes
  const widows = sis.filter((w) => !done(s, w, 'V') && !!freshWidow(s, w));
  if (widows.length && chance(s, WIDOW_CHANCE)) {
    const w = pick(s, widows);
    return open(s, w, 'V', 'soror_vidua', { sid: w.id, hid: freshWidow(s, w)!.id });
  }
  if (since < COOLDOWN) return;
  // her match: she is of age and at home, the house is yours, and you are in Rome in a month a Roman may marry in
  if (headsHouse(s) && s.player.inRome && !NO_WEDDING_MONTHS.includes(s.month) && s.player.money >= MIN_MONEY) {
    const girls = sis.filter((w) => !done(s, w, 'S') && now(s) >= (s.flags[waitKey(w.id)] ?? -1e9) && w.familyId === s.playerFamilyId && !w.spouseId && !w.betrothedTo && age(s, w) >= MATCH_MIN && age(s, w) <= matchMaxAge(s, w));
    if (girls.length && chance(s, MATCH_CHANCE)) {
      const w = pick(s, girls);
      const m = matchSuitors(s, w);
      const love = m.loves.length ? pick(s, m.loves) : undefined;
      if ([m.rival, m.cons, m.rich, love].filter(Boolean).length >= 2) return open(s, w, 'S', 'soror_sponsalia', { sid: w.id, rival: m.rival?.id ?? '', cons: m.cons?.id ?? '', rich: m.rich?.id ?? '', love: love?.id ?? '' });
    }
  }
  // the go-between: her husband and you have fallen out
  const torn = sis.filter((w) => { const h = husbandOf(s, w); return !done(s, w, 'I') && !!h && !h.exiled && strained(s, h); });
  if (torn.length && chance(s, MEDIATE_CHANCE)) {
    const w = pick(s, torn);
    return open(s, w, 'I', 'soror_internuntia', { sid: w.id, hid: husbandOf(s, w)!.id });
  }
  // the scandal: a grown woman with a husband, or a late one, and a brother of some standing in Rome
  if (s.player.inRome && s.year < FAMA_UNTIL && rankOf(s, pc) >= 1) {
    const grown = sis.filter((w) => !done(s, w, 'F') && age(s, w) >= FAMA_AGE);
    if (grown.length && chance(s, FAMA_CHANCE)) {
      const known = grown.filter((w) => !!husbandOf(s, w) || !!lateHusband(s, w));
      if (!known.length) return;
      const w = pick(s, known);
      const a = enemyOf(s, (p) => p.familyId !== w.familyId);
      return open(s, w, 'F', 'soror_fama', { sid: w.id, aid: a?.id ?? '', kind: a && chance(s, 0.5) ? 'prosecutor' : 'poet' });
    }
  }
}

// —— her match ——
type SuitorKey = 'rich' | 'rival' | 'cons' | 'love';
/** The dowry and what the marriage itself gives (engine/family.ts#marry), with any extra for his house. */
const terms = (s: GameState, g: Person | undefined, extra = 0) => `Dowry −${fmtMoney(dowryOf(s))} denarii; the marriage: ${g ? houseOf(s, g) : 'his house'} +${WED_HOUSE + extra} and allied, his opinion +${WED_HIM}, his kin +${WED_KIN}`;
function suitorBlocked(s: GameState, c: Ctx, k: SuitorKey): string | null {
  const g = P(s, c[k]);
  if (!g) return 'No such man came.';
  if (!g.alive || g.spouseId || g.betrothedTo || g.exiled) return `${shortName(g)} is no longer free to marry her.`;
  if (s.sflags.nemesis === g.familyId) return `${Cap(houseOf(s, g))} are at feud with your house now.`;
  return s.player.money < dowryOf(s) ? `You need ${fmtMoney(dowryOf(s))} denarii for her dowry.` : null;
}
/** The wedding: she goes into his house, and the dowry is paid. */
function giveHer(s: GameState, w: Person, g: Person, extra = 0): string {
  const before = s.player.money;
  marry(s, w, g, 0);
  if (extra) addRelation(s, g.familyId, extra);
  return fx.join(`Dowry −${fmtMoney(before - s.player.money)} denarii`, `${houseOf(s, g)} +${WED_HOUSE + extra} and allied`, `${shortName(g)}'s opinion +${WED_HIM}`, `his kin +${WED_KIN}`);
}
/** The houses that sent to ask for her (the man she loves sent nobody). */
function askingHouses(s: GameState, c: Ctx): Person[] {
  const seen = new Set<string>();
  return (['rich', 'rival', 'cons'] as const).map((k) => P(s, c[k])).filter((p): p is Person => !!p && !seen.has(p.familyId) && !!seen.add(p.familyId));
}
/** The houses that asked, slighted when she is kept at home: "; the Cornelii, the Aemilii −3 each". */
const slighted = (s: GameState, c: Ctx) => { const hs = askingHouses(s, c); return hs.length ? `; ${hs.map((g) => houseOf(s, g)).join(', ')} ${sgn(WAIT_HOUSE)}${hs.length > 1 ? ' each' : ''}` : ''; };
function suitorLines(s: GameState, c: Ctx, w: Person): string {
  const out: string[] = [];
  const rival = P(s, c.rival); const cons = P(s, c.cons); const rich = P(s, c.rich);
  if (rich) out.push(`${shortName(rich)}, ${age(s, rich)}, is of ${houseOf(s, rich)}, the richest house that would have her.`);
  if (rival) {
    const why = isRivalHouse(s, rival.familyId) ? 'who are working against you' : `who have no love for yours (relation ${Math.round(s.families[rival.familyId]?.relation ?? 0)})`;
    out.push(`${shortName(rival)}, ${age(s, rival)}, is of ${houseOf(s, rival)}, ${why}: the match would make a peace${s.year > -40 ? ', as the young Caesar made one when he gave his sister Octavia to Antony at Brundisium' : ''}.`);
  }
  if (cons) out.push(`${shortName(cons)}, ${age(s, cons)}, has been consul, and is ${age(s, cons) - age(s, w)} years older than she is: a consular's brother-in-law is heard in the Senate.`);
  return out.join(' ');
}

// —— the scenes ——
const EV: Record<string, EventDef> = {
  soror_sponsalia: {
    id: 'soror_sponsalia', image: '💍', title: (s, c) => `Suitors for ${shortName(W(s, c)!)}`,
    valid: (s, c) => { const w = W(s, c); return !!w?.alive && !w.exiled && w.familyId === s.playerFamilyId && !w.spouseId && !w.betrothedTo && headsHouse(s); },
    text: (s, c) => {
      const w = W(s, c)!;
      const asked = askingHouses(s, c).length;
      const love = P(s, c.love);
      const guard = s.year >= CLAUDIAN_LAW
        ? 'Claudius\' law has ended a brother\'s guardianship of his sister, but no house will take her without your word, and the dowry is yours to give.'
        : 'As her nearest kinsman in the male line you are her guardian too: no dowry can be promised for her without your word.';
      const lead = asked ? `This month ${asked === 1 ? 'one house has' : `${WORDS[asked]} houses have`} sent friends to your door. ${suitorLines(s, c, w)}` : 'No house has sent to ask for her yet.';
      const heart = love ? `\n\nAnd there is ${shortName(love)}, ${age(s, love)}, of ${houseOf(s, love)}, who has sent nobody, but whom she met at a cousin's wedding and has talked of ever since.` : '';
      return `${shortName(w)}, your sister, is ${age(s, w)}. Your father is dead, so the house is yours, and so is the duty of seeing her married: her dowry, ${fmtMoney(dowryOf(s))} denarii, comes out of the family estate. ${guard}\n\n${lead}${heart}\n\n${shortName(w)} has been listening behind the curtain, as she used to listen to your lessons when you were both children.`;
    },
    options: [
      { label: 'Give her to the rich house.',
        labelFn: (s, c) => { const g = P(s, c.rich); return g ? `Give her to ${shortName(g)}: ${houseOf(s, g)} are rich.` : 'Give her to the rich house.'; },
        hint: (s, c) => `${terms(s, P(s, c.rich))}; a rich house at your back: influence ${sgn(RICH_INF)}; her opinion ${sgn(RICH_HER)} (married to money)`,
        hidden: (_s, c) => !c.rich, blocked: (s, c) => suitorBlocked(s, c, 'rich'),
        effect: (s, c) => {
          const w = W(s, c)!; const g = P(s, c.rich)!;
          const wed = giveHer(s, w, g);
          addOpinion(w, RICH_HER, 'You married her to money');
          return fx.join(`The tablets are sealed in your atrium, and the freedmen of ${houseOf(s, g)} carry the dowry chest away as if it were small change.`, wed, fx.influence(s, RICH_INF), `${shortName(w)}'s opinion ${sgn(RICH_HER)}`);
        } },
      { label: 'Give her to the house that hates yours, and make a peace.',
        labelFn: (s, c) => { const g = P(s, c.rival); return g ? `Give her to ${shortName(g)}, and make a peace with ${houseOf(s, g)}.` : 'Give her to the house that hates yours, and make a peace.'; },
        hint: (s, c) => { const g = P(s, c.rival); return `${terms(s, g, RIVAL_HOUSE)}${g && (s.rivals ?? []).some((r) => r.famId === g.familyId) ? '; they give up their plans against you' : ''}; her opinion ${sgn(RIVAL_HER)} (given to a house that hates yours)`; },
        hidden: (_s, c) => !c.rival, blocked: (s, c) => suitorBlocked(s, c, 'rival'),
        effect: (s, c) => {
          const w = W(s, c)!; const g = P(s, c.rival)!;
          const famId = g.familyId;
          const feud = (s.rivals ?? []).some((r) => r.famId === famId);
          const wed = giveHer(s, w, g, RIVAL_HOUSE);
          if (feud) s.rivals = (s.rivals ?? []).filter((r) => r.famId !== famId);
          addOpinion(w, RIVAL_HER, 'You gave her to a house that hated yours');
          return fx.join(`Two houses that could not sit at one table share a wedding feast, and watch each other over the cups.${feud ? ` ${Cap(houseOf(s, g))} give up their plans against you.` : ''}`, wed, `${shortName(w)}'s opinion ${sgn(RIVAL_HER)}`);
        } },
      { label: 'Give her to the consular.',
        labelFn: (s, c) => { const g = P(s, c.cons); return g ? `Give her to ${shortName(g)}, the consular.` : 'Give her to the consular.'; },
        hint: (s, c) => `${terms(s, P(s, c.cons))}; a consular's brother-in-law: dignitas ${sgn(CONS_DIG)}; her opinion ${sgn(CONS_HER)} (he is old enough to be her father)`,
        hidden: (_s, c) => !c.cons, blocked: (s, c) => suitorBlocked(s, c, 'cons'),
        effect: (s, c) => {
          const w = W(s, c)!; const g = P(s, c.cons)!;
          const wed = giveHer(s, w, g);
          addOpinion(w, CONS_HER, 'You gave her to an old man');
          return fx.join(`${shortName(g)} leads her out of your house like a man collecting a prize, and the Senate notes whose brother-in-law he is now.`, wed, fx.dignitas(s, CONS_DIG), `${shortName(w)}'s opinion ${sgn(CONS_HER)}`);
        } },
      { label: 'Let her marry the man she loves.',
        labelFn: (s, c) => { const g = P(s, c.love); return g ? `Let her have ${shortName(g)}, whom she loves.` : 'Let her marry the man she loves.'; },
        hint: (s, c) => `${terms(s, P(s, c.love))}; her opinion ${sgn(LOVE_HER)}; dignitas ${sgn(LOVE_DIG)} (Rome thinks a brother who lets a girl choose is soft)`,
        hidden: (_s, c) => !c.love, blocked: (s, c) => suitorBlocked(s, c, 'love'),
        effect: (s, c) => {
          const w = W(s, c)!; const g = P(s, c.love)!;
          const wed = giveHer(s, w, g);
          addOpinion(w, LOVE_HER, 'You let her marry the man she loved');
          return fx.join(`${shortName(w)} goes to her wedding radiant, and half of Rome thinks you soft.`, wed, fx.dignitas(s, LOVE_DIG), `${shortName(w)}'s opinion ${sgn(LOVE_HER)}`);
        } },
      { label: 'Not yet: she stays at home a while.',
        labelFn: (s, c) => { const w = W(s, c); return w && lastChance(s, w) ? 'Refuse them all: she stays at home, and will not marry.' : 'Not yet: she stays at home a while.'; },
        hint: (s, c) => {
          const w = W(s, c);
          const when = w && lastChance(s, w)
            ? `No match, now or later: in ${WAIT_YEARS} years she will be past ${LATE_MAX}, and no house will send for her again`
            : `No match now; the houses may send again in ${WAIT_YEARS} years (she can be asked for until she is ${LATE_MAX})`;
          return `${when}. Her opinion ${sgn(WAIT_HER)}${slighted(s, c)}`;
        },
        effect: (s, c) => {
          const w = W(s, c)!;
          const hs = askingHouses(s, c);
          const final = lastChance(s, w);
          addOpinion(w, WAIT_HER, final ? 'You kept her at home, unmarried' : 'You kept her at home a while longer');
          for (const g of hs) addRelation(s, g.familyId, WAIT_HOUSE);
          const said = final ? 'You tell the go-betweens that your sister will not marry, and no house sends to ask for her again.'
            : `You tell the go-betweens ${age(s, w) <= 19 ? 'she is young yet' : 'that her brother is in no hurry'}, and that they may come back in ${WORDS[WAIT_YEARS] ?? WAIT_YEARS} years.`;
          const mark = `soror_${w.id}`;
          if (final) delete s.flags[waitKey(w.id)];
          else {
            // her match is not over: the houses may send again once the wait is out
            const left = (s.sflags[mark] ?? '').replace('S', '');
            if (left) s.sflags[mark] = left; else delete s.sflags[mark];
            s.flags[waitKey(w.id)] = now(s) + WAIT_YEARS * 12;
          }
          return fx.join(said, `${shortName(w)}'s opinion ${sgn(WAIT_HER)}`, slighted(s, c).replace(/^; /, ''));
        } },
    ],
  },

  soror_internuntia: {
    id: 'soror_internuntia', image: '🕊', title: (s, c) => `${shortName(W(s, c)!)} Between Two Houses`,
    valid: (s, c) => { const w = W(s, c); const h = P(s, c.hid); return !!w?.alive && !!h?.alive && w.spouseId === h.id; },
    text: (s, c) => {
      const w = W(s, c)!; const h = P(s, c.hid)!;
      const f = s.families[h.familyId];
      const why = isRivalHouse(s, h.familyId) ? `there is war: ${houseOf(s, h)} are working against you, and he is one of them`
        : f && f.relation < STRAIN ? `there is bad blood: your houses are at odds (relation ${Math.round(f.relation)})`
          : `there is a quarrel: he speaks of you with contempt at his own table (his opinion ${h.opinion})`;
      const come = s.player.inRome ? 'comes to your house in a plain cloak, without her freedmen, and does not sit down' : 'writes to you in her own hand';
      const before = s.year > -37 ? 'Octavia went between her brother and Antony at Tarentum, and sent them away friends.' : 'The Sabine women once ran between their fathers and their husbands with their hair unbound, and stopped a battle in the Forum.';
      return `${shortName(w)} ${come}. Between you and her husband, ${shortName(h)}, ${why}. She is his wife and your sister, and she cannot sit at either table without hearing the other abused.\n\n"Let me carry your words to him, and his to you," she says. ${before}`;
    },
    options: [
      { label: 'Let her go between you.',
        hint: (s, c) => { const w = W(s, c)!; const h = P(s, c.hid)!; return `${pct(mediateOdds(w, h))}: he is reconciled (his opinion ${sgn(MED_HIM)}, ${houseOf(s, h)} ${sgn(MED_HOUSE)}, her opinion ${sgn(MED_HER)}); otherwise he will not be moved (his opinion ${sgn(MED_FAIL_HIM)}, her opinion ${sgn(MED_FAIL_HER)})`; },
        effect: (s, c) => {
          const w = W(s, c)!; const h = P(s, c.hid)!;
          if (fx.roll(s, mediateOdds(w, h))) {
            addOpinion(h, MED_HIM, 'His wife made peace between you');
            addRelation(s, h.familyId, MED_HOUSE);
            addOpinion(w, MED_HER, 'You trusted her to make the peace');
            return fx.join(`She carries your words to him and his back to you, three times in a month, and at the end of it ${shortName(h)} dines at your house and praises your wine.`, `${shortName(h)}'s opinion ${sgn(MED_HIM)}`, `${houseOf(s, h)} ${sgn(MED_HOUSE)}`, `${shortName(w)}'s opinion ${sgn(MED_HER)}`);
          }
          addOpinion(h, MED_FAIL_HIM, 'You sent his wife to manage him');
          addOpinion(w, MED_FAIL_HER, 'You trusted her to make the peace');
          return fx.join(`${shortName(h)} hears her out, and tells her a wife should not carry her brother's errands.`, `${shortName(h)}'s opinion ${sgn(MED_FAIL_HIM)}`, `${shortName(w)}'s opinion ${sgn(MED_FAIL_HER)}`);
        } },
      { label: 'Refuse: this is between men.',
        hint: () => `Her opinion ${sgn(REFUSE_HER)}`,
        effect: (s, c) => {
          const w = W(s, c)!;
          addOpinion(w, REFUSE_HER, 'You would not let her make the peace');
          return fx.join('You tell her it is between men. She goes home to him with nothing in her hands.', `${shortName(w)}'s opinion ${sgn(REFUSE_HER)}`);
        } },
      { label: 'Tell her to leave him and come home.',
        hint: (s, c) => {
          const w = W(s, c)!; const h = P(s, c.hid)!;
          const f = s.families[h.familyId];
          const ends = f?.alliance && !stillTied(s, h.familyId, w) ? ' and no longer allied' : '';
          return `A divorce: she comes back to your house${childrenOf(s, w).length ? ', and her children stay with their father, as the law has it' : ''}. ${shortName(h)}'s opinion ${sgn(LEAVE_HIM)}; ${houseOf(s, h)} ${sgn(LEAVE_HOUSE)}${ends}, and they will remember it; her opinion ${sgn(LEAVE_HER)}${bondHint(s, w, h)}`;
        },
        blocked: (s) => (s.year >= NO_DIVORCE_FROM ? 'Constantine\'s law lets a wife leave her husband only if he is a murderer, a poisoner or a violator of tombs.' : !headsHouse(s) ? 'Your father lives: only he can call her home.' : null),
        effect: (s, c) => {
          const w = W(s, c)!; const h = P(s, c.hid)!;
          const famId = h.familyId;
          const f = s.families[famId];
          const pids = weddingBonds(s, w, h);
          const ends = !!f?.alliance && !stillTied(s, famId, w);
          const kids = childrenOf(s, w).length > 0;
          comeHome(s, w);
          addOpinion(h, LEAVE_HIM, 'You took his wife from him');
          addRelation(s, famId, LEAVE_HOUSE);
          if (ends && f) { f.alliance = false; delete s.flags[`alliance_${famId}`]; }
          remember(s, famId, `you took your sister ${shortName(w)} home from ${shortName(h)}`, 'insult');
          addOpinion(w, LEAVE_HER, 'You made her leave her husband');
          const broke = pids.map((pid) => breach(s, pid, 'you took your sister from his kinsman')).filter(Boolean);
          const mucia = s.year > -62 ? ' When Pompey sent Mucia home, her brothers became his enemies; this time it is the husband\'s house that will hate yours.' : '';
          return fx.join(`She sends ${shortName(h)} a freedman with the old words of divorce, "keep your things to yourself", and comes home with her clothes and her maids.${kids ? ' Her children stay in their father\'s house.' : ''}${mucia}`,
            `${shortName(h)}'s opinion ${sgn(LEAVE_HIM)}`, `${houseOf(s, h)} ${sgn(LEAVE_HOUSE)}${ends ? ', and your alliance is over' : ''}`, `${shortName(w)}'s opinion ${sgn(LEAVE_HER)}`, ...broke);
        } },
    ],
  },

  soror_fama: {
    id: 'soror_fama', image: '🗯', title: (s, c) => `${shortName(W(s, c)!)}'s Name in the Forum`,
    valid: (s, c) => { const w = W(s, c); return !!w?.alive && !w.exiled && (!c.aid || !!P(s, c.aid)?.alive); },
    text: (s, c) => {
      const w = W(s, c)!; const a = P(s, c.aid);
      if (c.kind === 'prosecutor') {
        const clodia = s.year > -56 ? ' Rome has heard this kind of speech before: Cicero made Clodia the whole of the case for Caelius, and the city still quotes him.' : '';
        return `${a ? shortName(a) : 'A young prosecutor on the make'} is prosecuting a friend of ${shortName(w)}'s, and has made her the case. In open court he calls her a drunkard, a gambler and worse, a woman who keeps a garden on the Tiber for her young men and the hand behind every lie in the trial, and the crowd round the benches roars at each new name he finds for her.${clodia}\n\nA brother's name goes with his sister's. They are laughing at you too.`;
      }
      const verses = s.year > -55 ? 'has made her the Lesbia of his verses' : 'has put her into his verses';
      const law = s.year >= 8 ? 'Since Augustus, scandalous verses can be prosecuted under the law of treason, and men have gone into exile for them.'
        : s.year >= -150 ? 'The praetor\'s edict gives an action for insult against any man who shames another in public.'
          : 'The Twelve Tables punished a man who sang an evil song against another, and the courts still take an insult seriously.';
      return `Verses are going round the dinner parties and turning up on the walls of the Subura: a young poet ${a ? `who eats at the table of ${shortName(a)}` : 'nobody had heard of last month'} ${verses}, and not kindly. ${law}\n\nA brother's name goes with his sister's. The verses have a line about you too.`;
    },
    options: [
      { label: 'Defend her name in court yourself.',
        labelFn: (_s, c) => (c.kind === 'prosecutor' ? 'Rise in court and answer him yourself.' : 'Take the poet to court yourself.'),
        hint: (s, c) => { const a = P(s, c.aid); return `Oratory check ${pct(defendOdds(s))}: her name is cleared (dignitas ${sgn(DEF_DIG)}, her opinion ${sgn(DEF_HER)}${a ? `; ${shortName(a)}'s opinion ${sgn(DEF_FOE)}, and his house will remember it` : ''}); otherwise the mud sticks to you both (dignitas ${sgn(DEF_FAIL_DIG)}, her opinion ${sgn(DEF_FAIL_HER)} for trying)`; },
        effect: (s, c) => {
          const w = W(s, c)!; const a = P(s, c.aid);
          if (fx.roll(s, defendOdds(s))) {
            addOpinion(w, DEF_HER, 'You defended her name in court');
            if (a) { addOpinion(a, DEF_FOE, 'You beat him in court over your sister'); remember(s, a.familyId, `you beat him in court over your sister ${shortName(w)}`, 'court'); }
            const won = c.kind === 'prosecutor' ? 'You answer him point by point, and end by asking the jurors which of them would let a man say such things of his own sister. The court laughs at him, not at her.'
              : s.year >= 8 ? 'The poet is condemned and sent to an island, and the aediles burn his verses in the Forum.' : 'The jurors find for you; the poet pays and leaves Rome for a while.';
            return fx.join(won, fx.dignitas(s, DEF_DIG), `${shortName(w)}'s opinion ${sgn(DEF_HER)}`, a ? `${shortName(a)}'s opinion ${sgn(DEF_FOE)}` : '');
          }
          addOpinion(w, DEF_FAIL_HER, 'You stood by her in court');
          return fx.join(`The jurors have heard ${c.kind === 'prosecutor' ? 'the speech and enjoyed it' : 'the verses and enjoyed them'} too much. The mud sticks, to her and to you.`, fx.dignitas(s, DEF_FAIL_DIG), `${shortName(w)}'s opinion ${sgn(DEF_FAIL_HER)}`);
        } },
      { label: 'Pay to have it hushed up.',
        labelFn: (s) => `Pay to have it hushed up (${fmtMoney(hushCost(s))} denarii).`,
        hint: (s, c) => `−${fmtMoney(hushCost(s))} denarii; ${c.kind === 'prosecutor' ? 'the prosecutor finds he no longer needs her name' : 'the poet finds another subject'}; her opinion ${sgn(HUSH_HER)}`,
        blocked: (s) => (s.player.money < hushCost(s) ? `You need ${fmtMoney(hushCost(s))} denarii.` : null),
        effect: (s, c) => {
          const w = W(s, c)!;
          const cost = hushCost(s);
          addOpinion(w, HUSH_HER, 'You paid to quiet the talk');
          return fx.join(`A purse goes to ${c.kind === 'prosecutor' ? 'a friend of the prosecutor, who finds he has no further need of her name' : 'the poet, who discovers a new subject'}.`, fx.money(s, -cost), `${shortName(w)}'s opinion ${sgn(HUSH_HER)}`);
        } },
      { label: 'Disown her before the Forum.',
        hint: () => `Her opinion ${sgn(DISOWN_HER)}; dignitas ${sgn(DISOWN_DIG)} (the old men admire a hard brother); popularity ${sgn(DISOWN_POP)}`,
        effect: (s, c) => {
          const w = W(s, c)!;
          addOpinion(w, DISOWN_HER, 'You disowned her in the Forum');
          return fx.join(`You say before witnesses in the Forum that she is no sister of yours. The old men nod; the crowd thinks you cold; ${shortName(w)} hears of it the same afternoon.`, fx.dignitas(s, DISOWN_DIG), fx.popularity(s, DISOWN_POP), `${shortName(w)}'s opinion ${sgn(DISOWN_HER)}`);
        } },
    ],
  },

  soror_vidua: {
    id: 'soror_vidua', image: '🕯', title: (s, c) => `${shortName(W(s, c)!)} Is a Widow`,
    valid: (s, c) => { const w = W(s, c); return !!w?.alive && !w.exiled && !husbandOf(s, w) && w.familyId !== s.playerFamilyId; },
    text: (s, c) => {
      const w = W(s, c)!; const h = P(s, c.hid);
      const kids = childrenOf(s, w);
      const kt = kids.length ? `${kids.length === 1 ? 'a child' : `${WORDS[kids.length] ?? kids.length} children`}: ${kids.map((k) => `${shortName(k)}, ${age(s, k)}`).join('; ')}` : 'no children';
      const drusus = s.year >= -90 ? '\n\nLivius Drusus brought up his sister\'s orphans under his own roof, young Cato among them, and Rome thought the better of him for it.' : '';
      return `${h ? `${shortName(h)}, the husband of your sister ${shortName(w)}, is dead` : `Your sister ${shortName(w)} is a widow`}. She is ${age(s, w)}, with ${kt}. In law the children are of their father's house, and his kinsmen would keep her there to raise them; her dowry comes back to her from his heirs, and it is hers, not yours. But she has written to ask whether her brother's house is still her home.${drusus}`;
    },
    options: [
      { label: 'Bring her home, with her children.', labelFn: (s, c) => (childrenOf(s, W(s, c)!).length ? 'Bring her home, with her children.' : 'Bring her home.'),
        hint: (s, c) => { const w = W(s, c)!; return !childrenOf(s, w).length ? `${keepHint(s, w)}; her opinion ${sgn(TAKE_HER)}` : `${keepHint(s, w)}; her children are raised in your house, though in law they stay of their father's: her opinion ${sgn(TAKE_HER)}, each child's opinion ${sgn(TAKE_KIDS)} now and ${sgn(KEEP_KIDS_YEARLY)} every year she stays`; },
        blocked: (s, c) => keepBlocked(s, c),
        effect: (s, c) => takeIn(s, c, false) },
      { label: 'Bring her home, and adopt her son as your heir.',
        labelFn: (s, c) => { const w = W(s, c); const k = w ? adoptableSon(s, w) : undefined; return k ? `Bring her home, and adopt ${shortName(k)} as your son and heir.` : 'Bring her home, and adopt her son as your heir.'; },
        hint: (s, c) => {
          const w = W(s, c)!; const k = adoptableSon(s, w);
          const heir = k ? `${shortName(k)}, ${age(s, k)}, becomes your son and heir by adoption and takes your name: his opinion of you ${ADOPTED_OPINION}, ${houseOf(s, k)} +${ADOPTED_HOUSE}` : `her son becomes your son and heir by adoption: his opinion of you ${ADOPTED_OPINION}, his father's house +${ADOPTED_HOUSE}`;
          return `${keepHint(s, w)}; her opinion ${sgn(TAKE_HER)}, each child's opinion ${sgn(TAKE_KIDS)} now and ${sgn(KEEP_KIDS_YEARLY)} every year she stays; and ${heir}`;
        },
        hidden: (s, c) => { const w = W(s, c); return !w || !adoptableSon(s, w); },
        blocked: (s, c) => { const w = W(s, c); return !w || !adoptableSon(s, w) ? `You can adopt her son only if you have no son of your own and he is past ${ADOPT_AGE}, and heads no house.` : keepBlocked(s, c); },
        effect: (s, c) => takeIn(s, c, true) },
      { label: 'Let his house keep her.',
        hint: (s, c) => { const h = P(s, c.hid); return `Her opinion ${sgn(STAY_HER)}; ${h ? houseOf(s, h) : 'his house'} ${sgn(STAY_HOUSE)}`; },
        effect: (s, c) => {
          const w = W(s, c)!; const h = P(s, c.hid);
          addOpinion(w, STAY_HER, 'You left her in her late husband\'s house');
          if (h) addRelation(s, h.familyId, STAY_HOUSE);
          return fx.join(`${shortName(w)} stays on with ${h ? `${shortName(h)}'s kinsmen` : 'her husband\'s kinsmen'} and her children. Her letters come less often.`, `${shortName(w)}'s opinion ${sgn(STAY_HER)}`, h ? `${houseOf(s, h)} ${sgn(STAY_HOUSE)}` : '');
        } },
    ],
  },
};
Object.assign(EVENTS, EV);

// —— the divorce ——
/** She comes back to your house: from a divorce (he is free to marry again) or a widowhood (the dead keep their spouseId). */
function comeHome(s: GameState, w: Person): void {
  const h = w.spouseId ? s.people[w.spouseId] : undefined;
  if (h?.alive && h.spouseId === w.id) h.spouseId = undefined;
  w.spouseId = undefined;
  if (w.familyId !== s.playerFamilyId) { w.familyId = s.playerFamilyId; s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1; }
}
/** Another marriage still binds his house to yours: a wife of your house was born in it, or another woman of your
 *  blood is married into it. */
function stillTied(s: GameState, famId: string, w: Person): boolean {
  if (playerFamilyMembers(s).some((p) => p.gender === 'f' && !!husbandOf(s, p) && birthHouse(s, p)?.id === famId)) return true;
  const ours = (p: Person) => [p.fatherId, p.motherId].some((id) => !!id && s.people[id]?.familyId === s.playerFamilyId);
  return Object.values(s.people).some((p) => p.alive && p.id !== w.id && p.gender === 'f' && p.familyId === famId && !!husbandOf(s, p) && ours(p));
}
/** The men sworn to you at her wedding (engine/family.ts#marry binds the head of his house), alive and in good faith. */
function weddingBonds(s: GameState, w: Person, h: Person): string[] {
  return [...new Set(bonds(s).filter((b) => b.broken === undefined && b.why.startsWith('the marriage of') && b.why.includes(fullName(w)) && b.why.includes(fullName(h)) && !!s.people[b.pid]?.alive).map((b) => b.pid))];
}
function bondHint(s: GameState, w: Person, h: Person): string {
  const pids = weddingBonds(s, w, h);
  if (!pids.length) return '';
  return `; you break faith with ${pids.map((id) => shortName(s.people[id])).join(' and ')}, sworn to you at her wedding (his opinion ${sgn(BREACH.opinion)}, his house ${sgn(BREACH.house)}, dignitas ${sgn(BREACH.dignitas)}, your other sworn friends ${sgn(BREACH.others)}; sworn before the gods, pietas −6, and Fides may send a sign)`;
}

// —— the widow comes home ——
const keepHint = (s: GameState, w: Person) => `−${fmtMoney(keepCost(s, w))} denarii now, and the same every year she lives under your roof (${KEEP_HER} for her, ${KEEP_CHILD} for each child under 16; a year you cannot pay it all, her opinion −${KEEP_SHORT})`;
const keepBlocked = (s: GameState, c: Ctx): string | null => { const w = W(s, c); return w && s.player.money < keepCost(s, w) ? `You need ${fmtMoney(keepCost(s, w))} denarii for her first year's keep.` : null; };
function takeIn(s: GameState, c: Ctx, adoptHeir: boolean): string {
  const w = W(s, c)!;
  const keep = keepCost(s, w);
  const son = adoptHeir ? adoptableSon(s, w) : undefined;
  const kids = childrenOf(s, w);
  comeHome(s, w);
  addOpinion(w, TAKE_HER, 'You took her home when she was widowed');
  for (const k of kids) addOpinion(k, TAKE_KIDS, 'Raised in your house');
  s.flags[`sorKeep_${w.id}`] = keep;
  s.flags[`sorKeepAt_${w.id}`] = now(s);
  s.sflags.sororKept = [...kept(s).filter((id) => id !== w.id), w.id].join('|');
  const parts = [`${shortName(w)} comes home with her maids${kids.length ? ', her children and their nurse, and the house is loud again' : ''}.`, `${fx.money(s, -keep)} (the first year's keep)`, `${shortName(w)}'s opinion ${sgn(TAKE_HER)}`, kids.length ? `her children's opinion ${sgn(TAKE_KIDS)}` : ''];
  if (son) {
    const from = houseOf(s, son);
    parts.push(`By the old rite of adoption ${shortName(son)} passes into your house.`, adopt(s, son.id), `His opinion of you ${ADOPTED_OPINION}`, `${from} +${ADOPTED_HOUSE}`);
  }
  return fx.join(...parts);
}
