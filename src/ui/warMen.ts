// The men of a battle seen from a hill (R737): foot, horse and elephants a thumb high, from the front or from behind, by people
// and time. A man is a few shapes; a rank of men is the same few shapes written one after the other into one path each, so that
// four hundred men are some two hundred nodes, and a rank can move by itself. Plain inputs only: who, how many, how they stand.
import type { FoeLook } from '../engine/stage';
import { n, series } from './titleScene';

/** what a side's men look like: its people, the year, and whether its colour is ours or theirs */
export interface Kit { look: FoeLook; year: number; side: 'our' | 'their' }
type Rel = [number, number, string];
/** one shape of a man: a colour of the field (ui/field.css --fg-…), an ink line round it, or only a line of its own */
interface Part { c: string; w?: number; ink?: number; o?: number; d: Rel[] }
const area = (c: string, d: Rel[], ink = 0.9, o?: number): Part => ({ c, ink, d, ...(o ? { o } : {}) });
const line = (c: string, w: number, d: Rel[]): Part => ({ c, w, d });
/** a limb or a shaft: a dark line with a paler one laid in it */
const limb = (c: string, w: number, d: Rel[]): Part[] => [line('line', w + 1.5, d), line(c, w, d)];

export interface Spot { x: number; y: number; /** 0 to 1: which of several men this is */ v: number }
/** a rank: every man's shapes, each kind of shape in one path */
export function rank(parts: readonly Part[], men: readonly Spot[]): string {
  if (!men.length) return '';
  return parts.map((p) => { let d = ''; for (const m of men) for (const [x, y, r] of p.d) d += `M${n(m.x + x)} ${n(m.y + y)}${r}`; return p.w ? `<path d="${d}" fill="none" stroke="var(--fg-${p.c})" stroke-width="${p.w}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${d}" fill="var(--fg-${p.c})"${p.ink ? ` stroke="var(--fg-line)" stroke-width="${p.ink}" stroke-linejoin="round"` : ''}${p.o ? ` opacity="${p.o}"` : ''}/>`; }).join('');
}

// —— the shields, the heads and the arms, seen from the front ——
const SHIELD: Record<'scutum' | 'tile' | 'oval' | 'round' | 'hexa' | 'small', [string, number, number]> = {
  scutum: ['c6 0 6.4 5 6.4 10c0 5 -.4 10 -6.4 10c-6 0 -6.4 -5 -6.4 -10c0 -5 .4 -10 6.4 -10z', 3.6, -26.5],
  tile: ['h5.6q1 9.5 0 19h-11.2q-1 -9.5 0 -19z', 3.6, -26],
  oval: ['c5.6 0 6.6 4.6 6.6 8.8c0 4.2 -1 8.8 -6.6 8.8c-5.6 0 -6.6 -4.6 -6.6 -8.8c0 -4.2 1 -8.8 6.6 -8.8z', 3.8, -25.5],
  round: ['a6.8 6.8 0 1 1 -.1 0z', 3.8, -25.5], hexa: ['h3l2.6 6v7l-2.6 6h-6l-2.6 -6v-7l2.6 -6z', 3.6, -26], small: ['a4.6 4.6 0 1 1 -.1 0z', 4.4, -23.5],
};
type ShieldKind = keyof typeof SHIELD;
const face = (k: ShieldKind, c: string): Part[] => { const [d, x, y] = SHIELD[k]; return [area(c, [[x, y, d]], 1.1), ...(k === 'small' ? [] : [line('gold', 1.9, [[x, k === 'round' ? y + 6.8 : y + 9.4, 'h.1']]), ...(k === 'tile' ? [line('gold', 0.7, [[x - 3.4, y + 3.4, 'l6.8 12m0 -12l-6.8 12']])] : k === 'scutum' || k === 'hexa' ? [line('gold', 0.8, [[x, y + 2, 'v5m0 5.4v4.6']])] : [])])]; };
/** the same from behind: the man goes a little to the right, and the side of it that is painted shows on his left */
const edgeOn = (k: ShieldKind, c: string): Part[] => [area(c, [k === 'small' ? [-6.4, -22, 'c3 -3 5 1 4.6 4c-.4 4 -4 5 -5 3c-1 -2 -1 -5 .4 -7z'] : k === 'round' ? [-6.6, -26, 'c4 -1 5.4 3 5.2 7c-.2 4 -2 7.4 -5.6 6.4c-3 -2 -3.4 -10.4 .4 -13.4z'] : k === 'tile' ? [-9.6, -26, 'q3 -1.4 6.6 0q.8 9.4 0 18.6q-3.6 1.6 -6.6 0q-1 -9.4 0 -18.6z'] : [-6.4, -27, 'c4 0 4.4 5 4.4 9.6c0 4.8 -.6 9.8 -4.4 9.8c-3.8 0 -4.6 -5 -4.6 -9.8c0 -4.6 .8 -9.6 4.6 -9.6z']], 1.1), ...(k === 'small' ? [] : [line('gold', 1.7, [[-6.6, k === 'round' ? -19.4 : -17.4, 'h.1']])])];

const HEAD: Rel = [-3, -30.2, 'a3 3.3 0 1 0 6 0a3 3.3 0 1 0 -6 0z'];
type HelmKind = 'feathers' | 'plain' | 'crest' | 'ridge' | 'bronze' | 'point' | 'felt' | 'hair' | 'cap';
function helm(k: HelmKind, side: string, back: boolean): Part[] {
  const bowl: Rel = back ? [-4, -29, 'c-.8 -8.4 8.8 -8.4 8 0l1.2 1.6q-5.2 1.6 -10.4 0z'] : [-3.9, -30.4, 'c-.6 -7 8.4 -7 7.8 0l-.9 .6q-3 -1.4 -6 0z'];
  switch (k) {
    case 'feathers': return [line('line', 1.5, [[0, -35, 'l-.4 -5.4m-1 5.6l-2.2 -4.4m4.4 4.4l1.4 -4.6']]), area('stone', [bowl], 0.9)];
    case 'plain': return [area('steel', [bowl], 0.9), line('line', 0.7, [[-2.6, -32.6, 'q2.6 -1.4 5.2 0']])];
    case 'crest': return [area('steel', [bowl], 0.9), area(side, [[-6.4, -32.4, 'c0 -8.6 12.8 -8.6 12.8 0c-3 -3.4 -9.8 -3.4 -12.8 0z']], 0.9)];
    case 'ridge': return [area('stone', [bowl], 0.9), line('line', 1.7, [[0, -36, 'v4.6']])];
    case 'bronze': return [area('gold', [bowl], 0.9), area(side, [[-1.5, -32.6, 'c-1 -8 4 -8 3 0z']], 0.8)];
    case 'point': return [area('stone', [[-4, -30.2, 'l1.2 -4.6l2.8 -5l2.8 5l1.2 4.6q-4 -1.6 -8 0z']], 0.9)];
    case 'felt': return [area('felt', [[-4, -30, 'c-.6 -5 1 -7.6 4.4 -7.6c3 0 3 3 3.2 7.4q-3.6 -1.2 -7.6 .2z']], 0.9)];
    case 'cap': return [area('mane', [[-3.8, -30.6, 'c-.2 -5.8 7.8 -5.8 7.6 0q-3.8 -1.6 -7.6 0z']], 0.8)];
    default: return [area('mane', [back ? [-4.2, -27.4, 'c-1.4 -9.6 9.8 -9.6 8.4 0q-4.2 2.4 -8.4 0z'] : [-3.9, -28, 'c-1.8 -8.4 9.6 -8.4 7.8 0l-1.2 -2.6q-2.7 -2 -5.4 0z']], 0.8)];
  }
}
type ArmKind = 'pilum' | 'spear' | 'sword' | 'javelin' | 'pike' | 'bow' | 'falx';
/** what he has in the other hand: on our left when he faces us, on our right when he goes from us */
function arms(k: ArmKind, back: boolean, down = false): Part[] {
  const x = back ? 7 : -7, s = back ? 1 : -1;
  switch (k) {
    case 'pilum': return [line('line', 1.7, [[x, -9, `l${n(s * 1.6)} -22`]]), line('line', 1, [[x + s * 1.6, -31, `l${n(s * 0.7)} -10`]])];
    case 'spear': return [line('line', 1.6, [[x, -4, `l${n(s * 1.4)} -36`]]), area('steel', [[x + s * 1.4 - 1.2, -40, 'l1.3 -5l1.3 5z']], 0.7)];
    case 'sword': return [line('line', 2.6, [[x - s * 0.5, -20, `l${n(s * 3.4)} -10`]]), line('steel', 1.3, [[x - s * 0.5, -20, `l${n(s * 3.4)} -10`]])];
    case 'javelin': return [line('line', 1.4, [[x - s * 4, -27, `l${n(s * 9)} -8`], [x + s * 1, -8, 'l1.2 -20']])];
    case 'pike': return down ? [line('line', 1.8, [[x, -17, back ? 'l5 -52' : 'l3 33']]), area('steel', [back ? [x + 4, -69, 'l1.5 -6l1.2 6.2z'] : [x + 1.8, 16, 'l1.4 6l1.3 -6z']], 0.7)] : [line('line', 1.7, [[x - s * 1, -8, `l${n(s * 2.4)} -58`]]), area('steel', [[x + s * 1.4 - 1.2, -66, 'l1.3 -6l1.3 6z']], 0.7)];
    case 'bow': return [line('line', 1.7, [[x - s * 2, -30, `c${n(s * 7)} 3 ${n(s * 7)} 15 0 19`]]), line('line', 0.6, [[x - s * 2, -30, 'v19']])];
    default: return [line('line', 1.9, [[x, -12, `l${n(s * 1)} -16`]]), line('steel', 1.8, [[x + s * 1, -28, `q0 -6 ${n(-s * 5)} -7`]])];
  }
}

/** How a man holds himself: upright; tired, his shield on the ground, his spear on his shoulder and his head down; or down on a knee. */
export type Pose = 0 | 1 | 2;
const lower = (p: Part[], dy: number): Part[] => p.map((q) => ({ ...q, d: q.d.map(([x, y, r]): Rel => [x, y + dy, r]) }));
/** the same arms carried by a tired man: every shaft slopes the same way, and none of it stands over the heads */
function sloped(k: ArmKind, back: boolean): Part[] {
  const x = back ? 5 : -5, s = back ? 1 : -1;
  if (k === 'sword' || k === 'falx') return [line('line', 2.4, [[x + s * 2, -15, `l${n(s * 2.4)} 11`]]), line('steel', 1.2, [[x + s * 2, -15, `l${n(s * 2.4)} 11`]])];
  if (k === 'bow') return [line('line', 1.7, [[x + s * 2, -17, `c${n(s * 6)} 2 ${n(s * 6)} 12 0 15`]])];
  const l = k === 'pike' ? [27, -21] : k === 'javelin' ? [12, -8] : [17, -12];
  return [line('line', 1.7, [[x - s * 3, -15, `l${n(s * l[0])} ${l[1]}`]]), area('steel', [[x + s * (l[0] - 3), -15 + l[1] - 1.5, `l${n(s * 4.6)} -1.6l${n(-s * 2.6)} 3.8z`]], 0.7)];
}

interface Man { shield?: ShieldKind; paint?: string; helm: HelmKind; tunic: string; legs?: string; arm: ArmKind; coat?: string; cloak?: string }
/** The foot of a people: what most of them carry, and one or two that are not like the rest. */
function footOf(k: Kit): Man[] {
  const a = k.side, b = `${k.side}2`, y = k.year;
  switch (k.look) {
    case 'romans': { const s: ShieldKind = y < 1 ? 'scutum' : y < 240 ? 'tile' : 'oval', h: HelmKind = y < -105 ? 'feathers' : y < 240 ? 'plain' : 'ridge', legs = y > 240 ? 'felt' : 'skin'; return [{ shield: s, paint: a, helm: h, tunic: b, coat: 'mail', legs, arm: 'pilum' }, { shield: s, paint: a, helm: h, tunic: b, coat: 'mail', legs, arm: 'pilum' }, { shield: s, paint: a, helm: h, tunic: b, coat: 'mail', legs, arm: 'sword' }]; }
    case 'punic': return [{ shield: 'round', paint: a, helm: 'bronze', tunic: 'white', coat: 'mail', arm: 'spear' }, { shield: 'hexa', paint: b, helm: 'hair', tunic: 'hide', legs: 'felt', arm: 'sword' }, { shield: 'round', paint: 'white', helm: 'cap', tunic: a, arm: 'spear' }];
    case 'pikes': return [{ shield: 'round', paint: a, helm: 'bronze', tunic: b, coat: 'white', arm: 'pike' }, { shield: 'round', paint: 'gold', helm: 'bronze', tunic: a, coat: 'white', arm: 'pike' }];
    case 'mailed': return [{ shield: 'oval', paint: a, helm: 'point', tunic: b, coat: 'mail', legs: 'felt', arm: 'spear' }, { shield: 'oval', paint: 'hide', helm: 'felt', tunic: a, legs: 'white', arm: 'spear' }, { helm: 'felt', tunic: b, legs: 'white', arm: 'bow' }];
    case 'riders': return [{ shield: 'small', paint: 'white', helm: 'hair', tunic: 'white', arm: 'javelin' }, { helm: 'felt', tunic: a, legs: 'white', arm: 'bow' }];
    case 'dacians': return [{ helm: 'felt', tunic: 'white', legs: 'felt', arm: 'falx', cloak: a }, { shield: 'oval', paint: a, helm: 'felt', tunic: 'white', legs: 'felt', arm: 'spear' }];
    case 'hillmen': return [{ shield: 'small', paint: a, helm: 'cap', tunic: 'hide', arm: 'javelin' }, { shield: 'round', paint: b, helm: 'hair', tunic: 'felt', arm: 'spear', cloak: b }];
    case 'slaves': return [{ shield: 'hexa', paint: a, helm: 'hair', tunic: 'felt', arm: 'spear' }, { helm: 'hair', tunic: 'hide', arm: 'sword' }, { shield: 'scutum', paint: b, helm: 'plain', tunic: 'hide', arm: 'sword' }];
    default: return [{ shield: 'hexa', paint: a, helm: 'hair', tunic: 'hide', legs: 'felt', arm: 'spear' }, { shield: 'oval', paint: b, helm: 'hair', tunic: a, legs: 'white', arm: 'sword' }, { shield: 'hexa', paint: 'white', helm: 'hair', tunic: 'felt', legs: 'hide', arm: 'spear', cloak: a }, { shield: 'oval', paint: a, helm: 'bronze', tunic: 'hide', legs: 'felt', arm: 'sword' }];
  }
}
const SHADE: Part = { c: 'shade', d: [[-7, 0, 'c0 -2.8 16 -2.8 17 0c0 2.8 -16 2.8 -17 0z']], o: 0.55 };
/** a man on his feet, 0,0 between them, some 36 units tall */
export function man(m: Man, side: string, back: boolean, down = false, pose: Pose = 0): Part[] {
  const legs: Rel[] = back ? [[-2.6, -11, 'l-.6 10'], [2.6, -11, 'l1.2 8.4']] : [[-2.6, -11, 'l-1 9.6'], [2.8, -11, 'l.4 10.6']];
  const body: Rel = [-4.8, -27, 'h9.6l1.5 8l1.2 10q-7.5 2 -15 0l1.2 -10z'], coat: Rel = [-4.8, -27, 'h9.6l1.3 7q-6 2 -12.2 0z'];
  const cloak: Part[] = m.cloak ? [area(m.cloak, [back ? [-4.6, -27, 'h9.2l3 20q-7.6 3 -15.2 0z'] : [-6.4, -26, 'l-2.4 18l4 .6l1.6 -18z']], 0.9)] : [];
  const trunk = [area(m.tunic, [body]), ...(m.coat ? [area(m.coat, [coat], 0.8)] : []), line('line', 1.2, [[-6.2, -15.4, 'h12.4']])];
  if (pose) {
    const dy = pose === 2 ? 8 : 1.5, knee: Rel[] = back ? [[-2.8, -5, 'l-3.4 1.6l1.6 3'], [2.8, -5, 'l3.6 4.6']] : [[-2.8, -6, 'l-2.4 5.4'], [3, -6, 'l3.6 1.4l-1 4']], head = lower([area(`${side}-head`, [HEAD], 0.8), ...helm(m.helm, side, back)], dy + 2.8).map((q) => ({ ...q, d: q.d.map(([x, y, r]): Rel => [x + (back ? 1.4 : -1.4), y, r]) }));
    const stand = limb(m.legs ?? 'skin', 2.3, pose === 2 ? knee : legs), shield = m.shield ? lower(back ? edgeOn(m.shield, m.paint ?? side) : face(m.shield, m.paint ?? side), m.shield === 'small' ? 11 : m.shield === 'round' ? 11 : 6.5) : [], upper = lower([...trunk, ...cloak], dy), hand = lower(limb('skin', 1.8, [[back ? 4.8 : -4.8, -25, `l${back ? 1.2 : -1.2} 8`]]), dy);
    return back ? [SHADE, ...stand, ...shield, ...upper, ...hand, ...head, ...lower(sloped(m.arm, true), dy)] : [SHADE, ...stand, ...upper, ...hand, ...head, ...lower(sloped(m.arm, false), dy), ...shield];
  }
  if (back) return [SHADE, ...limb(m.legs ?? 'skin', 2.3, legs), ...(m.shield ? edgeOn(m.shield, m.paint ?? side) : []), ...trunk, ...cloak, ...limb('skin', 1.8, [[4.8, -25, 'l2.6 7']]), area(`${side}-head`, [HEAD], 0.8), ...helm(m.helm, side, true), ...arms(m.arm, true, down)];
  return [SHADE, ...limb(m.legs ?? 'skin', 2.3, legs), ...cloak, ...trunk, ...limb('skin', 1.8, [[-4.8, -25, 'l-2 7']]), area(`${side}-head`, [HEAD], 0.8), ...helm(m.helm, side, false), ...arms(m.arm, false, down), ...(m.shield ? face(m.shield, m.paint ?? side) : [])];
}
/** a man on a horse, from the front or from behind, some 54 units tall; `mailed` puts scales on the horse */
export function rider(k: Kit, back: boolean, coat = `${k.side}-horse`, chief = false, weary: Pose = 0): Part[] {
  const a = k.side, m = footOf(k)[0], mailed = k.look === 'mailed', helmet = chief ? (k.look === 'romans' ? 'crest' : k.look === 'tribes' || k.look === 'dacians' ? 'hair' : 'bronze') : k.look === 'riders' ? 'hair' : m.helm, up = lower, bow = weary * 4.5, neck = weary * 9.5, lance = lower(sloped('spear', back), -20);
  const torso: Part[] = [area(chief ? `${a}` : k.look === 'riders' ? 'white' : `${a}2`, [[-4.8, -46, 'h9.6l2.4 15h-14.4z']]), ...(mailed || chief ? [area(chief ? 'gold' : 'mail', [[-4.8, -46, 'h9.6l1.3 8h-12.2z']], 0.8)] : [])];
  const shade: Part = { c: 'shade', d: [[-10, 1, 'c0 -4 22 -4 24 0c0 4 -22 4 -24 0z']], o: 0.55 };
  if (back) return [shade, ...limb(coat, 2.6, [[-5, -16, 'l-1.4 7l1 8'], [5, -16, 'l1.4 7l-.4 8.4'], [-1.6, -18, 'l0 8']]),
    ...lower([area(coat, [[-3.4, -47, 'l1 -5l2.4 3l2.4 -3l1 5l1 14h-7.8z']], 0.9)], neck), area(coat, [[0, -33, 'c7 0 9 5 9 11c0 5 -3 8 -9 8c-6 0 -9 -3 -9 -8c0 -6 2 -11 9 -11z']], 1.1), ...(mailed ? [area('mail', [[-8.6, -28, 'q8.6 -5 17.2 0l.4 9q-9 4 -18 0z']], 0.8)] : []), line('mane', 3.4, [[0, -27, 'c1.6 5 -1.6 10 .6 17']]),
    ...limb('skin', 2, [[-6.6, -33, 'l-3.4 9'], [6.6, -33, 'l3.4 9']]), ...torso, ...(chief ? [area(a, [[-4.8, -46, 'h9.6c1 7 6 12 5 20c-7 -2 -13 2 -19 -1c1 -7 3.4 -13 4.4 -19z']], 1)] : [area(a, [[-4.6, -46, 'h9.2l3 14q-7.6 2.6 -15.2 0z']], 0.8)]), ...up([area(`${a}-head`, [HEAD], 0.8), ...helm(helmet, a, true)], -19.4 + bow),
    ...(chief ? [] : [...(weary ? lance : [line('line', 1.6, [[7.6, -28, 'l4 -34']]), area('steel', [[10.4, -62, 'l1.6 -5l1 5.2z']], 0.7)]), ...(k.look === 'riders' || mailed ? [] : up(edgeOn('round', a), -20))])];
  return [shade, ...limb(coat, 2.4, [[-6, -16, 'l-1 14'], [6, -16, 'l1 14']]), ...torso, ...limb('skin', 2, [[-6.4, -33, 'l-3 9'], [6.4, -33, 'l3 9']]), ...(chief ? [area(a, [[-6, -45, 'c-4 6 -7 10 -6 18l5 1l2.6 -18z']], 0.9)] : []), ...up([area(`${a}-head`, [HEAD], 0.8), ...helm(helmet, a, false)], -19.4 + bow),
    area(coat, [[0, -34, 'c6.6 0 8.4 6 7.6 12c-.6 5 -3 8 -7.6 8c-4.6 0 -7 -3 -7.6 -8c-.8 -6 1 -12 7.6 -12z']], 1.1), ...(mailed ? [area('mail', [[-7.4, -29, 'q7.4 -4 14.8 0l-1 10q-6.4 4 -12.8 0z']], 0.8)] : []), ...limb(coat, 2.8, [[-3.4, -16, 'l-1.2 8l1 7.4'], [3.6, -16, 'l2 6l-2.4 4.6']]),
    ...lower([area(coat, [[-3.6, -42, 'l1 -4.6l2 2.4h1.2l2 -2.4l1 4.6c1 6 -.6 10 -1.4 15h-4.4c-.8 -5 -2.4 -9 -1.4 -15z']], 1), line('mane', 1.8, [[0, -43, 'v5']])], neck), ...(chief ? [] : [...(weary ? lance : [line('line', 1.6, [[-8, -26, 'l-3.6 -34']]), area('steel', [[-13, -60, 'l1.2 -5.2l1.4 5z']], 0.7)]), ...(k.look === 'riders' || mailed ? [] : up(face('round', a), -19))])];
}
/** An elephant with its tower, 100 units tall: from the front with his tusks, or from behind. */
export function elephant(side: 'our' | 'their', back: boolean): Part[] {
  const legs = back ? [area('beast', [[-19, -36, 'h13l-1 36h-12z'], [6, -36, 'h13l0 36h-12z']], 1.4)] : [area('beast2', [[-19, -34, 'h12v32h-12z'], [7, -34, 'h12v32h-12z']], 1.3), area('beast', [[-15, -40, 'h12l1 40h-13z'], [3, -40, 'h12l0 36h-13z']], 1.4)];
  const crew = (x: number, y: number): Rel[] => [[x, y, 'h7l2 12h-11z']], heads = (c: string): Part[] => [area('white', [...crew(-14, -101), ...crew(6, -101)], 1), area(`${side}-head`, [[-13.4, -105, 'a3 3.3 0 1 0 6 0a3 3.3 0 1 0 -6 0z'], [6.6, -105, 'a3 3.3 0 1 0 6 0a3 3.3 0 1 0 -6 0z']], 0.8), area(c, [[-14.4, -105.6, 'c-.6 -7 8.4 -7 7.8 0z'], [5.6, -105.6, 'c-.6 -7 8.4 -7 7.8 0z']], 0.8), line('line', 1.6, [[-17, -92, 'l-3 -30'], [17, -92, 'l5 -29']])];
  const tower: Part[] = [area('beam', [[-17, -92, 'h34l-2 20h-30z']], 1.4), line('line', 1, [[-16.4, -85, 'h32.6'], [-8, -92, 'l.6 20'], [8, -92, 'l-.6 20']])];
  const shade: Part = { c: 'shade', d: [[-26, 1, 'c0 -8 56 -8 60 0c0 8 -56 8 -60 0z']], o: 0.55 };
  const trunk: Part[] = [area('beast', [[0, -78, 'c19 0 25 14 24 30c-1 14 -9 20 -24 20c-15 0 -23 -6 -24 -20c-1 -16 5 -30 24 -30z']], 1.5), area(side, [[-20, -70, 'c10 -9 30 -9 40 0l3 22q-23 8 -46 0z']], 1.2), line('gold', 1.4, [[-22, -52, 'q22 7.4 44 0']])];
  if (back) return [shade, ...heads('gold'), ...tower, ...legs, ...trunk, line('line', 2.4, [[0, -58, 'c3 12 -3 20 1 30']])];
  return [shade, ...heads('gold'), ...tower, ...legs, ...trunk, area('beast2', [[-12, -72, 'c-18 -8 -26 6 -22 20c2 10 12 14 18 6z'], [12, -72, 'c18 -8 26 6 22 20c-2 10 -12 14 -18 6z']], 1.4),
    area('white', [[-9, -44, 'c-3 8 -9 11 -14 9c5 4 14 3 18 -7z'], [9, -44, 'c3 8 9 11 14 9c-5 4 -14 3 -18 -7z']], 1), area('beast', [[0, -76, 'c11 0 14 10 12 20c-1 8 -5 12 -6 20c-1 9 1 16 -2 22c-2 5 -8 5 -9 0c-1 -7 0 -14 -1 -22c-1 -8 -5 -12 -6 -20c-2 -10 1 -20 12 -20z']], 1.4), line('line', 2.6, [[-6, -58, 'h.1'], [6, -58, 'h.1']]), line('line', 0.9, [[-4, -34, 'h7'], [-4, -28, 'h7'], [-4, -22, 'h6'], [-4, -16, 'h6']])];
}

// —— the signs that men follow ——
/** A standard on its pole, its foot on 0,0: the flag flutters (ui/war.css .wm-flag). */
export function sign(k: Kit, which: 'flag' | 'chief'): string {
  const c = `var(--fg-${k.side}-flag)`, ink = 'stroke="var(--fg-line)" stroke-width="1.3" stroke-linejoin="round"', pole = (h: number) => `<path d="M0 0V-${h}" stroke="var(--fg-line)" stroke-width="2.8" stroke-linecap="round"/><path d="M0 0V-${h}" stroke="var(--fg-beam)" stroke-width="1.2"/>`, flag = (d: string) => `<path class="wm-flag" d="${d}" fill="${c}" ${ink}/>`, gold = (d: string) => `<path d="${d}" fill="var(--fg-gold)" ${ink}/>`;
  if (k.look === 'romans') return which === 'chief' ? pole(66) + gold('M-3 -66h6l1 -5h-8zM0 -71c-2 -4 -9 -5 -13 -11c5 2 9 3 11 3c-1 -4 4 -4 4 0c2 0 6 -1 11 -3c-4 6 -11 7 -13 11z') : pole(62) + `<path d="M-13 -60H13" stroke="var(--fg-line)" stroke-width="2.4" stroke-linecap="round"/>` + flag('M-11.5 -59H11.5V-40l-3.8 -2.4l-3.8 2.8l-3.9 -2.8l-3.9 2.8l-3.8 -2.8l-2.3 2.4z') + gold('M-2 -62l2 -7l2 7z');
  if (k.look === 'tribes' || k.look === 'dacians') return which === 'chief' ? pole(62) + gold('M-12 -62c1 -7 6 -9 12 -8c5 -3 10 -1 13 4l-3 1l1 3h-3l-1 3h-3v-3h-9v3h-3l-1 -4z') : pole(60) + flag('M0 -58c8 -5 14 4 24 0c-2 5 -2 9 0 14c-10 4 -16 -5 -24 0z');
  if (k.look === 'punic' || k.look === 'riders') return pole(60) + gold('M-6 -66a6 6 0 1 0 12 0a6 6 0 1 0 -12 0z') + `<path d="M-9 -73a10 10 0 0 0 18 0" fill="none" stroke="var(--fg-line)" stroke-width="2.6"/>` + (which === 'flag' ? flag('M0 -56c7 -3 13 3 21 0l-6 6.4l6 7c-8 3 -14 -3 -21 0z') : '');
  if (k.look === 'mailed') return pole(64) + flag('M0 -62c9 -6 15 5 26 -1c-3 3 -4 5 -2 9c-9 5 -16 -5 -24 1z') + gold('M-3 -64l3 -6l3 6z');
  return pole(62) + flag('M0 -60h22l-5 8l5 8h-22z') + gold('M-2.4 -62l2.4 -6l2.4 6z');
}
/** What a man lets fall when he is hit or when he runs: his shield, his spear, a helmet, a standard. Nothing else of him is shown. */
export function fallen(k: Kit, at: readonly Spot[]): string {
  const kinds = footOf(k), oval = 'c5 -1.6 12 -1.6 15 .6c2 2 -1 4.6 -7 5.2c-6 .6 -11 -.4 -11.4 -2.6c-.2 -1.4 1.4 -2.6 3.4 -3.2z'; let sh = '', sh2 = '', sp = '', boss = '';
  for (const m of at) { const lies = kinds[Math.floor(m.v * 7) % kinds.length]; if (m.v < 0.62 && lies.shield) { if (m.v < 0.34) sh += `M${n(m.x)} ${n(m.y)}${oval}`; else sh2 += `M${n(m.x)} ${n(m.y)}${oval}`; boss += `M${n(m.x + 3.6)} ${n(m.y + 2)}h.1`; } if (m.v > 0.4) { const a = m.v * 40; sp += `M${n(m.x - 6)} ${n(m.y + 5)}l${n(16 + 8 * Math.cos(a))} ${n(7 * Math.sin(a))}`; } }
  return `<path d="${sp}" stroke="var(--fg-line)" stroke-width="1.5" stroke-linecap="round" fill="none"/><path d="${sh}" fill="var(--fg-${k.side})" stroke="var(--fg-line)" stroke-width="1"/><path d="${sh2}" fill="var(--fg-${k.side}2)" stroke="var(--fg-line)" stroke-width="1"/><path d="${boss}" stroke="var(--fg-gold)" stroke-width="2.4" stroke-linecap="round"/>`;
}

// —— a body of men ——
export interface Block { kit: Kit; w: number; h: number; /** a hundred is a full body */ str: number; /** how far its order is gone: 0 to 1 */ shake?: number; /** tired men keep their order but hang their heads (1); spent ones go down on a knee, and their signs sink (2) */ tired?: Pose; horse?: boolean; /** seen from behind */ back: boolean; seed: number; /** the front rank has its pikes down */ level?: boolean; signs?: boolean; bows?: boolean; /** they have thrown their shields away and run */ run?: boolean; /** elephants before them, or behind */ beasts?: number; /** so many bands stand in it, each a company with its own sign: none, and it is a thin line of skirmishers */ bands?: number }
interface Place extends Spot { q: number; row: number; w: number }
const PLACES = new Map<string, Place[]>();
function placesOf(b: Block): { all: Place[]; rows: number } {
  const dx = b.horse ? 25 : 15.4, dy = b.horse ? 24 : 14.6, cols = Math.max(2, Math.floor(b.w / dx)), rows = Math.max(2, Math.round(b.h / dy)), key = `${b.w}.${b.h}.${!!b.horse}.${b.seed}.${b.bands ?? 1}`, have = PLACES.get(key); if (have) return { all: have, rows };
  const r = series(b.seed), out: Place[] = [];
  const parts = Math.max(1, b.bands ?? 1), split = (i: number) => (parts > 1 ? (Math.min(parts - 1, Math.floor((i * parts) / cols)) - (parts - 1) / 2) * dx * 0.8 : 0), sx = parts > 1 ? 1 - (dx * 0.8 * (parts - 1)) / b.w : 1;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) out.push({ x: (i - (cols - 1) / 2) * dx * sx + split(i) + (j % 2 ? dx * 0.22 : -dx * 0.22) + (r() - 0.5) * 3, y: (j - (rows - 1) / 2) * dy + (r() - 0.5) * 3.4 + dy * 0.7, v: r(), q: r(), row: j, w: r() * 6.28 });
  if (PLACES.size > 400) PLACES.clear();
  PLACES.set(key, out); return { all: out, rows };
}
/** how many men a body shows, of how many */
export const shown = (b: Block): [number, number] => { const { all } = placesOf(b), cut = share(b); return [all.filter((m) => m.q <= cut).length, all.length]; };
const share = (b: Block): number => Math.max(0.2, Math.min(1, (b.str - 6) / 90));
/** One body of men about its own middle: a group for each rank, the farthest first, so that they stand before one another. */
export function block(b: Block): string {
  const { all, rows } = placesOf(b), cut = share(b), shake = b.shake ?? 0, kinds = footOf(b.kit), side = b.kit.side, out: string[] = [], dir = b.back ? 1 : -1;
  for (let j = 0; j < rows; j++) {
    const line = all.filter((m) => m.row === j && m.q <= cut).map((m) => ({ ...m, x: m.x + Math.cos(m.w) * (shake * 8 + (b.run ? 9 : 0)), y: m.y + Math.sin(m.w * 1.7) * (shake * 7 + (b.run ? 10 : 0)) + dir * shake * (m.w > 4.2 ? 9 : 0) })), front = b.back ? j === 0 : j === rows - 1;
    let s = '';
    const worn: Pose = b.run ? 0 : b.tired ?? 0, sink = worn === 2 ? ' scale(1 .7)' : worn ? ' scale(1 .88)' : '';
    const drawn = (some: typeof line): string => { if (b.horse) return rank(rider(b.kit, b.back, undefined, false, worn), some); const by = kinds.map((): Spot[] => []); for (const m of some) by[m.v < 0.5 ? 0 : 1 + Math.floor((m.v - 0.5) * 2 * (kinds.length - 1)) % Math.max(1, kinds.length - 1)]?.push(m); return kinds.map((k, i) => { const as = (pose: Pose) => man({ ...k, ...(b.run ? { shield: undefined } : {}), ...(b.bows && !front ? { arm: 'bow' as const, shield: undefined } : {}) }, side, b.back, !!b.level && (front || Math.abs(j - (b.back ? 0 : rows - 1)) === 1), pose), down = worn === 2 ? some.filter((m) => by[i].includes(m) && m.w > 3.4) : []; return down.length ? rank(as(2), down) + rank(as(1), by[i].filter((m) => !down.includes(m as Place))) : rank(as(worn ? 1 : 0), by[i]); }).join(''); };
    // the men who can reach the enemy, and all who run, move each in his own time: a rank that moved as one strip was a wall and not men (R798)
    const own = b.run ? 4 : front || Math.abs(j - (b.back ? 0 : rows - 1)) === 1 ? 3 : 0;
    if (own) for (let q = 0; q < own; q++) { const some = line.filter((m) => Math.floor(m.w * 53) % own === q); if (some.length) s += `<g class="wm-man m${q}">${drawn(some)}</g>`; } else s = drawn(line);
    if (b.signs && !b.run && b.bands && j === Math.floor(rows / 2)) for (let q = 0; q < b.bands; q++) s += `<g transform="translate(${n((q - (b.bands - 1) / 2) * (b.w / b.bands))} ${n(8)}) rotate(${n(shake * 14 * (q % 2 ? -1 : 1))})${sink}">${sign(b.kit, 'flag')}</g>`;
    if (b.signs && !b.run && b.bands === undefined && j === Math.floor(rows / 2)) { const lean = shake * 16; s += `<g transform="translate(${n(-b.w * 0.16)} ${n(8)}) rotate(${n(lean)})${sink}">${sign(b.kit, 'chief')}</g><g transform="translate(${n(b.w * 0.2)} ${n(6)}) rotate(${n(-lean * 1.2)})${sink}">${sign(b.kit, 'flag')}</g>`; }
    out.push(`<g class="wm-row${front ? ' front' : ''}${b.horse ? ' riders' : ''}" style="--r:${b.back ? j : rows - 1 - j}">${s}</g>`);
  }
  return out.join('');
}
/** the men who fall out of the front rank while a turn is fought (R798): one for every `each` parts in a hundred that the body lost in it, at most five */
export function falling(kit: Kit, back: boolean, horse: boolean | undefined, w: number, lost: number, seed: number): string {
  const r = series(seed), kinds = footOf(kit), count = lost <= 0 ? 0 : Math.min(5, 1 + Math.floor(lost / 6)); let o = '';
  for (let i = 0; i < count; i++) { const x = ((i + 0.2 + r() * 0.6) / count - 0.5) * w * 0.94, left = r() < 0.5; o += `<g transform="translate(${n(x)} ${n((r() - 0.5) * 10)})"><g class="wm-fall ${left ? 'left' : ''}" style="animation-delay:${Math.round(r() * 380)}ms">${rank(horse ? rider(kit, back) : man(kinds[Math.floor(r() * kinds.length)], kit.side, back), [{ x: 0, y: 0, v: r() }])}</g></g>`; }
  return o;
}
/** some elephants abreast */
export const elephants = (side: 'our' | 'their', back: boolean, count: number, w: number): string => { let o = ''; for (let i = 0; i < count; i++) o += `<g class="wm-beast" style="--r:${i}"><g transform="translate(${n((i - (count - 1) / 2) * (w / Math.max(1, count)))} ${(i % 2) * 10})">${rank(elephant(side, back), [{ x: 0, y: 0, v: 0 }])}</g></g>`; return o; };
/** the man who commands, on his white horse, with his standard-bearer beside him */
export const leader = (k: Kit, back: boolean): string => `<g transform="translate(-24 -4)">${rank(rider(k, back), [{ x: 0, y: 0, v: 0 }])}${`<g transform="translate(8 -22)">${sign(k, 'flag')}</g>`}</g>${rank(rider(k, back, 'white', true), [{ x: 0, y: 4, v: 0 }])}`;
