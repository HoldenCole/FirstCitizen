// The city he lives in, drawn whole: the Forum in front as it stood that year, and on the hills behind it the places a man
// goes to, each to be pressed; with whom he may meet there this month, and what is new. And the same for a man away from
// Rome: the place he is in, with the things of it standing in front. Pure strings; nothing is left to chance.
import type { Spot } from '../engine/ring';
import { buildingArt, city, paving, PLATE, type ForumKind, type Stuff } from './forumArt';
import { tookIt, type Guest } from './hallArt';
import { farHills, midCity, TOWN, type CityWork } from './cityHills';
import { put, type Season } from './pageArt';
import * as F from './stageFigures';
import { column } from './stageArt';
import { cloud, DEFS, drawn, hatch, house, line, n, poly, rect, series, tree } from './titleScene';

export const CITY = { w: PLATE.w, h: PLATE.h, back: 196, front: PLATE.base };
export interface CityMark { spot: Spot; name: string; /** something is new here */ news?: string; sign?: string; /** nothing to do there this month */ quiet?: boolean; who?: Guest }
export interface CityView { year: number; marble: boolean; land: { name: string; kind: ForumKind; x: number; w: number }[]; marks: CityMark[]; season?: Season; /** what his house has raised, and what it is raising */ works?: CityWork[] }

const r2 = (seed: number) => series(seed);
const awning = (x: number, y: number, c: string): string => line(`M ${x} ${y} V ${y - 34} M ${x + 44} ${y} V ${y - 34}`, 2.6) + drawn(poly([x - 5, y - 28], [x + 4, y - 42], [x + 42, y - 42], [x + 50, y - 28]), c, 1.4) + drawn(rect(x + 2, y - 15, 42, 7), 'roof', 1.2) + drawn(`M ${x + 8} ${y - 15} a 5 5 0 0 1 10 0 Z M ${x + 20} ${y - 15} a 5 5 0 0 1 10 0 Z M ${x + 31} ${y - 15} a 4 4 0 0 1 9 0 Z`, 'gold', 0.9);
const ship = (x: number, y: number, k: number): string => F.g(line('M 0 -6 V -86', 4) + drawn('M -40 -80 C -28 -76 28 -76 42 -80 C 48 -62 48 -44 42 -32 C 22 -38 -22 -38 -40 -32 C -34 -44 -34 -62 -40 -80 Z', 'toga2', 1.7) + drawn('M -66 -20 C -40 -14 40 -14 62 -24 L 74 -34 C 70 -12 56 2 40 4 H -44 C -56 0 -64 -8 -66 -20 Z', 'roof', 1.8) + line('M -58 -10 H 58', 1.2, 0.7), `translate(${x} ${y}) scale(${k})`);

/** the place itself, round its own middle and standing on `b` */
function off(spot: Spot, c: number, b: number, m: Stuff, year: number): string {
  if (spot === 'campus') return drawn(`M ${c - 86} ${b + 6} C ${c - 60} ${b - 10} ${c + 60} ${b - 10} ${c + 88} ${b + 6} Z`, 'leaf', 1.2) + tree(c - 70, b, 1.5) + tree(c + 76, b, 1.7) + line(`M ${c - 52} ${b - 3} V ${b - 22} M ${c - 34} ${b - 5} V ${b - 24} M ${c - 16} ${b - 6} V ${b - 25} M ${c + 2} ${b - 6} V ${b - 25} M ${c - 56} ${b - 16} H ${c + 6} M ${c - 56} ${b - 8} H ${c + 6}`, 2.2, 1, 'roof') + put(F.standingHorse('roof'), c + 38, b - 2, 0.42);
  if (spot === 'docks') return drawn(`M ${c - 92} ${b + 12} V ${b - 10} H ${c + 92} V ${b + 12} Z`, 'water', 1.3) + line(`M ${c - 80} ${b + 2} h 40 M ${c + 20} ${b + 5} h 50`, 1.1, 0.7, 'glint') + ship(c - 28, b - 8, 0.72) + drawn(rect(c + 38, b - 26, 44, 16), 'stone', 1.3) + drawn(`${rect(c + 44, b - 40, 15, 14)} ${rect(c + 61, b - 38, 14, 12)}`, 'roof', 1.1);
  // before Agrippa a bath is a low house with small windows; before Caesar the Circus is a valley with banks of planks (R815)
  if (spot === 'baths' && year < -33) { const t = b - 34; return drawn(rect(c - 46, t, 92, 34), 'wall', 1.5) + hatch(rect(c + 26, t, 20, 34), 'h2') + drawn(poly([c - 54, t], [c - 38, t - 17], [c + 38, t - 17], [c + 54, t]), 'roof', 1.5) + hatch(poly([c - 54, t], [c - 38, t - 17], [c + 38, t - 17], [c + 54, t]), 'tile') + [-32, 12, 30].map((x) => drawn(rect(c + x - 4, t + 7, 8, 7), 'hole', 1)).join('') + drawn(rect(c - 14, b - 24, 16, 24), 'door', 1.2) + drawn(rect(c + 20, t - 28, 10, 15), 'stone', 1.1) + line(`M ${c + 25} ${t - 29} c -8 -8 8 -14 0 -24 c -5 -7 4 -12 1 -19`, 4, 0.4, 'smoke'); }
  if (spot === 'circus' && year < -50) { const w = 188, t = b - 30, rows = [0, 1, 2]; return drawn(`M ${c - w / 2} ${b} C ${c - w / 2 + 10} ${t - 12} ${c + w / 2 - 10} ${t - 12} ${c + w / 2} ${b} Z`, 'leaf', 1.4) + drawn(`M ${c - w / 2 + 20} ${b} C ${c - w / 2 + 34} ${b - 22} ${c + w / 2 - 34} ${b - 22} ${c + w / 2 - 20} ${b} Z`, 'sand', 1.2) + rows.map((i) => drawn(poly([c - 62 + i * 3, t - 6 + i * 6], [c + 62 - i * 3, t - 6 + i * 6], [c + 62 - i * 3, t - 2 + i * 6], [c - 62 + i * 3, t - 2 + i * 6]), 'roof', 0.9)).join('') + [-56, -28, 0, 28, 56].map((x) => line(`M ${c + x} ${t - 6} V ${t + 14}`, 1.6)).join('') + line(`M ${c - 40} ${b - 5} h .1 M ${c + 40} ${b - 5} h .1`, 7, 1, 'gold') + [-78, 78].map((x, i) => line(`M ${c + x} ${b - 12} V ${b - 40}`, 1.8) + drawn(`M ${c + x} ${b - 40} l 16 4 l -16 5 Z`, ['red', 'toga'][i], 0.9)).join('') + put(F.horse('roof'), c - 26, b - 3, 0.16) + put(F.horse('hair'), c + 20, b - 3, 0.16); }
  if (spot === 'baths') { const t = b - 44; return drawn(rect(c - 66, t, 132, 44), 'wall', 1.5) + hatch(rect(c + 42, t, 24, 44), 'h2') + drawn(`M ${c - 32} ${t} C ${c - 30} ${t - 40} ${c + 30} ${t - 40} ${c + 32} ${t} Z`, 'roof', 1.5) + drawn(`M ${c - 6} ${t - 26} a 6 6 0 0 1 12 0 Z`, 'hole', 1) + [-52, -28, 22, 46].map((x) => drawn(`M ${c + x - 6} ${b} V ${b - 20} a 6 6 0 0 1 12 0 V ${b} Z`, 'hole', 1)).join('') + drawn(`M ${c - 9} ${b} V ${b - 26} a 9 9 0 0 1 18 0 V ${b} Z`, 'door', 1.2) + drawn(rect(c - 70, t - 5, 140, 6), 'marble', 1.2) + line(`M ${c + 50} ${t - 6} c -8 -10 8 -16 0 -28 c -5 -8 4 -14 1 -22`, 4, 0.4, 'smoke'); }
  if (spot === 'school') return buildingArt('portico', c - 62, 124, b, m) + put(F.seated({ cloth: 'toga' }), c - 4, b - 6, 0.36) + [18, 32, 46].map((x) => put(F.warrior({ helm: 'hair', shield: 'none', tunic: 'toga2', arm: 'none', stride: 0.2 }), c + x, b - 5, 0.24)).join('');
  if (spot === 'subura') { const r = r2(331); return [[-78, 34, 86], [-40, 38, 104], [2, 32, 78], [36, 40, 96]].map(([x, w, h]) => house(c + x, b, w, h, r).still).join('') + line(`M ${c - 44} ${b - 70} C ${c - 20} ${b - 60} ${c - 14} ${b - 60} ${c + 2} ${b - 66}`, 1) + drawn(`M ${c - 34} ${b - 65} l 9 3 l -2 13 l -9 -3 Z M ${c - 18} ${b - 61} l 9 -1 l 1 12 l -9 1 Z`, 'red', 0.9); }
  if (spot === 'rival') { const t = b - 58; return drawn(rect(c - 62, t, 124, 58), 'wall', 1.6) + hatch(rect(c + 36, t, 26, 58), 'h2') + drawn(poly([c - 70, t], [c - 54, t - 20], [c + 54, t - 20], [c + 70, t]), 'roof', 1.5) + hatch(poly([c - 70, t], [c - 54, t - 20], [c + 54, t - 20], [c + 70, t]), 'tile') + column(c - 22, b, 8, 52) + column(c + 22, b, 8, 52) + drawn(rect(c - 14, b - 44, 28, 44), 'door', 1.5) + line(`M ${c} ${b - 44} V ${b} M ${c - 4} ${b - 22} h .1 M ${c + 4} ${b - 22} h .1`, 2, 1, 'gold') + drawn(`M ${c - 44} ${b - 36} h 10 v 12 h -10 Z M ${c + 34} ${b - 36} h 10 v 12 h -10 Z`, 'hole', 1); }
  if (spot === 'palace') return buildingArt('basilica', c - 84, 168, b, 'stone') + drawn(rect(c - 96, b - 40, 14, 40), 'marble', 1.2) + drawn(rect(c + 82, b - 40, 14, 40), 'marble', 1.2) + line(`M ${c - 89} ${b - 40} V ${b - 66} M ${c + 89} ${b - 40} V ${b - 66}`, 2) + drawn(`M ${c - 89} ${b - 66} h 16 v 10 h -16 Z M ${c + 89} ${b - 66} h 16 v 10 h -16 Z`, 'red', 1);
  if (spot === 'circus') { const t = b - 46, w = 188, a = Array.from({ length: 10 }, (_, i) => { const x = c - w / 2 + 12 + i * 18; return `M ${n(x - 5)} ${b} V ${b - 20} a 5 5 0 0 1 10 0 V ${b} Z`; }).join(' '); return drawn(`M ${c - w / 2} ${b} V ${t + 14} C ${c - w / 2} ${t - 8} ${c + w / 2} ${t - 8} ${c + w / 2} ${t + 14} V ${b} Z`, 'wall', 1.6) + drawn(`M ${c - w / 2 + 12} ${t + 14} C ${c - w / 2 + 16} ${t + 1} ${c + w / 2 - 16} ${t + 1} ${c + w / 2 - 12} ${t + 14} C ${c + w / 2 - 20} ${t + 22} ${c - w / 2 + 20} ${t + 22} ${c - w / 2 + 12} ${t + 14} Z`, 'sand', 1.2) + line(`M ${c - 50} ${t + 13} H ${c + 50}`, 4, 1, 'marble') + drawn(a, 'hole', 0.9) + [-70, -24, 24, 70].map((x, i) => line(`M ${c + x} ${t - 2} V ${t - 24}`, 1.8) + drawn(`M ${c + x} ${t - 24} l 16 4 l -16 5 Z`, ['red', 'leaf', 'toga', 'water'][i], 0.9)).join('') + put(F.horse('roof'), c - 26, t + 16, 0.16) + put(F.horse('hair'), c + 20, t + 16, 0.16); }
  if (spot === 'market') return [[-96, 'red'], [-28, 'toga2'], [42, 'leaf']].map(([x, k]) => awning(c + +x, b + (x === -28 ? 10 : 0), String(k))).join('');
  return '';
}

/** what is new, seen from far off: smoke over a street, a crowd, a ship in, a man who waits */
function signArt(sign: string | undefined, x: number, y: number, k: number, top: number): string {
  if (sign === 'smoke') return `<g class="ct-smoke">${[0, 1, 2].map((i) => `<g style="animation-delay:${-i * 1.6}s">${cloud(x - 34 + i * 9, top + 18, 74, 15).replace(/--ts-cloud/g, '--ts-smoke')}</g>`).join('')}</g>` + drawn(`M ${x - 12} ${y - 62} c -10 -14 2 -20 0 -34 c 12 8 8 18 14 20 c 3 -4 2 -8 1 -11 c 11 10 8 22 1 27 Z`, 'sun', 1.4);
  if (sign === 'crowd') return `<g class="ct-crowd">${[0, 1, 2, 3, 4, 5, 6].map((i) => put(F.onlooker(i + 3), x - 66 + i * 22 + (i % 2) * 5, y + 4 + (i % 3) * 5, 0.52 * k)).join('')}</g>`;
  if (sign === 'man') return put(F.warrior({ helm: 'hair', shield: 'none', tunic: 'edge', arm: 'none', stride: 0.4 }), x - 46 * k, y + 5, 0.6 * k);
  if (sign === 'stall') return awning(x - 74, y + 12, 'gold');
  if (sign === 'ship') return ship(x + 60, y + 2, 0.5);
  return '';
}
const pennant = (x: number, y: number): string => `<g class="ct-flag">${line(`M ${n(x)} ${n(y)} v 26`, 2.4) + drawn(`M ${n(x)} ${n(y)} l 20 6 l -20 7 Z`, 'red', 1.2)}</g>`;
/** a person who can be pressed, with how he took it over his head */
export function figure(g: Guest, x: number, y: number, k: number, flip = false, name = true): string {
  const css = Object.entries(g.tint).map(([a, b]) => `${a}:${b}`).join(';'), kk = k * g.k, top = y - 106 * kk;
  const mark = g.mark ? tookIt(g.mark, x, top) : '';
  return `<g data-who="${g.id}" class="hall-who ct-who" tabindex="0" role="button" aria-label="${g.me ? 'You' : `${g.name ?? ''}${g.tie ? `, ${g.tie}` : ''}`}"><path class="hall-hit" d="${rect(x - 30 * k, y - 112 * kk, 60 * k, 116 * kk)}"/><g transform="translate(${n(x)} ${n(y)}) scale(${n((flip ? -kk : kk) * 100)}e-2 ${n(kk * 100)}e-2)" style="${css}">${g.draw}</g>${mark}${name && g.name ? `<text x="${n(x)}" y="${n(y + 17)}" text-anchor="middle" class="ct-man">${g.me ? 'You' : g.name}</text>` : ''}</g>`;
}
const place = (m: CityMark, art: string, box: string, x: number, y: number): string => `<g data-spot="${m.spot}" class="ct-spot ${m.news ? 'ct-new' : m.quiet ? 'ct-quiet' : ''}" tabindex="0" role="button" aria-label="${m.name}${m.news ? `. ${m.news}` : m.quiet ? '. Nothing to do now' : ''}"><g class="ct-art">${art}</g><path d="${box}" class="hall-hit"/><text x="${n(Math.max(m.name.length * 5.4 + 8, Math.min(CITY.w - m.name.length * 5.4 - 8, x)))}" y="${n(y)}" text-anchor="middle" aria-hidden="true">${m.name}</text></g>`;

/** which building of the Forum a place is, and what it is where the year has none */
const FRONT: [Spot, RegExp, number, ForumKind, number][] = [['treasury', /^Temple of Saturn/, 62, 'temple', 92], ['rostra', /^Rostra/, 314, 'rostra', 92], ['curia', /^Curia/, 490, 'portico', 100], ['courts', /^Basilica Aemilia/, 606, 'portico', 120], ['temple', /^Temple of Castor/, 872, 'temple', 80]];
export function cityPlate(v: CityView): string {
  const at = (s: Spot): CityMark | undefined => v.marks.find((m) => m.spot === s), m: Stuff = v.marble ? 'stone' : 'tufa', used = new Set<string>();
  // the hills behind, from left to right, with room for as many as there are
  const back = (['docks', 'campus', 'baths', 'school', 'subura', 'circus', 'palace', 'rival'] as Spot[]).map(at).filter((x): x is CityMark => !!x), gap = CITY.w / back.length, b = CITY.back;
  // seven hills in one line, each flat at the top where something stands, with a dip between it and the next
  let ridge = `M -10 ${b + 40}`; back.forEach((_, i) => { const c = gap * (i + 0.5), h = gap * 0.36, d = 26 + ((i * 7) % 5) * 5; ridge += ` C ${n(c - gap * 0.42)} ${b + d} ${n(c - h - 14)} ${b - 1} ${n(c - h)} ${b - 1} H ${n(c + h)} C ${n(c + h + 14)} ${b - 1} ${n(c + gap * 0.42)} ${b + 26 + (((i + 1) * 7) % 5) * 5} ${n(c + gap * 0.5)} ${b + 26 + (((i + 1) * 7) % 5) * 5}`; }); ridge += ` L ${CITY.w + 10} ${b + 40} V 300 H -10 Z`;
  let hill = drawn(ridge, 'hill', 1.2) + hatch(ridge, 'h1', 0.45);
  back.forEach((k, i) => {
    const c = gap * (i + 0.5), half = Math.min(98, gap / 2 - 2);
    hill += place(k, off(k.spot, c, b, m, v.year) + (k.news ? signArt(k.sign, c, b, 0.8, 88) + pennant(c + half - 24, 56) : ''), rect(c - half, 40, half * 2, 168), c, 52 + (i % 2) * 18);
    if (k.who) hill += figure(k.who, c + (k.spot === 'rival' ? 42 : 34), b + 12, 0.66, true);
  });
  let front = '', men = '';
  const F0 = CITY.front;
  for (const [spot, re, cx, kind, w] of FRONT) {
    const l = v.land.find((x) => re.test(x.name)), k = at(spot), x = l ? l.x * 2 + 12 : cx - w / 2, wd = l ? l.w * 1.94 : w, c = x + wd / 2, art = buildingArt(l?.kind ?? kind, x, wd, F0, m);
    if (l) used.add(l.name);
    front += k ? place(k, art + (k.news ? signArt(k.sign, c, F0 + 18, 1, 200) + pennant(c + wd / 2 - 6, F0 - 158) : ''), rect(Math.max(4, c - Math.max(52, wd / 2)), F0 - 140, Math.max(104, wd), 226), Math.max(62, c), F0 + 80) : art;
    if (k?.who) men += figure(k.who, c + 60, F0 + 56, 0.86);
  }
  const rest = v.land.filter((l) => !used.has(l.name)).map((l) => buildingArt(l.kind, l.x * 2 + 12, l.w * 1.94, F0, m)).join('');
  const mk = at('market'); let stalls = '';
  if (mk) { const c = 1170; stalls = place(mk, off('market', c, F0 + 44, m, v.year) + (mk.news ? signArt(mk.sign, c + 24, F0 + 50, 1, 300) + pennant(c + 92, F0 - 18) : ''), rect(c - 110, F0 - 6, 220, 84), c, F0 + 80); if (mk.who) men += figure(mk.who, c + 138, F0 + 56, 0.86, true); }
  const air = v.season ?? 'spring';
  return `<svg class="ct-svg" viewBox="0 ${TOWN.top} ${TOWN.w} ${TOWN.h - TOWN.top}" preserveAspectRatio="xMidYMax slice" role="group" aria-label="The city">${DEFS}<g pointer-events="none">${farHills(v.year, air)}</g>${hill}${midCity(v.year, v.works ?? [])}<g transform="translate(0 ${TOWN.dy})"><g pointer-events="none">${city(v.year, 1, 4)}${paving()}${rest}</g>${front}${stalls}${men}</g></svg>`;
}

// ————————————————— Away from Rome —————————————————
const FAR_AT: Partial<Record<Spot, number>> = { men: 646, desk: 726, staff: 808, altar: 988, ground: 1064, gate: 1134 };
function thing(spot: Spot, x: number, y: number, year: number): string {
  if (spot === 'staff') return drawn(rect(x - 42, y - 14, 84, 14), 'stone', 1.4) + drawn(`M ${x - 15} ${y - 14} L ${x + 9} ${y - 40} M ${x + 15} ${y - 14} L ${x - 9} ${y - 40}`, 'roof', 3.4) + drawn(rect(x - 17, y - 46, 34, 7), 'red', 1.4) + line(`M ${x + 34} ${y - 14} V ${y - 84}`, 3) + drawn(rect(x + 24, y - 84, 20, 24), 'red', 1.2);
  if (spot === 'desk') return line(`M ${x - 26} ${y} L ${x - 18} ${y - 32} M ${x + 26} ${y} L ${x + 18} ${y - 32}`, 4, 1, 'roof') + drawn(rect(x - 32, y - 38, 64, 7), 'roof', 1.5) + drawn(rect(x - 22, y - 47, 24, 9), 'toga2', 1.2) + drawn(rect(x + 7, y - 45, 18, 7), 'gold', 1.2) + line(`M ${x + 12} ${y - 45} l 8 -16`, 1.8);
  if (spot === 'men') return line(`M ${x - 16} ${y} L ${x + 14} ${y - 8} M ${x + 16} ${y} L ${x - 14} ${y - 8}`, 5, 1, 'roof') + drawn(`M ${x} ${y - 4} c -16 -12 -2 -20 -2 -34 c 14 8 18 24 2 34 Z`, 'sun', 1.3) + put(F.warrior({ helm: 'hair', shield: 'none', tunic: 'red', arm: 'none', stride: 0.3 }), x - 34, y - 1, 0.74) + put(F.warrior({ helm: 'hair', shield: 'none', tunic: 'edge', arm: 'none', stride: 0.3 }), x + 34, y - 1, 0.7, true);
  if (spot === 'altar') return drawn(rect(x - 18, y - 36, 36, 36), 'marble', 1.5) + drawn(rect(x - 23, y - 42, 46, 7), 'marble', 1.4) + drawn(rect(x - 21, y - 5, 42, 6), 'marble', 1.2) + drawn(`M ${x} ${y - 42} c -9 -8 -2 -13 -1 -22 c 8 6 10 15 1 22 Z`, 'sun', 1.2) + line(`M ${x - 11} ${y - 21} c 7 8 15 8 22 0`, 1.6, 1, 'leaf');
  if (spot === 'ground') return put(year < 312 ? F.eagle() : F.banner('red'), x - 22, y, 0.46) + line(`M ${x + 14} ${y} V ${y - 58}`, 7) + line(`M ${x + 14} ${y} V ${y - 58}`, 4, 1, 'roof') + drawn(`M ${x - 4} ${y - 2} V ${y - 32} C ${x - 4} ${y - 38} ${x + 22} ${y - 38} ${x + 22} ${y - 32} V ${y - 2} Z`, 'red', 1.5) + drawn(`M ${x + 9} ${y - 23} a 5 6 0 1 0 .1 0 Z`, 'gold', 1.1);
  if (spot === 'gate') return drawn(`M ${x - 14} ${y} V ${y - 52} a 14 11 0 0 1 28 0 V ${y} Z`, 'stone', 1.6) + line(`M ${x - 7} ${y - 42} h 14 M ${x - 7} ${y - 33} h 14 M ${x} ${y - 24} v 12`, 1.6, 0.8) + drawn(rect(x - 19, y - 5, 38, 6), 'stone', 1.3);
  return '';
}
/** The place he is in, as the events draw it (`svg`), with a strip of ground before it, and on that what can be pressed. */
export function farPlate(svg: string, marks: CityMark[], people: (Guest)[], year: number): string {
  const body = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''), y = 200;
  let o = drawn(`M 380 190 C 560 178 700 186 820 182 C 980 178 1080 188 1230 182 V 246 H 380 Z`, 'sand', 1.3) + hatch('M 380 190 C 560 178 700 186 820 182 C 980 178 1080 188 1230 182 V 246 H 380 Z', 'h1', 0.35);
  for (const m of marks) { const x = FAR_AT[m.spot]; if (x) o += place(m, thing(m.spot, x, y, year), rect(x - 38, y - 78, 76, 112), Math.min(x, 1128), y + (marks.indexOf(m) % 2 ? 32 : 18)); }
  people.forEach((g, i) => { o += figure(g, g.me ? 876 : 914 + (i - 1) * 32, y + 2, 0.84, !g.me, true); });
  return `<svg class="ct-far" viewBox="428 0 743 240" preserveAspectRatio="xMidYMax slice" role="group" aria-label="Where you are"><g pointer-events="none">${body}</g>${o}</svg>`;
}
