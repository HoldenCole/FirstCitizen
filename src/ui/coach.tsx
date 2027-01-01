// "Do this now" (R883): in the first whole fight of each kind in Practice one good order stands under the line, with its reason, and the
// button that gives it is marked. The signs had been taught, and how a town is taken had not: nobody can find that out by guessing.
// What it says is by what he can see himself (engine/conquest/school.ts, duel.ts), never by what the enemy will do.
import { useEffect } from 'preact/hooks';
import { laneName, type Acies } from '../engine/acies';
import { plainOrders } from '../engine/conquest/augur';
import type { Tip } from '../engine/conquest/school';
import { whyField } from './askOfficers';

/** On the field the officers' own orders, with their reason. */
export const fieldTips = (a: Acies): Tip[] => plainOrders(a).filter((o) => o.lane >= 0).map((o) => ({ at: o.lane, act: o.act, ...(o.to !== undefined ? { to: o.to } : {}), line: whyField(a, o).replace(/^./, (x) => x.toUpperCase()) }));
type Given = { act: string; at?: number; lane?: number; to?: number };
const is = (t: Tip, o: Given): boolean => t.act === o.act && t.at === (o.lane ?? o.at) && (t.to === undefined || t.to === o.to);
/** The first of them that is not ordered yet; and the place that it is for is chosen when a turn begins, or the one before it is given. */
export function useTip(tips: readonly Tip[] | undefined, given: readonly Given[], turn: number, left: number, choose: (at: number) => void): Tip | undefined {
  const t = left > 0 ? tips?.find((x) => !given.some((o) => is(x, o))) : undefined, key = t && `${turn}.${t.at}.${t.act}`;
  useEffect(() => { if (t) choose(t.at); }, [key]); return t;
}
/** the button that gives it */
export const marks = (t: Tip | undefined, o: Given): boolean => !!t && is(t, o);
export const TipLine = ({ on, tip, say, place, horn }: { /** he is told at all */ on: boolean; tip?: Tip; say: string; place: string; /** what stands on the trumpet */ horn: string }) => (on ? <p class="fg-tip" role="status"><b>{tip ? `Do this now: ${say}, ${place}.` : `Now: ${horn.toLowerCase()}.`}</b>{tip && ` ${tip.line}.`}</p> : null);
export const fieldAt = (a: Acies, t?: Tip): string => (t ? laneName(a, t.at) : '');
