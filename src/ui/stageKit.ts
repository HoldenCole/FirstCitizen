// What the plates of the stage are drawn with (ui/stageArt.ts, ui/stageBattle.ts): the sheet's size, the cast of figures,
// and the country and buildings that more than one of them needs. Pure strings; the irregularities come from a fixed series.
import { cloud, drawn, fill, hatch, line, n, rect, series, type Pt } from './titleScene';

export const W = 1600, H = 620;

/** The cast of one plate: each figure defined once, then placed. */
export class Cast {
  private made = new Map<string, string>();
  constructor(private key: string) {}
  put(id: string, draw: () => string, x: number, y: number, k: number, flip = false, cls = ''): string {
    if (!this.made.has(id)) this.made.set(id, draw());
    return `<use href="#${this.key}-${id}" transform="translate(${n(x)} ${n(y)}) scale(${flip ? -k : k} ${k})"${cls ? ` class="${cls}"` : ''}/>`;
  }
  defs(): string { return `<defs>${[...this.made].map(([id, d]) => `<g id="${this.key}-${id}">${d}</g>`).join('')}<clipPath id="st-seat"><rect x="-80" y="-200" width="260" height="170"/></clipPath></defs>`; }
}

/** the burin's level sky, closer towards the horizon, with a low sun */
export function sky(horizon: number, sun?: [number, number, number], night = false): string {
  const r = series(night ? 31 : 13), out: string[] = [];
  for (let y = 10, gap = 13; y < horizon; y += gap, gap = Math.max(5.5, gap * 0.975)) {
    let d = '';
    for (let x = -40 - r() * 60; x < W + 20;) { const len = 110 + r() * 380; d += `M ${n(x)} ${n(y)} q ${n(len / 2)} ${n((r() - 0.5) * 3)} ${n(len)} 0 `; x += len + 8 + r() * 40; }
    out.push(line(d, 0.6 + (y / horizon) * 0.6, 0.22 + (y / horizon) * 0.24));
  }
  let bands = '';
  if (sun) for (let y = sun[1] - sun[2], i = 0; y < sun[1] + sun[2]; y += Math.max(5, 11 - i * 0.4), i++) { const half = Math.sqrt(Math.max(0, sun[2] ** 2 - (y - sun[1]) ** 2)); bands += `M ${n(sun[0] - half)} ${n(y)} H ${n(sun[0] + half)} `; }
  return fill(rect(0, 0, W, H), 'low') + (sun ? `<circle cx="${sun[0]}" cy="${sun[1]}" r="${sun[2]}" fill="var(--ts-${night ? 'glint' : 'sun'})"/>` : '') + out.join('') + (sun && !night ? line(bands, 1.4, 0.5, 'glow') : '');
}
/** a line of hills: points joined softly, hatched on their right sides */
export function hills(y: number, rise: number, seed: number, c: string, o = 0.6): string {
  const r = series(seed); let d = `M 0 ${y}`, x = 0, last = y, cut = '';
  while (x < W) { const w = 130 + r() * 230, top = y - rise * (0.35 + r() * 0.65); d += ` C ${n(x + w * 0.35)} ${n(last)} ${n(x + w * 0.4)} ${n(top)} ${n(x + w * 0.6)} ${n(top)} S ${n(x + w * 0.9)} ${n(y - rise * 0.12)} ${n(x + w)} ${n(y - rise * 0.15)}`; for (let i = 0; i < 9; i++) cut += `M ${n(x + w * 0.62 + i * w * 0.035)} ${n(top + i * rise * 0.07 + 5)} l ${n(5 + i)} ${n(rise * 0.2 + r() * 12)} `; last = y - rise * 0.15; x += w; }
  return drawn(`${d} L ${W + 20} ${H} L 0 ${H} Z`, c, 1) + line(cut, 0.9, o);
}
/** the field: turned earth and grass, wider strokes nearer */
export function ground(y: number, c: string, seed: number, snow = false): string {
  const r = series(seed); let near = '', tuft = '';
  for (let yy = y + 8, gap = 7; yy < H; yy += gap, gap *= 1.09) for (let x = -20 + r() * 80; x < W;) { const len = 20 + r() * 80 + (yy - y) * 0.2; near += `M ${n(x)} ${n(yy)} q ${n(len / 2)} ${n((r() - 0.5) * 7)} ${n(len)} 0 `; x += len + 20 + r() * 90; }
  for (let i = 0; i < (snow ? 30 : 110); i++) { const x = r() * W, yy = y + 14 + r() ** 0.7 * (H - y), k = 0.5 + ((yy - y) / (H - y)) * 1.1; tuft += `M ${n(x)} ${n(yy)} q ${n(-3 * k)} ${n(-6 * k)} ${n(-5 * k)} ${n(-9 * k)} M ${n(x)} ${n(yy)} q 0 ${n(-7 * k)} ${n(1 * k)} ${n(-12 * k)} M ${n(x)} ${n(yy)} q ${n(3 * k)} ${n(-5 * k)} ${n(6 * k)} ${n(-8 * k)} `; }
  return fill(rect(0, y, W, H - y), snow ? 'marble' : c) + line(`M 0 ${y} H ${W}`, 1.2, 0.8) + line(near, 0.9, 0.5) + line(tuft, 1.1, 0.7);
}
export function fir(x: number, y: number, k: number, bare = false): string {
  if (bare) return line(`M ${n(x)} ${n(y)} L ${n(x + 2 * k)} ${n(y - 80 * k)}`, 5 * k, 1, 'near') + line(`M ${n(x)} ${n(y - 34 * k)} l ${n(-16 * k)} ${n(-20 * k)} M ${n(x + k)} ${n(y - 46 * k)} l ${n(18 * k)} ${n(-22 * k)} M ${n(x + k)} ${n(y - 60 * k)} l ${n(-12 * k)} ${n(-18 * k)} M ${n(x + 11 * k)} ${n(y - 59 * k)} l ${n(3 * k)} ${n(-15 * k)}`, 2 * k, 1, 'near');
  let d = `M ${n(x)} ${n(y - 122 * k)}`; const s: Pt[] = [[10, 96], [5, 95], [18, 68], [10, 67], [27, 36], [14, 36], [33, 8]];
  for (const [a, b] of s) d += ` L ${n(x + a * k)} ${n(y - b * k)}`; for (const [a, b] of [...s].reverse()) d += ` L ${n(x - a * k)} ${n(y - b * k)}`;
  return drawn(rect(x - 3 * k, y - 10 * k, 6 * k, 12 * k), 'near', 0.8) + drawn(`${d} Z`, 'leaf', 1.1) + hatch(`${d} Z`, 'h2', 0.9);
}
/** lamplight, as an engraver cuts it: short strokes going out */
export function shine(x: number, y: number, r0: number, r1: number): string { let d = ''; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, k = i % 2 ? 0.72 : 1; d += `M ${n(x + Math.cos(a) * r0)} ${n(y + Math.sin(a) * r0)} L ${n(x + Math.cos(a) * r1 * k)} ${n(y + Math.sin(a) * r1 * k)} `; } return line(d, 1.5, 0.75, 'lampline'); }
/** dust or smoke: heaped curls */
export function dust(x: number, y: number, w: number, k: number, c = 'cloud'): string { return cloud(x, y, w, k).replace(/--ts-cloud/g, `--ts-${c}`); }
export function wall(x: number, y: number, w: number, h: number, c = 'wall'): string {
  let teeth = ''; for (let i = 0; i * 26 < w - 14; i++) teeth += `${rect(x + i * 26 + 3, y - h - 13, 15, 14)} `;
  return drawn(teeth, c, 1.3) + drawn(rect(x, y - h, w, h), c, 1.5) + hatch(rect(x, y - h, w, h), 'brick', 0.7) + line(`M ${x} ${y - h + 7} H ${x + w}`, 1.2, 0.7);
}
export function tower(x: number, y: number, w: number, h: number, c = 'wall'): string { return wall(x, y, w, h, c) + hatch(rect(x + w * 0.62, y - h, w * 0.38, h), 'h2') + fill(`${rect(x + w * 0.3, y - h + 28, 7, 18)} ${rect(x + w * 0.62, y - h + 28, 7, 18)}`, 'hole'); }

