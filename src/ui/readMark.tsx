// After a turn (R789): what his orders were worth in it, and what was luck. Until now it was told how well he had read the signs, and beside
// it stood the chance, which often went the other way: a good order may be worth twelve on a turn that loses thirty. The leaf by a body
// says the same of the order that it was given. It is said of the turn that is over; of the next nothing is told.
import { useEffect, useState } from 'preact/hooks';
import { sumOf, sumOfDay, workOn, type Sum } from '../engine/conquest/worth';
import type { Signed } from '../engine/conquest/drill';
import type { Teller } from '../engine/conquest/tale';
import { HowWent, type Went } from './howWent';
export const Leaf = ({ is, cls = 'pr-leaf' }: { is: 'good' | 'bad' | 'now' | 'yet'; cls?: string }) => <svg class={`${cls} ${is}`} viewBox="-9 -24 18 27" aria-hidden="true"><path d="M0 1C8 -6 8 -15 0 -22C-8 -15 -8 -6 0 1Z" /><path d="M0 2V-14" /></svg>;
/** below this it is not told apart from chance */
export const TELLS = 3;
/** the leaf beside the name of a body: green, red, or empty where the order made little difference */
export const Mark = ({ sum, at }: { sum?: Sum; at: number }) => { const l = sum?.each.filter(([i]) => i === at); if (!l?.length) return null; const n = l.reduce((p, [, v]) => p + v, 0); return <Leaf is={n >= TELLS ? 'good' : n <= -TELLS ? 'bad' : 'yet'} cls="fg-mark" />; };
export const points = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `\u2212${-n}` : '0');
/** the three things that the chance moved by; nothing, if it hardly did */
/** what the day does to whoever gives no order: before a wall it is time that runs against him, and elsewhere the enemy */
export const anyhow = (k?: Signed): string => (k === 'out' ? 'time' : 'the enemy');
export function sumParts(s: Sum | undefined, k?: Signed): [say: string, n: number][] | undefined {
  if (!s || Math.max(Math.abs(s.orders), Math.abs(s.luck), Math.abs(s.rest)) < TELLS) return undefined;
  const l: [string, number][] = [...(s.none ? [] : [['your orders', s.orders] as [string, number]]), [anyhow(k), s.rest], ['luck', s.luck]]; return l.filter(([say, n]) => n || say === 'your orders');
}
/** The reckoning goes on a little at a time, while the lines move. */
export function useSum(went: Went | undefined): Sum | undefined {
  const [, tick] = useState(0), f = went?.of, t = went?.t;
  useEffect(() => { if (!f || sumOf(f)) return; let id = 0; const go = (): void => { const end = performance.now() + 7; while (performance.now() < end) if (workOn(f)) { tick((n) => n + 1); return; } id = window.setTimeout(go, 9); }; id = window.setTimeout(go, 40); return () => clearTimeout(id); }, [f, t]);
  return f && sumOf(f);
}
/** The line of the turn that is over, and "What they did" for whoever wants to know why (howWent.tsx). */
export const SumLine = ({ sum, went, names }: { sum?: Sum; went?: Went; names: readonly string[] }) => { const l = sumParts(sum, went?.k); return went ? <small class="fg-reads">{l && l.map(([say, n], i) => <span key={say}>{i ? ', ' : ' '}{i ? say : `${say.charAt(0).toUpperCase()}${say.slice(1)}`} <b class={n >= TELLS ? 'up' : n <= -TELLS ? 'down' : undefined}>{points(n)}</b></span>)}{l && '. '}<HowWent went={went} names={names} /></small> : null; };
/** ...and of the whole day, for the evening */
export const dayLine = (f: Teller): string | undefined => { const d = sumOfDay(f); return d && Math.max(Math.abs(d.orders), Math.abs(d.luck)) >= TELLS ? `Your orders: ${points(d.orders)} over the day. Luck: ${points(d.luck)}.` : undefined; };
