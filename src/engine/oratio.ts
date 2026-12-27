// Three days before an audience (R718): a trial, the debate on a motion, a speech to the people. Since R730 they are three
// games: the court is played with proofs (engine/causa.ts), the House with men on a floor (engine/curiaFloor.ts), the Rostra
// with a crowd that has a temper (engine/turba.ts). This is what they share: five or six benches, how each day opens, and what
// comes of it.
//
// It begins from the numbers the game already has (courts.ts trialChance, the motion's support, the canvass) and ends in
// them: a court's benches are the chance turned into men (seat), and the men are turned back into the chance (standing).
// No play can carry the room as a whole more than REACH from where it began, so a near thing can be turned and a hopeless
// one cannot. Pure: no window, no words longer than a label. The words are in data/oratioWords.ts.
import { honosOf } from './honosState';
import { dirtW, spendHold } from './indicia';
import type { Faction, GameState, Oratio, OrBench, OrMan, OrSetting, Person } from './types';
import { clamp, shuffle } from './rng';
import { bondsWith, dissolve } from './bonds';
import { followers } from './followingState';
import { courtKind } from './bench';
import { kinOfFoe, trialChance } from './courts';
import { EVENTS, resolveEvent } from './events';
import { inRomeNow, stateEnemy } from './presence';
import { remember } from './rivalState';
import { opponentFor } from './altercatio';
import { inHouse, notAsked } from './curiaDay';
import { FACTIONS, motionStance, projectedVotes, seniority, speak, speechChance, type Argument } from './senate';
import { deal, rest } from './causa';
import { callVote, gather } from './curiaFloor';
import { assemble, stepDown } from './turba';
import { senateChooses } from './elections';
import { pickRival, rivalCandidate } from './rivalCands';
import { addOpinion, addStanding, player, rankOf, shortName, stat, wearsPurple } from './util';
import * as fx from './effects';

/** How far the whole room can be carried from where it stood, as a part of it. */
export const REACH: Record<OrSetting, number> = { court: 0.13, curia: 0.12, contio: 0.2 };
/** How much of a jury makes up its mind only at the urn: the width of the doubt between the benches and the verdict. */
const DOUBT = 0.1;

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
  if (dirtW(s, p) || p.traits.some((t) => t === 'greedy' || t === 'deceitful' || t === 'craven')) return 'fear';
  if (p.traits.some((t) => t === 'honest' || t === 'scholarly' || t === 'stoic')) return 'point';
  if (rankOf(s, p) > rankOf(s, player(s)) || p.traits.includes('wrathful')) return 'proud';
  return 'price';
}

/** Benches of so many men about a middle, uneven as rooms are, with an ear for one kind of speech each. */
function seat(s: GameState, sizes: { name: string; n: number; f?: Faction }[], mid: number, uneven: number): OrBench[] {
  const off = shuffle(s, sizes.map((_, i) => (sizes.length > 1 ? (i / (sizes.length - 1)) * 2 - 1 : 0))), all = sizes.reduce((a, b) => a + b.n, 0), lean = sizes.reduce((a, b, i) => a + b.n * off[i], 0) / all;
  const ears = shuffle(s, sizes.map((_, i) => EARS[i % 3])), known = knows(s);
  return sizes.map((b, i) => { const x = clamp(mid + (off[i] - lean) * uneven, 0.03, 0.97); return { ...b, x, x0: x, ear: ears[i], heard: '', ...(known || i % 2 ? { seen: 1 as const } : {}) }; });
}
/** Letters that would hurt the man on the other side (courts.ts: an informer's dirt, a witness turned). */
export const letters = (s: GameState, o: Oratio): boolean => { const p = theFoe(s, o); return !!p && (dirtW(s, p) > 0 || s.sflags.witnessAgainst === p.id); };
/** A friend who is in the room and can speak. */
export function friend(s: GameState, o: Oratio): Person | undefined {
  const on = o.benches.map((b) => b.man?.id);
  return [...followers(s), ...(s.player.bonds ?? []).filter((b) => b.kind === 'amicitia' && b.broken === undefined).map((b) => s.people[b.pid])]
    .filter((p): p is Person => !!p?.alive && !p.exiled && p.gender === 'm' && p.opinion >= 0 && p.id !== o.foe && !on.includes(p.id) && inRomeNow(s, p) && !stateEnemy(s, p) && !(o.k === 'court' && kinOfFoe(s, p)))
    .sort((a, b) => stat(b, 'oratory') - stat(a, 'oratory'))[0];
}

function begin(s: GameState, k: OrSetting, foe: string, of: number, benches: (o: Oratio) => OrBench[], more: Partial<Oratio> = {}): Oratio {
  const pc = player(s), voice = clamp(5 + Math.floor((stat(pc, 'oratory') - 6) / 4) - (s.player.stress > 70 ? 1 : 0) - (pc.traits.includes('short_breath') ? 2 : 0), 3, 8);
  const o: Oratio = { k, foe, turn: 1, of, voice, full: voice, benches: [], hand: [], used: {}, ...more };
  o.benches = benches(o);
  // three games: proofs (engine/causa.ts), men (engine/curiaFloor.ts), a crowd (engine/turba.ts)
  if (k === 'court') deal(s, o); else if (k === 'curia') gather(s, o, faces(s, o)); else assemble(s, o);
  return (s.oratio = o);
}

/** Who sat on a jury: senators only, till Gaius Gracchus gave the courts to the knights (122 BC); senators again under Sulla
 *  (81 BC); three panels from 70 BC, the treasury men among them till Caesar sent them home (46 BC). Appian, Civil Wars
 *  1.22; Velleius 2.32; Asconius on the speech against Piso; Suetonius, Julius 41. */
export const courtBenches = (year: number): string[] => (year < -122 || (year >= -81 && year < -70)
  ? ['The front bench', 'The old senators', 'The middle bench', 'The new senators', 'The back bench']
  : year < -81 ? ['The front bench', 'The tax-farmers', 'The middle bench', 'The landed knights', 'The back bench']
    : ['The front bench', 'The knights', 'The middle bench', year < -46 ? 'The treasury men' : 'The senators', 'The back bench']);
const TRIBES = ['The city tribes', 'The near farms', 'The hill tribes', 'The coast tribes', 'The far tribes'];
const CROWD = ['The shopkeepers', 'The old soldiers', 'The farmers in town', 'The freedmen', 'The men of means'];

/** The trial that waits, opened to be played. */
export function openCourt(s: GameState): Oratio | undefined {
  const t = s.player.trial, foe = t && s.people[t.playerRole === 'defendant' ? t.prosecutorId : t.defendantId];
  if (!t || !foe?.alive) return undefined;
  const kind = courtKind(s), mid = 0.5 + unbell(trialChance(s, 'self')) * DOUBT;
  const sizes = kind === 'jury' ? courtBenches(s.year).map((name) => ({ name, n: 10 })) : kind === 'people' ? TRIBES.map((name) => ({ name, n: 7 }))
    : kind === 'recoverers' ? ['first', 'second', 'third', 'fourth', 'fifth'].map((x) => ({ name: `The ${x} recoverer`, n: 1 }))
    : [{ name: 'His old friend', n: 1 }, { name: 'The lawyer', n: 1 }, { name: kind === 'prefect' ? 'The prefect' : 'The judge', n: 4 }, { name: 'The secretary', n: 1 }, { name: 'The youngest adviser', n: 1 }];
  const few = sizes[0].n === 1;
  return begin(s, 'court', foe.id, 6, () => seat(s, sizes, mid, few ? 0.16 : 0.15).map((b) => (few && kind !== 'recoverers' ? { ...b, alone: 1 as const } : b)));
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
  const his = side === 'for' ? honosOf(s) : undefined, against = his?.motion === m.id ? s.people[his.foe] : undefined; // the man who has gone round against it (engine/honos.ts)
  const foe = (against?.alive && against.senator && !against.exiled && inRomeNow(s, against) ? against : undefined) ?? opponentFor(s, side, motionStance(m), m.proposerId) ?? faces(s, { foe: '' })[0];
  if (!foe) return undefined;
  const all = s.senate.seats.optimates + s.senate.seats.moderates + s.senate.seats.populares, here = m.day?.present ?? all;
  const sizes = (['populares', 'moderates', 'optimates'] as Faction[]).flatMap((f) => [0, 1].map((i) => ({ name: f + i, n: Math.max(1, Math.round((s.senate.seats[f] / all) * here / 2)), f })));
  return begin(s, 'curia', foe.id, m.day?.asked === 'late' ? 5 : 6, () => {
    const b = seat(s, sizes, 0.5, 0);
    for (let i = 0; i < 6; i++) { const y = m.support[sizes[i].f], mine = side === 'for' ? y : 1 - y, d = Math.min(0.09, mine - 0.02, 0.98 - mine); b[i].x = b[i].x0 = mine + (i % 2 ? d : -d); }
    return b;
  }, { side, mid: m.id });
}
/** One speech to the people for each time you stand, while the people choose. */
export const cannotCall = (s: GameState): string | null => (!s.player.candidacy ? 'You are not standing for anything.' : senateChooses(s) ? 'The Senate chooses now, not the people.' : !s.player.inRome ? 'You are not in Rome.' : s.player.candidacy.contio ? 'You have had your day on the Rostra.' : player(s).traits.includes('short_breath') ? 'You could not be heard from the Rostra.' : null);
export function openContio(s: GameState): Oratio | undefined {
  if (cannotCall(s)) return undefined;
  // the man against you is one who stands for the same place, and he stays that man to the polls
  const against = rivalCandidate(s) ?? pickRival(s), foe = (against?.alive ? against : undefined) ?? faces(s, { foe: '' }).find((p) => p.opinion < 20) ?? faces(s, { foe: '' })[0];
  if (!foe) return undefined;
  s.player.candidacy!.contio = 1; if (foe === against) s.player.candidacy!.face = foe.id;
  return begin(s, 'contio', foe.id, 5, () => seat(s, CROWD.map((name) => ({ name, n: 12 })), clamp(0.35 + s.player.popularity / 300, 0.35, 0.65), 0.16));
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
  else if (m.way === 'fear') { addOpinion(p, ok ? -15 : -10, ok ? 'You let him see what you knew' : 'You tried to frighten him'); spendHold(s, p); }
}
/** You have said enough: the rest of the day is his, one stroke of it, and then they vote. */
export function sitDown(s: GameState): void {
  const o = s.oratio;
  if (!o || o.over) return;
  if (o.mine) rest(s); else if (o.floor) callVote(s); else stepDown(s);
}

// ————— what came of it —————
export interface Ended { k: OrSetting; won: boolean; /** the House: more of it, or less, is with him than when he rose */ up?: 1 | -1; /** what is told: a verdict, or how the House or the crowd took it */ text: string; yours: number; all: number; /** who remembers what, in a few words */ after: string[]; /** he brought the case: the trial itself is gone once it is judged, and the tablets would turn round */ accuser?: true }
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
const accuses = (s: GameState): true | undefined => (s.player.trial?.playerRole === 'prosecutor' ? true : undefined);
function closeCourt(s: GameState, o: Oratio): Ended {
  const t = s.player.trial, all = heads(o), pe = s.pending.find((p) => p.eventId === 'trial_day'), was = s.stats.trialsWon;
  if (!t) return { k: 'court', won: false, text: '', yours: 0, all, after: [] };
  setChance(s, standing(o));
  const after = aftermath(s, o), accuser = accuses(s);
  // the verdict goes through the courts' own scene, so that the day-book, the bonds and the evening after it are the same
  s.pending = [{ ...(pe ?? {}), eventId: 'trial_verdict', ctx: { charge: t.charge, o: 0 } }, ...s.pending.filter((p) => p !== pe)];
  const text = resolveEvent(s, 0), won = s.stats.trialsWon > was, half = Math.floor(all / 2), at = Math.round(share(o) * all), tilt = Math.round(Math.abs(at - all / 2) * 0.35);
  // the doubters at the urn: the count agrees with the verdict, and is near what the benches showed
  return { k: 'court', won, text, yours: won ? Math.max(half + 1 + (at > half ? 0 : tilt % 3), at) : Math.min(Math.ceil(all / 2) - 1 - (at <= half ? 0 : tilt % 3), at), all, after, ...(accuser ? { accuser } : {}) };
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
  const [yes, no] = inHouse(m, projectedVotes(s, m)), mine = o.side === 'for' ? yes : no; // of the men in the House today, as the line over the speech counts them
  return { k: 'curia', won: o.side === 'for' ? yes > no : no >= yes, up: d > 0 ? 1 : -1, text: fx.join(HOW[how], dig ? fx.dignitas(s, dig) : '', inf ? fx.influence(s, inf) : ''), yours: mine, all: yes + no, after };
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
  const accuser = accuses(s), law = fx.checkChance(s, 'learning', 8) * 0.08 - 0.02, heart = fx.checkChance(s, 'oratory', 10) * 0.2 - 0.08;
  step('trial_speech', law > heart ? 0 : 1);
  const text = step('trial_verdict', 0);
  return { k: 'court', won: s.stats.trialsWon > was, text, yours: 0, all: 0, after: [], ...(accuser ? { accuser } : {}) };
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
