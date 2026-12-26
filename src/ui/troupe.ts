// The people and the things that ui/castWords.ts finds in a scene, drawn for the tall plate of its place (ui/placeTall.ts)
// where the place's own company would stand. Pure strings, no chance in them.
import * as F from './stageFigures';
import { kid, basket, fire, jar, sack } from './placeMore';
import { drawn, fill, line } from './titleScene';
import type { ThingKind, WhoKind } from './castWords';

/** what a place lends its company: the hand that sets a figure on the sheet, and the look of its age */
export interface Stagehand { set: (d: string, x: number, y: number, k: number, flip?: boolean) => string; at: (y: number) => number; look: (dy?: number, beard?: boolean) => string; bearded: boolean; soldiers: F.Look[]; christian: boolean }
type Spot = [x: number, y: number, flip: boolean];

const staff = (x = 26): string => line(`M ${x} -84 L ${x + 3} 0`, 4) + line(`M ${x} -84 L ${x + 3} 0`, 2, 1, 'roof');
const club = (): string => line('M 12 -58 L 30 -96', 7) + line('M 12 -58 L 30 -96', 4, 1, 'roof') + line('M 12 -58 h .1', 6, 1, 'skin');
export function person(h: Stagehand, k: WhoKind, [x, y, flip]: Spot, n = 0): string {
  const z = h.at(y), put = (d: string, f = 1): string => h.set(d, x, y, z * f, flip), b = h.bearded;
  switch (k) {
    case 'woman': return put(F.woman({ cloth: ['red', 'toga2', 'edge'][n % 3], arm: n % 2 ? 'fold' : 'out', head: n % 2 ? 'veil' : 'hair' }) + h.look(), 0.95);
    case 'vestal': return put(F.woman({ cloth: 'toga', arm: 'fold', head: 'veil' }) + h.look(), 0.95); // all in white
    case 'girl': return put(F.woman({ cloth: 'toga2', arm: 'fold', head: 'hair' }) + h.look(), 0.78);
    case 'crone': return put(F.woman({ cloth: 'edge', arm: 'out', head: 'veil' }) + staff(28) + h.look(), 0.88);
    case 'old': return put(F.citizen({ cloth: 'toga2', arm: 'out', head: 'bald', beard: b }) + staff(32) + h.look(0, b), 0.96);
    case 'senator': return put(F.citizen({ border: true, arm: 'out', beard: b }) + h.look(0, b));
    case 'greek': return put(F.citizen({ cloth: 'edge', arm: 'fold', beard: true }) + h.look(0, true));
    case 'boy': return h.set(kid(0, 0, 1, n % 2 ? 'edge' : 'toga2', false, 'out'), x, y, z, flip);
    case 'hand': return put(F.warrior({ helm: 'hair', shield: 'none', tunic: ['edge', 'toga2', 'roof'][n % 3], arm: 'none', stride: 0.6 }) + h.look());
    case 'beggar': return put(F.warrior({ helm: 'hair', shield: 'none', tunic: 'near', arm: 'none', stride: 0.4, beard: true }) + h.look(0, true), 0.96);
    case 'soldier': return put(F.warrior({ ...h.soldiers[n % 2], arm: 'stand', stride: 0.4 }));
    case 'officer': return put(F.warrior({ ...h.soldiers[2 % h.soldiers.length], helm: 'crested', shield: 'none', arm: 'none', cloak: 'red', stride: 0.5 }));
    case 'priest': return put(F.citizen({ cloth: h.christian ? 'edge' : 'toga', arm: 'up', head: 'covered', beard: b || h.christian }) + h.look(0, b || h.christian));
    case 'foreigner': return put(F.warrior({ helm: 'long', shield: 'none', tunic: 'leaf', trousers: 'toga2', arm: 'none', cloak: 'near', beard: true, stride: 0.5 }) + h.look(0, true));
    case 'gang': return [[x + (flip ? 44 : -44), y - 46, 0], [x + (flip ? -58 : 58), y - 26, 1], [x, y + 8, 2]].map(([gx, gy, i]) => h.set(F.warrior({ helm: i === 1 ? 'bald' : 'hair', shield: 'none', tunic: ['near', 'roof', 'edge'][i], arm: 'none', stride: 0.9, beard: i !== 1 }) + club() + h.look(0, i !== 1), gx, gy, h.at(gy), flip)).join('');
    case 'crowd': return '';
    default: return put(F.citizen({ cloth: n % 2 ? 'edge' : 'toga2', arm: n % 2 ? 'fold' : 'out', beard: b }) + h.look(0, b));
  }
}
/** a dog lying down with its head up, grey in the muzzle */
const dog = (): string => drawn('M -40 0 C -46 -14 -34 -24 -18 -24 H 8 C 12 -32 18 -38 26 -40 L 28 -46 L 34 -40 C 42 -39 50 -34 52 -29 C 48 -25 42 -24 36 -24 C 34 -14 30 -8 28 -4 L 44 -3 V 1 H -40 Z', 'near', 1.6) + drawn('M 44 -36 C 49 -34 52 -31 52 -29 C 48 -25 42 -25 40 -26 Z', 'stone', 1) + fill('M 35 -35 h 2.6 v 2.4 h -2.6 Z', 'glint') + line('M -39 -4 C -52 -2 -58 -8 -62 -4', 4) + line('M -20 -2 C -26 -12 -14 -20 -6 -16', 1.2, 0.8, 'edge') + line('M 20 -26 L 30 -22', 3, 1, 'red');
const goose = (): string => drawn('M -20 -18 C -28 -24 -26 -32 -20 -28 C -8 -22 6 -22 10 -30 C 12 -40 8 -50 14 -54 C 20 -56 22 -50 21 -48 L 30 -46 L 20 -44 C 18 -36 22 -26 16 -18 C 8 -8 -12 -8 -20 -18 Z', 'toga', 1.4) + line('M -2 -10 V 0 M 6 -10 V 0 M -4 0 h 6 M 4 0 h 6', 1.8, 1, 'sun') + line('M -10 -22 C -4 -16 6 -16 10 -20', 1, 0.8);
/** a raven's sort of bird, on the ground */
const bird = (): string => line('M -2 -8 V 0 M 4 -8 V 0 M -5 0 h 5 M 2 0 h 6', 1.6, 1, 'gold') + drawn('M -30 -6 L -14 -16 C -8 -26 4 -28 10 -30 C 11 -39 22 -40 24 -32 L 32 -29 L 23 -27 C 22 -14 12 -7 0 -7 C -8 -7 -14 -9 -18 -9 Z', 'near', 1.4) + line('M -12 -15 C -4 -18 4 -17 10 -12', 1.1, 0.7, 'edge') + fill('M 18 -34 a 1.3 1.3 0 1 0 .1 0 Z', 'glint');
const hen = (): string => line('M -2 -8 V 0 M 3 -8 V 0 M -5 0 h 4 M 1 0 h 5', 1.4, 1, 'sun') + drawn('M -14 -16 C -20 -20 -18 -28 -14 -26 C -8 -20 2 -20 6 -24 C 6 -30 12 -32 14 -27 L 19 -25 L 14 -23 C 14 -14 8 -8 0 -8 C -8 -8 -13 -11 -14 -16 Z', 'edge', 1.3) + drawn('M 9 -30 q 2 -4 4 -1 q 2 -3 3 1 Z', 'red', 0.8);
const goat = (): string => line('M -20 -20 L -22 0 M -14 -18 L -13 0 M 10 -18 L 9 0 M 16 -20 L 18 0', 4.4) + line('M -20 -20 L -22 -1 M -14 -18 L -13 -1 M 10 -18 L 9 -1 M 16 -20 L 18 -1', 2.2, 1, 'toga2') + drawn('M -26 -36 L -31 -42 L -24 -40 C -12 -42 4 -42 14 -42 C 18 -48 20 -54 26 -57 C 32 -57 38 -50 41 -46 C 40 -42 34 -42 30 -42 C 28 -34 24 -26 18 -20 C 6 -15 -8 -15 -20 -18 C -26 -24 -28 -30 -26 -36 Z', 'toga2', 1.5) + line('M 26 -57 C 24 -66 16 -70 10 -68 M 29 -57 C 29 -66 22 -72 16 -72', 2.6) + drawn('M 23 -54 C 17 -56 13 -53 12 -50 C 17 -49 21 -50 23 -54 Z', 'edge', 1) + line('M 34 -42 L 32 -33 M 36 -42 L 35 -35', 1.8, 0.9) + fill('M 31 -51 a 1.3 1.3 0 1 0 .1 0 Z', 'ink');
/** a wolf on its feet, head low and turned to you */
const wolf = (): string => line('M -22 -24 L -27 -12 L -23 0 M 18 -24 L 21 -12 L 19 0', 5.4) + line('M -22 -24 L -27 -12 L -23 -1 M 18 -24 L 21 -12 L 19 -1', 3, 1, 'near') + drawn('M -30 -36 C -38 -34 -44 -24 -46 -10 C -40 -14 -34 -22 -28 -26 Z', 'near', 1.3)
  + drawn('M -32 -34 C -30 -41 -18 -42 -6 -41 C 6 -41 14 -45 22 -49 L 24 -57 L 29 -51 L 34 -56 L 36 -49 C 41 -46 48 -42 53 -39 C 53 -36 50 -34 46 -34 C 40 -33 36 -32 33 -29 C 30 -22 24 -18 17 -19 C 6 -22 -8 -25 -18 -21 C -25 -18 -32 -24 -32 -34 Z', 'edge', 1.6)
  + line('M -14 -22 L -17 -11 L -13 0 M 12 -20 L 11 -10 L 13 0', 5.6) + line('M -14 -22 L -17 -11 L -13 -1 M 12 -20 L 11 -10 L 13 -1', 3.2, 1, 'edge') + line('M -26 -36 C -14 -38 0 -38 14 -42 M 22 -44 C 20 -38 22 -32 26 -28 M 4 -34 L 1 -28 M -4 -34 L -7 -28 M 12 -34 L 10 -28', 1.1, 0.7) + fill('M 36 -43.6 a 1.6 1.6 0 1 0 .1 0 Z', 'glint') + fill('M 50 -39 h 3.4 v 2.6 h -3.4 Z', 'line');
/** a two-wheeled cart with its load, resting on its shafts */
const cart = (): string => line('M 30 -26 L 84 -4', 5.4) + line('M 30 -26 L 84 -4', 3, 1, 'roof') + drawn('M -48 -50 c 2 -16 18 -20 26 -8 c 8 -14 24 -10 26 0 c 10 -8 22 -2 24 8 Z', 'toga2', 1.4) + drawn('M -62 -52 H 38 L 32 -22 H -56 Z', 'roof', 1.7) + line('M -59 -42 H 36 M -57 -32 H 34 M -28 -52 V -22 M 6 -52 V -22', 1.1, 0.8) + drawn('M -12 -40 a 20 20 0 1 0 .1 0 Z', 'edge', 2) + fill('M -12 -35 a 15 15 0 1 0 .1 0 Z', 'hole', ' opacity=".55"') + line('M -12 -39 V -1 M -31 -20 H 7 M -25 -34 L 1 -7 M 1 -34 L -25 -7', 2.4, 1, 'roof') + drawn('M -12 -24 a 4 4 0 1 0 .1 0 Z', 'roof', 1.2);
export function object(h: Stagehand, k: ThingKind, [x, y, flip]: Spot): string {
  const p = (d: string, s: number): string => h.set(d, x, y, s, flip);
  switch (k) {
    case 'dog': return p(dog(), 1.7);
    case 'wolf': return p(wolf(), 2);
    case 'puppy': return p(dog(), 1.05);
    case 'goose': return p(goose(), 1.7);
    case 'bird': return p(bird(), 1.7);
    case 'hen': return p(hen(), 1.8);
    case 'goat': return p(goat(), 1.9);
    case 'cart': return p(cart(), 1.7);
    case 'knife': return p(line('M -20 -3 L 6 -8', 5.4) + line('M -20 -3 L 6 -8', 2.8, 1, 'marble') + line('M 6 -8 L 20 -10.5', 6) + line('M 6 -8 L 20 -10.5', 3.4, 1, 'roof'), 1.6);
    case 'fire': return fire(x, y - 4, 1.5);
    case 'horse': return h.set(F.standingHorse('roof'), x, y - 62, 1.42, flip); // a beast stands behind the people, on its own feet
    case 'mule': return h.set(F.standingHorse('edge'), x, y - 62, 1.24, flip);
    case 'ox': return h.set(F.ox(), x - 10, y - 58, 1.5, flip);
    case 'letter': return p(drawn('M -22 0 L -16 -22 H 18 L 24 0 Z', 'gold', 1.4) + drawn('M -16 -3 L -12 -19 H 14 L 18 -3 Z', 'toga', 1) + line('M -9 -14 H 11 M -10 -9 H 13', 1, 0.8) + fill('M 1 -2 a 5 5 0 1 0 .1 0 Z', 'red'), 1.5);
    case 'scroll': return p(drawn('M -18 0 V -32 C -18 -39 18 -39 18 -32 V 0 Z', 'roof', 1.5) + drawn('M -10 -34 v -12 h 6 v 12 M 0 -34 v -17 h 6 v 17 M 9 -34 v -10 h 5 v 10', 'toga', 1.2) + line('M -18 -22 C -6 -17 6 -17 18 -22', 1.4, 0.8, 'gold'), 1.5);
    case 'basket': return p(basket(0, 0, 1, 'gold'), 1.8);
    case 'jar': return p(jar(-12, 0, 1) + jar(12, 2, 1, 'edge'), 1.6);
    case 'sack': return p(sack(-14, 0, 1) + sack(14, 2, 1, 'edge'), 1.6);
    case 'chest': return p(drawn('M -34 0 V -30 H 34 V 0 Z', 'roof', 1.6) + drawn('M -34 -30 C -34 -44 34 -44 34 -30 Z', 'roof', 1.5) + drawn('M -26 -32 C -20 -40 18 -41 26 -32 Z', 'gold', 1.1) + line('M -20 -30 V 0 M 20 -30 V 0', 3, 1, 'gold') + drawn('M -5 -24 h 10 v 10 h -10 Z', 'gold', 1.1), 1.4);
    case 'sword': return p(line('M -30 -4 L 24 -12', 6) + line('M -30 -4 L 24 -12', 3.4, 1, 'marble') + line('M 24 -18 L 26 -6 M 26 -12 L 38 -14', 4, 1, 'gold'), 1.7);
    case 'bier': return h.set(F.bier({}), x, y - 6, 1.6, flip);
    case 'baby': return p(drawn('M -30 0 C -36 -20 -22 -28 -8 -28 H 18 C 32 -28 34 -4 26 0 Z', 'roof', 1.5) + drawn('M -22 -10 C -24 -26 -8 -34 6 -32 C 24 -30 28 -14 22 -8 Z', 'toga', 1.4) + drawn('M -16 -30 a 8 8 0 1 0 .1 0 Z', 'skin', 1.2) + line('M -6 -30 L 0 -10 M 6 -32 L 12 -10', 1, 0.8), 1.6);
  }
}
