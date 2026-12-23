// The painted tree of the house: every face of it, living and dead, joined by lines of marriage and descent.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { GameState, Person } from '../engine/types';
import { age, fullName, shortName, yearLabel, yearsBetween } from '../engine/util';
import { currentHeir } from '../engine/family';
import { OFFICES } from '../data/offices';
import { Portrait, facesShown } from './common';
import { store } from './store';
import { GHOST, treeRole, withForefathers } from './treeWords';
import { stemma, TREE_SIZE, type TreeNode } from './stemma';

/** "147–98 BC", "12 BC – AD 40", "AD 3–40"; a man whose death year was not written down has only his birth. */
export function lifeYears(p: Pick<Person, 'birthYear' | 'deathYear'>): string {
  const b = p.birthYear, d = p.deathYear;
  if (d === undefined) return `born ${yearLabel(b)}`;
  if (b < 0 && d < 0) return `${-b}–${-d} BC`;
  if (b > 0 && d > 0) return `AD ${b}–${d}`;
  return `${yearLabel(b)} – ${yearLabel(d)}`;
}
const TOP = ['princeps', 'dictator', 'censor', 'consul', 'praetor', 'aedile', 'tribune_plebs', 'quaestor'];
const bestOffice = (p: Person): string | undefined => { const o = TOP.find((x) => p.offices.some((y) => y.office === x)); return o ? OFFICES[o]?.name.toLowerCase() : undefined; };
/** The name under a face: the house's own men are told apart by what comes before and after the name they share. */
function treeName(s: GameState, p: Person, wed: boolean): string {
  if (p.gender === 'f' || wed) return shortName(p);
  const own = p.nomen === s.families[s.playerFamilyId].nomen;
  return own ? [p.praenomen, p.cognomen].filter(Boolean).join(' ') : shortName(p);
}

const ZOOMS = [0.55, 0.75, 1, 1.25];

export function FamilyTree({ s, onMatch }: { s: GameState; onMatch: (p: Person) => (() => void) | undefined }) {
  const [near, setNear] = useState<boolean | undefined>(undefined);
  const [zoom, setZoom] = useState(typeof innerWidth === 'number' && innerWidth < 721 ? 1 : 2);
  const box = useRef<HTMLDivElement>(null);
  const big = Math.max(1, store.prefs.textSize / 100); // the words under a face grow with the player's text
  const size = useMemo(() => ({ ...TREE_SIZE, w: Math.round(TREE_SIZE.w * big), text: Math.round(TREE_SIZE.text * big), face: facesShown() ? 96 : 62 }), [facesShown(), big]);
  const full = withForefathers(s); // his father and grandfather too, whom nobody in the game has met
  const whole = stemma(full, false, size);
  const close = stemma(full, true, size);
  // a house of many generations opens at his own line; the rest is one press away
  const canFold = close.nodes.length < whole.nodes.length;
  const folded = canFold && (near ?? whole.nodes.length > 36);
  const t = folded ? close : whole;
  const z = ZOOMS[zoom];
  const pad = 14;
  const heir = currentHeir(s);
  const you = t.nodes.find((n) => n.p.id === s.playerId && !n.wed);
  const centre = () => {
    const el = box.current;
    if (!el || !you) return;
    el.scrollLeft = (you.x + size.w / 2 + pad) * z - el.clientWidth / 2;
    el.scrollTop = (you.y + (size.face + size.text) / 2 + pad) * z - el.clientHeight / 2;
  };
  // a small house opens whole, drawn a little smaller if that is what it takes
  useLayoutEffect(() => {
    const el = box.current; if (!el || zoom < 2) return;
    const tall = Math.max(420, innerHeight - 236), fits = (k: number) => (t.h + pad * 2) * ZOOMS[k] <= tall && (t.w + pad * 2) * ZOOMS[k] <= el.clientWidth;
    if (!fits(zoom) && fits(1)) setZoom(1);
    else if (innerWidth >= 1900 && (t.h + pad * 2) * ZOOMS[3] <= tall) setZoom(3); // a wide window has room for larger faces and words; a broad house is drawn along
  }, []);
  useLayoutEffect(centre, [s.playerId, folded, zoom, size]);
  // a mouse drags the page about; a finger scrolls it by itself
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let from: { x: number; y: number; l: number; t: number } | undefined, moved = false;
    const down = (e: PointerEvent) => { if (e.pointerType === 'mouse' && e.button === 0) { from = { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop }; moved = false; } };
    const move = (e: PointerEvent) => {
      if (!from) return;
      if (Math.abs(e.clientX - from.x) + Math.abs(e.clientY - from.y) > 5) moved = true;
      if (moved) { el.scrollLeft = from.l - (e.clientX - from.x); el.scrollTop = from.t - (e.clientY - from.y); }
    };
    const up = () => { from = undefined; };
    const click = (e: MouseEvent) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }; // a drag that ends on a face does not open it
    el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); el.addEventListener('click', click, true);
    return () => { el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); el.removeEventListener('click', click, true); };
  }, []);
  const dead = whole.nodes.filter((n) => !n.p.alive).length;
  return (
    <div class="stemma">
      <div class="stemma-tools small">
        <span class="muted">{whole.nodes.length} in the tree, {dead ? `${dead} of them dead. ` : 'all living. '}Press a face to read about him or her.</span>
        <span class="stemma-do">
          {canFold && <button class="btn small" onClick={() => setNear(!folded)}>{folded ? 'The whole house' : 'Your own line'}</button>}
          <button class="btn small" onClick={centre}>Find me</button>
          <button class="btn small" aria-label="Smaller" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}>−</button>
          <button class="btn small" aria-label="Larger" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)}>+</button>
        </span>
      </div>
      <div class="stemma-box" ref={box} tabIndex={0} role="group" aria-label={`The family tree: ${t.nodes.length} people in ${t.rows} generations`}>
        <div class="stemma-room" style={{ width: `${(t.w + pad * 2) * z}px`, height: `${(t.h + pad * 2) * z}px` }}>
          <div class="stemma-page" style={{ width: `${t.w}px`, height: `${t.h}px`, transform: `scale(${z}) translate(${pad}px, ${pad}px)` }}>
            <svg width={t.w} height={t.h} aria-hidden="true">{t.lines.map((l, i) => <path key={i} d={l.d} class={l.kind === 'wed' ? 'stemma-wed' : 'stemma-line'} />)}</svg>
            {t.nodes.map((n) => <Node key={n.key} s={full} n={n} w={size.w} face={size.face} heir={heir?.id === n.p.id && !n.wed} onMatch={n.wed ? undefined : onMatch(n.p)} />)}
          </div>
        </div>
      </div>
    </div>
  );
}

function Node({ s, n, w, face, heir, onMatch }: { s: GameState; n: TreeNode; w: number; face: number; heir: boolean; onMatch?: () => void }) {
  const { p } = n;
  const you = p.id === s.playerId;
  const role = treeRole(s, p, n.mate);
  const office = n.wed ? undefined : bestOffice(p);
  const ghost = p.id.startsWith(GHOST), when = ghost ? 'dead before this book begins' : p.alive ? `aged ${age(s, p)}` : lifeYears(p);
  if (ghost) return (
    <div class="stemma-node gone" style={{ left: `${n.x}px`, top: `${n.y}px`, width: `${w}px` }} role="img" aria-label={`${fullName(p)}, ${role}, ${when}`}>
      <span class="stemma-face" style={{ height: `${face}px` }} aria-hidden="true"><span class="portrait coin dead stemma-ghost">{p.praenomen.charAt(0)}</span></span>
      <span class="stemma-name">{treeName(s, p, false)}</span>
      <span class="stemma-role">{role}</span>
      <span class="stemma-when">{when}</span>
    </div>
  );
  return (
    <div class={`stemma-node${you ? ' you' : ''}${p.alive ? '' : ' gone'}`} style={{ left: `${n.x}px`, top: `${n.y}px`, width: `${w}px` }}>
      <button class="stemma-who" onClick={() => store.showPerson(p.id)} aria-label={`${fullName(p)}, ${role}, ${p.alive ? when : `died aged ${p.deathYear === undefined ? 'unknown' : yearsBetween(p.birthYear, p.deathYear)}, ${when}`}`}>
        <span class="stemma-face" style={{ height: `${face}px` }}><Portrait p={p} s={s} /></span>
        <span class="stemma-name">{treeName(s, p, n.wed)}</span>
        <span class="stemma-role">{heir ? `${role}, your heir` : role}{office && !you ? `, ${office}` : ''}</span>
        <span class="stemma-when">{when}{n.out ? `, ${n.out} ${n.out === 1 ? 'child' : 'children'}` : ''}</span>
      </button>
      {onMatch && <button class="linkish stemma-match" onClick={onMatch}>find a match</button>}
    </div>
  );
}
