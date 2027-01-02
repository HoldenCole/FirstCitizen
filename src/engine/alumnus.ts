// The people who bring him up (R889): a day with one of them is three moments, and in each he chooses how to be. Every one of them likes
// two ways and cannot bear a third, and that is found out by trying and then shown. A day brings them nearer, and at 30, 60 and 90 each
// does something for him that lasts. A boy with nobody can be taken under a man's wing, and a boy whom people have noticed can be
// taken into a great house, live there, and be given its name. The words are data/alumnus.ts. What it keeps is GameState.alumnus.
import { BLAMED, OWNS_UP, DAYS, HOUSE_ASKS, LAST_OF_HIM, MAN_NOW, MANNER, MANNERS, MET, TUTORS, TUTOR_KEYS, WING_ASKS, WINGS, type Day, type Kind, type Manner, type TutorKind, type Way, type WingKind } from '../data/alumnus';
import type { HomeBeat, HomePick } from '../data/origines';
import { alOf, housed, SLOTS, type Alumnus, type Bond, type Play, type Slot } from './alumnusState';
import { friendForLife, playmates } from './childhood';
import { friendsOf, guardianOf, isWard } from './childState';
import * as fx from './effects';
import { EVENTS } from './events';
import { lot, NAMES } from './origoState';
import { points, PUSH } from './puncta';
import { isChristian } from './religionState';
import { ritesBanned } from './riteLaw';
import { clamp, pick } from './rng';
import { told } from './scenae';
import { asker, palOf } from './solus';
import { orphanBoy, payerOf } from './solusState';
import { onThrone } from './whoNow';
import type { GameState, Person, StatKey } from './types';
import { addOpinion, addRelation, age, fullName, log, player, shortName } from './util';
import { andList } from './valetudoState';
import { monthsFor } from '../data/world';
import { leanTo } from './vocatio';
import { ROADS } from '../data/vocatio';

const me = (s: GameState): number => age(s, player(s));
const now = (s: GameState): number => s.year * 12 + s.month;
/** A day with the same man comes round every fourth month, and so does asking him for something (R891: each counts from its own last time). */
export const GAP = 4;
const since = (s: GameState, at: number | undefined): number => (at === undefined || now(s) < at ? GAP : now(s) - at); // what a save from before R891 has here is no month, and long ago
const again = (s: GameState, at: number | undefined): string | undefined => { const left = GAP - since(s, at); return left <= 0 ? undefined : left === 1 ? 'next month' : `in ${monthsFor(s.year)[(s.month + left) % 12]}`; };
export const STEPS = [30, 60, 90] as const;
/** What a day costs, in days' work (one is two points); a boy who sweeps for his lessons gives a point more. */
export const DAY = 1, MEET = 0.5, ASK = 0.5;
export const dayCost = (s: GameState, k: Slot): number => DAY + (k === 't' && alOf(s)?.pays === 'work' ? 0.5 : 0);
export const WAGE = 10;
/** What a great house looks for in a boy whom it does not owe anything. */
export const NOTED = { seen: 50, wing: 50, skill: 10 }, HOUSE_LAST = 12;
/** How hard it is to please them: it grows with him. */
const TASTE = 0.18, BOLD = 0.17;
const known = (s: GameState): boolean => isWard(s) && !onThrone(s) && !s.gameOver && player(s).alive && !player(s).exiled;
/** Can he spend days with them now? */
export const among = (s: GameState): boolean => known(s) && s.player.inRome && !s.player.aide && me(s) >= 7;
const ready = (s: GameState): Alumnus => { if (s.alumnus?.who !== s.playerId) s.alumnus = { who: s.playerId, b: {}, known: {}, seen: [], ups: {} }; return s.alumnus!; };

// ——— what they are like ———
/** Two ways that he likes, and one that he cannot bear: always the same for the same man. */
const keyOf = (b: Pick<Bond, 'n' | 'id'>): string => b.id ?? b.n;
export function tasteOf(s: GameState, b: Pick<Bond, 'n' | 'id'>): { likes: Manner[]; not: Manner } {
  const left = [...MANNERS], take = (w: string): Manner => left.splice(lot(s.seed, `al:${w}:${keyOf(b)}`) % left.length, 1)[0];
  return { likes: [take('a'), take('b')], not: take('c') };
}
const taste = (s: GameState, b: Bond, m: Manner): number => { const t = tasteOf(s, b); return t.likes.includes(m) ? 1 : t.not === m ? -1 : 0; };
export const learnt = (s: GameState, b: Bond): Manner[] => alOf(s)?.known[keyOf(b)] ?? [];
/** What he has found out, said. */
export const tasteSays = (s: GameState, b: Bond): string[] => [...learnt(s, b)].sort((x, y) => taste(s, b, y) - taste(s, b, x)).map((m) => { const t = taste(s, b, m); return t > 0 ? MANNER[m].likes : t < 0 ? MANNER[m].not : ''; }).filter(Boolean);
const raw = (s: GameState, w: Way): number => fx.checkChance(s, MANNER[w.m].k, 3 + (me(s) - 7) * 0.6) - (w.bold ? BOLD : 0);
const odds = (s: GameState, b: Bond, w: Way): number => clamp(raw(s, w) + taste(s, b, w.m) * TASTE, 0.05, 0.95);
/** The odds as he can know them: what he has not tried on this man is a guess. */
export const seemOdds = (s: GameState, b: Bond, w: Way): { p: number; sure: boolean } => { const sure = learnt(s, b).includes(w.m); return { p: sure ? odds(s, b, w) : clamp(raw(s, w), 0.05, 0.95), sure }; };

// ——— who they are ———
export const bondOf = (s: GameState, k: Slot): Bond | undefined => alOf(s)?.b[k];
export const personIn = (s: GameState, b: Bond | undefined): Person | undefined => { const p = s.people[b?.id ?? '']; return p?.alive ? p : undefined; };
const nameFor = (p: Person): string => p.cognomen ?? p.nomen;
const put = (t: string, b: Bond): string => t.replace(/\{n\}/g, b.n).replace(/(^|[.?!"] )your guardian/g, '$1Your guardian');
/** The people whom he has now: the dead and the banished are gone, and a new guardian is a new man. */
export function sync(s: GameState): void {
  if (!known(s)) return;
  const a = ready(s), pc = player(s);
  if (a.home !== undefined) { // the master of the house is dead: his heir is the master of it
    const h = s.people[a.b.g?.id ?? ''], next = h?.alive && !h.exiled ? h : s.people[s.families[a.fam ?? '']?.headId ?? ''];
    if (next?.alive && !next.exiled && next.gender === 'm' && age(s, next) >= 18) {
      s.sflags.guardian = s.sflags.solHost = s.sflags.solPays = next.id;
      if (a.b.g && a.b.g.id !== next.id) { a.b.g = { n: nameFor(next), id: next.id, k: 'house', b: Math.max(10, a.b.g.b - 15), step: a.b.g.step }; log(s, `${shortName(next)} is master of the house now, and you may stay.`, 'family'); }
    } else { delete a.home; delete a.fam; }
  }
  const g = guardianOf(s);
  if (!g?.alive || g.exiled) delete a.b.g;
  else if (a.b.g?.id !== g.id) a.b.g = { n: nameFor(g), id: g.id, k: 'guardian', b: 10, step: 0 };
  for (const k of ['p0', 'p1'] as const) { const b = a.b[k]; if (b && (!personIn(s, b) || s.people[b.id!].exiled)) delete a.b[k]; }
  if (!a.b.p0) { const f = friendsOf(s).find((p) => p.gender === 'm' && !p.exiled && p.id !== a.b.p1?.id && p.familyId !== pc.familyId); if (f) a.b.p0 = { n: nameFor(f), id: f.id, k: 'peer', b: 60, step: 2 }; }
}
export const whoIs = (s: GameState, k: Slot): string => { const b = bondOf(s, k)!; return b.k === 'house' ? 'you live in his house' : b.k === 'guardian' ? 'your guardian' : b.k === 'peer' ? `${(s.player.friends ?? []).includes(b.id!) ? 'your friend' : 'a boy of your age'}, ${age(s, s.people[b.id!])}` : k === 't' ? TUTORS[b.k as TutorKind].who : WINGS[b.k as WingKind].who; };
/** What he does for him at each of the three. */
export function stepSays(s: GameState, k: Slot, n = bondOf(s, k)?.step ?? 0): string | undefined {
  const b = bondOf(s, k); if (!b || n > 2) return undefined;
  const d = b.k === 'house' ? ['gives you a room of your own, and a place at his table', 'has you taught with his own: +1 Learning, +1 Oratory', 'means to give you his name, when you are a man']
    : b.k === 'guardian' ? ['shows you how your money is kept: +1 Stewardship', 'keeps your accounts honestly, whatever he did before', 'gives you his word to speak for you: +5 influence, +3 dignitas']
      : b.k === 'peer' ? [s.people[b.id!]?.familyId === alOf(s)?.fam ? 'takes your part in the house: +5 with his people' : 'has you to his house: +5 with his people', 'is your friend for life', 'swears to it: +8 with his people, +2 influence']
        : k === 't' ? Array.from({ length: 3 }, (_, i) => `${['has something to show for you', 'teaches you what he keeps for the good ones', 'has nothing left to teach you'][i]}: +1 ${NAMES[TUTORS[b.k as TutorKind].k]}`) : [`shows you how it is done: +1 ${NAMES[WINGS[b.k as WingKind].k]}`, WINGS[b.k as WingKind].gift, `${WINGS[b.k as WingKind].opens}, when you are a man: +1 ${NAMES[WINGS[b.k as WingKind].k]} now`];
  return d[n];
}
function step(s: GameState, k: Slot, n: number): string[] {
  const b = bondOf(s, k)!, p = personIn(s, b), says = `${b.n} ${stepSays(s, k, n)!.replace(/: \+.*$/, '')}`;
  if (k === 't') { const t = TUTORS[b.k as TutorKind]; leanTo(s, t.lean, 1); return [says, fx.improve(s, t.k)]; }
  if (k === 'w') {
    const w = WINGS[b.k as WingKind]; leanTo(s, w.road, 2);
    if (n !== 1) return [says, fx.improve(s, w.k)];
    return [says, ...(['money', 'popularity', 'influence', 'health', 'stress'] as const).filter((x) => w.gives[x]).map((x) => fx[x](s, w.gives[x]!))];
  }
  if (b.k === 'house') return n === 0 ? [says, fx.stress(s, -10), fx.health(s, 4), fx.dignitas(s, 2)] : n === 1 ? [says, fx.improve(s, 'learning'), fx.improve(s, 'oratory')] : [says, fx.dignitas(s, 3)];
  if (b.k === 'guardian') {
    if (n === 1) s.flags.guardianHonesty = Math.max(75, s.flags.guardianHonesty ?? 60);
    return n === 0 ? [says, fx.improve(s, 'stewardship')] : n === 1 ? [says] : [says, fx.influence(s, 5), fx.dignitas(s, 3)];
  }
  if (!p) return [];
  if (n === 0) { addRelation(s, p.familyId, 5); return [says, '+5 with his people']; }
  if (n === 1) { addOpinion(p, 8, 'The days that you had as boys'); return friendForLife(s, p) ? [says, '+8 with his people'] : [says, fx.influence(s, 1)]; }
  addOpinion(p, 15, 'You swore it, as boys'); addRelation(s, p.familyId, 8); return [says, '+8 with his people', fx.influence(s, 2)];
}
/** Nearer, or further off; and what comes of it. */
function nearer(s: GameState, k: Slot, n: number): string[] {
  const b = bondOf(s, k); if (!b) return [];
  const was = b.b, out: string[] = []; b.b = clamp(was + n, 0, 100);
  if (b.b !== was) out.push(`${b.n} ${b.b > was ? '+' : '−'}${Math.abs(b.b - was)}`);
  const p = personIn(s, b); if (p) addOpinion(p, Math.round(n / 4), 'The days that you had as a boy');
  while (b.step < 3 && b.b >= STEPS[b.step]) { const at = b.step++; out.push(...step(s, k, at).filter(Boolean)); }
  return out;
}

// ——— a day ———
const BY_ID = new Map(DAYS.map((d) => [d.id, d]));
export const dayOf = (p: Play): Day => BY_ID.get(p.id)!;
export function dayShut(s: GameState, k: Slot): string | undefined {
  const b = bondOf(s, k), c = dayCost(s, k); if (!b || !among(s)) return 'Not now.';
  return s.pending.length ? 'Something waits for your answer first.' : again(s, b.at) ? `You have had a day with him. The next is ${again(s, b.at)}.` : s.player.actionsLeft < c ? `It takes ${points(c)} points, and you have ${points(s.player.actionsLeft)}.` : undefined;
}
/** One that they have not had, or else the one that is longest ago. */
function choose(s: GameState, b: Bond): Day {
  const a = ready(s), p = personIn(s, b), fits = DAYS.filter((d) => d.who.includes(b.k) && me(s) >= (d.from ?? 0) && (d.id !== 'p_dinner' || !!s.people[p?.fatherId ?? '']?.alive));
  const fresh = fits.filter((d) => !a.seen.includes(d.id)); return fresh.length ? pick(s, fresh) : [...fits].sort((x, y) => a.seen.lastIndexOf(x.id) - a.seen.lastIndexOf(y.id))[0];
}
export function goWith(s: GameState, k: Slot): Play | undefined {
  if (dayShut(s, k)) return undefined;
  const a = ready(s), b = a.b[k]!, d = choose(s, b); s.player.actionsLeft -= dayCost(s, k); b.at = now(s); delete b.said; delete b.f;
  a.seen = [...a.seen.filter((x) => x !== d.id), d.id]; return (a.day = { slot: k, id: d.id, i: 0, score: 0, went: [] });
}
export const momentOf = (p: Play) => dayOf(p).moments[Math.min(2, p.i)];
export const textOf = (s: GameState, p: Play, t: string): string => put(t, bondOf(s, p.slot)!);
/** He is with him so: `by` is how much more he puts into it. */
export function be(s: GameState, i: number, by = 0): void {
  const a = alOf(s), p = a?.day, b = p && a.b[p.slot]; if (!a || !p || !b || p.over) return;
  const m = momentOf(p), w = m.ways[i]; if (!w) return;
  by = Math.min(by, Math.floor(s.player.actionsLeft)); s.player.actionsLeft -= by;
  const ok = fx.roll(s, fx.withPush(by * PUSH, () => odds(s, b, w))); if (!learnt(s, b).includes(w.m)) (a.known[keyOf(b)] ??= []).push(w.m);
  p.score += ok ? (w.bold ? 2 : 1) : -1; p.went.push(ok ? (w.bold ? 2 : 1) : -1); p.good = ok; p.said = put(ok ? w.good : m.bad, b); if (ok && (!p.best || w.bold)) p.best = w.m;
  if (++p.i < 3) return;
  const well = p.score >= 4, f = nearer(s, p.slot, p.score <= 0 ? -2 : 3 + p.score * 3), k: StatKey = MANNER[p.best ?? w.m].k;
  if (well && (a.ups[k] ?? 0) < 2) { a.ups[k] = (a.ups[k] ?? 0) + 1; f.push(fx.improve(s, k)); } else f.push(fx.stress(s, p.score <= 0 ? 2 : well ? -5 : -2));
  p.over = 1; p.f = b.f = f.filter(Boolean); b.said = `${put(dayOf(p).title, b)}: ${howSays(p.score)}.`;
}
export const howSays = (n: number): string => (n >= 5 ? 'a day that you will both remember' : n >= 3 ? 'a very good day' : n >= 1 ? 'it went well enough' : 'not a good day');
export const closeDay = (s: GameState): void => { const a = alOf(s); if (a?.day?.over) delete a.day; };

// ——— what he can ask for ———
export interface Ask { id: 'coin' | 'tutor' | 'books' | 'leave'; say: string; p?: number; gives: string }
export function asksOf(s: GameState): Ask[] {
  const a = alOf(s), g = a?.b.g; if (!a || !g || !among(s)) return [];
  const p = (base: number, per: number): number => clamp(base + g.b * per + fx.pushed(), 0.05, 0.95), out: Ask[] = [{ id: 'coin', say: 'Ask for a little money', p: p(0.45, 0.005), gives: `+${20 + Math.round(g.b / 2)} denarii; if not, he thinks a little less of you` }];
  if (!a.b.t && !a.pick) out.push({ id: 'tutor', say: 'Ask for a teacher of your own', p: p(0.4, 0.006), gives: 'he pays, and you choose who' });
  if (g.k === 'guardian' && !a.books && g.b >= 30 && !orphanBoy(s)) out.push({ id: 'books', say: 'Ask to see what he has spent', p: p(0.35, 0.005), gives: 'if he has taken anything, half of it comes back, and he stops' });
  if (g.b >= 60 && (a.leave === undefined || now(s) - a.leave >= 12)) out.push({ id: 'leave', say: 'Ask for some days to yourself', gives: '+4 action points, once a year' });
  return out;
}
export const askShut = (s: GameState, x: Ask): string | undefined => { const g = bondOf(s, 'g'); return s.pending.length ? 'Something waits for your answer first.' : again(s, g?.asked) ? `You have asked him for something. You can again ${again(s, g?.asked)}.` : doubted(s) ? `He thinks that you took the cup. Win ${doubted(s)!.n} over, and he will own up.` : x.id !== 'leave' && s.player.actionsLeft < ASK ? 'It takes 1 point, and you have none.' : undefined; };
export function askHim(s: GameState, id: Ask['id'], by = 0): void {
  const x = asksOf(s).find((q) => q.id === id), a = alOf(s), g = a?.b.g; if (!x || !a || !g || askShut(s, x)) return;
  if (id !== 'leave') s.player.actionsLeft -= ASK;
  by = Math.min(by, Math.floor(s.player.actionsLeft)); s.player.actionsLeft -= by; g.asked = now(s); delete g.f;
  const ok = x.p === undefined || fx.roll(s, Math.min(0.95, x.p + by * PUSH));
  if (!ok) { g.said = { coin: 'He asks what you did with the last of it.', tutor: 'He says that the school was good enough for him.', books: 'He says that they are with the clerk. He is very busy with a pen.', leave: '' }[id]; g.f = nearer(s, 'g', -2); return; }
  if (id === 'coin') { g.said = 'He finds it in his sleeve, as if it were a surprise to him.'; g.f = [fx.money(s, 20 + Math.round(g.b / 2))]; }
  else if (id === 'tutor') { a.pick = 1; a.pays = 'him'; g.said = 'He grumbles about the cost, and asks whom you had in mind.'; }
  else if (id === 'leave') { a.leave = now(s); s.player.actionsLeft += 2; g.said = '"Go on, then," says he. "Be back before I notice."'; g.f = ['+4 action points']; }
  else {
    a.books = 1; const took = s.flags.guardianFound ? 0 : Math.round(s.flags.guardianSkim ?? 0);
    if (took >= 20) { s.flags.guardianSkim = Math.ceil(took / 2); s.flags.guardianHonesty = Math.max(70, s.flags.guardianHonesty ?? 60); g.said = 'He turns the page for you, and stops, and looks at it. There has been a mistake, he says. He has gone red.'; g.f = [fx.money(s, Math.floor(took / 2))]; }
    else { s.flags.guardianHonesty = Math.max(70, s.flags.guardianHonesty ?? 60); g.said = 'It is all there, to the last coin. He watches you find that out.'; g.f = nearer(s, 'g', 4); }
  }
}
/** Without anybody to ask: he pays the man himself, or sweeps for him. */
export const canHire = (s: GameState): { self?: string; work: boolean } | undefined => { const a = alOf(s); return !a || a.b.t || a.pick || !among(s) ? undefined : { self: s.player.money < WAGE * 4 ? `It is ${WAGE} denarii a month, and you need ${WAGE * 4} to begin.` : undefined, work: orphanBoy(s) && !a.b.g }; };
export function hire(s: GameState, how: 'self' | 'work'): void { const c = canHire(s), a = alOf(s); if (!c || !a || (how === 'self' ? c.self : !c.work)) return; a.pick = 1; a.pays = how; }
export function takeTutor(s: GameState, k: TutorKind): void {
  const a = alOf(s); if (!a?.pick || a.b.t) return; const t = TUTORS[k], n = t.names[lot(s.seed, `tutor:${k}`) % t.names.length];
  delete a.pick; a.b.t = { n, k, b: 8, step: 0, said: `${n} looks you up and down, and sighs, and begins.` };
}
/** He may have another, when he has done with this one. */
export function leaveTutor(s: GameState): void { const a = alOf(s); if (a) { delete a.b.t; delete a.pays; } }

export const meetShut = (s: GameState): string | undefined => { const a = alOf(s); return !a || !among(s) ? 'Not now.' : s.pending.length ? 'Something waits for your answer first.' : again(s, a.met) ? `You have looked for somebody. You can again ${again(s, a.met)}.` : s.player.actionsLeft < MEET ? 'It takes 1 point, and you have none.' : undefined; };
export const roomFor = (s: GameState): 'p0' | 'p1' | undefined => { const a = alOf(s); return !a ? undefined : !a.b.p0 ? 'p0' : !a.b.p1 ? 'p1' : undefined; };
export function meetBoy(s: GameState): Bond | undefined {
  const a = alOf(s), k = roomFor(s); if (!a || !k || meetShut(s)) return undefined;
  const had = [a.b.p0?.id, a.b.p1?.id, a.b.g?.id], boys = playmates(s).filter((p) => !had.includes(p.id) && !p.exiled).slice(0, 8); a.met = now(s);
  if (!boys.length) return undefined;
  s.player.actionsLeft -= MEET; const p = pick(s, boys), b: Bond = { n: Object.values(a.b).some((x) => x?.n === nameFor(p)) ? p.praenomen : nameFor(p), id: p.id, k: 'peer', b: 12, step: 0 };
  b.said = put(pick(s, MET), b); addOpinion(p, 4, 'How you met'); return (a.b[k] = b);
}

// ——— the offers ———
type Ctx = Record<string, string | number>;
type Scene = { title: string; beat: HomeBeat };
const wingName = (s: GameState, k: WingKind): string => WINGS[k].names[lot(s.seed, `wing:${k}`) % WINGS[k].names.length];
const faithful = (s: GameState): boolean => isChristian(s);
/** The two who have seen something in him: by what he is best at. */
export function wingsFor(s: GameState): WingKind[] {
  const st = player(s).stats, all = (Object.keys(WINGS) as WingKind[]).filter((k) => (k === 'church' ? faithful(s) : k !== 'gods' || (!faithful(s) && !ritesBanned(s))));
  return all.sort((a, b) => st[WINGS[b].k] - st[WINGS[a].k] || lot(s.seed, a) - lot(s.seed, b)).slice(0, 2);
}
export function scene(id: string, image: string, get: (s: GameState, c: Ctx) => Scene | undefined, who: (s: GameState, c: Ctx) => Person | undefined, then: (s: GameState, k: string, ok: boolean, c: Ctx) => string | void): void {
  const full = (s: GameState, c: Ctx): Scene | undefined => { const x = get(s, c); return x && { ...x, beat: { text: x.beat.text, opts: x.beat.opts.map((o: HomePick) => ({ ...o, also: [o.also, o.up ? `${NAMES[o.up]} +1` : ''].filter(Boolean).join(', ') || undefined })) } }; };
  EVENTS[id] = told({ id, image, title: (s, c) => full(s, c)?.title ?? '' }, { beat: (s, c) => full(s, c)?.beat, who, acts: 1, most: 4, then: (s, c, i, x, out, ok) => {
    const up = full(s, c)?.beat.opts[i]?.up, plus = up && ok ? fx.improve(s, up) : '', more = then(s, x.k ?? '', ok, c);
    return [out, [plus ? `${plus}.` : '', more || ''].filter(Boolean).join(' ')].filter(Boolean).join('\n\n');
  } });
}
const nobody = (): undefined => undefined;
scene('al_ala', '🏛', (s, c) => {
  const ks = [String(c.a), String(c.b ?? '')].filter((k) => k in WINGS) as WingKind[]; if (!ks.length) return undefined;
  const saw = ks.map((k) => WINGS[k].saw.replace('{n}', wingName(s, k)));
  return { title: 'Under His Wing', beat: { text: WING_ASKS(orphanBoy(s), saw[0], saw[1]), opts: [
    ...ks.map((k): HomePick => ({ say: `Go to ${wingName(s, k)}.`, then: 'You go the next morning, before it is light. He is up already. "Well," says he, "you can carry that"', also: `he takes you under his wing: days with him, and ${NAMES[WINGS[k].k]}`, g: { stress: -6 }, k })),
    { say: 'Say that you will think about it.', then: 'You think about it. They do not ask you twice in a year', also: 'somebody may ask again next year', k: 'no' }] } };
}, nobody, (s, k) => {
  const a = ready(s); if (!(k in WINGS)) { a.not = now(s) + 12; return; }
  const w = WINGS[k as WingKind]; a.b.w = { n: wingName(s, k as WingKind), k: k as WingKind, b: 15, step: 0 }; leanTo(s, w.road, 2); log(s, `${a.b.w.n} takes you under his wing.`, 'family');
});

/** Not in every life (R909): one boy in three, and while he is young enough for it to matter. Nobody takes in a boy who is nearly a man, or one who has been in a general's tent. */
export const houseMay = (s: GameState): boolean => lot(s.seed, 'domus') % 3 === 0 && me(s) <= HOUSE_LAST && s.flags.tab_since === undefined;
/** How near he is to being asked into a great house: the best of the three ways there. */
export function houseNear(s: GameState): { at: number; says: string } | undefined {
  const a = alOf(s); if (!a || !orphanBoy(s) || a.home !== undefined || !houseMay(s)) return undefined;
  const st = player(s).stats, top = (Object.keys(NAMES) as StatKey[]).sort((x, y) => st[y] - st[x])[0], seen = Math.min(100, s.flags.solSeen ?? 0), wing = a.b.w?.b ?? 0;
  const ways: [number, string][] = [[seen / NOTED.seen, `be noticed (${seen} of ${NOTED.seen})`], [st[top] / NOTED.skill, `be very good at something (${NAMES[top]} ${Math.floor(st[top])} of ${NOTED.skill})`], ...(a.b.w ? [[wing / NOTED.wing, `be dear to ${a.b.w.n} (${wing} of ${NOTED.wing})`] as [number, string]] : [])];
  ways.sort((x, y) => y[0] - x[0]); return { at: ways[0][0], says: ways.map((w) => w[1]).join(', or ') };
}
const houseOf = (s: GameState, c: Ctx): Person | undefined => { const p = s.people[String(c.pid)]; return p?.alive && !p.exiled ? p : undefined; };
const sonOf = (s: GameState, h: Person): Person | undefined => h.childrenIds.map((id) => s.people[id]).find((p) => p?.alive && p.gender === 'm' && p.familyId === h.familyId && Math.abs(age(s, p) - me(s)) <= 5 && age(s, p) >= 5);
scene('al_domus', '🚪', (s, c) => {
  const h = houseOf(s, c); if (!h || !orphanBoy(s)) return undefined;
  const pal = palOf(s), a = ready(s), seen = (s.flags.solSeen ?? 0) >= NOTED.seen ? 'from four people, in one week' : a.b.w && a.b.w.b >= NOTED.wing ? `from ${a.b.w.n}, who does not praise anybody` : 'from the schoolmaster, who was nearly in tears';
  const also = 'you live in his house as one of its own; he pays for Letters, Grammar and Rhetoric';
  return { title: 'A Room That Nobody Uses', beat: { text: HOUSE_ASKS(shortName(h), pal, seen), opts: [
    { say: 'Go in.', then: `There is a bed, with legs. You lie in it with your eyes open. In the morning somebody has brushed your shoes, and you think that they have been stolen`, also, g: { stress: -10, health: 5 }, k: 'in' },
    { say: `Go in, if ${pal} can come too.`, p: fx.checkChance(s, 'oratory', 6), then: `He looks past you, to the gate. "Can he do anything?" ${pal} says that he can whistle. There is a place for him in the stable, and by the winter he runs it`, also, g: { stress: -16, popularity: 3, op: 4 }, bad: `He is sorry, he says. It is one room. ${pal} hands you your tunic through the gate, and tells you not to be stupid, and goes off whistling`, bg: { stress: 4 }, alsoBad: `you go in without ${pal}`, k: 'both' },
    { say: 'Thank him, and stay where you are.', then: 'He walks you to the gate himself. He says that the room will still be there', also: 'he may ask again in two years', g: { popularity: 4, dignitas: 2 }, k: 'no' }] } };
}, houseOf, (s, k, _ok, c) => {
  const a = ready(s), h = houseOf(s, c)!; if (k === 'no') { a.notHouse = now(s) + 24; return; }
  s.sflags.solTook = 'friend'; s.sflags.solHost = s.sflags.solPays = s.sflags.guardian = h.id; s.flags.guardianHonesty = 90; s.flags.solDomi = 2; s.flags.solOlim = 1; s.flags.solAsked = 1;
  a.home = now(s); a.fam = h.familyId; a.b.g = { n: nameFor(h), id: h.id, k: 'house', b: 18, step: 0 }; if (a.pays === 'work') a.pays = 'him';
  addRelation(s, h.familyId, 12); log(s, `${shortName(h)} takes you into his house.`, 'family');
  const son = sonOf(s, h); if (son && son.id !== a.b.p0?.id) { const at = !a.b.p0 ? 'p0' : !a.b.p1 || a.b.p1.b <= a.b.p0.b ? 'p1' : 'p0'; if ((a.b[at]?.b ?? 0) < 60) a.b[at] = { n: son.praenomen, id: son.id, k: 'peer', b: 5, step: 0, said: 'He is the son of the house. He has been told to be nice to you.' }; }
  return `You live in the house of ${shortName(h)}.`;
});
const host = (s: GameState): Person | undefined => personIn(s, bondOf(s, 'g'));
/** The son of the house, as one of the two boys. */
const heirSlot = (s: GameState): 'p0' | 'p1' | undefined => { const a = alOf(s), h = host(s); return a && h && housed(s) ? (['p0', 'p1'] as const).find((k) => personIn(s, a.b[k])?.fatherId === h.id) : undefined; };
/** Will the son of this house try to be rid of him? Settled by the life, so that loading it again does not change it. */
export const jealous = (s: GameState): boolean => lot(s.seed, 'heir') % 3 === 0;
/** While the master thinks him a thief: the boy who knows better. Nothing is asked of the master then, and he does not give his name. */
export const doubted = (s: GameState): Bond | undefined => { const d = alOf(s)?.doubt, k = d && heirSlot(s), b = k && bondOf(s, k); return b && b.id === d!.id ? b : undefined; };
scene('al_culpa', '🏺', (s) => {
  const h = host(s), k = heirSlot(s); if (!h || !k) return undefined; const n = nameFor(h), son = bondOf(s, k)!.n, shut = `no favours, and not his name, until ${son} owns up`;
  return { title: 'The Silver Cup', beat: { text: BLAMED(shortName(h), son), opts: [
    { say: '"I did not take it." And look at him.', p: fx.checkChance(s, 'oratory', 5 + (me(s) - 8) * 0.4), then: `You do not look at the floor, or at the door. It is a long time. "No," says he. "You did not." And then he looks at ${son}`, also: `${n} +15, ${son} −10`, g: { dignitas: 2, stress: -4 }, bad: 'You had meant to look at him. You look at the place where the cup was', alsoBad: `${n} −10; ${shut}`, bg: { stress: 8 }, k: 'true' },
    { say: `Take hold of ${son}'s tunic, and shake it.`, p: fx.checkChance(s, 'intrigue', 6 + (me(s) - 8) * 0.4), then: 'It comes out, and rolls, and it goes round and round on the floor before it lies down. Nobody says anything until it has stopped', also: `${n} +20, ${son} −20`, g: { influence: 2, stress: -6 }, bad: 'An apple falls out. It is found behind the door in the evening, where anybody might have put it', alsoBad: `${n} −10, ${son} −10; ${shut}`, bg: { stress: 6 }, k: 'find' },
    { say: `Say that it was you. ${son} has gone white.`, then: `You eat in the kitchen for a month. On the second night ${son} comes down, and sits on the step, and does not say why`, also: `${son} +30, ${n} −10; ${shut}`, g: { stress: 6 }, k: 'mine' }] } };
}, host, (s, k, ok) => {
  const a = alOf(s)!, q = heirSlot(s)!, id = a.b[q]!.id!, [g, p] = k === 'true' ? (ok ? [15, -10] : [-10, 0]) : k === 'find' ? (ok ? [20, -20] : [-10, -10]) : [-10, 30];
  if (k === 'mine' || !ok) a.doubt = { at: now(s), id }; a.b[q]!.said = k === 'mine' ? 'He came down to the kitchen, and sat on the step. He did not say why.' : ok ? 'He was caught with the cup, and he does not look at you.' : 'He has not said anything about the cup.';
  nearer(s, 'g', g); const got = nearer(s, q, p).slice(1); return got.length ? `${got.join('. ')}.` : undefined;
});
/** He wins the boy over, and the boy owns up. */
scene('al_verum', '🏺', (s) => {
  const h = host(s), b = doubted(s); if (!h || !b) return undefined; const n = nameFor(h);
  return { title: 'Who Took the Cup', beat: { text: OWNS_UP(shortName(h), b.n), opts: [
    { say: 'Give him your hand.', then: `He shakes it for too long. ${n} sends for you, and he stands up when you come in, and he has never done that for a boy`, also: `${n} +25, ${b.n} +20; you can ask for things again, and for the name`, g: { stress: -10 }, k: 'hand' },
    { say: 'Make him say it to the whole house.', then: 'He says it. The cook puts down her spoon. They make room for you on the bench, and nobody makes room for him', also: `${n} +25, ${b.n} −15; you can ask for things again, and for the name`, g: { dignitas: 4, popularity: 4 }, k: 'say' }] } };
}, (s) => personIn(s, doubted(s)), (s, k) => { const a = alOf(s)!, q = heirSlot(s)!; delete a.doubt; const got = [...nearer(s, 'g', 25).slice(1), ...nearer(s, q, k === 'hand' ? 20 : -15).slice(1)]; return got.length ? `${got.join('. ')}.` : undefined; });

// ——— the man ———
/** The name that he would have, with his own at the end of it, as it was done. */
export function newName(s: GameState, h: Person): { nomen: string; cognomen: string } {
  const f = s.families[h.familyId], old = player(s).nomen; return { nomen: f.nomen, cognomen: [h.cognomen ?? f.cognomen, old.replace(/(ius|a|us|as)$/, 'ianus')].filter(Boolean).join(' ') };
}
scene('al_toga', '🏛', (s) => {
  const a = alOf(s); if (!a) return undefined; const near = SLOTS.map((k) => [k, a.b[k]] as const).filter(([, b]) => b && b.b >= STEPS[0]) as [Slot, Bond][]; if (!near.length) return undefined;
  const g = a.b.g, w = a.b.w, t = a.b.t, h = host(s), opts: HomePick[] = [];
  if (g && h && a.home !== undefined && g.b >= 60 && !doubted(s)) { const n = newName(s, h), sure = g.b >= 90; opts.push({ say: `Take the name of ${shortName(h)}.`, ...(sure ? {} : { p: clamp((g.b - 30) / 65, 0.3, 0.93), bad: 'He is silent for a good while. He has sons, he says, and there is the money to think of. He gives you some of it, and his hand, and he does not meet your eye', alsoBad: '400 denarii', bg: { stress: 8 } }), then: `There is a scale, and a man to hold it, and five witnesses. You go out of the door by which you had come in, and you are ${player(s).praenomen} ${n.nomen} ${n.cognomen}. Your own name is at the end of it, where you can find it`, also: `you are his son, and ${n.nomen}; +15 prestige`, g: { dignitas: 8, influence: 4 }, k: 'name' }); }
  if (w && w.b >= STEPS[0]) { const d = WINGS[w.k as WingKind]; opts.push({ say: `Go to ${w.n} for your first place.`, then: `${w.n} ${d.opens}. He does it standing up, and he says that you need not make a fuss about it`, also: `a start on the road of ${ROADS[d.road].name}${d.road === 'trade' ? ', and 400 denarii' : ''}`, g: { influence: w.b >= 60 ? 6 : 3, dignitas: 2 }, k: 'wing' }); }
  if (g && g.b >= STEPS[0]) opts.push({ say: `Ask ${g.n} for enough to begin with.`, then: 'He had been waiting for you to ask, it seems. It is counted out already, in a bag, and the bag is on the table', g: { money: g.b * (a.home !== undefined ? 10 : 5), stress: -4 }, k: 'coin' });
  else if (t && t.b >= STEPS[0]) opts.push({ say: `Ask ${t.n} for one more lesson.`, then: 'You had thought that you knew it all. He has kept one thing back. He has kept it back from all of them, he says, for thirty years', g: { stress: -4 }, up: TUTORS[t.k as TutorKind].k, k: 'more' });
  opts.push({ say: 'Thank them, each of them, and go out by yourself.', then: 'You say it to every one of them, and not the same thing twice. Then you go down the steps, and round the corner, and you do not look back until you have got to the fountain', g: { stress: -12, popularity: 2 * near.length }, k: 'all' });
  const names = near.map(([, b]) => b.n); return { title: 'The People Who Came', beat: { text: MAN_NOW(`${andList(names)} ${names.length > 1 ? 'are' : 'is'} here to see it.${g && doubted(s) ? ` ${g.n} has not forgotten the cup.` : ''}`), opts: opts.slice(0, 4) } };
}, host, (s, k, ok) => {
  const a = alOf(s)!; a.end = 1; for (const q of SLOTS) { const b = a.b[q], p = personIn(s, b); if (p && b!.b >= STEPS[0]) addOpinion(p, Math.round(b!.b / 8), 'He saw you grow up'); }
  const w = a.b.w, h = host(s);
  if (k === 'wing' && w) { const r = WINGS[w.k as WingKind].road; leanTo(s, r, 6); if (s.voc?.road === r) s.voc.way = 1; return r === 'trade' ? `${fx.money(s, 400)}.` : undefined; }
  if (k !== 'name' || !h) return;
  if (!ok) return `${fx.money(s, 400)}.`;
  const pc = player(s), fam = s.families[s.playerFamilyId], n = newName(s, h); s.sflags.alNomen = pc.nomen;
  pc.nomen = fam.nomen = n.nomen; pc.cognomen = fam.cognomen = n.cognomen; pc.adoptedBy = h.id; a.son = h.id; fam.prestige = Math.min(100, fam.prestige + 15); s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
  addRelation(s, h.familyId, 15); addOpinion(h, 20, 'You are his son'); log(s, `${shortName(h)} gives you his name: you are ${fullName(pc)}.`, 'family'); return `You are ${fullName(pc)}.`;
});
const gone = (s: GameState): Person | undefined => s.people[alOf(s)?.b.g?.id ?? ''];
scene('al_legatum', '🕯', (s) => {
  const h = gone(s), a = alOf(s); if (!h || h.alive || !a) return undefined; const son = a.son === h.id, n = son ? 4_000 : 900;
  return { title: 'The Room at the End', beat: { text: LAST_OF_HIM(shortName(h), son), opts: [
    { say: 'Speak over him, in the Forum.', p: fx.checkChance(s, 'oratory', 8), then: 'You tell them about a boy who did not know which spoon. They had not expected that, for such a great man. There are old men in front who cannot see the steps', also: `${n.toLocaleString('en-US')} denarii that he left you`, g: { dignitas: 6, popularity: 4 }, bad: 'You begin well. Then you see his chair. Somebody has carried it down, and there is nobody in it', alsoBad: `${n.toLocaleString('en-US')} denarii that he left you`, bg: { dignitas: 1, stress: 4 }, k: 'say' },
    { say: 'Go up to the room, and shut the door.', then: 'The bed is shorter than it was. There is a mark on the wall, where you had counted the days until they would send you away. You had stopped at nineteen', also: `${n.toLocaleString('en-US')} denarii that he left you`, g: { stress: -18 }, k: 'sit' }] } };
}, nobody, (s) => { const a = alOf(s)!; return `${fx.money(s, a.son ? 4_000 : 900)}.`; });

export function alumnusMonthly(s: GameState): void {
  if (s.alumnus && s.alumnus.who !== s.playerId) delete s.alumnus;
  const quiet = !s.pending.length && s.player.inRome && !player(s).exiled && !s.player.soldier, at = now(s);
  if (!known(s)) {
    const a = alOf(s); if (!a || s.gameOver || !player(s).alive || isWard(s)) return;
    delete a.day; delete a.pick;
    if (!a.end) { if (!quiet) return; if (EVENTS.al_toga.valid!(s, {})) s.pending.push({ eventId: 'al_toga', ctx: {} }); else a.end = 1; return; }
    if (!a.mourned && (a.son || a.home !== undefined) && quiet) { const h = gone(s); if (h && !h.alive) { a.mourned = 1; if ((a.b.g?.b ?? 0) >= STEPS[1] || a.son) s.pending.push({ eventId: 'al_legatum', ctx: {} }); } }
    return;
  }
  sync(s); const a = alOf(s)!;
  if (a.b.t && a.pays === 'self') { if (s.player.money >= WAGE) s.player.money -= WAGE; else { log(s, `${a.b.t.n} has not been paid, and does not come.`, 'family'); leaveTutor(s); } }
  if (a.pays === 'him' && a.b.t && !a.b.g) a.pays = orphanBoy(s) ? 'work' : 'self';
  // a boy whom people talk of is taken up sooner, and nothing else may stand in the way of it (R892)
  const best = Math.max(...Object.values(player(s).stats)), early = among(s) && !a.b.w && (a.not === undefined || at >= a.not) && s.stats.monthsPlayed >= 3 + lot(s.seed, 'wing') % 4 && me(s) >= (orphanBoy(s) ? 8 : best >= 6 ? 8 : 9);
  if (quiet && early) { const [x, y] = wingsFor(s); a.last = at; s.flags.solAt = at; s.pending.push({ eventId: 'al_ala', ctx: y ? { a: x, b: y } : { a: x } }); return; }
  if (!quiet || !among(s) || (a.last !== undefined && at - a.last < 4) || (s.flags.solAt !== undefined && at - s.flags.solAt < 2)) return;
  const say = (eventId: string, ctx: Ctx = {}): void => { a.last = at; s.flags.solAt = at; s.pending.push({ eventId, ctx }); }, n = s.stats.monthsPlayed, near = houseNear(s);
  if (near && near.at >= 1 && me(s) >= 8 && n >= 8 && (a.notHouse === undefined || at >= a.notHouse)) { const st = player(s).stats, h = payerOf(s) ?? asker(s, (Object.keys(NAMES) as StatKey[]).sort((x, y) => st[y] - st[x])[0]); if (h) { say('al_domus', { pid: h.id }); return; } }
  const d = doubted(s), heir = heirSlot(s);
  if (d && d.b >= STEPS[0] && at - a.doubt!.at >= 4) { say('al_verum', {}); return; }
  // not in every life: one boy in three is jealous enough, and never one who has been won over by then
  if (heir && jealous(s) && a.b[heir]!.b < STEPS[0] && !a.blamed && at - a.home! >= 7 + lot(s.seed, 'cup') % 6) { a.blamed = 1; say('al_culpa'); }
}
/** The teachers from whom he may choose, as they are on offer. */
export const teachers = (): TutorKind[] => TUTOR_KEYS;
export type { Kind, Slot };
