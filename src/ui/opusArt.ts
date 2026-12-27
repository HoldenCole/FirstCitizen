// The building site, drawn (R844; the rules are engine/opus.ts): the ground it stands on, his work and the other man's, each
// raised as far as it has been laid, the part that has not set hatched dark, timber round what is being worked, a crane, and
// a gang wherever he has put one. The hand is the title plate's (titleScene.ts), and nothing here is left to chance.
import { KINDS, type OpusKind, type OpusSite } from '../data/opera';
import { hills, sky } from './stageKit';
import * as F from './stageFigures';
import { DEFS, cloud, drawn, fill, hatch, house, line, n, poly, rect, series, temple, tree, type Pt } from './titleScene';

export const OW = 1600, OH = 470, BASE = 404;
const put = (d: string, x: number, y: number, k: number, flip?: boolean): string => F.g(d, `translate(${n(x)} ${n(y)}) scale(${flip ? -k : k} ${k})`);
const span = (a: number, b: number, k: number): number[] => Array.from({ length: k }, (_, i) => a + ((b - a) * i) / Math.max(1, k - 1));

// ————— the pieces of a building; x is its middle line, the ground is 0, and up is negative —————
const col = (x: number, yb: number, yt: number, w: number, c = 'marble'): string => drawn(poly([x - w * 0.42, yt + w * 0.5], [x + w * 0.42, yt + w * 0.5], [x + w / 2, yb - w * 0.3], [x - w / 2, yb - w * 0.3]), c, 1.1)
  + hatch(poly([x - w * 0.42, yt + w * 0.5], [x - w * 0.02, yt + w * 0.5], [x - w * 0.04, yb], [x - w / 2, yb]), 'v', 0.85) + drawn(rect(x - w * 0.68, yt, w * 1.36, w * 0.5), c, 1) + drawn(rect(x - w * 0.64, yb - w * 0.3, w * 1.28, w * 0.3), c, 0.9);
const arch = (x: number, w: number, yb: number, h: number): string => `M ${n(x - w / 2)} ${n(yb)} V ${n(yb - h + w / 2)} A ${n(w / 2)} ${n(w / 2)} 0 0 1 ${n(x + w / 2)} ${n(yb - h + w / 2)} V ${n(yb)} Z`;
const steps = (w: number, h: number, k = 3): string => span(0, k - 1, k).map((i) => drawn(rect(-w / 2 - (k - i) * 6, -((i + 1) * h) / k, w + (k - i) * 12, h / k), 'wall', 1.1)).join('') + hatch(rect(w / 2 - 40, -h, 40, h), 'h1', 0.6);
const block = (x: number, y: number, w: number, h: number, c = 'wall'): string => drawn(rect(x, y, w, h), c, 1.2);
const courses = (x: number, y: number, w: number, h: number, gap = 13): string => { let d = ''; for (let yy = y + gap, i = 0; yy < y + h; yy += gap, i++) { d += `M ${n(x)} ${n(yy)} H ${n(x + w)} `; for (let xx = x + (i % 2 ? 14 : 30); xx < x + w; xx += 32) d += `M ${n(xx)} ${n(yy - gap)} V ${n(yy)} `; } return line(d, 0.7, 0.45); };
const tiles = (p: Pt[], ribs: [Pt, Pt], k: number): string => { let d = ''; for (let i = 1; i < k; i++) { const q = i / k; d += `M ${n(p[0][0] + (p[1][0] - p[0][0]) * q)} ${n(p[0][1])} L ${n(ribs[0][0] + (ribs[1][0] - ribs[0][0]) * q)} ${n(ribs[0][1])} `; } return drawn(poly(...p), 'roof', 1.3) + line(d, 0.9, 0.7); };
const statue = (x: number, y: number, k: number, c = 'marble', arm: 'down' | 'up' | 'out' | 'fold' = 'down'): string => drawn(rect(x - 11 * k * 2, y - 12 * k * 2, 22 * k * 2, 12 * k * 2), 'wall', 1) + put(F.citizen({ cloth: c, head: 'bald', arm }), x, y - 24 * k, k);
const frieze = (x0: number, x1: number, y: number, h: number): string => { let d = ''; for (let x = x0 + 10, i = 0; x < x1 - 8; x += 17, i++) d += i % 2 ? `M ${n(x)} ${n(y + h - 3)} v ${n(-h + 7)} M ${n(x + 3)} ${n(y + h - 3)} v ${n(-h + 7)} ` : `M ${n(x - 4)} ${n(y + h / 2)} a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0 `; return line(d, 1.1, 0.85); };
const gable = (w: number, y: number, h: number): string => drawn(poly([-w / 2 - 10, y], [0, y - h], [w / 2 + 10, y]), 'marble', 1.5) + drawn(poly([-w / 2 + 26, y - 6], [0, y - h + 15], [w / 2 - 26, y - 6]), 'shade', 1) + hatch(poly([-w / 2 + 26, y - 6], [0, y - h + 15], [w / 2 - 26, y - 6]), 'h1', 0.6);

/** a building in its four parts, from the ground up; `at` is where each part begins and ends */
interface Raised { w: number; at: [number, number][]; draw: string[] }
const garland = (x0: number, x1: number, y: number, sag: number, c = 'leaf'): string => { let d = ''; const k = Math.max(1, Math.round((x1 - x0) / 60)), w = (x1 - x0) / k; for (let i = 0; i < k; i++) d += `M ${n(x0 + i * w)} ${n(y)} q ${n(w / 2)} ${n(sag * 2)} ${n(w)} 0 `; return line(d, 5, 1, c) + line(d, 1, 0.5); };
const DRAW: Record<OpusKind, () => Raised> = {
  shrine: () => ({ w: 190, at: [[0, -22], [-22, -112], [-112, -178], [-22, -178]], draw: [
    steps(150, 22, 2),
    block(-66, -112, 132, 90, 'wall') + courses(-66, -112, 132, 90) + fill(arch(0, 60, -30, 66), 'hole') + col(-60, -22, -112, 15) + col(60, -22, -112, 15) + drawn(rect(-20, -48, 40, 26), 'marble', 1.1),
    drawn(rect(-78, -126, 156, 14), 'marble', 1.2) + tiles([[-60, -170], [60, -170], [92, -126], [-92, -126]], [[-92, -126], [92, -126]], 12) + gable(150, -126, 52),
    fill(arch(0, 60, -30, 66), 'red', ' opacity=".55"') + put(F.citizen({ cloth: 'gold', arm: 'up' }), -14, -48, 0.42) + put(F.citizen({ cloth: 'gold', arm: 'up' }), 14, -48, 0.42, true) + garland(-64, 64, -108, 9) + fill('M -4 -50 c -7 -9 -1 -13 3 -20 c 6 8 9 12 3 20 Z', 'lamp')] }),
  portico: () => ({ w: 720, at: [[0, -30], [-30, -176], [-176, -236], [-30, -236]], draw: [
    steps(660, 30),
    fill(rect(-318, -176, 636, 146), 'hole') + block(-318, -150, 636, 120, 'shade') + hatch(rect(-318, -176, 636, 146), 'h1', 0.7) + span(-272, 272, 7).map((x) => fill(rect(x - 14, -108, 28, 78), 'hole')).join('') + span(-314, 314, 15).map((x) => col(x, -30, -176, 17)).join(''),
    block(-334, -196, 668, 20, 'marble') + tiles([[-306, -232], [306, -232], [348, -196], [-348, -196]], [[-348, -196], [348, -196]], 46),
    frieze(-332, 332, -196, 20) + span(-247, 247, 6).map((x, i) => statue(x + 22, -30, 0.44, i % 2 ? 'marble' : 'gold', i % 3 ? 'down' : 'out')).join('') + span(-300, 300, 5).map((x) => drawn(`M ${n(x - 7)} -232 q 7 -18 14 0 Z`, 'gold', 1)).join('')] }),
  temple: () => ({ w: 470, at: [[0, -54], [-54, -214], [-214, -322], [-54, -350]], draw: [
    steps(400, 54, 5) + block(-222, -54, 26, 54, 'shade') + block(196, -54, 26, 54, 'shade'),
    fill(rect(-190, -214, 380, 160), 'hole') + block(-120, -214, 240, 160, 'shade') + hatch(rect(-120, -214, 240, 160), 'h1', 0.8) + fill(rect(-32, -180, 64, 126), 'door') + span(-182, 182, 6).map((x) => col(x, -54, -214, 27)).join(''),
    block(-208, -238, 416, 24, 'marble') + gable(424, -238, 84),
    frieze(-206, 206, -238, 24) + [-96, -52, 0, 52, 96].map((x, i) => put(F.citizen({ cloth: 'marble', head: 'bald', arm: i === 2 ? 'up' : 'fold' }), x, -246, [0.24, 0.36, 0.56, 0.36, 0.24][i], i > 2)).join('') + [-212, 0, 212].map((x) => drawn(`M ${x - 9} ${x ? -242 : -322} q 9 -34 18 0 Z`, 'gold', 1.1)).join('') + drawn(rect(-30, -176, 29, 122), 'gold', 1) + drawn(rect(1, -176, 29, 122), 'gold', 1) + garland(-190, 190, -206, 8)] }),
  library: () => ({ w: 520, at: [[0, -28], [-28, -196], [-196, -272], [-28, -272]], draw: [
    steps(460, 28),
    block(-226, -196, 452, 168) + courses(-226, -196, 452, 168, 15) + [-150, 150].map((x) => fill(arch(x, 62, -58, 104), 'hole')).join('') + fill(rect(-34, -150, 68, 122), 'door') + [-212, -92, -56, 56, 92, 212].map((x) => col(x, -28, -196, 19)).join(''),
    block(-240, -214, 480, 18, 'marble') + tiles([[-196, -256], [196, -256], [250, -214], [-250, -214]], [[-250, -214], [250, -214]], 34) + gable(170, -214, 58),
    [-150, 150].map((x) => { let o = ''; for (let r = 0; r < 4; r++) { o += line(`M ${x - 30} ${-62 - r * 19} H ${x + 30}`, 2, 1, 'edge'); for (let i = 0; i < 6; i++) o += drawn(`M ${n(x - 25 + i * 10)} ${-67 - r * 19} a 4 4 0 1 0 0.1 0 Z`, i % 3 ? 'marble' : 'gold', 0.7); } return o; }).join('') + statue(-118, -28, 0.42, 'marble', 'fold') + statue(118, -28, 0.42, 'gold', 'out') + frieze(-238, 238, -214, 18)] }),
  market: () => ({ w: 640, at: [[0, -20], [-20, -136], [-136, -254], [6, -136]], draw: [
    steps(580, 20, 2),
    block(-286, -136, 572, 116) + courses(-286, -136, 572, 116) + [-242, -174, 174, 242, -106, 106].map((x) => fill(arch(x, 48, -20, 88), 'hole')).join('') + fill(rect(-66, -136, 132, 116), 'hole') + span(-62, 62, 5).map((x) => col(x, -20, -146, 13)).join(''),
    tiles([[-276, -166], [-60, -166], [-60, -136], [-296, -136]], [[-296, -136], [-60, -136]], 20) + tiles([[60, -166], [276, -166], [296, -136], [60, -136]], [[60, -136], [296, -136]], 20) + block(-74, -166, 148, 22, 'marble') + drawn('M -80 -166 Q -70 -232 0 -244 Q 70 -232 80 -166 Z', 'roof', 1.4) + line('M -46 -166 Q -40 -220 0 -244 Q 40 -220 46 -166 M 0 -244 V -166', 1, 0.7) + drawn('M -7 -243 q 7 -22 14 0 Z', 'gold', 1),
    [-242, -174, -106, 106, 174, 242].map((x, i) => drawn(poly([x - 30, -92], [x + 30, -92], [x + 36, -74], [x - 36, -74]), i % 2 ? 'red' : 'gold', 1.1) + drawn(rect(x - 27, -40, 54, 20), 'roof', 1) + span(x - 20, x + 20, 5).map((q, j) => drawn(`M ${n(q)} -48 a 4.5 4.5 0 1 0 0.1 0 Z`, ['red', 'leaf', 'gold', 'toga2'][(i + j) % 4], 0.7)).join('')).join('') + drawn('M -34 -20 q 34 -20 68 0 Z', 'water', 1.2) + line('M 0 -30 q -14 -26 -22 -2 M 0 -30 q 14 -26 22 -2', 1.4, 0.8) + line('M -330 4 H 330 M -300 -4 H -290', 2, 0.6)] }),
  baths: () => ({ w: 700, at: [[0, -48], [-48, -200], [-200, -306], [-48, -306]], draw: [
    block(-320, -48, 640, 48, 'shade') + `<path d="${rect(-320, -48, 640, 48)}" fill="url(#ts-brick)" opacity=".7"/>` + span(-276, 276, 9).map((x) => fill(arch(x, 32, 0, 34), 'door') + fill(`M ${n(x - 7)} 0 c -5 -11 3 -13 5 -23 c 8 9 13 14 7 23 Z`, 'lamp')).join(''),
    block(-306, -176, 612, 128) + courses(-306, -176, 612, 128, 14) + [-214, 0, 214].map((x) => block(x - 88, -200, 176, 152) + fill(arch(x, 132, -56, 128), 'hole') + line(`M ${x - 22} -56 V -170 M ${x + 22} -56 V -170 M ${x - 66} -118 H ${x + 66}`, 5, 1, 'wall')).join(''),
    [-214, 214].map((x) => drawn(`M ${x - 98} -200 A 98 72 0 0 1 ${x + 98} -200 Z`, 'roof', 1.5) + line([0.25, 0.5, 0.75].map((q) => `M ${n(x - 98 + 196 * q)} -200 Q ${n(x + (q - 0.5) * 150)} -250 ${n(x)} -272`).join(' '), 1, 0.6)).join('') + drawn('M -112 -200 A 112 104 0 0 1 112 -200 Z', 'roof', 1.6) + line('M -70 -200 Q -56 -272 0 -304 Q 56 -272 70 -200 M 0 -304 V -200 M -100 -240 Q 0 -266 100 -240', 1.1, 0.6) + drawn(rect(-14, -312, 28, 9), 'marble', 1),
    [-306, -120, -94, 94, 120, 306].map((x) => col(x, -48, -196, 20)).join('') + drawn(rect(-322, -206, 644, 12), 'marble', 1.2) + [-214, 0, 214].map((x, i) => statue(x, -48, 0.5, i === 1 ? 'gold' : 'marble', i === 1 ? 'up' : 'fold')).join('')] }),
  basilica: () => ({ w: 700, at: [[0, -32], [-32, -206], [-206, -312], [-32, -312]], draw: [
    steps(640, 32, 4),
    fill(rect(-308, -206, 616, 174), 'hole') + block(-308, -120, 616, 14, 'marble') + span(-264, 264, 9).map((x) => drawn(arch(x, 48, -32, 78), 'shade', 1) + drawn(arch(x, 40, -120, 72), 'shade', 1) + hatch(arch(x, 48, -32, 78), 'h2', 0.8)).join('') + span(-302, 302, 10).map((x) => col(x, -32, -120, 17) + col(x, -120, -206, 14)).join(''),
    block(-324, -224, 648, 18, 'marble') + tiles([[-268, -248], [268, -248], [338, -224], [-338, -224]], [[-338, -224], [338, -224]], 44) + block(-236, -282, 472, 34) + span(-200, 200, 9).map((x) => fill(rect(x - 11, -276, 22, 22), 'hole')).join('') + tiles([[-206, -310], [206, -310], [252, -282], [-252, -282]], [[-252, -282], [252, -282]], 34),
    frieze(-322, 322, -224, 18) + span(-264, 264, 9).map((x, i) => (i % 2 ? '' : statue(x, -32, 0.42, i % 4 ? 'marble' : 'gold', i === 4 ? 'up' : 'fold'))).join('') + frieze(-306, 306, -120, 14) + span(-240, 240, 5).map((x) => drawn(`M ${n(x - 7)} -310 q 7 -20 14 0 Z`, 'gold', 1)).join('')] }),
  theatre: () => ({ w: 720, at: [[0, -34], [-34, -224], [-224, -300], [-34, -344]], draw: [
    steps(660, 34, 3),
    [[-34, 92], [-129, 92]].map(([y, h], r) => block(-326 + r * 6, y - 95, 652 - r * 12, 95) + span(-276, 276, 9).map((x, i) => fill(arch(x, 46 - Math.abs(i - 4) * 3, y, h - 18), 'hole') + hatch(arch(x, 46 - Math.abs(i - 4) * 3, y, h - 18), 'h2')).join('') + span(-310, 310, 10).map((x) => col(x, y, y - 95, 13)).join('') + line(`M -326 ${y - 95} H 326`, 3)).join(''),
    block(-314, -300, 628, 76) + courses(-314, -300, 628, 76, 12) + span(-276, 276, 9).map((x) => fill(rect(x - 9, -276, 18, 24), 'hole')).join('') + line('M -314 -300 H 314', 4, 1, 'marble') + line('M -318 -300 H 318', 1.2),
    span(-290, 290, 9).map((x) => line(`M ${n(x)} -286 V -340`, 4) + line(`M ${n(x)} -286 V -340`, 1.6, 1, 'roof')).join('') + drawn('M -290 -338 Q -218 -318 -145 -334 Q -72 -314 0 -332 Q 72 -314 145 -334 Q 218 -318 290 -338 L 262 -318 Q 130 -296 0 -304 Q -130 -296 -262 -318 Z', 'red', 1.3) + span(-207, 207, 4).map((x, i) => statue(x, -129, 0.4, i % 2 ? 'gold' : 'marble', i % 2 ? 'up' : 'fold')).join('') + garland(-310, 310, -40, 9)] }),
};
const HELD = new Map<OpusKind, Raised>();
const raised = (k: OpusKind): Raised => { let r = HELD.get(k); if (!r) HELD.set(k, r = DRAW[k]()); return r; };
/** The finished thing by itself, standing on the line 0, for the pictures of the city and the Forum. */
export const standing = (k: OpusKind, bare = false): { d: string; w: number; h: number } => { const r = raised(k); return { d: r.draw.slice(0, bare ? 3 : 4).join(''), w: r.w, h: -Math.min(...r.at.map((a) => a[1])) }; };

/** One that is being built, for the picture of the city: as far as it is, with its timber round it. */
export function halfUp(k: OpusKind, done: number[], key: string): { d: string; w: number; h: number } {
  const r = raised(k), up = rising(k, done, [0, 0, 0, 0], key), top = Math.min(up.top, -40); return { d: timber(r.w, top) + up.d + crane(r.w / 2 + 40, top, -top * 0.6), w: r.w * 1.16, h: Math.max(230, -top + 60) };
}
/** How far each part has sunk, because what is under it is not yet at its height. */
const sunk = (r: Raised, done: number[]): number[] => { const a = [0, 1, 2].map((i) => (1 - Math.min(1, done[i])) * (r.at[i][0] - r.at[i][1])); return [0, a[0], a[0] + a[1], a[0] + a[1]]; };
/** How it looks half done: each part drawn up to the course that has been reached. */
function rising(k: OpusKind, done: number[], green: number[], key: string): { d: string; top: number } {
  const r = raised(k), low = sunk(r, done); let d = '', top = 0;
  r.draw.forEach((art, i) => {
    const [lo, hi] = r.at[i], f = Math.min(1, done[i]), sit = (x: string): string => (low[i] > 0.5 ? F.g(x, `translate(0 ${n(low[i])})`) : x); if (f <= 0 || (i === 3 && done[1] < 0.98)) return; // no paint hangs in the air when the wall under it has come down (R846)
    if (f >= 1 && !green[i]) { d += sit(art); top = Math.min(top, hi + low[i]); return; }
    // the fourth part is ornament: it is spread from the left, not raised
    const orn = i === 3, y = lo + (hi - lo) * f, id = `${key}${i}`, box = orn ? rect(-r.w / 2 - 30, hi - 70, (r.w + 60) * f, lo - hi + 90) : rect(-r.w / 2 - 40, y, r.w + 80, lo - y + 34);
    let own = f >= 1 ? art : `<clipPath id="${id}"><path d="${box}"/></clipPath><g clip-path="url(#${id})">${art}</g>`;
    if (!orn) { top = Math.min(top, y + low[i]); const wet = Math.min(f, green[i]), y2 = y + (lo - hi) * wet; if (wet > 0.04) own += `<mask id="${id}w" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="${n(-r.w / 2 - 40)}" y="${n(y)}" width="${n(r.w + 80)}" height="${n(y2 - y)}">${own}</mask><g mask="url(#${id}w)">${hatch(rect(-r.w / 2 - 40, y, r.w + 80, y2 - y), 'h2', 0.8)}</g>`; // on the stone itself, and never on the sky beside it (R848)
      if (f < 1) own += line(`M ${n(-r.w / 2 + 8)} ${n(y)} H ${n(r.w / 2 - 8)}`, 2.4); }
    d += sit(own);
  });
  return { d, top };
}
/** poles and ledgers round a part, and the ladder up to it */
function timber(w: number, top: number): string {
  let d = ''; const x0 = -w / 2 - 14, x1 = w / 2 + 14;
  for (const x of span(x0, x1, Math.max(3, Math.round(w / 120)))) d += `M ${n(x)} 0 V ${n(top - 26)} `;
  for (let y = -44; y > top - 20; y -= 44) d += `M ${n(x0 - 8)} ${n(y)} H ${n(x1 + 8)} `;
  let l = `M ${n(x1 + 4)} 0 L ${n(x1 - 22)} ${n(top - 8)} M ${n(x1 + 14)} 0 L ${n(x1 - 12)} ${n(top - 8)} `; for (let q = 0.06; q < 1; q += 13 / Math.max(40, -top)) l += `M ${n(x1 + 4 - 26 * q)} ${n((top - 8) * q)} h 10 `;
  return line(d, 4.2) + line(d, 2, 1, 'edge') + line(l, 1.7);
}
/** the crane, with men in its wheel */
const crane = (x: number, top: number, lift: number): string => {
  const h = Math.max(170, -top + 74); return line(`M ${x - 34} 0 L ${x + 58} ${-h} M ${x + 34} 0 L ${x + 58} ${-h} M ${x - 30} -14 H ${x + 32} M ${x + 58} ${-h} L ${x - 96} 0`, 5) + line(`M ${x - 34} 0 L ${x + 58} ${-h} M ${x + 34} 0 L ${x + 58} ${-h}`, 2.2, 1, 'roof')
    + drawn(`M ${x - 36} -36 a 34 34 0 1 0 68 0 a 34 34 0 1 0 -68 0 Z`, 'wall', 2.2) + drawn(`M ${x - 28} -36 a 26 26 0 1 0 52 0 a 26 26 0 1 0 -52 0 Z`, 'hole', 1.4) + line(`M ${x - 36} -36 H ${x + 32} M ${x - 2} -70 V -2`, 2.4) + put(F.citizen({ cloth: 'roof', arm: 'out' }), x - 4, -13, 0.36)
    + line(`M ${x + 58} ${-h} V ${n(-lift - 22)}`, 1.6) + drawn(rect(x + 42, -lift - 22, 32, 20), 'marble', 1.2);
};
const CLOTHS = ['roof', 'edge', 'hill', 'toga2', 'leaf'];
const gang = (x: number, y: number, seed: number, k = 0.4): string => [0, 1, 2].map((i) => put(F.citizen({ cloth: CLOTHS[(seed * 3 + i) % CLOTHS.length], arm: (['carry', 'out', 'down', 'up'] as const)[(seed + i) % 4], head: (seed + i) % 5 === 2 ? 'felt' : 'bare' }), x + i * 25 - 25, y, k, (seed + i) % 2 === 1)).join('');
const yard = (x: number, stone: number): string => { let o = ''; for (let i = 0; i < Math.min(12, Math.round(stone)); i++) { const row = i < 5 ? 0 : i < 9 ? 1 : 2, at = i - [0, 5, 9][row]; o += drawn(rect(x + at * 27 + row * 13, -17 * (row + 1), 26, 17), i % 3 ? 'marble' : 'wall', 1.2); } return o; };

// ————— the ground —————
const paved = (y: number): string => { let d = `M 0 ${y} H ${OW} `; for (let i = 1, yy = y; yy < OH; i++) { yy += 6 + i * 5; d += `M 0 ${n(yy)} H ${OW} `; } for (let i = -16; i <= 16; i++) d += `M ${800 + i * 58} ${y} L ${800 + i * 98} ${OH} `; return fill(rect(0, y, OW, OH - y), 'stone') + line(d, 0.9, 0.35); };
const earth = (y: number, c: string, seed: number): string => { const r = series(seed); let d = ''; for (let yy = y + 6, g = 7; yy < OH; yy += g, g *= 1.16) for (let x = r() * 90; x < OW;) { const len = 24 + r() * 110; d += `M ${n(x)} ${n(yy)} q ${n(len / 2)} ${n((r() - 0.5) * 4)} ${n(len)} 0 `; x += len + 26 + r() * 110; } return fill(rect(0, y, OW, OH - y), c) + line(`M 0 ${y} H ${OW}`, 1.2, 0.7) + line(d, 1, 0.45); };
const street = (from: number, to: number, y: number, seed: number, w0: number, h0: number): string => { const r = series(seed); let o = ''; for (let x = from; x < to;) { const w = w0 * (0.8 + r() * 0.6); o += house(x, y + r() * 5, w, h0 * (0.7 + r() * 0.8), r).still; x += w * 1.24; } return o; };
const GROUND: Record<OpusSite, () => string> = {
  forum: () => hills(230, 60, 23, 'far', 0.4) + street(-20, 1620, 330, 41, 70, 70) + temple(560, 330, 210, 170, 6, 70) + temple(990, 330, 150, 128, 6, 46) + paved(334),
  campus: () => hills(250, 42, 31, 'far', 0.4) + street(0, 460, 292, 7, 40, 30) + [60, 210, 700, 940, 1010, 1500].map((x, i) => tree(x, 330, 0.8 + (i % 3) * 0.24)).join('') + earth(322, 'far2', 11) + fill('M 1180 334 q 160 -12 420 2 v 16 q -240 14 -420 -4 Z', 'water') + line('M 1200 340 h 90 M 1330 346 h 130 M 1480 338 h 90', 1, 0.5),
  aventine: () => hills(300, 130, 37, 'hill', 0.4) + street(860, 1620, 318, 19, 60, 64) + [40, 150, 820, 980].map((x) => tree(x, 326, 1)).join('') + earth(324, 'hill', 5) + drawn('M 0 470 L 0 410 L 70 424 L 130 452 L 230 470 Z M 1600 470 V 430 L 1500 446 L 1430 470 Z', 'shade', 1.3),
  subura: () => hills(210, 50, 43, 'far', 0.4) + street(-30, 1640, 300, 3, 74, 190) + street(-60, 1640, 336, 29, 96, 120) + paved(338),
  river: () => hills(236, 60, 47, 'far', 0.4) + street(-20, 1620, 288, 13, 46, 60) + temple(1080, 288, 110, 86, 6, 34) + fill(rect(0, 288, OW, 46), 'water') + line('M 40 304 h 120 M 260 318 h 180 M 620 300 h 90 M 860 316 h 210 M 1240 304 h 140 M 1460 320 h 110', 1.1, 0.55) + drawn('M 700 312 q 60 16 132 0 l -12 16 h -106 Z', 'roof', 1.4) + line('M 764 312 V 254', 3) + drawn('M 764 258 q 44 14 6 46 Z', 'toga', 1.1) + earth(334, 'far2', 17),
};
export interface SiteView {
  kind: OpusKind; site: OpusSite; winter?: boolean; night?: boolean;
  /** how much of each part is laid and how much of it is wet, from 0 to 1 */ done: number[]; green: number[]; gangs: number[]; idle: number; stone: number; crack?: number;
  /** the other's, over the whole of it; none if nobody builds against him */ his?: { done: number; crew: number; open: boolean };
  /** it is opened: no timber, and a crowd */ open?: boolean;
}
/** where the two stand; the narrow picture shows his own only */
const MINE = 560, HIS = 1290;
export function opusPlate(v: SiteView, narrow = false): string {
  const r = raised(v.kind), K = v.kind === 'shrine' ? 1.6 : v.kind === 'library' || v.kind === 'temple' ? 1.02 : 0.98, all = v.done.every((f) => f >= 1), up = rising(v.kind, v.done, v.green, 'opm');
  let mine = up.d, front = '';
  const work = !v.open && !all && v.done[0] > 0;
  if (work) mine = timber(r.w, up.top) + mine + crane(r.w / 2 + 62, up.top, Math.max(30, -up.top * 0.7));
  if (v.crack !== undefined) { const [lo, hi] = r.at[v.crack].map((y) => y + sunk(r, v.done)[v.crack!]); mine += line(`M ${-r.w * 0.12} ${lo} l 14 ${n((hi - lo) * 0.3)} l -20 ${n((hi - lo) * 0.2)} l 26 ${n((hi - lo) * 0.28)} l -10 ${n((hi - lo) * 0.2)}`, 5, 1, 'hole') + line(`M ${-r.w * 0.12 + 14} ${n(lo + (hi - lo) * 0.3)} l 26 ${n((hi - lo) * 0.18)} l 22 ${n(-(hi - lo) * 0.06)}`, 3, 1, 'hole'); }
  v.gangs.forEach((g, i) => { const [lo, hi] = r.at[i], y = (i === 3 ? lo : lo + (hi - lo) * Math.min(1, v.done[i])) + sunk(r, v.done)[i]; for (let k = 0; k < g; k++) { const x = -r.w / 2 + 60 + ((k + 0.5) * (r.w - 120)) / g; if (v.crack === undefined) mine += gang(x, i ? y : 0, k + i * 2 + 1, 0.4 / (K > 1.3 ? 1.5 : 1)); } });
  for (let k = 0; k < v.idle; k++) front += gang(150 + k * 78, 440, k + 4, 0.46);
  let far = '';
  if (v.his) {
    let left = v.his.done * KINDS[v.kind].parts.reduce((a, p) => a + p[1], 0); const f = KINDS[v.kind].parts.map((p) => { const x = Math.min(1, left / p[1]); left = Math.max(0, left - p[1]); return x; }), h = rising(v.kind, f, [0, 0, 0, 0], 'oph'), k = K * 0.66, on = f.findIndex((x) => x < 1);
    let o = h.d; if (!v.his.open && f[0] > 0) o = timber(r.w, h.top) + o + crane(r.w / 2 + 54, h.top, Math.max(30, -h.top * 0.6));
    if (!v.his.open) for (let q = 0; q < v.his.crew; q++) { const [lo, hi] = r.at[Math.max(0, on)], y = (on === 3 ? lo : lo + (hi - lo) * f[Math.max(0, on)]) + sunk(r, f)[Math.max(0, on)]; o += gang(-r.w / 2 + 50 + ((q + 0.5) * (r.w - 100)) / v.his.crew, on > 0 ? y : 0, q + 2, 0.4 / (K > 1.3 ? 1.5 : 1)); }
    far = put(o, HIS, BASE - 34, k); if (v.his.open) far += [1130, 1180, 1240, 1300, 1370, 1420].map((x, i) => put(F.onlooker(i + 3), x, BASE - 22, 0.42, i % 2 > 0)).join('');
  }
  if (v.open) front += span(230, 900, 13).map((x, i) => put(F.onlooker(i * 7 + 2), x + (i % 3) * 9, 432 + (i % 4) * 8, 0.5, i % 2 > 0)).join('');
  else front += put(yard(0, v.stone), 40, 446, 1);
  const rope = v.done[0] <= 0 ? line(`M ${MINE - 300} ${BASE + 10} v -34 M ${MINE + 300} ${BASE + 10} v -34 M ${MINE - 260} ${BASE - 26} v -28 M ${MINE + 260} ${BASE - 26} v -28 M ${MINE - 300} ${BASE - 18} H ${MINE + 300} L ${MINE + 260} ${BASE - 48} H ${MINE - 260} Z`, 2.4) : '';
  const body = DEFS + sky(300) + cloud(300, 66, 260, 18) + cloud(1040, 92, 220, 14) + (v.winter ? cloud(620, 50, 340, 22) + cloud(1300, 54, 300, 20) : '') + GROUND[v.site]() + far + rope + put(mine, MINE, BASE, K) + front;
  return `<svg viewBox="${narrow ? `${MINE - 440} 20 880 ${OH - 20}` : `0 0 ${OW} ${OH}`}" preserveAspectRatio="${narrow ? 'xMidYMax' : 'xMinYMax'} slice" aria-hidden="true" focusable="false">${body}</svg>`;
}
