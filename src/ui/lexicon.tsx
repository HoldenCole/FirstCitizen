// In-place glossary: <Lexed> underlines the first use of each lexicon word in a text and gives it a `data-tip`
// (the TooltipLayer shows it on hover, focus or tap); <LexiconPanel> lists every entry valid in the current year.
// Words the player has read are remembered in localStorage and counted in the panel.
import type { ComponentChildren, VNode } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { LEX_CATS, lexiconFor, markTerms, searchLexicon } from '../data/lexicon';
import type { LexCat, LexSegment } from '../data/lexicon';
import { markup } from './marks';
import type { Piece } from './marks';
import { curl } from './quotes';

// ——— Words learned ———

export const LEARNED_KEY = 'first-citizen-lexicon-seen';
/** how long the pointer must rest on a word before it counts as read */
const LEARN_MS = 600;

let learned: Set<string> | null = null;
const listeners = new Set<() => void>();

function store(): Set<string> {
  if (learned) return learned;
  learned = new Set();
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(LEARNED_KEY);
    const arr: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(arr)) for (const k of arr) if (typeof k === 'string') learned.add(k);
  } catch {
    // a broken or blocked store just means nothing is remembered
  }
  return learned;
}

export function isLearned(key: string): boolean {
  return store().has(key);
}

export function markLearned(key: string): void {
  const s = store();
  if (s.has(key)) return;
  s.add(key);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(LEARNED_KEY, JSON.stringify([...s]));
  } catch {
    // private mode or a full store: keep it for this session only
  }
  for (const f of listeners) f();
}

/** The set of learned words; the component re-renders when a word is learned. */
export function useLearned(): Set<string> {
  const [, bump] = useState(0);
  useEffect(() => {
    const f = () => bump((n) => n + 1);
    listeners.add(f);
    return () => {
      listeners.delete(f);
    };
  }, []);
  return store();
}

let hoverTimer = 0;
const keyOf = (e: Event): string | null => (e.currentTarget as Element | null)?.getAttribute('data-lex') ?? null;
function enter(e: PointerEvent): void {
  if (e.pointerType === 'touch') return;
  const k = keyOf(e);
  window.clearTimeout(hoverTimer);
  if (k) hoverTimer = window.setTimeout(() => markLearned(k), LEARN_MS);
}
function leave(): void {
  window.clearTimeout(hoverTimer);
}
function learnNow(e: Event): void {
  const k = keyOf(e);
  if (k) markLearned(k);
}

// ——— Marked text ———

export interface LexOptions {
  /** keys already marked earlier on the same screen; newly marked keys are added */
  seen?: Set<string>;
  /** also colour signed numbers, as <Marked> does */
  marked?: boolean;
  /** whether a word has been read before (gets the class `seen`) */
  learned?: (key: string) => boolean;
}

function term(seg: Extract<LexSegment, { key: string }>, children: ComponentChildren, read: boolean, i: number): VNode {
  return (
    <span key={i} class={read ? 'lex seen' : 'lex'} data-tip={seg.tip} data-lex={seg.key} tabIndex={0} onPointerEnter={enter} onPointerLeave={leave} onFocus={learnNow} onClick={learnNow}>
      {children}
    </span>
  );
}

const colour = (p: Piece, i: number): ComponentChildren => (p.cls ? <b key={`m${i}`} class={`mk-${p.cls}`}>{p.t}</b> : p.t);

/** The nodes for `text` with its lexicon words wrapped (and, if `marked`, its numbers coloured). Pure: no hooks. */
export function lexNodes(text: string, year: number, opts: LexOptions = {}): ComponentChildren[] {
  // the printer's marks are set on the whole text, before the words cut it: "the Great Mother's priests" keeps its apostrophe
  const set = curl(text);
  let at = 0;
  const cut = (n: number) => set.slice(at, (at += n));
  const segs = markTerms(text, year, opts.seen).map((x) => ({ ...x, text: cut(x.text.length) }));
  at = 0;
  const read = opts.learned ?? (() => false);
  if (!opts.marked) return segs.map((s, i) => ('key' in s ? term(s, s.text, read(s.key), i) : s.text));
  // both partitions join into `text`: cut each lexicon segment along the coloured pieces
  const pieces = markup(text).map((x) => ({ ...x, t: cut(x.t.length) }));
  const out: ComponentChildren[] = [];
  let pi = 0;
  let pOff = 0; // characters of pieces[pi] already used
  let n = 0;
  segs.forEach((s, si) => {
    const kids: ComponentChildren[] = [];
    let need = s.text.length;
    while (need > 0 && pi < pieces.length) {
      const p = pieces[pi];
      const take = Math.min(need, p.t.length - pOff);
      kids.push(colour({ t: p.t.slice(pOff, pOff + take), cls: p.cls }, n++));
      need -= take;
      pOff += take;
      if (pOff >= p.t.length) {
        pi++;
        pOff = 0;
      }
    }
    if ('key' in s) out.push(term(s, kids, read(s.key), si));
    else out.push(...kids);
  });
  return out;
}

/**
 * Text with the first use of each lexicon word underlined; hovering, focusing or tapping it shows the definition.
 * Inline only (a fragment of strings and spans), so it drops into any element that already renders the text; line
 * breaks and paragraphs are kept because the text itself is unchanged. Pass one `seen` set to every <Lexed> on a
 * screen to mark each word once on that screen.
 */
export function Lexed({ text, year, seen, marked }: { text: string; year: number; seen?: Set<string>; marked?: boolean }) {
  const nodes = useMemo(() => lexNodes(text, year, { seen, marked, learned: isLearned }), [text, year, seen, marked]);
  return <>{nodes}</>;
}

// ——— The panel ———

const CATS = Object.keys(LEX_CATS) as LexCat[];

/** A searchable alphabetical list of every lexicon entry valid in `year`, with the player's learned words ticked. */
export function LexiconPanel({ year }: { year: number }) {
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => head.current?.focus({ preventScroll: true }), []); // like every other window, it takes the keys
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<LexCat | ''>('');
  const known = useLearned();
  const all = useMemo(() => lexiconFor(year), [year]);
  const shown = useMemo(() => searchLexicon(all, q, cat || undefined), [all, q, cat]);
  const count = all.reduce((n, it) => n + (known.has(it.key) ? 1 : 0), 0);
  return (
    <div class="lexicon">
      <div class="section-title">
        <h2 tabIndex={-1} ref={head} style={{ outline: 'none' }}>Lexicon</h2>
        <span class="latin small">verba</span>
        <span class="small lex-count" style={{ marginLeft: 'auto' }}>Terms learned {count}/{all.length}</span>
      </div>
      <p class="small muted">The Roman words of the chronicle, as they were meant in this year. A dotted word anywhere in the game opens its entry when you point at it.</p>
      <div class="lex-tools">
        <input type="search" value={q} placeholder="Search the lexicon…" aria-label="Search the lexicon" onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
        <select value={cat} aria-label="Subject" onChange={(e) => setCat((e.target as HTMLSelectElement).value as LexCat | '')}>
          <option value="">All subjects</option>
          {CATS.map((c) => (
            <option key={c} value={c}>{LEX_CATS[c]}</option>
          ))}
        </select>
      </div>
      {shown.length ? null : <p class="muted">No entry matches.</p>}
      <dl class="lex-list">
        {shown.map((it) => (
          <div key={it.key} id={`lex-${it.key}`} class={known.has(it.key) ? 'lex-entry learned' : 'lex-entry'}>
            <dt>
              {it.title}
              {known.has(it.key) ? <span class="lex-tick" title="Learned"> ✓</span> : null}
            </dt>
            <dd>
              <Lexed text={it.def} year={year} seen={new Set([it.key])} /> <cite>{it.source}</cite>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
