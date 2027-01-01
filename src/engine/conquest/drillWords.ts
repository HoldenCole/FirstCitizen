// The words and numbers of a battle's screen, each shown once where it stands, while something is done with it (R749): one line of at
// most twelve words, one to a turn, in the first small turns of a lesson. `at` names a part of the screen; where that is, is known to
// ui/practiceHand.tsx. A word whose thing is not there today waits for a turn that has it.
import type { Subject } from './drill';

export type Part = 'sign' | 'order' | 'trumpet' | 'theirHeart' | 'ourHeart' | 'breath' | 'did' | 'tired' | 'general' | 'settle' | 'left' | 'wheel' | 'wall' | 'work' | 'men' | 'army' | 'heart' | 'corn' | 'time' | 'wind' | 'hulls' | 'theirs'
  | 'arm' | 'shield' | 'breathing' | 'health' | 'line' | 'open' | 'cover' | 'chance' | 'press' | 'hold' | 'give' | 'ram' | 'shoot' | 'guard' | 'storm' | 'man' | 'fire' | 'mend' | 'shear';
export interface Word { at: Part; line: string }
/** the first thing of all, then the trumpet; then one word to each new sign */
export const FIRST: Record<Exclude<Subject, 'rank'>, [string, string]> = {
  field: ['This word is a hint. What will they do? Answer below', 'Now the trumpet: both sides move at once'],
  out: ['The sign on the wall. What are they about? Answer below', 'Now give the word: both sides move at once'],
  in: ['The sign before your gate. What are they about? Answer below', 'Now give the word: both sides move at once'],
  sea: ['The sign over their ships. What are they about? Answer below', 'Now make the signal: both sides move at once'],
};
export const WORDS: Record<Subject, readonly Word[]> = {
  field: [{ at: 'theirHeart', line: 'This line is their heart. At nothing, they run' }, { at: 'breath', line: 'What the order costs your men in breath' }, { at: 'did', line: 'What they did last turn. Men who charged want rest' }, { at: 'tired', line: 'Tired or fresh: it tells a rest from a lure' }, { at: 'general', line: 'A cunning general shows false signs more often' }],
  out: [{ at: 'men', line: 'This line is the men on the wall there' }, { at: 'work', line: 'Your work goes on by itself. Guard it' }, { at: 'wall', line: 'Whole, cracked, crumbling, open. Through an open wall men climb best' }, { at: 'corn', line: 'When their corn is gone, their heart falls each round' }, { at: 'army', line: 'Your army and its heart. At none, it goes home' }],
  in: [{ at: 'men', line: 'This line is your men at the gate' }, { at: 'wall', line: 'Whole, cracked, crumbling, open. Mend it while nobody shoots' }, { at: 'work', line: 'Their work before your wall. Burn it, or sally out' }, { at: 'corn', line: 'Your corn. When it is gone, hearts fall each round' }, { at: 'time', line: 'Hold out so long, and help comes' }],
  sea: [{ at: 'hulls', line: 'Hulls keep you afloat, men fight, oars turn you' }, { at: 'wind', line: 'Fire flies with the wind, and burns you against it' }, { at: 'theirs', line: 'Few oars: they cannot turn from a ram' }, { at: 'theirHeart', line: 'This line is their hulls. Low, and they sink' }],
  rank: [{ at: 'arm', line: 'A raised arm. The dotted lines go where he looks' }, { at: 'chance', line: 'The chance that it comes off. Under it: that you are hit' }, { at: 'shield', line: 'A whole shield stops most blows. Big men split it' }, { at: 'breathing', line: 'Each blow costs breath. Shield up brings it back' }, { at: 'line', line: 'Shoves and kills bring it forward. Three steps, and they break' }, { at: 'health', line: 'Below 35 a wound may kill. Then fall back' }],
};
/** in the whole fight */
export const IN_FIGHT: Record<Exclude<Subject, 'rank'>, readonly Word[]> = {
  field: [{ at: 'sign', line: 'You see only a word now. Below: what it may mean' }, { at: 'left', line: 'One order a turn. Your officers see to the other places' }, { at: 'settle', line: 'How likely you are to win. The staff can finish it' }, { at: 'wheel', line: 'Wheel strikes the next of them in the side' }],
  out: [{ at: 'left', line: 'Two orders a round, at one place or at two' }, { at: 'settle', line: 'How likely you are to win. The staff can finish it' }, { at: 'time', line: 'So long you can stay. Then you must go' }],
  in: [{ at: 'left', line: 'Two orders a round, at one place or at two' }, { at: 'settle', line: 'How likely you are to win. The staff can finish it' }, { at: 'time', line: 'Hold out so long, and help comes' }],
  sea: [{ at: 'left', line: 'Two signals a turn. Your captains see to the others' }, { at: 'settle', line: 'How likely you are to win. The staff can finish it' }, { at: 'wind', line: 'It turns: the next wind stands beside it' }],
};
/** What he did, as a deed (R883): the line after a turn began with them, and he had to remember what he had ordered. */
const YOU: Partial<Record<Exclude<Subject, 'rank'>, Record<string, string>>> & { all: Record<string, string> } = {
  all: { hold: 'you stood firm', press: 'you pressed on', give: 'you gave ground', wheel: 'you wheeled in', shoot: 'you shot', guard: 'you stood guard', storm: 'you stormed it', ram: 'you brought up a ram', tower: 'you built a tower', mine: 'you dug a mine', man: 'you sent men', fire: 'you threw fire', mend: 'you mended the wall', sally: 'you went out', counter: 'you dug against their mine', shear: 'you went for their oars', board: 'you boarded', cut: 'you cut loose', back: 'you backed away', round: 'you rowed round' },
  sea: { ram: 'you rammed' },
};
export const youDid = (k: Exclude<Subject, 'rank'>, act: string): string | undefined => YOU[k]?.[act] ?? YOU.all[act];
