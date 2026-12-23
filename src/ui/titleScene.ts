// The title screen's picture, drawn in line and hatching like a plate in an old book: the Capitol over the city and the
// Tiber, the sun behind Jupiter's temple, and a man in a bordered toga looking up at it. Five sheets lie one on another
// (sky, clouds, city, the few things that move, the foreground), so that only the light ones are ever repainted.
// Pure functions: every colour is a name the stylesheet gives for each theme (styles.css, --ts-…), and the small
// irregularities come from a fixed series, never from chance.

const VW = 1600, VH = 900;
export type Pt = [number, number];

export const n = (v: number): string => String(Math.round(v * 10) / 10);
/** a fixed run of numbers from 0 to 1: the same city every time */
export function series(seed: number): () => number {
  let x = seed;
  return () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
}
export const poly = (...p: Pt[]): string => `M ${p.map(([x, y]) => `${n(x)} ${n(y)}`).join(' L ')} Z`;
export const rect = (x: number, y: number, w: number, h: number): string => poly([x, y], [x + w, y], [x + w, y + h], [x, y + h]);
export const fill = (d: string, c: string, extra = ''): string => `<path d="${d}" fill="var(--ts-${c})"${extra}/>`;
export const drawn = (d: string, c: string, w = 1.2): string => `<path d="${d}" fill="var(--ts-${c})" stroke="var(--ts-ink)" stroke-width="${w}" stroke-linejoin="round"/>`;
export const line = (d: string, w = 1, o = 1, c = 'ink'): string => `<path d="${d}" fill="none" stroke="var(--ts-${c})" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ''}/>`;
export const hatch = (d: string, k: string, o = 1): string => `<path d="${d}" fill="url(#ts-${k})"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const sheet = (cls: string, body: string): string => `<svg class="ts-sheet ${cls}" viewBox="0 0 ${VW} ${VH}" aria-hidden="true" focusable="false">${body}</svg>`;
export const ruling = (id: string, gap: number, w: number, deg: number, c = 'ink'): string =>
  `<pattern id="ts-${id}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(${deg})"><path d="M 0 ${gap / 2} H ${gap}" stroke="var(--ts-${c})" stroke-width="${w}"/></pattern>`;

// ——— the sky: the burin's level lines, closer as they near the horizon, and the sun ———
const SUN: Pt = [1150, 318];
function sky(): string {
  const r = series(7), out: string[] = [];
  for (let y = -640, gap = 15; y < 640; y += gap, gap = y < 0 ? 15 : Math.max(6, gap * 0.985)) {
    let d = '';
    for (let x = -40 - r() * 60; x < VW + 20;) {
      const len = 120 + r() * 420;
      d += `M ${n(x)} ${n(y)} q ${n(len / 2)} ${n((r() - 0.5) * 3)} ${n(len)} 0 `;
      x += len + 8 + r() * 46;
    }
    out.push(line(d, 0.5 + (Math.max(0, y) / 640) * 0.55, 0.16 + (Math.max(0, y) / 640) * 0.24));
  }
  let bands = '';
  for (let y = SUN[1] - 100, i = 0; y < SUN[1] + 165; y += 13 - Math.min(6, i * 0.35), i++) bands += `M ${SUN[0] - 180} ${n(y)} H ${SUN[0] + 180} `;
  return `<defs><radialGradient id="ts-glow" cx="${SUN[0]}" cy="${SUN[1]}" r="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="var(--ts-glow)" stop-opacity=".95"/><stop offset=".45" stop-color="var(--ts-glow)" stop-opacity=".4"/><stop offset="1" stop-color="var(--ts-glow)" stop-opacity="0"/></radialGradient>
<clipPath id="ts-disc"><circle cx="${SUN[0]}" cy="${SUN[1]}" r="168"/></clipPath></defs>
<rect y="${-VH}" width="${VW}" height="${VH * 2}" fill="url(#ts-glow)"/>${out.join('')}
<circle cx="${SUN[0]}" cy="${SUN[1]}" r="168" fill="var(--ts-sun)"/><g clip-path="url(#ts-disc)">${line(bands, 1.6, 0.5, 'glow')}</g>`;
}

// ——— long flat clouds, drifting ———
export function cloud(x: number, y: number, w: number, k: number): string {
  const r = series(Math.round(x * 3 + y)), top: Pt[] = [];
  const steps = Math.max(5, Math.round(w / 55));
  for (let i = 0; i <= steps; i++) top.push([x + (w * i) / steps, y - Math.sin((Math.PI * i) / steps) * k * (0.65 + r() * 0.7)]);
  let d = `M ${n(x)} ${n(y)} `;
  for (let i = 1; i < top.length; i++) { const [ax, ay] = top[i - 1], [bx, by] = top[i]; d += `Q ${n((ax + bx) / 2 - 4)} ${n(Math.min(ay, by) - k * 0.42)} ${n(bx)} ${n(i === top.length - 1 ? y : by)} `; }
  let under = '';
  for (let i = 1; i < 4; i++) under += `M ${n(x + w * 0.07 * i)} ${n(y + i * 5)} H ${n(x + w * (1 - 0.09 * i))} `;
  return fill(`${d}Z`, 'cloud') + line(d, 1, 0.5) + line(under, 0.8, 0.4);
}
const clouds = (): string => cloud(690, 168, 320, 26) + cloud(1290, 196, 270, 24) + cloud(660, 74, 190, 15) + cloud(1040, 92, 210, 17);

// ——— the city ———
/** the ridge: a low shoulder, the saddle, the Capitol's flat top, and the cliff on its right */
const RIDGE: Pt[] = [[560, 640], [640, 604], [720, 560], [800, 500], [838, 462], [938, 458], [968, 424], [990, 404], [1410, 404], [1424, 430], [1436, 474], [1470, 512], [1540, 540], [1600, 552]];
const ridgeAt = (x: number): number => {
  if (x <= RIDGE[0][0]) return RIDGE[0][1];
  for (let i = 1; i < RIDGE.length; i++) if (x <= RIDGE[i][0]) { const [ax, ay] = RIDGE[i - 1], [bx, by] = RIDGE[i]; return ay + ((x - ax) / (bx - ax)) * (by - ay); }
  return RIDGE[RIDGE.length - 1][1];
};

/** a house: a lit front, a shaded flank, a tiled roof, and its windows */
export function house(x: number, y: number, w: number, h: number, r: () => number): { still: string; lamp: string } {
  const side = w * (0.25 + r() * 0.2), rise = 6 + r() * 7, gable = r() < 0.42;
  const f = rect(x, y - h, w, h), s = poly([x - side, y - h + 2], [x, y - h], [x, y], [x - side, y]);
  let out = drawn(s, 'shade', 0.9) + hatch(s, 'h2', 0.8) + drawn(f, 'wall', 0.9);
  if (gable) {
    const g = poly([x - 2, y - h], [x + w / 2, y - h - rise], [x + w + 2, y - h]), b = poly([x - side - 1, y - h + 1], [x + w / 2 - side, y - h - rise + 1], [x + w / 2, y - h - rise], [x - 2, y - h]);
    out += drawn(b, 'roof', 0.9) + hatch(b, 'tile', 0.7) + drawn(g, 'wall', 0.9);
  } else {
    const t = poly([x - side - 2, y - h + 3], [x - side * 0.4, y - h - rise], [x + w - 3, y - h - rise], [x + w + 3, y - h + 1], [x, y - h + 3]);
    out += drawn(t, 'roof', 0.9) + hatch(t, 'tile', 0.7);
  }
  let win = '', lamp = '';
  const cols = Math.max(1, Math.floor(w / 13)), rows = Math.max(1, Math.floor((h - 8) / 15));
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    if (r() < 0.22) continue;
    const a = rect(x + (w * (j + 0.5)) / cols - 2, y - h + 8 + i * 15, 4, 6.5);
    if (r() < 0.24) lamp += `${a} `; else win += `${a} `;
  }
  if (r() < 0.35) out += hatch(f, 'h1', 0.55);
  return { still: out + (win ? fill(win, 'hole') : '') + (lamp ? fill(lamp, 'hole') : ''), lamp };
}

/** a temple seen a little from the left: podium, columns, entablature and pediment, its flank going away to the right */
export function temple(x: number, y: number, w: number, h: number, cols: number, deep: number): string {
  const pod = h * 0.16, colH = h * 0.5, ent = h * 0.08, ped = h * 0.26, cw = w / (cols * 2.15), yc = y - pod, yt = yc - colH, ye = yt - ent;
  let out = '';
  // the flank
  const flank = rect(x + w, yt, deep, colH), step = deep / 5;
  out += drawn(rect(x + w, yc, deep, pod), 'shade', 1) + hatch(rect(x + w, yc, deep, pod), 'h2') + fill(flank, 'hole') + drawn(rect(x + w, ye, deep + 4, ent), 'shade', 1) + hatch(rect(x + w, ye, deep + 4, ent), 'h1');
  for (let i = 1; i <= 5; i++) { const c = rect(x + w + i * step - cw * 0.85, yt, cw * 0.75, colH); out += drawn(c, 'shade', 0.8) + hatch(c, 'v', 0.7); }
  const roof = poly([x + w / 2, ye - ped], [x + w / 2 + deep, ye - ped], [x + w + deep + 10, ye], [x + w + 10, ye]);
  out += drawn(roof, 'roof', 1.1);
  let ribs = '';
  for (let i = 1; i < 14; i++) { const k = i / 14; ribs += `M ${n(x + w / 2 + deep * k)} ${n(ye - ped)} L ${n(x + w + 10 + deep * k)} ${n(ye)} `; }
  out += line(ribs, 0.9, 0.75);
  // the porch in shadow, the door, the steps
  out += fill(rect(x, yt, w, colH), 'hole') + fill(rect(x + w / 2 - cw * 0.9, yt + colH * 0.22, cw * 1.8, colH * 0.78), 'door');
  for (let i = 0; i < 4; i++) out += drawn(rect(x - 3 - i * 2.2, yc + (pod * i) / 4, w + 6 + i * 2.2, pod / 4), 'wall', 0.9);
  for (let i = 0; i < cols; i++) {
    const cx = x + cw * 0.7 + (i * (w - cw * 1.4)) / (cols - 1);
    const c = poly([cx - cw * 0.42, yt + 4], [cx + cw * 0.42, yt + 4], [cx + cw * 0.52, yc], [cx - cw * 0.52, yc]);
    const cut = poly([cx - cw * 0.42, yt + 4], [cx - cw * 0.05, yt + 4], [cx - cw * 0.08, yc], [cx - cw * 0.52, yc]);
    out += drawn(c, 'marble', 1) + hatch(cut, 'v', 0.9) + drawn(rect(cx - cw * 0.66, yt, cw * 1.32, 4.5), 'marble', 0.9) + drawn(rect(cx - cw * 0.62, yc - 3.5, cw * 1.24, 3.5), 'marble', 0.8);
  }
  out += drawn(rect(x - 6, ye, w + 12, ent), 'marble', 1.1);
  let tri = '';
  for (let i = 0; i < cols * 2 + 1; i++) { const tx = x + 2 + (i * (w - 4)) / (cols * 2); tri += `M ${n(tx - 1.6)} ${n(ye + 3)} V ${n(yt - 2)} M ${n(tx + 1.6)} ${n(ye + 3)} V ${n(yt - 2)} `; }
  out += line(tri, 0.8, 0.8);
  const face = poly([x - 10, ye], [x + w / 2, ye - ped], [x + w + 10, ye]), inn = poly([x + w * 0.09, ye - 4], [x + w / 2, ye - ped + ped * 0.2], [x + w * 0.91, ye - 4]);
  out += drawn(face, 'marble', 1.3) + drawn(inn, 'shade', 0.9) + hatch(inn, 'h2', 0.8);
  // the three gods in the gable
  let gods = '';
  for (const [k, s] of [[-0.22, 0.5], [-0.11, 0.72], [0, 1], [0.11, 0.72], [0.22, 0.5]] as Pt[]) { const gx = x + w / 2 + k * w, gh = ped * 0.56 * s; gods += `M ${n(gx - gh * 0.17)} ${n(ye - 5)} Q ${n(gx - gh * 0.2)} ${n(ye - 5 - gh * 0.6)} ${n(gx)} ${n(ye - 5 - gh * 0.72)} Q ${n(gx + gh * 0.2)} ${n(ye - 5 - gh * 0.6)} ${n(gx + gh * 0.17)} ${n(ye - 5)} Z M ${n(gx - gh * 0.1)} ${n(ye - 5 - gh * 0.84)} a ${n(gh * 0.1)} ${n(gh * 0.11)} 0 1 0 ${n(gh * 0.2)} 0 a ${n(gh * 0.1)} ${n(gh * 0.11)} 0 1 0 ${n(-gh * 0.2)} 0 Z `; }
  return out + drawn(gods, 'marble', 0.7);
}

/** Jupiter's four-horse car on the roof's peak, small and black against the sun */
function quadriga(x: number, y: number): string {
  let d = '';
  for (let i = 0; i < 4; i++) { const hx = x - 15 + i * 7.5; d += `M ${n(hx - 2)} ${y} L ${n(hx - 1)} ${y - 9} Q ${n(hx - 5)} ${y - 13} ${n(hx - 4.5)} ${y - 18} L ${n(hx - 7.5)} ${y - 18.5} L ${n(hx - 4)} ${y - 23} Q ${n(hx + 2)} ${y - 20} ${n(hx + 3)} ${y - 9} L ${n(hx + 3)} ${y} Z `; }
  d += `M ${x + 11} ${y} V ${y - 12} H ${x + 22} V ${y} Z M ${x + 13} ${y - 11} L ${x + 14} ${y - 24} Q ${x + 17} ${y - 28} ${x + 20} ${y - 24} L ${x + 21} ${y - 11} Z M ${x + 14.5} ${y - 30} a 3 3.4 0 1 0 5 0 a 3 3.4 0 1 0 -5 0 Z `;
  return fill(d, 'near') + line(`M ${x + 22} ${y - 34} V ${y - 4}`, 1.4, 1, 'near');
}

export function tree(x: number, y: number, s: number): string {
  const d = `M ${n(x)} ${n(y)} C ${n(x - 7 * s)} ${n(y - 8 * s)} ${n(x - 5 * s)} ${n(y - 32 * s)} ${n(x)} ${n(y - 42 * s)} C ${n(x + 5 * s)} ${n(y - 32 * s)} ${n(x + 7 * s)} ${n(y - 8 * s)} ${n(x)} ${n(y)} Z`;
  return drawn(d, 'leaf', 0.8) + hatch(d, 'v', 0.6);
}

function city(): { still: string; lamps: string } {
  const r = series(42);
  let out = '', lamps = '';
  // far country: the Alban hills and an aqueduct walking in from the left
  out += fill('M 0 600 Q 90 560 190 582 Q 300 536 420 570 Q 520 548 640 596 L 1600 560 V 720 H 0 Z', 'far') + line('M 0 600 Q 90 560 190 582 Q 300 536 420 570 Q 520 548 640 596', 1, 0.5);
  let arches = '';
  for (let i = 0; i < 26; i++) { const x = -10 + i * 25; arches += `M ${x} 650 V 628 a 8.5 9 0 0 1 17 0 V 650 Z `; }
  out += fill(rect(-10, 610, 660, 42), 'far2') + line('M -10 610 H 650 M -10 615 H 650', 0.9, 0.55) + fill(arches, 'far') + line(arches, 0.8, 0.5);
  // the hill and its rock
  const hill = `M ${RIDGE.map(([x, y]) => `${x} ${y}`).join(' L ')} L 1600 720 L 480 720 Z`;
  out += drawn(hill, 'hill', 1.3) + hatch(hill, 'h1', 0.8);
  let rock = '';
  for (let i = 0; i < 44; i++) { const x = 1400 + i * 3 + r() * 3, y0 = ridgeAt(x) + r() * 8; rock += `M ${n(x)} ${n(y0)} l ${n(3 + r() * 5)} ${n(20 + r() * 38)} `; }
  for (let i = 0; i < 60; i++) { const x = 975 + i * 7.2 + r() * 4; rock += `M ${n(x)} ${n(408 + r() * 4)} l ${n(-3 + r() * 5)} ${n(8 + r() * 16)} `; }
  out += line(rock, 1.1, 0.75);
  // the Arx, with its small temple, and the great one across the saddle
  for (const [x, s] of [[812, 0.7], [826, 0.9], [946, 0.8], [1398, 0.9]] as Pt[]) out += tree(x, ridgeAt(x) + 5, s);
  out += temple(846, 459, 70, 74, 4, 26);
  out += drawn(rect(972, 391, 440, 14), 'shade', 1) + hatch(rect(972, 391, 440, 14), 'h2');
  out += temple(1030, 392, 218, 208, 6, 132) + quadriga(1139, 392 - 208);
  // an altar before the steps
  out += drawn(rect(990, 372, 18, 19), 'marble', 1) + drawn(rect(987, 368, 24, 5), 'marble', 1);
  // the houses, row below row down to the river
  for (let row = 0; row < 8; row++) {
    const y = 470 + row * 33;
    for (let x = 470 + r() * 30; x < 1640;) {
      const w = 24 + r() * 26 + row * 1.6, h = 24 + r() * 20 + row * 3.4, by = y + r() * 9;
      if (by - h * 0.9 > ridgeAt(x + w / 2) + 6 && x > 640 - row * 26) {
        if (r() < 0.1) out += tree(x + w / 2, by, 0.7 + r() * 0.5);
        else { const b = house(x, by, w, h, r); out += b.still; lamps += b.lamp; }
      }
      x += w * (1.12 + r() * 0.34);
    }
  }
  // the quay
  out += drawn('M 430 706 H 1600 V 728 H 430 Z', 'shade', 1.2) + hatch('M 430 706 H 1600 V 728 H 430 Z', 'brick', 0.8);
  // the river: level strokes, broken by light
  out += fill('M 0 700 H 440 L 440 726 H 1600 V 900 H 0 Z', 'water');
  let deep = '', lap = '';
  for (let y = 731; y < 850; y += 5.2) for (let x = -20 + r() * 40; x < VW;) { const len = 20 + r() * 90; const near = Math.abs(x + len / 2 - SUN[0]) < 90 + (y - 730) * 0.9; if (!near || r() < 0.35) (r() < 0.5 ? (deep += `M ${n(x)} ${n(y)} q ${n(len / 2)} ${n(2 + r() * 2)} ${n(len)} 0 `) : (lap += `M ${n(x)} ${n(y)} h ${n(len)} `)); x += len + 6 + r() * 34; }
  out += line(deep, 1.1, 0.55) + line(lap, 0.8, 0.45);
  // the stone bridge, and its image in the water
  const span = 6, bx = 92, bw = 64, deck = 672;
  const bridge = `M 60 ${deck} H 520 V 736 H 60 Z`;
  let holes = '', piers = '', rim = '';
  for (let i = 0; i < span; i++) { const x = bx + i * (bw + 9); holes += `M ${x} 738 V 716 a ${bw / 2} 29 0 0 1 ${bw} 0 V 738 Z `; rim += `M ${x - 3} 716 a ${bw / 2 + 3} 32 0 0 1 ${bw + 6} 0 `; piers += `${poly([x + bw + 1, 738], [x + bw + 1, 712], [x + bw + 4.5, 705], [x + bw + 8, 712], [x + bw + 8, 738])} `; }
  out += drawn(bridge, 'wall', 1.3) + hatch(bridge, 'brick', 0.5) + fill(holes, 'water') + line(holes, 1, 0.8) + line(rim, 1, 0.7) + drawn(piers, 'shade', 0.9) + drawn(rect(52, deck - 7, 476, 7), 'marble', 1.1);
  let mirror = '';
  for (let i = 0; i < span; i++) for (let k = 0; k < 6; k++) { const x = bx + i * (bw + 9); mirror += `M ${n(x + bw - 2 + k)} ${n(742 + k * 5)} h ${n(16 - k)} `; }
  out += line(mirror, 2, 0.35);
  return { still: out, lamps };
}
const CITY = city();

// ——— what moves: smoke from the altar, birds, a boat, the light on the water ———
function life(): string {
  const r = series(99);
  const smoke = [0, 1, 2].map((i) => `<path class="ts-smoke ts-smoke${i}" d="M 999 366 C ${n(990 - i * 5)} 340 ${n(1012 + i * 4)} 318 ${n(996 - i * 6)} 290 C ${n(980 - i * 7)} 262 ${n(1010 - i * 3)} 240 ${n(986 - i * 13)} 204" fill="none" stroke="var(--ts-smoke)" stroke-width="${4.5 - i}" stroke-linecap="round"/>`).join('');
  let glints = ['', '', ''];
  for (let i = 0; i < 66; i++) { const y = 734 + r() * 100, half = 40 + (y - 730) * 0.8; glints[i % 3] += `M ${n(SUN[0] - half + r() * half * 2)} ${n(y)} h ${n(10 + r() * 34)} `; }
  const birds = [[0, 0, 1], [26, 11, 0.8], [-24, 13, 0.9], [52, 25, 0.7], [-50, 24, 0.75], [10, 30, 0.6]].map(([x, y, s]) => `M ${n(x - 9 * s)} ${n(y - 4 * s)} Q ${n(x - 4 * s)} ${n(y - 7 * s)} ${x} ${y} Q ${n(x + 4 * s)} ${n(y - 7 * s)} ${n(x + 9 * s)} ${n(y - 4 * s)}`).join(' ');
  const boat = `${drawn('M -46 0 Q -40 13 -26 14 H 24 Q 40 12 50 -5 Q 36 1 20 1 H -30 Q -42 2 -46 0 Z', 'near', 1)}${line('M 2 1 V -62 M -24 -50 H 28', 1.8)}${drawn('M -23 -49 H 27 Q 33 -30 25 -9 Q 2 -3 -21 -9 Q -14 -30 -23 -49 Z', 'marble', 1.1)}${line('M -10 -48 Q -4 -28 -9 -7 M 2 -48 Q 9 -28 3 -6 M 15 -48 Q 21 -28 14 -8', 0.8, 0.7)}${line('M -56 18 h 34 M -10 20 h 46 M -34 24 h 40', 1, 0.6)}`;
  return `<g>${smoke}</g>${glints.map((d, i) => `<g class="ts-glint ts-glint${i}">${line(d, 2, 1, 'glint')}</g>`).join('')}
<path class="ts-lamps" d="${CITY.lamps}" fill="var(--ts-lamp)"/>
<g class="ts-boat"><g transform="translate(560 772)">${boat}</g></g>
<g class="ts-birds"><g transform="translate(760 262)">${line(birds, 1.7)}</g></g>`;
}

// ——— the foreground ———
const mix = (a: Pt[], b: Pt[], k: number): string => { const p = a.map(([x, y], i) => `${n(x + (b[i][0] - x) * k)} ${n(y + (b[i][1] - y) * k)}`); return `M ${p[0]} C ${p[1]} ${p[2]} ${p[3]}`; };
/** folds of cloth: curves run out between two guides */
export function folds(a: Pt[], b: Pt[], count: number, w = 1.2, o = 0.9): string {
  let d = '';
  for (let i = 0; i <= count; i++) d += `${mix(a, b, i / count)} `;
  return line(d, w, o);
}
/** a man in a toga with the magistrate's border, from behind, his face turned to the Capitol */
function citizen(): string {
  const body = 'M 716 566 C 690 574 664 584 652 612 C 640 650 640 720 634 790 C 630 840 628 870 626 910 L 852 910 C 852 850 846 800 838 744 C 836 700 834 640 826 606 C 816 584 792 574 770 564 Z';
  const arm = 'M 806 588 C 832 594 844 622 850 660 C 856 690 862 716 868 738 L 894 786 L 872 800 L 842 752 C 830 726 818 700 812 668 Z';
  let out = drawn('M 868 736 L 896 784 L 912 792 Q 918 797 910 801 L 878 802 L 850 756 Z', 'skin', 1.4) + drawn(arm, 'toga2', 1.6) + folds([[816, 600], [826, 640], [832, 680], [842, 730]], [[842, 612], [850, 650], [856, 690], [864, 730]], 4, 1, 0.55);
  out += drawn(body, 'toga', 2);
  // the shaded side, and the folds: they start together at the neck, bend across the back and hang to the hem
  out += hatch('M 652 612 C 640 650 640 720 634 790 C 630 840 628 870 626 910 L 706 910 C 694 850 700 780 690 720 C 682 660 680 620 692 578 C 672 588 658 598 652 612 Z', 'soft', 0.9);
  const near: Pt[] = [[706, 570], [664, 612], [648, 700], [642, 768], [637, 830], [633, 870], [631, 912]], over: Pt[] = [[738, 569], [752, 628], [806, 668], [830, 710], [849, 746], [844, 840], [846, 912]];
  let cloth = '';
  for (let i = 0; i <= 19; i++) { const k = (i / 19) ** 0.9, p = near.map(([x, y], j) => `${n(x + (over[j][0] - x) * k)} ${n(y + (over[j][1] - y) * k)}`); cloth += `M ${p[0]} C ${p[1]} ${p[2]} ${p[3]} C ${p[4]} ${p[5]} ${p[6]} `; }
  out += line(cloth, 1.25, 0.85);
  // the tunic over the right shoulder, and the purple border running down to the hip
  out += line('M 790 590 C 806 616 818 644 826 672 M 772 584 C 790 616 808 640 822 662 M 808 596 C 816 620 824 640 829 664', 1, 0.55);
  out += line('M 742 568 C 756 620 800 666 835 690', 12, 1, 'red') + line('M 736 569 C 750 626 796 674 833 698 M 748 567 C 761 616 804 658 836 682', 1.2, 0.95);
  // neck, ear, the turned cheek, the cropped hair
  out += drawn('M 724 536 C 725 552 720 562 714 568 C 734 580 758 578 776 566 C 770 560 767 552 768 540 Z', 'skin', 1.5) + hatch('M 724 536 C 725 552 720 562 714 568 C 724 574 734 576 742 576 C 738 562 736 550 738 538 Z', 'h2', 0.7);
  out += drawn('M 762 480 C 772 488 776 498 776 506 L 782 517 C 783 521 778 522 776 523 L 777 530 C 777 540 772 546 764 547 C 756 548 748 546 742 540 L 740 500 Z', 'skin', 1.5);
  out += drawn('M 745 466 C 720 464 706 484 708 508 C 710 528 718 542 730 548 C 740 545 746 540 749 532 C 752 526 756 522 758 514 C 764 510 770 504 772 496 C 774 480 764 467 745 466 Z', 'hair', 1.6);
  out += line('M 714 500 C 722 494 730 494 738 498 M 712 512 C 722 506 732 508 742 514 M 716 526 C 724 520 732 522 742 527 M 722 538 C 730 533 736 535 743 537 M 716 486 C 726 478 738 480 748 486 M 726 474 C 738 470 750 474 762 484 M 746 500 C 752 494 760 494 768 494 M 750 510 C 754 504 760 503 766 502', 1.1, 0.8, 'hairline');
  out += drawn('M 748 509 C 754 505 760 510 758 517 C 757 523 752 526 749 524 C 746 520 746 513 748 509 Z', 'skin', 1.2) + line('M 751 512 C 755 511 756 516 753 519', 1);
  return out;
}
function pine(): string {
  const r = series(5);
  const trunk = 'M 1532 910 C 1540 800 1530 690 1546 560 C 1548 520 1540 480 1520 440 L 1532 432 C 1550 456 1558 480 1562 506 C 1566 480 1576 456 1592 440 L 1600 448 C 1580 480 1572 520 1570 560 C 1562 690 1576 800 1580 910 Z';
  let out = drawn(trunk, 'near', 1) + line('M 1546 900 C 1552 800 1544 700 1556 580 M 1562 900 C 1562 800 1556 700 1564 590', 1.2, 0.5, 'edge');
  let tuft = '', needles = '';
  for (const [cx, cy, rx, ry] of [[1500, 400, 98, 40], [1590, 372, 110, 50], [1440, 424, 60, 22], [1540, 350, 90, 34]]) {
    let d = '';
    for (let i = 0; i <= 26; i++) { const a = Math.PI + (Math.PI * 2 * i) / 26, k = 0.92 + r() * 0.16, x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k; d += i ? `Q ${n(x + (r() - 0.5) * 14)} ${n(y - 9)} ${n(x)} ${n(y)} ` : `M ${n(x)} ${n(y)} `; }
    tuft += `${d}Z `;
    for (let i = 0; i < 46; i++) { const a = r() * Math.PI * 2, k = Math.sqrt(r()) * 0.88, x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k; needles += `M ${n(x)} ${n(y)} q ${n((r() - 0.5) * 8)} -5 ${n((r() - 0.5) * 16)} -8 `; }
  }
  return out + fill(tuft, 'near') + line(needles, 1.1, 0.5, 'edge');
}
function foreground(): string {
  const r = series(17);
  // a terrace wall: a moulded coping over a carved band
  let out = drawn(rect(-10, 800, 1620, 14), 'marble', 1.8) + drawn(rect(-10, 814, 1620, 8), 'shade', 1.2) + drawn(rect(-10, 822, 1620, 90), 'stone', 1.4) + hatch(rect(-10, 822, 1620, 90), 'h1', 0.7);
  out += line('M -10 805 H 1610 M -10 834 H 1610', 0.9, 0.6);
  let key = 'M -20 884 ';
  for (let x = -20; x < 1620; x += 34) key += `V 848 H ${x + 28} V 876 H ${x + 12} V 862 H ${x + 19} M ${x + 34} 848 V 884 H ${x} M ${x + 34} 884 `;
  out += line(key, 3.4, 0.7);
  let chips = '';
  for (let i = 0; i < 60; i++) chips += `M ${n(r() * VW)} ${n(802 + r() * 10)} l ${n(4 + r() * 9)} ${n(r() * 2)} `;
  return out + line(chips, 0.9, 0.5) + pine() + `<g class="ts-man">${citizen()}</g>`;
}

export const DEFS = `<defs>${ruling('h1', 5, 0.55, -28)}${ruling('h2', 3.6, 0.85, -28)}${ruling('v', 2.6, 0.7, 90)}${ruling('tile', 3.2, 0.7, 72)}${ruling('soft', 4.2, 0.8, 38)}<pattern id="ts-mail" width="3" height="3.2" patternUnits="userSpaceOnUse"><path d="M .2 1.1 a 1.3 1.2 0 0 0 2.6 0 M -1.3 2.7 a 1.3 1.2 0 0 0 2.6 0 M 1.7 2.7 a 1.3 1.2 0 0 0 2.6 0" stroke="var(--ts-ink)" stroke-width=".5" fill="none"/></pattern><pattern id="ts-brick" width="18" height="10" patternUnits="userSpaceOnUse"><path d="M 0 .5 H 18 M 0 5.5 H 18 M 4 0 V 5 M 13 5 V 10" stroke="var(--ts-ink)" stroke-width=".6" fill="none"/></pattern></defs>`;

let made: string | undefined;
/** the whole plate, as five sheets to be laid over one another */
export function titleScene(): string {
  return (made ??= sheet('ts-sky', sky()) + sheet('ts-clouds', clouds()) + sheet('ts-city', DEFS + CITY.still) + sheet('ts-life', life()) + sheet('ts-front', foreground()));
}
