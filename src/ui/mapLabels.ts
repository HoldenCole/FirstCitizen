// Where the names go on the maps of one province and of the estates: each takes the first of its places that is clear of every
// mark, of the panels on the frame and of the names before it. A name with no clear place waits for a closer view.
export type Rect = [number, number, number, number]; // x0 y0 x1 y1
export type Anchor = 'start' | 'middle' | 'end';
export interface Row { t: string; fs: number; /** the width of a letter against its height: capitals and spaced lettering run wider */ em?: number }
export interface MapName { id: string; rows: Row[]; at: [number, number, Anchor][]; /** written even where nothing is clear, in its least bad place */ must?: boolean }
export interface Placed { x: number; y: number; anchor: Anchor; boxes: Rect[] }

export const meets = (a: Rect, b: Rect): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const common = (a: Rect, b: Rect): number => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
/** The ground that the rows of a name cover, the first written on the line y. */
export const nameBoxes = (rows: Row[], x: number, y: number, anchor: Anchor): Rect[] => {
  let line = y;
  return rows.map(({ t, fs, em = 0.53 }, i) => {
    if (i) line += fs * 1.15;
    const w = t.length * fs * em, x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
    return [x0, line - fs * 0.8, x0 + w, line + fs * 0.24];
  });
};
/** The places round a mark: beside it on its own side first, then across, under, over and at the corners. */
export function round(x: number, y: number, k: number, rows: Row[], left = false, r = 9): [number, number, Anchor][] {
  const h = rows[0].fs, deep = rows.slice(1).reduce((n, q) => n + q.fs * 1.15, 0), mid = y + 5 * k;
  const side = (l: boolean, yy: number): [number, number, Anchor] => (l ? [x - r * k, yy, 'end'] : [x + r * k, yy, 'start']);
  return [side(left, mid), side(!left, mid), [x, y + r * k + h * 0.85, 'middle'], [x, y - r * k - deep, 'middle'],
    side(left, y - 5 * k - deep), side(left, y + 15 * k), side(!left, y - 5 * k - deep), side(!left, y + 15 * k)];
}
/** Places the names in their order. `taken` is what already stands on the map; the ground of every name written is added to it. */
export function settleNames(names: MapName[], taken: Rect[], inside: Rect): Map<string, Placed> {
  const out = new Map<string, Placed>();
  for (const n of names) {
    const tries = n.at.map(([x, y, anchor]) => ({ x, y, anchor, boxes: nameBoxes(n.rows, x, y, anchor) }))
      .filter((p) => p.boxes.every((b) => b[0] >= inside[0] && b[1] >= inside[1] && b[2] <= inside[2] && b[3] <= inside[3]));
    const cost = (p: Placed): number => p.boxes.reduce((sum, b) => sum + taken.reduce((c, q) => c + common(b, q), 0), 0);
    const best = tries.find((p) => !p.boxes.some((b) => taken.some((q) => meets(b, q)))) ?? (n.must ? tries.sort((a, b) => cost(a) - cost(b))[0] : undefined);
    if (!best) continue;
    out.set(n.id, best);
    taken.push(...best.boxes);
  }
  return out;
}
