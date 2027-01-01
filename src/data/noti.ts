// The people of a boyhood (R887): who is about in his street, what they are to him, and what they will do for a boy they like. What
// each of them is up to, month by month, is in data/notiDies.ts; the rules are engine/noti.ts. Everybody here is invented but his
// mother, his guardian and the boy of a good house, who are people of the game.
import type { StatKey } from '../engine/types';

/** mater his mother; tutor his guardian; puer a boy of another house; puella the girl from the next stair; miles the old soldier; copa
 *  who keeps the cook-shop; magister the schoolmaster; faber the cobbler; hospes the man who sells lamps; hostis the boy who leads the
 *  others; comes one of his own band; via the street itself */
export type Role = 'mater' | 'tutor' | 'puer' | 'puella' | 'miles' | 'copa' | 'magister' | 'faber' | 'hospes' | 'hostis' | 'comes' | 'via';
/** What can come of it for the game in the street. */
export type Boon = 'heal' | 'mate' | 'out' | 'luck' | 'calm' | 'place';
export interface Gain { /** with the person himself */ b?: number; /** and with others */ o?: Partial<Record<Role, number>>; money?: number; health?: number; popularity?: number; dignitas?: number; influence?: number; stress?: number; up?: StatKey; x?: Boon; /** the one of his band it is about goes away */ gone?: 1 }
export interface Way { say: string; then: string; g?: Gain; /** a risk: a plain chance, or a check of a skill against a difficulty */ p?: number | [StatKey, number]; bad?: string; bg?: Gain; /** how it is remembered */ k?: string; kBad?: string }
export interface Dies { id: string; who: Role; ages: [number, number]; text: string; ways: Way[]; /** only after this, and how he chose then: "id" or "id:k" */ after?: string; /** only with a hall, or only up a stair */ home?: 'hall' | 'stair'; /** not in a Christian house */ old?: 1; /** what is drawn beside it, where there is no face */ at?: string; /** seasons it can fall in: 0 spring, 1 summer, 2 winter */ in?: number[] }

export const NAMES: Partial<Record<Role, readonly string[]>> = {
  puella: ['Paulla', 'Tertulla', 'Prisca'], miles: ['Vettius', 'Fufius', 'Sextilius'], copa: ['Hispala', 'Chione', 'Felicula'],
  magister: ['Diodorus', 'Nicias', 'Philo'], faber: ['Atta', 'Cordus', 'Plautius'], hospes: ['Zeno', 'Iasus', 'Malchus'],
};
export const WHO: Record<Role, string> = {
  mater: 'your mother', tutor: 'your guardian', puer: 'a boy of a good house', puella: 'from the next stair', miles: 'lost an arm in the war', copa: 'keeps the cook-shop',
  magister: 'teaches school under the awning', faber: 'makes shoes on the corner', hospes: 'sells lamps, and comes from over the sea', hostis: 'leads the others', comes: 'runs with you', via: '',
};
/** How old each of the invented ones is when the boy is a boy: years more than he has. */
export const OLDER: Partial<Record<Role, number>> = { puella: 1, miles: 46, copa: 34, magister: 40, faber: 51, hospes: 29 };

/** What they think of him, from the worst up. */
export const BOND_SAYS: readonly [number, string][] = [[8, 'would do anything for you'], [4, 'likes you'], [1, 'knows you'], [0, 'hardly knows you'], [-2, 'has an eye on you'], [-99, 'does not want to see you']];
/** From here on they will do something for him, once in a while; each asking costs a little of it. */
export const WARM = 4, DEAR = 8, REST = 6;
/** How often one skill can come of the street in a boyhood. */
export const MOST_UPS = 3;
export interface Favour { name: string; /** told in turn */ then: readonly string[]; g: Gain; /** the chance of a skill coming of it */ p?: number; bad?: string }
export const FAVOURS: Partial<Record<Role, Favour>> = {
  mater: { name: 'Ask her for a coin', then: ['She looks for it longer than she needs to, and then there are two.', '"For what?" she says, and has her hand in the jar before you have thought of anything.', 'She tells you what she could have bought with it, all of it, and gives it to you.'], g: { money: 12 } },
  tutor: { name: 'Ask to go along with him', then: ['You walk behind him with the tablets, and are told who everybody is.', 'He tells you which of them are lying, out of the side of his mouth.', 'This time he introduces you, by your whole name.'], g: { influence: 2 } },
  puer: { name: 'Ask him to run with you', then: ['He is out of the back door before you have finished asking.', 'He has told them that he is at his Greek. He has brought the Greek, to throw.', 'He comes with his good tunic inside out, which he thinks is a disguise.'], g: { x: 'luck' } },
  puella: { name: 'Ask her to watch them', then: ['She sits on her roof and whistles when anybody moves. Nobody moves.', 'She has told them that there is a mad dog in your lane. She does the dog herself.', 'She counts them out of their door and counts them in again, and throws one fig, as a warning.'], g: { x: 'calm' } },
  miles: { name: 'Ask him for a trick', then: ['He shows you where to put your feet. It is all feet, he says.', 'He shows you what to look at. It is never the sword.', 'He shows you how to fall, and then why you will not have to.'], p: 0.4, g: { up: 'martial' }, bad: 'He shows you. He shows you again. Your feet will not have it today.' },
  copa: { name: 'Beg pies for all of you', then: ['Yesterday\'s, she says, and they are hot. Everybody feels better.', 'She counts heads, and cuts, and there is one over, and nobody says who got it.', '"On the slate," she says. There is no slate. There never was one.'], g: { x: 'heal', stress: -6 } },
  magister: { name: 'Stay behind with him', then: ['With the others gone he is another man. He reads to you, and does the voices.', 'He lets you argue with him, and loses, and is delighted.', 'He shows you the page that he never reads to the class.'], p: 0.5, g: { up: 'learning' }, bad: 'He reads to you, and does the voices, and you fall asleep.' },
  faber: { name: 'Work a day for him', then: ['You wax thread until you cannot feel your fingers, and he pays you like a man.', 'You sort forty soles into twenty pairs. He finds that there were thirty-nine.', 'You cut a whole strap by yourself. He sells it while you are watching.'], g: { money: 18 } },
  hospes: { name: 'Ask where he has been', then: ['Everywhere, and who was lying to whom when he got there.', 'In a city where they shake their heads for yes. It had cost him a ship, he says.', 'With a king, once, for an hour. He tells you what the king was afraid of.'], p: 0.4, g: { up: 'intrigue' }, bad: 'He tells you about a lamp. It is a long story, and it is about the lamp.' },
  comes: { name: 'Go out again', then: ['He has the others down the stair before you have your shoes on.', 'He had been sitting on your step since breakfast, in case you asked.', 'He has told them already that you would say so.'], g: { x: 'out' } },
};
/** What those who would do anything for him leave him with when he is a man. */
export const PARTING: Partial<Record<Role, { then: string; g: Gain }>> = {
  puella: { then: '{puella} tells everybody she taught you to climb', g: { popularity: 2 } },
  miles: { then: '{miles} gives you his belt, which has been to three wars', g: { up: 'martial' } },
  copa: { then: '{copa} shuts the cook-shop for the day and feeds the street in your name', g: { popularity: 3 } },
  magister: { then: '{magister} gives you his own Homer, with the good jokes marked', g: { up: 'learning' } },
  faber: { then: '{faber} has made you a man\'s shoes, and will not hear of money', g: { dignitas: 1 } },
  hospes: { then: '{hospes} gives you three names in three ports', g: { influence: 3 } },
};
/** What a boon is, in the words of the page. */
export const BOON_SAYS: Record<Boon, string> = {
  heal: 'nobody in your band is hurt', mate: 'somebody new wants to run with you', out: 'one more outing, and it costs nothing', luck: 'one more call in your next game', calm: 'nobody comes for your places next month', place: 'a place in the street is yours',
};
