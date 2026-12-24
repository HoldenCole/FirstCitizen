// Conquest: its honours (R758, engine/conquest/praemia.ts): the page of them, and the line under a fight that won one.
// They are kept under a key of their own, so that an honour stays when what it was won with is forgotten.
import { useEffect, useRef, useState } from 'preact/hooks';
import { BATTLES } from '../data/conquest/battles';
import { HONOURS, SHELVES, farOf, honourOf, newly, type Honour, type Kept } from '../engine/conquest/praemia';
import { records } from './conquestBattles';
import { houses } from './conquestDuxKeep';
import { laurels } from './conquestKeep';
import { keptRun, marks } from './conquestRun';
import { typing } from './keys';
import { practised } from './practiceKeep';
import './conquestPraemia.css';

const KEY = 'first-citizen-conquest-honours';
/** the ids that were won: what a desktop build sends to Steam (docs/CONQUEST_HONOURS.md) */
export function honoured(): string[] { try { const l: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string' && !!honourOf(x)) : []; } catch { return []; } }
export function keptAll(): Kept { const r = keptRun(); return { won: laurels(), days: records().filter((x) => BATTLES.some((b) => b.id === x.id)), roads: [...marks().map((m) => m.wars), r?.wars ?? 0], houses: r ? [...houses(), r.house] : houses(), lessons: Object.keys(practised().done).length }; }
/** Those that this moment has won; they are written down at once. */
export function claim(): Honour[] { const had = honoured(), l = newly(keptAll(), had); if (l.length) try { localStorage.setItem(KEY, JSON.stringify([...had, ...l.map((h) => h.id)])); } catch { /* they are won again next time */ } return l; }
export const honoursLine = (): string => `${honoured().length} of ${HONOURS.length}`;

const LEAF = [14, 38, 62, 86, 110, 134].flatMap((a) => ([1, -1] as const).map((s) => { const t = a * Math.PI / 180; return `<path d="M0 0C5 -7 5 -14 0 -20C-5 -14 -5 -7 0 0Z" transform="translate(${(s * Math.sin(t) * 30).toFixed(1)} ${(Math.cos(t) * 30).toFixed(1)}) rotate(${s * (74 - a)})"/>`; })).join('');
const Laurel1 = ({ on }: { on: boolean }) => <svg class={`pm-leaf ${on ? 'on' : ''}`} viewBox="-46 -46 92 92" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: `<path d="M-3 31C-26 27 -34 4 -25 -20M3 31C26 27 34 4 25 -20" fill="none"/>${LEAF}` }} />;

/** Under a fight, a war, a road or a lesson: what it has won, once. A war is written down after its last page is drawn, and so it waits for that. */
export function Earned() {
  const [l, set] = useState<Honour[]>([]); useEffect(() => { const t = setTimeout(() => set(claim()), 80); return () => clearTimeout(t); }, []); if (!l.length) return null; const some = l.slice(0, 3), more = l.length - some.length;
  return <div class="pm-earned" role="status">{some.map((h) => <p key={h.id}><Laurel1 on /><span><b>{h.name}</b> {h.say}</span></p>)}{more > 0 && <p><span>And {more} more, on the page of honours.</span></p>}</div>;
}
export function Honours({ back }: { back: () => void }) {
  const [k] = useState(() => { claim(); return keptAll(); }), had = honoured(), top = useRef<HTMLDivElement>(null);
  useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); const key = (e: KeyboardEvent) => { if (e.defaultPrevented || typing(e) || document.querySelector('.modal')) return; const roll = top.current?.querySelector('.pm-all'); if (e.key === 'Escape') { e.preventDefault(); back(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); roll?.scrollBy({ top: e.key === 'ArrowDown' ? 120 : -120 }); } }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, []);
  return <div class="cq cq-choose" ref={top}>
    <div class="cq-top"><h1>Honours</h1><span class="cq-say">{honoursLine()} won</span><button class="linkish pb-out" data-back data-first onClick={back}>Back</button></div>
    <div class="pm-all">{SHELVES.map((s) => <section key={s.id}><h2>{s.name}</h2><ul>{HONOURS.filter((h) => h.on === s.id).map((h) => { const on = had.includes(h.id), n = farOf(h, k); return (
      <li key={h.id} class={on ? 'on' : ''}><Laurel1 on={on} /><b>{h.name}</b><span>{h.say}</span>{on ? <i>won</i> : h.of ? <i>{n} of {h.of}</i> : null}</li>); })}</ul></section>)}</div>
  </div>;
}
