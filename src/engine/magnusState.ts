// What sort of great man he is, and what he remembers of you (R576): the record, read and written. The words are in
// data/magni.ts; who becomes what is settled in engine/magnus.ts. A state module, which pushes no events, so that
// natura.ts and exitus.ts may read it.
//
// `sflags.magni` is the house's: "p12:castra,p40:nummi", every man who has ever been one of these for it, so that he is the
// same to your son. `sflags.magnus_<id>` is yours: how far he has told you his story, what you answered, what you did.
import type { GameState, Person } from './types';
import { MAGNI, SERVED, type Magnus, type MagnusId, type Reply } from '../data/magni';
import { SEEN_MORE, SEEN_OF } from '../data/magniSeen';
import { player, shortName } from './util';
import { tellIndex, untold } from './told';

export const typeById = (id: string | undefined): Magnus | undefined => MAGNI.find((m) => m.id === id);
/** Everybody who has been dealt a type: his id, the type, in the order of the dealing. */
export const magniOf = (s: GameState): [pid: string, id: MagnusId][] => (s.sflags.magni ? s.sflags.magni.split(',') : []).map((x) => { const i = x.lastIndexOf(':'); return [x.slice(0, i), x.slice(i + 1) as MagnusId]; });
/** What one sees of this man from the steps: as his own time saw him, or one of the four of his sort. */
export const seenOf = (p: Person, m: Magnus): string => SEEN_OF[p.hist ?? ''] ?? [m.seen, ...SEEN_MORE[m.id]][Math.abs(p.birthYear) % 4];
export const magnusOf = (s: GameState, pid: string): Magnus | undefined => typeById(magniOf(s).find(([p]) => p === pid)?.[1]);

export interface MagnusRec { stage: number; at: number; did: string; since: number; mems: string[] }
/** Things of yours that he keeps; the oldest go first. */
const MEMS = 14;
const key = (pid: string) => `magnus_${pid}`;
export function recOf(s: GameState, pid: string): MagnusRec | undefined {
  const raw = s.sflags[key(pid)];
  if (!raw) return undefined;
  const [stage, at, did, since, mems] = raw.split('|');
  return { stage: Number(stage), at: Number(at), did: did ?? '', since: Number(since), mems: mems ? mems.split(',') : [] };
}
export const putRec = (s: GameState, pid: string, r: MagnusRec): void => { s.sflags[key(pid)] = `${r.stage}|${r.at}|${r.did}|${r.since}|${r.mems.slice(-MEMS).join(',')}`; };

// ——— what he remembers ———
/** An errand is "letter.0w+" (task, answer, done or botched, liked or not); an answer of yours in talk is "s1.0w+". */
export const memToken = (what: string, i: number, well: boolean, liked: boolean): string => `${what}.${i}${well ? 'w' : 'l'}${liked ? '+' : '-'}`;
export function remember(s: GameState, pid: string, token: string): void {
  const r = recOf(s, pid);
  if (r && magnusOf(s, pid)) putRec(s, pid, { ...r, mems: [...r.mems.filter((m) => m !== token), token] });
}
/** The replies of one of his talks: "s2" the third part of his story, "w0" a way of his, "r" the talk about you. */
export const repliesOf = (m: Magnus, talk: string, w: Parameters<Magnus['story'][number]['ans']>[0]): Reply[] =>
  talk === 'r' ? m.recall.ans : talk[0] === 'w' ? m.ways[Number(talk.slice(1))]?.ans ?? [] : m.story[Number(talk.slice(1))]?.ans(w) ?? [];
const NO_ONE = { w: { he: '', d: () => -1, ok: () => false }, age: 60 };
export function memText(m: Magnus, token: string | undefined): string {
  const x = /^([a-z]+\d?)\.(\d)([wl])([+-])$/.exec(token ?? '');
  if (!x) return '';
  const errand = SERVED[x[1]];
  return (errand ? errand[Number(x[2])]?.[x[3] === 'w' ? 0 : 1] : repliesOf(m, x[1], NO_ONE)[Number(x[2])]?.[3]) ?? '';
}
const isErrand = (t: string): boolean => !!SERVED[t.split('.')[0]];
/** Something you did that he would name: `errand` only what others may hear of too; the newest, or the first of all. */
export function memOf(s: GameState, pid: string, want: { liked: boolean; errand?: boolean; first?: boolean; not?: string }): string | undefined {
  const m = magnusOf(s, pid);
  if (!m) return undefined;
  const l = (recOf(s, pid)?.mems ?? []).filter((t) => t.endsWith(want.liked ? '+' : '-') && t !== want.not && (!want.errand || isErrand(t)) && memText(m, t) !== '');
  return want.first ? l[0] : l[l.length - 1];
}

// ——— his lines ———
/** "you broke my seal", said of you to somebody else: "he broke my seal". */
const ofHim = (x: string): string => x.replace(/^you\b/, 'he').replace(/\byou\b/g, 'him').replace(/\byour\b/g, 'his');
/** The names put in, and what you did; what stands in [[ ]] goes out when he has nothing of yours to name. */
export function fill(s: GameState, p: Person, text: string, x = ''): string {
  return text.replace(/\[\[([\s\S]*?)\]\]/g, (_a, t: string) => (x ? t : ''))
    .replace(/\bXH\b/g, ofHim(x)).replace(/\bYOU\b/g, () => player(s).praenomen || player(s).nomen).replace(/\bHE\b/g, () => shortName(p))
    .replace(/(^"?|[.!?] "?|: "|\s")?\bX\b/g, (_a, start?: string) => (start === undefined ? x : start + x.charAt(0).toUpperCase() + x.slice(1)));
}
type Told = 'commend' | 'leave' | 'trial' | 'lost' | 'cold' | 'own' | 'take' | 'grave' | 'taught';
const WITH: Partial<Record<Told, Parameters<typeof memOf>[2]>> = {
  commend: { liked: true, errand: true }, trial: { liked: true, errand: true }, leave: { liked: true, first: true }, lost: { liked: true },
};
/** One of his set speeches, with what he remembers in it; undefined for a man of no sort. */
export function speech(s: GameState, p: Person, what: Told, m = magnusOf(s, p.id)): string | undefined {
  if (!m) return undefined;
  const w = WITH[what];
  return fill(s, p, m[what], w ? memText(m, memOf(s, p.id, w)) : '');
}
export const openLine = (s: GameState, p: Person, n: number): string | undefined => { const m = magnusOf(s, p.id); return m && fill(s, p, m.open[n % m.open.length]); };
/** What he says after an errand: each of his lines once, and then nothing. The errand is the newest thing he remembers. */
export function remark(s: GameState, p: Person, well: boolean): string {
  const m = magnusOf(s, p.id);
  if (!m) return '';
  const l = well ? m.good : m.bad, now = recOf(s, p.id)?.mems.slice(-1)[0];
  const old = memText(m, memOf(s, p.id, { liked: well, errand: true, first: true, not: now }));
  const k = `mag_${m.id}_${well ? 'good' : 'bad'}`, left = untold(s, k, old ? [0, 1, 2, 3] : [0, 1, 2]);
  const i = tellIndex(s, k, left);
  return i < 0 ? '' : i === 3 ? fill(s, p, m.back[well ? 0 : 1], old) : fill(s, p, l[i]);
}
/** A month at his side, while there is one of his own left. */
export function sideLine(s: GameState, p: Person): string {
  const m = magnusOf(s, p.id);
  const i = m ? tellIndex(s, `mag_${m.id}_side`, untold(s, `mag_${m.id}_side`, m.side.map((_x, n) => n))) : -1;
  return m && i >= 0 ? fill(s, p, m.side[i]) : '';
}
/** When he sees you, every other year; between them he says what any man of his nature would (natura.ts). */
export const magnusSays = (s: GameState, p: Person, band: 0 | 1 | 2): string | undefined => (s.year % 2 ? undefined : magnusOf(s, p.id)?.says[band]);
/** The older talk that belongs to one sort of man (data/talk.ts): a great man of another sort does not tell it. */
const OWNER = new Map(MAGNI.flatMap((m) => m.owns.map((t) => [t, m.id] as const)));
export const maySay = (m: Magnus | undefined, topic: string): boolean => !m || (OWNER.get(topic) ?? m.id) === m.id;
