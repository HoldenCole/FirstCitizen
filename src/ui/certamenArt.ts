// The drawings on the boards of a contest (ui/certamen.tsx, R724): pure strings, in the colours of the plates.
import type { Crowd, Market, Stair, Stone } from '../engine/certamenState';
import { citizen, seated } from './stageFigures';

const MAN = 'M6 1.2a2.3 2.3 0 1 1 0 4.6a2.3 2.3 0 0 1 0-4.6M2.4 8.4q3.6-3 7.2 0l1.1 11.4H1.3z';
const at = (x: number, y: number, k: number, art: string, flip = false) => `<g transform="translate(${x} ${y}) scale(${flip ? -k : k} ${k})">${art}</g>`;
/** a column: whole, cracked, falling, down */
export const shaft = (hp: number): string => hp === 3 ? '<path class="st" d="M22 24h36v100H22z"/><path class="ln" d="M30 26v96M40 26v96M50 26v96"/><path class="st" d="M14 14h52v10H14zM14 124h52v10H14z"/>'
  : hp > 0 ? (hp === 1 ? '<g transform="rotate(5 40 128)">' : '<g>') + '<path class="st" d="M22 24h36v100H22z"/><path class="ln" d="M30 26v96M50 26v96"/><path class="cr" d="M26 24l10 18-8 14 16 16-6 14 12 18-4 18"/><path class="cr" d="M36 42l14-8M44 72l12 2"/>' + (hp === 1 ? '<path class="cr" d="M54 24l-8 22 10 16-14 22 10 40M24 60l12 8M24 96l14-6"/>' : '') + '<path class="st" d="M14 14h52v10H14zM14 124h52v10H14z"/></g>'
    : '<path class="st" d="M14 124h52v10H14zM22 102l12-8 8 6 14-10v34H22z"/><path class="st" d="M60 118l22-12 7 13-22 12zM2 122l14-6 5 12-14 6z"/>';
export const mended = (hp: number, mason: boolean): string => shaft(hp) + (mason ? at(78, 134, 0.62, citizen({ cloth: 'roof', arm: 'up', head: 'cap' }), true) : '');
export const roof = (down: number, tilt: number): string => `<g transform="translate(0 ${down * 3}) rotate(${tilt.toFixed(1)} 250 40)"><path class="st" d="M10 40L250 4L490 40Z"/><path class="ln" d="M60 36L250 10L440 36Z"/><path class="st" d="M6 40H494V51H6z"/></g>`;
export function stair(b: Stair): string {
  const X = (i: number) => 24 + i * 45, Y = (i: number) => 204 - i * 15; let o = '';
  o += `<path class="st" d="M10 218${Array.from({ length: b.n + 1 }, (_x, i) => `V${Y(i)}H${X(i) + (i === b.n ? 24 : 22)}`).join('')}V218Z"/>`;
  o += `<path class="st" d="M${X(b.n) - 22} ${Y(b.n)}V${Y(b.n) - 64}H${X(b.n) + 24}V${Y(b.n)}Z"/><path class="dk" d="M${X(b.n) - 14} ${Y(b.n)}V${Y(b.n) - 54}H${X(b.n) + 16}V${Y(b.n)}Z"/>`;
  for (const g of b.gates) if (!b.open.includes(g)) o += at(X(g) + 22, Y(g) - 1, 0.5, seated({ cloth: 'edge' }), true) + `<path class="cr" d="M${X(g) + 2} ${Y(g) - 32}H${X(g) + 34}"/>`;
  if (!b.bar && b.plan > 0) for (let j = 1; j <= b.plan && b.him + j <= b.n; j++) o += `<ellipse class="ft" cx="${X(b.him + j)}" cy="${Y(b.him + j) - 3}" rx="7" ry="2.6"/>`;
  const same = b.me === b.him;
  return o + at(X(b.him) + (same ? 11 : 0), Y(b.him), 0.6, citizen({ cloth: 'edge', arm: b.plan < 0 && !b.bar ? 'out' : 'down' }), b.me < b.him) + at(X(b.me) - (same ? 9 : 0), Y(b.me), 0.6, citizen({ border: true, arm: 'out' }));
}
export const stone = (x: Stone, cx: number, y: number, next = false): string => { const r = 9 + x.w * 2.4, k = next ? 'nx' : `k${x.k}`; return `<g class="${k}">${x.k === 0 ? `<circle cx="${cx}" cy="${y - r}" r="${r}"/>` : x.k === 1 ? `<path d="M${cx - r * 1.25} ${y}L${cx} ${y - r * 2}L${cx + r * 1.25} ${y}Z"/>` : `<path d="M${cx - r} ${y}V${y - r * 1.7}H${cx + r}V${y}Z"/>`}<text x="${cx}" y="${y - r * (x.k === 1 ? 0.42 : 0.6)}">${x.w}</text></g>`; };
export function pile(list: Stone[], cx: number, y: number): string { let o = '', row = 0, x = -56, tall = 0; list.forEach((q) => { const w = (9 + q.w * 2.4) * 2.2; if (x + w > 64) { row += tall + 2; x = -52; tall = 0; } o += stone(q, cx + x + w / 2, y - row); x += w; tall = Math.max(tall, (9 + q.w * 2.4) * 2); }); return o; }
export function scales(L: number, R: number, mine: Stone[], his: Stone[], plan: Stone): string {
  return `<path class="st" d="M244 40h12v160h-12zM206 200h88v12h-88z"/><path class="ln2" d="M100 ${L - 30}L250 48L400 ${R - 30}"/><circle class="st" cx="250" cy="44" r="8"/>`
    + [[100, L, mine], [400, R, his]].map(([x, y, l]) => { const X = x as number, Y = (y as number) + 74; return `<path class="ln" d="M${X} ${(y as number) - 30}L${X - 74} ${Y}M${X} ${(y as number) - 30}L${X + 74} ${Y}"/><path class="st" d="M${X - 78} ${Y}H${X + 78}C${X + 60} ${Y + 20} ${X - 60} ${Y + 20} ${X - 78} ${Y}Z"/>${pile(l as Stone[], X, Y)}`; }).join('') + stone(plan, 478, 40, true);
}
export const weight = (k: 0 | 1 | 2): string => `<g class="k${k}">${k === 0 ? '<circle cx="10" cy="10" r="8"/>' : k === 1 ? '<path d="M1 18L10 2L19 18Z"/>' : '<path d="M3 3H17V17H3Z"/>'}</g>`;
const JAR = [ // a sack, an oil jar, a wine jar, a bale
  '<path d="M6 40C0 24 6 14 14 11L12 4H26L24 11C32 14 38 24 32 40Z"/>', '<path d="M12 4H26V9H24C36 14 36 30 24 40H14C2 30 2 14 14 9H12Z"/>', '<path d="M14 2H24V10C32 16 30 28 19 42C8 28 6 16 14 10Z"/><path class="ln" d="M14 6C6 6 6 14 10 15M24 6C32 6 32 14 28 15"/>', '<path d="M3 14H35V40H3Z"/><path class="ln" d="M12 14V40M26 14V40"/>'];
export const stall = (b: Market, i: number): string => `<path class="ln" d="M8 112H92"/>${Array.from({ length: 9 }, (_x, n) => `<path class="${n < b.price[i] ? (b.price[i] >= 7 ? 'hi' : b.price[i] <= 3 ? 'lo' : 'md') : 'no'}" d="M14 ${106 - n * 11}h16v8h-16z"/>`).join('')}<g class="jar" transform="translate(46 60) scale(1.2)">${JAR[i]}</g><text x="72" y="40">${b.price[i]}</text>`;
const row = (n: number, x0: number, dir: 1 | -1, cls: string): string => Array.from({ length: Math.min(n, 40) }, (_x, i) => `<path class="${cls}" transform="translate(${x0 + dir * ((i % 10) * 15 + (Math.floor(i / 10) % 2) * 7)} ${146 - Math.floor(i / 10) * 24}) scale(1.5)" d="${MAN}"/>`).reverse().join('');
export function crowd(b: Crowd): string {
  const nt = b.night;
  return `<path class="ln" d="M4 178H496"/>${row(b.safe, 6, 1, 'mn')}${row(b.his, 474, -1, 'hs')}`
    + (nt ? `<path class="nt" d="M176 6H324V178H176Z"/><path class="hs2" d="M176 60H206V40H232V70H262V52H292V76H324V178H176Z"/><path class="dr2" d="M184 178V140H202V178M240 178V134H262V178M296 178V142H314V178"/>${Array.from({ length: Math.min(6, nt.n) }, (_x, i) => `<circle class="lp" cx="${190 + i * 24}" cy="20" r="${5 - i * 0.6}"/>`).join('')}${Array.from({ length: Math.min(nt.crowd, 27) }, (_x, i) => `<path class="tn" transform="translate(${182 + (i % 9) * 15} ${146 - Math.floor(i / 9) * 26}) scale(1.5)" d="${MAN}"/>`).reverse().join('')}` : at(250, 178, 0.9, citizen({ border: true, arm: 'up' })));
}
/** a water-clock: what is left in the upper jar */
const glass = (n: number): string => { const k = Math.min(6, Math.max(0, n)) / 6, h = 31 * k; return `<path class="sd" d="M75 ${66 - h}H103V66H75Z"/><path class="gl" d="M73 32H105L103 68H92V73H86V68H75Z"/><path class="gl" d="M79 82H99V97H79Z"/><path class="sd" d="M79 ${97 - 13 * (1 - k)}H99V97H79Z"/>${n > 0 ? '<path class="dr" d="M89 75v3"/>' : ''}`; };
export const door = (n: number, full: number, sand: number, i: number): string => `<path class="st" d="M2 128V12H66V128Z"/><path class="${n ? 'dk' : 'op'}" d="M10 128V22H58V128Z"/>${n ? at(34, 128, 0.86, citizen({ cloth: ['toga2', 'roof', 'hair'][i], arm: 'fold', beard: i === 1, head: i === 2 ? 'veil' : 'bare' })) + glass(sand) : ''}${Array.from({ length: full }, (_x, j) => `<circle class="${j < full - n ? 'wx' : 'nw'}" cx="${74 + (j % 2) * 15}" cy="${108 + Math.floor(j / 2) * 15}" r="5.5"/>`).join('')}`;
