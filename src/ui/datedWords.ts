// The interface's own words by their year: every string an element shows is read through data/datedThings.ts, so a panel
// that says "denarii" says "quadrigati" in 218 BC, and "jury" becomes "court" once the jury courts are gone.
import { options, type VNode } from 'preact';
import { dated } from '../data/datedThings';

let yearNow: () => number | undefined = () => undefined;
/** The year on screen, if there is one. */
export const shownYear = (): number | undefined => yearNow();
/** Told once by the interface: how to read the year on screen (undefined: leave the words alone). */
export function readYearFrom(f: () => number | undefined): void { yearNow = f; }

const SHOWN = ['title', 'data-tip', 'aria-label', 'placeholder'] as const;
/** A number below nought is written with a minus sign, never a hyphen. */
const minus = (t: string): string => (/-\d/.test(t) ? t.replace(/(?<![\w–−-])-(?=\d)/g, '−') : t);
const words = (x: unknown, year: number): unknown => (typeof x === 'string' ? minus(dated(x, year)) : typeof x === 'number' && x < 0 ? minus(String(x)) : Array.isArray(x) && x.some((y) => typeof y === 'string' || typeof y === 'number') ? x.map((y, i) => words(typeof y === 'string' && /^'s(?!\w)/.test(y) && typeof x[i - 1] === 'string' && /^\p{Lu}.*s$/u.test(x[i - 1] as string) ? `'${y.slice(2)}` : y, year)) : x);
/** The props of one element, with their words turned to the year. */
export function datedProps(p: Record<string, unknown>, year: number): void {
  if (p.children !== undefined) p.children = words(p.children, year);
  for (const k of SHOWN) if (typeof p[k] === 'string') p[k] = minus(dated(p[k] as string, year));
}
const before = options.vnode;
options.vnode = (v: VNode) => {
  if (typeof v.type === 'string' && v.type !== 'style') {
    const y = yearNow();
    if (y !== undefined) datedProps(v.props as Record<string, unknown>, y);
  }
  before?.(v);
};
