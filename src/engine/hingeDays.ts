// The hinge days (R538b). A historian's review asked that the great event of every start be staged where the player
// stands: a chain of scenes for the man who is there, each with a stake of his own, and for the man who is away the news
// that suits where he is. The chains are in files of their own (catilineDays, cannaeEquites, templumArdens, ponsMulvius,
// bellumSociale, traianusRomae, annusDecii, tetrarchia, galbaeIter); this module holds what they share: the words an
// option is made of, so that its hint and its effect are read from the same numbers, and the calendar of the days.
//
// A day is told once in a game (flags hg_<day>), in its own month, by one hook a month (engine/turn.ts, once the calendar has
// turned and the throne, the wars and the deaths of the month before are settled). Where an
// older arc already tells a day (Cicero's first speech, the field of Cannae), the new scenes are set before and after it
// and never tell it again.
import { holdOutcome } from './sceneDate';
import type { Faction, GameState, Person, StatKey } from './types';
import { EVENTS, type EventDef, type EventOption } from './events';
import { ARCS, living, takeSide } from './arcs';
import { onCaesarsRoad } from './comitatus';
import { onIdesRoad } from './timeline';
import { adest, type Seat, type Spot } from './adest';
import * as fx from './effects';
import { heirNote } from './heirNote';
import { playerDies } from './family';
import { captive } from './captivitas';
import { clamp, rand } from './rng';
import { addOpinion, age, log, player, sgn, shortName, STAT_NAMES, yearLabel, addYears } from './util';
import { factionName } from './factionNames';
import { loseComrade } from './contubernium';

export type Ctx = Record<string, string | number>;
export type Say = string | ((s: GameState, c: Ctx) => string);
export const say = (t: Say, s: GameState, c: Ctx): string => (typeof t === 'string' ? t : t(s, c));
const pct = (p: number) => `${Math.round(p * 100)}%`;

// —— what an option gives and takes ——
export interface Gain {
  dig?: number; inf?: number; pop?: number; stress?: number; health?: number; clients?: number;
  /** denarii; a loss an option chooses must be in his purse, one that befalls him takes what he has */
  money?: number;
  by?: [Faction, number][];
  up?: StatKey;
  /** a soldier's own: left out of the hint and the effect for a man who is not one */
  renown?: number; regard?: number; bond?: number;
  /** a famous man's opinion, while he lives: [key, points, why] */
  like?: [string, number, string][];
}
const sol = (s: GameState) => s.player.soldier;
const hisName = (p: Person) => shortName(p);
const liked = (s: GameState, g: Gain) => (g.like ?? []).flatMap(([k, n, why]) => { const p = living(s, k); return p ? [[p, n, why] as const] : []; });

/** The words of a gain, for the hint. */
export function gainHint(s: GameState, g: Gain | undefined, befalls = false): string {
  if (!g) return '';
  const out: string[] = [];
  const add = (n: number | undefined, name: string) => { if (n) out.push(`${name} ${sgn(n)}`); };
  add(g.dig, 'Dignitas'); add(g.inf, 'Influence'); add(g.pop, 'Popularity'); add(g.clients, 'Clients');
  for (const [f, n] of g.by ?? []) add(n, factionName(s, f));
  if (g.up) out.push(`${STAT_NAMES[g.up]} +1`);
  if (sol(s)) { add(g.renown, 'Renown'); add(g.regard, 'Officers\' regard'); add(g.bond, 'Bond with your tentmates'); }
  for (const [p, n] of liked(s, g)) out.push(`${hisName(p)}'s opinion ${sgn(n)}`);
  if (g.money) out.push(g.money < 0 ? `${befalls ? 'up to ' : ''}−${(-g.money).toLocaleString('en-US')} denarii` : `+${g.money.toLocaleString('en-US')} denarii`);
  add(g.stress, 'Stress'); add(g.health, 'Health');
  return out.join(', ');
}
/** The same gain, given: the words of what really moved. */
export function give(s: GameState, g: Gain | undefined, befalls = false): string {
  if (!g) return '';
  const out: string[] = [];
  if (g.dig) out.push(fx.dignitas(s, g.dig));
  if (g.inf) out.push(fx.influence(s, g.inf));
  if (g.pop) out.push(fx.popularity(s, g.pop));
  if (g.clients) out.push(fx.clients(s, g.clients));
  for (const [f, n] of g.by ?? []) out.push(fx.standing(s, f, n));
  if (g.up) out.push(fx.improve(s, g.up));
  const x = sol(s);
  if (x) {
    if (g.renown) { x.renown += g.renown; out.push(`renown ${sgn(g.renown)}`); }
    if (g.regard) { x.regard = clamp(x.regard + g.regard, 0, 100); out.push(`officers' regard ${sgn(g.regard)}`); }
    if (g.bond) { x.bond = clamp(x.bond + g.bond, 0, 100); out.push(`bond with your tentmates ${sgn(g.bond)}`); }
  }
  for (const [p, n, why] of liked(s, g)) { addOpinion(p, n, why); out.push(`${hisName(p)}'s opinion ${sgn(n)}`); }
  if (g.money) {
    const d = g.money < 0 && befalls ? -Math.min(Math.max(0, Math.round(s.player.money)), -g.money) : g.money;
    if (d) out.push(fx.money(s, d));
  }
  if (g.stress) out.push(fx.stress(s, g.stress));
  if (g.health) out.push(fx.health(s, g.health));
  return fx.join(...out);
}

// —— an option ——
export interface Choice {
  label: string;
  /** the same choice in the words of the man who is there, where they differ by his place */
  labelNow?: (s: GameState, c: Ctx) => string;
  say: Say;
  gain?: Gain;
  /** a check of a stat: `say` and `gain` are the success */
  check?: { stat: StatKey; dc: number; say: Say; gain?: Gain; /** what else the failure leaves him, for the hint */ note?: string };
  /** a plain chance p of the bad end; `say` and `gain` are the good one */
  risk?: { p: number; what: string; say: Say; gain?: Gain };
  /** a chance of his death */
  die?: { p: number; how: string; first?: (s: GameState) => void };
  /** he loses a tentmate, as the line says */
  loses?: string;
  /** hidden unless this is his to do: why not, or null */
  only?: (s: GameState, c: Ctx) => string | null;
  /** shown, but closed: why, or null */
  need?: (s: GameState, c: Ctx) => string | null;
  /** something the gains do not cover, with its words */
  also?: { hint: Say; act: (s: GameState, c: Ctx) => string };
  /** the scene that comes straight after, if any */
  then?: string | ((s: GameState, c: Ctx) => string | undefined);
  /** a line for the house's record: "Gaius Rufius <line>" */
  record?: string;
  /** a side taken in an arc */
  side?: [arc: string, d: number, stance?: string];
  /** what he chose is kept for a scene of a later year, however it came out (flags hgx_<key>: engine/hingeMarks.ts). His hint does not say so. */
  mark?: [key: string, value: number];
}

export function optionOf(o: Choice): EventOption {
  const cost = Math.max(0, -(o.gain?.money ?? 0));
  const shut = (s: GameState, c: Ctx): string | null => o.only?.(s, c) ?? o.need?.(s, c) ?? (cost && s.player.money < cost ? `You need ${cost.toLocaleString('en-US')} denarii.` : null);
  const then = (s: GameState, c: Ctx): void => { const id = typeof o.then === 'function' ? o.then(s, c) : o.then; if (id && !s.gameOver) s.pending.unshift({ eventId: id, ctx: { ...c } }); };
  const good = (s: GameState, c: Ctx): string => {
    if (o.side) takeSide(s, ...o.side);
    if (o.record) s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} ${o.record}`);
    return fx.join(say(o.say, s, c), give(s, o.gain), o.also?.act(s, c) ?? '');
  };
  return {
    label: o.label,
    ...(o.labelNow ? { labelFn: o.labelNow } : {}),
    ...(o.only ? { hidden: (s: GameState, c: Ctx) => o.only!(s, c) !== null } : {}),
    ...(o.only || o.need || cost ? { blocked: shut } : {}),
    hint: (s, c) => {
      const g = [gainHint(s, o.gain), o.also ? say(o.also.hint, s, c) : ''].filter(Boolean).join('; ');
      const parts: string[] = [];
      if (o.die) parts.push(`${pct(o.die.p)} you die${heirNote(s)}`);
      if (o.check) parts.push(`${STAT_NAMES[o.check.stat]} check ${pct(fx.checkChance(s, o.check.stat, o.check.dc))}: ${g || 'it goes well'}; otherwise ${[gainHint(s, o.check.gain, true), o.check.note].filter(Boolean).join('; ') || 'nothing comes of it'}`);
      else if (o.risk) parts.push(`${pct(o.risk.p)} ${o.risk.what} (${gainHint(s, o.risk.gain, true) || 'nothing gained'}); otherwise ${g || 'nothing gained or lost'}`);
      else if (o.die) parts.push(`otherwise ${g || 'nothing gained or lost'}`);
      else parts.push(g || 'Nothing gained or lost');
      return parts.join('; ');
    },
    effect: (s, c) => {
      if (o.die && rand(s) < o.die.p) { o.die.first?.(s); playerDies(s, o.die.how); return ''; }
      if (o.mark) s.flags[`hgx_${o.mark[0]}`] = o.mark[1];
      if (o.loses) loseComrade(s, 'battle', undefined, o.loses);
      if (o.check && !fx.roll(s, fx.checkChance(s, o.check.stat, o.check.dc))) { const t = fx.join(say(o.check.say, s, c), give(s, o.check.gain, true)); then(s, c); return t; }
      if (o.risk && rand(s) < o.risk.p) { const t = fx.join(say(o.risk.say, s, c), give(s, o.risk.gain, true)); then(s, c); return t; }
      const t = good(s, c);
      then(s, c);
      return t;
    },
  };
}

// —— a scene of a chain ——
/** The heading of a chain. Like the disasters' (engine/clades.ts), the entry only names it: it never starts by itself. */
export const NEVER_YEAR = 99_999;
export function chain(key: string, title: string, first: string): void {
  ARCS[`hg_${key}`] = { id: `hg_${key}`, title, start: () => false, stages: [{ year: NEVER_YEAR, month: 0, eventId: first, present: () => false, absent: () => '' }] };
}
/** Is this arc one that only names a heading? */
export const headingOnly = (arcId: string): boolean => (ARCS[arcId]?.stages[0].year ?? 0) >= NEVER_YEAR;
export interface Scene { id: string; key: string; n: [stage: number, of: number]; image: string; title: string; who: (s: GameState) => boolean; text: Say; choices: Choice[];
  /** the month it happens in, when that is the one before it can be shown (engine/sceneDate.ts) */
  date?: [number, number] }
export function scene(d: Scene): void {
  const ev: EventDef = { id: d.id, ...(d.date ? { date: d.date } : {}), image: d.image, arc: { id: `hg_${d.key}`, stage: d.n[0], of: d.n[1] }, title: () => d.title, valid: d.who, text: (s, c) => say(d.text, s, c), options: d.choices.map(optionOf) };
  EVENTS[d.id] = ev;
}

// —— who is there to see it ——
const grown = (s: GameState, from = 16) => { const pc = player(s); return !!pc?.alive && !pc.exiled && age(s, pc) >= from && !captive(s) && s.princepsId !== s.playerId; };
/** A grown man in the city, free to walk in it. */
export const inCity = (s: GameState): boolean => grown(s) && s.player.inRome && !onIdesRoad(s) && !sol(s) && !s.player.staffPost && !s.player.command && !onCaesarsRoad(s);
export const senatorHere = (s: GameState): boolean => inCity(s) && !!player(s).senator;
export const commonerHere = (s: GameState): boolean => inCity(s) && !player(s).senator;
export const inRanks = (...prov: string[]) => (s: GameState): boolean => !!player(s)?.alive && !captive(s) && prov.includes(sol(s)?.province ?? '');
export const onStaff = (...prov: string[]) => (s: GameState): boolean => grown(s) && !s.player.command && (prov.includes(s.player.staffPost?.province ?? '') || prov.includes(s.player.post?.province ?? ''));
/** In the emperor's (or the general's) train as it passes through one of these provinces, and no post of his own there (R587). */
export const inTrain = (...prov: string[]) => (s: GameState): boolean => grown(s) && adest(s, { prov }) === 'train';
/** There in one of these ways (engine/adest.ts): a captive too, whom `grown` leaves out. */
export const thereAs = (spot: Spot, ...as: Seat[]) => (s: GameState): boolean => {
  const pc = player(s), x = adest(s, spot);
  return !!pc?.alive && age(s, pc) >= 16 && s.princepsId !== s.playerId && !!x && as.includes(x);
};
export const withArmy = (...prov: string[]) => (s: GameState): boolean => inRanks(...prov)(s) || onStaff(...prov)(s);
/** Of an age to carry arms, and with no office that keeps him. */
export const fightingAge = (s: GameState): string | null => {
  const a = age(s, player(s));
  return player(s).gender !== 'm' ? 'The levy takes men.' : a < 17 || a > 46 ? 'The levy takes men from 17 to 46.' : player(s).currentOffice ? 'Your office keeps you in Rome.' : null;
};

// —— the calendar ——
export interface Day {
  id: string;
  /** the year and the month (0 to 11) the player sees it in */
  at: [year: number, month: number];
  /** it may wait so many months for what it rests on */
  late?: number;
  ready?: (s: GameState) => boolean;
  /** the scenes for this witness, in order; none if he is not one */
  scenes: (s: GameState) => string[];
  /** put them before (or after) this scene, if it is waiting; `before` with nothing waiting puts them first */
  before?: (s: GameState) => string | undefined;
  /** the news for a man who is not there: a line, or none */
  news?: (s: GameState) => string | undefined;
  /** the lines in the log of the month before that tell how it came out: kept back until the scenes are over (engine/sceneDate.ts) */
  tells?: RegExp;
  /** what else the day does, whoever saw it */
  after?: (s: GameState, seen: boolean) => void;
}
export const DAYS: Day[] = [];
export const day = (d: Day): void => { DAYS.push(d); };
const ord = (y: number, m: number) => y * 12 + m;

/** Put scenes round one that is already waiting; its place is given by its own id in the list. */
function place(s: GameState, ids: string[], before?: string): void {
  const made = ids.map((eventId) => ({ eventId, ctx: {} as Ctx }));
  const anchor = ids.findIndex((id) => s.pending.some((e) => e.eventId === id));
  if (anchor >= 0) {
    const i = s.pending.findIndex((e) => e.eventId === ids[anchor]);
    s.pending.splice(i, 1, ...made.slice(0, anchor), s.pending[i], ...made.slice(anchor + 1));
    return;
  }
  const i = before ? s.pending.findIndex((e) => e.eventId === before) : -1;
  if (i >= 0) s.pending.splice(i, 0, ...made);
  else s.pending.push(...made);
}

/** Once a month, when it has begun: the days that belong to it. */
export function hingeDaysMonthly(s: GameState): void {
  if (s.gameOver) return;
  for (const d of DAYS) {
    const wait = ord(s.year, s.month) - ord(...d.at);
    if (wait < 0 || wait > (d.late ?? 0) || s.flags[`hg_${d.id}`] !== undefined) continue;
    if (d.ready && !d.ready(s)) continue;
    s.flags[`hg_${d.id}`] = 1;
    const ids = d.scenes(s);
    if (ids.length) {
      place(s, ids, d.before?.(s));
      if (d.tells) holdOutcome(s, s.month ? [s.year, s.month - 1] : [addYears(s.year, -1), 11], ids[ids.length - 1], d.tells);
    }
    else {
      const line = d.news?.(s);
      if (line) log(s, line, 'politics');
    }
    d.after?.(s, ids.length > 0);
  }
}
/** These scenes stand for the fight in the ranks: it is not fought again after them, and what it kept back of the news waits for
 *  the last of them. */
export function inPlaceOfFight(s: GameState, hw: string, ch: string, last: string): void {
  const fight = (e: GameState['pending'][number]) => (e.eventId === 'soldier_battle' || e.eventId === 'soldier_fight') && e.ctx.hw === hw && e.ctx.ch === ch;
  const kept = s.pending.filter(fight).flatMap((e) => e.then ?? []);
  s.pending = s.pending.filter((e) => !fight(e));
  const pe = s.pending.find((e) => e.eventId === last);
  if (kept.length && pe) pe.then = [...(pe.then ?? []), ...kept];
}
/** A line in the record of the months, when the day has been lived. */
export const noteDay = (s: GameState, line: string): string => { log(s, line, 'politics'); return ''; };
