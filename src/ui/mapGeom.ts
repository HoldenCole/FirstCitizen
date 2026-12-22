// Small pieces of the map's geometry that need no DOM (and so can be tested): the line a war is drawn along.

/** A war's line from one side's name to the other's: a curve bowed northwards, trimmed clear of both names, and the
 *  point halfway along it where the crossed swords go. Between neighbours whose names nearly touch, the bow is at least
 *  minBow high, so the swords stand clear above the two names instead of on them. Where `onName` says that a name stands at
 *  the halfway point, the swords go to the nearest point of the line that is free. */
export function warArc(ax: number, ay: number, bx: number, by: number, trim = 22, minBow = 0, onName: (x: number, y: number) => boolean = () => false): { d: string; mx: number; my: number } {
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, cut = Math.min(trim, len * 0.25);
  const x0 = ax + ux * cut, y0 = ay + uy * cut, x1 = bx - ux * cut, y1 = by - uy * cut;
  const sign = ux >= 0 ? 1 : -1; // the bow always rises (towards smaller y), whichever way the line runs
  const bow = Math.max(len * 0.18, minBow);
  const cx = (x0 + x1) / 2 + uy * bow * sign, cy = (y0 + y1) / 2 - ux * bow * sign;
  const on = (t: number): Pt => [(1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1];
  const [mx, my] = on([0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82].find((t) => !onName(...on(t))) ?? 0.5);
  return { d: `M${x0.toFixed(1)} ${y0.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`, mx, my };
}
/** crossed swords, hilts down, about 12 units across */
export const SWORDS_D = 'M-5 5L5 -5M5 5L-5 -5M-4.3 1.7L-1.7 4.3M4.3 1.7L1.7 4.3';

type Pt = [number, number];
/** A smooth line through the points (Catmull–Rom as cubic Béziers): a trade road, drawn as a road and not a zigzag. */
export function smoothPath(pts: Pt[]): string {
  const f = (v: number) => v.toFixed(1);
  if (pts.length < 3) return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('');
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}
/** A number from -1 to 1 that belongs to a point of the map and never changes. */
const grain = (x: number, y: number, k: number): number => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
/** The lines that a frontier would rather keep to than run straight: rivers and the crests of mountains, as `d` strings of
 *  `M`, `l` and `L`, broken into their points. */
export function linesOf(d: string): Pt[][] {
  const out: Pt[][] = []; let at: Pt = [0, 0];
  for (const [, c, args] of d.matchAll(/([MmLl])([^MmLl]*)/g)) {
    const v = (args.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    for (let i = 0; i + 1 < v.length; i += 2) {
      at = c === 'M' || c === 'L' ? [v[i], v[i + 1]] : [at[0] + v[i], at[1] + v[i + 1]];
      if ((c === 'M' || c === 'm') && i === 0) out.push([at]); else out[out.length - 1]?.push(at);
    }
  }
  return out.filter((l) => l.length > 1);
}
/** One side of a land, from a to b, as a frontier runs: along the river or the ridge that both its ends stand by, where there
 *  is one, else over the country with small turns of its own. The turns belong to the two points and not to the land, so
 *  the neighbour across the frontier draws the same line. `out`, where no neighbour has this side (it runs off the coast, or
 *  into country that nobody holds): the turns then all bulge that way (1 to the left of a to b, -1 to the right), so that no strip
 *  of the land itself is left bare. */
export function frontier(a: Pt, b: Pt, along: Pt[][], out: -1 | 0 | 1 = 0, reach = 9): Pt[] {
  if (a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])) return frontier(b, a, along, out ? (-out as -1 | 1) : 0, reach).reverse();
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < 14) return [a, b];
  for (const l of along) {
    const near = (p: Pt): number => { let k = -1, best = reach; l.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < best) { best = d; k = i; } }); return k; };
    const i = near(a), j = near(b);
    if (i < 0 || j < 0 || i === j) continue;
    const run = i < j ? l.slice(i, j + 1) : l.slice(j, i + 1).reverse();
    const long = run.slice(1).reduce((n, p, k) => n + Math.hypot(p[0] - run[k][0], p[1] - run[k][1]), 0);
    if (long < len * 1.7) return [a, ...run, b];
  }
  const cut = (p: Pt, q: Pt, k: number): Pt[] => {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (d < 11) return [p];
    const off = Math.max(-5, Math.min(5, d * 0.13 * (out ? out * Math.abs(grain(p[0] + q[0], p[1] + q[1], k)) : grain(p[0] + q[0], p[1] + q[1], k))));
    const m: Pt = [(p[0] + q[0]) / 2 - ((q[1] - p[1]) / d) * off, (p[1] + q[1]) / 2 + ((q[0] - p[0]) / d) * off];
    return [...cut(p, m, k + 1), ...cut(m, q, k + 2)];
  };
  return [...cut(a, b, 1), b];
}
/** one name for a side, from whichever end it is read */
const sideKey = (a: Pt, b: Pt): string => { const p = `${a[0].toFixed(1)},${a[1].toFixed(1)}`, q = `${b[0].toFixed(1)},${b[1].toFixed(1)}`; return p < q ? `${p}|${q}` : `${q}|${p}`; };
/** The outlines of the lands, each side drawn as a frontier and the whole as one smooth line through the points. Only a side that
 *  two lands share follows a ridge; any may follow a river. */
export function landPaths(polys: Pt[][], rivers: Pt[][], ridges: Pt[][]): string[] {
  const f = (v: number) => v.toFixed(1), seen = new Map<string, number>();
  for (const poly of polys) poly.forEach((p, i) => { const k = sideKey(p, poly[(i + 1) % poly.length]); seen.set(k, (seen.get(k) ?? 0) + 1); });
  return polys.map((poly) => {
    const turn = poly.reduce((n, p, i) => { const q = poly[(i + 1) % poly.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? -1 : 1;
    const pts: Pt[] = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length];
      if (p[0] === q[0] && p[1] === q[1]) return;
      const shared = (seen.get(sideKey(p, q)) ?? 0) > 1;
      pts.push(...frontier(p, q, shared ? [...rivers, ...ridges] : rivers, shared ? 0 : turn).slice(0, -1));
    });
    const at = (i: number): Pt => pts[(i + pts.length) % pts.length];
    return `M${f(pts[0][0])} ${f(pts[0][1])}${pts.map((p1, i) => { const p0 = at(i - 1), p2 = at(i + 1), p3 = at(i + 2); return `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`; }).join('')}Z`;
  });
}
/** The point a fraction t (0–1) of the way along a line through the points, measured along it. */
export function pointAlong(pts: Pt[], t: number): Pt {
  const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let left = Math.max(0, Math.min(1, t)) * lens.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lens.length; i++) {
    if (left <= lens[i] || i === lens.length - 1) {
      const u = lens[i] ? Math.min(1, left / lens[i]) : 0;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u];
    }
    left -= lens[i];
  }
  return pts[0];
}
/** a small ship under sail, about 13 units across, its keel on the point */
/** A guest-friend's house: a gabled roof over a door, about 9 units across, standing on the point. */
export const HOUSE_D = 'M-4.5 0V-4.4L0 -8L4.5 -4.4V0ZM-1.2 0V-2.6H1.2V0Z';
export const SHIP_D = { hull: 'M-6.5 -1.5H6.5L4.2 2.2H-4.2Z', sail: 'M-0.4 -2.2V-11L5 -3.2Z' };
