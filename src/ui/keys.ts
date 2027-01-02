// The keyboard, the mouse and the controller share one idea of where you are: which window is on top, what in it can be
// chosen, and where the focus goes when a window shuts. The pure parts (which key means what, which neighbour lies in a
// direction) are tested in tests/r537a.test.ts.
import type { Tab } from './store';

/** the contents list in its groups: the man, his house, the city and the world, the books */
export const TAB_GROUPS: readonly (readonly Tab[])[] = [['overview', 'actions', 'decisions', 'career'], ['family', 'estates', 'business', 'people'], ['senate', 'republic', 'world', 'gods'], ['chronicle', 'annals', 'help']];
/** the tabs in order */
export const TAB_ORDER: readonly Tab[] = TAB_GROUPS.flat();
const LETTERS: Partial<Record<Tab, string>> = { business: 'b', gods: 'g', chronicle: 'c', annals: 'a', help: 'h' };
/** ten of them answer to 1…9 and 0, the rest to a letter */
const NUMBERED: readonly Tab[] = TAB_ORDER.filter((t) => !LETTERS[t]);
export const tabKey = (t: Tab): string => { const i = NUMBERED.indexOf(t); return i < 0 ? LETTERS[t]!.toUpperCase() : i === 9 ? '0' : String(i + 1); };
/** the tab a key opens from the one shown: a number, or [ and ] for the one before and after */
export function tabForKey(key: string, at: Tab): Tab | undefined {
  if (/^[0-9]$/.test(key)) return NUMBERED[key === '0' ? 9 : Number(key) - 1];
  const named = TAB_ORDER.find((t) => LETTERS[t] === key.toLowerCase());
  if (named) return named;
  const step = key === ']' ? 1 : key === '[' ? -1 : 0;
  return step ? TAB_ORDER[(TAB_ORDER.indexOf(at) + step + TAB_ORDER.length) % TAB_ORDER.length] : undefined;
}

export type Dir = 'up' | 'down' | 'left' | 'right';
export interface Box { left: number; top: number; right: number; bottom: number }
/** The nearest box in a direction: near along the way first, and little off to the side. -1 if there is none. */
export function nextInDirection(from: Box, boxes: Box[], dir: Dir): number {
  let best = -1, cost = Infinity;
  const v = dir === 'up' || dir === 'down', s = dir === 'down' || dir === 'right' ? 1 : -1;
  const mid = (b: Box, along: boolean) => (along === v ? (b.top + b.bottom) / 2 : (b.left + b.right) / 2);
  boxes.forEach((b, i) => {
    const gap = v ? (s > 0 ? b.top - from.bottom : from.top - b.bottom) : s > 0 ? b.left - from.right : from.left - b.right;
    if ((mid(b, true) - mid(from, true)) * s <= 1 || gap < -Math.min(v ? from.bottom - from.top : from.right - from.left, v ? b.bottom - b.top : b.right - b.left) / 2) return;
    // boxes that overlap across the way count as straight ahead
    const lo = v ? Math.max(from.left, b.left) - Math.min(from.right, b.right) : Math.max(from.top, b.top) - Math.min(from.bottom, b.bottom);
    const c = Math.max(0, gap) + Math.max(0, lo) * 2.5 + Math.abs(mid(b, false) - mid(from, false)) * 0.15;
    if (c < cost) { cost = c; best = i; }
  });
  return best;
}

/** How the last thing was done. A control reached by keyboard or controller answers to Enter; one only clicked does not. */
export type By = 'pointer' | 'keys' | 'pad';
let by: By = 'pointer';
export const lastBy = (): By => by;
export function setBy(b: By): void {
  by = b;
  if (typeof document !== 'undefined') document.documentElement.dataset.input = b;
}
/** Does Enter belong to the control it stands on? (Otherwise it ends the month, or shuts the result.) */
export const enterWorksIt = (interactive: boolean, how: By): boolean => interactive && how !== 'pointer';

/** Keys typed into a text field or with a modifier are not shortcuts. */
export const typing = (e: KeyboardEvent): boolean => e.ctrlKey || e.metaKey || e.altKey || (e.target instanceof HTMLElement && (e.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)));

const CAN = 'button:not([disabled]), a[href], input:not([disabled]):not([type="file"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
const seen = (x: HTMLElement): boolean => x.getClientRects().length > 0 && getComputedStyle(x).visibility !== 'hidden';
export const topWindow = (): HTMLElement | undefined => [...document.querySelectorAll<HTMLElement>('.modal')].pop();
/** the part of the screen the player is dealing with */
const layer = (): HTMLElement => topWindow() ?? document.querySelector<HTMLElement>('.fpop') ?? document.body;
const choices = (el: HTMLElement): HTMLElement[] => [...el.querySelectorAll<HTMLElement>(CAN)].filter((x) => seen(x) && !x.matches('.side .lex, .ov-side .lex, .look-line button')); // the stick passes over the words of the day-book, and over the arrows of the face editor (left and right work them)
/** Where to begin in a window: its first answer or the button marked for it, never a glossed word in the text. */
export const firstChoice = (el: HTMLElement): HTMLElement | undefined => [...el.querySelectorAll<HTMLElement>('.opts .opt:not([disabled]), [data-first]:not([disabled])')].find(seen);

/** A window has just opened, the focus is on the window itself and its first answer can be seen: the arrows go to the answers.
 * (In a long window they scroll its text first.) */
export function choicesInView(): boolean {
  const box = topWindow(), first = box && document.activeElement === box ? firstChoice(box) : undefined;
  return !!first && !!box && first.getBoundingClientRect().bottom <= box.getBoundingClientRect().bottom + 2;
}

function put(el: HTMLElement): void {
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
/** Move the focus one step in a direction within the window on top; scroll it when nothing lies that way. */
export function moveFocus(dir: Dir): void {
  const box = layer(), all = choices(box), at = document.activeElement as HTMLElement | null;
  if (!at || at === document.body || !box.contains(at) || at === box || !all.includes(at)) {
    const start = firstChoice(box) ?? (box === document.body ? document.querySelector<HTMLElement>('.ng .sel, .nav .active, .title-menu button') : box.querySelector<HTMLElement>('.btn.primary:not([disabled])')) ?? all[0];
    if (start) put(start);
    return;
  }
  const v = dir === 'up' || dir === 'down', pane = scroller(at, box);
  const step = (l: HTMLElement[]) => nextInDirection(at.getBoundingClientRect(), l.map((x) => x.getBoundingClientRect()), dir);
  let rest = all.filter((x) => x !== at && !x.contains(at)), i = step(rest);
  // on the pages of a new life what is still below comes before the buttons at the foot
  if (v && pane?.matches('.ng-body') && !pane.contains(rest[i] ?? null)) { const inside = rest.filter((x) => pane.contains(x)), j = step(inside); if (j >= 0) { rest = inside; i = j; } }
  // a long passage between two controls is read through, not jumped over
  if (i >= 0 && v && pane) {
    const r = rest[i].getBoundingClientRect(), p = pane.getBoundingClientRect(), far = dir === 'down' ? r.top - p.bottom : p.top - r.bottom;
    if (far > 40 && pane.contains(rest[i])) { scrollPane(dir === 'down' ? 0.6 : -0.6); return; }
  }
  if (i >= 0) put(rest[i]);
  else if (v) scrollPane(dir === 'down' ? 0.5 : -0.5);
}
function scroller(from: Element | null, box: HTMLElement): HTMLElement | undefined {
  for (let x = from; x && x !== document.body; x = x.parentElement) if (x instanceof HTMLElement && x.scrollHeight > x.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(x).overflowY)) return x;
  // the words of a full-screen scene scroll in a column of their own (ui/stage.tsx Words)
  for (const words of box.querySelectorAll<HTMLElement>('.st-text, .st-does')) if (words.scrollHeight > words.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(words).overflowY)) return words;
  return box === document.body ? document.querySelector<HTMLElement>('.ng-body, .main') ?? undefined : box;
}
/** scroll the page under the focus by a part of its height */
export function scrollPane(part: number, smooth = true): void {
  const p = scroller(document.activeElement, layer());
  p?.scrollBy({ top: p.clientHeight * part, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
}

/** the last thing on the page itself that held the focus: windows and popovers give it back there */
let trail: HTMLElement | null = null;
export const placeNow = (): HTMLElement | null => { const a = document.activeElement as HTMLElement | null; return a && a !== document.body && !a.closest('.fpop') ? a : trail; };
/** Give the focus back after a window: to what opened it, else to the last place on the page, else to the page. */
export function giveBack(from: HTMLElement | null, shut?: HTMLElement | null): void {
  const at = document.activeElement;
  if (at && at !== document.body && at.isConnected && !shut?.contains(at)) return; // something else has taken it already
  // with another window still open the focus stays in it, never on the page behind
  const under = [...document.querySelectorAll<HTMLElement>('.modal')].filter((x) => x !== shut).pop();
  for (const x of [from, trail]) if (x && x !== document.body && x.isConnected && seen(x) && (!under || under.contains(x))) { x.focus({ preventScroll: true }); return; }
  // the row has gone (its action is spent): stay in the list it stood in
  (under ?? document.querySelector<HTMLElement>('.main'))?.focus({ preventScroll: true });
}

/** Where the hand is: the point last pressed, or the control that holds the focus. The ring of deeds opens there (ui/ring.tsx). */
let pressed: { x: number; y: number } | undefined;
export function handAt(): { x: number; y: number } | undefined {
  if (typeof document === 'undefined') return undefined;
  if (by === 'pointer' && pressed) return pressed;
  const r = document.activeElement && document.activeElement !== document.body ? document.activeElement.getBoundingClientRect() : undefined;
  return r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : pressed;
}
/** Listens for how the player works and where he was. Started once, from main.tsx. */
export function watchInput(): void {
  document.addEventListener('pointerdown', (e) => { setBy('pointer'); pressed = { x: e.clientX, y: e.clientY }; }, true);
  document.addEventListener('keydown', (e) => { if (['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) setBy('keys'); }, true);
  document.addEventListener('focusin', (e) => { const x = e.target as HTMLElement; if (x.closest('.main, .nav, .topbar, .title-menu, .ng')) trail = x; });
}

/** Full screen, where the machine allows it. Escape is kept for the game (hold it to leave), where that can be asked. */
export const canFill = (): boolean => typeof document !== 'undefined' && !!document.fullscreenEnabled;
export async function toggleFull(): Promise<void> {
  try {
    if (document.fullscreenElement) { await document.exitFullscreen(); return; }
    await document.documentElement.requestFullscreen();
    await (navigator as Navigator & { keyboard?: { lock?: (k: string[]) => Promise<void> } }).keyboard?.lock?.(['Escape']);
  } catch { /* the machine said no */ }
}
