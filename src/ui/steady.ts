// The picture of a battle stands still (R744). What is written under it, and over it, takes more room or less with every body that is
// chosen, and the picture had what was left: a press on one squad moved the next one from under the finger. The room that was once
// needed is kept until the battle is over, or until the window has another size.
import { useRef } from 'preact/hooks';

const KEEPS = ['.fg-play > .fg-foot', '.fg-head'];
export function steady(board: Element | null): void {
  const page = board?.closest('.fg'); if (!page?.closest('.cq-fight')) return; const size = `${innerWidth}.${innerHeight}`;
  for (const q of KEEPS) for (const el of page.querySelectorAll<HTMLElement>(q)) {
    if (el.dataset.size !== size) { el.dataset.size = size; el.style.minHeight = ''; }
    const h = Math.ceil(el.getBoundingClientRect().height); if (h > (parseFloat(el.style.minHeight) || 0)) el.style.minHeight = `${h}px`;
  }
}
/** The last sentences that there is room for. */
export function lastOf(says: readonly string[], room: number): string {
  const l: string[] = []; let n = 0; for (const t of [...says].reverse()) { n += t.length + 2; if (l.length && n > room) break; l.unshift(t); } return `${l.join('. ')}.`;
}
/** How it stands is told when it stands otherwise than when it was last told, and not turn after turn: `now` when there is nothing else to say. */
export function useNews(turn: number, text: string, now: boolean): string {
  const l = useRef({ turn: -1, was: '', text: '' }).current; if (l.turn !== turn) { l.turn = turn; l.was = l.text; } if (now) l.text = text; return now && text === l.was ? '' : text;
}
