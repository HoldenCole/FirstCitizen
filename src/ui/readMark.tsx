// After a turn (R789): what his orders were worth in it, and what was luck. Until now it was told how well he had read the signs, and beside
// it stood the chance, which often went the other way: a good order may be worth twelve on a turn that loses thirty. The leaf by a body
// says the same of the order that it was given. It is said of the turn that is over; of the next nothing is told.
import { useEffect, useState } from 'preact/hooks';
import { laneName as fieldPlace } from '../engine/acies';
import { missOf, missOfDay, sumOf, sumOfDay, workOn, type Sum } from '../engine/conquest/worth';
import { laneName as seaPlace, type Navalia } from '../engine/navalia';
import { nameOf as wallPlace, type Obsidio } from '../engine/obsidio';
import type { Acies } from '../engine/acies';
import type { Signed } from '../engine/conquest/drill';
import type { Teller } from '../engine/conquest/tale';
import { HowWent, type Went } from './howWent';
import { verbFor } from './practiceSigns';
export const Leaf = ({ is, cls = 'pr-leaf' }: { is: 'good' | 'bad' | 'now' | 'yet'; cls?: string }) => <svg class={`${cls} ${is}`} viewBox="-9 -24 18 27" aria-hidden="true"><path d="M0 1C8 -6 8 -15 0 -22C-8 -15 -8 -6 0 1Z" /><path d="M0 2V-14" /></svg>;
/** what this battle calls an order, where it has a name of its own for it (ui/conquestBattlesArt.ts) */
export type Verb = (act: string, at: number) => string | undefined;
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
  const l: [string, number][] = [...(s.none ? [] : [['your orders', s.orders] as [string, number]]), [anyhow(k), s.rest], [s.luck < 0 ? 'bad luck' : 'good luck', s.luck]]; return l.filter(([say, n]) => n || say === 'your orders');
}
/** The reckoning goes on a little at a time, while the lines move. */
export function useSum(went: Went | undefined): Sum | undefined {
  const [, tick] = useState(0), f = went?.of, t = went?.t;
  useEffect(() => { if (!f) return; let id = 0, said = !!sumOf(f); const go = (): void => { const end = performance.now() + 7; while (performance.now() < end) { const done = workOn(f); if (done || (!said && sumOf(f))) { said = true; tick((n) => n + 1); } if (done) return; } id = window.setTimeout(go, 9); }; id = window.setTimeout(go, 40); return () => clearTimeout(id); }, [f, t]);
  return f && sumOf(f);
}
/** The line of the turn that is over, and "What they did" for whoever wants to know why (howWent.tsx). */
export const SumLine = ({ sum, went, names, verb }: { sum?: Sum; went?: Went; names: readonly string[]; verb?: Verb }) => { const l = went?.plain ? undefined : sumParts(sum, went?.k); return went ? <small class="fg-reads">{l && l.map(([say, n], i) => <span key={say}>{i ? ', ' : ' '}{i ? say : `${say.charAt(0).toUpperCase()}${say.slice(1)}`} <b class={n >= TELLS ? 'up' : n <= -TELLS ? 'down' : undefined}>{points(n)}</b></span>)}{l && '. '}{!went.plain && <Missed went={went} names={names} verb={verb} />}<HowWent went={went} names={names} verb={verb} /></small> : null; };
/** What would have done more, on the turn that is over, where it was much (R823). It stood only in the table, and two buyers of three never opened that. */
const Missed = ({ went, names, verb }: { went: Went; names: readonly string[]; verb?: Verb }) => { const m = went.of && missOf(went.of); return m ? <span class="fg-missed">{cap(names[m[0]] ?? '')}: <b>{verb?.(m[1], m[0]) ?? verbFor(went.k, m[1])}</b> would have done <b class="up">+{m[2]}</b>. </span> : null; };
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** After a lost day: the dearest order that was not given. */
export function missedLine(f: Teller, x: { a?: unknown; x?: unknown }, verb?: Verb): string | undefined {
  const t = missOfDay(f), k = f.rows?.k, b = x.a ?? x.x; if (!t || !k || !b) return undefined; const [at, act, n] = t.miss!, where = k === 'field' ? fieldPlace(b as Acies, at) : k === 'sea' ? seaPlace(b as Navalia, at) : wallPlace(b as Obsidio, at);
  return `${k === 'field' || k === 'sea' ? 'Turn' : 'Round'} ${t.t}, ${where}: ${verb?.(act, at) ?? verbFor(k, act)} would have done +${n}.`;
}
/** ...and of the whole day, for the evening */
export const dayLine = (f: Teller): string | undefined => { const d = sumOfDay(f); return d && Math.max(Math.abs(d.orders), Math.abs(d.luck)) >= TELLS ? `Your orders: ${points(d.orders)} over the day. Luck: ${points(d.luck)}.` : undefined; };
