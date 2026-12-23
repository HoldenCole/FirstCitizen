// The race on the stage (engine/race.ts): four teams at the gallop round the Circus. The seats, the barrier and the sand run
// past behind them on sheets of their own, so that the browser only slides pictures and draws nothing again; the teams
// change places by sliding too (moments.css, "the race"). Nothing moves for a player who has asked for no motion.
import type { StageView } from '../engine/stage';
import type { RaceLook } from '../engine/raceState';
import * as F from './stageFigures';
import { Cast, W } from './stageKit';
import { crowdFront } from './stageArt';
import { tiers } from './placeKit';
import { drawn, fill, hatch, line, n, rect, temple } from './titleScene';

const svg = (cls: string, w: number, h: number, body: string, box = `0 0 ${w} ${h}`): string => `<svg class="${cls}" viewBox="${box}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${body}</svg>`;
const at = (x: number, y: number, body: string, cls = '', k = 1): string => `<g transform="translate(${n(x)} ${n(y)}) scale(${k})">${cls ? `<g class="${cls}">${body}</g>` : body}</g>`;

/** A horse at the gallop: the body is one drawing and the legs swing from the shoulder and the hip. */
function racer(coat: string, beat: number): string {
  const b = ` rl${beat}`, leg = (x: number, y: number, pts: [number, number][], w: number, c: string) => at(x, y, F.limb([[0, 0], ...pts], w, coat) + line(`M ${pts[1][0] - 3} ${pts[1][1] + 1} h 6`, 3.4, 1, 'near'), `rl ${c}${b}`);
  const body = 'M -46 -58 C -44 -70 -30 -72 -14 -68 C 0 -66 12 -68 20 -72 L 42 -92 C 46 -97 53 -99 56 -96 L 59 -101 L 61 -93 C 67 -87 73 -78 76 -72 C 77 -68 73 -65 69 -67 L 57 -76 C 50 -69 44 -62 39 -55 C 36 -48 30 -42 22 -40 C 6 -36 -14 -38 -28 -40 C -40 -40 -47 -48 -46 -58 Z';
  return leg(-34, -46, [[-14, 18], [-8, 40]], 6.4, 'hind far') + leg(24, -46, [[18, 12], [22, 32]], 5.8, 'fore far')
    + drawn('M -45 -62 C -62 -70 -76 -58 -86 -62 C -76 -48 -60 -50 -44 -52 Z', 'near', 1.2) + drawn(body, coat, 1.8)
    + hatch('M -46 -56 C -40 -46 -20 -44 0 -46 C 16 -46 30 -52 36 -60 C 34 -48 28 -42 22 -40 C 6 -36 -14 -38 -28 -40 C -40 -40 -47 -48 -46 -56 Z', 'h2', 1)
    + drawn('M 20 -72 C 18 -82 30 -94 52 -97 C 42 -88 38 -80 36 -72 C 30 -76 26 -74 20 -72 Z', 'near', 1) + line('M 65 -82 h 2', 2.2) + line('M 70 -70 L 44 -74 L 6 -72', 1.2)
    + leg(-32, -44, [[-12, 18], [-4, 40]], 7.4, 'hind') + leg(26, -44, [[18, 12], [24, 32]], 6.6, 'fore');
}
const COATS = [['roof', 'edge', 'near', 'roof'], ['near', 'roof', 'edge', 'near'], ['edge', 'near', 'roof', 'edge'], ['toga', 'toga2', 'toga', 'edge']];
/** What each driver wears. Before the colours, cloth of the stable. */
const cloth = (year: number): string[] => [year >= 0 ? 'leaf' : 'gold', year >= 0 ? 'water' : 'roof', 'red', 'toga'];

/** Four horses abreast, a light car, and a man leaning back on the reins. */
const team = (i: number, year: number): string => chariot(cloth(year)[i], i);
/** the same for the race that is played (ui/circusArt.ts): any cloth, any of the four sets of coats, and what is hung on him */
export function chariot(c: string, coats: number, more = ''): string {
  let o = ''; const i = coats % COATS.length;
  for (let h = 3; h >= 0; h--) o += at(84 + h * 15, -h * 7, racer(COATS[i][h], h), `rh rh${h}`);
  o += at(0, 0, line('M 24 -34 L 92 -46', 4) + drawn('M -30 -24 L -34 -46 C -18 -52 8 -52 24 -58 C 30 -58 32 -42 28 -24 Z', c, 1.8) + line('M -28 -30 C -8 -26 12 -26 26 -30', 1.3)
    + at(-6, -26, F.warrior({ helm: 'cap', shield: 'none', tunic: c, arm: 'none', stride: 0.5 }), 'rd', 0.92)
    + line('M 14 -74 C 50 -76 90 -72 150 -76 M 14 -70 C 50 -70 90 -64 134 -68', 1.6)
    + at(-6, -17, `<circle r="17" fill="none" stroke="var(--ts-ink)" stroke-width="6"/><circle r="17" fill="none" stroke="var(--ts-roof)" stroke-width="3"/>${line('M 0 -16 V 16 M -16 0 H 16 M -11 -11 L 11 11 M 11 -11 L -11 11', 2)}`, 'rw') + more, 'rc');
  return o;
}
const puff = (): string => `<g class="rp">${line('M -44 -4 c -16 -14 -34 -8 -40 2 M -58 -16 c -14 -10 -30 -4 -34 6 M -86 -2 c -14 -12 -30 -6 -36 4', 3.4, 0.55, 'smoke')}</g>`;

/** The seats across the track: they go past slowly. */
function seats(): string {
  let o = fill(rect(0, 0, W, 300), 'low') + drawn(rect(-10, 40, W + 20, 214), 'wall', 1.4);
  let arches = ''; for (let x = 10; x < W; x += 64) arches += `M ${x} 74 V 58 a 17 14 0 0 1 34 0 V 74 Z `; o += drawn(rect(-10, 22, W + 20, 20), 'marble', 1.4) + drawn(arches, 'hole', 1);
  o += tiers(-10, W + 10, 92, 9, 17, 7) + drawn(rect(-10, 246, W + 20, 20), 'marble', 1.5) + hatch(rect(-10, 246, W + 20, 20), 'h1', 0.7);
  o += drawn(rect(980, 176, 190, 72), 'marble', 1.6) + drawn(`M 968 176 L 1000 142 H 1150 L 1182 176 Z`, 'red', 1.5) + line('M 992 200 q 22 14 44 0 q 22 14 44 0 q 22 14 44 0 q 22 14 44 0', 4, 1, 'leaf');
  for (const x of [300, 640, 1400]) o += line(`M ${x} 246 V 86`, 2) + drawn(`M ${x} 88 C ${x + 18} 82 ${x + 26} 96 ${x + 46} 90 V 112 C ${x + 26} 118 ${x + 18} 104 ${x} 110 Z`, 'red', 1.2);
  return o;
}
/** The barrier down the middle: an obelisk or a mast, a shrine, a statue, and the three cones that they turn round. */
function barrier(year: number): string {
  const r = rect(-10, 116, W + 20, 40); let o = drawn(r, 'marble', 1.6) + hatch(r, 'h1', 0.6) + line(`M 0 128 H ${W}`, 1, 0.6);
  for (const d of [0, 34, 68]) o += drawn(`M ${1230 + d - 17} 116 L ${1230 + d - 3} 20 h 6 L ${1230 + d + 17} 116 Z`, 'gold', 1.5) + line(`M ${1230 + d - 10} 76 h 20 M ${1230 + d - 7} 54 h 14`, 1.4);
  o += temple(420, 118, 96, 74, 4, 28) + line('M 690 116 V 40 M 700 40 H 680', 5) + F.g(F.citizen({ cloth: 'gold', arm: 'up' }), 'translate(690 44) scale(.42)');
  o += year >= -10 ? drawn('M 930 116 L 936 -40 L 944 -56 L 952 -40 L 958 116 Z', 'stone', 1.6) + line('M 940 -30 h 8 M 939 -8 h 10 M 939 16 h 10 M 938 40 h 12 M 938 64 h 12 M 937 88 h 14', 1.4) : line('M 944 116 V -40', 7) + drawn('M 944 -38 h 46 l -12 12 l 12 12 h -46 Z', 'red', 1.3);
  return o + F.g(F.citizen({ cloth: 'marble', arm: 'up' }), 'translate(110 118) scale(.7)');
}
/** the sand, with the ruts of the laps before */
function sand(): string { let d = ''; for (let i = 0; i < 90; i++) { const x = (i * 397) % W, y = 14 + ((i * 71) % 300), l = 40 + ((i * 53) % 140) * (0.5 + y / 300); d += `M ${x} ${y} h ${n(l)} `; } return line(d, 1.5, 0.34); }

/** the laps that are left: seven dolphins on a frame, or eggs before Agrippa's */
function counter(year: number): string {
  let o = line('M 12 66 V 34 M 208 66 V 34', 5) + drawn(rect(0, 26, 220, 9), 'marble', 1.4);
  for (let i = 0; i < 7; i++) o += at(20 + i * 30, 26, year >= -33 ? drawn('M -10 0 C -12 -18 2 -24 10 -14 L 14 -18 L 12 -8 C 6 -12 -2 -10 -2 0 Z', 'gold', 1.3) : drawn('M -7 -1 C -9 -20 9 -20 7 -1 Z', 'marble', 1.3), `lap lap${i + 1}`);
  return o;
}
const strip = (cls: string, h: number, body: string): string => `<div class="rs ${cls}">${svg('', W, h, body)}${svg('', W, h, body)}</div>`;

export function raceArt(v: StageView): string {
  const l = v.race!, year = v.look.year, c = new Cast('race');
  const crowd = crowdFront(c, 650, 1.5, 74, -20, W, 21);
  const lanes = l.names.map((name, i) => `<div class="rt rt${i}${i === l.mine ? ' yours' : ''}"><div class="rj">${svg('', 330, 170, puff() + team(i, year), '-120 -132 330 170')}</div><b>${name.replace(/^the /, '').replace(/[<>&]/g, '')}</b></div>`).join('');
  return `<div class="st-plate race">${strip('rs-far', 300, seats())}<div class="rs-floor"></div>${strip('rs-mid', 156, barrier(year))}${strip('rs-near', 320, sand())}${lanes}<div class="race-laps">${svg('', 220, 70, counter(year), '0 0 220 70')}</div>${svg('race-crowd', W, 620, crowd + c.defs())}</div>`;
}
/** Where each team is, from the order; the rest is css. */
export function raceVars(box: HTMLElement, l: RaceLook): void {
  box.dataset.race = l.over ? 'over' : 'run'; box.dataset.laps = String(l.lap); box.dataset.out = String(l.out);
  l.order.forEach((id, place) => { const el = box.querySelector<HTMLElement>(`.rt${id}`); el?.style.setProperty('--rx', String(id === l.out ? -40 : [60, 42, 26, 11][place] + ((id * 7) % 5) - 2)); });
}
