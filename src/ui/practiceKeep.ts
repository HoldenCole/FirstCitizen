// What has been practised (R749): kept with Conquest's own memory, beside the saves and outside every life. It gives nothing to
// anybody: a mark on the page of lessons, and the knowledge that a man who has done it need not be asked whether he would like to.
import type { Subject } from '../engine/conquest/drill';

const KEY = 'first-citizen-practice';
export interface Practised { /** each subject that was done to its end, and how many signs were read rightly the last time, of how many */ done: Partial<Record<Subject, [number, number]>>; /** those that he has met in earnest, or was asked about once */ met: Subject[] }
export function practised(): Practised { try { const x = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Practised>; return { done: x.done && typeof x.done === 'object' ? x.done : {}, met: Array.isArray(x.met) ? x.met : [] }; } catch { return { done: {}, met: [] }; } }
const write = (x: Practised): void => { try { localStorage.setItem(KEY, JSON.stringify(x)); } catch { /* it is forgotten with the page */ } };
export function finished(k: Subject, right: number, of: number): void { const x = practised(); write({ ...x, done: { ...x.done, [k]: [right, of] } }); }
/** Before the first real fight of a kind: may he be asked whether he would like to practise it? Once, and then never again. `before`: he has fought wars already. */
export function offerOnce(k: Subject, before: boolean): boolean { const x = practised(); if (x.met.includes(k)) return false; write({ ...x, met: [...x.met, k] }); return !before && !x.done[k]; }
const note = (w: string): void => { const x = practised(); if (!(x.met as string[]).includes(w)) write({ ...x, met: [...x.met, w as Subject] }); }, noted = (w: string): boolean => (practised().met as string[]).includes(w), named = (w: string, k: Subject): string => (k === 'field' ? w : `${w}:${k}`);
/** He has been through the rules of it (R880, and the others since R883): the next time the lesson begins with the fight. */
export const learnt = (k: Subject = 'field'): boolean => noted(named('rules', k));
export const taught = (k: Subject = 'field'): void => note(named('rules', k));
/** He has won one of these: from now on nobody tells him what to do, unless he asks (coach.tsx, R883). */
export const wonOne = (k: Subject | 'single'): boolean => noted(`won:${k}`);
export const hasWon = (k: Subject | 'single'): void => note(`won:${k}`);
export const OFFER: Record<Subject, string> = { field: 'Never led a battle?', out: 'Never led a siege?', in: 'Never held a wall?', sea: 'Never fought at sea?', rank: 'Never stood in the line?' };
