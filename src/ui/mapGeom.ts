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
