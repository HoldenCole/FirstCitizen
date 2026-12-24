// The eve of a battle and what is left after it (R737): two armies on the sheet of the stage's own plates (ui/stageKit.ts), a
// company of men with its own sign for every band, so that eight bands look like eight; the leaders on horseback before
// them, and their faces beneath. Everything that stands in it is drawn elsewhere (ui/stageFigures.ts, ui/warWalls.ts,
// ui/castArt.ts); here it is only put in its place.
import { useEffect, useMemo, useRef } from 'preact/hooks';
import type { FoeLook, StageView } from '../engine/stage';
import type { Folk } from '../engine/stageField';
import type { Kind } from '../data/conquest';
import { castReady, compose, H as FH, W as FW } from './castArt';
import type { Portrayed } from './looks';
import { blaze, camp, country, sign, type LookOf } from './stageBattle';
import * as F from './stageFigures';
import { Cast, falling, H, W } from './stageKit';
import { store } from './store';
import { DEFS, line, n, series } from './titleScene';
import { fallen, type Kit } from './warMen';
import { burning, farTown, gate, stretch, tower, town, wallKind, type WallKind } from './warWalls';

export interface Band { k: Kind; name?: string; vet?: number; men: number }
/** One side of the picture. `man` and `chief` draw a figure of it a hundred units tall, his feet on 0,0, facing right. */
export interface Host { look: FoeLook; folk?: Folk; bands: Band[]; /** the men that are left to it, 0 to 1 */ left?: number; man: (k: Kind, name?: string) => string; chief?: () => string }
export interface MusterView { look: Pick<LookOf, 'ground' | 'foe' | 'age' | 'year' | 'winter'> & { dry?: boolean; folk?: Folk }; us: Host; them: Host; /** whose the wall is, and what it is called */ wall?: 'us' | 'them'; town?: string; end?: 'won' | 'lost'; key?: string }

/** where companies stand, from the middle of the picture outwards: row, and how far back */
const SLOTS: [number, number][] = [[1, 0], [2, 0], [0, 0], [1, 1], [0, 1], [2, 1], [1, 2], [0, 2], [2, 2], [0, 3]];
const ROW = [{ y: 372, k: 0.64, step: 104, off: 40 }, { y: 442, k: 0.92, step: 150, off: 26 }, { y: 534, k: 1.3, step: 206, off: 116 }] as const;
/** One company: two ranks of foot, a troop of horse, a handful of men who shoot, or an elephant with its escort. */
function company(c: Cast, h: Host, b: Band, i: number, side: string, x: number, y: number, k: number, face: 1 | -1, run: boolean, shown: string): string {
  const r = series(i * 7 + side.length * 3), id = `${side}${b.k}${(b.name ?? '').length}${run ? 'r' : ''}`, fig = () => (run ? F.g(h.man(b.k, b.name), 'rotate(8)') : h.man(b.k, b.name)), at = (dx: number, dy: number, s = 1) => c.put(id, fig, x + dx * k * -face, y + dy * k, k * s, (face < 0) !== run);
  const many = Math.max(1, Math.round((b.k === 'horse' ? 4 : b.k === 'beasts' ? 1 : b.k === 'light' ? 6 : 8) * Math.min(1, b.men / 92))), wild = run ? 26 : 0, out: [number, string][] = [];
  for (let q = 0; q < many; q++) {
    const row = b.k === 'beasts' ? 0 : q % 2, col = Math.floor(q / 2), gap = b.k === 'horse' ? 74 : b.k === 'light' ? 42 : 29, dx = (b.k === 'horse' ? 40 : b.k === 'beasts' ? 70 : 8) + col * gap + (row ? gap * 0.45 : 0) + (r() - 0.5) * (b.k === 'light' ? 16 : 4 + wild), dy = (row ? -15 : 0) + (r() - 0.5) * (b.k === 'light' ? 14 : 3 + wild);
    out.push([dy, at(dx, dy, b.k === 'beasts' ? 1.24 : b.k === 'horse' ? 0.92 : 1)]);
  }
  const flag = run ? '' : c.put(shown, () => (h.look === 'romans' ? F.banner(side === 'u' ? 'cq-mine' : 'cq-his') : sign({ foe: h.look, folk: h.folk } as LookOf).replace(/--ts-(near|edge|red|gold)\)/g, (m) => (m.includes('gold') && h.look !== 'pikes' ? m : `--ts-cq-${side === 'u' ? 'mine' : 'his'})`))), x - face * (b.k === 'beasts' ? 128 : 52) * k, y - 20 * k, k * 0.98, face < 0);
  return flag + out.sort((p, q) => p[0] - q[0]).map((q) => q[1]).join('');
}
const ORDER: Record<Kind, number> = { beasts: 0, guard: 1, foot: 2, light: 3, horse: 4 };
/** a whole army; `x` is its front, `face` the way it looks */
function host(c: Cast, h: Host, side: string, x: number, face: 1 | -1, run: boolean, k = 1): string {
  const bands = [...h.bands].sort((a, b) => ORDER[a.k] - ORDER[b.k]), keep = Math.max(0, Math.round(bands.length * (h.left ?? 1))), rows: string[] = ['', '', ''];
  bands.slice(0, Math.min(keep || (h.left === undefined ? 1 : 0), SLOTS.length)).map((b, i) => ({ b, i, s: SLOTS[i] })).reverse().forEach(({ b, i, s: [row, back] }) => { const q = ROW[row]; rows[row] += company(c, h, b, i, side, x - face * (q.off + back * q.step) * k, q.y, q.k * k, face, run, `${side}sign`); });
  return rows.join('');
}
/** The whole picture, on the sheet of the plates. */
export function muster(m: MusterView): string {
  const key = m.key ?? 'ws', c = new Cast(key), l = { ...m.look, ground: m.wall ? 'open' : m.look.ground === 'plain' ? 'open' : m.look.ground, sky: m.end ? (m.look.winter ? 'snow' : 'dusk') : m.look.winter ? 'snow' : 'clear', set: 'forum', rite: 'plain', elephants: false, horse: true, woman: false, burns: false } as unknown as LookOf, r = series(Math.abs(m.look.year) * 3 + m.look.foe.length * 11 + 7);
  let o = country(l, r, c); const lostUs = m.end === 'lost', lostThem = m.end === 'won', free = !m.wall && !['forest', 'river'].includes(l.ground as string);
  if (!m.wall && m.town) o += `<g transform="translate(800 ${l.ground === 'forest' ? 292 : 312})">${farTown(wallKind({ name: m.town, look: m.them.look }), m.town, 0.56)}</g>`;
  if (free) o += camp(1180, 290, 0.86, m.them.look === 'romans') + camp(250, 292, 0.86, m.us.look === 'romans');
  if (m.end) o += lostThem ? blaze(m.wall === 'them' ? 1330 : 1270, m.wall === 'them' ? 250 : 296, 1) : blaze(330, m.wall === 'us' ? 250 : 298, 1);
  const walled = (h: Host, who: 'us' | 'them', side: string): string => {
    const k: WallKind = wallKind({ name: m.town, look: h.look }), fallenIn = !!m.end && ((who === 'them') === (m.end === 'won')), g = who === 'them' ? 1 : -1, r2 = series(9), top = 400 - 128; let men = '';
    if (!fallenIn) h.bands.forEach((b, i) => { for (let q = 0; q < 5; q++) men += c.put(`${side}w${b.k === 'light' ? 'light' : 'foot'}`, () => h.man(b.k === 'light' ? 'light' : 'foot', b.name), 966 + i * 104 + q * 17 + (r2() - 0.5) * 5, top + 12 + (q % 2) * 5, 0.52, true); men += c.put(`${side}sign`, () => (h.look === 'romans' ? F.banner(side === 'u' ? 'cq-mine' : 'cq-his') : sign({ foe: h.look, folk: h.folk } as LookOf)), 950 + i * 104, top + 8, 0.56, true); });
    const stand = `<g transform="translate(1290 400) scale(1.4)">${town(k, -262, 300, -84, 7, m.town)}</g>${men}<g transform="translate(1290 400) scale(1.4)">${stretch(k, 20, 262, 0, 92, 5, (t) => (fallenIn ? 1 - 0.86 * Math.max(0, 1 - Math.abs(t + 0.52) * 4.2) ** 0.7 : 1))}${gate(k, 26, 0, 92, fallenIn ? 0.9 : 0)}${tower(k, -242, 4, 92, 29)}${tower(k, 120, 4, 92, 27)}${fallenIn ? burning(-70, -92, 1.5, 1) + burning(90, -110, 1.9, 4) : ''}</g>`;
    return g > 0 ? stand : `<g transform="translate(${W} 0) scale(-1 1)">${stand}</g>`;
  };
  // the beaten go; those who have the day stand where they fought
  const mid = W / 2, us = m.wall === 'us' ? '' : host(c, m.us, 'u', lostUs ? mid - 330 : mid - (m.end ? 30 : 166), 1, lostUs), them = m.wall === 'them' ? '' : host(c, m.them, 't', lostThem ? mid + 330 : mid + (m.end ? 30 : 166), -1, lostThem);
  if (m.wall === 'them') o += walled(m.them, 'them', 't'); if (m.wall === 'us') o += walled(m.us, 'us', 'u');
  if (m.end) { // shields, spears and signs in the grass
    const kit = (h: Host, side: Kit['side']): Kit => ({ look: h.look, year: m.look.year, side }), q = series(5), heap = (h: Host, side: Kit['side'], many: number, x0: number, x1: number) => `<g transform="scale(2)">${fallen(kit(h, side), Array.from({ length: many }, () => ({ x: (x0 + q() * (x1 - x0)) / 2, y: (372 + q() * 214) / 2, v: q() })).sort((a, b) => a.y - b.y))}</g>`;
    o += heap(m.them, 'their', lostThem ? 22 : 9, lostThem ? mid - 30 : mid - 200, lostThem ? mid + 420 : mid + 120) + heap(m.us, 'our', lostUs ? 22 : 9, lostUs ? mid - 420 : mid - 140, lostUs ? mid + 30 : mid + 200);
  }
  o += us + them;
  const lead = (h: Host, side: string, x: number, flip: boolean, k = 1.66, y = 572) => (h.chief ? c.put(`${side}chief`, h.chief, x, y, k, flip) : '');
  if (!m.end) o += (m.wall === 'us' ? '' : lead(m.us, 'u', mid - 176, false)) + (m.wall === 'them' ? '' : lead(m.them, 't', mid + 176, true));
  else o += lostUs ? (m.wall === 'us' ? '' : lead(m.us, 'u', mid - 420, true, 1.3, 560)) + lead(m.them, 't', mid + 30, true, 1.8) : (m.wall === 'them' ? '' : lead(m.them, 't', mid + 420, false, 1.3, 560)) + lead(m.us, 'u', mid - 30, false, 1.8);
  let grass = ''; if (!m.look.winter) for (let i = 0; i < 40; i++) { const x = r() * W; grass += `M${n(x)} 622q-4 -18 -11 -28M${n(x)} 622q0 -20 3 -34M${n(x)} 622q6 -14 14 -21`; }
  return `<svg class="ws-plate st-plate st-sky-${m.look.winter ? 'snow' : m.end ? 'dusk' : 'clear'}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${DEFS}${c.defs()}${o}${line(grass, 2.2, 0.9, 'near')}${m.look.winter ? falling('snow') : ''}</svg>`;
}

const hash = (t: string): number => { let h = 2166136261; for (const x of t) h = Math.imul(h ^ x.charCodeAt(0), 16777619); return h >>> 0; };
const FAIR = [255, 247, 242], OLIVE = [240, 220, 198], LIGHT = [252, 238, 226], TAN = [220, 193, 166], BROWN = [192, 156, 130], DARK = [58, 42, 32], CHESTNUT = [104, 70, 44], BLOND = [176, 134, 80], GREY = [150, 146, 140], RED = [150, 84, 46];
/** A leader's face, always the same for the same name, as men of his people and his century wore theirs. */
export function chiefFace(name: string, look: FoeLook, year: number, cloak: number[], mood?: Portrayed['mood']): Portrayed {
  const h = hash(name), pick = <T,>(l: readonly T[], k: number): T => l[(h >>> k) % l.length], roman = look === 'romans', north = look === 'tribes' || look === 'dacians', late = year > 117;
  const old = /Mithridates|Hannibal|Caesar|Pompey|Sulla|Aurelian|Fabius/.test(name), age = old ? 'b' : pick(['a', 'b', 'a', 'd'], 3);
  const skin = roman ? pick([OLIVE, LIGHT, OLIVE], 5) : north ? FAIR : look === 'riders' ? BROWN : look === 'mailed' || look === 'punic' ? pick([TAN, OLIVE], 5) : OLIVE;
  const hairRgb = age === 'd' ? GREY : north ? pick([BLOND, CHESTNUT, RED], 7) : pick([DARK, DARK, CHESTNUT], 7);
  const hair = /Julius Caesar/.test(name) ? 'receding' : /Pompey/.test(name) ? 'swept' : /Mithridates/.test(name) ? 'locks' : roman ? pick(['crop', 'fringe', 'swept', 'curls'], 9) : north ? pick(['long', 'locks', 'long'], 9) : pick(['curls', 'locks', 'curls'], 9);
  const beard = /Mithridates|Pompey|Caesar|Sulla/.test(name) ? 'none' : roman ? (late ? 'stubble' : 'none') : north ? pick(['full', 'long', 'full'], 11) : pick(['short', 'full', 'short'], 11);
  return { female: false, face: `m_${h % 12}_${(h >>> 13) % 3}_${age}`, skin, eyes: north ? pick(['blue', 'grey', 'hazel'], 15) : 'brown', hair: `m_${hair}`, hairRgb, ...(beard !== 'none' ? { beard: `m_${beard}` } : {}), beardRgb: hairRgb, dress: [{ part: 'm_tunic', rgb: roman ? [214, 200, 172] : pick([[196, 176, 140], [170, 140, 104], [206, 190, 158]], 17) }, { part: 'm_cloak', rgb: cloak }], ...(mood ? { mood } : {}), wall: 0 } as unknown as Portrayed;
}
export const rgbOf = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const facesHere = (): boolean => castReady && store.prefs.portraits !== 'coin';
export function ChiefFace({ q, cls, flip }: { q: Portrayed; cls: string; flip?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), key = JSON.stringify(q);
  useEffect(() => { let on = true; void compose(q, store.prefs.portraits !== 'paint', true).then((img) => { const c = ref.current; if (!on || !c) return; c.width = FW * 2; c.height = FH * 2; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; if (flip) { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(img, 0, 0, FW - 3, FH, 0, 0, c.width, c.height); }).catch(() => undefined); return () => { on = false; }; }, [key, flip]);
  return <canvas class={cls} ref={ref} aria-hidden="true" />;
}
/** The picture with the faces of the two who lead. */
export function Muster({ m, faces }: { m: MusterView; faces?: [Portrayed | undefined, Portrayed | undefined] }) {
  const art = useMemo(() => muster(m), [m]);
  return <div class={`ws-scene ${m.end ? `ws-${m.end}` : ''}`}><div class="ws-art" dangerouslySetInnerHTML={{ __html: art }} />{faces?.[0] && facesHere() && <ChiefFace q={faces[0]} cls="ws-face mine" />}{faces?.[1] && facesHere() && <ChiefFace q={faces[1]} cls="ws-face his" flip />}</div>;
}
export type { StageView };
