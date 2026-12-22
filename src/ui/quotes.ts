// Straight quotation marks become a printer's: every string that is shown passes here, wherever it was written.
import { Fragment, options, type VNode } from 'preact';

/** A mark opens before a word and after nothing, a space, a bracket or another mark; everywhere else it closes, or is an apostrophe. */
export function curl(t: string): string {
  if (!/["']/.test(t)) return t;
  return t.replace(/["']/g, (q, i: number) => {
    const before = t[i - 1], after = t[i + 1];
    const opens = (before === undefined || /[\s([{“‘"'–—/]/.test(before)) && after !== undefined && /[^\s.,;:!?)\]”’]/.test(after);
    return q === '"' ? (opens ? '“' : '”') : opens ? '‘' : '’';
  });
}
const SHOWN = ['title', 'data-tip', 'aria-label', 'placeholder'] as const;
const words = (x: unknown): unknown => (typeof x === 'string' ? curl(x) : Array.isArray(x) && x.some((y) => typeof y === 'string') ? x.map(words) : x);
const before = options.vnode;
options.vnode = (v: VNode) => {
  if ((typeof v.type === 'string' && v.type !== 'textarea' && v.type !== 'style') || v.type === Fragment) {
    const p = v.props as Record<string, unknown>;
    if (p.children !== undefined) p.children = words(p.children);
    for (const k of SHOWN) if (typeof p[k] === 'string') p[k] = curl(p[k] as string);
  }
  before?.(v);
};
