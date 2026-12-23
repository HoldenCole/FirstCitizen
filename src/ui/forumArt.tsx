// The Forum of a given year, engraved as the strips at the head of the pages are (ui/titleScene.ts): the hills with the
// city climbing them, the buildings that stood then, the paving, and people drawn as the events draw them. No frame: the
// card it lies in is frame enough. Each building is a piece of its own, so that the page can tell what it is.
import type { ComponentChildren } from 'preact';
import * as F from './stageFigures';
import { column } from './stageArt';
import { DEFS, drawn, fill, hatch, house, line, n, poly, rect, series } from './titleScene';
import { put } from './pageArt';

export type ForumKind = 'temple' | 'round' | 'basilica' | 'arch' | 'curia' | 'rostra' | 'portico' | 'column';
export type Stuff = 'stone' | 'tufa' | 'mine';
export const PLATE = { w: 1520, h: 440, base: 346, hill: 214, top: 62 };

const times = (k: number, f: (i: number) => string): string => Array.from({ length: k }, (_, i) => f(i)).join(' ');
/** columns in a row, from the left edge to the right one */
const colonnade = (x: number, w: number, foot: number, h: number, k: number, cw: number): string => times(k, (i) => column(x + cw * 0.7 + (i * (w - cw * 1.4)) / (k - 1), foot, cw, h));
const gable = (x: number, y: number, w: number, h: number): string => drawn(poly([x, y], [x + w / 2, y - h], [x + w, y]), 'marble', 1.5) + drawn(poly([x + 13, y - 4], [x + w / 2, y - h + 7], [x + w - 13, y - 4]), 'shade', 1) + drawn(`M ${n(x + w / 2)} ${n(y - h * 0.62)} a ${n(h * 0.17)} ${n(h * 0.17)} 0 1 0 .1 0 Z`, 'gold', 1) + line(`M ${n(x + w / 2)} ${n(y - h)} v -8 M ${n(x + 1)} ${n(y)} v -7 M ${n(x + w - 1)} ${n(y)} v -7`, 2.6, 1, 'gold');
const roofing = (x: number, y: number, w: number, h: number): string => { const d = poly([x, y], [x + h, y - h], [x + w - h, y - h], [x + w, y]); return drawn(d, 'roof', 1.4) + hatch(d, 'tile'); };

function draw(kind: ForumKind, x: number, w: number, b: number): string {
  if (kind === 'temple') {
    const top = b - 122, k = Math.max(4, Math.min(8, Math.round(w / 17))), cw = Math.min(11, (w / k) * 0.52);
    return drawn(rect(x, b - 24, w, 24), 'marble', 1.5) + hatch(rect(x + w * 0.82, b - 24, w * 0.18, 24), 'h2') + times(4, (i) => drawn(rect(x + w * 0.2 - i * 2, b - 24 + i * 6, w * 0.6 + i * 4, 6), 'wall', 0.9))
      + fill(rect(x + 5, top + 10, w - 10, 88), 'hole') + drawn(rect(x + w * 0.4, b - 78, w * 0.2, 54), 'door', 1) + colonnade(x + 1, w - 2, b - 24, 86, k, cw) + drawn(rect(x - 2, top, w + 4, 12), 'marble', 1.4) + line(times(Math.round(w / 9), (i) => `M ${n(x + 4 + i * 9)} ${n(top + 4)} v 6`), 1, 0.7) + gable(x - 5, top, w + 10, Math.min(34, w * 0.32));
  }
  if (kind === 'round') {
    const top = b - 88, c = x + w / 2, dome = `M ${n(x - 3)} ${n(top)} Q ${n(x + w * 0.2)} ${n(top - 26)} ${n(c)} ${n(top - 30)} Q ${n(x + w * 0.8)} ${n(top - 26)} ${n(x + w + 3)} ${n(top)} Z`;
    return line(`M ${n(c)} ${n(top - 30)} c -10 -12 8 -20 -2 -34 c -6 -10 6 -18 1 -28`, 5, 0.45, 'smoke') + times(3, (i) => drawn(rect(x - 2 + i * 2, b - 5 - i * 5, w + 4 - i * 4, 5), 'marble', 1)) + fill(rect(x + 7, top + 8, w - 14, 66), 'hole') + drawn(rect(c - 7, b - 58, 14, 43), 'door', 1) + colonnade(x + 1, w - 2, b - 15, 66, 6, 7) + drawn(rect(x - 2, top, w + 4, 9), 'marble', 1.3) + drawn(dome, 'gold', 1.4) + line(times(5, (i) => `M ${n(x + w * (0.14 + i * 0.18))} ${n(top)} Q ${n(c + (i - 2) * w * 0.1)} ${n(top - 18)} ${n(c)} ${n(top - 30)}`), 0.9, 0.7);
  }
  if (kind === 'basilica' || kind === 'portico') {
    const top = b - 74, k = Math.max(5, Math.round(w / 22)), step = (w - 14) / (k - 1), up = kind === 'basilica';
    const arches = times(k - 1, (i) => { const ax = x + 7 + step * i + step * 0.24, r = step * 0.26; return `M ${n(ax)} ${b - 8} V ${b - 40} a ${n(r)} ${n(r)} 0 0 1 ${n(r * 2)} 0 V ${b - 8} Z`; });
    const wx = x + 14, ww = w - 28, lit = times(k - 1, (i) => { const a = wx + 8 + (i * (ww - 24)) / (k - 2); return `M ${n(a)} ${top - 18} v -9 a 4 4 0 0 1 8 0 v 9 Z`; });
    return drawn(rect(x, b - 8, w, 8), 'marble', 1.3) + drawn(rect(x + 3, top + 4, w - 6, 62), up ? 'wall' : 'shade', 1.1) + drawn(arches, 'hole', 1) + colonnade(x + 1, w - 2, b - 8, 62, k, 8) + drawn(rect(x - 2, top, w + 4, 9), 'marble', 1.3)
      + (up ? roofing(x - 2, top, w + 4, 12) + drawn(rect(wx, top - 38, ww, 28), 'wall', 1.3) + drawn(lit, 'hole', 0.9) + hatch(rect(wx + ww - 16, top - 38, 16, 28), 'h2') + roofing(wx - 4, top - 38, ww + 8, 18) : roofing(x - 2, top, w + 4, 15));
  }
  if (kind === 'arch') {
    const top = b - 112, c = x + w / 2, wide = w > 64, way = (cx: number, r: number, h: number): string => `M ${n(cx - r)} ${b} V ${n(b - h)} a ${n(r)} ${n(r)} 0 0 1 ${n(r * 2)} 0 V ${b} Z`, cols = wide ? [0.05, 0.31, 0.69, 0.95] : [0.1, 0.9];
    return drawn(rect(x, top + 26, w, 86), 'marble', 1.5) + hatch(rect(x + w * 0.9, top + 26, w * 0.1, 86), 'h2') + drawn(way(c, w * 0.17, 46), 'hole', 1.3) + (wide ? drawn(way(x + w * 0.18, w * 0.075, 30) + way(x + w * 0.82, w * 0.075, 30), 'hole', 1.1) : '') + cols.map((q) => column(x + w * q, b, 6, 82)).join('')
      + drawn(rect(x - 4, top + 22, w + 8, 7), 'marble', 1.3) + drawn(rect(x, top, w, 22), 'marble', 1.4) + line(`M ${n(x + 9)} ${top + 7} H ${n(x + w - 9)} M ${n(x + 9)} ${top + 13} H ${n(x + w - 9)}`, 1.6, 0.7) + drawn(rect(x - 3, top - 5, w + 6, 6), 'marble', 1.2) + put(F.horse('gold').replace(/--ts-(hair|near)/g, '--ts-gold'), c - 3, top - 5, 0.24) + put(F.horse('gold').replace(/--ts-(hair|near)/g, '--ts-gold'), c + 5, top - 5, 0.24) + drawn(rect(c - 24, top - 16, 11, 11), 'gold', 1);
  }
  if (kind === 'curia') {
    const top = b - 100, c = x + w / 2;
    return drawn(rect(x, top, w, 100), 'wall', 1.6) + line(times(7, (i) => `M ${n(x)} ${top + 12 + i * 12} H ${n(x + w)}`), 0.8, 0.45) + hatch(rect(x + w * 0.8, top, w * 0.2, 100), 'h2') + drawn(times(3, (i) => `M ${n(x + w * (0.2 + i * 0.3) - 5)} ${top + 36} v -13 a 5 5 0 0 1 10 0 v 13 Z`), 'hole', 1.1)
      + times(2, (i) => drawn(rect(c - 15 - i * 5, b - 10 + i * 5, 30 + i * 10, 5), 'marble', 1)) + drawn(rect(c - 10, b - 56, 20, 46), 'gold', 1.3) + drawn(`${rect(c - 7, b - 53, 6, 43)} ${rect(c + 1, b - 53, 6, 43)}`, 'roof', 1) + drawn(rect(x - 4, top - 6, w + 8, 8), 'marble', 1.3) + drawn(poly([x - 5, top - 6], [c, top - 6 - w * 0.27], [x + w + 5, top - 6]), 'roof', 1.5) + hatch(poly([x - 5, top - 6], [c, top - 6 - w * 0.27], [x + w + 5, top - 6]), 'tile');
  }
  if (kind === 'rostra') {
    const top = b - 34;
    return put(F.citizen({ border: true, arm: 'up' }), x + w * 0.52, top - 3, 0.44) + put(F.citizen({ border: true, arm: 'fold' }), x + w * 0.2, top - 3, 0.42) + drawn(rect(x, top, w, 34), 'stone', 1.5) + hatch(rect(x, top, w, 34), 'brick', 0.6) + drawn(rect(x - 3, top - 5, w + 6, 6), 'marble', 1.3)
      + times(4, (i) => { const a = x + 8 + (i * (w - 26)) / 3.2; return drawn(`M ${n(a)} ${b - 24} C ${n(a + 6)} ${b - 26} ${n(a + 10)} ${b - 23} ${n(a + 19)} ${b - 25} L ${n(a + 14)} ${b - 20} L ${n(a + 20)} ${b - 18} L ${n(a + 13)} ${b - 16} L ${n(a + 18)} ${b - 12} C ${n(a + 10)} ${b - 11} ${n(a + 5)} ${b - 12} ${n(a)} ${b - 9} Z`, 'gold', 1.1); });
  }
  return '';
}
/** One building as a string, for a plate that is made whole (ui/cityArt.ts). */
export const buildingArt = (kind: ForumKind, x: number, w: number, base: number, m: Stuff): string => { const d = draw(kind, x, w, base); return m === 'tufa' ? d.replace(/--ts-marble/g, '--ts-toga2') : m === 'mine' ? d.replace(/--ts-(marble|wall|toga2)/g, '--ts-gold') : d; };
/** One building, standing on `base`. Before the marble the city is of brown tufa; what his own house built is of gold. */
export function ForumBuilding({ kind, x, w, base, m }: { kind: ForumKind; x: number; w: number; base: number; m: Stuff }) {
  return <g dangerouslySetInnerHTML={{ __html: buildingArt(kind, x, w, base, m) }} />;
}

/** How far the city has grown, from a few roofs under the kings to the crowded hills of the emperors. */
export const cityGrowth = (year: number): number => Math.max(0.12, Math.min(1, (year + 650) / 800));
const hillY = (x: number): number => PLATE.hill + 10 + 24 * Math.sin(x / 236 + 0.7) + 10 * Math.sin(x / 82);

/** The houses on the hills behind, more and taller as the centuries pass. */
export function city(year: number, from: number, to: number): string {
  const g = cityGrowth(year); let out = '';
  for (let k = from; k < to; k++) {
    const r = series(71 + k * 13), many = Math.round(27 * g) + 4;
    for (let i = 0; i < many; i++) {
      const x = 8 + ((i + 0.5 + (r() - 0.5) * 0.5) / many) * (PLATE.w - 70), tall = g > 0.6 && r() > 0.7, y = hillY(x) + k * 26 + 24;
      out += house(x, y, 30 + r() * 20, tall ? 42 + 14 * g : 22 + r() * 12, r).still;
    }
  }
  return out;
}
/** the hills, the sky over them, and the first of the houses */
export function ground(year: number): string {
  const { w: W, h: H, base: B } = PLATE; let ridge = `M -10 ${n(hillY(0))}`; for (let x = 0; x <= W + 10; x += 20) ridge += ` L ${x} ${n(hillY(x))}`;
  const r = series(9); let sky = ''; for (let y = 74; y < 190; y += 13) for (let x = r() * 60; x < W;) { const l = 90 + r() * 260; sky += `M ${n(x)} ${y} h ${n(l)} `; x += l + 20 + r() * 90; }
  const hill = `${ridge} V ${B} H -10 Z`;
  return fill(rect(0, 0, W, H), 'low') + '<circle cx="1180" cy="124" r="36" fill="var(--ts-sun)"/>' + line(sky, 1, 0.25) + drawn(hill, 'hill', 1.3) + hatch(hill, 'h1', 0.6) + city(year, 0, 1);
}
export function paving(): string {
  const { w: W, h: H, base: B } = PLATE;
  return drawn(rect(-10, B, W + 20, H - B + 10), 'stone', 1.5) + line(times(27, (i) => { const t = (i - 13) / 13; return `M ${n(W / 2 + t * 790)} ${B} L ${n(W / 2 + t * 1300)} ${H}`; }) + ` M 0 ${B + 16} H ${W} M 0 ${B + 42} H ${W} M 0 ${B + 74} H ${W}`, 0.9, 0.4);
}
/** the people on the paving: men in the toga, women in the cloak, a slave with a load, more of them as the city grows */
function people(year: number): string {
  const { w: W, base: B } = PLATE, r = series(31), g = cityGrowth(year), many = Math.round(8 + 14 * g), all: [number, string][] = [];
  for (let i = 0; i < many; i++) {
    const x = 26 + ((i + 0.2 + 0.6 * r()) / many) * (W - 60), y = B + 22 + r() * (Math.abs(x - W / 2) < 100 ? 22 : 58), // nobody stands on the name of the street
      k = 0.48 + (y - B) / 420, flip = r() > 0.5, t = r(), beard = (year > 117 && year < 312) || year < -290;
    const who = t < 0.2 ? F.woman({ cloth: r() < 0.4 ? 'red' : 'toga2' }) : t < 0.36 ? F.warrior({ helm: 'hair', shield: 'none', tunic: 'edge', arm: 'none', stride: 0.6 }) : F.citizen({ cloth: r() < 0.3 ? 'toga2' : 'toga', border: r() < 0.3, arm: r() < 0.35 ? 'out' : r() < 0.6 ? 'fold' : 'down', head: r() < 0.16 ? 'bald' : 'bare', beard: beard && r() < 0.6 });
    all.push([y, put(who, x, y, k, flip)]);
    if (t > 0.75) all.push([y + 1, put(F.citizen({ cloth: 'toga', border: t > 0.9, arm: 'fold' }), x + (flip ? -30 : 30), y + 1, k, !flip)]);
  }
  return all.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('');
}
const Art = ({ d }: { d: string }) => <g pointer-events="none" dangerouslySetInnerHTML={{ __html: d }} />;

/** The plate: sky, hills, city, paving and people, with whatever stands on it drawn by the caller in between. */
export function ForumPlate({ year, back, children }: { year: number; back?: ComponentChildren; children: ComponentChildren }) {
  return (
    <>
      <Art d={DEFS + ground(year)} />
      {back}
      <Art d={city(year, 1, 4) + paving()} />
      {children}
      <Art d={people(year)} />
      <text x={PLATE.w / 2} y={PLATE.h - 12} text-anchor="middle" class="fa-name">Sacra Via</text>
    </>
  );
}
