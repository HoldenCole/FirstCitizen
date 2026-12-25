// The picture of a siege (R737): from the hill of those who lie before the town, or, for those who hold it, from the wall
// itself, with the enemy coming over the plain. The walls are ui/warWalls.ts, the men ui/warMen.ts; what each side means to do
// is still drawn by ui/siegeArt.ts, turned over for those who look out. A turn is shown as ui/warPlay.ts times it: ladders go
// up and men on them, stones and fire fly, and what falls, falls. ui/siegeGame.tsx lays its buttons over it.
import { signsWall, told } from './foeSigns';
import { useMemo } from 'preact/hooks';
import { BREACH, isReady, readyIn, ringFull, seesMine, type Move, type Obsidio } from '../engine/obsidio';
import type { Pugna } from '../engine/pugna';
import { area, blowArt, path, puffs, series } from './fieldArt';
import { isCamp, movesArt, type Ground } from './siegeArt';
import { n } from './titleScene';
import { Flight, kitOf, sceneOf, type Horizon } from './warField';
import { countryside, snowfall, tree, treesOf } from './warLand';
import { block, leader, sign } from './warMen';
import { GoIn, inside } from './warBreach';
import type { OwnWords } from './fieldGame';
import { useOwn, type Show } from './warPlay';
import { burning, gate, stretch, tower, town, wallKind, type WallKind } from './warWalls';

/** the line about which the sheet is turned for those who look out from the wall */
export const TURN = { wide: 826, tall: 1000 };
/** Where things stand: the foot of the wall, its top, the army, and which way the wall lies from the army. */
export interface Lay { foot: number; top: number; camp: number; /** 1: the wall is above, -1: below */ up: 1 | -1; S: number; core: [number, number, number, number] }
export function layOf(g: Ground, out: boolean): Lay {
  const tall = g.p.H > g.p.W * 0.8, S = tall ? TURN.tall : TURN.wide, y0 = g.wy - g.h - (tall ? (out ? 130 : 178) /* inside, the names stand there, and what is at the wall */ : 118), hgt = g.camp + (tall ? 140 : 112) - y0, x: [number, number] = [g.p.core[0] - 10, g.p.core[2] + 20];
  return out ? { foot: g.wy, top: g.wy - g.h, camp: g.camp, up: 1, S, core: [x[0], y0, x[1], hgt] } : { foot: S - g.wy, top: S - g.wy + g.h, camp: S - g.camp, up: -1, S, core: [x[0], S - y0 - hgt, x[1], hgt] };
}
const ink = (d: string, c: string, w = 1.6): string => `<path d="${d}" fill="var(--fg-${c})" stroke="var(--fg-line)" stroke-width="${w}" stroke-linejoin="round"/>`;
/** how far the wall has come down at each point along a place: most in the middle */
export const sunk = (t: number, wall: number): number => { const d = Math.max(0, 100 - wall) / 100, open = wall <= BREACH ? 1 : 0; return Math.max(0, Math.min(0.94, (open ? 0.95 : d * 0.5) * Math.max(0, 1 - Math.abs(t - 0.1) * (open ? 1.2 : 1.8)) ** 0.8)); };
const wallOf = (o: Obsidio, i: number): number => (i === 1 && o.posts[i].wall > BREACH ? Math.max(BREACH + 1, o.posts[i].wall / 0.7) : o.posts[i].wall);
/** blocks that have fallen before the wall, or behind it */
const heap = (x: number, y: number, w: number, stuff: string, many: number, r: () => number): string => { let o = area(`M${n(x - w)} ${n(y + 16)}Q${n(x)} ${n(y - 34)} ${n(x + w)} ${n(y + 16)}Q${n(x)} ${n(y + 34)} ${n(x - w)} ${n(y + 16)}Z`, 'rise', 0.9), d = ''; for (let k = 0; k < many; k++) { const t = (r() + r() - 1) * 0.92, a = x + t * w, b = y + 12 - (1 - Math.abs(t)) * 26 + r() * 22, q = 8 + r() * 10; d += `M${n(a - q)} ${n(b)}l${n(q * 0.4)} ${n(-q * 0.9)}l${n(q * 0.9)} ${n(q * 0.1)}l${n(q * 0.7)} ${n(q * 0.8)}Z`; } o += ink(d, stuff, 1.2); return o; };
const wheel = (x: number, y: number, q = 10): string => `<circle cx="${n(x)}" cy="${n(y)}" r="${q}" fill="var(--fg-beam)" stroke="var(--fg-line)" stroke-width="2.2"/>` + path(`M${n(x - q)} ${n(y)}h${2 * q}M${n(x)} ${n(y - q)}v${2 * q}`, 'line', 1.3);

/** a tower on wheels, its foot at 0,0; from behind there are ladders and men on it, from the front only hides and the bridge */
export function rollingTower(front: boolean, char: boolean, men: string, bridge: boolean, h = 196): string {
  const w = 40, t = 30, hide = char ? 'char' : 'hide'; let slats = '', hides = '', ladders = '';
  for (let k = 1; k < 6; k++) { const y = -h * (k / 6), q = w - (w - t) * (k / 6); slats += `M${n(-q)} ${n(y)}H${n(q)}`; if (front) for (let i = -2; i < 3; i++) hides += `M${n(i * q * 0.38 - 7)} ${n(y - 2)}q7 9 14 0`; else ladders += `M${k % 2 ? -13 : 5} ${n(y + h / 6)}l${k % 2 ? 8 : -8} ${n(-h / 6)}M${k % 2 ? -4 : 14} ${n(y + h / 6)}l${k % 2 ? 8 : -8} ${n(-h / 6)}M${k % 2 ? -11 : 3} ${n(y + h / 9)}h9M${k % 2 ? -8 : 0} ${n(y + h / 18)}h9`; }
  let m = ''; for (let i = 0; i < 4; i++) m += `M${n(-t - 4 + i * 18)} ${n(-h)}v-12h10v12z`;
  return `<path d="M-58 8q58 -14 116 0q-58 16 -116 0z" fill="var(--fg-shade)" opacity=".5"/>${wheel(-28, -4)}${wheel(28, -4)}${men}${ink(m, 'beam', 1.5)}${ink(`M${-w} 2L${-t - 5} ${-h}H${t + 5}L${w} 2Z`, hide, 2.4)}${path(slats, 'line', 2)}${front ? path(hides, 'line', 1.1) + ink('M-9 -64h18v16h-18z', 'line') + (bridge ? ink(`M-22 ${-h + 34}L-27 ${-h + 74}H27L22 ${-h + 34}Z`, 'beam', 2) : ink(`M-20 ${-h + 8}h40v26h-40z`, 'beam', 1.8)) : path(ladders, 'line', 3.4) + path(ladders, 'beam', 1.6) + area(`M${n(t * 0.55)} ${-h}H${t + 5}L${w} 2H${n(w * 0.55)}Z`, 'shade', 0.32) + (bridge ? ink(`M-22 ${-h}L-17 ${-h - 34}H17L22 ${-h}Z`, 'beam', 2) : '')}`;
}
/** the ram in its shed; the wall is above it, or below */
export function ram(up: 1 | -1, char: boolean, swings: boolean): string {
  const log = `<g${swings ? ' class="fg-ram"' : ''}>${path('M0 6V-46', 'line', 15)}${path('M0 6V-42', 'beam', 11)}${ink('M-9 -40q9 -22 18 0v13h-18z', 'rock')}${path('M-9 -33h18', 'line', 1.6)}</g>`;
  return `<path d="M-60 44q60 -12 120 0q-60 18 -120 0z" fill="var(--fg-shade)" opacity=".5"/>${up > 0 ? log : `<g transform="translate(0 26) scale(1 -1)">${log}</g>`}${wheel(-34, 40)}${wheel(34, 40)}${ink('M-50 38L-38 -22H38L50 38Z', char ? 'char' : 'hide', 2.2)}${ink('M-38 -22L-28 -34H28L38 -22Z', char ? 'char' : 'beam', 1.8)}${path('M0 -34V38M-19 -28L-25 38M19 -28L25 38M-43 6H43', 'line', 1.7)}`;
}
/** an engine that throws, with its two arms bent back */
export const thrower = (up: 1 | -1): string => `<path d="M-26 20q26 -8 52 0q-26 10 -52 0z" fill="var(--fg-shade)" opacity=".5"/>${ink('M-24 18l8 -20h32l8 20z', 'beam', 1.7)}${path(up > 0 ? 'M0 12V-30M-25 -4Q-20 -18 -6 -14M25 -4Q20 -18 6 -14M-25 -4L0 6L25 -4' : 'M0 -10V26M-25 -14Q-20 0 -6 -4M25 -14Q20 0 6 -4M-25 -14L0 -20L25 -14', 'line', 4.4)}${wheel(-17, 20, 7)}${wheel(17, 20, 7)}`;
const ladder = (x: number, y0: number, y1: number, lean: number): string => { let d = `M${n(x - 7)} ${n(y0)}L${n(x - 7 + lean)} ${n(y1)}M${n(x + 7)} ${n(y0)}L${n(x + 7 + lean)} ${n(y1)}`; const many = Math.round(Math.abs(y1 - y0) / 12); for (let k = 1; k < many; k++) { const t = k / many; d += `M${n(x - 7 + lean * t)} ${n(y0 + (y1 - y0) * t)}h14`; } return path(d, 'line', 4.2) + path(d, 'straw', 2); };

export interface SiegeBefore { o: Obsidio; given: Move[] }
export const siegeBefore = (o: Obsidio, given: readonly Move[]): SiegeBefore => ({ o: JSON.parse(JSON.stringify(o)) as Obsidio, given: given.map((m) => ({ ...m })) });
/** all that both sides did, by place */
const deeds = (w: SiegeBefore, act: Move['act']): Set<number> => new Set([...w.given, ...w.o.plan].filter((m) => m.act === act).map((m) => m.at));

export interface SiegeView { g: Ground; o: Obsidio; look: Pugna['look']; given: Move[]; show: Show<SiegeBefore>; beat: number; name?: string; kind?: WallKind; far?: Horizon; own?: Pick<OwnWords, 'under' | 'over'>; open?: boolean }
export function SiegePicture({ g, o, look, given, show, beat, name, far, own, open = told() }: SiegeView) {
  const its = useOwn(own, g.p, given, [], show.now);
  const out = o.side === 'out', L = layOf(g, out), { p, half } = g, camp = isCamp(o, look), s = useMemo(() => sceneOf(look, far), [look, far?.clime]);
  const kind: WallKind = camp ? 'turf' : wallKind({ name, look: out ? look.foe : look.us ?? 'romans' }), stuff = kind === 'punic' ? 'white' : kind === 'gallic' || kind === 'dacian' ? 'rock' : kind === 'greek' ? 'walk' : kind === 'east' ? 'house' : kind === 'turf' ? 'turf' : 'stone';
  const holders = kitOf(look, out), besiegers = kitOf(look, !out), w = show.now ? show.was : undefined, early = !!w && show.now !== 'part' && show.now !== 'bleed', shut = early ? w.o : o, x0 = p.cx(0) - half, x1 = p.cx(2) + half, tall = g.p.H > g.p.W * 0.8;
  /** the country, and the town where it lies behind the wall */
  const land = useMemo(() => {
    const hz = out ? L.top - 46 : L.camp - (tall ? 90 : 82), r = series(look.year * 13 + 5), kinds = treesOf(s); let q = countryside(p.W, p.H, hz, { ...s, ground: o.site === 'rock' ? 'hills' : s.ground === 'walls' || s.ground === 'rampart' ? 'plain' : s.ground }, look.year * 7 + 3), front = '';
    if (o.site === 'harbour' && !/^Rom/.test(name ?? '')) { const y = out ? hz - 26 : hz - 4, wide = 40; q += area(`M0 ${n(y)}H${p.W}V${n(y + wide)}H0Z`, 'water'); let d = ''; for (let k = 0; k < 70; k++) d += `M${n(r() * p.W)} ${n(y + 4 + r() * (wide - 8))}q7 -4 14 0t14 0`; q += path(d, 'glint', 1.3); for (const a of [x0 - 150, x0 + 40, x1 - 60, x1 + 130]) q += ink(`M${n(a - 24)} ${n(y + 14)}q24 15 50 -3l3 -8l-8 5H${n(a - 22)}Z`, 'beam', 1.2) + path(`M${n(a)} ${n(y + 12)}v-28`, 'line', 2) + ink(`M${n(a - 14)} ${n(y - 15)}h28q-4 10 0 18h-28q4 -9 0 -18Z`, 'white', 1.2); }
    if (out) {
      if (o.site === 'rock') { q += area(`M${n(x0 - 190)} ${n(L.foot + 40)}C${n(x0 - 90)} ${n(L.foot - 50)} ${n(x0)} ${n(L.top - 20)} ${n(p.W / 2)} ${n(L.top - 30)}S${n(x1 + 90)} ${n(L.foot - 50)} ${n(x1 + 190)} ${n(L.foot + 40)}Q${n(x1 - 40)} ${n(L.foot + 84)} ${n(p.W / 2)} ${n(L.foot + 58)}T${n(x0 - 190)} ${n(L.foot + 40)}Z`, 'rise') + path(`M${n(x0 - 190)} ${n(L.foot + 40)}C${n(x0 - 90)} ${n(L.foot - 50)} ${n(x0)} ${n(L.top - 20)} ${n(p.W / 2)} ${n(L.top - 30)}S${n(x1 + 90)} ${n(L.foot - 50)} ${n(x1 + 190)} ${n(L.foot + 40)}`, 'line', 1.3); }
      q += town(kind, x0 + 10, x1 - 10, L.top + 8, look.year * 3 + kind.length, name, false, look.year);
      // the wall goes on round the town, away from the eye
      for (const d of [-1, 1]) { const a = d < 0 ? x0 : x1; q += ink(`M${n(a)} ${n(L.foot)}L${n(a + d * 150)} ${n(L.foot - 62)}v${n(-g.h * 0.55)}L${n(a)} ${n(L.top)}Z`, stuff, 1.7) + path(Array.from({ length: 5 }, (_, i) => `M${n(a)} ${n(L.foot - (i + 1) * g.h / 6)}L${n(a + d * 150)} ${n(L.foot - 62 - (i + 1) * g.h * 0.55 / 6)}`).join(''), 'shade', 1); }
      if (o.site === 'rock') { let d = ''; for (let k = 0; k < 34; k++) { const x = x0 - 60 + (x1 - x0 + 120) * r(), y = L.foot + 6 + r() * 22, z = 9 + r() * 13; d += `M${n(x - z)} ${n(y + 6)}l${n(z * 0.5)} ${n(-z)}l${n(z * 0.7)} ${n(z * 0.3)}l${n(z * 0.6)} ${n(z * 0.7)}Z`; } q += ink(d, 'rock', 1.3); }
    } else for (let k = 0; k < 14; k++) { const a = p.W / 2 + (k % 2 ? 1 : -1) * r() * 640; q += ink(`M${n(a)} ${n(hz + 62 + (k % 3) * 9)}l8 -20h26l8 20z`, k % 5 ? 'white' : 'roof', 1.1); }
    for (let k = 0; k < 18; k++) { const d = k % 2 ? 1 : -1, x = p.W / 2 + d * (half * 3 + 190 + r() * 320), y = hz + 40 + r() * (p.H - hz - 60); if (y < L.foot + 180 || !out) q += tree(x, y, 0.4 + 0.7 * (y - hz) / (p.H - hz), kinds[k % 3]); else front += tree(x, y, 1.1, kinds[k % 3]); }
    return { q, front };
  }, [p, s, o.site, out, kind, name]);
  const ring = useMemo(() => { if (!o.ring) return ''; const t = o.ring / ringFull(o), y = out ? L.camp + 36 : L.camp - 34, wide = (half * 3 + 150) * t; let st = ''; for (let a = -wide; a <= wide; a += 12) st += `M${n(p.W / 2 + a)} ${n(y + 12 * (1 - (a / wide) ** 2) + 2)}v-20`; return area(`M${n(p.W / 2 - wide)} ${n(y)}q${n(wide)} 26 ${n(2 * wide)} 0v13q${n(-wide)} 26 ${n(-2 * wide)} 0Z`, 'shade') + path(st, 'line', 6.4) + path(st, 'beam', 4); }, [o.ring, p, out]);
  /** one place on the wall, with its men */
  const post = (i: number): string => {
    const x = p.cx(i), wide = half - 20, wall = wallOf(shut, i), men = Math.max(0, Math.min(130, shut.posts[i].men)), r = series(i * 37 + 9), open = shut.posts[i].wall <= BREACH || !!shut.posts[i].fell, h = g.h;
    const guard = (y: number, back: boolean, k: number) => (men < 3 ? '' : `<g transform="translate(${n(x)} ${n(y)}) scale(${k})">${block({ kit: holders, w: (wide * 1.8) / k, h: 27, str: Math.min(100, men), back, seed: i * 7 + 3, bows: i === 1 })}</g>`);
    if (out) return guard(L.top - 1, false, 0.92) + stretch(kind, x, wide, L.foot, h, i * 5 + 2, (t) => 1 - sunk(t, wall)) + (i === 1 && !open ? gate(kind, x, L.foot, h, Math.max(0, 1 - wall / 100)) : '') + (open ? heap(x, L.foot + 6, wide * 0.7, stuff, 26, r) + `<g transform="translate(${n(x + 10)} ${n(L.foot - 34)}) scale(.9)">${men > 8 ? block({ kit: holders, w: wide * 0.72, h: 30, str: Math.min(100, men), back: false, seed: i * 7 + 5 }) : ''}</g>` : wall < 82 ? cracks(x, wide, L.foot, h, wall, r) : '');
    // from within: the battlements before the men, the walk they stand on, and the inner face with its stairs
    const y0 = L.foot, walk = y0 + 22, face = y0 + 46, broken = open ? 1 : 0; let d = '', inner = '', step = '';
    const run = (a: number, b: number) => stretch(kind, (a + b) / 2, (b - a) / 2, y0 + 24, 26, i * 5 + 2) + ink(`M${n(a)} ${n(walk - 2)}H${n(b)}V${n(face)}H${n(a)}Z`, kind === 'gallic' || kind === 'dacian' || kind === 'turf' ? 'beam' : 'walk', 1.4) + ink(`M${n(a)} ${n(face)}H${n(b)}V${n(L.top + 16)}H${n(a)}Z`, stuff, 1.8);
    if (broken) d = run(x - wide, x - wide * 0.46) + run(x + wide * 0.5, x + wide) + heap(x, y0 + 40, wide * 0.66, stuff, 30, r); else d = run(x - wide, x + wide) + (wall < 82 ? cracks(x, wide, L.top + 12, 46, wall, r) : '');
    for (let j = 0; j < 3; j++) for (let a = x - wide + (j % 2) * 13; a < x + wide - 12; a += 26) if (!broken || Math.abs(a - x) > wide * 0.5) inner += `M${n(a)} ${n(face + j * 21)}h26M${n(a)} ${n(face + j * 21)}v21`;
    if (!broken) for (let j = 0; j < 7; j++) step += `M${n(x + wide - 26 - j * 15)} ${n(face + j * 9)}h16v${n(L.top + 16 - face - j * 9)}h-16z`;
    return d + path(inner, 'shade', 1) + (i !== 1 ? ink(step, stuff, 1.3) : !broken ? `<g transform="translate(0 ${n(L.top + 16 - L.foot)})">${gate(kind, x, L.foot, 74, Math.max(0, 1 - wall / 100))}</g>` : '') + guard(broken ? y0 + 34 : walk + 10, true, 1);
  };
  const cracks = (x: number, wide: number, foot: number, h: number, wall: number, r: () => number): string => { let c = ''; for (let k = 0; k < Math.round((100 - wall) / 11); k++) { const a = x + (r() - 0.4) * wide * 1.1; c += `M${n(a)} ${n(foot - h * (0.45 + r() * 0.4))}`; for (let q = 0; q < 3; q++) c += `l${n((r() - 0.5) * 22)} ${n(6 + r() * 9)}`; } return path(c, 'line', 2); };
  const wallAll = useMemo(() => [0, 1, 2].map(post), [shut.posts.map((x) => `${x.wall}.${x.men}.${!!x.fell}`).join(), out, kind, p]);
  const towers = useMemo(() => [x0, p.cx(0) + half, p.cx(1) + half, x1].map((x) => (out ? tower(kind, x, L.foot + 3, g.h, 25) : `<g transform="translate(0 ${n(L.top + 20 - L.foot)})">${tower(kind, x, L.foot, g.h - 4, 27)}</g>`)).join(''), [out, kind, p]);
  const works = (i: number) => {
    const job = o.posts[i].work ?? w?.o.posts[i].work; if (!job) return null;
    const x = p.cx(i), t = Math.min(1, job.done / readyIn(o, job.kind)), near = !!o.posts[i].work && isReady(o, i), char = job.hp < 70, from = L.camp - L.up * 66, gone = !o.posts[i].work;
    if (job.kind === 'mine') { if (!seesMine(o, i) && !gone) return null; const end = L.foot + L.up * 22 + (from - L.foot - L.up * 40) * (1 - t); return <g key={`w${i}`} style={{ opacity: gone ? 0 : 1 }} dangerouslySetInnerHTML={{ __html: ink(`M${n(x + 50)} ${n(from + 26)}q26 -36 60 -2q10 8 -2 9h-54Z`, 'rise', 1.4) + path(`M${n(x)} ${n(from)}L${n(x)} ${n(end)}`, 'line', 10) + path(`M${n(x)} ${n(from)}L${n(x)} ${n(end)}`, 'rise', 4.4, 'fg-dots') + ink(`M${n(x - 28)} ${n(from + 22)}v-24q28 -26 56 0v24Z`, 'line') + path(`M${n(x - 28)} ${n(from + 22)}v-28h56v28M${n(x - 34)} ${n(from - 7)}h68`, 'beam', 5.6) }} />; }
    const isRam = job.kind === 'ram', y = isRam ? from - (from - L.foot - L.up * 26) * t : out ? from + 30 - (from + 30 - L.foot - 26) * t : from + (L.foot + 4 - from) * t;
    const crew = isRam ? '' : `<g transform="translate(0 -194)">${block({ kit: besiegers, w: 52, h: 24, str: 90, back: out, seed: i + 40, bows: true })}</g>`;
    return <g class={`fg-body ws-work ${gone ? 'gone' : ''}`} key={`w${i}`} style={{ transform: `translate(${n(x)}px, ${n(y)}px)` }} dangerouslySetInnerHTML={{ __html: (isRam ? ram(L.up, char, near) : rollingTower(!out, char, crew, near)) + (char && !gone ? `<g transform="translate(16 ${isRam ? 0 : -60})">${burning(0, 0, 0.8, i)}</g>` : '') }} />;
  };
  const strOut = Math.min(100, early ? w.o.out.men : o.out.men), heart = o.out.heart, storm = w && show.now !== 'part' ? deeds(w, 'storm') : undefined, shoot = w && show.now !== 'part' ? deeds(w, 'shoot') : undefined, fire = w && show.now !== 'part' ? deeds(w, 'fire') : undefined, sally = w && show.now !== 'part' ? deeds(w, 'sally') : undefined;
  const army = (i: number) => { const up = !!storm?.has(i), y = up ? L.foot + L.up * (out ? 62 : 54) : L.camp; return <g class={`fg-body wm-body ${up && show.now !== 'close' ? 'wm-fights' : ''} ${heart < 40 && !show.now ? 'wm-wavers' : ''}`} key={`a${i}`} style={{ transform: `translate(${n(p.cx(i))}px, ${n(y)}px)` }} dangerouslySetInnerHTML={{ __html: `<g transform="scale(${out ? 1.05 : 0.88})">${block({ kit: besiegers, w: Math.min(half * 1.5, 230), h: 74, str: Math.round(strOut / 4) * 4, shake: Math.max(0, 62 - heart) / 62, back: out, seed: i * 13 + 17, signs: true, level: false })}</g>` }} />; };
  const moves = o.over || show.now ? '' : (open ? movesArt(g, o, o.plan.filter((m) => m.act !== 'mine' || o.eye || out), 'foe') : '') + movesArt(g, o, given, 'us'), signs = o.over || show.now || open ? '' : signsWall(o, { x: p.cx, half, top: L.top, foot: L.foot, camp: L.camp, up: L.up, flame: (x, y, k) => burning(x, y, k, 3) }), nearLadder = (i: number) => [-0.62, -0.3, 0.3, 0.62].map((k, j) => ({ x: p.cx(i) + k * half * 0.9, lean: k * 12, j }));
  const fell = o.over && (o.how === 'stormed'), b = beat ? o.last : undefined;
  return (
    <svg class={`fg-svg ${show.now ? 'wm-on' : ''}`} viewBox={`0 0 ${p.W} ${p.H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <g dangerouslySetInnerHTML={{ __html: land.q }} />
      {!out && <><g dangerouslySetInnerHTML={{ __html: ring }} />{[0, 1, 2].map(army)}{[0, 1, 2].map(works)}</>}
      {!out && shootersOut()}
      {!out && storm && laddersUp()}
      {out && <g dangerouslySetInnerHTML={{ __html: wallAll.join('') + towers }} />}
      {out && fell && <g dangerouslySetInnerHTML={{ __html: [0, 1, 2].map((i) => burning(p.cx(i) + 26, L.top - 16 - (i % 2) * 30, 1.7, i * 2)).join('') }} />}
      <g dangerouslySetInnerHTML={{ __html: out ? moves : `<g transform="translate(0 ${L.S}) scale(1 -1)">${moves}</g>` }} />
      {out && signs && <g dangerouslySetInnerHTML={{ __html: signs }} />}
      {out && storm && laddersUp()}
      {out && its.over && <g dangerouslySetInnerHTML={{ __html: its.over }} />}
      {!out && <g dangerouslySetInnerHTML={{ __html: `${towers}${wallAll.join('')}${inTown()}` }} />}
      {!out && signs && <g dangerouslySetInnerHTML={{ __html: signs }} />}
      {!out && fell && <g dangerouslySetInnerHTML={{ __html: [0, 2].map((i) => burning(p.cx(i), L.top + 60, 1.9, i * 2)).join('') }} />}
      {fell && (!show.now || show.now === 'part') && <g dangerouslySetInnerHTML={{ __html: (o.posts.some((x) => x.men <= 0) ? [0, 1, 2].filter((i) => o.posts[i].men <= 0) : [0, 1, 2].filter((i) => o.posts[i].wall <= BREACH)).slice(0, 2).map((i) => inside(besiegers, p.cx(i), half, L.foot - L.up * 26, out)).join('') || inside(besiegers, p.cx(1), half, L.top + (out ? 2 : 8), out) }} />}
      {out && [0, 1, 2].map(works)}
      {out && shootersOut()}
      {out && [0, 1, 2].map(army)}
      {out && <g dangerouslySetInnerHTML={{ __html: ring }} />}
      {w && show.now !== 'part' && <g key={show.nth}>{[...(shoot ?? [])].map((i) => [-0.55, 0.55].map((k, j) => <Flight key={`${i}${j}`} from={{ x: p.cx(i) + k * half, y: L.camp - L.up * 84 }} to={{ x: p.cx(i) + k * half * 0.5, y: out ? L.top + 14 : L.foot + 8 }} w={half * 0.7} up={out} seed={i * 3 + j} late={j * 160} thick={3} />))}
        {[...(fire ?? [])].map((i) => <g class="ws-fire" key={`f${i}`} style={{ '--ax': `${n(p.cx(i))}px`, '--ay': `${n(out ? L.top : L.foot)}px`, '--bx': `${n(p.cx(i) + 10)}px`, '--by': `${n(L.foot + L.up * 60)}px`, '--mx': `${n(p.cx(i) + 5)}px`, '--my': `${n((out ? L.top : L.foot) - 50)}px` }} dangerouslySetInnerHTML={{ __html: burning(0, 0, 0.9, i) }} />)}
        {[...(sally ?? [])].map((i) => <g class="ws-sally" key={`s${i}`} style={{ '--ax': `${n(p.cx(i))}px`, '--ay': `${n(L.foot)}px`, '--by': `${n(L.foot + L.up * 74)}px` }} dangerouslySetInnerHTML={{ __html: `<g class="wm-fights">${block({ kit: holders, w: half * 0.9, h: 34, str: 90, back: !out, seed: i + 60 })}</g>` }} />)}
        {[...new Set([...(storm ?? []), ...(sally ?? [])])].map((i) => <g key={`d${i}`} transform={`translate(${n(p.cx(i))} ${n(L.foot + L.up * 40)})`}><g class={`wm-dust ${show.now}`} dangerouslySetInnerHTML={{ __html: puffs(0, 14, half * 1.2, i + 4) }} /></g>)}</g>}
      <g dangerouslySetInnerHTML={{ __html: out ? land.front + `<g transform="translate(${n(x1 + (tall ? 20 : 60))} ${n(L.camp + 40)}) scale(1.35)">${leader(besiegers, true)}</g>` : '' }} />
      {!out && its.over && <g transform={`translate(0 ${L.S}) scale(1 -1)`} dangerouslySetInnerHTML={{ __html: its.over }} />}
      {look.winter && <g dangerouslySetInnerHTML={{ __html: snowfall(p.W, p.H) }} />}
      {b && (!show.now || show.now === 'part') && <g class="fg-blows" key={beat} dangerouslySetInnerHTML={{ __html: b.posts.map((k, i) => blowArt(p.cx(i), out ? g.wy - g.h * 0.4 : L.top - 10, k, out)).join('') + blowArt(p.cx(1), L.camp - 20, b.army, !out) }} />}
    </svg>
  );
  /** the engines stand between the army and the wall, by twos, where they have been set to throw */
  function shootersOut() { const at = new Set([...(w ? [...w.given, ...w.o.plan] : [...given, ...(open ? o.plan : [])])].filter((m) => m.act === 'shoot').map((m) => m.at)); return at.size && !o.over ? <g dangerouslySetInnerHTML={{ __html: [...at].flatMap((i) => [-0.55, 0.55].map((k) => `<g transform="translate(${n(p.cx(i) + k * half)} ${n(L.camp - L.up * 70)})">${thrower(L.up)}</g>`)).join('') }} /> : null; }
  function laddersUp() { return <>{[...(storm ?? [])].map((i) => { const open = shut.posts[i].wall <= BREACH, y0 = out ? L.foot + 34 : L.foot - 26, y1 = out ? L.top + 2 : L.foot + 4; return open ? <GoIn key={`l${i}`} x={p.cx(i)} half={half} from={L.foot + L.up * 40} to={L.foot - L.up * (out ? 44 : 30)} kit={besiegers} back={out} /> : <g class="ws-ladders" key={`l${i}`}>{nearLadder(i).map(({ x, lean, j }) => <g key={j}><g dangerouslySetInnerHTML={{ __html: ladder(x, y0 - (out ? 0 : 62), y1, lean) }} />{[0, 1, 2].map((q) => <g class="ws-climb" key={q} style={{ '--ax': `${n(x)}px`, '--ay': `${n(out ? y0 : y0 - 50)}px`, '--bx': `${n(x + lean)}px`, '--by': `${n(out ? y1 + 12 : y1 + 6)}px`, animationDelay: `${q * 430 + j * 110}ms` }} dangerouslySetInnerHTML={{ __html: block({ kit: besiegers, w: 8, h: 8, str: 100, back: out, seed: j * 3 + q }) }} />)}</g>)}</g>; })}</>; }
  /** what the defenders have at their backs: roofs, and the commander among them */
  function inTown(): string { const y = L.top + 66, r = series(31); let q = area(`M0 ${n(L.top + 16)}H${p.W}V${p.H}H0Z`, 'house', 0.9) + path(Array.from({ length: 46 }, () => { const a = x0 + r() * (x1 - x0), z = L.top + 28 + r() * 90; return `M${n(a)} ${n(z)}h${n(12 + r() * 26)}`; }).join(''), 'fold', 1.2); q += `<g transform="translate(${n(p.cx(1) - half * 0.86)} ${n(y - 4)}) scale(1.3)">${leader(holders, true)}</g><g transform="translate(${n(p.cx(1) + half * 0.8)} ${n(y - 6)})">${block({ kit: holders, w: 110, h: 40, str: 100, back: true, seed: 5 })}<g transform="translate(20 6)">${sign(holders, 'chief')}</g></g>`; return `${q}<g transform="translate(${n(p.cx(0) - half * 0.5)} ${n(y + 150)}) scale(1.5)">${town(kind, -210, 160, -30, 9, '', true)}</g><g transform="translate(${n(p.cx(2) + half * 0.55)} ${n(y + 150)}) scale(1.5)">${town(kind, -160, 210, -30, 12, '', true)}</g>`; }
}
