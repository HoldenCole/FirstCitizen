// The streets of a boyhood (R886): three parts of the city, one after the other as he grows, each with six places that two bands of
// boys fight over, and a boy who leads the other band. What is played at each place, and what it is worth to have it.
import type { StatKey } from '../engine/types';

export type LudusKind = 'race' | 'dare' | 'fight' | 'bones';
export type Gift = 'quick' | 'strong' | 'sly' | 'loud';
export const GIFTS: readonly Gift[] = ['quick', 'strong', 'sly', 'loud'];
/** what is drawn there (ui/vicusArt.ts) */
export type Spot = 'stair' | 'fig' | 'lane' | 'shop' | 'fountain' | 'yard' | 'steps' | 'rampart' | 'hill' | 'bricks' | 'store' | 'bridge' | 'campus' | 'cook' | 'circus' | 'forum';
export interface Prize { up?: StatKey; money?: number; health?: number; popularity?: number; dignitas?: number }
export interface Locus { id: Spot; name: string; kind: LudusKind; prize: Prize }
export interface Region { name: string; /** he grows out of it on this birthday */ until: number; places: readonly Locus[]; crown: string; prize: Prize }

/** In each, the first place is his when he comes, the fifth is the other boy's, and the sixth is where that boy lives. */
export const REGIONS: readonly Region[] = [
  { name: 'Your street', until: 10, crown: 'King of the Street', prize: { popularity: 6 }, places: [
    { id: 'stair', name: 'Your own stair', kind: 'fight', prize: {} },
    { id: 'fig', name: 'The fig wall', kind: 'dare', prize: { health: 4 } },
    { id: 'lane', name: 'The long lane', kind: 'race', prize: { up: 'martial' } },
    { id: 'shop', name: 'The shop step', kind: 'bones', prize: { money: 20 } },
    { id: 'fountain', name: 'The fountain', kind: 'fight', prize: { popularity: 3 } },
    { id: 'yard', name: 'His yard', kind: 'fight', prize: {} },
  ] },
  { name: 'The quarter', until: 13, crown: 'King of the Quarter', prize: { popularity: 6, up: 'oratory' }, places: [
    { id: 'fountain', name: 'The fountain', kind: 'fight', prize: {} },
    { id: 'rampart', name: 'The city wall', kind: 'dare', prize: { health: 5 } },
    { id: 'hill', name: 'The hill road', kind: 'race', prize: { up: 'martial' } },
    { id: 'steps', name: 'The temple steps', kind: 'bones', prize: { up: 'intrigue' } },
    { id: 'bricks', name: 'The brickyard', kind: 'fight', prize: { popularity: 4 } },
    { id: 'store', name: 'The old storehouse', kind: 'fight', prize: {} },
  ] },
  { name: 'The city', until: 99, crown: 'King of the Boys of Rome', prize: { dignitas: 4, popularity: 8, up: 'oratory' }, places: [
    { id: 'bricks', name: 'The brickyard', kind: 'fight', prize: {} },
    { id: 'bridge', name: 'The bridge pier', kind: 'dare', prize: { up: 'martial' } },
    { id: 'campus', name: 'The Campus', kind: 'race', prize: { health: 8 } },
    { id: 'cook', name: 'Behind the cook-shop', kind: 'bones', prize: { money: 80 } },
    { id: 'circus', name: 'The Circus gate', kind: 'fight', prize: { popularity: 6 } },
    { id: 'forum', name: 'The Forum steps', kind: 'fight', prize: { dignitas: 2 } },
  ] },
];
/** So many of the first five must be his before he may go to where the other boy lives. */
export const TO_DEN = 4;

/** The boys who lead the other band; the last is the son of a house, when there is one of his age. */
export const LEADERS: readonly (readonly string[])[] = [['Bucco', 'Taurus', 'Crassicius', 'Silo', 'Bestia'], ['Scaeva', 'Lurco', 'Rufio', 'Barba', 'Gurges'], ['Varenus', 'Dento', 'Capito', 'Naso', 'Strabo']];
export const BOYS: readonly string[] = ['Mus', 'Talus', 'Cicer', 'Gryllus', 'Felix', 'Hilarus', 'Tiro', 'Pansa', 'Faustus', 'Scurra', 'Nothus', 'Celer', 'Ursus', 'Lupus', 'Merula', 'Corvus'];
export const GIFT_SAYS: Record<Gift, string> = { quick: 'quick', strong: 'strong', sly: 'sly', loud: 'loud' };
/** What each can do for him, once in a game. */
export const CALLS: Record<LudusKind, Record<Gift, string>> = {
  race: { quick: 'sets you a pace', strong: 'gets in his way', sly: 'knows a gap', loud: 'shouts you on' },
  dare: { quick: 'shows you the holds', strong: 'gives you a leg up', sly: 'throws him off', loud: 'shouts you up' },
  fight: { quick: 'gets behind them', strong: 'takes the blows', sly: 'watches their hands', loud: 'brings them all back' },
  bones: { quick: 'turns one over', strong: 'leans on the table', sly: 'counts for you', loud: 'puts him off' },
};
/** And what that is worth, in figures. */
export const CALL_WORTH: Record<LudusKind, Record<Gift, string>> = {
  race: { quick: 'half a length now', strong: 'he loses a length', sly: 'the short way is sure', loud: 'breath +3' },
  dare: { quick: 'two holds at the odds of one', strong: 'this step is sure', sly: 'he waits a turn', loud: '+10% for the rest' },
  fight: { quick: 'one blow more if it goes well', strong: 'no blows this time', sly: 'you can trust the sign', loud: 'heart +2' },
  bones: { quick: 'your lowest bone is a six', strong: 'he throws his best again', sly: 'one throw more', loud: 'he gets one throw only' },
};
/** What stands in the way in each stretch of a race, and the short way past it. */
export const HURDLES: readonly [string, string][] = [
  ['A cart across the road', 'Under the cart'], ['A flock of geese', 'Straight through the geese'], ['Washing on a line', 'Duck under the washing'], ['A wall', 'Over the wall'],
  ['A man with a ladder', 'Between the rungs'], ['Mud to the ankles', 'Jump the mud'], ['A dog asleep', 'Over the dog'], ['Baskets of fish', 'Across the baskets'], ['A low roof', 'Over the roof'], ['Stairs', 'Down the rail'],
];
export const KIND_SAYS: Record<LudusKind, string> = { race: 'A race', dare: 'A dare', fight: 'A fight', bones: 'Knucklebones' };
/** How each is won, in a line. */
export const HOW: Record<LudusKind, string> = {
  race: 'Five stretches. Be in front of {foe} at the end, and keep some breath for it.',
  dare: 'Whoever gets higher wins. Fall, and you have nothing. Five goes each.',
  fight: 'A rush beats stones. Stones beat standing still. A line that stands beats a rush.',
  bones: 'Best of three. The highest count wins, and four different faces, a Venus, beat everything.',
};
