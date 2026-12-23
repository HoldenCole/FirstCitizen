// Your own plots (R729): the other side of the rivals' plans (rivals.ts). You choose a man and what you want of him, and have
// four months. Each month one deed at a place: it moves your grip on him, and it shows him something. He answers: he has one
// side of his life watched (go there and it goes worse and shows double), and once he suspects he makes a move that you see a
// month before it falls. You may strike at any time, at the odds of the grip you have; or lie quiet a month, and lose some.
// Friends, what you hold on him (indicia.ts), your traits and your money open ways that others have not.
// State: s.machinae, there only while a plot is on, so nothing else in the game rolls a die for it.
import type { GameState, Person } from './types';
export type { Aim } from '../data/machinae';
import { MOVES, OWN, WATCH, WAYS, type Aim, type Loud, type Move, type Own, type Side } from '../data/machinae';
import { meet } from './acquaintances';
import { addBond, bonded, bondsWith, breach } from './bonds';
import { isWard } from './childState';
import { absMonth } from './courts';
import * as fx from './effects';
import { projectRace } from './elections';
import { informer } from './indagatio';
import { dirtW, holdName, spendHold } from './indicia';
import { steady } from './intima';
import { placeOf } from './place';
import { inRomeNow } from './presence';
import { remember, rivals } from './rivalState';
import { chance, clamp, pick, rand } from './rng';
import { addOpinion, addRelation, age, gentes, isPrinceps, log, player, sgn, shortName, stat, wearsPurple } from './util';
import { TRAITS } from '../data/traits';

export const MONTHS = 4;
export interface Machina {
  by: string; who: string; aim: Aim; at: number; step: number;
  /** how far you have him, how much he knows: 0 to 100 */
  grip: number; eye: number;
  last?: number; watch?: Side; move?: Move; firm?: number;
  /** the ways taken: none is taken twice */
  used: string[];
  /** he has found you out, and it must be answered now */
  found?: 1;
  /** what the last month brought */
  says?: { yes?: 1; line: string; his?: string };
  end?: { ok: boolean; line: string; text: string };
}
export interface Machinae { now?: Machina; /** who stood down for you, and in which year */ out?: Record<string, number>; /** the men tried lately: the month */ was?: Record<string, number> }

const AIM_NAME: Record<Aim, string> = { ruin: 'Ruin him', client: 'Win over his clients', tie: 'Break his alliance', stand: 'Make him stand down', friend: 'Make him your friend' };
export const plotName = (s: GameState, m: Machina): string => { const n = shortName(s.people[m.who]); return ({ ruin: `To ruin ${n}`, client: `To win ${n}'s clients`, tie: `To part ${n} from his allies`, stand: `To make ${n} stand down`, friend: `To make ${n} your friend` })[m.aim]; };
export const plotNow = (s: GameState): Machina | undefined => { const m = s.machinae?.now; return m && m.by === s.playerId && s.people[m.who] ? m : undefined; };
const rivalOf = (s: GameState, p: Person) => rivals(s).find((r) => r.famId === p.familyId && s.families[r.famId]?.headId === p.id);
const running = (s: GameState, p: Person): boolean => { const c = s.player.candidacy; return !!c && !p.hist && projectRace(s, c.office).some((r) => r.id === p.id); };

/** A man you could work upon at all: grown, of another house, in Rome; not Caesar, and not by a boy, a Caesar or an exile. */
export function canPlot(s: GameState, p: Person): boolean {
  return p.alive && !p.exiled && p.gender === 'm' && p.familyId !== s.playerFamilyId && !!s.families[p.familyId] && age(s, p) >= 18 && !wearsPurple(s, p)
    && !isWard(s) && !isPrinceps(s) && !player(s).exiled && !s.player.soldier && placeOf(s).kind === 'rome';
}
export function plotBar(s: GameState, p: Person): string | null {
  if (plotNow(s)) return 'You have one plot on foot already.';
  if (!inRomeNow(s, p)) return 'He is not in Rome.';
  const w = s.machinae?.was?.[p.id];
  if (w !== undefined && absMonth(s) - w < 12) return 'You have tried him within the year: let it cool.';
  return null;
}
export interface AimChoice { aim: Aim; name: string; gain: string }
/** What can be wanted of him now, with what it brings. */
export function aimsFor(s: GameState, p: Person): AimChoice[] {
  const out: AimChoice[] = [], r = rivalOf(s, p), add = (aim: Aim, gain: string, name = AIM_NAME[aim]): void => { out.push({ aim, name, gain }); };
  if (!bonded(s, p.id, 'amicitia')) add('friend', 'A sworn friend: opinion 45 or more, his house +10');
  if (r?.plan === 'consulship' || running(s, p)) add('stand', running(s, p) ? 'He leaves the race against you' : 'He gives up the consulship this year');
  if (r && (r.plan === 'marriage' || r.plan === 'coalition')) add('tie', 'His plan against you is undone; a year of quiet', r.plan === 'marriage' ? 'Break the match he is making' : 'Break up his friends in the Senate');
  add('client', `Clients +${clientsOf(p)}, and one of them owes you`);
  add('ruin', `His dignitas ${sgn(-ruinOf(p))}, his plans undone; influence +8`);
  return out;
}
const clientsOf = (p: Person): number => Math.round(clamp(8 + p.dignitas / 15, 8, 30));
const ruinOf = (p: Person): number => Math.round(Math.max(10, p.dignitas * 0.45));

export function beginPlot(s: GameState, p: Person, aim: Aim): string {
  if (plotBar(s, p) || !canPlot(s, p)) return '';
  const grip = aim === 'friend' ? clamp(18 + Math.round(p.opinion / 4), 4, 40) : 10 + Math.max(0, Math.round((stat(player(s), 'intrigue') - stat(p, 'intrigue')) / 2));
  (s.machinae ??= {}).now = { by: s.playerId, who: p.id, aim, at: absMonth(s), step: 0, grip, eye: aim === 'friend' ? 0 : p.opinion <= -30 ? 15 : 0, used: [] };
  return `${plotName(s, s.machinae.now!)}: four months, one deed a month.`;
}

// ————————————————— The ways that are open this month —————————————————
export interface Open {
  id: string; name: string; place: string; side: Side; odds: number; grip: number; eye: number; cost: number;
  watched: boolean; own?: Own;
  /** what you know of him that bears on it */
  note?: string; why?: string;
}
const LOUD: Record<Loud, { p: number; g: number; e: number }> = { quiet: { p: 0.62, g: 14, e: 7 }, plain: { p: 0.55, g: 29, e: 15 }, bold: { p: 0.49, g: 45, e: 27 } };
const WATCHED = 0.22;
/** The friend who can be sent: the one who likes you best, and is no enemy of the plot's man. */
export const envoy = (s: GameState, m: Machina): Person | undefined => (s.player.friends ?? []).concat((s.player.bonds ?? []).filter((b) => b.kind === 'amicitia' && b.broken === undefined).map((b) => b.pid))
  .filter((id) => id !== m.who).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && !p.exiled && p.opinion >= 25 && age(s, p) >= 18 && inRomeNow(s, p) && p.familyId !== s.people[m.who].familyId).sort((a, b) => b.opinion - a.opinion || a.id.localeCompare(b.id))[0];
const names = (s: GameState, m: Machina, t: string): string => t.replace(/\$N/g, shortName(s.people[m.who])).replace(/\$F/g, () => { const f = envoy(s, m); return f ? shortName(f) : 'your friend'; }).replace(/\$I/g, () => informer(s)?.name ?? 'your man');

export function waysNow(s: GameState, m: Machina): Open[] {
  const p = s.people[m.who], pc = player(s), his = stat(p, 'intrigue'), out: Open[] = [], dear = 1 + Math.min(1.5, p.dignitas / 250);
  const put = (o: Omit<Open, 'watched'>): void => { const watched = m.watch === o.side; out.push({ ...o, watched, odds: clamp(o.odds - (watched ? WATCHED : 0), 0.05, 0.95), eye: Math.round(o.eye * (watched ? 2 : 1)), ...(s.player.money < o.cost ? { why: 'Not enough money' } : {}) }); };
  // one of each kind stands open, not taken before; which one is the month's, not the player's, to choose
  for (const loud of ['quiet', 'plain', 'bold'] as const) {
    const pool = WAYS.filter((w) => w.loud === loud && w.aims.includes(m.aim) && !m.used.includes(w.id) && (w.id !== 'praise' || !!pc.senator)), w = pool[Math.floor(steady(s.seed, m.who, m.at, m.step, loud) * pool.length)];
    if (!w) continue;
    const L = LOUD[loud], soft = w.soft?.find((t) => p.traits.includes(t)), hard = w.hard?.find((t) => p.traits.includes(t));
    put({ id: w.id, name: w.name, place: w.place, side: w.side, odds: L.p + (stat(pc, w.stat) - 7) * 0.022 - (his - 7) * 0.01 + (soft ? 0.16 : 0) - (hard ? 0.16 : 0), grip: L.g, eye: L.e, cost: Math.round((w.cost ?? 0) * dear / 50) * 50, note: soft || hard ? `He is ${(TRAITS[(soft ?? hard)!]?.name ?? '').toLowerCase()}` : undefined });
  }
  // …and what only you have: two at most
  const own: Omit<Open, 'watched'>[] = [], foe = m.aim !== 'friend', w = dirtW(s, p), f = envoy(s, m), add = (k: Own, x: { odds: number; grip: number; eye: number; note?: string }): void => { if (!m.used.includes(k)) own.push({ id: k, own: k, name: names(s, m, OWN[k].name), place: OWN[k].place, side: OWN[k].side, cost: 0, ...x }); };
  if (foe && w) add('hold', { odds: 0.9, grip: 14 + 12 * w, eye: 24, note: `${holdName(s, p)}; it is spent` });
  if (f) add('send', { odds: 0.5 + f.opinion / 300, grip: 26, eye: 6, note: 'If it fails, your friend\'s opinion −5' });
  if (foe && informer(s)) add('informer', { odds: 0.78, grip: 24, eye: 4, note: 'He owes you one the less' });
  if (foe && pc.traits.includes('deceitful')) add('forge', { odds: 0.56 + (stat(pc, 'learning') - 7) * 0.02, grip: 46, eye: 26, note: 'You are deceitful' });
  if (pc.traits.includes('honest')) add('face', foe ? { odds: 0.5, grip: 34, eye: 34, note: 'You are honest' } : { odds: 0.6, grip: 30, eye: 0, note: 'You are honest' });
  if (!foe && pc.traits.includes('charismatic')) add('charm', { odds: 0.68, grip: 28, eye: 8, note: 'You are charismatic' });
  const from = own.length > 2 ? Math.floor(steady(s.seed, m.who, m.at, m.step) * own.length) : 0;
  for (const o of [...own.slice(from), ...own.slice(0, from)].slice(0, 2)) put(o);
  return out;
}
/** One deed or one quiet month in each month. */
export const doneNow = (s: GameState, m: Machina): boolean => m.last === absMonth(s);
export const lastMonth = (m: Machina): boolean => m.step >= MONTHS;
const READY = 50;
/** He is ready for you: once he suspects, and as his friends stand round him. */
export const strikeOdds = (_s: GameState, m: Machina): number => clamp((m.grip - (m.eye >= READY ? 10 : 0) - (m.firm ?? 0)) / 100, 0.03, 0.93);
export const strikeName = (m: Machina): string => ({ ruin: 'Bring it out in the Forum', client: 'Open your door to them', tie: 'Let them hear it all', stand: 'Tell him to stand down', friend: 'Offer him your hand' })[m.aim];

/** What he does after your deed: whom he has watched, and, once he suspects, what he is preparing. */
function hisTurn(s: GameState, m: Machina, side?: Side): string[] {
  const out: string[] = [], foe = m.aim !== 'friend';
  if (m.move) {
    const k = m.move; delete m.move;
    if (m.eye >= READY) {
      if (k === 'advocate') { m.grip = Math.max(0, m.grip - 18); out.push(`${MOVES[k].hit}: grip −18`); }
      else if (k === 'tongue') out.push(`${MOVES[k].hit}: ${fx.dignitas(s, -4)}`);
      else { m.firm = (m.firm ?? 0) + 12; out.push(`${MOVES[k].hit}: striking him is 12% harder`); }
    } else out.push('He has let the matter drop');
  }
  const sides: Side[] = ['door', 'money', 'talk', 'table'];
  m.watch = side && rand(s) < 0.55 ? side : pick(s, sides);
  out.push(WATCH[m.watch][foe ? 0 : 1]);
  if (m.eye >= 100) { m.found = 1; return [foe ? 'He knows that it is you' : 'He has seen what you are after']; }
  if (foe && m.eye >= READY && !out.some((x) => x.includes(':'))) m.move = pick(s, ['advocate', 'tongue', 'friends'] as const);
  return out;
}
const lineOf = (xs: string[]): string => `${xs.join('. ')}.`;

/** A deed done at a place. */
export function workOn(s: GameState, id: string): boolean {
  const m = plotNow(s), o = m && !m.end && !m.found && !doneNow(s, m) && !lastMonth(m) ? waysNow(s, m).find((x) => x.id === id) : undefined;
  if (!m || !o || o.why || s.player.actionsLeft < 1) return false;
  s.player.actionsLeft--;
  const def = o.own ? OWN[o.own] : WAYS.find((w) => w.id === id)!, line = (t: string): string => names(s, m, t), ok = rand(s) < o.odds, said = line(ok ? def.yes : def.no);
  if (o.cost) fx.money(s, -o.cost);
  if (o.own === 'hold') spendHold(s, s.people[m.who]);
  if (o.own === 'informer') { const a = informer(s); if (a) a.owed--; }
  if (o.own === 'send' && !ok) { const f = envoy(s, m); if (f) addOpinion(f, -5, 'You sent him on an errand that went badly'); }
  m.used.push(id); m.step++; m.last = absMonth(s);
  m.grip = clamp(m.grip + (ok ? o.grip : Math.round(o.grip * 0.15)), 0, 100);
  m.eye = clamp(m.eye + Math.round(o.eye * (ok ? 1 : 1.25)), 0, 100);
  m.says = { ...(ok ? { yes: 1 as const } : {}), line: said, his: lineOf(hisTurn(s, m, o.side)) };
  return true;
}
/** A quiet month: he forgets some of it, and so do they. */
export const QUIET = { eye: 30, grip: 5 };
export function lieLow(s: GameState): boolean {
  const m = plotNow(s);
  if (!m || m.end || m.found || doneNow(s, m) || lastMonth(m)) return false;
  m.step++; m.last = absMonth(s); m.eye = Math.max(0, m.eye - QUIET.eye); m.grip = Math.max(0, m.grip - QUIET.grip);
  m.says = { yes: 1, line: 'You do nothing, and are seen doing it.', his: lineOf(hisTurn(s, m)) };
  return true;
}
/** Drop it: nobody will ever know, if he does not know already. */
export function dropPlot(s: GameState): void { const m = plotNow(s); if (!m || m.found) return; close(s, m); delete s.machinae!.now; tidy(s); }
const close = (s: GameState, m: Machina): void => { (s.machinae!.was ??= {})[m.who] = absMonth(s); };
const tidy = (s: GameState): void => { const x = s.machinae; if (x && !x.now && !x.out && !Object.keys(x.was ?? {}).length) delete s.machinae; };

/** All of it on one throw. */
export function strike(s: GameState): boolean {
  const m = plotNow(s);
  if (!m || m.end || m.step < 1 || s.player.actionsLeft < 1) return false;
  s.player.actionsLeft--; end(s, m, rand(s) < strikeOdds(s, m)); return true;
}
/** "Settle it quickly": your freedman sees to all of it, at the odds that careful work has. */
export const quickOdds = (s: GameState, m: Machina): number => clamp((m.grip + (MONTHS - m.step) * (9.5 + (stat(player(s), 'intrigue') - 7) * 0.6) - m.eye / 6 - (m.firm ?? 0)) / 100, 0.05, 0.85);
export function settlePlot(s: GameState): boolean {
  const m = plotNow(s); if (!m || m.end || s.player.actionsLeft < 1) return false;
  const p = m.found ? strikeOdds(s, m) : quickOdds(s, m); s.player.actionsLeft--; end(s, m, rand(s) < p); return true;
}
/** Found out: swear it was not you, or give him your hand and something with it. */
export const denyOdds = (s: GameState, m: Machina): number => clamp(0.3 + Math.max(stat(player(s), 'intrigue'), stat(player(s), 'oratory')) * 0.03 - stat(s.people[m.who], 'intrigue') * 0.01 + (player(s).traits.includes('deceitful') ? 0.12 : 0), 0.1, 0.85);
export const AMENDS = 10;
export function answerHim(s: GameState, how: 'deny' | 'amends'): boolean {
  const m = plotNow(s); if (!m?.found || m.end) return false;
  const p = s.people[m.who], n = shortName(p);
  if (how === 'amends') {
    if (s.player.influence < AMENDS) return false;
    const paid = fx.influence(s, -AMENDS); addOpinion(p, -5, 'He caught you working on him, and you made it good');
    finish(s, m, false, `${n} takes your hand, and counts his fingers.`, fx.join(paid, 'his opinion −5')); return true;
  }
  if (rand(s) < denyOdds(s, m)) finish(s, m, false, `${n} chooses to believe you.`, 'Nothing is proved');
  else end(s, m, false);
  return true;
}

function end(s: GameState, m: Machina, ok: boolean): void {
  const p = s.people[m.who], n = shortName(p), f = s.families[p.familyId], r = rivalOf(s, p), foe = m.aim !== 'friend', seen = m.eye >= 40;
  const rest = (): void => { if (r) { r.progress = 0; r.since = absMonth(s) + 12; } };
  const rel = (d: number): string => { const was = f.relation; addRelation(s, f.id, d); const got = Math.round(f.relation - was); return got ? `his house ${sgn(got)}` : ''; };
  const op = (d: number, why: string): string => { const was = p.opinion; addOpinion(p, d, why); const got = Math.round(p.opinion - was); return got ? `his opinion ${sgn(got)}` : ''; };
  if (!ok) {
    if (!foe) { finish(s, m, false, `${n} says that he will think of it.`, fx.join(op(-6, 'You pressed your friendship on him'), fx.dignitas(s, -1))); return; }
    const broke = bondsWith(s, p.id).length ? breach(s, p.id, 'you plotted against him') : '';
    remember(s, f.id, `you plotted against ${n}`, 'insult');
    finish(s, m, false, `It falls apart in the open, and ${n} is looking at you.`, fx.join(op(-25, 'You plotted against him'), rel(-12), fx.dignitas(s, -5), broke)); return;
  }
  // what he does not know he does not hate you for
  const hate = (why: string): string => (seen ? fx.join(op(-25, why), rel(-10)) : 'He never learns whose hand it was');
  if (m.aim === 'friend') {
    const before = p.opinion; addOpinion(p, Math.max(20, 45 - p.opinion), 'You won him over, month by month'); if (!bonded(s, p.id, 'amicitia')) addBond(s, 'amicitia', p.id, 'the months in which you won him over');
    finish(s, m, true, `${n} takes your hand, and does not let it go.`, fx.join(`His opinion ${sgn(Math.round(p.opinion - before))}`, rel(10), 'he is your sworn friend'));
  } else if (m.aim === 'ruin') {
    const d = Math.min(ruinOf(p), Math.round(p.dignitas)); p.dignitas = Math.max(0, p.dignitas - d); f.prestige = Math.max(0, f.prestige - 3); rest();
    finish(s, m, true, `${n} goes home by the back streets.`, fx.join(`His dignitas ${sgn(-d)}`, r ? 'his plan against you is nothing' : '', fx.influence(s, 8), hate('You ruined him')));
  } else if (m.aim === 'client') {
    const got = fx.clients(s, clientsOf(p)); p.dignitas = Math.max(0, p.dignitas - 10); if (r) r.progress = Math.max(0, r.progress - 40);
    const a = meet(s, 'client', `whom you won from ${n}`, 2);
    finish(s, m, true, `${a.name} brings the others in at your door.`, fx.join(got, `${a.name} owes you`, r ? 'his plan against you −40' : '', hate('You took his clients')));
  } else if (m.aim === 'tie') {
    rest(); if (r) delete s.flags[`rivalBloc_${r.famId}`];
    finish(s, m, true, `They no longer greet ${n} in the street.`, fx.join('His plan against you is undone, and he rests a year', fx.influence(s, 4), hate('You broke his alliance')));
  } else {
    (s.machinae!.out ??= {})[p.id] = s.year; if (r?.plan === 'consulship') rest(); delete s.flags[`rivalConsul_${p.id}`];
    if (s.player.candidacy?.rival?.id === p.id) s.player.candidacy.rival.withdrawn = true;
    finish(s, m, true, `${n} is unwell this year, he says, and lays down his white toga.`, fx.join('He does not stand', fx.influence(s, 3), hate('You made him stand down')));
  }
}
function finish(s: GameState, m: Machina, ok: boolean, line: string, text: string): void {
  close(s, m); m.end = { ok, line, text: fx.join(text) }; delete m.found; delete m.move;
  log(s, fx.join(`${plotName(s, m)}: ${line.replace(/\.$/, '')}`, text), ok ? 'good' : 'politics');
}
/** The end has been read. */
export function putAway(s: GameState): void { if (s.machinae?.now?.end) { delete s.machinae.now; tidy(s); } }

/** What the page says of it, in a line. */
export function plotLine(s: GameState): { text: string; pid: string; warn: boolean } | undefined {
  const m = plotNow(s); if (!m || m.end) return undefined;
  const left = MONTHS - m.step;
  return { pid: m.who, warn: !!m.found || !!m.move, text: `${plotName(s, m)}: grip ${m.grip}, he knows ${m.eye}. ${m.found ? 'He has found you out.' : m.move ? `${MOVES[m.move].see}.` : left ? `${left} month${left > 1 ? 's' : ''} left.` : 'Now or never.'}` };
}
/** A plot that is left alone cools, and is forgotten; one whose man is gone is over. */
export function machinaeMonthly(s: GameState): void {
  const x = s.machinae; if (!x) return;
  for (const [k, y] of Object.entries(x.was ?? {})) if (absMonth(s) - y >= 12) delete x.was![k];
  for (const [k, y] of Object.entries(x.out ?? {})) if (y !== s.year) delete x.out![k];
  if (x.out && !Object.keys(x.out).length) delete x.out;
  const m = x.now, p = m && s.people[m.who];
  if (m && (m.end || m.by !== s.playerId)) delete x.now;
  else if (m && (!p?.alive || p.exiled || wearsPurple(s, p))) { log(s, `${p ? shortName(p) : 'The man'} is out of your reach: your plot ends with it.`); delete x.now; }
  else if (m) {
    const idle = absMonth(s) - (m.last ?? m.at);
    if (idle > 1) { m.grip = Math.max(0, m.grip - 6); m.eye = Math.max(0, m.eye - 8); }
    if (idle > 5) { log(s, `${plotName(s, m)}: you let it lie too long, and it is forgotten.`); close(s, m); delete x.now; }
    else if (m.found && idle >= 1 && chance(s, 0.5)) end(s, m, false);
  }
  tidy(s);
}
/** He is at work on the house of… (for the lists): whose clients, whose ruin. */
export const plottedHouse = (s: GameState): string | undefined => { const m = plotNow(s); return m && gentes(s.families[s.people[m.who].familyId]?.nomen ?? ''); };
