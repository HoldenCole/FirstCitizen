// A game controller (a Steam Deck's own buttons, or a pad): the cross or the left stick moves the focus, A works it, B goes
// back, the shoulders turn the tabs, X ends the month, Y asks what a thing is in Conquest, Menu opens the menu, the right stick and the triggers scroll.
import { moveFocus, scrollPane, setBy, type Dir } from './keys';

export type PadAct = Dir | 'ok' | 'back' | 'end' | 'prev' | 'next' | 'menu' | 'pageUp' | 'pageDown' | 'ask';
/** the buttons of the standard layout */
const BUTTONS: Record<number, PadAct> = { 0: 'ok', 1: 'back', 2: 'end', 3: 'ask', 4: 'prev', 5: 'next', 6: 'pageUp', 7: 'pageDown', 9: 'menu', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const HELD: readonly PadAct[] = ['up', 'down', 'left', 'right', 'pageUp', 'pageDown'];
const FIRST = 380, AGAIN = 130, DEAD = 0.55;
export interface PadState { buttons: readonly { pressed: boolean }[]; axes: readonly number[] }
/** what is held down now: the stick speaks for one direction, the one it leans to most */
export function heldActs(p: PadState): PadAct[] {
  const out = new Set<PadAct>();
  for (const [i, a] of Object.entries(BUTTONS)) if (p.buttons[Number(i)]?.pressed) out.add(a);
  const [x = 0, y = 0] = p.axes;
  if (Math.max(Math.abs(x), Math.abs(y)) > DEAD) out.add(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up');
  return [...out];
}
/** Turns what is held into what happens: once on the press, and for the directions again while they are kept down. */
export function padReader(): (held: PadAct[], now: number) => PadAct[] {
  const since = new Map<PadAct, number>();
  return (held, now) => {
    for (const a of [...since.keys()]) if (!held.includes(a)) since.delete(a);
    return held.filter((a) => {
      const due = since.get(a);
      if (due === undefined) { since.set(a, now + FIRST); return true; }
      if (HELD.includes(a) && now >= due) { since.set(a, now + AGAIN); return true; }
      return false;
    });
  };
}

/** a list or a slider is turned with left and right while the focus stands on it */
function turn(dir: Dir): boolean {
  const el = document.activeElement;
  const by = dir === 'right' ? 1 : dir === 'left' ? -1 : 0;
  if (!by) return false;
  const line = el?.closest('.look-line'); // a line of the face editor: its arrows
  if (line) { line.querySelectorAll('button')[by > 0 ? 1 : 0].click(); return true; }
  if (el instanceof HTMLSelectElement) {
    let i = el.selectedIndex + by;
    while (el.options[i]?.disabled) i += by;
    if (!el.options[i]) return true;
    el.selectedIndex = i;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  if (el instanceof HTMLInputElement && el.type === 'range') {
    if (by > 0) el.stepUp(); else el.stepDown();
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  return false;
}

/** Reads the controller while one is connected. `run` does what belongs to the game: back, end, tabs, menu. */
export function watchPad(run: (a: 'back' | 'end' | 'prev' | 'next' | 'menu') => void, onUse: () => void): void {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
  const read = padReader();
  let on = false;
  const act = (a: PadAct) => {
    setBy('pad'); onUse();
    const page = document.querySelector<HTMLElement>('.month-turn'); // the new month's page: any button goes on
    if (page) { page.click(); return; }
    if (a === 'up' || a === 'down' || a === 'left' || a === 'right') { if (!turn(a)) moveFocus(a); }
    else if (a === 'pageUp' || a === 'pageDown') scrollPane(a === 'pageDown' ? 0.7 : -0.7);
    else if (a === 'ok') { const el = document.activeElement as HTMLElement | null; if (el && el !== document.body && !el.matches('.modal, .fpop, .main')) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); else moveFocus('down'); }
    else if (a === 'ask') document.querySelector<HTMLElement>('.cq-sign')?.click(); // "What is this?" (conquestAsk.tsx)
    else run(a);
  };
  const tick = () => {
    const pads = [...navigator.getGamepads()].filter((p): p is Gamepad => !!p && p.connected);
    if (!pads.length) { on = false; return; }
    if (document.hasFocus()) {
      for (const a of read([...new Set(pads.flatMap(heldActs))], performance.now())) act(a);
      const lean = pads.map((p) => p.axes[3] ?? 0).find((y) => Math.abs(y) > 0.25);
      if (lean) scrollPane(lean * 0.025, false);
    }
    requestAnimationFrame(tick);
  };
  const start = () => { if (!on) { on = true; requestAnimationFrame(tick); } };
  window.addEventListener('gamepadconnected', start);
  if ([...navigator.getGamepads()].some(Boolean)) start();
}
