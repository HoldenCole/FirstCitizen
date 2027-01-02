// Tooltips and popovers positioned with Floating UI (@floating-ui/dom): they flip and shift to stay on screen.
import { giveBack, topWindow } from './keys';
import { arrow, autoUpdate, computePosition, flip, offset, shift, size, type Placement } from '@floating-ui/dom';
import { cardOf, type Card } from './cards';
import { store } from './store';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

/** Place `floating` next to `ref`, keep it there while either moves, and point the arrow at the reference. */
/** Room to leave at the screen's edges: on phones the navigation bar is fixed along the bottom. */
function edges(): { top: number; bottom: number; left: number; right: number } {
  const nav = document.querySelector('.nav');
  const r = nav?.getBoundingClientRect();
  const navAtBottom = !!r && r.top > innerHeight / 2 && r.top < innerHeight && r.width > innerWidth * 0.8;
  return { top: 8, left: 8, right: 8, bottom: navAtBottom ? innerHeight - r!.top + 8 : 8 };
}

function place(ref: Element, floating: HTMLElement, arrowEl: HTMLElement | null, placement: Placement): () => void {
  return autoUpdate(ref, floating, () => {
    const padding = edges();
    computePosition(ref, floating, {
      placement,
      strategy: 'fixed',
      middleware: [
        offset(8),
        flip({ padding }),
        shift({ padding }),
        size({ padding, apply: ({ availableHeight }) => { floating.style.maxHeight = `${Math.max(160, availableHeight)}px`; } }),
        ...(arrowEl ? [arrow({ element: arrowEl, padding: 6 })] : []),
      ],
    }).then(({ x, y, placement: final, middlewareData }) => {
      Object.assign(floating.style, { left: `${x}px`, top: `${y}px` });
      floating.dataset.side = final.split('-')[0];
      if (arrowEl && middlewareData.arrow) {
        const side = final.split('-')[0];
        const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[side]!;
        Object.assign(arrowEl.style, { left: middlewareData.arrow.x != null ? `${middlewareData.arrow.x}px` : '', top: middlewareData.arrow.y != null ? `${middlewareData.arrow.y}px` : '', right: '', bottom: '', [opposite]: '-5px' });
      }
    });
  });
}

/** how long the pointer rests before a card opens, and a finger is held on it */
const CARD_MS = 320, HOLD_MS = 420;
/**
 * One tooltip for the whole game: any element with a `data-tip` attribute shows it on hover or keyboard focus,
 * and on a tap on touch screens.
 */
export function TooltipLayer() {
  const tipRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLDivElement>(null);
  // the element as well as the text, so moving between two tips with the same text re-anchors it
  const [tip, setTip] = useState<{ text?: string; card?: Card; el: Element } | null>(null);
  const target = useRef<Element | null>(null);
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => {
    let soon = 0, hold = 0, held = false;
    const card = (el: Element): boolean => { const c = cardOf(store.game, el.getAttribute('data-card')!); if (c) setTip({ card: c, el }); return !!c; };
    const show = (el: Element) => {
      clearTimeout(soon);
      const t = el.getAttribute('data-tip');
      target.current = el;
      if (t) { setTip({ text: t, el }); return; }
      // a card is larger than a word of help: the pointer has to rest there first, or it would follow the hand down a list
      setTip(null); soon = window.setTimeout(() => { if (target.current === el && el.isConnected) card(el); }, CARD_MS);
    };
    const hide = () => { clearTimeout(soon); target.current = null; setTip(null); };
    // on a touch screen a finger held on it opens the card, and the press that follows is not a choice
    const press = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return; held = false; clearTimeout(hold);
      const el = (e.target as Element | null)?.closest?.('[data-tip], [data-card]');
      if (el?.hasAttribute('data-card')) hold = window.setTimeout(() => { if (el.isConnected && card(el)) { held = true; target.current = el; } }, HOLD_MS);
    };
    const letGo = () => clearTimeout(hold), slid = (e: PointerEvent) => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 6) letGo(); };
    const swallow = (e: Event) => { if (!held) return; if (e.type === 'click') held = false; e.preventDefault(); e.stopPropagation(); };
    const over = (e: Event) => {
      // on touch screens pointerover comes just before pointerdown: let the tap decide (see down)
      if ((e as PointerEvent).pointerType === 'touch') return;
      const el = (e.target as Element | null)?.closest?.('[data-tip], [data-card]');
      if (el && el !== target.current) show(el);
      else if (!el && target.current) hide();
    };
    const out = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const to = (e.relatedTarget as Element | null)?.closest?.('[data-tip], [data-card]');
      if (!to) hide();
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') { hide(); return; }
      const el = (e.target as Element | null)?.closest?.('[data-tip], [data-card]');
      if (el && el !== target.current && !el.hasAttribute('data-card')) show(el); else hide();
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') hide(); };
    document.addEventListener('pointerover', over);
    document.addEventListener('focusin', over);
    document.addEventListener('pointerout', out);
    document.addEventListener('focusout', hide);
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', press); document.addEventListener('pointermove', slid); document.addEventListener('pointerup', letGo); document.addEventListener('pointercancel', letGo);
    document.addEventListener('click', swallow, true); document.addEventListener('contextmenu', swallow, true);
    return () => {
      hide(); letGo();
      document.removeEventListener('pointerdown', press); document.removeEventListener('pointermove', slid); document.removeEventListener('pointerup', letGo); document.removeEventListener('pointercancel', letGo);
      document.removeEventListener('click', swallow, true); document.removeEventListener('contextmenu', swallow, true);
      document.removeEventListener('pointerover', over);
      document.removeEventListener('focusin', over);
      document.removeEventListener('pointerout', out);
      document.removeEventListener('focusout', hide);
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
    };
  }, []);

  useLayoutEffect(() => {
    stop.current?.();
    stop.current = null;
    if (tip && tip.el.isConnected && tipRef.current) {
      // what an answer brings stands under the answers, not over the one above it (R728)
      const all = tip.el.closest('.opts'), below = !!all && !(tip.card && innerWidth > 720) && all.getBoundingClientRect().bottom < innerHeight - 70;
      stop.current = place(below ? all! : tip.el, tipRef.current, arrowRef.current, below ? 'bottom' : tip.card && innerWidth > 720 ? (all ? 'left' : 'right') : 'top');
    }
    return () => { stop.current?.(); stop.current = null; };
  }, [tip]);

  if (!tip) return null;
  return (
    <div class={`ftip ${tip.card ? 'ftip-card' : ''}`} role="tooltip" ref={tipRef}>
      {tip.card ? <>{tip.card.head && <h5>{tip.card.head}</h5>}{tip.card.lines.map((l, i) => <p key={i} class={l.cls ? `ftip-${l.cls}` : undefined}>{l.k && <b>{l.k}{/%$/.test(l.k) ? ': ' : l.cls === 'dim' ? ': ' : '. '}</b>}{l.t}</p>)}</> : tip.text}
      <div class="ftip-arrow" ref={arrowRef} />
    </div>
  );
}

/** A popover anchored to an element, closed by a click outside or Escape. */
export function Popover({ anchor, onClose, children, label }: { anchor: HTMLElement; onClose: () => void; children: ComponentChildren; label?: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => (boxRef.current ? place(anchor, boxRef.current, arrowRef.current, 'bottom-start') : undefined), [anchor]);
  useEffect(() => {
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (boxRef.current?.contains(t) || anchor.contains(t) || (t as Element).closest?.('.modal, .overlay')) return;
      onClose();
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !topWindow()) onClose(); };
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    const el = boxRef.current;
    el?.focus();
    return () => { giveBack(anchor, el); document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key); };
  }, [anchor, onClose]);
  return (
    <div class="fpop" role="dialog" aria-label={label} tabIndex={-1} ref={boxRef}>
      <div class="fpop-arrow" ref={arrowRef} />
      {children}
    </div>
  );
}
