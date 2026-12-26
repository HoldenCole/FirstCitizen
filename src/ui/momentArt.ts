// Plates for the great days (ui/stage.tsx): the count of an election, where two crowds grow as the groups are cried, and
// its three ends; the first day of an office; the parade before a new commander; the end of a war. The same sheet, cast and
// line as ui/stageArt.ts. All that matters stands between x 380 and 1220, which is what a phone shows.
import { cloud, drawn, fill, hatch, house, line, n, poly, rect, series, temple, tree } from './titleScene';
import * as F from './stageFigures';
import { Cast, fir, ground, H, hills, shine, sky, tower, W, wall } from './stageKit';
import { exileGate, lastDinner, packing } from './exilArt';
import { rogus } from './rogusArt';
import { togaHall, togaRoom } from './togaArt';
import { thronePlate } from './throneArt';
import { column, crowdFront, curia, forum, paving, pens } from './stageArt';
import type { StageView } from '../engine/stage';

/** The most men that stand for one side of a count: a full side has the votes to be elected. */
export const SIDE = 35;
/** Where the men of one side stand: ranks five deep, filled from the middle of the field outwards. */
const stand = (i: number, right: boolean): [number, number, number] => {
  const row = i % 5, col = Math.floor(i / 5), k = 1.02 + row * 0.1, x = 74 + col * 50 + (row % 2) * 24 + row * 4;
  return [right ? 800 + x : 800 - x, 432 + row * 38 + ((i * 7) % 5), k];
};
/** Two crowds, yours on the left with their arms up, the others on the right with theirs folded. Those who have come over
 *  since the last group was cried walk in (moments.css .st-new). */
function sides(v: StageView, c: Cast): string {
  const p = v.poll!, out: [number, string][] = [], border = v.look.set === 'curia';
  const put = (i: number, right: boolean, was: number): void => {
    const [x, y, k] = stand(i, right), id = i % 4, fresh = i >= was;
    const man = right
      ? c.put(`his${id}`, () => F.citizen({ cloth: ['edge', 'hill', 'toga2', 'edge'][id], arm: id === 2 ? 'down' : 'fold', border: border && id === 2, head: id === 1 ? 'bald' : 'bare' }), x, y, k, true)
      : c.put(`mine${id}`, () => F.citizen({ cloth: 'toga', arm: id === 1 ? 'out' : 'up', border, head: id === 3 ? 'bald' : 'bare' }), x, y, k);
    out.push([y, fresh ? `<g class="st-new ${right ? 'st-from-r' : 'st-from-l'}" style="animation-delay:${n(0.05 * (i - was))}s">${man}</g>` : man]);
  };
  for (let i = 0; i < p.mine; i++) put(i, false, p.was[0]);
  for (let i = 0; i < p.his; i++) put(i, true, p.was[1]);
  return out.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('');
}
const you = (c: Cast, x: number, y: number, k: number, arm: 'up' | 'fold' | 'down' = 'fold', flip = false): string => c.mine(`you${arm}`, (own, d) => F.citizen({ arm, cloth: 'toga', ...d, ...own }), x, y, k, flip);
/** a commander in his red cloak: he, on the day of a parade or a peace */
const general = (c: Cast, man: F.Look, x: number, y: number, k: number, stride: number, flip = false): string => c.mine('you', (own) => F.warrior({ ...man, helm: 'hair', shield: 'none', arm: 'none', coat: 'scale', cloak: 'red', stride, ...own }), x, y, k, flip);

/** A first polling day (engine/primaComitia.ts): the one who came for him at his elbow, the one who speaks against him with
 *  his arm out, or sitting in the grass when he has stopped; the great man at noon with his hand on his shoulder. */
function dayFolk(v: StageView, c: Cast): string {
  const d = v.poll!.near!; let o = '';
  c.box(600, 420, 1080, 640);
  if (d.great) o += c.put('great', () => F.citizen({ arm: 'out', cloth: 'toga', border: true, head: 'bald' }), 900, 604, 1.7, true);
  if (d.pro) o += c.put('pro', () => (d.pro === 'f' ? F.citizen({ arm: 'carry', cloth: 'toga2', head: 'bald' }) : F.citizen({ arm: 'out', cloth: 'toga2' })), 706, 606, 1.62);
  if (d.con === 'here') o += c.put('con', () => F.citizen({ arm: 'out', cloth: 'hill' }), 1010, 612, 1.62, true);
  if (d.con === 'sits') o += c.put('consat', () => F.seated({ arm: 'fold', cloth: 'hill' }), 1010, 620, 1.4, true);
  return `${o}${you(c, 800, 612, 1.66, 'down')}`;
}

/** a law is voted on in the Forum, on its stones */
const inForum = (v: StageView): boolean => v.place.startsWith('The Forum');
/** The count, on the Campus or on the floor of the House. */
function count(v: StageView, c: Cast): string {
  c.box(500, 340, 1100, 600);
  if (v.look.set === 'curia') return `${curia(v, c, v.poll!.left ?? 1)}${sides(v, c)}${you(c, 800, 606, 1.6)}`;
  return `${pens(c, 3, inForum(v))}${sides(v, c)}${v.poll!.near ? dayFolk(v, c) : you(c, 800, 612, 1.62)}`;
}
/** A man on the shoulders of four, and everybody's arms up. */
function shoulders(c: Cast, x: number, y: number, k: number, who: string): string {
  let o = '';
  for (const d of [-46, 40]) o += c.put('bearup', () => F.citizen({ arm: 'up', cloth: 'toga2' }), x + d * k * 0.7, y - 12 * k, k * 0.96, d > 0);
  // he sits high: the line under him is under those who carry him
  o += who === 'hero' ? c.mine('hero', (own, d) => F.seated({ arm: 'out', cloth: 'toga', ...d, ...own }), x - 6 * k, y - 78 * k, k * 1.08, false, [x, y + 2, k * 2]) : c.must(who, () => F.seated({ arm: 'out', cloth: 'toga' }), x - 6 * k, y - 78 * k, k * 1.08);
  c.box(x - 70 * k, y - 60 * k, x + 70 * k, y + 6 * k);
  for (const d of [-38, 38]) o += c.put('bearfront', () => F.citizen({ arm: 'carry', cloth: 'toga' }), x + d * k, y, k, d > 0);
  return o;
}
function cheer(c: Cast, x0: number, x1: number, gap: number, y: number, k: number, seed: number, mid = 800): string {
  const r = series(seed); let o = '';
  for (let x = x0; x < x1; x += gap * (0.8 + r() * 0.4)) { const id = Math.floor(r() * 5); o += c.put(`ch${id}`, () => (id === 4 ? F.woman({ cloth: 'toga2', arm: 'up' }) : F.citizen({ arm: id === 2 ? 'out' : 'up', cloth: ['toga', 'toga2', 'toga', 'edge'][id], head: id === 3 ? 'bald' : 'bare' })), x, y + r() * 14, k * (0.94 + r() * 0.12), x > mid); }
  return o;
}
/** How it ended: carried home; or another man is, and you stand by with two friends; or the field is empty. */
function ending(v: StageView, c: Cast): string {
  const end = v.poll!.phase, r = series(61), city = v.look.set === 'curia', back = city ? forum(286, r) + paving(286) : '';
  if (end === 'won') {
    return `${city ? back : pens(c, 0, inForum(v))}${cheer(c, 60, 1560, 46, 424, 0.96, 5)}${cheer(c, 30, 620, 56, 500, 1.24, 6)}${cheer(c, 1000, 1590, 56, 500, 1.24, 7)}${cheer(c, 640, 980, 62, 470, 1.1, 11)}${shoulders(c, 800, 590, 1.6, 'hero')}${crowdFront(c, 650, 1.5, 70, -20, 640, 21)}${crowdFront(c, 650, 1.5, 70, 990, W, 9)}`;
  }
  if (end === 'near') {
    return `${city ? back : pens(c, 0, inForum(v))}${cheer(c, 860, 1560, 44, 420, 0.94, 5, 1080)}${cheer(c, 890, 1040, 54, 486, 1.18, 6, 1200)}${cheer(c, 1190, 1560, 54, 486, 1.18, 7, 1100)}${shoulders(c, 1110, 560, 1.36, 'riv')}`
      + `${c.put('fr1', () => F.citizen({ arm: 'down', cloth: 'edge' }), 520, 560, 1.5)}${you(c, 610, 576, 1.62, 'fold', true)}${c.put('fr2', () => F.citizen({ arm: 'out', cloth: 'toga2' }), 440, 582, 1.56)}${crowdFront(c, 654, 1.5, 74, 900, W, 9)}`;
  }
  // the ropes and the platform, tablets trodden into the grass, and three men going home
  let litter = ''; for (let i = 0; i < 26; i++) { const x = 200 + r() * 1200, y = 440 + r() * 150; litter += `M ${n(x)} ${n(y)} l ${n(12 + r() * 6)} ${n(-3 + r() * 6)} l 3 7 l ${n(-13)} 3 Z `; }
  return `${city ? back : pens(c, 0, inForum(v))}${drawn(litter, 'marble', 1)}${cheer(c, 1240, 1480, 40, 392, 0.7, 5, 1360)}${c.put('sweep', () => F.warrior({ helm: 'hair', shield: 'none', tunic: 'edge', arm: 'none', stride: 0.4 }), 1080, 470, 0.96)}${line('M 1088 392 L 1122 474 M 1112 476 l 16 -4 M 1114 480 l 18 -4 M 1118 484 l 16 -4', 3.4, 1, 'roof')}`
    + `${you(c, 640, 590, 1.66, 'down', true)}${c.put('fr1', () => F.citizen({ arm: 'down', cloth: 'edge' }), 540, 580, 1.54, true)}${c.put('boy', () => F.warrior({ helm: 'hair', shield: 'none', tunic: 'toga2', arm: 'none', stride: 0.6 }) + drawn(rect(0, -66, 17, 22), 'marble', 1.4) + line('M 3 -60 h 10 M 3 -54 h 10', 1.2), 726, 596, 1.12, true)}`;
}

/** The hill of Jupiter on the consul's day. */
function capitol(v: StageView, c: Cast): string {
  const l = v.look, ox = l.rite !== 'christian', r = series(23);
  let o = sky(330, [1172, 106, 50]) + cloud(300, 78, 280, 22) + cloud(1290, 84, 200, 14) + hills(330, 40, 9, 'far', 0.3);
  for (let x = -10; x < W;) { const w = 30 + r() * 26, b = house(x, 344 + r() * 8, w, 26 + r() * 34, r); o += b.still + fill(b.lamp || 'M 0 0', 'hole'); x += w * 1.25; }
  o += drawn(`M 0 366 C 200 340 330 336 430 338 H 1190 C 1320 336 1450 346 ${W} 372 V ${H} H 0 Z`, 'hill', 1.3);
  const steps = [0, 1, 2, 3].map((i) => rect(500 - i * 14, 350 + i * 13, 600 + i * 28, 14));
  o += temple(530, 352, 540, 300, 6, 40) + steps.map((d) => drawn(d, 'marble', 1.4)).join('') + tree(470, 356, 1.5) + tree(1130, 356, 1.6);
  o += paving(402);
  // the people on both sides, and the twelve with the rods, in single file up to the steps
  o += cheer(c, 20, 470, 40, 432, 0.86, 3, 480) + cheer(c, 1130, 1590, 40, 432, 0.86, 4, 1100);
  for (let i = 0; i < 12; i++) o += c.put('lic', F.lictor, 96 + i * 50, 512 - i * 5, 1.18 - i * 0.012);
  if (ox) {
    o += drawn('M 838 506 V 452 H 926 V 506 Z', 'marble', 1.8) + drawn(`${rect(828, 440, 108, 13)} ${rect(828, 504, 108, 12)}`, 'marble', 1.6) + line('M 848 470 C 866 482 898 482 916 470', 2.4, 1, 'leaf') + drawn('M 862 440 C 856 424 874 420 872 402 C 886 412 884 424 892 418 C 900 428 896 436 900 440 Z', 'sun', 1.3) + line('M 880 398 C 862 376 898 360 878 336 C 864 318 890 306 880 286 M 892 404 C 908 384 884 370 900 350 C 910 336 896 326 904 312', 2.2, 0.75, 'smoke');
    const white = F.ox().replace(/--ts-toga2/g, '--ts-toga');
    o += c.put('ox', () => white, 1010, 566, 1.95, true) + c.put('popa', () => F.warrior({ helm: 'hair', shield: 'none', tunic: 'toga2', arm: 'none', stride: 0.4 }) + line('M 10 -60 L 34 -104', 4.4) + drawn('M 26 -116 L 44 -106 L 38 -94 L 20 -104 Z', 'stone', 1.6), 1126, 566, 1.42, true);
  } else {
    o += c.put('slave', () => F.warrior({ helm: 'hair', shield: 'none', tunic: 'edge', arm: 'none', stride: 0.3, beard: true }), 890, 560, 1.4, true) + drawn('M 862 418 C 866 396 890 396 896 418 Z', 'marble', 1.5);
  }
  o += c.mine('you', (own, d) => F.citizen({ arm: 'out', border: true, cloth: 'toga', ...d, ...own }), 760, 566, 1.72); if (ox) c.box(828, 300, 1090, 570);
  o += c.put('col', () => F.citizen({ arm: 'fold', border: true }), 680, 556, 1.56);
  return o + kin(v, c, 1202, 576, 1.4) + crowdFront(c, 660, 1.5, 72, -20, 600, 5) + crowdFront(c, 660, 1.5, 72, 1110, W, 12);
}
/** Your own people, in the front of the crowd: only those you have. */
function kin(v: StageView, c: Cast, x: number, y: number, k: number): string {
  const l = v.look; let o = '';
  if (l.mother) o += c.put('mother', () => F.woman({ cloth: 'edge', head: 'veil' }), x + 62, y - 6, k * 0.94, true);
  if (l.wife) o += c.wife('wife', () => F.woman({ cloth: 'roof', head: 'long' }), x, y, k, true);
  for (let i = 0; i < (l.children ?? 0); i++) o += c.put(`kid${i}`, () => F.warrior({ helm: 'hair', shield: 'none', tunic: i % 2 ? 'toga2' : 'toga', arm: 'none', stride: 0.4 }), x - 46 - i * 34, y + 10, k * (0.74 - i * 0.09), true);
  return o;
}

/** A magistrate's chair on a platform in the Forum. */
function tribunal(v: StageView, c: Cast): string {
  const r = series(8), rods = v.look.office === 'praetor', bench = v.look.office === 'tribune_plebs';
  let o = forum(286, r) + paving(286);
  for (let i = 0; i < 60; i++) { const x = 20 + i * 27 + r() * 10, id = i % 5; o += c.put(`s${id}`, () => (id === 3 ? F.woman({ cloth: 'toga2' }) : F.citizen({ cloth: ['toga', 'edge', 'toga2', '', 'hill'][id] })), x, 322 + r() * 12, 0.62, x > 800); }
  if (!bench) o += drawn(poly([590, 446], [614, 388], [986, 388], [1010, 446]), 'wall', 1.5) + drawn(rect(590, 446, 420, 54), 'marble', 1.8) + hatch(rect(590, 446, 420, 54), 'h1', 0.7) + line('M 590 456 H 1010 M 590 490 H 1010', 1.2, 0.7);
  const y = bench ? 520 : 440;
  o += (bench ? drawn(rect(752, y - 44, 92, 11), 'roof', 1.6) + line(`M 764 ${y - 33} V ${y} M 832 ${y - 33} V ${y}`, 6) : line(`M 776 ${y} L 816 ${y - 40} M 816 ${y} L 776 ${y - 40}`, 7) + line(`M 776 ${y} L 816 ${y - 40} M 816 ${y} L 776 ${y - 40}`, 3.4, 1, 'marble')) + c.mine('you', (own, d) => F.seated({ arm: 'out', cloth: 'toga', ...d, ...(bench ? {} : { border: true }), ...own }), 792, y, 1.5);
  c.box(384, 336, 980, 596);
  if (rods) o += c.put('lic', F.lictor, 660, 446, 1.2) + c.put('lic', F.lictor, 940, 446, 1.2, true);
  // the edict on its white board, and a man who can read
  if (!bench) {
    let t = ''; const rr = series(4); for (let i = 0; i < 9; i++) for (let x = 400; x < 520;) { const w = 6 + rr() * 16; t += `M ${n(x)} ${n(372 + i * 11)} h ${n(Math.min(w, 524 - x))} `; x += w + 6; }
    o += line('M 398 500 V 344 M 528 500 V 344', 6) + line('M 398 500 V 344 M 528 500 V 344', 3, 1, 'roof') + drawn(rect(384, 336, 158, 134), 'marble', 1.8) + `<text x="463" y="360" text-anchor="middle" font-family="var(--head)" font-size="19" fill="var(--ts-red)">${v.look.office === 'aedile' ? 'LVDI' : 'EDICTVM'}</text>` + line(t, 2, 0.75);
    o += c.put('read', () => F.citizen({ arm: 'out', cloth: 'edge', beard: true }), 440, 590, 1.5, true) + c.put('hear', () => F.citizen({ arm: 'fold', cloth: 'hill' }), 520, 596, 1.46, true) + c.put('hear2', () => F.citizen({ arm: 'fold', cloth: 'toga2', head: 'bald' }), 580, 584, 1.4, true);
  } else for (const [x, f] of [[520, 0], [590, 0], [1000, 1], [1070, 1], [1140, 1]]) o += c.put(`ask${x % 3}`, () => (x % 3 ? F.citizen({ arm: 'out', cloth: x % 3 === 1 ? 'edge' : 'toga2' }) : F.woman({ cloth: 'edge' })), x, 560 + (x % 7), 1.42, !!f);
  o += c.put('one', () => F.citizen({ arm: 'out', cloth: 'toga' }), 880, 590, 1.5, true) + c.put('two', () => F.citizen({ arm: 'up', cloth: 'edge', beard: true }), 960, 596, 1.52, true);
  return o + kin(v, c, 1180, 588, 1.36) + crowdFront(c, 662, 1.5, 70, -20, 420, 3) + crowdFront(c, 662, 1.5, 70, 1080, W, 9);
}
/** The treasury in the temple of Saturn: a door, a key, chests, and clerks who have seen it all before. */
function treasury(v: StageView, c: Cast): string {
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h1', 0.8) + drawn(rect(240, 60, 1120, 350), 'wall', 1.8) + hatch(rect(240, 60, 1120, 350), 'brick', 0.45) + drawn(rect(220, 44, 1160, 22), 'marble', 1.6);
  for (const x of [300, 470, 1130, 1300]) o += column(x, 412, 44, 344);
  o += drawn(rect(676, 128, 248, 284), 'marble', 1.8) + drawn(rect(700, 150, 200, 262), 'hole', 1.6) + drawn(poly([700, 150], [742, 170], [742, 430], [700, 412]), 'roof', 1.6) + drawn(poly([900, 150], [858, 170], [858, 430], [900, 412]), 'roof', 1.6);
  let studs = ''; for (let y = 188; y < 410; y += 34) studs += `M 716 ${y} h .1 M 730 ${y + 5} h .1 M 884 ${y} h .1 M 870 ${y + 5} h .1 `; o += line(studs, 6, 1, 'gold');
  // sacks and chests within, and the standards that were kept there in time of peace
  o += drawn('M 756 412 C 748 384 760 372 770 370 C 784 372 792 388 788 412 Z M 792 412 C 786 380 800 368 810 366 C 826 370 834 390 828 412 Z', 'gold', 1.5) + F.g(F.eagle(), 'translate(842 412) scale(1.2)') + F.g(F.standard(), 'translate(764 372) scale(1.05)');
  const fl = 'M 240 410 H 1360 L 1600 560 V 620 H 0 V 560 Z'; o += drawn(fl, 'stone', 1.5); let m = ''; for (let i = -10; i <= 10; i++) m += `M ${800 + i * 56} 410 L ${800 + i * 120} 620 `; for (const y of [432, 462, 504, 560]) m += `M 0 ${y} H 1600 `; o += line(m, 0.9, 0.4);
  // the long table with the rolls, a clerk writing
  o += c.put('clerk', () => F.seated({ arm: 'out', cloth: 'edge', head: 'bald' }), 1010, 540, 1.46, true) + drawn(rect(896, 478, 90, 10), 'roof', 1.6) + line('M 908 488 V 552 M 974 488 V 552', 5) + drawn('M 902 478 v -11 h 30 v 11 Z M 936 478 v -17 h 26 v 17 Z', 'marble', 1.4);
  const chest = (x: number, y: number, k: number): string => F.g(drawn(rect(-48, -44, 96, 44), 'roof', 1.8) + drawn('M -50 -44 C -48 -66 48 -66 50 -44 Z', 'roof', 1.8) + line('M -28 -60 V 0 M 28 -60 V 0', 4, 1, 'gold') + drawn(rect(-7, -44, 14, 15), 'gold', 1.4), `translate(${x} ${y}) scale(${k})`);
  o += chest(420, 520, 1.1) + chest(330, 566, 1.3) + chest(1180, 546, 1.2);
  o += c.mine('you', (own, d) => F.citizen({ arm: 'fold', cloth: 'toga', border: true, ...d, ...own }), 700, 572, 1.7); c.box(560, 200, 1040, 572);
  o += c.put('chief', () => F.citizen({ arm: 'out', cloth: 'toga2', beard: true, head: 'bald' }) + line('M 33 -72 V -54 M 33 -54 h 7 M 33 -60 h 6', 5) + line('M 33 -72 V -54 M 33 -54 h 7 M 33 -60 h 6 M 33 -72 a 3.6 3.6 0 1 0 .1 0', 2.8, 1, 'gold'), 822, 570, 1.6, true);
  o += c.put('cl2', () => F.citizen({ arm: 'carry', cloth: 'edge' }) + drawn(rect(4, -100, 26, 14), 'marble', 1.4), 560, 556, 1.5) + c.put('cl3', () => F.citizen({ arm: 'fold', cloth: 'hill' }), 1096, 552, 1.44, true);
  return o + kin(v, c, 1270, 592, 1.36);
}
/** The men, or the magistrates of a town, drawn up before the gate for the one who has been sent. */
function parade(v: StageView, c: Cast): string {
  const l = v.look, town = l.set === 'gate', r = series(37), men = F.romansOf(l.age, l.year);
  let o = sky(300, [420, 108, 46]) + cloud(820, 84, 300, 22) + hills(306, 60, 5, 'far', 0.4) + hills(318, 30, 12, 'hill', 0.4);
  if (l.dry) o += fill(rect(0, 306, W, 30), 'sand', ' opacity=".6"');
  else o += [80, 130, 1470, 1530, 1560].map((x) => fir(x, 330, 0.9 + (x % 3) * 0.1)).join('');
  o += wall(180, 372, 480, 96) + wall(940, 372, 480, 96) + tower(150, 380, 76, 160) + tower(1374, 380, 76, 160) + tower(610, 384, 84, 190) + tower(906, 384, 84, 190);
  o += drawn('M 694 384 V 196 H 906 V 384 H 872 V 300 C 868 238 732 238 728 300 V 384 Z', 'wall', 1.7) + hatch('M 694 384 V 196 H 906 V 384 H 872 V 300 C 868 238 732 238 728 300 V 384 Z', 'brick', 0.7) + fill('M 728 384 V 300 C 732 238 868 238 872 300 V 384 Z', 'hole');
  o += fill(rect(0, 378, W, H - 378), l.dry ? 'sand' : 'hill') + ground(378, l.dry ? 'stone' : 'hill', 4);
  if (town) {
    for (let i = 0; i < 26; i++) { const id = i % 5; o += c.put(`t${id}`, () => (id === 4 ? F.woman({ cloth: 'toga2' }) : F.citizen({ cloth: ['edge', 'toga2', 'hill', 'toga'][id], arm: id === 1 ? 'fold' : 'down' })), 210 + i * 46 + r() * 10, 420 + r() * 10, 0.84, i > 12); }
    [0, 1, 2, 3].forEach((i) => { o += c.put(`dec${i % 2}`, () => F.citizen({ border: true, arm: i % 2 ? 'fold' : 'out', beard: !(i % 2), head: i % 2 ? 'bald' : 'bare' }), 890 + i * 70, 556 + (i % 2) * 10, 1.48, true); });
    o += c.put('mule', () => F.horse('edge'), 1240, 560, 1.3, true) + drawn('M 1206 470 h 66 v 34 h -66 Z', 'marble', 1.6) + line('M 1212 480 h 50 M 1212 490 h 50', 1.2);
  } else {
    // two blocks of men, rank behind rank, with a lane between
    for (let row = 0; row < 4; row++) for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const k = 0.82 + row * 0.15, x = 800 + s * (row === 3 ? 330 + i * 62 : 150 + row * 44 + i * 56), y = 424 + row * 42; o += c.put(`m${row % men.length}`, () => F.warrior({ ...men[row % men.length], arm: 'stand', stride: 0.3 }), x, y, k, s > 0); }
    for (const [x, f] of [[640, F.eagle], [960, F.standard], [1010, F.banner], [590, F.banner]] as const) o += F.g(f(), `translate(${x} 480) scale(1.3)`) + c.put('sig', () => F.warrior({ ...men[0], shield: 'none', arm: 'none', stride: 0.3, helm: 'hair', cloak: 'leaf' }), x - 8, 480, 1.1);
    if (v.look.office === '') o += line('M 716 520 V 380', 5) + drawn('M 698 330 h 36 v 48 h -36 Z', 'gold', 1.8) + drawn('M 706 366 C 704 346 710 338 716 338 C 724 338 728 348 725 366 Z', 'skin', 1.4) + drawn('M 706 347 C 706 335 726 335 726 347 C 720 342 712 342 706 347 Z', 'leaf', 1.2) + c.put('img', () => F.warrior({ ...men[0], shield: 'none', arm: 'none', stride: 0.3 }), 708, 524, 1.22);
    o += c.put('cent', () => F.warrior({ ...men[0], helm: l.age === 'late' ? 'ridge' : 'crested', plume: 'red', shield: 'none', arm: 'stand', stride: 0.4, cloak: 'edge' }), 900, 560, 1.5, true);
  }
  c.box(560, 330, 1120, 590);
  o += town ? c.mine('you', (own, d) => F.citizen({ arm: 'out', border: true, cloth: 'toga', ...d, ...own }), 720, 586, 1.66) + c.put('scr', () => F.citizen({ arm: 'out', cloth: 'edge' }) + drawn(rect(22, -86, 9, 26), 'marble', 1.3), 630, 580, 1.5)
    : general(c, men[0], 780, 590, 1.66, 0.5);
  return o + (town ? crowdFront(c, 664, 1.5, 76, -20, 420, 3) + crowdFront(c, 664, 1.5, 76, 1240, W, 9) : '');
}
/** The war is won: their envoys come in under an oak hung with arms; or it is lost, and the army goes home past the graves. */
function warEnd(v: StageView, c: Cast): string {
  const l = v.look, won = l.set === 'trophy', men = F.romansOf(l.age, l.year), foes = F.foesOf(l.foe, l.age, l.year, l.folk), r = series(won ? 51 : 52), dry = !!l.dry;
  let o = won ? sky(308, [1090, 118, 54]) + cloud(300, 80, 300, 24) + cloud(700, 56, 200, 14) : sky(308, [250, 236, 44]) + cloud(420, 90, 420, 26) + cloud(1000, 70, 460, 28) + cloud(1400, 130, 300, 22);
  o += hills(312, 74, won ? 6 : 14, 'far', 0.4) + hills(326, 34, 21, 'hill', 0.5) + ground(324, dry ? 'stone' : 'hill', 7);
  if (!dry) o += [40, 96, 150, 1440, 1500, 1562].map((x) => fir(x, 344, 0.9 + (x % 4) * 0.08, !won)).join('');
  if (won) {
    // the oak, lopped and hung: helmet, coat, shields and spears
    o += line('M 800 470 C 798 400 802 320 800 176 M 800 262 L 728 214 M 800 256 L 872 206 M 800 330 L 852 300', 17) + line('M 800 470 C 798 400 802 320 800 176 M 800 262 L 728 214 M 800 256 L 872 206 M 800 330 L 852 300', 12, 1, 'roof');
    o += drawn('M 772 226 C 784 218 816 218 828 226 L 834 300 C 820 312 780 312 766 300 Z', 'stone', 1.8) + line('M 772 240 H 830 M 770 254 H 831 M 769 268 H 832 M 768 282 H 833', 1.3, 0.8) + drawn('M 780 196 C 778 170 824 170 822 196 L 828 204 H 774 Z', 'gold', 1.8) + line('M 800 176 V 158', 5, 1, 'red');
    const sh = foes[0].shield && foes[0].shield !== 'none' ? foes[0].shield : 'oval';
    o += F.g(F.shield(sh, foes[0].paint ?? 'leaf', foes[0].mark ?? 'glint', 0, 0), 'translate(724 246) rotate(-14) scale(1.5)') + F.g(F.shield(sh, foes[1 % foes.length].paint ?? 'roof', foes[1 % foes.length].mark ?? 'glint', 0, 0), 'translate(876 240) rotate(14) scale(1.5)') + line('M 700 330 L 760 160 M 900 330 L 842 158', 3.4);
    o += F.g(F.shield(sh, foes[2 % foes.length].paint ?? 'edge', foes[2 % foes.length].mark ?? 'glint', 0, 0), 'translate(764 452) rotate(24) scale(1.5)') + F.g(F.shield(sh, foes[0].paint ?? 'leaf', foes[0].mark ?? 'glint', 0, 0), 'translate(842 456) rotate(-20) scale(1.5)');
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) o += c.put(`m${row % men.length}`, () => F.warrior({ ...men[row % men.length], arm: 'stand', stride: 0.3 }), 620 - row * 30 - i * 60, 428 + row * 46, 0.94 + row * 0.16);
    o += F.g(F.eagle(), 'translate(566 500) scale(1.4)') + c.put('sig', () => F.warrior({ ...men[0], shield: 'none', arm: 'none', stride: 0.3, helm: 'hair', cloak: 'leaf' }), 556, 500, 1.2);
    // their people come in with their hair down and branches in their hands
    const env = (i: number): string => F.warrior({ ...foes[i % foes.length], shield: 'none', arm: 'none', stride: 0.5, helm: 'hair', beard: true, coat: 'none' }) + F.limb([[4, -72], [15, -78], [21, -92]], 4.4, 'skin') + line('M 21 -92 C 24 -104 22 -112 26 -122', 1.8) + line('M 23 -100 l 6 -4 M 23 -104 l -5 -5 M 24 -110 l 6 -4 M 24 -114 l -4 -5 M 25 -119 l 4 -4', 3, 1, 'leaf');
    for (let i = 0; i < 5; i++) o += c.put(`en${i % 3}`, () => env(i % 3), 1010 + i * 68, 560 + (i % 2) * 14, 1.46, true);
    for (let i = 0; i < 7; i++) o += c.put(`ew${i % 2}`, () => F.woman({ cloth: i % 2 ? 'edge' : 'hill', head: 'long' }), 1090 + i * 66, 470 + (i % 3) * 8, 1.06, true);
    c.box(690, 215, 1120, 590);
    return o + general(c, men[0], 720, 588, 1.7, 0.3) + c.put('leg', () => F.warrior({ ...men[0], helm: l.age === 'late' ? 'ridge' : 'crested', plume: 'red', shield: 'none', arm: 'stand', stride: 0.3 }), 640, 580, 1.54);
  }
  // graves with a helmet on a stake, and a column going away to the left, no standard upright
  o += blazeFar();
  for (let i = 0; i < 9; i++) { const x = 720 + i * 96 + r() * 20, y = 440 + (i % 3) * 34; o += drawn(`M ${n(x - 40)} ${n(y)} C ${n(x - 28)} ${n(y - 22)} ${n(x + 26)} ${n(y - 22)} ${n(x + 40)} ${n(y)} Z`, 'shade', 1.5) + line(`M ${n(x)} ${n(y - 12)} V ${n(y - 64)}`, 4) + drawn(`M ${n(x - 12)} ${n(y - 56)} C ${n(x - 13)} ${n(y - 78)} ${n(x + 13)} ${n(y - 78)} ${n(x + 12)} ${n(y - 56)} Z`, 'stone', 1.5); }
  for (let i = 0; i < 12; i++) o += c.put(`g${i % 3}`, () => F.warrior({ ...men[i % 3 % men.length], arm: 'none', shield: i % 3 ? 'none' : men[0].shield, helm: i % 3 === 1 ? 'hair' : men[0].helm, stride: 0.6, cloak: i % 3 === 2 ? 'edge' : undefined }), 40 + i * 56, 448 + (i % 2) * 8, 1.02, true);
  o += c.put('horse', () => F.horse('edge'), 470, 566, 1.46, true) + c.put('hurt', () => F.warrior({ ...men[0], helm: 'hair', shield: 'none', arm: 'none', stride: 0.5, cloak: 'edge' }) + line('M 12 -58 L 26 -2', 4, 1, 'roof'), 860, 574, 1.5, true) + c.put('help', () => F.warrior({ ...men[0], helm: 'hair', shield: 'none', arm: 'none', stride: 0.7 }), 910, 566, 1.46, true);
  o += F.g(F.eagle(), 'translate(330 560) rotate(-16) scale(1.35)') + c.put('sig', () => F.warrior({ ...men[0], shield: 'none', arm: 'none', stride: 0.6, helm: 'hair', cloak: 'edge' }), 330, 560, 1.42, true);
  c.box(440, 380, 1040, 596);
  return o + general(c, men[0], 640, 592, 1.68, 0.5, true);
}
/** smoke over the hills, a long way off */
const blazeFar = (): string => line('M 1180 318 C 1150 270 1214 244 1184 196 C 1166 160 1220 140 1206 96 M 1194 318 C 1222 274 1176 250 1212 206 C 1238 172 1204 146 1236 108 M 1330 322 C 1306 286 1352 262 1330 224 C 1316 196 1356 180 1346 146 M 1342 322 C 1362 290 1330 268 1358 232', 3, 0.8, 'smoke');

/** The road home on a wedding night: a flute, boys with torches, the bride in the veil the colour of flame between two of them,
 *  her people behind; and the door, hung with leaves, where he stands with fire and water (Catullus 61; Plutarch, Roman
 *  Questions 1 and 31). */
function wedding(v: StageView, c: Cast): string {
  const r = series(71), noble = v.look.rite !== 'plain';
  const fl = (x: number, y: number, k: number): string => `${shine(x, y - 12 * k, 15 * k, 34 * k)}${fill(`M ${n(x)} ${n(y)} c ${n(-9 * k)} ${n(-9 * k)} ${n(-3 * k)} ${n(-17 * k)} ${n(k)} ${n(-28 * k)} c ${n(4 * k)} ${n(10 * k)} ${n(10 * k)} ${n(17 * k)} ${n(-k)} ${n(28 * k)} Z`, 'sun')}`;
  let o = sky(330, [1420, 150, 34], true);
  for (const [x, y] of [[120, 60], [260, 120], [420, 48], [560, 96], [700, 40], [1080, 60], [1200, 150], [1480, 60], [1540, 140]]) o += line(`M ${x - 5} ${y} h 10 M ${x} ${y - 5} v 10`, 1.2, 0.8);
  const back = `${o}${paving(352)}`; o = '';
  // the street: houses shut, a lamp in a window here and there, people at the corners
  for (let x = -210; x < 940;) { const w = 74 + r() * 56, h = 96 + r() * 84, q = house(x + w * 0.3, 372, w, h, r); o += q.still + q.lamp; x += w * 1.16; }
  for (let x = 1330; x < 1860;) { const w = 80 + r() * 50, h = 100 + r() * 70, q = house(x + w * 0.3, 372, w, h, r); o += q.still + q.lamp; x += w * 1.16; }
  // his house: the door between two columns, open, the light behind it, and leaves over all of it
  o += drawn(rect(940, 122, 392, 344), 'wall', 1.9) + hatch(rect(940, 122, 392, 344), 'h1', 0.5) + drawn(poly([920, 124], [1136, 52], [1352, 124]), noble ? 'marble' : 'roof', 1.9) + drawn(rect(920, 122, 432, 16), 'marble', 1.6);
  o += drawn(rect(1062, 204, 148, 262), 'marble', 1.8) + fill(rect(1076, 218, 120, 248), 'sun') + hatch(rect(1076, 218, 120, 248), 'h1', 0.35) + drawn(poly([1076, 218], [1052, 232], [1052, 480], [1076, 466]), 'roof', 1.6) + drawn(poly([1196, 218], [1220, 232], [1220, 480], [1196, 466]), 'roof', 1.6);
  if (noble) o += column(988, 466, 44, 324) + column(1286, 466, 44, 324);
  o += drawn(rect(1040, 466, 192, 14), 'marble', 1.6) + drawn(rect(1020, 480, 232, 14), 'marble', 1.6);
  const swag = 'M 946 146 C 990 196 1036 196 1062 160 C 1096 206 1176 206 1210 160 C 1236 196 1284 196 1326 146';
  o += line(swag, 13) + line(swag, 9, 1, 'leaf'); for (const [x, y] of [[1004, 182], [1062, 160], [1100, 188], [1136, 195], [1172, 188], [1210, 160], [1268, 182]]) o += drawn(`M ${x - 6} ${y} a 6 6 0 1 0 12 0 a 6 6 0 1 0 -12 0 Z`, 'red', 1.1);
  // those who came out to look, and the guests behind the bride
  for (let i = -5; i < 26; i++) { const id = (i + 6) % 6; o += c.put(`w${id}`, () => (id > 3 ? F.woman({ cloth: id === 4 ? 'edge' : 'toga2', arm: id === 5 ? 'up' : 'fold' }) : F.citizen({ cloth: ['toga', 'edge', 'toga2', 'hill'][id], arm: id === 0 ? 'up' : id === 2 ? 'out' : 'down' })), 24 + i * 34 + r() * 12, 414 + r() * 10, 0.86); }
  for (let i = -4; i < 7; i++) o += c.put(`g${(i + 4) % 4}`, () => ((i + 4) % 4 === 1 ? F.woman({ cloth: 'toga2' }) : (i + 4) % 4 === 3 ? F.woman({ cloth: 'edge', arm: 'up' }) : F.citizen({ cloth: i % 4 ? 'edge' : 'toga', arm: i % 4 ? 'carry' : 'up' })), 40 + i * 58, 520 + ((i + 4) % 2) * 14, 1.3);
  const boy = (x: number, y: number, k: number, i: number): string => c.put(`b${i % 2}`, () => F.warrior({ helm: 'hair', shield: 'none', tunic: i % 2 ? 'toga2' : 'toga', arm: 'none', stride: 0.6 }), x, y, k) + line(`M ${n(x + 12 * k)} ${n(y - 58 * k)} L ${n(x + 22 * k)} ${n(y - 116 * k)}`, 5) + line(`M ${n(x + 12 * k)} ${n(y - 58 * k)} L ${n(x + 22 * k)} ${n(y - 116 * k)}`, 2.8, 1, 'roof') + fl(x + 22 * k, y - 114 * k, 0.95 * k);
  o += boy(456, 548, 1.18, 0) + c.put('mum', () => F.woman({ cloth: 'edge', head: 'veil', arm: 'out' }), 540, 566, 1.5) + boy(604, 572, 1.2, 1);
  // the veil falls to her knees over the white gown, and a boy leads her on either side
  o += c.must('bride', () => F.woman({ cloth: 'marble', head: 'long', arm: 'out' }) + drawn('M -4 -104 C 5 -106 10 -99 9 -92 C 5 -96 1 -94 0 -88 C 0 -80 4 -76 3 -68 C 2 -56 6 -44 5 -30 C -4 -26 -14 -26 -19 -31 C -16 -48 -14 -62 -12 -76 C -12 -90 -12 -101 -4 -104 Z', 'sun', 1.5) + line('M -6 -98 C -10 -82 -11 -58 -14 -36 M -1 -88 C -4 -70 -4 -50 -5 -31', 1, 0.7) + line('M -4 -101 C 2 -103 7 -100 9 -95', 3, 1, 'leaf'), 706, 590, 1.72);
  o += boy(782, 596, 1.24, 1) + c.put('pipe', () => F.citizen({ arm: 'pipe', cloth: 'toga2' }), 860, 566, 1.46) + boy(916, 556, 1.14, 0);
  // he stands on the step, with a brand in one hand and a bowl at his feet
  o += c.mine('you', (own, d) => F.citizen({ arm: 'out', cloth: 'toga', border: noble, ...d, ...own }), 1120, 492, 1.66, true) + line('M 1068 374 L 1060 330', 5) + line('M 1068 374 L 1060 330', 2.8, 1, 'roof') + fl(1060, 332, 1.1);
  o += drawn('M 1032 478 C 1034 500 1070 500 1072 478 Z', 'gold', 1.6) + fill('M 1036 478 H 1068 L 1064 483 H 1040 Z', 'far');
  if (v.look.mother) o += c.put('mother', () => F.woman({ cloth: 'hill', head: 'veil' }), 1196, 480, 1.5, true);
  o += c.put('fr', () => F.citizen({ arm: 'up', cloth: 'edge' }), 1290, 566, 1.5, true) + c.put('fr2', () => F.citizen({ arm: 'up', cloth: 'toga' }), 1360, 578, 1.54, true) + c.put('fr3', () => F.woman({ cloth: 'toga2', arm: 'up' }), 1436, 572, 1.5, true) + c.put('fr', () => F.citizen({ arm: 'up', cloth: 'edge' }), 1512, 580, 1.54, true) + c.put('fr2', () => F.citizen({ arm: 'up', cloth: 'toga' }), 1590, 570, 1.5, true);
  // drawn a little smaller than the other plates, so the gable and the feet are both in the picture
  return back + F.g(o, 'translate(112 46) scale(0.86)') + crowdFront(c, 664, 1.5, 74, -20, 380, 3) + crowdFront(c, 664, 1.5, 74, 1250, W, 9);
}

/** The plate for a count or a great day, or nothing if the scene has one of the older plates. */
export function momentPlate(v: StageView, c: Cast): string | undefined {
  if (v.kind === 'election' && v.poll) return v.poll.phase === 'count' ? count(v, c) : ending(v, c);
  if (v.kind === 'throne') return thronePlate(v, c);
  if (v.kind !== 'honour') return undefined;
  const set = v.look.set;
  return set === 'packing' ? packing(v, c) : set === 'lastdinner' ? lastDinner(v, c) : set === 'gateout' || set === 'gatein' ? exileGate(v, c) : set === 'rogus' ? rogus(v, c) : set === 'field' ? thronePlate(v, c) : set === 'toga' ? togaHall(v, c) : set === 'garret' ? togaRoom(v, c) : set === 'wedding' ? wedding(v, c) : set === 'capitol' ? capitol(v, c) : set === 'treasury' ? treasury(v, c) : set === 'parade' || set === 'gate' ? parade(v, c) : set === 'trophy' || set === 'retreat' ? warEnd(v, c) : set === 'forum' ? tribunal(v, c) : undefined;
}
