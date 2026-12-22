// Your following. A consular with a name attracted younger senators who attached themselves to him as he had once
// to his own great man: they walked with him to the Senate, voted at his nod, and asked for his help in their own
// careers (Cicero's young men: Caelius, Curio, Dolabella). Pure helpers so elections and the UI can read them.
import type { GameState, Person } from './types';
import { age, player } from './util';

const ids = (s: GameState) => (s.sflags.followers ?? '').split(',').filter(Boolean);
/** Your living followers. */
export const followers = (s: GameState): Person[] => ids(s).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && !p.exiled);
export const addFollower = (s: GameState, p: Person) => { s.sflags.followers = [...new Set([...ids(s), p.id])].join(','); };
export const dropFollower = (s: GameState, p: Person) => { s.sflags.followers = ids(s).filter((x) => x !== p.id).join(','); };
export const MAX_FOLLOWERS = 5;

/** The vote-tally line: each follower's clients walk for you. */
export function followingPart(s: GameState): [string, number] | undefined {
  const n = followers(s).length;
  return n ? [`Your following in the Senate (${n})`, Math.min(4, n)] : undefined;
}

/** On succession: each follower decides whether to stay with the heir (half do, more if they liked the father). */
export function inheritFollowing(s: GameState, rnd: () => number): string {
  const fs = followers(s);
  if (!fs.length) { delete s.sflags.followers; return ''; }
  if (age(s, player(s)) < 25) { delete s.sflags.followers; return 'His followers in the Senate will not wait for a boy to grow up, and go to other men.'; }
  const stay = fs.filter((p) => rnd() < 0.35 + Math.max(0, p.opinion) / 200);
  s.sflags.followers = stay.map((p) => p.id).join(',');
  return stay.length ? `${stay.length} of his ${fs.length} followers in the Senate stay with his son.` : 'His followers in the Senate drift away to other men.';
}

/** One more month at this man's heels ('tirocinium' in actions.ts), counted by name for the man himself. */
export function noteFollowed(s: GameState, pid: string): void {
  const [me, rest] = (s.sflags.tiroMen ?? '').split('|');
  const n = new Map<string, number>(me === s.playerId && rest ? rest.split(',').map((x) => { const i = x.lastIndexOf(':'); return [x.slice(0, i), Number(x.slice(i + 1))] as [string, number]; }) : []);
  n.set(pid, (n.get(pid) ?? 0) + 1);
  s.sflags.tiroMen = `${s.playerId}|${[...n].map(([k, v]) => `${k}:${v}`).join(',')}`;
}
