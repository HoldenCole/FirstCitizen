// After a turn (R764): how the signs were read that he gave an order against. Practice always told it, and a battle never did: a man lost
// ground with a good reading and could not know that it was one. It is said of the turn that is over; of the next nothing is told.
export type Reads = readonly (readonly [number, boolean, true?])[];
export const Leaf = ({ is, cls = 'pr-leaf' }: { is: 'good' | 'bad' | 'now' | 'yet'; cls?: string }) => <svg class={`${cls} ${is}`} viewBox="-9 -24 18 27" aria-hidden="true"><path d="M0 1C8 -6 8 -15 0 -22C-8 -15 -8 -6 0 1Z" /><path d="M0 2V-14" /></svg>;
/** the leaf beside the name of a body: green, or empty */
export const Mark = ({ reads, at }: { reads?: Reads; at: number }) => { const r = reads?.find(([i]) => i === at); return r ? <Leaf is={r[1] ? 'good' : 'bad'} cls="fg-mark" /> : null; };
const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five'];
export function readsLine(l: Reads | undefined): string | undefined {
  if (!l?.length) return undefined; const n = l.length, g = l.filter(([, good]) => good).length, all = n === 1 ? 'that sign' : n === 2 ? 'both signs' : 'every sign';
  return g === n ? `You read ${all} well.${l.every((r) => r[2]) ? ' No order did much better.' : ''}` : g ? `You read ${NUMBER[g] ?? g} of ${NUMBER[n] ?? n} signs well.` : `You misread ${all}.`;
}
export const ReadsLine = ({ reads }: { reads?: Reads }) => { const t = readsLine(reads); return t ? <small class="fg-reads"> {t}</small> : null; };
