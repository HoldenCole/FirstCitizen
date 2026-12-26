// The people, beasts and gear of the stage (ui/stageArt.ts), each drawn once at a hundred units to a man's height, feet at
// 0,0 and facing right, in the title plate's line and hatching. A picture places them with <use>, so an army is one man
// drawn once. Colours are the plate's own (styles.css --ts-…), so both themes come of themselves.
import { drawn, hatch, line, n, rect, series, type Pt } from './titleScene';
import type { FoeLook } from '../engine/stage';
import type { Folk } from '../engine/stageField';

/** an arm or a leg: a thick stroke with an inked edge */
const limb = (pts: Pt[], w: number, c: string, ink = 1.6): string => {
  const d = `M ${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join(' L ')}`;
  return line(d, w + ink * 2) + line(d, w, 1, c);
};
const g = (body: string, t = ''): string => `<g${t ? ` transform="${t}"` : ''}>${body}</g>`;

export type Helm = 'monte' | 'imperial' | 'crested' | 'ridge' | 'hair' | 'long' | 'cap' | 'pointed' | 'felt' | 'bronze' | 'bare' | 'veil' | 'laurel' | 'covered' | 'diadem' | 'bald' | 'knot' | 'bashlyk' | 'spangen' | 'tiara';
type Shield = 'scutum' | 'tile' | 'round' | 'oval' | 'hexa' | 'small' | 'none';
export interface Look {
  helm: Helm; shield: Shield; paint?: string; mark?: string;
  tunic?: string; coat?: 'mail' | 'scale' | 'plate' | 'none'; cloak?: string; trousers?: string; beard?: boolean; boots?: string;
  own?: Own;
  arm?: 'sword' | 'spear' | 'pike' | 'throw' | 'falx' | 'axe' | 'stand' | 'none' | 'bow' | 'bowdown' | 'pikeup'; shieldNear?: boolean; plume?: string; stride?: number;
}

/** The hair and beard of one man, as his portrait has them (ui/looks.ts HAIRS, BEARDS), cut from the side. */
export interface Own { hair: string; beard: string; /** how he stands after what he chose, over what the scene asked of him */ pose?: Drape['arm'] }
const NAPE = 'L -1 -86 Z';
const OWN_HAIR: Record<string, () => string> = {
  crop: () => drawn('M -5.2 -85 C -8 -92 -5.6 -100.4 1 -100.6 C 5.6 -100.6 7.4 -97.6 6.8 -95 C 3 -96.4 0.6 -93.6 -0.4 -90.6 L -1.2 -87 Z', 'hair', 1.1),
  curls: () => drawn('M -5.4 -84 C -8.6 -84.6 -9.4 -88 -7.6 -89.8 C -10.4 -91.6 -9.6 -95.4 -7 -96 C -7.8 -99.6 -4.2 -102 -1.6 -100.8 C -0.4 -104 4 -103.8 4.8 -101 C 8 -101.8 10 -98 8 -95.6 C 6.4 -93.4 4 -95.2 2.6 -94 C 1 -93.4 1 -90.6 -0.6 -89.8 L -1 -86 Z', 'hair', 1.2) + line('M -5.6 -91 a 2 2 0 1 1 1.4 2.6 M -3.4 -97 a 2 2 0 1 1 2.6 1.4 M 3 -99 a 1.9 1.9 0 1 1 1.8 2.4', 0.9, 0.9, 'hairline'),
  fringe: () => drawn(`M -5.8 -84 C -9.4 -92 -6 -101.4 1 -101.4 C 6.6 -101.4 9.4 -97 8.4 -92.6 L 6 -94 L 5 -92.4 L 3 -94.2 L 1.6 -92.4 C 0.6 -92 0 -90 -0.4 -88.6 ${NAPE}`, 'hair', 1.2) + line('M -5 -90 C -4 -96 0 -99 6.6 -95 M -3 -88.6 C -2 -93.4 1 -96.4 4 -94.6', 0.8, 0.9, 'hairline'),
  locks: () => drawn('M -5 -80.5 C -11 -84 -11.4 -92 -8.6 -97 C -6.4 -102.6 -1 -104.4 3 -103.2 C 8 -103 10 -98 8 -94 C 5.6 -96.4 3.4 -95 2.2 -93 C 0.6 -91 0.8 -88 -0.8 -84.4 C -1.8 -82 -3 -80.4 -5 -80.5 Z', 'hair', 1.3) + line('M -8 -88 C -8.6 -94 -5 -99.4 0 -101 M -5.4 -84 C -6 -91 -3 -97 3.4 -99.4 M -3 -84 C -3 -89.6 -1 -94.6 3.4 -96.8', 0.9, 0.9, 'hairline'),
  swept: () => drawn('M -5 -83 C -12 -85 -12.6 -93 -8.4 -98 C -4.6 -102.6 2.6 -103.4 7.2 -98.4 C 4.4 -98.6 2.4 -96.6 1 -94 C 0.2 -92 0 -90 -1 -86 Z', 'hair', 1.3) + line('M 5.4 -99.2 C 0 -100.2 -6 -96.6 -9.4 -90 M 2.4 -96.4 C -2.4 -96.4 -6 -92 -7.6 -86.4', 0.9, 0.9, 'hairline'),
  long: () => drawn('M -5 -74 C -13 -77 -13.6 -90 -9.6 -97 C -6.6 -103 3 -105 7.4 -99.4 C 8.8 -97.4 8 -95 7 -94 C 3.6 -96 1.4 -93 0.4 -89 C 0 -83 -1.4 -77 -5 -74 Z', 'hair', 1.3) + line('M -10 -86 C -10.4 -93.6 -6 -99.4 1 -101 M -7 -79 C -8.4 -88 -4.6 -95.4 2.4 -98', 0.9, 0.9, 'hairline'),
  receding: () => drawn('M -5 -84 C -9.2 -90 -8.4 -98.4 -3 -100.6 C -1.6 -101 -0.6 -99.6 -1.4 -98 C -2.6 -95.4 -1 -93.4 -0.6 -90.6 L -1.4 -86.4 Z', 'hair', 1.2) + line('M -6.6 -89 C -7 -93.6 -5 -97 -2.6 -98.4', 0.8, 0.9, 'hairline') + line('M 3.6 -97.4 h 2.2', 0.8, 0.6),
  bald: () => drawn('M -4.6 -83.6 C -8.6 -86 -8.8 -91.4 -6.4 -94.4 C -4.6 -94.6 -3 -92.8 -1.4 -91.6 L -1.2 -86.6 Z', 'hair', 1.1) + line('M 0 -98.6 C 1.6 -99.4 3 -99.2 4.2 -98.2', 0.9, 0.7),
  none: () => line('M -4.4 -90 C -5 -94 -3 -97 0 -98', 0.8, 0.4),
};
const OWN_BEARD: Record<string, () => string> = {
  stubble: () => line('M 6 -84.4 h .1 M 4 -82.6 h .1 M 1.6 -82 h .1 M -1 -82.6 h .1 M 5.2 -86 h .1 M 2.8 -84.2 h .1 M 0.2 -84.4 h .1 M -2.4 -85 h .1', 1.5, 0.75, 'beard'),
  short: () => drawn('M 7.2 -86.2 C 7.8 -82 5.4 -79.4 1.8 -79.8 C -1.6 -80.2 -3.6 -83 -3.8 -88 C -0.4 -84.4 3.6 -85 7.2 -86.2 Z', 'beard', 1),
  full: () => drawn('M 7.4 -86.6 C 9 -80 6 -74.4 2 -74.8 C -2.6 -75.4 -4.6 -81.4 -4.2 -88.4 C -0.2 -84 4 -85 7.4 -86.6 Z', 'beard', 1.1) + line('M 4.6 -83 C 5 -80 4.4 -78 3.4 -76.6 M 1 -83 C 1 -80 0.6 -78 0 -77', 0.8, 0.9, 'hairline'),
  long: () => drawn('M 7.4 -86.6 C 9.6 -79 9 -70 4.4 -66.4 C -1 -69 -5 -78.6 -4.2 -88.4 C -0.2 -84 4 -85 7.4 -86.6 Z', 'beard', 1.1) + line('M 4.8 -83 C 6 -77 5.6 -72 4.2 -68.6 M 1 -83 C 0.8 -77 1.6 -73 3 -70', 0.8, 0.9, 'hairline'),
};
const BARE = new Set<Helm>(['bare', 'hair', 'long', 'laurel', 'diadem', 'bald']);

function head(k: Helm, beard: boolean, plume: string, own?: Own): string {
  if (own) {
    const chinOwn = OWN_BEARD[own.beard]?.() ?? '';
    if (!BARE.has(k)) return head(k, false, plume) + chinOwn;
    let o = limb([[0, -77], [0, -83]], 5.4, 'skin') + drawn('M -5 -92 C -5 -99 5 -100 6.5 -94 L 6.8 -91.5 L 9.2 -88.6 L 7 -87.6 L 7 -84 C 6 -81.6 2 -81 -1 -82 L -4 -86 Z', 'skin', 1.3) + line('M 4.3 -91 h 2', 1.1) + (OWN_HAIR[own.hair] ?? OWN_HAIR.crop)();
    if (k === 'laurel') o += line('M -6 -92 C -3 -98 3 -99 8 -96', 2.6, 1, 'leaf') + line('M -5 -94 l -2 -3 M -1 -96.5 l -1 -3 M 3 -97.5 l 1 -3', 1.4, 1, 'leaf');
    if (k === 'diadem') o += line('M -6.5 -93 C -3 -98 3 -99 8 -96', 2, 1, 'glint') + line('M -6 -92 l -6 7 M -6 -92 l -8 4', 1.4, 1, 'glint');
    return o + chinOwn;
  }
  const face = 'M -5 -92 C -5 -99 5 -100 6.5 -94 L 6.8 -91.5 L 9.2 -88.6 L 7 -87.6 L 7 -84 C 6 -81.6 2 -81 -1 -82 L -4 -86 Z';
  let o = limb([[0, -77], [0, -83]], 5.4, 'skin') + drawn(face, 'skin', 1.3);
  const eye = line('M 4.3 -91 h 2', 1.1);
  const chin = beard ? drawn('M 7.2 -86.5 C 8 -80 5 -76 2 -76.5 C -2 -77 -4 -82 -4 -88 C 0 -84 4 -85 7.2 -86.5 Z', 'hair', 1) : '';
  const hair = 'M -5.6 -84 C -9 -92 -6 -101 1 -101 C 6 -101 8 -97 7 -94.5 C 3 -96 1 -93 0 -90 L -1 -86 Z';
  switch (k) {
    case 'monte': o += eye + drawn('M -8 -90 C -8 -101 -1 -105 1 -105 C 4 -105 8.5 -100 8.5 -93 L 3 -92.5 L -8 -90 Z', 'stone', 1.4) + drawn('M -1 -92 L 4 -92 L 4 -84 L 0 -82 Z', 'stone', 1) + line('M 0 -105 C -2 -114 0 -120 2 -122 M 1 -105 C 3 -114 5 -118 8 -121 M -1 -105 C -5 -112 -6 -117 -5 -121', 2.2, 1, 'near'); break;
    case 'imperial': case 'crested':
      o += eye + drawn('M -12 -86 L -7 -90 C -8 -100 -3 -104 1 -104 C 6 -104 9 -99 9 -94.5 L 10.5 -93 L 3 -92.5 L -4 -89 L -10 -83 Z', 'stone', 1.4) + drawn('M -1 -92 L 4 -92 L 5 -83 L 0 -82 Z', 'stone', 1) + line('M -6 -96 C 0 -98 4 -98 8.5 -96', 0.9);
      if (k === 'crested') o += drawn('M -13 -92 C -14 -108 -4 -115 5 -112 C 11 -110 12 -105 11 -101 C 7 -106 1 -107 -3 -104 C -7 -101 -8 -96 -8 -91 Z', plume, 1.3) + line('M -11 -96 L -7 -96 M -10 -102 L -6 -100 M -6 -108 L -3 -104 M 1 -111 L 2 -106 M 7 -110 L 6 -106', 0.8, 0.7);
      break;
    case 'ridge': o += eye + drawn('M -9 -84 L -7 -90 C -8 -101 -2 -105 1 -105 C 5 -105 9 -100 9 -93 L 3 -92.5 L -3 -88 L -4 -83 Z', 'marble', 1.4) + drawn('M -1 -92 L 4.5 -92 L 5 -83 L 0 -81 Z', 'marble', 1) + line('M -8 -94 C -3 -99 4 -101 8.5 -96', 1.4) + line('M -7 -98 C -3 -107 4 -107 7 -101', 2.6); break;
    case 'bronze': o += eye + drawn('M -11 -84 L -7 -91 C -8 -101 -2 -105 2 -104 C 6 -103 9 -99 11 -94 L 3 -92.5 L -4 -87 Z', 'roof', 1.4) + drawn('M -1 -92 L 4 -92 L 5 -83 L 0 -82 Z', 'roof', 1) + drawn(`M -14 -90 C -16 -108 -4 -118 9 -110 C 4 -108 0 -106 -3 -103 C -7 -100 -8 -95 -9 -88 Z`, plume, 1.2); break;
    case 'pointed': o += eye + drawn('M -7 -88 L -7 -94 L 2 -114 L 9 -94 L 8 -92 L -4 -90 Z', 'stone', 1.4) + line('M -4 -96 L 2 -112 L 5 -95', 0.8) + drawn('M -7 -92 C -9 -84 -10 -80 -11 -76 L -3 -78 L -3 -90 Z', 'shade', 1); break;
    // the knot over the ear that the Suebi wore (Tacitus, Germania 38)
    case 'knot': o += eye + chin + drawn('M -5.6 -84 C -10 -93 -6 -102 1 -102 C 6 -102 8.5 -98 7 -94.5 C 3 -96 1 -93 0 -90 L -1 -85 Z', 'hair', 1.3) + drawn('M -6 -99 C -12 -100 -13 -92 -8 -91 C -4 -91 -3 -97 -6 -99 Z', 'hair', 1.2) + line('M -10 -97 C -7 -97 -7 -93 -9 -93 M -3 -99 C 0 -100 4 -99 6 -97', 0.9, 0.8, 'hairline'); return o;
    // the soft cap with long flaps of the Parthians and the riders of the steppe
    case 'bashlyk': o += eye + chin + drawn('M 7.6 -95 C 8 -104 2 -109 -3 -108 C -9 -108 -9 -101 -9 -94 L -13 -76 L -5 -74 L -2 -86 L 0 -92 Z', 'roof', 1.4) + line('M -8 -99 C -4 -97 3 -96 7.6 -97 M -9 -92 L -10 -79', 1, 0.8); return o;
    // a helmet of plates in a frame, as the Goths and the Franks came to wear
    case 'spangen': o += eye + chin + drawn('M -7.5 -89 C -8.5 -98 -4 -107 1.5 -112 C 6 -107 9.5 -99 8.5 -93 L 3 -92.5 L -7.5 -89 Z', 'stone', 1.4) + line('M 1.5 -111 C 0 -104 0 -98 1 -93 M -7 -93 C -2 -96 4 -97 8.6 -95', 1.6) + drawn('M -1 -92 L 4 -92 L 4 -84 L 0 -82 Z', 'stone', 1); return o;
    case 'tiara': o += eye + chin + drawn('M -8 -90 L -7 -109 C -3 -112 4 -111 7 -107 L 8 -94 L 0 -93 Z', 'toga2', 1.4) + line('M -7.6 -97 L 7.8 -98', 1.6, 1, 'red') + drawn('M -8 -92 L -12 -78 L -4 -78 L -2 -90 Z', 'toga2', 1); return o;
    case 'felt': o += eye + chin + drawn('M -7 -88 C -9 -98 -3 -105 3 -106 C 6 -111 11 -110 11 -106 C 11 -103 8 -103 8 -100 L 8 -95 L -5 -90 Z', 'toga2', 1.4); return o;
    case 'cap': o += eye + drawn('M -7 -87 C -9 -100 -1 -104 3 -103 C 7 -102 9 -98 8 -94 L -3 -92 Z', 'edge', 1.3); break;
    case 'long': o += eye + chin + drawn('M -6 -80 C -13 -88 -10 -103 1 -103 C 7 -103 9 -98 7 -94.5 C 3 -96 1 -93 0 -89 C -1 -84 -2 -78 -7 -73 Z', 'hair', 1.3) + line('M -8 -88 C -8 -95 -4 -99 2 -100 M -6 -83 C -6 -90 -3 -95 2 -97', 0.9, 0.8, 'hairline'); return o;
    case 'veil': o += eye + drawn('M 6 -95 C 6 -102 -1 -104 -5 -101 C -11 -97 -10 -86 -13 -72 L -4 -68 C -4 -78 -2 -86 1 -93 Z', 'toga2', 1.4) + line('M -7 -96 C -9 -88 -9 -80 -10 -73', 0.9, 0.7); return o;
    case 'covered': o += eye + chin + drawn('M 6.5 -96 C 5 -103 -2 -104 -6 -100 C -11 -95 -9 -86 -13 -74 L -5 -70 C -4 -80 -2 -87 1 -93 Z', 'toga', 1.4) + line('M -7 -96 C -9 -88 -8 -80 -10 -74', 0.9, 0.6); return o;
    case 'bald': o += eye + chin + line('M -4 -88 C -6 -92 -5 -97 -2 -99', 2, 1, 'hairline'); return o;
    default: o += eye + drawn(hair, 'hair', 1.2) + line('M -4 -90 C -4 -96 0 -99 5 -98 M -2 -88 C -2 -93 1 -96 5 -96', 0.8, 0.8, 'hairline');
      if (k === 'laurel') o += line('M -6 -92 C -3 -98 3 -99 8 -96', 2.6, 1, 'leaf') + line('M -5 -94 l -2 -3 M -1 -96.5 l -1 -3 M 3 -97.5 l 1 -3', 1.4, 1, 'leaf');
      if (k === 'diadem') o += line('M -6.5 -93 C -3 -98 3 -99 8 -96', 2, 1, 'glint') + line('M -6 -92 l -6 7 M -6 -92 l -8 4', 1.4, 1, 'glint');
  }
  return o + chin;
}

function shield(k: Shield, paint: string, mark: string, x: number, y: number): string {
  if (k === 'none') return '';
  let o = '';
  if (k === 'scutum') o = drawn('M 0 -33 C 12 -31 13 -16 13 0 C 13 16 12 31 0 33 C -10 31 -11 16 -11 0 C -11 -16 -10 -31 0 -33 Z', paint, 1.5) + line('M 1 -32 V 32', 2) + drawn('M -3 -8 C 5 -8 7 -4 7 0 C 7 4 5 8 -3 8 Z', 'stone', 1.1) + line('M 7 -22 C 9 -10 9 10 7 22', 0.8, 0.5);
  if (k === 'tile') o = drawn('M -10 -31 C -3 -34 7 -34 13 -31 V 31 C 7 34 -3 34 -10 31 Z', paint, 1.5) + line('M -7 -28 C -2 -30 6 -30 10 -28 V 28 C 6 30 -2 30 -7 28 Z', 1.1, 1, mark) + line('M 1 -9 V -26 M 1 9 V 26 M -5 -20 C -1 -16 4 -16 8 -20 M -5 20 C -1 16 4 16 8 20', 1.8, 1, mark) + drawn('M 1.5 -7 a 5.5 7 0 1 0 .1 0 Z', 'stone', 1.1);
  if (k === 'oval') o = drawn('M 1 -26 C 15 -26 17 -12 17 0 C 17 12 15 26 1 26 C -12 26 -14 12 -14 0 C -14 -12 -12 -26 1 -26 Z', paint, 1.5) + `<ellipse cx="1.5" cy="0" rx="11" ry="19" fill="none" stroke="var(--ts-${mark})" stroke-width="2.2"/>` + line('M 1.5 -18 V -8 M 1.5 8 V 18 M -9 0 H -5 M 8 0 H 12', 1.8, 1, mark) + drawn('M 1.5 -6 a 5 6 0 1 0 .1 0 Z', 'stone', 1.1);
  if (k === 'round') o = drawn('M 0 -20 a 16 20 0 1 0 .1 0 Z', paint, 1.5) + `<ellipse cx="0" cy="0" rx="11.5" ry="15" fill="none" stroke="var(--ts-${mark})" stroke-width="1.6"/>` + drawn('M 0 -5 a 4 5 0 1 0 .1 0 Z', 'stone', 1.1) + line('M -7 -11 C 0 -7 0 -7 7 -11 M -7 11 C 0 7 0 7 7 11', 1.4, 1, mark);
  if (k === 'hexa') o = drawn('M -6 -32 H 7 L 13 -14 V 14 L 7 32 H -6 L -11 14 V -14 Z', paint, 1.5) + line('M 0 -31 V 31', 1.8, 1, mark) + line('M -8 -20 C 0 -10 0 -10 8 -20 M -8 20 C 0 10 0 10 8 20', 1.6, 1, mark) + drawn('M -3 -9 C 4 -9 6 -4 6 0 C 6 4 4 9 -3 9 Z', 'stone', 1.1);
  if (k === 'small') o = drawn('M 0 -12 a 9.5 12 0 1 0 .1 0 Z', paint, 1.4) + drawn('M 0 -4 a 3 4 0 1 0 .1 0 Z', 'stone', 1);
  return g(o, `translate(${x} ${y})`);
}

/** a fighting man */
export function warrior(o: Look): string {
  const st = o.stride ?? 1, tun = o.tunic ?? 'toga2', leg = o.trousers ?? 'skin', near = !!o.shieldNear, paint = o.paint ?? 'red', mark = o.mark ?? 'glint';
  let out = '';
  if (o.cloak) out += drawn('M -8 -78 C -16 -66 -19 -44 -21 -26 L -7 -24 L -4 -60 Z', o.cloak, 1.3) + line('M -12 -66 C -14 -52 -16 -40 -17 -28', 0.9, 0.6);
  if (!near) out += limb([[3, -72], [11, -60], [17, -56]], 5, 'skin') + shield(o.shield, paint, mark, 21, -52);
  const back = (): string => limb([[-3, -32], [-5 * st, -18], [-13 * st, -3]], 6.4, leg) + limb([[-14 * st, -2], [-8 * st, -1.4]], 3.4, o.boots ?? 'hair', 1.1);
  const front = (): string => limb([[3, -32], [10 * st, -19], [9 * st, -3]], 6.8, leg) + limb([[8 * st, -2], [15 * st, -1.4]], 3.4, o.boots ?? 'hair', 1.1);
  out += back() + front();
  // the weapon arm, thrown back, behind the body when the shield is near us
  const hand: Pt = o.arm === 'throw' ? [-15, -88] : o.arm === 'sword' ? [-15, -86] : o.arm === 'spear' ? [-9, -76] : o.arm === 'falx' || o.arm === 'axe' ? [8, -94] : o.arm === 'pike' ? [6, -58] : o.arm === 'bow' ? [-6, -77] : o.arm === 'pikeup' ? [-6, -60] : [-7, -52];
  const elbow: Pt = o.arm === 'throw' ? [-17, -74] : o.arm === 'sword' ? [-17, -72] : o.arm === 'spear' ? [-17, -72] : o.arm === 'falx' || o.arm === 'axe' ? [2, -84] : o.arm === 'pike' ? [-10, -60] : o.arm === 'bow' ? [-18, -78] : [-12, -64];
  const weapon = (): string => {
    switch (o.arm) {
      case 'sword': return drawn('M -17.4 -90 L -10 -117 L -6.6 -122 L -6.4 -116 L -13 -89 Z', 'marble', 1.1) + line('M -20 -91 L -11 -88.4', 2.6);
      case 'spear': return line('M -40 -82 L 48 -68', 3.4) + line('M -40 -82 L 48 -68', 1.5, 1, 'roof') + drawn('M 46 -70.4 L 60 -66 L 46 -66 Z', 'marble', 1);
      case 'throw': return line('M -46 -98 L 26 -84', 3.2) + line('M -46 -98 L 8 -87.4', 1.4, 1, 'roof') + drawn('M 25 -86 L 36 -82 L 25 -82.4 Z', 'marble', 0.9);
      case 'pike': return line('M -58 -54 L 142 -66', 3.6) + line('M -58 -54 L 142 -66', 1.6, 1, 'roof') + drawn('M 140 -68.4 L 157 -67 L 140 -63.6 Z', 'marble', 1);
      case 'falx': return limb([[8, -94], [22, -108]], 2.4, 'roof', 1) + drawn('M 21 -109 C 34 -122 46 -118 50 -106 C 42 -113 34 -113 25 -105 Z', 'marble', 1.1);
      case 'axe': return limb([[4, -90], [24, -114]], 2.2, 'roof', 1) + drawn('M 18 -118 C 26 -124 34 -118 34 -110 L 25 -110 Z', 'marble', 1.1);
      case 'stand': return line('M -7 -124 V 0', 3.2) + line('M -7 -124 V 0', 1.4, 1, 'roof') + drawn('M -9.4 -122 L -7 -136 L -4.6 -122 Z', 'marble', 1);
      case 'pikeup': return line('M -6 -196 V 0', 3.4) + line('M -6 -196 V 0', 1.5, 1, 'roof') + drawn('M -8.4 -194 L -6 -211 L -3.6 -194 Z', 'marble', 1);
      // the horn bow of the East: short, bent back at the ends
      case 'bow': return line('M 23 -104 C 20 -98 27 -92 30 -78 C 27 -64 20 -58 23 -52', 4) + line('M 23 -104 C 20 -98 27 -92 30 -78 C 27 -64 20 -58 23 -52', 2, 1, 'roof') + line('M 23 -104 L -5 -77 L 23 -52', 0.9) + line('M -5 -77 L 38 -78', 1.7) + drawn('M 37 -80.4 L 45 -78 L 37 -75.6 Z', 'marble', 0.8);
      case 'bowdown': return line('M 0 -66 C -3 -58 4 -52 6 -42 C 4 -30 -3 -26 0 -18', 3.8) + line('M 0 -66 C -3 -58 4 -52 6 -42 C 4 -30 -3 -26 0 -18', 1.8, 1, 'roof') + line('M 0 -66 L 0 -18', 0.9);
      default: return '';
    }
  };
  const armFig = (o.arm === 'bow' ? limb([[3, -73], [16, -76], [28, -78]], 5, 'skin') : '') + weapon() + limb([[-5, -74], elbow, hand], 5.2, 'skin');
  if (near) out += armFig;
  // the tunic, and what is worn over it
  const body = 'M -8 -79 C -12 -70 -11 -58 -9 -48 L -13 -29 C -5 -26 5 -26 12 -29 L 8 -48 C 11 -58 10 -71 6 -79 Z';
  out += drawn(body, tun, 1.5) + line('M -6 -46 L -9 -30 M 0 -46 V -28 M 5 -46 L 7 -30', 0.9, 0.6);
  const coat = 'M -8.5 -79 C -12.5 -70 -11.5 -58 -9.5 -47 L -11 -37 H 10 L 8.5 -47 C 11.5 -58 10.5 -71 6.5 -79 Z';
  if (o.coat === 'mail') out += drawn(coat, 'stone', 1.4) + hatch(coat, 'mail', 1) + line('M -10 -49 H 9', 2.6, 1, 'near');
  if (o.coat === 'scale') { let sc = ''; for (let y = -74; y < -38; y += 5) sc += `M -10 ${y} q 2.5 4 5 0 q 2.5 4 5 0 q 2.5 4 5 0 q 2.5 4 4 0 `; out += drawn(coat, 'marble', 1.4) + line(sc, 0.9, 0.85); }
  if (o.coat === 'plate') out += drawn('M -8.5 -79 C -12.5 -70 -11.5 -58 -9.5 -48 H 8.5 C 11.5 -58 10.5 -71 6.5 -79 Z', 'marble', 1.4) + line('M -11 -69 C -4 -66 4 -66 10 -69 M -11 -63 C -4 -60 4 -60 10.6 -63 M -10.4 -57 C -4 -54 4 -54 10 -57 M -9.6 -51 C -4 -49 4 -49 9 -51', 1.1) + drawn('M -12 -72 C -11 -80 -3 -82 0 -78 L -2 -69 Z', 'marble', 1.2) + line('M -9 -48 H 8.5', 3, 1, 'near') + line('M -5 -46 L -7 -34 M 0 -46 V -33 M 5 -46 L 6 -34', 2.4, 1, 'near');
  out += head(o.helm, !!o.beard, o.plume ?? 'red', o.own);
  if (near) out += shield(o.shield, paint, mark, 11, -50) + ''; else out += armFig;
  return out;
}

export const ROMANS: Record<'manipular' | 'cohort' | 'late', Look[]> = {
  manipular: [
    { helm: 'monte', shield: 'scutum', coat: 'mail', tunic: 'toga2', arm: 'sword', paint: 'red' },
    { helm: 'monte', shield: 'scutum', coat: 'mail', tunic: 'toga2', arm: 'throw', paint: 'red' },
    { helm: 'monte', shield: 'scutum', coat: 'mail', tunic: 'toga2', arm: 'spear', paint: 'red', beard: true },
  ],
  cohort: [
    { helm: 'imperial', shield: 'tile', coat: 'plate', tunic: 'red', arm: 'sword', paint: 'red' },
    { helm: 'imperial', shield: 'tile', coat: 'mail', tunic: 'red', arm: 'throw', paint: 'red' },
    { helm: 'crested', shield: 'tile', coat: 'mail', tunic: 'red', arm: 'sword', paint: 'red', cloak: 'red' },
  ],
  late: [
    { helm: 'ridge', shield: 'oval', coat: 'mail', tunic: 'toga', trousers: 'edge', arm: 'spear', paint: 'red' },
    { helm: 'ridge', shield: 'oval', coat: 'none', tunic: 'toga', trousers: 'edge', arm: 'throw', paint: 'red' },
    { helm: 'ridge', shield: 'oval', coat: 'scale', tunic: 'toga', trousers: 'edge', arm: 'sword', paint: 'red', beard: true, cloak: 'roof' },
  ],
};
/** The men of the Republic after Marius and before the plate cuirass (about AD 1) wore mail and carried the oval shield. */
export const romansOf = (age: 'manipular' | 'cohort' | 'late', year: number): Look[] => (age === 'cohort' && year < 1
  ? ROMANS.manipular.map((x, i) => ({ ...x, tunic: 'red', arm: i === 2 ? 'sword' : x.arm, beard: false })) : ROMANS[age]);

const N = { shieldNear: true };
export const FOES: Record<Exclude<FoeLook, 'romans'>, Look[]> = {
  tribes: [
    { ...N, helm: 'long', beard: true, shield: 'hexa', paint: 'leaf', mark: 'glint', tunic: 'roof', trousers: 'edge', arm: 'sword' },
    { ...N, helm: 'long', shield: 'oval', paint: 'toga2', mark: 'near', tunic: 'edge', trousers: 'leaf', arm: 'spear', beard: true, cloak: 'red' },
    { ...N, helm: 'monte', shield: 'hexa', paint: 'roof', mark: 'toga', tunic: 'leaf', coat: 'mail', trousers: 'edge', cloak: 'leaf', arm: 'throw' },
  ],
  dacians: [
    { ...N, helm: 'felt', beard: true, shield: 'none', tunic: 'toga2', trousers: 'edge', arm: 'falx', cloak: 'leaf' },
    { ...N, helm: 'felt', beard: true, shield: 'oval', paint: 'leaf', tunic: 'toga2', trousers: 'edge', arm: 'spear' },
    { ...N, helm: 'long', beard: true, shield: 'oval', paint: 'roof', tunic: 'edge', trousers: 'edge', arm: 'sword' },
  ],
  punic: [
    { ...N, helm: 'bronze', shield: 'round', paint: 'toga', mark: 'red', tunic: 'toga', coat: 'scale', arm: 'spear', plume: 'near' },
    { ...N, helm: 'long', beard: true, shield: 'hexa', paint: 'leaf', mark: 'glint', tunic: 'roof', trousers: 'edge', arm: 'sword' },
    { ...N, helm: 'cap', shield: 'round', paint: 'roof', mark: 'glint', tunic: 'toga', arm: 'throw' },
  ],
  pikes: [
    { ...N, helm: 'bronze', shield: 'round', paint: 'glint', mark: 'red', tunic: 'red', coat: 'plate', arm: 'pike', plume: 'toga' },
    { ...N, helm: 'bronze', shield: 'round', paint: 'glint', mark: 'red', tunic: 'red', coat: 'scale', arm: 'pike', plume: 'red' },
    { ...N, helm: 'felt', beard: true, shield: 'small', paint: 'roof', tunic: 'leaf', trousers: 'edge', arm: 'throw' },
  ],
  hillmen: [
    { ...N, helm: 'cap', beard: true, shield: 'small', paint: 'edge', tunic: 'hill', arm: 'throw', cloak: 'near' },
    { ...N, helm: 'hair', beard: true, shield: 'small', paint: 'roof', tunic: 'edge', arm: 'sword' },
    { ...N, helm: 'cap', shield: 'round', paint: 'edge', mark: 'toga', tunic: 'hill', arm: 'spear', cloak: 'edge' },
  ],
  slaves: [
    { ...N, helm: 'hair', beard: true, shield: 'hexa', paint: 'edge', mark: 'toga', tunic: 'hill', arm: 'spear' },
    { ...N, helm: 'hair', shield: 'none', tunic: 'edge', arm: 'axe', beard: true },
    { ...N, helm: 'monte', shield: 'scutum', paint: 'roof', coat: 'mail', tunic: 'hill', arm: 'sword' },
  ],
  riders: [
    { ...N, helm: 'hair', shield: 'round', paint: 'toga2', mark: 'near', tunic: 'toga', arm: 'throw' },
    { ...N, helm: 'hair', shield: 'round', paint: 'edge', mark: 'toga', tunic: 'toga2', arm: 'spear', beard: true },
    { ...N, helm: 'cap', shield: 'small', paint: 'roof', tunic: 'toga', arm: 'throw' },
  ],
  mailed: [
    { ...N, helm: 'pointed', beard: true, shield: 'none', coat: 'scale', tunic: 'roof', trousers: 'edge', arm: 'spear', cloak: 'red' },
    { ...N, helm: 'felt', beard: true, shield: 'oval', paint: 'roof', tunic: 'leaf', trousers: 'edge', arm: 'spear' },
    { ...N, helm: 'pointed', shield: 'none', coat: 'scale', tunic: 'edge', trousers: 'edge', arm: 'sword' },
  ],
};
/** The peoples whom one way of fighting would make alike (engine/stageField.ts folkOf). */
const FOLK: Partial<Record<Folk, Look[]>> = {
  // long narrow shields, a short spear, a cloak held with a pin, and few helmets
  germans: [
    { ...N, helm: 'knot', beard: true, shield: 'hexa', paint: 'near', mark: 'toga', tunic: 'edge', trousers: 'toga2', cloak: 'shade', arm: 'spear' },
    { ...N, helm: 'long', beard: true, shield: 'oval', paint: 'red', mark: 'near', tunic: 'hill', trousers: 'edge', cloak: 'near', arm: 'throw' },
    { ...N, helm: 'knot', beard: true, shield: 'hexa', paint: 'toga2', mark: 'red', tunic: 'shade', trousers: 'near', cloak: 'edge', arm: 'sword' },
  ],
  // round shields (Tacitus, Germania 44)
  goths: [
    { ...N, helm: 'spangen', beard: true, shield: 'round', paint: 'red', mark: 'glint', tunic: 'edge', coat: 'mail', trousers: 'shade', cloak: 'roof', arm: 'sword' },
    { ...N, helm: 'long', beard: true, shield: 'round', paint: 'toga2', mark: 'red', tunic: 'leaf', trousers: 'edge', arm: 'spear' },
    { ...N, helm: 'long', beard: true, shield: 'round', paint: 'near', mark: 'glint', tunic: 'roof', trousers: 'toga2', cloak: 'near', arm: 'axe' },
  ],
  britons: [
    { ...N, helm: 'long', shield: 'hexa', paint: 'water', mark: 'near', tunic: 'leaf', trousers: 'edge', cloak: 'roof', arm: 'sword' },
    { ...N, helm: 'long', shield: 'small', paint: 'glint', tunic: 'roof', trousers: 'leaf', arm: 'throw' },
    { ...N, helm: 'long', beard: true, shield: 'oval', paint: 'red', mark: 'toga', tunic: 'edge', trousers: 'shade', cloak: 'leaf', arm: 'spear' },
  ],
  iberians: [
    { ...N, helm: 'cap', beard: true, shield: 'small', paint: 'roof', tunic: 'toga', arm: 'sword', cloak: 'near' },
    { ...N, helm: 'hair', beard: true, shield: 'oval', paint: 'near', mark: 'toga', tunic: 'toga', arm: 'throw' },
    { ...N, helm: 'bronze', shield: 'small', paint: 'red', tunic: 'toga', arm: 'spear', plume: 'red', cloak: 'edge' },
  ],
  parthians: [
    { ...N, helm: 'bashlyk', beard: true, shield: 'none', tunic: 'red', trousers: 'toga', arm: 'bow', boots: 'near' },
    { ...N, helm: 'bashlyk', beard: true, shield: 'none', tunic: 'leaf', trousers: 'toga2', arm: 'bow', boots: 'near' },
    { ...N, helm: 'pointed', beard: true, shield: 'none', coat: 'scale', tunic: 'roof', trousers: 'edge', arm: 'spear', cloak: 'red' },
  ],
  persians: [
    { ...N, helm: 'pointed', beard: true, shield: 'none', coat: 'scale', tunic: 'red', trousers: 'edge', arm: 'spear', cloak: 'red' },
    { ...N, helm: 'tiara', beard: true, shield: 'none', tunic: 'roof', trousers: 'toga', arm: 'bow' },
    { ...N, helm: 'tiara', beard: true, shield: 'hexa', paint: 'roof', mark: 'glint', tunic: 'leaf', trousers: 'toga2', arm: 'spear' },
  ],
};
/** Romans against Romans: the same men, with other shields. */
export const foesOf = (k: FoeLook, age: 'manipular' | 'cohort' | 'late', year: number, folk?: Folk): Look[] => (folk && FOLK[folk] && k !== 'romans' ? FOLK[folk]! : k === 'romans' ? romansOf(age, year).map((x) => ({ ...x, paint: 'near', shieldNear: true, tunic: 'toga2', plume: 'near', cloak: x.cloak ? 'near' : undefined })) : FOES[k]);
/** who stands against him. Romans are painted black only against Romans; where his own men are of another people, Rome is as red up close as it is on the field */
export const againstOf = (l: { us?: FoeLook; foe: FoeLook; age: 'manipular' | 'cohort' | 'late'; year: number; folk?: Folk }): Look[] => (l.foe === 'romans' && l.us && l.us !== 'romans' ? romansOf(l.age, l.year) : foesOf(l.foe, l.age, l.year, l.folk));

// ——— horses and elephants ———
export function horse(coat = 'edge', armoured = false): string {
  const body = 'M -46 -58 C -44 -70 -30 -72 -14 -68 C 0 -66 12 -68 20 -72 L 34 -98 C 37 -104 44 -108 47 -106 L 49 -112 L 52 -104 C 58 -98 64 -90 68 -84 C 70 -80 66 -76 62 -78 L 50 -86 C 46 -78 42 -66 38 -56 C 36 -48 30 -42 22 -40 C 6 -36 -14 -38 -28 -40 C -40 -40 -47 -48 -46 -58 Z';
  let o = limb([[-34, -46], [-44, -26], [-54, -6]], 6.4, coat) + limb([[24, -46], [44, -40], [50, -22]], 5.8, coat); // far legs
  o += drawn('M -45 -62 C -60 -62 -66 -46 -62 -26 C -58 -36 -54 -44 -44 -50 Z', 'near', 1.2) + drawn(body, coat, 1.8);
  o += limb([[-32, -44], [-28, -24], [-36, -4]], 7.4, coat) + limb([[26, -44], [40, -26], [32, -10]], 6.6, coat) + line('M -39 -3 h 7 M 29 -8 l 5 4 M -57 -5 h 6 M 50 -21 l 2 5', 3.4, 1, 'near');
  o += hatch('M -46 -56 C -40 -46 -20 -44 0 -46 C 16 -46 30 -52 36 -60 C 34 -48 28 -42 22 -40 C 6 -36 -14 -38 -28 -40 C -40 -40 -47 -48 -46 -56 Z', 'h2', 1);
  o += drawn('M 20 -72 C 22 -86 30 -102 45 -107 C 38 -98 34 -86 34 -76 C 30 -80 26 -76 20 -72 Z', 'near', 1) + line('M 57 -94 h 2', 2.2) + line('M 63 -82 L 40 -78 L 6 -72 M 52 -103 L 56 -84', 1.2);
  if (armoured) { let sc = ''; const d = 'M -44 -62 C -30 -72 -14 -68 0 -66 C 12 -66 20 -72 24 -82 L 40 -96 L 48 -86 C 44 -70 42 -56 40 -40 L 24 -34 H -40 Z'; for (let y = -84; y < -34; y += 6) for (let x = -42; x < 42; x += 6) if (y > -66 || x > 18) sc += `M ${x} ${y} q 3 4.5 6 0 `; o += drawn(d, 'stone', 1.5) + `<g>${line(sc, 0.8, 0.8)}</g>`; }
  return o;
}
/** a horse that stands, its head down a little: all four feet on the ground */
export function standingHorse(coat = 'edge'): string {
  const body = 'M -46 -58 C -44 -70 -30 -72 -14 -68 C 0 -66 12 -68 20 -72 L 35 -95 C 38 -101 45 -104 48 -102 L 51 -108 L 54 -100 C 59 -92 64 -83 67 -76 C 68 -71 64 -68 60 -70 L 50 -80 C 46 -74 42 -64 38 -56 C 36 -48 30 -42 22 -40 C 6 -36 -14 -38 -28 -40 C -40 -40 -47 -48 -46 -58 Z';
  let o = limb([[-32, -46], [-37, -26], [-35, -4]], 6.4, coat) + limb([[32, -46], [34, -26], [33, -4]], 5.8, coat);
  o += drawn('M -45 -62 C -56 -58 -58 -40 -54 -18 C -50 -30 -48 -42 -43 -50 Z', 'near', 1.2) + drawn(body, coat, 1.8);
  o += limb([[-36, -44], [-43, -25], [-42, -3]], 7.4, coat) + limb([[26, -44], [26, -24], [25, -3]], 6.6, coat) + line('M -45 -1.5 h 7 M 22 -1.5 h 7 M -38 -2.5 h 6 M 30 -2.5 h 6', 3.4, 1, 'near');
  o += hatch('M -46 -56 C -40 -46 -20 -44 0 -46 C 16 -46 30 -52 36 -60 C 34 -48 28 -42 22 -40 C 6 -36 -14 -38 -28 -40 C -40 -40 -47 -48 -46 -56 Z', 'h2', 1);
  o += drawn('M 20 -72 C 22 -86 31 -99 46 -103 C 39 -94 35 -84 35 -74 C 30 -79 26 -76 20 -72 Z', 'near', 1) + line('M 58 -90 h 2', 2.2) + line('M 61 -77 L 40 -76 L 6 -71 M 53 -99 L 56 -80', 1.2);
  return o;
}
/** a man on a horse; the horse is as tall at the shoulder as his chest */
export function rider(o: Look, coat = 'edge', armoured = false): string {
  // the man from the hips up sits on the back; one leg hangs down the near side
  const man = warrior({ ...o, stride: 0.001, trousers: o.trousers ?? 'skin' });
  return horse(coat, armoured) + `<g transform="translate(-6 -40)"><g clip-path="url(#st-seat)">${man}</g>${limb([[1, -32], [12, -20], [9, -2]], 6.6, o.trousers ?? 'skin')}${limb([[8, -1], [15, 0]], 3.4, 'hair', 1.1)}</g>`;
}
/** a camel with a load of arrows on either side (Plutarch, Crassus 25) */
export const camel = (): string => { const b = 'M -46 -62 C -40 -78 -26 -76 -20 -84 C -14 -98 -2 -98 4 -84 C 10 -78 22 -76 30 -70 C 40 -66 44 -76 48 -92 C 50 -104 56 -110 66 -110 L 76 -104 C 78 -100 74 -98 70 -99 L 62 -98 C 58 -84 56 -66 46 -56 C 36 -48 20 -44 6 -46 C -10 -44 -28 -44 -38 -48 Z';
  return limb([[-34, -50], [-30, -28], [-34, -2]], 6, 'toga2') + limb([[28, -52], [34, -28], [30, -2]], 6, 'toga2') + drawn(b, 'toga2', 1.8) + hatch(b, 'soft', 0.8) + limb([[-40, -52], [-42, -28], [-46, -2]], 6.4, 'toga2') + limb([[36, -54], [44, -30], [42, -2]], 6.4, 'toga2') + line('M 68 -106 h 2', 2) + drawn('M -30 -82 L -34 -50 H -8 L -10 -84 Z', 'roof', 1.4) + line('M -30 -84 l -3 -16 M -25 -85 l -2 -18 M -20 -86 l 0 -18 M -15 -86 l 2 -17', 2) + line('M -33 -98 l -3 -4 M -27 -101 l -1 -5 M -20 -102 l 0 -5 M -13 -101 l 1 -5', 3, 1, 'toga') + limb([[-46, -60], [-54, -44]], 1.8, 'toga2', 1); };
export function elephant(cloth = 'red'): string {
  const b = 'M -74 -86 C -72 -116 -40 -126 -8 -122 C 4 -132 26 -136 40 -126 C 52 -118 56 -104 56 -90 C 58 -70 66 -50 62 -28 C 61 -20 66 -14 72 -16 C 74 -8 62 -4 55 -10 C 48 -18 50 -40 42 -62 C 36 -58 30 -58 26 -62 L 28 -40 L 26 0 H 6 L 2 -44 C -14 -38 -30 -38 -42 -44 L -44 0 H -64 L -68 -44 C -74 -56 -76 -70 -74 -86 Z';
  let o = drawn(rect(-36, -46, 17, 44), 'shade', 1.4) + drawn(rect(-8, -46, 16, 44), 'shade', 1.4) + drawn(b, 'edge', 2) + hatch('M -74 -80 C -60 -60 -20 -54 24 -62 L 28 -40 L 26 0 H 6 L 2 -44 C -14 -38 -30 -38 -42 -44 L -44 0 H -64 L -68 -44 C -74 -56 -76 -70 -74 -80 Z', 'h2');
  o += drawn('M 8 -118 C 24 -128 34 -116 32 -98 C 30 -82 20 -70 10 -72 C 4 -84 0 -104 8 -118 Z', 'shade', 1.5) + line('M 44 -108 h 3', 2.6) + drawn('M 48 -74 C 60 -66 74 -68 84 -78 C 78 -60 60 -54 47 -64 Z', 'marble', 1.3) + line('M 58 -60 l 7 -2 M 60 -46 l 6 -1 M 58 -34 l 7 0', 1, 0.8) + line('M -74 -84 C -82 -70 -80 -54 -84 -44', 2.6);
  // the tower and its men
  o += drawn('M -58 -116 L -54 -160 H -6 L -4 -118 Z', 'roof', 1.6) + hatch('M -58 -116 L -54 -160 H -6 L -4 -118 Z', 'v', 0.7) + line('M -56 -140 H -5', 1.6) + drawn('M -62 -118 C -40 -126 -20 -126 0 -120 L 2 -84 C -20 -78 -44 -80 -66 -88 Z', cloth, 1.4) + line('M -62 -96 C -40 -86 -20 -86 0 -92', 1.4, 1, 'glint');
  return g(`<g transform="translate(-40 -112) scale(.7)">${warrior({ helm: 'bronze', shield: 'none', tunic: 'toga', arm: 'throw', plume: 'near' })}</g><g transform="translate(-18 -112) scale(.7)">${warrior({ helm: 'cap', shield: 'none', tunic: 'roof', arm: 'spear' })}</g>`) + o;
}

// ——— people in the city ———
/** `own`: his own hair and beard; `stripe`: the broad stripe of a senator's tunic at the neck; `gold`: an emperor's border */
export type Drape = { own?: Own; stripe?: boolean; gold?: boolean; cloth?: string; border?: boolean; head?: Helm; arm?: 'down' | 'up' | 'out' | 'fold' | 'carry' | 'pipe' | 'branch'; beard?: boolean };
/** a man in a toga, or a cloak: standing */
export function citizen(o: Drape = {}): string {
  const c = o.cloth ?? 'toga', dark = c === 'near' || c === 'hair' || c === 'edge';
  let r = limb([[-3, -10], [-3, -2], [3, -1.4]], 4, 'skin') + limb([[4, -10], [4, -2], [11, -1.4]], 4, 'skin');
  r += limb([[-4, -3], [2, -1.2]], 2.6, 'hair', 1) + limb([[3, -3], [10, -1.2]], 2.6, 'hair', 1);
  const body = 'M -8 -79 C -14 -72 -15 -58 -14 -42 C -14 -28 -13 -16 -12 -8 C -4 -5 6 -5 12 -8 C 12 -24 12 -44 10 -60 C 10 -70 9 -76 6 -79 Z';
  r += drawn(body, c, 1.6) + line('M -7 -76 C -2 -62 6 -54 10 -48 M -9 -72 C -6 -54 2 -42 10 -36 M -11 -64 C -10 -44 -4 -28 8 -20 M -12 -50 C -12 -34 -8 -18 -2 -8 M -13 -36 C -12 -24 -10 -14 -8 -8', 1, dark ? 0.9 : 0.75, dark ? 'edge' : 'ink');
  r += hatch('M -8 -79 C -14 -72 -15 -58 -14 -42 C -14 -28 -13 -16 -12 -8 L -5 -6 C -7 -26 -8 -50 -4 -78 Z', 'soft', 0.9);
  if (o.stripe && !o.border) r += drawn('M 1.6 -78.6 L 6 -79 C 8.4 -74 9.4 -68 9.8 -61 C 5 -66 2.4 -72 1.6 -78.6 Z', 'toga', 0.9) + line('M 5.6 -76.6 C 7.4 -72 8 -68.6 8.2 -64.6', 2.6, 1, 'red');
  if (o.border || o.gold) r += line('M -2 -78 C 0 -64 6 -56 10.6 -52 M -12 -10 C -4 -7 6 -7 11.6 -10', 3, 1, o.gold ? 'gold' : 'red');
  const sleeve = (pts: Pt[]): string => limb(pts.slice(0, 2), 6.4, c) + limb(pts.slice(1), 4.4, 'skin');
  switch (o.arm === 'carry' || o.arm === 'branch' ? o.arm : o.own?.pose ?? o.arm) {
    case 'up': r += sleeve([[4, -73], [16, -80], [25, -95]]) + line('M 25 -96 l 2 -5 M 26 -96 l 5 -3', 2.6, 1, 'skin'); break;
    case 'out': r += sleeve([[4, -72], [16, -68], [30, -73]]) + line('M 30 -73 l 6 -1', 2.4, 1, 'skin'); break;
    case 'carry': r += sleeve([[2, -72], [14, -76], [18, -88]]); break;
    case 'pipe': r += sleeve([[4, -72], [13, -70], [17, -80]]) + line('M 8 -86 L 33 -76 M 8 -86 L 31 -71', 3.6) + line('M 8 -86 L 33 -76 M 8 -86 L 31 -71', 1.6, 1, 'roof'); break;
    case 'branch': r += sleeve([[4, -73], [15, -78], [21, -92]]) + line('M 21 -92 C 24 -104 22 -112 26 -122', 1.8) + line('M 23 -100 l 6 -4 M 23 -104 l -5 -5 M 24 -110 l 6 -4 M 24 -114 l -4 -5 M 25 -119 l 4 -4', 3, 1, 'leaf'); break;
    case 'fold': r += limb([[3, -72], [11, -60], [2, -55]], 5, c) + limb([[8, -58], [1, -54]], 4, 'skin'); break;
    default: r += limb([[4, -73], [10, -58], [9, -44]], 5.6, c) + limb([[9, -47], [9, -42]], 4.2, 'skin');
  }
  return r + head(o.head ?? 'bare', !!o.beard, 'red', o.own);
}
/** a woman in a long gown and mantle */
export function woman(o: Drape = {}): string {
  const c = o.cloth ?? 'toga2';
  let r = drawn('M -8 -77 C -14 -66 -13 -52 -13 -40 C -14 -24 -17 -10 -18 0 H 16 C 14 -14 11 -34 9 -50 C 10 -64 9 -73 6 -77 Z', c, 1.6) + line('M -4 -50 C -6 -30 -8 -14 -10 -2 M 1 -50 C 1 -30 0 -14 0 -2 M 5 -50 C 7 -30 8 -14 9 -2 M -9 -70 C -4 -58 4 -54 9 -52', 1, 0.75, c === 'near' ? 'edge' : 'ink') + hatch('M -8 -77 C -14 -66 -13 -52 -13 -40 C -14 -24 -17 -10 -18 0 H -8 C -6 -20 -6 -50 -3 -76 Z', 'soft', 0.9);
  r += o.arm === 'up' ? limb([[3, -72], [14, -80], [10, -96]], 4.4, 'skin') + limb([[-4, -72], [-14, -82], [-8, -98]], 4.4, 'skin') : o.arm === 'out' ? limb([[4, -71], [14, -64], [26, -66]], 4.6, 'skin') : limb([[3, -71], [11, -60], [2, -58]], 4.8, c);
  return r + head(o.head ?? 'veil', false, 'red');
}
/** a man on a bench, his hands on his knees */
export function seated(o: Drape = {}): string {
  const c = o.cloth ?? 'toga';
  let r = limb([[16, -14], [16, -3], [23, -1.6]], 4.4, 'skin') + limb([[10, -14], [10, -3], [17, -1.6]], 4.4, 'skin');
  r += drawn('M -9 -61 C -14 -52 -14 -40 -12 -28 C -4 -24 4 -24 8 -24 L 8 -10 C 13 -8 19 -8 22 -10 L 21 -32 C 18 -36 12 -38 8 -38 C 9 -48 8 -56 5 -61 Z', c, 1.6) + line('M -8 -58 C -4 -46 4 -40 12 -36 M -11 -50 C -8 -38 0 -32 10 -30 M -12 -40 C -8 -32 0 -28 8 -26 M 12 -34 L 12 -10 M 17 -34 L 17 -10', 1, 0.75) + hatch('M -9 -61 C -14 -52 -14 -40 -12 -28 L -4 -26 C -6 -36 -7 -50 -4 -60 Z', 'soft', 0.9);
  if (o.border || o.gold) r += line('M -2 -60 C 0 -48 6 -42 14 -38', 3, 1, o.gold ? 'gold' : 'red'); else if (o.stripe) r += line('M 2.6 -59 C 4.4 -55 5.4 -51 5.8 -47', 2.6, 1, 'red');
  r += o.arm === 'out' ? limb([[3, -55], [15, -54], [28, -60]], 5, c) + limb([[22, -57], [30, -61]], 4, 'skin') : limb([[3, -55], [9, -44], [17, -36]], 5, c) + limb([[13, -39], [18, -35]], 4, 'skin');
  return r + g(head(o.head ?? 'bare', !!o.beard, 'red', o.own), 'translate(0 18)');
}
/** a back seen from behind, for the near edge of a crowd */
export function onlooker(seed: number): string {
  const r = series(seed * 97 + 11), c = ['toga', 'toga2', 'edge', 'hill', 'roof', 'leaf'][Math.floor(r() * 6)], h = r() * 8, bald = r() < 0.18, veil = r() < 0.25;
  let o = drawn(`M -26 6 C -26 -${n(28 + h)} -18 -${n(38 + h)} -7 -${n(42 + h)} H 7 C 18 -${n(38 + h)} 26 -${n(28 + h)} 26 6 Z`, c, 1.8) + line(`M -4 -${n(40 + h)} C -10 -24 -12 -8 -12 6 M 3 -${n(40 + h)} C 0 -22 0 -6 2 6 M 10 -${n(38 + h)} C 12 -22 14 -6 16 6`, 1, 0.6) + hatch(`M -26 6 C -26 -${n(28 + h)} -18 -${n(38 + h)} -7 -${n(42 + h)} C -14 -24 -14 -8 -14 6 Z`, 'soft');
  if (veil) o += drawn(`M -11 -${n(38 + h)} C -14 -${n(58 + h)} -8 -${n(66 + h)} 0 -${n(66 + h)} C 8 -${n(66 + h)} 14 -${n(58 + h)} 11 -${n(38 + h)} Z`, 'toga2', 1.6) + line(`M -5 -${n(62 + h)} C -7 -${n(54 + h)} -7 -${n(46 + h)} -7 -${n(40 + h)}`, 1, 0.6);
  else o += limb([[0, -40 - h], [0, -46 - h]], 8, 'skin') + drawn(`M -9 -${n(52 + h)} C -10 -${n(63 + h)} -5 -${n(67 + h)} 0 -${n(67 + h)} C 5 -${n(67 + h)} 10 -${n(63 + h)} 9 -${n(52 + h)} C 7 -${n(45 + h)} -7 -${n(45 + h)} -9 -${n(52 + h)} Z`, bald ? 'skin' : 'hair', 1.6) + line(`M -5 -${n(60 + h)} C -3 -${n(56 + h)} -3 -${n(52 + h)} -4 -${n(48 + h)} M 1 -${n(63 + h)} C 2 -${n(57 + h)} 2 -${n(52 + h)} 1 -${n(47 + h)} M 5 -${n(60 + h)} C 6 -${n(56 + h)} 6 -${n(52 + h)} 5 -${n(49 + h)}`, 0.9, 0.8, bald ? 'edge' : 'hairline');
  return o;
}
/** a captive: hands behind him, a chain from neck to neck */
export function captive(k: FoeLook, i: number, leader = false, folk?: Folk): string {
  const look = foesOf(k, 'cohort', -50, folk)[i % 3];
  const man = warrior({ ...look, shield: 'none', arm: 'none', stride: 0.7, coat: 'none', helm: leader ? 'diadem' : /monte|bronze|pointed|imperial|crested|spangen/.test(look.helm) ? 'hair' : look.helm, beard: true, tunic: leader ? 'red' : look.tunic, cloak: leader ? 'leaf' : undefined });
  return man + line('M -8 -52 h 7', 3, 1, 'near') + line('M -5 -80 C 0 -78 4 -78 6 -80', 2.4, 1, 'near') + line('M 6 -79 C 18 -62 30 -62 44 -79', 1.6, 1, 'near');
}
/** The rods; the axe is bound into them only beyond the city: within Rome a citizen could appeal against it. */
export function lictor(axe = false): string {
  return warrior({ helm: 'bare', shield: 'none', tunic: 'red', arm: 'none', stride: 0.6 }) + limb([[4, -72], [12, -60], [8, -52]], 5, 'red') + g(drawn(rect(-3.5, -52, 7, 52), 'roof', 1.3) + line('M -1 -50 V -2 M 1.4 -50 V -2', 0.9, 0.8) + line('M -4 -44 H 4 M -4 -30 H 4 M -4 -14 H 4', 2, 1, 'red') + (axe ? drawn('M 3 -50 C 12 -54 14 -44 12 -36 L 3 -40 Z', 'marble', 1.1) : ''), 'translate(8 -46) rotate(14)');
}
export const eagle = (): string => line('M 0 0 V -150', 4) + line('M 0 0 V -150', 1.8, 1, 'roof') + drawn('M -8 -152 H 8 V -146 H -8 Z', 'gold', 1.2) + drawn('M 0 -153 C -5 -158 -6 -164 -3 -168 C -12 -166 -20 -172 -24 -184 C -14 -182 -6 -178 -2 -172 C -2 -176 2 -177 4 -175 L 7 -173 L 4 -172 C 10 -178 16 -182 25 -184 C 22 -172 14 -166 5 -168 C 7 -164 5 -158 0 -153 Z', 'gold', 1.3);
export const standard = (c = 'red'): string => line('M 0 0 V -146', 3.8) + line('M 0 0 V -146', 1.6, 1, 'roof') + drawn('M -4 -146 C -8 -152 -4 -160 0 -162 C 5 -160 8 -152 4 -146 Z', 'gold', 1.2) + [-134, -118, -102].map((y) => drawn(`M 0 ${y - 7} a 7 7 0 1 0 .1 0 Z`, 'gold', 1.2) + line(`M -3 ${y} a 3 3 0 1 0 6 0`, 0.9)).join('') + drawn('M -11 -90 H 11 V -84 H -11 Z', c, 1.1);
export const banner = (c = 'red'): string => line('M 0 0 V -148', 3.8) + line('M 0 0 V -148', 1.6, 1, 'roof') + line('M -17 -142 H 17', 3) + drawn('M -15 -141 H 15 V -108 C 8 -112 4 -106 -2 -110 C -8 -113 -11 -107 -15 -110 Z', c, 1.3) + line('M -10 -136 V -114 M 10 -136 V -114', 0.9, 0.7, 'gold') + drawn('M -2.6 -148 L 0 -160 L 2.6 -148 Z', 'marble', 1);
/** a wolf's-head banner on a pole: Dacians, and later the Romans who took it from them */
export const draco = (): string => line('M 0 0 V -140', 3.6) + line('M 0 0 V -140', 1.6, 1, 'roof') + drawn('M -2 -140 C -6 -152 6 -158 18 -152 L 12 -148 L 19 -143 C 10 -138 4 -138 -2 -140 Z', 'marble', 1.3) + drawn('M -3 -142 C -20 -152 -32 -134 -48 -144 C -62 -152 -70 -140 -80 -146 C -70 -130 -58 -136 -46 -132 C -30 -126 -18 -138 -2 -136 Z', 'red', 1.3) + line('M -14 -142 C -26 -138 -36 -136 -50 -140', 0.9, 0.7);
export const fallen = (c: string, sh: Shield, paint = 'red'): string => g(limb([[-28, -4], [-8, -5]], 6.4, 'skin') + drawn('M -10 -10 C 4 -14 22 -13 30 -8 L 30 -1 H -10 Z', c, 1.5) + limb([[24, -5], [36, -2], [46, -3]], 4.6, 'skin') + drawn('M 30 -12 a 6 6 0 1 0 .1 0 Z', 'skin', 1.2) + (sh === 'none' ? '' : `<g transform="translate(4 -4) rotate(82) scale(.9)">${shield(sh, paint, 'glint', 0, 0)}</g>`));
export const ox = (): string => limb([[-30, -34], [-32, -2]], 7, 'toga2') + limb([[18, -34], [20, -2]], 7, 'toga2') + drawn('M -44 -50 C -40 -66 -10 -64 10 -66 C 22 -72 34 -72 40 -64 L 52 -58 C 56 -54 52 -48 46 -50 L 34 -48 C 32 -38 26 -30 14 -30 C -4 -28 -24 -28 -36 -32 C -44 -36 -46 -42 -44 -50 Z', 'toga', 1.8) + limb([[-36, -34], [-38, -2]], 7.4, 'toga') + limb([[12, -34], [12, -2]], 7.4, 'toga') + drawn('M 34 -72 C 32 -84 40 -88 46 -86 C 40 -82 40 -76 42 -70 Z', 'marble', 1.2) + line('M 45 -60 h 2', 2) + line('M -44 -52 C -52 -40 -50 -28 -52 -20', 2.2) + drawn('M -20 -66 C -8 -70 4 -70 10 -67 L 10 -44 C 0 -40 -12 -40 -20 -44 Z', 'red', 1.2) + line('M 30 -72 C 34 -66 34 -60 30 -52', 3, 1, 'leaf');
/** the chariot of a triumph, with the four horses abreast in front; the man in it is drawn by the picture */
export function chariot(): string {
  let o = '';
  for (let i = 3; i >= 0; i--) o += g(horse('toga'), `translate(${n(96 + i * 15)} ${n(-i * 7)}) scale(1.02)`);
  return o;
}
export const car = (): string => line('M 30 -30 L 74 -48', 4) + drawn('M -34 -24 L -40 -66 C -28 -60 6 -58 24 -82 C 32 -84 34 -60 32 -24 Z', 'gold', 1.8) + line('M -30 -30 C -10 -26 14 -26 28 -30 M -36 -56 C -16 -50 8 -50 26 -66', 1.3) + line('M -26 -36 c 5 -8 9 -8 12 0 c 3 8 8 8 12 0 c 4 -8 9 -8 12 0 c 3 8 8 8 12 0', 2, 1, 'red')
  + `<circle cx="-4" cy="-19" r="19" fill="none" stroke="var(--ts-ink)" stroke-width="6.4"/><circle cx="-4" cy="-19" r="19" fill="none" stroke="var(--ts-roof)" stroke-width="3.4"/>` + line('M -4 -36 V -2 M -21 -19 H 13 M -16 -31 L 8 -7 M 8 -31 L -16 -7', 2) + drawn('M -4 -23 a 4 4 0 1 0 .1 0 Z', 'gold', 1.2);
/** a frame of spoils on men's shoulders */
export function spoils(k: FoeLook): string {
  const look = foesOf(k, 'cohort', -50)[0];
  return line('M -46 -84 H 50', 5) + line('M -46 -84 H 50', 2.4, 1, 'roof')
    + g(shield(look.shield === 'none' ? 'oval' : look.shield, look.paint ?? 'leaf', look.mark ?? 'glint', -18, -112) + shield('round', 'roof', 'glint', 20, -106) + line('M 2 -86 V -150 M -12 -138 H 16', 3.4) + drawn('M -6 -138 C -8 -120 -6 -110 -5 -100 H 9 C 10 -110 12 -120 10 -138 Z', 'stone', 1.4) + hatch('M -6 -138 C -8 -120 -6 -110 -5 -100 H 9 C 10 -110 12 -120 10 -138 Z', 'h2') + drawn('M -5 -142 C -5 -154 9 -154 9 -142 Z', 'stone', 1.3) + line('M -30 -88 L -36 -142 M 32 -88 L 40 -140 M 26 -88 L 30 -136', 2.4));
}
/** the dead on a couch, carried or standing */
export function bier(o: { woman?: boolean; linen?: boolean; rich?: boolean } = {}): string {
  let r = line('M -74 -80 H 74', 6) + line('M -74 -80 H 74', 3, 1, 'roof');
  r += drawn('M -50 -84 H 50 V -96 H -50 Z', o.rich ? 'red' : 'toga2', 1.5) + (o.rich ? line('M -46 -90 H 46', 1.6, 1, 'glint') + drawn('M -50 -84 V -72 C -40 -76 -34 -70 -26 -74 C -14 -78 -8 -70 2 -74 C 14 -78 20 -70 30 -74 C 40 -77 44 -72 50 -74 V -84 Z', 'red', 1.2) : '') + (o.rich ? drawn('M 40 -96 C 40 -110 48 -114 54 -112 L 54 -84 H 48 Z', 'glint', 1.4) : '');
  const c = o.linen ? 'marble' : 'toga';
  r += drawn('M -46 -96 C -46 -106 -36 -106 -26 -105 C -6 -110 14 -112 26 -108 C 32 -106 34 -100 34 -96 Z', c, 1.5) + line('M -38 -102 C -20 -100 6 -104 28 -104 M -30 -98 C -10 -98 10 -98 30 -99', 0.9, 0.7);
  if (o.linen) r += line('M -30 -105 L -26 -96 M -18 -107 L -14 -96 M -6 -109 L -2 -96 M 8 -110 L 12 -96 M 20 -109 L 24 -96', 1.4) + drawn('M 32 -96 C 30 -106 36 -110 41 -108 C 46 -106 46 -98 44 -96 Z', 'marble', 1.3);
  else r += g(`<g transform="rotate(-72)">${head(o.woman ? 'veil' : 'bare', false, 'red')}</g>`, 'translate(36 -74)');
  return r;
}
/** a wax mask on an actor's face, for the ancestors: the citizen's look, stiff and pale, with the garland of his rank */
export const ancestor = (kind: number): string => citizen({ cloth: kind === 1 ? 'red' : 'toga', border: kind !== 1, head: 'bald', arm: kind === 2 ? 'fold' : 'down' }) + drawn('M -4 -96 C -2 -102 7 -101 8 -95 L 10 -89 L 8 -87 C 8 -82 4 -79 0 -81 C -4 -84 -5 -90 -4 -96 Z', 'glint', 1.5) + line('M 3 -92 h 3 M 4 -84 h 3 M -1 -96 C 2 -98 5 -98 7 -96 M 0 -90 C 1 -87 1 -85 0 -83', 1.1) + line('M -5 -95 C -7 -92 -7 -88 -5 -85', 1.6);
export { limb, g, head, shield };

