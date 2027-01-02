// The election, played (R722). Two parts of one thing: the canvass, month by month, and the day of the vote.
//
// The canvass: twelve parts of the men who choose (tribes, centuries, senators, or the men round a late emperor). In each he
// stands so far over or under the last man who would be named there. The foremost rivals show where each of them goes next;
// where he goes himself, a rival's round comes to nothing. What is won in the parts is in the score that the game already
// reckons with (comitiaState.ts petitioPart), so that the chance shown is the chance there is, played or settled.
//
// The day: the parts are called in their order. Each unit names as many men as there are places; whoever has half of the
// units is in, and when the places are full nobody else is called. The first call sways the rest, a drift runs through the
// day (DRIFT, UNIT_NOISE: set so that a man who only stands and watches wins about as often as on the old dice), and three
// times he may do something about it. The end goes to elections.ts holdElections as the ranking of that office.
// Only the window opens this (ui/comitia.tsx): bots and old saves keep the windows of electionEve.ts and the old dice.
import type { GameState, Person } from './types';
import { FIRST, PARTS, type Assembly, type DayKind, type Part } from '../data/comitia';
import { allround, meanOf, petitio, type Dies, type HisStroke, type Petitio, type Way } from './comitiaState';
import { candidateScore, collegeBarred, eligibility, histSeat, holdElections, npcCandidates, polled, projectRace, senateChooses, winChance } from './elections';
import { consulsOut, emperorNames } from './historyLock';
import { prepareFasti } from './fasti';
import { OFFICES } from '../data/offices';
import { pollYear, toPolls } from './romanYear';
import { chance, clamp, rand, shuffle } from './rng';
import { dirtW, spendHold } from './indicia';
import { addOpinion, addYears, lawEnacted, player, seatsFor, shortName, stat } from './util';
import * as fx from './effects';

export const STROKES = 3;
/** the drift of one call; the scatter of the units in a part; how far a part leans its own way; what the first vote is worth */
const DRIFT = 3.1, UNIT_NOISE = 7, LEAN = 5, RICH = 4, SWAY = 2.5;
const HIS_ROUND = 10, HIS_DAY = 7;
export const FRIENDS = 10, PURSE = 14, WORD = 4, PACT_DAY = 4, NOD = 6, OMEN_CALLS = 3, OMEN_COST = 10, NOD_COST = 5;
const pcOf = (s: GameState): Person => player(s);

// ————— who chooses —————
export const assemblyOf = (s: GameState, office: string): Assembly => (emperorNames(s, office) ? 'court' : senateChooses(s) ? 'senate' : OFFICES[office].assembly === 'centuriate' ? 'centuries' : 'tribes');
export const partsOf = (g: Petitio): Part[] => PARTS[g.asm];
const sizes = (g: Petitio): number[] => partsOf(g).map((x) => x.n);
export const unitsOf = (g: Petitio): number => sizes(g).reduce((a, b) => a + b, 0);
export const halfOf = (g: Petitio): number => Math.floor(unitsOf(g) / 2) + 1;
/** the people on the Campus, or men in a house */
export const roomOf = (g: Petitio): 'people' | 'house' => (g.asm === 'tribes' || g.asm === 'centuries' ? 'people' : 'house');

/** How a part leans to a man of itself: steady for him and the part, the rich to the optimates, and nothing over the whole. */
function leans(s: GameState, g: Petitio, id: string): number[] {
  const list = partsOf(g), f = s.people[id]?.faction, tilt = f === 'optimates' ? RICH : f === 'populares' ? -RICH : 0;
  const raw = list.map((x, i) => {
    let h = 2166136261; for (const c of `${id}/${i}/${s.player.candidacy?.year ?? 0}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13;
    return (((h >>> 0) / 4294967296) * 2 - 1) * LEAN * 1.5 + x.rich * tilt;
  });
  if (g.asm === 'centuries') raw[0] = raw[1];
  const m = meanOf(raw, sizes(g));
  return raw.map((x) => x - m);
}
/** His strength in each part, over or under his strength in the whole: what he is, and where he has gone round. */
function local(s: GameState, g: Petitio, id: string): number[] {
  const base = leans(s, g, id), won = id === s.playerId ? g.mine : g.his[id], m = meanOf(won, sizes(g));
  return base.map((x, i) => x + (won?.[i] ?? 0) - m);
}

// ————— the canvass —————
/** A window of the old way is waiting: it is answered first, and the vote it leads to is its own. */
const ASKED = /^(election_eve|polling_|senate_eve|prima_|rc_)/;
/** Opens the played candidacy. False when there is nothing to play. */
export function openPetitio(s: GameState): boolean {
  const c = s.player.candidacy;
  if (!c || c.play || c.quick || c.year !== pollYear(s) || toPolls(s) < 0 || s.gameOver || s.pending.some((p) => ASKED.test(p.eventId))) return !!c?.play;
  const asm = assemblyOf(s, c.office), n = PARTS[asm].length, zero = Array(n).fill(0) as number[];
  c.play = { asm, seen: [...zero], mine: zero, his: {}, like: shuffle(s, zero.map((_x, i) => (['hand', 'purse', 'favour'] as Way[])[i % 3])), marks: [], went: [], no: [], down: {}, last: '' };
  rounds(s, c.play);
  return true;
}
export interface Runner { id: string; name: string; score: number; me: boolean; person?: Person }
/** The field as far as it is known, the strongest first. */
export const field = (s: GameState): Runner[] => (s.player.candidacy ? projectRace(s, s.player.candidacy.office).map((r) => ({ id: r.id, name: r.name, score: r.score, me: r.isPlayer, ...(s.people[r.id] ? { person: s.people[r.id] } : {}) })) : []);
/** The men shown, with those who must be among them: the one he has joined, and the one he has been told is against him. */
function keeping<T>(out: T[], must: (T | undefined)[]): T[] { for (const x of must) if (x !== undefined && !out.includes(x)) { const drop = [...out].reverse().find((y) => !must.includes(y)); if (drop !== undefined) out = [x, ...out.filter((y) => y !== drop)]; } return out; }
const against = (s: GameState): string => { const c = s.player.candidacy; return (c?.rival && !c.rival.withdrawn ? c.rival.id : c?.face) ?? ''; };
/** The rivals with faces: the men round the last place, and the one he has joined. */
export function foremost(s: GameState, f = field(s), n = 4): Runner[] {
  const g = petitio(s), seats = seatsFor(s, s.player.candidacy!.office), men = f.filter((r) => !r.me && r.person);
  const from = clamp(seats - 2, 0, Math.max(0, men.length - n)), foe = against(s);
  return keeping(men.slice(from, from + n), [men.find((r) => r.id === g?.ally), men.find((r) => r.id === foe)]);
}
export interface Stand { /** over the last man named there (above 0), or under him */ by: number; /** that man */ who: Runner | undefined; /** of its units, so many would name you */ like: number }
/** Where he stands in each part today. */
export function stands(s: GameState, f = field(s)): Stand[] {
  const g = petitio(s)!, seats = seatsFor(s, s.player.candidacy!.office), all = f.map((r) => ({ r, at: local(s, g, r.id) })), me = all.find((x) => x.r.me)!;
  return partsOf(g).map((p, i) => {
    const line = all.filter((x) => !x.r.me).map((x) => ({ r: x.r, v: x.r.score + x.at[i] })).sort((a, b) => b.v - a.v)[seats - 1];
    const by = line ? me.r.score + me.at[i] - line.v : 20;
    return { by, who: line?.r, like: Math.round(p.n * clamp(0.5 + by / 26, 0, 1)) };
  });
}
/** The parts where the foremost go when the month ends: where most can still be turned. */
function rounds(s: GameState, g: Petitio): void {
  const f = field(s), st = stands(s, f), list = partsOf(g), from = g.asm === 'centuries' ? 1 : 0;
  const men = foremost(s, f).filter((r) => r.id !== g.ally).slice(0, 3), taken: number[] = [];
  g.marks = men.map((r) => {
    const at = list.map((p, i) => ({ i, v: Math.sqrt(p.n) * (1.4 - Math.min(1.2, Math.abs(st[i].by) / 14)) + rand(s) * 2 })).filter((x) => x.i >= from && !taken.includes(x.i)).sort((a, b) => b.v - a.v)[0].i;
    taken.push(at); return { id: r.id, at };
  });
}
export interface Errand { p: number; gain: number; money?: number; influence?: number; why?: string }
const bySize = (g: Petitio, at: number): number => Math.sqrt(unitsOf(g) / partsOf(g).length / partsOf(g)[at].n);
/** a good speaker, or a man people like, wins more where he goes himself */
const handGain = (s: GameState): number => (stat(pcOf(s), 'oratory') >= 10 ? 2 : 0) + (pcOf(s).traits.includes('charismatic') ? 2 : 0);
const barredNow = (s: GameState): string | undefined => (!s.player.inRome ? 'You are not in Rome.' : s.player.actionsLeft < 1 ? 'Not enough action points: it takes 2.' : undefined);
/** What an errand to one part promises: its chance, what it wins there, what it costs. */
export function errand(s: GameState, way: Way, at: number): Errand {
  const g = petitio(s)!, fits = g.like[at] === way, k = bySize(g, at) / 2 ** Math.min(3, g.seen[at]), why = barredNow(s) ?? (g.went.includes(at) ? 'You have been there this month.' : undefined);
  if (way === 'hand') return { p: 1, gain: Math.round(((fits ? 8 : 4) + handGain(s)) * k), why };
  if (way === 'purse') { const money = 1000 * Math.round(4 * (partsOf(g)[at].n * partsOf(g).length) / unitsOf(g)); return { p: 1, gain: Math.round((fits ? 11 : 6) * k), money, why: why ?? (s.player.money < money ? `It costs ${(money).toLocaleString('en-US')} denarii, and you have not that much.` : undefined) }; }
  return { p: clamp(0.4 + stat(pcOf(s), 'intrigue') * 0.025 + (fits ? 0.15 : 0), 0.3, 0.92), gain: Math.round((fits ? 12 : 7) * k), influence: 4, why: why ?? (s.player.influence < 4 ? 'You need 4 influence.' : undefined) };
}
export const pursesRisk = (s: GameState, money: number): number => Math.round((money / 2500) * (lawEnacted(s, 'lex_ambitus') ? 2 : 1));
/** He goes to one part: an action of the month. */
export function goRound(s: GameState, way: Way, at: number): boolean {
  const g = petitio(s), c = s.player.candidacy;
  if (!g || !c || !partsOf(g)[at] || (at === 0 && g.asm === 'centuries')) return false;
  const e = errand(s, way, at), name = partsOf(g)[at].name;
  if (e.why) return false;
  s.player.actionsLeft--; g.went.push(at);
  const ok = e.p >= 1 || rand(s) < e.p;
  if (e.influence) s.player.influence -= e.influence;
  if (e.money) { s.player.money -= e.money; c.spent += e.money / 2; s.player.bribeRisk += pursesRisk(s, e.money); }
  if (way === 'hand') fx.stress(s, 4);
  if (ok) { g.mine[at] += e.gain; g.seen[at]++; }
  g.ok = ok ? 1 : 0; g.last = ok ? `${name}: you stand ${e.gain} better there.` : `${name}: their patron was sorry, and was busy.`;
  return true;
}
/** The chance that a rival will join his votes to yours. */
export function pactChance(s: GameState, id: string): number {
  const p = s.people[id], f = field(s), me = f.findIndex((r) => r.me), him = f.findIndex((r) => r.id === id), seats = seatsFor(s, s.player.candidacy!.office);
  if (!p) return 0;
  // a man who is safe needs nobody, and nobody wants a man who is lost
  return clamp(0.42 + p.opinion / 140 + (stat(pcOf(s), 'intrigue') - 8) * 0.02 - (him < seats - 1 ? 0.12 : 0) - (me > seats + 1 ? 0.12 : 0), 0.05, 0.9);
}
export const pactBar = (s: GameState, id: string): string | undefined => {
  const g = petitio(s)!;
  return seatsFor(s, s.player.candidacy!.office) < 2 ? 'There is one place, and you both want it.' : g.ally ? (g.ally === id ? 'You stand together.' : 'You have joined another man.') : g.no.includes(id) ? 'He has said no.' : undefined;
};
export function askPact(s: GameState, id: string): boolean {
  const g = petitio(s), p = s.people[id];
  if (!g || !p || barredNow(s) || pactBar(s, id)) return false;
  s.player.actionsLeft--;
  const ok = rand(s) < pactChance(s, id);
  if (ok) { g.ally = id; g.marks = g.marks.filter((m) => m.id !== id); addOpinion(p, 8, 'You stood for office together'); } else g.no.push(id);
  g.ok = ok ? 1 : 0; g.last = ok ? `${shortName(p)} joins you: his men name you, and yours him.` : `${shortName(p)} will stand alone.`;
  return true;
}
/** With something held on him by name it is no story: it is believed, and counts double (engine/indicia.ts, R729). */
export const blackenChance = (s: GameState, id?: string): number => (id && dirtW(s, s.people[id]) ? 1 : fx.checkChance(s, 'intrigue', 8));
export const blackenBar = (s: GameState, id: string): string | undefined => (petitio(s)!.ally === id ? 'He stands with you.' : (petitio(s)!.down[id] ?? 0) >= 2 ? 'Nobody listens to more.' : undefined);
/** A story about a rival: if it is believed he sinks everywhere, and if not it is remembered who told it. */
export function blacken(s: GameState, id: string): boolean {
  const g = petitio(s), p = s.people[id];
  if (!g || !p || barredNow(s) || blackenBar(s, id)) return false;
  s.player.actionsLeft--;
  const held = dirtW(s, p) > 0, ok = held || rand(s) < blackenChance(s);
  if (held) spendHold(s, p);
  addOpinion(p, -10, 'You told stories about him');
  if (ok) g.down[id] = held ? 2 : (g.down[id] ?? 0) + 1; else fx.popularity(s, -3);
  g.ok = ok ? 1 : 0; g.last = ok ? `All Rome tells it of ${shortName(p)}.` : 'They know who began it. Popularity −3.';
  return true;
}
/** When the month ends: the rivals go where they said they would, unless he had been there. */
export function petitioMonthly(s: GameState): void {
  const g = petitio(s), c = s.player.candidacy;
  if (!g || !c || s.gameOver) return;
  if (toPolls(s) > 0) for (const m of g.marks) {
    if (g.went.includes(m.at) || !s.people[m.id]?.alive || c.rival?.id === m.id && c.rival.withdrawn) continue;
    (g.his[m.id] ??= Array(partsOf(g).length).fill(0))[m.at] += Math.round(HIS_ROUND * bySize(g, m.at));
  }
  g.went = []; g.last = ''; delete g.ok;
  if (toPolls(s) > 1) rounds(s, g); else g.marks = [];
}

// ————— the day —————
/** The vote is today, and he is there. */
export const dayDue = (s: GameState): boolean => { const c = s.player.candidacy; return !!c?.play && c.year === pollYear(s) && toPolls(s) === 0 && !polled(s) && s.player.inRome && !pcOf(s).exiled && !s.gameOver; };
export const dayOf = (s: GameState): Dies | undefined => petitio(s)?.day;

/** The men of the ballot with their strength, and the order of the calls. False when he may not stand after all. */
export function openDay(s: GameState): boolean {
  const c = s.player.candidacy, g = c?.play;
  if (!c || !g || !dayDue(s)) return false;
  if (g.day) return true;
  const year = pollYear(s), office = c.office, pc = pcOf(s);
  if (!eligibility(s, pc, office, year).ok) return false;
  s.electedNext = {};
  prepareFasti(s, addYears(year, 1));
  const seats = seatsFor(s, office, addYears(year, 1));
  let men = [...new Map(npcCandidates(s, office, year).map((p) => [p.id, p])).values()].filter((p) => p.id !== pc.id).map((p) => ({ id: p.id, b: candidateScore(s, p, office).total, pri: histSeat(s, p, office, year) ? 1 : 0 })).sort((a, b) => b.b - a.b);
  // the college's own rules pass a man over: here he does not come to the poll
  // (of two of one name it is the man he has been told is against him who comes, R906)
  const foe = against(s), kept: string[] = men.some((m) => m.id === foe) ? [foe] : [], free = men.filter((m) => m.pri || m.id === foe || !collegeBarred(s, office, year, m.id, kept) && kept.push(m.id));
  if (free.length >= seats) men = free;
  // history's men are ahead of the ordinary ones; between them all the field is as strong as it was (elections.ts runElection)
  const mate = office === 'consul' ? consulsOut(s, [pc.id, ...men.slice(0, 1).map((m) => m.id)]).find((id) => id !== pc.id) : undefined;
  for (const m of men) if (m.pri && m.id === mate) m.pri = 2;
  for (const m of [...men].sort((a, b) => a.pri - b.pri)) if (m.pri) { const over = men.filter((x) => x.pri < m.pri && x.b > m.b).sort((a, b) => a.b - b.b)[0]; if (over && men.filter((x) => x.b > m.b).length >= seats - (m.pri === 2 ? 1 : 0)) [m.b, over.b] = [over.b, m.b]; }
  const all = [{ id: pc.id, b: candidateScore(s, pc, office).total, pri: 0 }, ...men.sort((a, b) => b.b - a.b)], zero = all.map(() => 0);
  g.day = { order: orderOf(s, g), at: 0, ids: all.map((m) => m.id), b: all.map((m) => m.b), pri: all.map((m) => m.pri), d: zero, n: [...zero], in: [], x: {}, left: STROKES, tale: [], used: {}, tried: [], first: FIRST[Math.floor(rand(s) * FIRST.length)] };
  g.marks = []; g.went = [];
  hisNext(s, g, g.day);
  return true;
}
/** The rich first; the tribes by lot; in the Senate the oldest first. */
function orderOf(s: GameState, g: Petitio): number[] { const all = partsOf(g).map((_p, i) => i); return g.asm === 'tribes' ? shuffle(s, all) : all; }
export const seatsOn = (s: GameState): number => seatsFor(s, s.player.candidacy!.office);

type Dice = () => number;
const bellOf = (r: Dice): number => (r() + r() + r() + r() - 2) * 1.732;
/** What the count needs of the state, read once. */
interface Known { n: number[]; half: number; seats: number; local: number[][]; lead: number }
const known = (s: GameState, g: Petitio, d: Dies): Known => ({ n: sizes(g), half: halfOf(g), seats: seatsOn(s), local: d.ids.map((id) => local(s, g, id)), lead: 0 });

/** One part is called, and every unit of it names its men. */
function call(k: Known, d: Dies, r: Dice): void {
  const part = d.order[d.at], units = k.n[part], N = d.ids.length, got = Array(N).fill(0) as number[], first = d.at === 0;
  let his = d.next, stopped: 1 | undefined;
  if (his && his.at === part) { if (d.x[`stop:${part}`]) stopped = 1; } else his = undefined;
  for (let i = 0; i < N; i++) d.d[i] += bellOf(r) * DRIFT;
  const base = d.ids.map((_id, i) => d.b[i] + d.d[i] + k.local[i][part] + (d.x[`${i}:${part}`] ?? 0) + (his && !stopped ? (his.k === 'jeer' ? (i ? 0 : -HIS_DAY) : i === his.who ? HIS_DAY : 0) : 0));
  const v = Array(N).fill(0) as number[], picked = Array(N).fill(false) as boolean[], run = [...d.n];
  for (let u = 0; u < units; u++) {
    for (let i = 0; i < N; i++) { v[i] = base[i] + bellOf(r) * UNIT_NOISE; picked[i] = false; }
    for (let q = Math.min(k.seats, N); q > 0; q--) { let best = -1; for (let i = 0; i < N; i++) if (!picked[i] && (best < 0 || v[i] > v[best])) best = i; picked[best] = true; }
    // no ordinary man comes past one of history's: his unit is the other's
    for (let i = 1; i < N; i++) if (picked[i]) { let to = -1; for (let j = 1; j < N; j++) if (d.pri[j] > d.pri[i] && !picked[j] && run[j] <= run[i] + 1 && (to < 0 || d.pri[j] > d.pri[to])) to = j; if (to > 0) { picked[i] = false; picked[to] = true; } }
    for (let i = 0; i < N; i++) if (picked[i]) { got[i]++; run[i]++; }
  }
  if (first) for (let i = 0; i < N; i++) if (got[i] * 2 > units) d.d[i] += SWAY;
  const now: string[] = [], over = (i: number) => !d.in.includes(d.ids[i]);
  for (let i = 0; i < N; i++) d.n[i] += got[i];
  const past = d.ids.map((_id, i) => i).filter((i) => over(i) && d.n[i] >= k.half).sort((a, b) => d.pri[b] - d.pri[a] || d.n[b] - d.n[a] || d.b[b] + d.d[b] - d.b[a] - d.d[a]);
  // a man of history's who comes in with another has the better count of the two
  for (const i of past) for (const j of past) if (i && j && d.pri[i] > d.pri[j] && d.n[i] < d.n[j]) [d.n[i], d.n[j]] = [d.n[j], d.n[i]];
  for (const i of past) if (d.in.length < k.seats) { d.in.push(d.ids[i]); now.push(d.ids[i]); }
  d.at++;
  d.last = { at: part, got, in: now, ...(his ? { his } : {}), ...(stopped ? { stopped } : {}), ...(first ? { sway: 1 as const } : {}) };
  if (d.in.length >= Math.min(k.seats, N) || d.at >= d.order.length) {
    // the places nobody has half the units for go to the men with the most
    for (const i of ranked(d)) if (d.in.length < k.seats && over(i)) { d.in.push(d.ids[i]); d.last.in.push(d.ids[i]); }
    d.over = 1; delete d.next;
  }
}
const ranked = (d: Dies): number[] => d.ids.map((_id, i) => i).sort((a, b) => d.n[b] - d.n[a] || d.pri[b] - d.pri[a] || d.b[b] + d.d[b] - d.b[a] - d.d[a]);
/** What one of them is about to do at the next call, or nothing: about every third call. */
function hisNext(s: GameState, g: Petitio, d: Dies): void {
  delete d.next;
  if (d.over || d.at === 0 || d.at >= d.order.length) return;
  if (!chance(s, 0.4)) return;
  const men = rivalsNear(s, d, 3).filter((i) => d.ids[i] !== g.ally && !d.in.includes(d.ids[i]));
  if (!men.length) return;
  const who = men[Math.floor(rand(s) * men.length)], kinds: HisStroke['k'][] = d.in.includes(s.playerId) ? ['friends'] : g.asm === 'court' ? ['friends', 'silver'] : ['friends', 'silver', 'jeer'];
  d.next = { who, k: kinds[Math.floor(rand(s) * kinds.length)], at: d.order[d.at] };
}
/** The men round the last place as the count stands: those the board shows. */
export function rivalsNear(s: GameState, d: Dies, n = 5): number[] {
  const seats = seatsOn(s), by = d.ids.map((_x, i) => i).filter((i) => i).sort((a, b) => (d.b[b] - d.b[a])), from = clamp(seats - Math.ceil(n / 2), 0, Math.max(0, by.length - n));
  const on = (id: string | undefined) => { const i = d.ids.indexOf(id || '-'); return i > 0 ? i : undefined; };
  return keeping(by.slice(from, from + n), [on(petitio(s)?.ally), on(against(s))]);
}
/** His strength over the last man's in a part still to be called, with the day so far in it. */
export function dayStands(s: GameState): number[] {
  const g = petitio(s)!, d = g.day!, at = d.ids.map((id) => local(s, g, id)), seats = seatsOn(s);
  return partsOf(g).map((_p, u) => { const v = d.ids.map((_id, i) => d.b[i] + d.d[i] + at[i][u] + (d.x[`${i}:${u}`] ?? 0)), line = v.slice(1).sort((a, b) => b - a)[seats - 1]; return line === undefined ? 20 : v[0] - line; });
}
/** The chance as the day stands: the same count run to its end many times, on dice of its own. */
export function dayChance(s: GameState, N = 120): number {
  const g = petitio(s), d = g?.day;
  if (!g || !d) return 0;
  if (d.in.includes(s.playerId)) return 1;
  if (d.over) return 0;
  const k = known(s, g, d), seed = d.at * 7 + 3; let x = (12345 + seed * 7919) >>> 0, wins = 0;
  const r = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
  for (let i = 0; i < N; i++) {
    const t: Dies = { ...d, d: [...d.d], n: [...d.n], in: [...d.in] };
    while (!t.over && !t.in.includes(s.playerId)) { call(k, t, r); delete t.next; }
    if (t.in.includes(s.playerId)) wins++;
  }
  return clamp(wins / N, 0.01, 0.99);
}
/** Let them vote: the next part is called. */
export function callNext(s: GameState): boolean {
  const g = petitio(s), d = g?.day;
  if (!g || !d || d.over) return false;
  delete d.said;
  call(known(s, g, d), d, () => rand(s));
  const l = d.last!;
  (d.v ??= {})[l.at] = l.got[0];
  if (l.his && !l.stopped) d.tale.push({ at: l.at, who: l.his.who, k: l.his.k, got: l.got[0] });
  for (const t of d.tale) if (!t.who && t.at === l.at) t.got = l.got[0];
  hisNext(s, g, d);
  return true;
}

// ————— his three strokes —————
export interface Stroke { k: DayKind; p: number; gain: number; money?: number; influence?: number; why?: string; aim: 'part' | 'man' | 'all' }
/** The men on the ballot on whom he holds something; history's own men are past harming. */
export const heldIn = (s: GameState, g: Petitio): number[] => (g.day?.ids ?? []).flatMap((id, i) => (i && !g.day!.pri[i] && dirtW(s, s.people[id]) ? [i] : []));
export const strokes = (g: Petitio, s: GameState): DayKind[] => ['friends', 'silver', 'word', ...(seatsOn(s) > 1 ? ['pact' as const] : []), ...(roomOf(g) === 'people' ? ['omen' as const] : s.princepsId && s.princepsId !== s.playerId ? ['nod' as const] : []), ...(heldIn(s, g).length ? ['dirt' as const] : [])];
/** What a thing held on a man takes from him on the day, by its weight; when it is not believed the crowd turns on you. */
export const DIRT_DAY = [0, 5, 7, 9], DIRT_BACK = 2;
/** One thing he can do before the next call, with its chance and its price; `at` a part, or a man of the ballot. */
export function stroke(s: GameState, k: DayKind, at?: number): Stroke {
  const g = petitio(s)!, d = g.day!, pc = pcOf(s), none = d.over ? 'It is over.' : d.in.includes(s.playerId) ? 'You are in.' : d.left <= 0 ? 'You have done what you could.' : undefined;
  const called = at !== undefined && d.order.indexOf(at) < d.at, sz = at !== undefined && partsOf(g)[at] ? bySize(g, at) : 1;
  if (k === 'friends') return { k, aim: 'part', p: clamp(0.55 + Math.min(0.15, Math.sqrt(s.player.clients) * 0.012) + (stat(pc, 'intrigue') - 8) * 0.015, 0.4, 0.92), gain: Math.round(FRIENDS * Math.sqrt(sz)), why: none ?? (called ? 'They have voted.' : undefined) };
  if (k === 'silver') { const money = 1000 * Math.max(1, Math.round(3 / (sz * sz))); return { k, aim: 'part', p: 0.75, gain: Math.round(PURSE * Math.sqrt(sz)), money, why: none ?? (called ? 'They have voted.' : s.player.money < money ? `It costs ${(money).toLocaleString('en-US')} denarii, and you have not that much.` : undefined) }; }
  if (k === 'word') { const l = d.last, well = l ? l.got[0] * 2 > partsOf(g)[l.at].n : undefined; return { k, aim: 'all', p: clamp(0.38 + (stat(pc, 'oratory') - 8) * 0.035 + (well === undefined ? 0 : well ? 0.2 : -0.12), 0.12, 0.92), gain: WORD, why: none ?? (d.used.word ? 'They have heard you.' : undefined) }; }
  if (k === 'pact') {
    const p = at ? s.people[d.ids[at]] : undefined, his = at ? d.n[at] : 0;
    // a man who is nearly in needs nobody; one who falls behind is glad of a friend
    const ch = p ? clamp(0.45 + p.opinion / 140 + (stat(pc, 'intrigue') - 8) * 0.02 - (his / Math.max(1, halfOf(g))) * 0.35 + (d.at ? (d.n[0] >= his ? 0.12 : -0.05) : 0), 0.05, 0.9) : 0;
    return { k, aim: 'man', p: ch, gain: PACT_DAY, why: none ?? (g.ally ? 'You have joined one already.' : at === undefined ? undefined : !p || !at ? 'Not he.' : d.in.includes(p.id) ? 'He is in, and needs nobody.' : d.tried.includes(p.id) ? 'He has said no.' : undefined) };
  }
  if (k === 'dirt') {
    const p = at ? s.people[d.ids[at]] : undefined, w = dirtW(s, p);
    return { k, aim: 'man', p: p ? 0.6 + 0.1 * w : 0, gain: DIRT_DAY[w], why: none ?? (at === undefined ? undefined : !w ? 'You hold nothing on him.' : d.pri[at] ? 'His voters will not hear it.' : d.in.includes(p!.id) ? 'He is in already.' : undefined) };
  }
  if (k === 'omen') return { k, aim: 'all', p: clamp(0.6 + (stat(pc, 'learning') - 8) * 0.015, 0.45, 0.8), gain: 0, influence: OMEN_COST, why: none ?? (d.used.omen ? 'It has thundered once.' : !d.at ? 'Nobody has voted yet.' : d.at > OMEN_CALLS ? 'Too many have voted.' : s.player.influence < OMEN_COST ? `You need ${OMEN_COST} influence.` : undefined) };
  const pr = s.people[s.princepsId ?? ''];
  return { k, aim: 'all', p: clamp(0.3 + (pr?.opinion ?? 0) / 110, 0.05, 0.85), gain: NOD, influence: NOD_COST, why: none ?? (!pr?.alive ? 'There is nobody to ask.' : d.used.nod ? 'He has been asked.' : s.player.influence < NOD_COST ? `You need ${NOD_COST} influence.` : undefined) };
}
/** He does it, and it comes off or not at the odds that were shown. */
export function strike(s: GameState, k: DayKind, at?: number): boolean {
  const g = petitio(s), d = g?.day;
  if (!g || !d || !strokes(g, s).includes(k)) return false;
  const l = stroke(s, k, at);
  if (l.why || (l.aim !== 'all' && at === undefined) || (l.aim === 'part' && !partsOf(g)[at!])) return false;
  const ok = rand(s) < l.p, key = `0:${at}`, pc = pcOf(s);
  d.left--; d.used[k] = (d.used[k] ?? 0) + 1;
  d.said = { k, ok, ...(l.aim === 'part' ? { at } : {}), ...(l.aim === 'man' ? { who: d.ids[at!] } : {}) };
  if (l.money) { s.player.money -= l.money; s.player.candidacy!.spent += l.money; }
  if (l.influence) s.player.influence -= l.influence;
  if (k === 'silver' || (k === 'friends' && ok)) d.tale.push({ at: at!, who: 0, k, got: ok ? 0 : -1 });
  if (k === 'friends') { if (ok) { d.x[key] = (d.x[key] ?? 0) + l.gain; d.x[`stop:${at}`] = 1; } }
  else if (k === 'silver') { s.player.bribeRisk += ok ? pursesRisk(s, l.money!) : 10; d.x[key] = (d.x[key] ?? 0) + (ok ? l.gain : -l.gain); if (!ok) pc.dignitas = Math.max(0, pc.dignitas - 4); }
  else if (k === 'word') d.d[0] += ok ? WORD : -WORD / 2;
  else if (k === 'nod') { if (ok) d.d[0] += NOD; }
  else if (k === 'pact') { const p = s.people[d.ids[at!]]; if (ok) { g.ally = p.id; d.d[0] += PACT_DAY; d.d[at!] += PACT_DAY; addOpinion(p, 8, 'You stood for office together'); if (d.next?.who === at) delete d.next; } else d.tried.push(p.id); }
  else if (k === 'dirt') { const p = s.people[d.ids[at!]]; spendHold(s, p); addOpinion(p, -15, 'You brought it out on the day of the vote'); if (ok) d.d[at!] -= l.gain; else d.d[0] -= DIRT_BACK; }
  else if (ok) { s.flags.falseOmens = (s.flags.falseOmens ?? 0) + 1; Object.assign(d, { order: orderOf(s, g), at: 0, d: d.d.map(() => 0), n: d.n.map(() => 0), in: [], x: {}, v: {}, tale: [] }); delete d.next; delete d.last; }
  else { pc.dignitas = Math.max(0, pc.dignitas - 5); d.d[0] -= 1; }
  return true;
}

// ————— the end —————
/** What turned it: the part won by his own doing, or lost by another's; nothing when nobody had a hand in it. */
export function turned(s: GameState, g: Petitio): { at: number; who: string; k: DayKind | HisStroke['k']; got: number; n: number } | undefined {
  const d = g.day!, won = d.in.includes(s.playerId), n = partsOf(g), seen = d.tale.filter((t) => d.v?.[t.at] !== undefined).map((t) => ({ ...t, got: d.v![t.at] }));
  const list = won ? seen.filter((t) => !t.who).sort((a, b) => b.got - a.got) : seen.filter((t) => t.who && d.n[0] + n[t.at].n - t.got >= halfOf(g)).sort((a, b) => (n[b.at].n - b.got) - (n[a.at].n - a.got));
  const t = list[0];
  return t && (won ? t.got * 2 > n[t.at].n : t.got * 2 <= n[t.at].n) ? { at: t.at, who: d.ids[t.who], k: t.k, got: t.got, n: n[t.at].n } : undefined;
}
/** At this much and more there is nothing left to do: they all vote, and it is seen in one picture. */
export const SURE = 0.95;
/** The rest of the calls, one after the other. */
export function runOut(s: GameState): void { for (let i = 0; i < 40 && dayOf(s) && !dayOf(s)!.over; i++) callNext(s); }
/** The names have been read: the offices of the year are filled, and he has his answer (election_won, election_lost). */
export function closeDay(s: GameState): boolean {
  const g = petitio(s), d = g?.day;
  if (!g || !d?.over) return false;
  const seats = seatsOn(s), order = [...d.in.map((id) => d.ids.indexOf(id)), ...ranked(d).filter((i) => !d.in.includes(d.ids[i]))];
  // the ranking is told in the measure the game keeps: the strengths of the day, given out in the order of the count
  const marks = d.b.map((b, i) => b + d.d[i]).sort((a, b) => b - a), ranking = order.map((i, k) => ({ id: d.ids[i], score: marks[k] }));
  held(s, () => holdElections(s, { winners: d.in.slice(0, seats), ranking }));
  if (s.player.lastElection) s.player.lastElection.seen = 1;
  return true;
}
/** The votes are counted, and what they came to is asked first. */
function held(s: GameState, run: () => void): void {
  const waiting = s.pending.splice(0);
  run();
  const told = s.pending.filter((p) => p.eventId === 'election_won' || p.eventId === 'election_lost');
  s.pending = [...told, ...waiting, ...s.pending.filter((p) => !told.includes(p))];
}
/** Settled at once, on the dice the game always had. */
export function settleDay(s: GameState): boolean {
  const g = petitio(s);
  if (!g || !dayDue(s) || (g.day && g.day.at > 0)) return false;
  delete g.day;
  held(s, () => holdElections(s));
  return true;
}
/** He leaves the rest to his friends: what was won stands as votes, and the windows ask again as they always did. */
export function leavePetitio(s: GameState): void {
  const c = s.player.candidacy, g = c?.play;
  if (!c || !g) return;
  c.effort += g.seen.filter((x) => x).length;
  const n = sizes(g), his = foremost(s).map((r) => meanOf(g.his[r.id], n) + allround(g, r.id, s.playerId)), mine = meanOf(g.mine, n) + allround(g, s.playerId, s.playerId);
  c.omen = (c.omen ?? 0) + Math.round(mine - (his.length ? his.reduce((a, b) => a + b, 0) / his.length : 0));
  delete c.play; c.quick = 1;
}
export const canvassChance = (s: GameState): number => (s.player.candidacy ? winChance(s, s.player.candidacy.office) : 0);
