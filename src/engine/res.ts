// Who has what on his mind (R545). A man met again and again used to say whatever the lists had left; now each has one
// matter of his own, dealt when he first matters to you and kept: the brother with the plates, the drains, the ladder that
// your father borrowed. The words are in data/resPatroni.ts and data/resAmici.ts; engine/sermo.ts plays them.
//
// Dealt by his id, with no dice. One matter belongs to one man: the save remembers which have been used (the next
// generation gets others while there are any), and so does the memory that the page keeps between games (GameState.heard).
import type { GameState, PendingEvent, Person } from './types';
import { RES_AEMULI, RES_AMICI } from '../data/resAmici';
import { RES_PATRONI, type Res, type ResStage, type Was } from '../data/resPatroni';
import { voiceScenes } from '../data/voices';
import { friendsNow, isFriend, steady } from './intima';
import { headOf, rivals } from './rivalState';
import { inRomeNow } from './presence';
import { magnusOf } from './magnusState';
import { age, player, shortName } from './util';

type Kind = 'P' | 'R' | 'F';
const LISTS: Record<Kind, Res[]> = { P: RES_PATRONI, R: RES_AEMULI, F: RES_AMICI };
export const RES_ALL: Res[] = [...RES_PATRONI, ...RES_AEMULI, ...RES_AMICI];
const kindOf = (id: string): Kind => (RES_AEMULI.some((r) => r.id === id) ? 'R' : RES_AMICI.some((r) => r.id === id) ? 'F' : 'P');

/** Months between two scenes of one man's matter: it is told over years. */
const GAP: Record<Kind, number> = { P: 9, R: 16, F: 16 };
/** Months between two men who come to you with theirs. */
export const MEET_EVERY = 11;

export interface Own { res: Res; stage: number; at: number; did: string }
const key = (pid: string) => `res_${pid}`;
export function ownOf(s: GameState, pid: string): Own | undefined {
  const raw = s.sflags[key(pid)];
  if (!raw) return undefined;
  const [id, stage, at, did] = raw.split('|');
  const res = RES_ALL.find((r) => r.id === id);
  return res && { res, stage: Number(stage), at: Number(at), did: did ?? '' };
}
const put = (s: GameState, pid: string, o: Own): void => { s.sflags[key(pid)] = `${o.res.id}|${o.stage}|${o.at}|${o.did}`; };

// ——— the dealing ———
/** "plates:1": the matter, and the generation of the house that had it. */
const used = (s: GameState): Map<string, number> => new Map((s.sflags.resUsed ? s.sflags.resUsed.split(',') : []).map((x) => { const [id, g] = x.split(':'); return [id, Number(g)]; }));
/** Generations before a house may hear the same matter from another man. */
const FORGOTTEN = 3;
function suits(s: GameState, p: Person, r: Res): boolean {
  if ((r.from !== undefined && s.year < r.from) || (r.to !== undefined && s.year > r.to)) return false;
  if (r.kin && p.hist) return false; // a real man's brothers are known
  switch (r.need) {
    case 'unconsular': return p.senator && p.currentOffice !== 'consul' && !p.offices.some((o) => o.office === 'consul');
    case 'noble': return !!s.families[p.familyId]?.patrician || !!p.hist || (s.families[p.familyId]?.prestige ?? 0) >= 40;
    case 'peer': return Math.abs(p.birthYear - player(s).birthYear) <= 2;
    case 'old': return age(s, p) >= 48;
    default: return true;
  }
}
/** The matter of this man; dealt to him now if he has none. Caesar has none, nor has a man whose own words are written. */
export function resOf(s: GameState, p: Person): Own | undefined {
  const had = ownOf(s, p.id);
  if (had) return had;
  if (magnusOf(s, p.id)) return undefined; // one of the great men has a story of his own, or only his manners (data/magni.ts, R576)
  if (p.gender !== 'm' || p.id === s.princepsId || p.familyId === s.playerFamilyId || age(s, p) < 20 || voiceScenes(p).length) return undefined;
  const kind: Kind = isFriend(s, p) ? 'F' : player(s).senator && rivals(s).some((r) => headOf(s, s.families[r.famId])?.id === p.id) ? 'R' : 'P';
  const list = LISTS[kind], u = used(s), gen = s.player.generation;
  const free = list.filter((r) => suits(s, p, r) && !(u.has(r.id) && gen - u.get(r.id)! < FORGOTTEN));
  const heard = s.heard?.[`res${kind}`] ?? 0, fresh = free.filter((r) => !(heard & (1 << list.indexOf(r))));
  const pick = (fresh.length ? fresh : free).sort((a, b) => steady(p.id, a.id, s.seed) - steady(p.id, b.id, s.seed))[0];
  if (!pick) return undefined;
  if (s.heard) s.heard[`res${kind}`] = (fresh.length > 1 ? heard : fresh.length ? heard : 0) | (1 << list.indexOf(pick));
  s.sflags.resUsed = [...[...u].filter(([id]) => id !== pick.id), [pick.id, gen]].map(([id, g]) => `${id}:${g}`).join(',');
  const own: Own = { res: pick, stage: 0, at: -99, did: '' };
  put(s, p.id, own);
  return own;
}
/** The next scene of it, if it is time. */
export function dueStage(s: GameState, own: Own | undefined): number {
  return own && own.stage < own.res.stages.length && s.stats.monthsPlayed - own.at >= (own.stage ? GAP[kindOf(own.res.id)] : 0) ? own.stage : -1;
}
/** One who comes to you with his matter, and not you to him. */
export const comes = (own: Own): boolean => kindOf(own.res.id) !== 'P';

// ——— the words ———
export const stageOf = (id: string, n: number): ResStage | undefined => RES_ALL.find((r) => r.id === id)?.stages[n];
/** What was answered before: a digit for the answer, a letter for one that he did not like. */
export function wasOf(p: Person, did: string, ageAt?: number): Was {
  const at = (n: number) => did[n] ?? '-';
  return { he: shortName(p), age: ageAt, d: (n) => { const c = at(n); return c === '-' ? -1 : /\d/.test(c) ? Number(c) : c.charCodeAt(0) - 97; }, ok: (n) => /\d/.test(at(n)) };
}
/** The scene has been played: what he was told, and when. */
export function played(s: GameState, pid: string, id: string, stage: number, i: number, liked: boolean): void {
  const own = ownOf(s, pid);
  if (!own || own.res.id !== id || own.stage !== stage) return;
  put(s, pid, { ...own, stage: stage + 1, at: s.stats.monthsPlayed, did: own.did.padEnd(stage, '-') + (liked ? String(i) : String.fromCharCode(97 + i)) });
}

/** A rival or a friend who has something to say to you this month (engine/turn.ts): a friend first, then a rival, turn about. */
export function resMeets(s: GameState): PendingEvent | undefined {
  const now = s.stats.monthsPlayed;
  if (!s.player.inRome || s.player.soldier || s.gameOver || now < 14 || now - (s.flags.resAt ?? -99) < MEET_EVERY || now - (s.flags.nearAt ?? -99) < 2) return undefined;
  const there = (p: Person | undefined): p is Person => !!p?.alive && !p.exiled && p.gender === 'm' && inRomeNow(s, p);
  const friends = friendsNow(s).filter(there).sort((a, b) => b.opinion - a.opinion || a.id.localeCompare(b.id)).slice(0, 2);
  const foes = player(s).senator ? rivals(s).map((r) => headOf(s, s.families[r.famId])).filter(there).filter((p) => !friends.includes(p)) : [];
  const row = (now % 2 ? [...friends, ...foes] : [...foes, ...friends]);
  for (const p of row) {
    const own = resOf(s, p), n = own && comes(own) ? dueStage(s, own) : -1;
    if (own && n >= 0) { s.flags.resAt = now; return { eventId: 'sermo', ctx: { pid: p.id, kind: 'meet', turn: 1, src: 'o', key: own.res.id, i: n, did: own.did, ask: -1 } }; }
  }
  return undefined;
}
