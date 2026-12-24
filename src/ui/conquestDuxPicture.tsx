// Conquest (R740): the end of a war as one picture, to be kept or sent: the scene of the end page, his face before it, and under
// it who he was, which war it was, and what it took. It is drawn from what already lies on the page: nothing is loaded for it.
import { useState } from 'preact/hooks';
import { homeward } from './conquestDuxKeep';
import { sideOf, war, yearAt, type Conquest } from '../engine/conquest/state';
import { ageIn, ROLE } from '../engine/conquest/dux';
import { yearLabel } from '../engine/util';
import { compose } from './castArt';
import { faceOf } from './conquestDux';
import type { Man } from '../engine/conquest/dux';
import { LEVELS } from './conquestKit';
import { chiefFace, rgbOf } from './warScene';

export interface Told { name: string; war: string; sum: string; last?: string; fell: boolean }
/** What stands under it. */
export function toldOf(c: Conquest, names: { name?: string; at: string }[] = []): Told {
  const w = war(c), s = sideOf(c, c.me), d = c.dux, t = c.tally, won = c.won === c.me, n = names[names.length - 1], at = d?.fell && w.places[d.fell.at].name.replace(/^The /, 'the ');
  return { name: d?.name ?? s.general.name, war: `${w.name}, ${yearLabel(w.year)}${d ? `. ${ROLE(w, c.me, d.role).replace(/^./, (x) => x.toUpperCase())}` : s.name === s.general.name ? '' : `, for ${s.name.replace(/^The /, 'the ')}`}.`,
    sum: `${won ? 'Won' : 'Lost'} on ${LEVELS[c.level][0].toLowerCase()} in ${t.turns} turns. Battles won: ${t.won} of ${t.won + t.lost}. Bands lost: ${t.bands}; destroyed: ${t.hisBands}.`,
    ...(at ? { last: `He fell at ${at}, ${ageIn(d!, yearAt(c))} years old.` } : n && d?.took.includes(n.at) ? { last: n.name ? `They call him ${n.name} now.` : `He is the man who took ${n.at.replace(/^The /, 'the ')}.` } : {}), fell: !!at };
}
export const PW = 1200, PH = 630, TOP = 400;
/** The scene is a drawing with colours that the page gives it: they are written into it, so that it can stand alone. */
async function sceneOf(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const look = getComputedStyle(svg), copy = svg.cloneNode(true) as SVGSVGElement, text = new XMLSerializer().serializeToString(copy), names = [...new Set(text.match(/--[\w-]+/g) ?? [])], box = svg.viewBox.baseVal;
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); copy.setAttribute('width', String(box.width)); copy.setAttribute('height', String(box.height)); copy.setAttribute('style', names.map((k) => [k, look.getPropertyValue(k).trim()]).filter(([, v]) => v).map(([k, v]) => `${k}:${v}`).join(';'));
  const img = new Image(); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`; await img.decode(); return img;
}
export async function pictureOf(c: Conquest): Promise<HTMLCanvasElement> {
  const h = homeward(c), m = h?.men.find((x) => x.name === c.dux?.name && x.born === c.dux.born), told = toldOf(c, m?.names), w = war(c), s = sideOf(c, c.me), won = c.won === c.me, css = getComputedStyle(document.querySelector('.cq-over') ?? document.documentElement), col = (k: string, or: string) => css.getPropertyValue(k).trim() || or;
  const v = document.createElement('canvas'), x = v.getContext('2d')!; v.width = PW; v.height = PH; x.imageSmoothingQuality = 'high'; const paper = col('--paper-hi', '#f1eee6'), ink = col('--ink', '#1d1b17'), ink2 = col('--ink-2', '#5d574b'), red = col('--rubric', '#a92c20'), head = col('--head', 'Georgia, serif'), body = col('--body', 'Georgia, serif');
  x.fillStyle = paper; x.fillRect(0, 0, PW, PH);
  const svg = document.querySelector<SVGSVGElement>('.cq-over .ws-scene .ws-art svg'); if (svg) { const i = await sceneOf(svg).catch(() => undefined); if (i) { const k = Math.max(PW / i.width, TOP / i.height); x.save(); x.beginPath(); x.rect(0, 0, PW, TOP); x.clip(); x.drawImage(i, (PW - i.width * k) / 2, TOP - i.height * k, i.width * k, i.height * k); x.restore(); } }
  const q = c.dux ? faceOf((m ?? c.dux) as unknown as Man, w.year, s.colour, told.fell ? undefined : won ? 1 : -1) : chiefFace(s.general.name, s.look, w.year, rgbOf(s.colour), won ? 1 : -1), f = await compose(q, true, true).catch(() => undefined);
  if (f) { const fh = 372, fw = (fh * f.width) / f.height; if (told.fell) x.filter = 'grayscale(1)'; x.drawImage(f, 0, 0, f.width - 3, f.height, 44, TOP - fh, fw, fh); x.filter = 'none'; }
  x.strokeStyle = ink; x.lineWidth = 2; x.beginPath(); x.moveTo(0, TOP); x.lineTo(PW, TOP); x.stroke();
  await Promise.all([`52px ${head}`, `25px ${body}`].map((t) => document.fonts.load(t).catch(() => [])));
  const say = (t: string, y: number, font: string, fill: string, px: number): void => { let k = px; x.fillStyle = fill; do { x.font = `${k}px ${font}`; k--; } while (x.measureText(t).width > PW - 88 && k > 14); x.fillText(t, 44, y); };
  x.textBaseline = 'alphabetic'; say(told.name, TOP + 66, head, ink, 54); say(told.war, TOP + 112, body, ink2, 27); say(told.sum, TOP + 150, body, ink, 27); if (told.last) say(told.last, TOP + 188, body, red, 27);
  x.font = `22px ${head}`; x.fillStyle = ink2; x.textAlign = 'right'; x.fillText('First Citizen', PW - 44, PH - 24); return v;
}
/** Sends it where the machine can, and saves it where it cannot. */
export function KeepPicture({ c }: { c: Conquest }) {
  const [say, setSay] = useState('Keep a picture');
  const go = async (): Promise<void> => {
    try {
      const v = await pictureOf(c), b = await new Promise<Blob | null>((r) => v.toBlob(r, 'image/png')); if (!b) throw new Error('no picture'); const name = `${(c.dux?.name ?? sideOf(c, c.me).general.name)}, ${war(c).name}.png`, file = new File([b], name, { type: 'image/png' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }).catch(() => undefined); setSay('Keep a picture'); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000); setSay('The picture is saved');
    } catch { setSay('No picture could be made'); }
  };
  return <button class="btn" onClick={() => { void go(); }}>{say}</button>;
}
