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
const words = (x: unknown, year: number): unknown => (typeof x === 'string' ? dated(x, year) : Array.isArray(x) && x.some((y) => typeof y === 'string') ? x.map((y) => words(y, year)) : x);
/** The props of one element, with their words turned to the year. */
export function datedProps(p: Record<string, unknown>, year: number): void {
  if (p.children !== undefined) p.children = words(p.children, year);
  for (const k of SHOWN) if (typeof p[k] === 'string') p[k] = dated(p[k] as string, year);
}
const before = options.vnode;
options.vnode = (v: VNode) => {
  if (typeof v.type === 'string') {
    const y = yearNow();
    if (y !== undefined) datedProps(v.props as Record<string, unknown>, y);
  }
  before?.(v);
};
