// What the people nearest to you carry about you: a wish, a quarrel, the things they remember. Kept on the person
// (Person.inner), so it goes when she does. A state module: it pushes no events, so any module may import it.
import type { GameState, Inner, Person } from './types';
import { addOpinion, age, player, shortName, yearLabel } from './util';
import { bondYears, bondsWith } from './bonds';
import { isFreedman } from './libertusState';

const MAX_SAID = 8;

/** This person's mind about the head of your house; a new head is a new man to them. */
export function innerOf(s: GameState, p: Person): Inner {
  if (!p.inner || p.inner.to !== s.playerId) p.inner = { to: s.playerId };
  return p.inner;
}
/** The same, read only: nothing is written on the person. */
export const mindOf = (s: GameState, p: Person): Inner => (p.inner?.to === s.playerId ? p.inner : {});

export const wifeNow = (s: GameState): Person | undefined => { const id = player(s).spouseId; const w = id ? s.people[id] : undefined; return w?.alive && w.gender === 'f' ? w : undefined; };
export const childrenNow = (s: GameState): Person[] => player(s).childrenIds.map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && !p.exiled);
/** A friend by oath, or from boyhood: not a kinsman by marriage whose bond is the wedding itself. */
export const swornBond = (s: GameState, pid: string) => bondsWith(s, pid, 'amicitia').find((b) => !/^(the|your father's) marriage of/.test(b.why) && !b.why.startsWith('the marriage'));
export const isFriend = (s: GameState, p: Person): boolean => p.familyId !== s.playerFamilyId && (!!swornBond(s, p.id) || (s.player.friends ?? []).includes(p.id));
export const friendsNow = (s: GameState): Person[] => {
  const ids = new Set([...(s.player.bonds ?? []).filter((b) => b.kind === 'amicitia' && b.broken === undefined).map((b) => b.pid), ...(s.player.friends ?? [])]);
  return [...ids].map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && isFriend(s, p));
};
/** The friend who counts most: the fondest of the sworn. */
export const bestFriend = (s: GameState): Person | undefined => friendsNow(s).filter((p) => !p.exiled).sort((a, b) => b.opinion - a.opinion || a.id.localeCompare(b.id))[0];

/** Your mother, while she lives. */
export const motherNow = (s: GameState): Person | undefined => { const id = player(s).motherId; const m = id ? s.people[id] : undefined; return m?.alive && !m.exiled ? m : undefined; };

/** She has married again (engine/childhood.ts, child_stepfather keeps her id): she grieves over no shoes and lives on no guardian.
 *  She is a widow: your father is dead (a house that begins with you says nothing of him, and he is). A man born a slave has
 *  no father at law, and she no husband to have buried (R547). */
export const motherWidowed = (s: GameState): boolean => { const m = motherNow(s), f = player(s).fatherId; return !!m && !isFreedman(s) && s.sflags.materNupta !== m.id && !(m.spouseId && s.people[m.spouseId]?.alive) && !(f && s.people[f]?.alive); };

export type Tie = 'wife' | 'child' | 'friend' | 'mother';
/** How near this person stands to you; undefined for everyone else. */
export function tieOf(s: GameState, p: Person): Tie | undefined {
  if (!p.alive || p.id === s.playerId) return undefined;
  if (wifeNow(s)?.id === p.id) return 'wife';
  if (player(s).motherId === p.id) return 'mother';
  if (player(s).childrenIds.includes(p.id)) return age(s, p) >= 7 ? 'child' : undefined;
  return isFriend(s, p) ? 'friend' : undefined;
}

/** They will remember this of you: "you ..." (text without the "you"), and what it did to their regard. */
export function keepInMind(s: GameState, p: Person, said0: string, v: number): void {
  const text = said0.replace(/^You /, '');
  addOpinion(p, v, `You ${text}`);
  const m = innerOf(s, p);
  const said = (m.said ??= []);
  said.push({ y: s.year, t: text, v });
  // the lightest goes first, never the newest
  while (said.length > MAX_SAID) said.splice(said.slice(0, -1).reduce((k, x, i, l) => (Math.abs(x.v) < Math.abs(l[k].v) ? i : k), 0), 1);
}
/** What is remembered, newest first: "132 BC: you took the king's gold". */
export const saidLines = (s: GameState, p: Person): { text: string; v: number }[] => (mindOf(s, p).said ?? []).slice().reverse().map((x) => ({ text: `${yearLabel(x.y)}: you ${x.t.replace(/^You /, '')}`, v: x.v }));

/** A steady number for this person and this question (0 to 1): no dice are thrown, so a seeded game keeps its order. */
export function steady(...parts: (string | number)[]): number {
  const x = parts.join('|');
  let h = 2166136261;
  for (let i = 0; i < x.length; i++) h = Math.imul(h ^ x.charCodeAt(i), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h = Math.imul(h, 3266489917); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export const nameOf = (p: Person): string => (p.gender === 'f' || !p.nomen ? p.nomen || shortName(p) : p.praenomen || shortName(p));

// ——— a friend's death ———
/** Called when a man dies (engine/family.ts killPerson): a sworn friend is a scene, and never a line among others. */
export function friendDeath(s: GameState, p: Person, cause: string): void {
  const b = swornBond(s, p.id);
  const years = b ? Math.floor((s.stats.monthsPlayed - b.since) / 12) : 0;
  const son = p.childrenIds.map((id) => s.people[id]).find((k) => k?.alive && k.gender === 'm' && age(s, k) >= 7);
  const best = saidLines(s, p).filter((x) => x.v > 0).sort((x, y) => y.v - x.v)[0];
  s.sflags.amicusDead = p.id; // engine/aemulus.ts: the rival who was a friend is not buried twice
  s.pending.push({ eventId: 'amicus_mortuus', ctx: { pid: p.id, to: s.playerId, name: shortName(p), years, cause, boy: (s.player.friends ?? []).includes(p.id) ? 1 : 0, ...(b ? { why: b.why.replace('your father swore as boys', 'your father swore with him as a boy'), ...(bondYears(s, b).own ? {} : { house: 1 }) } : {}), ...(son ? { son: son.id } : {}), ...(best ? { kept: best.text } : {}) } });
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(p)}, ${years >= 2 && b && !bondYears(s, b).own ? `friend of the house for ${years} years` : years >= 2 ? `friend of ${player(s).praenomen} ${player(s).nomen} for ${years} years` : `sworn friend of ${player(s).praenomen} ${player(s).nomen}`}, died.`);
}
