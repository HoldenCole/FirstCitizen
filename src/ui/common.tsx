import { coins } from './coins';
import type { ComponentChildren } from 'preact';
import type { RefObject } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { GameState, Person } from '../engine/types';
import { TRAITS, traitWord } from '../data/traits';
import { age, fullName } from '../engine/util';
import type { ActionArgSpec } from '../engine/actions';
import { eraFactionWords } from '../engine/factionNames';
import { firstChoice, giveBack, lastBy, placeNow } from './keys';
import { store } from './store';
import { dated } from '../data/datedThings';
import { shownYear } from './datedWords';
import { markup } from './marks';
import { coinSpec, coinSvg } from './coinSvg';
import { castReady, compose, H, W } from './castArt';
import { portray } from './looks';
import { Sign } from './signs';
import { Lexed } from './lexicon';

export function Bar({ value, max = 100, color = 'var(--gold)' }: { value: number; max?: number; color?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div class="bar">
      <span style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function Meter({ label, value, max = 100, color, tip, invert, shown }: { label: string; value: number; max?: number; color?: string; tip?: string; invert?: boolean; shown?: string }) {
  const v = Math.round(value);
  const c = color ?? (invert ? (v > 66 ? 'var(--red-2)' : v > 40 ? 'var(--gold)' : 'var(--green)') : v > 60 ? 'var(--green)' : v > 33 ? 'var(--gold)' : 'var(--red-2)');
  return (
    <div class="meter" data-tip={tip}>
      <span>{label}</span>
      <Bar value={value} max={max} color={c} />
      <b>{shown ?? v}</b>
    </div>
  );
}

/** A person's face, mixed from the rendered layers (ui/looks.ts, ui/castArt.ts). Small ones are cut closer to the face. */
export function Face({ p, s, w, close, bare, style }: { p: Person; s: GameState; w: number; close?: boolean; /** without the wall behind him */ bare?: boolean; style?: 'cast' | 'paint' | 'coin' }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const spec = portray(s, p), engraved = (style ?? store.prefs.portraits) !== 'paint', key = JSON.stringify(spec);
  useEffect(() => {
    let on = true;
    void compose(spec, engraved, bare).then((img) => {
      const c = ref.current;
      if (!on || !c) return;
      const k = Math.min(3, Math.max(1.5, window.devicePixelRatio || 1)), h = w * 1.2;
      c.width = Math.round(w * k); c.height = Math.round(h * k);
      const x = c.getContext('2d')!;
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      if (close) x.drawImage(img, 45, 12, 215, 258, 0, 0, c.width, c.height); else x.drawImage(img, 0, 0, W - 3, H, 0, 0, c.width, c.height);
    });
    return () => { on = false; };
  }, [key, w, close, bare, engraved]);
  return <canvas ref={ref} style={{ width: `${w}px`, height: `${Math.round(w * 1.2)}px` }} aria-hidden="true" />;
}

/** A person's portrait in the style chosen in Settings: the living face, or struck as a Roman coin (ui/coinSvg.ts). Either
 *  way it ages with them, and its frame or its metal turns silver and gold as they rise. */
/** Whether people are shown as painted faces now, or as coins. */
export const facesShown = (): boolean => castReady && store.prefs.portraits !== 'coin';

export function Portrait({ p, s, big, tiny, wide, style }: { p: Person; s: GameState; big?: boolean; tiny?: boolean; /** a large one's width, where it is to be larger still */ wide?: number; style?: 'cast' | 'paint' | 'coin' }) {
  const size = `${big ? 'big' : tiny ? 'tiny' : ''} ${p.gender === 'f' ? 'f' : ''} ${p.alive ? '' : 'dead'}`;
  const open = { title: `${fullName(p)}, ${age(s, p)}: click for details`, onClick: (e: Event) => { e.stopPropagation(); store.showPerson(p.id); },
    // the large one stands alone, with no name beside it that opens the same page
    ...(big ? { role: 'button' as const, tabIndex: 0, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); store.showPerson(p.id); } } } : {}) };
  const sp = coinSpec(s, p);
  if (!castReady || (style ?? store.prefs.portraits) === 'coin') return <div class={`portrait coin clickable ${size}`} {...open} dangerouslySetInnerHTML={{ __html: coinSvg(sp, big ? 132 : 56) }} />;
  return <div class={`portrait face ${sp.metal} clickable ${size}`} {...open}><Face p={p} s={s} w={big ? wide ?? 150 : tiny ? 44 : 76} close={!big} style={style} /></div>;
}

export function Traits({ p }: { p: Person }) {
  if (store.game && age(store.game, p) < 4) return null; // nobody can say yet of a child in the cradle that it is a coward
  return (
    <div class="traits">
      {p.traits.map((t) => (
        <span class={`tag ${TRAITS[t]?.acquired ? 'gold' : ''}`} data-tip={TRAITS[t]?.desc} key={t}>
          {traitWord(t, store.game?.year)}
        </span>
      ))}
    </div>
  );
}

export function Modal({ children, onClose, wide, size }: { children: ComponentChildren; onClose?: () => void; wide?: boolean; size?: 'map' | 'stage' | 'event' | 'picker' | 'who' }) {
  const box = useRef<HTMLDivElement>(null);
  // a long window says that it goes on, and lets go of its choices when they would fill it (styles.css .opts)
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const look = (e?: unknown) => {
      el.style.setProperty('--box', `${el.clientHeight}px`); // how tall the picture at the side of an event stands
      const opts = el.querySelector<HTMLElement>(':scope > .opts');
      // the note on the source stands under the answers: it is no reason to move them, and may lie below the fold
      const source = opts && el.querySelector<HTMLElement>(':scope > .ev-source'), under = source ? source.offsetHeight + 16 : 0;
      // measured with the choices let go: pinned they take less room, and the window would shake between the two
      if (opts && !(e instanceof Event)) {
        const at = el.scrollTop;
        opts.classList.remove('pinned');
        // a picture gives up some of its height before the text loses a line, where that is enough
        const band = el.querySelector<HTMLElement>('.ev-band'), tall = !band && el.querySelector<HTMLElement>(':scope > .ev-side');
        if (band || tall) {
          el.style.removeProperty('--band');
          el.classList.remove('tight', 'broad');
          if (source) source.style.display = 'none';
          const least = el.querySelector('.ev-busts') ? 126 : el.querySelector('.ev-cast') ? 84 : 60; const spare = () => (band ? band.offsetHeight - least : 0); let room = spare(); let over = el.scrollHeight - el.clientHeight;
          if (over > room && over <= room + 34) { el.classList.add('tight'); over = el.scrollHeight - el.clientHeight; if (over > room) el.classList.remove('tight'); }
          // still too long, on a wide screen: the answers stand beside the telling
          if (over > room && innerWidth >= 1100) { el.classList.add('broad'); room = spare(); over = el.scrollHeight - el.clientHeight; if (over > room + 60) el.classList.remove('broad'); }
          if (source) { const bare = over; source.style.display = ''; over = el.scrollHeight - el.clientHeight; if (over > room) over = bare; }
          // on a phone, where the telling must run on under the answers whatever is done, the picture still gives it two lines and more
          if (band && over > room && innerWidth <= 720) el.style.setProperty('--band', `${Math.max(least + 14, 148)}px`);
          if (band && over > 0 && over <= room) el.style.setProperty('--band', `${band.offsetHeight - Math.ceil(over) - 1}px`);
        }
        const pin = opts.offsetHeight < innerHeight * 0.42 && el.scrollHeight - under > el.clientHeight + 4
          // and only where enough of the telling is left to read above them, under the picture of the place
          && el.clientHeight - opts.offsetHeight - (el.querySelector<HTMLElement>('.ev-head')?.offsetHeight ?? 0) > (tall ? 90 : 150);
        opts.classList.toggle('pinned', pin);
        if (el.scrollTop !== at) el.scrollTop = at;
      }
      const left = el.scrollHeight - el.clientHeight - el.scrollTop - under;
      const pinned = !!opts?.classList.contains('pinned');
      opts?.classList.toggle('cut', pinned && left > 8); // the text runs on under the choices: they say so
      setMore(!pinned && left > 40);
    };
    look();
    el.addEventListener('scroll', look, { passive: true });
    const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => look());
    ro?.observe(el);
    for (const c of el.children) ro?.observe(c);
    return () => { el.removeEventListener('scroll', look); ro?.disconnect(); };
  }, [children]);
  useLayoutEffect(() => {
    if (!onClose) return;
    // Escape shuts the window on top, not the ones under it
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && [...document.querySelectorAll('.modal')].pop() === box.current) onClose(); };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [onClose]);
  // a window takes the keyboard when it opens, keeps Tab inside, and gives the focus back when it closes
  const opened = useRef(Date.now());
  useEffect(() => {
    const from = placeNow(), el = box.current;
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
    return () => giveBack(from, el);
  }, []);
  const tab = (e: KeyboardEvent) => {
    if (e.key !== 'Tab' || !box.current) return;
    const all = [...box.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select, textarea, summary, [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent);
    if (!all.length) { e.preventDefault(); return; }
    const at = document.activeElement, first = all[0], last = all[all.length - 1];
    // the first Tab goes to the answers, past the glossed words of the text (Shift+Tab goes back to them)
    const answer = firstChoice(box.current);
    if (!e.shiftKey && at === box.current && answer) { e.preventDefault(); answer.focus(); e.stopPropagation(); return; }
    if (e.shiftKey && (at === first || at === box.current)) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    e.stopPropagation();
  };
  return (
    <div class="overlay" onClick={(e) => e.target === e.currentTarget && Date.now() - opened.current > 400 && onClose?.()} /* the second half of a double click never closes it */>
      <div ref={box} class={`modal${size ? ` modal-${size}` : ''}`} style={wide ? { maxWidth: '51.25rem' } : undefined} role="dialog" aria-modal="true" tabIndex={-1} onKeyDown={tab}>
        {onClose && (
          <div class="modal-shut"><button class="modal-close" onClick={onClose} aria-label="Close" title="Close (Esc)"><Sign name="cross" size={18} /></button></div>
        )}
        {children}
        {more && <div class="modal-more" aria-hidden="true"><span>more below</span></div>}
      </div>
    </div>
  );
}

/** Tells the stylesheet how tall something in a corner is, so that nothing else is laid over it. */
export function useHeightVar(ref: RefObject<HTMLElement | null>, name: string, on: unknown = true) {
  useEffect(() => {
    const el = ref.current, root = document.documentElement.style;
    if (!el || typeof ResizeObserver === 'undefined') { root.removeProperty(name); return; }
    const ro = new ResizeObserver(() => root.setProperty(name, `${Math.ceil(el.offsetHeight)}px`));
    ro.observe(el);
    return () => { ro.disconnect(); root.removeProperty(name); };
  }, [on]);
}

/** The last choice made in each picker this session, offered first next time. */
const lastPick = new Map<string, string>();

type Opt = ReturnType<ActionArgSpec['options']>[number];
/** The figures a line of detail gives ("Relation 12 · chance 40%"), each by its name in lower case. */
export function figuresOf(detail: string | undefined): Map<string, number> {
  const out = new Map<string, number>();
  for (const part of (detail ?? '').split(' · ')) {
    const m = part.trim().match(/^([A-Za-z][A-Za-z ]{1,24}?) ([+−-]?)(\d[\d,]*)%?$/);
    if (m) out.set(m[1].toLowerCase(), Number(m[3].replace(/,/g, '')) * (m[2] === '−' || m[2] === '-' ? -1 : 1));
  }
  return out;
}
/** What a list may be put in order of: every figure all but a few of its lines state. */
export function sortKeys(opts: Opt[]): string[] {
  const n = new Map<string, number>();
  for (const o of opts) for (const k of figuresOf(o.detail).keys()) n.set(k, (n.get(k) ?? 0) + 1);
  return [...n].filter(([, c]) => c >= opts.length * 0.8 && c > 1).map(([k]) => k);
}
/** The list in the order asked for: as the game lists it, by name, or by a figure, the highest first. Closed lines come last. */
export function sortOptions(opts: Opt[], by: string): Opt[] {
  const shut = (o: Opt) => Number(!!o.disabled);
  if (by === 'given') return [...opts].sort((a, b) => shut(a) - shut(b));
  if (by === 'name') return [...opts].sort((a, b) => shut(a) - shut(b) || a.label.localeCompare(b.label));
  const at = (o: Opt) => parts(o).find((x) => x.key === by)?.n ?? -Infinity;
  return [...opts].sort((a, b) => shut(a) - shut(b) || at(b) - at(a) || 0);
}

/** What the lines of a list have in common, as columns: a figure ("opinion −8"), or a chance with the same words after it on
 *  every line ("75% a month to learn oratory from him", whose words are then said once, over the list). The rest of each line
 *  stays with its name. Undefined where the lines are sentences, or the list is short. */
export interface PickColumns { cols: { key: string; pct: boolean; note?: string }[]; cell: (o: Opt, key: string) => number | undefined; rest: (o: Opt) => string }
const PART = [/^([A-Za-z][A-Za-z ]{1,24}?) ([+−-]?)(\d[\d,]*)(%?)$/, /^([A-Za-z]{3,12}) ()(\d+)(%) ([a-z]+)$/, /^()()(\d+)(%) (.{3,60})$/] as const;
function parts(o: Opt): { key: string; n: number; pct: boolean; note?: string; raw: string }[] {
  return (o.detail ?? '').split(' · ').map((x) => x.trim()).filter(Boolean).map((raw) => {
    for (const re of PART) {
      const m = raw.match(re);
      if (m) return { key: m[1].toLowerCase() || 'chance', n: Number(m[3].replace(/,/g, '')) * (m[2] === '−' || m[2] === '-' ? -1 : 1), pct: !!m[4], note: m[5], raw };
    }
    return { key: '', n: 0, pct: false, raw };
  });
}
/** A column of money, told in the coin of the year (ui/coins.ts). */
const MONEYED = /^(?:wealth|dowry|cost|costs|price|fee|income|upkeep|debt|owes|worth|salary|stake|money)\b/;
export function columnsOf(opts: Opt[]): PickColumns | undefined {
  if (opts.length < 4) return undefined;
  const read = new Map(opts.map((o) => [o, parts(o)] as const));
  const cols: PickColumns['cols'] = [];
  for (const key of new Set([...read.values()].flat().map((x) => x.key).filter(Boolean))) {
    const xs = [...read.values()].map((p) => p.find((x) => x.key === key)).filter((x) => !!x);
    if (xs.length < opts.length * 0.8 || new Set(xs.map((x) => `${x.pct}${x.note ?? ''}`)).size > 1) continue;
    cols.push({ key, pct: xs[0].pct, note: xs[0].note });
  }
  if (!cols.length || cols.length > 4) return undefined;
  const has = new Set(cols.map((c) => c.key));
  return { cols, cell: (o, key) => read.get(o)?.find((x) => x.key === key)?.n, rest: (o) => (read.get(o) ?? []).filter((x) => !has.has(x.key)).map((x) => x.raw).join(' · ') };
}

/** The order a list opens in, so its heading can always say it: the figure it already runs down by, else by name when it is
 *  too long to take in at a look, else as the game gives it. */
export function firstOrder(opts: Opt[]): string {
  const run = sortKeys(opts).find((k) => {
    const v = opts.filter((o) => !o.disabled).map((o) => figuresOf(o.detail).get(k) ?? -Infinity);
    return new Set(v).size > 2 && v.every((x, i) => !i || x <= v[i - 1]);
  });
  return run ?? (opts.length > 8 ? 'name' : 'given');
}

/** Option picker for actions that need a target: names in one column, what is known of them in the other. */
/** The person an option stands for: himself, or the head of the house named. */
const whoIs = (s: GameState, v: string): Person | undefined => { const p = s.people[v] ?? s.people[s.families[v]?.headId ?? '']; return p?.alive ? p : undefined; };

export function Picker({ spec, s, onPick, onClose }: { spec: ActionArgSpec; s: GameState; onPick: (v: string) => void; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [chosen, setBy] = useState<string>();
  const last = lastPick.get(spec.label);
  const whole = spec.options(s), [open, setOpen] = useState(false);
  const all = spec.lead && !open && whole.length > spec.lead + 1 ? whole.slice(0, spec.lead) : whole;
  const keys = sortKeys(all);
  const by = chosen ?? firstOrder(all);
  const table = columnsOf(all);
  const words = (x: string) => eraFactionWords(s, x).replace(/(^|\s)-(?=\d)/g, '$1−');
  const said = table?.cols.filter((c) => c.note).map((c) => (c.key === 'chance' ? `The chance is ${c.note}.` : `${c.key[0].toUpperCase()}${c.key.slice(1)} is the chance as things stand, ${c.note}.`)).join(' ');
  const opts = sortOptions(all.filter((o) => !q || o.label.toLowerCase().includes(q.toLowerCase())), by);
  const li = opts.findIndex((o) => o.value === last && !o.disabled);
  if (li > 0 && !chosen) opts.unshift(...opts.splice(li, 1));
  // where the choice is of people, or of houses, you see whom you choose
  const faces = all.length <= 60 && all.some((o) => whoIs(s, o.value));
  // by key or pad, the first name in the list is where the choice begins; a letter typed goes to the search
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { if (lastBy() !== 'pointer') requestAnimationFrame(() => list.current?.querySelector<HTMLElement>('button:not([disabled])')?.focus({ preventScroll: true })); }, []);
  const seek = (e: KeyboardEvent) => {
    const el = list.current?.closest('.modal')?.querySelector<HTMLInputElement>('.picker-tools input');
    if (el && e.target !== el && /^[a-z]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.stopPropagation(); el.focus(); }
    if (el && e.target === el && e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); list.current?.querySelector<HTMLElement>('button:not([disabled])')?.focus(); }
  };
  const pickIt = (v: string) => { lastPick.set(spec.label, v); onPick(v); };
  return (
    <Modal onClose={onClose} size="picker">
      <div class="picker-top" onKeyDown={seek}>
      <h2>{spec.label}</h2>
      {all.length > 5 && (
        <div class="picker-tools">
          {all.length > 8 && <input placeholder="Search…" aria-label="Search the list" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />}
          {!table && <label class="small">In order of <select value={by} onChange={(e) => setBy((e.target as HTMLSelectElement).value)}>
            <option value="given">the game's own list</option>
            <option value="name">name</option>
            {keys.map((k) => <option key={k} value={k}>{k}, highest first</option>)}
          </select></label>}
        </div>
      )}
      {said && <p class="small muted picker-said">{said}</p>}
      {table && opts.length > 0 && (
        <div class={`picker-head ${faces ? 'faces' : ''} ${table.cols.length > 2 ? 'many' : ''}`} style={{ '--cols': table.cols.length }}>
          <button aria-pressed={by === 'name'} onClick={() => setBy('name')}>Name</button>
          {table.cols.map((c) => <button key={c.key} aria-pressed={by === c.key} onClick={() => setBy(c.key)}>{c.key[0].toUpperCase() + c.key.slice(1)}</button>)}
        </div>
      )}
      </div>
      <div ref={list} onKeyDown={seek} class={`picker-list ${faces ? 'faces' : ''} ${table ? 'cols' : ''} ${table && table.cols.length > 2 ? 'many' : ''}`} style={table && { '--cols': table.cols.length }}>
        {opts.length === 0 && <p class="muted">No options available.</p>}
        {opts.map((o) => (
          <button class="btn" data-first disabled={!!o.disabled} onClick={() => pickIt(o.value)} key={o.value} title={o.disabled}>
            {faces && <span class="picker-face">{whoIs(s, o.value) ? <Portrait p={whoIs(s, o.value)!} s={s} tiny /> : null}</span>}
            <span class="picker-name">{o.label}{o.value === last && !o.disabled && <span class="tag gold">last time</span>}{table && (o.disabled ?? table.rest(o)) ? <span class="picker-rest">{o.disabled ?? words(table.rest(o))}</span> : null}</span>
            {table ? table.cols.map((c) => { const v = table.cell(o, c.key); return <span class="picker-n" key={c.key}><span class="sr-only">{c.key} </span>{v === undefined ? '' : MONEYED.test(c.key) ? coins(v) : `${v < 0 ? '−' : ''}${Math.abs(v).toLocaleString()}${c.pct ? '%' : ''}`}</span>; })
              : <span class="picker-what">{o.disabled ?? words(o.detail ?? '')}</span>}
          </button>
        ))}
        {all.length < whole.length && <button class="btn picker-rest-of" onClick={() => setOpen(true)}>The other {whole.length - all.length}</button>}
      </div>
    </Modal>
  );
}

export function Section({ title, latin, children, right }: { title: string; latin?: string; children?: ComponentChildren; right?: ComponentChildren }) {
  return (
    <>
      <div class="section-title">
        <h2>{title}</h2>
        {latin && <span class="latin small">{latin}</span>}
        <span style={{ marginLeft: 'auto' }}>{right}</span>
      </div>
      {children}
    </>
  );
}

export function pct(p: number): string {
  return `${Math.round(p * 100)}%`;
}

export function oddsClass(p: number): string {
  return p >= 0.66 ? 'green' : p >= 0.4 ? 'gold' : 'red';
}

/** Result text with its gains in green and its losses in red. */
export function Marked({ text }: { text: string }) {
  const y = shownYear(); // a fragment's strings are no element's: they are turned to the year here (R835)
  return <>{markup(y === undefined ? text : dated(text, y)).map((p, i) => (p.cls ? <b key={i} class={`mk-${p.cls}`}>{p.t}</b> : p.t))}</>;
}

/** Is the paragraph speech from end to end? One that opens and closes with it, and tells a story in between, is not. */
export const allSpeech = (p: string): boolean => /^["“]/.test(p) && /["”]$/.test(p) && p.replace(/["“][^"”]*["”]/g, '').trim().length < p.length / 5;
/** An event's text as paragraphs: the first opens with a drop capital; a paragraph that is all speech is set apart. */
/** a date at the head of a scene ("63 BC. You are sixteen…"): set above the text, so the drop capital falls on a word */
const DATELINE = /^(\d+ BC|AD \d+)\.\s+/;
/** Every scene with lines enough to stand beside it opens with a large capital, whatever its first word is ("A",
 *  a quotation, a number) but a first name cut short: it stands two lines high, so a text of a line or two has none. */
export const opensLarge = (p: string): boolean => p.length >= 110 && !CUT_SHORT.test(p);
const FIRST_NUMBER = /^\d[\d,]*/; // "313"
const CUT_SHORT = /^[A-Z][a-z]{0,2}['’]?\. ?[A-Z]/; // a first name cut short, "M. Porcius", "M'. Aquillius": no capital can stand over it

/** An event's text in paragraphs; with the year, its Roman words are glossed (ui/lexicon.tsx), each once per scene. */
/** `dated`: the date already stands over the text, so the text need not open with it. */
export function EventText({ text, year, dated }: { text: string; year?: number; dated?: string }) {
  const paras = text.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
  const seen = new Set<string>();
  const date = paras[0]?.match(DATELINE);
  if (date) paras[0] = paras[0].slice(date[0].length);
  return (
    <div class="text ev-text">
      {date && date[1] !== dated ? <div class="ev-dateline">{date[1]}</div> : null}
      {paras.map((p, i) => p.startsWith('What passes to you: ') ? <Fold key={i} id="succ-figures" name="What passes to you" note="the money, the clients, the good name"><p>{p.slice(20)}</p></Fold> : <p key={i} class={`${i === 0 && opensLarge(p) ? (FIRST_NUMBER.test(p) ? 'lede lede-n' : /^\S\s/.test(p) ? 'lede lede-1' : 'lede') : ''} ${allSpeech(p) ? 'speech' : ''}`}>{(() => {
        const num = i === 0 && opensLarge(p) ? FIRST_NUMBER.exec(p)?.[0] : undefined, rest = num ? p.slice(num.length) : p; // a figure is one large sign, not its first character
        return <>{num && <span class="lede-num">{num}</span>}{year === undefined ? rest : <Lexed text={rest} year={year} seen={seen} />}</>;
      })()}</p>)}
    </div>
  );
}

/** A part of a page kept shut until it is wanted: its name, and in a few words what is in it. It stays as it was left. */
const unfolded = new Set<string>();
export function Fold({ id, name, note, children }: { id: string; name: string; note: ComponentChildren; children: ComponentChildren }) {
  return (
    <details class="ov-fold" open={unfolded.has(id)} onToggle={(e) => { if ((e.currentTarget as HTMLDetailsElement).open) unfolded.add(id); else unfolded.delete(id); }}>
      <summary><span class="ov-fold-name">{name}</span><span class="ov-fold-note">{note}</span></summary>
      {children}
    </details>
  );
}

/** What a page explains once and for all: folded away, for it is read once and seen every month. */
export const About = ({ children }: { children: ComponentChildren }) => <details class="about small muted"><summary>About this</summary><p>{children}</p></details>;
