// How a person looks: which of the rendered faces, hair, beards and clothes (ui/castArt.ts) he wears, and in what colours.
// Face, skin, eyes and hair colour run in the blood: each comes from the father, the mother or the person's own stock.
// Hair, beard and dress follow the fashion of the year, his age and his rank, as on the coin (ui/coinSvg.ts). Anything
// the player has chosen (Person.look) comes first, and is passed on to the children. Pure functions of the state.
import type { GameState, Look, Person } from '../engine/types';
import { firstKey } from '../data/contemporaries';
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
  f: [['knot', 'Parted, in a knot'], ['nodus', 'Rolled at the brow'], ['tower', 'Piled curls'], ['waves', 'Waved'], ['crown', 'Plaited crown'], ['melon', 'Combed back in ribs'], ['ringlets', 'Long ringlets'], ['low', 'Waved over the ears'], ['topknot', 'Knot on the crown'], ['plain', 'Drawn back plain'], ['loose', 'Loose']],
  b: [['short', 'Short'], ['curls', 'Curls']],
  g: [['knot', 'In a knot'], ['loose', 'Loose']],
};
export const BEARDS: Options = [['none', 'Shaven'], ['stubble', 'Cropped beard'], ['short', 'Short beard'], ['full', 'Full beard'], ['long', 'Philosopher\'s beard']];
export const DRESSES: Record<'m' | 'f', Options> = { m: [['toga', 'Toga'], ['tunic', 'Tunic'], ['cloak', 'Tunic and cloak']], f: [['stola', 'Stola'], ['palla', 'Stola and palla'], ['mantle', 'Palla over the head']] };
export const JEWELS: Options = [['none', 'None'], ['glass', 'Blue glass earrings'], ['pearls', 'Pearls'], ['gold', 'Gold and emeralds']];

/** the stock of each bloodline: skin, eyes, hair (as scripts/portraits/cast.py shaped their faces) */
const STOCK: [number, string, string][] = [[1, 'brown', 'dark'], [2, 'brown', 'black'], [1, 'hazel', 'brown'], [1, 'grey', 'dark'], [5, 'brown', 'black'], [0, 'hazel', 'chestnut'], [2, 'brown', 'dark'], [0, 'blue', 'fair'], [4, 'brown', 'black'], [1, 'brown', 'brown'], [1, 'grey', 'dark'], [3, 'hazel', 'black']];

/** Everybody the game draws belongs to a Roman or an Italian house, so ten of the twelve bloodlines are shared out among them. The
 *  two dark ones came from Africa and the far south: one or two families in a hundred, and never a patrician house or a man of history. A player may choose any. */
const SOUTH: readonly number[] = [4, 8];
const ITALY: readonly number[] = STOCK.map((_, i) => i).filter((i) => !SOUTH.includes(i));
const lineOf = (who: string, old: boolean): number => { const l = hash(`${who}~blood`) % LINES, k = hash(`${who}~from`) >>> 8; return !SOUTH.includes(l) || (!old && k % 10 === 0) ? l : ITALY[(k >>> 4) % ITALY.length]; };

/** A man of history has one face in every game (R599); everybody else has his own in this one. */
const sameMan = (p: Person): string => (p.hist ? firstKey(p.hist) : p.id);
export interface Blood { line: number; skin: number; eyes: string; hue: string }
const perLine = (female: boolean) => (female ? WOMEN : MEN) / LINES;
/** What runs in his blood. The save forgets outsiders long dead (engine/prune.ts) but not the parents of the living nor
 *  anyone of the player's house, so blood is followed down the generations in the house and one step elsewhere. Kin come and
 *  go, though (a mother bought free, a wife gone back to her father, a grandfather forgotten), and a face must never change
 *  by itself: what a person was first drawn with is written on him (Person.blood, keepBlood) and holds. */
export function bloodOf(s: GameState, p: Person, depth = 0): Blood {
  const old = !!p.hist || !!s.families[p.familyId]?.patrician, line = lineOf(sameMan(p), old), st = STOCK[line];
  const own: Blood = { line, skin: p.hist ? Math.min(2, st[0]) : st[0], eyes: st[1], hue: st[2] };
  const kept = p.blood === undefined ? undefined : unpack(p.blood);
  if ((p.hist || kept) && !p.look) return kept ?? own;
  const house = p.familyId === s.playerFamilyId;
  const parent = (id: string | undefined) => { const q = !kept && id && depth < 8 && (depth === 0 || house) ? s.people[id] : undefined; return q && bloodOf(s, q, depth + 1); };
  const f = parent(p.fatherId), m = parent(p.motherId);
  const from = <K extends keyof Blood>(k: K): Blood[K] => { const x = hash(`${p.id}~${k}`) % 100; return f && (x < 50 || !m) ? f[k] : m ? m[k] : own[k]; };
  const b: Blood = kept ?? { line: from('line'), skin: from('skin'), eyes: from('eyes'), hue: from('hue') };
  // skin lies between the parents'
  if (f && m) b.skin = Math.round((f.skin + m.skin) / 2 + ((hash(`${p.id}~tone`) % 3) - 1) * 0.4);
  // a mother from the south does not darken a patrician house, unless the player chose such a face for one of the parents
  const chosen = (q: Person | undefined): boolean => !!q?.look && ((q.look.skin ?? 0) >= 4 || (q.look.face != null && SOUTH.includes(Math.floor(q.look.face / perLine(q.gender === 'f')))));
  if (old && !kept && !chosen(s.people[p.fatherId ?? '']) && !chosen(s.people[p.motherId ?? ''])) { if (SOUTH.includes(b.line)) b.line = line; b.skin = Math.min(3, b.skin); }
  const l = p.look;
  if (l) {
    if (l.face != null) b.line = Math.floor(l.face / perLine(p.gender === 'f'));
    if (l.skin != null) b.skin = l.skin;
    if (l.eyes) b.eyes = l.eyes;
    if (l.hue && l.hue !== 'grey' && l.hue !== 'white') b.hue = l.hue;
  }
  return b;
}

/** a person's blood in one number, so that a save of two thousand people stays small */
const pack = (b: Blood): number => b.line + LINES * (b.skin + SKINS.length * (EYES.findIndex((x) => x.id === b.eyes) + EYES.length * HUES.findIndex((x) => x.id === b.hue)));
const unpack = (n: number): Blood => { const k = Math.floor(n / LINES), e = Math.floor(k / SKINS.length); return { line: n % LINES, skin: k % SKINS.length, eyes: EYES[e % EYES.length].id, hue: HUES[Math.floor(e / EYES.length)].id }; };
/** Writes on everybody who has none yet the blood he is drawn with, before he is first drawn (ui/store.ts). His own choice of
 *  looks (Person.look) stays apart from it and comes first. */
export function keepBlood(s: GameState): void {
  const bare: Person[] = Object.values(s.people).filter((p) => p.blood === undefined);
  // all are read before any is written, so that the order of the register does not matter
  const found = bare.map((p) => pack(bloodOf(s, p)));
  bare.forEach((p, i) => { p.blood = found[i]; });
}

/** everything needed to draw one portrait */
export interface Portrayed { female: boolean; face: string; /** the same face when older, and how far he has gone towards it (0 to 1) */ older?: { face: string; by: number }; skin: number[]; eyes: string; hair?: string; hairRgb: number[]; beard?: string; beardRgb: number[]; dress: { part: string; rgb?: number[] }[]; wreath?: string; jewel?: string; /** the palla drawn up over the head, in its colour */ veil?: number[]; wall: number[]; /** how he looks at you: warmly (1), or coldly (-1) */ mood?: 1 | -1 }

const byId = (l: Swatch[], id: string) => (l.find((x) => x.id === id) ?? l[0]).rgb;
const mix = (a: number[], b: number[], t: number) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
const at = <T,>(l: readonly T[], i: number): T => l[((i % l.length) + l.length) % l.length];

export const ageBand = (a: number, female: boolean): Age => (a < 4 ? 't' : a < 14 ? 'c' : a < 25 ? 'y' : a < (female ? 39 : 37) ? 'a' : a < (female ? 57 : 50) ? 'b' : female || a >= 65 ? 'e' : 'd');
export const faceIndex = (s: GameState, p: Person): number => { const n = perLine(p.gender === 'f'); return p.look?.face ?? bloodOf(s, p).line * n + (hash(`${sameMan(p)}~face`) % n); };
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

/** how women dressed their hair under each fashion (the names of the fashions are the coins': ui/coinSvg.ts): the ribbed style and
 *  the plain knot until Octavia's roll at the brow; Agrippina's ringlets; the Flavian tower; Faustina's waves, and her knot on the crown; the late plait */
const HERS: Record<string, string[]> = { old: ['knot', 'melon', 'low', 'topknot', 'melon', 'waves'], nodus: ['nodus', 'knot', 'melon', 'nodus', 'low', 'topknot'], bun: ['ringlets', 'knot', 'low', 'waves', 'crown', 'ringlets'], orbis: ['tower', 'low', 'tower', 'crown', 'knot'], faustina: ['waves', 'topknot', 'low', 'waves', 'melon'], plait: ['crown', 'melon', 'low', 'crown', 'waves'] };

/** what each part would be if the player left it to fashion, age and rank */
export function fashion(s: GameState, p: Person): { hair: string; beard: string; dress: string; jewel?: string } {
  const sp = coinSpec(s, p), h = hash(p.id), female = p.gender === 'f';
  const when = !p.alive && p.deathYear != null ? p.deathYear : s.year, a = yearsOld(s, p);
  if (sp.child) return { hair: female ? (h % 2 ? 'knot' : 'loose') : h % 2 ? 'short' : 'curls', beard: 'none', dress: female ? 'stola' : 'tunic' };
  if (female) {
    // each woman has her own way within the fashion of her years; the old and the poor draw it back plain
    const poor = (s.families[p.familyId]?.prestige ?? 0) < 12, covered = a >= 48 && h % 5 < 2;
    const ways = HERS[sp.hair === 'nodus' && when < -45 ? 'old' : sp.hair] ?? HERS.bun, hair = covered || (a >= 56 && h % 2) || (poor && h % 3) ? (h % 4 ? 'plain' : 'knot') : at(a >= 40 ? ways.filter((x) => x !== 'topknot') : ways, h >>> 9);
    return { hair, beard: 'none', dress: covered ? 'mantle' : p.spouseId || a >= 28 ? 'palla' : 'stola', jewel: a < 15 ? 'none' : poor ? (h % 4 ? 'none' : 'glass') : at(['none', 'glass', 'pearls', 'gold', 'pearls', 'none'], h >>> 11) };
  }
  const hair = sp.hair === 'curls' ? (when >= 117 ? 'locks' : 'curls') : sp.hair === 'crop' || sp.hair === 'receding' || sp.hair === 'bald' ? sp.hair : 'fringe';
  // not every man goes to the fashionable barber
  const own = hair === 'receding' || hair === 'bald' ? hair : [hair, hair, 'fringe', 'crop', 'swept', hair, 'locks'][(h >>> 5) % 7];
  const beard = sp.stubble ? (h % 3 ? 'stubble' : 'short') : sp.beard ? (a < 24 ? 'stubble' : a >= 50 && h % 5 === 0 ? 'long' : h % 3 === 0 ? 'short' : 'full') : 'none';
  // the toga is a citizen's: a Thracian or a Gaul in the auxiliary cohorts has a tunic and a cloak until he is made one
  const alien = !!s.flags?.peregrinus && s.sflags?.background === 'provincial' && p.familyId === s.playerFamilyId;
  return { hair: own, beard, dress: sp.armour || alien ? 'cloak' : 'toga' };
}

/** the wall behind him when nobody has chosen one */
export const wallOf = (p: Person): number => (hash(p.id) >>> 7) % 6;
const CURULE = new Set(['consul', 'praetor', 'censor', 'dictator']);
/** What shows in a face: what this man thinks of you; in your own, only a hard time. */
export const moodOf = (s: GameState, p: Person): 1 | -1 | 0 => (!p.alive ? 0 : p.id === s.playerId ? (s.player.stress >= 70 ? -1 : 0) : p.opinion >= 30 ? 1 : p.opinion <= -15 ? -1 : 0);
export function portray(s: GameState, p: Person): Portrayed {
  const sp = coinSpec(s, p), female = p.gender === 'f', h = hash(p.id), b = bloodOf(s, p), l = p.look ?? {}, a = yearsOld(s, p), auto = fashion(s, p);
  const who = sp.child ? (female ? 'g' : 'b') : female ? 'f' : 'm';
  const small = a < 4; // one face to a bloodline, boy or girl (scripts/portraits/cast.py)
  const wears = (list: readonly (readonly [string, string])[], want: string | undefined, or: string) => (want && list.some((x) => x[0] === want) ? want : or);
  const hair = small ? (h % 2 ? 'down' : 'curls') : wears(HAIRS[who], l.hair, auto.hair);
  const beard = who === 'm' && a >= 16 ? wears(BEARDS, l.beard, auto.beard) : 'none';
  const dress = sp.child ? auto.dress : wears(DRESSES[female ? 'f' : 'm'], l.dress, auto.dress);
  const jewel = wears(JEWELS, l.jewel, auto.jewel ?? 'none');
  // hair greys between the late thirties and seventy, sooner in some, unless it is dyed
  const grey = l.dyed ? 0 : Math.max(0, Math.min(1, (a - 37 - (h % 12)) / 24));
  const hue = byId(HUES, l.hue ?? b.hue), hairRgb = mix(hue, HUES[8].rgb, grey * 0.9);
  const cloth = at(CLOTHS, l.cloth ?? (female ? 1 + (h % 9) : h % 3 ? 0 : 7)).rgb, wrap = at(CLOTHS, l.wrap ?? (female ? 1 + ((h >>> 4) % 9) : 1)).rgb;
  const caesar = s.princepsId === p.id || p.offices.some((o) => o.office === 'princeps');
  const wide = !sp.child && !!p.currentOffice && CURULE.has(p.currentOffice);
  const parts: Portrayed['dress'] = small ? [{ part: 'i_tunic', rgb: cloth }] : sp.child ? [{ part: `${who}_${female ? 'stola' : a < 7 || sp.metal === 'bronze' ? 'tunic' : 'praetexta'}`, rgb: female || a < 7 || sp.metal === 'bronze' ? cloth : undefined }]
    : female ? [{ part: 'f_stola', rgb: cloth }, ...(dress !== 'stola' ? [{ part: 'f_palla', rgb: wrap }] : [])]
    : dress === 'toga' ? [{ part: caesar ? 'm_picta' : wide || a < 16 ? 'm_praetexta' : 'm_toga' }]
    : [{ part: 'm_tunic', rgb: cloth }, ...(dress === 'cloak' ? [{ part: 'm_cloak', rgb: wrap }] : [])];
  const line = `${female ? 'f' : 'm'}_${Math.floor(faceIndex(s, p) / perLine(female))}_${faceIndex(s, p) % perLine(female)}`, late = a >= 16 ? ageing(a, female) : undefined;
  const mood = moodOf(s, p);
  return {
    ...(mood && !small ? { mood } : {}),
    female, face: small ? `i_${Math.floor(faceIndex(s, p) / perLine(female))}_0_t` : `${line}_${ageBand(a, female)}`, ...(late ? { older: { face: `${line}_${late.band}`, by: late.by } } : {}),
    skin: at(SKINS, l.skin ?? b.skin).rgb, eyes: l.eyes ?? b.eyes,
    hair: hair === 'none' ? undefined : `${small ? 'i' : who}_${hair}`, hairRgb, beard: beard === 'none' ? undefined : `m_${beard}`, beardRgb: mix(hue, HUES[8].rgb, Math.min(1, grey * 1.15) * 0.9),
    ...(who === 'f' && jewel !== 'none' ? { jewel } : {}), ...(who === 'f' && dress === 'mantle' ? { veil: wrap } : {}),
    dress: parts, wreath: female || sp.crown === 'none' ? undefined : sp.crown === 'diadem' ? 'gold' : 'laurel', wall: at(WALLS, l.wall ?? wallOf(p)).rgb,
  };
}

/** Change one or more things about a person's looks; undefined gives that part back to blood and fashion. */
export function setLook(p: Person, x: Partial<Look>): void {
  const l = { ...p.look, ...x };
  for (const k of Object.keys(l) as (keyof Look)[]) if (l[k] === undefined || l[k] === false) delete l[k];
  if (Object.keys(l).length) p.look = l; else delete p.look;
}

/** What sets each face apart, in the order they were made (the genes in scripts/portraits/cast.py): three men, or two women, to a bloodline. */
export const FACES_M = ['wide-set eyes, thin lips', 'small mouth, flared nostrils', 'small mouth, upturned nose', 'heavy jaw, hooked nose', 'hollow cheeks, broad nose', 'high forehead, close-set eyes',
  'long face, bowed nose', 'narrow face, strong jaw', 'cleft chin, narrow eyes', 'lean face, drooping nose', 'lean face, short chin', 'broad chin, high forehead',
  'slanting eyes, small chin', 'high cheekbones, stern mouth', 'heavy nose, narrow eyes', 'full face, fine nose', 'full face, small eyes', 'narrow face, raised brows',
  'low forehead, cleft chin', 'jutting chin, wide-set eyes', 'strong jaw, full lower lip', 'narrow face, jutting chin', 'long nose, open eyes', 'large nose, weak chin',
  'broad face, wide-set eyes', 'short face, upturned nose', 'blunt nose, thick neck', 'narrow face, scooped nose', 'long face, broad temples', 'high forehead, small eyes',
  'blunt nose, small mouth', 'large eyes, small mouth', 'high forehead, large eyes', 'thin face, hooded eyes', 'drooping nose, wide mouth', 'gaunt face, stern mouth'] as const;
export const FACES_F = ['full cheeks, small mouth', 'high cheekbones, small mouth', 'full lips, wide mouth', 'large eyes, wide mouth', 'thin face, small mouth', 'full lower lip, short nose',
  'low brows, fine nose', 'full upper lip, short chin', 'pointed chin, bowed nose', 'high cheekbones, wide-set eyes', 'open eyes, raised brows', 'slender neck, wide-set eyes',
  'high cheekbones, stern mouth', 'low brows, round face', 'pointed chin, hollow cheeks', 'large eyes, pointed chin', 'short face, short nose', 'short nose, stern mouth',
  'full lower lip, short chin', 'scooped nose, pointed chin', 'open eyes, long neck', 'large eyes, hollow cheeks', 'fine nose, bowed lips', 'full lips, drooping nose'] as const;

/** One thing about a person's looks that can be changed: what it can be, in words, and which of these it is now. */
export interface LookLine { id: string; name: string; at: number; options: { words: string; look: Partial<Look> }[] }
/** The lines of the face editor. Hair, beard and dress begin with what fashion gives; the look it gives now stands last,
 *  so that the first step away from it always shows something else. What age or sex rules out has no line. */
export function lookLines(s: GameState, p: Person): LookLine[] {
  const female = p.gender === 'f', a = yearsOld(s, p), child = a < 14, l = p.look ?? {}, b = bloodOf(s, p), auto = fashion(s, p), h = hash(p.id);
  const who = child ? (female ? 'g' : 'b') : female ? 'f' : 'm', per = perLine(female), n = LINES * per, face = faceIndex(s, p);
  const out: LookLine[] = [];
  const swatches = (id: 'skin' | 'cloth' | 'wrap' | 'wall', name: string, list: Swatch[], now: number) => out.push({ id, name, at: now, options: list.map((x, i) => ({ words: x.name.toLowerCase(), look: { [id]: i } })) });
  const fashioned = (id: 'hair' | 'beard' | 'dress' | 'jewel', name: string, list: Options, given: string) => {
    const g = Math.max(0, list.findIndex((x) => x[0] === given)), ring = [...list.slice(g + 1), ...list.slice(0, g + 1)];
    out.push({ id, name, at: ring.findIndex((x) => x[0] === l[id]) + 1, options: [{ words: `by fashion: ${list[g][1].toLowerCase()}`, look: { [id]: undefined } }, ...ring.map((x) => ({ words: x[1].toLowerCase(), look: { [id]: x[0] } }))] });
  };
  // one bloodline after another, so that each step shows a different cast of face; the kin come round later
  out.push({ id: 'face', name: 'Face', at: (face % per) * LINES + Math.floor(face / per), options: Array.from({ length: n }, (_, i) => { const f = (i % LINES) * per + Math.floor(i / LINES); return { words: (female ? FACES_F : FACES_M)[f], look: { face: f } }; }) });
  if (a >= 4) fashioned('hair', 'Hair', HAIRS[who], auto.hair);
  out.push({ id: 'hue', name: 'Hair colour', at: Math.max(0, HUES.findIndex((x) => x.id === (l.hue ?? b.hue))), options: HUES.map((x) => ({ words: x.name.toLowerCase(), look: { hue: x.id } })) });
  if (a >= 38) out.push({ id: 'dyed', name: 'Grey hair', at: l.dyed ? 1 : 0, options: [{ words: 'left to show', look: { dyed: undefined } }, { words: 'dyed, so it does not show', look: { dyed: true } }] });
  if (who === 'm' && a >= 16) fashioned('beard', 'Beard', BEARDS, auto.beard);
  out.push({ id: 'eyes', name: 'Eyes', at: Math.max(0, EYES.findIndex((x) => x.id === (l.eyes ?? b.eyes))), options: EYES.map((x) => ({ words: x.name.toLowerCase(), look: { eyes: x.id } })) });
  swatches('skin', 'Skin', SKINS, l.skin ?? b.skin);
  if (!child) fashioned('dress', 'Dress', DRESSES[female ? 'f' : 'm'], auto.dress);
  if (who === 'f') fashioned('jewel', 'Jewels', JEWELS, auto.jewel ?? 'none');
  const dress = l.dress ?? auto.dress;
  if (female || child || dress !== 'toga') swatches('cloth', female ? 'Stola' : 'Tunic', CLOTHS, l.cloth ?? (female ? 1 + (h % 9) : h % 3 ? 0 : 7));
  if (!child && (dress === 'palla' || dress === 'mantle' || dress === 'cloak')) swatches('wrap', female ? 'Palla' : 'Cloak', CLOTHS, l.wrap ?? (female ? 1 + ((h >>> 4) % 9) : 1));
  swatches('wall', 'Background', WALLS, l.wall ?? wallOf(p));
  return out;
}
const shuffled = <T,>(l: readonly T[], seed: string): T[] => l.map((x, i) => ({ x, k: hash(`${seed}~${i}`) })).sort((a, b) => a.k - b.k).map((o) => o.x);
/** Six people to begin from, as unlike as the cast allows: each of another bloodline and another hair. They are of the Italian
 *  bloodlines, with one from the south on every third turn; the others can be had by the line for the face. `ages` are the ages
 *  they are drawn at; `settled` says that he will wear the look at that age, and not from his youth, so that thin hair and a full
 *  beard may be offered. The dress is left as it is. */
export function sixLooks(seed: string, turn: number, female: boolean, ages: readonly number[], settled: boolean): Look[] {
  const per = perLine(female), t = `${seed}~${turn}`, n = ITALY.length, from = (turn * 6) % n;
  const ring = shuffled(ITALY, seed), lines = Array.from({ length: 6 }, (_, i) => ring[(from + i) % n]);
  const south = turn % 3 === 2 ? SOUTH[Math.floor(turn / 3) % SOUTH.length] : undefined;
  if (south != null) lines[hash(`${t}~south`) % 6] = south;
  const byTone = [...lines].sort((x, y) => STOCK[x][0] - STOCK[y][0]), odd = turn % 2 === 1, tones = [0, 1, 1, 2, 2, 3];
  const hues = [odd ? 'golden' : 'fair', odd ? 'red' : 'chestnut', 'brown', 'dark', 'black', 'black'], eyes = ['blue', 'grey', 'hazel', 'brown', 'brown', 'brown'];
  const walls = shuffled(WALLS.map((_, i) => i), `${t}~wall`), cloths = shuffled(CLOTHS.map((_, i) => i), `${t}~cloth`), beards = shuffled([0, 1, 2, 3, 4, 5], `${t}~beard`);
  return lines.map((line, i) => {
    const a = ages[i], tone = byTone.indexOf(line), old = settled && a >= 35;
    const who = a < 14 ? (female ? 'g' : 'b') : female ? 'f' : 'm';
    const hair = shuffled(HAIRS[who].map((x) => x[0]).filter((x) => x !== 'none' && (old || (x !== 'receding' && x !== 'bald'))), `${t}~${who}`);
    const beard = who === 'm' && a >= 20 ? (settled ? ['short', 'full', a >= 50 ? 'long' : 'stubble'] : ['short', 'stubble'])[beards[i]] : undefined;
    const look: Look = { face: line * per + (hash(`${t}~${line}`) % per), skin: SOUTH.includes(line) ? STOCK[line][0] : tones[tone], hue: hues[tone], eyes: eyes[tone], hair: hair[i % hair.length], cloth: cloths[i], wrap: cloths[i + 1], wall: walls[i] };
    return { ...look, ...(beard ? { beard } : {}), ...(settled && a >= 45 && beards[i] >= 4 ? { dyed: true } : {}) };
  });
}
/** Everything about the looks but the dress, given back to blood and fashion: what a suggestion is laid over. */
export const BARE: Partial<Look> = { face: undefined, skin: undefined, eyes: undefined, hue: undefined, hair: undefined, beard: undefined, dyed: undefined, jewel: undefined, cloth: undefined, wrap: undefined, wall: undefined };
