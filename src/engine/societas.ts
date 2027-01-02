// Firms (R899): a law house, a doctors' house, builders, traders, a bank, a school, a book house, a brickworks, a wool house. Each
// lives by its people: his own, his friends, his freedmen and whoever asks for work. Its people do what the house is asked for,
// month by month; over and above that comes work of its own kind, with odds, which a few of them take on together. A firm moves
// to a larger house when its name is good enough; it has a rival in the same street; and two firms of one house help each other
// (data/societas.ts LINKS), until there is a company that can take on what nobody else in Rome can. The sums are societasState.ts.
import { CUSTOMERS, FIRMS, FIRM_KEYS, GRADES, GREAT, GREATS, JOB, JOBS, LINKS, MEN, QUIRKS, RIVALS, SCENES, WOMEN, type FirmKey, type FirmPick, type Great, type Job } from '../data/societas';
import { COURSES } from '../data/schools';
import { ACTIONS } from './actions';
import { friendly } from './bonds';
import { isCaptive } from './captiveState';
import { callingRank } from './commerce';
import { studied } from './education';
import * as fx from './effects';
import { EVENTS } from './events';
import { relationLabel } from './family';
import { kinsfolk } from './kinState';
import { lot } from './origoState';
import { clamp, pick, rand } from './rng';
import { told, type Pick } from './scenae';
import { ALLIES, BY_SIZE, GROW, LINK_GAIN, SEATS, companyOf, firmOf, firmsOf, gradeNo, linkSum, linked, linksOf, stepsOf, tradeOf, worksIn, worthOfFirm, type Company, type Firm, type Hand, type Tied } from './societasState';
import type { GameState, Person } from './types';
import { addOpinion, age, fmtMoney, log, player, playerFamilyMembers, shortName } from './util';
import { nameOn, viaBusy } from './viaState';

const now = (s: GameState): number => s.stats.monthsPlayed;
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const pct = (x: number): string => `${Math.round(x * 100)}%`;
const r10 = (n: number): number => Math.round(n / 10) * 10;
export const FIRM_AGE = 16;
/** the firm, as it is called in a sentence: "your law house" */
export const firmWord = (k: FirmKey): string => FIRMS[k].word;

// ————— the people —————
const personOf = (s: GameState, h: Hand): Person | undefined => (h.pid ? s.people[h.pid] : undefined);
export const isBoy = (s: GameState, h: Hand): boolean => { const p = personOf(s, h); return !!p && age(s, p) < 16; };
export const isAway = (s: GameState, h: Hand): boolean => h.away !== undefined && h.away > now(s);
const learntOf = (s: GameState, p: Person, k: FirmKey): number => Math.min(4, FIRMS[k].courses.filter((c) => (p.id === s.playerId ? studied(s, c) : (p.diplomas ?? []).includes(c))).length);
/** What one of the house is worth in a firm, from 1 to 20: his gifts, his schooling, the name that he has made, his trade. */
export const giftIn = (s: GameState, p: Person, k: FirmKey): number => {
  const d = FIRMS[k], c = p.id === s.playerId ? s.player.calling : undefined;
  return clamp(p.stats[d.main] * 0.6 + p.stats[d.second] * 0.25 + learntOf(s, p, k) * 1.5 + nameOn(p) / 30 + (c && d.calls.includes(c.id) ? callingRank(c.xp) : 0), 1, 20);
};
export function skillOf(s: GameState, f: Firm, h: Hand): number {
  const p = personOf(s, h), more = Math.min(6, h.xp / 14);
  if (p) return clamp(giftIn(s, p, f.k) + more, 1, 20);
  if (h.sid) { const x = s.player.household?.find((y) => y.id === h.sid); return clamp((x?.skill ?? 3) * 1.2 + more, 1, 20); }
  return clamp(h.base + more, 1, 20);
}
/** He may stand in it himself: not a senator, in a trade that a senator is not seen in; and only in Rome, and free. */
export const mayLead = (s: GameState, k: FirmKey): boolean => !(player(s).senator && FIRMS[k].sordid);
const present = (s: GameState): boolean => s.player.inRome && !s.player.soldier && !isCaptive(s) && !player(s).exiled;
export const headOf = (f: Firm): Hand | undefined => f.hands.find((h) => h.id === f.head);
export const headName = (s: GameState, f: Firm): string => (f.head === 'me' ? 'you' : headOf(f) ? handName(s, headOf(f)!) : 'nobody');
export function handName(s: GameState, h: Hand): string { const p = personOf(s, h); return p ? (p.familyId === s.playerFamilyId ? p.praenomen || shortName(p) : shortName(p)) : h.name; }
/** "your son", "your freedman", "a friend", "a stranger" */
export function tieOf(s: GameState, h: Hand): string {
  const p = personOf(s, h); if (p) return h.share ? 'your friend, and partner' : `your ${relationLabel(s, p)}`.replace('your kinsman', 'of your family');
  if (h.sid) return s.player.household?.find((x) => x.id === h.sid)?.freed ? 'your freedman' : 'your slave';
  return h.quirk ? QUIRKS.find((q) => q.id === h.quirk)!.text : 'hired';
}
/** How much is done by one who is worth `k`. */
const does = (k: number): number => 0.4 + k / 12;
const working = (s: GameState, f: Firm): Hand[] => f.hands.filter((h) => !isAway(s, h));
function output(s: GameState, f: Firm): number {
  const t = working(s, f).reduce((n, h) => n + does(skillOf(s, f, h)) * (isBoy(s, h) ? 0.5 : 1) * (f.work?.team.includes(h.id) ? 0.5 : 1), 0);
  return t + (f.head === 'me' ? does(giftIn(s, player(s), f.k)) * (!present(s) ? 0.2 : f.day === now(s) ? 1 : 0.6) : 0);
}
function leading(s: GameState, f: Firm): number {
  if (f.head === 'me') return present(s) ? player(s).stats.stewardship * 0.015 : -0.2;
  const h = headOf(f); if (!h) return -0.25; const p = personOf(s, h);
  return p ? p.stats.stewardship * 0.015 : skillOf(s, f, h) * 0.008;
}

// ————— the accounts —————
/** What sort of year it is for a trade: the same all year, and known to everybody in it. */
export const yearFor = (s: GameState, k: FirmKey): number => Math.round((((lot(s.seed, `${k}${s.year}`) % 41) - 18) / 100) * (FIRMS[k].swing / 0.2) * 100) / 100;
/** How much is asked for, in the work of one middling hand. */
function asked(s: GameState, f: Firm, ties: Tied[]): number {
  return SEATS[f.size] * 1.25 * (0.35 + f.fame / 105) * (1 + yearFor(s, f.k)) * (1 + linkSum(ties, f.k) * 0.05) * (1 - Math.max(0, f.rival.f - f.fame) / 200);
}
export interface Books { served: number; could: number; wanted: number; income: number; wages: number; rent: number; shares: number; net: number; links: number; lead: number; grade: number }
export function booksOf(s: GameState, f: Firm, ties: Tied[] = linksOf(s)): Books {
  const d = FIRMS[f.k], could = output(s, f), wanted = asked(s, f, ties), served = Math.min(could, wanted), links = linkSum(ties, f.k) * LINK_GAIN, lead = leading(s, f), grade = GRADES[gradeNo(s)]?.more ?? 0;
  const income = Math.round(served * d.rate * BY_SIZE[f.size] * Math.max(0.3, 1 + links + lead + grade));
  const wages = Math.round(f.hands.reduce((n, h) => n + h.pay, 0)), rent = Math.round(([5, 25, 80, 220, 600][f.size] * d.rate) / 100), left = income - wages - rent;
  const shares = Math.round(Math.max(0, left) * Math.min(0.5, f.hands.reduce((n, h) => n + (h.share ?? 0), 0)));
  return { served, could, wanted, income, wages, rent, shares, net: left - shares, links, lead, grade };
}
export const companyNet = (s: GameState): { income: number; upkeep: number; net: number } => { const t = linksOf(s), l = firmsOf(s).map((f) => booksOf(s, f, t)), income = l.reduce((n, b) => n + b.income, 0), upkeep = l.reduce((n, b) => n + b.wages + b.rent + b.shares, 0); return { income, upkeep, net: income - upkeep }; };
/** The month's money (engine/turn.ts economy). */
export function companyMoney(s: GameState, lines: string[]): { income: number; upkeep: number } {
  const t = linksOf(s); let income = 0, upkeep = 0;
  for (const f of firmsOf(s)) {
    const b = booksOf(s, f, t); let got = b.income * (1 + (rand(s) * 2 - 1) * FIRMS[f.k].swing);
    if (f.k === 'mensa' && rand(s) < 0.04) { const lost = r10(b.income * 2 * (linked(s, 'law', 'mensa') ? 0.5 : 1)); if (lost > 0) { got -= lost; lines.push(`A man who owed the bank money has left Rome by night: −${fmtMoney(lost)} denarii.`); } }
    income += got; upkeep += b.wages + b.rent + b.shares;
  }
  return { income, upkeep };
}

// ————— opening one —————
const start = (s: GameState): Company => (s.player.company ??= { firms: [], greats: [], seen: {}, n: 0 });
/** What is in his way, if he wants to begin. */
export const foundBar = (s: GameState, k: FirmKey): string | null => (age(s, player(s)) < FIRM_AGE ? `At ${FIRM_AGE}.` : !present(s) ? 'You would have to be in Rome.' : firmOf(s, k) ? 'You have one.' : s.player.money < FIRMS[k].cost ? `You need ${fmtMoney(FIRMS[k].cost)} denarii.` : null);
const newRival = (s: GameState, f: number) => { const used = firmsOf(s).map((x) => x.rival.n); return { n: pick(s, RIVALS.filter((r) => !used.includes(r))), f }; };
export function foundFirm(s: GameState, k: FirmKey): string {
  if (foundBar(s, k)) return ''; const d = FIRMS[k], c = start(s), led = mayLead(s, k) && !firmsOf(s).some((f) => f.head === 'me');
  const paid = fx.money(s, -d.cost), f: Firm = { k, since: now(s), size: 0, fame: Math.round(8 + giftIn(s, player(s), k) * (mayLead(s, k) ? 0.8 : 0.4)), head: led ? 'me' : '', hands: [], offers: [], asked: now(s), rival: newRival(s, 18 + Math.floor(rand(s) * 16)) };
  c.firms.push(f); let whose = '';
  if (!led) { const h = strangers(s, f).sort((a, b) => b.base - a.base)[0]; if (h) { f.hands.push(h); f.head = h.id; } whose = !h ? ' Nobody runs it yet.' : ` ${mayLead(s, k) ? `You cannot stand in two at once, so ${h.name} runs it for you.` : `A senator does not keep a shop. It is in the name of ${h.name}, who runs it, and everybody knows whose it is.`}`; }
  refresh(s, f); log(s, `You open ${d.name.toLowerCase().replace(/^(an?) /, '$1 ')}: ${d.houses[0]}.`, 'event');
  return `You have ${d.houses[0]}, and a name painted over it.${whose} ${cap(paid)}.`;
}

// ————— who works there —————
const wage = (k: number, q: number): number => Math.round((14 + k * 5) * q);
/** Three or four who ask for work this season. */
export function strangers(s: GameState, f: Firm): Hand[] {
  const q = Math.floor(now(s) / 3), c = start(s), taken = new Set(c.firms.flatMap((x) => x.hands.map((h) => h.name)));
  return Array.from({ length: f.size >= 2 ? 4 : 3 }, (_x, i) => {
    const l = (w: string, n: number) => lot(s.seed, `${f.k}${q}${i}${w}`) % n, woman = (f.k === 'lana' && l('w', 4) > 0) || (f.k === 'medica' && l('w', 3) === 0), names = woman ? WOMEN : MEN;
    const qk = QUIRKS[l('q', QUIRKS.length)], base = Math.min(15, 3 + l('k', 6) + Math.round(f.size * 1.6) + (qk.id === 'proud' || qk.id === 'cheap' ? 2 : 0));
    const from = l('n', names.length) + q, name = Array.from(names, (_n, j) => names[(from + j) % names.length]).find((x) => !taken.has(x)) ?? names[from % names.length]; taken.add(name); // nobody has the name of one who works for him already
    return { id: `h${f.k}${q}_${i}`, name, base, xp: 0, pay: wage(base, qk.pay), since: now(s), quirk: qk.id, ...(woman ? { f: 1 as const } : {}) };
  }).filter((h) => !c.firms.some((x) => x.hands.some((y) => y.id === h.id)) && !(c.seen[`no_${h.id}`]));
}
export const full = (f: Firm): boolean => f.hands.length >= SEATS[f.size];
/** Why one of the house, a relation or a friend cannot come; nothing if he can. */
export function comeBar(s: GameState, p: Person, k: FirmKey): string | null {
  const w = worksIn(s, p.id);
  return w ? `In your ${firmWord(w.k)}.` : p.senator && FIRMS[k].sordid ? 'A senator does not keep a shop.' : viaBusy(p) ? 'Has other work for the house.' : p.exiled || p.vestal !== undefined ? 'Cannot.' : null;
}
export interface Offer { h: Hand; why: string | null; note: string; group: 'family' | 'friends' | 'house' | 'strangers' }
export function offersFor(s: GameState, f: Firm): Offer[] {
  const out: Offer[] = [], has = (id: string) => f.hands.some((h) => h.pid === id || h.sid === id), put = (p: Person, pay: number, share: number | undefined, group: Offer['group'], note: string) => out.push({ h: { id: `p${p.id}`, name: shortName(p), pid: p.id, base: 0, xp: 0, pay, since: now(s), ...(share ? { share } : {}) }, why: comeBar(s, p, f.k), note, group });
  for (const p of playerFamilyMembers(s)) if (p.id !== s.playerId && p.alive && age(s, p) >= 12 && age(s, p) <= 75 && !has(p.id)) put(p, 0, undefined, 'family', age(s, p) < 16 ? 'To learn; half a hand until sixteen' : 'Takes no wage');
  const kin = kinsfolk(s, { minAge: 16, maxAge: 65, outside: true }).filter((p) => p.opinion >= 10 && !has(p.id));
  for (const p of kin) put(p, Math.round(wage(giftIn(s, p, f.k), 0.6)), undefined, 'family', 'Takes a little less than a stranger');
  for (const p of Object.values(s.people)) if (p.alive && p.id !== s.playerId && p.familyId !== s.playerFamilyId && friendly(s, p.id) && p.opinion >= 10 && age(s, p) >= 16 && age(s, p) <= 65 && !kin.includes(p) && !has(p.id)) put(p, 0, 0.1, 'friends', 'A tenth of what is left over');
  for (const x of s.player.household ?? []) if (!has(x.id) && !firmsOf(s).some((g) => g.hands.some((h) => h.sid === x.id))) out.push({ h: { id: `s${x.id}`, name: x.name, sid: x.id, base: 0, xp: 0, pay: 0, since: now(s) }, why: null, note: x.freed ? 'Your freedman; you keep him already' : 'Your slave; you keep him already', group: 'house' });
  for (const h of strangers(s, f)) out.push({ h, why: null, note: cap(QUIRKS.find((q) => q.id === h.quirk)!.text), group: 'strangers' });
  return out;
}
export function hire(s: GameState, f: Firm, o: Offer): string {
  if (full(f) || o.why) return ''; f.hands.push({ ...o.h, since: now(s) }); const p = personOf(s, o.h); if (!f.head) f.head = o.h.id;
  if (p && p.familyId === s.playerFamilyId) { addOpinion(p, 4, 'You gave them a place in the firm'); }
  return `${handName(s, o.h)} begins tomorrow${o.h.pay ? `, for ${fmtMoney(o.h.pay)} denarii a month` : o.h.share ? `, for ${pct(o.h.share)} of what is left over` : ''}.`;
}
const drop = (f: Firm, id: string): void => { f.hands = f.hands.filter((h) => h.id !== id); if (f.head === id) f.head = ''; if (f.work) f.work.team = f.work.team.filter((x) => x !== id); };
export function dismiss(s: GameState, f: Firm, h: Hand): string {
  const p = personOf(s, h), n = handName(s, h); drop(f, h.id); start(s).seen[`no_${h.id}`] = now(s);
  if (p?.alive) addOpinion(p, h.share ? -12 : -5, 'You sent them out of the firm');
  return `${n} hands back the key.${p ? ` ${cap(n)}'s opinion of you −${h.share ? 12 : 5}.` : ''}`;
}
export const leadBar = (s: GameState, f: Firm, h?: Hand): string | null => (h ? (isBoy(s, h) ? 'Too young to run it.' : null) : !mayLead(s, f.k) ? 'A senator does not keep a shop.' : firmsOf(s).some((x) => x !== f && x.head === 'me') ? 'You run another one already.' : null);
export function setHead(s: GameState, f: Firm, id: string): string { const h = f.hands.find((x) => x.id === id); if (leadBar(s, f, h)) return ''; f.head = h ? h.id : 'me'; const p = h && personOf(s, h); if (p) addOpinion(p, 3, 'You let them run the firm'); return h ? `${handName(s, h)} runs it from now on.` : 'You run it yourself from now on.'; }
/** Away to learn: half the time and no fee, if he has a school of his own. */
export const learnCost = (s: GameState, f: Firm): { fee: number; months: number } => (stepsOf(s, 'schola') ? { fee: 0, months: 3 } : { fee: 250 * (f.size + 1), months: 6 });
export const learnBar = (s: GameState, f: Firm, h: Hand): string | null => (isAway(s, h) ? 'Away learning.' : (h.been ?? 0) >= 2 ? 'Has learnt what can be taught.' : f.work?.team.includes(h.id) ? 'Is on a job.' : s.player.money < learnCost(s, f).fee ? `You need ${fmtMoney(learnCost(s, f).fee)} denarii.` : null);
export function sendToLearn(s: GameState, f: Firm, h: Hand): string {
  if (learnBar(s, f, h)) return ''; const c = learnCost(s, f); h.away = now(s) + c.months; h.been = (h.been ?? 0) + 1; h.xp += 35;
  return `${handName(s, h)} is away for ${c.months} months, to learn, and comes back 2.5 better at it.${c.fee ? ` ${cap(fx.money(s, -c.fee))}.` : ''}`;
}

// ————— a larger house; and selling it —————
export const GROW_FAME = [0, 20, 35, 50, 65] as const;
export const growCost = (f: Firm): number => FIRMS[f.k].cost * (GROW[f.size + 1] ?? 0);
export const growBar = (s: GameState, f: Firm): string | null => (f.size >= 4 ? 'There is nothing larger.' : f.fame < GROW_FAME[f.size + 1] ? `Its name must be ${GROW_FAME[f.size + 1]}; it is ${Math.floor(f.fame)}.` : s.player.money < growCost(f) ? `You need ${fmtMoney(growCost(f))} denarii.` : null);
export function growFirm(s: GameState, f: Firm): string {
  if (growBar(s, f)) return ''; const paid = fx.money(s, -growCost(f)); f.size++; refresh(s, f); const more = f.size >= 2 ? fx.influence(s, f.size) : '';
  log(s, `Your ${firmWord(f.k)} moves into ${FIRMS[f.k].houses[f.size]}.`, 'good');
  return `${cap(FIRMS[f.k].houses[f.size])}: room for ${SEATS[f.size]}, and a better sort of customer. ${[paid, more].filter(Boolean).map(cap).join('. ')}.`;
}
export function sellFirm(s: GameState, f: Firm, forced = false): string {
  const c = start(s), v = Math.round(worthOfFirm(f) * (forced ? 0.6 : 1)); c.firms = c.firms.filter((x) => x !== f); s.pending = s.pending.filter((e) => !(e.eventId.startsWith('soc_') && e.ctx?.f === f.k));
  if (c.great && GREAT[c.great.id]?.needs.includes(f.k)) delete c.great;
  for (const h of f.hands) { const p = personOf(s, h); if (p?.alive && !forced) addOpinion(p, -4, 'You sold the firm they worked in'); }
  log(s, `Your ${firmWord(f.k)} is sold.`, 'event'); return `The ${firmWord(f.k)} is sold, and the name over the door is painted out. ${cap(fx.money(s, v))}.`;
}
/** The creditors take the largest (engine/turn.ts, before he is bankrupt). */
export function firmForDebt(s: GameState): string | undefined { const f = [...firmsOf(s)].sort((a, b) => worthOfFirm(b) - worthOfFirm(a))[0]; if (!f) return undefined; const n = firmWord(f.k); sellFirm(s, f, true); return `Your creditors have your ${n} sold, for much less than it was worth.`; }

// ————— work at the door —————
export const jobName = (j: Job, who: string): string => cap(j.name.replace('%', who));
const PAY = [170, 560, 1500, 4000, 10000] as const, NEED = [5, 8, 11, 13, 15] as const;
export const jobPay = (j: Job, more = false): number => r10((PAY[j.size] * (FIRMS[j.kind].rate / 100) + 40) * (1 + j.hard * 0.08) * (more ? 1.5 : 1));
export const jobNeed = (j: Job): number => NEED[j.size] + j.hard;
function refresh(s: GameState, f: Firm): void {
  const old = f.offers.map((o) => o.j), pool = JOBS.filter((j) => j.kind === f.k && j.size <= f.size && j.size >= f.size - 1 && !old.includes(j.id) && f.work?.j !== j.id), n = f.size >= 2 ? 3 : 2; f.offers = []; f.asked = now(s);
  while (f.offers.length < n && pool.length) { const j = pool.splice(Math.floor(rand(s) * pool.length), 1)[0]; f.offers.push({ j: j.id, who: pick(s, CUSTOMERS.filter((c) => !f.offers.some((o) => o.who === c))) }); }
}
/** The three who would do it, the best first. */
export const teamFor = (s: GameState, f: Firm): Hand[] => working(s, f).filter((h) => !isBoy(s, h)).sort((a, b) => skillOf(s, f, b) - skillOf(s, f, a)).slice(0, 3);
/** How strong so many are together: the best counts for most. */
const together = (k: number[]): number => [...k].sort((a, b) => b - a).slice(0, 3).reduce((n, x, i) => n + x * [0.62, 0.24, 0.14][i], 0);
export function jobOdds(s: GameState, f: Firm, j: Job, o: { lead?: boolean; more?: boolean; team?: string[] } = {}): number {
  const t = o.team ? f.hands.filter((h) => o.team!.includes(h.id)) : teamFor(s, f), k = t.map((h) => skillOf(s, f, h)); if (o.lead) k.push(giftIn(s, player(s), f.k));
  return clamp(0.55 + (together(k) - jobNeed(j)) * 0.05 + linkSum(linksOf(s), f.k) * 0.03 + (o.lead ? 0.06 : 0) - (o.more ? 0.15 : 0), 0.05, 0.95);
}
export const takeBar = (s: GameState, f: Firm, lead = false): string | null => (f.work ? 'One at a time.' : lead ? (!mayLead(s, f.k) ? 'A senator is not seen in it.' : !present(s) ? 'You are not in Rome.' : s.player.actionsLeft < 1 ? 'You have no day to give it.' : null) : !teamFor(s, f).length ? 'There is nobody to send.' : null);
export function takeJob(s: GameState, f: Firm, i: number, o: { lead?: boolean; more?: boolean } = {}): string {
  const x = f.offers[i], j = x && JOB[x.j]; if (!j || takeBar(s, f, o.lead)) return '';
  const team = teamFor(s, f); if (o.lead) s.player.actionsLeft = Math.max(0, s.player.actionsLeft - 1);
  f.work = { j: j.id, who: x.who, end: now(s) + j.months, team: team.map((h) => h.id), ...(o.lead ? { lead: 1 as const } : {}), ...(o.more ? { more: 1 as const } : {}) }; f.offers.splice(i, 1); delete f.last; delete f.lastOk;
  const names = [...(o.lead ? ['You'] : []), ...team.map((h) => handName(s, h))]; return `${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]} ${names.length > 1 || o.lead ? 'take' : 'takes'} it on. It will be ${j.months === 1 ? 'a month' : `${j.months} months`}.`;
}
export const workOdds = (s: GameState, f: Firm): number => (f.work ? jobOdds(s, f, JOB[f.work.j], { lead: !!f.work.lead, more: !!f.work.more, team: f.work.team }) : 0);
function finish(s: GameState, f: Firm): void {
  const w = f.work!, j = JOB[w.j], odds = workOdds(s, f), ok = rand(s) < odds, pay = jobPay(j, !!w.more), name = jobName(j, w.who); delete f.work;
  for (const id of w.team) { const h = f.hands.find((x) => x.id === id); if (h) h.xp += ok ? j.months * 1.5 : j.months; }
  const got = ok ? [fx.money(s, pay), ...(['influence', 'popularity', 'dignitas', 'clients'] as const).map((k) => (j.g?.[k] ? fx[k](s, j.g[k]!) : ''))] : [fx.money(s, -r10(pay * 0.15))];
  const fame = ok ? 2 + j.size + (w.more ? 0 : 1) : -(2 + j.size); f.fame = clamp(f.fame + fame, 0, 100); f.lastOk = ok ? 1 : 0;
  f.last = `${name}: ${ok ? 'well done, and paid for' : 'it went badly'}. ${[...got.filter(Boolean), `the firm's name ${fame > 0 ? '+' : '−'}${Math.abs(fame)}`].map((t, i) => (i ? t : cap(t))).join(', ')}.`;
  log(s, `Your ${firmWord(f.k)}. ${f.last}`, ok ? 'good' : 'bad');
}

// ————— the rival —————
export const rivalOdds = (s: GameState, f: Firm): number => clamp(fx.checkChance(s, 'intrigue', 8) * 0.5 + 0.2 + (f.fame - f.rival.f) * 0.004, 0.1, 0.9);
/** to buy him out: what his house is worth, and something for his pride */
export const buyCost = (f: Firm): number => r10(FIRMS[f.k].cost * GROW[Math.min(4, f.size)] * (0.7 + f.rival.f / 80));
export const buyBar = (s: GameState, f: Firm): string | null => (f.size < 1 ? 'Not from so small a house.' : f.rival.f <= 5 ? 'There is nobody left to buy.' : f.fame < f.rival.f + 10 ? `Your name must be 10 above theirs; it is ${Math.floor(f.fame)} to ${Math.round(f.rival.f)}.` : s.player.money < buyCost(f) ? `You need ${fmtMoney(buyCost(f))} denarii.` : null);
export function buyRival(s: GameState, f: Firm): string {
  if (buyBar(s, f)) return ''; const paid = fx.money(s, -buyCost(f)), n = f.rival.n; f.rival = { n, f: 4 }; f.fame = clamp(f.fame + 8, 0, 100); const inf = fx.influence(s, 2 + f.size);
  const h = full(f) ? undefined : strangers(s, f)[0]; if (h) { h.base = Math.min(16, h.base + 3); h.quirk = 'steady'; h.pay = wage(h.base, 1); f.hands.push(h); }
  log(s, `You buy out ${n}.`, 'good'); return `The green shutters across the street come down. ${h ? `The best of their people, ${h.name}, walks over with a stool. ` : ''}${[paid, 'the firm\'s name +8', inf].filter(Boolean).map(cap).join('. ')}.`;
}

// ————— what he can do about it in a month —————
const open = (s: GameState): Firm[] => firmsOf(s).filter((f) => mayLead(s, f.k));
const which = (l: (s: GameState) => { f: Firm; d: string; no?: string }[]) => ({ kind: 'route' as const, label: 'Which of them?', options: (s: GameState) => l(s).map(({ f, d, no }) => ({ value: f.k, label: FIRMS[f.k].name, detail: d, ...(no ? { disabled: no } : {}) })) });
ACTIONS.push(
  { id: 'firm_found', name: 'Open a Business', category: 'trade', desc: 'A law house, a doctors\' house, a builders\' yard, a trading house, a bank, a school, a book house, a brickworks, a wool house. Put your family and your friends in it, take on work, and let one help another.',
    visible: (s) => age(s, player(s)) >= FIRM_AGE && !s.player.soldier && firmsOf(s).length < FIRM_KEYS.length, blocked: (s) => (!present(s) ? 'You would have to be in Rome.' : FIRM_KEYS.some((k) => !foundBar(s, k)) ? null : `The cheapest costs ${fmtMoney(Math.min(...FIRM_KEYS.filter((k) => !firmOf(s, k)).map((k) => FIRMS[k].cost)))} denarii.`),
    arg: { kind: 'route', label: 'What will it be?', options: (s) => FIRM_KEYS.filter((k) => !firmOf(s, k)).map((k) => ({ value: k, label: FIRMS[k].name, detail: `${FIRMS[k].line} ${fmtMoney(FIRMS[k].cost)} denarii. You would be ${skillWord(giftIn(s, player(s), k))} at it (${Math.round(giftIn(s, player(s), k))} of 20).${linkWith(s, k)}`, ...(foundBar(s, k) ? { disabled: foundBar(s, k)! } : {}) })) },
    run: (s, k) => foundFirm(s, k as FirmKey) },
  { id: 'firm_day', name: 'A Day in Your Business', category: 'trade', desc: 'You take off your toga and do it yourself. The customers like to see whose name it is, and so do the people who work there.',
    visible: (s) => open(s).length > 0, blocked: (s) => (!present(s) ? 'You are not in Rome.' : open(s).some((f) => f.day !== now(s)) ? null : 'You have been there this month.'),
    arg: which((s) => open(s).map((f) => ({ f, d: `The firm's name +${f.fame < 60 ? 2 : 1}, about ${dayPay(s, f)} denarii, and everybody there learns something.`, no: f.day === now(s) ? 'You were there this month.' : undefined }))),
    run: (s, k) => { const f = firmOf(s, k); if (!f) return ''; const g = dayPay(s, f), up = f.fame < 60 ? 2 : 1; f.day = now(s); f.fame = clamp(f.fame + up, 0, 100); for (const h of f.hands) h.xp += 1; return `${DAYS[f.k]} ${cap(fx.money(s, g))}. The firm's name +${up}. Everybody there is a little better at it.`; } },
  { id: 'firm_seek', name: 'Look for Work', category: 'trade', desc: 'You ask about in the Forum, at the baths and at dinner. By evening there is other work to choose from.',
    visible: (s) => firmsOf(s).length > 0, blocked: (s) => (!present(s) ? 'You are not in Rome.' : firmsOf(s).some((f) => !f.work) ? null : 'They all have as much as they can do.'),
    arg: which((s) => firmsOf(s).map((f) => ({ f, d: `${f.size >= 2 ? 'Three' : 'Two'} other pieces of work to choose from.`, no: f.work ? 'It has work in hand.' : undefined }))),
    run: (s, k) => { const f = firmOf(s, k); if (!f) return ''; refresh(s, f); return `There is this to be had: ${f.offers.map((o) => jobName(JOB[o.j], o.who).replace(/^(A|The|Two|Forty|Four|Twelve|Nine|Roof|Tiles|Books|Doctors|Masters|Warehouses|Togas|Curtains|Tunics|Cloaks|Blankets|Pipes|Money|Corn|Wine|Marble|Glass|Beasts|Hollow) /, (m) => m.toLowerCase())).join('; ')}. It is on the Business page.`; } },
  { id: 'firm_rival', name: 'Take Their Customers', category: 'trade', desc: 'There is somebody in the same street who does what you do. You talk to those who go to him.',
    visible: (s) => firmsOf(s).some((f) => f.rival.f > 5), blocked: (s) => (!present(s) ? 'You are not in Rome.' : null), odds: (s, k) => { const f = firmOf(s, k) ?? firmsOf(s)[0]; return f ? rivalOdds(s, f) : 0; },
    arg: which((s) => firmsOf(s).filter((f) => f.rival.f > 5).map((f) => ({ f, d: `Against ${f.rival.n}. ${pct(rivalOdds(s, f))}: their name −10, yours +3; otherwise yours −2.` }))),
    run: (s, k) => { const f = firmOf(s, k); if (!f) return ''; const ok = fx.roll(s, rivalOdds(s, f)); f.fame = clamp(f.fame + (ok ? 3 : -2), 0, 100); if (ok) f.rival.f = Math.max(0, f.rival.f - 10); return ok ? `You say nothing against them. You only look sorry, when they are mentioned. Their name −10, yours +3.` : `Somebody tells them what you said, and they tell everybody else. Your firm's name −2.`; } },
);
export const dayPay = (s: GameState, f: Firm): number => r10(FIRMS[f.k].rate * BY_SIZE[f.size] * does(giftIn(s, player(s), f.k)) * 0.5);
const DAYS: Record<FirmKey, string> = {
  law: 'You sit by the open door from dawn, and say "It depends" eleven times.', medica: 'You hold down a carpenter while somebody else does the cutting.', fabri: 'You spend the day on a roof, and come down with a different opinion of roofs.', merces: 'You count jars until you see them with your eyes shut.', mensa: 'You sit at the table with the scales. A queue forms, to see if you can add.',
  schola: 'You take the smallest boys, for the whole day, and go home without a voice.', libri: 'You read aloud and twenty pens follow you. You had not known that your own voice was so dull.', figlina: 'You open a kiln with your own hands, and singe your eyebrows.', lana: 'You carry wool up and down stairs. The women are polite about it.',
};
export const skillWord = (k: number): string => (k >= 16 ? 'very good' : k >= 12 ? 'good' : k >= 8 ? 'sound' : k >= 5 ? 'passable' : 'bad');
const linkWith = (s: GameState, k: FirmKey): string => { const l = LINKS.filter((x) => (x.a === k && firmOf(s, x.b)) || (x.b === k && firmOf(s, x.a))); return l.length ? ` With what you have: ${l.map((x) => x.name.toLowerCase()).join(', ')}.` : ''; };

// ————— great undertakings —————
export const greatOpen = (s: GameState): Great[] => GREATS.filter((g) => gradeNo(s) >= g.grade && !(companyOf(s)?.greats ?? []).some((d) => d.id === g.id && s.year - d.year < 20));
export const greatLacks = (s: GameState, g: Great): FirmKey[] => g.needs.filter((k) => !firmOf(s, k));
export function greatOdds(s: GameState, g: Great, q = companyOf(s)?.great?.id === g.id ? companyOf(s)!.great!.q : 0): number {
  const k = g.needs.map((n) => firmOf(s, n)).filter((f): f is Firm => !!f).map((f) => Math.max(0, ...f.hands.filter((h) => !isBoy(s, h)).map((h) => skillOf(s, f, h)), f.head === 'me' ? giftIn(s, player(s), f.k) : 0) + f.fame / 40);
  return clamp(0.5 + (k.reduce((a, b) => a + b, 0) / Math.max(1, k.length) - g.hard) * 0.045 + gradeNo(s) * 0.04 + q * 0.01, 0.05, 0.95);
}
export const greatBar = (s: GameState, g: Great): string | null => (companyOf(s)?.great ? 'One at a time.' : greatLacks(s, g).length ? `You have no ${g.needs.filter((k) => !firmOf(s, k)).map(firmWord).join(' and no ')}.` : s.player.money < g.stake ? `You need ${fmtMoney(g.stake)} denarii.` : null);
export function beginGreat(s: GameState, g: Great): string {
  if (greatBar(s, g)) return ''; const paid = fx.money(s, -g.stake); start(s).great = { id: g.id, since: now(s), end: now(s) + g.months, q: 0, beat: 0 };
  log(s, `Your company takes on ${g.name.charAt(0).toLowerCase() + g.name.slice(1)}.`, 'event'); return `It is begun, and there is no way back but through it. It will be ${g.months} months. ${cap(paid)}.`;
}

// ————— scenes —————
const ACT: Record<NonNullable<FirmPick['act']>, (n: string) => string> = { go: (n) => `${n} leaves`, rise: (n) => `${n} rises`, lead: (n) => `${n} runs it from now on`, learn: (n) => `${n} gets better at it`, glad: (n) => `${n} will remember it`, hurt: (n) => `${n} will remember it, and not kindly`, share: (n) => `${n}'s part of what is left over +5%` };
const sign = (n: number): string => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
const month = (s: GameState, f: Firm): number => Math.max(50, booksOf(s, f).income);
function pickOf(s: GameState, o: FirmPick, unit: number, name: string, great = false): Pick {
  const words = (fame = 0, rival = 0, act?: FirmPick['act']) => [fame ? (great ? `success at the end ${sign(fame * 2)}%` : `the firm's name ${sign(fame)}`) : '', rival ? `your rival's ${sign(rival)}` : '', act ? ACT[act](name) : ''].filter(Boolean).join(', ') || undefined;
  const g = (x: FirmPick['g'], mo?: number) => ({ ...x, ...(mo ? { money: r10(unit * mo) || (mo > 0 ? 10 : -10) } : {}) });
  return { say: o.say, then: o.then, g: g(o.g, o.mo), also: words(o.fame, o.rival, o.act), ...(o.k ? { p: clamp(fx.checkChance(s, o.k, o.d ?? 8) + (o.with && firmOf(s, o.with) ? 0.2 : 0), 0.1, 0.95), bad: o.bad, bg: g(o.bg, o.bmo), alsoBad: words(o.bfame, o.brival, o.bact) } : {}) };
}
function act(s: GameState, f: Firm, id: string, a: FirmPick['act']): void {
  const h = f.hands.find((x) => x.id === id); if (!h || !a) return; const p = personOf(s, h);
  if (a === 'go') drop(f, h.id); else if (a === 'lead') f.head = h.id; else if (a === 'learn') h.xp += 20; else if (a === 'share') h.share = (h.share ?? 0) + 0.05;
  if (p?.alive && (a === 'lead' || a === 'learn' || a === 'glad' || a === 'share')) addOpinion(p, 6, 'What you did for them in the firm'); if (p?.alive && (a === 'hurt' || a === 'go')) addOpinion(p, -6, 'What you said to them in the firm');
  if (!p && a === 'glad') { h.xp += 8; if (h.quirk === 'cheap') h.quirk = 'steady'; }
}
for (const x of SCENES) {
  const words = (s: GameState, c: Record<string, string | number>) => { const f = firmOf(s, String(c.f)); return { m: String(c.m ?? ''), rel: String(c.rel ?? ''), firm: f ? firmWord(f.k) : 'firm', rival: f?.rival.n ?? 'the others', head: f ? headName(s, f) : 'you' }; };
  EVENTS[x.id] = told({ id: x.id, image: x.image, title: () => x.title, valid: (s, c) => { const f = firmOf(s, String(c.f)); return !!f && (!c.h || f.hands.some((h) => h.id === c.h)); } }, {
    acts: 1, most: 3, beat: (s, c) => { const f = firmOf(s, String(c.f)); return f && { text: x.text(words(s, c)), opts: x.opts.map((o) => pickOf(s, o, month(s, f), String(c.m ?? ''))) }; },
    then: (s, c, i, _p, out, ok) => {
      const f = firmOf(s, String(c.f)), o = x.opts[i]; if (!f) return out; const fame = (ok ? o.fame : o.bfame) ?? 0, rival = (ok ? o.rival : o.brival) ?? 0, a = ok ? o.act : o.bact;
      f.fame = clamp(f.fame + fame, 0, 100); f.rival.f = clamp(f.rival.f + rival, 0, 95); act(s, f, String(c.h ?? ''), a);
      const l = [fame ? `The firm's name ${sign(fame)}` : '', rival ? `Your rival's name ${sign(rival)}` : '', a ? cap(ACT[a](String(c.m ?? ''))) : ''].filter(Boolean);
      return l.length ? `${out}${/\n\n/.test(out) ? ' ' : '\n\n'}${l.join('. ')}.` : out;
    },
  });
}
for (const g of GREATS) {
  const here = (s: GameState) => companyOf(s)?.great?.id === g.id;
  EVENTS[`soc_g_${g.id}`] = told({ id: `soc_g_${g.id}`, image: g.image, title: () => g.scene.title, valid: here }, {
    acts: 1, most: 3, beat: (s) => ({ text: g.scene.text, opts: g.scene.opts.map((o) => pickOf(s, o, g.stake * 0.1, '', true)) }),
    then: (s, _c, i, _p, out, ok) => { const w = companyOf(s)?.great, o = g.scene.opts[i]; if (!w) return out; const q = (ok ? o.fame : o.bfame) ?? 0; w.q += q * 2; return q ? `${out}${/\n\n/.test(out) ? ' ' : '\n\n'}Success at the end ${sign(q * 2)}%.` : out; },
  });
}
EVENTS.soc_done = told({ id: 'soc_done', image: '🏛', title: (_s, c) => GREAT[String(c.id)]?.name ?? 'It Is Finished', valid: (_s, c) => !!GREAT[String(c.id)] }, {
  acts: 1, most: 3, beat: (_s, c) => {
    const g = GREAT[String(c.id)]; if (!g) return undefined; const sum = Number(c.sum), ok = !!c.ok;
    return { text: ok ? `${g.won} There are ${fmtMoney(sum)} denarii on the table.` : `${g.lost} Of the ${fmtMoney(g.stake)} denarii that you put in, ${fmtMoney(sum)} are left.`, opts: ok ? [
      { say: 'Keep it. You earned it.', then: 'You count it twice, and lock it up, and go to bed early', g: { money: sum, ...g.g }, also: `every firm's name +${g.fame}` },
      { say: 'Lay tables in the street, for everyone who worked on it.', then: 'It goes on until the lamps give out. Somebody sings a song about you, and most of it is true', g: { money: r10(sum * 0.9), ...g.g, popularity: (g.g.popularity ?? 0) + 6 }, also: `every firm's name +${g.fame}` },
      { say: 'Share a fifth of it among your people.', then: 'They do not believe it at first. Then they do, and nobody does any work that day', g: { money: r10(sum * 0.8), ...g.g }, also: `every firm's name +${g.fame + 3}, and your people will remember it` }] : [
      { say: 'Pay everybody, today, to the last man.', then: 'It hurts. In the street they say that it was a pity, and that you paid', g: { money: r10(sum * 0.4) }, also: 'your firms keep their name' },
      { say: 'Pay when you can.', then: 'You say it forty times in one afternoon. It gets no better with practice', g: { money: sum }, also: 'every firm\'s name −6' }] };
  },
  then: (s, c, i, _p, out) => {
    const g = GREAT[String(c.id)], ok = !!c.ok, d = ok ? g.fame + (i === 2 ? 3 : 0) : i === 1 ? -6 : 0;
    for (const f of firmsOf(s)) { f.fame = clamp(f.fame + d, 0, 100); if (ok && g.id === 'one') f.rival.f = 3; if (ok && i === 2) for (const h of f.hands) { h.xp += 6; const p = personOf(s, h); if (p?.alive) addOpinion(p, 6, 'You shared what you made'); } }
    return d ? `${out}${/\n\n/.test(out) ? ' ' : '\n\n'}Every firm's name ${sign(d)}.` : out;
  },
});
export const SCENE_GAP = 6, SCENE_REST = 130;
function aScene(s: GameState, c: Company): void {
  if (now(s) - (c.scene ?? -99) < SCENE_GAP || s.pending.length || !present(s) || rand(s) > 0.16) return;
  const l: { id: string; ctx: Record<string, string | number> }[] = [];
  for (const f of c.firms) for (const x of SCENES) {
    if ((x.kind && x.kind !== f.k) || (x.size ?? 0) > f.size || (x.senator && !(player(s).senator && FIRMS[f.k].sordid)) || (c.seen[x.id] !== undefined && now(s) - c.seen[x.id] < SCENE_REST) || now(s) - f.since < 4) continue;
    const fam = (h: Hand) => personOf(s, h)?.familyId === s.playerFamilyId, hired = f.hands.filter((h) => !h.pid && !h.sid && !isAway(s, h)).sort((a, b) => skillOf(s, f, b) - skillOf(s, f, a));
    const men = hired.filter((y) => !y.f), h = x.of === 'hired' ? men.find((y) => y.quirk === 'cheap') ?? (now(s) % 3 ? undefined : men[men.length - 1]) : x.of === 'best' ? hired[0] : x.of === 'kin' ? f.hands.find((y) => fam(y) && !isBoy(s, y) && y.id !== f.head) : x.of === 'child' ? f.hands.find((y) => fam(y) && isBoy(s, y)) : x.of === 'friend' ? f.hands.find((y) => y.share) : x.of === 'old' ? hired.find((y) => now(s) - y.since >= 84) : undefined;
    if (x.of && x.of !== 'rival' && !h) continue; if (x.of === 'rival' && !x.senator && f.rival.f < 8) continue;
    const who = h ?? (x.kind === 'lana' ? hired.find((y) => y.f) : undefined), p = who && personOf(s, who);
    l.push({ id: x.id, ctx: { f: f.k, ...(who ? { h: who.id, m: handName(s, who) } : {}), ...(p ? { rel: relationLabel(s, p) } : {}) } });
  }
  if (!l.length) return; const e = pick(s, l); c.seen[e.id] = now(s); c.scene = now(s); s.pending.push({ eventId: e.id, ctx: e.ctx });
}

// ————— the month —————
/** Those who cannot be there any more; a firm of a man who is a senator now; his own place when he is the head of the house. */
function sweep(s: GameState, c: Company): void {
  for (const f of c.firms) {
    for (const h of [...f.hands]) {
      const p = personOf(s, h), gone = h.pid ? !p?.alive || h.pid === s.playerId || p.exiled || viaBusy(p) || (p.senator && FIRMS[f.k].sordid) || p.opinion < -30 : h.sid ? !s.player.household?.some((x) => x.id === h.sid) : now(s) - h.since > 420;
      if (!gone) { if (h.away !== undefined && h.away <= now(s)) { delete h.away; log(s, `${handName(s, h)} is back in the ${firmWord(f.k)}, and knows a good deal more than before.`, 'info'); } continue; }
      const was = f.head === h.id; drop(f, h.id);
      if (h.pid === s.playerId) { if (was) f.head = 'me'; } else log(s, `${p ? handName(s, h) : h.name} no longer works in your ${firmWord(f.k)}.`, 'info');
    }
    if (f.head === 'me' && !mayLead(s, f.k)) { const b = teamFor(s, f)[0]; f.head = b?.id ?? ''; log(s, `A senator does not keep a shop: your ${firmWord(f.k)} is ${b ? `in the name of ${handName(s, b)} now` : 'without anybody to run it'}.`, 'info'); }
  }
}
export function companyMonthly(s: GameState): void {
  const c = companyOf(s); if (!c?.firms.length) return; sweep(s, c);
  for (const f of c.firms) {
    const people = working(s, f).map((h) => skillOf(s, f, h)), me = f.head === 'me' && present(s) ? [giftIn(s, player(s), f.k)] : [], all = [...people, ...me], mean = all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0;
    const to = clamp(mean * 4.4 + f.size * 3 + (f.hands.some((h) => h.quirk === 'known') ? 6 : 0), 3, 95); f.fame = clamp(f.fame + (to - f.fame) * 0.035, 0, 100);
    const pace = stepsOf(s, 'schola') ? (f.k === 'law' || f.k === 'medica' ? 1.5 : 1.25) : 1;
    for (const h of working(s, f)) {
      const was = Math.floor(h.xp / 30); h.xp += pace * (h.quirk === 'quick' ? 1.5 : 1); const p = personOf(s, h), k = FIRMS[f.k].main;
      if (p && Math.floor(h.xp / 30) > was && p.stats[k] < 14 && age(s, p) < 45) p.stats[k]++;
    }
    if (f.work && now(s) >= f.work.end) finish(s, f);
    if (!f.work && now(s) - f.asked >= 4) refresh(s, f);
    if (s.month === 0) f.rival.f = clamp(f.rival.f + Math.round((rand(s) * 2 - 0.85) * 9), 3, 90);
  }
  if (s.month === 0) {
    const g = GRADES[gradeNo(s)], got = g ? [g.influence ? fx.influence(s, g.influence) : '', g.clients ? fx.clients(s, g.clients) : ''].filter(Boolean) : [];
    if (got.length) log(s, `${g.name}: ${got.join(', ')}.`, 'good');
  }
  const w = c.great, g = w && GREAT[w.id];
  if (w && g && !s.pending.length) {
    if (w.beat === 0 && now(s) - w.since >= g.months / 2) { w.beat = 1; s.pending.push({ eventId: `soc_g_${g.id}`, ctx: {} }); return; }
    if (now(s) >= w.end && w.beat > 0) { const ok = rand(s) < greatOdds(s, g); delete c.great; c.greats.push({ id: g.id, year: s.year, ok: ok ? 1 : 0 }); s.pending.push({ eventId: 'soc_done', ctx: { id: g.id, ok: ok ? 1 : 0, sum: r10(g.stake * (ok ? g.pays : 0.3)) } }); return; }
  }
  aScene(s, c);
}

// who of his people is in a trade (societasState.ts linksOf): worked out once a month for each game
const known = new WeakMap<GameState, { at: string; l: { p: Person; k: FirmKey }[] }>();
ALLIES.of = (s) => {
  const at = `${now(s)}${s.playerId}`, had = known.get(s); if (had?.at === at) return had.l;
  const l: { p: Person; k: FirmKey }[] = [], seen = new Set<string>(), add = (p: Person) => { const k = !seen.has(p.id) && p.opinion >= 10 && age(s, p) >= 20 ? tradeOf(s, p) : undefined; seen.add(p.id); if (k) l.push({ p, k }); };
  for (const p of kinsfolk(s, { minAge: 20, outside: true })) add(p);
  for (const p of Object.values(s.people)) if (p.alive && p.id !== s.playerId && p.familyId !== s.playerFamilyId && friendly(s, p.id)) add(p);
  known.set(s, { at, l }); return l;
};
export const allies = (s: GameState): { p: Person; k: FirmKey }[] => ALLIES.of!(s);
export const courseNames = (k: FirmKey): string => FIRMS[k].courses.map((c) => COURSES[c]?.name).filter(Boolean).join(', ');
