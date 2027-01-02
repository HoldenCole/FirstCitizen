// The people of his street when he is a man (R903; the scenes are data/vicusRediit.ts). At the end of a boyhood the dice say who will
// be back, and the boy is told that they will (s.sflags.pue_old: "foe=Crassicius:1|pal=Sorex|girl=Prisca|lord=<id>:0"; the figure,
// whether he had that boy's last place from him). What he then did with each is kept with the rest of his boyhood (pue_did).
import { REDEUNT, type Old, type Part } from '../data/vicusRediit';
import { dids, didAsBoy, isWard } from './childState';
import { EVENTS } from './events';
import { lot, scene } from './pueritia';
import { chance } from './rng';
import type { GameState } from './types';
import { age, player, shortName } from './util';
import type { Vicus } from './vicusState';
import { onThrone } from './whoNow';

const COMES = 0.7, LATEST = 48, BETWEEN = 8;
const now = (s: GameState): number => s.stats.monthsPlayed;
const olds = (s: GameState): { who: Part; n: string; won: boolean }[] => (s.sflags.pue_old ?? '').split('|').filter(Boolean).map((x) => { const [who, r] = x.split('='), [n, won] = r.split(':'); return { who: who as Part, n, won: won === '1' }; });
const oldOf = (s: GameState, who: Part) => olds(s).find((x) => x.who === who);
const nameOf = (s: GameState, o: { who: Part; n: string }): string | undefined => { if (o.who !== 'lord') return o.n; const p = s.people[o.n]; return p?.alive && !p.exiled ? shortName(p) : undefined; };

/** Who of them will be back. Asked once, when he is a man; the words tell him so. */
export function farewell(s: GameState, v: Vicus): string {
  const beat = (r: number): string => (v.crowns.includes(r) ? '1' : '0'), all: string[] = [];
  const first = s.sflags.pue_first || (v.foe.id ? '' : `${v.foe.n}:${beat(v.region)}`), pal = v.band.find((m) => !m.id), girl = v.noti?.names.puella;
  if (first) all.push(`foe=${first}`);
  if (pal) all.push(`pal=${pal.n}`);
  if (girl && (v.noti?.bond.puella ?? 0) >= 1) all.push(`girl=${girl}`);
  if (v.foe.id && s.people[v.foe.id]?.alive) { all.push(`lord=${v.foe.id}:${beat(v.region)}`); s.sflags.pue_lord = v.foe.id; }
  let back = all.filter(() => chance(s, COMES)); if (!back.length) back = all.slice(0, 1);
  if (!back.length) return '';
  s.sflags.pue_old = back.join('|'); delete s.sflags.pue_first;
  const ns = all.map((x) => nameOf(s, { who: x.split('=')[0] as Part, n: x.split('=')[1].split(':')[0] })).filter(Boolean);
  return `You have not seen the last of ${ns.length > 1 ? `${ns.slice(0, -1).join(', ')} or ${ns[ns.length - 1]}` : ns[0]}. Some of them will be back in your life, and not all as friends.`;
}
/** The first who led the others: another takes his place when the boy moves on to a bigger part of the city. */
export function movedOn(s: GameState, v: Vicus): void { if (!v.foe.id) s.sflags.pue_first ??= `${v.foe.n}:${v.crowns.includes(v.region) ? 1 : 0}`; }

const at = (s: GameState, who: Part): Old => { const o = oldOf(s, who); return { n: (o && nameOf(s, o)) ?? '', won: !!o?.won, did: (id) => didAsBoy(s, id), lot: (w) => lot(s, `v_${w}`) }; };
const owed = (s: GameState, r: (typeof REDEUNT)[number]): boolean => { const o = oldOf(s, r.who); return !!o && !!nameOf(s, o) && !didAsBoy(s, r.id) && (!r.after || !!didAsBoy(s, r.after)); };
const atLarge = (s: GameState): boolean => !player(s).exiled && !onThrone(s) && !isWard(s);
export function streetBack(s: GameState): void {
  if (!s.sflags.pue_old || s.gameOver || s.pending.length || !atLarge(s) || !s.player.inRome || s.player.soldier || s.player.command || s.player.staffPost) return;
  const a = age(s, player(s)) + s.month / 12; if (a > LATEST || now(s) - (s.flags.pue_oldAt ?? -99) < BETWEEN) return;
  // five years at least between the first time and the second, however late the first came (he may have been with the legions)
  const r = REDEUNT.find((x) => a >= x.ages[0] + lot(s, x.id) * x.ages[1] && owed(s, x) && (!x.after || now(s) - (dids(s).find((d) => d.id === x.after)?.at ?? 0) >= 60));
  if (!r) return;
  s.flags.pue_oldAt = now(s); s.pending.push({ eventId: r.id, ctx: {} });
}
for (const r of REDEUNT) EVENTS[r.id] = scene(r.id, { image: r.image, title: (s) => at(s, r.who).n, valid: (s) => atLarge(s) && owed(s, r) }, (s) => r.beat(at(s, r.who)), (s, k) => { s.sflags.pue_did = `${s.sflags.pue_did ?? ''}|${r.id}:${k}:${now(s)}`; });
