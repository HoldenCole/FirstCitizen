// Pure helpers for rival houses (no events), so elections, the Senate and courts can use them
// without import cycles. The plans themselves run in rivals.ts.
import type { Family, GameState, Person, RivalPlan, Rival } from './types';
import { clericHouse } from '../data/contemporaries';
import { absMonth } from './courts';
import { age, byFamily, wearsPurple } from './util';
import { chance, pick } from './rng';
import { fathersTime } from './childState';
import { imperialNames } from './factionNames';
import { inRomeNow, stateEnemy } from './presence';

export interface PlanDef { name: string; verb: string; months: number; done: string }

export const PLANS: Record<RivalPlan, PlanDef> = {
  consulship: { name: 'The consulship', verb: 'canvassing the centuries for the consulship', months: 40, done: 'He stands with every client and every debtor in Rome behind him' },
  prosecution: { name: 'Revenge in the courts', verb: 'collecting witnesses against you', months: 36, done: 'He lays a charge against you' },
  marriage: { name: 'A marriage against you', verb: 'arranging a marriage with a great house', months: 30, done: 'A great house is bound to him, and turns against you' },
  coalition: { name: 'A coalition in the Senate', verb: 'gathering senators to vote down whatever you propose', months: 24, done: 'His bloc will vote against your motions for a year' },
};

/** From AD 14 the Senate chose the magistrates, and a consul was the man Caesar named (commendatio): no one canvassed
 *  the centuries for it any more (elections.ts senateChooses; tested here directly, to keep this module a leaf). */
const byNomination = (s: GameState) => imperialNames(s) && s.year >= 14;
/** What a rival is doing toward his plan, in the words of the age: "canvassing the centuries for the consulship" in
 *  the Republic, "seeking Caesar's nomination for the consulship" under the emperors. */
export function planVerb(s: GameState, plan: RivalPlan): string {
  return plan === 'consulship' && byNomination(s) ? "courting Caesar's freedmen and friends for a nomination to the consulship" : PLANS[plan].verb;
}
/** What a finished plan has done, in the words of the age (see planVerb). */
export function planDone(s: GameState, plan: RivalPlan): string {
  return plan === 'consulship' && byNomination(s) ? "Caesar has named him among his candidates for the consulship, and the Senate does not vote against Caesar's man" : PLANS[plan].done;
}

/** The reigning princeps when he is not you, read straight from the state (court.ts has the same test, but it imports
 *  the events, and this module must stay free of them). */
export function caesar(s: GameState): Person | undefined {
  if (s.era !== 'principate' || !s.princepsId || s.princepsId === s.playerId) return undefined;
  const p = s.people[s.princepsId];
  return p?.alive ? p : undefined;
}
/** Caesar's own house is never one rival house among others, scheming against a private man. */
export const caesarsHouse = (s: GameState): string | undefined => caesar(s)?.familyId;

export const rivals = (s: GameState): Rival[] => (s.rivals ?? []).filter((r) => s.families[r.famId] && r.famId !== caesarsHouse(s) && headOf(s, s.families[r.famId]));

export function headOf(s: GameState, f: Family): Person | undefined {
  if (clericHouse(f)) return undefined;
  // a man in arms against the state leads no house in Rome: another of the name does, or nobody (R547)
  const men = (byFamily(s)[f.id] ?? []).filter((p) => p.familyId === f.id && p.alive && p.gender === 'm' && !p.exiled && age(s, p) >= 20 && !stateEnemy(s, p));
  // the head whom the page of its members names, while he can lead it (R848)
  return men.find((p) => p.id === f.headId) ?? men.sort((a, b) => b.dignitas - a.dignitas)[0];
}
/** The man of a hostile house who can stand in front of you in Rome this month: its head, or, while he governs or fights
 *  abroad, the greatest of its men who is there. `ok` narrows it (a senator, for the House). */
export function headHere(s: GameState, famId: string, ok: (p: Person) => boolean = () => true): Person | undefined {
  const f = s.families[famId], h = f && headOf(s, f);
  if (!f || !h) return undefined;
  if (ok(h) && inRomeNow(s, h)) return h;
  return (byFamily(s)[f.id] ?? [])
    .filter((p) => p.familyId === f.id && p.gender === 'm' && age(s, p) >= 20 && ok(p) && !wearsPurple(s, p) && inRomeNow(s, p) && !stateEnemy(s, p))
    .sort((a, b) => b.dignitas - a.dignitas)[0];
}

/** Record a grievance: a house remembers what you did. */
export function remember(s: GameState, famId: string, what: string, tag: 'election' | 'court' | 'law' | 'insult'): void {
  const f = s.families[famId];
  if (!f || f.isPlayer) return;
  const r = (s.rivals ?? []).find((x) => x.famId === famId);
  const entry = `${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${what}`;
  if (r) { r.memory = [...r.memory, entry].slice(-5); r.tags = [...r.tags, tag].slice(-5); }
  else (s.sflags[`grudge_${famId}`] = `${s.sflags[`grudge_${famId}`] ? s.sflags[`grudge_${famId}`] + '|' : ''}${tag}:${entry}`.split('|').slice(-4).join('|'));
}

/** A remembered grievance as it reads now, without its year: "you prosecuted X" is told of your father ("your father
 *  prosecuted X") when it happened in his time at the head of the house (childState.ts fathersTime). */
export function grievanceText(s: GameState, m: string): string {
  const i = m.indexOf(': ');
  const what = (i > 0 ? m.slice(i + 2) : m).replace(/\.$/, '')
    // notes written before R540b left out the "you", or spoke as the other house
    .replace(/^was shown to have cursed you$/, 'you told the Forum that he had cursed you').replace(/^convicted your man (.+)$/, 'you stood behind $1 when they had him convicted')
    .replace(/^(?=(?:had|paid|humiliated|rejoiced|defied|kept|voted|shamed) )/, 'you ').replace(/\bour head\b/, 'the head of their house').replace(/\bof our (?=\w+$)/, 'of their ').replace(/\bof our house$/, 'of their house');
  const y = /^(?:(\d+) BC|AD (\d+))$/.exec(i > 0 ? m.slice(0, i) : '');
  if (!y || !/^you\b/i.test(what) || !fathersTime(s, y[1] ? -Number(y[1]) : Number(y[2]))) return what;
  return `your father${what.replace(/^you\b/i, '').replace(/\byou were\b/g, 'he was').replace(/\bthe man you\b/g, 'the man he').replace(/\byour\b/g, 'his').replace(/\byou\b/g, 'him')}`;
}

/** Senate support lost to rival blocs organised against the player. */
export function rivalBlocPenalty(s: GameState): number {
  return Object.keys(s.flags).filter((k) => k.startsWith('rivalBloc_') && s.flags[k] > absMonth(s)).length * 0.08;
}

/** Election bonus for a rival head who finished canvassing for the consulship. */
export function rivalCanvass(s: GameState, p: Person, office: string): number {
  const y = s.flags[`rivalConsul_${p.id}`];
  return office === 'consul' && y !== undefined && s.year - y <= 2 ? 12 : 0;
}


/** The man who moves against you in a scene: usually the head of a house that is your rival (so your real enemy keeps
 *  turning up), else a senator outside your house who dislikes you. `extra` narrows who can play the part. */
export function enemyOf(s: GameState, extra: (p: Person) => boolean = () => true): Person | undefined {
  // Caesar himself never plays the part: an emperor does not move against a private man in the Forum
  const ok = (p?: Person): p is Person => !!p && p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && !wearsPurple(s, p) && extra(p);
  const heads = rivals(s).map((r) => s.families[r.famId]).map((f) => (f ? headOf(s, f) : undefined)).filter(ok);
  if (heads.length && chance(s, 0.7)) return pick(s, heads); // one roll in all, however many rival houses
  const pool = Object.values(s.people).filter((p) => ok(p) && p.opinion < 0);
  return pool.length ? pick(s, pool) : undefined;
}
