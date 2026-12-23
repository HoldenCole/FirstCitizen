// What the plates of the stage are drawn with (ui/stageArt.ts, ui/stageBattle.ts): the sheet's size, the cast of figures,
// and the country and buildings that more than one of them needs. Pure strings; the irregularities come from a fixed series.
import type { MeLook, Pose } from '../engine/stage';
import type { Weather } from '../engine/sceneAir';
import type { Drape, Own } from './stageFigures';
import { cloud, drawn, fill, hatch, line, n, rect, series, type Pt } from './titleScene';

export const W = 1600, H = 620;

/** The base of a face on the plates, which the tint of a man's own skin is laid over (the tints of ui/looks.ts). */
const FLESH = [230, 186, 146];
const rgb = (c: readonly number[]): string => `rgb(${c.map((x) => Math.round(x)).join(' ')})`;
const mixed = (c: readonly number[]): string => `color-mix(in srgb, ${rgb(c)} var(--me-k, 100%), #1c0f08)`;
const flesh = (tint: readonly number[]): string => mixed(FLESH.map((x, i) => (x * tint[i]) / 255));
/** ink lines in the hair: lighter than dark hair, darker than fair */
const strand = (c: readonly number[]): string => mixed(c.map((x) => (c[0] + c[1] + c[2] > 330 ? x * 0.62 : Math.min(255, x * 1.55 + 26))));

/** The colours of one man's own skin and hair, for a figure drawn outside a plate (ui/curia.tsx). */
export const colours = (m: Pick<MeLook, 'skin' | 'hairRgb' | 'beardRgb'>): Record<string, string> => ({ '--ts-skin': flesh(m.skin), '--ts-hair': mixed(m.hairRgb), '--ts-hairline': strand(m.hairRgb), '--ts-beard': mixed(m.beardRgb) });

/** The cast of one plate: each figure defined once, then placed. The player, and whoever else the scene is about, are put
 *  in with `mine` and `key`, which remember where they stand, so that the window can keep them in view (`box`). */
export class Cast {
  private made = new Map<string, string>();
  private seen: [number, number, number, number][] = [];
  constructor(private key: string, private me?: MeLook, private small = false, private pose?: Pose) {}
  /** he, and nobody else, has a red line under his feet */
  mark(x: number, y: number, k: number): string { const w = 27 * k, h = 2.7 * k; return `<path class="st-mark-me" d="M ${n(x - w)} ${n(y + 1.5 * k)} C ${n(x - w * 0.4)} ${n(y + 1.5 * k + h)} ${n(x + w * 0.5)} ${n(y + 1.5 * k + h)} ${n(x + w * 1.1)} ${n(y + 0.8 * k)} C ${n(x + w * 0.5)} ${n(y + 1.5 * k + h * 2.2)} ${n(x - w * 0.4)} ${n(y + 1.5 * k + h * 2.2)} ${n(x - w)} ${n(y + 1.5 * k)} Z"/>`; }
  /** The player. `draw` is given his hair and beard and what he may wear, to lay over what the scene asks of him (a man in
   *  mourning, on trial or in arms is dressed by the day); `mark` moves the line, or leaves it out. */
  mine(id: string, draw: (own: { own?: Own }, dress: Partial<Drape>) => string, x: number, y: number, k: number, flip = false, mark: [number, number, number] | false = [x, y, k]): string {
    if (this.small) { k *= 0.72; if (mark) mark = [mark[0], mark[1], mark[2] * 0.72]; }
    const m = this.me, own = m ? { own: { hair: m.hair, beard: m.beard, ...(this.pose ? { pose: this.pose } : {}) } } : {};
    const dress: Partial<Drape> = m?.rank === 'picta' ? { cloth: 'red', gold: true, border: false } : m?.rank === 'border' ? { border: true } : m?.rank === 'stripe' ? { stripe: true } : {};
    this.box(x - 30 * k, y - (id === 'hero' ? 90 : 106) * k, x + 30 * k, y + 8 * k);
    const css = m ? ` style="--ts-skin:${flesh(m.skin)};--ts-hair:${mixed(m.hairRgb)};--ts-hairline:${strand(m.hairRgb)};--ts-beard:${mixed(m.beardRgb)}"` : '';
    return `<g class="st-me"${css}>${mark ? this.mark(...mark) : ''}${this.put(`me-${id}`, () => draw(own, dress), x, y, k, flip)}</g>`;
  }
  /** his wife, with her own colours */
  wife(id: string, draw: () => string, x: number, y: number, k: number, flip = false): string {
    const w = this.me?.wife, o = this.put(id, draw, x, y, k, flip);
    return w ? `<g style="--ts-skin:${flesh(w.skin)};--ts-hair:${mixed(w.hairRgb)};--ts-hairline:${strand(w.hairRgb)}">${o}</g>` : o;
  }
  /** somebody the scene is about, who must be in the picture whatever the shape of the window */
  must(id: string, draw: () => string, x: number, y: number, k: number, flip = false): string {
    this.box(x - 30 * k, y - 106 * k, x + 30 * k, y + 4 * k);
    return `<g class="st-key" data-who="${id}">${this.put(id, draw, x, y, k, flip)}</g>`;
  }
  /** a part of the sheet that must be seen */
  box(x0: number, y0: number, x1: number, y1: number): void { this.seen.push([x0, y0, x1, y1]); }
  /** all that must be seen, as one box on the sheet */
  subject(): [number, number, number, number] {
    if (!this.seen.length) return [500, 200, 1100, 590];
    const at = (i: number, f: (...x: number[]) => number) => Math.round(f(...this.seen.map((s) => s[i])));
    return [Math.max(0, at(0, Math.min)), Math.max(0, at(1, Math.min)), Math.min(W, at(2, Math.max)), Math.min(H, at(3, Math.max))];
  }
  put(id: string, draw: () => string, x: number, y: number, k: number, flip = false, cls = ''): string {
    if (!this.made.has(id)) this.made.set(id, draw());
    return `<use href="#${this.key}-${id}" transform="translate(${n(x)} ${n(y)}) scale(${flip ? -k : k} ${k})"${cls ? ` class="${cls}"` : ''}/>`;
  }
  defs(): string { return `<defs>${[...this.made].map(([id, d]) => `<g id="${this.key}-${id}">${d}</g>`).join('')}<clipPath id="st-seat"><rect x="-80" y="-200" width="260" height="170"/></clipPath></defs>`; }
}

/** The weather over the sheet that is being drawn: `sky`, `ground` and the paving read it, so that no plate can forget it. */
let over: Weather | undefined;
export function under(air: Weather | undefined, draw: () => string): string { over = air; try { return draw(); } finally { over = undefined; } }
export const airNow = (): Weather | undefined => over;
/** what falls, over all of it: one sheet drawn twice, so that it can fall for ever (styles.css .st-fall) */
export function falling(air: Weather | undefined): string {
  if (air !== 'rain' && air !== 'snow') return '';
  const r = series(air === 'rain' ? 501 : 502); let d = '', dots = '';
  for (let i = 0; i < (air === 'rain' ? 230 : 170); i++) { const x = -60 + r() * (W + 160), y = r() * H; if (air === 'rain') d += `M ${n(x)} ${n(y)} l ${n(-7 - r() * 4)} ${n(26 + r() * 22)} `; else dots += `M ${n(x)} ${n(y)} h .1 `; }
  const one = air === 'rain' ? line(d, 2.6, 0.75, 'glint') + line(d, 1, 0.7) : line(dots, 4.8, 0.95, 'snow');
  return `<g class="st-fall${air === 'rain' ? ' fast' : ''}">${one}<g transform="translate(0 ${-H})">${one}</g></g>`;
}
/** standing water on a floor under the open sky, from `y` down */
export function puddles(y: number): string {
  if (over !== 'rain') return '';
  const r = series(503); let d = '', rings = '';
  for (let i = 0; i < 26; i++) { const x = r() * W, t = r() ** 0.7, yy = y + 12 + t * (H - y - 16), w = 26 + t * 90, h = 2.6 + t * 6; d += `M ${n(x - w)} ${n(yy)} C ${n(x - w * 0.6)} ${n(yy - h * 1.5)} ${n(x + w * 0.4)} ${n(yy - h)} ${n(x + w)} ${n(yy)} C ${n(x + w * 0.5)} ${n(yy + h * 1.4)} ${n(x - w * 0.5)} ${n(yy + h)} ${n(x - w)} ${n(yy)} Z `; for (let j = 0; j < 2; j++) { const q = x - w * 0.5 + r() * w; rings += `M ${n(q - 7 - t * 6)} ${n(yy)} a ${n(7 + t * 6)} ${n(1.8 + t * 1.6)} 0 1 0 ${n(14 + t * 12)} 0 a ${n(7 + t * 6)} ${n(1.8 + t * 1.6)} 0 1 0 ${n(-14 - t * 12)} 0 `; } }
  return fill(d, 'water', ' opacity=".8"') + line(rings, 0.9, 0.6);
}
/** a sky shut from side to side */
function lowered(horizon: number): string {
  const r = series(29); let o = fill(rect(0, 0, W, H), 'low'), cut = '';
  for (let y = 8; y < horizon; y += 7) for (let x = -60 - r() * 80; x < W + 20;) { const len = 140 + r() * 420; cut += `M ${n(x)} ${n(y)} q ${n(len / 2)} ${n((r() - 0.5) * 5)} ${n(len)} 0 `; x += len + 6 + r() * 30; }
  o += line(cut, 0.8, 0.3);
  if (over === 'fog') return o;
  for (const [x, y, w, k] of [[-120, 60, 620, 44], [380, 44, 700, 48], [960, 66, 760, 46], [120, 118, 520, 30], [700, 124, 620, 32], [1260, 130, 460, 28]] as const) o += cloud(x, y, w, k);
  return o;
}
/** the burin's level sky, closer towards the horizon, with a low sun */
export function sky(horizon: number, sun?: [number, number, number], night = false): string {
  if (over && over !== 'heat' && !night) return lowered(horizon);
  if (over === 'heat' && sun) sun = [sun[0], 62, sun[2]]; // the middle of the day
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
  snow ||= over === 'snow';
  return fill(rect(0, y, W, H - y), snow ? 'marble' : c) + puddles(y) + line(`M 0 ${y} H ${W}`, 1.2, 0.8) + line(near, 0.9, 0.5) + line(tuft, 1.1, 0.7);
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

