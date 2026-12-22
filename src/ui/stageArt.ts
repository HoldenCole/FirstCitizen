// The picture over the stage (ui/stage.tsx): one plate, 1600 by 620, for every battle, trial, election, triumph and
// funeral, put together from what the scene knows (engine/stage.ts StageView): the ground, the enemy and the age of the
// army; a court in the Forum or the emperor's hall; the voting pens or the Senate house; the captives of the war that was
// won; the masks of a noble house, a plain road, a Christian grave. All that matters stands between x 380 and 1220, which
// is what a phone shows. Pure strings; nothing here is left to chance. Each man is drawn once and placed with <use>.
import { cloud, DEFS, drawn, fill, hatch, house, line, n, poly, rect, series, temple, tree, type Pt } from './titleScene';
import * as F from './stageFigures';
import type { StageView } from '../engine/stage';

const W = 1600, H = 620;
const { g } = F;

/** The cast of one plate: each figure defined once, then placed. */
class Cast {
  private made = new Map<string, string>();
  constructor(private key: string) {}
  put(id: string, draw: () => string, x: number, y: number, k: number, flip = false, cls = ''): string {
    if (!this.made.has(id)) this.made.set(id, draw());
    return `<use href="#${this.key}-${id}" transform="translate(${n(x)} ${n(y)}) scale(${flip ? -k : k} ${k})"${cls ? ` class="${cls}"` : ''}/>`;
  }
  defs(): string { return `<defs>${[...this.made].map(([id, d]) => `<g id="${this.key}-${id}">${d}</g>`).join('')}<clipPath id="st-seat"><rect x="-80" y="-200" width="260" height="170"/></clipPath></defs>`; }
}

/** the burin's level sky, closer towards the horizon, with a low sun */
function sky(horizon: number, sun?: [number, number, number], night = false): string {
  const r = series(night ? 31 : 13), out: string[] = [];
  for (let y = 10, gap = 13; y < horizon; y += gap, gap = Math.max(5.5, gap * 0.975)) {
    let d = '';
    for (let x = -40 - r() * 60; x < W + 20;) { const len = 110 + r() * 380; d += `M ${n(x)} ${n(y)} q ${n(len / 2)} ${n((r() - 0.5) * 3)} ${n(len)} 0 `; x += len + 8 + r() * 40; }
    out.push(line(d, 0.6 + (y / horizon) * 0.6, 0.22 + (y / horizon) * 0.24));
  }
  let bands = '';
  if (sun) for (let y = sun[1] - sun[2], i = 0; y < sun[1] + sun[2]; y += Math.max(5, 11 - i * 0.4), i++) { const half = Math.sqrt(Math.max(0, sun[2] ** 2 - (y - sun[1]) ** 2)); bands += `M ${n(sun[0] - half)} ${n(y)} H ${n(sun[0] + half)} `; }
  return fill(rect(0, 0, W, H), 'low') + (sun ? `<circle cx="${sun[0]}" cy="${sun[1]}" r="${sun[2]}" fill="var(--ts-${night ? 'glint' : 'sun'})"/>` : '') + out.join('') + (sun && !night ? line(bands, 1.4, 0.5, 'glow') : '');
}
/** a line of hills: points joined softly, hatched on their right sides */
function hills(y: number, rise: number, seed: number, c: string, o = 0.6): string {
  const r = series(seed); let d = `M 0 ${y}`, x = 0, last = y, cut = '';
  while (x < W) { const w = 130 + r() * 230, top = y - rise * (0.35 + r() * 0.65); d += ` C ${n(x + w * 0.35)} ${n(last)} ${n(x + w * 0.4)} ${n(top)} ${n(x + w * 0.6)} ${n(top)} S ${n(x + w * 0.9)} ${n(y - rise * 0.12)} ${n(x + w)} ${n(y - rise * 0.15)}`; for (let i = 0; i < 9; i++) cut += `M ${n(x + w * 0.62 + i * w * 0.035)} ${n(top + i * rise * 0.07 + 5)} l ${n(5 + i)} ${n(rise * 0.2 + r() * 12)} `; last = y - rise * 0.15; x += w; }
  return drawn(`${d} L ${W + 20} ${H} L 0 ${H} Z`, c, 1) + line(cut, 0.9, o);
}
/** the field: turned earth and grass, wider strokes nearer */
function ground(y: number, c: string, seed: number, snow = false): string {
  const r = series(seed); let near = '', tuft = '';
  for (let yy = y + 8, gap = 7; yy < H; yy += gap, gap *= 1.09) for (let x = -20 + r() * 80; x < W;) { const len = 20 + r() * 80 + (yy - y) * 0.2; near += `M ${n(x)} ${n(yy)} q ${n(len / 2)} ${n((r() - 0.5) * 7)} ${n(len)} 0 `; x += len + 20 + r() * 90; }
  for (let i = 0; i < (snow ? 30 : 110); i++) { const x = r() * W, yy = y + 14 + r() ** 0.7 * (H - y), k = 0.5 + ((yy - y) / (H - y)) * 1.1; tuft += `M ${n(x)} ${n(yy)} q ${n(-3 * k)} ${n(-6 * k)} ${n(-5 * k)} ${n(-9 * k)} M ${n(x)} ${n(yy)} q 0 ${n(-7 * k)} ${n(1 * k)} ${n(-12 * k)} M ${n(x)} ${n(yy)} q ${n(3 * k)} ${n(-5 * k)} ${n(6 * k)} ${n(-8 * k)} `; }
  return fill(rect(0, y, W, H - y), snow ? 'marble' : c) + line(`M 0 ${y} H ${W}`, 1.2, 0.8) + line(near, 0.9, 0.5) + line(tuft, 1.1, 0.7);
}
function fir(x: number, y: number, k: number, bare = false): string {
  if (bare) return line(`M ${n(x)} ${n(y)} L ${n(x + 2 * k)} ${n(y - 80 * k)}`, 5 * k, 1, 'near') + line(`M ${n(x)} ${n(y - 34 * k)} l ${n(-16 * k)} ${n(-20 * k)} M ${n(x + k)} ${n(y - 46 * k)} l ${n(18 * k)} ${n(-22 * k)} M ${n(x + k)} ${n(y - 60 * k)} l ${n(-12 * k)} ${n(-18 * k)} M ${n(x + 11 * k)} ${n(y - 59 * k)} l ${n(3 * k)} ${n(-15 * k)}`, 2 * k, 1, 'near');
  let d = `M ${n(x)} ${n(y - 122 * k)}`; const s: Pt[] = [[10, 96], [5, 95], [18, 68], [10, 67], [27, 36], [14, 36], [33, 8]];
  for (const [a, b] of s) d += ` L ${n(x + a * k)} ${n(y - b * k)}`; for (const [a, b] of [...s].reverse()) d += ` L ${n(x - a * k)} ${n(y - b * k)}`;
  return drawn(rect(x - 3 * k, y - 10 * k, 6 * k, 12 * k), 'near', 0.8) + drawn(`${d} Z`, 'leaf', 1.1) + hatch(`${d} Z`, 'h2', 0.9);
}
/** lamplight, as an engraver cuts it: short strokes going out */
function shine(x: number, y: number, r0: number, r1: number): string { let d = ''; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, k = i % 2 ? 0.72 : 1; d += `M ${n(x + Math.cos(a) * r0)} ${n(y + Math.sin(a) * r0)} L ${n(x + Math.cos(a) * r1 * k)} ${n(y + Math.sin(a) * r1 * k)} `; } return line(d, 1.5, 0.75, 'lampline'); }
/** dust or smoke: heaped curls */
function dust(x: number, y: number, w: number, k: number, c = 'cloud'): string { return cloud(x, y, w, k).replace(/--ts-cloud/g, `--ts-${c}`); }
function wall(x: number, y: number, w: number, h: number, c = 'wall'): string {
  let teeth = ''; for (let i = 0; i * 26 < w - 14; i++) teeth += `${rect(x + i * 26 + 3, y - h - 13, 15, 14)} `;
  return drawn(teeth, c, 1.3) + drawn(rect(x, y - h, w, h), c, 1.5) + hatch(rect(x, y - h, w, h), 'brick', 0.7) + line(`M ${x} ${y - h + 7} H ${x + w}`, 1.2, 0.7);
}
function tower(x: number, y: number, w: number, h: number, c = 'wall'): string { return wall(x, y, w, h, c) + hatch(rect(x + w * 0.62, y - h, w * 0.38, h), 'h2') + fill(`${rect(x + w * 0.3, y - h + 28, 7, 18)} ${rect(x + w * 0.62, y - h + 28, 7, 18)}`, 'hole'); }

// ————— battle —————
/** Where the lines meet for a tide of 0..1. */
export const frontAt = (tide: number): number => 800 + (Math.max(0.05, Math.min(0.95, tide)) - 0.5) * 520;
function battle(v: StageView, c: Cast, key: string): string {
  const l = v.look, r = series(l.ground.length * 131 + l.foe.length * 17 + 5), snow = l.winter && l.foe !== 'riders' && l.foe !== 'punic' && l.ground !== 'walls';
  const hot = l.foe === 'riders' || l.foe === 'mailed', earth = hot ? 'toga2' : 'hill';
  let back = sky(300, hot ? [1120, 118, 62] : [1190, 150, 46]) + cloud(210, 100, 300, 24) + cloud(900, 64, 240, 18);
  // the country behind
  if (l.ground === 'plain') back += hills(262, 40, 21, 'far', 0.4) + hills(282, 22, 5, 'far2', 0.3);
  if (l.ground === 'hills') back += hills(250, 130, 9, 'far', 0.5) + hills(290, 88, 27, 'shade', 0.7);
  if (l.ground === 'pass') { back += hills(262, 70, 14, 'far', 0.4); const a = 'M 0 0 L 330 0 C 380 60 372 120 430 170 C 470 210 480 260 520 330 L 0 420 Z', b = 'M 1600 0 L 1250 0 C 1220 70 1210 130 1160 180 C 1120 220 1110 270 1070 330 L 1600 420 Z'; let k = ''; for (let i = 0; i < 90; i++) { const left = i % 2 === 0, x = left ? r() * 400 : 1200 + r() * 390, y = 10 + r() * 300; k += `M ${n(x)} ${n(y)} l ${n(left ? 14 + r() * 14 : -14 - r() * 14)} ${n(34 + r() * 46)} l ${n(left ? -5 : 5)} ${n(10 + r() * 12)} `; } back += drawn(a, 'shade', 1.6) + hatch(a, 'h2', 0.8) + drawn(b, 'shade', 1.6) + hatch(b, 'h1', 0.9) + line(k, 1.3, 0.8); }
  if (l.ground === 'forest') { back += hills(258, 46, 9, 'far', 0.4); for (const [y, k, step] of [[286, 0.9, 38], [306, 1.35, 62]] as [number, number, number][]) for (let x = -10; x < W + 20; x += step * (0.7 + r() * 0.6)) back += fir(x, y + r() * 8, k * (0.8 + r() * 0.5), snow && r() < 0.5); }
  if (l.ground === 'river') back += hills(256, 60, 33, 'far', 0.4) + hills(276, 24, 6, 'far2', 0.3);
  if (l.ground === 'walls') { back += hills(262, 50, 12, 'far', 0.4); for (let i = 0; i < 30; i++) back += c.put(`t${i % 3}`, () => F.warrior(F.foesOf(l.foe, l.age, l.year)[i % 3]), 712 + i * 30, 238 + (i % 3) * 2, 0.46, true); back += wall(690, 312, 930, 96); for (const x of [700, 960, 1250, 1500]) back += tower(x, 316, 70, 160); back += dust(1010, 150, 190, 34, 'smoke') + dust(1080, 112, 230, 38, 'smoke') + F.g(fill('M 0 0 C -16 -20 -6 -34 -2 -52 C 8 -36 18 -30 14 -10 C 20 -16 20 -22 20 -28 C 30 -12 24 0 18 4 Z', 'sun'), 'translate(1100 210) scale(1.1)') + drawn(rect(1062, 236, 62, 76), 'hole', 1.4); }
  back += ground(300, earth, 7, snow);
  if (l.ground === 'river') { const w = 'M 0 372 C 300 352 520 384 800 366 S 1300 350 1600 374 V 452 C 1290 436 1060 462 800 446 S 300 438 0 458 Z'; let lap = ''; for (let i = 0; i < 150; i++) { const x = r() * 1580; lap += `M ${n(x)} ${n(376 + r() * 66)} q ${n(10 + r() * 12)} ${n(-4 + r() * 8)} ${n(24 + r() * 50)} 0 `; } back += drawn(w, 'water', 1.4) + line(lap, 1, 0.6); }
  // the men: three ranks deep into the picture, ours from the left, theirs from the right
  const us = F.romansOf(l.age, l.year), them = F.foesOf(l.foe, l.age, l.year), horseFoe = l.foe === 'riders' || l.foe === 'mailed', slope = l.ground === 'walls' && !horseFoe;
  const rows: [number, number, number, number, number][] = [[346, 0.56, 24, 30, 26], [414, 0.86, 36, 24, 8], [512, 1.34, 57, 17, -14]];
  let ours = '', theirs = '', clash = '';
  rows.forEach(([y, k, gap, many, off], ri) => {
    let a = '', b = '', sa = '', sb = '';
    for (let i = 0; i < many; i++) {
      const j = (r() - 0.5) * gap * 0.3, yy = y + (r() - 0.5) * 9 * k, pick = i < 2 ? 0 : i < 6 ? (i % 2 ? 1 : 2) : (i + ri) % 3, x = -i * gap - 26 * k + j + off;
      a = c.put(`u${pick}`, () => F.warrior(us[pick]), x, yy, k) + a;
      if (i === 3 || i === 11) sa += c.put(i === 3 ? (ri === 1 ? (l.age === 'manipular' || l.year < -103 ? 'banner' : 'eagle') : 'std') : 'banner', i === 3 ? (ri === 1 && l.year >= -103 ? F.eagle : F.standard) : () => F.banner(), x - 8 * k, yy - 24 * k, k * 0.95);
    }
    for (let i = 0; i < many; i++) {
      const wide = horseFoe && ri !== 1 ? 2.1 : l.foe === 'pikes' ? 1.05 : 1.14, j = (r() - 0.5) * gap * (l.foe === 'romans' || l.foe === 'pikes' ? 0.25 : 0.7), yy = y + (r() - 0.5) * 16 * k, pick = l.foe === 'pikes' ? (i < 8 ? i % 2 : i % 3) : (i * 2 + ri) % 3, x = i * gap * wide + 26 * k + j + off;
      if (x > 1300) break;
      const mounted = horseFoe && ri !== 1;
      b = (mounted ? c.put(`h${pick}`, () => F.rider(them[pick === 1 && l.foe === 'mailed' ? 0 : pick], pick % 2 ? 'roof' : 'edge', l.foe === 'mailed'), x + 40 * k, yy, k * 0.92, true) : c.put(`t${pick}`, () => F.warrior(them[pick]), x, yy, k, true)) + b;
      if (i === 4 || i === 10) sb += c.put('fstd', () => (l.foe === 'romans' ? F.banner('near') : l.foe === 'dacians' || l.foe === 'mailed' ? F.draco() : l.foe === 'punic' ? line('M 0 0 V -140', 3.8) + drawn('M 0 -160 a 10 10 0 1 0 .1 0 Z', 'gold', 1.4) + line('M -10 -158 C -8 -172 8 -172 10 -158', 2.6, 1, 'gold') : l.foe === 'pikes' ? F.banner('gold') : l.foe === 'slaves' || l.foe === 'hillmen' ? line('M 0 0 V -130', 3.6) + drawn('M 0 -130 C 14 -136 24 -122 40 -130 L 36 -108 C 24 -102 12 -114 0 -108 Z', 'edge', 1.3) : line('M 0 0 V -128', 3.8) + drawn('M -16 -130 C -10 -142 6 -144 12 -138 L 18 -141 L 17 -134 L 22 -130 L 14 -126 L 10 -118 L 7 -126 L -6 -126 L -10 -118 L -13 -126 Z', 'gold', 1.4)), x, yy - 24 * k, k * 0.95, l.foe === 'dacians' || l.foe === 'mailed' ? true : false);
    }
    // the eldest standards show over the heads of the rank
    ours += `<g class="st-row">${sa}${a}</g>`; theirs += `<g class="st-row">${sb}${b}</g>`;
    if (ri === 1 && l.elephants) theirs += c.put('ele', F.elephant, 250, y + 14, 1.12, true) + c.put('ele', F.elephant, 520, y + 6, 1.02, true);
    if (ri === 1 && slope) theirs += '';
  });
  // what lies between the lines
  clash += c.put('fu', () => F.fallen(l.age === 'manipular' || l.year < 1 ? 'stone' : 'red', l.age === 'late' ? 'oval' : l.year < 1 ? 'scutum' : 'tile'), -190, 540, 1.3) + c.put('ft', () => F.fallen(them[0].tunic ?? 'edge', them[0].shield, them[0].paint), 150, 552, 1.3, true) + line('M -60 548 l 74 -30 M 40 560 l 60 -8 M -250 566 l 60 -12', 3.4) + line('M -60 548 l 74 -30 M 40 560 l 60 -8', 1.4, 1, 'roof');
  // arrows and javelins in the air
  let air = ''; for (let i = 0; i < 16; i++) { const x = -330 + r() * 660, y = 178 + r() * 90, d = x < 0 ? 1 : -1; air += `M ${n(x)} ${n(y)} l ${n(d * 30)} ${n(5 + r() * 9)} `; }
  clash += line(air, 1.8, 0.8);
  if (l.ground === 'walls') { let lad = ''; for (const x of [130, 480]) { lad += `M ${x} 330 L ${x + 44} 206 M ${x + 16} 334 L ${x + 58} 210 `; for (let i = 1; i < 8; i++) lad += `M ${n(x + 44 * (i / 8))} ${n(330 - 124 * (i / 8))} l 16 4 `; } back += `<g transform="translate(720 0)">${line(lad, 4)}${line(lad, 1.8, 1, 'roof')}</g>`; }
  const x = frontAt(v.tide);
  let front = '';
  if (l.ground === 'forest') front = fir(330, 640, 2.1) + fir(1290, 650, 2.3, snow) + fir(60, 640, 2.4) + fir(1540, 640, 2);
  else for (let i = 0; i < 26; i++) { const gx = r() * W; front += line(`M ${n(gx)} 622 q -4 -16 -10 -24 M ${n(gx)} 622 q 0 -18 3 -30 M ${n(gx)} 622 q 6 -12 13 -18`, 2, 0.9, 'near'); }
  return `${back}<g class="st-front" id="${key}-front" style="transform:translateX(${n(x)}px)">${theirs}${ours}${clash}</g>${front}`;
}

// ————— trial —————
const column = (x: number, y: number, w: number, h: number, c = 'marble'): string => drawn(poly([x - w * 0.42, y - h + 12], [x + w * 0.42, y - h + 12], [x + w / 2, y - 6], [x - w / 2, y - 6]), c, 1.5) + hatch(poly([x + w * 0.05, y - h + 12], [x + w * 0.42, y - h + 12], [x + w / 2, y - 6], [x + w * 0.08, y - 6]), 'v') + line(`M ${n(x - w * 0.2)} ${n(y - h + 14)} V ${n(y - 7)}`, 0.8, 0.5) + drawn(rect(x - w * 0.68, y - h, w * 1.36, 12), c, 1.3) + drawn(rect(x - w * 0.66, y - 8, w * 1.32, 8), c, 1.3);
/** the Forum behind a court or a funeral: a basilica's two storeys of arches, temples, the Capitol over them */
function forum(horizon: number, r: () => number): string {
  let o = sky(horizon, [430, 110, 44]) + cloud(560, 74, 260, 20) + cloud(1130, 96, 260, 22);
  const hill = `M 360 ${horizon} C 380 200 430 160 520 146 L 860 140 C 920 146 950 190 980 ${horizon} Z`;
  o += drawn(hill, 'hill', 1.3) + hatch(hill, 'h1', 0.8) + temple(560, 148, 128, 112, 6, 74) + tree(760, 150, 0.9) + tree(786, 154, 0.7) + tree(510, 156, 0.7);
  for (let x = 400; x < 960;) { const w = 26 + r() * 22, b = house(x, horizon - 40 + r() * 34, w, 30 + r() * 26, r); o += b.still + fill(b.lamp || 'M 0 0', 'hole'); x += w * 1.3; }
  const basil = (x: number, w: number, y: number, bays: number): string => {
    let b = drawn(rect(x, y - 190, w, 190), 'wall', 1.6) + drawn(poly([x - 10, y - 190], [x + 14, y - 226], [x + w - 14, y - 226], [x + w + 10, y - 190]), 'roof', 1.4) + hatch(poly([x - 10, y - 190], [x + 14, y - 226], [x + w - 14, y - 226], [x + w + 10, y - 190]), 'tile'), a = '', p = '';
    for (const [top, hh] of [[y - 184, 80], [y - 92, 92]]) { for (let i = 0; i < bays; i++) { const s = w / bays, ax = x + i * s + s * 0.2, aw = s * 0.6; a += `M ${n(ax)} ${top + hh} V ${n(top + 14 + aw / 2)} a ${n(aw / 2)} ${n(aw / 2)} 0 0 1 ${n(aw)} 0 V ${top + hh} Z `; p += `M ${n(x + i * s + 3)} ${top + 4} V ${top + hh} M ${n(x + i * s - 3)} ${top + 4} V ${top + hh} `; } b += line(`M ${x} ${top} H ${x + w} M ${x} ${top + 5} H ${x + w}`, 1.1); }
    return b + drawn(a, 'hole', 1.1) + line(p, 1, 0.8);
  };
  return o + basil(-30, 400, horizon + 14, 7) + basil(1190, 440, horizon + 14, 8) + temple(1000, horizon + 12, 150, 176, 6, 60);
}
function paving(y: number): string {
  let d = `M 0 ${y} H ${W} `; for (let i = 1, yy = y; yy < H; i++) { yy += 6 + i * 5.4; d += `M 0 ${n(yy)} H ${W} `; } for (let i = -16; i <= 16; i++) d += `M ${n(800 + i * 58)} ${y} L ${n(800 + i * 190)} ${H} `;
  return fill(rect(0, y, W, H - y), 'stone') + line(d, 0.9, 0.42);
}
function crowdFront(c: Cast, y: number, k: number, gap = 58, from = 0, to = W, seed = 3): string { const r = series(seed); let o = ''; for (let x = from; x < to; x += gap * (0.8 + r() * 0.4)) { const id = 1 + Math.floor(r() * 9); o += c.put(`o${id}`, () => F.onlooker(id), x, y + r() * 12, k * (0.92 + r() * 0.16), r() < 0.5); } return o; }
function trialForum(v: StageView, c: Cast): string {
  const r = series(8), civil = v.unit === 'mind';
  let o = forum(286, r) + paving(286);
  // the crowd in a ring behind
  for (let i = 0; i < 60; i++) { const x = 20 + i * 27 + r() * 10, id = i % 5; o += c.put(`s${id}`, () => (id === 3 ? F.woman({ cloth: 'toga2' }) : F.citizen({ cloth: ['toga', 'edge', 'toga2', '', 'hill'][id] })), x, 322 + r() * 12, 0.62, x > 800); }
  // the tribunal, with the praetor in his ivory chair
  o += drawn(poly([560, 420], [590, 352], [1010, 352], [1040, 420]), 'wall', 1.5) + drawn(rect(560, 420, 480, 56), 'marble', 1.8) + hatch(rect(560, 420, 480, 56), 'h1', 0.7) + line('M 560 430 H 1040 M 560 466 H 1040', 1.2, 0.7) + drawn(`${rect(752, 440, 96, 12)} ${rect(738, 452, 124, 12)} ${rect(724, 464, 152, 14)}`, 'wall', 1.3);
  o += line('M 780 398 L 812 368 M 812 398 L 780 368', 6) + line('M 780 398 L 812 368 M 812 398 L 780 368', 3, 1, 'marble') + c.put('judge', () => F.seated({ border: true, arm: 'out' }), 794, 398, 1.12);
  o += c.put('lic', F.lictor, 690, 400, 0.98) + c.put('lic', F.lictor, 730, 396, 0.98) + c.put('lic', F.lictor, 906, 398, 0.98, true) + drawn(rect(836, 366, 54, 6), 'roof', 1.3) + line('M 842 372 V 398 M 884 372 V 398', 4) + drawn('M 852 366 C 846 356 848 344 852 340 H 872 C 876 344 878 356 872 366 Z', 'gold', 1.4);
  // the benches of the jury, three deep, or a single judge's friends
  const bench = (x0: number, dir: number): void => { for (let row = 0; row < (civil ? 1 : 3); row++) { const y = 420 + row * 38, k = 0.86 + row * 0.12; o += drawn(rect(dir > 0 ? x0 - row * 34 : x0 - 10, y - 26 * k, 210 + row * 34, 9), 'roof', 1.3); for (let i = 0; i < 6; i++) { const x = dir > 0 ? x0 + 10 - row * 34 + i * (36 + row * 5) : x0 + 14 + i * (36 + row * 5); const id = (i * 2 + row) % 4; o += c.put(`j${id}`, () => F.seated({ arm: 'down', beard: v.look.year > 117 && id % 2 === 0, head: id === 3 ? 'bald' : 'bare' }), x, y, k, dir < 0); } } };
  bench(290, 1); bench(1090, -1);
  // the speaker and the accused, face to face before the platform
  const mine = v.us[0].role === 'the accused' || v.us.some((u) => u.role === 'the accused');
  o += c.put('you', () => F.citizen({ arm: v.step === 1 ? 'down' : 'up', cloth: mine && v.us[0].role === 'the accused' ? 'edge' : 'toga', border: v.us[0].role !== 'the accused' }), 664, 540, 1.46) + (v.us[0].role === 'the accused' || mine ? c.put('kin', () => F.woman({ cloth: 'edge' }), 596, 546, 1.4) : '') + c.put('foe', () => F.citizen({ arm: 'out', cloth: mine ? 'toga' : 'edge' }), 936, 540, 1.46, true) + c.put('clerk', () => F.citizen({ arm: 'fold' }), 1004, 546, 1.4, true);
  return o + crowdFront(c, 640, 1.5, 66, -20, 560) + crowdFront(c, 640, 1.5, 66, 1060, 1640, 9) + crowdFront(c, 668, 1.4, 62, 560, 1060, 4);
}
/** the emperor's audience hall: an apse, a coffered half dome, columns, guards */
function hall(v: StageView, c: Cast): string {
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h2', 0.7);
  o += drawn(rect(0, 60, W, 40), 'marble', 1.6) + line(`M 0 70 H ${W} M 0 90 H ${W}`, 1.1, 0.7);
  const apse = 'M 500 420 V 250 C 500 40 1100 40 1100 250 V 420 Z';
  o += drawn(apse, 'wall', 2) ;
  let cof = ''; for (let j = 1; j < 6; j++) { const k = j / 6; cof += `M ${n(500 + 300 * k * 0.42)} ${n(250 - 158 * k)} C ${n(640 + 40 * k)} ${n(250 - 158 * k + 26 * (1 - k))} ${n(960 - 40 * k)} ${n(250 - 158 * k + 26 * (1 - k))} ${n(1100 - 300 * k * 0.42)} ${n(250 - 158 * k)} `; } for (let i = 1; i < 12; i++) cof += `M ${n(500 + i * 50)} 252 Q ${n(650 + i * 25)} 150 800 94 `;
  o += line(cof, 1.1, 0.7) + line('M 500 252 H 1100 M 500 262 H 1100', 1.6) + hatch('M 500 262 H 640 V 420 H 500 Z', 'h2', 0.8) + hatch('M 960 262 H 1100 V 420 H 960 Z', 'h1', 0.9);
  for (const x of [566, 1034]) o += drawn(`M ${x - 24} 400 V 316 a 24 24 0 0 1 48 0 V 400 Z`, 'hole', 1.4) + c.put('statue', () => F.citizen({ arm: 'fold' }).replace(/--ts-(toga2?|skin|hair)\b/g, '--ts-marble'), x, 398, 0.92, x > 800);
  for (const x of [60, 210, 370, 1230, 1390, 1540]) o += drawn(rect(x - 26, 430, 52, 12), 'marble', 1.3) + column(x, 432, 42, 332, x % 20 ? 'marble' : 'roof');
  o += fill(rect(0, 436, W, H - 436), 'stone'); let fl = ''; for (let i = -14; i <= 14; i++) fl += `M ${800 + i * 72} 436 L ${800 + i * 190} ${H} `; for (let i = 0, y = 436; y < H; i++) { fl += `M 0 ${n(y)} H ${W} `; y += 16 + i * 11; } o += line(fl, 1, 0.5); let lo = ''; for (let i = -6; i <= 6; i++) lo += poly([800 + i * 112, 470], [800 + i * 112 + 34, 484], [800 + i * 112, 500], [800 + i * 112 - 34, 484]); o += fill(lo, 'roof', ' opacity=".55"') + line(lo, 0.9, 0.6);
  o += drawn(`${rect(630, 420, 340, 18)} ${rect(600, 438, 400, 18)}`, 'marble', 1.6) + drawn('M 756 420 V 300 C 760 270 840 270 844 300 V 420 Z', 'gold', 1.8) + drawn('M 766 414 V 306 C 770 284 830 284 834 306 V 414 Z', 'red', 1.3);
  o += c.put('emp', () => F.seated({ arm: 'out', cloth: 'red', head: v.look.year >= 270 ? 'diadem' : 'laurel', beard: v.look.year < 310 }), 792, 418, 1.36);
  for (const [x, f] of [[672, 0], [708, 0], [884, 1], [920, 1]]) o += c.put(`ad${x % 3}`, () => F.citizen({ arm: x % 2 ? 'fold' : 'down', border: true, beard: x % 3 === 0 }), x, 424, 1.02, !!f);
  const men = F.romansOf('late', v.look.year)[0];
  for (const [x, f] of [[534, 0], [606, 0], [994, 1], [1066, 1], [300, 0], [1300, 1]]) o += c.put('guard', () => F.warrior({ ...men, arm: 'stand', stride: 0.4, plume: 'red' }), x, x === 300 || x === 1300 ? 500 : 452, x === 300 || x === 1300 ? 1.4 : 1.16, !!f);
  for (const x of [468, 1132]) o += line(`M ${x} 500 V 372 M ${x - 16} 502 L ${x} 488 L ${x + 16} 502 M ${x - 24} 376 H ${x + 24}`, 5) + line(`M ${x} 500 V 372 M ${x - 24} 376 H ${x + 24}`, 2.2, 1, 'gold') + [-22, 0, 22].map((d) => fill(`M ${x + d} 372 c -6 -8 -2 -14 0 -22 c 4 8 8 14 0 22 Z`, 'sun')).join('');
  return o + c.put('you', () => F.citizen({ arm: v.step === 1 ? 'fold' : 'up', cloth: v.us[0].role === 'the accused' ? 'edge' : 'toga', beard: true }), 690, 566, 1.6) + c.put('foe', () => F.citizen({ arm: 'out' }), 930, 566, 1.6, true) + c.put('cl', () => F.citizen({ arm: 'fold', cloth: 'toga2' }), 1010, 570, 1.55, true);
}

// ————— election —————
function campus(c: Cast): string {
  const r = series(12);
  let o = sky(250, [1080, 122, 50]) + cloud(260, 90, 300, 24) + cloud(820, 60, 220, 16);
  const hill = 'M 560 262 C 590 200 640 178 700 170 L 960 166 C 1010 172 1040 210 1060 262 Z';
  o += hills(258, 28, 8, 'far', 0.3) + drawn(hill, 'hill', 1.2) + hatch(hill, 'h1', 0.8) + temple(660, 174, 84, 66, 6, 48) + tree(640, 180, 0.8) + tree(940, 176, 0.8);
  for (let x = 20; x < 1600;) { const w = 24 + r() * 24; if (x < 540 || x > 1050) { const b = house(x, 262 + r() * 6, w, 26 + r() * 30, r); o += b.still + fill(b.lamp || 'M 0 0', 'hole'); } x += w * 1.35; }
  o += ground(262, 'hill', 4);
  // the pens: long lanes between ropes, each with its own bridge up to the basket
  const lanes = 7;
  const px = (i: number, k: number): number => 800 + (i - lanes / 2) * (92 + k * 170), py = (k: number): number => 344 + k * 270;
  for (let i = 0; i < lanes; i++) for (let k = 0; k < 9; k++) { const t = k / 9, x = (px(i, t) + px(i + 1, t)) / 2, y = py(t) + 8, s = 0.52 + t * 0.86; for (const d of [-0.17, 0.17]) { const id = Math.floor(r() * 5); o += c.put(`v${id}`, () => F.citizen({ cloth: ['toga', 'toga2', 'toga', 'edge', 'toga'][id], arm: id === 1 ? 'out' : id === 2 ? 'fold' : 'down', head: id === 4 ? 'bald' : 'bare' }), x + d * (92 + t * 170) + (r() - 0.5) * 8, y + r() * 6, s, r() < 0.35); } if (k % 2 === 0) for (const j of i === 0 ? [0, 1] : [1]) { const xx = px(i + j, t), y2 = py(t) + 16; o += drawn(rect(xx - 3 - t * 3, y2 - 34 - t * 46, 6 + t * 6, 34 + t * 46), 'roof', 1.2); const t2 = (k + 2) / 9, xn = px(i + j, t2), yn = py(t2) + 16; o += line(`M ${n(xx)} ${n(y2 - 28 - t * 40)} Q ${n((xx + xn) / 2)} ${n((y2 + yn) / 2 - 18 - t2 * 30)} ${n(xn)} ${n(yn - 28 - t2 * 40)}`, 2.6 + t * 2) + line(`M ${n(xx)} ${n(y2 - 28 - t * 40)} Q ${n((xx + xn) / 2)} ${n((y2 + yn) / 2 - 18 - t2 * 30)} ${n(xn)} ${n(yn - 28 - t2 * 40)}`, 1 + t, 1, 'wall'); } }
  // the platform across the end, the bridges up to it, the magistrate and the baskets
  const ramp = (x: number): string => drawn(poly([x - 12, 356], [x + 12, 356], [x + 9, 318], [x - 9, 318]), 'roof', 1.2) + line(`M ${x - 11} 348 H ${x + 11} M ${x - 10} 339 H ${x + 10} M ${x - 9} 330 H ${x + 9}`, 1, 0.8);
  o += drawn(rect(440, 282, 720, 40), 'wall', 1.6) + hatch(rect(440, 282, 720, 40), 'brick', 0.6) + drawn(rect(432, 276, 736, 9), 'marble', 1.4);
  for (let i = 0; i < lanes; i++) { const x = px(i + 0.5, 0); o += ramp(x) + drawn(`M ${n(x + 13)} 276 L ${n(x + 10)} 256 H ${n(x + 28)} L ${n(x + 25)} 276 Z`, 'roof', 1.2) + hatch(`M ${n(x + 13)} 276 L ${n(x + 10)} 256 H ${n(x + 28)} L ${n(x + 25)} 276 Z`, 'tile') + c.put('tell', () => F.citizen({ arm: 'out' }), x - 6, 277, 0.56) + c.put('tell2', () => F.citizen({ arm: 'fold', cloth: 'toga2' }), x + 40, 277, 0.56, true); }
  o += drawn(rect(740, 244, 120, 34), 'marble', 1.4) + c.put('mag', () => F.seated({ border: true, arm: 'out' }), 798, 246, 0.86) + c.put('lic', F.lictor, 756, 246, 0.7) + c.put('lic', F.lictor, 846, 246, 0.7, true) + F.g(F.banner(), 'translate(880 280) scale(.86)');
  return o + crowdFront(c, 650, 1.5, 74, -20, W, 21) + c.put('you', () => F.citizen({ arm: 'up', cloth: 'marble' }), 800, 628, 1.62);
}
/** inside the Senate house: three steps of benches down each side, the doors, the president's chair */
function curia(v: StageView, c: Cast): string {
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h1', 0.8) + drawn(rect(480, 40, 640, 330), 'wall', 1.6);
  let cof = ''; for (let i = 0; i <= 10; i++) cof += `M ${n(480 + i * 64)} 40 L ${n(480 + i * 64 + (i - 5) * 180)} 0 `; o += line(`${cof} M 300 20 H 1300`, 1.2, 0.7) + line('M 480 40 L 0 -60 M 1120 40 L 1600 -60 M 480 370 L 0 520 M 1120 370 L 1600 520', 1.6);
  o += drawn('M 700 368 V 130 H 900 V 368 Z', 'gold', 2) + drawn(`${rect(714, 146, 80, 222)} ${rect(806, 146, 80, 222)}`, 'roof', 1.6); let st = ''; for (let y = 166; y < 360; y += 24) for (const x of [728, 754, 780, 820, 846, 872]) st += `M ${x} ${y} h .1 `; o += line(st, 5, 1, 'gold') + drawn(poly([684, 130], [800, 82], [916, 130]), 'marble', 1.6) + line('M 720 124 L 800 92 L 880 124 Z', 1.1, 0.7);
  for (const x of [540, 630, 970, 1060]) o += column(x, 370, 26, 260);
  for (const x of [582, 1016]) o += drawn(`M ${x - 18} 250 V 190 a 18 18 0 0 1 36 0 V 250 Z`, 'hole', 1.3);
  if (v.look.year >= -28) o += drawn(rect(778, 306, 44, 62), 'marble', 1.5) + F.g(drawn('M -4 0 C -8 -18 -8 -34 -2 -42 C 2 -46 6 -42 5 -34 C 10 -20 10 -8 9 0 Z M -4 -34 C -20 -40 -26 -56 -22 -66 C -14 -54 -6 -48 0 -40 Z M 4 -36 C 14 -46 16 -58 12 -68 C 6 -58 2 -50 1 -40 Z', 'gold', 1.3), 'translate(800 306) scale(.9)');
  const floor = 'M 480 370 H 1120 L 1420 620 H 180 Z'; o += drawn(floor, 'stone', 1.4); let fl = ''; for (let i = 0; i <= 10; i++) fl += `M ${480 + i * 64} 370 L ${180 + i * 124} 620 `; for (const y of [386, 410, 444, 492, 556]) fl += `M ${n(480 - (y - 370) * 1.2)} ${y} H ${n(1120 + (y - 370) * 1.2)} `; o += line(fl, 1, 0.5);
  for (const side of [-1, 1]) for (let row = 2; row >= 0; row--) {
    const a: Pt = [800 + side * (330 + row * 52), 372 - row * 26], b: Pt = [800 + side * (640 + row * 150), 640 - row * 74];
    const next: Pt[] = [[800 + side * (330 + (row + 1) * 52), 372 - (row + 1) * 26 + 24], [800 + side * (640 + (row + 1) * 150), 640 - (row + 1) * 74 + 70]];
    o += drawn(poly(a, b, [b[0] + side * 200, b[1]], [next[1][0], next[1][1] - 30], next[0]), row % 2 ? 'marble' : 'wall', 1.4);
    for (let i = 0; i < 10; i++) { const t = (i / 10) ** 1.35, x = a[0] + (b[0] - a[0]) * t + side * 14, y = a[1] + (b[1] - a[1]) * t + 6, id = (i * 3 + row) % 5; o += c.put(`q${id}`, () => F.seated({ border: true, arm: id === 2 ? 'out' : 'down', head: id === 1 ? 'bald' : 'bare', beard: v.look.year > 117 && id !== 3 }), x, y, 0.62 + t * 0.95, side > 0); }
  }
  return o + c.put('you', () => F.citizen({ border: true, arm: 'up' }), 740, 560, 1.5) + c.put('riv', () => F.citizen({ border: true, arm: 'fold', beard: v.look.year > 117 }), 880, 556, 1.46, true) + c.put('riv2', () => F.citizen({ border: true, arm: 'down' }), 940, 566, 1.5, true);
}
const NOTICE: Record<string, string> = { quaestor: 'QVAESTOREM', aedile: 'AEDILEM', praetor: 'PRAETOREM', consul: 'CONSVLEM', censor: 'CENSOREM', tribune: 'TRIBVNVM PLEBIS', 'tribune of the plebs': 'TRIBVNVM PLEBIS', 'military tribune': 'TRIBVNVM MILITVM' };
/** a street at night: men with a lantern and a ladder painting a name on a white wall */
function night(v: StageView, c: Cast): string {
  const r = series(77);
  let o = sky(300, [1120, 96, 32], true) + cloud(980, 128, 260, 16);
  for (let x = -20; x < 1640;) { const w = 60 + r() * 50, b = house(x, 330, w, 100 + r() * 90, r); o += b.still + fill(b.lamp || 'M 0 0', 'lamp'); x += w * 1.24; }
  o += drawn(rect(360, 226, 880, 214), 'wall', 1.8) + drawn(poly([350, 226], [372, 200], [1228, 200], [1250, 226]), 'roof', 1.5) + hatch(poly([350, 226], [372, 200], [1228, 200], [1250, 226]), 'tile') + hatch(rect(360, 226, 240, 214), 'h1') + hatch(rect(1080, 226, 160, 214), 'h1');
  o += drawn(rect(470, 262, 100, 178), 'hole', 1.5) + drawn('M 640 262 H 1040 V 372 H 640 Z', 'marble', 1.2) + drawn(rect(1090, 300, 78, 140), 'door', 1.5);
  // as the walls of Pompeii ask: oro vos faciatis, "I beg you to elect him"
  const name = NOTICE[String(v.title).toLowerCase().replace('for ', '')] ?? 'DIGNVM REI PVBLICAE'; // "worthy of the state", as the same walls say
  o += `<text x="800" y="308" text-anchor="middle" font-family="var(--head)" font-size="30" fill="var(--ts-red)" letter-spacing="2">ORO VOS FACIATIS</text><text x="800" y="352" text-anchor="middle" font-family="var(--head)" font-size="26" fill="var(--ts-ink)" letter-spacing="6">${name}</text>`;
  o += paving(440); let lad = 'M 1010 446 L 1040 262 M 1040 446 L 1066 262 '; for (let i = 1; i < 9; i++) lad += `M ${n(1010 + i * 3.3)} ${n(446 - i * 20.4)} h 29 `;
  o += line(lad, 6) + line(lad, 3, 1, 'roof') + shine(756, 410, 26, 74);
  o += c.put('paint', () => F.warrior({ helm: 'hair', shield: 'none', tunic: 'edge', arm: 'none', stride: 0.4 }) + F.limb([[4, -72], [14, -82], [22, -96]], 4.6, 'skin'), 1040, 376, 1.05, true) + c.put('lamp', () => F.warrior({ helm: 'cap', shield: 'none', tunic: 'toga2', arm: 'none', stride: 0.4 }) + F.limb([[4, -72], [16, -76], [26, -84]], 4.6, 'skin') + line('M 26 -84 V -74', 1.6) + drawn('M 19 -74 H 33 L 31 -54 H 21 Z', 'lamp', 1.6) + fill('M 26 -58 c -4 -5 -1 -9 0 -13 c 3 5 5 9 0 13 Z', 'sun'), 720, 500, 1.4);
  return o + c.put('you', () => F.citizen({ arm: 'fold', cloth: 'marble' }), 640, 528, 1.5) + c.put('cl1', () => F.citizen({ arm: 'out' }), 560, 536, 1.45) + c.put('cl2', () => F.citizen({ cloth: 'edge' }), 1090, 520, 1.45, true) + c.put('cl3', () => F.citizen({ cloth: 'toga2', arm: 'fold' }), 1150, 528, 1.45, true) + crowdFront(c, 664, 1.5, 90, -20, 480, 2) + crowdFront(c, 664, 1.5, 90, 1220, 1640, 5);
}

// ————— triumph —————
function triumph(v: StageView, c: Cast): string {
  const r = series(19), l = v.look, gate = v.step === 1 && !l.horse, end = v.step === v.of && !l.horse;
  let o = sky(300, [560, 120, 52]) + cloud(240, 70, 280, 22) + cloud(900, 88, 300, 22);
  const hill = end ? 'M 700 330 C 740 190 800 140 900 126 L 1500 120 C 1560 130 1590 200 1600 330 Z' : 'M 900 312 C 930 210 1000 180 1070 170 L 1380 168 C 1440 176 1480 230 1500 312 Z';
  o += drawn(hill, 'hill', 1.4) + hatch(hill, 'h1', 0.8) + (end ? temple(1010, 128, 210, 118, 6, 120) : temple(1130, 172, 150, 124, 6, 84)) + tree(end ? 960 : 1086, end ? 130 : 174, 1) + tree(1400, end ? 128 : 172, 1);
  for (let x = -20; x < (end ? 760 : 1640);) { const w = 44 + r() * 34, b = house(x, 318 + r() * 6, w, 62 + r() * 62, r); o += b.still + fill(b.lamp || 'M 0 0', 'hole'); x += w * 1.28; }
  if (end) { let steps = ''; for (let i = 0; i < 13; i++) steps += `${rect(880 + i * 11, 318 - i * 14.6, 150 - i * 4, 15)} `; o += drawn(steps, 'marble', 1.2); }
  o += temple(700, 330, 170, 190, 6, 60);
  if (gate) { const a = 'M 300 352 V 90 H 560 V 352 H 492 V 210 C 492 150 368 150 368 210 V 352 Z'; o += drawn(a, 'marble', 2) + hatch(a, 'brick', 0.5) + drawn(rect(286, 74, 288, 18), 'marble', 1.8) + drawn(rect(300, 40, 260, 36), 'wall', 1.6) + line('M 300 116 H 560 M 300 122 H 560', 1.3) + F.g(F.car(), 'translate(410 40) scale(.6)'); }
  o += paving(326);
  // people along the walls, with branches
  for (let i = 0; i < 58; i++) { const x = 10 + i * 28 + r() * 10, id = i % 6; if (gate && x > 360 && x < 500) continue; o += c.put(`w${id}`, () => (id % 3 === 2 ? F.woman({ cloth: id > 3 ? 'roof' : 'toga2', arm: 'out' }) : F.citizen({ cloth: ['toga', 'edge', '', 'toga2', 'hill'][id], arm: id % 2 ? 'branch' : 'up' })), x, 362 + r() * 8, 0.66, r() < 0.5); }
  // the procession, from right to left behind one another: oxen, spoils, captives, chariot, soldiers
  const y = 500; let p = '';
  const march = F.romansOf(l.age, l.year);
  for (let i = 0; i < 9; i++) p += c.put(`m${i % 2}`, () => F.warrior({ ...march[i % 2], arm: 'none', stride: 0.8, helm: 'laurel', shield: 'none' }) + line('M 10 -52 C 18 -76 18 -92 20 -108', 1.8) + line('M 17 -80 l 6 -4 M 18 -88 l -6 -4 M 19 -96 l 6 -4 M 20 -104 l -5 -4', 3, 1, 'leaf'), 470 - i * 50, y + (i % 2) * 14, 1.16);
  if (l.horse) p += c.put('ride', () => F.horse('toga') + F.g(F.citizen({ cloth: 'toga', border: true, head: 'laurel', arm: 'up' }).replace('M 0 0', 'M 0 0'), 'translate(-6 -30) scale(.86)') + F.limb([[2, -52], [16, -40], [12, -20]], 7, 'toga'), 750, y + 4, 1.36) + c.put('pipe', () => F.citizen({ arm: 'pipe', head: 'laurel' }), 890, y + 6, 1.24) + c.put('pipe', () => F.citizen({ arm: 'pipe', head: 'laurel' }), 950, y - 6, 1.2);
  else p += c.put('horses', F.chariot, 700, y - 4, 1.06) + c.put('slave', () => F.warrior({ helm: 'hair', shield: 'none', tunic: 'toga2', arm: 'none', stride: 0.3 }) + F.limb([[4, -72], [15, -86], [24, -106]], 4.6, 'skin') + line('M 14 -112 C 20 -122 34 -122 40 -112', 4.4) + line('M 14 -112 C 20 -122 34 -122 40 -112', 2.2, 1, 'gold'), 646, y - 26, 1.12) + c.put('vir', () => F.citizen({ cloth: 'red', head: 'laurel', arm: 'branch' }).replace(/--ts-skin/g, '--ts-sun'), 686, y - 30, 1.22) + c.put('car', F.car, 676, y + 4, 1.3);
  const cx = l.horse ? 1050 : 962;
  for (let i = 5; i >= 0; i--) p += c.put(i ? `cp${i % 3}` : 'king', () => F.captive(l.foe, i, i === 0), cx + (l.horse ? 0 : 0) + (5 - i) * 50 - 10, y + (i % 2) * 16, i ? 1.16 : 1.26);
  const sx = cx + 340;
  p += c.put('sp', () => F.spoils(l.foe), sx, y - 8, 1.16); for (const d of [-44, 40]) p += c.put('port', () => F.warrior({ helm: 'laurel', shield: 'none', tunic: 'toga', arm: 'none', stride: 0.8 }) + F.limb([[4, -72], [10, -80], [6, -88]], 4.6, 'skin'), sx + d * 1.1, y, 1.12);
  if (l.elephants) p += c.put('ele', F.elephant, sx + 190, y + 6, 1.1); else p += c.put('ox', F.ox, sx + 150, y + 4, 1.2) + c.put('ox', F.ox, sx + 270, y + 10, 1.2);
  let petals = ''; for (let i = 0; i < 70; i++) petals += `M ${n(380 + r() * 840)} ${n(330 + r() * 210)} l ${n(3 + r() * 3)} ${n(2 - r() * 4)} `;
  return `${o}<g class="st-march">${p}</g>${line(petals, 3, 0.9, 'red')}${crowdFront(c, 652, 1.55, 70, -20, W, 6)}`;
}

// ————— funeral —————
/** the road outside a gate: tombs on both sides, cypresses, the city wall */
function tombRoad(r: () => number): string {
  let o = sky(290, [1160, 190, 54]) + cloud(260, 96, 320, 24) + cloud(820, 70, 240, 16) + hills(280, 34, 17, 'far', 0.35) + wall(-20, 300, 420, 84) + tower(330, 304, 74, 128);
  o += ground(296, 'hill', 9);
  const tomb = (x: number, y: number, k: number, kind: number): string => F.g(kind === 0 ? drawn(rect(-50, -70, 100, 70), 'wall', 1.5) + hatch(rect(8, -70, 42, 70), 'h2') + drawn(poly([-58, -70], [0, -104], [58, -70]), 'marble', 1.5) + drawn(rect(-20, -50, 40, 50), 'hole', 1.3) : kind === 1 ? drawn('M -44 0 V -62 H 44 V 0 Z', 'wall', 1.5) + drawn('M -34 -62 V -96 C -34 -110 34 -110 34 -96 V -62 Z', 'marble', 1.5) + hatch('M 6 -62 V -106 C 22 -106 34 -104 34 -96 V -62 Z M 8 0 V -62 H 44 V 0 Z', 'h2') + line('M -30 -30 H 30 M -30 -20 H 22', 1.3) : drawn('M -22 0 V -76 C -22 -92 22 -92 22 -76 V 0 Z', 'marble', 1.5) + line('M -13 -60 H 13 M -13 -50 H 13 M -13 -40 H 8', 1.5) + drawn('M 0 -80 a 7 7 0 1 0 .1 0 Z', 'wall', 1), `translate(${x} ${y}) scale(${k})`);
  for (const [x, y, k, t] of [[480, 316, 0.9, 1], [600, 312, 0.74, 0], [1010, 312, 0.8, 2], [1100, 318, 1.05, 0], [1250, 326, 1.2, 1], [1420, 334, 1.3, 0], [1540, 340, 1.4, 2]] as [number, number, number, number][]) o += tomb(x, y, k, t);
  for (const [x, y, k] of [[440, 318, 2], [548, 314, 1.7], [1052, 318, 1.9], [1176, 326, 2.5], [1340, 334, 2.8], [1490, 340, 3]]) o += tree(x, y, k);
  let kerb = ''; for (let i = 0; i < 60; i++) { const x = i * 28 + r() * 8; kerb += `M ${n(x)} ${n(392 + r() * 4)} l ${n(14 + r() * 8)} ${n(-3 + r() * 6)} l 4 9 l -20 3 Z `; }
  return o + fill(rect(0, 396, W, 190), 'stone') + drawn(kerb, 'shade', 0.9) + line(Array.from({ length: 100 }, () => `M ${n(r() * W)} ${n(410 + r() * 170)} l ${n(18 + r() * 18)} ${n(-4 + r() * 8)} l ${n(-4 + r() * 12)} ${n(12 + r() * 8)} `).join(''), 1, 0.45);
}
function funeral(v: StageView, c: Cast): string {
  const l = v.look, r = series(23), noble = l.rite === 'noble', chr = l.rite === 'christian' && l.year >= 200; // the painted galleries under the roads begin about then
  if (l.set === 'house') return atrium(v, c);
  if (chr) return cemetery(v, c);
  let o = l.set === 'forum' || noble ? forum(286, r) + paving(286) : tombRoad(r);
  const y = 498; let p = '';
  if (noble || l.set === 'forum') {
    // the Rostra, with the beaks of ships along its front, and the heir on it
    o += drawn(rect(980, 328, 290, 92), 'marble', 1.8) + hatch(rect(980, 328, 290, 92), 'h1', 0.6) + drawn(rect(970, 318, 310, 12), 'marble', 1.6) + [1020, 1090, 1160, 1230].map((x) => drawn(`M ${x} 356 C ${x - 14} 356 ${x - 26} 362 ${x - 34} 374 C ${x - 22} 372 ${x - 18} 380 ${x - 30} 388 C ${x - 14} 388 ${x - 4} 384 ${x} 380 Z`, 'gold', 1.4)).join('');
    o += c.put('orator', () => F.citizen({ cloth: 'edge', arm: 'up' }), 1092, 319, 1.12, true) + c.put('kin2', () => F.citizen({ cloth: 'edge', arm: 'fold' }), 1160, 319, 1.06, true) + c.put('kinw', () => F.woman({ cloth: 'edge' }), 1204, 319, 1.04, true);
  }
  for (let i = 0; i < Math.round(12 + v.tide * 40); i++) { const x = 20 + ((i * 337) % 1560), id = i % 5; if (l.set === 'forum' && x > 940 && x < 1290) continue; o += c.put(`f${id}`, () => (id % 3 === 2 ? F.woman({ cloth: 'toga2' }) : F.citizen({ cloth: ['edge', 'toga', '', 'hill', 'toga2'][id], arm: 'fold' })), x, (l.set === 'forum' ? 330 : 404) + r() * 8, 0.7, x > 800); }
  // pipers, wailing women, the masks, the bier, the family
  p += c.put('pipe', () => F.citizen({ arm: 'pipe', cloth: 'toga2' }), noble ? 1340 : 1010, y, 1.2) + c.put('pipe', () => F.citizen({ arm: 'pipe', cloth: 'toga2' }), noble ? 1400 : 1070, y + 8, 1.2);
  if (noble) { [0, 1, 2, 0].forEach((k, i) => { p += c.put('lic', F.lictor, 1262 - i * 98, y - 8, 1.12) + c.put(`an${k}`, () => F.ancestor(k), 1220 - i * 98, y + 6, 1.3); }); }
  else p += c.put('wail', () => F.woman({ cloth: 'edge', head: 'long', arm: 'up' }), 940, y + 4, 1.2);
  const bx = noble ? 740 : 770;
  for (const d of [-68, 60]) p += c.put('bear', () => F.citizen({ cloth: 'edge', arm: 'carry' }), bx + d * 1.2, y - 14, 1.16);
  p += c.put('bier', () => F.bier({ woman: l.woman, rich: noble }), bx, y - 18, 1.32);
  for (const d of [-50, 78]) p += c.put('bear', () => F.citizen({ cloth: 'edge', arm: 'carry' }), bx + d * 1.2, y + 10, 1.22);
  p += c.put('heir', () => F.citizen({ cloth: 'near', arm: 'fold' }), 596, y + 6, 1.3) + c.put('wid', () => F.woman({ cloth: 'near' }), 534, y + 2, 1.26) + c.put('kid', () => F.warrior({ helm: 'hair', shield: 'none', tunic: 'edge', arm: 'none', stride: 0.5 }), 494, y + 8, 0.78);
  for (let i = 0; i < (noble ? 9 : 4); i++) p += c.put(`cl${i % 2}`, () => (i % 2 ? F.woman({ cloth: 'edge' }) : F.citizen({ cloth: 'edge', arm: 'down' })), 440 - i * 48, y + (i % 2) * 12, 1.18);
  if (l.set === 'road' && l.burns) p = F.g(line('M -56 0 H 56 M -50 -12 H 50 M -56 -24 H 56 M -50 -36 H 50 M -40 0 V -40 M 0 0 V -40 M 40 0 V -40', 9) + line('M -56 0 H 56 M -50 -12 H 50 M -56 -24 H 56 M -50 -36 H 50', 5, 1, 'roof') + drawn('M -40 -40 C -52 -70 -24 -76 -30 -104 C -8 -92 -6 -78 0 -66 C 8 -82 4 -100 16 -116 C 22 -92 44 -78 36 -40 Z', 'sun', 1.4) + fill('M -18 -40 C -22 -58 -8 -62 -8 -76 C 6 -66 18 -58 14 -40 Z', 'lamp') + line('M 0 -120 C -14 -150 18 -170 2 -204 C -12 -236 20 -260 4 -300', 7, 0.55, 'smoke') + line('M 14 -118 C 26 -150 0 -180 24 -214 C 34 -240 14 -262 26 -300', 4, 0.5, 'smoke'), 'translate(1190 452) scale(1.05)') + p;
  return `${o}<g class="st-march">${p}</g>${v.tide > 0.4 ? crowdFront(c, 656, 1.5, 74, -20, W, 14) : crowdFront(c, 656, 1.5, 74, -20, 330, 14) + crowdFront(c, 656, 1.5, 74, 1290, W, 4)}`;
}
/** a Christian burial by lamplight: a gallery cut in the tufa, shelves for the dead one over another */
function cemetery(v: StageView, c: Cast): string {
  const r = series(41);
  let o = fill(rect(0, 0, W, H), 'hill') + hatch(rect(0, 0, W, H), 'h2', 0.9);
  const vault = 'M 380 470 V 200 C 390 40 1210 40 1220 200 V 470 Z'; o += drawn(vault, 'wall', 2) ;
  let cut = ''; for (let i = 0; i < 260; i++) { const x = 392 + r() * 816, y = 90 + r() * 360; cut += `M ${n(x)} ${n(y)} l ${n(6 + r() * 12)} ${n(-3 - r() * 6)} `; } o += line(cut, 1, 0.4);
  const shelf = (x: number, y: number, w: number, open: boolean): string => drawn(rect(x, y, w, 46), open ? 'hole' : 'marble', 1.6) + (open ? '' : line(`M ${x + 14} ${y + 16} H ${x + w - 40} M ${x + 14} ${y + 28} H ${x + w - 64}`, 1.6, 0.8) + F.g(line('M -9 0 C -4 -7 6 -7 10 0 C 6 6 -4 6 -9 0 L -15 -5 M -9 0 L -15 5', 2), `translate(${x + w - 22} ${y + 24})`));
  for (const [x, w] of [[424, 150], [1026, 150]]) for (let j = 0; j < 4; j++) o += shelf(x, 176 + j * 66, w, j === 2 && x > 1000);
  o += drawn('M 620 420 V 236 C 624 130 976 130 980 236 V 420 Z', 'marble', 1.8) + drawn(rect(620, 330, 360, 90), 'wall', 1.7) + drawn(rect(610, 320, 380, 14), 'marble', 1.6);
  // over the grave: a man with raised hands, a dove with a branch, an anchor
  o += c.put('orant', () => F.woman({ cloth: 'roof', arm: 'up' }), 800, 318, 1.16) + F.g(drawn('M -22 2 C -14 -10 0 -10 8 -4 C 12 -12 22 -10 22 -2 L 28 1 L 21 4 C 16 14 -4 14 -22 2 Z M -4 -4 C -8 -18 -18 -22 -26 -22 C -22 -12 -16 -4 -4 -2 Z', 'toga', 1.4) + line('M 28 1 l 16 -5 M 34 0 l 4 -6 M 38 -2 l 5 4', 2, 1, 'leaf'), 'translate(690 230) scale(1.1)') + F.g(line('M 0 -26 V 22 M -10 -16 H 10 M -20 8 C -18 24 18 24 20 8 M 0 -32 a 5 5 0 1 0 .1 0', 3.4, 1, 'roof'), 'translate(910 226) scale(1.1)');
  const fl = 'M 380 470 H 1220 L 1600 620 H 0 Z'; o += drawn(fl, 'stone', 1.4) + hatch(fl, 'h1', 0.6);
  for (const x of [590, 1010]) o += shine(x + 19, 188, 20, 58) + line(`M ${x} 90 V 190`, 1.6) + drawn(`M ${x - 18} 200 C ${x - 14} 212 ${x + 12} 212 ${x + 20} 198 Z`, 'roof', 1.4) + fill(`M ${x + 18} 198 c -6 -8 -1 -14 1 -20 c 4 8 6 14 -1 20 Z`, 'sun');
  const y = 520;
  let p = c.put('bear', () => F.citizen({ cloth: 'toga2', arm: 'carry', beard: true }), 712, y - 12, 1.2) + c.put('bear', () => F.citizen({ cloth: 'toga2', arm: 'carry', beard: true }), 890, y - 12, 1.2, true) + c.put('bier', () => F.bier({ linen: true, woman: v.look.woman }), 800, y - 14, 1.32);
  p += c.put('priest', () => F.citizen({ cloth: 'marble', arm: 'up', beard: true, head: 'bald' }), 990, y + 14, 1.4, true) + c.put('heir', () => F.citizen({ cloth: 'edge', arm: 'fold' }), 610, y + 14, 1.4) + c.put('wid', () => F.woman({ cloth: 'edge' }), 550, y + 10, 1.36);
  for (let i = 0; i < 4 + Math.round(v.tide * 8); i++) { const left = i % 2 === 0, k = Math.floor(i / 2); p += c.put(`b${i % 3}`, () => (i % 3 ? F.woman({ cloth: ['', 'toga2', 'roof'][i % 3] }) : F.citizen({ cloth: 'toga2', arm: 'fold' })), left ? 480 - k * 62 : 1070 + k * 62, y + 18 + k * 8, 1.34 + k * 0.03, !left); }
  return o + p;
}
/** a wake: the dead on a couch in the atrium, lamps at the four corners, the cupboards of masks */
function atrium(v: StageView, c: Cast): string {
  const chr = v.look.rite === 'christian', noble = v.look.rite === 'noble';
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h2') + drawn(rect(300, 40, 1000, 370), 'wall', 1.8) + fill(rect(300, 260, 1000, 150), 'roof', ' opacity=".55"') + line('M 300 260 H 1300 M 300 268 H 1300 M 300 60 H 1300 M 300 40 L 0 -40 M 1300 40 L 1600 -40 M 300 410 L 0 520 M 1300 410 L 1600 520', 1.5);
  o += drawn('M 640 0 H 960 L 910 52 H 690 Z', 'top', 1.6) + line('M 640 0 L 690 52 M 960 0 L 910 52', 2);
  o += drawn(rect(700, 130, 200, 280), 'hole', 1.8) + drawn(rect(690, 118, 220, 14), 'marble', 1.5);
  for (const x of [400, 600, 1000, 1200]) o += column(x, 412, 34, 330);
  if (noble && !chr) for (const x of [452, 520, 1056, 1124]) o += drawn(rect(x - 26, 150, 60, 82), 'roof', 1.6) + drawn(rect(x - 20, 158, 48, 68), 'hole', 1.2) + drawn(`M ${x - 10} 176 C ${x - 10} 162 ${x + 18} 162 ${x + 18} 176 C ${x + 20} 200 ${x + 12} 216 ${x + 4} 216 C ${x - 4} 216 ${x - 12} 200 ${x - 10} 176 Z`, 'glint', 1.4) + line(`M ${x - 4} 184 h 5 M ${x + 7} 184 h 5 M ${x + 4} 186 v 9 M ${x} 204 h 8`, 1.5);
  const fl = 'M 300 410 H 1300 L 1600 520 V 620 H 0 V 520 Z'; o += drawn(fl, 'stone', 1.5); let m = ''; for (let i = -10; i <= 10; i++) m += `M ${800 + i * 50} 410 L ${800 + i * 110} 620 `; for (const yy of [430, 458, 498, 552]) m += `M 0 ${yy} H 1600 `; o += line(m, 0.9, 0.4);
  if (!chr) for (const x of [560, 1040]) o += tree(x, 440, 3.2);
  o += drawn('M 660 510 V 452 H 960 V 510 H 944 V 476 H 676 V 510 Z', 'gold', 1.8) + F.g(F.bier({ woman: v.look.woman, linen: chr, rich: noble && !chr }), 'translate(810 582) scale(1.56)');
  for (const x of [618, 1006]) o += shine(x, 354, 22, 60) + line(`M ${x} 520 V 372 M ${x - 16} 522 L ${x} 508 L ${x + 16} 522 M ${x - 12} 372 H ${x + 12}`, 5) + line(`M ${x} 520 V 372`, 2.2, 1, 'gold') + fill(`M ${x} 368 c -9 -10 -2 -18 0 -28 c 5 10 10 18 0 28 Z`, 'sun');
  o += c.put('you', () => F.citizen({ cloth: 'edge', arm: 'fold' }), 540, 560, 1.56) + c.put('w1', () => F.woman({ cloth: 'edge', head: chr ? 'veil' : 'long', arm: chr ? undefined : 'up' }), 1080, 556, 1.48, true) + c.put('w2', () => F.woman({ cloth: 'near' }), 1146, 566, 1.5, true) + c.put('v1', () => F.citizen({ cloth: 'toga2' }), 460, 566, 1.5) + c.put('v2', () => F.citizen({ cloth: 'edge', arm: 'down' }), 390, 580, 1.56) + c.put('v3', () => F.citizen({ cloth: 'toga2', arm: 'fold' }), 1220, 580, 1.56, true);
  return o;
}

/** The whole plate as an <svg>. `key` keeps the ids of two plates on one page apart. */
export function stagePlate(v: StageView, key = 'st'): string {
  const c = new Cast(key), l = v.look;
  const body = v.kind === 'battle' ? battle(v, c, key) : v.kind === 'triumph' ? triumph(v, c) : v.kind === 'funeral' ? funeral(v, c)
    : l.set === 'hall' ? hall(v, c) : l.set === 'curia' ? curia(v, c) : l.set === 'campus' ? campus(c) : l.set === 'night' ? night(v, c) : trialForum(v, c);
  return `<svg class="st-plate${l.set === 'night' && v.kind === 'election' ? ' st-dark' : ''}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="${v.kind === 'triumph' || l.set === 'hall' || l.set === 'road' || l.set === 'house' ? 'xMidYMax' : 'xMidYMid'} slice" aria-hidden="true" focusable="false">${DEFS}${c.defs()}${g(body)}</svg>`;
}
/** what a plate shows besides the tide: while it stays the same, the window keeps its picture and only moves the lines */
export const plateKey = (v: StageView): string => JSON.stringify([v.kind, v.look, v.kind === 'battle' ? 0 : v.step === 1 ? 1 : v.step === v.of ? 3 : 2, v.us.map((u) => u.role), v.unit]);

// the parts a page's heading picture is built from too (ui/pageArt.ts)
export { sky as openSky, hills, wall, tower, column, fir, shine };
