// The words of the floor of the House (engine/curiaFloor.ts, ui/curiaFloor.tsx): labels and single lines, twelve words at the most.
import type { FloorAct, FloorBeat, FloorWill, OrMan } from '../engine/types';

export const HELP = ['Press a group, then what you do there.', 'He walks to the men marked in red.'];
export const DO: Record<FloorAct['do'], string> = { ask: 'Ask what he wants', argue: 'Argue it out', give: 'Give him what he wants', send: 'Send a leader', friend: 'Let a friend speak', calls: 'Call in old favours', stake: 'Stake your name', talk: 'Talk on' };
/** what giving each man his way is called */
export const GIVE: Record<OrMan['way'], string> = { debt: 'Remind him what he owes', fear: 'Say what you know', point: 'Only argument moves him', proud: 'Ask his pardon first', price: 'Promise him a favour', clause: 'Change a clause for him', hush: 'Leave his brother out of it' };
export const WANTS: Record<OrMan['way'], string> = { debt: 'owes you a favour', fear: 'has a secret', point: 'hears only argument', proud: 'must be flattered', price: 'wants a favour', clause: 'wants a clause changed', hush: 'wants something left unsaid' };
export const COSTS: Record<OrMan['way'], string> = { debt: 'the debt is paid', fear: 'he will hate you', point: '', proud: 'dignitas −2', price: 'you will owe him', clause: 'others mind it', hush: 'popularity −2' };
/** Said when they are with him before he opens his mouth. */
export const WITH_YOU = 'They are with you already. Call for the vote, or make sure of it.';
export const VOTE = 'Call for the vote';
/** What he is about to do; `at` is the group, by the man who leads it. */
export function willWalk(w: FloorWill, at: string, theirs: boolean): string {
  return w.k === 'call' ? 'He is going to call for the vote' : w.k === 'name' ? 'He is about to speak against your family' : w.k === 'offer' ? `He will make ${at} an offer` : theirs ? `He is going to ${at}, who is yours` : `He is going over to ${at}`;
}
export function heWalked(h: FloorBeat['his'][number], at: string): string {
  const w = h.will;
  if (w.k === 'call') return h.stopped ? 'He asks for the vote, and nobody hears him' : 'He calls for the vote, and they get up';
  if (w.k === 'name') return 'He tells them what your grandfather was';
  return h.kept ? `You are standing beside ${at}, and he goes away again` : w.k === 'offer' ? `He makes ${at} an offer, and it is taken` : `He talks to ${at}`;
}
export function youWalked(a: FloorAct, ok: boolean, at: string, sent: string, way: OrMan['way'] | undefined): string {
  switch (a.do) {
    case 'ask': return `You learn what ${at} wants`;
    case 'argue': return ok ? `${at} is nodding, and men get up` : `You lose ${at} among the details`;
    case 'give': return !ok ? `${at} pulls his arm away` : way === 'fear' ? `${at} goes pale, and crosses the floor` : way === 'proud' ? `${at} is charmed, and crosses the floor` : `${at} crosses the floor, and they follow`;
    case 'send': return `${sent} goes over to ${at} for you`;
    case 'friend': return ok ? 'Your friend speaks well' : 'Your friend speaks too long';
    case 'calls': return `Your friends go round behind ${at}`;
    case 'stake': return ok ? 'Nobody breathes; then they come to you' : 'Somebody laughs, and then they all do';
    case 'talk': return ok ? 'You talk, and the sun goes down a little' : 'They talk over you';
  }
}
export const HOME = 'The sun is down, and the consul sends them home';
export const ENDS = { with: 'With you', against: 'Against you' };
