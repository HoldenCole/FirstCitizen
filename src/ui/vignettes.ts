import type { PlaceId } from './placeArt';
// Carved panels for the scenes that have nobody in them. Each event's emoji becomes a small Roman relief: a stone slab
// with a raised moulding round a sunken field, and in the field one motif in low relief, drawn as the coins are drawn
// (coinSvg.ts): closed outlines in ink, faces lit from the top left, a soft shadow falling to the bottom right, and the
// paint the Romans put on their marble (gold, oxblood, a little terracotta) used sparingly. The eagle becomes the
// labarum once Constantine has seen his sign (312), and the laurel becomes the pearl diadem when he takes it (324); a cross
// before there are Christians (AD 30) is a crucifixion, and shows the chains.
// Pure functions of the emoji and the year: no randomness, so a scene's picture never changes by itself.

const INK = '#3f2a14';
const VW = 320;
const VH = 110;
const CX = 160;

// ——— geometry: paths in absolute commands, which can be moved, turned and mirrored point by point ———

type Pt = [number, number];
type Tf = (p: Pt) => Pt;

const n = (v: number): string => {
  const r = Math.round(v * 100) / 100;
  return Object.is(r, -0) ? '0' : String(r);
};

/** apply a point transform to a path written in absolute M L C Q S T H V A Z commands (arcs only under similarity) */
function tp(d: string, f: Tf): string {
  const tk = d.match(/[MLCQSTHVZA]|-?(?:\d+\.?\d*|\.\d+)/gi) ?? [];
  const out: string[] = [];
  let i = 0;
  let cmd = 'M';
  let x = 0;
  let y = 0;
  const pt = (): string => {
    x = Number(tk[i++]);
    y = Number(tk[i++]);
    const [a, b] = f([x, y]);
    return `${n(a)} ${n(b)}`;
  };
  while (i < tk.length) {
    if (/^[a-z]$/i.test(tk[i])) {
      cmd = tk[i++].toUpperCase();
      if (cmd === 'Z') out.push('Z');
      continue;
    }
    switch (cmd) {
      case 'M': out.push(`M ${pt()}`); cmd = 'L'; break;
      case 'L': case 'T': out.push(`${cmd} ${pt()}`); break;
      case 'H': { x = Number(tk[i++]); const [a, b] = f([x, y]); out.push(`L ${n(a)} ${n(b)}`); break; }
      case 'V': { y = Number(tk[i++]); const [a, b] = f([x, y]); out.push(`L ${n(a)} ${n(b)}`); break; }
      case 'C': out.push(`C ${pt()} ${pt()} ${pt()}`); break;
      case 'Q': case 'S': out.push(`${cmd} ${pt()} ${pt()}`); break;
      case 'A': {
        // radii scale with the transform (a mirror reverses the sweep)
        const [rx, ry, turn, large, sweep] = [0, 1, 2, 3, 4].map(() => Number(tk[i++]));
        const [ox, oy] = f([x, y]);
        const [ux, uy] = f([x + 1, y]);
        const [vx, vy] = f([x, y + 1]);
        const det = (ux - ox) * (vy - oy) - (uy - oy) * (vx - ox);
        const k = Math.sqrt(Math.abs(det));
        out.push(`A ${n(rx * k)} ${n(ry * k)} ${n(turn)} ${large} ${det < 0 ? 1 - sweep : sweep} ${pt()}`);
        break;
      }
      default: i++;
    }
  }
  return out.join(' ');
}

const move = (dx: number, dy: number): Tf => ([x, y]) => [x + dx, y + dy];
const rot = (deg: number, ox = 0, oy = 0): Tf => {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return ([x, y]) => [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c];
};
const scale = (sx: number, sy = sx, ox = 0, oy = 0): Tf => ([x, y]) => [ox + (x - ox) * sx, oy + (y - oy) * sy];
/** the left half drawn again on the right: mirrored about the panel's centre line */
const mirror = (ax = CX): Tf => ([x, y]) => [2 * ax - x, y];
const chain = (...fs: Tf[]): Tf => (p) => fs.reduce((q, f) => f(q), p);
const place = (d: string, deg: number, x: number, y: number): string => tp(d, chain(rot(deg), move(x, y)));
const both = (d: string): string => `${d} ${tp(d, mirror())}`;
/** a motif drawn larger (and moved), its lines and shadows keeping their weight */
const zoom = (k: number, markup: string, cy = 55, dy = 0): string =>
  markup.replace(/ d="([^"]*)"/g, (_, d: string) => ` d="${tp(d, chain(scale(k, k, CX, cy), move(0, dy)))}"`);

const KAPPA = 0.5523;
function ell(cx: number, cy: number, rx: number, ry: number): string {
  const kx = rx * KAPPA;
  const ky = ry * KAPPA;
  return `M ${n(cx - rx)} ${n(cy)} C ${n(cx - rx)} ${n(cy - ky)} ${n(cx - kx)} ${n(cy - ry)} ${n(cx)} ${n(cy - ry)}`
    + ` C ${n(cx + kx)} ${n(cy - ry)} ${n(cx + rx)} ${n(cy - ky)} ${n(cx + rx)} ${n(cy)}`
    + ` C ${n(cx + rx)} ${n(cy + ky)} ${n(cx + kx)} ${n(cy + ry)} ${n(cx)} ${n(cy + ry)}`
    + ` C ${n(cx - kx)} ${n(cy + ry)} ${n(cx - rx)} ${n(cy + ky)} ${n(cx - rx)} ${n(cy)} Z`;
}
const circ = (cx: number, cy: number, r: number): string => ell(cx, cy, r, r);
const rect = (x: number, y: number, w: number, h: number): string => `M ${n(x)} ${n(y)} H ${n(x + w)} V ${n(y + h)} H ${n(x)} Z`;
function rrect(x: number, y: number, w: number, h: number, r: number): string {
  const [a, b, c, d] = [x + r, x + w - r, y + r, y + h - r].map(n);
  return `M ${a} ${n(y)} H ${b} Q ${n(x + w)} ${n(y)} ${n(x + w)} ${c} V ${d} Q ${n(x + w)} ${n(y + h)} ${b} ${n(y + h)}`
    + ` H ${a} Q ${n(x)} ${n(y + h)} ${n(x)} ${d} V ${c} Q ${n(x)} ${n(y)} ${a} ${n(y)} Z`;
}
const poly = (...p: number[]): string => {
  const pts: string[] = [];
  for (let i = 0; i + 1 < p.length; i += 2) pts.push(`${n(p[i])} ${n(p[i + 1])}`);
  return `M ${pts.join(' L ')} Z`;
};
/** a leaf (or petal, or feather) from the origin along +x */
const leaf = (len: number, wid = len * 0.3): string =>
  `M 0 0 C ${n(len * 0.28)} ${n(-wid)} ${n(len * 0.72)} ${n(-wid * 0.8)} ${n(len)} 0 C ${n(len * 0.72)} ${n(wid * 0.8)} ${n(len * 0.28)} ${n(wid)} 0 0 Z`;
/** an n-rayed star, as on the coins */
function star(cx: number, cy: number, r: number, rays = 8, inner = 0.42): string {
  const p: number[] = [];
  for (let i = 0; i < rays * 2; i++) {
    const a = (i * Math.PI) / rays - Math.PI / 2;
    const rr = i % 2 ? r * inner : r;
    p.push(cx + rr * Math.cos(a), cy + rr * Math.sin(a));
  }
  return poly(...p);
}
/** a point and the direction of travel on a quadratic curve */
function onQuad(p0: Pt, p1: Pt, p2: Pt, t: number): { x: number; y: number; deg: number } {
  const u = 1 - t;
  const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
  const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
  const dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
  const dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
  return { x, y, deg: (Math.atan2(dy, dx) * 180) / Math.PI };
}

// ——— paint ———

/** the fills, as gradients lit from the top left (VG- becomes the panel's own id prefix) */
const F = {
  stone: 'url(#VG-s)', dark: 'url(#VG-sd)', pale: 'url(#VG-p)', gold: 'url(#VG-g)', blood: 'url(#VG-o)',
  clay: 'url(#VG-c)', wood: 'url(#VG-w)', flame: 'url(#VG-fl)', core: 'url(#VG-fc)', shield: 'url(#VG-oc)',
};
/** flat colours for strokes drawn as rods (a gradient cannot follow a straight line) */
const SOLID = { stone: '#ebdfc1', dark: '#c9b386', gold: '#d2a845', blood: '#93251a', wood: '#9d7845' };

interface Part {
  d: string;
  /** fill, or for a rod its colour */
  f?: string;
  /** outline width */
  w?: number;
  /** cast no shadow */
  flat?: boolean;
  /** a ring or a pierced shape */
  eo?: boolean;
  /** drawn as a thick outlined stroke of this width */
  rod?: number;
  op?: number;
}

/**
 * Raised parts on one plane: their soft shadows first, then the parts themselves, each with its ink outline.
 * A later call stands in front of an earlier one and shades it.
 */
function relief(parts: Part[], o: { w?: number; sh?: number; off?: number } = {}): string {
  const w0 = o.w ?? 1.4;
  const off = o.off ?? 1.8;
  const shade = parts.filter((p) => !p.flat).map((p) => p.rod
    ? `<path d="${p.d}" fill="none" stroke="#3a2810" stroke-width="${n(p.rod + 2 * (p.w ?? w0))}" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<path d="${p.d}"${p.eo ? ' fill-rule="evenodd"' : ''}/>`).join('');
  const body = parts.map((p) => {
    const w = p.w ?? w0;
    const op = p.op != null ? ` opacity="${p.op}"` : '';
    if (p.rod) {
      return `<path d="${p.d}" fill="none" stroke="${INK}" stroke-width="${n(p.rod + 2 * w)}" stroke-linecap="round" stroke-linejoin="round"${op}/>`
        + `<path d="${p.d}" fill="none" stroke="${p.f ?? SOLID.stone}" stroke-width="${n(p.rod)}" stroke-linecap="round" stroke-linejoin="round"${op}/>`;
    }
    return `<path d="${p.d}" fill="${p.f ?? F.stone}"${p.eo ? ' fill-rule="evenodd"' : ''}${w > 0 ? ` stroke="${INK}" stroke-width="${n(w)}" stroke-linejoin="round"` : ''}${op}/>`;
  }).join('');
  return (shade ? `<g transform="translate(${n(off)} ${n(off * 1.1)})" fill="#3a2810" opacity="${o.sh ?? 0.36}" filter="url(#VG-soft)">${shade}</g>` : '') + body;
}
/** lines cut into the stone */
const cut = (d: string, w = 0.95, op = 1, ink = INK): string =>
  d ? `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ''}/>` : '';
/** the light catching an edge */
const glint = (d: string, w = 1, op = 0.8): string =>
  `<path d="${d}" fill="none" stroke="#fffbef" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
/** a hole or a painted dot, flat */
const dot = (d: string, f = INK, op = 1): string => `<path d="${d}" fill="${f}"${op < 1 ? ` opacity="${op}"` : ''}/>`;

// ——— the panel: a slab, its chamfered edge, a sunk channel, a raised fillet, and the field ———

function bevel(a: number, b: number, light: string, dark: string): string {
  const top = `M ${a} ${a} L ${VW - a} ${a} L ${VW - b} ${b} L ${b} ${b} Z`;
  const left = `M ${a} ${a} L ${b} ${b} L ${b} ${VH - b} L ${a} ${VH - a} Z`;
  const bottom = `M ${a} ${VH - a} L ${b} ${VH - b} L ${VW - b} ${VH - b} L ${VW - a} ${VH - a} Z`;
  const right = `M ${VW - a} ${a} L ${VW - a} ${VH - a} L ${VW - b} ${VH - b} L ${VW - b} ${b} Z`;
  return `<path d="${top} ${left}" fill="${light}"/><path d="${bottom} ${right}" fill="${dark}"/>`;
}
const box = (a: number): string => rect(a, a, VW - 2 * a, VH - 2 * a);

function panel(): string {
  const LIGHT = 'rgba(255,251,238,0.8)';
  const DARK = 'rgba(96,66,28,0.42)';
  const DEEP = 'rgba(70,46,18,0.5)';
  return `<rect x="0.6" y="0.6" width="318.8" height="108.8" rx="2.2" fill="url(#VG-slab)"/>`
    + bevel(0.6, 3.4, LIGHT, DARK)
    + `<path d="${box(6.2)}" fill="url(#VG-chan)"/>` + bevel(6.2, 7.8, DARK, LIGHT)
    + `<path d="${box(9.6)}" fill="url(#VG-slab)"/>` + bevel(9.6, 11.2, LIGHT, DARK)
    + `<path d="${box(12.8)}" fill="url(#VG-field)"/>` + bevel(12.8, 15, DEEP, LIGHT)
    + `<rect x="0.6" y="0.6" width="318.8" height="108.8" rx="2.2" fill="#000" filter="url(#VG-grain)" opacity="0.3"/>`
    + `<path d="${box(6.2)} ${box(12.8)}" fill="none" stroke="${INK}" stroke-width="0.8" opacity="0.55"/>`
    + `<rect x="0.6" y="0.6" width="318.8" height="108.8" rx="2.2" fill="none" stroke="${INK}" stroke-width="1.2"/>`;
}

function defs(): string {
  const lg = (id: string, stops: [number, string][], x1 = 0.12, y1 = 0, x2 = 0.86, y2 = 1): string =>
    `<linearGradient id="VG-${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  return '<defs>'
    + lg('slab', [[0, '#f5eed9'], [0.5, '#e6d8b5'], [1, '#cfba8d']], 0, 0, 1, 1)
    + lg('chan', [[0, '#d6c59c'], [1, '#bfa878']], 0, 0, 1, 1)
    + lg('field', [[0, '#e0d0aa'], [1, '#c8b285']], 0, 0, 1, 1)
    + lg('s', [[0, '#fdf8ec'], [0.5, '#ebdfc1'], [1, '#c6ae80']])
    + lg('sd', [[0, '#e6d8b6'], [0.55, '#cbb589'], [1, '#a1895b']])
    + lg('p', [[0, '#ffffff'], [0.5, '#f1ebde'], [1, '#c9bda3']])
    + lg('g', [[0, '#f8e7a8'], [0.5, '#d0a645'], [1, '#8a6417']])
    + lg('o', [[0, '#c85a4a'], [0.55, '#8c1c13'], [1, '#5a0f09']])
    + lg('c', [[0, '#ebb383'], [0.55, '#c06f40'], [1, '#7e3a1b']])
    + lg('w', [[0, '#d2b07a'], [0.55, '#9f7a46'], [1, '#664624']])
    + lg('fl', [[0, '#fadd76'], [0.55, '#ed902f'], [1, '#b3381b']], 0, 0, 0, 1)
    + lg('fc', [[0, '#fff9dc'], [1, '#f8d468']], 0, 0, 0, 1)
    + lg('oc', [[0, '#6e140d'], [0.28, '#c2493a'], [0.6, '#8c1c13'], [1, '#4f0d08']], 0, 0, 1, 0)
    + `<filter id="VG-soft" x="0" y="0" width="${VW}" height="${VH}" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="0.9"/></filter>`
    // the grain of the stone: a fixed noise (the same seed every time), faint
    + `<filter id="VG-grain" x="0" y="0" width="${VW}" height="${VH}" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency="0.9 0.6" numOctaves="2" seed="7"/>`
    + `<feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.2  0 0 0 0 0.08  0 0 0 -1.6 1.05"/><feComposite in2="SourceGraphic" operator="in"/></filter>`
    + '</defs>';
}

// ——— ornaments for the ends of the panel ———

/** an eight-petalled rosette with a gilt button */
function rosette(cx: number, cy: number, r: number): string {
  const petals = Array.from({ length: 8 }, (_, i) => place(leaf(r, r * 0.42), i * 45 + 22.5, cx, cy)).join(' ');
  const inner = Array.from({ length: 8 }, (_, i) => place(leaf(r * 0.62, r * 0.2), i * 45, cx, cy)).join(' ');
  return relief([{ d: petals }, { d: inner, f: F.dark, w: 0.85, flat: true }, { d: circ(cx, cy, r * 0.27), f: F.gold, w: 1.05 }], { w: 1.2 });
}
const rosettes = (r = 12.5, x = 50, y = 55): string => rosette(x, y, r) + rosette(VW - x, y, r);

/** a sprig of laurel (or myrtle): a bending stem with paired leaves and berries at its foot */
function sprig(p0: Pt, p2: Pt, bend: number, o: { leaf?: number; count?: number; fill?: string; berries?: boolean } = {}): string {
  const mx = (p0[0] + p2[0]) / 2;
  const my = (p0[1] + p2[1]) / 2;
  const len = Math.hypot(p2[0] - p0[0], p2[1] - p0[1]);
  const p1: Pt = [mx + ((p0[1] - p2[1]) / len) * bend, my + ((p2[0] - p0[0]) / len) * bend];
  const count = o.count ?? 6;
  const L = o.leaf ?? 12.5;
  const leaves: string[] = [];
  const ribs: string[] = [];
  for (let i = 0; i < count; i++) {
    const t = 0.14 + (i * 0.8) / count;
    const q = onQuad(p0, p1, p2, t);
    const side = i % 2 ? 1 : -1;
    const ll = L * (1 - 0.3 * t);
    leaves.push(place(leaf(ll), q.deg + side * 40, q.x, q.y));
    ribs.push(place(`M ${n(ll * 0.15)} 0 L ${n(ll * 0.78)} 0`, q.deg + side * 40, q.x, q.y));
  }
  const tip = onQuad(p0, p1, p2, 1);
  leaves.push(place(leaf(L * 0.75), tip.deg, tip.x, tip.y));
  const stem = `M ${n(p0[0])} ${n(p0[1])} Q ${n(p1[0])} ${n(p1[1])} ${n(tip.x)} ${n(tip.y)}`;
  const berries = o.berries === false ? [] : [0.1, 0.22].map((t, i) => {
    const q = onQuad(p0, p1, p2, t);
    return circ(q.x + (i ? 1.5 : -1.5), q.y + (i ? -3.4 : 3.4), 1.9);
  });
  return relief([{ d: stem, rod: 1.6, f: SOLID.dark, w: 0.65 }, { d: leaves.join(' '), f: o.fill ?? F.stone }, ...berries.map((d) => ({ d, f: F.gold, w: 0.8 }))], { w: 1.15, sh: 0.32 })
    + cut(ribs.join(' '), 0.65, 0.8);
}
/** a pair of sprigs reaching out from the motif towards the ends of the panel */
const sprigs = (inner = 104, outer = 30, y = 60, o: { leaf?: number; count?: number; fill?: string; berries?: boolean } = {}): string =>
  sprig([inner, y + 4], [outer, y - 8], 7, o) + sprig([VW - inner, y + 4], [VW - outer, y - 8], -7, o);

/** a swag of leaves hung from two nails, its ribbons falling at the ends */
function festoon(xa: number, xb: number, y: number, sag: number): string {
  const p0: Pt = [xa, y];
  const p2: Pt = [xb, y];
  const p1: Pt = [(xa + xb) / 2, y + sag * 2];
  const leaves: string[] = [];
  const N = 15;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const q = onQuad(p0, p1, p2, t);
    const fat = Math.sin(Math.PI * t);
    const ll = 5 + 5.5 * fat;
    // bound from both ends towards the middle, as real garlands are
    const dir = t < 0.5 ? q.deg : q.deg + 180;
    for (const side of [-1, 1]) leaves.push(place(leaf(ll), dir + side * 50, q.x + side * 0.6, q.y + side * fat * 1.6));
  }
  const mid = onQuad(p0, p1, p2, 0.5);
  const fruit = [circ(mid.x - 3, mid.y + 3.6, 2.3), circ(mid.x + 2.4, mid.y + 4.4, 2.3), circ(mid.x - 0.2, mid.y + 7.2, 2.1)].join(' ');
  const ribbon = (x: number, s: number): string => `M ${n(x)} ${n(y)} C ${n(x + s * 3)} ${n(y + 6)} ${n(x - s * 3)} ${n(y + 11)} ${n(x + s * 1.5)} ${n(y + 18)}`;
  return relief([
    { d: ribbon(xa, -1), rod: 2.2, f: SOLID.blood, w: 0.6 }, { d: ribbon(xb, 1), rod: 2.2, f: SOLID.blood, w: 0.6 },
    { d: leaves.join(' '), w: 0.9 }, { d: fruit, f: F.gold, w: 0.8 },
    { d: circ(xa, y, 2.2), f: F.gold, w: 0.8 }, { d: circ(xb, y, 2.2), f: F.gold, w: 0.8 },
  ], { w: 1, sh: 0.3 });
}
const festoons = (): string => festoon(26, 92, 24, 13) + festoon(VW - 92, VW - 26, 24, 13);

/** a vine tendril with its leaf and a hanging bunch of grapes */
function vine(side: 1 | -1, x0: number): string {
  const X = (x: number): number => (side === 1 ? x : VW - x);
  const stem = `M ${n(X(x0))} 70 C ${n(X(x0 - 18))} 76, ${n(X(x0 - 30))} 58, ${n(X(x0 - 48))} 62 C ${n(X(x0 - 58))} 64, ${n(X(x0 - 62))} 54, ${n(X(x0 - 56))} 50 C ${n(X(x0 - 52))} 47.5, ${n(X(x0 - 48))} 51, ${n(X(x0 - 51))} 53`;
  const leafD = 'M 0 0 C -3 -2 -8 -1.6 -10.5 -5.6 C -7.4 -6.8 -6.4 -10 -7.4 -13.4 C -3.4 -12.4 -1.2 -14.6 0 -18 C 1.2 -14.6 3.4 -12.4 7.4 -13.4 C 6.4 -10 7.4 -6.8 10.5 -5.6 C 8 -1.6 3 -2 0 0 Z';
  const vl = tp(leafD, chain(rot(side * -18), move(X(x0 - 24), 64)));
  const veins = tp('M 0 -1 L 0 -14 M 0 -3 L -7 -9 M 0 -3 L 7 -9', chain(rot(side * -18), move(X(x0 - 24), 64)));
  const gx = X(x0 - 38);
  const rows = [[4, 0], [3, 1], [3, 0], [2, 1], [1, 0]];
  const grapes: string[] = [];
  rows.forEach(([k, off], r) => {
    for (let j = 0; j < k; j++) grapes.push(circ(gx + (j - (k - 1) / 2) * 4.6 + off * 0.4, 70 + r * 4.1, 2.5));
  });
  return relief([{ d: stem, rod: 1.4, f: SOLID.dark, w: 0.6 }, { d: vl, w: 1 }], { w: 1, sh: 0.3 })
    + cut(veins, 0.6, 0.8)
    + relief([{ d: `M ${n(gx)} 66 L ${n(gx)} 69`, rod: 1, f: SOLID.dark, w: 0.5 }, { d: grapes.join(' '), f: F.blood, w: 0.8 }], { sh: 0.3 });
}
const vines = (x0 = 104): string => vine(1, x0) + vine(-1, x0);

/** stars of eight rays scattered over the field */
const stars = (pts: number[][]): string => relief(pts.map(([x, y, r]) => ({ d: star(x, y, r), f: F.gold, w: 0.9 })), { sh: 0.3 });

// ——— a few shapes several motifs share ———

/** a laurel wreath: two branches rising from the tie at the bottom to meet at the top */
function wreath(cx: number, cy: number, r: number, leafLen: number, count: number): { leaves: string; ribs: string; stems: string } {
  const leaves: string[] = [];
  const ribs: string[] = [];
  const stems: string[] = [];
  for (const side of [-1, 1]) {
    const a0 = 90 - side * 16;
    const a1 = 270 + side * 9 - (side === 1 ? 360 : 0);
    const steps = 24;
    const arc: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const a = ((a0 + ((a1 - a0) * i) / steps) * Math.PI) / 180;
      arc.push(`${i ? 'L' : 'M'} ${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))}`);
    }
    stems.push(arc.join(' '));
    for (let i = 0; i < count; i++) {
      const t = (i + 0.3) / count;
      const deg = a0 + (a1 - a0) * t;
      const a = (deg * Math.PI) / 180;
      const out = i % 2 ? 1 : -1;
      const bx = cx + (r + out * 1.2) * Math.cos(a);
      const by = cy + (r + out * 1.2) * Math.sin(a);
      // the direction of growth along the branch, leaning out or in
      const tx = -Math.sin(a) * (a1 > a0 ? 1 : -1);
      const ty = Math.cos(a) * (a1 > a0 ? 1 : -1);
      const lean = 0.55;
      const dx = tx + Math.cos(a) * out * lean;
      const dy = ty + Math.sin(a) * out * lean;
      const ld = (Math.atan2(dy, dx) * 180) / Math.PI;
      const ll = leafLen * (1 - 0.18 * t);
      leaves.push(place(leaf(ll, ll * 0.34), ld, bx, by));
      ribs.push(place(`M ${n(ll * 0.15)} 0 L ${n(ll * 0.8)} 0`, ld, bx, by));
    }
  }
  return { leaves: leaves.join(' '), ribs: ribs.join(' '), stems: stems.join(' ') };
}

/** fluttering ties, out to either side from a knot */
function ties(x: number, y: number, reach: number, drop: number, f = SOLID.blood): string {
  const band = (s: number): string => {
    const X = (k: number): string => n(x + s * reach * k);
    return `M ${n(x + s * 3)} ${n(y)} C ${X(0.22)} ${n(y + drop)} ${X(0.36)} ${n(y - drop * 0.5)} ${X(0.56)} ${n(y + drop * 0.3)}`
      + ` C ${X(0.7)} ${n(y + drop * 0.8)} ${X(0.84)} ${n(y - drop * 0.2)} ${X(1)} ${n(y + drop * 0.45)}`;
  };
  const tail = (s: number): string => {
    const ex = x + s * reach;
    const ey = y + drop * 0.45;
    return poly(ex - s * 1, ey - 3.2, ex + s * 6, ey - 4.6, ex + s * 3.4, ey + 0.2, ex + s * 6.4, ey + 4.6, ex - s * 1, ey + 3.2);
  };
  return relief([
    { d: band(-1), rod: 3.6, f, w: 0.9 }, { d: band(1), rod: 3.6, f, w: 0.9 },
    { d: tail(-1), f: F.blood, w: 0.9 }, { d: tail(1), f: F.blood, w: 0.9 },
    { d: ell(x, y, 4.4, 3.4), f: F.blood, w: 1 },
  ], { sh: 0.3 });
}

/** a cube seen from above and to the left, its pips cut into the faces */
function die(cx: number, cy: number, a: number, pips: [number[][], number[][], number[][]]): string {
  const h = a * 0.866;
  const top = poly(cx - h, cy - a / 2, cx, cy - a, cx + h, cy - a / 2, cx, cy);
  const left = poly(cx - h, cy - a / 2, cx, cy, cx, cy + a, cx - h, cy + a / 2);
  const right = poly(cx, cy, cx + h, cy - a / 2, cx + h, cy + a / 2, cx, cy + a);
  // each face as an affine frame: origin, u, v
  const faces: [Pt, Pt, Pt][] = [
    [[cx - h, cy - a / 2], [h, -a / 2], [h, a / 2]],
    [[cx - h, cy - a / 2], [h, a / 2], [0, a]],
    [[cx, cy], [h, -a / 2], [0, a]],
  ];
  const holes = faces.map(([o, u, v], i) => pips[i].map(([pu, pv]) => tp(circ(pu, pv, 0.1), ([x, y]) => [o[0] + x * u[0] + y * v[0], o[1] + x * u[1] + y * v[1]])).join(' ')).join(' ');
  return relief([{ d: top, f: F.pale }, { d: left, f: F.stone }, { d: right, f: F.dark }], { w: 1.3 })
    + glint(`M ${n(cx - h + 2)} ${n(cy - a / 2 + 0.4)} L ${n(cx - 0.4)} ${n(cy - a + 1.6)}`, 0.9, 0.9)
    + dot(holes, INK, 0.85);
}
const PIPS = {
  one: [[0.5, 0.5]], two: [[0.27, 0.27], [0.73, 0.73]], three: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]],
  four: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]], five: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]],
  six: [[0.27, 0.22], [0.27, 0.5], [0.27, 0.78], [0.73, 0.22], [0.73, 0.5], [0.73, 0.78]],
};

/** a profile head facing right, from the coins (coinSvg.ts headPath, a man of middling nose and chin) */
const HEAD = 'M 40 79 C 39.4 71 37.6 64.5 36.4 58.5 C 33 50 32.6 37.5 37.6 29.8 C 43 21.6 54 18.6 61.2 22.6 C 65 25.6 67 30 67.2 34.8 C 67.3 36.8 66.4 38 66.9 39.4 C 68.2 42.6 71.4 45.6 71.8 47.8 C 71 49 69.2 49.6 67.6 50 C 68.4 51.6 68.7 52.6 67.9 53.6 C 67.1 54.1 66.7 54.4 67.3 55.1 C 67.8 56.1 67.5 57.1 66.7 57.7 C 66.6 59.4 67 61.6 65.2 63.1 C 63.2 64.8 60.4 65 58.4 64.7 C 59 69 59.6 74 60 79 Z';
const HAIR = 'M 37.2 56.4 C 33.4 48.4 33 37.2 37.8 29.6 C 43 21.6 54.2 18.6 61.4 22.6 C 63.6 24 64.4 26.2 63.4 28.2 C 60.6 27.6 58.6 29 57.4 31.2 C 56 34 54.6 36.6 52.4 38.4 C 49.4 40.2 46.4 41.6 45.2 45.6 C 44.4 48 44.2 50 44 52 C 41.8 53 39.4 54.6 37.2 56.4 Z';

// ——— the motifs ———

/** 📜 a book-roll half unrolled, its columns of writing, a stylus laid across it */
function scroll(): string {
  const sheet = 'M 99 30.5 C 128 27.5 192 33.5 221 29.5 L 221 80.5 C 192 84.5 128 78.5 99 81.5 Z';
  const roll = (x: number): string => `M ${x - 6.5} 28.5 C ${x - 6.5} 25.6 ${x + 6.5} 25.6 ${x + 6.5} 28.5 L ${x + 6.5} 82.5 C ${x + 6.5} 85.4 ${x - 6.5} 85.4 ${x - 6.5} 82.5 Z`;
  const rows = [39, 45, 51, 57, 63, 69, 75];
  let text = '';
  [[108, 154], [166, 212]].forEach(([a, b], c) => rows.forEach((y, r) => {
    const end = r === rows.length - 1 ? a + (b - a) * (c ? 0.4 : 0.62) : b - ((r * 7 + c * 3) % 9);
    text += `<path d="M ${a} ${y} L ${n(end)} ${y}" stroke="${INK}" stroke-width="1.6" stroke-dasharray="7 2 4 2 10 2 5 2" stroke-dashoffset="${(r * 5 + c * 3) % 13}" opacity="0.5"/>`;
  }));
  const stylus = place('M 0 0 L 9 -1.5 L 56 -1.7 L 58 -3 L 67 -3.2 L 67 3.2 L 58 3 L 56 1.7 L 9 1.5 Z', -17, 148, 88);
  const ring = place('M 52 -1.7 L 52 1.7', -17, 148, 88);
  return rosettes(11.5, 48)
    + zoom(1.05, relief([{ d: sheet }])
    + text
    + cut('M 99 30.5 C 128 27.5 192 33.5 221 29.5', 0.8, 0.5)
    + relief([
      { d: roll(93) }, { d: roll(227) },
      { d: circ(93, 23.6, 2.8), f: F.gold, w: 1 }, { d: circ(93, 87.4, 2.8), f: F.gold, w: 1 },
      { d: circ(227, 23.6, 2.8), f: F.gold, w: 1 }, { d: circ(227, 87.4, 2.8), f: F.gold, w: 1 },
    ])
    + cut('M 86.5 28.5 C 86.5 31.4 99.5 31.4 99.5 28.5 M 220.5 28.5 C 220.5 31.4 233.5 31.4 233.5 28.5 M 89.5 36 L 89.5 78 M 223.5 36 L 223.5 78', 0.8, 0.7)
    + relief([{ d: stylus, f: F.gold, w: 1.1 }])
    + cut(ring, 0.8), 55.5);
}

/** 🏛 a temple front: steps, six columns, the pediment with a shield in it */
function temple(): string {
  const xs = [0, 1, 2, 3, 4, 5].map((i) => 112 + i * 19.2);
  const shafts = xs.map((x) => rect(x - 4, 46.5, 8, 29)).join(' ');
  const caps = xs.map((x) => `${rect(x - 6.2, 43.4, 12.4, 3.1)} ${poly(x - 4.6, 46.5, x + 4.6, 46.5, x + 3.6, 48, x - 3.6, 48)}`).join(' ');
  const bases = xs.map((x) => rect(x - 5.6, 74.6, 11.2, 2.4)).join(' ');
  const flutes = xs.map((x) => `M ${n(x - 1.6)} 49 L ${n(x - 1.6)} 74 M ${n(x + 1.6)} 49 L ${n(x + 1.6)} 74`).join(' ');
  return festoons()
    + relief([{ d: rect(104, 43, 112, 34), f: F.dark, w: 1.1 }], { sh: 0.2 })
    + dot(rect(155.4, 55, 9.2, 22), INK, 0.45)
    + relief([
      { d: rect(96, 86.4, 128, 4.6) }, { d: rect(100, 81.8, 120, 4.6) }, { d: rect(104, 77, 112, 4.8) },
      { d: shafts }, { d: bases, w: 1.1 }, { d: caps, w: 1.1 },
      { d: rect(102, 37.4, 116, 6) }, { d: rect(98.5, 34.4, 123, 3.2), w: 1.1 },
      { d: poly(98.5, 34.4, 160, 19.6, 221.5, 34.4) },
    ])
    + relief([{ d: poly(110, 32.6, 160, 23, 210, 32.6), f: F.dark, w: 0.9 }], { sh: 0.15 })
    + relief([
      { d: circ(160, 28.6, 3.4), f: F.gold, w: 1 },
      { d: place(leaf(6, 2.4), -90, 160, 20), f: F.gold, w: 0.9 },
      { d: place(leaf(5, 2), -150, 100, 34), f: F.gold, w: 0.9 }, { d: place(leaf(5, 2), -30, 220, 34), f: F.gold, w: 0.9 },
    ], { sh: 0.3 })
    + cut(`${flutes} M 102 40.4 L 218 40.4`, 0.75, 0.75);
}

/** ⚖ the scales of justice hung over the curule chair of the praetor's tribunal */
function scales(): string {
  const pan = (x: number): string => `M ${x - 13.5} 57 L ${x + 13.5} 57 C ${x + 12} 63.6 ${x - 12} 63.6 ${x - 13.5} 57 Z`;
  const cords = (x: number): string => `M ${x} 33.4 L ${x - 12.5} 57 M ${x} 33.4 L ${x + 12.5} 57 M ${x} 33.4 L ${x} 57`;
  const legs = 'M 138 69 C 140 80 158 86 180 89 M 182 69 C 180 80 162 86 140 89';
  return rosettes(11.5, 48)
    // the chair: a cushioned seat on crossed, curving legs
    + relief([
      { d: legs, rod: 3.6, f: SOLID.stone },
      { d: rrect(132, 88, 14, 3.4, 1.4), w: 1.1 }, { d: rrect(174, 88, 14, 3.4, 1.4), w: 1.1 },
      { d: 'M 134.5 64.6 C 136 60.4 184 60.4 185.5 64.6 Z', f: F.blood, w: 1.2 },
      { d: rrect(130, 64.4, 60, 5, 1.6) },
    ])
    + dot(circ(160, 79.6, 2), F.gold) + cut(circ(160, 79.6, 2), 0.8)
    // the balance
    + relief([
      { d: cords(110), rod: 0.5, f: SOLID.gold, w: 0.45 }, { d: cords(210), rod: 0.5, f: SOLID.gold, w: 0.45 },
      { d: 'M 160 22.4 L 160 31', rod: 2, f: SOLID.gold, w: 0.8 },
      { d: 'M 110 31.6 L 160 29.8 L 210 31.6 L 210 34 L 160 35.6 L 110 34 Z', f: F.gold, w: 1.2 },
      { d: circ(110, 32.8, 2.4), f: F.gold, w: 1 }, { d: circ(210, 32.8, 2.4), f: F.gold, w: 1 },
      { d: circ(160, 32.7, 2.6), f: F.gold, w: 1 },
      { d: `${circ(160, 19.6, 3)} ${circ(160, 19.6, 1.4)}`, f: F.gold, w: 0.9, eo: true },
      { d: pan(110), f: F.gold, w: 1.2 }, { d: pan(210), f: F.gold, w: 1.2 },
    ])
    + glint('M 99 58.4 L 121 58.4 M 199 58.4 L 221 58.4', 0.8, 0.7);
}

/** 🔥 an altar with its bolsters and garland, the fire burning on it */
function altar(): string {
  const swagLeaves: string[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const q = onQuad([141, 56], [160, 76], [179, 56], t);
    const dir = t < 0.5 ? q.deg : q.deg + 180;
    for (const s of [-1, 1]) swagLeaves.push(place(leaf(4.6 + 2.4 * Math.sin(Math.PI * t)), dir + s * 48, q.x, q.y));
  }
  return sprigs(112, 34, 62)
    + relief([
      { d: rect(129, 84, 62, 6) }, { d: rect(133, 80, 54, 4.2), w: 1.2 },
      { d: rect(137, 51, 46, 29) },
      { d: rect(134, 47, 52, 4.2), w: 1.2 }, { d: rect(131, 43.2, 58, 4.2) },
      { d: ell(137.5, 40.4, 6.5, 3.6) }, { d: ell(182.5, 40.4, 6.5, 3.6) },
      { d: 'M 146 43.4 C 147 38.8 173 38.8 174 43.4 Z', f: F.dark, w: 1.1 },
    ])
    + cut('M 133 40.4 C 135 38.8 138 39.6 137.6 41.4 M 187 40.4 C 185 38.8 182 39.6 182.4 41.4', 0.8)
    + relief([
      { d: 'M 141 56 C 143 62 143 66 140.6 70 M 179 56 C 177 62 177 66 179.4 70', rod: 1.6, f: SOLID.blood, w: 0.6 },
      { d: swagLeaves.join(' '), w: 0.85 },
      { d: `${circ(141, 56, 1.7)} ${circ(179, 56, 1.7)}`, f: F.gold, w: 0.7 },
    ], { sh: 0.3 })
    + relief([
      { d: 'M 145 41 C 140.5 34 146 29.6 148.6 23.4 C 149.8 28.6 151.6 30.6 154 30 C 152.6 24.6 155.6 20.4 160 16.6 C 160.4 22.6 165 24.6 167 28.8 C 168 26 170 24.6 172.4 21.6 C 175 28 179.4 34.4 175 41 Z', f: F.flame, w: 1.2 },
      { d: 'M 151.6 41 C 149.8 36.4 153.4 33.4 155.6 29.4 C 156.6 32.2 158.6 33.2 160 31 C 161.2 34.2 163.8 34.4 165.2 31.4 C 167.4 35.4 169.4 38.2 168.4 41 Z', f: F.core, w: 0.9, flat: true },
    ]);
}

/** 🦅 the legion's eagle on its pole, wings raised, standing on the thunderbolt */
function eagle(): string {
  const wing = 'M 155 43 C 147 38 136 31 128 23 C 125 20.5 122 19.4 118 19 C 119.5 23 121 27 124 30 C 123 32 124.5 34 127 36 C 126.5 38.5 128.5 40.5 131.5 42 C 131.5 44.5 134 46.5 137.5 47.5 C 138.5 50 141.5 51.5 145 51.8 C 147 54 150.5 55 154 54.5 Z';
  const feathers = 'M 124 30 L 133 32 M 127 36 L 136 36.6 M 131.5 42 L 139.6 41 M 137.5 47.5 L 144 45 M 145 51.8 L 149.6 48.4 M 150 40 C 144 38 137 33 131 26';
  return sprigs(110, 32, 64)
    + relief([{ d: rect(157.6, 66, 4.8, 26.6) }, { d: rrect(149, 74, 22, 3.4, 1.4), f: F.gold, w: 1.1 }, { d: circ(160, 83.4, 3.6), f: F.gold, w: 1 }])
    + relief([{ d: 'M 155.6 58 L 152 70 L 160 67 L 168 70 L 164.4 58 Z', f: F.gold, w: 1.2 }])
    + relief([
      { d: 'M 139 64.6 C 147 61 173 61 181 64.6 C 173 68.2 147 68.2 139 64.6 Z', f: F.gold, w: 1.2 },
      { d: 'M 140 64 L 133.6 59.4 L 136.4 64.6 L 130 62.6', rod: 1.2, f: SOLID.gold, w: 0.6 },
      { d: 'M 180 64 L 186.4 59.4 L 183.6 64.6 L 190 62.6', rod: 1.2, f: SOLID.gold, w: 0.6 },
    ])
    + relief([
      { d: both(wing), f: F.gold },
      { d: 'M 154 41 C 151 47 151 55 155 61 L 165 61 C 169 55 169 47 166 41 C 163 38.6 157 38.6 154 41 Z', f: F.gold },
      { d: 'M 157 40 C 156 34.6 158 30 163 29.4 C 167 29 170 30.8 171.6 32.8 L 175.4 34.6 C 173.4 35.2 171.4 35.6 169.8 36 C 168.4 38 166.4 40 163 41 Z', f: F.gold },
    ])
    + cut(`${both(feathers)} M 156.6 46 C 158.4 48 161.6 48 163.4 46 M 156 52 C 158 54 162 54 164 52 M 156 61 L 155 64.4 M 164 61 L 165 64.4`, 0.85)
    + dot(circ(166.4, 32.6, 1.1));
}

/** 🦅 after 312: the labarum, Christ's monogram in a wreath above the purple banner */
function labarum(): string {
  const w = wreath(160, 27.4, 10.4, 5.8, 9);
  return sprigs(110, 32, 64)
    + relief([{ d: rect(158, 36, 4, 56.6) }])
    + relief([
      { d: rrect(131, 40.6, 58, 3.6, 1.6), f: F.gold, w: 1.1 },
      { d: `${circ(131, 42.4, 2.4)} ${circ(189, 42.4, 2.4)}`, f: F.gold, w: 1 },
      { d: 'M 136 44.2 L 184 44.2 L 184 72 C 176 74.6 168 71.4 160 74.2 C 152 71.4 144 74.6 136 72 Z', f: F.blood },
      { d: 'M 131 44.6 C 130 52 133 56 130 62 M 189 44.6 C 190 52 187 56 190 62', rod: 1, f: SOLID.gold, w: 0.5 },
    ])
    + cut('M 139.5 47.5 L 180.5 47.5 L 180.5 69 M 139.5 47.5 L 139.5 69', 0.8, 0.6)
    + relief([0, 1, 2].map((i) => ({ d: circ(147 + i * 13, 58, 4.2), f: F.gold, w: 1 })), { sh: 0.3 })
    + cut([0, 1, 2].map((i) => tp(HEAD, chain(scale(0.1), move(143.4 + i * 13, 53.6)))).join(' '), 0.6, 0.8)
    + cut('M 138 73 L 138 76 M 144 73.6 L 144 76.6 M 150 73 L 150 76 M 156 73.6 L 156 76.6 M 164 73.6 L 164 76.6 M 170 73 L 170 76 M 176 73.6 L 176 76.6 M 182 73 L 182 76', 0.9, 0.8)
    + relief([{ d: circ(160, 27.4, 8.8), f: F.blood, w: 1 }], { sh: 0.25 })
    + relief([{ d: w.leaves, f: F.gold, w: 0.9 }], { sh: 0.3 })
    + relief([{ d: 'M 160 20 L 160 35 M 155 22.8 L 165 32 M 165 22.8 L 155 32', rod: 1.8, f: SOLID.gold, w: 0.6 }, { d: 'M 160 20.4 C 165.4 20.4 165.4 27 160 27', rod: 1.6, f: SOLID.gold, w: 0.6 }], { sh: 0.25 });
}

/** 🗡 the pugio, the soldier's dagger, its waisted blade and studded hilt */
function dagger(): string {
  const blade = 'M 139 50 C 159 48.4 175 51.6 190 51.6 C 204 51.6 216 52.6 233 55 C 216 57.4 204 58.4 190 58.4 C 175 58.4 159 61.6 139 60 Z';
  return rosettes(11.5, 44)
    + zoom(1.24, relief([
      { d: 'M 105 52 C 111 51 115.6 48.2 120 48.2 C 124.4 48.2 128.6 51 134 52 L 134 58 C 128.6 59 124.4 61.8 120 61.8 C 115.6 61.8 111 59 105 58 Z', f: F.wood },
      { d: circ(99, 55, 7.6), f: F.gold },
      { d: rrect(132.6, 45.6, 7.4, 18.8, 2.2), f: F.gold },
      { d: blade, f: F.pale },
    ])
    + cut('M 140 55 L 226 55', 0.9) + glint('M 142 53.2 C 170 52.4 200 53.4 222 54.2', 0.9, 0.9)
    + cut('M 116 49.4 L 116 60.6 M 124 49.4 L 124 60.6', 0.7, 0.7)
    + relief([circ(136.3, 49.6, 1.4), circ(136.3, 60.4, 1.4), circ(99, 55, 2.4), circ(120, 55, 1.8)].map((d) => ({ d, f: F.gold, w: 0.8 })), { sh: 0.3 })
    + cut(circ(99, 55, 4.8), 0.7, 0.7));
}

/** 🤝 two right hands joined, the pledge of faith (dextrarum iunctio): draped sleeves from either side, the thumbs crossed */
function hands(): string {
  const sleeve = 'M 15 37 C 42 37.4 72 41 100 45.8 C 102.6 52.4 102.6 62.4 100 69 C 72 73 42 76.4 15 76.6 Z';
  const folds = 'M 15 45 C 42 45.6 70 48.4 99 51 M 15 54.4 C 34 53.6 46 55.6 60 55.4 C 74 55.2 86 56.4 100 56.8 M 15 63.4 C 36 63.6 54 61.6 72 62 C 82 62.2 92 61.6 100 61.6 M 15 71 C 42 70.4 70 67.6 99 65.6 M 82 43.6 C 88 47.4 93 49 99 49.8 M 82 71 C 88 67.6 93 66.6 99 66.2 M 40 38.2 C 46 42.6 52 45 60 46';
  const cuff = rrect(98.6, 45, 7.6, 24.8, 2.4);
  const arm = 'M 105 47.2 C 115 48.8 126 50.2 137 51 L 137 66.6 C 126 66.8 115 67.4 105 68 Z';
  const k = (d: string): string => tp(d, scale(1.12, 1.12, CX, 58));
  const handA = k('M 135 51 C 143 48.4 154 47.4 164 48.2 C 170 48.6 175 50.8 176.4 54.4 C 177.6 58 176.6 62.6 173.4 65.2 C 166 68.6 150 68.8 135 66.6 Z');
  const palmB = k('M 186 51 C 177 49 168 49.2 161 50.6 L 146 66.4 C 149 71 161 72.4 172 71 C 178 70.2 183 68.4 186 66.6 Z');
  const thumbA = k('M 158 50.4 C 166 46.2 176 45.2 184.4 46.8 C 187.2 47.4 187.2 50.4 184.6 51 C 177 51.4 169 52.2 162 54.2 Z');
  const thumbB = k('M 183 50.4 C 177 45 166 43.6 155 45.2 C 152 45.6 151.4 48.8 154 49.4 C 162 49.2 170 50.4 177 54.4 Z');
  const xs = [166, 159.6, 153.2, 146.8];
  const fingers = k(xs.map((x) => `M ${x - 2.8} 70.6 C ${x - 3.2} 65.6 ${x - 5} 62 ${x - 6.4} 59.6 C ${x - 7.4} 57.8 ${x - 6.4} 55.4 ${x - 4.2} 55.6 C ${x - 2.4} 55.8 ${x - 0.6} 58 ${x + 0.8} 60.4 C ${x + 2.2} 62.8 ${x + 3} 66 ${x + 3} 70.6 Z`).join(' '));
  return relief([{ d: tp(sleeve, mirror()) }, { d: tp(arm, mirror()) }, { d: tp(cuff, mirror()), w: 1.2 }, { d: palmB }])
    + cut(tp(folds, mirror()), 0.85, 0.7)
    + relief([{ d: thumbA }])
    + relief([{ d: sleeve }, { d: arm }, { d: cuff, w: 1.2 }, { d: handA }])
    + cut(folds, 0.85, 0.7)
    + cut(k('M 176 55.8 C 173.6 56.4 172 56.2 170.4 55.2 M 176.4 60 C 174 60.4 172.4 60.2 170.8 59.2 M 175 64 C 173 64.2 171.4 64 170.2 63.2 M 140 53.6 C 142 57 142 61.6 140 64.6'), 0.8)
    + relief([{ d: fingers }, { d: thumbB }])
    + cut(k(xs.map((x) => `M ${x - 4.8} 61 C ${x - 3.4} 61.6 ${x - 1.4} 61.6 ${x} 60.8`).join(' ')), 0.7, 0.8)
    + glint(k('M 140 50.6 C 150 48.6 160 48.2 168 49.4'), 1, 0.7)
    + glint('M 18 38.6 C 44 39 72 42.6 98 47.4 M 302 38.6 C 276 39 248 42.6 222 47.4', 1, 0.55);
}

/** ⚔ two gladii crossed behind a round shield */
function swords(): string {
  const sword = 'M 0 -4.2 C 2.6 -4.2 4.4 -2.4 4.4 0 C 4.4 2.4 2.6 4.2 0 4.2 C -2.6 4.2 -4.4 2.4 -4.4 0 C -4.4 -2.4 -2.6 -4.2 0 -4.2 Z'
    + ' M 4 -2.4 L 22 -2.4 L 22 2.4 L 4 2.4 Z'
    + ' M 22 -6.2 C 25 -6.6 27 -5 27.6 -3.6 L 27.6 3.6 C 27 5 25 6.6 22 6.2 Z'
    + ' M 27.6 -3.9 L 86 -3.9 L 104 0 L 86 3.9 L 27.6 3.9 Z';
  const grip = 'M 9 -2.4 L 9 2.4 M 14 -2.4 L 14 2.4 M 18 -2.4 L 18 2.4 M 30 0 L 96 0';
  const s1 = (d: string): string => tp(d, chain(rot(-38), move(-52 * Math.cos((38 * Math.PI) / 180), 52 * Math.sin((38 * Math.PI) / 180)), move(160, 55)));
  const s2 = (d: string): string => tp(s1(d), mirror());
  const spokes = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    return `M ${n(160 + 8.6 * Math.cos(a))} ${n(56 + 8.6 * Math.sin(a))} L ${n(160 + 18.4 * Math.cos(a))} ${n(56 + 18.4 * Math.sin(a))}`;
  }).join(' ');
  return sprigs(112, 32, 62)
    + relief([{ d: s1(sword), f: F.pale }, { d: s2(sword), f: F.pale }])
    + cut(`${s1(grip)} ${s2(grip)}`, 0.75, 0.8)
    + relief([{ d: circ(160, 56, 25) }])
    + relief([{ d: circ(160, 56, 20.4), f: F.dark, w: 1 }], { sh: 0.2 })
    + cut(spokes, 0.8, 0.7)
    + relief([{ d: circ(160, 56, 7.4), f: F.gold }])
    + glint('M 143 45 C 147 39 154 35.6 160 35.4', 1.1, 0.8);
}

/** 🛡 the legionary's scutum, red with its gilt boss, wings and thunderbolts */
function scutum(): string {
  const outer = 'M 134 22.4 C 148 18.6 172 18.6 186 22.4 L 186 87.6 C 172 91.4 148 91.4 134 87.6 Z';
  const inner = 'M 137.6 25.4 C 150 22.4 170 22.4 182.4 25.4 L 182.4 84.6 C 170 87.6 150 87.6 137.6 84.6 Z';
  const bolt = 'M 152 47 L 147 41 L 150.4 40.4 L 142.6 30';
  const bolts = [bolt, tp(bolt, mirror()), tp(bolt, ([x, y]) => [x, 110 - y]), tp(bolt, ([x, y]) => [320 - x, 110 - y])].join(' ');
  const wing = 'M 150 55 C 146 50.6 142 49.4 139.6 50.4 C 141.4 51.6 141.8 52.8 141 53.6 C 142.6 54.2 143 55.2 142 56.2 C 143.6 56.8 143.8 58 142.6 59 C 145.4 59.6 148 58.6 150 55 Z';
  return sprigs(116, 36, 62)
    + relief([{ d: outer, f: F.gold }])
    + relief([{ d: inner, f: F.shield, w: 1 }], { sh: 0.15 })
    + relief([
      { d: bolts, rod: 1.6, f: SOLID.gold, w: 0.6 },
      { d: both(wing), f: F.gold, w: 0.9 },
      { d: rrect(150, 46, 20, 18, 3), f: F.gold, w: 1.1 },
      { d: circ(160, 55, 6.4), f: F.gold, w: 1.2 },
    ], { sh: 0.3 })
    + glint('M 141 30 L 141 80', 1.2, 0.35)
    + cut('M 160 25 L 160 45.6 M 160 64.4 L 160 85', 0.9, 0.55);
}

/** 💰 a fat purse tied at the neck, gold spilling at its foot */
function purse(): string {
  const coin = (x: number, y: number): string => ell(x, y, 7.6, 2.8);
  return rosettes(11.5, 50)
    + zoom(1.04, relief([
      { d: 'M 147 38 C 134 42 124 56 125 70 C 126 82 140 89 160 89 C 180 89 194 82 195 70 C 196 56 186 42 173 38 Z' },
      { d: 'M 149 31 C 154 33.6 166 33.6 171 31 L 173 38.4 C 166 40.6 154 40.6 147 38.4 Z', w: 1.2 },
      { d: 'M 145 22 C 150 26 155 25 160 22.6 C 165 25 170 26 175 22 C 176 26 174 30 171 31 C 166 33.6 154 33.6 149 31 C 146 30 144 26 145 22 Z' },
    ])
    + cut('M 152 41 C 144 52 142 66 145.6 82 M 168 41 C 176 52 178 66 174.4 82 M 160 42 C 159 56 159.4 72 160 86 M 151 27 L 152 31.4 M 160 26 L 160 31.8 M 169 27 L 168 31.4', 0.85, 0.75)
    + relief([{ d: 'M 147.6 36 C 154 38.8 166 38.8 172.4 36', rod: 1.8, f: SOLID.blood, w: 0.6 }, { d: 'M 166 38 C 170 43 173 47 171 54 M 168 38 C 174 42 177 44 178 50', rod: 1.4, f: SOLID.blood, w: 0.6 }], { sh: 0.3 })
    + relief([
      { d: coin(118, 87), f: F.gold, w: 1.1 }, { d: coin(122, 82.6), f: F.gold, w: 1.1 },
      { d: coin(198, 87.4), f: F.gold, w: 1.1 }, { d: coin(208, 84), f: F.gold, w: 1.1 }, { d: coin(201, 80.4), f: F.gold, w: 1.1 },
      { d: circ(212, 70.4, 7.6), f: F.gold, w: 1.1 }, { d: circ(108.6, 76.4, 6.6), f: F.gold, w: 1.1 },
    ])
    + cut(`${circ(212, 70.4, 5.2)} ${circ(108.6, 76.4, 4.4)}`, 0.7, 0.7), 56);
}

/** 🏺 an amphora of terracotta, its handles and pointed foot */
function amphora(): string {
  const handle = 'M 154 24.6 C 145 24 140.4 27.4 141.4 37';
  return vines(116)
    + relief([
      { d: handle, rod: 3.6, f: '#b8693b' }, { d: tp(handle, mirror()), rod: 3.6, f: '#b8693b' },
      { d: 'M 153.6 33 C 138 35 133 43 134 54 C 135 67 148 80 156 86 L 158.4 92.4 L 161.6 92.4 L 164 86 C 172 80 185 67 186 54 C 187 43 182 35 166.4 33 Z', f: F.clay },
      { d: 'M 154 21 L 166 21 L 166.6 33.6 L 153.4 33.6 Z', f: F.clay },
      { d: rrect(150.4, 17.4, 19.2, 4.6, 1.8), f: F.clay },
    ])
    + cut('M 136.4 44.6 C 150 47.4 170 47.4 183.6 44.6 M 135.6 49.4 C 150 52.2 170 52.2 184.4 49.4 M 154.2 25.4 L 165.8 25.4', 0.85, 0.8)
    + cut(Array.from({ length: 10 }, (_, i) => {
      const x = 141 + i * 4.3;
      const y = 44.6 + 2.1 * (1 - ((x - 160) / 23.6) ** 2);
      return `M ${n(x)} ${n(y + 0.6)} L ${n(x + 2.4)} ${n(y + 4.2)}`;
    }).join(' '), 0.7, 0.75)
    + glint('M 140 40 C 137.4 48 138.4 60 145 70', 1.2, 0.5);
}

/** 🕯 a clay lamp with its flame, the light of the vigil */
function lamp(): string {
  return stars([[50, 34, 5.2], [36, 60, 3.6], [68, 72, 4.6], [80, 42, 3.2], [270, 34, 5.2], [284, 60, 3.6], [252, 72, 4.6], [240, 42, 3.2]])
    + zoom(1.2, relief([{ d: 'M 118 58 C 110 53.6 103.6 56.6 103.6 63 C 103.6 69.4 110 72.4 118 68', rod: 3.6, f: '#b8693b' }])
    + relief([
      { d: 'M 115 63 C 115 54 129 49 146 49 C 158 49 168 52 173 56 C 182 56.6 192 57 199 59.6 C 205.4 61.8 205.4 67.4 199 69.6 C 192 71.6 182 72 174 72 C 168 77 158 80 146 80 C 128 80 115 75 115 68 Z', f: F.clay },
    ])
    + relief([{ d: ell(146, 62.4, 29, 11.6), f: F.clay, w: 1.1 }], { sh: 0.2 })
    + relief([{ d: ell(146, 62.4, 17, 6.6), f: F.dark, w: 1 }], { sh: 0.15 })
    + cut(Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4;
      return `M ${n(146 + 4 * Math.cos(a))} ${n(62.4 + 1.6 * Math.sin(a))} L ${n(146 + 14 * Math.cos(a))} ${n(62.4 + 5.4 * Math.sin(a))}`;
    }).join(' '), 0.7, 0.6)
    + dot(ell(146, 62.4, 2.6, 1.4)) + dot(ell(198.4, 64.4, 3, 1.9))
    + `<path d="${circ(198, 46, 17)}" fill="#f9d76a" opacity="0.22" filter="url(#VG-soft)"/>`
    + relief([
      { d: 'M 198.4 63.6 C 191.6 61.6 190.4 53.6 195 45.6 C 197 41.6 197.6 36.6 196 30.4 C 202.6 36.6 207.2 45.4 205.2 54.2 C 204.2 59 201.8 62.6 198.4 63.6 Z', f: F.flame, w: 1.2 },
      { d: 'M 198.4 62 C 194.8 60.4 194.6 55 197.6 49.6 C 198.8 52.6 201.8 54.6 201.6 57.8 C 201.4 60 200.2 61.6 198.4 62 Z', f: F.core, w: 0.8, flat: true },
    ], { sh: 0.25 }), 56);
}

/** 🗳 the voting urn (cista) and the tablets: V for "as you ask", A for "I reject" */
function cista(): string {
  const tablet = (cx: number, cy: number, deg: number, letter: string): string => {
    const t = (d: string): string => tp(d, chain(rot(deg), move(cx, cy)));
    return relief([{ d: t(rrect(-10, -13, 20, 26, 1.6)), f: F.stone, w: 1.2 }]) + relief([{ d: t(rrect(-7, -10, 14, 20, 1)), f: F.clay, w: 0.8 }], { sh: 0.15 })
      + cut(t(letter), 1.5);
  };
  const V = 'M -4 -6 L 0 6 L 4 -6';
  const A = 'M -4.4 6 L 0 -6 L 4.4 6 M -2.4 1.6 L 2.4 1.6';
  return tablet(110, 66, -10, V) + tablet(210, 66, 10, A)
    + relief([
      { d: rrect(140, 83, 7, 7.6, 1.6), w: 1.1 }, { d: rrect(173, 83, 7, 7.6, 1.6), w: 1.1 },
      { d: 'M 138 48 L 138 82 C 138 87 182 87 182 82 L 182 48 Z', f: F.wood },
      { d: ell(160, 48, 22, 4.6), f: F.wood, w: 1.2 },
      { d: 'M 139 47.6 C 140 38.6 180 38.6 181 47.6 C 172 50.6 148 50.6 139 47.6 Z', f: F.wood },
    ])
    + dot(rrect(152.6, 41.2, 14.8, 2.8, 1.4))
    + cut('M 138 58 C 150 61.6 170 61.6 182 58 M 138 70 C 150 73.6 170 73.6 182 70 M 145 51 L 145 84 M 153 51.8 L 153 85.6 M 167 51.8 L 167 85.6 M 175 51 L 175 84', 0.8, 0.55)
    + tablet(160, 28, -14, V);
}

/** 👑 a gold wreath of laurel, a gem at its brow, the ribbons streaming */
function laurelWreath(): string {
  const w = wreath(CX, 51, 26.4, 12.4, 12);
  return ties(CX, 80.6, 66, 11)
    + cut(w.stems, 1.3, 0.9)
    + relief([{ d: w.leaves, f: F.gold, w: 1.05 }])
    + cut(w.ribs, 0.65, 0.75)
    + relief([{ d: ell(CX, 24.6, 6, 4.6), f: F.gold, w: 1.1 }, { d: ell(CX, 24.6, 3.6, 2.7), f: F.blood, w: 0.8 }], { sh: 0.3 })
    + glint('M 158.2 23.6 L 159.4 22.9', 0.9, 0.9);
}

/** 👑 after 324: the pearl diadem of the emperors, its jewel at the brow and its ties falling behind */
function diadem(): string {
  const pearls = (rx: number, ry: number, cy: number, from: number, to: number, k: number, r: number): string => Array.from({ length: k }, (_, i) => {
    const a = ((from + ((to - from) * i) / (k - 1)) * Math.PI) / 180;
    return circ(CX + rx * Math.cos(a), cy + ry * Math.sin(a), r);
  }).join(' ');
  const tie = 'M 122 52 C 114 60 121 68 112 78 C 108 82.4 110 86 106 89';
  const tail = poly(108.6, 86.4, 101.4, 92.6, 104, 88.4, 100, 86.6, 106, 84.6);
  return relief([
    { d: both(tie), rod: 3.6, f: SOLID.blood, w: 0.9 },
    { d: both(tail), f: F.blood, w: 0.9 },
  ], { sh: 0.3 })
    + relief([{ d: `${ell(CX, 55, 47, 13.6)} ${ell(CX, 51.4, 40.6, 7.6)}`, f: F.gold, eo: true }])
    + cut(`M ${CX - 44} 52.4 C ${CX - 30} 64.6 ${CX + 30} 64.6 ${CX + 44} 52.4`, 0.7, 0.5)
    + relief([{ d: pearls(43.6, 11.2, 55.6, 16, 164, 15, 2.5), f: F.pale, w: 0.85 }], { sh: 0.3 })
    + relief([{ d: pearls(44, 9.4, 49.4, 200, 340, 10, 1.4), f: F.pale, w: 0.6 }], { sh: 0.2 })
    + relief([{ d: rrect(148, 57.4, 24, 18, 4), f: F.gold, w: 1.2 }, { d: ell(CX, 66.4, 7.6, 5.8), f: F.blood, w: 1.1 }])
    + relief([{ d: [circ(148.4, 58, 2.1), circ(171.6, 58, 2.1), circ(148.4, 74.8, 2.1), circ(171.6, 74.8, 2.1), circ(CX, 80.4, 2.6)].join(' '), f: F.pale, w: 0.8 }], { sh: 0.3 })
    + glint('M 156.4 63.6 L 158.4 62.4', 1.1, 0.9);
}

/** 🗣 an orator on the rostra, his arm raised, the bronze beaks of captured ships on the platform below */
function rostra(): string {
  // a ship's bow pointing out: the stem curling up and back, the three-finned ram at the waterline, a painted eye
  const hull = 'M 132 76.6 C 122 76.6 113.6 75.6 108 72 L 104.8 78.6 L 96 79.6 L 100.6 81.6 L 95.4 83.2 L 100.6 84.8 L 96 86.8 L 105.4 87.2 L 132 87.2 Z';
  const stem = 'M 108.4 72.8 C 104.4 69.4 103.4 64.6 106.4 63.2 C 109 62 111 64.2 109.6 66.4';
  const fig = (d: string): string => tp(d, chain(move(0, 5.8), scale(1.24, 1.24, 158, 66)));
  return rosettes(11.5, 46)
    + relief([{ d: rect(106, 70.6, 108, 19) }, { d: rrect(102, 66, 116, 4.8, 1.4) }, { d: rrect(102, 89.4, 116, 4.2, 1.4) }])
    + cut('M 108 74 L 212 74 M 108 86.6 L 212 86.6', 0.8, 0.5)
    + relief([{ d: both(stem), rod: 2.6, f: SOLID.gold, w: 0.8 }, { d: both(hull), f: F.gold, w: 1.1 }])
    + cut(both('M 130 81.6 L 106.6 81.6 M 124 76.6 L 124 87.2'), 0.8, 0.7)
    + dot(both(circ(114, 79, 1.3)))
    // the speaker: toga, head, the raised right arm
    + relief([
      { d: fig('M 162.5 37.4 C 168 33.6 173.6 29.6 178.2 25.6 L 181.2 28.6 C 176.6 32.4 171.2 36.8 165.6 41 Z') },
      { d: fig('M 177.4 25.8 C 176.8 22.6 178.4 19.8 180.2 19.2 C 181.2 18.9 182 19.6 181.8 20.6 L 183 18.8 C 183.8 18 184.8 18.7 184.4 19.8 L 183.6 23 C 184.8 22.6 185.8 23.4 185 24.7 C 183.8 26.7 182.8 28 181 28.8 Z'), w: 1.1 },
      { d: fig('M 150 37.4 C 152.4 34.6 162 34 165.4 36.6 L 167.4 46 C 168.4 52 169.4 56 170.4 60.2 L 145 60.2 C 146 55 147 49.6 148.2 44 Z') },
      { d: fig('M 152.4 29.6 C 152.4 26 154.6 24 157.4 24 C 160.4 24 162 26 162 28.2 L 163.4 30.6 L 161.8 31 C 161.6 33 160 34.4 157.4 34.4 C 154.6 34.4 152.4 32.6 152.4 29.6 Z') },
    ])
    + cut(fig('M 151.4 38.6 C 156 44.6 162 48 168 50.6 M 150 48.6 C 149.4 53.4 149 56.6 148.6 60 M 156.4 50.4 C 156.4 54.4 156.8 57.4 157.2 60 M 163.4 52.6 C 163.8 55.6 164.2 58 164.6 60 M 153.6 27 C 155.6 25.2 159 25 161 26.8 M 147.6 42 C 149.4 43.4 150.6 46 150.6 48.6'), 0.85, 0.85);
}

/** 🎭 the masks of tragedy and comedy, tied with ribbons */
function masks(): string {
  const tr = (d: string): string => tp(d, rot(-9, 139, 50));
  const co = (d: string): string => tp(d, rot(9, 181, 52));
  return zoom(1.08, relief([
    { d: 'M 126 40 C 112 44 104 40 96 46 C 102 48 106 52 104 58', rod: 2.6, f: SOLID.blood, w: 0.7 },
    { d: 'M 194 42 C 208 46 216 42 224 48 C 218 50 214 54 216 60', rod: 2.6, f: SOLID.blood, w: 0.7 },
  ], { sh: 0.3 })
    + relief([{ d: tr('M 125 36 C 124 24 132 16.6 139 16.6 C 146 16.6 154 24 153 36 C 154 46 153 57 149 67 C 146 75 142 80.6 139 80.6 C 136 80.6 132 75 129 67 C 125 57 124 46 125 36 Z') }])
    + relief([{ d: tr('M 125 36 C 124 24 132 16.6 139 16.6 C 146 16.6 154 24 153 36 C 148.6 31.6 143 31 139 32.6 C 135 31 129.4 31.6 125 36 Z'), f: F.dark, w: 1 }], { sh: 0.15 })
    + dot(tr(`${ell(132.6, 45, 3.6, 2.1)} ${ell(145.4, 45, 3.6, 2.1)} M 131.6 69 C 133 62.6 145 62.6 146.4 69 C 142 66.8 136 66.8 131.6 69 Z`))
    + cut(tr('M 128 40.6 C 130.6 41 133.6 39.6 136.6 37.4 M 141.4 37.4 C 144.4 39.6 147.4 41 150 40.6 M 139 46 L 139 55.6 C 137.6 57 136.6 57 135.6 56.4 M 139 55.6 C 140.4 57 141.4 57 142.4 56.4 M 129 24.6 C 131 22 134 21 136 22.4 M 142 22.4 C 144 21 147 22 149 24.6 M 131 28.6 C 134 26.6 137 27 139 28.6 C 141 27 144 26.6 147 28.6'), 0.85)
    + relief([{ d: co('M 166 40 C 166 30 173.6 24.6 181 24.6 C 188.4 24.6 196 30 196 40 C 197 52 195 62 190 70 C 187 75.6 184 78.6 181 78.6 C 178 78.6 175 75.6 172 70 C 167 62 165 52 166 40 Z') }])
    + dot(co(`${ell(174.6, 45, 3.6, 2.3)} ${ell(187.4, 45, 3.6, 2.3)} M 171.6 60.6 C 175 71.6 187 71.6 190.4 60.6 C 184 63.6 178 63.6 171.6 60.6 Z`))
    + cut(co('M 169.6 40 C 171.6 35.6 176 34.6 179 37.6 M 183 37.6 C 186 34.6 190.4 35.6 192.4 40 M 181 46 L 181 54 C 179.4 55.6 178.2 55.6 177.4 54.8 M 181 54 C 182.6 55.6 183.8 55.6 184.6 54.8 M 168.4 55 C 169.6 58.6 171 60 172.6 60.6 M 193.6 55 C 192.4 58.6 191 60 189.4 60.6 M 170 30 C 174 27 178 26.4 181 27.2 C 184 26.4 188 27 192 30'), 0.85), 50, 4);
}

/** 🍷 a krater of wine between two drinking cups */
function krater(): string {
  const cup = (x: number): string => relief([
    { d: `M ${x - 9} 64 C ${x - 13.6} 62 ${x - 14.4} 56.6 ${x - 11.4} 55.4 M ${x + 9} 64 C ${x + 13.6} 62 ${x + 14.4} 56.6 ${x + 11.4} 55.4`, rod: 1.8, f: SOLID.gold, w: 0.7 },
    { d: `M ${x - 11} 59 C ${x - 10} 67 ${x - 6} 71 ${x} 71 C ${x + 6} 71 ${x + 10} 67 ${x + 11} 59 Z`, f: F.gold, w: 1.1 },
    { d: `M ${x - 1.6} 71 L ${x + 1.6} 71 L ${x + 2} 78 L ${x - 2} 78 Z`, f: F.gold, w: 1 },
    { d: ell(x, 79.4, 7, 2.2), f: F.gold, w: 1 },
    { d: ell(x, 59, 11, 2.4), f: F.blood, w: 1 },
  ], { w: 1.1 });
  return cup(100) + cup(220)
    + relief([
      { d: 'M 136.4 40 C 125.6 40 123.6 31.6 128.4 28.4 M 183.6 40 C 194.4 40 196.4 31.6 191.6 28.4', rod: 3.2, f: SOLID.stone },
      { d: 'M 132 27 C 134 44 140 58 150 66 L 170 66 C 180 58 186 44 188 27 Z' },
      { d: 'M 152 66 L 168 66 L 165 77 L 155 77 Z', w: 1.2 },
      { d: 'M 146 85.6 C 147 79.6 173 79.6 174 85.6 L 174 87.6 L 146 87.6 Z' },
      { d: ell(160, 25.6, 31, 4.8) },
    ])
    + relief([{ d: ell(160, 25.4, 26.4, 2.8), f: F.blood, w: 0.9 }], { sh: 0.2 })
    + cut('M 134 34 C 150 37.4 170 37.4 186 34 M 135.6 39.4 C 150 42.8 170 42.8 184.4 39.4 M 141 47 C 143 54 146 59.6 150 63 M 148 48 C 149.6 55 152 60 155 64 M 156 48.6 L 157.6 64.6 M 164 48.6 L 162.4 64.6 M 172 48 C 170.4 55 168 60 165 64 M 179 47 C 177 54 174 59.6 170 63', 0.8, 0.75)
    + cut(Array.from({ length: 10 }, (_, i) => `M ${n(139 + i * 4.6)} 35.6 C ${n(140.6 + i * 4.6)} 38.6 ${n(142.4 + i * 4.6)} 38.6 ${n(143.6 + i * 4.6)} 36.2`).join(' '), 0.7, 0.7);
}

/** 🌾 a sheaf of wheat bound with a cord, and the sickle that cut it */
function wheat(): string {
  const ear = (len: number): string => {
    const grains: string[] = [];
    for (let i = 0; i < 6; i++) {
      const x = len * 0.18 + i * len * 0.13;
      grains.push(place(leaf(len * 0.24, len * 0.075), -28, x, 0), place(leaf(len * 0.24, len * 0.075), 28, x, 0));
    }
    grains.push(place(leaf(len * 0.26, len * 0.08), 0, len * 0.88, 0));
    return grains.join(' ');
  };
  const awns = (len: number): string => Array.from({ length: 6 }, (_, i) => {
    const x = len * 0.18 + i * len * 0.13;
    return `M ${n(x + len * 0.2)} ${n(-len * 0.1)} L ${n(x + len * 0.5)} ${n(-len * 0.3)} M ${n(x + len * 0.2)} ${n(len * 0.1)} L ${n(x + len * 0.5)} ${n(len * 0.3)}`;
  }).join(' ');
  const angles = [-64, -77, -90, -103, -116];
  const ears: string[] = [];
  const beards: string[] = [];
  const stalks: string[] = [];
  angles.forEach((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const bx = 160 + Math.cos(a) * 22;
    const by = 62 + Math.sin(a) * 22;
    const len = i === 2 ? 24 : 21;
    stalks.push(`M ${n(160 + Math.cos(a) * 2)} 62 L ${n(bx)} ${n(by)}`);
    ears.push(place(ear(len), deg, bx, by));
    beards.push(place(awns(len), deg, bx, by));
  });
  const lower = [-9, -4.5, 0, 4.5, 9].map((dx) => `M ${n(160 + dx * 0.3)} 62 L ${n(160 + dx)} 90`).join(' ');
  return relief([
    { d: `${stalks.join(' ')} ${lower}`, rod: 1.8, f: SOLID.gold, w: 0.6 },
    { d: ears.join(' '), f: F.gold, w: 0.7 },
  ])
    + cut(beards.join(' '), 0.5, 0.6)
    + relief([{ d: rrect(152, 59.4, 16, 5.4, 2.2), f: F.blood, w: 1 }, { d: 'M 160 64.6 C 163 68.6 166 70 169 69.4 M 160 64.6 C 157 68.6 154 70 151 69.4', rod: 1.4, f: SOLID.blood, w: 0.5 }], { sh: 0.3 })
    // the sickle, its blade curving back over the handle
    + relief([
      { d: 'M 205 89 L 208.4 72', rod: 4.2, f: SOLID.wood },
      { d: 'M 207.4 72.4 C 206 58 214 44.4 228 42.6 C 238 41.4 245 47 246 54 C 242 49 236 47 229 48 C 218 49.6 211.6 59 211.4 72.6 Z', f: F.pale, w: 1.2 },
    ])
    + glint('M 214 54 C 218 48.6 224 46.4 230 46', 0.8, 0.85)
    // a fallen ear and a poppy, Ceres' own
    + relief([
      { d: 'M 80 86 C 92 74 102 66 112 60', rod: 1.4, f: SOLID.gold, w: 0.5 },
      { d: place(ear(20), -36, 110, 61), f: F.gold, w: 0.7 },
      { d: 'M 92 88 C 94 76 98 66 98 56', rod: 1.2, f: SOLID.dark, w: 0.5 },
      { d: 'M 89.6 50 C 89.6 43.6 106.4 43.6 106.4 50 C 106.4 56 102 58.4 98 58.4 C 94 58.4 89.6 56 89.6 50 Z', f: F.blood, w: 1 },
    ], { w: 1 })
    + cut(`${place(awns(20), -36, 110, 61)}`, 0.5, 0.6)
    + cut(`M 93.6 46.6 C 95.6 50 96.6 53 97 57 M 102.4 46.6 C 100.4 50 99.4 53 99 57`, 0.55, 0.75)
    + dot(circ(98, 48.4, 1.8));
}

/** ⚱ a cinerary urn with its lid, hung with a garland */
function urn(): string {
  const swag: string[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const q = onQuad([139, 47], [160, 70], [181, 47], t);
    const dir = t < 0.5 ? q.deg : q.deg + 180;
    for (const s of [-1, 1]) swag.push(place(leaf(4.6 + 2.6 * Math.sin(Math.PI * t)), dir + s * 48, q.x, q.y));
  }
  const handle = 'M 145 39 C 136 36.6 133 44.4 139.4 48';
  return rosettes(11.5, 50)
    + relief([
      { d: handle, rod: 2.6, f: SOLID.stone }, { d: tp(handle, mirror()), rod: 2.6, f: SOLID.stone },
      { d: rrect(145, 85, 30, 5, 1.6) },
      { d: 'M 152 79 L 168 79 L 166 85.4 L 154 85.4 Z', w: 1.2 },
      { d: 'M 145 36 C 133 42 130 58 138 70 C 142 76 149 79.4 160 79.4 C 171 79.4 178 76 182 70 C 190 58 187 42 175 36 Z' },
      { d: rect(149, 30.6, 22, 5.8), w: 1.2 },
      { d: 'M 146 31.4 C 147 22.6 173 22.6 174 31.4 Z' },
      { d: circ(160, 20.2, 3.4), w: 1.2 },
    ])
    + cut('M 140.4 66 C 150 70 170 70 179.6 66 M 146.6 72 C 151 75.4 154 76.6 160 77 M 173.4 72 C 169 75.4 166 76.6 160 77', 0.8, 0.6)
    + relief([
      { d: 'M 139 47 C 136.6 53 137 58 139.6 62 M 181 47 C 183.4 53 183 58 180.4 62', rod: 1.5, f: SOLID.blood, w: 0.6 },
      { d: swag.join(' '), w: 0.85 },
      { d: `${circ(139, 47, 1.7)} ${circ(181, 47, 1.7)}`, f: F.gold, w: 0.7 },
    ], { sh: 0.3 })
    + glint('M 139.4 50 C 138 56 139 62 142 66', 1.1, 0.6);
}

/** 🐍 a serpent coiled up a staff, its head raised and its tongue out */
function serpent(): string {
  // the coils alternate in front of the staff and behind it
  const pts: Pt[] = [[146, 90], [175, 79], [145, 66], [175, 53], [147, 41]];
  const seg = (a: Pt, b: Pt): string => {
    const k = (a[1] - b[1]) * 0.55;
    return `M ${a[0]} ${a[1]} C ${a[0]} ${n(a[1] - k)} ${b[0]} ${n(b[1] + k)} ${b[0]} ${b[1]}`;
  };
  const behind = [seg(pts[1], pts[2]), seg(pts[3], pts[4])];
  const front = [seg(pts[0], pts[1]), seg(pts[2], pts[3])];
  const neck = 'M 147 41 C 147 33 155 30 163 30.6';
  return sprigs(118, 34, 62, { berries: false })
    + relief([...behind.map((d) => ({ d, rod: 6.4, f: SOLID.gold, w: 1.2 })), { d: 'M 146.6 86.4 C 143.6 90.4 140 92.6 133.4 91.4 C 138.6 90.2 141 88.4 142.4 84.6 Z', f: F.gold, w: 1.1 }])
    + relief([{ d: rrect(156.8, 22, 6.4, 70.6, 3) }, { d: `${circ(160, 21, 3.6)}` }])
    + cut('M 157.6 34 L 162.4 35 M 157.6 60 L 162.4 61 M 157.6 84 L 162.4 85', 0.8, 0.7)
    + relief([...front.map((d) => ({ d, rod: 6.4, f: SOLID.gold, w: 1.2 })), { d: neck, rod: 6, f: SOLID.gold, w: 1.2 }])
    + relief([
      { d: 'M 160 33.6 C 160 29 164 26.4 170 26.8 C 175 27.2 178.6 28.8 179.4 30.8 C 178 32.8 173.6 34 168 34.6 C 164 35 160.6 35.4 160 33.6 Z', f: F.gold, w: 1.2 },
    ])
    + cut(('M 150 80.6 C 153 80 155 79.6 157.6 78.2 M 152 59.4 C 155 58.8 157 58.4 159.6 57 M 162 72.6 C 165 72 167 71.4 169.4 70 M 162 85 C 165 84.4 167 84 169 82.6 M 164 61 C 167 60.6 169 60 171 58.6 M 160.6 32.8 C 165 33.2 171 32.6 177.6 30.8'), 0.7, 0.8)
    + cut('M 179.2 30.6 L 185 29.8 L 188 27.4 M 185 29.8 L 188 31.8', 0.9, 1, '#8c1c13')
    + dot(circ(171.4, 29.4, 1.1));
}

/** 🎲 two dice and the knucklebones, the soldier's game and the gambler's ruin */
function dice(): string {
  const talus = 'M -12 -2.4 C -12 -6.6 -8 -8.4 -5 -6.4 C -2 -4.4 2 -4.4 5 -6.4 C 8 -8.4 12 -6.6 12 -2.4 L 12 2.4 C 12 6.6 8 8.4 5 6.4 C 2 4.4 -2 4.4 -5 6.4 C -8 8.4 -12 6.6 -12 2.4 Z';
  const dimple = 'M -4 -1 C -2 1.4 2 1.4 4 -1 M -9 0 L -7 0 M 7 0 L 9 0';
  return zoom(1.1, relief([{ d: place(talus, 14, 104, 72), f: F.pale, w: 1.2 }, { d: place(talus, -24, 218, 76), f: F.pale, w: 1.2 }, { d: place(talus, 70, 236, 54), f: F.pale, w: 1.2 }])
    + cut(`${place(dimple, 14, 104, 72)} ${place(dimple, -24, 218, 76)} ${place(dimple, 70, 236, 54)}`, 0.8, 0.8)
    + die(145, 50, 25, [PIPS.five, PIPS.three, PIPS.two])
    + die(183, 64, 19, [PIPS.six, PIPS.one, PIPS.four]), 60);
}

/** ⛓ the captive's chains: two manacles on a short chain, made fast to rings in the wall */
function chains(): string {
  const links: string[] = [];
  const holes: string[] = [];
  const along = (p0: Pt, p1: Pt, p2: Pt, k: number, flip: number): void => {
    for (let i = 0; i < k; i++) {
      const q = onQuad(p0, p1, p2, (i + 0.5) / k);
      if ((i + flip) % 2 === 0) {
        links.push(place(ell(0, 0, 5.4, 3.5), q.deg, q.x, q.y));
        holes.push(place(ell(0, 0, 3.1, 1.3), q.deg, q.x, q.y));
      } else links.push(place(rrect(-5.6, -1.4, 11.2, 2.8, 1.4), q.deg, q.x, q.y));
    }
  };
  along([66, 27], [96, 60], [126, 55], 8, 0);
  along([254, 27], [224, 60], [194, 55], 8, 0);
  along([146, 66], [160, 70], [174, 66], 3, 1);
  const cuff = (x: number): string => `${circ(x, 66, 12.6)} ${circ(x, 66, 7.6)}`;
  return relief([
    { d: rrect(58, 21, 16, 8, 2), f: F.dark, w: 1.1 }, { d: rrect(246, 21, 16, 8, 2), f: F.dark, w: 1.1 },
    { d: `${circ(66, 25, 1.6)} ${circ(254, 25, 1.6)}`, f: F.gold, w: 0.7 },
  ])
    + relief([{ d: links.join(' '), f: F.dark, w: 1.1 }])
    + dot(holes.join(' '), '#5a4424', 0.9)
    + relief([
      { d: cuff(134), f: F.dark, eo: true }, { d: cuff(186), f: F.dark, eo: true },
      { d: rrect(127.6, 49.4, 12.8, 7, 1.6), f: F.dark, w: 1.1 }, { d: rrect(179.6, 49.4, 12.8, 7, 1.6), f: F.dark, w: 1.1 },
    ])
    + dot(`${circ(134, 52.9, 1.2)} ${circ(186, 52.9, 1.2)}`, F.gold)
    + glint('M 124 60 C 126 55.4 130 53.4 134 53.4 M 176 60 C 178 55.4 182 53.4 186 53.4', 1, 0.6);
}

/** 🚪 a great door of studded wood in its marble frame, with ring knockers, two laurels at the posts */
function door(): string {
  const studs: string[] = [];
  for (const x0 of [124, 160]) {
    for (const y of [31.4, 49.6, 67.8, 89]) for (let i = 0; i < 8; i++) studs.push(circ(x0 + 2.6 + i * 4.4, y, 1.05));
  }
  const panels = [124, 160].flatMap((x0) => [rect(x0 + 5, 34.6, 26, 12.4), rect(x0 + 5, 52.8, 26, 12.4), rect(x0 + 5, 71, 26, 15.2)]).join(' ');
  const laurel = (x: number, s: number): string => relief([
    { d: rrect(x - 7, 80, 14, 10.6, 1.6), f: F.clay, w: 1.1 },
    { d: rect(x - 8.4, 78, 16.8, 3.2), f: F.clay, w: 1 },
  ]) + sprig([x, 78], [x + s * 3, 26], s * 5, { leaf: 12, count: 9, berries: false });
  return laurel(90, 1) + laurel(230, -1)
    + relief([{ d: rect(116, 22, 88, 70.6) }, { d: rrect(110.6, 16.6, 98.8, 6, 1.4) }, { d: rect(110, 90.4, 100, 4) }])
    + relief([{ d: rect(124, 29, 36, 61.4), f: F.wood, w: 1.2 }, { d: rect(160, 29, 36, 61.4), f: F.wood, w: 1.2 }], { sh: 0.25 })
    + relief([{ d: panels, f: 'url(#VG-w)', w: 0.9, op: 0.7 }], { sh: 0.12 })
    + dot(studs.join(' '), F.gold)
    + relief([
      { d: `${circ(154.6, 60, 4.6)} ${circ(154.6, 60, 2.8)}`, f: F.gold, eo: true, w: 1 },
      { d: `${circ(165.4, 60, 4.6)} ${circ(165.4, 60, 2.8)}`, f: F.gold, eo: true, w: 1 },
      { d: `${circ(154.6, 54.6, 1.8)} ${circ(165.4, 54.6, 1.8)}`, f: F.gold, w: 0.8 },
    ], { sh: 0.3 });
}

/** 👁 the watching eye, an amulet against the evil eye */
function eye(): string {
  const lashes = Array.from({ length: 9 }, (_, i) => {
    const t = 0.1 + (i * 0.8) / 8;
    const q = onQuad([112, 56], [160, 20], [208, 56], t);
    const a = ((q.deg - 90) * Math.PI) / 180;
    return `M ${n(q.x)} ${n(q.y)} L ${n(q.x + Math.cos(a) * 6.4)} ${n(q.y + Math.sin(a) * 6.4)}`;
  }).join(' ');
  return rosettes(11.5, 46)
    + zoom(1.14, relief([{ d: 'M 110 41 C 128 25.6 192 25.6 210 41 C 192 31.4 128 31.4 110 41 Z', w: 1.2 }])
    + relief([{ d: 'M 112 56 C 130 37.4 190 37.4 208 56 C 190 72.6 130 72.6 112 56 Z', f: F.pale }])
    + relief([{ d: circ(160, 55, 12.4), f: F.gold, w: 1.2 }], { sh: 0.2 })
    + dot(circ(160, 55, 5.4)) + dot(circ(156.4, 51.6, 2), '#fffbef')
    + cut(`M 112 56 C 130 37.4 190 37.4 208 56 M 116 52 C 134 33 186 33 204 52 ${lashes}`, 1, 0.9)
    + cut('M 120 62 C 134 70 186 70 200 62 M 112 56 L 106 57.4', 0.8, 0.6), 52);
}

/** ✉ a letter: the wax tablets closed, tied with a cord and sealed */
function letter(): string {
  const t = (d: string): string => tp(d, rot(-5, 160, 56));
  return rosettes(11.5, 46)
    + zoom(1.12, relief([{ d: t(rrect(114, 33, 92, 50, 3)), f: F.wood, w: 1.2 }])
    + relief([{ d: t(rrect(110.6, 29.4, 92, 50, 3)), f: F.wood }])
    + relief([{ d: t(rrect(117, 35.6, 79, 37.6, 1.6)), f: F.dark, w: 0.9 }], { sh: 0.12 })
    + cut(t('M 205.6 36 L 205.6 80 M 203 34 L 206 36.4'), 0.7, 0.7)
    + relief([{ d: t('M 106 54 C 130 55.6 170 52.6 210 54.4'), rod: 2, f: SOLID.blood, w: 0.7 }, { d: t('M 160 54 C 154 62 152 68 155 74 M 160 54 C 165 62 168 66 171 70'), rod: 1.6, f: SOLID.blood, w: 0.6 }], { sh: 0.3 })
    + relief([{ d: t('M 151.4 50 C 151 45.4 156 43.6 160 44.4 C 165 43.6 169.6 46.4 169 51 C 170.4 55 168 60.6 162.4 61.4 C 157.4 62.6 151.4 60 151.6 55.4 C 150.4 53.6 150.6 51.4 151.4 50 Z'), f: F.blood }])
    + cut(t(`${circ(160.2, 52.8, 4.8)}`), 0.8, 0.8)
    + cut(tp(HEAD, chain(scale(0.13), move(155, 46.8), rot(-5, 160, 56))), 0.6, 0.85), 56);
}

/** 🪙 silver denarii in their stacks and a gold coin standing, struck with a head as the coins of the game are */
function coins(): string {
  const stack = (x: number, base: number, k: number, f: string): string => {
    const top = base - k * 3.1;
    const ridges = Array.from({ length: k - 1 }, (_, i) => {
      const y = base - (i + 1) * 3.1;
      return `M ${x - 15} ${n(y)} C ${x - 15} ${n(y + 6.2)} ${x + 15} ${n(y + 6.2)} ${x + 15} ${n(y)}`;
    }).join(' ');
    return relief([
      { d: `M ${x - 15} ${n(top)} L ${x - 15} ${base} C ${x - 15} ${n(base + 6.2)} ${x + 15} ${n(base + 6.2)} ${x + 15} ${base} L ${x + 15} ${n(top)} Z`, f },
      { d: ell(x, top, 15, 4.7), f },
    ]) + cut(ridges, 0.75, 0.7) + cut(ell(x, top, 11.2, 3.3), 0.7, 0.6);
  };
  const cx = 199;
  const cy = 58;
  const head = tp(HEAD, chain(scale(0.44), move(cx - 23.4, cy - 21.8)));
  const hair = tp(HAIR, chain(scale(0.44), move(cx - 23.4, cy - 21.8)));
  const beads = Array.from({ length: 32 }, (_, i) => {
    const a = (i * Math.PI) / 16;
    return circ(cx + 19.4 * Math.cos(a), cy + 19.4 * Math.sin(a), 0.85);
  }).join(' ');
  return rosettes(11.5, 46)
    + stack(118, 82, 10, F.pale) + stack(150, 88, 6, F.pale)
    + relief([{ d: circ(cx, cy, 23), f: F.gold }])
    + relief([{ d: circ(cx, cy, 17.6), f: F.gold, w: 0.8 }], { sh: 0.12 })
    + dot(beads, '#8a6417', 0.85)
    + relief([{ d: head, f: F.gold, w: 1 }, { d: hair, f: F.gold, w: 0.9 }], { sh: 0.35, off: 1 })
    + dot(tp('M 58.6 38.8 C 60.1 37.8 62.1 37.8 63.3 38.8 C 62.1 39.6 60.1 39.6 58.6 38.8 Z', chain(scale(0.44), move(cx - 23.4, cy - 21.8))));
}

/** 🕊 a dove in flight with an olive sprig in its beak */
function dove(): string {
  const olive = Array.from({ length: 5 }, (_, i) => {
    const q = onQuad([113, 52], [106, 56], [99, 66], 0.2 + i * 0.18);
    return place(leaf(6.4, 1.9), q.deg + (i % 2 ? 40 : -40), q.x, q.y);
  }).join(' ');
  const nearWing = 'M 146 53 C 151 42 162 30 178 20 C 181 18.4 184 17.6 186.4 18 C 186.8 21 185.2 23.8 183 25.6 C 185.4 26 186.4 28 185 30.4 C 182.6 32.6 180.4 33.6 178.4 34.2 C 180.8 35.2 181.2 37.6 179.4 39.6 C 177 41.8 174 42.8 171.4 43.4 C 173 44.8 172.8 47 171 48.4 C 168 50.6 164.8 52.4 162.4 55 Z';
  return rosettes(11.5, 48)
    + zoom(1.12, relief([{ d: 'M 152 51 C 150 41 147 31 140 21.4 C 143.4 21.2 146 22.6 148.4 24.6 C 150.6 24.4 152.6 25.6 154 27.4 C 156.4 27.6 158.4 29.4 159.4 31.6 C 161.8 32.4 163.4 34.6 163.6 37 C 165.6 39.4 167 44 168 50 Z', f: F.dark, w: 1.1 }], { sh: 0.25 })
      + relief([
        { d: 'M 113 52 C 106 56 101 60 99 66', rod: 1.1, f: SOLID.dark, w: 0.5 },
        { d: olive, w: 0.8 },
        { d: `${circ(104.4, 61, 1.8)} ${circ(100.6, 63.4, 1.6)}`, f: F.blood, w: 0.6 },
      ], { sh: 0.3 })
      + relief([
        { d: 'M 196 52.4 L 221 45.6 L 216.4 53.6 L 222.4 59 L 196 61.4 Z', f: F.pale, w: 1.2 },
        { d: 'M 120 49.4 C 120 45 124 42.4 128 43 C 132 43.6 134.6 46.4 136 49.4 C 146 48.4 160 50.4 174 52 C 184 53 192 53 198 52.4 C 200 56.6 199 60 196 61.6 C 186 64 172 65 156 64 C 142 63 130 61 124 57 C 121.4 55.4 120 52.6 120 49.4 Z', f: F.pale },
        { d: 'M 120.6 47.6 L 113.4 50.6 L 120.6 52.4 Z', f: F.gold, w: 1 },
      ])
      + relief([{ d: nearWing, f: F.pale }])
      + cut('M 183 25.6 C 174 30 166 38 158 48 M 178.4 34.2 C 172 37.4 166 42 160 50 M 171.4 43.4 C 168 45.4 165 48.4 162.4 51.6 M 200 52.8 L 216 51 M 199 58.4 L 216 56.6 M 136 49.4 C 138 52 140 54 144 55.4 M 150 54 C 160 57.6 176 58.6 190 57.4', 0.8, 0.8)
      + dot(circ(126.2, 47.4, 1.2)), 52, 9);
}

/** 💍 a gold signet ring with a red stone, between sprigs of Venus' myrtle */
function ring(): string {
  return sprigs(116, 34, 62, { leaf: 9, count: 7 })
    + zoom(1.2, relief([{ d: `${ell(160, 63, 25, 19.4)} ${ell(160, 64.6, 18.4, 13)}`, f: F.gold, eo: true }])
    + relief([
      { d: 'M 145.6 46 C 145 37.6 175 37.6 174.4 46 L 171.6 50.6 C 166 53.6 154 53.6 148.4 50.6 Z', f: F.gold, w: 1.3 },
      { d: ell(160, 42.4, 11, 6.2), f: F.gold, w: 1.1 },
      { d: ell(160, 42.4, 8.2, 4.4), f: F.blood, w: 1 },
    ])
    + glint('M 155.6 40.6 L 158.4 39.6', 1.2, 0.9)
    + glint('M 139 56 C 141 50.6 146 47.6 150 46.6', 1.2, 0.7)
    + cut('M 148 52 C 152.6 55 167.4 55 172 52', 0.8, 0.7), 60);
}

/** 🏆 the victor's palm branches and his wreath */
function victory(): string {
  const frond = (side: 1 | -1): string => {
    const X = (x: number): number => (side === 1 ? x : VW - x);
    const p0: Pt = [X(150), 90];
    const p1: Pt = [X(118), 74];
    const p2: Pt = [X(96), 24];
    const fl: string[] = [];
    for (let i = 0; i < 17; i++) {
      const t = 0.12 + (i * 0.86) / 17;
      const q = onQuad(p0, p1, p2, t);
      const ll = 15 * (1 - 0.55 * t);
      for (const s of [-1, 1]) fl.push(place(leaf(ll, 1.7), q.deg + s * 42, q.x, q.y));
    }
    const tip = onQuad(p0, p1, p2, 1);
    fl.push(place(leaf(7, 1.8), tip.deg, tip.x, tip.y));
    return relief([{ d: `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`, rod: 1.6, f: SOLID.stone, w: 0.7 }, { d: fl.join(' '), w: 0.8 }], { sh: 0.3 });
  };
  const w = wreath(160, 50, 19, 9.6, 9);
  return frond(-1) + frond(1)
    + cut(w.stems, 1.2, 0.9)
    + relief([{ d: w.leaves, f: F.gold, w: 1 }])
    + cut(w.ribs, 0.6, 0.75)
    + ties(160, 72.6, 26, 9);
}

/** 🌙 the crescent moon among the stars */
function moon(): string {
  const c1: Pt = [160, 55];
  const r1 = 28.6;
  const c2: Pt = [172.2, 46.4];
  const r2 = 25.4;
  const dx = c2[0] - c1[0];
  const dy = c2[1] - c1[1];
  const d = Math.hypot(dx, dy);
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(r1 * r1 - a * a);
  const px = c1[0] + (a * dx) / d;
  const py = c1[1] + (a * dy) / d;
  const i1: Pt = [px - (h * dy) / d, py + (h * dx) / d];
  const i2: Pt = [px + (h * dy) / d, py - (h * dx) / d];
  const cres = `M ${n(i2[0])} ${n(i2[1])} A ${r1} ${r1} 0 1 0 ${n(i1[0])} ${n(i1[1])} A ${r2} ${r2} 0 0 1 ${n(i2[0])} ${n(i2[1])} Z`;
  return stars([[108, 33, 6.4], [124, 74, 5], [94, 58, 4], [212, 30, 5.4], [218, 78, 6.4], [232, 54, 4.4], [196, 86, 3.4], [76, 34, 3.4], [244, 32, 3.4]])
    + relief([{ d: cres, f: F.gold }])
    + cut('M 147 40 C 141 46 139 56 142 64', 0.8, 0.5)
    + glint('M 145 37 C 139 42 136.6 50 137 56', 1.1, 0.8);
}

/** 👦 the gold bulla a freeborn boy wears until he takes the toga of manhood, hung on its thong over the folded toga with its purple border */
function bulla(): string {
  const thong = 'M 158.4 21.4 C 149.6 24.4 148.4 30.6 155.4 35';
  const beads = Array.from({ length: 24 }, (_, i) => {
    const a = (i * Math.PI) / 12;
    return circ(160 + 16.6 * Math.cos(a), 57 + 16.6 * Math.sin(a), 0.8);
  }).join(' ');
  return sprigs(100, 30, 60, { berries: false })
    + relief([{ d: 'M 110 69.4 C 130 66.6 190 66.6 210 69.4 L 213 88 C 190 91.4 130 91.4 107 88 Z' }])
    + relief([{ d: 'M 110 69.4 C 130 66.6 190 66.6 210 69.4 L 210.8 75 C 190 72.2 130 72.2 109.2 75 Z', f: F.blood, w: 1 }], { sh: 0.15 })
    + cut('M 109 80.4 C 132 78.2 188 78.2 211.6 80.4 M 116 85.4 C 140 83.6 180 83.6 205 85.4 M 128 75 C 126.6 79 126.4 84 127 89.6 M 193 75 C 194.4 79 194.6 84 194 89.6', 0.8, 0.6)
    + relief([{ d: both(thong), rod: 2.2, f: SOLID.wood, w: 0.7 }, { d: circ(160, 20.4, 2.8), f: F.gold, w: 0.9 }])
    + relief([{ d: rrect(153.6, 32.6, 12.8, 7.4, 2.8), f: F.gold, w: 1.1 }, { d: circ(160, 57, 19.6), f: F.gold }])
    + relief([{ d: circ(160, 57, 14.6), f: F.gold, w: 0.9 }], { sh: 0.15 })
    + dot(beads, '#8a6417', 0.85)
    + relief([{ d: circ(160, 57, 5.4), f: F.gold, w: 1.1 }], { sh: 0.3 })
    + cut('M 157.6 36.2 L 162.4 36.2', 0.8, 0.7)
    + glint('M 145.4 49.6 C 148.6 43.4 154 39.8 160 39.4', 1.2, 0.8);
}

/** 🧾 the tablets of the accounts lying open: two leaves of wax in their wooden frames, the columns written in, the stylus laid by */
function tablets(): string {
  const leafAt = (x: number): string => relief([{ d: rrect(x, 25, 50, 62, 2.6), f: F.wood }])
    + relief([{ d: rrect(x + 5, 30, 40, 52, 1.2), f: F.dark, w: 0.9 }], { sh: 0.12 });
  let text = '';
  [[111, 151], [169, 209]].forEach(([a, b], c) => [37, 43.4, 49.8, 56.2, 62.6, 69, 75.4].forEach((y, r) => {
    const end = r === 6 ? a + (b - a) * (c ? 0.42 : 0.68) : b - ((r * 5 + c * 4) % 8);
    text += `<path d="M ${a} ${y} L ${n(end)} ${y}" stroke="${INK}" stroke-width="1.5" stroke-dasharray="6 2 3 2 9 2 4 2" stroke-dashoffset="${(r * 4 + c * 5) % 11}" opacity="0.5"/>`;
  }));
  const stylus = 'M 0 0 L 9 -1.5 L 56 -1.7 L 58 -3 L 67 -3.2 L 67 3.2 L 58 3 L 56 1.7 L 9 1.5 Z';
  return rosettes(11.5, 48)
    + zoom(1.05, leafAt(106) + leafAt(164) + text
    // the hinge: two cords through both frames
    + relief([{ d: 'M 151.4 37 C 155 35.4 165 35.4 168.6 37 M 151.4 75 C 155 73.4 165 73.4 168.6 75', rod: 1.8, f: SOLID.blood, w: 0.6 }], { sh: 0.3 })
    + cut('M 108.6 27.6 L 108.6 84.4 M 211.4 27.6 L 211.4 84.4', 0.7, 0.45)
    + relief([{ d: place(stylus, -16, 170, 92.4), f: F.gold, w: 1.1 }])
    + cut(place('M 52 -1.7 L 52 1.7', -16, 170, 92.4), 0.8), 56);
}

/** 🏰 a town's walls under siege: the curtain with its battlements, towers at the ends, and the gate between its two towers */
function walls(): string {
  const merlons = (x0: number, x1: number, y: number, k: number): string => {
    const w = (x1 - x0) / (2 * k - 1);
    return Array.from({ length: k }, (_, i) => rect(x0 + i * 2 * w, y, w, 5.4)).join(' ');
  };
  /** courses of squared blocks, each row's joints half a block along from the last */
  const courses = (x0: number, x1: number, y0: number, y1: number, h = 6.8, bw = 10): string => {
    const out: string[] = [];
    for (let y = y0 + h; y < y1 - 1; y += h) out.push(`M ${n(x0 + 0.8)} ${n(y)} L ${n(x1 - 0.8)} ${n(y)}`);
    for (let y = y0, r = 0; y < y1 - 1; y += h, r++) {
      for (let x = x0 + (r % 2 ? bw / 2 : bw); x < x1 - 2; x += bw) out.push(`M ${n(x)} ${n(y + 0.8)} L ${n(x)} ${n(Math.min(y + h, y1) - 0.8)}`);
    }
    return out.join(' ');
  };
  const towers: [number, number, number][] = [[95, 117, 38], [134, 153, 31], [167, 186, 31], [203, 225, 38]];
  const gate = 'M 153 86 L 153 68 C 153 59.6 167 59.6 167 68 L 167 86 Z';
  return rosettes(11.5, 46)
    + relief([{ d: rect(89, 86, 142, 5.4) }])
    + relief([{ d: `${rect(116, 51, 88, 35)} ${merlons(118, 133, 45.6, 3)} ${merlons(153.6, 166.4, 45.6, 2)} ${merlons(187, 202, 45.6, 3)}`, f: F.dark }], { sh: 0.25 })
    + cut(`${courses(117, 134, 51, 86)} ${courses(186, 203, 51, 86)} M 153 51 L 167 51`, 0.65, 0.4)
    + dot(gate, INK, 0.6)
    + cut('M 155.6 86 L 155.6 66 M 160 86 L 160 62.6 M 164.4 86 L 164.4 66 M 153.4 70 L 166.6 70 M 153.4 77 L 166.6 77', 0.8, 0.5, '#d8c493')
    + relief(towers.map(([a, b, top]) => ({ d: `${rect(a, top, b - a, 86 - top)} ${merlons(a - 1.4, b + 1.4, top - 5.4, 3)} ${rect(a - 1.8, top - 0.6, b - a + 3.6, 3)}` })))
    + cut(towers.map(([a, b, top]) => courses(a, b, top + 2.4, 86, 6.8, 7.3)).join(' '), 0.6, 0.38)
    + dot(towers.map(([a, b, top]) => rrect((a + b) / 2 - 1.5, top + 9, 3, 8, 1.4)).join(' '), INK, 0.7)
    + cut('M 151.4 86 L 151.4 67.4 C 151.4 57.2 168.6 57.2 168.6 67.4 L 168.6 86', 1.1, 0.9)
    + relief([{ d: poly(157.6, 58.6, 162.4, 58.6, 161.4, 63.4, 158.6, 63.4), f: F.gold, w: 0.8 }], { sh: 0.3 })
    + glint('M 96.4 40 L 96.4 84 M 135.4 33 L 135.4 84 M 168.4 33 L 168.4 84 M 204.4 40 L 204.4 84', 0.9, 0.45);
}

/** ⚓ a ship of war under sail and oar on a running sea: the curling stern, the ram at the bow, the painted eye */
function ship(): string {
  const hull = 'M 108 60.4 L 211 60.4 C 213.4 66.4 219 72 231 75.6 L 216.4 79.6 C 208 83 196 84.4 182 84.4 L 134 84.4 C 120 84.4 111 78 106 68 Z';
  const oars = Array.from({ length: 7 }, (_, i) => `M ${n(132 + i * 11.4)} 71 L ${n(121 + i * 11.4)} 91.4`).join(' ');
  const waves = Array.from({ length: 6 }, (_, i) => {
    const x = 96 + i * 22;
    return `M ${x} 92 C ${x + 4} 86 ${x + 12} 85 ${x + 15} 89.6 C ${x + 16.4} 92 ${x + 13.6} 93.4 ${x + 12} 91.4`;
  }).join(' ');
  return rosettes(11.5, 44)
    // rigging first, behind the sail and hull
    + cut('M 160 21 L 111.4 47 M 160 21 L 218 62', 0.8, 0.55)
    + relief([
      { d: 'M 160 61 L 160 21.6', rod: 3, f: SOLID.wood, w: 0.8 },
      { d: 'M 127 26.4 C 140 24.4 180 24.4 193 26.4', rod: 2.2, f: SOLID.wood, w: 0.7 },
      { d: 'M 129 27.6 C 142 25.8 178 25.8 191 27.6 C 195.6 37 195.6 45 192 53.6 C 178 51.6 142 51.6 128 53.6 C 124.4 45 124.4 37 129 27.6 Z', f: F.pale },
    ])
    + cut('M 143 26.6 C 141.6 35 141.6 44 142.6 52.2 M 160 26 L 160 51.6 M 177 26.6 C 178.4 35 178.4 44 177.4 52.2 M 127.4 36 C 142 34.2 178 34.2 193 36 M 126.6 44.6 C 142 42.8 178 42.8 193.6 44.6', 0.7, 0.55)
    + relief([
      { d: 'M 107.4 62.6 C 100.4 56.6 99.6 46.6 104.4 41.2 C 108.4 37.4 113.4 40.4 111.2 44.8', rod: 3.4, f: SOLID.gold, w: 0.8 },
      { d: oars, rod: 1.5, f: SOLID.wood, w: 0.55 },
      { d: hull, f: F.wood },
      { d: 'M 114.6 64 L 103.4 89.6', rod: 2.6, f: SOLID.wood, w: 0.7 },
      { d: 'M 106.6 82 L 101.4 93.4 L 99.4 92.6 L 102.6 81 Z', f: F.wood, w: 0.8 },
    ])
    + cut('M 109.6 66 L 214 66 M 116 72 L 210.4 72 M 218 77.4 L 230 75.8', 0.8, 0.6)
    + dot(Array.from({ length: 7 }, (_, i) => circ(132 + i * 11.4, 70.6, 1.2)).join(' '), INK, 0.8)
    + relief([{ d: rect(108, 58.4, 103, 3.2), f: F.gold, w: 0.9 }], { sh: 0.25 })
    + dot(circ(206, 66.2, 1.6)) + cut(ell(206, 66.2, 3.6, 2.4), 0.7, 0.8)
    + relief([{ d: `M 92 95 L 92 90.6 ${Array.from({ length: 6 }, (_, i) => `C ${96 + i * 22} 86.4 ${110 + i * 22} 86 ${114 + i * 22} 90.6`).join(' ')} L 228 90.6 L 228 95 Z`, f: F.dark, w: 1 }], { sh: 0.2 })
    + cut(waves, 0.9, 0.8)
    + glint('M 131 29 C 128 37 128 45 130.4 51', 1.1, 0.7);
}

/** ☧ Christ's monogram, the Chi and the Rho, in a victor's wreath, as it stands on shields and sarcophagi after Constantine */
function chirho(): string {
  const w = wreath(160, 50.4, 23, 10.6, 11);
  return sprigs(116, 34, 62, { berries: false, leaf: 11 })
    + ties(160, 77.4, 42, 9)
    + relief([{ d: circ(160, 50.4, 20.4), f: F.blood, w: 1.1 }], { sh: 0.25 })
    + cut(circ(160, 50.4, 17.4), 0.7, 0.5)
    + cut(w.stems, 1.2, 0.9)
    + relief([{ d: w.leaves, f: F.gold, w: 1 }])
    + cut(w.ribs, 0.6, 0.75)
    + relief([
      { d: 'M 160 34.6 L 160 66.4 M 148.4 40 L 171.6 60.8 M 171.6 40 L 148.4 60.8', rod: 3.2, f: SOLID.gold, w: 0.9 },
      { d: 'M 160 34.8 C 169.6 34.8 169.6 46.6 160 46.6', rod: 3, f: SOLID.gold, w: 0.9 },
    ], { sh: 0.3 })
    + glint('M 159.2 36 L 159.2 44', 0.8, 0.8);
}

/** ⚡ Jupiter's thunderbolt: the twin spindle bound at the middle, the forked bolts at either end, and the wings spread over it */
function fulmen(): string {
  const wing = 'M 156 51.6 C 150 46 142 38.6 135 30.6 C 131.4 26.4 127 24 121.4 23.6 C 122.4 27.4 124.2 30.4 127 32.6 C 124.6 33.6 125.4 36.4 128.6 38.4 C 127.8 40.6 129.6 42.6 133 44 C 133.2 46.4 135.6 48 139.4 48.6 C 141.4 51 145.6 52.4 150.4 52.6 Z';
  const feathers = 'M 127 32.6 L 135.6 34.2 M 128.6 38.4 L 137.6 39 M 133 44 L 141 43.4 M 139.4 48.6 L 145.6 46.6 M 151 46 C 145 42 139 36.4 133.4 29.6';
  const bolts = 'M 128 58 L 116 51.4 L 119.6 49.4 L 101 41 M 126 59 L 111 59 L 113.4 56.4 L 94 58 M 128 60 L 116 66.6 L 119.6 68.6 L 101 77';
  const heads = 'M 101 41 L 99.6 44.6 L 96.2 38.6 L 103 38.4 Z M 94 58 L 96.6 61 L 89.6 58 L 96.6 55 Z M 101 77 L 103 79.6 L 96.2 79.4 L 99.6 73.4 Z';
  return stars([[42, 30, 4.6], [58, 78, 5.4], [30, 58, 3.4], [72, 42, 3.4], [278, 30, 4.6], [262, 78, 5.4], [290, 58, 3.4], [248, 42, 3.4]])
    + relief([{ d: both(bolts), rod: 1.8, f: SOLID.gold, w: 0.65 }, { d: both(heads), f: F.gold, w: 0.8 }])
    + relief([{ d: both(wing), f: F.gold }])
    + cut(both(feathers), 0.85)
    + relief([
      { d: 'M 160 52 C 150 52 134 55.6 116 59 C 134 62.4 150 66 160 66 C 170 66 186 62.4 204 59 C 186 55.6 170 52 160 52 Z', f: F.gold },
      { d: rrect(152.6, 49.4, 14.8, 19.2, 3.2), f: F.gold, w: 1.2 },
    ])
    + cut('M 120 59 L 150 59 M 170 59 L 200 59 M 152.8 54.6 L 167.2 54.6 M 152.8 63.4 L 167.2 63.4', 0.75, 0.6)
    + relief([{ d: circ(160, 59, 3.4), f: F.gold, w: 0.9 }], { sh: 0.3 })
    + glint('M 124 57.6 C 136 55.4 146 53.8 152 53.4', 0.9, 0.8);
}

/** 🧺 the client's basket (sportula), of wicker, heaped with round loaves, a fig and grapes */
function basket(): string {
  const loaf = (x: number, y: number, r: number): string => relief([{ d: circ(x, y, r), f: F.clay }])
    + cut(Array.from({ length: 4 }, (_, i) => {
      const a = (i * Math.PI) / 4;
      return `M ${n(x + r * 0.78 * Math.cos(a))} ${n(y + r * 0.78 * Math.sin(a))} L ${n(x - r * 0.78 * Math.cos(a))} ${n(y - r * 0.78 * Math.sin(a))}`;
    }).join(' '), 0.8, 0.7) + cut(circ(x, y, r * 0.3), 0.7, 0.6);
  const grapes = [[187, 47.6], [192.4, 47.6], [184.4, 52], [189.8, 52], [195, 52], [187.2, 56.4], [192.4, 56.4]].map(([x, y]) => circ(x, y, 2.7)).join(' ');
  const body = 'M 126 58 L 194 58 C 192.6 72 188 83.6 178 88 L 142 88 C 132 83.6 127.4 72 126 58 Z';
  const weave: string[] = [];
  [64, 70, 76, 82].forEach((y, r) => {
    const half = 34 - (y - 58) * 0.36 - (y > 78 ? (y - 78) * 0.9 : 0);
    for (let x = 160 - half + (r % 2 ? 3 : 7.5); x < 160 + half - 2; x += 9) weave.push(`M ${n(x)} ${y - 5.2} C ${n(x + 2.4)} ${y - 3.4} ${n(x + 2.4)} ${y - 1.6} ${n(x)} ${y + 0.2}`);
  });
  return rosettes(11.5, 48)
    + zoom(1.16, relief([{ d: 'M 131 58 C 129 29 191 29 189 58', rod: 3.4, f: SOLID.wood, w: 0.8 }])
    + cut('M 131 58 C 129 29 191 29 189 58', 0.6, 0.5)
    + loaf(146, 51, 11) + loaf(170.6, 49.6, 10)
    + relief([{ d: grapes, f: F.blood, w: 0.8 }, { d: 'M 136 50 C 131 50 130.4 56 134 58 L 140 58 C 142.4 55 141 50 136 50 Z', f: F.gold, w: 0.9 }], { sh: 0.3 })
    + relief([{ d: body, f: F.wood }, { d: rrect(122, 54.4, 76, 6.2, 3), f: F.wood, w: 1.2 }])
    + cut(`M 127.4 64 L 192.6 64 M 128.6 70 L 191.4 70 M 130.6 76 L 189.4 76 M 134.4 82 L 185.6 82 ${weave.join(' ')}`, 0.75, 0.6)
    + cut(Array.from({ length: 12 }, (_, i) => `M ${n(126 + i * 6.2)} 55.6 L ${n(128.6 + i * 6.2)} 59.2`).join(' '), 0.7, 0.55)
    + relief([{ d: rrect(146, 87.4, 28, 3.6, 1.4), f: F.wood, w: 1 }], { sh: 0.3 })
    + glint('M 129 61 C 130 70 132.4 78 137 84', 1, 0.45), 60, -3);
}

/** 🏟 the amphitheatre: three storeys of arches and the attic over them, its curve turning away at either end */
function arena(): string {
  const N = 8;
  const xs = Array.from({ length: N + 1 }, (_, k) => 160 + 61 * Math.sin(((-76 + (k * 152) / N) * Math.PI) / 180));
  const tiers: [number, number][] = [[67.4, 85.6], [49.4, 64.6], [32.4, 46.6]];
  const arches: string[] = [];
  tiers.forEach(([top, bot]) => {
    for (let k = 0; k < N; k++) {
      const w = (xs[k + 1] - xs[k]) * 0.6;
      const l = (xs[k] + xs[k + 1]) / 2 - w / 2;
      const spring = top + w * 0.5 + 1.6;
      arches.push(`M ${n(l)} ${n(bot)} L ${n(l)} ${n(spring)} C ${n(l)} ${n(spring - w * 0.66)} ${n(l + w)} ${n(spring - w * 0.66)} ${n(l + w)} ${n(spring)} L ${n(l + w)} ${n(bot)} Z`);
    }
  });
  const windows = Array.from({ length: N }, (_, k) => (k % 2 ? '' : rect((xs[k] + xs[k + 1]) / 2 - (xs[k + 1] - xs[k]) * 0.15, 22.4, (xs[k + 1] - xs[k]) * 0.3, 4.2))).filter(Boolean).join(' ');
  const pilasters = xs.slice(1, -1).map((x) => `M ${n(x)} 31 L ${n(x)} 85.6`).join(' ');
  const body = `M ${n(xs[0])} 86 L ${n(xs[0])} 20.6 C 130 18.6 190 18.6 ${n(xs[N])} 20.6 L ${n(xs[N])} 86 Z`;
  return rosettes(11.5, 46)
    + relief([{ d: rrect(94, 86, 132, 5.2, 1.4) }, { d: body }])
    + `<path d="${rect(xs[6], 19, xs[8] - xs[6], 67)}" fill="#3a2810" opacity="0.1"/>`
    + dot(arches.join(' '), INK, 0.55)
    + cut(`${pilasters} M ${n(xs[0])} 30.4 L ${n(xs[N])} 30.4 M ${n(xs[0])} 47.6 L ${n(xs[N])} 47.6 M ${n(xs[0])} 65.6 L ${n(xs[N])} 65.6 M ${n(xs[0])} 49 L ${n(xs[N])} 49 M ${n(xs[0])} 67 L ${n(xs[N])} 67`, 0.75, 0.6)
    + dot(windows, INK, 0.5)
    + relief([{ d: xs.map((x) => rect(x - 1, 15.8, 2, 4.8)).join(' '), f: F.wood, w: 0.6 }], { sh: 0.25 })
    + glint(`M ${n(xs[0] + 1.2)} 22 L ${n(xs[0] + 1.2)} 84.6 M ${n(xs[0] + 2)} 31.6 L ${n(xs[3])} 31.6 M ${n(xs[0] + 2)} 50.2 L ${n(xs[3])} 50.2 M ${n(xs[0] + 2)} 68.2 L ${n(xs[3])} 68.2`, 0.9, 0.55);
}

/** 🐎 a horse's head and neck, as on the coins, in the racing bridle with its gilt bosses, between sprigs of the victor's laurel */
function horse(): string {
  const head = 'M 166 31 C 172 32 176.4 35 180 39 C 188 47 198 56.6 204 62.6 C 208.4 66.6 207.4 71.6 203 73 C 199 74.2 195 73.4 192 71.6 C 187 69.4 183 67 179 64.4 C 175 62.6 170.6 63.6 167.6 66.6 C 162.4 72.4 156.6 80.4 153 88.4 C 140 90.6 126 89.6 115.6 85.6 C 115.6 64 127.6 44.6 146 34.6 C 153.6 30.8 160 30 166 31 Z';
  const ear = 'M 162.6 32.6 C 159.6 27 159.2 22.4 160.4 17.6 C 164.6 20.6 167.4 25.4 168.4 31 Z';
  const mane: string[] = [];
  for (let i = 0; i < 11; i++) {
    const t = 0.04 + i * 0.09;
    const q = onQuad([163, 31.4], [126, 38], [116.6, 84], t);
    mane.push(place(leaf(12 - 3 * t, 3.4), q.deg + 148, q.x + 1.6, q.y + 2.4));
  }
  const forelock = [place(leaf(10, 2.6), 64, 166, 32.6), place(leaf(9, 2.4), 48, 168.6, 32.4)].join(' ');
  return sprigs(104, 28, 62)
    + relief([{ d: tp(ear, move(4.6, -0.4)), f: F.dark, w: 1.1 }])
    + relief([{ d: mane.join(' '), f: F.dark, w: 0.9 }])
    + relief([{ d: head }, { d: ear, w: 1.1 }])
    + cut('M 163.4 30.4 C 162.2 26.6 162 23.4 162.4 21', 0.7, 0.7)
    + relief([{ d: forelock, f: F.dark, w: 0.85 }], { sh: 0.25 })
    + cut('M 168.4 51.6 C 172.6 45.8 182.4 47.8 183.4 56 C 183.8 59.6 182 62.4 179.4 63.6 M 195.6 70.6 C 198 70.4 200.4 69.6 202.4 68 M 137 82 C 142 70 150 58 158 50 M 147 86.4 C 150 78 155 70 160 64', 0.8, 0.6)
    + dot(`${ell(180.8, 43.6, 2.6, 1.7)} M 200.4 63.6 C 202.4 62.8 204.6 64 204.4 66 C 202.6 65.6 201.2 65 200.4 63.6 Z`, INK, 0.9)
    + relief([
      { d: 'M 167.6 33.4 C 172 44 181.6 56 192.4 66.4 M 169 35.6 C 172.6 33.6 176.6 34.6 179.6 38 M 186.6 60.4 C 191.6 58.8 196.6 56.6 200.8 54.6 M 192.6 67.6 C 180 74 168 79.6 156 86.6', rod: 1.7, f: SOLID.blood, w: 0.6 },
      { d: `${circ(174.6, 46.2, 2.8)} ${circ(192.8, 67.6, 2.6)} ${circ(186.8, 60.4, 1.8)}`, f: F.gold, w: 0.8 },
    ], { sh: 0.3 })
    + glint('M 150 36.6 C 157 32.6 163 32 168 33.2 M 181 40.6 C 188.4 47.6 196 55 202.4 61', 1, 0.7);
}

/** 🗿 a portrait bust in marble on its pedestal, the head from the coins, the toga draped over the shoulder */
function bust(): string {
  const k = (d: string): string => tp(d, chain(scale(0.78), move(121, 4.6)));
  const drape = 'M 134 80.4 C 132.6 71 137.4 63.4 148 60 C 155 58 166 58.4 173 61 C 181.6 64.4 187.4 71.6 187.4 80.4 Z';
  return sprigs(112, 32, 62)
    + relief([{ d: k(HEAD), f: F.pale }, { d: k(HAIR), f: F.pale, w: 1 }])
    + dot(k('M 58.6 38.8 C 60.1 37.8 62.1 37.8 63.3 38.8 C 62.1 39.6 60.1 39.6 58.6 38.8 Z'))
    + cut(k('M 47 27.4 C 50 25.4 54 25 57 26.6 M 44.6 33 C 47.6 30.4 51.6 30 54.6 31.4 M 41.6 40.4 C 44 37.6 47.4 36.6 50.4 37.4 M 66.4 47.8 C 65 48.6 63.8 48.4 63 47.6'), 0.7, 0.7)
    + relief([{ d: drape, f: F.pale }])
    + cut('M 140 79.6 C 141 72 146 66 155 63 M 149 79.6 C 151 72 157 67 166 64.6 M 160 79.6 C 162.6 74 168 70 176 68.6 M 172 79.6 C 174 76.4 178 74.4 183 74', 0.8, 0.6)
    + relief([{ d: rect(152, 80.2, 18, 4.4), w: 1.1 }, { d: rrect(140, 84.4, 42, 6.4, 1.4) }, { d: rect(144, 90.6, 34, 2.8), w: 1 }])
    + glint('M 137.4 76 C 138 69.6 142.4 64.4 149 61.8', 1, 0.7);
}

/** 🐺 the she-wolf of the Lupercal, standing, her head turned to the wind */
function wolf(): string {
  const far = 'M 131 58 L 126 72 L 131 88 L 138 90.4 H 125 L 118 73 L 121 56 Z M 178 58 L 176 74 L 178 88 L 184 90.4 H 171 L 169 72 L 168 58 Z';
  const body = 'M 116 45 C 124 37.6 142 40.6 158 40 C 168 39.4 175 33 181.6 25 L 184 16.6 L 189.4 23 C 196 25.4 203.6 30.4 210.8 33.4 C 213.4 35 212.6 38.8 209.4 39.6 C 203.6 41 199 42.4 195.6 45.6 C 194.4 52.6 191.6 58 189.6 63 L 189 87.4 L 195.4 90.4 H 181.6 L 180.4 66 C 172 65.6 156 63.6 142 60.4 C 139 64.6 137.6 68.6 138.6 73 L 143.4 87.4 L 149.6 90.4 H 136 L 128.6 73.6 C 124 66 116.6 56 116 45 Z';
  const tail = 'M 118.6 43 C 109 44 104 52 103.4 62 C 103 69 100.4 73.4 96.6 76.4 C 104.6 77.4 110.6 72 111.6 63 C 112.4 56 114.4 52.4 119 51 Z';
  return sprigs(90, 28, 62, { count: 5, leaf: 10 })
    + relief([{ d: far, f: F.dark, w: 1.1 }, { d: tail, f: F.dark }])
    + relief([{ d: body }, { d: 'M 185.4 24.4 L 185.6 17.4 L 190.4 24 Z', f: F.dark, w: 0.9, flat: true }])
    + cut('M 178 34 C 180 42 178 50 174 56 M 172.6 39 C 174 45 172.6 50 170 54 M 184.6 40.6 C 186.4 47 185 54 181.6 59 M 124 46 C 130 50 133 56 132.6 62 M 211.6 37.4 C 207.6 37.6 204.4 37.4 201.6 36.4 M 146 60.4 L 146.6 64 M 153 62 L 153.6 65.6 M 160 63.4 L 160.6 67', 0.85, 0.7)
    + dot(`${ell(194.8, 30.4, 1.7, 1.2)} ${ell(210.6, 34.6, 1.7, 1.3)}`)
    + glint('M 121 43.4 C 130 40.6 146 42.4 158 41.8 C 166 41.2 172 37.6 177 32.6', 1, 0.8);
}

/** 🏔 the mountains and the road that climbs them */
function peaks(): string {
  return relief([{ d: 'M 26 88 L 66 46 L 80 58 L 100 34 L 128 66 L 140 88 Z M 182 88 L 204 52 L 222 38 L 240 58 L 252 48 L 294 88 Z', f: F.dark, w: 1.1 }])
    + relief([{ d: 'M 92 90 L 138 40 L 148 46 L 166 21 L 186 48 L 196 42 L 236 90 Z' }])
    + relief([{ d: 'M 166 21 L 178 37.4 L 171.4 35.4 L 166.4 41 L 160.4 34.6 L 154.6 37.6 Z M 138 40 L 143.4 43.2 L 139.6 49.4 L 135.6 46.6 L 130.6 48.2 Z', f: F.pale, w: 0.9 }], { sh: 0.2 })
    + cut('M 178 40 L 186 58 L 184 70 L 192 84 M 166 44 L 170 58 L 165 68 M 148 50 L 146 62 L 152 72 M 130 54 L 124 68 L 128 80 M 198 48 L 204 62 L 214 76 M 212 46 L 216 58 M 68 50 L 72 62 M 252 54 L 258 66', 0.85, 0.6)
    + relief([{ d: 'M 140 90 C 162 86 172 80 158 75 C 146 71 152 66 162 64.6', rod: 3, f: SOLID.gold, w: 0.7 }], { sh: 0.25 })
    + relief([{ d: rect(27, 87.6, 266, 4), w: 1 }]);
}

/** 🪓 the fasces: rods bound with red straps about the axe */
function fasces(): string {
  const rods = Array.from({ length: 9 }, (_, i) => rrect(98, 43.6 + i * 2.6, 128, 3, 1.2)).join(' ');
  const strap = (x: number): string => `M ${x} 42 V 70.6`;
  return rosettes(12, 48)
    + relief([{ d: 'M 192 45 C 190 36 184 30 176 25.4 C 189 19.4 207 19.4 220 25.4 C 212 30 206 36 204 45 Z', f: F.pale }])
    + cut('M 181 26 C 190 23 206 23 215 26', 0.8, 0.6)
    + relief([{ d: rods, f: F.wood, w: 0.9 }])
    + relief([{ d: [106, 130, 154, 178, 216].map(strap).join(' '), rod: 3.6, f: SOLID.blood, w: 0.8 }], { sh: 0.3 })
    + cut('M 108 43 L 128 70 M 132 43 L 152 70 M 156 43 L 176 70 M 180 43 L 214 70', 1.6, 0.85, '#8c1c13')
    + relief([{ d: place(leaf(17, 5), -150, 98, 55) + ' ' + place(leaf(17, 5), 180, 97, 57) + ' ' + place(leaf(17, 5), 150, 98, 59), f: F.gold, w: 0.9 }])
    + glint('M 110 45 H 190', 1, 0.7);
}

/** 🪑 the curule chair, its curved legs crossed, with a cushion on the seat */
function sella(): string {
  const leg = 'M 122 50 C 124 66 146 70 160 74 C 176 78 190 82 194 91 H 184 C 178 84 166 82 156 79 C 138 74 116 68 114 50 Z';
  return sprigs(100, 30, 60)
    + relief([{ d: tp(leg, mirror()), f: F.dark }])
    + relief([{ d: leg }])
    + relief([{ d: circ(160, 76.6, 4.2), f: F.gold, w: 1 }, { d: rrect(108, 43.6, 104, 7, 2) }])
    + relief([{ d: 'M 114 43 C 110 38 112 33.4 118 33 C 140 30.6 180 30.6 202 33 C 208 33.4 210 38 206 43 Z', f: F.blood }, { d: `${circ(112.4, 42.6, 2.4)} ${circ(207.6, 42.6, 2.4)}`, f: F.gold, w: 0.8 }])
    + relief([{ d: `${rrect(180, 89.4, 20, 3.6, 1)} ${rrect(120, 89.4, 20, 3.6, 1)}`, w: 1 }])
    + cut('M 124 38 C 146 35.6 174 35.6 196 38', 0.8, 0.6)
    + glint('M 112 45.6 H 206', 1, 0.8);
}

/** 🥁 the drum and cymbals of the Great Mother, with her pine */
function tympanum(): string {
  return sprigs(104, 30, 62)
    + relief([{ d: circ(150, 54, 31), f: F.blood }, { d: circ(150, 54, 25.6), f: F.pale, w: 1.1 }])
    + cut(`${circ(150, 54, 17)} ${circ(150, 54, 8)}`, 0.9, 0.55)
    + relief([{ d: Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5; return circ(150 + 28.3 * Math.cos(a), 54 + 28.3 * Math.sin(a), 1.7); }).join(' '), f: F.gold, w: 0.7 }], { sh: 0.2 })
    + relief([{ d: circ(193.6, 69, 17), f: F.gold }])
    + relief([{ d: circ(193.6, 69, 5.4), f: F.gold, w: 1 }, { d: 'M 193.6 69 C 200 62 208 58 214 50', rod: 1.8, f: SOLID.blood, w: 0.6 }])
    + glint('M 129 44 C 133 36.6 139 32.6 146 31', 1.1, 0.8);
}

/** 🐔 a hen of the sacred chickens, at her grain */
function hen(): string {
  const body = 'M 122 46 C 112 40 108 31 111 23 C 118 26 124 30 128 36 C 138 42 152 42 163 35 C 168 30 169 25 175 22.6 C 183 20.6 189 25.6 188.4 32 L 197 35.4 L 188.4 38.4 C 188 52 183 66 168 72 C 154 77 138 74 130 65 C 125 59 123 52 122 46 Z';
  return rosettes(12, 48)
    + relief([{ d: 'M 148 72 L 146 86 M 146 86 L 139 89 M 146 86 L 153 89 M 160 72 L 161 86 M 161 86 L 154 89 M 161 86 L 168 89', rod: 1.8, f: SOLID.gold, w: 0.7 }])
    + relief([{ d: 'M 174 23.4 C 172 17 176 14.6 178.4 18.4 C 180 13.6 185 14.6 184.4 19.4 C 188 17.6 190 21.6 186.6 25.4 Z M 187.4 38 C 192 41 191 47 187 46.4 C 184.4 45.6 185 41 187.4 38 Z', f: F.blood, w: 1 }])
    + relief([{ d: body }, { d: 'M 134 50 C 144 46 158 48 166 55 C 160 64 146 66 136 60 C 132 57 132 53 134 50 Z', f: F.dark, w: 1.1 }])
    + cut('M 140 53 C 148 52 154 54 160 57 M 139 57 C 146 56.6 151 58 156 60 M 114 27 C 118 32 122 37 126 40 M 112 32 C 116 37 120 41 124 44 M 176 44 C 175 50 172 56 168 60', 0.8, 0.65)
    + dot(circ(181.4, 29.6, 1.6))
    + dot([[196, 88], [202, 86.6], [207, 89], [190, 90], [213, 87.4]].map(([x, y]) => ell(x, y, 1.9, 1.2)).join(' '), '#8a6417')
    + cut('M 100 90.6 H 222', 1.1, 0.6);
}

/** 🌸 a garland of leaves and roses, hung for a feast or a tomb */
function garland(): string {
  const [p0, p1, p2]: Pt[] = [[62, 28], [160, 98], [258, 28]];
  const leaves: string[] = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const q = onQuad(p0, p1, p2, t);
    const dir = t < 0.5 ? q.deg : q.deg + 180;
    for (const side of [-1, 1]) leaves.push(place(leaf(9 + 7 * Math.sin(Math.PI * t)), dir + side * 42, q.x, q.y));
  }
  const roses = [0.16, 0.32, 0.5, 0.68, 0.84].map((t, i) => ({ ...onQuad(p0, p1, p2, t), r: [7.6, 9.4, 11.4, 9.4, 7.6][i] }));
  const ends = [62, 258].map((x) => `M ${x} 28 C ${x - 4} 38 ${x + 4} 46 ${x - 2} 58`).join(' ');
  return relief([{ d: ends, rod: 2.6, f: SOLID.blood, w: 0.7 }, { d: leaves.join(' '), w: 0.9 }, { d: `${circ(62, 28, 3)} ${circ(258, 28, 3)}`, f: F.gold, w: 0.9 }])
    + relief(roses.map(({ x, y, r }) => ({ d: Array.from({ length: 5 }, (_, i) => place(leaf(r, r * 0.6), i * 72 - 90, x, y)).join(' '), f: F.blood, w: 0.9 })), { sh: 0.3 })
    + relief(roses.map(({ x, y, r }) => ({ d: circ(x, y, r * 0.28), f: F.gold, w: 0.8 })), { sh: 0.2 });
}

// ——— the catalogue ———

const MOTIFS: Record<string, () => string> = {
  scroll, temple, scales, altar, eagle, labarum, dagger, hands, swords, scutum, purse, amphora, lamp, cista,
  wreath: laurelWreath, diadem, rostra, masks, krater, wheat, urn, serpent, dice, chains, door, eye, letter, coins, dove, ring, victory, moon,
  bulla, tablets, walls, ship, chirho, fulmen, basket, arena, horse, bust,
  wolf, peaks, fasces, sella, tympanum, hen, garland,
};

const GLYPHS = new Map<string, string>(Object.entries({
  '📜': 'scroll', '🏛': 'temple', '⚖': 'scales', '🔥': 'altar', '🦅': 'eagle', '🗡': 'dagger', '🤝': 'hands', '⚔': 'swords',
  '🛡': 'scutum', '💰': 'purse', '🏺': 'amphora', '🕯': 'lamp', '🗳': 'cista', '👑': 'wreath', '🗣': 'rostra', '🎭': 'masks',
  '🍷': 'krater', '🌾': 'wheat', '⚱': 'urn', '🐍': 'serpent', '🎲': 'dice', '⛓': 'chains', '🚪': 'door', '👁': 'eye',
  '✉': 'letter', '🪙': 'coins', '🕊': 'dove', '💍': 'ring', '🏆': 'victory', '🌙': 'moon',
  // the new drawings
  '👦': 'bulla', '👶': 'bulla', '🧒': 'bulla', '🍼': 'bulla', '🎓': 'bulla', '🪒': 'bulla', '🧥': 'bulla',
  '🧾': 'tablets', '✍': 'tablets', '🧮': 'tablets', '📊': 'tablets', '📈': 'tablets', '📉': 'tablets', '📏': 'tablets', '✒': 'tablets',
  '🏰': 'walls', '🏕': 'walls',
  '⚓': 'ship', '⛵': 'ship', '🚢': 'ship', '🌊': 'ship', '⛈': 'ship', '🏴': 'ship',
  '☧': 'chirho', '⛪': 'chirho', '✝': 'chirho', '💧': 'chirho',
  '⚡': 'fulmen', '🌩': 'fulmen', '🌬': 'fulmen',
  '🏟': 'arena', '🦁': 'arena',
  '🗿': 'bust',
  '🐎': 'horse', '🏇': 'horse', // the knight's horse, the October Horse, the racehorse of the Circus
  '🧺': 'basket', '🍞': 'basket', '🎁': 'basket', // the dole, the market, gifts to the rich and childless
  // other images that mean what an existing drawing shows
  '📨': 'letter', '🖋': 'letter', '🔓': 'letter', // a letter come, a will written and sealed, a will opened
  '📚': 'scroll', '📖': 'scroll', '📦': 'scroll', '🪶': 'scroll', // books were rolls; a poet's verses
  '🌿': 'victory', '🏅': 'victory', '🗽': 'victory', // crowns of honour; the statue of Victory in the Curia
  '🤒': 'serpent', '🌀': 'serpent', '🦶': 'serpent', // sickness: the staff of Asclepius
  '☠': 'urn', '⚰': 'urn', '🪦': 'urn',
  '🌑': 'moon', '✨': 'moon', // the moon eclipsed, black bile at night, the stars of a horoscope
  '🌅': 'door', '🗝': 'door', '🏡': 'door', '🏠': 'door', // the morning call at the patron's door; keys and houses
  '👛': 'purse',
  '🐂': 'altar', '🔮': 'altar', '🏮': 'altar', '🪨': 'altar', // sacrifice, the haruspex, the crossroads shrines, the oath on Jupiter's stone
  '🍇': 'krater', '🍽': 'krater',
  '🎶': 'masks',
  '💌': 'ring',
  '🏹': 'swords',
  '🌇': 'rostra', // speaking out the day
  '🙏': 'hands', '🧑‍🤝‍🧑': 'hands',
  '𓋹': 'temple', '🧱': 'temple', senate: 'temple',
  '🏃': 'chains', // the runaway and the slave-catchers
  // drawings of December 2026, and the images they serve
  '🐺': 'wolf', '🥁': 'tympanum', '🐔': 'hen', '🪑': 'sella',
  '🏔': 'peaks', '⛰': 'peaks', '🗺': 'peaks', '🛤': 'peaks', '🧳': 'peaks', '🌲': 'peaks', '❄': 'peaks', '🐪': 'peaks', // marches, roads and journeys
  '🪓': 'fasces', '🪵': 'fasces', // the axe; the rods of a hard centurion and a hard schoolmaster
  '🌸': 'garland', '💐': 'garland', '🍂': 'garland', '🌱': 'garland',
  // images that mean what an older drawing shows
  '🏝': 'ship', '🐊': 'ship', '👪': 'ring', '🛏': 'lamp', '💔': 'swords', '☀': 'tablets',
  '🤫': 'eye', '🗯': 'eye', '👂': 'eye', // whispers and what is overheard
  '⛺': 'walls', '🏗': 'walls', '🌫': 'moon', '🫘': 'moon', // camps and works; dreams, fog and the beans of the Lemuria at midnight
  '🐘': 'basket', '💎': 'basket', '🐟': 'basket', // the gifts of embassies; the fish the lictors seize
  '🧑‍🎓': 'scroll', '🎩': 'scroll', // a pupil; a freedman's papers
  '🔱': 'temple', '🎆': 'altar', '✋': 'rostra', '📣': 'rostra', '📢': 'rostra', '👏': 'rostra',
  '👥': 'hands', '🖌': 'door', '🏚': 'door', '😤': 'door',
  '🚰': 'amphora', '♨': 'amphora', '🛁': 'amphora', // water, and the oil flask of the baths
  '🔨': 'bust', '👴': 'bust', // statues thrown down or sold; an old man
  '🐕': 'bulla', '👊': 'bulla', '🪜': 'chains', '🐄': 'wheat',
  '🪖': 'scutum', '⚜': 'scutum', '🎖': 'victory', '🍺': 'krater', '🍯': 'krater', '🦂': 'dagger',
  '🌋': 'peaks', '🌘': 'moon', '📋': 'tablets', '⚫': 'hands', '🌕': 'moon', '🪝': 'walls', '📐': 'scroll', '🧎': 'hands', '🌐': 'temple', '🌧': 'amphora', // the lives near to you and the great days (R542, R543)
  '🔑': 'door', '🏪': 'door', '🥈': 'coins', '🩸': 'swords', '🍲': 'krater',
}));

/** the emoji that have a carved panel, without their variation selectors */
export const VIGNETTE_GLYPHS: readonly string[] = [...GLYPHS.keys()];

const bare = (glyph: string): string => glyph.replace(/[\uFE0E\uFE0F]/g, '').trim();

/** the drawing a glyph gets in a given year: the eagle and the wreath change with Constantine */
function motifKey(glyph: string, year: number): string | null {
  const key = GLYPHS.get(bare(glyph));
  if (!key) return null;
  if (key === 'eagle' && year >= 312) return 'labarum';
  if (key === 'wreath' && year >= 324) return 'diadem';
  // before there were Christians a cross is only the gallows of slaves and pirates
  if (key === 'chirho' && bare(glyph) === '✝' && year < 30) return 'chains';
  return key;
}

export const hasVignette = (glyph: string): boolean => GLYPHS.has(bare(glyph));

const cache = new Map<string, string>();

/**
 * The carved panel for an event's emoji as SVG markup (set it as innerHTML), or null if the emoji has none.
 * 320×110, width 100%, all its colours inside it; the same emoji in the same era is drawn once.
 */
export function vignetteFor(glyph: string, year: number): string | null {
  const key = motifKey(glyph, year);
  if (!key) return null;
  const hit = cache.get(key);
  if (hit) return hit;
  const body = defs() + panel() + MOTIFS[key]();
  const out = (`<svg viewBox="0 0 ${VW} ${VH}" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" style="display:block">`
    + body + '</svg>').replace(/VG-/g, `vg-${key}-`);
  cache.set(key, out);
  return out;
}

/** what the picture's sign suggests, for an event whose words say little */
export const SIGNS: Record<string, PlaceId> = {
  '✉': 'study', '📜': 'study', '📨': 'study', '🧾': 'study', '📖': 'study', '🖋': 'study', '🧮': 'study', '💰': 'study', '🪙': 'study', '⚔': 'camp', '🛡': 'camp', '🦅': 'camp', '⛺': 'camp', '🏕': 'camp', '🏹': 'camp', '🏰': 'town',
  '⚖': 'court', '🗳': 'campus', '🏛': 'forum', '🗣': 'forum', '📣': 'forum', '✋': 'forum', '🔥': 'street', '🧱': 'street', '👑': 'palace', '⚱': 'tomb', '☠': 'tomb', '🤝': 'atrium', '🕯': 'atrium', '🏺': 'atrium', '🗡': 'street', '⛓': 'prison', '🌾': 'farm', '🐂': 'farm', '🍇': 'farm', '🌿': 'farm',
  '🐎': 'road', '🚪': 'porch', '🧺': 'porch', '🎭': 'theatre', '🍷': 'dinner', '🍽': 'dinner', '💍': 'garden', '🕊': 'temple', '🙏': 'temple', '⚡': 'temple', '👁': 'temple', '🌩': 'temple', '🏆': 'forum', '⚓': 'harbour', '⛵': 'ship', '🌊': 'ship', '👦': 'atrium', '👶': 'nursery', '🍼': 'nursery', '🤒': 'sickroom', '🛏': 'sickroom', '🩺': 'sickroom', '🏟': 'arena',
  '🏇': 'circus', '🐘': 'circus', '⛪': 'church', '✝': 'church', '☧': 'church', '🎓': 'school', '🏠': 'atrium', '🪑': 'curia', '🗝': 'atrium', '👛': 'study', '🎁': 'atrium', '🤫': 'garden', '🏝': 'town', '🎲': 'dinner', '👴': 'atrium',
};

/** a small picture for each temper a man may be born with, from the carved panels of the events */
const NATURE_SIGN: Record<string, string> = {
  ambitious: '🪑', content: '🕯', honest: '🤝', deceitful: '🎭', brave: '⚔', craven: '🚪', diligent: '🌾', lazy: '🍷', pious: '🔥', cynical: '🐔', greedy: '💰', generous: '🧺',
  wrathful: '⚡', calm: '🕊', charismatic: '🗣', scholarly: '📜', shrewd: '🧾', robust: '🐎', sickly: '🐍',
};
export const natureVignette = (id: string, year: number): string | null => vignetteFor(NATURE_SIGN[id] ?? '', year);
