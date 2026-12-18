// Portraits struck as Roman coins. Every man and woman of the game is drawn in profile, facing right as on a denarius,
// and the coin tells their life: bronze for a plain citizen, silver for a senator's house, gold for a consular and for
// Caesar; the hair and beard follow the fashions of the year (shaven Republicans, Hadrian's beard from AD 117 to
// Constantine, Octavia's nodus, the Flavian crown of curls, the late plait); wrinkles come with age as in the old men of
// the Republic's portraits; a boy wears the golden bulla and a girl the lunula; a triumphator and Caesar wear the
// laurel, the late emperors the pearl diadem; the chief priest goes veiled. Large portraits carry the legend round the rim.
// Pure functions of the state: no randomness (variation comes from the person's id), so a face never changes by itself.
import type { GameState, Person } from '../engine/types';
import { age, ownTriumphs, shortName } from '../engine/util';

export type Metal = 'gold' | 'silver' | 'bronze';
export type Hair = 'curls' | 'fringe' | 'steps' | 'crop' | 'cap' | 'receding' | 'bald' | 'child' | 'nodus' | 'bun' | 'orbis' | 'faustina' | 'plait';
export interface CoinSpec {
  metal: Metal;
  female: boolean;
  child: boolean;
  hair: Hair;
  beard: boolean;
  /** the soldier emperors' close-cropped beard (AD 235–312), not Hadrian's full one */
  stubble: boolean;
  /** 0 smooth … 3 an old man's face */
  wrinkles: 0 | 1 | 2 | 3;
  /** nose: 0 aquiline, 1 straight, 2 short, 3 long and hooked; chin: 0 strong, 1 even, 2 soft */
  nose: 0 | 1 | 2 | 3;
  chin: 0 | 1 | 2;
  /** brow: 0 even, 1 a heavy brow, 2 a high sloping forehead; full lips; a thick neck */
  brow: 0 | 1 | 2;
  lips: boolean;
  thickNeck: boolean;
  fat: boolean;
  gaunt: boolean;
  crown: 'none' | 'laurel' | 'diadem';
  veiled: boolean;
  amulet: 'none' | 'bulla' | 'lunula';
  armour: boolean;
  legend: string;
}

const hash = (id: string): number => { let h = 2166136261; for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/** the legend in the letters of the coins: "M. Tullius Cicero" → "M·TVLLIVS·CICERO" */
export function coinLegend(p: Person, caesar: boolean): string {
  const name = shortName(p).replace(/\./g, '').toUpperCase().replace(/U/g, 'V').replace(/J/g, 'I').split(/\s+/).filter(Boolean);
  const words = caesar ? ['IMP', ...name] : name;
  let out = words.join('·');
  while (out.length > 28 && words.length > 2) { words.pop(); out = words.join('·'); }
  return out;
}

/** women's hair by the fashion of the year (Octavia's nodus; Agrippina's low knot; the Flavian crown; Faustina's bun; the late plait) */
function ladyHair(year: number): Hair {
  if (year < -27) return 'nodus';
  if (year < 69) return 'bun';
  if (year < 138) return 'orbis';
  if (year < 235) return 'faustina';
  return 'plait';
}

/** a full beard was the fashion from Hadrian (AD 117) to the tetrarchs; Constantine shaved, and only Julian grew it back */
const beardYears = (year: number) => (year >= 117 && year < 312) || (year >= 361 && year <= 363);
/** the soldier emperors from Maximinus Thrax (AD 235) to the tetrarchs wore it cropped close, with the hair */
const stubbleYears = (year: number) => year >= 235 && year < 312;

/**
 * A man's hair by the fashion of the year, as the portraits show it: the Republic's short curls; the Julio-Claudians'
 * comma-shaped locks over the brow; Nero's hair dressed in steps (coma in gradus, Suetonius Nero 51); the Flavians'
 * curls; Trajan's straight fringe; the full curls of Hadrian and the Antonines; the soldiers' crop of the third
 * century; the smooth cap of Constantine and his sons. Old men recede or go bald, as the Republic's portraits show them.
 */
function manHair(year: number, a: number, h: number): Hair {
  const fashion: Hair = year < -27 ? 'curls' : year < 54 ? 'fringe' : year < 69 ? 'steps' : year < 98 ? 'curls' : year < 117 ? 'fringe'
    : year < 235 ? 'curls' : year < 312 ? 'crop' : year >= 361 && year <= 363 ? 'curls' : 'cap';
  if (fashion === 'crop') return fashion; // cropped close, a receding line hardly shows
  if (a >= 66 && h % 3 === 0) return 'bald';
  if ((a >= 50 && h % 2 === 0) || a >= 58) return 'receding';
  return fashion;
}

export function coinSpec(s: GameState, p: Person): CoinSpec {
  // the dead keep the face, the fashion and the honours of the year they died
  const when = !p.alive && p.deathYear != null ? p.deathYear : s.year;
  const a = when === s.year ? age(s, p) : when - p.birthYear - (p.birthYear < 0 && when > 0 ? 1 : 0);
  const h = hash(p.id);
  const female = p.gender === 'f';
  const child = a < 14;
  const caesar = s.princepsId === p.id || p.offices.some((o) => o.office === 'princeps');
  const fam = s.families[p.familyId];
  const caesarHouse = s.princepsId ? s.people[s.princepsId]?.familyId : undefined;
  const consular = p.offices.some((o) => o.office === 'consul' || o.office === 'censor' || o.office === 'dictator');
  const metal: Metal = caesar || consular || (female && caesarHouse && p.familyId === caesarHouse) ? 'gold'
    : p.senator || (fam && (fam.patrician || fam.prestige >= 40)) ? 'silver' : 'bronze';
  const traits = new Set(p.traits);
  const fat = traits.has('epicurean') || traits.has('gluttonous') || traits.has('greedy') || traits.has('drunkard');
  const gaunt = !fat && (traits.has('sickly') || traits.has('ascetic') || p.health < 35);
  const hair: Hair = child ? 'child' : female ? ladyHair(when) : manHair(when, a, h);
  const wrinkles = (female ? (a >= 62 ? 2 : a >= 50 ? 1 : 0) : a >= 64 ? 3 : a >= 52 ? 2 : a >= 40 ? 1 : 0) as CoinSpec['wrinkles'];
  const won = p.familyId === s.playerFamilyId ? ownTriumphs(s, p) : 0;
  const crown: CoinSpec['crown'] = caesar && when >= 324 ? 'diadem' : caesar || won > 0 ? 'laurel' : 'none';
  const pm = !caesar && p.alive && (s.magistrates.pontifex_maximus ?? []).includes(p.id);
  const soldierNow = p.id === s.playerId && p.alive && (!!s.player.command || !!s.player.soldier);
  return {
    metal, female, child, hair,
    beard: !female && !child && a >= 18 && beardYears(when),
    stubble: !female && !child && a >= 18 && stubbleYears(when),
    wrinkles: child ? 0 : wrinkles,
    nose: (female || child ? h % 3 : h % 4) as 0 | 1 | 2 | 3,
    chin: ((h >> 3) % 3) as 0 | 1 | 2,
    brow: (child ? 0 : (h >> 6) % 3) as 0 | 1 | 2,
    lips: ((h >> 9) & 1) === 1,
    thickNeck: !female && !child && (((h >> 11) & 1) === 1 || fat),
    fat, gaunt,
    crown,
    veiled: pm && !female,
    amulet: !child && a >= 14 ? 'none' : female ? 'lunula' : a < 16 ? 'bulla' : 'none',
    armour: soldierNow,
    legend: coinLegend(p, caesar),
  };
}

const PALETTE: Record<Metal, { lo: string; mid: string; hi: string; ink: string }> = {
  gold: { lo: '#8a6512', mid: '#c9a032', hi: '#f6dc86', ink: '#5a400a' },
  silver: { lo: '#6b7076', mid: '#aeb3b8', hi: '#f0f2f4', ink: '#43474c' },
  bronze: { lo: '#5f3a17', mid: '#a5703a', hi: '#dcab6c', ink: '#3f2509' },
};

/** the head and neck in profile, facing right, as one closed outline */
function headPath(sp: CoinSpec): string {
  const k = sp.child ? 1 : 0;
  // the face's points move with the nose, the chin, the brow, the lips, the flesh, and a child's rounder head
  const noseTip = sp.child ? [69.5, 46.5] : sp.nose === 0 ? [72.6, 48.2] : sp.nose === 1 ? [71.8, 47.8] : sp.nose === 2 ? [70.6, 47.4] : [73.4, 49.4];
  const noseBridge = sp.nose === 0 ? [69.4, 42.2] : sp.nose === 3 ? [71, 41.4] : [68.2, 42.6];
  const chinX = (sp.chin === 0 ? 67.4 : sp.chin === 1 ? 66.6 : 65.6) - k;
  const under = sp.fat ? 67.4 : 64.8;
  const jaw = sp.gaunt ? 57.6 : 58.4;
  const neckF = (sp.female || sp.child ? 58.6 : 59.6) + (sp.thickNeck ? 1 : 0);
  const neckB = sp.thickNeck ? 35.4 : 36.4;
  const lip = sp.lips ? 0.5 : 0;
  const forehead = sp.brow === 2 ? `C 64.4 25, ${66.2 - k} 29.6, ${66.8 - k} 34.6` : `C 65 25.6, ${67 - k} 30, ${67.2 - k} 34.8`;
  const brow = sp.brow === 1 ? 'C 68.3 36.4, 67.5 38.3, 67.4 39.6' : 'C 67.3 36.8, 66.4 38, 66.9 39.4';
  return [
    'M 40 79',
    `C 39.4 71, ${neckB + 1.2} 64.5, ${neckB} 58.5`, // back of the neck
    `C ${33 - k} 50, ${32.6 - k} 37.5, ${37.6 - k} 29.8`, // the back of the skull
    `C ${43 - k} 21.6, 54 18.6, 61.2 22.6`, // the crown
    forehead, // the forehead
    brow, // the brow
    `C ${noseBridge[0]} ${noseBridge[1]}, ${noseTip[0] - 0.4} ${noseTip[1] - 2.2}, ${noseTip[0]} ${noseTip[1]}`, // the nose
    `C ${noseTip[0] - 0.8} ${noseTip[1] + 1.2}, 69.2 ${noseTip[1] + 1.8}, 67.6 ${noseTip[1] + 2.2}`, // under the nose
    `C ${68.4 + lip} 51.6, ${68.7 + lip} 52.6, 67.9 53.6`, // the upper lip
    `C 67.1 54.1, 66.7 54.4, 67.3 55.1`, // the mouth
    `C ${67.8 + lip} 56.1, ${67.5 + lip} 57.1, 66.7 57.7`, // the lower lip
    `C ${chinX} 59.4, ${chinX + 0.4} 61.6, ${chinX - 1.4} 63.1`, // the chin
    `C ${chinX - 3.4} ${under}, ${jaw + 2} ${under + 0.2}, ${jaw} ${under - 0.1}`, // under the chin
    `C ${neckF - 0.6} 69, ${neckF} 74, ${neckF + 0.4} 79`, // the throat
    'Z',
  ].join(' ');
}

function hairPath(sp: CoinSpec): string {
  switch (sp.hair) {
    case 'bald': // a fringe round the back of the head, as on Caesar's coins
      return 'M 37.2 56 C 33.6 48, 34 40, 37.6 34.6 C 39.6 37.4, 42.6 39.4, 46 39.6 C 44 43, 43.2 47.6, 44.2 52 C 42 52.8, 39.6 54.4, 37.2 56 Z';
    case 'receding':
      return 'M 37.2 56 C 33.4 48, 33.2 37.4, 38 30 C 42.4 23.6, 49.6 20.6, 55.6 21.4 C 55 24.4, 53.4 27.6, 51.8 30.6 C 50.4 33.4, 49.4 36.4, 48 39.2 C 46 41, 44.8 44.6, 44.4 48 C 44.2 49.6, 44 50.8, 44 52 C 41.6 53, 39.4 54.4, 37.2 56 Z';
    case 'child':
      return 'M 36.6 54 C 32.4 46, 32.6 36, 37.4 29 C 42.6 21.8, 53.6 18.6, 61.4 22.8 C 63.6 24.2, 64.4 26.4, 63.4 28.4 C 60.4 27.6, 58 28.8, 56.4 31 C 54.4 33.6, 52.6 35.6, 50 37 C 46.4 38.6, 43.2 42.6, 42.6 47.6 C 40.6 49.6, 38.4 51.6, 36.6 54 Z';
    case 'nodus': // a roll of hair over the forehead and a knot at the back
    case 'bun':
    case 'orbis':
    case 'faustina':
    case 'plait':
      return 'M 38 58 C 32.6 49, 32.4 36.4, 37.6 29 C 43 21, 54.4 18, 61.8 23 C 64.4 24.8, 65.4 27.6, 64.6 30 C 61.6 29.2, 59.4 30.4, 58 32.6 C 56 35.4, 54.4 37.8, 51.4 39.6 C 47.8 41.6, 45.4 46, 45 51.4 C 42.6 53.6, 40.2 55.6, 38 58 Z';
    case 'fringe': // the Julio-Claudians' and Trajan's locks combed forward over the brow
      return 'M 37.2 56.4 C 33.4 48.4, 33 37.2, 37.8 29.6 C 43 21.6, 54.2 18.6, 61.4 22.6 C 64.4 24.4, 66.2 27.6, 66 31 C 64.9 30.3, 64 31.6, 62.8 30.9 C 61.7 32, 60.4 31.1, 59.4 32.3 C 57.6 34.8, 55.6 37, 53 38.6 C 49.8 40.4, 46.6 41.8, 45.4 45.6 C 44.6 48, 44.2 50, 44 52 C 41.8 53, 39.4 54.6, 37.2 56.4 Z';
    case 'steps': // Nero's hair dressed in tiers of curls, low over the forehead
      return 'M 36.8 57 C 32.8 48.6, 32.4 37, 37.4 29.2 C 42.8 20.8, 54.4 17.6, 61.8 22 C 64.8 23.8, 66.6 27, 66.4 30.6 C 65 31.6, 63.4 31.4, 62.2 32.2 C 60.4 33, 59.2 33.2, 58.2 34.4 C 56.2 36.8, 54 38.4, 51.4 39.8 C 48.4 41.4, 46.2 43.4, 45.4 46.4 C 44.8 48.6, 44.4 50.6, 44.2 52.6 C 41.6 53.6, 39.2 55.2, 36.8 57 Z';
    case 'crop': // the soldiers' crop of the third century, close to the skull
      return 'M 37.4 55.6 C 34 48.2, 33.8 37.6, 38.4 30.4 C 43.4 22.8, 54 19.8, 60.8 23.4 C 62.8 24.6, 63.6 26.4, 63 28.4 C 60.8 28.2, 59 29.4, 57.8 31.4 C 56.2 34, 54.8 36.4, 52.6 38 C 49.6 39.8, 46.8 41.4, 45.6 45 C 44.8 47.4, 44.4 49.6, 44.2 51.4 C 41.8 52.6, 39.6 54, 37.4 55.6 Z';
    case 'cap': // Constantine's smooth cap of hair, cut straight across the brow and over the ear
      return 'M 37.6 57 C 33.4 48.6, 33 37.2, 37.8 29.6 C 43 21.6, 54.2 18.6, 61.4 22.6 C 64.2 24.4, 65.9 27.4, 65.8 30.8 L 57.6 31.8 C 55 34.4, 53 36.6, 51.8 39 C 49.6 39.4, 47.4 40, 45.6 40.8 C 45 44.6, 44.8 48.2, 45 51.4 C 42.4 53, 40 54.8, 37.6 57 Z';
    default: // short curled hair, as on the Republic's denarii
      return 'M 37.2 56.4 C 33.4 48.4, 33 37.2, 37.8 29.6 C 43 21.6, 54.2 18.6, 61.4 22.6 C 63.6 24, 64.4 26.2, 63.4 28.2 C 60.6 27.6, 58.6 29, 57.4 31.2 C 56 34, 54.6 36.6, 52.4 38.4 C 49.4 40.2, 46.4 41.6, 45.2 45.6 C 44.4 48, 44.2 50, 44 52 C 41.8 53, 39.4 54.6, 37.2 56.4 Z';
  }
}

/** the curls and waves cut into the hair */
function hairLines(sp: CoinSpec, h: number): string {
  if (sp.hair === 'bald') return 'M 37 42 q 2 -1.6 4 0 M 36.6 48 q 2 -1.6 4 0';
  if (sp.female) {
    // waves drawn back from the brow towards the knot
    const waves = [26, 30, 34, 38].map((y, i) => `M ${60 - i * 1.4} ${y - 2} C ${54 - i} ${y - 5}, ${45 - i} ${y - 3}, ${39 + i * 0.4} ${y + 4}`).join(' ');
    return waves;
  }
  if (sp.hair === 'fringe') {
    // strands combed forward from the crown, ending in comma-shaped locks over the brow
    const strands = ['M 39.6 34 C 45 27.6, 53.4 24.2, 62.6 26.4', 'M 39 41 C 44.4 33.4, 51.6 29.6, 60 29', 'M 40.6 48 C 44.8 41.4, 49.4 36.6, 55.6 33.4'];
    const locks = [[65, 29.2], [62.4, 29.6], [59.8, 30.6]].map(([x, y], i) => `M ${x - 2.2} ${y - 1.6} q ${1.6 + (((h >> i) & 1) ? 0.4 : 0)} 0.4 1.8 2.6`);
    return [...strands, ...locks].join(' ');
  }
  if (sp.hair === 'steps') {
    // three tiers of curls following the line of the brow
    const tiers: string[] = [];
    [[63.6, 28.6], [58.6, 25.4], [52.6, 23.4]].forEach(([x0, y0], r) => {
      for (let i = 0; i < 4; i++) { const x = x0 - i * 4.6 - r * 0.8, y = y0 + i * 2.8 + r * 0.4; tiers.push(`M ${x} ${y} q -1.4 1.6 -2.8 0.4`); }
    });
    return tiers.join(' ');
  }
  if (sp.hair === 'crop') {
    // a stipple of short-cropped hair
    const dots: string[] = [];
    for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) {
      const x = 40 + i * 3.4 + (r % 2) * 1.6 - r * 0.6, y = 27 + r * 4.4 + i * 0.4;
      if (x < 60 - r * 2.4 && !(r > 2 && x > 50)) dots.push(`M ${x.toFixed(1)} ${y.toFixed(1)} l 0.5 0.5`);
    }
    return dots.join(' ');
  }
  if (sp.hair === 'cap') {
    // long smooth strands from the crown to the straight-cut fringe
    return 'M 39.4 36 C 44.6 28.6, 53 24.6, 63.4 27.6 M 39.6 43.4 C 44 35.4, 50.6 30.6, 58.6 30.4 M 41.4 50.4 C 43.6 44.6, 46.6 41.6, 50.6 39.6';
  }
  const curls: string[] = [];
  const rows = sp.hair === 'receding' ? [[40, 30], [46, 27], [52, 24], [38, 38], [44, 34], [40, 46]] : [[40, 30], [46, 26], [53, 23], [59, 25], [38, 38], [44, 33], [50, 30], [41, 45], [47, 40], [55, 31]];
  rows.forEach(([x, y], i) => {
    const flip = ((h >> i) & 1) === 1 ? -1 : 1;
    curls.push(`M ${x} ${y} q ${1.6 * flip} -2.4 3.4 -0.6 q 0.6 1.4 -0.8 2.4`);
  });
  return curls.join(' ');
}

/** the knot, the crown of curls or the plait of a woman's hair */
function ladyCoiffure(sp: CoinSpec, f: string, ink: string, w: number): string {
  const stroke = `stroke="${ink}" stroke-width="${w}" fill="${f}"`;
  switch (sp.hair) {
    case 'nodus':
      return `<ellipse cx="61.6" cy="22.4" rx="4.6" ry="3.6" ${stroke}/><circle cx="35.6" cy="45" r="6.2" ${stroke}/><path d="M 32.4 44 q 3 -3.4 6.4 0 M 33 47.4 q 2.6 -2.6 5.4 0" fill="none" stroke="${ink}" stroke-width="${w * 0.7}"/>`;
    case 'bun':
      return `<circle cx="37.4" cy="56.2" r="6" ${stroke}/><path d="M 34.2 55 q 3 -3 6.2 0 M 39.6 61 c 0.4 4, -0.8 7, -2.4 9.6" fill="none" stroke="${ink}" stroke-width="${w * 0.7}"/>`;
    case 'orbis': {
      const curls = [[50, 18.6], [54.4, 16.8], [58.8, 17.4], [62.6, 19.6], [65, 23], [46.4, 21], [52.2, 21.2], [57, 21.4], [61, 23.6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" ${stroke}/>`).join('');
      return `${curls}<circle cx="36.4" cy="42" r="5.2" ${stroke}/>`;
    }
    case 'faustina':
      return `<ellipse cx="39.4" cy="44" rx="6.6" ry="8.4" ${stroke}/><path d="M 35.6 39.6 q 3.8 -2.4 7.6 0 M 34.6 44 q 4.8 -2.6 9.6 0 M 35.4 48.4 q 4 -2.2 8 0" fill="none" stroke="${ink}" stroke-width="${w * 0.7}"/>`;
    case 'plait': {
      const links = [[38.6, 52], [37.2, 46.4], [37.4, 40.6], [39.4, 35], [42.8, 30], [47.2, 26]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="2.2" ${stroke}/>`).join('');
      return links;
    }
    default:
      return '';
  }
}

function beardPath(): string {
  return 'M 50.6 37.6 C 49.6 45, 51.6 53.4, 56.8 59.6 C 59.8 63.4, 63.6 65.2, 66.4 63.4 C 67.6 61.6, 67.8 59.4, 67 57.8 C 65 57.2, 63.4 55.6, 62.6 53.4 C 61.4 50.4, 60.4 47, 58.8 44.4 C 56.8 41.4, 53.8 39.2, 50.6 37.6 Z';
}

function laurel(ink: string, f: string, w: number, diadem: boolean): string {
  if (diadem) {
    // the pearl diadem of the emperors from Constantine on, with its ties
    const pearls = [[62.4, 26.4], [59, 24.4], [55.2, 23.2], [51.2, 23.2], [47.4, 24.4], [43.8, 26.4], [40.8, 29.4], [38.6, 33]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="${f}" stroke="${ink}" stroke-width="${w * 0.6}"/>`).join('');
    return `<path d="M 63.6 28 C 54 22, 44 24, 37.4 34" fill="none" stroke="${ink}" stroke-width="${w * 1.8}" stroke-linecap="round"/>${pearls}<path d="M 37.8 35 c -2.6 4, -4.6 7.6, -3.6 12 M 38.6 35.6 c -1 4.4, -0.6 8.6, 1.6 11.6" fill="none" stroke="${ink}" stroke-width="${w}"/>`;
  }
  // a wreath of laurel along the hair, its ties fluttering at the nape
  const leaves = [[60.6, 24.6, 30], [56.4, 22.4, 10], [52, 21.8, 0], [47.6, 22.6, -15], [43.6, 24.8, -30], [40.4, 28.2, -45], [38.2, 32.4, -60], [37, 37, -75]]
    .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.2" transform="rotate(${r} ${x} ${y})" fill="${f}" stroke="${ink}" stroke-width="${w * 0.6}"/>`).join('');
  return `${leaves}<path d="M 37 39 c -2.4 3.6, -4.8 6, -4.2 10.4 M 37.8 39.6 c -0.6 4.2, 0 7.6, 2.4 10.6" fill="none" stroke="${ink}" stroke-width="${w}"/>`;
}

function veil(ink: string, f: string, w: number): string {
  // the toga drawn over the head to sacrifice (capite velato)
  return `<path d="M 62 21.6 C 50 13.6, 35.4 20.8, 32.6 38 C 30.6 52, 33.4 66, 29.6 84 L 47 84 C 44.2 70, 42.6 57, 46.4 45.6 C 49 37.6, 55.4 30.6, 62.4 27.4 Z" fill="${f}" stroke="${ink}" stroke-width="${w}"/><path d="M 40 30 C 37 40, 37 52, 36.4 66 M 46 25 C 42 34, 41 46, 41.4 58" fill="none" stroke="${ink}" stroke-width="${w * 0.6}"/>`;
}

function wrinkles(sp: CoinSpec): string {
  const out: string[] = [];
  if (sp.wrinkles >= 1) out.push('M 61.6 30.6 C 63.2 30.2, 64.8 30.6, 66 31.4', 'M 64.6 41.4 C 63.6 43.6, 63.4 45.4, 64 47.2');
  if (sp.wrinkles >= 2) out.push('M 66.8 49.4 C 64.8 51.2, 64.2 53.4, 64.8 55.6', 'M 57.6 39.8 l -1.8 0.9 M 57.7 38.6 l -1.9 -0.2');
  if (sp.wrinkles >= 3) out.push('M 59.2 40.6 C 60.6 41.6, 62 41.6, 63.2 40.8', 'M 59.6 65.6 C 60.2 68, 60.4 70.4, 60 72.4', 'M 55.6 58.4 C 57 60.6, 58.6 62, 60.6 62.8');
  if (sp.gaunt) out.push('M 59.6 46.6 C 59 49.6, 59.6 52.6, 61 54.6');
  if (sp.fat) out.push('M 60.4 65.4 C 62.6 66.4, 64.8 66, 66 64.4');
  return out.join(' ');
}

const cache = new Map<string, string>();
/** The coin as SVG markup (the Portrait component sets it as innerHTML); the same face at the same size is drawn once. */
export function coinSvg(sp: CoinSpec, size = 54): string {
  const key = `${size >= 90 ? 'L' : size >= 80 ? 'M' : size >= 50 ? 'S' : 'T'}|${JSON.stringify(sp)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const out = drawCoin(sp, size);
  if (cache.size > 400) cache.clear();
  cache.set(key, out);
  return out;
}

/** the head in profile with its hair, beard, features and crown, in the coin's 100×100 frame; a dead man's mask has closed eyes */
function faceMarkup(sp: CoinSpec, c: { lo: string; mid: string; hi: string; ink: string }, w: number, face: string, h: number, eyesClosed: boolean): string {
  const hairFill = c.mid;
  const eye = eyesClosed
    ? `<path d="M 58.6 38.4 C 60.2 39.9, 62.1 39.9, 63.4 38.5" fill="none" stroke="${c.ink}" stroke-width="${w * 0.8}" stroke-linecap="round"/>`
    : `<path d="M 58.6 38.8 C 60.1 37.8, 62.1 37.8, 63.3 38.8 C 62.1 39.6, 60.1 39.6, 58.6 38.8 Z" fill="${c.ink}" opacity="0.8"/>`;
  return ''
    // struck in relief: a dark edge where the head falls away from the light, a bright one where it meets it
    + `<g transform="translate(0.9 0.9)" opacity="0.45"><path d="${headPath(sp)}" fill="${c.lo}"/></g>`
    + `<g transform="translate(-0.6 -0.6)" opacity="0.55"><path d="${headPath(sp)}" fill="${c.hi}"/></g>`
    + `<path d="${headPath(sp)}" fill="${face}" stroke="${c.ink}" stroke-width="${w}" stroke-linejoin="round"/>`
    + (sp.veiled ? '' : `<path d="${hairPath(sp)}" fill="${hairFill}" stroke="${c.ink}" stroke-width="${w}" stroke-linejoin="round"/>`)
    + (sp.veiled ? '' : `<path d="${hairLines(sp, h)}" fill="none" stroke="${c.ink}" stroke-width="${w * 0.75}" stroke-linecap="round"/>`)
    + (sp.female && !sp.child && !sp.veiled ? ladyCoiffure(sp, hairFill, c.ink, w) : '')
    + (sp.beard && sp.stubble
      // cropped close: a shadow of beard along the jaw, stippled
      ? `<path d="${beardPath()}" fill="${c.lo}" opacity="0.32"/><path d="M 53.4 45 l 0.5 0.5 M 55 49.6 l 0.5 0.5 M 57 53.6 l 0.5 0.5 M 59.6 57.2 l 0.5 0.5 M 62.6 60.2 l 0.5 0.5 M 65.4 61.6 l 0.5 0.5 M 56.4 46.4 l 0.5 0.5 M 58.4 50.6 l 0.5 0.5 M 60.6 54.6 l 0.5 0.5 M 63.6 57.6 l 0.5 0.5 M 64.6 52.8 l 0.5 0.5" fill="none" stroke="${c.ink}" stroke-width="${w * 0.8}" stroke-linecap="round" opacity="0.8"/>`
      : sp.beard ? `<path d="${beardPath()}" fill="${hairFill}" stroke="${c.ink}" stroke-width="${w}"/><path d="M 53 44 q 1.6 2 0.4 4 M 55.4 50 q 1.6 2 0.4 4 M 58.6 55.4 q 1.6 2 0.4 4 M 63.6 52.6 C 65.4 51.6, 67 51.4, 68 52.2" fill="none" stroke="${c.ink}" stroke-width="${w * 0.7}"/>` : '')
    // the ear, the eye and its brow, the mouth
    + (sp.veiled || sp.hair === 'nodus' || sp.hair === 'bun' || sp.hair === 'orbis' || sp.hair === 'faustina' || sp.hair === 'plait' ? '' : `<path d="M 50.4 41.4 C 46.8 41, 46.2 47.4, 48.6 50.2 C 49.6 51.2, 50.9 50.4, 50.5 48.6" fill="none" stroke="${c.ink}" stroke-width="${w * 0.8}"/>`)
    + eye
    + `<path d="M 57.4 36.2 C 60 35.1, 63 35.1, 65.6 36.4" fill="none" stroke="${c.ink}" stroke-width="${w * 0.75}" stroke-linecap="round"/>`
    + `<path d="M 64.6 54.7 L 67.4 54.9" stroke="${c.ink}" stroke-width="${w * 0.7}" stroke-linecap="round"/>`
    + `<path d="${wrinkles(sp)}" fill="none" stroke="${c.ink}" stroke-width="${w * 0.6}" stroke-linecap="round" opacity="0.85"/>`
    + (sp.veiled ? veil(c.ink, c.mid, w) : '')
    + (sp.crown !== 'none' && !sp.veiled ? laurel(c.ink, c.hi, w, sp.crown === 'diadem') : '')
    ;
}

function drawCoin(sp: CoinSpec, size: number): string {
  const c = PALETTE[sp.metal];
  const id = `coin-${sp.metal}`;
  const w = size < 80 ? 1.5 : 1.05; // strokes stay visible on a small coin
  const face = `url(#${id}-face)`;
  const field = `url(#${id}-field)`;
  const showLegend = size >= 90;
  const relief = size >= 50; // the light catching the edge of the relief; too fine to see on the smallest coins
  const beads = size >= 40 ? Array.from({ length: 44 }, (_, i) => { const t = (i / 44) * Math.PI * 2; return `<circle cx="${(50 + 45.4 * Math.cos(t)).toFixed(2)}" cy="${(50 + 45.4 * Math.sin(t)).toFixed(2)}" r="0.95" fill="${c.lo}"/>`; }).join('') : '';
  const h = hash(sp.legend);
  // the bust: a toga's folds, or a cuirass with the cloak's brooch on the shoulder
  const bust = sp.armour
    ? `<path d="M 22 96 C 28 82, 40 76, 51 76.6 C 62 76.2, 72 79, 80 96 Z" fill="${face}" stroke="${c.ink}" stroke-width="${w}"/><path d="M 30 86 C 40 81.6, 60 81.6, 72 87" fill="none" stroke="${c.ink}" stroke-width="${w * 0.7}"/><circle cx="66" cy="81.6" r="2.4" fill="${c.hi}" stroke="${c.ink}" stroke-width="${w * 0.7}"/>`
    : `<path d="M 22 96 C 28 82, 40 76, 51 76.6 C 62 76.2, 72 79, 80 96 Z" fill="${face}" stroke="${c.ink}" stroke-width="${w}"/><path d="M 36 82 C 44 78.8, 52 79.8, 58 85 M 46 85 C 53 83.4, 61 84.6, 67 90" fill="none" stroke="${c.ink}" stroke-width="${w * 0.7}"/>`;
  const amulet = sp.amulet === 'bulla'
    ? `<path d="M 55.2 74.6 C 56.4 76.6, 57.6 77.6, 59 77.8" fill="none" stroke="${c.ink}" stroke-width="${w * 0.6}"/><circle cx="59.4" cy="80.2" r="2.6" fill="${PALETTE.gold.hi}" stroke="${c.ink}" stroke-width="${w * 0.7}"/>`
    : sp.amulet === 'lunula'
      ? `<path d="M 56.6 79 a 2.8 2.8 0 1 0 5.4 0 a 2.2 2.2 0 1 1 -5.4 0 Z" fill="${PALETTE.gold.hi}" stroke="${c.ink}" stroke-width="${w * 0.6}"/>`
      : '';
  const legend = showLegend
    ? `<path id="${id}-rim-${h}" d="M 17.14 71.92 A 39.5 39.5 0 1 1 82.86 71.92" fill="none"/><text font-family="Cinzel, 'Trajan Pro', Georgia, serif" font-size="6.6" letter-spacing="0.45" fill="${c.ink}" opacity="0.85"><textPath href="#${id}-rim-${h}" startOffset="50%" text-anchor="middle">${sp.legend}</textPath></text>`
    : '';
  return `<svg viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">`
    + `<defs><radialGradient id="${id}-disc" cx="36%" cy="30%" r="75%"><stop offset="0" stop-color="${c.hi}"/><stop offset="0.55" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.lo}"/></radialGradient>`
    + `<radialGradient id="${id}-field" cx="40%" cy="34%" r="70%"><stop offset="0" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.lo}"/></radialGradient>`
    + `<linearGradient id="${id}-face" x1="0.2" y1="0.1" x2="0.85" y2="0.95"><stop offset="0" stop-color="${c.hi}"/><stop offset="0.6" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.lo}"/></linearGradient>`
    + `<clipPath id="${id}-clip-${h}"><circle cx="50" cy="50" r="43.4"/></clipPath>`
    + (relief ? `<filter id="${id}-relief" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="0.9" result="b"/><feSpecularLighting in="b" surfaceScale="2.2" specularConstant="0.7" specularExponent="16" lighting-color="${c.hi}" result="sp"><feDistantLight azimuth="225" elevation="40"/></feSpecularLighting><feComposite in="sp" in2="SourceAlpha" operator="in" result="lit"/><feComposite in="SourceGraphic" in2="lit" operator="arithmetic" k1="0" k2="1" k3="0.55" k4="0"/></filter>` : '')
    + `</defs>`
    + `<circle cx="50" cy="50" r="49.4" fill="url(#${id}-disc)"/>`
    + `<circle cx="50" cy="50" r="43.6" fill="${field}" stroke="${c.lo}" stroke-width="${w * 0.6}" opacity="0.95"/>`
    + beads
    // with a legend round the rim the head is struck a little smaller, so the letters never cut across the hair
    + `<g clip-path="url(#${id}-clip-${h})"><g transform="${showLegend ? 'translate(-3.2 -1.6) scale(1.06)' : 'translate(-6.24 -5.6) scale(1.12)'}"${relief ? ` filter="url(#${id}-relief)"` : ''}>`
    + faceMarkup(sp, c, w, face, h, false)
    + `</g>`
    + bust
    + amulet
    + `</g>`
    + legend
    + `</svg>`;
}

/** How black the hearth smoke of the atrium has turned an old mask ("fumosae imagines", Cicero In Pisonem 1; Juvenal 8.8). */
export type Smoke = 0 | 1 | 2;
const WAX: Record<Smoke, { lo: string; mid: string; hi: string; ink: string }> = {
  0: { lo: '#a07a48', mid: '#dcc08a', hi: '#f7ead0', ink: '#5a3d1c' },
  1: { lo: '#86613a', mid: '#c4a06a', hi: '#e6cf9f', ink: '#4a3016' },
  2: { lo: '#5e4128', mid: '#977650', hi: '#bfa078', ink: '#33200d' },
};
export const smokeOf = (yearsDead: number | undefined): Smoke => (yearsDead == null || yearsDead < 40 ? 0 : yearsDead < 120 ? 1 : 2);

/**
 * The wax mask (imago) of a man who held curule office, as Polybius saw them (6.53): a likeness true in shape and colour,
 * kept in a little wooden shrine in the atrium, its titles painted beneath. It is his own face, as it was when he died;
 * the dead man's eyes are closed. The band is the colour of his highest office.
 */
export function waxSvg(sp: CoinSpec, living: boolean, smoke: Smoke, band: string): string {
  const key = `wax|${living ? 1 : 0}|${smoke}|${band}|${JSON.stringify(sp)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = WAX[smoke];
  const id = `wax-${smoke}`;
  const face = `url(#${id}-face)`;
  const mask: CoinSpec = { ...sp, armour: false, amulet: 'none', veiled: false };
  const w = 1.35;
  const toga = `<path d="M 22 96 C 28 82, 40 76, 51 76.6 C 62 76.2, 72 79, 80 96 Z" fill="${face}" stroke="${c.ink}" stroke-width="${w}"/><path d="M 36 82 C 44 78.8, 52 79.8, 58 85 M 46 85 C 53 83.4, 61 84.6, 67 90" fill="none" stroke="${c.ink}" stroke-width="${w * 0.7}"/>`;
  const out = `<svg viewBox="0 0 100 122" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">`
    + `<defs><linearGradient id="${id}-face" x1="0.2" y1="0.1" x2="0.85" y2="0.95"><stop offset="0" stop-color="${c.hi}"/><stop offset="0.6" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.lo}"/></linearGradient>`
    + `<clipPath id="wax-niche"><path d="M 11 114 L 11 37 L 50 13.6 L 89 37 L 89 114 Z"/></clipPath></defs>`
    // the shrine: dark wood with a gable, its doors open
    + `<path d="M 3 121 L 3 33 L 50 3.5 L 97 33 L 97 121 Z" fill="#5a3d27" stroke="#2b1d14" stroke-width="1.2" stroke-linejoin="round"/>`
    + `<path d="M 7 33.6 L 50 7.6 L 93 33.6" fill="none" stroke="#8a6440" stroke-width="1.2"/>`
    + `<path d="M 11 114 L 11 37 L 50 13.6 L 89 37 L 89 114 Z" fill="${living ? '#3b281b' : '#24170f'}"/>`
    + `<g clip-path="url(#wax-niche)"><g transform="translate(-1 6)"><g transform="translate(-6.24 -5.6) scale(1.12)">`
    + faceMarkup(mask, c, w, face, hash(sp.legend), !living)
    + `</g>`
    + toga
    + `</g></g>`
    // the titulus: his honours painted on a band beneath
    + `<rect x="11" y="104" width="78" height="10" fill="${band}"/><path d="M 18 109 H 82" stroke="#f3e3bb" stroke-width="1" stroke-dasharray="5 2.5" opacity="0.7"/>`
    + `</svg>`;
  if (cache.size > 400) cache.clear();
  cache.set(key, out);
  return out;
}
