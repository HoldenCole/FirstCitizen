// Mixes the rendered layers (src/ui/cast, made by scripts/portraits) into a portrait: wall, face, skin tone, eyes, clothes,
// beard, hair, wreath. Hair and most cloth were rendered in neutral grey and take their colour here. Never reads pixels
// back, so it also works from a file on disk.
import type { Portrayed } from './looks';

const URLS = import.meta.glob('./cast/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const hasArt = (name: string): boolean => `./cast/${name}.webp` in URLS;
/** every layer is there: until then people are shown on coins and the face editor stays away */
export const castReady = Object.keys(URLS).length >= 385;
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
export function compose(q: Portrayed): Promise<HTMLCanvasElement> {
  const key = JSON.stringify(q);
  let p = done.get(key);
  if (!p) {
    if (done.size > 90) done.delete(done.keys().next().value!);
    done.set(key, p = draw(q));
  }
  return p;
}
async function draw(q: Portrayed): Promise<HTMLCanvasElement> {
  const [face, older, beard, hair, wreath, ...dress] = await Promise.all([load(q.face), load(q.older?.face ?? ''), load(`beard_${q.beard}`), load(`hair_${q.hair}`), load(`wreath_m_${q.wreath}`), ...q.dress.map((d) => load(`clothes_${d.part}`))]);
  const c = sheet(), x = c.getContext('2d')!;
  // the wall, lighter where the light falls
  const g = x.createRadialGradient(W * 0.62, H * 0.36, 20, W * 0.55, H * 0.45, W * 0.95);
  g.addColorStop(0, css(q.wall.map((v) => Math.min(255, Math.round(v * 1.22))))); g.addColorStop(1, css(q.wall.map((v) => Math.round(v * 0.42))));
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (face) { x.drawImage(tinted(face, q.skin), 0, 0); x.drawImage(eyesOf(face, q.eyes), EYE.x, EYE.y); }
  if (older && q.older) { x.globalAlpha = q.older.by; x.drawImage(tinted(older, q.skin), 0, 0); x.drawImage(eyesOf(older, q.eyes), EYE.x, EYE.y); x.globalAlpha = 1; }
  dress.forEach((d, i) => { if (d) x.drawImage(q.dress[i].rgb ? tinted(d, q.dress[i].rgb!) : d, 0, 0); });
  if (beard) x.drawImage(tinted(beard, q.beardRgb, 0.07), 0, 0);
  if (hair) x.drawImage(tinted(hair, q.hairRgb, 0.07), 0, 0);
  if (wreath) x.drawImage(wreath, 0, 0);
  return c;
}
