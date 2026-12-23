// What a season in the ranks is played for, and the work that wins it (engine/papilio.ts, R725). The work is what the books
// say soldiers did: the ditch and the stakes on the march, foraging and water, the post and the javelin in winter, and in
// the standing forts of the emperors the quarry, the kiln, the escort and the watchtower (Polybius 6.33-42; Vegetius
// 1.9-27, 2.19-23; Josephus, War 3.70-109; the duty roster P. Gen. Lat. 1). A rank is given by the officers.
import type { StatKey } from '../engine/types';

/** what a prize or a price is made of */
export interface Gains { renown?: number; regard?: number; bond?: number; stress?: number; health?: number; money?: number; trust?: number; corn?: number; learn?: [StatKey, number] }
export type Season = 'summer' | 'winter' | 'fort';
export interface Prize { id: string; name: string; /** from this rank to that */ r: [number, number]; at?: Season[]; gains: Gains; months: number }

export const PRIZES: Prize[] = [
  { id: 'file', name: 'First place in the file', r: [0, 1], at: ['summer'], months: 3, gains: { renown: 3, regard: 2 } },
  { id: 'praise', name: 'Praise before the whole legion', r: [0, 2], at: ['summer', 'fort'], months: 3, gains: { renown: 2, regard: 6 } },
  { id: 'corn', name: 'Double corn', r: [0, 2], months: 3, gains: { corn: 6, regard: 2 } },
  { id: 'meat', name: 'A pig for the tent', r: [0, 2], months: 3, gains: { bond: 8, trust: 10, stress: -4 } },
  { id: 'excused', name: 'No digging till spring', r: [0, 1], at: ['winter'], months: 3, gains: { stress: -12, health: 5 } },
  { id: 'watchword', name: 'To carry the watchword', r: [0, 1], months: 3, gains: { regard: 8, renown: 1 } },
  { id: 'leave', name: 'Ten days of leave', r: [0, 2], at: ['winter', 'fort'], months: 3, gains: { stress: -16 } },
  { id: 'bed', name: 'The bed by the hearth', r: [0, 1], at: ['winter', 'fort'], months: 3, gains: { health: 8, stress: -6 } },
  { id: 'purse', name: 'A purse from the general', r: [0, 5], months: 3, gains: { money: 45, renown: 1 } },
  { id: 'fencing', name: 'Lessons from the master of arms', r: [0, 2], at: ['winter', 'fort'], months: 3, gains: { learn: ['martial', 0.9], renown: 1 } },
  { id: 'clerk', name: 'A stool in the clerk\'s office', r: [0, 2], at: ['winter', 'fort'], months: 3, gains: { learn: ['learning', 0.9], stress: -4 } },
  { id: 'recruits', name: 'The pick of the recruits', r: [2, 5], at: ['winter', 'fort'], months: 3, gains: { bond: 6, renown: 2 } },
  { id: 'century', name: 'The best century of the cohort', r: [2, 5], months: 3, gains: { renown: 3, regard: 4 } },
  { id: 'right', name: 'The right of the line', r: [3, 5], at: ['summer'], months: 3, gains: { renown: 4, regard: 2 } },
  { id: 'quarters', name: 'The dry end of the camp', r: [2, 5], at: ['winter', 'fort'], months: 3, gains: { stress: -12, trust: 6 } },
  { id: 'table', name: 'A place at the general\'s table', r: [3, 5], months: 3, gains: { regard: 7, stress: -4 } },
  { id: 'gate', name: 'To march in first at the gate', r: [3, 5], at: ['fort', 'winter'], months: 3, gains: { renown: 2, regard: 5 } },
];
/** Nothing to win and nobody to beat: half a year in the ranks as they come. */
export const QUIET: Prize = { id: 'quiet', name: 'Nothing: keep out of it for half a year', r: [0, 5], months: 6, gains: {} };

export interface Duty { id: string; name: string; stat: StatKey; /** steps on the road when it goes well */ n: 1 | 2 | 3; r: [number, number]; at: Season[]; cost: { health?: number; stress?: number; money?: number } }
const S: Season[] = ['summer'], W: Season[] = ['winter'], F: Season[] = ['fort'], WF: Season[] = ['winter', 'fort'], ALL: Season[] = ['summer', 'winter', 'fort'];
export const DUTIES: Duty[] = [
  { id: 'ditch', name: 'Dig the ditch', stat: 'martial', n: 1, r: [0, 1], at: S, cost: { health: 1 } },
  { id: 'stakes', name: 'Set the stakes on the rampart', stat: 'martial', n: 1, r: [0, 1], at: S, cost: { stress: 2 } },
  { id: 'pack', name: 'Carry two packs on the march', stat: 'martial', n: 2, r: [0, 1], at: S, cost: { health: 2 } },
  { id: 'rear', name: 'March in the rear guard', stat: 'martial', n: 3, r: [0, 2], at: S, cost: { health: 3, stress: 3 } },
  { id: 'forage', name: 'Ride out with the foragers', stat: 'intrigue', n: 2, r: [0, 2], at: S, cost: { stress: 3 } },
  { id: 'ford', name: 'Find a ford for the army', stat: 'intrigue', n: 3, r: [0, 2], at: S, cost: { health: 2, stress: 3 } },
  { id: 'picket', name: 'Stand the outer picket', stat: 'intrigue', n: 1, r: [0, 1], at: S, cost: { stress: 2 } },
  { id: 'mules', name: 'Bring in the strayed mules', stat: 'stewardship', n: 2, r: [0, 2], at: S, cost: { stress: 2 } },
  { id: 'bridge', name: 'Work on the bridge', stat: 'stewardship', n: 2, r: [0, 2], at: S, cost: { health: 2 } },
  { id: 'step', name: 'Call the step on the march', stat: 'oratory', n: 1, r: [0, 2], at: S, cost: { stress: 1 } },
  { id: 'measure', name: 'Measure out the camp', stat: 'learning', n: 2, r: [0, 2], at: S, cost: { stress: 2 } },
  { id: 'post', name: 'Fight the wooden post', stat: 'martial', n: 1, r: [0, 1], at: WF, cost: { health: 1 } },
  { id: 'javelin', name: 'Throw against the first cohort', stat: 'martial', n: 2, r: [0, 2], at: WF, cost: { stress: 2 } },
  { id: 'march', name: 'March twenty miles under full pack', stat: 'martial', n: 3, r: [0, 2], at: WF, cost: { health: 4 } },
  { id: 'lastwatch', name: 'Take the last watch', stat: 'intrigue', n: 1, r: [0, 1], at: WF, cost: { stress: 2 } },
  { id: 'thief', name: 'Find who steals the corn', stat: 'intrigue', n: 3, r: [0, 2], at: W, cost: { stress: 4 } },
  { id: 'wood', name: 'Fetch wood in the rain', stat: 'martial', n: 2, r: [0, 1], at: W, cost: { health: 2 } },
  { id: 'leather', name: 'Mend the tent leather', stat: 'stewardship', n: 1, r: [0, 1], at: W, cost: { stress: 1 } },
  { id: 'granary', name: 'Count the corn', stat: 'stewardship', n: 2, r: [0, 2], at: WF, cost: { stress: 2 } },
  { id: 'tablets', name: 'Write up the watch list', stat: 'learning', n: 2, r: [0, 2], at: WF, cost: { stress: 2 } },
  { id: 'complaint', name: 'Bring the tent\'s complaint', stat: 'oratory', n: 2, r: [0, 1], at: W, cost: { stress: 3 } },
  { id: 'forge', name: 'Help at the forge', stat: 'stewardship', n: 2, r: [0, 2], at: WF, cost: { health: 1 } },
  { id: 'quarry', name: 'Cut stone in the quarry', stat: 'martial', n: 2, r: [0, 1], at: F, cost: { health: 3 } },
  { id: 'kiln', name: 'Stamp tiles at the kiln', stat: 'stewardship', n: 1, r: [0, 1], at: F, cost: { stress: 1 } },
  { id: 'chest', name: 'Ride with the pay chest', stat: 'martial', n: 3, r: [0, 2], at: F, cost: { stress: 4 } },
  { id: 'tower', name: 'Keep the watchtower for a fortnight', stat: 'intrigue', n: 2, r: [0, 1], at: F, cost: { stress: 3 } },
  { id: 'patrol', name: 'Walk the long patrol', stat: 'intrigue', n: 2, r: [0, 2], at: F, cost: { health: 2 } },
  { id: 'parade', name: 'Polish for the parade', stat: 'oratory', n: 1, r: [0, 2], at: F, cost: { money: 3 } },
  { id: 'letters', name: 'Write letters for the clerk', stat: 'learning', n: 3, r: [0, 2], at: F, cost: { stress: 3 } },
  { id: 'rolls', name: 'Keep the rolls of the century', stat: 'learning', n: 2, r: [2, 2], at: ALL, cost: { stress: 2 } },
  { id: 'rounds', name: 'Go the rounds at night', stat: 'intrigue', n: 2, r: [2, 3], at: ALL, cost: { stress: 2 } },
  { id: 'raw', name: 'Drill the raw men', stat: 'martial', n: 2, r: [2, 3], at: WF, cost: { health: 1 } },
  { id: 'sick', name: 'Talk to the sick', stat: 'oratory', n: 1, r: [2, 5], at: ALL, cost: { health: 1 } },
  { id: 'accounts', name: 'Go through the pay accounts', stat: 'stewardship', n: 2, r: [2, 5], at: ALL, cost: { stress: 2 } },
  { id: 'dawn', name: 'Have them out before dawn', stat: 'martial', n: 2, r: [3, 5], at: WF, cost: { stress: 2 } },
  { id: 'race', name: 'Race another century to the rampart', stat: 'martial', n: 3, r: [3, 5], at: S, cost: { health: 3 } },
  { id: 'speak', name: 'Speak to the century', stat: 'oratory', n: 2, r: [3, 5], at: ALL, cost: { stress: 2 } },
  { id: 'council', name: 'Speak up in the general\'s council', stat: 'oratory', n: 3, r: [3, 5], at: ALL, cost: { stress: 4 } },
  { id: 'raid', name: 'Take them out by night', stat: 'intrigue', n: 3, r: [3, 5], at: S, cost: { health: 3, stress: 3 } },
  { id: 'watches', name: 'Look in on the watches', stat: 'intrigue', n: 1, r: [3, 5], at: ALL, cost: { stress: 1 } },
  { id: 'boots', name: 'Get boots out of the stores', stat: 'stewardship', n: 2, r: [3, 5], at: ALL, cost: { money: 15 } },
  { id: 'lines', name: 'Lay out the lines of the camp', stat: 'learning', n: 3, r: [3, 5], at: S, cost: { stress: 3 } },
  { id: 'plan', name: 'Plan the works for the winter', stat: 'learning', n: 2, r: [3, 5], at: WF, cost: { stress: 2 } },
  { id: 'spar', name: 'Fight your own men, one by one', stat: 'martial', n: 1, r: [3, 5], at: ALL, cost: { health: 2 } },
];

/** What each man is good for: in the camp, once in a season, and beside you in the rank. */
export const GIFT: Record<string, { is: string; camp: string; line: string }> = {
  shield: { is: 'steady', camp: 'answers for you to the centurion', line: 'covers you' },
  mule: { is: 'strong', camp: 'carries your load: the next duty costs nothing', line: 'carries men out' },
  eyes: { is: 'sharp-eyed', camp: 'watches him: his next duty is spoilt', line: 'sees through tricks' },
  luck: { is: 'lucky', camp: 'comes with you: the next duty +25%', line: 'turns one blow aside' },
  ram: { is: 'a bull', camp: 'leans on him: he goes one step back', line: 'pushes with you' },
  tongue: { is: 'a talker', camp: 'wins a man over for you', line: 'draws their blows' },
  heart: { is: 'kind', camp: 'sits up with you: health +4, stress −8', line: 'gives you breath' },
  blade: { is: 'quick with a sword', camp: 'fences with you: half a point of martial skill', line: 'wounds them' },
};
export const WANTS: Record<string, { name: string; cost: string }> = {
  watch: { name: 'Take his watch', cost: 'stress +4' },
  coin: { name: 'Lend him six denarii', cost: '6 denarii, which you will not see again' },
  letter: { name: 'Write home for him', cost: 'needs Learning 4' },
  word: { name: 'Get him off a charge', cost: 'the centurion\'s regard −2' },
  wine: { name: 'Drink with him', cost: '3 denarii; health −1' },
};
