// The Senate, played on its floor (R730). The House votes with its feet: whoever is for a motion walks to one side, whoever is
// against it to the other. Six groups stand between the two sides, each under a man who leads it, and you walk about among
// them, and so does your rival; where he goes next is seen. What a leader wants is the lever: give it to him and his men come,
// and he can be sent to fetch others. A walk to the far end takes two hours, and he uses both. You call for the vote when you
// like; from a certain hour the consul may send everybody home, and then half of what was won or lost is gone by the morning.
//
// It begins from the support the motion has and ends in it (engine/oratio.ts closeCuria), within REACH. Pure; words in
// data/curiaFloorWords.ts.
import { dirtW } from './indicia';
import type { Faction, FloorAct, FloorBeat, FloorWill, GameState, Motion, Oratio, OrBench, OrMan, Person } from './types';
import { chance, clamp, pick, rand } from './rng';
import { addBond, bonded } from './bonds';
import { friend, knows, REACH, settleMan, wayOf } from './oratio';
import { rankOf, player, stat } from './util';

const WORD = 0.2, FIND = 0.03, MAN = 0.3, SENT = 0.17, FRIEND = 0.18, CALLS = 0.15, STAKE = 0.09, NEARBY = 0.5;
const WOO = 0.15, OFFER = 0.22, NAME = 0.035;
/** what each step past the safe hours risks: that the consul sends them home */
export const DUSK = [0.2, 0.4, 0.7, 1] as const;
export const CALLS_PRICE = 10, NEAR = 1, HIS_STEP = 2;
const skill = (v: number): number => 0.5 + (v - 8) * 0.035;
const heads = (o: Oratio): number => o.benches.reduce((a, b) => a + b.n, 0);
export const sumOf = (o: Oratio, d: number[]): number => o.benches.reduce((a, b, i) => a + b.n * (d[i] ?? 0), 0) / heads(o);
const shareOf = (o: Oratio, k: 'x' | 'x0' = 'x'): number => o.benches.reduce((a, b) => a + b.n * b[k], 0) / heads(o);
const foe = (s: GameState, o: Oratio): Person => s.people[o.foe];

// ————— the groups —————
/** What this man wants for his voice, and his men's. */
export function wantOf(s: GameState, p: Person, m: Motion | null | undefined): OrMan['way'] {
  const way = wayOf(s, p);
  if (way === 'debt' || way === 'point' || way === 'fear' && (dirtW(s, p) || p.traits.includes('craven') || chance(s, 0.3))) return way;
  if (p.traits.includes('wrathful') || (rankOf(s, p) > rankOf(s, player(s)) && chance(s, 0.45))) return 'proud';
  return pick(s, m?.kind === 'law' ? (['price', 'clause', 'hush'] as const) : (['price', 'price', 'hush'] as const));
}
/** The groups stand under their leaders, and the two of you take your places. */
export function gather(s: GameState, o: Oratio, men: Person[]): void {
  const m = s.senate.motion, left = men.filter((p) => p.id !== m?.proposerId && !(m?.debate ?? []).some((d) => d.speakerId === p.id && !d.hedge && d.stance !== o.side));
  for (const b of o.benches) { const i = left.findIndex((p) => p.faction === b.f); if (i < 0) continue; const [p] = left.splice(i, 1), way = wantOf(s, p, m); b.man = { id: p.id, way, st: 'open', ...(way === 'debt' || Math.abs(p.opinion) >= 20 || chance(s, knows(s) ? 0.7 : 0.35) ? { seen: 1 as const } : {}) }; }
  o.voice = o.full = clamp(3 + Math.floor((stat(player(s), 'oratory') - 7) / 4) - (s.player.stress > 70 ? 1 : 0) - (player(s).traits.includes('short_breath') ? 1 : 0), 2, 5);
  o.hand = [...(friend(s, o) ? ['friend' as const] : []), 'calls', 'stake'];
  o.floor = { me: 2, him: 3, hours: 0 };
  o.floor.will = intend(s, o);
}

// ————— what you can do —————
/** nothing carries the whole House past REACH from where it stood: the nearer to it, the less each thing does */
function damp(o: Oratio, d: number[]): number[] {
  const was = shareOf(o) - shareOf(o, 'x0'), by = sumOf(o, d);
  return !by || Math.sign(by) !== Math.sign(was) ? d : d.map((x) => x * clamp((1 - Math.abs(was) / REACH.curia) * 1.8, 0, 1));
}
const room = (b: OrBench): number => Math.min(1, (1 - b.x) / 0.3);
export const walks = (a: FloorAct): boolean => a.do === 'ask' || a.do === 'argue' || a.do === 'give';
/** The hours a thing takes: one, and one more for a walk to the far end. */
export const hoursOf = (o: Oratio, a: FloorAct): number => (walks(a) && Math.abs(o.floor!.me - a.at!) > NEAR ? 2 : 1);
/** The chance that the consul has sent everybody home when so many more hours are gone. */
export function duskAfter(o: Oratio, more: number): number { let stay = 1; for (let h = o.floor!.hours + 1; h <= o.floor!.hours + more; h++) if (h > o.of - 1) stay *= 1 - DUSK[Math.min(DUSK.length - 1, h - o.of)]; return 1 - stay; }
/** A leader who is yours and has not been sent anywhere yet: the one who stands nearest to that group. */
export const envoy = (o: Oratio, at: number): number | undefined => o.benches.map((b, i) => ({ b, i })).filter(({ b, i }) => i !== at && b.man?.st === 'won' && !b.man.sent).sort((a, b) => Math.abs(a.i - at) - Math.abs(b.i - at))[0]?.i;
export interface FloorLook { p: number; win: number[]; lose: number[]; hours: number; voice: number }
const HUSH = 2;
/** The people who mind most when a clause is changed to please this side. */
const minds: Record<Faction, Faction[]> = { optimates: ['populares'], populares: ['optimates'], moderates: ['optimates', 'populares'] };
export function lookFloor(s: GameState, o: Oratio, a: FloorAct): FloorLook {
  const pc = player(s), zero = o.benches.map(() => 0), b = a.at === undefined ? undefined : o.benches[a.at], one = (x: number): number[] => damp(o, zero.map((_, i) => (i === a.at ? x : 0))), say = stat(pc, 'oratory'), hours = hoursOf(o, a);
  const out = (p: number, win: number[], lose = zero, voice = 0): FloorLook => ({ p, win, lose, hours, voice });
  if (a.do === 'argue' && b) {
    const p = clamp(skill((say + stat(pc, 'learning')) / 2) + 0.06 + (b.man?.st === 'won' ? 0.08 : b.man?.st === 'lost' ? -0.12 : 0) + (pc.traits.includes('famed_orator') ? 0.06 : 0) - b.heard.length * 0.06, 0.15, 0.92);
    // a leader who hears only argument comes over with the argument
    return out(p, one((b.man?.st === 'open' && b.man.seen && b.man.way === 'point' ? MAN * 1.1 : WORD) * 0.65 ** b.heard.length * room(b)), one(-0.04), 1);
  }
  if (a.do === 'ask' && b) return out(1, one(FIND));
  if (a.do === 'give' && b?.man) {
    const m = b.man, p = s.people[m.id], win = one(MAN * Math.max(0.35, room(b)));
    if (m.way === 'clause') for (const [i, q] of o.benches.entries()) if (q.f && minds[b.f!].includes(q.f)) win[i] -= 0.05 * Math.min(1, q.x / 0.3);
    return out(m.way === 'fear' ? clamp(skill(stat(pc, 'intrigue')) + (dirtW(s, p) ? 0.1 + 0.05 * dirtW(s, p) : 0), 0.15, 0.95) : m.way === 'proud' ? clamp(0.75 + (p?.opinion ?? 0) / 200, 0.4, 0.95) : 1, win, one(m.way === 'fear' ? -0.12 : -0.03));
  }
  if (a.do === 'send' && b) { const near = Math.abs((a.from ?? a.at!) - a.at!) <= NEAR || o.benches[a.from ?? 0]?.f === b.f; return out(1, one(SENT * (near ? 1 : 0.65) * room(b))); }
  if (a.do === 'friend' && b) { const f = friend(s, o); return out(clamp(skill(f ? stat(f, 'oratory') : 6) + 0.12, 0.2, 0.92), one(FRIEND * room(b)), zero); }
  if (a.do === 'calls' && b) return out(1, one(CALLS * room(b)));
  if (a.do === 'stake') return out(clamp(0.36 + (say - 8) * 0.03 + (shareOf(o) - 0.5) * 0.6, 0.12, 0.75), damp(o, o.benches.map((q) => STAKE * Math.max(0.4, room(q)))), damp(o, zero.map(() => -STAKE)), 1);
  return out(o.floor!.will?.k === 'call' ? clamp(skill(say) + 0.2, 0.3, 0.95) : 1, zero);
}
/** Why it cannot be done now, in a few words; null when it can. */
export function shut(s: GameState, o: Oratio, a: FloorAct): string | null {
  const f = o.floor, b = a.at === undefined ? undefined : o.benches[a.at], m = b?.man;
  if (!f || o.over) return 'It is over';
  if (a.do === 'talk') return null;
  if (a.do === 'stake') return o.used.stake ? 'Done already' : o.voice < 1 ? 'Your voice is gone' : null;
  if (!b) return 'Go to a group first';
  switch (a.do) {
    case 'argue': return o.voice < 1 ? 'Your voice is gone' : null;
    case 'ask': return !m ? 'Nobody leads them' : m.seen ? 'You know what he wants' : m.st === 'lost' ? (m.bought ? 'He has taken an offer' : 'He will not look at you') : null;
    case 'give': return !m ? 'Nobody leads them' : m.st === 'won' ? 'He is with you' : m.st === 'lost' ? (m.bought ? 'He has taken an offer' : 'He will not look at you') : !m.seen ? 'Ask him what he wants' : m.way === 'point' ? 'Only argument will move him' : null;
    case 'send': return envoy(o, a.at!) === undefined ? 'No leader of yours is free' : null;
    case 'friend': return o.used.friend ? 'Done already' : !o.hand.includes('friend') || !friend(s, o) ? 'No friend of yours can speak' : null;
    case 'calls': return o.used.calls ? 'Done already' : s.player.influence < CALLS_PRICE ? `You need ${CALLS_PRICE} influence` : null;
  }
}
/** Every stroke open now, with its group. */
export function ways(s: GameState, o: Oratio): FloorAct[] {
  if (o.over || !o.floor) return [];
  const all = [...o.benches.flatMap((_b, at): FloorAct[] => (['ask', 'argue', 'give', 'send', 'friend', 'calls'] as const).map((k) => ({ do: k, at, ...(k === 'send' ? { from: envoy(o, at) } : {}) }))), { do: 'stake' }, { do: 'talk' }] as FloorAct[];
  return all.filter((a) => !shut(s, o, a));
}

// ————— the other man —————
const force = (s: GameState, o: Oratio): number => clamp(0.36 + stat(foe(s, o), 'oratory') * 0.03, 0.45, 0.95);
/** What his stroke will do if you leave him to it: less to a leader who is yours, and little where you stand. */
export function hisFloor(s: GameState, o: Oratio, w = o.floor?.will, me = o.floor!.me): number[] {
  if (!w || w.k === 'call') return o.benches.map(() => 0);
  const base = (w.k === 'woo' ? WOO : w.k === 'offer' ? OFFER : NAME) * force(s, o);
  return damp(o, o.benches.map((b, i) => (w.at !== undefined && w.at !== i ? 0 : -base * (w.at !== undefined && me === i ? NEARBY : 1) * (b.man?.st === 'won' ? 0.55 : 1) * Math.min(1, b.x / 0.3))));
}
function intend(s: GameState, o: Oratio): FloorWill {
  const f = o.floor!, was = f.will?.k, near = o.benches.map((b, i) => ({ b, i })).filter(({ i }) => Math.abs(i - f.him) <= HIS_STEP);
  // he asks for the vote while it stands well for him
  if (f.hours >= 3 && was !== 'call' && shareOf(o) < 0.47 && shareOf(o) < shareOf(o, 'x0') - 0.01 && chance(s, 0.25)) return { k: 'call' };
  if (was !== 'name' && chance(s, s.families[s.playerFamilyId].prestige < 25 ? 0.16 : 0.1)) return { k: 'name' };
  const all: { w: FloorWill; v: number }[] = near.flatMap(({ b, i }) => [{ w: { k: 'woo' as const, at: i }, v: b.n * Math.min(1, b.x / 0.3) * (b.man?.st === 'won' ? 0.55 : 1) }, ...(b.man?.st === 'open' ? [{ w: { k: 'offer' as const, at: i }, v: b.n * Math.min(1, b.x / 0.3) * 1.35 * (b.man.way === 'point' ? 0.4 : 1) }] : [])]);
  return all.map((x) => ({ w: x.w, v: x.v * (0.55 + rand(s) * 0.9) })).sort((a, b) => b.v - a.v)[0].w;
}

// ————— an hour —————
const shift = (o: Oratio, d: number[]): number[] => o.benches.map((b, i) => { const was = b.x; b.x = clamp(b.x + (d[i] ?? 0), 0.02, 0.98); return b.x - was; });
/** You do one thing, and he does what he was about to do, twice if you walked far. False when it could not be done. */
export function step(s: GameState, a: FloorAct): boolean {
  const o = s.oratio, f = o?.floor;
  if (!o || !f || shut(s, o, a)) return false;
  if (a.do === 'send') a = { ...a, from: envoy(o, a.at!) };
  const l = lookFloor(s, o, a), ok = l.p >= 1 || rand(s) < l.p, b = a.at === undefined ? undefined : o.benches[a.at], m = b?.man, pc = player(s);
  if (walks(a)) f.me = a.at!;
  const d = shift(o, ok ? l.win : l.lose), beat: FloorBeat = { me: a, ok, d, his: [], ...(l.hours > 1 ? { far: 1 as const } : {}), ...(a.do === 'ask' ? { read: 1 as const } : {}) };
  o.voice = clamp(o.voice - l.voice, 0, o.full);
  if (a.do === 'argue' && b) { b.heard += 'a'; if (m) { if (ok && m.st === 'open' && m.way === 'point') m.st = 'won'; m.seen = 1; } }
  if (a.do === 'ask') m!.seen = 1;
  if (a.do === 'give') { settleMan(s, o, m!, ok); if (m!.way === 'proud') pc.dignitas = Math.max(0, pc.dignitas - 2); if (m!.way === 'hush' && ok) s.player.popularity = Math.max(-100, s.player.popularity - HUSH); }
  if (a.do === 'send') o.benches[a.from!].man!.sent = 1;
  if (a.do === 'friend') { o.used.friend = 1; const p = friend(s, o)!; o.friend = p.id; if (!bonded(s, p.id, 'gratia')) addBond(s, 'gratia', p.id, 'he got up and spoke for you when you asked him'); }
  if (a.do === 'calls') { o.used.calls = 1; s.player.influence -= CALLS_PRICE; o.spent = (o.spent ?? 0) + CALLS_PRICE; }
  if (a.do === 'stake') o.used.stake = 1;
  for (let h = 0; h < l.hours && !o.over; h++) {
    const w = f.will!, stopped = w.k === 'call' && a.do === 'talk' && ok;
    if (w.k === 'call' && !stopped) { f.called = 1; o.over = 1; beat.his.push({ will: w, d: o.benches.map(() => 0) }); break; }
    const hd = stopped ? o.benches.map(() => 0) : shift(o, hisFloor(s, o)), at = w.at;
    let kept: 1 | undefined;
    if (at !== undefined) { f.him = at; const x = o.benches[at].man; if (w.k === 'offer' && x?.st === 'open') { if (f.me === at) kept = 1; else { x.st = 'lost'; x.seen = 1; x.bought = 1; } } }
    beat.his.push({ will: w, d: hd, ...(stopped ? { stopped: 1 as const } : {}), ...(kept ? { kept } : {}) });
    f.hours++;
    if (f.hours >= o.of && rand(s) < DUSK[Math.min(DUSK.length - 1, f.hours - o.of)]) sendHome(o); else f.will = intend(s, o);
  }
  o.turn = f.hours + 1; f.last = beat;
  if (o.over) delete f.will;
  return true;
}
/** They sleep on it: half of what was won or lost is gone. */
function sendHome(o: Oratio): void { o.floor!.home = 1; o.over = 1; for (const b of o.benches) b.x = b.x0 + (b.x - b.x0) / 2; }
/** They are with you already, and no afternoon could turn them: the floor says so, and the vote is there to be asked for. */
export const wonAlready = (o: Oratio): boolean => !!o.floor && o.turn === 1 && shareOf(o) >= 0.5 + REACH.curia + 0.03;
/** You ask for the vote, and they walk. */
export function callVote(s: GameState): boolean { const o = s.oratio, f = o?.floor; if (!o || !f || o.over) return false; o.over = 1; delete f.will; delete f.last; return true; }
