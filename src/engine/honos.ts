// The first year of a man who begins in office (R716). He has something of his own to carry, and three months to find the
// votes: twelve parts of the people, of the House or of the Circus, worth thirty-five in all, and three errands a month. The
// enemy shows beforehand whom he will work on next. On the day the count goes into the vote itself (engine/senate.ts), and
// afterwards the enemy goes to law: two scenes, an errand a month, and a trial like any other (engine/courts.ts).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { stopped, told, type Beat } from './scenae';
import { headOf } from './rivalState';
import { BENCHES, CENTURIO, HON, ROWS, SHOWS, TRIBES, type HonKind, type HonPick, type HonT, type Moves } from '../data/honos';
import { DECREES, LAWS } from '../data/laws';
import { honosMine, honosOf, keepHonos, type HonosState, type Side } from './honosState';
import { lawAvailable, makeDecreeMotion, makeLawMotion, openDebate, projectedVotes, resolveMotion } from './senate';
import { scheduleTrial, trialChance } from './courts';
import { imperialNames } from './factionNames';
import { chance, clamp, pick, rand, shuffle } from './rng';
import { addOpinion, addRelation, addYears, age, fullName, log, logWithVote, player, shortName, stat, yearLabel } from './util';
import { PRAENOMINA_M } from '../data/names';
import { FASTI } from '../data/fasti';
import { makePerson } from './newgame';
import { assignCommand } from './military';
import { fieldBar } from './oldAgeState';
import type { Tally } from './tally';
import * as fx from './effects';
import { whose as roman } from '../data/whose';

export const ERRANDS = 3, COUNT = 35, MOST = 18, DAY = 2;
const FACTIONS = ['optimates', 'populares', 'moderates'] as const;
const now = (s: GameState): number => s.stats.monthsPlayed;

// ——— who and what ———
function kindOf(s: GameState): HonKind | undefined {
  const o = player(s).currentOffice;
  if (o === 'tribune_plebs') return imperialNames(s) ? 'caesaris' : 'tribunus';
  if (o === 'aedile') return 'aedilis';
  return o === 'praetor' || (o === 'consul' && s.year < 284) ? (s.year >= 284 ? 'ludi' : 'praetor') : undefined;
}
/** The name of a man who was consul within a lifetime of his birth: the man against you is made up, and may not pass for the Nero of the Metaurus (R850). */
const consulsName = (p: Pick<Person, 'praenomen' | 'nomen' | 'cognomen' | 'birthYear'>): boolean => {
  const name = [p.praenomen, p.nomen, p.cognomen?.split(' ')[0]].filter(Boolean).join('|');
  for (let y = p.birthYear + 20; y <= p.birthYear + 75; y++) if (FASTI[y]?.some((x) => x.split('|').slice(0, p.cognomen ? 3 : 2).join('|') === name)) return true;
  return false;
};
const namesFor = (s: GameState, fam: { nomen: string; cognomen?: string }, taken: Set<string>): string[] => {
  const free = PRAENOMINA_M.filter((n) => !taken.has(n)).concat(taken.size > 12 ? PRAENOMINA_M : []), own = free.filter((n) => !consulsName({ praenomen: n, nomen: fam.nomen, cognomen: fam.cognomen, birthYear: s.year - 44 }));
  return own.length ? own : free;
};
function enemy(s: GameState): Person {
  const houses = Object.values(s.families).filter((f) => !f.isPlayer && f.id !== s.people[s.princepsId ?? '']?.familyId);
  const fam = s.families[s.sflags.inheritedFoe ?? ''] ?? houses.sort((a, b) => a.relation - b.relation || (a.id < b.id ? -1 : 1))[0];
  const fit = Object.values(s.people).filter((p) => p.familyId === fam.id && p.gender === 'm' && p.alive && !p.hist && !p.exiled && !p.currentOffice && p.senator && age(s, p) >= 36 && age(s, p) <= 58 && !consulsName(p));
  const taken = new Set(Object.values(s.people).filter((p) => p.nomen === fam.nomen).map((p) => p.praenomen));
  const one = fit[0] ?? makePerson(s, { familyId: fam.id, gender: 'm', birthYear: s.year - 44 - (s.year > 0 && s.year <= 44 ? 1 : 0), nomen: fam.nomen, cognomen: fam.cognomen, praenomen: pick(s, namesFor(s, fam, taken)), dignitas: Math.min(120, (headOf(s, fam)?.dignitas ?? 121) - 1), health: 88 });
  one.senator = true; one.health = Math.max(one.health, 85);
  // he speaks in the House, so he has held the office that lets a man speak there (R848)
  if (!one.offices.some((o) => ['quaestor', 'aedile', 'tribune_plebs', 'praetor', 'consul'].includes(o.office) && o.year < s.year)) one.offices.unshift({ office: 'quaestor', year: Math.min(addYears(one.birthYear, 31), addYears(s.year, -1)) });
  addOpinion(one, -45 - one.opinion, 'You counted the tiles on his roof');
  return one;
}
const parts = (k: HonKind): [string, number][] => (k === 'ludi' ? ROWS : k === 'caesaris' || k === 'praetor' ? BENCHES : TRIBES);
export const partsOf = (h: HonosState): [string, number][] => parts(h.kind);
export const tally = (h: HonosState, side: Side): number => partsOf(h).reduce((n, [, w], i) => n + (h.side[i] === side ? w : 0), 0);
function words(s: GameState, h: HonosState): HonT {
  const foe = s.people[h.foe], fr = s.people[h.friend], pc = player(s);
  return {
    f: foe ? shortName(foe) : 'your enemy', F: foe ? fullName(foe) : 'Your enemy', a: fr ? shortName(fr) : 'a friend',
    odds: (st, dc) => clamp(0.5 + (stat(pc, st) - dc) * 0.045, 0.2, 0.85),
    fee: (n) => (s.sflags.background === 'plebs' ? Math.round(n * 0.4) : n), out: h.kind === 'tribunus' && pc.currentOffice !== 'tribune_plebs',
  };
}

/** What he may put to the vote on the first day: three at most. */
export function billsOf(s: GameState): { id: string; say: string; what: string; start: number }[] {
  const old = honosOf(s), k = (old && old.phase !== 'over' ? old.kind : undefined) ?? kindOf(s);
  if (!k || k === 'ludi') return [];
  if (k === 'caesaris' || k === 'praetor') return [
    { id: 'd:buy_grain', say: 'Grain from Egypt, for the city.', what: 'unrest −6, the granaries +30', start: 4 },
    { id: 'd:games', say: 'Games for the people, at the treasury\'s cost.', what: 'unrest −4, your popularity +8', start: 3 },
  ];
  const WANT = ['lex_aqua', 'lex_viae', 'lex_agraria', 'lex_claudia', 'lex_frumentaria', 'lex_coloniae'];
  return WANT.filter((id) => lawAvailable(s, id).ok).slice(0, 3).map((id) => ({ id: `l:${id}`, say: `${LAWS[id].short}.`, what: LAWS[id].effectsText, start: LAWS[id].plebs >= 0.6 ? 4 : LAWS[id].plebs >= 0.35 ? 3 : 2 }));
}

/** The first morning: the enemy, the friend, and the count before anyone has moved. */
export function honosBegin(s: GameState): HonosState | undefined {
  const old = honosOf(s);
  if (old) return old;
  const kind = kindOf(s);
  if (!kind) return undefined;
  const foe = enemy(s), friend = (s.player.bonds ?? []).find((b) => s.people[b.pid]?.alive)?.pid ?? '';
  const wants = shuffle(s, ['word', 'word', 'word', 'word', 'purse', 'purse', 'purse', 'purse', 'favour', 'favour', 'favour', 'favour'] as HonosState['want']);
  const h: HonosState = { kind, foe: foe.id, friend, phase: 'count', bill: '', side: Array(12).fill(0), want: wants, marks: [], tried: [], held: [], left: ERRANDS, day: now(s) + DAY, power: 60, pro: 0, con: 0, step: 0, due: 0, cases: 0, end: '', mark: '', last: '' };
  keepHonos(s, h);
  return h;
}
/** He holds an office that can carry a law, with three months of it left, and nothing of the kind is running (R724). */
export function honosFree(s: GameState): boolean {
  const h = honosOf(s), k = kindOf(s);
  return !!k && k !== 'ludi' && (!h || h.phase === 'over' || !honosMine(s, h)) && s.month <= 8 && s.player.inRome && !player(s).exiled && !s.senate.motion && !lisHolds(s);
}
/** A law of his own in a later year of office: the same count, and it ends with the vote. */
export function honosAgain(s: GameState, foe: string): boolean {
  const kind = kindOf(s), old = honosOf(s);
  if (!kind || !honosFree(s) || !s.people[foe]) return false;
  const bill = billsOf(s)[0], was = honosLegacy(s), began = !!old && old.later !== 1 && s.player.generation === 1;
  if (!bill) return false;
  const want = shuffle(s, ['word', 'word', 'word', 'word', 'purse', 'purse', 'purse', 'purse', 'favour', 'favour', 'favour', 'favour'] as HonosState['want']);
  const h: HonosState = { kind, foe, friend: (s.player.bonds ?? []).find((b) => s.people[b.pid]?.alive)?.pid ?? '', phase: 'count', bill: bill.id, side: Array(12).fill(0), want, marks: [], tried: [], held: [], left: ERRANDS, day: now(s) + DAY, power: 60, pro: 0, con: 0, step: 0, due: 0, cases: 0, end: '', mark: '', last: '', later: began ? 2 : 1, was, who: s.playerId };
  deal(s, h, bill.start); keepHonos(s, h);
  return true;
}
const lisHolds = (s: GameState): boolean => s.pending.some((e) => e.eventId.startsWith('honos_'));
/** Dealt out when he has chosen: those who are for such a thing already, and those who are the enemy's. */
function deal(s: GameState, h: HonosState, mine: number): void {
  const order = shuffle(s, h.side.map((_x, i) => i)), list = partsOf(h);
  let want = mine * 2, his = 9;
  h.side = h.side.map(() => 0 as Side);
  for (const i of order) { const w = list[i][1]; if (want > 0) { h.side[i] = 1; want -= w; } else if (his > 0) { h.side[i] = -1; his -= w; } }
  mark(s, h);
}
/** Whom he will see next: the heaviest that are not his, as many as his standing allows. */
export const reach = (h: HonosState): number => (h.power >= 60 ? 3 : h.power >= 35 ? 2 : 1);
function mark(s: GameState, h: HonosState): void {
  const list = partsOf(h);
  h.marks = h.side.map((x, i) => ({ i, v: list[i][1] + (x === 1 ? 0.5 : 0) + rand(s) * 2 })).filter((x) => h.side[x.i] !== -1).sort((a, b) => b.v - a.v).slice(0, reach(h)).map((x) => x.i).sort((a, b) => a - b);
}

// ——— errands ———
export type Way = 'word' | 'purse' | 'favour' | 'guard' | 'expose' | 'witness' | 'buyoff';
export interface Errand { way: Way; name: string; p: number; cost: string; why?: string }
/** Each part that has been paid makes the next one dearer: they talk. */
const priceOf = (s: GameState, h: HonosState, w: number): number => Math.round(w * 150 * (1 + 0.6 * (h.paid ?? 0)) * (s.sflags.background === 'plebs' ? 0.35 : 1));
/** What can be done about one part of the count, with its chance and its price; `why` when it cannot. */
export function errandsFor(s: GameState, h: HonosState, i: number): Errand[] {
  const pc = player(s), w = partsOf(h)[i][1], his = h.side[i] === -1 ? -0.2 : 0, none = h.left <= 0 ? 'No errands left in this contest this month.' : h.tried.includes(i) ? 'You have been there this month.' : undefined;
  if (h.side[i] === 1) return [{ way: 'guard', name: 'Stand by them', p: 1, cost: 'he cannot turn them this month', why: none ?? (h.marks.includes(i) ? undefined : 'He is not working on them.') }];
  const is = (x: Way) => h.want[i] === x, pay = priceOf(s, h, w), inf = w * 2;
  const c = (x: number) => clamp(x + his, 0.05, 0.95);
  return [
    { way: 'word', name: 'Speak to them', p: c(0.14 + stat(pc, 'oratory') * 0.032 + (is('word') ? 0.22 : 0)), cost: 'costs nothing', why: none },
    { way: 'purse', name: 'Pay them', p: c(0.45 + (is('purse') ? 0.38 : 0)), cost: `${pay.toLocaleString('en-US')} denarii; 50%: he can use it in court`, why: none ?? (s.player.money < pay ? `It costs ${(pay).toLocaleString('en-US')} denarii, and you have not that much.` : undefined) },
    { way: 'favour', name: 'Call in a favour', p: c(0.28 + stat(pc, 'intrigue') * 0.028 + (is('favour') ? 0.27 : 0)), cost: `influence −${inf}`, why: none ?? (s.player.influence < inf ? `It takes ${inf} influence.` : undefined) },
  ];
}
/** The judge has not spoken yet. */
export const suitRuns = (s: GameState, h: HonosState): boolean => h.phase !== 'court' || (s.player.trial?.prosecutorId === h.foe && !h.end);
/** What can be done about the enemy himself. */
export function errandsAtFoe(s: GameState, h: HonosState): Errand[] {
  const pc = player(s), none = h.left <= 0 ? 'No errands left in this contest this month.' : undefined, pay = Math.round((s.sflags.background === 'plebs' ? 0.4 : 1) * 400);
  const expose: Errand = { way: 'expose', name: 'Tell Rome what he is', p: clamp(0.32 + stat(pc, 'intrigue') * 0.03, 0.1, 0.9), cost: `his standing −15; if it fails, your popularity −2`, why: none ?? (h.power <= 10 ? 'He has none left to lose.' : undefined) };
  if (h.phase === 'count') return [expose];
  return [
    { way: 'witness', name: 'Find a witness', p: clamp(0.15 + stat(pc, 'stewardship') * 0.03, 0.1, 0.8), cost: 'one thing more for you', why: none },
    { way: 'buyoff', name: 'Buy off one of his', p: 0.8, cost: `${pay} denarii: one thing less against you`, why: none ?? (!h.con ? 'He has nothing against you yet.' : s.player.money < pay ? `It costs ${(pay).toLocaleString('en-US')} denarii, and you have not that much.` : undefined) },
    expose,
  ];
}
/** One errand, done and answered: the odds are the ones shown. */
export function runErrand(s: GameState, way: Way, i = -1): boolean {
  const h = honosOf(s);
  if (!h || h.phase === 'over' || (h.phase === 'count' && !h.bill) || (h.phase === 'court' && !suitRuns(s, h))) return false;
  const e = (i >= 0 && h.phase === 'count' ? errandsFor(s, h, i) : i < 0 ? errandsAtFoe(s, h) : []).find((x) => x.way === way);
  if (!e || e.why) return false;
  const ok = e.p >= 1 || rand(s) < e.p, [name, w] = i >= 0 ? partsOf(h)[i] : ['', 0], foe = words(s, h).f, are = /^(The|Old|Back|Caesar)/.test(name) && !/^The (city|Subura)$/.test(name) ? 'are' : 'is';
  h.left--; h.ok = ok ? 1 : 0; h.lastAt = i;
  if (i >= 0) h.tried.push(i);
  if (way === 'guard') { h.held.push(i); h.last = `You stand by them. ${foe} will get nowhere there this month.`; }
  else if (way === 'expose') { if (ok) { h.power = Math.max(0, h.power - 15); h.last = `It is all over Rome. ${roman(foe)} standing −15.`; } else { fx.popularity(s, -2); h.last = 'Nobody believes it, coming from you. Popularity −2.'; } }
  else if (way === 'witness') { if (ok) h.pro++; h.last = ok ? 'The witness saw it, and will say so in court.' : 'The witness saw it, and will not say so in court.'; }
  else if (way === 'buyoff') { s.player.money -= Math.round((s.sflags.background === 'plebs' ? 0.4 : 1) * 400); if (ok) h.con--; h.last = ok ? 'He finds that he remembers nothing.' : 'He takes the money, and remembers it all.'; }
  else {
    if (way === 'purse') { s.player.money -= priceOf(s, h, w); h.paid = (h.paid ?? 0) + 1; if (rand(s) < 0.5) h.con++; }
    if (way === 'favour') s.player.influence -= w * 2;
    if (ok) h.side[i] = h.side[i] === -1 ? 0 : 1;
    h.last = ok ? (h.side[i] === 1 ? `${name} ${are} yours: ${w} more.` : `${name} ${are} no longer his, nor yours yet.`) : `${name}: they would not hear of it this month.`;
  }
  if (h.phase === 'count' && ok) fewer(h);
  keepHonos(s, h);
  sway(s, h); strengthen(s, h);
  return true;
}
/** His plans do not change within the month, but he has fewer hands if his standing has fallen. */
function fewer(h: HonosState): void { if (h.marks.length > reach(h)) h.marks = h.marks.slice(0, reach(h)); }
/** "Settle it quickly", and what friends do for a man who has not gone round himself: the plain choice each time. */
export function honosAuto(s: GameState): void {
  for (let n = 0; n < ERRANDS; n++) {
    const h = honosOf(s);
    if (!h || h.left <= 0 || h.phase === 'over') return;
    if (h.phase !== 'count') { if (!runErrand(s, 'witness')) return; continue; }
    const list = partsOf(h), all = h.side.flatMap((x, i) => errandsFor(s, h, i).filter((e) => !e.why && e.way !== 'purse').map((e) => ({ i, e, v: e.p * list[i][1] * (x === 1 ? 0.45 : x === -1 ? 0.6 : 1) })));
    const best = all.sort((a, b) => b.v - a.v || a.i - b.i)[0];
    if (!best || !runErrand(s, best.e.way, best.i)) return;
  }
}

// ——— the day ———
/** What the enemy is likely to turn when he makes his round: an open part in 65 cases of a hundred, one of yours in 50. */
const TURN_OPEN = 0.65, TURN_YOURS = 0.5;
const looming = (h: HonosState): number => h.marks.reduce((n, i) => n + (h.held.includes(i) || h.side[i] === -1 ? 0 : partsOf(h)[i][1] * (h.side[i] === 1 ? TURN_YOURS : TURN_OPEN)), 0);
const lead = (h: HonosState, after = false): number => (tally(h, 1) - tally(h, -1) - (after ? looming(h) : 0)) / COUNT;
/** The chance on the day, as the count stands; `after`: when the enemy has made the round he means to make. */
export function dayChance(h: HonosState, after = false): number {
  if (h.kind === 'tribunus' || h.kind === 'aedilis' || h.kind === 'ludi') return clamp(0.5 + lead(h, after) * 1.1, 0.05, 0.95);
  const z = lead(h, after) * 0.28 / 0.035;
  return clamp(1 / (1 + Math.exp(-1.7 * z)), 0.04, 0.96);
}
/** The same, once the motion is before the House: as the House stands, with all that was said and done there since. */
export function chanceNow(s: GameState, h: HonosState, after = false): number {
  const m = s.senate.motion;
  if (!m || m.id !== h.motion || m.route !== 'senate') return dayChance(h, after);
  const [y, n] = projectedVotes(s, m), z = (y / Math.max(1, y + n) - 0.5 - (after ? (looming(h) / COUNT) * 0.28 : 0)) / 0.035;
  return clamp(1 / (1 + Math.exp(-1.7 * z)), 0.04, 0.96);
}
/** The count goes into the motion before the House, or before the tribes: whatever the speeches add is added to it. */
function sway(s: GameState, h: HonosState): void {
  const m = s.senate.motion;
  if (!m || m.id !== h.motion) return;
  const to = 0.5 + lead(h) * 0.28, had = Number(m.params?.counted ?? NaN), p = (m.params ??= {});
  if (m.route === 'tribal') { p.canvass = Math.round(dayChance(h) * 100); return; }
  if (Number.isNaN(had)) for (let n = 0; n < 6; n++) { const [y, no] = projectedVotes(s, m), d = to - y / Math.max(1, y + no); for (const f of FACTIONS) m.support[f] = clamp(m.support[f] + d, 0.02, 0.98); }
  else for (const f of FACTIONS) m.support[f] = clamp(m.support[f] + to - had, 0.02, 0.98);
  p.counted = to;
}
function lay(s: GameState, h: HonosState): boolean {
  if (s.senate.motion) return false;
  const pc = player(s), [how, id] = h.bill.split(':');
  if (how === 'l' && !lawAvailable(s, id).ok) return false;
  const tribal = h.kind === 'tribunus' || h.kind === 'aedilis';
  const carrier = h.kind === 'aedilis' ? (s.magistrates.tribune_plebs ?? []).map((x) => s.people[x]).find((p) => p?.alive && !p.hist) : undefined;
  const m = how === 'l' ? makeLawMotion(s, id, carrier ?? pc, 'law', tribal ? 'tribal' : 'senate') : makeDecreeMotion(s, id, pc, {}, DECREES[id].name);
  m.clauses = undefined;
  if (carrier) m.params = { ...(m.params ?? {}), sponsor: s.playerId };
  m.playerStance = 'for';
  s.senate.motion = m;
  h.motion = m.id;
  sway(s, h);
  if (!tribal) openDebate(s, m);
  return true;
}
function decided(s: GameState, h: HonosState, won: boolean): void {
  const t = words(s, h), pc = player(s), what = nameOf(h);
  h.phase = 'after'; h.won = won ? 1 : 0; h.left = 1; h.motion = undefined; h.marks = []; h.tried = []; h.held = [];
  h.power = clamp(h.power + (won ? -20 : 10), 0, 100);
  h.due = now(s) + 2; h.last = '';
  const out = [won ? fx.dignitas(s, 6) : fx.dignitas(s, -4), won ? fx.popularity(s, 6) : fx.popularity(s, -4)];
  if (h.bill === 'd:games' && won) out.push(fx.popularity(s, 8));
  h.got = fx.join(...out); h.gotAt = now(s) + 1; h.called = undefined;
  if (h.later) Object.assign(h, { phase: 'over', mark: 'gone', left: 0 });
  const end = won ? `You have won, and ${t.f} has lost, before all Rome` : `${t.f} has beaten you before all Rome`, got = `${out.join(', ')}.`;
  logWithVote(s, h.bill.startsWith('l:') ? LAWS[h.bill.slice(2)].name : DECREES[h.bill.slice(2)]?.name ?? what, `${end}. ${got}`, won ? 'good' : 'bad', `${end}: ${what}. ${got}`);
  const told = `${yearLabel(s.year)}: ${shortName(pc)} ${won ? 'carried' : 'lost'} ${what}`, hh = s.player.houseHistory; if (hh[hh.length - 1] === `${told}.`) hh.pop();
  hh.push(`${told}, against ${t.f}.`);
}
/** A bill as a sentence names it: "the Lex Agraria". */
export const billWords = (bill: string): string => { const [how, id] = bill.split(':'); return how === 'l' ? `the ${LAWS[id].name}` : how === 'd' ? `the motion "${DECREES[id].name}"` : 'the day of the games'; };
const nameOf = (h: HonosState): string => billWords(h.bill);
export const billName = nameOf;

// ——— the months ———
/** Before the month's vote: the errands not run, and then what the enemy said he would do. */
export function honosTurn(s: GameState): void {
  let h = honosOf(s);
  if (!h || s.gameOver || h.phase === 'over' || !honosMine(s, h) || (h.phase === 'court' && !suitRuns(s, h))) return;
  if (h.phase === 'count' && h.bill) {
    honosAuto(s);
    h = honosOf(s)!;
    for (const i of h.marks) {
      if (h.held.includes(i) || h.side[i] === -1) continue;
      if (h.side[i] === 0 ? chance(s, TURN_OPEN) : chance(s, TURN_YOURS)) h.side[i] = h.side[i] === 1 ? 0 : -1;
    }
    keepHonos(s, h); sway(s, h);
  } else if (h.left > 0 && h.phase !== 'count') honosAuto(s);
}
const foeGone = (s: GameState, h: HonosState): boolean => { const p = s.people[h.foe]; return !p?.alive || !!p.exiled; };
const push = (s: GameState, id: string, h: HonosState): void => { s.pending.push({ eventId: id, ctx: { pid: h.foe } }); };
const free = (s: GameState): boolean => !s.pending.some((e) => e.eventId.startsWith('honos_') || EVENTS[e.eventId]?.arc) && s.pending.length < 2 && s.player.inRome && !player(s).exiled;
function strengthen(s: GameState, h: HonosState): void {
  const t = s.player.trial;
  if (h.phase === 'court' && t?.prosecutorId === h.foe && t.charge === 'civil') t.strength = strength(h);
}
const strength = (h: HonosState): number => clamp(Math.round(46 + h.con * 6 - h.pro * 6 + (h.power - 50) * 0.3), 8, 92);
/** The chance before the judge, as it stands. */
export function suitChance(s: GameState, h: HonosState): number {
  const had = s.player.trial;
  if (!had) s.player.trial = { id: 'honos', charge: 'civil', prosecutorId: h.foe, defendantId: s.playerId, month: 0, year: s.year, playerRole: 'defendant', strength: strength(h), prepared: 0, claim: '' };
  const p = trialChance(s, 'self');
  s.player.trial = had;
  return p;
}
/** After the month's vote: what was decided, what comes next, and the enemy's next plans. */
export function honosMonthly(s: GameState): void {
  const h = honosOf(s);
  if (!h) return;
  if (h.phase === 'over') { echo(s, h); return; }
  if (s.gameOver || !honosMine(s, h)) return;
  const at = now(s) + 1, t = words(s, h);
  if (foeGone(s, h)) {
    log(s, `${t.F} is ${s.people[h.foe]?.alive ? 'in exile' : 'dead'}, and your quarrel with him is over.`, 'event');
    Object.assign(h, { phase: 'over', end: 'pax', mark: 'gone', left: 0 }); keepHonos(s, h); return;
  }
  if (h.phase !== 'count' && player(s).exiled) { // nobody is sued at Rome who may not stand in it (R900)
    if (s.player.trial?.prosecutorId === h.foe && s.player.trial.charge === 'civil') s.player.trial = undefined;
    log(s, `${t.F} lets the suit against you drop: there is nobody in Rome to answer it.`, 'event');
    Object.assign(h, { phase: 'over', end: 'pax', mark: 'gone', left: 0 }); keepHonos(s, h); return;
  }
  h.left = h.phase === 'count' ? ERRANDS : 1; h.tried = []; h.held = []; h.last = '';
  if (h.phase === 'count') {
    if (!h.bill) { keepHonos(s, h); return; }
    const [how, id] = h.bill.split(':'), law = how === 'l' ? s.laws.find((l) => l.id === id) : undefined;
    if (law && !h.motion) { // it is law already
      if (law.proposerId === s.playerId) decided(s, h, true);
      else { log(s, `${billWords(h.bill).replace(/^the /, 'The ')} is law already, by another man's hand. There is nothing left to go round for.`, 'event'); Object.assign(h, { phase: 'over', end: 'pax', mark: 'gone', left: 0 }); }
      keepHonos(s, h); return;
    }
    if (h.kind === 'ludi') { if (at > h.day) push(s, 'honos_ludi', h); else mark(s, h); }
    else if (h.called && s.senate.motion?.id === h.motion) { callTribes(s, h); return; }
    else if (h.motion && s.senate.motion?.id !== h.motion) decided(s, h, !!(s.senate.history[0] && s.senate.history[0].passed));
    else {
      mark(s, h);
      if (!h.motion && at >= h.day && !lay(s, h)) { h.day = at + 1; if (at > 10) decided(s, h, false); }
    }
    keepHonos(s, h); return;
  }
  if (h.phase === 'after') {
    // he looks for something as well: the greater his standing, the sooner he finds it
    if (h.step > 0 && chance(s, h.power / 130)) { h.con++; h.last = `${t.f} has found one more man to speak against you.`; }
    if (h.step < 2 && at >= h.due && free(s) && (h.step === 0 || s.month + 1 >= (HON[h.kind].from ?? 0) || at > 14)) push(s, `honos_${h.step + 1}`, h);
    else if (h.step >= 2 && at >= h.due && !s.player.trial && s.player.inRome && !player(s).exiled) {
      scheduleTrial(s, { charge: 'civil', prosecutorId: h.foe, defendantId: s.playerId, playerRole: 'defendant', strength: strength(h), claim: HON[h.kind].claim });
      if (s.player.trial) { h.phase = 'court'; h.cases = s.stats.trialsWon; log(s, `${t.F} sues you, ${HON[h.kind].claim}.${player(s).currentOffice ? ' It will be heard when you lay down your office.' : ''}`, 'bad'); }
    }
  } else if (h.phase === 'court' && (s.player.trial?.prosecutorId !== h.foe)) {
    if (!h.end) h.end = s.stats.trialsWon > h.cases ? 'vici' : 'victus';
    if (free(s)) push(s, 'honos_end', h);
  }
  keepHonos(s, h); strengthen(s, h);
}
/** A praetor with a suit waiting draws no province till it has been heard: his lot is kept for him. */
export function honosKeepsLot(s: GameState): boolean {
  const h = honosOf(s);
  if (!h || h.phase === 'over' || !honosMine(s, h)) return false;
  s.flags.honosLot = 1;
  log(s, `Your year is over. ${words(s, h).F} is still at law with you, and the House keeps your province for you until it has been heard.`, 'event');
  return true;
}
/** The next time he stands for an office, they remember. */
function echo(s: GameState, h: HonosState): void {
  const v = h.end === 'vici' ? (h.mark === 'kind' ? 4 : 3) : h.end === 'victus' ? -2 : h.mark === 'gone' ? 0 : 1;
  if (!v || s.flags.honosEcho || !s.player.candidacy || s.player.generation !== 1) return;
  s.flags.honosEcho = 1;
  s.flags.honosVotes = v; s.flags.honosVotesYear = s.player.candidacy.year;
  log(s, `They have not forgotten your year in office, nor ${words(s, h).f}: ${v > 0 ? '+' : '−'}${Math.abs(v)} votes.`, v > 0 ? 'good' : 'bad');
}

// ——— the windows ———
const things = (n: number, w: string): string => `${Math.abs(n) === 1 ? 'one thing' : `${Math.abs(n)} things`} ${w}`;
const moved = (m?: Moves): string => [m?.pro ? things(m.pro, m.pro > 0 ? 'more for you' : 'less for you') : '', m?.con ? things(m.con, m.con > 0 ? 'more against you' : 'less against you') : '', m?.foe ? `his standing ${m.foe > 0 ? '+' : '−'}${Math.abs(m.foe)}` : '', m?.drop ? 'he lets the matter drop' : ''].filter(Boolean).join(', ');
function move(s: GameState, m?: Moves): void {
  const h = honosOf(s);
  if (!h || !m) return;
  h.pro += m.pro ?? 0; h.con = Math.max(0, h.con + (m.con ?? 0)); h.power = clamp(h.power + (m.foe ?? 0), 0, 100);
  if (m.drop) { h.phase = 'over'; h.end = 'pax'; h.left = 0; const p = s.people[h.foe]; if (p) addOpinion(p, 25, 'You two made it up'); }
  keepHonos(s, h);
}
const shown = (o: HonPick[]): HonPick[] => o.map((x) => ({ ...x, also: moved(x.m) || undefined, alsoBad: moved(x.bm) || undefined }));
const beatOf = (n: 1 | 2) => (s: GameState): Beat | undefined => {
  const h = honosOf(s);
  if (!h || h.phase !== 'after' || h.step !== n - 1) return undefined;
  const b = n === 1 ? HON[h.kind].first : HON[h.kind].second, t = words(s, h);
  return { text: b.text(t), opts: shown(b.opts(t)) };
};
const foeIn = (s: GameState): Person | undefined => s.people[honosOf(s)?.foe ?? ''];
const strike = (n: 1 | 2): EventDef => told({ id: `honos_${n}`, image: n === 1 ? '⚖' : '📜', title: (s) => { const h = honosOf(s); return h ? (n === 1 ? HON[h.kind].first : HON[h.kind].second).title : 'Your Year in Office'; } }, {
  acts: 1, who: foeIn, beat: beatOf(n),
  then: (s, _c, _i, x, out, ok) => {
    const p = x as HonPick, m = ok ? p.m : p.bm;
    const h = honosOf(s)!; h.step = n; h.due = now(s) + 2; keepHonos(s, h);
    move(s, m);
    const w = moved(m);
    return w ? `${out}${/\n\n/.test(out) ? ' ' : '\n\n'}${w.charAt(0).toUpperCase()}${w.slice(1)}.` : out;
  },
});

const intro: EventDef = {
  id: 'intro_honos', image: '🏛', title: (s) => ({ tribune_plebs: 'Tribune of the Plebs', aedile: 'Aedile of Rome', praetor: 'Praetor of Rome' }[player(s).currentOffice ?? ''] ?? 'In Office'),
  text: (s) => { const h = honosBegin(s); return h ? HON[h.kind].intro(words(s, h)) : 'Your year in office begins.'; },
  options: [0, 1, 2].map((i) => ({
    label: `Choice ${i + 1}`,
    labelFn: (s: GameState) => (honosBegin(s)?.kind === 'ludi' ? SHOWS[i].say : billsOf(s)[i]?.say ?? 'Begin the year.'),
    hint: (s: GameState) => ((honosOf(s)?.kind ?? kindOf(s)) === 'ludi' ? `${SHOWS[i].cost.toLocaleString('en-US')} denarii; about ${SHOWS[i].start * 2} benches of 35 for you to begin with` : billsOf(s)[i] ? `${billsOf(s)[i].what.replace(/\.$/, '')}; about ${billsOf(s)[i].start * 2} of the 35 tribes for you to begin with` : 'Costs 0 denarii'),
    hidden: (s: GameState) => { const h = honosBegin(s); return h?.kind === 'ludi' ? false : i > 0 && !billsOf(s)[i]; },
    blocked: (s: GameState) => (honosBegin(s)?.kind === 'ludi' && s.player.money < SHOWS[i].cost ? `You need ${SHOWS[i].cost.toLocaleString('en-US')} denarii.` : null),
    effect: (s: GameState) => {
      const h = honosBegin(s), b = billsOf(s)[i];
      if (!h || (h.kind !== 'ludi' && !b)) return 'Your year begins.';
      h.bill = h.kind === 'ludi' ? `g:${i}` : b.id;
      deal(s, h, h.kind === 'ludi' ? SHOWS[i].start : b.start);
      keepHonos(s, h);
      const f = words(s, h).f, paid = h.kind === 'ludi' ? ` ${stopped(SHOWS[i].then)} ${fx.money(s, -SHOWS[i].cost)}.` : '';
      return `You need ${MOST} of the 35. The count is on your page: three errands a month, and ${f} does his own.${paid}`;
    },
  })),
};
// ——— the vote itself (R724) ———
/** The tribes meet, and he stands there: the vote is taken in the scene, and not before it. Asked by engine/turn.ts at the end of
 *  the month of the vote. */
export function honosCalls(s: GameState): boolean {
  const h = honosOf(s), m = s.senate.motion;
  if (!h || !m || h.phase !== 'count' || h.motion !== m.id || !honosMine(s, h) || h.called || m.route !== 'tribal' || m.vetoed || m.params?.canvass === undefined || imperialNames(s) || !s.player.inRome) return false;
  h.called = 1; keepHonos(s, h);
  return true;
}
/** He votes for his own, unless he has said otherwise. */
export const honosVotes = (s: GameState): boolean => { const h = honosOf(s); return !!h && h.phase === 'count' && !!h.motion && s.senate.motion?.id === h.motion && honosMine(s, h); };
/** How wide a near thing is: so far on either side of the line, it hangs on the last tribe. */
const HANGS = 0.14;
/** The order of the lot, and how each part votes: `17 and 17` when it hangs, and otherwise until one side has eighteen. */
function callTribes(s: GameState, h: HonosState): void {
  const p = dayChance(h), r = rand(s), near = Math.min(HANGS, p, 1 - p), end = Math.abs(r - p) < near ? 'hangs' : r < p ? 'yes' : 'no';
  const list = partsOf(h), order = shuffle(s, list.map((_x, i) => i)), yes = h.side.map((x, i) => (x === 1 ? list[i][1] : x === -1 ? 0 : Math.round(list[i][1] * (0.3 + rand(s) * 0.4))));
  const want = end === 'hangs' ? 17 : end === 'yes' ? Math.max(18, Math.min(29, 18 + Math.round((p - r) * 10))) : Math.min(17, Math.max(6, 17 - Math.round((r - p) * 10)));
  const last = order[order.length - 1]; let sum = yes.reduce((a, x) => a + x, 0);
  if (end === 'hangs') { sum -= yes[last]; yes[last] = Math.min(yes[last], list[last][1] - 1); sum += yes[last]; } // one tribe of the last part is still to come
  for (let g = 0; g < 200 && sum !== want; g++) for (const pass of [0, 1, -1] as const) for (const i of order) { // the doubtful first, and then the rest
    const top = list[i][1] - (end === 'hangs' && i === last ? 1 : 0), side = h.side[i];
    if (pass === 0 ? side !== 0 : pass === 1 ? side !== (sum < want ? -1 : 1) : false) continue;
    if (sum < want && yes[i] < top) { yes[i]++; sum++; } else if (sum > want && yes[i] > 0) { yes[i]--; sum--; }
    if (sum === want) break;
  }
  keepHonos(s, h);
  s.pending.push({ eventId: 'honos_vote', ctx: { pid: h.foe, end, order: order.join('.'), yes: yes.join('.'), k: h.kind, law: nameOf(h), bill: h.bill } });
}
function settleVote(s: GameState, carried: boolean, tribes: number, against = 35 - tribes): string {
  const h = honosOf(s), m = s.senate.motion;
  if (!h || !m) return '';
  (m.params ??= {}).tribes = tribes; m.params.against = against; h.called = undefined; keepHonos(s, h);
  resolveMotion(s, 'for');
  decided(s, h, carried); h.gotAt = now(s); h.left = h.later ? 0 : 1; keepHonos(s, h);
  return h.got ?? '';
}
/** For and against when the herald stops: the tribes after the eighteenth are not called. */
const heard = (c: Record<string, string | number>): [number, number] => {
  const list = parts(c.k as HonKind), yes = String(c.yes).split('.').map(Number); let y = 0, n = 0;
  for (const i of String(c.order).split('.').map(Number)) { y += yes[i]; n += list[i][1] - yes[i]; if (y >= MOST || n >= MOST) break; }
  return [y, n];
};
const OVER = 'The vote did not go that way.';
const vote: EventDef = {
  id: 'honos_vote', image: '🗳',
  valid: (s) => { const h = honosOf(s); return !!h && !!h.called && s.senate.motion?.id === h.motion; },
  stage: (_s, c) => ({ kind: 'election', step: 1, of: 1, title: String(c.law).replace(/^the /, 'The '), them: [String(c.pid)], set: 'campus', place: 'The Forum' }),
  title: (_s, c) => (c.end === 'hangs' ? 'The Last Tribe' : c.end === 'yes' ? 'It Is Carried' : 'It Is Lost'),
  text: (s, c) => { const f = s.people[String(c.pid)], n = f ? shortName(f) : 'Your enemy'; return c.end === 'hangs' ? `One tribe is left. ${n} is already on the ropes, talking to them. You have time for one thing.` : c.end === 'yes' ? `That is more than half of the tribes. ${n} pulls his toga over his head and looks for the way out.` : `More than half of the tribes are against you. ${n} bows to you, very low, and all his friends laugh.`; },
  options: [
    { label: 'Call to them across the ropes.', hidden: (_s, c) => c.end !== 'hangs', blocked: (_s, c) => (c.end !== 'hangs' ? OVER : null), hint: (s) => `${Math.round(lastOdds(s, 'call') * 100)}%: the last tribe is yours, and the law`, effect: (s, c) => lastTribe(s, c, 'call', 'You use their fathers\' names') },
    { label: 'Send silver over the bridge.', hidden: (_s, c) => c.end !== 'hangs', blocked: (s, c) => (c.end !== 'hangs' ? OVER : s.player.money < silver(s) ? 'You have not the money.' : null), hint: (s) => `${Math.round(lastOdds(s, 'silver') * 100)}%: the last tribe is yours, and the law; −${silver(s).toLocaleString('en-US')} denarii, and your bribery may be remembered`, effect: (s, c) => { const paid = fx.money(s, -silver(s)); s.player.bribeRisk += 4; return fx.join(lastTribe(s, c, 'silver', 'It goes from hand to hand, down the line'), paid); } },
    { label: 'Stand still, and let them vote.', hidden: (_s, c) => c.end !== 'hangs', blocked: (_s, c) => (c.end !== 'hangs' ? OVER : null), hint: (s) => `${Math.round(lastOdds(s, 'still') * 100)}%: the last tribe is yours, and the law; dignitas +2 either way`, effect: (s, c) => fx.join(lastTribe(s, c, 'still', 'They look at you, and you look at nobody'), fx.dignitas(s, 2)) },
    { label: 'Let them carry you home.', hidden: (_s, c) => c.end !== 'yes', blocked: (_s, c) => (c.end !== 'yes' ? OVER : null), hint: () => 'Dignitas +6, popularity +6; stress −3', effect: (s, c) => fx.join('It is a long way round, by every tavern', settleVote(s, true, ...heard(c)), fx.stress(s, -3)) },
    { label: 'Look at him until he looks away.', hidden: (_s, c) => c.end !== 'yes', blocked: (_s, c) => (c.end !== 'yes' ? OVER : null), hint: () => 'Dignitas +6, popularity +6; influence +3', effect: (s, c) => fx.join('It takes him some time', settleVote(s, true, ...heard(c)), fx.influence(s, 3)) },
    { label: 'Go across, and give him your hand.', hidden: (_s, c) => c.end !== 'no', blocked: (_s, c) => (c.end !== 'no' ? OVER : null), hint: () => 'Dignitas −2, popularity −4', effect: (s, c) => fx.join('He had not thought that you would', settleVote(s, false, ...heard(c)), fx.dignitas(s, 2)) },
    { label: 'Go home by the back streets.', hidden: (_s, c) => c.end !== 'no', blocked: (_s, c) => (c.end !== 'no' ? OVER : null), hint: () => 'Dignitas −4, popularity −4; stress −4', effect: (s, c) => fx.join('Nobody asks you how it went', settleVote(s, false, ...heard(c)), fx.stress(s, -4)) },
  ],
};
const silver = (s: GameState): number => Math.round(clamp(s.player.money * 0.08, 60, 6000));
export const lastOdds = (s: GameState, way: 'call' | 'silver' | 'still'): number => (way === 'silver' ? 0.6 : way === 'still' ? 0.42 : clamp(0.26 + stat(player(s), 'oratory') * 0.03, 0.3, 0.75));
function lastTribe(s: GameState, c: Record<string, string | number>, way: 'call' | 'silver' | 'still', say: string): string {
  const ok = rand(s) < lastOdds(s, way); c.end = ok ? 'yes' : 'no';
  return fx.join(`${say}. ${ok ? 'The last tribe is for you: eighteen to seventeen' : 'The last tribe is for him: seventeen to eighteen'}`, settleVote(s, ok, ok ? 18 : 17));
}
/** The vote as it was called, for the count on the stage (engine/tally.ts). */
export function lawTally(s: GameState, eventId: string, c: Record<string, string | number>): Tally | undefined {
  if (eventId !== 'honos_vote') return undefined;
  const list = parts(c.k as HonKind), yes = String(c.yes).split('.').map(Number), order = String(c.order).split('.').map(Number), beats: Tally['beats'] = []; let y = 0, n = 0, up = 0, down = 0, even = 0;
  const f = s.people[String(c.pid)] ? shortName(s.people[String(c.pid)]) : 'He';
  for (const [at, i] of order.entries()) {
    const one = c.end === 'hangs' && at === order.length - 1 ? 1 : 0, all = list[i][1] - one, mine = Math.min(yes[i], all); y += mine; n += all - mine;
    beats.push({ name: list[i][0], n: all, yours: mine, his: all - mine, text: y >= 15 && n >= 15 ? 'Nobody in the Forum is sitting down now.' : mine * 2 > all ? [`Your people shout. ${f} does not look up.`, 'They come out of the pens with their arms in the air.', `Somebody has begun to sing. ${f} speaks to his clerk.`, 'Your people have it before the herald does.'][up++] ?? 'For you again.'
      : mine * 2 < all ? [`${f} counts them on his fingers.`, `${f}’s friends slap one another on the back.`, 'Your people have gone quiet.', `${f} looks across at you, and away.`][down++] ?? 'For him again.' : ['They split, and shout at one another.', 'Half of them go one way, and half the other.'][even++ % 2] });
    if (y >= MOST || n >= MOST) break;
  }
  return { unit: 'tribes', need: MOST, beats, end: c.end === 'no' ? 'near' : 'won', rival: String(c.pid), law: 1 };
}

/** The games of the late empire: the count of the rows is the day itself, and there is one last thing to try. */
const ludi: EventDef = told({ id: 'honos_ludi', image: '🏟', title: () => 'Your Day', valid: (s) => honosOf(s)?.phase === 'count' }, {
  acts: 1, who: foeIn,
  beat: (s) => {
    const h = honosOf(s);
    if (!h || h.kind !== 'ludi') return undefined;
    const p = dayChance(h), t = words(s, h), up = (x: number) => clamp(p + x, 0.05, 0.95), g = { also: 'the day is yours', alsoBad: 'the day is his' };
    return { text: `${tally(h, 1)} parts in 35 of the Circus are shouting for you, and ${tally(h, -1)} against. ${t.F} has a seat where you can see him. The gates are down, and they are looking at your hand.`,
      opts: [
        { say: 'Drop the cloth.', p, then: 'They run, and the whole Circus is on its feet, and stays there', bad: 'It begins with one whistle, high up. Then it comes down the rows', ...g },
        { say: 'Throw silver to the rows that are his.', p: up(0.15), then: 'They scramble for it, and then they sing for you', bad: 'They pocket it, and go on whistling', g: { money: -1000 }, bg: { money: -1000 }, ...g },
        { say: 'Go down on the sand, and ask them.', p: clamp(0.2 + stat(player(s), 'oratory') * 0.045 + lead(h) * 0.4, 0.05, 0.95), then: 'It is so odd a thing to do that they fall silent, and then they like it', bad: 'They want horses. They tell you so', g: { dignitas: 5 }, bg: { dignitas: -5 }, ...g },
      ] };
  },
  then: (s, _c, _i, _x, _out, ok) => { const h = honosOf(s)!; decided(s, h, ok); keepHonos(s, h); },
});
const end: EventDef = told({ id: 'honos_end', image: '🏺', title: (s) => (honosOf(s)?.end === 'vici' ? 'He Steps Aside' : 'What It Cost'), valid: (s) => { const h = honosOf(s); return h?.phase === 'court' && !!h.end; } }, {
  acts: 1, who: foeIn,
  beat: (s) => {
    const h = honosOf(s);
    if (!h?.end) return undefined;
    const t = words(s, h), won = h.end === 'vici';
    return { text: won ? HON[h.kind].vici(t) : HON[h.kind].victus(t), opts: won
      ? [{ say: 'Give him your hand.', then: 'He takes it. It surprises you both', g: { op: 35, dignitas: 3, bent: 'kind' }, k: 'kind' }, { say: 'Walk on.', then: 'He stands there for some time. People see it', g: { influence: 8, bent: 'hard' }, k: 'hard' }]
      : [{ say: 'Laugh with him, and let it go.', then: 'He had not expected that', g: { op: 20, stress: -6 }, k: 'kind' }, { say: 'Remember it.', then: 'You write down the sum, and the day', g: { influence: 6, stress: 3, bent: 'hard' }, k: 'hard' }] };
  },
  then: (s, _c, _i, x) => {
    const h = honosOf(s)!; Object.assign(h, { phase: 'over', mark: x.k ?? '', left: 0 }); keepHonos(s, h);
    if (s.flags.honosLot) { delete s.flags.honosLot; if (!s.player.command && !fieldBar(s)) assignCommand(s, 'praetor'); }
    const p = s.people[h.foe]; if (p) addRelation(s, p.familyId, x.k === 'kind' ? 15 : -5);
    s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} ${h.end === 'vici' ? 'won' : 'lost'} the suit that ${words(s, h).f} brought against him.`);
  },
});

const centurio: EventDef = told({ id: 'intro_centurio', image: '🛡', title: () => 'The Vine-Stick', valid: (s) => !!s.player.soldier }, {
  acts: 1,
  beat: (s) => {
    const sol = s.player.soldier;
    if (!sol) return undefined;
    return { text: CENTURIO.text(sol.unit === 'auxilia' ? 'cohort' : 'legion', sol.comrades[0]?.split(' ')[0] ?? 'Rufus'), opts: [
      { say: 'Drill them until dark, and drill with them.', then: 'You are as tired as they are, and they have seen it', g: { bond: 8, health: -2 } },
      { say: 'Hit the first man who is slow.', then: 'After that nobody is slow', g: { regard: 8, bond: -5 } },
      { say: 'Buy the wine tonight.', then: 'They sing about you. It is not a polite song', g: { money: -60, bond: 10, regard: -3 } },
    ] };
  },
});
Object.assign(EVENTS, { honos_vote: vote, intro_honos: intro, honos_1: strike(1), honos_2: strike(2), honos_ludi: ludi, honos_end: end, intro_centurio: centurio });

/** The last page of his life (engine/legacyLines.ts). */
export function honosLegacy(s: GameState): string | undefined {
  const h = honosOf(s);
  if (h?.later) return h.was;
  if (!h || h.phase !== 'over' || h.won === undefined) return undefined;
  return `In his first great office he ${h.won ? 'carried' : 'lost'} ${nameOf(h)}, and ${h.end === 'vici' ? 'beat' : h.end === 'victus' ? 'lost to' : 'made his peace with'} ${words(s, h).f}.`;
}
