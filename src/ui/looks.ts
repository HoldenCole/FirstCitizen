// How a person looks: which of the rendered faces, hair, beards and clothes (ui/castArt.ts) he wears, and in what colours.
// Face, skin, eyes and hair colour run in the blood: each comes from the father, the mother or the person's own stock.
// Hair, beard and dress follow the fashion of the year, his age and his rank, as on the coin (ui/coinSvg.ts). Anything
// the player has chosen (Person.look) comes first, and is passed on to the children. Pure functions of the state.
import type { GameState, Look, Person } from '../engine/types';
import { coinSpec, hash } from './coinSvg';

export const MEN = 36, WOMEN = 24, LINES = 12;
export type Age = 't' | 'c' | 'y' | 'a' | 'b' | 'd' | 'e';

export interface Swatch { id: string; name: string; rgb: [number, number, number] }
const sw = (id: string, name: string, r: number, g: number, b: number): Swatch => ({ id, name, rgb: [r, g, b] });
export const SKINS = [sw('fair', 'Fair', 255, 247, 242), sw('light', 'Light', 252, 238, 226), sw('olive', 'Olive', 240, 220, 198), sw('tan', 'Tanned', 220, 193, 166), sw('brown', 'Brown', 192, 156, 130), sw('dark', 'Dark brown', 158, 121, 98), sw('deep', 'Deep brown', 122, 90, 73)];
export const HUES = [sw('black', 'Black', 50, 41, 39), sw('dark', 'Dark brown', 88, 61, 46), sw('brown', 'Brown', 124, 86, 58), sw('chestnut', 'Chestnut', 138, 74, 45), sw('red', 'Red', 186, 92, 50), sw('fair', 'Fair', 206, 162, 104), sw('golden', 'Golden', 236, 196, 118), sw('grey', 'Grey', 158, 154, 150), sw('white', 'White', 238, 236, 232)];
export const EYES = [{ id: 'brown', name: 'Brown' }, { id: 'hazel', name: 'Hazel' }, { id: 'grey', name: 'Grey' }, { id: 'blue', name: 'Blue' }];
export const CLOTHS = [sw('white', 'Undyed wool', 250, 240, 220), sw('madder', 'Madder red', 214, 84, 58), sw('ochre', 'Ochre', 216, 172, 84), sw('blue', 'Woad blue', 88, 134, 168), sw('green', 'Green', 124, 150, 92), sw('rose', 'Heather', 176, 112, 138), sw('saffron', 'Saffron', 240, 176, 66), sw('brown', 'Brown wool', 150, 112, 82), sw('sea', 'Sea green', 92, 156, 146), sw('grape', 'Dark plum', 118, 62, 88)];
export const WALLS = [sw('umber', 'Umber', 98, 78, 66), sw('red', 'Pompeian red', 128, 48, 36), sw('teal', 'Sea green', 58, 90, 88), sw('ochre', 'Ochre', 132, 104, 56), sw('blue', 'Blue', 64, 76, 104), sw('plum', 'Plum', 92, 62, 82), sw('stone', 'Pale stone', 172, 162, 144)];

type Options = readonly (readonly [string, string])[];
export const HAIRS: Record<'m' | 'f' | 'b' | 'g', Options> = {
  m: [['curls', 'Short curls'], ['fringe', 'Combed forward'], ['crop', 'Cropped close'], ['locks', 'Thick locks'], ['swept', 'Swept back'], ['long', 'Long'], ['receding', 'Receding'], ['bald', 'Bald crown'], ['none', 'Shaven head']],
  f: [['knot', 'Parted, in a knot'], ['nodus', 'Rolled at the brow'], ['tower', 'Piled curls'], ['waves', 'Waved'], ['crown', 'Plaited crown'], ['loose', 'Loose']],
  b: [['short', 'Short'], ['curls', 'Curls']],
  g: [['knot', 'In a knot'], ['loose', 'Loose']],
};
export const BEARDS: Options = [['none', 'Shaven'], ['stubble', 'Stubble'], ['short', 'Short beard'], ['full', 'Full beard'], ['long', 'Philosopher\'s beard']];
export const DRESSES: Record<'m' | 'f', Options> = { m: [['toga', 'Toga'], ['tunic', 'Tunic'], ['cloak', 'Tunic and cloak']], f: [['stola', 'Stola'], ['palla', 'Stola and palla']] };

/** the stock of each bloodline: skin, eyes, hair (as scripts/portraits/cast.py shaped their faces) */
const STOCK: [number, string, string][] = [[1, 'brown', 'dark'], [2, 'brown', 'black'], [1, 'hazel', 'brown'], [1, 'grey', 'dark'], [5, 'brown', 'black'], [0, 'hazel', 'chestnut'], [2, 'brown', 'dark'], [0, 'blue', 'fair'], [4, 'brown', 'black'], [1, 'brown', 'brown'], [1, 'grey', 'dark'], [3, 'hazel', 'black']];

export interface Blood { line: number; skin: number; eyes: string; hue: string }
const perLine = (female: boolean) => (female ? WOMEN : MEN) / LINES;
/** What runs in his blood. The save forgets outsiders long dead (engine/prune.ts) but not the parents of the living nor
 *  anyone of the player's house, so blood is followed down the generations in the house and one step elsewhere: a face
 *  must never change by itself. */
export function bloodOf(s: GameState, p: Person, depth = 0): Blood {
  const h = hash(`${p.id}~blood`), st = STOCK[h % LINES];
  const own: Blood = { line: h % LINES, skin: st[0], eyes: st[1], hue: st[2] };
  const house = p.familyId === s.playerFamilyId;
  const parent = (id: string | undefined) => { const q = id && depth < 8 && (depth === 0 || house) ? s.people[id] : undefined; return q && bloodOf(s, q, depth + 1); };
  const f = parent(p.fatherId), m = parent(p.motherId);
  const from = <K extends keyof Blood>(k: K): Blood[K] => { const x = hash(`${p.id}~${k}`) % 100; return f && (x < 50 || !m) ? f[k] : m ? m[k] : own[k]; };
  const b: Blood = { line: from('line'), skin: from('skin'), eyes: from('eyes'), hue: from('hue') };
  // skin lies between the parents'
  if (f && m) b.skin = Math.round((f.skin + m.skin) / 2 + ((hash(`${p.id}~tone`) % 3) - 1) * 0.4);
  const l = p.look;
  if (l) {
    if (l.face != null) b.line = Math.floor(l.face / perLine(p.gender === 'f'));
    if (l.skin != null) b.skin = l.skin;
    if (l.eyes) b.eyes = l.eyes;
    if (l.hue && l.hue !== 'grey' && l.hue !== 'white') b.hue = l.hue;
  }
  return b;
}

/** everything needed to draw one portrait */
export interface Portrayed { female: boolean; face: string; /** the same face when older, and how far he has gone towards it (0 to 1) */ older?: { face: string; by: number }; skin: number[]; eyes: string; hair?: string; hairRgb: number[]; beard?: string; beardRgb: number[]; dress: { part: string; rgb?: number[] }[]; wreath?: string; wall: number[] }

const byId = (l: Swatch[], id: string) => (l.find((x) => x.id === id) ?? l[0]).rgb;
const mix = (a: number[], b: number[], t: number) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
const at = <T,>(l: readonly T[], i: number): T => l[((i % l.length) + l.length) % l.length];

export const ageBand = (a: number, female: boolean): Age => (a < 4 ? 't' : a < 14 ? 'c' : a < 25 ? 'y' : a < (female ? 39 : 37) ? 'a' : a < (female ? 57 : 50) ? 'b' : female || a >= 65 ? 'e' : 'd');
export const faceIndex = (s: GameState, p: Person): number => { const n = perLine(p.gender === 'f'); return p.look?.face ?? bloodOf(s, p).line * n + (hash(`${p.id}~face`) % n); };
export const yearsOld = (s: GameState, p: Person): number => {
  const when = !p.alive && p.deathYear != null ? p.deathYear : s.year;
  const a = when - p.birthYear - (p.birthYear < 0 && when > 0 ? 1 : 0);
  return p.alive && s.month < p.birthMonth ? a - 1 : a;
};

/** The years between two rendered ages: the older face laid over the younger, a tenth at a time, so no decade passes unmarked. */
export function ageing(a: number, female: boolean): { band: Age; by: number } | undefined {
  const [from, to, band]: [number, number, Age] = female ? [27, 60, 'e'] : [23, 65, 'e'];
  const by = Math.round(Math.max(0, Math.min(1, (a - from) / (to - from))) ** 1.05 * 10) / 10;
  return by > 0 && ageBand(a, female) !== band ? { band, by } : undefined;
}

/** what each part would be if the player left it to fashion, age and rank */
export function fashion(s: GameState, p: Person): { hair: string; beard: string; dress: string } {
  const sp = coinSpec(s, p), h = hash(p.id), female = p.gender === 'f';
  const when = !p.alive && p.deathYear != null ? p.deathYear : s.year, a = yearsOld(s, p);
  if (sp.child) return { hair: female ? (h % 2 ? 'knot' : 'loose') : h % 2 ? 'short' : 'curls', beard: 'none', dress: female ? 'stola' : 'tunic' };
  if (female && (h >>> 5) % 3 === 1 && sp.hair === 'bun') return { hair: (h >>> 9) % 2 ? 'waves' : 'crown', beard: 'none', dress: p.spouseId || a >= 28 ? 'palla' : 'stola' };
  if (female) return { hair: ({ nodus: 'nodus', bun: 'knot', orbis: 'tower', faustina: 'waves', plait: 'crown' } as Record<string, string>)[sp.hair] ?? 'knot', beard: 'none', dress: p.spouseId || a >= 28 ? 'palla' : 'stola' };
  const hair = sp.hair === 'curls' ? (when >= 117 ? 'locks' : 'curls') : sp.hair === 'crop' || sp.hair === 'receding' || sp.hair === 'bald' ? sp.hair : 'fringe';
  // not every man goes to the fashionable barber
  const own = hair === 'receding' || hair === 'bald' ? hair : [hair, hair, 'fringe', 'crop', 'swept', hair, 'locks'][(h >>> 5) % 7];
  const beard = sp.stubble ? (h % 3 ? 'stubble' : 'short') : sp.beard ? (a < 24 ? 'stubble' : a >= 50 && h % 5 === 0 ? 'long' : h % 3 === 0 ? 'short' : 'full') : 'none';
  return { hair: own, beard, dress: sp.armour ? 'cloak' : 'toga' };
}

/** the wall behind him when nobody has chosen one */
export const wallOf = (p: Person): number => (hash(p.id) >>> 7) % 6;
const CURULE = new Set(['consul', 'praetor', 'censor', 'dictator']);
export function portray(s: GameState, p: Person): Portrayed {
  const sp = coinSpec(s, p), female = p.gender === 'f', h = hash(p.id), b = bloodOf(s, p), l = p.look ?? {}, a = yearsOld(s, p), auto = fashion(s, p);
  const who = sp.child ? (female ? 'g' : 'b') : female ? 'f' : 'm';
  const small = a < 4; // one face to a bloodline, boy or girl (scripts/portraits/cast.py)
  const wears = (list: readonly (readonly [string, string])[], want: string | undefined, or: string) => (want && list.some((x) => x[0] === want) ? want : or);
  const hair = small ? (h % 2 ? 'down' : 'curls') : wears(HAIRS[who], l.hair, auto.hair);
  const beard = who === 'm' && a >= 16 ? wears(BEARDS, l.beard, auto.beard) : 'none';
  const dress = sp.child ? auto.dress : wears(DRESSES[female ? 'f' : 'm'], l.dress, auto.dress);
  // hair greys between the late thirties and seventy, sooner in some, unless it is dyed
  const grey = l.dyed ? 0 : Math.max(0, Math.min(1, (a - 37 - (h % 12)) / 24));
  const hue = byId(HUES, l.hue ?? b.hue), hairRgb = mix(hue, HUES[8].rgb, grey * 0.9);
  const cloth = at(CLOTHS, l.cloth ?? (female ? 1 + (h % 9) : h % 3 ? 0 : 7)).rgb, wrap = at(CLOTHS, l.wrap ?? (female ? 1 + ((h >>> 4) % 9) : 1)).rgb;
  const caesar = s.princepsId === p.id || p.offices.some((o) => o.office === 'princeps');
  const wide = !sp.child && !!p.currentOffice && CURULE.has(p.currentOffice);
  const parts: Portrayed['dress'] = small ? [{ part: 'i_tunic', rgb: cloth }] : sp.child ? [{ part: `${who}_${female ? 'stola' : a < 7 || sp.metal === 'bronze' ? 'tunic' : 'praetexta'}`, rgb: female || a < 7 || sp.metal === 'bronze' ? cloth : undefined }]
    : female ? [{ part: 'f_stola', rgb: cloth }, ...(dress === 'palla' ? [{ part: 'f_palla', rgb: wrap }] : [])]
    : dress === 'toga' ? [{ part: caesar ? 'm_picta' : wide || a < 16 ? 'm_praetexta' : 'm_toga' }]
    : [{ part: 'm_tunic', rgb: cloth }, ...(dress === 'cloak' ? [{ part: 'm_cloak', rgb: wrap }] : [])];
  const line = `${female ? 'f' : 'm'}_${Math.floor(faceIndex(s, p) / perLine(female))}_${faceIndex(s, p) % perLine(female)}`, late = a >= 16 ? ageing(a, female) : undefined;
  return {
    female, face: small ? `i_${Math.floor(faceIndex(s, p) / perLine(female))}_0_t` : `${line}_${ageBand(a, female)}`, ...(late ? { older: { face: `${line}_${late.band}`, by: late.by } } : {}),
    skin: at(SKINS, l.skin ?? b.skin).rgb, eyes: l.eyes ?? b.eyes,
    hair: hair === 'none' ? undefined : `${small ? 'i' : who}_${hair}`, hairRgb, beard: beard === 'none' ? undefined : `m_${beard}`, beardRgb: mix(hue, HUES[8].rgb, Math.min(1, grey * 1.15) * 0.9),
    dress: parts, wreath: female || sp.crown === 'none' ? undefined : sp.crown === 'diadem' ? 'gold' : 'laurel', wall: at(WALLS, l.wall ?? wallOf(p)).rgb,
  };
}

/** Change one or more things about a person's looks; undefined gives that part back to blood and fashion. */
export function setLook(p: Person, x: Partial<Look>): void {
  const l = { ...p.look, ...x };
  for (const k of Object.keys(l) as (keyof Look)[]) if (l[k] === undefined || l[k] === false) delete l[k];
  if (Object.keys(l).length) p.look = l; else delete p.look;
}
