// The hand that shows a thing the first time (R733): a drawn hand points at the very button, and one line stands behind it. What
// is shown, and when, is the engine's (engine/conquest/lesson.ts); here it is laid on the screen, follows its thing about, and is
// put away for good once the thing is done. The marks are kept beside the saves, one list for all wars. It never stands in the
// way of a press, and "Leave me to it" sends it away (the settings call it back).
import { useEffect, useReducer, useRef } from 'preact/hooks';
import { lessonNow, type Lesson, type LessonId, type Step, type Target } from '../engine/conquest/lesson';
import { still } from './conquestKit';
import { lay, shared, standing, type Box } from './handPlace';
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
  if ('deed' in t) return all(`.fg-rank .fg-deed[data-act="${t.deed}"], .fg-rank .fg-verb[data-act="${t.deed}"]`)[0];
  if ('verb' in t) return all('.cq-verbs .fg-verb, .fg-verbs .fg-verb, .cq-buy').find((b) => words(b) === t.verb && !(b as HTMLButtonElement).disabled);
  return all(t.at)[0];
}
/** a hand cut on a plate, its finger to the right */
export const HAND = `<svg viewBox="-2 0 68 42" aria-hidden="true"><path d="M0 7L15 5.500V35L0 33.500Z" fill="var(--rubric)" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round"/><path d="M4.500 11v18.500" stroke="var(--paper-hi)" stroke-width="1.6" stroke-linecap="round"/><path d="M15 9.500C21 8.500 25 5 29.500 2.800C34 .8 38.500 2.400 37.500 5.400C36.600 8 33.500 9.200 32.500 11.200L60.500 13C64.800 13.500 64.800 19.600 60.500 20L42 20.400C45 21.600 45 26 41.600 26.600C44 28.200 42.800 31.800 39.600 31.800C41 33.900 39 36.800 35.500 36.300C28 37.200 21 35.600 15 33Z" fill="var(--paper-hi)" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round"/><path d="M42 20.400C38 20.600 34.500 20 32 18.600M41.600 26.600C37.500 26.600 34.500 25.800 32 24.500M39.600 31.800C36.500 31.800 33.500 31 31.500 29.800M57 13.800q2 2.400 0 5" fill="none" stroke="var(--ink)" stroke-width="1.3" stroke-linecap="round"/></svg>`;

/** a finger has no pointer to rest, and a controller no question mark */
const asSaid = (t: string): string => `${t.replace('Point at the number, or press ?', store.pad ? 'Press Y and point at the number' : matchMedia('(hover: none)').matches ? 'Hold a finger on the number' : 'Point at the number, or press ?')}.`.replace('?.', '?');
/** the line in a box no broader than its words */
export function tight(say: HTMLElement): { w: number; h: number } { say.style.width = ''; const r = document.createRange(); r.selectNodeContents(say.firstChild!); const w = Math.min(Math.ceil(say.getBoundingClientRect().width), Math.ceil(Math.max(r.getBoundingClientRect().width, 96)) + 26); say.style.width = `${w}px`; return { w, h: say.offsetHeight }; }
/** where there is no room for a hand, a line is drawn round the thing itself */
function ring(t?: Element): void { document.querySelectorAll('[data-shown]').forEach((e) => { if (e !== t) e.removeAttribute('data-shown'); }); t?.setAttribute('data-shown', ''); }
/** Lays the first lesson that is not learnt on the screen. `turn`: which turn of what it is, for only one new thing is shown in
 *  each, unless `many`. */
export function Teach({ lessons: all, turn, many, room = many }: { lessons: Lesson[]; turn: string; many?: boolean; /** the war that teaches: a margin is kept free for the hand */ room?: boolean }) {
  const lessons = all.filter((x) => !x.ifThere || find(x.road[0].at));
  const [, tick] = useReducer((n: number) => n + 1, 0), box = useRef<HTMLDivElement>(null), drawn = useRef(false), at = useRef<{ id?: LessonId; step: number; pressed: Set<number>; since: number; turn: string; done: number; missed: Map<string, number>; stays?: boolean; /** it was on the screen */ seen?: boolean }>({ step: 0, pressed: new Set(), since: 0, turn, done: 0, missed: new Map() }).current;
  const on = store.prefs.showHow, over = (id: LessonId) => { if (!at.stays) learn(id); at.done++; at.id = undefined; };
  // a turn has gone by: what was looked at is known, and what was passed over twice is not wanted
  if (at.turn !== turn) { if (at.id && !at.stays && at.seen) { const l = at.missed.get(at.id) ?? 0, last = at.pressed.size > 0 || l >= (many ? 2 : 0); if (last) learn(at.id); else at.missed.set(at.id, l + 1); } at.id = undefined; at.turn = turn; at.done = 0; }
  let now: Lesson | undefined = on ? lessons.find((x) => x.id === at.id && !learnt().has(x.id)) : undefined;
  // what is pointed at is not on this page (a question is asked, a town is chosen): it waits, and what is there comes first (R744)
  const there = (l: Lesson): boolean => l.road.some((s) => !!find(s.at)), here = drawn.current ? lessons.filter(there) : [] /* the page before it still stands there, and its trumpet was taken for this one's (R806) */; if (now && !at.stays && !at.pressed.size && !there(now) && lessonNow(here, learnt())) { at.id = undefined; now = undefined; }
  if (on && !now) { if (at.id && !lessons.some((x) => x.id === at.id)) over(at.id); at.id = undefined; if (many || !at.done) now = lessonNow(here, learnt()) ?? lessonNow(lessons, learnt()); if (now) { at.id = now.id; at.seen = false; at.stays = !!now.stays; at.step = 0; at.pressed = new Set(); at.since = Date.now(); } }
  /** A step is behind him when its button is down, or was pressed where it does not stay down. A body is behind him as soon as its
   *  order is given: the next body is chosen after it, and that lets the first one go. */
  const past = (road: Step[], i: number): boolean => {
    const s = road[i], next = road[i + 1], el = find(s.at), down = el?.getAttribute('aria-pressed') ?? undefined;
    if ('lane' in s.at && next && 'verb' in next.at) return at.pressed.has(i + 1) || down === 'true';
    if ('verb' in s.at && down === 'true') at.pressed.add(i);
    if (down !== undefined && !('verb' in s.at)) return down === 'true';
    return !!el?.classList.contains('aim') || at.pressed.has(i) || (!el && !!next && !!find(next.at));
  };
  const stepOf = (l: Lesson): number => { let i = 0; if (at.stays && document.querySelector('.fg-play .fg-next')) return l.road.length - 1; /* his orders are given, if not these: the trumpet (R768) */ while (i < l.road.length - 1 && past(l.road, i)) i++; return i; };
  // in the war that teaches there is room for the hand beside every order, whether it stands there now or not: nothing moves for it
  useEffect(() => { document.documentElement.toggleAttribute('data-taught', !!on && !!room); return () => document.documentElement.removeAttribute('data-taught'); }, [on, room]);
  const live = useRef(now); live.current = now;
  useEffect(() => { drawn.current = true; }, []);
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
    if (!now) return; let was = '', brought = '', seen = '', tries = 0, lost = 0;
    /** something has come to stand under it, or it under something */
    const lies = (l: readonly Box[]): boolean => { const b = say0.getBoundingClientRect(), q = { x: b.left, y: b.top, w: b.width, h: b.height }; return l.some((x) => shared(x, q) > 4); };
    const put = () => {
      const l = live.current, el = box.current; if (!l || !el) return;
      const s = l.road[stepOf(l)], t = find(s.at), r = t?.getBoundingClientRect(); lost = t ? 0 : lost + 1; if (lost === 6) tick(0); const hide = () => { el.style.visibility = 'hidden'; was = seen = ''; ring(); };
      // a row further down a page is brought to him, once each time that he comes to the page
      if (!t?.matches('.cq-buy')) brought = '';
      if (t && r && t.matches('.cq-buy') && brought !== s.line && (r.top < 90 || r.bottom > innerHeight - 150)) { brought = s.line; t.scrollIntoView({ block: 'center' }); return; }
      if (!t || !r || r.right < 0 || r.left > innerWidth || r.bottom < 0 || r.top > innerHeight || document.querySelector('.cq-ask') || (l.late && Date.now() - at.since < 6000)) { hide(); return; }
      const what = standing([...document.querySelectorAll('.modal')].pop() ?? document, t), key = [s.line, innerWidth, innerHeight, r.left, r.top, ...what.strict.flatMap((b) => [b.x, b.y, b.w, b.h])].map((x) => (typeof x === 'number' ? Math.round(x) : x)).join();
      if (key === was) return; if (key !== seen && tries++ < 7) { if (say0.dataset.say !== s.line || lies(what.strict)) hide(); seen = key; return; } was = seen = key; tries = 0; // when all of it stands still
      const say = el.querySelector<HTMLElement>('p')!; if (say.dataset.say !== s.line) { say.dataset.say = s.line; say.firstChild!.textContent = asSaid(s.line); }
      const sizes = [336, 250, 200, 158].filter((w) => w < innerWidth - 16).map((w) => { say.style.maxWidth = `${w}px`; return { ...tight(say), m: w }; }).filter((x, k, q) => !k || x.w < q[k - 1].w - 8);
      const o = lay({ x: r.left, y: r.top, w: r.width, h: r.height }, sizes, what, { w: innerWidth, h: innerHeight });
      say.style.maxWidth = `${sizes.find((x) => x.w === o.say.w)?.m ?? 336}px`; tight(say); el.dataset.to = o.way; el.style.setProperty('--s', String(o.size)); el.style.visibility = 'visible'; at.seen = true; el.style.transform = `translate(${Math.round(o.tip.x)}px, ${Math.round(o.tip.y)}px)`;
      say.style.transform = `translate(${Math.round(o.say.x) - Math.round(o.tip.x)}px, ${Math.round(o.say.y) - Math.round(o.tip.y)}px)`; ring(o.size ? undefined : t);
    };
    const say0 = box.current!.querySelector<HTMLElement>('p')!; put(); const t = setInterval(put, 90); addEventListener('resize', put); return () => { clearInterval(t); removeEventListener('resize', put); ring(); };
  }, [now?.id]);
  if (!now) return null;
  return <div class={`cq-hand ${still() ? 'still' : ''}`} ref={box} style={{ visibility: 'hidden' }}><i dangerouslySetInnerHTML={{ __html: HAND }} /><p role="status"><span>{asSaid(now.road[stepOf(now)].line)}</span><button class="linkish" onClick={() => { store.setPrefs({ showHow: false }); tick(0); }}>Leave me to it</button></p></div>;
}
