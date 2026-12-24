// What only one war needs drawn (R734): gladiators, the men and the dragons of Dacia, the camp of a side that has no city, and
// the places where the Danube is crossed. The common pictures are in conquestArt.ts, and the men are the stage's.
import type { Kind, Side, War } from '../data/conquest';
import { RIVERS } from '../data/mapPath';
import { bridged } from '../engine/conquest/twists';
import { war, wintry, type Conquest } from '../engine/conquest/state';
import { roadD, sheetOf } from './conquestArt';
import { linesOf } from './mapGeom';
import * as F from './stageFigures';
import { drawn, line, n } from './titleScene';

type Look = Side['look'];
/** the broad brim, the closed face and the high crest of the arena, over a man's bare head */
const arena = (tone: string): string => drawn('M -3 -103 C -6 -113 1 -122 13 -120 C 17 -119 17 -113 14 -111 C 10 -113 7 -110 6 -104 Z', tone, 1.2) + drawn('M -8 -91 C -9 -101 -3 -106 2 -106 C 7 -106 10 -101 10 -94 L 18 -90 L 10 -90.4 L -8 -88.6 L -15 -85 Z', 'roof', 1.4)
  + drawn('M -2 -91 L 10 -91 L 10 -82 C 7 -79 2 -78 -2 -81 Z', 'roof', 1.2) + line('M 3 -88.5 h .1 M 6.4 -88.5 h .1 M 3 -85 h .1 M 6.4 -85 h .1 M 4.8 -82 h .1', 1.7);
/** A man whom the common pictures do not have. */
export function ownMan(look: Look, k: Kind, tone: string): string | undefined {
  if (look === 'dacians' && k === 'guard') return F.warrior({ helm: 'felt', beard: true, shield: 'none', tunic: 'toga2', trousers: 'edge', coat: 'scale', cloak: tone, arm: 'falx' });
  if (look === 'slaves' && k === 'guard') return F.warrior({ helm: 'bare', shield: 'tile', paint: tone, tunic: 'toga2', arm: 'sword', shieldNear: false }) + arena(tone)
    + line('M -10 -49 H 9.6', 5) + line('M -9.4 -49 H 9', 2.8, 1, 'glint') + drawn('M 7 -21 L 13 -20 L 12.4 -5 L 6.4 -5 Z', 'roof', 1.2);
  return undefined;
}
/** The sign beside a leader, where it is not a cloth on a pole. */
export const ownSign = (look: Look, tone: string): string | undefined => (look === 'dacians' ? `<g transform="translate(12 -16) scale(.82)">${F.draco().replace(/--ts-red\b/g, `--ts-${tone}`)}</g>` : undefined);

/** A camp: tents behind a bank with stakes. Forty units broad, as a town is. */
export function campArt(whose: string, garr: number): string {
  const p = (d: string, c: string, w = 1.6) => `<path d="${d}" fill="var(--cq-${c})" stroke="var(--cq-ink)" stroke-width="${w}" stroke-linejoin="round"/>`;
  const tent = (x: number, y: number, k: number) => p(`M${n(x - 9 * k)} ${y}L${n(x - 1 * k)} ${n(y - 12 * k)}L${n(x + 9 * k)} ${y}Z`, 'wall') + p(`M${n(x - 3 * k)} ${y}L${n(x - 1 * k)} ${n(y - 12 * k)}L${n(x + 1.6 * k)} ${y}Z`, 'gate', 1);
  const men = Array.from({ length: Math.min(4, garr) }, (_, i) => `<circle cx="${-9 + i * 6}" cy="-6.4" r="2.3" fill="var(--cq-${whose})" stroke="var(--cq-ink)" stroke-width="1"/>`).join('');
  let stakes = ''; for (let x = -20; x <= 20; x += 4) stakes += `M${x} 2L${x - (x < 0 ? 1.4 : -1.4)} -6`;
  return tent(-9, -9, 1) + tent(9, -10, 1.05) + tent(0, -5, 1.15) + `<path d="M0 -18v-17" stroke="var(--cq-ink)" stroke-width="1.8" fill="none"/>${p('M0 -35l13 3.6l-13 4.4Z', whose, 1.3)}${men}<path d="${stakes}" stroke="var(--cq-ink)" stroke-width="2.2" fill="none"/><path d="M-22 2C-12 -1 12 -1 22 2" stroke="var(--cq-ink)" stroke-width="2.4" fill="none"/>`;
}

type Pt = [number, number];
const PLACES = new Map<string, { p: Pt; turn: number }[]>();
/** where each road meets the river, and how the road lies there */
function fords(w: War): { p: Pt; turn: number }[] {
  const have = PLACES.get(w.id); if (have) return have;
  const water = RIVERS.flatMap((r) => linesOf(r.d)), l = (w.crossings ?? []).map(([a, b]) => {
    const m = roadD(w, a, b).match(/-?[\d.]+/g)!.map(Number), q = (t: number): Pt => [(1 - t) ** 2 * m[0] + 2 * t * (1 - t) * m[2] + t * t * m[4], (1 - t) ** 2 * m[1] + 2 * t * (1 - t) * m[3] + t * t * m[5]];
    // a town that stands on the bank itself, or was drawn off it: the crossing is then on its side of the road
    const bank = (t: number) => Math.min(...water.flatMap((r) => r.map(([x, y]) => Math.hypot(x - q(t)[0], y - q(t)[1])))), t0 = bank(0.3) < bank(0.7) ? 0.36 : 0.64;
    let best = { p: q(t0), t: t0, off: 9 };
    for (let i = 0; i < 40; i++) { const s = q(i / 40), e = q((i + 1) / 40); for (const r of water) for (let j = 0; j + 1 < r.length; j++) {
      const [c, d] = [r[j], r[j + 1]], x = (e[0] - s[0]) * (d[1] - c[1]) - (e[1] - s[1]) * (d[0] - c[0]); if (!x) continue;
      const u = ((c[0] - s[0]) * (d[1] - c[1]) - (c[1] - s[1]) * (d[0] - c[0])) / x, v = ((c[0] - s[0]) * (e[1] - s[1]) - (c[1] - s[1]) * (e[0] - s[0])) / x, t = (i + u) / 40;
      if (u >= 0 && u <= 1 && v >= 0 && v <= 1 && t > 0.12 && t < 0.88 && Math.abs(t - 0.5) < best.off) best = { p: q(t), t, off: Math.abs(t - 0.5) };
    } }
    const s = q(best.t - 0.03), e = q(best.t + 0.03); return { p: best.p, turn: (Math.atan2(e[1] - s[1], e[0] - s[0]) * 180) / Math.PI };
  });
  PLACES.set(w.id, l); return l;
}
/** The roads that end at the river: a thin line while nobody can cross, a road over the ice in winter, and over a bridge where one stands. */
export function crossArt(c: Conquest): string {
  const w = war(c), u = sheetOf(w).u, f = (v: number) => n(v * u), ice = wintry(c), at = fords(w);
  return (w.crossings ?? []).map(([a, b], i) => {
    const d = roadD(w, a, b), up = bridged(c, a, b), on = ice || up, { p, turn } = at[i], ink = `stroke="var(--cq-ink)" stroke-linejoin="round"`;
    const road = on ? `<path d="${d}" fill="none" stroke="var(--cq-paper)" stroke-width="${f(0.72)}" stroke-linecap="round" opacity=".85"/><path d="${d}" fill="none" stroke="var(--cq-road)" stroke-width="${f(0.3)}" stroke-linecap="round"/>` : `<path d="${d}" fill="none" stroke="var(--cq-road)" stroke-width="${f(0.2)}" stroke-dasharray="${f(0.5)} ${f(0.8)}" opacity=".75"/>`;
    const planks = Array.from({ length: 7 }, (_, k) => `M${n(-6 + k * 2)} -1.5V1.5`).join('');
    const mark = up ? `<path d="M-7 -1.5H7V1.5H-7Z" fill="var(--cq-wall)" ${ink} stroke-width=".7"/><path d="${planks}" fill="none" ${ink} stroke-width=".4"/><path d="M-4 1.5l.7 1.9h1.4l.7 -1.9M1.2 1.5l.7 1.9h1.4l.7 -1.9M-4 -1.5l.7 -1.9h1.4l.7 1.9M1.2 -1.5l.7 -1.9h1.4l.7 1.9" fill="var(--cq-paper)" ${ink} stroke-width=".6"/>`
      : ice ? `<path d="M-3 -4.4L1.4 -5L3 -1.6L1.6 4.6L-2.6 5L-3.6 1Z" fill="var(--cq-paper)" stroke="var(--cq-river)" stroke-width=".7"/><path d="M-1.6 -3.4L.6 -.6L-1 1.4L1 3.8M.6 -.6L2.4 -1.2" fill="none" stroke="var(--cq-river)" stroke-width=".55"/>` : '';
    return `${road}${mark ? `<g transform="translate(${n(p[0])} ${n(p[1])}) rotate(${n(turn)}) scale(${f(0.42)})">${mark}</g>` : ''}`;
  }).join('');
}
