// Mixes the rendered layers (src/ui/cast, made by scripts/portraits) into a portrait: wall, face, skin tone, eyes, clothes,
// beard, hair, wreath. Hair and most cloth were rendered in neutral grey and take their colour here. Last comes the plate
// (below): the figure as a tinted engraving, by the same hand as the drawn scenes. That reads pixels back; where a browser
// forbids it (loose files opened from a disk) the painted face is shown as it is.
import type { Portrayed } from './looks';

const URLS = import.meta.glob('./cast/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const hasArt = (name: string): boolean => `./cast/${name}.webp` in URLS;
/** every layer is there: until then people are shown on coins and the face editor stays away */
export const castReady = Object.keys(URLS).length >= 394;
export const W = 300, H = 360, EYE = { x: 60, y: 114, w: 156, h: 88 };

const images = new Map<string, Promise<HTMLImageElement | undefined>>();
function load(name: string): Promise<HTMLImageElement | undefined> {
  const url = URLS[`./cast/${name}.webp`];
  if (!url) return Promise.resolve(undefined);
  let p = images.get(name);
  if (!p) {
    p = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(undefined); i.src = url; });
    if (images.size > 160) images.delete(images.keys().next().value!);
    images.set(name, p);
  }
  return p;
}
const sheet = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const css = (c: number[], a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/** one layer in its colour: multiplied, with a little of its own shine given back */
function tinted(img: CanvasImageSource, rgb: number[], shine = 0): HTMLCanvasElement {
  const c = sheet(), x = c.getContext('2d')!;
  x.drawImage(img, 0, 0, W, H, 0, 0, W, H);
  x.globalCompositeOperation = 'multiply'; x.fillStyle = css(rgb); x.fillRect(0, 0, W, H);
  if (shine) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = shine; x.drawImage(img, 0, 0, W, H, 0, 0, W, H); x.globalAlpha = 1; }
  x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0, W, H, 0, 0, W, H);
  return c;
}
function eyesOf(face: HTMLImageElement, colour: string, skin: number[]): HTMLCanvasElement {
  const c = sheet(EYE.w, EYE.h), x = c.getContext('2d', { willReadFrequently: true })!;
  const row = (n: 0 | 1, a = 1) => { x.globalAlpha = a; x.drawImage(face, 0, H + n * EYE.h, EYE.w, EYE.h, 0, 0, EYE.w, EYE.h); x.globalAlpha = 1; };
  // the colour goes on the pixels themselves: laid over the sheet by a blend, it stood as a white rim on the half-clear lashes
  const tint = (rgb: number[], grey = 0) => {
    const d = x.getImageData(0, 0, EYE.w, EYE.h), p = d.data;
    for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const m = [0, 1, 2].map((k) => (p[i + k] * rgb[k]) / 255), l = 0.3 * m[0] + 0.59 * m[1] + 0.11 * m[2]; for (let k = 0; k < 3; k++) p[i + k] = m[k] + (l - m[k]) * grey; }
    x.putImageData(d, 0, 0);
  };
  if (colour === 'brown') row(0);
  else if (colour === 'hazel') { row(0); x.globalCompositeOperation = 'source-atop'; row(1, 0.36); x.globalCompositeOperation = 'source-over'; tint([235, 205, 150]); }
  else { row(1); tint(colour === 'grey' ? [190, 178, 166] : [176, 186, 192], colour === 'grey' ? 0.6 : 0); }
  const v = Math.round(150 + 0.4 * Math.max(...skin)); tint([v, v - 4, v - 10]); // the whites keep to the light on the face
  return c;
}

const done = new Map<string, Promise<HTMLCanvasElement>>();
/** `bare` leaves the wall out, for a figure that stands before a drawn place */
export function compose(q: Portrayed, engraved = true, bare = false): Promise<HTMLCanvasElement> {
  const key = `${engraved ? 1 : 0}${bare ? 'b' : ''}${JSON.stringify(q)}`;
  let p = done.get(key);
  if (!p) {
    if (done.size > 90) done.delete(done.keys().next().value!);
    done.set(key, p = draw(q, engraved, bare));
  }
  return p;
}
async function draw(q: Portrayed, engraved: boolean, bare: boolean): Promise<HTMLCanvasElement> {
  const [face, older, beard, hair, wreath, jewel, veil, ...dress] = await Promise.all([load(q.face), load(q.older?.face ?? ''), load(`beard_${q.beard}`), load(`hair_${q.hair}`), load(`wreath_m_${q.wreath}`), load(`jewel_f_${q.jewel}`), load(q.veil ? 'clothes_f_mantle' : ''), ...q.dress.map((d) => load(`clothes_${d.part}`))]);
  const c = sheet(), x = c.getContext('2d', { willReadFrequently: engraved })!;
  if (face) { x.drawImage(tinted(face, q.skin), 0, 0); x.drawImage(eyesOf(face, q.eyes, q.skin), EYE.x, EYE.y); }
  if (older && q.older) { x.globalAlpha = q.older.by; x.drawImage(tinted(older, q.skin), 0, 0); x.drawImage(eyesOf(older, q.eyes, q.skin), EYE.x, EYE.y); x.globalAlpha = 1; }
  dress.forEach((d, i) => { if (d) x.drawImage(q.dress[i].rgb ? tinted(d, q.dress[i].rgb!) : d, 0, 0); });
  if (beard) x.drawImage(tinted(beard, q.beardRgb, 0.07), 0, 0);
  if (hair) x.drawImage(tinted(hair, q.hairRgb, 0.07), 0, 0);
  if (wreath) x.drawImage(wreath, 0, 0);
  if (jewel) x.drawImage(jewel, 0, 0);
  if (veil && q.veil) x.drawImage(tinted(veil, q.veil), 0, 0);
  if (q.mood && face) feeling(x, face, q.mood);
  if (bare) roundOff(x);
  const cut = engraved && plate(x, q.face.startsWith('i_') ? 0.3 : q.face.endsWith('_c') ? 0.55 : q.female && q.face.endsWith('_y') ? 0.8 : 1); // a child's cheek takes few lines
  if (bare) return c;
  // the wall, lighter where the light falls; on a plate it is a pale wash on the paper, with a few ruled lines at the foot
  const w = cut ? q.wall.map((v, i) => Math.round(v * 0.62 + [226, 212, 184][i] * 0.38)) : q.wall;
  x.globalCompositeOperation = 'destination-over';
  if (cut) { x.strokeStyle = 'rgba(38,27,20,0.2)'; x.lineWidth = 1.2; for (let y = 6; y < H; y += 6) { x.globalAlpha = 0.25 + 0.75 * (y / H); x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); } x.globalAlpha = 1; }
  const g = x.createRadialGradient(W * 0.62, H * 0.36, 20, W * 0.55, H * 0.45, W * 0.95);
  g.addColorStop(0, css(w.map((v) => Math.min(255, Math.round(v * 1.22))))); g.addColorStop(1, css(w.map((v) => Math.round(v * (cut ? 0.66 : 0.42)))));
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'source-over';
  return c;
}

/** a box blur, along the rows and then down the columns */
function blur(a: Float32Array, w: number, h: number, r: number): Float32Array {
  let from = a;
  for (const [step, len, rows, next] of [[1, w, h, w], [w, h, w, 1]]) {
    const to = new Float32Array(a.length);
    for (let j = 0; j < rows; j++) {
      const b = j * next;
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += from[b + Math.min(len - 1, Math.max(0, k)) * step];
      for (let k = 0; k < len; k++) { to[b + k * step] = sum / (2 * r + 1); sum += from[b + Math.min(len - 1, k + r + 1) * step] - from[b + Math.max(0, k - r) * step]; }
    }
    from = to;
  }
  return from;
}
/** Where the lips meet: every face was rendered in one pose, with its eyes at one height, so the mouth is the darkest line
 *  below them. */
const mouths = new Map<string, number>();
function mouthOf(face: HTMLImageElement): number {
  const have = mouths.get(face.src); if (have) return have;
  const c = sheet(26, 44), x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(face, 117, 183, 26, 44, 0, 0, 26, 44);
  const d = x.getImageData(0, 0, 26, 44).data, row = Array.from({ length: 44 }, (_, y) => { let v = 0; for (let i = 0; i < 26; i++) v += d[(y * 26 + i) * 4] + d[(y * 26 + i) * 4 + 1]; return v; });
  let best = 22, low = 0;
  for (let y = 5; y < 39; y++) { const v = row[y] - (row[y - 5] + row[y + 5]) / 2; if (v < low) { low = v; best = y; } }
  mouths.set(face.src, 183 + best);
  return 183 + best;
}
/** A look: the corners of the mouth, the brows and the lids drawn a little up or down. Each is [x, y, how wide, how high, dx, dy]. */
function feeling(x: CanvasRenderingContext2D, face: HTMLImageElement, mood: 1 | -1): void {
  const L = 62, T = 98, w = 140, h = 136;
  let im: ImageData, my: number;
  try { im = x.getImageData(L, T, w, h); my = mouthOf(face); } catch { return; }
  const pulls: number[][] = mood > 0
    ? [[107, my, 10, 8, -1.6, -4.2], [152, my, 11, 8, 1.8, -4.2], [130, my + 2, 9, 7, 0, 1.4], [100, 147, 15, 5, 0, -1.8], [163, 147, 15, 5, 0, -1.8], [114, 125, 10, 7, 0, -2], [147, 125, 10, 7, 0, -2]]
    : [[107, my + 1, 9, 8, -0.4, 3], [152, my + 1, 10, 8, 0.4, 3], [115, 125, 11, 8, 2, 4.2], [145, 125, 11, 8, -2, 4.2], [94, 124, 9, 7, 0, -1.4], [170, 124, 10, 7, 0, -1.4], [101, 132, 13, 4, 0, 1.8], [162, 132, 13, 4, 0, 1.8]];
  const from = new Uint8ClampedArray(im.data), d = im.data;
  for (let j = 1; j < h - 2; j++) for (let i = 1; i < w - 2; i++) {
    let dx = 0, dy = 0;
    for (const [px, py, sx, sy, mx, mv] of pulls) { const e = ((L + i - px) / sx) ** 2 + ((T + j - py) / sy) ** 2; if (e < 9) { const g = Math.exp(-e / 2); dx += mx * g; dy += mv * g; } }
    if (Math.abs(dx) + Math.abs(dy) < 0.05) continue;
    const u = Math.max(0, Math.min(w - 2, i - dx)), v = Math.max(0, Math.min(h - 2, j - dy)), a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b;
    for (let k = 0; k < 4; k++) { const n = (b * w + a) * 4 + k; d[(j * w + i) * 4 + k] = (from[n] * (1 - f) + from[n + 4] * f) * (1 - g) + (from[n + w * 4] * (1 - f) + from[n + w * 4 + 4] * f) * g; }
  }
  x.putImageData(im, L, T);
}
/** A figure with no wall behind it would end in a straight cut where the sheet ends: the cloth is brought round there, as an
 *  arm comes down from the shoulder, before the lines are cut, so that it has its outline like the rest. */
function roundOff(x: CanvasRenderingContext2D, wide = 46, high = 74): void {
  let im: ImageData;
  try { im = x.getImageData(0, 0, W, H); } catch { return; }
  const d = im.data, top = (c: number): number => { for (let y = 0; y < H; y++) if (d[(y * W + c) * 4 + 3] > 128) return y; return H; };
  for (const side of [0, 1]) {
    const from = top(side ? W - 3 : 2);
    if (from >= H - 4) continue;
    for (let i = 0; i < wide; i++) {
      const c = side ? W - 1 - i : i, u = 1 - i / wide, edge = from + high * (1 - Math.sqrt(1 - u * u));
      for (let y = 0; y < Math.min(H, Math.ceil(edge) + 1); y++) d[(y * W + c) * 4 + 3] *= Math.max(0, Math.min(1, y - edge + 1));
    }
  }
  x.putImageData(im, 0, 0);
}
const RIM = [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const PAPER = [0.95, 0.89, 0.77], INK = [0.17, 0.12, 0.09];
/** The figure cut in copper and tinted: folds and wrinkles brought out, an outline where the form turns, shade laid in
 *  lines that follow the form and cross where it is dark, and a thin wash of the painted colours. False if not allowed. */
function plate(x: CanvasRenderingContext2D, deep: number): boolean {
  let im: ImageData;
  try { im = x.getImageData(0, 0, W, H); } catch { return false; }
  const d = im.data, n = W * H, lum = new Float32Array(n);
  // outside the figure a middle grey, so that its edge is drawn on both a dark head of hair and a white toga
  for (let i = 0; i < n; i++) { const a = d[i * 4 + 3] / 255; lum[i] = ((d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255) * a + 0.5 * (1 - a); }
  // flat tones, as a drawing is tinted, with soft steps between them; and a line of ink round the whole figure
  const flat = (v: number): number => { const k = v * 5, m = Math.floor(k), r = k - m; return (m + clamp((r - 0.5) * 5 + 0.5)) / 5; };
  const seen = new Uint8Array(n); for (let i = 0; i < n; i++) seen[i] = d[i * 4 + 3];
  const rim = (i: number): number => { let least = 255; const c = i % W; for (const [a, b] of RIM) if (c + a >= 0 && c + a < W) { const v = seen[i + a + b * W]; if (v !== undefined && v < least) least = v; } return 1 - least / 255; };
  const near = blur(lum, W, H, 2), far = blur(lum, W, H, 12), clamp = (v: number) => Math.max(0, Math.min(1, v));
  for (let y = 0, i = 0; y < H; y++) for (let c = 0; c < W; c++, i++) {
    if (!d[i * 4 + 3]) continue;
    const l = lum[i], full = clamp(l + ((l - far[i]) * 0.55 + (l - near[i]) * 1.6) * deep) ** 0.72, tone = full * 0.5 + flat(full) * 0.5, dark = 1 - full;
    const edge = clamp(Math.hypot(near[Math.min(n - 1, i + 2)] - near[Math.max(0, i - 2)], near[Math.min(n - 1, i + 2 * W)] - near[Math.max(0, i - 2 * W)]) * 5 - 0.55);
    const one = 0.5 + 0.5 * Math.cos(((c * 0.42 + y * 0.91 + near[i] * 26) / 4.6) * 6.283), two = 0.5 + 0.5 * Math.cos(((c * 0.92 - y * 0.4 - near[i] * 18) / 5.2) * 6.283);
    const ink = Math.min(1, clamp((dark * 1.4 - 0.16 - one) * 3) * 0.45 * deep + (dark > 0.6 ? clamp(((dark - 0.35) * 1.3 - two) * 3) * 0.35 * deep : 0) + edge * 0.75 + rim(i) * 0.9);
    for (let k = 0; k < 3; k++) {
      const col = l + (d[i * 4 + k] / 255 - l) * 0.85, wash = (l > 0.001 ? col * (tone / l) : col) * 0.74 + PAPER[k] * tone * 0.34;
      d[i * 4 + k] = 255 * (wash * (1 - ink) + INK[k] * ink);
    }
  }
  x.putImageData(im, 0, 0);
  return true;
}
