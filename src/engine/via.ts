// The roads of the children (R872). A child of the house may be set on a road (data/viae.ts), be given a teacher of its own,
// follow a great man for a year and a half, and then work for the house; and all of it goes with the one who inherits. It is
// done on the child's page (ui/via.tsx). Three scenes belong to it, and each is told once in the life of a house: what the
// child wants, a day with the man he follows, and the day when his work went wrong. A house that never opens the page sees
// the first of them, and otherwise plays as it did before.
import { CHURCH, FAULTS, JOBS, MID, TEACH, TROUBLE, TUTOR_NAMES, VIAE, WISH, WISH_SAID, type FaultKey, type JobKey, type ViaKey, type ViaPick, type ViaScene, type ViaTold } from '../data/viae';
import { COURSES } from '../data/schools';
import { TRAITS } from '../data/traits';
import { addBond } from './bonds';
import { isWard } from './childState';
import * as fx from './effects';
import { EVENTS } from './events';
import { relationLabel } from './family';
import { nameOf } from './intima';
import { lot } from './origoState';
import { inRomeNow } from './presence';
import { pietas } from './religion';
import { chance, clamp, rand } from './rng';
import { told } from './scenae';
import { upkeepPerMonth } from './actions';
import { expectedIncome } from './turn';
import { PROPERTY_TYPES } from '../data/world';
import type { GameState, Person, StatKey, Via } from './types';
import { addOpinion, age, log, player, playerFamilyMembers, rankOf, shortName, stat, STAT_NAMES } from './util';
import { churchOf, gain, giftOf, his, nameOn, road, roadName, roadOf, via, viaPace, wishOf, wrote } from './viaState';

const now = (s: GameState): number => s.stats.monthsPlayed;
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const he = (p: Person): string => (p.gender === 'f' ? 'she' : 'he');
/** From when the page has anything to say of him, and until when a road can be chosen. */
export const VIA_FROM = 6, ROAD_FROM = 10, ROAD_TO = 40, FOLLOW_TO = 26, TUTOR_TO = 17;
const YOURS = new Set(['son', 'daughter', 'grandson', 'granddaughter']);
const KIN = new Set(['brother', 'sister', 'nephew', 'niece']);
const livesHere = (s: GameState, id?: string): boolean => !!id && !!s.people[id]?.alive && s.people[id].familyId === s.playerFamilyId;
/** Those whose lives are yours to arrange: your children and theirs, and once your father is dead your brothers' too. */
export function yoursToRaise(s: GameState, p: Person): boolean {
  if (!p.alive || p.id === s.playerId || p.familyId !== s.playerFamilyId || p.exiled || p.vestal !== undefined || isWard(s) || age(s, p) < VIA_FROM || s.flags[`emancipated_${p.id}`]) return false;
  const r = relationLabel(s, p);
  return YOURS.has(r) || (KIN.has(r) && !livesHere(s, p.fatherId) && !livesHere(s, player(s).fatherId));
}
export const theYoung = (s: GameState): Person[] => playerFamilyMembers(s).filter((p) => yoursToRaise(s, p)).sort((a, b) => a.birthYear - b.birthYear || a.birthMonth - b.birthMonth);
const learn = (p: Person, k: StatKey, n: number): string => { const b = p.stats[k]; p.stats[k] = Math.max(b, Math.min(25, b + n)); return p.stats[k] > b ? `${STAT_NAMES[k].toLowerCase()} +${p.stats[k] - b}` : ''; };

// ——— the road ———
export function roadBar(s: GameState, p: Person): string | null {
  const a = age(s, p);
  if (a < ROAD_FROM) return `${cap(he(p))} is too young to be set on a road. At ${ROAD_FROM}.`;
  if (a > ROAD_TO) return `${cap(he(p))} is what ${he(p)} is by now.`;
  return null;
}
/** What the choice will do to what he thinks of you: said before it is made. */
export const roadHint = (s: GameState, p: Person, k: ViaKey): string => {
  const v = p.via, a = age(s, p), bits: string[] = [];
  if (a >= 13 && !v?.judged) bits.push(k === wishOf(s, p) ? 'what he wants: his opinion of you +10' : 'not what he wants: his opinion of you −10, and he learns more slowly');
  if (v?.k && v.k !== k && v.n >= 2) bits.push(`half of the name he has made is lost (−${Math.round(v.n / 2)})`);
  return (p.gender === 'f' ? bits.map((b) => b.replace(/\bhe\b/g, 'she').replace(/\bhis\b/g, 'her')) : bits).join('; ');
};
export function chooseRoad(s: GameState, p: Person, k: ViaKey): string {
  const bar = roadBar(s, p); if (bar) return bar;
  const v = via(p); if (v.k === k) return '';
  const out = [`${nameOf(p)} is set on the road of ${roadName(s, p, k)}`];
  if (v.k) { const d = v.n; v.n = Math.floor(v.n / 2); if (d - v.n >= 1) out.push(`${his(p)} name −${Math.round(d - v.n)}`); }
  v.k = k;
  if (age(s, p) >= 13 && !v.judged) { v.judged = 1; v.asked = 1; const yes = k === wishOf(s, p); addOpinion(p, yes ? 10 : -10, yes ? `You let ${p.gender === 'f' ? 'her' : 'him'} choose` : 'You chose for them'.replace('them', p.gender === 'f' ? 'her' : 'him')); out.push(`${his(p)} opinion of you ${yes ? '+10' : '−10'}`); }
  wrote(s, p, `Set on the road of ${roadName(s, p, k)}`);
  const t = `${out.join('; ')}.`; log(s, t, 'family'); return t;
}

// ——— a teacher of his own ———
export type TutorOffer = NonNullable<Via['tutor']>;
/** Three men who would come, the same three for two years. */
export function tutorsFor(s: GameState, p: Person): TutorOffer[] {
  const turn = Math.floor(now(s) / 24), r = roadOf(p), keys = Object.keys(TEACH) as StatKey[], faults = Object.keys(FAULTS) as FaultKey[];
  const L = (w: string) => lot(s.seed, `${p.id}|${turn}|${w}`);
  const first = r?.main ?? giftOf(s, p), a = L('k') % 4, rest = keys.filter((k) => k !== first), at = L('n');
  return [first, rest[a], rest[(a + 1 + (L('m') % 3)) % 4]].map((k, i) => {
    const sk = 1 + ((L('s') + i) % 3), fault = faults[(L('f') + i) % faults.length];
    return { n: TUTOR_NAMES[(at + i * 5) % TUTOR_NAMES.length], k, sk, fault, fee: 15 + sk * 25, at: now(s) };
  });
}
export const tutorBar = (s: GameState, p: Person, t?: TutorOffer): string | null => (age(s, p) > TUTOR_TO ? `${cap(he(p))} is too old for a teacher at home.` : t && s.player.money < t.fee * 6 ? `You need ${t.fee * 6} denarii: half a year of his wages.` : null);
export function hireTutor(s: GameState, p: Person, t: TutorOffer): string {
  const bar = tutorBar(s, p, t); if (bar) return bar;
  via(p).tutor = { ...t, at: now(s) };
  wrote(s, p, `Taught by ${t.n}`);
  const x = `${t.n} comes to teach ${nameOf(p)}: ${t.fee} denarii a month.`; log(s, x, 'family'); return x;
}
export function dismissTutor(p: Person): string { const t = p.via?.tutor; if (!t) return ''; delete p.via!.tutor; return `${t.n} packs his books.`; }
// ——— the one he follows ———
export interface Master { id?: string; who: string; sk: number; trait?: string; foe?: Person; odds: number; cost: number; why: string | null; note: string }
const PASSED = ['diligent', 'lazy', 'honest', 'deceitful', 'brave', 'craven', 'greedy', 'generous', 'wrathful', 'calm', 'pious', 'cynical'];
export const TAKES = 0.35;
const months = (k: ViaKey): number => (k === 'castra' ? 24 : 18);
export function followBar(s: GameState, p: Person): string | null {
  const a = age(s, p), r = roadOf(p), from = r?.k === 'castra' ? 16 : 15;
  if (!r) return 'Choose a road first.';
  if (p.via?.with) return 'There is somebody already.';
  if (p.via?.job) return `${cap(he(p))} has work to do.`;
  if (a < from) return `From the age of ${from}.`;
  if (a > FOLLOW_TO) return `${cap(he(p))} is too old to carry another man's books.`;
  if (p.spouseId && p.gender === 'f') return 'She has a house of her own to think of.';
  if (p.studying && COURSES[p.studying.course]?.abroad) return `${cap(he(p))} is in ${COURSES[p.studying.course].abroad}.`;
  if (s.sflags.athensSon === p.id) return `${cap(he(p))} is in Athens.`;
  return null;
}
/** The best head of the other side: he does not like to see your boy carry that man's books. */
const against = (s: GameState, m: Person): Person | undefined => (m.gender === 'f' || m.faction === 'moderates' ? undefined : Object.values(s.people).filter((x) => x.alive && !x.exiled && x.senator && x.gender === 'm' && x.familyId !== m.familyId && x.familyId !== s.playerFamilyId && x.id !== s.princepsId && x.faction !== m.faction && x.faction !== 'moderates').sort((a, b) => b.dignitas - a.dignitas)[0]);
const passes = (m: Person, p: Person): string | undefined => m.traits.find((t) => PASSED.includes(t) && !p.traits.includes(t) && !p.traits.includes(TRAITS[t]?.opposite ?? ''));
const takeOdds = (s: GameState, p: Person, m: Person): number => clamp(0.35 + m.opinion / 110 + rankOf(s, player(s)) * 0.07 + nameOn(p) / 300 - Math.max(0, m.dignitas - player(s).dignitas) / 2500, 0.05, 0.95);
/** Whom he could follow: the best at it, the man who likes you best, the greatest; and somebody who takes anyone, for a fee. */
export function mastersFor(s: GameState, p: Person, k: ViaKey | undefined = p.via?.k as ViaKey): Master[] {
  if (!k) return [];
  const r = road(s, p, k), f = r.f, church = r.name === CHURCH.sacra.name;
  const pool = church ? [] : Object.values(s.people).filter((m) => m.alive && !m.exiled && m.gender === (f ? 'f' : 'm') && m.familyId !== s.playerFamilyId && m.id !== s.princepsId && m.opinion > -20 && age(s, m) >= 30 && age(s, m) <= 70 && s.families[m.familyId] && (f ? s.families[m.familyId].prestige >= 10 : m.senator && (k !== 'castra' || m.offices.some((o) => o.office === 'praetor' || o.office === 'consul'))) && inRomeNow(s, m));
  const top = (by: (m: Person) => number): Person | undefined => pool.filter((m) => !out.includes(m)).sort((a, b) => by(b) - by(a))[0], out: Person[] = [];
  for (const by of [(m: Person) => stat(m, r.main) * 100 + stat(m, r.second), (m: Person) => m.opinion, (m: Person) => m.dignitas]) { const m = top(by); if (m) out.push(m); }
  const list: Master[] = out.map((m) => {
    const until = p.via?.no?.[m.id] ?? 0;
    return { id: m.id, who: shortName(m), sk: stat(m, r.main), trait: passes(m, p), foe: against(s, m), odds: takeOdds(s, p, m), cost: 0, note: '', why: until > now(s) ? `Said no. Ask again in ${until - now(s)} months.` : s.player.actionsLeft < 1 ? 'You have no action left this month.' : null };
  });
  const fee = church ? 0 : 400;
  list.push({ who: cap(r.master), sk: church ? 11 : 8, odds: 1, cost: fee, note: church ? 'asks for nothing' : 'takes anybody', why: s.player.money < fee ? `You need ${fee} denarii.` : null });
  return list;
}
/** What he will have learnt of the man: the better the man, the more. */
export const lessons = (sk: number): number => (sk >= 15 ? 3 : sk >= 9 ? 2 : 1);
export function follow(s: GameState, p: Person, id: string | undefined, sure = false): string {
  const k = p.via?.k as ViaKey, bar = sure ? null : followBar(s, p); if (bar || !k) return bar ?? '';
  const m = mastersFor(s, p).find((x) => x.id === id) ?? (sure && id && s.people[id] ? { id, who: shortName(s.people[id]), sk: stat(s.people[id], VIAE[k].main), trait: passes(s.people[id], p), foe: against(s, s.people[id]), odds: 1, cost: 0, note: '', why: null } : undefined);
  if (!m || (m.why && !sure)) return m?.why ?? '';
  const v = via(p);
  if (m.id && !sure) {
    s.player.actionsLeft--;
    if (!chance(s, m.odds)) { (v.no ??= {})[m.id] = now(s) + 12; const t = `${m.who} is sorry. He has too many young men already.`.replace('He has', s.people[m.id].gender === 'f' ? 'She has' : 'He has').replace('young men', p.gender === 'f' ? 'girls' : 'young men'); log(s, t, 'family'); return t; }
  }
  const out: string[] = [];
  if (m.cost) out.push(fx.money(s, -m.cost));
  v.with = { ...(m.id ? { id: m.id } : {}), k, sk: m.sk, ...(m.trait ? { trait: m.trait } : {}), ...(m.foe ? { foe: m.foe.id } : {}), at: now(s), until: now(s) + months(k) };
  if (m.id) {
    const x = s.people[m.id];
    addOpinion(x, 5, `You placed ${nameOf(p)} with ${x.gender === 'f' ? 'her' : 'him'}`);
    addBond(s, 'gratia', m.id, `${x.gender === 'f' ? 'she' : 'he'} took your ${relationLabel(s, p)} ${nameOf(p)} into ${x.gender === 'f' ? 'her house' : 'his following'}`);
    out.push(`you owe ${m.who} (gratia)`);
    if (m.foe) { addOpinion(m.foe, -5, `${nameOf(p)} follows ${m.who}`); v.foe = m.foe.id; out.push(`${shortName(m.foe)}'s opinion of you −5`); }
  }
  wrote(s, p, k === 'castra' ? `Went to the army with ${m.id ? m.who : m.who.toLowerCase()}` : `Followed ${m.id ? m.who : m.who.toLowerCase()}`);
  const t = `${nameOf(p)} ${k === 'castra' ? 'rides away with' : 'goes to'} ${m.id ? m.who : m.who.toLowerCase()} for ${months(k)} months${out.length ? `: ${out.join('; ')}` : ''}.`;
  log(s, t, 'family'); return t;
}
/** The term is over: what he has of it. */
function comesHome(s: GameState, p: Person): string {
  const v = p.via!, w = v.with!, r = VIAE[w.k as ViaKey], n = lessons(w.sk), m = w.id ? s.people[w.id] : undefined;
  delete v.with;
  const got = [learn(p, r.main, n), learn(p, r.second, 1)];
  if (w.trait && TRAITS[w.trait] && !p.traits.includes(w.trait) && chance(s, TAKES)) { p.traits.push(w.trait); got.push(`and ${he(p)} has picked up something: ${TRAITS[w.trait].name}`); }
  if (w.k === 'castra' && chance(s, 0.1)) { p.health = Math.max(20, p.health - 12); got.push(`${he(p)} was hurt (${his(p)} health −12)`); }
  if (m?.alive) { (v.ties ??= []).push(m.id); addOpinion(m, 8, `${nameOf(p)} was a good pupil`); }
  p.dignitas += 3;
  const t = `${nameOf(p)} comes home from ${m ? shortName(m) : `${his(p)} ${p.gender === 'f' ? 'teacher' : 'master'}`}: ${got.filter(Boolean).join(', ')}.`;
  log(s, t, 'family'); return t;
}

// ——— work for the house ———
const land = (s: GameState): number => s.player.properties.filter((x) => PROPERTY_TYPES[x.type].rural).reduce((a, x) => a + expectedIncome(s, x), 0);
/** What half a year of it brings, in money, if it goes well. */
export const jobMoney = (s: GameState, k: JobKey): number => (k === 'praedium' ? Math.round(land(s) * 0.6) : k === 'familia' ? Math.round(upkeepPerMonth(s) * 0.5) : k === 'negotium' ? 900 : 0);
export const jobOdds = (p: Person, k: JobKey): number => { const j = JOBS[k]; return clamp(j.base + stat(p, j.stat) * 0.015 + (j.roads.includes(p.via?.k as ViaKey) ? 0.06 : 0) + nameOn(p) / 1000, 0.2, 0.85); };
export const jobName = (s: GameState, p: Person, k: JobKey): string => (churchOf(s, p) && k === 'altar' ? 'Read and serve in the church' : churchOf(s, p) && k === 'cura' ? 'Look after the sick and the poor' : JOBS[k].name);
export const jobDoing = (s: GameState, p: Person, k: JobKey): string => (churchOf(s, p) && k === 'altar' ? 'reads and serves in the church' : churchOf(s, p) && k === 'cura' ? 'looks after the sick and the poor' : JOBS[k].doing);
export function jobBar(s: GameState, p: Person, k?: JobKey): string | null {
  const a = age(s, p);
  if (p.via?.with) return `${cap(he(p))} is still learning.`;
  if (p.currentOffice) return `${cap(he(p))} holds an office this year.`;
  if (p.studying && COURSES[p.studying.course]?.abroad) return `${cap(he(p))} is in ${COURSES[p.studying.course].abroad}.`;
  if (s.sflags.athensSon === p.id) return `${cap(he(p))} is in Athens.`;
  if (!k) return a < 16 ? 'From the age of 16.' : null;
  const j = JOBS[k];
  if (a < j.from) return `From the age of ${j.from}.`;
  if (a > j.to) return `${cap(he(p))} is too old for it.`;
  if (k === 'praedium' && !land(s)) return 'You have no land.';
  if (k === 'praedium' || k === 'familia') { const other = playerFamilyMembers(s).find((x) => x.id !== p.id && x.via?.job?.k === k); if (other) return `${nameOf(other)} does it already.`; }
  if (j.capital && s.player.money < j.capital) return `You need ${j.capital.toLocaleString('en-US')} denarii.`;
  return null;
}
export const jobsFor = (p: Person): JobKey[] => (Object.keys(JOBS) as JobKey[]).filter((k) => JOBS[k].f === (p.gender === 'f')).sort((a, b) => Number(JOBS[b].roads.includes(p.via?.k as ViaKey)) - Number(JOBS[a].roads.includes(p.via?.k as ViaKey)));
export function setToWork(s: GameState, p: Person, k: JobKey): string {
  const bar = jobBar(s, p, k); if (bar) return bar;
  const v = via(p), j = JOBS[k], cost = j.capital ? fx.money(s, -j.capital) : '';
  if (v.job) endJob(s, p);
  v.job = { k, at: now(s), next: now(s) + 6 };
  wrote(s, p, cap(jobDoing(s, p, k)));
  const t = `${nameOf(p)} ${jobDoing(s, p, k)}${cost ? `: ${cost}` : ''}.`; log(s, t, 'family'); return t;
}
export function endJob(s: GameState, p: Person): string {
  const v = p.via, j = v?.job && JOBS[v.job.k as JobKey]; if (!v || !j) return '';
  const back = j.capital ? fx.money(s, Math.round(j.capital * 0.7)) : '';
  delete v.job; delete v.bad;
  return `${nameOf(p)} gives it up${back ? `: ${back}, for what is left of the business` : ''}.`;
}
/** Half a year of it. */
function reckon(s: GameState, p: Person, books: { income: number; upkeep: number }): string {
  const v = p.via!, k = v.job!.k as JobKey, j = JOBS[k], ok = rand(s) < jobOdds(p, k), sum = jobMoney(s, k), out: string[] = [];
  const cash = (n: number): void => { if (n > 0) books.income += n; else books.upkeep -= n; out.push(`${n < 0 ? '−' : '+'}${Math.abs(n).toLocaleString('en-US')} denarii`); };
  v.job!.next = now(s) + 6;
  if (ok) {
    if (k === 'causae') out.push(fx.popularity(s, 2), fx.clients(s, 1));
    else if (k === 'contubernium') { p.dignitas += 6; out.push(fx.dignitas(s, 1), `${nameOf(p)}'s dignitas +6`); }
    else if (k === 'responsa' || k === 'circulus') out.push(fx.influence(s, 4));
    else if (k === 'altar') out.push(pietas(s, 2), fx.dignitas(s, 1));
    else if (k === 'schola') out.push(fx.dignitas(s, 1), fx.influence(s, 2));
    else if (k === 'cura') out.push(pietas(s, 2), fx.popularity(s, 1));
    else cash(sum);
    if (p.stats[j.stat] < 18 && chance(s, 0.3)) out.push(learn(p, j.stat, 1));
    if (j.roads.includes(v.k as ViaKey)) out.push(gain(s, p, 4 * viaPace(s, p)));
  } else {
    if (k === 'causae') out.push(fx.dignitas(s, -2));
    else if (k === 'contubernium') { p.health = Math.max(20, p.health - 12); out.push(`${his(p)} health −12`); }
    else if (k === 'responsa') out.push(fx.influence(s, -2));
    else if (k === 'circulus') out.push(fx.dignitas(s, -1));
    else cash(k === 'altar' || k === 'cura' ? -250 : k === 'schola' ? -300 : k === 'negotium' ? -700 : -Math.round(sum / 2));
    if (j.roads.includes(v.k as ViaKey)) out.push(gain(s, p, -2));
    if (!v.bad && !seen(s).includes(`w_${k}`)) v.bad = k;
  }
  return `${nameOf(p)} ${jobDoing(s, p, k)}. Half a year of it went ${ok ? 'well' : 'badly'}: ${out.filter(Boolean).join(', ')}.`;
}

// ——— month by month ———
export const seen = (s: GameState): string[] => (s.sflags.viaSeen ?? '').split(' ').filter(Boolean);
const tell = (s: GameState, k: string): void => { s.sflags.viaSeen = [...seen(s), k].join(' '); };
/** Fees, lessons and work of all who are on a road. Money goes into the month's books. No dice for a house that has nobody on one. */
export function viaMonthly(s: GameState, lines: string[]): { income: number; upkeep: number } {
  const books = { income: 0, upkeep: 0 };
  if (isWard(s)) return books;
  for (const p of playerFamilyMembers(s)) {
    const v = p.via;
    if (!v || p.id === s.playerId) continue;
    if (p.exiled) { delete v.tutor; delete v.with; delete v.job; delete v.bad; continue; }
    const t = v.tutor;
    if (t) {
      const months0 = now(s) - t.at, gone = age(s, p) > TUTOR_TO ? `${t.n} has nothing left to teach ${nameOf(p)}, and says goodbye.` : t.fault === 'restless' && months0 >= 36 ? `${t.n} has found a richer house, and leaves ${nameOf(p)}'s lessons in the middle of a line.` : s.player.money - books.upkeep < t.fee ? `There is no money for ${t.n}, and he goes.` : '';
      if (gone) { delete v.tutor; lines.push(gone); }
      else {
        books.upkeep += t.fee;
        const r = roadOf(p);
        if (r && (r.main === t.k || r.second === t.k)) gain(s, p, 0.12 * t.sk * viaPace(s, p));
        if (months0 > 0 && months0 % 12 === 0 && (t.fault === 'harsh' || t.fault === 'soft')) addOpinion(p, t.fault === 'harsh' ? -3 : 2, t.fault === 'harsh' ? `The teacher you chose had a cane` : 'The teacher you chose was kind');
      }
    }
    const w = v.with;
    if (w) {
      if (w.id && (!s.people[w.id]?.alive || s.people[w.id].exiled)) { delete v.with; const x = `${shortName(s.people[w.id] ?? p)} is ${s.people[w.id]?.alive ? 'in exile' : 'dead'}, and ${nameOf(p)} comes home before the time.`; log(s, x, 'family'); lines.push(x); }
      else { gain(s, p, (0.35 + w.sk * 0.03) * viaPace(s, p)); if (now(s) >= w.until) lines.push(comesHome(s, p)); }
    }
    if (v.job) {
      if (jobBarNow(s, p)) { lines.push(endJob(s, p)); }
      else if (now(s) >= v.job.next) lines.push(reckon(s, p, books));
    }
  }
  return books;
}
const jobBarNow = (s: GameState, p: Person): boolean => !!p.currentOffice || age(s, p) > JOBS[p.via!.job!.k as JobKey].to || (p.via!.job!.k === 'praedium' && !land(s));
// ——— the scenes ———
function told0(s: GameState, p: Person): ViaTold {
  const f = p.gender === 'f', tie = relationLabel(s, p), w = p.via?.with, k = (p.via?.k as ViaKey) ?? wishOf(s, p), me = player(s).gender === 'f';
  return { n: nameOf(p), f, he: f ? 'she' : 'he', him: f ? 'her' : 'him', his: f ? 'her' : 'his', tie, fa: tie === 'son' || tie === 'daughter' ? (me ? 'mother' : 'father') : /^grand/.test(tie) ? (me ? 'grandmother' : 'grandfather') : tie === 'nephew' || tie === 'niece' ? (me ? 'aunt' : 'uncle') : player(s).praenomen,
    m: w?.id && s.people[w.id] ? shortName(s.people[w.id]) : f ? 'her teacher' : 'his master', road: road(s, p, k).name, church: churchOf(s, p) };
}
const EVERY = 7;
const other = (s: GameState, p: Person): ViaKey => { const w = wishOf(s, p); return p.gender === 'f' ? (w === 'domina' ? 'docta' : 'domina') : w === 'forum' ? 'castra' : 'forum'; };
/** Whom it is time to hear of. */
export function viaScene(s: GameState): { eventId: string; ctx: Record<string, string | number> } | undefined {
  if (s.gameOver || isWard(s) || s.player.soldier || player(s).exiled || !s.player.inRome || now(s) - (s.flags.viaAt ?? -99) < EVERY) return undefined;
  const all = theYoung(s), said = seen(s);
  const out = (p: Person, eventId: string, k: string) => { s.flags.viaAt = now(s); return { eventId, ctx: { pid: p.id, k } }; };
  for (const p of all) if (p.via?.bad && p.via.job && !said.includes(`w_${p.via.bad}`)) { const k = p.via.bad; delete p.via.bad; tell(s, `w_${k}`); return out(p, 'via_labor', k); }
  for (const p of all) {
    const w = p.via?.with; if (!w || w.seen || now(s) - w.at < 5) continue;
    w.seen = 1;
    const m = MID.find((x) => x.road === w.k && (x.church === undefined || x.church === churchOf(s, p)) && !said.includes(x.key));
    if (m) { tell(s, m.key); return out(p, 'via_magister', m.key); }
  }
  for (const p of all) {
    const a = age(s, p), w = wishOf(s, p);
    if (a < 13 || a > 15 || p.via?.asked || p.via?.k || !['son', 'daughter'].includes(relationLabel(s, p)) || said.includes(`v_${w}`)) continue;
    tell(s, `v_${w}`); via(p).asked = 1;
    return out(p, 'via_votum', w);
  }
  return undefined;
}
type Ctx = Record<string, string | number>;
const whom = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid ?? '')];
const still = (s: GameState, c: Ctx): boolean => { const p = whom(s, c); return !!p?.alive && p.familyId === s.playerFamilyId; };
const nameWords = (p: Person, n: number): string => `${his(p)} name ${n > 0 ? '+' : '−'}${Math.abs(n)}`;
/** What it does to his name stands in the hint with the rest. */
const withName = (p: Person, x: ViaPick): ViaPick => ({ ...x, also: [x.also, x.nm ? nameWords(p, x.nm) : ''].filter(Boolean).join(', ') || undefined, alsoBad: x.badNm ? nameWords(p, x.badNm) : x.alsoBad });
function scene(ev: string, image: string, title: string, find: (s: GameState, c: Ctx, p: Person) => ViaScene | undefined): void {
  const at = (s: GameState, c: Ctx): ViaScene | undefined => { const p = whom(s, c); return p ? find(s, c, p) : undefined; };
  EVENTS[ev] = told({ id: ev, image, title: (s, c) => at(s, c)?.title ?? title, valid: still }, {
    beat: (s, c) => { const x = at(s, c), p = whom(s, c); return x && p ? { text: x.text, opts: x.opts.map((o) => withName(p, o)) } : undefined; },
    who: whom, acts: 1,
    then: (s, c, i, _x, out, ok) => {
      const p = whom(s, c), o = p && at(s, c)?.opts[i]; if (!p || !o) return;
      const n = ok ? o.nm ?? 0 : o.badNm ?? 0, got = n && roadOf(p) ? gain(s, p, n) : '', done = o.end ? endJob(s, p) : '';
      return [out, got && `${cap(got)}.`, done].filter(Boolean).join(' ');
    },
  });
}
scene('via_magister', '🧑‍🎓', 'A Day With His Master', (s, c, p) => MID.find((x) => x.key === c.k)?.make(told0(s, p)));
scene('via_labor', '🧾', 'It Has Gone Wrong', (s, c, p) => TROUBLE.find((x) => x.key === c.k)?.make(told0(s, p)));
Object.assign(EVENTS, {
  via_votum: told({ id: 'via_votum', image: '🧒', title: (s, c) => { const p = whom(s, c); return p ? WISH[c.k as ViaKey]?.(told0(s, p)).title ?? 'What Do You Want?' : 'What Do You Want?'; }, valid: still }, {
    beat: (s, c) => {
      const p = whom(s, c), k = c.k as ViaKey; if (!p || !WISH[k]) return undefined;
      const r = told0(s, p), alt = other(s, p), b = road(s, p, alt);
      return { text: WISH[k](r).text, opts: [
        { say: `"Then that is what you shall do."`, then: WISH_SAID.yes(r), g: {}, also: `${r.he} is set on the road of ${roadName(s, p, k)}; ${r.his} opinion of you +10` },
        { say: `"${b.name}, in this house."`, then: WISH_SAID.no(r, b.name), g: {}, also: `${r.he} is set on the road of ${roadName(s, p, alt)}, and learns more slowly; ${r.his} opinion of you −10` },
        { say: '"There is time."', then: WISH_SAID.wait(r), g: {}, also: `you can choose for ${r.him} on ${r.his} page at any time` },
      ] };
    },
    acts: 1,
    then: (s, c, i, _x, out) => { const p = whom(s, c); if (!p || i > 1) return; return `${out} ${chooseRoad(s, p, i ? other(s, p) : c.k as ViaKey)}`; },
  }),
});
