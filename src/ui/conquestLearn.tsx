// The hand that shows a thing the first time (R733): a drawn hand points at the very button, and one line stands behind it. What
// is shown, and when, is the engine's (engine/conquest/lesson.ts); here it is laid on the screen, follows its thing about, and is
// put away for good once the thing is done. The marks are kept beside the saves, one list for all wars. It never stands in the
// way of a press, and "Leave me to it" sends it away (the settings call it back).
import { useEffect, useReducer, useRef } from 'preact/hooks';
import { lessonNow, type Lesson, type LessonId, type Step, type Target } from '../engine/conquest/lesson';
import { still } from './conquestKit';
import { store } from './store';
import './conquestLearn.css';

const KEY = 'first-citizen-conquest-learnt';
let marks: Set<string> | undefined;
export function learnt(): Set<string> { if (!marks) { marks = new Set(); try { const l: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); if (Array.isArray(l)) for (const x of l) if (typeof x === 'string') marks.add(x); } catch { /* it is all new again */ } } return marks; }
const write = (): void => { try { localStorage.setItem(KEY, JSON.stringify([...learnt()])); } catch { /* it will be shown again */ } };
export function learn(id: LessonId): void { if (!learnt().has(id)) { learnt().add(id); write(); } }
/** "First command" begun anew teaches from the beginning. */
export function unlearn(): void { learnt().clear(); write(); store.setPrefs({ showHow: true }); }

/** what a button is called, without its key and its numbers */
const words = (b: Element): string => (b.matches('.cq-buy') ? b.querySelector('.v > b')?.textContent ?? '' : [...(b.querySelector('.v')?.childNodes ?? [])].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('')).trim();
const shown = (x: Element): x is HTMLElement => x instanceof HTMLElement && x.getClientRects().length > 0;
/** the thing itself, on the screen */
export function find(t: Target): HTMLElement | undefined {
  const top = [...document.querySelectorAll('.modal')].pop() ?? document, all = (q: string) => [...top.querySelectorAll(q)].filter(shown);
  if ('place' in t) return all(`.cq-map:not(.cq-quiet) [data-place="${t.place}"]`)[0];
  if ('lane' in t) return all(`.fg-at.ours[data-lane="${t.lane}"], .fg-at[data-lane="${t.lane}"]`)[0];
  if ('foe' in t) return all('.fg-at:not(.ours)')[t.foe];
  if ('like' in t) return all('.cq-verbs .fg-verb, .fg-verbs .fg-verb').find((b) => words(b).toLowerCase().includes(t.like) && !(b as HTMLButtonElement).disabled);
  if ('deed' in t) return all('.fg-rank .fg-deed, .fg-rank .fg-verbs .fg-verb')[t.deed];
  if ('verb' in t) return all('.cq-verbs .fg-verb, .fg-verbs .fg-verb, .cq-buy').find((b) => words(b) === t.verb && !(b as HTMLButtonElement).disabled);
  return all(t.at)[0];
}
/** a hand cut on a plate, its finger to the right */
const HAND = `<svg viewBox="-2 0 68 42" aria-hidden="true"><path d="M0 7L15 5.500V35L0 33.500Z" fill="var(--rubric)" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round"/><path d="M4.500 11v18.500" stroke="var(--paper-hi)" stroke-width="1.6" stroke-linecap="round"/><path d="M15 9.500C21 8.500 25 5 29.500 2.800C34 .8 38.500 2.400 37.500 5.400C36.600 8 33.500 9.200 32.500 11.200L60.500 13C64.800 13.500 64.800 19.600 60.500 20L42 20.400C45 21.600 45 26 41.600 26.600C44 28.200 42.800 31.800 39.600 31.800C41 33.900 39 36.800 35.500 36.300C28 37.200 21 35.600 15 33Z" fill="var(--paper-hi)" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round"/><path d="M42 20.400C38 20.600 34.500 20 32 18.600M41.600 26.600C37.500 26.600 34.500 25.800 32 24.500M39.600 31.800C36.500 31.800 33.500 31 31.500 29.800M57 13.800q2 2.400 0 5" fill="none" stroke="var(--ink)" stroke-width="1.3" stroke-linecap="round"/></svg>`;

/** a finger has no pointer to rest, and a controller no question mark */
const asSaid = (t: string): string => `${t.replace('Point at the number, or press ?', store.pad ? 'Press Y and point at the number' : matchMedia('(hover: none)').matches ? 'Hold a finger on the number' : 'Point at the number, or press ?')}.`.replace('?.', '?');
/** Lays the first lesson that is not learnt on the screen. `turn`: which turn of what it is, for only one new thing is shown in
 *  each, unless `many`. */
export function Teach({ lessons: all, turn, many }: { lessons: Lesson[]; turn: string; many?: boolean }) {
  const lessons = all.filter((x) => !x.ifThere || find(x.road[0].at));
  const [, tick] = useReducer((n: number) => n + 1, 0), box = useRef<HTMLDivElement>(null), at = useRef<{ id?: LessonId; step: number; pressed: Set<number>; since: number; turn: string; done: number; missed: Map<string, number>; stays?: boolean }>({ step: 0, pressed: new Set(), since: 0, turn, done: 0, missed: new Map() }).current;
  const on = store.prefs.showHow, over = (id: LessonId) => { if (!at.stays) learn(id); at.done++; at.id = undefined; };
  // a turn has gone by: what was looked at is known, and what was passed over twice is not wanted
  if (at.turn !== turn) { if (at.id && !at.stays) { const l = at.missed.get(at.id) ?? 0, last = at.pressed.size > 0 || l >= (many ? 2 : 0); if (last) learn(at.id); else at.missed.set(at.id, l + 1); } at.id = undefined; at.turn = turn; at.done = 0; }
  let now: Lesson | undefined = on ? lessons.find((x) => x.id === at.id && !learnt().has(x.id)) : undefined;
  if (on && !now) { if (at.id && !lessons.some((x) => x.id === at.id)) over(at.id); at.id = undefined; if (many || !at.done) now = lessonNow(lessons, learnt()); if (now) { at.id = now.id; at.stays = !!now.stays; at.step = 0; at.pressed = new Set(); at.since = Date.now(); } }
  /** A step is behind him when its button is down, or was pressed where it does not stay down. A body is behind him as soon as its
   *  order is given: the next body is chosen after it, and that lets the first one go. */
  const past = (road: Step[], i: number): boolean => {
    const s = road[i], next = road[i + 1], el = find(s.at), down = el?.getAttribute('aria-pressed') ?? undefined;
    if ('lane' in s.at && next && 'verb' in next.at) return at.pressed.has(i + 1) || down === 'true';
    if ('verb' in s.at && down === 'true') at.pressed.add(i);
    if (down !== undefined && !('verb' in s.at)) return down === 'true';
    return !!el?.classList.contains('aim') || at.pressed.has(i) || (!el && !!next && !!find(next.at));
  };
  const stepOf = (l: Lesson): number => { let i = 0; while (i < l.road.length - 1 && past(l.road, i)) i++; return i; };
  const live = useRef(now); live.current = now;
  useEffect(() => {
    const press = (e: Event) => {
      const l = live.current; if (!l || box.current?.contains(e.target as Node)) return;
      const i = stepOf(l), el = find(l.road[i].at), hit = !!el && el.contains(e.target as Node);
      if (l.look) { if (Date.now() - at.since > 500) { over(l.id); setTimeout(() => tick(0), 0); } return; }
      if (hit) { at.pressed.add(i); if (i === l.road.length - 1) over(l.id); }
      setTimeout(() => tick(0), 30);
    };
    document.addEventListener('click', press, true); return () => document.removeEventListener('click', press, true);
  }, []);
  // it stays with its thing: the map slides, the men move, a window opens
  useEffect(() => {
    if (!now) return; let was = '', brought = '';
    const lay = () => {
      const l = live.current, el = box.current; if (!l || !el) return;
      const s = l.road[stepOf(l)], t = find(s.at), r = t?.getBoundingClientRect();
      // a row further down a page is brought to him, once
      if (t && r && t.matches('.cq-buy') && brought !== s.line && (r.top < 90 || r.bottom > innerHeight - 90)) { brought = s.line; t.scrollIntoView({ block: 'center' }); return; }
      if (!r || r.right < 0 || r.left > innerWidth || r.bottom < 0 || r.top > innerHeight || document.querySelector('.cq-ask') || (l.late && Date.now() - at.since < 6000)) { el.style.visibility = 'hidden'; was = ''; return; }
      const say = el.querySelector<HTMLElement>('p')!; if (say.dataset.say !== s.line) { say.dataset.say = s.line; say.firstChild!.textContent = asSaid(s.line); was = ''; }
      const w = say.offsetWidth, h = say.offsetHeight, x = Math.max(8, Math.min(innerWidth - 8, r.left + r.width / 2)), town = 'place' in s.at, lane = 'lane' in s.at || 'foe' in s.at, top = town ? r.top - 14 : t!.matches('.cq-buy') ? r.top + 18 : r.top, foot = lane ? r.bottom + 26 : r.bottom;
      // the line stands behind the hand; where that would cover the head of the page, it stands beside it, or the hand comes from below
      const head = document.querySelector('.cq-top, .fg-head')?.getBoundingClientRect().bottom ?? 0, tight = top - 64 - h < (town || lane ? head + 4 : 4), right = x + 26 + w <= innerWidth - 8, beside = tight && town && (top - 60 >= head || innerHeight - foot <= h + 78) && (right || x - 26 - w >= 8), eve = 'verb' in s.at && !!document.querySelector('.cq-odds') && innerWidth < 721, below = innerHeight - foot > h + 78, tall = (eve || tight) && !beside && below;
      // on the map it goes where it hides the fewest armies and names
      const clear = (v: number) => Math.max(8 - x, Math.min(innerWidth - 8 - x - w, v)), hides = (v: number, y: number) => [...document.querySelectorAll('.cq-map:not(.cq-quiet) :is(.cq-army, .cq-who, .cq-name)')].filter((q) => { const b = q.getBoundingClientRect(); return b.width > 0 && b.left < x + v + w && b.right > x + v && b.top < y + h && b.bottom > y; }).length;
      const lie = (v: number, u: boolean) => ({ v: clear(v), u, n: hides(clear(v), u ? foot + 64 : top - 64 - h) }), ground = document.querySelector('.cq-foot')?.getBoundingClientRect().top ?? innerHeight;
      const seat = town && !beside ? [tall, ...(!tight && foot + 64 + h < ground ? [!tall] : [])].flatMap((u) => [lie(-w / 2, u), lie(30 - w, u), lie(-30, u)]).sort((a, b) => a.n - b.n)[0] : { v: clear(-w / 2), u: tall };
      const up = seat.u, tip = up ? foot + 4 : top - 4, back = up ? 60 : -60 - h;
      const key = [x, tip, up, w, innerWidth, seat.v].map(String).join(); if (key === was) return; was = key;
      el.dataset.to = up ? 'up' : 'down'; el.style.visibility = 'visible'; el.style.transform = `translate(${Math.round(x)}px, ${Math.round(tip)}px)`;
      const lx = beside ? (right ? 26 : -26 - w) : seat.v, ly = beside ? Math.max(head + 6 - tip, -30 - h / 2) : back;
      say.style.transform = `translate(${Math.round(lx)}px, ${Math.round(ly)}px)`;
    };
    lay(); const t = setInterval(lay, 90); addEventListener('resize', lay); return () => { clearInterval(t); removeEventListener('resize', lay); };
  }, [now?.id]);
  if (!now) return null;
  return <div class={`cq-hand ${still() ? 'still' : ''}`} ref={box} style={{ visibility: 'hidden' }}><i dangerouslySetInnerHTML={{ __html: HAND }} /><p role="status"><span>{asSaid(now.road[stepOf(now)].line)}</span><button class="linkish" onClick={() => { store.setPrefs({ showHow: false }); tick(0); }}>Leave me to it</button></p></div>;
}
