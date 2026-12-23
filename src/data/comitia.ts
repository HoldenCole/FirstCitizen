// The election that is played (engine/comitia.ts, R722): who votes, in what order, and the few words of the window.
// The 193 centuries after the reform of the third century BC: seventy of the first class, a pair for each
// tribe, eighteen of knights and one of carpenters make 89, and eight more are half of 193 (Cicero, Republic 2.39). How the
// other hundred were shared out is not known; here each lower class has twenty-five, and the last the craftsmen with it. One century of the young men of the first
// class was drawn by lot to vote first, and its vote was an omen (Cicero, On Divination 1.103; Livy 26.22). A man was declared
// when he had half the units, and when the places were full nobody else was called.
import type { Way } from '../engine/comitiaState';

export type Assembly = 'tribes' | 'centuries' | 'senate' | 'court';
export interface Part { name: string; n: number; /** how rich they are: 1 the first class, -1 the poor */ rich: number }
const p = (name: string, n: number, rich = 0): Part => ({ name, n, rich });
export const PARTS: Record<Assembly, Part[]> = {
  tribes: [p('The city', 4, -1), p('Latium', 4), p('Reate', 3), p('Veii', 3), p('Campania', 3), p('Picenum', 2, 0.5), p('Antium', 3), p('Tusculum', 3, 0.5), p('Ostia', 2, -0.5), p('Capena', 2), p('Privernum', 3), p('Lanuvium', 3, 0.5)],
  centuries: [p('The first century', 1, 1), p('The young, near Rome', 17, 1), p('The young, from afar', 17, 0.8), p('The older, near Rome', 18, 1), p('The older, from afar', 17, 0.8), p('The knights', 12, 1), p('The oldest knights', 6, 1), p('The second class', 25, 0.1), p('The third class', 25, -0.5), p('The fourth class', 25, -0.9), p('The fifth class', 30, -1.1)],
  senate: [p('The old consuls', 4, 1), p('The old praetors', 4, 0.6), p('The old aediles', 3), p('The old tribunes', 3, -0.6), p('The quaestors', 3, -0.4), p('Caesar\'s friends', 3), p('The provincials', 3, -0.4), p('The Etruscans', 3, 0.4), p('The lawyers', 2), p('The soldiers', 3, -0.4), p('The rich men', 2, 1), p('The back benches', 2, -1)],
  court: [p('The prefects', 4), p('The generals', 4, -0.4), p('The bedchamber', 3), p('The secretaries', 3), p('The treasury', 3, 0.5), p('The guard', 3, -0.6), p('The emperor\'s kin', 3, 0.6), p('The old senators', 3, 1), p('The lawyers', 2), p('The governors', 3, 0.4), p('The couriers', 2, -0.5), p('The doorkeepers', 2, -1)],
};
export const UNIT: Record<Assembly, string> = { tribes: 'tribes', centuries: 'centuries', senate: 'votes', court: 'voices' };
export const PLACE: Record<Assembly, string> = { tribes: 'The Campus Martius', centuries: 'The Campus Martius', senate: 'The Senate house', court: 'The palace' };
/** Tribes whose young men drew the first vote, for its name on the day (Livy 24.7, 26.22, 27.6; Cicero, for Plancius 49). */
export const FIRST = ['Aniensis', 'Voturia', 'Galeria', 'Romilia', 'Pollia', 'Fabia', 'Aemilia', 'Cornelia'];

export const LIKES: Record<Way, string> = { hand: 'They like a man who comes himself.', purse: 'They like money.', favour: 'They like to be owed something.' };
export const WAYS: Record<Way, Record<'people' | 'house', string>> = {
  hand: { people: 'Go and shake hands', house: 'Call on them' }, purse: { people: 'Send silver', house: 'Send presents' }, favour: { people: 'Ask their patron', house: 'Call in a favour' },
};

export type DayKind = 'friends' | 'silver' | 'word' | 'pact' | 'omen' | 'nod' | 'dirt';
export const DAY: Record<DayKind, { name: Record<'people' | 'house', string>; use: string }> = {
  friends: { name: { people: 'Send your friends', house: 'Send your friends' }, use: 'to one part: stops a rival there too' },
  silver: { name: { people: 'Silver at the bridge', house: 'A purse, passed along' }, use: 'to one part: strong, and may be seen' },
  word: { name: { people: 'A last word to the crowd', house: 'Get up and speak' }, use: 'to all: best when a vote has gone well' },
  pact: { name: { people: 'A pact with a rival', house: 'A pact with a rival' }, use: 'his men name you, yours name him' },
  omen: { name: { people: 'Have thunder heard', house: 'Have thunder heard' }, use: 'all is voted again' },
  dirt: { name: { people: 'Bring out what you hold', house: 'Bring out what you hold' }, use: 'against one man: he sinks in every part to come' },
  nod: { name: { people: 'Ask the emperor for a word', house: 'Ask the emperor for a word' }, use: 'to all: he may, or may not' },
};
/** What a rival is about to do, and what came of it. */
export const HIS: Record<'friends' | 'silver' | 'jeer', { will: string; did: string }> = {
  friends: { will: 'is sending his friends to', did: 'had his friends there' },
  silver: { will: 'is sending a purse to', did: 'had paid there' },
  jeer: { will: 'has men ready to shout you down at', did: 'had you shouted down' },
};
export const SAID: Record<DayKind, [string, string]> = {
  friends: ['They are among them, and are listened to', 'They are politely told to go home'],
  silver: ['The purse goes round, and nobody has seen it', 'It is seen, and shouted from end to end'],
  word: ['They cheer you', 'Half of them did not hear, and the others laugh'],
  pact: ['shakes your hand on it', 'would rather win without you'],
  omen: ['The augur has heard it. Everybody goes home, and comes back', 'Nobody else has heard it. They know who asked him'],
  dirt: ['has gone the colour of his toga', 'laughs, and the front rows laugh with him'],
  nod: ['A secretary reads out two lines from the emperor', 'A secretary comes back, and says that the emperor is asleep'],
};
