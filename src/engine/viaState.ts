// What a child's road is worth, read by the systems that it touches (R872). No events here; the choosing, the
// teachers, the men he follows and his work are engine/via.ts.
import { CHURCH, JOBS, STEP_AT, VIAE, type JobKey, type ViaDef, type ViaKey } from '../data/viae';
import { COURSES } from '../data/schools';
import { addBond } from './bonds';
import { nameOf } from './intima';
import { lot } from './origoState';
import { isChristian } from './religionState';
import { chance, clamp } from './rng';
import type { GameState, Person, StatKey, Via } from './types';
import { addOpinion, log, playerFamilyMembers, shortName } from './util';

const STATS: StatKey[] = ['oratory', 'martial', 'intrigue', 'stewardship', 'learning'];
export const roadOf = (p: Person): ViaDef | undefined => VIAE[p.via?.k as ViaKey];
/** The road as it is called in this house: a Christian one has the Church where the others have the gods. */
export const roadHere = (k: ViaKey, church: boolean): ViaDef => ({ ...VIAE[k], ...(church && (k === 'sacra' || k === 'cura') ? CHURCH[k] : {}) });
export const roadName = (s: GameState, p: Person, k: ViaKey): string => { const n = road(s, p, k).name; return n.charAt(0).toLowerCase() + n.slice(1); }; // "the Forum", in a sentence
export const nameOn = (p: Person): number => Math.round(p.via?.n ?? 0);
export const stepOf = (n: number): 0 | 1 | 2 | 3 => (n >= STEP_AT[3] ? 3 : n >= STEP_AT[2] ? 2 : n >= STEP_AT[1] ? 1 : 0);

/** What comes easily to him, fixed at his birth. It shows from his eighth year. */
export const giftOf = (s: GameState, p: Person): StatKey => STATS[lot(s.seed, `${p.id}gift`) % STATS.length];
const LIKES: [string, ViaKey[]][] = [['brave', ['castra']], ['pious', ['sacra', 'cura']], ['greedy', ['res', 'domina']], ['shrewd', ['res', 'domina']], ['scholarly', ['studia', 'docta']], ['charismatic', ['forum', 'docta']]];
/** The road he wants: from what he is like, or else from what comes easily to him. It comes out in his thirteenth year. */
export function wishOf(s: GameState, p: Person): ViaKey {
  const mine = (Object.keys(VIAE) as ViaKey[]).filter((k) => VIAE[k].f === (p.gender === 'f') && !(k === 'castra' && (p.traits.includes('craven') || p.traits.includes('sickly'))));
  const like = LIKES.find(([t, ks]) => p.traits.includes(t) && ks.some((k) => mine.includes(k)))?.[1].find((k) => mine.includes(k));
  if (like && lot(s.seed, `${p.id}like`) % 3) return like;
  const g = giftOf(s, p), fit = mine.filter((k) => VIAE[k].main === g || VIAE[k].second === g), pool = fit.length ? fit : mine;
  return pool[lot(s.seed, `${p.id}wish`) % pool.length];
}
export const gifted = (s: GameState, p: Person): boolean => { const r = roadOf(p), g = giftOf(s, p); return !!r && (r.main === g || r.second === g); };
/** How fast his name grows: with his gift, with or against his wish; and the greater it is, the slower. */
export const viaPace = (s: GameState, p: Person): number => (gifted(s, p) ? 1.25 : 1) * (p.via?.k === wishOf(s, p) ? 1.15 : stepOf(nameOn(p)) >= 2 ? 1 : 0.65) * (1 - (p.via?.n ?? 0) / 140);

/** He is out of the house: with a general, or on a staff. */
export const viaAway = (p: Person): string | undefined => (p.via?.with?.k === 'castra' ? 'with the legions' : p.via?.job ? JOBS[p.via.job.k as JobKey]?.away : undefined);
// ——— his name on it ———
export const via = (p: Person): Via => (p.via ??= { n: 0 });
export const his = (p: Person): string => (p.gender === 'f' ? 'her' : 'his');
export const churchOf = (s: GameState, p: Person): boolean => isChristian(s) || p.creed === 'christ' || s.year >= 392;
export const road = (s: GameState, p: Person, k: ViaKey) => roadHere(k, churchOf(s, p));

export const wrote = (s: GameState, p: Person, t: string): void => { const w = (via(p).was ??= []); w.push({ y: s.year, t }); if (w.length > 12) w.shift(); };
/** His name on the road moves; the line says by how much, and what he has become if he has come to a new step. */
export function gain(s: GameState, p: Person, d: number): string {
  const v = via(p), r = roadOf(p);
  if (!r || !d) return '';
  const was = stepOf(v.n), before = Math.round(v.n);
  v.n = clamp(v.n + d, 0, 100);
  const at = stepOf(v.n), title = road(s, p, r.k).steps[at];
  if (at > was) { wrote(s, p, title); log(s, `${nameOf(p)}, on the road of ${roadName(s, p, r.k)}: ${title.charAt(0).toLowerCase()}${title.slice(1)}.`, 'family'); }
  const n = Math.round(v.n) - before;
  return n ? `${his(p)} name ${n > 0 ? '+' : '−'}${Math.abs(n)}` : '';
}
/** Each January, with the other lessons at home (family.ts educationTick): what his own teacher adds, and his gift. */
export function viaLessons(s: GameState, p: Person, ceiling: (teacher: number) => number): void {
  const t = p.via?.tutor;
  if (!t || (t.fault === 'wine' && chance(s, 1 / 3))) return;
  const sk = Math.max(1, t.sk - (t.fault === 'soft' ? 1 : 0)), top = ceiling(Math.min(2, sk)) + (giftOf(s, p) === t.k ? 1 : 0);
  p.stats[t.k] = Math.max(p.stats[t.k], Math.min(top, p.stats[t.k] + sk));
}
/** A course finished on the road he is on. */
export const viaCourse = (s: GameState, p: Person, id: string): void => { const r = roadOf(p); if (r) gain(s, p, (r.courses.includes(id) ? 8 : COURSES[id].tier >= 1 ? 2 : 1) * viaPace(s, p)); };

export const tutorsCost = (s: GameState): number => playerFamilyMembers(s).reduce((a, p) => a + (p.via?.tutor?.fee ?? 0), 0);

export const viaBusy = (p: Person): boolean => !!p.via?.with || !!p.via?.job;

// ——— what the head of the house has from his own road ———
const WORTH: Record<ViaKey, [number, number]> = { forum: [0.03, 0.05], castra: [0.02, 0.04], ius: [0.04, 0.07], res: [0.03, 0.05], sacra: [0.06, 0.1], studia: [0.08, 0.15], docta: [0.08, 0.15], domina: [0.03, 0.05], cura: [0.06, 0.1] };
export const worthOf = (k: ViaKey, n: number): number => (n >= STEP_AT[3] ? WORTH[k][1] : n >= STEP_AT[2] ? WORTH[k][0] : 0);
/** Of the head of the house himself: what he was brought up to, once he was known for it. */
export const viaPerk = (s: GameState, ...ks: ViaKey[]): number => { const k = s.sflags.via as ViaKey; return k && ks.includes(k) ? worthOf(k, s.flags.viaName ?? 0) : 0; };
export function viaLine(s: GameState): string | undefined {
  const k = s.sflags.via as ViaKey, w = VIAE[k] && worthOf(k, s.flags.viaName ?? 0);
  return w ? `Brought up to ${{ forum: 'the Forum', castra: 'the legions', ius: 'the law', res: 'land and business', sacra: 'what is owed to heaven', studia: 'learning', docta: 'learning', domina: 'a great house', cura: 'what is owed to heaven' }[k]}: ${VIAE[k].gives(w)}` : undefined;
}

/** The house is his: what he was known for goes with him, and so do the man whose books he carried and the one who minded. */
export function inheritVia(s: GameState, heir: Person): void {
  const v = heir.via;
  delete s.sflags.via; delete s.flags.viaName;
  if (!v) return;
  if (v.with?.id && s.people[v.with.id]?.alive) (v.ties ??= []).push(v.with.id);
  for (const id of new Set(v.ties ?? [])) {
    const m = s.people[id]; if (!m?.alive || m.familyId === heir.familyId) continue;
    addOpinion(m, 20, `${m.gender === 'f' ? 'She' : 'He'} taught you when you were young`);
    addBond(s, 'amicitia', id, `you carried ${m.gender === 'f' ? 'her' : 'his'} books when you were young`);
  }
  if (v.foe && s.people[v.foe]?.alive) addOpinion(s.people[v.foe], -10, 'You were brought up by the other side');
  const k = v.k as ViaKey;
  if (VIAE[k] && worthOf(k, v.n)) { s.sflags.via = k; s.flags.viaName = Math.round(v.n); log(s, `${shortName(heir)} was known for it before the house was his: ${VIAE[k].gives(worthOf(k, v.n))}.`, 'family'); }
  heir.via = { n: v.n, ...(v.k ? { k: v.k } : {}), ...(v.was ? { was: v.was } : {}) };
}
