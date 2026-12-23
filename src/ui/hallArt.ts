// The hall of the man's own house at the head of his page (ui/hall.tsx): a room up a stair, rented rooms, a house with an
// atrium or the palace, with what is his in it (the masks of the dead, a trophy, the rods of his office), and round him the
// people of his life. His rivals stand outside, in the door to the street. Pure strings; nothing is left to chance.
import * as F from './stageFigures';
import { column } from './stageArt';
import { hills } from './stageKit';
import { cloud, DEFS, drawn, fill, hatch, house, line, n, poly, rect, series, tree } from './titleScene';
import type { Season } from './pageArt';

export const HW = 1600, HH = 330;
const G = 226; // where the wall meets the floor
export interface Guest { /** how he took what was done to him this month */ mark?: 'good' | 'bad'; id: string; tie: string; draw: string; tint: Record<string, string>; /** his size: a child is smaller */ k: number; foe?: boolean; me?: boolean; /** his name, said when he is pointed at */ name?: string }
export interface HallView { kind: 'tenement' | 'rooms' | 'atrium' | 'palace'; big: boolean; masks: boolean; trophy: boolean; lictors: number; season: Season; year: number; books: boolean; cradle: boolean; /** how many decisions wait, and how many actions he has left */ waiting?: number; actions?: number; /** men at his door in the morning */ callers?: boolean }
/** What of the drawing is seen: the middle of the room, from under the roof to the front of the floor. */
export const HALL_VIEW = { x: 150, y: -90, w: 1300, h: 420 };

const flame = (x: number, y: number): string => fill(`M ${x} ${y} c -7 -8 -2 -14 0 -22 c 4 8 8 14 0 22 Z`, 'sun');
const lamp = (x: number, y: number, h: number): string => line(`M ${x} ${y} V ${y - h} M ${x - 13} ${y + 2} L ${x} ${y - 9} L ${x + 13} ${y + 2} M ${x - 10} ${y - h} H ${x + 10}`, 4.4) + line(`M ${x} ${y} V ${y - h}`, 2, 1, 'gold') + flame(x, y - h - 3);
const DOOR: [number, number] = [1084, 1190];
/** the street through the open door */
function street(v: HallView): string {
  const [a, b] = DOOR, r = series(23), hs = house(a + 14, 214, 40, 74, r).still + house(a + 66, 214, 44, 96, r).still;
  return `<g clip-path="url(#ha-door)">${fill(rect(a, 40, b - a, G - 40), 'low')}${cloud(a - 20, 84, 120, 10)}${hills(170, 26, 7, v.season === 'winter' ? 'marble' : 'far', 0.4).replace(/L 1620 620 L 0 620 Z/, `L 1620 ${G} L 0 ${G} Z`)}${hs}${fill(rect(a, 212, b - a, 24), 'stone')}</g>`;
}
const frame = (c: string): string => { const [a, b] = DOOR; return line(`M ${a} ${G + 4} V 58 H ${b} V ${G + 4}`, 11) + line(`M ${a} ${G + 4} V 58 H ${b} V ${G + 4}`, 8, 1, c) + drawn(poly([a - 4, 64], [a - 34, 50], [a - 34, G + 22], [a - 4, G + 4]), 'door', 1.6) + line(`M ${a - 24} 74 V ${G + 2} M ${a - 14} 78 V ${G - 2}`, 1, 0.7, 'gold'); };
const floorOf = (from: number, to: number, c: string, slabs: boolean): string => {
  let d = ''; for (let i = -9; i <= 9; i++) d += `M ${n(800 + i * ((to - from) / 18))} ${G} L ${n(800 + i * 130)} ${HH} `;
  return drawn(`M ${from} ${G} H ${to} L 1700 ${HH + 4} H -100 Z`, c, 1.5) + line(`${slabs ? d : ''} ${[14, 34, 62, 92].map((y) => `M 0 ${G + y} H 1600`).join(' ')}`, 0.9, 0.42);
};
const walls = (from: number, to: number, c: string, dado: string): string => fill(rect(0, -90, HW, HH + 90), 'shade') + hatch(rect(0, -90, HW, HH + 90), 'h2', 0.7) + drawn(rect(from, 4, to - from, G - 4), c, 1.7) + fill(rect(from, 150, to - from, G - 150), dado, ' opacity=".5"') + line(`M ${from} 150 H ${to} M ${from} 156 H ${to} M ${from} 4 L ${n(from - (from * 94) / 64)} -90 M ${to} 4 L ${n(to + ((HW - to) * 94) / 64)} -90 M ${from} ${G} L 0 ${G + 74} M ${to} ${G} L ${HW} ${G + 74}`, 1.4);
/** the roof over him: planks on their beams, and in a house with an atrium the square of sky over the basin */
const ceiling = (from: number, to: number, c: string, open: boolean): string => {
  const up = (x: number, y: number): number => 800 + (x - 800) * (1 + ((4 - y) / 64) * (from / (800 - from))); // everything runs from one point
  let beams = ''; for (let x = from + 58; x < to; x += 58) beams += `M ${n(x)} 4 L ${n(up(x, -90))} -90 `;
  const cross = [-14, -40, -76].map((y) => `M ${n(up(from, y))} ${y} H ${n(up(to, y))}`).join(' '), hole = poly([up(670, -20), -20], [up(930, -20), -20], [up(930, -72), -72], [up(670, -72), -72]);
  return drawn(poly([from, 4], [to, 4], [up(to, -90), -90], [up(from, -90), -90]), c, 1.6) + line(beams, 1.1, 0.55) + line(cross, 3.4, 0.6)
    + (open ? drawn(hole, 'low', 2) + cloud(760, -44, 110, 9) + line(hole, 5) + line(hole, 2, 1, 'edge') : '');
};
const mask = (x: number, y: number): string => drawn(rect(x - 25, y, 50, 66), 'roof', 1.4) + drawn(rect(x - 20, y + 6, 40, 54), 'hole', 1.1) + drawn(`M ${x - 12} ${y + 24} C ${x - 12} ${y + 10} ${x + 12} ${y + 10} ${x + 12} ${y + 24} C ${x + 13} ${y + 40} ${x + 7} ${y + 53} ${x} ${y + 53} C ${x - 7} ${y + 53} ${x - 13} ${y + 40} ${x - 12} ${y + 24} Z`, 'toga', 1.2) + line(`M ${x - 7} ${y + 29} h 5 M ${x + 2} ${y + 29} h 5 M ${x} ${y + 31} v 7 M ${x - 3} ${y + 45} h 6`, 1.2);
const shrine = (x: number, y: number, k: number): string => F.g(drawn(poly([-55, 0], [0, -30], [55, 0]), 'marble', 1.4) + drawn(rect(-43, 0, 86, 74), 'glint', 1.4) + F.g(F.citizen({ cloth: 'red', arm: 'up' }), 'translate(-16 68) scale(.5)') + F.g(F.citizen({ cloth: 'red', arm: 'up' }), 'translate(16 68) scale(-.5 .5)') + drawn(rect(-51, 72, 102, 8), 'marble', 1.3) + flame(-34, 72) + flame(34, 72), `translate(${x} ${y}) scale(${k})`);
const chest = (x: number, y: number): string => drawn(rect(x - 40, y - 40, 80, 38), 'roof', 1.7) + drawn(`M ${x - 43} ${y - 40} C ${x - 40} ${y - 54} ${x + 40} ${y - 54} ${x + 43} ${y - 40} Z`, 'roof', 1.7) + line(`M ${x - 24} ${y - 50} V ${y - 2} M ${x + 24} ${y - 50} V ${y - 2} M ${x - 40} ${y - 20} H ${x + 40}`, 3, 1, 'gold') + drawn(rect(x - 6, y - 43, 12, 13), 'gold', 1.1);
const books = (x: number, y: number): string => drawn(`M ${x - 22} ${y} L ${x - 25} ${y - 34} H ${x + 25} L ${x + 22} ${y} Z`, 'roof', 1.6) + [-15, -5, 5, 15].map((d, i) => drawn(rect(x + d - 5, y - 56 + (i % 2) * 5, 10, 26), 'toga2', 1.1) + line(`M ${x + d} ${y - 58 + (i % 2) * 5} v -5`, 2, 1, 'red')).join('') + drawn(`M ${x - 25} ${y - 34} H ${x + 25} l -1 9 H ${x - 24} Z`, 'roof', 1.4);
const cradleAt = (x: number, y: number): string => line(`M ${x - 30} ${y - 1} C ${x - 14} ${y + 6} ${x + 14} ${y + 6} ${x + 30} ${y - 1}`, 5) + line(`M ${x - 30} ${y - 1} C ${x - 14} ${y + 6} ${x + 14} ${y + 6} ${x + 30} ${y - 1}`, 2.4, 1, 'roof') + drawn(`M ${x - 32} ${y - 30} H ${x + 32} L ${x + 24} ${y - 4} H ${x - 24} Z`, 'roof', 1.6) + drawn(`M ${x - 28} ${y - 30} C ${x - 20} ${y - 42} ${x + 16} ${y - 40} ${x + 28} ${y - 30} Z`, 'toga2', 1.3);

function poor(v: HallView, rented: boolean): string {
  let o = walls(300, 1300, 'wall', rented ? 'roof' : 'edge') + ceiling(300, 1300, 'roof', false);
  let beams = ''; for (let x = 340; x < 1300; x += 104) beams += `${rect(x, 4, 24, 16)} `; o += drawn(beams, 'roof', 1.3) + line('M 300 22 H 1300', 2);
  // the plaster is going
  o += line('M 640 30 l 12 26 l -8 20 l 14 24 M 652 56 l 16 8 M 980 24 l -10 30 l 8 16 M 560 210 l 18 -22 l -4 -20', 1.2, 0.7) + drawn('M 936 166 C 948 156 974 160 980 174 C 976 190 948 192 938 184 Z', 'stone', 1) + hatch('M 936 166 C 948 156 974 160 980 174 C 976 190 948 192 938 184 Z', 'brick', 0.8);
  o += drawn(rect(806, 48, 84, 62), 'marble', 1.4) + drawn(rect(814, 56, 68, 46), 'low', 1.2) + line('M 848 56 V 102 M 814 79 H 882', 2.4) + (rented ? drawn(rect(782, 46, 24, 66), 'roof', 1.4) + drawn(rect(890, 46, 24, 66), 'roof', 1.4) : '');
  o += street(v) + '{door}' + frame('roof') + floorOf(300, 1300, rented ? 'stone' : 'edge', rented) + (rented ? '' : hatch(`M 300 ${G} H 1300 L 1700 ${HH + 4} H -100 Z`, 'h1', 0.6));
  // a shelf with a few pots, the bed, and coals in a pan
  o += line('M 950 96 H 1050', 6) + line('M 950 96 H 1050', 3, 1, 'roof') + drawn('M 962 92 c -6 -6 -5 -18 2 -22 h 10 c 7 4 8 16 2 22 Z M 996 92 v -16 h 18 v 16 Z M 1028 92 c -5 -7 -4 -20 3 -26 h 6 c 7 6 8 19 3 26 Z', 'edge', 1.2);
  o += rented ? shrine(980, 128, 0.66) + drawn(rect(560, 214, 110, 10), 'roof', 1.5) + line('M 572 224 V 262 M 658 224 V 262', 5) + books(612, 214) : line('M 540 214 V 262 M 690 214 V 262', 6) + drawn(rect(530, 206, 172, 12), 'roof', 1.5) + drawn('M 536 206 C 540 192 580 190 600 198 C 640 192 690 196 700 206 Z', 'toga2', 1.4) + line('M 462 232 V 268 M 514 232 V 268', 5) + drawn(rect(454, 222, 68, 10), 'roof', 1.5) + drawn('M 468 222 l 5 -13 h 24 l -4 13 Z', 'toga2', 1.3) + line('M 500 221 l 14 -9', 2.6);
  if (v.season === 'winter' || v.season === 'autumn') o += drawn('M 996 268 h 60 l -10 14 h -40 Z', 'gold', 1.5) + line('M 1006 282 L 1000 300 M 1046 282 L 1052 300', 4) + flame(1016, 268) + flame(1034, 268);
  return o + (v.cradle ? cradleAt(620, 300) : '');
}
function great(v: HallView): string {
  const pal = v.kind === 'palace';
  let o = walls(220, 1380, pal ? 'marble' : 'wall', pal || v.big ? 'red' : 'roof') + ceiling(220, 1380, pal ? 'gold' : 'roof', true);
  // painted garlands, the study beyond with the garden behind it, and the garden's light
  o += line('M 240 30 C 300 58 360 58 420 30 C 480 58 540 58 600 30 M 940 30 C 980 52 1020 52 1060 30 M 1216 30 C 1260 54 1320 54 1370 30', 6, 1, 'leaf') + line('M 240 30 C 300 58 360 58 420 30 C 480 58 540 58 600 30 M 940 30 C 980 52 1020 52 1060 30 M 1216 30 C 1260 54 1320 54 1370 30', 1.2, 0.8);
  o += drawn(rect(668, 34, 264, G - 34), 'low', 1.6) + `<g clip-path="url(#ha-back)">${tree(706, 206, 2)}${tree(894, 206, 2.2)}${tree(800, 200, v.season === 'winter' ? 1.2 : 1.6)}${fill(rect(668, 196, 264, 40), 'leaf')}${column(740, 206, 10, 120)}${column(860, 206, 10, 120)}</g>` + drawn(rect(654, 22, 292, 13), 'marble', 1.5);
  if (v.masks) for (const x of v.big ? [460, 520, 580] : [500, 560]) o += mask(x, 70);
  o += shrine(1010, 104, 0.92) + street(v) + '{door}' + frame('marble') + floorOf(220, 1380, 'stone', true);
  for (const x of v.big || pal ? [250, 404, 634, 966, 1230, 1350] : [404, 634, 966, 1230]) o += column(x, G + 3, pal ? 30 : 24, 216, pal ? 'glint' : 'marble');
  // the basin under the open roof
  o += drawn(poly([664, 250], [936, 250], [972, 280], [628, 280]), 'marble', 1.5) + drawn(poly([680, 254], [920, 254], [946, 275], [654, 275]), 'water', 1.4) + line('M 720 262 h 50 M 800 268 h 70 M 700 270 h 30', 1.1, 0.7, 'glint');
  o += lamp(612, 262, 112) + lamp(988, 262, 112) + chest(1290, 286);
  if (v.trophy) o += F.g(F.spoils('tribes'), 'translate(1260 226) scale(1.05)');
  if (pal) o += drawn(rect(430, 196, 60, 34), 'marble', 1.6) + F.g(F.citizen({ cloth: 'gold', arm: 'up' }), 'translate(460 197) scale(1.1)');
  if (v.books) o += books(556, 292);
  // the couch for guests, with its cushions, and the small table before it
  o += line('M 288 268 V 298 M 392 268 V 298', 6) + drawn(rect(282, 254, 116, 16), 'roof', 1.6) + drawn('M 286 254 C 290 238 384 238 394 254 Z', 'red', 1.5) + drawn('M 284 254 C 280 230 300 226 308 236 C 314 244 312 254 308 254 Z', 'toga2', 1.4) + line('M 330 304 L 336 284 M 372 304 L 366 284', 3.4) + drawn(rect(324, 278, 54, 6), 'marble', 1.3) + drawn('M 334 278 c 0 -10 14 -10 14 0 Z M 356 278 v -12 h 8 v 12 Z', 'gold', 1.1);
  return o + (v.cradle ? cradleAt(1050, 306) : '');
}

/** The things in the room that are doors to a page: what is shown when one is pointed at, the shape that takes the hand, and
 *  where its word stands. */
export interface HallDoor { go: 'actions' | 'decisions' | 'career' | 'family' | 'estates' | 'world' | 'gods' | 'people' | 'door'; word: string; d: string; x: number; y: number }
export function hallDoors(v: HallView): HallDoor[] {
  const [a, b] = DOOR, count = (k: number | undefined, one: string, more: string): string => (k ? `, ${k} ${k === 1 ? one : more}` : '');
  const actions = `The street: Actions${count(v.actions, 'left', 'left')}`, decisions = (it: string): string => `${it}: Decisions${count(v.waiting, 'waits', 'wait')}`;
  const men: HallDoor[] = v.callers ? [{ go: 'door', word: 'The morning callers', d: rect(1168, 196, 78, 112), x: 1206, y: 188 }] : [];
  const out: HallDoor = { go: 'actions', word: actions, d: `${rect(a - 38, 44, 38, G - 26)} ${rect(a, 44, b - a + 6, 62)}`, x: (a + b) / 2 - 16, y: 38 };
  if (v.kind === 'tenement' || v.kind === 'rooms') return [
    v.kind === 'rooms' ? { go: 'decisions', word: decisions('The table'), d: rect(554, 150, 122, 114), x: 612, y: 144 } : { go: 'decisions', word: decisions('The tablets'), d: rect(452, 200, 72, 70), x: 556, y: 180 },
    { go: 'world', word: 'The window: the World', d: rect(780, 42, 136, 74), x: 848, y: 36 },
    { go: 'estates', word: 'The shelf: Estates', d: rect(946, 60, 108, 42), x: 1000, y: 54 },
    ...(v.kind === 'rooms' ? [{ go: 'gods' as const, word: 'The shrine: Gods', d: rect(940, 106, 80, 82), x: 980, y: 100 }] : []),
    out, ...men,
  ];
  return [
    ...(v.masks ? [{ go: 'family' as const, word: 'The masks of the dead: Family', d: v.big ? rect(432, 66, 176, 74) : rect(472, 66, 116, 74), x: v.big ? 520 : 530, y: 58 }] : []),
    ...(v.books ? [{ go: 'career' as const, word: 'The books: Career', d: rect(528, 232, 56, 62), x: 556, y: 314 }] : []),
    { go: 'decisions', word: decisions('The study'), d: rect(660, 22, 280, 190), x: 800, y: 64 },
    { go: 'gods', word: 'The shrine: Gods', d: rect(956, 72, 90, 112), x: 1006, y: 64 },
    { go: 'people', word: 'The couches: a dinner', d: rect(276, 218, 124, 84), x: 338, y: 212 },
    out, ...men,
    { go: 'estates', word: 'The strongbox: Estates', d: rect(1244, 228, 92, 60), x: 1290, y: 308 },
  ];
}
const doorway = (d: HallDoor): string => `<g class="hall-door" data-go="${d.go}" tabindex="0" role="button" aria-label="${d.word}"><path d="${d.d}" class="hall-hit"/><text x="${n(d.x)}" y="${n(d.y)}" text-anchor="middle" aria-hidden="true">${d.word}</text></g>`;

/** how he took it: a small wreath, or a jagged line */
export const tookIt = (m: 'good' | 'bad', x: number, y: number): string => (m === 'good' ? drawn(`M ${n(x - 9)} ${n(y)} c 2 9 16 9 18 0 c 2 6 -2 13 -9 13 c -7 0 -11 -7 -9 -13 Z`, 'gold', 1.2) : line(`M ${n(x - 10)} ${n(y)} l 6 6 l 5 -8 l 5 8 l 6 -6`, 3, 1, 'red'));
/** Where they stand: his wife at his side, the rest as they come, and those who wish him ill outside. */
const PLACES: [number, number][] = [[712, 300], [900, 302], [984, 298], [618, 298], [1050, 300]];
const at = (g: Guest, x: number, y: number, k: number, flip: boolean): string => {
  const css = Object.entries(g.tint).map(([a, b]) => `${a}:${b}`).join(';'), kk = k * g.k;
  return `<g data-who="${g.id}" class="hall-who" tabindex="0" role="button" aria-label="${g.me ? 'You' : `${g.name ? `${g.name}, ` : ''}${g.tie}`}"><g transform="translate(${n(x)} ${n(y)}) scale(${n(flip ? -kk * 100 : kk * 100)}e-2 ${n(kk * 100)}e-2)" style="${css}">${g.draw}</g>${g.me ? `<path d="M ${n(x - 29 * k)} ${n(y + 2)} C ${n(x - 10 * k)} ${n(y + 7)} ${n(x + 14 * k)} ${n(y + 7)} ${n(x + 31 * k)} ${n(y + 1)}" class="hall-line"/>` : g.foe ? '' : `<text x="${n(x)}" y="${n(y + 22)}" text-anchor="middle" class="hall-tie">${g.tie}</text>`}${g.name && !g.me ? `<text x="${n(x)}" y="${n(g.foe ? y - 118 * kk : y + 22)}" text-anchor="middle" class="hall-name">${g.name}, ${g.tie}</text>` : ''}${g.mark ? tookIt(g.mark, x, y - 108 * kk) : ''}</g>`;
};
/** The whole strip. `turn` is what is kept of it on a narrow window: the middle, in any case. */
export function hallPlate(v: HallView, guests: Guest[]): string {
  const foes = guests.filter((g) => g.foe).slice(0, 2), own = guests.filter((g) => !g.foe && !g.me).slice(0, PLACES.length), me = guests.find((g) => g.me);
  const out = foes.map((g, i) => at(g, foes.length > 1 ? 1116 + i * 48 : 1140, G + 4, 1.02, true)).join('');
  const wait = v.callers ? F.g(F.onlooker(5), 'translate(1190 300) scale(1.1)') + F.g(F.warrior({ helm: 'hair', shield: 'none', tunic: 'edge', arm: 'none', stride: 0.2 }), 'translate(1222 302) scale(-.98 .98)') : '';
  const rods = Array.from({ length: Math.min(2, v.lictors) }, (_, i) => F.g(F.lictor(), `translate(${(v.callers ? 1262 : 1232) + i * 60} ${290 + i * 6}) scale(-1.08 1.08)`)).join('');
  const room = (v.kind === 'atrium' || v.kind === 'palace' ? great(v) : poor(v, v.kind === 'rooms')).replace('{door}', out);
  const clips = `<clipPath id="ha-door">${`<path d="${rect(DOOR[0], 56, DOOR[1] - DOOR[0], G - 50)}"/>`}</clipPath><clipPath id="ha-back"><path d="${rect(669, 35, 262, G - 35)}"/></clipPath>`;
  return `<svg viewBox="${HALL_VIEW.x} ${HALL_VIEW.y} ${HALL_VIEW.w} ${HALL_VIEW.h}" preserveAspectRatio="xMidYMax slice" role="group" aria-label="Your hall">${DEFS}${clips}${room}${foes.length ? `<text x="${(DOOR[0] + DOOR[1]) / 2}" y="${G + 27}" text-anchor="middle">${foes.map((g) => g.tie).join(' and ')}</text>` : ''}${rods}${wait}${hallDoors(v).map(doorway).join('')}${own.map((g, i) => at(g, ...PLACES[i], 1.12, PLACES[i][0] > 800)).join('')}${me ? at(me, 804, 304, 1.2, false) : ''}</svg>`;
}
