// What the look back at forty, the fall and the grave need to know, and the doors by which the other systems open them (the
// courts, the censors, the wars, the month's turn, a death). The scenes themselves are engine/vitae.ts; nothing here touches
// the table of events, so that events.ts may read it.
import type { GameState } from './types';
import { WANTS, type Voice } from '../data/vitae';
import { vowAtDeath, vowEnd } from './propositumState';
import { about, marks, saidBy, stillWronged, type Mark } from './forma';
import { steady, wifeNow } from './intima';
import type { Ctx } from './scenae';
import { FIRST, LAST, OPENS, SECOND, WRONGED, WRONG_KIN, kindOf, type Speech } from '../data/exsequiae';
import { houseLine, houseTurn } from './domusMemoria';
import { kinVoices, readKin } from './funus';
import { isWard } from './childState';
import { newToRome } from './house';
import { isFreedman } from './libertusState';
import { byWar } from './throneRoad';
import { inRomeNow, stateEnemy } from './presence';
import { age, player, wearsPurple, yearLabel } from './util';

const now = (s: GameState): number => s.stats.monthsPlayed;
const pack = (m: Mark | undefined): string => (m ? `${m.pid}|${m.name}|${m.f ? 'f' : 'm'}|${m.t}` : '');
export interface Packed { pid: string; name: string; f: boolean; t: string }
export const unpack = (x: unknown): Packed | undefined => { const [pid, name, f, t] = String(x ?? '').split('|'); return t ? { pid, name, f: f === 'f', t } : undefined; };

/** He can be met in the street this month: alive, in Rome, and not the man who rules it (R601). */
const aboutTown = (s: GameState, id: string): boolean => { const p = s.people[id]; return !p || (inRomeNow(s, p) && !wearsPurple(s, p) && !stateEnemy(s, p)); };
/** Those who come into it from outside his own house: the one he did most for, and the one he did most against. */
export function pair(s: GameState): Ctx {
  const m = marks(s), wife = wifeNow(s)?.id, near = (x: Mark) => aboutTown(s, x.pid) && x.pid !== wife && !player(s).childrenIds.includes(x.pid) && x.pid !== player(s).motherId;
  const best = m.best.find(near), worst = m.worst.find((x) => near(x) && x.pid !== best?.pid);
  return { ...(best ? { b: pack(best) } : {}), ...(worst ? { w: pack(worst) } : {}) };
}
/** Once in his life, in a quiet month between thirty-nine and forty-five, at home. */
export function mediumScene(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  const old = age(s, player(s));
  if (s.flags.medium !== undefined || old < 39 || old > 45 || !s.player.inRome || player(s).exiled || s.player.soldier || isWard(s) || s.gameOver) return undefined;
  if (now(s) - (s.flags.nearAt ?? -99) < 2) return undefined;
  s.flags.medium = now(s); s.flags.nearAt = now(s);
  return { eventId: 'vitae_medium', ctx: { n: 0, v: isFreedman(s) ? 0 : Math.floor(steady(s.seed, s.playerId, 'medium') * (newToRome(s) ? 2 : 3)), ...pair(s) } };
}

/** The numbers of a fall are taken by the system that knows them (the courts, the censors, the war); this is what it was
 *  like. It opens after the verdict has been read. */
export function falls(s: GameState, k: 'nota' | 'exile' | 'war' | 'ranks', extra: Ctx = {}): void {
  if (!player(s)?.alive || s.gameOver || s.pending.some((p) => p.eventId === 'ruina')) return;
  s.pending.unshift({ eventId: 'ruina', ctx: { k, n: 0, at: s.stats.monthsPlayed, ...pair(s), ...extra } });
}
/** A man who is not at Rome hears of it in a letter. */
export const soldUp = (s: GameState): Ctx => ({ k: s.player.inRome ? 'bankrupt' : 'soldAway', n: 0, ...pair(s) });

const voice = (s: GameState, m: Mark | undefined): string => (m ? `${m.pid}|${m.name}|${m.f ? 'f' : 'm'}|${saidBy(m)}|${s.people[m.pid]?.familyId === s.playerFamilyId || player(s).spouseId === m.pid ? 1 : 0}` : '');
export const heard = (x: unknown): (Voice & { pid: string }) | undefined => { const [pid, name, f, said, kin] = String(x ?? '').split('|'); return said ? { pid, name, f: f === 'f', said, kin: kin === '1' } : undefined; };
const HEAVY = 12;
/** What will be said of him, taken on the day he dies, while the memory of it is still his (family.ts playerDies). */
export function lastWords(s: GameState, heirId?: string): Ctx {
  const m = marks(s), best = m.best.filter((x) => x.pid !== heirId), worst = m.worst.filter((x) => x.pid !== heirId && Math.abs(x.v) >= HEAVY && stillWronged(s, x, m))[0];
  const two = best.filter((x) => x.pid !== worst?.pid);
  let a: Mark | undefined = two[0], b: Mark | undefined = two.find((x) => x.pid !== a?.pid && x.t !== a?.t);
  const wants = WANTS[s.sflags.wants ?? ''];
  // his own people speak too (R710): one who has a voice of her own does not speak a second time as one he was good to
  const sui = kinVoices(s, heirId, worst?.pid), mine = (x?: Mark) => !!x && sui.some((v) => v.pid === x.pid);
  if (mine(b)) b = undefined;
  if (mine(a)) { a = b; b = undefined; }
  if (sui.length > 1) b = undefined; // not everybody can speak on one day
  return { ...Object.fromEntries(sui.map((v, i) => [i ? 'gm' : 'gk', JSON.stringify(v)])), ...(a ? { ga: voice(s, a) } : {}), ...(b ? { gb: voice(s, b) } : {}), ...(worst ? { gw: voice(s, worst) } : {}), ...(wants ? { gwants: wants } : {}), ...(vowAtDeath(s) ? { gvow: vowAtDeath(s) } : {}), ...(s.sflags.thr_field && byWar(s) ? { gs: `${s.sflags.thr_field}|${s.sflags.thr_at ?? ''}` } : {}), gst: about(s).steward };
}
export const quoted = (v: { said: string }): string => `"${v.said.charAt(0).toUpperCase()}${v.said.slice(1)}."`;
/** For a house that ends with him there is no scene: the chronicle has what was said, and the last screen quotes it. */
export function lastLines(s: GameState, c: Ctx, dead: string): void {
  const a = heard(c.ga), w = heard(c.gw), y = yearLabel(s.year);
  if (c.gwants) s.player.houseHistory.push(`${y}: At forty ${dead} had been asked what he still wanted. He had said ${c.gwants}.`);
  const vow = vowEnd(c.gvow);
  if (vow) s.player.houseHistory.push(`${y}: ${dead} had wanted ${vow.want.replace(/^that /, '')}. ${['He never had it.', 'He had some of it.', 'He had it.'][vow.score]}`);
  if (a) s.player.houseHistory.push(`${y}: Said at the grave of ${dead}, by ${a.name}: ${quoted(a)}`);
  if (w) s.player.houseHistory.push(`${y}: Said at the grave of ${dead}, by ${w.name}: ${quoted(w)} There was no one to answer for him.`);
}
export const ORDER = ['a', 'k', 'b', 'w', 's', 'm', 'end'];
export const has = (c: Ctx, k: string): boolean => k === 'end' || (k === 's' && !!c.gs) || (k === 'k' || k === 'm' ? !!readKin(c[`g${k}`]) : !!heard(c[`g${k}`]));
export const nextAt = (c: Ctx, k: string): string | undefined => ORDER.slice(ORDER.indexOf(k) + 1).find((x) => has(c, x));
/** The words of this funeral: none that the house has heard at another, and those for a debt only from one who had a debt. */
function speeches(s: GameState, c: Ctx, quiet: boolean): Ctx {
  const out: Ctx = {};
  const one = (key: string, x: unknown, list: Speech[], used: string): void => {
    const v = heard(x); if (!v) return;
    const kind = kindOf(v.said), ok = (l: Speech) => (!quiet || !!l.q) && (l.f === undefined || l.f === v.f);
    const at = (f: (l: Speech) => boolean) => list.map((l, i) => (ok(l) && f(l) ? i + 1 : -1)).filter((i) => i > 0);
    const had = (s.sflags[`dom_${used}`] ?? '').split(','), own = kind ? at((l) => l.kind === kind).filter((i) => !had.includes(String(i))) : [];
    out[key] = houseLine(s, used, own.length ? own : [0, ...at((l) => !l.kind)]);
  };
  one('va', c.ga, FIRST, 'laud'); one('vb', c.gb, SECOND, 'laud2');
  const w = heard(c.gw);
  if (w) out.vw = houseLine(s, 'wronged', [0, ...WRONGED.map((_x, i) => i).filter((i) => (!w.kin || WRONG_KIN.includes(i)) && (!quiet || !!WRONGED[i].q)).map((i) => i + 1)]);
  out.ve = houseTurn(s, 'ninth', LAST.length + 1); out.vo = houseTurn(s, 'graveOpen', OPENS);
  return out;
}
/** After the rites (events.ts succession): those who are left at the grave. A child too small to answer is taken home. */
export function atTheGrave(s: GameState, c: Ctx, quiet: boolean): void {
  if (!c.gst || age(s, player(s)) < 7 || player(s).exiled) return; // an exile was not at the grave
  const n = ORDER.find((k) => has(c, k))!;
  const keep = Object.fromEntries(Object.entries(c).filter(([k]) => /^g(a|b|w|s|k|m|wants|vow|st)$/.test(k)));
  const boy = !!s.people[String(c.deadId)] && age(s, s.people[String(c.deadId)]) < 16;
  s.pending.unshift({ eventId: 'exsequiae', ctx: { ...keep, ...(boy ? {} : speeches(s, c, quiet)), n, dead: String(c.deceased), deadId: String(c.deadId ?? ''), quiet: quiet ? 1 : 0, py: s.year < 150 ? 1 : 0 } });
}
