// The street (R886): a boyhood that is played. Two bands of boys fight over six places in his part of the city; he goes out once a
// season and takes one in a game (engine/ludi.ts), and the other boy comes for his. Whoever holds four may go to where the other
// lives, and is king of it; then there is a bigger one. Time goes by in seasons, and he says how he spends his days. What he won
// there goes with him when he puts on the toga.
import { ASIDE, byRoutine } from './vocatioState';
import { BOYS, GIFTS, LEADERS, REGIONS, TO_DEN, type Gift, type Prize } from '../data/vicus';
import { friendsOf, isWard } from './childState';
import { courseBlocked, studied } from './education';
import { performAction } from './actions';
import * as fx from './effects';
import { newLudus } from './ludi';
import { saved } from './puncta';
import { dealDays, partings } from './noti';
import { passTime, passBlocked } from './passtime';
import { boyOf } from './pueritia';
import { chance, pick } from './rng';
import type { GameState, StatKey } from './types';
import { addOpinion, age, log, player, shortName, STAT_NAMES } from './util';
import { onStreet, type Ludus, type Mate, type Vicus } from './vicusState';
import { onThrone } from './whoNow';
export { onStreet } from './vicusState';

export const MOST_MATES = 5, FROM = 7;
const regionFor = (a: number): number => REGIONS.findIndex((r) => a < r.until);
/** Whether there is a street for him: a boy of seven or more, in Rome, who is nobody's emperor and in no general's tent. */
export const streetOpen = (s: GameState): boolean => isWard(s) && !onThrone(s) && !s.gameOver && s.player.inRome && !s.player.aide && !player(s).exiled && age(s, player(s)) >= FROM;

const taken = (v: Vicus): Set<string> => new Set([...v.band.map((m) => m.n), ...(v.offer ?? []).map((m) => m.n), v.foe.n]);
export function newBoy(s: GameState, v: Vicus, not?: Gift): Mate { const has = taken(v), left = BOYS.filter((b) => !has.has(b)); return { n: pick(s, left), gift: pick(s, GIFTS.filter((g) => g !== not)) }; }
/** Who leads the others: on the last ground the son of a house, if there is one of his age. */
function leader(s: GameState, region: number): Vicus['foe'] {
  const b = boyOf(s), gift = pick(s, GIFTS);
  if (region === 2) { const a = age(s, player(s)), p = s.people[s.sflags.pue_foe ?? ''] ?? Object.values(s.people).find((x) => x.alive && !x.exiled && x.gender === 'm' && !x.hist && x.familyId !== s.playerFamilyId && !(s.player.friends ?? []).includes(x.id) && Math.abs(age(s, x) - a) <= 2); if (p?.alive && !p.exiled) return { n: p.cognomen ?? p.nomen, gift, id: p.id }; }
  const names = LEADERS[region].filter((x) => x !== s.vicus?.foe.n);
  return { n: region === 0 && !b.hall ? b.foe : pick(s, names), gift };
}
const fresh = (): (-1 | 0 | 1)[] => [1, 0, 0, 0, -1, -1];
/** The page that shows the street asks for it; nothing else in the game does. */
export function openStreet(s: GameState): Vicus | undefined {
  if (!streetOpen(s)) return undefined;
  if (s.vicus?.who === s.playerId) return s.vicus.off ? undefined : s.vicus;
  const region = regionFor(age(s, player(s))), foe = leader(s, region);
  const v: Vicus = (s.vicus = { who: s.playerId, region, turn: 0, own: fresh(), had: [], band: [], foe, won: 0, lost: 0, crowns: [] });
  const pal = boyOf(s).pal; v.band.push({ n: pal === foe.n ? 'Pullus' : pal, gift: 'quick' }); v.band.push(newBoy(s, v, 'quick'));
  for (let i = 0; i < region; i++) v.band.push(newBoy(s, v, v.band[v.band.length - 1].gift)); // who begins later has been out there a while
  if (!s.player.focus?.startsWith('boy_')) s.player.focus = 'boy_school';
  return v;
}
/** His friends of good houses run with him too. */
function friendsIn(s: GameState, v: Vicus): void {
  for (const f of friendsOf(s)) if (v.band.length < MOST_MATES && !v.band.some((m) => m.id === f.id) && f.id !== v.foe.id) v.band.push({ n: shortName(f).split(' ').pop()!, gift: GIFTS[[...f.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 4], id: f.id });
}

export const region = (v: Vicus) => REGIONS[v.region];
export const holds = (v: Vicus): number => v.own.slice(0, 5).filter((x) => x === 1).length;
export const kingOf = (v: Vicus): boolean => v.crowns.includes(v.region);
/** Why he cannot go there now, or nothing. */
export function shutWhy(v: Vicus, at: number): string | undefined {
  if (v.raid !== undefined) return 'They are at one of yours. See to that first.';
  if (v.gone) return 'You have been out this season.';
  if (v.own[at] === 1) return 'It is yours.';
  if (at === 5 && holds(v) < TO_DEN) return `Hold ${TO_DEN} places first. You have ${holds(v)}.`;
  return undefined;
}
export const canGoOut = (v: Vicus): boolean => v.raid !== undefined || (!v.gone && v.own.some((_, i) => !shutWhy(v, i)));
export function goOut(s: GameState, at: number): Ludus | undefined {
  const v = onStreet(s); if (!v || v.game) return undefined;
  const raid = v.raid === at; if (!raid && shutWhy(v, at)) return undefined;
  v.game = newLudus(s, v, region(v).places[at].kind, at, raid); return v.game;
}
/** He may look and go home again, as long as nothing has been done. */
export const canLeave = (g: Ludus): boolean => !!g.over || (g.round === (g.kind === 'bones' ? 1 : 0) && !g.used.length && (g.kind !== 'bones' || g.throws === 2));

export function prizeOf(s: GameState, p: Prize): string {
  return [p.up && fx.improve(s, p.up), p.money && fx.money(s, p.money), p.health && fx.health(s, p.health), p.popularity && fx.popularity(s, p.popularity), p.dignitas && fx.dignitas(s, p.dignitas)].filter(Boolean).join('; ');
}
export const gain = (s: GameState, v: Vicus, at: number): string => { const k = v.region * 10 + at; if (v.had.includes(k)) return ''; v.had.push(k); return prizeOf(s, region(v).places[at].prize); };

/** The game is over: who has the place, what it was worth, and who got hurt. */
export function settleGame(s: GameState): string {
  const v = s.vicus!, g = v.game!; if (!g.over) return ''; if (g.came) return g.came;
  const place = region(v).places[g.at], out: string[] = [], won = g.over === 'won';
  if (g.raid) delete v.raid; else if (v.more) delete v.more; else v.gone = 1;
  if (won) {
    v.won++; v.own[g.at] = 1; out.push(g.raid ? `You keep ${low(place.name)}.` : `${place.name} is yours.`);
    const got = gain(s, v, g.at); if (got) out.push(`${got}.`);
    if (g.at === 5) out.push(crown(s, v));
    else if (!g.raid && chance(s, 0.6)) { const a = newBoy(s, v); v.offer = [a]; v.offer.push(newBoy(s, v, a.gift)); }
  } else {
    v.lost++; if (g.raid) v.own[g.at] = -1; out.push(g.raid ? `${v.foe.n} has ${low(place.name)} now.` : `${place.name} stays as it was.`);
    const fit = v.band.filter((m) => !m.hurt);
    if (fit.length && chance(s, g.kind === 'fight' ? 0.5 : 0.2)) { const m = pick(s, fit); m.hurt = 1; out.push(`${m.n} is hurt, and stays at home next season.`); }
    if (g.kind === 'dare' && g.a?.out === 'fell' || g.kind === 'fight') out.push(`${fx.health(s, -2)}.`);
  }
  v.said = out.join(' '); g.came = v.said; log(s, `${place.name}, against ${v.foe.n}: ${won ? 'won' : 'lost'}. ${v.said}`, won ? 'good' : 'info');
  return v.said;
}
const low = (t: string): string => t.replace(/^(The|Your|Behind|His) /, (x) => x.toLowerCase());
function crown(s: GameState, v: Vicus): string {
  const r = region(v); v.crowns.push(v.region); v.own = v.own.map(() => 1);
  return `You are ${r.crown}. ${prizeOf(s, r.prize)}.`;
}
export function closeGame(s: GameState): void { const v = s.vicus; if (!v?.game) return; if (v.game.over) settleGame(s); delete v.game; }
/** They may have it: nobody goes down there. */
export function letThem(s: GameState): void { const v = onStreet(s); if (!v || v.raid === undefined) return; const at = v.raid; delete v.raid; v.own[at] = -1; v.said = `${v.foe.n} has ${low(region(v).places[at].name)} now.`; }
/** One of the two comes in; with the band full, somebody must make room. */
export function takeIn(s: GameState, i: number | undefined, out?: number): void {
  const v = onStreet(s); if (!v?.offer) return; const m = i === undefined ? undefined : v.offer[i];
  if (m) { if (v.band.length >= MOST_MATES) { if (out === undefined) return; v.band.splice(out, 1); } v.band.push(m); v.said = `${m.n} runs with you now.`; }
  delete v.offer;
}

/** On to a bigger part of the city: when he is king of this one, or has grown out of it. */
function moveOn(s: GameState, v: Vicus): void {
  const byAge = regionFor(age(s, player(s))), to = kingOf(v) ? Math.min(2, v.region + 1) : v.region; const next = Math.max(byAge, to);
  if (next === v.region) return;
  const was = region(v), king = kingOf(v); v.region = next; v.turn = 0; v.own = fresh(); delete v.raid; v.foe = leader(s, next);
  v.said = `${king ? `They have heard of you beyond ${low(was.name)}.` : `You have grown out of ${low(was.name)}, and it was never yours.`} ${region(v).name} is ${v.foe.n}'s.`;
}
/** What the other boy does when a season has gone by. */
function foeMoves(s: GameState, v: Vicus): void {
  for (const m of v.band) delete m.hurt;
  const calm = v.calm; delete v.calm; delete v.more;
  delete v.gone; delete v.offer; v.turn++; v.said = undefined; friendsIn(s, v); moveOn(s, v);
  if (v.turn === 0) return;
  const mine = v.own.map((x, i) => [x, i]).filter(([x, i]) => x === 1 && i < 5).map(([, i]) => i), free = v.own.map((x, i) => [x, i]).filter(([x]) => x === 0).map(([, i]) => i);
  if (kingOf(v)) { if (!calm && chance(s, 0.6)) { v.raid = pick(s, mine); v.said = `Boys from over the river are at ${low(region(v).places[v.raid].name)}.`; } return; }
  if (calm) return;
  if (mine.length >= 2 && chance(s, 0.3 + mine.length * 0.05)) { v.raid = pick(s, mine); v.said = `${v.foe.n} and his boys are at ${low(region(v).places[v.raid].name)}.`; return; }
  if (free.length && chance(s, 0.35)) { const at = pick(s, free); v.own[at] = -1; v.said = `${v.foe.n} has taken ${low(region(v).places[at].name)}.`; }
}

// ————— the seasons —————
/** The months in which a season begins: March, July and November. */
const STARTS = [2, 6, 10], NAMES = ['spring', 'summer', 'winter'];
export const seasonNow = (month: number): string => NAMES[month >= 10 || month < 2 ? 2 : month >= 6 ? 1 : 0];
export const nextSeason = (month: number): string => NAMES[month >= 10 || month < 2 ? 0 : month >= 6 ? 2 : 1];
export const monthsToNext = (month: number): number => Math.min(...STARTS.map((m) => ((m - month + 11) % 12) + 1));
/** What is left of a month for lessons and the rest, when he has been out: so many of its three actions. */
const DAYS = 1;
/** And what he has for himself of every month that goes by: two points, six in a season. */
const A_MONTH = 1;
const COURSE_ROAD = ['letters', 'grammar', 'rhetoric'];
/** A boy whose days are for school is sent there: the next step of the ladder, as soon as it is open to him and can be paid for. */
function toSchool(s: GameState): void {
  if (s.player.focus !== 'boy_school' || s.player.schooling || s.player.actionsLeft < 1) return;
  const id = COURSE_ROAD.find((c) => !studied(s, c)); if (id && !courseBlocked(s, id)) byRoutine(() => performAction(s, 'enrol_course', id));
}
export interface SeasonPassed { months: number; /** what opened, and waits for an answer */ stopped?: string; /** what his days came to, in the words of the book */ got: Record<string, number> }
const sums = (s: GameState) => { const pc = player(s); return { ...pc.stats, Health: pc.health, denarii: s.player.money } as Record<string, number>; };
const came = (was: Record<string, number>, now: Record<string, number>): Record<string, number> => Object.fromEntries(Object.keys(now).map((k) => [STAT_NAMES[k as StatKey] ?? k, Math.round(now[k]) - Math.round(was[k])] as const).filter(([, d]) => d));
/** Let the season go by, a month at a time, until the next one or until something needs him. */
export function passSeason(s: GameState): SeasonPassed {
  const v = onStreet(s), out: SeasonPassed = { months: 0, got: {} }; if (!v || passBlocked(s)) return out;
  if (v.raid !== undefined) letThem(s);
  closeGame(s); const was = sums(s);
  let kept = s.player.actionsLeft; const line = s.player.reserve; delete s.player.reserve; // a month of his days is its own; what he has saved is not spent on it (R888)
  const back = () => { s.player.actionsLeft = kept; if (line !== undefined) s.player.reserve = line; };
  for (let left = monthsToNext(s.month); left > 0; left--) {
    s.player.actionsLeft = DAYS; toSchool(s); ASIDE.got = 0; const sum = passTime(s, 1); kept = saved(kept, sum.months ? A_MONTH : 0) + ASIDE.got; delete ASIDE.got; out.months += sum.months;
    if (!sum.months || s.gameOver || !onStreet(s)) { back(); return out; }
    if (s.pending.length) { out.stopped = s.pending[0].eventId; break; }
  }
  back(); out.got = came(was, sums(s));
  if (STARTS.includes(s.month) && s.flags.vicusAt !== s.year * 12 + s.month) { s.flags.vicusAt = s.year * 12 + s.month; foeMoves(s, v); }
  dealDays(s); return out;
}

/** He is a man: what the street leaves him. Told once, and then it is over. */
export function streetEnds(s: GameState): string | undefined {
  const v = s.vicus; if (!v || (v.who === s.playerId && isWard(s))) return undefined;
  if (v.who !== s.playerId) { delete s.vicus; return undefined; }
  const crowns = v.crowns.length, parts: string[] = []; delete v.game;
  if (v.band.length && v.won) parts.push(`${v.band.length === 1 ? 'The boy' : `The ${['', '', 'two', 'three', 'four', 'five'][v.band.length]} boys`} who ran with you come${v.band.length === 1 ? 's' : ''} to your door the next morning: ${fx.clients(s, v.band.length)}.`);
  for (const m of v.band) { const p = s.people[m.id ?? '']; if (p?.alive) addOpinion(p, 8, 'You ran the streets together'); }
  if (crowns) parts.push(`The quarter still calls you ${REGIONS[Math.max(...v.crowns)].crown}: ${fx.popularity(s, 3 * crowns)}; ${fx.dignitas(s, crowns)}.`);
  const f = s.people[v.foe.id ?? '']; if (f?.alive && v.region === 2) { const beat = v.crowns.includes(2); addOpinion(f, beat ? -8 : 4, beat ? 'You beat him before all the boys of Rome' : 'He beat you before all the boys of Rome'); parts.push(`${v.foe.n} ${beat ? 'has not forgotten it' : 'remembers you kindly: he won'}.`); }
  if (v.noti) parts.push(...partings(s, v.noti));
  s.sflags.vicusWas = `${v.won}:${v.lost}:${v.crowns.join('')}`; delete s.vicus; delete s.flags.vicusAt;
  const t = `${v.won} won and ${v.lost} lost. ${parts.join(' ')}`; log(s, `The streets are behind you: ${t}`, 'family'); return t;
}
