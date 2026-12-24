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
export const OFFER: Record<Subject, string> = { field: 'Never led a battle?', out: 'Never led a siege?', in: 'Never held a wall?', sea: 'Never fought at sea?', rank: 'Never stood in the line?' };
