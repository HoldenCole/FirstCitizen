// The court, played with proofs (R730). Each side has a few: a witness, a writing, tears. He lays one on the table and the
// jurors who go by such things turn their tablets; the other side may break it, and they turn them back. A writing breaks a
// witness, a witness breaks tears, tears drown a writing. What lies on the table can be broken for two turns; then it is
// believed, and tells a little more. What is laid in the last turn cannot be broken, and is remembered best. What the other man is about to do is seen before it is done, his unplayed proofs only
// where you have learnt of them.
//
// It begins at the chance the courts work out and ends in it (engine/oratio.ts closeCourt), and no play carries the benches
// further than REACH. Your proofs come from your life and from what you did before the day. Pure; words in data/causaWords.ts.
import { dirtW, spendHold } from './indicia';
import type { GameState, Oratio, OrBench, Person, Proof, ProofAct, ProofBeat, ProofKind, ProofStuff } from './types';
import { chance, clamp, rand, shuffle } from './rng';
import { addBond, bonded } from './bonds';
import { advocateCost, bribeCost, findAdvocate } from './courts';
import { friend, knows, letters, REACH } from './oratio';
import { surprise } from './trialTurn';
import { addOpinion, player, stat } from './util';

/** what breaks what */
export const BREAKS: Record<ProofStuff, ProofStuff | undefined> = { paper: 'oath', oath: 'tears', tears: 'paper', quiet: undefined };
/** a man of fifty, as a part of the room; what the last thing said is worth over the rest; how little a proof tells where it is not weighed */
const ONE = 0.018, LAST = 1.25, ASIDE = 0.22;
/** the turns a proof can be broken in, and what it gains when it has come through them */
export const OPEN_FOR = 2;
const SINKS = 0.25;
/** what a proof that fails costs, and what questions that fail give away, as parts of its worth */
const FAILS = 0.35, STOOD = 0.25;
/** a proof used to break another tells for so much of itself */
const HALF = 0.3;
export const CALLS_PRICE = 10, TURNS = 6, HAND = 6;
const skill = (v: number): number => 0.5 + (v - 8) * 0.035;
const heads = (o: Oratio): number => o.benches.reduce((a, b) => a + b.n, 0);
export const isCausa = (o: Oratio | undefined): boolean => o?.k === 'court' && !!o.mine;
const say = (s: GameState, o: Oratio): number => Math.max(stat(player(s), 'oratory'), o.adv ?? 0);
const foe = (s: GameState, o: Oratio): Person => s.people[o.foe];
export const held = (list: Proof[]): number[] => list.map((x, i) => (x.st ? -1 : i)).filter((i) => i >= 0);
export const laid = (list: Proof[]): number[] => list.map((x, i) => (x.st === 'laid' ? i : -1)).filter((i) => i >= 0);

// ————— what each side has —————
/** Everything you could bring to a court of law today: what anyone has first, then what your life has given you. */
export function proofsOf(s: GameState, o: { foe: string; benches: OrBench[]; k: Oratio['k'] }): Proof[] {
  const t = s.player.trial, pc = player(s), mine = t?.playerRole === 'defendant', out: Proof[] = [], say1 = stat(pc, 'oratory');
  const put = (k: ProofKind, of: ProofStuff, f: number, p: number) => out.push({ k, of, f, p: clamp(p, 0.3, 1) });
  put('law', 'paper', clamp(Math.round(1.5 + stat(pc, 'learning') / 5), 2, 5), 1);
  put('plea', 'tears', clamp(Math.round(1 + say1 / 4), 2, 5), skill(say1) + 0.18 + (pc.traits.includes('famed_orator') ? 0.08 : 0));
  put('neighbour', 'oath', s.families[s.playerFamilyId].prestige >= 40 ? 3 : 2, 0.85);
  if ((t?.prepared ?? 0) >= 1) put('witness', 'oath', 5, Math.min(0.9, 0.6 + (t?.prepared ?? 0) * 0.1));
  if ((t?.prepared ?? 0) >= 2) put('accounts', 'paper', 4, 1);
  if ((t?.prepared ?? 0) >= 3) put('alibi', mine ? 'oath' : 'paper', 4, 0.9);
  if (letters(s, o as Oratio)) put('letters', 'paper', s.sflags.witnessAgainst === o.foe ? 6 : 3 + dirtW(s, s.people[o.foe]), 1); // a word, a witness or proof
  if (friend(s, o as Oratio)) put('friend', 'oath', 4, 0.88);
  if (mine && pc.childrenIds.some((id) => s.people[id]?.alive)) put('family', 'tears', 4, 0.88);
  if (s.player.decorations?.length || pc.traits.includes('scarred')) put('scars', 'tears', 4, 0.92);
  const dad = pc.fatherId ? s.people[pc.fatherId] : undefined;
  if (dad && !dad.alive && dad.offices.some((x) => x.office === 'consul')) put('mask', 'tears', 4, 0.9);
  if (!pc.traits.includes('honest') && s.player.money >= bribeCost(s)) put('purse', 'quiet', 4, 1);
  if (s.player.influence >= CALLS_PRICE) put('calls', 'quiet', 3, 1);
  const a = findAdvocate(s);
  if (!t?.advocate && a && stat(a, 'oratory') >= say1 + 3 && s.player.money >= advocateCost(s)) put('advocate', 'quiet', 0, 1);
  return out;
}
const ALWAYS = 3;
/** The day's proofs, his and yours, and the benches told what each goes by. */
export function deal(s: GameState, o: Oratio): void {
  const all = proofsOf(s, o), life = all.slice(ALWAYS), sure = life.filter((x) => x.k === 'letters' || x.k === 'witness'), rest = shuffle(s, life.filter((x) => !sure.includes(x)));
  // no more than two quiet things in one day: the rest is said aloud
  const more: Proof[] = []; for (const x of rest) if (sure.length + more.length < HAND - ALWAYS && (x.of !== 'quiet' || more.filter((y) => y.of === 'quiet').length < 2)) more.push(x);
  o.mine = [...all.slice(0, ALWAYS), ...sure, ...more];
  const kinds = shuffle(s, ['oath', 'paper', 'tears'] as const), known = knows(s) ? 0.6 : 0.2 + stat(player(s), 'intrigue') * 0.02;
  o.his = [4, 4, 3, 3, 2].map((f, i): Proof => { const of = kinds[i % 3]; return { k: `his_${of}` as ProofKind, of, f, p: 1, ...(chance(s, known) ? { seen: 1 as const } : {}) }; });
  if (s.player.trial?.charge !== 'civil') { const c = surprise(s); o.his[1] = { k: 'sprung', of: 'oath', f: 4, p: 1, tale: String(c.k) }; }
  const w = shuffle(s, ['oath', 'paper', 'tears', ...shuffle(s, ['oath', 'paper', 'tears'] as const).slice(0, 2)] as ProofStuff[]);
  o.benches.forEach((b, i) => { b.weighs = w[i % w.length]; });
  o.voice = o.full = clamp(3 + Math.floor((stat(player(s), 'oratory') - 7) / 4) - (s.player.stress > 70 ? 1 : 0) - (player(s).traits.includes('short_breath') ? 1 : 0), 2, 5);
  o.of = TURNS;
  o.it = intend(s, o);
}

// ————— what a stroke does —————
/** What so many men are, bench by bench, for a proof of this kind: `dir` 1 to you, −1 to him. */
function spread(o: Oratio, f: number, of: ProofStuff, dir: 1 | -1): number[] {
  const w = o.benches.map((b) => (of === 'quiet' ? 0.6 : b.weighs === of ? 1 : ASIDE)), all = o.benches.reduce((a, b, i) => a + b.n * w[i], 0), each = (f * ONE * heads(o)) / Math.max(1, all);
  const d = o.benches.map((b, i) => dir * each * w[i] * Math.min(1, (dir > 0 ? 1 - b.x : b.x) / 0.3)), n = heads(o);
  // the nearer the room is to as far as it will go, the less each thing does
  const was = o.benches.reduce((a, b) => a + b.n * (b.x - b.x0), 0) / n, r = REACH.court;
  return Math.sign(was) === dir ? d.map((x) => x * clamp((1 - Math.abs(was) / r) * 1.8, 0, 1)) : d;
}
export const sumOf = (o: Oratio, d: number[]): number => o.benches.reduce((a, b, i) => a + b.n * d[i], 0) / heads(o);
const late = (o: Oratio): number => (o.turn >= o.of ? LAST : 1);
const back = (x: Proof, k = 1): number[] => (x.d ?? []).map((v) => -v * k);
const plus = (a: number[], b: number[]): number[] => a.map((v, i) => v + b[i]);
export interface CausaLook { p: number; win: number[]; lose: number[]; voice: number; money?: number; influence?: number; stops?: 1 }
/** What a stroke of yours would do, before it is made. The window shows it and the dice keep to it. */
export function lookAt(s: GameState, o: Oratio, a: ProofAct): CausaLook {
  const zero = o.benches.map(() => 0), pc = player(s), c = a.c === undefined ? undefined : o.mine![a.c], on = a.on === undefined ? undefined : o.his![a.on];
  if (a.do === 'lay' && c) return { p: c.p, win: spread(o, c.f * late(o), c.of, 1), lose: c.p < 1 ? spread(o, c.f * FAILS, c.of, -1) : zero, voice: c.k === 'advocate' ? -2 : 0, ...(c.k === 'purse' ? { money: -bribeCost(s) } : c.k === 'advocate' ? { money: -advocateCost(s) } : c.k === 'calls' ? { influence: -CALLS_PRICE } : {}) };
  if (a.do === 'answer' && on && c) return { p: 1, win: plus(back(on), spread(o, c.f * HALF, c.of, 1)), lose: zero, voice: 0 };
  if (a.do === 'question' && on) return { p: askChance(s, o, on), win: back(on), lose: back(on, -STOOD), voice: 1 };
  if (a.do === 'object') { const it = o.it; return { p: clamp(skill(say(s, o)) + (it?.do === 'question' ? 0.1 : 0) + (pc.traits.includes('calm') ? 0.05 : 0), 0.2, 0.9), win: zero, lose: zero, voice: 1, stops: 1 }; }
  return { p: 1, win: zero, lose: zero, voice: -1 };
}
/** A witness is shaken by a speaker, a writing by a reader, tears by a man who knows men. */
const askChance = (s: GameState, o: Oratio, x: Proof): number => clamp(skill((say(s, o) + (x.of === 'oath' ? say(s, o) : stat(player(s), x.of === 'paper' ? 'learning' : 'intrigue'))) / 2) + (x.tale === 'liar' ? 0.15 : 0) + (x.f <= 3 ? 0.08 : -0.02), 0.15, 0.9);
/** What his stroke will do if nothing stops it. */
export function hisBlow(s: GameState, o: Oratio, it = o.it): number[] {
  if (!it) return o.benches.map(() => 0);
  const x = it.c === undefined ? undefined : o.his![it.c], y = it.on === undefined ? undefined : o.mine![it.on];
  if (it.do === 'lay' && x) return spread(o, x.f * late(o) * force(s, o), x.of, -1);
  return !y ? o.benches.map(() => 0) : it.do === 'answer' && x ? plus(back(y), spread(o, x.f * HALF * force(s, o), x.of, -1)) : back(y);
}
const force = (s: GameState, o: Oratio): number => clamp(0.48 + stat(foe(s, o), 'oratory') * 0.02, 0.56, 0.86);
/** the chance that his questions shake a proof of yours */
export const hisAsk = (s: GameState, o: Oratio, y: Proof): number => clamp(skill(stat(foe(s, o), 'oratory')) - 0.12 + (y.f <= 3 ? 0.05 : 0), 0.15, 0.6);

/** Why it cannot be done now, in a few words; null when it can. */
export function refused(s: GameState, o: Oratio, a: ProofAct): string | null {
  if (o.over || !o.mine || !o.his) return 'It is over';
  const c = a.c === undefined ? undefined : o.mine[a.c], on = a.on === undefined ? undefined : o.his[a.on];
  if (a.do === 'lay' || a.do === 'answer') {
    if (!c || c.st) return 'You have it no longer';
    if (a.do === 'lay') return c.k === 'purse' && s.player.money < bribeCost(s) || c.k === 'advocate' && (!findAdvocate(s) || s.player.money < advocateCost(s)) ? 'Not enough money' : c.k === 'calls' && s.player.influence < CALLS_PRICE ? `You need ${CALLS_PRICE} influence` : c.k === 'friend' && !friend(s, o) ? 'He has gone' : null;
    return !on || on.st !== 'laid' ? 'He has not laid it' : on.firm ? 'They believe it now' : BREAKS[c.of] !== on.of ? 'It does not touch that' : null;
  }
  if (a.do === 'listen') return null;
  if (o.voice < 1) return 'Your voice is gone';
  if (a.do === 'object') return o.it && o.it.do !== 'listen' ? null : 'He is doing nothing';
  return !on || on.st !== 'laid' ? 'He has not laid it' : on.firm ? 'They believe it now' : null;
}
/** Every stroke open now. */
export function strokes(s: GameState, o: Oratio): ProofAct[] {
  if (o.over || !o.mine || !o.his) return [];
  const his = laid(o.his), all: ProofAct[] = [...held(o.mine).flatMap((c): ProofAct[] => [{ do: 'lay', c }, ...his.map((on): ProofAct => ({ do: 'answer', c, on }))]), ...his.map((on): ProofAct => ({ do: 'question', on })), { do: 'object' }, { do: 'listen' }];
  return all.filter((a) => !refused(s, o, a));
}

// ————— the other man —————
/** What he will do next. He keeps his best for the end, and goes for what hurts him if he has the means. */
function intend(s: GameState, o: Oratio): ProofAct {
  const his = o.his!, mine = o.mine!, left = o.of - o.turn, have = held(his), all: { a: ProofAct; v: number }[] = [];
  const guest = his.findIndex((x) => x.k === 'sprung' && !x.st);
  if (guest >= 0 && o.turn === 4) return { do: 'lay', c: guest };
  const big = Math.max(0, ...have.map((i) => his[i].f));
  for (const c of have) {
    const x = his[c]; if (x.k === 'sprung' && left > 0) continue;
    all.push({ a: { do: 'lay', c }, v: -sumOf(o, hisBlow(s, o, { do: 'lay', c })) * (left > 0 && x.f === big && have.length <= left + 1 ? 0.55 : 1) });
    for (const on of laid(mine)) if (!mine[on].firm && BREAKS[x.of] === mine[on].of) all.push({ a: { do: 'answer', c, on }, v: -sumOf(o, hisBlow(s, o, { do: 'answer', c, on })) });
  }
  for (const on of laid(mine)) if (mine[on].of !== 'quiet' && !mine[on].firm) all.push({ a: { do: 'question', on }, v: sumOf(o, mine[on].d ?? []) * hisAsk(s, o, mine[on]) });
  if (!all.length) return { do: 'listen' };
  return all.map((x) => ({ a: x.a, v: x.v * (0.7 + rand(s) * 0.6) })).sort((a, b) => b.v - a.v)[0].a;
}

// ————— a turn —————
const shift = (o: Oratio, d: number[]): number[] => o.benches.map((b, i) => { const was = b.x; b.x = clamp(b.x + (d[i] ?? 0), 0.02, 0.98); return b.x - was; });
/** You do one thing, and then he does what he was about to do. False when it could not be done. */
export function plead(s: GameState, a: ProofAct): boolean {
  const o = s.oratio;
  if (!o?.mine || !o.his || refused(s, o, a)) return false;
  const l = lookAt(s, o, a), ok = l.p >= 1 || rand(s) < l.p, c = a.c === undefined ? undefined : o.mine[a.c], on = a.on === undefined ? undefined : o.his[a.on], it = o.it;
  const d = shift(o, ok ? l.win : l.lose);
  if (c?.k === 'advocate') o.full = Math.min(6, o.full + 1);
  o.voice = clamp(o.voice - l.voice, 0, o.full);
  if (a.do === 'lay' && c) { c.st = c.of === 'quiet' ? 'spent' : ok ? 'laid' : 'broken'; if (ok) { c.d = d; c.at = o.turn; } price(s, o, c); }
  if (a.do === 'answer' && c && on) { c.st = 'spent'; on.st = 'broken'; o.shamed = (o.shamed ?? 0) + 1; if (c.k === 'letters' || c.k === 'friend') price(s, o, c); }
  if (a.do === 'question' && on) { if (ok) { on.st = 'broken'; o.shamed = (o.shamed ?? 0) + 1; } else { on.firm = 1; on.d = on.d!.map((v, i) => v + d[i]); } }
  if (a.do === 'listen') { const x = o.his.find((y) => !y.st && !y.seen && y.k !== 'sprung'); if (x) x.seen = 1; }
  // then he; what he meant to break may have gone, and what he meant to do may have been stopped
  const stopped = a.do === 'object' && ok, beat: ProofBeat = { me: a, ok, d, ...(it ? { him: it } : {}), ...(stopped ? { stopped: 1 as const } : {}) };
  if (it && !stopped) hisTurn(s, o, it, beat);
  o.said = beat;
  o.turn++;
  // what nobody has broken in two turns has sunk in
  for (const x of [...o.mine, ...o.his]) if (x.st === 'laid' && !x.firm && x.at !== undefined && o.turn > x.at + OPEN_FOR) { x.firm = 1; const more = shift(o, back(x, -SINKS)); x.d = x.d!.map((v, i) => v + more[i]); (beat.sank ??= []).push(...more.map((v, i) => [i, v] as [number, number]).filter(([, v]) => v)); }
  if (o.turn > o.of) { o.over = 1; delete o.it; } else o.it = intend(s, o);
  return true;
}
function hisTurn(s: GameState, o: Oratio, it: ProofAct, beat: ProofBeat): void {
  const x = it.c === undefined ? undefined : o.his![it.c], y = it.on === undefined ? undefined : o.mine![it.on];
  if (it.do === 'listen' || (y && (y.st !== 'laid' || y.firm))) { beat.hd = o.benches.map(() => 0); return; }
  if (it.do === 'lay' && x) { x.d = shift(o, hisBlow(s, o, it)); x.st = 'laid'; x.at = o.turn; x.seen = 1; beat.hok = true; beat.hd = x.d; return; }
  const ok = it.do === 'answer' || rand(s) < hisAsk(s, o, y!);
  if (it.do === 'answer' && x) { x.st = 'spent'; x.seen = 1; }
  beat.hok = ok; beat.hd = ok ? shift(o, hisBlow(s, o, it)) : shift(o, back(y!, -STOOD));
  if (ok) y!.st = 'broken'; else { y!.firm = 1; y!.d = y!.d!.map((v, i) => v + beat.hd![i]); }
}
/** What it costs to use a thing: money, influence, a letter read out, a friend's service. */
function price(s: GameState, o: Oratio, c: Proof): void {
  const f = foe(s, o);
  if (c.k === 'purse') { const n = bribeCost(s); s.player.money -= n; o.paid = (o.paid ?? 0) + n; s.player.bribeRisk += 20 + 10 * (s.flags.juryBribes ?? 0); s.flags.juryBribes = (s.flags.juryBribes ?? 0) + 1; }
  if (c.k === 'calls') { s.player.influence -= CALLS_PRICE; o.spent = (o.spent ?? 0) + CALLS_PRICE; }
  if (c.k === 'advocate') { const a = findAdvocate(s)!, n = advocateCost(s); s.player.money -= n; o.paid = (o.paid ?? 0) + n; o.adv = stat(a, 'oratory'); o.advocate = a.id; addOpinion(a, 3, 'You retained him'); }
  if (c.k === 'letters') { spendHold(s, f); if (s.sflags.witnessAgainst === f.id) delete s.sflags.witnessAgainst; }
  if (c.k === 'friend') { const p = friend(s, o); if (p) { o.friend = p.id; if (!bonded(s, p.id, 'gratia')) addBond(s, 'gratia', p.id, 'he got up and spoke for you when you asked him'); } }
}
/** You have said enough: he finishes what he had begun, and they vote. */
export function rest(s: GameState): void {
  const o = s.oratio;
  if (!o?.mine || o.over) return;
  if (o.it && o.turn > 1) { const b: ProofBeat = { me: { do: 'listen' }, ok: true, d: o.benches.map(() => 0), him: o.it }; hisTurn(s, o, o.it, b); }
  o.over = 1; delete o.it; delete o.said;
}
