// The hand that draws on the field (R755): the line under the pointer, the word for what it says so far, and the dotted rest of a
// line that is not yet done. What a line means is in ui/drawnOrder.ts; ui/fieldGame.tsx gives the orders. It keeps its own state,
// so that the whole field is not drawn again at every move of the hand.
import './ink.css';
import type { ComponentChildren } from 'preact';
import { useEffect, useReducer, useRef } from 'preact/hooks';
import type { Acies, Order } from '../engine/acies';
import { tip, type Plan } from './fieldArt';
import { place } from './fieldGame';
import { n } from './titleScene';
import { readLine, SLIP, thin, type From, type Intent, type Pt, type Read } from './drawnOrder';

const KEY = 'first-citizen-drew';
let drew: boolean | undefined;
/** whether he has ever drawn an order: until then the field says that it can be done */
export const hasDrawn = (): boolean => { if (drew === undefined) { try { drew = localStorage.getItem(KEY) === '1'; } catch { drew = false; } } return drew; };
const nowDrawn = (): void => { if (hasDrawn()) return; drew = true; try { localStorage.setItem(KEY, '1'); } catch { /* it will be said again */ } };

/** a smooth line through the points */
export function curve(l: readonly Pt[]): string {
  if (l.length < 2) return ''; let d = `M ${n(l[0].x)} ${n(l[0].y)}`;
  for (let i = 1; i < l.length - 1; i++) d += ` Q ${n(l[i].x)} ${n(l[i].y)} ${n((l[i].x + l[i + 1].x) / 2)} ${n((l[i].y + l[i + 1].y) / 2)}`;
  const e = l[l.length - 1]; return `${d} L ${n(e.x)} ${n(e.y)}`;
}
const head = (l: readonly Pt[], k: number): string => { const e = l[l.length - 1]; let b = l[0]; for (let i = l.length - 2; i >= 0; i--) if (Math.hypot(e.x - l[i].x, e.y - l[i].y) > 22) { b = l[i]; break; } return tip(e.x, e.y, e.x - b.x, e.y - b.y, k); };

interface Drawn { from: From; line: Pt[]; read: Read; touch: boolean; id: number }
export function Ink({ p, a, home, can, more, plans, busy, words, start, drawn }: { p: Plan; a: Acies; /** where the general stands when he is with nobody */ home: number; can: (lane: number) => readonly Order[]; /** a line may speak of the turns to come */ more: boolean; plans: readonly Intent[]; /** a turn is being shown */ busy: boolean; words: (o: Order, first: boolean) => ComponentChildren; /** a hand is laid on them */ start: (lane: number) => void; drawn: (r: Read, line: Pt[]) => void }) {
  const at = useRef<HTMLDivElement>(null), now = useRef<Drawn | undefined>(undefined), [, tick] = useReducer((x: number) => x + 1, 0), live = useRef({ p, a, can, more, start, drawn }); live.current = { p, a, can, more, start, drawn };
  useEffect(() => {
    const sheet = at.current?.parentElement; if (!sheet) return; let off: (() => void) | undefined, frame = 0;
    const pt = (e: PointerEvent): Pt => { const r = sheet.getBoundingClientRect(), q = live.current.p; return { x: ((e.clientX - r.left) / r.width) * q.W, y: ((e.clientY - r.top) / r.height) * q.H }; };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || off || live.current.a.over || document.documentElement.hasAttribute('data-asking')) return;
      const el = (e.target as Element).closest<HTMLElement>('.fg-at.ours, .fg-grab'); if (!el || !sheet.contains(el)) return;
      const lane = el.dataset.lane === undefined ? -1 : Number(el.dataset.lane), from: From = lane >= 0 ? { k: 'body', lane } : { k: el.dataset.from as 'reserve' }, zero = pt(e), x0 = e.clientX, y0 = e.clientY; if (from.k === 'body' && !live.current.a.mine[lane].up) return;
      const go = (m: PointerEvent) => {
        if (m.pointerId !== e.pointerId) return; const q = pt(m); let d = now.current;
        if (!d) { if (Math.hypot(m.clientX - x0, m.clientY - y0) < SLIP) return; if (lane >= 0) live.current.start(lane); d = now.current = { from, line: [zero], read: { then: [] }, touch: e.pointerType === 'touch', id: e.pointerId }; }
        const all = m.getCoalescedEvents?.() ?? []; for (const c of all.length ? all : [m]) d.line.push(pt(c)); d.line = thin(d.line); if (d.line[d.line.length - 1] !== q) d.line = [...thin(d.line), q];
        const c = live.current; d.read = readLine(c.p, c.a, d.from, d.line, c.can, c.more); if (!frame) frame = requestAnimationFrame(() => { frame = 0; tick(0); });
      };
      const stop = (done: boolean) => { off?.(); off = undefined; const d = now.current; now.current = undefined; if (!d) return; const eat = (c: Event) => { c.stopPropagation(); c.preventDefault(); }; window.addEventListener('click', eat, true); setTimeout(() => window.removeEventListener('click', eat, true)); tick(0); if (done && d.read.now) { nowDrawn(); live.current.drawn(d.read, d.line); } };
      const up = (m: PointerEvent) => { if (m.pointerId === e.pointerId) stop(true); }, no = (m: PointerEvent) => { if (m.pointerId === e.pointerId) stop(false); }, key = (k: KeyboardEvent) => { if (k.key === 'Escape' && now.current) { k.preventDefault(); k.stopPropagation(); stop(false); } }, left = () => stop(false);
      window.addEventListener('pointermove', go); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', no); window.addEventListener('keydown', key, true); window.addEventListener('blur', left);
      off = () => { window.removeEventListener('pointermove', go); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', no); window.removeEventListener('keydown', key, true); window.removeEventListener('blur', left); };
    };
    const held = (e: Event) => { if (off) e.preventDefault(); }, page: [string, (e: Event) => void][] = [['contextmenu', held], ['dragstart', held], ['selectstart', held]]; // a stroke that marked the words on the page kept the next one from being drawn
    sheet.addEventListener('pointerdown', down); for (const [k, f] of page) document.addEventListener(k, f);
    return () => { off?.(); cancelAnimationFrame(frame); sheet.removeEventListener('pointerdown', down); for (const [k, f] of page) document.removeEventListener(k, f); };
  }, []);
  const d = now.current, e = d?.line[d.line.length - 1], small = p.bw < 120, lead = a.lead >= 0 && a.mine[a.lead].up;
  const zone = (from: string, x: number, y: number, w: number, h: number) => <i class="fg-grab" key={from} data-from={from} style={{ ...place(x, y, p.W, p.H), width: `${(w / p.W) * 100}%`, height: `${(h / p.H) * 100}%` }} />;
  return <div class="fg-ink" ref={at}>
    {!a.over && !busy && <>
      {a.reserve && zone('reserve', p.W / 2, p.ry + 6, p.bw * 0.9, p.bh)}
      {zone('ride', lead ? p.cx(a.lead) + p.bw * 0.34 : home, lead ? p.my - a.mine[a.lead].pos * p.step + p.bh / 2 + 24 : p.ry + (p.W < 1600 ? 40 : 12), 70, 90)}
      {(a.volleys ?? 0) > 0 && zone('volley', p.W / 2 + p.bw * (small ? 1.9 : 1.42), p.ry + 14, 100, 70)}
      {(a.tusks ?? 0) > 0 && zone('loose', p.W / 2 - p.bw * 1.15, p.ry + 34, 90 + 50 * (a.tusks ?? 0), 90)}
    </>}
    <svg viewBox={`0 0 ${p.W} ${p.H}`} aria-hidden="true" focusable="false">
      {!busy && !a.over && plans.map((q) => { const end = q.steps[q.steps.length - 1].end, l = q.line.slice(Math.max(0, q.done), end + 1); return l.length > 1 && <g key={q.lane}><path class="fg-later" d={curve(l)} /><path class="fg-tip" d={head(l, 17)} />{q.steps.map((s, i) => { const z = q.line[s.end], u = q.line[Math.max(0, s.end - 4)]; return <text key={s.end} x={n(z.x + (u.x > z.x ? -22 : 22))} y={n(z.y - 14)}>{i + 2}</text>; })}</g>; })}
      {d && d.line.length > 1 && <g class={d.read.now ? '' : 'none'}><path class="fg-stroke" d={curve(d.line)} /><path class="fg-tip" d={head(d.line, 24)} /></g>}
    </svg>
    {d && e && <p class={`fg-says ${d.touch || small ? 'high' : e.x > p.W / 2 ? 'left' : 'right'}`} style={/* beside the hand, in the ground between the lines: over it, it hid the sign that he was reading */ place(d.touch || small ? Math.max(p.core[0] + p.core[2] * 0.3, Math.min(p.core[0] + p.core[2] * 0.7, e.x)) : e.x, Math.max(d.touch || small ? p.core[1] + 90 : p.fy + p.bh * 1.25, e.y), p.W, p.H)} role="status">
      {d.read.now ? <>{words(d.read.now, true)}{d.read.then.map((s, i) => <span key={i}>, then {words({ lane: d.read.now!.lane, act: s.act, ...(s.to === undefined ? {} : { to: s.to }) }, false)}</span>)}</> : 'No order'}</p>}
    {!hasDrawn() && !d && !a.over && !busy && <p class="fg-canink" style={place(p.core[0] + p.core[2] / 2, p.my - (p.my - p.fy) * 0.46, p.W, p.H)}>Drag from your men to draw an order</p>}
  </div>;
}
