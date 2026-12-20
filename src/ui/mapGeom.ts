// Small pieces of the map's geometry that need no DOM (and so can be tested): the line a war is drawn along.

/** A war's line from one side's name to the other's: a curve bowed northwards, trimmed clear of both names, and the
 *  point halfway along it where the crossed swords go. Between neighbours whose names nearly touch, the bow is at least
 *  minBow high, so the swords stand clear above the two names instead of on them. */
export function warArc(ax: number, ay: number, bx: number, by: number, trim = 22, minBow = 0): { d: string; mx: number; my: number } {
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, cut = Math.min(trim, len * 0.25);
  const x0 = ax + ux * cut, y0 = ay + uy * cut, x1 = bx - ux * cut, y1 = by - uy * cut;
  const sign = ux >= 0 ? 1 : -1; // the bow always rises (towards smaller y), whichever way the line runs
  const bow = Math.max(len * 0.18, minBow);
  const cx = (x0 + x1) / 2 + uy * bow * sign, cy = (y0 + y1) / 2 - ux * bow * sign;
  return { d: `M${x0.toFixed(1)} ${y0.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`, mx: 0.25 * x0 + 0.5 * cx + 0.25 * x1, my: 0.25 * y0 + 0.5 * cy + 0.25 * y1 };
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
