// The words of the game of words (engine/oratio.ts, ui/oratio.tsx): labels and single lines, twelve words at the most.
import type { OrBench, OrIntent, OrKind, OrMan, OrSetting } from '../engine/types';

type By<T> = Record<OrSetting, T>;
const all = <T>(x: T): By<T> => ({ court: x, curia: x, contio: x });

/** What each thing is called, and what it is for. */
export const MOVE: Record<OrKind, { name: By<string>; use: string }> = {
  law: { name: { court: 'Argue the law', curia: 'Cite precedent', contio: 'Tell them the facts' }, use: 'Cheap, and it sticks' },
  heart: { name: { court: 'Move them', curia: 'Speak of the city', contio: 'Stir them' }, use: 'Their neighbours hear too' },
  wit: { name: { court: 'Laugh at his case', curia: 'Mock him', contio: 'Mock him' }, use: 'Weakens his next stroke' },
  answer: { name: all('Answer him'), use: 'Stops his next stroke' },
  hold: { name: { court: 'Stand by a bench', curia: 'Stand by them', contio: 'Go down among them' }, use: 'Guards it; you rest' },
  man: { name: all('Take a man aside'), use: 'He brings the others over' },
  stake: { name: { court: 'Swear on your head', curia: 'Stake your name', contio: 'Dare them all' }, use: 'The whole room, or none' },
  witness: { name: all('Call your witness'), use: 'As he was prepared' },
  pity: { name: { court: 'Show them your own', curia: 'Show them your scars', contio: 'Show them your scars' }, use: 'Soft hearts everywhere' },
  friend: { name: all('Let a friend speak'), use: 'You rest, and owe him' },
  calls: { name: { court: 'Friends whisper', curia: 'Call in old favours', contio: '' }, use: 'Sure, for influence' },
  purse: { name: all('Send a purse'), use: 'Sure, and a crime' },
  advocate: { name: all('Bring an advocate'), use: 'He speaks for you now' },
  letters: { name: { court: 'Read out his letters', curia: 'Read out his letters', contio: 'Read out his letters' }, use: 'Silences him, once' },
};
/** What he is about to do, over his head. `at` is the bench, `who` the man nobody announced. */
export function meaning(it: OrIntent, k: OrSetting, at: string): string {
  switch (it.k) {
    case 'woo': return `He is about to work on ${at}`;
    case 'name': return 'He is about to go for your family';
    case 'noise': return k === 'court' ? 'His friends are getting ready to shout you down' : 'His friends are about to make a noise';
    case 'guard': return `He is going to steady ${at}`;
    case 'storm': return 'He is drawing breath for his great appeal';
    case 'witness': return `He is about to call a witness for ${at}`;
    case 'sprung': return `Somebody nobody announced is coming in, for ${at}`;
  }
}
/** What he did, once it is done. */
export function hisDeed(it: OrIntent, at: string, stopped: boolean, weak: boolean): string {
  if (stopped) return it.k === 'sprung' ? 'You catch the stranger in a lie' : it.k === 'witness' ? 'His witness contradicts himself' : it.k === 'name' ? 'His insult falls flat' : 'He is stopped short';
  switch (it.k) {
    case 'woo': return weak ? `He speaks to ${at}, and they still smile` : `He speaks to ${at}`;
    case 'name': return 'He tells them what your grandfather was';
    case 'noise': return 'His friends stamp and whistle';
    case 'guard': return `He stands among ${at}`;
    case 'storm': return 'He raises both arms to heaven';
    case 'witness': return `His witness is heard by ${at}`;
    case 'sprung': return it.tale === 'word' ? 'A freedman repeats what you said at dinner' : it.tale === 'purse' ? 'A banker reads out a page of accounts' : it.tale === 'augur' ? 'A priest speaks of bad signs' : 'An old soldier says he was there';
  }
}
/** What you did, and how it went. */
export function yourDeed(k: OrKind, ok: boolean, set: OrSetting, at: string, man: string, read: boolean, way?: OrMan['way']): string {
  if (k === 'man') return read ? `You take ${man} aside, and learn what he wants` : ok ? (way === 'debt' ? `${man} remembers what he owes you` : way === 'fear' ? `${man} goes pale, and nods` : way === 'proud' ? `You give way to ${man}, and he is charmed` : `${man} names his price`) : `${man} pulls his arm away`;
  switch (k) {
    case 'law': return ok ? `You carry ${at}, point by point` : `You lose ${at} among the details`;
    case 'heart': return ok ? `You move ${at}` : `You leave ${at} cold`;
    case 'wit': return ok ? `You make ${at} laugh, and he goes red` : 'Nobody laughs';
    case 'answer': return ok ? 'You are up before he has finished' : 'He talks over you';
    case 'hold': return `You go over to ${at}`;
    case 'stake': return ok ? 'Nobody breathes; then they shout for you' : 'Somebody laughs, and then they all do';
    case 'witness': return ok ? 'Your witness is believed' : 'Your witness forgets his story';
    case 'pity': return set === 'court' ? 'They look at your family, and at the floor' : 'You open your tunic, and they go quiet';
    case 'friend': return ok ? 'Your friend speaks well' : 'Your friend speaks too long';
    case 'calls': return `Your friends go round ${at}`;
    case 'purse': return `Something changes hands behind ${at}`;
    case 'advocate': return 'Your advocate gets up';
    case 'letters': return 'You read out his own letters';
  }
}
/** How a man may be won, when you have seen it. */
export const WAY: Record<OrMan['way'], string> = { debt: 'owes you a favour', fear: 'has a secret', point: 'hears only argument', proud: 'must be flattered', price: 'wants a favour', clause: 'wants a clause changed', hush: 'wants something left unsaid' };
/** What it costs to win him. */
export const COST: Record<OrMan['way'], string> = { debt: 'his debt is paid', fear: 'he will hate you', point: '', proud: 'dignitas −2', price: 'you will owe him', clause: 'the other side minds', hush: 'the people mind' };
export const EAR: Record<OrBench['ear'], By<string>> = { law: { court: 'want proof', curia: 'want precedent', contio: 'want facts' }, heart: all('want to be moved'), wit: all('want to laugh') };
export const SETTLE = 'Settle it quickly';
export const HELP = ['Pick what you do, then whom you do it to.', 'After you, he does what is written beside him.'];
/** the bench, for one judge or adviser: how he looks */
export const leaning = (x: number): string => (x > 0.72 ? 'with you' : x > 0.56 ? 'leans to you' : x > 0.44 ? 'undecided' : x > 0.28 ? 'leans away' : 'against you');
