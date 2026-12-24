// The words of the Rostra (engine/turba.ts, ui/turba.tsx): labels and single lines, twelve words at the most.
import type { CrowdAct, CrowdWill, Theme } from '../engine/types';
import type { Mood } from '../engine/turba';

export const HELP = ['Warm them, lead them, and step down in time.', 'The hotter they are, the more a word does.'];
export const SPEAK: Record<Theme, { name: string; want: string; said: string }> = {
  bread: { name: 'Cheap bread', want: 'bread', said: 'You ask what they paid for bread this morning' },
  land: { name: 'Land for old soldiers', want: 'land', said: 'You count the acres that lie empty' },
  debts: { name: 'What they owe', want: 'an end to debts', said: 'You name the interest, and somebody shouts it back' },
  fathers: { name: 'How their fathers lived', want: 'the old ways', said: 'You speak of their fathers, and hats come off' },
  enemy: { name: 'The enemy abroad', want: 'the enemy beaten', said: 'You tell them who is burning farms tonight' },
  streets: { name: 'Quiet streets', want: 'quiet streets', said: 'You promise them a night’s sleep' },
  vote: { name: 'A free vote', want: 'a free vote', said: 'You tell them that nobody owns their vote' },
  scars: { name: 'Your own scars', want: 'a man who fought', said: 'You open your tunic, and they go quiet' },
  father: { name: 'Your father’s name', want: 'an honest name', said: 'You name your father, and old men nod' },
};
export const DO: Record<Exclude<CrowdAct['do'], 'speak'>, { name: string; use: string }> = {
  story: { name: 'Tell them a story', use: 'warms them' }, hush: { name: 'Raise your hand', use: 'cools them; hot, it wins them too' },
  answer: { name: 'Answer the heckler', use: 'wins his part of them' }, throw: { name: 'Have him thrown out', use: 'heats them; his friends mind' },
};
export const DOWN = 'Step down now';
export const MOOD: Record<Mood, string> = { cold: 'Cold: they are leaving', listening: 'They are listening', warm: 'Warm', hot: 'Hot: they would carry you home', boiling: 'Boiling' };
export const SCALE = ['cold', 'listening', 'warm', 'hot', 'riot'];
export function willShout(w: CrowdWill, at: string): string {
  return w.k === 'heckle' ? `A heckler is getting up among ${at}` : w.k === 'work' ? `His men are going round ${at}` : w.k === 'stir' ? 'His men are picking up stones' : 'His flute players are coming down the Sacred Way';
}
export function hisNoise(w: CrowdWill, at: string): string {
  return w.k === 'heckle' ? `Somebody shouts at you from ${at}` : w.k === 'work' ? `His men whisper to ${at}` : w.k === 'stir' ? 'A stone flies, and they roar' : 'Flute players go by, and heads turn';
}
export function youSaid(a: CrowdAct, ok: boolean): string {
  switch (a.do) {
    case 'speak': return ok ? SPEAK[a.on!].said : 'It does not carry past the third row';
    case 'story': return ok ? 'They laugh before you have finished' : 'They have heard that one';
    case 'hush': return 'You raise your hand, and it grows quiet';
    case 'answer': return ok ? 'The heckler sits down, and they laugh at him' : 'The heckler has the last word';
    case 'throw': return 'Four men carry the heckler out by his cloak';
  }
}
export const LEAVE = 'Some of them walk off.';
export const RIOT = 'The benches go over, and stones fly. It is a riot.';
