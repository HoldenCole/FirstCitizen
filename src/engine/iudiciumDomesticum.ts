// The family court (iudicium domesticum). A Roman father held the power of life and death over the children in his
// power, and a husband judged his wife; neither judged alone, but before a council of kinsmen and friends (consilium
// propinquorum), as the law of Romulus had it for a wife's adultery or wine (Dionysius of Halicarnassus 2.25.6).
// In 140 BC the Macedonians accused D. Iunius Silanus of extortion in his province; his father, T. Manlius Torquatus,
// asked the Senate to let him hear the case at home, found him guilty, and banished him from his sight. The son hanged
// himself that night; the father did not attend the funeral, and gave his opinions to those who consulted him that day
// as usual (Valerius Maximus 5.8.3; Livy, Periochae 54). L. Gellius, when rumour accused his son of incest with his
// stepmother and of plotting parricide, called almost the whole Senate to his council and acquitted him (Valerius
// Maximus 5.9.1). Tarius judged a son who had plotted his death with Augustus on his council, and on the emperor's vote
// sent him into exile at Massilia, still paying his allowance (Seneca, On Mercy 1.15). In AD 57 Pomponia Graecina,
// accused of a foreign superstition, was handed to her husband Aulus Plautius to judge "by the ancient custom", before
// her kin; he acquitted her (Tacitus, Annals 13.32). The Senate gave the women condemned in the Bacchanalian inquiry of
// 186 BC to their families to punish (Livy 39.18.6), and husbands' severity was proverbial: Sulpicius Gallus divorced
// his wife for going out bareheaded (Valerius Maximus 6.3.10-12). Without the house, the case went to a public court:
// the extortion court, or the aediles, who summoned matrons before the people for unchastity and sent some into exile
// (Livy 10.31.9, 25.2.9). Under the emperors the custom faded: Hadrian deported a father who killed his son (Digest
// 48.9.5), Alexander Severus told a father to bring a son's grave offences to the governor (Code 8.46.3, AD 227), and
// the Christian emperors sent a young kinsman's graver crimes to the judges (Theodosian Code 9.13.1, AD 365). Strong in
// the Republic and the early Principate; rarer after AD 100; gone after AD 300. A wife's adultery is the house's to
// judge only before Augustus' law of 18 BC: after it, a public crime (engine/adultery.ts brings that law to a married
// daughter's door), so this court does not hear it.
//
// State: flags.idomAt (months played at the last accusation: a cooldown for the house). A son banished from your sight,
// or condemned by a public court (and so stripped of his citizenship), leaves your power and your line under the mark
// emancipation sets (flags.emancipated_<id>, engine/decisionState.ts), which keeps him out of family.ts#heirCandidates.
// A wife you put away has her dowry claimed back through engine/dos.ts#oweDowry, less the shares the law let you keep.
import { onThrone } from './whoNow';
import { houseOfBirth } from './gensName';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef, type EventOption } from './events';
import { chance, clamp, pick } from './rng';
import * as fx from './effects';
import { isFreedman } from './libertusState';
import { ofStanding } from './station';
import { addOpinion, age, fmtMoney, fullName, lawEnacted, player, playerFamilyMembers, shortName, yearLabel, WED_AGE } from './util';
import { isWard } from './childState';
import { isEmancipated } from './decisionState';
import { currentHeir, divorce, heirCandidates, killPerson } from './family';
import { exileNpc } from './courts';
import { reigningPrinceps } from './court';
import { isAmicus } from './amicusCaesaris';
import { enemyOf } from './rivalState';
import { factionName } from './factionNames';
import { christianStatus } from './faithState';
import { isChristian, rel } from './religionState';
import { dowryEstimate, oweDowry, retentionShare, type Mores } from './dos';
import { veiled } from './virgoState';
import { PROVINCES, isRomanIn } from '../data/world';

type Ctx = Record<string, string | number>;
export type Kind = 'extortion' | 'plot' | 'rites' | 'adultery';
export type Council = 'kin' | 'senate' | 'caesar';
export type Cult = 'bacchus' | 'isis' | 'sabbath' | 'christ';
type Role = 'son' | 'wife' | 'daughter';

/** Months between two accusations in the house. */
export const COOLDOWN = 96;
/** The monthly chance of an accusation while there is someone to accuse (times the custom's strength). */
export const CHANCE = 0.006;
/** A man with a household of his own: younger men sit in judgment on no one. */
export const MIN_AGE = 25;
/** Augustus' law on adultery: from 18 BC a wife's adultery is a public crime, no longer the house's to judge. */
export const LEX_IULIA = -18;
/** Influence spent bringing the great men of the Senate to your house. */
export const SENATE_COST = 8;
/** Caesar's opinion of you that lets you ask him to sit on your council (his friendship will do as well). */
export const COURT_STANDING = 30;
/**
 * What each council's verdict is worth: dignitas and the old senators' standing for a condemnation, dignitas for an
 * acquittal that stands, the share of accusers who go to a public court anyway (before the charge's own weight), and
 * how far a court that hears the case after an acquittal defers to the men who gave it.
 */
export const VERDICT: Record<Council, { condemn: number; standing: number; acquit: number; pursue: number; court: number }> = {
  kin: { condemn: 3, standing: 2, acquit: 1, pursue: 0.5, court: 0 },
  senate: { condemn: 6, standing: 4, acquit: 3, pursue: 0.25, court: 0.1 },
  caesar: { condemn: 8, standing: 4, acquit: 4, pursue: 0.05, court: 0.2 },
};
/** Provincial envoys press a case hardest; a rumour has the fewest friends to carry it into court. */
const PRESS: Record<Kind, number> = { extortion: 1.2, plot: 0.6, rites: 1, adultery: 0.8 };
/** A public court's chance of convicting, by the charge. */
const CONVICT: Record<Kind, number> = { extortion: 0.5, plot: 0.3, rites: 0.45, adultery: 0.4 };
/** Dignitas lost when the accusers carry your acquittal to a public court anyway. */
export const STAKE = 5;
export const CONDEMNED = -60;
export const RELEGATED = -20;
export const ACQUITTED = 25;
export const HANDED = -10;
/** Your wife, when it is her son or daughter you condemn. */
export const MOTHER = -20;
/** The man who spread the charge, when your verdict calls him a liar. */
export const ACCUSER = -10;
/** Augustus urged exile on an allowance for Tarius' son: following such counsel pleases Caesar, banishing goes against it. */
export const CAESAR = 5;
/** Banishing your own son is not done calmly. */
export const BANISH_STRESS = 10;
export const BANISH_YEARS = 10;
export const RELEGATE_YEARS = 5;
export const WOMAN_YEARS = 5;
export const DEFEND_STRESS = 5;
export const DEFENDED = 20;
export const DEFENDED_DIG = 2;
export const LEFT = 5;
export const LOST_WITH_YOU = -6;
export const LOST_WITHOUT_YOU = -3;
export const ABANDONED = -10;

const pct = (x: number) => `${Math.round(x * 100)}%`;
const neg = (n: number) => `−${Math.abs(n)}`;
const round100 = (x: number) => Math.round(x / 100) * 100;
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const him = (p?: Person) => (p?.gender === 'f' ? 'her' : 'him');
const his = (p?: Person) => (p?.gender === 'f' ? 'her' : 'his');

/** How much life the custom has: strong in the Republic and the early Principate, rarer after AD 100, gone by AD 300. */
export const customStrength = (year: number): number => (year < 100 ? 1 : year < 300 ? 0.4 : 0);

// —— who is in the house, and in your power ——

const P = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid)];
const KINDS: readonly string[] = ['extortion', 'plot', 'rites', 'adultery'];
const kindOf = (c: Ctx): Kind => (KINDS.includes(String(c.kind)) ? (String(c.kind) as Kind) : 'plot');
const councilOf = (c: Ctx): Council => { const v = String(c.council); return v === 'senate' || v === 'caesar' ? v : 'kin'; };
const CULTS: readonly string[] = ['bacchus', 'isis', 'sabbath', 'christ'];
const cultOf = (c: Ctx): Cult => (CULTS.includes(String(c.cult)) ? (String(c.cult) as Cult) : 'isis');
const accuserOf = (s: GameState, c: Ctx): Person | undefined => { const a = c.aid ? s.people[String(c.aid)] : undefined; return a?.alive ? a : undefined; };
const roleOf = (s: GameState, p: Person): Role => (p.gender === 'm' ? 'son' : p.id === player(s).spouseId ? 'wife' : 'daughter');
const isSon = (s: GameState, c: Ctx) => P(s, c)?.gender === 'm';

/** Still his to judge: the wife in his house, or a son or an unmarried daughter in his power, alive and not in exile. */
export function inPower(s: GameState, p: Person | undefined): p is Person {
  if (!p?.alive || p.exiled || p.familyId !== s.playerFamilyId || p.id === s.playerId) return false;
  if (p.id === player(s).spouseId) return p.gender === 'f';
  if (p.fatherId !== s.playerId || isEmancipated(s, p.id)) return false;
  return p.gender === 'm' || (!p.spouseId && p.vestal === undefined && !veiled(s, p));
}

/** The head of a house of his own: not a ward, and not a son whose father still lives (the heir's start). */
export function isPaterfamilias(s: GameState): boolean {
  const pc = player(s);
  if (isWard(s) || s.families[s.playerFamilyId]?.headId !== s.playerId) return false;
  const f = pc.fatherId ? s.people[pc.fatherId] : undefined;
  return !(f?.alive && f.familyId === s.playerFamilyId);
}

const wifeIn = (s: GameState): Person | undefined => { const id = player(s).spouseId; const w = id ? s.people[id] : undefined; return inPower(s, w) ? w : undefined; };
const sonsIn = (s: GameState): Person[] => playerFamilyMembers(s).filter((p) => p.gender === 'm' && !p.currentOffice && age(s, p) >= 18 && inPower(s, p));
const daughtersIn = (s: GameState): Person[] => playerFamilyMembers(s).filter((p) => p.gender === 'f' && p.id !== player(s).spouseId && age(s, p) >= WED_AGE && inPower(s, p));
/** Your wife, when the accused is her child. */
const motherOf = (s: GameState, p: Person): Person | undefined => { const w = wifeIn(s); return w && p.motherId === w.id ? w : undefined; };

const SERVED = ['quaestor', 'military_tribune', 'praetor', 'consul'];
/** He has held a post abroad: a quaestorship or tribunate in the lists, or a staff post found for him (engine/kin.ts and
 *  the son_on_staff decision leave nothing behind but the dignitas it earned him). */
export const servedAbroad = (p: Person): boolean => p.offices.some((o) => SERVED.includes(o.office)) || p.dignitas >= 10;

/** The foreign rites a Roman house could be accused of in this year (never the player's own, nor any for a Christian). */
export function cultsFor(s: GameState): Cult[] {
  if (isChristian(s)) return [];
  const y = s.year;
  const out: Cult[] = [];
  if (y < -100) out.push('bacchus');
  if (y >= -100 && y < 40) out.push('isis'); // tolerated once Gaius built her temple on the Campus Martius
  if (y >= -60 && y < 300) out.push('sabbath');
  if (y >= 64 && y < 313 && christianStatus(s) < 2) out.push('christ');
  const own = rel(s).cults;
  return out.filter((c) => !own.includes(c));
}

/** Everyone the house could see accused this month, with the charge. */
export function accusable(s: GameState): { p: Person; kind: Kind }[] {
  const out: { p: Person; kind: Kind }[] = [];
  for (const p of sonsIn(s)) {
    out.push({ p, kind: 'plot' });
    if (age(s, p) >= 22 && servedAbroad(p)) out.push({ p, kind: 'extortion' });
  }
  const rites = cultsFor(s).length > 0;
  const w = wifeIn(s);
  if (w && rites) out.push({ p: w, kind: 'rites' });
  if (w && s.year < LEX_IULIA) out.push({ p: w, kind: 'adultery' });
  if (rites) for (const d of daughtersIn(s)) out.push({ p: d, kind: 'rites' });
  return out;
}

/** The province that complains: one he served in, if the lists say, or one Rome holds this year. */
function provinceOf(s: GameState, p: Person): string {
  const held = [...p.offices].reverse().find((o) => o.province && PROVINCES[o.province]);
  if (held?.province) return held.province;
  const open = Object.values(PROVINCES).filter((x) => x.id !== 'italia' && isRomanIn(x, s.year));
  return open.length ? pick(s, open).id : 'sicilia';
}

const EVENT_OF: Record<Kind, string> = { extortion: 'idom_son_charged', plot: 'idom_son_rumour', rites: 'idom_woman_charged', adultery: 'idom_woman_charged' };

export function iudiciumDomesticumMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled || !s.player.inRome || onThrone(s) || age(s, pc) < MIN_AGE) return; // nobody charges Caesar's wife before Caesar's prefect
  if (s.flags.idomAt !== undefined && s.stats.monthsPlayed - s.flags.idomAt < COOLDOWN) return;
  const k = customStrength(s.year);
  if (!k || !isPaterfamilias(s) || !chance(s, CHANCE * k)) return;
  const cases = accusable(s);
  if (!cases.length) return;
  const { p, kind } = pick(s, cases);
  const ctx: Ctx = { pid: p.id, kind };
  if (kind === 'extortion') ctx.prov = provinceOf(s, p);
  else {
    if (kind === 'rites') ctx.cult = pick(s, cultsFor(s));
    const a = enemyOf(s);
    if (a) ctx.aid = a.id;
  }
  s.flags.idomAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: EVENT_OF[kind], ctx });
}

// —— the odds ——

export const pursueOdds = (kind: Kind, council: Council): number => clamp(VERDICT[council].pursue * PRESS[kind], 0.02, 0.8);
/** A son condemned in his father's house: the more he loved his father, the harder it falls (Silanus hanged himself). */
export const despairOdds = (p: Person): number => clamp(0.2 + Math.max(0, p.opinion) / 250, 0.2, 0.6);
/** The public court convicts this often: a greedy son is easier to believe guilty of extortion, an honest one harder;
 *  after an acquittal in your house the court defers a little to the council that gave it. */
export function convictOdds(s: GameState, c: Ctx): number {
  const kind = kindOf(c);
  const p = P(s, c);
  let x = CONVICT[kind];
  if (kind === 'extortion' && p) x += (p.traits.includes('greedy') ? 0.15 : 0) - (p.traits.includes('honest') ? 0.15 : 0);
  if (c.why === 'pursued') x -= VERDICT[councilOf(c)].court;
  return clamp(x, 0.05, 0.9);
}
/** Speaking for the accused yourself: your oratory moves the court either way from what it would do alone. */
export const defendOdds = (s: GameState, c: Ctx): number => clamp(1 - convictOdds(s, c) + (fx.checkChance(s, 'oratory', 8) - 0.5) * 0.5, 0.05, 0.9);
/** Five years of a son's allowance at Massilia, paid as Tarius paid it. */
export const allowanceCost = (s: GameState): number => round100(clamp(Math.max(0, s.player.money) * 0.03, 1500, 15_000));
/** What the provincials are awarded when the court convicts a son of extortion: his father pays it. */
export const restitution = (s: GameState): number => round100(clamp(Math.max(0, s.player.money) * 0.05, 2000, 30_000));
const relegateDig = (k: Council) => Math.ceil(VERDICT[k].condemn / 2);

/** Where the case goes if the house does not judge it. */
export function courtName(s: GameState, kind: Kind): string {
  if (kind === 'extortion') return s.year >= -4 ? 'the Senate, sitting as a court' : lawEnacted(s, 'lex_repetundae') ? 'the extortion court' : 'judges named by the Senate';
  if (kind === 'adultery') return 'the aediles and the people';
  if (s.year >= 14) return 'the prefect of the city';
  if (kind === 'rites') return s.year >= -27 ? 'the Senate' : 'the consuls';
  return 'the praetor\'s court';
}
const provName = (c: Ctx) => PROVINCES[String(c.prov)]?.name ?? 'his province';
/** Who brought the charge, and whether they are many (for the verb). */
const accusers = (s: GameState, c: Ctx): [string, boolean] => {
  if (kindOf(c) === 'extortion') return [`the envoys of ${provName(c)}`, true];
  const a = accuserOf(s, c);
  return a ? [shortName(a), false] : kindOf(c) === 'plot' ? ['the men who spread the rumour', true] : ['the informer', false];
};

// —— the heir ——

/** If he is your heir, who would be heir without him. */
export function heirLoss(s: GameState, p: Person): string {
  if (currentHeir(s)?.id !== p.id) return '';
  const next = heirCandidates(s).find((x) => x.id !== p.id);
  return next ? `he is your heir: ${shortName(next)} would be heir in his place` : 'he is your only heir: without him the house has none';
}
const heirNow = (s: GameState): string => { const h = currentHeir(s); return h ? `your heir is now ${shortName(h)}` : 'your house has no heir'; };
/** Out of your power and your line: the mark emancipation sets, which family.ts reads. */
function leaveLine(s: GameState, p: Person): void {
  s.flags[`emancipated_${p.id}`] = 1;
  if (s.player.heirId === p.id) s.player.heirId = undefined;
}

// —— Caesar ——

const caesarName = (s: GameState) => { const pr = reigningPrinceps(s); return pr ? shortName(pr) : 'Caesar'; };
/** Caesar will sit on your council if he thinks well of you, or calls you his friend. */
export const caesarWillSit = (s: GameState): boolean => { const pr = reigningPrinceps(s); return !!pr && (pr.opinion >= COURT_STANDING || isAmicus(s)); };
const caesarOp = (s: GameState, d: number): string => {
  const pr = reigningPrinceps(s);
  if (!pr) return '';
  addOpinion(pr, d, d > 0 ? 'You followed his counsel on your own council' : 'You went harder than he urged on your council');
  return `Caesar's opinion ${d > 0 ? '+' : '−'}${Math.abs(d)}`;
};

// —— a wife put away ——

const moresOf = (kind: Kind): Mores => (kind === 'adultery' ? 'adultery' : 'lesser');
/** The house she was born to, as family.ts#divorce finds it: the house that takes offence. */
const herHouse = (s: GameState, w: Person) => houseOfBirth(s, w);
/** Her dowry, and what the law lets you keep when you put her away for her fault: a sixth for each child up to three, a
 *  sixth more for adultery, an eighth for lesser misconduct (Ulpian, Tituli 6.10, 6.12; engine/dos.ts). */
export function dowryTerms(s: GameState, w: Person, mores: Mores): { sum: number; keep: number; kids: number } {
  const sum = dowryEstimate(s, w);
  const kids = w.childrenIds.filter((id) => { const k = s.people[id]; return !!k?.alive && k.fatherId === s.playerId; }).length;
  return { sum, kids, keep: Math.min(sum, round100(sum * retentionShare('divorce', kids, true, mores))) };
}
function divorceHint(s: GameState, w: Person, mores: Mores): string {
  const d = dowryTerms(s, w, mores);
  return `you divorce her${herHouse(s, w) ? ' (her house −35)' : ''}, and her people claim back ${fmtMoney(d.sum - d.keep)} denarii of her ${fmtMoney(d.sum)} denarii dowry: the law lets you keep ${fmtMoney(d.keep)} denarii for ${d.kids ? 'the children and ' : ''}her fault`;
}
/** The council found the fault hers, so the bond with her father's house ends without a breach on your side; the dowry
 *  is left to engine/dos.ts to claim, or repaid at once if another claim is already in hand. */
function putAway(s: GameState, w: Person, mores: Mores): string {
  const d = dowryTerms(s, w, mores);
  const owed = d.sum - d.keep;
  const fam = herHouse(s, w);
  // the bonds family.ts#divorce would count as broken by you: the same marriage bonds, ended by her fault instead
  const name = fullName(w);
  if (s.player.bonds) s.player.bonds = s.player.bonds.filter((b) => !(b.broken === undefined && b.why.startsWith('the marriage of') && b.why.includes(name)));
  divorce(s, s.playerId, 'returned');
  const ended = `The marriage is dissolved${fam ? ': her house −35' : ''}`;
  return oweDowry(s, w, { fault: true, mores })
    ? fx.join(ended, `her people will claim back ${fmtMoney(owed)} denarii of her dowry, and you keep ${fmtMoney(d.keep)} denarii`)
    : fx.join(ended, `you repay ${fmtMoney(owed)} denarii of her dowry at once, and keep ${fmtMoney(d.keep)} denarii`, fx.money(s, -owed));
}

// —— words ——

/** A father who judged his son before you, as near your own day as history allows. */
function sonPrecedent(s: GameState, kind: Kind): string {
  if (kind === 'plot' && s.year >= 14) return 'Tarius judged his son so, with Augustus himself on his council';
  if (kind === 'plot' && s.year >= -69) return 'Lucius Gellius called almost the whole Senate to his house to judge his son on such a rumour';
  if (s.year >= -139) return 'Manlius Torquatus heard the Macedonians against his son Silanus in his own house, and gave judgment there';
  return 'they say the father of Spurius Cassius tried his son at home, and put him to death';
}
function womanPrecedent(s: GameState, role: Role): string {
  if (role === 'daughter') return 'a daughter in her father\'s power is his to judge, as a son is';
  return s.year >= 58 ? 'Aulus Plautius judged his wife Pomponia Graecina so, by the ancient custom, before her kin' : 'since Romulus a husband has judged his wife, with her kinsmen sitting by';
}
const CULT_WHAT: Record<Cult, string> = {
  bacchus: 'goes out at night to the rites of Bacchus, where men and women are initiated together in the dark',
  isis: 'keeps the fasts of Isis, sleeps apart on the goddess\'s holy nights, and gives money to her shaven priests in linen',
  sabbath: 'lights the lamps on the Jewish sabbath, keeps their fasts, and sends gifts to their house of prayer across the Tiber',
  christ: 'goes out before dawn to sing hymns to Christ as to a god, and will not burn incense at the shrine of your household',
};
function cultLaw(s: GameState, cult: Cult): string {
  if (cult === 'bacchus') return s.year >= -185 ? 'Since the Senate\'s decree of 186 BC such rites are a crime, and the women condemned in that inquiry were handed to their own families to punish.' : 'The Senate has begun to fear these rites.';
  if (cult === 'isis') return s.year >= -58 && s.year <= -48 ? 'The Senate has had her altars on the Capitol torn down.' : s.year === 19 ? 'Tiberius has crucified her priests and thrown her image into the Tiber.' : 'The old senators call it an Egyptian superstition.';
  if (cult === 'sabbath') return s.year === 19 ? 'Tiberius has ordered the Jews out of Rome.' : s.year === 49 ? 'Claudius has ordered the Jews out of Rome for their quarrels.' : s.year >= 89 && s.year <= 96 ? 'Domitian\'s informers charge the wives of senators with Jewish ways, as atheism.' : 'The Forum calls it a foreign superstition.';
  return christianStatus(s) === 0 ? 'An edict of the emperor makes every Christian a criminal.' : 'The law makes it a crime, though no one hunts them: anyone with a grudge may denounce them.';
}
function postOf(p: Person): string {
  const held = (k: string) => p.offices.some((x) => x.office === k);
  return held('praetor') || held('consul') ? 'his governorship' : held('quaestor') ? 'his year as quaestor' : held('military_tribune') ? 'his years as a tribune with the legions' : 'his time on the governor\'s staff';
}
function answerOf(c: Ctx, p: Person): string {
  const kind = kindOf(c);
  if (kind === 'extortion') return `The envoys from ${provName(c)} read out their accounts, and ${shortName(p)} answers them line by line`;
  if (kind === 'plot') return `The slave who talked is questioned, and ${shortName(p)} swears by every god that he never wished you dead`;
  if (kind === 'adultery') return `Her maid is questioned, and ${shortName(p)} swears by Juno that she has done nothing`;
  return cultOf(c) === 'christ' ? `${shortName(p)} will not deny Christ, nor curse him` : `${shortName(p)} does not deny the rites: she says they are no crime`;
}
const CONVENE: Record<Council, string> = {
  kin: 'You send for your kinsmen and the old friends of the house: the council will sit in your atrium tomorrow',
  senate: 'Your freedmen go from house to house on the Palatine with your invitation, and the great men of the Senate say they will come',
  caesar: 'You go up to the Palatine to ask, and Caesar says he will come, as a friend of the house',
};

// —— the hints, which read what the effects will do ——

function councilHint(s: GameState, c: Ctx, k: Council): string {
  const v = VERDICT[k];
  const kind = kindOf(c);
  return `${k === 'kin' ? 'a light' : k === 'senate' ? 'a heavy' : 'the weightiest'} council: a condemnation earns dignitas +${v.condemn} and +${v.standing} standing with the ${factionName(s, 'optimates')}; an acquittal earns dignitas +${v.acquit}, and ${pct(pursueOdds(kind, k))} the accusers take it to ${courtName(s, kind)} anyway`;
}
function convictedHint(s: GameState, c: Ctx, p: Person): string {
  const role = roleOf(s, p);
  if (role === 'son') {
    const h = heirLoss(s, p);
    return `he goes into exile for ${BANISH_YEARS} years and, with his citizenship, leaves your power and your line${h ? ` (${h})` : ''}${kindOf(c) === 'extortion' ? `, and you repay the provincials ${fmtMoney(restitution(s))} denarii` : ''}`;
  }
  if (role === 'wife') return `she is relegated for ${WOMAN_YEARS} years and ${divorceHint(s, p, moresOf(kindOf(c)))}`;
  return `she is relegated for ${WOMAN_YEARS} years`;
}
function publicHint(s: GameState, c: Ctx): string {
  const p = P(s, c);
  const pc: Ctx = { ...c, why: 'handed' };
  return `${cap(his(p))} opinion ${neg(HANDED)}; the case goes to ${courtName(s, kindOf(c))}: speak for ${him(p)} there and ${pct(defendOdds(s, pc))} acquittal, or leave it to the court and ${pct(1 - convictOdds(s, pc))}${p ? `; if convicted, ${convictedHint(s, c, p)}` : ''}`;
}
function acquitHint(s: GameState, c: Ctx): string {
  const p = P(s, c);
  const k = councilOf(c);
  const a = accuserOf(s, c);
  const kind = kindOf(c);
  return `Dignitas +${VERDICT[k].acquit} if your verdict stands; ${his(p)} opinion +${ACQUITTED}${a ? `; ${shortName(a)} ${neg(ACCUSER)}` : ''}; ${pct(pursueOdds(kind, k))} the accusers take it to ${courtName(s, kind)} anyway: then dignitas ${neg(STAKE)} instead, and the trial follows`;
}
function relegateHint(s: GameState, c: Ctx): string {
  const p = P(s, c);
  const k = councilOf(c);
  const heir = p && currentHeir(s)?.id === p.id ? '; he stays your heir' : '';
  return `−${fmtMoney(allowanceCost(s))} denarii (his allowance for ${RELEGATE_YEARS} years); dignitas +${relegateDig(k)}; his opinion ${neg(RELEGATED)}; he lives ${RELEGATE_YEARS} years in exile at Massilia, still in your power${heir}${k === 'caesar' ? `; Caesar's opinion +${CAESAR}: it is the sentence he urged` : ''}`;
}
function condemnHint(s: GameState, c: Ctx): string {
  const p = P(s, c);
  const k = councilOf(c);
  const v = VERDICT[k];
  const base = `Dignitas +${v.condemn}, +${v.standing} standing with the ${factionName(s, 'optimates')}; ${his(p)} opinion ${neg(CONDEMNED)}`;
  if (!p) return base;
  const role = roleOf(s, p);
  if (role === 'wife') return `${base}; ${divorceHint(s, p, moresOf(kindOf(c)))}`;
  const mum = motherOf(s, p);
  const m = mum ? `; ${shortName(mum)} ${neg(MOTHER)}` : '';
  if (role === 'daughter') return `${base}${m}; she lives on your farm under guard until you find her a husband`;
  const h = heirLoss(s, p);
  return `${base}; stress +${BANISH_STRESS}${m}; ${pct(despairOdds(p))} he takes his own life${s.year >= -139 ? ', as Silanus did' : ''}; otherwise he goes abroad, out of your power and your line${h ? ` (${h})` : ''}${k === 'caesar' ? `; Caesar's opinion ${neg(CAESAR)}` : ''}`;
}

// —— the effects ——

const convene = (k: Council) => (s: GameState, c: Ctx): string => {
  const cost = k === 'senate' ? fx.influence(s, -SENATE_COST) : '';
  s.pending.push({ eventId: 'idom_council', ctx: { ...c, council: k } });
  return fx.join(k === 'caesar' ? CONVENE.caesar.replace('Caesar', caesarName(s)) : CONVENE[k], cost);
};
function handOver(s: GameState, c: Ctx): string {
  const p = P(s, c)!;
  const role = roleOf(s, p);
  addOpinion(p, HANDED, 'He would not judge me himself');
  s.pending.push({ eventId: 'idom_public', ctx: { ...c, why: 'handed' } });
  return fx.join(`You will not sit in judgment on your own ${role}: let ${courtName(s, kindOf(c))} do it`, `${his(p)} opinion ${neg(HANDED)}`);
}
function acquit(s: GameState, c: Ctx): string {
  const p = P(s, c)!;
  const k = councilOf(c);
  const a = accuserOf(s, c);
  const kind = kindOf(c);
  addOpinion(p, ACQUITTED, 'He acquitted me in his own house');
  if (a) addOpinion(a, ACCUSER, 'Your verdict called him a liar');
  const parts = [`${his(p)} opinion +${ACQUITTED}`, a ? `${shortName(a)} ${neg(ACCUSER)}` : ''];
  if (chance(s, pursueOdds(kind, k))) {
    s.pending.push({ eventId: 'idom_public', ctx: { ...c, why: 'pursued' } });
    const [who, many] = accusers(s, c);
    return fx.join(`You acquit ${him(p)}. But ${who} will not accept a verdict given in a private house, and ${many ? 'go' : 'goes'} to ${courtName(s, kind)}`, ...parts, fx.dignitas(s, -STAKE));
  }
  return fx.join(`You acquit ${him(p)}, and Rome accepts the verdict of your house`, fx.dignitas(s, VERDICT[k].acquit), ...parts);
}
function relegate(s: GameState, c: Ctx): string {
  const p = P(s, c)!;
  const k = councilOf(c);
  const cost = fx.money(s, -allowanceCost(s));
  addOpinion(p, RELEGATED, 'He sent me away to Massilia');
  exileNpc(s, p, RELEGATE_YEARS);
  return fx.join(`You find him guilty, and send him to Massilia for ${RELEGATE_YEARS} years with his allowance paid as before`, cost, fx.dignitas(s, relegateDig(k)), `his opinion ${neg(RELEGATED)}`, k === 'caesar' ? caesarOp(s, CAESAR) : '');
}
function condemn(s: GameState, c: Ctx): string {
  const p = P(s, c)!;
  const k = councilOf(c);
  const v = VERDICT[k];
  const role = roleOf(s, p);
  const mum = role === 'wife' ? undefined : motherOf(s, p);
  const common = [fx.dignitas(s, v.condemn), fx.standing(s, 'optimates', v.standing), `${his(p)} opinion ${neg(CONDEMNED)}`];
  if (mum) { addOpinion(mum, MOTHER, `You condemned our ${role}`); common.push(`${shortName(mum)} ${neg(MOTHER)}`); }
  if (role === 'wife') { addOpinion(p, CONDEMNED, 'He condemned me in his own house'); return fx.join('You find her guilty and send her back to her people', ...common, putAway(s, p, moresOf(kindOf(c)))); }
  if (role === 'daughter') { addOpinion(p, CONDEMNED, 'He condemned me in his own house'); return fx.join('You find her guilty. She goes to your farm in the hills with two old slaves to watch her, until you can find her a husband', ...common); }
  const odds = despairOdds(p); // what he felt for you before the verdict
  const wasHeir = currentHeir(s)?.id === p.id;
  addOpinion(p, CONDEMNED, 'He condemned me in his own house');
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(player(s))} judged his son ${fullName(p)} in his own house, and banished him from his sight.`);
  const parts = [...common, fx.stress(s, BANISH_STRESS), k === 'caesar' ? caesarOp(s, -CAESAR) : ''];
  const words = '"I judge my son unworthy of the Republic and of my house, and I order him out of my sight."';
  if (chance(s, odds)) {
    killPerson(s, p, ' by his own hand', true);
    return fx.join(`${words} That night ${shortName(p)} hangs himself. You do not go to the funeral: you sit in your atrium and give your opinion to those who come to consult you, as on any other day`, ...parts, wasHeir ? heirNow(s) : '');
  }
  leaveLine(s, p);
  exileNpc(s, p, BANISH_YEARS);
  return fx.join(`${words} ${shortName(p)} leaves Rome before dawn for the East, out of your power and out of your line`, ...parts, wasHeir ? heirNow(s) : '');
}
function cleared(s: GameState, p: Person, spoke: boolean): string {
  addOpinion(p, spoke ? DEFENDED : LEFT, spoke ? 'He spoke for me in court' : 'The court acquitted me');
  return fx.join(`${spoke ? 'You speak for an hour, and the benches are with you. ' : ''}${shortName(p)} is acquitted`, spoke ? fx.dignitas(s, DEFENDED_DIG) : '', `${his(p)} opinion +${spoke ? DEFENDED : LEFT}`);
}
function convicted(s: GameState, c: Ctx, p: Person, spoke: boolean): string {
  const role = roleOf(s, p);
  const kind = kindOf(c);
  const shame = fx.dignitas(s, spoke ? LOST_WITH_YOU : LOST_WITHOUT_YOU);
  if (!spoke) addOpinion(p, ABANDONED, 'He left me to the court');
  const cold = spoke ? '' : `${his(p)} opinion ${neg(ABANDONED)}`;
  if (role === 'son') {
    const wasHeir = currentHeir(s)?.id === p.id;
    const repay = kind === 'extortion' ? fx.money(s, -restitution(s)) : '';
    leaveLine(s, p);
    exileNpc(s, p, BANISH_YEARS);
    return fx.join(`${shortName(p)} is condemned. He goes into exile, and with his citizenship he loses his place in your power and in your line`, repay, shame, cold, wasHeir ? heirNow(s) : '');
  }
  if (role === 'wife') {
    const out = putAway(s, p, moresOf(kind));
    exileNpc(s, p, WOMAN_YEARS);
    return fx.join(`${shortName(p)} is condemned and relegated for ${WOMAN_YEARS} years`, out, shame, cold);
  }
  exileNpc(s, p, WOMAN_YEARS);
  return fx.join(`${shortName(p)} is condemned and relegated for ${WOMAN_YEARS} years`, shame, cold);
}

// —— the scenes ——

const valid = (s: GameState, c: Ctx) => inPower(s, P(s, c));

/** The choice every accusation ends in: who sits on your council, or the public court. */
function summon(): EventOption[] {
  return [
    { label: 'Call the great men of the Senate to your house.', hint: (s, c) => `Influence −${SENATE_COST}; ${councilHint(s, c, 'senate')}`,
      blocked: (s) => (isFreedman(s) ? 'The great men of the Senate do not sit in the house of a man who was a slave.' : !ofStanding(s) ? 'The great men of the Senate do not come to a house like yours.' : s.player.influence < SENATE_COST ? `You need ${SENATE_COST} influence` : null),
      effect: convene('senate') },
    { label: 'Call only your kinsmen and the friends of the house.', hint: (s, c) => `Free; ${councilHint(s, c, 'kin')}`, effect: convene('kin') },
    { label: 'Ask Caesar to sit on your council.',
      labelFn: (s) => `Ask ${caesarName(s)} to sit on your council${s.year >= 14 ? ', as Augustus sat on Tarius\'' : ''}.`,
      hint: (s, c) => `No cost; ${councilHint(s, c, 'caesar')}${isSon(s, c) ? `; he will urge exile on an allowance: his opinion +${CAESAR} if you follow him, ${neg(CAESAR)} if you banish your son` : ''}`,
      hidden: (s) => !reigningPrinceps(s),
      blocked: (s) => { const pr = reigningPrinceps(s); return !pr ? 'There is no Caesar to ask' : caesarWillSit(s) ? null : `You need standing at court: Caesar's opinion ${COURT_STANDING} or his friendship (his opinion of you: ${pr.opinion})`; },
      effect: convene('caesar') },
    { label: 'Hand the case to a public court.', labelFn: (s, c) => `Hand ${him(P(s, c))} over to ${courtName(s, kindOf(c))}.`, hint: publicHint, effect: handOver },
  ];
}

const EV: Record<string, EventDef> = {
  idom_son_charged: {
    id: 'idom_son_charged', image: '⚖', title: (s, c) => `${shortName(P(s, c)!)} and the Envoys of ${provName(c)}`,
    valid,
    text: (s, c) => {
      const p = P(s, c)!;
      const heir = heirLoss(s, p);
      return `Envoys from ${provName(c)} have come to Rome with a complaint against your son ${shortName(p)}. In ${postOf(p)} there, they say, he took money from their cities: for billeting, for grain, for letting a guilty man go. They mean to lay it before ${courtName(s, 'extortion')}.${heir ? ` And ${heir}.` : ''}\n\nBut he is in your power, and the oldest custom of Rome lets a father hear such a charge himself, at home, before a council of kinsmen and friends: ${sonPrecedent(s, 'extortion')}. Whom will you call to sit with you?`;
    },
    options: summon(),
  },
  idom_son_rumour: {
    id: 'idom_son_rumour', image: '⚖', title: (s, c) => `A Rumour About ${shortName(P(s, c)!)}`,
    valid,
    text: (s, c) => {
      const p = P(s, c)!;
      const a = accuserOf(s, c);
      const w = wifeIn(s);
      const step = w && p.motherId !== w.id ? `, and worse is said of him and his stepmother ${shortName(w)}` : '';
      const heir = heirLoss(s, p);
      return `It is all over the Forum before it reaches your house: your son ${shortName(p)}, they say, is plotting against your life, to have his inheritance while he is young enough to enjoy it${step}. ${a ? `${shortName(a)} repeats it in every portico.` : 'Nobody will say where it started.'} One of his slaves has talked, or been paid to.${heir ? ` ${cap(heir)}.` : ''}\n\nA son in his father's power may be tried by his father: ${sonPrecedent(s, 'plot')}. You are the man he is said to have plotted against, and you are to be his judge.`;
    },
    options: summon(),
  },
  idom_woman_charged: {
    id: 'idom_woman_charged', image: '⚖', title: (s, c) => (kindOf(c) === 'adultery' ? `The Talk About ${shortName(P(s, c)!)}` : `${shortName(P(s, c)!)} and the Foreign Rites`),
    valid,
    text: (s, c) => {
      const p = P(s, c)!;
      const a = accuserOf(s, c);
      const role = roleOf(s, p);
      const who = `${role === 'wife' ? 'your wife' : 'your daughter'} ${shortName(p)}`;
      if (kindOf(c) === 'adultery') return `${a ? `${shortName(a)} says it openly in the Forum` : 'Your household has whispered it for months, and now the Forum says it aloud'}: ${who} has a lover, a young man of the equestrian order who rides past your door too often. Rome has no court for a wife's adultery: ${womanPrecedent(s, role)}.\n\nIf you will not judge her, the aediles may summon her before the people for unchastity, as they have summoned other matrons before.`;
      const cult = cultOf(c);
      return `${a ? `${shortName(a)} has` : 'An informer has'} laid a charge against ${who}: she ${CULT_WHAT[cult]}. ${cultLaw(s, cult)}\n\nThe magistrates would rather leave a matter of a Roman house to its head than drag a ${role === 'wife' ? 'matron' : 'girl'} of good family before a tribunal: ${womanPrecedent(s, role)}. If you will not judge her, ${courtName(s, 'rites')} will.`;
    },
    options: summon(),
  },
  idom_council: {
    id: 'idom_council', image: '🏛', title: () => 'The Council of the House',
    valid,
    text: (s, c) => {
      const p = P(s, c)!;
      const k = councilOf(c);
      const role = roleOf(s, p);
      const son = role === 'son';
      const kin = role === 'wife' ? 'Her kinsmen and yours' : role === 'daughter' ? 'Your kinsmen and her mother\'s' : 'Your kinsmen and the old friends of your house';
      const masks = (s.families[s.playerFamilyId]?.prestige ?? 0) >= 25 ? ' under the wax masks of your ancestors' : ', where a new man\'s house has no ancestors\' masks to look down on them';
      const scene = k === 'kin' ? `${kin} sit in the atrium${masks}`
        : k === 'senate' ? 'Half the Senate is in your atrium: consulars on chairs carried in from the neighbours, great men who came because you asked, and will remember that they came'
          : `${caesarName(s)} sits among your council in the atrium like any friend of the house, and all Rome knows he has come`;
      const vote = k === 'caesar' ? `, Caesar among them as a private man would${son ? ': his is for exile at Massilia on an allowance, not for banishment' : ''}` : '';
      const heir = son ? heirLoss(s, p) : '';
      return `${scene}. ${answerOf(c, p)}.\n\nEach man gives his opinion in turn${vote}. The verdict is yours alone.${heir ? ` Remember that ${heir}.` : ''}`;
    },
    options: [
      { label: 'Acquit.', labelFn: (s, c) => `Acquit ${him(P(s, c))}.`, hint: acquitHint, effect: acquit },
      { label: 'Find him guilty, and send him to Massilia on his allowance.',
        labelFn: (s) => `Find him guilty, and send him to Massilia on his allowance${s.year >= 14 ? ', as Tarius did' : ''}.`,
        hint: relegateHint,
        hidden: (s, c) => !isSon(s, c),
        blocked: (s, c) => (!isSon(s, c) ? 'Only a son is sent away on an allowance' : s.player.money < allowanceCost(s) ? `You need ${fmtMoney(allowanceCost(s))} denarii` : null),
        effect: relegate },
      { label: 'Condemn.',
        labelFn: (s, c) => { const p = P(s, c); const role = p ? roleOf(s, p) : 'son'; return role === 'son' ? 'Banish him from your sight.' : role === 'wife' ? 'Find her guilty, and put her away.' : 'Find her guilty, and send her to the farm under guard.'; },
        hint: condemnHint, effect: condemn },
    ],
  },
  idom_public: {
    id: 'idom_public', image: '⚖', title: (s, c) => `${shortName(P(s, c)!)} Before the Court`,
    valid,
    text: (s, c) => {
      const p = P(s, c)!;
      const court = courtName(s, kindOf(c));
      const first = c.why === 'pursued'
        ? `Your verdict did not end it. ${cap(accusers(s, c)[0])} would not take a judgment given in a private house, and the case has gone to ${court} after all.`
        : `You would not judge ${him(p)} yourself, and the case has gone to ${court}.`;
      return `${first} ${shortName(p)} comes in mourning grey${p.gender === 'f' ? ', her hair unbound' : ', unshaven'}, and the benches are full. Will you speak for ${him(p)}?`;
    },
    options: [
      { label: 'Speak for the accused yourself.', labelFn: (s, c) => `Speak for ${him(P(s, c))} yourself.`,
        hint: (s, c) => { const p = P(s, c); return `Stress +${DEFEND_STRESS}; your oratory against the case: ${pct(defendOdds(s, c))} acquittal (dignitas +${DEFENDED_DIG}, ${his(p)} opinion +${DEFENDED}); otherwise ${p ? convictedHint(s, c, p) : 'a conviction'}, and dignitas ${neg(LOST_WITH_YOU)}`; },
        effect: (s, c) => { const p = P(s, c)!; const out = chance(s, defendOdds(s, c)) ? cleared(s, p, true) : convicted(s, c, p, true); return fx.join(out, fx.stress(s, DEFEND_STRESS)); } },
      { label: 'Leave it to the court.',
        hint: (s, c) => { const p = P(s, c); return `${pct(1 - convictOdds(s, c))} acquittal (${his(p)} opinion +${LEFT}); otherwise ${p ? convictedHint(s, c, p) : 'a conviction'}, dignitas ${neg(LOST_WITHOUT_YOU)} and ${his(p)} opinion ${neg(ABANDONED)}`; },
        effect: (s, c) => { const p = P(s, c)!; return chance(s, 1 - convictOdds(s, c)) ? cleared(s, p, false) : convicted(s, c, p, false); } },
    ],
  },
};
Object.assign(EVENTS, EV);
