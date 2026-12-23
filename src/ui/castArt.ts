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
function eyesOf(face: HTMLImageElement, colour: string): HTMLCanvasElement {
  const c = sheet(EYE.w, EYE.h), x = c.getContext('2d')!;
  const row = (n: 0 | 1, a = 1) => { x.globalAlpha = a; x.drawImage(face, 0, H + n * EYE.h, EYE.w, EYE.h, 0, 0, EYE.w, EYE.h); x.globalAlpha = 1; };
  const over = (rgb: string, mode: GlobalCompositeOperation) => { x.globalCompositeOperation = mode; x.fillStyle = rgb; x.fillRect(0, 0, EYE.w, EYE.h); x.globalCompositeOperation = 'destination-in'; x.drawImage(face, 0, H, EYE.w, EYE.h, 0, 0, EYE.w, EYE.h); x.globalCompositeOperation = 'source-over'; };
  if (colour === 'brown') row(0);
  else if (colour === 'hazel') { row(0); x.globalCompositeOperation = 'source-atop'; row(1, 0.36); x.globalCompositeOperation = 'source-over'; over('rgb(235,205,150)', 'multiply'); }
  else { row(1); over(colour === 'grey' ? 'rgb(190,178,166)' : 'rgb(176,186,192)', 'multiply'); if (colour === 'grey') over('rgba(128,128,128,0.6)', 'saturation'); }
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
  if (face) { x.drawImage(tinted(face, q.skin), 0, 0); x.drawImage(eyesOf(face, q.eyes), EYE.x, EYE.y); }
  if (older && q.older) { x.globalAlpha = q.older.by; x.drawImage(tinted(older, q.skin), 0, 0); x.drawImage(eyesOf(older, q.eyes), EYE.x, EYE.y); x.globalAlpha = 1; }
  dress.forEach((d, i) => { if (d) x.drawImage(q.dress[i].rgb ? tinted(d, q.dress[i].rgb!) : d, 0, 0); });
  if (beard) x.drawImage(tinted(beard, q.beardRgb, 0.07), 0, 0);
  if (hair) x.drawImage(tinted(hair, q.hairRgb, 0.07), 0, 0);
  if (wreath) x.drawImage(wreath, 0, 0);
  if (jewel) x.drawImage(jewel, 0, 0);
  if (veil && q.veil) x.drawImage(tinted(veil, q.veil), 0, 0);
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
const PAPER = [0.95, 0.89, 0.77], INK = [0.17, 0.12, 0.09];
/** The figure cut in copper and tinted: folds and wrinkles brought out, an outline where the form turns, shade laid in
 *  lines that follow the form and cross where it is dark, and a thin wash of the painted colours. False if not allowed. */
function plate(x: CanvasRenderingContext2D, deep: number): boolean {
  let im: ImageData;
  try { im = x.getImageData(0, 0, W, H); } catch { return false; }
  const d = im.data, n = W * H, lum = new Float32Array(n);
  // outside the figure a middle grey, so that its edge is drawn on both a dark head of hair and a white toga
  for (let i = 0; i < n; i++) { const a = d[i * 4 + 3] / 255; lum[i] = ((d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255) * a + 0.5 * (1 - a); }
  const near = blur(lum, W, H, 2), far = blur(lum, W, H, 12), clamp = (v: number) => Math.max(0, Math.min(1, v));
  for (let y = 0, i = 0; y < H; y++) for (let c = 0; c < W; c++, i++) {
    if (!d[i * 4 + 3]) continue;
    const l = lum[i], tone = clamp(l + ((l - far[i]) * 0.55 + (l - near[i]) * 1.6) * deep) ** 0.72, dark = 1 - tone;
    const edge = clamp(Math.hypot(near[Math.min(n - 1, i + 2)] - near[Math.max(0, i - 2)], near[Math.min(n - 1, i + 2 * W)] - near[Math.max(0, i - 2 * W)]) * 5 - 0.55);
    const one = 0.5 + 0.5 * Math.cos(((c * 0.42 + y * 0.91 + near[i] * 26) / 4.6) * 6.283), two = 0.5 + 0.5 * Math.cos(((c * 0.92 - y * 0.4 - near[i] * 18) / 5.2) * 6.283);
    const ink = Math.min(1, clamp((dark * 1.4 - 0.16 - one) * 3) * 0.45 * deep + (dark > 0.6 ? clamp(((dark - 0.35) * 1.3 - two) * 3) * 0.35 * deep : 0) + edge * 0.75);
    for (let k = 0; k < 3; k++) {
      const col = l + (d[i * 4 + k] / 255 - l) * 0.85, wash = (l > 0.001 ? col * (tone / l) : col) * 0.74 + PAPER[k] * tone * 0.34;
      d[i * 4 + k] = 255 * (wash * (1 - ink) + INK[k] * ink);
    }
  }
  x.putImageData(im, 0, 0);
  return true;
}
