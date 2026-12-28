// Where the hand and its line may stand (R744): never over an order, a sign, a name or a number. What stands on the screen is measured,
// and out of all the places there are the nearest one is taken that covers none of it; men, ground and sky may be covered, the less the
// better. The hand comes from whichever side of its thing is free, and is drawn smaller where there is little room.
export interface Box { x: number; y: number; w: number; h: number }
export type Way = 'right' | 'left' | 'up' | 'down';
export interface Laid { /** where the finger points, and which way */ tip: { x: number; y: number }; way: Way; /** how large the hand is drawn; 0: there is no room for it */ size: number; say: { x: number; y: number; w: number }; /** what is covered in spite of all, in square pixels */ over: number }

export const LONG = 56, BROAD = 34, SWAY = 5;
const STRICT = '.ftip, .fg-verbs .fg-verb, .fg-tag, .fg-line, .fg-whom, .fg-notes, .fg-me, .fg-go > *, .fg-head > *, .fg-deed, .fg-key, .cq-verbs > *, .cq-odds, .cq-hint, .ws-who, .cq-at, .cq-at span, .cq-line, .cq-staff .linkish, .cq-top > *, .cq-about h2, .cq-about > p, .cq-asked h2, .cq-who, .cq-roster, .cq-end > *, .cq-buy, .cq-band, .cq-levy h2, .cq-shop h2, .cq-shop h3, .cq-shut, .modal-close, .cq-opinion', WEAK = '.fg-at, .cq-fig, .fg-who', LINES = '.cq-about > p, .cq-asked h2, .fg-line, .fg-whom, .cq-line, .cq-hint, .fg-me, .cq-odds, .fg-notes';
const rectOf = (b: DOMRect): Box => ({ x: b.left, y: b.top, w: b.width, h: b.height });
export const shared = (a: Box, b: Box): number => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
/** Only what can be seen of it: a row that is scrolled away, or a town off the map, hides nothing. */
function seen(e: Element): Box | undefined {
  let b: Box; if (e.matches(LINES)) { const r = document.createRange(); r.selectNodeContents(e); b = rectOf(r.getBoundingClientRect()); } else b = rectOf(e.getBoundingClientRect());
  const f = e.closest('.cq-shop, .cq-map, .fg-board'); if (f && f !== e) { const c = f.getBoundingClientRect(), x = Math.max(b.x, c.left), y = Math.max(b.y, c.top); b = { x, y, w: Math.min(b.x + b.w, c.right) - x, h: Math.min(b.y + b.h, c.bottom) - y }; }
  const x = Math.max(0, b.x), y = Math.max(0, b.y); b = { x, y, w: Math.min(innerWidth, b.x + b.w) - x, h: Math.min(innerHeight, b.y + b.h) - y };
  return b.w > 1 && b.h > 1 ? b : undefined;
}
/** What stands on the page that is on top: that which may not be covered, and that which had better not be. */
export function standing(root: ParentNode, target: Element): { strict: Box[]; weak: Box[] } {
  const all = (q: string): Box[] => [...root.querySelectorAll(q)].filter((e) => e.getClientRects().length > 0 && !e.closest('.cq-hand') && (e !== target || q === STRICT)).map(seen).filter((b): b is Box => !!b);
  return { strict: all(STRICT), weak: all(WEAK) };
}
const VEC: Record<Way, [number, number]> = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };
/** the room that a hand takes whose finger is at x, y */
export const handBox = (x: number, y: number, way: Way, size: number): Box => { const l = LONG * size + SWAY, b = BROAD * size, [vx, vy] = VEC[way]; return vx ? { x: vx > 0 ? x - l : x, y: y - b / 2, w: l, h: b } : { x: x - b / 2, y: vy > 0 ? y - l : y, w: b, h: l }; };
const sum = (l: readonly Box[], b: Box): number => l.reduce((n, o) => n + shared(o, b), 0);
const off = (a: Box, b: Box): number => Math.hypot(Math.max(0, a.x - b.x - b.w, b.x - a.x - a.w), Math.max(0, a.y - b.y - b.h, b.y - a.y - a.h));

/** `sizes`: how large the line is at each breadth that it may have, the first is the one it would like. */
export function lay(target: Box, sizes: readonly { w: number; h: number }[], what: { strict: readonly Box[]; weak: readonly Box[] }, view: { w: number; h: number }): Laid {
  const { strict, weak } = what, mid = [target.x + target.w / 2, target.y + target.h / 2]; let hand: { x: number; y: number; way: Way; size: number; cost: number } | undefined;
  for (const size of [1, 0.8, 0.62, 0.5]) {
    for (const way of ['down', 'right', 'left', 'up'] as const) for (const part of [0.5, 0.25, 0.75, 0.1]) for (const into of [-3, 6, 14]) {
      const [vx, vy] = VEC[way], x = vx ? (vx > 0 ? target.x + into : target.x + target.w - into) : target.x + target.w * part, y = vy ? (vy > 0 ? target.y + into : target.y + target.h - into) : target.y + target.h * part, b = handBox(x, y, way, size);
      if (b.x < 2 || b.y < 2 || b.x + b.w > view.w - 2 || b.y + b.h > view.h - 2 || sum(strict, b) > 2) continue;
      const cost = sum(weak, b) * 0.004 + Math.abs(part - 0.5) * 24 + (into > 0 ? into : 0) + (way === 'up' ? 6 : 0); if (!hand || cost < hand.cost) hand = { x, y, way, size, cost };
    }
    if (hand) break;
  }
  const own = hand ? handBox(hand.x, hand.y, hand.way, hand.size) : undefined, from = own ?? target, no = own ? [...strict, own] : strict; let best: { x: number; y: number; w: number; over: number; cost: number } | undefined;
  sizes.forEach(({ w, h }, k) => {
    for (let y = 4; y <= view.h - h - 4; y += 7) for (let x = 8; x <= view.w - w - 8; x += 9) {
      const b = { x: x - 3, y: y - 2, w: w + 6, h: h + 4 }, near = off(b, from) + Math.abs(x + w / 2 - mid[0]) * 0.12 + k * 26; if (best && near >= best.cost) continue;
      const over = sum(no, b), cost = near + over * 3 + sum(weak, b) * 0.004; if (!best || cost < best.cost) best = { x, y, w, over, cost };
    }
  });
  const say = best ?? { x: 8, y: 4, w: sizes[0].w, over: 0 };
  return { tip: hand ? { x: hand.x, y: hand.y } : { x: mid[0], y: mid[1] }, way: hand?.way ?? 'down', size: hand?.size ?? 0, say: { x: say.x, y: say.y, w: say.w }, over: say.over };
}
