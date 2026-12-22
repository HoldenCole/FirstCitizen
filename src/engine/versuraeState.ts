// The turning points of a life that used to pass as a line of the news: his own verdict, the fall and the triumph of a man
// he belonged to, the Ides for Caesar's own man, the mountain for a man with a house on the bay. Here is what calls their
// scenes (engine/versurae.ts). It registers no events, so courts.ts, senate.ts and arcIdes.ts may call it. No dice.
import type { GameState, Person } from './types';
import { isWard } from './childState';
import { listOf, monthsBehind, queue, wasMaster, wasPupil } from './exitusState';
import { regardOf, sharedWith } from './una';
import { age, player } from './util';

type Ctx = Record<string, string | number>;
const grown = (s: GameState): boolean => !!player(s)?.alive && !s.gameOver && !isWard(s) && age(s, player(s)) >= 16;
const push = (s: GameState, eventId: string, ctx: Ctx): void => { if (!s.pending.some((e) => e.eventId === eventId)) s.pending.push({ eventId, ctx: { to: s.playerId, ...ctx } }); };

/** A scene of the verdicts comes again only after this many years; a condemnation always has its own. */
const GAP = { ver_absolvo: 6, ver_accusator: 8 } as const;
/** The verdict is read in a criminal case: the evening after it is a scene. `pid` is the other party; `by` the men who spoke for him. */
export function noteVerdict(s: GameState, id: 'ver_absolvo' | 'ver_damno' | 'ver_accusator', charge: string, other?: Person, by: string[] = []): void {
  if (!grown(s) || charge === 'civil') return;
  if (id !== 'ver_damno') {
    const last = s.flags[`${id}At`];
    if (last !== undefined && s.year - last < GAP[id]) return;
    s.flags[`${id}At`] = s.year;
  }
  push(s, id, { charge, ...(other ? { pid: other.id } : {}), ...(by.length ? { by: by.slice(0, 2).join(',') } : {}) });
}

/** What this man was to the head of the house: his master, his great man or his pupil; undefined for any other. */
export function tieTo(s: GameState, p: Person): 'magister' | 'patronus' | 'alumnus' | undefined {
  if (p.familyId === s.playerFamilyId || p.gender !== 'm') return undefined;
  return s.sflags.dynastOf === p.id ? 'patronus' : wasMaster(s, p) ? 'magister' : wasPupil(s, p) ? 'alumnus' : undefined;
}

/** A man he belonged to rides in triumph (senate.ts): once for each man. */
export function noteTriumph(s: GameState, g: Person): void {
  const tie = tieTo(s, g);
  if (!tie || !grown(s) || !s.player.inRome || player(s).exiled || s.flags[`ver_tri_${g.id}`] !== undefined) return;
  s.flags[`ver_tri_${g.id}`] = s.year;
  push(s, 'ver_triumphus', { pid: g.id, tie, reg: regardOf(s, g) });
}

/** Caesar is killed: if the head of the house was his own man, the evening of that day is a scene, and it stands for the
 *  one that the death of any great man brings. */
export function noteIdes(s: GameState, c: Person): void {
  if (!grown(s) || c.familyId === s.playerFamilyId) return;
  // (his death has been marked already, and the account with him closed: exitusState.ts markDeath)
  const his = queue(s).some((e) => e.ctx.pid === c.id && e.eventId !== 'ex_inimicus') || tieTo(s, c) !== undefined || (c.opinion >= 30 && sharedWith(s, c).some((x) => x.v >= 8));
  if (!his) return;
  const q = queue(s).filter((e) => e.ctx.pid !== c.id);
  if (q.length) s.sflags.exi_q = JSON.stringify(q); else delete s.sflags.exi_q;
  push(s, 'ver_idus', { pid: c.id, reg: regardOf(s, c) });
  if (s.sflags.dynastOf === c.id) { delete s.sflags.dynastOf; delete s.flags.dynastLedger; }
}

/** The men whose fall touches him: his great man, those he followed as a youth, and those he brought forward. */
export function hisMen(s: GameState): Person[] {
  const ids = [s.sflags.dynastOf, ...listOf(s, 'exi_mag'), ...listOf(s, 'tiroMen').map((e) => e.split(':')[0]).filter((id) => monthsBehind(s, id) >= 6),
    ...Object.keys(s.flags).filter((k) => k.startsWith('pupil_')).map((k) => k.slice(6))];
  return [...new Set(ids)].map((id) => s.people[id ?? '']).filter((p): p is Person => !!p?.alive && p.familyId !== s.playerFamilyId);
}
