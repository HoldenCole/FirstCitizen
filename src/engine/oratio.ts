// A game of words (R718): one set of rules for the debate on a motion, a trial, and a speech to the people. The room is five
// or six benches, each some way for you or against. In each turn the other man shows what he is about to do; you do one
// thing; then he does his. What you can do comes from who you are: your gifts, your friends, what you know, what you owe.
//
// It begins from the numbers the game already has (courts.ts trialChance, the motion's support, the canvass) and ends in
// them: a court's benches are the chance turned into men (seat), and the men are turned back into the chance (standing).
// No play can carry the room as a whole more than REACH from where it began, so a near thing can be turned and a hopeless
// one cannot. Pure: no window, no words longer than a label. The words are in data/oratioWords.ts.
import type { Faction, GameState, Oratio, OrBench, OrIntent, OrKind, OrMan, OrSetting, Person } from './types';
import { chance, clamp, pick, rand, shuffle } from './rng';
import { bonded, bondsWith, addBond, dissolve } from './bonds';
import { followers } from './followingState';
import { courtKind } from './bench';
import { advocateCost, bribeCost, findAdvocate, kinOfFoe, trialChance } from './courts';
import { EVENTS, resolveEvent } from './events';
import { surprise } from './trialTurn';
import { inRomeNow, stateEnemy } from './presence';
import { remember } from './rivalState';
import { opponentFor } from './altercatio';
import { notAsked } from './curiaDay';
import { FACTIONS, motionStance, projectedVotes, seniority, speak, speechChance, type Argument } from './senate';
import { deal, rest } from './causa';
import { callVote, gather } from './curiaFloor';
import { assemble, stepDown } from './turba';
import { senateChooses } from './elections';
import { addOpinion, addStanding, player, rankOf, shortName, stat, wearsPurple } from './util';
import * as fx from './effects';

/** How far the whole room can be carried from where it stood, as a part of it. */
export const REACH: Record<OrSetting, number> = { court: 0.13, curia: 0.12, contio: 0.2 };
/** How much of a jury makes up its mind only at the urn: the width of the doubt between the benches and the verdict. */
const DOUBT = 0.1;
const WORD = 0.24, WOO = 0.14, BLOW = 0.19, SPRUNG = 0.22, NAME = 0.04, STORM = 0.055, STAKE = 0.1, MAN = 0.27, SILVER = 0.26, CALLS = 0.15, GUARD = 0.01;
export const CALLS_COST = 10;
export const PLEAS: readonly OrKind[] = ['law', 'heart', 'wit'];
export const VOICE: Partial<Record<OrKind, number>> = { law: 1, heart: 2, wit: 1, answer: 1, stake: 2, pity: 1, hold: -1, friend: -2 };

// ————— the chance and the benches —————
/** the normal curve and its inverse (Abramowitz and Stegun 26.2.17, 26.2.23): close to three places, which is a man */
export function bell(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp((-x * x) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - d : d;
}
export function unbell(p: number): number {
  const q = p < 0.5 ? p : 1 - p, t = Math.sqrt(-2 * Math.log(q)), x = t - (2.515517 + t * (0.802853 + t * 0.010328)) / (1 + t * (1.432788 + t * (0.189269 + t * 0.001308)));
  return p < 0.5 ? -x : x;
}
const heads = (o: Oratio): number => o.benches.reduce((a, b) => a + b.n, 0);
/** The part of the room that is with you. */
export const share = (o: Oratio): number => o.benches.reduce((a, b) => a + b.n * b.x, 0) / Math.max(1, heads(o));
/** The men with you on a bench, as they are drawn. */
export const menFor = (b: OrBench, n = b.n): number => Math.round(b.x * n);
/** Your chance with the court, as its benches stand. */
export const standing = (o: Oratio): number => clamp(bell((share(o) - 0.5) / DOUBT), 0.03, 0.97);

// ————— opening —————
const theFoe = (s: GameState, o: Oratio): Person | undefined => s.people[o.foe];
export const foeOf = theFoe;
const oratory = (s: GameState, o: Oratio): number => Math.max(stat(player(s), 'oratory'), o.adv ?? 0);
/** Whether you know the room: a man of affairs, or a reader of men, knows whom he is speaking to. */
export const knows = (s: GameState): boolean => stat(player(s), 'intrigue') >= 10 || stat(player(s), 'learning') >= 12;
const EARS = ['law', 'heart', 'wit'] as const;

/** Whom you could know in the room: alive, in Rome, and on neither side's bench already. */
function faces(s: GameState, o: { foe: string }, fits: (p: Person) => boolean = () => true): Person[] {
  const t = s.player.trial, out = new Set([s.playerId, o.foe, ...(t?.voices ?? []).map((v) => v.id)]);
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && !out.has(p.id) && p.familyId !== s.playerFamilyId && !wearsPurple(s, p) && inRomeNow(s, p) && !stateEnemy(s, p) && fits(p)).sort((a, b) => seniority(s, b) - seniority(s, a));
}
/** The one way this man can be won. */
export function wayOf(s: GameState, p: Person): OrMan['way'] {
  if (s.player.favours.some((f) => f.personId === p.id && f.dir === 'due') || bondsWith(s, p.id, 'beneficium').length) return 'debt';
  if (s.sflags.dirtOn === p.familyId || p.traits.some((t) => t === 'greedy' || t === 'deceitful' || t === 'craven')) return 'fear';
  if (p.traits.some((t) => t === 'honest' || t === 'scholarly' || t === 'stoic')) return 'point';
  if (rankOf(s, p) > rankOf(s, player(s)) || p.traits.includes('wrathful')) return 'proud';
  return 'price';
}
const mind = (s: GameState, p: Person): OrMan => { const way = wayOf(s, p); return { id: p.id, way, st: 'open', ...(way === 'debt' || knows(s) || Math.abs(p.opinion) >= 20 || chance(s, 0.5) ? { seen: 1 as const } : {}) }; };

/** Benches of so many men about a middle, uneven as rooms are, with an ear for one kind of speech each. */
function seat(s: GameState, sizes: { name: string; n: number; f?: Faction }[], mid: number, uneven: number): OrBench[] {
  const off = shuffle(s, sizes.map((_, i) => (sizes.length > 1 ? (i / (sizes.length - 1)) * 2 - 1 : 0))), all = sizes.reduce((a, b) => a + b.n, 0), lean = sizes.reduce((a, b, i) => a + b.n * off[i], 0) / all;
  const ears = shuffle(s, sizes.map((_, i) => EARS[i % 3])), known = knows(s);
  return sizes.map((b, i) => { const x = clamp(mid + (off[i] - lean) * uneven, 0.03, 0.97); return { ...b, x, x0: x, ear: ears[i], heard: '', ...(known || i % 2 ? { seen: 1 as const } : {}) }; });
}
/** What you have with you today: at most three things, dealt from all that is true of you, and the one stroke that anybody may try. */
function hand(s: GameState, o: Oratio): OrKind[] {
  const t = s.player.trial, pc = player(s), all: OrKind[] = [];
  if (o.k === 'court' && t) {
    if (t.prepared) all.push('witness');
    if (t.playerRole === 'defendant' && moving(s)) all.push('pity');
    const a = findAdvocate(s); if (!t.advocate && a && stat(a, 'oratory') >= stat(pc, 'oratory') + 3) all.push('advocate');
    if (!pc.traits.includes('honest')) all.push('purse');
  } else if (o.k === 'contio' && (s.player.decorations?.length || pc.traits.includes('scarred'))) all.push('pity');
  if (friend(s, o)) all.push('friend');
  if (o.k !== 'contio') all.push('calls');
  const sure: OrKind[] = letters(s, o) ? ['letters'] : [];
  return [...sure, ...shuffle(s, all).slice(0, 3 - sure.length), 'stake'];
}
const moving = (s: GameState): boolean => player(s).childrenIds.some((id) => s.people[id]?.alive) || !!s.player.decorations?.length || player(s).traits.includes('scarred');
/** Letters that would hurt the man on the other side (courts.ts: an informer's dirt, a witness turned). */
export const letters = (s: GameState, o: Oratio): boolean => { const p = theFoe(s, o); return !!p && (s.sflags.dirtOn === p.familyId || s.sflags.witnessAgainst === p.id); };
/** A friend who is in the room and can speak. */
export function friend(s: GameState, o: Oratio): Person | undefined {
  const on = o.benches.map((b) => b.man?.id);
  return [...followers(s), ...(s.player.bonds ?? []).filter((b) => b.kind === 'amicitia' && b.broken === undefined).map((b) => s.people[b.pid])]
    .filter((p): p is Person => !!p?.alive && !p.exiled && p.gender === 'm' && p.opinion >= 0 && p.id !== o.foe && !on.includes(p.id) && inRomeNow(s, p) && !stateEnemy(s, p) && !(o.k === 'court' && kinOfFoe(s, p)))
    .sort((a, b) => stat(b, 'oratory') - stat(a, 'oratory'))[0];
}

function begin(s: GameState, k: OrSetting, foe: string, of: number, benches: (o: Oratio) => OrBench[], put: { n: number; from?: (p: Person, b: OrBench) => boolean }, more: Partial<Oratio> = {}): Oratio {
  const pc = player(s), voice = clamp(5 + Math.floor((stat(pc, 'oratory') - 6) / 4) - (s.player.stress > 70 ? 1 : 0) - (pc.traits.includes('short_breath') ? 2 : 0), 3, 8);
  const o: Oratio = { k, foe, turn: 1, of, voice, full: voice, benches: [], hand: [], used: {}, last: [], ...more };
  o.benches = benches(o);
  // the men he knows sit before the benches in the middle, where the day is decided
  const at = o.benches.map((b, i) => ({ b, i })).filter(({ b }) => !b.alone).sort((a, b) => Math.abs(a.b.x - 0.5) - Math.abs(b.b.x - 0.5)), men = faces(s, o);
  let set = 0;
  for (const { b } of at) { if (set >= put.n) break; const p = men.find((m) => !put.from || put.from(m, b)); if (p) { men.splice(men.indexOf(p), 1); b.man = mind(s, p); set++; } }
  if (k === 'court') { deal(s, o); return (s.oratio = o); } // proofs, not words (engine/causa.ts)
  if (k === 'contio') { assemble(s, o); return (s.oratio = o); } // a crowd, not words (engine/turba.ts)
  if (k === 'curia') { gather(s, o, faces(s, o)); return (s.oratio = o); } // men, not words (engine/curiaFloor.ts)
  o.hand = hand(s, o);
  o.next = intend(s, o);
  return (s.oratio = o);
}

export const COURT_BENCHES = ['The front bench', 'The knights', 'The middle bench', 'The treasury men', 'The back bench'];
const TRIBES = ['The city tribes', 'The near farms', 'The hill tribes', 'The coast tribes', 'The far tribes'];
const CROWD = ['The shopkeepers', 'The old soldiers', 'The farmers in town', 'The freedmen', 'The men of means'];

/** The trial that waits, opened to be played. */
export function openCourt(s: GameState): Oratio | undefined {
  const t = s.player.trial, foe = t && s.people[t.playerRole === 'defendant' ? t.prosecutorId : t.defendantId];
  if (!t || !foe?.alive) return undefined;
  const kind = courtKind(s), mid = 0.5 + unbell(trialChance(s, 'self')) * DOUBT;
  const sizes = kind === 'jury' ? COURT_BENCHES.map((name) => ({ name, n: 10 })) : kind === 'people' ? TRIBES.map((name) => ({ name, n: 7 }))
    : kind === 'recoverers' ? ['first', 'second', 'third', 'fourth', 'fifth'].map((x) => ({ name: `The ${x} recoverer`, n: 1 }))
    : [{ name: 'His old friend', n: 1 }, { name: 'The lawyer', n: 1 }, { name: kind === 'prefect' ? 'The prefect' : 'The judge', n: 4 }, { name: 'The secretary', n: 1 }, { name: 'The youngest adviser', n: 1 }];
  const few = sizes[0].n === 1;
  return begin(s, 'court', foe.id, 6, () => seat(s, sizes, mid, few ? 0.16 : 0.15).map((b) => (few && kind !== 'recoverers' ? { ...b, alone: 1 as const } : b)), { n: 0 });
}
/** Why you cannot rise to this motion now; null when you can. */
export const cannotRise = (s: GameState): string | null => {
  const m = s.senate.motion, pc = player(s);
  return !m || m.route !== 'senate' || m.vetoed ? 'No motion is open to debate.' : !pc.senator || pc.exiled || !s.player.inRome ? 'Only a senator in the House may speak.' : m.playerSpoke ? 'You have already spoken.' : notAsked(s, m);
};
/** The House, to be won for the motion or against it. */
export function openCuria(s: GameState, side: 'for' | 'against'): Oratio | undefined {
  const m = s.senate.motion;
  if (!m || cannotRise(s)) return undefined;
  const foe = opponentFor(s, side, motionStance(m), m.proposerId) ?? faces(s, { foe: '' })[0];
  if (!foe) return undefined;
  const all = s.senate.seats.optimates + s.senate.seats.moderates + s.senate.seats.populares, here = m.day?.present ?? all;
  const sizes = (['populares', 'moderates', 'optimates'] as Faction[]).flatMap((f) => [0, 1].map((i) => ({ name: f + i, n: Math.max(1, Math.round((s.senate.seats[f] / all) * here / 2)), f })));
  return begin(s, 'curia', foe.id, m.day?.asked === 'late' ? 5 : 6, () => {
    const b = seat(s, sizes, 0.5, 0);
    for (let i = 0; i < 6; i++) { const y = m.support[sizes[i].f], mine = side === 'for' ? y : 1 - y, d = Math.min(0.09, mine - 0.02, 0.98 - mine); b[i].x = b[i].x0 = mine + (i % 2 ? d : -d); }
    return b;
  }, { n: 0 }, { side, mid: m.id });
}
/** One speech to the people for each time you stand, while the people choose. */
export const cannotCall = (s: GameState): string | null => (!s.player.candidacy ? 'You are not standing for anything.' : senateChooses(s) ? 'The Senate chooses now, not the people.' : !s.player.inRome ? 'You are not in Rome.' : s.player.candidacy.contio ? 'You have had your day on the Rostra.' : player(s).traits.includes('short_breath') ? 'You could not be heard from the Rostra.' : null);
export function openContio(s: GameState): Oratio | undefined {
  if (cannotCall(s)) return undefined;
  const r = s.player.candidacy!.rival, foe = (r && !r.withdrawn && s.people[r.id]?.alive ? s.people[r.id] : undefined) ?? faces(s, { foe: '' }).find((p) => p.opinion < 20) ?? faces(s, { foe: '' })[0];
  if (!foe) return undefined;
  s.player.candidacy!.contio = 1;
  return begin(s, 'contio', foe.id, 5, () => seat(s, CROWD.map((name) => ({ name, n: 12 })), clamp(0.35 + s.player.popularity / 300, 0.35, 0.65), 0.16), { n: 0 });
}

// ————— the other man —————
// in the House he is one speaker of many, and at a contio he only stands below and shouts; in court the day is half his
const force = (s: GameState, o: Oratio): number => clamp(0.75 + stat(theFoe(s, o)!, 'oratory') * 0.025, 0.8, 1.25) * (o.k === 'court' ? 1 : 0.65);
/** What he means to do next, seen before he does it. */
function intend(s: GameState, o: Oratio): OrIntent {
  const foe = theFoe(s, o)!, t = s.player.trial, was = o.next?.k, left = o.of - o.turn, open = o.benches.map((b, i) => ({ b, i }));
  // the man nobody announced (engine/trialTurn.ts), in the middle of a great trial
  if (o.k === 'court' && t && t.charge !== 'civil' && o.turn === 3 && !o.sprung) { const c = surprise(s), at = worst(o); o.sprung = 1; return { k: 'sprung', at, d: SPRUNG, tale: String(c.k), ...(c.w ? { who: String(c.w) } : {}) }; }
  const w: [OrIntent['k'], number][] = [['woo', 4], ['name', s.families[s.playerFamilyId].prestige < 25 || foe.traits.includes('wrathful') ? 2.5 : 1.4], ['noise', stat(foe, 'intrigue') >= 9 ? 2 : 1], ['guard', 1.2], ['storm', left <= 2 ? 3 : 0.4], ['witness', o.k === 'court' ? 2.6 : 0]];
  const free = w.filter(([k]) => k !== was || k === 'woo'), all = free.reduce((a, [, x]) => a + x, 0);
  let r = rand(s) * all, k = free[0][0];
  for (const [q, x] of free) { r -= x; if (r <= 0) { k = q; break; } }
  if (k === 'woo' || k === 'witness') { const soft = open.sort((a, b) => ripe(b.b) - ripe(a.b)); return { k, at: (chance(s, 0.7) ? soft[0] : pick(s, soft.slice(0, 3))).i, d: k === 'woo' ? WOO : BLOW }; }
  if (k === 'guard') return { k, at: open.sort((a, b) => a.b.x - b.b.x)[0].i, d: 0 };
  return { k, d: k === 'name' ? NAME * (s.families[s.playerFamilyId].prestige < 25 ? 1.3 : 1) : k === 'storm' ? STORM : 0 };
}
/** the bench where a word of his would tell most */
const ripe = (b: OrBench): number => b.n * Math.min(b.x, 0.7) * (b.hold ? 0.2 : 1);
const worst = (o: Oratio): number => o.benches.map((b, i) => ({ b, i })).sort((a, b) => ripe(b.b) - ripe(a.b))[0].i;

/** What his stroke will do to each bench if nothing is done about it. */
export function blow(s: GameState, o: Oratio, it = o.next, soften = 1): number[] {
  if (!it) return o.benches.map(() => 0);
  const f = force(s, o) * soften;
  return damp(o, o.benches.map((b, i) => ((it.at !== undefined && (b.hold || it.at !== i)) || !it.d ? 0 : -it.d * f * (b.hold ? 0.4 : 1) * (b.proof ? 0.55 : 1) * (b.man?.st === 'won' ? 0.5 : 1) * Math.min(1, b.x / 0.3))));
}
/** Nothing carries the whole room past REACH from where it began: the nearer to it, the less each word does. */
function damp(o: Oratio, d: number[]): number[] {
  const n = heads(o), was = o.benches.reduce((a, b) => a + b.n * (b.x - b.x0), 0) / n, by = o.benches.reduce((a, b, i) => a + b.n * d[i], 0) / n, r = REACH[o.k];
  if (!by || Math.sign(by) !== Math.sign(was)) return d;
  return d.map((x) => x * clamp((1 - Math.abs(was) / r) * 1.8, 0, 1));
}

// ————— what you can do —————
export interface Look { /** the chance it comes off */ p: number; /** what it does to each bench, in parts of it: if it does, and if not */ win: number[]; lose: number[]; /** it stops what he is about to do */ stops?: boolean; soften?: number; voice: number; money?: number; influence?: number; dignitas?: number }
/** What a thing is done to: a bench, the man before it, the man on the other side, or the whole room. */
export const aimOf = (k: OrKind): 'bench' | 'man' | 'foe' | 'room' => (k === 'man' ? 'man' : k === 'answer' || k === 'letters' ? 'foe' : k === 'stake' || k === 'pity' || k === 'advocate' ? 'room' : 'bench');
export const moves = (o: Oratio): OrKind[] => ['law', 'heart', 'wit', 'answer', 'hold', ...(o.benches.some((b) => b.man) ? ['man' as const] : []), ...o.hand];

/** Why it cannot be done now, in a few words; null when it can. */
export function barred(s: GameState, o: Oratio, k: OrKind, at?: number): string | null {
  if (o.over) return 'It is over';
  if (!moves(o).includes(k)) return 'You have nothing of the kind';
  if (o.used[k] && o.hand.includes(k) && (k !== 'witness' || o.used.witness! >= Math.min(2, s.player.trial?.prepared ?? 0))) return 'Done already';
  if ((VOICE[k] ?? 0) > o.voice) return 'Your voice is gone';
  if (k === 'answer' && (o.next?.k === 'guard' || o.next?.k === 'noise')) return 'He has said nothing to answer';
  if (k === 'purse' && s.player.money < bribeCost(s)) return 'Not enough money';
  if (k === 'advocate' && (!findAdvocate(s) || s.player.money < advocateCost(s))) return 'Not enough money';
  if (k === 'calls' && s.player.influence < CALLS_COST) return `You need ${CALLS_COST} influence`;
  if (k === 'friend' && !friend(s, o)) return 'He has gone';
  if (k === 'letters' && !letters(s, o)) return 'The letters are spent';
  const men = o.benches.filter((b) => b.man?.st === 'open' && !(b.man.seen && b.man.way === 'point'));
  if (k === 'man' && !men.length) return 'Nobody is left to be won so';
  if (at === undefined) return null;
  const b = o.benches[at];
  if (!b) return 'Nobody sits there';
  if (k === 'man') return !b.man ? 'You know nobody there' : b.man.st === 'won' ? 'He is with you' : b.man.st === 'lost' ? 'He will not look at you' : b.man.seen && b.man.way === 'point' ? 'Only the law of it will move him' : null;
  return null;
}
/** Every move open now, with its target. */
export function open(s: GameState, o: Oratio): { k: OrKind; at?: number }[] {
  return moves(o).flatMap((k) => (barred(s, o, k) ? [] : aimOf(k) === 'bench' || aimOf(k) === 'man' ? o.benches.map((_, at) => ({ k, at })).filter(({ at }) => !barred(s, o, k, at)) : [{ k }]));
}

const skill = (v: number): number => 0.5 + (v - 8) * 0.035;
/** What a move would do, before it is made: the window shows it, and the dice keep to it. */
export function look(s: GameState, o: Oratio, k: OrKind, at?: number): Look {
  const pc = player(s), zero = o.benches.map(() => 0), voice = VOICE[k] ?? 0, b = at === undefined ? undefined : o.benches[at];
  const say = oratory(s, o), learn = stat(pc, 'learning'), sly = stat(pc, 'intrigue'), loud = o.next?.k === 'noise' ? 0.22 : 0;
  const one = (x: number): number[] => damp(o, zero.map((_, i) => (i === at ? x : 0)));
  /** a bench that is nearly all yours has few left to win */
  const room = (q: OrBench): number => Math.min(1, (1 - q.x) / 0.3);
  if (PLEAS.includes(k) && b) {
    const base = k === 'law' ? skill((learn + say) / 2) + (o.k === 'court' ? (s.player.trial?.prepared ?? 0) * 0.02 : 0) : k === 'heart' ? skill(say) + (pc.traits.includes('famed_orator') ? 0.06 : 0) : skill((sly + say) / 2) + (pc.traits.includes('charismatic') ? 0.05 : 0);
    const fits = b.seen ? b.ear === k : undefined, p = clamp(base + (b.ear === k ? 0.12 : -0.06) - loud - (o.last[0]?.k === k ? 0.1 : 0), 0.1, 0.93);
    // the odds shown for a bench whose ear you do not know are the odds of a man who does not know it
    const shown = b.seen ? p : clamp(base - loud - (o.last[0]?.k === k ? 0.1 : 0), 0.1, 0.93);
    const again = 0.5 ** [...b.heard].filter((c) => c === k[0]).length, worth = WORD * (b.ear === k ? 1.2 : fits === false || b.seen ? 0.5 : 0.75) * again * (o.next?.k === 'guard' && o.next.at === at ? 0.5 : 1) * (k === 'law' ? 1.05 : 1) * (o.last[0]?.k === k ? 0.75 : 1);
    const win = zero.map((_, i) => (i === at ? worth * room(o.benches[i]) : k === 'heart' && Math.abs(i - at!) === 1 ? worth * 0.2 * room(o.benches[i]) : 0));
    return { p: shown, win: damp(o, win), lose: one(k === 'wit' ? -0.05 : k === 'heart' ? -0.08 : -0.01), voice, ...(k === 'wit' ? { soften: 0.45 } : {}) };
  }
  switch (k) {
    case 'hold': return { p: 1, win: one(GUARD), lose: zero, voice };
    case 'answer': {
      if (!o.next) return { p: 0, win: zero, lose: zero, voice };
      const it = o.next.k, base = it === 'woo' ? skill(say) : it === 'witness' ? skill((say + learn) / 2) : it === 'sprung' ? skill((say + sly) / 2) + (o.next!.tale === 'liar' ? 0.15 : 0) : it === 'name' ? skill(say) + (pc.traits.includes('calm') ? 0.08 : 0) : skill((sly + say) / 2);
      const back = o.next!.at === undefined ? zero.map(() => 0.02) : zero.map((_, i) => (i === o.next!.at ? 0.08 : 0));
      return { p: clamp(base + 0.02, 0.1, 0.92), win: damp(o, back), lose: zero, stops: true, voice };
    }
    case 'man': {
      const m = b!.man!, p = s.people[m.id];
      if (!m.seen) return { p: 1, win: one(0.04), lose: zero, voice };
      return { p: m.way === 'fear' ? clamp(skill(sly) + (s.sflags.dirtOn === p?.familyId ? 0.25 : 0), 0.15, 0.95) : m.way === 'proud' ? clamp(0.75 + (p?.opinion ?? 0) / 200, 0.4, 0.95) : 1, win: one(MAN * Math.max(0.35, room(b!))), lose: one(m.way === 'fear' ? -0.12 : 0), voice, ...(m.way === 'proud' ? { dignitas: -2 } : {}) };
    }
    case 'stake': return { p: clamp(0.34 + (say - 8) * 0.03 + (share(o) - 0.5) * 0.6 - loud, 0.12, 0.75), win: damp(o, o.benches.map((q) => STAKE * Math.max(0.4, room(q)))), lose: damp(o, zero.map(() => -STAKE)), voice };
    case 'witness': return { p: Math.min(0.9, 0.4 + (s.player.trial?.prepared ?? 0) * 0.17), win: one(WORD * 1.1 * Math.max(0.4, b ? room(b) : 1)), lose: one(-0.06), voice };
    case 'pity': return { p: 1, win: damp(o, o.benches.map((q) => (q.ear === 'heart' ? 0.1 : 0.03) * room(q))), lose: zero, voice };
    case 'friend': { const f = friend(s, o); return { p: clamp(skill(f ? stat(f, 'oratory') : 6) + 0.1, 0.2, 0.92), win: one(WORD * 0.7 * (b ? room(b) : 1)), lose: zero, voice }; }
    case 'calls': return { p: 1, win: one(CALLS * (b ? room(b) : 1)), lose: zero, voice, influence: -CALLS_COST };
    case 'purse': return { p: 1, win: one(SILVER * (b ? room(b) : 1)), lose: zero, voice, money: -bribeCost(s) };
    case 'advocate': return { p: 1, win: zero, lose: zero, voice, money: -advocateCost(s) };
    case 'letters': return { p: 1, win: damp(o, o.benches.map((q) => 0.07 * room(q))), lose: zero, stops: true, voice };
    default: return { p: 0, win: zero, lose: zero, voice };
  }
}

// ————— a turn —————
const shift = (o: Oratio, d: number[]): number[] => o.benches.map((b, i) => { const was = b.x; b.x = clamp(b.x + d[i], 0.02, 0.98); return b.x - was; });

/** You do one thing, and he does what he was about to do. False when it could not be done. */
export function act(s: GameState, k: OrKind, at?: number): boolean {
  const o = s.oratio;
  if (!o || barred(s, o, k, at) || ((aimOf(k) === 'bench' || aimOf(k) === 'man') && at === undefined)) return false;
  const l = look(s, o, k, at), b = at === undefined ? undefined : o.benches[at], pc = player(s), it = o.next;
  // a man who speaks to a bench he cannot read finds out by speaking
  const p = PLEAS.includes(k) && b && !b.seen ? clamp(l.p + (b.ear === k ? 0.12 : -0.06), 0.1, 0.93) : l.p;
  const ok = p >= 1 || rand(s) < p, sounded = k === 'man' && !b!.man!.seen;
  const mine = shift(o, ok ? l.win : l.lose);
  o.voice = clamp(o.voice - l.voice, 0, o.full);
  o.used[k] = (o.used[k] ?? 0) + 1;
  if (l.money) { s.player.money += l.money; o.paid = (o.paid ?? 0) - l.money; }
  if (l.influence) { s.player.influence += l.influence; o.spent = (o.spent ?? 0) - l.influence; }
  if (l.dignitas) pc.dignitas = Math.max(0, pc.dignitas + l.dignitas);
  if (b && aimOf(k) === 'bench') b.seen = 1;
  if (PLEAS.includes(k) && b) {
    b.heard += k[0];
    if (k === 'law' && ok) b.proof = 1;
    if (b.man) { b.man.seen = 1; if (k === 'law' && ok && b.man.st === 'open' && b.man.way === 'point') { b.man.st = 'won'; const more = shift(o, look(s, o, 'man', at).win); mine[at!] += more[at!]; } }
  }
  if (k === 'hold') b!.hold = 1;
  if (k === 'wit' && ok || k === 'answer' && ok) o.shamed = (o.shamed ?? 0) + 1;
  if (k === 'man') { if (sounded) b!.man!.seen = 1; else settleMan(s, o, b!.man!, ok); }
  if (k === 'friend') { const f = friend(s, o)!; o.friend = f.id; if (!bonded(s, f.id, 'gratia')) addBond(s, 'gratia', f.id, 'he got up and spoke for you when you asked him'); }
  if (k === 'purse') { s.player.bribeRisk += 20 + 10 * (s.flags.juryBribes ?? 0); s.flags.juryBribes = (s.flags.juryBribes ?? 0) + 1; }
  if (k === 'advocate') { const a = findAdvocate(s)!; o.adv = stat(a, 'oratory'); o.advocate = a.id; o.voice = Math.min(o.full, o.voice + 2); addOpinion(a, 3, 'You retained him'); }
  if (k === 'letters') { const f = theFoe(s, o)!; if (s.sflags.dirtOn === f.familyId) delete s.sflags.dirtOn; if (s.sflags.witnessAgainst === f.id) delete s.sflags.witnessAgainst; }
  const stopped = !!l.stops && ok, his = stopped ? o.benches.map(() => 0) : shift(o, blow(s, o, it, l.soften && ok ? l.soften : 1));
  o.last = [{ k, ...(at === undefined ? {} : { at }), ok, d: mine, ...(sounded ? { read: 1 as const } : {}), ...(it ? { his: { ...it, d: 0 }, hd: his } : {}), ...(stopped ? { stopped: 1 as const } : {}) }];
  for (const q of o.benches) { if (q.hold) { q.hold--; if (!q.hold) delete q.hold; } }
  o.turn++;
  if (o.turn > o.of) { o.over = 1; delete o.next; } else o.next = intend(s, o);
  return true;
}
/** What it cost to win him, or to try. */
export function settleMan(s: GameState, o: Oratio, m: OrMan, ok: boolean): void {
  const p = s.people[m.id]; m.st = ok ? 'won' : 'lost';
  if (!p) return;
  const matter = o.k === 'curia' ? 'in the debate' : o.k === 'court' ? 'at your trial' : 'before the people';
  if (m.way === 'debt') { const f = s.player.favours.find((x) => x.personId === p.id && x.dir === 'due'); if (f) s.player.favours = s.player.favours.filter((x) => x !== f); else dissolve(s, p.id, 'beneficium'); addOpinion(p, 5, 'He repaid what he owed you'); }
  else if (m.way === 'price') { s.player.favours.push({ personId: p.id, dir: 'owed', year: s.year, reason: `he stood by you ${matter}` }); addOpinion(p, 4, 'You promised him a service'); }
  else if (m.way === 'clause') addOpinion(p, 5, 'You changed a clause for him');
  else if (m.way === 'hush') addOpinion(p, 5, 'You kept quiet for him in the House');
  else if (m.way === 'proud') addOpinion(p, ok ? 6 : 1, 'You gave way to him before everybody');
  else if (m.way === 'fear') { addOpinion(p, ok ? -15 : -10, ok ? 'You let him see what you knew' : 'You tried to frighten him'); if (s.sflags.dirtOn === p.familyId) delete s.sflags.dirtOn; }
}
/** You have said enough: the rest of the day is his, one stroke of it, and then they vote. */
export function sitDown(s: GameState): void {
  const o = s.oratio;
  if (!o || o.over) return;
  if (o.mine) { rest(s); return; }
  if (o.floor) { callVote(s); return; }
  if (o.crowd) { stepDown(s); return; }
  if (o.next && o.turn > 1) shift(o, blow(s, o));
  o.over = 1; delete o.next; o.last = [];
}

// ————— what came of it —————
export interface Ended { k: OrSetting; won: boolean; /** what is told: a verdict, or how the House or the crowd took it */ text: string; yours: number; all: number; /** who remembers what, in a few words */ after: string[] }
/** What the two of you, and the men who were asked, take home. */
function aftermath(s: GameState, o: Oratio): string[] {
  const out: string[] = [], foe = theFoe(s, o);
  for (const b of o.benches) if (b.man && b.man.st !== 'open' && !b.man.bought) {
    const p = s.people[b.man.id]; if (!p) continue;
    const n = shortName(p);
    if (b.man.st === 'lost') out.push(`${n} will not forget it`);
    else if (b.man.way === 'price') out.push(`You owe ${n} a service`);
    else if (b.man.way === 'debt') out.push(`${n} owes you nothing now`);
    else if (b.man.way === 'fear') out.push(`${n} hates you for it`);
    else if (b.man.way === 'point') { addOpinion(p, 4, 'He heard you argue a case'); out.push(`${n} thinks better of you`); }
    else if (b.man.way === 'clause') out.push(`${n} has his clause`);
    else if (b.man.way === 'hush') out.push(`${n} knows that you kept quiet for him`);
    else out.push(`${n} is pleased with himself`);
  }
  if (o.friend && s.people[o.friend]) out.push(`You owe ${shortName(s.people[o.friend])} for his speech`);
  if (foe?.alive && (o.shamed ?? 0) >= 2) { addOpinion(foe, -8, 'You shamed him before everybody'); remember(s, foe.familyId, `you shamed ${shortName(foe)} before everybody`, 'insult'); out.push(`${shortName(foe)} was made to look small`); }
  return out;
}
/** Close the play and let the game's own rules decide, from where the room stands. */
export function close(s: GameState): Ended | undefined {
  const o = s.oratio;
  if (!o) return undefined;
  sitDown(s);
  const e = o.k === 'court' ? closeCourt(s, o) : o.k === 'curia' ? closeCuria(s, o) : closeContio(s, o);
  delete s.oratio;
  return e;
}
/** Set the trial's edge so that the chance the courts work out is the one the benches show. */
export function setChance(s: GameState, p: number): void {
  const t = s.player.trial!;
  for (let i = 0; i < 40; i++) { const d = p - trialChance(s, 'self'); if (Math.abs(d) < 0.001) break; t.edge = (t.edge ?? 0) + d; }
}
function closeCourt(s: GameState, o: Oratio): Ended {
  const t = s.player.trial, all = heads(o), pe = s.pending.find((p) => p.eventId === 'trial_day'), was = s.stats.trialsWon;
  if (!t) return { k: 'court', won: false, text: '', yours: 0, all, after: [] };
  setChance(s, standing(o));
  const after = aftermath(s, o);
  // the verdict goes through the courts' own scene, so that the day-book, the bonds and the evening after it are the same
  s.pending = [{ ...(pe ?? {}), eventId: 'trial_verdict', ctx: { charge: t.charge, o: 0 } }, ...s.pending.filter((p) => p !== pe)];
  const text = resolveEvent(s, 0), won = s.stats.trialsWon > was, half = Math.floor(all / 2), at = Math.round(share(o) * all), tilt = Math.round(Math.abs(at - all / 2) * 0.35);
  // the doubters at the urn: the count agrees with the verdict, and is near what the benches showed
  return { k: 'court', won, text, yours: won ? Math.max(half + 1 + (at > half ? 0 : tilt % 3), at) : Math.min(half - (at <= half ? 0 : tilt % 3), at), all, after };
}
function closeCuria(s: GameState, o: Oratio): Ended {
  const m = s.senate.motion;
  if (!m || m.id !== o.mid) return { k: 'curia', won: false, text: '', yours: 0, all: 0, after: [] };
  const dir = o.side === 'for' ? 1 : -1, d = share(o) - o.benches.reduce((a, b) => a + b.n * b.x0, 0) / heads(o), st = motionStance(m);
  m.support = supportNow(o, m.support);
  m.playerSpoke = true; m.playerStance = o.side; s.flags.maidenDone = 1; // he has been heard: no "first sentence" after this
  // what a speech was worth before (senate.ts speak), by how the House took the whole of it
  const how = d >= 0.07 ? 'triumph' : d >= 0.02 ? 'success' : d > -0.03 ? 'mixed' : 'failure';
  for (const f of FACTIONS) addStanding(s, f, Math.round(dir * st[f] * (how === 'triumph' ? 6 : 4)));
  const dig = how === 'triumph' ? 6 : how === 'success' ? 3 : how === 'failure' ? -2 : 0, inf = how === 'triumph' ? 4 : how === 'success' ? 2 : 0, after = aftermath(s, o);
  const foe = theFoe(s, o);
  if (foe) { addOpinion(foe, -4, `You spoke against him in the House over "${m.title}"`); s.sflags.curiaClash = `${foe.id}|${s.year}|${d > 0 ? 1 : 0}|${m.title.replace(/\|/g, ' ')}`; }
  const [yes, no] = projectedVotes(s, m), mine = o.side === 'for' ? yes : no;
  return { k: 'curia', won: o.side === 'for' ? yes > no : no >= yes, text: fx.join(HOW[how], dig ? fx.dignitas(s, dig) : '', inf ? fx.influence(s, inf) : ''), yours: mine, all: yes + no, after };
}
const HOW = { triumph: 'The benches roar when you sit down', success: 'Heads nod along the benches', mixed: 'Few minds have changed', failure: 'The House is colder than when you rose' };
/** The support in each bloc as the benches stand. */
export function supportNow(o: Oratio, was: Record<Faction, number>): Record<Faction, number> {
  const dir = o.side === 'for' ? 1 : -1, out = { ...was };
  for (const f of FACTIONS) { const b = o.benches.filter((x) => x.f === f), n = b.reduce((a, x) => a + x.n, 0); if (n) out[f] = clamp(was[f] + (dir * b.reduce((a, x) => a + x.n * (x.x - x.x0), 0)) / n, 0.01, 0.99); }
  return out;
}
/** The canvass a speech is worth on top of the crowd's favour: at the best, a good day of shaking hands. */
export const canvassOf = (o: Oratio): number => { const d = share(o) - o.benches.reduce((a, b) => a + b.n * b.x0, 0) / heads(o); return clamp(Math.round(0.5 + d * 20), -1, 3); };
const unrest = (s: GameState, d: number): string => { s.world.plebUnrest = clamp(s.world.plebUnrest + d, 0, 100); return `unrest +${d}`; };
function closeContio(s: GameState, o: Oratio): Ended {
  const c = s.player.candidacy, gain = canvassOf(o), after = aftermath(s, o);
  if (c) c.effort = Math.max(0, c.effort + gain);
  // the crowd's favour is what a speech from the Rostra always gave (engine/actions.ts speech_rostra)
  // a riot is the speaker's, whoever threw the first stone
  if (o.crowd?.riot) return { k: 'contio', won: false, text: fx.join('It ends with broken heads, and the Senate asks who spoke', gain ? `campaign ${gain < 0 ? '−' : '+'}${Math.abs(gain)}` : '', fx.popularity(s, 2), fx.dignitas(s, -4), fx.standing(s, 'optimates', -4), fx.standing(s, 'moderates', -3), unrest(s, 8)), yours: Math.round(share(o) * heads(o)), all: heads(o), after };
  return { k: 'contio', won: gain >= 1, text: fx.join(gain >= 3 ? 'They follow you home, shouting your name' : gain >= 1 ? 'They will remember your name' : 'They go back to their dinners', gain ? `campaign ${gain < 0 ? '−' : '+'}${Math.abs(gain)}` : '', fx.popularity(s, gain >= 3 ? 9 : gain >= 1 ? 5 : -2), gain >= 3 ? fx.dignitas(s, 2) : ''), yours: Math.round(share(o) * heads(o)), all: heads(o), after };
}

// ————— settled quickly: the same odds as before —————
/** The trial by the three old steps, each taken the way that promises most. */
export function settleCourt(s: GameState): Ended | undefined {
  if (!s.player.trial) return undefined;
  delete s.oratio;
  const was = s.stats.trialsWon, step = (id: string, i: number): string => { if (s.pending[0]?.eventId !== id) return ''; return resolveEvent(s, i); };
  const can = (id: string, i: number): boolean => { const o = EVENTS[id].options[i]; return !o.blocked?.(s, {}); };
  if (s.pending[0]?.eventId !== 'trial_day') { const pe = s.pending.find((p) => p.eventId === 'trial_day'); if (!pe) return undefined; s.pending = [pe, ...s.pending.filter((p) => p !== pe)]; }
  const own = Math.min(0.9, 0.4 + s.player.trial.prepared * 0.17) * 0.1 - 0.03, cross = fx.checkChance(s, 'oratory', 9) * 0.17 - 0.07;
  step('trial_day', can('trial_day', 2) ? 2 : can('trial_day', 3) && Math.max(own, cross) < 0.05 ? 3 : own > cross ? 0 : 1);
  const law = fx.checkChance(s, 'learning', 8) * 0.08 - 0.02, heart = fx.checkChance(s, 'oratory', 10) * 0.2 - 0.08;
  step('trial_speech', law > heart ? 0 : 1);
  const text = step('trial_verdict', 0);
  return { k: 'court', won: s.stats.trialsWon > was, text, yours: 0, all: 0, after: [] };
}
/** The argument with the best odds, for a speech that is not played. */
export const bestArgument = (s: GameState, side: 'for' | 'against'): Argument => (['tradition', 'people', 'pragmatism'] as Argument[]).reduce((a, b) => (speechChance(s, b, side) > speechChance(s, a, side) ? b : a));
export const settleCuria = (s: GameState, side: 'for' | 'against') => speak(s, side, bestArgument(s, side));

/** From here on a contest is not worth a game: it is settled, and seen in one picture. */
export const SAFE = 0.95;
export const foregone = (s: GameState): boolean => !!s.player.trial && trialChance(s, 'self') >= SAFE;

/** The scene in the queue that is played and not read, when the player wants it so (ui/oratio.tsx). */
export const playable = (s: GameState): boolean => s.pending[0]?.eventId === 'trial_day' && !!s.player.trial && !!s.people[s.player.trial.playerRole === 'defendant' ? s.player.trial.prosecutorId : s.player.trial.defendantId]?.alive;
/** The House may lose its motion, or a trial its accuser, while a saved play waits: then there is nothing to go on with. */
export function stale(s: GameState): boolean {
  const o = s.oratio;
  return !!o && (!theFoe(s, o)?.alive || (o.k === 'curia' ? s.senate.motion?.id !== o.mid || !o.floor : o.k === 'court' ? !playable(s) || !o.mine : !s.player.candidacy || !o.crowd));
}
