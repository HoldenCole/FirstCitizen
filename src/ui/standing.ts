// What a man is good for and how he stands, in words: the page of the man himself (ui/panels.tsx Overview) says it as people
// say it of him. The figure behind each is on pointing, or beside it for a reader who asked for figures.
import type { StatKey } from '../engine/types';

/** the first line whose limit the value does not pass */
const by = (v: number, lines: [number, string][], top: string): string => lines.find(([most]) => v <= most)?.[1] ?? top;

const GIFT: Record<StatKey, string[]> = {
  oratory: ['You speak to your shoes', 'You can say what you mean', 'You are listened to at table', 'You can hold a court', 'You fill the Forum', 'Nobody living speaks better'],
  martial: ['You would drop the sword', 'You know which end to hold', 'You have done your drill', 'You would stand in the front rank', 'Men follow you in', 'Rome has no better soldier'],
  intrigue: ['You believe what you are told', 'You hear things late', 'You keep your mouth shut', 'You know who was at whose dinner', 'You know of it before it is done', 'Nothing in Rome is hidden from you'],
  stewardship: ['Money runs through your hands', 'You can add up a bill', 'You read the accounts yourself', 'You get a good price', 'You make poor land pay', 'You could keep the books of an empire'],
  learning: ['You can sign your name', 'You read when you must', 'You have read your poets', 'You quote the Greeks, and rightly', 'Philosophers write to you', 'Scholars come to ask you'],
};
const STEP = [2, 6, 10, 15, 21];
export const giftWord = (k: StatKey, v: number): string => by(v, STEP.map((most, i): [number, string] => [most, GIFT[k][i]]), GIFT[k][STEP.length]);

export const healthWord = (v: number): string => by(v, [[14, 'You are close to the end'], [34, 'You are ill, and it shows'], [54, 'You tire on the stairs'], [74, 'Well enough, most days'], [90, 'In good health']], 'As strong as an ox');
export const stressWord = (v: number): string => by(v, [[12, 'You sleep well'], [32, 'A few cares, no more'], [52, 'You lie awake some nights'], [70, 'You snap at the servants'], [85, 'Your hands shake']], 'You cannot go on like this');
export const dignitasWord = (v: number): string => by(v, [[10, 'Nobody has heard of you'], [50, 'They know you in your own street'], [150, 'Men look round when you go by'], [350, 'Your name is known all over Rome'], [800, 'You are one of the great men']], 'They get up when you come in');
export const popularityWord = (v: number): string => by(v, [[8, 'They spit when you are named'], [25, 'The street does not care for you'], [45, 'The street has nothing against you'], [65, 'They call out to you in the market'], [85, 'They cheer you in the theatre']], 'They would break heads for you');
/** what may be spent, against the most a man of his rank can hold */
export const influenceWord = (v: number, cap: number): string => (v <= 0 ? 'Nobody owes you a thing' : by(v / Math.max(1, cap), [[0.2, 'A favour or two to call in'], [0.5, 'Some doors open to you'], [0.85, 'Many men owe you something']], 'You can be owed no more than you are'));
export const clientsWord = (v: number): string => (v <= 0 ? 'Nobody waits at your door' : by(v, [[15, 'A handful at the door in the morning'], [60, 'The bench at the door is full'], [180, 'The hall is full by daybreak'], [500, 'They stand down the steps']], 'They fill the street to the corner'));
export const sideWord = (v: number): string => by(v, [[-60, 'They hate you'], [-25, 'They would be glad to see you fall'], [-6, 'They are cool with you'], [9, 'They have no opinion of you'], [34, 'They nod to you'], [69, 'They count you a friend']], 'You are one of their own');
export const stabilityWord = (v: number): string => by(v, [[15, 'Everything is coming apart'], [33, 'Men go about with knives'], [50, 'There is bad blood everywhere'], [70, 'It holds, with some shouting'], [88, 'The laws are kept']], 'Nobody can remember it so quiet');
export const unrestWord = (v: number): string => by(v, [[10, 'The streets are quiet'], [30, 'Some grumbling at the fountains'], [50, 'Crowds gather, and are slow to go'], [72, 'Stones have been thrown']], 'They are burning things');
export const grainWord = (v: number): string => by(v, [[15, 'People are starving'], [33, 'Bread is dear and there are queues'], [55, 'Enough, if the ships come'], [80, 'The granaries are filling']], 'More than the city can eat');
