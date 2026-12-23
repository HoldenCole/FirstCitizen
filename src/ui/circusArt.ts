// The Circus seen from the seats (ui/circusGame.tsx, R723): the far seats, the barrier with its cones and its lap counter,
// the sand, and the teams, which are drawn once and then only moved. Where a team is at every moment of a lap is said here
// too (`where`): along the near straight, round the far post, back behind the barrier, round the near one and up again.
import type { Company } from '../engine/quadrigae';
import { inUse } from '../data/datedThings';
import * as F from './stageFigures';
import { Cast } from './stageKit';
import { crowdFront } from './stageArt';
import { tiers } from './placeKit';
import { chariot } from './raceArt';
import { drawn, fill, hatch, line, n, rect, temple } from './titleScene';

/** The sheet: a long one, and a short one for a narrow screen. */
export interface Sheet { W: number; H: number; /** the barrier from post to post */ a: number; b: number; /** a team near, for so many */ k: number; /** where the leader waits between two laps, and the last man */ lead: number; tail: number; type: number }
export const sheetOf = (tall: boolean, teams: number): Sheet => (tall
  ? { W: 900, H: 600, a: 170, b: 730, k: teams > 4 ? 0.52 : 0.68, lead: 660, tail: 200, type: 30 }
  : { W: 1600, H: 600, a: 250, b: 1350, k: teams > 4 ? 0.54 : 0.72, lead: 1200, tail: 210, type: 23 });

export const clothOf = (c: Company): string => `q${c}`;
/** a green or a blue one is known by its name too: nobody has to tell them by the colour */
export const cloth = (c: Company): string => `var(--ts-q${c})`;

const at = (x: number, y: number, body: string, cls = '', k = 1): string => `<g transform="translate(${n(x)} ${n(y)}) scale(${k})">${cls ? `<g class="${cls}">${body}</g>` : body}</g>`;
/** a post: three cones on a foot */
const post = (x: number): string => { let o = drawn(`M ${x - 52} 330 V 312 C ${x - 52} 300 ${x + 52} 300 ${x + 52} 312 V 330 Z`, 'marble', 1.5); for (const d of [-26, 0, 26]) o += drawn(`M ${x + d - 14} 306 L ${x + d - 3} 214 h 6 L ${x + d + 14} 306 Z`, 'gold', 1.4) + line(`M ${x + d - 9} 270 h 18 M ${x + d - 6} 246 h 12`, 1.3); return o; };

/** Behind the far straight: the seats across the way, with Caesar's box, the shrine or the consuls' chairs, and the gates. */
export function farArt(g: Sheet, year: number, box: boolean): string {
  const { W } = g, wood = year < -46; let o = fill(rect(0, 0, W, g.H), 'sand') + fill(rect(0, 0, W, 60), 'low');
  o += drawn(rect(-10, 26, W + 20, 150), 'wall', 1.4);
  if (wood) { let p = ''; for (let x = 20; x < W; x += 74) p += `M ${x} 26 V 10 M ${x} 10 h 30 `; o += line(p, 2.4, 0.8); } // planks and awnings; the arcades are Caesar's and after
  else { let arches = ''; for (let x = 10; x < W; x += 52) arches += `M ${x} 24 V 12 a 14 11 0 0 1 28 0 V 24 Z `; o += drawn(rect(-10, 0, W + 20, 27), 'marble', 1.3) + drawn(arches, 'hole', 0.9); }
  o += tiers(-10, W + 10, 48, 9, 14.4, 7) + drawn(rect(-10, 170, W + 20, 15), 'marble', 1.4) + hatch(rect(-10, 170, W + 20, 15), 'h1', 0.6);
  const m = W * 0.62;
  if (box) o += drawn(rect(m, 96, 150, 76), 'marble', 1.5) + drawn(`M ${m - 10} 96 L ${m + 18} 66 H ${m + 132} L ${m + 160} 96 Z`, 'red', 1.4) + at(m + 74, 170, F.seated({ border: true }), '', 0.62) + at(m + 30, 170, F.warrior({ helm: 'crested', shield: 'none', arm: 'stand', stride: 0.3 }), '', 0.5) + at(m + 122, 170, F.warrior({ helm: 'crested', shield: 'none', arm: 'stand', stride: 0.3 }), '', 0.5);
  else o += drawn(rect(m, 120, 130, 52), 'marble', 1.4) + at(m + 40, 172, F.seated({ border: true }), '', 0.52) + at(m + 90, 172, F.seated({ border: true }), '', 0.52);
  for (const x of [W * 0.12, W * 0.36, W * 0.9]) o += line(`M ${n(x)} 172 V 30`, 2) + drawn(`M ${n(x)} 32 c 16 -6 24 8 42 2 v 20 c -18 6 -26 -8 -42 -2 Z`, 'red', 1.1);
  let ruts = ''; for (let i = 0; i < 26; i++) { const x = (i * 397) % W; ruts += `M ${x} ${196 + ((i * 37) % 48)} h ${30 + ((i * 53) % 70)} `; }
  return o + line(ruts, 1.1, 0.32);
}
/** The barrier: what stands on it depends on the year, and so does what the laps are counted with. */
export function barrierArt(g: Sheet, year: number): string {
  const { a, b } = g, L = b - a, wall = rect(a, 262, L, 52);
  let o = drawn(wall, 'marble', 1.6) + hatch(wall, 'h1', 0.55) + line(`M ${a} 276 H ${b}`, 1, 0.6) + post(a - 52) + post(b + 52);
  const x = (t: number) => a + L * t, big = L > 700;
  if (big) o += temple(x(0.16), 264, 92, 62, 4, 24) + F.g(F.citizen({ cloth: 'marble', arm: 'up' }), `translate(${n(x(0.33))} 264) scale(.62)`);
  o += year >= -10 ? drawn(`M ${x(0.5) - 15} 264 L ${x(0.5) - 9} 104 L ${x(0.5)} 86 L ${x(0.5) + 9} 104 L ${x(0.5) + 15} 264 Z`, 'stone', 1.6) + line([116, 138, 160, 182, 204, 226, 246].map((y) => `M ${x(0.5) - 6} ${y} h 12`).join(' '), 1.3) : line(`M ${x(0.5)} 264 V 120`, 6) + drawn(`M ${x(0.5)} 122 h 40 l -10 11 l 10 11 h -40 Z`, 'red', 1.2);
  if (big) o += line(`M ${x(0.86)} 264 V 206`, 5) + F.g(F.citizen({ cloth: 'gold', arm: 'up' }), `translate(${n(x(0.86))} 208) scale(.36)`);
  // seven eggs from 174 BC, seven dolphins from 33 BC (Livy 41.27; Dio 49.43); before that a man called them
  if (year >= -174) {
    const c = x(big ? 0.68 : 0.74), k = big ? 1 : 0.8; let f = line('M 10 86 V 32 M 200 86 V 32', 5) + drawn(rect(0, 24, 210, 9), 'marble', 1.4);
    for (let i = 0; i < 7; i++) f += at(18 + i * 29, 24, year >= -33 ? drawn('M -10 0 C -12 -18 2 -24 10 -14 L 14 -18 L 12 -8 C 6 -12 -2 -10 -2 0 Z', 'gold', 1.3) : drawn('M -7 -1 C -9 -20 9 -20 7 -1 Z', 'marble', 1.3), `cg-lap cg-lap${i + 1}`);
    o += at(c - 105 * k, 264 - 86 * k, f, '', k);
  }
  return o;
}
/** The sand before you, and the heads of the men in the rows below. */
export function nearArt(g: Sheet): string { let d = ''; for (let i = 0; i < 60; i++) { const x = (i * 397) % g.W, y = 336 + ((i * 71) % 240), l = 40 + ((i * 53) % 140) * (y / 500); d += `M ${x} ${y} h ${n(l)} `; } return line(d, 1.4, 0.3); }
export function crowdArt(g: Sheet): string { const c = new Cast('cgc'), tall = g.W < 1000; return `<g class="cg-crowd">${crowdFront(c, tall ? 660 : 664, tall ? 1.35 : 1.3, tall ? 84 : 72, -20, g.W + 20, 21)}</g>${c.defs()}`; }

/** One team, with all that can be seen on it: classes on the group show the whip, the foam, the shaking wheel. */
export function carArt(co: Company, i: number): string {
  const foam = [0, 1, 2, 3].map((h) => `<circle cx="${160 + h * 15}" cy="${-66 - h * 7}" r="4.5"/><circle cx="${151 + h * 15}" cy="${-59 - h * 7}" r="3.2"/>`).join('');
  return `<ellipse class="cg-under" cx="70" cy="2" rx="165" ry="13"/>`
    + `<g class="cg-dust">${line('M -44 -4 c -16 -14 -34 -8 -40 2 M -58 -16 c -14 -10 -30 -4 -34 6 M -86 -2 c -14 -12 -30 -6 -36 4', 3.4, 0.55, 'smoke')}</g>`
    + chariot(clothOf(co), i, `<path class="cg-whip" d="M 10 -84 C 22 -134 62 -138 92 -98"/>`) + `<g class="cg-foam">${foam}</g>`
    + `<g class="cg-crack"><path d="M -31 -17 l 9 -4 l -3 8 l 10 1"/><circle cx="-6" cy="-17" r="23"/></g>`;
}

/** What is left at the post: the car on its side, a wheel by itself, and the man, who has cut himself loose. */
export function wreckArt(co: Company): string {
  const wheel = (x: number, y: number, k: number) => at(x, y, `<ellipse rx="17" ry="7" fill="none" stroke="var(--ts-ink)" stroke-width="6"/><ellipse rx="17" ry="7" fill="none" stroke="var(--ts-roof)" stroke-width="3"/>${line('M -16 0 H 16 M -8 -5 L 8 5 M 8 -5 L -8 5', 2)}`, '', k);
  return `<ellipse cx="10" cy="4" rx="110" ry="14" fill="color-mix(in srgb, var(--ts-ink) 16%, transparent)"/>` + at(0, 0, `<g transform="translate(10 -12) rotate(104)">${drawn('M -30 -4 L -34 -26 C -18 -32 8 -32 24 -38 C 30 -38 32 -22 28 -4 Z', clothOf(co), 1.8)}</g>`) + wheel(74, -4, 1.1) + line('M 34 -6 L 96 -22', 4)
    + at(-58, 0, F.warrior({ helm: 'cap', shield: 'none', tunic: clothOf(co), arm: 'none', stride: 0.5 }), '', 0.95) + line('M -20 -58 c -14 -16 -34 -10 -42 -26 M 60 -40 c 10 -18 30 -14 34 -34', 3.4, 0.4, 'smoke');
}

export interface Spot { x: number; y: number; k: number; /** how much of its length is turned to us, and which way */ f: number; near: boolean }
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const laneY = (i: number, of: number): number => lerp(of > 4 ? 380 : 398, of > 4 ? 578 : 576, of > 1 ? i / (of - 1) : 0.5);
/** where a team waits, so many lengths behind the first */
export const waitX = (g: Sheet, gap: number): number => { const room = g.lead - g.tail; return g.lead - room * (1 - Math.exp((-Math.max(0, gap) * 0.13 * (g.W / 1600) * 1600) / room)); };
/** where they stand at the gates, which were set in a curve so that nobody had the shorter way */
export const gateX = (g: Sheet, i: number, of: number): number => g.tail + (g.W < 1000 ? 130 : 230) * (1 - i / of);
export interface Lap { from: number; to: number; /** the inside of the turn, or the outside */ turn: 'cut' | 'wide' | 'even'; /** he goes no further than the far post */ falls?: boolean }
const TURN = 300;
/** A team at the time `t` (0 to 1) of a lap. */
export function where(g: Sheet, i: number, of: number, l: Lap, t: number): Spot {
  const yn = laneY(i, of), yf = lerp(212, 250, of > 1 ? i / (of - 1) : 0.5), kf = g.k * 0.5, R = l.turn === 'cut' ? 84 : l.turn === 'wide' ? 190 : 132, right = g.b + 20, left = g.a - 20;
  const s1 = right - l.from, far = (right - left) * 0.8, s5 = Math.max(0, l.to - left), all = s1 + TURN + far + TURN + s5;
  let d = Math.min(1, t) * all; if (l.falls) d = Math.min(d, s1 + TURN * 0.42);
  const bend = (u: number): number => { const c = Math.cos(u * Math.PI); return Math.sign(c || 1) * Math.max(0.32, Math.abs(c)); };
  if (d < s1) return { x: l.from + d, y: yn, k: g.k, f: 1, near: true };
  d -= s1; if (d < TURN) { const u = d / TURN, e = (1 - Math.cos(u * Math.PI)) / 2; return { x: right + Math.sin(u * Math.PI) * R, y: lerp(yn, yf, e), k: lerp(g.k, kf, e), f: bend(u), near: u < 0.5 }; }
  d -= TURN; if (d < far) return { x: right - d / 0.8, y: yf, k: kf, f: -1, near: false };
  d -= far; if (d < TURN) { const u = d / TURN, e = (1 - Math.cos(u * Math.PI)) / 2; return { x: left - Math.sin(u * Math.PI) * R, y: lerp(yf, yn, e), k: lerp(kf, g.k, e), f: -bend(u), near: u >= 0.5 }; }
  return { x: left + (d - TURN), y: yn, k: g.k, f: 1, near: true };
}
export const place = (p: Spot): string => `translate(${n(p.x)} ${n(p.y)}) scale(${(p.k * p.f).toFixed(3)} ${p.k.toFixed(3)})`;
/** whether the words for a company are its own colour, or a country */
export const coShort = (c: Company, year: number): string => ({ green: 'Greens', blue: 'Blues', red: 'Reds', white: 'Whites', campania: 'Campania', sicilia: 'Sicily', etruria: 'Etruria', apulia: 'Apulia' }[c] ?? (inUse('reds', year) ? 'Reds' : ''));
