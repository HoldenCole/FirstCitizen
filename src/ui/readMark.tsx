// After a turn (R764): how the signs were read that he gave an order against. Practice always told it, and a battle never did: a man lost
// ground with a good reading and could not know that it was one. It is said of the turn that is over; of the next nothing is told.
import { HowWent, type Went } from './howWent';
export type Reads = readonly (readonly [number, boolean, (true | 'usual')?])[];
export const Leaf = ({ is, cls = 'pr-leaf' }: { is: 'good' | 'bad' | 'now' | 'yet'; cls?: string }) => <svg class={`${cls} ${is}`} viewBox="-9 -24 18 27" aria-hidden="true"><path d="M0 1C8 -6 8 -15 0 -22C-8 -15 -8 -6 0 1Z" /><path d="M0 2V-14" /></svg>;
/** the leaf beside the name of a body: green, or empty */
export const Mark = ({ reads, at }: { reads?: Reads; at: number }) => { const r = reads?.find(([i]) => i === at); return r ? <Leaf is={r[1] ? 'good' : r[2] === 'usual' ? 'yet' : 'bad'} cls="fg-mark" /> : null; };
const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five'];
/** The usual answer that failed is no misreading: it is said for what it was, and never held against him (R769). */
export function readsLine(l: Reads | undefined, /** something follows that says where it was lost */ but = false): string | undefined {
  if (!l?.length) return undefined; const n = l.length, g = l.filter(([, good]) => good).length, u = l.filter((r) => r[2] === 'usual').length, all = n === 1 ? 'that sign' : n === 2 ? 'both signs' : 'every sign';
  if (g === n) return `You read ${all} well.${!but && l.every((r) => r[2] === true) ? ' No order did much better.' : ''}`;
  if (u === n) return `${n === 1 ? 'The usual answer' : 'The usual answers'}, and this time the wrong ${n === 1 ? 'one' : 'ones'}.`;
  return g ? `You read ${NUMBER[g] ?? g} of ${NUMBER[n] ?? n} signs well.` : u ? `You misread ${NUMBER[n - u] ?? n - u} of ${NUMBER[n] ?? n} signs.` : `You misread ${all}.`;
}
/** He read what he answered, and the day went against him: then it went so where he gave no order, or they were the stronger. "You read both signs well" alone, beside a chance that fell by thirty, was taken for a mistake of the game (R782). The places are those where an order would have been worth much more (drill.ts); what comes next is not told. */
export function butLine(l: Reads | undefined, went: Went | undefined, names: readonly string[]): [say: string, where?: string] | undefined {
  if (!went?.fell || !l?.length || l.some(([, good]) => !good)) return undefined;
  const bare = went.l.filter(([, , mine, better]) => !mine && better).map(([at]) => names[at]).filter(Boolean);
  return bare.length ? ['But no order went to', bare.length > 3 ? 'most of the line' : bare.join(', ')] : ['Still they had the better of it.'];
}
/** The line of the turn that is over, and "What they did" for whoever wants to know why (howWent.tsx). */
export const ReadsLine = ({ reads, went, names }: { reads?: Reads; went?: Went; names: readonly string[] }) => { const but = butLine(reads, went, names), t = readsLine(reads, !!but); return t || went ? <small class="fg-reads">{t && ` ${t}`}{but && <> {but[0]}{but[1] && <> <b>{but[1]}</b>.</>}</>}{went && <HowWent went={went} names={names} />}</small> : null; };
